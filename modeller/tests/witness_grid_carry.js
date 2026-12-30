#!/usr/bin/env node
// PROVES: modeller/grid_carry.js what each element does when a line moves
/**
 * # ⚠ DO NOT REMOVE — W-GRID-CARRY (prompts/SPEC_MOVE_GRID.md §3). Read the log after every run.
 * ISSUE: an element followed ONE line only, so a beam between two lines stayed behind when the other was pulled; a narrower bay pushed it through its neighbour instead of shortening it.
 * Node, pure: a drawn-up frame whose answer is known, then Hospital's own elements (judged on page boxes; it is a fan of wings at -20 to +10 degrees, found 2026-12-26: SPEC §12) on its columns' own lines (the walker's), every line, wider and narrower. The rule is judged by a second reading:
 * which ends lie on the moved line, and which touching pairs part. (The RED control on the old engine went with that engine, §14.3.)
 */
'use strict';
const fs = require('fs'), path = require('path'), GC = require('../grid_carry.js'), T = '§CARRY-W ';
let pass = 0, fail = 0, inc = 0; const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); return !!c; }, J = JSON.stringify;
const apply = (b, cs) => { const n = b.slice(); cs.forEach(c => { const k = c.axis === 'x' ? 0 : 2; if (c.action === 'TRANSLATE') { n[k] += c.delta; n[k + 1] += c.delta; } else { const m = n[k], w = n[k + 1] - m; n[k] = m + c.translateDelta; n[k + 1] = n[k] + w * c.newScale; } }); return n; };
const touch = (p, q) => [0, 2, 4].every(i => p[i] <= q[i + 1] + 0.02 && q[i] <= p[i + 1] + 0.02);
// judge(E, cmds, line, d) → {parted, wrongEnd, thinner}: pairs that touched and no longer do; ends that moved by something other than 0 or d; sections changed
function judge(E, cmds, L, d) {
  const by = {}; cmds.forEach(c => (by[c.guid] = by[c.guid] || []).push(c)); const N = new Map(E.map(e => [e.guid, by[e.guid] ? apply(e.box, by[e.guid]) : e.box])), k = L.axis === 'x' ? 0 : 2, o = 2 - k, r = { pairs: 0, parted: [], wrongEnd: [], thinner: [], changed: 0 };
  E.forEach(e => { const n = N.get(e.guid); if (n === e.box) return; r.changed++; const a = n[k] - e.box[k], b = n[k + 1] - e.box[k + 1], ok = v => Math.abs(v) < 1e-6 || Math.abs(v - d) < 1e-6; if (!ok(a) || !ok(b)) r.wrongEnd.push(e.guid); if (Math.abs(n[o] - e.box[o]) + Math.abs(n[o + 1] - e.box[o + 1]) + Math.abs(n[4] - e.box[4]) + Math.abs(n[5] - e.box[5]) > 1e-9) r.thinner.push(e.guid); });
  E.forEach(e => { if (N.get(e.guid) === e.box) return; E.forEach(f => { if (e === f || (N.get(f.guid) !== f.box && f.guid < e.guid) || !touch(e.box, f.box)) return; r.pairs++; if (!touch(N.get(e.guid), N.get(f.guid))) r.parted.push([e.cls, f.cls]); }); }); return r; }
const B = (guid, cls, x0, x1, y0, y1, z0, z1) => ({ guid, cls, box: [x0, x1, y0, y1, z0, z1] });
// three columns in a row at 0, 6, 12, beams between their faces, a slab over all, a wall beside, one more frame far away on the same x but in another wing
const F = [B('c0', 'IfcColumn', -.2, .2, -.2, .2, 0, 3), B('c1', 'IfcColumn', 5.8, 6.2, -.2, .2, 0, 3), B('c2', 'IfcColumn', 11.8, 12.2, -.2, .2, 0, 3), B('b01', 'IfcBeam', .2, 5.8, -.1, .1, 2.5, 3), B('b12', 'IfcBeam', 6.2, 11.8, -.1, .1, 2.5, 3), B('slab', 'IfcSlab', -.5, 12.5, -.5, .5, 3, 3.2),
  B('across', 'IfcBeam', 5.9, 6.1, .2, 6, 2.5, 3), B('mid', 'IfcWall', 2, 4, -.1, .1, 0, 2), B('wing', 'IfcColumn', 5.8, 6.2, 39.8, 40.2, 0, 3)];
