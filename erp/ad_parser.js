// ad_parser.js — iDempiere Application Dictionary parser for SQLite
// Implementing docs/ERP.md §3 — Witness: W-ERP-AD
// Reads AD_Menu, AD_Window, AD_Tab, AD_Field, AD_Column from SQLite.
// Returns structured objects. No rendering. No side effects except §-log.
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
(function () {
  'use strict';

  // ── Reference type map (iDempiere AD_Reference_ID → input type) ──

  var REF_TYPES = {
    10: 'string',     // String
    11: 'integer',    // Integer
    12: 'amount',     // Amount
    13: 'id',         // ID (hidden PK)
    14: 'text',       // Text (multiline)
    15: 'date',       // Date
    16: 'datetime',   // DateTime
    17: 'list',       // List (dropdown from AD_Ref_List)
    19: 'tableDirect', // TableDirect (FK lookup)
    20: 'table',      // Table (FK with validation rule)
    22: 'number',     // Number
    28: 'button',     // Button (DocAction)
    29: 'quantity',   // Quantity
    30: 'search',     // Search (typeahead)
    38: 'yesno'       // Yes-No (checkbox)
  };

  // ── Compiled manifest (prompts/ERP_KERNEL_MONSTERS.md §4) ───────────
  // When set, getWindow() / per-table field lookups for the 7 curated windows
  // come from manifest.json (~17KB gz) instead of querying ad_seed.db.
  // BEHAVIOR-PRESERVING: fields are mapped through the SAME REF_TYPES map used
  // by getFields(), so rendering is byte-identical to the DB path. Windows and
  // tables absent from the manifest fall through to the DB transparently.
  var _manifest = null;
  var _winById = {};        // windowId(Number) -> getWindow-shaped object
  var _fieldsByTable = {};  // tableName -> getFields-shaped fields[]

  // ── Reflexive self-edit tip-source (FRONTEND_LANE_MASTER §PENDING WITNESS, W-AD-SELFEDIT-LIVE) ──
  // The AD reads below normally read RAW from the loaded ad_seed db. A LIVE dictionary edit (✎ Edit-mode
  // on AD_Field/AD_Window/AD_Tab) lands as a signed CRUD_UPDATE in the crud overlay's SEPARATE sidecar
  // db, so a refold would not see it. The host (idempiere.html) injects a tip-source that overlays those
  // signed edits via the SAME CrudOverlay.listTip verb the engine witness (W-AD-SELFEDIT) used — so the
  // form/menu rebuilds = re-read-the-dictionary, NOT recompile. Default null → reads stay pure (engine
  // witnesses + pre-login unaffected). NON-INVENT: the tip only carries what a signed op actually wrote.
  var _tipSource = null;
  function setTipSource(fn) { _tipSource = (typeof fn === 'function') ? fn : null; }
  // _applyTip(table, pkCol, rawRows) → rows with the sidecar's latest-wins edits overlaid (or rawRows on
  // any miss/throw — the dictionary read must never break because the overlay is absent/erroring).
  function _applyTip(table, pkCol, rawRows) {
    if (!_tipSource || !rawRows || !rawRows.length) return rawRows;
    try {
      var out = _tipSource(table, pkCol, rawRows);
      return (out && out.length) ? out : rawRows;
    } catch (e) { console.log('§AD_PARSER tip-miss table=' + table + ' err=' + e.message); return rawRows; }
  }

  function _mapField(mf) {
    var ref = Number(mf.ref) || 10;
    return {
      id: null, name: mf.label, description: '', seqNo: mf.seq,
      isDisplayed: true,
      displayLogic: mf.dl || null,
      isMandatory: !!mf.mandatory,
      isReadOnly: !!mf.readonly,
      defaultValue: mf.def || null,
      columnId: null, columnName: mf.col,
      referenceId: ref,
      referenceType: REF_TYPES[ref] || 'string',
      fieldLength: mf.len || null,
      isKey: !!mf.key,
      isIdentifier: !!mf.identifier
    };
  }

  function _mapTab(mt) {
    return {
      id: null, name: mt.name, description: '', help: '',
      tableId: null, tabLevel: mt.level, seqNo: mt.seq,
      isSingleRow: !!mt.singleRow, isReadOnly: !!mt.readonly,
      whereClause: mt.where || null, orderByClause: mt.orderBy || null,
      tableName: mt.table,
      fk: mt.fk || null,
      fields: (mt.fields || []).map(_mapField)
    };
  }

  function setManifest(m) {
    if (!m || !m.windows) { console.log('§AD_PARSER setManifest: empty/invalid'); return; }
    _manifest = m;
    _winById = {};
    _fieldsByTable = {};
    var nWin = 0, nTab = 0, nFld = 0;
    Object.keys(m.windows).forEach(function (id) {
      var mw = m.windows[id];
      var tabs = (mw.tabs || []).map(_mapTab);
      _winById[Number(id)] = {
        id: Number(id), name: mw.name, description: '', help: '',
        windowType: 'M', tabs: tabs
      };
      nWin++;
      tabs.forEach(function (t) {
        nTab++; nFld += t.fields.length;
        // header tab (level 0) wins over a child tab of the same table
        if (!_fieldsByTable[t.tableName]) _fieldsByTable[t.tableName] = t.fields;
      });
    });
    console.log('§AD_PARSER setManifest windows=' + nWin + ' tabs=' + nTab +
                ' fields=' + nFld + ' v' + (m.version || '?'));
  }

  // getFields-shaped fields for a table from the manifest only (null if absent).
  function getManifestFields(tableName) {
    return _fieldsByTable[tableName] || null;
  }

  /**
   * Init: log AD table counts.
   * @param {Object} db  sql.js database
   */
  function init(db) {
    var counts = {};
    var tables = ['AD_Menu', 'AD_TreeNodeMM', 'AD_Window', 'AD_Tab', 'AD_Field',
                  'AD_Column', 'AD_Table', 'AD_Reference', 'AD_Ref_List', 'AD_Element'];
    for (var i = 0; i < tables.length; i++) {
      try {
        var r = db.exec('SELECT COUNT(*) FROM ' + tables[i]);
        counts[tables[i]] = r.length ? Number(r[0].values[0][0]) : 0;
      } catch (e) {
        counts[tables[i]] = -1;
      }
    }
    console.log('§AD_PARSER init menu=' + counts.AD_Menu + ' windows=' + counts.AD_Window +
                ' tabs=' + counts.AD_Tab + ' fields=' + counts.AD_Field +
                ' columns=' + counts.AD_Column + ' tables=' + counts.AD_Table);
    return counts;
  }

  // ── Menu Tree ──────────────────────────────────────────────────────

  /**
   * Build the full AD menu tree from AD_Menu + AD_TreeNodeMM.
   * @param {Object} db  sql.js database
   * @returns {Array} root-level menu nodes with children
   */
  function getMenuTree(db) {
    console.log('§AD_PARSER getMenuTree enter');

    // Get all menu nodes
    var menuR = db.exec(
      'SELECT m.AD_Menu_ID, m.Name, m.Description, m.IsSummary, m.Action, m.AD_Window_ID, ' +
      'm.AD_Process_ID, m.AD_Form_ID, m.AD_Workflow_ID, m.AD_Task_ID, m.AD_InfoWindow_ID ' +   // §AD-MENU-PRF-LIVE — P/R leaves carry the process, X the form; §19.14 F the workflow, T the task, I the info window
      'FROM AD_Menu m WHERE m.IsActive = \'Y\' ORDER BY m.Name');
    if (!menuR.length) { console.log('§AD_PARSER getMenuTree no menus'); return []; }

    var menuMap = {};
    menuR[0].values.forEach(function (row) {
      menuMap[row[0]] = {
        id: row[0], name: (row[1] || '').trim(), description: row[2],
        isSummary: row[3] === 'Y', action: row[4], windowId: row[5],
        processId: row[6], formId: row[7], workflowId: row[8], taskId: row[9], infoWindowId: row[10],
        children: []
      };
    });

    // Get tree hierarchy (AD_Tree_ID = 10 = main menu)
    var treeR = db.exec(
      'SELECT Node_ID, Parent_ID, SeqNo FROM AD_TreeNodeMM ' +
      'WHERE AD_Tree_ID = 10 AND IsActive = \'Y\' ORDER BY SeqNo');
    if (!treeR.length) { console.log('§AD_PARSER getMenuTree no tree nodes'); return []; }

    var roots = [];
    treeR[0].values.forEach(function (row) {
      var nodeId = row[0], parentId = row[1];
      var node = menuMap[nodeId];
      if (!node) return;

      if (parentId === 0 || !menuMap[parentId]) {
        roots.push(node);
      } else {
        menuMap[parentId].children.push(node);
      }
    });

    // Sort children by SeqNo (already ordered by query)
    console.log('§AD_PARSER getMenuTree nodes=' + Object.keys(menuMap).length +
                ' roots=' + roots.length);
    return roots;
  }

  // ── Window ─────────────────────────────────────────────────────────

  /**
   * Get a window definition with its tabs.
   * @param {Object} db        sql.js database
   * @param {number} windowId  AD_Window_ID
   * @returns {Object|null} { id, name, description, windowType, tabs: [...] }
   */
  function getWindow(db, windowId) {
    // Manifest-first (curated windows) — clone so callers can't mutate the cache.
    var mw = _winById[Number(windowId)];
    if (mw) {
      console.log('§AD_PARSER getWindow id=' + windowId + ' name=' + mw.name +
                  ' tabs=' + mw.tabs.length + ' source=manifest');
      return JSON.parse(JSON.stringify(mw));
    }

    console.log('§AD_PARSER getWindow id=' + windowId + ' source=db');

    var winR = db.exec(
      'SELECT AD_Window_ID, Name, Description, Help, WindowType ' +
      'FROM AD_Window WHERE AD_Window_ID = ? AND IsActive = \'Y\'', [windowId]);
    if (!winR.length || !winR[0].values.length) {
      console.log('§AD_PARSER getWindow not found id=' + windowId);
      return null;
    }

    var wc = winR[0].columns, wraw = {};
    for (var wi = 0; wi < wc.length; wi++) wraw[wc[wi]] = winR[0].values[0][wi];
    wraw = _applyTip('AD_Window', 'AD_Window_ID', [wraw])[0] || wraw;   // overlay a signed AD_Window edit
    var win = {
      id: wraw.AD_Window_ID, name: wraw.Name, description: wraw.Description,
      help: wraw.Help, windowType: wraw.WindowType,
      tabs: getTabs(db, windowId)
    };

    console.log('§AD_PARSER getWindow id=' + windowId + ' name=' + win.name +
                ' tabs=' + win.tabs.length);
    return win;
  }

  // ── Tabs ───────────────────────────────────────────────────────────

  /**
   * Get all tabs for a window.
   * @param {Object} db        sql.js database
   * @param {number} windowId  AD_Window_ID
   * @returns {Array} sorted by SeqNo, each with fields
   */
  function getTabs(db, windowId) {
    console.log('§AD_PARSER getTabs windowId=' + windowId);

    var tabR = db.exec(
      'SELECT t.AD_Tab_ID, t.Name, t.Description, t.Help, t.AD_Table_ID, ' +
      '       t.TabLevel, t.SeqNo, t.IsSingleRow, t.IsReadOnly, ' +
      '       t.WhereClause, t.OrderByClause, tbl.TableName ' +
      'FROM AD_Tab t ' +
      'LEFT JOIN AD_Table tbl ON t.AD_Table_ID = tbl.AD_Table_ID ' +
      'WHERE t.AD_Window_ID = ? AND t.IsActive = \'Y\' ' +
      'ORDER BY t.SeqNo', [windowId]);

    if (!tabR.length) return [];

    var tabs = tabR[0].values.map(function (row) {
      return {
        id: row[0], name: row[1], description: row[2], help: row[3],
        tableId: row[4], tabLevel: row[5], seqNo: row[6],
        isSingleRow: row[7] === 'Y', isReadOnly: row[8] === 'Y',
        whereClause: row[9], orderByClause: row[10],
        tableName: row[11],
        fields: getFields(db, row[0])
      };
    });

    console.log('§AD_PARSER getTabs windowId=' + windowId + ' count=' + tabs.length);
    return tabs;
  }

  // ── Fields ─────────────────────────────────────────────────────────

  // AD_FieldGroup by id (AD_Field_v joins it); a seed without the table has no groups. Read once per database.
  var _groupsOf = null, _groupsDb = null;
  function _fieldGroups(db) {
    if (_groupsDb === db && _groupsOf) return _groupsOf;
    var out = {};
    try { var r = db.exec('SELECT AD_FieldGroup_ID, Name, FieldGroupType, IsCollapsedByDefault FROM AD_FieldGroup');
      (r.length ? r[0].values : []).forEach(function (v) { out[v[0]] = { name: v[1], type: v[2], collapsed: v[3] === 'Y' }; }); } catch (e) { return out; }
    _groupsDb = db; _groupsOf = out; return out;
  }

  /**
   * Get all fields for a tab, joined with AD_Column metadata.
   * @param {Object} db    sql.js database
   * @param {number} tabId AD_Tab_ID
   * @returns {Array} sorted by SeqNo
   */
  function getFields(db, tabId) {
    // §P2/§P1 (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §IMPL P2.1 — W-PARITY-REFLIST / W-PARITY-FIELDSET):
    // the EXTENDED shape also carries the field-level AD_Reference_ID override, AD_Reference_Value_ID (a List
    // column's AD_Ref_List key), ReadOnlyLogic and MandatoryLogic — field over column, the same precedence this
    // function already applies to DefaultValue. A seed without those columns falls back to the legacy shape
    // (logged), so an older dictionary never breaks the renderer.
    var BASE = 'SELECT f.AD_Field_ID, f.Name, f.Description, f.Help, f.EntityType, f.SeqNo, ' +   // §7 P1b: the FIELD's own text, as AD_Field_v (W-FIELD-HELP F4)
      '       f.IsDisplayed, f.DisplayLogic, f.IsMandatory, f.IsReadOnly, f.DefaultValue, ' +
      '       c.AD_Column_ID, c.ColumnName, c.AD_Reference_ID, c.FieldLength, ' +
      '       c.IsMandatory as ColMandatory, c.IsKey, c.IsIdentifier, c.IsUpdateable, ' +
      '       c.DefaultValue as ColDefault ';
    var EXT = ', f.AD_Reference_ID as FieldRef, COALESCE(f.AD_Reference_Value_ID, c.AD_Reference_Value_ID) as RefValue, ' +
      '       COALESCE(NULLIF(f.ReadOnlyLogic, \'\'), c.ReadOnlyLogic) as ROLogic, ' +
      '       COALESCE(NULLIF(f.MandatoryLogic, \'\'), c.MandatoryLogic) as MLogic, ' +
      // §P3 (ERP_IDEMPIERE_UX_PARITY.md §P3-EXTRACT E4 — W-PARITY-VALRULE): the lookup's AD_Val_Rule. The
      // AD_Field_v view is explicit that the FIELD wins over the COLUMN — "COALESCE(f.ad_val_rule_id,
      // c.ad_val_rule_id) AS AD_Val_Rule_ID", with validationcode joined on that same COALESCE
      // (migration/iD10/postgresql/202209141520_IDEMPIERE-5396.sql:7,14). Same precedence this function
      // already applies to DefaultValue / AD_Reference_ID / AD_Reference_Value_ID, not a new convention.
      '       COALESCE(NULLIF(f.AD_Val_Rule_ID, \'\'), c.AD_Val_Rule_ID) as ValRule, COALESCE(NULLIF(f.IsAlwaysUpdateable, \'\'), c.IsAlwaysUpdateable) as AlwaysUpd, COALESCE(NULLIF(f.IsUpdateable, \'\'), c.IsUpdateable) as Upd, c.ColumnSQL as ColSQL, ' +
      // §GRID-COLS (ERP_DEPTH_FILM.md): the grid's own columns (GridView.setupFields :409-470) - IsDisplayedGrid, SeqNoGrid, toolbar-only buttons
      '       f.IsDisplayedGrid as DispGrid, f.SeqNoGrid as SeqGrid, COALESCE(NULLIF(f.IsToolbarButton, \'\'), c.IsToolbarButton) as TbBtn, c.IsActive as ColActive, ' +
      // §LF-SHELL item 3: where the field stands in the form (AD_Field_v; ad_form_layout.js)
      '       f.XPosition as XPos, f.ColumnSpan as ColSpan, f.NumLines as NumLines, f.IsFieldOnly as FieldOnly, f.IsHeading as Heading, f.IsAdvancedField as Advanced, f.AD_FieldGroup_ID as GroupId ';
    var TAIL = 'FROM AD_Field f ' +
      'JOIN AD_Column c ON f.AD_Column_ID = c.AD_Column_ID ' +
      'WHERE f.AD_Tab_ID = ? AND f.IsActive = \'Y\' ' +
      'ORDER BY f.SeqNo';
    var fieldR;
    try { fieldR = db.exec(BASE + EXT + TAIL, [tabId]); }
    catch (eShape) {
      console.log('§AD_PARSER getFields legacy-shape tabId=' + tabId + ' (' + (eShape && eShape.message) + ')');
      fieldR = db.exec(BASE + TAIL, [tabId]);
    }

    if (!fieldR.length) return [];

    // Raw rows keyed by AD_Field column name, so a signed CRUD_UPDATE on AD_Field (IsDisplayed/Name/SeqNo/…)
    // overlays by AD_Field_ID via the tip-source (W-AD-SELFEDIT-LIVE). Column-side metadata (ColumnName,
    // AD_Reference_ID, …) is read once here; an edit never changes it, so it rides through unchanged.
    var cols = fieldR[0].columns;
    var raw = fieldR[0].values.map(function (row) {
      var o = {}; for (var i = 0; i < cols.length; i++) o[cols[i]] = row[i]; return o;
    });
    raw = _applyTip('AD_Field', 'AD_Field_ID', raw);
    var groups = _fieldGroups(db);

    var fields = raw.map(function (o) {
      // a tip-synthesised CRUD_CREATE row has no AD_Column join → can't render; skip (boundary, not invented)
      if (o.AD_Column_ID == null) return null;
      var refId = (o.FieldRef != null && o.FieldRef !== '') ? o.FieldRef : o.AD_Reference_ID;   // §P2.1: AD_Field override wins (GridFieldVO precedence)
      return {
        id: o.AD_Field_ID, name: o.Name, description: o.Description, help: o.Help, entityType: o.EntityType, seqNo: o.SeqNo,
        isDisplayed: o.IsDisplayed === 'Y',
        displayLogic: o.DisplayLogic,
        readOnlyLogic: o.ROLogic || null,                    // §P2.1 — now reaches foldCrudSpec → effectiveFlags
        mandatoryLogic: o.MLogic || null,
        referenceValueId: (o.RefValue != null && o.RefValue !== '') ? o.RefValue : null,   // §P2.1 — the List/Table reference value (AD_Ref_List key)
        valRuleId: (o.ValRule != null && o.ValRule !== '') ? o.ValRule : null,             // §P3 — the lookup's AD_Val_Rule (field over column, AD_Field_v)
        isMandatory: (o.IsMandatory || o.ColMandatory) === 'Y',
        isReadOnly: o.IsReadOnly === 'Y',
        defaultValue: o.DefaultValue || o.ColDefault,
        columnId: o.AD_Column_ID, columnName: o.ColumnName,
        referenceId: refId,
        referenceType: REF_TYPES[refId] || 'string',
        fieldLength: o.FieldLength,
        isKey: o.IsKey === 'Y',
        isIdentifier: o.IsIdentifier === 'Y',
        isAlwaysUpdateable: o.AlwaysUpd === 'Y',
        columnSQL: o.ColSQL != null && String(o.ColSQL).trim() !== '' ? String(o.ColSQL) : null,   // §BIMDOC-ADPASS: the reader computes it (GridTable.createSelectSql "(ColumnSQL) AS ColumnName")
        isVirtual: o.ColSQL != null && String(o.ColSQL).trim() !== '',   // §GT.7 AD_Column.ColumnSQL → never editable (GridField.isEditable:445)             // §GT.7 AD_Column.IsAlwaysUpdateable (GridField.isEditable:462)
        isUpdateable: (o.Upd === undefined ? o.IsUpdateable : o.Upd) !== 'N',                // S2B: AD_Column.IsUpdateable (null/Y → updateable; 'N' → display-only on Edit)
        isDisplayedGrid: o.DispGrid === undefined ? undefined : o.DispGrid === 'Y',   // §GRID-COLS (undefined = legacy-shape bundle)
        seqNoGrid: o.SeqGrid == null || o.SeqGrid === '' ? 0 : Number(o.SeqGrid),     // GridFieldVO: null SeqNoGrid -> 0
        isToolbarOnlyButton: Number(refId) === 28 && o.TbBtn === 'Y',                // GridField.isToolbarOnlyButton :2734-2737
        toolbarButton: o.TbBtn || 'N',
        xPosition: Number(o.XPos) || 0, columnSpan: Number(o.ColSpan) || 0, numLines: Number(o.NumLines) || 1,
        isFieldOnly: o.FieldOnly === 'Y', isHeading: o.Heading === 'Y', isAdvanced: o.Advanced === 'Y',
        fieldGroup: (groups[o.GroupId] || {}).name || null, fieldGroupType: (groups[o.GroupId] || {}).type || null, isCollapsedByDefault: !!(groups[o.GroupId] || {}).collapsed,
        isColumnActive: o.ColActive === undefined ? true : o.ColActive !== 'N'
      };
    }).filter(Boolean);

    // Log only at tab level to avoid noise (fields can be 40+ per tab)
    console.log('§AD_PARSER getFields tabId=' + tabId + ' count=' + fields.length);
    return fields;
  }

  // ── Reference resolution ───────────────────────────────────────────

  /**
   * Resolve a reference to its options (for List type) or table info (for Table type).
   * @param {Object} db          sql.js database
   * @param {number} referenceId AD_Reference_ID
   * @returns {Object} { type: 'list', options: [...] } or { type: 'table', tableName, keyCol, displayCol }
   */
  function resolveReference(db, referenceId) {
    console.log('§AD_PARSER resolveRef id=' + referenceId);

    // §P2.2 (ERP_IDEMPIERE_UX_PARITY.md §IMPL): a List's order is iDempiere's own rule — by Value when
    // AD_Reference.IsOrderByValue='Y', else by Name (MLookupFactory.getLookup_List:301 → :332 "ORDER BY 2" /
    // :334 "ORDER BY 3"). AD_Ref_List carries no SeqNo. A seed without IsOrderByValue → Name (legacy).
    var refR, byValue = false;
    try {
      refR = db.exec('SELECT ValidationType, IsOrderByValue FROM AD_Reference WHERE AD_Reference_ID = ?', [referenceId]);
      if (refR.length && refR[0].values.length) byValue = String(refR[0].values[0][1]) === 'Y';
    } catch (eShape) {
      refR = db.exec('SELECT ValidationType FROM AD_Reference WHERE AD_Reference_ID = ?', [referenceId]);
    }
    if (!refR.length || !refR[0].values.length) {
      return { type: 'unknown', referenceId: referenceId };
    }

    var valType = refR[0].values[0][0];

    if (valType === 'L') {
      // List — get options from AD_Ref_List (active only), ordered per IsOrderByValue
      var listR = db.exec(
        'SELECT Value, Name, Description FROM AD_Ref_List ' +
        'WHERE AD_Reference_ID = ? AND IsActive = \'Y\' ORDER BY ' + (byValue ? 'Value' : 'Name'), [referenceId]);
      var options = [];
      if (listR.length) {
        options = listR[0].values.map(function (row) {
          return { value: row[0], name: row[1], description: row[2] };
        });
      }
      console.log('§AD_PARSER resolveRef id=' + referenceId + ' type=List options=' + options.length + ' orderBy=' + (byValue ? 'Value' : 'Name'));
      return { type: 'list', options: options, orderBy: byValue ? 'Value' : 'Name' };
    }

    console.log('§AD_PARSER resolveRef id=' + referenceId + ' type=' + valType);
    return { type: valType || 'unknown', referenceId: referenceId };
  }

  // ── §P8 (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §P8-SPEC P8.1 — Witness: W-PARITY-REFTABLE) ──
  /**
   * resolveRefTable — an FK's REAL target, for DisplayType 18 (Table) and 30 (Search).
   *
   * A port of MLookupFactory.getLookup_Table(ctx, WindowNo, AD_Reference_Value_ID): the target table, its key
   * column and its display column are DECLARED in AD_Ref_Table, not inferred from the column name. The
   * `<column minus _id>` convention the pickers use is iDempiere's TableDIR rule (DisplayType 19,
   * getLookup_TableDir) and it is simply WRONG for 18/30 — measured on this seed, 34 of the 115 FK
   * field-instances across the five document tabs (18 distinct columns: SalesRep_ID -> ad_user,
   * Bill_BPartner_ID -> c_bpartner, C_DocTypeTarget_ID -> c_doctype, User1_ID/User2_ID -> c_elementvalue and
   * the DropShip, Return and Bill address family) resolve to a table that does not exist under that
   * convention, so their pickers degraded to the raw value and their AD_Val_Rules had never bitten at all.
   *
   * AD_Ref_Table also carries a WhereClause and an OrderByClause which iDempiere appends to the lookup query —
   * a SECOND narrowing, independent of AD_Val_Rule (ref 190 restricts AD_User to IsSalesRep='Y' partners;
   * ref 138 to non-summary active partners; ref 130 excludes AD_Org 0).
   *
   * @param {Object} db               sql.js database
   * @param {number} referenceValueId AD_Reference_Value_ID
   * @returns {Object|null} { tableName, keyCol, displayCol, isValueDisplayed, whereClause, orderByClause }
   *                        or null when this reference has no AD_Ref_Table row (caller keeps the convention)
   */
  function resolveRefTable(db, referenceValueId) {
    if (referenceValueId == null || referenceValueId === '') return null;
    try {
      var r = db.exec(
        'SELECT t.TableName, ck.ColumnName AS KeyCol, cd.ColumnName AS DisplayCol, ' +
        '       rt.isvaluedisplayed, rt.whereclause, rt.orderbyclause ' +
        'FROM ad_ref_table rt ' +
        'JOIN AD_Table t ON t.AD_Table_ID = rt.ad_table_id ' +
        'LEFT JOIN AD_Column ck ON ck.AD_Column_ID = rt.ad_key ' +
        'LEFT JOIN AD_Column cd ON cd.AD_Column_ID = rt.ad_display ' +
        'WHERE rt.ad_reference_id = ?', [referenceValueId]);
      if (!r.length || !r[0].values.length) return null;
      var v = r[0].values[0];
      var out = { tableName: v[0], keyCol: v[1], displayCol: v[2],
                  isValueDisplayed: String(v[3]) === 'Y', whereClause: v[4] || null, orderByClause: v[5] || null };
      console.log('§AD_PARSER resolveRefTable id=' + referenceValueId + ' table=' + out.tableName +
                  ' key=' + out.keyCol + ' where=' + (out.whereClause ? 'yes' : 'none'));
      return out;
    } catch (e) {
      console.log('§AD_PARSER resolveRefTable id=' + referenceValueId + ' UNAVAILABLE (' + (e && e.message) + ')');
      return null;
    }
  }

  // ── Table name lookup ──────────────────────────────────────────────

  /**
   * Get table name from AD_Table_ID.
   */
  function getTableName(db, tableId) {
    var r = db.exec('SELECT TableName FROM AD_Table WHERE AD_Table_ID = ?', [tableId]);
    return (r.length && r[0].values.length) ? r[0].values[0][0] : null;
  }

  /**
   * Get window ID from menu node's AD_Window_ID.
   * For Action='W' menu nodes.
   */
  function getWindowFromMenu(db, menuId) {
    var r = db.exec(
      'SELECT AD_Window_ID FROM AD_Menu WHERE AD_Menu_ID = ? AND Action = \'W\'', [menuId]);
    return (r.length && r[0].values.length) ? r[0].values[0][0] : null;
  }

  // ── DisplayLogic evaluator ─────────────────────────────────────────

  /**
   * Parse and evaluate iDempiere display logic string.
   * Format: @ColumnName@='value' & @Other@!''
   * @param {string} logic   display logic expression
   * @param {Object} record  current record values { ColumnName: value }
   * @returns {boolean} true = display, false = hide
   */
  function evaluateDisplayLogic(logic, record) {
    if (!logic || !logic.trim()) return true;

    // Replace @ColumnName@ with record values
    var expr = logic.replace(/@(\w+)@/g, function (_, col) {
      var val = record[col];
      return val !== undefined && val !== null ? String(val) : '';
    });

    // Split by & (AND) and | (OR)
    // Simple evaluator — handles = and ! operators
    try {
      var andParts = expr.split('&');
      for (var i = 0; i < andParts.length; i++) {
        var orParts = andParts[i].split('|');
        var orResult = false;
        for (var j = 0; j < orParts.length; j++) {
          var part = orParts[j].trim();
          if (_evalCondition(part)) { orResult = true; break; }
        }
        if (!orResult) return false;
      }
      return true;
    } catch (e) {
      console.log('§AD_PARSER displayLogic error: ' + e.message + ' expr=' + logic);
      return true; // default: show
    }
  }

  function _evalCondition(cond) {
    // Handle: left='value', left!='value', left='', left!''
    // Left side may be empty (when @Column@ resolved to '')
    var m = cond.match(/^(.*?)\s*(!=|=|!|<>)\s*'?([^']*)'?\s*$/);
    if (!m) return true;
    var left = m[1].trim().replace(/^'|'$/g, '');
    var op = m[2];
    var right = m[3];
    if (op === '=' || op === '==') return left === right;
    if (op === '!' || op === '!=' || op === '<>') return left !== right;
    return true;
  }

  // ── Public API ─────────────────────────────────────────────────────

  var ADParser = {
    init:                 init,
    setManifest:          setManifest,
    getManifestFields:    getManifestFields,
    getMenuTree:          getMenuTree,
    getWindow:            getWindow,
    getTabs:              getTabs,
    getFields:            getFields,
    setTipSource:         setTipSource,
    resolveReference:     resolveReference,
    resolveRefTable:      resolveRefTable,   // §P8 (W-PARITY-REFTABLE): MLookupFactory.getLookup_Table
    getTableName:         getTableName,
    getWindowFromMenu:    getWindowFromMenu,
    evaluateDisplayLogic: evaluateDisplayLogic,
    REF_TYPES:            REF_TYPES
  };

  if (typeof window !== 'undefined') window.ADParser = ADParser;
  if (typeof module !== 'undefined' && module.exports) module.exports = ADParser;

  console.log('§AD_PARSER_LOADED v1');
})();
