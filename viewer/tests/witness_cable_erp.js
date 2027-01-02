#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-CABLE-ERP (bim-compiler prompts/datacentre_cabling.md §B6.3). READ THE LOG (viewer/tests/logs/witness_cable_erp.log); an exit code is not evidence.
// PROVES: viewer/nf_highlight_cost.js the cost of picked cables, viewer/find_erp_push.js the push of cables, viewer/proj_fold.js the line of a class without a rate, viewer/panels.js the rate pack editor, viewer/nf_panel_search.js the name of the discipline,
//   erp/idempiere.html _zoomScope, viewer/rates.js the cable's row, viewer/boq_charts.html the cable's line, common/stated_length.js in the page
// ISSUE it proves or disproves: "a cable cannot be ordered: it is not in Find, or its order line holds its box's side and not its metres, or a price nobody gave; and a person who has a price cannot give it".
// Method: the real page in headless Chromium, real mouse clicks and keys. The public Duplex is copied to a temp folder and given 5 made-up cables as elements, as §B6.1 writes them (3 with a shape, 2 without).
//   The order is read back from the store the page saved. Sums are worked out here from the made-up rows.
//   C1 Find > Discipline: a row "Cabling" (5) · clicked: the bar says "rate not set", no amount
//   C2 › ERP: one Project Order; the metres on its lines = the sum of the stated lengths; "rate not set" on the line and in the status; price 0, amount 0; its Note holds the five cables
//   C3 › ERP again > Push again: no line, no order more
//   C4 Settings' own rate pack editor (the page's ?edit=rates link): IfcCableSegment is there without a rate; 12.5 typed; the page loaded again prices the cables by it, and the push writes it on the line
//   C6 the same five in a file that states two steps each (§B7.3): a line a cable and step, phases = the steps, in a project of their own
//   C5 the 4D/5D page (boq_charts.html) of the same file, before that: the same metres, "rate not set" in the line
//   C7 the way back (§B7.6): the ERP page of the same browser, signed in; the pushed line of one cable, and the line of a contractor's order on that project, each open the Viewer on that one cable; a cable without a shape is said
// Red controls, run every time, each MUST make its own check fail: box (the longest side is the length again) · price (the tray's price in the cable's row) · silent (the line does not say it) · lost (the line's key without its tag) · noorder (an order line is not asked for its order's project)
// INCONCLUSIVE, never PASS: no Duplex, the page never ready, a red control that could not be put in. Env: BUILDINGS_DIR · LOAD_MS · ONLY (a red control's name, or none)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const P = require('../../witness_kit/paths.js'), { serveBuilding } = require('../../witness_kit/serve.js'), { noDrawing } = require('../../witness_kit/no_drawing.js');
const LOGF = path.join(__dirname, 'logs', 'witness_cable_erp.log'); fs.mkdirSync(path.dirname(LOGF), { recursive: true }); fs.writeFileSync(LOGF, '');
const say = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LOAD_MS = +(process.env.LOAD_MS || 120000), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cable-erp-'));
let pass = 0, fail = 0, unsure = 0;
const end = (v) => { fs.rmSync(TMP, { recursive: true, force: true }); say('§W_CABLE_ERP pass=' + pass + ' fail=' + fail + ' unsure=' + unsure + ' verdict=' + v); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2); };

