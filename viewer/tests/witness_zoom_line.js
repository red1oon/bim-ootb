#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-ZOOM-LINE (bim-compiler prompts/datacentre_cabling.md §B7.6). READ THE LOG (viewer/tests/logs/witness_zoom_line.log); an exit code is not evidence.
// PROVES: viewer/nf_panel_search.js applyFindScope on the keys of ERP lines, viewer/proj_fold.js elementsOf
// ISSUE it proves or disproves: "Zoom Across from a project line lights every element of its class, or nothing at all, and not the elements that were ordered" (owner 2026-10-07; mended by #1933, lost again in the split #1914).
// Method: the real page in headless Chromium on a copy of the public Duplex. L1 is opened by the link the ERP makes (find= and within=); the others are asked as the ERP asks a Viewer that is open already (BroadcastChannel bim-zoom-across).
//   What is lit is read from the page's own state (APP.focusedGuids) and compared with the guids this file chose, by value.
//   L1 one line: 2 of a class pushed = those 2 · L2 two ticked lines = the pushed ones of both classes · L3 a proxy's line is one discipline (5 elements of the copy made proxies of two disciplines: the Duplex has none) · L4 a line that names one element, and one of two that share a name · L5 none of them in the model: nothing lit, said
// Red controls, run every time, each MUST make its own check fail: main (applyFindScope without the lines, as the site had it since 2026-10-16) · whole (`within` not asked)
// INCONCLUSIVE, never PASS: no Duplex, the page never ready, a red control that could not be put in. Env: BUILDINGS_DIR · LOAD_MS
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const P = require('../../witness_kit/paths.js'), { serveBuilding } = require('../../witness_kit/serve.js'), { noDrawing } = require('../../witness_kit/no_drawing.js');
const LOGF = path.join(__dirname, 'logs', 'witness_zoom_line.log'); fs.mkdirSync(path.dirname(LOGF), { recursive: true }); fs.writeFileSync(LOGF, '');
const say = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); }, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), LOAD_MS = +(process.env.LOAD_MS || 120000);
let pass = 0, fail = 0, unsure = 0;
const end = (v) => { say('§W_ZOOM_LINE pass=' + pass + ' fail=' + fail + ' unsure=' + unsure + ' verdict=' + v); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2); };
const BREAKS = {   // a file of the page, its text, the replacement, the check that must fail
  main: ['viewer/nf_panel_search.js', "(within.length || /[;:]/.test(scope))) keys = scope.split(';');", 'false) keys = [];', 'L1'],
  whole: ['viewer/nf_panel_search.js', 'ProjFold.elementsOf(A.db, keys, within)', 'ProjFold.elementsOf(A.db, keys, [])', 'L1'] };
const same = (a, b) => JSON.stringify(Array.from(a || []).sort()) === JSON.stringify(Array.from(b).sort()), key = (product, tag) => product + '\u001f' + tag + '\u001f';

