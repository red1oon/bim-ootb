#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-ROUNDTRIP-CLOSED (prompts/SPEC_SHEETS.md §ROUND-TRIP-CLOSED). Read the log after every run (modeller/tests/logs/witness_roundtrip_closed.log).
// THE ISSUE THIS PROVES OR DISPROVES: W-L5-ROUNDTRIP shows our exported set re-imports and "qualifies"; it never compares the re-imported building with the original.
// This closes the loop: model -> the sheet-grade DXF set (std2d at the sheet's scales: plans 1:50, the rest 1:100, with its markings) -> OUR importer
// (dxf2bim_import.js readSheets / gate / convert, as the Modeller runs it) -> BIM -> compared with the original extracted model, per class, by POSITION (one to one,
// nearest within tolerance; the drawing carries no GUID identity). Every difference is named; a class the architectural set does not draw is OUT-OF-SET with its
// reason; a value the importer fills from a default is YELLOW with the importer's own source. Then the SECOND LAP: the re-imported model, written to IFC by our own
// writer (dxf2ifc.js) and extracted again, has one wall moved 0.5 m, the sheet is regenerated with the kept rows, and the moved line must be the only change.
// Wall identity (§ROUND-TRIP-CLOSING G3): a re-imported piece belongs to an original wall it overlaps along the axis and in z whose cross range holds it (± plan tolerance).
// Tolerance (from the drawing): a line is as precise as its own width: HALF the ISO 128 narrow line (group 0.5: 0.25 mm) on paper x the view's scale:
//   plan values (axes, thickness, opening position / width) 0.125 mm x 50 = 6.25 mm; heights (sills, heads, levels, slab and roof tops) 0.125 mm x 100 = 12.5 mm.
// PDF lap: the PDF2BIM lane reads only the house types it has rules for (pdf2dxf/types/*) and is paused: that arm is INCONCLUSIVE with that reason.
// Residents: Duplex_ARC.ifc (in this repo) and the public Clinic model's Node-schema DB (~/.cache/dxf2bim/db/CLINIC2.db, RT_CLINIC=<path>; absent -> INCONCLUSIVE).
// usage: NODE_PATH=~/bim-compiler/node_modules node modeller/tests/witness_roundtrip_closed.js
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const M = path.join(__dirname, '..'), ROOT = path.join(M, '..'), D = path.join(M, 'dxf2bim') + '/';
const lines = []; let judged = 0, fails = 0, inconc = 0;
const say = s => { lines.push(s); console.log(s); };
const ok = (id, issue, c, m) => { judged++; if (!c) fails++; say((c ? '§PASS ' : '§FAIL ') + id + ' | ' + issue + ' | ' + m); };
const na = (id, why) => { inconc++; say('§INCONCLUSIVE ' + id + ' | ' + why); };
const tryReq = p => { try { return require(p); } catch (e) { return null; } };
const TOL_PLAN = 0.125 * 50 / 1000, TOL_H = 0.125 * 100 / 1000, PLAN_SCALE = 50, OTHER_SCALE = 100;
const STD2D_CLASSES = ['IfcWall', 'IfcWallStandardCase', 'IfcDoor', 'IfcWindow', 'IfcSlab', 'IfcRoof', 'IfcFooting', 'IfcColumn', 'IfcOpeningElement', 'IfcStair', 'IfcStairFlight', 'IfcCurtainWall', 'IfcPlate', 'IfcMember'];   // std2d.js loadModel's class list (+ curtain-wall parts)
const f3 = v => (v === null || v === undefined || !isFinite(v)) ? '-' : Number(v).toFixed(3);

function bboxOf(vs) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; vs.forEach(p => { for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], p[k]); b[k + 3] = Math.max(b[k + 3], p[k]); } }); return { x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5] }; }

