// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — viewer/find_talk.js: BIM Find ▸ Ask takes Talk (prompts/NLP_GUIDED_CATEGORIES.md §G18 (9)(c) BUILD SPEC). Witnesses: viewer/tests/witness_find_talk.js (W-FIND-TALK),
//   viewer/tests/witness_audio_mode.js (W-AUDIO-MODE), probe viewer/tests/probe_find_talk.js — READ THEIR LOGS. Same pattern as erp/howto_talk.js: NO second answer engine — Find's own askRun answers,
//   nl/voice.js is the ONE voice adapter (fetched on the first pill tap), the sentence / keyword / band rules are common/talk/talk_core.js. This file is the facade voice.js talks to + the pill,
//   the bands on Find's rows and the three sizes (open → pill → pure audio). Loaded in Find's lazy bundle (0 boot bytes). A live mic is never invisible.
(function (root) {
  'use strict';
  var TC0 = null; function TCf() { return TC0 || (TC0 = (root && root.TalkCore) || (typeof require === 'function' ? require('../common/talk/talk_core.js') : null)); }
  function low(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
  var OFFER_TERM = 'here offer';   // Item 4b: the pending term of a WHAT'S HERE offer (the app asks, yes / no / stop answers); never a list-2 term
  var WALK_TERM = 'leave walk mode';   // the pending term of the app's own yes/no (viewer/walk.js A.leaveWalkMode); not a list-2 term
  var SIZE_KEY = 'bim_find_talk_size_v1', SIZES = ['open', 'pill', 'audio'];
  // the size is remembered per device; anything else stored reads as open
  function readSize(store) { var v = null; try { v = store && store.getItem(SIZE_KEY); } catch (e) { v = null; } return SIZES.indexOf(v) >= 0 ? v : 'open'; }
  function writeSize(store, v) { try { if (store && SIZES.indexOf(v) >= 0) store.setItem(SIZE_KEY, v); } catch (e) { /* private mode */ } }
  // §TALK_DEFAULT (prompts/NLP_GUIDED_CATEGORIES.md "Talk default ON on a phone + Please wait", owner 2026-12-07: "default ON until user touches it's icon to toggle Off"): the choice of THIS device, same store + idiom as the size.
  //   ON_KEY holds 'on' | 'off' (written on every tap of the Talk icon, read only on a phone); BLOCK_KEY holds the reason the last AUTOMATIC start failed (a refused download / a blocked mic is the person's answer: no asking again every load).
  //   viewer/main.js reads ON_KEY too (the one boot-resident line: should Find's lazy bundle load at idle on a phone) — keep the two strings equal (W-TALK-DEFAULT judges it).
  var ON_KEY = 'bim_find_talk_on_v1', BLOCK_KEY = 'bim_find_talk_autoblock_v1';
  function readOn(store) { var v = null; try { v = store && store.getItem(ON_KEY); } catch (e) { v = null; } return v === 'on' || v === 'off' ? v : null; }
  function writeOn(store, on) { try { if (store) { store.setItem(ON_KEY, on ? 'on' : 'off'); if (on) store.removeItem(BLOCK_KEY); } } catch (e) { /* private mode */ } }
  function writeBlock(store, why) { try { if (store) store.setItem(BLOCK_KEY, String(why || 'failed')); } catch (e) { /* private mode */ } }
  // THE default: a PHONE (window._caps.phone, viewer/config.js — the one capability probe) starts Talk by itself unless this device's choice is OFF or the last automatic start was refused; a desktop never does.
  function autoPlan(caps, store) {
    var phone = !!(caps && caps.phone), stored = readOn(store), blocked = null; try { blocked = store && store.getItem(BLOCK_KEY); } catch (e) { blocked = null; }
    if (!phone) return { auto: false, why: 'desktop', phone: false, stored: stored };
    if (stored === 'off') return { auto: false, why: 'remembered-off', phone: true, stored: stored };
    if (blocked) return { auto: false, why: 'autoblock:' + blocked, phone: true, stored: stored };
    return { auto: true, why: 'phone-default', phone: true, stored: stored };
  }
  // THE visibility rule — what is on screen for a size (§G18 (9)(c) "the three sizes"). The DOM follows this; W-AUDIO-MODE judges it over the whole table.
  //   panel: the Find panel is shown only in `open` · pill: the Talk pill is visible in `pill`, or in `open` while the panel is shown AND Ask mode is on ·
  //   dot: the minimal listening indicator — shown iff the microphone is on and no pill is visible (a live mic is never invisible).
  //   paused (owner 2026-12-07, only the touched window listens): this window's recogniser is released because ANOTHER window was touched — it is shown (the dot when no pill), never invisible: a silent window says why.
  function visible(size, listening, panelShown, askActive, paused) {
    var panel = size === 'open' && !!panelShown, pill = size === 'pill' || (size === 'open' && !!panelShown && !!askActive), dot = (!!listening || !!paused) && !pill;
    return { panel: panel, pill: pill, dot: dot };
  }
  // the walk (the voice offering the choices one by one) runs whenever the speaker is on, in every size (the ERP's rule; the speaker toggle is the user's control)
  function walkWhen(size, speaker) { return !!speaker; }
  // the map's band for a row: n elements of the building's N (the NL map's log scale) — null n = no band (a cost is priced lazily; an unanswerable question has none)
  function bandOf(TC, n, N) {
    if (n == null) return { hue: null, n: null, N: N, label: 'no count' };
    var hue = TC.bandHue(n, N);
    return { hue: hue, n: n, N: N, label: fmt(n) + ' element' + (n === 1 ? '' : 's') + ' of ' + fmt(N) };
  }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  function totalOf(ctx) { var c = (ctx && ctx.classCounts) || {}; return Object.keys(c).reduce(function (a, k) { return a + c[k]; }, 0); }
  // the swatch HTML for a row: a band (colour = share, exact count in title + aria-label) · an action (outlined) · none (dashed)
  function swatch(kind, b) {
    var t = kind === 'act' ? 'action: runs an engine' : b && b.hue != null ? b.label : kind === 'dq' ? 'no count (priced lazily or not countable)' : 'no count';
    var cls = 'ft-band' + (kind === 'act' ? ' act' : b && b.hue != null ? '' : ' none'), st = kind !== 'act' && b && b.hue != null ? ' style="background:hsl(' + b.hue + ' ' + (b.n > 0 ? '70%' : '78%') + ' 52%)"' : '';
    return '<span class="' + cls + '"' + st + ' title="' + t + '" aria-label="' + t + '"></span>';
  }

  // how many elements a question's OWN decoded answer covers — the NL map's rule (talk_core.elementsOf); null = not counted (a cost is priced lazily, a derived volume reads geometry, a refusal has none).
  //   A list counts through its count SQL (no guid fetch), as Find's own preview does.
  function countOfTerm(BD, TC, exec, ctx, text) {
    var d = BD.decode(text, ctx); if (!d || d.refuse || d.kind === 'none' || d.kind === 'cost' || d.kind === 'derived') return null;
    if (d.kind === 'list') { var r = exec(d.countSql, d.countParams || []); return (r && r[0] && r[0].values[0] && r[0].values[0][0]) || 0; }
    return TC.elementsOf(d, BD.formatResult(d, exec, {}));
  }
  // list 2's decoder part: the box's own first list (40) + EVERY "how many <class>" / "show <class>" the decoder answers here (a spoken class need not be among the biggest twelve); each is decode-checked by suggest
  function dqTermsOf(BD, ctx) {
    var seen = {}, dq = []; [BD.suggest('', ctx, { max: 40 }), BD.suggest('how many', ctx, { max: 300 }), BD.suggest('show', ctx, { max: 300 })].forEach(function (l) { l.forEach(function (x) { if (!seen[x.q]) { seen[x.q] = 1; dq.push({ t: x.q, dq: x.kind }); } }); });
    return dq;
  }
  // D-A (prompts/NLP_GUIDED_CATEGORIES.md "D-A"): the follow-up phrases offered right after a COUNT = "and on <storey>" for each storey of the open model (its own names; the spoken form is voice.js's `spoken()`),
  //   kept only when the decoder answers them with the count's plan as `last` (a dead end is not offered: the NL tab's rule, nl_core.js l2()). plan = the decoder plan of the count just answered.
  function followTermsOf(BD, ctx, plan) {
    if (!BD || !ctx || !plan || !plan.carry) return [];
    var c2 = Object.assign({}, ctx, { last: plan.carry }), out = [];
    (ctx.storeys || []).forEach(function (s) {
      if (/unknown/i.test(s)) return; var t = 'and on ' + String(s).toLowerCase(), d = BD.decode(t, c2);
      if (d && !d.refuse && d.kind !== 'none') out.push({ t: t, dq: 'count', follow: true });
    });
    return out;
  }
  // list 2 = the decoder questions + what Find's box lists NOW (so list 1 ⊆ list 2) + the grammar sentences Find offers (actions); case-folded, no duplicates
  //   extra (§G18 (9)(c) follow-up) = terms the page adds from Find's OWN data: the categories (the storeys + disciplines the tree lists: { t, cat }) and the › ERP push ({ t, erp }); they come last
  //   in the list (the walk never reaches them) but WIN a spelling tie with a decoder question: saying "Level 1" is the tap on the "Level 1" row, never a question
  function termsOf(dq, sugg, gram, extra) {
    var seen = {}, out = [], ex = {}; (extra || []).forEach(function (x) { if (x && x.t) ex[low(x.t)] = 1; });
    function add(t, extra1) { var k = low(t); if (t && !seen[k] && !ex[k]) { seen[k] = 1; out.push(Object.assign({ t: t }, extra1)); } }
    (dq || []).forEach(function (x) { add(x.t, { dq: x.dq }); });
    (sugg || []).forEach(function (sg) { if (sg.available) add(sg.text, sg.dq ? { dq: sg.dq } : { act: true, sg: sg }); });
    (gram || []).forEach(function (sg) { if (sg.available) add(sg.text, { act: true, sg: sg }); });
    (extra || []).forEach(function (x) { var k = low(x && x.t); if (x && x.t && !(k in seen)) { seen[k] = 1; out.push(x); } });
    return out;
  }
  // the cost bar's own words → the ONE sentence Talk says for a category (built only from what the bar shows: its text, the element count in its tooltip, its cost text)
  //   bar = { text: '#find-selected-text', cost: '#find-selected-cost', title: its tooltip }; null / empty text = nothing selected
  function barSentence(bar) {
    var head = String((bar && bar.text) || '').split(' · ')[0].trim(); if (!head) return null;
    var m = /(\d[\d,]*) elements?/.exec(String((bar && bar.title) || '')), cost = String((bar && bar.cost) || '').trim();
    var parts = []; if (m) parts.push(m[1] + ' element' + (m[1] === '1' ? '' : 's')); if (/\d/.test(cost)) parts.push('cost ' + cost);
    return head + (parts.length ? ': ' + parts.join(', ') : ' selected') + '.';
  }

  // PICK (prompts/NLP_GUIDED_CATEGORIES.md "PICK build spec" 3 + the CHECK RULE, FINAL): the bins ALONG THE WAY, in the order "check" offers them — the target, the next step's bin, the previous
  //   step's bin, then every other bin of the model nearest-first from the last confirmed bin (the target when none yet). PURE: steps = WHRoute.route's, bins = {id: {x, y}} (guid == m_locator_id).
  function pickAlong(steps, idx, bins, anchorId, nameOf) {
    var B = bins || {}, s = steps[idx]; if (!s) return []; var tgt = String(s.m_locator_id), seen = {}, along = [];
    function add(id) { id = String(id); if (seen[id] || !B[id] && id !== tgt) return; seen[id] = 1; along.push({ id: id, name: nameOf ? nameOf(id) : id }); }
    add(tgt); if (steps[idx + 1]) add(steps[idx + 1].m_locator_id); if (idx > 0) add(steps[idx - 1].m_locator_id);
    var from = B[String(anchorId || tgt)] || B[tgt];
    Object.keys(B).filter(function (id) { return !seen[id]; }).sort(function (a, b) { var da = from ? Math.hypot(B[a].x - from.x, B[a].y - from.y) : 0, db = from ? Math.hypot(B[b].x - from.x, B[b].y - from.y) : 0; return da - db || (a < b ? -1 : 1); }).forEach(add);
    return along;
  }
  // ── the facade voice.js talks to (S.base · flat · ask · sayOf · choicesNow · consequenceOf) — PURE ──
  // o: { terms() → [{t, act?}], run(t) → Promise<ans>, keyOf?(t) → element-set key, showMenu(), clear(), close(), log(s), now(), mut }
  //   ans = Find's own answer { verdict OK|INCONCLUSIVE|VACUOUS, summary, plan? (the decoder plan, a decoder question only) }
  function facade(o) {
    var TC = TCf(), KEYS = TC.KEYS, log = o.log || function () {}, now = o.now || function () { return Date.now(); }, CLOSER = TC.closer({ now: function () { return now(); }, mut: o.mut });
    var hereQ = [], offAsk = null;   // Item 4a/4b WHAT'S HERE: the spot's queue — { frame: clash id } (framed + its share question) or an offer (here_offers.js) asked under OFFER_TERM; offAsk = the offer asked now
    var S = { base: true }, lastAsked = null, lastTurn = null, running = 0, armed = null, walkAsked = false, follow = [], listOn = false, wt = false, readyAsked = false;   // walkAsked: the APP raised its "Leave walk mode?" gate (the term is never in the grammar, so a heard word cannot run it);   // follow = D-A: the "and on <storey>" terms, held ONLY while the turn just answered is a COUNT   // armed = the final term whose "Say yes" gate voice.js has just raised
    // §G18 (8) the LIST moment (prompts/NLP_GUIDED_CATEGORIES.md "G18 (8) build spec"): "next" exists only while the clash list the voice opened is still on screen; "first one" … "ninth one" name a row of the list on
    //   screen now — the clash list when it is the moment, else Find's own question rows (the rows a finger taps). The page serves the rows (o.listRows / o.listAt / o.listFrame, o.rowsOnScreen): no second clash engine here.
    var ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'], LAST_ONE = 'That was the last one.';
    function listActive() { return listOn && !!o.listRows && o.listRows().length > 0; }
    // HUD Step 1d (bim-compiler prompts/HUD_GLASSES_CUES.md "Step 1d", prompts/NLP_GUIDED_CATEGORIES.md "HUD Step 1d build spec" + "follow-up: the offer is a LEADING QUESTION"): (1) a clash is framed in the clash moment ->
    //   the voice's own walk OFFERS "Do you want to walk there?" (choicesNow = one item, offerOf = its line, never in the recogniser): the user only answers yes / no / next / stop; "walk there" is in NO vocabulary.
    //   (2) once the route is shown (the page says so: o.walkThereOn): "move" / "go" = one Drive-Thru step, "reset" / "restart" = "Are you ready?" again; a closed word list (momentNow) — "go" is NOT a yes here,
    //   "reset" is NEVER the Reset Camera feature here, "clear" is no alias of it.
    var READY_LINE = 'Are you ready?', MAP_LINE = 'Map to walk there is displayed.', READY_TERM = 'walk ready', OFFER_LINE = 'Do you want to walk there?', OFFER_RE = /^walk there (\d+)#(\d+)$/, fseq = 0;   // fseq: counts framings, so a clash framed AGAIN (a tap, an ordinal, "back" to it) is a NEW offer for the voice's offer memory
    // ── Menu opening round (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "Menu opening round — build spec (2026-12-07)"): "Menu" = a CHAIN of leading questions through the voice's OWN walk
    //   (choicesNow = the remaining items, offerOf = each line, never in the recogniser). The opening round is THIS ONE table (no per-feature code); the second round is the rail's own on-screen order
    //   (o.menuRail), minus what the opening round offered (a drawer is also covered when one of its items was offered). "yes" runs the feature's OWN handler (o.menuRun = the pill's fn).
    var MENU_OPEN = [   // the owner's order and lines (2026-12-07); key = the viewer's AD_Message key (viewer/i18n), en = the in-code default
      { id: 'find', key: 'talk_menu_find', en: 'Do you want to find something?', then: 'find' },
      { id: 'walk', key: 'talk_menu_walk', en: 'Do you want to walk the site?' },
      { id: 'fly', key: 'talk_menu_fly', en: 'Do you want to take a fly tour?' },
      { id: 'measure', key: 'talk_menu_measure', en: 'Do you want to measure?' },
      { id: 'clash', key: 'talk_menu_clash', en: 'Do you want to do clash analysis?', then: 'clash' },
      { id: 'xray', key: 'talk_menu_xray', en: 'Do you want to see through walls?' },
      { id: 'issues', key: 'talk_menu_issues', en: 'Do you want to log an issue?' },
      { id: 'share', key: 'talk_menu_share', en: 'Do you want to share?', then: 'share' }],
      MENU_OWN = { save: { key: 'talk_menu_save', en: 'Do you want to save?' }, open: { key: 'talk_menu_open', en: 'Do you want to open a file?' }, whwalk: { key: 'talk_menu_pick', en: 'Do you want to start picking?' } },   // whwalk: the pick pill, on the rail only when the model has locator bins (its own data gate, wh_walk.js)   // the second round's two lines that are not "Do you want <name>?"
      MENU_RE = /^menu ([\w-]+)$/, menuOn = false, menuQuiet = false, menuItems = [], menuMap = {}, menuResume = null;   // menuResume: the item a "Back to Menu?" resumes the chain AT   // menuOn: the chain is the moment · menuQuiet: a feature just ran, no offers follow · menuMap: id -> { line, name, consequence, then }
    function msg(key, repl, dflt) { var t = o.msg ? o.msg(key, repl || null, dflt) : null; if (t == null) { t = dflt; Object.keys(repl || {}).forEach(function (k) { t = t.replace('{' + k + '}', repl[k]); }); } return t; }
    // ── LAYERS you can go back out of (prompts/NLP_GUIDED_CATEGORIES.md "Layers you can go back out of" + "Build plan — layers + wording"): ONE stack, owned here. Frames { lv, id, name, at }:
    //   L1 Menu (at = the menu item to resume) · L2 a task (Find · Clash analysis · a plain feature; Menu is always under it) · L3 a clash framed (no name: an item of L2) · L4 Walk there.
    //   The way out is ONE offer through the voice's own walk (offerOf(item).back, never in the recogniser): "Back to Menu?" / "Go back to <name>?" = the nearest LIVE named frame below the layer that ran out.
    var stack = [], pend = null, nextFrom = null, offerHold = -1, bseq = 0, ctxSeq = 0;   // pend: the ONE offer a turn left (a way out, "the next one", clash analysis) · offerHold: the framing whose walk-there offer is not asked again (after a back)
    function lineName(line) { return cap1(String(line || '').replace(/^Do you want to (do )?/i, '').replace(/^Do you want /i, '').replace(/\?$/, '').trim()); }   // the opening-round table's own task words: one table, no second wording
    function spokenName(n) { return String(n || '').replace(/\s*\/\s*/g, ' and ').trim(); }   // "Camera / View" is read "Camera and View", never "slash"
    function cap1(t) { t = String(t); return t.charAt(0).toUpperCase() + t.slice(1); }
    function lc1(t) { t = String(t); return /^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; }   // "Go back to clash analysis?" (an acronym such as "LOD400" keeps its case)
    function taskName(id) { var m = MENU_OPEN.filter(function (x) { return x.id === id; })[0]; return m ? lineName(msg(m.key, null, m.en)) : cap1(id); }
    function top() { return stack[stack.length - 1] || null; }
    function logDepth(why) { log('§FIND_TALK layer ' + why + ' depth=' + stack.length + ' stack=' + JSON.stringify(stack.map(function (f) { return f.lv + ':' + f.id + (f.at != null ? '@' + f.at : ''); }))); }
    function setLayer(f, menuAt) {   // enter layer f.lv: every frame at or above it goes; Menu is put under any L2..L4
      stack = stack.filter(function (x) { return x.lv < f.lv; });
      if (f.lv > 1 && !(stack[0] && stack[0].lv === 1)) stack.unshift({ lv: 1, id: 'menu', name: 'Menu', at: null });
      if (menuAt && f.lv === 2) stack[0].at = menuAt;
      stack.push(f); logDepth('enter ' + f.lv + ':' + f.id);
    }
    function live(f) { return f.id !== 'clash' || (!!o.listRows && o.listRows().length > 0); }   // a clash frame is live while its list is on screen
    function settle0() { var t = top(); if (t && t.lv === 4 && !wtOn()) { stack.pop(); logDepth('walk-there ended'); } t = top(); if (t && t.lv >= 2 && t.id === 'clash-item' && !listActive() && !wtOn()) { stack.pop(); logDepth('list closed'); } }
    // the way out of layer `fromLv`: the nearest live named frame below it. why = 'run-out' | 'miss' (only above L1) · 'dead' (a dead end: from the top when there is no stack)
    function wayOut(fromLv, why) {
      settle0(); var cand = stack.filter(function (f) { return f.lv < fromLv && f.name && live(f); }), tg = cand[cand.length - 1] || null, i = tg ? stack.indexOf(tg) : -1;
      if (!tg && why === 'dead') { i = -2; tg = { lv: 1, id: 'menu', name: 'Menu' }; }   // a dead end with no layer under it: "Back to Menu?" from the top
      if (!tg) return null;
      var item = 'layer back ' + i + '#' + (++bseq), line = tg.lv === 1 ? 'Back to Menu?' : 'Go back to ' + lc1(tg.name) + '?';
      pend = { item: item, line: line, back: true, to: i }; log('§FIND_TALK layer offer from=' + fromLv + ' why=' + why + ' -> ' + JSON.stringify(line)); return item;
    }
    function lvNow() { settle0(); var t = top(); return t ? t.lv : 0; }
    // an offer a turn leaves: a unique item per offer (the voice's offer memory must never swallow the next one), its line, and what "yes" runs (the list's / the clash's own turn)
    function offerRun(kind, line, run, from) { var item = 'offer ' + kind + ' #' + (++bseq); pend = { item: item, line: line, run: run, from: from }; log('§FIND_TALK offer ' + kind + ' ' + JSON.stringify(line) + (from != null ? ' from=' + from : '')); return item; }
    function offerNext(n, from) { var x = n == null ? { t: 'next', list: 'next' } : { t: ORD[n - 1] + ' one', list: 'ord', n: n }; return offerRun(n == null ? 'next' : 'ord' + n, msg('talk_next_one', null, 'Do you want the next one?'), function (q) { return listTurn(q, x); }, from); }
    // a DEAD END turn (wording review rows 9 / 10): the line, then the offer the voice's walk makes next (o.mut deadNoOffer = W-NL-LAYERS' red control)
    function dead(q, tx, kind) { if (o.mut !== 'deadNoOffer' && !pend) wayOut(Math.max(lvNow(), 2), 'dead'); return { kind: kind || 'info', q: q, text: tx, sentence: tx }; }
    function itemDead(q, tx, from) {   // an ITEM dead end: "Do you want the next one?" when the list has one after it, else the list (L2) ran out
      var rows = listActive() ? o.listRows() : [], i = rows.indexOf(from);
      if (o.mut !== 'deadNoOffer') { if (i >= 0 && i + 1 < rows.length) offerNext(null, from); else wayOut(2, 'run-out'); }
      return { kind: 'info', q: q, text: tx, sentence: tx };
    }
    // "yes" to a way out: the target says its name and resumes AT its item (Menu: the chain from the item it was on · Clash analysis: the clash framed now, not re-flown · Find: its questions)
    async function backTurn(q, to) {
      var tg = to === -2 ? { lv: 1, id: 'menu', name: 'Menu', at: null } : stack[to]; if (!tg) { log('§FIND_TALK layer back stale ' + JSON.stringify(q)); return { kind: 'refusal', q: q, text: 'Not one of the questions here: ' + q, alts: [] }; }
      stack = to === -2 ? [tg] : stack.slice(0, to + 1); ctxSeq++; wt = false; readyAsked = false; follow = []; menuQuiet = false; logDepth('back to ' + tg.lv + ':' + tg.id);
      if (tg.lv === 1) { listOn = false; menuBuild(); menuOn = menuItems.length > 1; menuResume = o.mut === 'backAtFirst' ? null : tg.at; if (o.showMenu) o.showMenu(); return { kind: 'info', q: q, text: 'Menu.' }; }
      if (tg.id === 'clash') {
        listOn = true; offerHold = fseq; var at = o.listAt ? o.listAt() : null, rows = o.listRows ? o.listRows() : [];
        if (o.mut === 'backAtFirst' && rows.length) { at = rows[0]; if (o.listFrame) o.listFrame(at); }   // red control: back lands on item 1, not the item it was on
        var it = at != null && o.listText ? o.listText(at) : null, tx = tg.name + '.' + (it ? ' ' + it : ''); log('§FIND_TALK layer back clash at=' + at);
        return { kind: 'answer', q: q, verdict: 'OK', summary: tx, text: tx, sentence: tx };
      }
      listOn = false; lastAsked = null; return { kind: 'info', q: q, text: tg.name + '.' };   // Find: its questions are offered again (the offer memory is reset: ctxSeq)
    }
    function menuBuild() {
      var items = [], map = {}, offered = {}, open = MENU_OPEN.slice(); if (o.mut === 'orderBroken') open.reverse();
      function add(id, line, f, then, layer) { map[id] = { id: id, line: line, name: f.name || id, layer: layer || lineName(line), consequence: f.consequence || 'safe', then: then || null }; items.push('menu ' + id); }   // name: the gate's ("Say yes to run Export") · layer: the name said on entering it
      open.forEach(function (m) {
        offered[m.id] = 1; var f = o.menuFeature ? o.menuFeature(m.id) : null;
        if (!f || f.ok === false) { log('§FIND_TALK menu skip ' + m.id + ' reason=' + (f && f.reason || 'no-page')); return; }
        add(m.id, msg(m.key, null, m.en), f, m.then);
      });
      var second = [], saved = items.length; (o.menuRail ? o.menuRail() : []).forEach(function (r) {
        if (!r || offered[r.id] || (r.members || []).some(function (id) { return offered[id]; })) return;
        var own = MENU_OWN[r.id], sn = spokenName(r.name); add(r.id, own ? msg(own.key, null, own.en) : msg('talk_menu_named_open', { name: sn }, 'Do you want to open {name}?'), r, null, own ? null : sn); second.push(r.id);   // the rail's own name, read as a sentence (RESUME NEXT (1): "Do you want LOD400 Upgrade?" read oddly)
      });
      if (o.mut === 'secondFirst') items = items.slice(saved).concat(items.slice(0, saved));   // red control: the second round ahead of the opening round
      map.last = { id: 'last', line: LAST_ONE, name: '', consequence: 'safe', then: null }; items.push('menu last');
      menuItems = items; menuMap = map; log('§FIND_TALK menu chain opening=' + (saved) + ' second=' + second.length + ' ids=' + JSON.stringify(items.map(function (x) { return x.slice(5); })));
    }
    // "yes" to one item: that feature's OWN handler runs (find = Find open in Ask mode, clash = the §G18 (8) moment, share = the final gate), then the chain is over
    async function menuTurn(q, id) {
      var m = menuMap[id]; menuOn = false; follow = []; listOn = false; var none = { kind: 'info', q: q, text: '', sentence: null };
      if (!m) { log('§FIND_TALK menu item stale ' + JSON.stringify(q)); return { kind: 'refusal', q: q, text: 'Not one of the questions here: ' + q, alts: [] }; }
      if (id === 'last') { menuQuiet = true; log('§FIND_TALK menu last'); return none; }
      if (m.consequence === 'final' && armed !== low(q) && o.mut !== 'menuNoGate') { armed = null; log('§FIND_TALK gate refused ' + JSON.stringify(q) + ' (no yes)'); return { kind: 'info', q: q, text: 'That needs a yes first: ' + m.name + '.' }; }
      armed = null; lastAsked = { t: q, key: null }; log('§FIND_TALK menu yes ' + id + ' consequence=' + m.consequence); if (stack[0] && stack[0].lv === 1) stack[0].at = 'menu ' + id;
      if (m.then === 'clash') return await clashTurn(q, { t: 'clash' });
      if (m.then === 'share') return await shareTurn(q, { t: 'share' });   // the Share pill's own handler (o.share = A.quickShare), behind the voice's "Say yes to run Share"
      var r; running++; try { r = o.mut === 'menuNoRun' ? { ok: true } : (o.menuRun ? await o.menuRun(id) : { ok: false }); } finally { running--; }
      if (m.then !== 'find') menuQuiet = true;   // a plain feature: it shows itself, nothing is offered after it; Find goes on with its own element questions
      setLayer({ lv: 2, id: id, name: m.layer }, 'menu ' + id); var nm = m.layer + '.';   // rule 1: entering a layer, the first line names it
      return { kind: 'info', q: q, text: nm, sentence: nm };
    }
    // the ONE offer: while a clash of the list on screen is framed (o.listAt) and no route is being walked; the item is unique per row so the voice's offer memory never swallows the next clash's offer
    function offerItem() { if (o.mut === 'offerNotAsked' || !o.walkThere || wtOn() || !listActive() || !o.listAt || offerHold === fseq) return null; var at = o.listAt(); return at == null ? null : 'walk there ' + at + '#' + fseq; }
    function offerOf(item) {
      if (pend && pend.item === item) return { line: pend.line, spoken: o.mut === 'backSpoken' && pend.back ? true : false, back: !!pend.back, chain: true };   // a way out / "the next one" / clash analysis: one offer, never in the recogniser
      var pq = PICK_RE.exec(String(item || '')); if (pq) return { line: pq[1] === 'at' ? 'Are you at bin ' + (pk.names[pq[2]] || pq[2]) + '?' : pq[2] + ' picked?', spoken: false, chain: true };
      var mm = MENU_RE.exec(String(item || '')); if (mm) { var e = menuMap[mm[1]]; return e ? { line: e.line, spoken: false, chain: true, gate: e.consequence === 'final' && o.mut !== 'menuNoGate' } : null; }   // chain: no "More?" rounds; gate: "yes" raises the final "Say yes to run X"
      var m = OFFER_RE.exec(String(item || '')); return m ? { line: OFFER_LINE, spoken: false } : null; }
    function wtOn() { if (wt && o.walkThereOn && !o.walkThereOn()) { wt = false; readyAsked = false; log('§FIND_TALK walk-there moment ended'); } return wt; }
    var LAYER_RE = /^layer back (-?\d+)#(\d+)$/;
    // ── CAMERA WORDS (prompts/NLP_GUIDED_CATEGORIES.md "Talk camera MOTION"): on a phone, whenever the Menu is not on, "zoom" / "rotate" / "move" start the view moving AT ONCE in the family's first
    //   direction, silently; a direction word changes it, "no" / "other" reverses, "stop" stops. The page does the motion (o.camera = A.camMove, o.cameraMoving, o.cameraStop) and says when the view
    //   is the person's to move (o.cameraReady). While it moves the recogniser holds only these words (momentNow), and nothing is offered or said (camQuiet).
    var CAM = { zoom: ['in', 'out'], rotate: ['right', 'left', 'up', 'down'], move: ['right', 'left', 'up', 'down'] }, camFam = null, camQuiet = false;
    var OPP = { 'in': 'out', out: 'in', left: 'right', right: 'left', up: 'down', down: 'up' };
    var CAM_ALSO = { zoom: { closer: 'in', further: 'out' }, rotate: { higher: 'up', lower: 'down' }, move: { higher: 'up', lower: 'down' } };   // bare "up" is heard poorly (5 of 8 voices); these are taken too
    function overview() { return !!(o.walkPending && o.walkPending()); }   // M13: the route is shown whole and the person has not dropped in yet
    function camOn() { return !!o.camera && !!o.cameraReady && o.cameraReady() && (!menuOn || o.mut === 'camInMenu') && (!wtOn() || overview()); }
    function moving() { return camOn() && o.cameraMoving ? o.cameraMoving() : null; }
    function camStop(why) { if (o.cameraStop) o.cameraStop(why); }
    function camTerms() {
      if (!camOn()) return []; var out = [], m = moving();
      function add(t, f, d) { out.push({ t: t, act: true, cam: { f: f, d: d } }); }
      // MOVING: only the family's directions + "no" / "other" (+ "stop"). The family words are left out: "stop" was taken for "zoom", which keeps the view going (another family = "stop" first)
      if (!m) Object.keys(CAM).filter(function (f) { return f !== 'move' || !wtOn(); }).forEach(function (f) { add(f, f, CAM[f][0]); CAM[f].forEach(function (d) { add(f + ' ' + d, f, d); }); });
      var fam = m ? m.family : camFam;
      if (fam) { CAM[fam].forEach(function (d) { add(d, fam, d); }); Object.keys(CAM_ALSO[fam]).forEach(function (w) { add(w, fam, CAM_ALSO[fam][w]); }); }
      if (m) ['no', 'other'].forEach(function (w) { add(w, m.family, OPP[m.dir]); });
      return out;
    }
    function camTurn(q, c) {
      camFam = c.f; camQuiet = o.mut !== 'camOffers';
      var ok = o.camera(c.f, c.d); log('§FIND_TALK camera ' + c.f + ' ' + c.d + ' ok=' + !!ok); return { kind: 'info', q: q, text: '', sentence: null };
    }
    function closeMenu() {
      if (!menuOn) return false; menuOn = false; menuQuiet = true; camFam = null; pend = null; if (stack.length === 1) stack = [];
      camStop('menu-off'); log('§FIND_TALK menu closed'); if (o.hideMenu) o.hideMenu(); return true;
    }
    // FREE WALK (prompts/NLP_GUIDED_CATEGORIES.md "FREE WALK moment", owner 2026-12-12): walk mode with no route and no pick = its own closed moment —
    //   move = one Drive-Thru step, go = glide until stop, left / right = turn (only when the phone's orientation does not steer the view)
    function freeWalk() { return o.mut !== 'freeWalkIgnored' && !!(o.walkModeOn && o.walkModeOn()) && !wtOn() && !pickOn(); }
    function fwTerms() { if (!freeWalk()) return []; var t = [{ t: 'move', fw: 'step' }, { t: 'go', fw: o.mut === 'goIsStep' ? 'step' : 'glide' }];
      if (o.mut === 'turnOnPhone' || (o.walkCanTurn && o.walkCanTurn())) t.push({ t: 'left', fw: 'turn', d: -1 }, { t: 'right', fw: 'turn', d: 1 }); return t; }
    function fwTerm(l) { return fwTerms().filter(function (x) { return x.t === l; })[0] || null; }
    function fwTurn(q, x) { var ok = o.walkFree ? o.walkFree(x.fw, x.d || 0) : false; log('§FREE_WALK word=' + JSON.stringify(q) + ' action=' + x.fw + (x.d ? ' dir=' + x.d : '') + ' ok=' + !!ok); return { kind: 'info', q: q, text: '', sentence: null }; }
    function wtTerms() { return wtOn() ? [{ t: 'move', wt: 'step' }, { t: 'go', wt: 'step' }, { t: 'reset', wt: 'reset' }, { t: 'restart', wt: 'reset' }] : []; }
    function listTerms() {
      var out = [], nr = listActive() ? o.listRows().length : 0; if (nr) out.push({ t: 'next', list: 'next' });
      if (o.mut === 'walkThereHeard') out.push({ t: 'walk there', walkThere: true });
      var n = nr || (o.rowsOnScreen ? o.rowsOnScreen().length : 0); for (var i = 0; i < Math.min(n, ORD.length); i++) out.push({ t: ORD[i] + ' one', list: 'ord', n: i + 1 });
      return out;
    }
    function listNow() { if (menuOn) return o.mut === 'newWord' ? ['begin'] : camTerms().map(function (x) { return x.t; }); var sh = listActive() ? (o.terms() || []).filter(function (x) { return x && x.share; }) : []; return listTerms().concat(wtTerms(), fwTerms(), sh, camTerms()).map(function (x) { return x.t; }); }   // + send / share: the clash moment's settled "Send = Share" (G18 (8)) stays valid while the walk-there offer is asked
    function momentNow() { if (freeWalk()) return fwTerms().map(function (x) { return x.t; }).concat(['stop']); var m = moving(); if (pickOn() && !pk.offers.length && !m && !wtOn()) return ['check']; if (!wtOn() && !m) return null; return wtTerms().concat(camTerms()).map(function (x) { return x.t; }).concat(m ? ['stop'] : []); }   // the closed list of the walk-there moments (nl/voice.js core.momentNow)   // the words valid at this moment even while the walk offers (nl/voice.js core.listNow)
    function termList() { return (o.terms() || []).concat(follow, listTerms(), wtTerms(), fwTerms(), camTerms(), pickOn() && !pk.offers.length ? [{ t: 'check', act: true, pick: true }] : []).filter(function (x) { return x && x.t; }); }
    function followNow() { return follow.map(function (x) { return x.t; }); }
    function flat() { var seen = {}, out = []; termList().map(function (x) { return x.t; }).concat(KEYS).forEach(function (t) { var k = low(t); if (k && !seen[k]) { seen[k] = 1; out.push(t); } }); return out; }
    function termOf(q) { var l = low(q); return termList().filter(function (x) { return low(x.t) === l; })[0] || null; }
    // an answer → the turn voice.js speaks: the SAME sentence the NL tab says for a decoder answer (talk_core.sentenceOf), else the first clause of the answer's own summary (talk_core.sayOf)
    function turnOf(q, ans, prior) {
      if (!ans) return { kind: 'refusal', q: q, text: 'No answer.', alts: [] };
      if (ans.verdict === 'INCONCLUSIVE') return { kind: 'refusal', q: q, text: ans.summary, alts: [] };
      var sentence = TC.sentenceOf(ans.plan, { summary: ans.summary }), fo = TC.followOf(ans.plan);   // D-A: a follow-up STATES what it follows ("(follow-up of how many doors)"): the decoder's own words "follow-up of"; the question = the one just asked, else the decoder's desc
      if (sentence && fo && o.mut !== 'noFollowLine') sentence = sentence.replace(/\.$/, '') + ' (follow-up of ' + (prior || fo) + ').';
      return { kind: 'answer', q: q, verdict: ans.verdict, summary: ans.summary, text: ans.summary, sentence: sentence };
    }
    // a COUNT answer (a plan with a carry the next question can follow up) opens the follow-up moment; nothing else does
    function isCount(ans) { return !!(ans && ans.plan && ans.plan.kind === 'count' && ans.plan.carry && ans.verdict !== 'INCONCLUSIVE'); }
    // ── PICK (prompts/NLP_GUIDED_CATEGORIES.md "PICK build spec" + the owner's CHECK RULE, FINAL): the page (o.pickNow / o.pickAnchor / o.pickMatch / o.pickConfirm) is the pick walk's own
    //   state (viewer/wh_walk.js); this part only ASKS. Walking: the recogniser holds "check" (+ the any-time words), no bin word. "check" -> the bins along the way as leading questions (target, next,
    //   previous, then the nearest others), yes / no only; yes at the target -> the walk's own gate (scanInput via=voice-check) -> "<q> picked?" counting down (short pick, never over); yes elsewhere ->
    //   the new anchor, nothing posted. Items are unique per round (pk.seq) so the voice's offer memory never swallows the next round.
    var PICK_RE = /^pick (at|qty) ([^#]+)#(\d+)$/, pk = { phase: 'walk', seq: 0, offers: [], names: {} };
    function pickOn() { return !!(o.pickNow && o.pickNow()); }
    function pickEnd(why) { if (!pk.offers.length || o.mut === 'stopKeepsRound') return; pk.offers = []; pk.phase = 'walk'; log('§PICK_CHECK round=' + pk.seq + ' ended why=' + why + ' (back to the walking words)'); }   // a round left by stop / run-out: "check" is heard again
    function pickStepLine(P) { if (!P || P.done) return P ? 'All ' + P.picked + ' picked.' + (P.status === 'CO' ? ' Shipment completed.' : '') : '';   /* the completion is the walk's own (wh_walk.js complete); said only when the document IS completed */ var st = P.step; return 'Bin ' + st.binName + '. ' + st.qty + ' ' + st.product + '.'; }
    function pickCheck(q) {
      var P = o.pickNow(); if (!P || !P.step) return { kind: 'refusal', q: q, text: 'Nothing to pick now.', alts: [] };
      pk.seq++; pk.phase = 'check'; pk.names = {}; var along = (P.along || []).slice(0, o.mut === 'targetAlone' ? 1 : 99);
      along.forEach(function (b) { pk.names[String(b.id)] = b.name; }); pk.offers = along.map(function (b) { return 'pick at ' + b.id + '#' + pk.seq; });
      log('§PICK_CHECK round=' + pk.seq + ' offers=' + along.map(function (b) { return b.id; }).join(',') + ' target=' + P.step.bin + ' label=' + !!P.step.scan);
      if (P.step.scan) { var sy = msg('pick_scan_or_yes', null, 'Scan the bin, or say yes.'); return { kind: 'info', q: q, text: sy, sentence: sy }; }   // QR SIGNPOST rule 4: the target has a label (a bin of this model) -> the scan first, the offers stay
      return { kind: 'info', q: q, text: '', sentence: null };
    }
    function pickQtyAsk(P) {   // the quantity count-down after the bin is confirmed (a voice yes or a scan of its label): "<q> picked?" from the line's qty down to 1 - short pick, never over
      pk.seq++; pk.phase = 'qty'; var n = Number(P.step.qty) || 0, qs = []; for (var i = 0; i < n; i++) qs.push(o.mut === 'overPick' ? n + i : n - i);
      pk.offers = qs.map(function (k) { return 'pick qty ' + k + '#' + pk.seq; }); log('§PICK_QTY asked=' + qs.join(','));
    }
    // QR SIGNPOST rules 3 + 5 at the pick (WAREHOUSE STREAM item 3): the walk's ONE gate (wh_walk.js scanInput -> WHRoute.scanClass) already decided; this says it and moves the ONE pick anchor (o.pickAnchor).
    //   target = the confirm (via=scan): "You are at bin <name>." then "<q> picked?" · another bin = the anchor moves, nothing posted: "You are at bin <name>. You are still <n> metres out." (n = the model
    //   distance from the SCANNED bin to the target, o.pickDistance after the anchor moved) · refused = "That label is not in this model." once per scan. -> { text, offers } | null
    function pickScanned(ev) {
      var P = o.pickNow ? o.pickNow() : null; if (!P || !P.step || !ev) return null;
      if (ev.kind === 'refused') { log('§PICK_SCAN refused why=' + ev.why + ' via=' + ev.via); return { text: msg('pick_label_unknown', null, 'That label is not in this model.') }; }
      var b = String(ev.bin), nm = ((P.along || []).filter(function (x) { return String(x.id) === b; })[0] || {}).name || b, at = msg('pick_at_bin', { bin: nm }, 'You are at bin {bin}.');
      if (ev.kind === 'target' && o.mut !== 'scanNoConfirm') {
        if (pk.phase === 'qty') { log('§PICK_SCAN target again via=' + ev.via + ' (the quantity is being asked)'); return null; }
        pk.offers = []; if (o.pickAnchor) o.pickAnchor(b); log('§PICK_ANCHOR bin=' + b + ' target=' + P.step.bin + ' match=Y via=' + ev.via);
        pickQtyAsk(P); return { text: at, offers: true };
      }
      var d0 = o.mut === 'distFromCamera' && o.pickDistance ? o.pickDistance() : null;   // red control: the distance read from where the person WAS (the last anchor / the flown view), not the scanned point
      pk.offers = []; pk.phase = 'walk'; if (o.pickAnchor) o.pickAnchor(b); log('§PICK_ANCHOR bin=' + b + ' target=' + P.step.bin + ' match=N via=' + ev.via + ' (nothing posted)');
      var d = o.mut === 'distFromCamera' ? d0 : o.pickDistance ? o.pickDistance() : null;
      return { text: at + (d != null ? ' ' + msg('pick_still_out', { n: d }, 'You are still {n} metres out.') : '') };
    }
    async function pickTurn(q, kind, val, seq) {
      if (+seq !== pk.seq) { log('§PICK_CHECK stale ' + JSON.stringify(q)); return { kind: 'refusal', q: q, text: 'Not one of the questions here: ' + q, alts: [] }; }
      var P = o.pickNow(); if (!P || !P.step) { pk.offers = []; pk.phase = 'walk'; return { kind: 'info', q: q, text: pickStepLine(P) }; }
      pk.offers = [];
      if (kind === 'at') {
        var hit = String(val) === String(P.step.bin); if (o.pickAnchor) o.pickAnchor(val); log('§PICK_ANCHOR bin=' + val + ' target=' + P.step.bin + ' match=' + (hit ? 'Y' : 'N'));
        if (!hit) { pk.phase = 'walk'; if (o.mut === 'postOffTarget' && o.pickMatch) o.pickMatch(); var d = o.pickDistance ? o.pickDistance() : null; var tx = 'Bin ' + P.step.binName + (d != null ? ' is ' + d + ' metres from here.' : '.'); return { kind: 'info', q: q, text: tx, sentence: tx }; }
        if (!(o.pickMatch && o.pickMatch())) { pk.phase = 'walk'; return { kind: 'refusal', q: q, text: 'That bin could not be confirmed.', alts: [] }; }
        pickQtyAsk(P); return { kind: 'info', q: q, text: '', sentence: null };
      }
      pk.phase = 'walk'; log('§PICK_QTY answer=' + val); pk.talkStep = true; try { if (o.pickConfirm) await o.pickConfirm(+val); } finally { pk.talkStep = false; }   // the walk moves on INSIDE this turn: its onStep stays quiet (stepLine), this turn's answer says the next line once
      var tx2 = pickStepLine(o.pickNow ? o.pickNow() || { done: true, picked: 0 } : null); log('§PICK_TALK said=' + JSON.stringify(tx2)); return { kind: 'info', q: q, text: tx2, sentence: tx2 };
    }
    async function ask(q) {
      q = String(q == null ? '' : q).trim(); if (!q) return null; var lq = low(q), kw = TC.keywordOf(q), cs; menuQuiet = false; camQuiet = false; var camT = camTerms().filter(function (y) { return y.t === lq; })[0] || null; if (!camT) { camFam = null; camStop('turn'); } if (menuOn && !MENU_RE.test(lq) && kw !== 'menu' && kw !== 'what') { menuOn = false; log('§FIND_TALK menu chain ended by ' + JSON.stringify(q)); }
      var pd = pend; pend = null; nextFrom = pd && pd.item === lq && pd.from != null ? pd.from : null;   // the offer a turn left lives until the next turn
      if (pd && pd.run && pd.item === lq) { log('§FIND_TALK offer yes ' + JSON.stringify(lq)); return lastTurn = await pd.run(q); }
      if (lq === OFFER_TERM) { var oc = offAsk; offAsk = null; if (!oc) { log('§HERE_OFFER stale'); return lastTurn = { kind: 'refusal', q: q, text: 'Not one of the questions here: ' + q, alts: [] }; }   // Item 4b: "yes" to the offer asked
        var orr = oc.yes() || {}; log('§HERE_OFFER yes key=' + oc.key + ' children=' + (orr.offers || []).length + (orr.doc ? ' doc=' + JSON.stringify(orr.doc.label) : ''));
        if (orr.endGroup && oc.group) hereQ = hereQ.filter(function (x) { return x.group !== oc.group; }); if (orr.offers && orr.offers.length) hereQ = orr.offers.concat(hereQ); if (orr.doc && o.hereDoc) o.hereDoc(orr.doc); if (orr.show && o.hereShow) o.hereShow(orr.show);
        var onx = hereNext('yes'), otx = [orr.say, onx && onx.text].filter(Boolean).join(' ');
        return lastTurn = { kind: 'here', q: q, text: otx, sentence: otx, confirm: onx ? onx.confirm : undefined }; }
      if (/^offer \S+ #\d+$/.test(lq)) { log('§FIND_TALK offer stale ' + JSON.stringify(q)); return lastTurn = { kind: 'refusal', q: q, text: 'Not one of the questions here: ' + q, alts: [] }; }
      var lb = LAYER_RE.exec(lq); if (lb) { if (pd && pd.back && pd.item === lq) return lastTurn = await backTurn(q, +lb[1]); log('§FIND_TALK layer back stale ' + JSON.stringify(q)); return lastTurn = { kind: 'refusal', q: q, text: 'Not one of the questions here: ' + q, alts: [] }; }
      var pkm = PICK_RE.exec(lq); if (pkm) return lastTurn = await pickTurn(q, pkm[1], pkm[2], pkm[3]);
      if (lq === 'check' && pickOn()) return lastTurn = pickCheck(q);
      if (freeWalk()) { var fx = fwTerm(lq); if (fx) return lastTurn = fwTurn(q, fx); }   // FREE WALK: checked before the keywords ("go" here never asks anything)
      if (wtOn()) {   // the walk-there moment is checked BEFORE the keywords: "reset" here is "Are you ready?" again, never the Reset Camera feature
        if (lq === READY_TERM && readyAsked) return lastTurn = await readyTurn(q);
        if (wtTerm(lq) === 'step' && o.mut !== 'goAsYes') return lastTurn = await stepTurn(q);
        if (wtTerm(lq) === 'reset' && o.mut !== 'resetIsCamera') return lastTurn = await resetTurn(q);
        if (lq === 'go' && o.mut === 'goAsYes') return lastTurn = await readyTurn(q);
      }
      var om = OFFER_RE.exec(lq); if (om) { if (offerItem() === lq) return lastTurn = await walkThereTurn(q); log('§FIND_TALK walk-there offer stale ' + JSON.stringify(q)); return lastTurn = { kind: 'refusal', q: q, text: 'Not one of the questions here: ' + q, alts: [] }; }
      cs = CLOSER.step(kw === 'close');
      if (cs === 'disarmed') log('§FIND_TALK close disarmed');
      if (cs === 'armed') { log('§FIND_TALK close armed'); return lastTurn = o.mut === 'closeOneWord' ? { kind: 'info', q: q, text: TC.CLOSE_ARMED_TEXT } : TC.closeArmedTurn(q); }   // "Close everything?" answered by the voice's yes/no gate (wording review row 7)
      if (cs === 'go') { log('§FIND_TALK close go'); if (o.close) o.close(); return lastTurn = { kind: 'close', q: q, text: TC.CLOSE_GO_TEXT }; }
      var mi = MENU_RE.exec(lq); if (mi) return lastTurn = await menuTurn(q, mi[1]);
      if (kw === 'menu' || kw === 'what') {   // wording review rows 2 + 3: "Menu." then the opening round; spoken "help" / typed "what can I say" are the same one way in (no list of things to say)
        wt = false; readyAsked = false; follow = []; listOn = false; menuResume = null; setLayer({ lv: 1, id: 'menu', name: 'Menu', at: null }); menuBuild(); menuOn = menuItems.length > 1; if (o.showMenu) o.showMenu(); log('§FIND_TALK menu' + (kw === 'what' ? ' (help)' : '')); return lastTurn = { kind: 'info', q: q, text: 'Menu.' }; }
      if (kw === 'reset') { menuOn = false; lastAsked = null; lastTurn = null; follow = []; listOn = false; wt = false; readyAsked = false; stack = []; menuResume = null; logDepth('reset'); if (o.forget) o.forget(); if (o.clear) o.clear(); log('§FIND_TALK reset'); return { kind: 'reset', q: q }; }
      if (low(q) === WALK_TERM && walkAsked) { walkAsked = false; log('§FIND_TALK walk leave yes'); if (o.walkAnswer) o.walkAnswer(o.mut !== 'walkNeverLeaves'); return lastTurn = { kind: 'info', q: q, text: 'Left walk mode.' }; }   // Augmented Display finding 1: the voice's yes to the app's own gate
      if (camT) return lastTurn = camTurn(q, camT.cam);   // before the terms: a camera step changes no list, no layer, no follow-up
      var x = termOf(q), prevFollow = follow, prevAsked = lastAsked;
      if (o.mut !== 'followStays') follow = [];   // D-A: the follow-up moment ends with the next turn (a count answer re-opens it below)
      if (!x) { var alts = TC.narrowTerms(q, termList().map(function (y) { return y.t; }), 3); log('§FIND_TALK refuse ' + JSON.stringify(q)); return lastTurn = { kind: 'refusal', q: q, text: 'Not one of the questions here: ' + q, alts: alts }; }
      if (x.erp || x.share) {   // a FINAL term (it writes another system's records, or sends this view out) runs only straight after voice.js raised its "Say yes" gate (consequenceOf → armed); any other way in (the walk's yes, a typed call) is refused
        var gated = armed === low(x.t) || o.mut === 'noGate' || o.mut === 'walkPush' || (x.share && o.mut === 'sendNoGate'); armed = null; if (x.share) hereQ = [];
        if (!gated) { log('§FIND_TALK gate refused ' + JSON.stringify(x.t) + ' (no yes)'); return lastTurn = { kind: 'info', q: q, text: 'That needs a yes first: ' + x.t + '.' }; }
        return lastTurn = x.share ? await shareTurn(q, x) : await pushTurn(q, x);
      }
      armed = null;
      if (x.walkThere) return lastTurn = await walkThereTurn(q);
      if (x.list) return lastTurn = await listTurn(q, x);
      if (x.clash) return lastTurn = await clashTurn(q, x);
      listOn = false;   // any other term ends the list moment (the walk's offers come back)
      if (stack.length && top().id !== 'find') setLayer({ lv: 2, id: 'find', name: taskName('find') }, 'menu find');   // a question in a layer = the Find task (no name said: the answer is the line)
      if (x.cat) {   // a category = the tap on its row: the page's OWN group select runs, then the sentence is the cost bar's own words
        var cat = o.mut === 'catWrong' ? (termList().filter(function (y) { return y.cat; })[0] || x).cat : x.cat, bar; running++; try { bar = await o.runCategory(cat); } finally { running--; }
        var sent = barSentence(bar); lastAsked = { t: x.t, key: null };
        log('§FIND_TALK category ' + JSON.stringify(x.t) + ' mode=' + cat.mode + ' value=' + JSON.stringify(cat.value) + ' -> ' + JSON.stringify(sent));
        return lastTurn = sent ? { kind: 'answer', q: q, verdict: 'OK', summary: sent, text: sent, sentence: sent } : dead(q, 'Nothing is selected.');
      }
      var ans; running++; try { ans = await o.run(x.t); } finally { running--; }
      var t = turnOf(q, ans, x.follow && prevFollow.length && prevAsked && !prevAsked.follow ? prevAsked.t : null); lastAsked = { t: x.t, key: o.keyOf ? o.keyOf(x.t) : null, follow: !!x.follow };
      if (isCount(ans) && o.followTerms) { follow = o.followTerms(ans.plan) || []; log('§FIND_TALK follow terms=' + follow.length + ' after ' + JSON.stringify(x.t)); }
      // Talk film finding 2: a SPOKEN answer that selects a set (a list: "show doors") selects and frames it through the viewer's OWN select-and-frame path (o.select = A.findSelectSet -> NF._drillSelect -> _zoomToGroup), once
      if (ans && ans.guids && ans.guids.length && o.select && o.mut !== 'noSelect') { var gs = o.mut === 'wrongSelect' ? ans.guids.slice(0, Math.ceil(ans.guids.length / 2)) : ans.guids; log('§FIND_TALK frame ' + JSON.stringify(x.t) + ' guids=' + gs.length + ' of ' + ans.guids.length); o.select(gs, x.t); }
      log('§FIND_TALK ask ' + JSON.stringify(q) + ' -> ' + (ans ? ans.verdict : 'none') + ' ' + JSON.stringify(TC.sayOf(t)));
      return lastTurn = t;
    }
    // §G18 (8) "Clash": the viewer's OWN matrix is opened, the first cell with clashes is tapped (its own handler lists the pair), the FIRST row is framed with the row tap's own call — all in o.listOpen (the page)
    async function clashTurn(q, x) {
      listOn = false; lastAsked = { t: x.t, key: null }; var r; running++; try { r = o.listOpen ? await o.listOpen() : null; } finally { running--; }
      var nm = taskName('clash');
      if (r && !r.ok && r.listable) { listOn = true; setLayer({ lv: 2, id: 'clash', name: nm }, 'menu clash'); log('§FIND_TALK clash first not framed id=' + r.id); return itemDead(q, r.text, r.id); }   // the list is up, its first row could not be framed: "the next one?"
      if (!r || !r.ok) { var tx = (r && r.text) || 'The clash matrix is not available here.'; log('§FIND_TALK clash refused ' + JSON.stringify(tx)); return dead(q, tx); }
      listOn = true; fseq++; setLayer({ lv: 2, id: 'clash', name: nm }, 'menu clash'); setLayer({ lv: 3, id: 'clash-item', name: null, at: r.id });
      var tx1 = o.mut === 'noLayerName' ? r.text : nm + '. ' + r.text;   // wording review row 13: the layer's name once, on entry only
      log('§FIND_TALK clash open rows=' + r.rows + ' framed=' + r.id + ' ' + JSON.stringify(tx1)); return { kind: 'answer', q: q, verdict: 'OK', summary: tx1, text: tx1, sentence: tx1 };
    }
    // "next" = the row after the one framed now in the list on screen NOW (a finger tap moves it too: o.listAt is the viewer's own); "first one" … = that row of the list on screen
    async function listTurn(q, x) {
      var rows = listActive() ? o.listRows() : null, pick = null, tx;
      if (x.list === 'next') {
        if (!rows) { log('§FIND_TALK list next none'); return noClashTurn(q); }
        var at = nextFrom != null ? nextFrom : o.listAt ? o.listAt() : null, i = at == null ? -1 : rows.indexOf(at); nextFrom = null;   // after an item dead end, "next" goes on from the clash that failed
        if (o.mut === 'repeatRow') pick = i >= 0 ? rows[i] : rows[0];
        else if (o.mut === 'skipRow') pick = i >= 0 ? rows[i + 2] : rows[1];
        else if (i >= 0) pick = rows[i + 1];
        else pick = at == null ? rows[0] : rows.filter(function (id) { return id > at; })[0];
        if (pick == null) { log('§FIND_TALK list next end at=' + at + ' rows=' + rows.length); if (o.mut === 'noLast') return { kind: 'info', q: q, text: '', sentence: null }; if (o.mut !== 'noRunOut') wayOut(2, 'run-out'); return { kind: 'info', q: q, text: LAST_ONE, sentence: LAST_ONE }; }   // the list (L2) ran out: "Back to Menu?"
        return listFrameTurn(q, pick, 'next');
      }
      if (rows) {   // the n-th row of the clash list on screen
        pick = rows[x.n - 1]; if (pick == null) { tx = 'There are only ' + rows.length + ' on the list.'; return { kind: 'info', q: q, text: tx, sentence: tx }; }
        return listFrameTurn(q, pick, 'ord ' + x.n);
      }
      var fr = o.rowsOnScreen ? o.rowsOnScreen() : [], r = fr[x.n - 1];   // else Find's own question rows (what a finger taps)
      if (!r) { tx = 'There are only ' + fr.length + ' on the list.'; return { kind: 'info', q: q, text: tx, sentence: tx }; }
      if (!r.ok) { tx = 'That one is not available.'; if (o.mut !== 'deadNoOffer') { if (x.n < Math.min(fr.length, ORD.length)) offerNext(x.n + 1, null); else wayOut(Math.max(lvNow(), 2), 'dead'); } return { kind: 'info', q: q, text: tx, sentence: tx }; }   // wording review row 9
      log('§FIND_TALK list ord ' + x.n + ' -> ' + JSON.stringify(r.t)); return await ask(r.t);
    }
    function listFrameTurn(q, id, why) {
      var f = o.listFrame ? o.listFrame(id) : null; if (!f) return itemDead(q, 'That clash is no longer on the list.', id);
      fseq++; setLayer({ lv: 3, id: 'clash-item', name: null, at: id }); log('§FIND_TALK list frame ' + why + ' id=' + id + ' pos=' + f.pos + ' of ' + f.of); return { kind: 'answer', q: q, verdict: 'OK', summary: f.text, text: f.text, sentence: f.text };
    }
    // wording review row 1: no "Say clash." — the line, then the opening round's own clash question (yes = the term "clash": the same act)
    function noClashTurn(q) { var tx = 'There is no clash on screen.'; if (o.mut === 'sayClash') tx += ' Say clash.'; else if (o.mut !== 'deadNoOffer') offerRun('clash', msg('talk_menu_clash', null, 'Do you want to do clash analysis?'), function (q2) { return clashTurn(q2, { t: 'clash' }); }); return { kind: 'info', q: q, text: tx, sentence: tx }; }
    // HUD Step 1d "walk there": the SAME route the Go there sheet shows (the page: A.goThereWalk), its steps in text beside the map; then (glasses connected) "Are you ready?" as a closed yes/no
    async function walkThereTurn(q) {
      var r; running++; try { r = o.walkThere ? await o.walkThere() : null; } finally { running--; }
      if (!r || !r.ok) { log('§FIND_TALK walk-there refused why=' + (r && r.why));
        if (r && r.why === 'no-clash') return noClashTurn(q);
        if (r && r.text && r.why === 'load') return dead(q, r.text);   // "The route is not available here.": a layer dead end
        return itemDead(q, 'There is no route to that clash.', o.listAt ? o.listAt() : null); }   // an item dead end: "Do you want the next one?"
      wt = true; listOn = false; setLayer({ lv: 4, id: 'wt', name: 'Walk there' }); lastAsked = { t: 'walk there', key: null }; var dev = o.glasses ? !!o.glasses() : false; if (o.mut === 'offerNoDevice') dev = true;
      var pnd = overview(); log('§FIND_TALK walk-there shown steps=' + r.steps + ' glasses=' + dev + ' overview=' + pnd);
      if (dev || pnd) { readyAsked = true; return { kind: 'answer', q: q, verdict: 'OK', summary: MAP_LINE, text: MAP_LINE, sentence: MAP_LINE + ' ' + READY_LINE, confirm: READY_TERM }; }
      return { kind: 'answer', q: q, verdict: 'OK', summary: MAP_LINE, text: MAP_LINE, sentence: MAP_LINE };
    }
    function wtTerm(lq) { var m = wtTerms().filter(function (x) { return x.t === lq; })[0]; return m ? m.wt : null; }
    // "move" / "go" = ONE Drive-Thru step, nothing said (the walk's own status line shows the steps)
    async function stepTurn(q) { var r = o.walkStep ? await o.walkStep() : null; log('§FIND_TALK walk-there step steps=' + (r ? r.steps : 'none')); return { kind: 'info', q: q, text: '', sentence: null }; }
    // "reset" / "restart": "Are you ready?" again (glasses connected); the recalibration waits for the yes
    async function resetTurn(q) {
      if (o.mut === 'resetNoYes' && o.recalibrate) { var rr = await o.recalibrate(); log('§FIND_TALK walk-there recalibrated (MUT no yes)'); return { kind: 'info', q: q, text: 'Ready.', sentence: 'Ready.' }; }
      var dev = o.glasses ? !!o.glasses() : false; if (!dev && !overview()) { readyAsked = false; var t0 = 'No glasses are connected.'; return { kind: 'info', q: q, text: t0, sentence: t0 }; }
      readyAsked = true; log('§FIND_TALK walk-there ready? asked via ' + JSON.stringify(q)); return { kind: 'answer', q: q, verdict: 'OK', summary: READY_LINE, text: READY_LINE, sentence: READY_LINE, confirm: READY_TERM };
    }
    // the wearer's "yes": the walk is re-calibrated at the route's entrance door (the page: A.walkRecalibrate), the glasses start from step 0
    async function readyTurn(q) {
      readyAsked = false; var r; running++; try { r = o.recalibrate ? await o.recalibrate() : null; } finally { running--; }
      log('§FIND_TALK walk-there recalibrated ok=' + !!(r && r.ok)); if (!(r && r.ok)) return dead(q, 'The walk could not start from the door.'); return { kind: 'info', q: q, text: 'Ready.', sentence: 'Ready.' };
    }
    // "Send" = "Share" (owner 2026-12-05): the Share button's own handler, after the voice's "Say yes to run Share" gate
    async function shareTurn(q, x) {
      var r; running++; try { r = o.share ? await o.share() : null; } finally { running--; }
      log('§FIND_TALK share ' + JSON.stringify(x.t) + ' -> ' + (r && r.ok ? 'started' : 'unavailable')); var tx = r && r.text || 'Share is not available here.';
      if (!(r && r.ok)) return dead(q, tx);
      return { kind: 'answer', q: q, verdict: 'OK', summary: tx, text: tx, sentence: tx };
    }
    // the push (the › ERP button's OWN handler runs in o.push / o.pushAnswer; they return what the page reported): { state: 'again' | 'pushed' | 'rejected' | 'timeout', text }
    async function pushTurn(q, x) {
      var r; running++; try { r = x.erp === 'again' ? await o.pushAnswer(true) : await o.push(); } finally { running--; }
      log('§FIND_TALK push ' + JSON.stringify(x.t) + ' -> ' + (r ? r.state : 'none') + ' ' + JSON.stringify(r && r.text));
      if (!r || r.state === 'timeout') {   // wording review row 8: "Please wait." — the page keeps watching, the late result is said when it comes (o.sayLater)
        if (r && r.later && r.later.then) r.later.then(function (x) { log('§FIND_TALK push late ' + (x ? x.state + ' ' + JSON.stringify(x.text) : 'none')); if (x && x.text && o.sayLater) o.sayLater(x.text); });
        return { kind: 'info', q: q, text: msg('talk_please_wait', null, 'Please wait.') }; }
      if (r.state === 'again') { armed = 'push again'; return { kind: 'answer', q: q, verdict: 'OK', summary: r.text, text: r.text, sentence: r.text, confirm: 'push again' }; }   // row 6: the question alone ("Push again?")
      if (r.state === 'rejected') return { kind: 'info', q: q, text: r.text, sentence: r.text };   // said in full: the offline line is two clauses
      return { kind: 'answer', q: q, verdict: 'OK', summary: r.text, text: r.text, sentence: r.text };
    }
    // "no" (or anything but yes) while "Push again?" waits = the prompt's own Cancel
    async function cancelOf(term, heard) {
      if (low(term) === WALK_TERM) { walkAsked = false; log('§FIND_TALK walk stays'); if (o.walkAnswer) o.walkAnswer(o.mut === 'walkNoLeaves'); return 'Staying in walk mode.'; }   // anything but yes = stay
      if (low(term) === READY_TERM) { readyAsked = false; log('§FIND_TALK walk-there ready cancelled (not a yes)'); return null; }   // anything but yes: no recalibration
      if (TC.closeCancel(CLOSER, term)) { log('§FIND_TALK close cancelled (not a yes)'); return null; }   // anything but yes to "Close everything?" disarms: no single word ever closes
      if (low(term) === 'share' && hereQ.length && o.mut !== 'noRequeue') { var hn = hereNext('no'); if (hn && o.hereAsk) o.hereAsk(hn.text, hn.confirm); return null; }   // Item 4a/4b: "no" -> what the spot offers next (how they are connected, the next clash, …)
      if (low(term) === 'share') hereQ = [];
      if (low(term) === OFFER_TERM) { var ow = offAsk, ost = low(heard || '') === 'stop' && o.mut !== 'stopIgnored'; offAsk = null; log('§HERE_OFFER ' + (ost ? 'stop' : 'no') + ' key=' + (ow && ow.key));   // Item 4b: "no" -> the next offer; "stop" -> nothing more
        if (ost) { hereQ = []; return null; } var on2 = hereNext('no'); if (on2 && o.hereAsk) o.hereAsk(on2.text, on2.confirm); return null; }
      armed = null; if (low(term) !== 'push again') return null; var r; running++; try { r = await o.pushAnswer(false); } finally { running--; }
      log('§FIND_TALK push cancelled'); return 'Not pushed.';
    }
    function sayOf(t) { return TC.sayOf(t); }
    // Item 4b: the next thing the spot offers — a clash { frame } (framed + its share question, armed = 'share') or an offer (asked under OFFER_TERM). null = nothing more (no chatter).
    function hereNext(why) { var it = hereQ.shift(); if (!it) { offAsk = null; log('§HERE_OFFER done why=' + why); return null; }
      if (it.frame != null) { var hf = o.listFrame ? o.listFrame(it.frame) : null; armed = 'share'; offAsk = null; log('§FIND_TALK here next clash=' + it.frame + ' left=' + hereQ.length); return { text: (((hf && hf.text) || it.text || '') + ' ' + msg('talk_share_clash', null, 'Do you want to share this clash?')).trim(), confirm: 'share' }; }
      offAsk = it; log('§HERE_OFFER ask=' + it.key + ' left=' + hereQ.length); return { text: it.ask, confirm: OFFER_TERM }; }
    function consequenceOf(t) { var mm = MENU_RE.exec(low(t)); if (mm) { var e = menuMap[mm[1]]; if (e && e.consequence === 'final' && o.mut !== 'menuNoGate') { armed = low(t); return 'final'; } armed = null; return 'safe'; }
      var x = termOf(t); if (x && (x.erp || x.share) && o.mut !== 'noGate' && !(x.share && o.mut === 'sendNoGate')) { armed = low(x.t); return 'final'; } armed = null; return 'safe'; }
    function gateName(t) { var mm = MENU_RE.exec(low(t)); if (mm) { var e = menuMap[mm[1]]; return e && e.id === 'share' ? 'Share' : e ? e.name : t; }
      var x = termOf(t); return x && x.share ? 'Share' : t; }   // "send" asks "Say yes to run Share" (nl/voice.js core.gateName)
    // the walk's list: the refusal's alternatives, else Find's own questions minus the one just answered and minus any that selects the SAME element set (W-NL-SAY Y6's rule)
    function choicesNow(n) {
      if (camQuiet) return [];
      if (pickOn()) { if (pk.offers.length) return pk.offers.slice(); if (!pend) return []; }   // PICK: a round's leading questions; walking a pick offers nothing
      if (pend) return [pend.item];   // the ONE offer the last turn left (a way out, "the next one", clash analysis)
      if (wtOn()) return [];
      if (menuOn && o.mut !== 'elementsFirst') { var k0 = menuResume ? menuItems.indexOf(menuResume) : 0; return menuItems.slice(Math.max(0, k0)); }   // after "Back to Menu?": the chain AT the item it was on   // the Menu chain: ALL remaining items (the voice's offer memory skips those already offered); "no" / "next" = the next one
      if (menuQuiet) return [];
      var oi = offerItem(); if (oi) return [oi];   // the leading question: "Do you want to walk there?" (the clash moment's only offer)
      if (listActive() && o.mut !== 'walkNotSuppressed') return [];   // §G18 (8): while the clash list is the moment, "next" is a LIST word (not the walk's "no"): the walk's offers wait
      if (lastTurn && lastTurn.kind === 'refusal' && lastTurn.alts && lastTurn.alts.length) return lastTurn.alts.slice(0, n || 12);
      return termList().filter(function (x) { return (!x.erp || o.mut === 'walkPush') && !x.cat && !x.follow && !x.clash && !x.share && !x.list; }).map(function (x) { return x.t; }).filter(function (t) {
        if (!lastAsked) return true; if (low(t) === low(lastAsked.t)) return false;
        if (o.keyOf && lastAsked.key) { var k = o.keyOf(t); if (k && k === lastAsked.key) return false; } return true; }).slice(0, n || 12);
    }
    // a question TYPED or TAPPED in Find while a voice session is on is spoken too (the ERP's rule 4): sess = { listening, speaker }; ans = the answer Find just made
    function typed(q, sess, ans) {
      sess = sess || {}; var why = o.mut === 'typedSilent' || !sess.listening ? 'no-session' : !sess.speaker ? 'speaker-off' : 'listening';
      log('§FIND_TALK typed spoken=' + (why === 'listening' ? 'yes' : 'no') + ' reason=' + why); if (why !== 'listening') return { spoken: false, reason: why };
      return { spoken: true, reason: why, text: TC.sayOf(turnOf(q, ans)) };
    }
    function contextKey() { var k = o.contextKey ? o.contextKey() : null; return ctxSeq ? JSON.stringify([k, ctxSeq]) : k; }   // a way back is a new context: its offers may be made again   // nl/voice.js: the offers made are forgotten when this changes (Talk film finding 3)
    // M1 + M2 (prompts/NLP_GUIDED_CATEGORIES.md "Mobile test findings 2026-12-08"): the MAIN phrases a miss offers two at a time = the Menu opening round's items (the same items and lines; "yes" runs them as the chain does),
    //   and the escape that ends every miss walk: in a layer the way out ("Back to Menu?" / "Go back to <layer>?"), else "Do you want to start again?" (yes = reset + "Menu." + the opening round)
    function mainOffers() { if (wtOn()) return []; menuBuild(); return menuItems.filter(function (x) { return x !== 'menu last'; }); }
    function escape() { var lv = lvNow(); if (lv >= 2) return wayOut(lv, 'miss');
      return offerRun('start', msg('talk_start_again', null, 'Do you want to start again?'), async function (q) { await ask('reset'); log('§FIND_TALK start again'); return await ask('Menu'); }); }
    // framed(): a finger tap frames a NEW clash, so the offer a dead end left is stale and is dropped (P-WALK-THERE found it swallowing the walk-there offer, 2026-12-08)
    return { S: S, pendingWords: function (t) { return low(t) === OFFER_TERM ? ['yes', 'no', 'stop'] : ['yes', 'no']; }, mainOffers: mainOffers, escape: escape, walkAsk: function () { walkAsked = true; return WALK_TERM; }, walkClear: function () { walkAsked = false; }, flat: flat, followNow: followNow, ask: ask, contextKey: contextKey, sayOf: sayOf, typed: typed, choicesNow: choicesNow, consequenceOf: consequenceOf, gateName: gateName, listNow: listNow, momentNow: momentNow, offerOf: offerOf, offerNow: function () { return offerItem() !== null; }, walkDone: function () { if (pk.offers.length) { pickEnd('run-out'); return null; } if (menuOn) { menuOn = false; log('§FIND_TALK menu chain done'); return null; } if (pend) return null; var lv = lvNow(); return lv >= 2 ? wayOut(lv, 'run-out') : null; }, wayOut: function (why) { if (menuOn) return null; var lv = lvNow(); return lv >= 2 ? wayOut(lv, why || 'miss') : null; }, layers: function () { settle0(); return stack.map(function (f) { return Object.assign({}, f); }); }, walkStopped: function () { pickEnd('stop'); closeMenu(); }, menuNow: function () { return menuOn; }, closeMenu: closeMenu, restingNow: function () { return camQuiet; }, pickLine: function () { return pickOn() ? pickStepLine(o.pickNow()) : null; }, scanned: pickScanned, /* the walk's onStep (WHWalk.advance): the step line ONLY when the walk moved on by itself (start, a finger confirm), null when the step change came from a Talk turn (that turn says it; owner-decided 2026-12-09, NLP_GUIDED_CATEGORIES.md WAREHOUSE STREAM item 1) */ stepLine: function () { if (pk.talkStep && o.mut !== 'stepTwice') { log('§PICK_TALK step quiet (the Talk turn says it)'); return null; } var t = pickOn() ? pickStepLine(o.pickNow()) : null; return t && pk.phase === 'walk' ? t : null; }, pickPhase: function () { return pk.phase; }, walkingNow: function () { if (wtOn() || (o.walkGliding && o.walkGliding())) return 'walking'; if (moving()) return 'moving'; return pickOn() && !pk.offers.length && o.mut !== 'pickSilence' ? 'picking' : null; }, listJoined: function (r) { if (!r || !r.ok || running || wtOn() || o.mut === 'noJoin') return null; pend = null; menuOn = false; listOn = true; fseq++; lastAsked = { t: 'clash', key: null }; var nm = taskName('clash'); setLayer({ lv: 2, id: 'clash', name: nm }, 'menu clash'); setLayer({ lv: 3, id: 'clash-item', name: null, at: r.id }); var tx = nm + '. ' + r.text; log('§FIND_TALK clash joined (finger) rows=' + r.rows + ' framed=' + r.id + ' ' + JSON.stringify(tx)); return tx; }, /* P4: a finger-opened list enters the clash moment as clashTurn does */ /* Item 4a WHAT'S HERE: ONE turn at a scanned spot. h = { lead: [lines], clashes: [{ id, d, text }] nearest first, issues: n }. Clashes: the count, the nearest FRAMED + its line + the share question
         (armed = 'share': Share runs only on that yes); the rest wait for a "no" (cancelOf). Nothing here -> the lead alone (no question). */ here: function (h) { h = h || {}; var C = (h.clashes || []).slice(), n = C.length, ni = h.issues | 0, parts = (h.lead || []).slice();
        if (o.mut === 'farFirst') C.reverse(); hereQ = []; offAsk = null;
        C.forEach(function (c, i) { if (i) hereQ.push({ frame: c.id, text: c.text }); if (c.connect) hereQ.push(c.connect); }); (h.offers || []).forEach(function (x) { if (x) hereQ.push(x); });   /* Item 4b: per clash its connection offer; then the issue / bin offers */
        if (n) parts.push(n === 1 ? msg('here_clash_1', null, 'There is a clash here.') : msg('here_clash_n', { n: n }, 'There are {n} clashes here.'));
        if (ni) parts.push(ni === 1 ? msg('here_issue_1', null, 'There is an issue here.') : msg('here_issue_n', { n: ni }, 'There are {n} issues here.'));
        if (!n) { var hx = hereNext('start'); if (hx) parts.push(hx.text); log('§FIND_TALK here clashes=0 issues=' + ni + ' offers=' + (hx ? hereQ.length + 1 : 0)); return parts.length ? { text: parts.join(' '), confirm: hx ? hx.confirm : null } : null; }
        var f = o.listFrame ? o.listFrame(C[0].id) : null; parts.push((f && f.text) || C[0].text || ''); parts.push(msg('talk_share_clash', null, 'Do you want to share this clash?'));
        armed = 'share'; pend = null; log('§FIND_TALK here clashes=' + n + ' issues=' + ni + ' framed=' + C[0].id + ' waiting=' + (n - 1) + ' offers=' + hereQ.length);
        return { text: parts.join(' ').replace(/\s+/g, ' ').trim(), confirm: 'share', framed: C[0].id }; },
      arrived: function () { if (!wtOn()) return null; wt = false; readyAsked = false; pend = null; armed = 'share'; if (o.mut === 'shareNoAsk' && o.share) o.share(); log('§FIND_TALK walk-there arrived (moment ended, Share offered)'); return { text: msg('talk_at_clash', null, 'You are at the clash. Do you want to share this clash?'), confirm: 'share' }; }, /* P3: the arrival turn; "yes" = the voice's confirm -> runTerm('share') (armed: the question names Share) */ /* P1 (NLP_GUIDED_CATEGORIES.md "P1 build spec"): walking there / the view moving is not the person's silence */ stopIdle: function () { if (o.mut !== 'noStop') camStop('stop'); if (o.walkFreeStop) o.walkFreeStop('stop'); camFam = null; closeMenu(); }, tierNow: function () { return camOn() ? camFam : null; }, movingNow: function () { return !!moving() || !!(o.walkGliding && o.walkGliding()); }, framed: function () { fseq++; if (pend && o.mut !== 'pendSticks') { log('§FIND_TALK offer dropped by a new framing ' + JSON.stringify(pend.item)); pend = null; } if (listActive() && o.listAt) setLayer({ lv: 3, id: 'clash-item', name: null, at: o.listAt() }); }, OFFER_LINE: OFFER_LINE, cancelOf: cancelOf, READY_LINE: READY_LINE, MAP_LINE: MAP_LINE,  KEYS: KEYS, running: function () { return running > 0; }, termOf: termOf };
  }

  // ── the page part: the Talk pill, the sizes, the bands (browser only) ──
  var ICON_TALK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" /></svg>';
  var ICON_SPK_ON = '<svg class="on" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" /><path d="M16 9a5 5 0 0 1 0 6" /><path d="M19.364 18.364a9 9 0 0 0 0-12.728" /></svg>';
  var ICON_SPK_OFF = '<svg class="off" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z" /><path d="m16.5 14.5 5-5" /><path d="m16.5 9.5 5 5" /></svg>';
  var ICON_UP = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6" /></svg>';
  var ICON_DOWN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>';
  var ICON_AUDIO = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10v3" /><path d="M6 6v11" /><path d="M10 3v18" /><path d="M14 8v7" /><path d="M18 5v13" /><path d="M22 10v3" /></svg>';
  var CSS =
    '#find-talk-row{display:flex;align-items:center;gap:6px;padding:4px 10px}#find-talk-row[hidden]{display:none}' +
    '#find-talk-pill{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border:1px solid rgba(79,195,247,.4);border-radius:999px;background:rgba(10,10,30,.55);color:#4fc3f7;font:12px system-ui,sans-serif;cursor:pointer}' +
    '#find-talk-pill svg{width:14px;height:14px}#find-talk-pill .wave{display:inline-flex;align-items:center;gap:2px;height:16px}' +
    '#find-talk-pill .wave i{display:block;width:3px;height:16px;border-radius:2px;background:#8a949e;transform:scaleY(.2);will-change:transform}' +
    '#find-talk-pill.paused{opacity:.65;border-style:dashed}#find-talk-dot.paused{background:#ffb74d;border-style:dashed}#find-talk-pill.listening{border-color:#4fc3f7}#find-talk-pill.listening .wave i{background:#4fc3f7}#find-talk-spk{background:none;border:0;padding:0 0 0 4px;color:inherit;cursor:pointer;display:inline-flex}' +
    '#find-talk-spk .off{display:none}#find-talk-spk.mute .on{display:none}#find-talk-spk.mute .off{display:inline}' +
    '#find-talk-row .ft-size{background:none;border:1px solid rgba(255,255,255,.2);border-radius:6px;color:#ccc;cursor:pointer;padding:2px 5px;display:inline-flex}#find-talk-row .ft-size[hidden]{display:none}' +
    '#find-talk-float{position:fixed;top:54px;right:70px;z-index:210;display:none;border-radius:999px;background:rgba(10,10,30,.55);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.15)}' +
    '@media (max-width:600px){#find-talk-float{top:60px;right:8px}}' +
    '#find-talk-dot{position:fixed;top:54px;right:70px;z-index:210;display:none;width:12px;height:12px;border-radius:50%;background:#f44336;border:2px solid #fff;box-sizing:content-box;cursor:pointer;padding:0}' +
    '@media (max-width:600px){#find-talk-dot{top:60px;right:8px}}' +
    'body.find-talk-hold #find-talk-line{top:150px}' +   /* P-HOLD-DOT found the caption ON TOP of the hold button: the finger hit the line, not the dot */
    '#find-talk-dot.hold{z-index:212;width:auto;height:auto;min-width:44px;min-height:44px;padding:12px 18px;border-radius:24px;color:#fff;font:600 15px sans-serif;touch-action:none;user-select:none}' +
    '#find-talk-line{position:fixed;top:84px;right:70px;max-width:280px;z-index:211;padding:4px 10px;border-radius:10px;background:rgba(10,10,30,.8);color:#e8f4fb;font:12px system-ui,sans-serif;display:none}#find-talk-line.warn{color:#ffd180}' +
    '@media (max-width:600px){#find-talk-line{top:90px;right:8px}}' +
    '#find-panel.ft-folded{display:none !important}' +
    '.ft-band{display:inline-block;flex:0 0 auto;width:10px;height:10px;margin-right:6px;border-radius:3px;background:#c9d1d9;box-sizing:border-box;vertical-align:baseline}.ft-band.act{background:none;border:2px solid currentColor}.ft-band.none{background:none;border:1px dashed #8a949e}';

  function mount(A, panel, pane) {
    var W = root, D = W.document, TC = TCf(), T = A._askTalk; if (!T || !pane || D.getElementById('find-talk-row')) return false;
    var lineT = 0, eng = null, autoBusy = false, autoCancel = false, gestureArmed = false, BD = W.BimDecoder, store = W.localStorage, size = readSize(store), vc = null, loading = null, raf = 0, bandCache = {}, totalN = null, bandMs = 0, bandCount = 0, skipFirstOpen = size !== 'open';
    var st = D.createElement('style'); st.id = 'find-talk-style'; st.textContent = CSS; D.head.appendChild(st);
    var row = D.createElement('div'); row.id = 'find-talk-row';
    row.innerHTML = '<button type="button" id="find-talk-pill" title="Talk: ask Find by voice" aria-label="Talk">' + ICON_TALK +
      '<span class="wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><span id="find-talk-txt" data-trl="talk_pill">' + tr('talk_pill', 'Talk') + '</span><span id="find-talk-spk" role="button" aria-label="Speaker">' + ICON_SPK_ON + ICON_SPK_OFF + '</span></button>' +
      '<button type="button" class="ft-size" id="find-talk-s-pill" title="Fold Find to the Talk pill" aria-label="Fold to the Talk pill">' + ICON_DOWN + '</button>' +
      '<button type="button" class="ft-size" id="find-talk-s-open" title="Open Find" aria-label="Open Find">' + ICON_UP + '</button>' +
      '<button type="button" class="ft-size" id="find-talk-s-audio" title="Audio only: fold Find away, keep listening" aria-label="Audio only">' + ICON_AUDIO + '</button>';
    var flt = D.createElement('div'); flt.id = 'find-talk-float'; D.body.appendChild(flt);
    var dot = D.createElement('button'); dot.type = 'button'; dot.id = 'find-talk-dot'; dot.setAttribute('aria-label', 'Microphone on — tap to stop'); dot.title = 'Microphone on — tap to stop'; D.body.appendChild(dot);
    pane.insertBefore(row, pane.firstChild);
    var lineEl = D.createElement('div'); lineEl.id = 'find-talk-line'; lineEl.setAttribute('role', 'status'); lineEl.setAttribute('aria-live', 'polite'); D.body.appendChild(lineEl);   // NL_VOICE Part D D3 / D8: the line the voice speaks is shown here, in every size
    function showLine(e) { lineEl.textContent = e.text; lineEl.className = /^(miss|mic|silence)/.test(e.id) ? 'warn' : ''; lineEl.style.display = 'block'; console.log('§FIND_TALK line ' + JSON.stringify(e.text)); W.clearTimeout(lineT); lineT = W.setTimeout(function () { lineEl.style.display = 'none'; }, 12000); }
    var $ = function (id) { return D.getElementById(id); }, bars = [].slice.call(row.querySelectorAll('.wave i')), pill = $('find-talk-pill'), spkEl = $('find-talk-spk');
    var calm = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tr(key, dflt) { return typeof W._trl === 'function' ? W._trl(key, null, dflt) : dflt; }   // the viewer's AD_Message lookup (the English literal stays the default)
    var spk = function () { try { return W.localStorage.getItem('bim_nl_speaker_v1') !== 'off'; } catch (e) { return true; } };
    function paintSpk() { spkEl.classList.toggle('mute', !spk()); } paintSpk();
    function listening() { var s = vc && vc.state ? vc.state() : null; return !!(s && s.phase === 'listening'); }
    function audioSuspended() { return !!(eng && eng.audioState && eng.audioState() === 'suspended'); }   // a live mic stream whose AudioContext the browser keeps suspended until a gesture: the pill says so, never a fake "Listening"
    function paused() { var s = vc && vc.state ? vc.state() : null; return !!(s && s.phase === 'paused'); }   // another window of this origin is the listener (nl/voice.js §TALK_LISTENER)
    function justResumed() { var s = vc && vc.state ? vc.state() : null; return !!(s && s.justResumed); }   // the touch that resumed this window is the same touch whose click lands on the pill / dot: it must not toggle
    function panelShown() { return panel.style.display === 'block'; }
    // ── render: the ONE rule (visible) → the DOM ──
    var lastSig = '', mine = false, speakingNow = false;   // M7: the app is speaking -> the pill says "Hold to talk"
    function ensureOpen() { if (!panelShown() && typeof A.openFindPanel === 'function') A.openFindPanel(''); }
    if (typeof W.addEventListener === 'function') W.addEventListener('trl-ready', function () { render('locale'); });   // the pill's word is built by code: re-render it when the locale is (re)loaded (W-VIEWER-I18N wiring leak)
    function render(why) {
      var V = visible(size, listening(), panelShown(), A.askIsActive && A.askIsActive(), paused());
      panel.classList.toggle('ft-folded', size !== 'open'); if (size !== 'open' && panelShown()) { mine = true; panel.style.display = 'none'; mine = false; }   // folded = hidden by us (closeFindPanel is NOT called: Find's state is kept), so the toolbar's Find button opens it again in ONE click
      var inFloat = size === 'pill'; if (inFloat && row.parentNode !== flt) flt.appendChild(row); else if (!inFloat && row.parentNode !== pane) pane.insertBefore(row, pane.firstChild);
      flt.style.display = size === 'pill' ? 'block' : 'none'; row.hidden = size === 'audio';
      $('find-talk-s-pill').hidden = size !== 'open'; $('find-talk-s-open').hidden = size === 'open'; $('find-talk-s-audio').hidden = size === 'audio';
      dot.style.display = V.dot ? 'block' : 'none';
      // VOLUME + HOLD WHILE SPEAKING: with no pill on screen the dot is the control — while the app speaks it becomes a "Hold to talk" button
      var dh = !!(V.dot && speakingNow && listening()); if (dot.classList.contains('hold') !== dh) { dot.classList.toggle('hold', dh); D.body.classList.toggle('find-talk-hold', dh); dot.textContent = dh ? tr('talk_hold', 'Hold to talk') : ''; console.log('§FIND_TALK dot hold=' + (dh ? 1 : 0)); }
      var sig = size + '|' + V.panel + V.pill + V.dot; if (sig !== lastSig) { lastSig = sig; console.log('§FIND_TALK size ' + size + ' panel=' + (V.panel ? 1 : 0) + ' pill=' + (V.pill ? 1 : 0) + ' dot=' + (V.dot ? 1 : 0) + (why ? ' (' + why + ')' : '')); }
      pill.classList.toggle('listening', listening()); var pk = listening() ? (audioSuspended() ? ['talk_tap_to_start', 'Tap to start'] : speakingNow ? ['talk_hold', 'Hold to talk'] : ['talk_listening', 'Listening']) : paused() ? ['talk_paused', 'Paused'] : ['talk_pill', 'Talk']; $('find-talk-txt').textContent = tr(pk[0], pk[1]); $('find-talk-txt').setAttribute('data-trl', pk[0]);   /* the key it shows, so a language switch (viewer/locale_loader.js data-trl) re-translates the CURRENT word */ pill.classList.toggle('paused', paused()); pill.title = paused() ? tr('talk_paused_hint', 'Paused: another window is listening. Touch this window to talk.') : 'Talk: ask Find by voice'; dot.classList.toggle('paused', paused()); dot.setAttribute('aria-label', paused() ? tr('talk_paused_hint', 'Paused: another window is listening. Touch this window to talk.') : 'Microphone on — tap to stop'); dot.title = dot.getAttribute('aria-label');
      if (listening() && !raf) raf = W.requestAnimationFrame(wave);
    }
    function setSize(to, why) { if (SIZES.indexOf(to) < 0 || to === size) { render(why); return; } var from = size; size = to; writeSize(store, to); console.log('§FIND_TALK size ' + from + '→' + to + ' (' + (why || 'user') + ')'); lastSig = ''; render(why); }
    function wave(t) {   // the waveform runs ONLY while listening (the ERP's rule): compositor-only scaleY, steady bars under reduced motion
      raf = 0; if (!listening()) { bars.forEach(function (b) { b.style.transform = 'scaleY(.2)'; }); return; }
      var lv = vc.level ? vc.level() : null;
      bars.forEach(function (b, i) { var k = calm ? 0.55 : lv != null ? 0.15 + 0.85 * Math.min(1, lv) * (0.55 + 0.45 * Math.abs(Math.sin(t / 140 + i * 0.9))) : 0.25 + 0.55 * Math.abs(Math.sin(t / 220 + i * 0.8)); b.style.transform = 'scaleY(' + k.toFixed(3) + ')'; });
      raf = W.requestAnimationFrame(wave);
    }
    // ── the terms (list 2) over THIS building and scope: the decoder's own questions + the grammar sentences Find offers now + what the box lists + the keywords ──
    var termMemo = { key: null, dq: [] }, gram = [];
    function ctx() { return T.ctx(); }
    function dqTerms() {
      var c = ctx(); if (!c || !BD) return []; var key = A.activeBuilding + '|' + JSON.stringify(c.scope || null);
      if (termMemo.key !== key) { var t0 = Date.now(); termMemo = { key: key, dq: dqTermsOf(BD, c) }; console.log('§FIND_TALK terms dq=' + termMemo.dq.length + ' ms=' + (Date.now() - t0)); }
      return termMemo.dq;
    }
    // ── the categories + the push: Find's OWN data and Find's OWN handlers (no second selection path, no second push) ──
    var catMemo = { at: 0, list: [] };   // the two GROUP BY queries are read at most once per 1.5 s (flat() is asked many times per spoken turn); a changed building / a finished merge shows within that
    function catTerms() {
      if (Date.now() - catMemo.at > 1500) catMemo = { at: Date.now(), list: A.findCategories ? A.findCategories() : [] };
      var seen = {}; return catMemo.list.filter(function (c) { var k = low(c.label); if (seen[k]) return false; seen[k] = 1; return true; }).map(function (c) { return { t: c.label, cat: c }; });
    }
    function visibleNow(el) { return !!el && W.getComputedStyle(el).display !== 'none'; }
    function sel() { return A.findSelection ? A.findSelection() : { set: null, label: '' }; }
    // the › ERP button is sayable only while the bar shows it (the bar is up, the button's own label is its spoken name); while the "Push again?" prompt is up only its own answer is
    function erpTerms() {
      if ($('find-erp-again')) return [{ t: 'push again', act: true, erp: 'again' }];
      var bar = $('find-selected'), btn = $('find-erp-btn'), s0 = sel(); if (!visibleNow(bar) || !visibleNow(btn) || !s0.set || !s0.set.size) return [];
      var lab = String(btn.textContent || '').replace(/[^A-Za-z0-9 ]/g, '').trim(), out = []; if (!lab) return out;
      out.push({ t: 'send to ' + lab, act: true, erp: 'send' }); out.push({ t: lab, act: true, erp: 'send' }); return out;
    }
    // §G18 (8): the words that are ACTIONS of the viewer, not questions — "clash" (its own Clash Matrix) and "share" / "send" (the Share button; a FINAL step: the voice asks "Say yes to run Share")
    function actTerms() { return [{ t: 'clash', act: true, clash: true }, { t: 'share', act: true, share: true }, { t: 'send', act: true, share: true }]; }
    function termsNow() { return termsOf(dqTerms(), T.suggestions(), gram, catTerms().concat(erpTerms(), actTerms())); }
    function barNow() { var c = $('find-selected-cost'); return { text: ($('find-selected-text') || {}).textContent, cost: c && c.textContent, title: c && c.title }; }
    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    // say a category = A.findCategoryTap (the axis switch + NF._groupSelect: the code a finger tap runs); then wait for the NEW selection's cost to be FINAL on the bar (A.findSelection().ready)
    async function runCategory(cat) {
      var before = sel().set; if (!A.findCategoryTap(cat)) return null;
      var i = 0; for (; i < 60 && sel().set === before; i++) await wait(150);   // the drill's async step makes the NEW selection set (≤ 9 s)
      var s1 = sel(), fin = await Promise.race([s1.ready.then(function () { return true; }), wait(30000).then(function () { return false; })]);   // …then the bar's cost is FINAL (the precision is read once per currency: until then the bar shows every digit)
      var b2 = barNow(); if (!fin) b2.cost = '';   // still repainting after 30 s: say no cost rather than a transitional figure
      console.log('§FIND_TALK bar text=' + JSON.stringify(b2.text) + ' cost=' + JSON.stringify(b2.cost) + ' title=' + JSON.stringify(b2.title) + ' looks=' + i); return b2;
    }
    var PUSH_END = /^(Project Order: |Project Order not changed|Project Order push failed|Select something|Nothing costable|ERP push engine|ERP db unavailable|The ERP data is not on this device|ERP push module)/;
    // run the button's / the prompt's own handler by clicking it; resolve with what the PAGE then reports: the prompt (again), its status line (pushed | rejected), or a timeout
    function settle(act) {
      return new Promise(function (res) {
        var st = A.status, done = false, mo = null, iv = 0, tm = 0, late = null, cap = 0;   // late: after the 40 s answer "Please wait.", the page is still watched (≤ 5 min) and the result is reported LATE (wording review row 8)
        function stopAll() { if (mo) mo.disconnect(); clearInterval(iv); clearTimeout(tm); clearTimeout(cap); }
        function fin(r) { if (late) { var l = late; late = null; stopAll(); l(r); return; } if (done) return; done = true; stopAll(); res(r); }
        function dlg() { var d = $('find-erp-again'); if (!d) return null; var box = d.firstChild, t = box && box.firstChild; return { state: 'again', text: t ? t.textContent : 'Push again?' }; }   // the prompt's own title line
        function ended() { var t = st ? st.textContent : ''; if (!PUSH_END.test(t)) return; var ok = /^Project Order: /.test(t);
          wait(ok ? 400 : 0).then(function () { var t2 = st.textContent, lk = $('find-erp-open'), link = ok && lk && visibleNow(lk) ? String(lk.textContent).replace(/\s*\u2197\s*$/, '').trim() : '';
            fin({ state: ok ? 'pushed' : 'rejected', text: String(t2).replace(/\.$/, '').replace(/\s+·\s+/g, ', ') + (link ? '. Linked as ' + link + '.' : '.') }); }); }
        if (st && W.MutationObserver) { mo = new W.MutationObserver(ended); mo.observe(st, { childList: true, characterData: true, subtree: true }); }
        iv = setInterval(function () { var r = dlg(); if (r) fin(r); }, 150);
        tm = setTimeout(function () { if (done) return; done = true; res({ state: 'timeout', text: '', later: new Promise(function (lr) { late = lr; }) }); cap = setTimeout(function () { if (late) { var l = late; late = null; stopAll(); l(null); } }, 300000); }, 40000);
        act();
      });
    }
    function push() { return settle(function () { $('find-erp-btn').click(); }); }   // the button's own onclick → _pushToErp
    function pushAnswer(yes) { var b = $(yes ? 'find-erp-again-push' : 'find-erp-again-cancel'); if (!b) return Promise.resolve({ state: 'rejected', text: 'That question has closed.' }); return yes ? settle(function () { b.click(); }) : Promise.resolve(b.click()).then(function () { return { state: 'cancelled', text: '' }; }); }
    function refreshGrammar() { return A.askSuggest('').then(function (list) { gram = (list || []).filter(function (sg) { return !sg.dq; }); return list; }).catch(function () { return []; }); }
    function keyOfTerm(t) { try { var c = ctx(); return c && BD ? TC.setKey(BD.decode(t, c)) : null; } catch (e) { return null; } }
    // ── the bands on Find's rows: n = the elements the row's OWN decoded answer covers (talk_core.elementsOf, the NL map's rule), N = the building's total ──
    function total() { if (totalN == null || totalN.b !== A.activeBuilding) totalN = { b: A.activeBuilding, n: totalOf(ctx()) }; return totalN.n; }
    function bandKey(sg) { return JSON.stringify(T.scope()) + '|' + sg.text; }
    function countOf(sg) { return countOfTerm(BD, TC, function (q, p) { return A.db.exec(q, p || []); }, ctx(), sg.text); }
    A.askOnPreview = function (sg) {
      if (!sg || !sg.dq) return; var k = bandKey(sg); if (k in bandCache) return; var t0 = performance.now(), n = null;
      try { n = countOf(sg); } catch (e) { n = null; }
      bandCache[k] = bandOf(TC, n, total()); bandMs += performance.now() - t0; bandCount++;
      console.log('§FIND_TALK band ' + JSON.stringify(sg.text) + ' n=' + (n == null ? 'none' : n) + ' N=' + total() + ' hue=' + bandCache[k].hue);
    };
    A.askBand = function (sg) { if (!sg) return ''; if (sg.dq) return swatch('dq', bandCache[bandKey(sg)]); if (sg.tpl && sg.available) return swatch('act', null); return ''; };
    A._askBands = function () { return bandCache; };
    // ── the voice: fetched on the first pill tap (nl/voice.js, voice_vosk.js unchanged) ──
    function load(src) { return new Promise(function (res, rej) { var s = D.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error(src + ' not loaded')); }; D.head.appendChild(s); }); }
    function runTerm(t) { var x = F.termOf(t); return x && x.sg ? A.askRun(x.sg) : A.askRun({ tpl: 'dq', text: t, slots: { q: t }, available: true, dq: (x && x.dq) || 'count' }); }
    function showMenu() { setSize('open', 'menu'); ensureOpen(); if (A.askSetMode) A.askSetMode(true); }
    function hideMenu() { if (size === 'open') setSize('pill', 'menu-off'); }   // "off" / "close": the panel folds, the building is seen
    // the view is the person's to move: a phone, not walking (the phone's sensors drive it), not on a fly tour, not in the 2D plan
    function cameraReady() { return !!(W._caps && W._caps.phone && A.camMove && !A.walkModeActive && !A.flyActive && !(A._gridOverlayState && A._gridOverlayState.active)); }
    // Talk film finding 2: select + frame a spoken answer's set with the viewer's OWN path (A.findSelectSet = NF._drillSelect -> NF._zoomToGroup: the call a Type / Storey tap makes); logs the camera before and, once the fly has settled, after
    function camText() { var c = A.camera, t = A.controls && A.controls.target; return c ? [c.position.x, c.position.y, c.position.z].map(function (v) { return v.toFixed(2); }).join(',') + ' tgt=' + (t ? [t.x, t.y, t.z].map(function (v) { return v.toFixed(2); }).join(',') : '?') : 'no-camera'; }
    function frameSet(guids, label) {
      if (!A.findSelectSet) { console.log('§FIND_TALK frame skipped reason=no-findSelectSet'); return false; }
      var before = camText(), ok = A.findSelectSet(new Set(guids), label); console.log('§FIND_TALK frame start ' + JSON.stringify(label) + ' guids=' + guids.length + ' ok=' + ok + ' cam before=' + before);
      var last = null, still = 0, n = 0, iv = setInterval(function () { var now = camText(); n++; still = now === last ? still + 1 : 0; last = now; if (still >= 3 || n > 240) { clearInterval(iv); console.log('§FIND_TALK frame settled ' + JSON.stringify(label) + ' cam before=' + before + ' after=' + now + ' ticks=' + n); } }, 250);
      return ok;
    }
    // ── §G18 (8) the clash list = the viewer's OWN Clash Matrix (clash_matrix.js / measure.js); nothing here counts or judges a clash ──
    //   rows = the list's own [data-clash-idx] rows in DOM order, read NOW; framing = A._flyToClash (the row tap's own call); the current row = A._currentClashViewIdx (a finger tap sets it too)
    var clashSeen = null;   // the A._currentClashes array last framed by the voice: a DIFFERENT list (a finger opened another pair) restarts "next" at its first row
    // a FINGER tap on a clash row inside the clash moment re-offers "Do you want to walk there?" for that row (the voice's own framings offer through runTerm, so they are skipped here)
    var voiceFly = 0, fly0 = A._flyToClash;
    if (typeof fly0 === 'function' && !fly0._talkWrapped) { A._flyToClash = function () { var r = fly0.apply(this, arguments); if (!voiceFly) setTimeout(function () { if (vc && listening() && F.offerNow()) { F.framed(); console.log('§FIND_TALK offer after a row tap'); vc.walk(F.choicesNow(12)); } }, 0); return r; }; A._flyToClash._talkWrapped = true; }
    // P4 (prompts/NLP_GUIDED_CATEGORIES.md "P4 build spec"): a list revealed by a FINGER (not by clashOpen's own cell tap: voiceOpen) while Talk listens joins the clash moment: its first row is framed with the row tap's own call,
    //   the voice names the pair and the clash, then offers "Do you want to walk there?". Waits for the rows (the reveal fills the list after it returns).
    var voiceOpen = 0, rev0 = A._revealClashes;
    if (typeof rev0 === 'function' && !rev0._talkWrapped) { A._revealClashes = function () { var r = rev0.apply(this, arguments); if (!voiceOpen && vc && listening()) setTimeout(joinFinger, 0); return r; }; A._revealClashes._talkWrapped = true; }
    async function joinFinger() {
      for (var i = 0; i < 100 && !(A._clashListDiv && !A._clashListPending && clashRows().length); i++) await wait(100);
      var rows = clashRows(); if (!rows.length || voiceOpen || !vc || !listening() || clashSeen === A._currentClashes) return;
      var pr = String(A._currentClashPairLabel || '').split(' vs '), f = clashFrame(rows[0]); if (!f) return;
      var tx = F.listJoined({ ok: true, rows: rows.length, id: rows[0], text: (pr.length === 2 ? cap1(discWord(pr[0])) + ' and ' + discWord(pr[1]) + '. ' : '') + f.text }); if (!tx) return;
      Promise.resolve(vc.speak(tx)).then(function () { if (vc && listening()) vc.walk(F.choicesNow(12)); });
    }
    function clashRows() { var d = A._clashListDiv; if (!d || !d.isConnected) return []; return [].slice.call(d.querySelectorAll('[data-clash-idx]')).map(function (e) { return +e.getAttribute('data-clash-idx'); }); }
    function clashAt() { return A._currentClashes === clashSeen && typeof A._currentClashViewIdx === 'number' ? A._currentClashViewIdx : null; }
    function clsWord(c) { var w = String(c || '?').replace('StandardCase', ''); return BD && BD.humanClass ? BD.humanClass(w) : w.replace(/^Ifc/, ''); }
    function discWord(code) { var m = BD && BD.DISC_MAP || {}, k = Object.keys(m).filter(function (w) { return m[w] === code; })[0]; return k && k.length > 4 ? k : code; }   // a long word ("architecture") reads aloud; a short key ("mep") stays the code ("MEP")
    function clashFrame(id) {
      var c = (A._currentClashes || [])[id]; if (!c || !A._flyToClash) return null;
      clashSeen = A._currentClashes; voiceFly++; try { A._flyToClash(id); } finally { voiceFly--; }
      var rows = clashRows(), pos = rows.indexOf(id) + 1;
      return { id: id, pos: pos, of: rows.length, text: clashText(id) || ('Clash: ' + clsWord(c[2]) + ' and ' + clsWord(c[3]) + '.') };   // Item 4a: a clash framed off the list's page (WHAT'S HERE) still has its line
    }
    function clashText(id) { var c = (A._currentClashes || [])[id], rows = clashRows(), pos = rows.indexOf(id) + 1; return c && pos ? 'Clash ' + pos + ' of ' + rows.length + ': ' + clsWord(c[2]) + ' and ' + clsWord(c[3]) + '.' : null; }   // the row's line WITHOUT flying to it (a "Go back to clash analysis?" says where it is, the camera stays)
    async function clashOpen() {
      if (!A._loadClashRules || !A._showClashMatrix || !W._shortcuts || !W._shortcuts.c || !A._clashRuleFor || !A._countClashesRtree) return { ok: false, text: 'The clash matrix is not available here.' };
      if (!A._clashMatrixDiv) W._shortcuts.c();   // the Clash Matrix button's own fn (panels.js): loads the rules, opens the matrix
      for (var i = 0; i < 50 && !A._clashMatrixDiv; i++) await wait(100);
      if (!A._clashMatrixDiv) return { ok: false, text: String((A.status && A.status.textContent) || 'The clash matrix did not open.') };   // the viewer's own reason (2D mode, fewer than two disciplines)
      var rules = A._currentClashRules || A._clashRules, storey = A._currentClashStorey;
      try { await A._whenClashIndexReady('count', '*'); } catch (e) { return { ok: false, text: e.message }; }   // wording review row 11: no 180 s cap — the voice says "Please wait." (§TALK_WAIT), then the answer when the index is built (the wait always ends: built, or the builder's own error)
      var cells = [].slice.call(A._clashMatrixDiv.querySelectorAll('[data-pair]')), pick = null, scanned = 0;   // the matrix's cells in ITS order; the first whose pair has clashes (its own count)
      for (var k = 0; k < cells.length && !pick; k++) { var pr = String(cells[k].getAttribute('data-pair')).split('|'); if (!A._clashRuleFor(rules, pr[0], pr[1])) continue; scanned++;
        var n = A._countClashesRtree(storey, rules, pr[0], pr[1]); if (n > 0) pick = { cell: cells[k], a: pr[0], b: pr[1], n: n }; }
      if (!pick) { console.log('§FIND_TALK clash none scanned=' + scanned); return { ok: false, text: 'No clashes in this building.' }; }
      var label = pick.a + ' vs ' + pick.b;
      if (!(A._clashRevealActive && A._clashListDiv && A._currentClashPairLabel === label && clashRows().length)) {   // the pair's list is not on screen yet: tap its cell (a second tap on the SAME pair would page, so never re-tap)
        voiceOpen++; try { pick.cell.click();
        for (var j = 0; j < 1200 && !(A._currentClashPairLabel === label && A._clashListDiv && !A._clashListPending && clashRows().length); j++) await wait(100); } finally { voiceOpen--; }
      }
      var rows = clashRows(); if (!rows.length) return { ok: false, text: 'The clash list did not open.' };
      var f = clashFrame(rows[0]); if (A.peekClashList) A.peekClashList(); console.log('§FIND_TALK clash pair ' + label + ' count=' + pick.n + ' rows=' + rows.length + ' first=' + rows[0]);
      return f ? { ok: true, rows: rows.length, id: rows[0], pair: label, text: cap1(discWord(pick.a)) + ' and ' + discWord(pick.b) + '. ' + f.text } : { ok: false, listable: true, id: rows[0], text: 'The first clash could not be framed.' };   // the list IS up: the facade offers the next one
    }
    function cap1(t) { return String(t).charAt(0).toUpperCase() + String(t).slice(1); }
    function rowsOnScreen() { return (T.suggestions() || []).map(function (sg) { return { t: sg.text, ok: !!sg.available }; }); }   // Find's own question rows, in the order on screen (what a finger taps)
    function share() { if (!A.quickShare) return Promise.resolve({ ok: false, text: 'Share is not available here.' }); var clash = !!(A._currentClashes && A._currentClashes.length);
      Promise.resolve().then(function () { return A.quickShare(); }).catch(function (e) { console.log('§FIND_TALK share_err ' + e.message); });   // not awaited: the OS sheet stays open until the person is done
      return Promise.resolve({ ok: true, text: clash ? 'Sharing this clash.' : 'Sharing this view.' }); }
    // ── HUD Step 1d "walk there" (page part; the facade holds the moments). The SAME route as the Go there sheet (viewer/go_there.js A.goThereWalk: entranceRoute + route_line + #gothere-desc, now with its steps in text); walk
    //   mode started for it when it is not on (the route's entrance door, same baseline code); move / go = the Drive-Thru step; the wearer's yes = A.walkRecalibrate at the route's entrance. The glasses seam = A.hudDevice (viewer/hud_cue.js). ──
    async function walkThere() {
      var idx = clashAt(), c = idx != null ? (A._currentClashes || [])[idx] : null; if (!c) return { ok: false, why: 'no-clash' };   // the facade says it (wording review row 1)
      try { await A.lazy('gothere'); } catch (e) { return { ok: false, why: 'load', text: 'The route is not available here.' }; }
      var r = await A.goThereWalk(c); if (!r || !r.ok) return { ok: false, why: r && r.why };
      if (A.peekClashList) A.peekClashList();   // M15: walking there, the building is what is looked at
      // M13 (phone): the whole path first; the walk starts at the person's "yes" / "go"
      if (W._caps && W._caps.phone && !A.walkModeActive && A.goThereFrame && A.goThereFrame()) { A._walkThere.pending = true; return { ok: true, steps: r.steps.length }; }
      dropIn();
      return { ok: A.walkModeActive === true, why: A.walkModeActive ? null : 'no-walk', steps: r.steps.length };
    }
    function dropIn() {   // walk mode at the route's entrance door
      var w = A._walkThere; if (!w) return false; w.pending = false;
      if (!A.walkModeActive && typeof A.setWalkAnchor === 'function') { A.setWalkAnchor(); var e = w.entrance; if (A.walkModeActive && A.walkRecalibrate) A.walkRecalibrate({ x: e.x, y: e.y, z: e.z, facingDeg: e.facingDeg, door: e.guid, why: 'start' }); console.log('§WALK_THERE drop-in walk=' + !!A.walkModeActive); }
      return !!A.walkModeActive;
    }
    function walkStep() { if (A._walkThere && A._walkThere.pending) { dropIn(); return { steps: 0 }; } if (!A.walkModeActive) return { steps: 0 }; A.walkStepCount++; A.advanceWalkStep(); return { steps: A.walkStepCount }; }
    function recalibrate() { var w = A._walkThere; if (!w || !w.entrance || !A.walkRecalibrate) return { ok: false }; if (w.pending && !dropIn()) return { ok: false }; var e = w.entrance, out = A.walkRecalibrate({ x: e.x, y: e.y, z: e.z, facingDeg: e.facingDeg, door: e.guid, why: 'yes' });
      w.idx = 0; if (A.hudGoLive) A.hudGoLive('ready-yes'); if (A.hudCueReset) A.hudCueReset(); return { ok: !!out }; }
    // ── Menu opening round (page part; the facade holds the chain). The features are the rail's own registry (window._mainPillActions); "yes" runs the pill's OWN fn (A._pillRun), the same act as the finger tap ──
    function pillOf(id) { var acts = W._mainPillActions || []; for (var i = 0; i < acts.length; i++) if (acts[i].id === id) return acts[i]; return null; }
    function menuFeature(id) {
      var a = pillOf(id); if (!a || typeof a.fn !== 'function') return { ok: false, reason: 'not-registered' };
      if ((a.platform === 'mobile' && !W._isMobile) || (a.platform === 'desktop' && W._isMobile)) return { ok: false, reason: 'platform=' + a.platform };
      return { ok: true, name: a.name || id, consequence: a.consequence || 'safe' };
    }
    function menuRail() { return (A.railOnScreen ? A.railOnScreen() : []).map(function (a) { return { id: a.id, name: a.name || a.id, consequence: a.consequence || 'safe', members: A.railMembers ? A.railMembers(a.id) : [] }; }); }
    function menuRun(id) { if (id === 'find') { showMenu(); return { ok: true }; } if (A._pillRun) A._pillRun(id, 'menu'); return { ok: !!A._pillRun }; }   // via 'menu': a pill that loads a shard says why (SHARD)   // Find is already the Menu's own panel: kept open in Ask mode
    // ── PICK (page part): the pick walk's OWN state (viewer/wh_walk.js W = WHWalk._state); nothing about stock is decided here ──
    function pickW() { var WH = W.WHWalk; return WH && WH.isOpen && WH.isOpen() && WH._state && WH._state.steps && WH._state.steps.length ? WH : null; }
    var binMemo = null;
    function bins() {   // every bin of the model: guid == m_locator_id (the walk's data gate), its centre and its spoken name (the locator value before " [warehouse]")
      if (binMemo) return binMemo; binMemo = {};
      try { (A.dbQuery("SELECT m.guid, m.element_name, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcBuildingElementProxy'") || []).forEach(function (r) {
        binMemo[String(r[0])] = { id: String(r[0]), name: String(r[1] || r[0]).replace(/\s*\[.*\]\s*$/, ''), x: +r[2], y: +r[3], z: +r[4] }; }); } catch (e) { console.log('§PICK_BINS err ' + e.message); }
      return binMemo;
    }
    function binName(S, id) { return (S.locVal && S.locVal[id]) || (bins()[String(id)] || {}).name || String(id); }
    function pickNow() {
      var WH = pickW(); if (!WH) return null; var S = WH._state, s = S.steps[S.idx];
      if (!s) { var n = 0; (S.done || []).forEach(function (d) { if (d && !d.skipped && d.qty > 0) n++; }); return { done: true, picked: n, of: S.steps.length, status: S.doc && S.doc.docStatus }; }
      var tgt = String(s.m_locator_id);
      return { step: { i: S.idx, of: S.steps.length, bin: tgt, binName: binName(S, tgt), qty: Number(s.line.qty), product: (S.names && S.names[s.line.m_product_id]) || ('#' + s.line.m_product_id), scan: !!bins()[tgt] }, along: pickAlong(S.steps, S.idx, bins(), A._pickAnchor, function (id) { return binName(S, id); }) };
    }
    function pickAnchor(id) { A._pickAnchor = String(id); var b = bins()[String(id)]; A._pickAnchorPos = b ? { x: b.x, y: b.y, z: b.z } : null; console.log('§PICK_ANCHOR set bin=' + id + ' pos=' + JSON.stringify(A._pickAnchorPos)); }
    function pickMatch() { var WH = pickW(); if (!WH) return false; var S = WH._state, s = S.steps[S.idx]; return !!(s && WH.scanInput(String(s.m_locator_id), 'voice-check')); }   // the walk's ONE gate
    async function pickConfirm(q) { var WH = pickW(); if (!WH) return false; if (WH.setQty) WH.setQty(q); await WH.confirmQty(); var S = WH._state;
      if (S.idx >= S.steps.length) for (var i = 0; i < 30 && !(S.doc && (S.doc.docStatus === 'CO' || S.doc.reported)); i++) await wait(100);   // the last pick: the walk completes the shipment (POS: CO) or queues the pick report (mission: reported) by itself (async)
      return true; }
    A._pickCue = function () { var P = pickNow(); return P && P.step ? { step: P.step, bins: bins(), anchor: A._pickAnchor || null } : null; };   // the arrow's pick rule (viewer/hud_cue.js pickTarget): the bin, from the last confirmed bin
    function pickDistance() { var P = pickNow(), B = bins(), a = A._pickAnchorPos, t = P && P.step ? B[P.step.bin] : null; return a && t ? Math.round(Math.hypot(t.x - a.x, t.y - a.y)) : null; }
    var walkCb = null;   // the walk module's answer callback while its "Leave walk mode?" gate is up
    // P2 (prompts/NLP_GUIDED_CATEGORIES.md "P2 build spec"): on a phone, a voice command that ACTS folds the rail and its open drawers first (A.foldRail), then runs. One wrapper over the page hooks the facade calls.
    var FOLD_HOOKS = ['run', 'runCategory', 'select', 'listOpen', 'listFrame', 'camera', 'walkThere', 'walkStep', 'walkFree', 'menuRun', 'share'];
    // FREE WALK actions = viewer/walk.js's own Drive-Thru (tap = one step, hold = a step every 150 ms); a turn = 30° about the world up (desktop walk only)
    var _glide = null;
    function walkFreeStop(why) { if (!_glide) return; clearInterval(_glide.iv); W.removeEventListener('pointerdown', _glide.touch, true); console.log('§FREE_WALK glide end why=' + why + ' steps=' + _glide.n); _glide = null; }
    function walkFree(kind, d) {
      if (!A.walkModeActive) return false;
      if (kind === 'step') { walkFreeStop('step'); A.walkStepCount++; A.advanceWalkStep(); if (A.markDirty) A.markDirty(); return true; }
      if (kind === 'turn') { walkFreeStop('turn'); A.camera.rotateOnWorldAxis(new W.THREE.Vector3(0, 1, 0), -d * Math.PI / 6); if (A.markDirty) A.markDirty(); return true; }
      if (kind === 'glide') { if (_glide) return true; var g = _glide = { n: 0, t0: Date.now(), touch: function () { walkFreeStop('touch'); } };
        W.addEventListener('pointerdown', g.touch, true);
        g.iv = setInterval(function () { if (_glide !== g) return; if (!A.walkModeActive) return walkFreeStop('walk-off'); if (Date.now() - g.t0 > 60000) return walkFreeStop('time');
          g.n++; A.walkStepCount++; A.advanceWalkStep(); if (A.markDirty) A.markDirty(); }, 150);
        return true; }
      return false;
    }
    function voiceFolds(po) {
      FOLD_HOOKS.forEach(function (k) { var f = po[k]; if (typeof f !== 'function') return;
        po[k] = function () { if (W._caps && W._caps.phone && A.foldRail) A.foldRail('voice-' + k); return f.apply(this, arguments); }; });
      return po;
    }
    var F = facade(voiceFolds({ hereAsk: function (t, term) { setTimeout(function () { var ok = !!(vc && listening() && spk() && vc.confirmAsk(term || 'share', t)); console.log('§WHATS_HERE_SAY next spoken=' + ok + ' confirm=' + (term || 'share') + ' ' + JSON.stringify(t)); }, 0); },   /* Item 4a/4b: what the spot offers next after a "no" */
      hereDoc: function (d) { if (typeof A._hereDoc === 'function') A._hereDoc(d); }, hereShow: function (s) { if (typeof A._stopWorkShow === 'function') A._stopWorkShow(s); },   /* Item 5: a yes at a stop -> the discipline shown (whats_here.js) */   /* Item 4b: a "yes" to "Is that the one?" -> the card + the glasses (whats_here.js) */
      walkModeOn: function () { return !!A.walkModeActive; }, walkCanTurn: function () { return !!A.walkModeActive && !A._walkDeviceEvent; },
      walkFree: walkFree, walkFreeStop: walkFreeStop, walkGliding: function () { return !!_glide; },
      camera: function (f, d) { return A.camMove(f, d); }, cameraMoving: function () { return A.camMoving ? A.camMoving() : null; }, cameraStop: function (why) { if (A.camMoveStop) A.camMoveStop(why); }, cameraReady: cameraReady, hideMenu: hideMenu, terms: termsNow, run: runTerm, runCategory: runCategory, select: frameSet, listOpen: clashOpen, listRows: clashRows, listAt: clashAt, listFrame: clashFrame, listText: clashText, sayLater: function (t) { return A.talkSay ? A.talkSay(t) : false; }, rowsOnScreen: rowsOnScreen, share: share, pickNow: pickNow, pickAnchor: pickAnchor, pickMatch: pickMatch, pickConfirm: pickConfirm, pickDistance: pickDistance, walkThere: walkThere, walkStep: walkStep, menuFeature: menuFeature, menuRail: menuRail, menuRun: menuRun, msg: function (k, repl, d) { return typeof W._trl === 'function' ? W._trl(k, repl, d) : null; }, recalibrate: recalibrate, glasses: function () { return !!A.hudDevice; }, walkThereOn: function () { return !!(A._walkThere && (A.walkModeActive || A._walkThere.pending)); }, walkPending: function () { return !!(A._walkThere && A._walkThere.pending && !A.walkModeActive); }, followTerms: function (plan) { return followTermsOf(BD, ctx(), plan); }, forget: function () { if (T.forget) T.forget(); }, contextKey: function () { return JSON.stringify([A.activeBuilding, T.scope()]); }, push: push, pushAnswer: pushAnswer, walkAnswer: function (yes) { var cb = walkCb; walkCb = null; if (cb) cb(yes); }, keyOf: keyOfTerm, showMenu: showMenu, log: function (s) { console.log(s); },
      clear: function () { var c = $('find-ask-clear'); if (c) c.click(); var nm = $('find-name'); if (nm) nm.value = ''; },
      close: function () { if (vc) vc.stop('closing'); setTimeout(function () { try { W.close(); } catch (e) { /* refused */ } setTimeout(function () { if (!W.closed) W.location.replace('../nl/closed.html'); }, 400); }, 2200); } }));   // 'closing': its own line, no "Tap Talk" hint (NL_VOICE D8)
    W.__findTalk = { facade: F, voice: function () { return vc; }, size: function () { return size; }, setSize: setSize, visible: function () { return visible(size, listening(), panelShown(), A.askIsActive && A.askIsActive(), paused()); }, bands: function () { return bandCache; }, total: total };
    function ensure() {
      if (vc) return Promise.resolve(vc);
      var test = W.__findTalkTest || null;   // the documented test seam: a stub engine + a recording speaker (a headless browser has no recogniser) — never set in production
      return loading || (loading = (W.NLVoice ? Promise.resolve() : load('../nl/voice.js').then(function () { return load('../nl/voice_vosk.js'); })).then(function () {
        var V = W.NLVoice, VK = W.NLVoiceVosk, d = V.detect(W), useVosk = !test && VK && VK.conf(W).modelUrl;
        var engine = test && test.engine ? test.engine : useVosk ? VK.create({ window: W, spoken: V.spoken, log: function (s) { console.log(s); }, consent: function (x) { return Promise.resolve(W.confirm('Voice needs a one-time download of the English speech model (' + x.size + '). It is kept in this browser, so voice then works offline. Download now?')); } }) : null;
        eng = engine;
        var sp = test && test.say ? test.say : V.speakWith(W, { log: function (s) { console.log(s); } });   // NL_VOICE Part D D4 (volume + speed per device) + D7 (sp.cancel cuts the speech)
        vc = V.create({ core: F, engine: engine, preferNative: !test, SR: d.SR, SRPhrase: d.SRPhrase, say: sp, cancelSpeech: sp.cancel, canSpeak: spk, walkWhen: function () { return walkWhen(size, spk()); },
          walkWait: test && test.walkWait, waitMs: test && test.waitMs, waitLine: tr('talk_please_wait', 'Please wait.'), log: function (s) { console.log(s); }, ask: function (t) { return F.ask(t); },
          unfold: function (t) { var nm = $('find-name'); if (nm && A.askIsActive && A.askIsActive()) { nm.value = t; nm.dispatchEvent(new W.Event('input', { bubbles: true })); } },   // Find's OWN list narrows live (one list-1 implementation)
          onState: function (e) { if (e && (e.kind === 'mic-off' || e.kind === 'off' || e.kind === 'paused') && A.camMoveStop) A.camMoveStop('mic');   // no ear, no motion
          if (e && e.kind === 'speaking') { speakingNow = !!e.on; pill.classList.toggle('speaking', speakingNow); } if (e && e.kind === 'line') showLine(e); if (e && e.kind === 'mic-off' && size === 'audio') setSize('pill', 'mic-off');   // D8: audio-only folds back to the Talk pill FIRST, so "Tap Talk" points at something visible
            render('voice'); } });
        attachHold(); console.log('§FIND_TALK voice ready engine=' + (engine ? (test ? 'test' : 'vosk') : 'webspeech')); return vc; }));
    }
    // Augmented Display finding 1: the walk module's yes/no (A.leaveWalkMode) is SPOKEN and answered by the voice's own gate while the mic is on (false = not listening: the dialog alone)
    A.talkAskYesNo = function (line, cb) { if (!vc || !listening()) return false; walkCb = cb; var ok = vc.confirmAsk(F.walkAsk(), line); if (!ok) { walkCb = null; F.walkClear(); } return ok; };
    A.talkClearYesNo = function () { if (vc && walkCb) { walkCb = null; F.walkClear(); vc.confirmClear(WALK_TERM); } };
    // Augmented Display finding 3: an end-of-push line spoken in the app's own voice (the walk's offline line) — only while listening
    // P3 (prompts/NLP_GUIDED_CATEGORIES.md "P3 build spec"): the cue (viewer/hud_cue.js) reports the steps passed and the arrival; the voice says them while it listens with the speaker on
    A._walkThereStep = function (lines) { var ok = A.talkSay ? A.talkSay(lines.join(' ')) : false; console.log('§WALK_THERE_SAY spoken=' + ok + ' ' + JSON.stringify(lines)); };
    // Item 4a WHAT'S HERE (viewer/whats_here.js gathers; the facade builds ONE turn): with a clash, the turn ends on the yes-gate (Share runs only on that yes); without, it is said as a line. Returns the turn.
    A._hereTalk = function (h) { var t = F.here(h); if (!t) return null; var ok = t.confirm ? !!(vc && listening() && spk() && vc.confirmAsk(t.confirm, t.text)) : !!(A.talkSay && A.talkSay(t.text));
      console.log('§WHATS_HERE_SAY spoken=' + ok + ' confirm=' + (t.confirm || '') + ' ' + JSON.stringify(t.text)); return t; };
    A._walkThereArrived = function () { var t = F.arrived(); if (!t) return; var ok = !!(vc && listening() && spk() && vc.confirmAsk(t.confirm, t.text)); console.log('§WALK_THERE_ARRIVED spoken=' + ok + ' ' + JSON.stringify(t.text)); };
    A._pickOnStep = function () { var t = F.stepLine(); if (t) { var ok = A.talkSay ? A.talkSay(t) : false; console.log('§PICK_TALK step spoken=' + ok + ' ' + JSON.stringify(t)); } };   // PICK: the step line when the walk moves on by itself (start, a finger confirm); quiet when a Talk turn moved it (F.stepLine)
    // QR SIGNPOST at the pick (WAREHOUSE STREAM item 3): the walk's gate tells Talk what a scan / typed code was (wh_walk.js scanInput -> onScan); the ONE anchor moves here (pickAnchor), the voice says it
    A._pickOnScan = function (ev) { var r = F.scanned(ev); console.log('§PICK_SCAN kind=' + (ev && ev.kind) + ' bin=' + (ev && ev.bin || '') + ' via=' + (ev && ev.via) + ' said=' + JSON.stringify(r && r.text));
      if (!r || !vc || !listening() || !spk()) return; Promise.resolve(vc.speak(r.text)).then(function () { if (r.offers) vc.walk(F.choicesNow(12)); }); };
    if (W.WHWalk) { W.WHWalk.onStep = A._pickOnStep; W.WHWalk.onScan = A._pickOnScan; }   // SHARD: the walk is a lazy row; when it loads after this mount, its row's init hands it A._pickOnStep (viewer/main.js `warehouse`)
    A.talkSay = function (text) { if (vc && listening() && spk() && !F.running()) { vc.speak(text); return true; } return false; };
    function attachHold() { if (!pill.__hold && W.NLVoice && W.NLVoice.holdToTalk) pill.__hold = W.NLVoice.holdToTalk(pill, { get: function () { return vc; }, ensure: ensure });
      if (!dot.__hold && W.NLVoice && W.NLVoice.holdToTalk) dot.__hold = W.NLVoice.holdToTalk(dot, { get: function () { return vc; }, ensure: ensure }); }   // the dot too: barge-in with no pill on screen   // NL_VOICE Part D D7: press cuts the speech, hold listens, release sends
    spkEl.addEventListener('click', function (e) { e.stopPropagation(); try { W.localStorage.setItem('bim_nl_speaker_v1', spk() ? 'off' : 'on'); } catch (x) { /* private mode */ } paintSpk(); if (vc && !spk()) vc.walk([]); });
    pill.addEventListener('click', function () { if (justResumed()) { console.log('§TALK_LISTENER pill touch resumed this window: no toggle'); return; } if (autoBusy) { autoCancel = true; writeOn(store, false); console.log('§TALK_DEFAULT tap while the automatic start runs -> off (remembered)'); return; } ensure().then(function (v) { var on = listening(); console.log('§FIND_TALK pill tap -> ' + (on ? 'stop' : 'start')); writeOn(store, !on); console.log('§TALK_DEFAULT remembered ' + (on ? 'off' : 'on')); return Promise.resolve(on ? v.stop() : v.start()).then(function () { render('tap'); }, function () { render('tap'); }); }).catch(function (e) { console.log('§FIND_TALK voice_err ' + e.message); }); });
    dot.addEventListener('click', function () { if (paused() || justResumed()) { console.log('§TALK_LISTENER dot touch resumed this window: no stop'); return; } console.log('§FIND_TALK dot tap -> stop'); writeOn(store, false); console.log('§TALK_DEFAULT remembered off'); if (vc) vc.stop(); render('dot'); });
    $('find-talk-s-pill').addEventListener('click', function () { setSize('pill', 'user'); });
    $('find-talk-s-open').addEventListener('click', function () { setSize('open', 'user'); ensureOpen(); });
    $('find-talk-s-audio').addEventListener('click', function () { setSize('audio', 'user'); });
    // a question TYPED or TAPPED in Find while the pill is Listening is spoken (not the voice's own run — voice.js speaks that reply itself)
    A.askOnAnswer = function (ans, sent) { if (F.running()) return; var r = F.typed(sent && sent.text, { listening: !!vc && listening(), speaker: spk() }, ans); if (r && r.spoken && vc) vc.speak(r.text); };
    // the panel / Ask mode changing re-renders; an explicit open of Find while folded restores it (the first open after mount keeps the remembered size)
    var wasShown = panelShown();
    if (W.MutationObserver) { var mo = new W.MutationObserver(function () { var s = panelShown(); if (mine) return; if (s && !wasShown && size !== 'open') { if (skipFirstOpen) skipFirstOpen = false; else setSize('open', 'find-opened'); } render('observe'); wasShown = panelShown(); });
      mo.observe(panel, { attributes: true, attributeFilter: ['style', 'class'] }); mo.observe(pane, { attributes: true, attributeFilter: ['style'] }); }
    // §TALK_DEFAULT: on a phone Talk starts by itself once Find's terms are mined (`ready`), through the SAME path as a pill tap (ensure -> start: the model's consent `W.confirm` and the mic permission are unchanged, never auto-accepted).
    //   Browser limits: getUserMedia and the model download need the person's answer (a prompt), not a gesture; an AudioContext created with no user activation is `suspended` and speech is refused until the person has touched the page —
    //   then ONE capture-phase listener on the first pointerdown / keydown anywhere resumes the context and primes speech (not a pill tap: it writes nothing).
    function armGesture(why) {
      if (gestureArmed) return; gestureArmed = true; console.log('§TALK_DEFAULT gesture=needed why=' + why);
      var go = function () { W.removeEventListener('pointerdown', go, true); W.removeEventListener('keydown', go, true); gestureArmed = false;
        Promise.resolve(eng && eng.resume ? eng.resume() : null).then(function () { try { var ss = W.speechSynthesis, U = W.SpeechSynthesisUtterance; if (ss && U) { var u = new U(' '); u.volume = 0; ss.speak(u); } } catch (e) { /* no speech */ }
          console.log('§TALK_DEFAULT gesture=resume audio=' + (eng && eng.audioState ? eng.audioState() : 'n/a')); render('gesture'); }, function () { render('gesture'); }); };
      W.addEventListener('pointerdown', go, true); W.addEventListener('keydown', go, true); }
    function autoStart() {
      var plan = autoPlan(W._caps, store), ua = W.navigator && W.navigator.userActivation ? W.navigator.userActivation.hasBeenActive : null;
      console.log('§TALK_DEFAULT auto=' + plan.auto + ' why=' + plan.why + ' phone=' + plan.phone + ' stored=' + (plan.stored || 'none') + ' userActive=' + ua);
      if (!plan.auto) return; autoBusy = true; var t0 = Date.now();
      ensure().then(function (v) { return v.start(); }).then(function (ok) {
        autoBusy = false; var st = vc && vc.state ? vc.state() : {};
        console.log('§TALK_DEFAULT result=' + (ok ? 'listening' : 'off:' + (st.reason || 'unknown')) + ' ms=' + (Date.now() - t0) + ' audio=' + (eng && eng.audioState ? eng.audioState() : 'n/a'));
        if (autoCancel) { autoCancel = false; if (ok && vc) vc.stop('tap'); render('auto-cancel'); return; }
        if (!ok) writeBlock(store, st.reason || 'failed');
        else { var uaNow = W.navigator && W.navigator.userActivation ? W.navigator.userActivation.hasBeenActive : null; if (audioSuspended() || uaNow === false) armGesture(audioSuspended() ? 'audio-suspended' : 'no-user-activation'); }
        render('auto'); }).catch(function (e) { autoBusy = false; writeBlock(store, e && e.message || 'error'); console.log('§TALK_DEFAULT result=error ' + (e && e.message)); });
    }
    refreshGrammar().then(function () { console.log('§FIND_TALK ready terms=' + termsNow().length + ' size=' + size); render('mount'); autoStart(); });
    render('mount'); return true;
  }
  var api = { pickAlong: pickAlong, barSentence: barSentence, countOfTerm: countOfTerm, dqTermsOf: dqTermsOf, followTermsOf: followTermsOf, termsOf: termsOf, facade: facade, mount: mount, visible: visible, walkWhen: walkWhen, bandOf: bandOf, totalOf: totalOf, swatch: swatch, readSize: readSize, writeSize: writeSize, autoPlan: autoPlan, readOn: readOn, writeOn: writeOn, ON_KEY: ON_KEY, BLOCK_KEY: BLOCK_KEY, SIZES: SIZES, SIZE_KEY: SIZE_KEY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FindTalk = api;
})(typeof window !== 'undefined' ? window : null);
