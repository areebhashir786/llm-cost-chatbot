import { describe, expect, it } from "vitest";
import * as f from "@/lib/fixtures/provider-usage";
import { totalTokens } from "@/lib/cost/types";
import {
  mergeAnthropicUsage,
  normalizeAnthropicUsage,
  normalizeGeminiUsage,
  normalizeOpenAIUsage,
} from "./normalize";

describe("OpenAI", () => {
  it("maps a plain response", () => {
    expect(normalizeOpenAIUsage(f.openaiPlain)).toEqual({
      uncachedInput: 1240,
      cachedInput: 0,
      cacheWrite: 0,
      output: 380,
      reasoning: 0,
    });
  });

  it("subtracts cached from prompt and reasoning from completion", () => {
    const u = normalizeOpenAIUsage(f.openaiCachedReasoning);
    expect(u).toEqual({
      uncachedInput: 904,
      cachedInput: 4096,
      cacheWrite: 0,
      output: 400,
      reasoning: 1100,
    });
    expect(totalTokens(u)).toBe(f.openaiCachedReasoning.total_tokens);
  });

  it("subtracts cache writes from prompt tokens", () => {
    const u = normalizeOpenAIUsage({
      prompt_tokens: 3000,
      completion_tokens: 10,
      prompt_tokens_details: { cached_tokens: 1000, cache_write_tokens: 1500 },
    });
    expect(u.uncachedInput).toBe(500);
    expect(u.cacheWrite).toBe(1500);
  });

  it("handles missing detail objects", () => {
    const u = normalizeOpenAIUsage({ prompt_tokens: 10, completion_tokens: 5, prompt_tokens_details: null, completion_tokens_details: null });
    expect(u).toEqual({ uncachedInput: 10, cachedInput: 0, cacheWrite: 0, output: 5, reasoning: 0 });
  });
});

describe("xAI (OpenAI-compatible)", () => {
  it("does not subtract reasoning when total_tokens shows it is separate", () => {
    const u = normalizeOpenAIUsage(f.xaiSeparateReasoning);
    expect(u).toEqual({
      uncachedInput: 288,
      cachedInput: 512,
      cacheWrite: 0,
      output: 200,
      reasoning: 600,
    });
    expect(totalTokens(u)).toBe(f.xaiSeparateReasoning.total_tokens);
  });
});

describe("Anthropic", () => {
  it("merges message_start and message_delta, keeping input counts from the start", () => {
    const merged = mergeAnthropicUsage(f.anthropicStart, f.anthropicFinalDelta);
    expect(merged.input_tokens).toBe(150);
    expect(merged.output_tokens).toBe(900);
  });

  it("keeps cache reads and writes separate from input, splits thinking out of output", () => {
    const u = normalizeAnthropicUsage(mergeAnthropicUsage(f.anthropicStart, f.anthropicFinalDelta));
    expect(u).toEqual({
      uncachedInput: 150,
      cachedInput: 3200,
      cacheWrite: 420,
      output: 550,
      reasoning: 350,
    });
  });

  it("returns the start usage when there is no delta", () => {
    expect(mergeAnthropicUsage(f.anthropicStart, null)).toBe(f.anthropicStart);
  });
});

describe("Gemini", () => {
  it("subtracts cached content from prompt, keeps thoughts separate", () => {
    const u = normalizeGeminiUsage(f.geminiThinking);
    expect(u).toEqual({
      uncachedInput: 952,
      cachedInput: 2048,
      cacheWrite: 0,
      output: 400,
      reasoning: 700,
    });
    expect(totalTokens(u)).toBe(f.geminiThinking.totalTokenCount);
  });

  it("counts tool-use prompt tokens as input", () => {
    expect(normalizeGeminiUsage({ promptTokenCount: 100, toolUsePromptTokenCount: 50 }).uncachedInput).toBe(150);
  });
});
