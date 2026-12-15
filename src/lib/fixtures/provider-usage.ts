/**
 * Usage objects in each provider's own format, shaped like the final chunk of
 * a streamed response. They were written from the SDK type definitions, not
 * captured from live calls: replace them with real captures once you have API
 * keys (see README, "Capturing fixtures").
 */
import type { AnthropicUsage, GeminiUsage, OpenAIUsage } from "@/lib/providers/normalize";

export const openaiPlain: OpenAIUsage = {
  prompt_tokens: 1240,
  completion_tokens: 380,
  total_tokens: 1620,
  prompt_tokens_details: { cached_tokens: 0 },
  completion_tokens_details: { reasoning_tokens: 0 },
};

/** Cached tokens are included in prompt_tokens; reasoning in completion_tokens. */
export const openaiCachedReasoning: OpenAIUsage = {
  prompt_tokens: 5000,
  completion_tokens: 1500,
  total_tokens: 6500,
  prompt_tokens_details: { cached_tokens: 4096 },
  completion_tokens_details: { reasoning_tokens: 1100 },
};

/** xAI style: reasoning reported outside completion_tokens (total shows it). */
export const xaiSeparateReasoning: OpenAIUsage = {
  prompt_tokens: 800,
  completion_tokens: 200,
  total_tokens: 1600,
  prompt_tokens_details: { cached_tokens: 512 },
  completion_tokens_details: { reasoning_tokens: 600 },
};

export const anthropicStart: AnthropicUsage = {
  input_tokens: 150,
  cache_read_input_tokens: 3200,
  cache_creation_input_tokens: 420,
  output_tokens: 1,
  output_tokens_details: null,
};

export const anthropicFinalDelta: AnthropicUsage = {
  input_tokens: null,
  cache_read_input_tokens: null,
  cache_creation_input_tokens: null,
  output_tokens: 900,
  output_tokens_details: { thinking_tokens: 350 },
};

/** promptTokenCount includes cached content; thoughts are separate. */
export const geminiThinking: GeminiUsage = {
  promptTokenCount: 3000,
  cachedContentTokenCount: 2048,
  candidatesTokenCount: 400,
  thoughtsTokenCount: 700,
  totalTokenCount: 4100,
};
