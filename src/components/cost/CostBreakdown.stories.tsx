import { expect } from "storybook/test";
import preview from "../../../.storybook/preview";
import { usageStates } from "@/lib/fixtures/chat";
import { NO_CACHE_PRICING } from "@/lib/fixtures/pricing";
import { calculateCost } from "@/lib/cost/engine";
import { EMPTY_USAGE } from "@/lib/cost/types";
import { CostBreakdown } from "./CostBreakdown";

const meta = preview.meta({ component: CostBreakdown });

export const Normal = meta.story({ args: { ...usageStates.normal, latencyMs: 1840 } });

export const CachedHeavy = meta.story({
  args: usageStates.cachedHeavy,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("cell", { name: "Cached input" })).toBeVisible();
    await expect(canvas.getByRole("cell", { name: "Cache write" })).toBeVisible();
  },
});

export const ReasoningHeavy = meta.story({
  args: usageStates.reasoningHeavy,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("cell", { name: "Reasoning" })).toBeVisible();
  },
});

export const LongContextTier = meta.story({ args: usageStates.longContextTier });

export const Estimate = meta.story({ args: usageStates.estimate });

const missingUsage = { ...EMPTY_USAGE, uncachedInput: 500, cachedInput: 4000, output: 200 };
export const MissingCachePrice = meta.story({
  args: { usage: missingUsage, pricing: NO_CACHE_PRICING, cost: calculateCost(missingUsage, NO_CACHE_PRICING) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/No cache-read price listed/)).toBeVisible();
  },
});

export const ZeroTokens = meta.story({
  args: { usage: EMPTY_USAGE, pricing: NO_CACHE_PRICING, cost: calculateCost(EMPTY_USAGE, NO_CACHE_PRICING) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No tokens billed.")).toBeVisible();
  },
});
