// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — WITNESS W-RVT-WELD. Spec: prompts/RVT_IMPORT_WELD.md §4 (claims W1-W7). Read the § lines of the log after EVERY run; exit 0 is not evidence.
// ISSUE IT PROVES OR DISPROVES: "a model opened from a .rvt gets a smaller mesh that is the SAME surface with the SAME hard edges, and nothing else changes: not one other
//   field of the import, not one byte of an .ifc import, and the kill switch gives today's import back".
// Runs the SHIPPED code: viewer/rvt_worker.js (the reader), viewer/import_worker.js in a vm (Node build of web-ifc 0.0.77), viewer/import.js in a vm (who sets the flag).
//   "today" = every viewer/ and common/ file from origin/main (git show). usage: node viewer/tests/witness_rvt_weld.mjs FILE.rvt [OUTDIR]     (public files only: numbers are printed)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm'; import crypto from 'node:crypto'; import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url'; import { execFileSync } from 'node:child_process';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..'), VIEWER = path.join(ROOT, 'viewer');
const require = createRequire(import.meta.url);
const { Witness } = require('../../witness_kit/contract.js'), SB = require('../standin_box.js'), LEAN = require('../rvt_mesh_lean.js');
const FILE = process.argv[2], OUT = process.argv[3] || path.join(os.tmpdir(), 'rvt_weld'), BASE = process.env.RVT_WELD_BASE || 'origin/main';
const IFC_DIR = process.env.IFC_DIR || path.join(os.homedir(), 'bim-ootb', 'IFC'), IFCS = ['Duplex_ARC.ifc', 'SampleHouse_ARC.ifc'].map(f => path.join(IFC_DIR, f));
if (!FILE || !fs.existsSync(FILE)) { console.log('§W_RVT_WELD_SUMMARY verdict=INCONCLUSIVE reason=no_file'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const LOG = path.join(OUT, path.basename(FILE).replace(/\.rvt$/i, '') + '.log'); fs.writeFileSync(LOG, '');
const say = s => { fs.appendFileSync(LOG, s + '\n'); process.stdout.write(s + '\n'); };
const V = {}, verdict = (k, v, text) => { V[k] = v; say(`§W_RVT_WELD_${k} ${text} verdict=${v}`); };

// ── the two trees, and one import through either ──
const here = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8'), cache = {};
const base = rel => cache[rel] || (cache[rel] = execFileSync('git', ['-C', ROOT, 'show', BASE + ':' + rel], { maxBuffer: 1 << 28 }).toString());
const WI = require(process.env.WEB_IFC || path.join(os.homedir(), 'bim-compiler', 'node_modules', 'web-ifc'));
class IfcAPI extends WI.IfcAPI { Init() { return super.Init(); } }   // the Node build finds its own wasm
async function runImport(read, bytes, filename, extra) {
  const lines = [], out = [], lg = (...a) => lines.push(a.join(' ')), loaded = [];
  const ctx = { console: { log: lg, warn: lg, error: lg }, TextDecoder, TextEncoder, performance, URL, Blob, setTimeout, clearTimeout };
  ctx.self = ctx; ctx.postMessage = m => out.push(m);
  ctx.importScripts = (...f) => f.forEach(x => { if (/web-ifc/.test(x)) { ctx.WebIFC = Object.assign({}, WI, { IfcAPI }); return; } loaded.push(x); vm.runInContext(read(path.posix.join('viewer', x)), ctx, { filename: x }); });
  vm.createContext(ctx); vm.runInContext(read('viewer/import_worker.js'), ctx, { filename: 'import_worker.js' });
  const b = new Uint8Array(bytes.length); b.set(bytes); const t = performance.now();
  await ctx.onmessage({ data: Object.assign({ arrayBuffer: b.buffer, filename }, extra) });
  const done = out.find(m => m.type === 'done'); if (!done) throw new Error('import failed: ' + JSON.stringify(out.find(m => m.type === 'error')));
  return { done, secs: (performance.now() - t) / 1000, loaded, weld: lines.filter(l => /§RVT_WELD/.test(l)) };
}
// every byte of the payload, buffers included, in key order as sent
function digest(x) {
  const h = crypto.createHash('sha256'); let bufs = 0;
  (function walk(v) {
    if (v && Object.prototype.toString.call(v) === '[object ArrayBuffer]') { bufs++; h.update('B' + v.byteLength + ':'); h.update(new Uint8Array(v)); }
    else if (Array.isArray(v)) { h.update('[' + v.length); v.forEach(walk); }
    else if (v && typeof v === 'object') Object.keys(v).forEach(k => { h.update('k' + k + '='); walk(v[k]); });
    else h.update(typeof v + ':' + (Object.is(v, -0) ? '-0' : String(v)) + ';');
  })(x); return { sha: h.digest('hex').slice(0, 16), bufs };
}
// what the REAL import.js posts to its worker for a file (no DOM; the worker stub answers with an error, which ends the import)
async function posted(file, search, off) {
  let msg = null; const el = () => ({ style: {}, parentElement: { style: {} }, addEventListener() { } });
  const ctx = { console: { log() { }, warn() { }, error() { } }, location: { href: 'http://x/viewer/viewer.html' + search, search }, localStorage: { getItem: k => off && k === 'rvt_weld_off' ? '1' : null }, URL, URLSearchParams, setTimeout, indexedDB: { open: () => ({}) },
    caches: { match: async () => ({ arrayBuffer: async () => new ArrayBuffer(8) }) }, document: { getElementById: el, createElement: el },
    Worker: class { postMessage(m) { msg = m; this.onmessage({ data: { type: 'error', message: 'stub' } }); } terminate() { } } };
  ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
  vm.runInContext(here('common/import_key.js'), ctx); vm.runInContext(here('viewer/import.js') + '\n;this.__setup = setupImport;', ctx);
  const A = {}; ctx.__setup(A); await A.importMultiIFC([Object.assign({ name: 'm.ifc', size: 10, arrayBuffer: async () => new ArrayBuffer(10) }, file)]);
  if (!msg) throw new Error('import.js posted nothing'); return msg.leanMesh;
}

// ── measures ──
const mesh = g => ({ P: new Float32Array(g.vertices), I: new Int32Array(g.indices) }), nv = m => m.P.length / 3, ntri = m => m.I.length / 3;
const pt = (m, i) => [m.P[3 * i], m.P[3 * i + 1], m.P[3 * i + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a); return l ? a.map(x => x / l) : a; };
function facts(m) {
  const T = [], lo = [1e18, 1e18, 1e18], hi = [-1e18, -1e18, -1e18], E = new Map(), C = new Float64Array(m.P.length); let area = 0, vol = 0;
  for (let k = 0; k < m.I.length; k += 3) {
    const v = [m.I[k], m.I[k + 1], m.I[k + 2]], p = v.map(i => pt(m, i)), n = crs(sub(p[1], p[0]), sub(p[2], p[0])), l = Math.hypot(...n);
    p.forEach(q => { for (let a = 0; a < 3; a++) { if (q[a] < lo[a]) lo[a] = q[a]; if (q[a] > hi[a]) hi[a] = q[a]; } });
    area += l / 2; vol += dot(p[0], crs(p[1], p[2])) / 6; v.forEach(i => { for (let a = 0; a < 3; a++) C[3 * i + a] += n[a]; }); T.push({ v, p, l });
    for (let j = 0; j < 3; j++) { const a = p[j].join(), b = p[(j + 1) % 3].join(); if (a === b) continue; const f = a < b, key = f ? a + '|' + b : b + '|' + a, e = E.get(key) || [0, 0]; e[f ? 0 : 1]++; E.set(key, e); }
  }
  let open = 0; E.forEach(e => { if (e[0] !== e[1]) open++; });
  return { T, lo, hi, area, vol, closed: open === 0, C };
}
// closest point on a triangle (Ericson), with its barycentric weights: the M1 metric (exact point to triangle), in JS
function near(p, t) {
  const [a, b, c] = t.p, ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); let w;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp), cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp), vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
  if (d1 <= 0 && d2 <= 0) w = [1, 0, 0]; else if (d3 >= 0 && d4 <= d3) w = [0, 1, 0]; else if (d6 >= 0 && d5 <= d6) w = [0, 0, 1];
  else if (vc <= 0 && d1 >= 0 && d3 <= 0) { const s = d1 / (d1 - d3); w = [1 - s, s, 0]; } else if (vb <= 0 && d2 >= 0 && d6 <= 0) { const s = d2 / (d2 - d6); w = [1 - s, 0, s]; }
  else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const s = (d4 - d3) / ((d4 - d3) + (d5 - d6)); w = [0, 1 - s, s]; } else { const s = 1 / (va + vb + vc); w = [va * s, vb * s, vc * s]; }
  return { d: Math.hypot(...[0, 1, 2].map(i => p[i] - w[0] * a[i] - w[1] * b[i] - w[2] * c[i])), w };
}
const drawn = (F, t, w) => norm([0, 1, 2].map(a => t.v.reduce((s, i, j) => s + w[j] * norm([F.C[3 * i], F.C[3 * i + 1], F.C[3 * i + 2]])[a], 0)));   // the normal the Viewer interpolates there
const N_PTS = +(process.env.PTS || 200), MAX_PAIRS = 4e7;   // points per mesh and side (plus every corner when affordable)
function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function samples(F, seed) {
  const r = rng(seed), cum = []; let s = 0; F.T.forEach(t => cum.push(s += t.l)); const out = [];
  for (let i = 0; i < N_PTS; i++) { const x = r() * s; let k = cum.findIndex(c => c >= x); if (k < 0) k = cum.length - 1; const u = Math.sqrt(r()), v = r(), w = [1 - u, u * (1 - v), u * v], t = F.T[k]; out.push({ p: [0, 1, 2].map(a => w[0] * t.p[0][a] + w[1] * t.p[1][a] + w[2] * t.p[2][a]), n: drawn(F, t, w), f: true }); }
  return out;
}
// distance both ways (samples + every corner), and the drawn normal at today's samples against the new mesh's (the best agreeing face within TOL of the point)
function twoWay(A, B, tol) {
  let d = 0, ang = 0, n = 0;
  [[A, B, 7, true], [B, A, 8, false]].forEach(([X, Y, seed, judge]) => {
    const S = samples(X, seed); if (X.T.length * 3 * Y.T.length < MAX_PAIRS) X.T.forEach(t => t.p.forEach(p => S.push({ p })));
    S.forEach(s => {
      let m = 1e18, best = -2; for (const t of Y.T) { const q = near(s.p, t); if (q.d < m) m = q.d; if (judge && s.f && q.d <= 2 * tol) { const c = dot(s.n, drawn(Y, t, q.w)); if (c > best) best = c; } }
      if (m > d) d = m; if (judge && s.f && best > -2) { n++; const a = Math.acos(Math.max(-1, Math.min(1, best))) * 180 / Math.PI; if (a > ang) ang = a; }
    });
  });
  return { d, ang, n };
}
const box = (a, b) => Math.max(...[0, 1, 2].map(i => Math.max(Math.abs(a.lo[i] - b.lo[i]), Math.abs(a.hi[i] - b.hi[i]))));
const ANG = 0.5;   // degrees; the weld itself joins normals within 0.081
function judge(m0, m1, tol) {
  const a = facts(m0), b = facts(m1), w = twoWay(a, b, tol), dv = Math.abs(a.vol - b.vol);
  return { tol, box: box(a, b), area: Math.abs(a.area - b.area) / a.area, closed: a.closed, closedAfter: b.closed, vol: dv, volLimit: tol * a.area + 1e-6 * Math.abs(a.vol), sameSign: !a.closed || Math.sign(a.vol) === Math.sign(b.vol), dist: w.d, ang: w.ang, judged: w.n, v0: nv(m0), v1: nv(m1), t0: ntri(m0), t1: ntri(m1) };
}
const okShape = r => r.box <= r.tol && r.area <= 1e-6 && r.dist <= r.tol && (!r.closed || (r.closedAfter && r.sameSign && r.vol <= r.volLimit));
// a second, separate count of what the merge could still take out: per plane, a point with no outline edge, or on a straight outline between exactly two neighbours of the whole mesh
function removable(m) {
  const F = facts(m), G = new Map(), D = new Map();
  F.T.forEach(t => { if (!t.l) return; const n = norm(crs(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0]))), k = n.map(x => Math.round(x * 1e3) || 0).join() + ',' + Math.round(dot(n, t.p[0]) * 1e4); (G.get(k) || G.set(k, []).get(k)).push(t); });
  let n = 0; G.forEach(L => {
    const E = new Set(), P = new Set(), O = new Set(); L.forEach(t => t.p.forEach((p, j) => { P.add(p.join()); E.add(p.join() + '|' + t.p[(j + 1) % 3].join()); }));
    E.forEach(e => { const [a, b] = e.split('|'); if (E.has(b + '|' + a)) return; [[a, b], [b, a]].forEach(([x, y]) => { O.add(x); (D.get(x) || D.set(x, new Set()).get(x)).add(y); }); }); P.forEach(p => { if (!O.has(p)) n++; }); });
  D.forEach((s, v) => { if (s.size !== 2) return; const o = v.split(',').map(Number), [x, y] = [...s].map(q => sub(q.split(',').map(Number), o)); if (dot(x, y) < 0 && Math.hypot(...crs(x, y)) / Math.hypot(...sub(x, y)) <= LEAN.tolOf(m.P)) n++; });
  return n;
}
// the end of each placed part in the index buffer, as the worker passes it (from the import's own per-part counts)
const partEnds = (d, times) => { const m = new Map(); d.elements.forEach(e => { let s = 0; if (e.surfParts) m.set(e.guid, e.surfParts.map(p => s += p.tris * 3 * times)); }); return g => { const e = m.get(g.guid); return e && e[e.length - 1] * 4 === g.indices.byteLength * times ? e : null; }; };
const distinct = d => { const m = new Map(); d.geometries.forEach(g => { if (!m.has(g.geomHash)) m.set(g.geomHash, g); }); return m; };

