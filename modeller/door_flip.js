// SPDX-License-Identifier: MIT
// door_flip.js — §FLIP turn a door over: its hinges to the other jamb, or its opening to the other side of the wall (prompts/SPEC_REVIT_LENS.md §10.4 — Witness: W-DOOR-FLIP). Read the log after every run.
// The one owner of what a flip is. ONE GEOM_PARAM {parent, path: 'flipHand' | 'flipSide', value: [nx, ny, off] | null}: the upright plane its shape is mirrored in, in the door's own frame,
// `off` metres from its own middle: the middle of the hole for the hinges, the middle of the wall for the side, so the door stays in its hole. designer_param.js puts it on the row (P.flip), bonsai_library.js foldInsert mirrors.
// What the file states about the swing (OpenBuildingDb.doorOf: the operation and its axes) turns with it, for the IFC and the 2D plan made from that. Nothing is guessed: a shape that looks the same turned over, with no stated swing, is said to be so.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DoorFlip = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§FLIP', SAME = 0.002, NAME = { flipHand: 'hinges on the other side', flipSide: 'opens to the other side of the wall' };

  /** Mirror positions in the planes of P.flip, about the middle of bbox. @returns {{positions: Float32Array, indices: Uint32Array}} new arrays; an odd number of mirrors turns the triangles round again. */
  function mirror(positions, indices, bbox, flip) {
    var p = Float32Array.from(positions), ix = Uint32Array.from(indices), L = [flip.flipHand, flip.flipSide].filter(Boolean), mx = (bbox[0] + bbox[1]) / 2, my = (bbox[2] + bbox[3]) / 2;
    L.forEach(function (q) { for (var i = 0; i < p.length; i += 3) { var d = 2 * ((p[i] - mx) * q[0] + (p[i + 1] - my) * q[1] - q[2]); p[i] -= d * q[0]; p[i + 1] -= d * q[1]; } });
    if (L.length % 2) for (var t = 0; t + 2 < ix.length; t += 3) { var a = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = a; } return { positions: p, indices: ix };
  }
  /** Is the shape its own mirror image in the plane (normal n, at n·p = c)? Every corner has one where its image falls, to 2 mm. */
  function sameTurned(p, n, c) {
    var G = new Set(), k = function (x, y, z) { return Math.round(x / SAME) + ',' + Math.round(y / SAME) + ',' + Math.round(z / SAME); }, i; for (i = 0; i < p.length; i += 3) G.add(k(p[i], p[i + 1], p[i + 2]));
    var near = function (x, y, z) { for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) for (var d = -1; d < 2; d++) if (G.has(k(x + a * SAME, y + b * SAME, z + d * SAME))) return true; return false; };
    for (i = 0; i < p.length; i += 3) { var d2 = 2 * (p[i] * n[0] + p[i + 1] * n[1] - c); if (!near(p[i] - d2 * n[0], p[i + 1] - d2 * n[1], p[i + 2])) return false; } return true;
  }
  /** A stated swing turned with its door: { op, x, y } (horizontal). row = {operation_type, x_axis, y_axis}, the axes as arrays or as the database's text. A door opens to +y of its axes, LEFT = its hinges at -x (IFC's IfcDoorTypeOperationEnum).
   * Turned by drot degrees; its hinges swapped: the other name; its side swapped: the axes half a turn round, and the other name, for the hinges stay at their jamb. null when none is stated. */
  function swing(row, flip, drot) {
    var V = function (v) { return typeof v === 'string' ? JSON.parse(v) : v; }; if (!row || !row.operation_type || !row.x_axis || !row.y_axis || /NOTDEFINED|USERDEFINED/.test(row.operation_type)) return null; var X = V(row.x_axis), Y = V(row.y_axis), Z = row.z_axis ? V(row.z_axis) : [0, 0, 1]; if (Math.abs(Z[2] - 1) > 1e-6) return null;
    var a = (drot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), R = function (v) { return [c * v[0] - s * v[1], s * v[0] + c * v[1]]; }, x = R(X), y = R(Y), op = row.operation_type, f = flip || {};
    if (f.flipSide) { x = [-x[0], -x[1]]; y = [-y[0], -y[1]]; } if (!!f.flipHand !== !!f.flipSide) op = op.replace(/LEFT|RIGHT/g, function (w) { return w === 'LEFT' ? 'RIGHT' : 'LEFT'; }); return { op: op, x: x, y: y };
  }
  /** §12 (SPEC_REVIT_LENS.md — Witness: W-DOOR-SWING) What the file states, in the door's OWN frame (its mesh's, at its placement p): the `swing` a row carries into another wall, model or library. null when none is stated, or the door is tilted. */
  function own(row, p) {
    var pl = p || {}, s = pl.rotX || pl.rotY ? null : swing(row, null, -(pl.rot || 0)), r9 = function (v) { return v.map(function (q) { return Math.round(q * 1e9) / 1e9 + 0; }); }; return s && { operation_type: s.op, x_axis: r9(s.x), y_axis: r9(s.y), overall_width: +row.overall_width ? r9([+row.overall_width])[0] : null };
  }
  /** The swing of a door as it stands now: by its row's own word (P.swing), else by the opened file's (row). drot = what it was turned after it was placed. */
  function standing(P, row, flip, drot) { return P.swing ? swing(P.swing, flip, ((P.placement || {}).rot || 0) + (drot || 0)) : swing(row, flip, drot); }

  // ---- browser only below ----
  var ctx = null, box = null; var par = function (o) { return typeof o.parameters === 'string' ? JSON.parse(o.parameters) : o.parameters || {}; };
  var flat = function (m) { return { p: m.geometry.attributes.position.array, i: m.geometry.index.array }; };
  /** Read the opened file's database, so that carried() can answer at once. */
  async function ready() { if (window.__dwBuf && window.OpenBuildingDb) await window.OpenBuildingDb.get(); }
  /** What a copy of door fid takes along: { swing: the file's word in the door's own frame | null, flip: its turns (designer_param.js flipOf) | null }. Call ready() before. */
  function carried(fid, P) {
    var O = window.OpenBuildingDb, g = (window.__arcGuidByFid || {})[fid], db = O && O.now(), D = window.DesignerParam; return { swing: P.swing || (db && g ? own(O.doorOf(db, g), P.placement) : null), flip: D ? D.flipOf(fid) : null };
  }
  /** The mirror plane for a door as it stands: { value, plain } or { why }. */
  async function planeOf(fid, path) {
    var B = window.Bonsai, DP = await B.paramLib(), HH = await B.holeLib(), ops = B.oplog._geomOps(), o = ops.find(function (x) { return x.id === fid; }), P = o && par(o); if (!o || o.op_type !== 'GEOM_INSERT' || !P.placement) return { why: 'Select a door first.' };
    if (P.placement.rotX || P.placement.rotY) return { why: 'This door is placed with a tilt: it cannot be turned over.' };
    var net = B._netMaps(ops), mv = net.moveBy.get(fid), r = DP.resolve(o, ops), Q = Object.assign({}, par(r)); delete Q.flip; var F = B.library.foldInsert(Object.assign({}, r, { parameters: Q }), mv, net.gridBy.get(fid)), part = { p: F.positions, i: F.indices };
    // the door's own middle, in its own frame turned with it
    var yaw = ((P.placement.rot || 0) + ((mv && mv.drot) || 0)) * Math.PI / 180, c = Math.cos(yaw), s = Math.sin(yaw), b = [Infinity, -Infinity, Infinity, -Infinity]; for (var i = 0; i < part.p.length; i += 3) { var u = c * part.p[i] + s * part.p[i + 1], v = c * part.p[i + 1] - s * part.p[i]; b = [Math.min(b[0], u), Math.max(b[1], u), Math.min(b[2], v), Math.max(b[3], v)]; }
    var lx = (b[0] + b[1]) / 2, ly = (b[2] + b[3]) / 2, mid = [c * lx - s * ly, s * lx + c * ly];
    var idx = B.relations.index(), host = idx ? idx.hostOf[fid] : null, hm = host != null ? B.meshFor(+host) || B.meshFor(host) : null, W = hm ? flat(hm) : null, hole = W ? HH.read(W, part) : null, across = hole && hole.ok ? hole.yaw : HH.across(W ? W.p : part.p, W ? W.i : part.i); if (across == null) return { why: 'This door has no upright face to turn it over by.' };
    var n = path === 'flipSide' ? [Math.cos(across), Math.sin(across)] : [-Math.sin(across), Math.cos(across)], at = mid[0] * n[0] + mid[1] * n[1];
    if (hole && hole.ok) { var q = hole.openingBox, k = path === 'flipSide' ? 0 : 1; at = hole.origin[0] * n[0] + hole.origin[1] * n[1] + (q.c1[k] + q.c2[k]) / 2; }   // the wall's middle, or the hole's
    return { value: [c * n[0] + s * n[1], c * n[1] - s * n[0], at - mid[0] * n[0] - mid[1] * n[1]], plain: sameTurned(part.p, n, at), host: host, hole: hole && (hole.ok ? 'read' : hole.reason) };
  }
  /** Turn the door over, or back: one row. */
  async function flip(fid, path) {
    var DP = await window.Bonsai.paramLib(), was = (DP.flipOf(fid) || {})[path] || null, r = was ? { value: null } : await planeOf(fid, path), say = function (w) { ctx.setStat('⛔ ' + w); ctx.toast('⛔ ' + w, 'error'); console.log(TAG + '-REFUSE fid=' + fid + ' path=' + path + ' why=' + w + ' (nothing committed)'); return { ok: false, why: w }; };
    if (r.why) return say(r.why); await ready(); var sw = swing(carried(fid, par(DP.rowOf(fid, DP.liveOps()))).swing, null, 0);
    if (r.plain && !sw) return say('This door\'s shape is a plain leaf: it looks the same turned over, and nothing says which way it opens. There is nothing to turn.');
    if (!was && r.plain && path === 'flipHand' && !/LEFT|RIGHT/.test(sw.op)) return say('This door has a leaf at each side: with its hinges swapped it is the same door. There is nothing to turn.');
    var k = await window.Bonsai.oplog.commit({ op_type: 'GEOM_PARAM', parameters: { parent: fid, path: path, value: r.value } }, {}); ctx.audioCue('commit'); ctx.syncHistory();
    ctx.setStat('Door #' + fid + (was ? ': turned back' : ': ' + NAME[path]) + (r.plain ? '. Its shape looks the same; the plan and the IFC say it' : '') + ' (Ctrl+Z undoes it)'); console.log(TAG + ' commit fid=' + fid + ' path=' + path + ' value=' + JSON.stringify(r.value) + ' plain=' + !!r.plain + ' stated=' + (sw ? sw.op : 'none') + ' hole=' + (r.hole || 'none') + ' verify=' + k.verify); return { ok: true, plain: !!r.plain };
  }
  function paint() { var ids = Array.from(window.Bonsai._selSet || []); box.style.display = ids.length === 1 && ctx.classOf(ids[0]) === 'IfcDoor' ? 'flex' : 'none'; }
  /** The two buttons beside a selected door's sizes. c = { row, classOf, setStat, toast, syncHistory, audioCue } */
  function mount(c) {
    ctx = c; box = document.createElement('div'); box.id = 'dim-flip'; box.style.cssText = 'display:none;pointer-events:auto;gap:4px;align-items:center'; c.row.appendChild(box);
    [['flipHand', 'Swap hinges', 'The door hinges on its other side'], ['flipSide', 'Swap side', 'The door opens to the other side of the wall']].forEach(function (q) { var b = document.createElement('button'); b.dataset.flip = q[0]; b.textContent = q[1]; b.title = q[2] + '. Press again to turn it back'; b.style.cssText = 'background:#13151a;border:1px solid #2c303a;border-radius:5px;color:#c7cdd8;padding:5px 8px;font-size:11px;cursor:pointer';
      b.onclick = function () { var f = Array.from(window.Bonsai._selSet || [])[0]; b.blur(); flip(f, q[0]).catch(function (e) { c.setStat('FAIL ' + e.message); console.warn(TAG + ' fail ' + e.message); }); }; box.appendChild(b); });
    window.addEventListener('dagevu:select', paint); window.addEventListener('bonsai:oplog', paint); paint();
  }
  return { mirror: mirror, sameTurned: sameTurned, swing: swing, own: own, standing: standing, ready: ready, carried: carried, planeOf: planeOf, flip: flip, mount: mount };
});
