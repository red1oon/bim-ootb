// SPDX-License-Identifier: MIT
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// # ⚠ DO NOT REMOVE — SPEC: bim-ootb prompts/RVT_LANE.md §RVT-HYBRID SPEC (Witness: W-RVT-HYBRID, viewer/tests/witness_rvt_hybrid.mjs). Read the § log after every run.
// ISSUE: a .rvt opened as a full IFC text writes every saved mesh as STEP text (92 % of a 349 MB string on a team file) only for web-ifc to
//        mesh it again. The reader already holds those triangles.
// WHAT:  pure, dual export (the tab's rvt_worker.js + the Node witness). split(model) = the ONE rule of which entities may go direct;
//        meshes(glb, direct) = the reader's own triangles for them (its GLB writer), in the frame viewer/import_worker.js has after its own
//        Y-up -> Z-up step, keyed by the IFC Tag (the reader's ElementId, entity.type_guid); slim(model, byTag) = the model copy the IFC is
//        written from (only the meshed entities lose their solid_shape). No geometry is computed here: vertices are the reader's, only placed
//        by its own node matrices.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RvtDirectMesh = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // The saved MESH forms go direct: the reader's GLB draws them vertex for vertex. A parametric body (PlacedExtrusion, SweptPath, Compound, …)
  // stays in the IFC, where web-ifc builds it from its parameters as today: measured 2026-12-21 (W-RVT-HYBRID iteration 1), the GLB writer
  // draws a SweptPath beam as a box (3,469 new boxes on a team structure file) and a circle extrusion at its own segment count.
  var MESH_FORMS = { TriangulatedFaceSet: 1, FacetedBrep: 1 };
  // split(model) -> { direct: {entityIndex: tag}, count, kept: {hosts, dup_tag, no_tag, parametric: {form: n}} }
  // direct = an entity whose solid_shape is a saved mesh (MESH_FORMS) and that hosts no opening: an opening's host keeps its solid_shape in the slim IFC so
  // web-ifc cuts it as today. A host = named by a filler's host_element_index or by any opening entity's `host`. An ElementId that is not
  // unique among the candidates stays on the IFC too (the Tag would not name one element).
  function split(model) {
    var E = model.entities || [], hosts = {}, i, e, cand = [], tags = {};
    for (i = 0; i < E.length; i++) {
      e = E[i]; if (!e) continue;
      if (e.kind === 'BuildingElement' && e.host_element_index != null) hosts[e.host_element_index] = 1;
      if (e.host != null) hosts[e.host] = 1;
    }
    var kept = { hosts: 0, dup_tag: 0, no_tag: 0, parametric: {} };
    for (i = 0; i < E.length; i++) {
      e = E[i]; if (!e || !e.solid_shape) continue;
      var form = Object.keys(e.solid_shape)[0];
      if (!MESH_FORMS[form]) { kept.parametric[form] = (kept.parametric[form] || 0) + 1; continue; }
      if (hosts[i]) { kept.hosts++; continue; }
      var tag = e.type_guid != null ? String(e.type_guid) : '';
      if (!tag) { kept.no_tag++; continue; }
      cand.push(i); tags[tag] = (tags[tag] || 0) + 1;
    }
    var direct = {}, count = 0;
    cand.forEach(function (j) { var t = String(E[j].type_guid); if (tags[t] === 1) { direct[j] = t; count++; } else kept.dup_tag++; });
    return { direct: direct, count: count, kept: kept };
  }
  // slim(model, byTag) -> the model copy the IFC is written from: ONLY the entities that got a direct mesh lose their solid_shape (an entity
  // whose mesh the GLB could not give keeps it, so web-ifc draws it as today: never a stand-in). stripped = the Tags taken out, read back
  // from the copy itself (import_worker.js counts any of them drawn without a direct mesh as missing = FAIL).
  function slim(model, byTag) {
    var stripped = [], ents = (model.entities || []).map(function (x) {
      if (!x || !x.solid_shape || x.type_guid == null || !byTag[String(x.type_guid)]) return x;
      return Object.assign({}, x, { solid_shape: null });
    });
    ents.forEach(function (x, j) { if (x && !x.solid_shape && model.entities[j].solid_shape) stripped.push(String(x.type_guid)); });
    return { model: Object.assign({}, model, { entities: ents }), stripped: stripped };
  }

  // column-major 4x4 (glTF)
  function mul(P, Q) { var R = new Array(16).fill(0); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) for (var k = 0; k < 4; k++) R[j * 4 + i] += P[k * 4 + i] * Q[j * 4 + k]; return R; }
  var I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

  // meshes(glbBytes, direct) -> { byTag: {tag: {o: [x,y,z], positions: Float32Array (relative to o), indices: Uint32Array}}, stats }
  // glb = the reader's modelToGlb over the SAME entity array split() judged (extras.entityIndex indexes it). World = the glTF scene's own
  // node matrices (metres, Y-up), then (x, -z, y): the same swap viewer/import_worker.js applies to web-ifc's output. o = the element's first
  // world vertex (float64), so a georeferenced model keeps its precision in float32 offsets.
  // The reversed copy (rvt-rs body_geometry two_sided(): second half of a primitive's indices = the first half, each triangle's 2nd / 3rd
  // index swapped) is dropped only when that holds for every index; three.js draws both sides of one triangle (material double-sided).
  function meshes(glb, direct) {
    var u8 = glb instanceof Uint8Array ? glb : new Uint8Array(glb), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not a GLB');
    var jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + jl))), bin = 20 + jl + 8;
    var stats = { nodes: 0, primitives: 0, reversed_dropped: 0, reversed_kept: 0, refused: {}, triangles: 0, vertices: 0 };
    var refuse = function (why) { stats.refused[why] = (stats.refused[why] || 0) + 1; };
    var acc = function (i) {
      var a = J.accessors[i], bv = J.bufferViews[a.bufferView], C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType];
      var nc = { SCALAR: 1, VEC3: 3 }[a.type];
      if (!C || !nc || (bv.byteStride && bv.byteStride !== nc * C.BYTES_PER_ELEMENT)) return null;
      var off = u8.byteOffset + bin + (bv.byteOffset || 0) + (a.byteOffset || 0);
      return new C(u8.buffer.slice(off, off + a.count * nc * C.BYTES_PER_ELEMENT));
    };
    var parts = {};   // entityIndex -> [{W: Float64Array world Z-up, F: Uint32Array}]
    var walk = function (ni, PM) {
      var nd = J.nodes[ni];
      if (nd.translation || nd.rotation || nd.scale) { refuse('node_trs'); return; }
      var M = nd.matrix ? mul(PM, nd.matrix) : PM, ei = nd.extras && nd.extras.entityIndex;
      if (nd.mesh != null && ei != null && direct[ei] != null) {
        stats.nodes++;
        J.meshes[nd.mesh].primitives.forEach(function (p) {
          stats.primitives++;
          if (p.mode != null && p.mode !== 4) return refuse('mode_not_triangles');
          var pos = acc(p.attributes.POSITION); if (!pos) return refuse('position_layout');
          var ix = p.indices != null ? acc(p.indices) : null;
          if (p.indices != null && !ix) return refuse('index_layout');
          if (!ix) { ix = new Uint32Array(pos.length / 3); for (var q = 0; q < ix.length; q++) ix[q] = q; }
          var n = ix.length, keep = n;
          if (n % 6 === 0) {
            var h = n / 2, rev = true;
            for (var k = 0; k < h && rev; k += 3) rev = ix[h + k] === ix[k] && ix[h + k + 1] === ix[k + 2] && ix[h + k + 2] === ix[k + 1];
            if (rev) { keep = h; stats.reversed_dropped++; } else stats.reversed_kept++;
          } else stats.reversed_kept++;
          var W = new Float64Array(pos.length);
          for (var v = 0; v < pos.length; v += 3) {
            var x = pos[v], y = pos[v + 1], z = pos[v + 2];
            var gx = M[0] * x + M[4] * y + M[8] * z + M[12], gy = M[1] * x + M[5] * y + M[9] * z + M[13], gz = M[2] * x + M[6] * y + M[10] * z + M[14];
            W[v] = gx; W[v + 1] = -gz; W[v + 2] = gy;   // glTF Y-up -> IFC Z-up, as import_worker.js
          }
          (parts[ei] || (parts[ei] = [])).push({ W: W, F: Uint32Array.from(ix.subarray(0, keep)) });
        });
      }
      (nd.children || []).forEach(function (c) { walk(c, M); });
    };
    (J.scenes[J.scene || 0].nodes || []).forEach(function (n) { walk(n, I4); });
    var byTag = {};
    Object.keys(parts).forEach(function (ei) {
      var ps = parts[ei], nv = 0, nf = 0; ps.forEach(function (p) { nv += p.W.length; nf += p.F.length; });
      if (!nv || !nf) return;
      var o = [ps[0].W[0], ps[0].W[1], ps[0].W[2]], P = new Float32Array(nv), F = new Uint32Array(nf), pv = 0, pf = 0;
      ps.forEach(function (p) {
        var base = pv / 3;
        for (var v = 0; v < p.W.length; v += 3) { P[pv++] = p.W[v] - o[0]; P[pv++] = p.W[v + 1] - o[1]; P[pv++] = p.W[v + 2] - o[2]; }
        for (var f = 0; f < p.F.length; f++) F[pf++] = p.F[f] + base;
      });
      byTag[direct[ei]] = { o: o, positions: P, indices: F };
      stats.triangles += nf / 3; stats.vertices += nv / 3;
    });
    stats.meshes = Object.keys(byTag).length;
    return { byTag: byTag, stats: stats };
  }

  // the transfer list of a byTag map (postMessage moves the buffers, no copy)
  function transferables(byTag) { var t = []; for (var k in byTag) t.push(byTag[k].positions.buffer, byTag[k].indices.buffer); return t; }

  return { MESH_FORMS: MESH_FORMS, split: split, slim: slim, meshes: meshes, transferables: transferables };   // the kill switch lives in rvt_saved_params.js hybridOn (one owner)
});
