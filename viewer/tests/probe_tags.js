// ⚠ DO NOT REMOVE — PROBE P-TAGS (prompts/NLP_GUIDED_CATEGORIES.md "Item 3b"). READ viewer/tests/probe_tags.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: W-TAGS judges the patch on a temp copy and the lit selection as a pure function. This judges that the REAL HHS page applies the patch at load (the self-heal loader),
//   draws the tags, loads the lit module only when walking, and outlines a tag in front of the walker with the usual yellow box — and not one behind.
// SIMULATED (said): nothing but the walker's pose (APP.walkRecalibrate places the walk camera; no compass). Headless Chromium, SOFTWARE GL only, service worker blocked, never headed, never the GPU.
//   G1 the patch applied: §PATCH_APPLY HHS…, the BIMTAG_* rows through APP.dbQuery == the IfcDoor count minus the doors the page hides as duplicates · G2 the tags are drawn: a tag is drawn (its guid among APP.guidMap's values) exactly when its door
//      is drawn, as instances of the ONE marker shape (24 vertices per marker mesh, §TAGS_VERTS page) · G3 walk mode on -> §LAZY name=taglit + §TAG_LIT ready tags=133 · G4 the walker 1.5 m in front of a door's tag, facing it -> §TAG_LIT on= holds that tag, every lit outline
//      is drawn with APP._bboxMaterial, <= 3 lit · G5 the same spot turned 180 deg -> that tag is no longer lit
//   MUT litBehind (served tag_lit.js: inView ignored) -> G5 FAILS
// RUN: node viewer/tests/probe_tags.js   VERDICT: §P-TAGS checks=<n> fail=<n> red=<k>/1 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(__dirname, 'probe_tags.log'), out = [];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.sql': 'application/sql', '.mjs': 'text/javascript' };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const DBF = 'HHS_Office_Federated_extracted.db', HHS = (() => { const a = path.join(ROOT, 'buildings', DBF); return fs.existsSync(a) && fs.statSync(a).size > 4096 ? a : path.join(os.homedir(), 'bim-ootb/buildings', DBF); })();
const nDoors = +cp.execFileSync('sqlite3', ['-readonly', HHS, "SELECT count(*) FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcDoor' AND t.center_x IS NOT NULL"], { encoding: 'utf8' }).trim();
let MUT = null;
const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p === '/' ? '/viewer/viewer.html' : p), (e, buf) => { if (e) { res.writeHead(404); res.end('404 ' + p); return; }
  let body = buf;
  if (MUT === 'litBehind' && p === '/viewer/tag_lit.js') { const t = buf.toString('utf8'), a = "if (mut !== 'litBehind' && !inView(t)) continue;"; if (t.indexOf(a) < 0) throw new Error('mutant litBehind not found'); body = Buffer.from(t.replace(a, '/* mutant litBehind */')); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body); }); });

async function run(br, base) {
  const ctx = await br.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' }), pg = await ctx.newPage(), logs = [];
  pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.goto(base + '/viewer/viewer.html?db=../buildings/' + DBF, { waitUntil: 'domcontentloaded', timeout: 300000 });
  let ready = false; for (let i = 0; i < 1200 && !ready; i++) { await sleep(500); ready = await pg.evaluate(() => !!(window.APP && APP.db && APP.dbQuery && APP.streaming === false && APP.guidMap && Object.keys(APP.guidMap).length > 0)).catch(() => false); }
  const R = { ready }; if (!ready) { await ctx.close(); return R; }
  await sleep(2000);
  R.dupDoors = logs.filter(l => /^§DUP_SHELL_PAIR .* cls=IfcDoor .*verdict=(hidden|chain)/.test(l)).length;
  R.patch = logs.find(l => /§PATCH_APPLY HHS_Office_Federated_extracted\.db applied/.test(l)) || null;
  R.g = await pg.evaluate(() => {
    const A = APP, tags = A.dbQuery("SELECT p.guid, p.value FROM element_pset_common p WHERE p.guid GLOB 'BIMTAG_*' AND p.pset = 'BIMOOTB_Tag' AND p.name = 'Marks'"), drawn = new Set(Object.values(A.guidMap).map(String));
    const tagDrawn = tags.filter(r => drawn.has(r[0])).length, doorDrawn = tags.filter(r => drawn.has(r[1])).length, doorNoTag = tags.filter(r => drawn.has(r[1]) && !drawn.has(r[0])).map(r => r[1]).slice(0, 3);
    let verts = 0, meshes = 0, inst = 0; A.scene.traverse(o => { if (!o.isMesh || !o.userData || o.userData.hash !== 'BIMTAG_MARKER_150') return; meshes++; inst += o.isInstancedMesh ? o.count : 1; const pa = o.geometry && o.geometry.attributes && o.geometry.attributes.position; if (pa) verts += pa.count; });
    return { n: tags.length, tagDrawn, doorDrawn, doorNoTag, verts, meshes, inst };
  });
  S('§TAGS_VERTS page tags=' + R.g.n + ' drawn=' + R.g.tagDrawn + ' marker meshes=' + R.g.meshes + ' instances=' + R.g.inst + ' verts=' + R.g.verts + ' (the scene meshes whose userData.hash is the ONE marker shape)');
  // walk mode on (the real entry), then the walker in front of a Level 1 door's tag
  let n = logs.length;
  R.walk = await pg.evaluate(() => { try { APP.setWalkAnchor(); return !!APP.walkModeActive; } catch (e) { return 'err ' + e.message; } });
  for (let i = 0; i < 360 && !logs.slice(n).some(l => /^§TAG_LIT (ready|none)/.test(l)); i++) await sleep(250);
  R.lazy = logs.slice(n).find(l => /^§LAZY name=taglit /.test(l)) || null; R.readyLine = logs.slice(n).find(l => /^§TAG_LIT (ready|none)/.test(l)) || null;
  R.pick = await pg.evaluate(() => { const r = APP.dbQuery("SELECT t.guid, t.center_x, t.center_y, t.center_z, d.center_x, d.center_y, d.center_z, d.bbox_z, p.value FROM element_transforms t JOIN element_pset_common p ON p.guid = t.guid AND p.pset = 'BIMOOTB_Tag' AND p.name = 'Marks' JOIN element_transforms d ON d.guid = p.value JOIN elements_meta m ON m.guid = p.value WHERE t.guid GLOB 'BIMTAG_NFC_*' AND m.storey = 'Level 1' ORDER BY t.guid LIMIT 1"); return r.length ? r[0] : null; });
  if (!R.pick) { R.err = 'no Level 1 door tag'; await ctx.close(); return R; }
  const [tg, tx, ty, tz, dx, dy, dz, dbz] = R.pick, nx0 = tx - dx, ny0 = ty - dy, nl = Math.hypot(nx0, ny0), nx = nx0 / nl, ny = ny0 / nl, px = tx + nx * 1.5, py = ty + ny * 1.5, floorZ = dz - dbz / 2;
  const face = Math.atan2(-nx, -ny) * 180 / Math.PI;
  const at = async deg => { await pg.evaluate(o => APP.walkRecalibrate({ x: o.x, y: o.y, z: o.z, facingDeg: o.f, door: 'probe', why: 'probe' }), { x: px, y: py, z: floorZ, f: deg }); await pg.evaluate(() => APP.tagLitTick()); await sleep(400);
    return pg.evaluate(g => ({ lit: APP.tagLitNow(), mats: APP._tagLitPool.filter(o => o.visible).map(o => o.material === APP._bboxMaterial), depthTest: APP._bboxMaterial.depthTest, has: APP.tagLitNow().indexOf(g) >= 0 }), tg); };
  n = logs.length; R.front = await at(face); R.frontLine = logs.slice(n).find(l => /^§TAG_LIT on=/.test(l)) || null;
  n = logs.length; R.back = await at(face + 180); R.backLine = logs.slice(n).find(l => /^§TAG_LIT on=/.test(l)) || null;
  R.pose = { px: +px.toFixed(2), py: +py.toFixed(2), floorZ: +floorZ.toFixed(2), face: +face.toFixed(1), tag: tg };
  R.errs = logs.filter(l => /^PAGEERR/.test(l)).slice(0, 3);
  await ctx.close(); S('§P_TAGS ' + JSON.stringify(R)); return R;
}
const g5 = R => !!(R.ready && !R.err && R.back && !R.back.has);

