#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-CABLE-READ (bim-compiler prompts/datacentre_cabling.md §B5.5). READ THE LOG (viewer/tests/logs/witness_cable_read.log); an exit code is not evidence.
// PROVES: viewer/nf_trees.js the cable list and its pick, viewer/nf_tree_lens.js the gate on cable_routes, viewer/nf_highlight_cost.js the clearing of a picked cable
// ISSUE it proves or disproves: "the Modeller walked the cables and saved them, and in the Viewer nobody can see one; or what is lit and said is not what the file holds".
// Method: the real page in headless Chromium, real mouse clicks. The public Duplex is copied to a temp folder and given made-up cable_runs / cable_routes / cable_settings. Expected words and points are worked out here from those
//   rows; the drawn line is read back from the meshes into IFC metres.
//   K1 a file with rooms and routes: {Storey | Type | Path | Cable}; the tree = the rows (groups, counts, lengths, reasons); each pick: the line's points = the row's, two end marks, the words, the whole way in the frame
//   K2 a file without the tables: no Cable button, the three others there, no line about cables in the log
//   K3 a file with routes and NO rooms: the axis is reached under the name Cable, no room is made, no needless button
//   K4 rooms named but without volumes: {Room | Cable}, both lists work
//   K5 (CABLE_DB=/path, a real file, loaded whole but not drawn; CABLE_EARLY=1 starts as soon as its first parts stand) counts and sums against its rows, and N picks spread over them; only counts are printed, never a name
// Clearing: another pick leaves one line; another sub-mode, another axis and closing the panel leave none, and the scene (visibility, opacity, x-ray) is then what it was before the pick.
// Red controls, run every time, each MUST make its own check fail: wrongrun (draws another cable) · always (the button without the tables) · noclear (the line stays when the panel closes) · noend (the metres left at each end are forgotten)
// INCONCLUSIVE, never PASS: no Duplex, the page never ready, or a red control that could not be put in. Env: BUILDINGS_DIR · CABLE_DB · CABLE_PICKS (default 6) · LOAD_MS
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const P = require('../../witness_kit/paths.js'), { serveBuilding } = require('../../witness_kit/serve.js'), { noDrawing } = require('../../witness_kit/no_drawing.js');
const LOGD = path.join(__dirname, 'logs'); fs.mkdirSync(LOGD, { recursive: true });
const LOGF = path.join(LOGD, 'witness_cable_read' + (process.env.CABLE_DB ? '_real' : '') + '.log'); fs.writeFileSync(LOGF, '');
const say = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); };
const LOAD_MS = +(process.env.LOAD_MS || 90000), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cable-read-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0, unsure = 0;
const end = (v) => { fs.rmSync(TMP, { recursive: true, force: true }); say('§W_CABLE_READ pass=' + pass + ' fail=' + fail + ' unsure=' + unsure + ' verdict=' + v); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2); };

// ── the made-up cables: [run, label_from, label_to, from_guid, to_guid, engineer, metres, inferred, confirmed, why, gap_m, points] ──
const G = '0wkEuT1wr1kOyafLY4vyu$';   // a cabinet of the Duplex: an end with no label takes the element's own name
const ROWS = [
  ['1', 'Panel 7', 'Panel 31', null, null, 15, 12.5, 2, 1, null, null, [[1, -2, 0.5], [1, -2, 2.6], [6, -2, 2.6], [6, -9, 2.6], [6, -9, 1]], 5],
  ['2', 'Panel 7', 'Panel 9', null, null, null, 7.25, 1, 0, null, null, [[2, -3, 0.5], [2, -3, 2.6], [7, -3, 2.6]], 2],
  ['3', null, null, null, null, 9.1, 11.04, 0, 0, null, null, [[3, -12, 3.5], [3, -12, 5.5], [8, -12, 5.5], [8, -5, 5.5]]],
  ['4', null, 'Panel 12', G, null, 10.3, 6.3, 0, 2, null, null, [[2.9, -11.5, 4.2], [2.9, -6, 4.2]]],
  ['5', 'Panel 7', 'Chiller 2', null, null, 40, null, null, null, 'to_not_in_model', null, null, 3],
  ['6', 'Panel 9', 'Panel 12', null, null, 22, null, null, null, 'gap', 3.24, null],
  ['7', null, null, null, null, 18, null, null, null, 'from_not_in_model', null, null]];
