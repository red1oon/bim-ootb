#!/usr/bin/env node
// PROVES: modeller/roof_geom.js pitched roofs over outlines that turn inward
// PROVES: modeller/designer_param.js the typed offset of a slab or roof outline
/**
 * # ⚠ DO NOT REMOVE — W-ROOF-SKELETON + W-OUTLINE-OFFSET (prompts/SPEC_DESIGNER_PARITY.md §2c; MODELLER_MASTER row 14). Read the log after every run.
 * ISSUES: an L, U or T outline was refused a pitched roof; `o=0.5` moved a wall but did nothing for a floor, ceiling or roof.
 * Node, no browser: the real tool, op-log, occt fold and IFC writer through node_page.js. PART=skeleton | offset runs one half (default: both, side by side).
 * RED control: MODELLER_SRC=<main>/modeller must FAIL. ROOF_BASE=<file> = the roof_geom.js C1 compares convex roofs with (main before §2c).
 */
'use strict';
const path = require('path'), cp = require('child_process'), SRC = process.env.MODELLER_SRC, PART = process.env.PART, T = '§ROOF-SKELETON ';
let pass = 0, fail = 0, inc = 0;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); return c; }, na = (n, w) => { inc++; console.log(T + 'INCONCLUSIVE ' + n + ' | ' + w); };
const done = () => { const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'part=' + (PART || 'both') + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' src=' + (SRC || 'this checkout') + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2); };
const close = (a, b, r) => Math.abs(a - b) <= (r || 1e-6) * Math.max(1, Math.abs(b));
const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const inside = (r, p) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
let seed = 20261225; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const SHAPES = { L: [[0, 0], [10, 0], [10, 4], [6, 4], [6, 9], [0, 9]], 'L equal legs': [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]], U: [[0, 0], [12, 0], [12, 8], [8, 8], [8, 4], [4, 4], [4, 8], [0, 8]],
  'U uneven': [[0, 0], [12, 0], [12, 8], [9, 8], [9, 5], [4, 5], [4, 7], [0, 7]], T: [[0, 0], [12, 0], [12, 4], [8, 4], [8, 10], [4, 10], [4, 4], [0, 4]], plus: [[4, 0], [8, 0], [8, 4], [12, 4], [12, 8], [8, 8], [8, 12], [4, 12], [4, 8], [0, 8], [0, 4], [4, 4]] };
