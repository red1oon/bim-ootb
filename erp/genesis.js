// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
'use strict';
/**
 * genesis.js — Layer-1 GENESIS WF (SYSTEM_ADMIN_LANE.md §5 Layer 1). Witness: W-GENESIS-MINIMAL.
 *
 * SPEC (the contract; spec-first):
 *   The Initial Client Setup (iDempiere `InitialClientSetup` → `MSetup`, distilled in SYSTEM_ADMIN_LANE §1)
 *   re-expressed as an OP-LOGGED birth: a tenant is BORN by appending an ordered, hash-chained list of signed
 *   CREATE-op groups (G1..G6), which FOLD into a fresh tenant DB. "Minimal" = minimal INPUT (default CoA, ~3
 *   fields) — NOT a stripped OUTPUT: G3 folds iDempiere's full default chart of accounts.
 *
 *   birthTenant(input) -> { input, groups:[{seq,label,ops:[{op:'CREATE',table,row}],parent,tip}], tip, refs }
 *     input = { clientName, currencyId, currencyPrecision, adminUser, dateAcct, countryId?, regionId?, city? }
 *     Each group's tip = sha256(parent.tip + JSON(ops)) — op-log = git-for-data (replay/branch/reverse).
 *   foldGenesis(groups, db) -> apply every CREATE op into `db` (better-sqlite3 OR sql.js facade); schema inferred.
 *   signHead(groups) -> ECDSA-sign the head tip (the signed genesis bundle). [async; webcrypto, node + browser]
 *
 *   ACCEPTANCE (W-GENESIS-MINIMAL): a born tenant can CREATE -> COMPLETE -> POST one sales invoice whose GL ==
 *   the iDempiere oracle to the cent (DR 12110 Receivable / CR 41000 Revenue / CR 21610 Tax-due, balanced),
 *   posted via the REAL poster (model_post: ModelPost.previewFacts on a never-committed Trx — the seam the Posting-Preview uses)
 *   over a posting db built from the GENERATED dictionary subset genesis_dict.js (bim-compiler prompts/SQLiteIDEMPIERE.md §POSTING-PARITY 5g,
 *   W-GENESIS-REAL-POSTER) — consume the seam, never fork a verb.
 *
 * ISOMORPHIC (node + browser, ONE code path): no fs/path; seeds via genesis_seed (require | global.GenesisSeed);
 *   sha256 = an embedded SYNC implementation (the witness recomputes every tip with node's crypto and asserts
 *   equality → that check PROVES the embedded sha256 == node's over the real payloads); signing via webcrypto.
 *
 * NON-INVENT: chart + default-account wiring from genesis_seed (311 real accounts / 73 real col→value maps,
 *   extracted from idempiere_test, incl. c_receivable_acct->12110 / p_revenue_acct->41000 / t_due_acct->21610).
 *   No Date.now / no Math.random — ids are a deterministic monotonic counter; dateAcct is an explicit input.
 *
 * SEPARATION (SYSTEM_ADMIN_LANE §4): this module ONLY composes CREATE ops. It never re-implements a write/commit
 *   verb (CRUD/Process sessions own those) nor the posting fold (doc_poster). It produces the rows those read.
 */
