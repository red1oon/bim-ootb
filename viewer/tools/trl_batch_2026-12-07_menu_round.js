// trl_batch_2026-12-07_menu_round.js — the leading questions of Talk's "Menu" chain (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "Menu opening round — build spec (2026-12-07)").
// The opening round's eight lines (owner's words, 2026-12-07) + the second round's two own lines (save / open) + the second round's template "Do you want {name}?" (name = the rail's own pill name).
// Applied ONCE by `node viewer/tools/trl_add_batch.js viewer/tools/trl_batch_2026-12-07_menu_round.js`, then build_trl.js.
// PROVENANCE: ENGLISH ONLY. Talk's voice is English (the Vosk model + the Kokoro / browser voice are English), so no machine translation is shipped: every locale carries the English as trl="N"
// (counted apart by the tool) until a speaker of that language reviews a translation. en_US/en_GB/en_AU: none (the English is the text).
'use strict';
const NEW = {
  talk_menu_find: { en: 'Do you want to find something?' },
  talk_menu_walk: { en: 'Do you want to walk the site?' },
  talk_menu_fly: { en: 'Do you want to take a fly tour?' },
  talk_menu_measure: { en: 'Do you want to measure?' },
  talk_menu_clash: { en: 'Do you want to do clash analysis?' },
  talk_menu_xray: { en: 'Do you want to see through walls?' },
  talk_menu_issues: { en: 'Do you want to log an issue?' },
  talk_menu_share: { en: 'Do you want to share?' },
  talk_menu_save: { en: 'Do you want to save?' },
  talk_menu_open: { en: 'Do you want to open a file?' },
  talk_menu_named: { en: 'Do you want {name}?' },
};
const TRL = {};
const LABEL = 'English only (no machine translation), 2026-12-07, Talk Menu chain — viewer/tools/trl_batch_2026-12-07_menu_round.js';
module.exports = { NEW, TRL, LABEL };
