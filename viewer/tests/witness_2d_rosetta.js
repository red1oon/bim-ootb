#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-2D-ROSETTA (bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D, SPEC M2D-ROSETTA). READ THE LOG; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: does the 2D of a model opened from IFC show a reader what its author's own finished plans show, in the same place?
//   The author's side: DXF plan sheets of the SAME model written by the authoring tool (model millimetres, one layer per meaning: S-GRID, -MCUT = cut, -IDEN = tags). N is always counted there.
//   Our side: what is DRAWN after a plan's own button: scene objects and the text put on their canvases. Nothing on our side is counted from a DB row.
//   RS1 a grid line with the author's label on the author's line (5 cm at both of its ends, sharing half of its length or more: the author trims and extends an axis from sheet to sheet, by up to 38 % on these, the file states one reach)   RS2 at least one bubble of it shown at the opening zoom and not under the open panel   RS3 each axis-to-axis dimension of the author: a figure of ours with that value (1 mm)
//   between those two axes, shown, or an unbroken run of shown figures that adds up to it (the author leaves minor axes out of a chain; how many are one figure is reported)   RS4 metres of the author's cut lines with one of our cut outlines within 5 cm (reported per sheet; judged: >= RS_CUT, default 0.90, on sheets matched by linework at 0.75 or more)
//   RS5 every cut fill lies on its own outline (1 cm)   RS6 each author tag whose words are in the type name of a model element within 3 m: a mark of ours saying that type, on such an element (drawn at any zoom; shown at the opening zoom is reported)
//   RS8 ink: everything drawn on every plan has the scene's fog and tone mapping off, every text picture a clear ground and its colours read as drawn (else white ink takes the grey of the shaded model behind it)
//   RS7 the caption names the view, its cut and a scale (equal to the sheet's own is reported: the author's scale is not in an IFC)
//   Bars: RS1, RS2, RS5, RS7 every one; RS3 and RS6 95 % (RS_BAR); each miss is counted on its sheet's line.
//   Reported, never judged: what the author draws that an IFC does not hold (notes, other dimensions, tag words no element says).
// A sheet finds our plan by its cut linework (largest share, >= 50 % of 50 m or more; plans within 5 points of the best are told apart by the words of the title), else by the words of the view's title against the storey's name; else it is not matched, and says so. A view whose axes do not lie in the model's place (a key plan, an elevation) is not a plan to judge.
// Engines: RS_ENGINE=node (default): the shipped 2D files run over the real three.js in a stand-in page; it proves the drawing code, NOT the page. RS_ENGINE=page: the real Viewer page, software rendering. Only the page run closes the step.
// INCONCLUSIVE (exit 2): RS_DB or RS_DXF absent (the files are private: CI and every other machine). VACUOUS (exit 2): no sheet matched, or no item has an N.
// Breaks (MUST exit 1): RS_BREAK=nogrid (the stated grid table is dropped before the view opens: RS1, RS2, RS3 fail) · RS_BREAK=mirror (each fill is turned over the model's centre: RS5 fails).
// Run: NODE_PATH=<bim-ootb>/node_modules RS_DB=<viewer db made from the IFC> RS_DXF=<folder of DXF sheets> [RS_ENGINE=page] node viewer/tests/witness_2d_rosetta.js     (names of sheets and storeys are printed only with RS_NAMES=1)
//   RS_ROOT=<another tree>: the same measure on another version of the product's files (the BEFORE column).
//   RS_COUNT_ONLY=1 (no RS_DXF needed): prints what each plan draws, judged against nothing (a model with no author's sheets).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), http = require('http');
const ROOT = process.env.RS_ROOT || path.join(__dirname, '..', '..'), DBF = process.env.RS_DB || '', DXF = process.env.RS_DXF || '', ENGINE = process.env.RS_ENGINE || 'node', BREAK = process.env.RS_BREAK || '', COUNT = !!process.env.RS_COUNT_ONLY, NAMES = !!process.env.RS_NAMES;
const CUT_MIN = +(process.env.RS_CUT || 0.90), BAR = +(process.env.RS_BAR || 0.95), W = 1400, H = 900;
const say = s => console.log(s); let fails = 0, judged = 0;
const ck = (id, ok, d) => { judged++; if (!ok) fails++; say('§W_RS ' + (ok ? 'PASS' : 'FAIL') + ' ' + id + ' | ' + d); };
const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ── the author's side ──
const norm = s => String(s || '').replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;\\]*;|\\[LOKlok]|[{}]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
const words = s => String(s || '').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean).map(w => /^\d+$/.test(w) ? String(+w) : w);
const viewOf = b => { const m = /-\d+-(.+)$/.exec(b || '') || /^DIMBLOCK\d+-(.+)$/.exec(b || ''); return m ? m[1] : null; };
function flatten(d) {   // every straight piece on every layer, inserts opened, metres
  const out = [], put = (l, v) => { for (let i = 0; i + 1 < v.length; i++) out.push({ l, a: v[i], b: v[i + 1] }); };
  const rec = (ents, M, lay, dep) => (ents || []).forEach(e => {
    const L = e.layer === '0' && lay ? lay : e.layer, ap = p => [M[0] * p.x + M[2] * p.y + M[4], M[1] * p.x + M[3] * p.y + M[5]];
    if (e.type === 'LINE' || e.type === 'LWPOLYLINE' || e.type === 'POLYLINE') { const v = (e.vertices || []).map(ap); if (e.shape && v.length > 2) v.push(v[0]); put(L, v); }
    else if (e.type === 'ARC' || e.type === 'CIRCLE') { let s = e.type === 'ARC' ? e.startAngle : 0, t = e.type === 'ARC' ? e.endAngle : 2 * Math.PI; if (t < s) t += 2 * Math.PI; const n = Math.max(2, Math.ceil((t - s) / 0.1)), v = []; for (let i = 0; i <= n; i++) { const a = s + (t - s) * i / n; v.push(ap({ x: e.center.x + e.radius * Math.cos(a), y: e.center.y + e.radius * Math.sin(a) })); } put(L, v); }
    else if (e.type === 'INSERT' && dep < 6 && d.blocks[e.name]) { const b = d.blocks[e.name], r = (e.rotation || 0) * Math.PI / 180, sx = e.xScale || 1, sy = e.yScale || 1, c = Math.cos(r), s = Math.sin(r), bp = b.position || { x: 0, y: 0 }, N = [c * sx, s * sx, -s * sy, c * sy], ox = e.position.x - N[0] * bp.x - N[2] * bp.y, oy = e.position.y - N[1] * bp.x - N[3] * bp.y;
      rec(b.entities, [M[0] * N[0] + M[2] * N[1], M[1] * N[0] + M[3] * N[1], M[0] * N[2] + M[2] * N[3], M[1] * N[2] + M[3] * N[3], M[0] * ox + M[2] * oy + M[4], M[1] * ox + M[3] * oy + M[5]], L, dep + 1); }
  });
  rec(d.entities, [1e-3, 0, 0, 1e-3, 0, 0], null, 0); return out;
}
function readSheet(file) {
  const P = require(path.join(ROOT, 'modeller', 'lib', 'dxf-parser.js')), d = new P().parseSync(fs.readFileSync(file, 'utf8')), E = d.entities, mm = p => [p.x / 1000, p.y / 1000];
  const bub = E.filter(e => e.type === 'INSERT' && /^S-GRID/.test(e.layer)).map(e => ({ v: viewOf(e.name), p: mm(e.position) })), byV = {}; bub.forEach(b => { byV[b.v] = (byV[b.v] || 0) + 1; });
  const main = Object.keys(byV).sort((a, b) => byV[b] - byV[a])[0]; if (!main) return null;   // a sheet may hold more than one view: the one with the most grid bubbles is judged
  const segs = flatten(d), txt = E.filter(e => e.type === 'MTEXT' || e.type === 'TEXT').map(e => ({ l: e.layer, t: String(e.text || ''), p: mm(e.position || e.startPoint || { x: 0, y: 0 }) }));
  const gl = E.filter(e => e.type === 'LINE' && /^S-GRID/.test(e.layer)).map(e => ({ a: mm(e.vertices[0]), b: mm(e.vertices[1]) })), gt = txt.filter(t => /^S-GRID/.test(t.l)), axes = [];
  bub.filter(b => b.v === main).forEach(b => {   // a bubble: its label is the grid text nearest to it, its line the one that ends nearest to it
    const t = gt.slice().sort((x, y) => hyp(x.p, b.p) - hyp(y.p, b.p))[0], l = gl.slice().sort((x, y) => Math.min(hyp(x.a, b.p), hyp(x.b, b.p)) - Math.min(hyp(y.a, b.p), hyp(y.b, b.p)))[0];
    if (t && l) axes.push({ label: norm(t.t), a: l.a, b: l.b });
  });
  const xs = axes.flatMap(a => [a.a[0], a.b[0]]), ys = axes.flatMap(a => [a.a[1], a.b[1]]), M = 5, inBox = p => p[0] > Math.min(...xs) - M && p[0] < Math.max(...xs) + M && p[1] > Math.min(...ys) - M && p[1] < Math.max(...ys) + M;
  const offL = (l, p) => Math.abs((p[0] - l.a[0]) * (l.b[1] - l.a[1]) - (p[1] - l.a[1]) * (l.b[0] - l.a[0])) / hyp(l.a, l.b), dimsAll = E.filter(e => e.type === 'DIMENSION' && viewOf(e.block) === main), dims = {};
  dimsAll.forEach(e => { const p = mm(e.linearOrAngularPoint1 || { x: 0, y: 0 }), q = mm(e.linearOrAngularPoint2 || { x: 0, y: 0 });
    axes.forEach(i => { if (offL(i, p) > 0.02) return; axes.forEach(j => { if (i === j || offL(j, q) > 0.02 || offL(i, j.a) < 0.05 || Math.abs(offL(i, j.a) - offL(i, j.b)) > 0.02) return;
      const u = [(i.b[0] - i.a[0]) / hyp(i.a, i.b), (i.b[1] - i.a[1]) / hyp(i.a, i.b)], an = mm(e.anchorPoint || { x: 0, y: 0 }), h = hyp(an, q), dir = h > 1e-4 ? [(an[1] - q[1]) / h, -(an[0] - q[0]) / h] : [(q[0] - p[0]) / hyp(p, q), (q[1] - p[1]) / hyp(p, q)];   // square to the extension line
      if (Math.abs(dir[0] * u[0] + dir[1] * u[1]) > 0.02) return;   // it measures across the two axes, not along them
      dims[[i.label, j.label].sort().join('|')] = { i, j, mm: Math.round(offL(i, j.a) * 1000) }; }); }); });
  return { file: path.basename(file), view: main, axes, dims: Object.values(dims), dimsAll: dimsAll.length, cut: segs.filter(s => /-MCUT$/.test(s.l) && inBox(s.a) && inBox(s.b)), tags: txt.filter(t => /-IDEN$/.test(t.l) && !/^S-GRID/.test(t.l) && inBox(t.p)), notes: txt.filter(t => /-TEXT$/.test(t.l) && inBox(t.p)).length,
    refs: E.filter(e => e.type === 'INSERT' && /-SYMB$/.test(e.layer)).length, levels: txt.filter(t => /-DIMS$/.test(t.l) && inBox(t.p)).length, scale: (txt.map(t => /^\s*1\s*:\s*(\d+)\s*$/.exec(t.t.replace(/\\[^;]*;|[{}]/g, ''))).filter(Boolean)[0] || [])[1] || null };
}
function nearIndex(segs) {
  const g = new Map(); segs.forEach(s => { const n = Math.max(1, Math.ceil(hyp(s.a, s.b) * 2)), seen = {}; for (let i = 0; i <= n; i++) { const k = Math.floor(s.a[0] + (s.b[0] - s.a[0]) * i / n) + ',' + Math.floor(s.a[1] + (s.b[1] - s.a[1]) * i / n); if (!seen[k]) { seen[k] = 1; if (!g.has(k)) g.set(k, []); g.get(k).push(s); } } });
  return p => { let m = 9; const x = Math.floor(p[0]), y = Math.floor(p[1]); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) (g.get((x + i) + ',' + (y + j)) || []).forEach(s => { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((p[0] - s.a[0]) * dx + (p[1] - s.a[1]) * dy) / L)) : 0; m = Math.min(m, Math.hypot(p[0] - s.a[0] - t * dx, p[1] - s.a[1] - t * dy)); }); return m; };
}
const on = (l, p) => Math.abs((p[0] - l.a[0]) * (l.b[1] - l.a[1]) - (p[1] - l.a[1]) * (l.b[0] - l.a[0])) / hyp(l.a, l.b);
const same = (a, l) => { if (on(l, a.a) > 0.05 || on(l, a.b) > 0.05) return false; const L = hyp(l.a, l.b), u = [(l.b[0] - l.a[0]) / L, (l.b[1] - l.a[1]) / L], at = p => (p[0] - l.a[0]) * u[0] + (p[1] - l.a[1]) * u[1], x = at(a.a), y = at(a.b); return Math.min(L, Math.max(x, y)) - Math.max(0, Math.min(x, y)) >= 0.5 * hyp(a.a, a.b); };   // author's axis a on our line l
function share(A, B) { const near = nearIndex(B); let ok = 0, all = 0; A.forEach(s => { const L = hyp(s.a, s.b), n = Math.max(1, Math.round(L / 0.1)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; all += L / n; if (near([s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]) <= 0.05) ok += L / n; } }); return { ok, all, f: all ? ok / all : 0 }; }

