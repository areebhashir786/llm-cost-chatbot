import { expect } from "storybook/test";
import preview from "../../../.storybook/preview";
import { ContextMeter } from "./ContextMeter";

const meta = preview.meta({ component: ContextMeter });

export const Empty = meta.story({ args: { used: 0, contextWindow: 200_000 } });

export const BarelyUsed = meta.story({
  args: { used: 1_620, contextWindow: 1_000_000 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/<1%/)).toBeVisible();
  },
});

export const Half = meta.story({ args: { used: 100_000, contextWindow: 200_000 } });

export const NearlyFull = meta.story({
  args: { used: 190_000, contextWindow: 200_000 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "95");
  },
});
