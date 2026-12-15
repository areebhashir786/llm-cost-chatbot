/**
 * Sample usage, costs and conversations shared by stories and tests.
 * Prices match the round-number TEST_PRICING-style rows below, so the
 * stories show stable numbers whatever the live prices are.
 */
import { calculateCost } from "@/lib/cost/engine";
import type { NormalizedUsage, PricingRow } from "@/lib/cost/types";
import type { ChatMessage, ModelOption } from "@/lib/chat/types";

const pricing = (id: string, input: string, output: string, cacheRead: string | null, extra: Partial<PricingRow> = {}): PricingRow => ({
  id: `fixture:${id}`,
  modelId: id,
  inputPerM: input,
  outputPerM: output,
  cacheReadPerM: cacheRead,
  cacheWritePerM: null,
  reasoningPerM: null,
  tierThreshold: null,
  tierInputPerM: null,
  tierOutputPerM: null,
  tierCacheReadPerM: null,
  source: "snapshot",
  effectiveFrom: "2026-12-15",
  ...extra,
});

export const FIXTURE_MODELS: ModelOption[] = [
  { id: "gpt-5.5", provider: "openai", providerName: "OpenAI", displayName: "GPT-5.5", contextWindow: 1_050_000, pricing: pricing("gpt-5.5", "5", "30", "0.5", { tierThreshold: 272_000, tierInputPerM: "10", tierOutputPerM: "45", tierCacheReadPerM: "1" }) },
  { id: "gpt-5.4-mini", provider: "openai", providerName: "OpenAI", displayName: "GPT-5.4 mini", contextWindow: 272_000, pricing: pricing("gpt-5.4-mini", "0.75", "4.5", "0.075") },
  { id: "claude-sonnet-5-5", provider: "anthropic", providerName: "Anthropic", displayName: "Claude Sonnet 5.5", contextWindow: 1_000_000, pricing: pricing("claude-sonnet-5-5", "2", "10", "0.1", { cacheWritePerM: "2.5" }) },
  { id: "claude-haiku-4-5", provider: "anthropic", providerName: "Anthropic", displayName: "Claude Haiku 4.5", contextWindow: 200_000, pricing: pricing("claude-haiku-4-5", "1", "5", "0.1", { cacheWritePerM: "1.25" }) },
  { id: "gemini-3.8-flash", provider: "google", providerName: "Google Gemini", displayName: "Gemini 3.8 Flash", contextWindow: 1_048_576, pricing: pricing("gemini-3.8-flash", "0.75", "3.75", "0.075") },
  { id: "grok-4.3", provider: "xai", providerName: "xAI Grok", displayName: "Grok 4.3", contextWindow: 1_000_000, pricing: pricing("grok-4.3", "1.25", "2.5", "0.2", { tierThreshold: 200_000, tierInputPerM: "2.5", tierOutputPerM: "5", tierCacheReadPerM: "0.4" }) },
];

const model = (id: string) => FIXTURE_MODELS.find((m) => m.id === id)!;

function priced(usage: NormalizedUsage, modelId: string, isEstimate = false) {
  const p = model(modelId).pricing;
  return { usage, pricing: p, cost: calculateCost(usage, p, { isEstimate }), modelId };
}

export const usageStates = {
  normal: priced({ uncachedInput: 1240, cachedInput: 0, cacheWrite: 0, output: 380, reasoning: 0 }, "gpt-5.5"),
  cachedHeavy: priced({ uncachedInput: 150, cachedInput: 18_400, cacheWrite: 420, output: 510, reasoning: 0 }, "claude-sonnet-5-5"),
  reasoningHeavy: priced({ uncachedInput: 900, cachedInput: 0, cacheWrite: 0, output: 300, reasoning: 4200 }, "gpt-5.5"),
  longContextTier: priced({ uncachedInput: 240_000, cachedInput: 40_000, cacheWrite: 0, output: 1200, reasoning: 0 }, "gpt-5.5"),
  tiny: priced({ uncachedInput: 12, cachedInput: 0, cacheWrite: 0, output: 3, reasoning: 0 }, "gpt-5.4-mini"),
  estimate: priced({ uncachedInput: 600, cachedInput: 0, cacheWrite: 0, output: 140, reasoning: 0 }, "gemini-3.8-flash", true),
};

/** A conversation where each turn re-sends a longer history. */
export const sampleConversation: ChatMessage[] = (() => {
  const turns = [
    ["What's the difference between a process and a thread?", 420, 0, 310],
    ["How do they share memory?", 760, 0, 280],
    ["Show me a Python example with threading.", 1080, 0, 520],
    ["Now the same with multiprocessing.", 1650, 0, 610],
    ["Which one should I use for a web scraper?", 2300, 0, 350],
    ["And for image resizing on 8 cores?", 2700, 0, 290],
  ] as const;
  const out: ChatMessage[] = [];
  turns.forEach(([question, input, cached, output], i) => {
    out.push({ id: `u${i}`, role: "user", content: question });
    const p = priced({ uncachedInput: input, cachedInput: cached, cacheWrite: 0, output, reasoning: 0 }, "gpt-5.4-mini");
    out.push({
      id: `a${i}`,
      role: "assistant",
      content: `Sample answer ${i + 1}. In the real app this is the model's reply.`,
      modelId: p.modelId,
      usage: p.usage,
      cost: p.cost,
      pricing: p.pricing,
      latencyMs: 1800 + i * 150,
      status: "done",
    });
  });
  return out;
})();
