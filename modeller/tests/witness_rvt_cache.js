#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-CACHE. SCOPE: bim-ootb prompts/LargeRVT.md §4b (R2, convert once). Read the log after EVERY run; exit 0 is not evidence.
// Data level only (log lines, DB rows, hashes). Private files by env path only; counts only in git.
// ISSUE IT EXPOSES: is the second open of an unchanged .rvt free (the reader not run), and is a CHANGED file never served a stale copy?
//   C1 HIT     public file opened twice (page reloaded between): 1st = miss + kept, 2nd = hit, NO reader run, the same DB (elements, saved values)
//   C2 CHANGED our RvtIO-edited copy (same document GUID and save counter as the source = an identity-only key would collide): miss, and the
//              reopened DB reads the EDITED Mark (W-01), not the cached source's (93)
//   C3 CLEARED the store deleted → miss again (the cache never answers for a copy it does not hold)
//   C4 COST    hit seconds vs convert seconds
//   C6 READER  (LargeRVT §4b-K) the kept entry moved under ANOTHER reader's key is not answered: converted again, the old entry dropped, one left
//   C5 BIG     (RVT_BIG given) the 1.1 GB file through the instrument, opened twice: the 2nd is a hit; its seconds vs the 1st
// usage: [RVT_SMALL=] [RVT_EDITED=<the public file's .edited.rvt>] [RVT_BIG=] [VAULT_BIN=] [RVTIO_NONET=] node modeller/tests/witness_rvt_cache.js > log 2>&1
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process'), net = require('net');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
const H = process.env.HOME, ROOT = path.join(__dirname, '..', '..');
const SMALL = process.env.RVT_SMALL || path.join(H, '.cache/rvt_bridge/public/magnetar/2024_Core_Interior.rvt'), EDITED = process.env.RVT_EDITED || '', BIG = process.env.RVT_BIG || '';
const VAULT = process.env.VAULT_BIN || path.join(H, '.cache/rvt_bridge/vault-target/release/rvt-vault');
const NONET = process.env.RVTIO_NONET || path.join(H, 'bim-compiler/scripts/rvt_bridge/rvtio_nonet.sh');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
let fail = 0, inconclusive = 0, judged = 0;
const say = s => console.log(s);
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } judged++; if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
(async () => {
  if (!fs.existsSync(SMALL)) { say('§W_RVT_CACHE_VERDICT INCONCLUSIVE reason=no_small_file'); process.exit(2); }
  const vport = await freePort(), OUT = path.join(H, '.cache/rvt_bridge/runs/cache'); fs.mkdirSync(OUT, { recursive: true });
  const vault = fs.existsSync(VAULT) ? cp.spawn(VAULT, ['--port', String(vport), '--rvtio-nonet', NONET], { stdio: ['ignore', fs.openSync(path.join(OUT, 'vault.log'), 'w'), 'ignore'] }) : null;
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await br.newPage(); pg.setDefaultTimeout(1800000); const logs = [];
  await pg.evaluateOnNewDocument(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);
  pg.on('console', m => { const t = m.text(); if (/§RVT_CACHE|§RVT_OPEN|§RVT_SAVED_PARAMS|PAGEERROR/.test(t)) { logs.push(t); say('  [page] ' + t.slice(0, 260).replace(/name=.*? bytes=/, 'name=<withheld> bytes=')); } });
  pg.on('pageerror', e => say('  [page] PAGEERROR ' + e.message.slice(0, 300)));
  const url = `http://127.0.0.1:${port}/modeller/modeller.html`;
  const fresh = async () => { await pg.goto(url, { waitUntil: 'load', timeout: 120000 }); await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 60000 }); await pg.evaluate(p => { window.__rvtVaultPort = p; }, vport); };
  // open one file in a fresh page; returns what the log and the DB say
  const open = async (file) => {
    await fresh(); logs.length = 0; const t0 = Date.now();
    await pg.evaluate(() => { let i = document.getElementById('__wpick'); if (!i) { i = document.createElement('input'); i.type = 'file'; i.id = '__wpick'; i.style.display = 'none'; document.body.appendChild(i); } });
    await (await pg.$('#__wpick')).uploadFile(file);
    await pg.evaluate(() => { window.__rvtSource = null; window.__openRvt(document.getElementById('__wpick').files[0]); });
    await pg.waitForFunction(() => window.__rvtSource && window.__arcFidByGuid && Object.keys(window.__arcFidByGuid).length > 0, { timeout: 1800000, polling: 500 });
    await new Promise(r => setTimeout(r, 2000));
    const db = await pg.evaluate(async () => { const d = await window.OpenBuildingDb.get(), q = x => (d.exec(x)[0] || { values: [] }).values;
      return { elements: q('SELECT COUNT(*) FROM elements_meta')[0][0], psets: q("SELECT COUNT(*) FROM element_pset_native WHERE pset='RvtSavedParameters'")[0][0],
        mark20898: ((q("SELECT p.value FROM element_pset_native p JOIN element_source_id s ON s.guid=p.guid WHERE s.tag='20898' AND p.pset='RvtSavedParameters' AND p.name='Mark'")[0]) || [null])[0],
        meta: window.__rvtSource.meta, via: window.__rvtSource.via }; });
    const L = logs.slice();
    return Object.assign(db, { secs: (Date.now() - t0) / 1000, hit: L.some(t => /§RVT_CACHE hit/.test(t)), miss: L.some(t => /§RVT_CACHE miss .*kept=true/.test(t)), readerRan: L.some(t => /§RVT_SAVED_PARAMS (asked|via=helper)/.test(t)), dropped: +((/§RVT_CACHE miss .*dropped=(\d+)/.exec(L.join('\n')) || [])[1] || 0), reader: (/§RVT_CACHE (?:hit|miss) .*reader="([^"]*)"/.exec(L.join('\n')) || [])[1] || null });
  };
  const clearStore = () => pg.evaluate(() => new Promise(r => { const q = indexedDB.deleteDatabase('bimootb_rvt_convert_v1'); q.onsuccess = q.onerror = q.onblocked = () => r(); }));
  try {
    await fresh(); await clearStore();
    const a = await open(SMALL), b = await open(SMALL);
    say('§W_RVT_CACHE c1 ' + JSON.stringify({ first: { miss: a.miss, reader: a.readerRan, el: a.elements, ps: a.psets, secs: a.secs }, second: { hit: b.hit, reader: b.readerRan, el: b.elements, ps: b.psets, secs: b.secs, via: b.via } }));
    check('C1 HIT', 'the second open of the same file is a hit: the reader is not run and the DB is the same', a.miss && a.readerRan && b.hit && !b.readerRan && a.elements === b.elements && a.psets === b.psets && a.psets > 0,
      `first miss=${a.miss} reader=${a.readerRan} · second hit=${b.hit} reader=${b.readerRan} · elements ${a.elements}/${b.elements} saved_values ${a.psets}/${b.psets}`);
    if (EDITED && fs.existsSync(EDITED)) {
      const c = await open(EDITED);
      const sameIdentity = !!(a.meta && c.meta) && a.meta.document_guid === c.meta.document_guid && a.meta.document_increments === c.meta.document_increments;
      check('C2 CHANGED', 'a changed file (same document GUID + save counter) is converted again and shows ITS value, never the cached copy', !c.hit && c.miss && c.mark20898 === 'W-01' && a.mark20898 === '93',
        `same_identity_as_source=${sameIdentity} (an identity-only key would collide: ${sameIdentity}) hit=${c.hit} mark=${c.mark20898} source_mark=${a.mark20898}`);
    } else check('C2 CHANGED', 'a changed file is never served stale', null, 'RVT_EDITED not given');
    await clearStore(); const d = await open(SMALL);
    check('C3 CLEARED', 'with the store cleared the same file is a miss again', !d.hit && d.miss && d.readerRan, `hit=${d.hit} miss=${d.miss} reader=${d.readerRan}`);
    say(`§W_RVT_CACHE_COST small convert_open_secs=${a.secs.toFixed(1)} hit_open_secs=${b.secs.toFixed(1)}`);
    check('C4 COST', 'the hit is cheaper than the conversion', b.secs < a.secs, `convert=${a.secs.toFixed(1)}s hit=${b.secs.toFixed(1)}s`);
    // C6 (LargeRVT §4b-K, with W-RVT-CACHE-KEY which shows the same in Node): the entry kept for this file is moved under ANOTHER reader's key,
    // as if an older reader had made it. The page must not answer it, must convert, drop it, and keep one entry under its own reader's key.
    const moved = await pg.evaluate(() => new Promise(r => { const q = indexedDB.open('bimootb_rvt_convert_v1', 1); q.onsuccess = () => { const t = q.result.transaction('out', 'readwrite'), st = t.objectStore('out'), g = st.getAllKeys(); let was = [];
      g.onsuccess = () => { was = g.result.slice(); const k = was[0], v = st.get(k); v.onsuccess = () => { st.delete(k); st.put(v.result, String(k).split('|')[0] + '|wasm 0000000000000000'); }; }; t.oncomplete = () => r(was); }; }));
    const f6 = await open(SMALL), g6 = await open(SMALL);
    const keys6 = await pg.evaluate(() => new Promise(r => { const q = indexedDB.open('bimootb_rvt_convert_v1', 1); q.onsuccess = () => { const g = q.result.transaction('out').objectStore('out').getAllKeys(); g.onsuccess = () => r(g.result); }; }));
    check('C6 READER', 'an output kept by ANOTHER reader is not answered: the file is converted again, the old entry dropped, one entry left under this reader', moved.length === 1 && /\|wasm [0-9a-f]{16}$/.test(moved[0]) && !f6.hit && f6.miss && f6.readerRan && f6.dropped === 1 && g6.hit && !g6.readerRan && keys6.length === 1 && keys6[0] === moved[0],
      `entries_before=${moved.length} key_names_the_reader=${/\|wasm [0-9a-f]{16}$/.test(moved[0] || '')} · after the move: hit=${f6.hit} miss=${f6.miss} reader_ran=${f6.readerRan} dropped=${f6.dropped} · next open hit=${g6.hit} · entries_after=${keys6.length} same_key_as_first=${keys6[0] === moved[0]} reader=${f6.reader}`);
    if (BIG && fs.existsSync(BIG) && vault) {
      const e = await open(BIG), f = await open(BIG);
      say(`§W_RVT_CACHE_COST big file_mb=${(fs.statSync(BIG).size / 1048576).toFixed(0)} first_open_secs=${e.secs.toFixed(1)} second_open_secs=${f.secs.toFixed(1)} first_via=${e.via} second_via=${f.via}`);
      check('C5 BIG', 'the 1 GB+ file through the instrument: the second open is a hit, the reader not run, the same DB', (e.miss || e.hit) && f.hit && !f.readerRan && e.elements === f.elements && e.psets === f.psets,
        `first miss=${e.miss} · second hit=${f.hit} reader=${f.readerRan} · elements ${e.elements}/${f.elements} saved ${e.psets}/${f.psets} · ${e.secs.toFixed(0)}s → ${f.secs.toFixed(0)}s`);
    } else check('C5 BIG', 'a 1 GB+ file', null, 'RVT_BIG or the instrument not given');
  } catch (e) { fail++; say('FAIL HARNESS ' + (e && e.stack || e)); }
  await br.close(); server.close(); if (vault) vault.kill();
  say(`§W_RVT_CACHE_VERDICT ${fail ? 'FAIL' : (judged === 0 ? 'INCONCLUSIVE' : (inconclusive ? 'PASS_WITH_INCONCLUSIVE' : 'PASS'))} judged=${judged} fail=${fail} inconclusive=${inconclusive}`);
  process.exit(fail ? 1 : 0);
})();
