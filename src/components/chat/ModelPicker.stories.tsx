import { expect, fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { FIXTURE_MODELS } from "@/lib/fixtures/chat";
import { ModelPicker } from "./ModelPicker";

const meta = preview.meta({
  component: ModelPicker,
  args: { models: FIXTURE_MODELS, value: "gpt-5.5", onChange: fn() },
});

export const AllKeysAdded = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText("$5 in / $30 out per 1M")).toBeVisible();
    await userEvent.selectOptions(canvas.getByLabelText("Model"), "claude-haiku-4-5");
    await expect(args.onChange).toHaveBeenCalledWith("claude-haiku-4-5");
  },
});

export const SomeKeysMissing = meta.story({
  args: { availableProviders: ["openai"] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("option", { name: "Claude Haiku 4.5 (add key)" })).toBeDisabled();
    await expect(canvas.getByRole("option", { name: "GPT-5.5" })).toBeEnabled();
  },
});
