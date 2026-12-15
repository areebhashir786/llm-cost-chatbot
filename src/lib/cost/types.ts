export type ProviderId = "openai" | "anthropic" | "google" | "xai";

/**
 * Token usage for one model call, in one shape for every provider.
 * Each field is counted once: no field includes another.
 */
export interface NormalizedUsage {
  /** Input tokens billed at the full input rate. */
  uncachedInput: number;
  /** Input tokens read from the prompt cache. */
  cachedInput: number;
  /** Input tokens written to the prompt cache. */
  cacheWrite: number;
  /** Visible output tokens (reasoning excluded). */
  output: number;
  /** Hidden reasoning / thinking tokens. */
  reasoning: number;
}

/** Prices in USD per 1M tokens, kept as decimal strings to avoid float drift. */
export interface PricingRow {
  id: string;
  modelId: string;
  inputPerM: string;
  outputPerM: string;
  cacheReadPerM: string | null;
  cacheWritePerM: string | null;
  /** Null means reasoning is billed at the output rate. */
  reasoningPerM: string | null;
  /** Prompt size (in tokens) above which the tier prices apply. */
  tierThreshold: number | null;
  tierInputPerM: string | null;
  tierOutputPerM: string | null;
  tierCacheReadPerM: string | null;
  source: "litellm" | "manual" | "snapshot";
  effectiveFrom: string;
}

export type CostWarning =
  | "cache_read_price_missing"
  | "cache_write_price_missing"
  | "estimated_usage";

/** All amounts are USD decimal strings with full precision. */
export interface CostBreakdown {
  inputCost: string;
  cachedCost: string;
  cacheWriteCost: string;
  outputCost: string;
  reasoningCost: string;
  total: string;
  tierApplied: boolean;
  isEstimate: boolean;
  warnings: CostWarning[];
  pricingId: string;
}

export const EMPTY_USAGE: NormalizedUsage = {
  uncachedInput: 0,
  cachedInput: 0,
  cacheWrite: 0,
  output: 0,
  reasoning: 0,
};

export function promptTokens(u: NormalizedUsage): number {
  return u.uncachedInput + u.cachedInput + u.cacheWrite;
}

export function totalTokens(u: NormalizedUsage): number {
  return promptTokens(u) + u.output + u.reasoning;
}
