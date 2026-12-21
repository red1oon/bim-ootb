// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — WITNESS W-RVT-HYBRID. Spec: bim-ootb prompts/RVT_LANE.md §RVT-HYBRID SPEC (+ its owner ADDITION). Read the § lines of the log after EVERY run; exit 0 is not evidence.
// ISSUE IT PROVES OR DISPROVES: "a .rvt opened through the slim IFC + the reader's own triangles (rvt_worker.js hybrid) is the SAME model as today's
//   full-IFC open: same elements, same non-geometry rows, each saved-mesh element drawn from the reader's own mesh within 1 mm, ZERO new boxes
//   drawn (a stripped element without its mesh is refused, never drawn from the slim stand-in), at less cost".
// Both legs run the SHIPPED code: viewer/rvt_worker.js (module, in this process) and viewer/import_worker.js (in a vm, the Node build of web-ifc
//   0.0.77). Legs: O = both files as on origin/main (today's path); A = this branch, hybrid OFF (the ?rvthybrid=0 kill switch: must equal O);
//   B = hybrid ON; in B's process two RED imports of the same reader output: R1 = one direct mesh dropped on purpose (must be refused, 0 new boxes),
//   R2 = the same drop with the hard fail switched off (hybridNoHardFail, test only: the witness must see 1 new box).
// usage: node viewer/tests/witness_rvt_hybrid.mjs FILE.rvt LABEL [OUTDIR]     (counts only on stdout: no name, path or ElementId of a team file)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm'; import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url'; import { execFileSync, spawnSync } from 'node:child_process';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..'), VIEWER = path.join(ROOT, 'viewer');
const require = createRequire(import.meta.url);
const SB = require(path.join(VIEWER, 'standin_box.js'));
const say = s => console.log(s);
const argv = process.argv.slice(2);

