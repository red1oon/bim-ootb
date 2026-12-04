// ⚠ DO NOT REMOVE — PROBE (wiring + the TWIN check, not a unit witness) for prompts/NLP_GUIDED_CATEGORIES.md §G17 (5). Serve the repo root: python3 -m http.server 8811 --bind 127.0.0.1; node nl/tests/probe_erp_page.js 8811. READ its § lines.
// The REAL erp/idempiere.html (logged in as GardenAdmin) + the REAL nl/index.html in headless Chromium, one browser context (BroadcastChannel is per browser profile). Numbers from the DOM, no screenshots.
//   TWIN: the ERP page WITH the port vs the SAME page as it stands on the branch point (git show <base>:erp/idempiere.html, served in a second context): menu group / leaf counts, the ordered row names,
//   the console § menu line — identical; the port adds no node to the DOM (body children other than <script> tags, and any element named nl-/nlport = 0 added). Then the NL tab: hello-back app 'erp', the ONE view shows the menu tree,
//   typing a window name + Enter opens THAT window in the ERP (the MDI tab title), a process opens its parameter dialog in the ERP, 0 page errors in both.
const path = require('path'), cp = require('child_process');
const { chromium } = require(path.join(require('os').homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright'));
const PORT = process.argv[2] || '8811', BASE = process.argv[3] || '890cfc24', ROOT = path.resolve(__dirname, '../..');
const baseHtml = cp.execFileSync('git', ['show', BASE + ':erp/idempiere.html'], { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8');
const URL_ERP = `http://127.0.0.1:${PORT}/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin`;
const portHtml = require('fs').readFileSync(path.join(ROOT, 'erp/idempiere.html'), 'utf8');
async function erpPage(ctx, tag, errs, logs, baseline, mutate) {
  const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(tag + ': ' + String(e.message))); pg.on('console', m => { const t = m.text(); if (/§IDEMPIERE menu groups|§ERP_NL_PORT/.test(t)) logs.push(tag + ' ' + t); });
  if (baseline) await pg.route('**/erp/idempiere.html*', r => r.fulfill({ status: 200, contentType: 'text/html', body: baseHtml }));
  if (mutate) await pg.route('**/erp/idempiere.html*', r => r.fulfill({ status: 200, contentType: 'text/html', body: mutate(portHtml) }));
  await pg.goto(URL_ERP, { waitUntil: 'networkidle', timeout: 120000 });
  await pg.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 90000 });
  await pg.waitForTimeout(500); return pg;
}
const twin = pg => pg.evaluate(() => { const rows = [...document.querySelectorAll('#idmp-tree .idmp-row')], leaves = rows.filter(r => r.classList.contains('leaf')), names = rows.map(r => r.dataset.menuId + ':' + r.textContent);
  let h = 2166136261; const s = names.join('|'); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return { nodes: document.querySelectorAll('#idmp-tree .idmp-node').length, rows: rows.length, leaves: leaves.length, folders: rows.length - leaves.length, hash: h.toString(16), bodyChildren: [...document.body.children].filter(e => e.tagName !== 'SCRIPT').length, nlNodes: document.querySelectorAll('[id*="nl-"],[class*="nl-"],[id*="nlport"],[class*="nlport"]').length, ctx: document.getElementById('idmp-ctx').textContent }; });
(async () => {
  const br = await chromium.launch({ headless: true }), errs = [], logs = [];
  const ctxBase = await br.newContext({ viewport: { width: 1400, height: 900 } }), ctx = await br.newContext({ viewport: { width: 1600, height: 1000 } });
  const pb = await erpPage(ctxBase, 'BASE', errs, logs, true), tb = await twin(pb);
  const pe = await erpPage(ctx, 'PORT', errs, logs, false), te = await twin(pe);
  console.log('§PROBE twin baseline(' + BASE + ') ' + JSON.stringify(tb)); console.log('§PROBE twin with-port        ' + JSON.stringify(te));
  const same = ['nodes', 'rows', 'leaves', 'folders', 'hash', 'bodyChildren', 'ctx'].every(k => tb[k] === te[k]) && te.nlNodes === 0;
  const lb = logs.find(l => /^BASE .*menu groups/.test(l)), le = logs.find(l => /^PORT .*menu groups/.test(l));
  const strip = l => (l || '').replace(/^(BASE|PORT) /, '').replace(/\[[^\]]*\]\s*/, '');
  console.log('§PROBE twin console: ' + JSON.stringify(strip(lb)) + ' vs ' + JSON.stringify(strip(le)));
  console.log('§PROBE twin check menu groups/leaves/names/DOM identical with the port loaded → ' + (same && strip(lb) === strip(le) ? 'IDENTICAL' : 'DIFFERENT'));
  await ctxBase.close();
  // the NL tab, same context as the port-loaded ERP page
  const nl = await ctx.newPage(), nlLogs = []; nl.on('pageerror', e => errs.push('NL: ' + String(e.message))); nl.on('console', m => { const t = m.text(); if (/§NL_TAB/.test(t)) nlLogs.push(t); if (m.type() === 'error') errs.push('NL console: ' + t); });
  await nl.goto(`http://127.0.0.1:${PORT}/nl/index.html`);
  await nl.waitForFunction(() => /linked to the erp/i.test((document.getElementById('status') || {}).textContent || ''), null, { timeout: 120000 }).catch(() => {});
  for (let i = 0; i < 300 && !nlLogs.some(l => /tree nodes=/.test(l)); i++) await nl.waitForTimeout(200);
  console.log('§PROBE nl status ' + JSON.stringify(await nl.$eval('#status', e => e.textContent)));
  console.log('§PROBE nl ' + (nlLogs.find(l => /erp_menu/.test(l)) || 'NO erp_menu line')); console.log('§PROBE nl ' + (nlLogs.find(l => /tree nodes=/.test(l)) || 'NO tree line'));
  const one = () => nl.evaluate(() => { const gs = [...document.querySelectorAll('#osvg g.node')]; return { n: gs.length, labels: gs.slice(0, 40).map(g => (g.querySelector('text.lab') || {}).textContent), cand: gs.filter(g => / cand/.test(g.getAttribute('class'))).map(g => (g.querySelector('text.lab') || {}).textContent), ans: document.getElementById('oneAns').textContent, bld: document.getElementById('oneBld').textContent }; });
  const s0 = await one(); console.log('§PROBE one view (nothing typed) nodes=' + s0.n + ' first=' + JSON.stringify(s0.labels.slice(0, 6)) + ' building=' + JSON.stringify(s0.bld));
  const title = () => pe.evaluate(() => { const t = document.querySelector('#idmp-wintabs .idmp-wintab.active .lbl'); return t ? t.textContent : null; });
  const t0 = await title();
  // typing narrows the tree
  await nl.click('#oq'); await nl.keyboard.type('sales ord', { delay: 20 }); await nl.waitForTimeout(500); const s1 = await one();
  console.log('§PROBE typed "sales ord" → nodes=' + s1.n + ' matches=' + JSON.stringify(s1.cand.slice(0, 6)));
  await nl.keyboard.type('er', { delay: 20 }); await nl.keyboard.press('Enter');
  for (let i = 0; i < 50 && (await title()) === t0; i++) await nl.waitForTimeout(200);
  const t1 = await title(); console.log('§PROBE typed a window name "sales order" + Enter → ERP MDI active tab ' + JSON.stringify(t0) + ' → ' + JSON.stringify(t1) + ' → ' + (t1 === 'Sales Order' ? 'THAT WINDOW OPENED' : 'NOT OPENED') + ' · NL says ' + JSON.stringify((await one()).ans));
  const off = await nl.evaluate(() => [...document.querySelectorAll('#osvg g.node.off')].map(g => (g.querySelector('text.lab') || {}).textContent + ' [' + (g.querySelector('text.sub') || {}).textContent + ']'));
  console.log('§PROBE offshoots of Sales Order on the tree: ' + JSON.stringify(off));
  // a process: opens its parameter dialog in the ERP; nothing runs from the NL tab
  await nl.fill('#oq', ''); await nl.keyboard.press('Escape'); await nl.click('#oq'); await nl.keyboard.type('Copy Role', { delay: 15 }); await nl.keyboard.press('Enter');
  await pe.waitForFunction(() => /Copy Role|process/i.test((document.getElementById('idmp-status-main') || {}).textContent || ''), null, { timeout: 10000 }).catch(() => {});
  console.log('§PROBE typed a process "Copy Role" + Enter → ERP status line ' + JSON.stringify(await pe.$eval('#idmp-status-main', e => e.textContent)) + ' · NL says ' + JSON.stringify((await one()).ans));
  // the glow (ERP): hover an action → the log reads kernel_ops through the port (no ops yet → nothing lights)
  const gl = await nl.evaluate(() => { const g = [...document.querySelectorAll('#osvg g.node.act, #osvg g.node.offact')][0]; if (g) g.dispatchEvent(new MouseEvent('mouseenter')); return !!g; });
  await nl.waitForTimeout(800); console.log('§PROBE hover an action: found=' + gl + ' · ' + (nlLogs.filter(l => /footprint|glow erp/.test(l)).slice(-2).join(' | ') || 'no footprint line'));
  const t2 = await twin(pe); console.log('§PROBE ERP menu after the NL tab ran things: leaves=' + t2.leaves + ' rows=' + t2.rows + ' hash=' + t2.hash + ' → ' + (t2.hash === te.hash ? 'MENU UNCHANGED' : 'MENU CHANGED'));
  { // MUT: the port's page with ONE visible thing added (a banner) must read DIFFERENT, else the twin check judged nothing
    const ctx3 = await br.newContext({ viewport: { width: 1400, height: 900 } }), pm = await erpPage(ctx3, 'MUT', [], [], false, h => h.replace('</body>', '<div id="nl-banner" style="position:fixed;top:0;left:0">NL linked</div></body>')), tm = await twin(pm);
    const diff = ['nodes', 'rows', 'leaves', 'folders', 'hash', 'bodyChildren', 'ctx'].some(k => tm[k] !== te[k]) || tm.nlNodes !== 0;
    console.log('§PROBE twin MUT (a banner added to the page) bodyChildren ' + te.bodyChildren + ' → ' + tm.bodyChildren + ', nl-named elements ' + tm.nlNodes + ' → ' + (diff ? 'DIFFERENT (as it must)' : 'STILL IDENTICAL: the twin check judged nothing — INCONCLUSIVE')); await ctx3.close(); }
  console.log('§PROBE errors ' + errs.length + ' ' + JSON.stringify(errs.slice(0, 6)));
  await br.close();
})().catch(e => { console.log('§PROBE_FAIL', e.stack || e.message); process.exit(1); });