// ── the made-up cables: [run, stated metres, who says so, the way or null] ──
const CABLES = [['A 1', 16, 'list', [[1, -2, 2.6], [6, -2, 2.6], [6, -9, 2.6]]], ['A 2', 12.345, 'walked', [[2, -3, 0.5], [2, -3, 2.6], [7, -3, 2.6]]], ['A 3', 5.5, 'list', [[3, -12, 5.5], [8, -12, 5.5], [8, -5, 5.5]]], ['B 1', 40, 'list', null], ['B 2', 9.1, 'list', null]];
const SUM = Math.round(CABLES.reduce((s, c) => s + c[1], 0) * 1000) / 1000, GUIDS = CABLES.map((c) => 'cable_' + encodeURIComponent(c[0])), N = CABLES.length, RATE = 12.5, KEY = 'Ifc2x3_Duplex_Federated';
/** One square tube of 6 cm round every leg of the way, about `c`. */
function pipe(pts, c) {
  const v = [], f = [], r = 0.03;
  for (let i = 1; i < pts.length; i++) { const lo = [0, 1, 2].map((k) => Math.min(pts[i - 1][k], pts[i][k]) - r - c[k]), hi = [0, 1, 2].map((k) => Math.max(pts[i - 1][k], pts[i][k]) + r - c[k]), b = v.length / 3;
    for (let n = 0; n < 8; n++) v.push(n & 1 ? hi[0] : lo[0], n & 2 ? hi[1] : lo[1], n & 4 ? hi[2] : lo[2]);
    [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]].forEach(([p, q, s, t]) => f.push(b + p, b + q, b + s, b + p, b + s, b + t)); }
  return [Buffer.from(Float32Array.from(v).buffer), Buffer.from(Uint32Array.from(f).buffer)];
}
function addCables(db) {
  db.run('CREATE TABLE element_pset_common (guid TEXT, pset TEXT, name TEXT, value TEXT, source TEXT, PRIMARY KEY (guid, pset, name))');
  CABLES.forEach(([run, m, by, pts], i) => { const g = GUIDS[i];
    db.run("INSERT INTO elements_meta (guid, ifc_class, element_name, storey, discipline, building) VALUES (?,'IfcCableSegment',?,'Level 1','CABLE',?)", [g, 'Cable ' + run, KEY]);
    db.run("INSERT INTO element_pset_common VALUES (?,'Qto_CableSegmentBaseQuantities','Length',?,?)", [g, String(m), by]);
    if (!pts) return;
    const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k])) - 0.03), hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])) + 0.03), c = lo.map((v, k) => (v + hi[k]) / 2), [v, f] = pipe(pts, c);
    db.run('INSERT INTO element_transforms (guid, center_x, center_y, center_z, rotation_x, rotation_y, rotation_z, bbox_x, bbox_y, bbox_z) VALUES (?,?,?,?,0,0,0,?,?,?)', [g, ...c, ...hi.map((x, k) => x - lo[k])]);
    db.run('INSERT INTO component_geometries (geometry_hash, vertices, faces, building) VALUES (?,?,?,?)', ['h_' + g, v, f, KEY]); db.run('INSERT INTO element_instances VALUES (?,?)', [g, 'h_' + g]); });
}

const STEPS = (c) => [['Pulling', 20, c[1], 'M', '2026-05-01', '2026-05-09'], ['Termination', 30, 2, 'EA', null, null]];
function addSteps(db) { db.run('CREATE TABLE element_steps (guid TEXT, step TEXT, seq INTEGER, qty REAL, unit TEXT, done_qty REAL, start TEXT, finish TEXT, PRIMARY KEY (guid, step))'); CABLES.forEach((c, i) => STEPS(c).forEach((s) => db.run('INSERT INTO element_steps VALUES (?,?,?,?,?,0,?,?)', [GUIDS[i], ...s]))); }

const BREAKS = {   // a file of the page, its text, the replacement, the check that must fail
  box: ['common/stated_length.js', 'root.__statedLengthOff !== true && _state(db).n > 0', 'false', 'metres on its lines'],
  price: ['viewer/rates.js', "IfcCableSegment:{rate:null,unit:'M'", "IfcCableSegment:{rate:78,unit:'M'", 'no price made up'],
  silent: ['viewer/proj_fold.js', "(own ? pName : cls) + ' · ' + cnt + ' ea · per ' + unit + (unpriced ? ' · rate not set' : '')", "(own ? pName : cls) + ' · ' + cnt + ' ea · per ' + unit", 'the line says it'],
  lost: ['erp/idempiere.html', "k = JSON.parse(k.replace(/\\r/g, '\\\\r'))[0]; named++;", "k = JSON.parse(k.replace(/\\r/g, '\\\\r'))[0].split('\\u001f')[0];", 'C7 the project line', 1],
  noorder: ['erp/idempiere.html', 'if (p || !oid) return p;', 'return p;', 'C7 the order line', 1] };

