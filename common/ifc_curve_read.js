// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-IFC-CURVES. ifc_curve_read.js: the ONE owner of "read the lines of a site drawing out of the IFC".
// SCOPE: prompts/RVT_LANE_LOG.md §RVT-IMPORT-DRAW. Read the log (§IFC-CURVES) after every run; exit code is not evidence.
// What is read: the 'FootPrint' representation of an IfcGeographicElement (roads, bays, planting), its IfcIndexedPolyCurve items, loose or in IfcGeometricSet / IfcGeometricCurveSet,
//   each in the colour of the IfcCurveStyle on the item or on its set. An arc is taken as its three points' circle. Any other class or curve is not read; a curve not read is counted.
// Rows sit in the caller's element_transforms frame (metres, minus opts.offset). One row a colour an element: xyz = Float32 little-endian x,y,z triples, NaN,NaN,NaN between two lines.
(function (root) {
  'use strict';
  var GRID = typeof module !== 'undefined' && module.exports ? require('./ifc_grid_read.js') : root.IfcGridRead;   // the ONE placement reader
  function ref(v) { return (v && typeof v === 'object' && 'value' in v) ? v.value : v; }
  function num(v) { return (v && typeof v === 'object') ? Number(v.value) : Number(v); }
  // points on the arc through three points, its ends included; the plain chord where the three are on one line
  function arc(a, b, c) {
    var d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    if (Math.abs(d) < 1e-12) return [a, b, c];
    var A = a[0] * a[0] + a[1] * a[1], B = b[0] * b[0] + b[1] * b[1], C = c[0] * c[0] + c[1] * c[1];
    var o = [(A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / d, (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / d];
    var r = Math.hypot(a[0] - o[0], a[1] - o[1]), t0 = Math.atan2(a[1] - o[1], a[0] - o[0]), T = 2 * Math.PI, ccw = d > 0;
    var turn = Math.atan2(c[1] - o[1], c[0] - o[0]) - t0; turn = ccw ? ((turn % T) + T) % T : -(((-turn % T) + T) % T);
    var n = Math.max(2, Math.ceil(Math.abs(turn) / (Math.PI / 12))), out = [a];
    for (var i = 1; i < n; i++) out.push([o[0] + r * Math.cos(t0 + turn * i / n), o[1] + r * Math.sin(t0 + turn * i / n), a[2]]);
    out.push(c); return out;
  }
  /** opts: { lengthScale: metres per file unit (null: nothing is read), offset: [x, y, z] taken off every point } → { elements, curves, skipped, points, rows: [{ guid, rgb, lines, xyz: Float32Array }] } */
  function read(api, id, T, opts) {
    opts = opts || {};
    var res = { elements: 0, curves: 0, skipped: 0, points: 0, rows: [] }, S = opts.lengthScale, off = opts.offset || [0, 0, 0];
    var els = T.IFCGEOGRAPHICELEMENT ? api.GetLineIDsWithType(id, T.IFCGEOGRAPHICELEMENT) : { size: function () { return 0; } };
    if (!els.size()) return res;
    var R = GRID.make(api, id, T), i, colourOf = null, lists = {};   // lists: a point list many strokes share is read once
    function colours() {   // styled item → colour, read once and only when a footprint asks
      var m = {}, si = api.GetLineIDsWithType(id, T.IFCSTYLEDITEM);
      for (var k = 0; k < si.size(); k++) {
        var s = R.line(si.get(k)); if (!s.Item) continue;
        (s.Styles || []).forEach(function (h) {
          var st = R.line(h); if (!st || st.type !== T.IFCCURVESTYLE || !st.CurveColour) return;
          var c = R.line(st.CurveColour); if (c && c.type === T.IFCCOLOURRGB) m[ref(s.Item)] = [c.Red, c.Green, c.Blue].map(function (v) { return Math.round(255 * num(v)); }).join(',');
        });
      }
      return m;
    }
    function points(cid) {   // a curve's points in the element's own frame (file units); null = not read
      var c = R.line(cid); if (!c || c.type !== T.IFCINDEXEDPOLYCURVE) return null;
      var lid = ref(c.Points), pl = lists[lid]; if (!pl) { var raw = R.line(lid); pl = lists[lid] = ((raw && raw.CoordList) || []).map(function (q) { var p = q.map(num); while (p.length < 3) p.push(0); return p; }); }
      var cl = pl; if (cl.length < 2) return null;
      var at = function (n) { return cl[n - 1]; }, all = [];
      if (!c.Segments || !c.Segments.length) { for (var a = 1; a <= cl.length; a++) all.push(at(a)); return all; }
      for (var s = 0; s < c.Segments.length; s++) {
        var g = c.Segments[s], ix = g && g.value && g.value.map(num), isArc = /arc/i.test(String(g && (g.constructor && g.constructor.name) || '') + String(g && g.name || ''));
        if (!ix || ix.length < 2 || ix.some(function (n) { return !(n >= 1 && n <= cl.length); })) return null;
        var run = isArc ? arc(at(ix[0]), at(ix[1]), at(ix[2])) : ix.map(at);
        all = all.concat(all.length ? run.slice(1) : run);
      }
      return all;
    }
    for (i = 0; i < els.size(); i++) {
      var e = R.line(els.get(i)), shape = e.Representation ? R.line(e.Representation) : null, reps = shape ? shape.Representations || [] : [];
      var by = {}, P = null, placed = false, n0 = res.curves;
      reps.forEach(function (h) {
        var rep = R.line(h); if (ref(rep.RepresentationIdentifier) !== 'FootPrint') return;
        if (!placed) { P = e.ObjectPlacement ? R.placement(ref(e.ObjectPlacement), 0) : { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }; placed = true; }
        if (!colourOf) colourOf = colours();
        var one = function (cid, over) {
          var p = S != null && P ? points(cid) : null; if (!p) { res.skipped++; return; }
          var rgb = colourOf[cid] || over || '0,0,0', row = by[rgb] = by[rgb] || { lines: 0, v: [] };
          if (row.lines++) row.v.push(NaN, NaN, NaN);
          p.forEach(function (q) { for (var k = 0; k < 3; k++) row.v.push((P.o[k] + P.x[k] * q[0] + P.y[k] * q[1] + P.z[k] * q[2]) * S - off[k]); });
          res.curves++; res.points += p.length;
        };
        (rep.Items || []).forEach(function (it) {
          var x = R.line(it);
          if (x.type === T.IFCGEOMETRICSET || x.type === T.IFCGEOMETRICCURVESET) x.Elements.forEach(function (c) { one(ref(c), colourOf[ref(it)]); });
          else one(ref(it), null);
        });
      });
      if (res.curves > n0) res.elements++;
      Object.keys(by).sort().forEach(function (rgb) { res.rows.push({ guid: ref(e.GlobalId), rgb: rgb, lines: by[rgb].lines, xyz: new Float32Array(by[rgb].v) }); });
    }
    return res;
  }
  var API = { read: read, arc: arc, DDL: 'CREATE TABLE IF NOT EXISTS element_curves (guid TEXT, rgb TEXT, lines INTEGER, xyz BLOB)',
    line: function (route, r) { return '§IFC-CURVES elements=' + r.elements + ' curves=' + r.curves + ' points=' + r.points + ' not_read=' + r.skipped + ' rows=' + r.rows.length + ' route=' + route + (r.curves ? '' : ' (no site lines in the file: no rows, no table)'); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.IfcCurveRead = API;
})(typeof self !== 'undefined' ? self : this);