(async () => {
  let checks = 0, fail = 0, red = 0, inc = []; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const srv = await new Promise(r => server.listen(0, '127.0.0.1', () => r(server))), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'] });
  try {
    const R = await run(br, base);
    if (!R.ready) { inc.push('all'); S('INCONCLUSIVE the HHS page did not become ready'); }
    else {
      ck('G1', !!R.patch && nDoors > 0 && R.g.n === nDoors - R.dupDoors, R.patch + ' · BIMTAG rows=' + R.g.n + ' == doors (sqlite3, this process) ' + nDoors + ' - the doors the page itself hides as duplicates (§DUP_SHELL_PAIR cls=IfcDoor hidden|chain) ' + R.dupDoors);
      ck('G2', R.g.tagDrawn > 0 && R.g.tagDrawn === R.g.doorDrawn && !R.g.doorNoTag.length && R.g.meshes >= 1 && R.g.verts === 24 * R.g.meshes, 'tags drawn (in APP.guidMap) ' + R.g.tagDrawn + '/' + R.g.n + ' == their doors drawn ' + R.g.doorDrawn + ' (a door drawn without its tag: ' + JSON.stringify(R.g.doorNoTag) + ') · marker meshes=' + R.g.meshes + ' instances=' + R.g.inst + ' verts=' + R.g.verts + ' (24 per shared shape)');
      ck('G3', R.walk === true && !!R.lazy && new RegExp('^§TAG_LIT ready tags=' + R.g.n + ' ').test(R.readyLine || ''), 'walk=' + R.walk + ' · ' + R.lazy + ' · ' + R.readyLine);
      if (R.err) { inc.push('G4', 'G5'); S('INCONCLUSIVE G4/G5 ' + R.err); }
      else {
        ck('G4', R.front.has && R.front.lit.length <= 3 && R.front.mats.length === R.front.lit.length && R.front.mats.every(Boolean) && R.front.depthTest === false, 'walker ' + JSON.stringify(R.pose) + ' facing the tag -> lit ' + JSON.stringify(R.front.lit) + ' · ' + R.frontLine + ' · outlines drawn with APP._bboxMaterial ' + JSON.stringify(R.front.mats) + ' depthTest=' + R.front.depthTest);
        ck('G5', g5(R), 'turned 180 deg -> lit ' + JSON.stringify(R.back.lit) + ' · ' + R.backLine + ' (the tag must be off)');
      }
      MUT = 'litBehind'; const M = await run(br, base); MUT = null; const c = !!(M.ready && !M.err && !g5(M)); if (c) red++;
      S('RED litBehind G5 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: turned -> lit ' + JSON.stringify(M.back && M.back.lit));
    }
  } catch (e) { S('§WITNESS_ERR ' + String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); fail++; }
  await br.close(); srv.close();
  S('§P-TAGS checks=' + checks + ' fail=' + fail + ' red=' + red + '/1 verdict=' + (fail ? 'FAIL' : !checks || inc.length ? 'INCONCLUSIVE inconclusive=' + inc.join(',') : red < 1 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
