// SPIKE (scratch branch spike/request_home, never merged): the VIEWER page reads and writes Requests through the ERP's signed ledger.
// ⚠ DO NOT REMOVE until the spike is DONE — read the §SPIKE_* log lines after every run; the exit code is not evidence.
// Runs INSIDE the viewer page (viewer/viewer.html), without the ERP page open. It does NOT copy any commit logic: it loads the ERP's own files
//   erp/kernel_ops.js, erp/op_upcaster.js, erp/erp_signer.js, erp/crud_core.js, erp/crud_overlay.js, erp/request_changed.js
// into a SANDBOX window (a Proxy over the real window) so that
//   - the module-global signer of kernel_ops.js (kernel_ops.js:263 setSigner) is a SECOND instance, never the viewer's own modeller-log KernelOps;
//   - crud_overlay.js's `global.__crud`, `global.APP` (the identity the ERP sets at login) stay out of the viewer's globals.
// What the viewer provides (the only page-bound inputs of the funnel):
//   window.withBundle(cb)   the base db (the viewer's Project-Order store: ProjOrderState.shared, = the ERP's ad_seed.db + overlays + pushed band rows)
//   window.__idmpDb         the same db, for CrudCore._getTableCols
//   proxy.initSqlJs         returns the viewer's already-initialised sql.js module (crud_overlay.withSidecar calls initSqlJs({locateFile:'sqljs/..'}) which does not resolve from viewer/)
//   proxy.APP               {actor, clientId, orgId}: the identity of the writer (see ACTOR below)
(function () {
  'use strict';
  var S = { booted: false, K: null, CORE: null, fw: null, SQL: null, base: null, actor: null, lockLog: [] };
  function log(m) { console.log(m); }
  function fetchText(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(u + ' HTTP ' + r.status); return r.text(); }); }
  function makeProxy(own) {
    return new Proxy(window, {
      get: function (t, k) { if (Object.prototype.hasOwnProperty.call(own, k)) return own[k]; var v = t[k]; return (typeof v === 'function' && !/^[A-Z]/.test(String(k))) ? v.bind(t) : v; },
      set: function (t, k, v) { own[k] = v; return true; },
      has: function (t, k) { return Object.prototype.hasOwnProperty.call(own, k) || k in t; }
    });
  }
  function load(url, fw) { return fetchText(url).then(function (src) { (new Function('window', 'self', src + '\n//# sourceURL=spike:' + url))(fw, fw); }); }
  function rowsOf(res) { if (!res || !res.length) return []; var c = res[0].columns; return res[0].values.map(function (v) { var o = {}; c.forEach(function (n, i) { o[n.toLowerCase()] = v[i]; }); return o; }); }
  function openIdb() {   // the same open as crud_overlay._sideIdb (glassbowl_kernel_ops v2, stores log + ops)
    return new Promise(function (res) {
      var rq = indexedDB.open('glassbowl_kernel_ops', 2);
      rq.onupgradeneeded = function () { var d = rq.result; if (!d.objectStoreNames.contains('log')) d.createObjectStore('log'); if (!d.objectStoreNames.contains('ops')) d.createObjectStore('ops', { autoIncrement: true }); };
      rq.onsuccess = function () { res(rq.result); }; rq.onerror = function () { res(null); };
    });
  }

  // boot(): SQL = the viewer's sql.js module (APP._SQL), shared = ProjOrderState.shared(...) result
  async function boot(opts) {
    if (S.booted) return S;
    S.SQL = opts.SQL; S.base = opts.baseDb;
    var own = {}; var fw = makeProxy(own); S.fw = fw;
    own.initSqlJs = function () { return Promise.resolve(S.SQL); };
    own.APP = { actor: opts.actor, clientId: opts.clientId, orgId: opts.orgId };   // read by crud_core sessionActor/ClientId/OrgId (global.APP)
    S.actor = opts.actor;
    window.withBundle = function (cb) { try { cb(S.base); } catch (e) { cb(null); } };   // the host input crud_overlay reads for the base rows (a REAL global: it is a free identifier in the file)
    window.__idmpDb = S.base;
    var R = opts.root || '../erp/';
    // load order = the ERP page's: kernel_ops, op_upcaster, erp_signer, crud_core, crud_overlay
    await load(R + 'kernel_ops.js', fw); await load(R + 'op_upcaster.js', fw); await load(R + 'erp_signer.js', fw);
    await load(R + 'crud_core.js', fw); await load(R + 'request_changed.js', fw);
    // the ERP's own posture (erp/idempiere.html:1189-1192 + :656-659): upcaster stamp, device signer, content signing v2
    try { if (fw.ERP && fw.ERP.OpUpcaster) fw.ERP.OpUpcaster.install(fw.KernelOps); } catch (e) { log('§SPIKE_BOOT upcaster ' + e.message); }
    await fw.ErpSigner.installSigner(fw.KernelOps, { dbName: 'bim_erp_signer' });
    fw.KernelOps.setContentSigning(true);
    await load(R + 'crud_overlay.js', fw);
    S.K = fw.KernelOps; S.CORE = fw.CrudCore;
    // observe the lock the funnel takes (navigator.locks.request is real and shared; wrap it, never replace its behaviour)
    var rq = navigator.locks.request.bind(navigator.locks);
    navigator.locks.request = function (name, a, b) {
      var cb = typeof a === 'function' ? a : b, optsArg = typeof a === 'function' ? undefined : a;
      var wrapped = function (lock) { return navigator.locks.query().then(function (q) { var held = (q.held || []).some(function (h) { return h.name === name; }); S.lockLog.push({ name: name, held: held, mode: lock && lock.mode }); return cb(lock); }); };
      return optsArg ? rq(name, optsArg, wrapped) : rq(name, wrapped);
    };
    S.booted = true;
    log('§SPIKE_BOOT sandbox ok kernel=' + (S.K ? 'Y' : 'N') + ' crud_overlay=' + (fw.__crud ? 'Y' : 'N') + ' signer=' + (fw.ErpSigner.pubKeyHex ? fw.ErpSigner.pubKeyHex.slice(0, 16) : 'none') + ' actor=' + S.actor + ' sharedKernelWithViewer=' + (S.K === window.KernelOps));
    return S;
  }

  // freshSide(): the ERP's hydrate (crud_overlay._hydrateSide readAllAndBuild, :2247-2260) built from the SAME public K functions
  async function freshSide() {
    var idb = await openIdb(), rows = await S.K.readAllOpsRecords(idb, 'ops'); idb.close();
    var db = new S.SQL.Database(); S.K.ensureTable(db); S.K.replayRowsInto(db, rows);
    var v = await S.K.verifyChain(db);
    return { db: db, rows: rows, verify: v };
  }
  // read(table): base rows + signed tip, by the ERP's own CrudCore.listTip (crud_core.js:427) — the fold the ERP's withTipQuery shadows into the table
  async function read(table, side) {
    side = side || await freshSide();
    var res = S.base.exec('SELECT * FROM "' + table + '"'), base = rowsOf(res);
    var folded = S.CORE.listTip(side.db, table, table + '_id', base, null);
    // project onto the table's columns, case-insensitively - what crud_overlay._tipShadowOn (:1845-1870) does when it writes the folded rows into the temp shadow table
    var cols = rowsOf(S.base.exec('PRAGMA table_info("' + table + '")')).map(function (c) { return c.name; });
    var rows = folded.rows.map(function (r) { var low = {}; Object.keys(r).forEach(function (k) { low[k.toLowerCase()] = r[k]; }); var o = {}; cols.forEach(function (c) { o[c.toLowerCase()] = low[c.toLowerCase()] === undefined ? null : low[c.toLowerCase()]; }); return o; });
    return { rows: rows, created: folded.created, updated: folded.updated, hidden: folded.hidden, side: side };
  }

  // the Request rules (erp/request_changed.js, ONE owner) expressed as ops: run requestChanged on a SCRATCH db holding the tip row, then diff
  function scratchFor(tipReq) {
    var sc = new S.SQL.Database();
    ['r_request', 'r_requestaction', 'r_requestupdate', 'r_status'].forEach(function (t) {
      var d = S.base.exec("SELECT sql FROM sqlite_master WHERE type='table' AND lower(name)='" + t + "'");
      if (d.length) sc.run(d[0].values[0][0]);
    });
    rowsOf(S.base.exec('SELECT * FROM r_status')).forEach(function (r) { insertRow(sc, 'r_status', r); });
    insertRow(sc, 'r_request', tipReq);
    return sc;
  }
  function insertRow(db, t, r) { var cols = Object.keys(r); db.run('INSERT INTO "' + t + '" (' + cols.map(function (c) { return '"' + c + '"'; }).join(',') + ') VALUES (' + cols.map(function () { return '?'; }).join(',') + ')', cols.map(function (c) { return r[c] === undefined ? null : r[c]; })); }
  var STD = { created: 1, createdby: 1, updated: 1, updatedby: 1, isactive: 1 };   // stamped by listTip from the op (stdDefaults + timestamp)
  function nowText() { var d = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); }
  async function requestChangedOps(requestId, changes, o) {
    o = o || {};
    var rd = await read('r_request'), cur = rd.rows.filter(function (r) { return String(r.r_request_id) === String(requestId); })[0];
    if (!cur) return { ok: false, error: 'no such request in base+tip: ' + requestId };
    var sc = scratchFor(cur), before = rowsOf(sc.exec('SELECT * FROM r_request WHERE r_request_id=?', [requestId]))[0], n = 989999;
    var m = S.fw.RequestChanged.requestChanged(sc, requestId, changes, { now: o.now || nowText(), user: S.actor, alloc: function () { return ++n; }, uu: function () { return crypto.randomUUID(); }, update_uu: o.update_uu });
    if (!m.ok) return m;
    var after = rowsOf(sc.exec('SELECT * FROM r_request WHERE r_request_id=?', [requestId]))[0], chg = {};
    Object.keys(after).forEach(function (c) { if (c === 'updated' || c === 'updatedby') return; if (String(after[c] == null ? '' : after[c]) !== String(before[c] == null ? '' : before[c])) chg[c] = { old: before[c] == null ? null : before[c], new: after[c] == null ? null : after[c] }; });
    var std = { actor: S.actor, clientId: cur.ad_client_id, orgId: cur.ad_org_id }, ops = [];
    ops.push({ op_type: 'CRUD_UPDATE', table: 'r_request', id: requestId, changes: chg, actor: S.actor });
    ['r_requestaction', 'r_requestupdate'].forEach(function (t) {
      rowsOf(sc.exec('SELECT * FROM "' + t + '"')).forEach(function (r) {
        var f = {}; Object.keys(r).forEach(function (c) { if (c === t + '_id' || STD[c]) return; if (c === t + '_uu' && !o.update_uu) return; if (r[c] != null) f[c] = r[c]; });   // pk = -opId (listTip), UU = the op uuid unless the report gave its own (WO-15 de-dup)
        ops.push({ op_type: 'CRUD_CREATE', table: t, id: null, fields: f, cas: null, stdDefaults: std });
      });
    });
    return { ok: true, ops: ops, changed: m.changed, null_columns: m.null_columns };
  }

  async function commit(ops) {
    var K = S.K, fw = S.fw;
    return new Promise(function (res) { fw.__crud.applyOpGroup(ops, res); });
  }
  async function dumpRows() { var idb = await openIdb(), rows = await S.K.readAllOpsRecords(idb, 'ops'); idb.close(); return rows; }

  window.SpikeLedgerHome = { boot: boot, freshSide: freshSide, read: read, requestChangedOps: requestChangedOps, commit: commit, dumpRows: dumpRows, state: S, rowsOf: rowsOf };
})();
