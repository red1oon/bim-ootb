// trl_batch_2026-12-07_layers.js — two Talk lines of the layers build (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "Layers you can go back out of" + "Build plan — layers + wording").
//   talk_menu_named_open  the Menu's second round, a rail pill by its own name (replaces "Do you want {name}?", which read oddly: "Do you want LOD400 Upgrade?"; the old row is kept, a shipped row is never edited)
//   talk_next_one         wording review row 9: after an item dead end ("There is no route to that clash."), the leading question that goes on
// Applied ONCE by `node viewer/tools/trl_add_batch.js viewer/tools/trl_batch_2026-12-07_layers.js`, then build_trl.js.
// PROVENANCE: ENGLISH ONLY, as the menu round batch: Talk's voice is English, every other locale carries the English as trl="N" until a speaker reviews a translation.
'use strict';
const NEW = {
  talk_menu_named_open: { en: 'Do you want to open {name}?' },
  talk_next_one: { en: 'Do you want the next one?' },
};
const TRL = {};
const LABEL = 'English only (no machine translation), 2026-12-07, Talk layers — viewer/tools/trl_batch_2026-12-07_layers.js';
module.exports = { NEW, TRL, LABEL };
