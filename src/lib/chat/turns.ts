import Decimal from "decimal.js";
import { sumAmounts } from "@/lib/cost/engine";
import { promptTokens, type NormalizedUsage } from "@/lib/cost/types";
import type { ChatMessage } from "./types";

export interface TurnPoint {
  turn: number;
  /** Uncached + cached + cache-write input cost, USD. */
  inputCost: number;
  /** Output + reasoning cost, USD. */
  outputCost: number;
  promptTokens: number;
}

/** One point per priced assistant reply, for the per-turn cost chart. */
export function toTurnPoints(messages: ChatMessage[]): TurnPoint[] {
  return messages
    .filter((m) => m.role === "assistant" && m.cost && m.usage)
    .map((m, i) => ({
      turn: i + 1,
      inputCost: new Decimal(m.cost!.inputCost)
        .plus(m.cost!.cachedCost)
        .plus(m.cost!.cacheWriteCost)
        .toNumber(),
      outputCost: new Decimal(m.cost!.outputCost).plus(m.cost!.reasoningCost).toNumber(),
      promptTokens: promptTokens(m.usage!),
    }));
}

export function conversationTotal(messages: ChatMessage[]): string {
  return sumAmounts(messages.flatMap((m) => (m.cost ? [m.cost.total] : [])));
}

/** Prompt size of the latest priced reply: how full the context window is. */
export function latestPromptTokens(messages: ChatMessage[]): number {
  for (let i = messages.length - 1; i >= 0; i--) {
    const u = messages[i].usage;
    if (u) return promptTokens(u) + u.output + u.reasoning;
  }
  return 0;
}

/** Rough token count (about 4 characters per token), used only for estimates. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/** Usage estimate for a reply stopped before the provider reported usage. */
export function estimateUsage(history: { content: string }[], reply: string): NormalizedUsage {
  return {
    uncachedInput: history.reduce((sum, m) => sum + estimateTokens(m.content), 0),
    cachedInput: 0,
    cacheWrite: 0,
    output: estimateTokens(reply),
    reasoning: 0,
  };
}