// ── the person's hands and eyes ──
const until = async (fn, ms) => { for (const t = Date.now() + ms; Date.now() < t;) { const v = await fn(); if (v) return v; await sleep(250); } return null; };
const text = (page, id) => page.evaluate((i) => { const e = document.getElementById(i); return e && getComputedStyle(e).display !== 'none' ? e.textContent : ''; }, id);
/** The bar's cost once it stands still (the currency's precision is read after the first paint). */
const barCost = async (h) => { await until(() => h.cons.slice(h.mark).some((t) => /§FIND_COST scope=.* precision=\d/.test(t)), 60000); let was = null; for (let i = 0; i < 40; i++) { const t = await text(h.page, 'find-selected-cost'); if (t && t === was) return t; was = t; await sleep(700); } return was; };
const toDisc = async (page) => { for (let i = 0; i < 6; i++) { if (await page.evaluate(() => document.getElementById('find-axis-toggle').getAttribute('data-axis')) === 'disc') return true; await page.click('#find-axis-toggle'); await sleep(500); } return false; };
const openFind = async (page) => { await page.keyboard.press('f'); await page.waitForSelector('#find-axis-toggle', { state: 'visible', timeout: 60000 }); await sleep(800); };
const ready = (page) => page.waitForFunction(() => { const A = window.APP; return !!(A && A.db && A.guidMap && Object.keys(A.guidMap).length && A.streaming === false && window.ProjFold && window.RATE_TEMPLATE_NAME); }, null, { timeout: LOAD_MS, polling: 500 }).then(() => true, () => false);
/** The orders the page saved for this building: a fresh read of the store's file. */
const orders = (page, own) => page.evaluate(async (key) => { const st = await window.ProjOrderState.openStore(window.APP._SQL, () => window.APP.cachedFetch('../erp/ad_seed.db')), q = (s, p) => { const r = st.db.exec(s, p || []); return r.length ? r[0].values : []; };
  const pr = q('SELECT C_Project_ID, Note, PlannedAmt FROM C_Project WHERE Value=?', [key]); return { src: st.src, projects: pr.length, note: pr.length ? String(pr[0][1] || '') : '', planned: pr.length ? Number(pr[0][2]) : null,
    lines: pr.length ? q('SELECT p.Value, l.description, l.plannedqty, l.plannedprice, l.plannedamt FROM C_ProjectLine l LEFT JOIN M_Product p ON p.M_Product_ID=l.m_product_id WHERE l.c_project_id=? ORDER BY l.line', [pr[0][0]]) : [],
    phases: pr.length ? q('SELECT h.Name, COUNT(l.c_projectline_id), SUM(l.plannedqty), h.StartDate, h.EndDate FROM C_ProjectPhase h JOIN C_ProjectLine l ON l.c_projectphase_id=h.C_ProjectPhase_ID WHERE h.C_Project_ID=? GROUP BY h.C_ProjectPhase_ID ORDER BY h.SeqNo', [pr[0][0]]) : [] }; }, KEY + (own || ''));
const pick = async (h) => { h.mark = h.cons.length; await h.page.locator('[data-find-parent="CABLE"] > span').nth(1).click(); return barCost(h); };
/** Clicks › ERP (and "Push again" when it is asked) and waits for the end of that push. */
const push = async (h) => { const from = h.cons.length; await h.page.click('#find-erp-btn'); let asked = false;
  await until(async () => { if (!asked && await h.page.$('#find-erp-again-push')) { asked = true; await h.page.click('#find-erp-again-push'); } return h.cons.slice(from).some((t) => /§PROJ_PUSH_(LINK|DEFER|ERR|DBERR) /.test(t)); }, 180000);
  await sleep(1000); const line = h.cons.slice(from).filter((t) => /§PROJ_PUSH project=/.test(t)).pop() || ''; return { asked, line, added: +((/ lines=\+(\d+)/.exec(line) || [])[1] || NaN), status: await text(h.page, 'status') }; };

