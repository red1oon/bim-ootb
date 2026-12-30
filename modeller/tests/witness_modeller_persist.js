#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-MODELLER-PERSIST: the Modeller asks the browser to keep its saved data. Read the log after every run.
 *
 * Issue under test (bim-ootb #4217; BIMCompiler prompts/MODELLER_MASTER.md §2026-10-06 FINDING + the 2026-12-20 sweep row 30): the Modeller keeps its
 * signed op-log in localStorage + IndexedDB (bonsai_oplog.js _save) and never called navigator.storage.persist(), so the browser could evict it
 * (Safari's 7-day rule). The Viewer and ERP ask; the Modeller must too, ONCE, on its first autosave, through the ONE existing implementation
 * (common/file_store.js persist(), loaded lazily by bonsai_oplog.js _askPersist) — never a second `persist(` call of its own.
 *
 * REAL bonsai_oplog.js + REAL kernel_ops.js + REAL common/file_store.js, node-shimmed. The shim's document/head.appendChild plays the browser's script loader:
 * it resolves the script's src against the page URL and runs that real file, then fires onload.
 * Env OPLOG_FILE=<path> runs the witness against another copy of bonsai_oplog.js (the red control: main's copy).
 *
 *   P1 before the first autosave: the browser has been asked 0 times and file_store.js is NOT loaded (lazy: boot cost 0)
 *   P2 after the first commit (autosave): asked exactly 1 time, through FileStore.persist (`§FILESTORE-PERSIST granted=true`)
 *   P3 five more commits: still 1 (once per page)
 *   P4 a browser with no storage API: the edit is still saved (localStorage written), nothing throws, FileStore says `granted=unsupported`
 *   P5 one implementation: bonsai_oplog.js holds no `storage.persist(` call of its own
 */
'use strict';
var fs = require('fs'), path = require('path');
var ROOT = path.join(__dirname, '..'), REPO = path.join(ROOT, '..');
var OPLOG = process.env.OPLOG_FILE || path.join(ROOT, 'bonsai_oplog.js');

// ── node shims ──
global.window = global.window || {};
global.location = { href: 'http://localhost/modeller/bonsai_oplog.js' };
if (typeof global.crypto === 'undefined') global.crypto = require('crypto').webcrypto;
var _store = {}, lsWrites = 0;
global.localStorage = { getItem: k => (k in _store ? _store[k] : null), setItem: (k, v) => { lsWrites++; _store[k] = String(v); }, removeItem: k => { delete _store[k]; } };
var asks = 0, fsLoads = 0, FS_PATH = path.join(REPO, 'common', 'file_store.js');
function setNavigator(n) { window.navigator = n; Object.defineProperty(globalThis, 'navigator', { value: n, configurable: true, writable: true }); }   // file_store.js reads the bare `navigator`
function browserWithStorage() { setNavigator({ storage: { persist: function () { asks++; return Promise.resolve(true); } } }); }
global.document = {
  createElement: function (t) { return { tag: t }; },
  head: { appendChild: function (s) {
    var u = new URL(s.src), file = path.join(REPO, decodeURIComponent(u.pathname));
    setTimeout(function () {
      if (!fs.existsSync(file)) return s.onerror && s.onerror(new Error('404 ' + file));
      if (file === FS_PATH) fsLoads++;
      delete require.cache[require.resolve(file)]; require(file);       // the real file, run as the browser would
      if (s.onload) s.onload();
    }, 0);
  } }
};
browserWithStorage();
require(path.join(ROOT, 'kernel_ops.js'));
var initSqlJs = require(path.join(ROOT, 'lib', 'sql-wasm.js'));
var wasmBinary = fs.readFileSync(path.join(ROOT, 'lib', 'sql-wasm.wasm'));
window.initSqlJs = function () { return initSqlJs({ wasmBinary: wasmBinary }); };
window.Bonsai = { foldChainToScene: async function (ops) { return { solids: ops.length, triangleCount: 0 }; },
  author: async function () { return { triangleCount: 0 }; }, clearKernelCache: function () {} };
require(OPLOG);
var O = window.Bonsai.oplog;

var pass = 0, fail = 0;
function chk(name, cond, extra) { if (cond) { pass++; console.log('  ✅ ' + name + (extra ? '  ' + extra : '')); } else { fail++; console.log('  ❌ ' + name + (extra ? '  ' + extra : '')); } }
var tick = function () { return new Promise(function (r) { setTimeout(r, 30); }); };

(async function () {
  console.log('═══ W-MODELLER-PERSIST — the Modeller asks for persistent storage once (oplog=' + path.relative(REPO, OPLOG) + ') ═══');
  if (!fs.existsSync(FS_PATH)) { console.log('§MODELLER-PERSIST INCONCLUSIVE common/file_store.js not found'); process.exit(2); }
  await O._ensureDb(); await tick();
  console.log('§MODELLER-PERSIST before-first-save asks=' + asks + ' file_store_loads=' + fsLoads + ' localStorage_writes=' + lsWrites);
  chk('P1 before the first autosave: asked 0, file_store.js not loaded', asks === 0 && fsLoads === 0 && !window.FileStore, 'asks=' + asks + ' loads=' + fsLoads);

  await O.commit({ op_type: 'GEOM_EXTRUDE', parameters: { w: 1 } }, {}); await tick();
  console.log('§MODELLER-PERSIST after-first-commit asks=' + asks + ' file_store_loads=' + fsLoads + ' localStorage_writes=' + lsWrites);
  chk('P2 after the first commit: asked exactly once, through FileStore.persist', asks === 1 && fsLoads === 1 && !!window.FileStore, 'asks=' + asks + ' loads=' + fsLoads);

  for (var i = 2; i <= 6; i++) await O.commit({ op_type: 'GEOM_EXTRUDE', parameters: { w: i } }, {});
  await tick();
  console.log('§MODELLER-PERSIST after-six-commits asks=' + asks + ' file_store_loads=' + fsLoads);
  chk('P3 five more commits: still asked once, file_store.js loaded once', asks === 1 && fsLoads === 1, 'asks=' + asks + ' loads=' + fsLoads);

  // P4: a fresh page whose browser has no storage API (an old browser, or storage disabled)
  delete window.FileStore; setNavigator({}); O._persistAsked = false; asks = 0; fsLoads = 0; var w0 = lsWrites, threw = false;
  try { await O.commit({ op_type: 'GEOM_EXTRUDE', parameters: { w: 7 } }, {}); await tick(); } catch (e) { threw = true; console.log('  threw: ' + e.message); }
  console.log('§MODELLER-PERSIST no-storage-api asks=' + asks + ' file_store_loads=' + fsLoads + ' localStorage_writes=' + (lsWrites - w0) + ' threw=' + threw);
  chk('P4 no storage API: no throw, the edit is still saved, the store answered "unsupported" without asking', !threw && lsWrites > w0 && asks === 0 && fsLoads === 1 && !!window.FileStore, 'saved=' + (lsWrites - w0));

  var src = fs.readFileSync(OPLOG, 'utf8');
  var own = (src.match(/storage\.persist\s*\(/g) || []).length;
  chk('P5 one implementation: bonsai_oplog.js has no storage.persist( call of its own', own === 0, 'own=' + own);

  console.log('W-MODELLER-PERSIST ' + (fail ? 'FAIL' : 'PASS') + '  pass=' + pass + ' fail=' + fail);
  process.exit(fail ? 1 : 0);
})().catch(function (e) { console.error('FATAL', e); process.exit(1); });
