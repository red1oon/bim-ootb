#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/**
 * harvest_library.js: writes the Palette's shipped library (modeller/library/palette_library.json) from the admitted models (prompts/SPEC_PALETTE_LIBRARY.md §2, §2a — Witness: W-PALETTE-LIBRARY).
 * It runs the page's own "Add this model's types" (designer_palette.js addModelTypes) in node over each admitted model, one process per model, and keeps every entry that can be used. An entry that
 * cannot is listed under `left` with its reason, never mended. The file holds no date: the same inputs give the same bytes (each source carries the sha of its database and patch); git tells when.
 *   node modeller/tools/harvest_library.js            write the file
 *   node modeller/tools/harvest_library.js --check    harvest again and compare with the shipped file: §PALETTE-HARVEST ... verdict=PASS | FAIL
 */
'use strict';
/* global Buffer */
const cp = require('child_process'), crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path'), DictSave = require('../../common/dict_save.js');
const MOD = path.join(__dirname, '..'), OUT = path.join(MOD, 'library', 'palette_library.json'), T = '§PALETTE-HARVEST ';
// admitted by the owner (SPEC §2.1, §2a). Terminal is admitted too but states no types: it is asked, and says so.
const SOURCES = [['Duplex', 'common sample model'], ['SampleHouse', 'common sample model'], ['Hospital', 'common sample model, standard build-ups'], ['Terminal', 'own team work']];
// the source IFC of each, for what the served database does not hold: how its doors open (SPEC_REVIT_LENS.md §12.1). The Hospital's is too large for the repo: HARVEST_IFC=<folder that holds it>
const IFC = { Duplex: path.join(MOD, '..', 'IFC', 'Duplex_ARC.ifc'), SampleHouse: path.join(MOD, '..', 'IFC', 'SampleHouse_ARC.ifc'), Hospital: path.join(process.env.HARVEST_IFC || path.join(os.homedir(), 'bim-compiler', 'internal', 'UNMERGED'), 'Hospital_IFC4_ARC.ifc') };
const NOTICE = 'Harvested from sample models for reuse. If you hold rights in any entry and object, tell us at github.com/red1oon/bim-ootb/issues and we replace it.';
// a name that carries a project, a firm or a person is left out for review (SPEC §2.3): job numbers, "copy", initials in brackets, mail and web addresses
const PECULIAR = [/\b[A-Z]{0,3}\d{5,}\b/, /@|www\.|https?:/i, /\bcopy\b|\btest\b|\btemp\b|\bdelete\b|do not use/i, /\((?:[A-Z]{2,3})\)$/];
// made for one project, not a common part (the owner's rule, SPEC §0): reviewed by hand 2026-12-30, by name
const ONE_PROJECT = [/^ED Nurse Station/, /^Front Entry Info Desk$/, /Donor Wall$/, /Water Wall$/];
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