// ── child: one leg ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function leg(which, file, outBase) {
  const T = {}, now = () => performance.now();
  // the code under test: this tree (A, B) or origin/main (O), copied as an ES-module folder (the vendored reader is an ES module named .js)
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'rvthy-' + which + '-'));
  fs.mkdirSync(path.join(D, 'lib', 'rvt-0.29.0'), { recursive: true });
  fs.writeFileSync(path.join(D, 'package.json'), '{"type":"module"}');
  for (const f of ['rvt.js', 'rvt_bg.wasm']) fs.copyFileSync(path.join(VIEWER, 'lib', 'rvt-0.29.0', f), path.join(D, 'lib', 'rvt-0.29.0', f));
  const src = f => which === 'O' ? execFileSync('git', ['-C', ROOT, 'show', 'origin/main:viewer/' + f], { maxBuffer: 1 << 28 }).toString() : fs.readFileSync(path.join(VIEWER, f), 'utf8');
  fs.writeFileSync(path.join(D, 'rvt_worker.js'), src('rvt_worker.js'));
  if (which !== 'O') fs.writeFileSync(path.join(D, 'rvt_direct_mesh.js'), src('rvt_direct_mesh.js'));
  const importWorkerSrc = src('import_worker.js');
  // a module worker's globals: self, postMessage, fetch of its own wasm (file: URL)
  const msgs = []; globalThis.self = globalThis; globalThis.postMessage = (m) => msgs.push(m);
  const nf = globalThis.fetch;
  globalThis.fetch = async (u, o) => { const s = String(u); if (s.startsWith('file:')) return new Response(fs.readFileSync(fileURLToPath(s)), { headers: { 'Content-Type': 'application/wasm' } }); return nf(u, o); };
  await import(pathToFileURL(path.join(D, 'rvt_worker.js')).href);
  const onmsg = self.onmessage;
  const bytes = fs.readFileSync(file), u8 = () => { const b = new Uint8Array(bytes.length); b.set(bytes); return b.buffer; };
  let t = now(); await onmsg({ data: { bytes: u8(), noProgress: true, hybrid: which === 'B' } }); T.reader = +((now() - t) / 1000).toFixed(1);
  const r = msgs.filter(m => m.op !== 'progress').pop();
  if (!r || !r.ok) { say('§W_RVT_HYBRID_LEG leg=' + which + ' verdict=FAIL reason=reader ' + JSON.stringify(r && r.error)); process.exit(3); }
  // the page's next step (rvt_saved_params.js withParams): Mark / Comments by Tag, a second worker call, injected the same way
  const RSP = require(path.join(VIEWER, 'rvt_saved_params.js'));
  const tags = RSP.tagsOf(r.ifc), ids = [...new Set(tags.map(x => +x.tag))];
  msgs.length = 0; t = now(); await onmsg({ data: { op: 'params', bytes: u8(), ids } }); T.params = +((now() - t) / 1000).toFixed(1);
  const pr = msgs.pop(); const pk = RSP.pick({ elements: pr.elements, release_read: pr.release_read }), inj = RSP.inject(r.ifc, pk.byTag);
  const ifcText = inj.text, tagOfGid = {}; tags.forEach(x => { tagOfGid[x.gid] = x.tag; });
  T.ifc_mb = +(ifcText.length / 1048576).toFixed(1); T.secs_ifc_leg = r.secs_ifc_leg != null ? +r.secs_ifc_leg.toFixed(1) : null; T.reader_total = +r.secs.toFixed(1); T.wasm_mb = r.wasm_mb;
  if (r.hybrid) T.hybrid = r.hybrid;
  // the import worker, unchanged, in a vm (its importScripts read from viewer/ and common/)
  const WI = require(process.env.WEB_IFC || path.join(os.homedir(), 'bim-compiler', 'node_modules', 'web-ifc'));
  class IfcAPI extends WI.IfcAPI { Init() { return super.Init(); } }   // the Node build finds its own wasm; the page's locate handler is for the browser
  const runImport = async (extra) => {
    const lines = [], out = [];
    const ctx = { console: { log: (...a) => lines.push(a.join(' ')), warn: (...a) => lines.push(a.join(' ')), error: (...a) => lines.push(a.join(' ')) }, TextDecoder, TextEncoder, performance, URL, Blob, setTimeout, clearTimeout };
    ctx.self = ctx; ctx.postMessage = m => out.push(m);
    ctx.importScripts = (...fs2) => fs2.forEach(f => { if (/web-ifc/.test(f)) { ctx.WebIFC = Object.assign({}, WI, { IfcAPI }); return; } vm.runInContext(fs.readFileSync(path.join(VIEWER, f), 'utf8'), ctx, { filename: f }); });
    vm.createContext(ctx); vm.runInContext(importWorkerSrc, ctx, { filename: 'import_worker.js' });
    const buf = new TextEncoder().encode(ifcText).buffer, t0 = now();
    await ctx.onmessage({ data: Object.assign({ arrayBuffer: buf, filename: path.basename(file).replace(/\.rvt$/i, '.ifc') }, extra || {}) });
    const done = out.find(m => m.type === 'done'), err = out.find(m => m.type === 'error');
    return { done, err, secs: (now() - t0) / 1000, lines: lines.filter(l => l.includes('§') && !/§GEOM_SKIP|§BBOX_BIGMESH|§RVT_HYBRID_REFUSED tag=/.test(l)), refusedLines: lines.filter(l => /§RVT_HYBRID_REFUSED tag=/.test(l)).length };
  };
  const runs = which === 'B' ? (() => {
    // R1 / R2: drop the first direct mesh (by Tag) whose own mesh has > 12 triangles; its Tag stays in directTags (it was stripped from the IFC)
    const dm = r.directMeshes, drop = Object.keys(dm).sort().find(k => dm[k].indices.length / 3 > 12), less = Object.assign({}, dm); delete less[drop];
    return [['B', { directMeshes: dm, directTags: r.directTags }], ['R1', { directMeshes: less, directTags: r.directTags }], ['R2', { directMeshes: less, directTags: r.directTags, hybridNoHardFail: true }]];
  })() : [[which, {}]];
  for (const [name, extra] of runs) {
    const im = await runImport(extra); const T2 = Object.assign({}, T, { import: +im.secs.toFixed(1) });
    if (!im.done) { say('§W_RVT_HYBRID_LEG leg=' + name + ' verdict=FAIL reason=import ' + (im.err && im.err.message)); process.exit(3); }
    im.lines.filter(l => !/§VALIDATE|§WASM_LOCATE/.test(l)).forEach(l => say('  [' + name + '] ' + l.slice(0, 420)));
    if (im.refusedLines) say('  [' + name + '] §RVT_HYBRID_REFUSED per-element lines=' + im.refusedLines);
    const hl = im.lines.find(l => /§RVT_HYBRID leg=import/.test(l)) || '', num = k => { const m = new RegExp(' ' + k + '=(\\d+)').exec(hl); return m ? +m[1] : null; };
    T2.import_line = { direct_meshes: num('direct_meshes'), stripped: num('stripped'), used: num('used'), missing: num('missing'), refused: num('refused'), unclaimed: num('unclaimed'), web_ifc_elements: num('web_ifc_elements') };
    T2.rss_mb = Math.round(process.memoryUsage().rss / 1048576); T2.refused_lines = im.refusedLines;
    T2.file_key = (await import('node:crypto')).createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    fs.writeFileSync(outBase + '.' + name + '.json', JSON.stringify(summarise(im.done, tagOfGid, which === 'B' ? new Set(r.directTags || []) : null, T2)));
    say('§W_RVT_HYBRID_LEG leg=' + name + ' elements=' + im.done.elements.length + ' geometries=' + im.done.geometries.length + ' ' + JSON.stringify(Object.assign({}, T2, { hybrid: T2.hybrid ? { candidates: T2.hybrid.candidates, meshes: T2.hybrid.meshes, stripped: T2.hybrid.stripped, kept: T2.hybrid.kept, refused: T2.hybrid.refused, reversed_dropped: T2.hybrid.reversed_dropped, reversed_kept: T2.hybrid.reversed_kept } : null })));
  }
}

