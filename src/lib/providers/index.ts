import type { ProviderId } from "@/lib/cost/types";
import { streamAnthropic } from "./anthropic";
import { streamGemini } from "./google";
import { streamOpenAI, streamXai } from "./openai";
import type { StreamChat } from "./types";

export const streamers: Record<ProviderId, StreamChat> = {
  openai: streamOpenAI,
  anthropic: streamAnthropic,
  google: streamGemini,
  xai: streamXai,
};

/** Maps provider SDK errors to a short message that never echoes the key. */
export function toFriendlyError(err: unknown): { status: number; message: string } {
  const status =
    typeof err === "object" && err !== null && "status" in err && typeof err.status === "number"
      ? err.status
      : 500;
  if (status === 401 || status === 403) return { status, message: "The API key was rejected. Check it in Settings." };
  if (status === 404) return { status, message: "This model isn't available for your API key." };
  if (status === 429) return { status, message: "Rate limited or out of credit with this provider. Try again shortly." };
  if (status === 400) return { status, message: "The provider rejected the request (400). The conversation may be too long for this model." };
  if (err instanceof Error && err.name === "AbortError") return { status: 499, message: "Stopped." };
  return { status: 502, message: "The provider returned an error. Try again." };
}
