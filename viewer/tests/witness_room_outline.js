#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-ROOM-OUTLINE (prompts/IMPORT_KEEPS_IFCSPACE.md §ROOM-OUTLINE, 2026-12-18). READ THE LOG; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: a Revit model opened in the Viewer had its rooms marked "overly": the import kept each IfcSpace as a box
//   (an L-shaped room covered its neighbours), and the Find panel never showed the file's rooms at all — it compiled its own from walls
//   (measured on a private team set: 127 compiled rooms against the file's 67). Owner: real rooms with their real outlines, injected rooms
//   only where no real room is, and "searching for rooms and path between will work too".
//   R1  outlines kept on >= 95 % of the IfcSpaces whose profile is a polyline (the denominator counted from the IFC TEXT, not the import)
//   R1b each outline's area = its STEP profile's own area (shoelace on the profile points; placements are rigid, so area-invariant) within 1 %
//   R2  outline area <= box area for every room; strictly smaller (< 99 %) for the non-rectangular ones (counted)
//   R3  the mark the Find panel draws (common/room_outline.js threeGeometry, the builder nf_room.js calls, real THREE) has a floor area equal
//       to the outline's, not the box's; R3b nf_room.js really draws through it (shell + selected mark)
//   R4  back-compat: a DB whose ifc_spaces has no outline_json materialises box rooms; roomContains gives the old rect answer at 2,000 points
//   R5  REAL ROOMS WIN: compiled RM_ rooms in the DB (a copy saved after a needle run) that overlap a real outline by > 0.5 m² after load = 0;
//       room_graph corridor injections overlapping a real outline by > 0.5 m² = 0 (gap fillers counted)
//   S1  every real room is in the Room-lens list source and the Path picker, found by its number and by its long name (count / ALL rooms)
//   S2  room pairs (same-storey, and cross-storey when there are several storeys): routed / tried; first and last route point inside the
//       room OUTLINE; doors on the route; illegal (off-floor) samples on same-storey legs, by the graph's own chordIllegalCount
//   S3  the same pairs on the box-only DB (before): routed, endpoint-inside-outline rate — the gain as a number
//   RED (each must FAIL its check): box-only import -> R1 / R3; no gap filter -> R5 (RM_ overlap > 0); box endpoint check -> accepts a point
//       the outline rejects (S2 can fail)
// RUN: node viewer/tests/witness_room_outline.js <file.ifc|file.rvt> ...   (NODE_MODULES=<dir with web-ifc + sql.js>; KEEP_DIR=<dir> keeps the built DBs)
//   PRIVATE files: the log prints counts only, never a room name or number.
// VERDICT: §W_RO_VERDICT PASS|FAIL|INCONCLUSIVE checks=<n> fail=<n>
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { Buffer } = require('buffer');
const NM = process.env.NODE_MODULES || path.join(os.homedir(), 'bim-compiler', 'node_modules');
const WebIFC = require(path.join(NM, 'web-ifc/web-ifc-api-node.js'));
const _init = WebIFC.IfcAPI.prototype.Init; WebIFC.IfcAPI.prototype.Init = function () { return _init.call(this); };
const initSqlJs = require(path.join(NM, 'sql.js/dist/sql-wasm.js'));
const VIEWER = path.join(__dirname, '..'), COMMON = path.join(VIEWER, '..', 'common');
const RO = require(path.join(COMMON, 'room_outline.js'));
const RG = require(path.join(COMMON, 'room_graph.js'));
const WORKER = fs.readFileSync(path.join(VIEWER, 'import_worker.js'), 'utf8');
const BUILDER = fs.readFileSync(path.join(VIEWER, 'import_db_builder.js'), 'utf8');
let fails = 0, checks = 0, judgedFiles = 0, redS2 = 0;
const ck = (id, ok, d) => { checks++; if (!ok) fails++; console.log('§W_RO ' + (ok ? 'PASS' : 'FAIL') + ' ' + id + (d ? ' — ' + d : '')); return ok; };
const red = (id, failedAsWanted, d) => { checks++; if (!failedAsWanted) fails++; console.log('§W_RO ' + (failedAsWanted ? 'PASS' : 'FAIL') + ' RED ' + id + ' (must fail) — ' + d); };
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : 'n/a';
const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
const silent = { log() {}, warn() {}, error() {} };