(function (global) {

  var SEED = (typeof require === 'function') ? require('./genesis_seed.js') : global.GenesisSeed;

  // ── embedded SYNC sha256 (ASCII payload → hex). One isomorphic code path; cross-checked by the witness. ─────
  function sha256(ascii) {
    function rr(v, n) { return (v >>> n) | (v << (32 - n)); }
    var maxWord = Math.pow(2, 32), result = '', words = [], bitLen = ascii.length * 8, i, j;
    var hash = sha256.h = sha256.h || [], k = sha256.k = sha256.k || [], pc = k.length, comp = {};
    for (var cand = 2; pc < 64; cand++) {
      if (!comp[cand]) {
        for (i = 0; i < 313; i += cand) comp[i] = cand;
        hash[pc] = (Math.pow(cand, .5) * maxWord) | 0;
        k[pc++] = (Math.pow(cand, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) {
      j = ascii.charCodeAt(i);
      if (j >> 8) return null;                                   // non-ASCII → caller/witness sees the break
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = (bitLen / maxWord) | 0;
    words[words.length] = bitLen;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), oldHash = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] +
            (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash);
        hash[4] = (hash[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) {
      var b = (hash[i] >> (j * 8)) & 255;
      result += ((b < 16) ? 0 : '') + b.toString(16);
    }
    return result;
  }

  function IdGen(base) { this.n = base || 1000000; }
  IdGen.prototype.next = function () { return ++this.n; };

  // ── the WF builder ───────────────────────────────────────────────────────────────────────────────────────
  function birthTenant(input) {
    input = input || {};
    var clientName = input.clientName || 'NewCo';
    var ccyId = input.currencyId != null ? input.currencyId : 100;          // USD
    var ccyPrec = input.currencyPrecision != null ? input.currencyPrecision : 2;
    var adminUser = input.adminUser || 'admin';
    var dateAcct = input.dateAcct || '2024-01-15';                          // explicit, not Date.now
    var ccyIso = input.currencyIso || 'USD';                                 // FS-3: names the schema (MAcctSchema :262)
    // FS-12 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2j — Witness: W-ERP-FIRST-SETUP S15b): MSetup.createEntities
    // takes the country (process 53161 param C_Country_ID, default = the en_US country 100). Headless callers that give
    // none keep the pre-FS-12 tax-category name ('Standard'); a given country follows MSetup.java:1233.
    var countryId = input.countryId != null ? Number(input.countryId) : 100;
    var regionId = input.regionId != null ? Number(input.regionId) : null, city = input.city || null;

    var id = new IdGen(1000000), groups = [], parent = '0'.repeat(64);
    function group(label, ops) { groups.push({ seq: groups.length + 1, label: label, ops: ops }); }   // hashed in order at the end (sealGroups)
    function sealGroups() { groups.forEach(function (g) { g.parent = parent; g.tip = sha256(parent + JSON.stringify(g.ops)); parent = g.tip; }); }
    // FIX-A (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2 — Witness: W-ERP-FIRST-SETUP S08/S09).
    // Every setup row iDempiere writes carries AD_Org_ID; unless the model gives it an org it is 0 ('*'):
    // MSetup.java:179 m_stdValues = AD_Client_ID + ",0,'Y',..." and bpg/bp/pc/tax/product/pl/plv.setAD_Org_ID(0)
    // (MSetup.java:1173,1184,1215,1253,1263,1334,1349). A born row with NO org was dropped by every window's
    // session clause AD_Org_ID IN (0,<org>) (idempiere.html:1836) — the tenant's own masters were invisible.
    function create(table, row) {
      if (row.ad_org_id === undefined) row.ad_org_id = 0;
      return { op: 'CREATE', table: table, row: row };
    }

    // ── G1 IDENTITY ─────────────────────────────────────────────────────────────────────────────────────────
    var clientId = id.next(), orgId = id.next();
    var roleAdminId = id.next(), roleUserId = id.next(), userId = id.next();
    var adminUserOp = null;
    var locOrgId = id.next();                                                 // FS-12: MSetup.java:1286-1292 org location
    group('G1 identity', [
      create('ad_client', { ad_client_id: clientId, name: clientName, value: clientName }),
      // FIX-A: MOrg.java:146 setIsSummary(false) — AD_Val_Rule 130 (AD_Org.IsSummary='N') hid a NULL.
      create('ad_org', { ad_org_id: orgId, ad_client_id: clientId, name: clientName + ' HQ', value: 'HQ', issummary: 'N' }),
      // FS-12: MSetup.java:258 admin = USERLEVEL_ClientPlusOrganization ' CO' (X_AD_Role.java:1336); the user role keeps
      // MRole.setInitialDefaults USERLEVEL_Organization '  O' (MRole.java:339). Were '  C' / '   O' — not iDempiere values:
      // ad_access.canView reads char 1 = C, char 2 = O, so '  C' could not write any Client+Org (AccessLevel 3) table
      // (§CRUD-GATE … reason=wrong-accesslevel on M_PriceList update, measured).
      create('ad_role', { ad_role_id: roleAdminId, ad_client_id: clientId, name: clientName + ' Admin', userlevel: ' CO' }),
      create('ad_role', { ad_role_id: roleUserId, ad_client_id: clientId, name: clientName + ' User', userlevel: '  O' }),
      adminUserOp = create('ad_user', { ad_user_id: userId, ad_client_id: clientId, name: adminUser }),   // c_bpartner_id set by G8 (MSetup.java:1410 UPDATE AD_User SET C_BPartner_ID)
      create('ad_user_roles', { ad_user_id: userId, ad_role_id: roleAdminId, ad_client_id: clientId }),
      // FS-12: MSetup.java:1286-1292 — an MLocation(country, region, city) and UPDATE AD_OrgInfo SET C_Location_ID (Tax.get's bill-from).
      // The row's table is AD_OrgInfo (MOrgInfo); it was emitted as 'ad_org_info', which no resident schema carries, so
      // mergeGenesisInto skipped it (honest skip) — a born org had NO AD_OrgInfo row at all (Tax.get: TaxCriteriaNotFound).
      create('c_location', { c_location_id: locOrgId, ad_client_id: clientId, c_country_id: countryId, c_region_id: regionId, city: city }),
      create('ad_orginfo', { ad_org_id: orgId, ad_client_id: clientId, c_location_id: locOrgId, duns: '?', taxid: '?' })   // MOrgInfo.java:145-146 (the ctor MOrg.afterSave goes through)
    ]);

    // ── G2 CALENDAR + YEAR + 12 PERIODS — FS-2 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2g — Witness:
    //    W-ERP-FIRST-SETUP S06). MSetup.java:473-485 → MCalendar.createYear (MCalendar.java:193-202) → MYear of the
    //    setup's year → createStdPeriods (MYear.java:209-283): month 0..11, name MMM-yy, 1st .. last day, PeriodNo
    //    month+1 (MPeriod.java:564-574). The year comes from the explicit dateAcct input (genesis stays clock-free). ──
    var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var calId = id.next(), yearId = id.next(), year = dateAcct.slice(0, 4), yy = year.slice(2), periodId = null;
    var g2 = [
      create('c_calendar', { c_calendar_id: calId, ad_client_id: clientId, name: clientName + ' Calendar' }),
      create('c_year', { c_year_id: yearId, c_calendar_id: calId, ad_client_id: clientId, fiscalyear: year })
    ];
    var leap = (Number(year) % 4 === 0 && Number(year) % 100 !== 0) || Number(year) % 400 === 0;
    var DAYS = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    for (var m = 0; m < 12; m++) {
      var pid = id.next(), mm = (m < 9 ? '0' : '') + (m + 1);
      if (dateAcct.slice(5, 7) === mm) periodId = pid;                      // refs.periodId = the period of dateAcct
      g2.push(create('c_period', { c_period_id: pid, c_year_id: yearId, ad_client_id: clientId, name: MON[m] + '-' + yy,
        periodno: m + 1, startdate: year + '-' + mm + '-01', enddate: year + '-' + mm + '-' + DAYS[m], periodtype: 'S' }));
    }
    group('G2 calendar', g2);

    // ── G3 CHART (fold iDempiere's full default CoA — the data-bearing step) ─────────────────────────────────
    // FS-18 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2p — Witness: W-ERP-FIRST-SETUP S05b): input.coa = a parsed
    // CoA file (parseCoA) → its distinct Values are the chart and its key map wires the defaults; every input.requiredKeys
    // column the file does not define throws 'Account not defined: KEY' (MSetup.java:911-919) BEFORE any op exists.
    var customCoa = input.coa && input.coa.accounts && input.coa.accounts.length ? input.coa : null;
    if (customCoa) {
      (input.requiredKeys || []).forEach(function (k) {
        if (customCoa.keyToValue[String(k).toUpperCase()] == null) throw new Error('Account not defined: ' + String(k).toUpperCase());
      });
    }
    var elementId = id.next(), coa = customCoa ? customCoa.accounts : SEED.coa, evByValue = {};
    var elementRow = { c_element_id: elementId, ad_client_id: clientId, name: 'Account', elementtype: 'A', isnaturalaccount: 'Y' };   // MElement.java:95 IsNaturalAccount = (ElementType == A)   // ad_tree_id = the Element Value tree, set in G7 (MSetup.java:491-492)
    var g3 = [create('c_element', elementRow)];
    coa.forEach(function (a) {
      var evId = id.next(); evByValue[a.value] = evId;
      var row = { c_elementvalue_id: evId, c_element_id: elementId, ad_client_id: clientId,
        value: a.value, name: a.name, accounttype: a.accounttype, accountsign: a.accountsign, issummary: a.issummary || 'N' };
      if (customCoa) { row.description = a.description || null; row.isdoccontrolled = a.isdoccontrolled || 'N'; }
      g3.push(create('c_elementvalue', row));
    });
    group('G3 chart', g3);

    // ── G4 ACCTSCHEMA + default-account wiring (DERIVE: col -> validcombination -> elementvalue) ──────────────
    var asId = id.next();
    var asRow = { c_acctschema_id: asId, ad_client_id: clientId, name: clientName + ' US/' + ccyIso, c_currency_id: ccyId, c_element_id: elementId };   // m_costtype_id set in G7
    var g4 = [create('c_acctschema', asRow)];
    // MSetup.java:556-660 "Create AccountingSchema Elements (Structure)" — one C_AcctSchema_Element per AD_Ref_List 181 value the setup enables: OO (mandatory, balanced, SeqNo 10,
    //   Org_ID = the born org :649-655), AC (mandatory, SeqNo 20, C_Element_ID + C_ElementValue_ID = the chart's DEFAULT_ACCT account :656-664), PR (30) and BP (40) optional.
    //   Legacy pilot oracle (idempiere_pilot, AD_Client_ID=1000000, Initial Client Setup 2026-10-12): exactly OO, AC, PR, BP — Project / Campaign / Sales Region / Activity not enabled.
    //   Names = AD_Ref_List 181 (base language). Without these rows nothing can resolve an account THROUGH the schema: ImportGLJournal.java:398-408 joins
    //   C_AcctSchema_Element (ElementType AC) and answered "Invalid Account" for every row of a born tenant (bim-compiler prompts/MIGRATE_INSTALL_TENANT.md §E3C-SPEC, W-SCHEMA-ELEMENTS).
    var defAcctValue = customCoa ? customCoa.keyToValue.DEFAULT_ACCT : (SEED.coa.filter(function (a) { return a.name === 'Default account'; })[0] || {}).value;   // AccountingUS.csv: DEFAULT_ACCT = 79100
    [['OO', 'Organization', 10, 'Y', 'Y'], ['AC', 'Account', 20, 'Y', 'N'], ['PR', 'Product', 30, 'N', 'N'], ['BP', 'BPartner', 40, 'N', 'N']].forEach(function (e) {
      var row = { c_acctschema_element_id: id.next(), ad_client_id: clientId, c_acctschema_id: asId, elementtype: e[0], name: e[1], seqno: e[2], ismandatory: e[3], isbalanced: e[4] };
      if (e[0] === 'OO') row.org_id = orgId;
      if (e[0] === 'AC') { row.c_element_id = elementId; if (evByValue[defAcctValue] != null) row.c_elementvalue_id = evByValue[defAcctValue]; }
      g4.push(create('c_acctschema_element', row));
    });
    var GLMAP = SEED.acctMapGL || {};                                       // FS-18: C_AcctSchema_GL's account columns
    var map = {}, vcByColumn = {};
    Object.keys(SEED.acctMap).forEach(function (c) { map[c] = SEED.acctMap[c]; });
    Object.keys(GLMAP).forEach(function (c) { map[c] = GLMAP[c]; });
    if (customCoa) {                                                         // FS-18: the file's key map (lower-case column → Value)
      map = {};
      Object.keys(customCoa.keyToValue).forEach(function (k) {
        var col = k.toLowerCase();
        if (SEED.acctMap[col] !== undefined || GLMAP[col] !== undefined || (input.requiredKeys || []).some(function (r) { return String(r).toLowerCase() === col; })) map[col] = customCoa.keyToValue[k];
      });
    }
    Object.keys(map).forEach(function (col) {
      var evId = evByValue[map[col]];
      if (evId == null) return;                                            // value not in CoA -> skip (honest)
      var vcId = id.next(); vcByColumn[col] = vcId;
      // IsFullyQualified: MAccount.setValueDescription :843 — every mandatory schema element is set (Org 0 + Account; pilot oracle 53/53 'Y')
      g4.push(create('c_validcombination', { c_validcombination_id: vcId, ad_client_id: clientId,
        c_acctschema_id: asId, account_id: evId, isfullyqualified: 'Y' }));
    });
    // MSetup.createAccountingRecord :877-893 sets every Yes-No column of the record TRUE (C_AcctSchema_GL: UseCurrencyBalancing, UseSuspenseBalancing, UseSuspenseError - the dictionary's
    //   ref-20 columns; C_AcctSchema_Default has none)
    var defRow = { c_acctschema_id: asId, ad_client_id: clientId }, glRow = { c_acctschema_id: asId, ad_client_id: clientId, usecurrencybalancing: 'Y', usesuspensebalancing: 'Y', usesuspenseerror: 'Y' }, nGl = 0;
    Object.keys(vcByColumn).forEach(function (col) { if (GLMAP[col] !== undefined) { glRow[col] = vcByColumn[col]; nGl++; } else defRow[col] = vcByColumn[col]; });
    g4.push(create('c_acctschema_default', defRow));
    // FS-18: MSetup.java:683 createAccountingRecord(C_AcctSchema_GL) — the GL row was never born (its 7 account columns were absent).
    if (nGl) g4.push(create('c_acctschema_gl', glRow));
    group('G4 acctschema', g4);

    // ── G5 GL CATEGORIES + DOCTYPES — FS-1 doctypes (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2c —
    //    Witness: W-ERP-FIRST-SETUP S07/S15). The iDempiere MSetup set, as data, in MSetup's own order:
    //    GL categories MSetup.java:696-707; doc types = the createDocType(...) calls MSetup.java:710-831. ───────
    var g5 = [], glByKey = {}, dtByKey = {}, doctypes = {};
    [ // [key, name, CategoryType, IsDefault]                                     MSetup.java:696-707
      ['STD', 'Standard', 'M', 'Y'], ['NONE', 'None', 'D', 'N'], ['GL', 'Manual', 'M', 'N'],
      ['ARI', 'AR Invoice', 'D', 'N'], ['ARR', 'AR Receipt', 'D', 'N'], ['MM', 'Material Management', 'D', 'N'],
      ['API', 'AP Invoice', 'D', 'N'], ['APP', 'AP Payment', 'D', 'N'], ['CASH', 'Cash/Payments', 'D', 'N'],
      ['MFG', 'Manufacturing', 'D', 'N'], ['DIST', 'Distribution', 'D', 'N'], ['PAY', 'Payroll', 'D', 'N']
    ].forEach(function (c, gi) {
      var gid = glByKey[c[0]] = id.next();
      // Value: MSetup sets none, so PO.saveNew numbers it from the table sequence (PO.java:3594), start 1000000 in creation order (pilot oracle: 1000000, 1000001, ...)
      g5.push(create('gl_category', { gl_category_id: gid, ad_client_id: clientId, value: String(1000000 + gi), name: c[1], categorytype: c[2], isdefault: c[3] }));
    });
    // [key, Name, PrintName (Msg.getElement → AD_Element Name / PO_Name; '' → defaults to Name), DocBaseType,
    //  DocSubType, shipment key, invoice key, StartNo, GL key, isReturnTrx]                 MSetup.java:710-831
    [
      ['GLJ', 'GL Journal', 'Journal', 'GLJ', null, 0, 0, 1000, 'GL', false],
      [0, 'GL Journal Batch', 'Journal Batch', 'GLJ', null, 0, 0, 100, 'GL', false],
      ['I', 'AR Invoice', 'Invoice', 'ARI', null, 0, 0, 100000, 'ARI', false],
      ['II', 'AR Invoice Indirect', 'Invoice', 'ARI', null, 0, 0, 150000, 'ARI', false],
      ['IC', 'AR Credit Memo', 'Credit Memo', 'ARC', null, 0, 0, 170000, 'ARI', false],   // AD_Message absent: seed C_DocType 118 PrintName
      [0, 'AP Invoice', 'Invoice', 'API', null, 0, 0, 0, 'API', false],
      ['IPC', 'AP CreditMemo', 'Credit Memo', 'APC', null, 0, 0, 0, 'API', false],
      [0, 'Match Invoice', 'Match Invoice', 'MXI', null, 0, 0, 390000, 'API', false],
      [0, 'AR Receipt', 'Payment', 'ARR', null, 0, 0, 0, 'ARR', false],
      [0, 'AP Payment', 'Payment', 'APP', null, 0, 0, 0, 'APP', false],
      [0, 'Allocation', 'Allocation', 'CMA', null, 0, 0, 490000, 'CASH', false],
      ['S', 'MM Shipment', 'Delivery Note', 'MMS', null, 0, 0, 500000, 'MM', false],
      ['SI', 'MM Shipment Indirect', 'Delivery Note', 'MMS', null, 0, 0, 550000, 'MM', false],
      ['VRM', 'MM Vendor Return', 'Vendor Return', 'MMS', null, 0, 0, 590000, 'MM', true],
      [0, 'MM Receipt', 'Vendor Delivery', 'MMR', null, 0, 0, 0, 'MM', false],
      ['RM', 'MM Customer Return', 'Customer Return', 'MMR', null, 0, 0, 570000, 'MM', true],
      [0, 'Purchase Order', 'Purchase Order', 'POO', null, 0, 0, 800000, 'NONE', false],
      [0, 'Match PO', 'Match PO', 'MXP', null, 0, 0, 890000, 'NONE', false],
      [0, 'Purchase Requisition', 'Requisition', 'POR', null, 0, 0, 900000, 'NONE', false],
      [0, 'Vendor Return Material', 'Vendor Return Material Authorization', 'POO', 'RM', 'VRM', 'IPC', 990000, 'MM', false],
      [0, 'Bank Statement', '', 'CMB', null, 0, 0, 700000, 'CASH', false],   // MSetup asks element "C_BankStatemet_ID" (sic) → ''
      [0, 'Cash Journal', 'Cash Journal', 'CMC', null, 0, 0, 750000, 'CASH', false],
      [0, 'Material Movement', 'Inventory Move', 'MMM', null, 0, 0, 610000, 'MM', false],
      [0, 'Physical Inventory', 'Phys.Inventory', 'MMI', 'PI', 0, 0, 620000, 'MM', false],
      [0, 'Material Production', 'Production', 'MMP', null, 0, 0, 630000, 'MM', false],
      [0, 'Project Issue', 'Project Issue', 'PJI', null, 0, 0, 640000, 'MM', false],
      [0, 'Internal Use Inventory', 'Internal Use Inventory', 'MMI', 'IU', 0, 0, 650000, 'MM', false],
      [0, 'Cost Adjustment', 'Cost Adjustment', 'MMI', 'CA', 0, 0, 660000, 'MM', false],
      [0, 'Binding offer', 'Quotation', 'SOO', 'OB', 0, 0, 10000, 'NONE', false],
      [0, 'Non binding offer', 'Proposal', 'SOO', 'ON', 0, 0, 20000, 'NONE', false],
      [0, 'Prepay Order', 'Prepay Order', 'SOO', 'PR', 'S', 'I', 30000, 'NONE', false],
      [0, 'Customer Return Material', 'Customer Return Material Authorization', 'SOO', 'RM', 'RM', 'IC', 30000, 'NONE', false],
      [0, 'Standard Order', 'Order Confirmation', 'SOO', 'SO', 'S', 'I', 50000, 'NONE', false],
      [0, 'Credit Order', 'Order Confirmation', 'SOO', 'WI', 'SI', 'I', 60000, 'NONE', false],
      [0, 'Warehouse Order', 'Order Confirmation', 'SOO', 'WP', 'S', 'I', 70000, 'NONE', false],
      [0, 'Manufacturing Order', 'Manufacturing Order', 'MOP', null, 0, 0, 80000, 'MFG', false],
      [0, 'Manufacturing Cost Collector', 'Cost Collector', 'MCC', null, 0, 0, 81000, 'MFG', false],
      [0, 'Maintenance Order', 'Maintenance Order', 'MOF', null, 0, 0, 86000, 'MFG', false],
      [0, 'Quality Order', 'Quality Order', 'MQO', null, 0, 0, 87000, 'MFG', false],
      [0, 'Distribution Order', 'Distribution Order', 'DOO', null, 0, 0, 88000, 'DIST', false],
      [0, 'Payroll', 'Payroll', 'HRP', null, 0, 0, 90000, 'PAY', false],
      [0, 'POS Order', 'Order Confirmation', 'SOO', 'WR', 'SI', 'II', 80000, 'NONE', false]
    ].forEach(function (d) {
      var name = d[1], base = d[3], sub = d[4], startNo = d[7], seq = null;
      if (startNo !== 0) {                                   // createDocType :985-993 + MSequence.java:986-995,941-950
        seq = id.next();
        g5.push(create('ad_sequence', { ad_sequence_id: seq, ad_client_id: clientId, name: name, description: name,
          startno: startNo, currentnext: startNo, currentnextsys: Math.floor(startNo / 10), incrementno: 1,
          isautosequence: 'Y', istableid: 'N' }));
      }
      var dtId = id.next();
      if (d[0]) dtByKey[d[0]] = dtId;
      doctypes[name] = dtId;
      var isSO = base === 'SOO' || base === 'MMS' || base.indexOf('AR') === 0;   // MDocType.setIsSOTrx :244-250
      if (d[9]) isSO = !isSO;                                                       // isReturnTrx :1018-1019
      var row = { c_doctype_id: dtId, ad_client_id: clientId, name: name, printname: d[2] || name,
        docbasetype: base, issotrx: isSO ? 'Y' : 'N', gl_category_id: glByKey[d[8]],
        isdocnocontrolled: seq ? 'Y' : 'N', isdefault: 'N',
        // MDocType.beforeSave :340-348 (lists :310-320); Prepay keeps the X_ default 'N'
        isautogenerateinout: /^(WR|WI|WP)$/.test(sub) ? 'Y' : 'N', isautogenerateinvoice: /^(WR|WI)$/.test(sub) ? 'Y' : 'N' };
      if (seq) row.docnosequence_id = seq;
      if (sub) { if (base === 'MMI') row.docsubtypeinv = sub; else row.docsubtypeso = sub; }   // :999-1007
      if (d[5]) row.c_doctypeshipment_id = dtByKey[d[5]];
      if (d[6]) row.c_doctypeinvoice_id = dtByKey[d[6]];
      g5.push(create('c_doctype', row));
    });
    var dtAriId = doctypes['AR Invoice'];
    group('G5 doctypes', g5);

    // ── G5b PERIOD CONTROLS — MSetup.createAccounting runs org.compiere.process.DocumentTypeVerify as its last step
    //    (MSetup.java:853-858) → createPeriodControls (DocumentTypeVerify.java:130-197): one C_PeriodControl per
    //    period × DISTINCT DocBaseType of the client's doc types. The periods (G2, MSetup.java:486) exist BEFORE the doc
    //    types (:710), so MPeriod.afterSave (MPeriod.java:849-871) finds none; this pass is what gives a born tenant its
    //    controls. Row = MPeriodControl(period, DocBaseType) (MPeriodControl.java:71-77) + initial defaults PeriodAction
    //    'N', PeriodStatus 'N' (:67-70; filled by the merge from model_initial_defaults). Witness: W-PERIOD-CONTROL. ──
    var g5b = [], seenBase = {}, baseTypes = [];
    g5.forEach(function (op) { if (op.table === 'c_doctype' && !seenBase[op.row.docbasetype]) { seenBase[op.row.docbasetype] = 1; baseTypes.push(op.row.docbasetype); } });
    g2.forEach(function (op) {
      if (op.table !== 'c_period') return;
      baseTypes.forEach(function (b) {
        g5b.push(create('c_periodcontrol', { c_periodcontrol_id: id.next(), c_period_id: op.row.c_period_id, ad_client_id: clientId, docbasetype: b, periodaction: 'N', periodstatus: 'N' }));
      });
    });
    group('G5b period controls', g5b);

    // ── G6 BASE OPS + default masters (each master emits its acct-mapping row from the schema default) ────────
    var whId = id.next(), locId = id.next(), plId = id.next(), plvId = id.next();
    var bpGroupId = id.next(), bpId = id.next(), pcatId = id.next(), prodId = id.next(), taxId = id.next();
    var taxCatId = id.next(), payTermId = id.next();                          // FS-4 (§FS2g)
    var locBpId = id.next(), bpLocId = id.next(), locWhId = id.next(), dsId = id.next(), ppId = id.next();   // FS-12 (§FS2j)
    var taxCatName = (input.countryId != null && countryId === 100) ? 'Sales Tax' : 'Standard';             // MSetup.java:1233
    group('G6 base ops', [
      // FS-12: MSetup.java:1298-1303 — the warehouse gets its own MLocation.
      create('c_location', { c_location_id: locWhId, ad_client_id: clientId, c_country_id: countryId, c_region_id: regionId, city: city }),
      // MSetup.java:1302-1304 wh.setValue(defaultName); wh.setName(defaultName) — defaultName = Msg 'Standard'
      create('m_warehouse', { m_warehouse_id: whId, ad_client_id: clientId, ad_org_id: orgId, value: 'Standard', name: 'Standard', c_location_id: locWhId }),
      // FIX-A: MLocator.java:290 setClientOrg(warehouse) — the locator takes its warehouse's org, not '*'.
      // MSetup.java:1310-1311 new MLocator(wh, defaultName) (MLocator.java ctor: setValue, setXYZ("0","0","0")) + setIsDefault(true)
      create('m_locator', { m_locator_id: locId, m_warehouse_id: whId, ad_client_id: clientId, ad_org_id: orgId, value: 'Standard', x: '0', y: '0', z: '0', isdefault: 'Y' }),
      // FS-12: MSetup.java:1333-1353 — IsDefault=Y; MPriceList.setInitialDefaults :243-249 (IsSOPriceList=N — the setup
      // list is NOT a sales list in iDempiere either; a Sales Order reaches it via Login.loadDefault #M_PriceList_ID);
      // a DiscountSchema 'P'; the version's ValidFrom = today (MPriceListVersion.setName :177-187 — here the explicit
      // dateAcct, which the wizard sets to today); MProductPrice(plv, product, 1, 1, 1) (:1355-1356).
      create('m_pricelist', { m_pricelist_id: plId, ad_client_id: clientId, name: 'Standard', c_currency_id: ccyId, isdefault: 'Y',
        issopricelist: 'N', enforcepricelimit: 'N', istaxincluded: 'N', priceprecision: 2 }),
      // ValidFrom: MDiscountSchema.beforeSave :433-434 sets today when empty (here the explicit dateAcct, the wizard's today)
      create('m_discountschema', { m_discountschema_id: dsId, ad_client_id: clientId, name: 'Standard', discounttype: 'P', validfrom: dateAcct }),
      create('m_pricelist_version', { m_pricelist_version_id: plvId, m_pricelist_id: plId, ad_client_id: clientId, name: 'Std ' + year,
        validfrom: dateAcct, m_discountschema_id: dsId }),
      // MSetup.java:1172-1176 — the Standard group is the client's DEFAULT (Value=Name=defaultName, setIsDefault(true)): MBPGroup.getDefault (MBPartner.getBPGroup :876-886) and
      //   Import Business Partner's default group (ImportBPartner.java:129-132) read it. Found by W-NINJA-MIGRATE (a born tenant had no IsDefault group).
      create('c_bp_group', { c_bp_group_id: bpGroupId, ad_client_id: clientId, value: 'Standard', name: 'Standard', isdefault: 'Y' }),
      // FIX-A: MBPartner.java:286 setInitialDefaults → setIsSummary(false) — AD_Val_Rule 230 hid a NULL.
      // MSetup.java:1184-1186 bp.setValue(defaultName); bp.setName(defaultName)
      create('c_bpartner', { c_bpartner_id: bpId, ad_client_id: clientId, c_bp_group_id: bpGroupId, value: 'Standard', name: 'Standard', iscustomer: 'Y', issummary: 'N' }),
      // FS-12: MSetup.java:1193-1198 — the Standard BP's location (X_C_BPartner_Location defaults Bill/Ship/PayFrom/RemitTo=Y,
      // MBPartnerLocation.java:93 Name '.'); without it MOrder.beforeSave setBPartner rejects the order (MOrder.java:772-774).
      create('c_location', { c_location_id: locBpId, ad_client_id: clientId, c_country_id: countryId, c_region_id: regionId, city: city }),
      create('c_bpartner_location', { c_bpartner_location_id: bpLocId, c_bpartner_id: bpId, c_location_id: locBpId, ad_client_id: clientId,
        name: '.', isbillto: 'Y', isshipto: 'Y', ispayfrom: 'Y', isremitto: 'Y' }),
      // MSetup.java:1167-1176 saves the BP group through PO.save -> MBPGroup.afterSave (new) insert_Accounting("C_BP_Group_Acct", "C_AcctSchema_Default"); the Standard BP (:1184-1190) -> MBPartner.afterSave (new)
      //   insert_Accounting("C_BP_Customer_Acct"/"C_BP_Vendor_Acct", "C_BP_Group_Acct") (MBPartner.java:989-990). Without the group row no partner added later got a receivable / liability account
      //   (model_master.js c_bpartner afterNew copies FROM c_bp_group_acct). poFill copies the Account columns from C_AcctSchema_Default. (W-MIGRATION-TRADE; bim-compiler MIGRATE_INSTALL_TENANT.md §TRADE-SPEC)
      create('c_bp_group_acct', { c_bp_group_id: bpGroupId, c_acctschema_id: asId, ad_client_id: clientId }),
      create('c_bp_customer_acct', { c_bpartner_id: bpId, c_acctschema_id: asId, ad_client_id: clientId, c_receivable_acct: vcByColumn['c_receivable_acct'] }),
      create('c_bp_vendor_acct', { c_bpartner_id: bpId, c_acctschema_id: asId, ad_client_id: clientId }),
      // MSetup.java:1215-1218 pc.setValue(defaultName); pc.setName(defaultName); pc.setIsDefault(true)
      create('m_product_category', { m_product_category_id: pcatId, ad_client_id: clientId, value: 'Standard', name: 'Standard', isdefault: 'Y' }),
      create('m_product_category_acct', { m_product_category_id: pcatId, c_acctschema_id: asId, ad_client_id: clientId, p_revenue_acct: vcByColumn['p_revenue_acct'] }),
      // FS-4: MSetup.java:1227-1236 one C_TaxCategory (no country input → Msg 'Standard'), IsDefault=Y; the setup tax is
      // made IN it (:1251) and the product uses it (:1263-1275). Rate stays 9 (W-GENESIS-MINIMAL oracle; MSetup's is 0).
      create('c_taxcategory', { c_taxcategory_id: taxCatId, ad_client_id: clientId, name: taxCatName, isdefault: 'Y' }),
      // FS-12: MSetup.java:1225,1263-1268 — Value=Name, C_UOM_ID=100 (EA); then its one price (1/1/1) in the setup version.
      create('m_product', { m_product_id: prodId, ad_client_id: clientId, m_product_category_id: pcatId, name: 'Standard Product', value: 'Standard Product',
        c_uom_id: 100, c_taxcategory_id: taxCatId,
        // FS-12: X_M_Product defaults (IsSummary=N … AD_Val_Rule 231 'M_Product (Trx)' hid a NULL) + MProduct.java:257 ProductType 'I'.
        issummary: 'N', issold: 'Y', ispurchased: 'Y', isstocked: 'Y', producttype: 'I' }),
      create('m_productprice', { m_productprice_id: ppId, m_pricelist_version_id: plvId, m_product_id: prodId, ad_client_id: clientId,
        pricelist: 1, pricestd: 1, pricelimit: 1 }),
      // ValidFrom: MTax.java:177 (the constructor MSetup.java:1252 goes through) sets 1990-01-01. C_Tax.ValidFrom is mandatory; a NULL here made Tax.getByCategory (a verbatim port) throw
      //   on `tax.getValidFrom().after(billDate)` for every order line of a born tenant, so no tax was derived (W-ERP-FIRST-SETUP S15b, found 2026-10-28).
      create('c_tax', { c_tax_id: taxId, ad_client_id: clientId, name: 'Standard', rate: 9, c_taxcategory_id: taxCatId, isdefault: 'Y', validfrom: '1990-01-01' }),
      // FS-4: MSetup.java:1418-1426 — the 'Immediate' term, every day/discount 0, IsDefault=Y.
      create('c_paymentterm', { c_paymentterm_id: payTermId, ad_client_id: clientId, value: 'Immediate', name: 'Immediate',
        netdays: 0, gracedays: 0, discountdays: 0, discount: 0, discountdays2: 0, discount2: 0, isdefault: 'Y',
        paymenttermusage: 'B' }),   // FS-12: MSetup's SQL INSERT omits it → the column default 'B' (AD_Column.DefaultValue); AD_Ref_Table 53383/53384 filter on it
      create('c_tax_acct', { c_tax_id: taxId, c_acctschema_id: asId, ad_client_id: clientId, t_due_acct: vcByColumn['t_due_acct'] })
    ]);

    // ── G7 CLIENT INFO + TREES (bim-compiler MIGRATE_INSTALL_TENANT.md §G1-SPEC — Witness: W-GENESIS-COMPLETE). MClient.setupClientInfo (MClient.java:372-485): one AD_Tree per
    //   active TreeType of AD_Ref_List 120 (input.treeTypes, read from the dictionary by the host: Genesis.treeTypesFrom) except Menu, Custom Table and User1-4 (:460-466), named
    //   client name + ' ' + the list name; MTree_Base.afterSave (:438-466) gives each a root node 0 (BP -> AD_TreeNodeBP, PR -> AD_TreeNodePR, else AD_TreeNode). The client info
    //   (MClientInfo ctor :192-210, AD_Tree_Menu_ID=10 HARDCODED :201) carries the tree ids; MSetup sets C_AcctSchema1_ID + C_Calendar_ID (:838-839) and C_BPartnerCashTrx_ID +
    //   M_ProductFreight_ID (:1317-1318). The account element uses the Element Value tree (MSetup.java:491-492). MAcctSchema.checkCosting (:581-587) makes the schema's cost type.
    //   Ids are taken AFTER G6's, so no earlier id moves.
    var NO_TREE = { MM: 1, TL: 1, U1: 1, U2: 1, U3: 1, U4: 1 }, treeIds = {}, g7 = [];
    (input.treeTypes || SEED.treeTypes || []).forEach(function (tt) {
      if (NO_TREE[tt[0]]) return;
      var tid = treeIds[tt[0]] = id.next();
      g7.push(create('ad_tree', { ad_tree_id: tid, ad_client_id: clientId, name: clientName + ' ' + tt[1], treetype: tt[0] }));
      g7.push(create(tt[0] === 'BP' ? 'ad_treenodebp' : tt[0] === 'PR' ? 'ad_treenodepr' : 'ad_treenode', { ad_tree_id: tid, node_id: 0, parent_id: null, seqno: 0, ad_client_id: clientId }));
    });
    if (treeIds.EV) elementRow.ad_tree_id = treeIds.EV;
    var costTypeId = id.next();
    g7.push(create('m_costtype', { m_costtype_id: costTypeId, ad_client_id: clientId, name: asRow.name }));
    asRow.m_costtype_id = costTypeId;
    // MAcctSchema.beforeSave -> checkCosting :577-600 -> MCostElement.getMaterialCostElement(po, CostingMethod) :56-85 get-or-create: the schema (MSetup.java:556-) makes the Material cost element of its
    //   CostingMethod ('S' Standard Costing). Without it MProduct.afterSave -> MCost.create (MCost.java:783-787) finds none, a product has no M_Cost and a shipment posts "No Costs" (W-MIGRATION-TRADE COST).
    g7.push(create('m_costelement', { m_costelement_id: id.next(), ad_client_id: clientId, ad_org_id: 0, name: 'Standard Costing', costelementtype: 'M', costingmethod: 'S' }));
    // IsDiscountLineAmt: the ctor's setIsDiscountLineAmt(false) wins over the column DEFAULT 'Y'
    g7.push(create('ad_clientinfo', { ad_client_id: clientId, isdiscountlineamt: 'N', ad_tree_menu_id: 10, ad_tree_org_id: treeIds.OO, ad_tree_bpartner_id: treeIds.BP, ad_tree_project_id: treeIds.PJ,
      ad_tree_salesregion_id: treeIds.SR, ad_tree_product_id: treeIds.PR, ad_tree_campaign_id: treeIds.MC, ad_tree_activity_id: treeIds.AY,
      c_acctschema1_id: asId, c_calendar_id: calId, c_bpartnercashtrx_id: bpId, m_productfreight_id: prodId }));
    group('G7 client info + trees', g7);
    // ── G8 SALES REP for the client admin (bim-compiler prompts/MIGRATE_INSTALL_TENANT.md §SALESREP-SPEC — Witness: W-GENESIS-SALESREP) ──
    //   MSetup.java:1388-1413: MBPartner(AD_Org 0, Value=Name=AD_User_Name, setBPGroup(bpg), IsEmployee, IsSalesRep) + MLocation(country, region, city) + MBPartnerLocation(bp),
    //   then UPDATE AD_User SET C_BPartner_ID. MBPartner.afterSave :989-990 insert_Accounting C_BP_Customer_Acct / C_BP_Vendor_Acct (from the group; poFill copies the schema
    //   default's Account columns, as for the Standard partner). Without it the admin is no Sales Rep: AD_Reference 286 (R_Request / C_Order SalesRep) offers nobody and a Request
    //   cannot be saved (SalesRep_ID NOT NULL in legacy). Ids are taken AFTER G7's, so no earlier id moves.
    var bpSrId = id.next(), locSrId = id.next(), bpLocSrId = id.next();
    group('G8 sales rep (admin)', [
      create('c_bpartner', { c_bpartner_id: bpSrId, ad_client_id: clientId, ad_org_id: 0, c_bp_group_id: bpGroupId, value: adminUser, name: adminUser, isemployee: 'Y', issalesrep: 'Y', issummary: 'N' }),
      create('c_location', { c_location_id: locSrId, ad_client_id: clientId, c_country_id: countryId, c_region_id: regionId, city: city }),
      create('c_bpartner_location', { c_bpartner_location_id: bpLocSrId, c_bpartner_id: bpSrId, c_location_id: locSrId, ad_client_id: clientId,
        name: '.', isbillto: 'Y', isshipto: 'Y', ispayfrom: 'Y', isremitto: 'Y' }),
      create('c_bp_customer_acct', { c_bpartner_id: bpSrId, c_acctschema_id: asId, ad_client_id: clientId, c_receivable_acct: vcByColumn['c_receivable_acct'] }),
      create('c_bp_vendor_acct', { c_bpartner_id: bpSrId, c_acctschema_id: asId, ad_client_id: clientId })
    ]);
    adminUserOp.row.c_bpartner_id = bpSrId;
    sealGroups();

    return {
      input: { clientName: clientName, currencyId: ccyId, currencyPrecision: ccyPrec, currencyIso: ccyIso, adminUser: adminUser, dateAcct: dateAcct, countryId: countryId },
      groups: groups, tip: parent, trees: treeIds,
      refs: { clientId: clientId, orgId: orgId, roleAdminId: roleAdminId, userId: userId, salesRepBpartnerId: bpSrId,
              acctSchemaId: asId, bpartnerId: bpId, productId: prodId, priceListId: plId, priceListVersionId: plvId, bpLocationId: bpLocId,
              taxId: taxId, taxCategoryId: taxCatId, paymentTermId: payTermId, doctypeAriId: dtAriId, doctypes: doctypes, warehouseId: whId, periodId: periodId,
              ev: evByValue, vc: vcByColumn }
    };
  }

  // ── parseCoA — NaturalAccountMap.parseLine (NaturalAccountMap.java:118-260), transcribed. FS-18 (§FS2p). ────────────
  //   Returns { accounts:[{value,name,description,accounttype,accountsign,isdoccontrolled,issummary}] (distinct Values, file order),
  //             keyToValue:{KEY: value}, lines, skipped }. Pure; no DB.
  function parseCoA(text) {
    var accounts = [], byValue = {}, keyToValue = {}, lines = 0, skipped = 0;
    String(text || '').split(/\r?\n/).forEach(function (line) {
      if (!line.trim().length) return;
      lines++;
      // fields with ',' are enclosed in " — the enclosed parts get their ',' replaced by ' ' (StringTokenizer on '"')
      var st = line.split('"').filter(function (x) { return x.length > 0; });   // StringTokenizer drops empty tokens
      if (!st.length) { skipped++; return; }
      var nl = st[0];
      for (var i = 1; i < st.length; i += 2) { nl += st[i].replace(/,/g, ' '); if (i + 1 < st.length) nl += st[i + 1]; }
      nl += ' ';
      nl = nl.split(',,').join(', ,'); nl = nl.split(',,').join(', ,');
      var t = nl.split(',').filter(function (x) { return x.length > 0; });
      if (t.length < 9) { skipped++; return; }
      var f = [];
      for (var j = 0; j < 8 && j < t.length; j++) { var v = t[j].trim(); if (v.charAt(0) === '[' && v.charAt(v.length - 1) === ']') { skipped++; return; } f.push(v); }
      var Value = f[0], Name = f[1], Description = f[2];
      var AccountType = f[3] && f[3].length ? f[3].charAt(0) : 'E', AccountSign = f[4] && f[4].length ? f[4].charAt(0) : 'N';
      var IsDoc = f[5] && f[5].length ? f[5].charAt(0) : 'N', IsSummary = f[6] && f[6].length ? f[6].charAt(0) : 'N', Key = f[7];
      if (!Value && !Name) { skipped++; return; }
      if (!Key) { skipped++; return; }                                       // Default Account blank → ignored
      if (Key !== 'SUMMARY' && IsSummary !== 'N') { skipped++; return; }
      var a = byValue[Value];
      if (!a) { a = byValue[Value] = { value: Value, name: Name, description: Description || null, accounttype: AccountType, accountsign: AccountSign,
        isdoccontrolled: IsDoc.toUpperCase() === 'Y' ? 'Y' : 'N', issummary: IsSummary.toUpperCase() === 'Y' ? 'Y' : 'N' }; accounts.push(a); }
      keyToValue[Key.toUpperCase()] = Value;
    });
    return { accounts: accounts, keyToValue: keyToValue, lines: lines, skipped: skipped };
  }

  // ── foldGenesis — apply CREATE ops into a fresh tenant DB (schema inferred from row keys) ───────────────────
  function foldGenesis(groups, db) {
    var cols = {};
    groups.forEach(function (g) { g.ops.forEach(function (o) {
      if (o.op !== 'CREATE') return;
      var s = cols[o.table] = cols[o.table] || {};
      Object.keys(o.row).forEach(function (k) { s[k] = true; });
    }); });
    Object.keys(cols).forEach(function (t) {
      db.prepare('CREATE TABLE IF NOT EXISTS ' + t + ' (' + Object.keys(cols[t]).join(', ') + ')').run();
    });
    var n = 0;
    groups.forEach(function (g) { g.ops.forEach(function (o) {
      if (o.op !== 'CREATE') return;
      var keys = Object.keys(o.row);
      db.prepare('INSERT INTO ' + o.table + ' (' + keys.join(',') + ') VALUES (' +
        keys.map(function (k) { return '@' + k; }).join(',') + ')').run(o.row);
      n++;
    }); });
    return n;
  }

  // ── rebandGenesis — make a born tenant RESIDENT-safe (GENESIS_RESIDENT_TENANT_SESSION §SPEC). W-GENESIS-RESIDENT ─
  //
  //   A born tenant mints every id from a fixed base (1_000_000) — so two tenants, or a tenant + the resident
  //   ad_seed, collide on PK/id values. Re-band offsets every genesis-minted *_id into a free per-client numeric
  //   band, exactly the convention the demo shards use (clientNum*100000; Odoo[12] → 12_50001, 12_00001, …).
  //
  //   NON-INVENT rule (deterministic, no Date/random):
  //     · idMap is built ONLY from the minted set — every distinct *_id value > genesisBase across all ops. Shared
  //       System references (currencyId=100, etc.) are < genesisBase, so they are never in the map → never remapped.
  //     · clientId          → newClientId (the small free AD_Client_ID; what listClients/scoping key on).
  //     · every other minted → newClientId*stride + (id - genesisBase)   (the high data band).
  //     · isactive:'Y' is injected into any row lacking it — SES.listClients (and most read-site queries) filter
  //       IsActive='Y'; a born row carries none, so without this the resident tenant is invisible. 'Y' is the
  //       canonical active flag every real iDempiere row carries (extract-the-default, not invent).
  //     · the hash chain is recomputed over the re-banded ops so the op-log still verifies (git-for-a-tenant).
  //   bundle = { groups, refs? } (born, optionally with an appended G7 sample-invoice group). Returns the same
  //   shape re-banded, plus { clientId, idMap }.
  // activeRow — a born row without IsActive is active (the merge target's DDL carries no DEFAULT): ONE rule for the install merge (rebandGenesis)
  //   and the page's own posting db (postSampleInvoice).
  function activeRow(row) { if (row.isactive == null) row.isactive = 'Y'; return row; }
  function rebandGenesis(bundle, opts) {
    opts = opts || {};
    var newClientId = opts.clientId;
    if (newClientId == null) throw new Error('rebandGenesis: opts.clientId required');
    var base = opts.genesisBase != null ? opts.genesisBase : 1000000;
    var stride = opts.stride != null ? opts.stride : 100000;
    var bandBase = newClientId * stride;
    var groups = bundle.groups || [];
    var clientId = bundle.refs ? bundle.refs.clientId : null;

    // collect the minted set, then build the value→value map
    var minted = {};
    groups.forEach(function (g) { (g.ops || []).forEach(function (o) {
      Object.keys(o.row || {}).forEach(function (k) {
        if (/_id$/i.test(k)) { var v = o.row[k]; if (typeof v === 'number' && v > base) minted[v] = true; }
      });
    }); });
    var map = {};
    Object.keys(minted).forEach(function (s) {
      var v = Number(s);
      map[v] = (v === clientId) ? newClientId : bandBase + (v - base);
    });

    // re-band the ops + inject isactive, rebuild the hash chain
    var parent = '0'.repeat(64), out = [];
    groups.forEach(function (g) {
      var ops = (g.ops || []).map(function (o) {
        var row = {};
        Object.keys(o.row || {}).forEach(function (k) {
          var v = o.row[k];
          // apply by VALUE-membership, not column name: account columns are *_acct (c_receivable_acct,
          // p_revenue_acct, t_due_acct) yet hold minted C_ValidCombination ids. The map holds ONLY genesis-minted
          // ids (all > base), and no genesis amount/rate is > base, so value-membership has no false positive.
          if (typeof v === 'number' && map[v] != null) v = map[v];
          row[k] = v;
        });
        return { op: o.op, table: o.table, row: activeRow(row) };
      });
      var tip = sha256(parent + JSON.stringify(ops));
      out.push({ seq: g.seq, label: g.label, ops: ops, parent: parent, tip: tip });
      parent = tip;
    });

    // re-band refs (so callers — the invoice post, the deep link — address the new ids)
    function rm(v) { return (typeof v === 'number' && map[v] != null) ? map[v] : v; }
    var refs = null;
    if (bundle.refs) {
      refs = { clientId: newClientId };
      Object.keys(bundle.refs).forEach(function (k) {
        var v = bundle.refs[k];
        if (k === 'clientId') return;
        if (v && typeof v === 'object') { var m = {}; Object.keys(v).forEach(function (kk) { m[kk] = rm(v[kk]); }); refs[k] = m; }
        else refs[k] = rm(v);
      });
    }
    return { input: bundle.input, groups: out, tip: parent, refs: refs, clientId: newClientId, idMap: map };
  }

  // ── mergeGenesisInto — merge re-banded CREATE ops into an EXISTING (resident) DB, never CREATE a table ────────
  //   The resident ad_seed already holds the System dictionary + other tenants; a born tenant SHARES it (client 0
  //   AD, client N data). So we INTERSECT each row with the resident table's real columns (case-insensitive — born
  //   rows are lowercase, resident tables CamelCase) and INSERT OR IGNORE (idempotent re-install). A table or column
  //   the resident schema does not carry is skipped, never synthesized (NON-INVENT). Mirrors installShard's merge.
  //   opts (§G1-SPEC, bim-compiler MIGRATE_INSTALL_TENANT.md — Witness: W-GENESIS-COMPLETE): legacy MSetup saves every row through PO.save, so the install fills, for each row,
  //   the columns it does not carry, in PO order: (1) PO.setStandardDefaults (PO.java:1973-2001) Created/Updated = opts.now, CreatedBy/UpdatedBy = opts.user, IsActive Y,
  //   Processed/Processing/Posted N where the table has them; (2) the model's setInitialDefaults = opts.initialDefaults(table) (the host hands ModelLayer.MODEL, the save path's
  //   own registry); (3) the physical column DEFAULT (ad_ddl_default, the pg defaults in the seed patch). The row's own values win. No opts = raw merge (genesis.html's scratch fold).
  function poFill(db, opts, groups) {
    var ddl = {}, acctCols = {}, defaults = {};
    // PO.insert_Accounting (PO.java:4907-4990): an accounting row copies every Account column (AD_Reference_ID=25) of the schema's C_AcctSchema_Default row it does not carry
    (groups || []).forEach(function (g) { (g.ops || []).forEach(function (o) { if (o.op === 'CREATE' && o.table === 'c_acctschema_default') defaults[String(o.row.c_acctschema_id)] = o.row; }); });
    function accountColumnsOf(t) {
      if (acctCols[t] !== undefined) return acctCols[t];
      var a = []; if (!/^[a-z0-9_]+$/.test(t)) return (acctCols[t] = a);
      try { a = (db.prepare("SELECT lower(c.columnname) AS c FROM ad_column c JOIN ad_table tb ON tb.ad_table_id=c.ad_table_id WHERE lower(tb.tablename)='" + t + "' AND c.ad_reference_id=25 AND c.isactive='Y'").all() || []).map(function (r) { return r.c; }); } catch (e) { a = []; }
      return (acctCols[t] = a);
    }
    function ddlOf(t) {
      if (ddl[t] !== undefined) return ddl[t];
      var o = {}; if (!/^[a-z0-9_]+$/.test(t)) return (ddl[t] = o);
      try { (db.prepare("SELECT columnname AS c, defaultvalue AS d FROM ad_ddl_default WHERE tablename='" + t + "'").all() || [])
        .forEach(function (r) { o[String(r.c).toLowerCase()] = /^-?\d+(\.\d+)?$/.test(r.d) ? Number(r.d) : r.d; }); } catch (e) { /* no ad_ddl_default in this db */ }
      return (ddl[t] = o);
    }
    return function (table, row, has) {                                       // has(col) = the resident table has that column
      var t = String(table).toLowerCase(), out = {}, k;
      for (k in row) if (Object.prototype.hasOwnProperty.call(row, k)) out[k.toLowerCase()] = row[k];
      function put(c, v) { if ((out[c] === undefined || out[c] === null) && has(c) && v !== undefined && v !== null) out[c] = v; }
      put('created', opts.now); put('updated', opts.now); put('createdby', opts.user); put('updatedby', opts.user); put('isactive', 'Y');
      ['processed', 'processing', 'posted'].forEach(function (c) { put(c, 'N'); });
      var init = (opts.initialDefaults && opts.initialDefaults(t)) || {}; for (k in init) put(k.toLowerCase(), init[k]);
      var d = ddlOf(t); for (k in d) put(k, d[k]);
      if (/_acct$/.test(t) && t !== 'c_acctschema_default' && out.c_acctschema_id != null && defaults[String(out.c_acctschema_id)]) {
        var def = defaults[String(out.c_acctschema_id)]; accountColumnsOf(t).forEach(function (c) { if (def[c] != null) put(c, def[c]); });
      }
      return out;
    };
  }
  function mergeGenesisInto(groups, db, opts) {
    var schema = {}, n = 0, fill = opts ? poFill(db, opts, groups) : null;
    function cols(t) {
      if (schema[t] !== undefined) return schema[t];
      var info; try { info = db.prepare('PRAGMA table_info("' + t + '")').all(); } catch (e) { info = []; }
      var m = null;
      if (info && info.length) { m = {}; info.forEach(function (c) { m[String(c.name).toLowerCase()] = c.name; }); }
      schema[t] = m; return m;
    }
    groups.forEach(function (g) { (g.ops || []).forEach(function (o) {
      if (o.op !== 'CREATE') return;
      var c = cols(o.table); if (!c) return;                                  // resident has no such table → skip
      var row = fill ? fill(o.table, o.row, function (k) { return !!c[k]; }) : o.row;
      var keys = Object.keys(row).filter(function (k) { return c[k.toLowerCase()]; });
      if (!keys.length) return;
      var canon = keys.map(function (k) { return '"' + c[k.toLowerCase()] + '"'; });
      var sql = 'INSERT OR IGNORE INTO "' + o.table + '" (' + canon.join(',') + ') VALUES (' +
        keys.map(function (k) { return '@' + k; }).join(',') + ')';
      try { db.prepare(sql).run(row); n++; } catch (e) { /* honest skip; caller logs the count */ }
    }); });
    return n;
  }

  // ── nextClientId — first free AD_Client_ID for a born tenant, floored at 17 so the 5 demo tenants (12-16, each
  //   data-banded to ≤1.6e6) never collide on either the client number OR the high data band (17→1_700_000). ──────
  function nextClientId(db) {
    var floor = 17, taken = {};
    try {
      var rows = db.prepare('SELECT AD_Client_ID AS id FROM AD_Client').all();
      rows.forEach(function (r) { taken[Number(r.id)] = true; });
    } catch (e) {}
    var n = floor; while (taken[n]) n++;
    return n;
  }

  // ── grantFullAccess — grant the born admin role access to the SHARED (System/client-0) dictionary ────────────
  //   A born tenant SHARES client-0's AD_Window/Process/Form, but the menu is role-scoped via AD_*_Access — with
  //   none, the tenant logs in to an EMPTY menu (can't work). iDempiere's InitialClientSetup grants the new client
  //   admin role access to the dictionary; this replicates that at INSTALL time (where the resident db with the
  //   System dictionary is available — genesis has no db at birth). NON-INVENT: we read the EXISTING System rows
  //   and grant them (IsActive='Y'), exactly the setup default; INSERT OR IGNORE on the composite PK = idempotent.
  function grantFullAccess(db, roleId, clientId, orgId) {
    var n = 0;
    function grant(srcTbl, accTbl, idCol, extra, andWhere) {
      var src; try { src = db.prepare('SELECT ' + idCol + ' AS id FROM ' + srcTbl + " WHERE IsActive='Y'" + (andWhere ? ' AND ' + andWhere : '')).all(); } catch (e) { src = []; }
      src.forEach(function (r) {
        if (r.id == null) return;
        var cols = ['AD_Client_ID', 'AD_Org_ID', 'AD_Role_ID', idCol, 'IsActive'].concat(Object.keys(extra || {}));
        var vals = { c: clientId, o: orgId || 0, r: roleId, k: r.id };
        var ph = ['@c', '@o', '@r', '@k', "'Y'"]; Object.keys(extra || {}).forEach(function (e) { ph.push("'" + extra[e] + "'"); });
        try { db.prepare('INSERT OR IGNORE INTO ' + accTbl + ' (' + cols.join(',') + ') VALUES (' + ph.join(',') + ')').run(vals); n++; } catch (e) {}
      });
    }
    grant('AD_Window', 'AD_Window_Access', 'AD_Window_ID', { IsReadWrite: 'Y' });
    // a process is granted only when its AccessLevel is one the role's UserLevel allows: MRole.updateAccessRecords, ported in model_master.js:518-525 (' CO' -> 7,6,3,2,1; 'S  ' -> 4,7,6; ' C ' -> 7,6,3,2). Before this every active process went to the born role, System-level ones (4) included (bim-compiler prompts/SQL_DOCTOR.md §D10.17).
    var _rl; try { _rl = db.prepare('SELECT UserLevel AS u FROM AD_Role WHERE AD_Role_ID = ' + Number(roleId)).all()[0]; } catch (e) { _rl = null; }
    var _lv = _rl && _rl.u, _al = _lv === 'S  ' ? ['4', '7', '6'] : _lv === ' C ' ? ['7', '6', '3', '2'] : _lv === ' CO' ? ['7', '6', '3', '2', '1'] : null;
    if (_al) grant('AD_Process', 'AD_Process_Access', 'AD_Process_ID', {}, "AccessLevel IN ('" + _al.join("','") + "')");
    else grant('AD_Process', 'AD_Process_Access', 'AD_Process_ID', {});   // a role with no known UserLevel keeps the old behaviour (named gap: the born role's level was not readable)
    grant('AD_Form', 'AD_Form_Access', 'AD_Form_ID', {});
    try { db.prepare("INSERT OR IGNORE INTO AD_Role_OrgAccess (AD_Client_ID,AD_Org_ID,AD_Role_ID,IsActive) VALUES (@c,@o,@r,'Y')")
      .run({ c: clientId, o: orgId || 0, r: roleId }); } catch (e) {}
    // MRole.updateAccessRecords' sqlDocAction (MRole.java:582-598): the role may run every Document Action on every active DocType of its client. Without these rows the host's DocAction list
    //   (MRole.checkActionAccess over the login role, WDocActionPanel.java:185-205; study 2.5) offers NOTHING, so a born tenant could not Complete any document (W-ERP-FIRST-SETUP S15b, found 2026-10-28).
    try { db.prepare("INSERT OR IGNORE INTO AD_Document_Action_Access (AD_Client_ID,AD_Org_ID,IsActive,C_DocType_ID,AD_Ref_List_ID,AD_Role_ID) " +
      "SELECT @c,0,'Y',d.C_DocType_ID,a.AD_Ref_List_ID,@r FROM C_DocType d, AD_Ref_List a WHERE d.AD_Client_ID=@c AND d.IsActive='Y' AND a.AD_Reference_ID=135")
      .run({ c: clientId, r: roleId }); } catch (e) { console.log('§GENESIS-DOCACTION-ACCESS role=' + roleId + ' FAILED ' + (e && e.message)); }
    try { var nd = db.prepare('SELECT count(*) AS n FROM AD_Document_Action_Access WHERE AD_Role_ID=@r').get({ r: roleId }); console.log('§GENESIS-DOCACTION-ACCESS role=' + roleId + ' client=' + clientId + ' rows=' + (nd && nd.n)); } catch (e) {}
    return n;
  }

  // ── signHead — sign the genesis head tip (the signed bundle); isomorphic webcrypto (node + browser) ─────────
  async function signHead(groups) {
    if (typeof global.crypto === 'undefined' || !global.crypto.subtle) {
      try { global.crypto = require('crypto').webcrypto; } catch (e) { /* browser provides crypto */ }
    }
    var S = (typeof require === 'function') ? require('./erp_snapshot_sign.js') : global.ErpSnapshotSign;
    var subtle = global.crypto.subtle;
    var kp = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    var pub = await subtle.exportKey('jwk', kp.publicKey);
    var priv = await subtle.exportKey('jwk', kp.privateKey);
    var head = groups.length ? groups[groups.length - 1].tip : '0'.repeat(64);
    return { tip: head, sig: await S.signTip(priv, head), pub: pub, verify: function (t, s) { return S.verifyTip(t, s, pub); } };
  }

  // ── §POSTING-PARITY 5g — the sample invoice through the REAL poster (W-GENESIS-REAL-POSTER) ───────────────────────────
  //   b3: a better-sqlite3-shaped shim over a sql.js handle (get/all/run, named @key + positional ?) — foldGenesis / mergeGenesisInto need run().
  function b3(dbh) {
    function lc(o) { if (!o) return o; var r = {}; for (var k in o) r[k.toLowerCase()] = o[k]; return r; }
    function bind(st, sql, args) {
      if (!args.length) return;
      var p = args[0];
      if (p != null && typeof p === 'object' && !Array.isArray(p)) {
        var b = {}; Object.keys(p).forEach(function (k) { var m = sql.match(new RegExp('[@:$]' + k + '\\b')); b[(m ? m[0][0] : '@') + k] = p[k]; }); st.bind(b);
      } else { st.bind(args.slice()); }
    }
    function exec(sql, args, all) {
      var st = dbh.prepare(sql), out = all ? [] : undefined;
      try { bind(st, sql, args); if (all) { while (st.step()) out.push(lc(st.getAsObject())); } else if (st.step()) out = lc(st.getAsObject()); } finally { st.free(); }
      return out;
    }
    return { raw: dbh, prepare: function (sql) { return {
      get: function () { return exec(sql, [].slice.call(arguments), false); },
      all: function () { return exec(sql, [].slice.call(arguments), true); },
      run: function () { var st = dbh.prepare(sql); try { bind(st, sql, [].slice.call(arguments)); st.step(); } finally { st.free(); } return {}; }
    }; } };
  }
  // buildPostingDb(SQL, dict) — a fresh sql.js db holding exactly the generated subset: the seed DDL of every table the real poster reads for
  //   the sample invoice + their AD_Table/AD_Column rows (the model layer's dictionary) + the client-0 rows it reads (genesis_dict.js).
  function buildPostingDb(SQL, dict) {
    var raw = new SQL.Database();
    dict.order.forEach(function (t) { raw.run(dict.ddl[t]); });
    Object.keys(dict.rows).sort().forEach(function (t) { var r = dict.rows[t];
      var st = raw.prepare('INSERT OR IGNORE INTO "' + t + '" (' + r.cols.map(function (c) { return '"' + c + '"'; }).join(',') + ') VALUES (' + r.cols.map(function () { return '?'; }).join(',') + ')');
      try { r.vals.forEach(function (v) { st.run(v); }); } finally { st.free(); } });
    return raw;
  }
  // postSampleInvoice(o) — merge the born tenant into o.raw (column-intersect), create the $100 + $9 tax sales invoice on its OWN BP/product/tax
  //   with the dictionary's columns, and post it through the REAL poster on a Trx that is never committed. o = { raw, born, ML, MP, invId?, onQuery? }
  //   -> { merged, invId, pf, gl:{ lines:[{account_id,value,name,amtacctdr,amtacctcr}], balanced, sumDr, sumCr (cents), basis, absent } } (the page's render shape)
  function postSampleInvoice(o) {
    var raw = o.raw, db = b3(raw), born = o.born, R = born.refs, cid = R.clientId, inv = o.invId || 9000001, D = String(born.input.dateAcct || '2024-01-15').slice(0, 10) + ' 00:00:00';
    var merged = mergeGenesisInto(born.groups.map(function (g) { return { seq: g.seq, label: g.label, ops: (g.ops || []).map(function (o) { return { op: o.op, table: o.table, row: activeRow(Object.assign({}, o.row)) }; }) }; }), db);
    function colsOf(t) { var r = raw.exec('PRAGMA table_info("' + t + '")'); return r.length ? r[0].values.map(function (c) { return String(c[1]); }) : []; }
    function ins(t, f) { var cs = colsOf(t), lcMap = {}; cs.forEach(function (c) { lcMap[c.toLowerCase()] = c; }); var ks = Object.keys(f).filter(function (k) { return lcMap[k]; });
      raw.run('INSERT INTO "' + t + '" (' + ks.map(function (k) { return '"' + lcMap[k] + '"'; }).join(',') + ') VALUES (' + ks.map(function () { return '?'; }).join(',') + ')', ks.map(function (k) { return f[k]; })); }
    var cur = born.input.currencyId;
    ins('c_invoice', { c_invoice_id: inv, ad_client_id: cid, ad_org_id: R.orgId, isactive: 'Y', issotrx: 'Y', documentno: 'G7-' + inv, docstatus: 'CO', docaction: 'CL', processed: 'Y',
      c_doctype_id: R.doctypeAriId, c_doctypetarget_id: R.doctypeAriId, c_bpartner_id: R.bpartnerId, c_bpartner_location_id: R.bpLocationId, c_currency_id: cur, c_conversiontype_id: 114,
      dateinvoiced: D, dateacct: D, grandtotal: 109, totallines: 100, m_pricelist_id: R.priceListId, c_paymentterm_id: R.paymentTermId, posted: 'N', istaxincluded: 'N', ispaid: 'N', isapproved: 'Y', paymentrule: 'P' });
    ins('c_invoiceline', { c_invoiceline_id: inv, ad_client_id: cid, ad_org_id: R.orgId, isactive: 'Y', c_invoice_id: inv, line: 10, m_product_id: R.productId, c_uom_id: 100, qtyentered: 1, qtyinvoiced: 1,
      priceentered: 100, priceactual: 100, linenetamt: 100, c_tax_id: R.taxId });
    ins('c_invoicetax', { ad_client_id: cid, ad_org_id: R.orgId, isactive: 'Y', c_invoice_id: inv, c_tax_id: R.taxId, taxbaseamt: 100, taxamt: 9 });
    function q(sql, params) { var st = raw.prepare(sql), out = []; try { if (params && params.length) st.bind(params.map(function (x) { return x === undefined ? null : x; }));
      while (st.step()) { var g = st.getAsObject(), r = {}; for (var k in g) r[k.toLowerCase()] = g[k]; out.push(r); } } finally { st.free(); } if (o.onQuery) o.onQuery(sql, params || [], out); return out; }
    var uu = 0, env = { client: cid, org: R.orgId, user: R.userId || 100, role: R.roleAdminId, date: D, now: D.slice(0, 10) + ' 09:00:00', nowMillis: Date.parse(D.slice(0, 10) + 'T09:00:00Z'),
      uuid: function () { uu++; return '00000000-0000-4000-8000-' + ('000000000000' + uu).slice(-12); } };
    var trx = new o.ML.Trx(q, env), pf = o.MP.previewFacts(trx, 'c_invoice', inv), el = {};
    var lines = pf.facts.filter(function (f) { return String(f.c_acctschema_id) === String(R.acctSchemaId); }).map(function (f) {
      var e = el[f.account_id] || (el[f.account_id] = (q('SELECT value, name FROM c_elementvalue WHERE c_elementvalue_id=?', [f.account_id])[0] || {}));
      return { account_id: f.account_id, value: e.value != null ? String(e.value) : String(f.account_id), name: e.name, amtacctdr: Number(f.amtacctdr || 0), amtacctcr: Number(f.amtacctcr || 0) }; });
    var sDr = 0, sCr = 0; lines.forEach(function (l) { sDr += Math.round(l.amtacctdr * 100); sCr += Math.round(l.amtacctcr * 100); });
    return { merged: merged, invId: inv, pf: pf, gl: { lines: lines, balanced: lines.length > 0 && sDr === sCr, sumDr: sDr, sumCr: sCr, basis: pf.state, absent: pf.refusal ? [pf.refusal] : [] } };
  }

  function treeTypesFrom(db) { try { return (db.prepare("SELECT value AS v, name AS n FROM ad_ref_list WHERE ad_reference_id=120 AND isactive='Y' ORDER BY value").all() || []).map(function (r) { return [r.v, r.n]; }); } catch (e) { return []; } }
  var _api = { treeTypesFrom: treeTypesFrom, birthTenant: birthTenant, parseCoA: parseCoA, foldGenesis: foldGenesis, signHead: signHead, IdGen: IdGen, sha256: sha256,
    rebandGenesis: rebandGenesis, mergeGenesisInto: mergeGenesisInto, nextClientId: nextClientId,
    grantFullAccess: grantFullAccess, b3: b3, buildPostingDb: buildPostingDb, postSampleInvoice: postSampleInvoice };
  if (typeof module !== 'undefined' && module.exports) module.exports = _api;
  else global.Genesis = _api;

})(typeof globalThis !== 'undefined' ? globalThis : this);
