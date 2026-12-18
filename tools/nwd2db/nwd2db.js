#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC: bim-ootb prompts/NWD_PRIOR_ART.md §NWD-R2 (Witness: W-NWD-R2). Read the § log after EVERY run; exit 0 is not evidence.
// ISSUE: a model's Navisworks file (.nwc / .nwd) reached the Viewer only as JSON; the owner wants it as a SECOND building DB beside the .rvt's.
// WHAT:  NwcIO's IOScene JSON (`nwcio x.nwc --scene x.scene.json`, run through rvtio_nonet.sh) → the Viewer's OWN DB builder
//        (viewer/import_db_builder.js buildImportDBs, loaded unchanged) → one SQLite building DB in the schema the Viewer's IFC import writes.
//        Element = an NWC node with an IfcGuid and >= 1 placed mesh below it; guid = that IfcGuid; the Revit ElementId + the NWC's category facts
//        go to element_psets (pset 'NwcElement'); geometry = every instance under the element, world = R·v + t (IOScene: metres, Z-up), merged,
//        re-centred, FNV-hashed and normal-averaged the way viewer/import_worker.js does; ifc_class from the .rvt DB (same GlobalId, else the
//        category's majority class among matched pairs, else IfcBuildingElementProxy); discipline = import_worker.js's own classifyDisc.
// usage: node tools/nwd2db/nwd2db.js SCENE.json OUT.db [--rvt-db RVT.db] [--scramble]    (--scramble = W-NWD-R2's RED: every GlobalId replaced)
//        SUPPLEMENT (§NWD-R2 SUPPLEMENT): ... --rvt-db RVT.db --supplement --live-ids IDS.txt → ONLY the elements the .rvt DB lacks, live in the current ElemTable, YELLOW + provenance
// No network. Counts only on stdout (private models: never a name, path or value in a committed log).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const NM = [path.join(process.env.HOME || '', 'bim-compiler', 'node_modules'), path.join(ROOT, 'node_modules')].find(p => fs.existsSync(path.join(p, 'sql.js')));
const say = s => console.log(s);

