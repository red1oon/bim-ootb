#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-HANDBACK-UI. SCOPE: bim-compiler prompts/MODELLER_MASTER.md §RVT-ROUNDTRIP-TOUR T-G6 (RVT_LANE REDEMPTION GATE G6).
// Read the log after EVERY run; exit 0 is not evidence. Data level only (rows, bytes, hashes): never a screenshot.
// ISSUE IT EXPOSES: "Save back to Revit" must tell the user, per edit, what was written and what was not (and why), and hand back the very
// file the instrument wrote; an edit silently dropped (a move RvtIO cannot write) or a file swapped in the page would make the hand-back lie.
// Chain (headless Chromium, software GL): local instrument (VAULT_BIN --port <free> --rvtio-nonet RVTIO_NONET) · Modeller (no flag) opens the
// PUBLIC fixture → Mark of window 20898 = W-01 (the Properties panel's Set button) → a wall moved 0.5 m (the real move path, __commitMove) →
// the Export menu row "Save back to Revit…" (#b-export, .me-row[data-key=rvt]) → the result panel + the two downloads (saved by the browser to OUTDIR).
//   H1 ROWS   — result rows = [applied: mark of element 20898 = "W-01"] + [YELLOW not applied: move, capability:engine_refuses (the control table's reason)]; the panel's DOM rows agree.
//   H2 BYTES  — the downloaded <stem>.edited.rvt's SHA-256 (read from disk) = the instrument's output_sha256; the result file is downloaded too.
//   RED       — instrument stopped → §RVT_HANDBACK refused reason=no_instrument and NO new download (proves H1/H2 can fail).
// usage: OUTDIR=<dir> VAULT_BIN=<rvt-vault> RVTIO_NONET=<rvtio_nonet.sh> node modeller/tests/witness_rvt_handback_ui.js > log 2>&1
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
const ROOT = path.join(__dirname, '..', '..'), RVT = process.env.RVT_FILE || path.join(process.env.HOME, '.cache/rvt_bridge/public/magnetar/2024_Core_Interior.rvt');
const NEWV = 'W-01', crypto = require('crypto'), cp = require('child_process'), net = require('net');
const OUT = process.env.OUTDIR || path.join(process.env.HOME, '.cache/rvt_bridge/runs/rt/g6'), VAULT = process.env.VAULT_BIN || path.join(process.env.HOME, '.cache/rvt_bridge/vault-target-rt/release/rvt-vault'), NONET = process.env.RVTIO_NONET || path.join(process.env.HOME, 'bim-compiler/scripts/rvt_bridge/rvtio_nonet.sh');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  const f = p === '/__fixture.rvt' ? RVT : path.join(ROOT, p);
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); });
});
let fail = 0, inconclusive = 0;
const say = s => console.log(s);
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
(async () => {
  if (!fs.existsSync(RVT) || !fs.existsSync(VAULT) || !fs.existsSync(NONET)) { say(`§W_RVT_HANDBACK_VERDICT INCONCLUSIVE reason=missing rvt=${fs.existsSync(RVT)} vault=${fs.existsSync(VAULT)} nonet=${fs.existsSync(NONET)}`); process.exitCode = 2; return; }
  fs.mkdirSync(OUT, { recursive: true }); fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).forEach(f => fs.unlinkSync(path.join(OUT, f)));
  const vport = await freePort(), vlog = fs.openSync(path.join(OUT, 'vault.log'), 'w');
  const vault = cp.spawn(VAULT, ['--port', String(vport), '--rvtio-nonet', NONET], { stdio: ['ignore', vlog, vlog] });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const br = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await br.newPage(); const logs = [];
  await pg.evaluateOnNewDocument(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);   // §RVT-AFFIRM: this witness tests the open / hand-back, not the box (W-RVT-AFFIRM does)
  pg.on('console', m => { const t = m.text(); if (/§RVT|§RVTDELTA|§EXPORT-MENU|PAGEERROR/.test(t)) logs.push(t); });
  pg.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
  const cdp = await pg.target().createCDPSession(); await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
  const url = `http://127.0.0.1:${port}/modeller/modeller.html`;
  const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  try {
    await pg.goto(url, { waitUntil: 'load', timeout: 120000 }); await pg.evaluate(() => { try { localStorage.clear(); } catch (e) { } }); await pg.goto(url, { waitUntil: 'load', timeout: 120000 });
    await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 60000 });
    await pg.evaluate(async () => { const b = await (await fetch('/__fixture.rvt')).blob(); window.__openRvt(new File([b], '2024_Core_Interior.rvt')); });
    await pg.waitForFunction(() => window.__rvtSource && window.__arcFidByGuid && Object.keys(window.__arcFidByGuid).length > 0, { timeout: 180000 });
    await new Promise(r => setTimeout(r, 1500));
    const ids = await pg.evaluate(async () => { const db = await window.OpenBuildingDb.get(), q = s => (db.exec(s)[0] || { values: [] }).values;
      return { win: (q("SELECT s.guid FROM element_source_id s JOIN elements_meta m ON m.guid=s.guid WHERE s.tag='20898' AND m.ifc_class='IfcWindow'")[0] || [])[0], wall: (q("SELECT s.guid FROM element_source_id s JOIN elements_meta m ON m.guid=s.guid WHERE s.tag='20897'")[0] || [])[0] }; });
    say('§W_RVT_HANDBACK ids ' + JSON.stringify(ids));
    await pg.evaluate(g => window.Bonsai.selectByGuid(g), ids.win); await pg.waitForSelector('#pp-rvt [data-rvt-param="Mark"]', { timeout: 20000 });
    await pg.evaluate(v => { document.querySelector('#pp-rvt [data-rvt-input="Mark"]').value = v; document.querySelector('#pp-rvt [data-rvt-set="Mark"]').click(); }, NEWV);
    await new Promise(r => setTimeout(r, 2500));
    await pg.evaluate(g => window.Bonsai.selectByGuid(g), ids.wall); await new Promise(r => setTimeout(r, 800));
    await pg.evaluate(() => window.__commitMove(0.5, 0, 0)); await new Promise(r => setTimeout(r, 2500));
    const live = await pg.evaluate(() => window.Bonsai.oplog._geomOps().filter(o => ['GEOM_PARAM', 'GEOM_MOVE'].includes(o.op_type)).map(o => o.op_type));
    say('§W_RVT_HANDBACK edits ' + JSON.stringify(live));
    const saveBack = async () => {
      await pg.evaluate(p => { window.__rvtVaultPort = p; window.__rvtHandback = null; }, vport);
      await pg.evaluate(() => { const p = document.getElementById('m-export-panel'); if (!p || p.style.display === 'none') document.getElementById('b-export').click(); });
      await pg.waitForSelector('#m-export-panel .me-row[data-key="rvt"]', { timeout: 10000 });
      await pg.evaluate(() => document.querySelector('#m-export-panel .me-row[data-key="rvt"]').click());
      await pg.waitForFunction(() => window.__rvtHandback && (window.__rvtHandback.reason || window.__rvtHandback.downloaded), { timeout: 300000 });
      await new Promise(r => setTimeout(r, 3000));
      return pg.evaluate(() => ({ hb: window.__rvtHandback, dom: Array.from(document.querySelectorAll('#rvt-handback .rvt-hb-row')).map(d => ({ status: d.getAttribute('data-status'), text: d.textContent })) }));
    };
    const r1 = await saveBack(), hb = r1.hb || {};
    say('§W_RVT_HANDBACK rows ' + JSON.stringify(hb.rows) + ' dom=' + r1.dom.length);
    const ap = (hb.rows || []).filter(r => r.status === 'applied'), ye = (hb.rows || []).filter(r => r.status !== 'applied');
    check('H1 ROWS', 'one row per edit: the Mark written, the move YELLOW with its reason; the panel shows the same rows',
      ap.length === 1 && /element 20898 = "W-01"/.test(ap[0].what) && ye.length === 1 && ye[0].reason === 'capability:engine_refuses' && /^move/.test(ye[0].what) && r1.dom.length === 2 && r1.dom.filter(d => d.status === 'applied').length === 1,
      `applied=${JSON.stringify(ap)} yellow=${JSON.stringify(ye)} dom=${JSON.stringify(r1.dom.map(d => d.status))}`);
    const ed = path.join(OUT, '2024_Core_Interior.edited.rvt'), rj = path.join(OUT, '2024_Core_Interior.rvtdelta.result.json');
    const onDisk = fs.existsSync(ed) ? sha(ed) : null;
    check('H2 BYTES', 'the downloaded file is the very file the instrument wrote (sha256 on disk = output_sha256), result file downloaded',
      !!onDisk && onDisk === hb.output_sha256 && hb.download_sha256 === onDisk && fs.existsSync(rj), `on_disk=${onDisk && onDisk.slice(0, 12)} output_sha256=${(hb.output_sha256 || '').slice(0, 12)} result_json=${fs.existsSync(rj)}`);
    // RED (§RVT-PARITY step 2): the control table cannot load → nothing is written, the instrument (still running here) is never asked, the reason says so
    await pg.evaluate(() => { window.__origFetch = window.fetch; window.__rvtCapTable = null; window.fetch = (u, ...a) => /rvt_write_capability\.json/.test(String(u)) ? Promise.reject(new Error('blocked by the witness')) : window.__origFetch(u, ...a); });
    const beforeT = fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).length;
    const rT = await saveBack(), afterT = fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).length;
    await pg.evaluate(() => { window.fetch = window.__origFetch; });
    check('RED NO-TABLE', 'with the control table unreadable nothing is written and the reason says so (no table, no write)', rT.hb && rT.hb.reason === 'no_capability_table' && afterT === beforeT, `reason=${rT.hb && rT.hb.reason} files ${beforeT}->${afterT}`);
    // RED: instrument stopped
    // wait for the instrument's port to CLOSE, not a fixed 800 ms (that flaked 1 of 3 runs, 2026-12-18; RVT_LANE next 8)
    vault.kill();
    const refused = () => new Promise(r => { const c = net.connect(vport, '127.0.0.1'); c.on('connect', () => { c.destroy(); r(false); }); c.on('error', () => r(true)); });
    let closedAfter = -1;
    for (let t = 0; t < 100; t++) { if (await refused()) { closedAfter = t * 100; break; } await new Promise(r => setTimeout(r, 100)); }
    say(`§W_RVT_HANDBACK_PORT_CLOSED ms=${closedAfter}`);
    const before = fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).length;
    const r2 = await saveBack(), after = fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).length;
    check('RED NO-INSTRUMENT', 'with the instrument stopped nothing is written and the reason says so', r2.hb && r2.hb.reason === 'no_instrument' && after === before, `reason=${r2.hb && r2.hb.reason} files ${before}->${after}`);
  } catch (e) { say('§W_RVT_HANDBACK_ERROR ' + (e && e.message)); fail++; }
  try { vault.kill(); } catch (e) { }
  logs.filter(l => /§RVT_(HANDBACK|PARAM_SET|OPEN_CONVERT)|§RVTDELTA|PAGEERROR/.test(l)).slice(0, 20).forEach(l => say('  log: ' + l.slice(0, 300)));
  fs.readFileSync(path.join(OUT, 'vault.log'), 'utf8').split('\n').filter(l => /^§VAULT/.test(l)).forEach(l => say('  vault: ' + l));
  say(`§W_RVT_HANDBACK_VERDICT ${fail ? 'FAIL' : (inconclusive ? 'INCONCLUSIVE' : 'PASS')} fail=${fail} inconclusive=${inconclusive}`);
  process.exitCode = fail ? 1 : 0;
  await br.close(); server.close();
})();
