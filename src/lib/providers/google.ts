import { GoogleGenAI, type GenerateContentResponseUsageMetadata } from "@google/genai";
import { normalizeGeminiUsage } from "./normalize";
import type { ChatRequest, StreamEvent } from "./types";

export async function* streamGemini(req: ChatRequest): AsyncGenerator<StreamEvent> {
  const ai = new GoogleGenAI({ apiKey: req.apiKey });

  const stream = await ai.models.generateContentStream({
    model: req.model,
    contents: req.messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    config: {
      ...(req.system ? { systemInstruction: req.system } : {}),
      ...(req.maxOutputTokens ? { maxOutputTokens: req.maxOutputTokens } : {}),
      abortSignal: req.signal,
    },
  });

  let usage: GenerateContentResponseUsageMetadata | undefined;
  let providerModel: string | undefined;

  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) yield { type: "text", text };
    // Each chunk may carry usage; the last one has the final totals.
    if (chunk.usageMetadata) usage = chunk.usageMetadata;
    if (chunk.modelVersion) providerModel = chunk.modelVersion;
  }

  if (usage) yield { type: "usage", usage: normalizeGeminiUsage(usage), providerModel };
}
