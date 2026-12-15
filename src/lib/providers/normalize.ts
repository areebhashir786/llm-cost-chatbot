/**
 * Converts each provider's usage report into NormalizedUsage.
 * Pure functions, so they are unit-tested against saved responses.
 *
 * The providers disagree on what includes what:
 * - OpenAI: prompt_tokens INCLUDES cached tokens; completion_tokens INCLUDES reasoning.
 * - xAI (OpenAI-compatible): may report reasoning OUTSIDE completion_tokens.
 *   total_tokens tells the two cases apart.
 * - Anthropic: input_tokens EXCLUDES cache reads and writes; output_tokens
 *   INCLUDES thinking (output_tokens_details.thinking_tokens).
 * - Gemini: promptTokenCount INCLUDES cached content; thoughtsTokenCount is
 *   SEPARATE from candidatesTokenCount.
 */
import type { NormalizedUsage } from "@/lib/cost/types";

const n = (v: number | null | undefined) => (typeof v === "number" && v > 0 ? v : 0);
const nonNeg = (v: number) => Math.max(0, v);

/** Usage shape of OpenAI Chat Completions (also used by xAI). */
export interface OpenAIUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens?: number;
  prompt_tokens_details?: {
    cached_tokens?: number;
    cache_write_tokens?: number;
  } | null;
  completion_tokens_details?: {
    reasoning_tokens?: number;
  } | null;
}

export function normalizeOpenAIUsage(u: OpenAIUsage): NormalizedUsage {
  const prompt = n(u.prompt_tokens);
  const cached = n(u.prompt_tokens_details?.cached_tokens);
  // Assumed to be part of prompt_tokens, like cached_tokens.
  const cacheWrite = n(u.prompt_tokens_details?.cache_write_tokens);
  const completion = n(u.completion_tokens);
  const reasoning = n(u.completion_tokens_details?.reasoning_tokens);

  const reasoningSeparate =
    reasoning > 0 &&
    typeof u.total_tokens === "number" &&
    u.total_tokens === prompt + completion + reasoning;

  return {
    uncachedInput: nonNeg(prompt - cached - cacheWrite),
    cachedInput: cached,
    cacheWrite,
    output: reasoningSeparate ? completion : nonNeg(completion - reasoning),
    reasoning,
  };
}

/** Anthropic usage, merged from message_start and the final message_delta. */
export interface AnthropicUsage {
  input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  output_tokens?: number | null;
  output_tokens_details?: { thinking_tokens?: number | null } | null;
}

/** Later events carry the final counts; null or missing fields keep earlier values. */
export function mergeAnthropicUsage(
  start: AnthropicUsage,
  delta: AnthropicUsage | null | undefined,
): AnthropicUsage {
  if (!delta) return start;
  const pick = <K extends keyof AnthropicUsage>(k: K) =>
    delta[k] !== null && delta[k] !== undefined ? delta[k] : start[k];
  return {
    input_tokens: pick("input_tokens"),
    cache_read_input_tokens: pick("cache_read_input_tokens"),
    cache_creation_input_tokens: pick("cache_creation_input_tokens"),
    output_tokens: pick("output_tokens"),
    output_tokens_details: pick("output_tokens_details"),
  };
}

export function normalizeAnthropicUsage(u: AnthropicUsage): NormalizedUsage {
  const output = n(u.output_tokens);
  const thinking = Math.min(n(u.output_tokens_details?.thinking_tokens), output);
  return {
    uncachedInput: n(u.input_tokens),
    cachedInput: n(u.cache_read_input_tokens),
    cacheWrite: n(u.cache_creation_input_tokens),
    output: output - thinking,
    reasoning: thinking,
  };
}

/** Gemini usageMetadata. */
export interface GeminiUsage {
  promptTokenCount?: number;
  cachedContentTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
  toolUsePromptTokenCount?: number;
  totalTokenCount?: number;
}

export function normalizeGeminiUsage(u: GeminiUsage): NormalizedUsage {
  const prompt = n(u.promptTokenCount) + n(u.toolUsePromptTokenCount);
  const cached = n(u.cachedContentTokenCount);
  return {
    uncachedInput: nonNeg(prompt - cached),
    cachedInput: cached,
    cacheWrite: 0,
    output: n(u.candidatesTokenCount),
    reasoning: n(u.thoughtsTokenCount),
  };
}
