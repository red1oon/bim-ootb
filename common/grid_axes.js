// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-2D-ROSETTA. grid_axes.js: the ONE owner of "which grid lines did the author STATE, and which of them belong together" (table ifc_grid_axis, written by common/ifc_grid_read.js).
// SCOPE: bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D, SPEC M2D-ROSETTA F1 (M2D-GRID-2). Read the log (§GRID_AXES) after every run; the exit code is not evidence.
// ISSUE: the 2D view numbered lines it guessed from the elements while the file stated the author's own grid with its labels.
// WHAT (metres, the DB's frame):
//   lines(db)        the distinct stated axes: one IfcGrid per storey restates the same axis, so rows with one tag on one line (1 cm) fold to one; the storeys that state it are kept.
//                    The same tag on another line stays a second line with its own key. An axis with no tag is not drawn (a bubble needs a label) and is counted.
//   chains(lines)    lines that cross belong together (a wing with its own grid is its own SYSTEM); in a system, each family of parallel lines ordered across, and its neighbouring pairs
//                    with the true distance between them. A chain never runs from one wing's grid to another's.
//   axisOf(line)     'X' (a line of constant x), 'Y', or null for a skew line: nothing is straightened.
//   xy(lines, chains) the same lines as the { xLines, yLines } the grid drag and the panel use; skew lines are not in it. Each carries its `family`: the neighbours of a line, which bound its bays and its
//                    drag, are the lines of its own chain, never those of another wing (W-2D-GRID-DRAG-STATED).
// Pure + dual-mode: no THREE, no DOM. Browser: window.GridAxes; node: module.exports.
(function (ROOT) {
  'use strict';
  var FOLD = 0.01, PAR = Math.sin(0.1 * Math.PI / 180), REACH = 0.5;   // same line within 1 cm; parallel within 0.1 degree; two axes cross when their ends come within 0.5 m of each other
  function log(s) { if (typeof console !== 'undefined') console.log('§GRID_AXES ' + s); }
  function off(l, p) { return Math.abs((p[0] - l.a[0]) * l.d[1] - (p[1] - l.a[1]) * l.d[0]); }   // distance from the endless line through l
  function along(l, p) { return (p[0] - l.a[0]) * l.d[0] + (p[1] - l.a[1]) * l.d[1]; }

  function lines(db) {
    var r;
    try { r = db.exec('SELECT tag, storey, x0, y0, x1, y1 FROM ifc_grid_axis ORDER BY rowid'); } catch (e) { return []; }   // no table: the file states no grid
    if (!r.length) return [];
    var out = [], untagged = 0, seen = Object.create(null);
    r[0].values.forEach(function (v) {
      var tag = v[0] == null ? '' : String(v[0]).trim(), a = [Number(v[2]), Number(v[3])], b = [Number(v[4]), Number(v[5])], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!tag) { untagged++; return; }
      if (!(L > 0)) return;
      var d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      if (d[1] < -1e-9 || (Math.abs(d[1]) <= 1e-9 && d[0] < 0)) { var t = a; a = b; b = t; d = [-d[0], -d[1]]; }   // one direction per line: up the page, else to the right
      var hit = null, same = seen[tag] = seen[tag] || [];
      same.forEach(function (l) { if (!hit && off(l, a) < FOLD && off(l, b) < FOLD) hit = l; });
      if (hit) {   // one line: its reach is the union of what the storeys state
        var s0 = along(hit, a), s1 = along(hit, b), len = along(hit, hit.b), o = hit.a, u = hit.d;
        if (s1 > len) hit.b = [o[0] + u[0] * s1, o[1] + u[1] * s1];
        if (s0 < 0) hit.a = [o[0] + u[0] * s0, o[1] + u[1] * s0];
      } else { hit = { label: tag, key: same.length ? tag + '#' + (same.length + 1) : tag, a: a, b: b, d: d, storeys: Object.create(null) }; same.push(hit); out.push(hit); }
      if (v[1] != null) hit.storeys[String(v[1])] = 1;
    });
    log('rows=' + r[0].values.length + ' lines=' + out.length + ' labels=' + Object.keys(seen).length + ' skew=' + out.filter(function (l) { return !axisOf(l); }).length + ' untagged=' + untagged);
    return out;
  }

  function axisOf(l) { return Math.abs(l.d[0]) < PAR ? 'X' : Math.abs(l.d[1]) < PAR ? 'Y' : null; }

  function crosses(p, q) {
    var den = p.d[0] * q.d[1] - p.d[1] * q.d[0];
    if (Math.abs(den) < PAR) return false;
    var w = [q.a[0] - p.a[0], q.a[1] - p.a[1]], s = (w[0] * q.d[1] - w[1] * q.d[0]) / den, t = (w[0] * p.d[1] - w[1] * p.d[0]) / den;
    return s > -REACH && s < along(p, p.b) + REACH && t > -REACH && t < along(q, q.b) + REACH;
  }

  /** @returns {{system:number, d:number[], n:number[], lines:Object[], pairs:{from:Object, to:Object, dist:number}[]}[]} one per family of two parallel lines or more */
  function chains(ls) {
    var sys = ls.map(function (_, i) { return i; }), root = function (i) { while (sys[i] !== i) i = sys[i]; return i; }, i, j;
    for (i = 0; i < ls.length; i++) for (j = i + 1; j < ls.length; j++) if (crosses(ls[i], ls[j])) sys[root(j)] = root(i);
    var fams = [], skipped = 0;
    ls.forEach(function (l, k) {
      var s = root(k), f = null;
      fams.forEach(function (x) { if (!f && x.system === s && Math.abs(x.d[0] * l.d[1] - x.d[1] * l.d[0]) < PAR) f = x; });
      if (!f) { f = { system: s, d: l.d, n: [l.d[1], -l.d[0]], lines: [], pairs: [] }; fams.push(f); }
      f.lines.push(l);
    });
    fams = fams.filter(function (f) { if (f.lines.length < 2) { skipped++; return false; } return true; });
    fams.forEach(function (f) {
      var o = f.lines[0].a, at = function (l) { return (l.a[0] - o[0]) * f.n[0] + (l.a[1] - o[1]) * f.n[1]; };
      f.lines.sort(function (p, q) { return at(p) - at(q); });
      for (var k = 0; k + 1 < f.lines.length; k++) { var D = at(f.lines[k + 1]) - at(f.lines[k]); if (D > FOLD) f.pairs.push({ from: f.lines[k], to: f.lines[k + 1], dist: D }); }
    });
    var n = Object.create(null); ls.forEach(function (_, k) { n[root(k)] = 1; });
    log('systems=' + Object.keys(n).length + ' families=' + fams.length + ' pairs=' + fams.reduce(function (t, f) { return t + f.pairs.length; }, 0) + ' lone=' + skipped);
    return fams;
  }

  function xy(ls, fams) {
    var g = { xLines: [], yLines: [] }, famOf = Object.create(null);
    fams.forEach(function (f, i) { f.lines.forEach(function (l) { famOf[l.key] = i; }); });
    ls.forEach(function (l) {
      var ax = axisOf(l); if (!ax) return;
      var k = ax === 'X' ? 0 : 1, p = (l.a[k] + l.b[k]) / 2;
      g[ax === 'X' ? 'xLines' : 'yLines'].push({ label: l.key, position: p, rawPosition: p, guids: [], family: famOf[l.key] === undefined ? l.key : famOf[l.key] });   // a lone line is its own family
    });
    var by = function (p, q) { return p.position - q.position; };
    g.xLines.sort(by); g.yLines.sort(by);
    return g;
  }

  /** The lines a storey's plan shows: its own, and those of other storeys whose label it does not state itself (an axis runs through the building; a storey that restates the label elsewhere has the say). */
  function ofStorey(ls, storey) {
    var own = Object.create(null);
    if (storey != null) ls.forEach(function (l) { if (l.storeys[storey]) own[l.label] = 1; });
    return ls.filter(function (l) { return (storey != null && l.storeys[storey]) || !own[l.label]; });
  }

  var api = { lines: lines, chains: chains, axisOf: axisOf, xy: xy, ofStorey: ofStorey };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  ROOT.GridAxes = api;
})(typeof window !== 'undefined' ? window : (typeof self !== 'undefined' ? self : globalThis));