// the solid width of a wall across its axis at station s (plan), from its mesh cut at height z: the crossings of the cut outline with the line across the axis, paired
// (a cavity wall is two solids; an L-shaped wall is wider at its return). Returns the summed solid width, or null when the cut misses.
function solidWidth(w, ax, s, z) {
  const V = w.v, F = w.f, c = w.c, P = i => [V[i * 3] + c[0], V[i * 3 + 1] + c[1], V[i * 3 + 2] + c[2]], cr = ax === 'x' ? 1 : 0, al = ax === 'x' ? 0 : 1, xs = [];
  for (let t = 0; t + 2 < F.length; t += 3) { const T = [P(F[t]), P(F[t + 1]), P(F[t + 2])], seg = [];
    for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3]; if ((a[2] - z) * (b[2] - z) < 0) { const u = (z - a[2]) / (b[2] - a[2]); seg.push([a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])]); } }
    if (seg.length === 2) { const [p, q] = seg; if ((p[al] - s) * (q[al] - s) < 0) { const u = (s - p[al]) / (q[al] - p[al]); xs.push(p[cr] + u * (q[cr] - p[cr])); } } }
  if (xs.length < 2) return null; xs.sort((a, b) => a - b); const u = []; xs.forEach(x => { if (!u.length || x - u[u.length - 1] > 1e-6) u.push(x); }); let wsum = 0; for (let i = 0; i + 1 < u.length; i += 2) wsum += u[i + 1] - u[i]; return wsum;
}
async function resident(name, src) {
  const WebIFC = require('web-ifc'), initSqlJs = require('sql.js'), SQL = await initSqlJs();
  const Core = require(D + 'ifc_extract_core.js'), S = require(D + 'std2d.js'), Mk = require(D + 'std2d_marks.js'), MK = require(D + 'dxf2marks.js'), B = require(D + 'dxf2bim.js'), SHC = require(D + 'dxf2shell_config.js');
  const DxfParser = require(path.join(M, 'lib/dxf-parser.js')), I = require(path.join(M, 'dxf2bim_import.js')), DSV = require(path.join(ROOT, 'viewer/dxf_sheet_view.js'));
  const hashHex = s => crypto.createHash('sha256').update(s).digest('hex');
  let sdb;
  if (src.ifc) { const api = new WebIFC.IfcAPI(); await api.Init(); sdb = new SQL.Database(); await Core.extractToDb({ WebIFC, ifcApi: api, ifcData: new Uint8Array(fs.readFileSync(src.ifc)), db: Core.sqljsDb(sdb), Buf: Core.browserBuf, buildingName: name.toUpperCase(), sourceName: path.basename(src.ifc), log: () => {} }); }
  else sdb = new SQL.Database(new Uint8Array(fs.readFileSync(src.db)));
  const q = sql => { const r = sdb.exec(sql); return r.length ? r[0].values.map(v => Object.fromEntries(r[0].columns.map((c, i) => [c, v[i]]))) : []; };
  const P = name.toUpperCase(), R50 = S.writeStdSet(q, P, { scale: PLAN_SCALE }), R100 = S.writeStdSet(q, P, { scale: OTHER_SCALE });
  if (!S.drawableReport(R100).drawable) { na('RT ' + name, 'not drawable as a standard set: ' + S.drawableReport(R100).reasons.join('; ')); return null; }
  const D50 = Mk.deriveMarks(R50, { B, DxfParser, hashHex, MK, SHC }, { set: P }), D100 = Mk.deriveMarks(R100, { B, DxfParser, hashHex, MK, SHC }, { set: P });
  const files = Object.keys(D100.files).sort().map(n => ({ name: n, text: /_FLOOR_/.test(n) && D50.files[n] ? D50.files[n] : D100.files[n] }));
  const t0 = Date.now(), sheets = I.readSheets(files), out = I.convert(sheets, {});
  say(`§RT_SET ${name} sheets=${files.length} (plans 1:${PLAN_SCALE}, others 1:${OTHER_SCALE}) roles=${sheets.map(s => s.role || '-').join(',')} convert_ms=${Date.now() - t0} verdict=${out.verdict ? out.verdict.verdict : '-'} blocking=${out.verdict ? out.verdict.blocking.length : '-'}`);
  if (!out.els) { ok('RT ' + name, 'the importer produced no building from our set', false, JSON.stringify(out.refused || {}).slice(0, 200)); return null; }
  // ── the original, as the writer read it (R.model: loadModel) + the class census of the whole model ──
  const model = R100.model, census = {}; q('SELECT ifc_class c, count(*) n FROM elements_meta GROUP BY 1').forEach(r => { census[r.c] = r.n; });
  const bb = {}; q('SELECT guid, minX x0, maxX x1, minY y0, maxY y1, minZ z0, maxZ z1 FROM element_world_bbox').forEach(r => { bb[r.guid] = r; });
  const rows = [];   // the match table
  const row = (cls, o) => { rows.push(Object.assign({ cls }, o)); };
  // WALLS: each original wall (its bbox: axis = the longer plan side) vs the re-imported pieces overlapping it (the importer splits a wall at its openings and makes the
  // corner a piece of its own: coverage is measured CLIPPED to the original's box). A wall the set does not draw is OUT-OF-SET with the writer's own reason (§ lines).
  // the writer's own plans (§ROUND-TRIP-CLOSING G5: incl. the foundation plan, §FDN_PLAN) and each plan's cut plane as it logs it
  const planNames = new Set(R100.views.plan.map(v => v.storey.name)), cutOf = {}; R100.log.forEach(l => { const m = /^§PLAN_CUT view=(FLOOR_\S+) cut_z=([\d.-]+)/.exec(l); if (m) cutOf[m[1]] = +m[2]; });
  const cutByStorey = {}; R100.views.plan.forEach(v => { if (v.view in cutOf) cutByStorey[v.storey.name] = cutOf[v.view]; });
  const drawn = new Set(); R100.log.forEach(l => { const m = /^§WALL guid=(\S+) storey='([^']+)'(?: plan='([^']+)')?/.exec(l); if (m) drawn.add(m[1]); });
  model.walls.forEach(w => { if (Object.values(cutOf).some(z => w.z0 < z && z < w.z1)) drawn.add(w.guid); });   // a wall a plan's cut plane crosses is drawn on it (std2d writePlan's own rule; the foundation plan logs no §WALL)
  const elevOf = {}; model.storeys.forEach(x => { elevOf[x.name] = x.elev; }); const cutZ = w => w.storey in cutByStorey ? cutByStorey[w.storey] : (w.storey in elevOf && elevOf[w.storey] !== null) ? elevOf[w.storey] + 1.2 : null;   // the plan's logged cut, else std2d CUT_OFFSET 1.2 m
  const W0 = model.walls.filter(w => w.cls !== 'IfcCurtainWall'), pieces = out.els.filter(e => e.class === 'IfcWall').map((e, i) => Object.assign(bboxOf(e.vertices), { i, h: e.handle, storey: e.storey }));
  const used = new Set(), wd = [], wOut = [], wBad = []; let wMatch = 0, wDev = 0, wIn = 0;
  W0.forEach(w => { const ax = (w.x1 - w.x0) >= (w.y1 - w.y0) ? 'x' : 'y', cr = ax === 'x' ? 'y' : 'x', t = w[cr + '1'] - w[cr + '0'], L = w[ax + '1'] - w[ax + '0'], tag = `${w.guid} (${w.storey}, ${ax}-wall ${f3(L)} x ${f3(t)} m)`;
    if (!drawn.has(w.guid)) { const why = !planNames.has(w.storey) ? `storey '${w.storey}' has no wall plan in the set (std2d: §STOREY / roof storey; it is drawn only where the SECTION cuts it)` : `not cut by its plan's cut plane (std2d §PLAN_CUT; the wall spans z ${f3(w.z0)}..${f3(w.z1)})`; wOut.push(`${tag}: ${why}`); return; }
    wIn++;
    // SPEC_SHEETS §ROUND-TRIP-CLOSING G3: a piece is THIS wall's when it overlaps the wall along its axis and in z, and its cross extent lies within the wall's own cross
    // range (± the plan tolerance). Until 2026-12-14 every piece overlapping the box counted: a furring wall standing inside a party wall's end-flange box was summed into
    // the party wall's thickness (0.436 + 2 x 0.057), and a 0.6 mm jamb the original has (door opening 0.6 mm short of the wall end) was "a piece with no original".
    const ps = pieces.filter(p => Math.min(p[ax + '1'], w[ax + '1']) - Math.max(p[ax + '0'], w[ax + '0']) > 0 && p[cr + '0'] >= w[cr + '0'] - TOL_PLAN && p[cr + '1'] <= w[cr + '1'] + TOL_PLAN && Math.min(p.z1, w.z1) - Math.max(p.z0, w.z0) > TOL_H);
    if (!ps.length) { wd.push(`${tag}: MISSING, no re-imported piece`); return; }
    ps.forEach(p => used.add(p.i));
    const iv = ps.map(p => [Math.max(p[ax + '0'], w[ax + '0']), Math.min(p[ax + '1'], w[ax + '1'])]).sort((a, b) => a[0] - b[0]); let end = null, gap = 0; iv.forEach(([a, b]) => { if (end !== null && a > end + TOL_PLAN) { const g0 = end, g1 = a;
      // SPEC_SHEETS §10.36: a gap is a difference only where the ORIGINAL is solid in it (a door filling its wall's whole height leaves no wall in either model)
      const solid = [0.25, 0.5, 0.75].some(f => [0.05, 0.25, 0.5, 0.75, 0.95].some(h => (solidWidth(w, ax, g0 + f * (g1 - g0), w.z0 + h * (w.z1 - w.z0)) || 0) > 1e-6));
      if (solid) gap = Math.max(gap, a - end); else say(`§RT_OWN_GAP ${name} ${w.guid} gap=${f3(g0)}..${f3(g1)} (the original's mesh is not solid there at any of 3 stations x 5 heights)`); } end = end === null ? b : Math.max(end, b); });
    // thickness: the original's solid width across its axis (mesh cut at the plan's cut height, or mid-height) vs the re-imported pieces' widths at the SAME stations
    const zc0 = (w.z0 < (cutZ(w) || -1e9) && (cutZ(w) || 1e9) < w.z1) ? cutZ(w) : (w.z0 + w.z1) / 2, st3 = [0.25, 0.5, 0.75].map(f => w[ax + '0'] + f * L);
    // SPEC_SHEETS §10.38: at a station where the cut meets no solid of the original (an opening under the cut), the middle of the longest band between two of its mesh's vertex levels where it is solid (never near an opening's edge); both models at that SAME station and height
    const zMids = ww => { const zs = []; for (let i = 2; i < ww.v.length; i += 3) zs.push(Math.round((ww.v[i] + ww.c[2]) * 1e4) / 1e4); const u = [...new Set(zs)].sort((a, b) => a - b), m = []; for (let i = 0; i + 1 < u.length; i++) m.push([u[i + 1] - u[i], (u[i] + u[i + 1]) / 2]); return m.sort((a, b) => b[0] - a[0]).map(x => x[1]); };
    let tt = null, moved = []; st3.forEach(sv => { let zc = zc0, o = solidWidth(w, ax, sv, zc); if (o === null) { const alt = zMids(w).find(z => solidWidth(w, ax, sv, z) !== null); if (alt === undefined) return; zc = alt; o = solidWidth(w, ax, sv, zc); moved.push(`${f3(sv)}@${f3(zc)}`); }
      const at = ps.filter(p => p[ax + '0'] <= sv && sv <= p[ax + '1'] && p.z0 <= zc && zc <= p.z1).map(p => [Math.max(p[cr + '0'], w[cr + '0']), Math.min(p[cr + '1'], w[cr + '1'])]).sort((a, b) => a[0] - b[0]);
      let sum = 0, e = -1e9; at.forEach(([a, b]) => { if (b > e) { sum += b - Math.max(a, e); e = b; } }); tt = Math.max(tt || 0, Math.abs(sum - o)); });
    if (moved.length) say(`§RT_THICK_AT ${name} ${w.guid} cut z ${f3(zc0)} meets no solid of the original at station(s) ${moved.map(m => m.split('@')[0]).join(',')} (an opening): measured at ${moved.join(', ')} (station@z), both models`);
    const e0 = Math.abs(iv[0][0] - w[ax + '0']), e1 = Math.abs(end - w[ax + '1']), zb = Math.max(w.z0, Math.min(...ps.map(p => p.z0))) - w.z0, zt = w.z1 - Math.min(w.z1, Math.max(...ps.map(p => p.z1)));
    const dev = Math.max(e0, e1, tt || 0); wDev = Math.max(wDev, dev);
    const bad = [e0 > TOL_PLAN && `starts ${f3(e0)} m late`, e1 > TOL_PLAN && `ends ${f3(e1)} m early`, gap > TOL_PLAN && `gap ${f3(gap)} m in the run`, tt !== null && tt > TOL_PLAN && `thickness off ${f3(tt)} m`, tt === null && `thickness not measurable (the cut misses its mesh)`, zb > TOL_H && `base ${f3(w.z0 + zb)} vs ${f3(w.z0)}`, zt > TOL_H && `top ${f3(w.z1 - zt)} vs ${f3(w.z1)}`].filter(Boolean);
    if (bad.length) { wd.push(`${tag}: ${bad.join(', ')}`); wBad.push({ w, bad }); } else wMatch++; });
  // SPEC_SHEETS §10.38: each wall difference with its WRITER's own reason, from the plan writer's § log (nothing re-derived): the extent the plan draws
  // (§GRID_DRAWN_WALL drawn= vs bbox=, D25), the empty openings it hosts that are not marked (§OPENING_EMPTY_END: no host jamb on one side; §OPENING_EMPTY_CLOSED:
  // the plan draws a wall through it), a wall drawn on another storey's plan (§PLAN_CUT other-storey walls)
  const pl = R50.log, hostOf = {}; q('SELECT opening_guid o, host_guid h FROM rel_fills_host').forEach(r => { hostOf[r.o] = r.h; });
  const drawnBox = {}, endOf = {}, closedOf = {}, otherSt = new Set();
  pl.forEach(l => { let m = /^§GRID_DRAWN_WALL guid=(\S+) cut_z=\S+ bbox=(\S+) drawn=(\S+)/.exec(l); if (m && m[2] !== m[3]) drawnBox[m[1]] = `the plan draws ${m[3]} of its box ${m[2]} (§GRID_DRAWN_WALL, D25)`;
    m = /^§OPENING_EMPTY_END guid=(\S+) .*host=(\S+)/.exec(l); if (m) (endOf[m[2]] = endOf[m[2]] || new Set()).add(m[1]);
    m = /^§OPENING_EMPTY_CLOSED guid=(\S+) .*wall=(\S+)/.exec(l); if (m && hostOf[m[1]]) (closedOf[hostOf[m[1]]] = closedOf[hostOf[m[1]]] || new Set()).add(`${m[1]} (the plan draws ${m[2]} through it)`);
    m = /^§PLAN_CUT view=\S+ .*other-storey walls=\d+: (.*)\)$/.exec(l); if (m) m[1].split(' ').forEach(t => otherSt.add(t.split('@')[0])); });
  const unreasoned = [];
  wBad.forEach(({ w, bad }) => { const why = [drawnBox[w.guid], endOf[w.guid] && `empty opening(s) not marked, no host jamb on one side: ${[...endOf[w.guid]].join(' ')} (§OPENING_EMPTY_END)`,
    closedOf[w.guid] && `empty opening(s) not marked: ${[...closedOf[w.guid]].join(' ')} (§OPENING_EMPTY_CLOSED)`, otherSt.has(w.guid) && `drawn on another storey's plan (§PLAN_CUT other-storey)`].filter(Boolean);
    if (why.length) say(`§RT_REASON ${name} ${w.guid}: ${bad.join(', ')} <- ${why.join('; ')}`); else unreasoned.push(w.guid); });
  if (wBad.length) say(`§RT_REASONED ${name} walls: ${wBad.length - unreasoned.length} of ${wBad.length} differences carry a writer-log reason; not by the writer's log: ${unreasoned.join(' ') || '-'}`);
  const extra = pieces.filter(p => !used.has(p.i));
  // §10.12: a plan whose cut height is the writer's YELLOW default (@DEFAULT=plan.foundation_cut, the stated method): its storey's walls are in the set by that default
  const yCut = new Set(); files.forEach(f => { if (/@DEFAULT=plan\.foundation_cut,/.test(f.text)) R100.views.plan.forEach(v => { if (f.name.indexOf('_' + v.view + '_std') > 0) yCut.add(v.storey.name); }); });
  const wYel = W0.filter(w => drawn.has(w.guid) && yCut.has(w.storey)).length;
  row('walls', { orig: `${W0.length} (${wIn} on the set)`, n: wIn, yellow: wYel, back: `${pieces.length} pieces`, matched: wMatch, dev: wDev, out: wOut, diffs: wd.concat(extra.map(p => `re-imported piece ${p.h} (${p.storey}) ${f3(p.x0)},${f3(p.y0)}..${f3(p.x1)},${f3(p.y1)} z ${f3(p.z0)}..${f3(p.z1)} overlaps no original wall`)) });
  // DOORS / WINDOWS: original filling (its opening element's box when the model states one) vs the importer's DXF_OPENING ops (door: opening_box; window: centre / width / sill / height)
  const fills = {}; q('SELECT opening_guid o, host_guid h, filling_guid f FROM rel_fills_host').forEach(r => { if (r.f) fills[r.f] = r; });
  const ops = []; out.ST.forEach(st => (st.after || []).forEach(o => { if (o.op_type === 'DXF_OPENING') ops.push({ st, p: o.params }); }));
  const opBox = ({ st, p }) => { if (!p.opening_box && !p.centre) return null; if (p.opening_box) { const ob = p.opening_box, s = ob.s, c = ob.band, isX = ob.axis === 'x'; const al = ob.along || s; return { cx: isX ? (s[0] + s[1]) / 2 : (c[0] + c[1]) / 2, cy: isX ? (c[0] + c[1]) / 2 : (s[0] + s[1]) / 2, w: al[1] - al[0], z0: st.level + (typeof p.sill === 'number' ? p.sill : 0), z1: st.level + (typeof p.sill === 'number' ? p.sill : 0) + p.height }; }   // SPEC_SHEETS §10.36: a door on its sill   // a door's width = its body along the wall, frame included (opening_box.along), as the IfcDoor's own box
    return { cx: p.centre[0], cy: p.centre[1], w: p.width, z0: st.level + (p.sill || 0), z1: st.level + (p.sill || 0) + p.height }; };
  for (const [cls, kind] of [['IfcDoor', 'door'], ['IfcWindow', 'window']]) {
    let nLeaf = 0, nBox = 0; const O = model.els.filter(e => e.cls === cls), noPos = ops.filter(o => o.p.kind === kind && !opBox(o)), mine = ops.filter(o => o.p.kind === kind && opBox(o)).map(o => Object.assign(opBox(o), { o })), taken = new Set(), dd = [], oo = []; let m = 0, dev = 0, yellow = 0;
    const cuts = Object.values(cutOf).sort((a, b) => a - b), cutsNone = e => kind === 'door' && !cuts.some(z => e.z0 < z && z < e.z1);   // SPEC_SHEETS §10.26: a door no plan's cut plane crosses is on no plan (std2d §L1.5 P1)
    O.forEach(e => { const ob = { x0: e.x0, x1: e.x1, y0: e.y0, y1: e.y1, z0: e.z0, z1: e.z1 }, cx = (ob.x0 + ob.x1) / 2, cy = (ob.y0 + ob.y1) / 2, w = Math.max(ob.x1 - ob.x0, ob.y1 - ob.y0);
      const zc = (ob.z0 + ob.z1) / 2, c = mine.map((b, i) => ({ b, i, d: Math.hypot(b.cx - cx, b.cy - cy), dz: Math.abs((b.z0 + b.z1) / 2 - zc) })).filter(x => !taken.has(x.i)).sort((a, b) => (a.d + a.dz) - (b.d + b.dz))[0];   // nearest in 3D: windows stack above one another
      if ((!c || c.d > Math.max(TOL_PLAN, 0.6 * w)) && cutsNone(e)) { oo.push(`${e.guid} (${e.storey}, ${f3(w)} m wide at ${f3(cx)},${f3(cy)}, z ${f3(e.z0)}..${f3(e.z1)}): no plan's cut plane crosses it (plan cuts at ${cuts.map(f3).join(', ')}; std2d §L1.5 P1 cuts an element only where minZ < cut_z < maxZ; §PLAN_CUT)`); return; }
      if (!c || c.d > Math.max(TOL_PLAN, 0.6 * w)) { dd.push(`${e.guid} (${e.storey}, ${f3(w)} m wide at ${f3(cx)},${f3(cy)}): MISSING${!planNames.has(e.storey) ? (kind === 'window' && /roof/i.test(e.storey) ? ' (drawn on the ROOF plan as A-GLAZ, no roof window re-imported at it)' : ` (storey '${e.storey}' has no plan in the set)`) : ''}`); return; }
      taken.add(c.i); const b = c.b, P4 = c.b.o.p, leafOnly = kind === 'door' && P4.opening_box && (!P4.opening_box.along || (Math.abs(P4.opening_box.along[0] - P4.opening_box.s[0]) < 1e-9 && Math.abs(P4.opening_box.along[1] - P4.opening_box.s[1]) < 1e-9)) && typeof P4.head_frame === 'number';
      // SPEC_SHEETS §10.37 (item 4): no frame line widened the reader's box, so its width is the LEAF span; the IfcDoor's box holds the frame (one head frame a side): like for like = box - 2 x the door's head frame
      const wCmp = leafOnly ? w - 2 * P4.head_frame : w; if (leafOnly) { nLeaf++; if (Math.abs(w - wCmp) > 1e-9) say(`§RT_LEAF ${name} ${e.guid} leaf ${f3(b.w)} vs box ${f3(w)} - 2 x ${f3(P4.head_frame)} = ${f3(wCmp)}`); } else nBox++;
      const dw = Math.abs(b.w - wCmp), d0 = Math.abs(b.z0 - ob.z0), d1 = Math.abs(b.z1 - ob.z1); dev = Math.max(dev, c.d, dw);
      const hs = c.b.o.p.height_source || (c.b.o.p.from_elevation ? 'elevation' : null); if (hs && !/elevation|tag|schedule/.test(hs)) yellow++;
      const bad = [c.d > TOL_PLAN && `centre off ${f3(c.d)} m`, dw > TOL_PLAN && `width ${f3(b.w)} vs ${f3(wCmp)}${leafOnly ? ` (leaf vs box ${f3(w)} - 2 x ${f3(P4.head_frame)})` : ''}`, d0 > TOL_H && `${kind === 'door' ? 'base' : 'sill'} ${f3(b.z0)} vs ${f3(ob.z0)}`, d1 > TOL_H && `head ${f3(b.z1)} vs ${f3(ob.z1)}`].filter(Boolean);
      if (bad.length) dd.push(`${e.guid} (${e.storey}): ${bad.join(', ')}`); else m++; });
    mine.forEach((b, i) => { if (!taken.has(i)) dd.push(`re-imported ${kind} ${b.o.p.handle} at ${f3(b.cx)},${f3(b.cy)} matches no original`); });
    noPos.forEach(o => dd.push(`re-imported ${kind} ${o.p.handle} has no position (no opening_box / centre)`));
    if (kind === 'door') say(`§RT_WIDTH ${name} ${kind}s: ${nLeaf} compared as the LEAF span vs the box - 2 x the door's head frame (no frame line on the plan), ${nBox} as the drawn box (frame included) vs the box`);
    row(kind + 's', { orig: `${O.length} (${O.length - oo.length} on the set)`, n: O.length - oo.length, out: oo, back: mine.length, matched: m, dev, yellow, diffs: dd });
  }
  // SLABS: each original slab vs the re-imported slab bodies (plan overlap + top within tolerance)
  const roofKids = new Set(q("SELECT child_guid c FROM rel_aggregates WHERE parent_guid IN (SELECT guid FROM elements_meta WHERE ifc_class = 'IfcRoof')").map(r => r.c));
  // §ROUND-TRIP-CLOSING G2: a slab the writer reports as a finish (§SLAB_FINISH: thinner than its SLAB_MIN_THICK, not drawn on the plan) is OUT-OF-SET with that rule
  const finish = {}; R100.log.forEach(l => { const m = /^§SLAB_FINISH storey='([^']*)' guid=(\S+) thick=([\d.-]+)/.exec(l); if (m) finish[m[2]] = m[3]; });
  const S0all = model.els.filter(e => e.cls === 'IfcSlab' && !roofKids.has(e.guid)), S0 = S0all.filter(e => !(e.guid in finish)),   // a slab that is a part of an IfcRoof is compared under roofs
  sOut = S0all.filter(e => e.guid in finish).map(e => `${e.guid} (${e.storey}, ${f3((e.x1 - e.x0) * (e.y1 - e.y0))} m2, ${finish[e.guid]} m thick, top ${f3(e.z1)}): a floor finish thinner than std2d SLAB_MIN_THICK 0.05 m, not drawn on the plan (std2d §D70 §SLAB_FINISH; the section draws its band where it cuts it, no plan outline)`),
 slabsBack = out.els.filter(e => e.class === 'IfcSlab').map(e => bboxOf(e.vertices)), sd = []; let sm = 0, sdev = 0;
  S0.forEach(e => { const hit = slabsBack.map(b => ({ b, ov: Math.max(0, Math.min(b.x1, e.x1) - Math.max(b.x0, e.x0)) * Math.max(0, Math.min(b.y1, e.y1) - Math.max(b.y0, e.y0)), dz: Math.abs(b.z1 - e.z1) })).filter(x => x.ov > 0).sort((a, b) => a.dz - b.dz)[0];
    const area = (e.x1 - e.x0) * (e.y1 - e.y0);
    if (!hit) sd.push(`${e.guid} (${e.storey}, ${f3(e.x1 - e.x0)} x ${f3(e.y1 - e.y0)} m, top ${f3(e.z1)}): MISSING, no re-imported slab over it`);
    else if (hit.dz > TOL_H) sd.push(`${e.guid} (${e.storey}, ${f3(area)} m2, top ${f3(e.z1)}): nearest re-imported slab top ${f3(hit.b.z1)}`);
    else { sm++; sdev = Math.max(sdev, hit.dz); } });
  row('slabs', { orig: `${S0all.length} (${S0.length} on the set)`, n: S0.length, out: sOut, back: `${slabsBack.length} bodies`, matched: sm, dev: sdev, diffs: sd });
  const roofG = q("SELECT guid FROM elements_meta WHERE ifc_class = 'IfcRoof'").map(r => r.guid), kids = roofG.length ? q('SELECT child_guid c FROM rel_aggregates WHERE parent_guid IN (' + roofG.map(g => "'" + g + "'").join(',') + ')').map(r => r.c) : [];
  const RF = roofG.map(g => { const ks = [g].concat(kids).filter(k => bb[k]); if (!ks.length) return null; const B = ks.map(k => bb[k]); return { guid: g, z1: Math.max(...B.map(b => b.z1)), parts: ks.length }; }).filter(Boolean), rfBack = out.els.filter(e => e.class === 'IfcRoof'), rTop = out.roofZ ? out.roofZ.top : null, rd = [];
  RF.forEach(e => { if (rTop === null || Math.abs(rTop - e.z1) > TOL_H) rd.push(`${e.guid} top ${f3(e.z1)} vs re-imported ${f3(rTop)}`); });
  row('roofs', { orig: RF.length, n: RF.length, back: rfBack.length, matched: RF.length - rd.length, dev: rTop !== null && RF.length ? Math.max(...RF.map(e => Math.abs(rTop - e.z1))) : null, diffs: rd.concat(rfBack.length !== RF.length ? [`count ${RF.length} -> ${rfBack.length}`] : []) });
  // GRID: the drawn grid (labels + positions) vs the grid marks the importer reads (each @GRIDX / @GRIDY text stands on its line)
  const gm = {}; files.filter(f => /_FLOOR_/.test(f.name)).forEach(f => DSV.parse(f.text).ents.forEach(e => { const t = (e.g.find(x => x[0] === '1') || [])[1] || '', m = /^@GRID([XY])=([^\s]+)/.exec(t); if (!m) return; const k = m[1].toLowerCase() + ':' + m[2], v = +(e.g.find(x => x[0] === (m[1] === 'X' ? '10' : '20')) || [])[1] / 1000; (gm[k] = gm[k] || []).push(v); }));
  const gd = []; let gmn = 0, gdev = 0; ['x', 'y'].forEach(a => R100.grid[a].forEach(([lab, pos]) => { const v = gm[a + ':' + lab]; if (!v) { gd.push(`${a} ${lab}@${f3(pos)}: no mark`); return; } const d = Math.max(...v.map(u => Math.abs(u - pos))); gdev = Math.max(gdev, d); if (d > TOL_PLAN) gd.push(`${a} ${lab}: ${v.map(f3)} vs ${f3(pos)}`); else gmn++; }));
  const ng = R100.grid.x.length + R100.grid.y.length; Object.keys(gm).forEach(k => { const [a, lab] = k.split(':'); if (!R100.grid[a].some(g => g[0] === lab)) gd.push(`mark ${k} is not a grid line of the model`); });
  row('grid lines', { orig: ng, n: ng, back: Object.keys(gm).length, matched: gmn, dev: gdev, diffs: gd });
  // FOOTINGS (§ROUND-TRIP-CLOSING G5): each original IfcFooting vs the re-imported ones: plan box (each side within the plan tolerance) and z range (heights tolerance)
  const F0 = model.els.filter(e => e.cls === 'IfcFooting'), fBack = out.els.filter(e => e.class === 'IfcFooting').map(e => bboxOf(e.vertices)), fTaken = new Set(), fd = []; let fm = 0, fdev = 0;
  F0.forEach(e => { const c = fBack.map((b, i) => ({ b, i, d: Math.max(Math.abs(b.x0 - e.x0), Math.abs(b.x1 - e.x1), Math.abs(b.y0 - e.y0), Math.abs(b.y1 - e.y1)), dz: Math.max(Math.abs(b.z0 - e.z0), Math.abs(b.z1 - e.z1)) })).filter(x => !fTaken.has(x.i)).sort((a, b) => a.d - b.d)[0];
    if (!c || c.d > 0.5) { fd.push(`${e.guid} (${e.storey}, ${f3(e.x0)},${f3(e.y0)}..${f3(e.x1)},${f3(e.y1)} z ${f3(e.z0)}..${f3(e.z1)}): MISSING`); return; }
    fTaken.add(c.i); fdev = Math.max(fdev, c.d, c.dz);
    if (c.d > TOL_PLAN || c.dz > TOL_H) fd.push(`${e.guid}: plan off ${f3(c.d)} m, z off ${f3(c.dz)} m`); else fm++; });
  fBack.forEach((b, i) => { if (!fTaken.has(i)) fd.push(`re-imported footing at ${f3(b.x0)},${f3(b.y0)}..${f3(b.x1)},${f3(b.y1)} matches no original`); });
  row('footings', { orig: F0.length, n: F0.length, back: fBack.length, matched: fm, dev: fdev, diffs: fd });
  // LEVELS: plan storeys (the writer's) vs the importer's storey levels
  const st0 = R100.views.plan.map(v => v.storey), ld = []; let lm = 0, ldev = 0;
  st0.forEach(s => { const b = out.ST.find(t => Math.abs(t.level - s.elev) <= TOL_H); if (!b) ld.push(`${s.name} ${f3(s.elev)}: no re-imported storey`); else { lm++; ldev = Math.max(ldev, Math.abs(b.level - s.elev)); } });
  row('levels', { orig: st0.length, n: st0.length, back: out.ST.length, matched: lm, dev: ldev, diffs: ld });
  // STAIRS (SPEC_SHEETS §10.14, G1): one row entry per original flight vs the re-imported IfcStairFlight bodies, one to one, nearest plan centre: plan box (each side within the
  // plan tolerance) and z range (base and top within the heights tolerance). Until 2026-12-14 this row only counted (re-imported 0).
  const sts = model.els.filter(e => e.cls === 'IfcStair' || e.cls === 'IfcStairFlight'), stB = out.els.filter(e => e.class === 'IfcStairFlight' || e.class === 'IfcStair').map(e => Object.assign(bboxOf(e.vertices), { h: e.handle })), stT = new Set(), std = []; let stm = 0, stdev = 0;
  sts.forEach(e => { const cx = (e.x0 + e.x1) / 2, cy = (e.y0 + e.y1) / 2, c = stB.map((b, i) => ({ b, i, d: Math.hypot((b.x0 + b.x1) / 2 - cx, (b.y0 + b.y1) / 2 - cy) })).filter(x => !stT.has(x.i)).sort((a, b) => a.d - b.d)[0];
    const tag = `${e.guid} (${e.cls}, ${f3(e.x0)},${f3(e.y0)}..${f3(e.x1)},${f3(e.y1)} z ${f3(e.z0)}..${f3(e.z1)})`;
    if (!c || c.d > Math.max(e.x1 - e.x0, e.y1 - e.y0) / 2) { std.push(`${tag}: MISSING, no re-imported flight over it`); return; }
    stT.add(c.i); const b = c.b, dp = Math.max(Math.abs(b.x0 - e.x0), Math.abs(b.x1 - e.x1), Math.abs(b.y0 - e.y0), Math.abs(b.y1 - e.y1)), d0 = Math.abs(b.z0 - e.z0), d1 = Math.abs(b.z1 - e.z1); stdev = Math.max(stdev, dp, d0, d1);
    say(`§RT_STAIR ${name} ${e.guid} plan_box_dev=${f3(dp)} base ${f3(b.z0)} vs ${f3(e.z0)} top ${f3(b.z1)} vs ${f3(e.z1)} re-imported ${f3(b.x0)},${f3(b.y0)}..${f3(b.x1)},${f3(b.y1)} (handle ${b.h})`);
    const bad = [dp > TOL_PLAN && `plan box off ${f3(dp)} m (${f3(b.x0)},${f3(b.y0)}..${f3(b.x1)},${f3(b.y1)})`, d0 > TOL_H && `base ${f3(b.z0)} vs ${f3(e.z0)}`, d1 > TOL_H && `top ${f3(b.z1)} vs ${f3(e.z1)}`].filter(Boolean);
    if (bad.length) std.push(`${tag}: ${bad.join(', ')}`); else stm++; });
  stB.forEach((b, i) => { if (!stT.has(i)) std.push(`re-imported flight ${b.h} at ${f3(b.x0)},${f3(b.y0)}..${f3(b.x1)},${f3(b.y1)} matches no original`); });
  row('stairs', { orig: sts.length, n: sts.length, back: stB.length, matched: stm, dev: stB.length ? stdev : null, diffs: std });
  // OUT-OF-SET: classes the architectural set does not draw (std2d.js loadModel's class list)
  const oos = Object.keys(census).filter(c => STD2D_CLASSES.indexOf(c) < 0 && c !== 'IfcCurtainWall').map(c => `${c} x${census[c]}`);
  // ── the table ──
  say(`§RT_TABLE ${name} | class | original | re-imported | matched | max dev (m) | OUT-OF-SET | YELLOW | differences (tolerance: plan ${TOL_PLAN} m, heights ${TOL_H} m)`);
  rows.forEach(r => say(`§RT_ROW ${name} | ${r.cls} | ${r.orig} | ${r.back} | ${r.matched} | ${f3(r.dev)} | ${(r.out || []).length} | ${r.yellow || 0} | ${r.diffs.length}`));
  rows.forEach(r => (r.out || []).forEach(d => say(`§RT_OUT ${name} ${r.cls}: ${d}`)));
  rows.forEach(r => r.diffs.forEach(d => say(`§RT_DIFF ${name} ${r.cls}: ${d}`)));
  say(`§RT_OUT_OF_SET ${name} ${oos.join(', ')} (reason: std2d.js loadModel reads only ${STD2D_CLASSES.slice(0, 11).join(' ')}: furniture, spaces, coverings, MEP, beams, railings are not on the architectural set)`);
  const yel = rows.reduce((a, r) => a + (r.yellow || 0), 0) + (out.defaultDoors || 0);
  say(`§RT_YELLOW ${name} openings_from_defaults=${rows.reduce((a, r) => a + (r.yellow || 0), 0)} default_doors=${out.defaultDoors || 0} total=${yel}`);
  rows.filter(r => !r.n && !Number(r.back)).forEach(r => na(`RT ${name} ${r.cls}`, `VACUOUS: the model has no ${r.cls} and the set none`));
  rows.filter(r => r.n || Number(r.back)).forEach(r => ok(`RT ${name} ${r.cls}`, `the re-imported ${r.cls} differ from the original (count, position, size or height beyond the drawing's tolerance)`, r.diffs.length === 0 && r.n > 0, `${r.matched}/${r.n} matched, re-imported ${r.back}, max dev ${f3(r.dev)} m${r.diffs.length ? ', ' + r.diffs.length + ' difference(s), first: ' + r.diffs[0] : ''}`));
  return { name, sdb, SQL, S, out, R100, q };
}

