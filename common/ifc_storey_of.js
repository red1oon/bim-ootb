// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-IMPORT-STOREY. ifc_storey_of.js: the ONE owner of "on which storey does this IFC element stand". Read the log (§IMPORT_STOREY) after every run; exit code is not evidence.
// ISSUE: the import read direct containment only, so what the file puts in a room, or makes a part of an assembly, landed on the storey 'Unknown'.
// Two callers, one answer: viewer/import_worker.js (route=import) and modeller/dxf2bim/ifc_extract_core.js (route=open, and the Node extractor). Each keeps its own storey NAMES.
// From the IFC schema, stated only, nothing inferred from heights or names. In this order:
//   direct    IfcRelContainedInSpatialStructure to a storey (or aggregated straight under one)
//   space     the same relation to a room: the storey is up the spatial decomposition (IfcRelAggregates)
//   assembly  a part is not contained again, its whole is: IfcRelAggregates, IfcRelNests, up to the first that has a storey
//   opening   an opening stands where the element it voids stands (IfcRelVoidsElement); a filling with no place of its own, where its opening does (IfcRelFillsElement)
//   unknown   none of these reaches a storey. A containment in a site or a building reaches none, and does not stop the later ways.
// Not taken: IfcRelReferencedInSpatialStructure (a storey the element also touches, not its place).
(function (root) {
  'use strict';
  function ref(v) { return v && typeof v === 'object' ? v.value : v; }

  /**
   * Reads the relations once.
   * @param {Object} api web-ifc IfcAPI @param {number} id model id @param {Object} T the web-ifc namespace
   * @returns {{of:function(number):{storey:?number, route:string}, aggregates:number[][], voids:number[][], fills:number[][]}}
   *   of: the storey's express id and the way it was found. The pairs are [whole, part], [host, opening], [opening, filling], as the file states them.
   */
  function read(api, id, T) {
    var storeys = Object.create(null), placed = Object.create(null), whole = Object.create(null), host = Object.create(null), opening = Object.create(null), memo = Object.create(null);
    var pairs = function (type, one, many, into) {   // one relation class: [relating, related] for every row that can be read
      var out = [], ids = type === undefined ? null : api.GetLineIDsWithType(id, type);
      for (var i = 0; ids && i < ids.size(); i++) {
        try {
          var r = api.GetLine(id, ids.get(i)), a = ref(r[one]), b = r[many];
          (Array.isArray(b) ? b : [b]).forEach(function (h) { var c = ref(h); if (a != null && c != null) { out.push([a, c]); into[c] = a; } });
        } catch (e) { /* a row that cannot be read states nothing */ }
      }
      return out;
    };
    var sids = api.GetLineIDsWithType(id, T.IFCBUILDINGSTOREY); for (var s = 0; s < sids.size(); s++) storeys[sids.get(s)] = 1;
    pairs(T.IFCRELCONTAINEDINSPATIALSTRUCTURE, 'RelatingStructure', 'RelatedElements', placed);
    pairs(T.IFCRELNESTS, 'RelatingObject', 'RelatedObjects', whole);
    var aggregates = pairs(T.IFCRELAGGREGATES, 'RelatingObject', 'RelatedObjects', whole);   // after the nests: a part's whole goes before its host
    var voids = pairs(T.IFCRELVOIDSELEMENT, 'RelatingBuildingElement', 'RelatedOpeningElement', host);
    var fills = pairs(T.IFCRELFILLSELEMENT, 'RelatingOpeningElement', 'RelatedBuildingElement', opening);
    var NONE = { storey: null, route: 'unknown' };
    function of(e) {
      if (memo[e]) return memo[e];
      memo[e] = NONE;   // a loop in the file ends here
      var up = [[placed[e], 'space'], [whole[e], 'assembly'], [host[e], 'opening'], [opening[e], 'opening']], got = NONE;
      for (var i = 0; i < up.length && got === NONE; i++) {
        var p = up[i][0]; if (p == null) continue;
        var st = storeys[p] ? p : of(p).storey;
        if (st != null) got = { storey: st, route: storeys[p] && i < 2 ? 'direct' : up[i][1] };
      }
      return (memo[e] = got);
    }
    return { of: of, aggregates: aggregates, voids: voids, fills: fills };
  }

  /** The one line per import. routes: the route of every element, in any order. */
  function line(route, file, routes) {
    var n = { direct: 0, space: 0, assembly: 0, opening: 0, unknown: 0 }; routes.forEach(function (r) { n[r]++; });
    return '§IMPORT_STOREY route=' + route + ' file=' + file + ' elements=' + routes.length + Object.keys(n).map(function (k) { return ' ' + k + '=' + n[k]; }).join('');
  }

  var API = { read: read, line: line };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.IfcStoreyOf = API;
})(typeof self !== 'undefined' ? self : this);
