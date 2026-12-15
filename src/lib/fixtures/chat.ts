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
  effectiveFrom: "2026-12-14",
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
    ["What's the difference between a process and a thread?", 420, 0, 310,
      "A process is a running program with its own memory space. A thread runs inside a process and shares that process's memory with its other threads.\n\nProcesses are isolated, so a crash in one doesn't take down the others. Threads are lighter to create and switch between, but they need locks around shared data."],
    ["How do they share memory?", 760, 0, 280,
      "Threads share the heap directly, so any thread can read or write the same objects. Processes don't share memory by default: they pass data through pipes, sockets or queues, or map a shared-memory block explicitly."],
    ["Show me a Python example with threading.", 1080, 0, 520,
      "from concurrent.futures import ThreadPoolExecutor\nimport requests\n\nurls = [\"https://example.com\"] * 10\n\nwith ThreadPoolExecutor(max_workers=5) as pool:\n    pages = list(pool.map(requests.get, urls))\n\nprint(len(pages))"],
    ["Now the same with multiprocessing.", 1650, 0, 610,
      "from concurrent.futures import ProcessPoolExecutor\n\ndef work(n):\n    return sum(i * i for i in range(n))\n\nif __name__ == \"__main__\":\n    with ProcessPoolExecutor() as pool:\n        print(list(pool.map(work, [10**6] * 8)))"],
    ["Which one should I use for a web scraper?", 2300, 0, 350,
      "Threads. A scraper spends most of its time waiting on the network, and Python releases the GIL while it waits, so threads (or asyncio) give you the speed-up without the overhead of extra processes."],
    ["And for image resizing on 8 cores?", 2700, 0, 290,
      "Processes. Resizing is CPU-bound, and the GIL lets only one thread run Python code at a time. A ProcessPoolExecutor with 8 workers uses all 8 cores."],
  ] as const;
  const out: ChatMessage[] = [];
  turns.forEach(([question, input, cached, output, answer], i) => {
    out.push({ id: `u${i}`, role: "user", content: question });
    const p = priced({ uncachedInput: input, cachedInput: cached, cacheWrite: 0, output, reasoning: 0 }, "gpt-5.4-mini");
    out.push({
      id: `a${i}`,
      role: "assistant",
      content: answer,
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
