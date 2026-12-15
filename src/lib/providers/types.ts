import type { NormalizedUsage } from "@/lib/cost/types";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  model: string;
  messages: ChatTurn[];
  system?: string;
  apiKey: string;
  maxOutputTokens?: number;
  signal?: AbortSignal;
}

export type StreamEvent =
  | { type: "text"; text: string }
  | { type: "usage"; usage: NormalizedUsage; providerModel?: string };

export type StreamChat = (req: ChatRequest) => AsyncGenerator<StreamEvent>;