function runWorker(file, buf, withOutline) {
  return new Promise((resolve) => {
    const logs = [], self = { IfcStoreyOf: require(path.join(COMMON, 'ifc_storey_of.js')), GeorefFrame: require(path.join(COMMON, 'georef_frame.js')) };
    if (withOutline) self.RoomOutline = RO;   // the browser worker importScripts ../common/room_outline.js; withOutline=false = the old, box-only import
    const con = { log: (...a) => logs.push(a.join(' ')), warn: (...a) => logs.push(a.join(' ')), error: (...a) => logs.push(a.join(' ')) };
    const ctx = { self, WebIFC, console: con, importScripts: () => {}, URL, Blob, TextDecoder, TextEncoder, setTimeout, Math, JSON, Date, Float32Array, Float64Array, Int32Array, Uint8Array, Uint32Array, Uint16Array, ArrayBuffer, Map, Set, Promise, atob: (s) => Buffer.from(s, 'base64').toString('binary') };
    self.postMessage = (m) => { if (m.type === 'done' || m.type === 'error') resolve({ msg: m, logs }); };
    vm.createContext(ctx); vm.runInContext(WORKER, ctx, { filename: 'import_worker.js' });
    self.onmessage({ data: { arrayBuffer: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), filename: path.basename(file) } });
  });
}
function build(SQL, data) {
  const ctx = { console: silent, Uint8Array, Float32Array, Uint32Array, Math, JSON, Date };
  vm.createContext(ctx); vm.runInContext(BUILDER, ctx, { filename: 'import_db_builder.js' });
  const out = ctx.buildImportDBs(SQL, data);
  return new Uint8Array(out.metaDb || out.extractedDb);
}
const Q = db => (sql, a) => { const r = db.exec(sql, a || []); return r.length ? r[0].values : []; };