const roofRow = (pts, o) => Object.assign({ footprint: { points: pts }, pitchDeg: 30, gable: [], overhang: 0, thickness: 0.2, base: { z: 3 }, ifc_class: 'IfcRoof', predefined_type: 'HIP_ROOF' }, o);
// a random right-angled outline: a walk over grid cells, its border
function rectilinear() {
  for (;;) {
    const w = 6, G = {}, on = (a, b) => G[a + ',' + b], E = new Map(); let x = 2, y = 2, ok = true;
    for (let k = 0; k < 11; k++) { G[x + ',' + y] = 1; const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rnd() * 4)]; x = Math.min(w - 1, Math.max(0, x + d[0])); y = Math.min(w - 1, Math.max(0, y + d[1])); }
    const put = (a, b, c, d) => { if (E.has(a + ',' + b)) ok = false; E.set(a + ',' + b, [c, d]); };
    Object.keys(G).forEach(k => { const [i, j] = k.split(',').map(Number); if (!on(i, j - 1)) put(i, j, i + 1, j); if (!on(i + 1, j)) put(i + 1, j, i + 1, j + 1); if (!on(i, j + 1)) put(i + 1, j + 1, i, j + 1); if (!on(i - 1, j)) put(i, j + 1, i, j); });
    if (!ok) continue;
    const s = [...E.keys()][0], r = []; let c = s; do { const p = c.split(',').map(Number); r.push(p); c = E.get(c).join(','); } while (c !== s);
    if (r.length !== E.size) continue;
    const q = r.filter((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]); }), m = rnd() < 0.5 ? [0, 2, 4, 6, 8, 10, 12] : [0, 1.3, 3.1, 4.2, 6.9, 7.7, 10];
    if (q.length > 4) return q.map(p => [m[p[0]], m[p[1]]]);
  }
}
const star = () => { const n = 6 + Math.floor(rnd() * 8); return [...Array(n)].map((_, i) => { const r = 2 + rnd() * 6, a = (i + rnd() * 0.7) / n * 2 * Math.PI; return [r * Math.cos(a), r * Math.sin(a)]; }); };
// what a roof surface must be, judged from its faces alone: every plan point under exactly one slope, that slope's plane through its own eaves edge at the pitch, slopes
// equal where they meet, water never trapped (every inner corner has a lower neighbour)
function judge(RG, P) {
  const bad = RG.checkRoof(P); if (bad) return bad.reason + ': ' + bad.why;
  const r = RG.roof(P), O = r.outline, tn = Math.tan(P.pitchDeg * Math.PI / 180), top = r.faces.slice(0, 2 * r.regions).filter((_, i) => i % 2 === 0), at = new Map(), low = new Map();
  if (!close(top.reduce((s, f) => s + area(f), 0), Math.abs(area(O)))) return 'the slopes do not add up to the outline';
  for (const f of top) {
    const a = f[0], n = [0, 0, 0]; f.forEach((p, i) => { const q = f[(i + 1) % f.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); });
    if (!close(Math.hypot(n[0], n[1]) / n[2], tn, 1e-5)) return 'a slope is not at the pitch';
    if (f.some(p => Math.abs((p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1] + (p[2] - a[2]) * n[2]) / n[2] > 1e-5)) return 'a slope is not flat';
    if (!f.some((p, i) => { const q = f[(i + 1) % f.length]; return Math.abs(p[2] - r.eavesZ) < 1e-6 && Math.abs(q[2] - r.eavesZ) < 1e-6; })) return 'a slope does not reach its eaves';
    f.forEach((p, i) => { const k = p[0].toFixed(5) + ',' + p[1].toFixed(5); if (at.has(k) && Math.abs(at.get(k) - p[2]) > 1e-6) at.set(k, NaN); else at.set(k, p[2]); [f[(i + 1) % f.length], f[(i + f.length - 1) % f.length]].forEach(q => { if (q[2] < p[2] - 1e-7) low.set(k, 1); else if (!low.has(k)) low.set(k, Math.abs(p[2] - r.eavesZ) < 1e-6 ? 1 : 0); }); });
  }
  if ([...at.values()].some(isNaN)) return 'two slopes meet at different heights';
  for (let i = 0; i < 60; i++) { const xs = O.map(p => p[0]), ys = O.map(p => p[1]), p = [Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), Math.min(...ys) + rnd() * (Math.max(...ys) - Math.min(...ys))], n = top.filter(f => inside(f, p)).length; if (n !== (inside(O, p) ? 1 : 0)) return 'a plan point is under ' + n + ' slopes'; }
  if ([...low.values()].some(v => !v)) { const flat = [...low.entries()].filter(([, v]) => !v).map(([k]) => at.get(k)); if (flat.some(h => h < r.ridgeZ - 1e-6 && !top.some(f => f.some((p, i) => { const q = f[(i + 1) % f.length]; return Math.abs(p[2] - h) < 1e-7 && Math.abs(q[2] - h) < 1e-7; })))) return 'water is trapped'; }
  return null;
}

