/**
 * Loads the rest of the local Bible library after the API is already serving.
 *
 * A free Render instance has an ephemeral disk and a deploy timeout: blocking
 * boot on fifty translations would trade the whole app for a slow one. The
 * first few versions are loaded synchronously by `load:content`; this walks the
 * remaining ids from `BOOT_BIBLE_IDS` in the background. Each translation is
 * written as it arrives, and the next boot skips the ones already present.
 */

import { gunzipSync } from "node:zlib";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { all, exec } from "./client.ts";
import { BOOT_BIBLE_IDS } from "./bootBibleIds.ts";
import { loadBibles } from "./loadBibles.ts";

/**
 * One translation upstream no longer offers as complete, so it cannot be
 * re-fetched: the Portuguese Biblia Sagrada Livre is exported from the local
 * library instead (1.8 MB gzipped). Importing it is idempotent.
 */
const BUNDLED_PATCH = new URL("../../../assets/bootstrap/bible-por_bsl.db.gz", import.meta.url);
const BUNDLED_PATCH_ID = "por_bsl";

function importBundledPatch(): void {
  const path = join(tmpdir(), `hymnora-bible-patch-${process.pid}.db`);
  writeFileSync(path, gunzipSync(readFileSync(BUNDLED_PATCH)));
  try {
    exec(`ATTACH DATABASE '${path.replaceAll("'", "''")}' AS patch`);
    try {
      for (const table of ["bible_versions", "bible_books", "bible_chapters", "bible_verses"]) {
        exec(`INSERT OR REPLACE INTO ${table} SELECT * FROM patch.${table}`);
      }
    } finally {
      exec("DETACH DATABASE patch");
    }
  } finally {
    unlinkSync(path);
  }
}

export async function backfillBibleVersions(): Promise<void> {
  let present = new Set(all<{ id: string }>("SELECT id FROM bible_versions").map((row) => row.id));
  if (!present.has(BUNDLED_PATCH_ID)) {
    console.log(`[backfill] importing the bundled ${BUNDLED_PATCH_ID} translation`);
    importBundledPatch();
    present = new Set(all<{ id: string }>("SELECT id FROM bible_versions").map((row) => row.id));
  }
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
