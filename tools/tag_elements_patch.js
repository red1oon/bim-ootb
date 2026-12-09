#!/usr/bin/env node
// ⚠ DO NOT REMOVE — tag_elements_patch.js: QR / NFC / RFID tags as model elements (prompts/NLP_GUIDED_CATEGORIES.md "Item 3b"; spec (f) "TAGS AS MODEL ELEMENTS").
//   Witness: viewer/tests/witness_tags.js (W-TAGS). READ ITS LOG after every run; the exit code is not evidence.
// Writes (or replaces) the block `-- §TAG_ELEMENTS BEGIN … END` at the end of buildings/patches/<db>.sql. The block is idempotent (DELETE guid GLOB 'BIMTAG_*', then INSERT),
//   applied at load by the viewer's self-heal loader (viewer/scene.js A._applyPendingPatch). Never a binary DB commit (CLAUDE.md DB CHANGES).
// The data decides where a tag goes (NL rule 4); nothing is placed at an invented spot:
//   NFC_TAG on every IfcDoor the viewer draws (a federated duplicate hidden by viewer/dup_shell.js gets none) · QR_TAG on every bin (IfcBuildingElementProxy whose guid is ALL digits = its locator id; IFC GUIDs that merely start with a digit are not bins) · RFID_TAG at a gate / door of a
//   warehouse model — none when the model has none (logged with the reason).
// Position = a verb over the marked element's own transform (tagPoint below): on the face of its thin horizontal axis, z = its centre z.
// RUN: node tools/tag_elements_patch.js buildings/HHS_Office_Federated_extracted.db [--mut tagOffMark] [--out <file>]   (default out: buildings/patches/<db>.sql)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');

const MARKER = 0.15, HASH = 'BIMTAG_MARKER_150';
const KIND = { NFC: { obj: 'NFC_TAG', rgba: '0.20,0.60,1.00,1.000' }, QR: { obj: 'QR_TAG', rgba: '0.95,0.95,0.95,1.000' } };

