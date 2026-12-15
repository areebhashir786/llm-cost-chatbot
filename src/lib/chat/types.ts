import type { CostBreakdown, NormalizedUsage, PricingRow, ProviderId } from "@/lib/cost/types";

/** What the model picker and cost UI need to know about a model. */
export interface ModelOption {
  id: string;
  provider: ProviderId;
  providerName: string;
  displayName: string;
  contextWindow: number;
  pricing: PricingRow;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  modelId?: string;
  usage?: NormalizedUsage;
  cost?: CostBreakdown;
  pricing?: PricingRow;
  latencyMs?: number;
  status?: "streaming" | "done" | "stopped" | "error";
  error?: string;
}

/** Events streamed by POST /api/chat, one JSON object per line. */
export type ChatServerEvent =
  | { type: "text"; text: string }
  | {
      type: "done";
      usage: NormalizedUsage;
      cost: CostBreakdown;
      pricing: PricingRow;
      latencyMs: number;
      providerModel?: string;
    }
  | { type: "error"; message: string };

export interface ChatRequestBody {
  modelId: string;
  messages: { role: "user" | "assistant"; content: string }[];
  conversationId: string;
}
