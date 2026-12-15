import type { CostBreakdown as Breakdown, NormalizedUsage, PricingRow } from "@/lib/cost/types";
import { formatPerM, formatTokens, formatUsd } from "@/lib/cost/format";

export interface CostBreakdownProps {
  usage: NormalizedUsage;
  cost: Breakdown;
  pricing: PricingRow;
  latencyMs?: number;
}

const WARNING_TEXT: Record<string, string> = {
  cache_read_price_missing: "No cache-read price listed; cached tokens billed at the input rate.",
  cache_write_price_missing: "No cache-write price listed; cache writes billed at the input rate.",
  estimated_usage: "Stopped before the provider reported usage. Token counts are estimated at about 4 characters per token.",
};

export function CostBreakdown({ usage, cost, pricing, latencyMs }: CostBreakdownProps) {
  const t = cost.tierApplied;
  // Same rate choices as the cost engine, so each row's rate matches its cost.
  const inputRate = (t && pricing.tierInputPerM) || pricing.inputPerM;
  const outputRate = (t && pricing.tierOutputPerM) || pricing.outputPerM;
  const rows = [
    { label: "Input", tokens: usage.uncachedInput, rate: inputRate, amount: cost.inputCost },
    { label: "Cached input", tokens: usage.cachedInput, rate: (t && pricing.tierCacheReadPerM) || pricing.cacheReadPerM || inputRate, amount: cost.cachedCost },
    { label: "Cache write", tokens: usage.cacheWrite, rate: pricing.cacheWritePerM || inputRate, amount: cost.cacheWriteCost },
    { label: "Output", tokens: usage.output, rate: outputRate, amount: cost.outputCost },
    { label: "Reasoning", tokens: usage.reasoning, rate: (!t && pricing.reasoningPerM) || outputRate, amount: cost.reasoningCost },
  ].filter((r) => r.tokens > 0);

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mb-2 flex flex-wrap gap-1.5">
        {cost.tierApplied && (
          <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
            Long-context rate (&gt;{formatTokens(pricing.tierThreshold ?? 0)} tokens)
          </span>
        )}
        {cost.isEstimate && (
          <span className="rounded bg-zinc-200 px-1.5 py-0.5 font-medium text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
            Estimate
          </span>
        )}
      </div>
      <table className="w-full tabular-nums">
        <caption className="sr-only">Cost breakdown for this reply</caption>
        <thead className="text-left text-zinc-500 dark:text-zinc-400">
          <tr>
            <th className="pb-1 font-normal">Line</th>
            <th className="pb-1 text-right font-normal">Tokens</th>
            <th className="pb-1 text-right font-normal">Rate / 1M</th>
            <th className="pb-1 text-right font-normal">Cost</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td className="py-0.5">{r.label}</td>
              <td className="py-0.5 text-right">{formatTokens(r.tokens)}</td>
              <td className="py-0.5 text-right text-zinc-500 dark:text-zinc-400">{formatPerM(r.rate)}</td>
              <td className="py-0.5 text-right">{formatUsd(r.amount)}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={4} className="py-1 text-zinc-500 dark:text-zinc-400">No tokens billed.</td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className="border-t border-zinc-200 font-semibold dark:border-zinc-800">
            <td className="pt-1" colSpan={3}>Total</td>
            <td className="pt-1 text-right">{formatUsd(cost.total)}</td>
          </tr>
        </tfoot>
      </table>
      {cost.warnings.map((w) => (
        <p key={w} className="mt-2 text-zinc-500 dark:text-zinc-400">{WARNING_TEXT[w] ?? w}</p>
      ))}
      <p className="mt-2 text-zinc-500 dark:text-zinc-400">
        {latencyMs !== undefined && <>Latency {(latencyMs / 1000).toFixed(1)}s · </>}
        Prices from {pricing.source === "manual" ? "manual override" : "LiteLLM"}, {pricing.effectiveFrom.slice(0, 10)}
      </p>
    </div>
  );
}
