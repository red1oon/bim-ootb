// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// model_master.js -- the MASTER-RECORD save rules of the iDempiere model classes (bim-compiler prompts/SQLiteIDEMPIERE.md §G-SD2-PORT;
// CARDINAL RULE: a master created through the shipped window/ModelLayer.save path yields the same child records, defaults and
// sequence values as legacy). ONE table-driven registry (MASTER) feeding ModelLayer.registerModel -- the generic mechanism
// model_order.js / model_invoice.js already use (initialDefaults / beforeSave / afterSave per table, keyed on the model's table
// name exactly as legacy keys them on the M* class). No branch on a table name in the save path: the save path only calls the
// registered hooks. Helpers below are the PO methods the Java classes call (PO.insert_Accounting / PO.insert_Tree) and MCost.create.
//   Java root org.adempiere.base/src/org/compiere/model/.
'use strict';
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./model_layer'), require('./request_changed'));
  else root.ModelMaster = factory(root.ModelLayer, root.RequestChanged);
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (ML, RC) {

  function nz(v) { return v != null && v !== '' && Number(v) !== 0; }
  function same(a, b) { return String(a == null ? '' : a) === String(b == null ? '' : b); }

  // MTree_Base.getNodeTableName(treeType) (MTree_Base.java) -- the standard master trees
  var NODE_TABLE = { BP: 'ad_treenodebp', PR: 'ad_treenodepr', OO: 'ad_treenode', PJ: 'ad_treenode' };   // MTree_Base.getNodeTableName :116-140 (Project = the plain AD_TreeNode)

  // PO.insert_Accounting(acctTable, baseTable, where) PO.java:4907-4990 -- for every row of the base table of the client (optionally
  // restricted by `by` = {col: value}, the Java "p.<col>=<id>" clause) copy the Account-type columns (AD_Column.AD_Reference_ID=25,
  // active, ORDER BY ColumnName, :4911-4918) into a new <acctTable> row for this record, unless that (record, schema) row exists.
  var _acctCols = {};   // dictionary read once per accounting table (like model_layer's _ddl/_cc caches)
  function accountColumns(trx, acctTable) {
    if (_acctCols[acctTable]) return _acctCols[acctTable];
    var cols = trx.q("SELECT c.columnname AS c FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)=? AND c.isactive='Y' AND c.ad_reference_id=25 ORDER BY c.columnname", [acctTable])
      .map(function (r) { return String(r.c).toLowerCase(); });
    if (cols.length) _acctCols[acctTable] = cols;   // an empty answer is not cached (a slim bundle may gain the dictionary)
    return cols;
  }
  function insertAccounting(trx, table, row, acctTable, baseTable, by) {
    var acctCols = accountColumns(trx, acctTable);
    if (!acctCols.length) { trx.say('§MASTER-ACCT no Account columns for ' + acctTable + ' (:4936 "No Columns" -> insert_Accounting false)'); return false; }
    var idc = trx.idCol(table), id = row[idc], pk = table + '_id', where = { ad_client_id: row.ad_client_id };
    if (by) Object.keys(by).forEach(function (k) { where[k] = by[k]; });
    var bk = baseTable + '|' + JSON.stringify(where), cache = (trx._mmBase = trx._mmBase || {});   // the base rows are read once per Trx (BP customer + vendor share them)
    var bases = cache[bk] || (cache[bk] = trx.find(baseTable, where, ['c_acctschema_id'])), n = 0;
    bases.forEach(function (p) {
      var ex = { c_acctschema_id: p.c_acctschema_id }; ex[pk] = id;
      if (trx.find(acctTable, ex).length) return;   // NOT EXISTS (:5007-5013)
      var f = { ad_org_id: 0, isactive: 'Y', ad_client_id: p.ad_client_id, c_acctschema_id: p.c_acctschema_id };   // :4964-4965 p.AD_Client_ID, org 0, 'Y'
      f[pk] = id;
      acctCols.forEach(function (c) { f[c] = p[c]; });
      var uu = acctTable + '_uu'; if (trx.env.uuid) f[uu] = trx.env.uuid();                                        // :4954-4958 generate_uuid()
      trx.insert(acctTable, f); n++;
    });
    trx.say('§MASTER-ACCT ' + acctTable + ' from ' + baseTable + ' for ' + table + ' ' + id + ' rows=' + n);
    return n > 0;
  }

  // PO.insert_Tree(treeType) PO.java:5030-5099 -- a node (parent 0, SeqNo 999) in every active IsAllNodes tree of the client
  // with that TreeType, unless the node exists (:5067-5086).
  function insertTree(trx, table, row, treeType) {
    var node = NODE_TABLE[treeType], id = row[trx.idCol(table)], n = 0;
    if (!node) { trx.say('§MASTER-TREE treeType=' + treeType + ' has no node table in this port'); return false; }
    trx.find('ad_tree', { ad_client_id: row.ad_client_id, isactive: 'Y', isallnodes: 'Y', treetype: treeType }, ['ad_tree_id']).forEach(function (t) {
      if (trx.find(node, { ad_tree_id: t.ad_tree_id, node_id: id }).length) return;
      var f = { ad_client_id: t.ad_client_id, ad_org_id: 0, isactive: 'Y', ad_tree_id: t.ad_tree_id, node_id: id, parent_id: 0, seqno: 999 };
      if (trx.env.uuid) f[node + '_uu'] = trx.env.uuid();
      trx.insert(node, f); n++;
    });
    trx.say('§MASTER-TREE ' + node + ' for ' + table + ' ' + id + ' rows=' + n);
    return n > 0;
  }


  // PO.delete_Tree(treeType) PO.java:5237-5265 -- the counterpart of insert_Tree, called from afterDelete (MBPartner :1005-1011, MProduct :956-962, MOrg :269-275): a node that is a PARENT of other nodes
  // refuses the delete (IDEMPIERE-2453, Msg NoParentDelete), else its node row is removed from every tree of that TreeType. Without it a deleted record leaves a tree node that the next record with the
  // same key collides with (found by the Fast Script guide's own run, 2026-11-11: UNIQUE ad_treenodebp).
  function deleteTree(trx, table, row, treeType) {
    var node = NODE_TABLE[treeType], id = row[trx.idCol(table)];
    if (!node) { trx.say('§MASTER-TREE-DEL treeType=' + treeType + ' has no node table in this port'); return null; }
    var trees = trx.find('ad_tree', { treetype: treeType }, ['ad_tree_id']), kids = 0, gone = 0;
    trees.forEach(function (t) { kids += trx.find(node, { ad_tree_id: t.ad_tree_id, parent_id: id }).length; });
    if (kids > 0) { var m; try { m = (trx.q("SELECT msgtext FROM ad_message WHERE value='NoParentDelete'")[0] || {}).msgtext; } catch (e) { m = null; } return (m || 'NoParentDelete: the node is the parent of {0} other nodes') .replace('{0}', kids); }
    trees.forEach(function (t) { trx.find(node, { ad_tree_id: t.ad_tree_id, node_id: id }).forEach(function (n) { trx.del(node, n); gone++; }); });
    trx.say('§MASTER-TREE-DEL ' + node + ' for ' + table + ' ' + id + ' rows=' + gone);
    return null;
  }

  // MAcctSchema.getClientAcctSchema: the one port is model_trade.js clientAcctSchemas (the poster needs it where this file is not loaded, genesis.html)
  function clientAcctSchemas(trx, client) { return (typeof module !== 'undefined' && module.exports ? require('./model_trade') : (typeof window !== 'undefined' ? window : globalThis).ModelTrade).clientAcctSchemas(trx, client); }

  // MCost.create(MProduct) MCost.java:775-852 + createCostingRecord :881-896 + MCost.get/ctor :1442-1455, :1649-1661. Standard-costing
  // element = the client's active Material element with CostingMethod 'S' (MCostElement.getCostingMethods :148-159). Per client acct schema:
  // MProduct.getCostingLevel(as) :1064-1073 (category acct override, else the schema) -> Client 'C': one record at org 0; Organization 'O':
  // one per non-summary org of the client (AD_OrgOnly filter :818-827); a summary AD_OrgOnly (tree walk :806-815) and Batch/Lot are named.
  function mcostCreate(trx, prod) {
    var ce = trx.find('m_costelement', { ad_client_id: prod.ad_client_id, costelementtype: 'M', isactive: 'Y' }, ['m_costelement_id']).filter(function (e) { return e.costingmethod === 'S'; })[0];
    if (!ce) { trx.say('§MASTER-MCOST no Standard Costing element in the client (MCost.java:783-787)'); return; }
    var pid = prod[trx.idCol('m_product')], made = 0;
    clientAcctSchemas(trx, prod.ad_client_id).forEach(function (as) {
      var pca = trx.find('m_product_category_acct', { m_product_category_id: prod.m_product_category_id, c_acctschema_id: as.c_acctschema_id })[0];
      var cl = (pca && pca.costinglevel) || as.costinglevel, orgs = [];
      if (cl === 'C') orgs = [0];
      else if (cl === 'O') {
        var only = Number(as.ad_orgonly_id || 0);
        if (only > 0) { var oo = trx.get('ad_org', only); if (oo && oo.issummary === 'Y') { trx.say('§MASTER-MCOST-NOT-PORTED AD_OrgOnly is a summary org (MCost.createForChildOrg :806-815)'); return; } }
        orgs = trx.find('ad_org', { ad_client_id: prod.ad_client_id, isactive: 'Y' }, ['ad_org_id']).filter(function (o) { return o.issummary !== 'Y' && (only === Number(o.ad_org_id) || only === 0); }).map(function (o) { return o.ad_org_id; });
      } else { trx.say('§MASTER-MCOST Not created: Std.Cost for ' + prod.name + ' - Costing Level on Batch/Lot'); return; }   // :843-845
      orgs.forEach(function (org) {
        var key = { ad_client_id: prod.ad_client_id, ad_org_id: org, m_product_id: pid, m_costtype_id: as.m_costtype_id, c_acctschema_id: as.c_acctschema_id, m_costelement_id: ce.m_costelement_id, m_attributesetinstance_id: 0 };
        if (trx.find('m_cost', key).length) return;                                                                                       // MCost.get found it: not is_new
        ML.newRecord(trx, 'm_cost', key).saveEx(); made++;
      });
    });
    trx.say('§MASTER-MCOST product ' + pid + ' std-cost records=' + made);
  }

  // The afterSave work Java does on a CHANGED/new record that this port does NOT do is logged, numbered, with the number of rows it would touch (never silently skipped):
  //  NP-1 PO.update_Tree (PO.java:5105-): re-parents only inside an AD_Tree flagged IsTreeDrivenByValue; NP-2 MAccount.updateValueDescription (MAccount.java:391-401)
  //  re-derives C_ValidCombination Combination/Description; NP-3 MProduct A_Asset Name/Description (MProduct.afterSave :878-890).
  function notPorted(trx, tag, why, table, where, params) {
    var n = 0; try { n = trx.q('SELECT COUNT(*) AS n FROM ' + table + (where ? ' WHERE ' + where : ''), params || [])[0].n; } catch (e) { n = 0; }
    if (n > 0) trx.say('§MASTER-NOT-PORTED ' + tag + ' ' + why + ' rows=' + n);
  }
  function np1(trx, row, treeType) {   // newRecord || is_ValueChanged(Value) (MBPartner.afterSave :992, MProduct.afterSave :898)
    notPorted(trx, 'NP-1', 'update_Tree(' + treeType + ') value-driven trees', 'ad_tree', "ad_client_id=? AND isactive='Y' AND treetype=? AND istreedrivenbyvalue='Y'", [row.ad_client_id, treeType]);
  }
  function changed(old, row, c) { return !!old && !same(old[c], row[c]); }
  // the error an afterSave rule returns makes PO.save fail (PO.java:2773-2780); MBankAccount.afterSave returns insert_Accounting's boolean (:222-225)
  function bankAcct(trx, r) { return insertAccounting(trx, 'c_bankaccount', r, 'c_bankaccount_acct', 'c_acctschema_default', null) ? null : 'Error: insert_Accounting(C_BankAccount_Acct, C_AcctSchema_Default) inserted no row'; }

  // MBPartner.beforeSave :959-973 (new, or C_BP_Group_ID changed): getBPGroup() = the group by id, or when 0 the client's IsDefault group (:877-886, MBPGroup.getDefault
  // :110-); none => "@NotFound@: @C_BP_Group_ID@" refusal. setBPGroup :892-908 then copies, UNCONDITIONALLY, every NON-ZERO of C_Dunning_ID, M_PriceList_ID, PO_PriceList_ID,
  // M_DiscountSchema_ID, PO_DiscountSchema_ID from the group onto the partner (and C_BP_Group_ID itself).
  var GROUP_COPY = ['c_dunning_id', 'm_pricelist_id', 'po_pricelist_id', 'm_discountschema_id', 'po_discountschema_id'];
  function bpGroupDefaults(trx, r, isNew, old) {
    if (!(isNew || changed(old, r, 'c_bp_group_id'))) return null;
    var g = nz(r.c_bp_group_id) ? trx.get('c_bp_group', r.c_bp_group_id)
      : trx.find('c_bp_group', { ad_client_id: r.ad_client_id != null ? r.ad_client_id : trx.env.client, isdefault: 'Y' }, ['c_bp_group_id'])[0] || null;
    if (!g) return 'Error: @NotFound@: @C_BP_Group_ID@';
    r.c_bp_group_id = g.c_bp_group_id;
    GROUP_COPY.forEach(function (c) { if (nz(g[c])) r[c] = g[c]; });
    return null;
  }


  // ── MLocation / MBPartnerLocation / MUser save rules (SHEET_FRONT_DOOR §29.8 slice 2b: the new-partner branch of Import Invoice creates them, and the windows share the ONE implementation) ──
  // MLocation.beforeSave :719-765. m_c (the country object) is set by the constructor / setCountry for a NEW record and loaded by getCountry() when a Region is set, so the
  //   city rules (:745-762) run for a new record or one with a Region; a plain re-save of a loaded row with no Region leaves m_c null and skips them (the Java reads exactly so).
  //   C_City is not a table of this bundle: the lookup :735-743 is named, not faked (§MASTER-NOT-PORTED NP-4); a country that does NOT allow cities out of the list then refuses (:745-749), as legacy does with no city found.
  function locationBefore(trx, r, isNew) {
    r.ad_org_id = 0;                                                                                           // :721-722
    var mcSet = isNew || nz(r.c_region_id), c = nz(r.c_country_id) ? trx.get('c_country', r.c_country_id) : null;
    if (nz(r.c_region_id)) { if (!(c && c.hasregion === 'Y')) r.c_region_id = null; } else r.regionname = null;   // :724-732 (a country with no regions drops the region; no region -> RegionName null)
    if (mcSet && c && r.city != null && String(r.city).length && !nz(r.c_city_id)) notPorted(trx, 'NP-4', 'C_City lookup by country/region/name (MLocation.beforeSave :735-743)', 'c_country', 'c_country_id=?', [c.c_country_id]);
    if (mcSet && c && c.allowcitiesoutoflist !== 'Y' && !nz(r.c_city_id)) return 'Error: CityNotFound';        // :745-749 (the AD_Message CityNotFound)
    return null;
  }
  // MBPartnerLocation.beforeSave :207-217 + getBPLocName :275-310 + makeUnique :225-266: a "." name becomes City [+ Address1 [+ Address2 [+ Region [+ #id]]]] by START_VALUE_BPLOCATION_NAME
  //   (default 0: City only), widened until it is unique among the partner's other locations. AD_SysConfig is not a table of this bundle: the Java default (0) applies when it is absent.
  function bplocLevel(trx, r) {
    try { var s = trx.q("SELECT value FROM ad_sysconfig WHERE name='START_VALUE_BPLOCATION_NAME' AND ad_client_id IN (0,?) AND ad_org_id IN (0,?) AND isactive='Y' ORDER BY ad_client_id DESC, ad_org_id DESC", [r.ad_client_id != null ? r.ad_client_id : trx.env.client, r.ad_org_id != null ? r.ad_org_id : 0])[0]; var n = s ? parseInt(s.value, 10) : 0; return n >= 0 && n <= 4 ? n : 0; } catch (e) { return 0; }
  }
  function bplocName(trx, r, loc, level) {
    var name = '', add = function (x) { if (x != null && String(x).length) name += (name.length ? ' ' : '') + x; };
    if (level >= 0 || !name.length) add(loc.city);                                                                // 0 - City
    if (level >= 1 || !name.length) add(loc.address1);                                                            // 1 + Address1
    if (level >= 2 || !name.length) add(loc.address2);                                                            // 2 + Address2
    if (level >= 3 || !name.length) { var rn = loc.regionname; if ((rn == null || rn === '') && nz(loc.c_region_id)) { var rg = trx.get('c_region', loc.c_region_id); rn = rg ? rg.name : null; } add(rn); }   // 3 - Region (getRegionName(true))
    if (level >= 4 || !name.length) name += '#' + (nz(r.c_bpartner_location_id) ? r.c_bpartner_location_id : loc.c_location_id);   // 4 - ID (get_ID(), the address id for a new record)
    return name;
  }
  function bpLocationBefore(trx, r, isNew) {
    if (!nz(r.c_location_id)) return 'Error: beforeSave failed (MBPartnerLocation: no Location)';                  // :208-209 (return false)
    if (r.name === '.' && r.ispreservecustomname !== 'Y') {                                                       // :212-215
      var loc = trx.get('c_location', r.c_location_id) || {}, level = bplocLevel(trx, r), nm = bplocName(trx, r, loc, level);
      var others = r.c_bpartner_id != null && r.c_bpartner_id !== '' ? trx.find('c_bpartner_location', { c_bpartner_id: r.c_bpartner_id }).map(function (o) { return { id: o.c_bpartner_location_id, name: o.name }; }) : [];   // getForBPartner :292-293 - the Trx's own pending rows count (a location saved a moment ago in the same import)
      for (var guard = 0; guard < 6; guard++) {                                                                   // getBPLocName's uniqueness loop :292-309: a clash widens the name one level
        var clash = others.some(function (o) { return String(o.id) !== String(r.c_bpartner_location_id) && o.name === nm; });
        if (!clash || level >= 4) break; level++; nm = bplocName(trx, r, loc, level);
      }
      r.name = nm;
    }
    return null;
  }
  // MUser.beforeSave :973-1047 (the parts that need no password): an e-mail must be a valid address (EMail.validate = new InternetAddress(email, true)): the twin checks the RFC 822
  //   addr-spec shape (one @, no spaces or specials, a dotted-or-plain domain) - STATED approximation of javax.mail's strict parser; a NEW record (or a null/changed Value) gets Value = MUser.setValue(...) :466-496.
  function userClean(v) { return String(v).toLowerCase().replace(/[^0-9a-z]/g, ''); }
  function userName(name, first) {                                                                                // MUser.getName(name, getFirst) :592-640 (first/last token; "Last, First" when a comma)
    if (name == null || !String(name).length) return '';
    var lastFirst = String(name).indexOf(',') !== -1, toks = String(name).split(lastFirst ? ',' : ' ').map(function (t) { return t.trim(); }).filter(function (t) { return t.length; }), f = null, l = null;
    toks.forEach(function (s) { if (lastFirst) { if (l == null) l = s; else if (f == null) f = s; } else { if (f == null) f = s; else l = s; } });
    return first ? (f == null ? '' : f) : (l == null ? '' : l);
  }
  function userValue(r) {
    var v = r.value; if (v == null || !String(v).trim().length) v = r.ldapuser; if (v == null || !String(v).length) v = r.name; if (v == null || !String(v).length) v = 'noname';
    var res = userClean(v);
    if (res.length > 8) { var f = userName(v, true), l = userName(v, false); if (l.length) { var t = l; if (f.length) t = f.substring(0, 1) + l; res = userClean(t); } else res = userClean(f); }
    return res.length > 8 ? res.substring(0, 8) : res;
  }
  function userBefore(trx, r, isNew, old) {
    if (r.email != null && String(r.email).length && (isNew || changed(old, r, 'email')) && !/^[^\s@<>()\[\]\\,;:"]+@[^\s@<>()\[\]\\,;:"]+$/.test(String(r.email))) return 'Error: SaveError InvalidEMailFormat EMail - [' + r.email + ']';   // :980-986
    if (isNew || r.value == null || changed(old, r, 'value')) r.value = userValue(r);                              // :988-989
    return null;
  }

  // ── R_Request (bim-compiler prompts/SQLiteIDEMPIERE.md §EMAIL-REQ-R3 SPEC; W-EMAILREQ). The minimal MRequest save rules the email intake needs; the full R1/R2 port is
  //   named there. Java: org.adempiere.base/src/org/compiere/model/MRequest.java, MStatus.java, MRequestUpdate.java, org/adempiere/base/event/RequestEventHandler.java. ──
  function reqType(trx, r) { return nz(r.r_requesttype_id) ? trx.get('r_requesttype', r.r_requesttype_id) : null; }
  function reqDefaultStatus(trx, typeId) {   // MStatus.getDefault :101-135: IsDefault status of the type's category, ORDER BY SeqNo
    var rows = []; try { rows = trx.q("SELECT s.r_status_id AS id FROM r_status s WHERE EXISTS (SELECT 1 FROM r_requesttype rt WHERE rt.r_statuscategory_id=s.r_statuscategory_id AND rt.r_requesttype_id=?) AND s.isdefault='Y' ORDER BY s.seqno", [typeId]); } catch (e) { rows = []; }
    return rows.length ? rows[0].id : null;
  }
  function dayPlus(stamp, days) { var d = new Date(String(stamp).slice(0, 10) + 'T00:00:00'); d.setDate(d.getDate() + days); function p(n) { return (n < 10 ? '0' : '') + n; } return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' 00:00:00'; }   // TimeUtil.addDays: the day, midnight
  function requestBefore(trx, r, isNew, old) {   // MRequest.beforeSave :725-810 (subset, SPEC names the rest)
    var rt = reqType(trx, r), now = trx.env.now;
    if (isNew || changed(old, r, 'r_requesttype_id')) {
      if (rt) {
        r.isinvoiced = rt.isinvoiced === 'Y' ? 'Y' : 'N';                                                                                       // :733-734
        if (r.datenextaction == null && Number(rt.autoduedatedays || 0) > 0 && now) r.datenextaction = dayPlus(now, Number(rt.autoduedatedays));   // :735-737
      }
      if (nz(r.r_status_id) && rt) { var sta = trx.get('r_status', r.r_status_id); if (sta && !same(sta.r_statuscategory_id, rt.r_statuscategory_id)) r.r_status_id = reqDefaultStatus(trx, r.r_requesttype_id); }   // :741-747
    }
    if (!nz(r.r_status_id)) r.r_status_id = reqDefaultStatus(trx, r.r_requesttype_id);                                                        // :750-752 setR_Status_ID()
    if (r.datenextaction != null && rt && now) {                                                                                                // setDueType :233-248
      var tol = dayPlus(r.datenextaction, Number(rt.duedatetolerance || 0)).slice(0, 10) + String(r.datenextaction).slice(10);
      r.duetype = now < String(r.datenextaction) ? '7' : now > tol ? '3' : '5';
    }
    var st = nz(r.r_status_id) ? trx.get('r_status', r.r_status_id) : null;                                                                    // :756-770
    if (st) {
      if (st.isopen === 'Y') { if (r.startdate == null) r.startdate = now; if (r.closedate != null) r.closedate = null; }
      if (st.isclosed === 'Y' && r.closedate == null) r.closedate = now;
      if (st.isfinalclose === 'Y') r.processed = 'Y';
    }
    if (r.confidentialtype == null) r.confidentialtype = (rt && rt.confidentialtype) || 'A';                                                  // :773-784
    if (r.confidentialtypeentry == null) r.confidentialtypeentry = r.confidentialtype;                                                        // :786-789
    if (r.priorityuser == null) r.priorityuser = '7';                                                                                          // setPriority :609-641
    if (nz(r.c_bpartner_id)) {
      var pb = null; try { pb = (trx.q('SELECT g.prioritybase AS pb FROM c_bpartner b JOIN c_bp_group g ON g.c_bp_group_id=b.c_bp_group_id WHERE b.c_bpartner_id=?', [r.c_bpartner_id])[0] || {}).pb; } catch (e) { pb = null; }
      if (pb != null && pb !== 'S') {
        var tp = String(r.priorityuser).charCodeAt(0) + (pb === 'L' ? 2 : -2);
        tp = Math.min(Math.max(tp, '3'.charCodeAt(0)), '7'.charCodeAt(0));   // PRIORITY_High '3' .. PRIORITY_Low '7' (X_R_Request :1081-1085)
        if (r.priority == null || tp < String(r.priority).charCodeAt(0)) r.priority = String.fromCharCode(tp);
      }
    }
    if (r.priority == null) r.priority = r.priorityuser;
    trx.say('§REQ-BEFORE ' + (isNew ? 'new' : 'change') + ' type=' + r.r_requesttype_id + ' status=' + r.r_status_id + ' start=' + r.startdate + ' processed=' + r.processed + ' conf=' + r.confidentialtype + '/' + r.confidentialtypeentry + ' prio=' + r.priority + '/' + r.priorityuser + ' (Record_UU from Record_ID not ported)');
    if (!isNew) return requestCurrentInfo(trx, r, old);
    return null;
  }
  // MRequestUpdate(MRequest) :74-91: every column of R_RequestUpdate that is not standard / key / parent / UU / virtual, copied from the request; beforeSave :122-127 (CTE default 'A')
  var STD_COLS = { ad_client_id: 1, ad_org_id: 1, created: 1, createdby: 1, updated: 1, updatedby: 1, isactive: 1 };
  function requestUpdateFrom(trx, r) {
    var f = { r_request_id: r.r_request_id, ad_client_id: r.ad_client_id, ad_org_id: r.ad_org_id };   // setClientOrg(parent)
    trx.q("SELECT c.columnname AS c FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)='r_requestupdate' AND c.isactive='Y' AND c.iskey='N' AND c.isparent='N' AND (c.columnsql IS NULL OR c.columnsql='')")
      .forEach(function (x) { var c = String(x.c).toLowerCase(); if (STD_COLS[c] || /_uu$/.test(c)) return; if (c in r) f[c] = r[c]; });
    if (f.confidentialtypeentry == null) f.confidentialtypeentry = 'A';
    return f;
  }
  function saveRequestUpdate(trx, r, why) {
    var res = ML.save(trx, 'r_requestupdate', null, ML.newPO(trx, 'r_requestupdate', requestUpdateFrom(trx, r)));
    trx.say('§REQ-UPDATE ' + why + ' request=' + r.r_request_id + ' ok=' + res.ok + (res.ok ? '' : ' error=' + res.error));
    return res.ok ? null : res.error;
  }
  // RequestEventHandler.beforeSaveRequest :109-219 (WO-36 C): a CHANGED request gets its History row (R_RequestAction: the previous value of every tracked column that changed, NullColumns for the
  //   ones that were empty :120-189), an R_RequestUpdate row when it carries a Result (:192-194) and the "Current Info" reset (:198-215). The rules are RequestChanged.plan (erp/request_changed.js),
  //   the ONE owner the viewer's site-mission code uses too. The reset is a before-step (it rewrites the record, like legacy's beforeSave); the History row is an afterChange step (the Kernel's
  //   BEFORE_SAVE timing returns derived values only, so a row saved there never reaches the signed group - the rows of an after step do). Before WO-36 the History row was not ported at all.
  function requestPlan(trx, r, old) { return RC.plan(function (sql, p) { return trx.q(sql, p || []); }, old, r, { now: trx.env.now }); }
  function requestCurrentInfo(trx, r, old) {
    if (!RC || !old) return null;
    var pl = requestPlan(trx, r, old);
    if (!pl.ok) return pl.error;
    if (!pl.hasResult && !pl.notified) return null;
    if (r.r_request_id == null) r.r_request_id = old.r_request_id;
    if (pl.updRow) { var e = saveRequestUpdate(trx, r, 'current-info (RequestEventHandler :193-196)'); if (e) return e; }
    ['datelastaction', 'lastresult', 'confidentialtypeentry', 'endtime', 'r_standardresponse_id', 'r_mailtext_id', 'result'].forEach(function (c) { if (c in pl.neu) r[c] = pl.neu[c]; });
    return null;
  }
  function requestHistory(trx, r, old) {
    if (!RC || !old) return null;
    var pl = requestPlan(trx, r, old);
    if (!pl.ok) return pl.error;
    if (!pl.changed.length) return null;
    var f = { r_request_id: old.r_request_id, ad_client_id: old.ad_client_id, ad_org_id: old.ad_org_id }; if (pl.nulls.length) f.nullcolumns = pl.nulls.join(';');
    Object.keys(pl.ra).forEach(function (c) { if (pl.ra[c] != null) f[c] = pl.ra[c]; });
    var ha = ML.save(trx, 'r_requestaction', null, ML.newPO(trx, 'r_requestaction', f));
    trx.say('§REQ-HISTORY request=' + old.r_request_id + ' changed=[' + pl.changed.join(',') + '] null_columns=' + pl.nulls.join(';') + ' ok=' + ha.ok + (ha.ok ? '' : ' error=' + ha.error));
    return ha.ok ? null : ha.error;
  }

  // ── THE REGISTRY: one entry per model class, each hook citing its Java. Order inside afterNew = the order in the Java afterSave. ──────────
  // init = X_*(ctx,0) / M*.setInitialDefaults (applied by newPO and by BEFORE_SAVE of a new record); before = M*.beforeSave piece (returns an error string to refuse);
  // afterNew = afterSave(newRecord) steps; afterChange = afterSave steps for a changed record. A step returning a string refuses the save.
  // ── MColumn / MField / MMenu.beforeSave: the values they derive. Not ported, and said here: the refusals (identifier syntax, a second key column, two identifiers with one SeqNo, a Table reference
  //    without its AD_Reference_Value_ID, logic and format checks) and the encryption rule.
  var STD_COL = /^(AD_Client_ID|AD_Org_ID|IsActive|Processing|Created|CreatedBy|Updated|UpdatedBy)$/;              // MColumn.isStandardColumn :277-291
  function DTYPE() { return ((typeof module !== 'undefined' && module.exports) ? require('./ad_callout.js') : (typeof window !== 'undefined' ? window : globalThis).AdCallout).DisplayType; }
  function isUU(trx, r) { var t = trx.get('ad_table', r.ad_table_id); return !!t && String(r.columnname).toUpperCase() === (t.tablename + '_UU').toUpperCase(); }
  function terms(r, el) { if (el) { r.name = el.name; r.description = el.description; r.help = el.help; } return el; }
  function columnBefore(trx, r, isNew, old) {
    var DT = DTYPE(), ref = Number(r.ad_reference_id), sql = r.columnsql, virt = sql != null && sql !== '', no = function (c) { if (r[c] === 'Y') r[c] = 'N'; };
    if (ref === DT.Binary || ref === DT.TextLong || ref === DT.JSON) { if (nz(r.fieldlength)) r.fieldlength = 0; }                                                              // :381-385
    else if (!nz(r.fieldlength) && ref !== DT.Text) { if (DT.isID(ref)) r.fieldlength = 10; else if (DT.isNumeric(ref)) r.fieldlength = 14; else if (DT.isDate(ref)) r.fieldlength = 7; }   // :386-394
    if (ref !== DT.Button) r.istoolbarbutton = 'N';                                                                                                                                // :408-414
    if (virt) { no('ismandatory'); no('isupdateable'); if (/^@SQL(FIND)?=/.test(sql)) no('isidentifier'); }                                                                        // :447-455
    if (r.isparent === 'Y' || r.iskey === 'Y') no('isupdateable');                                                                                                                 // :457-458
    if (r.isupdateable === 'N') no('isalwaysupdateable');                                                                                                                          // :459-460
    if ((isNew || changed(old, r, 'ad_element_id')) && nz(r.ad_element_id)) { var el = terms(r, trx.get('ad_element', r.ad_element_id)); if (el) r.columnname = el.columnname; }    // :479-487
    if (r.iskey === 'Y' || virt || STD_COL.test(r.columnname) || isUU(trx, r)) no('isallowcopy');                                                 // :490-497 (an unset one is not Y yet: the DEFAULT fills it)
    if (r.issecure === 'Y') no('isallowlogging');                                                                                                                                  // :524-526
    return null;
  }
  function fieldBefore(trx, r, isNew, old) {
    var c = trx.get('ad_column', r.ad_column_id); if (!c) return null;
    if ((isNew || changed(old, r, 'ad_column_id')) && r.iscentrallymaintained === 'Y' && nz(c.ad_element_id)) terms(r, trx.get('ad_element', c.ad_element_id));                    // :200-207
    var virt = c.columnsql != null && c.columnsql !== '';
    if (r.isallowcopy && (c.iskey === 'Y' || virt || (STD_COL.test(c.columnname) && c.columnname !== 'AD_Org_ID') || isUU(trx, c))) r.isallowcopy = null;                          // :211-218
    if (!r.isallowcopy && c.columnname === 'AD_Org_ID') r.isallowcopy = 'Y';                                                                                                       // :219-223
    if (!nz(r.ad_reference_id)) { ['ad_reference_value_id', 'ad_val_rule_id', 'istoolbarbutton'].forEach(function (k) { if (r[k] != null && r[k] !== '') r[k] = null; }); }        // :225-232
    if (r.isdisplayed === 'Y' && virt && /^@SQLFIND=/.test(c.columnsql)) { r.isdisplayed = 'N'; r.isdisplayedgrid = 'N'; }                                                         // :235-240
    return null;
  }
  var MENU_TARGET = { ad_window_id: 'W', ad_form_id: 'X', ad_workflow_id: 'F', ad_task_id: 'T', ad_process_id: 'PR', ad_infowindow_id: 'I' };                                     // X_AD_Menu.ACTION_*
  function menuBefore(trx, r) {
    if (r.issummary === 'Y') { if (r.action) r.action = null; if (r.iscentrallymaintained === 'Y') r.iscentrallymaintained = 'N'; }
    Object.keys(MENU_TARGET).forEach(function (c) { if (nz(r[c]) && (!r.action || MENU_TARGET[c].indexOf(r.action) < 0)) r[c] = null; });
    return null;
  }

  var MASTER = {
    c_bpartner: {
      init: { iscustomer: 'Y', isprospect: 'Y', sendemail: 'N', isonetime: 'N', isvendor: 'N', issummary: 'N', isemployee: 'N', issalesrep: 'N', istaxexempt: 'N', ispotaxexempt: 'N', isdiscountprinted: 'N',   // MBPartner.setInitialDefaults :276-304
        so_creditlimit: 0, so_creditused: 0, totalopenbalance: 0, socreditstatus: 'X', actuallifetimevalue: 0, potentiallifetimevalue: 0, acqusitioncost: 0, shareofcustomer: 0, salesvolume: 0 },
      before: bpGroupDefaults,
      afterNew: [   // MBPartner.afterSave :976-990
        function (trx, r) { insertTree(trx, 'c_bpartner', r, 'BP'); np1(trx, r, 'BP'); },
        function (trx, r) { insertAccounting(trx, 'c_bpartner', r, 'c_bp_customer_acct', 'c_bp_group_acct', { c_bp_group_id: r.c_bp_group_id }); },
        function (trx, r) { insertAccounting(trx, 'c_bpartner', r, 'c_bp_vendor_acct', 'c_bp_group_acct', { c_bp_group_id: r.c_bp_group_id }); } ],
      afterDelete: [function (trx, r) { return deleteTree(trx, 'c_bpartner', r, 'BP'); }],   // MBPartner.afterDelete :1005-1011
      afterChange: [function (trx, r, old) {   // :992-1000 (Value changed: update_Tree; Value or Name changed: MAccount.updateValueDescription)
        if (changed(old, r, 'value')) np1(trx, r, 'BP');
        if (changed(old, r, 'value') || changed(old, r, 'name')) notPorted(trx, 'NP-2', 'MAccount.updateValueDescription C_BPartner_ID', 'c_validcombination', 'c_bpartner_id=?', [r.c_bpartner_id]); }] },
    m_cost: { init: { m_attributesetinstance_id: 0, currentcostprice: 0, futurecostprice: 0, currentqty: 0, cumulatedamt: 0, cumulatedqty: 0 } },                     // MCost.setInitialDefaults :1619-1627
    c_location: { before: locationBefore },                                                                                                                            // MLocation.beforeSave :719-765 (org 0, region / city rules)
    c_acctschema: { init: { autoperiodcontrol: 'Y', period_openfuture: 2, period_openhistory: 2, costingmethod: 'S', costinglevel: 'C', isadjustcogs: 'N', gaap: 'UN', hasalias: 'Y', hascombination: 'N',
                            isaccrual: 'Y', commitmenttype: 'N', isdiscountcorrectstax: 'N', taxcorrectiontype: 'N', istradediscountposted: 'N', ispostservices: 'N', isexplicitcostadjustment: 'N', separator: '-' },   // MAcctSchema.setInitialDefaults :221-239
                    before: function (trx, r, isNew, old) { return acctSchemaBefore(trx, r, isNew, old); } },                                                                                       // MAcctSchema.beforeSave :711-742
    // ── setup masters (NC-6/7/8; every message is the AD_Message text measured on the legacy pilot by scripts/bridge/nc6_legacy.js) ──
    c_conversion_rate: { before: function (trx, r, isNew, old) { return convRateBefore(trx, r, isNew); },                                                                             // MConversionRate.beforeSave
                         afterNew: [convRateReciprocal], afterChange: [convRateReciprocal] },                                                                                         // MConversionRate.afterSave (reverse rate)
    m_warehouse: { init: { separator: '*' },                                                                                                                                         // MWarehouse.setInitialDefaults :158-160
                   before: function (trx, r, isNew, old) { return warehouseBefore(trx, r, isNew, old); },                                                                             // MWarehouse.beforeSave
                   afterNew: [function (trx, r) { insertAccounting(trx, 'm_warehouse', r, 'm_warehouse_acct', 'c_acctschema_default', null); }] },                                      // MWarehouse.afterSave
    m_product_category: { init: { mmpolicy: 'F', plannedmargin: 0, isdefault: 'N', isselfservice: 'Y' },                                                                          // MProductCategory.setInitialDefaults :166-171 (W-NINJA-MIGRATE: PlannedMargin was left NULL)
                          before: function (trx, r, isNew) { return productCategoryBefore(trx, r, isNew); },                                                                         // MProductCategory.beforeSave
                          afterNew: [function (trx, r) { insertAccounting(trx, 'm_product_category', r, 'm_product_category_acct', 'c_acctschema_default', null); }] },               // MProductCategory.afterSave
    c_bp_group: { afterNew: [function (trx, r) { insertAccounting(trx, 'c_bp_group', r, 'c_bp_group_acct', 'c_acctschema_default', null); }] },                                       // MBPGroup.afterSave
    c_charge: { afterNew: [function (trx, r) { insertAccounting(trx, 'c_charge', r, 'c_charge_acct', 'c_acctschema_default', null); }] },                                             // MCharge.afterSave
    c_paymentterm: { init: { afterdelivery: 'N', netdays: 0, discount: 0, discount2: 0, discountdays: 0, discountdays2: 0, gracedays: 0, isduefixed: 'N', isvalid: 'N' },   // MPaymentTerm.setInitialDefaults :77-87
                     before: function (trx, r, isNew) { return paymentTermBefore(trx, r, isNew); },                                                                                   // MPaymentTerm.beforeSave
                     afterChange: [function (trx, r) { return paymentTermRows(trx, r.c_paymentterm_id, paymentTermCheck(trx, r.c_paymentterm_id)); }] },                             // the rows half of validate() :170-177, run in the same Trx after the term's write: a window's BEFORE_SAVE returns derived values only
    c_payschedule: { init: { percentage: 0, discount: 0, discountdays: 0, gracedays: 0, netdays: 0, isvalid: 'N' },                                                                  // MPaySchedule.setInitialDefaults :67-74
                     before: function (trx, r, isNew, old) { if (isNew || changed(old, r, 'percentage') || changed(old, r, 'isactive')) r.isvalid = 'N'; return null; },             // MPaySchedule.beforeSave :109-118
                     afterNew: [payScheduleParent],                                                                                                                                  // MPaySchedule.afterSave :121-135
                     afterChange: [function (trx, r, old) { return changed(old, r, 'percentage') || changed(old, r, 'isactive') ? payScheduleParent(trx, r) : null; }],
                     afterDelete: [payScheduleParent] },                                                                                                                             // MPaySchedule.afterDelete :138-146
    m_pricelist_version: { before: function (trx, r) { if (!r.validfrom) r.validfrom = trx.env.date; if (!r.name) r.name = fmtDateUS(r.validfrom); return null; } },                   // MPriceListVersion.setName :177-187 (en_US DisplayType.Date)
    c_uom_conversion: { before: function (trx, r) { return uomConversionBefore(trx, r); } },                                                                                         // MUOMConversion.beforeSave
    c_year: { before: function (trx, r) { return yearBefore(r); } },                                                                                                                  // MYear.beforeSave
    ad_role: { before: function (trx, r) { return roleBefore(r); }, afterNew: [function (trx, r) { roleAfterNew(trx, r); }] },                                                          // MRole.beforeSave / afterSave (new role)
    c_doctype: { afterNew: [docTypeAfterNew], beforeDelete: docTypeBeforeDelete },                                                                                                        // MDocType.afterSave :352-383 (new record) / beforeDelete :385-393
    ad_org: { afterDelete: [function (trx, r) { return deleteTree(trx, 'ad_org', r, 'OO'); }], afterNew: [function (trx, r) { orgAfterNew(trx, r); }] },                                                                                                               // MOrg.afterSave (new org block)
    ad_sequence: { before: function (trx, r) { if (r.startnewmonth === 'Y' && r.startnewyear !== 'Y') r.startnewmonth = 'N'; return null; } },                                       // MSequence.beforeSave
    m_costelement: { before: function (trx, r) { r.ad_org_id = 0; } },                                                                                                 // MCostElement.beforeSave :360-361
    c_bankaccount: { afterNew: [bankAcct] },                                                                                                                            // MBankAccount.afterSave :220-226
    c_tax: { afterNew: [function (trx, r) { insertAccounting(trx, 'c_tax', r, 'c_tax_acct', 'c_acctschema_default', null); }] },                                       // MTax.afterSave :400-407 (result ignored in Java)
    c_project: {   // MProject.afterSave :424-436 (new record: insert_Accounting + insert_Tree(PJ); new or Value changed: update_Tree) - IU5: a project made on the Kernel had no C_Project_Acct, so Doc_ProjectIssue found no WIP account
      afterNew: [function (trx, r) { insertAccounting(trx, 'c_project', r, 'c_project_acct', 'c_acctschema_default', null); },
                 function (trx, r) { insertTree(trx, 'c_project', r, 'PJ'); np1(trx, r, 'PJ'); }],
      afterChange: [function (trx, r, old) { if (changed(old, r, 'value')) np1(trx, r, 'PJ'); }] },
    r_request: { before: requestBefore, afterChange: [function (trx, r, old) { return requestHistory(trx, r, old); }],                                                                                                       // MRequest.beforeSave :725-810 + RequestEventHandler :193-210 (subset, §EMAIL-REQ-R3)
                 afterNew: [function (trx, r) { return r.result != null ? saveRequestUpdate(trx, r, 'new-with-result (MRequest.afterSave :826-832)') : null; }] },
    r_requestupdate: { before: function (trx, r) { if (r.confidentialtypeentry == null) r.confidentialtypeentry = 'A'; return null; } },        // MRequestUpdate.beforeSave :122-127
    m_product: {
      before: productBefore,                                                                // MProduct.beforeSave (partial port, §CP-MRESOURCE: the IsStocked reset; NP-4 names the rest)
      afterDelete: [function (trx, r) { return deleteTree(trx, 'm_product', r, 'PR'); }],   // MProduct.afterDelete :956-962
      afterNew: [   // MProduct.afterSave :866-905: accounting + tree for a new product, update_Tree, then MCost.create (new, or category changed)
        function (trx, r) { insertAccounting(trx, 'm_product', r, 'm_product_acct', 'm_product_category_acct', { m_product_category_id: r.m_product_category_id }); },
        function (trx, r) { insertTree(trx, 'm_product', r, 'PR'); np1(trx, r, 'PR'); },
        function (trx, r) { mcostCreate(trx, r); } ],
      afterChange: [function (trx, r, old) {
        if (changed(old, r, 'value')) np1(trx, r, 'PR');                                                                                                               // :898
        if (changed(old, r, 'value') || changed(old, r, 'name')) notPorted(trx, 'NP-2', 'MAccount.updateValueDescription M_Product_ID', 'c_validcombination', 'm_product_id=?', [r.m_product_id]);   // :868-869
        if (changed(old, r, 'name') || changed(old, r, 'description')) notPorted(trx, 'NP-3', 'A_Asset Name/Description', 'a_asset', "isactive='Y' AND m_product_id=?", [r.m_product_id]);              // :872-883
        if (changed(old, r, 'm_product_category_id')) mcostCreate(trx, r); }] },                                                                                        // :902-903
    // setInitialDefaults of the M classes the registry had no entry for (found by W-NINJA-MIGRATE: a record saved through the model layer left these AD-mandatory columns NULL;
    //   legacy's ctor sets them). Read from org.adempiere.base/src/org/compiere/model, commented lines excluded.
    c_uom: { init: { isdefault: 'N', stdprecision: 2, costingprecision: 6 } },                                                                                                       // MUOM.setInitialDefaults :207-213
    m_locator: { init: { isdefault: 'N', priorityno: 50 } },                                                                                                                          // MLocator.setInitialDefaults :277-280
    c_elementvalue: { init: { issummary: 'N', accountsign: 'N', accounttype: 'E', isdoccontrolled: 'N', isforeigncurrency: 'N', isbankaccount: 'N', postactual: 'Y', postbudget: 'Y',
      postencumbrance: 'Y', poststatistical: 'Y' } },                                                                                                                                 // MElementValue.setInitialDefaults :73-85 (ACCOUNTSIGN_Natural, ACCOUNTTYPE_Expense)
    c_bpartner_location: { init: { name: '.', isshipto: 'Y', isremitto: 'Y', ispayfrom: 'Y', isbillto: 'Y' }, before: bpLocationBefore },                                                                    // MBPartnerLocation.setInitialDefaults :92-99
    ad_user: { init: { isfullbpaccess: 'Y', notificationtype: 'X' }, before: userBefore },                                                                                                                // MUser.setInitialDefaults :372-375 (NOTIFICATIONTYPE_None)
    m_product_po: { init: { iscurrentvendor: 'Y' } },                                                                                                                                 // MProductPO.setInitialDefaults :89-91
    m_pricelist: { init: { enforcepricelimit: 'N', isdefault: 'N', issopricelist: 'N', istaxincluded: 'N', priceprecision: 2 } },                                                   // MPriceList.setInitialDefaults :243-249
    // MResource / MResourceType save hooks (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §CP-MRESOURCE): a resource makes its own Resource product - W-MRESOURCE
    s_resource: { before: resourceBefore, afterNew: [resourceAfterSave], afterChange: [resourceAfterSave], beforeDelete: resourceBeforeDelete },   // MResource.beforeSave :206-226 / afterSave :228-239 / beforeDelete :241-253
    s_resourcetype: { before: resourceTypeBefore, afterChange: [resourceTypeAfterChange] },                                                    // MResourceType.beforeSave :128-146 / afterSave :148-170 (not new)
    // routing + planning save hooks (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §CP-WORKFLOW-SAVE) - W-WFSAVE
    ad_workflow: { before: workflowBefore, afterNew: [workflowAfterNew], afterChange: [workflowAfterChange] },   // MWorkflow.beforeSave (validate) / afterSave
    ad_wf_node: { before: wfNodeBefore },                                                                        // MWFNode.beforeSave
    // the dictionary's own classes (W-NINJA-ROWS: a staged module's rows are saved by these; a window save of the same tables reads them too)
    ad_table: { before: function (trx, r) { if (r.isview === 'Y' && r.isdeleteable === 'Y') r.isdeleteable = 'N'; return null; } },   // MTable.beforeSave :881-884
    ad_column: { before: columnBefore },                                                                         // MColumn.beforeSave :361-526
    ad_tab: { before: function (trx, r, isNew, old) { if (r.isreadonly === 'Y' && r.isinsertrecord === 'Y') r.isinsertrecord = 'N'; if (isNew || changed(old, r, 'ad_tabtype')) r.issorttab = r.ad_tabtype === 'SORT' ? 'Y' : 'N'; return null; } },   // MTab.beforeSave :236-239
    ad_field: { before: fieldBefore },                                                                           // MField.beforeSave :197-240
    ad_menu: { before: menuBefore },                                                                             // MMenu.beforeSave :181-206
    ad_wf_nodenext: { before: wfNodeNextBefore },                                                                // MWFNodeNext.beforeSave
    pp_product_planning: { before: productPlanningBefore },                                                      // MPPProductPlanning.beforeSave :190-215
    pp_product_bomline: { before: bomLineBefore, afterNew: [bomLineAfterSave], afterChange: [bomLineAfterSave] },   // MPPProductBOMLine.beforeSave :224-243 / afterSave :245-294 (LowLevel + parent IsVerified; LIBERO_MRP_SPEC L1)
  };


  // MAcctSchema.beforeSave (MAcctSchema.java:711-742) + checkCosting (:577-600). Messages = AD_Message EndDateAfterStartDate / ChangeCostingLevelError (legacy wording, measured on the pilot).
  function acctSchemaBefore(trx, r, isNew, old) {
    r.ad_org_id = 0;                                                                            // :713-714
    if (r.taxcorrectiontype == null || r.taxcorrectiontype === '') r.taxcorrectiontype = r.isdiscountcorrectstax === 'Y' ? 'B' : 'N';   // :715-717 ('B' = Write_OffAndDiscount, 'N' = None: X_C_AcctSchema.java:896-902)
    // checkCosting :577-600
    if (!nz(r.m_costtype_id)) {                                                                 // :581-588 Cost Type named like the schema
      var ct = trx.insert('m_costtype', { ad_client_id: r.ad_client_id, ad_org_id: 0, name: r.name });
      r.m_costtype_id = ct.m_costtype_id;
    }
    var method = r.costingmethod;
    if (method) {                                                                               // MCostElement.getMaterialCostElement(po, method) :56-85 (get or create)
      var have = trx.q("SELECT m_costelement_id FROM m_costelement WHERE ad_client_id=? AND costingmethod=? AND costelementtype='M' ORDER BY ad_org_id", [r.ad_client_id, method])[0];
      if (!have) {
        var nm = trx.q("SELECT name FROM ad_ref_list WHERE ad_reference_id=122 AND value=?", [method])[0];
        trx.insert('m_costelement', { ad_client_id: r.ad_client_id, ad_org_id: 0, name: (nm && nm.name) || method, costelementtype: 'M', costingmethod: method });
      }
    }
    if (r.costinglevel == null || r.costinglevel === '') r.costinglevel = 'C';                  // :594-599
    if (r.costingmethod == null || r.costingmethod === '') r.costingmethod = 'S';
    if (r.gaap == null || r.gaap === '') r.gaap = 'UN';
    if (nz(r.ad_orgonly_id)) {                                                                  // :719-724 the primary schema is never org-only
      var ci = trx.q('SELECT c_acctschema1_id AS a FROM ad_clientinfo WHERE ad_client_id=?', [r.ad_client_id])[0];
      if (ci && String(ci.a) === String(r.c_acctschema_id)) r.ad_orgonly_id = 0;
    }
    if (!isNew && old && String(old.costinglevel) !== String(r.costinglevel)) {                 // :726-733 + getProductsWithCost :745-765
      var prods; try { prods = trx.q("SELECT DISTINCT p.value AS v FROM m_product p JOIN m_costdetail d ON p.m_product_id=d.m_product_id JOIN m_product_category_acct pc ON p.m_product_category_id=pc.m_product_category_id AND d.c_acctschema_id=pc.c_acctschema_id " +
        "WHERE p.isactive='Y' AND pc.isactive='Y' AND pc.costinglevel IS NULL AND d.c_acctschema_id=? LIMIT 50", [r.c_acctschema_id]).map(function (x) { return x.v; }); } catch (e) { prods = []; trx.say('§MODEL-UNPORTED-DEP MAcctSchema.getProductsWithCost: no m_costdetail table in this bundle - no cost details to protect'); }
      if (prods.length) return "Costing level can't be changed if there are product cost details created with current costing level. Products: " + prods.join(',');
    }
    if (r.startdate && r.enddate && String(r.startdate).slice(0, 10) > String(r.enddate).slice(0, 10)) return 'End Date must be after Start Date';   // :735-739
    return null;
  }


  // ── setup-master save rules (see MASTER entries above). Messages: pilot AD_Message / AD_Element texts, measured. ──
  function fmtDateUS(d) { var x = String(d).slice(0, 10).split('-'); return x[1] + '/' + x[2] + '/' + x[0]; }          // DisplayType.getDateFormat(Date) in en_US = MM/dd/yyyy
  function ts0(d) { var t = String(d); return t.length === 10 ? t + ' 00:00:00' : t; }
  function convRateBefore(trx, r, isNew) {
    if (String(r.c_currency_id) === String(r.c_currency_id_to)) return 'Currency = Currency';                           // :  @C_Currency_ID@ = @C_Currency_ID@
    if (!(Number(r.multiplyrate) > 0)) return 'Multiply Rate <= 0';
    if (!r.validto) return 'Fill mandatory fields: Valid to';
    var from = r.validfrom, to = r.validto;
    if (String(to).slice(0, 10) < String(from).slice(0, 10)) return fmtDateUS(to) + ' < ' + fmtDateUS(from);
    if (r.isactive !== 'N') {
      var ov = trx.q("SELECT c_conversion_rate_id AS id, validfrom AS vf FROM c_conversion_rate WHERE ((date(?) BETWEEN date(validfrom) AND date(validto)) OR (date(?) BETWEEN date(validfrom) AND date(validto))) AND c_currency_id=? AND c_currency_id_to=? AND c_conversiontype_id=? AND ad_client_id=? AND ad_org_id=? AND isactive='Y'",
        [from, to, r.c_currency_id, r.c_currency_id_to, r.c_conversiontype_id, r.ad_client_id, r.ad_org_id || 0]).filter(function (x) { return String(x.id) !== String(r.c_conversion_rate_id); });
      if (ov.length) return 'Conversion rate overlaps with: ' + ts0(ov[0].vf) + '.0';
    }
    return null;
  }
  function convRateReciprocal(trx, r, old) {                                                                              // MConversionRate.afterSave: the reverse rate (guarded: the reciprocal's own save does not recurse)
    if (trx._fxRecip) return null;
    var rev = trx.q('SELECT c_conversion_rate_id AS id FROM c_conversion_rate WHERE date(validfrom)=date(?) AND date(validto)=date(?) AND c_currency_id=? AND c_currency_id_to=? AND c_conversiontype_id=? AND ad_client_id=? AND ad_org_id=?',
      [r.validfrom, r.validto, r.c_currency_id_to, r.c_currency_id, r.c_conversiontype_id, r.ad_client_id, r.ad_org_id || 0])[0];
    var div = r.dividerate != null && Number(r.dividerate) !== 0 ? r.dividerate : Math.round((1 / Number(r.multiplyrate)) * 1e12) / 1e12;
    trx._fxRecip = true;
    try {
      if (rev) trx.update('c_conversion_rate', trx.get('c_conversion_rate', rev.id), { dividerate: r.multiplyrate, multiplyrate: div });
      else trx.insert('c_conversion_rate', { ad_client_id: r.ad_client_id, ad_org_id: r.ad_org_id || 0, c_conversiontype_id: r.c_conversiontype_id, validfrom: r.validfrom, validto: r.validto,
        c_currency_id: r.c_currency_id_to, c_currency_id_to: r.c_currency_id, dividerate: r.multiplyrate, multiplyrate: div });
    } finally { trx._fxRecip = false; }
    return null;
  }
  function warehouseBefore(trx, r, isNew, old) {
    if (r.isdisallownegativeinv === 'Y' && (!old || old.isdisallownegativeinv !== 'Y')) {                               // :  negative on-hand exists
      var neg; try { neg = trx.q('SELECT m_product_id FROM m_storageonhand s WHERE s.m_locator_id IN (SELECT m_locator_id FROM m_locator l WHERE m_warehouse_id=?) GROUP BY m_product_id, m_locator_id, m_attributesetinstance_id HAVING SUM(s.qtyonhand) < 0 LIMIT 1', [r.m_warehouse_id])[0]; } catch (e) { neg = null; }
      if (neg) return 'Negative on hand exists in this warehouse';
    }
    if (!Number(r.ad_org_id)) {                                                                                         // org 0 -> the context org, else refused
      if (Number(trx.env.org)) r.ad_org_id = trx.env.org; else return 'Organization * (0) not allowed';
    }
    return null;
  }
  function productCategoryBefore(trx, r, isNew) {                                                                       // hasLoopInTree: follow the parent chain back to this category
    var seen = {}, cur = r.m_product_category_parent_id, me = String(r.m_product_category_id);
    while (cur != null && cur !== '' && Number(cur) !== 0 && !seen[cur]) {
      if (String(cur) === me) return 'A loop in the product category tree has been detected - the old value will be restored';
      seen[cur] = 1; var p = trx.q('SELECT m_product_category_parent_id AS p FROM m_product_category WHERE m_product_category_id=?', [cur])[0]; cur = p ? p.p : null;
    }
    return null;
  }
  function paymentTermBefore(trx, r, isNew) {
    if (r.isduefixed === 'Y') {
      var dd = Number(r.fixmonthday || 0); if (dd < 1 || dd > 31) return 'Invalid: Fix month day';
      dd = Number(r.fixmonthcutoff || 0); if (dd < 1 || dd > 31) return 'Invalid: Fix month cutoff';
    }
    if (Number(r.netdays || 0) < 0) return 'Net Days Must be a positive number!';
    if (!isNew || r.isvalid !== 'Y') r.isvalid = paymentTermCheck(trx, r.c_paymentterm_id).valid ? 'Y' : 'N';               // :438-439 (the message is dropped there: an unbalanced schedule does not refuse the save)
    return null;
  }
  // MPaymentTerm.validate :148-181 in its two halves. Check: the ACTIVE schedule rows (getSchedule :108-142); none = valid, else the percentages add up to exactly 100.
  function paymentTermCheck(trx, termId) {
    var rows = termId == null ? [] : trx.find('c_payschedule', { c_paymentterm_id: termId }).filter(function (s) { return s.isactive !== 'N'; });
    var total = rows.reduce(function (t, s) { return t.add(ML.D(s.percentage)); }, ML.D(0)), hundred = ML.D(100), valid = !rows.length || total.compareTo(hundred) === 0;
    return { rows: rows, valid: valid, message: valid ? '@OK@' : '@Total@ = ' + total + ' - @Difference@ = ' + hundred.subtract(total) };
  }
  // Rows: every active row takes the result (:170-177 saveEx)
  function paymentTermRows(trx, termId, check) {
    var yn = check.valid ? 'Y' : 'N', err = null;
    check.rows.forEach(function (s) { if (err || (s.isvalid || 'N') === yn) return; var sv = ML.save(trx, 'c_payschedule', s, { isvalid: yn }); if (!sv.ok) err = sv.error || 'SaveError C_PaySchedule'; });
    return err;
  }
  // validate() + saveEx() of the term: what a schedule row's save or delete and the term's Validate button run. Throws like saveEx.
  function paymentTermValidate(trx, termId) {
    var check = paymentTermCheck(trx, termId), err = paymentTermRows(trx, termId, check); if (err) throw new Error(err);
    var term = trx.get('c_paymentterm', termId); if (term) ML.saveEx(trx, 'c_paymentterm', term, { isvalid: check.valid ? 'Y' : 'N' });
    return check;
  }
  function payScheduleParent(trx, r) { try { paymentTermValidate(trx, r.c_paymentterm_id); return null; } catch (e) { return e.message; } }
  function uomConversionBefore(trx, r) {
    if (String(r.c_uom_id) === String(r.c_uom_to_id)) return 'UOM = UoM To';
    var mul = Number(r.multiplyrate || 0), div = Number(r.dividerate || 0);
    function opp(x) { return Math.round((1 / x) * 1e12) / 1e12; }                                                       // getOppositeRate: scale 12
    if (mul !== 0) { if (div === 0) r.dividerate = opp(mul); } else if (div !== 0) { r.multiplyrate = opp(div); mul = Number(r.multiplyrate); }
    if (!(Number(r.multiplyrate || 0) > 0)) return 'Multiply Rate <= 0';
    return null;
  }
  function yearBefore(r) {                                                                                              // MYear.getYearAsInt: parseInt, else the first token's digits (2 digits -> 20xx)
    var fy = String(r.fiscalyear || ''), y = 0;
    if (/^\s*-?\d+\s*$/.test(fy)) y = parseInt(fy, 10); else { var tok = fy.split(/[\/\-, \t\n\r\f]+/).filter(Boolean)[0]; if (tok && /^\d+$/.test(tok)) { y = parseInt(tok, 10); if (tok.length === 2) y += 2000; } }
    return y === 0 ? 'Fill mandatory fields: Year' : null;
  }


  // MOrg.afterSave for a NEW org: AD_OrgInfo (MOrgInfo(MOrg): DUNS '?', TaxID '?'), AD_Role_OrgAccess for every non-manual role of the client (MRoleOrgAccess.createForOrg :99-114),
  // the Organization tree node (insert_Tree(TREETYPE_Organization): parent 0, seq 999). Measured on the pilot (scripts/bridge/nc8_legacy.js). Value-change update_Tree and the
  // C_ValidCombination description refresh are not ported (named).
  function orgAfterNew(trx, r) {
    var oi = { ad_client_id: r.ad_client_id, ad_org_id: r.ad_org_id, duns: '?', taxid: '?' };
    trx.insert('ad_orginfo', oi);
    trx.q("SELECT ad_role_id AS id FROM ad_role WHERE ad_client_id=? AND ismanual='N' AND isactive='Y' ORDER BY ad_role_id", [r.ad_client_id]).forEach(function (ro) {
      var f = { ad_client_id: r.ad_client_id, ad_org_id: r.ad_org_id, ad_role_id: ro.id, isreadonly: 'N' };
      if (trx.env.uuid) f.ad_role_orgaccess_uu = trx.env.uuid();
      trx.insert('ad_role_orgaccess', f);
    });
    insertTree(trx, 'ad_org', r, 'OO');
  }


  // MRole.beforeSave :  a client role may not carry User Level System (AD_Message AccessTableNoUpdate, shown by the WS as "User Level"); measured.
  function roleBefore(r) {
    if (r.ismasterrole === 'Y') return null;
    if (Number(r.ad_client_id) === 0) { r.userlevel = 'S  '; return null; }
    if (r.userlevel === 'S  ') return 'User Level';
    if (r.userlevel == null || String(r.userlevel).trim() === '') return 'Fill mandatory fields: User Level';
    return null;
  }
  // MRole.afterSave (new role) :480-505 + updateAccessRecords :529-640: assign the role to SuperUser (100), then INSERT the window / process / form / workflow / document-action / info-window
  // access rows the role's User Level allows (the six SELECTs of the Java, evaluated on the twin's dictionary; each access row is a CRUD op in the role's own op group).
  // AD_Workflow is not in the slim seed (named). Pilot counts for ' CO' (331 / 383 / 41 / 40 / 840 / 15) equal the same predicates evaluated on the pilot (nc9_legacy.js predicateEqualsMeasured).
  // The SuperUser row's org is the context's (new MUserRoles -> PO.setStandardDefaults PO.java:1973-2001); the pilot's Initial Client Setup left the new org there.
  function roleAfterNew(trx, r) {
    if (r.ismasterrole === 'Y') return;
    var u = { ad_org_id: Number(trx.env.org) || 0, ad_user_id: 100, ad_role_id: r.ad_role_id, ad_client_id: r.ad_client_id, isactive: 'Y' }; if (trx.env.uuid) u.ad_user_roles_uu = trx.env.uuid(); trx.insert('ad_user_roles', u);
    updateAccessRecords(trx, r, false);
  }
  // MRole.updateAccessRecords(reset) :529-640 — shared by a new role (afterSave, reset=false) and the Role Access Update process (processes/RoleAccessUpdate.js, §HARDEN-SPEC H8):
  //   a manual role gets nothing ("-", :531-532); reset deletes the role's access rows first (deleteAccessRecords :682-698); then the INSERT … WHERE NOT EXISTS of the six SELECTs.
  //   Returns the Java's message "@AD_Window_ID@ #n -  @AD_Process_ID@ #n -  @AD_Form_ID@ #n -  @AD_Workflow_ID@ #n -  @DocAction@ #n -  @AD_InfoWindow_ID@ #n" (untranslated).
  var ACCESS_TABLES = ['ad_window_access', 'ad_process_access', 'ad_form_access', 'ad_workflow_access', 'ad_document_action_access', 'ad_infowindow_access'];
  //   GLOB, not LIKE: Postgres LIKE is case-sensitive, SQLite's is not ("Unprocessed Documents (All)" stays open to an Organization role on the pilot).
  function updateAccessRecords(trx, r, reset) {
    if (r.ismanual === 'Y') return '-';
    function ins(t, f) { if (trx.env.uuid) f[t + '_uu'] = trx.env.uuid(); f.ad_client_id = r.ad_client_id; f.isactive = 'Y'; trx.insert(t, f); }
    function tab0(t) { try { return trx.q('SELECT 1 AS x FROM ' + t + ' LIMIT 1') && true; } catch (e) { return false; } }
    var del = {};
    if (reset) ACCESS_TABLES.forEach(function (t) { if (!tab0(t)) return; var rows = trx.find(t, { ad_role_id: r.ad_role_id }); rows.forEach(function (x) { trx.del(t, x); }); del[t] = rows.length; });
    var lv = r.userlevel, al = lv === 'S  ' ? "('4','7','6')" : lv === ' C ' ? "('7','6','3','2')" : lv === ' CO' ? "('7','6','3','2','1')" : "('3','1','7')";
    var alw = (lv !== 'S  ' && lv !== ' C ' && lv !== ' CO') ? al + " AND w.name NOT GLOB '*(all)*'" : al, n = {};
    function tab(t) { try { return trx.q('SELECT 1 AS x FROM ' + t + ' LIMIT 1') && true; } catch (e) { return false; } }
    // after a reset the role's rows of that table are deleted IN THIS Trx (pending, the read still sees them): nothing of the role exists there any more
    function has(t, rid) { if (del[t] !== undefined) return false; return trx.q('SELECT 1 AS x FROM ' + t + ' WHERE ad_role_id=? AND ' + rid.col + '=?', [r.ad_role_id, rid.id]).length > 0; }
    if (tab('ad_window_access')) { n.window = 0; trx.q("SELECT DISTINCT w.ad_window_id AS id FROM ad_window w JOIN ad_tab t ON w.ad_window_id=t.ad_window_id JOIN ad_table tt ON t.ad_table_id=tt.ad_table_id WHERE w.isactive='Y' AND t.seqno=(SELECT MIN(seqno) FROM ad_tab xt WHERE xt.ad_window_id=w.ad_window_id) AND tt.accesslevel IN " + alw + ' ORDER BY w.ad_window_id')
      .forEach(function (x) { if (!has('ad_window_access', { col: 'ad_window_id', id: x.id })) { ins('ad_window_access', { ad_org_id: r.ad_org_id, ad_window_id: x.id, ad_role_id: r.ad_role_id, isreadwrite: 'Y' }); n.window++; } }); }
    if (tab('ad_process_access')) { n.process = 0; trx.q("SELECT DISTINCT p.ad_process_id AS id FROM ad_process p WHERE p.isactive='Y' AND accesslevel IN " + al + ' ORDER BY p.ad_process_id')
      .forEach(function (x) { if (!has('ad_process_access', { col: 'ad_process_id', id: x.id })) { ins('ad_process_access', { ad_org_id: r.ad_org_id, ad_process_id: x.id, ad_role_id: r.ad_role_id, isreadwrite: 'Y' }); n.process++; } }); }
    if (tab('ad_form_access')) { n.form = 0; trx.q("SELECT f.ad_form_id AS id FROM ad_form f WHERE f.isactive='Y' AND accesslevel IN " + al + ' ORDER BY f.ad_form_id')
      .forEach(function (x) { if (!has('ad_form_access', { col: 'ad_form_id', id: x.id })) { ins('ad_form_access', { ad_org_id: r.ad_org_id, ad_form_id: x.id, ad_role_id: r.ad_role_id, isreadwrite: 'Y' }); n.form++; } }); }
    if (tab('ad_workflow_access') && tab('ad_workflow')) { n.workflow = 0; trx.q("SELECT w.ad_workflow_id AS id FROM ad_workflow w WHERE w.isactive='Y' AND w.ad_client_id IN (0,?) AND accesslevel IN " + al + ' ORDER BY w.ad_workflow_id', [r.ad_client_id])   // MRole sqlWorkflow
      .forEach(function (x) { if (!has('ad_workflow_access', { col: 'ad_workflow_id', id: x.id })) { ins('ad_workflow_access', { ad_org_id: r.ad_org_id, ad_workflow_id: x.id, ad_role_id: r.ad_role_id, isreadwrite: 'Y' }); n.workflow++; } }); }
    if (tab('ad_document_action_access')) { n.docaction = 0;
      trx.q("SELECT d.c_doctype_id AS dt, a.ad_ref_list_id AS act FROM c_doctype d JOIN ad_ref_list a ON a.ad_reference_id=135 WHERE d.isactive='Y' AND d.ad_client_id=? ORDER BY d.c_doctype_id, a.ad_ref_list_id", [r.ad_client_id])
        .forEach(function (x) { if (del.ad_document_action_access !== undefined || !trx.q('SELECT 1 AS x FROM ad_document_action_access WHERE ad_role_id=? AND c_doctype_id=? AND ad_ref_list_id=?', [r.ad_role_id, x.dt, x.act]).length) { ins('ad_document_action_access', { ad_org_id: 0, c_doctype_id: x.dt, ad_ref_list_id: x.act, ad_role_id: r.ad_role_id }); n.docaction++; } }); }
    if (tab('ad_infowindow_access')) { n.info = 0; trx.q("SELECT i.ad_infowindow_id AS id FROM ad_infowindow i JOIN ad_table tt ON i.ad_table_id=tt.ad_table_id WHERE i.isactive='Y' AND i.ad_client_id IN (0,?) AND tt.accesslevel IN " + al + ' ORDER BY i.ad_infowindow_id', [r.ad_client_id])
      .forEach(function (x) { if (!has('ad_infowindow_access', { col: 'ad_infowindow_id', id: x.id })) { ins('ad_infowindow_access', { ad_org_id: r.ad_org_id, ad_infowindow_id: x.id, ad_role_id: r.ad_role_id }); n.info++; } }); }
    trx.say('§MASTER-ROLE-ACCESS role=' + r.ad_role_id + ' level=' + lv + (reset ? ' reset=' + JSON.stringify(del) : '') + ' ' + JSON.stringify(n));
    return '@AD_Window_ID@ #' + (n.window || 0) + ' -  @AD_Process_ID@ #' + (n.process || 0) + ' -  @AD_Form_ID@ #' + (n.form || 0) + ' -  @AD_Workflow_ID@ #' + (n.workflow || 0) + ' -  @DocAction@ #' + (n.docaction || 0) + ' -  @AD_InfoWindow_ID@ #' + (n.info || 0);
  }

  // MDocType.afterSave :352-383, a new document type: every document action (AD_Reference 135) for every role of the tenant that is not manual; Java filters neither list by IsActive.
  function docTypeAfterNew(trx, r) {
    var n = 0, T = 'ad_document_action_access';
    trx.q("SELECT a.ad_ref_list_id AS act, o.ad_role_id AS role FROM ad_ref_list a JOIN ad_role o ON o.ad_client_id=? AND o.ismanual='N' WHERE a.ad_reference_id=135 ORDER BY o.ad_role_id, a.ad_ref_list_id", [r.ad_client_id]).forEach(function (x) {
      var f = { ad_client_id: r.ad_client_id, ad_org_id: 0, isactive: 'Y', c_doctype_id: r.c_doctype_id, ad_ref_list_id: x.act, ad_role_id: x.role }; if (trx.env.uuid) f[T + '_uu'] = trx.env.uuid(); trx.insert(T, f); n++; });
    trx.say('§MASTER-DOCTYPE-ACCESS doctype=' + r.c_doctype_id + ' client=' + r.ad_client_id + ' rows=' + n);
    return null;
  }
  // MDocType.beforeDelete :385-393: its access rows go first
  function docTypeBeforeDelete(trx, r) { trx.find('ad_document_action_access', { c_doctype_id: r.c_doctype_id }).forEach(function (x) { trx.del('ad_document_action_access', x); }); return null; }

  // MProduct.beforeSave - PORTED: "Reset IsStocked to false if not Item product type". NOT PORTED (logged NP-4 when its trigger fires, never silent):
  //   verifyStorage/removeStorageRecords/verifyBOM on deactivate / un-stock / Item->non-Item, the SaveUomError refusal on a UOM change with inventory or cost,
  //   and the M_AttributeSetInstance reset/delete on an attribute-set change.
  function productBefore(trx, r, isNew, old) {
    if (!isNew && old && ((changed(old, r, 'isactive') && r.isactive === 'N') || (changed(old, r, 'isstocked') && r.isstocked === 'N') || (changed(old, r, 'producttype') && old.producttype === 'I')))
      trx.say('§MASTER-NOT-PORTED NP-4 MProduct.beforeSave verifyStorage/removeStorageRecords/verifyBOM product=' + r.m_product_id);
    if (!isNew && old && changed(old, r, 'c_uom_id')) trx.say('§MASTER-NOT-PORTED NP-4 MProduct.beforeSave SaveUomError (hasInventoryOrCost) product=' + r.m_product_id);
    if (!isNew && old && (changed(old, r, 'm_attributeset_id') || changed(old, r, 'm_attributesetinstance_id'))) trx.say('§MASTER-NOT-PORTED NP-4 MProduct.beforeSave ASI reset/delete product=' + r.m_product_id);
    if (r.producttype != null && r.producttype !== 'I') r.isstocked = 'N';   // an omitted ProductType becomes the DB DEFAULT 'I' at the insert (legacy has it set by then)
    return null;
  }
  // ── MResource / MResourceType (§CP-MRESOURCE) ──
  // MProduct.setResource(MResource) :548-583 / setResource(MResourceType) :591-616: the changes that make the product follow its resource / type (empty = unchanged)
  function productFromResource(p, res) {
    var ch = {};
    if (p.producttype !== 'R') ch.producttype = 'R';
    if (res.s_resource_id != null && !same(res.s_resource_id, p.s_resource_id)) ch.s_resource_id = res.s_resource_id;                    // a new resource has no id yet in beforeSave (0 == 0: no change)
    if ((res.isactive || 'Y') !== (p.isactive || 'Y')) ch.isactive = res.isactive || 'Y';
    if (!same(res.value, p.value)) ch.value = res.value;
    if (!same(res.name, p.name)) ch.name = res.name;
    if ((res.description == null && p.description != null) || (res.description != null && res.description !== p.description)) ch.description = res.description == null ? null : res.description;
    return ch;
  }
  function productFromResourceType(p, rt) {
    var ch = {};
    if (p.producttype !== 'R') ch.producttype = 'R';
    if (Number(rt.c_uom_id || 0) !== Number(p.c_uom_id || 0)) ch.c_uom_id = rt.c_uom_id;
    if (Number(rt.m_product_category_id || 0) !== Number(p.m_product_category_id || 0)) ch.m_product_category_id = rt.m_product_category_id;
    if (Number(rt.c_taxcategory_id || 0) !== Number(p.c_taxcategory_id || 0)) ch.c_taxcategory_id = rt.c_taxcategory_id;
    return ch;
  }
  function resourceProduct(trx, resId) { return resId == null ? null : trx.find('m_product', { s_resource_id: resId }, ['m_product_id'])[0] || null; }   // MProduct.forS_Resource_ID :173-203
  // MResource.beforeSave :206-226 - a new resource: Value from Name when empty, then `new MProduct(this, getResourceType()).saveEx()` (its own hooks run: accounting, tree, M_Cost)
  function resourceBefore(trx, r, isNew) {
    if (isNew) {
      if (r.value == null || String(r.value).length === 0) r.value = r.name;
      var rt = trx.get('s_resourcetype', r.s_resourcetype_id) || {};
      var f = { ad_client_id: r.ad_client_id, ad_org_id: r.ad_org_id, producttype: 'R' };                                                   // MProduct(MResource, MResourceType) :301-307
      Object.assign(f, productFromResource({ producttype: 'R', isactive: 'Y' }, r), productFromResourceType({ producttype: 'R' }, rt));
      var po = ML.newRecord(trx, 'm_product', f);
      if (!po.save()) return po.error || 'SaveError m_product';                                                                            // saveEx throws -> the resource is not saved
      (trx._resourceProducts = trx._resourceProducts || []).push(po.id());                                                                  // MResource.m_product (the cache afterSave reads)
    }
    if (r.ismanufacturingresource === 'Y' && r.manufacturingresourcetype === 'PT' && !(Number(r.planninghorizon || 0) > 0)) return '@PlanningHorizon@ <= @0@ !';   // :220-224
    return null;
  }
  // MResource.afterSave :228-239 - getProduct() (the one beforeSave made, else forS_Resource_ID); setResource(this) and save when it changed
  function resourceAfterSave(trx, r) {
    var p = null, mine = trx._resourceProducts || [];
    for (var i = 0; i < mine.length && !p; i++) { var c = trx.get('m_product', mine[i]); if (c && (c.s_resource_id == null || Number(c.s_resource_id) === 0) && same(c.value, r.value)) { p = c; mine.splice(i, 1); } }
    if (!p) p = resourceProduct(trx, r.s_resource_id);
    if (!p) return null;
    var ch = productFromResource(p, r);
    if (Object.keys(ch).length) { var sv = ML.save(trx, 'm_product', p, ch); if (!sv.ok) return sv.error || 'SaveError m_product'; }
    return null;
  }
  // MResource.beforeDelete :241-253 - the product goes with it (reference removed first, MProduct.beforeDelete refuses a linked resource product)
  function resourceBeforeDelete(trx, r) {
    var p = resourceProduct(trx, r.s_resource_id);
    if (p) { var d = ML.remove(trx, 'm_product', Object.assign({}, p, { s_resource_id: 0 })); if (d && d.ok === false) return d.error || 'DeleteError m_product'; }
    return null;
  }
  // MResourceType.beforeSave :128-146
  function resourceTypeBefore(trx, r) {
    if (r.istimeslot === 'Y') {
      if (r.timeslotstart == null) return 'FillMandatory TimeSlotStart';                                                                   // FillMandatoryException(COLUMNNAME_TimeSlotStart)
      if (r.timeslotend == null) return 'FillMandatory TimeSlotEnd';
      if (String(r.timeslotstart) >= String(r.timeslotend)) return '@TimeSlotStart@ > @TimeSlotEnd@';
    }
    return null;
  }
  // MResourceType.afterSave :148-170 (not new): every product of its resources follows the type
  function resourceTypeAfterChange(trx, rt) {
    var res = trx.find('s_resource', { s_resourcetype_id: rt.s_resourcetype_id }, ['s_resource_id']);
    for (var i = 0; i < res.length; i++) {
      trx.find('m_product', { s_resource_id: res[i].s_resource_id }, ['m_product_id']).forEach(function (p) {
        var ch = productFromResourceType(p, rt); if (Object.keys(ch).length) ML.saveEx(trx, 'm_product', p, ch);
      });
    }
    return null;
  }

  // ── MWorkflow / MWFNode / MWFNodeNext / MPPProductPlanning (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §CP-WORKFLOW-SAVE) - W-WFSAVE ──
  // MWorkflow.beforeSave -> validate() :640-664: IsValid = a start node (+ DocValueLogic for a Document Value workflow); a Manufacturing workflow has no AD_Table
  function workflowBefore(trx, r) {
    var valid = Number(r.ad_wf_node_id || 0) !== 0 && !(r.workflowtype === 'V' && (r.docvaluelogic == null || String(r.docvaluelogic).length === 0));
    if (r.workflowtype === 'M') r.ad_table_id = null;                                                    // setAD_Table_ID(0)
    r.isvalid = valid ? 'Y' : 'N';
    return null;
  }
  // MWorkflow.afterSave :702-740 - new: the nodes in order are saved (a new row has none) and MWorkflowAccess(this, AD_Role_ID of the session) is saved
  function workflowAfterNew(trx, r) {
    var role = trx.env && trx.env.role;
    if (role == null) return null;
    if (trx.find('ad_workflow_access', { ad_workflow_id: r.ad_workflow_id, ad_role_id: role }).length) return null;
    ML.newRecord(trx, 'ad_workflow_access', { ad_client_id: r.ad_client_id, ad_org_id: 0, ad_workflow_id: r.ad_workflow_id, ad_role_id: role, isreadwrite: 'Y', isactive: 'Y' }).saveEx();   // MWorkflowAccess(MWorkflow, int) :82-90
    return null;
  }
  // not new: IsActive / Name / Description changed -> the AD_Menu entries of the workflow follow
  function workflowAfterChange(trx, r, old) {
    if (!(changed(old, r, 'isactive') || changed(old, r, 'name') || changed(old, r, 'description'))) return null;
    trx.find('ad_menu', { ad_workflow_id: r.ad_workflow_id }).forEach(function (m) { ML.saveEx(trx, 'ad_menu', m, { isactive: r.isactive, name: r.name, description: r.description == null ? null : r.description }); });
    return null;
  }
  // MWFNode.beforeSave - the column each Action needs (log.saveError("FillMandatory", Msg.getElement(..)))
  var WFNODE_NEEDS = { P: 'AD_Process_ID', R: 'AD_Process_ID', T: 'AD_Task_ID', D: 'DocAction', M: 'R_MailText_ID', F: 'AD_Workflow_ID', C: 'AD_Column_ID', X: 'AD_Form_ID', W: 'AD_Window_ID', I: 'AD_InfoWindow_ID' };
  function wfNodeBefore(trx, r) {
    var a = r.action, need = WFNODE_NEEDS[a];
    if (a === 'V') {
      if (r.attributevalue == null) return '@FillMandatory@ @AttributeValue@';
      if (Number(r.ad_column_id || 0) > 0) trx.say('§MASTER-NOT-PORTED NP-6 MWFNode.beforeSave secure/advanced column access check node=' + r.ad_wf_node_id);
    } else if (need) {
      var v = r[need.toLowerCase()];
      if (need === 'DocAction' ? (v == null || String(v).length === 0) : Number(v || 0) === 0) return '@FillMandatory@ @' + need + '@';   // legacy shows "Fill mandatory fields: <element>"
    }
    return null;
  }
  // MWFNodeNext.beforeSave: SeqNo 0 -> COALESCE(MAX(SeqNo),0)+10 of the node
  function wfNodeNextBefore(trx, r) {
    if (Number(r.seqno || 0) === 0) { var mx = 0; trx.find('ad_wf_nodenext', { ad_wf_node_id: r.ad_wf_node_id }).forEach(function (x) { mx = Math.max(mx, Number(x.seqno || 0)); }); r.seqno = mx + 10; }
    return null;
  }
  // MPPProductPlanning.beforeSave :190-215
  function productPlanningBefore(trx, r) {
    if (r.order_policy == null) r.order_policy = 'LFL';                                                  // ORDER_POLICY_Lot_For_Lot
    var mn = Number(r.order_min || 0), mx = Number(r.order_max || 0);
    if (mn > 0 && mx > 0 && mn > mx) return '@Order_Min@ > @Order_Max@';                               // legacy shows "Minimum Order Qty > Maximum Order Qty"
    if (r.order_policy === 'POQ' && !(Number(r.order_period || 0) > 0)) return '@Order_Period@ <= 0';
    if (r.order_policy === 'FOQ' && !(Number(r.order_qty || 0) > 0)) return '@Order_Qty@ <= 0';
    return null;
  }

  // ── MPPProductBOMLine (org.adempiere.base/src/org/eevolution/model/MPPProductBOMLine.java; iD13 jar afterSave checked by javap = the same calls) ──
  //   bim-ootb prompts/mfg/LIBERO_MRP_SPEC.md "Prerequisite - Low Level" (claim L1): MRP walks M_Product.LowLevel, which legacy keeps HERE.
  function bomLineQty(r) { return r.isqtypercentage === 'Y' ? Number(r.qtybatch || 0) / 100 : Number(r.qtybom || 0); }   // getQty(false) :343-370 (scrap excluded)
  function bomLineBefore(trx, r) {
    if (r.componenttype === 'CP' && bomLineQty(r) >= 0) return '@Qty@ > 0';                                   // :227-231 co-product qty must be negative
    if (!(Number(r.line) > 0)) {                                                                               // :233-240 Line# = MAX(Line)+10 of the BOM
      var ls = trx.find('pp_product_bomline', { pp_product_bom_id: r.pp_product_bom_id });
      r.line = ls.reduce(function (m, l) { return Math.max(m, Number(l.line) || 0); }, 0) + 10;
    }
    return null;
  }
  function bomDefault(trx, productId) {   // MPPProductBOM.getDefault :155-185: BOMUse A, BOMType A, active, this client; org>0: AD_Org_ID IN (0,org) ORDER BY AD_Org_ID DESC; else exactly one
    var org = Number(trx.env.org) || 0;
    var list = trx.find('pp_product_bom', { m_product_id: productId }).filter(function (b) {
      return b.bomuse === 'A' && b.bomtype === 'A' && b.isactive !== 'N' && same(b.ad_client_id, trx.env.client) && (!(org > 0) || Number(b.ad_org_id || 0) === 0 || Number(b.ad_org_id) === org); });
    if (org > 0) list.sort(function (a, b) { return Number(b.ad_org_id || 0) - Number(a.ad_org_id || 0); });
    return list.length && (org > 0 || list.length === 1) ? list[0] : null;
  }
  function bomLineAfterSave(trx, r, old) {
    var isNew = !old, bom = trx.get('pp_product_bom', r.pp_product_bom_id); if (!bom) return null;
    var parent = trx.get('m_product', bom.m_product_id), comp = trx.get('m_product', r.m_product_id);
    var lowlevel = parent && Number(parent.lowlevel) > 0 ? Number(parent.lowlevel) + 1 : 1;                    // getLowLevel :179-187
    if (comp && lowlevel > Number(comp.lowlevel || 0)) {                                                       // :251-258
      var was = Number(comp.lowlevel || 0), sv = ML.save(trx, 'm_product', comp, { lowlevel: lowlevel }); if (!sv.ok) return sv.error || 'SaveError m_product';
      trx.say('§BOMLINE-LOWLEVEL product=' + comp.m_product_id + ' ' + was + '->' + lowlevel + ' (parent ' + bom.m_product_id + ' level ' + Number(parent && parent.lowlevel || 0) + ')');
    }
    parent = trx.get('m_product', bom.m_product_id);
    if (parent && parent.isverified === 'Y') {                                                                 // :260-292 reset IsVerified of the parent
      var def = bomDefault(trx, parent.m_product_id);
      if (def && same(def.pp_product_bom_id, bom.pp_product_bom_id)) {
        var active = r.isactive !== 'N';
        if (isNew || changed(old, r, 'm_product_id') || (changed(old, r, 'isactive') && active)) {
          var s1 = ML.save(trx, 'm_product', parent, { isverified: 'N' }); if (!s1.ok) return s1.error || 'SaveError m_product';
        } else if (changed(old, r, 'isactive') && !active) {
          var others = trx.find('pp_product_bomline', { pp_product_bom_id: bom.pp_product_bom_id }).filter(function (l) { return !same(l.pp_product_bomline_id, r.pp_product_bomline_id) && l.isactive !== 'N'; });
          if (!others.length) { var s2 = ML.save(trx, 'm_product', parent, { isverified: 'N' }); if (!s2.ok) return s2.error || 'SaveError m_product'; }
        }
      }
    }
    return null;
  }

  function install(registry) {
    Object.keys(registry).forEach(function (table) {
      var spec = registry[table], impl = {};
      if (spec.init) impl.initialDefaults = spec.init;
      if (spec.before) impl.beforeSave = function (trx, rec, isNew, old) { return spec.before(trx, rec, isNew, old) || null; };
      if (spec.afterNew || spec.afterChange) impl.afterSave = function (trx, row, isNew, old) {
        var steps = isNew ? spec.afterNew || [] : spec.afterChange || [];
        for (var i = 0; i < steps.length; i++) { var e = steps[i](trx, row, old); if (typeof e === 'string') return e; }
        return null;
      };
      if (spec.beforeDelete) impl.beforeDelete = function (trx, row) { return spec.beforeDelete(trx, row) || null; };   // PO.delete -> beforeDelete (model_layer _remove :539)
      if (spec.afterDelete) impl.afterDelete = function (trx, row) {
        for (var j = 0; j < spec.afterDelete.length; j++) { var e = spec.afterDelete[j](trx, row); if (typeof e === 'string') return e; }
        return null;
      };
      ML.registerModel(table, impl);
    });
    return Object.keys(registry);
  }
  var installed = install(MASTER);

  return { MASTER: MASTER, install: install, installed: installed, updateAccessRecords: updateAccessRecords, roleAfterNew: roleAfterNew, paymentTermValidate: paymentTermValidate, insertAccounting: insertAccounting, insertTree: insertTree, mcostCreate: mcostCreate, clientAcctSchemas: clientAcctSchemas };
});