/** The whole walk C1 - C3 in one page. h.ok(label, bool, detail). */
async function walk(h) {
  const p = h.page; await openFind(p); if (!h.ok('the Discipline axis is reached', await toDisc(p))) return;
  const row = await p.evaluate(() => { const r = document.querySelector('[data-find-parent="CABLE"]'); return r ? [r.children[1].textContent, r.children[2].textContent] : null; });
  if (!h.ok('C1 "Cabling" stands among the disciplines with its count', !!row && row[0] === 'Cabling' && row[1] === '(' + N + ')', JSON.stringify(row))) return;
  h.ok('C1 its colour is its own', await p.evaluate(() => { const c = APP.DISC_COLORS, v = Object.keys(c).filter((k) => c[k] === c.CABLE); return v.length === 1 && c.CABLE != null && c.CABLE !== APP.DEFAULT_COLOR; }));
  const cost = await pick(h); h.ok('C1 the bar says the rate is not set, no amount', cost === 'rate not set', JSON.stringify(cost) + ' beside ' + JSON.stringify(await text(p, 'find-selected-text')));
  const a = await push(h), o = await orders(p), mine = o.lines.filter((l) => l[0] === 'IfcCableSegment'), sum = Math.round(mine.reduce((s, l) => s + Number(l[2]), 0) * 1000) / 1000;
  say('  ' + h.name + ' [order] store=' + o.src + ' ' + a.line.trim().slice(0, 200)); mine.forEach((l) => say('  ' + h.name + ' [line] ' + JSON.stringify(l)));
  h.ok('C2 one Project Order, its lines are the cables', o.projects === 1 && mine.length > 0 && mine.length === o.lines.length && a.added === mine.length, 'orders=' + o.projects + ' lines=' + o.lines.length + ' added=' + a.added);
  h.ok('C2 metres on its lines = the sum of the stated lengths', sum === SUM, sum + ' of ' + SUM);
  h.ok('C2 the line says it: rate not set', mine.length > 0 && mine.every((l) => / · per M · rate not set$/.test(l[1])), mine.map((l) => l[1]).join(' | '));
  h.ok('C2 no price made up', mine.length > 0 && mine.every((l) => Number(l[3]) === 0 && Number(l[4]) === 0) && o.planned === 0, 'price=' + mine.map((l) => l[3]).join() + ' planned=' + o.planned);
  h.ok('C2 the status says it', a.status.includes('rate not set for ' + N + ' elements'), a.status);
  h.ok('C2 the order names the five cables', JSON.stringify(o.note.split(',').sort()) === JSON.stringify(GUIDS.slice().sort()), o.note);
  if (h.red) return;
  const b = await push(h), o2 = await orders(p); h.ok('C3 pushed again: asked first, nothing added', b.asked && b.added === 0 && o2.projects === 1 && JSON.stringify(o2.lines) === JSON.stringify(o.lines), 'asked=' + b.asked + ' added=' + b.added + ' orders=' + o2.projects + ' lines=' + o2.lines.length);
}
/** C6: the same cables in a file that states their steps: ordered step by step, in a project of their own; and the editor lists the steps. */
async function stepped(h) {
  const p = h.page; await openFind(p); if (!h.ok('C6 the Discipline axis is reached', await toDisc(p))) return;
  const cost = await pick(h), a = await push(h), o = await orders(p, ' · Cabling'), house = await orders(p), got = o.lines.map((l) => [l[0], l[1], Number(l[2])]).sort(), want = [].concat(...CABLES.map((c) => STEPS(c).map((s) => ['CABLE:' + s[0], 'Cable ' + c[0], s[2]]))).sort();
  say('  ' + h.name + ' [phases] ' + JSON.stringify(o.phases));
  h.ok('C6 the bar says the rate is not set', cost === 'rate not set', cost); h.ok('C6 a line for every cable and step, its own quantity', JSON.stringify(got) === JSON.stringify(want), got.length + ' of ' + want.length);
  h.ok('C6 the phases are the steps, in the list\'s order, dated where stated', JSON.stringify(o.phases.map((x) => [x[0], x[1], x[3] && x[3].slice(0, 10), x[4] && x[4].slice(0, 10)])) === JSON.stringify([['Pulling', N, '2026-05-01', '2026-05-09'], ['Termination', N, null, null]]));
  h.ok('C6 in a project of its own, the building has none', o.projects === 1 && house.projects === 0, a.status);
  await p.goto(h.srv.page('viewer/viewer.html', 'edit=rates'), { waitUntil: 'domcontentloaded', timeout: 60000 });
  const cell = p.locator('[data-row-id="materials/CABLE:Pulling"] input'), there = await cell.waitFor({ state: 'visible', timeout: LOAD_MS }).then(() => true, () => false); h.ok('C6 the rate pack editor lists the step, without a rate', there && JSON.parse(await cell.inputValue()).rate === null, there ? await cell.inputValue() : 'not there');
}
/** C7: the way back, by the pages themselves: what the ERP's Zoom Across opens is opened, and what the Viewer then lights is read. */
async function back(h) {
  const p = h.page, guid = (run) => 'cable_' + encodeURIComponent(run), lit = async (url) => { const from = h.cons.length; await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await until(() => h.cons.slice(from).some((t) => /§ZOOM-SCOPE (route|err)|§ZOOM-LINES .* matched=0/.test(t)), LOAD_MS); await sleep(500); return p.evaluate(() => ({ guids: window.APP.focusedGuids || [], bar: (document.getElementById('find-selected-text') || {}).textContent || '' })); };
  const signIn = async () => { await p.goto(h.srv.base + '/erp/idempiere.html?client=garden&window=130', { waitUntil: 'domcontentloaded', timeout: 60000 }); await p.click('#idmp-login-users .idmp-login-user:not(.disabled)', { timeout: LOAD_MS }); await p.click('#idmp-login-ok', { timeout: 60000 });
    await p.waitForFunction(() => window.__idmpDb && window.ZoomAcross && window.ZoomAcross.destinations().some((d) => d.id === 'viewer') && document.querySelector('[data-ad-table]'), null, { timeout: LOAD_MS, polling: 500 }); await sleep(1000); };
  const zoom = (table, sql, par) => p.evaluate(async ([t, s, a]) => { const r = window.__idmpDb.exec(s, a); if (!r.length) return { none: true }; const rec = {}; r[0].columns.forEach((c, i) => { rec[c] = r[0].values[0][i]; });
    const d = window.ZoomAcross.destinations().find((x) => x.id === 'viewer'), ctx = { tab: { tableName: t }, rec, db: window.__idmpDb }, was = window.open, out = { available: !!d.available(ctx), rows: r[0].values.length }; if (!out.available) return out;
    out.url = await new Promise((ok) => { window.open = (u) => { ok(new URL(u, location.href).href); return null; }; d.launch(ctx); setTimeout(() => ok(null), 8000); }); window.open = was; return out; }, [table, sql, par]);
  const LINE = "SELECT l.* FROM c_projectline l JOIN c_project j ON j.c_project_id=l.c_project_id JOIN m_product m ON m.m_product_id=l.m_product_id WHERE j.value LIKE '% · Cabling' AND l.description=? AND m.value='CABLE:Pulling'";
  await signIn(); const other = await zoom('c_orderline', 'SELECT l.* FROM c_orderline l JOIN c_order o ON o.c_order_id=l.c_order_id WHERE o.c_project_id IS NULL LIMIT 1', []);
  h.ok('C7 an order of no BIM project has no way to a model', other.available === false, JSON.stringify(other));
  // a contractor's order on the project, as Generate PO leaves it: the order names the project, its line only the product and the tag
  await p.evaluate((s) => { const q = (x, a) => { const r = window.__idmpDb.exec(x, a || []); return r.length ? r[0] : null; }, l = q(s, ['Cable A 2']), at = (c) => l.values[0][l.columns.findIndex((x) => x.toLowerCase() === c)];
    window.__idmpDb.run('INSERT INTO c_order (c_order_id, c_project_id, issotrx, docstatus) VALUES (777001, ?, \'N\', \'CO\')', [at('c_project_id')]); window.__idmpDb.run('INSERT INTO c_orderline (c_orderline_id, c_order_id, m_product_id, description) VALUES (777001, 777001, ?, \'Cable A 2\')', [at('m_product_id')]); }, LINE);
  const order = await zoom('c_orderline', 'SELECT * FROM c_orderline WHERE c_orderline_id=777001', []), line = await zoom('c_projectline', LINE, ['Cable A 1']), flat = await zoom('c_projectline', LINE, ['Cable B 1']);
  const a = line.url && await lit(line.url); h.ok('C7 the project line of one cable and step: that one cable is lit, by its name', !!a && JSON.stringify(a.guids) === JSON.stringify([guid('A 1')]) && a.bar === 'Cable A 1', JSON.stringify(a || line)); if (h.red && h.failed.length) return;
  const b = order.url && await lit(order.url); h.ok('C7 the order line of the contractor: that one cable is lit', !!b && JSON.stringify(b.guids) === JSON.stringify([guid('A 2')]), JSON.stringify(b || order)); if (h.red) return;
  const c = flat.url && await lit(flat.url); h.ok('C7 a cable without a shape: named, and said', !!c && JSON.stringify(c.guids) === JSON.stringify([guid('B 1')]) && c.bar === 'Cable B 1 · no shape in this model', JSON.stringify(c || flat));
}
/** C5: the 4D/5D page of the same file, before a rate is given. */
async function bill(h) {
  const p = h.page; await p.goto(h.srv.page('viewer/boq_charts.html'), { waitUntil: 'domcontentloaded', timeout: 60000 });
  const cells = await until(() => p.evaluate(() => { const r = Array.from(document.querySelectorAll('tr')).find((x) => Array.from(x.cells).some((c) => c.textContent === 'IfcCableSegment')); return r ? Array.from(r.cells).map((c) => c.textContent) : null; }), LOAD_MS);
  h.ok('C5 the 4D/5D page bills the cables by the metre and says the rate is not set', !!cells && cells.includes('M') && cells.some((c) => /rate not set$/.test(c)) && cells.some((c) => Math.abs(parseFloat(c.replace(/,/g, '')) - SUM) < 0.01), JSON.stringify(cells));
}
/** C4: the rate a person types in the editor is used after the next load. */
async function rate(h) {
  const p = h.page; await p.goto(h.srv.page('viewer/viewer.html', 'edit=rates'), { waitUntil: 'domcontentloaded', timeout: 60000 });
  const cell = p.locator('[data-row-id="materials/IfcCableSegment"] input'), there = await cell.waitFor({ state: 'visible', timeout: LOAD_MS }).then(() => true, () => false);
  if (!h.ok('C4 the rate pack editor lists the cable', there)) return; if (!await ready(p)) { h.cannot = 'the page was not ready for the editor'; return; } const was = await cell.inputValue(); h.ok('C4 without a rate', JSON.parse(was).rate === null && JSON.parse(was).unit === 'M', was);
  await cell.click(); await p.keyboard.press('Control+A'); await p.keyboard.type(was.replace('null', String(RATE))); await p.keyboard.press('Tab'); await sleep(500);
  const saved = h.cons.filter((t) => t.includes('§PROPSHEET_SAVE') && t.includes('IfcCableSegment')).pop() || ''; h.ok('C4 typed and kept', saved.includes('"rate":' + RATE), saved.slice(0, 160));
  await p.goto(h.srv.page('viewer/viewer.html'), { waitUntil: 'domcontentloaded', timeout: 60000 }); if (!await ready(p)) { h.cannot = 'the page was not ready again'; return; }
  await sleep(1500); await openFind(p); await toDisc(p); const cost = await pick(h), want = (Math.round(RATE * SUM * 100) / 100).toLocaleString('en', { minimumFractionDigits: 2 }); h.ok('C4 the bar prices the cables by it', cost.endsWith(' ' + want), cost + ', ' + RATE + ' x ' + SUM + ' = ' + want);
  const a = await push(h), o = await orders(p), l = o.lines[0] || []; say('  ' + h.name + ' [line] ' + JSON.stringify(l));
  h.ok('C4 the order now carries it, and no longer says it is not set', a.asked && o.projects === 1 && o.lines.length === 1 && Number(l[2]) === SUM && Number(l[3]) === RATE && Math.abs(Number(l[4]) - RATE * SUM) < 1e-6 && !/rate not set/.test(l[1]), 'planned=' + o.planned);
}

