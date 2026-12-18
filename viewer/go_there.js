// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MOBILE_PERF.md WO-41 "Go there: the place of a clash in words". Witness: viewer/tests/witness_go_there.js (W-GO-THERE).
// ISSUE: the worker's link lands on a clash (the camera flies to it) but nothing says WHERE that is in words a person can follow while walking.
// READ THE LOG after every run: §GO_THERE level=<room|near|storey|none> storey= room= door= ahead_m= side= side_m=   (level = which fallback produced the text)
//
// ONE PURE FUNCTION  describePlace(point, model) -> { level, storey, room, door, ahead_m, side, side_m, text, ... }   (no DOM, no THREE, no database; node-testable)
//   point = {x,y,z} IFC metres (the clash point: viewer/measure.js A._clashPoint = the centre of the overlap box, the point the camera flies to; one owner).
//   model = { levels:[{storey,floorZ}]                        (A.walkStoreyLevels, viewer/walk.js cacheStoreyLevels)
//             rooms:[{guid,storey,cx,cy,cz,z0?,z1?,rects:[{x0,x1,y0,y1}]}]   (the room graph's room nodes, A.getRoomGraph(); the rooms A.ensureRooms made available)
//             doorsOf(roomGuid) -> [{guid,name|null,x,y}]       (the doors the graph joins to that room; name = what the model calls it, null = it names nothing)
//             roomName(roomGuid) -> {number|null, kind|null}    (what the model names the room: IfcSpace Name / ObjectType; null/empty = unnamed)
//             namedNear(point, radius) -> [{guid,name,box:{x0,x1,y0,y1,z0,z1}}]   (named elements near the point, the clash's own two excluded; used only when no room holds the point)
//             msg(key) -> template string (the translatable message table; {m} {door} {n} {total} {name} placeholders) }
//
// THE FRAME (maths). "Standing in the doorway, facing INTO the room." Plan = IFC (x east, y north), up = +z (the model's up axis).
//   origin D = the door's position; forward f = unit( room centre C - D ) in the horizontal plane.  up x f = (-fy, fx) is LEFT (right-hand rule: facing +x, left is +y).
//   for the point P:   ahead = (P - D) . f        left = (P - D) . (-fy, fx)        (left > 0 -> the point is on the left, left < 0 -> on the right; ahead < 0 -> behind the door line)
//   ahead_m = ahead rounded to 0.5 m (signed); side_m = |left| rounded to 0.5 m; side = 'left' | 'right', null when side_m < 0.5 (the text never says "0 m").
//   The unrounded numbers come back too: ahead_raw, left_raw (left positive), dist_door_m. A door exactly at the room centre has no direction: no frame (door named, ahead/side null).
//
// STOREY. Candidates = levels whose name is a name: not empty, not "Unknown" (the extractor's own filler for an element in no IfcBuildingStorey; measured 976 of 1,119 Duplex
//   elements carry it) and not "(no storey)" (room_graph.js's filler). storey = the candidate with the greatest floorZ <= point.z (the walk's floor definition: walk.js cacheStoreyLevels
//   MIN(center_z)); below the lowest floor -> the lowest candidate (flag below_floor). No candidates -> storey null.
// ROOM. (second pass, only when the first finds none: see 'the room's own storey' below.) The graph rooms of THAT storey (a room's storey name maps to a level by name, else the level whose floorZ is nearest the room's cz — as mission_processor.js levelName does)
//   whose rectangles hold (P.x, P.y), inclusive; several -> the smallest area; a tie -> the smaller guid. Why the graph's rooms and not LocationAxis.derive: that pass compiles its OWN
//   rooms in memory (names 'RM_…') and never sees the model's declared IfcSpace names; the route must run on the graph the Find panel uses.
// DOOR. The door of that room nearest the point in plan; a tie -> the smaller guid.
// NAMES — ONLY WHAT THE MODEL HOLDS. A door: the model's element_name (through A.friendlyName, the one humaniser: the Revit 'Family:Type:Id' name without its id; when two doors of one room come out
//   with the same words, the model's raw element_name — which carries the id — is used for those). No shipped model has a mark / tag column (checked: elements_meta columns of 15 extracted
//   DBs are guid, ifc_class, element_name, storey, discipline, material_name, material_rgba, building (+ id, element_type in four)), so the order is element_name, then element_type where
//   the column exists, then nothing. A door the model names nothing is "door N of M" (N = rank by guid among the room's doors). A room: IfcSpace ObjectType + Name ("Living Room A102"),
//   Name alone ("room A102"), ObjectType alone; a compiled room ('RM_' guid, ObjectType COMPILED: the compiler's own '≈ Level 1 R3' numbering) is NOT a model name -> "a room with no name".
// FALLBACKS. No room holds the point (no rooms compiled, or the point is in a wall/void): level 'near' = storey + the nearest NAMED element (any class, the two clashing elements
//   excluded) whose box is within RADIUS of the point (3-D distance to the box; ties -> the nearer box centre, then the smaller guid), RADIUS = the model's own storey height = the median gap between consecutive candidate floorZ (fewer than
//   2 candidates -> no radius -> no 'near'); nothing within -> level 'storey'; no storey either -> level 'none'. Distances rounded to 0.5 m.
// TEXT. Built from the message table (msg), parts joined with ' · ':  Level 2 · Living Room A102 · enter by door Single-Flush — 0762 x 2032mm · 5 m ahead, 3 m to the left
// ENTRY IN THE VIEWER: the button on the clash view (viewer/measure.js A._goThereButton) -> APP.lazy('gothere') -> A.openGoThere(clash): a sheet with the sentence large + "Show the way"
//   (A.drawRoutePoints, owner 'gothere', door -> point) when the level is 'room' and the room has a door. Loaded on demand; nothing at boot.
// WO-51 (bim-compiler prompts/MOBILE_PERF.md "the whole way in"): Show the way draws the walk FROM THE ENTRANCE (entranceRoute below: the exterior door with the shortest walk to the room) -> the room's
//   door -> the clash, and keeps the sentence on screen in #gothere-desc while the route is shown. READ THE LOG: §GO_THERE_ROUTE from=entrance entrance_door= rooms_on_route= storeys=a→b length_m= meshes=
//   (or from=room-door why=no-route|no-room door= meshes=)   §GO_THERE_DESC shown=1 chars=<n>  /  shown=0 why=<close|sheet|new|dismiss> meshes_cleared=<n>.
(function (root) {
  'use strict';

  var DEFAULT_MSG = {
    ui_gothere: 'Go there',
    ui_gothere_door: 'enter by door {door}',
    ui_gothere_door_n: 'enter by door {n} of {total}',
    ui_gothere_nodoor: 'no door known for this room',
    ui_gothere_ahead: '{m} m ahead',
    ui_gothere_behind: '{m} m behind the door',
    ui_gothere_left: '{m} m to the left',
    ui_gothere_right: '{m} m to the right',
    ui_gothere_atdoor: 'right at the door',
    ui_gothere_room: 'room {name}',
    ui_gothere_room_none: 'a room with no name',
    ui_gothere_near: 'near {name}, {m} m away',
    ui_gothere_at: 'at {name}',
    ui_gothere_none: 'no room or named element nearby',
    ui_gothere_nostorey: 'this model names no level here',
    ui_gothere_route: 'Show the way',
    ui_gothere_wait: 'Finding the place…',
    ui_gothere_desc_close: 'Hide the way',
    // HUD Step 1d (bim-compiler prompts/HUD_GLASSES_CUES.md): the route IN TEXT, door to door / room to room; and the 1-3 word cue label of each step
    ui_gothere_step_dname: 'door {name}',
    ui_gothere_step_dnum: 'door {n}',
    ui_gothere_step_enter: 'Enter by {door}',
    ui_gothere_step_door: 'Go through {door}',
    ui_gothere_step_stairs: 'Take the stairs',
    ui_gothere_step_room: 'Go through {room}',
    ui_gothere_cue_entrance: 'Entrance door',
    ui_gothere_cue_door: 'Door {n}',
    ui_gothere_cue_stairs: 'Stairs',
    ui_gothere_cue_clash: 'Clash',
    walk_at_place: 'You are at {place}.',
    pick_still_out: 'You are still {n} metres out.',
    pick_label_unknown: 'That label is not in this model.',
    ui_walk_scan: 'Scan a label',
    ui_walk_labels: 'Print labels'
  };

  function _num(v) { return typeof v === 'number' && isFinite(v); }
  function _s(v) { return v == null ? '' : String(v).trim(); }
  function round05(x) { var r = Math.round(Math.abs(x) * 2) / 2; return (x < 0 && r !== 0) ? -r : r; }   // signed, never -0
  function fmt(m) { return (m % 1 === 0) ? String(m) : m.toFixed(1); }
  function fill(t, kv) { return String(t).replace(/\{(\w+)\}/g, function (all, k) { return kv && kv[k] != null ? kv[k] : all; }); }
  var UNNAMED_LEVEL = /^(|unknown|\(no storey\))$/i;

  // the candidate levels: named ones, by floorZ ascending
  function levelCandidates(levels) {
    return (levels || []).filter(function (l) { return l && _num(l.floorZ) && !UNNAMED_LEVEL.test(_s(l.storey)); })
      .slice().sort(function (a, b) { return a.floorZ - b.floorZ; });
  }
  function storeyAt(z, cands) {
    if (!cands.length) return { storey: null, below_floor: false };
    var pick = null; cands.forEach(function (l) { if (l.floorZ <= z) pick = l; });
    return pick ? { storey: pick.storey, floorZ: pick.floorZ, below_floor: false } : { storey: cands[0].storey, floorZ: cands[0].floorZ, below_floor: true };
  }
  // the model's own scale for "nearby": the median gap between consecutive floors
  function storeyHeight(cands) {
    if (cands.length < 2) return null;
    var g = []; for (var i = 1; i < cands.length; i++) g.push(cands[i].floorZ - cands[i - 1].floorZ);
    g.sort(function (a, b) { return a - b; });
    var h = g.length % 2 ? g[(g.length - 1) / 2] : (g[g.length / 2 - 1] + g[g.length / 2]) / 2;
    return h > 0 ? h : null;
  }
  function levelOfRoom(room, cands) {
    for (var i = 0; i < cands.length; i++) if (String(cands[i].storey) === String(room.storey)) return cands[i].storey;
    var best = null, bd = Infinity;
    cands.forEach(function (l) { var d = Math.abs(l.floorZ - (_num(room.cz) ? room.cz : 0)); if (d < bd) { bd = d; best = l.storey; } });
    return best;
  }
  // M8 (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "Mobile test findings 2026-12-08", owner: "just give at level and nearest room to it. Not all or nothing"): when no room holds the point, the ROUTE goes to the
  // nearest room on the point's OWN storey (plan distance from the room centre); the words stay the 'near' / 'storey' text (the clash is not said to be IN that room). null = no storey or no room on it.
  function nearestRoom(point, model, storey) {
    if (!point || storey == null) return null; var cands = levelCandidates((model || {}).levels), best = null, bd = Infinity;
    ((model || {}).rooms || []).forEach(function (r) {
      if (!_num(r.cx) || !_num(r.cy) || levelOfRoom(r, cands) !== storey) return;
      var d = Math.hypot(r.cx - point.x, r.cy - point.y);
      if (d < bd || (d === bd && best && String(r.guid) < String(best.guid))) { bd = d; best = r; }
    });
    return best ? { guid: best.guid, m: round05(bd) } : null;
  }
  // §ROOM-OUTLINE (prompts/IMPORT_KEEPS_IFCSPACE.md): the ONE point-in-room (common/room_outline.js) — a room's real footprint when the
  // room graph gave it one (room.outline), its rects otherwise (the old answer). Inline rect fallback when the module is absent.
  function _RO() { return (typeof module !== 'undefined' && module.exports) ? require('../common/room_outline.js') : (root && root.RoomOutline); }
  function holds(room, x, y) {
    var RO = _RO(); if (RO) return RO.roomContains(room, x, y);
    for (var i = 0; i < (room.rects || []).length; i++) { var r = room.rects[i]; if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return true; }
    return false;
  }
  function area(room) { var RO = _RO(); if (RO) return RO.roomArea(room); return (room.rects || []).reduce(function (s, r) { return s + (r.x1 - r.x0) * (r.y1 - r.y0); }, 0); }
  function distToBox(p, b) {
    var dx = Math.max(b.x0 - p.x, 0, p.x - b.x1), dy = Math.max(b.y0 - p.y, 0, p.y - b.y1), dz = Math.max(b.z0 - p.z, 0, p.z - b.z1);
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  // the frame: standing at door D facing the room centre C. Returns null when D = C (no direction).
  function frameOf(D, C, P) {
    var fx = C.x - D.x, fy = C.y - D.y, n = Math.sqrt(fx * fx + fy * fy);
    if (!(n > 1e-9)) return null;
    fx /= n; fy /= n;
    var dx = P.x - D.x, dy = P.y - D.y;
    return { ahead: dx * fx + dy * fy, left: dx * (-fy) + dy * fx, f: [fx, fy] };
  }
  function roomText(nm, msg) {
    var number = _s(nm && nm.number), kind = _s(nm && nm.kind);
    if (kind && number) return kind + ' ' + number;
    if (kind) return kind;
    if (number) return fill(msg('ui_gothere_room'), { name: number });
    return null;
  }

  function describePlace(point, model) {
    model = model || {};
    var msg = function (k) { var t = model.msg ? model.msg(k) : null; return t || DEFAULT_MSG[k] || k; };
    // TODO(WO-51, storey owners): two owners can name a clash's storey differently. This one = the floor nearest BELOW the clash point (storeyAt); viewer/clash_reply.js clashLine = elements_meta.storey
    //   of element A. Measured 2026-11-29 on Hospital, clash MEP|ELEC row 0: Level 3 here vs Level 4 there. Owner: "note internally in code TODO if such still occurs". Neither rule is changed; the Reply
    //   send logs §STOREY_OWNER_MISMATCH when both are known and differ.
    var cands = levelCandidates(model.levels), st = storeyAt(point.z, cands);
    var out = { level: 'none', storey: st.storey, below_floor: !!st.below_floor, room: null, room_guid: null, room_named: false, door: null, door_guid: null, door_named: false,
      door_n: null, door_total: null, door_x: null, door_y: null, ahead_m: null, side: null, side_m: null, ahead_raw: null, left_raw: null, near: null, near_m: null,
      rooms: (model.rooms || []).length, floorZ: st.storey == null ? null : st.floorZ, text: '' };
    var parts = [];
    if (st.storey != null) parts.push(st.storey);
    else parts.push(msg('ui_gothere_nostorey'));

    // ── room level ──
    var held = [];
    if (st.storey != null) (model.rooms || []).forEach(function (r) {
      if (levelOfRoom(r, cands) === st.storey && holds(r, point.x, point.y)) held.push(r);
    });
    held.sort(function (a, b) { return (area(a) - area(b)) || (String(a.guid) < String(b.guid) ? -1 : 1); });
    var room = held[0] || null;
    // the room's own storey, when the floors rule found no room: rooms of ANY storey that hold (x,y) and whose own height range (z0..z1) holds z; the one whose centre is nearest z.
    // Measured need (Clinic): MIN(center_z) per storey is no floor there (Level 1 -0.6, Level 2 -0.5, 'Second Floor' -0.7 while its rooms stand at 1.9 and 6.5), so the floors rule names
    // the wrong storey and finds no room; the model's own room says which storey it is on. The storey reported is then the ROOM'S.
    if (!room) {
      var alt = (model.rooms || []).filter(function (r) { return _num(r.z0) && _num(r.z1) && point.z >= r.z0 && point.z <= r.z1 && holds(r, point.x, point.y); });
      alt.sort(function (a, b) { return (Math.abs(a.cz - point.z) - Math.abs(b.cz - point.z)) || (String(a.guid) < String(b.guid) ? -1 : 1); });
      if (alt.length) { room = alt[0]; out.storey_from = 'room'; out.storey = room.storey; out.floorZ = room.z0; parts[0] = room.storey; }
    }
    if (room) {
      out.level = 'room'; out.room_guid = room.guid;
      var rt = roomText(model.roomName ? model.roomName(room.guid) : null, msg);
      out.room = rt; out.room_named = rt != null;
      parts.push(rt != null ? rt : msg('ui_gothere_room_none'));
      var doors = (model.doorsOf ? model.doorsOf(room.guid) : []) || [];
      doors = doors.filter(function (d) { return d && _num(d.x) && _num(d.y); }).slice().sort(function (a, b) { return String(a.guid) < String(b.guid) ? -1 : 1; });
      if (!doors.length) parts.push(msg('ui_gothere_nodoor'));
      else {
        var best = null, bd = Infinity, bi = -1;
        doors.forEach(function (d, i) { var dd = Math.hypot(d.x - point.x, d.y - point.y); if (dd < bd) { bd = dd; best = d; bi = i; } });   // ascending guid order: a tie keeps the smaller guid
        out.door_guid = best.guid; out.door_x = best.x; out.door_y = best.y; out.door_total = doors.length; out.door_n = bi + 1; out.dist_door_m = bd;
        var dn = _s(best.name);
        out.door_named = dn !== '';
        out.door = dn !== '' ? dn : null;
        parts.push(dn !== '' ? fill(msg('ui_gothere_door'), { door: dn }) : fill(msg('ui_gothere_door_n'), { n: bi + 1, total: doors.length }));
        var fr = frameOf({ x: best.x, y: best.y }, { x: room.cx, y: room.cy }, point);
        if (fr) {
          out.ahead_raw = fr.ahead; out.left_raw = fr.left;
          out.ahead_m = round05(fr.ahead);
          var sm = round05(Math.abs(fr.left));
          out.side_m = sm; out.side = sm >= 0.5 ? (fr.left > 0 ? 'left' : 'right') : null;
          var bits = [];
          if (out.ahead_m > 0) bits.push(fill(msg('ui_gothere_ahead'), { m: fmt(out.ahead_m) }));
          else if (out.ahead_m < 0) bits.push(fill(msg('ui_gothere_behind'), { m: fmt(-out.ahead_m) }));
          if (out.side) bits.push(fill(msg(out.side === 'left' ? 'ui_gothere_left' : 'ui_gothere_right'), { m: fmt(out.side_m) }));
          parts.push(bits.length ? bits.join(', ') : msg('ui_gothere_atdoor'));
        }
      }
    } else if (out.storey != null) {
      // ── near level: the nearest NAMED element within the storey height ──
      var radius = storeyHeight(cands), nearest = null, nd = Infinity, ndc = Infinity;
      out.radius_m = radius;
      if (radius != null && model.namedNear) {
        (model.namedNear(point, radius) || []).forEach(function (e) {
          if (!e || !_s(e.name) || !e.box) return;
          var d = distToBox(point, e.box), dc = Math.hypot((e.box.x0 + e.box.x1) / 2 - point.x, (e.box.y0 + e.box.y1) / 2 - point.y, (e.box.z0 + e.box.z1) / 2 - point.z);
          // the order: box distance, then the distance to the box's centre (of several boxes the point is inside, the one it is most "at"), then the smaller guid
          if (d <= radius && (!nearest || d < nd || (d === nd && (dc < ndc || (dc === ndc && String(e.guid) < String(nearest.guid)))))) { nd = d; ndc = dc; nearest = e; }
        });
      }
      if (nearest) {
        out.level = 'near'; out.near = _s(nearest.name); out.near_m = round05(nd);
        parts.push(out.near_m > 0 ? fill(msg('ui_gothere_near'), { name: out.near, m: fmt(out.near_m) }) : fill(msg('ui_gothere_at'), { name: out.near }));
      } else { out.level = 'storey'; parts.push(msg('ui_gothere_none')); }
    }
    out.text = parts.join(' · ');
    return out;
  }

  function logLine(r) {
    return '§GO_THERE level=' + r.level + ' storey=' + (r.storey == null ? '' : r.storey) + ' room=' + (r.room == null ? (r.level === 'room' ? '(no name)' : '') : r.room) +
      ' door=' + (r.door != null ? r.door : (r.door_guid ? 'door ' + r.door_n + ' of ' + r.door_total : '')) +
      ' ahead_m=' + (r.ahead_m == null ? '' : r.ahead_m) + ' side=' + (r.side == null ? '' : r.side) + ' side_m=' + (r.side_m == null ? '' : r.side_m) +
      (r.level === 'near' ? ' near=' + r.near + ' near_m=' + r.near_m : '') + ' rooms=' + r.rooms + (r.below_floor ? ' below_floor=1' : '') + (r.storey_from ? ' storey_from=' + r.storey_from : '');
  }

  // ── WO-51 THE WAY IN (pure: the room graph and its functions are handed in; node-testable) ──
  // THE ENTRANCE RULE: the exterior door with the SHORTEST WALK to the clash's room. The model has no "main entrance" flag, so none is invented: RoomGraph.escapeRoute(room) (common/room_graph.js,
  //   one Dijkstra over the room graph; exits = its 'exit' nodes, E4, a door measured to open to the outside) gives the nearest exterior door FROM the room, and every edge weighs the same both ways,
  //   so that is the exterior door with the shortest walk TO the room.
  // THE LINE: shortestPath(room, that door).polyline (the floor-hugging line the egress film draws, viewer/cpe_escape_route.js; cross-storey legs are the graph's own stair flights, E3), reversed so it
  //   runs door -> ... -> the room; its last point (the room's centre) is replaced by the room's door describePlace chose, then the clash point, both at the room's walking height (walkZ, the one height
  //   per storey the drawn line holds; describePlace's floorZ when the graph gives none). No polyline -> the path's own node positions. ONE route, drawn by viewer/route_line.js.
  // Returns { ok:true, points, markers, entrance_guid, entrance_door, rooms_on_route, storey_from, storey_to, length_m, path }  or  { ok:false, why:'no-room'|'no-route' }.
  function _nodePt(n) { return n && _num(n.cx) && _num(n.cy) ? { x: n.cx, y: n.cy, z: _num(n.walkZ) ? n.walkZ : (_num(n.cz) ? n.cz : 0) } : null; }
  function entranceRoute(RG, graph, r) {
    var rg = r && (r.room_guid || r.route_room_guid), fb = r && !r.room_guid && r.route_room_guid ? 'nearest' : null;
    if (!r || !rg || !r.point) return { ok: false, why: 'no-room' };
    var nodes = graph && graph.nodesByGuid, room = nodes ? nodes[rg] : null;
    if (!RG || typeof RG.escapeRoute !== 'function' || !room) return { ok: false, why: 'no-route' };
    var esc = null; try { esc = RG.escapeRoute(graph, rg, { log: function () {} }); } catch (e) { esc = null; }
    if (!esc || !esc.exitGuid || !_num(esc.distance)) return { ok: false, why: 'no-route' };
    var sp = null; try { sp = typeof RG.shortestPath === 'function' ? RG.shortestPath(graph, rg, esc.exitGuid) : null; } catch (e2) { sp = null; }
    var fwd = (sp && sp.path && sp.path.length) ? sp.path : (esc.path || []);
    var poly = (sp && sp.polyline && sp.polyline.length > 1) ? sp.polyline : fwd.map(function (g) { return _nodePt(nodes[g]); }).filter(Boolean);
    if (poly.length < 2) return { ok: false, why: 'no-route' };
    var pts = poly.slice().reverse().map(function (p) { return { x: p.x, y: p.y, z: _num(p.z) ? p.z : 0 }; });
    var z = _num(room.walkZ) ? room.walkZ : (_num(r.floorZ) ? r.floorZ : pts[pts.length - 1].z);
    pts.pop();   // the room's centre: the walk ends at the room's door, then the clash
    var door = _num(r.door_x) && _num(r.door_y) ? { x: r.door_x, y: r.door_y, z: z } : null, clash = { x: r.point.x, y: r.point.y, z: z };
    if (door) pts.push(door);
    pts.push(clash);
    var len = 0; for (var i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z);
    var ex = nodes[esc.exitGuid] || {}, path = fwd.slice().reverse();
    return { ok: true, points: pts, markers: [pts[0]].concat(door ? [door] : []).concat([clash]), entrance_guid: esc.exitGuid,
      entrance_door: _s(ex.name) || String(esc.exitGuid).replace(/^EXIT::/, ''), rooms_on_route: path.filter(function (g) { return nodes[g] && nodes[g].kind === 'room'; }).length,
      storey_from: ex.storey == null ? null : ex.storey, storey_to: room.storey == null ? r.storey : room.storey, length_m: len, path: path, room_fallback: fb };
  }
  function routeLogLine(er, meshes, r) {
    if (er && er.ok) return '§GO_THERE_ROUTE from=entrance entrance_door=' + er.entrance_door + ' rooms_on_route=' + er.rooms_on_route + ' storeys=' + (er.storey_from == null ? '?' : er.storey_from) + '→' +
      (er.storey_to == null ? '?' : er.storey_to) + ' length_m=' + er.length_m.toFixed(1) + ' meshes=' + meshes + (er.room_fallback ? ' room_fallback=' + er.room_fallback : '');
    return '§GO_THERE_ROUTE from=room-door why=' + ((er && er.why) || 'no-route') + ' door=' + (r && r.door_guid ? (r.door || ('door ' + r.door_n + ' of ' + r.door_total)) : '') + ' meshes=' + meshes;
  }

  // ── HUD Step 1d (bim-compiler prompts/HUD_GLASSES_CUES.md "Step 1d"): the steps of the route in words, door to door / room to room. PURE; the ROUTE itself is entranceRoute's — nothing is routed here, only read. ──
  // er = entranceRoute's result, graph = the room graph, r = describePlace's result for the clash (point, clash, text), o = { msg(key), nameOf(rawDoorName) -> the model's plain name }.
  // Steps come from er.path in order (entrance first): an 'exit' node whose own 'doorwp' follows is ONE door; every 'doorwp' is a door; consecutive 'stairwp' are ONE stairs step; a 'room' node that is not the
  // destination is a room to go through; 'spine' / 'circ' (corridor abstractions) are not steps. The last step is the clash (its place text). Each step: { kind, guid, x, y, z, cue (<= 3 words), text }.
  // entrance = { guid, x, y, z, facingDeg }: the entrance door (the route's first point) and the bearing of the route's FIRST LEG (the first drawn-line point >= 0.5 m away; IFC +Y clockwise).
  function _bearing(dx, dy) { return Math.atan2(dx, dy) * 180 / Math.PI; }
  function _cleanRoom(n) { return _s(n).replace(/^[^A-Za-z0-9]+/, ''); }
  function stepsOf(er, graph, r, o) {
    o = o || {}; var msg = function (k) { var t = o.msg ? o.msg(k) : null; return t || DEFAULT_MSG[k] || k; }, nameOf = o.nameOf || function (x) { return x; };
    if (!er || !er.ok || !er.path || !er.path.length) return { ok: false, why: (er && er.why) || 'no-route', steps: [], doors: [], entrance: null };
    var nodes = (graph && graph.nodesByGuid) || {}, path = er.path, raw = [], i, k;
    for (i = 0; i < path.length; i++) {
      var g = path[i], n = nodes[g]; if (!n || !_num(n.cx) || !_num(n.cy)) continue; k = n.kind;
      if (k === 'exit') { var dg = String(g).replace(/^EXIT::/, ''); if (path[i + 1] === dg) continue; raw.push({ kind: 'door', guid: dg, n: n }); }
      else if (k === 'doorwp') { if (raw.length && raw[raw.length - 1].guid === g) continue; raw.push({ kind: 'door', guid: g, n: n }); }
      else if (k === 'stairwp') { if (raw.length && raw[raw.length - 1].kind === 'stairs') continue; raw.push({ kind: 'stairs', guid: g, n: n }); }
      else if (k === 'room' && i > 0 && i < path.length - 1) raw.push({ kind: 'room', guid: g, n: n });
    }
    var names = raw.map(function (x) { return x.kind === 'door' ? (_s(nameOf(_s(x.n.name))) || null) : null; }), cnt = {};
    names.forEach(function (x) { if (x) cnt[x] = (cnt[x] || 0) + 1; });
    var doors = [], dn = 0, steps = raw.map(function (x, j) {
      var st = { kind: x.kind, guid: x.guid, x: x.n.cx, y: x.n.cy, z: _num(x.n.cz) ? x.n.cz : 0, cue: '', text: '' };
      if (x.kind === 'door') {
        dn++; doors.push(x.guid); var nm = names[j] && cnt[names[j]] === 1 ? names[j] : null, dw = nm ? fill(msg('ui_gothere_step_dname'), { name: nm }) : fill(msg('ui_gothere_step_dnum'), { n: dn });
        st.text = fill(msg(dn === 1 ? 'ui_gothere_step_enter' : 'ui_gothere_step_door'), { door: dw }); st.cue = dn === 1 ? msg('ui_gothere_cue_entrance') : fill(msg('ui_gothere_cue_door'), { n: dn }); st.n = dn;
      } else if (x.kind === 'stairs') { st.text = msg('ui_gothere_step_stairs'); st.cue = msg('ui_gothere_cue_stairs'); }
      else { st.place = fill(msg('ui_gothere_room'), { name: _cleanRoom(x.n.name) || x.guid }); st.text = fill(msg('ui_gothere_step_room'), { room: st.place }); st.cue = ''; }   // place: the room's own words, what a scan of it says (Item 3c)
      return st;
    });
    var P = r && r.point;
    if (P && _num(P.x) && _num(P.y)) steps.push({ kind: 'clash', guid: ((r.clash || []).join('|')), x: P.x, y: P.y, z: _num(P.z) ? P.z : 0, cue: msg('ui_gothere_cue_clash'), text: _s(r.text) });
    var pts = er.points || [], p0 = pts[0], face = null;
    if (p0) { for (i = 1; i < pts.length; i++) { var dx = pts[i].x - p0.x, dy = pts[i].y - p0.y; if (Math.hypot(dx, dy) >= 0.5) { face = _bearing(dx, dy); break; } } if (face == null && P) face = _bearing(P.x - p0.x, P.y - p0.y); }
    var first = steps.filter(function (s) { return s.kind === 'door'; })[0];
    var ent = p0 && face != null && first ? { guid: first.guid, x: p0.x, y: p0.y, z: _num(p0.z) ? p0.z : first.z, facingDeg: face } : null;
    return { ok: !!(ent && steps.length), why: ent ? null : 'no-entrance', steps: steps, doors: doors, entrance: ent };
  }

  // SITE STREAM item 3a (prompts/NLP_GUIDED_CATEGORIES.md): a label read on the walk-there route. steps = A._walkThere.steps (stepsOf, in order); idx = the current TARGET index (the non-room steps,
  //   hud_cue.js routeTarget's indexing); known(id) -> { x, y, z, storey, name } of a positioned element of this model, or null. A scan is proof: the caller fixes the point there.
  //   'on'      id is a door / stairs / room of the route -> idx = the target after it (a room: the next target after the room); place = the step's cue, a room's name
  //   'off'     id is another positioned element of the model -> idx unchanged; n_m = whole metres from the SCANNED point to the current target
  //   'refused' anything else (the clash's own guids are never a signpost: it is the destination, not a place on the way)
  function signpostAnchor(steps, idx, id, known) {
    var S = steps || [], T = S.filter(function (x) { return x.kind !== 'room'; }), key = _s(id), cur = Math.max(0, Math.min(idx | 0, T.length - 1));
    if (!key || !T.length) return { kind: 'refused', idx: cur };
    var kn = typeof known === 'function' ? known(key) : null;
    for (var k = 0; k < S.length; k++) {
      var st = S[k]; if (st.kind === 'clash' || String(st.guid) !== key) continue;
      var after = -1;
      if (st.kind === 'room') { for (var m = k + 1; m < S.length; m++) if (S[m].kind !== 'room') { after = T.indexOf(S[m]); break; } }
      else after = T.indexOf(st) + 1;
      if (after < 0 || after > T.length - 1) after = T.length - 1;
      var pt = kn && _num(kn.x) ? kn : { x: st.x, y: st.y, z: st.z, storey: null, name: null };
      return { kind: 'on', idx: after, from: cur, step: st, point: pt, place: st.kind === 'room' ? (_s(st.place) || _s(kn && kn.name) || _s(st.guid)) : (_s(st.cue) || st.kind) };
    }
    var clash = T[T.length - 1] && T[T.length - 1].kind === 'clash' ? String(T[T.length - 1].guid).split('|') : [];
    if (!kn || !_num(kn.x) || !_num(kn.y) || clash.indexOf(key) >= 0) return { kind: 'refused', idx: cur };
    var tg = T[cur];
    return { kind: 'off', idx: cur, from: cur, point: kn, place: _s(kn.name) || key, n_m: Math.round(Math.hypot(tg.x - kn.x, tg.y - kn.y)) };
  }

  // Item 3c (prompts/NLP_GUIDED_CATEGORIES.md): the route's signposts as LABELS, in route order — a door / stairs / room step once each (the clash is never a signpost), named as the voice names
  //   the place on a scan (signpostAnchor's place: a room = its model name, a door / stairs = its cue), payload = the element's GUID (the id signpostAnchor matches). PURE.
  function signpostLabels(steps, known) {
    var out = [], seen = {};
    (steps || []).forEach(function (st) {
      if (!st || st.kind === 'clash' || seen[st.guid]) return; seen[st.guid] = 1;
      var kn = st.kind === 'room' && !st.place && typeof known === 'function' ? known(_s(st.guid)) : null;
      out.push({ guid: _s(st.guid), kind: st.kind, name: st.kind === 'room' ? (_s(st.place) || _s(kn && kn.name) || _s(st.guid)) : (_s(st.cue) || st.kind) });
    });
    return out;
  }
  var API = { signpostAnchor: signpostAnchor, signpostLabels: signpostLabels, stepsOf: stepsOf, describePlace: describePlace, frameOf: frameOf, storeyAt: storeyAt, storeyHeight: storeyHeight, levelCandidates: levelCandidates, round05: round05, distToBox: distToBox,
    roomText: roomText, logLine: logLine, entranceRoute: entranceRoute, nearestRoom: nearestRoom, routeLogLine: routeLogLine, DEFAULT_MSG: DEFAULT_MSG };

  // ───────────────────────────────── the viewer side (a browser only; the pure part above never reads the page) ─────────────────────────────────
  function setupGoThere(A) {
    if (A.openGoThere) return;
    function _msg(k) { return (typeof _TRL !== 'undefined' && _TRL[k]) || DEFAULT_MSG[k] || k; }
    function _q(sql, args) { try { return A.dbQuery(sql, args || []) || []; } catch (e) { return []; } }

    // the model, from the open building. Everything the pure function asks for is read here, once per call.
    // G8g2 (bim-compiler MODELLER_MASTER §RVT-TOUR FIXES): a building opened from an IFC / .rvt has no storey_walkable_raster (an offline build), so the room graph found no door
    // to the outside (exits=0) and "walk there" had no entrance. Built here ONCE per building by the SAME builder the offline script uses (common/storey_raster_build.js), only when the
    // table is absent / empty AND the building keeps its rooms in ifc_spaces; in memory only (A.db), never written to the file. Cost logged per the PERF BUDGET: ms, heap, vertices read.
    function _heapMB() { try { return Math.round(performance.memory.usedJSHeapSize / 1048576); } catch (e) { return -1; } }
    function _ensureRaster() {
      try {
        if (A._rasterDb === A.db) return;   // once per opened db
        A._rasterDb = A.db;
        var have = _q("SELECT name FROM sqlite_master WHERE name='storey_walkable_raster'").length ? _q('SELECT COUNT(*) FROM storey_walkable_raster')[0][0] : 0;
        if (have > 0 || !_q('SELECT 1 FROM ifc_spaces LIMIT 1').length) return;
        var RG = window.RoomGraph, SB = window.StoreyRasterBuild, RealG = window.RealGeometry;
        if (!RG || !SB || !RealG) { console.log('§GO_THERE_RASTER skipped: modules not loaded'); return; }
        var t0 = performance.now(), h0 = _heapMB(), none = function () {};
        var graph = RG.buildGraph(A.dbQuery, { log: none });
        var gi = RealG.buildGeometryIndex(A.db, A.libDb || A.db), verts = 0;
        Object.keys(gi.resolved || {}).forEach(function (h) { var g = gi.resolved[h]; if (g && g.positions) verts += g.positions.length / 3; });
        var built = SB.buildAll(A.dbQuery, gi, graph, none), bytes = 0;
        A.db.run('CREATE TABLE IF NOT EXISTS storey_walkable_raster (storey TEXT PRIMARY KEY, res REAL, x0 REAL, y0 REAL, cols INTEGER, rows INTEGER, bits BLOB)');
        built.forEach(function (e) { A.db.run(SB.rasterToSql(e.raster)); bytes += e.raster.bits.length; });
        if (A._invalidateRoomGraph) A._invalidateRoomGraph();
        console.log('§GO_THERE_RASTER built storeys=' + built.length + ' bytes=' + bytes + ' verts_read=' + Math.round(verts) + ' ms=' + Math.round(performance.now() - t0) + ' heapMB_before=' + h0 + ' heapMB_after=' + _heapMB());
      } catch (e) { console.log('§GO_THERE_RASTER_ERR ' + (e && e.message)); }
    }
    async function _roomsReady() {
      var note = '';
      try {
        await A.loadNavigate();
        _ensureRaster();
        if (A.ensureRooms) { var er = await A.ensureRooms({}); note = 'ensureRooms=' + (er && er.status) + (er && er.rooms != null ? ' rooms=' + er.rooms : ''); }
      } catch (e) { note = 'rooms unavailable: ' + (e && e.message); }
      var g = null; try { g = A.getRoomGraph ? A.getRoomGraph() : null; } catch (e2) { g = null; }
      return { graph: g, note: note };
    }
    function _buildModel(graph, exclude) {
      if (!(A.walkStoreyLevels && A.walkStoreyLevels.length) && A.cacheStoreyLevels) A.cacheStoreyLevels();
      var nodes = graph && graph.nodesByGuid ? graph.nodesByGuid : {};
      var rooms = Object.keys(nodes).map(function (k) { return nodes[k]; }).filter(function (n) { return n.kind === 'room' && n.rects && n.rects.length; });
      // each room's own height range, from the model's IfcSpace rows (centre_z -/+ size_z/2; a multi-rect room: the union)
      var zr = {}, zrows = _q("SELECT COALESCE(room_guid, guid), center_z, size_z FROM spatial_structure WHERE type = 'IfcSpace' AND size_z IS NOT NULL AND center_z IS NOT NULL");
      if (!zrows.length) zrows = _q("SELECT guid, center_z, size_z FROM spatial_structure WHERE type = 'IfcSpace' AND size_z IS NOT NULL AND center_z IS NOT NULL");
      if (!zrows.length) zrows = _q("SELECT guid, center_z, size_z FROM ifc_spaces WHERE size_z IS NOT NULL AND center_z IS NOT NULL");   // G8g: an IFC- / .rvt-opened building keeps its rooms in ifc_spaces
      zrows.forEach(function (r) { var a = r[1] - r[2] / 2, b = r[1] + r[2] / 2, o = zr[r[0]]; zr[r[0]] = o ? [Math.min(o[0], a), Math.max(o[1], b)] : [a, b]; });
      rooms = rooms.map(function (n) { var z = zr[n.guid]; return z ? Object.assign({}, n, { z0: z[0], z1: z[1] }) : n; });
      var doorCache = {};
      function doorsOf(rg) {
        if (doorCache[rg]) return doorCache[rg];
        var seen = {}, out = [];
        (graph && graph.edges || []).forEach(function (e) {
          if (!e.doorGuid || (e.a !== rg && e.b !== rg) || seen[e.doorGuid]) return;
          var n = nodes[e.doorGuid];
          if (!n) { var o = nodes[e.a === rg ? e.b : e.a]; if (o && o.kind === 'exit') n = o; }   // an exit door: its node is the exit point (room_graph E4)
          if (!n || !_num(n.cx) || !_num(n.cy)) return;
          seen[e.doorGuid] = 1;
          out.push({ guid: e.doorGuid, raw: _s(e.doorName || n.name), x: n.cx, y: n.cy });
        });
        // the model's name for each door: element_name through the one humaniser; two doors of one room with the same words -> the raw element_name (it carries the id)
        out.forEach(function (d) { d.name = d.raw ? ((typeof A.friendlyName === 'function') ? A.friendlyName(d.raw, 'IfcDoor') : d.raw) : null; });
        var count = {}; out.forEach(function (d) { if (d.name) count[d.name] = (count[d.name] || 0) + 1; });
        out.forEach(function (d) { if (d.name && count[d.name] > 1) d.name = d.raw; });
        doorCache[rg] = out; return out;
      }
      function roomName(rg) {
        if (/^RM_/.test(rg)) return null;   // a compiled room: the compiler's numbering, not a model name
        var r = _q('SELECT name, object_type FROM spatial_structure WHERE guid = ?', [rg])[0];
        if (!r) r = _q('SELECT name, object_type FROM ifc_spaces WHERE guid = ?', [rg])[0];   // G8g
        if (!r) { var n = nodes[rg]; return n && n.name && n.name !== rg && !/^≈/.test(n.name) ? { number: n.name, kind: null } : null; }
        var kind = _s(r[1]); if (/^COMPILED$/i.test(kind)) return null;
        return { number: _s(r[0]) || null, kind: kind || null };
      }
      // a tag element (BIMTAG_*, item 3b) is never a landmark: it MARKS an element, and that element is the landmark
      function namedNear(p, radius) {
        var rows = _q('SELECT m.guid, m.element_name, m.ifc_class, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y, t.bbox_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid ' +
          "WHERE m.element_name IS NOT NULL AND m.element_name <> '' AND m.guid NOT GLOB 'BIMTAG_*' AND ABS(t.center_x - ?) <= ? + t.bbox_x / 2 AND ABS(t.center_y - ?) <= ? + t.bbox_y / 2 AND ABS(t.center_z - ?) <= ? + t.bbox_z / 2",
          [p.x, radius, p.y, radius, p.z, radius]);
        return rows.filter(function (r) { return exclude.indexOf(r[0]) < 0; }).map(function (r) {
          return { guid: r[0], name: (typeof A.friendlyName === 'function') ? A.friendlyName(r[1], r[2]) : r[1],
            box: { x0: r[3] - r[6] / 2, x1: r[3] + r[6] / 2, y0: r[4] - r[7] / 2, y1: r[4] + r[7] / 2, z0: r[5] - r[8] / 2, z1: r[5] + r[8] / 2 } };
        });
      }
      return { levels: A.walkStoreyLevels, rooms: rooms, doorsOf: doorsOf, roomName: roomName, namedNear: namedNear, msg: _msg };
    }

    // the clash's place, in words. Returns the description (and logs the §GO_THERE line).
    A.describeClashPlace = async function (c) {
      var pt = A._clashPoint(c);
      if (!pt) { console.log('§GO_THERE level=none storey= room= door= ahead_m= side= side_m= (the clash pair has no position)'); return null; }
      var R = await _roomsReady();
      var md = _buildModel(R.graph, [c[0], c[1]]), r = describePlace(pt, md);
      r.point = pt; r.rooms_note = R.note; r.clash = [c[0], c[1]];
      if (!r.room_guid) { var nr = nearestRoom(pt, md, r.storey); if (nr) { r.route_room_guid = nr.guid; r.route_room_m = nr.m; } console.log('§GO_THERE nearest-room storey=' + (r.storey == null ? '' : r.storey) + ' room=' + (nr ? nr.guid + ' m=' + nr.m : 'none')); }   // r.clash: which clash this place is (the Reply compares storeys only for the same pair)
      console.log(logLine(r) + (R.note ? ' (' + R.note + ')' : ''));
      A._goThere = r;
      return r;
    };

    // WO-51: the route from the entrance (entranceRoute above); no room or no route -> today's line, the room's door -> the clash, with the reason logged
    function _friendly(raw) { return typeof A.friendlyName === 'function' ? A.friendlyName(raw, 'IfcDoor') : raw; }
    function _routeLine(r, er0) {
      if (!A.drawRoutePoints) return 0;
      A.clearRoutePoints && A.clearRoutePoints('gothere');
      var g = null; try { g = A.getRoomGraph ? A.getRoomGraph() : null; } catch (e) { g = null; }
      var er = er0 || entranceRoute(root.RoomGraph, g, r), n = 0, st = null;
      if (er.ok) n = A.drawRoutePoints(er.points, er.markers, { owner: 'gothere' });
      else if (r.floorZ != null && r.door_guid) {
        var a = { x: r.door_x, y: r.door_y, z: r.floorZ }, b = { x: r.point.x, y: r.point.y, z: r.floorZ };
        n = A.drawRoutePoints([a, b], [a, b], { owner: 'gothere' });
      }
      A._goThereRoute = er;
      console.log(routeLogLine(er, n, r));
      if (er.ok) { st = stepsOf(er, g, r, { msg: _msg, nameOf: _friendly }); A._goThereSteps = st; console.log('§GO_THERE_STEPS steps=' + st.steps.length + ' doors=' + st.doors.length + ' entrance=' + (st.entrance ? st.entrance.guid : '') + ' facingDeg=' + (st.entrance ? st.entrance.facingDeg.toFixed(1) : '')); }
      if (n > 0) _showDesc(r.text, st && st.ok ? st.steps : null, r);
      if (A.markDirty) A.markDirty();
      return n;
    }
    // HUD Step 1d: "walk there" — the SAME route and box as "Show the way" (one router, one drawer), then the route's steps are kept for the cue (A._walkThere, read by viewer/hud_cue.js).
    //   No place / no route -> { ok:false, why } and nothing is drawn or started. READ THE LOG: §WALK_THERE route=1 steps= doors= entrance= facingDeg= length_m=   |   §WALK_THERE route=0 why=
    A.goThereWalk = async function (c) {
      var r = await A.describeClashPlace(c); if (!r) { console.log('§WALK_THERE route=0 why=no-place'); return { ok: false, why: 'no-place' }; }
      var g = null; try { g = A.getRoomGraph ? A.getRoomGraph() : null; } catch (e) { g = null; }
      var er = entranceRoute(root.RoomGraph, g, r);
      if (!er.ok) { console.log('§WALK_THERE route=0 why=' + er.why); return { ok: false, why: er.why, r: r }; }
      var n = _routeLine(r, er), st = A._goThereSteps;
      if (!(n > 0) || !st || !st.ok) { console.log('§WALK_THERE route=0 why=' + (n > 0 ? 'no-steps' : 'not-drawn')); return { ok: false, why: n > 0 ? 'no-steps' : 'not-drawn', r: r }; }
      A._walkThere = { clash: c, r: r, er: er, steps: st.steps, doors: st.doors, entrance: st.entrance, idx: 0, nfc: null, cam: null };
      var wtNow = A._walkThere;   // item 3a: NFC listens while walking there (hands free; the ONE reader, viewer/anchor_read.js); the camera stays off unless asked
      if (A.lazy) A.lazy('anchor').then(function () { if (A._walkThere === wtNow && window.AnchorRead) wtNow.nfc = window.AnchorRead.nfc(function (id, via) { A.anchorInput(id, via); return false; /* false = keep listening: a route has many signposts */ }); }).catch(function () { /* NFC is optional */ });
      _scanUi(true);
      console.log('§WALK_THERE route=1 steps=' + st.steps.length + ' doors=' + st.doors.length + ' entrance=' + st.entrance.guid + ' facingDeg=' + st.entrance.facingDeg.toFixed(1) + ' length_m=' + er.length_m.toFixed(1));
      return { ok: true, r: r, er: er, steps: st.steps, entrance: st.entrance, meshes: n };
    };

    // M13: frame the WHOLE drawn route from above, inside the middle of the screen (the steps box is above, the clash line below). false = nothing drawn.
    A.goThereFrame = function () {
      if (!A.scene || !A.camera || !A.controls) return false;
      var box = new THREE.Box3(), n = 0; A.scene.traverse(function (m) { if (m.userData && m.userData._routeOwner === 'gothere') { box.expandByObject(m); n++; } });
      if (!n || box.isEmpty()) return false;
      A._camFlyId = (A._camFlyId || 0) + 1;   // the flight to the clash must not overwrite the overview
      if (A.camMoveStop) A.camMoveStop('overview');
      var ctr = box.getCenter(new THREE.Vector3()), dir = new THREE.Vector3(0, 0.87, 0.5).normalize(), fwd = dir.clone().negate();
      var right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, fwd);
      var tanV = Math.tan((A.camera.fov || 60) * Math.PI / 360), tanH = tanV * (A.camera.aspect || 1), dist = 8;
      for (var i = 0; i < 8; i++) {
        var c = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(ctr);
        dist = Math.max(dist, Math.abs(c.dot(right)) / (tanH * 0.85) - c.dot(fwd), Math.abs(c.dot(up)) / (tanV * 0.55) - c.dot(fwd));
      }
      A.camera.position.copy(ctr).addScaledVector(dir, dist); A.controls.target.copy(ctr); A.controls.update();
      if (A.markDirty) A.markDirty();
      console.log('§GO_THERE_FRAME meshes=' + n + ' dist=' + dist.toFixed(1));
      return true;
    };

    // WO-51: while the route is shown, the place in words stays on screen in a small box (#gothere-desc) under the clash buttons; the sheet steps aside so the route is seen. The box closes with the route
    //   (its own close, the sheet's close, a new Go there) and when the clash view is dismissed (viewer/measure.js A._dismissClashes calls A.closeGoThereRoute).
    function _showDesc(text, steps, r) {
      var d = document.getElementById('gothere-desc');
      if (!d) {
        d = document.createElement('div'); d.id = 'gothere-desc';
        d.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 108px);z-index:299;max-width:520px;max-height:30vh;overflow:auto;box-sizing:border-box;' +
          'padding:8px 40px 8px 12px;border-radius:10px;background:rgba(0,0,0,.72);color:#fff;font:600 16px/1.35 sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.45);pointer-events:auto';
        d.innerHTML = '<span id="gothere-desc-text"></span><ol id="gothere-desc-steps" style="margin:6px 0 0;padding-left:22px;font:500 15px/1.4 sans-serif"></ol>';
        var x = document.createElement('button'); x.type = 'button'; x.id = 'gothere-desc-close'; x.textContent = '×'; x.title = _msg('ui_gothere_desc_close'); x.setAttribute('aria-label', _msg('ui_gothere_desc_close'));
        x.style.cssText = 'position:absolute;top:2px;right:2px;width:36px;height:36px;border:0;background:transparent;color:#fff;font:600 22px sans-serif;cursor:pointer';
        x.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        x.addEventListener('click', function (e) { e.stopPropagation(); A.closeGoThereRoute('close'); });
        d.appendChild(x);
        d.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        document.body.appendChild(d);
      }
      d.querySelector('#gothere-desc-text').textContent = text;
      var ol = d.querySelector('#gothere-desc-steps'); ol.innerHTML = '';   // the route IN TEXT, door to door / room to room (HUD Step 1d); empty when there is no entrance route
      (steps || []).forEach(function (s0) { var li = document.createElement('li'); li.textContent = s0.text; li.setAttribute('data-kind', s0.kind); li.setAttribute('data-guid', s0.guid); ol.appendChild(li); });
      ol.style.display = steps && steps.length ? '' : 'none';
      _scanUi(false);   // item 3a-F: the Scan control belongs to walk there only (goThereWalk turns it on); "Show the way" alone has none
      d.style.display = 'block';
      // §PEEK (M15): on a phone the box rests as the level, plus the room only when the model names it
      d._peekText = r && r.storey ? r.storey + (r.room_named && r.room ? ' · ' + r.room : '') : String(text);
      var pk = A.peekPanel && A.peekPanel(d, { id: 'gothere', edge: 'bottom', hide: ['#gothere-desc-text', '#gothere-desc-steps'], line: function () { var s = document.createElement('span'); s.textContent = d._peekText; return s.innerHTML; } });
      if (pk) pk.set(true);
      var p = document.getElementById('gothere-panel'); if (p) p.style.display = 'none';   // the sheet steps aside (not closed: its close would clear the route)
      console.log('§GO_THERE_DESC shown=1 chars=' + String(text).length);
    }
    // clear the route and the box; logs only when something was shown
    A.closeGoThereRoute = function (why) {
      var d = document.getElementById('gothere-desc'), had = !!(d && d.style.display !== 'none'), n = A.clearRoutePoints ? A.clearRoutePoints('gothere') : 0;
      if (d) d.style.display = 'none';
      if (A._walkThere) { if (A._walkThere.nfc) A._walkThere.nfc.stop(); _scanStop('route-' + (why || 'end')); A._walkThere = null; console.log('§WALK_THERE ended why=' + (why || '')); }   // the guidance ends with its route (and its NFC listening + the Scan camera)
      _scanUi(false);
      if (had || n) console.log('§GO_THERE_DESC shown=0 why=' + (why || '') + ' meshes_cleared=' + n);
      if (A.markDirty) A.markDirty();
    };

    A.openGoThere = async function (c) {
      var ID = 'gothere-panel', p = document.getElementById(ID);
      A.closeGoThereRoute('new');
      if (!p) {
        var body = document.createElement('div');
        body.innerHTML = '<div id="gothere-text" style="font:600 22px/1.35 sans-serif;color:#fff;padding:6px 4px 10px;margin-right:34px"></div><div id="gothere-actions" style="display:flex;gap:8px;padding:0 4px 4px"></div>';
        p = A.createPanel(ID, { closable: true, onClose: function () { A.closeGoThereRoute('sheet'); },
          style: { position: 'fixed', top: '120px', left: '8px', zIndex: '1101', width: '340px', padding: '14px 12px' }, content: body });
      }
      var tx = p.querySelector('#gothere-text'), ac = p.querySelector('#gothere-actions');
      tx.textContent = _msg('ui_gothere_wait'); ac.innerHTML = ''; p.style.display = 'block';
      var r = await A.describeClashPlace(c);
      if (!r) { tx.textContent = _msg('ui_gothere_nostorey'); return null; }
      tx.textContent = r.text;
      if (r.level === 'room' && r.door_guid) {
        var b = document.createElement('button'); b.type = 'button'; b.id = 'gothere-route'; b.textContent = _msg('ui_gothere_route');
        b.style.cssText = 'flex:1;min-height:44px;border:0;border-radius:10px;background:#ff9100;color:#000;font:600 17px sans-serif';
        b.addEventListener('click', function () { _routeLine(r); });
        ac.appendChild(b);
      }
      return r;
    };
    // SITE STREAM item 3a-F: the camera Scan control on walk there (prompts/NLP_GUIDED_CATEGORIES.md "Item 3a-F"). The ONE reader (AnchorRead.camera) -> the ONE entry (A.anchorInput, never walkThereAnchor
    //   directly: a pick walk / a mission keeps its priority). One tap = one read: the camera stops after the first code whatever the walk decides (a refused label must not repeat every frame).
    //   READ THE LOG: §WALK_THERE_SCAN on | read via= len= | off why=   (the payload is never logged or written into the page)
    function _camOk() { return typeof window !== 'undefined' && 'BarcodeDetector' in window && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
    function _scanUi(on) {
      var d = document.getElementById('gothere-desc'); if (!d) return null;
      var b = d.querySelector('#gothere-scan'), v = d.querySelector('#gothere-scan-video');
      if (!b) {
        b = document.createElement('button'); b.type = 'button'; b.id = 'gothere-scan'; b.setAttribute('data-trl', 'ui_walk_scan'); b.textContent = _msg('ui_walk_scan');
        b.style.cssText = 'display:none;margin-top:6px;min-height:40px;padding:6px 14px;border:0;border-radius:20px;background:#ff9100;color:#000;font:600 15px sans-serif;cursor:pointer;touch-action:manipulation';
        b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        b.addEventListener('click', function (e) { e.stopPropagation(); if (A._walkThere && A._walkThere.cam) _scanStop('tap'); else _scanStart(); });
        v = document.createElement('video'); v.id = 'gothere-scan-video'; v.setAttribute('playsinline', ''); v.muted = true;
        v.style.cssText = 'display:none;width:100%;max-height:25vh;margin-top:6px;background:#000;border-radius:8px';
        var lb = document.createElement('button'); lb.type = 'button'; lb.id = 'gothere-labels'; lb.setAttribute('data-trl', 'ui_walk_labels'); lb.textContent = _msg('ui_walk_labels');
        lb.style.cssText = 'display:none;margin:6px 0 0 6px;min-height:40px;padding:6px 14px;border:0;border-radius:20px;background:#455a64;color:#fff;font:600 15px sans-serif;cursor:pointer;touch-action:manipulation';
        lb.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        lb.addEventListener('click', function (e) { e.stopPropagation(); A.signpostSheet(); });
        d.appendChild(b); d.appendChild(lb); d.appendChild(v);
      }
      var lb2 = d.querySelector('#gothere-labels'); if (lb2) lb2.style.display = on ? 'inline-block' : 'none';   // Item 3c: the sheet belongs to walk there (its route), whatever the camera
      if (!on) { v.style.display = 'none'; b.style.display = 'none'; return b; }
      b.style.display = _camOk() ? 'inline-block' : 'none';
      if (!_camOk()) console.log('§WALK_THERE_SCAN hidden why=no-camera-scan (NFC still listens)');
      return b;
    }
    function _scanStop(why) {
      var wt = A._walkThere, v = document.getElementById('gothere-scan-video');
      if (v) v.style.display = 'none';
      if (!wt || !wt.cam) return false;
      wt.cam.stop(); wt.cam = null; console.log('§WALK_THERE_SCAN off why=' + why); return true;
    }
    function _scanStart() {
      var wt = A._walkThere, v = document.getElementById('gothere-scan-video'); if (!wt || !v) return;
      var go = function () {
        if (A._walkThere !== wt || wt.cam || !window.AnchorRead) return;
        wt.cam = window.AnchorRead.camera(v, function (id, via) {
          console.log('§WALK_THERE_SCAN read via=' + via + ' len=' + String(id).length);
          if (A.anchorInput) A.anchorInput(id, via);
          v.style.display = 'none'; wt.cam = null;   // the reader stops itself on true (one tap = one read)
          return true;
        });
        if (wt.cam) { v.style.display = 'block'; console.log('§WALK_THERE_SCAN on'); }
      };
      if (window.AnchorRead && A.anchorInput) go(); else if (A.lazy) A.lazy('anchor').then(go).catch(function (e) { console.log('§WALK_THERE_SCAN off why=reader-load ' + e.message); });
    }
    // Item 3c: the signpost label sheet of the open walk-there route — name + a QR of the GUID per signpost (GoThere.signpostLabels), drawn by viewer/qrcode.min.js; its own Print (window.print) and close.
    //   READ THE LOG: §SIGNPOST_SHEET labels= route_steps= qr=
    A.signpostSheet = function () {
      var wt = A._walkThere; if (!wt) { console.log('§SIGNPOST_SHEET none (no walk-there route)'); return 0; }
      var L = signpostLabels(wt.steps, _known), Q = typeof qrcode === 'function' ? qrcode : null, n = 0;
      var old = document.getElementById('signpost-sheet'); if (old) old.remove();
      var sh = document.createElement('div'); sh.id = 'signpost-sheet';
      sh.style.cssText = 'position:fixed;inset:0;z-index:100000;overflow:auto;background:#fff;color:#000;padding:12px;font:15px sans-serif';
      var bar = document.createElement('div'); bar.style.cssText = 'margin-bottom:10px';
      [['signpost-sheet-print', '⎙', function () { try { window.print(); } catch (e) {} }], ['signpost-sheet-close', '×', function () { sh.remove(); }]].forEach(function (x) {
        var bt = document.createElement('button'); bt.type = 'button'; bt.id = x[0]; bt.textContent = x[1]; bt.style.cssText = 'min-width:44px;min-height:40px;margin-right:8px;font:600 18px sans-serif'; bt.addEventListener('click', x[2]); bar.appendChild(bt); });
      sh.appendChild(bar);
      L.forEach(function (l) {
        var c = document.createElement('div'); c.className = 'signpost-label'; c.setAttribute('data-guid', l.guid); c.setAttribute('data-kind', l.kind);
        c.style.cssText = 'display:inline-block;vertical-align:top;margin:6px;padding:10px;border:1px solid #000;border-radius:6px;text-align:center;min-width:150px;break-inside:avoid';
        var t = document.createElement('div'); t.textContent = l.name; t.style.cssText = 'font-weight:600;margin-bottom:6px'; c.appendChild(t);
        if (Q) { var q = Q(0, 'M'); q.addData(l.guid); q.make(); var im = document.createElement('img'); im.alt = 'QR'; im.setAttribute('data-qr', l.guid); im.src = q.createDataURL(4, 8); im.style.cssText = 'width:120px;height:120px;image-rendering:pixelated'; c.appendChild(im); n++; }
        sh.appendChild(c);
      });
      document.body.appendChild(sh);
      console.log('§SIGNPOST_SHEET labels=' + L.length + ' route_steps=' + wt.steps.length + ' qr=' + n + (Q ? '' : ' (no qrcode lib: names only)'));
      return L.length;
    };
    // SITE STREAM item 3a: a label read while walking there (the entry viewer/anchor_read.js A.anchorInput hands it here when no pick walk / mission task is open).
    //   The scan FIXES the point (the walk camera at the scanned element, eye height on its storey: NL rule 6), nothing is posted; the voice says where (QR SIGNPOST rule 5).
    function _known(id) {
      var r = A.dbQuery("SELECT m.element_name, m.storey, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.guid = ?", [id]);
      if (!r || !r.length) { try { r = A.dbQuery("SELECT s.name, (SELECT p.name FROM spatial_structure p WHERE p.guid = s.parent_guid), s.center_x, s.center_y, s.center_z FROM spatial_structure s WHERE s.guid = ? AND s.type = 'IfcSpace'", [id]); } catch (e) { r = null; }
        if (!r || !r.length) { try { r = A.dbQuery("SELECT s.name, s.storey, s.center_x, s.center_y, s.center_z FROM ifc_spaces s WHERE s.guid = ?", [id]); } catch (e2) { r = null; } }   // G8g: the IFC-opened building's rooms   // Item 4a: a ROOM (HHS keeps its rooms in spatial_structure, not elements_meta)
        if (r && r.length) r[0][0] = fill(_msg('ui_gothere_room'), { name: _cleanRoom(r[0][0]) || id }); }
      if (!r || !r.length || !_num(r[0][2]) || !_num(r[0][3])) return null;
      return { name: _s(r[0][0]).replace(/\s*\[.*\]\s*$/, '').replace(/:\d+$/, ''), storey: r[0][1], x: r[0][2], y: r[0][3], z: _num(r[0][4]) ? r[0][4] : 0 };
    }
    function _fixPoint(pt) {
      if (!pt || !A.camera || !A.ifc2three) return false;
      if (A.cacheStoreyLevels && !(A.walkStoreyLevels && A.walkStoreyLevels.length)) A.cacheStoreyLevels();
      var lv = (A.walkStoreyLevels || []).filter(function (l) { return pt.storey != null && l.storey === pt.storey; })[0], z = lv ? lv.floorZ : pt.z;
      var p3 = A.ifc2three(pt.x, pt.y, z); A.camera.position.set(p3.x, p3.y + (A.WALK_EYE_HEIGHT || 1.6), p3.z);
      if (A.markDirty) A.markDirty(); return true;
    }
    A.walkThereAnchor = function (id, via) {
      var wt = A._walkThere; if (!wt) return false;
      var r = signpostAnchor(wt.steps, wt.idx, id, _known), T = wt.steps.filter(function (x) { return x.kind !== 'room'; }), lines = [], moved = false;
      if (r.kind === 'refused') lines.push(_msg('pick_label_unknown'));
      else {
        moved = _fixPoint(r.point);
        lines.push(fill(_msg('walk_at_place'), { place: r.place }));
        wt.idx = r.idx;   // ONE owner of the cue index: the pure signpostAnchor (unchanged when off the route)
        if (r.kind === 'on') { var nx = T[r.idx]; if (nx && nx.kind !== 'clash' && nx.text) lines.push(nx.text); }
        else lines.push(fill(_msg('pick_still_out'), { n: r.n_m }));
      }
      console.log('§WALK_THERE_ANCHOR kind=' + r.kind + ' via=' + via + ' idx=' + r.from + '->' + r.idx + (r.kind === 'off' ? ' n_m=' + r.n_m : '') + ' moved=' + moved + ' said=' + JSON.stringify(lines));
      if (r.kind !== 'refused') _here(r.point, lines);   // Item 4a: what is AT the scanned point joins the same turn
      else if (A.talkSay) A.talkSay(lines.join(' '));
      return r.kind !== 'refused';
    };
    A.walkThereAnchor.active = function () { return !!A._walkThere; };
    // Item 4a: WHAT'S HERE (viewer/whats_here.js, its own lazy row) with the anchor's lines as the lead; the module not loadable -> the lines alone
    function _here(pt, lines) {
      var say = function () { if (A.talkSay) A.talkSay(lines.join(' ')); };
      if (typeof A.whatsHere === 'function') { A.whatsHere(pt, lines); return; }
      if (A.lazy) A.lazy('whatshere').then(function () { if (typeof A.whatsHere === 'function') A.whatsHere(pt, lines); else say(); }).catch(say); else say();
    }
    // Item 4a: a label read with NO walk open (the entry viewer/anchor_read.js A.anchorInput, its 4th consumer): a known element -> "You are at <name>." + what is here; while walking the point is FIXED
    //   there (NL rule 6, the same _fixPoint as walk there); unknown -> refused once. Nothing is posted. READ THE LOG: §HERE_ANCHOR known= via= moved=
    A.hereAnchor = function (id, via) {
      var kn = _known(_s(id));
      if (!kn) { console.log('§HERE_ANCHOR known=0 via=' + via); if (A.talkSay) A.talkSay(_msg('pick_label_unknown')); return false; }
      var moved = A.walkModeActive ? _fixPoint(kn) : false, lines = [fill(_msg('walk_at_place'), { place: kn.name || _s(id) })];
      console.log('§HERE_ANCHOR known=1 via=' + via + ' moved=' + moved + ' name=' + JSON.stringify(kn.name));
      kn.id = _s(id);   // Item 4b: the anchored id (a bin's id = its M_Locator_ID: whats_here.js offers the bin's contents)
      _here(kn, lines);
      return true;
    };
    console.log('§GO_THERE_READY');
  }

  root.GoThere = API; root.setupGoThere = setupGoThere;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
