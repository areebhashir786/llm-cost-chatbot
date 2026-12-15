import { expect } from "storybook/test";
import preview from "../../../.storybook/preview";
import { sampleConversation, usageStates } from "@/lib/fixtures/chat";
import { MessageBubble } from "./MessageBubble";

const meta = preview.meta({ component: MessageBubble });

export const UserMessage = meta.story({ args: { message: sampleConversation[0] } });

export const PricedReply = meta.story({
  args: { message: sampleConversation[1], modelName: "GPT-5.4 mini" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /in.*out/ })).toBeVisible();
  },
});

export const Streaming = meta.story({
  args: { message: { id: "s", role: "assistant", content: "", status: "streaming" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Thinking…")).toBeVisible();
  },
});

export const ErrorState = meta.story({
  name: "Error",
  args: {
    message: { id: "e", role: "assistant", content: "", status: "error", error: "The API key was rejected. Check it in Settings." },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent("API key was rejected");
  },
});

export const StoppedWithEstimate = meta.story({
  args: {
    message: {
      id: "x",
      role: "assistant",
      content: "Here is the start of an answer that was stopped…",
      status: "stopped",
      ...usageStates.estimate,
    },
  },
});
