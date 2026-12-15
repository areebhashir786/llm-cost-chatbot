/**
 * Builds src/lib/pricing/snapshot.json from LiteLLM's price list for the
 * models in src/lib/catalog/models.ts. The app uses this snapshot when no
 * database is configured. Run: npm run pricing:snapshot
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { MODELS } from "../src/lib/catalog/models";
import {
  LITELLM_PRICES_URL,
  toPricingRow,
  type LiteLLMEntry,
} from "../src/lib/pricing/litellm";
import type { PricingRow } from "../src/lib/cost/types";

async function main() {
  const res = await fetch(LITELLM_PRICES_URL);
  if (!res.ok) throw new Error(`LiteLLM fetch failed: ${res.status}`);
  const data = (await res.json()) as Record<string, LiteLLMEntry>;
  const today = new Date().toISOString().slice(0, 10);

  const rows: PricingRow[] = [];
  for (const model of MODELS) {
    const entry = data[model.litellmKey];
    if (!entry) {
      console.warn(`! ${model.litellmKey} not found in LiteLLM, skipped`);
      continue;
    }
    if (entry.max_input_tokens && entry.max_input_tokens !== model.contextWindow) {
      console.warn(
        `! ${model.id}: context window is ${entry.max_input_tokens} in LiteLLM, ${model.contextWindow} in models.ts`,
      );
    }
    rows.push({
      id: `snapshot:${model.id}`,
      ...toPricingRow(model.id, entry, today),
      source: "snapshot",
    });
    console.log(`✓ ${model.id}`);
  }

  const out = path.join(__dirname, "../src/lib/pricing/snapshot.json");
  writeFileSync(out, JSON.stringify({ verifiedOn: today, rows }, null, 2) + "\n");
  console.log(`Wrote ${rows.length} rows to ${out}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
