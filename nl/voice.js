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
    var A = { phase: 'idle', reason: null, pending: null, rec: null, muted: false };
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
      var L = core.flat();
      if (!SRPhrase || !('phrases' in rec)) { log('§NL_VOICE phrases=unsupported list2=' + L.length); return false; }
      try { rec.phrases = L.map(function (t) { return new SRPhrase(t, 5.0); }); log('§NL_VOICE phrases n=' + L.length + ' set=true'); return true; }
      catch (e) { log('§NL_VOICE phrases n=' + L.length + ' set=false err=' + (e && e.name || e)); return false; }
    }
    async function start() {
      if (!core.S.base) { onState({ kind: 'wait' }); return false; }
      if (A.phase === 'listening') return true;
      if (o.engine) return startEngine();   // Part B: our own offline recogniser (nl/voice_vosk.js) behind the same snap / gate / closed-reply code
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
    function phrasesNow() { return A.pending ? ['yes', 'no'] : core.flat(); }   // the per-turn short list; only yes/no while a final action waits
    async function refresh() { if (o.engine && A.phase === 'listening' && o.engine.setPhrases) { var p = phrasesNow(); await o.engine.setPhrases(p); log('§NL_VOICE phrases n=' + p.length + ' set=true turn'); } }
    function stop() { if (o.engine && o.engine.stop) { try { o.engine.stop(); } catch (e) { /* already stopped */ } } if (A.rec) { try { A.rec.stop(); } catch (e) { /* already stopped */ } } if (A.phase === 'listening') A.phase = 'idle'; }
    function interim(text) { if (A.muted) return; if (unfold) unfold(text); onState({ kind: 'interim', text: text }); }
    async function speak(text) { A.muted = true; try { await say(text); } finally { A.muted = false; } }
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
        if (!unk && norm(heard) === 'yes') { log('§NL_VOICE confirm yes ' + JSON.stringify(p)); await ask(p); onState({ kind: 'ran', term: p }); return { kind: 'ran', term: p }; }
        log('§NL_VOICE confirm cancel heard=' + JSON.stringify(heard)); onState({ kind: 'cancelled', heard: heard }); return { kind: 'cancelled' };
      }
      var t = unk ? null : exact(heard); if (t == null && !unk) t = strict(heard);
      log('§NL_VOICE snap heard=' + JSON.stringify(heard) + (unk ? ' unk=1' : '') + ' -> ' + (t == null ? 'null' : JSON.stringify(t)));
      if (t == null) { onState({ kind: 'refused', heard: heard || '(words outside the list)' }); return { kind: 'refused' }; }   // never acts; the page says "not one of the choices"
      if (core.consequenceOf(t) === 'final') { A.pending = t; log('§NL_VOICE confirm pending ' + JSON.stringify(t)); await speak('Say yes to run ' + t); onState({ kind: 'confirm', term: t }); return { kind: 'pending', term: t }; }
      await ask(t);
      if (norm(t) === 'what can i say') await speak('You can say: ' + core.flat().slice(0, 12).join(', '));
      onState({ kind: 'ran', term: t, heard: heard }); return { kind: 'ran', term: t };
    }
    var api = { start: start, stop: stop, interim: interim, final: final, gate: gate, state: function () { return { phase: A.phase, reason: A.reason, pending: A.pending }; },
      level: function () { return o.engine && o.engine.level ? o.engine.level() : null; } };   // G18 (5): the mic level 0..1 for the waveform; null = the engine has none (Web Speech) → the pill animates without a level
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
  function speakWith(w) { w = w || (typeof window !== 'undefined' ? window : {}); return function (text) { return new Promise(function (res) { var ss = w.speechSynthesis, U = w.SpeechSynthesisUtterance; if (!ss || !U) return res(); var u = new U(text); u.lang = 'en-US'; u.onend = u.onerror = function () { res(); }; ss.speak(u); }); }; }
  var api = { create: create, detect: detect, speakWith: speakWith, spoken: spoken, heardForm: heardForm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.NLVoice = api;
})(typeof window !== 'undefined' ? window : null);