// the tag's point on the marked element (IFC metres). el = { cx, cy, cz, bx, by }; toward = { x, y } | null (a bin: its aisle strip centre).
//   door (toward null): the thin horizontal axis (bx < by -> x, else y), + side.  bin: the axis toward `toward` with the larger |delta| (tie -> x), its sign.
function tagPoint(el, toward) {
  let axis, sign = 1;
  if (toward) { const dx = toward.x - el.cx, dy = toward.y - el.cy; axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'; sign = (axis === 'x' ? dx : dy) < 0 ? -1 : 1; }
  else axis = el.bx <= el.by ? 'x' : 'y';
  const off = (axis === 'x' ? el.bx : el.by) / 2 + MARKER / 2;
  return { x: el.cx + (axis === 'x' ? sign * off : 0), y: el.cy + (axis === 'y' ? sign * off : 0), z: el.cz, axis, sign };
}

// a cube of side s centred on 0: the WHBOX layout (24 vertices, one quad per face, 36 uint32 indices)
function cubeBlobs(s) {
  const h = s / 2, F = [[[-h,-h,-h],[h,-h,-h],[h,-h,h],[-h,-h,h]], [[h,h,-h],[-h,h,-h],[-h,h,h],[h,h,h]], [[-h,h,-h],[-h,-h,-h],[-h,-h,h],[-h,h,h]],
    [[h,-h,-h],[h,h,-h],[h,h,h],[h,-h,h]], [[-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h]], [[-h,h,-h],[h,h,-h],[h,-h,-h],[-h,-h,-h]]];
  const v = Buffer.alloc(24 * 12), f = Buffer.alloc(36 * 4); let vi = 0, fi = 0;
  F.forEach((q, k) => { q.forEach(p => { p.forEach(c => { v.writeFloatLE(c, vi); vi += 4; }); }); [0, 1, 2, 0, 2, 3].forEach(t => { f.writeUInt32LE(k * 4 + t, fi); fi += 4; }); });
  return { v, f };
}

const q = s => "'" + String(s == null ? '' : s).replace(/'/g, "''") + "'";
const n = x => (Math.round(x * 1e4) / 1e4).toString();
function rows(db, sql) { const o = cp.execFileSync('sqlite3', ['-readonly', '-separator', '\t', db, sql], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim(); return o ? o.split('\n').map(l => l.split('\t')) : []; }

// the doors the viewer DRAWS: its stream query (viewer/streaming.js, the sync path, verbatim) over the db as the viewer opens it (the shipped patch applied, this block left out), then the
//   viewer's own one-place rule (viewer/dup_shell.js find: one class, one place, one material -> show one; federated models carry the same door twice). A hidden duplicate gets no tag:
//   two tags on one door frame is not a placement, and the one kept marks the door the viewer shows.
function shownDoorGuids(db, patchFile, building) {
  const DupShell = require(path.join(__dirname, '..', 'viewer', 'dup_shell.js'));
  const tmp = path.join(require('os').tmpdir(), 'tagpatch_' + process.pid + '_' + path.basename(db));
  fs.copyFileSync(db, tmp);
  try {
    const pt = fs.existsSync(patchFile) ? fs.readFileSync(patchFile, 'utf8') : '', a = pt.indexOf('-- §TAG_ELEMENTS BEGIN'), b = pt.indexOf('-- §TAG_ELEMENTS END');
    const base = a >= 0 && b > a ? pt.slice(0, a) + pt.slice(pt.indexOf('\n', b) + 1) : pt;
    if (base.trim()) cp.execFileSync('sqlite3', [tmp], { input: base, maxBuffer: 1 << 27 });
    const q = "SELECT m.guid, i.geometry_hash, m.material_rgba, m.discipline, t.center_x, t.center_y, t.center_z, t.rotation_x, t.rotation_y, t.rotation_z, m.storey, m.ifc_class, m.element_name, t.bbox_x, t.bbox_y, t.bbox_z, m.material_name " +
      "FROM elements_meta m JOIN element_instances i ON m.guid = i.guid JOIN element_transforms t ON t.guid = m.guid WHERE m.building = '" + String(building).replace(/'/g, "''") + "' AND i.geometry_hash IS NOT NULL AND m.ifc_class != 'IfcOpeningElement'";
    const num = x => x === '' ? null : +x;
    const R = rows(tmp, q).filter(r => r[11] === 'IfcDoor').map(r => [r[0], r[1], r[2], r[3], num(r[4]), num(r[5]), num(r[6]), num(r[7]), num(r[8]), num(r[9]), r[10], r[11], r[12], num(r[13]), num(r[14]), num(r[15]), r[16] || null]);
    const vcache = {}, vertsOf = h => { if (h in vcache) return vcache[h]; const g = rows(tmp, "SELECT hex(vertices) FROM component_geometries WHERE geometry_hash = '" + String(h).replace(/'/g, "''") + "'"); const buf = g.length && g[0][0] ? Buffer.from(g[0][0], 'hex') : null;
      return (vcache[h] = buf ? new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) : null); };
    const out = DupShell.find(R, vertsOf), shown = new Set(R.filter(r => !out.hidden[r[0]]).map(r => r[0]));
    return { shown, hidden: Object.keys(out.hidden), drawable: R.length };
  } finally { try { fs.unlinkSync(tmp); } catch (e) { /* temp */ } }
}

function build(db, o) {
  o = o || {};
  const meta = "SELECT m.guid, m.element_name, m.storey, m.building, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE ";
  const el = r => ({ guid: r[0], name: String(r[1] || r[0]).replace(/\s*\[.*\]\s*$/, ''), storey: r[2], building: r[3], cx: +r[4], cy: +r[5], cz: +r[6], bx: +r[7], by: +r[8] });
  const allDoors = rows(db, meta + "m.ifc_class = 'IfcDoor' AND t.center_x IS NOT NULL ORDER BY m.guid").map(el);
  const sd = allDoors.length ? shownDoorGuids(db, o.patchFile || path.join(path.dirname(db), 'patches', path.basename(db) + '.sql'), allDoors[0].building) : { shown: new Set(), hidden: [], drawable: 0 };
  const doors = allDoors.filter(d => sd.shown.has(d.guid));
  const bins = rows(db, meta + "m.ifc_class = 'IfcBuildingElementProxy' AND m.guid GLOB '[0-9]*' AND m.guid NOT GLOB '*[^0-9]*' AND t.center_x IS NOT NULL ORDER BY m.guid").map(el);
  const strips = {}; rows(db, "SELECT m.guid, t.center_x, t.center_y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcSlab'").forEach(r => { strips[r[0]] = { x: +r[1], y: +r[2] }; });
  const tags = [];
  doors.forEach(d => { const p = tagPoint(d, null); if (o.mut === 'tagOffMark') { p.x = d.cx + 1; p.y = d.cy; } tags.push({ kind: 'NFC', mark: d, p, guid: 'BIMTAG_NFC_' + d.guid }); });
  bins.forEach(b => { const p = tagPoint(b, strips[b.storey] || null); tags.push({ kind: 'QR', mark: b, p, guid: 'BIMTAG_QR_' + b.guid }); });
  const whyNoRfid = bins.length ? (doors.length ? 'a door-to-gate rule is not defined yet' : 'the warehouse model has no gate or door element') : 'not a warehouse model';
  const cube = cubeBlobs(MARKER), L = [];
  L.push('-- §TAG_ELEMENTS BEGIN (generated by tools/tag_elements_patch.js; re-run replaces this block; prompts/NLP_GUIDED_CATEGORIES.md "Item 3b")');
  L.push('-- ' + path.basename(db) + ': NFC ' + tags.filter(t => t.kind === 'NFC').length + ' (one per IfcDoor the viewer draws; ' + sd.hidden.length + ' duplicate doors hidden by viewer/dup_shell.js get none: ' + sd.hidden.join(',') + ') · QR ' + tags.filter(t => t.kind === 'QR').length + ' (one per bin) · RFID 0 (' + whyNoRfid + ')');
  L.push('CREATE TABLE IF NOT EXISTS element_predefined_type (guid TEXT PRIMARY KEY, predefined_type TEXT NOT NULL);');
  L.push('CREATE TABLE IF NOT EXISTS element_pset_common (guid TEXT, pset TEXT, name TEXT, value TEXT, source TEXT, PRIMARY KEY (guid, pset, name));');
  ['elements_meta', 'element_transforms', 'element_instances', 'element_predefined_type', 'element_pset_common'].forEach(t => L.push('DELETE FROM ' + t + " WHERE guid GLOB 'BIMTAG_*';"));
  L.push("DELETE FROM component_geometries WHERE geometry_hash = '" + HASH + "';");
  if (tags.length) {
    const bld = tags[0].mark.building;
    L.push('INSERT INTO component_geometries (geometry_hash, vertices, faces, building) VALUES (' + q(HASH) + ", X'" + cube.v.toString('hex').toUpperCase() + "', X'" + cube.f.toString('hex').toUpperCase() + "', " + q(bld) + ');');
    tags.forEach(t => {
      const k = KIND[t.kind], m = t.mark;
      L.push('INSERT INTO elements_meta (guid, ifc_class, element_name, storey, discipline, material_name, material_rgba, building) VALUES (' + [q(t.guid), q('IfcCommunicationsAppliance'), q(t.kind + ' tag · ' + m.name), q(m.storey), q('COMM'), q('Tag'), q(k.rgba), q(m.building)].join(', ') + ');');
      L.push('INSERT INTO element_transforms (guid, center_x, center_y, center_z, rotation_x, rotation_y, rotation_z, bbox_x, bbox_y, bbox_z) VALUES (' + [q(t.guid), n(t.p.x), n(t.p.y), n(t.p.z), 0, 0, 0, MARKER, MARKER, MARKER].join(', ') + ');');
      L.push('INSERT INTO element_instances (guid, geometry_hash) VALUES (' + q(t.guid) + ', ' + q(HASH) + ');');
      L.push('INSERT INTO element_predefined_type (guid, predefined_type) VALUES (' + q(t.guid) + ", 'USERDEFINED');");
      const payload = t.kind === 'QR' ? m.guid : t.guid;   // a bin's QR label carries the bin's own id (its locator id, as printed today); an NFC tag carries its OWN guid
      [['ObjectType', k.obj], ['Marks', m.guid], ['Payload', payload]].forEach(pv => L.push('INSERT INTO element_pset_common (guid, pset, name, value, source) VALUES (' + [q(t.guid), q('BIMOOTB_Tag'), q(pv[0]), q(pv[1]), q('tag_elements_patch')].join(', ') + ');'));
    });
  }
  L.push('-- §TAG_ELEMENTS END');
  return { block: L.join('\n') + '\n', tags, whyNoRfid, verts: tags.length ? 24 : 0, doors: doors.length, bins: bins.length, dupHidden: sd.hidden };
}

// put the block at the END of the patch file, replacing an earlier copy (the other blocks are never touched)
function writeBlock(file, block) {
  let s = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const a = s.indexOf('-- §TAG_ELEMENTS BEGIN'), b = s.indexOf('-- §TAG_ELEMENTS END');
  if (a >= 0 && b > a) s = s.slice(0, a) + s.slice(s.indexOf('\n', b) + 1);
  if (s.length && !s.endsWith('\n')) s += '\n';
  fs.writeFileSync(file, s + block);
}

module.exports = { tagPoint, cubeBlobs, build, writeBlock, MARKER, HASH };

if (require.main === module) {
  const argv = process.argv.slice(2), db = argv.find(a => /\.db$/.test(a)), mi = argv.indexOf('--mut'), oi = argv.indexOf('--out');
  if (!db) { console.error('usage: node tools/tag_elements_patch.js buildings/<db> [--mut tagOffMark] [--out <file>]'); process.exit(2); }
  const r = build(db, { mut: mi >= 0 ? argv[mi + 1] : null }), out = oi >= 0 ? argv[oi + 1] : path.join(path.dirname(db), 'patches', path.basename(db) + '.sql');
  writeBlock(out, r.block);
  console.log('§TAG_ELEMENTS db=' + path.basename(db) + ' nfc=' + r.tags.filter(t => t.kind === 'NFC').length + ' dup_hidden=' + r.dupHidden.length + ' qr=' + r.tags.filter(t => t.kind === 'QR').length + ' rfid=0 why_no_rfid="' + r.whyNoRfid + '" verts=' + r.verts + ' (one shared ' + HASH + ') out=' + out);
}
