import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db/client";
import { pricing } from "@/db/schema";
import type { PricingRow } from "@/lib/cost/types";
import snapshot from "./snapshot.json";

const snapshotRows = snapshot.rows as PricingRow[];

export const SNAPSHOT_VERIFIED_ON: string = snapshot.verifiedOn;

export function getSnapshotPricing(modelId: string): PricingRow | undefined {
  return snapshotRows.find((r) => r.modelId === modelId);
}

export function getAllSnapshotPricing(): PricingRow[] {
  return snapshotRows;
}

/**
 * Current pricing for a model: the open row in the database when one is
 * configured, otherwise the bundled snapshot.
 */
export async function getCurrentPricing(modelId: string): Promise<PricingRow | undefined> {
  const db = getDb();
  if (db) {
    const [row] = await db
      .select()
      .from(pricing)
      .where(and(eq(pricing.modelId, modelId), isNull(pricing.effectiveTo)))
      .limit(1);
    if (row) {
      return {
        ...row,
        effectiveFrom: row.effectiveFrom.toISOString(),
      };
    }
  }
  return getSnapshotPricing(modelId);
}
