import { z } from "zod";
import { getModel } from "@/lib/catalog/models";
import { calculateCost } from "@/lib/cost/engine";
import type { NormalizedUsage } from "@/lib/cost/types";
import { getCurrentPricing } from "@/lib/pricing/get-pricing";
import { streamers, toFriendlyError } from "@/lib/providers";
import { estimateUsage } from "@/lib/chat/turns";
import { saveTurn } from "@/lib/chat/persist";
import type { ChatServerEvent } from "@/lib/chat/types";

// Long reasoning replies can take a while. Keep within your hosting plan's limit.
export const maxDuration = 60;

const MAX_MESSAGE_CHARS = 32_000;
const MAX_MESSAGES = 200;

const bodySchema = z.object({
  modelId: z.string().min(1),
  conversationId: z.uuid(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(MAX_MESSAGE_CHARS),
      }),
    )
    .min(1)
    .max(MAX_MESSAGES)
    .refine((m) => m[m.length - 1].role === "user", "The last message must be from the user"),
});

const jsonError = (status: number, message: string) => Response.json({ error: message }, { status });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Invalid request body.");
  const body = parsed.data;

  const model = getModel(body.modelId);
  if (!model) return jsonError(400, "Unknown model.");

  const apiKey = request.headers.get("x-api-key");
  if (!apiKey) return jsonError(401, "Add an API key for this provider in Settings.");
  const sessionId = request.headers.get("x-session-id") ?? "anonymous";

  const pricing = await getCurrentPricing(model.id);
  if (!pricing) return jsonError(500, "No pricing found for this model.");

  const encoder = new TextEncoder();
  const started = Date.now();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ChatServerEvent) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      let reply = "";
      let usage: NormalizedUsage | undefined;
      let providerModel: string | undefined;

      try {
        for await (const event of streamers[model.provider]({
          model: model.id,
          messages: body.messages,
          apiKey,
          signal: request.signal,
        })) {
          if (event.type === "text") {
            reply += event.text;
            send(event);
          } else {
            usage = event.usage;
            providerModel = event.providerModel;
          }
        }
      } catch (err) {
        if (!request.signal.aborted) {
          send({ type: "error", message: toFriendlyError(err).message });
          controller.close();
          return;
        }
      }

      // A stopped stream has no provider usage: estimate it and say so.
      const isEstimate = !usage;
      const finalUsage = usage ?? estimateUsage(body.messages, reply);
      const cost = calculateCost(finalUsage, pricing, { isEstimate });
      const latencyMs = Date.now() - started;

      if (!request.signal.aborted) {
        send({ type: "done", usage: finalUsage, cost, pricing, latencyMs, providerModel });
        controller.close();
      } else {
        // The client is gone; closing a cancelled stream can throw.
        try {
          controller.close();
        } catch {
          // already cancelled
        }
      }

      try {
        await saveTurn({
          conversationId: body.conversationId,
          sessionId,
          modelId: model.id,
          userMessage: body.messages[body.messages.length - 1].content,
          reply,
          usage: finalUsage,
          cost,
          latencyMs,
        });
      } catch (err) {
        console.error("Failed to save turn", err instanceof Error ? err.message : err);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
