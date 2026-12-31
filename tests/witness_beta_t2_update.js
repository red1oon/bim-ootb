#!/usr/bin/env node
// ⚠ DO NOT REMOVE — WITNESS W-BETA-T2 (bim-compiler prompts/BETA_LANE.md §LIVE-CHECKS; docs/BetaCheckSheet.md row T2, gate B3). Read the log after every run.
// ISSUE it proves or disproves: "Save work, take the next release, open it: it opens as it was" had no check at all.
//   FAIL = after the update a moved wall, an imported model or a created company is gone or different.
// HOW: one browser profile and ONE address (browser storage belongs to an address). The server first serves the files of the OLD release
//   (unpacked from git at OLD_REF into a temporary folder, default the latest vX.Y.Z tag: the release the site itself names), the person saves work in the three apps; then the
//   same address serves the NEW files (LIVE_URL: fetched from the released site as they are; else this tree) and the person opens the work again.
//   Modeller: Duplex, one wall moved by its arrow, Save. Viewer: IFC/SampleHouse_ARC.ifc dropped on the front door. ERP: a company "FirstCo".
// NOT judged: the offline copy's own update (the service worker is bypassed); building data fetched from another address.
// Red control: each row with the "after" value changed must be refused.
// PROVES: modeller/modeller.html, import_own.js, erp/idempiere.html
// Run: LIVE_URL=1 env -u DBUS_SESSION_BUS_ADDRESS node tests/witness_beta_t2_update.js
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), os = require('os');
const { runE2E } = require('../modeller/tests/e2e_harness');
const { Witness } = require('../witness_kit/contract');
const { liveBase, liveVersion } = require('../witness_kit/live');

