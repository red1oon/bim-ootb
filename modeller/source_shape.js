// ⚠ DO NOT REMOVE — §EXPORT-SHAPE (prompts/MODELLER_EXPORT_ROUNDTRIP.md "C10 BUILD SPEC", its parent named there). Witness: W-EXPORT-ROUNDTRIP C10. Read the log after every run.
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// source_shape.js — an opened element leaves the export with the shape its SOURCE file stated (an extrusion stays an extrusion), never a recipe guessed back from triangles.
// OPEN (capture, writeTables): the raw lines of each element's 'Body' representation, copied verbatim, + its world placement, from the extractor's own placement() and length rule.
// EXPORT (load, writer): those lines are written into the export model with new ids; a representation context is remapped to the export's own. Dual export: worker, page, node witness.
// Log tags: §SRC-SHAPE (open), §IFC-SRC-SHAPE (export, written by bonsai_ifc.js).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../common/dict_save.js'));
  else root.SourceShape = factory(root.DictSave);   // the page and the open worker load common/dict_save.js first
})(typeof self !== 'undefined' ? self : this, function (DictSave) {
  'use strict';
  var CTX = { IFCGEOMETRICREPRESENTATIONCONTEXT: 1, IFCGEOMETRICREPRESENTATIONSUBCONTEXT: 1 };
  function refsOf(args, out) {   // every {type:5, value:id} inside a raw argument list (nested lists included)
    (args || []).forEach(function (a) { if (Array.isArray(a)) refsOf(a, out); else if (a && a.type === 5 && a.value) out.push(a.value); });
    return out;
  }
  // Compact text for a stored argument list (the raw JSON is ~5 x the STEP text): a ref -> its id (a number); a {type, value} leaf -> "<type><s|n>:<value>"; a list stays a list; anything else stays as it was.
  function pack(args) { return (args || []).map(function (a) {
    if (Array.isArray(a)) return pack(a);
    if (a && typeof a === 'object' && a.type === 5 && typeof a.value === 'number') return a.value;
    if (a && typeof a === 'object' && Object.keys(a).length === 2 && 'type' in a && 'value' in a && (typeof a.value === 'string' || typeof a.value === 'number')) return a.type + (typeof a.value === 'string' ? 's:' : 'n:') + a.value;
    return a; }); }
  function unpack(args) { return (args || []).map(function (a) {
    if (Array.isArray(a)) return unpack(a);
    if (typeof a === 'number') return { type: 5, value: a };
    if (typeof a === 'string') { var i = a.indexOf(':'), k = a.charAt(i - 1), t = +a.slice(0, i - 1), v = a.slice(i + 1); return { type: t, value: k === 'n' ? +v : v }; }
    return a; }); }
  function remap(args, map) { return (args || []).map(function (a) { return Array.isArray(a) ? remap(a, map) : (a && a.type === 5 && a.value ? { type: 5, value: map(a.value) } : a); }); }

  // capture(m): m = the extractor's hook argument { api, modelID, WebIFC, elements, placement, uScale, georefOffset, log } → { lines: Map(id -> {type, args}), rows: [], stats }; args = the packed text writeTables stores: web-ifc's object tree held for every line needs ~10 x the memory (9.7 GB on a 566 MB file)
  function capture(m) {
    var t0 = Date.now(), api = m.api, mid = m.modelID, W = m.WebIFC, lines = new Map(), ctxType = {}, rows = [], why = {};
    Object.keys(CTX).forEach(function (k) { if (W[k] != null) ctxType[W[k]] = 1; });
    var raw = function (id) { try { return api.GetRawLineData(mid, id); } catch (e) { return null; } };
    var styledBy = new Map(), sids = api.GetLineIDsWithType(mid, W.IFCSTYLEDITEM);   // IfcStyledItem points AT its item: index it once, item -> styled items
    for (var i = 0; i < sids.size(); i++) { var s = raw(sids.get(i)), it = s && s.arguments[0] && s.arguments[0].type === 5 ? s.arguments[0].value : null; if (it) (styledBy.get(it) || styledBy.set(it, []).get(it)).push(s.ID); }
    var keep = function (start) {   // the closure of one root: every line reachable through refs, contexts excluded (remapped at export); a line keeps the ids of the IfcStyledItems that point at it (st)
      var stack = [start];
      while (stack.length) { var id = stack.pop(); if (lines.has(id)) continue; var r = raw(id); if (!r) continue;
        if (ctxType[r.type]) { lines.set(id, { type: r.type, ctx: 1 }); continue; }
        var st = styledBy.get(id) || null;
        lines.set(id, { type: r.type, args: JSON.stringify(pack(r.arguments)), st: st }); refsOf(r.arguments, []).forEach(function (x) { if (!lines.has(x)) stack.push(x); });
        (st || []).forEach(function (sid) { if (!lines.has(sid)) stack.push(sid); }); }
    };
    // the source's plane-angle unit (a trimmed arc's parameters, a revolve's angle are in it): kept verbatim, so the export can state the same unit instead of radians
    var angleUnit = null;
    try { var pj = api.GetLineIDsWithType(mid, W.IFCPROJECT); if (pj.size()) { var P0 = raw(pj.get(0)), ua = P0 && P0.arguments[8] && P0.arguments[8].type === 5 ? raw(P0.arguments[8].value) : null;
      refsOf(ua ? ua.arguments : [], []).forEach(function (u) { var r = raw(u); if (r && r.arguments && r.arguments[1] && r.arguments[1].value === 'PLANEANGLEUNIT' && angleUnit == null) { angleUnit = u; keep(u); } }); } } catch (eU) { angleUnit = null; }
    var S = m.uScale, off = m.georefOffset || [0, 0, 0];
    m.elements.forEach(function (el) {
      if (el.ifcClass === 'IfcSpace') return;   // a room is never exported as a product (the open rule drops it too)
      var why1 = null;
      try {
        var p = api.GetLine(mid, el.expressID), rep = p && p.Representation ? p.Representation.value : null;
        if (!rep) why1 = 'noRepresentation';
        else if (S == null) why1 = 'noUnit';
        else {
          var pds = raw(rep), body = null;
          refsOf(pds ? [pds.arguments[2]] : [], []).forEach(function (sr) { var a = raw(sr); if (!body && a && a.arguments[1] && a.arguments[1].value === 'Body') body = sr; });
          if (!body) why1 = 'noBody';
          else {
            var pl = p.ObjectPlacement ? m.placement(p.ObjectPlacement.value, 0) : null;
            if (!pl) why1 = 'noPlacement';
            else {
              keep(body);
              rows.push({ guid: el.guid, cls: el.ifcClass, body: body, o: pl.o.map(function (c, k) { return c * S - off[k]; }), x: pl.x, z: pl.z, scale: S });
            }
          }
        }
      } catch (e) { why1 = 'error'; }
      if (why1) why[why1] = (why[why1] || 0) + 1;
    });
    var bytes = 0; lines.forEach(function (l, id) { bytes += 12 + (l.args ? l.args.length : 0) + (l.st ? 8 * l.st.length : 0); });
    var stats = { angleUnit: angleUnit, elements: rows.length, lines: lines.size, bytes: bytes, refused: why, ms: Date.now() - t0 };
    if (m.log) m.log('§SRC-SHAPE elements=' + rows.length + ' lines=' + lines.size + ' bytes=' + bytes + ' (' + (rows.length ? Math.round(bytes / rows.length) : 0) + ' per element) refused=' + JSON.stringify(why) + ' angleUnitLine=' + angleUnit + ' ms=' + stats.ms);
    return { lines: lines, rows: rows, angleUnit: angleUnit, stats: stats };
  }

  // writeTables(db, cap): db = a sql.js Database (the building DB). Two tables; never in IfcOpenDb.ELEMENT_TABLES, so the openings' rows stay.
  function writeTables(db, cap) {
    db.run('CREATE TABLE IF NOT EXISTS source_shape_line (id INTEGER PRIMARY KEY, type INTEGER, ctx INTEGER, args TEXT, st TEXT)');
    db.run('CREATE TABLE IF NOT EXISTS element_source_shape (guid TEXT PRIMARY KEY, ifc_class TEXT, body INTEGER, ox REAL, oy REAL, oz REAL, xx REAL, xy REAL, xz REAL, zx REAL, zy REAL, zz REAL, scale REAL)');
    db.run('CREATE TABLE IF NOT EXISTS source_shape_meta (key TEXT PRIMARY KEY, value TEXT)');
    db.run('BEGIN');
    if (cap.angleUnit != null) db.run("INSERT OR REPLACE INTO source_shape_meta VALUES ('angle_unit', ?)", [String(cap.angleUnit)]);
    var a = DictSave.prepare(db, 'replace', 'source_shape_line', ['id', 'type', 'ctx', 'args', 'st']);
    cap.lines.forEach(function (l, id) { a.run([id, l.type, l.ctx ? 1 : 0, l.args || null, l.st ? JSON.stringify(l.st) : null]); }); a.free();
    var b = DictSave.prepare(db, 'replace', 'element_source_shape', ['guid', 'ifc_class', 'body', 'ox', 'oy', 'oz', 'xx', 'xy', 'xz', 'zx', 'zy', 'zz', 'scale']);
    cap.rows.forEach(function (r) { b.run([r.guid, r.cls, r.body, r.o[0], r.o[1], r.o[2], r.x[0], r.x[1], r.x[2], r.z[0], r.z[1], r.z[2], r.scale]); }); b.free();
    db.run('COMMIT');
  }

  // load(db): the opened building DB → { byGuid, lines, bbox, openingsOf(hostGuid) } or null when the DB holds no source shapes (a resident, a .db open: today's export stays as it is)
  function load(db) {
    var q = function (sql) { try { var r = db.exec(sql); return r.length ? r[0].values : []; } catch (e) { return null; } };
    var rs = q('SELECT guid, ifc_class, body, ox, oy, oz, xx, xy, xz, zx, zy, zz, scale FROM element_source_shape');
    if (!rs || !rs.length) return null;
    var byGuid = {}, lines = new Map(), bbox = {}, openings = {};
    rs.forEach(function (v) { byGuid[v[0]] = { guid: v[0], cls: v[1], body: v[2], o: [v[3], v[4], v[5]], x: [v[6], v[7], v[8]], z: [v[9], v[10], v[11]], scale: v[12] }; });
    (q('SELECT id, type, ctx, args, st FROM source_shape_line') || []).forEach(function (v) { lines.set(v[0], { type: v[1], ctx: !!v[2], args: v[3] ? unpack(JSON.parse(v[3])) : null, st: v[4] ? JSON.parse(v[4]) : null }); });
    (q('SELECT guid, minX, minY, minZ, maxX, maxY, maxZ FROM element_world_bbox') || []).forEach(function (v) { bbox[v[0]] = v.slice(1); });
    (q('SELECT opening_guid, host_guid, filling_guid FROM rel_fills_host') || []).forEach(function (v) { (openings[v[1]] = openings[v[1]] || []).push({ opening: v[0], filling: v[2] }); });
    var au = q("SELECT value FROM source_shape_meta WHERE key='angle_unit'"), angleUnit = au && au.length ? +au[0][0] : null;
    return { angleUnit: angleUnit, byGuid: byGuid, lines: lines, bbox: bbox, openingsOf: function (h) { return openings[h] || []; } };
  }

  // writer(api, mID, T, ctxEntity, store) → { rep(row) -> IfcShapeRepresentation entity (written), placement(row) -> IfcLocalPlacement entity }
  // Raw lines are written once per export (a shared IfcRepresentationMap stays shared); contexts map to the export's context.
  // A stored line is written through web-ifc's OWN object model (FromRawLineData -> WriteLine), never as raw wire data: the wire form differs between web-ifc builds of the same
  // version (measured 2026-12-11 on 0.0.77: the node build's raw writer takes a real as text, the page's bundled build throws on any {type, value} leaf), the object model does not.
  // REAL (4) and INTEGER (10) leaves as numbers: GetRawLineData returns them as text, and the page's bundled web-ifc throws on a text measure when it is written
  // (measured 2026-12-11, 0.0.77: "Cannot read properties of undefined (reading 'name')"). A typed select value {type:2, typecode} is numeric when web-ifc's OWN class for
  // that typecode says so (an instance's .type is 4 or 10): read from its schema, never a hand list. Number(text) parses the file's own digits.
  var NUMERIC = { 4: 1, 10: 1 };
  function numericOf(api, T) {
    var cls = {}, memo = {};
    Object.keys(T.IFC4 || {}).forEach(function (k) { cls[k.toUpperCase()] = T.IFC4[k]; });
    return function (tc) { if (tc in memo) return memo[tc]; var r = false;
      try { var C = cls[String(api.GetNameFromTypeCode(tc)).toUpperCase()]; if (typeof C === 'function') { var o = new C('1'); r = !!NUMERIC[o.type]; } } catch (e) { r = false; }
      return (memo[tc] = r); };
  }
  function numbers(args, isNum) { return (args || []).map(function (a) {
    if (Array.isArray(a)) return numbers(a, isNum);
    if (a && typeof a === 'object' && typeof a.value === 'string' && (NUMERIC[a.type] || (a.type === 2 && (NUMERIC[a.valueType] || (a.typecode != null && isNum(a.typecode)))))) { var c = Object.assign({}, a); c.value = Number(a.value); return c; }
    return a; }); }
  function writer(api, mID, T, ctxArg, store) {
    var ctxId = function () { var c = typeof ctxArg === 'function' ? ctxArg() : ctxArg; if (!c || c.expressID == null || c.expressID < 0) throw new Error('export context not written yet'); return c.expressID; };
    var isNum = numericOf(api, T), done = new Map(), nLines = 0, styleFailed = 0, FR = T.FromRawLineData && T.FromRawLineData[api.modelSchemaList[mID]];
    if (!FR) throw new Error('web-ifc FromRawLineData unavailable for the export schema');
    var put = function (id) {
      if (done.has(id)) return done.get(id);
      var l = store.lines.get(id); if (!l) throw new Error('source line #' + id + ' not stored');
      if (l.ctx) { var cid = ctxId(); done.set(id, cid); return cid; }
      done.set(id, -1);   // cycle guard (a source graph is a DAG; a cycle would be a broken file); a line that fails is forgotten, so an element sharing it reports the real cause
      try { refsOf(l.args, []).forEach(function (x) { if (!done.has(x)) put(x); }); } catch (eR) { done.delete(id); throw eR; }
      var nid = api.GetMaxExpressID(mID) + 1;   // after its references are written
      if (!FR[l.type]) { done.delete(id); throw new Error('entity type ' + l.type + ' (line #' + id + ') is not in the export schema'); }
      var obj = FR[l.type](numbers(remap(l.args, function (x) { var n = done.get(x); if (n == null || n < 0) throw new Error('unresolved ref #' + x); return n; }), isNum));   // FromRawLineData takes the ARGUMENT list
      obj.expressID = nid;
      try { api.WriteLine(mID, obj); } catch (e) { done.delete(id); var nm = ''; try { nm = api.GetNameFromTypeCode(l.type); } catch (e2) { nm = String(l.type); } throw new Error(nm + ' (source #' + id + ') ' + e.message + ' args=' + JSON.stringify(l.args).slice(0, 200)); }
      done.set(id, nid); nLines++;
      (l.st || []).forEach(function (sid) { if (!done.has(sid) && store.lines.has(sid)) { try { put(sid); } catch (eS) { styleFailed++; if (styleFailed <= 2 && typeof console !== 'undefined') console.log('§IFC-SRC-SHAPE style dropped: ' + eS.message.slice(0, 300)); } } });   // its colour/style travels with it; a style that cannot be written is counted, the shape still goes
      return nid;
    };
    var H = function (id) { return new T.Handle(id); };
    var real = function (v) { return api.CreateIfcType(mID, T.IFCREAL, v); }, len = function (v) { return api.CreateIfcType(mID, T.IFCLENGTHMEASURE, v); };
    var pt = function (o) { return api.CreateIfcEntity(mID, T.IFCCARTESIANPOINT, [len(o[0]), len(o[1]), len(o[2])]); };
    var dir = function (d) { return api.CreateIfcEntity(mID, T.IFCDIRECTION, [real(d[0]), real(d[1]), real(d[2])]); };
    return {
      unit: function (id) { return new T.Handle(put(id)); },   // a source unit line (its closure), for the export's IfcUnitAssignment
      lines: function () { return nLines; }, styleFailed: function () { return styleFailed; },
      rep: function (row) {
        var body = put(row.body);
        if (row.scale === 1) return { expressID: body, handle: H(body) };
        // a non-metre source: the export is in metres, so the verbatim Body is mapped once with a uniform Scale (the source numbers are never rewritten)
        var map = api.CreateIfcEntity(mID, T.IFCREPRESENTATIONMAP, api.CreateIfcEntity(mID, T.IFCAXIS2PLACEMENT3D, pt([0, 0, 0]), null, null), H(body));
        var op = api.CreateIfcEntity(mID, T.IFCCARTESIANTRANSFORMATIONOPERATOR3D, null, null, pt([0, 0, 0]), real(row.scale), null);
        var mi = api.CreateIfcEntity(mID, T.IFCMAPPEDITEM, map, op);
        var rep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, new T.Handle(ctxId()), api.CreateIfcType(mID, T.IFCLABEL, 'Body'), api.CreateIfcType(mID, T.IFCLABEL, 'MappedRepresentation'), [mi]);
        api.WriteLine(mID, rep);
        return { expressID: rep.expressID, handle: H(rep.expressID) };
      },
      placement: function (row) {
        var pl = api.CreateIfcEntity(mID, T.IFCLOCALPLACEMENT, null, api.CreateIfcEntity(mID, T.IFCAXIS2PLACEMENT3D, pt(row.o), dir(row.z), dir(row.x)));
        api.WriteLine(mID, pl); return pl;
      }
    };
  }

  // unchangedBox(a, b): the exported body's world bbox [minX,minY,minZ,maxX,maxY,maxZ] equals the one stored at open, within max(1 mm, 4 x the float32 half-step at that coordinate)
  function unchangedBox(a, b) {
    if (!a || !b) return false;
    for (var k = 0; k < 6; k++) { var v = Math.max(Math.abs(a[k]), Math.abs(b[k])), hs = v === 0 ? 0 : Math.pow(2, Math.floor(Math.log2(v)) - 24), tol = Math.max(1e-3, 4 * hs); if (Math.abs(a[k] - b[k]) > tol) return false; }
    return true;
  }

  return { pack: pack, unpack: unpack, capture: capture, writeTables: writeTables, load: load, writer: writer, unchangedBox: unchangedBox, refsOf: refsOf };
});
