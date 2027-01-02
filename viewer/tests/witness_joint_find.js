#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-JOINT-FIND (bim-compiler prompts/datacentre_cabling.md §B8). READ THE LOG (viewer/tests/logs/witness_joint_find.log); an exit code is not evidence.
// PROVES: common/cabling_model.js the joints found are kept with the saved copy, viewer/nf_trees.js the list of joints and its pick, viewer/nf_tree_lens.js the gate on joints_found
// ISSUE it proves or disproves: "the walk finds the joints, the person saves, and afterwards nobody can find, count or go to one; or a joint is passed off as a part, and is counted or ordered".
//   J1 the saved copy holds one row for each joint the walk found, each with its two ends, their two parts, the rule, the distance and the place, and one for each crossing a person confirmed; saved again = replaced, nothing twice;
//      a joint the model states is not copied into it
//   J2 the Viewer's Find shows the layer only when the file has such rows (no rows = nothing new on the screen and in the log); its name holds the count, each rule is a group with its count, and the counts equal the table's
//   J3 a group picked lights its joints' two parts; one joint picked moves the camera's target to the joint's place (within TOL_M) and says its rule and distance
//   J4 a joint is no element: nothing but joints_found differs in the file, no other code reads that table, and the Cabling discipline still counts the cables
//   J5 a file without a found joint is INCONCLUSIVE, never PASS
// Method: the made-up file of common/tests/cabling_fixture.js, with ten joints laid by hand whose rule, distance and place are known from the laying (LAID). Walked and saved by the shipped modules in node, then opened in the real page, headless, real clicks.
//   What the page lights is read from its own selection (APP.findSelection), where it looks from its own camera, what it says from its own words and § lines.
// Red controls, run every time, each MUST make its own check fail: nowrite (the rows are not written: J1) · hardware (a joint written as an element: J4) · wrongcount (the count one too many: J2) · moved (the camera sent 1 m beside: J3)
// JF_DB=/path: a real file, as it is saved or still to be walked (then walked and saved here, every question answered yes); only counts are printed, never a name. Env: LOAD_MS · JF_PICKS
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const P = require('../../witness_kit/paths.js'), { serveBuilding } = require('../../witness_kit/serve.js'), { noDrawing } = require('../../witness_kit/no_drawing.js');
const REAL = process.env.JF_DB || '', LOGF = path.join(__dirname, 'logs', 'witness_joint_find' + (REAL ? '_real' : '') + '.log'); fs.mkdirSync(path.dirname(LOGF), { recursive: true }); fs.writeFileSync(LOGF, '');
const say = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LOAD_MS = +(process.env.LOAD_MS || (REAL ? 400000 : 90000)), TOL_M = 0.02, TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'joint-find-'));
let pass = 0, fail = 0, unsure = 0;
const end = (v) => { fs.rmSync(TMP, { recursive: true, force: true }); say('§W_JOINT_FIND pass=' + pass + ' fail=' + fail + ' unsure=' + unsure + ' verdict=' + v); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2); };
const RULE = { touch: 'The ends stand at one point', straight: 'The ends face each other', bend: 'The ends meet at a corner', overlap: 'The ends are pushed into each other', side: 'An end branches into a side', confirmed: 'Confirmed by a person' };
const joints = (n) => n + (n === 1 ? ' joint' : ' joints'), mm = (m) => Math.round(m * 1000) + ' mm', q = (db, s) => { const r = db.exec(s); return r.length ? r[0].values : []; };

