/**
 * Rebuilds the whole hymn catalogue from the bundled JSON and Markdown sources.
 *
 * Each loader is idempotent (upserts keyed on hymn id), so this is safe to run
 * against a populated database and is what `npm run setup` uses to reach the
 * full 9,165-hymn catalogue. The search index is rebuilt last, once every
 * edition is in place, because `search_index` is fully derived from the hymn
 * tables.
 *
 * Usage: `npm run load:hymns`
 */

import { loadCisHymnals } from "./loadCisHymnals.ts";
import { loadHymns } from "./loadHymns.ts";
import { loadAfrican } from "./loadAfricanHymns.ts";
import { reindex } from "../modules/search/service.ts";

export function loadAllHymns(): { cis: number; sdah: number; skipped: number; errors: string[] } {
  const errors: string[] = [];

  /**
   * One source failing must not take the other sources down with it: the
   * SDAH JSON is not shipped in every checkout, and a deployment that has the
   * CIS library should still boot with thousands of hymns rather than crash
   * before the first one is written.
   */
  const loaded = (label: string, run: () => { loaded: number; skipped?: number | boolean; errors?: string[] }) => {
    try {
      const result = run();
      errors.push(...(result.errors ?? []));
      return result;
    } catch (error) {
      errors.push(`${label}: ${error instanceof Error ? error.message : String(error)}`);
      return { loaded: 0, skipped: 0 };
    }
  };

  // CIS first: it is the largest source, and its Swahili edition is what
  // suppresses the duplicate NZK load further down.
  const cis = loaded("CIS", loadCisHymnals);
  const sdah = loaded("SDAH", loadHymns);
  const african = loaded("African", loadAfrican);

  // Derive the search index only after the source tables are final.
  reindex();

  return {
    cis: cis.loaded,
    sdah: sdah.loaded,
    skipped: (typeof sdah.skipped === "number" ? sdah.skipped : 0) + (african.skipped ? african.loaded || 220 : 0),
    errors,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = loadAllHymns();
  console.log(`[all] CIS hymns   ${result.cis}`);
  console.log(`[all] SDAH hymns  ${result.sdah}`);
  console.log(`[all] search index rebuilt`);
  if (result.errors.length > 0) {
    console.log(`[all] errors      ${result.errors.length}`);
    for (const error of result.errors.slice(0, 20)) console.log(`  - ${error}`);
  } else {
    console.log(`[all] errors      0`);
  }
}
