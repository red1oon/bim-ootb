// ⚠ DO NOT REMOVE — Scope guard. W-CRITIC-PROCESS-LIVE: a document action runs for real (signed, kept after a reload), from the form's Document Action dialog; and it is refused where legacy refuses it.
// Rewritten 2026-12-25 (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-FORMBUTTONS): it had judged our own Process pill, a Complete of orders without a Document Type (legacy: "No Document Type") and op types of the
//   engine before the model layer. The rows a Complete writes (shipment, invoice, stock, postings) are poc_depth_cycle_live.js.
// ISSUES it proves or disproves:
//   ACT 1 (GardenWorld, a completed POS-type order)  R1 the dialog offers legacy's actions; R2 Re-activate and R4 Complete each commit one signed, chain-verified op and set the status;
//          R3 / R5 the status is still there after a page reload, in the grid as well.
//   ACT 2 (the migrated Odoo tenant, whose orders have no Document Type)  O0 the arrived role holds the process's access, as legacy gives it (ad_role_access_overlay.js); then it is taken away (IsActive='N'):  O1 the Document Action button is off (GridField.isEditable :524-537); O2 the same actions are off in the toolbar's
//          Process list (ProcessButtonPopup.render) and absent from the grid's batch bar; O3 the engine refuses Complete with "No Document Type" (MOrder.prepareIt), nothing is signed, the status stays.
// READ THE LOG; an exit code is not evidence. Run: node erp/tests/poc_critic_process_signed_live.js     falsifiers: CP_BREAK=RE (Re-activate cancelled -> R2 R3) | access (the role keeps the process -> O1 O2)
'use strict';
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright'));
const DA = require('./doc_action.js'), LO = require('./legacy_open.js'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), BREAK = process.env.CP_BREAK || '', J = JSON.stringify;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(r => server.listen(0, r)); const base = 'http://localhost:' + server.address().port + '/erp/idempiere.html?seed=ad_seed.db&window=143&';
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), logs = [], errs = [];
  page.on('console', m => logs.push(m.text())); page.on('pageerror', e => errs.push(e.message));
  let pass = 0, fail = 0; const ok = (label, cond, extra) => { console.log('   ' + (cond ? '🟢' : '🔴') + ' ' + label + (extra ? ' — ' + extra : '')); cond ? pass++ : fail++; };
  const open = async q => { await page.goto(base + q, { waitUntil: 'networkidle' }); await LO.showAllRows(page); await page.waitForTimeout(1500); };
  const signed = id => page.evaluate(i => new Promise(res => { const c = window.__crud, f = () => res(c.readTip('c_order', i)); if (c.withSidecar) c.withSidecar(f); else f(); }), id);
  const row = id => page.evaluate(i => { const tr = document.querySelector('.idmp-grid tbody tr[data-ad-record="' + i + '"]'); return tr ? tr.textContent.replace(/\s+/g, ' ') : null; }, id);
  const form = async id => { await page.evaluate(i => { const tr = document.querySelector('.idmp-grid tbody tr[data-ad-record="' + i + '"]'); if (tr) tr.click(); }, id); await page.waitForTimeout(900); };
  const pick = sql => page.evaluate(s => { const r = window.__idmpDb.exec(s); return r.length ? r[0].values : []; }, sql);
  const act = async code => { const n0 = logs.length, ran = await DA.run(page, code); for (let i = 0; i < 60 && !logs.slice(n0).some(l => /^§CRUD process (committed|key=.*REFUSED)/.test(l)); i++) await page.waitForTimeout(250); await page.waitForTimeout(1200);
    return { ran, committed: logs.slice(n0).filter(l => /^§CRUD process committed key=c_order .*verifyChain=ok/.test(l)).length }; };

  // ═══ ACT 1 — GardenWorld
  const GW = 'login=GardenAdmin'; await open(GW);
  const t = (await pick("SELECT o.c_order_id, o.documentno FROM c_order o JOIN c_doctype d ON d.c_doctype_id=o.c_doctype_id WHERE d.iscanbereactivated='Y' AND d.isautogenerateinout='Y' AND o.docstatus='CO' ORDER BY 1 LIMIT 1"))[0];
  if (!t) { console.log('§CRITIC-PROCESS INCONCLUSIVE no completed order to re-activate'); process.exit(2); }
  const id = t[0]; await form(id); const offered = await DA.list(page); console.log('§CRITIC-PROCESS order=' + t[1] + '(' + id + ') offered=' + J(offered));
  ok('R1 the dialog offers Close, Re-activate and Void for a completed order', J(offered) === J(['CL', 'RE', 'VO']), J(offered));
  const re = BREAK === 'RE' ? (await DA.list(page), { ran: false, committed: 0 }) : await act('RE'), sRe = await signed(id);
  ok('R2 Re-activate: one signed op, chain verified, In Progress', re.ran && re.committed === 1 && sRe === 'IP', J({ re, signed: sRe }));
  await open(GW); const s1 = await signed(id), r1 = await row(id); ok('R3 after a reload the order is still In Progress, in the grid too', s1 === 'IP' && /In Progress/.test(r1 || ''), J({ signed: s1, row: (r1 || '').slice(0, 90) }));
  await form(id); const co = await act('CO'), sCo = await signed(id); ok('R4 Complete: one signed op, chain verified, Completed', co.ran && co.committed === 1 && sCo === 'CO', J({ co, signed: sCo }));
  await open(GW); const s2 = await signed(id), r2 = await row(id); ok('R5 after a reload the order is still Completed, in the grid too', s2 === 'CO' && /Completed/.test(r2 || ''), J({ signed: s2, row: (r2 || '').slice(0, 90) }));

  // ═══ ACT 2 — the migrated Odoo tenant
  await open('shard=12-odoo.db&login=Odoo'); const od = (await pick("SELECT c_order_id, documentno, docstatus, c_doctype_id FROM c_order WHERE ad_client_id=12 AND docstatus IN ('DR','IP') ORDER BY 1 LIMIT 2"));
  const pid = Number((await pick("SELECT ad_process_id FROM ad_column WHERE columnname='DocAction' AND ad_table_id=259"))[0][0]), rid = await page.evaluate(() => Number(window.APP.roleId)), grants = Number((await pick('SELECT count(*) FROM ad_process_access WHERE ad_role_id=' + rid + ' AND ad_process_id=' + pid))[0][0]);
  console.log('§CRITIC-PROCESS odoo orders=' + J(od) + ' role=' + rid + ' process=' + pid + ' grants=' + grants);
  ok('O0 the migrated tenant\'s role holds the Document Action process', grants === 1, J({ rid, pid, grants }));
  if (od.length < 2) { console.log('§CRITIC-PROCESS INCONCLUSIVE the tenant no longer has two open orders: ACT 2 not judged'); fail++; } else {
    if (BREAK !== 'access') await page.evaluate(a => { window.__idmpDb.run("UPDATE ad_process_access SET isactive='N' WHERE ad_process_id=" + a.pid + ' AND ad_role_id=' + a.rid); window.dispatchEvent(new CustomEvent('ad:access-changed')); }, { pid, rid });
    const ids = od.map(o => o[0]);
    await page.evaluate(l => l.forEach(i => { const c = document.querySelector('.idmp-grid tbody tr[data-ad-record="' + i + '"] input[type="checkbox"]'); if (c) c.click(); }), ids); await page.waitForTimeout(500);
    const batch = await page.evaluate(() => ({ text: (document.getElementById('idmp-batchbar') || {}).textContent, acts: [...document.querySelectorAll('#idmp-batchbar .idmp-batch-act')].length }));
    await form(ids[0]); const btn = await page.evaluate(s => { const b = document.querySelector(s); return b ? { text: b.textContent.trim(), off: b.disabled } : null; }, DA.BTN);
    const nm = (await pick("SELECT f.name, (SELECT docaction FROM c_order WHERE c_order_id=" + ids[0] + ") FROM ad_field f JOIN ad_column c ON c.ad_column_id=f.ad_column_id WHERE f.ad_tab_id=186 AND c.columnname='DocAction'"))[0], want = nm[1] ? 'Document Action' : nm[0];   // a button without a value reads the field's name (WButtonEditor.setValue :268)
    ok('O1 the Document Action button stands in its place ("' + want + '": the record has ' + (nm[1] ? 'a' : 'no') + ' DocAction) and is off for a role without its process', !!btn && btn.text === want && btn.off, J(btn));
    await page.click('#idmp-toolbar [data-tb="process"]').catch(() => {}); await page.waitForTimeout(300);
    const list = await page.$$eval('#idmp-proc-ov [data-docact]', e => e.map(x => ({ act: x.getAttribute('data-docact'), off: x.disabled }))); await page.evaluate(() => { const o = document.getElementById('idmp-proc-ov'); if (o) o.remove(); });
    ok('O2 its actions are listed but off in the toolbar\'s Process list, and the batch bar offers none', list.length > 0 && list.every(x => x.off) && / selected/.test(batch.text || '') && batch.acts === 0, J({ list, batch }));
    const n0 = logs.length; await page.evaluate(i => window.__crud.process('C_Order', i, 'CO', { from: 'IP', to: 'CO', outcome: 'success' }), ids[0]); for (let i = 0; i < 60 && !logs.slice(n0).some(l => /^§CRUD process (committed|key=.*REFUSED)/.test(l)); i++) await page.waitForTimeout(250);
    const why = logs.slice(n0).filter(l => /^§CRUD process /.test(l)), s3 = await signed(ids[0]);
    ok('O3 the engine refuses Complete of an order without a Document Type, nothing is signed', od[0][3] == null && why.length === 1 && /REFUSED by the model: No Document Type/.test(why[0]) && s3 == null, J({ why, signed: s3 }));
  }
  ok('E no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  console.log('\n' + (fail ? '❌' : '✅') + ' W-CRITIC-PROCESS-LIVE: ' + pass + '/' + (pass + fail) + ' PASS (' + fail + ' FAIL)');
  await browser.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FATAL', e); try { server.close(); } catch (x) {} process.exit(1); });