// ── run ──
const git = (...a) => execFileSync('git', ['-C', ROOT, ...a]).toString().trim();
say(`§W_RVT_WELD_START file=${path.basename(FILE)} bytes=${fs.statSync(FILE).size} base=${BASE}@${git('rev-parse', '--short', BASE)} tree=${git('rev-parse', '--short', 'HEAD')}${git('status', '--porcelain', '--', 'viewer') ? '+uncommitted' : ''}`);
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'rvtweld-')), LIB = 'lib/rvt-0.29.0';   // the vendored reader is an ES module named .js
fs.mkdirSync(path.join(D, LIB), { recursive: true }); fs.writeFileSync(path.join(D, 'package.json'), '{"type":"module"}');
for (const f of [LIB + '/rvt.js', LIB + '/rvt_bg.wasm', 'rvt_worker.js']) fs.copyFileSync(path.join(VIEWER, f), path.join(D, f));
const msgs = [], nf = globalThis.fetch; globalThis.self = globalThis; globalThis.postMessage = m => msgs.push(m);
globalThis.fetch = async (u, o) => String(u).startsWith('file:') ? new Response(fs.readFileSync(fileURLToPath(String(u))), { headers: { 'Content-Type': 'application/wasm' } }) : nf(u, o);
await import(pathToFileURL(path.join(D, 'rvt_worker.js')).href);
await globalThis.onmessage({ data: { bytes: new Uint8Array(fs.readFileSync(FILE)).buffer, noProgress: true } });
const r = msgs.pop(); if (!r.ok) { say('§W_RVT_WELD_SUMMARY verdict=INCONCLUSIVE reason=reader ' + r.error); process.exit(2); }
// the page's next step (rvt_saved_params.js withParams): Mark / Comments by ElementId, put into the IFC; the import keeps psets only for such a file
const RSP = require('../rvt_saved_params.js');
await globalThis.onmessage({ data: { op: 'params', bytes: new Uint8Array(fs.readFileSync(FILE)).buffer, ids: [...new Set(RSP.tagsOf(r.ifc).map(x => +x.tag))] } });
const pr = msgs.pop(), inj = RSP.inject(r.ifc, RSP.pick({ elements: pr.elements, release_read: pr.release_read }).byTag); fs.rmSync(D, { recursive: true });
const ifc = new TextEncoder().encode(inj.text), name = path.basename(FILE).replace(/\.rvt$/i, '.ifc');
const O = await runImport(base, ifc, name, {}), A = await runImport(here, ifc, name, { leanMesh: true }), K = await runImport(here, ifc, name, {});
A.weld.forEach(l => say('  ' + l)); say(`§W_RVT_WELD_COST import_secs today=${O.secs.toFixed(2)} lean=${A.secs.toFixed(2)} reader_secs=${r.secs.toFixed(1)}`);