async function skeleton() {
  const RG = require(path.join(path.resolve(SRC || path.join(__dirname, '..')), 'roof_geom.js')), base = process.env.ROOF_BASE ? require(path.resolve(process.env.ROOF_BASE)) : null;
  if (base) {
    let n = 0, d = 0; while (n < 1000) {
      const m = 3 + Math.floor(rnd() * 6), a = [...Array(m)].map(() => rnd() * 2 * Math.PI).sort((x, y) => x - y), P = roofRow(a.map(x => [6 * Math.cos(x), 4 * Math.sin(x)]), { overhang: rnd() < 0.5 ? 0 : 0.4, gable: a.map((_, i) => i).filter(i => i && rnd() < 0.3) });
      if (base.checkRoof(P)) continue; n++; if (RG.checkRoof(P)) { d++; continue; }
      const x = base.roof(P).faces, y = RG.roof(P).faces, same = (f, g) => f.length === g.length && f.every(p => g.some(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) <= 1e-6)); if (x.length !== y.length || !x.every(f => y.some(g => same(f, g)))) d++;
    }
    chk('C1 convex roofs are the same as before', d === 0, 'judged=' + n + ' differ=' + d);
  }
  for (const k in SHAPES) { const w = [0, 0.5].map(oh => judge(RG, roofRow(SHAPES[k], { overhang: oh }))); chk('C2 ' + k, !w[0] && !w[1], w.find(Boolean) || 'whole, at the pitch, drains; with and without overhang'); }
  const ccw = p => area(p) < 0 ? [...p].reverse() : p, gables = p => { const t = p.map((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; return (q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0]) > 0; }), g = []; t.forEach((x, i) => { if (x && t[(i + 1) % p.length] && !g.includes(i - 1) && rnd() < 0.6) g.push(i); }); return g; };
  for (const [name, f, gab] of [['right-angled', rectilinear], ['irregular', star], ['right-angled, with gables,', rectilinear, true]]) { let n = 0; const bad = []; while (n < 400) { const p = ccw(f()), g = gab ? gables(p) : []; if (gab && (!g.length || g.length === p.length)) continue; n++; const w = judge(RG, roofRow(p, { gable: g })); if (w) bad.push(w + ' ' + JSON.stringify(p)); } chk('C2 400 random ' + name + ' outlines', !bad.length, 'judged=' + n + ' bad=' + bad.length + (bad[0] ? ' first: ' + bad[0].slice(0, 300) : '')); }
  const L = SHAPES.L, re = (o, p) => (RG.checkRoof(roofRow(p || L, o)) || {}).reason;
  chk('C5 refusals', re({ gable: [2] }) === 'roof-gable-at-reflex' && re({ gable: [0] }) === undefined && re({}, [[0, 0], [2, 0], [4, 0], [4, 3], [0, 3]]) === 'roof-corner-on-line' && re({ overhang: 3 }, SHAPES.U) === 'outline-collapses' && re({}, [...L].reverse()) === undefined,
    'gable beside the inward corner=' + re({ gable: [2] }) + ' gable elsewhere=' + re({ gable: [0] }) + ' corner on a line=' + re({}, [[0, 0], [2, 0], [4, 0], [4, 3], [0, 3]]) + ' notch closed by the overhang=' + re({ overhang: 3 }, SHAPES.U) + ' drawn clockwise=' + re({}, [...L].reverse()));
  // the solid and the file, through the real tool
  const NP = require('./node_page.js'), P = await NP.page({ src: SRC }), O = P.O, B = window.Bonsai, u = {}, W = await P.tool(); await O.setModelKey('roofsk');
  ['mode', 'kind', 't', 'h', 'st', 'so', 'rt', 'rp', 'ro', 'rz', 'cs', 'len', 'ang', 'ty', 'tname', 'tlay', 'lv', 'lname', 'lz', 'lset', 'top'].forEach(k => { u[k] = { value: '', style: {}, options: [], querySelector: () => ({ textContent: '' }) }; }); W._ui = u;
  W.toggle(true, { btns: {} }, 'roof'); W.cycleMode('polygon'); u.rt.value = '0.2'; u.rp.value = '30'; u.ro.value = '0.4'; u.rz.value = '3';
  const want = {}; let k = 0;
  for (const name of ['L', 'L equal legs', 'U', 'T', 'plus']) {
    const pts = SHAPES[name].map(p => [p[0] + 20 * k, p[1]]); k++;
    const b = W._boundary(pts, 'polygon', null), r = b && b.ok ? await W._commitRoof() : b; if (!r || !r.ok) { chk('C4 ' + name + ' drawn', false, 'reason=' + (r && r.reason)); continue; }
    const id = r.ids[0], D = 0.2 / Math.cos(Math.PI / 6), A = Math.abs(area(RG.offsetRing(pts, 0.4))), v = (await B.queryFeatures([id], { volume: true })).volumes[id], bx = P.box(id); want[id] = A * D;
    chk('C3 C4 ' + name + ': one row, a closed solid of area x D', close(v, A * D), 'volume=' + v.toFixed(6) + ' = ' + A.toFixed(4) + ' x ' + D.toFixed(6) + ' top z=' + (bx ? bx[5].toFixed(4) : '-'));
  }
  if (Object.keys(want).length) {
    const out = await B.ifc.build(), api = await B.ifc._init(), id = api.OpenModel(out.bytes), I = window.WebIFC, v = api.GetLineIDsWithType(id, I.IFCROOF), vols = [];
    for (let i = 0; i < v.size(); i++) { const m = api.GetFlatMesh(id, v.get(i)); let s = 0; for (let g = 0; g < m.geometries.size(); g++) { const G = api.GetGeometry(id, m.geometries.get(g).geometryExpressID), X = api.GetVertexArray(G.GetVertexData(), G.GetVertexDataSize()), N = api.GetIndexArray(G.GetIndexData(), G.GetIndexDataSize()), q = j => [X[6 * j], X[6 * j + 1], X[6 * j + 2]], o = q(N[0]).slice(); for (let j = 0; j < N.length; j += 3) { const [a, b, c] = [q(N[j]), q(N[j + 1]), q(N[j + 2])].map(p => [p[0] - o[0], p[1] - o[1], p[2] - o[2]]); s += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } } vols.push(Math.abs(s)); }
    const w = Object.values(want); chk('C4 the IFC file reads back at those volumes', vols.length === w.length && w.every(x => vols.some(y => close(y, x, 1e-4))), 'file=' + vols.map(x => x.toFixed(4)) + ' want=' + w.map(x => x.toFixed(4)));
  }
}

