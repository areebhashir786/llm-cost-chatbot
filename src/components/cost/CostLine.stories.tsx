import { expect } from "storybook/test";
import preview from "../../../.storybook/preview";
import { usageStates } from "@/lib/fixtures/chat";
import { CostLine } from "./CostLine";

const meta = preview.meta({ component: CostLine });

export const Normal = meta.story({
  args: { ...usageStates.normal, latencyMs: 1840 },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: /in.*out/ });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("table")).toBeVisible();
    await expect(canvas.getByText("Total")).toBeVisible();
  },
});

export const CachedHeavy = meta.story({
  args: { ...usageStates.cachedHeavy, latencyMs: 2100 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/18,400 cached/)).toBeVisible();
  },
});

export const ReasoningHeavy = meta.story({ args: { ...usageStates.reasoningHeavy, defaultOpen: true } });

export const LongContextTier = meta.story({
  args: { ...usageStates.longContextTier, defaultOpen: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Long-context rate/)).toBeVisible();
  },
});

export const TinyAmount = meta.story({
  args: { ...usageStates.tiny },
  play: async ({ canvas }) => {
    // Tiny costs keep significant digits instead of rounding to $0.00.
    await expect(canvas.getByText("$0.000023")).toBeVisible();
  },
});

export const Estimate = meta.story({
  args: { ...usageStates.estimate, defaultOpen: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^~/)).toBeVisible();
    await expect(canvas.getByText(/Token counts are estimated/)).toBeVisible();
  },
});
