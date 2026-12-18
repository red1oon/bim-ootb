/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 *
 * room_outline.js — §ROOM-OUTLINE (prompts/IMPORT_KEEPS_IFCSPACE.md §ROOM-OUTLINE, 2026-12-18). Witness: W-ROOM-OUTLINE
 * (viewer/tests/witness_room_outline.js). Read the § log after every run; the exit code is not evidence.
 * ISSUE: a room the file states as an L-shaped / irregular footprint was kept as its bounding box, so it was marked over its
 *   neighbours, and the Viewer never showed the file's rooms at all (it compiled its own from walls instead).
 * WHAT: (1) the footprint of a room, from the SAME tessellated geometry its box is taken from (bottom cap, welded, boundary
 *   loops); (2) the ONE "point in room" every consumer calls: roomContains / roomDist / roomArea over {rects, outline?} — the
 *   outline when the room has one, its rects otherwise (no outline = exactly the old rect answer); (3) materialise(): the file's
 *   rooms (ifc_spaces) become real IfcSpace rows of the in-memory spatial_structure, and compiled RM_ rooms that cover a real
 *   room are dropped (REAL ROOMS WIN; an injected room only fills a gap).
 * Pure + dual-mode: no DOM, no THREE (threeShape takes THREE as an argument). Browser: window.RoomOutline; worker: self.RoomOutline;
 * node: module.exports.
 */
