// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ninja_stage.js — Phase B: AD staging into sql.js (stageModels / rollbackModel)
//
// Implementing NINJA_MODE_LANE.md §Phase B — Witness: W-NINJA-STAGE
// Every dictionary row is written by rowOf() below: the class's first values, its beforeSave, the column DEFAULTs, the path a window save takes (bim-compiler prompts/SQLiteIDEMPIERE.md, W-NINJA-ROWS).
//
// §GT-NINJA (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md): a DETAIL table (model.master names ANOTHER table staged in the
// same model, and that table has the `<Master>_ID` FK column) is staged the iDempiere way — a TabLevel = master+1 AD_Tab INSIDE
// its master's AD_Window (no window / menu leaf of its own), with AD_Column.IsParent='Y' on `<Master>_ID`. The generic GridTab
// layer (ad_gridtab.js, GridWindow.initTab:193-242) then resolves the link column from IsParent alone — AD_Tab.AD_Column_ID is
// only written where iDempiere needs it (more than one IsParent column on the tab's table; the Ninja grammar yields exactly one).
// A table whose master is NOT in the model but IS a table of the dictionary with a window gets its tab inside THAT window (the older Ninja,
// MRO_ModelMaker.createMasterDetail L823-926; prompts/ERP_MIS_WINDOW_FROM_CSV.md §12.9). A master found nowhere keeps the own-window shape.
//
// ID policy (deterministic): NINJA_BASE = 7_000_000. Same model → same IDs on every re-run.
// Rollback: SET IsActive='N' on the rows of ONE model (its tables, by name); another bundle's rows are not touched.
// Menu: each bundle has its own summary node, found by the bundle's name in the node range (NINJA_BASE + 450000 up).
// kernel_ops audit: NINJA_STAGE / NINJA_ROLLBACK ops appended.

