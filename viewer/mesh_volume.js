// mesh_volume.js — NL G14c: volume DERIVED from the element meshes (prompts/NLP_GUIDED_CATEGORIES.md §G14c). Pure: no DOM / THREE / sql.js.
// volumeOf(verticesF32, facesU32) -> {vol, closed}   vol = |sum a.(b x c)| / 6 (signed-tetrahedron sum, Float64), raw blob coordinates.
//   closed = after welding xyz rounded to 5 decimals, every non-degenerate edge is used by exactly 2 triangles, in opposite directions
//   (consistently oriented: the condition under which the signed sum IS the enclosed volume). Never a bounding box.
// fromBlobs(vBlob, fBlob) -> {vol, closed} | null   one element's sql.js blobs -> volumeOf (null = no usable geometry).
// derive(exec, guidSql, guidParams) -> {vol, n, closed, open, missing}   exec(sql, params) returns the sql.js shape [{columns, values}].
//   Blob layout (viewer/vertex_weld.js): component_geometries.vertices Float32 xyz, faces Uint32 index triples; element_instances(guid, geometry_hash).
//   vol sums the CLOSED meshes only; the caller (BimDecoder.formatDerived) refuses when any mesh is open and states the missing ones.
(function (root) {
  var Q = 1e5;   // weld grid: 5 decimals (m) — the measured rule
  function volumeOf(v, f) {
    var nv = (v && v.length / 3) | 0, nf = (f && f.length / 3) | 0, i;
    if (nv < 3 || nf < 1) return { vol: 0, closed: false };
    var id = new Int32Array(nv), map = new Map(), next = 0;
    for (i = 0; i < nv; i++) {
      var k = Math.round(v[3 * i] * Q) + ',' + Math.round(v[3 * i + 1] * Q) + ',' + Math.round(v[3 * i + 2] * Q);
      var w = map.get(k); if (w === undefined) { w = next++; map.set(k, w); } id[i] = w;
    }
    var s = 0, edges = new Map(), M = next + 1;
    for (i = 0; i < nf; i++) {
      var a = f[3 * i], b = f[3 * i + 1], c = f[3 * i + 2];
      if (a >= nv || b >= nv || c >= nv) return { vol: 0, closed: false };
      var ax = v[3 * a], ay = v[3 * a + 1], az = v[3 * a + 2], bx = v[3 * b], by = v[3 * b + 1], bz = v[3 * b + 2], cx = v[3 * c], cy = v[3 * c + 1], cz = v[3 * c + 2];
      s += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
      var W = [id[a], id[b], id[c]];
      for (var e = 0; e < 3; e++) {
        var p = W[e], q = W[(e + 1) % 3]; if (p === q) continue;   // degenerate edge after the weld
        var key = p < q ? p * M + q : q * M + p, r = edges.get(key);
        if (!r) { r = [0, 0]; edges.set(key, r); }
        r[0]++; r[1] += p < q ? 1 : -1;   // [uses, direction balance]
      }
    }
    var closed = edges.size > 0;
    edges.forEach(function (r) { if (r[0] !== 2 || r[1] !== 0) closed = false; });
    return { vol: Math.abs(s) / 6, closed: closed };
  }
  function _f32(b) { return b && b.byteLength >= 36 ? new Float32Array(b.buffer, b.byteOffset, b.byteLength >> 2) : null; }
  function _u32(b) { return b && b.byteLength >= 12 ? new Uint32Array(b.buffer, b.byteOffset, b.byteLength >> 2) : null; }
  function _blob(x) {   // sql.js gives Uint8Array; byteOffset must be 4-aligned for a typed view — copy when it is not
    if (!x || !x.byteLength) return null;
    return x.byteOffset % 4 ? new Uint8Array(x) : x;
  }
  // fromBlobs(verticesBlob, facesBlob) -> {vol, closed} | null (null = no usable geometry). The ONE blob->volume path: derive()
  // and the 6D carbon step (carbon_6d.js, bim-compiler prompts/EU_COMPLIANCE_STATEMENTS.md §5.3) both go through it.
  function fromBlobs(vBlob, fBlob) {
    var vb = _f32(_blob(vBlob)), fb = _u32(_blob(fBlob));
    return vb && fb ? volumeOf(vb, fb) : null;
  }
  function derive(exec, guidSql, guidParams) {
    var r = exec('SELECT m.guid, i.geometry_hash, g.vertices, g.faces FROM (' + guidSql + ') m ' +
      'LEFT JOIN element_instances i ON i.guid = m.guid LEFT JOIN component_geometries g ON g.geometry_hash = i.geometry_hash', guidParams || []);
    var rows = r && r[0] ? r[0].values : [], memo = new Map(), out = { vol: 0, n: rows.length, closed: 0, open: 0, missing: 0 };
    for (var j = 0; j < rows.length; j++) {
      var h = rows[j][1], res = h != null ? memo.get(h) : undefined;
      if (res === undefined) {
        res = fromBlobs(rows[j][2], rows[j][3]);
        if (h != null) memo.set(h, res);
      }
      if (!res) out.missing++;
      else if (res.closed) { out.closed++; out.vol += res.vol; }
      else out.open++;
    }
    return out;
  }
  var api = { volumeOf: volumeOf, fromBlobs: fromBlobs, derive: derive };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BimMeshVolume = api;
})(typeof window !== 'undefined' ? window : null);
