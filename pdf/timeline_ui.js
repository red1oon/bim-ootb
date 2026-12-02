// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// timeline_ui.js - the SCREEN of the history scrubber (bim-compiler prompts/PDF_EDITING_BASICS.md F4.2 R1-R13): a vertical timeline on the right border of the side panel, one tick per entry of the file's own history,
//   a handle to drag (or the arrow keys), and the document AS IT WAS at that step drawn read-only over the pages. NO PDF code here: the engine is pdf/timeline.js; this file is DOM, pointer events and the host's own
//   swapTo / pushUndo / showHistory / buildLayer (index.html), so a restore is undone, recorded and saved like any other change. Nothing is written to the open file while scrubbing.
// attach(host) with host = { S, swapTo, pushUndo, stat, showHistory, buildLayer, undoButtons }   refresh() (history changed)   reset() (file closed)   undoRedo(dir, u)   state()
(function (root, factory) { root.TimelineUI = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var H = null, T = null, SHx = null, E = null, A = null, SRC = null, V = null, C = null, running = false, want = null, winEnd = null, hoverT = 0, MAXW = 80, mounted = false;
  var CSS = '' +   // NO rule on <main>: giving it a position moved the marks panel's own absolutely placed parts (W-MARKS-PAGES-PAGE); the strip, card and banner are fixed and placed from the panel's and the pages' own rectangles (place())
    '#tl{position:fixed;width:22px;z-index:8;display:flex;flex-direction:column;align-items:stretch;background:var(--panel);border-left:1px solid var(--line);user-select:none;-webkit-user-select:none}' +
    '#tl .tl-more{font-size:10px;line-height:1.1;min-height:20px;padding:1px 0;border:0;border-radius:0;background:transparent;color:var(--accent);cursor:pointer}' +
    '#tl .tl-track{position:relative;flex:1 1 auto;min-height:0;overflow:hidden;touch-action:none}' +
    '#tl .tl-line{position:absolute;left:10px;width:2px;top:0;background:var(--line)}' +
    '#tl .tl-t{position:absolute;left:2px;right:2px;height:10px;margin-top:-5px;padding:0;border:0;border-radius:0;min-height:0;background:transparent;cursor:pointer}' +
    '#tl .tl-t::after{content:"";position:absolute;left:3px;right:3px;top:4px;height:2px;background:var(--mute)}' +
    '#tl .tl-t.chg::after{background:var(--ink)}#tl .tl-t.start::after{background:#2b8a3e;height:3px;top:3px}#tl .tl-t.brk::after{background:#c92a2a;height:4px;top:3px}#tl .tl-t.merge::after{background:#7048e8;height:3px;top:3px}#tl .tl-t.rest::after{background:#1769e0;height:3px;top:3px}' +
    '#tl .tl-t.np::before{content:"";position:absolute;left:0;top:0;width:3px;height:10px;background:#d9480f}#tl .tl-t.bad::after{background:#c92a2a;opacity:.5}' +
    '#tl .tl-t.now::after{background:var(--accent)}#tl .tl-t:focus-visible,#tl .tl-h:focus-visible{outline:2px solid var(--accent)}' +
    '#tl .tl-h{position:absolute;left:0;right:0;height:12px;margin-top:-6px;border:2px solid var(--accent);border-radius:3px;background:#fff;box-sizing:border-box;cursor:grab;touch-action:none;z-index:2}' +
    '#tl-card{position:fixed;z-index:40;max-width:340px;padding:6px 9px;background:var(--panel);border:1px solid var(--line);border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.18);font-size:12px;line-height:1.35;pointer-events:none}' +
    '#tl-card .w{color:var(--ink);font-weight:600}#tl-card .m{color:var(--mute)}#tl-card .b{color:#c92a2a}' +
    '#tl-banner{position:fixed;z-index:30;box-sizing:border-box;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:6px 10px;background:#fff8db;border-bottom:1px solid #e0c36a;font-size:13px}' +
    '#tl-banner .tl-say{font-weight:600}#tl-banner .tl-who{color:#665}#tl-banner button{min-height:28px;padding:2px 10px}' +
    '#tl-none{position:fixed;box-sizing:border-box;z-index:25;overflow:auto;padding:30px 24px;background:rgba(238,240,243,.97);color:var(--ink);font-size:15px;line-height:1.5}' +
    '.pg .tl-prev{position:absolute;left:0;top:0;width:100%;height:100%;z-index:9;background:#fff}.pg .tl-hl{position:absolute;z-index:10;border:2px solid #e8590c;background:rgba(232,89,12,.12);box-sizing:border-box;pointer-events:none}' +
    'body.tl-viewing .el-layer,body.tl-viewing .ff-layer,body.tl-viewing .pic-sel,body.tl-viewing .codehit,body.tl-viewing .el-ed{visibility:hidden}' +
    'body.tl-viewing #b-org,body.tl-viewing #b-undo,body.tl-viewing #b-redo,body.tl-viewing #b-pdf,body.tl-viewing #b-xlsx,body.tl-viewing #b-mark,body.tl-viewing #at-btn{pointer-events:none;opacity:.45}' +
    'main:has(> #tl) aside{padding-right:30px}' +
    '@media (max-width:760px){#tl,#tl-card,#tl-banner,#tl-none{display:none!important}main:has(> #tl) aside{padding-right:8px}}';
  // fixed boxes, placed from the side panel's and the pages' own rectangles
  function place() {
    var a = document.querySelector('aside'), pg = $('pages'); if (!a || !pg) return; var ar = a.getBoundingClientRect(), pr = pg.getBoundingClientRect(), tl = $('tl'), b = $('tl-banner'), n = $('tl-none'), bh = b ? b.offsetHeight : 0;
    if (tl) { tl.style.left = (ar.right - 22) + 'px'; tl.style.top = ar.top + 'px'; tl.style.height = ar.height + 'px'; }
    if (b) { b.style.left = pr.left + 'px'; b.style.top = pr.top + 'px'; b.style.width = pr.width + 'px'; }
    if (n) { n.style.left = pr.left + 'px'; n.style.top = (pr.top + bh) + 'px'; n.style.width = pr.width + 'px'; n.style.height = Math.max(0, pr.height - bh) + 'px'; }
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function $(id) { return document.getElementById(id); }
  function log(s) { console.log(s); }
  function heap() { return performance && performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1; }
  function when(at) { return String(at).slice(0, 16).replace('T', ' ') + ' UTC'; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function attach(host) {
    H = host; var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    T = PdfTimeline.make({ PW: PdfWrite, PA: PdfAddText, PP: PdfPictures, PF: PdfForms, RR: ReportReader, EL: EditLayer, PO: PdfOpen, PH: PdfHistory, SH: SheetHistory, pdfjs: pdfjsLib }); SHx = SheetHistory;
    document.addEventListener('keydown', function (e) { if (V && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); back('esc'); } }, true);
    window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(function () { place(); if (V && V.ok) { watch(); } if (SRC) build(); }, 300); });
  }
  var rzT = 0;

  // ───────── what the strip lists (R1, R4) ─────────
  function source() {
    var S = H.S; if (!S.info) return null;
    if (S.history.length) return { entries: S.history, mode: 'ok', brokenAt: null, note: null };
    var c = S.check; if (!c) return null;
    if (c.state === 'broken' && S.info.history && S.info.history.length) {
      var es = S.info.history.map(function (l, i) { try { return JSON.parse(l); } catch (e) { return { seq: i + 1, actor: '(unreadable line)', at: '', meta: {}, payload: { ops: [] }, hash: 'x' + i }; } });
      return { entries: es, mode: 'broken', brokenAt: c.brokenAt, note: 'The history carried in this file does not verify: entry ' + c.brokenAt + ' of ' + c.entries + ' (' + c.why + '). Nothing after it is trusted, and no step can be shown.' };
    }
    if (c.state === 'mismatch' && c.history && c.history.length) return { entries: c.history, mode: 'mismatch', brokenAt: null, note: 'The history carried in this file verifies but does not match the pages (' + (c.first ? c.first.cell + ' prints ' + c.first.printed + ', the history says ' + c.first.history : 'the file was changed outside this editor') + '). No step can be shown.' };
    return null;
  }
  function teardown() {
    if (V) leave(true); var s = $('tl'); if (s) s.remove(); ['tl-card', 'tl-banner', 'tl-none'].forEach(function (i) { var x = $(i); if (x) x.remove(); }); SRC = null; A = null; C = null; mounted = false; winEnd = null;
  }
  function refresh() {
    if (!H) return; var t0 = performance.now(), src = source(); if (!src) { if (mounted) teardown(); return; }
    A = T.analyse(src.entries, A); SRC = src; C = null;
    if (!mounted) mount(); build();
    log('§TL-BUDGET entries=' + A.n + ' mode=' + src.mode + ' ticksInDom=' + document.querySelectorAll('#tl .tl-t').length + ' ms=' + Math.round(performance.now() - t0) + ' heapMB=' + heap());
  }
  function reset() { if (V) leave(true); if (mounted) teardown(); }
  function mount() {
    var m = $('main'), tl = el('div'); tl.id = 'tl'; tl.setAttribute('role', 'group'); tl.setAttribute('aria-label', 'History timeline: one mark for each recorded change');
    var more = el('button', 'tl-more'); more.type = 'button'; more.hidden = true; var track = el('div', 'tl-track'), line = el('div', 'tl-line'), h = el('div', 'tl-h'); h.tabIndex = 0; h.setAttribute('role', 'slider'); h.setAttribute('aria-label', 'Step in the history'); h.title = 'Drag, or use the arrow keys, to see the document at an earlier step';
    var newer = el('button', 'tl-more'); newer.type = 'button'; newer.hidden = true; newer.id = 'tl-newer'; more.id = 'tl-older';
    track.appendChild(line); track.appendChild(h); tl.appendChild(more); tl.appendChild(track); tl.appendChild(newer); m.appendChild(tl);
    var cardEl = el('div'); cardEl.id = 'tl-card'; cardEl.hidden = true; m.appendChild(cardEl);
    more.addEventListener('click', function () { var w = winSize(); winEnd = Math.max(w, (winEnd == null ? allSteps().length : winEnd) - w); build(); });
    newer.addEventListener('click', function () { var w = winSize(), n = allSteps().length; winEnd = Math.min(n, (winEnd == null ? n : winEnd) + w); if (winEnd >= n) winEnd = null; build(); });
    h.addEventListener('pointerenter', function () { var st = Number(h.dataset.step), b = document.querySelector('#tl .tl-t[data-step="' + st + '"]'); if (b && A) card(st, b); }); h.addEventListener('pointerleave', function () { if (h.dataset.drag !== '1') hideCard(); });   // the handle sits on its tick: the card follows it
    h.addEventListener('pointerdown', function (ev) { ev.preventDefault(); h.setPointerCapture(ev.pointerId); h.dataset.drag = '1'; h.style.cursor = 'grabbing'; });
    h.addEventListener('pointermove', function (ev) { if (h.dataset.drag !== '1') return; var s = stepAtY(ev.clientY); if (s != null) { request(s, 'drag'); moveHandle(s, true); } });
    var up = function (ev) { if (h.dataset.drag !== '1') return; h.dataset.drag = '0'; h.style.cursor = ''; try { h.releasePointerCapture(ev.pointerId); } catch (e) { /* gone */ } log('§TL-DRAG end step=' + (V ? V.step : 'now')); };
    h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    track.addEventListener('pointerdown', function (ev) { if (ev.target === h || (ev.target.classList && ev.target.classList.contains('tl-t'))) return; var s = stepAtY(ev.clientY); if (s != null) request(s, 'track'); });
    h.addEventListener('keydown', function (ev) {
      var k = ev.key, cur = V ? V.step : A.n, lo = A.first ? 0 : 1, to = null;
      if (k === 'ArrowLeft' || k === 'ArrowUp') to = Math.max(lo, cur - 1); else if (k === 'ArrowRight' || k === 'ArrowDown') to = Math.min(A.n, cur + 1); else if (k === 'Home') to = lo; else if (k === 'End') to = A.n; else return;
      ev.preventDefault(); request(to, 'key');
    });
    mounted = true; place();
  }
  function allSteps() { var o = []; if (A.first) o.push(0); for (var i = 1; i <= A.n; i++) o.push(i); return o; }
  function winSize() { var tr = document.querySelector('#tl .tl-track'), hgt = tr ? tr.clientHeight : 600; return Math.max(12, Math.min(MAXW, Math.floor(hgt / 10))); }
  var PITCH = 10, GEO = null;
  function build() {
    var tl = $('tl'); if (!tl || !A) return; var track = tl.querySelector('.tl-track'), steps = allSteps(), w = winSize(), end = winEnd == null ? steps.length : Math.min(winEnd, steps.length);
    if (V && V.step != null) { var vi = steps.indexOf(V.step); if (vi >= 0 && (vi < end - w || vi >= end)) { end = Math.min(steps.length, vi + Math.ceil(w / 2)); winEnd = end >= steps.length ? null : end; } }
    var start = Math.max(0, end - w), shown = steps.slice(start, end), pitch = Math.max(PITCH, Math.min(26, Math.floor(track.clientHeight / Math.max(1, shown.length)))); GEO = { start: start, shown: shown, pitch: pitch };
    Array.prototype.slice.call(track.querySelectorAll('.tl-t')).forEach(function (x) { x.remove(); });
    var h = track.querySelector('.tl-h'), line = track.querySelector('.tl-line'), bad = SRC.brokenAt;
    line.style.height = (shown.length * pitch) + 'px';
    shown.forEach(function (s, i) {
      var b = el('button', 'tl-t'); b.type = 'button'; b.dataset.step = String(s); b.style.top = (i * pitch + pitch / 2) + 'px'; var I = s ? A.infos[s - 1] : null, words;
      if (!I) { b.classList.add('start'); words = 'Before step 1: the file as it was before its first recorded change'; }
      else {
        words = 'Step ' + s + ': ' + T.label(I, A.orig); if (!I.neutral) b.classList.add('chg'); if (I.genesis || I.mark) b.classList.add('start'); if (I.brk) b.classList.add('brk'); if (I.merge) b.classList.add('merge'); if (I.restore != null) b.classList.add('rest');
        if (I.wall && SRC.mode === 'ok') { b.classList.add('np'); words += ' - no preview for this kind (' + I.wall + '); steps before it cannot be shown'; }
        if (SRC.mode !== 'ok') { if (bad && s >= bad) { b.classList.add('bad'); words += ' - NOT TRUSTED: this entry or an earlier one does not verify'; } }
        if (I.brk) words += ' - a break recorded here';
        if (s > 1 && (I.genesis || I.mark)) words += ' - a history starts here (' + (I.mark || 'a clean first entry') + ')';
        if (s === A.n && SRC.mode === 'ok') b.classList.add('now');
      }
      b.setAttribute('aria-label', words); b.dataset.words = words;
      b.addEventListener('pointerenter', function () { card(s, b); }); b.addEventListener('pointerleave', function () { hideCard(); }); b.addEventListener('focus', function () { card(s, b); }); b.addEventListener('blur', hideCard);
      b.addEventListener('click', function () { request(s, 'tick'); });
      track.appendChild(b);
    });
    var older = $('tl-older'), newer = $('tl-newer'), nOld = start, nNew = steps.length - end;
    older.hidden = !nOld; older.textContent = '▲ ' + nOld; older.title = nOld + (nOld === 1 ? ' older step' : ' older steps') + ' not shown: click to page back'; older.setAttribute('aria-label', older.title);
    newer.hidden = !nNew; newer.textContent = '▼ ' + nNew; newer.title = nNew + (nNew === 1 ? ' newer step' : ' newer steps') + ' not shown: click to page forward'; newer.setAttribute('aria-label', newer.title);
    track.dataset.older = String(nOld); track.dataset.newer = String(nNew); track.dataset.shown = String(shown.length);
    moveHandle(V ? V.step : A.n, false);
  }
  function moveHandle(s, dragging) {
    var h = document.querySelector('#tl .tl-h'); if (!h || !GEO) return; var i = GEO.shown.indexOf(s); if (i < 0) { h.hidden = true; return; } h.hidden = false; h.style.top = (i * GEO.pitch + GEO.pitch / 2) + 'px';
    var lo = A.first ? 0 : 1; h.setAttribute('aria-valuemin', String(lo)); h.setAttribute('aria-valuemax', String(A.n)); h.setAttribute('aria-valuenow', String(s)); h.setAttribute('aria-valuetext', (s >= A.n ? 'now, step ' + A.n : 'step ' + s) + ' of ' + A.n); h.dataset.step = String(s); void dragging;
  }
  function stepAtY(clientY) {
    var tr = document.querySelector('#tl .tl-track'); if (!tr || !GEO || !GEO.shown.length) return null; var r = tr.getBoundingClientRect(), i = Math.round((clientY - r.top - GEO.pitch / 2) / GEO.pitch); i = Math.max(0, Math.min(GEO.shown.length - 1, i)); return GEO.shown[i];
  }
  function card(s, b) {
    var c = $('tl-card'); if (!c) return; c.textContent = ''; var I = s ? A.infos[s - 1] : null;
    if (!I) { c.appendChild(el('div', 'w', 'Before step 1')); c.appendChild(el('div', 'm', 'The file as it was before its first recorded change.')); }
    else {
      c.appendChild(el('div', 'w', 'Step ' + s + ' of ' + A.n + ': ' + T.label(I, A.orig)));
      c.appendChild(el('div', 'm', I.actor + ', ' + (I.at ? when(I.at) : '(no time)') + ' - as recorded (this device\'s clock, not proof)'));
      if (SRC.mode === 'ok' && I.wall) c.appendChild(el('div', 'b', 'No preview for this kind: ' + I.wall + '. Steps before this one cannot be shown.'));
      if (SRC.mode !== 'ok' && SRC.brokenAt && s >= SRC.brokenAt) c.appendChild(el('div', 'b', 'Not trusted: this entry or an earlier one does not verify.'));
      if (I.brk) c.appendChild(el('div', 'm', 'A break is recorded here: a new history starts.'));
    }
    var ar = document.querySelector('aside').getBoundingClientRect(), r = b.getBoundingClientRect(); c.hidden = false; c.style.left = (ar.right + 8) + 'px'; c.style.top = Math.max(ar.top + 4, Math.min(ar.bottom - 80, r.top - 14)) + 'px'; log('§TL-CARD step=' + s + ' text="' + c.textContent.replace(/"/g, "'") + '"');
  }
  function hideCard() { var c = $('tl-card'); if (c) c.hidden = true; }

  // ───────── scrubbing (R5, R9): latest request wins, one computation at a time ─────────
  function request(s, how) { if (!A || SRC.mode !== 'ok') { if (SRC && SRC.mode !== 'ok') H.stat(SRC.note); return; } if (!V && H.S.busy) return; want = s; log('§TL-SCRUB step=' + s + ' of=' + A.n + ' how=' + how); if (!running) loop(); }
  async function loop() { running = true; try { while (want != null) { var s = want; want = null; await view(s); } } catch (e) { log('§TL-ERROR ' + ((e && e.stack) || e)); if (V) { leave(true); H.stat('The earlier step could not be shown (' + ((e && e.message) || e) + '). Back to now.'); } } finally { running = false; } }
  async function view(s) {
    var S = H.S;
    if (s >= A.n) { if (V) back('now'); moveHandle(A.n); return; }
    if (!V) { if (S.busy) return; V = { step: s, gen: 0, ok: false, bytes: null, doc: null, obs: null }; S.busy = true; document.body.classList.add('tl-viewing'); banner(); }
    V.step = s; V.ok = false; banner('computing'); moveHandle(s); var tl = $('tl'); if (tl) tl.dataset.viewing = String(s);
    var vi = allSteps().indexOf(s), steps = allSteps(), w = winSize(), end = winEnd == null ? steps.length : winEnd; if (vi < end - w || vi >= end) build();
    if (!C || C.bytes !== S.bytes || C.n !== A.n) C = { bytes: S.bytes, n: A.n, map: new Map() };
    var t0 = performance.now(), r = await T.preview(S.bytes, SRC.entries, s, { cache: C.map, analysis: A, pages: S.info.pages });
    if (!V || want != null) return;   // a newer request is waiting, or the view was left: this one is not drawn
    V.res = r;
    if (!r.ok) { V.bytes = null; V.ok = false; clearOverlay(); none(r.message); banner(r.why === 'blocked' ? 'blocked' : 'refused'); log('§TL-VIEW step=' + s + ' of=' + A.n + ' ok=false why=' + r.why + ' message="' + r.message + '" ms=' + Math.round(performance.now() - t0)); return; }
    V.bytes = r.bytes; none(null);
    var doc = await pdfjsLib.getDocument({ data: r.bytes.slice(0), isEvalSupported: false, useSystemFonts: false, verbosity: 0 }).promise;
    if (!V || want != null) { try { await doc.destroy(); } catch (e) { /* gone */ } return; }
    var old = V.doc; V.doc = doc; V.gen++; V.ok = true; watch(); banner(); try { if (old) await old.destroy(); } catch (e) { /* gone */ }
    log('§TL-VIEW step=' + s + ' of=' + A.n + ' ok=true inverses=' + r.steps + ' fromStep=' + r.from + ' ms=' + Math.round(performance.now() - t0) + ' bytes=' + r.bytes.length + ' heapMB=' + heap());
    outline(s, r.bytes);
  }
  function banner(mode) {
    var b = $('tl-banner'), S = H.S; if (!V) { if (b) b.remove(); return; }
    if (!b) { b = el('div'); b.id = 'tl-banner'; b.setAttribute('role', 'status'); $('main').appendChild(b); }
    b.textContent = ''; var s = V.step, I = s ? A.infos[s - 1] : null;
    b.appendChild(el('span', 'tl-say', 'Viewing step ' + s + ' of ' + A.n + ' - read-only' + (mode === 'computing' ? ' (working...)' : '')));
    var back1 = el('button', '', 'Back to now'); back1.type = 'button'; back1.id = 'tl-back'; back1.addEventListener('click', function () { back('button'); }); b.appendChild(back1);
    var rs = el('button', '', 'Restore to this step'); rs.type = 'button'; rs.id = 'tl-restore'; rs.disabled = !V.ok; rs.title = 'Make this step the document again, as ONE new entry at the end of the history (nothing is lost; Undo takes it back)'; rs.addEventListener('click', function () { restore(); }); b.appendChild(rs);
    b.appendChild(el('span', 'tl-who', I ? I.actor + ', ' + (I.at ? when(I.at) : '') + ' (as recorded: this device\'s clock, not proof)' : 'before the first recorded change'));
    place(); void S;
  }
  function none(text) {
    var n = $('tl-none'); if (!text) { if (n) n.remove(); return; }
    if (!n) { n = el('div'); n.id = 'tl-none'; $('main').appendChild(n); } n.textContent = text; place();
  }
  function back(why) { if (!V) return; leave(false); H.stat('Back to now.'); log('§TL-BACK why=' + why + ' bytesSame=true'); moveHandle(A ? A.n : 0); }
  function leave(silent) {
    var S = H.S; if (!V) return; V.gen++; clearOverlay(); if (V.obs) { V.obs.disconnect(); V.obs = null; } var d = V.doc; V.doc = null; if (d) d.destroy().catch(function () { /* gone */ });
    V = null; want = null; C = null; none(null); banner(); document.body.classList.remove('tl-viewing'); /* the cached states (up to 32 MB) go with the view */ S.busy = false; var tl = $('tl'); if (tl) delete tl.dataset.viewing; if (H.undoButtons) H.undoButtons(); void silent;
  }
  // ───────── the picture of the step: canvases over the pages, drawn as they come on screen ─────────
  function watch() {
    if (!V) return; if (V.obs) V.obs.disconnect(); var S = H.S, host = $('pages'), scrolls = host.scrollHeight > host.clientHeight + 1;
    V.obs = new IntersectionObserver(function (es) { es.forEach(function (e) { var p = Number(e.target.dataset.p); if (e.isIntersecting) paint(e.target, p); else unpaint(e.target); }); }, { root: scrolls ? host : null, rootMargin: '60% 0px' });
    document.querySelectorAll('.pg').forEach(function (d) { V.obs.observe(d); }); void S;
  }
  async function paint(div, p) {
    if (!V || !V.doc) return; var gen = V.gen, doc = V.doc, step = V.step, S = H.S, old = div.querySelector('.tl-prev'); if (old && old.dataset.gen === String(gen)) return;
    var t0 = performance.now(); try {
      var page = await doc.getPage(p), cssW = div.clientWidth, ratio = Math.min(window.devicePixelRatio || 1, 2), vp = page.getViewport({ scale: cssW / S.info.sizes[p - 1][0] * ratio }), c = el('canvas', 'tl-prev');
      c.width = Math.round(vp.width); c.height = Math.round(vp.height); await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      if (!V || V.gen !== gen) { c.width = 0; c.height = 0; return; }
      c.dataset.step = String(step); c.dataset.gen = String(gen); c.dataset.page = String(p); c.dataset.drawn = '1'; var o2 = div.querySelector('.tl-prev'); if (o2) { o2.width = 0; o2.height = 0; o2.remove(); } div.appendChild(c);
      log('§TL-DRAW step=' + step + ' page=' + p + ' w=' + c.width + ' h=' + c.height + ' ms=' + Math.round(performance.now() - t0));
    } catch (e) { /* cancelled or the document went */ }
  }
  function unpaint(div) { var c = div.querySelector('.tl-prev'); if (c) { c.width = 0; c.height = 0; c.remove(); } }
  function clearOverlay() { document.querySelectorAll('.tl-prev').forEach(function (c) { c.width = 0; c.height = 0; c.remove(); }); document.querySelectorAll('.tl-hl').forEach(function (x) { x.remove(); }); }
  // the items the step changed, outlined where they stand at that step (R11)
  async function outline(s, bytes) {
    document.querySelectorAll('.tl-hl').forEach(function (x) { x.remove(); }); if (!s) return; var I = A.infos[s - 1], S = H.S, boxes;
    try { boxes = await T.boxesAt(bytes, I, A.orig); } catch (e) { log('§TL-OUTLINE step=' + s + ' ok=false why="' + ((e && e.message) || e) + '"'); return; }
    if (!V || V.step !== s) return; var n = 0;
    boxes.forEach(function (b) {
      var div = document.querySelector('.pg[data-p="' + b.page + '"]'), sz = S.info.sizes[b.page - 1]; if (!div || !sz) return; var x = el('div', 'tl-hl'); x.dataset.page = String(b.page); x.dataset.what = b.what; x.dataset.box = b.box.map(function (v) { return Math.round(v * 100) / 100; }).join(',');
      x.style.left = (b.box[0] / sz[0] * 100) + '%'; x.style.top = (b.box[1] / sz[1] * 100) + '%'; x.style.width = ((b.box[2] - b.box[0]) / sz[0] * 100) + '%'; x.style.height = ((b.box[3] - b.box[1]) / sz[1] * 100) + '%';
      x.title = b.what + ': ' + (b.before == null ? '(nothing)' : b.before) + ' -> ' + (b.after == null ? '(nothing)' : b.after); div.appendChild(x); n++;
    });
    log('§TL-OUTLINE step=' + s + ' boxes=' + n + ' of=' + boxes.length + ' ' + boxes.map(function (b) { return 'p' + b.page + ':' + b.what + '@' + b.box.map(function (v) { return Math.round(v * 10) / 10; }).join(','); }).join(' '));
  }

  // ───────── Restore to this step (R10): ONE forward entry, the file becomes the verified preview, undo is exact ─────────
  async function restore() {
    var S = H.S; if (!V || !V.ok || !V.bytes) return; var k = V.step, bytesK = V.bytes, snapK = clone(SHx.asOf(S.history, k)), n0 = S.history.length;
    leave(false); S.busy = true; await S.pend;   // a mark or a first read queued before this press is in the history first
    try {
      var was = {}; SHx.diff(S.snap, snapK).forEach(function (o) { var kd = PdfHistory.kindOfSheet(o.sheet); if (kd.kind !== 'cell' || !o.before || typeof o.before.v !== 'number' || kd.page > S.info.pages) return; var R = ReportReader.read(S.info.items, { page: kd.page }), c = R.sheet[o.cell]; if (c) (was[o.sheet] = was[o.sheet] || {})[o.cell] = c.text; });   // what those cells print now: the restore's own meta.was
      var rec = await SHx.record(S.history, S.snap, snapK, 'you (restore to step ' + k + ')', undefined, Object.keys(was).length ? { was: was } : null);
      if (!rec.entry) { H.stat('Step ' + k + ' is the document as it is: nothing to restore.'); log('§TL-RESTORE step=' + k + ' ok=false why=nothing-to-restore'); return; }
      var before = S.bytes, snapBefore = clone(S.snap), r = await H.swapTo(bytesK, 0);
      if (!r.ok) { H.stat('The earlier step could not be opened (' + r.message + ').'); log('§TL-RESTORE step=' + k + ' ok=false why=reopen-' + r.named); return; }
      S.edits++; H.pushUndo({ restore: true, k: k, before: before, after: bytesK, kind: 'restore', change: { oldText: '', newText: '', cell: '' }, cells: [], cell: '', sheet: '', page: S.current || 1, snapBefore: snapBefore, snapAfter: snapK });
      S.history.push(rec.entry); S.lines.push(rec.line); S.snap = clone(snapK); S.form = null; await H.showHistory(); await H.buildLayer(); H.undoButtons(); document.getElementById('b-pdf').disabled = false;
      H.stat('Restored to step ' + k + ' as step ' + S.history.length + '. Nothing was lost; Ctrl+Z takes it back.');
      log('§TL-RESTORE step=' + k + ' ok=true entries=' + n0 + '->' + S.history.length + ' ops=' + rec.entry.ops + ' bytes=' + bytesK.length + ' actor="' + rec.entry.actor + '"');
    } finally { S.busy = false; if (H.undoButtons) H.undoButtons(); }
  }
  // index.html step() hands a restore's undo / redo here: the bytes are already swapped; the history gets its own entry, so it stays a true record
  async function undoRedo(dir, u) {
    var S = H.S, target = clone(dir === 'undo' ? u.snapBefore : u.snapAfter), rec = await SHx.record(S.history, S.snap, target, 'you (' + dir + ')');
    if (rec.entry) { S.history.push(rec.entry); S.lines.push(rec.line); }
    S.snap = target; S.form = null; await H.showHistory(); await H.buildLayer(); H.undoButtons();
    H.stat('The restore to step ' + u.k + (dir === 'undo' ? ' is taken back' : ' is done again') + ' (' + dir + ').');
    log('§TL-' + dir.toUpperCase() + ' restoreOf=' + u.k + ' entries=' + S.history.length + ' bytes=' + S.bytes.length + ' recorded=' + !!rec.entry);
  }
  function state() { return { mounted: mounted, step: V ? V.step : null, ok: V ? V.ok : null, bytes: V ? V.bytes : null, n: A ? A.n : 0, mode: SRC ? SRC.mode : null, brokenAt: SRC ? SRC.brokenAt : null, running: running, res: V ? V.res : null }; }
  return { attach: attach, refresh: refresh, reset: reset, undoRedo: undoRedo, state: state, request: request };
});
