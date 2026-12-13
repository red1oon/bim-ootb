#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-ROOM-AREA (prompts/SPEC_DESIGNER_PARITY.md §9b). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a closed drawn wall chain makes no room: nothing in the Modeller writes an IfcSpace, so the export has no rooms and no areas".
 * Real page, empty model, real toolbar + canvas clicks (Wall ▸ Rectangle / Polyline, Slab ▸ Room ▸ Pick walls, Ctrl+Z / Ctrl+Y). Every claim is a
 * number off app state (op rows, the exported file read by IfcOpenShell, the file re-opened by the Modeller's own extractor in node), never pixels.
 * A claim that judged nothing prints INCONCLUSIVE (= not passed). Areas are computed HERE from the walls' own axis rows and t (never from the app).
 *   R1  a 6 × 4 rectangle (t 0.2, h 3) → Room ▸ Pick walls → ONE GEOM_SLAB {kind room, IfcSpace}; area = (a − t)(b − t) ≤1e-9; height = 3 (from the walls)
 *   R2  an L-shaped closed polyline (6 walls) → its room's area = the L's inner face polygon (the axis polygon offset inward by t/2) ≤1e-9
 *   R3  export → 2 IfcSpace, each decomposing the IfcBuilding (IfcRelAggregates), none contained, PredefinedType INTERNAL, Qto_SpaceBaseQuantities
 *       NetFloorArea = R1 / R2 ≤1e-6; IfcOpenShell: 0 schema statements on what §9b writes. Re-opened by ifc_open_db.js (the Modeller's Open, in node):
 *       ifc_spaces holds both rooms by name, each box = its outline's box ≤1e-4
 *   R4  Ctrl+Z → the L room gone (1 row undone), Ctrl+Y back; Pick walls on an open chain → pick-walls-not-closed, 0 rows
 *   PAR incremental = cold replay after each committing step
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_room_area.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { runE2E } = require('./e2e_harness');
const NM = path.join(os.homedir(), 'bim-compiler', 'node_modules'), ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'designer', 'room');
const inc = (t, name, why) => { console.log('§RA INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };
const shoelace = pts => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
// the inner face polygon of a closed CENTRED wall chain: each axis edge offset inward by d, consecutive offset lines intersected
function inner(axis, d) {
  const P = shoelace(axis) < 0 ? axis.slice().reverse() : axis.slice(), n = P.length, L = [];
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], l = Math.hypot(ux, uy), nx = -uy / l, ny = ux / l; L.push({ p: [a[0] + d * nx, a[1] + d * ny], u: [ux / l, uy / l] }); }
  return L.map((li, i) => { const lp = L[(i + n - 1) % n], den = lp.u[0] * li.u[1] - lp.u[1] * li.u[0], s = ((li.p[0] - lp.p[0]) * li.u[1] - (li.p[1] - lp.p[1]) * li.u[0]) / den; return [lp.p[0] + s * lp.u[0], lp.p[1] + s * lp.u[1]]; });
}

runE2E('W-ROOM-AREA', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  fs.mkdirSync(OUT, { recursive: true });
  await pg.evaluate(() => {
    window.__ra = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      rows(n) { const O = window.Bonsai.oplog, gidOf = new Map(O._allGeom().map(o => [o.id, o.gid])); return O._geomOps().slice(n).map(o => ({ id: o.id, op_type: o.op_type, gid: gidOf.get(o.id), p: o.parameters })); },
      len() { return window.Bonsai.oplog.length; },
      active() { return window.Bonsai.oplog._geomOps().map(o => o.id); },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      async parity() { const O = window.Bonsai.oplog, snap = () => { const out = {}; for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue;
          const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
          const k = String(m.userData.featureId), rec = p.count + ',' + h + ',' + (m.visible ? 1 : 0) + ',' + (m.material && m.material.opacity); out[k] = out[k] ? out[k] + '|' + rec : rec; } return out; };
        const inc = snap(); await window.Bonsai.clearKernelCache(); window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
        const full = snap(), keys = new Set(Object.keys(inc).concat(Object.keys(full))), diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k); return { fids: keys.size, ndiff: diff.length, diff: diff.slice(0, 5) }; },
    };
  });
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__ra.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(40); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(220); };
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const DW = () => pg.evaluate(() => window.DesignerWall ? { active: window.DesignerWall.active, tool: window.DesignerWall.tool, mode: window.DesignerWall.mode, kind: window.DesignerWall.kind } : null);
  const toolOn = async (tool) => { const s = await DW(); if (!(s && s.active && s.tool === tool)) { const m = t.slog.length; await t.clickSel('#b-' + tool); await waitLine(/§(WALL|SLAB|ROOF) tool on/, m, 30000); } };
  const setMode = async (m) => { for (let i = 0; i < 6 && (await DW()).mode !== m; i++) { await t.clickSel('#b-wallmode'); await sleep(120); } return (await DW()).mode; };
  const setKind = async (k) => { for (let i = 0; i < 5 && (await DW()).kind !== k; i++) { await t.clickSel('#b-slabkind'); await sleep(120); } return (await DW()).kind; };
  const gesture = async (pts, endKey) => { const n0 = await pg.evaluate(() => window.__ra.len()), mark = t.slog.length;
    for (const p of pts) await click(p[0], p[1], p[2]); if (endKey) await pg.keyboard.press(endKey);
    const l = await waitLine(/^§(SLAB|ROOF|WALL) commit |^§(SLAB|ROOF|WALL)-REFUSE /, mark, 30000); if (l && / commit /.test(l)) await t.foldSettled(mark, 60000);
    return { line: l, rows: await pg.evaluate(n => window.__ra.rows(n), n0), lines: t.slog.slice(mark).filter(x => /^§SLAB/.test(x)) }; };
  const PAR = async (name) => { const r = await pg.evaluate(() => window.__ra.parity()); console.log('§RA PAR ' + name + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' ' + JSON.stringify(r.diff) : ''));
    t.assert('PAR ' + name + ' incremental scene = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' differ'); };
  let RG = null; try { RG = require(path.join(ROOT, 'modeller', 'roof_geom.js')); } catch (e) { RG = null; }
  const T = 0.2;

  // ═════ R1 rectangle ═════
  await toolOn('wall'); await setMode('rect'); await typeIn('#dim-wall-t', String(T)); await typeIn('#dim-wall-h', '3');
  await pg.evaluate(() => window.__ra.plan(8, 3, 26));
  const gW = await gesture([[0, 0], [6, 4]]), w1 = gW.rows.filter(r => r.op_type === 'GEOM_WALL');
  await toolOn('slab'); const kind = await setKind('room');
  if (kind !== 'room') { inc(t, 'R1', 'the Slab tool has no Room kind (main before §9b): kinds cycle without it'); t.assert('R1 Room ▸ Pick walls → ONE GEOM_SLAB kind room (IfcSpace)', false, 'no Room kind'); return; }
  await setMode('pick'); await typeIn('#dim-slab-t', '');
  const ax1 = w1.flatMap(r => r.p.axis.line), A = Math.max(...ax1.map(p => p[0])) - Math.min(...ax1.map(p => p[0])), B = Math.max(...ax1.map(p => p[1])) - Math.min(...ax1.map(p => p[1]));
  const g1 = await gesture([[3, 0, 3]]), r1 = g1.rows.find(r => r.op_type === 'GEOM_SLAB'), want1 = (A - T) * (B - T), a1 = r1 && RG ? Math.abs(RG.area(r1.p.boundary.points)) : null;
  console.log('§RA R1 walls=' + w1.length + ' a×b=' + A + '×' + B + ' ' + (g1.line || '(no line)').slice(0, 200) + ' lines=' + JSON.stringify(g1.lines.map(x => x.slice(0, 140))) + ' row=' + JSON.stringify(r1 && { kind: r1.p.kind, cls: r1.p.ifc_class, t: r1.p.thickness, from: r1.p.boundaryFrom }) + ' area=' + a1 + ' want=' + want1);
  t.assert('R1 Room ▸ Pick walls on the 6 × 4 chain → ONE GEOM_SLAB {kind room, IfcSpace}; area = (a − t)(b − t) = ' + want1.toFixed(6) + ' (≤1e-9); height 3 from the walls',
    w1.length === 4 && g1.rows.length === 1 && !!r1 && r1.p.kind === 'room' && r1.p.ifc_class === 'IfcSpace' && Math.abs(a1 - want1) <= 1e-9 && r1.p.thickness === 3, JSON.stringify({ rows: g1.rows.length, a1, want1, t: r1 && r1.p.thickness }));
  await PAR('R1 room');

  // ═════ R2 L-shaped chain ═════
  await toolOn('wall'); await setMode('polyline'); await typeIn('#dim-wall-t', String(T)); await typeIn('#dim-wall-h', '3');
  await pg.evaluate(() => window.__ra.plan(14, 3, 26));
  const Lpts = [[10, 0], [16, 0], [16, 2], [13, 2], [13, 5], [10, 5], [10, 0]];
  const gL = await gesture(Lpts), wL = gL.rows.filter(r => r.op_type === 'GEOM_WALL');
  await toolOn('slab'); await setKind('room'); await setMode('pick'); await typeIn('#dim-slab-t', '');
  const g2 = await gesture([[14, 0, 3]]), r2 = g2.rows.find(r => r.op_type === 'GEOM_SLAB');
  const axisL = wL.map(r => r.p.axis.line[0]), want2 = Math.abs(shoelace(inner(axisL, T / 2))), a2 = r2 && RG ? Math.abs(RG.area(r2.p.boundary.points)) : null;
  console.log('§RA R2 walls=' + wL.length + ' axis=' + JSON.stringify(axisL) + ' ' + (g2.line || '(no line)').slice(0, 200) + ' area=' + a2 + ' want=' + want2 + ' inner=' + JSON.stringify(inner(axisL, T / 2).map(p => p.map(v => +v.toFixed(6)))));
  t.assert('R2 the L chain\'s room area = its inner face polygon ' + want2.toFixed(6) + ' (≤1e-9)', wL.length === 6 && !!r2 && r2.p.kind === 'room' && Math.abs(a2 - want2) <= 1e-9, JSON.stringify({ walls: wL.length, a2, want2 }));
  await PAR('R2 room');

  // ═════ R3 export + IfcOpenShell + re-open ═════
  if (r1 && r2) {
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const bytes = Buffer.from(ex, 'base64'), f = path.join(OUT, 'R3_rooms.ifc'); fs.writeFileSync(f, bytes);
    const py = cp.spawnSync(require('./pyenv.js'), [path.join(__dirname, 'ifc_spaces.py'), f], { encoding: 'utf8' });
    let j = null; try { j = JSON.parse((py.stdout || '').trim().split('\n').pop()); } catch (e) { j = { error: (py.stderr || '').slice(0, 300) }; }
    console.log('§RA R3 file=' + f + ' bytes=' + bytes.length + ' ifcopenshell=' + JSON.stringify(j).slice(0, 900));
    const sp = j && j.spaces ? j.spaces : [], byName = n => sp.find(s => s.name === n);
    const s1 = byName('Room ' + r1.id), s2 = byName('Room ' + r2.id), qa = s => s && s.qto ? +s.qto.NetFloorArea : NaN;
    t.assert('R3 export: 2 IfcSpace decomposing the IfcBuilding (none contained), INTERNAL, NetFloorArea = ' + want1.toFixed(4) + ' / ' + want2.toFixed(4) + ' (≤1e-6); IfcOpenShell 0 statements on ours',
      sp.length === 2 && !!s1 && !!s2 && [s1, s2].every(s => JSON.stringify(s.decomposes) === '["IfcBuilding"]' && s.contained === 0 && s.predefined === 'INTERNAL') && Math.abs(qa(s1) - want1) <= 1e-6 && Math.abs(qa(s2) - want2) <= 1e-6 && j.statementsOurs === 0,
      JSON.stringify({ n: sp.length, s1, s2, statementsOurs: j && j.statementsOurs, first: j && j.first }));
    // re-open: the Modeller's own Open path (ifc_open_db.js over the shared extractor), in node
    let rows = null, why = null;
    try {
      const initSqlJs = require(path.join(NM, 'sql.js')), WebIFC = require(path.join(NM, 'web-ifc')), Core = require(path.join(ROOT, 'modeller', 'dxf2bim', 'ifc_extract_core.js')), IOD = require(path.join(ROOT, 'modeller', 'ifc_open_db.js'));
      const SQL = await initSqlJs(), api = new WebIFC.IfcAPI(); await api.Init();
      const o = await IOD.open({ WebIFC, ifcApi: api, SQL, Core, bytes: new Uint8Array(bytes), name: 'R3_rooms', log: () => {} });
      const db = o.db || o; const q = db.exec('SELECT name, predefined_type, center_x, center_y, size_x, size_y, size_z FROM ifc_spaces ORDER BY name'); rows = q.length ? q[0].values : [];
    } catch (e) { why = String(e && e.stack || e).split('\n').slice(0, 3).join(' <- '); }
    const box = r => { const p = r.p.boundary.points, xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };
    console.log('§RA R3 re-open ifc_spaces=' + JSON.stringify(rows) + (why ? ' error=' + why : '') + ' want boxes ' + JSON.stringify([box(r1), box(r2)].map(b => b.map(v => +v.toFixed(4)))));
    if (!rows) inc(t, 'R3 re-open', 'the extractor did not run: ' + why);
    else { const ok = [r1, r2].every(r => { const w = rows.find(x => x[0] === 'Room ' + r.id), b = box(r); return w && Math.abs(w[2] - b[0]) <= 1e-4 && Math.abs(w[3] - b[1]) <= 1e-4 && Math.abs(w[4] - b[2]) <= 1e-4 && Math.abs(w[5] - b[3]) <= 1e-4; });
      t.assert('R3 re-opened by the Modeller\'s own extractor: ifc_spaces holds both rooms by name, each box = its outline\'s box (≤1e-4)', rows.length === 2 && ok, JSON.stringify(rows)); }
  } else inc(t, 'R3', 'a room did not commit');

  // ═════ R4 undo / redo / refusal ═════
  { const n0 = await pg.evaluate(() => window.__ra.active().length), m = t.slog.length; await pg.evaluate(() => document.activeElement && document.activeElement.blur());
    await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control'); await waitLine(/§OPLOG (undo|setUndone)/, m, 30000); await t.foldSettled(m, 60000);
    const act = await pg.evaluate(() => window.__ra.active()), gone = r2 && !act.includes(r2.id), mesh0 = r2 ? await pg.evaluate(f => !!window.__ra.mesh(f), r2.id) : null;
    const m2 = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyY'); await pg.keyboard.up('Control'); await waitLine(/§OPLOG (redo|setUndone)/, m2, 30000); await t.foldSettled(m2, 60000);
    const back = r2 ? (await pg.evaluate(() => window.__ra.active())).includes(r2.id) : false;
    console.log('§RA R4 undo active ' + n0 + ' → ' + act.length + ' room gone=' + gone + ' mesh=' + mesh0 + ' redo back=' + back);
    t.assert('R4 Ctrl+Z removes the L room (1 row, its mesh gone); Ctrl+Y brings it back', gone && act.length === n0 - 1 && mesh0 === false && back, JSON.stringify({ n0, n1: act.length, mesh0, back }));
    await PAR('R4 undo/redo'); }
  { await toolOn('wall'); await setMode('line'); await pg.evaluate(() => window.__ra.plan(22, 3, 26));
    await gesture([[20, 0], [26, 0]]);
    await toolOn('slab'); await setKind('room'); await setMode('pick');
    const g = await gesture([[23, 0, 3]]);
    console.log('§RA R4 open chain ' + (g.line || '(no line)').slice(0, 200) + ' rows=' + g.rows.length);
    t.assert('R4 Pick walls on an open chain → pick-walls-not-closed, 0 rows', !!g.line && /^§SLAB-REFUSE reason=pick-walls-not-closed /.test(g.line) && g.rows.length === 0, (g.line || '').slice(0, 160)); }
  t.slog.filter(l => /^§SLAB|§ROOM|§IFC.*(SPATIAL|SLAB-EXPORT)/.test(l)).forEach(l => console.log('  app: ' + l.slice(0, 260)));
}, { protocolTimeout: 900000 });
