import Decimal from "decimal.js";
import {
  promptTokens,
  type CostBreakdown,
  type CostWarning,
  type NormalizedUsage,
  type PricingRow,
} from "./types";

const PER_MILLION = new Decimal(1_000_000);

function lineCost(tokens: number, pricePerM: string): Decimal {
  if (tokens === 0) return new Decimal(0);
  return new Decimal(tokens).mul(pricePerM).div(PER_MILLION);
}

/**
 * Exact cost of one model call. Pure: no I/O, no rounding.
 * Long-context tiers apply when the prompt is strictly above the threshold.
 */
export function calculateCost(
  usage: NormalizedUsage,
  pricing: PricingRow,
  opts: { isEstimate?: boolean } = {},
): CostBreakdown {
  const warnings: CostWarning[] = [];

  const tierApplied =
    pricing.tierThreshold !== null && promptTokens(usage) > pricing.tierThreshold;

  const inputPrice = (tierApplied && pricing.tierInputPerM) || pricing.inputPerM;
  const outputPrice = (tierApplied && pricing.tierOutputPerM) || pricing.outputPerM;

  let cacheReadPrice =
    (tierApplied && pricing.tierCacheReadPerM) || pricing.cacheReadPerM;
  if (cacheReadPrice === null) {
    cacheReadPrice = inputPrice;
    if (usage.cachedInput > 0) warnings.push("cache_read_price_missing");
  }

  let cacheWritePrice = pricing.cacheWritePerM;
  if (cacheWritePrice === null) {
    cacheWritePrice = inputPrice;
    if (usage.cacheWrite > 0) warnings.push("cache_write_price_missing");
  }

  // A dedicated reasoning rate does not exist in the long-context tier, so the tier output rate wins.
  const reasoningPrice =
    (!tierApplied && pricing.reasoningPerM) || outputPrice;

  const inputCost = lineCost(usage.uncachedInput, inputPrice);
  const cachedCost = lineCost(usage.cachedInput, cacheReadPrice);
  const cacheWriteCost = lineCost(usage.cacheWrite, cacheWritePrice);
  const outputCost = lineCost(usage.output, outputPrice);
  const reasoningCost = lineCost(usage.reasoning, reasoningPrice);

  const total = inputCost
    .plus(cachedCost)
    .plus(cacheWriteCost)
    .plus(outputCost)
    .plus(reasoningCost);

  if (opts.isEstimate) warnings.push("estimated_usage");

  return {
    inputCost: inputCost.toString(),
    cachedCost: cachedCost.toString(),
    cacheWriteCost: cacheWriteCost.toString(),
    outputCost: outputCost.toString(),
    reasoningCost: reasoningCost.toString(),
    total: total.toString(),
    tierApplied,
    isEstimate: Boolean(opts.isEstimate),
    warnings,
    pricingId: pricing.id,
  };
}

/** Sum of decimal-string amounts, exact. */
export function sumAmounts(amounts: string[]): string {
  return amounts.reduce((acc, a) => acc.plus(a), new Decimal(0)).toString();
}
