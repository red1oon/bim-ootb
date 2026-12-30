// Implementing prompts/NLP_GUIDED_CATEGORIES.md §G17 (4) Part A — Witness: W-VOICE (nl/tests/witness_voice.js)
// On-device voice for the NL tab: a Web Speech adapter over the ONE tree. English only.
// Rules (§G14): on-device or OFF with a stated reason (never a silent server fallback) · every transcript is SNAPPED to a list-2 term
// (core.snap) and an unsnapped one never acts · the reply set is closed · a 'final' feature needs a spoken "yes".
(function (root) {
  'use strict';
  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  // Part D (prompts/NL_VOICE.md "THE VOICE PACKAGE", owner decisions 2026-12-06). ONE vocabulary, ONE set of lines, for the NL tab, ERP How To and BIM Find ▸ Ask.
  // D1: the spoken vocabulary = single words. Typed text keeps the old phrases (talk_core.js KEYS is unchanged).
  var NATO = ['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel', 'india', 'juliet', 'kilo', 'lima', 'mike', 'november', 'oscar', 'papa', 'quebec', 'romeo', 'sierra', 'tango', 'uniform', 'victor', 'whiskey', 'xray', 'yankee', 'zulu'];
  var LETTER_OF = {}; NATO.forEach(function (w, i) { LETTER_OF[w] = String.fromCharCode(97 + i); });
  var VOCAB = {
    answer: ['yes', 'no', 'next', 'more', 'repeat', 'back', 'stop'],       // answering the app (next = no)
    anytime: ['help', 'menu', 'clear', 'shutdown', 'thanks', 'thank you', 'off'], // any time ('off' = Talk off, owner 2026-12-12: "Should be 'Off' one word for ease")
    sound: ['louder', 'softer', 'slower', 'faster'],                       // "please" is ignored
    digits: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],   // after "number"
    letters: NATO, letterCtl: ['back', 'done', 'stop']                      // only when offered
  };
  var DROPPED = ['go', 'reset', 'start over', 'what can i say', 'close all',   // the owner's five (D1): multi-word or sound-alike, gone from SPEECH (typing keeps them)
    'help me'];   // + one found by the D2 confusable-pair measurement (witness_voice_pkg_vosk.js Q2): the NL tab's own term "help me" was heard for "help" (2 of 8 voices); typed it still works. ⛔ the owner names a single word for it (NL_VOICE.md RESULT)
  var MENU_OFF = ['close'];   // 'off' is the any-time Talk off (2026-12-12); 'close' closes the Menu
  var MOMENT_DEAF = ['clear'];   // HUD Step 1d follow-up (owner 2026-12-07: "Remove clear"): in a CLOSED moment (core.momentNow()) the any-time word 'clear' is neither listened for nor acted on — it is no alias of "reset" there
  var ANYTIME_ASK = { help: 'what can I say', menu: 'Menu', clear: 'reset', shutdown: 'shutdown' };   // the typed keyword each spoken any-time word asks the core (talk_core.js keywordOf)
  // D3 + D8 + D4 + D6: the lines. Spoken AND shown, the same words on every surface.
  var LINES = {
    miss1: "Sorry, I didn't catch that.", miss2: 'Still not clear. Try a quieter place, or touch the screen.', letterOffer: 'Say out each letter?', letterGo: 'Say each letter, use alpha bravo charlie.',
    silence: "I didn't hear anything.", mic: 'The microphone is not available. You can touch the screen instead.',
    welcome: "You're welcome. Tap Talk when you want to speak again.", tapOff: 'Listening off. Tap Talk to speak again.', timeout: "I've stopped listening. Tap Talk to speak again.",
    sound_louder: 'Louder.', sound_louder_max: "That's as loud as I can go. Turn up your device volume.", sound_softer: 'Softer.', sound_softer_max: "That's as soft as I can go.",
    sound_slower: 'Slower.', sound_slower_max: "That's as slow as I can go.", sound_faster: 'Faster.', sound_faster_max: "That's as fast as I can go.", numberGo: 'Say the number.', wait: 'Please wait.'
  };
  var FEW_LEFT = 3;                   // D6 "when a few names are left, the walk offers them": 3 (not owner-set)
  var SILENCE_MS = 8000, IDLE_STOP_MS = 30000, HOLD_MS = 250;   // D3 line 3 / D8 time-out / D7 hold: named constants, not owner-set
  // §TALK_WAIT (prompts/NLP_GUIDED_CATEGORIES.md "Talk default ON on a phone + Please wait"): a wait the VOICE caused that is still running after WAIT_MS says "Please wait." once. Chosen from the measured turns (RESULT there).
  var WAIT_MS = 2500;
  // D5: the confidence below which a recognised word is a miss. MEASURED 2026-12-06 on 646 correct words of Kokoro CLEAN synthetic speech (8 voices, US + UK) through the small model: the lowest was 0.541, so 0.54
  //   (nl/tests/witness_voice_pkg_vosk.js §VOICE_PKG_Q4; it fails if this constant stops matching the measurement). A FLOOR so correct words pass, not a filter of every error (under noise it refuses about a quarter of the
  //   wrong words). Synthetic speech is an upper bound: re-measure on real voices (NL_VOICE.md "Later"). null = not measured → never rejects.
  var CONF_MIN = 0.54;
  // D4: speech volume / rate steps, remembered per device. Defaults = today's behaviour (volume 1, rate 1), so the first "louder" says the maximum line.
  var VOL_STEPS = [0.2, 0.4, 0.6, 0.8, 1.0], RATE_STEPS = [0.7, 0.85, 1.0, 1.15, 1.3], PREF_KEY = 'bim_nl_voice_prefs_v1';
  function devicePrefs(storage) {
    var st = { vi: VOL_STEPS.length - 1, ri: 2 };
    try { var r = storage && JSON.parse(storage.getItem(PREF_KEY) || 'null'); if (r && r.vi >= 0 && r.vi < VOL_STEPS.length && r.ri >= 0 && r.ri < RATE_STEPS.length) st = { vi: r.vi, ri: r.ri }; } catch (e) { /* unreadable: defaults */ }
    function save() { try { if (storage) storage.setItem(PREF_KEY, JSON.stringify(st)); } catch (e) { /* private mode */ } }
    return { vol: function () { return VOL_STEPS[st.vi]; }, rate: function () { return RATE_STEPS[st.ri]; }, index: function () { return { vol: st.vi, rate: st.ri }; },
      step: function (w) {   // one step per word; atEnd = it was already at the limit (nothing changed)
        var k = w === 'louder' || w === 'softer' ? 'vi' : 'ri', arr = k === 'vi' ? VOL_STEPS : RATE_STEPS, d = w === 'louder' || w === 'faster' ? 1 : -1, n = st[k] + d;
        if (n < 0 || n >= arr.length) return { kind: k === 'vi' ? 'volume' : 'rate', value: arr[st[k]], index: st[k], atEnd: true };
        st[k] = n; save(); return { kind: k === 'vi' ? 'volume' : 'rate', value: arr[n], index: n, atEnd: false }; } };
  }
  var PREFS = []; function prefsFor(storage) { for (var i = 0; i < PREFS.length; i++) if (PREFS[i][0] === storage) return PREFS[i][1]; var p = devicePrefs(storage); PREFS.push([storage, p]); return p; }
  function tryRequire() { try { return require('../common/talk/talk_core.js'); } catch (e) { return null; } }

  function create(o) {
    var core = o.core, SR = o.SR || null, SRPhrase = o.SRPhrase || null, lang = o.lang || 'en-US';
    var log = o.log || function () {}, onState = o.onState || function () {};
    var ask = o.ask || function (t) { return core.ask(t, 'voice'); };
    var say = o.say || function () { return null; };
    var unfold = o.unfold || null;
    var canSpeak = o.canSpeak || function () { return true; };   // Part C: the speaker toggle (off = nothing is spoken)
    var walkWhen = o.walkWhen || function () { return false; };   // G18 (5) rule 5: walk the choices only when the panel is a pill (the screen is not there)
    var talkCore = o.talk || (root && root.TalkCore) || (typeof require === 'function' ? tryRequire() : null);
    var prefs = o.prefs || prefsFor(typeof localStorage !== 'undefined' ? localStorage : null), confMin = o.confMin != null ? o.confMin : CONF_MIN;   // Part D D4 (volume + speed, per device) · D5 (the threshold: a named constant, see its comment)
    var timing = { silence: o.silenceMs != null ? o.silenceMs : SILENCE_MS, idleStop: o.idleStopMs != null ? o.idleStopMs : IDLE_STOP_MS, hold: o.holdMs != null ? o.holdMs : HOLD_MS, wait: o.waitMs != null ? o.waitMs : WAIT_MS };
    var WALK_WAIT = o.walkWait != null ? o.walkWait : 2500,   /* 2.5 s: the film take found 1.6 s tight for a reply such as "show slabs" (recogniser final after the speech + silence) */ WALK_ROUND = 3, WALK_WORDS = VOCAB.answer.slice(), WALK_ALIAS = { next: 'no' };   // §G18 (9)(c) follow-up 2 rule 5: next = no for a walk choice ("go" = yes is HELD pending the owner: one consonant from "no"; a final gate stays closed: only "yes" runs it)
    var A = { phase: 'idle', reason: null, pending: null, rec: null, muted: false, walk: null, misses: 0, letterOffer: false, letters: null, number: false, held: false, holdWas: false, sil: 0, silOn: false, busy: 0, offered: null, ctxKey: null };
    // Part D D3 / D8: a line is SHOWN (onState 'line') and SPOKEN (when the speaker is on); the same words on every surface (LINES, below)
    function showLine(id, text) { text = text || LINES[id]; log('§NL_VOICE line id=' + id + ' ' + JSON.stringify(text)); onState({ kind: 'line', id: id, text: text }); return text; }
    async function lineSay(id, text) { text = showLine(id, text); await speak(text); return text; }
    var MIC_REASON = /microphone|not-allowed|audio-capture|service-not-allowed|no-microphone-api/i;
    function off(reason) { var wasOn = A.phase === 'listening'; A.phase = 'off'; A.reason = reason; clearTimeout(A.sil); log('§NL_VOICE off reason=' + reason); onState({ kind: 'off', reason: reason });
      if (wasOn || MIC_REASON.test(String(reason))) { onState({ kind: 'mic-off', why: 'mic', line: LINES.mic }); lineSay('mic').catch(function () {}); }   // D3 line 4 / D8: the microphone lost or blocked
      return false; }
    function norm(t) { return String(t == null ? '' : t).toLowerCase().replace(/[?.!,;:'"]/g, ' ').replace(/\s+/g, ' ').trim(); }

    // Gate: the recogniser must be PROVABLY on-device. Nothing here ever sets processLocally = false.
    async function gate() {
      if (!SR) return off('no-speech-recognition');
      if (typeof SR.available !== 'function') return off('on-device-unverifiable');   // cannot prove it is local → not assumed
      var opt = { langs: [lang], processLocally: true }, av;
      try { av = await SR.available(opt); } catch (e) { return off('available-threw:' + (e && e.name || e)); }
      log('§NL_VOICE available=' + av);
      if (av === 'downloadable' || av === 'downloading') {
        if (typeof SR.install !== 'function') return off('on-device-not-installed');
        onState({ kind: 'installing' });   // a language-pack download: never a silent wait
        var ok; try { ok = await SR.install(opt); } catch (e) { return off('install-threw:' + (e && e.name || e)); }
        log('§NL_VOICE install=' + ok);
        if (!ok) return off('install-failed');
      } else if (av !== 'available') return off('on-device-' + av);
      return true;
    }
    function bias(rec) {   // the current list 2 as contextual biasing phrases, when the browser supports it
      var L = phrasesNow();   // Part D D1: the speech list of this moment (single words), not the typed list
      if (!SRPhrase || !('phrases' in rec)) { log('§NL_VOICE phrases=unsupported list2=' + L.length); return false; }
      try { rec.phrases = L.map(function (t) { return new SRPhrase(t, 5.0); }); log('§NL_VOICE phrases n=' + L.length + ' set=true'); return true; }
      catch (e) { log('§NL_VOICE phrases n=' + L.length + ' set=false err=' + (e && e.name || e)); return false; }
    }
    var startP = null;
    function start() { if (startP) return startP; startP = start0().then(function (r) { startP = null; return r; }, function (e) { startP = null; throw e; }); return startP; }   // one start at a time (a touch that resumes a paused window and the tap on its pill are two callers)
    async function start0() {
      if (!core.S.base) { onState({ kind: 'wait' }); return false; }
      if (A.phase === 'listening') return true;
      A.native = false;
      var automated = typeof navigator !== 'undefined' && navigator.webdriver === true;   // an automated (headless) Chromium has no speech service: SpeechRecognition.available() crashed the renderer there (probe 2026-12-05) — not asked, the engine is used
      if (o.engine && o.preferNative && SR && typeof SR.available === 'function' && !automated) {   // §G18 (4b) follow-up rule 7: the browser's own on-device recogniser wins when it says 'available' — no model, no consent dialog
        var av0; try { av0 = await Promise.race([SR.available({ langs: [lang], processLocally: true }), new Promise(function (r) { setTimeout(function () { r('timeout'); }, o.availableWait != null ? o.availableWait : 1500); })]); } catch (e) { av0 = 'threw:' + (e && e.name || e); }   // headless Chromium never answers available(): a timeout is 'not available', never a hang
        A.native = av0 === 'available'; log('§NL_VOICE engine=' + (A.native ? 'native' : 'vosk') + ' available=' + av0);
      } else if (o.engine) log('§NL_VOICE engine=vosk available=' + (o.preferNative ? (automated ? 'automation-skip' : SR ? 'unverifiable' : 'no-speech-recognition') : 'not-asked'));
      if (o.engine && !A.native) return startEngine();   // Part B: our own offline recogniser (nl/voice_vosk.js) behind the same snap / gate / closed-reply code
      if (!(await gate())) return false;
      var rec = new SR();
      rec.lang = lang; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
      rec.processLocally = true;
      if (rec.processLocally !== true) return off('processLocally-unsupported');
      bias(rec);
      rec.onresult = function (e) {
        for (var i = e.resultIndex; i < e.results.length; i++) {
          var r = e.results[i], tx = r[0] && r[0].transcript || '';
          if (r.isFinal) api.final(tx); else api.interim(tx);   // Web Speech: no per-word confidence is measured, so D5 does not apply (logged once per final)
        }
      };
      rec.onerror = function (e) { var c = e && e.error || 'unknown'; if (c === 'no-speech' || c === 'aborted') return; off('error:' + c); };
      rec.onend = function () { if (A.phase === 'listening') { A.phase = 'idle'; onState({ kind: 'stopped' }); endMic('timeout'); } };   // the browser's own recogniser ended by itself = a time-out (D8)
      A.rec = rec;
      try { rec.start(); } catch (e) { return off('start-threw:' + (e && e.name || e)); }
      A.phase = 'listening'; A.misses = 0; log('§NL_VOICE listening lang=' + lang + ' processLocally=' + rec.processLocally); onState({ kind: 'listening' }); armSilence();
      return true;
    }
    // §TALK_WAIT — the ONE mechanism for "Please wait.": every wait the voice causes (a term's run through ask(), the model's load in prepare()) goes through here. After timing.wait ms, still pending, mic on (or the start
    //   requested) -> the wait line is shown + spoken ONCE; the answer is returned only after that line ended (never interleaved). Every wrapped wait logs its ms, fast ones too (the measurement the threshold came from).
    async function waiting(what, work, starting) {
      var t0 = Date.now(), said = false, line = null, done = false, tm = null;
      if (timing.wait > 0) { tm = setTimeout(function () { if (done || (!starting && A.phase !== 'listening')) return; said = true; line = lineSay('wait', o.waitLine).catch(function () {}); }, timing.wait); if (tm && tm.unref) tm.unref(); }
      try { return await work(); }
      finally { done = true; clearTimeout(tm); log('§TALK_WAIT ms=' + (Date.now() - t0) + ' said=' + said + ' what=' + JSON.stringify(what) + ' spoken=' + (said && !!canSpeak())); if (line) await line; }
    }
    async function startEngine() {
      var E = o.engine, r;
      try { r = await waiting('voice model', function () { return E.prepare({ onState: onState, log: log }); }, true); } catch (e) { return off('prepare-threw:' + (e && e.message || e)); }
      if (r !== true) return off(r || 'engine-not-ready');
      try { await E.start({ phrases: phrasesNow(), interim: function (t) { api.interim(t); }, final: function (t, words) { return api.final(t, words); }, error: function (c) { off('error:' + c); } }); }
      catch (e) { return off('start-threw:' + (e && e.message || e)); }
      A.phase = 'listening'; A.misses = 0; A.silenced = false; A.offered = null; log('§NL_VOICE listening engine=' + (E.name || 'engine') + ' phrases=' + phrasesNow().length); onState({ kind: 'listening' }); armSilence(); return true;
    }
    function extra() { return core.grammarExtra ? core.grammarExtra() || [] : []; }   // §G18 (9)(c) follow-up 2 rule 2: words the recogniser must hear that are NOT list-2 terms (ERP: "number" + the digit words) — never snapped to, never run alone
    // ── Part D D1 + D2: the SPOKEN vocabulary is single words, and the list heard at one moment is the narrowest one for that moment. Typed text keeps the old phrases (core.flat() is untouched);
    //    the speech list = core.flat() minus the dropped phrases (speechTerms) + the single words of the moment. ──
    function speechTerms() { var ln = listNow(); return core.flat().filter(function (t) { var n = norm(t); return (DROPPED.indexOf(n) < 0 || ln.indexOf(t) >= 0) && VOCAB.anytime.indexOf(n) < 0; }); }   // a DROPPED word ('go', 'reset') is kept while the core's moment lists it (HUD Step 1d walk-there moment)   // the any-time words are added by phrasesNow, not twice
    function offered() { var W = A.walk; return W && W.list[Math.min(W.i, W.list.length - 1)] || null; }
    function soundPhrases() { var o2 = []; VOCAB.sound.forEach(function (w) { o2.push(w, w + ' please'); }); return o2; }
    function listNow() { return core.listNow ? core.listNow() || [] : []; }   // §G18 (8) (prompts/NLP_GUIDED_CATEGORIES.md): the core's LIST words ("next", "first one" …) — valid at every moment they exist, even while the walk offers; an optional core hook
    function momentNow() { return core.momentNow ? core.momentNow() || null : null; }   // HUD Step 1d (prompts/NLP_GUIDED_CATEGORIES.md "HUD Step 1d build spec"): a CLOSED word list for one moment (the walk-there moment: move / go / reset / restart); null = none. An optional core hook.
    function follow() { return core.followNow ? core.followNow() || [] : []; }   // D-A (NLP_GUIDED_CATEGORIES.md): the core's follow-up phrases ("and on level two"), non-empty ONLY in the moment right after a count answer — an optional core hook
    function menuUp() { return !!(core.menuNow && core.closeMenu && core.menuNow()); }   // "off" / "close" are heard only while the core's Menu is on (an optional pair of hooks)
    function numberWords() { return extra().filter(function (w) { return w !== 'number'; }); }
    function phrasesNow() {   // D2: one list per moment
      if (A.pending) return core.pendingWords ? core.pendingWords(A.pending) : ['yes', 'no'];                                                      // a final step pending → yes / no only
      if (A.letters) return VOCAB.letters.concat(VOCAB.letterCtl);                              // letter mode → the NATO words + back + done + stop
      if (A.number) return numberWords().concat(['stop']);                                      // after "number" → digits + stop only, until the number is done
      var any = VOCAB.anytime.concat(core.tierNow && core.tierNow() ? [] : soundPhrases(), menuUp() ? MENU_OFF : []), mn = momentNow();   // while a direction is being given ("up"), the sound words are not heard: "up" was taken for "louder"
      if (mn) return mn.concat(A.walk ? WALK_WORDS : [], any.filter(function (w) { return MOMENT_DEAF.indexOf(w) < 0; }));   // + the walk words while the core offers its way out inside the moment                                                            // a closed moment → its own words + the any-time words only
      if (A.walk) { var f = offered(), fo = f != null ? offerOf(f) : null; return WALK_WORDS.concat(f != null && !(fo && fo.spoken === false) ? [f] : [], follow(), listNow(), any); }   // walking → the walk words + the offered choice + the any-time words (changing topic = "stop" first)
      return speechTerms().concat(any, extra(), A.letterOffer ? ['yes', 'no'] : []);
    }
    async function refresh() { if (o.engine && !A.native && A.phase === 'listening' && o.engine.setPhrases) { var p = phrasesNow(); await o.engine.setPhrases(p); log('§NL_VOICE phrases n=' + p.length + ' set=true turn'); } }
    function stop() { clearTimeout(A.sil); if (o.engine && !A.native && o.engine.stop) { try { o.engine.stop(); } catch (e) { /* already stopped */ } } if (A.rec) { try { A.rec.stop(); } catch (e) { /* already stopped */ } } if (A.phase === 'listening') A.phase = 'idle'; }
    // Part D D8: whenever the microphone goes off, the reason's line is shown and spoken — so the person is told how to turn it on again. Audio-only surfaces fold back to the Talk pill FIRST (onState 'mic-off').
    var END = { tap: 'tapOff', off: 'tapOff', thanks: 'welcome', timeout: 'timeout', mic: 'mic' };
    async function endMic(why) { var id = END[why]; if (!id) return; clearTimeout(A.sil); onState({ kind: 'mic-off', why: why, line: LINES[id] }); log('§NL_VOICE mic off why=' + why); await lineSay(id); }
    // D3 line 3 / D8 time-out: silence after listening starts → "I didn't hear anything."; a longer silence → the mic stops (with its line). Never while the walk or the app's own voice runs.
    function armSilence() { clearTimeout(A.sil); A.silOn = false; if (A.phase !== 'listening' || A.walk || A.muted || A.held || A.busy) return;   // Talk film finding 1: never while the app is busy (a turn it runs has not answered) or speaking
      A.silOn = true; var t = A.sil = setTimeout(function () { A.silOn = false;
        var hold = o.mut !== 'walkSilence' && core.walkingNow ? core.walkingNow() : null;   // P1: walking there / the view moving is not silence: the clock is held (the first clock again), never run down
        if (hold) { if (A.silHeld !== hold) { A.silHeld = hold; log('§NL_VOICE silence held reason=' + hold); } A.silenced = false; armSilence(); return; }
        if (A.silHeld && o.mut !== 'walkEndEarly') { A.silHeld = null; log('§NL_VOICE silence released (a fresh clock)'); armSilence(); return; }   // the walk just ended: the person's silence counts from NOW (P1 spec), not from the held clock's mid-cycle
        A.silHeld = null;
        if (A.silenced) { if (A.phase !== 'listening') return; stop(); endMic('timeout'); } else onSilence(); }, A.silenced ? timing.idleStop : timing.silence); if (t && t.unref) t.unref(); }   // the silence line once; a longer silence after it stops the mic (with its line)
    // Talk film finding 1 (prompts/NLP_GUIDED_CATEGORIES.md "Talk film findings"): the silence / idle clocks count the PERSON's silence, not the app's work or speech. A running clock is stopped, and logged once, when the app
    //   starts a turn (`busy`: ask() pending) or speaks; armSilence() starts it afresh when the turn is answered / the speech ends.
    function pauseSil(reason) { if (A.silOn) { clearTimeout(A.sil); A.silOn = false; log('§NL_VOICE timer paused reason=' + reason); } }
    async function onSilence() { if (A.phase !== 'listening' || A.walk || A.muted || A.held || A.busy) return; A.silenced = true; if (core.restingNow && core.restingNow()) { log('§NL_VOICE silence resting (no line)'); armSilence(); return; } await lineSay('silence'); await offerMain('silence'); }   // M1: the silence line is followed by the main phrases too
    // M1 + M2 (prompts/NLP_GUIDED_CATEGORIES.md "Mobile test findings 2026-12-08"): after a miss / the silence line, with no question being asked, a core with main phrases (core.mainOffers) offers them TWO at a time
    //   (the next two on the next miss) and every such walk ends with the core's escape (core.escape: "Back to Menu?" / "Do you want to start again?"). In a closed moment only the escape. Returns true when a walk was started.
    async function offerMain(why) {
      if (!core.mainOffers || A.walk || A.letters || A.pending || A.held) return false;
      var pool = momentNow() || o.mut === 'noPairs' ? [] : core.mainOffers() || [], k = A.mainAt || 0, pair = pool.slice(k, k + 2), esc = core.escape && o.mut !== 'noEscape' ? core.escape() : null;
      A.mainAt = k + 2; var list = pair.concat(esc ? [esc] : []); if (!list.length) return false;
      log('§NL_VOICE miss offers why=' + why + ' from=' + k + ' pair=' + JSON.stringify(pair) + ' escape=' + JSON.stringify(esc) + ' waitX=' + Math.min(4, 1 + A.misses)); await walk(list, true, { waitX: Math.min(4, 1 + A.misses) }); return true;
    }
    function interim(text) { if (A.muted) return; A.silenced = false; armSilence(); if (unfold) unfold(text); onState({ kind: 'interim', text: text }); }
    async function speak(text) { if (!text || !canSpeak()) return; log('§NL_VOICE say ' + JSON.stringify(text)); A.muted = true; pauseSil('speaking'); onState({ kind: 'speaking', on: true }); try { await say(text); } finally { A.muted = false; onState({ kind: 'speaking', on: false }); armSilence(); } }   // M7: the pill says "Hold to talk" while the app speaks
    function cancelSpeech() { try { if (o.cancelSpeech) o.cancelSpeech(); else if (say && say.cancel) say.cancel(); } catch (e) { /* none */ } }
    // ── G18 (5) rule 5: the walk — "Do you wish to <choice>?" one at a time, a listening pause after each; "no" = next, "yes" = run it, an exact term = run that,
    //    "stop" = end, "more" = the next 3, "repeat" / "back" = this / the previous one. Half-duplex: the recogniser hears only in the pauses (A.muted while speaking). ──
    function walkEnd(why) { if (!A.walk) return; clearTimeout(A.walk.timer); log('§NL_VOICE walk end ' + why); A.walk = null; if (why === 'stop' && core.walkStopped) core.walkStopped();   // the core's own chain (Find's Menu) ends with the person's "stop"
      refresh().catch(function () {}); armSilence(); }
    async function walkSay() {
      var W = A.walk; if (!W) return; clearTimeout(W.timer);
      if (W.i >= W.list.length) {   // the list ran out: a core with layers offers its way out (prompts/NLP_GUIDED_CATEGORIES.md "Layers you can go back out of"), never after a way-out offer itself; an optional hook
        var ob = offerOf(W.list[W.list.length - 1]) || {}; walkEnd('list done'); var wo = !ob.back && core.walkDone && o.mut !== 'noRunOut' ? core.walkDone() : null;
        if (wo) { log('§NL_VOICE walk way-out ' + JSON.stringify(wo)); await walk([wo], true); } return; }
      if (W.rounds !== false && W.i > 0 && W.i % WALK_ROUND === 0 && !W.moreAsked) { W.moreAsked = true; await speak(W.list.length > W.i ? (o.mut === 'longOffers' ? 'Or say more.' : 'More?') : ''); if (A.held) return; W.timer = setTimeout(function () { walkEnd('no reply'); }, WALK_WAIT * 2); return; }   // compact: "Or say more." → "More?" (§G18 (4b) follow-up rule 1)
      W.moreAsked = false; var item = W.list[W.i];
      await speak(offerLine(item, W.last, !W.spoken)); W.spoken = true; W.last = item; if (A.offered) A.offered[item] = 1; log('§NL_VOICE walk ask ' + (W.i + 1) + '/' + W.list.length + ' ' + JSON.stringify(item));
      if (A.walk !== W) return;
      refresh().catch(function () {});   // D2: the list of this moment holds the choice just offered
      if (A.held) return;   // D7: a hold cut the speech; the release decides (holdEnd resumes the walk when nothing was said)
      W.timer = setTimeout(function () { if (A.walk === W) { W.i++; walkSay(); } }, WALK_WAIT * (W.waitX || 1));
    }
    // COMPACT OFFERS (owner 2026-12-05: "more compact sentencing. Even mere keywords during repeats", NLP_GUIDED_CATEGORIES.md §G18 (4b) follow-up rules 1-2).
    //   The FIRST offer of a walk (and a "repeat" of the same item) is the full sentence: a doing word → "Do you want to open Sales Order?", "new X" → "Do you want to create a new X?",
    //   a question → "Do you want to ask: and on level 1?". Every LATER offer is keywords: the verb alone when the name is the previous offer's ("New?"), verb + name when the name differs, the bare question ("And on level 3?").
    var DO_WORDS = /^(open|new|run|show|select|isolate|hide|go|start|reset|close|print|export|share|turn|set)\b/i;
    function parts(item) { var m = /^(\S+)\s+([\s\S]+)$/.exec(String(item == null ? '' : item)); return m && DO_WORDS.test(item) ? { verb: m[1], name: m[2] } : null; }
    function cap(t) { t = String(t); return t.charAt(0).toUpperCase() + t.slice(1); }
    function offerOf(item) { return core.offerOf ? core.offerOf(item) || null : null; }   // HUD Step 1d follow-up (NLP_GUIDED_CATEGORIES.md): a core may own the line of ONE offer ("Do you want to walk there?") and keep its item out of the recogniser (spoken:false) — an optional hook
    function offerLine(item, prev, first) {
      var oo = offerOf(item); if (oo && oo.line) return oo.line;
      var s = String(item), p = parts(s); if (o.mut === 'longOffers') first = true;   // W-NL-WALK's red control only
      if (first || (prev != null && String(prev) === s)) {
        if (p && /^new$/i.test(p.verb)) return 'Do you want to create a new ' + p.name + '?';
        return DO_WORDS.test(s) ? 'Do you want to ' + s + '?' : 'Do you want to ask: ' + s + '?';
      }
      if (!p) return cap(s) + '?';
      var pp = parts(prev); return pp && pp.name === p.name ? cap(p.verb) + '?' : cap(s) + '?';
    }
    // Talk film finding 3: an offer already made since the CONTEXT last changed is not made again (the film heard "Do you want to ask: what is the most common element?" four times, one per turn).
    //   The context changes when the mic starts again, when the page's own core.contextKey() changes (Find: building + scope), or on Menu. `fresh` (letter mode's own short list) is never filtered.
    function contextNow() { var k = core.contextKey ? core.contextKey() : null; if (A.offered == null) { A.offered = {}; A.ctxKey = k; return; } if (k !== A.ctxKey) { if (Object.keys(A.offered).length) log('§NL_VOICE offers reset context=' + JSON.stringify(k)); A.offered = {}; A.ctxKey = k; } }
    function walk(list, fresh, opts) { return walk1(list, fresh, opts); }
    // (o.mut 'noOfferMemory' = W-ERP-TALK's red control: the facade's own re-offer rule must stay visible)
    // a CHAIN (core.offerOf(item).chain: Find's Menu, one leading question after another) has no "More?" rounds: "no" / "next" / "more" all go to the next item, so "yes" can never run an item that was not offered
    // waitX (M6): a miss walk waits longer per offer (opts.waitX x WALK_WAIT)
    async function walk1(list, fresh, opts) {
      list = (list || []).filter(Boolean); walkEnd('restart'); if (!list.length || !canSpeak()) return false;
      if (!fresh) { contextNow(); var n0 = list.length; list = list.filter(function (t) { return o.mut === 'noOfferMemory' || !A.offered[t]; }); if (list.length < n0) log('§NL_VOICE walk skip already-offered=' + (n0 - list.length) + ' of ' + n0); if (!list.length) return false; }
      A.walk = { list: list, i: 0, timer: 0, rounds: !(offerOf(list[0]) || {}).chain && !(opts && opts.waitX), waitX: opts && opts.waitX || 1 }; log('§NL_VOICE walk start n=' + list.length); await refresh().catch(function () {}); walkSay(); return true;
    }
    async function walkHeard(w) {   // a walk word, heard while walking; returns true when handled
      var W = A.walk; if (!W) return false; clearTimeout(W.timer);
      if (w === 'more' && W.rounds === false) w = 'no';
      if (w === 'no' && o.mut === 'runOnNo') { var mi = W.list[W.i]; walkEnd('mut'); await runTerm(mi); return true; }   // W-NL-WALK's red control only
      if (w === 'no') { W.i++; W.moreAsked = W.rounds !== false && W.i % WALK_ROUND === 0 ? false : W.moreAsked; walkSay(); return true; }
      if (w === 'more') { W.i = W.moreAsked ? W.i : Math.min(W.list.length, (Math.floor(W.i / WALK_ROUND) + 1) * WALK_ROUND); W.moreAsked = true; walkSay(); return true; }   // moreAsked: the round's 'Or say more.' is answered — speak the next choice, not the prompt again (W-NL-WALK W7)
      if (w === 'repeat') { walkSay(); return true; }
      if (w === 'back') { W.i = Math.max(0, W.i - 1); W.moreAsked = false; walkSay(); return true; }
      if (w === 'stop') { walkEnd('stop'); return true; }
      if (w === 'yes') { var item = W.list[Math.min(W.i, W.list.length - 1)]; walkEnd('yes'); log('§NL_VOICE walk yes ' + JSON.stringify(item));
        var oy = offerOf(item); if (oy && oy.gate && core.consequenceOf && core.consequenceOf(item) === 'final') { A.pending = item; log('§NL_VOICE confirm pending ' + JSON.stringify(item) + ' (walk yes)'); await speak('Say yes to run ' + (core.gateName ? core.gateName(item) : item)); onState({ kind: 'confirm', term: item }); return true; }   // an offer whose feature is FINAL (Share, Export, Open) meets the same closed "Say yes to run X" gate a spoken name does
        await runTerm(item); return true; }
      return false;
    }
    async function runTerm(t) {   // run a list term and speak its reply; in the pill state the walk goes on from the new turn
      A.busy++; pauseSil('busy'); var turn, say1 = null;
      try { turn = await waiting(t, function () { return ask(t); }); say1 = turn && core.sayOf ? core.sayOf(turn) : null; } finally { A.busy--; A.silenced = false; }   // the app's own turn (a category select can take 12-60 s) is not the person's silence
      if (say1) await speak(say1); else armSilence();
      onState({ kind: 'ran', term: t });
      if (turn && turn.confirm) { A.pending = turn.confirm; log('§NL_VOICE confirm pending ' + JSON.stringify(turn.confirm) + ' (asked by the reply)'); onState({ kind: 'confirm', term: turn.confirm }); return turn; }   // §G18 (9)(c) follow-up: a reply may itself ask for a yes (Find's "Push again?"): only yes / no until answered, the walk waits
      if (A.held) A.resumeWalk = true;   // D7: the person pressed to interrupt: the release decides whether the walk goes on
      else if (walkWhen() && core.choicesNow) walk(core.choicesNow(12));
      return turn;
    }
    // STRICT voice match (2026-12-05, found by the Part 2 film take: "Make the slabs blue" came back from the closed grammar as "many the slabs" and the
    //   60 % typed matcher acted on "how many slabs"): EVERY heard word must match the term's spoken word in order (one typo per word), same word count,
    //   and exactly one term may match. Anything less is refused — the typed matcher (core.snap) is never used for voice.
    function near1w(a, b) { if (a === b) return true; if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false; var i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
      if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)); return a.length > b.length ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i); }
    function strict(heard) { var h = norm(spoken(heard)).split(' ').filter(Boolean), hit = null, n = 0;   // both sides in the SAME spoken form ("level 1" = "level one")
      speechTerms().forEach(function (t) { var w = norm(spoken(t)).split(' ').filter(Boolean); if (w.length !== h.length) return; for (var i = 0; i < w.length; i++) if (!near1w(w[i], h[i])) return; if (hit !== t) { n++; hit = t; } });
      return n === 1 ? hit : null; }
    function exact(heard) {   // the heard words ARE the spoken form of exactly one list-2 term ("auto pivot" = "Auto-Pivot", "level one" = "Level 1")
      var h = spoken(heard), hit = []; if (!h) return null;
      speechTerms().forEach(function (t) { if (hit.indexOf(t) < 0 && spoken(t) === h) hit.push(t); });
      return hit.length === 1 ? hit[0] : null;
    }
    async function final(text, words) {
      if (A.phase === 'paused') { log('§TALK_LISTENER heard while paused: ignored ' + JSON.stringify(text)); return null; }   // a paused window runs nothing, answers no yes
      var r = await final1(text, words); try { await refresh(); } catch (e) { log('§NL_VOICE phrases_err ' + (e && e.message || e)); } return r;
    }
    // ── Part D D5: a recognised word whose confidence is below CONF_MIN is a MISS, never snapped to the nearest list word. words = [{word, conf}] from the engine (vosk-browser setWords); the browser's own
    //    recogniser gives none (unmeasured → D5 does not apply to it). ──
    function lowConf(words) {
      if (!words || !words.length || o.mut === 'noConf') return null; var lo = null;
      words.forEach(function (x) { if (x && x.word !== '[unk]' && typeof x.conf === 'number' && (lo == null || x.conf < lo.conf)) lo = x; });
      return lo && confMin != null && lo.conf < confMin ? lo : null;
    }
    // ── Part D D3: a miss is spoken AND shown, nothing runs. Second miss in a row also offers letter mode (D6). ──
    async function miss(why, heard) {
      if (core.movingNow && core.movingNow()) { log('§NL_VOICE miss while moving (silent) why=' + why + ' heard=' + JSON.stringify(heard || '')); return { kind: 'miss', quiet: true }; }   // a noise must not make the app talk over the person's "stop"
      if (A.missAt && Date.now() - A.missAt < (o.missQuietMs != null ? o.missQuietMs : 3000) && o.mut !== 'noQuiet') { A.misses++; log('§NL_VOICE miss quiet n=' + A.misses + ' why=' + why + ' heard=' + JSON.stringify(heard || '')); onState({ kind: 'refused', heard: heard || '(words outside the list)', why: why }); return { kind: 'refused', why: why, quiet: true }; }   // M6: a miss right after a miss line is counted, not spoken again
      var walking0 = !!A.walk; A.misses++; var two = A.misses >= 2, out2 = two && !A.letters && !A.pending && core.wayOut && o.mut !== 'noRunOut' ? core.wayOut('miss') : null, offer = two && !out2 && !core.mainOffers && !A.letterDeclined && !A.letters && !A.pending; if (o.mut === 'lettersNever') offer = false;   // out2: a core with layers offers its way out INSTEAD of the letters
      var id = two ? 'miss2' : 'miss1', txt = LINES[id] + (offer ? ' ' + LINES.letterOffer : ''); if (offer) A.letterOffer = true;
      log('§NL_VOICE miss n=' + A.misses + ' why=' + why + ' heard=' + JSON.stringify(heard || ''));
      onState({ kind: 'refused', heard: heard || '(words outside the list)', why: why });
      await lineSay(id, txt); A.missAt = Date.now();
      if (!walking0 && await offerMain('miss')) return { kind: 'refused', why: why };
      if (out2 && !A.held) { log('§NL_VOICE miss way-out ' + JSON.stringify(out2)); await walk([out2], true); return { kind: 'refused', why: why }; }
      if (A.walk && !A.held) walkSay();   // the walk offers the same choice again (miss 1: "Sorry, I didn't catch that." + the present question)
      return { kind: 'refused', why: why };
    }
    function ok() { A.misses = 0; A.letterDeclined = false; A.mainAt = 0; A.missAt = 0; }
    // ── Part D D6: letter mode (the NATO alphabet). The letters go into the box like typing and narrow the list; when FEW_LEFT names are left, the walk offers them. ──
    function narrow(buf) { var terms = speechTerms(); if (talkCore && talkCore.narrowTerms) return talkCore.narrowTerms(buf, terms, 9) || []; return terms.filter(function (t) { return norm(t).split(' ').some(function (x) { return x.indexOf(buf) === 0; }); }).slice(0, 9); }
    async function lettersStart() { A.letterOffer = false; A.letters = { buf: '' }; ok(); log('§NL_VOICE letters start'); onState({ kind: 'letters', buf: '' }); await lineSay('letterGo'); }
    function lettersEnd(why) { var b = A.letters && A.letters.buf; A.letters = null; log('§NL_VOICE letters end ' + why + ' buf=' + JSON.stringify(b || '')); onState({ kind: 'letters-end', why: why, buf: b || '' }); }
    async function lettersHeard(w, heard) {
      var L = A.letters;
      if (w === 'stop') { if (unfold) unfold(''); lettersEnd('stop'); return { kind: 'letters-stop' }; }
      if (w === 'done') { lettersEnd('done'); return { kind: 'letters-done', buf: L.buf }; }
      if (w === 'back') L.buf = L.buf.slice(0, -1);
      else if (LETTER_OF[w]) L.buf += LETTER_OF[w];
      else return miss('letter', heard);
      ok(); if (o.mut !== 'lettersNoBox') { if (unfold) unfold(L.buf); onState({ kind: 'interim', text: L.buf }); }
      var names = L.buf && o.mut !== 'lettersNoNarrow' ? narrow(L.buf) : [];
      log('§NL_VOICE letters buf=' + JSON.stringify(L.buf) + ' left=' + names.length);
      if (names.length && names.length <= FEW_LEFT) { lettersEnd('few-left'); await walk(names, true); return { kind: 'letters-walk', names: names }; }
      return { kind: 'letters', buf: L.buf };
    }
    // ── Part D D2: after "number" the list is digits + stop only, until the number is done (the first final that holds digits). ──
    async function numberHeard(w, heard) {
      if (w === 'stop') { A.number = false; log('§NL_VOICE number stop'); return { kind: 'number-stop' }; }
      var t = core.openTerm ? (core.openTerm(heard) || core.openTerm('number ' + heard)) : null; if (t == null) return miss('number', heard);   // a whole "number …" utterance still parses (a recogniser without the narrowed grammar)
      A.number = false; ok(); log('§NL_VOICE number ' + JSON.stringify(heard) + ' -> ' + JSON.stringify(t)); walkEnd('number'); await runTerm(t); return { kind: 'ran', term: t };
    }
    // ── Part D D4: louder / softer / slower / faster step the speech of the NEXT reply by exactly one step ("please" ignored); at the end of the range the line says so. ──
    async function soundHeard(w) {
      var r = o.mut === 'volJump' ? (prefs.step(w), prefs.step(w)) : prefs.step(w); log('§NL_VOICE sound ' + w + ' ' + r.kind + '=' + r.value + ' step=' + r.index + (r.atEnd ? ' at-limit' : ''));
      await lineSay('sound_' + w + (r.atEnd ? '_max' : '')); return { kind: 'sound', word: w, result: r };
    }
    async function final1(text, words) {
      if (A.muted) return { kind: 'muted' };
      var unk = /\[unk\]/i.test(String(text || '')), heard = heardForm(text); if (!heard && !unk) return { kind: 'empty' };   // [unk] = a word outside the list: never silent, never acted on
      A.silenced = false; armSilence();
      if (core.movingNow && core.movingNow() && norm(heard) === 'stop') { ok(); walkEnd('stop'); core.stopIdle(); log('§NL_VOICE stop motion'); return { kind: 'stop-motion' }; }   // "stop" acts whatever its confidence
      var lc = lowConf(words); if (lc) { log('§NL_VOICE lowconf word=' + JSON.stringify(lc.word) + ' conf=' + lc.conf + ' < ' + confMin + ' heard=' + JSON.stringify(heard)); return miss('lowconf', heard); }
      var w1 = norm(heard).replace(/\s+please$/, ''), plain = norm(heard);
      if (A.pending) {   // closed reply set while a final action waits: only "yes" runs it; anything else cancels
        var p = A.pending; A.pending = null;
        if (!unk && norm(heard) === 'yes') { log('§NL_VOICE confirm yes ' + JSON.stringify(p)); ok(); await runTerm(p); return { kind: 'ran', term: p }; }
        log('§NL_VOICE confirm cancel heard=' + JSON.stringify(heard)); if (core.cancelOf) { var ct = await core.cancelOf(p, heard); if (ct) await speak(ct); }   // the app's own Cancel (Find's "Push again?" prompt)
        onState({ kind: 'cancelled', heard: heard }); return { kind: 'cancelled' };
      }
      if (A.letters) return unk ? miss('unk', heard) : lettersHeard(w1, heard);
      if (A.letterOffer) { A.letterOffer = false; if (!unk && w1 === 'yes') { await lettersStart(); return { kind: 'letters-start' }; } A.letterDeclined = true; log('§NL_VOICE letters declined heard=' + JSON.stringify(heard)); if (!unk && w1 === 'no') return { kind: 'letters-declined' }; }
      if (A.number) return unk ? miss('unk', heard) : numberHeard(w1, heard);
      if (unk) return miss('unk', heard);
      if (MENU_OFF.indexOf(plain) >= 0 && menuUp() && o.mut !== 'offIgnored') { ok(); walkEnd('menu-off'); core.closeMenu(); log('§NL_VOICE menu ' + plain); armSilence(); return { kind: 'menu-off', word: plain }; }
      if (A.walk && WALK_WORDS.indexOf(plain) >= 0 && !(plain === 'next' && listNow().indexOf('next') >= 0 && o.mut !== 'nextIsNo')) {   // a LIST word wins over the walk's alias: "next" frames the next clash row, it is not the walk's "no"
         var ww = plain, wm = o.mut === 'nextAsYes' && ww === 'next' ? 'yes' : (WALK_ALIAS[ww] || ww); ok(); log('§NL_VOICE walk heard ' + JSON.stringify(ww) + (wm !== ww ? ' as ' + JSON.stringify(wm) : '')); await walkHeard(wm); return { kind: 'walk', word: ww }; }
      if (plain === 'stop') { log('§NL_VOICE stop (no offers running)'); if (core.stopIdle) core.stopIdle(); return { kind: 'stop-idle' }; }   // D8: "stop" ends the offers only, the mic stays on, no hint
      if (plain === 'off' && o.mut !== 'offIgnored') { ok(); log('§NL_VOICE off-word'); walkEnd('off'); stop(); await endMic('off'); return { kind: 'off-word' }; }   // = a tap on the Talk icon
      if (plain === 'thanks' || plain === 'thank you') { ok(); log('§NL_VOICE thanks'); walkEnd('thanks'); stop(); await endMic('thanks'); return { kind: 'thanks' }; }
      if (VOCAB.sound.indexOf(w1) >= 0) { ok(); return soundHeard(w1); }
      if (ANYTIME_ASK[plain] && !(MOMENT_DEAF.indexOf(plain) >= 0 && momentNow() && o.mut !== 'clearResets')) { ok(); walkEnd('any-time'); if (plain === 'menu') A.offered = null;   // Menu = a new context: every offer may be made again
        log('§NL_VOICE anytime ' + plain + ' -> ' + JSON.stringify(ANYTIME_ASK[plain])); await runTerm(ANYTIME_ASK[plain]); return { kind: 'ran', term: ANYTIME_ASK[plain], word: plain }; }
      if (plain === 'number' && extra().indexOf('number') >= 0 && !A.walk && !momentNow() && o.mut !== 'numberAnywhere') {   // owner 2026-12-07 (NL_VOICE.md Part D "number only in Find"): the word starts the digit mode ONLY in the idle Find moment, where a record is given by its number — never while a walk / offer / closed moment is the moment
         A.number = true; ok(); log('§NL_VOICE number start'); onState({ kind: 'number' }); await lineSay('numberGo'); return { kind: 'number-start' }; }
      var t = exact(heard); if (t == null) t = strict(heard);
      if (t == null && core.openTerm) { t = core.openTerm(heard) || null; if (t != null) log('§NL_VOICE open ' + JSON.stringify(heard) + ' -> ' + JSON.stringify(t)); }   // §G18 (9)(c) follow-up 2 rule 2: the app's own open vocabulary (ERP: "number <digits>" -> #<digits>)
      if (t != null && momentNow() && momentNow().indexOf(t) < 0 && o.mut !== 'momentAnyTerm') { log('§NL_VOICE moment refuses ' + JSON.stringify(t) + ' (not a word of this moment)'); t = null; }
      if (t != null && A.walk && t !== offered() && follow().indexOf(t) < 0 && listNow().indexOf(t) < 0 && o.mut !== 'walkAnyTerm') { log('§NL_VOICE walk refuses ' + JSON.stringify(t) + ' (not the offered choice; say stop first)'); t = null; }   // D2: while walking only the offered choice is heard
      log('§NL_VOICE snap heard=' + JSON.stringify(heard) + ' -> ' + (t == null ? 'null' : JSON.stringify(t)));
      if (t == null) return miss('not-a-choice', heard);   // never acts; the line is spoken and shown
      if (core.consequenceOf(t) === 'final') { A.pending = t; ok(); log('§NL_VOICE confirm pending ' + JSON.stringify(t)); await speak('Say yes to run ' + (core.gateName ? core.gateName(t) : t)); onState({ kind: 'confirm', term: t }); return { kind: 'pending', term: t }; }
      ok(); walkEnd('exact term'); await runTerm(t); return { kind: 'ran', term: t };
    }
    // ── Part D D7: hold-to-talk = the interrupt. Pressing cuts the app's own speech AT ONCE (and drops what the recogniser heard of it), a hold longer than HOLD_MS listens, releasing sends. A tap still toggles. ──
    function holdStart() { A.held = true; A.holdWas = false; clearTimeout(A.sil); if (A.walk) clearTimeout(A.walk.timer);
      if (o.mut !== 'holdNoCut') cancelSpeech(); A.muted = false; log('§NL_VOICE hold start cut=' + (o.mut !== 'holdNoCut') + ' walking=' + !!A.walk);
      refresh().catch(function () {}); onState({ kind: 'hold', on: true }); }   // a new recogniser: nothing of the app's own voice carries over into the next transcript
    async function holdListen() { A.holdWas = true; if (A.phase !== 'listening') await start(); }
    function holdEnd() { var was = A.holdWas; A.held = false; if (!was) { log('§NL_VOICE hold end tap'); armSilence(); onState({ kind: 'hold', on: false, sent: false }); return false; }
      log('§NL_VOICE hold end send'); if (o.engine && !A.native && o.engine.flush) { try { o.engine.flush(); } catch (e) { /* none */ } } onState({ kind: 'hold', on: false, sent: true });
      var t = setTimeout(function () { if (A.held) return; if (A.walk) walkSay(); else if (A.resumeWalk && walkWhen() && core.choicesNow) { A.resumeWalk = false; walk(core.choicesNow(12)); } armSilence(); }, o.holdResume != null ? o.holdResume : 900); if (t && t.unref) t.unref(); return true; }
    // Augmented Display finding 1 (prompts/NLP_GUIDED_CATEGORIES.md): the APP asks a yes/no (leaving walk mode). Same pending mechanism as a final step (L290: only "yes" runs it, anything else cancels through
    //   core.cancelOf) — raised here by the app instead of by a heard term. false = not listening (the caller shows its own dialog only). The line is spoken; a tap on the dialog calls confirmClear.
    function confirmAsk(term, line) { if (A.phase !== 'listening') return false; walkEnd('confirm'); A.pending = term; log('§NL_VOICE confirm pending ' + JSON.stringify(term) + ' (asked by the app)'); onState({ kind: 'confirm', term: term }); refresh().catch(function () {});
      speak(line).catch(function () {}); return true; }
    function confirmClear(term) { if (A.pending !== term) return false; A.pending = null; log('§NL_VOICE confirm cleared (answered by a tap)'); refresh().catch(function () {}); armSilence(); return true; }
    // §TALK_LISTENER (owner 2026-12-07: "only the touched window listens"; prompts/NLP_GUIDED_CATEGORIES.md "Talk default ON ... + one listener"): of all windows of this origin (viewer, ERP, more tabs) ONLY the one the person last touched
    //   (pointerdown / keydown / focus) or last STARTED listens. Every other window's recogniser is released and its phase is 'paused' (no command, no yes; its pill says so: onState 'paused'); touching it again makes it the listener
    //   and pauses the rest. ONE implementation here, so the viewer and the ERP How To get it alike; same-origin windows talk over a BroadcastChannel. No channel (an old browser, a node test) = one window, nothing to coordinate.
    var TAB = o.tabId || Math.random().toString(36).slice(2, 8), lw = o.window || (typeof window !== 'undefined' ? window : null), chan = o.channel !== undefined ? o.channel : (typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('bim-talk-listener') : null), owner = null, acks = 0, ackT = 0, claimTs = 0;
    if (chan && chan.unref) { try { chan.unref(); } catch (e) { /* none */ } }   // a channel never keeps a node test (or a closing page) alive
    function post(m) { if (chan) { try { chan.postMessage(m); } catch (e) { /* closed */ } } }
    function pause(why) {
      if (A.phase !== 'listening') return false;
      walkEnd('paused'); clearTimeout(A.sil); A.silOn = false; A.pending = null; A.letters = null; A.number = false; A.letterOffer = false; A.held = false; stop(); A.phase = 'paused'; A.reason = 'paused';
      log('§NL_VOICE paused why=' + why); onState({ kind: 'paused', why: why }); return true;
    }
    async function resume(why) { if (A.phase !== 'paused') return false; A.phase = 'idle'; A.resumeAt = Date.now(); var ok = await start(); log('§NL_VOICE resumed why=' + why + ' ok=' + ok); if (ok) onState({ kind: 'resumed', why: why }); return ok; }
    function claim(why) {   // this window becomes the listener (only on a CHANGE of owner: a touch in the owner is free)
      if (!chan || owner === TAB) return; owner = TAB; acks = 0; claimTs = Date.now(); post({ t: 'claim', id: TAB, why: why, ts: claimTs });
      clearTimeout(ackT); ackT = setTimeout(function () { log('§TALK_LISTENER owner=' + TAB + ' paused=' + acks + ' why=' + why); }, o.ackMs != null ? o.ackMs : 150); if (ackT && ackT.unref) ackT.unref();
      if (A.phase === 'paused') resume(why);
    }
    if (chan) chan.onmessage = function (e) { var m = e && e.data; if (!m || m.id === TAB) return;
      if (m.t === 'claim') { if (m.ts < claimTs || (m.ts === claimTs && m.id < TAB)) return;   // a claim older than this window's own is stale (two windows starting within one message flight: the LATER one listens)
        owner = m.id; if (o.mut !== 'noLock' && pause(m.why)) post({ t: 'ack', to: m.id, id: TAB }); }
      else if (m.t === 'ack' && m.to === TAB) acks++; };
    if (lw && lw.addEventListener) { var touch = function (ev) { claim(ev && ev.type === 'focus' ? 'focus' : 'touch'); }; ['pointerdown', 'keydown', 'focus'].forEach(function (t) { lw.addEventListener(t, touch, true); }); }
    var api = { start: function () { return start().then(function (ok) { if (ok) claim('start'); return ok; }); }, tabId: TAB, stop: function (why) { why = why || 'tap'; var was = A.phase === 'listening'; walkEnd('stopped'); stop(); A.letters = null; A.number = false; A.letterOffer = false; A.held = false;
        if (was && why !== 'closing' && o.mut !== 'micOffSilent') return endMic(why); return Promise.resolve(); },   // D8: every way the mic goes off is followed by its line, except 'closing' (its own "Closing everything.")
      interim: interim, final: final, gate: gate, walk: walk, speak: speak, confirmAsk: confirmAsk, confirmClear: confirmClear, lineSay: lineSay, cancelSpeech: cancelSpeech, holdStart: holdStart, holdListen: holdListen, holdEnd: holdEnd, holdWas: function () { return A.holdWas; },
      phrases: phrasesNow, prefs: prefs, state: function () { return { justResumed: !!A.resumeAt && Date.now() - A.resumeAt < 800, phase: A.phase, reason: A.reason, pending: A.pending, walking: !!A.walk, native: !!A.native, misses: A.misses, letters: A.letters ? A.letters.buf : null, letterOffer: A.letterOffer, number: A.number, held: A.held }; },
      level: function () { return o.engine && !A.native && o.engine.level ? o.engine.level() : null; } };   // G18 (5): the mic level 0..1 for the waveform; null = the engine has none (Web Speech) → the pill animates without a level
    return api;
  }
  // spoken form of a list-2 term for a closed-grammar recogniser: lower case, digits → words, punctuation dropped
  var ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function numWords(n) { n = +n; if (n < 20) return ONES[n]; if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''); if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + numWords(n % 100) : ''); return String(n).split('').map(function (d) { return ONES[+d]; }).join(' '); }
  function spoken(term) { return String(term == null ? '' : term).toLowerCase().replace(/([^aeiou])ys\b/g, '$1ies').replace(/\d+/g, function (d) { return ' ' + numWords(d) + ' '; }).replace(/[^a-z' ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  var DIGITS = {}; ONES.forEach(function (w, i) { if (i >= 6) DIGITS[w] = String(i); });   // one..five (and the homophones) are folded by core.snap itself
  function heardForm(text) { return String(text == null ? '' : text).replace(/\[unk\]/gi, ' ').split(/\s+/).filter(Boolean).map(function (w) { return DIGITS[w.toLowerCase()] || w; }).join(' ').trim(); }
  // the browser's own constructors, feature-detected (never assumed)
  function detect(w) { w = w || (typeof window !== 'undefined' ? window : {}); return { SR: w.SpeechRecognition || w.webkitSpeechRecognition || null, SRPhrase: w.SpeechRecognitionPhrase || null }; }
  // Part C rule 4: ONLY an on-device voice (SpeechSynthesisVoice.localService === true, English). None → nothing is spoken and the reason is logged once; a network
  //   voice is never used, even as a fallback (desktop Chrome's preloaded Google voices are network voices). o.log / o.onOff are optional.
  function pickVoice(voices, lang) { lang = (lang || 'en').toLowerCase().slice(0, 2); return (voices || []).find(function (v) { return v && v.localService === true && String(v.lang || '').toLowerCase().slice(0, 2) === lang; }) || null; }
  function speakWith(w, o) { w = w || (typeof window !== 'undefined' ? window : {}); o = o || {}; var told = null, prefs = o.prefs || prefsFor(w.localStorage || null);
    var f = function (text) { return new Promise(function (res) { var ss = w.speechSynthesis, U = w.SpeechSynthesisUtterance; if (!ss || !U || !text) return res();
      var v = pickVoice(ss.getVoices ? ss.getVoices() : [], 'en');
      if (!v) { if (told !== 'off') { told = 'off'; if (o.log) o.log('§NL_VOICE tts off reason=no-local-voice'); if (o.onOff) o.onOff('no-local-voice'); } return res(); }
      if (told !== v.name) { told = v.name; if (o.log) o.log('§NL_VOICE tts voice=' + JSON.stringify(v.name) + ' local=true'); }
      var u = new U(text); u.voice = v; u.lang = v.lang || 'en-US'; u.volume = prefs.vol(); u.rate = prefs.rate();   // D4: read per utterance, so a "louder" changes the NEXT reply
      if (o.log) o.log('§NL_VOICE tts volume=' + u.volume + ' rate=' + u.rate);
      u.onend = u.onerror = function () { res(); }; ss.speak(u); }); };
    f.cancel = function () { var ss = w.speechSynthesis; if (ss && ss.cancel) ss.cancel(); };   // D7: a press cuts the app's own speech at once
    return f; }
  // D7: hold-to-talk for ONE element (the Talk pill / the One view's button). press → cut the speech; held longer than HOLD_MS → listen; release → send; a short press stays a tap (the page's own click toggles).
  //   get() = the voice (or null before it is loaded), ensure() = loads it (lazy surfaces). A hold swallows the click that follows it.
  function holdToTalk(el, o) { o = o || {}; var timer = 0, active = false, swallowUntil = 0, ms = o.holdMs != null ? o.holdMs : HOLD_MS;
    el.addEventListener('pointerdown', function () { active = false; var v = o.get(); if (v) v.holdStart(); clearTimeout(timer);
      timer = setTimeout(function () { active = true; Promise.resolve(o.get() || (o.ensure && o.ensure())).then(function (v2) { if (v2) { if (!v) v2.holdStart(); return v2.holdListen(); } }).catch(function () {}); }, ms); });
    function up() { clearTimeout(timer); var v = o.get(); if (active) { active = false; swallowUntil = Date.now() + 400; if (v) v.holdEnd(); } else if (v) v.holdEnd(); }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('click', function (e) { if (Date.now() < swallowUntil) { swallowUntil = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    return { active: function () { return active; } }; }
  var api = { create: create, WAIT_MS: WAIT_MS, detect: detect, speakWith: speakWith, pickVoice: pickVoice, spoken: spoken, heardForm: heardForm, VOCAB: VOCAB, LINES: LINES, DROPPED: DROPPED, ANYTIME_ASK: ANYTIME_ASK, LETTER_OF: LETTER_OF, CONF_MIN: CONF_MIN, FEW_LEFT: FEW_LEFT, VOL_STEPS: VOL_STEPS, RATE_STEPS: RATE_STEPS, devicePrefs: devicePrefs, prefsFor: prefsFor, holdToTalk: holdToTalk };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.NLVoice = api;
})(typeof window !== 'undefined' ? window : null);
