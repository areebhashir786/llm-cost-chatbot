"use client";

import { useEffect, useRef, useState } from "react";
import { CostPanel } from "@/components/cost/CostPanel";
import { KeySettings, type ApiKeys } from "./KeySettings";
import { MessageBubble } from "./MessageBubble";
import { ModelPicker } from "./ModelPicker";
import { conversationTotal, estimateUsage } from "@/lib/chat/turns";
import { calculateCost } from "@/lib/cost/engine";
import { storage, type StoredConversation } from "@/lib/chat/storage";
import type { ChatMessage, ChatServerEvent, ModelOption } from "@/lib/chat/types";
import { formatUsd } from "@/lib/cost/format";
import type { ProviderId } from "@/lib/cost/types";

export interface ChatAppProps {
  models: ModelOption[];
  providers: { id: ProviderId; name: string; keyUrl: string }[];
  pricesVerifiedOn: string;
  /** Shown when the visitor has no conversations yet. */
  demoConversation?: StoredConversation;
}

function newConversation(modelId: string): StoredConversation {
  return { id: crypto.randomUUID(), title: "New chat", modelId, messages: [], updatedAt: Date.now() };
}

export function ChatApp({ models, providers, pricesVerifiedOn, demoConversation }: ChatAppProps) {
  const [keys, setKeys] = useState<ApiKeys>({});
  const [conversations, setConversations] = useState<StoredConversation[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const settingsRef = useRef<HTMLDialogElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load saved state once, in the browser.
  useEffect(() => {
    const saved = storage.getConversations();
    const list = saved.length > 0 ? saved : demoConversation ? [demoConversation] : [newConversation(models[0].id)];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setKeys(storage.getKeys());
    setConversations(list);
    setActiveId(list[0].id);
  }, [demoConversation, models]);

  useEffect(() => {
    if (conversations.length > 0) storage.setConversations(conversations);
  }, [conversations]);

  const active = conversations.find((c) => c.id === activeId);
  const model = models.find((m) => m.id === active?.modelId) ?? models[0];
  const availableProviders = providers.filter((p) => keys[p.id]).map((p) => p.id);
  const hasKey = Boolean(keys[model.provider]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [active?.messages]);

  function update(id: string, fn: (c: StoredConversation) => StoredConversation) {
    setConversations((list) => list.map((c) => (c.id === id ? { ...fn(c), updatedAt: Date.now() } : c)));
  }

  function patchMessage(convId: string, msgId: string, patch: Partial<ChatMessage>) {
    update(convId, (c) => ({
      ...c,
      messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)),
    }));
  }

  async function send() {
    const text = input.trim();
    if (!text || !active || busy || !hasKey) return;

    const convId = active.id;
    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: "user", content: text };
    const replyId = crypto.randomUUID();
    const history = [...active.messages, userMsg];

    update(convId, (c) => ({
      ...c,
      title: c.messages.length === 0 ? text.slice(0, 60) : c.title,
      messages: [...history, { id: replyId, role: "assistant", content: "", modelId: model.id, status: "streaming" }],
    }));
    setInput("");
    setBusy(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let reply = "";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-api-key": keys[model.provider]!,
          "x-session-id": storage.getSessionId(),
        },
        body: JSON.stringify({
          modelId: model.id,
          conversationId: convId,
          messages: history.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: "Request failed." }));
        patchMessage(convId, replyId, { status: "error", error: err.error });
        return;
      }

      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as ChatServerEvent;
          if (event.type === "text") {
            reply += event.text;
            patchMessage(convId, replyId, { content: reply });
          } else if (event.type === "done") {
            patchMessage(convId, replyId, {
              status: "done",
              usage: event.usage,
              cost: event.cost,
              pricing: event.pricing,
              latencyMs: event.latencyMs,
            });
          } else {
            patchMessage(convId, replyId, { status: "error", error: event.message });
          }
        }
      }
    } catch (err) {
      if (controller.signal.aborted) {
        // No provider usage arrives for a stopped reply: show the same estimate the server saves.
        const usage = estimateUsage(history, reply);
        patchMessage(convId, replyId, {
          status: "stopped",
          usage,
          cost: calculateCost(usage, model.pricing, { isEstimate: true }),
          pricing: model.pricing,
        });
      } else {
        patchMessage(convId, replyId, { status: "error", error: err instanceof Error ? err.message : "Network error." });
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  function startNew() {
    const c = newConversation(model.id);
    setConversations((list) => [c, ...list]);
    setActiveId(c.id);
  }

  if (!active) return null;

  return (
    <div className="flex h-dvh text-zinc-900 dark:text-zinc-100">
      {/* Conversations */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-zinc-200 p-3 md:flex dark:border-zinc-800">
        <button
          type="button"
          onClick={startNew}
          className="mb-3 rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          + New chat
        </button>
        <nav aria-label="Conversations" className="flex-1 overflow-y-auto">
          <ul className="flex flex-col gap-0.5">
            {conversations
              .toSorted((a, b) => b.updatedAt - a.updatedAt)
              .map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(c.id)}
                    aria-current={c.id === activeId ? "page" : undefined}
                    className={`flex w-full justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm ${
                      c.id === activeId ? "bg-zinc-100 dark:bg-zinc-800" : "hover:bg-zinc-50 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <span className="truncate">{c.title}</span>
                    <span className="shrink-0 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">{formatUsd(conversationTotal(c.messages))}</span>
                  </button>
                </li>
              ))}
          </ul>
        </nav>
        <button
          type="button"
          onClick={() => settingsRef.current?.showModal()}
          className="mt-3 rounded-md px-3 py-1.5 text-left text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          API keys ({availableProviders.length}/{providers.length})
        </button>
      </aside>

      {/* Chat */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-end justify-between gap-3 border-b border-zinc-200 p-3 dark:border-zinc-800">
          <ModelPicker
            models={models}
            value={model.id}
            availableProviders={availableProviders}
            onChange={(id) => update(active.id, (c) => ({ ...c, modelId: id }))}
          />
          <button
            type="button"
            onClick={() => settingsRef.current?.showModal()}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm md:hidden dark:border-zinc-700"
          >
            Keys
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="mx-auto flex max-w-3xl flex-col gap-4">
            {active.messages.length === 0 && (
              <div className="py-16 text-center text-sm text-zinc-500 dark:text-zinc-400">
                <p className="text-base font-medium text-zinc-800 dark:text-zinc-200">Every reply shows what it cost.</p>
                <p className="mt-1">Pick a model, add its API key, and send a message.</p>
              </div>
            )}
            {active.messages.map((m) => (
              <MessageBubble key={m.id} message={m} modelName={models.find((x) => x.id === m.modelId)?.displayName} />
            ))}
            <div ref={bottomRef} />
          </div>
        </div>

        <form
          className="border-t border-zinc-200 p-3 dark:border-zinc-800"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <div className="mx-auto flex max-w-3xl gap-2">
            <label htmlFor="chat-input" className="sr-only">Message</label>
            <textarea
              id="chat-input"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={hasKey ? `Message ${model.displayName}` : `Add your ${model.providerName} API key to chat`}
              disabled={!hasKey}
              className="flex-1 resize-none rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
            />
            {busy ? (
              <button type="button" onClick={() => abortRef.current?.abort()} className="rounded-lg border border-zinc-300 px-4 text-sm dark:border-zinc-700">
                Stop
              </button>
            ) : (
              <button type="submit" disabled={!hasKey || !input.trim()} className="rounded-lg bg-zinc-900 px-4 text-sm text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900">
                Send
              </button>
            )}
          </div>
        </form>
      </main>

      {/* Costs */}
      <aside className="hidden w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l border-zinc-200 p-4 lg:flex dark:border-zinc-800">
        <CostPanel messages={active.messages} contextWindow={model.contextWindow} />
        <p className="mt-auto text-xs text-zinc-500 dark:text-zinc-400">Prices verified {pricesVerifiedOn}. Source: LiteLLM price list.</p>
      </aside>

      <dialog
        ref={settingsRef}
        aria-label="API keys"
        className="m-auto w-full max-w-md rounded-xl bg-white p-5 text-zinc-900 backdrop:bg-black/40 dark:bg-zinc-950 dark:text-zinc-100"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">API keys</h2>
          <button type="button" onClick={() => settingsRef.current?.close()} aria-label="Close" className="text-zinc-500 dark:text-zinc-400">
            ✕
          </button>
        </div>
        <KeySettings
          providers={providers}
          keys={keys}
          onSave={(k) => {
            setKeys(k);
            storage.setKeys(k);
          }}
        />
      </dialog>
    </div>
  );
}
