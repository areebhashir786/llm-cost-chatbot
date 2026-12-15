import Decimal from "decimal.js";

/**
 * Formats a USD amount for display. Small amounts keep enough significant
 * digits to be meaningful: $0.000042 rather than $0.00.
 */
export function formatUsd(amount: string | number): string {
  const d = new Decimal(amount);
  if (d.isZero()) return "$0.00";
  const abs = d.abs();
  if (abs.gte(1)) return `$${d.toFixed(2)}`;
  if (abs.gte(0.01)) return `$${d.toFixed(4)}`;
  // Tiny amounts keep 2 significant digits (with trailing zeros, so $0.0040 not $0.004).
  return `$${d.toPrecision(2)}`;
}

export function formatTokens(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

export function formatPerM(pricePerM: string): string {
  return `$${new Decimal(pricePerM).toSignificantDigits(4).toFixed()}`;
}
