// trl_batch_2026-12-07_talk_wait.js — the two NEW words of Talk's default-on / "Please wait" build (prompts/NLP_GUIDED_CATEGORIES.md "Talk default ON on a phone + Please wait"):
//   talk_please_wait  the line Talk shows AND speaks when a wait the voice caused runs long (nl/voice.js LINES.wait; owner 2026-12-07: "When something is loading or slow 'Please wait'")
//   talk_paused / talk_paused_hint  the pill's text and tooltip of a window another window has paused (only the touched window listens; nl/voice.js §TALK_LISTENER)
//   talk_tap_to_start the pill's text while the microphone is live but the browser keeps the audio suspended until the first touch (find_talk.js, measured in P-TALK-DEFAULT)
// Applied ONCE by `node viewer/tools/trl_add_batch.js viewer/tools/trl_batch_2026-12-07_talk_wait.js`, then build_trl.js.
// NO TRANSLATIONS on purpose: Talk's recogniser (vosk-model-small-en-us) and its speaking voice (an on-device English voice) are English-only, so these lines are SPOKEN in English in every locale; a translated line would be read by the
// English voice. Every locale carries the English (trl=N), like every other Talk line (nl/voice.js LINES).
'use strict';
const NEW = { talk_please_wait: { en: 'Please wait.' }, talk_tap_to_start: { en: 'Tap to start' }, talk_paused: { en: 'Paused' }, talk_paused_hint: { en: 'Paused: another window is listening. Touch this window to talk.' } };
const TRL = {};
const LABEL = 'English only (the Talk voice is English-only) — viewer/tools/trl_batch_2026-12-07_talk_wait.js';
module.exports = { NEW, TRL, LABEL };
