#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-IMPORT-IDB-GUARD (prompts/LargeRVT.md §4d). Read the log after every run.
// Issue it names: does an imported DB over the 400 MB browser-storage limit still get put() into IndexedDB
// (the write that froze the renderer at 726 MB), or is it refused with a message, while a normal import is untouched?
//   G1  401 MB DB  -> no put(), no navigation, §IMPORT_DB_TOO_LARGE_FOR_IDB logged, a status message
//   G2  RED: 10 MB -> put() + navigation exactly as before (a guard that blocks everything would fail here)
//   G3  the function under test is viewer/scene.js's own text (sliced, never a copy)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const src = fs.readFileSync(path.join(ROOT, 'viewer', 'scene.js'), 'utf8');
const i = src.indexOf('A._openDbBytes = async function');
const j = src.indexOf('\n  };\n', i), k = src.indexOf('A.keepModel = async function');
let fail = 0, judged = 0;
function say(id, ok, msg) { judged++; if (!ok) fail++; console.log('§W_IMPORT_IDB_GUARD ' + id + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + msg); }

async function run(byteLength) {
  const logs = [], puts = [], nav = [], recs = [];
  const con = { log: (m) => logs.push(String(m)), warn: (m) => logs.push(String(m)) };
  const A = {
    db: null, buildingCentres: {}, status: { textContent: '' }, CACHE_STORE: 'cache', _erpParams: () => '',
    lazy: async () => true,      // viewer/main.js APP.lazy: the file's identity is worked out before it is kept
    openCacheDB: async () => ({
      objectStoreNames: { contains: () => true },
      transaction: () => {
        const tx = { objectStore: (store) => ({ put: (b, k) => { if (store === 'cache') puts.push(k); if (store === 'revalidation') recs.push(b); setTimeout(() => tx.oncomplete && tx.oncomplete(), 0); } }) };
        return tx;
      },
    }),
  };
  const win = { FileStore: { sha256Hex: async () => 'id-of-the-file' }, ImportKey: { importUrl: (k) => 'import://' + k + '/v0' } };
  const loc = { assign: (u) => nav.push(u) };
  new Function('A', 'console', 'window', 'location', src.slice(k, src.indexOf('\n  };\n', k) + 6) + src.slice(i, j + 6))(A, con, win, loc);
  await A._openDbBytes('Big Model.db', { byteLength });
  return { logs, puts, nav, recs, status: A.status.textContent };
}

(async () => {
  say('G3', i > 0 && j > i && src.slice(i, j).includes('§IMPORT_DB_TOO_LARGE_FOR_IDB'), 'sliced from viewer/scene.js at ' + i + ', guard present');
  const big = await run(401 * 1024 * 1024);
  const line = big.logs.find((l) => l.startsWith('§IMPORT_DB_TOO_LARGE_FOR_IDB')) || '';
  say('G1', big.puts.length === 0 && big.nav.length === 0 && /size=401\.0MB max=400MB/.test(line) && /401\.0 MB/.test(big.status),
    'puts=' + big.puts.length + ' navigations=' + big.nav.length + ' line="' + line + '" status_has_size=' + /401\.0 MB/.test(big.status));
  const small = await run(10 * 1024 * 1024);
  say('G2', small.puts.length === 1 && small.nav.length === 1 && !small.logs.some((l) => l.startsWith('§IMPORT_DB_TOO_LARGE')),
    'RED normal import: puts=' + small.puts.length + ' navigations=' + small.nav.length);
  say('G4', small.recs.length === 1 && small.recs[0].base === 'id-of-the-file' && !big.recs.length, 'the identity the file arrived with is kept beside it: ' + JSON.stringify(small.recs));
  console.log('§W_IMPORT_IDB_GUARD_VERDICT judged=' + judged + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : 'PASS'));
  process.exit(fail ? 1 : 0);
})();
