// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — erp/howto_talk.js: ERP Talk = the CtxHelp "How To" box (prompts/NLP_GUIDED_CATEGORIES.md §G18 (4b)). Witness: erp/tests/witness_erp_talk.js (W-ERP-TALK). READ ITS LOG.
//   NO second answer engine and no layer between: the How To's own core answers (window.__idmpHowto.ask), its own card links run what they name (the page's handlers, the role's menu
//   gate), and the voice is nl/voice.js unchanged — this file is only the facade voice.js talks to + the Talk pill in the How To widget. The voice code is fetched on the first tap.
(function (root) {
  'use strict';
  var KEYS = ['Menu', 'start over', 'reset', 'what can I say', 'shutdown', 'close all'], CLOSE_MS = 20000;   // §G18 (7) keywords, the same words as the NL tab
  function low(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
  // The card → ONE compact sentence for the main item only, from its own fields (no new fact) — §G18 (4b) follow-up rule 1 (owner 2026-12-05: "more compact sentencing"):
  //   an action "Close: <first description sentence>." · a window "Sales Order: a window." · a process / report "<name>: a process." · a leaf "<name>: a <kind>." c = __idmpHowto.ask's card.
  function firstSentence(t) { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); var m = /^[\s\S]*?[.!?](?=\s|$)/.exec(t); return (m ? m[0] : t).replace(/[.!?]+$/, ''); }
  function sentenceOf(c) {
    if (!c) return 'No match in the help.';
    if (c.action && c.action.name) return c.action.name + (c.action.description ? ': ' + firstSentence(c.action.description) : '') + '.';
    if (c.window && c.window.name) return c.window.name + ': a window.';
    if (c.process && c.process.name) return c.process.name + ': a ' + (c.process.report ? 'report' : 'process') + '.';
    if (c.leaf && c.leaf.name) return c.leaf.name + ': a ' + String(c.leaf.kind || 'menu entry') + '.';
    return 'No match in the help.';
  }
  // o: { leaves() → [names], howtoAsk(q) → { card, actions:[{p, kind, id, name, run()}] }, showMenu(), clear(), close(), log(s), mut }
  function facade(o) {
    var log = o.log || function () {}, last = null, done = {}, closeArmed = 0, now = o.now || function () { return Date.now(); };
    var S = { base: true };
    function phrases() { return last && last.actions ? last.actions.map(function (a) { return a.p; }) : []; }
    function flat() { var seen = {}, out = []; (o.leaves() || []).concat(phrases(), KEYS).forEach(function (t) { var k = low(t); if (k && !seen[k]) { seen[k] = 1; out.push(t); } }); return out; }
    async function ask(q) {
      q = String(q == null ? '' : q).trim(); if (!q) return null; var l = low(q);
      var closeWord = l === 'shutdown' || l === 'shut down' || l === 'close all';
      if (!closeWord && closeArmed) { closeArmed = 0; log('§ERP_TALK close disarmed'); }
      if (closeWord) {
        if (o.mut !== 'closeOnFirst' && !(closeArmed && now() - closeArmed <= CLOSE_MS)) { closeArmed = now(); log('§ERP_TALK close armed'); return { kind: 'info', q: q, text: 'Say it again to close everything.' }; }
        closeArmed = 0; log('§ERP_TALK close go'); if (o.close) o.close(); return { kind: 'close', q: q, text: 'Closing.' };
      }
      if (l === 'menu') { if (o.showMenu) o.showMenu(); log('§ERP_TALK menu'); return { kind: 'info', q: q, text: 'Here is the menu.' }; }
      if (l === 'start over' || l === 'reset') { last = null; done = {}; if (o.clear) o.clear(); log('§ERP_TALK reset'); return { kind: 'reset', q: q }; }
      if (l === 'what can i say') { var ch = flat().filter(function (t) { return KEYS.indexOf(t) < 0; }); return { kind: 'info', q: q, choices: ch, text: 'You can say a menu name.' }; }
      var a = last && last.actions ? last.actions.find(function (x) { return low(x.p) === l; }) : null;
      if (a) { done[l] = 1; log('§ERP_TALK act ' + a.kind + ' ' + a.id);   // rule 3: an action that ran is not offered again (until a new card replaces it)
         var ok = a.run ? a.run() : false; return { kind: 'action', q: q, act: a, text: (a.kind === 'new' ? 'New ' + a.name : a.kind === 'proc' ? 'Running ' + a.name : 'Opening ' + a.name) + '.', ok: ok !== false }; }
      var r = o.howtoAsk(q) || { card: null, actions: [] }; last = r; done = {}; var c = r.card;
      var what = !c ? 'none' : c.action ? 'action' : c.window ? 'window' : c.process ? 'process' : c.leaf ? 'leaf' : 'none';
      log('§ERP_TALK ask ' + JSON.stringify(q) + ' -> ' + what + ' actions=' + (r.actions || []).length);
      return { kind: what === 'none' ? 'refusal' : 'answer', q: q, card: c, text: sentenceOf(c), alts: (c && c.dym) || [] };
    }
    function sayOf(t) {
      if (!t) return null;
      if (t.kind === 'reset') return 'Starting over.';
      if (t.choices) { var k = Math.min(3, t.choices.length), mk = function (j) { return 'Say ' + t.choices.slice(0, j).join(' or ') + (t.choices.length > j ? ', or another one on the screen' : '') + '.'; }; while (k > 1 && mk(k).split(/\s+/).length > 20) k--; return t.choices.length ? mk(k) : t.text; }
      return t.text || null;
    }
    function choicesNow(n) { var c = last && last.card, d = (c && c.dym) || []; return phrases().concat(d).filter(function (t) { return o.mut === 'reoffer' || !done[low(t)]; }).slice(0, n || 12); }
    // rule 4: the reply to a TYPED How To question. sess = { listening, speaker } (the page's voice session); o.cardOf(q) reads the card the page's own handler just answered (a typed keyword never RUNS).
    function typed(q, sess) {
      q = String(q == null ? '' : q).trim(); if (!q) return null; sess = sess || {};
      var why = o.mut === 'typedSilent' || !sess.listening ? 'no-session' : !sess.speaker ? 'speaker-off' : 'listening';
      log('§ERP_TALK typed spoken=' + (why === 'listening' ? 'yes' : 'no') + ' reason=' + why); if (why !== 'listening') return { spoken: false, reason: why };
      return { spoken: true, reason: why, text: sentenceOf(o.cardOf ? o.cardOf(q) : null) };
    }
    return { S: S, flat: flat, ask: ask, sayOf: sayOf, typed: typed, choicesNow: choicesNow, consequenceOf: function () { return 'safe'; }, sentenceOf: sentenceOf, KEYS: KEYS, last: function () { return last; } };
  }

  // ── the page part: the Talk pill in the How To widget (browser only) ──
  function mount(W) {
    var D = W.document, $ = function (id) { return D.getElementById(id); };
    var box = $('idmp-howto'), qbox = $('idmp-howto-q'); if (!box || !qbox || $('erp-talk-pill') || !D.querySelector('#idmp-tree .idmp-row.leaf')) return false;   // after login: the menu's leaves are the list
    var st = D.createElement('style'); st.textContent =
      '#erp-talk-pill{display:inline-flex;align-items:center;gap:6px;margin:0 0 6px;padding:3px 10px;border:1px solid var(--idmp-border,#c9d1d9);border-radius:999px;background:transparent;color:inherit;font:12px inherit;cursor:pointer}' +
      '#erp-talk-pill svg{width:14px;height:14px}#erp-talk-pill .wave{display:inline-flex;align-items:center;gap:2px;height:16px}' +
      '#erp-talk-pill .wave i{display:block;width:3px;height:16px;border-radius:2px;background:#8a949e;transform:scaleY(.2);will-change:transform}' +
      '#erp-talk-pill.listening{border-color:#1a73e8}#erp-talk-pill.listening .wave i{background:#1a73e8}#erp-talk-spk{background:none;border:0;padding:0 0 0 4px;color:inherit;cursor:pointer;display:inline-flex}' +
      '#idmp-menu-filter.erp-talk-lit{box-shadow:0 0 0 3px #1a73e8;transition:box-shadow .2s}#erp-talk-spk .off{display:none}#erp-talk-spk.mute .on{display:none}#erp-talk-spk.mute .off{display:inline}';
    D.head.appendChild(st);
    var pill = D.createElement('button'); pill.type = 'button'; pill.id = 'erp-talk-pill'; pill.title = 'Talk: say a menu name, then yes / no'; pill.setAttribute('aria-label', 'Talk');
    pill.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" /></svg>' +
      '<span class="wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><span id="erp-talk-txt">Talk</span>' +
      '<span id="erp-talk-spk" role="button" aria-label="Speaker"><svg class="on" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" /><path d="M16 9a5 5 0 0 1 0 6" /><path d="M19.364 18.364a9 9 0 0 0 0-12.728" /></svg>' +
      '<svg class="off" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z" /><path d="m16.5 14.5 5-5" /><path d="m16.5 9.5 5 5" /></svg></span>';   // Lucide message-circle / volume-2 / volume-x, lucide-static 1.88.0, verbatim
    box.insertBefore(pill, qbox);
    var bars = [].slice.call(pill.querySelectorAll('.wave i')), raf = 0, vc = null, loading = null, calm = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var spk = function () { try { return W.localStorage.getItem('bim_nl_speaker_v1') !== 'off'; } catch (e) { return true; } };
    var spkEl = $('erp-talk-spk'), paintSpk = function () { spkEl.classList.toggle('mute', !spk()); }; paintSpk();
    function leaves() { var seen = {}, out = []; [].slice.call(D.querySelectorAll('#idmp-tree .idmp-row.leaf')).forEach(function (r) { var t = (r.textContent || '').replace(/^[^\p{L}\p{N}]+/u, '').trim(); /* the row's text starts with its icon glyph ("▤Sales Order"): the spoken name is the words */ if (t && !seen[t.toLowerCase()]) { seen[t.toLowerCase()] = 1; out.push(t); } }); return out; }
    function howtoAsk(q) {
      if (!W.__idmpHowto || !W.__idmpHowto.ask) return { card: null, actions: [] };
      if (W.__idmpHowto.open) W.__idmpHowto.open(); qbox.value = q;   // the ONE help door shows the panel, as the ? pill does
      var c = W.__idmpHowto.ask(q), acts = [], card = $('idmp-howto-card');
      [].slice.call(card ? card.querySelectorAll('a[data-help-win],a[data-help-new],a[data-help-proc],a[data-help-menu]') : []).forEach(function (a) {
        var k = a.hasAttribute('data-help-new') ? 'new' : a.hasAttribute('data-help-win') ? 'win' : a.hasAttribute('data-help-proc') ? 'proc' : 'menu';
        var id = Number(a.getAttribute('data-help-' + k)), nm = k === 'new' ? (c && c.window ? c.window.name : '') : (a.textContent || '').trim(); if (!nm) return;
        acts.push({ p: (k === 'new' ? 'new ' : k === 'proc' ? 'run ' : 'open ') + nm, kind: k, id: id, name: nm, run: function () { a.click(); return true; } });
      });
      return { card: c, actions: acts };
    }
    var F = facade({ leaves: leaves, howtoAsk: howtoAsk, cardOf: function (q) { return W.__idmpHowto && W.__idmpHowto.ask ? W.__idmpHowto.ask(q) : null; }, log: function (s) { console.log(s); },
      showMenu: function () { D.body.classList.add('menu-open'); var t = $('idmp-tree'), mf = $('idmp-menu-filter');   // rule 5: visible on a wide screen too — the menu's own filter box is focused and lit for ~1.2 s (no layout change; no document scroll on a wide page)
        if (t && t.scrollIntoView && W.innerWidth <= 760) t.scrollIntoView({ block: 'nearest' });
        if (mf) { try { mf.focus({ preventScroll: true }); } catch (e) { mf.focus(); } mf.classList.add('erp-talk-lit'); setTimeout(function () { mf.classList.remove('erp-talk-lit'); }, 1200); }
        console.log('§ERP_TALK menu focus=' + (mf ? 'idmp-menu-filter' : 'none')); },
      clear: function () { qbox.value = ''; var c = $('idmp-howto-card'); if (c) c.innerHTML = ''; },
      close: function () { if (vc) vc.stop(); setTimeout(function () { try { W.close(); } catch (e) { /* refused */ } setTimeout(function () { if (!W.closed) W.location.replace('../nl/closed.html'); }, 400); }, 1200); } });
    W.__erpTalk = { facade: F, voice: function () { return vc; } };
    function listening() { var s = vc && vc.state ? vc.state() : null; return !!(s && s.phase === 'listening'); }
    function wave(t) { raf = 0; var on = listening(); pill.classList.toggle('listening', on); $('erp-talk-txt').textContent = on ? 'Listening' : 'Talk';
      if (!on) { bars.forEach(function (b) { b.style.transform = 'scaleY(.2)'; }); return; }
      var lv = vc.level ? vc.level() : null;
      bars.forEach(function (b, i) { var k = calm ? 0.55 : lv != null ? 0.15 + 0.85 * Math.min(1, lv) * (0.55 + 0.45 * Math.abs(Math.sin(t / 140 + i * 0.9))) : 0.25 + 0.55 * Math.abs(Math.sin(t / 220 + i * 0.8)); b.style.transform = 'scaleY(' + k.toFixed(3) + ')'; });
      raf = W.requestAnimationFrame(wave); }
    function kick() { if (listening()) { if (!raf) raf = W.requestAnimationFrame(wave); } else wave(0); }
    function load(src) { return new Promise(function (res, rej) { var s = D.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error(src + ' not loaded')); }; D.head.appendChild(s); }); }
    function ensure() {
      if (vc) return Promise.resolve(vc);
      return loading || (loading = (W.NLVoice ? Promise.resolve() : load('../nl/voice.js').then(function () { return load('../nl/voice_vosk.js'); })).then(function () {
        var V = W.NLVoice, VK = W.NLVoiceVosk, d = V.detect(W), useVosk = VK && VK.conf(W).modelUrl;
        var engine = useVosk ? VK.create({ window: W, spoken: V.spoken, log: function (s) { console.log(s); }, consent: function (x) { return Promise.resolve(W.confirm('Voice needs a one-time download of the English speech model (' + x.size + '). It is kept in this browser, so voice then works offline. Download now?')); } }) : null;
        vc = V.create({ core: F, engine: engine, preferNative: true, SR: d.SR, SRPhrase: d.SRPhrase, say: V.speakWith(W, { log: function (s) { console.log(s); } }), canSpeak: spk, walkWhen: spk,
          log: function (s) { console.log(s); }, ask: function (t) { return F.ask(t); }, onState: function () { kick(); } });
        W.__erpTalk.voiceReady = true; console.log('§ERP_TALK voice ready engine=' + (engine ? 'vosk' : 'webspeech')); return vc; }));
    }
    spkEl.addEventListener('click', function (e) { e.stopPropagation(); try { W.localStorage.setItem('bim_nl_speaker_v1', spk() ? 'off' : 'on'); } catch (x) { /* private mode */ } paintSpk(); if (vc && !spk()) vc.walk([]); });
    pill.addEventListener('click', function () { ensure().then(function (v) { var on = listening(); console.log('§ERP_TALK pill tap -> ' + (on ? 'stop' : 'start')); return Promise.resolve(on ? v.stop() : v.start()).then(kick, kick); }).catch(function (e) { console.log('§ERP_TALK voice_err ' + e.message); }); });
    // rule 4: a TYPED How To question is spoken while a voice session is on (the pill is Listening) and the speaker is on; with no session typing stays silent (extends NL_VOICE Part C rule 3)
    function typedSpeak(q) { var r = F.typed(q, { listening: !!vc && listening(), speaker: spk() }); if (r && r.spoken) vc.speak(r.text); }
    W.__erpTalk.typedSpeak = typedSpeak;
    qbox.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { var q = qbox.value; setTimeout(function () { typedSpeak(q); }, 0); } });
    console.log('§ERP_TALK ready leaves=' + leaves().length);
    return true;
  }
  var api = { facade: facade, mount: mount, sentenceOf: sentenceOf, KEYS: KEYS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) {
    root.HowtoTalk = api;
    if (root.document) { var tries = 0, t = setInterval(function () { if (mount(root) || ++tries > 120) clearInterval(t); }, 500); }   // the How To widget is built after login: mount when it exists (≤ 60 s), once
  }
})(typeof window !== 'undefined' ? window : null);
