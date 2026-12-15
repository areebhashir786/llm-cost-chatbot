import { expect } from "storybook/test";
import preview from "../../../.storybook/preview";
import { sampleConversation } from "@/lib/fixtures/chat";
import { toTurnPoints } from "@/lib/chat/turns";
import { TurnChart } from "./TurnChart";

const meta = preview.meta({
  component: TurnChart,
  decorators: [(Story) => <div style={{ width: 320 }}><Story /></div>],
});

export const GrowingHistory = meta.story({ args: { turns: toTurnPoints(sampleConversation) } });

export const SingleTurn = meta.story({ args: { turns: toTurnPoints(sampleConversation).slice(0, 1) } });

export const NoTurns = meta.story({
  args: { turns: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/appears after the first reply/)).toBeVisible();
  },
});
