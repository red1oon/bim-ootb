// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// organise_ui.js - the ORGANISE screen of the PDF page: a grid of page thumbnails, select / reorder / rotate / delete / insert blank / extract / split / merge / undo / download.
// Implementing bim-compiler prompts/SHEET_FRONT_DOOR.md section 41 (slice 41-A) - Witness: W-PDF-ORGANISE (pdf/tests/witness_pdf_organise.js).
// Loaded ONLY when Organise is first pressed (with lib/pdf-lib/pdf-lib.min.js and organise.js: see index.html loadOrganise); it reads the page through window.PdfPage.state and the
//   libraries the page already holds (PdfOpen, PdfHistory, PdfWrite, SheetHistory, ReportReader, DoorMarks when loaded). The model and the bytes are organise.js; this file is the screen.
// Convention (public behaviour of the page organisers, no code or artwork of any): click / Shift / Ctrl-Cmd / Ctrl+A select; drag with an insertion bar (long-press on touch) or Alt+Left / Alt+Right
//   reorder; rotate / delete on each thumbnail and on the bar; Extract; Split (ranges / every N / every page, one .zip); Add PDF; Undo / Redo; Download; Done. Nothing is written until Download or Done.
(function () {
  'use strict';
  var O = window.PdfOrganise, PL = window.PDFLib, P = window.PdfPage, S = P.state, $ = function (id) { return document.getElementById(id); };
  var st = { files: [], list: [], sel: [], anchor: null, focus: 0, ops: [], undo: [], redo: [], on: false, base: '', nodes: {}, chain: Promise.resolve(), renders: 0, releases: 0, drag: null, prep: null, last: null, busy: false };
  var GROUP = ['#1f6feb', '#1a7f37', '#9a6700', '#b42318', '#8250df', '#0969da', '#bf3989', '#57606a'];
  function log(s) { console.log(s); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function say(t) { $('og-say').textContent = t; document.getElementById('stat').textContent = t; }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  async function sha(bytes) { return hex(await crypto.subtle.digest('SHA-256', bytes)); }
  function heap() { return performance && performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1; }
  function alive() { return document.querySelectorAll('#og-grid canvas').length; }
  function cost(why) { log('§PDFORG-COST why=' + why + ' pages=' + st.list.length + ' canvasesAlive=' + alive() + ' renders=' + st.renders + ' releases=' + st.releases + ' heapMB=' + heap()); }

  // ── the screen ──
  var CSS = '' +
    'main.org { display:block !important; height:auto; } main.org > aside, main.org > #pages, main.org > #sheet { display:none !important; } main.org > #org { display:flex; }' +
    'body.org #b-sheet, body.org #b-xlsx, body.org #b-pdf, body.org #b-undo, body.org #b-redo, body.org #b-org, body.org #b-mark { display:none !important; }' +
    '#org { display:none; flex-direction:column; height:calc(100vh - 52px); min-height:0; } @media (max-width:760px){ #org { height:auto; } #og-bar { top:var(--hdr,99px); } }' +
    '#og-bar { display:flex; flex-wrap:wrap; gap:6px; align-items:center; padding:8px 12px; background:var(--panel); border-bottom:1px solid var(--line); position:sticky; top:0; z-index:4; }' +
    '#og-bar .sp { flex:1 1 auto; } #og-zoom { display:inline-flex; align-items:center; gap:4px; } #og-zoom input[type=range] { width:96px; min-height:0; padding:0; } #og-zoom button { min-width:34px; } #og-count { color:var(--mute); } #og-say { padding:4px 12px; color:var(--mute); min-height:24px; } #og-say.bad { color:var(--bad); }' +
    '#og-split { display:none; gap:8px; align-items:center; flex-wrap:wrap; padding:8px 12px; background:var(--panel); border-bottom:1px solid var(--line); } #og-split.on { display:flex; } #og-split-x { margin-left:auto; } #og-split input[type=text], #og-split input[type=number] { font:inherit; color:var(--ink); background:var(--panel); border:1px solid var(--line); border-radius:6px; padding:5px 8px; min-height:34px; } #og-split label { display:inline-flex; gap:4px; align-items:center; }' +
    '#og-scroll { flex:1 1 auto; min-height:0; overflow:auto; padding:12px; position:relative; }' +
    '#og-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(calc(var(--thw, 130px) + 16px), 1fr)); gap:14px; position:relative; align-items:start; -webkit-user-select:none; user-select:none; -webkit-touch-callout:none; }' +
    '.og { position:relative; padding:6px 6px 4px; border:2px solid transparent; border-top:4px solid var(--gc,transparent); border-radius:8px; background:var(--panel); cursor:grab; touch-action:pan-y; outline:none; }' +
    '.og:hover { background:var(--hit); } .og:focus-visible { box-shadow:0 0 0 2px var(--accent); } .og.sel { border-color:var(--accent); background:var(--hit); } .og.dragging { opacity:.35; }' +
    '.og .th { position:relative; margin:0 auto; background:#fff; box-shadow:0 1px 3px rgba(0,0,0,.3); display:flex; align-items:center; justify-content:center; overflow:hidden; } .og canvas { display:block; width:100%; height:100%; } .og .th.blank::after { content:"blank"; position:absolute; color:#aab; font-size:12px; }' +
    '.og .cap { text-align:center; font-size:12px; color:var(--mute); margin-top:4px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .og .cap b { color:var(--ink); }' +
    '.og .tb { position:absolute; top:8px; right:8px; display:flex; gap:2px; opacity:0; } .og:hover .tb, .og:focus-within .tb, .og.sel .tb { opacity:1; } @media (hover:none) { .og .tb { opacity:1; } }' +
    '.og .tb button { min-height:26px; min-width:26px; padding:0 4px; font-size:14px; line-height:1; border-radius:5px; }' +
    '#og-ins { position:absolute; width:4px; background:var(--accent); border-radius:2px; display:none; pointer-events:none; z-index:3; } #og-ghost { position:fixed; z-index:30; pointer-events:none; padding:4px 10px; background:var(--accent); color:#fff; border-radius:14px; font-size:13px; display:none; }';
  function build() {
    if ($('org')) return;
    var style = el('style'); style.textContent = CSS; document.head.appendChild(style);
    var sec = el('section'); sec.id = 'org'; sec.setAttribute('aria-label', 'Organise pages');
    sec.innerHTML = '<div id="og-bar" role="toolbar" aria-label="Organise tools">' +
      '<button id="og-rl" title="Rotate the selected pages left" aria-label="Rotate left">&#8634; Rotate left</button><button id="og-rr" title="Rotate the selected pages right" aria-label="Rotate right">&#8635; Rotate right</button>' +
      '<button id="og-del" title="Delete the selected pages (Delete)" aria-label="Delete">Delete</button><button id="og-blank" title="Insert a blank page after the selected page" aria-label="Insert blank page">Insert blank page</button>' +
      '<button id="og-extract" title="The selected pages become a new PDF" aria-label="Extract">Extract</button><button id="og-splitb" title="Split into several PDFs" aria-label="Split">Split...</button>' +
      '<button id="og-add" title="Add the pages of other PDFs" aria-label="Add PDF">Add PDF</button><input id="og-file" type="file" accept="application/pdf,.pdf" multiple hidden>' +
      '<button id="og-undo" title="Undo (Ctrl+Z)" aria-label="Undo">&#8630; Undo</button><button id="og-redo" title="Redo (Ctrl+Y)" aria-label="Redo">&#8631; Redo</button>' +
      '<span id="og-zoom" role="group" aria-label="Thumbnail size"><button id="og-zout" title="Smaller thumbnails (Ctrl+-)" aria-label="Smaller thumbnails">&#8722;</button><input id="og-size" type="range" min="80" max="420" step="10" aria-label="Thumbnail size"><button id="og-zin" title="Larger thumbnails (Ctrl+=)" aria-label="Larger thumbnails">+</button></span><span class="sp"></span><span id="og-count" role="status"></span><button id="og-dl" class="primary" title="Download the organised PDF" aria-label="Download">Download</button><button id="og-done" title="Back to the page" aria-label="Done">Done</button><button id="og-x" title="Done: back to the page (Esc)" aria-label="Done">&#10005;</button></div>' +
      '<div id="og-split" role="group" aria-label="Split"><label><input type="radio" name="ogs" value="ranges" checked> Ranges <input id="og-ranges" type="text" placeholder="1-3, 5, 8-" aria-label="Ranges" size="14"></label>' +
      '<label><input type="radio" name="ogs" value="every"> Every <input id="og-n" type="number" min="1" value="2" aria-label="Every N pages" style="width:5em"> pages</label><label><input type="radio" name="ogs" value="page"> Every page</label>' +
      '<button id="og-split-go" class="primary">Split</button><button id="og-split-no">Cancel</button><button id="og-split-x" title="Cancel (Esc)" aria-label="Cancel">&#10005;</button></div>' +
      '<div id="og-say" role="status" aria-live="polite"></div><div id="og-scroll"><div id="og-grid" role="listbox" aria-multiselectable="true" aria-label="Pages"><div id="og-ins"></div></div></div><div id="og-ghost"></div>';
    $('main').appendChild(sec);
    $('og-rl').onclick = function () { op('rotate', -90); }; $('og-rr').onclick = function () { op('rotate', 90); }; $('og-del').onclick = function () { op('delete'); }; $('og-blank').onclick = function () { op('blank'); };
    $('og-extract').onclick = extract; $('og-splitb').onclick = function () { $('og-split').classList.toggle('on'); $('og-ranges').focus(); }; $('og-split-no').onclick = $('og-split-x').onclick = function () { $('og-split').classList.remove('on'); }; $('og-split-go').onclick = split;
    $('og-add').onclick = function () { $('og-file').click(); }; $('og-file').onchange = function (e) { addFiles(Array.prototype.slice.call(e.target.files)); e.target.value = ''; };
    $('og-zout').onclick = function () { zoom(-1); }; $('og-zin').onclick = function () { zoom(1); }; $('og-size').oninput = function (e) { setSize(Number(e.target.value)); };
    $('og-scroll').addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1 : -1); }, { passive: false });
    $('og-undo').onclick = function () { step('undo'); }; $('og-redo').onclick = function () { step('redo'); }; $('og-dl').onclick = download; $('og-done').onclick = $('og-x').onclick = done;
    var g = $('og-grid'); g.addEventListener('pointerdown', down); g.addEventListener('click', click); g.addEventListener('keydown', key); g.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    g.addEventListener('touchmove', function (e) { if (st.drag && st.drag.live && e.cancelable) e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', globalKey, true);
    document.addEventListener('dragover', function (e) { if (st.on) { e.preventDefault(); } }, true); document.addEventListener('drop', function (e) { if (!st.on) return; e.preventDefault(); e.stopPropagation(); addFiles(Array.prototype.slice.call(e.dataTransfer.files)); }, true);   // a PDF dropped here is ADDED, not opened over the work
  }

  // ── state, undo ──
  function snapshot() { return { list: st.list, sel: st.sel.slice(), anchor: st.anchor, ops: st.ops.slice(), focus: st.focus }; }
  function commitState(next, opText, pre) {   // every change is one Undo step; the lists are never edited in place. pre = the selection before a drag took hold of its page: the Undo target
    var sn = snapshot(); if (pre) { sn.sel = pre.sel; sn.anchor = pre.anchor; sn.focus = pre.focus; } st.undo.push(sn); st.redo = []; st.list = next.list; st.sel = next.sel; st.anchor = next.anchor != null ? next.anchor : st.anchor; if (next.focus != null) st.focus = next.focus; if (opText) st.ops.push(opText); st.last = null;
    if (opText) say(opText.charAt(0).toUpperCase() + opText.slice(1) + '. ' + st.list.length + (st.list.length === 1 ? ' page' : ' pages') + '.');
    render(); log('§PDFORG-OP op="' + opText + '" pages=' + st.list.length + ' sel=' + st.sel.map(function (i) { return i + 1; }).join(',') + ' undo=' + st.undo.length + ' order=' + order());
  }
  function order() { return st.list.map(function (it) { return (it.blank ? 'b' : '') + (it.f ? it.f + ':' : '') + it.p + (it.rot ? '@' + it.rot : ''); }).join(','); }
  function step(dir) {   // Ctrl+Z / Ctrl+Y here undo the ORGANISE steps (the page's own undo comes back with Done)
    var from = dir === 'undo' ? st.undo : st.redo, to = dir === 'undo' ? st.redo : st.undo; if (!from.length) return;
    var was = st.ops[st.ops.length - 1]; to.push(snapshot()); var s = from.pop(); st.list = s.list; st.sel = s.sel; st.anchor = s.anchor; st.ops = s.ops; st.focus = Math.min(s.focus || 0, s.list.length - 1); st.last = null; render();
    log('§PDFORG-' + dir.toUpperCase() + ' pages=' + st.list.length + ' undo=' + st.undo.length + ' redo=' + st.redo.length + ' order=' + order()); say(dir === 'undo' ? 'Undone' + (was ? ': ' + was : '') + '. ' + st.list.length + ' pages.' : 'Redone' + (s.ops.length ? ': ' + s.ops[s.ops.length - 1] : '') + '. ' + st.list.length + ' pages.');
  }
  function targets() { return st.sel.length ? st.sel : (st.list.length ? [Math.min(st.focus, st.list.length - 1)] : []); }
  function num(idx) { return O.rangeLabel(idx.map(function (i) { return i + 1; })); }
  function op(kind, arg) {
    var t = st.sel.length ? st.sel : (kind === 'blank' ? [] : []); if (kind !== 'blank' && !t.length) { say('Select a page first.'); return; }
    if (kind === 'rotate') { commitState({ list: O.rotate(st.list, t, arg), sel: st.sel }, 'rotated page' + (t.length > 1 ? 's ' : ' ') + num(t) + (arg > 0 ? ' right' : ' left')); }
    else if (kind === 'delete') { var l = O.remove(st.list, t); if (!l) { say('A PDF needs at least one page: the last page cannot be deleted.'); return; } commitState({ list: l, sel: [], anchor: null, focus: Math.min(t[0], l.length - 1) }, 'removed page' + (t.length > 1 ? 's ' : ' ') + num(t)); }
    else if (kind === 'blank') { var after = t.length ? t[t.length - 1] : st.list.length - 1; commitState({ list: O.insertBlank(st.list, after), sel: [after + 1], anchor: after + 1, focus: after + 1 }, 'inserted a blank page after page ' + (after + 1)); }
  }
  function rotateOne(i, d) { commitState({ list: O.rotate(st.list, [i], d), sel: st.sel }, 'rotated page ' + (i + 1) + (d > 0 ? ' right' : ' left')); }
  function removeOne(i) { var l = O.remove(st.list, [i]); if (!l) { say('A PDF needs at least one page: the last page cannot be deleted.'); return; } commitState({ list: l, sel: [], anchor: null, focus: Math.min(i, l.length - 1) }, 'removed page ' + (i + 1)); }

  // ── drawing: one thumbnail at a time, only what is near the screen; the canvas of a page that left is released (PERF BUDGET) ──
  var obs = null;
  function srcDoc(f) { return f === 0 ? S.doc : st.files[f].doc; }
  function srcSize(it) { var f = st.files[it.f]; return f.sizes[it.p - 1]; }
  function dims(it) { var sz = srcSize(it), turned = (it.rot % 180) !== 0; return { w: turned ? sz[1] : sz[0], h: turned ? sz[0] : sz[1] }; }   // sizes are the page as the file shows it (its own /Rotate in); a user turn swaps them
  function place(node, it) { var d = dims(it), w = st.thW, h = Math.round(w * d.h / d.w), th = node.querySelector('.th'); th.style.width = w + 'px'; th.style.height = Math.min(h, w * 3) + 'px'; }
  function draw(id) {
    var n = st.nodes[id]; if (!n || !n.isConnected) return; var it = n._it; if (it.blank || n._drawn === it.rot + ':' + (n.dataset.f)) return; var want = it.rot + ':' + n.dataset.f;
    st.chain = st.chain.then(async function () {
      if (!n.isConnected || n._it.rot + ':' + n.dataset.f !== want || !n._vis) return; var th = n.querySelector('.th'), doc = srcDoc(it.f);
      var page = await doc.getPage(it.p), base = page.getViewport({ scale: 1 }), rot = O.mod360(base.rotation + it.rot), vp0 = page.getViewport({ scale: 1, rotation: rot }), box = th.getBoundingClientRect(), dpr = Math.max(1.5, Math.min(window.devicePixelRatio || 1, 2));   // the thumbnail is drawn at least 1.5x its CSS width: its text stays legible
      var sc = Math.max(0.05, (box.width || st.thW) * dpr / vp0.width), vp = page.getViewport({ scale: sc, rotation: rot }), c = n.querySelector('canvas') || el('canvas');
      c.width = Math.max(1, Math.round(vp.width)); c.height = Math.max(1, Math.round(vp.height)); if (!c.parentNode) th.appendChild(c);
      var task = page.render({ canvasContext: c.getContext('2d'), viewport: vp }); await task.promise; page.cleanup(); n._drawn = want; st.renders++;
    }).catch(function () { /* a cancelled or released draw */ });
  }
  function release(id) { var n = st.nodes[id]; if (!n) return; var c = n.querySelector('canvas'); if (c) { c.width = 0; c.height = 0; c.remove(); st.releases++; } n._drawn = null; }
  function observe(n) { if (obs) obs.observe(n); }
  function newObs() {
    if (obs) obs.disconnect(); var sc = $('og-scroll'), scrolls = sc.scrollHeight > sc.clientHeight + 1;
    obs = new IntersectionObserver(function (es) { es.forEach(function (e) { var id = e.target.dataset.id; if (e.isIntersecting) { e.target._vis = true; draw(id); } else { e.target._vis = false; release(id); } }); }, { root: scrolls ? sc : null, rootMargin: '50% 0px' });
    Object.keys(st.nodes).forEach(function (k) { if (st.nodes[k].isConnected) { obs.observe(st.nodes[k]); st.nodes[k]._observed = obs; } });
  }
  function nodeFor(it) {
    var n = st.nodes[it.id]; if (n) { n._it = it; return n; }
    n = el('div', 'og'); n.id = 'og-' + it.id; n.dataset.id = it.id; n.setAttribute('role', 'option'); n.tabIndex = -1; n._it = it;
    var th = el('div', 'th'); n.appendChild(th); n.appendChild(el('div', 'cap'));
    var tb = el('div', 'tb'); [['rl', '↺', 'Rotate left'], ['rr', '↻', 'Rotate right'], ['rm', '✕', 'Delete']].forEach(function (b) { var x = el('button', '', b[1]); x.dataset.act = b[0]; x.type = 'button'; x.tabIndex = -1; x.title = b[2]; tb.appendChild(x); }); n.appendChild(tb);
    st.nodes[it.id] = n; return n;
  }
  // the thumbnail size (convention: the page organisers all offer one): a default that fits the window (3 to 5 per row, 2 on a phone), a slider, - / +, Ctrl+wheel, Ctrl+= / Ctrl+-; canvases are released and drawn again at the new width
  var SZ_MIN = 80, SZ_MAX = 420;
  function fitSize() {
    var W = Math.max(240, $('og-scroll').clientWidth || window.innerWidth) - 24, phone = window.matchMedia && window.matchMedia('(max-width: 760px)').matches, cols = phone ? 2 : Math.max(3, Math.min(5, Math.round(W / 300)));
    return Math.max(SZ_MIN, Math.min(SZ_MAX, Math.floor((Math.floor((W - 14 * (cols - 1)) / cols) - 16 - 4) / 10) * 10));
  }
  function setSize(w) {
    w = Math.max(SZ_MIN, Math.min(SZ_MAX, Math.round(w))); if (w === st.thW) return; st.thW = w; $('og-grid').style.setProperty('--thw', w + 'px'); $('og-size').value = w;
    Object.keys(st.nodes).forEach(function (id) { release(id); }); render(); say('Thumbnails ' + w + ' px wide.'); log('§PDFORG-ZOOM width=' + w + ' alive=' + alive()); cost('zoom');
  }
  function zoom(dir) { setSize(st.thW * (dir > 0 ? 1.25 : 0.8)); }
  function render() {
    var g = $('og-grid'), ins = $('og-ins'), used = {}, multi = st.files.filter(function (f, k) { return st.list.some(function (it) { return it.f === k; }); }).length > 1;
    st.list.forEach(function (it) { used[it.id] = 1; });
    Object.keys(st.nodes).forEach(function (id) { if (!used[id]) { var n = st.nodes[id]; if (obs) obs.unobserve(n); n.remove(); delete st.nodes[id]; } });
    st.list.forEach(function (it, k) {
      var n = nodeFor(it); n.dataset.i = k; n.dataset.f = it.f; n.dataset.rot = it.rot; n.dataset.src = it.p; n.dataset.blank = it.blank ? '1' : '0'; n.setAttribute('aria-selected', st.sel.indexOf(k) >= 0 ? 'true' : 'false'); n.classList.toggle('sel', st.sel.indexOf(k) >= 0);
      n.style.setProperty('--gc', multi ? GROUP[it.f % GROUP.length] : 'transparent'); n.tabIndex = k === st.focus ? 0 : -1; n.setAttribute('aria-label', 'Page ' + (k + 1) + (it.blank ? ', blank' : '') + (multi ? ', ' + st.files[it.f].name : '') + (it.rot ? ', turned ' + it.rot : ''));
      n.querySelector('.th').classList.toggle('blank', !!it.blank); var cap = n.querySelector('.cap'); cap.innerHTML = ''; cap.appendChild(el('b', '', String(k + 1))); if (multi) cap.appendChild(document.createTextNode(' \u00b7 ' + st.files[it.f].name));
      n.querySelectorAll('.tb button').forEach(function (x) { x.setAttribute('aria-label', x.title + ' page ' + (k + 1)); });
      place(n, it); var want = it.rot + ':' + it.f; if (n._drawn && n._drawn !== want) release(it.id);
      if (g.children[k] !== n) g.insertBefore(n, g.children[k] || ins);   // a node already in place is not moved: a touch that started on it keeps its target
      if (n._observed !== obs) { n._observed = obs; observe(n); } else if (n._vis && !n._drawn && !it.blank) draw(it.id);
    });
    if (ins.parentNode !== g || g.lastChild !== ins) g.appendChild(ins);
    var any = st.sel.length > 0; ['og-rl', 'og-rr', 'og-del', 'og-extract'].forEach(function (b) { $(b).disabled = !any; }); $('og-undo').disabled = !st.undo.length; $('og-redo').disabled = !st.redo.length;
    $('og-count').textContent = st.list.length + (st.list.length === 1 ? ' page' : ' pages') + ', ' + st.sel.length + ' selected';
    var f = g.querySelector('.og[tabindex="0"]'); if (f && st.refocus) { f.focus(); st.refocus = false; }
  }

  // ── select, drag, keyboard ──
  function idxOf(t) { var n = t.closest && t.closest('.og'); return n ? Number(n.dataset.i) : -1; }
  function mods(e) { return { shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey }; }
  function click(e) {
    if (st.suppress) { st.suppress = false; return; } var b = e.target.closest && e.target.closest('button[data-act]'), i = idxOf(e.target); if (i < 0) return;
    if (b) { var a = b.dataset.act; if (a === 'rl') rotateOne(i, -90); else if (a === 'rr') rotateOne(i, 90); else removeOne(i); return; }
    var r = O.pick(st.sel, st.anchor, i, mods(e), st.list.length); st.sel = r.sel; st.anchor = r.anchor; st.focus = i; st.refocus = true; render(); log('§PDFORG-SELECT sel=' + st.sel.map(function (k) { return k + 1; }).join(','));
  }
  function gap(x, y) {   // the gap a drop here would land in (0..n) and where to draw the bar
    var g = $('og-grid'), hit = document.elementFromPoint(x, y), n = hit && hit.closest && hit.closest('.og'), L = st.list.length;
    if (n && g.contains(n)) { var r = n.getBoundingClientRect(), i = Number(n.dataset.i), before = x < r.left + r.width / 2; return { at: i + (before ? 0 : 1), rect: r, side: before ? 'l' : 'r' }; }
    var last = g.querySelectorAll('.og'); if (!last.length) return null; var lr = last[L - 1].getBoundingClientRect(), fr = last[0].getBoundingClientRect();
    if (y > lr.bottom) return { at: L, rect: lr, side: 'r' }; if (y < fr.top) return { at: 0, rect: fr, side: 'l' }; return st.drag && st.drag.gap || null;
  }
  function showBar(gp) { var ins = $('og-ins'), g = $('og-grid'); if (!gp) { ins.style.display = 'none'; return; } var gr = g.getBoundingClientRect(); ins.style.display = 'block'; ins.style.height = gp.rect.height + 'px'; ins.style.top = (gp.rect.top - gr.top) + 'px'; ins.style.left = ((gp.side === 'l' ? gp.rect.left - 8 : gp.rect.right + 5) - gr.left) + 'px'; }
  function down(e) {
    if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return; var i = idxOf(e.target); if (i < 0) return;
    var d = { i: i, x: e.clientX, y: e.clientY, type: e.pointerType, live: false, id: e.pointerId, gap: null, timer: 0 };
    st.drag = d; if (e.pointerType === 'touch') d.timer = setTimeout(function () { if (st.drag === d && !d.moved) begin(d); }, 380);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel);
  }
  function begin(d) {   // a drag starts: the dragged page joins the selection when it was not in it
    d.live = true; d.pre = { sel: st.sel.slice(), anchor: st.anchor, focus: st.focus }; if (st.sel.indexOf(d.i) < 0) { st.sel = [d.i]; st.anchor = d.i; render(); } d.moving = st.sel.slice(); d.moving.forEach(function (k) { var n = st.nodes[st.list[k].id]; if (n) n.classList.add('dragging'); });
    var gh = $('og-ghost'); gh.style.display = 'block'; gh.textContent = d.moving.length + (d.moving.length === 1 ? ' page' : ' pages'); if (d.type === 'touch' && navigator.vibrate) { try { navigator.vibrate(15); } catch (x) { /* no haptics */ } }
    log('§PDFORG-DRAG start pointer=' + d.type + ' pages=' + d.moving.map(function (k) { return k + 1; }).join(','));
  }
  function move(e) {
    var d = st.drag; if (!d || e.pointerId !== d.id) return; var far = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    if (!d.live) { if (d.type === 'touch') { if (far > 10) { d.moved = true; clearTimeout(d.timer); } return; } if (far < 5) return; begin(d); }
    var gh = $('og-ghost'); gh.style.left = (e.clientX + 12) + 'px'; gh.style.top = (e.clientY + 12) + 'px'; var gp = gap(e.clientX, e.clientY); if (gp) d.gap = gp; showBar(d.gap);
    var sc = $('og-scroll'), r = sc.getBoundingClientRect(); if (e.clientY < r.top + 40) sc.scrollTop -= 18; else if (e.clientY > r.bottom - 40) sc.scrollTop += 18; else if (e.clientY > window.innerHeight - 40) window.scrollBy(0, 18);
  }
  function up(e) {
    var d = st.drag; if (!d || e.pointerId !== d.id) return; clean();
    if (d.live) { sup(); var at = d.gap ? d.gap.at : null; if (at == null) return; var r = O.moveTo(st.list, d.moving, at); var same = r.list.every(function (it, k) { return it.id === st.list[k].id; });
      if (!same) { commitState({ list: r.list, sel: r.sel, focus: r.sel[0] }, 'moved page' + (d.moving.length > 1 ? 's ' : ' ') + num(d.moving) + ' to position ' + (r.sel[0] + 1), d.pre); log('§PDFORG-DRAG drop pointer=' + d.type + ' to=' + (r.sel[0] + 1)); } else render(); }
  }
  function sup() { st.suppress = true; setTimeout(function () { st.suppress = false; }, 60); }
  function cancel() { var d = st.drag; clean(); if (d && d.live) { sup(); render(); } }
  function clean() { var d = st.drag; if (d) clearTimeout(d.timer); st.drag = null; $('og-ins').style.display = 'none'; $('og-ghost').style.display = 'none'; document.querySelectorAll('.og.dragging').forEach(function (n) { n.classList.remove('dragging'); }); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); }
  function key(e) {
    var i = idxOf(e.target); if (i < 0) i = st.focus; var L = st.list.length, k = e.key, cols = Math.max(1, Math.round($('og-grid').clientWidth / ((st.nodes[st.list[0].id] || { offsetWidth: 150 }).offsetWidth + 14)));
    if (e.altKey && (k === 'ArrowLeft' || k === 'ArrowRight')) {   // reorder by keyboard: what a drag does, one step
      e.preventDefault(); var sel = st.sel.indexOf(i) >= 0 ? st.sel : [i], r = O.moveStep(st.list, sel, k === 'ArrowRight' ? 1 : -1); if (r.list.every(function (it, q) { return it.id === st.list[q].id; })) { say('That page is already at the ' + (k === 'ArrowRight' ? 'end' : 'start') + '.'); return; }
      var ni = sel.indexOf(i) >= 0 ? r.sel[sel.indexOf(i)] : i; st.refocus = true; commitState({ list: r.list, sel: r.sel, anchor: st.anchor, focus: ni }, 'moved page' + (sel.length > 1 ? 's ' : ' ') + num(sel) + (k === 'ArrowRight' ? ' later' : ' earlier')); say('Page moved to position ' + (ni + 1) + ' of ' + L + '.'); return;
    }
    var to = k === 'ArrowLeft' ? i - 1 : k === 'ArrowRight' ? i + 1 : k === 'ArrowUp' ? i - cols : k === 'ArrowDown' ? i + cols : k === 'Home' ? 0 : k === 'End' ? L - 1 : null;
    if (to != null) { e.preventDefault(); to = Math.max(0, Math.min(L - 1, to)); st.focus = to; if (e.shiftKey) { var r2 = O.pick(st.sel, st.anchor == null ? i : st.anchor, to, { shift: true }, L); st.sel = r2.sel; st.anchor = r2.anchor; } st.refocus = true; render(); return; }
    if (k === ' ') { e.preventDefault(); var r3 = O.pick(st.sel, st.anchor, i, { ctrl: true }, L); st.sel = r3.sel; st.anchor = r3.anchor; st.focus = i; st.refocus = true; render(); return; }
    if (k === 'Enter') { e.preventDefault(); st.sel = [i]; st.anchor = i; st.focus = i; st.refocus = true; render(); return; }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); if (!st.sel.length) { st.sel = [i]; } op('delete'); st.refocus = true; render(); }
  }
  function globalKey(e) {
    if (!st.on) return;
    if (e.key === 'Escape' && !st.drag) { e.preventDefault(); if ($('og-split').classList.contains('on')) $('og-split').classList.remove('on'); else if (!st.busy) done(); return; }   // SHEET_FRONT_DOOR 46: Escape closes the Split dialog first, then Organise (= Done)
    var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); if (typing || !(e.ctrlKey || e.metaKey)) { if (e.key === 'Escape' && st.drag) cancel(); return; }
    var k = e.key.toLowerCase();
    if (k === '=' || k === '+') { e.preventDefault(); zoom(1); return; } if (k === '-') { e.preventDefault(); zoom(-1); return; } if (k === '0') { e.preventDefault(); setSize(fitSize()); return; }
    if (k === 'a') { e.preventDefault(); e.stopImmediatePropagation(); st.sel = st.list.map(function (x, i) { return i; }); st.anchor = 0; render(); log('§PDFORG-SELECT sel=all count=' + st.sel.length); }
    else if (k === 'z') { e.preventDefault(); e.stopImmediatePropagation(); step(e.shiftKey ? 'redo' : 'undo'); } else if (k === 'y') { e.preventDefault(); e.stopImmediatePropagation(); step('redo'); }
  }

  // ── adding files (merge) ──
  async function addFiles(files) {
    if (!files.length || st.busy) return; st.busy = true; var added = [], bad = [], t0 = performance.now();
    try {
      for (var q = 0; q < files.length; q++) {
        var bytes = new Uint8Array(await files[q].arrayBuffer()), r = await PdfOpen.open(window.pdfjsLib, bytes, { keep: true, textLater: true });
        if (!r.ok) { bad.push(r.named === 'needs-password' || r.named === 'wrong-password' ? files[q].name + ' ' + O.PW_WORDS.replace('organising it', 'adding its pages') : files[q].name + ': ' + (r.named === 'not-a-pdf' ? 'this file is not a PDF.' : r.message)); continue; }
        var h = await sha(bytes), f = { name: files[q].name, bytes: bytes, doc: r.doc, sizes: r.sizes, hash: h, pages: r.pages, attachments: r.attachments || {}, attach: r.history ? r.history.length : 0 }; st.files.push(f); added.push(f);
        log('§PDFORG-ADD file=' + st.files.length + ' pages=' + f.pages + ' sha=' + h.slice(0, 12) + ' ms=' + Math.round(performance.now() - t0));
      }
      if (added.length) {
        var l = st.list.slice(); added.forEach(function (f) { var k = st.files.indexOf(f); l = l.concat(O.identity(f.pages, k)); });
        var first = st.list.length; commitState({ list: l, sel: [], anchor: null, focus: first }, 'added ' + added.map(function (f) { return f.name + ' (' + f.pages + ' pages, sha256 ' + f.hash.slice(0, 12) + ')'; }).join(', ')); newObs();
      }
      say(bad.length ? bad.join(' ') : added.length ? 'Added ' + added.map(function (f) { return f.name; }).join(', ') + ': ' + st.list.length + ' pages now.' : '');
      if (bad.length) $('og-say').classList.add('bad'); else $('og-say').classList.remove('bad');
    } finally { st.busy = false; }
  }

  // ── bytes + history: ONE entry per file made (section 41 "history and the editor") ──
  async function prepared(list) {
    var key = list.map(function (it) { return it.f + ':' + it.p; }).sort().filter(function (v, i, a) { return !i || v !== a[i - 1]; }).join(',') + '|' + st.files.length;
    if (st.prep && st.prep.key === key) return st.prep.docs; var docs = await O.prepare(PL, st.files, list); st.prep = { key: key, docs: docs }; return docs;
  }
  function srcWords(sub) {   // 'source pages 3-5 of file.pdf, p2 of other.pdf'
    var by = {}, blanks = 0; sub.forEach(function (it) { if (it.blank) { blanks++; return; } (by[it.f] = by[it.f] || []).push(it.p); });
    var out = Object.keys(by).map(function (f) { return (Number(f) === 0 ? 'pages ' : 'pages of ' + st.files[f].name + ' ') + O.rangeLabel(by[f]); }); if (blanks) out.push(blanks + ' blank'); return out.join(', ');
  }
  async function make(sub, kind, ops) {   // -> { bytes, words, seq, losses }  (bytes with the history inside)
    var keepMarks0 = !!(S.marks && S.marks.tpl && window.DoorMarks && sub[0] && sub[0].f === 0 && sub[0].p === 1 && !sub[0].blank && sub[0].rot === 0), inPlace = kind === 'organise' && O.sameDocument(sub), words = [], docs, bytes, losses;
    if (inPlace) {   // SHEET_FRONT_DOOR 41.1 (1): the same document, changed in place: its attachments, /AF and XMP stay; the old marks go when page 1 is no longer the same first page
      var rr = await O.assembleInPlace(PL, st.files, sub, { dropEmbedded: S.marks && !keepMarks0 && window.DoorMarks ? [DoorMarks.NAME] : [] }); bytes = rr.bytes; losses = { outline: 0, links: 0, fields: 0, attachments: 0, einvoice: 0, histories: 0 };
      var inv0 = Object.keys(st.files[0].attachments || {}).some(function (n) { return O.isEInvoice(n, st.files[0].attachments[n]); });
      if (inv0 && sub.filter(function (x) { return !x.blank; }).length < st.files[0].pages) words.push('The attached invoice data still lists every line.');
      log('§PDFORG-INPLACE kept=attachments,AF,XMP einvoice=' + inv0 + ' pages=' + sub.length);
    } else { docs = await prepared(st.list); bytes = (await O.assemble(PL, docs, sub, {})).bytes; losses = O.lossesOf(docs, sub); }
    losses.histories = 0; var multi = {}; sub.forEach(function (it) { multi[it.f] = 1; }); Object.keys(multi).forEach(function (f) { if (Number(f) > 0 && st.files[f].attach) losses.histories++; });
    var lw = O.lossWords(losses); if (lw) words.push(lw);
    var needSheets = S.snap && Object.keys(S.snap).some(function (k) { return k.indexOf('_door_') !== 0; }), items = null;
    if (needSheets) { var r = await PdfOpen.open(window.pdfjsLib, bytes, {}); items = r.ok ? r.items : null; }
    var next = {}; Object.keys(S.snap || {}).forEach(function (k) { if (k.indexOf('_door_') === 0) next[k] = S.snap[k]; });
    if (items) sub.forEach(function (it, pos) { if (it.f !== 0 || it.blank) return; var old = PdfHistory.sheetOf(it.p); if (!(S.snap && S.snap[old])) return; var cells = ReportReader.toSnapshot(ReportReader.read(items, { page: pos + 1 })).Report; if (cells && Object.keys(cells).length) next[PdfHistory.sheetOf(pos + 1)] = cells; });
    var keepMarks = keepMarks0;
    if (S.marks && S.marks.tpl && !keepMarks) { words.push('The marks for the ERP were not kept (page 1 of the file is no longer its first page).'); if (window.DoorMarks) delete next[DoorMarks.SHEET]; }
    var seq = S.history.length + 1; next['_door_organise'] = { A1: { v: '#' + seq + ' ' + kind + ': ' + (ops.length ? ops.join('; ') : kind === 'organise' ? 'saved with no page change' : '') + (kind !== 'organise' ? 'source ' + srcWords(sub) : '') + ' -> ' + sub.length + (sub.length === 1 ? ' page' : ' pages'), f: null } };
    if (!S.history.length && S.brk) next[PdfHistory.BREAK] = { A1: { v: S.brk, f: null } };
    var rec = await SheetHistory.record(S.history, S.history.length ? (S.snap || {}) : null, next, 'you (organise)'), lines = S.lines.slice(), entries = S.history.length;
    if (rec.entry) { lines.push(rec.line); entries++; }
    var sv = await PdfHistory.save(PdfWrite, bytes, lines); if (sv.ok) bytes = sv.bytes; else words.push('The history could not be put inside this PDF (' + sv.refused[0].message + '). It is handed back without it.');
    if (keepMarks) { var mk = await PdfWrite.embedFile(bytes, DoorMarks.NAME, new TextEncoder().encode(DoorMarks.text(S.marks.tpl))); if (mk.ok) bytes = mk.bytes; else words.push('The marks could not be put inside this PDF (' + mk.refused[0].message + ').'); }
    log('§PDFORG-HISTORY kind=' + kind + ' seq=' + (rec.entry ? rec.entry.seq : 0) + ' entries=' + entries + ' text="' + (rec.entry ? next['_door_organise'].A1.v : '') + '" marksKept=' + keepMarks + ' sheets=' + Object.keys(next).filter(function (k) { return k.indexOf('_door_') !== 0; }).length);
    if (lw) log('§PDFORG-LOSS ' + JSON.stringify(losses) + ' said="' + lw + '"');
    return { bytes: bytes, words: words.join(' '), losses: losses, seq: rec.entry ? rec.entry.seq : 0 };
  }
  function save(bytes, name, type) {
    var a = el('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: type || 'application/pdf' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function usedFiles(list) { var s = {}; list.forEach(function (it) { s[it.f] = 1; }); return Object.keys(s).length; }
  async function guard(fn) {
    if (st.busy) return; st.busy = true; try { await fn(); } catch (e) { say(e && e.named === 'encrypted' ? e.message : 'This could not be done: ' + ((e && e.message) || e)); $('og-say').classList.add('bad'); log('§PDFORG-ERROR ' + ((e && e.message) || e)); } finally { st.busy = false; }
  }
  function download() {
    return guard(async function () {
      var name = O.baseName(st.base) + (usedFiles(st.list) > 1 ? '_merged.pdf' : '_organised.pdf'), key = order() + '|' + st.ops.length;
      if (!(st.last && st.last.key === key)) { var r = await make(st.list, 'organise', st.ops); st.last = { key: key, r: r }; }
      var r2 = st.last.r; save(r2.bytes, name); $('og-say').classList.remove('bad'); say('Saved ' + name + ': ' + st.list.length + ' pages.' + (r2.words ? ' ' + r2.words : ''));
      log('§PDFORG-DOWNLOAD kind=organise file="' + name + '" bytes=' + r2.bytes.length + ' pages=' + st.list.length + ' entry=' + r2.seq + ' ops=' + st.ops.length);
    });
  }
  function extract() {
    return guard(async function () {
      if (!st.sel.length) { say('Select the pages to extract first.'); return; } var sub = st.sel.map(function (i) { return st.list[i]; }), label = O.rangeLabel(st.sel.map(function (i) { return i + 1; })), name = O.baseName(st.base) + '_pages_' + label + '.pdf';
      var r = await make(sub, 'extract', []); save(r.bytes, name); $('og-say').classList.remove('bad'); say('Extracted ' + sub.length + (sub.length === 1 ? ' page' : ' pages') + ' to ' + name + '.' + (r.words ? ' ' + r.words : ''));
      log('§PDFORG-DOWNLOAD kind=extract file="' + name + '" bytes=' + r.bytes.length + ' pages=' + sub.length + ' entry=' + r.seq);
    });
  }
  function split() {
    return guard(async function () {
      var mode = document.querySelector('input[name="ogs"]:checked').value, arg = mode === 'ranges' ? $('og-ranges').value : mode === 'every' ? $('og-n').value : '1', pl = O.splitParts(st.list.length, mode, arg);
      if (!pl.ok) { say(pl.message); $('og-say').classList.add('bad'); log('§PDFORG-SPLIT-REFUSED mode=' + mode + ' say="' + pl.message + '"'); return; }
      var base = O.baseName(st.base), parts = [], words = {}, docs = await prepared(st.list);
      for (var i = 0; i < pl.parts.length; i++) { var sub = pl.parts[i].idx.map(function (k) { return st.list[k]; }), r = await make(sub, 'split part', []); parts.push({ name: base + '_pages_' + pl.parts[i].label + '.pdf', data: r.bytes }); if (r.words) words[r.words] = 1; }
      $('og-say').classList.remove('bad'); var w = Object.keys(words).join(' ');
      if (parts.length === 1) { save(parts[0].data, parts[0].name); say('One part: ' + parts[0].name + '.' + (w ? ' ' + w : '')); log('§PDFORG-DOWNLOAD kind=split file="' + parts[0].name + '" bytes=' + parts[0].data.length + ' parts=1'); return; }
      var z = O.zip(parts); save(z, base + '_split.zip', 'application/zip'); say('Split into ' + parts.length + ' PDFs: ' + base + '_split.zip.' + (w ? ' ' + w : ''));
      log('§PDFORG-DOWNLOAD kind=split file="' + base + '_split.zip" bytes=' + z.length + ' parts=' + parts.length + ' names=' + parts.map(function (p) { return p.name; }).join('|'));
    });
  }
  function done() {
    return guard(async function () {
      var dirty = st.ops.length > 0; if (!dirty) { leave(); return; }
      var n = st.list.length, name = O.baseName(st.base) + (usedFiles(st.list) > 1 ? '_merged.pdf' : '_organised.pdf'), r = st.last && st.last.key === order() + '|' + st.ops.length ? st.last.r : await make(st.list, 'organise', st.ops); leave(true);
      var o = await P.openBytes(r.bytes, name); S.organised = true; if (o && o.ok) { S.lastPdf = r.bytes; document.getElementById('b-pdf').disabled = false; document.getElementById('stat').textContent = name + ': ' + n + ' pages organised. Download PDF keeps it.' + (r.words ? ' ' + r.words : ''); }
      log('§PDFORG-DONE file="' + name + '" pages=' + n + ' entry=' + r.seq + ' opened=' + !!(o && o.ok));
    });
  }

  // ── open / leave ──
  function open() {
    build(); st.base = S.name; st.files = [{ name: S.name, bytes: S.bytes, doc: S.doc, sizes: S.info.sizes, hash: '', pages: S.info.pages, attach: 0, attachments: S.info.attachments || {} }]; st.list = O.identity(S.info.pages, 0); st.sel = []; st.anchor = null; st.focus = 0; st.ops = []; st.undo = []; st.redo = []; st.last = null; st.prep = null;
    Object.keys(st.nodes).forEach(function (k) { st.nodes[k].remove(); }); st.nodes = {}; $('og-split').classList.remove('on'); $('og-say').textContent = ''; $('og-say').classList.remove('bad'); st.on = true; document.body.classList.add('org'); $('main').classList.add('org'); $('org').style.display = 'flex';
    document.documentElement.style.setProperty('--hdr', Math.round(document.querySelector('header').getBoundingClientRect().height) + 'px');
    st.thW = fitSize(); $('og-grid').style.setProperty('--thw', st.thW + 'px'); $('og-size').value = st.thW; newObs(); render(); window.scrollTo(0, 0); say(S.info.pages + (S.info.pages === 1 ? ' page' : ' pages') + '. Click to select, drag to move, Alt+Left / Alt+Right moves the focused page.'); cost('open');
    log('§PDFORG-OPEN pages=' + st.list.length + ' name="' + S.name + '" lib=pdf-lib-' + (PL.PDFDocument ? 'ok' : 'missing'));
    var f = $('og-grid').querySelector('.og'); if (f) f.tabIndex = 0;
  }
  function leave(quiet) {
    if (!st.on) return; st.on = false; clean(); document.body.classList.remove('org'); $('main').classList.remove('org'); $('org').style.display = 'none'; if (obs) obs.disconnect(); obs = null;
    for (var i = 1; i < st.files.length; i++) { try { st.files[i].doc.destroy(); } catch (e) { /* gone */ } }
    Object.keys(st.nodes).forEach(function (k) { var c = st.nodes[k].querySelector('canvas'); if (c) { c.width = 0; c.height = 0; } st.nodes[k].remove(); }); st.nodes = {}; st.files = []; st.list = []; st.prep = null; if (!quiet) { var ob = document.getElementById('b-org'); if (ob) ob.focus(); log('§PDFORG-LEAVE'); }   // the focus goes back to the button that opened Organise (SHEET_FRONT_DOOR 46)
  }
  window.PdfOrganiseUI = { open: open, leave: leave, active: function () { return st.on; }, state: function () { return { list: st.list.map(function (it) { return { f: it.f, p: it.p, rot: it.rot, blank: !!it.blank }; }), sel: st.sel.slice(), ops: st.ops.slice(), files: st.files.map(function (f) { return f.name; }), undo: st.undo.length, redo: st.redo.length, alive: alive(), renders: st.renders, releases: st.releases }; } };
})();
