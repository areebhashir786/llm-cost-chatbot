import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const price = (name: string) => numeric(name, { precision: 14, scale: 6 });
const usd = (name: string) => numeric(name, { precision: 14, scale: 10 });

export const providers = pgTable("providers", {
  id: text("id").primaryKey(), // 'openai' | 'anthropic' | 'google' | 'xai'
  name: text("name").notNull(),
});

export const models = pgTable("models", {
  id: text("id").primaryKey(), // model ID sent to the provider
  providerId: text("provider_id")
    .notNull()
    .references(() => providers.id),
  displayName: text("display_name").notNull(),
  litellmKey: text("litellm_key").notNull(),
  contextWindow: integer("context_window").notNull(),
  maxOutput: integer("max_output").notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

/** One row per price period. A price change closes the old row and adds a new one. */
export const pricing = pgTable(
  "pricing",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    modelId: text("model_id")
      .notNull()
      .references(() => models.id),
    inputPerM: price("input_per_m").notNull(),
    outputPerM: price("output_per_m").notNull(),
    cacheReadPerM: price("cache_read_per_m"),
    cacheWritePerM: price("cache_write_per_m"),
    reasoningPerM: price("reasoning_per_m"),
    tierThreshold: integer("tier_threshold"),
    tierInputPerM: price("tier_input_per_m"),
    tierOutputPerM: price("tier_output_per_m"),
    tierCacheReadPerM: price("tier_cache_read_per_m"),
    source: text("source", { enum: ["litellm", "manual", "snapshot"] }).notNull(),
    effectiveFrom: timestamp("effective_from", { withTimezone: true }).notNull().defaultNow(),
    effectiveTo: timestamp("effective_to", { withTimezone: true }),
  },
  (t) => [index("pricing_model_current_idx").on(t.modelId, t.effectiveTo)],
);

export const conversations = pgTable("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: text("session_id").notNull(),
  modelId: text("model_id")
    .notNull()
    .references(() => models.id),
  title: text("title"),
  totalCost: usd("total_cost").notNull().default("0"),
  messageCount: integer("message_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Usage and cost columns are set on assistant rows only. Costs are a snapshot. */
export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    modelId: text("model_id").references(() => models.id),
    pricingId: text("pricing_id"),
    uncachedInput: integer("uncached_input"),
    cachedInput: integer("cached_input"),
    cacheWrite: integer("cache_write"),
    outputTokens: integer("output_tokens"),
    reasoningTokens: integer("reasoning_tokens"),
    inputCost: usd("input_cost"),
    cachedCost: usd("cached_cost"),
    cacheWriteCost: usd("cache_write_cost"),
    outputCost: usd("output_cost"),
    reasoningCost: usd("reasoning_cost"),
    totalCost: usd("total_cost"),
    isEstimate: boolean("is_estimate").notNull().default(false),
    latencyMs: integer("latency_ms"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("messages_conversation_idx").on(t.conversationId, t.createdAt)],
);