const FL = [0, 6, 12].map((p, i) => ({ id: 'x' + i, axis: 'x', pos: p, lo: -1, hi: 7 })), one = (id, d) => { const p = GC.plan(F, FL, id, d), m = {}; p.commands.forEach(c => { m[c.guid] = c.action[0] + (c.edge ? ' ' + c.edge : ''); }); return { p, m }; };
let r = one('x1', 0.5); chk('C1 the middle line: its column and the beam along it move, BOTH beams change length, one longer, one shorter', J(r.m) === J({ c1: 'T', b01: 'S far', b12: 'S near', across: 'T' }), J(r.m));
let j = judge(F, r.p.commands, FL[1], 0.5); chk('C2 nothing parts, no section changes, each end moved by all or nothing', !j.parted.length && !j.wrongEnd.length && !j.thinner.length && j.changed === 4, J(j));
r = one('x0', 0.5); chk('C3 the outer line, inward: the beam gets SHORTER, the slab with it, the wall in mid bay stays', r.m.b01 === 'S near' && r.m.slab === 'S near' && r.m.c0 === 'T' && !r.m.mid && !judge(F, r.p.commands, FL[0], 0.5).parted.length, J(r.m));
chk('C4 another wing on the same line does not move', !one('x1', 0.5).m.wing, 'reach of the line y -1 to 7, the wing at y 40'); chk('C5 a pull that leaves nothing of a beam is refused by name', J(one('x1', 5.6).p.refused.map(q => [q.guid, q.reason])) === J([['b12', 'nothing-left']]), J(one('x1', 5.6).p.refused));
chk('C6 what is turned moves by its centre and never stretches', J(GC.plan([Object.assign(B('t', 'IfcBeam', 5.8, 9, 0, 3, 0, 1), { turned: true })], FL, 'x1', 0.5).commands) === '[]', 'an oblique beam whose centre is off the line stays');
{ // a lattice of 0.3 m bars: one passes through the middle line and ends elsewhere, one ends on it
  const bar = (n, x0, y) => Array.from({ length: n }, (_, i) => B('p' + y + '_' + i, 'IfcBeam', x0 + .3 * i, x0 + .3 * i + .3, y, y + .05, 1, 1.05)), Q = bar(14, 4, 1).concat(bar(10, 3, 2)); GC.runs(Q);
  const p = GC.plan(Q, FL, 'x1', 0.5), q = judge(Q, p.commands.filter(c => /^p1_/.test(c.guid)), FL[1], 0.5), w = {}; p.commands.forEach(c => { const e = Q.find(x => x.guid === c.guid); w[c.guid] = apply(e.box, [c]); }); const G = Q.filter(e => /^p2_/.test(e.guid)).map(e => w[e.guid]);
  chk('C7 a run of short bars answers as one: through the line it stays, ending on it it stretches as a whole, bar to bar still joined', q.changed === 0 && G.every(Boolean) && G.every((b, i) => !i || Math.abs(b[0] - G[i - 1][1]) < 1e-9) && Math.abs(G[0][0] - 3) < 1e-9 && Math.abs(G[9][1] - 6.5) < 1e-9, 'through: changed=' + q.changed + ' ending: ' + (G[0] && G[0][0]) + ' to ' + (G[9] && G[9][1])); }
// The RED control that ran the old engine (grid_kinematics.js) on this frame and showed it part what touched went with that engine (SPEC_MOVE_GRID.md §14.3, 2026-12-27): its last result, "parted" > 0, is in §3.
(async () => {
  const P = await require('./node_page.js').page({}), w = window, geo = await P.geoFile('Hospital'); if (!geo) { inc++; console.log(T + 'INCONCLUSIVE Hospital | no geometry file'); return; }
  const db = new w.SQL.Database(fs.readFileSync(path.join(P.MOD, 'Hospital_ARC.db'))), g = new w.SQL.Database(fs.readFileSync(geo)), cls = Object.fromEntries(db.exec('SELECT guid, ifc_class FROM elements_meta')[0].values), allow = /^Ifc(Wall|Slab|Footing|Column|Beam|Railing|StairFlight|Roof|Member|Plate)/;
  const E = w.CrossEdges.readBoxes(db, g).filter(b => b.real && allow.test(cls[b.guid])).map(b => ({ guid: b.guid, cls: cls[b.guid], box: Array.from(b.aabb) })), S = E.filter(e => /Column|Beam/.test(e.cls));
  // its lines: where three or more columns stand in a row (a second reading of the columns, 0.5 m apart), on each axis
  const L = []; ['x', 'y'].forEach((ax, k) => { const v = E.filter(e => e.cls === 'IfcColumn').map(e => (e.box[2 * k] + e.box[2 * k + 1]) / 2).sort((a, b) => a - b); let c = [v[0]]; const put = () => { if (c.length > 2) L.push({ id: ax + L.length, axis: ax, pos: c[c.length >> 1] }); }; v.slice(1).forEach(q => { if (q - c[c.length - 1] > 0.5) { put(); c = [q]; } else c.push(q); }); put(); });
  GC.runs(E); let n = 0, parted = {}, pairs = 0, bad = 0, thin = 0, still = 0, ms = []; L.forEach(l => [0.4, -0.4].forEach(d => { const t = performance.now(), p = GC.plan(E, L, l.id, d); ms.push(performance.now() - t); const q = judge(S, p.commands.filter(c => /Column|Beam/.test(cls[c.guid])), l, d); n++; if (!p.commands.length) still++; pairs += q.pairs; bad += q.wrongEnd.length; thin += q.thinner.length; q.parted.forEach(x => { const k = x.map(y => y.slice(3)).join('-'); parted[k] = (parted[k] || 0) + 1; }); }));
  const np = Object.values(parted).reduce((a, b) => a + b, 0); ms.sort((a, b) => a - b);
  chk('G1 Hospital, every line of its columns, wider and narrower: ends move by all or nothing, no section changes', L.length > 10 && !bad && !thin && still === 0, 'lines=' + L.length + ' pulls=' + n + ' elements=' + E.length + ' ends wrong=' + bad + ' sections changed=' + thin + ' lines that moved nothing=' + still + ' median ' + ms[ms.length >> 1].toFixed(1) + ' ms');
  chk('G2 its columns and beams stay joined', pairs > 100 && np / pairs < 0.05, 'touching pairs=' + pairs + ' parted=' + np + ' ' + J(parted));
})().catch(e => { fail++; console.log(T + 'FAIL ERROR | ' + String(e.stack).slice(0, 500)); }).then(() => { const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' verdict=' + v); process.exit(fail ? 1 : inc ? 2 : 0); });
