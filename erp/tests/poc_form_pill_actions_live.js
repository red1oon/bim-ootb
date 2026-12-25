// ⚠ DO NOT REMOVE — Scope guard. W-FORM-RECORD-ACTIONS (was W-FORM-PILL-ACTIONS: our own New / Save / Process pills, retired; a record's actions are legacy's toolbar and its Document Action button).
// ISSUES it proves or disproves (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-FORMBUTTONS):
//   (1) a second set of record controls stands beside legacy's toolbar (a New / Save / Process / Posted pill);
//   (2) the toolbar's Process list and the Document Action dialog offer different actions (ProcessButtonPopup ends in the same WDocActionPanel);
//   (3) an action picked in the Process list runs on another lane than the dialog's OK: it must log the same dispatch and commit one signed, chain-verified op;
//   (4) New leaves the form for a ring or a modal box.
// READ THE LOG; an exit code is not evidence. Run: node erp/tests/poc_form_pill_actions_live.js     falsifier: RA_BREAK=2 | 3 turns that row red.
'use strict';
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright'));
const http = require('http'), fs = require('fs'), path = require('path'), DA = require('./doc_action.js');
const ROOT = path.join(__dirname, '..', '..'), BREAK = process.env.RA_BREAK || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), logs = [], errs = [];
  page.on('console', m => logs.push(m.text())); page.on('pageerror', e => errs.push(e.message));
  let pass = 0, fail = 0; const ok = (label, cond, extra) => { console.log('   ' + (cond ? '🟢' : '🔴') + ' ' + label + (extra ? ' — ' + extra : '')); cond ? pass++ : fail++; };
  await page.goto('http://localhost:' + server.address().port + '/erp/idempiere.html?login=GardenAdmin&window=143', { waitUntil: 'networkidle' });
  await require('./legacy_open.js').showAllRows(page); await page.waitForTimeout(600);
  const pills = () => page.evaluate(() => ['formnew', 'formsave', 'formproc', 'formedit', 'formdel', 'posted', 'preview'].filter(id => document.getElementById('pill-' + id)));
  const grid = await pills();
  // a completed order: its actions are Close, Re-activate, Void
  const id = await page.evaluate(() => { const r = window.__idmpDb.exec("SELECT c_order_id FROM c_order WHERE ad_client_id=11 AND issotrx='Y' AND docstatus='CO' ORDER BY 1"); const on = (r.length ? r[0].values : []).map(v => String(v[0])), tr = [...document.querySelectorAll('.idmp-grid tbody tr[data-ad-record]')].find(t => on.indexOf(t.getAttribute('data-ad-record')) >= 0); if (!tr) return null; tr.click(); return tr.getAttribute('data-ad-record'); });
  await page.waitForTimeout(900);
  if (!id) { console.log('§W-FORM-RECORD-ACTIONS INCONCLUSIVE no completed sales order on the grid'); process.exit(2); }
  ok('(1) no pill of ours doubles the record toolbar, in the grid or on the form', !grid.length && !(await pills()).length, JSON.stringify(grid));
  const dialog = await DA.list(page); await page.waitForTimeout(300);
  await page.click('#idmp-toolbar [data-tb="process"]'); await page.waitForSelector('#idmp-proc-ov');
  let list = await page.$$eval('#idmp-proc-ov [data-docact]', e => e.map(x => x.getAttribute('data-docact'))); if (BREAK === '2') list = list.slice(1);
  ok('(2) the Process list offers the dialog\'s actions, in its order', (dialog || []).length > 0 && JSON.stringify(list) === JSON.stringify(dialog), 'dialog=' + JSON.stringify(dialog) + ' list=' + JSON.stringify(list));
  const n0 = logs.length; if (BREAK !== '3') await page.click('#idmp-proc-ov [data-docact="CL"]'); await page.waitForTimeout(3500);
  const mine = logs.slice(n0), run = mine.filter(l => /^§AD-DOCFSM-LIVE .*clicked=CL .*to=CL/.test(l)), com = mine.filter(l => /^§CRUD process committed key=c_order .*verifyChain=ok/.test(l));
  const tip = await page.evaluate(i => window.__crud.withModelTrx(q => q('SELECT docstatus AS s FROM c_order WHERE c_order_id=' + Number(i)))[0], id);
  ok('(3) Close picked in the Process list: the dialog\'s own dispatch, one signed op, the order is Closed', run.length === 1 && com.length === 1 && tip.s === 'CL', JSON.stringify({ run, com: com.map(l => l.slice(0, 160)), tip }));
  await page.evaluate(() => { const o = document.getElementById('idmp-proc-ov'); if (o) o.remove(); });
  await page.click('#idmp-toolbar [data-tb="new"]'); await page.waitForSelector('#idmp-inline-mount .cfrow', { timeout: 10000 }).catch(() => {});
  const nw = await page.evaluate(() => ({ inline: !!document.querySelector('#idmp-inline-mount .cfrow'), ring: !!document.querySelector('#crudRing.open'), modal: !!document.querySelector('#crudForm.open'), snap: window.IdmpGridTab.snapshot().newMode }));
  ok('(4) New enters the record in the form, no ring and no modal box', nw.inline && nw.snap && !nw.ring && !nw.modal, JSON.stringify(nw));
  ok('(5) no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  console.log('\n' + (fail ? '❌' : '✅') + ' W-FORM-RECORD-ACTIONS: ' + pass + '/' + (pass + fail) + ' PASS (' + fail + ' FAIL)');
  await browser.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FATAL', e); server.close(); process.exit(1); });
