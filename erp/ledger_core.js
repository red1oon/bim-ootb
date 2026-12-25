// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ledger_core.js — the ERP's signed-ledger FUNNEL as ONE DOM-free module (bim-ootb WO-36; bim-compiler prompts/MOBILE_PERF.md §WO-36).
// MOVED, not copied, out of crud_overlay.js (which keeps only what touches the DOM: toast, dots, events, forms): the sidecar (kernel_ops sql.js db) hydrated from the
//   append-only IndexedDB `ops` store (or the shared ledger file), the base+signed-tip READ (withTipQuery / tipShadowOn), the cross-tab LOCKED commit (withFreshSide: navigator.locks
//   `erp-sidecar-commit` + a fresh hydrate), K.commitGroup -> verifyChain -> persist (sealAndPersist / applyOpGroup), and the ledger-file attach/roster/admission/undo markers.
// ONE instance per page: LedgerCore.create(env). Everything page-bound is an ARGUMENT, no ambient reach:
//   env.global      the object holding indexedDB / crypto / the optional ledger modules (window)
//   env.core        CrudCore (the pure op-fold: listTip, _commitMeta, ...)
//   env.kernel()    the KernelOps instance this ledger seals with. The ERP page passes its one KernelOps; the VIEWER passes KernelOps.create() (a SECOND instance with the device signer on it),
//                   so the viewer's own building op-log (the global KernelOps, no signer) is never touched.
//   env.withBundle  cb(db) with the BASE database (the ERP: the dictionary bundle; the viewer: its Project-Order store)
//   env.initSql     () -> Promise<SQL> (default: global.initSqlJs with the shared ../common/lib/ locateFile (J6-L2b))
//   env.signer()    ErpSigner (peers / verify), env.ledgerFile() LedgerFile, both optional
//   env.hooks       { toast(msg), bimStoreSync(rows), relayPush(rows)->Promise, deliverCommitted(rows, db)->Promise }: the commit fan-out, injected; absent = no fan-out
(function (root) {
  'use strict';
  function create(env) {
    env = env || {};
    var global = env.global || root, CORE = env.core || (root && root.CrudCore), hooks = env.hooks || {};
    var _commitMeta = function () { return CORE._commitMeta.apply(CORE, arguments); };
    function withBundle(cb) { if (typeof env.withBundle !== 'function') { cb(null); return; } return env.withBundle(cb); }
    function toast(m) { if (hooks.toast) hooks.toast(m); }
    function _bimStoreSync(rows) { if (hooks.bimStoreSync) hooks.bimStoreSync(rows); }
    function _relayPush(rows) { return hooks.relayPush ? hooks.relayPush(rows) : Promise.resolve(); }
    function _deliverCommitted(rows, db) { return hooks.deliverCommitted ? hooks.deliverCommitted(rows, db) : Promise.resolve(); }
    function _sidecarTouches(sdb, t) {
      if (!sdb) return false;
      try { return !!CORE.crudOps(sdb).by[String(t).toLowerCase()]; } catch (e) { return false; }
    }
    // §LOOKUP-IDLAW (MIGRATE_INSTALL_TENANT §LOOKUP-SPEC): an AD_Val_Rule / AD_Ref_Table.WhereClause is real SQL and routinely reads OTHER tables (rule 271: `... AND (SELECT COUNT(*) FROM

    // FS-13 (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2k) — _tipShadowOn: for each table the session has written,
    // a TEMP table of the SAME name holding CORE.listTip's folded rows; SQLite resolves an unqualified name to `temp`
    // first, so every read in the synchronous hook call sees the tip. _tipShadowOff drops them (main tables untouched).
    // Same materialisation rules as _fkFoldSource (declared column types kept, case-insensitive column bind).
    //   sideDb (optional, bim-compiler prompts/SQL_DOCTOR.md §D11.20): fold ANOTHER sidecar (a cut copy: the books after transaction n, SQL Doctor Blame); default the live SIDE, so every caller is unchanged
    function _tipShadowOn(db, tables, sideDb) {
      var sdb = sideDb || SIDE, done = [];
      if (!db || !sdb || !CORE || typeof CORE.listTip !== 'function') return done;
      tables.forEach(function (t) {
        if (!_sidecarTouches(sdb, t)) return;
        try {
          var baseRes = db.exec('SELECT * FROM main.' + t);
          var ti = db.exec('PRAGMA main.table_info(' + t + ')');
          if (!ti.length || !ti[0].values.length) return;
          var cols = ti[0].values.map(function (r) { return r[1]; });
          var base = baseRes.length ? baseRes[0].values.map(function (v) { var o = {}; baseRes[0].columns.forEach(function (c, i) { o[c] = v[i]; }); return o; }) : [];
          var folded = CORE.listTip(sdb, t, t + '_id', base, null), rows = (folded && folded.rows) || base;
          db.run('DROP TABLE IF EXISTS temp.' + t);
          db.run('CREATE TEMP TABLE ' + t + ' (' + ti[0].values.map(function (r) { return '"' + r[1] + '" ' + (r[2] || ''); }).join(',') + ')');   // §TIPREAD: identifiers quoted - a column named like an SQL keyword (pp_order_node."limit") failed the whole shadow ('near "limit"') and the read fell back to the raw bundle
          var st = db.prepare('INSERT INTO temp.' + t + ' (' + cols.map(function (c) { return '"' + c + '"'; }).join(',') + ') VALUES (' + cols.map(function () { return '?'; }).join(',') + ')');
          rows.forEach(function (r) {
            var lower = {}; for (var k in r) if (Object.prototype.hasOwnProperty.call(r, k)) lower[String(k).toLowerCase()] = r[k];
            try { st.run(cols.map(function (c) { var v = (r[c] !== undefined) ? r[c] : lower[String(c).toLowerCase()]; return v === undefined ? null : v; })); } catch (ei) {}
            _freeBound(st);
          });
          st.free(); done.push(t);
          console.log('§MV-TIP-SHADOW table=' + t + ' base=' + base.length + ' tip=' + rows.length + ' created=' + ((folded && folded.created) || []).length);
        } catch (e) { try { db.run('DROP TABLE IF EXISTS temp.' + t); } catch (e2) {} console.log('§MV-TIP-SHADOW table=' + t + ' FAILED ' + ((e && e.message) || e) + ' → raw bundle'); }
      });
      // §VIEW-SHADOW (ERP_FRIENDLY_OPS_LENS.md §44): a view in main resolves its tables in main, so it never sees the temp shadows above (M_InOut_CreateFrom_v listed no line of a PO made this session).
      //   A TEMP copy of every main view that reads a shadowed table (directly or through another such view) resolves temp-first: the dictionary views see the tip like the tables do.
      if (done.length) {
        try {
          var vs = db.exec("SELECT name, sql FROM main.sqlite_master WHERE type='view'"), list = vs.length ? vs[0].values : [], have = done.slice(), made = [], again = true;
          while (again) {
            again = false;
            list.forEach(function (v) {
              var vn = String(v[0]).toLowerCase(); if (have.indexOf(vn) >= 0) return;
              var txt = String(v[1]).toLowerCase();
              if (have.some(function (t) { return new RegExp('\\b' + t + '\\b').test(txt); })) {
                try { db.run('DROP VIEW IF EXISTS temp.' + v[0]); db.run(String(v[1]).replace(/^\s*CREATE\s+VIEW/i, 'CREATE TEMP VIEW')); have.push(vn); made.push('view:' + v[0]); again = true; }
                catch (ev) { console.log('§MV-TIP-SHADOW view=' + v[0] + ' FAILED ' + ((ev && ev.message) || ev)); }
              }
            });
          }
          if (made.length) { done = made.concat(done); console.log('§MV-TIP-SHADOW views=' + made.length + ' [' + made.map(function (m) { return m.slice(5); }).join(',') + ']'); }
        } catch (e3) { console.log('§MV-TIP-SHADOW views FAILED ' + ((e3 && e3.message) || e3)); }
      }
      return done;
    }

    function _tipTablesFor(db, sql) {
      var all = _sideTables(SIDE);
      if (!sql || !all.length) return all;
      var words = {}; (String(sql).toLowerCase().match(/[a-z_][a-z0-9_]*/g) || []).forEach(function (w) { words[w] = 1; });
      try { var vs = db.exec("SELECT name FROM main.sqlite_master WHERE type='view'"); if (vs.length && vs[0].values.some(function (v) { return words[String(v[0]).toLowerCase()]; })) return all; } catch (e) { return all; }
      return all.filter(function (t) { return words[t]; });
    }
    function _tipShadowOff(db, done) { (done || []).forEach(function (t) { try { if (String(t).indexOf('view:') === 0) db.run('DROP VIEW IF EXISTS temp.' + t.slice(5)); else db.run('DROP TABLE IF EXISTS temp.' + t); } catch (e) {} }); }

    function _sideTables(sdb) {
      try { return Object.keys(CORE.crudOps(sdb).by).filter(function (t) { return t; }); } catch (e) { return []; }
    }
    function _modelQuery(db) {
      return function (sql, params) {
        var st = db.prepare(sql), out = [];
        try { if (params && params.length) st.bind(params.map(function (v) { return v === undefined ? null : v; }));
          while (st.step()) { var o = st.getAsObject(), r = {}; for (var k in o) r[String(k).toLowerCase()] = o[k]; out.push(r); } }
        finally { _freeBound(st); st.free(); }
        return out;
      };
    }

    // withTipQuery(fn): fn(q) runs over the bundle with every session-written table tip-shadowed — the committed state the user sees (base + signed tip), exactly what the model layer reads
    //   (modelRun below). Published for whole-SQL readers outside a save, e.g. the Home Performance gadget (bim-ootb prompts/CAPEX_DASHBOARD.md §5.24: it read the BASE, so a goal edited in its window
    //   never reached the Home). Synchronous; returns fn's result; the shadows are dropped after fn, even if it throws.
    function withTipQuery(fn) {
      var out = null;
      withBundle(function (db) {
        if (!db) { out = fn(null); return; }
        var sh = SIDE ? _tipShadowOn(db, _sideTables(SIDE)) : [];
        try { out = fn(_modelQuery(db)); } finally { _tipShadowOff(db, sh); }
      });
      return out;
    }

    var SIDE = null, SIDE_PENDING = false, SIDE_CBS = [], _SQL = null, _IDB = null, _warnedNoLock = false;
    var _ROSTER = [], _UNPINNED = [], _EXCLUDED = { rows: 0, ids: [] }, _ADMIT = {};   // §59: rows whose signature no trusted key verifies; the memo is keyed op_hash+sig   // §58: SPKI hex of the keys the owner pinned (the door's); keys seen in the file and not pinned
    var LEDGER = null;   // {dir, name} once a ledger folder is attached (bim-compiler prompts/CLI_ERP_IVR.md §55): the sidecar is then the shared JSONL file, not the IndexedDB `ops` store
    function _LF() { return (env.ledgerFile ? env.ledgerFile() : global.LedgerFile) || null; }
    function _ledgerBreak() { return global.__LEDGER_BREAK || ''; }   // witness falsifier seam (W-LEDGER-ATTACH): nolock | nojoin
    function _unsupported(what) { console.log('§LEDGER unsupported in ledger-file mode: ' + what); return true; }
    var SIDE_DBNAME = 'glassbowl_kernel_ops', SIDE_STORE = 'log', SIDE_KEY = 'kernel_ops.db';
    // Implementing ERP_OPLOG_APPEND_ONLY_FIX.md F1/F3 — Witness: W-OPLOG-APPEND / W-COMMIT-LOCK.
    // OPS_STORE — the NEW per-op append-only object store (F1), a sibling of the legacy `log` store in the
    // SAME IndexedDB database (bumping SIDE_DBVERSION adds it without touching the legacy store/key — F10
    // keeps the old blob untouched). SIDE_LOCK_NAME — the cross-tab commit mutex (F3).
    var OPS_STORE = 'ops', SIDE_DBVERSION = 2, MIGRATE_MARKER_KEY = 'migrated-from-blob';
    var SIDE_LOCK_NAME = 'erp-sidecar-commit';
    function kernel() { return env.kernel ? env.kernel() : null; }   // the page's KernelOps, or the viewer's OWN instance (KernelOps.create)
    function _freeBound(st) { var K = kernel(); if (K && K.freeBound) K.freeBound(st); }   // W-LEDGER-MEMORY: the one rule is KernelOps.freeBound
    // _setSide — the ONLY place SIDE changes (W-LEDGER-MEMORY): every commit hydrates a new sidecar, and one that is replaced keeps its page cache in wasm and its file in memory until it is closed.
    //   A replaced copy is closed when no _withFreshSide task works on it AND a newer replaced copy exists: a reader that took the handle outside the lock (period close, backup, undo's hand-over) finishes on it.
    var RETIRED = [];
    function _setSide(db) { if (SIDE && SIDE !== db) RETIRED.push(SIDE); SIDE = db; _closeRetired(); }
    function _closeRetired() {
      var last = RETIRED.length - 1;
      RETIRED = RETIRED.filter(function (d, i) { if (d.__ledgerTask || i === last) return true; try { d.close(); } catch (e) { console.warn('§LEDGER sidecar close error', e && e.message); } return false; });
    }
    function _runTask(db, task, done) { _setSide(db); db.__ledgerTask = true; task(db, function () { db.__ledgerTask = false; _closeRetired(); done(); }); }
    function _flushSideCbs(arg) { var cbs = SIDE_CBS; SIDE_CBS = []; SIDE_PENDING = false; cbs.forEach(function (f) { try { f(arg); } catch (e) {} }); }

    // _sideIdb — open the DEDICATED sidecar database (NEVER glassbowl_data.db's cache key). v1→v2 (F1):
    // adds the new `ops` append-only store alongside the legacy `log` store — existing `log`/kernel_ops.db
    // data is untouched by the upgrade (F10: the old blob is read by migration, never deleted here).
    function _sideIdb(cb) {
      try {
        var req = global.indexedDB.open(SIDE_DBNAME, SIDE_DBVERSION);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(SIDE_STORE)) db.createObjectStore(SIDE_STORE);
          if (!db.objectStoreNames.contains(OPS_STORE)) db.createObjectStore(OPS_STORE, { autoIncrement: true });
        };
        req.onsuccess = function () { cb(req.result); };
        req.onerror = function () { cb(null); };
      } catch (e) { cb(null); }
    }
    // UNDELIVERED STAMP — bim-compiler prompts/MOBILE_PERF.md WO-46. A ledger built with NO hooks.deliverCommitted (the viewer's, viewer/request_ledger.js) commits rows that nothing hands to the team sync, and
    //   they look exactly like rows from before the device joined a team. The ledger records the fact itself: the op_uuid of every such row goes into ONE key of the sidecar database's own `log` store
    //   (SIDE_UNDELIV_KEY: { v:1, rows:{ <op_uuid>: { at: <epoch ms of the commit> } } }). NEVER inside the row: the signed bytes (parameters, prev_hash, op_hash, sig) are untouched, so a stamped and an unstamped
    //   ledger hold identical rows. A ledger WITH the hook (the ERP page) stamps nothing, so its rows behave exactly as before. Written AFTER the rows are appended: a crash between the two leaves a row
    //   unstamped = private (the safe side). Read-modify-write inside ONE readwrite transaction (two tabs cannot lose each other's stamps). Never throws into the commit.
    var SIDE_UNDELIV_KEY = 'undelivered';
    function _stampUndelivered(rows) {
      if (typeof hooks.deliverCommitted === 'function' || !_IDB || LEDGER) { if (typeof hooks.deliverCommitted !== 'function') console.log('§UNDELIVERED stamped=0 skipped=' + (LEDGER ? 'ledger-file-mode' : 'no-idb')); return Promise.resolve(); }
      var uus = (rows || []).filter(function (r) { return r && r.op_uuid && !r.undone; }).map(function (r) { return String(r.op_uuid); });
      if (!uus.length) return Promise.resolve();
      return new Promise(function (resolve) {
        try {
          var tx = _IDB.transaction(SIDE_STORE, 'readwrite'), st = tx.objectStore(SIDE_STORE), at = Date.now();
          st.get(SIDE_UNDELIV_KEY).onsuccess = function (e) {
            var cur = e.target.result, m = cur && cur.rows ? cur.rows : {};
            uus.forEach(function (u) { if (!m[u]) m[u] = { at: at }; });
            st.put({ v: 1, rows: m }, SIDE_UNDELIV_KEY);
          };
          tx.oncomplete = function () { console.log('§UNDELIVERED stamped=' + uus.length + ' (no delivery hook on this ledger: held for the team sync, not sent)'); resolve(); };
          tx.onerror = tx.onabort = function () { console.warn('§UNDELIVERED stamp failed ' + (tx.error && tx.error.message)); resolve(); };
        } catch (e) { console.warn('§UNDELIVERED stamp failed ' + (e && e.message)); resolve(); }
      });
    }
    // undeliveredStamps() -> Promise<{ <op_uuid>: { at } }> — the stamped rows not yet handed on ({} when none, or no IndexedDB). Read-only.
    function undeliveredStamps() {
      return new Promise(function (resolve) {
        if (!_IDB) { resolve({}); return; }
        try { var q = _IDB.transaction(SIDE_STORE, 'readonly').objectStore(SIDE_STORE).get(SIDE_UNDELIV_KEY); q.onsuccess = function () { resolve((q.result && q.result.rows) || {}); }; q.onerror = function () { resolve({}); }; }
        catch (e) { resolve({}); }
      });
    }
    // _sidePersist — Implementing ERP_OPLOG_APPEND_ONLY_FIX.md F1 — Witness: W-OPLOG-APPEND.
    // Appends the given kernel_ops row ids from `db` as INDIVIDUAL new records in the `ops` IndexedDB store
    // (add(), never put()) — replaces the old whole-DB export()+put() single-blob overwrite entirely. Two
    // tabs' concurrent commits now physically add() DIFFERENT, non-colliding records; neither can overwrite
    // the other's bytes (this alone makes S3's disjoint-field total-op-loss structurally impossible).
    // Returns a Promise so callers can await the append BEFORE releasing the cross-tab lock (F3) — a second
    // tab's refresh must never observe "committed but not yet appended".
    function _sidePersist(K, db, ids) {
      if (!db || !_IDB || !K || !ids || !ids.length) return Promise.resolve();
      try {
        var rows = K.rowsByIds(db, ids);
        var at = SYNC, stored = at && at.db === db && _changes(db) - at.n === rows.length;   // stored = these rows are the only change since the last read
        var _app = LEDGER ? _LF().appendRows(LEDGER.dir, LEDGER.name, rows, { tip: rows[0].prev_hash, locked: true }).then(function (r) { if (!r.ok) throw new Error('ledger file append refused: ' + r.why); return rows.map(function (x) { return 'file:' + x.id; }); })
                          : K.appendOpsRecords(_IDB, OPS_STORE, rows);
        return _app.then(function (keys) {
          if (stored && SYNC === at && !LEDGER) { at.n += rows.length; if (keys.every(function (k, i) { return k === at.key + 1 + i; })) at.key = keys[keys.length - 1]; }   // keys in between are another tab's: leave them to the next _catchUp
          rows.forEach(function (r, i) { console.log('§OPLOG-APPEND key=' + keys[i] + ' id=' + r.id + ' op_uuid=' + (r.op_uuid || 'null')); });
          _bimStoreSync(rows);
          return _stampUndelivered(rows).then(function () { return _relayPush(rows); }).then(function () { return _deliverCommitted(rows, db); });
        }).catch(function (e) { console.warn('§OPLOG-APPEND error', e && e.message); });
      } catch (e) { console.warn('§OPLOG-APPEND error', e && e.message); return Promise.resolve(); }
    }

    // rebuildSide — Implementing prompts/TEAMWORK_FRAMEWORK.md §13.1 (W1) — Witness: W-TEAM-SO. GENERIC, table-agnostic: the sidecar as a PROJECTION of the comm log: build(oldRows, K) → the full
    //   new row list; written through the SAME append-only `ops` store (new snapshots of every row, plus an `undone` tombstone for each id no longer present), under the SAME cross-tab lock.
    function rebuildSide(build) {
      var K = kernel();
      if (LEDGER && _unsupported('rebuildSide (Team rebuild)')) return Promise.resolve({ ok: false, reason: 'ledger file mode' });
      return new Promise(function (resolve) {
        withSidecar(function (db0) {
          if (!db0 || !K || !_IDB) { resolve({ ok: false, reason: 'sidecar/kernel/idb absent' }); return; }
          _withFreshSide(K, function (db, done) {
            var old = K.allRowsPlain(db);
            Promise.resolve(build(old, K)).then(function (rows) {
              // ids the projection no longer uses stay in the chain as undone rows (an undone row is still a chain member in readAll); persisting them AFTER the seal
              // left the stored chain with members the sealed chain skipped → verifyChain=FAIL(prev_hash link / group torn) on the next hydrate (film footage 2026-10-24)
              var have0 = {}; rows.forEach(function (r) { have0[r.id] = 1; });
              rows = rows.concat(old.filter(function (r) { return !have0[r.id]; }).map(function (r) { var t = {}; for (var k in r) t[k] = r[k]; t.undone = 1; t.prev_hash = null; t.op_hash = null; t.sig = null; t.gid = null; return t; }))
                         .sort(function (x, y) { return Number(x.id) - Number(y.id); });
              db.run('DELETE FROM kernel_ops'); K.replayRowsInto(db, rows); db.__tipFoldCache = null;   // tip_fold memo is stamped (maxId,n,undoneN): never trust it across a rebuild
              return Promise.resolve(K.sealChain(db)).then(function () {
                var nu = K.allRowsPlain(db), have = {}; nu.forEach(function (r) { have[r.id] = 1; });
                var tomb = old.filter(function (r) { return !have[r.id]; }).map(function (r) { var t = {}; for (var k in r) t[k] = r[k]; t.undone = 1; return t; });
                return K.appendOpsRecords(_IDB, OPS_STORE, nu.concat(tomb)).then(function () {
                  return Promise.resolve(K.verifyChain(db)).then(function (v) {
                    console.log('§TEAM-REBUILD rows=' + nu.length + ' was=' + old.length + ' tombstoned=' + tomb.length + ' verifyChain=' + (v && v.ok ? 'ok' : 'FAIL(' + (v && v.why) + ')'));
                    done(); resolve({ ok: true, rows: nu.length, tombstoned: tomb.length, verify: v });
                  });
                });
              });
            }).catch(function (e) { console.warn('§TEAM-REBUILD error', e && e.message); done(); resolve({ ok: false, reason: e && e.message }); });
          });
        });
      });
    }

    // _hydrateSide — Implementing ERP_OPLOG_APPEND_ONLY_FIX.md F2/F10 — Witness: W-OPLOG-APPEND / W-OPLOG-MIGRATE.
    // Builds a FRESH sql.js Database from the append-only `ops` IndexedDB store: read every record in key
    // order (cheap IDB cursor scan), replay each row back into a fresh kernel_ops table in that SAME order
    // (F2 — the rows already carry their sealed prev_hash/op_hash/sig; replay restores them verbatim, it
    // does not re-seal). On the FIRST hydrate of a pre-fix sidecar — no migration marker yet, AND the legacy
    // whole-blob still holds data under the old `log`/kernel_ops.db key — the legacy blob's rows are
    // exploded into individual `ops` records ONCE first (F10), so a pre-fix user's history carries forward
    // rather than starting empty. The legacy blob key is NEVER put()/deleted by this — read-only, always
    // (§Migration: "the old blob is never deleted by this migration"). Idempotent + best-effort: any
    // failure along the migration path falls back straight to the (possibly-still-empty) read-all hydrate —
    // it never blocks opening the sidecar.
    function _hydrateSide(idbDb, SQL, K, cb) {
      if (LEDGER) { _hydrateFromFile(SQL, K, cb); return; }
      function readAllAndBuild() {
        K.readOpsRecordsAfter(idbDb, OPS_STORE, null).then(function (rd) {
          var rows = rd.rows, db = new SQL.Database();
          K.ensureTable(db);
          K.replayRowsInto(db, rows); _markSync(db, rd.key);
          Promise.resolve(K.verifyChain(db)).then(function (v) {
            console.log('§OPLOG-HYDRATE ops=' + rows.length + ' tip=' + (v && v.tip ? v.tip : 'GENESIS') +
                        ' source=readAll' + (v && v.ok === false ? ' verifyChain=FAIL(' + v.why + ')' : ''));
            cb(db);
          }).catch(function () { cb(db); });
        }).catch(function (e) {
          console.warn('§OPLOG-HYDRATE readAll error', e && e.message);
          var db = new SQL.Database(); K.ensureTable(db); cb(db);
        });
      }
      var mtx;
      try { mtx = idbDb.transaction(SIDE_STORE, 'readonly'); } catch (e) { readAllAndBuild(); return; }
      var mreq = mtx.objectStore(SIDE_STORE).get(MIGRATE_MARKER_KEY);
      mreq.onsuccess = function () {
        if (mreq.result) { readAllAndBuild(); return; }   // already migrated → straight to read-all (F2)
        var greq;
        try { greq = idbDb.transaction(SIDE_STORE, 'readonly').objectStore(SIDE_STORE).get(SIDE_KEY); }
        catch (e) { readAllAndBuild(); return; }
        greq.onsuccess = function () {
          var legacyBuf = greq.result;
          if (!legacyBuf) {   // brand-new user, no legacy blob at all — mark migrated (nothing to migrate)
            try { idbDb.transaction(SIDE_STORE, 'readwrite').objectStore(SIDE_STORE).put(true, MIGRATE_MARKER_KEY); } catch (e) {}
            readAllAndBuild(); return;
          }
          var legacyDb;
          try { legacyDb = new SQL.Database(new Uint8Array(legacyBuf)); }
          catch (e) { console.warn('§OPLOG-MIGRATE legacy blob unreadable, skipping (blob preserved, never deleted)', e && e.message); readAllAndBuild(); return; }
          var legacyRows = K.allRowsPlain(legacyDb);
          K.appendOpsRecords(idbDb, OPS_STORE, legacyRows).then(function (keys) {
            try { idbDb.transaction(SIDE_STORE, 'readwrite').objectStore(SIDE_STORE).put(true, MIGRATE_MARKER_KEY); } catch (e) {}
            var n = keys ? keys.length : 0;   // appendOpsRecords resolves with the assigned autoKeys array, not a count
            Promise.resolve(K.verifyChain(legacyDb)).then(function (v) {
              console.log('§OPLOG-MIGRATE legacyOps=' + legacyRows.length + ' migratedOps=' + n + ' chainValid=' + !!(v && v.ok)); legacyDb.close();
              console.log('§OPLOG-BLOB-PRESERVED unchanged=true');   // F10: old key was only READ, never put()/deleted
              readAllAndBuild();
            }).catch(function () {
              console.log('§OPLOG-MIGRATE legacyOps=' + legacyRows.length + ' migratedOps=' + n + ' chainValid=false'); legacyDb.close();
              readAllAndBuild();
            });
          }).catch(function (e) {
            console.warn('§OPLOG-MIGRATE append error', e && e.message, '(legacy blob preserved, will retry next open)');
            readAllAndBuild();   // fail-open — never blocks opening
          });
        };
        greq.onerror = function () { readAllAndBuild(); };
      };
      mreq.onerror = function () { readAllAndBuild(); };
    }
    // _hydrateFromFile — §55: the sidecar built from the shared ledger file (rows verbatim, as readAllAndBuild does from IndexedDB). Peers' keys (the door's) are added to the signer first, so the verify below can pass.
    function _hydrateFromFile(SQL, K, cb) {
      _LF().readRows(LEDGER.dir, LEDGER.name).then(function (rows) {
        var db = new SQL.Database(); K.ensureTable(db); K.replayRowsInto(db, rows);
        return _addPeers(rows).then(function () { return _admit(db, rows, K); }).then(function () { _applyMarkers(db, rows, K); return Promise.resolve(K.verifyChain(db)); }).then(function (v) {
          console.log('§OPLOG-HYDRATE ops=' + rows.length + ' tip=' + (v && v.tip ? v.tip : 'GENESIS') + ' source=ledger-file' + (v && v.ok === false ? ' verifyChain=FAIL(' + v.why + ')' : '') + (_EXCLUDED.rows ? ' excluded=' + _EXCLUDED.rows : '')); cb(db);
        });
      }).catch(function (e) { console.warn('§OPLOG-HYDRATE ledger-file error', e && e.message); var db = new SQL.Database(); K.ensureTable(db); cb(db); });
    }
    // _applyMarkers — §61 (bim-compiler prompts/CLI_ERP_IVR.md, W-LEDGER-UNDO): the file's UNDO/REDO rows, read by the ONE rule (KernelOps.foldMarkers, the door's too). A marker the page did not
    //   admit (§59) is not applied; its targets get undone=1 in THIS in-memory sidecar only. window.__LEDGER_BREAK='nomarker' skips it (witness falsifier).
    function _applyMarkers(db, rows, K) {
      if (!K.foldMarkers || _ledgerBreak() === 'nomarker') return;
      var bad = (_EXCLUDED && _EXCLUDED.why) || {}, m = K.foldMarkers(rows, function (r) { return !!bad[r.id]; });
      if (!m.markers) return;
      if (m.undone.length) { db.run("UPDATE kernel_ops SET undone=1 WHERE undone=0 AND op_uuid IN (" + m.undone.map(function (u) { return "'" + String(u).replace(/'/g, "''") + "'"; }).join(',') + ")"); db.__tipFoldCache = null; }
      console.log('§LEDGER markers=' + m.markers + ' undone=' + m.undone.length);
    }
    // _ledgerMark — §61 rule 1: in file mode an undo/redo is ONE new signed row (UNDO/REDO, targets = the op_uuids the gesture fold just picked), committed under the file lock like any commit.
    function _ledgerMark(K, kind, pick, after) {
      _withFreshSide(K, function (freshDb, done) {
        var g = pick(freshDb), list = kind === 'UNDO' ? g.undone : g.redone, ids = list.map(function (u) { return u.id; });
        if (!ids.length) { console.log('§LEDGER ' + kind + ' nothing to ' + kind.toLowerCase()); done(); after(g, null); return; }
        var r = freshDb.exec('SELECT op_uuid FROM kernel_ops WHERE id IN (' + ids.join(',') + ') ORDER BY id'), uuids = r.length ? r[0].values.map(function (v) { return v[0]; }) : [];
        _serializeCommit(function () {
          return Promise.resolve(K.commitGroup(freshDb, [{ op_type: kind, params: { op_type: kind, targets: uuids } }], _commitMeta())).then(function (res) {
            if (!res || res.committed !== true) { console.warn('§LEDGER ' + kind + ' not committed ' + (res && res.reason)); after(g, null); return; }
            return _sidePersist(K, freshDb, res.ids).then(function () { console.log('§LEDGER ' + kind + ' row id=' + res.ids[0] + ' targets=' + uuids.length + ' gid=' + (g.gid || 'none')); after(g, res.ids[0]); });
          });
        }).catch(function (e) { console.warn('§LEDGER ' + kind + ' error', e && e.message); }).then(function () { done(); }, function () { done(); });
      });
    }
    // _admit — §59 (bim-compiler prompts/CLI_ERP_IVR.md): per-row ADMISSION. A row counts only if its signature verifies under this device's key or a pinned peer (v2: content hash, v1: op_hash; no signature: no).
    //   A group (gid) is admitted whole. Rows not admitted are marked undone=1 in THIS in-memory sidecar only (every fold reads undone=0), never in the file. Memoised by op_hash+sig. window.__LEDGER_BREAK='noenforce' skips it (witness falsifier).
    function _admit(db, rows, K) {
      _EXCLUDED = { rows: 0, ids: [] };
      var S = env.signer ? env.signer() : global.ErpSigner; if (!S || !S.verify || _ledgerBreak() === 'noenforce') return Promise.resolve();
      var bad = {}, byGid = {};
      return rows.reduce(function (acc, r) {
        return acc.then(function () {
          if (r.undone) return;   // already out of the fold (a legacy undo): not ours to judge
          var memo = r.op_hash + '|' + r.sig;
          if (_ADMIT[memo] !== undefined) { if (!_ADMIT[memo]) bad[r.id] = _ADMIT[memo + 'why'] || 'untrusted'; return; }
          var base = !r.sig ? null : (K._isV2(r.parameters) ? K._contentHash(r) : Promise.resolve(r.op_hash));
          return Promise.resolve(base).then(function (h) { return h ? S.verify(h, r.sig) : false; }).then(function (ok) {
            var why = !r.sig ? 'unsigned' : null; if (!ok && !why) { var k = null; try { k = JSON.parse(r.parameters).signed_by; } catch (e) {} why = (k && k !== S.pubKeyHex && _ROSTER.indexOf(k) < 0) ? 'unpinned' : 'forged'; }
            _ADMIT[memo] = !!ok; if (!ok) { _ADMIT[memo + 'why'] = why; bad[r.id] = why; }
          });
        });
      }, Promise.resolve()).then(function () {
        rows.forEach(function (r) { if (r.gid != null && bad[r.id]) byGid[r.gid] = bad[r.id]; });
        rows.forEach(function (r) { if (r.gid != null && byGid[r.gid] && !bad[r.id] && !r.undone) bad[r.id] = byGid[r.gid] + '-group'; });   // the torn-group rule
        var ids = Object.keys(bad).map(Number).sort(function (a, b) { return a - b; });
        if (ids.length) { db.run('UPDATE kernel_ops SET undone=2 WHERE id IN (' + ids.join(',') + ')'); db.__tipFoldCache = null;   // §61 rule 3: 2 = not trusted (out of every fold, which reads undone=0), never redone (redo reads undone=1)
          var why = {}; ids.forEach(function (i) { var w = String(bad[i]).replace(/-group$/, ''); why[w] = (why[w] || 0) + 1; });
          console.log('§LEDGER excluded rows=' + ids.length + ' ids=' + ids.slice(0, 20).join(',') + ' why=' + JSON.stringify(why)); }
        _EXCLUDED = { rows: ids.length, ids: ids, why: bad };
      });
    }
    // _addPeers — §58: ONLY pinned keys become peers. A key the file names (`signed_by`) that is neither this device's nor pinned is REPORTED (ledgerInfo().unpinned, §LEDGER unpinned) and its rows fail verifyChain.
    //   LEDGER_PIN_BREAK 'tofu' (window.__LEDGER_BREAK = 'tofu') is the old add-everything rule, kept only as the witness falsifier.
    function _fp(spkiHex) {
      var b = new Uint8Array(spkiHex.length / 2); for (var i = 0; i < b.length; i++) b[i] = parseInt(spkiHex.substr(i * 2, 2), 16);
      return global.crypto.subtle.digest('SHA-256', b).then(function (d) { var h = Array.prototype.map.call(new Uint8Array(d), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').slice(0, 16); return h.replace(/(.{4})(?=.)/g, '$1-'); });
    }
    function _addPeers(rows) {
      var S = env.signer ? env.signer() : global.ErpSigner, seen = {}, n = {}, ps = [];
      if (!S || !S.addPeer) return Promise.resolve();
      rows.forEach(function (r) { var k; try { k = JSON.parse(r.parameters).signed_by; } catch (e) { k = null; } if (k && k !== S.pubKeyHex) { n[k] = (n[k] || 0) + 1; if (!seen[k]) { seen[k] = 1; if (_ROSTER.indexOf(k) >= 0 || _ledgerBreak() === 'tofu') ps.push(S.addPeer(k)); } } });
      var unk = Object.keys(n).filter(function (k) { return _ROSTER.indexOf(k) < 0 && _ledgerBreak() !== 'tofu'; });
      return Promise.all(ps).then(function () { return Promise.all(unk.map(function (k) { return _fp(k).then(function (fp) { console.log('§LEDGER unpinned key fp=' + fp + ' rows=' + n[k]); return { kid: k, fp: fp, rows: n[k] }; }); })); }).then(function (u) { _UNPINNED = u; });
    }
    function ledgerSetRoster(list) { _ROSTER = (list || []).slice(); _ADMIT = {}; return _ROSTER.length; }
    // ledgerPin — trust one key the file named: it joins the roster, the sidecar is re-read from the file so verifyChain sees it. Resolves {ok, roster}; the caller (ledger_ui.js) saves the roster.
    function ledgerPin(kid) {
      var K = kernel();
      return new Promise(function (resolve) {
        if (!LEDGER || !K || !_SQL) { resolve({ ok: false, reason: 'not attached' }); return; }
        if (_ROSTER.indexOf(kid) < 0) _ROSTER.push(kid);
        _ADMIT = {};   // a pinned key re-admits the rows it signed: forget every cached refusal
        console.log('§LEDGER pinned key ' + kid.slice(0, 16) + '...');
        _hydrateSide(_IDB, _SQL, K, function (db) { _setSide(db); resolve({ ok: true, roster: _ROSTER.slice() }); });
      });
    }
    // ledgerUnpin — §62 (bim-compiler prompts/CLI_ERP_IVR.md, W-LEDGER-ROSTER): take trust back. The key leaves the roster AND the signer's peers, the sidecar is re-read from the file, so its rows stop counting
    //   (all of them, past ones too: the file has no trusted clock). Resolves {ok, roster}; the caller (ledger_ui.js) saves the roster.
    function ledgerUnpin(kid) {
      var K = kernel();
      return new Promise(function (resolve) {
        if (!LEDGER || !K || !_SQL) { resolve({ ok: false, reason: 'not attached' }); return; }
        _ROSTER = _ROSTER.filter(function (k) { return k !== kid; }); _ADMIT = {};
        var SG = env.signer ? env.signer() : global.ErpSigner; if (SG && SG.removePeer) SG.removePeer(kid);
        console.log('§LEDGER untrusted key ' + kid.slice(0, 16) + '...');
        _hydrateSide(_IDB, _SQL, K, function (db) { _setSide(db); resolve({ ok: true, roster: _ROSTER.slice() }); });
      });
    }
    function ledgerRoster() { return _ROSTER.slice(); }
    // _catchUp — what _withFreshSide needs is the store's CURRENT rows, not a rebuild: the store only grows, so a sidecar that still equals the store as last read takes the records behind that key (another
    //   tab's), checks those, and is current. Before, every commit read, inserted and verified the whole history again, so a save took longer the longer the ledger (W-LEDGER-MEMORY M4).
    //   SYNC = { db, key, n }: this sidecar, the last key read, and SQLite's count of changed rows on it at that moment. Any change that was not also stored (a failed append, a rolled back group, a compaction, a
    //   branch accepted in memory) moves the count, and the sidecar is rebuilt whole as before; so are the ledger-file mode (admission), a store written anew, a task still running, a chain that did not verify.
    var SYNC = null;
    function _changes(db) { return Number(db.exec('SELECT total_changes()')[0].values[0][0]); }
    function _markSync(db, key) { SYNC = key == null ? null : { db: db, key: key, n: _changes(db) }; }
    function _catchUp(K) {
      var at = SYNC, db = SIDE, ok = function () { return !!(at && db && SIDE === db && SYNC === at && at.db === db && !LEDGER && !db.__ledgerTask && db.__krnVerifiedTip && _changes(db) === at.n); };
      if (!ok()) return Promise.resolve(null);
      return K.readOpsRecordsAfter(_IDB, OPS_STORE, at.key).then(function (rd) {
        if (!rd.held || !ok()) return null;
        var had = 0; rd.rows.forEach(function (r) { var m = K.rowsByIds(db, [r.id])[0]; if (m && Object.keys(m).every(function (c) { return m[c] === (r[c] === undefined ? null : r[c]); })) had++; else K.replayRowsInto(db, [r]); });
        _markSync(db, rd.key);
        return Promise.resolve(K.verifyChainIncremental(db)).then(function (v) { console.log('§OPLOG-HYDRATE ops=' + (v && v.len) + ' tip=' + (v && v.tip) + ' source=catchUp new=' + (rd.rows.length - had) + (v && v.ok === false ? ' verifyChain=FAIL(' + v.why + ')' : '')); return v && v.ok ? db : null; });
      }).catch(function (e) { console.warn('§OPLOG-HYDRATE catchUp error', e && e.message); return null; });
    }
    // _withFreshSide — Implementing ERP_OPLOG_APPEND_ONLY_FIX.md F3/F4 — Witness: W-COMMIT-LOCK.
    // Re-hydrates SIDE from the ops store's CURRENT contents (a full read-all + replay via _hydrateSide —
    // correctness over micro-perf for this CORE pass; §Cross-tab coordination: "either is correct, the
    // former is cheaper") and hands the FRESH db to `task`, while holding the navigator.locks cross-tab
    // mutex — so a second tab's commit can only begin gating/sealing AFTER the first tab's just-appended
    // rows are visible to it. This is what closes the S4 gap that per-op storage (F1) alone does not: two
    // tabs can no longer both seal against the SAME stale tip. `task(freshDb, done)` MUST call done() when
    // the whole critical section (gate→seal→append) has finished, so the lock isn't released early.
    // No navigator.locks support (older browser) → falls back to running unlocked (best-effort, same
    // residual cross-tab risk as pre-fix; logged ONCE so the degradation is visible, never silent).
    function _withFreshSide(K, task) {
      function run(done) {
        if (!_IDB || !_SQL) { task(SIDE, done); return; }
        if (LEDGER && _ledgerBreak() !== 'nolock') {   // §55 rule 2: the file lock spans hydrate -> seal -> append, so the door cannot land a line in between
          _LF().lockAcquire(LEDGER.dir, LEDGER.name).then(function (lk) {
            _hydrateSide(_IDB, _SQL, K, function (freshDb) { _runTask(freshDb, task, function () { Promise.resolve(lk.release()).then(done, done); }); });
          }, function (e) { console.warn('§LEDGER lock error', e && e.message); toast('The ledger file is busy - nothing was saved. Try again.'); done(); });
          return;
        }
        _catchUp(K).then(function (db) { if (db) _runTask(db, task, done); else _hydrateSide(_IDB, _SQL, K, function (freshDb) { _runTask(freshDb, task, done); }); });
      }
      if (typeof navigator !== 'undefined' && navigator.locks && navigator.locks.request) {
        return navigator.locks.request(SIDE_LOCK_NAME, function () {
          return new Promise(function (resolve) { run(resolve); });
        });
      }
      if (!_warnedNoLock) { _warnedNoLock = true; console.warn('§COMMIT-LOCK unavailable (no navigator.locks) — cross-tab serialization NOT active this session'); }
      return new Promise(function (resolve) { run(resolve); });
    }
    // withSidecar — lazily build/hydrate the sidecar log DB (a separate sql.js Database), ensure the kernel
    // table, then run cb(SIDE). cb(null) if sql.js/kernel unavailable (caller falls back to dry-run).
    // Implementing ERP_OPLOG_APPEND_ONLY_FIX.md F2/F10 — Witness: W-OPLOG-APPEND / W-OPLOG-MIGRATE: hydration
    // is now read-all-and-replay from the `ops` store (via _hydrateSide), not a single fixed blob key.
    function withSidecar(cb) {
      if (SIDE) { cb(SIDE); return; }
      SIDE_CBS.push(cb);
      if (SIDE_PENDING) return;
      var K = kernel();
      var initSql = env.initSql || (typeof global.initSqlJs === 'function' ? function () { return global.initSqlJs({ locateFile: function (f) { return '../common/lib/' + f; } }); } : null);
      if (!initSql || !K) { _flushSideCbs(null); return; }
      SIDE_PENDING = true;
      initSql().then(function (SQL) {
        _sideIdb(function (idbDb) {
          if (!idbDb) {
            try { SIDE = new SQL.Database(); K.ensureTable(SIDE); } catch (e) { SIDE = null; }
            _flushSideCbs(SIDE); return;
          }
          _SQL = SQL; _IDB = idbDb;   // remembered for the cross-tab refresh (F3) and future persists
          _hydrateSide(idbDb, SQL, K, function (db) { _setSide(db); _flushSideCbs(SIDE); });
        });
      }).catch(function () { _flushSideCbs(null); });
    }

    // attachLedger — §55 (bim-compiler prompts/CLI_ERP_IVR.md): make a folder's JSONL the sidecar. Under the file lock it JOINS the page's own IndexedDB history once (rows whose op_uuid the file already holds are
    //   dropped; an empty file takes the rows verbatim; otherwise they are rebased onto the file's tip: ids shifted, chain re-sealed by KernelOps.sealFrom, a v2 sig kept, a v1 row signed again by this device),
    //   then hydrates from the file. The IndexedDB rows stay where they are. dir = a FileSystemDirectoryHandle (or a same-shaped fake). Resolves {ok, joined, fileRows} | {ok:false, reason}.
    function attachLedger(dir, name) {
      name = name || 'ops.jsonl';
      var K = kernel(), LF = _LF();
      return new Promise(function (resolve) {
        if (!K || !LF) { resolve({ ok: false, reason: 'kernel or ledger_file.js absent' }); return; }
        if (LEDGER) { resolve({ ok: false, reason: 'already attached' }); return; }
        withSidecar(function (db0) {
          if (!db0 || !_IDB || !_SQL) { resolve({ ok: false, reason: 'sidecar/IndexedDB absent' }); return; }
          LF.lockAcquire(dir, name).then(function (lk) {
            function fin(r) { Promise.resolve(lk.release()).then(function () { resolve(r); }, function () { resolve(r); }); }
            Promise.all([LF.readRows(dir, name), K.readAllOpsRecords(_IDB, OPS_STORE)]).then(function (res) {
              var fileRows = res[0], tmp = new _SQL.Database(); K.ensureTable(tmp); K.replayRowsInto(tmp, res[1]);
              var have = {}; fileRows.forEach(function (r) { have[r.op_uuid] = 1; });
              var todo = _ledgerBreak() === 'nojoin' ? [] : K.allRowsPlain(tmp).filter(function (r) { return !have[r.op_uuid]; }).sort(function (a, b) { return Number(a.id) - Number(b.id); });
              tmp.close();
              var tip = fileRows.length ? fileRows[fileRows.length - 1].op_hash : LF.GENESIS, rows = todo;
              var made = Promise.resolve();
              if (todo.length && fileRows.length) {   // rebase onto the file's tip
                var base = Number(fileRows[fileRows.length - 1].id), jdb = new _SQL.Database(); K.ensureTable(jdb); K.replayRowsInto(jdb, fileRows);
                var shifted = todo.map(function (r, i) { var t = {}; for (var k in r) t[k] = r[k]; t.id = base + i + 1; t.prev_hash = null; t.op_hash = null; if (!K._isV2(r.parameters)) t.sig = null; return t; });
                K.replayRowsInto(jdb, shifted);
                made = Promise.resolve(K.sealFrom(jdb)).then(function () { rows = K.rowsByIds(jdb, shifted.map(function (r) { return r.id; })); jdb.close(); });
              }
              return made.then(function () { return rows.length ? LF.appendRows(dir, name, rows, { tip: tip, locked: true }) : { ok: true }; }).then(function (r) {
                if (!r.ok) { console.warn('§LEDGER attach append refused: ' + r.why); fin({ ok: false, reason: 'append ' + r.why }); return; }
                LEDGER = { dir: dir, name: name };
                _hydrateSide(_IDB, _SQL, K, function (db) { _setSide(db); console.log('§LEDGER attached name=' + name + ' fileRows=' + fileRows.length + ' joined=' + rows.length + ' rebased=' + (todo.length && fileRows.length ? 'Y' : 'N')); fin({ ok: true, joined: rows.length, fileRows: fileRows.length }); });
              });
            }).catch(function (e) { console.warn('§LEDGER attach error', e && e.message); fin({ ok: false, reason: e && e.message }); });
          }, function (e) { resolve({ ok: false, reason: 'lock: ' + (e && e.message) }); });
        });
      });
    }
    // detachLedger — back to the IndexedDB sidecar. Rows written to the file after the attach stay in the file (the page does not copy them back).
    function detachLedger() { LEDGER = null; _setSide(null); SIDE_PENDING = false; _UNPINNED = []; _EXCLUDED = { rows: 0, ids: [] }; console.log('§LEDGER detached (rows made while attached stay in the file)'); return true; }
    function ledgerInfo() { return { attached: !!LEDGER, name: LEDGER && LEDGER.name, unpinned: _UNPINNED.slice(), roster: _ROSTER.length, excluded: { rows: _EXCLUDED.rows, ids: _EXCLUDED.ids.slice() }, rows: SIDE ? (SIDE.exec('SELECT COUNT(*) FROM kernel_ops')[0] || { values: [[0]] }).values[0][0] : null }; }

    // _serializeCommit — run a signed commit EXCLUSIVELY. commitGroup is async (it awaits crypto.subtle.digest to
    // seal the hash chain), so two commits launched on the same sidecar db interleave at the await points and TEAR
    // the chain — the grid gear-batch fans N completes synchronously, the exact trigger (a later row's write was
    // silently lost). Chain every signed commit through ONE queue: each reads a stable tip, seals + persists, then
    // the next begins. task() must return a Promise; a rejected task must not wedge the queue. (S1/J5 hardening.)
    var _commitChain = Promise.resolve();
    function _serializeCommit(task) {
      var run = _commitChain.then(task, task);
      _commitChain = run.catch(function () {});
      return run;
    }

    // _resolveOpRefs — §KIND2-READBACK (prompts/AGENT_QUEUE.md §K2RB.4). A KIND-2 generator commits a NEW
    // parent document and its lines in ONE group, so a line's parent FK cannot be written by the caller:
    // a listTip-created row's pk is the SYNTHETIC negated kernel-op id, which does not exist until the
    // group is staged. The placeholder {__opRef:i} means "the pk of the row op i creates" and is resolved
    // HERE, inside the same _withFreshSide window commitGroup is about to stage against — so this is a
    // READ of the id law the kernel already relies on itself, not a prediction across a gap:
    //   kernel_ops.js:526-530 — "The staged ops will receive ids = max(id)+1..+N on insert … They are
    //   contiguous because INTEGER PRIMARY KEY auto-increments monotonically and this group is a single
    //   transaction."
    // and crud_core.listTip:414 gives a CRUD_CREATE row the pk `-opId`. Hence op i ⇒ pk -(nextId+i).
    // Returns a COPY (never mutates the caller's ops); an unresolvable ref is left as-is and logged, so a
    // shape this does not understand fails loudly instead of committing a silent null FK.
    function _resolveOpRefs(db, ops) {
      var hasRef = ops.some(function (o) { return o && o.id && typeof o.id === 'object' && o.id.__opRef != null; }) || ops.some(function (o) {
        var f = o && o.fields; if (!f) return false;
        for (var k in f) if (f.hasOwnProperty(k) && ((f[k] && typeof f[k] === 'object' && f[k].__opRef != null) || (typeof f[k] === 'string' && f[k].indexOf('{{opref:') >= 0))) return true;
        return false;
      }) || ops.some(function (o) { var c = o && o.changes; if (!c) return false;      // FS-16: an UPDATE may point at a row this group creates
        for (var k in c) if (c.hasOwnProperty(k) && c[k] && c[k].new && typeof c[k].new === 'object' && c[k].new.__opRef != null) return true; return false; });
      if (!hasRef) return ops;
      var nextId = null;
      try { var r = db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops'); if (r.length) nextId = Number(r[0].values[0][0]) + 1; } catch (e) { nextId = null; }
      if (nextId == null) { console.warn('§CRUD-GROUP-OPREF cannot read kernel_ops MAX(id) — leaving refs unresolved'); return ops; }
      var resolved = 0, unresolved = 0;
      var out = ops.map(function (o) {
        if (o && o.id && typeof o.id === 'object' && o.id.__opRef != null) { var oi = Number(o.id.__opRef); var oc = {}; for (var op2 in o) if (o.hasOwnProperty(op2)) oc[op2] = o[op2]; oc.id = -(nextId + oi); o = oc; resolved++; }   // model_layer: UPDATE of a row this group creates
        if (o && o.changes && !o.fields) {                                    // FS-16: CRUD_UPDATE changes[k].new = {__opRef}
          var ch2 = {}, anyC = false;
          for (var ck in o.changes) if (o.changes.hasOwnProperty(ck)) {
            var cv = o.changes[ck];
            if (cv && cv.new && typeof cv.new === 'object' && cv.new.__opRef != null) {
              var ci = Number(cv.new.__opRef);
              if (ci >= 0 && ci < ops.length) { ch2[ck] = { old: cv.old, new: -(nextId + ci) }; resolved++; anyC = true; continue; }
              unresolved++;
            }
            ch2[ck] = cv;
          }
          if (!anyC) return o;
          var cc = {}; for (var cp in o) if (o.hasOwnProperty(cp)) cc[cp] = o[cp]; cc.changes = ch2; return cc;
        }
        if (!o || !o.fields) return o;
        var f2 = {}, any = false;
        for (var k in o.fields) if (o.fields.hasOwnProperty(k)) {
          var v = o.fields[k];
          if (v && typeof v === 'object' && v.__opRef != null) {
            var idx = Number(v.__opRef);
            if (idx >= 0 && idx < ops.length) { f2[k] = -(nextId + idx); resolved++; any = true; continue; }
            unresolved++;
          }
          if (typeof v === 'string' && v.indexOf('{{opref:') >= 0) {   // §UDP-7 an id inside a text (the AD_Note Reference): the same id law, as text
            v = v.replace(/\{\{opref:(\d+)\}\}/g, function (m, d) { var ix = Number(d); if (ix >= 0 && ix < ops.length) { resolved++; return String(-(nextId + ix)); } unresolved++; return m; }); any = true;
          }
          f2[k] = v;
        }
        if (!any && !unresolved) return o;
        var c = {}; for (var p in o) if (o.hasOwnProperty(p)) c[p] = o[p];
        c.fields = f2; return c;
      });
      console.log('§CRUD-GROUP-OPREF nextId=' + nextId + ' resolved=' + resolved + ' unresolved=' + unresolved +
                  ' (a line\'s parent FK = the synthetic pk listTip will give its header op)');
      return out;
    }


    // sealAndPersist — the commit core both the ERP's single-op save (crud_overlay._commitCrudSealed) and a multi-op group share: K.commitGroup -> (incremental) verifyChain -> persist.
    //   Must run inside withFreshSide. Resolves {res, v} (res.committed !== true = nothing sealed, nothing persisted).
    function sealAndPersist(K, db, groupOps) {
      return Promise.resolve(K.commitGroup(db, groupOps, _commitMeta())).then(function (res) {
        if (!res || res.committed !== true) return { res: res, v: null };
        // T7 fix 2 (W-T7-INC): hot-path verify is tip-cached incremental (first call of a session is full).
        return Promise.resolve((K.verifyChainIncremental || K.verifyChain)(db)).then(function (v) {
          return _sidePersist(K, db, res.ids).then(function () { return { res: res, v: v }; });
        });
      });
    }
    // applyOpGroup — commit a MULTI-op result as ONE atomic signed op-group (moved from crud_overlay.js; Implementing ERP_BUSINESS_CYCLE_E2E.md §Fix 2026-07-22).
    //   cb(result) = {committed, gid?, ids?, sealed?, verifyOk?, reason?}. after(res, groupOps) (optional, page-side) runs once the group is persisted, before cb: the overlay's observed-events + overlay:committed.
    function applyOpGroup(ops, cb, after) {
      cb = cb || function () {};
      if (!ops || !ops.length) { cb({ committed: false, reason: 'empty-group' }); return; }
      var K = kernel();
      withSidecar(function (db) {
        if (!db || !K || typeof K.commitGroup !== 'function') { console.log('§CRUD-GROUP kernel/sql.js absent — cannot commit'); cb({ committed: false, reason: 'kernel/sql.js absent' }); return; }
        _withFreshSide(K, function (freshDb, done) {
          var groupOps = _resolveOpRefs(freshDb, ops).map(function (o) { return { op_type: o.op_type, params: o }; });
          sealAndPersist(K, freshDb, groupOps).then(function (r) {
            var res = r.res, v = r.v;
            if (!res || res.committed !== true) {
              console.warn('§CRUD-GROUP commitGroup not-committed reason=' + (res && res.reason || '?'));
              cb({ committed: false, reason: (res && res.reason) || 'not-committed' }); done(); return;
            }
            console.log('§CRUD-GROUP-PERSIST ops=' + res.ids.length + ' source=sidecar gid=' + res.gid + ' sealed=' + res.sealed + ' verifyChain=' + (v && v.ok ? 'ok' : 'FAIL'));
            if (after) after(res, groupOps);
            cb({ committed: true, gid: res.gid, ids: res.ids, sealed: res.sealed, verifyOk: !!(v && v.ok) });
            done();
          }).catch(function (er) { console.warn('§CRUD-GROUP commit error', er && er.message); cb({ committed: false, reason: 'error: ' + (er && er.message) }); done(); });
        });
      });
    }
    // readTable — the rows of `table` as a reader sees them: the BASE database's rows folded with the signed tip (CrudCore.listTip), projected onto the base table's columns. Resolves
    //   {rows, created, updated, hidden} once the sidecar is hydrated; without a sidecar the base rows are returned unfolded (fold:false).
    function readTable(table) {
      return new Promise(function (resolve) {
        withSidecar(function (sdb) {
          withBundle(function (db) {
            if (!db) { resolve({ rows: [], fold: false, error: 'no base db' }); return; }
            var res = db.exec('SELECT * FROM "' + table + '"'), base = [];
            if (res.length) base = res[0].values.map(function (v) { var o = {}; res[0].columns.forEach(function (c, i) { o[c.toLowerCase()] = v[i]; }); return o; });
            if (!sdb || !CORE || typeof CORE.listTip !== 'function') { resolve({ rows: base, fold: false }); return; }
            var folded = CORE.listTip(sdb, table, table + '_id', base, null), ti = db.exec('PRAGMA table_info("' + table + '")'), cols = ti.length ? ti[0].values.map(function (r) { return String(r[1]).toLowerCase(); }) : null;
            var rows = ((folded && folded.rows) || base).map(function (r) {
              var low = {}; for (var k in r) if (Object.prototype.hasOwnProperty.call(r, k)) low[String(k).toLowerCase()] = r[k];
              if (!cols) return low;
              var o = {}; cols.forEach(function (c) { o[c] = low[c] === undefined ? null : low[c]; }); return o;
            });
            resolve({ rows: rows, fold: true, created: (folded && folded.created) || [], updated: (folded && folded.updated) || [], hidden: (folded && folded.hidden) || [] });
          });
        });
      });
    }

    // deviceLogin — WO-36 D: who is signed in to the ERP on THIS device, read from the ledger (the page writes one ad_session row at login, erp/idempiere.html _sessionOpen, and sets Processed=Y at logout).
    //   The newest created ad_session row of the signed tip that is not closed. {actor, clientId, orgId, roleId, session} | null (no login on record: callers refuse, they never guess a user).
    function deviceLogin() {
      var sdb = SIDE; if (!sdb || !CORE || typeof CORE.listTip !== 'function') return null;
      var base = [];
      withBundle(function (db) { try { var r = db.exec('SELECT * FROM ad_session'); if (r.length) base = r[0].values.map(function (v) { var o = {}; r[0].columns.forEach(function (c, i) { o[c.toLowerCase()] = v[i]; }); return o; }); } catch (e) { base = []; } });
      var f = CORE.listTip(sdb, 'ad_session', 'ad_session_id', base, null), made = {}; (f.created || []).forEach(function (id) { made[String(id)] = 1; });
      var open = (f.rows || []).filter(function (r) { return made[String(r.ad_session_id)] && String(r.processed == null ? 'N' : r.processed) !== 'Y'; });
      if (!open.length) return null;
      open.sort(function (a, b) { return Math.abs(Number(b.ad_session_id)) - Math.abs(Number(a.ad_session_id)); });
      var r0 = open[0];
      return { actor: r0.createdby, clientId: r0.ad_client_id, orgId: r0.ad_org_id, roleId: r0.ad_role_id, session: r0.ad_session_id };
    }

    var self = {
      OPS_STORE: OPS_STORE, create: null,
      withSidecar: withSidecar, withFreshSide: _withFreshSide, sidePersist: _sidePersist, undeliveredStamps: undeliveredStamps, serializeCommit: _serializeCommit, resolveOpRefs: _resolveOpRefs,
      sealAndPersist: sealAndPersist, applyOpGroup: applyOpGroup, readTable: readTable, rebuildSide: rebuildSide, ledgerMark: _ledgerMark, unsupported: _unsupported,
      sidecarTouches: _sidecarTouches, tipShadowOn: _tipShadowOn, tipShadowOff: _tipShadowOff, tipTablesFor: _tipTablesFor, sideTables: _sideTables, modelQuery: _modelQuery, withTipQuery: withTipQuery,
      attachLedger: attachLedger, detachLedger: detachLedger, ledgerInfo: ledgerInfo, ledgerSetRoster: ledgerSetRoster, ledgerPin: ledgerPin, ledgerUnpin: ledgerUnpin, ledgerRoster: ledgerRoster, ledgerFp: _fp,
      kernel: kernel, deviceLogin: deviceLogin
    };
    // live state, read by the page through these (the moved code keeps its closure variables)
    Object.defineProperty(self, 'SIDE', { get: function () { return SIDE; }, enumerable: true });
    Object.defineProperty(self, 'LEDGER', { get: function () { return LEDGER; }, enumerable: true });
    Object.defineProperty(self, 'IDB', { get: function () { return _IDB; }, enumerable: true });
    Object.defineProperty(self, 'SQL', { get: function () { return _SQL; }, enumerable: true });
    return self;
  }
  var LedgerCore = { create: create };
  if (typeof module !== 'undefined' && module.exports) module.exports = LedgerCore;
  if (root) root.LedgerCore = LedgerCore;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
