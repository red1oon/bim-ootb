// ⚠ DO NOT REMOVE — Scope: the TAKE of the film "Scan. Tap. Pass." (prompts/FILM_NL_TALKBOX.md PART 10; copied from scripts/film_walk_there_v2). READ <out>/take.log AFTER EVERY RUN — the exit code is not evidence.
//   TWO REAL pages in ONE phone context (390x844, mobile, touch), both `?simreaders=1&hud=1`: 'h' = HHS Office (the public sample), 'g' = GardenWorld (the ERP demo warehouse). Shares scripts/film_talk_shorts/common.js
//   (static server, software-GL headless browser, recorder, § collector with the page's own clock, stub recogniser / speaker seam). Each page carries its own magenta sync marker; the build cuts beats from either screencast.
//   OFFLINE IS REAL (as PART 7-9): after both pages and their voice code are in, the context goes setOffline(true) + a route that aborts every non-local request; every attempt is counted (§FILM_OFFLINE).
//   SIMULATED, said on screen and on the last card: the readers (?simreaders=1: the NFC tap / the RFID gate read go through the REAL reader seam), the camera QR reads (APP.anchorInput(<the label's id>, 'qr'): the page's ONE entry, the camera is
//   not filmed), the person's voice (the stub recogniser), the walking (the camera moved in steps), the glasses (a stand-in adapter through the app's own seam A.registerHudDevice: it only LOGS what it receives).
//   HQ (not filmed, online, a desktop context of the same browser): the ERP login on this device, then APP.preparePickMission — the mission FILE the phone opens (as probe_pick_talk_mission.js).
//   Every beat logs `§FILM_BEAT <n> <what> page=<h|g>` FROM THE PAGE (its own clock) at the moment the beat's event happens; the build cuts each beat's picture around it.
// Run: node take_scan.js <outDir> [durations.json]        FILM_NOREC=1 = the DRY RUN (no screencast; every beat still runs and logs)
'use strict';
process.env.FILM_MOBILE = '1'; process.env.FILM_CACHE = '1'; process.env.FILM_MEMINFO = '1'; process.env.FILM_W = process.env.FILM_W || '390'; process.env.FILM_H = process.env.FILM_H || '844';
const C = require(process.env.FILM_COMMON || '../film_talk_shorts/common.js'), { open, sleep } = C;
const HHS = '../buildings/HHS_Office_Federated_extracted.db', GW = '../buildings/warehouse_gardenworld.db';
let K = null;
(async () => {
  K = await open(process.argv[2] || 'take_scan_out', process.argv[3]); const { S, lines, waitLine, say } = K;
  // film-only overlay tweak (v2): a phone has a finger, not a mouse pointer
  await K.ctx.addInitScript(() => { window.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '#__cur svg{display:none!important}'; document.head.appendChild(st); }); });
  // ── HQ (not filmed, online): the pick mission file, made by the ERP's own path ──
  const hq = await K.br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' });
  let mission = null;
  { const E = await hq.newPage(); E.on('dialog', d => d.dismiss().catch(() => {}));
    await E.goto(K.origin + '/erp/idempiere.html?login=GardenAdmin&window=232', { waitUntil: 'load', timeout: 180000 });
    await E.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab && window.__crud, null, { timeout: 120000 }); await sleep(1500); await E.close();
    const H = await hq.newPage(); H.on('dialog', d => d.dismiss().catch(() => {}));
    await H.goto(K.origin + '/viewer/viewer.html?db=' + GW, { waitUntil: 'domcontentloaded', timeout: 180000 });
    for (let i = 0; i < 400; i++) { if (await H.evaluate(() => !!(window.APP && APP.db && APP.dbQuery && APP._SQL && window.ProjOrderState && APP.lazy && APP._whGate === true)).catch(() => false)) break; await sleep(300); }
    const r = await H.evaluate(async () => { await APP.lazy('missionproc'); await APP.lazy('pickmodel'); const x = await APP.preparePickMission({}); return { error: x.error || null, tasks: x.tasks, mission: x.mission }; });
    S('§FILM_FACT hq_mission ' + JSON.stringify({ error: r.error, tasks: r.tasks, kind: r.mission && r.mission.mission && r.mission.mission.kind, request: r.mission && r.mission.mission && r.mission.mission.request }), 1);
    mission = r.mission; await hq.close(); if (!mission) { K.BAD.push('HQ prepared no pick mission -> TAKE REJECTED'); } }
  // ── the two phone pages, pre-rolled (NOT filmed, online): loaded, Find ▸ Ask once (mounts Talk; a phone starts Talk by itself: never tap while that runs), the stand-in glasses paired ──
  const phase = pg => pg.evaluate(() => { const v = window.__findTalk && window.__findTalk.voice && window.__findTalk.voice(); const s = v && v.state ? v.state() : null; return s && s.phase; }).catch(() => null);
  async function page(db, key, ctx) {
    const pg = await ctx.newPage(); K.watch(pg, key);
    await pg.goto(K.origin + '/viewer/viewer.html?db=' + db + '&hud=1&simreaders=1', { waitUntil: 'domcontentloaded', timeout: 300000 });
    for (let i = 0; i < 4000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
    for (let i = 0; i < 100 && !(await pg.evaluate(() => typeof APP.hudCue === 'function')); i++) await sleep(100);
    await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
    await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!window.__findTalk && !!document.getElementById('find-talk-pill'))); i++) await sleep(200);
    for (let i = 0; i < 120 && (await phase(pg)) !== 'listening'; i++) await sleep(150);
    if ((await phase(pg)) !== 'listening') { await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && (await phase(pg)) !== 'listening'; i++) await sleep(150); }
    const ph = await phase(pg); S('§FILM_FACT preroll_talk page=' + key + ' phase=' + ph, 1); if (ph !== 'listening') K.BAD.push('Talk not listening on page ' + key + ' -> TAKE REJECTED');
    { let n = -1, quiet = 0; for (let i = 0; i < 400 && quiet < 3000; i++) { const c = lines.filter(l => l.page === key && /§FIND_TALK band /.test(l.text)).length; if (c === n) quiet += 100; else { n = c; quiet = 0; } await sleep(100); } }
    await pg.evaluate(() => window.__findTalk.setSize('pill', 'preroll')); await sleep(800);
    await pg.evaluate(() => APP.lazy('anchor'));
    for (let i = 0; i < 60 && !lines.some(l => l.page === key && /^§SIM_READER ready/.test(l.text)); i++) await sleep(200);
    await pg.evaluate(() => APP.registerHudDevice({ name: 'fake-glasses', push: c => console.log('§FILM_GLASSES push ' + JSON.stringify(c)) }));
    S('§FILM_FACT preroll_page ' + key + ' ' + JSON.stringify(await pg.evaluate(() => ({ building: APP.activeBuilding, device: APP.hudDevice && APP.hudDevice.name, live: APP.hudDeviceLive, vw: [innerWidth, innerHeight] }))) + ' ' + (lines.filter(l => l.page === key && /^§SIM_READER ready/.test(l.text)).map(l => l.text)[0] || 'NO §SIM_READER ready'), 1);
    return pg;
  }
  // TWO PHONES = TWO DEVICES: each page in its OWN context (its own storage). Found by the 2026-12-10 dry run: in ONE context the app's one-listener rule (§TALK_LISTENER paused why=focus) paused the page that was not in front, so the gate read was never spoken.
  const ctxG = await K.newContext();
  const pgH = await page(HHS, 'h', K.ctx), pgG = await page(GW, 'g', ctxG);
  // GW: the pick walk's lazy rows loaded before the cut (the mission is opened on camera later)
  await pgG.evaluate(() => APP.lazy('tasks'));
  // the magenta sync marker PER PAGE (common.js marker() reads the last lines of ANY page: with two pages it must filter by page, or g gets h's times)
  async function marker(pg, key) {
    const j = lines.length; await pg.evaluate(() => { console.log('§FILM_MARK on'); const d = document.createElement('div'); d.id = '__sync'; d.style.cssText = 'position:fixed;inset:0;background:#ff00ff;z-index:2147483647'; document.body.appendChild(d); });
    await sleep(500); await pg.evaluate(() => { console.log('§FILM_MARK off'); document.getElementById('__sync').remove(); }); await sleep(400); await pg.evaluate(() => console.log('§FILM_MARK t0'));
    let g = null; for (let i = 0; i < 200; i++) { const L = lines.slice(j).filter(l => l.page === key && /^§FILM_MARK (on|off|t0)$/.test(l.text)); if (L.length === 3) { g = n => L.find(l => l.text === '§FILM_MARK ' + n).ms; break; } await sleep(50); }
    if (!g) throw new Error('marker lines not seen for page ' + key); return { key, on: g('on'), off: g('off'), t0: g('t0') }; }
  const CDPS = { h: await K.ctx.newCDPSession(pgH), g: await ctxG.newCDPSession(pgG) }, MEM = {};
  const memAt = async (key, pg, step) => { for (let i = 0; i < 2; i++) { await CDPS[key].send('HeapProfiler.collectGarbage'); await sleep(150); } const mb = await pg.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize / 1048576 : -1); if (step === 'ready') MEM[key] = mb; S('§FILM_MEM page=' + key + ' step=' + step + ' heapMB=' + mb.toFixed(1) + ' deltaMB=' + (mb - MEM[key]).toFixed(1) + ' (forced GC)', 1); };
  await memAt('h', pgH, 'ready'); await memAt('g', pgG, 'ready');
  const mkH = await marker(pgH, 'h'); K.T.t0 = mkH.t0; const mkG = await marker(pgG, 'g');
  S('§FILM_SYNC page=h node_on_ms=' + mkH.on + ' node_off_ms=' + mkH.off + ' footage_t0_ms=' + mkH.t0 + ' · page=g on=' + mkG.on + ' off=' + mkG.off + ' t0=' + mkG.t0, 1);
  // ── OFFLINE (true, counted) ──
  const OW = require('./offline_wire.js'), OFF1 = await OW.wireOffline(K.ctx, S), OFF2 = await OW.wireOffline(ctxG, S);
  const OFFsum = () => { const o = { urls: [] }; for (const k of ['requests', 'local', 'blocked', 'failed', 'finished_nonlocal', 'nonlocal_failed']) o[k] = OFF1[k] + OFF2[k]; o.urls = OFF1.urls.concat(OFF2.urls); return o; };
  for (const pg of [pgH, pgG]) await pg.evaluate(() => console.log('§FILM_OFFLINE on navigator.onLine=' + navigator.onLine));
  // helpers
  const beat = (pg, n, what) => pg.evaluate(([a, b]) => console.log('§FILM_BEAT ' + a + ' ' + b), [n, what]);
  const fact = async (k, pg, f, arg) => { const v = await pg.evaluate(f, arg); S('§FILM_FACT ' + k + ' ' + JSON.stringify(v)); return v; };
  const ttsSaid = (key, j) => lines.slice(j).filter(l => l.page === key && /^§FILM_TTS start /.test(l.text)).map(l => JSON.parse(/^§FILM_TTS start (".*") dur=/.exec(l.text)[1]));
  const ttsEnd = async (key, re, j, ms) => { const t = Date.now(); for (;;) { for (let i = j; i < lines.length; i++) { if (lines[i].page !== key) continue; const m = /^§FILM_TTS end (".*")$/.exec(lines[i].text); if (m && re.test(JSON.parse(m[1]))) return i; } if (Date.now() - t > (ms || 60000)) return -1; await sleep(40); } };
  const need = async (key, re, j, ms, why) => { const k = await ttsEnd(key, re, j, ms); if (k < 0) { K.BAD.push(why + ' (no app line matching ' + re + ') -> TAKE REJECTED'); S('§FILM_SHOT MISSING ' + why + ' :: said ' + JSON.stringify(ttsSaid(key, j))); } else S('§FILM_SHOT ' + why + ' :: ' + lines[k].text); return k; };
  const answer = async (pg, key, word, re, why, ms) => { const j = lines.length; S('§FILM_STEP ' + key + ' says ' + JSON.stringify(word)); await say(pg, word); return re ? need(key, re, j, ms || 60000, why) : -1; };
  const pushes = key => lines.filter(l => l.page === key && /^§FILM_GLASSES push /.test(l.text)).map(l => JSON.parse(l.text.replace(/^§FILM_GLASSES push /, '')));
  const pending = pg => pg.evaluate(() => { const v = window.__findTalk.voice(); return v && v.state ? v.state().pending : null; });
  // a real finger tap (v2's proven path: the rail / drawer / matrix listen to touch + pointer events, an element.click() does not open them): the hit point where the element itself is topmost
  const hitPoint = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const ok = (x, y) => { const h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h)); };
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2; for (let d = 0; d <= Math.max(r.width, r.height); d += 3) for (const [dx, dy] of [[0, 0], [-d, 0], [d, 0], [0, -d / 2], [0, d / 2]]) { const x = cx + dx, y = cy + dy; if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height && x > 0 && x < innerWidth && y > 0 && y < innerHeight && ok(x, y)) return [x, y]; } return null; }, sel);
  const tapSel = async (pg, sel) => { const hp = await hitPoint(pg, sel); if (!hp) { S('§FILM_SHOT NO HIT POINT for ' + sel); return false; } await pg.touchscreen.tap(hp[0], hp[1]); await sleep(300); return true; };
  const T0 = Date.now(), el = () => ((Date.now() - T0) / 1000).toFixed(0) + 's';

  const leaveWalk = async (pg, key) => { if (!(await pg.evaluate(() => !!APP.walkModeActive))) return; const j = lines.length; await pg.evaluate(() => APP.toggleWalkMode());
    if ((await ttsEnd(key, /Leave walk mode\?$/, j, 15000)) >= 0) await answer(pg, key, 'yes', null); await sleep(1500); await quiet(pg, key); S('§FILM_FACT ' + key + '_walk_left ' + JSON.stringify(await pg.evaluate(() => !!APP.walkModeActive))); };
  const quiet = async (pg, key) => { for (let r = 0; r < 3; r++) { for (let i = 0; i < 120; i++) { const L = lines.filter(l => l.page === key && /^§FILM_TTS (start|end) /.test(l.text)); const last = L[L.length - 1]; if (!last || (/^§FILM_TTS end /.test(last.text) && Date.now() - last.ms > 3000)) break; await sleep(250); }
      const L = lines.filter(l => l.page === key && /^§FILM_TTS end /.test(l.text)), q = L.length && /\?"$/.test(L[L.length - 1].text); if (!q && !(await pending(pg))) return; await answer(pg, key, 'stop', null); } };
  const settle = async (pg, key) => { for (let k = 0; k < 3; k++) { const p = await pending(pg); if (!p) return; S('§FILM_FACT ' + key + '_pending ' + JSON.stringify(p)); await answer(pg, key, 'stop', null); await sleep(1500); } };

  // ════════════ GardenWorld (page g) ════════════
  // B3: walk mode starts outside the default gate; walking in, the SIMULATED gate reader fires once
  await pgG.evaluate(() => APP.setWalkAnchor()); for (let i = 0; i < 50 && !(await pgG.evaluate(() => APP.walkModeActive === true)); i++) await sleep(100);
  const gate = await fact('b3_gate', pgG, () => { const r = APP.dbQuery('SELECT center_x, center_y FROM element_transforms WHERE guid = ?', ['BIMGATE_DEFAULT_GW_SITE_FLOOR']); const c = APP.camera.position, q = APP.three2ifc(c.x, c.y, c.z); return { at: r && r.length ? r[0] : null, start: [q.ix, q.iy] }; });
  { const j = lines.length; await beat(pgG, 3, 'walk-in'); const gx = gate.at ? gate.at[0] : 12, gy = gate.at ? gate.at[1] : 0;
    for (let k = 0; k <= 14; k++) { const f = k / 14, x = gate.start[0] + (gx - gate.start[0]) * f, y = gate.start[1] + (gy + 3 - gate.start[1]) * f; await pgG.evaluate(([x2, y2]) => { const t = APP.ifc2three(x2, y2, 0); APP.camera.position.x = t.x; APP.camera.position.z = t.z; }, [x, y]); await sleep(350);
      if (lines.slice(j).some(l => l.page === 'g' && /^§SIM_READER kind=rfid/.test(l.text))) { await beat(pgG, 3, 'rfid-read'); S('§FILM_FACT b3_simline ' + JSON.stringify(await pgG.evaluate(() => { const b = document.getElementById('sim-reader-line'); return b && b.style.display !== 'none' ? b.textContent : null; }))); break; } }
    await need('g', /^You are at Warehouse gate/, j, 30000, 'B3 the gate read'); S('§FILM_FACT b3_lines ' + JSON.stringify(lines.slice(j).filter(l => l.page === 'g' && /^§(SIM_READER|ANCHOR_IN|HERE_ANCHOR|HUD_DEVICE)/.test(l.text)).map(l => l.text)));
    if ((await ttsEnd('g', /Are you stopping to work here\?$/, j, 15000)) >= 0) { await answer(pgG, 'g', 'no', null); await sleep(1500); } }
  await settle(pgG, 'g'); await leaveWalk(pgG, 'g'); await settle(pgG, 'g');
  // B5: the pick walk over the mission; at its first bin the LABEL is read -> the bin confirmed by the label -> "<qty> picked?" -> "yes"
  if (mission) {
    const j0 = lines.length; const op = await pgG.evaluate(async f => { const M = await APP.loadMission(f); return { kind: M && M.kind, open: WHWalk.isOpen(), steps: WHWalk._state.steps.length, bin: WHWalk._state.steps[0] && String(WHWalk._state.steps[0].m_locator_id) }; }, mission);
    S('§FILM_FACT b5_open ' + JSON.stringify(op)); await sleep(2500); S('§FILM_FACT b5_open_said ' + JSON.stringify(ttsSaid('g', j0)));
    let j = lines.length; await beat(pgG, 5, 'qr-bin'); await pgG.evaluate(b => APP.anchorInput(b, 'qr'), op.bin); await need('g', /picked\?$/, j, 30000, 'B5 the label confirms the bin');
    S('§FILM_FACT b5_lines ' + JSON.stringify(lines.slice(j).filter(l => l.page === 'g' && /^§(WH |ANCHOR_IN|PICK_SCAN|LOC_OVERLAY|HUD_DEVICE)/.test(l.text)).map(l => l.text)) + ' pushes=' + pushes('g').length);
    j = lines.length; await beat(pgG, 5, 'yes-picked'); S('§FILM_STEP g says "yes" (picked)'); await say(pgG, 'yes'); await sleep(3500);
    S('§FILM_FACT b5_after ' + JSON.stringify({ said: ttsSaid('g', j), lines: lines.slice(j).filter(l => l.page === 'g' && /^§(WH |LOC_OVERLAY|PICK_|HUD_DEVICE)/.test(l.text)).map(l => l.text).slice(0, 8), pushes: pushes('g').length, last: pushes('g').slice(-1), live: await pgG.evaluate(() => APP.hudDeviceLive) }));
    await pgG.evaluate(() => { if (WHWalk.isOpen()) WHWalk.toggle(); }); await sleep(1500); await settle(pgG, 'g'); await leaveWalk(pgG, 'g');
  }
  // B7 + B9: a bin label read with NO walk open -> its contents -> its order -> the record card
  { let j = lines.length; await beat(pgG, 7, 'qr-bin-101'); await pgG.evaluate(() => APP.anchorInput('101', 'qr')); await need('g', /Do you want to see what is in this bin\?$/, j, 30000, 'B7 the bin offer');
    j = lines.length; await beat(pgG, 7, 'yes-contents'); await answer(pgG, 'g', 'yes', /products here\./, 'B7 the contents');
    j = lines.length; await beat(pgG, 9, 'yes-order'); await answer(pgG, 'g', 'yes', /Is that the one\?$/, 'B9 the order offered by number');
    j = lines.length; await beat(pgG, 9, 'yes-record'); S('§FILM_STEP g says "yes" (record)'); await say(pgG, 'yes'); const k = await waitLine(/^§HERE_DOC /, j, 20000); await sleep(800); S('§FILM_FACT b9_doc ' + (k >= 0 ? lines[k].text : 'NONE') + ' pushes=' + JSON.stringify(pushes('g').slice(-2))); await beat(pgG, 9, 'record-card'); await sleep(3500); }
  await settle(pgG, 'g');
  S('§FILM_FACT g_pushes_total ' + pushes('g').length + ' kinds ' + JSON.stringify(pushes('g').map(c => c.strip ? 'strip' : c.doc ? 'doc' : c.arrowDeg != null ? 'arrow' : '?')));

  // ════════════ HHS (page h) ════════════
  // B1: walk there over a route with an NFC-tagged door well before its end (the P-SIM-READERS search; + the door >= 8 m from the target, so its read is a signpost, not an arrival)
  const route = await fact('b1_route', pgH, async () => {
    const A = APP; await A.lazy('gothere'); A.cacheStoreyLevels();
    const xs = A.dbQuery("SELECT m.guid, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class IN ('IfcFurnishingElement','IfcFurniture','IfcFlowTerminal','IfcSanitaryTerminal') AND m.storey IS NOT NULL AND t.center_x IS NOT NULL ORDER BY m.guid LIMIT 400");
    let tried = 0;
    for (const x of xs) {
      const nb = A.dbQuery("SELECT t.guid FROM element_transforms t WHERE t.guid <> ? AND abs(t.center_x - ?) < 1.5 AND abs(t.center_y - ?) < 1.5 AND abs(t.center_z - ?) < 2 ORDER BY (t.center_x - ?) * (t.center_x - ?) + (t.center_y - ?) * (t.center_y - ?) LIMIT 1", [x[0], x[1], x[2], x[3], x[1], x[1], x[2], x[2]]);
      if (!nb.length) continue; if (++tried > 80) break;
      const r = await A.goThereWalk([x[0], nb[0][0]]);
      if (r && r.ok) { const W = A._walkThere, S2 = W.steps; const doors = S2.map((s, i) => ({ s, i })).filter(o => o.s.kind === 'door');
        if (doors.length >= 2) for (const o of doors) { const tg = A.dbQuery('SELECT center_x, center_y, center_z FROM element_transforms WHERE guid = ?', ['BIMTAG_NFC_' + o.s.guid]);
          if (tg && tg.length && o.i >= W.idx && Math.hypot(tg[0][0] - x[1], tg[0][1] - x[2]) >= 8) return { door: o.s.guid, i: o.i, at: tg[0], target: [x[1], x[2], x[3]], steps: S2.map(q => q.kind + ':' + q.guid), tried }; } }
      A.closeGoThereRoute('film-next');
    }
    return { err: 'no route with a tagged door >= 8 m from its end in ' + tried + ' tries' };
  });
  if (route.err) K.BAD.push('B1 ' + route.err + ' -> TAKE REJECTED');
  else {
    await sleep(2500); await beat(pgH, 1, 'overview'); await sleep(3000);
    // walking starts at the route's entrance: the page's own drop-in (find_talk.js dropIn: A.setWalkAnchor + A.walkRecalibrate at the entrance). The voice's "go" only drops in on a walk there the VOICE opened (its own
    //   moment flag; dry run 5: "go" on this route -> no drop-in), so the harness makes the same two calls; the arrow exists only while walking (hud_cue: route target + a walk pose)
    { const d = await pgH.evaluate(() => { const w = APP._walkThere, e = w && w.entrance; if (!e) return null; w.pending = false; if (!APP.walkModeActive) APP.setWalkAnchor(); if (APP.walkModeActive && APP.walkRecalibrate) APP.walkRecalibrate({ x: e.x, y: e.y, z: e.z, facingDeg: e.facingDeg, door: e.guid, why: 'start' }); return { walk: !!APP.walkModeActive, entrance: e.guid }; });
      S('§FILM_FACT b1_dropin ' + JSON.stringify(d)); if (!d || !d.walk) K.BAD.push('B1 no walk at the entrance -> TAKE REJECTED'); await sleep(6000); await settle(pgH, 'h'); await quiet(pgH, 'h'); }
    // B2: the walker 0.6 m from that door's NFC tag at its own height -> the SIMULATED tap through the real reader; the glasses go live at this first confirmed point
    { const j = lines.length; await beat(pgH, 2, 'nfc-walker-at-tag'); await pgH.evaluate(a => { const t = APP.ifc2three(a[0] + 0.6, a[1], a[2]); APP.camera.position.set(t.x, t.y, t.z); }, route.at);
      const k = await waitLine(/^§SIM_READER kind=nfc/, j, 15000); S('§FILM_FACT b2_sim ' + (k >= 0 ? lines[k].text : 'NONE')); await beat(pgH, 2, 'nfc-read'); S('§FILM_FACT b2_simline ' + JSON.stringify(await pgH.evaluate(() => { const b = document.getElementById('sim-reader-line'); return b && b.style.display !== 'none' ? b.textContent : null; })));
      await need('h', /^You are at /, j, 30000, 'B2 the NFC tap says where'); S('§FILM_FACT b2_lines ' + JSON.stringify(lines.slice(j).filter(l => l.page === 'h' && /^§(WALK_THERE_ANCHOR|HUD_DEVICE|ANCHOR_IN|STOP_WORK|WALK_THERE_ARRIVED|FILM_TTS start)/.test(l.text)).map(l => l.text.slice(0, 200))) + ' pushes=' + pushes('h').length); await sleep(2500); }
    // B4: a QR signpost OFF the route: a door of this storey that is not a step of the route, the nearest to the walker beyond 4 m
    const off = await fact('b4_door', pgH, () => { const W = APP._walkThere; if (!W) return null; const on = new Set(W.steps.map(s => s.guid)), c = APP.camera.position, q = APP.three2ifc(c.x, c.y, c.z);
      const D = APP.dbQuery("SELECT m.guid, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcDoor' AND t.center_x IS NOT NULL");
      const r = D.filter(d => !on.has(d[0]) && Math.abs(d[3] - q.iz) < 2.5).map(d => ({ g: d[0], d: Math.hypot(d[1] - q.ix, d[2] - q.iy) })).filter(o => o.d > 4).sort((a, b) => a.d - b.d); return r[0] || null; });
    if (!off) K.BAD.push('B4 no off-route door -> TAKE REJECTED');
    else { await settle(pgH, 'h'); const j = lines.length; await beat(pgH, 4, 'qr-off-route'); await pgH.evaluate(g => APP.anchorInput(g, 'qr'), off.g); await need('h', /metres out\./, j, 30000, 'B4 off the route');
      S('§FILM_FACT b4_lines ' + JSON.stringify(lines.slice(j).filter(l => l.page === 'h' && /^§(WALK_THERE_ANCHOR|FILM_TTS start)/.test(l.text)).map(l => l.text.slice(0, 220)))); await sleep(2500); }
    S('§FILM_FACT h_pushes_after_walk ' + pushes('h').length + ' last=' + JSON.stringify(pushes('h').slice(-1)));
  }
  await settle(pgH, 'h'); await pgH.evaluate(() => { if (APP._walkThere && APP.closeGoThereRoute) APP.closeGoThereRoute('film'); }); await sleep(1200); await settle(pgH, 'h'); await leaveWalk(pgH, 'h'); await settle(pgH, 'h');
  // B6 + B8: "clash" opens the list by voice; a label read beside a listed clash whose NEAREST clash joins two elements of ONE storey -> "There is a clash here."; "no" (share) -> "how they are connected?" -> "yes" -> "Both are on <storey>."
  await quiet(pgH, 'h');
  { const j = lines.length; S('§FILM_STEP h says "clash"'); await say(pgH, 'clash'); await need('h', /Clash 1 of/, j, 400000, 'the clash list by voice'); await sleep(1200); }
  await settle(pgH, 'h');
  const near = await fact('b6_near', pgH, () => { const A = APP, st = g => { const r = A.dbQuery('SELECT storey FROM elements_meta WHERE guid = ?', [g]); return r && r.length ? r[0][0] : null; };
    const Cc = (A._currentClashes || []).map((c, i) => { const p = A._clashPoint(c); return p ? { i, x: p.x, y: p.y, z: p.z, a: c[0], b: c[1] } : null; }).filter(Boolean);
    const E = A.dbQuery("SELECT m.guid, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.element_name IS NOT NULL AND m.guid NOT GLOB 'BIMTAG_*' AND t.center_x IS NOT NULL ORDER BY m.guid");
    for (const e of E) { const ds = Cc.map(o => ({ o, d: Math.hypot(o.x - e[1], o.y - e[2]), dz: Math.abs(o.z - e[3]) })).filter(q => q.d < 2.0 && q.dz < 2.2).sort((p, q) => p.d - q.d);
      if (!ds.length || ds[0].d >= 1.5 || ds[0].o.a === e[0] || ds[0].o.b === e[0]) continue; const sa = st(ds[0].o.a); if (sa && sa === st(ds[0].o.b)) return { guid: e[0], clash: ds[0].o.i, storey: sa, d: +ds[0].d.toFixed(2), clashes: Cc.length }; }
    return null; });
  if (!near) K.BAD.push('B6 no element near a one-storey clash -> TAKE REJECTED');
  else { let j = lines.length; await beat(pgH, 6, 'qr-near-clash'); await pgH.evaluate(g => APP.anchorInput(g, 'qr'), near.guid); await need('h', /Do you want to share this clash\?$/, j, 60000, 'B6 a clash here');
    await sleep(600); await beat(pgH, 8, 'no-share'); await answer(pgH, 'h', 'no', /how they are connected\?$/, 'B8 the connection offer');
    j = lines.length; await beat(pgH, 8, 'yes-connected'); await answer(pgH, 'h', 'yes', /^Both /, 'B8 how they are connected'); await sleep(2500); S('§FILM_FACT b8_said ' + JSON.stringify(ttsSaid('h', j))); }
  await settle(pgH, 'h');
  // B10: stop to work — the clash list CLOSED (a finger on its close: the dry run's element.click() left it open, so WHAT'S HERE asked the share question), walk mode on, a label read at a spot with services and structure near
  // the list rests as ONE line on a phone (its ✕ is folded away: dry run 3 found no hit point), so the harness does what the ✕ does (measure.js: pointerup/click on #clash-list-close -> A._dismissClashes(true)); not filmed
  await pgH.evaluate(() => { if (APP._clashListDiv && APP._clashListDiv.isConnected && APP._dismissClashes) APP._dismissClashes(true); }); await sleep(1500); await settle(pgH, 'h');
  S('§FILM_FACT b10_list_closed ' + JSON.stringify(await pgH.evaluate(() => ({ closed: !(APP._clashListDiv && APP._clashListDiv.isConnected), listed: (APP._currentClashes || []).length }))));
  await pgH.evaluate(() => APP.setWalkAnchor()); for (let i = 0; i < 50 && !(await pgH.evaluate(() => APP.walkModeActive === true)); i++) await sleep(100);
  const hid0 = await pgH.evaluate(() => Array.from(APP.hiddenDiscs).sort());
  { let j = lines.length; await pgH.evaluate(() => APP.anchorInput('0$E$dr47XEz87YVwLEBjlo', 'qr')); await need('h', /Are you stopping to work here\?$/, j, 60000, 'B10 the stop question');
    j = lines.length; await answer(pgH, 'h', 'yes', /^Do you want to see the .+ here\?$/, 'B10 the discipline offer');
    j = lines.length; await beat(pgH, 10, 'decision-yes'); S('§FILM_STEP h says "yes"'); await say(pgH, 'yes'); const k = await waitLine(/^§STOP_WORK show/, j, 30000); S('§FILM_FACT b10_show ' + (k >= 0 ? lines[k].text : 'NONE')); await beat(pgH, 10, 'shown');
    S('§FILM_FACT b10_hidden ' + JSON.stringify(await pgH.evaluate(() => Array.from(APP.hiddenDiscs).sort())) + ' before ' + JSON.stringify(hid0)); await sleep(2500);
    j = lines.length; await beat(pgH, 10, 'walk-away'); for (let s2 = 0; s2 < 20; s2++) { await pgH.evaluate(() => { APP.camera.position.x += 0.6; }); await sleep(150); if (lines.slice(j).some(l => /^§STOP_WORK release/.test(l.text))) break; }
    const r = await waitLine(/^§STOP_WORK release/, j, 15000); S('§FILM_FACT b10_release ' + (r >= 0 ? lines[r].text : 'NONE') + ' hidden ' + JSON.stringify(await pgH.evaluate(() => Array.from(APP.hiddenDiscs).sort()))); if (r < 0) K.BAD.push('B10 no release -> TAKE REJECTED'); await beat(pgH, 10, 'released'); await sleep(2000); }
  await beat(pgH, 11, 'close'); await sleep(5000);
  S('§FILM_FACT h_pushes_total ' + pushes('h').length); await memAt('h', pgH, 'end'); await memAt('g', pgG, 'end');
  { const slow = lines.filter(l => /§FIND_TALK line "(I've stopped listening|I didn't hear anything)/.test(l.text)); if (slow.length) K.BAD.push('the app timed out (' + slow.map(l => l.text.slice(0, 60)).join(' | ') + ') -> TAKE REJECTED'); }
  { const on = lines.filter(l => /§NET_STATE online|§NET_STATUS online/.test(l.text) && l.ms > K.T.t0); if (on.length) K.BAD.push('the app saw the network come back during the footage -> TAKE REJECTED'); }
  S('§FILM_SHOT end of the footage');
  K.dump(); S(OW.line(OFFsum()), 1);
  if (process.env.FILM_NOREC) { await ctxG.close(); K.dump(); S('§FILM_TAKE DRY RUN bad=' + K.BAD.length + ' ' + JSON.stringify(K.BAD) + ' pageerrors=' + K.errs.length + ' ' + JSON.stringify(K.errs.slice(0, 4)), 1); K.dump(); await K.ctx.close(); await K.br.close(); process.exit(0); }
  await ctxG.close();   // its screencast is written on close (common.js finish closes the first context)
  await K.finish({ pages: { h: pgH, g: pgG }, segments: { h: mkH, g: mkG } });
})().catch(e => { console.log('§FILM_TAKE FATAL ' + (e && e.stack || e)); if (K) K.dump(); process.exit(1); });
