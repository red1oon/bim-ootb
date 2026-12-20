#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-LOADTIME. SCOPE: bim-ootb prompts/LargeRVT.md §4k (load time: instrument first, a reopen opens the built model, §SRC-SHAPE lazy
// for a .rvt-opened model). Read the log after EVERY run; exit 0 is not evidence. Data level only (log lines, DB rows, hashes, seconds).
// Private files by env path only; counts and seconds only in git (the file's name is never printed).
// ISSUE IT EXPOSES: why does a WARM open of an unchanged .rvt still take ~2 minutes, and does each fix remove its share without changing what opens?
//   T1 PHASES  per open (Modeller and Viewer, cold = store cleared, warm = second open; instrument running and not): hash+convert, IFC import, §SRC-SHAPE ms,
//              scene ready, total wall, heap — one JSON per tree (LABEL), the table by --compare
//   T2 BUILT   (after only) the warm open logs `§RVT_CACHE built=hit`, runs NO reader and NO IFC import, and opens the same elements + saved values as the cold one
//   T3 ROUTE   (after only) instrument running → a < 100 MB file logs `§RVT_OPEN_ROUTE … via=helper reason=running` in both apps; stopped → via=tab, no dialog;
//              the pure rule: a public https host that never saw the instrument does NOT probe (probe=skipped), a loopback page or a remembered instrument does
//   T4 IFC     an IFC-opened public model (Duplex_ARC.ifc): Bonsai.ifc.build() bytes equal between the two trees (header time stamp masked) and §SRC-SHAPE ran at open
//   T5 LAZY    the public .rvt in the Modeller: no §SRC-SHAPE at open (after), `§SRC-SHAPE lazy built` on build(), and the bytes equal the other tree's eager export
//   RED R1 the edited copy (same document GUID + save counter) must MISS; R2 a built record with a wrong code stamp must not be served (code_changed); R3 a cleared store misses
// usage (one browser at a time):
//   flock /tmp/rvt_browser_witness.lock env -u DBUS_SESSION_BUS_ADDRESS WITNESS_ROOT=<tree> LABEL=<before|after> OUT=<dir> RVT_FILE=<private .rvt> \
//     [RVT_PUBLIC=] [RVT_EDITED=] [VAULT_BIN=] [RVTIO_NONET=] [APPS=modeller,viewer] [HELPER=off,on] [EXPORT=1] node modeller/tests/witness_rvt_loadtime.js > log 2>&1
//   node modeller/tests/witness_rvt_loadtime.js --compare <OUT>/before.json <OUT>/after.json
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process'), net = require('net'), crypto = require('crypto');
const H = process.env.HOME;
const say = s => console.log(s);

if (process.argv[2] === '--compare') { compare(process.argv[3], process.argv[4]); process.exit(process.exitCode || 0); }