// W1 + W3 on every distinct shape of the .rvt (all elements that share it share the verdict)
const byGuid = new Map(A.done.geometries.map(g => [g.guid, g])), cls = new Map(O.done.elements.map(e => [e.guid, e.ifcClass])), rows = [], seen = new Set();
O.done.geometries.forEach(g => { const b = byGuid.get(g.guid), k = g.geomHash + (b && b.geomHash); if (seen.has(k)) return; seen.add(k); const m0 = mesh(g); rows.push(Object.assign({ guid: g.guid, cls: cls.get(g.guid) }, b ? judge(m0, mesh(b), LEAN.tolOf(m0.P)) : { missing: true })); });
const num = { type: 'number' }, max = (L, k) => L.reduce((m, x) => Math.max(m, x[k]), 0);
function shapeClaim(tag, L, label) {
  const kit = Witness('rvt_weld_' + label).population(() => L).schema({ type: 'object', required: ['guid', 'box', 'area', 'dist', 'ang', 'v0', 'v1', 't0', 't1'], properties: { box: num, area: num, dist: num, ang: num } })
    .invariant('same shape on every row', rs => rs.every(okShape)).redControl(rs => { rs[0] = Object.assign({}, rs[0], { dist: 0.01 }); return rs; }).run(l => say('  ' + l));
  const closed = L.filter(x => x.closed), bad = L.filter(x => !okShape(x));
  verdict(tag, !L.length ? 'INCONCLUSIVE' : kit.fail || bad.length ? 'FAIL' : 'PASS', `file=${label} shapes=${L.length} bad=${bad.length} box_max_m=${max(L, 'box').toExponential(2)} area_rel_max=${max(L, 'area').toExponential(2)} dist_two_way_max_m=${max(L, 'dist').toExponential(2)} tol_m=${Math.min(...L.map(x => x.tol)).toExponential(2)}..${max(L, 'tol').toExponential(2)} closed_today=${closed.length} still_closed=${closed.filter(x => x.closedAfter).length} volume_same_sign=${closed.filter(x => x.sameSign).length}/${closed.length} volume_diff_max_m3=${max(closed, 'vol').toExponential(2)}`);
  bad.slice(0, 5).forEach(x => say('    bad ' + JSON.stringify(x)));
}
shapeClaim('W1', rows, path.basename(FILE));
{ // W1 RED: the metric must see one missing triangle and a 10 mm shift
  const g = O.done.geometries.find(x => new Int32Array(x.indices).length > 36) || O.done.geometries[0], m = mesh(g), tol = LEAN.tolOf(m.P);
  const drop = judge(m, { P: m.P, I: m.I.slice(3) }, tol), sh = judge(m, { P: m.P.map((x, i) => i % 3 === 2 ? x + 0.01 : x), I: m.I }, tol), self = judge(m, m, tol), flip = judge(m, { P: m.P, I: m.I.map((_, i) => m.I[i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1]) }, tol);
  const ok = okShape(self) && self.dist < 1e-9 && !okShape(drop) && !okShape(sh) && (!self.closed || !okShape(flip));
  verdict('W1_RED', ok ? 'PASS' : 'FAIL', `self_dist_m=${self.dist.toExponential(1)} triangle_dropped_caught=${!okShape(drop)} shifted_10mm_dist_m=${sh.dist.toFixed(4)} caught=${!okShape(sh)} winding_flipped_caught=${self.closed ? !okShape(flip) : 'n/a(open mesh)'}`);
}
// W2
const sum = (d, k) => d.geometries.reduce((s, g) => s + g[k].byteLength / 12, 0), v0 = sum(O.done, 'vertices'), v1 = sum(A.done, 'vertices'), t0 = sum(O.done, 'indices'), t1 = sum(A.done, 'indices'), h0 = distinct(O.done), h1 = distinct(A.done);
const left = m => [...m.values()].reduce((s, g) => s + removable(mesh(g)), 0), rm0 = left(h0), rm1 = left(h1);
verdict('W2', !O.done.geometries.length ? 'INCONCLUSIVE' : v1 < v0 && t1 < t0 ? 'PASS' : 'FAIL', `elements=${O.done.geometries.length} vertices=${v0}->${v1} (${(100 * (v1 / v0 - 1)).toFixed(1)}%)${v1 === v0 ? ' NO-OP' : ''} triangles=${t0}->${t1} (${(100 * (t1 / t0 - 1)).toFixed(1)}%)${t1 === t0 ? ' NO-OP' : ''} distinct_hashes=${h0.size}->${h1.size} removable_points_separate_count=${rm0}->${rm1}`);
// W2 known answer: each distinct mesh of the .rvt, every triangle cut into 16, must come back to no more triangles than today's, and be the same shape
// (a cut point is the exact weighted sum of the corners, so two triangles on one edge get the same float32 point)
{
  const cut = m => { const P = [], I = []; for (let k = 0; k < m.I.length; k += 3) { const [a, b, c] = [0, 1, 2].map(j => pt(m, m.I[k + j])), q = (i, j) => [0, 1, 2].map(x => (a[x] * (4 - i - j) + b[x] * i + c[x] * j) / 4), put = (...t) => t.forEach(p => { I.push(P.length / 3); P.push(...p); });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) { put(q(i, j), q(i + 1, j), q(i, j + 1)); if (i + j < 3) put(q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); } } return { P: new Float32Array(P), I: new Int32Array(I) }; };
  const L = []; let a = 0, b = 0, c = 0, back = 0, noEnds = 0; const ends16 = partEnds(O.done, 16); h0.forEach(g => { const m = mesh(g), f = cut(m), en = ends16(g), x = LEAN.lean(f.P, f.I, en), n = x ? { P: x.positions, I: x.indices } : f; a += ntri(m); b += ntri(f); c += ntri(n); if (!en) noEnds++; if (ntri(n) <= ntri(m)) back++; L.push(judge(f, n, LEAN.tolOf(f.P))); });
  verdict('W2_KNOWN', !L.length ? 'INCONCLUSIVE' : back === L.length && L.every(okShape) ? 'PASS' : 'FAIL', `(control made from the file's own shapes, every triangle cut into 16) shapes=${L.length} triangles today=${a} cut=${b} merged=${c} back_to_today_or_fewer=${back}/${L.length} parts_unknown=${noEnds} same_shape=${L.filter(okShape).length}/${L.length} normal_max_deg=${max(L, 'ang').toFixed(3)}`);
}
// W3
{
  const byPos = m => { const ids = new Map(), P = [], I = Array.from(m.I, i => { const k = pt(m, i).join(); let x = ids.get(k); if (x === undefined) { x = P.length / 3; ids.set(k, x); P.push(...pt(m, i)); } return x; }); return { P: new Float32Array(P), I: new Int32Array(I) }; };
  const cornerNormals = m => { const F = facts(m), by = new Map(); F.T.forEach(t => t.v.forEach((v, j) => { const k = t.p[j].join(), n = norm([F.C[3 * v], F.C[3 * v + 1], F.C[3 * v + 2]]).map(x => x.toFixed(2).replace('-0.00', '0.00')).join(); (by.get(k) || by.set(k, new Set()).get(k)).add(n); })); return Math.max(...[...by.values()].map(s => s.size)); };
  const g = O.done.geometries.find(x => x.indices.byteLength / 12 === 12) || O.done.geometries[0], m = mesh(g), b = mesh(byGuid.get(g.guid)), red = byPos(m), jr = judge(m, red, LEAN.tolOf(m.P));
  const n = rows.reduce((s, x) => s + x.judged, 0), bad = rows.filter(x => x.ang > ANG).length;
  verdict('W3', !n ? 'INCONCLUSIVE' : !bad && cornerNormals(b) === cornerNormals(m) && cornerNormals(m) >= 3 ? 'PASS' : 'FAIL', `points=${n} shapes=${rows.length} normal_changed_over_${ANG}deg=${bad} max_deg=${max(rows, 'ang').toFixed(3)} sharp_element=${cls.get(g.guid)} normals_at_its_corner today=${cornerNormals(m)} lean=${cornerNormals(b)}`);
  verdict('W3_RED', jr.ang > ANG && cornerNormals(red) < cornerNormals(m) ? 'PASS' : 'FAIL', `weld that ignores normals: max_deg=${jr.ang.toFixed(1)} normals_at_its_corner=${cornerNormals(red)} caught=${jr.ang > ANG}`);
}
// W4 + W5
const flag = { ifc: await posted({}, '', false), rvt: await posted({ _fromRvt: true }, '', false), url: await posted({ _fromRvt: true }, '?rvtweld=0', false), store: await posted({ _fromRvt: true }, '', true) };
const marked = /ifcFile\._fromRvt = true/.test(here('viewer/rvt_open.js'));
for (const f of IFCS) {
  const n = path.basename(f); if (!fs.existsSync(f)) { verdict('W4_' + n, 'INCONCLUSIVE', 'missing'); continue; }
  const b = fs.readFileSync(f), o = await runImport(base, b, n, {}), a = await runImport(here, b, n, {}), x = digest(o.done), y = digest(a.done), again = digest((await runImport(base, b, n, {})).done);
  const red = digest((await runImport(here, b, n, { leanMesh: true })).done);
  verdict('W4_' + n, !o.done.geometries.length || again.sha !== x.sha ? 'INCONCLUSIVE' : x.sha === y.sha && flag.ifc === undefined && !a.weld.length && !a.loaded.some(l => /rvt_mesh_lean/.test(l)) && red.sha !== x.sha ? 'PASS' : 'FAIL', `payload_sha main=${x.sha} here=${y.sha} buffers=${x.bufs} elements=${o.done.elements.length} flag_posted=${flag.ifc} lean_loaded=${a.loaded.some(l => /rvt_mesh_lean/.test(l))} red_forced_on_differs=${red.sha !== x.sha}`);
  // the same pass on these real meshes (curved furniture included), as test shapes only: an .ifc import never runs it
  const L = [], sb = []; let p = 0, q = 0, u = 0, w = 0; const en = partEnds(o.done, 1); distinct(o.done).forEach(g => { const m = mesh(g), z = LEAN.lean(m.P, m.I, en(g)), k = z ? { P: z.positions, I: z.indices } : m; p += ntri(m); q += ntri(k); u += nv(m); w += nv(k); L.push(Object.assign({ guid: g.guid }, judge(m, k, LEAN.tolOf(m.P)))); });
  shapeClaim('W1_AS_TEST_SHAPES_' + n, L, n); const bad = L.filter(x => x.ang > ANG).length;
  verdict('W3_AS_TEST_SHAPES_' + n, bad ? 'FAIL' : 'PASS', `triangles=${p}->${q} vertices=${u}->${w} normal_changed_over_${ANG}deg=${bad}/${L.length} max_deg=${max(L, 'ang').toFixed(3)}`);
  L.filter(x => x.ang > ANG).slice(0, 4).forEach(x => say('    bad ' + JSON.stringify(x)));
}
{ const x = digest(O.done), y = digest(K.done), z = digest(A.done);
  verdict('W5', !O.done.geometries.length ? 'INCONCLUSIVE' : x.sha === y.sha && z.sha !== x.sha && marked && flag.rvt === true && flag.url === undefined && flag.store === undefined ? 'PASS' : 'FAIL', `payload_sha main=${x.sha} switched_off=${y.sha} on=${z.sha} import_js_flag: rvt=${flag.rvt} ?rvtweld=0=${flag.url} rvt_weld_off=1=${flag.store} rvt_open_marks_file=${marked}`); }
