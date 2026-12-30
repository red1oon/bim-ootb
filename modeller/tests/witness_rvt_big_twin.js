#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-BIG-TWIN. SCOPE: bim-ootb prompts/RVT_LANE.md §RVT-BIG-TWIN + prompts/LargeRVT.md R1. Read the log after EVERY run;
// exit 0 is not evidence. Data level only (counts, hashes, DB rows): never a screenshot. Private files by env path only; counts only in git.
// ISSUE IT EXPOSES: does a 1 GB+ .rvt reach the Modeller, and do the file, the SQLite DB, the op-log and the change file still agree?
// Before §RVT-BIG-TWIN the Modeller refused anything over 160 MB, and the instrument route carried the IFC only (no Mark / Comments, no identity).
//   B4 PARITY  (small public file) the instrument's twin route gives the SAME saved values and identity as the tab route; asked = tagsOf distinct
//   B3-RED     (small public file) the OLD instrument route (/v1/convert, VAULT_OLD) carries 0 saved values: the check below can fail
//   B1-RED     (big file) instrument down → refused reason=size, the file is never converted
//   B1         (big file) instrument up → via=helper, the building DB is built
//   B2         source.sha256 = the file's SHA-256 (Node, streamed)
//   B3         DB: element_source_id rows > 0; RvtSavedParameters rows = the values the instrument returned (> 0 or INCONCLUSIVE)
//   B5         Mark edited on one window (one GEOM_PARAM row, expect = the DB value) → Save back → the change file's element_id = the DB tag;
//              the instrument's per-op answer is logged; the file's SHA-256 after = before (a cloud / workshared file is refused, untouched)
//   B6         cost lines: tab peak RSS, instrument (+ RvtIO) peak RSS, open secs, Save back secs, DB MB
// usage: RVT_BIG=<1GB+.rvt> [RVT_SMALL=<public.rvt>] [VAULT_BIN=] [VAULT_OLD=] [RVTIO_NONET=] [OUTDIR=] node modeller/tests/witness_rvt_big_twin.js > log 2>&1
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process'), net = require('net');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
const H = process.env.HOME, ROOT = path.join(__dirname, '..', '..');
const BIG = process.env.RVT_BIG || '', SMALL = process.env.RVT_SMALL || path.join(H, '.cache/rvt_bridge/public/magnetar/2024_Core_Interior.rvt');
const VAULT = process.env.VAULT_BIN || path.join(H, '.cache/rvt_bridge/vault-target/release/rvt-vault');
const VAULT_OLD = process.env.VAULT_OLD || path.join(H, '.cache/rvt_bridge/vault-target-rt/release/rvt-vault');
const NONET = process.env.RVTIO_NONET || path.join(H, 'bim-compiler/scripts/rvt_bridge/rvtio_nonet.sh');
const OUT = process.env.OUTDIR || path.join(H, '.cache/rvt_bridge/runs/bigtwin');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]);
  fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); });
});
let fail = 0, inconclusive = 0, judged = 0;
const say = s => console.log(s);
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } judged++; if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const shaFile = f => new Promise((res, rej) => { const h = crypto.createHash('sha256'); fs.createReadStream(f).on('data', d => h.update(d)).on('end', () => res(h.digest('hex'))).on('error', rej); });
// peak RSS (MB) of a process tree, sampled from /proc every 300 ms
function rssTree(rootPid) {
  const kids = () => { const all = {}; for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync('/proc/' + d + '/stat', 'utf8'); const pp = +st.slice(st.lastIndexOf(')') + 2).split(' ')[1]; (all[pp] = all[pp] || []).push(+d); } catch (e) { } }
    const out = [rootPid], q = [rootPid]; while (q.length) { const p = q.shift(); (all[p] || []).forEach(c => { out.push(c); q.push(c); }); } return out; };
  const rss = p => { try { const m = /VmRSS:\s+(\d+)/.exec(fs.readFileSync('/proc/' + p + '/status', 'utf8')); return m ? +m[1] / 1024 : 0; } catch (e) { return 0; } };
  const o = { maxOne: 0, maxSum: 0 }; o.t = setInterval(() => { const v = kids().map(rss); o.maxOne = Math.max(o.maxOne, ...v); o.maxSum = Math.max(o.maxSum, v.reduce((a, b) => a + b, 0)); }, 300);
  o.stop = () => clearInterval(o.t); o.reset = () => { o.maxOne = 0; o.maxSum = 0; }; return o;
}
async function startVault(bin, tag) {
  const port = await freePort(), log = fs.openSync(path.join(OUT, 'vault_' + tag + '.log'), 'w');
  const p = cp.spawn(bin, ['--port', String(port), '--rvtio-nonet', NONET], { stdio: ['ignore', log, log] });
  for (let i = 0; i < 50; i++) { await new Promise(r => setTimeout(r, 100)); if (/§VAULT_LISTEN/.test(fs.readFileSync(path.join(OUT, 'vault_' + tag + '.log'), 'utf8'))) break; }
  return { port, p };
}
async function pick(pg, file) {   // a real <input type=file>: the File stays disk-backed, as a user's pick
  await pg.evaluate(() => { let i = document.getElementById('__wpick'); if (!i) { i = document.createElement('input'); i.type = 'file'; i.id = '__wpick'; i.style.display = 'none'; document.body.appendChild(i); } i.value = ''; });
  const el = await pg.$('#__wpick'); await el.uploadFile(file);
}
(async () => {
  if (!fs.existsSync(SMALL) || !fs.existsSync(VAULT) || !fs.existsSync(NONET)) { say(`§W_RVT_BIG_TWIN_VERDICT INCONCLUSIVE reason=missing small=${fs.existsSync(SMALL)} vault=${fs.existsSync(VAULT)} nonet=${fs.existsSync(NONET)}`); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true }); fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).forEach(f => fs.unlinkSync(path.join(OUT, f)));
  const v = await startVault(VAULT, 'new'), vOld = fs.existsSync(VAULT_OLD) ? await startVault(VAULT_OLD, 'old') : null;
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const tab = rssTree(br.process().pid), vr = rssTree(v.p.pid);
  const pg = await br.newPage(); const logs = [];
  pg.setDefaultTimeout(1800000);
  await pg.evaluateOnNewDocument(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);
  pg.on('console', m => { const t = m.text(); if (/§RVT|§RVTDELTA|§VAULT|§OPEN_IFC|PAGEERROR/.test(t)) { logs.push(t); say('  [page] ' + t.slice(0, 400)); } });
  pg.on('pageerror', e => { logs.push('PAGEERROR ' + e.message); say('  [page] PAGEERROR ' + e.message.slice(0, 300)); });
  const cdp = await pg.target().createCDPSession(); await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
  const url = `http://127.0.0.1:${port}/modeller/modeller.html`;
  try {
    await pg.goto(url, { waitUntil: 'load', timeout: 120000 }); await pg.evaluate(() => { try { localStorage.clear(); } catch (e) { } }); await pg.goto(url, { waitUntil: 'load', timeout: 120000 });
    await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 60000 });
    await pg.evaluate(() => window.__rvtLibForWitness = true);
    // ── phase S: the small public file, parity of the two routes (no Modeller open) ──
    await pick(pg, SMALL);
    const par = await pg.evaluate(async (vp, op) => {
      const f = document.getElementById('__wpick').files[0];
      if (!window.RvtSavedParams) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../viewer/rvt_saved_params.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      const P = window.RvtSavedParams, tab = await P.convertInTab(f, '../viewer/'), hp = await P.viaHelper(f, 'http://127.0.0.1:' + vp);
      const old = op ? await P.viaHelper(f, 'http://127.0.0.1:' + op) : null;
      const tags = {}; P.tagsOf(hp.ifc || '').forEach(e => { tags[e.tag] = 1; });
      const pickM = m => m ? { revit: m.revit, document_guid: m.document_guid, document_increments: m.document_increments, workshared: !!m.workshared, cloud: !!m.single_user_cloud_model } : null;
      const nVals = b => Object.keys(b || {}).reduce((a, k) => a + Object.keys(b[k]).length, 0);
      return { tabOk: tab.ok, hpOk: hp.ok, tabBy: JSON.stringify(tab.byTag || {}), hpBy: JSON.stringify(hp.byTag || {}), tabMeta: JSON.stringify(pickM(tab.meta)), hpMeta: JSON.stringify(pickM(hp.meta)),
        asked: hp.asked, tagsDistinct: Object.keys(tags).length, vals: nVals(hp.byTag), oldVia: old && old.via, oldVals: old ? nVals(old.byTag) : null };
    }, v.port, vOld && vOld.port);
    say('§W_RVT_BIG_TWIN small ' + JSON.stringify({ tabOk: par.tabOk, hpOk: par.hpOk, vals: par.vals, asked: par.asked, tagsDistinct: par.tagsDistinct, oldVia: par.oldVia, oldVals: par.oldVals, metaEqual: par.tabMeta === par.hpMeta }));
    check('B4 PARITY', 'the instrument twin route = the tab route: same saved Mark / Comments per ElementId, same file identity',
      par.tabOk && par.hpOk && par.vals > 0 && par.tabBy === par.hpBy && par.tabMeta === par.hpMeta, `values=${par.vals} byTag_equal=${par.tabBy === par.hpBy} meta_equal=${par.tabMeta === par.hpMeta} meta=${par.hpMeta}`);
    check('B4b ASKED', 'the instrument asked for exactly the ElementIds the page reads from the IFC (Rust port of tagsOf = the JS rule)', par.asked === par.tagsDistinct, `asked=${par.asked} tagsOf_distinct=${par.tagsDistinct}`);
    check('B3-RED OLD', 'the old instrument route carries no saved values (so B3 can fail)', vOld ? (par.oldVia === 'helper_old' && par.oldVals === 0) : null, vOld ? `via=${par.oldVia} values=${par.oldVals}` : 'VAULT_OLD missing');
    // ── phase B: the big file through the Modeller ──
    if (!BIG || !fs.existsSync(BIG)) { check('B1..B6', 'a 1 GB+ file', null, 'RVT_BIG not given'); throw 'done'; }
    const size = fs.statSync(BIG).size, sha0 = await shaFile(BIG);
    say(`§W_RVT_BIG_TWIN big bytes=${size} (name withheld)`);
    await pick(pg, BIG);
    // B1-RED: instrument down (a closed port)
    const dead = await freePort(); logs.length = 0;
    await pg.evaluate(p => { window.__rvtVaultPort = p; return window.__openRvt(document.getElementById('__wpick').files[0]); }, dead);
    await new Promise(r => setTimeout(r, 2000));
    const refused = logs.some(t => /§RVT_OPEN_REFUSE app=modeller reason=size/.test(t)), converted = logs.some(t => /§RVT_OPEN_CONVERT/.test(t));
    check('B1-RED DOWN', 'instrument down: a 1 GB+ file is refused, never converted', size > 167362560 ? (refused && !converted) : null, `refused=${refused} converted=${converted}`);
    // B1: instrument up
    logs.length = 0; tab.reset(); vr.reset(); const t0 = Date.now();
    await pg.evaluate(p => { window.__rvtVaultPort = p; window.__openRvt(document.getElementById('__wpick').files[0]); }, v.port);
    await pg.waitForFunction(() => window.__rvtSource && window.__arcFidByGuid && Object.keys(window.__arcFidByGuid).length > 0, { timeout: 1800000, polling: 1000 });
    await new Promise(r => setTimeout(r, 3000));
    const openSecs = (Date.now() - t0) / 1000, tabOpen = tab.maxOne, vaultOpen = vr.maxSum;
    const st = await pg.evaluate(async () => { const s = window.__rvtSource, db = await window.OpenBuildingDb.get(), q = x => (db.exec(x)[0] || { values: [] }).values;
      return { via: s.via, sha: s.sha256, isFile: s.bytes instanceof Blob, meta: s.meta, tags: q('SELECT COUNT(*) FROM element_source_id')[0][0], psets: q("SELECT COUNT(*) FROM element_pset_native WHERE pset='RvtSavedParameters'")[0][0],
        dbMB: q('PRAGMA page_count')[0][0] * q('PRAGMA page_size')[0][0] / 1048576, elements: q('SELECT COUNT(*) FROM elements_meta')[0][0],
        win: (q("SELECT s.guid, s.tag, (SELECT value FROM element_pset_native p WHERE p.guid=s.guid AND p.pset='RvtSavedParameters' AND p.name='Mark') FROM element_source_id s JOIN elements_meta m ON m.guid=s.guid WHERE m.ifc_class='IfcWindow' LIMIT 1")[0] || null) }; });
    const twinLine = logs.find(t => /§RVT_SAVED_PARAMS via=helper/.test(t)) || '', vals = +((/values=(\d+)/.exec(twinLine) || [])[1] || -1);
    say('§W_RVT_BIG_TWIN open ' + JSON.stringify({ via: st.via, isFile: st.isFile, tags: st.tags, psets: st.psets, elements: st.elements, dbMB: +st.dbMB.toFixed(1), workshared: !!(st.meta && st.meta.workshared), cloud: !!(st.meta && st.meta.single_user_cloud_model), identity: !!(st.meta && st.meta.document_guid), window: !!st.win }));
    check('B1 ROUTE', 'a 1 GB+ file opens in the Modeller through the instrument and the building DB is built', st.via === 'helper' && st.elements > 0 && logs.some(t => /§RVT_OPEN_ROUTE app=modeller via=helper/.test(t)), `via=${st.via} elements=${st.elements} file_kept_as_handle=${st.isFile}`);
    check('B2 SHA', 'the page keeps the file\'s real SHA-256 (the Save back guard)', st.sha === sha0, `page=${String(st.sha).slice(0, 12)} node=${sha0.slice(0, 12)}`);
    // identity = what the reader finds in the file (a workshared file may carry no document GUID: rvt-info says the same), so the check is that it ARRIVED
    check('B3 TWIN', 'the DB carries the ElementIds AND the saved Mark / Comments the instrument read; the file identity reached the page', vals > 0 ? (st.tags > 0 && st.psets === vals && !!st.meta && typeof st.meta.workshared === 'boolean') : null,
      `tags=${st.tags} pset_rows=${st.psets} instrument_values=${vals} identity_arrived=${!!st.meta && typeof st.meta.workshared === 'boolean'} document_guid_in_file=${!!(st.meta && st.meta.document_guid)}`);
    const prog = logs.filter(t => /§RVT_PROGRESS kind=twin/.test(t)), stages = new Set(prog.map(t => (/phase=(\S+)/.exec(t) || [])[1] + '/' + (/stage=(\S+)/.exec(t) || [])[1]));
    check('P1 PROGRESS', 'the user sees the instrument\'s real progress while a big file opens (several distinct steps, the long step named, and the end phases reached)', prog.length ? (stages.size >= 3 && prog.some(t => /stage=partition-recovery/.test(t)) && prog.some(t => /phase=revit-parameters|phase=sending/.test(t))) : false, `progress_lines=${prog.length} distinct=${[...stages].join(',')}`);
    // B5: edit one window's Mark, Save back
    if (!st.win) check('B5 SAVE BACK', 'an edit on a 1 GB+ file goes back through the change file', null, 'no IfcWindow with an ElementId in this file');
    else {
      const [g, tag, mark0] = st.win, NEWV = 'W-BIG-1';
      await pg.evaluate(gg => window.Bonsai.selectByGuid(gg), g); await pg.waitForSelector('#pp-rvt [data-rvt-param="Mark"]', { timeout: 60000 });
      await pg.evaluate(x => { document.querySelector('#pp-rvt [data-rvt-input="Mark"]').value = x; document.querySelector('#pp-rvt [data-rvt-set="Mark"]').click(); }, NEWV);
      await new Promise(r => setTimeout(r, 2500));
      const row = await pg.evaluate(() => { const o = window.Bonsai.oplog._geomOps().filter(x => x.op_type === 'GEOM_PARAM' && !x.undone).pop(); return o ? (typeof o.parameters === 'string' ? JSON.parse(o.parameters) : o.parameters) : null; });
      tab.reset(); vr.reset(); const t1 = Date.now();
      await pg.evaluate(p => { window.__rvtVaultPort = p; window.__rvtHandback = null; const e = document.getElementById('m-export-panel'); if (!e || e.style.display === 'none') document.getElementById('b-export').click(); }, v.port);
      await pg.waitForSelector('#m-export-panel .me-row[data-key="rvt"]', { timeout: 20000 });
      logs.length = 0;
      await pg.evaluate(() => document.querySelector('#m-export-panel .me-row[data-key="rvt"]').click());
      for (let i = 0; i < 1800 && !logs.some(t => /§RVT_HANDBACK /.test(t)); i++) await new Promise(r => setTimeout(r, 1000));   // every end of Save back logs §RVT_HANDBACK
      const sbSecs = (Date.now() - t1) / 1000, tabSave = tab.maxOne, vaultSave = vr.maxSum;
      const hb = await pg.evaluate(() => { const h = window.__rvtHandback || {}; return { reason: h.reason, rows: h.rows, ops: h.result && h.result.ops, out: h.output_sha256 }; });
      const dl = logs.find(t => /§RVTDELTA /.test(t)) || '', untested = /capability:untested/.test(dl) && /ops=0/.test(dl);
      const sha1 = await shaFile(BIG), op0 = (hb.ops || [])[0] || {};
      say('§W_RVT_BIG_TWIN saveback ' + JSON.stringify({ reason: hb.reason, ops: (hb.ops || []).map(o => ({ status: o.status, reason: String(o.reason || '').slice(0, 160), element_id_is_tag: String(o.element_id) === String(tag) })), out: !!hb.out }));
      // two honest ends: the control table allows the cell → the instrument answers per op on the DB's ElementId; or the cell is untested for this
      // file's class / release → the change file lists it YELLOW and the 1 GB file never leaves the page (decision 9: the table decides)
      check('B5 SAVE BACK', 'one Mark edit → one op-log row (expect = the DB value) → the change file: written / refused per op on the DB ElementId, or held back by the control table; the source file is untouched',
        !!row && row.expect === (mark0 == null ? null : mark0) && sha1 === sha0 && (untested ? !(hb.ops || []).length : (String(op0.element_id) === String(tag) && !!op0.status)),
        `end=${untested ? 'control_table:untested (instrument not called)' : 'instrument'} row_expect_is_db_value=${!!row && row.expect === (mark0 == null ? null : mark0)} op_element_is_tag=${String(op0.element_id) === String(tag)} status=${op0.status} source_unchanged=${sha1 === sha0}`);
      say(`§W_RVT_BIG_TWIN_COST file_mb=${(size / 1048576).toFixed(0)} open_secs=${openSecs.toFixed(1)} tab_peak_mb=${tabOpen.toFixed(0)} instrument_peak_mb=${vaultOpen.toFixed(0)} db_mb=${st.dbMB.toFixed(1)} saveback_secs=${sbSecs.toFixed(1)} tab_peak_save_mb=${tabSave.toFixed(0)} instrument_rvtio_peak_save_mb=${vaultSave.toFixed(0)}`);
    }
    check('B6 COST', 'the cost lines were measured', tab.maxOne > 0 ? true : null, 'see §W_RVT_BIG_TWIN_COST');
  } catch (e) { if (e !== 'done') { fail++; say('FAIL HARNESS ' + (e && e.stack || e)); } }
  tab.stop(); vr.stop();
  await br.close(); server.close(); v.p.kill(); if (vOld) vOld.p.kill();
  say(`§W_RVT_BIG_TWIN_VERDICT ${fail ? 'FAIL' : (judged === 0 ? 'INCONCLUSIVE' : (inconclusive ? 'PASS_WITH_INCONCLUSIVE' : 'PASS'))} judged=${judged} fail=${fail} inconclusive=${inconclusive}`);
  process.exit(fail ? 1 : 0);
})();
