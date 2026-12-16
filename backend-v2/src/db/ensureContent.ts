/**
 * Makes a fresh deployment hold the real library, not just the demo rows.
 *
 * `npm run seed` creates the sample content, but the 9,000+ hymn catalogue and
 * the Bible translations come from the two importers. A deployed instance has
 * an ephemeral disk, so on every boot it is a fresh database: this checks the
 * counts first and only imports what is actually missing. A populated database
 * pays one COUNT and nothing else.
 *
 * Usage: `npm run load:content`
 */

import { closeDatabase, get } from "./client.ts";
import { loadAllHymns } from "./loadAllHymns.ts";
import { loadBibles } from "./loadBibles.ts";

/** The complete catalogue is thousands of hymns; the demo seed is a handful. */
const HYMN_FLOOR = 1000;

/** Enough translations for a useful reader without a multi-gigabyte boot. */
const BOOT_BIBLE_IDS = ["eng_kjv", "swh_bib", "luo_bib"];

function count(sql: string): number {
  return Number(get<{ total: number }>(sql)?.total ?? 0);
}

async function main(): Promise<void> {
  const hymns = count("SELECT COUNT(*) AS total FROM hymns");
  if (hymns < HYMN_FLOOR) {
    console.log(`[content] ${hymns} hymns found; loading the full catalogue…`);
    const result = loadAllHymns();
    console.log(`[content] hymns loaded: CIS ${result.cis}, SDAH ${result.sdah}, errors ${result.errors.length}`);
  } else {
    console.log(`[content] hymns present (${hymns})`);
  }

  const chapters = count("SELECT COUNT(*) AS total FROM bible_chapters");
  if (chapters === 0) {
    console.log(`[content] no Bible chapters found; seeding ${BOOT_BIBLE_IDS.join(", ")}…`);
    const report = await loadBibles({ ids: BOOT_BIBLE_IDS });
    console.log(
      `[content] Bible seeded: ${report.seeded.length}, skipped ${report.skipped.length}, failed ${report.failed.length}, ${report.totals.verses} verse rows`,
    );
  } else {
    console.log(`[content] Bible present (${chapters} chapter rows)`);
  }
}

main()
  .catch((error) => {
    console.error(`[content] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  })
  .finally(() => {
    closeDatabase();
  });
