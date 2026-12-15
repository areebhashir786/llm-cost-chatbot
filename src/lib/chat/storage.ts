import type { ApiKeys } from "@/components/chat/KeySettings";
import type { ChatMessage } from "./types";

export interface StoredConversation {
  id: string;
  title: string;
  modelId: string;
  messages: ChatMessage[];
  updatedAt: number;
}

const KEYS = "llmcost.keys";
const SESSION = "llmcost.session";
const CONVERSATIONS = "llmcost.conversations";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the app still works for this tab.
  }
}

export const storage = {
  getKeys: () => read<ApiKeys>(KEYS, {}),
  setKeys: (keys: ApiKeys) => write(KEYS, keys),
  getSessionId: () => {
    let id = read<string | null>(SESSION, null);
    if (!id) {
      id = crypto.randomUUID();
      write(SESSION, id);
    }
    return id;
  },
  getConversations: () => read<StoredConversation[]>(CONVERSATIONS, []),
  setConversations: (list: StoredConversation[]) => write(CONVERSATIONS, list),
};