// the Viewer's own code, loaded unchanged (no copy that could drift): the DB builder and the import worker's discipline rule
function loadViewer() {
  const ctx = { console: { log: () => { }, warn: () => { } }, self: {}, importScripts: () => { }, Math, JSON, Date, Object, Array, String, Number, Uint8Array, Float32Array, Int32Array, Uint32Array };
  ctx.window = undefined; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'viewer', 'import_db_builder.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'viewer', 'import_worker.js'), 'utf8'), ctx);
  if (typeof ctx.buildImportDBs !== 'function' || typeof ctx.classifyDisc !== 'function') throw new Error('viewer code did not load');
  ctx.console = console;   // the builder's own § lines are evidence: let them through
  return ctx;
}
function fnv(pos, idx) {   // import_worker.js geomHash: FNV-1a forward over positions+indices bytes, a second pass backward
  const a = new Uint8Array(pos.buffer, pos.byteOffset, pos.byteLength), b = new Uint8Array(idx.buffer, idx.byteOffset, idx.byteLength);
  let h = 0x811c9dc5, h2 = 0x6c62272e;
  for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 0x01000193); }
  for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193); }
  for (let i = b.length - 1; i >= 0; i--) { h2 ^= b[i]; h2 = Math.imul(h2, 0x01000193); }
  for (let i = a.length - 1; i >= 0; i--) { h2 ^= a[i]; h2 = Math.imul(h2, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
function normalsOf(pos, idx, n) {   // import_worker.js: area-weighted vertex normals
  const nr = new Float32Array(pos.length);
  for (let f = 0; f < idx.length; f += 3) {
    const a = idx[f], b = idx[f + 1], c = idx[f + 2]; if (a >= n || b >= n || c >= n) continue;
    const e1x = pos[b * 3] - pos[a * 3], e1y = pos[b * 3 + 1] - pos[a * 3 + 1], e1z = pos[b * 3 + 2] - pos[a * 3 + 2];
    const e2x = pos[c * 3] - pos[a * 3], e2y = pos[c * 3 + 1] - pos[a * 3 + 1], e2z = pos[c * 3 + 2] - pos[a * 3 + 2];
    const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    for (const v of [a, b, c]) { nr[v * 3] += nx; nr[v * 3 + 1] += ny; nr[v * 3 + 2] += nz; }
  }
  for (let v = 0; v < n; v++) { const l = Math.hypot(nr[v * 3], nr[v * 3 + 1], nr[v * 3 + 2]); if (l > 0) { nr[v * 3] /= l; nr[v * 3 + 1] /= l; nr[v * 3 + 2] /= l; } }
  return nr;
}
const txt = v => v == null ? null : (typeof v === 'object' ? (v.Text != null ? v.Text : (v.Number != null ? String(v.Number) : JSON.stringify(v))) : String(v));

async function main() {
  const a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const [scenePath, outPath] = a.filter((x, i) => !x.startsWith('--') && !(i > 0 && (a[i - 1] === '--rvt-db' || a[i - 1] === '--live-ids')));
  if (!scenePath || !outPath) { say('usage: nwd2db.js SCENE.json OUT.db [--rvt-db RVT.db] [--scramble]'); process.exit(2); }
  const scramble = a.includes('--scramble'), rvtPath = opt('--rvt-db'), t0 = Date.now(), supp = a.includes('--supplement'), liveP = opt('--live-ids');
  if (supp && (!rvtPath || !liveP)) { say('§NWD_R2_VERDICT REFUSED reason=supplement_needs_--rvt-db_and_--live-ids'); process.exit(2); }
  const live = supp ? new Set(fs.readFileSync(liveP, 'utf8').split('\n').filter(Boolean)) : null, sup = { already_in_rvt: 0, not_in_current_elemtable: 0, no_element_id: 0, written: 0, by_category: {} };
  const YELLOW = '0.961,0.851,0.039,1.000';   // the lane's YELLOW (rgba(245,217,10)): recovered, unconfirmed
  const SQL = await require(path.join(NM, 'sql.js'))(), V = loadViewer();
  const S = JSON.parse(fs.readFileSync(scenePath, 'utf8'));
  if (S.Kind !== 'ioscene') { say('§NWD_R2_VERDICT REFUSED reason=not_an_ioscene_json'); process.exit(2); }
  const E = new Map(S.Elements.map(e => [e.Id, e])), PS = new Map(S.PropertySets.map(p => [p.Id, p])), G = new Map(S.Geometries.map(g => [g.Id, g]));
  const LV = new Map((S.Levels || []).map(l => [l.Id, l])), MAT = new Map((S.Materials || []).map(m => [m.Id, m]));
  const ownerOf = new Map();
  const owner = id => { if (ownerOf.has(id)) return ownerOf.get(id); let e = E.get(id), o = null; const seen = [id]; while (e) { if (e.IfcGuid) { o = e.Id; break; } if (e.ParentId == null) break; seen.push(e.ParentId); e = E.get(e.ParentId); } seen.forEach(s => ownerOf.set(s, o)); return o; };
  const inst = new Map(); let orphan = 0;
  for (const ins of S.Instances) { const o = owner(ins.ElementId); if (o == null) { orphan++; continue; } (inst.get(o) || inst.set(o, []).get(o)).push(ins); }
  const facts = e => { const f = {}; for (const pid of e.PropertySetIds || []) { const p = PS.get(pid); if (!p || p.Name !== 'Element') continue; for (const q of p.Properties) f[q.Name] = txt(q.Value); } return f; };
  // ifc_class rule (§NWD-R2): the .rvt DB's class for the same GlobalId, else the category's majority class among matched pairs, else the IFC catch-all
  const rvtClass = new Map(), rvtSpaces = new Set();
  if (rvtPath) { const R = new SQL.Database(fs.readFileSync(rvtPath)); const r = R.exec('SELECT guid, ifc_class FROM elements_meta'); (r[0] ? r[0].values : []).forEach(v => rvtClass.set(v[0], v[1]));
    try { const sp = R.exec('SELECT guid FROM ifc_spaces'); (sp[0] ? sp[0].values : []).forEach(v => rvtSpaces.add(v[0])); } catch (e) { } R.close(); }
  // Revit keeps rooms / spaces / areas as SPACES (the Viewer: ifc_spaces), never as building elements: a supplement never writes them as elements
  const SPACE_CATEGORIES = new Set(['Rooms', 'Spaces', 'Areas']), keepSpaces = a.includes('--include-spaces');   // --include-spaces = W-NWD-SUPPLEMENT's RED only
  // Revit's category tree: a railing's top rail / handrail is a sub-category of Railings (Revit: OST_RailingTopRail, OST_RailingHandRail under OST_StairsRailing),
  // so with no matched pair of its own it takes the Railings category's class
  const PARENT_CATEGORY = { 'Top Rails': 'Railings', 'Handrails': 'Railings' };
  const tally = new Map();
  for (const id of inst.keys()) { const e = E.get(id), c = rvtClass.get(e.IfcGuid); if (!c) continue; const t = tally.get(e.Category) || tally.set(e.Category, new Map()).get(e.Category); t.set(c, (t.get(c) || 0) + 1); }
  const byCat = new Map([...tally].map(([cat, t]) => [cat, [...t].sort((x, y) => y[1] - x[1])[0][0]]));
  for (const [c, pc] of Object.entries(PARENT_CATEGORY)) if (!byCat.has(c) && byCat.has(pc)) byCat.set(c, byCat.get(pc));
  const why = { same_guid: 0, category_majority: 0, proxy: 0 };
  const elements = [], transforms = [], geometries = [], psets = [];
  let tris = 0, verts = 0, noGeom = 0;
  const scr = g => g.split('').reverse().join('');   // RED: a different, well-formed 22-char id (reversal is one-to-one: no two elements collide)
  for (const [id, list] of inst) {
    const e = E.get(id), f = facts(e);
    let cls = rvtClass.get(e.IfcGuid), via = cls ? 'same_guid' : null; if (!cls && (cls = byCat.get(e.Category))) via = 'category_majority'; if (!cls) { cls = 'IfcBuildingElementProxy'; via = 'proxy'; }
    const P = [], I = []; let off = 0, rgba = null;
    for (const ins of list) {
      const g = G.get(ins.GeometryId), T = ins.Transform; if (!g || !g.Vertices || !g.Indices || g.Topology) continue;
      const v = g.Vertices, n = v.length / 3;
      for (let k = 0; k < n; k++) { const x = v[k * 3], y = v[k * 3 + 1], z = v[k * 3 + 2]; P.push(T[0] * x + T[3] * y + T[6] * z + T[9], T[1] * x + T[4] * y + T[7] * z + T[10], T[2] * x + T[5] * y + T[8] * z + T[11]); }
      for (const q of g.Indices) I.push(q + off);
      off += n;
      if (!rgba && MAT.get(ins.MaterialId)) { const c = MAT.get(ins.MaterialId).Color; if (c && !(c[0] > 0.99 && c[1] > 0.99 && c[2] > 0.99)) rgba = c.map(x => (+x).toFixed(3)).join(','); }
    }
    if (P.length < 9 || I.length < 3) { noGeom++; continue; }
    if (supp) {   // (after the mesh test: an element with no triangles is counted as not drawable, whatever its ids)   // the overlay: only what the .rvt DB lacks, and only if the element still exists in the current .rvt
      if (rvtClass.has(e.IfcGuid) || rvtSpaces.has(e.IfcGuid)) { sup.already_in_rvt++; continue; }
      if (!keepSpaces && SPACE_CATEGORIES.has(e.Category)) { sup.space_not_element = (sup.space_not_element || 0) + 1; continue; }
      if (!f.Id) { sup.no_element_id++; continue; }
      if (!live.has(String(f.Id))) { sup.not_in_current_elemtable++; continue; }
    }
    const n = P.length / 3; let cx = 0, cy = 0, cz = 0;
    for (let k = 0; k < n; k++) { cx += P[k * 3]; cy += P[k * 3 + 1]; cz += P[k * 3 + 2]; }
    cx /= n; cy /= n; cz /= n;
    const pos = new Float32Array(P.length); let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) { const w = P[k * 3 + j] - [cx, cy, cz][j]; pos[k * 3 + j] = w; if (w < mn[j]) mn[j] = w; if (w > mx[j]) mx[j] = w; }
    why[via]++;
    const idx = new Int32Array(I), hash = fnv(pos, idx), guid = scramble ? scr(e.IfcGuid) : e.IfcGuid;
    const lvl = e.LevelId != null && LV.get(e.LevelId) ? LV.get(e.LevelId).Name : 'Unknown';
    elements.push({ guid, ifcClass: cls, name: f.Name || e.Name, storey: lvl, discipline: V.classifyDisc(cls, null, f.Name || e.Name), material: supp ? YELLOW : (rgba || '') });
    if (supp) { sup.written++; sup.by_category[e.Category] = (sup.by_category[e.Category] || 0) + 1; [['source', 'navisworks_cache'], ['saved_at', ((S.Models || [])[0] || {}).CreatedAt || ''], ['reason', 'not_read_by_the_rvt_reader']].forEach(([k, v]) => psets.push([guid, 'Provenance', k, String(v)])); }
    transforms.push({ guid, cx, cy, cz, rx: 0, ry: 0, rz: 0, bx: mx[0] - mn[0], by: mx[1] - mn[1], bz: mx[2] - mn[2] });
    geometries.push({ guid, geomHash: hash, vertices: pos.buffer, indices: idx.buffer, normals: normalsOf(pos, idx, n).buffer });
    [['ElementId', f.Id], ['Category', e.Category || f.Category], ['CategoryId', f['Category Id']], ['Type', f.Type || e.TypeName], ['Family', f.Family], ['Level', lvl], ['NwcSourceId', e.SourceId]]
      .forEach(([k, v]) => { if (v != null && v !== '') psets.push([guid, 'NwcElement', k, String(v)]); });
    tris += idx.length / 3; verts += n;
  }
  const model = (S.Models && S.Models[0]) || {};
  const meta = { name: 'NWC', filename: path.basename(outPath, '.db'), source_uri: 'nwc:' + (model.Application || '?'), georef: { trueNorthSource: 'default_zero', latLongSource: 'unknown' } };
  const res = V.buildImportDBs(SQL, { meta, elements, transforms, geometries, psets, bomTree: [], relFills: null });
  fs.writeFileSync(outPath, Buffer.from(res.extractedDb));
  const db = new SQL.Database(fs.readFileSync(outPath)), cnt = t => db.exec(`SELECT COUNT(*) FROM ${t}`)[0].values[0][0];
  say(`§NWD_R2_SCENE elements_nodes=${S.Elements.length} with_ifcguid=${S.Elements.filter(e => e.IfcGuid).length} instances=${S.Instances.length} unique_geometries=${S.Geometries.length} orphan_instances=${orphan} source_unit=${model.SourceLengthUnit || '?'} application=${model.Application || '?'}`);
  say(`§NWD_R2_CLASS_RULE rvt_db=${rvtPath ? 'given' : 'none'} same_guid=${why.same_guid} category_majority=${why.category_majority} proxy=${why.proxy} categories_mapped=${byCat.size}`);
  if (supp) say(`§NWD_R2_SUPPLEMENT written=${sup.written} already_in_rvt=${sup.already_in_rvt} refused_not_in_current_elemtable=${sup.not_in_current_elemtable} refused_no_element_id=${sup.no_element_id} spaces_not_elements=${sup.space_not_element || 0} include_spaces=${keepSpaces} live_ids=${live.size} by_category=${JSON.stringify(sup.by_category)} lines_not_drawable=${noGeom}`);
  say(`§NWD_R2_DB elements_meta=${cnt('elements_meta')} element_transforms=${cnt('element_transforms')} element_instances=${cnt('element_instances')} component_geometries=${cnt('component_geometries')} element_psets=${cnt('element_psets')} elements_with_ifcguid_but_no_mesh=${noGeom} verts=${verts} tris=${tris} scramble=${scramble} mb=${(fs.statSync(outPath).size / 1048576).toFixed(1)} secs=${((Date.now() - t0) / 1000).toFixed(1)}`);
}
main().catch(e => { say('§NWD_R2_ERROR ' + (e && e.stack || e)); process.exit(1); });