const SETTINGS = { reach_m: '1', panel_reach_m: '3', end_m: '2', slack_pct: '5' };
const WHY = { from_not_in_model: 'the panel it starts from is not in the model', to_not_in_model: 'the panel it goes to is not in the model', no_tray_near_from: 'there is no tray near the panel it starts from',
  no_tray_near_to: 'there is no tray near the panel it goes to', gap: 'the trays between the two panels are not joined' };
const m1 = (v) => v.toFixed(1) + ' m', r1 = (v) => Math.round(v * 10) / 10, cables = (n) => n + (n === 1 ? ' cable' : ' cables');

/** What the file's rows ask the page to show (the judge's own reading; names: element guid -> its name in the file). */
function expected(rows, settings, names) {
  const end = Number(settings.end_m) || 0, slack = Number(settings.slack_pct) || 0;
  return rows.map((r) => {
    const [run, lf, lt, gf, gt, eng, metres, inf, conf, why, gap, points] = r, from = lf || names[gf] || '', to = lt || names[gt] || '', e = { run: String(run), points: points || [], followed: metres != null, why, from: from || '(no name)' };
    e.label = from || to ? (from || '(no name)') + ' → ' + (to || '(no name)') : 'Cable ' + run;
    const engineer = eng == null ? 'The engineer gave no length.' : 'Engineer ' + m1(eng) + '.';
    const n = r[12] || 0, m = eng || (metres == null ? null : metres + 2 * end), all = n > 1 && m ? ['This run is ' + n + ' cables: ' + m1(m * n) + ' to order.'] : [];
    if (!e.followed) { e.told = ['Not followed: ' + WHY[why] + '. ' + engineer].concat(all); if (gap != null) e.told.push('The gap is ' + m1(gap) + '.'); return e; }
    const shown = metres + 2 * end, d = eng == null ? null : r1(shown) - r1(eng); e.shown = m1(shown);
    e.told = ['Route ' + m1(shown) + '. ' + engineer + (d == null ? '' : Math.abs(d) < 0.05 ? ' The same length.' : ' The route is ' + m1(Math.abs(d)) + (d > 0 ? ' longer.' : ' shorter.'))].concat(all);
    if (end) e.told.push('The route counts ' + m1(end) + ' left at each end.');
    if (slack) e.told.push('Slack is apart: ' + slack + ' % = ' + m1(shown * slack / 100) + ' more.');
    if (inf) e.told.push(inf === 1 ? '1 joint on this way was found by the walker, not stated in the model.' : inf + ' joints on this way were found by the walker, not stated in the model.');
    if (conf) e.told.push(conf === 1 ? '1 crossing on this way was confirmed by a person.' : conf + ' crossings on this way were confirmed by a person.');
    return e;
  });
}
/** group name -> sorted "label | length" as the tree must hold them; the not-followed ones under their reason. */
function treeOf(exp) {
  const t = {};
  exp.forEach((e) => { const k = e.followed ? e.from : 'Not followed / ' + WHY[e.why]; (t[k] = t[k] || []).push(e.label + ' | ' + (e.followed ? '· ' + e.shown : '')); });
  Object.keys(t).forEach((k) => t[k].sort()); return t;
}
function addCables(db) {
  db.run('CREATE TABLE cable_runs(run_id TEXT PRIMARY KEY, label_from TEXT, label_to TEXT, from_guid TEXT, to_guid TEXT, length_m REAL, cables INTEGER)');
  db.run('CREATE TABLE cable_routes(run_id TEXT PRIMARY KEY, metres REAL, tray_m REAL, drops_m REAL, joints_m REAL, inferred INTEGER, confirmed INTEGER, why TEXT, gap_m REAL, points TEXT)');
  db.run('CREATE TABLE cable_settings(key TEXT PRIMARY KEY, value TEXT)');
  ROWS.forEach((r) => { db.run('INSERT INTO cable_runs VALUES (?,?,?,?,?,?,?)', r.slice(0, 6).concat(r[12] || null)); db.run('INSERT INTO cable_routes VALUES (?,?,NULL,NULL,NULL,?,?,?,?,?)', [r[0], r[6], r[7], r[8], r[9], r[10], r[11] ? JSON.stringify(r[11]) : null]); });
  Object.keys(SETTINGS).forEach((k) => db.run('INSERT INTO cable_settings VALUES (?,?)', [k, SETTINGS[k]]));
}