// SECOND LAP: the re-imported building -> IFC (our writer, dxf2ifc.js) -> extracted again -> std2d -> sheet; one wall moved 0.5 m; the moved line is the only change on paper
async function secondLap(r) {
  const X = tryReq(path.join(M, 'dxf2ifc.js')), SC = tryReq(path.join(M, 'sheet_compose.js')), SP = tryReq(path.join(M, 'sheet_pdf.js'));
  if (!X || !SC || !SP || !SC.penOf) { ok(`RT ${r.name} second lap`, 'no IFC writer / sheet composer / PDF writer', false, `dxf2ifc ${!!X} sheet_compose ${!!SC} sheet_pdf ${!!SP}`); return; }
  const WebIFC = require('web-ifc'), Core = require(D + 'ifc_extract_core.js'), api = new WebIFC.IfcAPI(); await api.Init();
  const els = X.fromEls(r.out.els, r.out.ST), built = await X.build(els, { api, WebIFC, name: r.name + ' re-imported' });
  const api2 = new WebIFC.IfcAPI(); await api2.Init(); const db2 = new r.SQL.Database();
  await Core.extractToDb({ WebIFC, ifcApi: api2, ifcData: built.bytes, db: Core.sqljsDb(db2), Buf: Core.browserBuf, buildingName: r.name.toUpperCase(), sourceName: r.name + '_reimported.ifc', log: () => {} });
  const q2 = sql => { const x = db2.exec(sql); return x.length ? x[0].values.map(v => Object.fromEntries(x[0].columns.map((c, i) => [c, v[i]]))) : []; };
  const R2 = r.S.writeStdSet(q2, r.name.toUpperCase()), g0 = r.R100.grid, g2 = R2.grid, gs = a => a.map(g => g[0] + '@' + Number(g[1]).toFixed(3)).join(',');
  // §ROUND-TRIP-CLOSING G6: the round-tripped model's grid re-derives the original's (labels and positions within the plan tolerance)
  const gEq = ['x', 'y'].every(a => g0[a].length === g2[a].length && g0[a].every((g, i) => g[0] === g2[a][i][0] && Math.abs(g[1] - g2[a][i][1]) <= TOL_PLAN));
  ok(`RT ${r.name} lap-2 grid`, 'the round-tripped model derives another grid than the original (the sheets lose the facts the grid rule reads)', gEq, `original x=[${gs(g0.x)}] y=[${gs(g0.y)}] round-tripped x=[${gs(g2.x)}] y=[${gs(g2.y)}]`);
  say(`§RT_LAP2 ${r.name} ifc_bytes=${built.bytes.length} seeded=${built.seeded} elements=${q2('SELECT count(*) n FROM elements_meta')[0].n} views=${Object.keys(R2.files).length} grid_x=[${gs(g2.x)}] grid_y=[${gs(g2.y)}] (original x=[${gs(g0.x)}] y=[${gs(g0.y)}])`);
  // the sheet of the round-tripped model, then the move (the same claim and code as W-SHEET-GRADE R1, here on the round-tripped model)
  const W = require(path.join(__dirname, 'witness_sheet_grade_lib.js'));
  const PLAN = {}; Object.keys(R2.files).filter(n => /_FLOOR_/.test(n)).forEach(n => { PLAN[n.replace(r.name.toUpperCase() + '_', '').replace('_std.dxf', '')] = PLAN_SCALE; });
  const views = Object.keys(PLAN).map(id => ({ id, scale: PLAN[id], text: r.S.writeStdSet(q2, r.name.toUpperCase(), { scale: PLAN_SCALE }).files[`${r.name.toUpperCase()}_${id}_std.dxf`] }));
  const sheet = SC.compose(views, { paper: null });
  if (!sheet.ok) { ok(`RT ${r.name} second lap`, 'the round-tripped model does not compose', false, sheet.log.join(' ')); return; }
  await W.moveArm({ sdb: db2, SQL: r.SQL, S: r.S, SC, sheet, prefix: r.name.toUpperCase(), PLAN, project: null, id: `RT ${r.name} second lap`, say, ok, na, M, ROOT });
}

