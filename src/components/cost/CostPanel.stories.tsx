import { expect } from "storybook/test";
import preview from "../../../.storybook/preview";
import { sampleConversation } from "@/lib/fixtures/chat";
import { CostPanel } from "./CostPanel";

const meta = preview.meta({
  component: CostPanel,
  decorators: [(Story) => <div style={{ width: 320 }}><Story /></div>],
});

export const SixTurns = meta.story({
  args: { messages: sampleConversation, contextWindow: 272_000 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Conversation total")).toBeVisible();
    // Input on the last turn is several times the first, so the explainer shows.
    await expect(canvas.getByText(/re-sends the whole conversation/)).toBeVisible();
  },
});

export const EmptyConversation = meta.story({
  args: { messages: [], contextWindow: 272_000 },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText("$0.00")).toHaveLength(2);
  },
});
