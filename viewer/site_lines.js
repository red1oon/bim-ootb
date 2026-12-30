// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SITE-LINES. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-IMPORT-DRAW. site_lines.js: the ONE owner of "draw a site drawing's lines" (table element_curves, written by
// common/ifc_curve_read.js through import_db_builder.js). Loaded by streaming.js when a model is whole and only if the table is there. Read the §SITE_LINES line: exit code is not evidence.
// One LineSegments a colour an element: a drawing of 13,000 lines is a few draw calls. They are not picked and cast no shadow. A.siteLinesShow(on) hides or shows them.
(function (root) {
  'use strict';
  // xyz triples with a NaN triple between two lines → the ends of each piece, in the page's axes
  function pieces(xyz, place) {
    var n = 0, i, was = false;
    for (i = 0; i < xyz.length; i += 3) { var ok = xyz[i] === xyz[i]; if (ok && was) n++; was = ok; }
    var out = new Float32Array(n * 6), at = 0, last = null;
    for (i = 0; i < xyz.length; i += 3) {
      if (xyz[i] !== xyz[i]) { last = null; continue; }
      var p = place(xyz[i], xyz[i + 1], xyz[i + 2]);
      if (last) { out[at++] = last.x; out[at++] = last.y; out[at++] = last.z; out[at++] = p.x; out[at++] = p.y; out[at++] = p.z; }
      last = p;
    }
    return out;
  }
  function rows(A) {
    try { var r = A.db.exec('SELECT guid, rgb, lines, xyz FROM element_curves'); return r.length ? r[0].values : []; } catch (e) { return []; }   // no table: the model has no such lines
  }
  // a drawing's black is ink on paper: on a dark canvas a near-black line is shown light, as CAD programs do. The stated colour is kept in userData.rgb
  function onCanvas(hex, bg) { var l = function (h) { return (.299 * (h >> 16 & 255) + .587 * (h >> 8 & 255) + .114 * (h & 255)) / 255; }; return bg && bg.isColor && l(bg.getHex()) < .25 && l(hex) < .25 ? 0xc8ccd4 : hex; }
  function draw(A, T) {
    if (A._siteLines) { A.scene.remove(A._siteLines); A._siteLines.children.forEach(function (c) { c.geometry.dispose(); c.material.dispose(); }); A._siteLines = null; }
    var list = rows(A), g = new T.Group(), lines = 0, ends = 0; g.name = 'site_lines';
    list.forEach(function (r) {
      var b = r[3], xyz = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), c = String(r[1]).split(','), pos = pieces(xyz, A.ifc2three);
      if (!pos.length) return;
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      var ls = new T.LineSegments(geo, new T.LineBasicMaterial({ color: onCanvas((+c[0] << 16) | (+c[1] << 8) | +c[2], A.scene.background) }));
      ls.userData = { guid: r[0], siteLines: true, rgb: String(r[1]) }; ls.raycast = function () {}; ls.matrixAutoUpdate = false; g.add(ls);
      lines += +r[2]; ends += pos.length / 3;
    });
    if (g.children.length) { A.scene.add(g); A._siteLines = g; if (A.markDirty) A.markDirty(); }
    console.log('§SITE_LINES rows=' + list.length + ' drawn_groups=' + g.children.length + ' lines=' + lines + ' verts=' + ends + (list.length ? '' : ' NO-OP (no site drawing in this model)'));
    return { rows: list.length, groups: g.children.length, lines: lines, verts: ends };
  }
  function install(A, T) { A.siteLinesShow = function (on) { if (A._siteLines) { A._siteLines.visible = !!on; if (A.markDirty) A.markDirty(); } return !!A._siteLines; }; return draw(A, T); }
  var API = { pieces: pieces, draw: draw, install: install };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SiteLines = API;
})(typeof self !== 'undefined' ? self : this);