async function session(browser, name, file, red, fns) {
  const srv = await serveBuilding(file, { log: () => {} }), ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 0.34, serviceWorkers: red ? 'block' : 'allow' }), page = await ctx.newPage();
  const h = { name, page, srv, red: !!red, cons: [], mark: 0, failed: [], judged: 0, ok(label, v, detail) { h.judged++; if (!v) h.failed.push(label); if (!red) { if (v) pass++; else fail++; say('  ' + (v ? 'PASS' : 'FAIL') + ' ' + label + (detail ? ' — ' + detail : '')); } return v; } };
  page.on('console', (m) => h.cons.push(m.text())); page.on('pageerror', (e) => { h.cons.push('[pageerror] ' + e.message); if (!red) { fail++; say('  FAIL [pageerror] ' + e.message); } });
  try {
    if (red) { const B = BREAKS[red], s = fs.readFileSync(P.ootb(B[0]), 'utf8'); if (s.split(B[1]).length !== 2) { h.cannot = 'the broken text is not in ' + B[0] + ' once'; return h; }
      await page.route((u) => u.pathname.endsWith('/' + B[0]), (r) => { h.put = true; r.fulfill({ contentType: B[0].endsWith('.html') ? 'text/html' : 'text/javascript', body: s.replace(B[1], () => B[2]) }); }); }
    await noDrawing(page);
    await page.goto(srv.page('viewer/viewer.html'), { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (!await ready(page)) { h.cannot = 'the page was not ready in ' + LOAD_MS + ' ms'; return h; }
    await sleep(1500); for (const f of fns) if (!h.cannot) await f(h);
    if (red && !h.put) h.cannot = 'the broken file was never asked for';
  } catch (e) { h.cannot = String(e && e.message).split('\n')[0]; } finally { fs.writeFileSync(path.join(path.dirname(LOGF), 'witness_cable_erp.' + name.replace(/\W+/g, '_') + '.console.log'), h.cons.join('\n')); await ctx.close(); await srv.close(); }
  return h;
}

(async () => {
  const src = P.input('buildings', 'Duplex_extracted.db'); let SQL, chromium; try { SQL = await require(P.nodeModule('sql.js'))(); chromium = require(P.nodeModule('playwright')).chromium; } catch (e) { say(e.message); end('INCONCLUSIVE'); }
  if (!fs.existsSync(src)) { say('  INCONCLUSIVE no ' + src); end('INCONCLUSIVE'); }
  const db = new SQL.Database(Uint8Array.from(fs.readFileSync(src))), file = path.join(TMP, 'Duplex_extracted.db'); addCables(db); fs.writeFileSync(file, Buffer.from(db.export())); const file2 = path.join(TMP, 's', 'Duplex_extracted.db'); fs.mkdirSync(path.dirname(file2)); addSteps(db); fs.writeFileSync(file2, Buffer.from(db.export())); db.close();
  const env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS; const browser = await chromium.launch({ headless: true, env, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const only = process.env.ONLY, h = await session(browser, 'real', file, null, [walk, bill, rate]); if (h.cannot || !h.judged) { unsure++; say('  INCONCLUSIVE ' + (h.cannot || 'nothing judged')); }
  if (!only || only.includes('steps')) { const h2 = await session(browser, 'steps', file2, null, [stepped, back]); if (h2.cannot || !h2.judged) { unsure++; say('  INCONCLUSIVE ' + (h2.cannot || 'nothing judged')); } }
  for (const r of Object.keys(BREAKS).filter((x) => !only || only.split(',').includes(x))) {
    const b = await session(browser, 'RED ' + r, BREAKS[r][4] ? file2 : file, r, BREAKS[r][4] ? [stepped, back] : [walk]), hit = b.failed.some((l) => l.includes(BREAKS[r][3]));
    if (b.cannot) { unsure++; say('  INCONCLUSIVE RED ' + r + ' — ' + b.cannot); } else { if (hit) pass++; else fail++; say('  ' + (hit ? 'PASS' : 'FAIL') + ' RED ' + r + ' is caught by "' + BREAKS[r][3] + '" — failed: ' + (b.failed.join('; ') || 'nothing')); }
  }
  await browser.close(); end(fail ? 'FAIL' : unsure || !pass ? 'INCONCLUSIVE' : 'PASS');
})().catch((e) => { say('  ERROR ' + String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); end('INCONCLUSIVE'); });
