import type { ChatMessage } from "@/lib/chat/types";
import { CostLine } from "@/components/cost/CostLine";

export interface MessageBubbleProps {
  message: ChatMessage;
  modelName?: string;
}

export function MessageBubble({ message, modelName }: MessageBubbleProps) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start">
      {modelName && <span className="mb-0.5 text-xs text-zinc-500 dark:text-zinc-400">{modelName}</span>}
      <div className="max-w-[90%] whitespace-pre-wrap rounded-2xl bg-zinc-100 px-4 py-2 text-sm dark:bg-zinc-800">
        {message.content || (message.status === "streaming" ? <span className="animate-pulse text-zinc-600 dark:text-zinc-300">Thinking…</span> : null)}
      </div>
      {message.status === "error" && (
        <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">{message.error}</p>
      )}
      {message.status === "stopped" && !message.cost && (
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Stopped.</p>
      )}
      {message.usage && message.cost && message.pricing && (
        <CostLine usage={message.usage} cost={message.cost} pricing={message.pricing} latencyMs={message.latencyMs} />
      )}
    </div>
  );
}