const ROOT = process.env.WITNESS_ROOT || path.join(__dirname, '..', '..'), LABEL = process.env.LABEL || 'run', OUT = process.env.OUT || path.join(H, '.cache/rvt_bridge/runs/loadtime');
const FILE = process.env.RVT_FILE || '', PUB = process.env.RVT_PUBLIC || path.join(H, '.cache/rvt_bridge/public/magnetar/2024_Core_Interior.rvt'), EDITED = process.env.RVT_EDITED || '';
const VAULT = process.env.VAULT_BIN || path.join(H, '.cache/rvt_bridge/vault-target/release/rvt-vault'), NONET = process.env.RVTIO_NONET || path.join(H, '.cache/rvt_bridge/work/rvtio_nonet.sh');
const APPS = (process.env.APPS || 'modeller,viewer').split(','), HELPERS = (process.env.HELPER || 'off,on').split(','), EXPORT = process.env.EXPORT !== '0';
const IFC_PUBLIC = path.join(ROOT, 'IFC/Duplex_ARC.ifc');
const puppeteer = require(path.join(H, 'bim-compiler', 'node_modules', 'puppeteer'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.db': 'application/octet-stream' };
const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const num = (re, L) => { for (const t of L) { const m = re.exec(t.t); if (m) return +m[1]; } return null; };
const at = (re, L) => { const x = L.find(t => re.test(t.t)); return x ? x.s : null; };
const has = (re, L) => L.some(t => re.test(t.t));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const res = { label: LABEL, root_head: (() => { try { return cp.execSync('git -C ' + JSON.stringify(ROOT) + ' rev-parse --short HEAD').toString().trim(); } catch (e) { return null; } })(), file_mb: FILE && fs.existsSync(FILE) ? +(fs.statSync(FILE).size / 1048576).toFixed(1) : null, opens: [], exports: {}, checks: [] };
  const vport = await freePort(), deadPort = await freePort();   // deadPort: nothing listens there = "instrument not running" (never 47800, where another session's instrument may be)
  let vault = null;
  const startVault = async () => { if (vault || !fs.existsSync(VAULT)) return !!vault; vault = cp.spawn(VAULT, ['--port', String(vport), '--rvtio-nonet', NONET], { stdio: ['ignore', fs.openSync(path.join(OUT, LABEL + '.vault.log'), 'a'), 'ignore'] }); for (let i = 0; i < 50; i++) { await sleep(200); if (await new Promise(r => { const s = net.connect(vport, '127.0.0.1', () => { s.end(); r(true); }); s.on('error', () => r(false)); })) return true; } return false; };
  const stopVault = async () => { if (vault) { vault.kill(); vault = null; await sleep(1500); } };
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const prof = fs.mkdtempSync(path.join(OUT, 'profile-' + LABEL + '-'));
  const br = await puppeteer.launch({ headless: 'new', userDataDir: prof, protocolTimeout: 3600000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const pg = await br.newPage(); pg.setDefaultTimeout(3600000); await pg.setBypassServiceWorker(true);
  let L = [], T0 = Date.now(), heapPeak = 0;
  await pg.evaluateOnNewDocument(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require(path.join(ROOT, 'common/rvt_affirm.js')).TEXT_HASH);
  let portForPage = deadPort;
  await pg.evaluateOnNewDocument(() => { try { const p = +sessionStorage.getItem('__w_vport'); if (p) window.__rvtVaultPort = p; } catch (e) { } });
  pg.on('console', m => { const t = m.text(); if (/§|PAGEERROR/.test(t)) L.push({ s: (Date.now() - T0) / 1000, t }); });
  pg.on('pageerror', e => L.push({ s: (Date.now() - T0) / 1000, t: 'PAGEERROR ' + e.message.slice(0, 300) }));
  const heapTimer = setInterval(async () => { try { const h = await pg.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : 0); heapPeak = Math.max(heapPeak, h); } catch (e) { /* navigating */ } }, 1000);
  const goto = async (app) => {
    await pg.goto(`http://127.0.0.1:${port}/${app}/${app}.html`, { waitUntil: 'load', timeout: 180000 });
    await pg.evaluate(p => { sessionStorage.setItem('__w_vport', String(p)); window.__rvtVaultPort = p; }, portForPage);
    if (app === 'modeller') await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 120000 });
    else await pg.waitForFunction(() => window.APP && typeof window.APP._openRvtFiles === 'function', { timeout: 120000 });
  };
  const pick = async (file) => {
    await pg.evaluate(() => { let i = document.getElementById('__wpick'); if (i) i.remove(); i = document.createElement('input'); i.type = 'file'; i.id = '__wpick'; i.style.display = 'none'; document.body.appendChild(i); });
    await (await pg.$('#__wpick')).uploadFile(file);
  };
  const clearStore = () => pg.evaluate(() => new Promise(r => { const q = indexedDB.deleteDatabase('bimootb_rvt_convert_v1'); q.onsuccess = q.onerror = q.onblocked = () => r(); }));
  const dbFacts = (app) => pg.evaluate(async (app) => {
    const d = app === 'modeller' ? await window.OpenBuildingDb.get() : window.APP.db; if (!d) return null;
    const q = x => { try { return (d.exec(x)[0] || { values: [[null]] }).values[0][0]; } catch (e) { return null; } };
    return app === 'modeller'
      ? { elements: q('SELECT COUNT(*) FROM elements_meta'), saved: q("SELECT COUNT(*) FROM element_pset_native WHERE pset='RvtSavedParameters'"), mark20898: q("SELECT p.value FROM element_pset_native p JOIN element_source_id s ON s.guid=p.guid WHERE s.tag='20898' AND p.pset='RvtSavedParameters' AND p.name='Mark'"), srcShapeRows: q('SELECT COUNT(*) FROM element_source_shape') }
      : { elements: q('SELECT COUNT(*) FROM elements_meta'), saved: q("SELECT COUNT(*) FROM element_psets WHERE pset='RvtSavedParameters'"), mark20898: null, yellow: !!document.getElementById('rvt-yellow') };
  }, app);
  // one open through the app's real route; returns the phases read from its own § lines (seconds since the pick)
  const openRvt = async (app, file, tag) => {
    await goto(app); L = []; heapPeak = 0;
    await pick(file); T0 = Date.now();
    if (app === 'modeller') {
      await pg.evaluate(() => { window.__rvtSource = null; window.__openRvt(document.getElementById('__wpick').files[0]); });
      await pg.waitForFunction(() => window.__rvtSource && window.__arcFidByGuid && Object.keys(window.__arcFidByGuid).length > 0, { timeout: 3600000, polling: 500 });
    } else {
      await pg.evaluate(() => { window.APP._openRvtFiles(document.getElementById('__wpick').files); });
      let modal = false; const t = Date.now();
      while (!has(/§DB_REOPEN/, L) && Date.now() - t < 3600000) {   // the page reloads onto the opened DB; §DB_REOPEN = streaming ended there
        await sleep(500);
        if (!modal) { try { const v = await pg.evaluate(() => { const b = document.getElementById('merge-new-btn'); if (b && b.offsetParent) { b.click(); return true; } return false; }); if (v) { modal = true; L.push({ s: (Date.now() - T0) / 1000, t: '§W_MODAL answered=new' }); } } catch (e) { /* navigating */ } }
        if (has(/§RVT_OPEN_FAIL|§OPEN_IFC_FAIL|§IMPORT_DB_TOO_LARGE|§RVT_OPEN_REFUSE/, L)) break;
      }
      await pg.waitForFunction(() => { try { return window.APP && APP.db && APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] > 0; } catch (e) { return false; } }, { timeout: 600000 }).catch(() => {});
    }
    const wall = (Date.now() - T0) / 1000;
    await sleep(1500);
    const facts = await dbFacts(app), heapNow = await pg.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : 0).catch(() => 0);
    fs.writeFileSync(path.join(OUT, LABEL + '.' + tag + '.raw.log'), L.map(x => x.s.toFixed(1) + ' ' + x.t.replace(/name=\S+/g, 'name=<withheld>').replace(/file=[^ ]+/g, 'file=<withheld>')).join('\n') + '\n');
    const convertAt = at(/§RVT_OPEN_CONVERT/, L);
    const importAt = app === 'modeller' ? (at(/§IFC-OPEN-X/, L) || at(/§IFC-OPEN start built=kept/, L)) : (at(/§MULTI_IMPORT_DONE/, L) || at(/§OPEN_DB cached|§OPEN_DB_SPLIT cached/, L));
    const o = { app, tag, wall: +wall.toFixed(1),
      route: (L.find(x => /§RVT_OPEN_ROUTE /.test(x.t)) || { t: '' }).t.replace(/^.*§RVT_OPEN_ROUTE /, '').replace(/bytes=\d+/, '').trim(),
      hash_s: num(/§RVT_LOADTIME app=\w+ phase=hash secs=([\d.]+)/, L) != null ? num(/§RVT_LOADTIME app=\w+ phase=hash secs=([\d.]+)/, L) : num(/§RVT_CACHE (?:hit|miss) .*hash_secs=([\d.]+)/, L),
      to_convert_s: convertAt, import_end_s: importAt, import_s: convertAt != null && importAt != null ? +(importAt - convertAt).toFixed(1) : null,
      ifc_open_ms: num(/§IFC-OPEN-X .* ms=(\d+)/, L), src_shape_ms: num(/§SRC-SHAPE elements=\d+ .* ms=(\d+)/, L),
      db_reopen_s: num(/§DB_REOPEN secs=([\d.]+)/, L), heap_peak_mb: Math.round(heapPeak / 1048576), heap_end_mb: Math.round(heapNow / 1048576),
      reader_ran: has(/§RVT_SAVED_PARAMS (asked|via=helper)/, L), ifc_import_ran: app === 'modeller' ? has(/§IFC-OPEN-X/, L) : has(/§MULTI_IMPORT_DONE/, L),
      built_hit: has(/§RVT_CACHE built=hit/, L), text_hit: has(/§RVT_CACHE hit /, L), built_kept: has(/§RVT_CACHE built=kept .*ok=true/, L), built_miss_reason: ((L.find(x => /§RVT_CACHE built=miss/.test(x.t)) || { t: '' }).t.match(/reason=(\w+)/) || [])[1] || null,
      src_shape_at_open: has(/§SRC-SHAPE elements=/, L), src_lazy_registered: has(/§SRC-SHAPE lazy registered/, L), vault_dialog: has(/§VAULT_PANEL shown/, L), yellow: has(/§RVT_OPEN_YELLOW /, L),
      page_errors: L.filter(x => /PAGEERROR/.test(x.t)).length, facts };
    o.scene_s = importAt != null ? +(wall - importAt).toFixed(1) : null;
    res.opens.push(o);
    say(`§W_RVT_LOADTIME_OPEN label=${LABEL} ${tag} wall=${o.wall}s route="${o.route}" hash=${o.hash_s} to_convert=${o.to_convert_s} import=${o.import_s} ifc_open_ms=${o.ifc_open_ms} src_shape_ms=${o.src_shape_ms} scene=${o.scene_s} db_reopen=${o.db_reopen_s} heap_peak_mb=${o.heap_peak_mb} reader=${o.reader_ran} ifc_import=${o.ifc_import_ran} built_hit=${o.built_hit} text_hit=${o.text_hit} built_kept=${o.built_kept} miss_reason=${o.built_miss_reason} src_at_open=${o.src_shape_at_open} lazy=${o.src_lazy_registered} dialog=${o.vault_dialog} errors=${o.page_errors} elements=${facts && facts.elements} saved=${facts && facts.saved}`);
    return o;
  };
  const check = (id, issue, ok, d) => { res.checks.push({ id, issue, ok, d }); say((ok === null ? 'INCONCLUSIVE ' : ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
  try {
    // T3 (pure rule; same file both apps load) — only on a tree that has it
    let R = null; try { R = require(path.join(ROOT, 'viewer/rvt_saved_params.js')); } catch (e) { R = null; }
    if (R && R.probeRule) {
      const a = R.probeRule('example.github.io', false, false), b = R.probeRule('127.0.0.1', false, false), c = R.probeRule('example.github.io', true, false), d = R.probeRule('example.github.io', false, true);
      check('T3 RULE', 'a small file asks the instrument only when asking cannot raise the loopback prompt', a === null && b === 'loopback_page' && c === 'seen_before' && d === 'permission_granted', `public+never=${a} loopback=${b} public+seen=${c} public+granted=${d}`);
    }
    if (FILE && fs.existsSync(FILE)) {
      for (const hs of HELPERS) {
        if (hs === 'on') { if (!(await startVault())) { check('T1 ' + hs, 'instrument start', null, 'VAULT_BIN missing or did not listen'); continue; } portForPage = vport; } else { await stopVault(); portForPage = deadPort; }
        for (const app of APPS) {
          await goto(app); await clearStore();
          const cold = await openRvt(app, FILE, `${app}.helper_${hs}.cold`), warm = await openRvt(app, FILE, `${app}.helper_${hs}.warm`);
          if (LABEL === 'after') {
            check(`T2 BUILT ${app} helper=${hs}`, 'the warm open opens the built model: no reader, no IFC import, same elements and saved values', warm.built_hit && !warm.reader_ran && !warm.ifc_import_ran && !!cold.facts && !!warm.facts && cold.facts.elements === warm.facts.elements && cold.facts.saved === warm.facts.saved && cold.facts.elements > 0,
              `built_hit=${warm.built_hit} reader=${warm.reader_ran} ifc_import=${warm.ifc_import_ran} elements ${cold.facts && cold.facts.elements}/${warm.facts && warm.facts.elements} saved ${cold.facts && cold.facts.saved}/${warm.facts && warm.facts.saved} wall ${cold.wall}s→${warm.wall}s`);
            const small = res.file_mb != null && res.file_mb < 100;
            if (small) check(`T3 ROUTE ${app} helper=${hs}`, hs === 'on' ? 'a running instrument takes a < 100 MB file' : 'no instrument: the tab, no dialog',
              hs === 'on' ? /via=helper reason=running/.test(cold.route) && cold.reader_ran : /via=tab/.test(cold.route) && !cold.vault_dialog && (app === 'viewer' || /reason=small/.test(cold.route)), `route="${cold.route}" dialog=${cold.vault_dialog}`);
            if (app === 'modeller') check(`T5a LAZY-AT-OPEN helper=${hs}`, 'a .rvt open runs no §SRC-SHAPE and registers the lazy job', !cold.src_shape_at_open && cold.src_lazy_registered, `src_at_open=${cold.src_shape_at_open} lazy=${cold.src_lazy_registered} src_rows=${cold.facts && cold.facts.srcShapeRows}`);
          }
        }
      }
    } else check('T1 PHASES', 'the private file', null, 'RVT_FILE not given');
    await stopVault(); portForPage = deadPort;
    if (EXPORT) {
      // T4: an IFC-opened public model's export, and T5: the public .rvt's export (lazy on after, eager on before)
      await goto('modeller'); L = [];
      await pick(IFC_PUBLIC);
      await pg.evaluate(() => { window.STRWalkerOutliner._openIfcFile(document.getElementById('__wpick').files[0]); });
      await pg.waitForFunction(() => window.__arcFidByGuid && Object.keys(window.__arcFidByGuid).length > 0, { timeout: 600000, polling: 500 }); await sleep(2000);
      const ifcAtOpen = has(/§SRC-SHAPE elements=/, L), ifcLazy = has(/§SRC-SHAPE lazy registered/, L);
      res.exports.ifc = await exportBytes(pg, 'ifc'); res.exports.ifc.src_shape_at_open = ifcAtOpen; res.exports.ifc.lazy = ifcLazy;
      say(`§W_RVT_LOADTIME_EXPORT label=${LABEL} kind=ifc bytes=${res.exports.ifc.bytes} sha=${res.exports.ifc.sha} src_at_open=${ifcAtOpen} lazy=${ifcLazy} shaped=${res.exports.ifc.shaped}`);
      await goto('modeller'); await clearStore(); L = [];
      const pubOpen = await openRvt('modeller', PUB, 'modeller.public.export');
      L = []; res.exports.rvt = await exportBytes(pg, 'rvt'); res.exports.rvt.src_shape_at_open = pubOpen.src_shape_at_open; res.exports.rvt.lazy_built = has(/§SRC-SHAPE lazy built/, L); res.exports.rvt.lazy_ms = num(/§SRC-SHAPE lazy built ms=(\d+)/, L);
      say(`§W_RVT_LOADTIME_EXPORT label=${LABEL} kind=rvt bytes=${res.exports.rvt.bytes} sha=${res.exports.rvt.sha} src_at_open=${pubOpen.src_shape_at_open} lazy_built=${res.exports.rvt.lazy_built} lazy_ms=${res.exports.rvt.lazy_ms} shaped=${res.exports.rvt.shaped}`);
      if (LABEL === 'after') {
        check('T5b LAZY-ON-EXPORT', 'the first export of a .rvt-opened model builds the source shapes once', !pubOpen.src_shape_at_open && res.exports.rvt.lazy_built && res.exports.rvt.shaped > 0, `src_at_open=${pubOpen.src_shape_at_open} lazy_built=${res.exports.rvt.lazy_built} shaped=${res.exports.rvt.shaped}`);
        check('T4a IFC-EAGER', 'an IFC-opened model still captures source shapes at open and registers no lazy job', ifcAtOpen && !ifcLazy, `src_at_open=${ifcAtOpen} lazy=${ifcLazy}`);
        // RED controls on the public file (store left warm by the export open)
        const w = await openRvt('modeller', PUB, 'modeller.public.warm');
        if (EDITED && fs.existsSync(EDITED)) {
          const e = await openRvt('modeller', EDITED, 'modeller.edited');
          check('R1 CHANGED', 'RED: the edited copy (same document GUID + save counter) must not be served the built model', !e.built_hit && e.reader_ran, `built_hit=${e.built_hit} reader=${e.reader_ran} mark=${e.facts && e.facts.mark20898} (source ${w.facts && w.facts.mark20898})`);
        } else check('R1 CHANGED', 'RED: the edited copy must miss', null, 'RVT_EDITED not given');
        // R2: spoil the stamp of every built record, reopen: must not be served
        await pg.evaluate(() => new Promise(r => { const q = indexedDB.open('bimootb_rvt_convert_v1', 1); q.onsuccess = () => { const d = q.result, t = d.transaction('out', 'readwrite'), s = t.objectStore('out'), c = s.openCursor(); c.onsuccess = () => { const k = c.result; if (!k) return; if (String(k.key).indexOf('#built:') > 0) { const v = k.value; v.stamp = 'spoiled/0'; k.update(v); } k.continue(); }; t.oncomplete = () => r(); }; }));
        const s2 = await openRvt('modeller', PUB, 'modeller.public.stamp_spoiled');
        check('R2 CODE-CHANGED', 'RED: a built record with another code stamp must not be served', !s2.built_hit && s2.built_miss_reason === 'code_changed' && !s2.reader_ran && s2.text_hit, `built_hit=${s2.built_hit} reason=${s2.built_miss_reason} reader=${s2.reader_ran} text_hit=${s2.text_hit}`);
        await clearStore(); const s3 = await openRvt('modeller', PUB, 'modeller.public.cleared');
        check('R3 CLEARED', 'RED: a cleared store must miss (reader runs)', !s3.built_hit && !s3.text_hit && s3.reader_ran, `built_hit=${s3.built_hit} text_hit=${s3.text_hit} reader=${s3.reader_ran}`);
        check('T2 PUBLIC', 'the public file warm = built hit, same elements + saved values', w.built_hit && !w.reader_ran && !w.ifc_import_ran && w.facts && pubOpen.facts && w.facts.elements === pubOpen.facts.elements && w.facts.saved === pubOpen.facts.saved, `elements ${pubOpen.facts && pubOpen.facts.elements}/${w.facts && w.facts.elements} saved ${pubOpen.facts && pubOpen.facts.saved}/${w.facts && w.facts.saved} wall ${pubOpen.wall}→${w.wall}s`);
      }
    }
  } catch (e) { check('HARNESS', 'the run', false, String(e && e.stack || e).slice(0, 600)); }
  clearInterval(heapTimer);
  fs.writeFileSync(path.join(OUT, LABEL + '.json'), JSON.stringify(res, null, 1));
  await br.close().catch(() => {}); server.close(); await stopVault();
  try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { }
  const judged = res.checks.filter(c => c.ok !== null), fails = judged.filter(c => !c.ok);
  say(`§W_RVT_LOADTIME_RUN label=${LABEL} opens=${res.opens.length} judged=${judged.length} fail=${fails.length} inconclusive=${res.checks.length - judged.length} json=${path.join(OUT, LABEL + '.json')}`);
  process.exit(fails.length ? 1 : 0);
})();

async function exportBytes(pg, kind) {
  const r = await pg.evaluate(async () => {
    const out = await window.Bonsai.ifc.build(); const b = out.bytes;
    let s = ''; const n = b.length; for (let i = 0; i < n; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return { b64: btoa(s), shaped: out.srcShape ? out.srcShape.shaped : 0 };
  });
  const buf = Buffer.from(r.b64, 'base64'), text = buf.toString('latin1').replace(/FILE_NAME\([^;]*\);/, 'FILE_NAME(<masked>);');
  return { bytes: buf.length, sha: crypto.createHash('sha256').update(text, 'latin1').digest('hex').slice(0, 16), shaped: r.shaped, kind };
}

function compare(a, b) {
  const A = JSON.parse(fs.readFileSync(a, 'utf8')), B = JSON.parse(fs.readFileSync(b, 'utf8'));
  const checks = [];
  const check = (id, issue, ok, d) => { checks.push(ok); console.log((ok === null ? 'INCONCLUSIVE ' : ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
  console.log(`§W_RVT_LOADTIME_TABLE before=${A.root_head} after=${B.root_head} file_mb=${B.file_mb}`);
  console.log('| open | before wall s | after wall s | before: hash / to-convert / import / SRC-SHAPE ms / scene | after: hash / to-convert / import / SRC-SHAPE ms / scene | after route | heap peak MB b→a |');
  console.log('|---|---|---|---|---|---|---|');
  for (const o of B.opens.filter(x => /helper_/.test(x.tag))) {
    const p = A.opens.find(x => x.tag === o.tag) || {};
    const f = x => [x.hash_s, x.to_convert_s, x.import_s, x.src_shape_ms, x.scene_s].map(v => v == null ? '—' : v).join(' / ');
    console.log(`| ${o.tag} | ${p.wall == null ? '—' : p.wall} | ${o.wall} | ${f(p)} | ${f(o)} | ${o.route} | ${p.heap_peak_mb == null ? '—' : p.heap_peak_mb}→${o.heap_peak_mb} |`);
  }
  const ea = A.exports || {}, eb = B.exports || {};
  if (ea.ifc && eb.ifc) check('T4 IFC-UNCHANGED', 'an IFC-opened model exports the same bytes on both trees (header time stamp masked)', ea.ifc.sha === eb.ifc.sha && ea.ifc.bytes === eb.ifc.bytes, `before ${ea.ifc.bytes} ${ea.ifc.sha} · after ${eb.ifc.bytes} ${eb.ifc.sha} · shaped ${ea.ifc.shaped}/${eb.ifc.shaped}`);
  else check('T4 IFC-UNCHANGED', 'both exports', null, 'an export is missing');
  if (ea.rvt && eb.rvt) check('T5 LAZY=EAGER', 'the .rvt-opened model exports the same bytes lazily (after) as eagerly (before)', ea.rvt.sha === eb.rvt.sha && ea.rvt.bytes === eb.rvt.bytes && ea.rvt.src_shape_at_open && !eb.rvt.src_shape_at_open, `before ${ea.rvt.bytes} ${ea.rvt.sha} eager=${ea.rvt.src_shape_at_open} · after ${eb.rvt.bytes} ${eb.rvt.sha} lazy_built=${eb.rvt.lazy_built} ms=${eb.rvt.lazy_ms} · shaped ${ea.rvt.shaped}/${eb.rvt.shaped}`);
  else check('T5 LAZY=EAGER', 'both exports', null, 'an export is missing');
  const own = (B.checks || []).map(c => c.ok);
  const all = checks.concat(own), judged = all.filter(x => x !== null), fail = judged.filter(x => !x).length;
  console.log(`§W_RVT_LOADTIME_VERDICT ${fail ? 'FAIL' : judged.length === 0 ? 'INCONCLUSIVE' : all.length > judged.length ? 'PASS_WITH_INCONCLUSIVE' : 'PASS'} judged=${judged.length} fail=${fail} inconclusive=${all.length - judged.length}`);
  process.exitCode = fail ? 1 : 0;
}
