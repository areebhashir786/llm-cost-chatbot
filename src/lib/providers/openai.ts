import OpenAI from "openai";
import { normalizeOpenAIUsage } from "./normalize";
import type { ChatRequest, StreamEvent } from "./types";

const XAI_BASE_URL = "https://api.x.ai/v1";

async function* streamOpenAICompatible(
  req: ChatRequest,
  baseURL?: string,
): AsyncGenerator<StreamEvent> {
  const client = new OpenAI({ apiKey: req.apiKey, baseURL });
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    ...(req.system ? [{ role: "system" as const, content: req.system }] : []),
    ...req.messages,
  ];

  const stream = await client.chat.completions.create(
    {
      model: req.model,
      messages,
      stream: true,
      // Without this, a streamed response carries no usage at all.
      stream_options: { include_usage: true },
      ...(req.maxOutputTokens ? { max_completion_tokens: req.maxOutputTokens } : {}),
    },
    { signal: req.signal },
  );

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) yield { type: "text", text };
    // Usage arrives on the last chunk only, with an empty choices array.
    if (chunk.usage) {
      yield {
        type: "usage",
        usage: normalizeOpenAIUsage(chunk.usage),
        providerModel: chunk.model,
      };
    }
  }
}

export function streamOpenAI(req: ChatRequest) {
  return streamOpenAICompatible(req);
}

export function streamXai(req: ChatRequest) {
  return streamOpenAICompatible(req, XAI_BASE_URL);
}
