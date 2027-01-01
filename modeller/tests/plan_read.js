// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — plan_read.js: an exported IFC read again for the door witnesses (W-DOOR-FLIP, W-DOOR-SWING; prompts/SPEC_REVIT_LENS.md §10.4, §12). Read the log of every witness that uses it.
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..'), NM = path.join(process.env.HOME, 'bim-compiler', 'node_modules');
/** The exported file as the Viewer reads it and as the plan draws it: { op: guid → row, arc: guid → {h, y} }. */
async function plan(bytes) {
  const WebIFC = require(path.join(NM, 'web-ifc')), SQL = await require(path.join(NM, 'sql.js'))(), Core = require(path.join(ROOT, 'modeller/dxf2bim/ifc_extract_core.js')), IOD = require(path.join(ROOT, 'modeller/ifc_open_db.js')), S = require(path.join(ROOT, 'modeller/dxf2bim/std2d.js')), api = new WebIFC.IfcAPI(); await api.Init();
  const o = await IOD.open({ WebIFC, ifcApi: api, SQL, Core, GridRead: require(path.join(ROOT, 'common/ifc_grid_read.js')), bytes, name: 'flip', log: () => {} }), db = o.db instanceof SQL.Database ? o.db : new SQL.Database(o.db || o.bytes || o.buffer);
  const q = sql => { const r = db.exec(sql); return r.length ? r[0].values.map(v => Object.fromEntries(r[0].columns.map((c, i) => [c, v[i]]))) : []; }, op = {}, arc = {}; q('SELECT * FROM door_operation').forEach(r => { op[r.guid] = { op: r.operation_type, x: JSON.parse(r.x_axis), y: JSON.parse(r.y_axis), o: JSON.parse(r.origin), w: r.overall_width }; });
  const R = S.writeStdSet(q, 'W', {}); R.log.filter(l => /§DOOR_ARC/.test(l)).forEach(l => { const m = /guid=(\S+) .*hinge=\(([-\d.]+),([-\d.]+)\) width=([\d.]+) swing=\+Y\(([-\d.]+),([-\d.]+)\)/.exec(l); if (m) arc[m[1]] = { h: [+m[2], +m[3]], y: [+m[5], +m[6]] }; }); return { op, arc, log: R.log };
}
module.exports = { plan };
