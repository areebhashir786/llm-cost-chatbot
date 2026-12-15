import { describe, expect, it } from "vitest";
import { pricesDiffer, toPricingRow } from "./litellm";

describe("toPricingRow", () => {
  it("converts per-token prices to exact per-1M decimals", () => {
    const row = toPricingRow(
      "m",
      {
        input_cost_per_token: 2e-7,
        output_cost_per_token: 1.2e-6,
        cache_read_input_token_cost: 2.5e-8,
        cache_creation_input_token_cost: 3.75e-6,
      },
      "2026-12-15",
    );
    expect(row.inputPerM).toBe("0.2");
    expect(row.outputPerM).toBe("1.2");
    expect(row.cacheReadPerM).toBe("0.025");
    expect(row.cacheWritePerM).toBe("3.75");
    expect(row.tierThreshold).toBeNull();
  });

  it("reads the long-context tier from *_above_Nk_tokens keys", () => {
    const row = toPricingRow(
      "m",
      {
        input_cost_per_token: 2e-6,
        output_cost_per_token: 1.2e-5,
        input_cost_per_token_above_200k_tokens: 4e-6,
        output_cost_per_token_above_200k_tokens: 1.8e-5,
        cache_read_input_token_cost_above_200k_tokens: 4e-7,
        input_cost_per_token_above_200k_tokens_priority: 9e-6,
      },
      "2026-12-15",
    );
    expect(row.tierThreshold).toBe(200_000);
    expect(row.tierInputPerM).toBe("4");
    expect(row.tierOutputPerM).toBe("18");
    expect(row.tierCacheReadPerM).toBe("0.4");
  });

  it("drops a reasoning price equal to the output price", () => {
    const row = toPricingRow(
      "m",
      { input_cost_per_token: 1e-6, output_cost_per_token: 9e-6, output_cost_per_reasoning_token: 9e-6 },
      "2026-12-15",
    );
    expect(row.reasoningPerM).toBeNull();
  });

  it("throws when the base prices are missing", () => {
    expect(() => toPricingRow("m", {}, "2026-12-15")).toThrow();
  });
});

describe("pricesDiffer", () => {
  const base = toPricingRow("m", { input_cost_per_token: 1e-6, output_cost_per_token: 5e-6 }, "x");

  it("treats database-padded decimals as equal", () => {
    expect(pricesDiffer(base, { ...base, inputPerM: "1.000000", outputPerM: "5.000000" })).toBe(false);
  });

  it("detects a changed price", () => {
    expect(pricesDiffer(base, { ...base, outputPerM: "4" })).toBe(true);
  });

  it("detects a price appearing where there was none", () => {
    expect(pricesDiffer(base, { ...base, cacheReadPerM: "0.1" })).toBe(true);
  });
});