async function offset() {
  const NP = require('./node_page.js'), P = await NP.page({ src: SRC }), O = P.O, B = window.Bonsai; await P.tool(); await O.setModelKey('outoff'); const DP = await B.paramLib();
  const L = SHAPES.L, n = () => O._geomOps().slice(0, O.cursor).length, vol = async f => (await B.queryFeatures([f], { volume: true })).volumes[f];
  const grown = (r, d) => Math.abs(area(r)) + d * r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0) + d * d * r.reduce((s, p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]]; return s + Math.tan(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) / 2); }, 0);
  const put = async (op_type, params) => (await O.commitGesture([{ op_type, params }])).ids[0];
  const slab = (pts, kind, o) => put('GEOM_SLAB', Object.assign({ boundary: { points: pts }, thickness: 0.2, base: { z: 0 }, kind, ifc_class: kind === 'ceiling' ? 'IfcCovering' : 'IfcSlab', predefined_type: kind === 'ceiling' ? 'CEILING' : 'FLOOR' }, o));
  const sh = d => L.map(p => [p[0] + d, p[1]]), f = await slab(L, 'floor'), c = await slab(sh(20), 'ceiling', { offset: 2.6 }), r = await put('GEOM_ROOF', roofRow(sh(40), { overhang: 0.3 })), D = 0.2 / Math.cos(Math.PI / 6);
  if (fail) return;
  for (const [name, id, t, oh] of [['floor', f, 0.2, 0], ['ceiling', c, 0.2, 0], ['roof', r, D, 0.3]]) for (const d of [0.5, -0.4]) {
    const n0 = n(), e = await DP.commitTyped(id, 'o=' + d, {}), v = e.ok ? await vol(id) : NaN, w = grown(L, d + oh) * t; chk('F1 ' + name + ' o=' + d + ': one row, area by the formula', e.ok && n() === n0 + 1 && close(v, w), 'reason=' + e.reason + ' volume=' + v + ' formula=' + w.toFixed(6));
  }
  const again = await DP.commitTyped(f, 'o=-0.4', {}), v1 = await vol(f); await O.undo(); await O.undo(); await O.undo(); await O.undo(); await O.undo(); await O.undo(); const v0 = await vol(f);
  chk('F2 typed twice is unchanged; undo gives the drawn floor back', again.reason === 'value-unchanged' && close(v0, Math.abs(area(L)) * 0.2) && !close(v1, v0), 'again=' + again.reason + ' offset=' + v1 + ' undone=' + v0);
  const us = await slab(SHAPES.U.map(p => [p[0] + 60, p[1]]), 'floor'), col = await DP.commitTyped(us, 'o=2.5', {}), col2 = await DP.commitTyped(us, 'o=-2.1', {});
  chk('F3 an offset that closes the notch or eats a leg is refused', col.reason === 'outline-collapses' && col2.reason === 'outline-collapses', 'out=' + col.reason + ' in=' + col2.reason);
  await put('GEOM_CUT', { parent: f, void: { c1: [1, 1, -1], c2: [2, 2, 1] } }); const vh = await vol(f), h1 = await DP.commitTyped(f, 'o=-0.5', {}), v3 = await vol(f), h2 = await DP.commitTyped(f, 'o=-1.2', {});
  chk('F4 a hole stays; one that would leave the slab is refused', close(vh, (Math.abs(area(L)) - 1) * 0.2) && h1.ok && close(v3, (grown(L, -0.5) - 1) * 0.2) && h2.reason === 'opening-outside', 'with hole=' + vh + ' o=-0.5: ' + (h1.reason || v3) + ' o=-1.2: ' + h2.reason);
  await O.undo(); const h0 = await DP.commitTyped(f, 'o=1', {}), vf = await P.reopen(), v4 = await vol(f); chk('F5 save and reopen keep it', h0.ok && vf.ok && close(v4, (grown(L, 1) - 1) * 0.2), 'volume=' + v4 + ' chain ok=' + vf.ok);
  const off = await DP.commitTyped(c, 'offset=2.8', {}), b = P.box(c); chk('F6 offset= on a ceiling is still its height', off.ok && close(b[4], 2.8), 'reason=' + off.reason + ' underside=' + (b && b[4]));
}
if (PART) (PART === 'offset' ? offset() : skeleton()).then(done).catch(e => { console.error('WITNESS ERROR ' + (e && e.stack || e)); fail++; done(); });
else Promise.all(['skeleton', 'offset'].map(p => new Promise(r => cp.execFile(process.execPath, [__filename], { env: Object.assign({}, process.env, { PART: p }), maxBuffer: 1 << 26 }, (e, o, x) => { const l = o.split('\n').filter(y => y.startsWith(T) || /WITNESS ERROR/.test(y)); console.log(l.join('\n')); if (/WITNESS ERROR/.test(x)) console.log(x.slice(0, 1500)); const m = / pass=(\d+) fail=(\d+) inconclusive=(\d+)/.exec(l[l.length - 1] || ''); if (m) { pass += +m[1]; fail += +m[2]; inc += +m[3]; } else fail++; r(); })))).then(done);
