#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-PROC-LOGS (bim-compiler prompts/SQL_DOCTOR.md §D10.16, claims PL1-PL7). READ THE LOG: every verdict is a §PLG line, the exit code is not the evidence. INCONCLUSIVE, never PASS, when no log line was produced.
// THE ISSUE (found 2026-12-03 driving the real page as System): a process that writes log lines (SvrProcess.addLog; legacy AD_PInstance_Log) showed only its summary; the SQL Doctor's findings, each with a record
//   to open, never reached the user. The generic result render must draw them, link the ones that have a record and a zoom window, and say what it does not draw.
// Real page, real System / System login, the real doctor; expectations from the dictionary (own SQL in this file), not from the render. A mutant of the page WITHOUT the render must FAIL PL1.
// Command: node erp/tests/witness_proc_logs.js 2>&1 | tee /tmp/doctor_logs/proc_logs.log
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), say = (s) => process.stdout.write(s + '\n');
let judged = 0, failed = 0;
const check = (key, rule, ok, info) => { judged++; if (!ok) failed++; say('  §PLG-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info).slice(0, 500))); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain' };
const serve = (mutate) => new Promise((r) => { const s = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } if (mutate && p === '/erp/idempiere.html') b = Buffer.from(mutate(String(b))); res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, () => r(s)); });
const W = (ms) => new Promise((r) => setTimeout(r, ms));
async function login(pg) {
  await pg.waitForSelector('#idmp-login-clients .idmp-login-user', { timeout: 40000 });
  await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('System'))"); await pg.waitForSelector('#idmp-login-step1:visible');
  await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('System'))"); await pg.waitForSelector('#idmp-login-step2:visible'); await pg.click('#idmp-login-ok');
  await pg.waitForFunction(() => document.querySelector('#idmp-tree') && document.querySelector('#idmp-tree').children.length > 0, null, { timeout: 40000 });
}
// the real flow: System login -> start the doctor plugin -> persist -> reload -> login -> open the leaf -> Run
async function runDoctor(PW, port, logs, errs) {
  const br = await PW.chromium.launch({ headless: true }), pg = await br.newPage({ viewport: { width: 1280, height: 900 } });
  pg.on('console', (m) => { const t = m.text(); if (/§PROC_LOGS|§ZOOM |§PROC-FOLLOWUP|§DOCTOR-BLAME|§AD-PROC-LIVE/.test(t)) logs.push(t); }); pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db', { waitUntil: 'networkidle', timeout: 90000 }); await login(pg);
  await pg.evaluate(async () => { await window.PluginEngine._reg().startBundle('org.kernel.doctor'); await window.PluginEngine.persist(); });
  await pg.reload({ waitUntil: 'networkidle' }); await login(pg);
  const open = async () => { await pg.evaluate(() => { const f = document.getElementById('idmp-menu-filter'); f.value = 'SQL Doctor'; f.dispatchEvent(new Event('input', { bubbles: true })); }); await W(300);
    await pg.evaluate(() => { const r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), (e) => e.offsetParent && /SQL Doctor/.test(e.textContent)); if (r) r.click(); }); await W(1200);
    await pg.evaluate(() => { const b = [].find.call(document.querySelectorAll('.idmp-procpane button'), (x) => /^run$/i.test(x.textContent.trim())); if (b) b.click(); }); await pg.waitForSelector('.idmp-procresult', { timeout: 120000 }).catch(() => {}); await W(400); };
  await open(); return { br, pg, open };
}
(async () => {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { say('§PLG verdict=INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  const real = await serve(null), logs = [], errs = [];
  const { br, pg, open } = await runDoctor(PW, real.address().port, logs, errs);
  const dom = await pg.evaluate(() => { const p = document.querySelector('.idmp-procresult'), rows = p ? [].slice.call(p.querySelectorAll('.pl-row')) : [];
    return { summary: p ? (p.querySelector('.msg') || {}).textContent : '', n: rows.length, links: rows.filter((r) => r.querySelector('a.pl-link')).map((r) => { const a = r.querySelector('a.pl-link'); return { w: Number(a.dataset.zoomWindow), rid: Number(a.dataset.zoomRecord), tid: Number(a.dataset.zoomTableId), text: a.textContent }; }),
      plain: rows.filter((r) => !r.querySelector('a.pl-link')).map((r) => r.textContent) }; });
  const pl = /§PROC_LOGS process=\S.* lines=(\d+) linked=(\d+) shown=(\d+)/.exec(logs.join('\n')), findings = Number((/ (\d+) findings/.exec(dom.summary || '') || [0, 0])[1]);
  say('§PLG-RUN summary=' + JSON.stringify(dom.summary) + ' dom_rows=' + dom.n + ' linked=' + dom.links.length + ' log=' + (pl ? pl[0].slice(0, 90) : 'NONE'));
  if (!pl) { say('§PLG verdict=INCONCLUSIVE judged=0 why=no §PROC_LOGS line: no log line was produced to judge'); await br.close(); real.close(); process.exit(2); }
  check('PL1-lines-shown', 'every produced line is drawn (DOM rows ' + dom.n + ' = min(lines ' + pl[1] + ', 500)) and there are at least as many lines as the ' + findings + ' findings the summary counts', dom.n === Math.min(Number(pl[1]), 500) && Number(pl[1]) >= findings && findings > 0, { dom: dom.n, lines: pl[1], findings });
  // dictionary expectations, own SQL: which tables have a zoom window
  const dict = await pg.evaluate(({ rowsLinks, plain }) => { const q = (s) => { const r = window.__idmpDb.exec(s); return r.length ? r[0].values : []; }; const win = (tid) => { const r = q('SELECT ad_window_id FROM ad_table WHERE ad_table_id=' + Number(tid))[0]; return r && r[0] ? Number(r[0]) : 0; };
    const badLink = rowsLinks.filter((l) => !win(l.tid) || (win(l.tid) !== l.w && !q('SELECT 1 FROM ad_table WHERE ad_table_id=' + l.tid + ' AND po_window_id=' + l.w).length)).length;
    const deadPlain = plain.map((t) => /\((\w+) (\d+)\)$/.exec(t)).filter(Boolean).filter((m) => { const r = q("SELECT ad_window_id FROM ad_table WHERE lower(tablename)='" + m[1].toLowerCase() + "' ORDER BY isview, ad_table_id LIMIT 1")[0]; return r && r[0]; }).length;
    return { badLink, deadPlain, plainFinding: plain.filter((t) => /\((\w+) (\d+)\)$/.test(t)).length }; }, { rowsLinks: dom.links, plain: dom.plain });
  check('PL3-no-dead-link-no-missed-link', 'every link row\'s table has the zoom window the link names (' + dom.links.length + ' links, ' + dict.badLink + ' wrong) and no finding row with a numeric key on a table that HAS a window is plain text (' + dict.plainFinding + ' plain finding rows, ' + dict.deadPlain + ' missed)', dom.links.length > 0 && dict.badLink === 0 && dict.deadPlain === 0, dict);
  // PL2a: clicking routes to _zoom with the dictionary's window and the line's record (any outcome the role gate gives is logged by _zoom)
  const seen = new Set(), pick = dom.links.filter((l) => !seen.has(l.w) && seen.add(l.w)).slice(0, 3), routed = [];
  for (const l of pick) { const n0 = logs.length; await pg.evaluate(({ rid, w }) => { const a = document.querySelector('a.pl-link[data-zoom-window="' + w + '"][data-zoom-record="' + rid + '"]'); if (a) a.click(); }, { rid: l.rid, w: l.w }); await W(1500);
    const z = logs.slice(n0).find((t) => /§ZOOM /.test(t)) || ''; routed.push({ want: l.w + ':' + l.rid, got: z.slice(0, 110), ok: new RegExp('§ZOOM (refused window=' + l.w + '\\b|window=' + l.w + ' \\S+\\.\\S+=' + l.rid + '\\b)').test(z) });
    if (!routed[routed.length - 1].ok) break; if (pick.indexOf(l) < pick.length - 1) await open(); }
  check('PL2a-click-routes-to-zoom', 'clicking a finding link calls the page\'s zoom with that window and that record (' + routed.filter((r) => r.ok).length + ' of ' + pick.length + ' sampled; the System role has no access to tenant windows, so "refused" is the legacy role gate speaking, not a failure)', pick.length > 0 && routed.every((r) => r.ok), routed);
  // PL2b: a window the role CAN open lands on its record (synthetic log, real render, real zoom)
  await open();
  const cand = await pg.evaluate(() => { const H = window.__idmpFieldHelp, q = (s) => { try { const r = window.__idmpDb.exec(s); return r.length ? r[0].values : []; } catch (e) { return []; } };
    for (const wid of H.menu().windows) { let w; try { w = H.windowModel(wid); } catch (e) { continue; } const t = w && w.tabs && w.tabs[0]; if (!t || !t.tableName) continue; const tn = String(t.tableName).toLowerCase(); if (!/^[a-z_][a-z0-9_]*$/.test(tn)) continue;
      const id = q('SELECT ' + tn + '_id FROM ' + tn + ' LIMIT 1')[0], tid = q("SELECT ad_table_id FROM ad_table WHERE lower(tablename)='" + tn + "' ORDER BY isview, ad_table_id LIMIT 1")[0], zw = tid && window.__idmpProcLogs.zoomWindowFor(tid[0], id && id[0]); if (id && id[0] != null && tid && zw === wid) return { wid, tn, rid: id[0], tid: tid[0] }; } return null; });
  if (!cand) check('PL2b-lands', 'a window the role can open lands on its record', false, 'no candidate (table, record, window) found');
  else { const n0 = logs.length; await pg.evaluate((c) => { const box = window.__idmpProcLogs.render([{ msg: 'probe ' + c.tn + ' ' + c.rid, tableId: c.tid, recordId: c.rid }], { name: 'probe' }); document.body.appendChild(box); box.querySelector('a.pl-link').click(); }, cand); await W(2000);
    const z = logs.slice(n0).find((t) => /§ZOOM window=/.test(t)) || ''; check('PL2b-lands', 'a log line for ' + cand.tn + ' ' + cand.rid + ' opens window ' + cand.wid + ' on that record (landed=true)', new RegExp('§ZOOM window=' + cand.wid + ' \\S+=' + cand.rid + ' .*landed=true').test(z), { cand, z: z.slice(0, 140) }); }
  // PL4 text only, PL6 other shapes unchanged
  const t4 = await pg.evaluate(() => { const b = window.__idmpProcLogs.render([{ msg: '<b>x</b> & <i>y</i>', tableId: 0, recordId: 0 }], { name: 't' }); return { hasB: !!b.querySelector('b,i'), text: b.textContent }; });
  check('PL4-text-only', 'a line containing markup is shown as text', !t4.hasB && t4.text === '<b>x</b> & <i>y</i>', t4);
  const t6 = await pg.evaluate(() => { const R = window.__idmpProcLogs.renderResult, cur = () => document.querySelector('.idmp-procresult');   // renderProcResult mounts its pane in the content area
    R({ name: 'Old shape' }, { dispatched: true, ok: true, ad_process_id: 1, classname: 'x', message: 'done', result: { lines: [{ line: 1, name: 'a', qty: 1, price: 2, amount: 2 }], total: 2, subtotal: 2, tax: 0 } }); const o = cur(), oldHasBox = !!(o && o.querySelector('.idmp-proclogs')), oldTable = !!(o && o.querySelector('table'));
    R({ name: 'No logs' }, { dispatched: true, ok: true, ad_process_id: 1, classname: 'x', message: 'done', result: { logs: [] } }); const e = cur(), emptyBox = !!(e && e.querySelector('.idmp-proclogs'));
    R({ name: 'With logs' }, { dispatched: true, ok: true, ad_process_id: 1, classname: 'x', message: 'done', result: { logs: [{ msg: 'one', tableId: 0, recordId: 0 }] } }); const w = cur(); return { oldHasBox, oldTable, emptyBox, withBox: !!(w && w.querySelector('.idmp-proclogs .pl-row')) }; });
  // PL9 (THE ISSUE: a summary a process writes with "<br>" between its lines - Libero's Calculate Material Plan - read "started<br>Created MO=..." on screen; legacy shows it as lines,
  //   ProcessDialog.java:384-389). Only "<br>" becomes a break; other markup in a summary stays text.
  const t9 = await pg.evaluate(() => { const R = window.__idmpProcLogs.renderResult; R({ name: 'Br' }, { dispatched: true, ok: true, ad_process_id: 1, classname: 'x', message: 'started<br>Created <b>MO</b>=2<BR/>finished', result: {} });
    const m = document.querySelector('.idmp-procresult .msg'); return m ? { brs: m.querySelectorAll('br').length, bold: m.querySelectorAll('b').length, text: m.textContent } : null; });
  check('PL9-summary-lines', 'a summary with two "<br>" shows three lines (2 line breaks), no "<br" text, and other markup stays text', !!t9 && t9.brs === 2 && t9.bold === 0 && !/<br/i.test(t9.text) && t9.text === 'startedCreated <b>MO</b>=2finished', t9);
  check('PL6-other-shapes-unchanged', 'a result with the old "lines" shape renders its table and NO log box; an empty log list adds no box; a non-empty one adds the box', t6.oldTable && !t6.oldHasBox && !t6.emptyBox && t6.withBox, t6);
  const src = fs.readFileSync(path.join(ERP, 'idempiere.html'), 'utf8'), blk = src.slice(src.indexOf('function _zoomWindowFor'), src.indexOf('window.__idmpProcLogs ='));
  check('PL5-generic-no-doctor-branch', 'the render code holds no process id, class or check name (one render for every Java process)', blk.length > 500 && !/9550001|SQLDoctor|SQL Doctor|DOC-|LINE-ORPHAN|org\.kernel/.test(blk), { len: blk.length });
  // PL8 (W-PROC-FOLLOWUP, bim-compiler prompts/SQL_DOCTOR.md §D11.18 3): a follow-up process on a log line - on exactly its line, only for a process the role can run, and a click runs it
  const syn = async (fus) => pg.evaluate((f) => { const box = window.__idmpProcLogs.render([{ msg: 'a', tableId: 0, recordId: 0 }, { msg: 'b', tableId: 0, recordId: 0 }, { msg: 'c', tableId: 0, recordId: 0 }], { name: 'fu' }, { followUps: f });
    return [].map.call(box.querySelectorAll('.pl-row'), (r, i) => ({ i, text: r.firstChild && r.firstChild.textContent, fu: [].map.call(r.querySelectorAll('a.pl-follow'), (a) => ({ p: Number(a.dataset.followProcess), line: Number(a.dataset.followLine), label: a.textContent })) })); }, fus);
  const s1 = await syn([{ line: 1, label: 'Blame', ad_process_id: 9550002, params: {} }]), s2 = await syn([{ line: 1, label: 'X', ad_process_id: 999999999, params: {} }, { line: 7, label: 'Y', ad_process_id: 9550002 }]), s3 = await syn(null);
  check('PL8a-on-its-line', 'one follow-up on line 1 of 3 = one link, in row 1 ("b") and nowhere else', s1[1].fu.length === 1 && s1[1].text === 'b' && s1[1].fu[0].line === 1 && s1[0].fu.length + s1[2].fu.length === 0, s1);
  check('PL8b-only-runnable', 'a process the role cannot run (no access row) and a line that does not exist give NO link', s2.every((r) => r.fu.length === 0), s2);
  check('PL8c-none-unchanged', 'a result with no follow-ups renders no follow-up link (every other process unchanged)', s3.every((r) => r.fu.length === 0), s3);
  await open();
  const real8 = await pg.evaluate(() => { const rows = [].slice.call(document.querySelectorAll('.idmp-procresult .pl-row'));
    return rows.map((r, i) => ({ i, text: r.textContent, fu: [].map.call(r.querySelectorAll('a.pl-follow'), (a) => Number(a.dataset.followLine)) })); });
  const findRows = real8.filter((r) => /^\[[A-Z-]+\] (?!CLEAN|FOUND|INCONCLUSIVE|CRASHED|rule from|repair through|SKIPPED|\.\.\.).*\(\w+ [^)]+\)/.test(r.text)), fuRows = real8.filter((r) => r.fu.length);
  say('§PLG-FOLLOWUP real rows=' + real8.length + ' findingRows=' + findRows.length + ' rowsWithFollowUp=' + fuRows.length);
  check('PL8d-one-per-finding', 'on the real doctor run every finding row carries exactly one follow-up on its own line and no other row does (' + fuRows.length + ' of ' + findRows.length + ')', findRows.length > 0 && fuRows.length === findRows.length && fuRows.every((r) => r.fu.length === 1 && r.fu[0] === r.i && findRows.some((f) => f.i === r.i)), { f: findRows.slice(0, 2), u: fuRows.slice(0, 2) });
  const n8 = logs.length; await pg.evaluate(() => { const a = document.querySelector('.idmp-procresult a.pl-follow'); if (a) a.click(); }); await pg.waitForFunction(() => { const h = document.querySelector('.idmp-procresult h3'); return h && /Blame/.test(h.textContent); }, null, { timeout: 120000 }).catch(() => {}); await W(500);
  const after8 = logs.slice(n8), runL = after8.find((t) => /§PROC-FOLLOWUP run proc=9550002/.test(t)) || '', blL = after8.find((t) => /§DOCTOR-BLAME /.test(t)) || '', head8 = await pg.evaluate(() => { const h = document.querySelector('.idmp-procresult h3'); return h ? h.textContent : ''; });
  say('§PLG-FOLLOWUP click ' + runL.slice(0, 200) + ' | ' + blL.slice(0, 260) + ' | pane=' + JSON.stringify(head8));
  check('PL8e-click-runs-it', 'a click on a finding\'s follow-up runs SQL Doctor Blame with that line\'s check and target, and its result pane replaces the doctor\'s (§DOCTOR-BLAME ops=0)', /"Check":"[A-Z-]+","TableName":"\w+","RecordKey":"[^"]+"/.test(runL) && /ops=0/.test(blL) && /Blame/.test(head8), { runL, blL, head8 });
  check('PL7-no-page-errors', '0 page errors across the run', errs.length === 0, errs.slice(0, 2));
  await br.close(); real.close();
  // mutant: the page without the render line must fail PL1
  const mut = await serve((t) => t.replace("if (!absent && r && r.logs && r.logs.length) pane.appendChild(_procLogs(r.logs, proc, r.object));", "")), mlogs = [], merrs = [];
  const m = await runDoctor(PW, mut.address().port, mlogs, merrs), mdom = await m.pg.evaluate(() => ({ n: document.querySelectorAll('.idmp-procresult .pl-row').length })); await m.br.close(); mut.close();
  check('PL1-mutant-caught', 'the page WITHOUT the render draws 0 lines (' + mdom.n + '): the same judge PL1 fails on it, so it can fail', mdom.n === 0, mdom);
  // mutant: the follow-up drawn on the NEXT line must fail PL8a (the same judge, on a page that misplaces it)
  const mut2 = await serve((t) => { const a = "(fus[li] || []).forEach(function (f) {", n = t.split(a).length - 1; if (n !== 1) throw new Error('wrongline mutant NOT-APPLIED ' + n); return t.replace(a, "(fus[li - 1] || []).forEach(function (f) {"); }), m2 = await runDoctor(PW, mut2.address().port, [], []);
  const ms1 = await m2.pg.evaluate(() => { const box = window.__idmpProcLogs.render([{ msg: 'a' }, { msg: 'b' }, { msg: 'c' }], { name: 'fu' }, { followUps: [{ line: 1, label: 'Blame', ad_process_id: 9550002 }] }); return [].map.call(box.querySelectorAll('.pl-row'), (r) => r.querySelectorAll('a.pl-follow').length); });
  await m2.br.close(); mut2.close();
  check('PL8a-mutant-caught', 'the page drawing the follow-up on the next line puts it in row ' + ms1.indexOf(1) + ', not row 1: PL8a\'s judge fails on it', ms1[1] === 0 && ms1[2] === 1, ms1);
  say('§PLG verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed);
  process.exit(failed ? 1 : 0);
})().catch((e) => { say('§PLG-CRASH ' + (e && e.stack || e)); process.exit(1); });
