"use client";

import { useId, useState } from "react";
import type { CostBreakdown as Breakdown, NormalizedUsage, PricingRow } from "@/lib/cost/types";
import { promptTokens } from "@/lib/cost/types";
import { formatTokens, formatUsd } from "@/lib/cost/format";
import { CostBreakdown } from "./CostBreakdown";

export interface CostLineProps {
  usage: NormalizedUsage;
  cost: Breakdown;
  pricing: PricingRow;
  latencyMs?: number;
  defaultOpen?: boolean;
}

/** One-line cost summary under a reply. Click it to open the full breakdown. */
export function CostLine({ usage, cost, pricing, latencyMs, defaultOpen = false }: CostLineProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const outputTotal = usage.output + usage.reasoning;

  return (
    <div className="mt-1.5">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs tabular-nums text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        <span>{formatTokens(promptTokens(usage))} in</span>
        <span aria-hidden>·</span>
        <span>{formatTokens(outputTotal)} out</span>
        {usage.cachedInput > 0 && (
          <>
            <span aria-hidden>·</span>
            <span className="text-emerald-700 dark:text-emerald-400">{formatTokens(usage.cachedInput)} cached</span>
          </>
        )}
        <span aria-hidden>·</span>
        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
          {cost.isEstimate ? "~" : ""}
          {formatUsd(cost.total)}
        </span>
        <span aria-hidden className="text-zinc-400">{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <div id={panelId} className="mt-1 max-w-md">
          <CostBreakdown usage={usage} cost={cost} pricing={pricing} latencyMs={latencyMs} />
        </div>
      )}
    </div>
  );
}
