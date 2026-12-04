// mesh_volume.js — NL G14c: volume DERIVED from the element meshes (prompts/NLP_GUIDED_CATEGORIES.md §G14c). Pure: no DOM / THREE / sql.js.
// volumeOf(verticesF32, facesU32) -> {vol, closed}   vol = |sum a.(b x c)| / 6 (signed-tetrahedron sum, Float64), raw blob coordinates.
//   closed = after welding xyz rounded to 5 decimals, every non-degenerate edge is used by exactly 2 triangles, in opposite directions
//   (consistently oriented: the condition under which the signed sum IS the enclosed volume). Never a bounding box.
// derive(exec, guidSql, guidParams) -> {vol, n, closed, open, missing}   exec(sql, params) returns the sql.js shape [{columns, values}].
//   Blob layout (viewer/vertex_weld.js): component_geometries.vertices Float32 xyz, faces Uint32 index triples; element_instances(guid, geometry_hash).
//   vol sums the CLOSED meshes only; the caller (BimDecoder.formatDerived) refuses when any mesh is open and states the missing ones.
// planAreaOf(v, f) / deriveArea(exec, guidSql, guidParams, memo): the plan (m²) area of plate-like elements for the cost basis (§"Cost m² from the meshes").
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
  function derive(exec, guidSql, guidParams) {
    var r = exec('SELECT m.guid, i.geometry_hash, g.vertices, g.faces FROM (' + guidSql + ') m ' +
      'LEFT JOIN element_instances i ON i.guid = m.guid LEFT JOIN component_geometries g ON g.geometry_hash = i.geometry_hash', guidParams || []);
    var rows = r && r[0] ? r[0].values : [], memo = new Map(), out = { vol: 0, n: rows.length, closed: 0, open: 0, missing: 0 };
    for (var j = 0; j < rows.length; j++) {
      var h = rows[j][1], res = h != null ? memo.get(h) : undefined;
      if (res === undefined) {
        var vb = _f32(_blob(rows[j][2])), fb = _u32(_blob(rows[j][3]));
        res = vb && fb ? volumeOf(vb, fb) : null;
        if (h != null) memo.set(h, res);
      }
      if (!res) out.missing++;
      else if (res.closed) { out.closed++; out.vol += res.vol; }
      else out.open++;
    }
    return out;
  }
  // ── Cost m² from the meshes (prompts/NLP_GUIDED_CATEGORIES.md §"Cost m² from the meshes") ──
  // planAreaOf(v, f) -> {area, closed, axis, rect}   axis = the thinnest extent of the mesh's own AABB (raw blob = element-local coordinates; ties -> lower index).
  //   area = sum of n[axis]/2 over the triangles with n[axis] > 0, n = (b-a) x (c-a): the faces pointing to +axis projected onto the plane perpendicular to axis.
  //   Closed + consistently wound -> sum n[axis] = 0, so it equals the -axis faces' area (winding direction does not matter). rect = the other two extents' product
  //   (= the bbox expression's rectangle, measured equal to element_transforms.bbox_*). closed = volumeOf's gate.
  function planAreaOf(v, f) {
    var nv = (v && v.length / 3) | 0, nf = (f && f.length / 3) | 0, i, a;
    if (nv < 3 || nf < 1) return { area: 0, closed: false, axis: -1, rect: 0 };
    var lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (i = 0; i < nv; i++) for (a = 0; a < 3; a++) { var x = v[3 * i + a]; if (x < lo[a]) lo[a] = x; if (x > hi[a]) hi[a] = x; }
    var ext = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], k = 0;
    if (ext[1] < ext[k]) k = 1; if (ext[2] < ext[k]) k = 2;
    var p = (k + 1) % 3, q = (k + 2) % 3, s = 0;   // n[k] = (b-a)[p]*(c-a)[q] - (b-a)[q]*(c-a)[p]
    for (i = 0; i < nf; i++) {
      var A = f[3 * i], B = f[3 * i + 1], C = f[3 * i + 2];
      if (A >= nv || B >= nv || C >= nv) return { area: 0, closed: false, axis: k, rect: ext[p] * ext[q] };
      var n = (v[3 * B + p] - v[3 * A + p]) * (v[3 * C + q] - v[3 * A + q]) - (v[3 * B + q] - v[3 * A + q]) * (v[3 * C + p] - v[3 * A + p]);
      if (n > 0) s += n;
    }
    return { area: s / 2, closed: volumeOf(v, f).closed, axis: k, rect: ext[p] * ext[q] };
  }
  var FOLD = 1.001;   // area above its own rect x this = two layers along the thin axis (counted twice) -> not usable (measured: SampleCastle slabs / coverings)
  // deriveArea(exec, guidSql, guidParams, memo) -> {area, n, closed, open, folded, missing, per}   per = Map guid -> area (usable) | null (missing / open / folded).
  //   Same gate + shared-hash dedupe as derive; memo (optional Map geometry_hash -> {area, closed, rect} | null) persists across calls: blobs are read only for new hashes.
  function deriveArea(exec, guidSql, guidParams, memo) {
    var r = exec('SELECT m.guid, i.geometry_hash FROM (' + guidSql + ') m LEFT JOIN element_instances i ON i.guid = m.guid', guidParams || []);
    var rows = r && r[0] ? r[0].values : [], M = memo || new Map(), need = [], seen = new Set(), j;
    for (j = 0; j < rows.length; j++) { var h = rows[j][1]; if (h != null && !M.has(h) && !seen.has(h)) { seen.add(h); need.push(h); } }
    for (j = 0; j < need.length; j += 900) {
      var part = need.slice(j, j + 900), got = exec('SELECT geometry_hash, vertices, faces FROM component_geometries WHERE geometry_hash IN (' + part.map(function () { return '?'; }).join(',') + ')', part);
      (got && got[0] ? got[0].values : []).forEach(function (g) {
        var vb = _f32(_blob(g[1])), fb = _u32(_blob(g[2]));
        M.set(g[0], vb && fb ? planAreaOf(vb, fb) : null);
      });
      part.forEach(function (h2) { if (!M.has(h2)) M.set(h2, null); });   // hash with no geometry row
    }
    var out = { area: 0, n: rows.length, closed: 0, open: 0, folded: 0, missing: 0, per: new Map() };
    for (j = 0; j < rows.length; j++) {
      var res = rows[j][1] != null ? M.get(rows[j][1]) : null, use = null;
      if (!res) out.missing++;
      else if (!res.closed) out.open++;
      else if (res.area > res.rect * FOLD) out.folded++;
      else { out.closed++; out.area += res.area; use = res.area; }
      out.per.set(rows[j][0], use);
    }
    return out;
  }
  var api = { volumeOf: volumeOf, derive: derive, planAreaOf: planAreaOf, deriveArea: deriveArea };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BimMeshVolume = api;
})(typeof window !== 'undefined' ? window : null);