(function () {
  'use strict';
  var ROOT = (typeof window !== 'undefined') ? window : (typeof self !== 'undefined' ? self : {});
  var WELD = 1e4;          // 0.1 mm weld grid
  var CAP_EPS = 1e-3;      // a vertex within 1 mm of the room's lowest z belongs to the bottom cap
  var EXTENT_TOL = 0.02;   // the outline's extent must match the box within 2 cm, or the room stays box-only
  var OVERLAP_M2 = 0.5;    // §OVERLAP-GUARD threshold (common/room_graph.js), the same number, not a new one

  function signedArea(loop) {
    var s = 0;
    for (var i = 0, n = loop.length; i < n; i++) { var a = loop[i], b = loop[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; }
    return s / 2;
  }
  function dropCollinear(loop) {
    var out = loop.slice(), changed = true;
    while (changed && out.length > 3) {
      changed = false;
      for (var i = 0; i < out.length && out.length > 3; i++) {
        var a = out[(i - 1 + out.length) % out.length], b = out[i], c = out[(i + 1) % out.length];
        var cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
        var l = Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]);
        if (!(l > 0) || Math.abs(cr) <= 1e-9 * Math.max(1, l)) { out.splice(i, 1); changed = true; i--; }
      }
    }
    return out;
  }
  var r3 = function (v) { return Math.round(v * 1000) / 1000; };

  // positions: flat [x,y,z,...] in world IFC metres (z up); indices: flat triangle list. Returns {z0,z1,loops} or null.
  function fromTriangles(positions, indices) {
    var nV = Math.floor(positions.length / 3);
    if (!nV || !indices || indices.length < 3) return null;
    var zmin = Infinity, zmax = -Infinity, i;
    for (i = 0; i < nV; i++) { var z = positions[i * 3 + 2]; if (z < zmin) zmin = z; if (z > zmax) zmax = z; }
    var id = {}, pts = [], wid = new Int32Array(nV);
    for (i = 0; i < nV; i++) {
      var k = Math.round(positions[i * 3] * WELD) + ',' + Math.round(positions[i * 3 + 1] * WELD);
      if (id[k] === undefined) { id[k] = pts.length; pts.push([positions[i * 3], positions[i * 3 + 1]]); }
      wid[i] = id[k];
    }
    var und = {}, dir = [];
    for (var t = 0; t + 2 < indices.length; t += 3) {
      var a = indices[t], b = indices[t + 1], c = indices[t + 2];
      if (positions[a * 3 + 2] > zmin + CAP_EPS || positions[b * 3 + 2] > zmin + CAP_EPS || positions[c * 3 + 2] > zmin + CAP_EPS) continue;
      var A = wid[a], B = wid[b], C = wid[c];
      if (A === B || B === C || C === A) continue;
      [[A, B], [B, C], [C, A]].forEach(function (e) {
        var key = e[0] < e[1] ? e[0] + '_' + e[1] : e[1] + '_' + e[0];
        und[key] = (und[key] || 0) + 1; dir.push(e);
      });
    }
    var next = {}, nB = 0;
    dir.forEach(function (e) {
      var key = e[0] < e[1] ? e[0] + '_' + e[1] : e[1] + '_' + e[0];
      if (und[key] !== 1) return;
      (next[e[0]] = next[e[0]] || []).push(e[1]); nB++;
    });
    if (nB < 3) return null;
    var loops = [];
    Object.keys(next).forEach(function (s) {
      s = +s;
      while (next[s] && next[s].length) {
        var loop = [s], cur = next[s].shift(), guard = 0;
        while (cur !== s && guard++ < nB + 2) {
          loop.push(cur);
          var nx = next[cur];
          if (!nx || !nx.length) { loop = null; break; }
          cur = nx.shift();
        }
        if (loop && cur === s && loop.length >= 3) {
          var L = dropCollinear(loop.map(function (v) { return pts[v]; }));
          if (L.length >= 3 && Math.abs(signedArea(L)) > 1e-4) loops.push(L);
        }
      }
    });
    if (!loops.length) return null;
    loops.sort(function (p, q) { return Math.abs(signedArea(q)) - Math.abs(signedArea(p)); });
    loops = loops.map(function (L, li) {
      var sa = signedArea(L);
      if ((li === 0 && sa < 0) || (li > 0 && sa > 0)) L = L.slice().reverse();   // outer CCW, voids CW
      return L.map(function (p) { return [r3(p[0]), r3(p[1])]; });
    });
    return { z0: r3(zmin), z1: r3(zmax), loops: loops };
  }

  function parse(s) {
    if (!s) return null;
    if (typeof s === 'object') return s;
    try { var o = JSON.parse(s); return o && o.loops && o.loops.length && o.loops[0].length >= 3 ? o : null; } catch (e) { return null; }
  }
  function extent(o) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    o.loops[0].forEach(function (p) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; });
    return { x0: x0, x1: x1, y0: y0, y1: y1 };
  }
  // does the outline agree with the room's own box (same frame, same source)? false = keep the room box-only
  function matchesBox(o, cx, cy, sx, sy) {
    var e = extent(o);
    return Math.abs(e.x0 - (cx - sx / 2)) <= EXTENT_TOL && Math.abs(e.x1 - (cx + sx / 2)) <= EXTENT_TOL &&
      Math.abs(e.y0 - (cy - sy / 2)) <= EXTENT_TOL && Math.abs(e.y1 - (cy + sy / 2)) <= EXTENT_TOL;
  }
  function area(o) {
    o = parse(o); if (!o) return 0;
    var s = Math.abs(signedArea(o.loops[0]));
    for (var i = 1; i < o.loops.length; i++) s -= Math.abs(signedArea(o.loops[i]));
    return s;
  }
  function contains(o, x, y) {
    o = parse(o); if (!o) return false;
    var inside = false;
    o.loops.forEach(function (L) {
      for (var i = 0, j = L.length - 1; i < L.length; j = i++) {
        var a = L[i], b = L[j];
        if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
      }
    });
    return inside;
  }
  function segDist(px, py, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    var t = l2 > 0 ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2)) : 0;
    return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
  }
  function dist(o, x, y) {
    o = parse(o); if (!o) return Infinity;
    if (contains(o, x, y)) return 0;
    var best = Infinity;
    o.loops.forEach(function (L) { for (var i = 0; i < L.length; i++) { var d = segDist(x, y, L[i], L[(i + 1) % L.length]); if (d < best) best = d; } });
    return best;
  }
  // Sutherland–Hodgman clip of one loop by an axis-aligned rect
  function clipLoop(L, r) {
    var out = L;
    [[0, r.x0, 1], [0, r.x1, -1], [1, r.y0, 1], [1, r.y1, -1]].forEach(function (pl) {
      var ax = pl[0], v = pl[1], sg = pl[2], inp = out; out = [];
      if (!inp.length) return;
      var ins = function (p) { return sg * (p[ax] - v) >= 0; };
      for (var i = 0; i < inp.length; i++) {
        var P = inp[i], Q = inp[(i + 1) % inp.length], pi = ins(P), qi = ins(Q);
        if (pi) out.push(P);
        if (pi !== qi) { var t = (v - P[ax]) / (Q[ax] - P[ax]); out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]); }
      }
    });
    return out;
  }
  function rectOverlap(o, rect) {
    o = parse(o); if (!o) return 0;
    var s = 0;
    o.loops.forEach(function (L, li) { var c = clipLoop(L, rect); var a = c.length >= 3 ? Math.abs(signedArea(c)) : 0; s += li === 0 ? a : -a; });
    return Math.max(0, s);
  }
  // a point INSIDE the room: the outer loop's area centroid when it is inside, else the middle of the widest inside span over
  // 31 horizontal scan lines (deterministic). A box centre can lie outside an L-shaped room; a route must start inside it.
  function interiorPoint(o) {
    o = parse(o); if (!o) return null;
    var L = o.loops[0], A2 = 0, cx = 0, cy = 0;
    for (var i = 0; i < L.length; i++) { var a = L[i], b = L[(i + 1) % L.length], cr = a[0] * b[1] - b[0] * a[1]; A2 += cr; cx += (a[0] + b[0]) * cr; cy += (a[1] + b[1]) * cr; }
    if (A2) { cx /= (3 * A2); cy /= (3 * A2); if (contains(o, cx, cy) && dist2edge(o, cx, cy) > 0.05) return { x: cx, y: cy }; }
    var e = extent(o), best = null, bw = -1;
    for (var k = 1; k <= 31; k++) {
      var y = e.y0 + (e.y1 - e.y0) * k / 32, xs = [];
      o.loops.forEach(function (Lp) {
        for (var i2 = 0, j = Lp.length - 1; i2 < Lp.length; j = i2++) {
          var p = Lp[i2], q = Lp[j];
          if ((p[1] > y) !== (q[1] > y)) xs.push((q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]);
        }
      });
      xs.sort(function (u, v) { return u - v; });
      for (var m = 0; m + 1 < xs.length; m += 2) { var w = xs[m + 1] - xs[m]; if (w > bw) { bw = w; best = { x: (xs[m] + xs[m + 1]) / 2, y: y }; } }
    }
    return best;
  }
  function dist2edge(o, x, y) {
    var best = Infinity;
    o.loops.forEach(function (L) { for (var i = 0; i < L.length; i++) { var d = segDist(x, y, L[i], L[(i + 1) % L.length]); if (d < best) best = d; } });
    return best;
  }

  // ── the ONE "point in room" (room = {rects:[{x0,x1,y0,y1}], outline?}) ──
  function rectDist(r, x, y) { var dx = Math.max(r.x0 - x, 0, x - r.x1), dy = Math.max(r.y0 - y, 0, y - r.y1); return Math.hypot(dx, dy); }
  function roomContains(room, x, y) {
    if (!room) return false;
    if (room.outline) return contains(room.outline, x, y);
    var rs = room.rects || [];
    for (var i = 0; i < rs.length; i++) { var r = rs[i]; if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return true; }
    return false;
  }
  function roomDist(room, x, y) {
    if (!room) return Infinity;
    if (room.outline) return dist(room.outline, x, y);
    var best = Infinity, rs = room.rects || [];
    for (var i = 0; i < rs.length; i++) best = Math.min(best, rectDist(rs[i], x, y));
    return best;
  }
  function roomArea(room) {
    if (!room) return 0;
    if (room.outline) return area(room.outline);
    return (room.rects || []).reduce(function (s, r) { return s + (r.x1 - r.x0) * (r.y1 - r.y0); }, 0);
  }
  function roomRectOverlap(room, rect) {
    if (room.outline) return rectOverlap(room.outline, rect);
    return (room.rects || []).reduce(function (s, r) {
      return s + Math.max(0, Math.min(r.x1, rect.x1) - Math.max(r.x0, rect.x0)) * Math.max(0, Math.min(r.y1, rect.y1) - Math.max(r.y0, rect.y0));
    }, 0);
  }

  // the drawn mark: the outline as the input THREE.Shape takes, in the Viewer's frame. toThree(x,y,z) -> {x,y,z} (A.ifc2three).
  // Returns { outer:[[u,v]...], holes:[[[u,v]...]...], base, height } where (u,v) are the Viewer's horizontal axes: the shape is
  // built in that plane and extruded along the vertical. Pure, so the witness can assert the drawn polygon itself.
  function shapeSpec(o, toThree) {
    o = parse(o); if (!o) return null;
    var p0 = toThree(0, 0, o.z0), pz = toThree(0, 0, o.z1), px = toThree(1, 0, o.z0), py = toThree(0, 1, o.z0);
    var map = function (L) { return L.map(function (p) { var q = toThree(p[0], p[1], o.z0); return [q.x, q.z]; }); };
    return { outer: map(o.loops[0]), holes: o.loops.slice(1).map(map), base: p0.y, height: pz.y - p0.y,
      flipped: ((px.x - p0.x) * (py.z - p0.z) - (px.z - p0.z) * (py.x - p0.x)) < 0 };
  }
  // THREE geometry of the mark (caller passes the page's THREE). Extruded in the XZ plane, rotated so +Y is up.
  function threeGeometry(THREE, o, toThree) {
    var sp = shapeSpec(o, toThree); if (!sp || !THREE) return null;
    var sh = new THREE.Shape(sp.outer.map(function (p) { return new THREE.Vector2(p[0], -p[1]); }));
    sp.holes.forEach(function (H) { sh.holes.push(new THREE.Path(H.map(function (p) { return new THREE.Vector2(p[0], -p[1]); }))); });
    var g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(sp.height, 0.05), bevelEnabled: false });
    g.rotateX(-Math.PI / 2);          // shape plane XY -> XZ (shape y -> -z, hence the -p[1] above), extrusion +z -> +y
    g.translate(0, sp.base, 0);
    return g;
  }

  // guid -> outline, from the record (a DB without the column: {}). dbQuery returns row arrays.
  function outlinesOf(dbQuery) {
    var out = {};
    try {
      var cols = dbQuery('PRAGMA table_info(ifc_spaces)') || [];
      if (!cols.some(function (c) { return c[1] === 'outline_json'; })) return out;
      (dbQuery('SELECT guid, outline_json FROM ifc_spaces WHERE outline_json IS NOT NULL') || []).forEach(function (r) { var o = parse(r[1]); if (o) out[r[0]] = o; });
    } catch (e) { /* no record: no outlines */ }
    return out;
  }

  // §ROOM_RECORD — the file's rooms become real rooms of the in-memory DB (sql.js Database). Idempotent. Never touches the file.
  function materialise(db, log) {
    log = log || function (m) { if (typeof console !== 'undefined') console.log(m); };
    var q = function (sql, a) { var r = db.exec(sql, a || []); return r.length ? r[0].values : []; };
    var t0 = Date.now();
    if (!q("SELECT 1 FROM sqlite_master WHERE type='table' AND name='ifc_spaces'").length) { log('§ROOM_RECORD VACUOUS no ifc_spaces record'); return { real: 0 }; }
    var hasOl = q('PRAGMA table_info(ifc_spaces)').some(function (c) { return c[1] === 'outline_json'; });
    var rows = q('SELECT guid, name, long_name, storey, object_type, predefined_type, center_x, center_y, center_z, size_x, size_y, size_z' +
      (hasOl ? ', outline_json' : ', NULL') + ' FROM ifc_spaces WHERE center_x IS NOT NULL AND size_x > 0 AND size_y > 0');
    if (!rows.length) { log('§ROOM_RECORD VACUOUS ifc_spaces holds no room with a box'); return { real: 0 }; }
    if (!q("SELECT 1 FROM sqlite_master WHERE type='table' AND name='spatial_structure'").length) {
      db.run('CREATE TABLE spatial_structure (guid TEXT, type TEXT, name TEXT, parent_guid TEXT, object_type TEXT, predefined_type TEXT, ' +
        'center_x REAL, center_y REAL, center_z REAL, size_x REAL, size_y REAL, size_z REAL, room_guid TEXT)');
    } else {
      ['center_x', 'center_y', 'center_z', 'size_x', 'size_y', 'size_z', 'object_type', 'predefined_type', 'room_guid'].forEach(function (col) {
        try { db.run('ALTER TABLE spatial_structure ADD COLUMN ' + col + (/^(center|size)/.test(col) ? ' REAL' : ' TEXT')); } catch (e) { /* present */ }
      });
    }
    var have = {}; q("SELECT guid FROM spatial_structure WHERE type='IfcSpace'").forEach(function (r) { have[r[0]] = 1; });
    var storeyGuid = {}; q("SELECT guid, name FROM spatial_structure WHERE type='IfcBuildingStorey'").forEach(function (r) { if (!storeyGuid[r[1]]) storeyGuid[r[1]] = r[0]; });
    var real = [], added = 0, storeysAdded = 0, outlined = 0;
    rows.forEach(function (r) {
      var o = parse(r[12]); if (o) outlined++;
      var nm = r[1] || r[2] || r[0];
      if (r[1] && r[2] && r[2] !== r[1]) nm = r[1] + ' ' + r[2];   // number + long name: the room is found by either
      var room = { guid: r[0], outline: o, z0: o ? o.z0 : r[8] - r[11] / 2, z1: o ? o.z1 : r[8] + r[11] / 2,
        rects: [{ x0: r[6] - r[9] / 2, x1: r[6] + r[9] / 2, y0: r[7] - r[10] / 2, y1: r[7] + r[10] / 2 }] };
      real.push(room);
      if (have[r[0]]) return;
      var st = r[3] || '(no storey)';
      if (!storeyGuid[st]) {
        storeyGuid[st] = 'IFS_' + String(st).replace(/\s+/g, '_');
        db.run("INSERT INTO spatial_structure (guid, type, name, parent_guid, object_type, predefined_type, center_z) VALUES (?, 'IfcBuildingStorey', ?, NULL, NULL, NULL, NULL)", [storeyGuid[st], st]);
        storeysAdded++;
      }
      db.run("INSERT INTO spatial_structure (guid, type, name, parent_guid, object_type, predefined_type, center_x, center_y, center_z, size_x, size_y, size_z, room_guid)" +
        " VALUES (?, 'IfcSpace', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [r[0], nm, storeyGuid[st], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11], r[0]]);
      have[r[0]] = 1; added++;
    });
    var zOver = function (a0, a1, b0, b1) { return Math.min(a1, b1) - Math.max(a0, b0) > 0.1; };
    // REAL ROOMS WIN: a compiled RM_ room (a copy saved after an earlier needle run) that covers a real room by > 0.5 m² goes
    var hasRG = q('PRAGMA table_info(spatial_structure)').some(function (c) { return c[1] === 'room_guid'; });
    var rm = q("SELECT guid, " + (hasRG ? 'COALESCE(room_guid, guid)' : 'guid') + ", center_x, center_y, center_z, size_x, size_y, size_z FROM spatial_structure WHERE type='IfcSpace' AND guid LIKE 'RM\\_%' ESCAPE '\\' AND center_x IS NOT NULL");
    var drop = {}, rmRooms = {};
    rm.forEach(function (r) {
      rmRooms[r[1]] = 1;
      var rect = { x0: r[2] - r[5] / 2, x1: r[2] + r[5] / 2, y0: r[3] - r[6] / 2, y1: r[3] + r[6] / 2 }, z0 = r[4] - (r[7] || 0) / 2, z1 = r[4] + (r[7] || 0) / 2;
      if (real.some(function (R) { return zOver(z0, z1, R.z0, R.z1) && roomRectOverlap(R, rect) > OVERLAP_M2; })) drop[r[1]] = 1;
    });
    var dropped = Object.keys(drop);
    dropped.forEach(function (g) {
      db.run("DELETE FROM spatial_structure WHERE type='IfcSpace' AND (guid = ?" + (hasRG ? ' OR room_guid = ?' : '') + ')', hasRG ? [g, g] : [g]);
      try { db.run("DELETE FROM rel_contained_in_space WHERE space_guid = ? OR space_guid GLOB ?", [g, g + '[a-z]']); } catch (e) { /* no table */ }
    });
    // what each real room holds: element centres inside its outline (or box) and z range
    if (!q("SELECT 1 FROM sqlite_master WHERE type='table' AND name='rel_contained_in_space'").length) db.run('CREATE TABLE rel_contained_in_space (space_guid TEXT, element_guid TEXT)');
    var filled = {}; q('SELECT DISTINCT space_guid FROM rel_contained_in_space').forEach(function (r) { filled[r[0]] = 1; });
    var todo = real.filter(function (R) { return !filled[R.guid]; }), contained = 0;
    if (todo.length) {
      var els = q('SELECT m.guid, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE t.center_x IS NOT NULL');
      var st = db.prepare('INSERT INTO rel_contained_in_space (space_guid, element_guid) VALUES (?, ?)');
      els.forEach(function (e) {
        for (var i = 0; i < todo.length; i++) {
          var R = todo[i], b = R.rects[0];
          if (e[1] < b.x0 || e[1] > b.x1 || e[2] < b.y0 || e[2] > b.y1 || e[3] < R.z0 - 0.05 || e[3] > R.z1) continue;
          if (roomContains(R, e[1], e[2])) { st.run([R.guid, e[0]]); contained++; break; }
        }
      });
      st.free();
    }
    var res = { real: real.length, added: added, outlined: outlined, storeys: storeysAdded, contained: contained,
      injectedDropped: dropped.length, injectedKept: Object.keys(rmRooms).length - dropped.length, ms: Date.now() - t0 };
    log('§ROOM_RECORD real=' + res.real + ' added=' + res.added + ' outlined=' + res.outlined + ' boxOnly=' + (res.real - res.outlined) +
      ' storeys=' + res.storeys + ' contained=' + res.contained + ' injectedDropped=' + res.injectedDropped + ' injectedKept=' + res.injectedKept + ' ms=' + res.ms);
    return res;
  }

  var API = { fromTriangles: fromTriangles, parse: parse, extent: extent, matchesBox: matchesBox, area: area, contains: contains, dist: dist,
    rectOverlap: rectOverlap, interiorPoint: interiorPoint, roomContains: roomContains, roomDist: roomDist, roomArea: roomArea,
    roomRectOverlap: roomRectOverlap, shapeSpec: shapeSpec, threeGeometry: threeGeometry, outlinesOf: outlinesOf, materialise: materialise,
    OVERLAP_M2: OVERLAP_M2 };
  ROOT.RoomOutline = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
