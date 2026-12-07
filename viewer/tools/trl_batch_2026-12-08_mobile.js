// trl_batch_2026-12-08_mobile.js — Talk lines of the owner's mobile test list (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "Mobile test findings 2026-12-08").
//   talk_start_again  M2: the escape a miss offers when no layer is under it (yes = reset + Menu)
//   talk_hold         M7: the Talk pill while the app speaks (press = cut the speech, hold = speak now)
// Applied ONCE by `node viewer/tools/trl_add_batch.js viewer/tools/trl_batch_2026-12-08_mobile.js`, then build_trl.js.
// PROVENANCE: ENGLISH ONLY (Talk's voice is English); every other locale carries the English as trl="N" until a speaker reviews a translation.
'use strict';
const NEW = { talk_start_again: { en: 'Do you want to start again?' }, talk_hold: { en: 'Hold to talk' } };
const TRL = {};
const LABEL = 'English only (no machine translation), 2026-12-08, Talk mobile test list — viewer/tools/trl_batch_2026-12-08_mobile.js';
module.exports = { NEW, TRL, LABEL };
