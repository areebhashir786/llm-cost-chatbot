import { expect, fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { PROVIDERS } from "@/lib/catalog/models";
import type { ProviderId } from "@/lib/cost/types";
import { KeySettings } from "./KeySettings";

const providers = (Object.keys(PROVIDERS) as ProviderId[]).map((id) => ({ id, ...PROVIDERS[id] }));

const meta = preview.meta({
  component: KeySettings,
  decorators: [(Story) => <div style={{ maxWidth: 420 }}><Story /></div>],
  args: { providers, keys: {}, onSave: fn() },
});

export const NoKeys = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText("OpenAI API key"), "  sk-test-123  ");
    await userEvent.click(canvas.getByRole("button", { name: "Save keys" }));
    await expect(args.onSave).toHaveBeenCalledWith({ openai: "sk-test-123" });
    await expect(canvas.getByRole("status")).toHaveTextContent("Saved");
  },
});

export const SomeKeysSaved = meta.story({
  args: { keys: { openai: "sk-test-123", anthropic: "sk-ant-test" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Anthropic API key")).toHaveValue("sk-ant-test");
    await expect(canvas.getByLabelText("OpenAI API key")).toHaveAttribute("type", "password");
  },
});
