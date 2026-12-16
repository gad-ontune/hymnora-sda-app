/**
 * Loads the rest of the local Bible library after the API is already serving.
 *
 * A free Render instance has an ephemeral disk and a deploy timeout: blocking
 * boot on fifty translations would trade the whole app for a slow one. The
 * first few versions are loaded synchronously by `load:content`; this walks the
 * remaining ids from `BOOT_BIBLE_IDS` in the background. Each translation is
 * written as it arrives, and the next boot skips the ones already present.
 */

import { all } from "./client.ts";
import { BOOT_BIBLE_IDS } from "./bootBibleIds.ts";
import { loadBibles } from "./loadBibles.ts";

export async function backfillBibleVersions(): Promise<void> {
  const present = new Set(all<{ id: string }>("SELECT id FROM bible_versions").map((row) => row.id));
  const missing = BOOT_BIBLE_IDS.filter((id) => !present.has(id));
  if (missing.length === 0) {
    console.log("[backfill] every local Bible translation is present");
    return;
  }

  console.log(`[backfill] ${missing.length} Bible translation(s) missing; loading in the background`);
  const report = await loadBibles({ ids: missing });
  console.log(
    `[backfill] done — ${report.seeded.length} seeded, ${report.skipped.length} skipped, ${report.failed.length} failed, ${report.totals.verses.toLocaleString("en-KE")} verses`,
  );
}

/** Never let a background import take the API down. */
export function startContentBackfill(): void {
  void backfillBibleVersions().catch((error) => {
    console.error(`[backfill] ${error instanceof Error ? error.message : String(error)}`);
  });
}