(async () => {
  const SC = tryReq(path.join(M, 'sheet_compose.js'));
  if (!SC || !SC.penOf) { ok('RT comparison', 'the closed round trip does not exist (no sheet composer)', false, SC ? 'SheetCompose.penOf missing (no PDF pens: items 3-4 not merged)' : 'modeller/sheet_compose.js missing'); return finish(); }
  na('RT PDF lap', 'the PDF2BIM reader reads only the house types it has rules for (modeller/pdf2dxf/types: low_cost_house*); a std2d sheet is not one, and the lane is PAUSED (prompts/PDF2BIM_VECTOR_PROBE.md ⏸)');
  const res = [['Duplex', { ifc: path.join(ROOT, 'IFC', 'Duplex_ARC.ifc') }], ['Clinic', { db: process.env.RT_CLINIC || path.join(os.homedir(), '.cache', 'dxf2bim', 'db', 'CLINIC2.db') }]];
  for (const [n, src] of res) {
    if (!fs.existsSync(src.ifc || src.db)) { na('RT ' + n, 'resident not on this machine: ' + (src.ifc || src.db)); continue; }
    const r = await resident(n, src); if (r && n === 'Duplex') await secondLap(r);
  }
  finish();
})().catch(e => { console.error('FATAL', e); fails++; say('§FATAL ' + (e && e.stack || e)); finish(); });
function finish() {
  fs.mkdirSync(path.join(__dirname, 'logs'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'logs', 'witness_roundtrip_closed.log'), lines.join('\n') + '\n');
  say(`§RESULT judged=${judged} fails=${fails} inconclusive=${inconc} ${fails ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE'}`); process.exit(fails ? 1 : judged ? 0 : 2);
}