const BREAKS = {   // file, text, its replacement, the check that must fail
  wrongrun: ['nf_trees.js', 'SELECT points FROM cable_routes WHERE run_id = ?', 'SELECT points FROM cable_routes WHERE points IS NOT NULL AND run_id <> ?', 'line = the row'],
  noend: ['nf_trees.js', 'r[1] + 2 * endM', 'r[1]', 'the words'],
  onecable: ['nf_trees.js', "(c.engineer || c.metres) * c.cables", '(c.engineer || c.metres)', 'the words'],
  noclear: ['nf_highlight_cost.js', "A.clearRoutePoints('cable');", '', 'panel closed'],
  always: ['nf_tree_lens.js', 'if (!room) console.log(\'§FEATURE_INPUT feature=find_room', 'cable = true; if (!room) console.log(\'§FEATURE_INPUT feature=find_room', 'no Cable button'] };

/** One file in the real page. fn(h) judges; h.ok(label, bool|null, detail). Returns the failed labels. */
async function session(browser, name, serve, brk, fn) {
  const failed = [], quiet = !!brk, cons = [], srv = await serve(), ctx = await browser.newContext({ viewport: { width: 900, height: 620 }, deviceScaleFactor: 0.34, serviceWorkers: brk ? 'block' : 'allow' }), page = await ctx.newPage();
  const h = { page, cons, failed, judged: 0, ok(label, v, detail) {
    h.judged++; if (v === false) failed.push(label);
    if (!quiet) { if (v === null) unsure++; else if (v) pass++; else fail++; say('  ' + (v === null ? 'INCONCLUSIVE' : v ? 'PASS' : 'FAIL') + ' ' + name + ' ' + label + (detail ? ' — ' + detail : '')); }
    return v; } };
  if (process.env.CABLE_DB) page.setDefaultTimeout(240000);   // a large file in software graphics answers a click slowly
  page.on('console', (m) => cons.push(m.text())); page.on('pageerror', (e) => { if (!quiet) say('  [pageerror] ' + e.message); });
  try {
    if (brk) { const B = BREAKS[brk], src = fs.readFileSync(P.ootb('viewer', B[0]), 'utf8');
      if (src.split(B[1]).length !== 2) { h.cannot = 'the broken text is not in ' + B[0] + ' once'; return h; }
      await page.route((u) => u.pathname.endsWith('/' + B[0]), (r) => { h.put = true; r.fulfill({ contentType: 'text/javascript', body: src.replace(B[1], () => B[2]) }); }); }
    // a large file: what is judged is read from the page's own objects (tree, words, line, marks, camera), so its millions of triangles are not drawn; in software each picture took seconds and every click waited for it. K1 to K4 draw.
    if (name === 'K5') await noDrawing(page);
    await page.goto(srv.page('viewer/viewer.html'), { waitUntil: 'domcontentloaded', timeout: 60000 });
    const ready = await page.waitForFunction((early) => { const A = window.APP; return !!(A && A.db && A.guidMap && Object.keys(A.guidMap).length && (A.streaming === false || early)); }, name === 'K5' && !!process.env.CABLE_EARLY, { timeout: LOAD_MS, polling: 500 }).then(() => true, () => false);
    if (!ready) { h.cannot = 'the page was not ready in ' + LOAD_MS + ' ms (streaming=' + await page.evaluate(() => String(window.APP && APP.streaming) + ' db=' + !!(window.APP && APP.db)).catch(() => '?') + ')'; return h; }
    await sleep(1500);
    await fn(h);
    if (brk && !h.put) h.cannot = 'the broken file was never asked for';
  } catch (e) { h.cannot = String(e && e.message).split('\n')[0]; } finally { await ctx.close(); await srv.close(); }
  return h;
}

