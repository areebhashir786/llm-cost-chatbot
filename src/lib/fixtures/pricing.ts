import type { PricingRow } from "@/lib/cost/types";

/** Round-number prices that make hand-checked test values easy. */
export const TEST_PRICING: PricingRow = {
  id: "test-pricing",
  modelId: "test-model",
  inputPerM: "2",
  outputPerM: "10",
  cacheReadPerM: "0.2",
  cacheWritePerM: "2.5",
  reasoningPerM: null,
  tierThreshold: 200_000,
  tierInputPerM: "4",
  tierOutputPerM: "15",
  tierCacheReadPerM: "0.4",
  source: "manual",
  effectiveFrom: "2026-12-15",
};

export const NO_CACHE_PRICING: PricingRow = {
  ...TEST_PRICING,
  id: "no-cache-pricing",
  cacheReadPerM: null,
  cacheWritePerM: null,
  tierThreshold: null,
  tierInputPerM: null,
  tierOutputPerM: null,
  tierCacheReadPerM: null,
};
