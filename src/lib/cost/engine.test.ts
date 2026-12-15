import { describe, expect, it } from "vitest";
import { NO_CACHE_PRICING, TEST_PRICING } from "@/lib/fixtures/pricing";
import { calculateCost, sumAmounts } from "./engine";
import { EMPTY_USAGE } from "./types";

// TEST_PRICING per 1M tokens: input $2, output $10, cache read $0.20,
// cache write $2.50; above 200k prompt tokens: input $4, output $15, cache read $0.40.

describe("calculateCost", () => {
  it("prices plain input and output", () => {
    const c = calculateCost({ ...EMPTY_USAGE, uncachedInput: 1000, output: 500 }, TEST_PRICING);
    expect(c.inputCost).toBe("0.002"); // 1000 × $2 / 1M
    expect(c.outputCost).toBe("0.005"); // 500 × $10 / 1M
    expect(c.total).toBe("0.007");
    expect(c.tierApplied).toBe(false);
    expect(c.warnings).toEqual([]);
  });

  it("returns zero for zero usage", () => {
    expect(calculateCost(EMPTY_USAGE, TEST_PRICING).total).toBe("0");
  });

  it("prices cache reads and writes at their own rates", () => {
    const c = calculateCost(
      { ...EMPTY_USAGE, uncachedInput: 100, cachedInput: 10_000, cacheWrite: 2_000 },
      TEST_PRICING,
    );
    expect(c.inputCost).toBe("0.0002");
    expect(c.cachedCost).toBe("0.002"); // 10,000 × $0.20 / 1M
    expect(c.cacheWriteCost).toBe("0.005"); // 2,000 × $2.50 / 1M
    expect(c.total).toBe("0.0072");
  });

  it("bills reasoning at the output rate when no reasoning rate is set", () => {
    const c = calculateCost({ ...EMPTY_USAGE, output: 100, reasoning: 900 }, TEST_PRICING);
    expect(c.reasoningCost).toBe("0.009");
    expect(c.total).toBe("0.01");
  });

  it("uses a dedicated reasoning rate when one is set", () => {
    const c = calculateCost(
      { ...EMPTY_USAGE, reasoning: 1000 },
      { ...TEST_PRICING, reasoningPerM: "12" },
    );
    expect(c.reasoningCost).toBe("0.012");
  });

  it("keeps base prices at exactly the tier threshold", () => {
    const c = calculateCost({ ...EMPTY_USAGE, uncachedInput: 200_000 }, TEST_PRICING);
    expect(c.tierApplied).toBe(false);
    expect(c.inputCost).toBe("0.4");
  });

  it("switches every line to tier prices one token over the threshold", () => {
    const c = calculateCost(
      { ...EMPTY_USAGE, uncachedInput: 150_001, cachedInput: 50_000, output: 1000 },
      TEST_PRICING,
    );
    expect(c.tierApplied).toBe(true);
    expect(c.inputCost).toBe("0.600004"); // 150,001 × $4 / 1M
    expect(c.cachedCost).toBe("0.02"); // 50,000 × $0.40 / 1M
    expect(c.outputCost).toBe("0.015"); // 1,000 × $15 / 1M
  });

  it("counts cache writes toward the tier threshold", () => {
    const c = calculateCost(
      { ...EMPTY_USAGE, uncachedInput: 100_000, cacheWrite: 100_001 },
      TEST_PRICING,
    );
    expect(c.tierApplied).toBe(true);
  });

  it("falls back to the input price and warns when cache prices are missing", () => {
    const c = calculateCost(
      { ...EMPTY_USAGE, cachedInput: 1000, cacheWrite: 1000 },
      NO_CACHE_PRICING,
    );
    expect(c.cachedCost).toBe("0.002");
    expect(c.cacheWriteCost).toBe("0.002");
    expect(c.warnings).toEqual(["cache_read_price_missing", "cache_write_price_missing"]);
  });

  it("does not warn about missing cache prices when nothing was cached", () => {
    const c = calculateCost({ ...EMPTY_USAGE, uncachedInput: 10 }, NO_CACHE_PRICING);
    expect(c.warnings).toEqual([]);
  });

  it("marks estimates", () => {
    const c = calculateCost({ ...EMPTY_USAGE, output: 1 }, TEST_PRICING, { isEstimate: true });
    expect(c.isEstimate).toBe(true);
    expect(c.warnings).toContain("estimated_usage");
  });

  it("stays exact for tiny prices where floats drift", () => {
    const c = calculateCost(
      { ...EMPTY_USAGE, uncachedInput: 3 },
      { ...TEST_PRICING, inputPerM: "0.1" },
    );
    expect(c.inputCost).toBe("3e-7");
  });
});

describe("sumAmounts", () => {
  it("adds decimal strings without float error", () => {
    expect(sumAmounts(["0.1", "0.2"])).toBe("0.3");
    expect(sumAmounts([])).toBe("0");
  });
});