(function (global) {
  'use strict';

  var NINJA_BASE    = 7000000;  // matches oracle PackOut.xml starting IDs
  var BREAK = (typeof process !== 'undefined' && process.env && process.env.NINJAISO_BREAK) || '';   // the falsifiers of W-NINJA-STAGE-ISO
  var XBREAK = (typeof process !== 'undefined' && process.env && process.env.NINJAEXEC_BREAK) || '';   // W-NINJA-EXEC falsifier noattach
  var NINJA_TREE_ID = 10;       // AD_TreeNodeMM tree (10 = menu tree in seed db)

  // ── tiny helpers ────────────────────────────────────────────────────────────────────────
  function q(s) { return String(s == null ? '' : s).replace(/'/g, "''"); }

  function val(db, sql) {
    var r = db.exec(sql);
    if (!r.length || !r[0].values.length) return null;
    return r[0].values[0][0];
  }

  function isMissing(db, table, where) {
    return !Number(val(db, 'SELECT COUNT(*) FROM ' + table + ' WHERE ' + where));
  }

  // ── the ONE writer of a staged dictionary row (W-NINJA-ROWS): `new M<Class>(ctx, 0)` + beforeSave + PO.saveNew, as ModelLayer does them for every save ──
  //   ModelLayer.newPO (model_initial_defaults.js) -> the registered beforeSave (model_master.js) -> Trx.insert with the key kept (ad_ddl_default). Created / Updated = the moment of the insert.
  var RBREAK = (typeof process !== 'undefined' && process.env && process.env.NJ_BREAK) || '';   // W-NINJA-ROWS falsifiers: short | ddl | nofields | again
  var NODE = typeof module !== 'undefined' && !!module.exports, SEQ = 0, WRITER = typeof WeakMap === 'function' ? new WeakMap() : null;
  function layer() {
    if (NODE) { var M = require('./model_layer.js'); require('./model_initial_defaults.js'); require('./model_master.js'); return M; }
    if (!global.ModelLayer) throw new Error('Ninja: the model layer (model_layer.js) is not loaded on this page, so a module cannot be staged'); return global.ModelLayer;
  }
  function stamp(ms) { var d = ms ? new Date(ms) : new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds()); }
  function writer(db, fresh) {   // fresh: a new run reads the dictionary's lists again (ModelLayer keeps them per database key)
    var w = WRITER && WRITER.get(db); if (w && !fresh) return w;
    var key = 'ninja:' + (++SEQ);
    var q = function (sql, p) { var st = db.prepare(sql), out = []; try { st.bind(p || []); while (st.step()) out.push(st.getAsObject()); } finally { st.free(); } return out; };
    w = { ML: layer(), trx: function () { return new w.ML.Trx(q, { db: key, client: 0, org: 0, user: 100, uuid: function () { return null; } }); } };
    if (WRITER) WRITER.set(db, w); return w;
  }
  // rowOf(db, table, fields, after) - the row legacy's class would save for these fields (after: what a second save sets over beforeSave, NewEmptyTable.addColumn "double save"). Nothing is written.
  function rowOf(db, table, fields, after) {
    var w = writer(db), ML = w.ML, trx = w.trx(), t = table.toLowerCase(), cols = ML.columnsOf(trx, t), row = Object.assign({ isactive: 'Y' }, fields), M = ML.MODEL[t], out = {};
    if (RBREAK !== 'short') {
      row = RBREAK === 'ddl' ? Object.assign({ ad_client_id: 0, ad_org_id: 0 }, fields) : ML.newPO(trx, t, fields);
      var e = M && M.beforeSave && RBREAK !== 'ddl' ? M.beforeSave(trx, row, true, null) : null; if (e) throw new Error('Ninja: ' + table + ' refused: ' + e);
      row = trx.insert(t, Object.assign(row, after || {}), { keepKey: true }); if (ML.isNewId(row[t + '_id'])) delete row[t + '_id'];   // a row without its key yet (the door gives it one)
      if (row.created == null) row.created = row.updated = w.now || stamp(); if (row.createdby == null) row.createdby = row.updatedby = 100;
    }
    Object.keys(row).forEach(function (c) { if (row[c] != null && row[c] !== '' && cols[c]) out[c] = row[c]; });
    return out;
  }
  function put(db, table, fields, after) {
    var r = rowOf(db, table, fields, after), cs = Object.keys(r);
    db.run('INSERT INTO ' + table + ' (' + cs.join(',') + ') VALUES (' + cs.map(function () { return '?'; }).join(',') + ')', cs.map(function (c) { return r[c]; }));
  }
  // save(db, table, idCol, id, fields) - insert, or reactivate the row that is there (a model rolled back to IsActive='N' and staged again). Returns true when the row is new.
  function save(db, table, idCol, id, fields, after) {
    if (!isMissing(db, table, idCol + '=' + id)) {
      if (RBREAK === 'again') db.run('UPDATE ' + table + " SET Updated='again' WHERE " + idCol + '=' + id);
      db.run('UPDATE ' + table + " SET IsActive='Y' WHERE " + idCol + '=' + id); return false;
    }
    fields[idCol.toLowerCase()] = id; put(db, table, fields, after); return true;
  }

  function ensureKernelOps(db) {
    db.run('CREATE TABLE IF NOT EXISTS kernel_ops (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT,' +
      'timestamp INTEGER,' +
      'op_type TEXT NOT NULL,' +
      'parameters TEXT,' +
      'input_guids TEXT,' +
      'output_guid TEXT,' +
      'undone INTEGER DEFAULT 0' +
    ')');
  }

  // ── stageModels(db, model, ts) ───────────────────────────────────────────────────────────
  // db    : sql.js Database (loaded with post_poc/ad_seed schema)
  // model : NinjaModel.parseSheet() result
  // ts    : optional deterministic timestamp (integer)
  // dataTableSql(name, columns[{name, refId}]) — THE rule for a staged table's physical table (seed convention: NUMERIC / TEXT, PRIMARY KEY on <Table>_ID; IF NOT EXISTS, so rows
  // already entered are never touched). stageModels runs it; the door's boot step (common/door/erp_cli.js ensureTables, bim-compiler prompts/ERP_MIS_WINDOW_FROM_CSV.md §10) runs the same text.
  var NUMERIC_REFS = { 11: 1, 12: 1, 13: 1, 18: 1, 19: 1, 29: 1, 30: 1 };
  function dataTableSql(name, columns) {
    var ddl = columns.map(function (col) { return '"' + String(col.name).replace(/"/g, '') + '" ' + (NUMERIC_REFS[col.refId] ? 'NUMERIC' : 'TEXT'); });
    var hasPk = columns.some(function (col) { return col.name === name + '_ID'; });
    return 'CREATE TABLE IF NOT EXISTS "' + String(name).replace(/"/g, '') + '" (' + ddl.join(', ') + (hasPk ? ', PRIMARY KEY ("' + name + '_ID")' : '') + ')';
  }
  // one new column of a table that is already there (a reused dictionary table, or a staged table that gains a column): the same type rule as dataTableSql
  function columnSql(physName, col) {
    return 'ALTER TABLE "' + String(physName).replace(/"/g, '') + '" ADD COLUMN "' + String(col.name).replace(/"/g, '') + '" ' + (NUMERIC_REFS[col.refId] ? 'NUMERIC' : 'TEXT');
  }
  // A model table whose name the dictionary already holds outside the Ninja range (legacy Ninja, MRO_ModelMaker.handleModel L108-150: the table is looked up by name, upper case;
  // absent it is created, present it is reused and the sheet's columns are added; present, not user-maintained and with NO master, the row is left alone, L110).
  function existingTable(db, name) {
    var r = db.exec("SELECT AD_Table_ID, TableName, EntityType FROM AD_Table WHERE upper(TableName)=upper('" + q(name) + "') AND AD_Table_ID<" + NINJA_BASE + ' ORDER BY AD_Table_ID');
    return r.length && r[0].values.length ? { id: Number(r[0].values[0][0]), name: r[0].values[0][1], entity: r[0].values[0][2] } : null;
  }
  // the master of a detail, looked up in the dictionary by its table name: its own window (AD_Table.AD_Window_ID) and its tab there (createMasterDetail L827-879)
  function outsideMaster(db, name) {
    var r = db.exec("SELECT t.AD_Table_ID, t.AD_Window_ID, (SELECT w.IsActive FROM AD_Window w WHERE w.AD_Window_ID=t.AD_Window_ID) FROM AD_Table t WHERE t.TableName='" + q(name) + "' AND t.IsActive='Y' ORDER BY t.AD_Table_ID");
    if (!r.length || !r[0].values.length) return null;
    var v = r[0].values[0], out = { id: Number(v[0]), win: v[1] == null ? null : Number(v[1]), tab: null, lvl: 0 };
    if (out.win == null || v[2] !== 'Y') return out;
    var tb = db.exec('SELECT AD_Tab_ID, TabLevel FROM AD_Tab WHERE AD_Table_ID=' + out.id + ' AND AD_Window_ID=' + out.win + " AND IsActive='Y' ORDER BY TabLevel, SeqNo, AD_Tab_ID");
    if (tb.length && tb[0].values.length) { out.tab = Number(tb[0].values[0][0]); out.lvl = Number(tb[0].values[0][1]) || 0; }
    return out;
  }
  // The fields of a staged tab = legacy "Create Fields" (TabCreateFields.doIt :82-240): no field for the Created* / Updated* columns (:99), the order (:107-117), what is displayed, in the grid, read
  // only, and its place on the form. idOf: AD_Column_ID -> the field's id (only those columns get one). A field that is there is reactivated and keeps what a person set; one whose IsDisplayedGrid is
  // still NULL (staged before that was written) takes its grid values.
  function createFields(db, tabId, tableId, idOf, counts) {
    var r = db.exec('SELECT c.AD_Column_ID, c.ColumnName, c.Name, c.Description, c.Help, c.FieldLength, c.AD_Reference_ID, c.IsKey, c.IsParent, c.EntityType, b.TableName, b.AccessLevel FROM AD_Column c JOIN AD_Table b ON b.AD_Table_ID=c.AD_Table_ID ' +
      "WHERE c.IsActive='Y' AND c.AD_Table_ID=" + tableId);
    if (!r.length || RBREAK === 'nofields') return;
    var cols = r[0].values.map(function (v) { return { id: Number(v[0]), col: String(v[1]), name: v[2], description: v[3], help: v[4], length: Number(v[5]) || 0, ref: Number(v[6]), key: v[7] === 'Y', parent: v[8] === 'Y', entity: v[9], uu: String(v[1]).toUpperCase() === (String(v[10]) + '_UU').toUpperCase(), lvl: String(v[11] == null ? '' : v[11]) }; })
      .filter(function (c) { return idOf[c.id] && !/^(Created|Updated)/.test(c.name); });
    var FIRST = { AD_Client_ID: -100, AD_Org_ID: -90, Value: -80, Name: -70, Description: -60, Help: -50, IsActive: 1000000000 };
    var rank = function (c) { return c.parent && c.col !== 'AD_Client_ID' && c.col !== 'AD_Org_ID' ? -85 : FIRST[c.col] || c.id; };
    cols.sort(function (a, b) { return rank(a) - rank(b) || a.id - b.id; });
    var top = function (c) { return Number(val(db, 'SELECT COALESCE(MAX(' + c + '),0) FROM AD_Field WHERE AD_Tab_ID=' + tabId)) || 0; }, seq = top('SeqNo'), grid = top('SeqNoGrid');
    cols.forEach(function (c) {
      var id = idOf[c.id], shown = !(c.key || c.uu), isOrg = c.col === 'AD_Org_ID';
      var inGrid = shown && !(isOrg && /^[246]$/.test(c.lvl)) && !(c.col === 'AD_Client_ID' && !/^[67]$/.test(c.lvl));   // :147-150, :166-179
      var there = db.exec('SELECT IsDisplayedGrid FROM AD_Field WHERE AD_Field_ID=' + id), g = { isdisplayedgrid: inGrid ? 'Y' : 'N' };
      if (!there.length || !there[0].values[0][0]) { if (inGrid) { g.seqnogrid = grid += 10; } counts.gridFields = (counts.gridFields || 0) + 1; }
      if (there.length) {
        if (!there[0].values[0][0]) db.run('UPDATE AD_Field SET IsDisplayedGrid=?, SeqNoGrid=? WHERE AD_Field_ID=?', [g.isdisplayedgrid, g.seqnogrid || null, id]);
        save(db, 'AD_Field', 'AD_Field_ID', id); counts.skipped++; return;
      }
      if (shown) seq += 10;
      save(db, 'AD_Field', 'AD_Field_ID', id, Object.assign(g, { ad_tab_id: tabId, ad_column_id: c.id, name: String(c.name).replace(/_/g, ' '), description: c.description, help: c.help, displaylength: c.length,
        entitytype: c.entity === 'D' ? 'U' : c.entity, iscentrallymaintained: 'N', isdisplayed: shown ? 'Y' : 'N', seqno: shown ? seq : null,   // MField.setColumn :186-192; the legacy Ninja's fields keep their own names (AddTable.createTabFields)
        xposition: isOrg ? 4 : c.ref === 28 || c.ref === 20 ? 2 : null, columnspan: c.length >= 60 ? 5 : 2, numlines: c.ref === 14 ? 3 : c.ref === 36 || c.ref === 200267 ? 5 : c.ref === 34 ? 8 : null,
        isreadonly: /^(IsApproved|DocStatus|Processed|ProcessedOn|Processing)$/i.test(c.col) ? 'Y' : 'N', displaylogic: ACCT_DIM[c.col.toUpperCase()] ? '@$Element_' + ACCT_DIM[c.col.toUpperCase()] + '@=Y' : null }));
      counts.fields++;
    });
  }
  var ACCT_DIM = { AD_ORGTRX_ID: 'OT', C_CAMPAIGN_ID: 'MC', C_ACTIVITY_ID: 'AY', C_PROJECT_ID: 'PJ', USER1_ID: 'U1', USER2_ID: 'U2', C_COSTCENTER_ID: 'CC', C_DEPARTMENT_ID: 'DP' };   // TabCreateFields :201-218
  // The AD_Column fields of one model column. The standard ones are PO.copyValues of AD_Reference's own (legacy Ninja NewEmptyTable.createColumns, table 102): name, reference, length, mandatory, default.
  function columnFields(db, t, col, tableId, isParent) {
    var w = writer(db), trx = w.trx(), nm = col.name, key = nm === t.name + '_ID', uu = nm === t.name + '_UU', f = { ad_table_id: tableId, entitytype: 'U', callout: col.callout };
    var src = col.isStandard && !key ? trx.q('SELECT * FROM ad_column WHERE ad_table_id=102 AND columnname=?', [uu ? 'AD_Reference_UU' : nm])[0] : null;
    if (src) {
      w.ML.copyValues(trx, 'ad_column', src, { set: function (c, v) { if (f[c] == null) f[c] = v; } }, 0, 0);
      if (uu) { f.columnname = nm; f.name = nm.replace(/_/g, ' '); f.ad_element_id = null; f.isallowcopy = 'N'; }
      return { f: f, after: { description: null, help: null } };
    }
    var el = trx.q('SELECT ad_element_id AS id FROM ad_element WHERE upper(columnname)=?', [nm.toUpperCase()])[0];   // M_Element.get (NewEmptyTable.addColumn :163); a new name has no element here
    var len = { 20: 1, 12: 11, 29: 11, 15: 7, 16: 7, 14: 2000 }[col.refId] || 22;   // YesNo, Amount / Qty, Date / DateTime, Text
    Object.assign(f, { columnname: nm, name: nm.replace(/_/g, ' '), ad_reference_id: col.refId, fieldlength: col.length || len, isparent: isParent, iskey: key ? 'Y' : 'N', ad_element_id: el ? el.id : null,
      ismandatory: key || col.mandatory ? 'Y' : 'N', isidentifier: nm === 'Name' || col.identifier ? 'Y' : 'N', defaultvalue: col.defaultValue, isallowcopy: key ? 'N' : null });   // key: NewEmptyTable :87-90
    return { f: f, after: Object.assign({ columnname: nm }, col.help ? { help: col.help } : null) };
  }
  // §NINJA-ACCESS (bim-ootb #4162): who may open a staged window. Legacy MWindow.afterSave (MWindow.java :238-246) gives a NEW window one AD_Window_Access row
  // per automatic role (MRole.getOf "IsManual='N'"; MWindowAccess takes the role's client and org, read-write). The stage writes the window itself, so it does
  // the same here. Also for a staged window that holds NO access row at all (staged before this: nobody could open it). A window that has any row is left as it is.
  function windowAccess(db, windowId) {
    if (Number(val(db, 'SELECT COUNT(*) FROM AD_Window_Access WHERE AD_Window_ID=' + windowId)) > 0) return 0;
    var r = db.exec("SELECT AD_Role_ID, AD_Client_ID, AD_Org_ID FROM AD_Role WHERE IsManual='N' ORDER BY AD_Role_ID"), n = 0;
    (r.length ? r[0].values : []).forEach(function (v) {
      put(db, 'AD_Window_Access', { ad_window_id: windowId, ad_role_id: v[0], ad_client_id: v[1], ad_org_id: v[2], ad_window_access_uu: 'ninja-wa-' + windowId + '-' + Number(v[0]) });
      n++;
    });
    return n;
  }
  function node(db, id, parent, seqNo) { put(db, 'AD_TreeNodeMM', { ad_tree_id: NINJA_TREE_ID, node_id: id, parent_id: parent, seqno: seqNo }); }   // PO.insert_Tree, PO.java :5043-5058
  function stageModels(db, model, ts) {
    ts = ts != null ? ts : 0;
    writer(db, true).now = stamp(ts);   // Created / Updated of this run's rows
    var bundleName = model.bundleName || 'Ninja';
    var tables = model.tables || [];
    var counts = { tables: 0, cols: 0, windows: 0, tabs: 0, fields: 0, menus: 0, skipped: 0, callouts: 0, reused: [], leftAlone: [] };
    var ext = tables.map(function (t) { return existingTable(db, t.name); });
    var leave = tables.map(function (t, i) { return !!ext[i] && !t.master && ext[i].entity !== 'U'; });

    // ID sub-ranges (each table gets 200 column/field slots)
    var tBase  = NINJA_BASE;
    var wBase  = NINJA_BASE + 100000;
    var tabBase = NINJA_BASE + 200000;
    var fBase  = NINJA_BASE + 300000;
    var mBase  = NINJA_BASE + 400000;
    var cBase  = NINJA_BASE + 500000;
    var sBase  = NINJA_BASE + 450000, sEnd = cBase;   // the bundles' summary nodes

    // Determine parent menu ID: use the highest existing summary menu below NINJA_BASE
    var parentMenuId = Number(val(db,
      "SELECT COALESCE(MAX(AD_Menu_ID),0) FROM AD_Menu WHERE IsSummary='Y' AND AD_Menu_ID < " + NINJA_BASE
    )) || 0;

    // ── Summary menu node: the bundle's OWN, found by its name (bim-compiler prompts/ERP_MIS_WINDOW_FROM_CSV.md §12.1 F2) ──
    var summaryMenuId = BREAK === 'onenode' ? mBase : (Number(val(db, "SELECT MIN(AD_Menu_ID) FROM AD_Menu WHERE IsSummary='Y' AND AD_Menu_ID>=" + sBase +
      ' AND AD_Menu_ID<' + sEnd + " AND Name='" + q(bundleName) + "'")) || 0);
    if (!summaryMenuId) summaryMenuId = Math.max(sBase - 1, Number(val(db, 'SELECT MAX(AD_Menu_ID) FROM AD_Menu WHERE AD_Menu_ID>=' + sBase + ' AND AD_Menu_ID<' + sEnd)) || 0) + 1;
    counts[save(db, 'AD_Menu', 'AD_Menu_ID', summaryMenuId, { name: bundleName, description: 'Ninja bundle: ' + bundleName, issummary: 'Y' }) ? 'menus' : 'skipped']++;
    if (parentMenuId && isMissing(db, 'AD_TreeNodeMM', 'AD_Tree_ID=' + NINJA_TREE_ID + ' AND Node_ID=' + summaryMenuId)) node(db, summaryMenuId, parentMenuId, 1000);
    counts.node = summaryMenuId;

    // ── §GT-NINJA master/detail resolution — from the model only (t.master + the staged table set) ──
    var byName = {};
    tables.forEach(function (t, i) { byName[t.name] = i; });
    var parentOf = tables.map(function (t) {
      var m = t.master, mi = (m && m !== t.name) ? byName[m] : undefined;
      if (mi === undefined) return -1;
      var fk = m + '_ID';
      return t.columns.some(function (c) { return c.name === fk; }) ? mi : -1;
    });
    tables.forEach(function (t, i) {                       // cycle guard: a loop has no root — break it at its entry point
      var j = i, n = 0; while (parentOf[j] >= 0 && n <= tables.length) { j = parentOf[j]; n++; }
      if (n > tables.length) parentOf[i] = -1;
    });
    var rootOf = [], levelOf = [], seqOf = [], kids = tables.map(function () { return []; }), roots = [];
    tables.forEach(function (t, i) { if (parentOf[i] >= 0) kids[parentOf[i]].push(i); else roots.push(i); });
    (function walk() {                                     // depth-first per root: a detail tab always follows its master tab
      roots.forEach(function (r) {
        var pos = 0;
        (function dfs(i, lvl) { rootOf[i] = r; levelOf[i] = lvl; seqOf[i] = 10 * (++pos); kids[i].forEach(function (k) { dfs(k, lvl + 1); }); })(r, 0);
      });
    })();
    counts.details = 0; counts.dataTables = 0; counts.attached = [];
    // ── a root whose Master is NOT in the model but is in the dictionary: its tab goes into that table's own window, after the tabs that are there
    //    (legacy Ninja, MRO_ModelMaker.createMasterDetail L823-926: "This can also attach any table to another table's parent Window!"). §12.9
    var att = tables.map(function () { return null; });
    tables.forEach(function (t, i) {
      if (XBREAK === 'noattach' || parentOf[i] >= 0 || !t.master || t.master === t.name || byName[t.master] !== undefined) return;
      var m = outsideMaster(db, t.master);
      if (m && m.tab) att[i] = { win: m.win, lvl: m.lvl + 1, seq: null, master: t.master };
    });

    // ── slot offset: IDs are index-derived (deterministic), but a slot may already hold a DIFFERENT table — ad_seed.db ships a
    //    deactivated Ninja leftover (C_Attendance @7000000), and ensure() would silently reactivate it AS this model's table.
    //    Shift the whole model to the first offset where every slot is free or already ours (same TableName) — re-stage-stable.
    var slot = 0;
    for (;;) {
      var clash = tables.some(function (t, i) {
        var nm = val(db, 'SELECT TableName FROM AD_Table WHERE AD_Table_ID=' + (tBase + i + slot));
        if (nm != null && (ext[i] || nm !== t.name)) return true;   // a reused table makes no AD_Table row, so a row in its slot is another model's
        // the slot's tab id is taken by every table, reused ones too: it must be free or already this table's (a reused table left no AD_Table row to tell)
        var own = val(db, 'SELECT t.TableName FROM AD_Tab tb JOIN AD_Table t ON t.AD_Table_ID=tb.AD_Table_ID WHERE tb.AD_Tab_ID=' + (tabBase + i + slot));
        return own != null && String(own).toUpperCase() !== String(t.name).toUpperCase();
      });
      if (!clash) break;
      slot++;
    }
    counts.slot = slot;

    tables.forEach(function (t, ti) {
      if (leave[ti]) { counts.leftAlone.push(t.name); return; }
      var A = att[rootOf[ti]], isDetail = parentOf[ti] >= 0 || !!A, E = ext[ti];
      var si       = ti + slot;
      var tableId  = E ? E.id : tBase + si;
      var have = {}, others = [];                              // a reused table: its columns by name, and the ones the sheet does not name
      if (E) {
        counts.reused.push(t.name);
        var ec = db.exec("SELECT AD_Column_ID, ColumnName FROM AD_Column WHERE AD_Table_ID=" + E.id + " AND IsActive='Y' AND AD_Column_ID<" + NINJA_BASE + ' ORDER BY AD_Column_ID');
        (ec.length ? ec[0].values : []).forEach(function (v) { have[String(v[1]).toUpperCase()] = Number(v[0]); });
        var named = {}; t.columns.forEach(function (c) { named[c.name.toUpperCase()] = 1; });
        (ec.length ? ec[0].values : []).forEach(function (v) { if (!named[String(v[1]).toUpperCase()]) others.push({ id: Number(v[0]), name: v[1] }); });
      }
      var windowId = wBase    + (isDetail ? rootOf[ti] : ti) + slot;   // a detail lives in its root master's window
      var ownWinId = wBase    + si;
      var tabId    = tabBase  + si;
      var menuId   = mBase    + 1 + si;
      var tabLevel = isDetail ? levelOf[ti] : (t.master ? 1 : 0);
      var tabSeq   = isDetail ? seqOf[ti] : 10;
      if (A) {                                                 // the attached tree: levels and order continue from the window that is there; a re-stage keeps the place it took
        if (A.seq == null) {
          var curSeq = val(db, 'SELECT SeqNo FROM AD_Tab WHERE AD_Tab_ID=' + (tabBase + rootOf[ti] + slot));
          A.seq = curSeq != null ? Number(curSeq) : 10 + 10 * (Number(val(db, 'SELECT COUNT(*) FROM AD_Tab WHERE AD_Window_ID=' + A.win)) || 1);   // legacy L902-904: 10 + the window's tab count x 10
        }
        windowId = A.win; tabLevel = A.lvl + levelOf[ti]; tabSeq = A.seq + seqOf[ti] - 10;
        if (rootOf[ti] === ti) counts.attached.push({ table: t.name, master: A.master, window: A.win });
      }
      if (isDetail) counts.details++;
      var colStart = cBase    + si * 200;
      var fieldStart = fBase  + si * 200;

      // AD_Window — a detail has none of its own (a stale one from a pre-§GT-NINJA staging is deactivated, with its menu leaf)
      if (isDetail) {
        db.run("UPDATE AD_Window SET IsActive='N' WHERE AD_Window_ID=" + ownWinId);
        db.run("UPDATE AD_Menu SET IsActive='N' WHERE AD_Menu_ID=" + menuId);
      } else counts[save(db, 'AD_Window', 'AD_Window_ID', windowId, { name: t.windowName || t.name.replace(/_/g, ' '), description: 'Ninja: ' + t.name, windowtype: 'M' }) ? 'windows' : 'skipped']++;

      // AD_Table (a reused table keeps its own row untouched)
      if (!E) counts[save(db, 'AD_Table', 'AD_Table_ID', tableId, { tablename: t.name, name: t.name.replace(/_/g, ' '), description: 'Ninja: ' + t.name, ad_window_id: windowId,
        accesslevel: '3', isdeleteable: 'Y', isview: t.isView ? 'Y' : 'N' }) ? 'tables' : 'skipped']++;   // Client + Organisation, records may be deleted: MRO_ModelMaker :128-129
      if (!E) db.run('UPDATE AD_Table SET AD_Window_ID=' + windowId + ' WHERE AD_Table_ID=' + tableId);   // re-stage corrects the shape
      // a model table that is a VIEW of something else (t.isView, ninja_model IsView): AD_Table.IsView, which makes every tab on it read-only
      // (GridTab.java:155, erp/ad_gridtab.js); a reused dictionary table keeps its own
      if (!E && t.isView) db.run("UPDATE AD_Table SET IsView='Y' WHERE AD_Table_ID=" + tableId);
      if (!isDetail && !A && t.windowName) { db.run("UPDATE AD_Window SET Name='" + q(t.windowName) + "' WHERE AD_Window_ID=" + windowId); db.run("UPDATE AD_Menu SET Name='" + q(t.windowName) + "' WHERE AD_Menu_ID=" + menuId); }

      // AD_Tab
      counts[save(db, 'AD_Tab', 'AD_Tab_ID', tabId, { ad_window_id: windowId, name: t.tabName || t.name.replace(/_/g, ' '), ad_table_id: tableId, tablevel: tabLevel, seqno: tabSeq }) ? 'tabs' : 'skipped']++;
      db.run('UPDATE AD_Tab SET AD_Window_ID=' + windowId + ', TabLevel=' + tabLevel + ', SeqNo=' + tabSeq + ' WHERE AD_Tab_ID=' + tabId);
      if (t.tabName) db.run("UPDATE AD_Tab SET Name='" + q(t.tabName) + "' WHERE AD_Tab_ID=" + tabId);

      // AD_Columns + AD_Fields
      // a reused table's other columns get a field too (legacy createTabFields: every column of the table)
      var idOf = {};
      others.forEach(function (o, k) { idOf[o.id] = fieldStart + 100 + k; });
      t.columns.forEach(function (col, ci) {
        var old = E ? have[col.name.toUpperCase()] : 0, colId = old || (colStart + ci);
        idOf[colId] = fieldStart + ci;
        if (old) return;                                      // the table has this column already: it is left as it is
        var isParent = (isDetail && col.name === t.master + '_ID') ? 'Y' : 'N', c = columnFields(db, t, col, tableId, isParent);   // §GT-NINJA — iDempiere's link-column marker
        if (save(db, 'AD_Column', 'AD_Column_ID', colId, c.f, c.after)) { counts.cols++; if (col.callout) counts.callouts++; }
        else { counts.skipped++; db.run('UPDATE AD_Column SET IsParent=?' + (isParent === 'Y' ? ", IsUpdateable='N'" : '') + ' WHERE AD_Column_ID=? AND IsParent IS NOT ?', [isParent, colId, isParent]); }   // a re-stage corrects the link
      });
      createFields(db, tabId, tableId, idOf, counts);

      // Data table (iDempiere: Synchronize Column / "Create Table in DB"). Without it the window renders "table not in this seed"
      // (idempiere.html renderActiveTab) and neither tab has a row source — AD alone is not a module. Seed convention: NUMERIC / TEXT,
      // PRIMARY KEY on <Table>_ID. IF NOT EXISTS: a re-stage / rollback never touches rows already entered.
      if (E) {                                                 // the table is there: only the columns the sheet adds (legacy: Synchronize Column, ALTER TABLE ADD)
        var phys = val(db, "SELECT name FROM sqlite_master WHERE type='table' AND lower(name)=lower('" + q(E.name) + "')");
        if (phys) {
          var pc = {}; var pr = db.exec('PRAGMA table_info("' + String(phys).replace(/"/g, '') + '")'); (pr.length ? pr[0].values : []).forEach(function (v) { pc[String(v[1]).toUpperCase()] = 1; });
          t.columns.forEach(function (col) { if (!have[col.name.toUpperCase()] && !pc[col.name.toUpperCase()]) { db.run(columnSql(phys, col)); counts.colsAdded = (counts.colsAdded || 0) + 1; } });
        }
      } else {
      if (isMissing(db, 'sqlite_master', "type='table' AND lower(name)=lower('" + q(t.name) + "')")) counts.dataTables = (counts.dataTables || 0) + 1;
      db.run(dataTableSql(t.name, t.columns));
      }

      // AD_Menu leaf — one per WINDOW (a detail is a tab of its master's window, not a menu entry)
      if (isDetail) { /* §GT-NINJA no menu leaf */ }
      else if (save(db, 'AD_Menu', 'AD_Menu_ID', menuId, { name: t.windowName || t.name.replace(/_/g, ' '), description: 'Ninja: ' + t.name, action: 'W', ad_window_id: windowId })) {
        counts.menus++;
        if (isMissing(db, 'AD_TreeNodeMM', 'AD_Tree_ID=' + NINJA_TREE_ID + ' AND Node_ID=' + menuId)) node(db, menuId, summaryMenuId, ti + 1);
      } else { counts.skipped++; }
      if (!isDetail) db.run('UPDATE AD_TreeNodeMM SET Parent_ID=' + summaryMenuId + ' WHERE AD_Tree_ID=' + NINJA_TREE_ID + ' AND Node_ID=' + menuId);   // a re-stage moves the leaf under its bundle's own node
    });
    // §NINJA-ACCESS: every window that holds a tab of the model can be opened by the automatic roles
    var seenWin = {};
    tables.forEach(function (t) {
      var tr = db.exec("SELECT tb.AD_Tab_ID, tb.AD_Window_ID FROM AD_Tab tb JOIN AD_Table b ON b.AD_Table_ID=tb.AD_Table_ID WHERE b.TableName='" + q(t.name) + "' AND tb.IsActive='Y' AND tb.AD_Tab_ID>=" + tabBase);
      (tr.length ? tr[0].values : []).forEach(function (v) {
        if (v[1] != null && Number(v[1]) >= wBase && !seenWin[v[1]]) { seenWin[v[1]] = 1; counts.windowAccess = (counts.windowAccess || 0) + windowAccess(db, Number(v[1])); }
      });
    });
    emptyNodesOff(db);

    // kernel_ops audit
    ensureKernelOps(db);
    db.run("INSERT INTO kernel_ops (timestamp, op_type, parameters)" +
      " VALUES (" + ts + ",'NINJA_STAGE','" +
      q(JSON.stringify({ bundle: bundleName, tables: counts.tables, cols: counts.cols })) + "')");

    return counts;
  }

  // A staged summary node with no active leaf under it is switched off (stage and rollback both end with it).
  function emptyNodesOff(db) {
    db.run("UPDATE AD_Menu SET IsActive='N' WHERE IsSummary='Y' AND IsActive='Y' AND AD_Menu_ID>=" + NINJA_BASE +
      ' AND NOT EXISTS (SELECT 1 FROM AD_TreeNodeMM n JOIN AD_Menu l ON l.AD_Menu_ID=n.Node_ID' +
      " WHERE n.AD_Tree_ID=" + NINJA_TREE_ID + " AND n.Parent_ID=AD_Menu.AD_Menu_ID AND l.IsActive='Y')");
  }

  // ── rollbackModel(db, model) — SET IsActive='N' on what ONE model staged (§12.1 F1). `model` is the model object
  //    ({ bundleName, tables:[{name}] }); a bundle NAME is taken too (an emitted bundle module passes it): its tables are
  //    the ones whose windows hang under the node of that name. No model, or a name no node carries: refused (never "all").
  function rollbackModel(db, model) {
    var counts = { tables: 0, cols: 0, windows: 0, tabs: 0, fields: 0, menus: 0 }, ids = [], name;
    function list(sql) { var r = db.exec(sql); return r.length ? r[0].values.map(function (v) { return Number(v[0]); }) : []; }
    function off(table, where) {
      var n = Number(val(db, 'SELECT COUNT(*) FROM ' + table + " WHERE IsActive='Y' AND " + where)) || 0;
      if (n) db.run('UPDATE ' + table + " SET IsActive='N' WHERE " + where);
      return n;
    }
    if (BREAK === 'blanket') ids = list('SELECT AD_Table_ID FROM AD_Table WHERE AD_Table_ID>=' + NINJA_BASE);
    else if (model && typeof model === 'object' && model.tables) {
      name = model.bundleName;
      model.tables.forEach(function (t) { ids = ids.concat(list("SELECT AD_Table_ID FROM AD_Table WHERE upper(TableName)=upper('" + q(t.name) + "')")); });   // a reused dictionary table too: only its Ninja-range columns and tabs go off
    } else if (typeof model === 'string' && model) {
      name = model;
      ids = list('SELECT DISTINCT t.AD_Table_ID FROM AD_Menu s JOIN AD_TreeNodeMM n ON n.Parent_ID=s.AD_Menu_ID AND n.AD_Tree_ID=' + NINJA_TREE_ID +
        ' JOIN AD_Menu l ON l.AD_Menu_ID=n.Node_ID JOIN AD_Tab t ON t.AD_Window_ID=l.AD_Window_ID' +
        " WHERE s.IsSummary='Y' AND s.AD_Menu_ID>=" + NINJA_BASE + " AND s.Name='" + q(model) + "' AND t.AD_Tab_ID>=" + NINJA_BASE);
      if (!ids.length) throw new Error('rollbackModel: no staged bundle is named ' + model + ' (nothing was changed)');
    } else throw new Error('rollbackModel needs the model (or its bundle name): a rollback of every staged model is not offered');
    if (ids.length) {
      var inT = '(' + ids.join(',') + ')', tabs = list('SELECT AD_Tab_ID FROM AD_Tab WHERE AD_Table_ID IN ' + inT + ' AND AD_Tab_ID>=' + NINJA_BASE), wins = list('SELECT DISTINCT AD_Window_ID FROM AD_Tab WHERE AD_Table_ID IN ' + inT + ' AND AD_Tab_ID>=' + NINJA_BASE + ' AND AD_Window_ID>=' + NINJA_BASE);
      counts.tables = off('AD_Table', 'AD_Table_ID IN ' + inT + ' AND AD_Table_ID>=' + NINJA_BASE);
      counts.cols   = off('AD_Column', 'AD_Table_ID IN ' + inT + ' AND AD_Column_ID>=' + NINJA_BASE);
      if (tabs.length) { counts.fields = off('AD_Field', 'AD_Tab_ID IN (' + tabs.join(',') + ')'); counts.tabs = off('AD_Tab', 'AD_Tab_ID IN (' + tabs.join(',') + ')'); }
      wins.forEach(function (w) {   // a window goes when no active tab is left in it; its menu leaf goes with it
        if (Number(val(db, "SELECT COUNT(*) FROM AD_Tab WHERE IsActive='Y' AND AD_Window_ID=" + w))) return;
        counts.windows += off('AD_Window', 'AD_Window_ID=' + w);
        counts.menus += off('AD_Menu', 'AD_Window_ID=' + w + ' AND AD_Menu_ID>=' + NINJA_BASE);
      });
      var before = Number(val(db, "SELECT COUNT(*) FROM AD_Menu WHERE IsSummary='Y' AND IsActive='Y' AND AD_Menu_ID>=" + NINJA_BASE)) || 0;
      emptyNodesOff(db);
      counts.menus += before - (Number(val(db, "SELECT COUNT(*) FROM AD_Menu WHERE IsSummary='Y' AND IsActive='Y' AND AD_Menu_ID>=" + NINJA_BASE)) || 0);
    }
    console.log('§NINJA_ROLLBACK bundle=' + (name || 'unknown') + ' tables=' + counts.tables + ' cols=' + counts.cols + ' windows=' + counts.windows + ' tabs=' + counts.tabs + ' fields=' + counts.fields + ' menus=' + counts.menus);

    ensureKernelOps(db);
    db.run("INSERT INTO kernel_ops (timestamp, op_type, parameters)" +
      " VALUES (0,'NINJA_ROLLBACK','" +
      q(JSON.stringify(Object.assign({ bundle: name || 'unknown' }, counts))) + "')");
    return counts;
  }

  // completeSeedRows(db) - the seed carries the rows of ONE old stage run (C_Attendance, retired to IsActive='N', and its fields) with the short lists it wrote. Their empty cells take what rowOf gives;
  //   Created = the stamp scripts/seed_hba_erp.js (NOW) gives that run. Rows from 7,800,000 up are another script's, which records no stamp: their Created stays empty (W-G11-NOTNULL lists it).
  function completeSeedRows(db) {
    var n = 0, T = ['AD_Window', 'AD_Table', 'AD_Tab', 'AD_Column', 'AD_Field', 'AD_Menu', 'AD_TreeNodeMM'], w = null;
    T.forEach(function (t) {
      var key = t === 'AD_TreeNodeMM' ? 'node_id' : t.toLowerCase() + '_id', r = db.exec('SELECT * FROM ' + t + ' WHERE ' + key + '>=' + NINJA_BASE + ' AND CreatedBy IS NULL'); if (!r.length) return;
      w = w || writer(db, true); w.now = '2026-07-03 00:00:00';
      var cs = r[0].columns.map(function (c) { return c.toLowerCase(); });
      r[0].values.forEach(function (v) {
        var have = {}; cs.forEach(function (c, i) { if (v[i] != null) have[c] = v[i]; });
        var full = rowOf(db, t, Object.assign({}, have)), add = cs.filter(function (c) { return have[c] == null && full[c] != null && !(/^(created|updated)$/.test(c) && have[key] >= NINJA_BASE + 800000); });
        db.run('UPDATE ' + t + ' SET ' + add.map(function (c) { return c + '=?'; }).join(',') + ' WHERE ' + key + '=?', add.map(function (c) { return full[c]; }).concat([have[key]])); n += add.length;
      });
    });
    if (w) w.now = null; return n;
  }

  // ── extractModel(db, AD_Window_ID) — INVERSE of stageModels. Implementing NINJA_MODE_LANE.md §1.
  // Reads AD_Window/AD_Table/AD_Tab/AD_Column back from db and reconstructs the model shape
  // { bundleName, tables:[{name,master,workflow,kanban,columns}] } that parseSheet produces.
  // PURE read — no mutations. Non-standard columns only (standard cols are re-added by buildTable).
  //
  // STRUCTURAL BOUNDARY (NINJA_MODE_LANE.md §3): the round-trip is EXACT for everything stageModels
  // persists — table/column/refId/master/workflow/callout. It does NOT reconstruct what staging never
  // writes: L#-list values (parsed by parseColDef but not staged to AD_Ref_List), validation rules
  // (AD_Val_Rule_ID), or display logic. Those travel as crafted JS / behaviour, not via the grammar.
  var STANDARD_COL_NAMES = ['AD_Client_ID','AD_Org_ID','IsActive','Created','CreatedBy','Updated','UpdatedBy'];
  var WORKFLOW_COL_NAMES  = ['DocStatus','DocAction'];
  var DT_ID = 13, DT_STRING = 10, DT_TABLEDIR = 19, DT_TABLE = 18;

  function extractModel(db, AD_Window_ID) {
    function rows(sql, p) {
      var r = db.exec(sql, p || []); if (!r.length) return [];
      var cs = r[0].columns;
      return r[0].values.map(function (v) { var o = {}; cs.forEach(function (c,i){ o[c]=v[i]; }); return o; });
    }
    function one(sql, p) { var r = rows(sql, p); return r[0] || null; }

    var win = one('SELECT AD_Window_ID,Name,Description FROM AD_Window WHERE AD_Window_ID=?', [AD_Window_ID]);
    if (!win) return null;

    // bundleName: strip "Ninja: " prefix from Description, fall back to Name
    var bundleName = win.Description ? String(win.Description).replace(/^Ninja:\s*/,'') : win.Name;

    var tables = rows(
      'SELECT AD_Table_ID,TableName FROM AD_Table WHERE AD_Window_ID=? AND IsActive="Y" ORDER BY AD_Table_ID',
      [AD_Window_ID]
    );

    var modelTables = tables.map(function (tbl) {
      var tab = one(
        'SELECT TabLevel FROM AD_Tab WHERE AD_Table_ID=? AND IsActive="Y" ORDER BY SeqNo LIMIT 1',
        [tbl.AD_Table_ID]
      );
      var tabLevel = tab ? Number(tab.TabLevel) : 0;

      var cols = rows(
        'SELECT ColumnName,AD_Reference_ID,IsParent FROM AD_Column WHERE AD_Table_ID=? AND IsActive="Y" ORDER BY AD_Column_ID',
        [tbl.AD_Table_ID]
      );

      var tableName = tbl.TableName;
      var stdSet    = { [tableName+'_ID']:1, [tableName+'_UU']:1 };
      STANDARD_COL_NAMES.forEach(function(n){ stdSet[n]=1; });

      var hasWorkflow = false, hasKanban = false;
      var userCols = [];

      cols.forEach(function (c) {
        var nm = c.ColumnName;
        if (stdSet[nm]) return;                     // skip standard boilerplate
        if (WORKFLOW_COL_NAMES.indexOf(nm) >= 0) { hasWorkflow = true; if (nm==='DocStatus') hasKanban=true; return; }
        userCols.push({ name: nm, refId: c.AD_Reference_ID, isParent: c.IsParent === 'Y' });
      });

      // §GT-NINJA master = the column AD marks IsParent='Y' (iDempiere's own link marker, GridWindow.initTab) — read from the AD,
      // not inferred from position. buildTable APPENDS the generated FK after the user columns, so on re-parse it lands last again.
      // LEGACY (staged before §GT-NINJA, own-window TabLevel-1 shape, no IsParent): fall back to the last non-standard *_ID TableDir
      // col of a TabLevel>0 tab — never the first (a user col like AD_User_ID/C_BPartner_ID can precede it). Pop it off the tail.
      var masterCol = null, pi = -1;
      userCols.forEach(function (c, i) { if (c.isParent && c.name.slice(-3) === '_ID' && pi < 0) pi = i; });
      if (pi >= 0) { masterCol = userCols[pi].name.slice(0, -3); userCols.splice(pi, 1); }
      else if (tabLevel > 0 && userCols.length) {
        var last = userCols[userCols.length - 1];
        if (last.name.slice(-3) === '_ID' &&
            (last.refId === DT_TABLEDIR || last.refId === DT_TABLE)) {
          masterCol = last.name.slice(0, -3);       // strip _ID → master table name
          userCols.pop();                           // drop the generated FK col
        }
      }
      userCols = userCols.map(function (c) { return { name: c.name, refId: c.refId }; });

      return { name: tableName, master: masterCol || null, workflow: hasWorkflow, kanban: hasKanban,
               columns: userCols };
    });

    return { bundleName: bundleName, tables: modelTables };
  }

  var API = { stageModels: stageModels, dataTableSql: dataTableSql, columnSql: columnSql, existingTable: existingTable, outsideMaster: outsideMaster, rollbackModel: rollbackModel, extractModel: extractModel, rowOf: rowOf, completeSeedRows: completeSeedRows, NINJA_BASE: NINJA_BASE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.NinjaStage = API;

})(typeof self !== 'undefined' ? self : this);
