// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — erp/howto_talk.js: ERP Talk = the CtxHelp "How To" box (prompts/NLP_GUIDED_CATEGORIES.md §G18 (4b)). Witness: erp/tests/witness_erp_talk.js (W-ERP-TALK). READ ITS LOG.
//   NO second answer engine and no layer between: the How To's own core answers (window.__idmpHowto.ask), its own card links run what they name (the page's handlers, the role's menu
//   gate), and the voice is nl/voice.js unchanged — this file is only the facade voice.js talks to + the Talk pill in the How To widget. The voice code is fetched on the first tap.
(function (root) {
  'use strict';
  var TC0 = null; function TCf() { return TC0 || (TC0 = (root && root.TalkCore) || (typeof require === 'function' ? require('../common/talk/talk_core.js') : null)); }   // §G18 (9)(b): read at call time (a boot tag loads it first; no load-order edge)   // §G18 (7) keywords, the same words as the NL tab
  function low(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
  // The card → ONE compact sentence for the main item only, from its own fields (no new fact) — §G18 (4b) follow-up rule 1 (owner 2026-12-05: "more compact sentencing"):
  //   an action "Close: <first description sentence>." · a window "Sales Order: a window." · a process / report "<name>: a process." · a leaf "<name>: a <kind>." c = __idmpHowto.ask's card.
  function firstSentence(t) { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); var m = /^[\s\S]*?[.!?](?=\s|$)/.exec(t); return (m ? m[0] : t).replace(/[.!?]+$/, ''); }
  // §G18 (9)(a) follow-up rule 3: the item whose name IS the question is the main item (a card can hold a window AND a report); q = the asked words, '?' dropped
  function mainOf(c, q) {
    var l = low(String(q == null ? '' : q).replace(/^\?+|\?+$/g, ''));
    if (l) { if (c.process && low(c.process.name) === l) return 'process'; if (c.leaf && low(c.leaf.name) === l) return 'leaf'; if (c.window && low(c.window.name) === l) return 'window'; }
    return null;
  }
  function sentenceOf(c, q) {
    if (!c) return 'No match in the help.';
    if (c.reserved) return '@ is reserved and does nothing yet.';
    if (c.doc) {   // rule 1: the page's own document result; follow-up 2 rule 3: a record found by its KEY (d.byKey) says the window's own name
      var d = c.doc, key = !!d.byKey;
      return d.usage ? 'Type a document number.' : d.none ? 'No document' + (d.keyTried ? ' or record' : '') + ' ' + d.number + '.' : (d.hits || []).length > 1 ? 'Several ' + (key ? 'records' : 'documents') + ' numbered ' + d.number + ': pick one on the screen.' : (key && d.name ? d.name : 'Document') + ' ' + d.number + (d.opened ? ': opened.' : '.'); }
    var m = mainOf(c, q);
    if (m === 'process') return c.process.name + ': a ' + (c.process.report ? 'report' : 'process') + '.';
    if (m === 'leaf') return c.leaf.name + ': a ' + String(c.leaf.kind || 'menu entry') + '.';
    if (m === 'window') return c.window.name + ': a window.';
    if (c.action && c.action.name) return c.action.name + (c.action.description ? ': ' + firstSentence(c.action.description) : '') + '.';
    if (c.window && c.window.name) return c.window.name + ': a window.';
    if (c.process && c.process.name) return c.process.name + ': a ' + (c.process.report ? 'report' : 'process') + '.';
    if (c.leaf && c.leaf.name) return c.leaf.name + ': a ' + String(c.leaf.kind || 'menu entry') + '.';
    return 'No match in the help.';
  }
  // ── §G18 (9)(a) the map's useful parts in the How To box — PURE (witness erp/tests/witness_erp_howto_map.js, W-ERP-HOWTO-MAP) ──
  // the how-to titles the role may see: a how-to whose windows / processes include one on the role's menu (the How To core's own gate, help_search.js "any of its windows / processes")
  function howtoTitles(rows, on) {
    var w = {}, p = {}, seen = {}, out = []; ((on && on.windows) || []).forEach(function (x) { w[x] = 1; }); ((on && on.processes) || []).forEach(function (x) { p[x] = 1; });
    (rows || []).forEach(function (r) { var ok = (r.windows || []).some(function (x) { return w[x]; }) || (r.processes || []).some(function (x) { return p[x]; }), t = String(r.name == null ? '' : r.name).trim(), k = t.toLowerCase(); if (ok && t && !seen[k]) { seen[k] = 1; out.push(t); } });
    return out;
  }
  // list 1: items [{t, menuId?, howto?}] → the ones still matching q, top 8, by the ONE narrowing rule (common/talk/talk_core.js)
  function listOf(q, items, TC) { var by = {}; (items || []).forEach(function (x) { var k = String(x.t).toLowerCase(); if (!(k in by)) by[k] = x; }); var r = TC.narrowTerms(q, Object.keys(by).map(function (k) { return by[k].t; }), 8); return r ? r.map(function (t) { return by[String(t).toLowerCase()]; }) : null; }
  // the bands by menu id, from the NL ERP tree (nl/nl_erp.js build): a window = its record count's hue on the tree's log scale; a process / report / form / other = an action (outlined)
  function bandsOf(built, TC) {
    var m = new Map(), max = built.bandMax;
    (function walk(ns) { (ns || []).forEach(function (n) { if (n._kids) return walk(n._kids); if (n.menuId == null) return;
      if (n.win) m.set(Number(n.menuId), { kind: 'window', n: n.n, hue: n.n == null ? null : TC.bandHue(n.n, max), sub: n.sub });
      else m.set(Number(n.menuId), { kind: 'action', act: true, n: null, hue: null, sub: n.sub }); }); })(built.root._kids);
    return m;
  }
  // the ONE menu row a card lights: its first window link → the first leaf opening that window; else its process → the first leaf running it; else its menu entry. links = [{kind, id}] in card order.
  function glowTarget(links, tree, q) {
    var lq = low(String(q == null ? '' : q).replace(/^\?+|\?+$/g, '')), first = lq ? (links || []).filter(function (l) { return l.kind !== 'new' && l.name != null && low(l.name) === lq; })[0] || null : null;   // rule 3: the asked item first
    if (!first) ['win', 'proc', 'menu'].some(function (k) { first = (links || []).filter(function (l) { return l.kind === k; })[0] || null; return !!first; });
    if (!first) return { menuId: null, for: 'none' };
    var hit = null; (function walk(ns) { (ns || []).forEach(function (n) { if (hit != null) return; if (n.isSummary || (n.children && n.children.length)) return walk(n.children);
      if (first.kind === 'win' ? (n.action === 'W' && Number(n.windowId) === first.id) : first.kind === 'proc' ? ((n.action === 'P' || n.action === 'R') && Number(n.processId) === first.id) : Number(n.id) === first.id) hit = Number(n.id); }); })(tree);
    return { menuId: hit, for: (first.kind === 'win' ? 'window' : first.kind === 'proc' ? 'process' : 'leaf') + ':' + first.id };
  }
  // rule 1: the answer the page itself gave to q (its last), READ, never asked again — H = window.__idmpHowto
  function lastAnswer(H, q) { var L = H && H.last; return L && L.q === String(q) ? L.r : null; }
  function chipLabel(a) { var p = String(a.p); return p.charAt(0).toUpperCase() + p.slice(1); }
  // o: { leaves() → [names], titles() → [how-to titles], howtoAsk(q) → { card, actions:[{p, kind, id, name, run()}] }, showMenu(), clear(), close(), log(s), mut }
  function facade(o) {
    var TC = TCf(), KEYS = TC.KEYS, log = o.log || function () {}, last = null, done = {}, now = o.now || function () { return Date.now(); }, CLOSER = TC.closer({ now: function () { return now(); }, mut: o.mut });
    var S = { base: true };
    function phrases() { return last && last.actions ? last.actions.map(function (a) { return a.p; }) : []; }
    function flat() { var seen = {}, out = []; (o.leaves() || []).concat(o.titles ? o.titles() || [] : [], phrases(), KEYS).forEach(function (t) { var k = low(t); if (k && !seen[k]) { seen[k] = 1; out.push(t); } }); return out; }
    async function ask(q) {
      q = String(q == null ? '' : q).trim(); if (!q) return null; var nt = o.mut === 'noNumber' ? null : TC.numberTerm(q); if (nt) { log('§ERP_TALK number ' + JSON.stringify(q) + ' -> ' + nt); q = nt; }   // follow-up 2 rule 2: "number nine nine …" is asked as #99…, the call a typed # makes
      var l = low(q), kw = TC.keywordOf(q), cs = CLOSER.step(kw === 'close');   // §G18 (9)(b): talk_core.js keywords + twice-close
      if (cs === 'disarmed') log('§ERP_TALK close disarmed');
      if (cs === 'armed') { log('§ERP_TALK close armed'); return TC.closeArmedTurn(q); }   // "Close everything?" answered by the voice's yes/no gate (wording review row 7)
      if (cs === 'go') { log('§ERP_TALK close go'); if (o.close) o.close(); return { kind: 'close', q: q, text: TC.CLOSE_GO_TEXT }; }
      if (kw === 'menu') { if (o.showMenu) o.showMenu(); log('§ERP_TALK menu'); return { kind: 'info', q: q, text: 'Here is the menu.' }; }
      if (kw === 'reset') { last = null; done = {}; if (o.clear) o.clear(); log('§ERP_TALK reset'); return { kind: 'reset', q: q }; }
      if (kw === 'what') { var now0 = choicesNow(), ch = now0.length ? now0 : flat().filter(function (t) { return KEYS.indexOf(t) < 0; });   /* rule 4: the choices of NOW; the menu names only when there are none */ return { kind: 'info', q: q, choices: ch, text: 'You can say a menu name.' }; }
      var a = last && last.actions ? last.actions.find(function (x) { return low(x.p) === l; }) : null;
      if (a) { done[l] = 1; log('§ERP_TALK act ' + a.kind + ' ' + a.id);   // rule 3: an action that ran is not offered again (until a new card replaces it)
         var ok = a.run ? a.run() : false; return { kind: 'action', q: q, act: a, text: (a.kind === 'new' ? 'New ' + a.name : a.kind === 'proc' ? 'Running ' + a.name : 'Opening ' + a.name) + '.', ok: ok !== false }; }
      var r = o.howtoAsk(q) || { card: null, actions: [] }; last = r; done = {}; var c = r.card;
      var what = !c ? 'none' : c.doc ? (c.doc.none || c.doc.usage ? 'none' : 'doc') : c.reserved ? 'none' : c.action ? 'action' : c.window ? 'window' : c.process ? 'process' : c.leaf ? 'leaf' : 'none';
      log('§ERP_TALK ask ' + JSON.stringify(q) + ' -> ' + what + ' actions=' + (r.actions || []).length);
      return { kind: what === 'none' ? 'refusal' : 'answer', q: q, card: c, text: sentenceOf(c, q), alts: (c && c.dym) || [] };
    }
    function sayOf(t) {
      if (!t) return null; var TC = TCf();
      if (t.kind === 'reset') return 'Starting over.';
      if (t.choices) return t.choices.length ? TC.choicesLine(t.choices) : t.text;   // §G18 (9)(b) the line lives in talk_core.js; an empty list says the turn's text
      return t.text || null;
    }
    function choicesNow(n) { var c = last && last.card, d = (c && c.dym) || []; return phrases().concat(d).filter(function (t) { return o.mut === 'reoffer' || !done[low(t)]; }).slice(0, n || 12); }
    // rule 4: the reply to a TYPED How To question. sess = { listening, speaker } (the page's voice session); o.cardOf(q) reads the card the page's own handler just answered (a typed keyword never RUNS).
    function typed(q, sess) {
      q = String(q == null ? '' : q).trim(); if (!q) return null; sess = sess || {};
      var why = o.mut === 'typedSilent' || !sess.listening ? 'no-session' : !sess.speaker ? 'speaker-off' : 'listening';
      log('§ERP_TALK typed spoken=' + (why === 'listening' ? 'yes' : 'no') + ' reason=' + why); if (why !== 'listening') return { spoken: false, reason: why };
      return { spoken: true, reason: why, text: sentenceOf(o.cardOf ? o.cardOf(q) : null, q) };
    }
    // a card the person TYPED (or tapped) becomes the walk's card too, when its actions differ from the current ones (§G18 (9)(a) rule 5)
    function adopt(actions) { var a = (actions || []).map(function (x) { return low(x.p); }).join('|'), b = phrases().map(low).join('|'); if (a === b) return false; last = { card: null, actions: actions || [] }; done = {}; return true; }
    function grammarExtra() { return o.mut === 'digitsInList' ? [] : TC.NUMBER_GRAMMAR.slice(); }
    function cancelOf(t) { if (TC.closeCancel(CLOSER, t)) log('§ERP_TALK close cancelled (not a yes)'); return null; }   // anything but yes to "Close everything?" disarms: no single word ever closes
    return { S: S, cancelOf: cancelOf, flat: o.mut === 'digitsInList' ? function () { return flat().concat(TC.NUMBER_GRAMMAR); } : flat, grammarExtra: grammarExtra, openTerm: o.mut === 'noOpen' ? null : function (heard) { return TC.numberTerm(heard); }, ask: ask, adopt: adopt, sayOf: sayOf, typed: typed, choicesNow: choicesNow, consequenceOf: function () { return 'safe'; }, sentenceOf: sentenceOf, KEYS: KEYS, last: function () { return last; } };
  }

  // ── the page part: the Talk pill in the How To widget (browser only) ──
  function mount(W) {
    var D = W.document, $ = function (id) { return D.getElementById(id); };
    var box = $('idmp-howto'), qbox = $('idmp-howto-q'); if (!box || !qbox || $('erp-talk-pill') || !D.querySelector('#idmp-tree .idmp-row.leaf')) return false;   // after login: the menu's leaves are the list
    var st = D.createElement('style'); st.textContent =
      '#erp-talk-pill{display:inline-flex;align-items:center;gap:6px;margin:0 0 6px;padding:3px 10px;border:1px solid var(--idmp-border,#c9d1d9);border-radius:999px;background:transparent;color:inherit;font:12px inherit;cursor:pointer}' +
      '#erp-talk-pill svg{width:14px;height:14px}#erp-talk-pill .wave{display:inline-flex;align-items:center;gap:2px;height:16px}' +
      '#erp-talk-pill .wave i{display:block;width:3px;height:16px;border-radius:2px;background:#8a949e;transform:scaleY(.2);will-change:transform}' +
      '#erp-talk-pill.paused{opacity:.65;border-style:dashed}#erp-talk-pill.listening{border-color:#1a73e8}#erp-talk-pill.listening .wave i{background:#1a73e8}#erp-talk-spk{background:none;border:0;padding:0 0 0 4px;color:inherit;cursor:pointer;display:inline-flex}' +
      '#erp-talk-line{margin:0 0 6px;font-size:12px;color:#5f6b76;min-height:0}#erp-talk-line:empty{display:none}#erp-talk-line.warn{color:#b26a00}' +
      '#erp-talk-list{margin:0 0 6px;border:1px solid var(--idmp-border,#c9d1d9);border-radius:4px;max-height:230px;overflow:auto}#erp-talk-list:empty{display:none}' +
      '#erp-talk-list .r{display:flex;align-items:center;gap:6px;padding:3px 6px;font-size:12px;cursor:pointer}#erp-talk-list .r.sel,#erp-talk-list .r:hover{background:var(--idmp-hover,rgba(10,10,30,.06))}' +
      '.erp-band{flex:0 0 auto;width:10px;height:10px;border-radius:3px;background:#c9d1d9;box-sizing:border-box}.erp-band.act{background:none;border:2px solid currentColor}.erp-band.none{background:none;border:1px dashed #8a949e}' +
      '#erp-talk-chips{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}#erp-talk-chips:empty{display:none}#erp-talk-chips button{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border:1px solid var(--idmp-border,#c9d1d9);border-radius:999px;background:transparent;color:inherit;font-size:12px;cursor:pointer}' +
      '#idmp-tree .idmp-row.erp-talk-glow{box-shadow:inset 0 0 0 2px #1a73e8;background:rgba(26,115,232,.12);transition:background .3s}' +
      '#idmp-menu-filter.erp-talk-lit{box-shadow:0 0 0 3px #1a73e8;transition:box-shadow .2s}#erp-talk-spk .off{display:none}#erp-talk-spk.mute .on{display:none}#erp-talk-spk.mute .off{display:inline}';
    D.head.appendChild(st);
    var pill = D.createElement('button'); pill.type = 'button'; pill.id = 'erp-talk-pill'; pill.title = 'Talk: say a menu name, then yes / no'; pill.setAttribute('aria-label', 'Talk');
    pill.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" /></svg>' +
      '<span class="wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><span id="erp-talk-txt">Talk</span>' +
      '<span id="erp-talk-spk" role="button" aria-label="Speaker"><svg class="on" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" /><path d="M16 9a5 5 0 0 1 0 6" /><path d="M19.364 18.364a9 9 0 0 0 0-12.728" /></svg>' +
      '<svg class="off" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z" /><path d="m16.5 14.5 5-5" /><path d="m16.5 9.5 5 5" /></svg></span>';   // Lucide message-circle / volume-2 / volume-x, lucide-static 1.88.0, verbatim
    box.insertBefore(pill, qbox);
    var lineEl = D.createElement('div'); lineEl.id = 'erp-talk-line'; lineEl.setAttribute('role', 'status'); lineEl.setAttribute('aria-live', 'polite'); pill.insertAdjacentElement('afterend', lineEl);   // NL_VOICE Part D D3 / D8: the line the voice speaks is shown here, word for word
    // ── §G18 (9)(a): list 1 under the box, the bands, the glow in the role's own menu tree, the card's actions as chips ──
    var TC = W.TalkCore || null, bands = null, listEl = D.createElement('div'), chipsEl = D.createElement('div'), sel = -1, shown = [];
    listEl.id = 'erp-talk-list'; listEl.setAttribute('role', 'listbox'); listEl.setAttribute('aria-label', 'Matching menu entries and how-tos'); qbox.insertAdjacentElement('afterend', listEl);
    chipsEl.id = 'erp-talk-chips'; var cardEl = $('idmp-howto-card'); if (cardEl) cardEl.insertAdjacentElement('afterend', chipsEl);
    function leafRows() { var seen = {}, out = []; [].slice.call(D.querySelectorAll('#idmp-tree .idmp-row.leaf')).forEach(function (r) { var t = (r.textContent || '').replace(/^[^\p{L}\p{N}]+/u, '').trim(), k = t.toLowerCase(); if (t && !seen[k]) { seen[k] = 1; out.push({ t: t, menuId: Number(r.dataset.menuId) }); } }); return out; }
    function titles() { var H = W.__idmpHowto, ix = H && H.index ? H.index() : null, mn = W.__idmpFieldHelp && W.__idmpFieldHelp.menu ? W.__idmpFieldHelp.menu() : null; return ix && mn ? howtoTitles(ix.howtoRows, mn) : []; }
    function bandEl(b) {   // the map's band: colour = how much it covers, the exact count in title + aria-label (colour is never the only signal)
      var e = D.createElement('span'), x = b && b.menuId != null && bands ? bands.get(b.menuId) : null;
      if (b && b.howto) { e.className = 'erp-band none'; e.title = 'how-to'; }
      else if (!x) { e.className = 'erp-band none'; e.title = bands ? 'menu entry' : 'counting…'; }
      else if (x.act) { e.className = 'erp-band act'; e.title = 'action: ' + (x.sub || 'runs'); }
      else if (x.hue == null) { e.className = 'erp-band none'; e.title = x.sub || 'no data here'; }
      else { e.className = 'erp-band'; e.style.background = 'hsl(' + x.hue + ' ' + (x.n > 0 ? '70%' : '78%') + ' 52%)'; e.title = x.sub; }
      e.setAttribute('aria-label', e.title); return e;
    }
    function paintList(q) {
      if (!TC) return; shown = listOf(q, leafRows().concat(titles().map(function (t) { return { t: t, howto: true }; })), TC) || []; sel = -1; listEl.innerHTML = '';
      shown.forEach(function (x, i) { var r = D.createElement('div'); r.className = 'r'; r.setAttribute('role', 'option'); r.appendChild(bandEl(x)); r.appendChild(D.createTextNode(x.t));
        r.addEventListener('mousedown', function (ev) { ev.preventDefault(); pick(i); }); listEl.appendChild(r); });
      if (q && String(q).trim()) console.log('§ERP_TALK list q=' + JSON.stringify(String(q)) + ' n=' + shown.length);
    }
    function closeList() { listEl.innerHTML = ''; shown = []; sel = -1; }
    function pick(i) { var x = shown[i]; if (!x) return; qbox.value = x.t; closeList(); console.log('§ERP_TALK list pick ' + JSON.stringify(x.t)); if (W.__idmpHowto && W.__idmpHowto.ask) W.__idmpHowto.ask(x.t); typedSpeak(x.t); }
    function mark() { [].slice.call(listEl.children).forEach(function (r, i) { r.classList.toggle('sel', i === sel); if (i === sel && r.scrollIntoView) { var lr = r.getBoundingClientRect(), br = listEl.getBoundingClientRect(); if (lr.bottom > br.bottom) listEl.scrollTop += lr.bottom - br.bottom; else if (lr.top < br.top) listEl.scrollTop -= br.top - lr.top; } }); }
    qbox.addEventListener('input', function () { paintList(qbox.value); });
    box.addEventListener('keydown', function (ev) {   // capture: runs BEFORE the page's own Enter handler on the box, so Enter on a picked row asks THAT term through it
      if (ev.target !== qbox) return;
      if (ev.key === 'ArrowDown' && shown.length) { ev.preventDefault(); sel = Math.min(shown.length - 1, sel + 1); mark(); }
      else if (ev.key === 'ArrowUp' && shown.length) { ev.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
      else if (ev.key === 'Escape') closeList();
      else if (ev.key === 'Enter') { if (sel >= 0 && shown[sel]) { qbox.value = shown[sel].t; console.log('§ERP_TALK list pick ' + JSON.stringify(shown[sel].t)); } closeList(); }
    }, true);
    function treeScroller(el) { for (var p = el.parentElement; p && p !== D.body; p = p.parentElement) { var cs = W.getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight) return p; } return null; }
    function glow(links, q) {
      var H = W.__idmpHowto, mn = H && H.menu ? H.menu() : null, g = glowTarget(links, mn ? mn.tree : [], q), row = g.menuId != null ? D.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + g.menuId + '"]') : null;
      console.log('§ERP_TALK glow menu=' + (row ? g.menuId : 'none') + ' for=' + g.for);
      if (!row) return;
      for (var n = row.parentElement && row.parentElement.parentElement; n && n.id !== 'idmp-tree'; n = n.parentElement) if (n.classList && n.classList.contains('idmp-node') && !n.classList.contains('open')) { n.classList.add('open'); var tw = n.querySelector(':scope > .idmp-row .tw'); if (tw) tw.textContent = '▾'; }   // what the person's clicks on the folders would do
      if (W.innerWidth <= 760) D.body.classList.add('menu-open');
      var sc = treeScroller(row); if (sc) {   // the TREE's own scroll box, never the document (§G18 (4b) follow-up rule 6); offsets in CSS px on both sides, so a zoomed page scrolls right (rule 2)
        var absTop = function (e) { var t = 0; for (; e; e = e.offsetParent) t += e.offsetTop; return t; }, top = absTop(row) - absTop(sc) - sc.clientTop;
        if (top < sc.scrollTop || top + row.offsetHeight > sc.scrollTop + sc.clientHeight) sc.scrollTop = Math.max(0, top - (sc.clientHeight - row.offsetHeight) / 2);
        console.log('§ERP_TALK glow scroll top=' + Math.round(top) + ' box=' + sc.clientHeight + ' scrollTop=' + Math.round(sc.scrollTop)); }
      row.classList.add('erp-talk-glow'); setTimeout(function () { row.classList.remove('erp-talk-glow'); }, 1600);
    }
    function paintChips(acts) {
      chipsEl.innerHTML = '';
      acts.forEach(function (a) {
        var b = D.createElement('button'), mid = null; b.type = 'button';
        if (a.kind === 'win' || a.kind === 'new') { var H = W.__idmpHowto, mn = H && H.menu ? H.menu() : null; mid = glowTarget([{ kind: 'win', id: a.id }], mn ? mn.tree : []).menuId; }
        b.appendChild(a.kind === 'win' || a.kind === 'new' ? bandEl({ menuId: mid }) : (function () { var e = D.createElement('span'); e.className = 'erp-band act'; e.title = 'action'; e.setAttribute('aria-label', 'action'); return e; })());
        b.appendChild(D.createTextNode(chipLabel(a)));
        b.addEventListener('click', function () { console.log('§ERP_TALK chip ' + JSON.stringify(a.p)); F.ask(a.p); });   // the facade's ask = the link's own click (and the walk then drops it, (4b) follow-up rule 3)
        chipsEl.appendChild(b);
      });
      console.log('§ERP_TALK chips n=' + acts.length);
    }
    var cardTick = 0;
    function onCard() { cardTick = 0; var acts = cardActions(null); F.adopt(acts); paintChips(acts); glow(cardLinks().map(function (a) { var k = a.hasAttribute('data-help-doc') ? 'doc' : a.hasAttribute('data-help-new') ? 'new' : a.hasAttribute('data-help-win') ? 'win' : a.hasAttribute('data-help-proc') ? 'proc' : 'menu'; return { kind: k, id: Number(a.getAttribute('data-help-' + k)), name: (a.textContent || '').trim() }; }), qbox.value); }
    if (cardEl && W.MutationObserver) new W.MutationObserver(function () { if (!cardTick) cardTick = W.setTimeout(onCard, 0); }).observe(cardEl, { childList: true, subtree: true });
    function loadBands() {   // once per login, lazily: the NL ERP tree's own builder (nl/nl_erp.js) over the page's own db, the SAME counts the NL map shows (§G18 (9)(a) rule 3)
      var H = W.__idmpHowto, mn = H && H.menu ? H.menu() : null; if (!mn || !H.exec || !W.NLErp || !TC) { console.log('§ERP_TALK bands skipped reason=' + (!mn ? 'no-menu' : !H.exec ? 'no-exec' : 'no-module')); return; }
        var t0 = Date.now(), E = W.NLErp, dict = E.readDict(function (sql) { return H.exec(sql); }), counts = {}, nb = 0, nc = 0;
        E.countBatches(E.countTables(dict), mn.clientId).forEach(function (sql) { nb++; var r = H.exec(sql); (r && r[0] ? r[0].values : []).forEach(function (x) { counts[String(x[0]).toLowerCase()] = Number(x[1]); nc++; }); });
        var built = E.build({ menu: mn, dict: dict, counts: counts }); bands = bandsOf(built, TC);
        var nw = 0, na = 0; bands.forEach(function (b) { if (b.act) na++; else nw++; });
        console.log('§ERP_TALK bands windows=' + nw + ' actions=' + na + ' counted=' + nc + ' batches=' + nb + ' max=' + built.bandMax + ' ms=' + (Date.now() - t0));
        if (shown.length) paintList(qbox.value);
    }
    (TC && W.NLErp ? Promise.resolve() : (TC ? Promise.resolve() : load('../common/talk/talk_core.js')).then(function () { TC = W.TalkCore; return W.NLErp ? null : load('../nl/nl_erp.js'); }))
      .then(function () { TC = W.TalkCore; try { loadBands(); } catch (e) { console.log('§ERP_TALK bands_err ' + e.message); } }, function (e) { console.log('§ERP_TALK bands_err ' + e.message); });
    var bars = [].slice.call(pill.querySelectorAll('.wave i')), raf = 0, vc = null, loading = null, calm = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var spk = function () { try { return W.localStorage.getItem('bim_nl_speaker_v1') !== 'off'; } catch (e) { return true; } };
    var spkEl = $('erp-talk-spk'), paintSpk = function () { spkEl.classList.toggle('mute', !spk()); }; paintSpk();
    function leaves() { var seen = {}, out = []; [].slice.call(D.querySelectorAll('#idmp-tree .idmp-row.leaf')).forEach(function (r) { var t = (r.textContent || '').replace(/^[^\p{L}\p{N}]+/u, '').trim(); /* the row's text starts with its icon glyph ("▤Sales Order"): the spoken name is the words */ if (t && !seen[t.toLowerCase()]) { seen[t.toLowerCase()] = 1; out.push(t); } }); return out; }
    function howtoAsk(q) {
      if (!W.__idmpHowto || !W.__idmpHowto.ask) return { card: null, actions: [] };
      if (W.__idmpHowto.open) W.__idmpHowto.open(); qbox.value = q;   // the ONE help door shows the panel, as the ? pill does
      var c = W.__idmpHowto.ask(q);
      return { card: c, actions: cardActions(c && c.window ? c.window.name : null) };
    }
    function cardLinks() { var card = $('idmp-howto-card'); return [].slice.call(card ? card.querySelectorAll('a[data-help-win],a[data-help-new],a[data-help-proc],a[data-help-menu],a[data-help-doc]') : []); }   // follow-up 2: a LIST of records found by number (data-help-doc="win|pk") is walkable: "open <window name>" 
    function cardActions(winName) {   // the card's own links, in order → the walk's phrases (one list for the chips, the voice and list 2)
      var acts = [], ls = cardLinks();
      ls.forEach(function (a) {
        var k = a.hasAttribute('data-help-doc') ? 'doc' : a.hasAttribute('data-help-new') ? 'new' : a.hasAttribute('data-help-win') ? 'win' : a.hasAttribute('data-help-proc') ? 'proc' : 'menu', id = k === 'doc' ? a.getAttribute('data-help-doc') : Number(a.getAttribute('data-help-' + k));
        var wl = k === 'new' ? ls.filter(function (x) { return Number(x.getAttribute('data-help-win')) === id; })[0] : null;
        var nm = k === 'new' ? (winName || (wl ? (wl.textContent || '').trim() : '')) : (a.textContent || '').trim(); if (!nm) return;
        var p = (k === 'new' ? 'new ' : k === 'proc' ? 'run ' : 'open ') + nm; if (acts.some(function (x) { return low(x.p) === low(p); })) return;   // a card naming one target twice (a how-to's links) → one phrase, one chip
        acts.push({ p: p, kind: k, id: id, name: nm, run: function () { var live = $('idmp-howto-card') && $('idmp-howto-card').querySelector('a[data-help-' + k + '="' + id + '"]'); (live || a).click(); console.log('§ERP_TALK run ' + k + ' ' + id + ' live=' + !!live); return true; } });   // the link LIVE now (a re-shown card replaced the elements)
      });
      return acts;
    }
    var F = facade({ leaves: leaves, titles: function () { return titles(); }, howtoAsk: howtoAsk, cardOf: function (q) { return lastAnswer(W.__idmpHowto, q); }   /* rule 1: READ the page's last answer, never ask again */, log: function (s) { console.log(s); },
      showMenu: function () { D.body.classList.add('menu-open'); var t = $('idmp-tree'), mf = $('idmp-menu-filter');   // rule 5: visible on a wide screen too — the menu's own filter box is focused and lit for ~1.2 s (no layout change; no document scroll on a wide page)
        if (t && t.scrollIntoView && W.innerWidth <= 760) t.scrollIntoView({ block: 'nearest' });
        if (mf) { try { mf.focus({ preventScroll: true }); } catch (e) { mf.focus(); } mf.classList.add('erp-talk-lit'); setTimeout(function () { mf.classList.remove('erp-talk-lit'); }, 1200); }
        console.log('§ERP_TALK menu focus=' + (mf ? 'idmp-menu-filter' : 'none')); },
      clear: function () { qbox.value = ''; var c = $('idmp-howto-card'); if (c) c.innerHTML = ''; },
      close: function () { if (vc) vc.stop('closing'); setTimeout(function () { try { W.close(); } catch (e) { /* refused */ } setTimeout(function () { if (!W.closed) W.location.replace('../nl/closed.html'); }, 400); }, 2200); } });   // 'closing': its own line ("Closing everything."), no "Tap Talk" hint (NL_VOICE D8); 2.2 s so it is heard
    W.__erpTalk = { facade: F, voice: function () { return vc; } };
    function listening() { var s = vc && vc.state ? vc.state() : null; return !!(s && s.phase === 'listening'); }
    function pausedNow() { var s = vc && vc.state ? vc.state() : null; return !!(s && s.phase === 'paused'); }   // nl/voice.js §TALK_LISTENER: another window is the listener
    function wave(t) { raf = 0; var on = listening(); pill.classList.toggle('listening', on); $('erp-talk-txt').textContent = on ? 'Listening' : pausedNow() ? 'Paused' : 'Talk'; pill.classList.toggle('paused', pausedNow()); pill.title = pausedNow() ? 'Paused: another window is listening. Touch this window to talk.' : pill.title;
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
        var sp = V.speakWith(W, { log: function (s) { console.log(s); } });   // NL_VOICE Part D D4 (volume + speed per device) + D7 (sp.cancel cuts the speech)
        vc = V.create({ core: F, engine: engine, preferNative: true, SR: d.SR, SRPhrase: d.SRPhrase, say: sp, cancelSpeech: sp.cancel, canSpeak: spk, walkWhen: spk,
          log: function (s) { console.log(s); }, ask: function (t) { return F.ask(t); }, unfold: function (t) { paintList(t); }, onState: function (e) { if (e && e.kind === 'line') { lineEl.textContent = e.text; lineEl.className = /^(miss|mic|silence)/.test(e.id) ? 'warn' : ''; console.log('§ERP_TALK line ' + JSON.stringify(e.text)); } kick(); } });
        attachHold(); W.__erpTalk.voiceReady = true; console.log('§ERP_TALK voice ready engine=' + (engine ? 'vosk' : 'webspeech')); return vc; }));
    }
    function attachHold() { if (!pill.__hold && W.NLVoice && W.NLVoice.holdToTalk) pill.__hold = W.NLVoice.holdToTalk(pill, { get: function () { return vc; }, ensure: ensure }); }   // NL_VOICE Part D D7: press cuts the speech, hold listens, release sends
    spkEl.addEventListener('click', function (e) { e.stopPropagation(); try { W.localStorage.setItem('bim_nl_speaker_v1', spk() ? 'off' : 'on'); } catch (x) { /* private mode */ } paintSpk(); if (vc && !spk()) vc.walk([]); });
    pill.addEventListener('click', function () { if (vc && vc.state && vc.state().justResumed) return; ensure().then(function (v) { var on = listening(); console.log('§ERP_TALK pill tap -> ' + (on ? 'stop' : 'start')); return Promise.resolve(on ? v.stop() : v.start()).then(kick, kick); }).catch(function (e) { console.log('§ERP_TALK voice_err ' + e.message); }); });
    // rule 4: a TYPED How To question is spoken while a voice session is on (the pill is Listening) and the speaker is on; with no session typing stays silent (extends NL_VOICE Part C rule 3)
    function typedSpeak(q) { var r = F.typed(q, { listening: !!vc && listening(), speaker: spk() }); if (r && r.spoken) vc.speak(r.text); }
    W.__erpTalk.typedSpeak = typedSpeak;
    qbox.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { var q = qbox.value; setTimeout(function () { typedSpeak(q); }, 0); } });
    console.log('§ERP_TALK ready leaves=' + leaves().length);
    return true;
  }
  var api = { facade: facade, mount: mount, sentenceOf: sentenceOf, get KEYS() { return TCf().KEYS; }, howtoTitles: howtoTitles, listOf: listOf, bandsOf: bandsOf, glowTarget: glowTarget, chipLabel: chipLabel, lastAnswer: lastAnswer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) {
    root.HowtoTalk = api;
    if (root.document) { var tries = 0, t = setInterval(function () { if (mount(root) || ++tries > 120) clearInterval(t); }, 500); }   // the How To widget is built after login: mount when it exists (≤ 60 s), once
  }
})(typeof window !== 'undefined' ? window : null);
