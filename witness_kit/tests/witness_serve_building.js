#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-SERVE-BUILDING (bim-compiler prompts/JASAD_ROADMAP.md letter T, T3; bim-ootb #4319). Read the log after every run: exit code is not evidence.
// Verdict line: §SERVE_BUILDING_W kit= count= page= verdict=PASS|FAIL. page=NOT-JUDGED without --page: this witness then claims nothing about the viewer's own loader.
// PROVES: witness_kit/serve.js T3, scripts/count_serve_alias.js T3
// ISSUE THIS PROVES OR DISPROVES: "a witness of the Duplex judged a page without the Duplex's patch, and nothing said so".
// HOW: (kit) a planted tree with one patched and one bare database, asked over HTTP; the bytes are compared with the files on disk. (count) planted test files, one per shape; and
//   the real tree against a plain text search for the commonest shape. (page, only with --page) ONE headless load (software drawing, no GPU) of the viewer on the real Duplex.
// RED CONTROLS: an alias that says nothing about the patch throws; an alias with patch:false gets 404 for it; on the page, the viewer's own loader asked for the alias prints
//   §PATCH_NONE where the real name prints §PATCH_APPLY.
// Command: node witness_kit/tests/witness_serve_building.js [--page] [--db <a patched building>]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), paths = require('../paths.js'), K = require('../serve.js'), C = require(path.join(ROOT, 'scripts', 'count_serve_alias.js'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_serve_')); let fail = 0, n = 0; const ck = (what, ok) => { n++; if (!ok) fail++; console.log('  ' + (ok ? 'PASS ' : 'FAIL ') + what); return !!ok; };
const get = url => new Promise((ok, no) => http.get(url, r => { const b = []; r.on('data', d => b.push(d)); r.on('end', () => ok({ status: r.statusCode, body: Buffer.concat(b) })); }).on('error', no));
const thrown = async f => { try { const s = await f(); await s.close(); return ''; } catch (e) { return e.message; } };
(async () => {
  // (kit)
  const root = path.join(tmp, 'tree'), P = path.join(root, 'buildings', 'patches'), db = path.join(tmp, 'Planted_extracted.db'), bare = path.join(tmp, 'Bare.db'), log = [], o = x => Object.assign({ root, log: l => log.push(l) }, x);
  fs.mkdirSync(P, { recursive: true }); fs.writeFileSync(db, Buffer.alloc(300, 7)); fs.writeFileSync(bare, Buffer.alloc(300, 8)); fs.writeFileSync(path.join(root, 'page.html'), 'hello'); fs.writeFileSync(path.join(tmp, 'secret.txt'), 'no');
  fs.writeFileSync(path.join(P, 'Planted_extracted.db.sql'), 'UPDATE a SET b = 1;\n'); fs.writeFileSync(path.join(P, 'Planted_extracted.db.qto.sql'), 'UPDATE c SET d = 1;\n'); fs.writeFileSync(path.join(P, 'Planted_extracted.db.sql.manifest.json'), '{}');
  const sql = fs.readFileSync(path.join(P, 'Planted_extracted.db.sql'));
  let s = await K.serveBuilding(db, o()), a = await get(s.base + s.url), b = await get(s.base + '/buildings/patches/Planted_extracted.db.sql'), h = await get(s.base + '/page.html'), up = await get(s.base + '/..%2fsecret.txt');
  const kit = [ck('its own name: the database and its patch come back byte for byte (' + s.line + ')', s.url === '/buildings/Planted_extracted.db' && a.status === 200 && a.body.equals(fs.readFileSync(db)) && b.status === 200 && b.body.equals(sql) && s.patches.length === 2 && h.body.toString() === 'hello' && s.page('viewer/viewer.html', 'x=1') === s.base + '/viewer/viewer.html?db=/buildings/Planted_extracted.db&x=1'),
    ck('nothing outside the tree is served (status ' + up.status + ')', up.status === 404)]; await s.close();
  s = await K.serveBuilding(db, o({ as: '__w.db', patch: true })); a = await get(s.base + '/buildings/__w.db'); b = await get(s.base + '/buildings/patches/__w.db.sql'); const q = await get(s.base + '/buildings/patches/__w.db.qto.sql'); await s.close();
  kit.push(ck('an alias with patch: true gets both patch files under the alias (' + s.line + ')', a.status === 200 && b.status === 200 && b.body.equals(sql) && q.status === 200));
  s = await K.serveBuilding(db, o({ as: '__w.db', patch: false, why: 'the unpatched file is what is judged' })); b = await get(s.base + '/buildings/patches/__w.db.sql'); await s.close();
  kit.push(ck('red: an alias with patch: false gets 404 for it, and the line says so with the reason (' + s.line + ')', b.status === 404 && /patch=NOT-SERVED why="the unpatched file is what is judged" \(this building has 2: /.test(s.line)));
  const t = [await thrown(() => K.serveBuilding(db, o({ as: '__w.db' }))), await thrown(() => K.serveBuilding(db, o({ as: '__w.db', patch: false }))), await thrown(() => K.serveBuilding(db, o({ patch: false }))), await thrown(() => K.serveBuilding(path.join(tmp, 'none.db'), o()))];
  kit.push(ck('red: an alias that says nothing, or gives no reason, a patch refused under the real name, a missing file: each throws', t.every(Boolean) && /would lose its patch/.test(t[0]) && /would lose its patch/.test(t[1]))); console.log('    ' + t[0]);
  s = await K.serveBuilding(bare, o()); await s.close(); kit.push(ck('a building with no patch says so (' + s.line + ')', /patch=none /.test(s.line)));

  // (count)
  const T = { 'own.js': "const f = u === '/buildings/Planted_extracted.db' ? '/x/Planted_extracted.db' : u;", 'alias.js': "const DB = process.env.D || '/x/Planted_extracted.db'; const f = u === '/buildings/__w.db' ? DB : u;", 'iff.js': "if (u === '/buildings/__w.db') { fs.createReadStream('/x/Bare.db').pipe(r); }",
    'map.js': "serve({ '/buildings/__m.db': path.join(H, 'Planted_extracted.db') });", 'made.js': "const made = build(); const f = u === '/__made.db' ? made : u;", 'mime.js': "const M = { '.db': 'application/octet-stream' };", 'said.js': "serveBuilding('/x/Planted_extracted.db', { as: '__w.db', patch: false, why: 'w' });", 'prose.js': "// u === '/buildings/__w.db' ? DB : x\nconst s = \"u === '/buildings/__w.db' ? 'Planted_extracted.db' : x\";" };
  for (const [f, x] of Object.entries(T)) { fs.mkdirSync(path.join(root, 'viewer', 'tests'), { recursive: true }); fs.writeFileSync(path.join(root, 'viewer', 'tests', f), '// createServer\n' + x + '\n'); }
  const c = C.count(root), kinds = Object.fromEntries(c.rows.map(r => [path.basename(r.File), r.Kind + ' ' + r.Patched])), want = { 'own.js': 'own name N', 'alias.js': 'alias Y', 'iff.js': 'alias N', 'map.js': 'alias Y', 'made.js': 'unresolved N', 'said.js': 'stated Y' };
  const cPlant = ck('planted test files, one per shape: ' + JSON.stringify(kinds), Object.keys(want).every(k => want[k] === kinds[k]) && Object.keys(kinds).length === Object.keys(want).length && c.stats.left === 2);
  const real = C.count(ROOT), grep = cp.spawnSync('git', ['-C', ROOT, 'grep', '-lE', "=== '/buildings/__w\\.db' \\?", '--', '*/tests/*.js', ':!witness_kit/tests/*'], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean), left = new Set(real.rows.filter(r => r.Kind === 'alias' && r.Patched === 'Y').map(r => r.File));
  const cReal = ck('the real tree: every file a text search finds serving /buildings/__w.db (' + grep.length + ') is in the count', grep.length > 0 && grep.every(f => left.has(f)));
  real.rows.filter(r => r.Kind === 'alias' && r.Patched === 'Y').forEach(r => console.log('    left: ' + r.File + ':' + r.Line + ' ' + r.Database + ' as ' + r.ServedAs)); console.log(C.line(real.stats));

  // (page)
  let page = 'NOT-JUDGED';
  if (process.argv.includes('--page')) {
    const di = process.argv.indexOf('--db'), B = di > 0 ? process.argv[di + 1] : paths.input('buildings', 'Duplex_extracted.db'), L = []; let br = null, sv = null, why = '';
    try {
      if (!K.patchesOf(ROOT, path.basename(B)).length) throw new Error('no patch in this tree for ' + path.basename(B));
      sv = await K.serveBuilding(B); const { chromium } = require(paths.nodeModule('playwright'));
      br = await chromium.launch({ args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
      const pg = await (await br.newContext({ serviceWorkers: 'block', viewport: { width: 900, height: 600 } })).newPage(); pg.on('console', m => { const x = m.text(); if (/§PATCH_(APPLY|NONE|APPLY_FAIL)/.test(x)) L.push(x); });
      await pg.goto(sv.page('viewer/viewer.html'), { waitUntil: 'load', timeout: 120000 });
      for (let i = 0; i < 480 && !L.length; i++) await pg.waitForTimeout(500);
      const n0 = L.length; await pg.evaluate(async u => { const r = await fetch(u); await window.APP._applyPendingPatch(await r.arrayBuffer(), '/buildings/__w.db'); }, sv.url);
      const real1 = L.slice(0, n0), alias1 = L.slice(n0); L.forEach(x => console.log('    page: ' + x.slice(0, 200)));
      if (!real1.length) why = 'the page printed no patch line in four minutes';
      else page = ck('page: under its real name the viewer applies the patch; its own loader asked for the alias finds none (red)', real1.some(x => x.includes('§PATCH_APPLY ' + path.basename(B) + ' applied')) && alias1.some(x => x.includes('§PATCH_NONE __w.db (404)'))) ? 'PASS' : 'FAIL';
    } catch (e) { why = String(e && e.message || e).split('\n')[0]; }
    if (br) await br.close(); if (sv) await sv.close();
    if (why) { page = 'INCONCLUSIVE'; console.log('  INCONCLUSIVE the page side: ' + why); }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  const count = cPlant && cReal ? 'PASS' : 'FAIL';
  console.log('§SERVE_BUILDING_W checks=' + n + ' failed=' + fail + ' kit=' + (kit.every(Boolean) ? 'PASS' : 'FAIL') + ' count=' + count + ' page=' + page + ' verdict=' + (fail ? 'FAIL' : page === 'INCONCLUSIVE' ? 'INCONCLUSIVE' : 'PASS') + (page === 'NOT-JUDGED' ? ' (the page side was not asked for: --page)' : ''));
  process.exitCode = fail ? 1 : page === 'INCONCLUSIVE' ? 2 : 0;
})().catch(e => { console.log('§SERVE_BUILDING_W verdict=FAIL threw: ' + (e && e.stack)); process.exitCode = 1; });