// ── our side: one reader of the scene, run in the page and in the stand-in alike ──
function readDrawn() {
  const A = window.APP, st = A._gridOverlayState, I = p => { const q = A.three2ifc(p.x, p.y, p.z); return [q.ix, q.iy, q.iz]; }, shownUp = o => { for (; o; o = o.parent) if (o.visible === false) return false; return true; };
  const textOf = o => (o.material.map.image.__texts || []).slice(-1)[0], pts = o => { const a = o.geometry.attributes.position, r = []; for (let i = 0; i < a.count; i++) { const v = o.position.clone().set(a.getX(i), a.getY(i), a.getZ(i)); o.updateMatrixWorld(); r.push(I(v.applyMatrix4(o.matrixWorld))); } return r; };
  const out = { lines: [], bubbles: [], dimLines: [], dimTexts: [], outlines: [], fills: [], marks: [], openings: 0, level: 0, caption: null, ink: [0, 0] };
  const pan = document.getElementById('grid-overlay-panel'), pr = pan ? pan.getBoundingClientRect() : null, under = o => { if (!pr) return false; const v = o.position.clone().project(A.camera), x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; return x > pr.left && x < pr.right && y > pr.top && y < pr.bottom; };
  const inkOf = o => { if (!o.material || !shownUp(o)) return; out.ink[1]++; if (!o.material.fog && !o.material.toneMapped && (!o.isSprite || (o.material.transparent && o.material.map.colorSpace === 'srgb'))) out.ink[0]++; };
  if (st.gridGroup) st.gridGroup.children.forEach(inkOf);
  (st.gridGroup ? st.gridGroup.children : []).forEach(o => { const u = o.userData;
    if (o.isSprite && u.isDimChain) out.dimTexts.push({ t: textOf(o), p: I(o.position), v: shownUp(o) }); else if (o.isLine && u.isDimChain) { const p = pts(o); out.dimLines.push({ a: p[0], b: p[1] }); }
    else if (o.isSprite && u.gridLabel) out.bubbles.push({ t: textOf(o), p: I(o.position), v: shownUp(o) && !under(o) }); else if (o.isLine && u.gridLabel) { const p = pts(o); out.lines.push({ a: p[0], b: p[1], v: shownUp(o), z: u.gridAxis === 'Z', over: o.material.depthTest === false }); } });
  const cg = window.GridContours.activeGroup(); (cg ? cg.children : []).forEach(o => { const u = o.userData; inkOf(o);
    if (u.isMark) out.marks.push({ t: textOf(o), g: u.guid, v: shownUp(o) }); else if (u.isOpeningLabel) out.openings++; else if (u.isLevelMarker) out.level++;
    else if (o.isMesh && u.guid && !u.isFurniture) { const p = pts(o); out.fills.push({ g: u.guid, box: [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))] }); }
    else if (o.isLine && u.guid && !u.isFurniture && !u.isDoorArc) out.outlines.push({ g: u.guid, c: u.ifcClass, p: pts(o).map(q => [q[0], q[1]]) }); });
  const cap = document.getElementById('grid-view-caption'); out.caption = cap ? (cap.textContent || String(cap.innerHTML).replace(/<br>/g, ' ').replace(/<[^>]*>/g, '')) : null;
  return out;
}
const HOOK = 'function(){var P=CanvasRenderingContext2D.prototype,f=P.fillText;P.fillText=function(t){(this.canvas.__texts=this.canvas.__texts||[]).push(String(t));return f.apply(this,arguments);};}';
const MIRROR = 'function(){var r=GridContours.renderContours;GridContours.renderContours=function(){var g=r.apply(this,arguments);g.children.forEach(function(o){if(o.isMesh&&o.userData.guid)o.scale.z=-1;});return g;};}';