const ROOT = path.join(__dirname, '..'), LIVE = liveBase(), WAIT = +(process.env.LOAD_MS || 600000);
const git = (a) => cp.execFileSync('git', ['-C', ROOT].concat(a), { maxBuffer: 16 * 1048576 });
const OLD = process.env.OLD_REF || String(git(['tag', '-l', 'v[0-9]*.[0-9]*.[0-9]*', '--sort=-v:refname'])).split('\n')[0].trim();
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.sql': 'text/plain' };
// The old release is unpacked once: read file by file out of git it is served too slowly, and the old Viewer gives up on main.js after 5 s.
const OLD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'beta-t2-old-'));
function unpackOld() {
  const top = String(git(['ls-tree', '--name-only', OLD])).split('\n').filter(n => ['viewer', 'common', 'erp', 'modeller', 'IFC', 'buildings'].includes(n) || /\.(html|js|json|css)$/.test(n));
  cp.execSync('git -C "' + ROOT + '" archive ' + OLD + ' -- ' + top.map(n => '"' + n + '"').join(' ') + " ':(exclude)*/tests/*' | tar -x -C \"" + OLD_DIR + '"', { maxBuffer: 16 * 1048576 });
}
let phase = 'old';
const served = { old: 0, new: 0 }, missing = { old: [], new: [] };
const server = http.createServer(async (q, r) => {
  let p = path.posix.normalize(decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  const now = phase, rel = p.slice(1);
  try {
    let body;
    if (now === 'old') body = fs.readFileSync(path.join(OLD_DIR, rel));
    else if (LIVE) { const x = await fetch(LIVE + rel.split('/').map(encodeURIComponent).join('/'), { cache: 'no-store' }); if (!x.ok) throw new Error('http ' + x.status); body = Buffer.from(await x.arrayBuffer()); }
    else body = fs.readFileSync(path.join(ROOT, rel));
    served[now]++;
    // no-store: the HTTP cache must never hand an old file to the new phase
    r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(body);
  } catch (e) { missing[now].push(rel); r.writeHead(404); r.end(); }
});

(async () => {
  if (!OLD) { console.log('§BETA_T2 verdict=INCONCLUSIVE no release tag to take as the old version'); process.exit(2); }
  unpackOld();
  process.on('exit', () => fs.rmSync(OLD_DIR, { recursive: true, force: true }));
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  let site = ' new=local', versioned = true;
  if (LIVE) { const v = await liveVersion(LIVE, 'modeller'); console.log(v.line); site = ' new=live cache=' + v.cache + ' commit=' + v.sha; versioned = v.ok; }
  const oldCommit = String(git(['rev-parse', '--short', OLD + '^{commit}'])).trim();
  console.log('§T2_OLD ref=' + OLD + ' commit=' + oldCommit + ' served at ' + base);
  const rows = [];
  let harness = '';

  await runE2E('W-BETA-T2', async (t) => {
    const pg = t.pg;
    await pg.setBypassServiceWorker(true);
    pg.on('dialog', d => { console.log('  §T2_DIALOG ' + d.message().slice(0, 160)); d.accept(); });
    const meshes = () => pg.evaluate(() => (window.Bonsai && window.Bonsai.group() ? window.Bonsai.group().children.filter(o => o.isMesh).length : 0));
    const until = async (what, fn) => { const t0 = Date.now(); while (!(await fn())) { if (Date.now() - t0 > WAIT) throw new Error('waited too long for ' + what); await t.sleep(1000); } };
    const count = (p, sql) => p.evaluate(s => Number((window.__idmpDb || window.APP.db).exec(s)[0].values[0][0]), sql);
    const viewerDone = async (p) => until('the Viewer to say DONE', () => p.evaluate(() => /^DONE — /.test((window.APP && window.APP.status && window.APP.status.textContent) || '')).catch(() => false));

    // ───────── OLD release: save work ─────────
    await t.open('Duplex');
    await until('the house', async () => (await meshes()) > 0);
    const walls = await pg.evaluate(() => { const by = new Map(window.Bonsai.oplog._geomOps().map(o => [o.id, o]));
      return window.__e2e.candidates().map(c => c.fid).filter(f => { const P = (by.get(f) || {}).parameters; return P && /Wall/i.test(P.ifc_class || '') &&
        window.SdgCascade.ridersFor([f], window.__arcGuidByFid, window.__arcFidByGuid, window.swXEdges.fills, new Set([f])).length === 0; }); });
    let fid = null, c0 = null;
    for (const wf of walls) {
      const pt = await pg.evaluate(f => window.__e2e.clickPointFor(f), wf); if (!pt) continue;
      await pg.mouse.move(pt[0], pt[1]); await t.sleep(60); await pg.mouse.click(pt[0], pt[1]); await t.sleep(300);
      const s = await pg.evaluate(() => Array.from(window.Bonsai._selSet || []));
      if (s.length === 1 && s[0] === wf) { await t.flySettle(); fid = wf; c0 = await t.centre(wf); break; }
    }
    if (fid == null) throw new Error('no wall could be clicked in the old release');
    await pg.click('#b-move'); await t.sleep(900);
    const handle = await pg.evaluate(() => { const gz = window.A.scene.getObjectByName('MoveGizmo'); let h = null; if (gz) gz.traverse(o => { if (o.userData && o.userData.moveAxis === 'x' && !h) h = o; });
      if (!h) return null; const w = new window.THREE.Vector3(); h.getWorldPosition(w); return [w.x, w.y, w.z]; });
    if (!handle) throw new Error('no move arrow in the old release');
    const pts = []; for (let i = 0; i <= 8; i++) pts.push(await t.proj(handle[0] + 0.5 * i / 8, handle[1], handle[2]));
    await pg.mouse.move(pts[0][0], pts[0][1]); await t.sleep(80); await pg.mouse.down();
    for (const p of pts.slice(1)) { await pg.mouse.move(p[0], p[1], { steps: 3 }); await t.sleep(40); }
    await pg.mouse.up();
    let c1 = null; await until('the wall to move', async () => { c1 = await t.centre(fid); return !!c1 && Math.abs(c1[0] - c0[0]) > 0.05; });
    if (await pg.evaluate(() => !!window.ToolRail && window.ToolRail.open !== 'file')) { await pg.click('#bar button[data-head="file"]'); await t.sleep(400); }
    await pg.click('#b-save');
    await until('§SAVE_SNAPSHOT', async () => t.slog.some(l => /^§SAVE_SNAPSHOT/.test(l)));
    const saved = await t.oplog();
    const dims = () => pg.evaluate(() => window.Bonsai.group().children.filter(o => o.isMesh).length);
    const modBefore = { cur: saved.cur, len: saved.len, meshes: await dims(), x: +c1[0].toFixed(3) };
    console.log('§T2_SAVED app=modeller fid=' + fid + ' moved=' + (c1[0] - c0[0]).toFixed(3) + ' ' + JSON.stringify(modBefore) + ' ' + t.slog.filter(l => /^§SAVE_SNAPSHOT/.test(l)).pop().slice(0, 140));

    await pg.goto(base + 'index.html#buildings', { waitUntil: 'load', timeout: 120000 });
    await pg.waitForSelector('#hub.active #m-import-zone', { visible: true, timeout: 60000 });
    const zone = await pg.$('#m-import-zone'); await zone.evaluate(e => e.scrollIntoView({ block: 'center' }));
    const box = await zone.boundingBox(), cdp = await pg.target().createCDPSession();
    const data = { items: [], files: [path.join(ROOT, 'IFC', 'SampleHouse_ARC.ifc')], dragOperationsMask: 1 };
    const popup = new Promise((ok, no) => { const tm = setTimeout(() => no(new Error('the old front door opened no Viewer')), WAIT); pg.once('popup', p => { clearTimeout(tm); ok(p); }); });
    for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.send('Input.dispatchDragEvent', { type, x: box.x + box.width / 2, y: box.y + box.height / 2, data });
    const viewer = await popup; await viewerDone(viewer);
    const viewerUrl = viewer.url(), viewBefore = await count(viewer, 'SELECT COUNT(*) FROM elements_meta');
    console.log('§T2_SAVED app=viewer elements=' + viewBefore + ' url=' + viewerUrl.replace(base, ''));
    await viewer.close();

    const erp = base + 'erp/idempiere.html';
    const tenants = () => pg.$$eval('#idmp-login-clients .nm', e => e.map(x => x.textContent.trim()));
    const company = () => count(pg, "SELECT COUNT(*) FROM C_ElementValue WHERE AD_Client_ID=(SELECT AD_Client_ID FROM AD_Client WHERE Name='FirstCo')");
    await pg.goto(erp, { waitUntil: 'load', timeout: 120000 });
    await pg.waitForSelector('#idmp-login-clients .nm', { timeout: WAIT }); await t.sleep(1200);
    const signIn = async (sel) => { await pg.evaluate(s => Array.from(document.querySelectorAll(s + ' .idmp-login-user')).find(x => x.querySelector('.nm').textContent.trim() === 'System').click(), sel); await t.sleep(700); };
    await signIn('#idmp-login-clients'); await signIn('#idmp-login-users'); await pg.click('#idmp-login-ok'); await t.sleep(1500);
    await pg.click('#idmp-search'); await pg.keyboard.type('tenant setup', { delay: 20 }); await t.sleep(900);
    await pg.evaluate(() => Array.from(document.querySelectorAll('#idmp-gpop .gs-row')).find(x => x.querySelector('.nm').innerText.trim() === 'Initial Tenant Setup').querySelector('.nm').click());
    await pg.waitForSelector('[data-genesis-create]', { timeout: 60000 });
    // both boxes come filled (AcmeCo, jdoe): empty them first, or the company is born under a joined name and the row judges nothing
    for (const [sel, v] of [['[data-genesis-name]', 'FirstCo'], ['[data-genesis-admin]', 'owner']]) { await pg.click(sel, { clickCount: 3 }); await pg.type(sel, v); if (await pg.$eval(sel, e => e.value) !== v) throw new Error('the company form did not take ' + v); }
    await pg.click('[data-genesis-create]');
    await pg.waitForSelector('[data-genesis-enter]', { timeout: WAIT }); await t.sleep(3000);
    const erpBefore = await company();
    if (!(erpBefore > 0)) throw new Error('the company was not created in the old release (accounts=' + erpBefore + '): nothing to look for after the update');
    console.log('§T2_SAVED app=erp company=FirstCo accounts=' + erpBefore);

    // ───────── the update ─────────
    phase = 'new';
    console.log('§T2_UPDATE old files served=' + served.old + ' now serving ' + (LIVE ? 'the released site' : 'this tree'));

    await pg.goto(base + 'modeller/modeller.html', { waitUntil: 'load', timeout: 120000 });
    await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: WAIT });
    await t.sleep(8000);
    const byItself = await meshes();
    if (!byItself) await t.open('Duplex');
    let after = null, x = null;
    await until('the house after the update', async () => (await meshes()) > 0);
    await t.sleep(3000);
    after = await t.oplog();
    x = await pg.evaluate(f => { const m = window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f); if (!m) return null; return +new window.THREE.Box3().setFromObject(m).getCenter(new window.THREE.Vector3()).x.toFixed(3); }, fid);
    const modAfter = { cur: after.cur, len: after.len, meshes: await meshes(), x };
    console.log('§T2_OPENED app=modeller reopenedByItself=' + (byItself > 0) + ' ' + JSON.stringify(modAfter));
    rows.push({ app: 'modeller', before: JSON.stringify(modBefore), after: JSON.stringify(modAfter) });

    await pg.goto(viewerUrl, { waitUntil: 'load', timeout: 120000 });
    await viewerDone(pg);
    const viewAfter = await count(pg, 'SELECT COUNT(*) FROM elements_meta');
    console.log('§T2_OPENED app=viewer elements=' + viewAfter);
    rows.push({ app: 'viewer', before: String(viewBefore), after: String(viewAfter) });

    await pg.goto(erp, { waitUntil: 'load', timeout: 120000 });
    await pg.waitForSelector('#idmp-login-clients .nm', { timeout: WAIT }); await t.sleep(4000);
    const listed = (await tenants()).includes('FirstCo'), erpAfter = listed ? await company() : 0;
    console.log('§T2_OPENED app=erp listed=' + listed + ' accounts=' + erpAfter);
    rows.push({ app: 'erp', before: 'listed=true accounts=' + erpBefore, after: 'listed=' + listed + ' accounts=' + erpAfter });
  }, { width: 1200, height: 850, url: base + 'modeller/modeller.html', noExit: true, protocolTimeout: WAIT }).then(r => { if (r.fail) harness = 'the harness saw a page error or a fatal step'; });

  console.log('§T2_SERVED old=' + served.old + ' new=' + served.new + ' absentOld=' + JSON.stringify([...new Set(missing.old)].slice(0, 6)) + ' absentNew=' + JSON.stringify([...new Set(missing.new)].slice(0, 6)));
  let res = null;
  if (rows.length) res = Witness('BETA_T2')
    .population(() => rows)
    .schema({ type: 'object', required: ['app', 'before', 'after'], properties: { app: { enum: ['modeller', 'viewer', 'erp'] } } })
    .invariant('every saved work opens as it was', rs => rs.every(r => r.after === r.before))
    .redControl(rs => rs.map(r => Object.assign({}, r, { after: r.after + ' changed' })))
    .run();
  const differ = rows.filter(r => r.after !== r.before).map(r => r.app);
  const v = differ.length ? 'FAIL' : (!res || res.fail || rows.length < 3 || !served.old || !served.new || !versioned || harness) ? 'INCONCLUSIVE' : 'PASS';
  console.log('§BETA_T2 verdict=' + v + ' old=' + OLD + site + ' judged=' + rows.length + '/3 differ=' + (differ.join(',') || 'none') + (harness ? ' note="' + harness + '"' : ''));
  server.closeAllConnections(); server.close();
  process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2);
})();