function memoryIdb() {   // the calls the palette makes, no more
  const m = new Map(), later = f => setTimeout(f, 0), os = { getAll: () => ({ result: [...m.values()] }), put: e => { m.set(e.key, e); return {}; } };
  const db = { objectStoreNames: { contains: () => true }, close() { }, transaction: () => { const t = { objectStore: () => os }; later(() => t.oncomplete()); return t; } };
  return { open: () => { const r = { result: db }; later(() => r.onsuccess()); return r; } };
}
/** The doors of the source IFC and how they open, put into the opened database as the table the browser's Open makes (door_operation), by the extractor's own reader. @returns {Promise<{file, sha, doors, stated} | null>} null: the file is not here. */
async function doorSwings(key, db) {
  const file = IFC[key]; if (!file || !fs.existsSync(file)) return null;
  const Core = require('../dxf2bim/ifc_extract_core.js'), bytes = fs.readFileSync(file), api = await window.Bonsai.ifc._init(), W = window.WebIFC, m = api.OpenModel(new Uint8Array(bytes), { COORDINATE_TO_ORIGIN: false }), ids = api.GetLineIDsWithType(m, W.IFCDOOR), els = [];
  for (let i = 0; i < ids.size(); i++) els.push({ guid: api.GetLine(m, ids.get(i)).GlobalId.value, expressID: ids.get(i), ifcClass: 'IfcDoor' });
  const R = Core.readDoorOps(api, m, W, els, Core.placementReader(api, m, W), Core.fileLengthScale(api, m, W), [0, 0, 0], () => {}); api.CloseModel(m);
  db.run('CREATE TABLE door_operation (guid TEXT PRIMARY KEY, operation_type TEXT, source TEXT, x_axis TEXT, y_axis TEXT, z_axis TEXT, origin TEXT, overall_width REAL, overall_height REAL)');
  R.rows.forEach(r => DictSave.insert(db, 'door_operation', { guid: r.guid, operation_type: r.op, source: r.source, x_axis: r.x, y_axis: r.y, z_axis: r.z, origin: r.o, overall_width: r.w, overall_height: r.h }));
  return { file: path.basename(file), sha: sha(bytes).slice(0, 16), doors: els.length, stated: R.rows.filter(r => !/NOTDEFINED|USERDEFINED/.test(r.op)).length };
}
// a door opens across the wall it stands in: a swing that does not says the two files do not stand in one frame, and is not taken
function acrossItsWall(e) {
  const S = e.record && e.record.params.swing; if (!S) return true;
  const h = e.record.hostBox, a = ((e.record.params.placement || {}).rot || 0) * Math.PI / 180, y = [Math.cos(a) * S.y_axis[0] - Math.sin(a) * S.y_axis[1], Math.sin(a) * S.y_axis[0] + Math.cos(a) * S.y_axis[1]];
  return Math.abs(y[h[1] - h[0] < h[3] - h[2] ? 0 : 1]) > 0.999;
}
async function one(key) {
  const P = await require('../tests/node_page.js').page({ also: ['host_hole.js', 'designer_palette.js'] }), w = window, op = await P.openResident(key);
  if (!op) return { why: 'served geometry not found' };
  const geo = fs.readFileSync(await P.geoFile(key));
  globalThis.indexedDB = memoryIdb(); w.OpenBuildingDb.get = async () => op.db; w.__dwGeoBuf = geo;
  const swing = await doorSwings(key, op.db); w.OpenBuildingDb.now = () => op.db; await w.Bonsai.flipLib();
  const r = await w.DesignerPalette.addModelTypes(); if (!r.ok) return { why: r.reason };
  const all = w.DesignerPalette.cached(); all.forEach(e => { if (!acrossItsWall(e)) { delete e.record.params.swing; e.swing = null; swing.notAcross = (swing.notAcross || 0) + 1; } });
  const good = oneShapeEach(all.filter(e => !e.greyed));
  return { swing, merged: good.merged, mirrored: good.mirrored, entries: good.entries.concat(all.filter(e => e.greyed)).map(e => { const c = Object.assign({}, e); delete c.added; delete c.origin; if (c.mesh) c.mesh = Object.assign({}, c.mesh, { v: b64(c.mesh.v), f: b64(c.mesh.f) }); return c; }) };
}
// the points of an entry's mesh: a door's turned so that its wall runs across x, its box centred on 0; a loose part's about the middle of its points (it stands at any angle)
function shapePoints(e) {
  const v = e.mesh.v, R = e.record, h = R.hostBox, a = (((R.params.placement || {}).rot || 0) + (h && h[1] - h[0] > h[3] - h[2] ? 90 : 0)) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), o = [], b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9], m = [0, 0, 0];
  for (let i = 0; i < v.length; i += 3) { const p = [c * v[i] - s * v[i + 1], s * v[i] + c * v[i + 1], v[i + 2]]; o.push(p); p.forEach((x, k) => { m[k] += x; b[2 * k] = Math.min(b[2 * k], x); b[2 * k + 1] = Math.max(b[2 * k + 1], x); }); }
  const mid = k => e.free && k < 2 ? m[k] / o.length : (b[2 * k] + b[2 * k + 1]) / 2;
  return { area: (b[1] - b[0]) * (b[3] - b[2]), p: o.map(q => q.map((x, k) => x - mid(k))) };
}
// the turns to try: a door the same way or from behind; a loose part every angle that brings one of B's points onto A's outermost one
function turnsOf(e, P0, Q0) {
  const T = a => { const c = Math.cos(a), s = Math.sin(a); return p => [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]]; }; if (!e.free) return [T(0), T(Math.PI)];
  const r = p => Math.hypot(p[0], p[1]), top = P0.reduce((m, p) => r(p) > r(m) ? p : m), seen = {};
  Q0.forEach(p => { if (Math.abs(r(p) - r(top)) < 3e-3 && Math.abs(p[2] - top[2]) < 3e-3) { const a = Math.atan2(top[1], top[0]) - Math.atan2(p[1], p[0]); seen[Math.round(a * 1e3)] = a; } }); return Object.values(seen).map(T);
}
// every point of A has a point of B within 3 mm, B seen through f, and the other way round
function sameShape(P0, Q0, f) {
  const near = (P, Q) => { const g = new Set(), C = 3e-3, id = (x, y, z) => x + ',' + y + ',' + z; Q.forEach(q => g.add(id(...q.map(v => Math.round(v / C))))); return P.every(p => { const c = p.map(v => Math.round(v / C)); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) if (g.has(id(c[0] + i, c[1] + j, c[2] + k))) return true; return false; }); };
  const T = Q0.map(f); return near(P0, T) && near(T, P0);
}
// one entry per shape: a file writes a type for each way a door faces. The same part turned round is one entry (the commonest stays, the counts are summed); its mirror image is kept as the other hand.
function oneShapeEach(entries) {
  const out = [], flip = p => [-p[0], p[1], p[2]]; let merged = 0, mirrored = 0;
  entries.slice().sort((a, b) => b.n - a.n || (a.key < b.key ? -1 : 1)).forEach(e => {
    if (!e.mesh) { out.push(e); return; }
    const P = shapePoints(e), twins = out.filter(o => o.mesh && o.cls === e.cls && o.name === e.name && o.family === e.family && o._p.p.length === P.p.length), like = (o, B) => turnsOf(e, o._p.p, B).some(f => sameShape(o._p.p, B, f)), hit = twins.find(o => like(o, P.p));
    if (hit) {   // the loose part that stands squarest is the one kept: it lands square
      merged++; const n = hit.n + e.n; if (e.free && P.area < hit._p.area - 1e-4) { if (hit.hand) e.hand = hit.hand; e._p = P; e.n = n; out[out.indexOf(hit)] = e; } else hit.n = n; return;
    }
    if (twins.some(o => like(o, P.p.map(flip)))) { e.hand = 'other'; mirrored++; }
    e._p = P; out.push(e);
  });
  out.forEach(e => { delete e._p; }); return { entries: out, merged, mirrored };
}
// harvest() → { text, sha, rows: the log's counts }
async function harvest() {
  const got = {}, kept = []; await Promise.all(SOURCES.map(([key]) => new Promise(res => cp.execFile(process.execPath, [__filename, '--one', key], { encoding: 'utf8', maxBuffer: 1 << 29, timeout: 300000 }, (e, so, se) => { const m = /\n@@(.*)\n/.exec(so || ''); got[key] = m ? JSON.parse(m[1]) : { why: 'run failed: ' + String(se || e).slice(-300), broken: true }; res(); }))));
  const by = {}, left = [], sources = [], was = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { sources: [], entries: [] };
  SOURCES.forEach(([model, basis]) => {
    const g = got[model]; if (g.broken) throw new Error(model + ' ' + g.why);
    const pf = path.join(MOD, 'patches', model + '_ARC.db.sql'), src = { model, basis, input: sha(Buffer.concat([fs.readFileSync(path.join(MOD, model + '_ARC.db')), fs.readFileSync(pf)])).slice(0, 16), entries: 0 }; sources.push(src);
    if (!g.entries) { src.why = g.why; return; }
    src.sameShape = g.merged; src.mirrored = g.mirrored;
    const doors = g.entries.filter(e => e.cls === 'IfcDoorType'); src.swing = g.swing;
    if (!g.swing) { const old = was.sources.find(s => s.model === model); src.swing = (old && old.swing) || null; kept.push(model); doors.forEach(e => { const o = was.entries.find(x => x.key === e.key); if (o && o.swing && e.record) { e.swing = o.swing; e.record.params.swing = o.record.params.swing; } }); }
    g.entries.sort((a, b) => a.key < b.key ? -1 : 1).forEach(e => {
      const label = (e.family ? e.family + ': ' : '') + e.name, odd = PECULIAR.find(r => r.test(label)), own = ONE_PROJECT.find(r => r.test(e.name));
      if (e.greyed || odd || own) { left.push({ model, cls: e.cls, name: label, reason: e.greyed || (own ? 'made-for-one-project' : 'name-to-review'), why: e.greyed ? e.why : own ? 'not a common part' : String(odd) }); return; }
      if (by[e.key]) { (by[e.key].source.also = by[e.key].source.also || []).push(model); return; }
      e.source.basis = basis; by[e.key] = e; src.entries++;
    });
  });
  const entries = Object.keys(by).sort().map(k => by[k]), text = '{"notice":' + JSON.stringify(NOTICE) + ',\n"sources":' + JSON.stringify(sources) + ',\n"left":[\n' + left.map(l => JSON.stringify(l)).join(',\n') + '],\n"entries":[\n' + entries.map(e => JSON.stringify(e)).join(',\n') + ']}\n';
  return { text, sha: sha(text), entries, left, sources, kept };
}
module.exports = { harvest, OUT, sha, IFC };
if (require.main === module) {
  if (process.argv[2] === '--one') one(process.argv[3]).then(o => process.stdout.write('\n@@' + JSON.stringify(o) + '\n', () => process.exit(0))).catch(e => { console.error(e && e.stack || e); process.exit(1); });
  else harvest().then(h => {
    const n = {}, why = {}; h.entries.forEach(e => { n[e.cls] = (n[e.cls] || 0) + 1; }); h.left.forEach(l => { why[l.reason] = (why[l.reason] || 0) + 1; });
    h.left.forEach(l => console.log(T + 'left out ' + l.model + ' ' + l.cls + ' "' + l.name + '" ' + l.reason + ': ' + l.why));
    h.sources.forEach(s => console.log(T + 'source ' + s.model + ' entries=' + s.entries + (s.why ? ' (' + s.why + ')' : ' same shape merged=' + s.sameShape + ' mirrored kept=' + s.mirrored)));
    const D = h.entries.filter(e => e.cls === 'IfcDoorType'); console.log(T + 'doors=' + D.length + ' swing stated by the source=' + D.filter(e => e.swing).length + ' ' + JSON.stringify(D.reduce((o, e) => { const k = e.swing || 'none'; o[k] = (o[k] || 0) + 1; return o; }, {})) + ' ' + h.sources.map(s => s.model + '=' + JSON.stringify(s.swing || null)).join(' ') + (h.kept.length ? ' NOT READ AGAIN, source IFC not here, kept from the shipped file: ' + h.kept.join(',') : ''));
    const check = process.argv.includes('--check'), same = check && fs.existsSync(OUT) && sha(fs.readFileSync(OUT)) === h.sha; if (!check) fs.writeFileSync(OUT, h.text);
    console.log(T + 'entries=' + h.entries.length + ' byClass=' + JSON.stringify(n) + ' left=' + h.left.length + ' ' + JSON.stringify(why) + ' bytes=' + h.text.length + ' sha=' + h.sha.slice(0, 16) + (check ? ' verdict=' + (same ? 'PASS' : 'FAIL') : ' written=' + path.relative(process.cwd(), OUT)));
    process.exit(check && !same ? 1 : 0);
  }).catch(e => { console.error(T + 'FAILED ' + (e && e.stack || e)); process.exit(1); });
}