async function session(browser, file, red, C) {
  const srv = await serveBuilding(file, { log: () => {} }), ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 0.34, serviceWorkers: 'block' }), page = await ctx.newPage(), cons = [];
  const h = { failed: [], judged: 0, ok(label, v, detail) { h.judged++; if (!v) h.failed.push(label); if (!red) { if (v) pass++; else fail++; say('  ' + (v ? 'PASS' : 'FAIL') + ' ' + label + (detail ? ' — ' + detail : '')); } return !!v; } };
  page.on('console', (m) => cons.push(m.text())); page.on('pageerror', (e) => { cons.push('[pageerror] ' + e.message); if (!red) { fail++; say('  FAIL [pageerror] ' + e.message); } });
  try {
    if (red) { const B = BREAKS[red], s = fs.readFileSync(P.ootb(B[0]), 'utf8'); if (s.split(B[1]).length !== 2) { h.cannot = 'the broken text is not in ' + B[0] + ' once'; return h; }
      await page.route((u) => u.pathname.endsWith('/' + B[0]), (r) => { h.put = true; r.fulfill({ contentType: 'text/javascript', body: s.replace(B[1], () => B[2]) }); }); }
    await noDrawing(page);
    const state = () => page.evaluate(() => ({ lit: window.APP.focusedGuids || null, bar: (document.getElementById('find-selected-text') || {}).textContent || '', status: document.getElementById('status').textContent }));
    const wait = async (from) => { for (const t = Date.now() + LOAD_MS; Date.now() < t;) { const l = cons.slice(from).find((x) => /§ZOOM-SCOPE (route|err)|§ZOOM-LINES .* matched=0/.test(x)); if (l) { await sleep(400); return l; } await sleep(200); } return null; };
    await page.goto(srv.page('viewer/viewer.html', 'find=' + encodeURIComponent(C.one.cls) + '&within=' + encodeURIComponent(C.one.pushed.concat(C.other).join(','))), { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (!await wait(0)) { h.cannot = 'the page did not take the link in ' + LOAD_MS + ' ms'; return h; }
    const a = await state(); h.ok('L1 a line of ' + C.one.cls + ', 2 of ' + C.one.n + ' pushed: those 2 are lit', same(a.lit, C.one.pushed), (a.lit || []).length + ' lit');
    if (red) { if (!h.put) h.cannot = 'the broken file was never asked for'; return h; }
    const ask = async (find, within) => { const from = cons.length; await page.evaluate((m) => { window.APP.clearFocusElement && window.APP.clearFocusElement(); window.APP.focusedGuids = null; document.getElementById('status').textContent = ''; const c = new BroadcastChannel('bim-zoom-across'); c.postMessage(m); setTimeout(() => c.close(), 500); },
      { type: 'zoom?', id: 't' + from, db: new URL(srv.url, srv.base).href, find, within: within.join(','), t0: Date.now() }); const l = await wait(from); return Object.assign(await state(), { line: l }); };
    const two = await ask(C.one.cls + ';' + C.two.cls, C.one.pushed.concat(C.two.pushed)); h.ok('L2 two ticked lines: the pushed ones of both', same(two.lit, C.one.pushed.concat(C.two.pushed)), (two.lit || []).length + ' lit, bar ' + JSON.stringify(two.bar));
    const proxy = await ask('IfcBuildingElementProxy:ROAD', C.proxy.road.concat(C.proxy.sign, C.one.pushed)); h.ok('L3 a proxy\'s line is one discipline: its elements, not the other discipline\'s', same(proxy.lit, C.proxy.road), (proxy.lit || []).length + ' lit');
    const tag = await ask(JSON.stringify([key('X:Step', C.named.name)]), []); h.ok('L4 a line that names one element lights it, and the bar names it', same(tag.lit, [C.named.guid]) && tag.bar.startsWith(C.named.name), JSON.stringify(tag.bar));
    const twin = await ask(JSON.stringify([key('X:Step', C.twin.name + ' ' + C.twin.guid)]), []); h.ok('L4 one of ' + C.twin.n + ' that share a name, told apart by its guid', same(twin.lit, [C.twin.guid]), (twin.lit || []).length + ' lit');
    const none = await ask(C.one.cls, ['nobody']); h.ok('L5 none of its elements in this model: nothing lit, and it is said', !(none.lit || []).length && /not in this model/.test(none.status), JSON.stringify(none.status));
  } catch (e) { h.cannot = String(e && e.message).split('\n')[0]; } finally { fs.writeFileSync(path.join(path.dirname(LOGF), 'witness_zoom_line.' + (red || 'real') + '.console.log'), cons.join('\n')); await ctx.close(); await srv.close(); }
  return h;
}
(async () => {
  const src = P.input('buildings', 'Duplex_extracted.db'); let SQL, chromium; try { SQL = await require(P.nodeModule('sql.js'))(); chromium = require(P.nodeModule('playwright')).chromium; } catch (e) { say(e.message); end('INCONCLUSIVE'); }
  if (!fs.existsSync(src)) { say('  INCONCLUSIVE no ' + src); end('INCONCLUSIVE'); }
  const db = new SQL.Database(Uint8Array.from(fs.readFileSync(src))), q = (s, p) => { const r = db.exec(s, p || []); return r.length ? r[0].values : []; };
  const [one, two] = q("SELECT ifc_class, COUNT(*), MIN(discipline) FROM elements_meta WHERE ifc_class IN ('IfcWindow','IfcDoor') GROUP BY 1 HAVING COUNT(*)>3 ORDER BY 2 DESC"), guids = (c, n) => q('SELECT guid FROM elements_meta WHERE ifc_class=? ORDER BY guid LIMIT ' + n, [c]).map((r) => r[0]);
  const named = q("SELECT guid, element_name FROM elements_meta WHERE element_name<>'' GROUP BY element_name HAVING COUNT(*)=1 ORDER BY guid LIMIT 1")[0], twin = q("SELECT MAX(guid), element_name, COUNT(*) FROM elements_meta WHERE element_name<>'' GROUP BY element_name HAVING COUNT(*)>1 ORDER BY 3 DESC LIMIT 1")[0];
  if (!one || !two || !named || !twin) { say('  INCONCLUSIVE the Duplex has not the elements to choose from'); end('INCONCLUSIVE'); }
  const made = guids('IfcFlowFitting', 5), proxy = { road: made.slice(0, 3), sign: made.slice(3) }; made.forEach((g, i) => db.run("UPDATE elements_meta SET ifc_class='IfcBuildingElementProxy', discipline=? WHERE guid=?", [i < 3 ? 'ROAD' : 'SIGNAGE', g]));
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'zoom-line-')), file = path.join(TMP, 'Duplex_extracted.db'); fs.writeFileSync(file, Buffer.from(db.export())); process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));
  const C = { proxy, one: { cls: one[0], n: one[1], disc: one[2], pushed: guids(one[0], 2) }, two: { cls: two[0], pushed: guids(two[0], 3) }, other: guids('IfcSlab', 1), named: { guid: named[0], name: named[1] }, twin: { guid: twin[0], name: twin[1], n: twin[2] } };
  const env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS; const browser = await chromium.launch({ headless: true, env, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const h = await session(browser, file, null, C); if (h.cannot || !h.judged) { unsure++; say('  INCONCLUSIVE ' + (h.cannot || 'nothing judged')); }
  for (const r of Object.keys(BREAKS)) { const b = await session(browser, file, r, C), hit = b.failed.some((l) => l.startsWith(BREAKS[r][3]));
    if (b.cannot) { unsure++; say('  INCONCLUSIVE RED ' + r + ' — ' + b.cannot); } else { if (hit) pass++; else fail++; say('  ' + (hit ? 'PASS' : 'FAIL') + ' RED ' + r + ' is caught — failed: ' + (b.failed.join('; ') || 'nothing')); } }
  await browser.close(); end(fail ? 'FAIL' : unsure || !pass ? 'INCONCLUSIVE' : 'PASS');
})().catch((e) => { say('  ERROR ' + String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); end('INCONCLUSIVE'); });
