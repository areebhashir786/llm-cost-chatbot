import Decimal from "decimal.js";
import type { PricingRow } from "@/lib/cost/types";

export const LITELLM_PRICES_URL =
  "https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json";

/** The subset of a LiteLLM entry this app reads. Prices are USD per token. */
export interface LiteLLMEntry {
  litellm_provider?: string;
  mode?: string;
  max_input_tokens?: number;
  max_output_tokens?: number;
  input_cost_per_token?: number;
  output_cost_per_token?: number;
  output_cost_per_reasoning_token?: number;
  cache_read_input_token_cost?: number;
  cache_creation_input_token_cost?: number;
  [key: string]: unknown;
}

function perM(perToken: unknown): string | null {
  if (typeof perToken !== "number" || !Number.isFinite(perToken)) return null;
  // Go through the number's shortest string form so 2e-7 becomes exactly 0.2.
  return new Decimal(String(perToken)).mul(1_000_000).toString();
}

/**
 * Finds the long-context tier in keys such as
 * `input_cost_per_token_above_200k_tokens`. Returns the lowest threshold found.
 */
function findTier(entry: LiteLLMEntry) {
  let threshold: number | null = null;
  for (const key of Object.keys(entry)) {
    const m = /^input_cost_per_token_above_(\d+)k_tokens$/.exec(key);
    if (m) {
      const t = Number(m[1]) * 1000;
      if (threshold === null || t < threshold) threshold = t;
    }
  }
  if (threshold === null) return null;
  const suffix = `_above_${threshold / 1000}k_tokens`;
  return {
    threshold,
    input: perM(entry[`input_cost_per_token${suffix}`]),
    output: perM(entry[`output_cost_per_token${suffix}`]),
    cacheRead: perM(entry[`cache_read_input_token_cost${suffix}`]),
  };
}

/** Converts one LiteLLM entry into a pricing row (without a database ID). */
export function toPricingRow(
  modelId: string,
  entry: LiteLLMEntry,
  effectiveFrom: string,
): Omit<PricingRow, "id"> {
  const input = perM(entry.input_cost_per_token);
  const output = perM(entry.output_cost_per_token);
  if (input === null || output === null) {
    throw new Error(`LiteLLM entry for ${modelId} has no input/output price`);
  }
  const reasoning = perM(entry.output_cost_per_reasoning_token);
  const tier = findTier(entry);
  return {
    modelId,
    inputPerM: input,
    outputPerM: output,
    cacheReadPerM: perM(entry.cache_read_input_token_cost),
    cacheWritePerM: perM(entry.cache_creation_input_token_cost),
    reasoningPerM: reasoning !== null && reasoning !== output ? reasoning : null,
    tierThreshold: tier?.threshold ?? null,
    tierInputPerM: tier?.input ?? null,
    tierOutputPerM: tier?.output ?? null,
    tierCacheReadPerM: tier?.cacheRead ?? null,
    source: "litellm",
    effectiveFrom,
  };
}

const PRICE_FIELDS = [
  "inputPerM",
  "outputPerM",
  "cacheReadPerM",
  "cacheWritePerM",
  "reasoningPerM",
  "tierThreshold",
  "tierInputPerM",
  "tierOutputPerM",
  "tierCacheReadPerM",
] as const;

/** True when two rows carry different prices (decimal-aware). */
export function pricesDiffer(
  a: Omit<PricingRow, "id" | "source" | "effectiveFrom" | "modelId">,
  b: Omit<PricingRow, "id" | "source" | "effectiveFrom" | "modelId">,
): boolean {
  return PRICE_FIELDS.some((f) => {
    const x = a[f];
    const y = b[f];
    if (x === null || y === null) return x !== y;
    return !new Decimal(x).eq(y);
  });
}