// W6
{ const parts = Object.keys(O.done).filter(k => k !== 'geometries' && k !== 'type'), diff = parts.filter(k => digest(O.done[k]).sha !== digest(A.done[k]).sha), count = k => Array.isArray(O.done[k]) ? O.done[k].length : 1;
  const order = O.done.geometries.length === A.done.geometries.length && O.done.geometries.every((g, i) => g.guid === A.done.geometries[i].guid);
  verdict('W6', !O.done.elements.length ? 'INCONCLUSIVE' : diff.length || !order || Object.keys(A.done).length !== Object.keys(O.done).length ? 'FAIL' : 'PASS', `fields=${parts.map(k => k + ':' + count(k)).join(',')} different=${diff.length ? diff.join(',') : 'none'} same_elements_have_a_mesh=${order} empty_in_this_file=${parts.filter(k => count(k) === 0).join(',') || 'none'}`); }
// W7
{ const stand = d => { const el = new Map(d.elements.map(e => [e.guid, e])), tr = d.transforms.map(t => { const x = new Array(16).fill(null); x[0] = x[1] = t.guid; x[4] = t.cx; x[5] = t.cy; x[6] = t.cz; x[11] = (el.get(t.guid) || {}).ifcClass; x[12] = ''; x[13] = t.bx; x[14] = t.by; x[15] = t.bz; return x; }), T = new Map(d.geometries.map(g => [g.guid, g.indices.byteLength / 12]));
    const f = SB.find(tr, g => T.get(g) <= 12); return { boxy: [...T.values()].filter(n => n <= 12).length, judged: f.judged, out: f.standins.map(s => s.guid).sort().join() }; };
  const a = stand(O.done), b = stand(A.done);
  verdict('W7', !b.judged ? 'INCONCLUSIVE' : a.out === b.out ? 'PASS' : 'FAIL', `box_shaped=${a.boxy}->${b.boxy} judged=${b.judged} not_drawn_today=${a.out ? a.out.split(',').length : 0} not_drawn_lean=${b.out ? b.out.split(',').length : 0} same_set=${a.out === b.out}`); }
const all = Object.values(V), end = all.includes('FAIL') ? 'FAIL' : all.includes('INCONCLUSIVE') ? 'INCONCLUSIVE' : 'PASS';
say(`§W_RVT_WELD_SUMMARY file=${path.basename(FILE)} claims=${all.length} pass=${all.filter(x => x === 'PASS').length} failed=${Object.keys(V).filter(k => V[k] === 'FAIL').join(',') || 'none'} inconclusive=${Object.keys(V).filter(k => V[k] === 'INCONCLUSIVE').join(',') || 'none'} verdict=${end} log=${LOG}`);
process.exit(end === 'PASS' ? 0 : 1);