// the done payload as comparable facts: every non-geometry row as is, every geometry as numbers (world = positions + centre)
function summarise(d, tagOfGid, direct, T) {
  const tr = {}; d.transforms.forEach(x => { tr[x.guid] = x; });
  const geo = {};
  for (const g of d.geometries) {
    const P = new Float32Array(g.vertices), F = new Int32Array(g.indices), c = tr[g.guid] || { cx: 0, cy: 0, cz: 0 }, C = [c.cx, c.cy, c.cz];
    const lo = [1e18, 1e18, 1e18], hi = [-1e18, -1e18, -1e18];
    for (let i = 0; i < P.length; i += 3) for (let a = 0; a < 3; a++) { const v = P[i + a] + C[a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; }
    let area = 0, vol = 0; const edges = new Map(), key = i => Math.round(P[i * 3] * 1e4) + ',' + Math.round(P[i * 3 + 1] * 1e4) + ',' + Math.round(P[i * 3 + 2] * 1e4), judgeClosed = F.length <= 600000;
    for (let k = 0; k < F.length; k += 3) {
      const a = F[k] * 3, b = F[k + 1] * 3, e = F[k + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[e] - P[a], wy = P[e + 1] - P[a + 1], wz = P[e + 2] - P[a + 2];
      area += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2;
      vol += (P[a] * (P[b + 1] * P[e + 2] - P[b + 2] * P[e + 1]) - P[a + 1] * (P[b] * P[e + 2] - P[b + 2] * P[e]) + P[a + 2] * (P[b] * P[e + 1] - P[b + 1] * P[e])) / 6;
      if (judgeClosed) for (const [x, y] of [[F[k], F[k + 1]], [F[k + 1], F[k + 2]], [F[k + 2], F[k]]]) { const ka = key(x), kb = key(y); if (ka === kb) continue; const kk = ka < kb ? ka + '|' + kb : kb + '|' + ka; edges.set(kk, (edges.get(kk) || 0) + 1); }
    }
    let open = 0; edges.forEach(n => { if (n !== 2) open++; });
    geo[g.guid] = { tris: F.length / 3, lo, hi, area, vol: Math.abs(vol), closed: judgeClosed && open === 0, hash: g.geomHash, svol: vol };
  }
  const els = d.elements.map(e => { const o = Object.assign({}, e); delete o.expressID; delete o._bboxX; delete o._bboxY; delete o._bboxZ; return o; });
  const tags = {}; d.elements.forEach(e => { tags[e.guid] = tagOfGid[e.guid] || null; });
  const meta = { storeys: d.meta.storeys, declaredStoreys: d.meta.declaredStoreys, georefOffset: d.meta.georefOffset, siteGuid: d.meta.siteGuid, siteLocation: d.meta.siteLocation, georef: d.meta.georef, gridAxes: d.meta.gridAxes, disciplines: d.meta.disciplines, elementCount: d.meta.elementCount };
  return { T, els, geo, tags, direct: direct ? [...direct] : null, transforms: d.transforms, meta, psets: d.psets, spaces: d.spaces, spaceProps: d.spaceProps, relFills: d.relFills, bomTree: d.bomTree,
    schedules: d.schedules, tasks: d.tasks, taskSequences: d.taskSequences, taskElements: d.taskElements, calendars: d.calendars };
}

// ── parent: run the legs, compare ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const canon = v => JSON.stringify(v, (k, x) => typeof x === 'number' ? +x.toFixed(9) : x);
const sortRows = a => (a || []).map(canon).sort();
function sameRows(a, b) { const A = sortRows(a), B = sortRows(b); if (A.length !== B.length) return { same: false, a: A.length, b: B.length, diff: Math.abs(A.length - B.length) }; let d = 0; for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) d++; return { same: d === 0, a: A.length, b: B.length, diff: d }; }
const NONGEO_TR = ['guid', 'rx', 'ry', 'rz'];
// H3: the Viewer's draw-time drops, run with the SAME code streaming.js runs (standin_box.js filterRows, then refuseRows), twice (two stream passes):
// every element not drawn must have exactly one error line
function dropsLogged(L, label) {
  const cls = {}; L.els.forEach(e => { cls[e.guid] = e.ifcClass; });
  const rows = Object.keys(L.geo).map(g => { const x = L.geo[g], r = new Array(16).fill(null); r[0] = g; r[1] = g; r[11] = cls[g]; r[12] = '';
    for (let a = 0; a < 3; a++) { r[4 + a] = (x.lo[a] + x.hi[a]) / 2; r[13 + a] = x.hi[a] - x.lo[a]; } return r; });
  const pr = (L.psets || []).filter(p => p[1] === 'RvtElementRecordGeometry').map(p => [p[0], p[2], p[3]]), rf = SB.refusedFromPsets(pr);
  const ce = console.error, cl = console.log, lines = []; console.error = (...a) => lines.push(a.join(' ')); console.log = () => { };
  let kept = rows; const key = label + ':' + Math.random();
  try { for (let pass = 0; pass < 2; pass++) { kept = SB.filterRows(rows, h => L.geo[h].tris <= 12, key); kept = SB.refuseRows(kept, rf, key).rows; } } finally { console.error = ce; console.log = cl; }
  const logged = new Set(lines.filter(l => /§RVT_(REFUSED_STANDIN|STANDIN_BOXES)_EL/.test(l)).map(l => /guid=(\S+)/.exec(l)[1]));
  const hybridRefused = pr.filter(p => p[1] === 'SavedMeshRefusal' && /^partial: hybrid_no_direct_mesh/.test(p[2])).length;
  const readerRefused = Object.keys(rf.refused).filter(g => L.geo[g]).length - hybridRefused, byReason = {};
  Object.keys(rf.refused).forEach(g => { if (!L.geo[g]) return; const k = rf.refused[g].reason; byReason[k] = (byReason[k] || 0) + 1; });
  return { not_drawn: rows.length - kept.length, lines: lines.filter(l => /_EL /.test(l)).length, logged: logged.size, hybridRefused, readerRefused, byReason };
}
// drawn box-like set: what the Viewer would DRAW (after the ONE refusal rule) whose mesh is box-shaped (<= 12 triangles) or whose body source is a reader box
function boxLikeDrawn(L) {
  const rows = (L.psets || []).filter(p => p[1] === 'RvtElementRecordGeometry').map(p => [p[0], p[2], p[3]]);
  const ref = SB.refusedFromPsets(rows).refused, src = {}; rows.forEach(r => { if (r[1] === 'BodySource') src[r[0]] = r[2]; });
  const out = new Set(); let refused = 0;
  for (const g of Object.keys(L.geo)) { if (ref[g]) { refused++; continue; } if (L.geo[g].tris <= 12 || SB.isReaderBox(src[g])) out.add(g); }
  return { set: out, refused };
}
function zeroBoxes(O, H) { const a = boxLikeDrawn(O), b = boxLikeDrawn(H); const nb = [...b.set].filter(g => !a.set.has(g)).length; return { today: a.set.size, hybrid: b.set.size, new_boxes: nb, refused_today: a.refused, refused_hybrid: b.refused }; }

function compare(base, hy) {
  const res = { fail: [] };
  const gO = new Set(base.els.map(e => e.guid)), gH = new Set(hy.els.map(e => e.guid));
  const onlyO = [...gO].filter(g => !gH.has(g)), onlyH = [...gH].filter(g => !gO.has(g));
  if (onlyO.length || onlyH.length) res.fail.push('elements only_today=' + onlyO.length + ' only_hybrid=' + onlyH.length);
  const direct = new Set(hy.direct || []), isDirect = g => direct.has(hy.tags[g]);
  // (c) non-geometry content: element rows (surface parts without their triangle count), every other table, meta, the web-ifc elements' transforms
  const stripGeo = e => { const o = Object.assign({}, e); if (o.surfParts) o.surfParts = o.surfParts.map(p => ({ style: p.style, rgba: p.rgba })); return o; };
  const elRow = {}; base.els.forEach(e => { elRow[e.guid] = e; }); const elDiffBy = {};
  hy.els.forEach(e => { const o = elRow[e.guid]; if (!o) return; const A = stripGeo(o), B = stripGeo(e); if (canon(A) !== canon(B)) { const f = Object.keys(Object.assign({}, A, B)).filter(k => canon(A[k]) !== canon(B[k])).join('+'); const k = (isDirect(e.guid) ? 'direct:' : 'webifc:') + f; elDiffBy[k] = (elDiffBy[k] || 0) + 1; } });
  const surfTrisDiff = hy.els.filter(e => { const o = elRow[e.guid]; return o && canon((o.surfParts || []).map(p => p.tris)) !== canon((e.surfParts || []).map(p => p.tris)); }).length;
  const tables = { elements: sameRows(base.els.map(stripGeo), hy.els.map(stripGeo)) };
  for (const k of ['psets', 'spaces', 'spaceProps', 'relFills', 'bomTree', 'schedules', 'tasks', 'taskSequences', 'taskElements', 'calendars']) tables[k] = sameRows(base[k], hy[k]);
  tables.meta = { same: canon(base.meta) === canon(hy.meta) };
  const trO = {}; base.transforms.forEach(x => { trO[x.guid] = x; }); let trDiff = 0;
  hy.transforms.forEach(x => { const o = trO[x.guid]; if (!o) return; if (isDirect(x.guid) ? !NONGEO_TR.every(k => o[k] === x[k]) : canon(o) !== canon(x)) trDiff++; });
  tables.transforms = { same: trDiff === 0 && base.transforms.length === hy.transforms.length, a: base.transforms.length, b: hy.transforms.length, diff: trDiff };
  for (const [k, v] of Object.entries(tables)) if (!v.same) res.fail.push('table_' + k + ' ' + JSON.stringify(v));
  // (b) geometry: the direct elements against today's web-ifc mesh of the full IFC; the web-ifc elements must not change at all
  let windJ = 0, windOk = 0, windBadBy = {}, bbBadFiner = 0, bbBadInside = 0, nD = 0, triEq = 0, triMore = 0, triFewer = 0, bbOk = 0, worst = 0, volJ = 0, volOk = 0, areaOk = 0, notClosed = 0, hashEqW = 0, nW = 0, wWorst = 0, boxD = 0, boxOk = 0;
  const finerBy = {}, fewerBy = {}, bbBadBy = {}, volBadBy = {}, cls = {}; hy.els.forEach(e => { cls[e.guid] = e.ifcClass; });
  for (const g of Object.keys(hy.geo)) {
    const a = base.geo[g], b = hy.geo[g]; if (!a) continue;
    const d = Math.max(...[0, 1, 2].map(i => Math.max(Math.abs(a.lo[i] - b.lo[i]), Math.abs(a.hi[i] - b.hi[i]))));
    if (isDirect(g)) {
      nD++; worst = Math.max(worst, d);
      if (d <= 0.001) bbOk++; else { bbBadBy[cls[g]] = (bbBadBy[cls[g]] || 0) + 1; bbBadFiner += b.tris > a.tris ? 1 : 0;   // intel, not a pass: is today's box inside the direct one (a coarser polygon of the same curve)?
        if ([0, 1, 2].every(i => a.lo[i] >= b.lo[i] - 1e-6 && a.hi[i] <= b.hi[i] + 1e-6)) bbBadInside++; }
      if (a.svol != null && b.svol != null && Math.abs(a.svol) > 1e-9 && Math.abs(b.svol) > 1e-9) { windJ++; if (Math.sign(a.svol) === Math.sign(b.svol)) windOk++; else windBadBy[cls[g]] = (windBadBy[cls[g]] || 0) + 1; }
      if (a.tris === b.tris) triEq++; else if (b.tris > a.tris) { triMore++; finerBy[cls[g]] = (finerBy[cls[g]] || 0) + 1; } else { triFewer++; fewerBy[cls[g]] = (fewerBy[cls[g]] || 0) + 1; }
      if (a.closed && b.closed) { volJ++; const dv = Math.abs(a.vol - b.vol) / Math.max(1e-9, a.vol), da = Math.abs(a.area - b.area) / Math.max(1e-9, a.area); if (dv <= 1e-3) volOk++; else volBadBy[cls[g]] = (volBadBy[cls[g]] || 0) + 1; if (da <= 1e-3) areaOk++; } else notClosed++;
    } else { nW++; if (a.hash === b.hash) hashEqW++; wWorst = Math.max(wWorst, d); }
  }
  const geoNote = `winding_same_as_today=${windOk}/${windJ} direct=${nD} same_triangles=${triEq} direct_finer=${triMore} direct_fewer=${triFewer} bbox_minmax_1mm=${bbOk}/${nD} worst_m=${worst.toFixed(4)} closed_both=${volJ} volume_0.1pct=${volOk}/${volJ} area_0.1pct=${areaOk}/${volJ} not_closed_either=${notClosed} web_ifc=${nW} web_ifc_same_hash=${hashEqW}/${nW} web_ifc_worst_m=${wWorst.toFixed(4)}`;
  if (bbOk < nD) res.fail.push('direct_bbox_over_1mm=' + (nD - bbOk) + ' by_class=' + JSON.stringify(bbBadBy) + ' of_them_direct_finer=' + bbBadFiner + ' today_box_inside_direct_box=' + bbBadInside);
  if (volJ && volOk < volJ) res.fail.push('direct_volume_over_0.1pct=' + (volJ - volOk) + ' by_class=' + JSON.stringify(volBadBy));
  if (windOk < windJ) res.fail.push('direct_winding_reversed=' + (windJ - windOk) + ' by_class=' + JSON.stringify(windBadBy) + ' (a FrontSide class would be culled from outside)');
  if (nW && hashEqW < nW) res.fail.push('web_ifc_geometry_changed=' + (nW - hashEqW));
  return { res, geoNote, tables, elDiffBy, surfTrisDiff, finerBy, fewerBy, nD, volBadBy, bbBadBy };
}

// ── the page leg (P): the Viewer's REAL .rvt open (rvt_open.js -> rvt_saved_params.js -> rvt_worker.js -> import.js -> import_worker.js), headless,
// swiftshader, § lines only; opened twice in one tab: the second open must come from the IFC cache WITH its meshes. mode 'off' = ?rvthybrid=0.
async function pageLeg(file, label, mode) {
  const http = require('http'), { chromium } = require(process.env.PW || path.join(os.homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright'));
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.db': 'application/octet-stream', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const server = http.createServer((q, res) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(ROOT, path.normalize(u));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader'] });
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; } catch (e) { } });
  await ctx.addInitScript(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require(path.join(ROOT, 'common', 'rvt_affirm.js')).TEXT_HASH);
  const page = await ctx.newPage(), lines = [], t0 = Date.now();
  page.on('console', m => { const t = m.text(); if (t.includes('§')) lines.push(t); });
  page.on('filechooser', fc => fc.setFiles(file).catch(() => { }));
  const url = `http://127.0.0.1:${server.address().port}/viewer/viewer.html` + (mode === 'off' ? '?rvthybrid=0' : '');
  const open = async (n) => {
    await page.waitForFunction(() => window.APP && typeof window.APP.openModelDb === 'function', null, { timeout: 120e3 });
    await page.evaluate(() => { window.APP.openModelDb(); });
    let modal = false; const want = () => lines.filter(l => l.startsWith('§RVT_REFUSED_STANDIN bld=') || l.startsWith('§RVT_REFUSED_STANDIN ')).length >= n;
    while (Date.now() - t0 < 1500e3 && !want()) { await new Promise(r => setTimeout(r, 500)); if (!modal && await page.locator('#merge-new-btn').isVisible().catch(() => false)) { modal = true; await page.locator('#merge-new-btn').click().catch(() => { }); } }
    await new Promise(r => setTimeout(r, 2000));
  };
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await open(1);
  if (mode !== 'off') { await page.goto(url, { waitUntil: 'domcontentloaded' }); await open(2); }
  await browser.close(); server.close();
  fs.writeFileSync(path.join(os.homedir(), '.cache', 'rvt_bridge', 'runs', 'hybrid', label + '.page.' + (mode || 'on') + '.raw.log'), lines.join('\n') + '\n');
  const pick = re => lines.filter(l => re.test(l));
  const pg = pick(/^§RVT_HYBRID leg=page/), im = pick(/^§RVT_HYBRID leg=import/), rd = pick(/^§RVT_HYBRID leg=reader/), ch = pick(/^§RVT_CACHE/), st = pick(/^§RVT_REFUSED_STANDIN /), bad = pick(/§RVT_HYBRID_REFUSED|verdict=FAIL reason=rvt_direct_mesh_not_loaded/);
  [...rd, ...pg, ...ch, ...im, ...st].forEach(l => say('  [page ' + (mode || 'on') + '] ' + l.slice(0, 400)));
  const num = (l, k) => { const m = l && new RegExp(' ' + k + '=(\\d+)').exec(l); return m ? +m[1] : null; };
  let ok;
  if (mode === 'off') ok = pg.length >= 1 && num(pg[0], 'direct_meshes') === 0 && im.length === 0 && !rd.length;
  else ok = pg.length >= 2 && im.length >= 2 && im.every(l => num(l, 'missing') === 0 && num(l, 'refused') === 0 && num(l, 'used') > 0 && num(l, 'used') === num(l, 'direct_meshes')) && rd.length === 1 && ch.some(l => /^§RVT_CACHE hit/.test(l)) && !bad.length;
  say(`§W_RVT_HYBRID_PAGE label=${label} mode=${mode || 'on'} reader_lines=${rd.length} page_lines=${pg.length} import_lines=${im.length} cache_hit=${ch.some(l => /^§RVT_CACHE hit/.test(l))} hybrid_refused_or_unloaded=${bad.length} secs=${((Date.now() - t0) / 1000).toFixed(0)} verdict=${ok ? 'PASS' : 'FAIL'}`);
  process.exit(ok ? 0 : 1);
}
if (argv[0] === '--leg') { await leg(argv[1], argv[2], argv[3]); process.exit(0); }
if (argv[0] === '--page') { await pageLeg(argv[1], argv[2], argv[3]); }
const [FILE, LABEL = 'f', OUTDIR = path.join(os.homedir(), '.cache', 'rvt_bridge', 'runs', 'hybrid')] = argv;
if (!FILE) { say('usage: witness_rvt_hybrid.mjs FILE.rvt LABEL [OUTDIR]'); process.exit(2); }
fs.mkdirSync(OUTDIR, { recursive: true });
const size = fs.statSync(FILE).size, LIMIT = 167362560; say('§W_RVT_HYBRID_START label=' + LABEL + ' bytes=' + size + ' tab_limit=' + LIMIT + (size > LIMIT ? ' OVER the tab limit (the tab refuses it; judged here anyway)' : ' within the tab limit'));
const legs = (process.env.LEGS || 'O,A,B').split(','), J = {}, base = path.join(OUTDIR, LABEL);
for (const L of legs) {
  const names = L === 'B' ? ['B', 'R1', 'R2'] : [L];
  if (!(process.env.REUSE === '1' && names.every(n => fs.existsSync(base + '.' + n + '.json')))) {
    const p = spawnSync(process.execPath, ['--max-old-space-size=14000', fileURLToPath(import.meta.url), '--leg', L, FILE, base], { encoding: 'utf8', maxBuffer: 1 << 28 });
    process.stdout.write(p.stdout || ''); if (p.status !== 0) { say('§W_RVT_HYBRID_LEG leg=' + L + ' exit=' + p.status + ' ' + String(p.stderr || '').slice(-800)); continue; }
  } else say('§W_RVT_HYBRID_LEG leg=' + L + ' reused');
  names.forEach(n => { if (fs.existsSync(base + '.' + n + '.json')) J[n] = JSON.parse(fs.readFileSync(base + '.' + n + '.json', 'utf8')); });
}
const V = {};
const BASE_FILE = process.env.RVT_HYBRID_BASELINE || path.join(HERE, 'rvt_hybrid_refused_baseline.json');   // the env = the ratchet's planted RED (a lowered copy must FAIL)
const line = (tag, c) => {
  say(`§W_RVT_HYBRID_${tag} label=${LABEL} ${c.geoNote}`);
  say(`§W_RVT_HYBRID_${tag}_TABLES label=${LABEL} ` + Object.entries(c.tables).map(([k, v]) => k + '=' + (v.same ? 'same' : 'DIFF') + (v.a != null ? '(' + v.a + (v.same ? '' : '/' + v.b + ' diff=' + v.diff) + ')' : '')).join(' ') + ' element_field_diffs=' + JSON.stringify(c.elDiffBy) + ' surf_part_tris_differ=' + c.surfTrisDiff);
  if (Object.keys(c.finerBy).length || Object.keys(c.fewerBy).length) say(`§W_RVT_HYBRID_${tag}_FINER label=${LABEL} direct_finer_by_class=${JSON.stringify(c.finerBy)} direct_fewer_by_class=${JSON.stringify(c.fewerBy)}`);
};
if (J.O && J.A) { const c = compare(J.O, J.A); line('RED', c); const allHash = Object.keys(J.A.geo).every(g => J.O.geo[g] && J.O.geo[g].hash === J.A.geo[g].hash) && Object.keys(J.O.geo).length === Object.keys(J.A.geo).length; V.red = !c.res.fail.length && allHash ? 'PASS' : 'FAIL'; say(`§W_RVT_HYBRID_RED_VERDICT label=${LABEL} ${V.red} (kill switch off = origin/main's payload, every geometry hash equal: ${allHash}) ifc_mb O=${J.O.T.ifc_mb} A=${J.A.T.ifc_mb}` + (c.res.fail.length ? ' fails=' + c.res.fail.join('; ') : '')); }
if (J.O && J.B) {
  const c = compare(J.O, J.B); line('B', c);
  const il = J.B.T.import_line || {}, z2 = zeroBoxes(J.O, J.B), solid = J.B.T.hybrid ? J.B.T.hybrid.candidates + J.B.T.hybrid.kept.hosts + J.B.T.hybrid.kept.dup_tag + J.B.T.hybrid.kept.no_tag + Object.values(J.B.T.hybrid.kept.parametric || {}).reduce((a, b) => a + b, 0) : 0;
  say(`§W_RVT_HYBRID_Z1 label=${LABEL} solid_shape_entities=${solid} stripped=${il.stripped} direct_meshes=${il.direct_meshes} used=${il.used} missing=${il.missing} refused=${il.refused} unclaimed=${il.unclaimed} kept_on_ifc=${JSON.stringify(J.B.T.hybrid && J.B.T.hybrid.kept)} verdict=${!solid ? 'VACUOUS' : (il.missing === 0 && il.refused === 0 ? 'PASS' : 'FAIL')}`);
  say(`§W_RVT_HYBRID_Z2 label=${LABEL} box_like_today=${z2.today} box_like_hybrid=${z2.hybrid} new_boxes=${z2.new_boxes} refused_today=${z2.refused_today} refused_hybrid=${z2.refused_hybrid} verdict=${!solid ? 'VACUOUS' : (z2.new_boxes === 0 ? 'PASS' : 'FAIL')}`);
  if (!solid || !il.used) V.z = 'INCONCLUSIVE'; else V.z = il.missing === 0 && il.refused === 0 && z2.new_boxes === 0 ? 'PASS' : 'FAIL';
  if (J.R1 && J.R2) {
    const a = zeroBoxes(J.O, J.R1), b = zeroBoxes(J.O, J.R2), i1 = J.R1.T.import_line || {}, i2 = J.R2.T.import_line || {};
    const ok = i1.refused === 1 && i1.missing === 0 && a.new_boxes === 0 && b.new_boxes === 1 && i2.missing === 1;
    V.z3 = !solid ? 'INCONCLUSIVE' : (ok ? 'PASS' : 'FAIL');
    say(`§W_RVT_HYBRID_Z3 label=${LABEL} one_mesh_dropped: hard_fail_on refused=${i1.refused} missing=${i1.missing} new_boxes=${a.new_boxes} | hard_fail_off missing=${i2.missing} new_boxes=${b.new_boxes} verdict=${V.z3}`);
  }
  // H3 no quiet drop, on B and on the RED R1 (one refused there by design)
  for (const n of ['B', 'R1']) { if (!J[n]) continue; const d = dropsLogged(J[n], LABEL + n), il2 = J[n].T.import_line || {};
    const ok = d.not_drawn === d.logged && d.lines === d.logged && (J[n].T.refused_lines || 0) === d.hybridRefused && d.hybridRefused === (il2.refused || 0);
    V['h3_' + n] = ok ? 'PASS' : 'FAIL';
    say(`§W_RVT_HYBRID_H3 label=${LABEL} leg=${n} not_drawn=${d.not_drawn} refused_logged=${d.logged} error_lines=${d.lines} (two stream passes) hybrid_refused_rows=${d.hybridRefused} hybrid_refused_import_lines=${J[n].T.refused_lines || 0} reader_refused=${d.readerRefused} verdict=${V['h3_' + n]}`);
    if (n === 'B') {   // H2 the reader's own refusals: a RATCHET per file (key = the file's SHA-256, 12 hex), may only fall
      let base = {}; try { base = JSON.parse(fs.readFileSync(BASE_FILE, 'utf8')); } catch (e) { base = {}; }
      const k = 'refused_' + J.B.T.file_key, b = base[k];
      V.ratchet = b == null ? 'NO BASELINE' : d.readerRefused > b ? 'FAIL' : 'PASS';
      say(`§W_RVT_HYBRID_RATCHET label=${LABEL} key=${k} reader_refused=${d.readerRefused} baseline=${b == null ? 'none' : b} by_reason=${JSON.stringify(d.byReason)} verdict=${V.ratchet}` +
        (b != null && d.readerRefused < b ? ` FELL: lower ${path.relative(ROOT, BASE_FILE)} "${k}" to ${d.readerRefused} in the same commit` : '') + (b == null ? ` (add "${k}": ${d.readerRefused} to ${path.relative(ROOT, BASE_FILE)})` : ''));
    }
  }
  V.hybrid = c.nD === 0 ? 'INCONCLUSIVE' : (c.res.fail.length ? 'FAIL' : 'PASS');
  say(`§W_RVT_HYBRID_VERDICT label=${LABEL} ${V.hybrid} judged_direct=${c.nD}` + (c.res.fail.length ? ' fails=' + c.res.fail.join('; ') : '') + (c.nD === 0 ? ' (no element went direct: nothing judged)' : ''));
}
const cost = L => J[L] ? `reader_total_s=${J[L].T.reader_total} ifc_leg_s=${J[L].T.secs_ifc_leg} ifc_mb=${J[L].T.ifc_mb} import_s=${J[L].T.import} params_s=${J[L].T.params} wasm_mb=${J[L].T.wasm_mb} rss_mb=${J[L].T.rss_mb}` + (J[L].T.hybrid ? ` glb_mb=${J[L].T.hybrid.glb_mb} secs_glb=${J[L].T.hybrid.secs_glb.toFixed(1)} secs_mesh=${J[L].T.hybrid.secs_mesh.toFixed(1)} secs_ifc=${J[L].T.hybrid.secs_ifc.toFixed(1)} direct_tris=${J[L].T.hybrid.tris} direct_verts=${J[L].T.hybrid.verts}` : '') : 'n/a';
say(`§W_RVT_HYBRID_COST label=${LABEL} TODAY(O) ${cost("O")} today_ifc_leg_s(A, same code path, timed)=${J.A ? J.A.T.secs_ifc_leg : "n/a"} | HYBRID(B) ${cost("B")}`);
// H1: the hybrid's own fault is zero-tolerance: a stripped element without its mesh (refused or missing) in leg B = exit 1; so is any other FAIL
const ilB = (J.B && J.B.T.import_line) || {}, h1 = J.B ? (ilB.missing === 0 && ilB.refused === 0 ? 'PASS' : 'FAIL') : 'n/a';
const all = [V.hybrid, V.z, V.z3, V.red, V.h3_B, V.h3_R1, V.ratchet, h1], anyFail = all.includes('FAIL') || !J.O || !J.B;
say(`§W_RVT_HYBRID_SUMMARY label=${LABEL} hybrid=${V.hybrid || 'n/a'} h1_zero_missing=${h1} zero_boxes=${V.z || 'n/a'} red_hard_fail=${V.z3 || 'n/a'} red_kill_switch=${V.red || 'n/a'} no_quiet_drop=${V.h3_B || 'n/a'}/${V.h3_R1 || 'n/a'} ratchet=${V.ratchet || 'n/a'} verdict=${anyFail ? 'FAIL' : (all.includes('INCONCLUSIVE') || all.includes('NO BASELINE') ? 'INCONCLUSIVE' : 'PASS')}`);
process.exit(anyFail ? 1 : 0);
