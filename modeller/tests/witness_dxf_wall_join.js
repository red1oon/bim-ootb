#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L63 (prompts/DXF2BIM_MODELLER_LANE.md §L63). Read the log after every run; exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: wall pieces that meet at an L-corner or a T-junction overlapped (40 pairs, 3.54 m³ on DE-1), so the bill priced
// and the load summary weighed the shared volume twice. After §L63 an L / T overlap is cut back to the other wall's face, removing exactly the overlap.
// Input: the PUBLIC sanitised DE-1 sheets (samples/german_house_scan); the shed scope guard (J6) runs only when SHED_MARKED_DIR is set.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const R = path.join(__dirname, '..'), SMP = path.join(R, '..', 'samples', 'german_house_scan');
const I = require(path.join(R, 'dxf2bim_import.js')), P = require(path.join(R, 'dxf2prep.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const files = fs.existsSync(SMP) ? fs.readdirSync(SMP).filter(f => f.endsWith('.dxf')).sort() : [];
if (files.length !== 7) { console.log('§SKIP W-L63 the public DE-1 sample is absent (INCONCLUSIVE: nothing judged): ' + SMP); process.exit(2); }
const T0 = files.map(n => ({ name: n, text: fs.readFileSync(path.join(SMP, n), 'utf8') }));
const withEnv = (env, f) => { const old = {}; Object.keys(env).forEach(k => { old[k] = process.env[k]; process.env[k] = env[k]; }); try { return f(); } finally { Object.keys(env).forEach(k => { if (old[k] === undefined) delete process.env[k]; else process.env[k] = old[k]; }); } };
let joinLog = [];
const run = env => withEnv(env, () => { const lg = console.log; joinLog = []; console.log = (...a) => { const s = a.join(' '); if (s.startsWith('§DXF-WALL-JOIN')) joinLog.push(s); };
  try { const r = I.convert(I.readSheets(T0, { prep: P, prepChoices: {} }), {}); r._ops = I.toOps(r, {}); r._join = joinLog.slice(); return r; } finally { console.log = lg; } });

// the witness's own measure (not the importer's): axis-aligned wall boxes, pairwise overlaps, L / T full-band full-height classification
const TOL = 0.005;
const boxes = r => r.els.filter(e => e.class === 'IfcWall').map(e => { const xs = e.vertices.map(v => v[0]), ys = e.vertices.map(v => v[1]), zs = e.vertices.map(v => v[2]);
  const b = { guid: e.guid, st: e.storey, h: e.handle + '.' + e.piece, aa: e.vertices.length === 8, vol: e.volume, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), z0: Math.min(...zs), z1: Math.max(...zs) };
  const dx = b.x1 - b.x0, dy = b.y1 - b.y0; b.ax = dx > dy + TOL ? 'x' : dy > dx + TOL ? 'y' : 'sq'; return b; });
const pairs = W => { const out = []; for (let a = 0; a < W.length; a++) for (let b = a + 1; b < W.length; b++) { const A = W[a], B = W[b]; if (A.st !== B.st) continue;
  const o = { x0: Math.max(A.x0, B.x0), x1: Math.min(A.x1, B.x1), y0: Math.max(A.y0, B.y0), y1: Math.min(A.y1, B.y1), z0: Math.max(A.z0, B.z0), z1: Math.min(A.z1, B.z1) };
  if (!(o.x1 - o.x0 > 1e-4 && o.y1 - o.y0 > 1e-4 && o.z1 - o.z0 > 1e-4)) continue;
  // a FREE end only: an end where the next piece of the same line (same axis, band, z, touching) carries on is not an end
  const cont = (Q, side) => { const k = Q.ax, c = k === 'x' ? 'y' : 'x', at = Q[k + side]; return W.some(R2 => R2 !== Q && R2.ax === k && R2.st === Q.st && Math.abs(R2[c + '0'] - Q[c + '0']) < TOL && Math.abs(R2[c + '1'] - Q[c + '1']) < TOL &&
    Math.min(R2.z1, Q.z1) - Math.max(R2.z0, Q.z0) > 1e-4 && (side === '1' ? R2[k + '0'] <= at + TOL && R2[k + '1'] > at + TOL : R2[k + '1'] >= at - TOL && R2[k + '0'] < at - TOL)); };
  const ends = Q => Q.ax === 'sq' ? false : ((Math.abs(o[Q.ax + '0'] - Q[Q.ax + '0']) < TOL && !cont(Q, '0')) || (Math.abs(o[Q.ax + '1'] - Q[Q.ax + '1']) < TOL && !cont(Q, '1')));
  const whole = Q => (Q.ax === 'x' ? (o.y0 - Q.y0 < TOL && Q.y1 - o.y1 < TOL) : (o.x0 - Q.x0 < TOL && Q.x1 - o.x1 < TOL)) && o.z0 - Q.z0 < TOL && Q.z1 - o.z1 < TOL;
  let kind = 'other', cut = null;
  if (A.ax !== 'sq' && B.ax !== 'sq' && A.ax !== B.ax) { const ea = ends(A), eb = ends(B);
    if (ea && eb) { kind = 'L'; cut = A.ax === 'y' ? A : B; } else if (ea || eb) { kind = 'T'; cut = ea ? A : B; } }
  const eligible = !!cut && whole(cut);
  out.push({ A, B, kind, eligible, vol: (o.x1 - o.x0) * (o.y1 - o.y0) * (o.z1 - o.z0) }); } return out; };
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

const OFF = run({ DXF_WALL_JOIN: '0' }), ON = run({});
const W0 = boxes(OFF), W1 = boxes(ON), P0 = pairs(W0), P1 = pairs(W1);
const elig0 = P0.filter(p => p.eligible), lt0 = P0.filter(p => p.kind !== 'other');
console.log('§W-L63 before pairs=' + P0.length + ' overlap_m3=' + sum(P0, p => p.vol).toFixed(4) + ' L=' + P0.filter(p => p.kind === 'L').length + ' T=' + P0.filter(p => p.kind === 'T').length + ' eligible=' + elig0.length + ' eligible_m3=' + sum(elig0, p => p.vol).toFixed(4));
console.log('§W-L63 after  pairs=' + P1.length + ' overlap_m3=' + sum(P1, p => p.vol).toFixed(4) + ' eligible=' + P1.filter(p => p.eligible).length);
ON._join.forEach(s => console.log('  ' + s));
if (!P0.length) { console.log('§INCONCLUSIVE W-L63 the sample has no wall overlap to judge (VACUOUS)'); process.exit(1); }

// J5 first: the falsifier is the old state (40 overlapping pieces, 3.5371 m³, measured on main a035e99f8)
ok('J5 falsifier DXF_WALL_JOIN=0 keeps the old pieces: 40 overlapping pairs, 3.5371 m³', P0.length === 40 && Math.abs(sum(P0, p => p.vol) - 3.5371) < 5e-5, 'pairs=' + P0.length + ' m3=' + sum(P0, p => p.vol).toFixed(4));
// J1 every eligible L / T overlap is gone; what remains is only what the rule leaves alone
ok('J1 no eligible L / T overlap remains, and the pass cut something', P1.filter(p => p.eligible).length === 0 && P1.length < P0.length && !!ON._join.length,
  'eligible before ' + elig0.length + ' after ' + P1.filter(p => p.eligible).length + '; pairs ' + P0.length + ' -> ' + P1.length + '; residual kinds ' + JSON.stringify(P1.reduce((m, p) => (m[p.kind + (p.eligible ? '' : '/kept')] = (m[p.kind + (p.eligible ? '' : '/kept')] || 0) + 1, m), {})));
// J2 match-back: what is removed was already covered by another piece. EXACT union volume of the axis-aligned boxes (coordinate compression per storey) is unchanged
const union = W => { let v = 0; [...new Set(W.map(b => b.st))].forEach(st => { const S = W.filter(b => b.st === st && b.aa), u = k => [...new Set(S.flatMap(b => [b[k + '0'], b[k + '1']]))].sort((p, q) => p - q);
  const X = u('x'), Y = u('y'), Z = u('z'); for (let i = 0; i + 1 < X.length; i++) { const xm = (X[i] + X[i + 1]) / 2, Sx = S.filter(b => b.x0 < xm && xm < b.x1); if (!Sx.length) continue;
    for (let j = 0; j + 1 < Y.length; j++) { const ym = (Y[j] + Y[j + 1]) / 2, Sy = Sx.filter(b => b.y0 < ym && ym < b.y1); if (!Sy.length) continue;
      for (let k = 0; k + 1 < Z.length; k++) { const zm = (Z[k] + Z[k + 1]) / 2; if (Sy.some(b => b.z0 < zm && zm < b.z1)) v += (X[i + 1] - X[i]) * (Y[j + 1] - Y[j]) * (Z[k + 1] - Z[k]); } } } }); return v; };
const vol0 = sum(W0, b => b.vol), vol1 = sum(W1, b => b.vol), u0 = union(W0), u1 = union(W1), ov0 = sum(P0, p => p.vol), ov1 = sum(P1, p => p.vol);
ok('J2 match-back: Σ piece volume dropped, the exact union volume did not (only doubly counted volume was removed); the eligible overlap volume is what left',
  vol1 < vol0 && Math.abs(u0 - u1) < 1e-6,
  'Σvol ' + vol0.toFixed(4) + ' -> ' + vol1.toFixed(4) + ' (−' + (vol0 - vol1).toFixed(4) + '); union ' + u0.toFixed(6) + ' / ' + u1.toFixed(6) + '; pairwise overlap ' + ov0.toFixed(4) + ' -> ' + ov1.toFixed(4) + '; eligible L+T before ' + sum(elig0, p => p.vol).toFixed(4) + '; non-box walls (not judged, both runs) ' + W0.filter(b => !b.aa).length + '/' + W1.filter(b => !b.aa).length);
// J3 every eligible L-corner: after the pass its overlap square has ONE owner of the pair, the x piece (before: both)
const own = (W, p) => { const m = (k) => ((Math.max(p.A[k + '0'], p.B[k + '0']) + Math.min(p.A[k + '1'], p.B[k + '1'])) / 2), x = m('x'), y = m('y'), z = m('z');
  const by = new Map(W.map(b => [b.guid, b])); return [p.A, p.B].map(q => by.get(q.guid)).filter(b => b.x0 < x && x < b.x1 && b.y0 < y && y < b.y1 && b.z0 < z && z < b.z1).map(b => b.ax).join('+'); };
const Ls = elig0.filter(p => p.kind === 'L'), C0 = Ls.map(p => own(W0, p)), C1 = Ls.map(p => own(W1, p));
ok('J3 every eligible L-corner has one owner after the pass, the x piece (the §L62 tie-break)', Ls.length > 0 && C0.every(c => c === 'x+y' || c === 'y+x') && C1.every(c => c === 'x'),
  Ls.length + ' corners; before ' + JSON.stringify(C0) + ' | after ' + JSON.stringify(C1));
// J4 nothing lost: same guids; the model's insert / cut / fill counts unchanged
const g0 = W0.map(b => b.guid).sort().join(), g1 = W1.map(b => b.guid).sort().join(), cnt = r => { const o = r._ops; return [o.inserts.length, (o.cuts || []).length, (o.fills || []).length].join('/'); };
ok('J4 the same wall pieces (guid set equal), the same model counts (inserts / cuts / fills)', g0 === g1 && cnt(OFF) === cnt(ON), 'pieces ' + W0.length + ' / ' + W1.length + ' counts ' + cnt(OFF) + ' -> ' + cnt(ON));

// J6 scope guard on the shed (the marked set): the structure chain is not touched by §L63; its 2 corners stay, listed as the follow-up
const SD = process.env.SHED_MARKED_DIR;
if (!SD || !fs.existsSync(SD)) console.log('§INCONCLUSIVE J6 SHED_MARKED_DIR not set or missing: the shed part is not judged');
else {
  const sheets = fs.readdirSync(SD).filter(f => f.endsWith('.dxf')).sort().map(f => path.join(SD, f));
  const cli = env => { const out = fs.mkdtempSync(path.join(os.tmpdir(), 'wl63-')); cp.execFileSync(process.execPath, [path.join(R, 'dxf2bim_cli.js'), '--sheets', ...sheets, '--pack', 'pwd2024_bd', '--complete', '--out', out], { env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
    const ops = JSON.parse(fs.readFileSync(path.join(out, 'ops.json'), 'utf8')), bill = JSON.parse(fs.readFileSync(path.join(out, 'bill.json'), 'utf8')); fs.rmSync(out, { recursive: true, force: true }); return { ops, bill }; };
  const ovl = ops => { const W = ops.inserts.filter(o => o.op_type === 'GEOM_INSERT' && o.params.ifc_class === 'IfcWall').map(o => { const p = o.params, b = p.bbox, c = p.placement; return { st: p.storey, x0: c.x + b[0], x1: c.x + b[1], y0: c.y + b[2], y1: c.y + b[3], z0: c.z, z1: c.z + b[5] - b[4] }; });
    let n = 0, v = 0; for (let a = 0; a < W.length; a++) for (let b = a + 1; b < W.length; b++) { const A = W[a], B = W[b]; if (A.st !== B.st) continue; const dx = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), dy = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0), dz = Math.min(A.z1, B.z1) - Math.max(A.z0, B.z0); if (dx > 1e-4 && dy > 1e-4 && dz > 1e-4) { n++; v += dx * dy * dz; } } return { n, v }; };
  const wallV = bill => sum((bill.lines || bill.items || []).filter(l => l.class === 'IfcWall'), l => (l.measures && l.measures.V) || 0);
  const S0 = cli({ DXF_WALL_JOIN: '0' }), S1 = cli({}), o0 = ovl(S0.ops), o1 = ovl(S1.ops), v0 = wallV(S0.bill), v1 = wallV(S1.bill);
  ok('J6 scope guard: the shed (built by the structure chain, dxf2structure.js, not by §L63\'s plan chain) is unchanged; its 2 brick corners are the stated §L63 follow-up',
    o0.n === 2 && o1.n === 2 && Math.abs(o0.v - o1.v) < 1e-9 && JSON.stringify(S0.bill.lines) === JSON.stringify(S1.bill.lines) && JSON.stringify(S0.ops.inserts) === JSON.stringify(S1.ops.inserts),
    'overlaps ' + o0.n + ' (' + o0.v.toFixed(4) + ' m³) -> ' + o1.n + ' (' + o1.v.toFixed(4) + '); bill wall V ' + v0.toFixed(6) + ' -> ' + v1.toFixed(6) + '; bill lines + inserts identical=' + (JSON.stringify(S0.bill.lines) === JSON.stringify(S1.bill.lines) && JSON.stringify(S0.ops.inserts) === JSON.stringify(S1.ops.inserts)));
}
console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS'));
process.exit(fails ? 1 : 0);