// ── ten joints laid by hand: [rule, tray a from, to, tray b from, to, distance, place]. Metres; a tray is 20 cm wide and 10 cm high; each pair stands 3 m above the one before ──
const LAID = [];
const lay = (n, rule, y, a0, a1, b0, b1, d, at) => { for (let i = 0; i < n; i++) { const up = (p) => [p[0], p[1] + y, 3 + 3 * i]; LAID.push({ rule, a: 'T' + LAID.length + 'a', b: 'T' + LAID.length + 'b', a0: up(a0), a1: up(a1), b0: up(b0), b1: up(b1), d, at: up(at) }); } };
lay(3, 'touch', 30, [200, 0], [202, 0], [202, 0], [202, 2], 0, [202, 0]); lay(2, 'straight', 35, [200, 0], [202, 0], [202.4, 0], [204.4, 0], 0.4, [202.2, 0]); lay(1, 'bend', 40, [200, 0], [202, 0], [202.3, 0.2], [202.3, 2], 0.5, [202.3, 0]);
lay(2, 'overlap', 45, [200, 0], [202, 0], [201.95, 0], [204, 0], 0.05, [201.975, 0]); lay(2, 'side', 50, [203, 0.1], [203, 2], [200, 0], [206, 0], 0, [203, 0.1]);      // the branch stands on the face: the walker takes the last centimetre before a side as 0
function addLaid(db) {
  const F = new Uint8Array(new Uint32Array([0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5]).buffer);
  const tray = (g, p, r) => { const l = Math.hypot(...p.map((v, k) => r[k] - v)), w = p.map((v, k) => (r[k] - v) / l), u = Math.abs(w[0]) > 0.5 ? [0, 1, 0] : [1, 0, 0], c = p.map((v, k) => (v + r[k]) / 2), ax = [u, [0, 0, 1], w], h = [0.1, 0.05, l / 2], V = new Float32Array(24), box = [0, 1, 2].map((k) => 2 * ax.reduce((s, x, n) => s + Math.abs(x[k]) * h[n], 0));
    for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) V[i * 3 + k] = ax.reduce((s, x, n) => s + x[k] * h[n] * (i & (1 << n) ? 1 : -1), 0);
    db.run("INSERT INTO elements_meta (guid, discipline, ifc_class, element_name, storey, building, material_rgba) VALUES (?,'MEP','IfcFlowSegment',?,'Level 1','Made-up house','0.6,0.65,0.7,1')", [g, 'Tray ' + g]); db.run('INSERT INTO element_transforms VALUES (?,?,?,?,0,0,0,?,?,?,?)', [g, ...c, ...box, 'laid']);
    db.run('INSERT INTO element_instances VALUES (?,?)', [g, 'h' + g]); db.run('INSERT INTO component_geometries VALUES (?,?,?,8,12)', ['h' + g, new Uint8Array(V.buffer), F]); db.run('INSERT INTO port_boxes VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [g, ...c, ...u, 0, 0, 1, ...w, ...h]);
    db.run('INSERT INTO port_elements VALUES (?,?,NULL,?,?,?,?,?,?)', [g + '-0', g, ...p, ...w.map((v) => -v)]); db.run('INSERT INTO port_elements VALUES (?,?,NULL,?,?,?,?,?,?)', [g + '-1', g, ...r, ...w]); };
  db.run('BEGIN'); LAID.forEach((j) => { tray(j.a, j.a0, j.a1); tray(j.b, j.b0, j.b1); }); db.run('COMMIT');
}

// ── walked and saved as the Modeller does it: every question answered yes, as a person on the film's copy did ──
const load = (file, swap, glob) => { let src = fs.readFileSync(P.ootb(...file.split('/')), 'utf8'); if (swap) { if (src.split(swap[0]).length !== 2) throw new Error('the broken text is not in ' + file + ' once'); src = src.replace(swap[0], () => swap[1]); }
  const mod = { exports: {} }; new Function('module', 'window', 'require', 'globalThis', src)(mod, undefined, (f) => require(path.join(path.dirname(P.ootb(...file.split('/'))), f)), glob || {}); return mod.exports; };
