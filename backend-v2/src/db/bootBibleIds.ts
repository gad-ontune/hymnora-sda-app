/**
 * The translations the local library carried, by upstream id.
 *
 * The boot content check loads the first few synchronously so the reader works
 * immediately; `backfillBibleVersions` walks the rest in the background. The
 * ids are the HelloAO catalogue ids, so the importer can fetch each one.
 */
export const BOOT_BIBLE_IDS = [
  "arb_vdv", "ben_irv", "gax_twf", "nya_bib", "dwr_ltw",
  "deu_elbbk", "luo_bib", "tbz_sim", "eng_asv", "eng_bbe",
  "eng_dby", "eng_gnv", "eng_kjv", "eng_ulb", "engwebp",
  "eng_ylt", "ewe_bib", "fra_lsg", "gmv_ltw", "gof_ltw",
  "hau_bib", "hinirv", "ibo_bib", "ind_ayt", "kik_bib",
  "swh_ulb", "swh_bib", "swh_onmm", "lin_bib", "lug_bib",
  "mdy_twf", "nde_bib", "nld_", "gaz_bib", "gaz_ebi",
  "por_bsl", "rus_syn", "sna_bib", "som_sim", "spa_rvg",
  "sus_pbt", "vie_vcb", "tur_ytc", "twi_aka", "twi_asa",
  "wol_mbs", "yor_bib", "ita_dio", "pol_ubg", "swe_fol",
  "tha_kjv", "cmn_cuv", "kor_old",
] as const;
