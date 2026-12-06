// Implementing prompts/NLP_GUIDED_CATEGORIES.md §G17 (4) Part A — Witness: W-VOICE (nl/tests/witness_voice.js)
// On-device voice for the NL tab: a Web Speech adapter over the ONE tree. English only.
// Rules (§G14): on-device or OFF with a stated reason (never a silent server fallback) · every transcript is SNAPPED to a list-2 term
// (core.snap) and an unsnapped one never acts · the reply set is closed · a 'final' feature needs a spoken "yes".
(function (root) {
  'use strict';
  function create(o) {
    var core = o.core, SR = o.SR || null, SRPhrase = o.SRPhrase || null, lang = o.lang || 'en-US';
    var log = o.log || function () {}, onState = o.onState || function () {};
    var ask = o.ask || function (t) { return core.ask(t, 'voice'); };
    var say = o.say || function () { return null; };
    var unfold = o.unfold || null;
    var canSpeak = o.canSpeak || function () { return true; };   // Part C: the speaker toggle (off = nothing is spoken)
    var walkWhen = o.walkWhen || function () { return false; };   // G18 (5) rule 5: walk the choices only when the panel is a pill (the screen is not there)
    var WALK_WAIT = o.walkWait != null ? o.walkWait : 2500,   /* 2.5 s: the film take found 1.6 s tight for a reply such as "show slabs" (recogniser final after the speech + silence) */ WALK_ROUND = 3, WALK_WORDS = ['yes', 'no', 'stop', 'more', 'repeat', 'back', 'next'], WALK_ALIAS = { next: 'no' };   // §G18 (9)(c) follow-up 2 rule 5: next = no for a walk choice ("go" = yes is HELD pending the owner: one consonant from "no"; a final gate stays closed: only "yes" runs it)
    var A = { phase: 'idle', reason: null, pending: null, rec: null, muted: false, walk: null };
    function off(reason) { A.phase = 'off'; A.reason = reason; log('§NL_VOICE off reason=' + reason); onState({ kind: 'off', reason: reason }); return false; }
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
      var L = core.flat().concat(extra());
      if (!SRPhrase || !('phrases' in rec)) { log('§NL_VOICE phrases=unsupported list2=' + L.length); return false; }
      try { rec.phrases = L.map(function (t) { return new SRPhrase(t, 5.0); }); log('§NL_VOICE phrases n=' + L.length + ' set=true'); return true; }
      catch (e) { log('§NL_VOICE phrases n=' + L.length + ' set=false err=' + (e && e.name || e)); return false; }
    }
    async function start() {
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
          if (r.isFinal) api.final(tx); else api.interim(tx);
        }
      };
      rec.onerror = function (e) { var c = e && e.error || 'unknown'; if (c === 'no-speech' || c === 'aborted') return; off('error:' + c); };
      rec.onend = function () { if (A.phase === 'listening') { A.phase = 'idle'; onState({ kind: 'stopped' }); } };
      A.rec = rec;
      try { rec.start(); } catch (e) { return off('start-threw:' + (e && e.name || e)); }
      A.phase = 'listening'; log('§NL_VOICE listening lang=' + lang + ' processLocally=' + rec.processLocally); onState({ kind: 'listening' });
      return true;
    }
    async function startEngine() {
      var E = o.engine, r;
      try { r = await E.prepare({ onState: onState, log: log }); } catch (e) { return off('prepare-threw:' + (e && e.message || e)); }
      if (r !== true) return off(r || 'engine-not-ready');
      try { await E.start({ phrases: phrasesNow(), interim: function (t) { api.interim(t); }, final: function (t) { return api.final(t); }, error: function (c) { off('error:' + c); } }); }
      catch (e) { return off('start-threw:' + (e && e.message || e)); }
      A.phase = 'listening'; log('§NL_VOICE listening engine=' + (E.name || 'engine') + ' phrases=' + phrasesNow().length); onState({ kind: 'listening' }); return true;
    }
    function extra() { return core.grammarExtra ? core.grammarExtra() || [] : []; }   // §G18 (9)(c) follow-up 2 rule 2: words the recogniser must hear that are NOT list-2 terms (ERP: "number" + the digit words) — never snapped to, never run alone
    function phrasesNow() { return A.pending ? ['yes', 'no'] : A.walk ? core.flat().concat(WALK_WORDS, extra()) : core.flat().concat(extra()); }   // walking: + yes / no / stop / more / repeat / back   // the per-turn short list; only yes/no while a final action waits
    async function refresh() { if (o.engine && !A.native && A.phase === 'listening' && o.engine.setPhrases) { var p = phrasesNow(); await o.engine.setPhrases(p); log('§NL_VOICE phrases n=' + p.length + ' set=true turn'); } }
    function stop() { if (o.engine && !A.native && o.engine.stop) { try { o.engine.stop(); } catch (e) { /* already stopped */ } } if (A.rec) { try { A.rec.stop(); } catch (e) { /* already stopped */ } } if (A.phase === 'listening') A.phase = 'idle'; }
    function interim(text) { if (A.muted) return; if (unfold) unfold(text); onState({ kind: 'interim', text: text }); }
    async function speak(text) { if (!text || !canSpeak()) return; log('§NL_VOICE say ' + JSON.stringify(text)); A.muted = true; try { await say(text); } finally { A.muted = false; } }
    // ── G18 (5) rule 5: the walk — "Do you wish to <choice>?" one at a time, a listening pause after each; "no" = next, "yes" = run it, an exact term = run that,
    //    "stop" = end, "more" = the next 3, "repeat" / "back" = this / the previous one. Half-duplex: the recogniser hears only in the pauses (A.muted while speaking). ──
    function walkEnd(why) { if (!A.walk) return; clearTimeout(A.walk.timer); log('§NL_VOICE walk end ' + why); A.walk = null; refresh().catch(function () {}); }
    async function walkSay() {
      var W = A.walk; if (!W) return; clearTimeout(W.timer);
      if (W.i >= W.list.length) { walkEnd('list done'); return; }
      if (W.i > 0 && W.i % WALK_ROUND === 0 && !W.moreAsked) { W.moreAsked = true; await speak(W.list.length > W.i ? (o.mut === 'longOffers' ? 'Or say more.' : 'More?') : ''); W.timer = setTimeout(function () { walkEnd('no reply'); }, WALK_WAIT * 2); return; }   // compact: "Or say more." → "More?" (§G18 (4b) follow-up rule 1)
      W.moreAsked = false; var item = W.list[W.i];
      await speak(offerLine(item, W.last, !W.spoken)); W.spoken = true; W.last = item; log('§NL_VOICE walk ask ' + (W.i + 1) + '/' + W.list.length + ' ' + JSON.stringify(item));
      if (A.walk !== W) return;
      W.timer = setTimeout(function () { if (A.walk === W) { W.i++; walkSay(); } }, WALK_WAIT);
    }
    // COMPACT OFFERS (owner 2026-12-05: "more compact sentencing. Even mere keywords during repeats", NLP_GUIDED_CATEGORIES.md §G18 (4b) follow-up rules 1-2).
    //   The FIRST offer of a walk (and a "repeat" of the same item) is the full sentence: a doing word → "Do you want to open Sales Order?", "new X" → "Do you want to create a new X?",
    //   a question → "Do you want to ask: and on level 1?". Every LATER offer is keywords: the verb alone when the name is the previous offer's ("New?"), verb + name when the name differs, the bare question ("And on level 3?").
    var DO_WORDS = /^(open|new|run|show|select|isolate|hide|go|start|reset|close|print|export|share|turn|set)\b/i;
    function parts(item) { var m = /^(\S+)\s+([\s\S]+)$/.exec(String(item == null ? '' : item)); return m && DO_WORDS.test(item) ? { verb: m[1], name: m[2] } : null; }
    function cap(t) { t = String(t); return t.charAt(0).toUpperCase() + t.slice(1); }
    function offerLine(item, prev, first) {
      var s = String(item), p = parts(s); if (o.mut === 'longOffers') first = true;   // W-NL-WALK's red control only
      if (first || (prev != null && String(prev) === s)) {
        if (p && /^new$/i.test(p.verb)) return 'Do you want to create a new ' + p.name + '?';
        return DO_WORDS.test(s) ? 'Do you want to ' + s + '?' : 'Do you want to ask: ' + s + '?';
      }
      if (!p) return cap(s) + '?';
      var pp = parts(prev); return pp && pp.name === p.name ? cap(p.verb) + '?' : cap(s) + '?';
    }
    async function walk(list) {
      list = (list || []).filter(Boolean); walkEnd('restart'); if (!list.length || !canSpeak()) return false;
      A.walk = { list: list, i: 0, timer: 0 }; log('§NL_VOICE walk start n=' + list.length); await refresh().catch(function () {}); walkSay(); return true;
    }
    async function walkHeard(w) {   // a walk word, heard while walking; returns true when handled
      var W = A.walk; if (!W) return false; clearTimeout(W.timer);
      if (w === 'no' && o.mut === 'runOnNo') { var mi = W.list[W.i]; walkEnd('mut'); await runTerm(mi); return true; }   // W-NL-WALK's red control only
      if (w === 'no') { W.i++; W.moreAsked = W.i % WALK_ROUND === 0 ? false : W.moreAsked; walkSay(); return true; }
      if (w === 'more') { W.i = W.moreAsked ? W.i : Math.min(W.list.length, (Math.floor(W.i / WALK_ROUND) + 1) * WALK_ROUND); W.moreAsked = true; walkSay(); return true; }   // moreAsked: the round's 'Or say more.' is answered — speak the next choice, not the prompt again (W-NL-WALK W7)
      if (w === 'repeat') { walkSay(); return true; }
      if (w === 'back') { W.i = Math.max(0, W.i - 1); W.moreAsked = false; walkSay(); return true; }
      if (w === 'stop') { walkEnd('stop'); return true; }
      if (w === 'yes') { var item = W.list[Math.min(W.i, W.list.length - 1)]; walkEnd('yes'); log('§NL_VOICE walk yes ' + JSON.stringify(item)); await runTerm(item); return true; }
      return false;
    }
    async function runTerm(t) {   // run a list term and speak its reply; in the pill state the walk goes on from the new turn
      var turn = await ask(t);
      if (turn && core.sayOf) await speak(core.sayOf(turn));
      onState({ kind: 'ran', term: t });
      if (turn && turn.confirm) { A.pending = turn.confirm; log('§NL_VOICE confirm pending ' + JSON.stringify(turn.confirm) + ' (asked by the reply)'); onState({ kind: 'confirm', term: turn.confirm }); return turn; }   // §G18 (9)(c) follow-up: a reply may itself ask for a yes (Find's "Push again?"): only yes / no until answered, the walk waits
      if (walkWhen() && core.choicesNow) walk(core.choicesNow(12));
      return turn;
    }
    // STRICT voice match (2026-12-05, found by the Part 2 film take: "Make the slabs blue" came back from the closed grammar as "many the slabs" and the
    //   60 % typed matcher acted on "how many slabs"): EVERY heard word must match the term's spoken word in order (one typo per word), same word count,
    //   and exactly one term may match. Anything less is refused — the typed matcher (core.snap) is never used for voice.
    function near1w(a, b) { if (a === b) return true; if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false; var i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
      if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)); return a.length > b.length ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i); }
    function strict(heard) { var h = norm(spoken(heard)).split(' ').filter(Boolean), hit = null, n = 0;   // both sides in the SAME spoken form ("level 1" = "level one")
      core.flat().forEach(function (t) { var w = norm(spoken(t)).split(' ').filter(Boolean); if (w.length !== h.length) return; for (var i = 0; i < w.length; i++) if (!near1w(w[i], h[i])) return; if (hit !== t) { n++; hit = t; } });
      return n === 1 ? hit : null; }
    function exact(heard) {   // the heard words ARE the spoken form of exactly one list-2 term ("auto pivot" = "Auto-Pivot", "level one" = "Level 1")
      var h = spoken(heard), hit = []; if (!h) return null;
      core.flat().forEach(function (t) { if (hit.indexOf(t) < 0 && spoken(t) === h) hit.push(t); });
      return hit.length === 1 ? hit[0] : null;
    }
    async function final(text) {
      var r = await final1(text); try { await refresh(); } catch (e) { log('§NL_VOICE phrases_err ' + (e && e.message || e)); } return r;
    }
    async function final1(text) {
      if (A.muted) return { kind: 'muted' };
      var unk = /\[unk\]/i.test(String(text || '')), heard = heardForm(text); if (!heard && !unk) return { kind: 'empty' };   // [unk] = a word outside the list: never silent, never acted on
      if (A.pending) {   // closed reply set while a final action waits: only "yes" runs it; anything else cancels
        var p = A.pending; A.pending = null;
        if (!unk && norm(heard) === 'yes') { log('§NL_VOICE confirm yes ' + JSON.stringify(p)); await runTerm(p); return { kind: 'ran', term: p }; }
        log('§NL_VOICE confirm cancel heard=' + JSON.stringify(heard)); if (core.cancelOf) { var ct = await core.cancelOf(p); if (ct) await speak(ct); }   // the app's own Cancel (Find's "Push again?" prompt)
        onState({ kind: 'cancelled', heard: heard }); return { kind: 'cancelled' };
      }
      if (A.walk && !unk && WALK_WORDS.indexOf(norm(heard)) >= 0) { var ww = norm(heard), wm = o.mut === 'nextAsYes' && ww === 'next' ? 'yes' : (WALK_ALIAS[ww] || ww); log('§NL_VOICE walk heard ' + JSON.stringify(ww) + (wm !== ww ? ' as ' + JSON.stringify(wm) : '')); await walkHeard(wm); return { kind: 'walk', word: ww }; }
      var t = unk ? null : exact(heard); if (t == null && !unk) t = strict(heard);
      if (t == null && !unk && core.openTerm) { t = core.openTerm(heard) || null; if (t != null) log('§NL_VOICE open ' + JSON.stringify(heard) + ' -> ' + JSON.stringify(t)); }   // §G18 (9)(c) follow-up 2 rule 2: the app's own open vocabulary (ERP: "number <digits>" -> #<digits>); a [unk] utterance never gets here
      log('§NL_VOICE snap heard=' + JSON.stringify(heard) + (unk ? ' unk=1' : '') + ' -> ' + (t == null ? 'null' : JSON.stringify(t)));
      if (t == null) { onState({ kind: 'refused', heard: heard || '(words outside the list)' }); return { kind: 'refused' }; }   // never acts; the page says "not one of the choices"
      if (core.consequenceOf(t) === 'final') { A.pending = t; log('§NL_VOICE confirm pending ' + JSON.stringify(t)); await speak('Say yes to run ' + t); onState({ kind: 'confirm', term: t }); return { kind: 'pending', term: t }; }
      walkEnd('exact term');   // an exact request interrupts the walk (owner: "user can interrupt with exact request")
      await runTerm(t); return { kind: 'ran', term: t };
    }
    var api = { start: start, stop: function () { walkEnd('stopped'); stop(); }, interim: interim, final: final, gate: gate, walk: walk, speak: speak, state: function () { return { phase: A.phase, reason: A.reason, pending: A.pending, walking: !!A.walk, native: !!A.native }; },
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
  function speakWith(w, o) { w = w || (typeof window !== 'undefined' ? window : {}); o = o || {}; var told = null;
    return function (text) { return new Promise(function (res) { var ss = w.speechSynthesis, U = w.SpeechSynthesisUtterance; if (!ss || !U || !text) return res();
      var v = pickVoice(ss.getVoices ? ss.getVoices() : [], 'en');
      if (!v) { if (told !== 'off') { told = 'off'; if (o.log) o.log('§NL_VOICE tts off reason=no-local-voice'); if (o.onOff) o.onOff('no-local-voice'); } return res(); }
      if (told !== v.name) { told = v.name; if (o.log) o.log('§NL_VOICE tts voice=' + JSON.stringify(v.name) + ' local=true'); }
      var u = new U(text); u.voice = v; u.lang = v.lang || 'en-US'; u.onend = u.onerror = function () { res(); }; ss.speak(u); }); }; }
  var api = { create: create, detect: detect, speakWith: speakWith, pickVoice: pickVoice, spoken: spoken, heardForm: heardForm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.NLVoice = api;
})(typeof window !== 'undefined' ? window : null);
