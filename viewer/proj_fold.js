/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// proj_fold.js — BIM → Project Order fold engine (docs/BIMtoProject.md §C, prompts/BIM_TO_PROJECT.md TASK C)
// Folds a priced selection (the apply5DRates rows) into an iDempiere C_Project tree:
//   C_Project (find-or-create by Value=building) → C_ProjectPhase (per 4D phase, seqno+dates) →
//   C_ProjectTask (per resource) → C_ProjectLine (per IFC type, find-or-create M_Product/Category).
// EXTRACT/COMPILE ONLY: phase/seqno/resource from sequence_rules.json, price from the rate pack, qty
//   from QTO. Money via BigDecimal (erp/bigdecimal.js) — never raw Number arithmetic on amounts.
// IDEMPOTENT: every row is find-or-create on a natural key → a second fold adds 0 rows (W-PROJ-PUSH +0).
// Dual export: node (require → witness tests/poc_proj_push.js) + browser (window.ProjFold → the > to ERP button).
(function (global) {
  'use strict';
  var BD = (typeof module !== 'undefined' && module.exports)
    ? require('../erp/bigdecimal.js')
    : (global.BigDecimal);
  var DictSave = global.DictSave || (typeof module !== 'undefined' && module.exports ? require('../common/dict_save.js') : null);   // the page loads common/dict_save.js first
  var HALF_UP = BD.RoundingMode.HALF_UP;
  // §EXACT_LOOKUP_BLINDSPOT P2 — resolved LAZILY (called only inside foldProjectOrder, never at
  // module-load time): viewer.html loads proj_fold.js (:868) BEFORE schedule_author.js (:932), so
  // capturing global.ScheduleAuthor at top-level `var` time would freeze it at undefined forever.
  var SA_NODE = (typeof module !== 'undefined' && module.exports) ? require('./schedule_author.js') : null;
  function _SA() { return SA_NODE || global.ScheduleAuthor; }

  // BIM-folded rows live in a high PK band so they never collide with seed / real iDempiere IDs.
  var BIM_BASE = 990000;

  function _hasTaskDateCols(db) { var r = db.exec('PRAGMA table_info("C_ProjectTask")'), n = {}; (r.length ? r[0].values : []).forEach(function (v) { n[String(v[1]).toLowerCase()] = 1; }); return !!(n.bim_startdate && n.bim_enddate); }
function _scalar(db, sql, params) {
    var r = db.exec(sql, params || []);
    return (r.length && r[0].values.length) ? r[0].values[0][0] : null;
  }
  // per-table monotonic id allocator, seeded above max(existing, BIM_BASE-1)
  function _allocator(db) {
    var next = {};
    return function (table, idCol) {
      if (next[table] == null) {
        var mx = Number(_scalar(db, 'SELECT COALESCE(MAX("' + idCol + '"),0) FROM "' + table + '"') || 0), gone = 0;
        // a row the ERP deleted keeps its id (erp_base, written by erp/bim_orders_overlay.js): its signed tombstone would hide a new row reusing that id. §DEL
        try { gone = Number(_scalar(db, "SELECT COALESCE(MAX(id),0) FROM erp_base WHERE tbl='" + table + "'") || 0); } catch (e) { gone = 0; }
        next[table] = Math.max(mx, gone, BIM_BASE - 1) + 1;
      }
      return next[table]++;
    };
  }
  // ── legacy project-line rules (prompts/CAPEX_DASHBOARD.md §12.1 D2, measured by capex/tools/shed_twin.js against the pilot) ──
  // MProjectLine.beforeSave :206-230 — PlannedAmt = PlannedQty × PlannedPrice (exact, unrounded); PlannedMarginAmt = (PlannedPrice − LimitPrice) × PlannedQty where LimitPrice = the
  //   PlannedPrice unless the project's price list prices the product (getLimitPrice :170-183) ⇒ 0 for a project with no price list. MProjectLine.updateHeader :280-325 — rolls the active lines
  //   up into C_Project (PlannedAmt, PlannedQty, PlannedMarginAmt, CommittedAmt, CommittedQty, InvoicedAmt, InvoicedQty), C_ProjectPhase and C_ProjectTask (PlannedAmt, CommittedAmt).
  //   PO.saveNew leaves omitted columns to the physical DEFAULT (ad_ddl_default, extracted). Decimal arithmetic is exact (BigInt), as Postgres numeric is.
  function _dec(v) { var t = String(v == null || v === '' ? '0' : v).trim(), neg = t[0] === '-'; if (neg) t = t.slice(1); var p = t.split('.'), f = p[1] || ''; return { i: BigInt((neg ? '-' : '') + (p[0] || '0') + f), sc: f.length }; }
  function _decAlign(a, b) { var sc = Math.max(a.sc, b.sc); return [a.i * BigInt(10) ** BigInt(sc - a.sc), b.i * BigInt(10) ** BigInt(sc - b.sc), sc]; }
  function _decAdd(a, b) { var x = _decAlign(a, b); return { i: x[0] + x[1], sc: x[2] }; }
  function _decMul(a, b) { return { i: a.i * b.i, sc: a.sc + b.sc }; }
  function _decStr(d) { var neg = d.i < 0, s = (neg ? -d.i : d.i).toString(); if (d.sc > 0) { while (s.length <= d.sc) s = '0' + s; s = s.slice(0, s.length - d.sc) + '.' + s.slice(s.length - d.sc); } return (neg ? '-' : '') + s; }
  function _ddlFill(db, table, keyCol, id, notes) {      // PO.saveNew: an omitted (NULL) column takes the physical DEFAULT
    var dd; try { dd = db.exec("SELECT columnname, defaultvalue FROM ad_ddl_default WHERE tablename=?", [table.toLowerCase()]); } catch (e) { dd = []; }
    if (!dd.length) { if (notes && notes.indexOf('NO_DDL_DEFAULTS') < 0) notes.push('NO_DDL_DEFAULTS'); return; }
    var have = {}; (db.exec('PRAGMA table_info(' + table + ')')[0] || { values: [] }).values.forEach(function (r) { have[String(r[1]).toLowerCase()] = 1; });
    dd[0].values.forEach(function (r) { var c = String(r[0]).toLowerCase(); if (!have[c]) return; db.run('UPDATE ' + table + ' SET ' + c + '=? WHERE ' + keyCol + '=? AND ' + c + ' IS NULL', [r[1], id]); });
  }
  function _legacyProjectRules(db, projId, notes) {
    var q = function (sql, p) { var r = db.exec(sql, p || []); return r.length ? r[0].values : []; };
    var pl = q('SELECT M_PriceList_Version_ID FROM C_Project WHERE C_Project_ID=?', [projId])[0];
    if (pl && pl[0] != null) notes.push('MARGIN_PRICELIST_UNPORTED project=' + projId + ' (getLimitPrice via IProductPricing not ported; margin left as computed without it)');
    q('SELECT c_projectline_id FROM C_ProjectLine WHERE c_project_id=?', [projId]).forEach(function (r) { _ddlFill(db, 'C_ProjectLine', 'c_projectline_id', r[0], notes); });
    q('SELECT C_ProjectPhase_ID FROM C_ProjectPhase WHERE C_Project_ID=?', [projId]).forEach(function (r) { _ddlFill(db, 'C_ProjectPhase', 'C_ProjectPhase_ID', r[0], notes);
      q('SELECT C_ProjectTask_ID FROM C_ProjectTask WHERE C_ProjectPhase_ID=?', [r[0]]).forEach(function (t) { _ddlFill(db, 'C_ProjectTask', 'C_ProjectTask_ID', t[0], notes); }); });
    _ddlFill(db, 'C_Project', 'C_Project_ID', projId, notes);
    var Z = function () { return { i: BigInt(0), sc: 0 }; }, P = { pa: Z(), pq: Z(), pm: Z(), ca: Z(), cq: Z(), ia: Z(), iq: Z() }, PH = {}, TK = {};
    q('SELECT c_projectline_id, plannedqty, plannedprice, committedamt, committedqty, invoicedamt, invoicedqty, c_projectphase_id, c_projecttask_id, isactive FROM C_ProjectLine WHERE c_project_id=?', [projId]).forEach(function (r) {
      var amt = _decMul(_dec(r[1]), _dec(r[2])), margin = { i: BigInt(0), sc: 0 };
      DictSave.update(db, 'C_ProjectLine', { plannedamt: _decStr(amt), plannedmarginamt: _decStr(margin) }, { c_projectline_id: r[0] });
      if (r[9] !== 'Y') return;
      P.pa = _decAdd(P.pa, amt); P.pq = _decAdd(P.pq, _dec(r[1])); P.pm = _decAdd(P.pm, margin); P.ca = _decAdd(P.ca, _dec(r[3])); P.cq = _decAdd(P.cq, _dec(r[4])); P.ia = _decAdd(P.ia, _dec(r[5])); P.iq = _decAdd(P.iq, _dec(r[6]));
      if (r[7] != null) { var h = PH[r[7]] = PH[r[7]] || { a: Z(), c: Z() }; h.a = _decAdd(h.a, amt); h.c = _decAdd(h.c, _dec(r[3])); }
      if (r[8] != null) { var k = TK[r[8]] = TK[r[8]] || { a: Z(), c: Z() }; k.a = _decAdd(k.a, amt); k.c = _decAdd(k.c, _dec(r[3])); }
    });
    DictSave.update(db, 'C_Project', { PlannedAmt: _decStr(P.pa), PlannedQty: _decStr(P.pq), PlannedMarginAmt: _decStr(P.pm), CommittedAmt: _decStr(P.ca), CommittedQty: _decStr(P.cq), InvoicedAmt: _decStr(P.ia), InvoicedQty: _decStr(P.iq) }, { C_Project_ID: projId });
    q('SELECT C_ProjectPhase_ID FROM C_ProjectPhase WHERE C_Project_ID=?', [projId]).forEach(function (r) { var h = PH[r[0]] || { a: Z(), c: Z() };   // a phase whose lines carry no phase: legacy updates only phases that HAVE lines
      if (PH[r[0]]) DictSave.update(db, 'C_ProjectPhase', { PlannedAmt: _decStr(h.a), CommittedAmt: _decStr(h.c) }, { C_ProjectPhase_ID: r[0] });
      q('SELECT C_ProjectTask_ID FROM C_ProjectTask WHERE C_ProjectPhase_ID=?', [r[0]]).forEach(function (t) { var k = TK[t[0]]; if (k) DictSave.update(db, 'C_ProjectTask', { PlannedAmt: _decStr(k.a), CommittedAmt: _decStr(k.c) }, { C_ProjectTask_ID: t[0] }); });
    });
    return { plannedAmt: _decStr(P.pa), plannedQty: _decStr(P.pq) };
  }
  // legacy stamps Created/Updated in the SERVER'S local time (timestamp without time zone); the old default here was UTC (§12.1 D7)
  function _localNow() { try { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds()); } catch (e) { return '2026-01-01 00:00:00'; } }
  function _uu() {
    try { if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    // a v4 UUID either way: legacy's *_UU columns are Postgres `uuid` — the old 'bim-<hex>' fallback was refused on push ("invalid input syntax for type uuid", prompts/CAPEX_DASHBOARD.md §12.1 D4)
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }
  // §F1 W-FIN-CURRENCY — resolve a currency by ISO_Code first, then CurSymbol. The rate packs carry the
  // display symbol ('RM' in cidb2024_my), NOT the ISO ('MYR'); the seed's C_Currency.CurSymbol bridges
  // them (MYR.CurSymbol='RM'). ISO-exact wins so 'USD' never matches a stray symbol. EXTRACT-only.
  function _resolveCurrency(db, code) {
    if (code == null) return null;
    return _scalar(db, "SELECT C_Currency_ID FROM C_Currency WHERE ISO_Code=? OR CurSymbol=? " +
      "ORDER BY (ISO_Code=?) DESC, C_Currency_ID LIMIT 1", [code, code, code]);
  }
  // §F3 W-FIN-GLMAP — the p_*_acct columns a product category carries; both M_Product_Category_Acct and
  // C_AcctSchema_Default expose this set, so a new BIM category copies the schema defaults verbatim (exactly
  // as iDempiere's MProductCategory.insertAccounting does). EXTRACT-only: every value is a real
  // C_ValidCombination from the seed's chart of accounts — never a fabricated account number.
  var _CAT_ACCT_COLS = ['p_revenue_acct', 'p_expense_acct', 'p_asset_acct', 'p_cogs_acct',
    'p_purchasepricevariance_acct', 'p_invoicepricevariance_acct', 'p_tradediscountrec_acct',
    'p_tradediscountgrant_acct', 'p_inventoryclearing_acct', 'p_costadjustment_acct', 'p_floorstock_acct',
    'p_wip_acct', 'p_methodchangevariance_acct', 'p_usagevariance_acct', 'p_ratevariance_acct',
    'p_mixvariance_acct', 'p_costofproduction_acct', 'p_labor_acct', 'p_burden_acct',
    'p_outsideprocessing_acct', 'p_overhead_acct', 'p_scrap_acct', 'p_averagecostvariance_acct',
    'p_landedcostclearing_acct'];
  // create M_Product_Category_Acct (per acct schema) for a BIM category, copying C_AcctSchema_Default.
  function _seedCategoryAcct(db, catId, CL, OG, U, now) {
    var schemas = db.exec("SELECT C_AcctSchema_ID FROM C_AcctSchema");
    if (!schemas.length) return 0;
    var n = 0, cols = _CAT_ACCT_COLS, qs = cols.map(function () { return '?'; }).join(',');
    schemas[0].values.forEach(function (row) {
      var asId = row[0];
      if (_scalar(db, "SELECT 1 FROM M_Product_Category_Acct WHERE M_Product_Category_ID=? AND C_AcctSchema_ID=?", [catId, asId]) != null) return;
      var def = db.exec("SELECT " + cols.join(',') + " FROM C_AcctSchema_Default WHERE C_AcctSchema_ID=?", [asId]);
      if (!def.length) return;
      db.run("INSERT INTO M_Product_Category_Acct (m_product_category_id,c_acctschema_id,ad_client_id,ad_org_id," +
        "isactive,created,createdby,updated,updatedby," + cols.join(',') + ",m_product_category_acct_uu) " +
        "VALUES (?,?,?,?,'Y',?,?,?,?," + qs + ",?)",
        [catId, asId, CL, OG, now, U, now, U].concat(def[0].values[0]).concat([_uu()]));
      n++;
    });
    return n;
  }
  // §F3 — the postable account pair for this fold against the primary schema: Dr = WIP/Expense (the cost
  // side, from the schema defaults), Cr = AP (the supplier's BP-group liability, else the schema default).
  function _glMap(db, bpartnerId) {
    var as = Number(_scalar(db, "SELECT C_AcctSchema_ID FROM C_AcctSchema ORDER BY C_AcctSchema_ID LIMIT 1") || 101);
    var wip = _scalar(db, "SELECT p_wip_acct FROM C_AcctSchema_Default WHERE C_AcctSchema_ID=?", [as]);
    var exp = _scalar(db, "SELECT p_expense_acct FROM C_AcctSchema_Default WHERE C_AcctSchema_ID=?", [as]);
    var ap = null;
    if (bpartnerId != null) {
      var grp = _scalar(db, "SELECT C_BP_Group_ID FROM C_BPartner WHERE C_BPartner_ID=?", [bpartnerId]);
      if (grp != null) ap = _scalar(db, "SELECT v_liability_acct FROM C_BP_Group_Acct WHERE C_BP_Group_ID=? AND C_AcctSchema_ID=?", [grp, as]);
    }
    if (ap == null) ap = _scalar(db, "SELECT v_liability_acct FROM C_AcctSchema_Default WHERE C_AcctSchema_ID=?", [as]);
    return { acctSchemaId: as, drWip: wip, drExpense: exp, ap: ap };
  }
  // What legacy's Project window puts into a New record by itself, from the login (GridField.getDefault step 5, "#"+column): the signed-in user, the login's warehouse, the default payment term.
  // Generate PO refuses a project without them (bim-compiler prompts/datacentre_cabling.md §B7.4; W-FOLD-ITEMS H). One of the three there = a person's hand: none is touched.
  function _fillHeader(db, projId, CL, OG, U, opts, notes) {
    function one(sql, p) { try { return _scalar(db, sql, p); } catch (e) { return null; } }   // a store without the table
    if (one("SELECT COALESCE(SalesRep_ID, M_Warehouse_ID, C_PaymentTerm_ID) FROM C_Project WHERE C_Project_ID=?", [projId]) != null) return;
    var wh = opts.warehouseId != null ? opts.warehouseId : one("SELECT M_Warehouse_ID FROM AD_OrgInfo WHERE AD_Org_ID=?", [OG]);
    if (wh == null) wh = one("SELECT M_Warehouse_ID FROM M_Warehouse WHERE AD_Org_ID=? AND IsActive='Y' AND COALESCE(IsInTransit,'N')='N' ORDER BY Name", [OG]);   // Login.getWarehouses :382
    var pt = opts.paymentTermId != null ? opts.paymentTermId   // Login.loadDefault :701-734
      : one("SELECT C_PaymentTerm_ID FROM C_PaymentTerm WHERE IsDefault='Y' AND IsActive='Y' AND AD_Client_ID IN (0,?) ORDER BY AD_Client_ID DESC, AD_Org_ID DESC, C_PaymentTerm_ID", [CL]);
    DictSave.update(db, 'c_project', { salesrep_id: opts.salesRepId != null ? opts.salesRepId : U, m_warehouse_id: wh, c_paymentterm_id: pt }, { c_project_id: projId });
    if (wh == null || pt == null) notes.push('NO_HEADER_DEFAULT' + (wh == null ? ' warehouse of organisation ' + OG : '') + (pt == null ? ' default payment term' : '') + ': Generate PO will ask for it');
  }
  // the primary accounting-schema currency + the conversion (multiply) rate from curId to it.
  // rate '1' when already the acct currency; null when a rate is genuinely absent (→ honest gap note).
  function _convRateToAcct(db, curId) {
    var acct = Number(_scalar(db, "SELECT C_Currency_ID FROM C_AcctSchema ORDER BY C_AcctSchema_ID LIMIT 1") || 100);
    if (curId === acct) return { acctCurId: acct, rate: '1' };
    var r = _scalar(db, "SELECT multiplyrate FROM C_Conversion_Rate WHERE c_currency_id=? AND c_currency_id_to=? " +
      "ORDER BY validfrom DESC LIMIT 1", [curId, acct]);
    return { acctCurId: acct, rate: r != null ? String(r) : null };
  }

  // ── the fold ──────────────────────────────────────────────────────────────────────────────────
  // priced: [{disc,cls,storey,count,unit,qty,rate,cost}]  (apply5DRates output, already scoped)
  //   two optional fields (bim-compiler prompts/datacentre_cabling.md B7 part 2; Witness: W-FOLD-ITEMS): `product` {value, name, type, stocked} = the line's own product in place of the class's
  //   (a contractor's step: type 'S'), and `item` = a tag (a cable's name): one line a tag, its description IS the tag, so an order line can be told by it. Without them: a line a class, as before.
  // opts: { seqRules, packCurrencyISO, now, clientId=11, orgId=11, user=100, bpartnerId=null, schedule=null }
  // opts.schedule = the 4D OWNER's programme (prompts/CAPEX_DASHBOARD.md §5.1 R1): { start:'YYYY-MM-DD',
  //   tasks:[{id, phase, storey, sDays, eDays, guids}] (= schedule_author.js materializeZones(...).tasks), phaseSeq:{phase→template sequence} }.
  //   The fold computes NO schedule: phases, their dates, the task grid and each line's phase all come from it; priced rows carry `guids`.
  //   Absent → phases grouped by classify() with NO dates + note NO_4D_SCHEDULE (never a fallback estimate).
  // T6 (CAPEX_DASHBOARD.md ▶ RESUME; bim-compiler docs/BIMtoProject.md §F, owner 2026-11-11 "new documents version tagged, old simply replaced"): the MODEL VERSION TAG is a fingerprint of exactly what the fold
  //   writes from: the priced rows (class, discipline, storey, count, unit, quantity, rate, task, guids) and the programme (task id, phase, storey, day range, start). Same inputs -> same tag -> the fold adds nothing;
  //   a changed model -> a new tag -> the project's old phases/tasks/lines are REPLACED (alpha: no baseline kept). opts.modelVersion overrides it (e.g. a source-file hash once the extraction stores one).
  function _fnv(str, seed) { var h = BigInt(seed), P = BigInt('1099511628211'), M = (BigInt(1) << BigInt(64)) - BigInt(1); for (var i = 0; i < str.length; i++) { h = ((h ^ BigInt(str.charCodeAt(i))) * P) & M; } return h.toString(16).padStart(16, '0'); }
  function _modelTag(priced, SCH) {
    var rows = (priced || []).map(function (r) { return [r.cls, r.disc || '', r.storey || '', r.count || 0, r.unit || '', Math.round((r.qty || 0) * 1000), r.rate, r.taskId == null ? '' : r.taskId, (r.guids || []).slice().sort().join(',')].join('|') + (r.product || _item(r) != null ? '|' + JSON.stringify([productKey(r), _item(r)]) : ''); }).sort();
    var tasks = SCH ? SCH.tasks.map(function (t) { return [t.id, t.phase, t.storey, t.sDays, t.eDays].join('|'); }).sort() : [];
    var canon = JSON.stringify([rows, tasks, SCH ? SCH.start : null]);
    return _fnv(canon, '14695981039346656037').slice(0, 12);
  }
  var VPFX = 'BIM model version ';

  function foldProjectOrder(db, building, priced, opts) {
    opts = opts || {};
    var SR = opts.seqRules || {};
    var SCH = (opts.schedule && opts.schedule.tasks && opts.schedule.tasks.length) ? opts.schedule : null;
    var g2t = {};   // guid → 4D task (the owner's)
    if (SCH) SCH.tasks.forEach(function (t) { (t.guids || []).forEach(function (g) { g2t[g] = t; }); });
    // a row's 4D task: the ONE task all its guids sit in; otherwise null (→ 'Unsequenced', named in notes, never guessed)
    var taskById = {};
    if (SCH) SCH.tasks.forEach(function (t) { taskById[t.id] = t; });
    function rowTask(r) {
      if (r.taskId != null) return taskById[r.taskId] || null;      // a producer that split its rows per 4D task (pricedPerTask) names the task directly
      if (!r.guids || !r.guids.length) return null;
      var t = g2t[r.guids[0]];
      if (!t) return null;
      for (var i = 1; i < r.guids.length; i++) if (g2t[r.guids[i]] !== t) return null;
      return t;
    }
    // day offset → date, the owner's rule (schedule_author.js _addDays: UTC days from the start)
    //   a task without a day has no date, never the schedule's start; a window holds only the days that are there
    function widen(w, t) { if (t.sDays != null && t.sDays < w.s) w.s = t.sDays; if (t.eDays != null && t.eDays > w.e) w.e = t.eDays; }
    function dayDate(d) { return d === Infinity || d === -Infinity ? null : new Date(Date.parse(SCH.start + 'T00:00:00Z') + d * 86400000).toISOString().slice(0, 10) + ' 00:00:00'; }
    var HIER = opts.hierarchy || (typeof window !== 'undefined' ? window.IFC_SCHEMA_HIERARCHY : null) || {};
    // §EXACT_LOOKUP_BLINDSPOT P2 — was a raw SR[cls] dict lookup, missing tier 2 (schema-hierarchy
    // inheritance) and tier 3's §CLASS_UNMATCHED visibility. classify() always returns a rule object
    // (tier 1/2/3), never undefined, so callers below no longer need `|| {}`.
    // Tier 3 (genuinely unclassified — no own-name match, no classified ancestor) is remapped back
    // to phase='Unsequenced' here, NOT classify()'s own 'Architecture' default: time_machine.js:4376
    // and poc_dashboard_variance.js:31 both filter `WHERE Name<>'Unsequenced'` on this exact table to
    // keep un-grounded costs out of the phase dashboard total — collapsing tier 3 into 'Architecture'
    // would silently fold those costs into a real phase's committed amount. Tier 1/2 (the actual P2
    // fix) pass through unchanged; only the pre-existing "truly unclassified" bucket is preserved.
    function classifyCls(c) {
      var warned = null, orig = console.warn;
      console.warn = function (m) { warned = m; orig(m); };
      var rule = _SA().classify(c, HIER, SR);
      console.warn = orig;
      if (warned && warned.indexOf('§CLASS_UNMATCHED_INHERITED') !== 0 && warned.indexOf('§CLASS_UNMATCHED') === 0) {
        return { phase: 'Unsequenced', sequence: rule.sequence, resource: rule.resource };
      }
      return rule;
    }
    var CL = opts.clientId != null ? opts.clientId : 11;
    var OG = opts.orgId != null ? opts.orgId : 11;
    var U = opts.user != null ? opts.user : 100;
    var now = opts.now || _localNow();
    var id = _allocator(db);
    var created = { projects: 0, phases: 0, tasks: 0, lines: 0, products: 0, categories: 0, order: 0 };
    var notes = [];
    // tags on some rows of a product only: its untagged line could not be told from a tagged one
    var tagged = {}; priced.forEach(function (r) { if (_item(r) != null) tagged[productKey(r)] = 1; });
    priced.forEach(function (r) { if (_item(r) == null && tagged[productKey(r)]) throw new Error('product ' + productKey(r) + ' has a tag on some rows and none on others'); });
    if (!SCH) notes.push('NO_4D_SCHEDULE phases carry no dates — the programme is the 4D owner\'s (pass opts.schedule)');

    // currency (§F1): resolve the pack currency by ISO_Code OR CurSymbol; carry it onto C_Project/C_Order.
    // Fall back to seed default only if TRULY unresolvable (EXTRACT-only — never invent a currency).
    var curCode = opts.packCurrencyISO || 'USD';
    var curId = _resolveCurrency(db, curCode);
    if (curId == null) { curId = 100; notes.push('CUR_FALLBACK pack=' + curCode + '→USD(100) (seed lacks ' + curCode + ')'); }
    // conversion rate to the accounting currency (so the amounts can post). Honest gap if absent.
    var conv = _convRateToAcct(db, curId);
    if (conv.rate == null) notes.push('NO_CONV_RATE cur=' + curCode + '(' + curId + ')→acct(' + conv.acctCurId + ') — the amounts cannot be expressed in the accounting currency until a C_Conversion_Rate exists (Conversion Rate window)');

    // ── C_Project (find-or-create by Value) ──
    var projId = _scalar(db, "SELECT C_Project_ID FROM C_Project WHERE Value=?", [building]);
    var tag = opts.modelVersion != null ? String(opts.modelVersion) : _modelTag(priced, SCH), version = { tag: tag, state: 'new', previous: null, replaced: null };
    if (projId == null) {
      projId = id('C_Project', 'C_Project_ID');
      db.run("INSERT INTO C_Project (C_Project_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy," +
        "Value,Name,Description,IsSummary,C_Currency_ID,PlannedAmt,PlannedQty,IsCommitment,ProjInvoiceRule,ProjectLineLevel,Processed,Processing,C_Project_UU) " +
        "VALUES (?,?,?,'Y',?,?,?,?,?,?,?,'N',?,0,0,'N','-','P','N','N',?)",
        [projId, CL, OG, now, U, now, U, building, 'BIM: ' + building, VPFX + tag, curId, _uu()]);
      created.projects = 1;
    } else {
      var cur = _scalar(db, "SELECT Description FROM C_Project WHERE C_Project_ID=?", [projId]);
      if (cur != null && String(cur).indexOf(VPFX) === 0) {
        version.previous = String(cur).slice(VPFX.length);
        if (version.previous === tag) version.state = 'same';
        else {
          var actuals = 0; try { actuals = Number(_scalar(db, "SELECT COUNT(*) FROM C_ProjectIssue WHERE C_Project_ID=?", [projId]) || 0); } catch (e) { actuals = 0; }
          // a line Generate PO ordered (ProjectGenPO.java:206 setC_OrderPO_ID) would come back without its order, and be ordered a second time
          var ordered = Number(_scalar(db, "SELECT COUNT(*) FROM C_ProjectLine WHERE C_Project_ID=? AND COALESCE(C_OrderPO_ID,0)>0", [projId]) || 0);
          if (actuals > 0 || ordered > 0) { version.state = 'refused'; version.refused = { issued: actuals, ordered: ordered };
            if (actuals > 0) notes.push('VERSION_REPLACE_REFUSED project=' + building + ' has ' + actuals + ' Project Issue(s) (actuals): the old rows stay, nothing is replaced');
            if (ordered > 0) notes.push('VERSION_REPLACE_REFUSED project=' + building + ' has ' + ordered + ' line(s) already ordered (C_OrderPO_ID): the old rows stay, nothing is replaced'); }
          else {
            // burn one id per table first, so a re-created row never reuses the id of one just deleted (a signed tombstone would hide it)
            id('C_ProjectPhase', 'C_ProjectPhase_ID'); id('C_ProjectTask', 'C_ProjectTask_ID'); id('C_ProjectLine', 'c_projectline_id');
            var cnt = function (sql) { return Number(_scalar(db, sql, [projId]) || 0); };
            var rep = { lines: cnt("SELECT COUNT(*) FROM C_ProjectLine WHERE C_Project_ID=?"), tasks: cnt("SELECT COUNT(*) FROM C_ProjectTask WHERE C_ProjectPhase_ID IN (SELECT C_ProjectPhase_ID FROM C_ProjectPhase WHERE C_Project_ID=?)"), phases: cnt("SELECT COUNT(*) FROM C_ProjectPhase WHERE C_Project_ID=?"), order: 0 };
            DictSave.remove(db, 'C_ProjectLine', { C_Project_ID: projId });
            db.run("DELETE FROM C_ProjectTask WHERE C_ProjectPhase_ID IN (SELECT C_ProjectPhase_ID FROM C_ProjectPhase WHERE C_Project_ID=?)", [projId]);
            DictSave.remove(db, 'C_ProjectPhase', { C_Project_ID: projId });
            var po = _scalar(db, "SELECT C_Order_ID FROM C_Order WHERE Description=? AND DocStatus='DR'", ['BIM PO: ' + building]);
            if (po != null) { DictSave.remove(db, 'C_OrderLine', { C_Order_ID: po }); DictSave.remove(db, 'C_Order', { C_Order_ID: po }); rep.order = 1; }
            else if (_scalar(db, "SELECT C_Order_ID FROM C_Order WHERE Description=?", ['BIM PO: ' + building]) != null) notes.push('VERSION_PO_KEPT the purchase order is no longer a draft: it is not replaced');
            db.run("UPDATE C_Project SET Description=?,PlannedAmt=0,PlannedQty=0 WHERE C_Project_ID=?", [VPFX + tag, projId]);
            version.state = 'replaced'; version.replaced = rep;
          }
        }
      } else if (cur == null || String(cur) === '') { DictSave.update(db, 'C_Project', { Description: VPFX + tag }, { C_Project_ID: projId }); version.state = 'adopted'; }
      else { version.state = 'untagged'; notes.push('VERSION_UNTAGGED project=' + building + ' has its own description: no tag stored, no replacement (find-or-create as before)'); }
    }
    if (version.state === 'refused') {   // actuals or ordered lines exist: the old order stands whole; folding the new model beside it would mix two models
      return { projectId: projId, version: version, created: created, plannedAmt: String(_scalar(db, "SELECT PlannedAmt FROM C_Project WHERE C_Project_ID=?", [projId]) || '0'), plannedQty: Number(_scalar(db, "SELECT PlannedQty FROM C_Project WHERE C_Project_ID=?", [projId]) || 0),
        orderId: null, seqLog: [], notes: notes, currencyId: curId, acctCurrencyId: conv.acctCurId, convRateToAcct: conv.rate, glMap: _glMap(db, opts.bpartnerId) };
    }
    _fillHeader(db, projId, CL, OG, U, opts, notes);
    notes.push('§PROJ_VERSION project=' + building + ' tag=' + tag + ' state=' + version.state + (version.previous ? ' previous=' + version.previous : '') + (version.replaced ? ' replaced=' + JSON.stringify(version.replaced) : ''));

    // canonical phase→seqno from the FULL sequence_rules (min sequence over ALL classes of a phase) —
    // stable across buildings, NOT dependent on which classes a given selection happens to contain.
    var phaseSeq = {};
    Object.keys(SR).forEach(function (c) {
      var p = SR[c].phase, s = SR[c].sequence;
      if (p == null || s == null) return;
      if (phaseSeq[p] == null || s < phaseSeq[p]) phaseSeq[p] = s;
    });

    // group priced rows by phase. WITH a programme: the 4D phase of the row's task (and the task is the line's WBS slot);
    // WITHOUT: classify() as before (sequence_rules), and no dates. seqno = template sequence (schedule) / canonical phase sequence.
    var phases = {};   // phaseName → { seqno, resources:{res:[rows]}, tasks:{taskId:{t,rows}}, rows:[] }
    var unplaced = 0, taskOfRow = new Map();   // row → its 4D task (kept off the caller's row objects)
    priced.forEach(function (r) {
      var sr = classifyCls(r.cls), ph, t = null;
      if (SCH) { t = rowTask(r); ph = t ? t.phase : 'Unsequenced'; if (!t) unplaced += (r.count || 0); }
      else ph = sr.phase || 'Unsequenced';
      var res = sr.resource || 'GENERAL';
      var seq = SCH ? (SCH.phaseSeq && SCH.phaseSeq[ph] != null ? SCH.phaseSeq[ph] : 99)
                    : (phaseSeq[ph] != null ? phaseSeq[ph] : (sr.sequence != null ? sr.sequence : 99));
      var p = phases[ph] || (phases[ph] = { seqno: seq, resources: {}, tasks: {}, rows: [] });
      if (SCH) { if (t) (p.tasks[t.id] || (p.tasks[t.id] = { t: t, rows: [] })).rows.push(r); }
      else (p.resources[res] || (p.resources[res] = [])).push(r);
      taskOfRow.set(r, t);
      p.rows.push(r);
    });
    if (unplaced) notes.push('ROW_NOT_IN_ONE_4D_TASK elements=' + unplaced + ' → phase Unsequenced (rows without guids, or guids outside / across 4D tasks)');
    var phaseNames = Object.keys(phases).sort(function (a, b) { return phases[a].seqno - phases[b].seqno; });
    // a phase's window = min start / max end over ALL the owner's tasks of that phase (not only the ones this selection touches)
    var phWin = {};
    if (SCH) SCH.tasks.forEach(function (t) {
      widen(phWin[t.phase] || (phWin[t.phase] = { s: Infinity, e: -Infinity }), t);
    });

    var projAmt = BD.ZERO, projQty = 0;
    var seqLog = [], tagNoRate = 0;

    phaseNames.forEach(function (ph) {
      var P = phases[ph];
      // dates: the owner's programme, or none (the fold computes no duration)
      var w = SCH ? phWin[ph] : null;
      var sDate = w ? dayDate(w.s) : null, eDate = w ? dayDate(w.e) : null;

      // find-or-create C_ProjectPhase (Project + Name)
      var phId = _scalar(db, "SELECT C_ProjectPhase_ID FROM C_ProjectPhase WHERE C_Project_ID=? AND Name=?", [projId, ph]);
      if (phId == null) {
        phId = id('C_ProjectPhase', 'C_ProjectPhase_ID');
        db.run("INSERT INTO C_ProjectPhase (C_ProjectPhase_ID,C_Project_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy," +
          "Name,SeqNo,StartDate,EndDate,IsComplete,PlannedAmt,Qty,C_ProjectPhase_UU) VALUES (?,?,?,?,'Y',?,?,?,?,?,?,?,?,'N',0,0,?)",
          [phId, projId, CL, OG, now, U, now, U, ph, P.seqno, sDate, eDate, _uu()]);
        created.phases++;
      } else {
        if (w && !sDate && !eDate) {   // the programme has no day for this phase: the dates a person gave it stay
          sDate = _scalar(db, "SELECT StartDate FROM C_ProjectPhase WHERE C_ProjectPhase_ID=?", [phId]); eDate = _scalar(db, "SELECT EndDate FROM C_ProjectPhase WHERE C_ProjectPhase_ID=?", [phId]);
        }
        DictSave.update(db, 'C_ProjectPhase', { SeqNo: P.seqno, StartDate: sDate, EndDate: eDate }, { C_ProjectPhase_ID: phId });
      }
      seqLog.push({ phase: ph, seqno: P.seqno, start: sDate ? sDate.slice(0, 10) : null, end: eDate ? eDate.slice(0, 10) : null });

      // tasks: WITH a programme one per 4D task (= one Gantt bar, named as the owner names it in tasks.name); WITHOUT, per resource as before
      var taskByRes = {}, taskBy4D = {}, taskWin = {};
      function _task(name) {
        var tId = _scalar(db, "SELECT C_ProjectTask_ID FROM C_ProjectTask WHERE C_ProjectPhase_ID=? AND Name=?", [phId, name]);
        if (tId == null) {
          tId = id('C_ProjectTask', 'C_ProjectTask_ID');
          db.run("INSERT INTO C_ProjectTask (C_ProjectTask_ID,C_ProjectPhase_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy," +
            "Name,SeqNo,PlannedAmt,Qty,C_ProjectTask_UU) VALUES (?,?,?,?,'Y',?,?,?,?,?,?,0,0,?)",
            [tId, phId, CL, OG, now, U, now, U, name, P.seqno, _uu()]);
          created.tasks++;
        }
        return tId;
      }
      var startOf = function (k) { var d = P.tasks[k].t.sDays; return d == null ? Infinity : d; };   // undated tasks after the dated ones
      if (SCH) Object.keys(P.tasks).sort(function (a, b) { return startOf(a) - startOf(b) || (a < b ? -1 : 1); })
        .forEach(function (k) { var t = P.tasks[k].t; taskBy4D[k] = _task(t.phase + ' \u2014 ' + t.storey);
          // §5.58: the task row carries min start / max end of the 4D task(s) folded into it (same dayDate as the phase window); columns absent = noted once, never guessed
          widen(taskWin[taskBy4D[k]] || (taskWin[taskBy4D[k]] = { s: Infinity, e: -Infinity }), t); });
      if (SCH) { if (_hasTaskDateCols(db)) Object.keys(taskWin).forEach(function (tid) { var s = dayDate(taskWin[tid].s), e = dayDate(taskWin[tid].e); if (s || e) db.run("UPDATE C_ProjectTask SET BIM_StartDate=?, BIM_EndDate=? WHERE C_ProjectTask_ID=?", [s, e, tid]); });
        else if (notes.indexOf('NO_TASK_DATE_COLUMNS') < 0) notes.push('NO_TASK_DATE_COLUMNS C_ProjectTask has no BIM_StartDate/BIM_EndDate (BIM Document plugin not started): task rows carry no dates'); }
      else Object.keys(P.resources).forEach(function (res) { taskByRes[res] = _task(res); });

      // lines per IFC class (the BoQ line); roll the cls's per-group rounded costs (BigDecimal)
      var phAmt = BD.ZERO;
      var byCls = {};
      // §PROXY_BY_DISC: the generic IfcBuildingElementProxy says nothing about WHAT it is (every civil element is one) —
      // its identity is the DISCIPLINE, so a proxy with a discipline gets one line per discipline. Other classes unchanged.
      var _lineKey = lineKey;   // ONE line key, shared with lineAmounts (viewer.cost) — bim-compiler prompts/CLI_ERP_IVR.md §29.6 CENTS K1
      // with a programme a line is (product, 4D task): every line sits in exactly one Gantt bar
      P.rows.forEach(function (r) { var k = _lineKey(r) + (SCH ? '#' + (taskOfRow.get(r) ? taskOfRow.get(r).id : '') : ''); (byCls[k] || (byCls[k] = [])).push(r); });
      var lineNo = 10;
      Object.keys(byCls).forEach(function (key) {
        var rows = byCls[key];
        var t4 = SCH ? taskOfRow.get(rows[0]) : null;
        key = productKey(rows[0]);   // from here on the product's Value; the tag goes into the lookup and the description
        var cls = rows[0].cls, own = rows[0].product || null, item = _item(rows[0]), byDisc = !own && key !== cls;
        var pName = own ? own.name || key : byDisc ? rows[0].disc.charAt(0) + rows[0].disc.slice(1).toLowerCase() : cls;
        var unpriced = rows.some(function (r) { return r.unpriced; });
        var unit = rows[0].unit, rate = rows[0].rate, disc = rows[0].disc, res = classifyCls(cls).resource || 'GENERAL';
        var qty = 0, amt = BD.ZERO, cnt = 0;
        rows.forEach(function (r) {
          qty += r.qty; cnt += r.count;
          // money via BigDecimal: round(rate × qty) per group, HALF_UP to 0dp (== apply5DRates basis)
          amt = amt.add(BD.of(String(rate)).multiply(BD.of(String(r.qty))).setScale(0, HALF_UP));
        });
        phAmt = phAmt.add(amt);

        // find-or-create M_Product_Category (by discipline) + M_Product (by Value = the class, or the row's own product)
        var catId = _scalar(db, "SELECT M_Product_Category_ID FROM M_Product_Category WHERE Value=?", ['BIM-' + disc]);
        if (catId == null) {
          catId = id('M_Product_Category', 'M_Product_Category_ID');
          db.run("INSERT INTO M_Product_Category (M_Product_Category_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy," +
            "Value,Name,IsDefault,M_Product_Category_UU) VALUES (?,?,?,'Y',?,?,?,?,?,?,'N',?)",
            [catId, CL, OG, now, U, now, U, 'BIM-' + disc, 'BIM ' + disc, _uu()]);
          created.categories++;
          _seedCategoryAcct(db, catId, CL, OG, U, now); // §F3 — GL accounts from schema defaults
        }
        var uomId = _scalar(db, "SELECT C_UOM_ID FROM C_UOM WHERE X12DE355=?", [unit]) || 100; // seed lacks M/M2/M3 → EA
        if (uomId === 100 && unit !== 'EA') notes.push('UOM_FALLBACK ' + key + ' ' + unit + '→EA (seed lacks ' + unit + ')');
        var prodId = _scalar(db, "SELECT M_Product_ID FROM M_Product WHERE Value=?", [key]);
        if (prodId == null) {
          prodId = id('M_Product', 'M_Product_ID');
          // C_TaxCategory_ID is MANDATORY on legacy M_Product (NOT NULL); the window defaults it from #C_TaxCategory_ID = the IsDefault='Y' tax category, most specific first
          //   (Login.loadDefault :701-734 + GridField system preference). Without it legacy refuses the product on push (prompts/CAPEX_DASHBOARD.md §12.1 D5).
          var taxCat = null; try { taxCat = _scalar(db, "SELECT C_TaxCategory_ID FROM C_TaxCategory WHERE IsDefault='Y' AND IsActive='Y' AND AD_Client_ID IN (0,?) ORDER BY AD_Client_ID DESC, AD_Org_ID DESC", [CL]); } catch (e) { taxCat = null; }
          if (taxCat == null) notes.push('NO_DEFAULT_TAXCATEGORY ' + key + ' — legacy will refuse this product (C_TaxCategory_ID mandatory)');
          var pType = own && own.type || 'I', stocked = pType === 'I' && !(own && (own.stocked === false || own.stocked === 'N')) ? 'Y' : 'N';   // MProduct.java:706-708: only an Item is stocked
          db.run("INSERT INTO M_Product (M_Product_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy," +
            "Value,Name,Description,M_Product_Category_ID,C_UOM_ID,ProductType,IsSummary,IsStocked,IsSold,IsPurchased,M_Product_UU,C_TaxCategory_ID) " +
            "VALUES (?,?,?,'Y',?,?,?,?,?,?,?,?,?,?,'N',?,'Y','Y',?,?)",
            [prodId, CL, OG, now, U, now, U, key, own ? pName : pName + ' (BIM)', 'BIM type · billed per ' + unit, catId, uomId, pType, stocked, _uu(), taxCat]);
          created.products++;
        }

        // find-or-create C_ProjectLine: (Project + Product) — with a programme (Project + Product + Phase + 4D task); a tagged line also by its tag
        var lnTask = SCH ? (t4 ? taskBy4D[t4.id] : null) : taskByRes[res];
        var lnId = SCH
          ? _scalar(db, "SELECT c_projectline_id FROM C_ProjectLine WHERE c_project_id=? AND m_product_id=? AND c_projectphase_id=? AND COALESCE(c_projecttask_id,-1)=? AND (? IS NULL OR description=?)", [projId, prodId, phId, lnTask == null ? -1 : lnTask, item, item])
          : _scalar(db, "SELECT c_projectline_id FROM C_ProjectLine WHERE c_project_id=? AND m_product_id=? AND (? IS NULL OR description=?)", [projId, prodId, item, item]);
        var amtStr = amt.toString(), qtyStr = String(lineQty(qty)), rateStr = String(rate);
        if (lnId == null) {
          lnId = id('C_ProjectLine', 'c_projectline_id');
          db.run("INSERT INTO C_ProjectLine (c_projectline_id,c_project_id,ad_client_id,ad_org_id,isactive,created,createdby,updated,updatedby," +
            "line,description,plannedqty,plannedprice,plannedamt,m_product_id,m_product_category_id,c_projectphase_id,c_projecttask_id," +
            "isprinted,processed,dopricing,c_projectline_uu) VALUES (?,?,?,?,'Y',?,?,?,?,?,?,?,?,?,?,?,?,?,'Y','N','Y',?)",
            [lnId, projId, CL, OG, now, U, now, U, lineNo,
             item != null ? item : byDisc ? cnt + ' ea · discipline ' + disc + (unpriced ? ' · rate not set' : '') : (own ? pName : cls) + ' · ' + cnt + ' ea · per ' + unit + (unpriced ? ' · rate not set' : ''),
             qtyStr, rateStr, amtStr, prodId, catId, phId, lnTask, _uu()]);
          created.lines++; if (item != null && unpriced) tagNoRate++;
        } else {
          DictSave.update(db, 'C_ProjectLine', { plannedqty: qtyStr, plannedprice: rateStr, plannedamt: amtStr, c_projectphase_id: phId, c_projecttask_id: lnTask }, { c_projectline_id: lnId });
        }
        lineNo += 10;
        projQty += cnt;
      });

      // roll up phase amount
      DictSave.update(db, 'C_ProjectPhase', { PlannedAmt: phAmt.toString() }, { C_ProjectPhase_ID: phId });
      projAmt = projAmt.add(phAmt);
    });
    if (tagNoRate) notes.push('RATE_NOT_SET lines=' + tagNoRate + ' (their description is the tag, so it is said here)');

    // §S13.2 (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md): the header's line level must say where the lines are. Legacy shows the Project Line tab only
    // on level P (and never a line with a phase or task), Phase only on A|T, Task / Task Line only on T (AD_Tab.DisplayLogic): a fold left on the default P
    // hides its own lines from every tab. Raised from the default only, and never while the project holds a project-level line of its own.
    var lv = _scalar(db, "SELECT ProjectLineLevel FROM C_Project WHERE C_Project_ID=?", [projId]);
    var at = function (w) { return Number(_scalar(db, "SELECT COUNT(*) FROM C_ProjectLine WHERE c_project_id=? AND " + w, [projId]) || 0); };
    var nTask = at("COALESCE(c_projecttask_id,0)>0"), nPhase = at("COALESCE(c_projectphase_id,0)>0"), nOwn = at("COALESCE(c_projecttask_id,0)=0 AND COALESCE(c_projectphase_id,0)=0");
    var level = (nTask || nPhase) && !nOwn && (lv == null || lv === 'P') ? (nTask ? 'T' : 'A') : lv;
    if (level !== lv) DictSave.update(db, 'c_project', { projectlinelevel: level }, { c_project_id: projId });
    notes.push('§PROJ_LINE_LEVEL project=' + building + ' level=' + level + ' was=' + lv + ' taskLines=' + nTask + ' phaseLines=' + nPhase + ' projectLines=' + nOwn);

    // roll up project — legacy's own rule set (line amount, margin, defaults, updateHeader) replaces the fold's rounded per-phase sums (§12.1 D2)
    var LR = _legacyProjectRules(db, projId, notes);
    if (projAmt.toString() !== LR.plannedAmt) notes.push('LEGACY_LINE_RULE plannedAmt fold=' + projAmt.toString() + ' legacy=' + LR.plannedAmt + ' (PlannedQty x PlannedPrice, unrounded); plannedQty elements=' + projQty + ' legacy=' + LR.plannedQty);
    projAmt = { toString: function () { return LR.plannedAmt; } }; projQty = LR.plannedQty;

    // PO gate (§C step 5): only with a supplier — else plan-only (non-invent)
    var orderId = null;
    if (opts.bpartnerId) {
      orderId = _scalar(db, "SELECT C_Order_ID FROM C_Order WHERE Description=?", ['BIM PO: ' + building]);
      if (orderId == null) {
        orderId = id('C_Order', 'C_Order_ID');
        db.run("INSERT INTO C_Order (C_Order_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy," +
          "C_BPartner_ID,Description,IsSOTrx,DocStatus,GrandTotal,C_Currency_ID,DateOrdered,C_Order_UU) " +
          "VALUES (?,?,?,'Y',?,?,?,?,?,?,'N','DR',?,?,?,?)",
          [orderId, CL, OG, now, U, now, U, opts.bpartnerId, 'BIM PO: ' + building, projAmt.toString(), curId, now, _uu()]);
        created.order = 1;
      }
    } else { notes.push('PLAN_ONLY no supplier → no C_Order PO'); }

    return {
      projectId: projId, version: version, created: created, plannedAmt: projAmt.toString(), plannedQty: projQty,
      orderId: orderId, seqLog: seqLog, notes: notes, currencyId: curId,
      acctCurrencyId: conv.acctCurId, convRateToAcct: conv.rate, glMap: _glMap(db, opts.bpartnerId)
    };
  }

  // foldAuthoredPhases(db, building, phases, opts) — sync the AUTHORED 4D schedule (the wizard's phases,
  // straight from the IFC `tasks` table) into the ERP C_ProjectPhase rows the What-if panel reads. Unlike
  // foldProjectOrder (which RE-DERIVES phases from element IFC-class via sequence_rules + needs priced rows),
  // this writes the user's OWN phase set 1:1 — name/seqno/dates/plannedAmt — so What-if matches the wizard.
  // find-or-create C_Project by Value; find-or-create C_ProjectPhase by (Project, Name) → UPDATE seqno/dates/
  // plannedAmt; INSERT if absent. IDEMPOTENT (a 2nd identical sync = +0 phases). Writes ONLY C_ProjectPhase
  // (all What-if needs); the C_ProjectTask/Line tree is foldProjectOrder's job. Blue branch rows are untouched.
  //   phases: [{ name, seqno, start, end, plannedAmt }]  (start/end 'YYYY-MM-DD' or full ts; plannedAmt num|str)
  function foldAuthoredPhases(db, building, phases, opts) {
    opts = opts || {};
    var CL = opts.clientId != null ? opts.clientId : 11;
    var OG = opts.orgId != null ? opts.orgId : 11;
    var U = opts.user != null ? opts.user : 100;
    var now = opts.now || _localNow();
    var id = _allocator(db);
    var created = { projects: 0, phases: 0, updated: 0 };
    function _ts(d) { if (!d) return null; d = String(d); return d.length <= 10 ? d + ' 00:00:00' : d.slice(0, 19); }

    var projId = _scalar(db, "SELECT C_Project_ID FROM C_Project WHERE Value=?", [building]);
    if (projId == null) {
      projId = id('C_Project', 'C_Project_ID');
      var curId = opts.currencyId != null ? opts.currencyId : 100;
      db.run("INSERT INTO C_Project (C_Project_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy," +
        "Value,Name,IsSummary,C_Currency_ID,PlannedAmt,PlannedQty,IsCommitment,ProjInvoiceRule,ProjectLineLevel,Processed,Processing,C_Project_UU) " +
        "VALUES (?,?,?,'Y',?,?,?,?,?,?,'N',?,0,0,'N','-','P','N','N',?)",
        [projId, CL, OG, now, U, now, U, building, 'BIM: ' + building, curId, _uu()]);
      created.projects = 1;
      _fillHeader(db, projId, CL, OG, U, opts, []);
    }

    (phases || []).forEach(function (p, i) {
      var nm = String(p.name || ('Phase ' + (i + 1)));
      var seq = (p.seqno != null) ? p.seqno : (i + 1);
      var s = _ts(p.start), e = _ts(p.end);
      var amt = (p.plannedAmt != null) ? String(p.plannedAmt) : '0';
      var phId = _scalar(db, "SELECT C_ProjectPhase_ID FROM C_ProjectPhase WHERE C_Project_ID=? AND Name=?", [projId, nm]);
      if (phId == null) {
        phId = id('C_ProjectPhase', 'C_ProjectPhase_ID');
        db.run("INSERT INTO C_ProjectPhase (C_ProjectPhase_ID,C_Project_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy," +
          "Name,SeqNo,StartDate,EndDate,IsComplete,PlannedAmt,Qty,C_ProjectPhase_UU) VALUES (?,?,?,?,'Y',?,?,?,?,?,?,?,?,'N',?,0,?)",
          [phId, projId, CL, OG, now, U, now, U, nm, seq, s, e, amt, _uu()]);
        created.phases++;
      } else {
        DictSave.update(db, 'C_ProjectPhase', { SeqNo: seq, StartDate: s, EndDate: e, PlannedAmt: amt }, { C_ProjectPhase_ID: phId });
        created.updated++;
      }
    });
    console.log('§PROJ_FOLD_AUTHORED project="' + building + '" phases=+' + created.phases + ' updated=' + created.updated + ' projId=' + projId);
    return { projectId: projId, created: created };
  }

  // phase -> sequence: the template's own, else the rank of the phase's earliest start (100+i), the same rule for the building db's schedule and for a persisted 4D run
  function _phaseSeqOf(tasks, template) {
    var phaseSeq = {}, fromStart = false;
    ((template && template.phases) || []).forEach(function (p) { phaseSeq[p.name] = p.sequence; });
    var missing = tasks.some(function (t) { return phaseSeq[t.phase] == null; });
    if (missing) {
      fromStart = true;
      var first = {}; tasks.forEach(function (t) { if (first[t.phase] == null || t.sDays < first[t.phase]) first[t.phase] = t.sDays; });
      Object.keys(first).sort(function (a, b) { return first[a] - first[b] || (a < b ? -1 : 1); }).forEach(function (ph, i) { if (phaseSeq[ph] == null) phaseSeq[ph] = 100 + i; });
    }
    return { phaseSeq: phaseSeq, fromStart: fromStart };
  }
  // scheduleFromRun(run, template, start) - the PERSISTED 4D run (scripts/cache_4d_run.js: run.tasks = [{id, phase, storey, sDays, eDays, guids}], days from `start`) as foldProjectOrder's opts.schedule
  //   (bim-compiler prompts/CLI_ERP_IVR.md §29.6 P3b). The run IS the programme (PRIMAL LAW 5, 4D_MODEL_INTEGRITY.md §I): nothing is recomputed here. Reads only; null when the run holds no task.
  function scheduleFromRun(run, template, start) {
    var tasks = ((run && run.tasks) || []).filter(function (t) { return t && t.phase && t.sDays != null && t.eDays != null; }).map(function (t) { return { id: t.id, phase: t.phase, storey: t.storey, sDays: t.sDays, eDays: t.eDays, guids: t.guids || [] }; });
    if (!tasks.length) { console.log('§PROJ_FOLD_SCHEDULE none — the persisted 4D run holds no dated task'); return null; }
    var ps = _phaseSeqOf(tasks, template);
    console.log('§PROJ_FOLD_SCHEDULE source=persisted-4d-run tasks=' + tasks.length + ' start=' + start + ' lastDay=' + Math.max.apply(null, tasks.map(function (t) { return t.eDays; })) + (ps.fromStart ? ' PHASE_SEQ_FROM_START' : ''));
    return { start: start, tasks: tasks, phaseSeq: ps.phaseSeq, source: 'persisted 4D run' };
  }

  // ── scheduleFromDb(bdb, template, SA) — the programme the viewer already holds, as foldProjectOrder's opts.schedule (prompts/CAPEX_DASHBOARD.md §5.5 R1-f).
  // Which schedule: the owner's ScheduleAuthor.activeSchedule(db) (authored first, else imported). Rows: what materializeZones / the import wrote (tasks + task_elements).
  // phase = the template phase prefixing the task name as "<phase> — <storey>" (the name _writeTemplateSchedule writes), else the WBS parent summary's name (not the root),
  // else none (its rows go to Unsequenced). phaseSeq = template sequence, else rank by earliest start (noted). Returns null when there is no dated schedule. Reads only.
  function scheduleFromDb(bdb, template, SA) {
    SA = SA || _SA();
    var act = null; try { act = SA && SA.activeSchedule ? SA.activeSchedule(bdb) : null; } catch (e) { act = null; }
    if (!act) { console.log('§PROJ_FOLD_SCHEDULE none — no active dated schedule in the building db'); return null; }
    function rows(sql, p) { var r = bdb.exec(sql, p || []); return r.length ? r[0].values : []; }
    var all = rows("SELECT task_id, name, schedule_start, schedule_finish, wbs_parent, is_summary FROM tasks WHERE schedule_id=?", [act.id]);
    var byId = {}; all.forEach(function (v) { byId[v[0]] = { id: v[0], name: v[1], s: v[2], f: v[3], parent: v[4], summary: v[5] === 1 || v[5] === '1' }; });
    var names = ((template && template.phases) || []).map(function (p) { return p.name; }).sort(function (a, b) { return b.length - a.length; });
    var leaf = all.filter(function (v) { return !(v[5] === 1 || v[5] === '1') && v[2] != null; }).map(function (v) { return byId[v[0]]; });
    if (!leaf.length) { console.log('§PROJ_FOLD_SCHEDULE none — schedule ' + act.id + ' has no dated task'); return null; }
    var gOf = {};
    rows("SELECT te.task_id, te.guid FROM task_elements te JOIN tasks t ON t.task_id=te.task_id WHERE t.schedule_id=?", [act.id])
      .forEach(function (v) { (gOf[v[0]] || (gOf[v[0]] = [])).push(v[1]); });
    function dnum(x) { var d = String(x).slice(0, 10).split('-'); return Date.UTC(+d[0], d[1] - 1, +d[2]) / 86400000; }
    var start = leaf.reduce(function (m, t) { var d = String(t.s).slice(0, 10); return m == null || d < m ? d : m; }, null), s0 = dnum(start);
    var unknown = 0;
    var tasks = leaf.map(function (t) {
      var phase = null, storey = null;
      for (var i = 0; i < names.length; i++) if (String(t.name).indexOf(names[i] + ' \u2014 ') === 0) { phase = names[i]; storey = String(t.name).slice(names[i].length + 3); break; }
      if (!phase) { var par = byId[t.parent]; if (par && par.parent != null && byId[par.parent]) phase = par.name; }
      if (!phase) unknown++;
      return { id: t.id, phase: phase || 'Unsequenced', storey: storey, sDays: dnum(t.s) - s0, eDays: dnum(t.f != null ? t.f : t.s) - s0, guids: gOf[t.id] || [] };
    }).filter(function (t) { return t.phase !== 'Unsequenced'; });
    var ps = _phaseSeqOf(tasks, template), phaseSeq = ps.phaseSeq, fromStart = ps.fromStart;
    console.log('§PROJ_FOLD_SCHEDULE schedule=' + act.id + ' name="' + (act.name || act.id) + '" tasks=' + tasks.length + ' start=' + start +
      ' lastDay=' + Math.max.apply(null, tasks.map(function (t) { return t.eDays; })) + (unknown ? ' TASK_PHASE_UNKNOWN=' + unknown : '') + (fromStart ? ' PHASE_SEQ_FROM_START' : ''));
    return { start: start, tasks: tasks, phaseSeq: phaseSeq, source: 'building db ' + act.id };
  }

  // ── pricedPerTask(guids, schedule, priceFn) — split a selection by its elements' 4D task and price each part with the CALLER's own producer
  // (priceFn(guidArray) → {rows, elements}), tagging rows with taskId, so no row spans two Gantt bars. Elements in no task are priced once, untagged.
  // ── the order's line rule, ONE owner (bim-compiler prompts/CLI_ERP_IVR.md §29.6 CENTS K1; Witness: W-RED1-COST C2, W-POST-FOLD F3) ──
  // A line is (class — class:discipline for a proxy, §PROXY_BY_DISC — × 4D task): PlannedQty = lineQty(Σ qty) (3 dp), and the twin's legacy line rule makes
  // PlannedAmt = PlannedQty × PlannedPrice, exact (MProjectLine.beforeSave, _legacyProjectRules). foldProjectOrder groups its lines with the same lineKey/lineQty.
  // With `product` / `item` on a row (B7 part 2) the line is (product — its own, else the class's — × tag × 4D task). U+001F closes the tag, so no tag can run into a task id.
  function _item(r) { return r.item == null || r.item === '' ? null : String(r.item); }
  function productKey(r) { return r.product ? String(r.product.value) : (r.cls === 'IfcBuildingElementProxy' && r.disc && r.disc.charAt(0) !== '_') ? r.cls + ':' + r.disc : r.cls; }
  function lineKey(r) { var it = _item(r); return productKey(r) + (it == null ? '' : '\u001f' + it + '\u001f'); }
  // a stored line's description: a tag, or the text the fold writes for a class ("… · 12 ea · per M2", "12 ea · discipline ROAD"), which changes with the count
  function isTag(description) { return !!description && !/(^| · )\d+ ea · (discipline |per )/.test(String(description)); }
  // the reading side of lineKey (bim-compiler prompts/datacentre_cabling.md §B7.6; Witness: W-ZOOM-LINE): the elements the keys of stored lines stand for, among `within`, the ones the project was made of (none given = the whole model).
  // A key with a tag = the element of that name, or of that name and guid where two share it (common/work_steps.js writes it so); any other key = the elements the fold gives that key.
  function elementsOf(db, keys, within) {
    var products = new Set(), tags = new Set();
    keys.forEach(function (k) { var p = String(k).split('\u001f'); if (p.length > 1 && isTag(p[1])) tags.add(p[1]); else products.add(p[0]); });
    var r = within && within.length ? db.exec('SELECT guid, ifc_class, discipline, element_name FROM elements_meta WHERE guid IN (SELECT value FROM json_each(?))', [JSON.stringify(within)]) : db.exec('SELECT guid, ifc_class, discipline, element_name FROM elements_meta');
    return (r.length ? r[0].values : []).filter(function (v) { var n = v[3] || v[0]; return products.has(productKey({ cls: v[1], disc: v[2] })) || tags.has(n) || tags.has(n + ' ' + v[0]); }).map(function (v) { return v[0]; });
  }
  function lineQty(q) { return Math.round(q * 1000) / 1000; }
  // rows: pricedPerTask's rows (each with taskId when it is in a 4D task). Returns { lines:[{key, product, taskId, rate, qty, amount:BigDecimal, rows}], total:BigDecimal, share(row) -> BigDecimal }.
  // share(row) = the row's part of its line, amount × qty_row / Σ qty_line (10 dp), so any grouping of rows adds up to the lines' exact total.
  function lineAmounts(rows) {
    var by = {}, order = [];
    (rows || []).forEach(function (r) { var k = lineKey(r) + '#' + (r.taskId == null ? '' : r.taskId); if (!by[k]) { by[k] = { key: lineKey(r), product: productKey(r), taskId: r.taskId == null ? null : r.taskId, rate: r.rate, q: 0, rows: [] }; order.push(k); } by[k].q += r.qty; by[k].rows.push(r); });
    var total = BD.ZERO, of = new Map(), lines = order.map(function (k) {
      var L = by[k], qty = lineQty(L.q), amount = BD.of(String(L.rate)).multiply(BD.of(String(qty)));
      total = total.add(amount);
      var given = BD.ZERO;   // each row's share = amount × qty_row / Σ qty (10 dp); the LAST row takes the remainder, so the shares of a line add up to its amount exactly
      L.rows.forEach(function (r, i) { var sh = i === L.rows.length - 1 ? amount.subtract(given) : (L.q ? amount.multiply(BD.of(String(r.qty))).divide(BD.of(String(L.q)), 10, HALF_UP) : BD.ZERO); given = given.add(sh); of.set(r, sh); });
      return { key: L.key, product: L.product, taskId: L.taskId, rate: L.rate, qty: qty, amount: amount, rows: L.rows };
    });
    function share(r) { return of.get(r) || BD.ZERO; }
    return { lines: lines, total: total, share: share };
  }

  function pricedPerTask(guids, schedule, priceFn) {
    var g2t = {}, parts = {}, order = [];
    (schedule && schedule.tasks || []).forEach(function (t) { t.guids.forEach(function (g) { g2t[g] = t.id; }); });
    guids.forEach(function (g) { var k = g2t[g] != null ? g2t[g] : ''; if (!parts[k]) { parts[k] = []; order.push(k); } parts[k].push(g); });
    var out = [], elements = 0;
    order.forEach(function (k) {
      var p = priceFn(parts[k]); if (!p || !p.rows) return;
      elements += p.elements || 0;
      p.rows.forEach(function (r) { if (k !== '') r.taskId = k; out.push(r); });
    });
    return { rows: out, elements: elements, parts: order.length };
  }

  var API = { _modelTag: _modelTag, _allocator: _allocator, foldProjectOrder: foldProjectOrder, foldAuthoredPhases: foldAuthoredPhases, scheduleFromDb: scheduleFromDb, scheduleFromRun: scheduleFromRun, pricedPerTask: pricedPerTask, lineKey: lineKey, isTag: isTag, elementsOf: elementsOf, lineQty: lineQty, lineAmounts: lineAmounts, BIM_BASE: BIM_BASE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.ProjFold = API;
})(typeof self !== 'undefined' ? self : this);