async function nodeEngine(SQL, bytes) {
  const THREE = Object.assign({}, await import('data:text/javascript;base64,' + fs.readFileSync(path.join(ROOT, 'viewer', 'lib', 'three.core.min.js')).toString('base64'))), els = [];
  const ctxOf = canvas => ({ canvas, font: '10px', measureText(t) { return { width: String(t).length * 0.56 * +(/(\d+)px/.exec(this.font) || [0, 10])[1] }; }, fillText(t) { (canvas.__texts = canvas.__texts || []).push(String(t)); }, strokeText() {}, clearRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {}, fillRect() {} });
  function el(tag) { const e = { tagName: tag, style: {}, _attr: {}, _on: {}, kids: [], textContent: '', appendChild(c) { this.kids.push(c); }, remove() { const i = els.indexOf(this); if (i >= 0) els.splice(i, 1); }, addEventListener(k, f) { this._on[k] = f; }, removeEventListener() {}, getAttribute(k) { return this._attr[k] == null ? null : this._attr[k]; }, setAttribute(k, v) { this._attr[k] = v; }, getBoundingClientRect() { return { left: 0, top: 0, right: W, bottom: 0, width: W, height: H }; }, getContext() { return ctxOf(this); },
      set innerHTML(h) { this._h = h; this._btn = [...String(h).matchAll(/<(?:button|div) class="(grid-view-btn|grid-row)"([^>]*)>/g)].map(m => { const b = el('button'); b.className = m[1]; for (const a of m[2].matchAll(/([\w-]+)="([^"]*)"/g)) b._attr[a[1]] = a[2].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>'); return b; }); this._body = /id="grid-panel-body"/.test(h); }, get innerHTML() { return this._h || ''; }, querySelectorAll(q) { return (this._btn || []).filter(b => q.indexOf(b.className) >= 0); }, querySelector() { return null; } };
    els.push(e); return e; }
  const document = { createElement: el, body: el('body'), getElementById(id) { return els.find(e => e.id === id && e.id) || null; }, querySelectorAll(q) { return els.flatMap(e => e._btn || []).filter(b => q.indexOf(b.className) >= 0); }, addEventListener() {} };
  const c = { THREE, console: { log(...a) { LOG.push(a.join(' ')); }, warn(...a) { LOG.push('WARN ' + a.join(' ')); }, error(...a) { LOG.push('ERR ' + a.join(' ')); } }, document, innerWidth: W, innerHeight: H, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }, setTimeout() {}, clearTimeout() {}, requestAnimationFrame() {}, cancelAnimationFrame() {}, navigator: {}, addEventListener() {}, removeEventListener() {}, performance, Date, Math, JSON };
  c.window = c; c.self = c;  vm.createContext(c);
  const body = el('div'); body.id = 'grid-panel-body'; body.remove0 = body.remove; body.remove = () => {};
  ['common/dict_save.js', 'common/grid_axes.js', 'common/model_views.js', 'viewer/schedule_author.js', 'viewer/grid_dims.js', 'viewer/grid_config.js', 'viewer/grid_views.js', 'viewer/grid_door_arcs.js', 'viewer/section_cut.js', 'viewer/elevation.js', 'viewer/grid_contours.js', 'viewer/grid_dim_chains.js', 'viewer/grid_overlay.js'].forEach(f => { if (fs.existsSync(path.join(ROOT, f))) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), c, { filename: f }); });
  c._gridRules = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer', 'grid_rules.json'), 'utf8'));
  const db = new SQL.Database(bytes), v = db.exec('SELECT (MIN(center_x)+MAX(center_x))/2, (MIN(center_y)+MAX(center_y))/2, (MIN(center_z)+MAX(center_z))/2 FROM element_transforms')[0].values[0];
  if (BREAK === 'nogrid') db.run('DROP TABLE IF EXISTS ifc_grid_axis');
  const cam = new THREE.PerspectiveCamera(50, W / H, 0.1, 5000); cam.position.set(80, 80, 80); const A = c.APP = { db, libDb: db, scene: new THREE.Scene(), camera: cam, modelOffset: { x: v[0], y: v[1], z: v[2] }, status: {}, markDirty() {}, controls: Object.assign(new THREE.EventDispatcher(), { target: new THREE.Vector3(), object: cam, update() {} }), renderer: { domElement: el('canvas'), setSize() {} }, collectMeshes() { return []; }, needGeoDb() { return true; },
    dbQuery(q, p) { const r = db.exec(q, p || []); return r.length ? r[0].values : []; } };   // helpers.js's dbQuery, except that an SQL error stops the run here
  const sc = fs.readFileSync(path.join(ROOT, 'viewer', 'scene.js'), 'utf8'); ['ifc2three', 'three2ifc', 'ifc2threeDir'].forEach(n => { const m = new RegExp('A\\.' + n + ' = (function\\([\\s\\S]*?\\n  \\}|function[^\\n]*\\});').exec(sc); vm.runInContext('APP.' + n + ' = ' + m[1].replace(/\bA\./g, 'APP.'), c); });   // the page's own axis swap, by its text
  if (BREAK === 'mirror') vm.runInContext('(' + MIRROR + ')()', c);
  vm.runInContext('setupGridOverlay(APP); APP.toggleGridOverlay();', c);
  return { rows: async () => c.ModelViews.readRows(db), open: async id => { const b = document.querySelectorAll('.grid-view-btn').find(x => x.getAttribute('data-view') === id); b._on.pointerup({ currentTarget: b }); A.camera.updateMatrixWorld(); A.controls.dispatchEvent({ type: 'change' }); return JSON.parse(vm.runInContext('JSON.stringify((' + readDrawn + ')())', c)); }, close: async () => {} };
}
async function pageEngine() {
  const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright'), SERVE = process.env.RS_SERVE || '', URLDB = process.env.RS_URL || '/buildings/__w.db';
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), live = SERVE && u.indexOf('/buildings/') === 0 ? path.join(SERVE, path.normalize(u.slice(11))) : '', f = u === '/buildings/__w.db' ? DBF : live && fs.existsSync(live) ? live : path.join(ROOT, path.normalize(u));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const br = await chromium.launch({ args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await (await br.newContext({ serviceWorkers: 'block', viewport: { width: W, height: H } })).newPage();
  pg.on('console', m => LOG.push(m.text())); pg.on('pageerror', e => LOG.push('ERR ' + e.message));
  await pg.addInitScript('(' + HOOK + ')()');
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/viewer/viewer.html?db=' + URLDB);
  await pg.waitForFunction(() => window.APP && APP.db && APP.streaming === false && window.ModelViews && window.GridContours, null, { timeout: 600000 }); await pg.waitForTimeout(3000);
  if (BREAK === 'nogrid') await pg.evaluate(() => APP.db.run('DROP TABLE IF EXISTS ifc_grid_axis'));
  if (BREAK === 'mirror') await pg.evaluate('(' + MIRROR + ')()');
  const n0 = LOG.length; await pg.evaluate(() => window.open2DPlans()); for (const t = Date.now(); !LOG.slice(n0).some(l => /§M2D_FLOORS ask=/.test(l)) && Date.now() - t < 3600e3;) await pg.waitForTimeout(500);   // the plans are relisted when the room routine answers
  await pg.waitForTimeout(500);
  return { rows: () => pg.evaluate(() => ModelViews.readRows(APP.db)), open: async id => { const n = LOG.length; await pg.evaluate(i => Array.from(document.querySelectorAll('#grid-overlay-panel .grid-view-btn')).find(b => b.getAttribute('data-view') === i).dispatchEvent(new PointerEvent('pointerup', { bubbles: true })), id);
    for (let i = 0; i < 2400 && !(LOG.slice(n).some(l => l.indexOf('§PLAN_CAPTION view=' + id + ' ') >= 0) && LOG.slice(n).some(l => l.indexOf('§GRID_VIEW contours=section mode=' + id + ' ') >= 0)); i++) await pg.waitForTimeout(250);   // the contours come later when the geometry file is still loading
     await pg.waitForTimeout(500); return JSON.parse(await pg.evaluate('JSON.stringify((' + readDrawn + ')())')); }, close: async () => { await br.close(); srv.close(); } };
}

const LOG = [];
(async () => {
  if (!DBF || !fs.existsSync(DBF) || (!COUNT && (!DXF || !fs.existsSync(DXF)))) { say('§W_RS_VERDICT INCONCLUSIVE the two private sides are not here (RS_DB ' + (DBF && fs.existsSync(DBF) ? 'given' : 'absent') + ', RS_DXF ' + (DXF && fs.existsSync(DXF) ? 'given' : 'absent') + '): nothing was judged'); process.exit(2); }
  const SQL = await require('sql.js')(), bytes = fs.readFileSync(DBF), db0 = new SQL.Database(bytes);
  const el0 = db0.exec('SELECT m.guid, m.ifc_class, m.element_name, t.center_x, t.center_y, t.bbox_x, t.bbox_y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid')[0].values.map(r => ({ g: r[0], c: r[1], n: norm(r[2]), box: [r[3] - r[5] / 2, r[4] - r[6] / 2, r[3] + r[5] / 2, r[4] + r[6] / 2] })), byG = {}; el0.forEach(e => { byG[e.g] = e; });
  const structural = el0.filter(e => /^Ifc(Column|Beam|Slab|Footing)/.test(e.c)), toBox = (p, b) => Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[2]), Math.max(b[1] - p[1], 0, p[1] - b[3]));
  say('§W_RS engine=' + ENGINE + (ENGINE === 'node' ? ' (the shipped drawing files in a stand-in page: NOT the page)' : ' (the real Viewer page, software rendering)') + ' break=' + (BREAK || 'none'));
  const eng = ENGINE === 'page' ? await pageEngine() : await nodeEngine(SQL, new Uint8Array(bytes)), plans = (await eng.rows()).filter(r => r.source === 'computed' && r.kind === 'plan' && r.cut_z != null).sort((a, b) => a.cut_z - b.cut_z), D = {};
  LOG.filter(l => /§GRID_DETECT source|§GRID_DETECT x|§GRID_AXES|§DIM_CHAIN|cut raised|§SC_STOREYS count/.test(l)).slice(0, 8).forEach(l => say('  ' + (NAMES ? l : l.replace(/"[^"]*"/g, '"…"')).slice(0, 220)));
  for (let i = 0; i < plans.length; i++) { const p = plans[i], d = D[p.view_id] = await eng.open(p.view_id), cl = {}; d.outlines.forEach(o => { cl[o.c] = (cl[o.c] || new Set()).add(o.g); });
    say('§W_RS DRAWN plan ' + (i + 1) + (NAMES ? ' "' + p.name + '"' : '') + ' cut=' + p.cut_z.toFixed(2) + ' axes=' + d.lines.filter(l => l.v && !l.z).length + ' level_lines=' + d.lines.filter(l => l.v && l.z).length + ' bubbles_shown=' + d.bubbles.filter(b => b.v).length + '/' + d.bubbles.length + ' dims_shown=' + d.dimTexts.filter(b => b.v).length + '/' + d.dimTexts.length +
      ' cut_elements=' + new Set(d.outlines.map(o => o.g)).size + ' ' + JSON.stringify(Object.fromEntries(Object.entries(cl).map(([k, v]) => [k, v.size]))) + ' fills=' + d.fills.length + ' marks_shown=' + d.marks.filter(m => m.v).length + '/' + d.marks.length + ' opening_tags=' + d.openings + ' caption=' + (d.caption ? 'yes' : 'NONE')); }
  await eng.close();
  LOG.filter(l => /^ERR|error/i.test(l)).slice(0, 6).forEach(l => say('  page says: ' + l.slice(0, 200)));
  // RS5 on every plan
  let f5 = 0, f5bad = 0; plans.forEach(p => { const d = D[p.view_id]; d.fills.forEach(f => { f5++; const os = d.outlines.filter(o => o.g === f.g); if (!os.some(o => { const x = o.p.map(q => q[0]), y = o.p.map(q => q[1]); return Math.abs(Math.min(...x) - f.box[0]) < 0.01 && Math.abs(Math.min(...y) - f.box[1]) < 0.01 && Math.abs(Math.max(...x) - f.box[2]) < 0.01 && Math.abs(Math.max(...y) - f.box[3]) < 0.01; })) f5bad++; }); });
  if (f5) ck('RS5 cut fill on its own outline', f5bad === 0, (f5 - f5bad) + ' of ' + f5 + ' fills, all plans'); else say('§W_RS VACUOUS RS5 no fill drawn on any plan');
  const ink = plans.reduce((a, p) => [a[0] + D[p.view_id].ink[0], a[1] + D[p.view_id].ink[1]], [0, 0]); if (ink[1]) ck('RS8 ink: own colour, clear ground', ink[0] === ink[1], ink.join(' of ') + ' things shown, all plans');
  if (COUNT) { say('§W_RS_VERDICT ' + (fails ? 'FAIL' : 'INCONCLUSIVE') + ' count only: no author\'s sheet to judge against'); process.exit(fails ? 1 : 2); }
  // the frame, from the file's own table: an author's axis on a stated axis of the same label (only here is a DB row read, to know which views are plans in the model's place)
  let ga = []; try { ga = db0.exec('SELECT tag, x0, y0, x1, y1 FROM ifc_grid_axis')[0].values.map(v => ({ t: norm(v[0]), a: [v[1], v[2]], b: [v[3], v[4]] })); } catch (e) { say('  no stated grid in the file: ' + e.message); }
  const inPlace = s => { const n = s.axes.filter(a => ga.some(l => l.t === a.label && same(a, l))).length; return n >= s.axes.length / 2; };
  const sheets = fs.readdirSync(DXF).filter(f => /\.dxf$/i.test(f)).sort().map(f => readSheet(path.join(DXF, f))).filter(s => s && s.cut.length && inPlace(s) && s.axes.length > 3 && s.axes.some((a, i) => s.axes.some(b => Math.abs((a.b[0] - a.a[0]) * (b.b[1] - b.a[1]) - (a.b[1] - a.a[1]) * (b.b[0] - b.a[0])) > 1)));   // a plan has axes in two directions; an elevation has them in one
  const T = { rs1: [0, 0], rs2: [0, 0], rs3: [0, 0], rs4: [0, 0], rs4j: [0, 0], rs6: [0, 0], rs6s: 0, rs3d: 0, sc: 0, rs7: [0, 0] }; let matched = 0;
  sheets.forEach((s, k) => {
    const segs = p => D[p.view_id].outlines.flatMap(o => o.p.slice(1).map((q, i) => ({ a: o.p[i], b: q }))), w = words(s.view), said = p => { const pw = words(p.storey); return pw.filter(x => w.includes(x)).length / pw.length; }, sc = plans.map(p => ({ p, f: share(s.cut, segs(p)), n: said(p) })).sort((a, b) => b.f.f - a.f.f); let best = sc[0], how = 'linework';
    if (best && best.f.f >= 0.5 && best.f.all >= 50) best = sc.filter(x => x.f.f >= sc[0].f.f - 0.05).sort((a, b) => b.n - a.n || b.f.f - a.f.f)[0];
    else { how = 'title words'; best = sc.slice().sort((a, b) => b.n - a.n)[0]; if (!(best && best.n >= 0.5)) best = null; }
    const id = 'sheet ' + (k + 1) + (NAMES ? ' "' + s.view + '"' : '');
    if (!best) { say('§W_RS ' + id + ' NOT MATCHED to a plan of ours'); return; }
    matched++; const d = D[best.p.view_id];
    const own = (a, v) => d.lines.some(l => l.v && !l.z && l.over && same(a, l) && d.bubbles.some(b => (!v || b.v) && norm(b.t) === a.label && (hyp(b.p, l.a) < 0.05 || hyp(b.p, l.b) < 0.05))), r1 = s.axes.filter(a => own(a, false)), r2 = s.axes.filter(a => own(a, true));
    const figs = d.dimTexts.filter(t => t.v).map(t => ({ t: +t.t, l: d.dimLines.find(l => hyp([(l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2], t.p) < 0.01) })).filter(f => f.l);
    const r3d = s.dims.filter(m => figs.some(f => Math.abs(f.t - m.mm) <= 1 && ((on(m.i, f.l.a) < 0.05 && on(m.j, f.l.b) < 0.05) || (on(m.i, f.l.b) < 0.05 && on(m.j, f.l.a) < 0.05))));
    const r3 = s.dims.filter(m => { if (r3d.includes(m)) return true; const seen = new Set(), go = (p, sum) => { if (on(m.j, p) < 0.05) return Math.abs(sum - m.mm) <= 1; return figs.some(f => { if (seen.has(f)) return false; const q = hyp(f.l.a, p) < 0.05 ? f.l.b : hyp(f.l.b, p) < 0.05 ? f.l.a : null; if (!q) return false; seen.add(f); return go(q, sum + f.t); }); }; return figs.some(f => [f.l.a, f.l.b].some(p => { seen.clear(); return on(m.i, p) < 0.05 && go(p, 0); })); });
    const held = s.tags.map(t => ({ t: norm(t.t), p: t.p })).filter(t => t.t.length >= 2).map(t => ({ t, e: structural.filter(e => e.n.includes(t.t) && toBox(t.p, e.box) <= 3) })), can = held.filter(h => h.e.length), saysIt = (h, v) => d.marks.some(m => (!v || m.v) && norm(m.t).includes(h.t.t) && h.e.some(e => e.g === m.g)), r6 = can.filter(h => saysIt(h, false)), r6s = can.filter(h => saysIt(h, true));
    const cap = d.caption || '', r7 = cap.includes(best.p.name) && /cut [+−]/.test(cap) && /1:\d+/.test(cap), sc7 = !!s.scale && new RegExp('1:' + s.scale + '\\b').test(cap), strong = how === 'linework' && best.f.f >= 0.75;
    [['rs1', r1.length, s.axes.length], ['rs2', r2.length, s.axes.length], ['rs3', r3.length, s.dims.length], ['rs4', best.f.ok, best.f.all], ['rs6', r6.length, can.length], ['rs7', r7 ? 1 : 0, 1]].forEach(([a, x, n]) => { T[a][0] += x; T[a][1] += n; }); T.rs6s += r6s.length; T.rs3d += r3d.length; if (sc7) T.sc++; if (strong) { T.rs4j[0] += best.f.ok; T.rs4j[1] += best.f.all; }
    say('§W_RS ' + id + ' -> plan ' + (plans.indexOf(best.p) + 1) + ' by ' + how + ' | axes ' + r1.length + '/' + s.axes.length + ' bubbles ' + r2.length + '/' + s.axes.length + ' grid dims ' + r3.length + '/' + s.dims.length + ' (one figure ' + r3d.length + ') cut m ' + best.f.ok.toFixed(0) + '/' + best.f.all.toFixed(0) + ' (' + (best.f.f * 100).toFixed(0) + '%) tags ' + r6.length + '/' + can.length + ' (shown at opening ' + r6s.length + ') caption ' + (r7 ? 'yes' : 'no') + (sc7 ? '' : ' (another scale than the sheet\'s)') +
      ' || the author\'s only: other dims ' + (s.dimsAll - s.dims.length) + ', tag words not in the model ' + (held.length - can.length) + ', notes ' + s.notes + ', level figures ' + s.levels + ', view references ' + s.refs + (NAMES ? ' missing dims ' + s.dims.filter(m => !r3.includes(m)).map(m => m.i.label + '-' + m.j.label + '=' + m.mm).join(' ') + ' missing tags ' + can.filter(h => !r6.includes(h)).map(h => h.t.t + '@' + h.e[0].c + '/' + h.e[0].g).join(' ') + ' words not held: ' + [...new Set(held.filter(h => !h.e.length).map(h => h.t.t))].join(' ') : ''));
  });
  if (!matched) { say('§W_RS_VERDICT VACUOUS no sheet of ' + sheets.length + ' found a plan: nothing was judged'); process.exit(2); }
  const X = (id, t, r, d) => t[1] ? ck(id, r, d) : say('§W_RS VACUOUS ' + id + ' the author\'s sheets hold none');
  X('RS1 axes in place under the author\'s label', T.rs1, T.rs1[0] === T.rs1[1], T.rs1.join(' of '));
  X('RS2 bubbles readable at the opening zoom', T.rs2, T.rs2[0] === T.rs2[1], T.rs2.join(' of '));
  X('RS3 axis-to-axis dimensions, value and place', T.rs3, T.rs3[0] >= BAR * T.rs3[1], T.rs3.join(' of ') + ' (as one figure ' + T.rs3d + ')');
  X('RS4 cut lines (sheets matched by linework at 75 % or more)', T.rs4j, T.rs4j[0] >= CUT_MIN * T.rs4j[1], T.rs4j.map(x => x.toFixed(0)).join(' of ') + ' m; all matched sheets ' + T.rs4.map(x => x.toFixed(0)).join(' of ') + ' m');
  X('RS6 tags the model can say, marked on such an element', T.rs6, T.rs6[0] >= BAR * T.rs6[1], T.rs6.join(' of ') + ' (shown at the opening zoom ' + T.rs6s + ')');
  X('RS7 caption: view, cut, scale', T.rs7, T.rs7[0] === T.rs7[1], T.rs7.join(' of ') + ' (the sheet\'s own scale ' + T.sc + ')');
  say('§W_RS_VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' engine=' + ENGINE + (ENGINE === 'node' ? ' (drawing code only; the page run is owed)' : '') + ' sheets=' + sheets.length + ' matched=' + matched + ' judged=' + judged + ' fail=' + fails);
  process.exit(fails ? 1 : 0);
})().catch(e => { say('§W_RS_VERDICT FAIL error ' + (e && e.stack || e)); process.exit(1); });
