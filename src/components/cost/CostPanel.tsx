"use client";

import Decimal from "decimal.js";
import type { ChatMessage } from "@/lib/chat/types";
import { conversationTotal, latestPromptTokens, toTurnPoints } from "@/lib/chat/turns";
import { formatUsd } from "@/lib/cost/format";
import { ContextMeter } from "./ContextMeter";
import { TurnChart } from "./TurnChart";

export interface CostPanelProps {
  messages: ChatMessage[];
  contextWindow: number;
}

/** Conversation totals, the per-turn chart and the context meter. */
export function CostPanel({ messages, contextWindow }: CostPanelProps) {
  const total = conversationTotal(messages);
  const turns = toTurnPoints(messages);
  const replies = messages.filter((m) => m.cost).length;
  const average = replies > 0 ? new Decimal(total).div(replies).toString() : "0";
  const growth =
    turns.length >= 2 && turns[0].inputCost > 0
      ? turns[turns.length - 1].inputCost / turns[0].inputCost
      : null;

  return (
    <section aria-label="Conversation cost" className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Conversation total</p>
          <p className="text-2xl font-semibold tabular-nums">{formatUsd(total)}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Average per reply</p>
          <p className="text-2xl font-semibold tabular-nums">{formatUsd(average)}</p>
        </div>
      </div>

      <div>
        <h2 className="mb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">Cost per turn</h2>
        <TurnChart turns={turns} />
        {growth !== null && growth >= 1.5 && (
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Input cost is {growth.toFixed(1)}× the first turn: each request re-sends the whole conversation.
          </p>
        )}
      </div>

      <ContextMeter used={latestPromptTokens(messages)} contextWindow={contextWindow} />
    </section>
  );
}
