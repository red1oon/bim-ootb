// W-L64 (prompts/DXF2BIM_MODELLER_LANE.md §L64): wall bodies that overlap at a corner or a T are joined, the wall that ends butting against the other's face.
// Proves / disproves the §L62 finding "the OG N and E lines both reach the NE post" and its class (DE-1: 37 overlapping pairs, 3.54 m³ counted twice):
//   J1 no L / T overlap is left unjoined unless the pass lists why (every remaining overlap has a §DXF-WALL-JOIN kept line naming its pair)
//   J2 the wall volume falls by exactly the logged removed volume; no wall body lost; door / window / cut counts unchanged; every cut's void still meets its host
//   J3 a trimmed body keeps its far end, band and z; its near end sits on a face of the wall it joins
//   J-F DXF_WALL_JOIN=0 (today's bodies): the overlaps are back (the defect reproduced)
// usage: node modeller/tests/witness_dxf_wall_join.js   (reads the public samples/german_house_scan; absent -> §SKIP, exit 2, INCONCLUSIVE)
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), SMP = path.join(R, '..', 'samples', 'german_house_scan');
const I = require(path.join(R, 'dxf2bim_import.js')), P = require(path.join(R, 'dxf2prep.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const files = fs.existsSync(SMP) ? fs.readdirSync(SMP).filter(f => f.endsWith('.dxf')).sort() : [];
if (files.length !== 7) { console.log('§SKIP W-L64 the public DE-1 sample is absent (INCONCLUSIVE: nothing judged): ' + SMP); process.exit(2); }
const T = files.map(n => ({ name: n, text: fs.readFileSync(path.join(SMP, n), 'utf8') }));
const run = (env) => { const old = process.env.DXF_WALL_JOIN; if (env) process.env.DXF_WALL_JOIN = env; else delete process.env.DXF_WALL_JOIN;
  const lg = console.log, log = []; console.log = s => log.push(String(s));
  try { const r = I.convert(I.readSheets(T, { prep: P, prepChoices: {} }), {}); return { ops: I.toOps(r, {}), log }; }
  finally { console.log = lg; if (old === undefined) delete process.env.DXF_WALL_JOIN; else process.env.DXF_WALL_JOIN = old; } };
const W = { IfcWall: 1, IfcCurtainWall: 1 };
const box = o => { const p = o.params, b = p.bbox, c = p.placement, h = (b[5] - b[4]) / 2; return [c.x + b[0], c.y + b[2], c.z + h + b[4], c.x + b[1], c.y + b[3], c.z + h + b[5]]; };
const walls = ops => ops.inserts.map((o, i) => ({ i, o, b: box(o), st: o.params.storey, h: String(o.params.provenance.dxf_handle) })).filter(w => W[w.o.params.ifc_class] && !w.o.params.anchorOnly);
const vol = b => (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]);
const overlaps = ws => { const out = []; for (let a = 0; a < ws.length; a++) for (let c = a + 1; c < ws.length; c++) { const A = ws[a].b, C = ws[c].b; if (ws[a].st !== ws[c].st) continue;
  const ox = Math.min(A[3], C[3]) - Math.max(A[0], C[0]), oy = Math.min(A[4], C[4]) - Math.max(A[1], C[1]), oz = Math.min(A[5], C[5]) - Math.max(A[2], C[2]);
  if (ox > 1e-3 && oy > 1e-3 && oz > 1e-3 && ox * oy > 1e-4) out.push({ a: ws[a], c: ws[c], tag: '#' + ws[a].h + '/#' + ws[c].h }); } return out; };
const count = (ops, cls) => ops.inserts.filter(o => o.params.ifc_class === cls).length;

const J = run(null), F = run('0'), wJ = walls(J.ops), wF = walls(F.ops), oJ = overlaps(wJ), oF = overlaps(wF);
const kept = J.log.filter(l => /^§DXF-WALL-JOIN kept /.test(l)), sums = J.log.filter(l => /^§DXF-WALL-JOIN storey=/.test(l));
sums.concat(kept).forEach(l => console.log('  ' + l));
const removed = sums.reduce((t, l) => t + Number((/vol_removed_m3=([\d.]+)/.exec(l) || [0, 0])[1]), 0), trimmed = sums.reduce((t, l) => t + Number((/trimmed=(\d+)/.exec(l) || [0, 0])[1]), 0);
const unlisted = oJ.filter(p => !kept.some(l => l.includes(p.tag) || l.includes('#' + p.c.h + '/#' + p.a.h)));
ok('J1 after the join no overlap is left unlisted: ' + oJ.length + ' remain, each named by a §DXF-WALL-JOIN kept line (was ' + oF.length + ', trimmed ' + trimmed + ')', trimmed > 0 && unlisted.length === 0,
  'unlisted=' + JSON.stringify(unlisted.map(p => p.a.st + ' ' + p.tag)));
const vJ = wJ.reduce((t, w) => t + vol(w.b), 0), vF = wF.reduce((t, w) => t + vol(w.b), 0);
const cutsIn = ops => ops.cuts.every(c => { const P = ops.inserts[c.params.parent]; if (!P) return false; const b = box(P), V = c.params.void; return [0, 1, 2].every(k => Math.min(V.c1[k], V.c2[k]) < b[k + 3] && Math.max(V.c1[k], V.c2[k]) > b[k]); });
ok('J2 the wall volume falls by the logged removed volume; wall bodies, doors, windows and cuts unchanged; every cut meets its host',
  Math.abs((vF - vJ) - removed) <= 1e-6 && wJ.length === wF.length && count(J.ops, 'IfcDoor') === count(F.ops, 'IfcDoor') && count(J.ops, 'IfcWindow') === count(F.ops, 'IfcWindow') && J.ops.cuts.length === F.ops.cuts.length && cutsIn(J.ops),
  'walls ' + wF.length + ' -> ' + wJ.length + ' vol ' + vF.toFixed(4) + ' -> ' + vJ.toFixed(4) + ' (removed ' + (vF - vJ).toFixed(6) + ', logged ' + removed.toFixed(6) + ') doors ' + count(J.ops, 'IfcDoor') + ' windows ' + count(J.ops, 'IfcWindow') + ' cuts ' + J.ops.cuts.length + ' in host=' + cutsIn(J.ops));
const byG = Object.fromEntries(wF.map(w => [w.o.outputGuid, w])), bad = [];
wJ.filter(w => w.o.params.provenance.joined).forEach(w => { const B0 = byG[w.o.outputGuid] && byG[w.o.outputGuid].b, B1 = w.b; if (!B0) { bad.push(w.h + ' no before'); return; }
  const k = (B0[3] - B0[0]) >= (B0[4] - B0[1]) ? 0 : 1, o = 1 - k, same = (p, q) => Math.abs(p - q) <= 1e-6;
  const lo = same(B0[k], B1[k]), hi = same(B0[k + 3], B1[k + 3]), moved = lo ? B1[k + 3] : B1[k];
  const faces = w.o.params.provenance.joined.map(j => wJ.filter(x => x.st === w.st && x.h === j.at)).reduce((a, b) => a.concat(b), []).map(x => [x.b[k], x.b[k + 3]]).reduce((a, b) => a.concat(b), []);
  if (!(same(B0[o], B1[o]) && same(B0[o + 3], B1[o + 3]) && same(B0[2], B1[2]) && same(B0[5], B1[5]) && (lo || hi) && faces.some(f => same(f, moved)) || (!lo && !hi && faces.some(f => same(f, B1[k])) && faces.some(f => same(f, B1[k + 3]))))) bad.push(w.st + ' #' + w.h + ' ' + JSON.stringify(B0.map(v => +v.toFixed(4))) + ' -> ' + JSON.stringify(B1.map(v => +v.toFixed(4)))); });
ok('J3 every trimmed body keeps its far end, band and z; its moved end sits on a face of the wall it joins', bad.length === 0 && wJ.some(w => w.o.params.provenance.joined), 'trimmed bodies=' + wJ.filter(w => w.o.params.provenance.joined).length + ' bad=' + JSON.stringify(bad.slice(0, 4)));
const ne = oF.filter(p => p.a.st === 'Level 2' && Math.min(p.a.b[3], p.c.b[3]) >= 12.48 && Math.min(p.a.b[4], p.c.b[4]) >= -0.01);
ok('J-F DXF_WALL_JOIN=0: the overlaps are back (' + oF.length + ' pairs), the OG NE corner among them', oF.length > oJ.length && ne.length === 1, 'pairs ' + oF.length + ' vs ' + oJ.length + ' NE=' + ne.map(p => p.tag).join(','));
console.log((fails ? '§W-L64 FAIL ' + fails : '§W-L64 PASS') + ' judged=' + judged);
process.exit(fails ? 1 : 0);
