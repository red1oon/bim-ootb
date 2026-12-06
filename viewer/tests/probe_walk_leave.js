// ⚠ DO NOT REMOVE — PROBE P-WALK-LEAVE (the real page) for prompts/NLP_GUIDED_CATEGORIES.md "Augmented Display findings — fix spec", findings 1 and 2. READ ITS OUTPUT (and viewer/tests/probe_walk_leave.log); the exit code is not evidence.
// ISSUES THIS PROVES OR DISPROVES (each check names its issue):
//   F1  leaving walk mode was SILENT: Talk's "Menu" (openFindPanel) dropped the walk and the HUD cue fell back to pose=camera; the Walk button left without asking; a route's stop ended a walk the USER had started.
//       Now: Find opens beside the walk (walk kept, pose=walk, 0 exits); the Walk button asks "Leave walk mode?" (shown; spoken + yes/no gate while Talk listens): "no" stays, "yes" leaves; the finger path asks too.
//   F2  a category said while walking flew the camera to the building overview. Now: the walk camera moves 0.000000 and the cue's target follows the new selection (label + pose=walk); outside walk the zoom is as before.
//   F5  (2026-12-07, owner: "Leave mode confirm question is normal to ask") the Navigate route's OWN private walk (nav.walkOwned, §NAV_WALK_ACTIVATED minimal) ended silently with its route. Now: the user exits of a route (Stop
//       button, Find open, Find close) stop the route at once and ask the SAME gate; "no" keeps the walk (state measured: route off, walk on, a new route starts from the current position, the Walk button still asks); "yes" leaves; a
//       programmatic stopNavigation() (no via) stays raw. W11.  RED silentEnd (the Stop button ends the walk raw) -> W11.
// The real viewer/viewer.html on HHS Office (?hud=1), headless desktop 1400x900, software GL, service worker blocked. Voice = the documented test seam window.__findTalkTest (stub engine + recording speaker); the walk is the REAL start
//   (A.setWalkAnchor). The finger = a click on the real button / dialog element. Camera numbers are read from APP.camera, never from a picture.
// RED CONTROLS (each served-file mutant must make ITS check FAIL, else INCONCLUSIVE): gateOff (walk.js: the Walk button exits silently) -> W3/W4 · findExits (nf_panel_search.js: Find open drops the walk) -> W2 ·
//   noLeaves (find_talk.js: a "no" leaves) -> W3 · zoomInWalk (nf_room.js: the guard off) -> W6 · navClears (navigate_engine.js: stopNavigation clears a user's walk) -> W8
// RUN: node viewer/tests/probe_walk_leave.js
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.sql': 'text/plain', '.png': 'image/png' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_walk_leave.log'), out = [];
let MUT = null;
const MUTS = {
  gateOff: { re: /\/viewer\/walk\.js$/, ed: [["A.leaveWalkMode('button');", 'A.stopWalkMode();']] },
  findExits: { re: /\/viewer\/nf_panel_search\.js$/, ed: [["if (A.walkModeActive) console.log('§FIND_OPEN_BESIDE_WALK walk kept');", 'if (A.walkModeActive) { A.walkModeActive = false; }']] },
  noLeaves: { re: /\/viewer\/find_talk\.js$/, ed: [["o.mut === 'walkNoLeaves'", 'true']] },
  zoomInWalk: { re: /\/viewer\/nf_room\.js$/, ed: [['if (A.walkModeActive) { console.log(\'§FIND_TALK frame skipped reason=walk\'); return null; }', '']] },
  navClears: { re: /\/viewer\/navigate_engine\.js$/, ed: [['if (owned && !ask) {', 'if (true) {']] },
  silentEnd: { re: /\/viewer\/navigate_engine\.js$/, ed: [["stopNavigation('stop-button');", 'stopNavigation();']] } };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const INIT = () => {
  window.__said = []; window.__stub = { listening: false, cb: null };
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; window.__stub.listening = true; }, stop() { window.__stub.listening = false; }, setPhrases: async () => {}, level: () => 0.5 } };
};
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } let applied = true;
      if (MUT && MUTS[MUT].re.test(p)) { const src = String(b); const o2 = MUTS[MUT].ed.reduce((a, [x, t]) => a.replace(x, t), src); applied = o2 !== src; b = Buffer.from(o2); if (!applied) S('§PROBE MUTANT ' + MUT + ' DID NOT APPLY to ' + p); else MUTSEEN[MUT] = true; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  const MUTSEEN = {}; await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const loaded = pg => pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false);

  // one drive of the scenario; `only` = the check ids a mutant run judges. Returns [[id, ok, msg]].
  async function drive(mut, only) {
    MUT = mut; const R = [], ck = (id, ok, m) => { if (only && only.indexOf(id) < 0) return; R.push([id, !!ok, m]); if (!mut) S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
    const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await ctx.addInitScript(INIT);
    const pg = await ctx.newPage(), errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('dialog', d => d.dismiss());
    pg.on('console', m => { const t = m.text(); if (/§WALK_EXIT|§FIND_OPEN_BESIDE_WALK|§FIND_TALK (frame skipped|walk|menu|pill|category)|§HUD_CUE |§NL_VOICE confirm|§NAV_STOP|§NAV_START_POS|§NAV_WALK_ACTIVATED|§GROUP_ZOOM|§WALK_MODE_STOP|§FIND_OPEN_RESET_WALK/.test(t)) logs.push(t); });
    for (let g = 0; g < 2 && !(await loaded(pg)); g++) { await pg.goto(o + '/viewer/viewer.html?db=' + DB + '&hud=1', { waitUntil: 'domcontentloaded', timeout: 120000 }); for (let i = 0; i < 3000 && !(await loaded(pg)); i++) await sleep(100); }
    for (let i = 0; i < 100 && !(await pg.evaluate(() => typeof APP.hudCue === 'function')); i++) await sleep(100);
    await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
    await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!window.__findTalk && !!document.getElementById('find-talk-pill'))); i++) await sleep(200); await sleep(1500);
    const state = () => pg.evaluate(() => ({ walk: !!APP.walkModeActive, dialog: !!document.getElementById('walk-leave-ask'), pending: window.__findTalk.voice() ? window.__findTalk.voice().state().pending : null, listening: !!window.__stub.listening, said: window.__said.slice(), findOpen: document.getElementById('find-panel').style.display === 'block', cue: APP.hudCue ? APP.hudCue() : null }));
    const cam = () => pg.evaluate(() => { const c = APP.camera, d = c.getWorldDirection(new THREE.Vector3()); return [c.position.x, c.position.y, c.position.z, d.x, d.y, d.z]; });
    const settleCam = async () => { let prev = '', same = 0; for (let i = 0; i < 100 && same < 3; i++) { await sleep(300); const k = JSON.stringify(await cam()); same = k === prev ? same + 1 : 0; prev = k; } return cam(); };
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), dir = (a, b) => Math.hypot(a[3] - b[3], a[4] - b[4], a[5] - b[5]);
    const say = async t => { if (!/^(yes|no)$/i.test(t)) await pg.evaluate(() => window.__stub.cb.final('stop')); return pg.evaluate(x => window.__stub.cb.final(x), t); };
    const waitCue = async pred => { for (let i = 0; i < 60; i++) { const c = await pg.evaluate(() => APP.hudCue()); if (c && pred(c)) return c; await sleep(150); } return pg.evaluate(() => APP.hudCue()); };
    const enterWalk = async () => { await pg.evaluate(() => { const p = document.getElementById('walk-anchor-prompt'); if (p) p.style.display = 'none'; APP.setWalkAnchor(); }); await sleep(800); };
    const cnt = re => logs.filter(l => re.test(l)).length, need = (...ids) => !only || ids.some(i => only.indexOf(i) >= 0);   // a mutant run drives only the stages its checks need
    const cats = await pg.evaluate(() => APP.findCategories()), stor = cats.filter(c => c.mode === 'storey');
    const L2 = (stor.filter(c => /Level 2/.test(c.label))[0] || stor[1] || stor[0]).label, L1 = (stor.filter(c => /Level 1/.test(c.label))[0] || stor[0]).label;
    await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await state()).listening; i++) await sleep(100);

    // ── W1 (F2, outside walk): "Level 2" zooms as before ──
    if (need('W1')) { const c0 = await settleCam(); await say(L2); const c1 = await settleCam(), mv = dist(c0, c1), cueA = await waitCue(c => c.label === L2);
    ck('W1', mv > 1 && cueA && cueA.label === L2 && cueA.pose === 'camera', 'F2 control: NOT walking, "' + L2 + '" said -> the camera moved ' + mv.toFixed(2) + ' (the group zoom as before) · cue ' + JSON.stringify(cueA && { label: cueA.label, pose: cueA.pose, d: cueA.distanceM }) + ' · frame-skipped lines ' + cnt(/frame skipped reason=walk/)); }

    // ── enter the walk (the real start); fold Find to the pill so "Menu" truly OPENS it ──
    await enterWalk(); await pg.evaluate(() => window.__findTalk.setSize('pill', 'probe')); await sleep(500);
    const w0 = await state(); const cueW = await waitCue(c => c.pose === 'walk');
    const exits0 = cnt(/§WALK_EXIT/);

    if (need('W2')) {
    // ── W2 (F1): "Menu" while walking opens Find BESIDE the walk: walk kept, pose=walk, no exit, no dialog ──
    const folded = !(await state()).findOpen; await say('Menu'); await sleep(900); const w2 = await state(), cueM = await waitCue(c => c.pose === 'walk');
    ck('W2', w0.walk && folded && w2.walk && w2.findOpen && !w2.dialog && cnt(/§WALK_EXIT/) === exits0 && cnt(/§FIND_OPEN_BESIDE_WALK/) >= 1 && cueM && cueM.pose === 'walk',
      'F1: walking (pose ' + (cueW && cueW.pose) + ') with Find folded -> "Menu": Find open=' + w2.findOpen + ', walkModeActive=' + w2.walk + ' (was ' + w0.walk + '), dialog=' + w2.dialog + ', `§WALK_EXIT` lines ' + (cnt(/§WALK_EXIT/) - exits0) + ', `§FIND_OPEN_BESIDE_WALK` ' + cnt(/§FIND_OPEN_BESIDE_WALK/) + ', cue pose=' + (cueM && cueM.pose) + ' · old `§FIND_OPEN_RESET_WALK` lines ' + cnt(/§FIND_OPEN_RESET_WALK/));
    }

    if (need('W6')) {
    // ── W6 (F2): "Level 1" while walking: the camera does not move, the cue target follows ──
    const k0 = await settleCam(), cueBefore = await pg.evaluate(() => APP.hudCue()); await say(L1); const k1 = await settleCam();
    // the cue's target in walk mode = the NEAREST selected element (hud_cue.js chooseTarget, Step 1b): kind 'item', its guid inside the NEW selection, different from the target before
    const cueB = await waitCue(c => c.pose === 'walk' && c.target && c.target.kind === 'item' && (!cueBefore || !cueBefore.target || c.target.id !== cueBefore.target.id));
    const inSel = cueB && cueB.target ? await pg.evaluate(id => { const s = APP.findSelection(); return !!(s.set && s.set.has(id)) && /Level 1/.test(String(s.label)); }, cueB.target.id) : false;
    ck('W6', dist(k0, k1) < 1e-6 && dir(k0, k1) < 1e-6 && cueB && cueB.pose === 'walk' && cueB.target.kind === 'item' && inSel && cnt(/§FIND_TALK frame skipped reason=walk/) >= 1,
      'F2: WALKING, "' + L1 + '" said -> camera position moved ' + dist(k0, k1).toExponential(2) + ', view direction ' + dir(k0, k1).toExponential(2) + ' (both must be 0) · the cue re-targeted: before ' + JSON.stringify(cueBefore && cueBefore.target) + ' -> now target ' + JSON.stringify(cueB && cueB.target) + ' (inside the new "' + L1 + '" selection: ' + inSel + ') label ' + JSON.stringify(cueB && cueB.label) + ' pose=' + (cueB && cueB.pose) + ' dist ' + (cueB && cueB.distanceM) + ' · `§FIND_TALK frame skipped reason=walk` x' + cnt(/§FIND_TALK frame skipped reason=walk/) + ' · `§GROUP_ZOOM` lines since the walk began ' + logs.slice(logs.findIndex(l => /§WALK_EXIT|§FIND_OPEN_BESIDE_WALK/.test(l))).filter(l => /§GROUP_ZOOM/.test(l)).map(l => (/moved=\S+|\(no fly\)/.exec(l) || ['?'])[0]).join(','));
    }

    if (need('W3a', 'W3b', 'W3c')) {
    // ── W3 (F1, by voice): the Walk button asks; spoken; "no" stays; "yes" leaves ──
    const stillL = await state(); await pg.evaluate(() => document.getElementById('walk-mode-btn').click()); await sleep(500); const a1 = await state();
    const askedOnce = cnt(/§WALK_EXIT asked via=button/) === 1;
    ck('W3a', stillL.walk && a1.walk && a1.dialog && a1.pending === 'leave walk mode' && a1.said.indexOf('Leave walk mode?') >= 0 && askedOnce,
      'F1: the Walk button while walking ASKS: dialog shown=' + a1.dialog + ', walkModeActive=' + a1.walk + ', the voice gate pending=' + JSON.stringify(a1.pending) + ', spoken ' + JSON.stringify(a1.said.filter(x => /Leave walk/.test(x))) + ', `§WALK_EXIT asked via=button` x' + cnt(/§WALK_EXIT asked via=button/));
    await pg.evaluate(() => window.__stub.cb.final('no')); await sleep(500); const a2 = await state(), cueN = await waitCue(c => c.pose === 'walk');
    ck('W3b', a2.walk && !a2.dialog && a2.pending === null && cnt(/§WALK_EXIT kept via=button by=voice/) === 1 && cueN && cueN.pose === 'walk' && a2.said.indexOf('Staying in walk mode.') >= 0,
      'F1: spoken "no" -> still walking (walkModeActive=' + a2.walk + ', pose=' + (cueN && cueN.pose) + '), dialog gone=' + !a2.dialog + ', `§WALK_EXIT kept` x' + cnt(/§WALK_EXIT kept via=button by=voice/) + ', spoken ' + JSON.stringify(a2.said.slice(-1)));
    await pg.evaluate(() => document.getElementById('walk-mode-btn').click()); await sleep(500); await pg.evaluate(() => window.__stub.cb.final('yes')); await sleep(800); const a3 = await state();
    ck('W3c', !a3.walk && !a3.dialog && cnt(/§WALK_EXIT confirmed via=button by=voice/) === 1 && cnt(/§WALK_MODE_STOP/) >= 1, 'F1: spoken "yes" -> walk left (walkModeActive=' + a3.walk + '), `§WALK_EXIT confirmed ... by=voice` x' + cnt(/§WALK_EXIT confirmed via=button by=voice/));
    }

    if (need('W4')) {
    // ── W4 (F1, by finger): mic off; the button asks (shown only); Stay keeps, Escape keeps, Leave leaves ──
    await enterWalk(); await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 50 && (await state()).listening; i++) await sleep(100);
    const askedBefore = cnt(/§WALK_EXIT asked/); await pg.evaluate(() => document.getElementById('walk-mode-btn').click()); await sleep(400); const f1 = await state(); await pg.evaluate(() => (document.getElementById('walk-leave-stay') || { click() {} }).click()); await sleep(300); const f2 = await state();
    await pg.evaluate(() => document.getElementById('walk-mode-btn').click()); await sleep(400); await pg.keyboard.press('Escape'); await sleep(300); const f3 = await state();
    await pg.evaluate(() => document.getElementById('walk-mode-btn').click()); await sleep(400); await pg.evaluate(() => (document.getElementById('walk-leave-yes') || { click() {} }).click()); await sleep(600); const f4 = await state();
    ck('W4', f1.walk && f1.dialog && f1.pending === null && f2.walk && !f2.dialog && f3.walk && !f3.dialog && !f4.walk && cnt(/§WALK_EXIT asked/) - askedBefore === 3 && cnt(/§WALK_EXIT kept via=button by=tap/) === 1 && cnt(/§WALK_EXIT kept via=button by=escape/) === 1 && cnt(/§WALK_EXIT confirmed via=button by=tap/) === 1,
      'F1 finger: the button asks (dialog=' + f1.dialog + ', no voice gate=' + (f1.pending === null) + '); Stay -> walking=' + f2.walk + '; Escape -> walking=' + f3.walk + '; Leave -> walking=' + f4.walk + ' · lines asked in this stage x' + (cnt(/§WALK_EXIT asked/) - askedBefore) + ' kept(tap) x' + cnt(/kept via=button by=tap/) + ' kept(escape) x' + cnt(/kept via=button by=escape/) + ' confirmed(tap) x' + cnt(/confirmed via=button by=tap/));
    }

    if (need('W8')) {
    // ── W8 (F1): a route started DURING the user's walk and stopped leaves the walk on; a route's own walk ends with it ──
    await enterWalk();
    const nav1 = await pg.evaluate(async () => { const A = window.APP; if (typeof A.loadNavigate === 'function' && !A._navigateLoaded) { try { await A.loadNavigate(); } catch (e) { /* none */ } }
      const rows = A.dbQuery("SELECT m.guid, m.ifc_class, m.element_name, m.storey, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON m.guid = t.guid WHERE m.ifc_class IN ('IfcDoor','IfcDoorStandardCase') AND m.building = ? LIMIT 12", [A.activeBuilding || '']);
      for (const r of rows) { A.startNavigation({ guid: r[0], ifc_class: r[1], element_name: r[2], storey: r[3], cx: r[4], cy: r[5], cz: r[6] }); if (A._nav && A._nav.active) { const was = A.walkModeActive; A.stopNavigation(); return { ok: true, walkDuring: was, walkAfter: A.walkModeActive, owned: A._nav.walkOwned }; } }
      return { ok: false }; });
    await pg.evaluate(() => APP.stopWalkMode()); await sleep(500);
    const nav2 = await pg.evaluate(async () => { const A = window.APP; const rows = A.dbQuery("SELECT m.guid, m.ifc_class, m.element_name, m.storey, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON m.guid = t.guid WHERE m.ifc_class IN ('IfcDoor','IfcDoorStandardCase') AND m.building = ? LIMIT 12", [A.activeBuilding || '']);
      for (const r of rows) { A.startNavigation({ guid: r[0], ifc_class: r[1], element_name: r[2], storey: r[3], cx: r[4], cy: r[5], cz: r[6] }); if (A._nav && A._nav.active) { const was = A.walkModeActive; A.stopNavigation(); return { ok: true, walkDuring: was, walkAfter: A.walkModeActive }; } } return { ok: false }; });
    ck('W8', nav1.ok && nav2.ok && nav1.walkDuring && nav1.walkAfter === true && nav2.walkDuring === true && nav2.walkAfter === false,
      'F1: a route started DURING the user\'s walk then stopped -> walk still on=' + nav1.walkAfter + ' (route owned the walk: ' + nav1.owned + '); a route with NO prior walk raises its own walk (' + nav2.walkDuring + ') and it ends with the route -> walk on=' + nav2.walkAfter);
    }

    if (need('W11a', 'W11b', 'W11c')) {
    // ── W11 (F5): the route's OWN walk asks through the same gate (Stop button / Find close / Find open); "no" keeps (state measured), "yes" leaves ──
    await pg.evaluate(() => APP.stopWalkMode()); await sleep(300); if (!(await state()).listening) { await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await state()).listening; i++) await sleep(100); }
    const raise = () => pg.evaluate(async () => { const A = window.APP; if (typeof A.loadNavigate === 'function' && !A._navigateLoaded) { try { await A.loadNavigate(); } catch (e) { /* none */ } }
      const rows = A.dbQuery("SELECT m.guid, m.ifc_class, m.element_name, m.storey, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON m.guid = t.guid WHERE m.ifc_class IN ('IfcDoor','IfcDoorStandardCase') AND m.building = ? LIMIT 12", [A.activeBuilding || '']);
      for (const r of rows) { A.startNavigation({ guid: r[0], ifc_class: r[1], element_name: r[2], storey: r[3], cx: r[4], cy: r[5], cz: r[6] }); if (A._nav && A._nav.active) return { ok: true, walk: !!A.walkModeActive, owned: !!A._nav.walkOwned }; }
      return { ok: false }; });
    const nst = () => pg.evaluate(() => ({ active: !!APP._nav.active, navActive: !!APP.navActive, owned: !!APP._nav.walkOwned, walk: !!APP.walkModeActive, dialog: !!document.getElementById('walk-leave-ask'), pending: window.__findTalk.voice() ? window.__findTalk.voice().state().pending : null, said: window.__said.slice() }));
    // (a) Stop button -> asked, "no" keeps
    const r1 = await raise(); await pg.evaluate(() => document.getElementById('nav-stop-btn').click()); await sleep(600); const s1 = await nst();
    await pg.evaluate(() => window.__stub.cb.final('no')); await sleep(500); const s2 = await nst();
    // the kept walk: a NEW route starts from the current position (not the main entrance), is not owned, and a programmatic stop leaves the walk on; the Walk button still asks
    const startsBefore = cnt(/§NAV_START_POS from="current position"/); const r2 = await raise(); const s3 = await nst(); await pg.evaluate(() => APP.stopNavigation()); await sleep(200); const s4 = await nst();
    await pg.evaluate(() => document.getElementById('walk-mode-btn').click()); await sleep(500); const s5 = await nst(); await pg.evaluate(() => window.__stub.cb.final('no')); await sleep(400);
    ck('W11a', r1.ok && r1.walk && r1.owned && !s1.active && !s1.navActive && s1.walk && s1.dialog && s1.pending === 'leave walk mode' && s1.said.indexOf('Leave walk mode?') >= 0 && cnt(/§WALK_EXIT asked via=route-stop-button/) === 1
      && s2.walk && !s2.dialog && !s2.owned && !s2.active && s2.said.indexOf('Staying in walk mode.') >= 0 && cnt(/§WALK_EXIT kept via=route-stop-button by=voice/) === 1
      && r2.ok && r2.walk && !r2.owned && cnt(/§NAV_START_POS from="current position"/) - startsBefore === 1 && s3.active && s4.walk && !s4.dialog && s5.dialog && cnt(/§WALK_EXIT asked via=button/) >= 1,
      'F5 (a): a route raised its own walk (walk ' + r1.walk + ', owned ' + r1.owned + '); the Stop button -> the route stopped at once (active ' + s1.active + '), walk still on ' + s1.walk + ', dialog ' + s1.dialog + ', voice gate ' + JSON.stringify(s1.pending) + ', spoken ' + JSON.stringify(s1.said.filter(x => /Leave walk/.test(x))) + ', `§WALK_EXIT asked via=route-stop-button` x' + cnt(/asked via=route-stop-button/) +
      ' · spoken "no" -> walk on ' + s2.walk + ', route off ' + !s2.active + ', owned cleared ' + !s2.owned + ', spoken ' + JSON.stringify(s2.said.slice(-1)) + ', `kept ... by=voice` x' + cnt(/kept via=route-stop-button by=voice/) +
      ' · state after "no": a NEW route starts "from current position" x' + (cnt(/§NAV_START_POS from="current position"/) - startsBefore) + ' (walk ' + r2.walk + ', owned ' + r2.owned + '), a programmatic stop leaves the walk on ' + s4.walk + ' with no dialog ' + !s4.dialog + ', the Walk button still asks ' + s5.dialog);
    await pg.evaluate(() => APP.stopWalkMode()); await sleep(400);
    // (b) Stop button -> "yes" leaves
    const r3 = await raise(); const stops0 = cnt(/§WALK_MODE_STOP/); await pg.evaluate(() => document.getElementById('nav-stop-btn').click()); await sleep(600); const t1 = await nst(); await pg.evaluate(() => window.__stub.cb.final('yes')); await sleep(800); const t2 = await nst();
    ck('W11b', r3.ok && r3.owned && t1.dialog && t1.walk && !t2.walk && !t2.dialog && !t2.active && cnt(/§WALK_EXIT confirmed via=route-stop-button by=voice/) === 1 && cnt(/§WALK_MODE_STOP/) - stops0 === 1,
      'F5 (b): the Stop button on a route that raised its own walk asked (dialog ' + t1.dialog + '); spoken "yes" -> walkModeActive ' + t2.walk + ', route off ' + !t2.active + ', `confirmed via=route-stop-button by=voice` x' + cnt(/confirmed via=route-stop-button/) + ', `§WALK_MODE_STOP` +' + (cnt(/§WALK_MODE_STOP/) - stops0));
    // (c) Find close / Find open over a live route ask the same gate
    const r4 = await raise(); await pg.evaluate(() => APP.closeFindPanel()); await sleep(600); const u1 = await nst(); await pg.evaluate(() => window.__stub.cb.final('no')); await sleep(500); const u2 = await nst();
    await pg.evaluate(() => APP.stopWalkMode()); await sleep(400);
    const r5 = await raise(); await pg.evaluate(() => APP.openFindPanel('')); await sleep(600); const u3 = await nst(); await pg.evaluate(() => window.__stub.cb.final('yes')); await sleep(800); const u4 = await nst();
    ck('W11c', r4.ok && r4.owned && u1.dialog && !u1.active && cnt(/§WALK_EXIT asked via=route-find-close/) === 1 && u2.walk && cnt(/§WALK_EXIT kept via=route-find-close by=voice/) === 1
      && r5.ok && r5.owned && u3.dialog && !u3.active && cnt(/§WALK_EXIT asked via=route-find-open/) === 1 && !u4.walk && cnt(/§WALK_EXIT confirmed via=route-find-open by=voice/) === 1,
      'F5 (c): Find CLOSE over a live route -> asked x' + cnt(/asked via=route-find-close/) + ' (dialog ' + u1.dialog + ', route off ' + !u1.active + '), "no" -> walk on ' + u2.walk + ' · Find OPEN over a live route -> asked x' + cnt(/asked via=route-find-open/) + ' (dialog ' + u3.dialog + '), "yes" -> walk on ' + u4.walk);
    }
    { const terms = await pg.evaluate(() => window.__findTalk.facade.flat()); ck('W10', terms.length > 20 && !terms.some(t => /Ifc/i.test(t)), 'F4 on the real page: Talk\'s ' + terms.length + ' sayable / offered terms (the "Do you want to ask: ..." lines are made from them) carry no "Ifc": ' + terms.filter(t => /Ifc/i.test(t)).length + ' do'); }
    ck('W9', errs.length === 0, 'page errors: ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''));
    await ctx.close(); return R;
  }

  const base = process.env.ONLY_RED ? [] : await drive(null, null);
  const want = { gateOff: ['W3a', 'W4'], findExits: ['W2'], noLeaves: ['W3b'], zoomInWalk: ['W6'], navClears: ['W8'], silentEnd: ['W11a', 'W11b'] };
  let redOk = 0, redN = 0;
  for (const m of (process.env.ONLY_BASE ? [] : Object.keys(want).filter(m => !process.env.RED_ONLY || process.env.RED_ONLY.split(',').indexOf(m) >= 0))) {
    const R = await drive(m, want[m]); redN++;
    const judged = R.length === want[m].length, failed = R.filter(x => !x[1]).map(x => x[0]), detected = judged && failed.length > 0 && MUTSEEN[m];
    if (detected) redOk++; S((detected ? 'PASS' : 'FAIL') + ' RED ' + m + ' (' + MUTS[m].re.source.replace(/\\/g, '') + '): ' + (MUTSEEN[m] ? '' : 'MUTANT NEVER SERVED · ') + 'checks ' + want[m].join('+') + ' ' + (detected ? 'FAIL as they must (' + failed.join('+') + ')' : 'did NOT detect the defect (judged ' + R.length + ')'));
  }
  const fail = base.filter(x => !x[1]).length + (redN - redOk), judged = base.length;
  S('§P-WALK-LEAVE checks=' + judged + ' fail=' + base.filter(x => !x[1]).length + ' red=' + redOk + '/' + redN + ' verdict=' + (judged < 12 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('§P-WALK-LEAVE ERROR ' + (e && e.stack || e)); process.exit(2); });
