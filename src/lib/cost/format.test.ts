import { describe, expect, it } from "vitest";
import { formatUsd } from "./format";

describe("formatUsd", () => {
  it("shows zero as $0.00", () => expect(formatUsd("0")).toBe("$0.00"));
  it("uses cents above $1", () => expect(formatUsd("12.345")).toBe("$12.35"));
  it("uses 4 decimals from 1 cent to $1", () => expect(formatUsd("0.0173")).toBe("$0.0173"));
  it("keeps 2 significant digits for tiny amounts, with trailing zeros", () => {
    expect(formatUsd("0.003975")).toBe("$0.0040");
    expect(formatUsd("0.0000225")).toBe("$0.000023");
  });
});
