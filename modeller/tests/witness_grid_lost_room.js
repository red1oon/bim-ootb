#!/usr/bin/env node
// PROVES: modeller/edit_rooms.js a room an edit closes is named
/**
 * # ⚠ DO NOT REMOVE — W-GRID-LOST-ROOM (prompts/SPEC_MOVE_GRID.md §9). Read the log after every run.
 * ISSUE: a bay squeezed until a room closes: the edit stood and nothing said that a room was gone.
 * Node: the real Duplex, the real plan of a grid move, the real room walker. The page: witness_grid_own_page.js P9.
 */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), GC = require('../grid_carry.js'), ER = require('../edit_rooms.js'), T = '§GRID-LOST-ROOM ', J = JSON.stringify; let pass = 0, fail = 0;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); }, quiet = f => { const l = console.log; console.log = () => { }; try { return f(); } finally { console.log = l; } };
const mv = (b, cs) => { b = b.slice(); cs.forEach(c => { const k = c.axis === 'x' ? 0 : 2; if (c.action === 'TRANSLATE') { b[k] += c.delta; b[k + 1] += c.delta; } else { const m = b[k], l = b[k + 1] - m; b[k] = m + c.translateDelta; b[k + 1] = b[k] + l * c.newScale; } }); return b; };
(async () => {
  const NP = require('./node_page.js'), P = await NP.page({}), w = window, RW = require('../../viewer/lib/room_walker.js'), geo = await P.geoFile('Duplex'); if (!geo) { console.log(T + 'no geometry file verdict=INCONCLUSIVE'); process.exit(2); }
  const db = new w.SQL.Database(fs.readFileSync(path.join(P.MOD, 'Duplex_ARC.db'))), g = new w.SQL.Database(fs.readFileSync(geo)); NP.applyPatch(db, fs.readFileSync(path.join(P.MOD, 'patches', 'Duplex_ARC.db.sql'), 'utf8'));
  const cls = Object.fromEntries(db.exec('SELECT guid, ifc_class FROM elements_meta')[0].values), guidOf = {}, fidOf = {}, box = {}, E = []; w.CrossEdges.readBoxes(db, g).filter(b => b.real).forEach((b, i) => { guidOf[i + 1] = b.guid; fidOf[b.guid] = i + 1; box[i + 1] = Array.from(b.aabb); E.push({ guid: i + 1, cls: cls[b.guid], box: box[i + 1] }); });
  const bytes = db.export(), sha = b => crypto.createHash('sha256').update(b).digest('hex'), h0 = sha(bytes), ask = (after, more) => quiet(() => ER.compare(Object.assign({ SQL: w.SQL, bytes, before: box, after, guidOf, drawn: {}, walker: RW }, more)));
  const S = E.filter(e => /^Ifc(Wall|Slab|Footing|Column|Beam|Railing|StairFlight|Roof|Member|Plate)/.test(e.cls)), fills = w.CrossEdges.deriveAll(db).fills, lines = [];
  ['x', 'y'].forEach((axis, n) => { const k = 2 * n, v = S.filter(e => /Wall/.test(e.cls) && e.box[k + 1] - e.box[k] < .6).map(e => (e.box[k] + e.box[k + 1]) / 2).sort((a, b) => a - b); let last = -1e9; v.forEach(x => { if (x - last > 1.5) { lines.push({ id: axis + lines.length, axis, pos: x }); last = x; } }); });
  const after = (l, d) => { const by = {}, o = {}; GC.plan(S, lines, l.id, d).commands.forEach(c => { (by[c.guid] = by[c.guid] || []).push(c); }); Object.keys(box).forEach(f => { o[f] = by[f] ? mv(box[f], by[f]) : box[f]; });
    fills.forEach(e => { const f = fidOf[e.filling_guid], h = fidOf[e.host_guid]; if (f && by[h] && by[h].every(c => c.action === 'TRANSLATE')) o[f] = mv(box[f], by[h]); }); return o; };
  const t0 = performance.now(), r0 = ask(box), ms = performance.now() - t0; chk('R1 nothing moved: the same rooms, none lost, none new', r0.state === 'JUDGED' && r0.before > 3 && r0.before === r0.after && !r0.lost.length && !r0.gained.length, J(r0) + ' ms=' + Math.round(ms));
  const all = []; lines.forEach(l => [-2.5, 2.5, -0.15, 0.15].forEach(d => all.push({ l: l.id, d, r: ask(after(l, d)) }))); const big = all.filter(x => Math.abs(x.d) > 1 && x.r.lost.length), small = all.filter(x => Math.abs(x.d) < 1);
  chk('R2 a hard squeeze that closes a room: named, with its floor', big.length > 0 && big.every(x => x.r.lost.every(q => q.name && q.area > 0) && x.r.before - x.r.lost.length + x.r.gained.length === x.r.after), 'pulls of 2.5 m=' + all.filter(x => Math.abs(x.d) > 1).length + ' that lose a room=' + big.length + ' e.g. ' + J(big.slice(0, 2)));
  chk('R3 a move of 0.15 m: hardly a room is called lost', small.filter(x => x.r.lost.length).length <= small.length / 10, 'pulls=' + small.length + ' with a loss=' + small.filter(x => x.r.lost.length).length + ' ' + J(small.filter(x => x.r.lost.length)));
  chk('R4 the model\'s own database is as it was', sha(bytes) === h0, h0.slice(0, 12)); const n1 = ask({}, { walker: null }), n2 = ask({}, { before: Object.fromEntries(Object.entries(box).map(([f]) => [f, [0, .1, 0, .1, 0, .1]])) });
  chk('R5 nothing to judge is said, not counted as none lost', n1.state === 'NOT_JUDGED' && n2.state === 'NOT_JUDGED' && !!n1.reason && !!n2.reason, J([n1, n2]));
  console.log(T + 'pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : 'PASS')); process.exit(fail ? 1 : 0);
})().catch(e => { console.log(T + 'FAIL ERROR | ' + (e && e.stack || e) + ' verdict=FAIL'); process.exit(1); });
