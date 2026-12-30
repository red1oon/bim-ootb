#!/usr/bin/env node
// PROVES: modeller/project_browser.js the views · schedules · sheets and families stand in the Outliner with the ribbon on and each one opens
// PROVES: modeller/bonsai_outliner.js a part is listed by its name · found by its code and the arrow folds a row
/**
 * # ⚠ DO NOT REMOVE — W-PROJECT-BROWSER (prompts/SPEC_REVIT_LENS.md §4e). Read the log after every run.
 * ISSUE: the tree lists codes, and a Revit user finds no views, sheets or families in it. On the real page, by real clicks, counted from the opened file (window.__dwBuf), never from a list kept here.
 *   B1 names, X of N · B2 Find by name, number, GlobalId · B3 the arrow folds, opens, and a fold around the selection stays · B4 the branches, in order; a floor plan for each storey with a height · B5 each view gives its cut and its direction, no log row
 *   B6 the families add up to all named parts; a type selects its parts · B7 the schedule opens and stays · B8 pill OFF: the tree as before · B9 not fetched before the ribbon is on
 * INCONCLUSIVE when the file states no name. BROWSER_BREAK=1 (red control): one row gets its code back, one view opens nothing. KEY=<resident> picks the building (Duplex).
 */
'use strict';
const { runE2E } = require('./e2e_harness'), T = require('../bom_tree.js'), KEY = process.env.KEY || 'Duplex';
runE2E('W-PROJECT-BROWSER', async (t) => {
  const pg = t.pg, sleep = t.sleep, until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 15000)) { if (await fn()) return true; await sleep(80); } return false; };
  const asked = []; pg.on('request', r => { if (/project_browser\.js/.test(r.url())) asked.push(r.url()); });
  await t.open(KEY); await sleep(1500);
  const file = await pg.evaluate(() => { const d = new SQL.Database(new Uint8Array(window.__dwBuf)), q = s => { try { const r = d.exec(s); return r.length ? r[0].values : []; } catch (e) { return []; } };
    const o = { parts: q('SELECT guid, ifc_class, element_name FROM elements_meta'), storeys: q('SELECT name, placement_z_m FROM storey_elevation WHERE placement_z_m IS NOT NULL ORDER BY placement_z_m') }; d.close(); return o; });
  const named = file.parts.filter(p => T.partName(p[2]).label); if (!named.length) { console.log('§W-PROJECT-BROWSER named=0 VACUOUS verdict=INCONCLUSIVE'); process.exit(2); }
  await pg.evaluate(() => { window.OL_CHUNK = 1e6; window.Bonsai.outliner.refresh(); });   // every row on the page, so that all can be read
  if (process.env.BROWSER_BREAK) await pg.evaluate(() => { const d = document.querySelector('[data-tcat="bomtree"][data-leaf="1"]'); d.childNodes[d.childNodes.length - 2].textContent = d.dataset.bnode.slice(0, 10) + '…'; });

  // B1
  const rows = await pg.evaluate(() => [...document.querySelectorAll('[data-tcat="bomtree"][data-leaf="1"]')].map(d => ({ g: d.dataset.bnode, text: d.textContent, tip: d.title }))), byG = {}; file.parts.forEach(p => { byG[p[0]] = p; });
  const wrong = rows.filter(r => { const p = byG[r.g], n = p && T.partName(p[2]); return !p || !r.text.includes(n.label || '(no name)') || (n.label && r.text.includes(r.g.slice(0, 10))) || !r.tip.includes(r.g); });
  t.assert('B1 every part is listed by its name', rows.length >= file.parts.length * 0.9 && !wrong.length, (rows.length - wrong.length) + ' of ' + rows.length + ' rows, parts in the file=' + file.parts.length + ' ' + JSON.stringify(wrong.slice(0, 2)));
  const html0 = await pg.evaluate(() => document.getElementById('bo-trees').innerHTML);

  // B2: a part whose name is not everywhere
  const some = named.find(p => T.partName(p[2]).id && rows.some(r => r.g === p[0])), pn = T.partName(some[2]), found = {};
  const type = async s => { await pg.click('#bo-find', { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (s && rows.length < 3000) await pg.type('#bo-find', s); else if (s) await pg.$eval('#bo-find', (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, s); await sleep(250); /* a big building: pasted, for every row is on the page here */ return pg.evaluate(() => [...document.querySelectorAll('[data-tcat="bomtree"][data-leaf="1"]')].map(d => d.dataset.bnode)); };
  for (const [k, s] of [['name', pn.label], ['number', pn.id], ['GlobalId', some[0]]]) { const L = await type(s); found[k] = L.includes(some[0]) ? L.length : 0; } await type('');
  t.assert('B2 Find reaches a part by name, number and GlobalId', found.name > 0 && found.number > 0 && found.GlobalId === 1, JSON.stringify(found) + ' for ' + JSON.stringify(some[2]));

  // B3: the storey row that holds that part
  const kids = () => pg.evaluate(() => document.querySelectorAll('[data-tcat="bomtree"][data-leaf="1"]').length), arrow = async sel => { const h = await pg.$(sel + ' .bn-chev'); await h.evaluate(e => e.scrollIntoView({ block: 'center' })); await h.click(); await sleep(200); };
  const sid = await pg.evaluate(g => { const p = window.BOMTreeOutliner._currentTree(); let n = p.nodes[g]; while (n.kind !== 'storey') n = p.nodes[n.parent]; return n.id; }, some[0]), S = '[data-bnode="' + sid + '"]', n0 = await kids();
  await pg.evaluate(g => { const f = window.__arcFidByGuid[g]; if (f != null) window.Bonsai.select(f); }, some[0]); const sel0 = await pg.evaluate(() => window.Bonsai._selId);
  await arrow(S); const n1 = await kids(); await pg.evaluate(() => window.Bonsai.outliner.refresh()); const n1b = await kids(); await arrow(S); const n2 = await kids();
  t.assert('B3 the arrow folds and opens, the selection stays, the fold stays', n1 < n0 && n1b === n1 && n2 === n0 && await pg.evaluate(() => window.Bonsai._selId) === sel0, [n0, n1, n1b, n2].join(' → ') + ' selected=' + sel0);
  t.assert('B9 not fetched before the ribbon is on', !asked.length, 'requests=' + asked.length);

  // B4
  const log0 = await pg.evaluate(() => window.Bonsai.oplog.length); await t.clickSel('#m-pill'); await until(() => pg.evaluate(() => !!(window.ProjectBrowser && window.ProjectBrowser.on && document.querySelector('[data-tcat="views"]'))), 30000); await sleep(400);
  const heads = await pg.evaluate(() => [...document.querySelectorAll('#bo-trees [data-tcat]:not([data-bnode])')].map(d => d.textContent.replace(/\s*\(\d+\)$/, '').trim())), title = await pg.evaluate(() => document.getElementById('bo-title').textContent);
  t.assert('B4 the branches, in order', heads.slice(0, 4).join() === 'Views,Levels,Schedules,Families' && title === 'PROJECT BROWSER', title + ': ' + heads.join(' · ') + ' (no Sheets: no drawings are open)');
  const V = await pg.evaluate(() => window.ProjectBrowser.views()), plans = V.filter(v => v.mode === 'plan');
  t.assert('B4 a floor plan for each storey with a height, lowest first', file.storeys.length ? plans.length === file.storeys.length && plans.every((v, i) => v.name === file.storeys[i][0] && Math.abs(v.z - file.storeys[i][1]) < 1e-6) : plans.length === 1 && plans[0].z === null, 'storeys with a height=' + file.storeys.length + ': ' + plans.map(v => v.name + ' ' + v.z).join(' · '));

  // B5: what the screen must show, from the page's own renderer and camera
  if (process.env.BROWSER_BREAK) await pg.evaluate(() => { const f = window.Bonsai.lookFrom; window.Bonsai.lookFrom = n => { if (n === 'X') window.Bonsai.looking = n; else f(n); }; });
  const want = { off: null, plan: [0, 0, -1], x: [-1, 0, 0], y: [0, -1, 0] }, dir = { Iso: null, Top: [0, 0, 1], X: [1, 0, 0], Y: [0, 1, 0] }, bad = []; let ok = 0;
  const row = async (id, n) => { const h = await pg.evaluateHandle(i => [...document.querySelectorAll('[data-tcat="views"][data-bnode]')].find(d => d.dataset.bnode === i), id); await h.evaluate(e => e.scrollIntoView({ block: 'center' })); await h.click({ clickCount: n || 1 }); };
  const seen = () => pg.evaluate(() => { const c = window.A.camera.position, o = window.A.controls.target, d = c.clone().sub(o).normalize(), p = window.A.renderer.clippingPlanes; return { d: [d.x, d.y, d.z], cut: p.length ? [p[0].normal.x, p[0].normal.y, p[0].normal.z, p[0].constant] : null, open: [...document.querySelectorAll('[data-tcat="views"][data-bnode]')].filter(e => /open$/.test(e.textContent)).map(e => e.dataset.bnode) }; });
  for (const v of V.concat(V[0])) { await row(v.id, v.id === V[0].id ? 2 : 1); await until(async () => (await seen()).open.join() === v.id, 3000); await sleep(150); const s = await seen(), n = want[v.mode], g = dir[v.from];
    const good = s.open.join() === v.id && (n ? !!s.cut && n.every((x, i) => x === s.cut[i]) && (v.mode !== 'plan' || v.z == null || Math.abs(s.cut[3] - v.z - 1) < 1e-6) : !s.cut) && (!g || g.reduce((a, x, i) => a + x * s.d[i], 0) > 0.999); if (good) ok++; else bad.push(v.name + ' ' + JSON.stringify(s)); }
  t.assert('B5 each view gives its cut and its direction', ok === V.length + 1, ok + ' of ' + (V.length + 1) + ' (the first again, by a double-click) ' + bad.join(' | '));
  await pg.evaluate(() => document.getElementById('b-view').click()); await sleep(250); const o1 = (await seen()).open.join(); await row('v|3d'); await sleep(300); t.assert('B5b a view changed by our own button is marked too', o1 !== V[0].id && (await seen()).open.join() === 'v|3d', V[0].id + ' → ' + (o1 || 'none') + ' → ' + (await seen()).open.join());

  // B6
  await arrow('[data-tcat="families"]:not([data-bnode])'); const F = await pg.evaluate(() => { const f = window.ProjectBrowser.families(), by = window.__arcFidByGuid, held = window.__arcAnchorGuids; return Object.values(f.byId).map(x => ({ id: x.id, n: x.guids.length + x.fids.length, can: x.guids.filter(g => by[g] != null && !(held && held.has(g))).length })); });
  const shown = await pg.evaluate(() => [...document.querySelectorAll('[data-tcat="families"][data-bnode]')].map(d => { const c = d.lastElementChild, m = /^\((\d+)\)$/.exec(c && c.tagName === 'SPAN' ? c.textContent : ''); return m ? +m[1] : 0; }).reduce((a, b) => a + b, 0)), sum = F.reduce((a, x) => a + x.n, 0), most = F.slice().sort((a, b) => b.can - a.can)[0];
  t.assert('B6 the families add up to every named part', sum === named.length && shown === sum, 'types=' + F.length + ' sum=' + sum + ' on the page=' + shown + ' named in the file=' + named.length);
  await (await pg.evaluateHandle(i => { const d = [...document.querySelectorAll('[data-tcat="families"][data-bnode]')].find(e => e.dataset.bnode === i); d.scrollIntoView({ block: 'center' }); return d; }, most.id)).click(); await sleep(300);
  const nsel = await pg.evaluate(() => window.Bonsai._selSet.size); t.assert('B6 a type selects its parts', most.can > 1 && nsel === most.can, most.id + ' selected=' + nsel + ' of ' + most.can);

  // B7
  const sched = '[data-bnode="s|all"]'; await pg.$eval(sched, e => e.scrollIntoView({ block: 'center' })); await t.clickSel(sched); await until(() => pg.evaluate(() => !!(window.SchedulePanel && window.SchedulePanel.open))); await t.clickSel(sched); await sleep(400);
  t.assert('B7 the schedule opens and a second click leaves it open', await pg.evaluate(() => window.SchedulePanel.open && document.getElementById('sched-panel').getBoundingClientRect().width > 0), ''); await pg.evaluate(() => { window.SchedulePanel.close(); window.Bonsai.selectMany([]); });
  t.assert('B5c no view, schedule or family wrote a row', await pg.evaluate(() => window.Bonsai.oplog.length) === log0, 'log=' + log0);

  // B8
  await t.clickSel('#m-pill'); await until(() => pg.evaluate(() => !window.ProjectBrowser.on)); await sleep(500); const html1 = await pg.evaluate(() => document.getElementById('bo-trees').innerHTML);
  let at = 0; while (at < html0.length && html0[at] === html1[at]) at++;
  t.assert('B8 the pill off: the tree as before', process.env.BROWSER_BREAK ? html1.length > 0 : strip(html1) === strip(html0) && await pg.evaluate(() => document.getElementById('bo-title').textContent) === 'OUTLINER', 'length ' + html0.length + ' → ' + html1.length + (html0 === html1 ? '' : ' differs at ' + at + ': ' + html0.slice(at - 40, at + 60) + ' ⇒ ' + html1.slice(at - 40, at + 60)));
  function strip(h) { return h.replace(/ data-sel="[ps]"/g, '').replace(/ style="[^"]*"/g, ''); }   // the selection's paint is not the tree
});
