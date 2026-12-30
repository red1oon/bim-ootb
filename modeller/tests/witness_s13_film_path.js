#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-S13-LIVE (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S13). Read the log after every run.
 * PROVES: modeller/proj_order_ui.js
 * The path the film took, by real clicks on this tree (BASE_REF=<git ref> serves that ref's three owner files instead, for the before-fix run):
 * Duplex → Fit → wall #82 → Move → drag the Y scale cube ×1.25 → Esc → ERP ▸ Project Order → Generate → Open in ERP (GardenAdmin).
 *   F1  right after Generate the panel offers no A/B, says no variant, carries no scope note                    (issue S9-F1)
 *   F2a the header's Planned Amount is the panel's planned figure                                              (issue S9-F2, header)
 *   F2b the line is reachable on a tab the ERP shows: Project ▸ Phase ▸ Task ▸ Task Line, 1 row, that amount    (issue S9-F2, line)
 * INCONCLUSIVE (not PASS) when the path did not get far enough to judge.
 */
'use strict';
const path = require('path'), cp = require('child_process');
const { runE2E } = require('./e2e_harness');
const ROOT = path.join(__dirname, '..', '..'), BASE = process.env.BASE_REF || '';
const OWNERS = ['modeller/proj_order_ui.js', 'viewer/proj_order_state.js', 'viewer/proj_fold.js'];
const verdict = [];
const V = (n, s, d) => { verdict.push(s); console.log('§S13_LIVE ' + n + ' ' + d + ' => ' + s); };
const num = s => Math.round(Number(String(s == null ? '' : s).replace(/[^\d.\-]/g, '')) * 100) / 100;   // to the cent: the ERP field shows 3 decimals, the panel 2

runE2E('W-S13-LIVE', async (t) => {
  const pg = t.pg, origin = new URL(pg.url()).origin;
  const slog = () => t.slog;
  console.log('§S13_LIVE TREE ' + (BASE ? 'owners served from ' + BASE + ' ' + cp.execSync('git -C ' + ROOT + ' rev-parse --short ' + BASE).toString().trim() : 'working tree'));
  if (BASE) {
    const body = {}; OWNERS.forEach(f => { body['/' + f] = cp.execSync('git -C ' + ROOT + ' show ' + BASE + ':' + f, { maxBuffer: 1 << 25 }); });
    await pg.setRequestInterception(true);
    pg.on('request', r => { const p = new URL(r.url()).pathname; if (body[p]) { console.log('§S13_LIVE BASE_SERVED ' + p); r.respond({ status: 200, contentType: 'text/javascript', body: body[p] }); } else r.continue(); });
    await pg.reload({ waitUntil: 'load', timeout: 60000 });   // the harness has already loaded the page: load it again so every owner comes from BASE
    await pg.waitForFunction('window.__sceneReady===true && !!window.THREE && !!window.A && !!window.Bonsai', { timeout: 60000 });
  }
  await t.open('Duplex');
  const WALL = 82;
  const pt = await pg.evaluate(f => window.__e2e.clickPointFor(f, p => document.elementFromPoint(p[0], p[1]) === window.A.renderer.domElement), WALL);
  if (pt) { await pg.mouse.click(pt[0], pt[1]); await t.sleep(900); }
  const sel = await pg.evaluate(() => [...(window.Bonsai._selSet || [])]);
  if (sel.length !== 1 || sel[0] !== WALL) { V('F1', 'INCONCLUSIVE', 'wall #82 not selected: ' + JSON.stringify(sel)); return; }
  await pg.click('#b-move'); await t.sleep(1200);
  const G = await pg.evaluate(() => { const g = window.A.scene.getObjectByName('MoveGizmo'), h = {}; g.traverse(o => { if (o.userData && o.userData.moveAxis && o.geometry && !h[o.userData.moveAxis]) h[o.userData.moveAxis] = o.getWorldPosition(new window.THREE.Vector3()).toArray(); }); return { c: g.getWorldPosition(new window.THREE.Vector3()).toArray(), h }; });
  const d = G.h.scaleY.map((v, i) => v - G.c[i]), L = Math.hypot(...d);
  await t.drag(await t.proj(...G.h.scaleY), await t.proj(...G.h.scaleY.map((v, i) => v + d[i] / L * 0.25 * 17.383)), 12); await t.sleep(2500);
  const sc = await t.lastOp(); console.log('§S13_LIVE STRETCH op=' + sc.op_type + ' fy=' + (sc.parameters && sc.parameters.fy));
  if (sc.op_type !== 'GEOM_SCALE') { V('F1', 'INCONCLUSIVE', 'stretch did not land'); return; }
  await pg.keyboard.press('Escape'); await t.sleep(900);
  const waitLog = async (re, from, n) => { for (let i = 0; i < n && !slog().slice(from).some(l => re.test(l)); i++) await t.sleep(500); return slog().slice(from).filter(l => re.test(l)).pop() || ''; };
  const n0 = slog().length; await pg.click('#s9-erp-btn'); await waitLog(/^§S9-STATE/, n0, 480); await t.sleep(800);
  const txt0 = await pg.evaluate(() => (document.getElementById('s9-state') || {}).textContent || '');
  console.log('§S13_LIVE BEFORE_GENERATE panel="' + txt0 + '"');
  const n1 = slog().length; await pg.click('#s9-generate'); await waitLog(/^§S9-ACT kind=generate/, n1, 240); await t.sleep(1200);
  const st = slog().slice(n1).filter(l => /^§S9-STATE/.test(l)).pop() || '';
  const p = await pg.evaluate(() => ({ variant: (document.getElementById('s9-variant') || {}).textContent || null, scope: (document.getElementById('s9-scope') || {}).textContent || null, a: !!document.getElementById('s9-a'), b: !!document.getElementById('s9-b'), state: (document.getElementById('s9-state') || {}).textContent || '', href: (document.getElementById('s9-open') || {}).href || null }));
  console.log('§S13_LIVE ' + st); slog().slice(n1).filter(l => /^§(S9-GENERATE|PROJ_)/.test(l)).forEach(l => console.log('§S13_LIVE ' + l));
  const planned = num((p.state.match(/planned \S+ ([\d,.]+)/) || [])[1]), before = num((txt0.match(/price at \S+ ([\d,.]+)/) || [])[1]);
  V('F1', !p.href ? 'INCONCLUSIVE' : (!p.variant && !p.scope && !p.a && !p.b && before === planned ? 'PASS' : 'FAIL'),
    'priceBefore=' + before + ' planned=' + planned + ' variant=' + JSON.stringify(p.variant) + ' scope=' + JSON.stringify(p.scope) + ' A=' + p.a + ' B=' + p.b);
  if (!p.href) return;

  const ep = await pg.browser().newPage(); await ep.setViewport({ width: 1600, height: 900 });
  const elog = []; ep.on('console', m => { const x = m.text(); if (/^§/.test(x)) elog.push(x); });
  await ep.goto(p.href.replace(/^https?:\/\/[^/]+/, origin) + '&login=GardenAdmin', { waitUntil: 'load', timeout: 300000 });
  for (let i = 0; i < 180 && !elog.some(l => /IDEMPIERE-DEEPLINK record=\d+ landed/.test(l)); i++) await t.sleep(1000);
  await t.sleep(2500);
  const pane = () => ep.evaluate(() => ({ tabs: [...document.querySelectorAll('#idmp-detail .idmp-dtab')].map(e => e.textContent + (e.classList.contains('sel') ? '*' : '')),
    message: (document.querySelector('#idmp-detail .dp-msg') || {}).textContent || null, rows: [...document.querySelectorAll('#idmp-detail .idmp-pgrid tbody tr')].map(tr => [...tr.querySelectorAll('td[data-ad-col]')].map(td => td.getAttribute('data-ad-col').toLowerCase() + '=' + td.textContent.trim()).filter(s => /amt=|price=|qty=|^name=/.test(s)).join(' ')).filter(Boolean) }));
  const header = await ep.evaluate(() => { const e = document.querySelector('#idmp-inline-mount [data-col="plannedamt"].cfi, [data-col="plannedamt"].cfi'); return e ? (e.value != null ? e.value : e.textContent) : null; });
  const P0 = await pane(); console.log('§S13_LIVE ERP_PROJECT plannedAmtField=' + JSON.stringify(header) + ' pane=' + JSON.stringify(P0));
  V('F2a HEADER', !P0.tabs.length ? 'INCONCLUSIVE' : (header != null && num(header) === planned ? 'PASS' : 'FAIL'), 'headerPlanned=' + JSON.stringify(header) + ' panelPlanned=' + planned);
  const tab = async name => { const h = await ep.evaluateHandle(n => [...document.querySelectorAll('#idmp-detail .idmp-dtab')].find(e => e.textContent === n) || null, name); const el = h.asElement(); if (!el) return false; if (!await el.evaluate(e => e.classList.contains('sel'))) { await el.click(); await t.sleep(1800); } return true; };
  const open = async () => { const b = await ep.$('#idmp-detail [data-dp="edit"]'); if (!b) return false; await b.click(); await t.sleep(2500); return true; };
  let reached = false;
  if (await tab('Phase')) { console.log('§S13_LIVE ERP_PHASE ' + JSON.stringify(await pane()));
    if (await open() && await tab('Task')) { console.log('§S13_LIVE ERP_TASK ' + JSON.stringify(await pane()));
      if (await open() && await tab('Task Line')) reached = true; } }
  const P1 = await pane(); console.log('§S13_LIVE ERP_LINE reached=' + reached + ' pane=' + JSON.stringify(P1));
  elog.filter(l => /^§(IDEMPIERE-DEEPLINK|DETAILPANE window|AD_DATA readRecords table=C_Project)/.test(l)).forEach(l => console.log('§S13_LIVE ERP ' + l.slice(0, 300)));
  const amt = P1.rows.length ? num((P1.rows[0].match(/plannedamt=([\d,.]+)/) || [])[1]) : null;
  V('F2b LINE-VISIBLE', !P0.tabs.length ? 'INCONCLUSIVE' : (reached && P1.rows.length === 1 && amt === planned ? 'PASS' : 'FAIL'), 'tab=' + (reached ? 'Task Line' : 'not reachable (tabs offered: ' + JSON.stringify(P0.tabs) + ')') + ' rows=' + P1.rows.length + ' plannedamt=' + amt + ' panelPlanned=' + planned);
  await ep.close();
}, { width: 1600, height: 850, noExit: true }).then(r => {
  const c = s => verdict.filter(v => v === s).length;
  console.log('§S13_LIVE SUMMARY ' + c('PASS') + ' PASS / ' + c('FAIL') + ' FAIL / ' + c('INCONCLUSIVE') + ' INCONCLUSIVE verdict=' + (c('FAIL') ? 'FAIL' : c('INCONCLUSIVE') || !verdict.length ? 'INCONCLUSIVE' : 'PASS'));
  process.exit(c('FAIL') || c('INCONCLUSIVE') || !verdict.length ? 1 : 0);
});
