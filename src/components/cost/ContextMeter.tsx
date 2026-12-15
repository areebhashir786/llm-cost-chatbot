import { formatTokens } from "@/lib/cost/format";

export interface ContextMeterProps {
  used: number;
  contextWindow: number;
}

/** How much of the model's context window the conversation now fills. */
export function ContextMeter({ used, contextWindow }: ContextMeterProps) {
  const pct = contextWindow > 0 ? Math.min(100, (used / contextWindow) * 100) : 0;
  const color = pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-500" : "bg-sky-500";

  return (
    <div className="text-xs">
      <div className="mb-1 flex justify-between text-zinc-500 dark:text-zinc-400">
        <span>Context used</span>
        <span className="tabular-nums">
          {formatTokens(used)} / {formatTokens(contextWindow)} ({pct < 1 && pct > 0 ? "<1" : Math.round(pct)}%)
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Context window used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
      >
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
