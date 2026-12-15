import Anthropic from "@anthropic-ai/sdk";
import { mergeAnthropicUsage, normalizeAnthropicUsage, type AnthropicUsage } from "./normalize";
import type { ChatRequest, StreamEvent } from "./types";

const DEFAULT_MAX_TOKENS = 4096;

export async function* streamAnthropic(req: ChatRequest): AsyncGenerator<StreamEvent> {
  const client = new Anthropic({ apiKey: req.apiKey });

  // Mark the last message as a cache breakpoint so earlier turns are read from
  // the prompt cache on the next request. That makes caching show up in costs.
  const messages: Anthropic.MessageParam[] = req.messages.map((m, i) =>
    i === req.messages.length - 1
      ? {
          role: m.role,
          content: [{ type: "text", text: m.content, cache_control: { type: "ephemeral" } }],
        }
      : { role: m.role, content: m.content },
  );

  const stream = await client.messages.create(
    {
      model: req.model,
      max_tokens: req.maxOutputTokens ?? DEFAULT_MAX_TOKENS,
      ...(req.system ? { system: req.system } : {}),
      messages,
      stream: true,
    },
    { signal: req.signal },
  );

  let usage: AnthropicUsage = {};
  let providerModel: string | undefined;

  for await (const event of stream) {
    switch (event.type) {
      case "message_start":
        usage = event.message.usage;
        providerModel = event.message.model;
        break;
      case "content_block_delta":
        if (event.delta.type === "text_delta") yield { type: "text", text: event.delta.text };
        break;
      case "message_delta":
        // Counts here are cumulative for the whole message.
        usage = mergeAnthropicUsage(usage, event.usage);
        break;
    }
  }

  yield { type: "usage", usage: normalizeAnthropicUsage(usage), providerModel };
}