// the IFC text oracle: each IfcSpace's Body extrusion profile (polyline points, voids) and its own area, in metres
function profileOracle(text) {
  const keep = /^(IFCSPACE|IFCPRODUCTDEFINITIONSHAPE|IFCSHAPEREPRESENTATION|IFCEXTRUDEDAREASOLID|IFCARBITRARYCLOSEDPROFILEDEF|IFCARBITRARYPROFILEDEFWITHVOIDS|IFCPOLYLINE|IFCCARTESIANPOINT|IFCSIUNIT|IFCUNITASSIGNMENT|IFCCONVERSIONBASEDUNIT|IFCMEASUREWITHUNIT|IFCAXIS2PLACEMENT3D|IFCDIRECTION)$/;
  const E = new Map(), re = /^#(\d+)\s*=\s*([A-Z0-9]+)\((.*)\);\s*$/gm; let m;
  while ((m = re.exec(text))) if (keep.test(m[2])) E.set(+m[1], [m[2], m[3]]);
  const refs = s => (s.match(/#\d+/g) || []).map(x => +x.slice(1));
  // the project's length unit = the LENGTHUNIT named by IfcUnitAssignment (a file may carry several IfcSIUnit lines)
  const PFX = { MILLI: 0.001, CENTI: 0.01, DECI: 0.1, KILO: 1000 };
  const unitScale = id => { const u = E.get(id); if (!u) return null;
    if (u[0] === 'IFCSIUNIT') { const p = (u[1].match(/\.LENGTHUNIT\.,\.(\w+)\./) || [])[1]; return p ? (PFX[p] || 1) : 1; }
    if (u[0] === 'IFCCONVERSIONBASEDUNIT') { const mw = E.get(refs(u[1]).pop()); if (!mw) return null; const v = +((mw[1].match(/\(([-\d.E+]+)\)/i) || [])[1]); const base = unitScale(refs(mw[1]).pop()); return v * (base || 1); }
    return null; };
  let scale = 1;
  for (const [, v] of E) if (v[0] === 'IFCUNITASSIGNMENT') refs(v[1]).forEach(r => { const u = E.get(r); if (u && /\.LENGTHUNIT\./.test(u[1])) { const sc = unitScale(r); if (sc) scale = sc; } });
  const pts = id => { const p = E.get(id); if (!p || p[0] !== 'IFCPOLYLINE') return null;
    return refs(p[1]).map(r => { const c = E.get(r); if (!c) return null; const n = c[1].replace(/[()]/g, '').split(',').map(Number); return [n[0] * scale, n[1] * scale]; }).filter(Boolean); };
  const sa = L => { let s = 0; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); };
  const out = {};
  for (const [, v] of E) {
    if (v[0] !== 'IFCSPACE') continue;
    const guid = (v[1].match(/^'([^']*)'/) || [])[1]; if (!guid) continue;
    const o = { polyline: false, area: null, loops: 0 };
    const pds = refs(v[1]).map(r => E.get(r)).filter(x => x && x[0] === 'IFCPRODUCTDEFINITIONSHAPE');
    const bodies = [];
    pds.forEach(pd => refs(pd[1]).map(r => E.get(r)).filter(x => x && x[0] === 'IFCSHAPEREPRESENTATION' && /'Body'/.test(x[1]))
      .forEach(sr => refs(sr[1]).map(r => E.get(r)).filter(x => x && x[0] === 'IFCEXTRUDEDAREASOLID').forEach(ex => bodies.push(ex))));
    // a FOOTPRINT profile only: the extrusion runs along z and its placement keeps z up (an attic wedge extruded sideways has a
    // vertical cross-section as its profile, not its floor — measured on the public Duplex: 2 rooms; the outline is then the floor)
    const vert = ex => { const r = refs(ex[1]), ax = E.get(r[1]), dir = E.get(r[2]);
      const zUp = d => !d || /^\(\s*-?0\.?0*\s*,\s*-?0\.?0*\s*,\s*-?1\.?0*\s*\)$/.test(d[1].trim());
      return zUp(dir) && (!ax || refs(ax[1]).length < 2 || zUp(E.get(refs(ax[1])[1]))); };
    if (bodies.length === 1 && vert(bodies[0])) {
      const pr = E.get(refs(bodies[0][1])[0]);
      if (pr && (pr[0] === 'IFCARBITRARYCLOSEDPROFILEDEF' || pr[0] === 'IFCARBITRARYPROFILEDEFWITHVOIDS')) {
        const cs = refs(pr[1]), outer = pts(cs[0]), inner = cs.slice(1).map(pts);
        if (outer && inner.every(Boolean)) { o.polyline = true; o.loops = 1 + inner.length; o.area = sa(outer) - inner.reduce((s, L) => s + sa(L), 0); }
      }
    }
    out[guid] = o;
  }
  return out;
}

async function rvtToIfc(file) {
  const lib = path.join(VIEWER, 'lib', 'rvt-0.29.0'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w-ro-rvt-'));
  fs.copyFileSync(path.join(lib, 'rvt.js'), path.join(tmp, 'rvt.mjs'));
  const m = await import(path.join(tmp, 'rvt.mjs'));
  m.initSync({ module: fs.readFileSync(path.join(lib, 'rvt_bg.wasm')) });
  const r = m.openRvtBytesWithDiagnosticsMode(new Uint8Array(fs.readFileSync(file)), 'scaffold');
  const ifc = m.modelToIfcStep(r.model); fs.rmSync(tmp, { recursive: true, force: true });
  return ifc;
}
async function loadThree() {
  const tmp = path.join(os.tmpdir(), 'w_room_outline_three_' + process.pid + '.mjs');
  fs.copyFileSync(path.join(VIEWER, 'lib', 'three.core.min.js'), tmp);
  try { return await import(tmp); } finally { fs.rmSync(tmp, { force: true }); }
}
// a DB without the column (a DB imported before §ROOM-OUTLINE)
function dropOutlineColumn(db) {
  db.run('CREATE TABLE _s AS SELECT guid, name, long_name, storey, object_type, predefined_type, center_x, center_y, center_z, size_x, size_y, size_z FROM ifc_spaces');
  db.run('DROP TABLE ifc_spaces'); db.run('ALTER TABLE _s RENAME TO ifc_spaces');
}
function graphOf(SQL, bytes, withRaster) {
  const db = new SQL.Database(bytes), q = Q(db), lines = [];
  RO.materialise(db, l => lines.push(l));
  let g = RG.buildGraph(q, { log: l => lines.push(l) });
  if (withRaster) {
    try {
      const SB = require(path.join(COMMON, 'storey_raster_build.js')), RealG = require(path.join(VIEWER, '..', 'modeller', 'real_geometry.js'));
      const gi = RealG.buildGeometryIndex(db, db), built = SB.buildAll(q, gi, g, () => {});
      db.run('CREATE TABLE IF NOT EXISTS storey_walkable_raster (storey TEXT PRIMARY KEY, res REAL, x0 REAL, y0 REAL, cols INTEGER, rows INTEGER, bits BLOB)');
      built.forEach(e => db.run(SB.rasterToSql(e.raster)));
      lines.push('§W_RO_RASTER storeys=' + built.length);
      g = RG.buildGraph(q, { log: l => lines.push(l) });
    } catch (e) { lines.push('§W_RO_RASTER_ERR ' + e.message); }
  }
  return { db, q, g, lines };
}

(async () => {
  const SQL = await initSqlJs();
  const files = process.argv.slice(2);
  if (!files.length) { console.log('§W_RO_VERDICT INCONCLUSIVE no files named'); process.exit(2); }
  const THREE = await loadThree();
  for (let fi = 0; fi < files.length; fi++) {
    const f = files[fi], tag = 'file' + (fi + 1);
    const text = /\.rvt$/i.test(f) ? await rvtToIfc(f) : fs.readFileSync(f, 'latin1');
    const buf = Buffer.from(text, 'latin1');
    const oracle = profileOracle(text), guids = Object.keys(oracle);
    console.log('§W_RO_FILE ' + tag + ' ext=' + path.extname(f) + ' spaces_in_text=' + guids.length + ' polyline_profiles=' + guids.filter(g => oracle[g].polyline).length + ' with_voids=' + guids.filter(g => oracle[g].loops > 1).length);
    if (!guids.length) { console.log('§W_RO ' + tag + ' INCONCLUSIVE no IfcSpace in this file'); continue; }
    judgedFiles++;
    const nw = await runWorker(f, buf, true);
    if (nw.msg.type === 'error') { ck(tag + ' worker', false, nw.msg.message); continue; }
    nw.logs.filter(l => /§IMPORT_SPACES /.test(l)).forEach(l => console.log('  ' + l.replace(/file=\S+/, 'file=' + tag)));
    const bytesNew = build(SQL, nw.msg);
    const ow = await runWorker(f, buf, false), bytesOld0 = build(SQL, ow.msg);
    const dbN = new SQL.Database(bytesNew), qN = Q(dbN);
    const rows = qN('SELECT guid, center_x, center_y, size_x, size_y, outline_json, name, long_name FROM ifc_spaces WHERE size_x > 0');
    const ol = {}; rows.forEach(r => { const o = RO.parse(r[5]); if (o) ol[r[0]] = o; });
    // R1
    const polyG = guids.filter(g => oracle[g].polyline), kept = polyG.filter(g => ol[g]).length;
    ck(tag + ' R1 outlines kept', polyG.length > 0 && kept / polyG.length >= 0.95, 'kept ' + kept + ' / ' + polyG.length + ' polyline-profile rooms (' + pct(kept, polyG.length) + '); rooms box-only ' + (rows.length - Object.keys(ol).length) + ' of ' + rows.length);
    // R1b
    let aJ = 0, aBad = 0, aMax = 0;
    polyG.forEach(g => { if (!ol[g] || !(oracle[g].area > 0)) return; aJ++; const e = Math.abs(RO.area(ol[g]) - oracle[g].area) / oracle[g].area; aMax = Math.max(aMax, e); if (e > 0.01) aBad++; });
    ck(tag + ' R1b outline area = STEP profile area', aJ > 0 && aBad === 0, 'judged ' + aJ + ', off by > 1 %: ' + aBad + ', worst ' + (100 * aMax).toFixed(3) + '%');
    // R2
    let over = 0, nonRect = 0; const ratios = [];
    rows.forEach(r => { const o = ol[r[0]]; if (!o) return; const a = RO.area(o), b = r[3] * r[4]; ratios.push(a / b); if (a > b * 1.001) over++; if (a < 0.99 * b) nonRect++; });   // 1.001: the outline points are rounded to mm (measured worst +0.037 %)
    ck(tag + ' R2 outline area <= box area', ratios.length > 0 && over === 0, 'rooms ' + ratios.length + ', larger than their box ' + over + ', non-rectangular (< 99 % of box) ' + nonRect + ', median outline/box ' + median(ratios).toFixed(3) + ', median over non-rectangular ' + median(ratios.filter(x => x < 0.99)).toFixed(3) + ', box area total ' + rows.reduce((s, r) => s + r[3] * r[4], 0).toFixed(0) + ' m² vs outline total ' + Object.keys(ol).reduce((s, g) => s + RO.area(ol[g]), 0).toFixed(0) + ' m²');
    // R3: the drawn mark
    const off = { x: rows[0][1], y: rows[0][2], z: 0 }, toThree = (x, y, z) => ({ x: x - off.x, y: z - off.z, z: -(y - off.y) });
    let r3J = 0, r3Bad = 0;
    rows.forEach(r => {
      const o = ol[r[0]]; if (!o || RO.area(o) >= 0.99 * r[3] * r[4]) return;
      const geo = RO.threeGeometry(THREE, o, toThree), p = geo.attributes.position.array; let ymin = Infinity, fa = 0;
      for (let i = 1; i < p.length; i += 3) ymin = Math.min(ymin, p[i]);
      for (let i = 0; i < p.length; i += 9) {
        if (Math.abs(p[i + 1] - ymin) > 1e-4 || Math.abs(p[i + 4] - ymin) > 1e-4 || Math.abs(p[i + 7] - ymin) > 1e-4) continue;
        fa += Math.abs((p[i + 3] - p[i]) * (p[i + 8] - p[i + 2]) - (p[i + 6] - p[i]) * (p[i + 5] - p[i + 2])) / 2;
      }
      r3J++; const a = RO.area(o), b = r[3] * r[4];
      if (Math.abs(fa - a) > 0.01 * a || Math.abs(fa - b) < 0.005 * b) r3Bad++;
      geo.dispose();
    });
    ck(tag + ' R3 drawn mark floor area = outline, not box', r3J > 0 && r3Bad === 0, 'non-rectangular rooms drawn ' + r3J + ', floor area off the outline or equal to the box: ' + r3Bad);
    if (fi === 0) {
      const nf = fs.readFileSync(path.join(VIEWER, 'nf_room.js'), 'utf8');
      const wired = /RO\.threeGeometry\(THREE, outline, A\.ifc2three\)/.test(nf) && /var geo = _roomGeometry\(center, size, outline\)/.test(nf) && /var boxGeo = _roomGeometry\(center, size, _ol\)/.test(nf) && /_drawRoomShell\(v\.center, v\.size, [^)]*, v\.outline\)/.test(nf);
      ck('R3b nf_room.js draws the room map shell and the selected mark through RoomOutline.threeGeometry', wired, wired ? 'shell + selected mark' : 'a draw site does not pass the outline');
      const ls = fs.readFileSync(path.join(VIEWER, 'streaming.js'), 'utf8').match(/RoomOutline\.materialise\(A\.db\)/g) || [];
      ck('R3c both DB load paths make the record real rooms', ls.length === 2, 'streaming.js call sites ' + ls.length);
    }
    // RED R1 / R3: the old, box-only import
    const dbO = new SQL.Database(bytesOld0), oldOl = Q(dbO)('SELECT COUNT(*) FROM ifc_spaces WHERE outline_json IS NOT NULL')[0][0];
    red(tag + ' box-only import keeps outlines (R1/R3)', oldOl === 0 && polyG.length > 0, 'outlines ' + oldOl + ' of ' + polyG.length + ' — R1 ' + (oldOl / polyG.length >= 0.95 ? 'would pass' : 'fails') + ', R3 has no outline to draw');
    // R4 back-compat
    const dbB = new SQL.Database(bytesOld0); dropOutlineColumn(dbB);
    const bLines = []; const bRes = RO.materialise(dbB, l => bLines.push(l));
    let sameAns = 0, diff = 0;
    const bx = Q(dbB)('SELECT center_x, center_y, size_x, size_y FROM ifc_spaces WHERE size_x > 0');
    for (let i = 0; i < 2000; i++) {
      const r = bx[i % bx.length], x = r[0] + (((i * 7919) % 1000) / 1000 - 0.5) * r[2] * 1.4, y = r[1] + (((i * 104729) % 1000) / 1000 - 0.5) * r[3] * 1.4;
      const room = { rects: [{ x0: r[0] - r[2] / 2, x1: r[0] + r[2] / 2, y0: r[1] - r[3] / 2, y1: r[1] + r[3] / 2 }] };
      const old = x >= room.rects[0].x0 && x <= room.rects[0].x1 && y >= room.rects[0].y0 && y <= room.rects[0].y1;
      if (RO.roomContains(room, x, y) === old) sameAns++; else diff++;
    }
    ck(tag + ' R4 no outline column = box rooms, old containment answer', bRes.real === bx.length && bRes.outlined === 0 && diff === 0, (bLines[0] || '') + ' | containment same ' + sameAns + ' differ ' + diff);
    // R5 REAL ROOMS WIN — a DB that carries compiled RM_ rooms (the needle ran and its copy was saved)
    const RW = require(path.join(VIEWER, 'lib', 'room_walker.js'));
    const dbW = new SQL.Database(bytesNew), _cl = console.log; console.log = () => {}; let wres; try { wres = RW.walk(dbW, { write: true }); } finally { console.log = _cl; }
    // a real room: its footprint and its height (z0..z1); "covers" = the same floor (heights overlap by > 0.1 m) AND > 0.5 m² of plan overlap
    const zr = {}; qN('SELECT guid, center_z, size_z FROM ifc_spaces').forEach(r => { zr[r[0]] = [r[1] - r[2] / 2, r[1] + r[2] / 2]; });
    const real = rows.map(r => ({ guid: r[0], outline: ol[r[0]], z0: zr[r[0]][0], z1: zr[r[0]][1], rects: [{ x0: r[1] - r[3] / 2, x1: r[1] + r[3] / 2, y0: r[2] - r[4] / 2, y1: r[2] + r[4] / 2 }] }));
    const zOv = (a0, a1, R) => Math.min(a1, R.z1) - Math.max(a0, R.z0) > 0.1;
    const rmOver = db => { const s = {}; Q(db)("SELECT COALESCE(room_guid, guid), center_x, center_y, size_x, size_y, center_z, size_z FROM spatial_structure WHERE type='IfcSpace' AND guid LIKE 'RM\\_%' ESCAPE '\\'").forEach(r => {
      const rc = { x0: r[1] - r[3] / 2, x1: r[1] + r[3] / 2, y0: r[2] - r[4] / 2, y1: r[2] + r[4] / 2 }, z0 = r[5] - (r[6] || 0) / 2, z1 = r[5] + (r[6] || 0) / 2;
      if (real.some(R => zOv(z0, z1, R) && RO.roomRectOverlap(R, rc) > RO.OVERLAP_M2)) s[r[0]] = 1; }); return Object.keys(s).length; };
    const rmAll = db => Q(db)("SELECT COUNT(DISTINCT COALESCE(room_guid, guid)) FROM spatial_structure WHERE type='IfcSpace' AND guid LIKE 'RM\\_%' ESCAPE '\\'")[0][0];
    const preOver = rmOver(dbW), preAll = rmAll(dbW);
    const wl = []; RO.materialise(dbW, l => wl.push(l));
    const postOver = rmOver(dbW), postAll = rmAll(dbW);
    console.log('  ' + wl[0]);
    red(tag + ' no gap filter: injected rooms over real rooms', preOver > 0, 'walker rooms ' + (wres && wres.roomsWritten) + ', of them over a real outline > 0.5 m²: ' + preOver + ' (this is what the Find panel drew before)');
    ck(tag + ' R5a injected RM_ rooms over a real outline after load', postOver === 0, 'over ' + postOver + ', gap-filling RM_ rooms kept ' + postAll + ' of ' + preAll);
    const GN = graphOf(SQL, bytesNew, true), GB = graphOf(SQL, (() => { const d = new SQL.Database(bytesOld0); dropOutlineColumn(d); return d.export(); })(), true);
    const corr = g => g.nodes.filter(n => /^CORRIDOR_ROOM::/.test(n.guid));
    const corrOver = g => corr(g).filter(n => (n.rects || []).some(rc => real.some(R => (g.nodesByGuid[n.guid] && GN.g.nodes.some(m => m.guid === R.guid && m.storey === n.storey)) && RO.roomRectOverlap(R, rc) > RO.OVERLAP_M2))).length;   // same storey as the real room
    GN.lines.filter(l => /§ROOM_GRAPH_OUTLINES|§ROOM_GRAPH_SPACES|§W_RO_RASTER/.test(l)).forEach(l => console.log('  ' + l));
    ck(tag + ' R5b room_graph corridor injections over a real outline', corrOver(GN.g) === 0, 'corridor rooms injected ' + corr(GN.g).length + ' (box guard, before: ' + corr(GB.g).length + '), over a real outline: ' + corrOver(GN.g));
    // S1 search: the Room-lens list source (nf_trees.js query) and the Path picker (graph.nodes)
    const list = GN.q("SELECT s.guid, s.name, p.name FROM spatial_structure s LEFT JOIN spatial_structure p ON p.guid = s.parent_guid WHERE s.type='IfcSpace' AND s.center_x IS NOT NULL");
    const picker = {}; GN.g.nodes.forEach(n => { picker[n.guid] = (n.name + ' · ' + (n.label || n.name)).toLowerCase(); });
    let byNum = 0, byName = 0, inPick = 0, named = 0, pickNum = 0;
    const find = (term, g) => { const t = String(term).toLowerCase(); return list.filter(r => String(r[1] || '').toLowerCase().indexOf(t) >= 0).some(r => r[0] === g); };
    rows.forEach(r => { if (r[6] && find(r[6], r[0])) byNum++; if (r[7]) { named++; if (find(r[7], r[0])) byName++; } if (picker[r[0]]) { inPick++; if (r[6] && picker[r[0]].indexOf(String(r[6]).toLowerCase()) >= 0) pickNum++; } });
    const beforeList = (() => { const d = new SQL.Database(bytesNew); console.log = () => {}; try { RW.walk(d, { write: true }); } finally { console.log = _cl; }
      const s = new Set(Q(d)("SELECT guid FROM spatial_structure WHERE type='IfcSpace'").map(x => x[0])); return rows.filter(r => s.has(r[0])).length; })();
    ck(tag + ' S1 every real room found by number and by name', byNum === rows.length && byName === named && inPick === rows.length,
      'by number ' + byNum + '/' + rows.length + ', by long name ' + byName + '/' + named + ', in the Path picker ' + inPick + '/' + rows.length + ' (number in its label ' + pickNum + '); before this change the Room lens listed ' + beforeList + ' of them (it listed compiled rooms only)');
    // S2 / S3 paths
    const realSet = new Set(rows.map(r => r[0]));
    const nodesN = GN.g.nodes.filter(n => realSet.has(n.guid) && !n.sealed).sort((a, b) => a.guid < b.guid ? -1 : 1);
    const same = [], cross = [];
    for (let i = 0; i < nodesN.length; i++) for (let j = i + 1; j < nodesN.length; j++) (nodesN[i].storey === nodesN[j].storey ? same : cross).push([nodesN[i].guid, nodesN[j].guid]);
    const pick = (a, cap) => a.length <= cap ? a : Array.from({ length: cap }, (_, k) => a[Math.floor(k * a.length / cap)]);
    const pairs = pick(same, 300).concat(pick(cross, 100));
    const judge = (G, label) => {
      let routed = 0, endIn = 0, endBoxOnly = 0, doors = 0, legs = 0, illegalLegs = 0, illegalSamples = 0;
      pairs.forEach(([a, b]) => {
        let r = null; try { r = RG.shortestPath(G.g, a, b); } catch (e) { r = null; }
        if (!r || !r.polyline || r.polyline.length < 1) return;
        routed++; doors += (r.doors || []).length;
        const p0 = r.polyline[0], p1 = r.polyline[r.polyline.length - 1];
        const inA = ol[a] ? RO.contains(ol[a], p0.x, p0.y) : true, inB = ol[b] ? RO.contains(ol[b], p1.x, p1.y) : true;
        if (inA && inB) endIn++;
        const na = G.g.nodesByGuid[a], nb = G.g.nodesByGuid[b];
        if (na.storey === nb.storey) for (let k = 0; k + 1 < r.polyline.length; k++) {
          const u = r.polyline[k], v = r.polyline[k + 1]; legs++;
          const c = RG.chordIllegalCount(G.g, na.storey, u.x, u.y, v.x, v.y); if (c > 0) { illegalLegs++; illegalSamples += c; }
        }
      });
      console.log('§W_RO_PATHS ' + tag + ' ' + label + ' pairs=' + pairs.length + ' (same-storey ' + pick(same, 300).length + ' of ' + same.length + ', cross-storey ' + pick(cross, 100).length + ' of ' + cross.length + ') routed=' + routed +
        ' endpointsInsideOutline=' + endIn + '/' + routed + ' doorsOnRoutes=' + doors + ' sameStoreyLegs=' + legs + ' illegalLegs=' + illegalLegs + ' illegalSamples=' + illegalSamples);
      return { routed, endIn };
    };
    const SN = judge(GN, 'after'), SB = judge(GB, 'before(box)');
    ck(tag + ' S2 routes between real rooms start and end inside the real outlines', pairs.length > 0 && SN.routed > 0 && SN.endIn === SN.routed,
      'routed ' + SN.routed + '/' + pairs.length + ', endpoints inside ' + SN.endIn + '/' + SN.routed);
    console.log('§W_RO_GAIN ' + tag + ' S3 before(box rooms): routed ' + SB.routed + '/' + pairs.length + ', endpoints inside the outline ' + SB.endIn + '/' + SB.routed + ' (' + pct(SB.endIn, SB.routed) + ') -> after: routed ' + SN.routed + '/' + pairs.length + ', inside ' + SN.endIn + '/' + SN.routed + ' (' + pct(SN.endIn, SN.routed) + ')');
    // RED S2: the box endpoint check accepts a point the outline rejects
    let boxYesOutlineNo = 0;   // summed over every named file: the RED below is judged once, at the end
    GB.g.nodes.forEach(n => { const o = ol[n.guid]; if (!o || !n.rects || !n.rects.length) return; const rc = n.rects[0];
      if (n.cx >= rc.x0 && n.cx <= rc.x1 && n.cy >= rc.y0 && n.cy <= rc.y1 && !RO.contains(o, n.cx, n.cy)) boxYesOutlineNo++; });
    console.log('§W_RO_RED_S2 ' + tag + ' box-room route points the box accepts and the outline rejects: ' + boxYesOutlineNo); redS2 += boxYesOutlineNo;
    if (process.env.KEEP_DIR) { fs.writeFileSync(path.join(process.env.KEEP_DIR, tag + '_outline.db'), Buffer.from(bytesNew)); console.log('  §KEEP_DB ' + tag + '_outline.db'); }
    [dbN, dbO, dbB, dbW, GN.db, GB.db].forEach(d => d.close());
  }
  if (judgedFiles) red('box endpoint check over all files (S2 can fail)', redS2 > 0, 'route points a box-only check accepts and the real outline rejects: ' + redS2);
  if (!judgedFiles) { console.log('§W_RO_VERDICT INCONCLUSIVE no named file holds an IfcSpace'); process.exit(2); }
  console.log('§W_RO_VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' checks=' + checks + ' fail=' + fails + ' files=' + judgedFiles);
  process.exit(fails ? 1 : 0);
})();
