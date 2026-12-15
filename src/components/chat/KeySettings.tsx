"use client";

import { useState } from "react";
import type { ProviderId } from "@/lib/cost/types";

export type ApiKeys = Partial<Record<ProviderId, string>>;

export interface KeySettingsProps {
  providers: { id: ProviderId; name: string; keyUrl: string }[];
  keys: ApiKeys;
  onSave: (keys: ApiKeys) => void;
}

/** One field per provider. Keys are kept in this browser only. */
export function KeySettings({ providers, keys, onSave }: KeySettingsProps) {
  const [draft, setDraft] = useState<ApiKeys>(keys);
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(draft);
        setSaved(true);
      }}
    >
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Keys stay in this browser and are sent only with your own requests. The server uses each key for one call and never stores it.
      </p>
      {providers.map((p) => (
        <div key={p.id} className="flex flex-col gap-1">
          <label htmlFor={`key-${p.id}`} className="text-xs font-medium">
            {p.name} API key
          </label>
          <input
            id={`key-${p.id}`}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={draft[p.id] ?? ""}
            onChange={(e) => {
              setSaved(false);
              setDraft({ ...draft, [p.id]: e.target.value.trim() });
            }}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-900"
          />
          <a href={p.keyUrl} target="_blank" rel="noreferrer" className="text-xs text-sky-700 hover:underline dark:text-sky-400">
            Get a key
          </a>
        </div>
      ))}
      <div className="flex items-center gap-3">
        <button type="submit" className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900">
          Save keys
        </button>
        {saved && <span role="status" className="text-xs text-emerald-700 dark:text-emerald-400">Saved</span>}
      </div>
    </form>
  );
}
