/**
 * BIM OOTB — Building Parts Outliner category (Stairway / Lift Shaft / Plant Room).
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// building_parts_outliner.js — Modeller-side port of the Viewer's "Parts" axis (commit d04ddd5,
// branch feat/parts-axis, viewer/navigate_find.js) onto this repo's DESIGNED Outliner extension seam
// (Bonsai.outliner.addCategory — see bonsai_outliner.js ~line 70 "seam for Room/Phase/ERP"). Reuses the
// SAME STAIR_LIKE/LIFT_KEYWORDS/PLANT_KEYWORDS constants + query shape VERBATIM (sourced from
// bim-compiler's witnessed build/building_parts_taxonomy.js, 13/13 PASS — prompts/BUILDING_PARTS_TAXONOMY.md
// in that repo, read-only reference). §PARENT-NO-TRANSFORM there: existence-only match against
// elements_meta.ifc_class/element_name, no element_transforms JOIN (an IfcStair assembly parent often
// carries no transform of its own, only its child IfcStairFlight does).
//
// DATA SOURCE: the modeller keeps the currently-open building's raw meta.db bytes on window.__dwBuf
// (stashed by str_walker_outliner.js's _openBuffer), re-opened READ-ONLY per query — the SAME accessor
// disc_walker.js / modeller.html's discWalk dispatch already use (new window.SQL.Database(new
// Uint8Array(window.__dwBuf))), NOT window.Bonsai.oplog.db (that is the SIGNED op-log, a different db).
//
// NON-INVENT: three groups (Stairway/Lift Shaft/Plant Room), each rendered ONLY when its query returns
// >0 real elements_meta rows (data-gated per group; hideWhenEmpty on the category covers "none have data").
// Leaves are the real matched rows (guid/element_name/ifc_class) — leaf id = the raw guid (bom_tree_outliner.js
// convention: "the seeded ARC-BOM tree's leaf id IS THE GUID"), a group id = 'bpg|<TYPE>' (guids are already
// globally unique within a building; a group needs its own stable, non-guid id). Selection/highlight/camera-
// fly-to on a leaf click is FREE via bonsai_outliner.js's existing click path (frameElementByGuid over
// elements_meta⋈element_transforms, since these guids are not necessarily ARC-seeded into __arcFidByGuid) —
// nothing built here, per scope. A compound 'bp|TYPE|'+guid id was tried first and silently broke that free
// path (frameElementByGuid's WHERE guid=... never matches a prefixed string) — verified via §OLSYNC before/
// after (deadclick → instframe); raw guid is correct.
//
// dw_instances_outliner.js is the exact sibling template this mirrors (IIFE, tree() → roots, register()).
(function () {
  'use strict';
  var TAG = '§BUILDING-PARTS-OUTLINER';
  if (typeof window === 'undefined') return;

  // Ported verbatim from viewer/navigate_find.js @ d04ddd5 (feat/parts-axis) — do not re-derive.
  var STAIR_LIKE = ["IfcStair%", "IfcRamp%"];
  var LIFT_KEYWORDS = ["liftdeur", "lift", "elevator", "aufzug", "fahrstuhl", "hoist"];
  var PLANT_KEYWORDS = ["vent", "duct", "fan", "ahu", "damper", "chiller", "condens", "fancoil", "pump"];
  function _partsCond(part) {
    if (part === 'STAIRWAY') return STAIR_LIKE.map(function (p) { return "ifc_class LIKE '" + p + "'"; }).join(' OR ');
    var words = (part === 'LIFT_SHAFT') ? LIFT_KEYWORDS : PLANT_KEYWORDS;
    return words.map(function (w) { return "LOWER(element_name) LIKE '%" + w + "%'"; }).join(' OR ');
  }
  // §PLANT_ROOM_GATE_FIX (bim-compiler prompts/FIND_PANEL_PLANT_ROOM_GATE_FIX.md, ported from the
  // Viewer's own fix on the SAME session — viewer/navigate_find.js's _splitNameTokens/_keywordTokenMatch,
  // do not re-derive, keep byte-identical) — the SQL above is a broad substring pre-filter (superset,
  // real hits never excluded); this JS-side pass rejects false positives like "Preventer" (contains
  // "vent" mid-token, no real word-boundary) while keeping real camelCase compounds ("BottomDuct") and
  // real prefix hits ("Ventilated"). See the Viewer commit for the full real-data citation.
  function _splitNameTokens(name) {
    var raw = String(name || '').split(/[^A-Za-z]+/).filter(Boolean);
    var out = [];
    raw.forEach(function (tok) {
      var start = 0;
      for (var i = 1; i < tok.length; i++) {
        if (/[a-z]/.test(tok.charAt(i - 1)) && /[A-Z]/.test(tok.charAt(i))) {
          out.push(tok.slice(start, i));
          start = i;
        }
      }
      out.push(tok.slice(start));
    });
    return out;
  }
  function _keywordTokenMatch(name, words) {
    var tokens = _splitNameTokens(name);
    return tokens.some(function (t) {
      var tl = t.toLowerCase();
      return words.some(function (w) { return tl.indexOf(w) === 0; });
    });
  }
  // §PLANT_ROOM_GATE_FIX Bug 2 — same static filename->class map as the Viewer's fix (mirrors
  // bim-compiler config/building_taxonomy.yaml's building_classes: residential has NO PLANT_ROOM
  // entry, complex-only, WalkerDoctrine.md §1 LOCKED). Reads window.__dwName (the opened .db's
  // filename) since that is this file's own equivalent of the Viewer's A.DB_URL — a stable,
  // already-fixed identifier per the same building list, not a general classifier.
  var _RESIDENTIAL_BUILDINGS = ['duplex', 'samplehouse', 'samplecastle'];
  var _COMPLEX_BUILDINGS = ['terminal', 'clinic', 'hospital', 'hhs'];
  function _buildingClass() {
    var src = String(window.__dwName || '').toLowerCase();
    for (var i = 0; i < _COMPLEX_BUILDINGS.length; i++) { if (src.indexOf(_COMPLEX_BUILDINGS[i]) >= 0) return 'complex'; }
    for (var i = 0; i < _RESIDENTIAL_BUILDINGS.length; i++) { if (src.indexOf(_RESIDENTIAL_BUILDINGS[i]) >= 0) return 'residential'; }
    return null; // unclassed — PLANT_ROOM stays hidden, same treatment as residential
  }
  var _PARTS_GROUPS = [
    { type: 'STAIRWAY', label: 'Stairway' },
    { type: 'LIFT_SHAFT', label: 'Lift Shaft' },
    { type: 'PLANT_ROOM', label: 'Plant Room' }
  ];

  function _rows(db, sql) {
    var r = db.exec(sql);
    if (!r.length) return [];
    var cols = r[0].columns, vals = r[0].values;
    return vals.map(function (v) { var o = {}; cols.forEach(function (c, i) { o[c] = v[i]; }); return o; });
  }

  // tree() re-queries the OPEN building's substrate live (mirrors dw_instances_outliner's tree() reading
  // window.__dwWalks live each call) — cheap (3 small LIKE scans), no caching needed at Modeller scale.
  // §COMMIT-TAIL (bim-ootb prompts/SPEC_INCREMENTAL_FOLD.md §8 — Witness: W-COMMIT-TAIL): the groups are a pure function of the open
  // building's substrate bytes (window.__dwBuf) and its name — neither changes on an edit — yet every Outliner paint (two per edit)
  // re-opened a SQL.Database over the whole substrate (Terminal: 19 MB, 160–200 ms a paint). Kept per (bytes, name); a new Open
  // (new __dwBuf) or a Clear (null) builds again.
  var _memo = null;
  function tree() {
    if (_memo && _memo.buf === window.__dwBuf && _memo.name === window.__dwName && _memo.sql === window.SQL) return _memo.roots;
    var roots = _treeBuild();
    if (window.__dwBuf && window.SQL) _memo = { buf: window.__dwBuf, name: window.__dwName, sql: window.SQL, roots: roots };
    return roots;
  }
  function _treeBuild() {
    var roots = [];
    if (!window.__dwBuf || !window.SQL) return roots;
    var db = null, groupsShown = 0, totalRows = 0;
    try {
      db = new window.SQL.Database(new Uint8Array(window.__dwBuf));
      var bldClass = _buildingClass();
      _PARTS_GROUPS.forEach(function (pg) {
        if (pg.type === 'PLANT_ROOM' && bldClass !== 'complex') {
          console.log(TAG + ' §PARTS_CLASS_GATE type=PLANT_ROOM buildingClass=' + bldClass + ' -> hidden (complex-only)');
          return;
        }
        var rows = [];
        try {
          rows = _rows(db, "SELECT guid, element_name, ifc_class FROM elements_meta WHERE (" + _partsCond(pg.type) + ")");
        } catch (e) { console.warn(TAG + ' query failed', pg.type, e && e.message); }
        if (pg.type !== 'STAIRWAY') {
          var words = (pg.type === 'LIFT_SHAFT') ? LIFT_KEYWORDS : PLANT_KEYWORDS;
          var before = rows.length;
          rows = rows.filter(function (r) { return _keywordTokenMatch(r.element_name, words); });
          if (rows.length !== before) console.log(TAG + ' §PARTS_WORD_BOUNDARY_FILTER type=' + pg.type + ' before=' + before + ' after=' + rows.length);
        }
        if (!rows.length) return;   // data-gated: no row for this part in this building → no group
        groupsShown++; totalRows += rows.length;
        // Leaf id = the RAW guid (bom_tree_outliner.js's convention: "the seeded ARC-BOM tree's leaf id IS
        // THE GUID"), NOT a 'bp|TYPE|'-prefixed compound — bonsai_outliner.js's click handler passes n.id
        // straight into window.Bonsai.frameElementByGuid(guid) (elements_meta⋈element_transforms WHERE
        // guid=...) to get the free camera-fly-to for a non-ARC-bridged element; a prefixed id would never
        // match a real guid there and silently fall through to the "deadclick" toast (verified: it did,
        // before this fix — §OLSYNC deadclick). A guid is already globally unique within a building, and
        // STAIRWAY/LIFT_SHAFT/PLANT_ROOM are mutually exclusive keyword matches, so no cross-group collision.
        var kids = rows.map(function (r) {
          return { id: r.guid, kind: 'element',
            label: r.element_name || '(unnamed)', sub: String(r.ifc_class || '').replace(/^Ifc/, '') };
        });
        roots.push({ id: 'bpg|' + pg.type, label: pg.label, kind: 'part-group', children: kids });
      });
      console.log(TAG + ' groups=' + groupsShown + '/' + _PARTS_GROUPS.length + ' rows=' + totalRows +
        ' building=' + (window.__dwName || '?'));
    } catch (e) {
      console.warn(TAG + ' tree build failed', e && e.message);
    } finally {
      if (db) { try { db.close(); } catch (e2) { } }
    }
    return roots;
  }

  window.BuildingPartsOutliner = {
    dropMemo: function () { _memo = null; },   // §COMMIT-TAIL: W-COMMIT-TAIL's forced full repaint builds the groups from scratch
    register: function () {
      if (window.Bonsai && window.Bonsai.outliner)
        window.Bonsai.outliner.addCategory({ key: 'buildingparts', label: 'Building Parts', tree: tree, hideWhenEmpty: true });
      console.log(TAG + ' registered — Stairway/Lift Shaft/Plant Room from elements_meta (viewer d04ddd5 parity)');
    },
    _tree: tree
  };
})();