function walked(M, db) {
  const m = M.read(db), s = M.defaults(); let conf = [], asked = 0;
  const go = () => { const w = M.walk(m, s, conf); return { w, r: m.runs.map((x) => M.follow(m, w, x, s)) }; }; let a = go(); const u = M.usual(m, a.r, s); if (u && u.steady && u.each_end_m >= 0.5) s.end_m = u.each_end_m;
  for (; asked < 6; asked++) { const c = M.crossing(m, a.w, a.r, s); if (!c) break; conf = conf.concat(c.crossings); a = go(); }
  return { m, s, w: a.w, r: a.r };
}
const save = (M, E, db, x, w) => { M.write(db, x.m, x.r, x.s, w || x.w); E.write(db, x.m, x.r, x.s); };
const kept = (db) => q(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='joints_found'").length ? q(db, 'SELECT seq, end_a, part_a, end_b, part_b, rule, distance_m, x, y, z FROM joints_found ORDER BY seq') : [];
/** J5: what there is to judge. None = INCONCLUSIVE, before anything is called right. */
const population = (rows) => rows.length ? 'JUDGE' : 'INCONCLUSIVE';
const near = (a, b, e) => a.every((v, k) => Math.abs(v - b[k]) <= e), others = (db) => JSON.stringify(q(db, "SELECT name FROM sqlite_master WHERE type='table' AND name<>'joints_found' AND sql NOT LIKE 'CREATE VIRTUAL%' ORDER BY name").map(([t]) => [t, q(db, 'SELECT COUNT(*) FROM "' + t + '"')[0][0], ['elements_meta', 'element_pset_common', 'element_steps', 'element_instances', 'element_transforms'].includes(t) ? q(db, 'SELECT * FROM ' + t + ' ORDER BY guid').map((r) => t === 'elements_meta' ? r.slice(1) : r) : '']));
/** J1 on a saved file: the list of what is wrong. */
function j1(db, x, laid) {
  const bad = [], rows = kept(db), want = x.w.joined.concat(x.w.confirmed), E = new Map(x.m.ends.map((e) => [e.id, e])), told = new Set(x.m.joints.map((j) => j.slice().sort().join('|')));
  if (rows.length !== want.length) bad.push('rows ' + rows.length + ' of ' + want.length);
  rows.forEach((r, i) => { const s = want[i], a = E.get(r[1]), b = r[3] && E.get(r[3]); if (!s) return;
    if (r[1] !== s.end || r[3] !== (s.to || null) || r[4] !== s.part || r[5] !== s.rule || r[6] !== s.distance_m) bad.push('row ' + r[0] + ' is not the walk\'s');
    if (!a || a.part !== r[2] || (b && b.part !== r[4]) || (!b && !['side', 'confirmed'].includes(r[5]))) bad.push('row ' + r[0] + ': an end is not of its part');      // asked of the model itself
    if (a && Math.hypot(...a.p.map((v, k) => v - r[7 + k])) > r[6] + 0.011) bad.push('row ' + r[0] + ': the place is farther from the end than the distance');
    if (b && told.has([r[1], r[3]].sort().join('|'))) bad.push('row ' + r[0] + ' is stated by the model'); });
  (laid || []).forEach((l) => { const r = rows.find((v) => [v[2], v[4]].sort().join() === [l.a, l.b].sort().join()); if (!r || r[5] !== l.rule || Math.abs(r[6] - l.d) > 1e-6 || !near(r.slice(7), l.at, 0.011)) bad.push('laid ' + l.rule + ' ' + l.a + ' is ' + JSON.stringify(r || null)); });
  return bad;
}

const BREAKS = { wrongcount: ['nf_tree_lens.js', 'SELECT COUNT(*) FROM joints_found', 'SELECT COUNT(*) + 1 FROM joints_found', 'J2'], moved: ['nf_trees.js', 'center: box.getCenter(new THREE.Vector3())', 'center: box.getCenter(new THREE.Vector3()).add(new THREE.Vector3(1, 0, 0))', 'J3'] };
/** One file in the real page. fn(h) judges; h.ok(label, bool, detail). */
async function session(browser, name, file, brk, fn) {
  const cons = [], failed = [], srv = await serveBuilding(file, { log: () => {} }), ctx = await browser.newContext({ viewport: { width: 900, height: 620 }, deviceScaleFactor: 0.34, serviceWorkers: 'block' }), page = await ctx.newPage(); if (REAL) page.setDefaultTimeout(240000);
  const h = { page, cons, failed, judged: 0, ok(label, v, d) { h.judged++; if (!v) failed.push(label); if (!brk) { if (v) pass++; else fail++; say('  ' + (v ? 'PASS ' : 'FAIL ') + label + ' [' + name + ']' + (d ? ' — ' + d : '')); } return v; } };
  page.on('console', (m) => cons.push(m.text())); page.on('pageerror', (e) => { if (!brk) say('  [pageerror] ' + e.message); });
  try {
    if (brk) { const B = BREAKS[brk], src = fs.readFileSync(P.ootb('viewer', B[0]), 'utf8'); if (src.split(B[1]).length !== 2) { h.cannot = 'the broken text is not in ' + B[0] + ' once'; return h; } await page.route((u) => u.pathname.endsWith('/' + B[0]), (r) => { h.put = true; r.fulfill({ contentType: 'text/javascript', body: src.replace(B[1], () => B[2]) }); }); }
    await noDrawing(page); await page.goto(srv.page('viewer/viewer.html'), { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (!await page.waitForFunction(() => { const A = window.APP; return !!(A && A.db && A.guidMap && Object.keys(A.guidMap).length && A.streaming === false); }, null, { timeout: LOAD_MS, polling: 500 }).then(() => true, () => false)) { h.cannot = 'the page was not ready in ' + LOAD_MS + ' ms'; return h; }
    await sleep(1500); await page.keyboard.press('f'); await page.waitForSelector('#find-axis-toggle', { state: 'visible', timeout: REAL ? 150000 : 30000 }); await sleep(600); await fn(h); if (brk && !h.put) h.cannot = 'the broken file was never asked for';
  } catch (e) { h.cannot = String(e && e.message).split('\n')[0]; } finally { await ctx.close(); await srv.close(); }
  return h;
}
const axis = (p) => p.evaluate(() => { const b = document.getElementById('find-axis-toggle'); return { key: b.getAttribute('data-axis'), name: b.querySelectorAll('span')[1].textContent }; });
const turn = async (p) => { await p.click('#find-axis-toggle'); await sleep(450); }, toAxis = async (p, key) => { for (let i = 0; i < 8; i++) { if ((await axis(p)).key === key) return true; await turn(p); } return false; };
const tree = (p) => p.evaluate(() => { let g = ''; return Array.from(document.querySelectorAll('#find-tree .find-tree-row')).map((r, i) => { r.setAttribute('data-w-row', i); const top = r.hasAttribute('data-find-parent'); if (top) g = r.children[1].textContent; return { i, top, in0: g, text: r.children[1].textContent, badge: r.children[2].textContent.trim() }; }); });
const lit = (p) => p.evaluate(() => { const s = window.APP.findSelection().set; return s ? Array.from(s).sort() : []; });
const scene = (p) => p.evaluate(() => { let n = 0, vis = 0; APP.scene.traverse((m) => { n++; if (m.visible) vis++; }); return n + '/' + vis + '/' + !!APP.xrayOn; });
const tap = async (h, i) => { const from = h.cons.length, l = h.page.locator('[data-w-row="' + i + '"] > span').nth(1); await l.scrollIntoViewIfNeeded(); await l.click(); for (let k = 0; k < (REAL ? 600 : 100) && !h.cons.slice(from).some((t) => /§JOINT_SELECT "/.test(t)); k++) await sleep(100); await sleep(REAL ? 1500 : 900); return h.cons.slice(from); };
const SHOW = (t) => REAL ? '' : t;

/** J2 and J3 on one page: rows = the table's, names = guid -> name. */
async function judge(h, rows, names, runs, brk) {
  const p = h.page, by = {}, label = (g) => names[g] || g.substring(0, 10); rows.forEach((r) => { (by[r[5]] = by[r[5]] || []).push(r); }); const rules = Object.keys(RULE).filter((k) => by[k]), before = await scene(p);
  h.ok('J2 the layer is reached', await toAxis(p, 'joint')); h.ok('J2 its name holds the table\'s count', (await axis(p)).name === 'Joints found (' + rows.length + ')', (await axis(p)).name);
  const t0 = await tree(p), heads = t0.filter((r) => r.top);
  h.ok('J2 a group for each rule, with its count', JSON.stringify(heads.map((r) => r.text + ' ' + r.badge)) === JSON.stringify(rules.map((k) => RULE[k] + ' · ' + joints(by[k].length))), heads.map((r) => r.text + ' ' + r.badge).join(' | '));
  h.ok('J2 every joint is a row of its group', JSON.stringify(t0.filter((r) => !r.top).map((r) => [r.in0, r.text, r.badge])) === JSON.stringify(rules.flatMap((k) => by[k].map((r) => [RULE[k], label(r[2]) + ' ↔ ' + label(r[4]), '· ' + mm(r[6])]))), 'rows=' + t0.filter((r) => !r.top).length);
  const words = () => p.evaluate(() => { const n = document.getElementById('find-joint-note'); return n ? (n.children.length ? Array.from(n.children).map((c) => c.textContent) : [n.textContent]) : []; }), conf = (by.confirmed || []).length, first = (await words())[0] || '';
  h.ok('J2 the note says what a joint is, and how many were found and how many confirmed', first === 'A joint is where two tray parts connect. It is not a cable and not a part of its own. The walk found ' + (rows.length - conf) + ' that the model does not state.' + (conf ? ' Confirmed by a person: ' + conf + '.' : '') + ' Pick one to go to it.', first);
  const line = h.cons.filter((t) => t.startsWith('§JOINT_READ ')).pop() || ''; h.ok('J2 §JOINT_READ', line === '§JOINT_READ joints=' + rows.length + ' by=' + rules.map((k) => k + ':' + by[k].length).join(','), line);
  for (const k of rules) { const want = Array.from(new Set(by[k].flatMap((r) => [r[2], r[4]]))).sort(), said = await tap(h, heads.find((r) => r.text === RULE[k]).i), got = await lit(p), L = said.filter((t) => /§JOINT_SELECT "/.test(t)).pop() || '', drawn = want.filter((g) => names[g]).length, solid = +(/ solid=(\d+)/.exec(L) || [])[1];
    h.ok('J3 group ' + k + ': the two parts of each of its joints are lit, no other', JSON.stringify(got) === JSON.stringify(want) && (REAL ? solid > 0 && solid <= drawn : solid === drawn) && said.some((t) => t === '§JOINT_GROUP rule=' + k + ' joints=' + by[k].length + ' parts=' + want.length), 'parts=' + got.length + ' of ' + want.length + ' drawn=' + solid); if (brk) break; }
  const picks = []; rules.forEach((k) => { const n = REAL ? Math.min(+(process.env.JF_PICKS || 2), by[k].length) : by[k].length; for (let i = 0; i < n; i++) picks.push([k, Math.floor(i * by[k].length / n)]); });
  for (const [k, i] of brk ? picks.slice(0, 1) : picks) { const r = by[k][i], head = heads.find((x) => x.text === RULE[k]), at = head.i + 1 + i;
    if (await p.evaluate((n) => { const a = document.querySelector('[data-w-row="' + n + '"]').children[0]; return a.textContent === '▸'; }, head.i)) { await p.locator('[data-w-row="' + head.i + '"] > span').first().click(); await sleep(150); }
    const said = await tap(h, at), got = await lit(p), cam = await p.evaluate(([x, y, z]) => { const c = APP.ifc2three(x, y, z), t = APP.controls.target; return { off: Math.hypot(t.x - c.x, t.y - c.y, t.z - c.z), away: APP.camera.position.distanceTo(t) }; }, r.slice(7)), w = await words();
    h.ok('J3 joint ' + r[0] + ' (' + k + '): the camera looks at its place', cam.off <= TOL_M, 'off=' + cam.off.toFixed(4) + ' m (at most ' + TOL_M + ') from ' + cam.away.toFixed(1) + ' m'); h.ok('J3 joint ' + r[0] + ': its two parts are lit', JSON.stringify(got) === JSON.stringify(Array.from(new Set([r[2], r[4]])).sort()));
    h.ok('J3 joint ' + r[0] + ': it says its rule and distance', JSON.stringify(w) === JSON.stringify([label(r[2]) + ' ↔ ' + label(r[4]), RULE[k] + '. Distance: ' + mm(r[6]) + '.', 'The model does not state this joint.']) && said.some((t) => t.startsWith('§JOINT_PICK seq=' + r[0] + ' rule=' + k + ' distance_m=' + r[6] + ' ')), SHOW(w.slice(1).join(' '))); }
  if (brk) return;
  await toAxis(p, 'disc'); await sleep(400); h.ok('J3 the layer left: the scene as it was', (await scene(p)) === before, (await scene(p)) + ' was ' + before);
  const cab = (await tree(p)).find((r) => r.text === 'Cabling'); h.ok('J4 the Cabling discipline counts the cables, no joint', !!cab && cab.badge === '(' + runs + ')', cab && cab.badge);
}
/** Every axis of a page, its name and its rows, for the files without joints. */
const faces = async (h) => { const out = []; for (let i = 0; i < 8; i++) { const a = await axis(h.page); if (out.some((x) => x[0] === a.key)) break; out.push([a.key, a.name, (await h.page.evaluate(() => document.getElementById('find-tree').innerHTML)).replace(/ data-w-row="\d+"/g, '')]); await turn(h.page); } return out; };

(async () => {
  let SQL, chromium; try { SQL = await require(P.nodeModule('sql.js'))(); chromium = require(P.nodeModule('playwright')).chromium; } catch (e) { say(e.message); end('INCONCLUSIVE'); }
  const ok = (label, v, d) => { if (v) pass++; else fail++; say('  ' + (v ? 'PASS ' : 'FAIL ') + label + (d ? ' — ' + d : '')); }, M = load('common/cabling_model.js'), E = load('modeller/cable_elements.js', null, { CablingModel: M });
  const bytes = REAL ? fs.readFileSync(P.need(REAL)) : (() => { const d = new SQL.Database(require('../../common/tests/cabling_fixture.js').build(SQL).bytes); addLaid(d); const b = d.export(); d.close(); return b; })();
  const open = () => new SQL.Database(Uint8Array.from(bytes));      // a copy each: sql.js writes into the array it was given
  const db = open(), x = walked(M, db), laid = REAL ? null : LAID; save(M, E, db, x); const rows = kept(db), runs = x.m.runs.length, by = {}; rows.forEach((r) => { by[r[5]] = (by[r[5]] || 0) + 1; });
  say('§W_JOINT_FIND_SAVED joined=' + x.w.joined.length + ' confirmed=' + x.w.confirmed.length + ' rows=' + rows.length + ' by=' + JSON.stringify(by) + ' stated by the model=' + x.m.joints.length + ' cables=' + runs);
  if (population(rows) === 'INCONCLUSIVE') { unsure++; say('  INCONCLUSIVE J5 this file has no found joint: nothing is judged'); return end('INCONCLUSIVE'); }
  const bad = j1(db, x, laid); ok('J1 one row a joint, by value, its ends of its parts, its place at its end' + (laid ? ', the ten laid by hand as they were laid' : ''), !bad.length, bad.length + ' wrong' + SHOW(bad.length ? ': ' + bad.slice(0, 3).join('; ') : ''));
  const one = JSON.stringify(rows), was = others(db); save(M, E, db, x); ok('J1 saved again: replaced, nothing twice', JSON.stringify(kept(db)) === one && others(db) === was);
  const without = open(); save(M, E, without, x, Object.assign({}, x.w, { joined: [], confirmed: [] })); ok('J4 nothing but joints_found differs from a file saved without them: no element, no length, no step', others(without) === was && kept(without).length === 0);
  ok('J5 a file without found joints is not judged', population(kept(without)) === 'INCONCLUSIVE' && population(rows) === 'JUDGE');
  const use = cp.execFileSync('grep', ['-rlw', '--include=*.js', '--include=*.html', '--exclude-dir=tests', '--exclude-dir=node_modules', 'joints_found', ...['common', 'viewer', 'modeller', 'erp', 'capex'].map((d) => P.ootb(d))], { encoding: 'utf8' }).trim().split('\n').map((f) => path.relative(P.ootb(), f)).filter((f) => !/app_surface/.test(f)).sort();
  ok('J4 only the writer, Find and the phone\'s way (its metres, W-CABLE-PHONE) know the table: no cost, no order reads it', use.join() === 'common/cable_way.js,common/cabling_model.js,viewer/nf_tree_lens.js,viewer/nf_trees.js', use.join(' '));
  if (!REAL) for (const [n, file, swap, tag] of [['nowrite', 'common/cabling_model.js', ["DictSave.insert(db, 'joints_found'", "(function () {})(db, 'joints_found'"], 'J1'], ['hardware', 'common/cabling_model.js', ["DictSave.insert(db, 'joints_found'", "DictSave.insert(db, 'elements_meta', { guid: 'joint' + i, ifc_class: 'IfcBuildingElementProxy', discipline: 'MEP' }); DictSave.insert(db, 'joints_found'"], 'J4']]) {
    const d = open(), B = load(file, swap); save(B, E, d, x); const hit = tag === 'J1' ? j1(d, x, laid).length > 0 : others(d) !== was; ok('RED ' + n + ' is caught by ' + tag, hit); d.close(); }
  const names = {}; q(db, 'SELECT guid, element_name FROM elements_meta WHERE element_name IS NOT NULL').forEach((r) => { names[r[0]] = r[1]; });
  const put = (name, d) => { const f = path.join(TMP, name); fs.writeFileSync(f, Buffer.from(d.export())); d.close(); return f; }, file = put('Joints.db', db), bare = (() => { const d = new SQL.Database(without.export()); d.run('DROP TABLE joints_found'); fs.mkdirSync(path.join(TMP, 'bare')); return put('bare/Trays.db', d); })(); fs.mkdirSync(path.join(TMP, 'empty')); const empty = put('empty/Trays.db', without);
  const env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS; const browser = await chromium.launch({ headless: true, env, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const cannot = (n, h) => { if (h.cannot || !h.judged) { unsure++; say('  INCONCLUSIVE ' + n + ' — ' + (h.cannot || 'judged nothing')); } };
  cannot('the file with joints', await session(browser, 'joints', file, null, (h) => judge(h, rows, names, runs)));
  if (!REAL) {
    // the loader prints the names of all tables of any file (§CENTRES_QUERY): an empty table is named there as every table is
    let f0 = null; const none = async (h) => { const f = await faces(h); h.ok('J2 no rows: no such layer, no word of it in the log', f.length >= 3 && !f.some((a) => a[0] === 'joint' || /Joint/.test(a[1])) && !h.cons.some((t) => /§JOINT_|joints_found/.test(t) && !t.startsWith('§CENTRES_QUERY ')), f.map((a) => a[1]).join(' ⇄ ')); if (f0) h.ok('J2 an empty table shows what no table shows, to the letter', JSON.stringify(f) === JSON.stringify(f0), 'axes=' + f.length); f0 = f; };
    cannot('no table', await session(browser, 'no table', bare, null, none)); cannot('empty table', await session(browser, 'empty table', empty, null, none));
    for (const b of Object.keys(BREAKS)) { const h = await session(browser, 'RED ' + b, file, b, (h) => judge(h, rows, names, runs, b)); if (h.cannot) cannot('RED ' + b, h); else ok('RED ' + b + ' is caught by ' + BREAKS[b][3], h.failed.some((l) => l.startsWith(BREAKS[b][3])), 'failed: ' + (h.failed.join('; ') || 'nothing')); }
  }
  await browser.close(); end(fail ? 'FAIL' : unsure || !pass ? 'INCONCLUSIVE' : 'PASS');
})().catch((e) => { const s = String(e && e.stack || e).split('\n'); say('  ERROR ' + s[0].slice(0, 200) + ' ' + (s.find((l) => l.includes('witness_joint_find')) || '').trim()); end('INCONCLUSIVE'); });      // two lines at most: a browser's own log may hold a real file's names