// ── the person's hands and eyes ──
const openFind = async (page) => { await page.keyboard.press('f'); await page.waitForSelector('#find-axis-toggle', { state: 'visible', timeout: process.env.CABLE_DB ? 150000 : 30000 }); await sleep(600); };
const axis = (page) => page.evaluate(() => { const b = document.getElementById('find-axis-toggle'); return { key: b.getAttribute('data-axis'), name: b.querySelectorAll('span')[1].textContent }; });
const seenAxes = async (page) => { const s = []; for (let i = 0; i < 6; i++) { const a = await axis(page); if (s.some((x) => x.key === a.key)) break; s.push(a); await page.click('#find-axis-toggle'); await sleep(350); } return s; };
const toAxis = async (page, key) => { for (let i = 0; i < 6; i++) { if ((await axis(page)).key === key) return true; await page.click('#find-axis-toggle'); await sleep(400); } return false; };
const pills = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#find-tree button')).map((b) => b.textContent.trim()));
const pill = async (page, t) => { await page.locator('#find-tree button', { hasText: new RegExp('^' + t + '$') }).click(); await sleep(400); };
/** Opens every closed row by its arrow (clicked), then reads the tree: [{level0, level1, text, badge, clipped}] in order; rows are marked for the clicks to come. */
const readTree = async (page) => {
  // a large file in software graphics answers a mouse click in half a minute: there the rows are opened by the page's own click, all at once (K1 opens them by mouse, one by one); the picks stay real clicks
  if (process.env.CABLE_DB) await page.evaluate(() => { for (let i = 0; i < 2000; i++) { const r = Array.from(document.querySelectorAll('#find-tree .find-tree-row')).find((x) => x.offsetParent && x.children[0].textContent === '▸'); if (!r) break; r.children[0].click(); } });
  for (let i = 0; i < 400; i++) { const n = await page.evaluate(() => { document.querySelectorAll('[data-w-open]').forEach((x) => x.removeAttribute('data-w-open'));
      const r = Array.from(document.querySelectorAll('#find-tree .find-tree-row')).find((x) => x.offsetParent && x.children[0].textContent === '▸'); if (!r) return false; r.children[0].setAttribute('data-w-open', '1'); return true; });
    if (!n) break; await page.click('[data-w-open]'); }
  return page.evaluate(() => { let g = '', s = ''; return Array.from(document.querySelectorAll('#find-tree .find-tree-row')).map((r, i) => { const pad = parseInt(r.style.paddingLeft, 10), t = r.children[1], parent = r.hasAttribute('data-find-parent'), open = r.children[0].textContent !== '';
    r.setAttribute('data-w-row', i); if (parent) { g = t.textContent; s = ''; } else if (open) s = t.textContent;
    return { i, parent, group: !parent && open, in0: g, in1: s, text: t.textContent, badge: r.children[2].textContent, cut: t.scrollWidth > t.clientWidth + 1, pad }; }); }); };
