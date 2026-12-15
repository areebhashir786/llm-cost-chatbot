/**
 * Seeds providers and models, then syncs prices from LiteLLM into the
 * pricing table. Old rows are never edited: a price change closes the current
 * row (effective_to = now) and inserts a new one. A current row with
 * source = 'manual' is an override and is left alone.
 *
 * Run: npm run db:sync   (needs DATABASE_URL, run daily by GitHub Actions)
 */
import "dotenv/config";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "../src/db/client";
import { models, pricing, providers } from "../src/db/schema";
import { MODELS, PROVIDERS } from "../src/lib/catalog/models";
import {
  LITELLM_PRICES_URL,
  pricesDiffer,
  toPricingRow,
  type LiteLLMEntry,
} from "../src/lib/pricing/litellm";
import type { PricingRow } from "../src/lib/cost/types";

async function main() {
  const db = getDb();
  if (!db) throw new Error("DATABASE_URL is not set");

  for (const [id, p] of Object.entries(PROVIDERS)) {
    await db
      .insert(providers)
      .values({ id, name: p.name })
      .onConflictDoUpdate({ target: providers.id, set: { name: p.name } });
  }
  for (const m of MODELS) {
    const values = {
      id: m.id,
      providerId: m.provider,
      displayName: m.displayName,
      litellmKey: m.litellmKey,
      contextWindow: m.contextWindow,
      maxOutput: m.maxOutput,
      isActive: true,
    };
    await db
      .insert(models)
      .values(values)
      .onConflictDoUpdate({ target: models.id, set: values });
  }

  const res = await fetch(LITELLM_PRICES_URL);
  if (!res.ok) throw new Error(`LiteLLM fetch failed: ${res.status}`);
  const data = (await res.json()) as Record<string, LiteLLMEntry>;
  const now = new Date();

  let changed = 0;
  for (const m of MODELS) {
    const entry = data[m.litellmKey];
    if (!entry) {
      console.warn(`! ${m.litellmKey} missing from LiteLLM, kept current price`);
      continue;
    }
    const next = toPricingRow(m.id, entry, now.toISOString());

    const [current] = await db
      .select()
      .from(pricing)
      .where(and(eq(pricing.modelId, m.id), isNull(pricing.effectiveTo)))
      .limit(1);

    if (current?.source === "manual") {
      console.log(`= ${m.id}: manual override, skipped`);
      continue;
    }
    if (current && !pricesDiffer(current as unknown as PricingRow, next)) {
      console.log(`= ${m.id}: unchanged`);
      continue;
    }

    if (current) {
      await db
        .update(pricing)
        .set({ effectiveTo: now })
        .where(eq(pricing.id, current.id));
    }
    await db.insert(pricing).values({ ...next, effectiveFrom: now });
    changed++;
    console.log(`${current ? "~" : "+"} ${m.id}: input ${next.inputPerM}, output ${next.outputPerM} per 1M`);
  }
  console.log(`Done. ${changed} price row(s) added.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
