import type { ProviderId } from "@/lib/cost/types";

export interface ModelInfo {
  /** The model ID sent to the provider's API. */
  id: string;
  provider: ProviderId;
  displayName: string;
  /** Key of this model in LiteLLM's model_prices_and_context_window.json. */
  litellmKey: string;
  contextWindow: number;
  maxOutput: number;
}

export const PROVIDERS: Record<ProviderId, { name: string; keyUrl: string }> = {
  openai: { name: "OpenAI", keyUrl: "https://platform.openai.com/api-keys" },
  anthropic: { name: "Anthropic", keyUrl: "https://console.anthropic.com/settings/keys" },
  google: { name: "Google Gemini", keyUrl: "https://aistudio.google.com/apikey" },
  xai: { name: "xAI Grok", keyUrl: "https://console.x.ai" },
};

/**
 * Models offered in the picker. Edit this list to add or remove models, then
 * run `npm run pricing:snapshot` (and `npm run db:seed` if you use a database).
 * Context window and max output come from LiteLLM at snapshot time.
 */
export const MODELS: ModelInfo[] = [
  { id: "gpt-6-sol", provider: "openai", displayName: "GPT-6 Sol", litellmKey: "gpt-6-sol", contextWindow: 922000, maxOutput: 128000 },
  { id: "gpt-5.5", provider: "openai", displayName: "GPT-5.5", litellmKey: "gpt-5.5", contextWindow: 1050000, maxOutput: 128000 },
  { id: "gpt-5.4-mini", provider: "openai", displayName: "GPT-5.4 mini", litellmKey: "gpt-5.4-mini", contextWindow: 272000, maxOutput: 128000 },
  { id: "claude-opus-5-5", provider: "anthropic", displayName: "Claude Opus 5.5", litellmKey: "claude-opus-5-5", contextWindow: 1000000, maxOutput: 128000 },
  { id: "claude-sonnet-5-5", provider: "anthropic", displayName: "Claude Sonnet 5.5", litellmKey: "claude-sonnet-5-5", contextWindow: 1000000, maxOutput: 128000 },
  { id: "claude-haiku-4-5", provider: "anthropic", displayName: "Claude Haiku 4.5", litellmKey: "claude-haiku-4-5", contextWindow: 200000, maxOutput: 64000 },
  { id: "gemini-3.1-pro-preview", provider: "google", displayName: "Gemini 3.1 Pro (preview)", litellmKey: "gemini/gemini-3.1-pro-preview", contextWindow: 1048576, maxOutput: 65536 },
  { id: "gemini-3.8-flash", provider: "google", displayName: "Gemini 3.8 Flash", litellmKey: "gemini/gemini-3.8-flash", contextWindow: 1048576, maxOutput: 65536 },
  { id: "gemini-3.5-flash-lite", provider: "google", displayName: "Gemini 3.5 Flash-Lite", litellmKey: "gemini/gemini-3.5-flash-lite", contextWindow: 1048576, maxOutput: 65536 },
  { id: "grok-4.7", provider: "xai", displayName: "Grok 4.7", litellmKey: "xai/grok-4.7", contextWindow: 500000, maxOutput: 500000 },
  { id: "grok-4.3", provider: "xai", displayName: "Grok 4.3", litellmKey: "xai/grok-4.3", contextWindow: 1000000, maxOutput: 1000000 },
];

export function getModel(id: string): ModelInfo | undefined {
  return MODELS.find((m) => m.id === id);
}