const note = (page) => page.evaluate(() => { const n = document.getElementById('find-cable-note'); return n ? Array.from(n.children).map((c) => c.textContent) : null; });
/** The cable's meshes, back in IFC metres (the drawer lifts its line 0.05 m), and whether the whole way is in the frame. */
const drawn = (page) => page.evaluate(() => { const o = { lines: [], marks: [], reach: null }, off = APP.modelOffset, back = (x, y, z) => [x + off.x, -z + off.y, y - 0.05 + off.z];
  APP.scene.traverse((m) => { if (!m.userData || m.userData._routeOwner !== 'cable') return;
    if (m.type === 'Line') { const a = m.geometry.attributes.position, p = []; for (let i = 0; i < a.count; i++) p.push(back(a.getX(i), a.getY(i), a.getZ(i))); o.lines.push(p);
      APP.camera.updateMatrixWorld(); o.reach = Math.max(...Array.from({ length: a.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(a, i).project(APP.camera)).map((v) => v.z < 1 ? Math.max(Math.abs(v.x), Math.abs(v.y)) : 99)); }
    else o.marks.push(back(m.position.x, m.position.y, m.position.z)); }); return o; });
/** All the scene's objects but the cable's: how many, how many shown, opacity; and the x-ray switch. */
const scene = (page) => page.evaluate(() => { let n = 0, vis = 0, op = 0, see = 0; APP.scene.traverse((m) => { if (m.userData && m.userData._routeOwner === 'cable') return; n++; if (m.visible) vis++; const t = m.material && !Array.isArray(m.material) ? m.material : null; if (t) { op += t.opacity; if (t.transparent) see++; } });
  return JSON.stringify({ n, vis, op: +op.toFixed(3), see, xray: !!APP.xrayOn }); });
const same = (a, b) => a.length === b.length && a.every((p, i) => p.every((v, k) => Math.abs(v - b[i][k]) < 2e-3));
const row = async (page, i) => { const l = page.locator('[data-w-row="' + i + '"]'); await l.scrollIntoViewIfNeeded(); await l.locator('span').nth(1).click(); await sleep(500); };
/** Waits until the camera stands where the last §CABLE_ZOOM line says it goes (a loaded machine flies slowly); false = it never got there. */
const arrived = async (h) => { for (const until = Date.now() + (process.env.CABLE_DB ? 300000 : 60000); Date.now() < until;) { const z = h.cons.filter((t) => t.includes('§CABLE_ZOOM ')).pop(), to = z && / to=(\S+) /.exec(z); if (!to) return false; const p = to[1].split(',').map(Number);
  if (await h.page.evaluate((p) => APP.camera.position.toArray().every((v, k) => Math.abs(v - p[k]) < 0.02), p)) { await sleep(150); return true; } await sleep(200); }
  fs.appendFileSync(LOGF, '  [camera] ' + h.cons.filter((t) => t.includes('§CABLE_ZOOM ')).pop() + ' | stands at ' + await h.page.evaluate(() => APP.camera.position.toArray().map((v) => v.toFixed(2)).join()) + '\n'); return false; };

async function judgeTree(h, exp, real) {
  const rows = await readTree(h.page), got = {};
  rows.filter((r) => !r.parent && !r.group).forEach((r) => { const k = r.in1 ? r.in0 + ' / ' + r.in1 : r.in0; (got[k] = got[k] || []).push(r.text + ' | ' + r.badge.trim()); }); Object.keys(got).forEach((k) => got[k].sort());
  const want = treeOf(exp), okT = JSON.stringify(Object.entries(got).sort()) === JSON.stringify(Object.entries(want).sort());
  h.ok('tree = the rows', okT, 'groups=' + Object.keys(got).length + ' of ' + Object.keys(want).length + ' cables=' + rows.filter((r) => !r.parent && !r.group).length + ' of ' + exp.length + (okT || real ? '' : ' got=' + JSON.stringify(got)));
  const heads = rows.filter((r) => r.parent || r.group), count = (r) => r.parent && r.text === 'Not followed' ? exp.filter((e) => !e.followed).length : (want[r.parent ? r.text : r.in0 + ' / ' + r.text] || []).length;
  h.ok('each group says how many', heads.length > 0 && heads.every((r) => r.badge.trim() === '· ' + cables(count(r))), 'groups=' + heads.length);
  const parents = rows.filter((r) => r.parent); h.ok('Not followed comes last', !exp.some((e) => !e.followed) || parents[parents.length - 1].text === 'Not followed');
  const cut = rows.filter((r) => r.cut); h.ok('no row is cut off', real ? true : cut.length === 0, 'cut=' + cut.length + (real || !cut.length ? '' : ' "' + cut[0].text + '"'));
  const head = h.cons.filter((t) => t.startsWith('§CABLE_READ ')).pop() || '', n = exp.filter((e) => e.followed).length;
  h.ok('§CABLE_READ', head.startsWith('§CABLE_READ routes=' + exp.length + ' followed=' + n + ' not=' + (exp.length - n) + ' '), head);
  return rows;
}
async function judgePick(h, rows, e, tag) {
  const mine = rows.filter((r) => !r.parent && !r.group && r.text === e.label && r.in0 === (e.followed ? e.from : 'Not followed')), at = mine.find((r) => !e.followed || r.badge.trim() === '· ' + e.shown) || mine[0];   // its length in the tree is judged by the tree
  if (!at) return h.ok('pick ' + tag, false, 'its row is not in the tree');
  await row(h.page, at.i); const there = e.followed && await arrived(h), d = await drawn(h.page), t = await note(h.page), line = h.cons.filter((x) => x.startsWith('§CABLE_PICK ')).pop() || '';
  if (e.followed) {
    h.ok('pick ' + tag + ' line = the row', d.lines.length === 1 && same(d.lines[0], e.points), 'lines=' + d.lines.length + ' points=' + (d.lines[0] || []).length + ' of ' + e.points.length);
    const ends = [e.points[0], e.points[e.points.length - 1]], far = Math.hypot(...ends[0].map((v, k) => v - ends[1][k])) >= 1;   // the drawer leaves out the marks of two ends nearer than 1 m
    h.ok('pick ' + tag + ' marks at its two ends only', far ? d.marks.length === 4 && d.marks.every((p) => ends.some((q) => same([p], [q]))) && ends.every((q) => d.marks.some((p) => same([p], [q]))) : d.marks.length === 0, 'marks=' + d.marks.length);
    h.ok('pick ' + tag + ' the whole way is in the frame', there && d.reach <= 1, 'arrived=' + there + ' furthest=' + (d.reach == null ? 'none' : d.reach.toFixed(2)) + ' (1 = the edge)');
  } else h.ok('pick ' + tag + ' not followed: nothing is drawn', d.lines.length === 0 && d.marks.length === 0);
  const want = [e.label].concat(e.told); h.ok('pick ' + tag + ' the words', JSON.stringify(t) === JSON.stringify(want), process.env.CABLE_DB ? '' : JSON.stringify((t || []).slice(1)));
  return h.ok('pick ' + tag + ' §CABLE_PICK', line.startsWith('§CABLE_PICK run=' + e.run + ' metres=') && line.includes(' points=' + e.points.length + ' '), process.env.CABLE_DB ? '' : line);
}

(async () => {
  const src = P.input('buildings', 'Duplex_extracted.db'); let SQL, chromium;
  try { SQL = await require(P.nodeModule('sql.js'))(); chromium = require(P.nodeModule('playwright')).chromium; } catch (e) { say(e.message); end('INCONCLUSIVE'); }
  const env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS;
  const browser = await chromium.launch({ headless: true, env, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const finish = async () => { await browser.close(); end(fail ? 'FAIL' : unsure || !pass ? 'INCONCLUSIVE' : 'PASS'); };
  const cannot = (n, h) => { if (h.cannot) { unsure++; say('  INCONCLUSIVE ' + n + ' — ' + h.cannot); } };

  if (process.env.CABLE_DB) {   // K5
    const db = new SQL.Database(fs.readFileSync(P.need(process.env.CABLE_DB))), q = (s) => { const r = db.exec(s); return r.length ? r[0].values : []; };
    const names = {}; q('SELECT guid, element_name FROM elements_meta WHERE element_name IS NOT NULL').forEach((r) => { names[r[0]] = r[1]; }); const settings = {}; q('SELECT key, value FROM cable_settings').forEach((r) => { settings[r[0]] = r[1]; });
    const rows = q('SELECT r.run_id, c.label_from, c.label_to, c.from_guid, c.to_guid, c.length_m, r.metres, r.inferred, r.confirmed, r.why, r.gap_m, r.points, c.cables FROM cable_routes r LEFT JOIN cable_runs c ON c.run_id = r.run_id ORDER BY r.rowid').map((r) => { r[11] = r[11] ? JSON.parse(r[11]) : null; return r; });
    db.close(); const exp = expected(rows, settings, names), one = (e) => exp.filter((x) => x.label === e.label && x.shown === e.shown).length === 1, ok = exp.filter((e) => e.followed), pick = ok.filter(one), not = exp.filter((e) => !e.followed), N = +(process.env.CABLE_PICKS || 6);
    say('§W_CABLE_READ_REAL rows=' + rows.length + ' followed=' + ok.length + ' metres=' + rows.reduce((s, r) => s + (r[6] || 0), 0).toFixed(1) + ' told apart by name and length=' + pick.length);
    const h = await session(browser, 'K5', () => serveBuilding(path.resolve(process.env.CABLE_DB), { log: () => {} }), null, async (h) => {
      await openFind(h.page); h.ok('the axis is reached', await toAxis(h.page, 'room'), 'named ' + (await axis(h.page)).name);
      if ((await pills(h.page)).includes('Cable')) await pill(h.page, 'Cable');
      const still = await h.page.evaluate(() => APP.streaming === false), before = await scene(h.page), t = await judgeTree(h, exp, true);
      for (let i = 0; i < Math.min(N, pick.length); i++) await judgePick(h, t, pick[Math.floor(i * pick.length / N)], 'followed ' + (i + 1));
      if (not.some((e) => e.label.includes(' → '))) await judgePick(h, t, not.find((e) => e.label.includes(' → ') && one(e)) || not[0], 'not followed');
      const last = pick[pick.length - 1]; await judgePick(h, t, last, 'the last one'); await h.page.click('#find-close').catch(() => {}); await sleep(700);
      const d = await drawn(h.page); h.ok('panel closed: no line', d.lines.length + d.marks.length === 0);
      if (still) h.ok('the scene as before', (await scene(h.page)) === before); else say('  NOT JUDGED K5 the scene as before: the model was still arriving (K1 judges it)'); });
    cannot('K5', h); return finish();
  }

  if (!fs.existsSync(src)) { say('  INCONCLUSIVE no ' + src); unsure++; return finish(); }
  const bytes = fs.readFileSync(src), make = (dir, edit) => { const f = path.join(TMP, dir, 'Duplex_extracted.db'); fs.mkdirSync(path.dirname(f)); const db = new SQL.Database(Uint8Array.from(bytes)); edit(db); fs.writeFileSync(f, Buffer.from(db.export())); db.close(); return f; };
  const name0 = (() => { const db = new SQL.Database(Uint8Array.from(bytes)), r = db.exec("SELECT element_name FROM elements_meta WHERE guid='" + G + "'"); db.close(); return r.length ? r[0].values[0][0] : ''; })(), EXP = expected(ROWS, SETTINGS, { [G]: name0 });
  const withC = make('k1', addCables), plain = make('k2', () => {});
  const noVol = make('k4', (db) => { addCables(db); db.run('CREATE TABLE spatial_structure(guid TEXT, type TEXT, name TEXT, parent_guid TEXT)'); db.run('CREATE TABLE rel_contained_in_space(element_guid TEXT, space_guid TEXT)');
    db.run("INSERT INTO spatial_structure VALUES ('ROOM1','IfcSpace','Kitchen',NULL)"); db.run('INSERT INTO rel_contained_in_space VALUES (?,?)', [G, 'ROOM1']); });
  const own = (f) => () => serveBuilding(f, { log: () => {} }), bare = (f, as) => () => serveBuilding(f, { as, patch: false, why: 'the patch of this building brings rooms; this case is a file as it stands, without them', log: () => {} });

  const K1 = async (h) => {
    const p = h.page; await openFind(p); if (!h.ok('Room axis reached', await toAxis(p, 'room'))) return; await sleep(1500);
    const b = await pills(p); h.ok('sub-toggle', JSON.stringify(b) === JSON.stringify(['Storey', 'Type', 'Path', 'Cable']), b.join(' | ')); h.ok('the axis keeps its name', (await axis(p)).name === 'Room');
    await pill(p, 'Cable'); const t = await judgeTree(h, EXP), before = await scene(p);
    h.ok('the model stands as it is, no x-ray', JSON.parse(before).xray === false);
    for (const e of EXP) await judgePick(h, t, e, 'cable ' + e.run);
    await judgePick(h, t, EXP[0], 'cable 1 again'); h.ok('picking changes nothing else in the scene', (await scene(p)) === before);
    await pill(p, 'Path'); let d = await drawn(p); h.ok('sub-mode left: no line', d.lines.length + d.marks.length === 0); h.ok('the other modes still work', (await pills(p)).slice(0, 4).join() === 'Storey,Type,Path,Cable' && !!(await p.$('#find-path-from')));
    await pill(p, 'Cable'); const t2 = await readTree(p); await judgePick(h, t2, EXP[1], 'after coming back'); await p.click('#find-axis-toggle'); await sleep(600); d = await drawn(p); h.ok('axis left: no line', d.lines.length + d.marks.length === 0);
    await toAxis(p, 'room'); const t3 = await readTree(p); await judgePick(h, t3, EXP[2], 'before closing'); await p.click('#find-close'); await sleep(700); d = await drawn(p);
    h.ok('panel closed: no line, the scene as before', d.lines.length + d.marks.length === 0 && (await scene(p)) === before, await scene(p) + ' was ' + before); };
  const K2 = async (h) => { const p = h.page; await openFind(p); const ax = await seenAxes(p); if (!ax.some((a) => a.key === 'room')) { h.cannot = 'the Room axis is not in this file'; return; }
    await toAxis(p, 'room'); await sleep(1500); const b = await pills(p); if (!b.includes('Storey')) { h.cannot = 'the sub-toggle was not seen'; return; }
    h.ok('no Cable button', !b.includes('Cable') && !ax.some((a) => a.name === 'Cable'), b.join(' | ')); h.ok('the three others as before', b.slice(0, 3).join() === 'Storey,Type,Path'); h.ok('no word about cables in the log', !h.cons.some((t) => /§CABLE_|cable_routes/.test(t))); };
  const K3 = async (h) => { const p = h.page; await openFind(p); const ax = await seenAxes(p); h.ok('reached under its own name', ax.some((a) => a.key === 'room' && a.name === 'Cable') && !ax.some((a) => a.name === 'Room'), ax.map((a) => a.name).join(' ⇄ '));
    await toAxis(p, 'room'); const b = await pills(p); h.ok('no button: there is nothing to switch to', b.length === 0, b.join(' | ')); const t = await judgeTree(h, EXP); await judgePick(h, t, EXP[0], 'cable 1');
    await sleep(1500); h.ok('no room is made by looking at a cable', !h.cons.some((t) => t.includes('§FIND_ENSURE_ROOMS')) && (await p.evaluate(() => { try { return APP.db.exec("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcSpace'")[0].values[0][0]; } catch (e) { return 0; } })) === 0);
    await p.click('#find-close'); await sleep(600); const d = await drawn(p); h.ok('panel closed: no line', d.lines.length + d.marks.length === 0); };
  const K4 = async (h) => { const p = h.page; await openFind(p); await toAxis(p, 'room'); await sleep(1200); const b = await pills(p); if (!h.ok('sub-toggle', b.join() === 'Room,Cable', b.join(' | '))) return;
    h.ok('the rooms are listed', (await readTree(p)).some((r) => r.text === 'Kitchen')); await pill(p, 'Cable'); const t = await judgeTree(h, EXP); await judgePick(h, t, EXP[1], 'cable 2'); await pill(p, 'Room'); const d = await drawn(p); h.ok('back to the rooms: no line', d.lines.length + d.marks.length === 0 && (await readTree(p)).some((r) => r.text === 'Kitchen')); };

  const cases = [['K1', own(withC), K1], ['K2', own(plain), K2], ['K3', bare(withC, 'Trays_only.db'), K3], ['K4', bare(noVol, 'Named_rooms.db'), K4]].filter((c) => !process.env.ONLY || process.env.ONLY.split(',').includes(c[0]));
  for (const [n, s, f] of cases) { const h = await session(browser, n, s, null, f); cannot(n, h); if (!h.judged && !h.cannot) { unsure++; say('  INCONCLUSIVE ' + n + ' judged nothing'); } }
  const short = async (h) => { const p = h.page; await openFind(p); await toAxis(p, 'room'); const t = await readTree(p); await judgePick(h, t, EXP[0], 'cable 1'); await p.click('#find-close'); await sleep(700); const d = await drawn(p); h.ok('panel closed: no line', d.lines.length + d.marks.length === 0); };
  for (const b of Object.keys(BREAKS).filter((x) => !process.env.ONLY || process.env.ONLY.split(',').includes(x))) {
    const h = await session(browser, 'RED ' + b, b === 'always' ? own(plain) : bare(withC, 'Trays_only.db'), b, b === 'always' ? K2 : short), hit = h.failed.some((l) => l.includes(BREAKS[b][3]));
    if (h.cannot) { unsure++; say('  INCONCLUSIVE RED ' + b + ' — ' + h.cannot); } else { if (hit) pass++; else fail++; say('  ' + (hit ? 'PASS' : 'FAIL') + ' RED ' + b + ' is caught by "' + BREAKS[b][3] + '" — failed: ' + (h.failed.join('; ') || 'nothing')); }
  }
  return finish();
})().catch((e) => {   // two lines at most: a browser's own log may hold a real file's names
  const s = String(e && e.stack || e).split('\n'); say('  ERROR ' + s[0] + ' ' + (s.find((l) => l.includes('witness_cable_read')) || '').trim()); end('INCONCLUSIVE'); });
