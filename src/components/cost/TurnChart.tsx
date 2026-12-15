"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TurnPoint } from "@/lib/chat/turns";
import { formatUsd } from "@/lib/cost/format";

export interface TurnChartProps {
  turns: TurnPoint[];
  height?: number;
}

/**
 * Cost of each reply, split into input and output. Input grows turn by turn
 * because every request re-sends the whole conversation.
 */
export function TurnChart({ turns, height = 180 }: TurnChartProps) {
  if (turns.length === 0) {
    return <p className="text-xs text-zinc-500 dark:text-zinc-400">The per-turn chart appears after the first reply.</p>;
  }
  return (
    <figure aria-label="Cost per turn, input versus output" className="text-zinc-500 dark:text-zinc-400">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={turns} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" strokeOpacity={0.15} />
          <XAxis dataKey="turn" tickLine={false} fontSize={11} tick={{ fill: "currentColor" }} stroke="currentColor" />
          <YAxis tickFormatter={(v: number) => formatUsd(v)} width={64} fontSize={11} tickLine={false} axisLine={false} tick={{ fill: "currentColor" }} />
          <Tooltip
            formatter={(v) => formatUsd(Number(v))}
            labelFormatter={(l) => `Turn ${l}`}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="inputCost" name="Input" stackId="c" fill="#0ea5e9" />
          <Bar dataKey="outputCost" name="Output" stackId="c" fill="#a855f7" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}
