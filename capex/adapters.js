// capex/adapters.js — the two data-source adapters (spec: prompts/CAPEX_DASHBOARD.md §4). Both return the SAME normalised shape:
//   { source, projects, phases, tasks, lines, orgs, phaseRef, currencies, wf, unavailable:[names], meta }
// A = SQLite (sql.js Database, read-only SELECTs).  B = legacy iDempiere stock WebServices query_data (node/fetch) or its snapshot JSON.
(function (root) {
  'use strict';
  var COLS = {
    projects:   { table: 'C_Project',      cols: ['C_Project_ID', 'AD_Org_ID', 'Value', 'Name', 'C_Currency_ID', 'PlannedAmt', 'ProjectBalanceAmt', 'CommittedAmt', 'InvoicedAmt', 'C_Phase_ID', 'IsActive', 'Processed', 'ProjectCategory', 'DateFinish', 'Updated'] },
    phases:     { table: 'C_ProjectPhase', cols: ['C_ProjectPhase_ID', 'C_Project_ID', 'Name', 'StartDate', 'EndDate', 'IsComplete', 'PlannedAmt', 'CommittedAmt', 'SeqNo'] },
    tasks:      { table: 'C_ProjectTask',  cols: ['C_ProjectTask_ID', 'C_ProjectPhase_ID', 'Name', 'PlannedAmt', 'BIM_StartDate', 'BIM_EndDate'] },   // §5.58: the last two exist only where the BIM Document plugin is (twin picks the columns it has; legacy: the read type's output fields), else null
    lines:      { table: 'C_ProjectLine',  cols: ['C_ProjectLine_ID', 'C_Project_ID', 'PlannedAmt', 'CommittedAmt', 'InvoicedAmt', 'C_ProjectPhase_ID', 'M_Product_ID', 'Description', 'C_OrderPO_ID'] },   // §WORK-RECEIVED: the last four are the road from an order line to its phase
    orgs:       { table: 'AD_Org',         cols: ['AD_Org_ID', 'Name'] },
    phaseRef:   { table: 'C_Phase',        cols: ['C_Phase_ID', 'Name'] },
    currencies: { table: 'C_Currency',     cols: ['C_Currency_ID', 'ISO_Code', 'CurSymbol', 'StdPrecision'] },
    wf:         { table: 'AD_WF_Activity', cols: ['AD_WF_Activity_ID', 'WFState', 'Processed'] },
    orders:     { table: 'C_Order',        cols: ['C_Order_ID', 'C_Project_ID', 'GrandTotal', 'C_Currency_ID', 'IsSOTrx', 'DocStatus'] },   // §5.38 Q4 (optional entity)
    orderlines: { table: 'C_OrderLine',    cols: ['C_OrderLine_ID', 'C_Order_ID', 'M_Product_ID', 'Description', 'QtyDelivered', 'PriceActual', 'LineNetAmt'] },   // §WORK-RECEIVED (optional entity)
    requests:   { table: 'R_Request',      cols: ['R_Request_ID', 'DocumentNo', 'Summary', 'C_Project_ID', 'C_Order_ID', 'AD_Table_ID', 'Record_ID', 'R_Status_ID', 'DateStartPlan', 'DateCompletePlan', 'Processed'] },   // §WORK-STATE (optional entities)
    reqstatus:  { table: 'R_Status',       cols: ['R_Status_ID', 'Name', 'IsClosed'] },
    issues:     { table: 'C_ProjectIssue', cols: ['C_ProjectIssue_ID', 'C_Project_ID', 'Processed'] },
    receipts:   { table: 'M_InOut',        cols: ['M_InOut_ID', 'C_Project_ID', 'C_Order_ID', 'IsSOTrx', 'DocStatus', 'MovementDate'] },   // §5.59 supply-chain drill (optional entities)
    vinvoices:  { table: 'C_Invoice',      cols: ['C_Invoice_ID', 'C_Project_ID', 'C_Order_ID', 'GrandTotal', 'C_Currency_ID', 'IsSOTrx', 'DocStatus'] },
    payments:   { table: 'C_Payment',      cols: ['C_Payment_ID', 'C_Project_ID', 'C_Order_ID', 'C_Invoice_ID', 'PayAmt', 'C_Currency_ID', 'IsReceipt', 'DocStatus'] },
    pacalc:     { table: 'PA_MeasureCalc', cols: ['PA_MeasureCalc_ID', 'PA_MeasureCalc_UU', 'Name', 'Description', 'SelectClause', 'WhereClause', 'DateColumn', 'OrgColumn', 'KeyColumn', 'IsActive'] },   // §5.66: the tile definitions themselves (read from the source, as every other row)
    rates:       { table: 'C_Conversion_Rate', cols: ['C_Conversion_Rate_ID', 'AD_Client_ID', 'AD_Org_ID', 'C_Currency_ID', 'C_Currency_ID_To', 'C_ConversionType_ID', 'MultiplyRate', 'DivideRate', 'ValidFrom', 'ValidTo', 'IsActive'] },   // 2026-11-25 SPEC (prompts/CAPEX_DASHBOARD.md): what a foreign sum is worth in the accounting currency, from the source's own rows (CapexTiles.fx)
    convtypes:   { table: 'C_ConversionType', cols: ['C_ConversionType_ID', 'AD_Client_ID', 'IsDefault', 'IsActive'] },
    acctschemas: { table: 'C_AcctSchema',     cols: ['C_AcctSchema_ID', 'AD_Client_ID', 'C_Currency_ID'] },
    clientinfo:  { table: 'AD_ClientInfo',    cols: ['AD_Client_ID', 'C_AcctSchema1_ID'] },
    bimdocs:    { table: 'BIM_Document',   cols: ['BIM_Document_ID', 'C_Project_ID', 'C_ProjectPhase_ID', 'C_ProjectTask_ID', 'DeliverableNo', 'Revision', 'DocStatus', 'IsActive', 'Name', 'Discipline', 'HoursBudget'] }   // §5.36B: the BIM Document plugin's table; absent = unavailable = "not installed"
  };
  var ENTITIES = Object.keys(COLS), OPTIONAL = ['rates', 'convtypes', 'acctschemas', 'clientinfo', 'bimdocs', 'orders', 'orderlines', 'requests', 'reqstatus', 'issues', 'receipts', 'vinvoices', 'payments', 'pacalc'];   // OPTIONAL: an entity a server may legitimately lack (a plugin's table): unavailable there is the honest state, not a defect

  // ── Source A ──
  // §LOGIN-CLIENT (prompts/CAPEX_DASHBOARD.md): meta.client = the login's client -> every table with AD_Client_ID is read for (0, client), as legacy's WS reads
  //   are the login role's (Source B, meta.client = cfg.login.ClientID). No client = every row (a one-tenant store is unchanged).
  function fromSqlite(db, meta) {
    var out = { source: 'sqlite', unavailable: [], meta: meta || {} };
    var cl = (out.meta.client != null && out.meta.client !== '') ? Number(out.meta.client) : null;
    ENTITIES.forEach(function (e) {
      var spec = COLS[e], info = db.exec('PRAGMA table_info("' + spec.table + '")');
      if (!info.length) { out[e] = []; out.unavailable.push(e); return; }
      var have = {}; info[0].values.forEach(function (r) { have[String(r[1]).toLowerCase()] = r[1]; });
      var pick = spec.cols.filter(function (c) { return have[c.toLowerCase()]; });
      var scope = (cl != null && isFinite(cl) && have.ad_client_id) ? ' WHERE "' + have.ad_client_id + '" IN (0,' + cl + ')' : '';
      var res = db.exec('SELECT ' + pick.map(function (c) { return '"' + have[c.toLowerCase()] + '"'; }).join(',') + ' FROM "' + spec.table + '"' + scope);
      out[e] = res.length ? res[0].values.map(function (v) { var o = {}; pick.forEach(function (c, i) { o[c] = v[i]; }); return o; }) : [];
    });
    if (typeof console !== 'undefined' && console.log) {
      var multi = 0; try { var ci = db.exec('SELECT COUNT(DISTINCT AD_Client_ID) FROM AD_ClientInfo WHERE AD_Client_ID>0'); multi = ci.length ? ci[0].values[0][0] : 0; } catch (e) {}
      console.log(cl != null ? '§DASH_SCOPE client=' + cl + ' rows: projects=' + (out.projects || []).length + ' phases=' + (out.phases || []).length + ' lines=' + (out.lines || []).length
        : (multi > 1 ? '§DASH_SCOPE all-clients (no login client: not what legacy shows) tenants=' + multi : '§DASH_SCOPE all-clients tenants=' + multi));
    }
    return out;
  }
  async function loadSqlite(SQL, url, opts) {
    var buf = await (await fetch(url)).arrayBuffer();
    return fromSqlite(new SQL.Database(new Uint8Array(buf)), { url: url, client: opts && opts.client != null ? opts.client : undefined });
  }

  // ── Source A, this browser's own ERP (bim-compiler prompts/datacentre_cabling.md §B7.11; witness capex/tests/witness_dash_own.js) ──
  // The ERP page's own start (erp/idempiere.html boot), in memory, by the ERP's own modules: books → patches → overlays → installed packs → signed work. Nothing is written.
  function idbRead(name, store, ask) {   // ask(objectStore) -> request. A database that is not there is not made: the upgrade is aborted
    return new Promise(function (ok) {
      var rq; try { rq = root.indexedDB.open(name); } catch (e) { return ok(null); }
      rq.onupgradeneeded = function () { rq.transaction.abort(); };
      rq.onerror = function (ev) { ev.preventDefault(); ok(null); };
      rq.onsuccess = function () {
        var d = rq.result; if (!d.objectStoreNames.contains(store)) { d.close(); return ok(null); }
        var g = ask(d.transaction(store, 'readonly').objectStore(store));
        g.onsuccess = function () { d.close(); ok(g.result == null ? null : g.result); }; g.onerror = function () { d.close(); ok(null); };
      };
    });
  }
  async function hasPushed() {   // the file the Viewer's push writes and erp/bim_orders_overlay.js lays over
    try { await (await (await root.navigator.storage.getDirectory()).getDirectoryHandle('bim_analysis')).getFileHandle('bim_project_orders.db'); return true; } catch (e) { return false; }
  }
  async function newCompanies(SQL, db, seedUrl) {   // how many companies these books hold that the shipped file does not
    var ids = function (d) { var r = d.exec('SELECT AD_Client_ID FROM AD_Client'); return r.length ? r[0].values.map(function (v) { return Number(v[0]); }) : []; };
    var file = new SQL.Database(new Uint8Array(await (await fetch(seedUrl)).arrayBuffer())), had = ids(file); file.close();
    return ids(db).filter(function (i) { return had.indexOf(i) < 0; }).length;
  }
  // o = { seedUrl, client, modules(name) -> Promise: loads 'key' (erp/seed_key.js) or 'start' (the rest) }. -> the normalised data, or null when this browser's ERP holds no work
  async function loadOwn(SQL, o) {
    await o.modules('key');
    var books = await idbRead('erp_cache', 'blobs', function (s) { return s.get(root.ERP_SEED_KEY); }), entries = await idbRead('glassbowl_kernel_ops', 'ops', function (s) { return s.count(); }), pushed = await hasPushed(),
      packs = await idbRead('fold_plugins', 'kv', function (s) { return s.get('packs'); }) || {}, reads = ENTITIES.map(function (e) { return COLS[e].table.toLowerCase(); });
    if (!books && !entries && !pushed) { console.log('§DASH_OWN none (this browser has no ERP data)'); return null; }
    await o.modules('start');
    var db = new SQL.Database(new Uint8Array(books || await (await fetch(o.seedUrl)).arrayBuffer())), LC = null, K, i, t0 = Date.now();
    try {
      if (entries) {
        K = root.KernelOps.create();
        LC = root.LedgerCore.create({ global: root, core: root.CrudCore, kernel: function () { return K; }, withBundle: function (cb) { return cb(db); }, initSql: function () { return Promise.resolve(SQL); } });
        await new Promise(function (ok) { LC.withSidecar(ok); });
        if (!LC.SIDE) throw new Error('the ledger could not be opened');
      }
      var worked = LC ? LC.sideTables(LC.SIDE).filter(function (t) { return reads.indexOf(t) >= 0; }) : [];   // a sign-in alone writes entries too, on tables this page does not read
      var companies = pushed || worked.length || Object.keys(packs).length ? 'not asked' : await newCompanies(SQL, db, o.seedUrl);
      if (companies === 0) { console.log('§DASH_OWN none (the ERP was opened here, no work in it) entries=' + (entries || 0)); return null; }
      for (i = 0; i < root.BootOverlays.PATCHES.length; i++) {
        var r = await fetch(o.seedUrl.replace(/[^/]*$/, '') + 'patches/' + root.BootOverlays.PATCHES[i]); if (!r.ok) throw new Error('patch ' + root.BootOverlays.PATCHES[i] + ' HTTP ' + r.status);
        root.SeedPatch.apply(db, await r.text());
      }
      root.ErpExportSafe.registerCoreUdfs(db, root.AdCallout);
      var laid = await root.BootOverlays.run(db, { page: true, SQL: SQL }); if (laid.errors.length) throw new Error('overlay ' + laid.errors.join(','));
      Object.keys(packs).forEach(function (id) { var x = root.PipoPackIn.replay(db, packs[id].delta || []); console.log('§DASH_OWN pack=' + id + ' statements=' + x.statements + (x.ok ? '' : ' LEFT OUT ' + x.error)); });
      var read = function () { return fromSqlite(db, { own: true, client: o.client }); }, out = LC ? LC.withTipQuery(read) : read();
      console.log('§DASH_OWN read books=' + (books ? 'browser' : 'shipped') + ' pushed=' + pushed + ' companies=' + companies + ' entries=' + (entries || 0) + ' worked=[' + worked.join(',') + ']' + ' ms=' + (Date.now() - t0));
      return out;
    } finally { if (LC && LC.SIDE) LC.SIDE.close(); db.close(); }
  }

  // ── Source B ──
  var PATH = '/ADInterface/services/rest/model_adservice/query_data';
  var LEGACY_TYPES = { projects: 'QueryCProject', orgs: 'QueryADOrg', phases: 'QueryCProjectPhase', tasks: 'QueryCProjectTask', lines: 'QueryCProjectLine', phaseRef: 'QueryCPhase', currencies: 'QueryCCurrency', wf: 'QueryADWFActivity', bimdocs: 'QueryBIMDocument', orders: 'QueryCOrder', orderlines: 'QueryCOrderLine', requests: 'QueryRRequest', reqstatus: 'QueryRStatus', issues: 'QueryCProjectIssue', receipts: 'QueryMInOut', vinvoices: 'QueryCInvoice', payments: 'QueryCPayment', pacalc: 'QueryPAMeasureCalc', rates: 'QueryCConversionRate', convtypes: 'QueryCConversionType', acctschemas: 'QueryCAcctSchema', clientinfo: 'QueryADClientInfo' };
  function parseRows(j) {                    // identical wire handling to scripts/bridge/ad_client.js rows()/query()
    var w = j.WindowTabData; if (!w) return [];
    if (w.Error) throw new Error('§AD_ERROR ' + w.Error);
    var dr = w.DataSet && w.DataSet.DataRow; if (!dr) return [];
    if (!Array.isArray(dr)) dr = [dr];
    var rows = dr.map(function (r) {
      var o = {}; [].concat(r.field || []).forEach(function (f) { o[f['@column']] = (f.val && typeof f.val === 'object' && f.val['@nil']) ? null : f.val; }); return o;
    });
    var total = w['@TotalRows']; if (total != null && +total !== rows.length) throw new Error('§AD_PAGED total=' + total + ' got=' + rows.length);
    return rows;
  }
  // cfg = { base, login:{user,pass,lang,ClientID,RoleID,OrgID,WarehouseID,stage:0} }; types = optional override of LEGACY_TYPES
  // opts.all: keep every column the WS type returns, not only COLS (the DOWN copy, §5.26); meta.client = the login's client (what a mirror may replace)
  async function loadLegacy(cfg, types, opts) {
    types = types || LEGACY_TYPES;
    var all = !!(opts && opts.all), out = { source: 'legacy', unavailable: [], meta: { base: cfg.base, client: cfg.login && cfg.login.ClientID, org: cfg.login && cfg.login.OrgID } };
    for (var i = 0; i < ENTITIES.length; i++) {
      var e = ENTITIES[i];
      var res = await fetch(cfg.base + PATH, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ModelCRUDRequest: { ModelCRUD: { serviceType: types[e] }, ADLoginRequest: cfg.login } }) });
      var txt = await res.text(), j; try { j = JSON.parse(txt); } catch (x) { throw new Error('§AD_HTTP ' + res.status + ' non-JSON: ' + txt.slice(0, 120)); }
      var sr = j.StandardResponse;
      if (j.status === '500' || j.message || (sr && sr['@IsError'])) {            // a read type that is not registered => this entity is UNAVAILABLE (never guessed)
        var msg = j.message || (sr && sr.Error) || ''; out.unavailable.push(e); out.meta['err_' + e] = String(msg).slice(0, 160); out[e] = []; continue;
      }
      var cols = COLS[e].cols;
      var rows, lacks;
      try { rows = parseRows(j); }
      catch (x) { if (/Service type .* not configured/.test(x.message)) { out.unavailable.push(e); out.meta['err_' + e] = x.message.slice(0, 160); out[e] = []; continue; } throw x; }   // a type this server never registered (e.g. QueryBIMDocument where the plugin is not installed) = UNAVAILABLE, not a crash
      // §5.75: legacy's JSON answer DROPS a value its XML answer wraps in CDATA (XMLBeans does that for a text with several < > & in it, e.g. a PA_MeasureCalc WhereClause): the field arrives as ''.
      //   An empty string is therefore ambiguous. When a row holds one, the same request is read once more as XML and every CDATA value is put back (row order is the server's, both times).
      if (rows.some(function (r) { return Object.keys(r).some(function (c) { return r[c] === ''; }); })) {
        var xres = await fetch(cfg.base + PATH, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/xml' },
          body: JSON.stringify({ ModelCRUDRequest: { ModelCRUD: { serviceType: types[e] }, ADLoginRequest: cfg.login } }) });
        var fixed = repairCdata(rows, await xres.text()); out.meta['cdata_' + e] = fixed;
        if (fixed && typeof console !== 'undefined') console.log('§DASH_LEGACY_CDATA entity=' + e + ' values_restored=' + fixed + ' (dropped by the JSON answer, read from the XML answer)');
      }
      lacks = rows.length ? cols.filter(function (c) { return rows.every(function (r) { return r[c] === undefined; }); }) : [];   // a field the read type does not serve (an empty value is null, never undefined)
      if (lacks.length) out.meta['lacks_' + e] = lacks;
      out[e] = rows.map(function (r) { if (all) return r; var o = {}; cols.forEach(function (c) { o[c] = r[c] === undefined ? null : r[c]; }); return o; });
    }
    return out;
  }
  // repairCdata(rows, xml) -> how many '' values were restored. Only a field that is '' in the JSON rows AND a CDATA value in the XML is touched; a row-count mismatch throws (never a guess).
  function repairCdata(rows, xml) {
    var drs = String(xml).match(/<(?:\w+:)?DataRow>[\s\S]*?<\/(?:\w+:)?DataRow>/g) || [], n = 0;
    if (!/<!\[CDATA\[/.test(xml)) return 0;
    if (drs.length !== rows.length) throw new Error('§AD_CDATA rows json=' + rows.length + ' xml=' + drs.length);
    drs.forEach(function (dr, i) {
      var re = /<(?:\w+:)?field column="([^"]*)"[^>]*>\s*<(?:\w+:)?val[^>]*>([\s\S]*?)<\/(?:\w+:)?val>/g, m;
      while ((m = re.exec(dr))) { if (m[2].indexOf('<![CDATA[') < 0 || rows[i][m[1]] !== '') continue;
        rows[i][m[1]] = m[2].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, function (_, t) { return t; }); n++; }
    });
    return n;
  }
  async function loadSnapshot(url) { var j = await (await fetch(url)).json(); j.source = 'legacy'; return j; }

  var API = { fromSqlite: fromSqlite, loadSqlite: loadSqlite, loadOwn: loadOwn, loadLegacy: loadLegacy, loadSnapshot: loadSnapshot, parseRows: parseRows, repairCdata: repairCdata, ENTITIES: ENTITIES, COLS: COLS, OPTIONAL: OPTIONAL, LEGACY_TYPES: LEGACY_TYPES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CapexAdapters = API;
})(typeof window !== 'undefined' ? window : this);
