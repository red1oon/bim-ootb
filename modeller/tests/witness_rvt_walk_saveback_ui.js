#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-WALK-SAVEBACK-UI. SCOPE: bim-ootb prompts/RVT_LANE.md §RVT-CREATE-INSERT (the film's chapter-2 ending through the Modeller's own buttons).
// Read the log after EVERY run; exit 0 is not evidence. Data level only (rows, bytes, counts, positions): never a screenshot.
// ISSUE IT EXPOSES: every stage of "walk → Save back → reopen, the walked items are still there" is witnessed in node + the instrument's CLI; the PAGE could still
// drop it (the walked rows never reach the change file, the result panel hides a refusal, the reopened model does not show them).
// Chain (headless Chromium, software GL): the instrument (VAULT_BIN --rvtio-nonet --rvtmove [--rvtclone]) · the Modeller opens RVT_FILE (a standalone .rvt with
// fixtures a walk can copy) → the outliner's own walk row [data-bnode="dw-<DISC>"] → the op-log's walked rows → Export ▸ Save back to Revit… → the result panel
// + the downloaded <stem>.edited.rvt → a FRESH page opens that file → the model's own tables.
//   U1 WALKED   — the walk committed N rows carrying _dw (N = 0 → INCONCLUSIVE, nothing judged).
//   RED         — the instrument WITHOUT --rvtclone: every walked row answers `no_rvtclone`, no .edited.rvt is downloaded (U2 / U3 can fail).
//   U2 ROWS     — one result row per walked row: `applied` (a new element id, a copy of a named element) or listed with a reason; none silently dropped.
//   U3 BYTES    — the downloaded file's SHA-256 = the instrument's output_sha256.
//   U4 REOPEN   — in the reopened model each applied row's new ElementId is an element of the walked discipline's terminal classes at its walked point in plan
//                 (<= 0.01 m, both models' own frames) and that class count grew by exactly the applied rows.
//   U1b UNFINISHED ROOMS (§RVT-WALK-UNFINISHED, owner decision 15) — on a .rvt-opened model the outliner offers the row for a HELD discipline and its walk fills only rooms with none of that kind.
//   WALK_FORCE=1 — when the outliner has no walk row for the discipline (the model already holds it), call the row's handler window.discWalk directly; U1 is then INCONCLUSIVE by design.
// usage: RVT_FILE=<file.rvt> OUTDIR=<dir> VAULT_BIN=<rvt-vault> RVTIO_NONET=<rvtio_nonet.sh> RVTCLONE_BIN=<RvtIO.RootProbe> [WALK_DISC=PLB] node modeller/tests/witness_rvt_walk_saveback_ui.js > log 2>&1
// Counts only on stdout (a team file's ids and names stay in OUTDIR).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process'), net = require('net');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
let LAST = () => '';
const ROOT = path.join(__dirname, '..', '..'), RVT = process.env.RVT_FILE || '', STEM = path.basename(RVT).replace(/\.rvt$/i, ''), DISC = process.env.WALK_DISC || 'PLB';
const OUT = process.env.OUTDIR || path.join(process.env.HOME, '.cache/rvt_bridge/runs/walk_saveback_ui'), H = process.env.HOME;
const VAULT = process.env.VAULT_BIN || path.join(H, '.cache/rvt_bridge/vault-target/release/rvt-vault'), NONET = process.env.RVTIO_NONET || path.join(H, 'bim-compiler/scripts/rvt_bridge/rvtio_nonet.sh');
const RVTMOVE = process.env.RVTMOVE_BIN || path.join(H, '.cache/rvt_bridge/rvtmove-bin4/rvtmove'), RVTCLONE = process.env.RVTCLONE_BIN || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
let EDITED = null;
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]), f = p === '/__fixture.rvt' ? RVT : p === '/__edited.rvt' ? EDITED : path.join(ROOT, p);
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); });
});
let fail = 0, inconclusive = 0;
const say = s => console.log(s), sleep = ms => new Promise(r => setTimeout(r, ms)), TAG = '§W_RVT_WALK_SAVEBACK';
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
(async () => {
  if (!RVT || !fs.existsSync(RVT) || !fs.existsSync(VAULT) || !fs.existsSync(NONET) || !RVTCLONE || !fs.existsSync(RVTCLONE)) { say(`${TAG}_VERDICT INCONCLUSIVE reason=missing rvt=${!!RVT && fs.existsSync(RVT)} vault=${fs.existsSync(VAULT)} nonet=${fs.existsSync(NONET)} rvtclone=${!!RVTCLONE && fs.existsSync(RVTCLONE)}`); process.exitCode = 2; return; }
  fs.mkdirSync(OUT, { recursive: true }); fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).forEach(f => fs.unlinkSync(path.join(OUT, f)));
  const srcSha = sha(RVT);
  const startVault = async withClone => { const port = await freePort(), log = fs.openSync(path.join(OUT, withClone ? 'vault.log' : 'vault_red.log'), 'w');
    const v = cp.spawn(VAULT, ['--port', String(port), '--rvtio-nonet', NONET, '--rvtmove', RVTMOVE].concat(withClone ? ['--rvtclone', RVTCLONE] : []), { stdio: ['ignore', log, log] }); await sleep(1500); return { v, port }; };
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 1200000, args: ['--no-sandbox', '--js-flags=--max-old-space-size=' + (process.env.HB_HEAP_MB || 8192), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const url = `http://127.0.0.1:${port}/modeller/modeller.html`, AFF = require('../../common/rvt_affirm.js').TEXT_HASH;
  const openPage = async fixture => {
    const pg = await br.newPage(), logs = [];
    pg.on('error', e => console.log('§W_RVT_WALK_SAVEBACK PAGE_DIED ' + e.message)); LAST = () => logs.slice(-6).map(l => '  last said: ' + l.slice(0, 220)).join('\n');   // a page that dies while it opens says so, and what it said last
    await pg.evaluateOnNewDocument(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, AFF);
    pg.on('console', m => { const t = m.text(); if (/§RVT|§RVTDELTA|§DW-UNFINISHED|PAGEERROR/.test(t)) logs.push(t); }); pg.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
    const cdp = await pg.target().createCDPSession(); await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
    await pg.goto(url, { waitUntil: 'load', timeout: 120000 }); await pg.evaluate(() => { try { localStorage.clear(); } catch (e) { } }); await pg.evaluateOnNewDocument(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, AFF);
    await pg.goto(url, { waitUntil: 'load', timeout: 120000 });
    await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 60000 });
    const t0 = Date.now();
    await pg.evaluate(async (fx, n) => { const b = await (await fetch(fx)).blob(); window.__openRvt(new File([b], n)); }, fixture, fixture === '/__fixture.rvt' ? path.basename(RVT) : STEM + '.edited.rvt');
    await pg.waitForFunction(() => window.__rvtSource && window.__arcFidByGuid && Object.keys(window.__arcFidByGuid).length > 0, { timeout: +(process.env.HB_OPEN_MS || 900000), polling: 1000 });
    await sleep(2500);
    return { pg, logs, secs: (Date.now() - t0) / 1000 };
  };
  // the model's own tables: terminals of the walked discipline (count by class) and, for given ElementIds, class + box centre in the reader's frame (DB + its recorded offset)
  const model = (pg, tags) => pg.evaluate(async (disc, tags) => { const db = await window.OpenBuildingDb.get(), q = (s, a) => { try { const st = db.prepare(s); if (a) st.bind(a); const o = []; while (st.step()) o.push(st.get()); st.free(); return o; } catch (e) { return []; } };
    const off = ['x', 'y', 'z'].map(k => +((q("SELECT value FROM project_metadata WHERE key=?", ['georef_offset_' + k])[0] || [0])[0] || 0));
    const byClass = {}; q("SELECT ifc_class, COUNT(*) FROM elements_meta WHERE ifc_class LIKE 'Ifc%Terminal' AND discipline=? GROUP BY 1", [disc]).forEach(r => { byClass[r[0]] = r[1]; });
    const at = {}; (tags || []).forEach(t => { const r = q("SELECT m.ifc_class, (b.minX+b.maxX)/2, (b.minY+b.maxY)/2, (b.minZ+b.maxZ)/2 FROM element_source_id s JOIN elements_meta m ON m.guid=s.guid JOIN element_world_bbox b ON b.guid=s.guid WHERE s.tag=?", [String(t)])[0]; if (r) at[t] = { cls: r[0], c: [r[1] + off[0], r[2] + off[1], r[3] + off[2]] }; });
    return { byClass, at, off, elements: (q('SELECT COUNT(*) FROM elements_meta')[0] || [0])[0] }; }, DISC, tags);
  let v1 = null, v2 = null;
  try {
    const A = await openPage('/__fixture.rvt'), pg = A.pg;
    const m0 = await model(pg, []), n0 = Object.values(m0.byClass).reduce((a, b) => a + b, 0);
    say(`${TAG} opened secs=${A.secs.toFixed(1)} elements=${m0.elements} ${DISC}_terminals=${n0} classes=${JSON.stringify(m0.byClass)}`);
    // U1: the outliner's own walk row for the discipline
    const walkedRows = () => pg.evaluate(d => window.Bonsai.oplog._geomOps().filter(o => o.parameters && o.parameters._dw && o.parameters._dw.disc === d && o.parameters._dw.ifc && !o.undone).map(o => ({ id: o.id, x: o.parameters.placement.x, y: o.parameters.placement.y, device: o.parameters._dw.device || o.parameters._dw.name || '?' })), DISC);
    const rowOk = await pg.evaluate(d => { const e = document.querySelector('[data-bnode="dw-' + d + '"]'); if (e) e.click(); return !!e; }, DISC);
    // the outliner offers a walk row only for a discipline the model does NOT hold (modeller.html _dwPresence): a file that holds fixtures to copy holds that
    // discipline, so the row is absent. WALK_FORCE=1 calls the row's own handler (window.discWalk) directly: the page chain after the walk is what is judged,
    // and the verdict line says the walk was forced (not a path a user has a button for).
    const present = await pg.evaluate(d => { try { const p = window._dwPresence(window.DiscWalker.disciplines()); return { held: !!p.building[d], absent: p.absent }; } catch (e) { return null; } }, DISC);
    const forced = !rowOk && process.env.WALK_FORCE === '1';
    say(`${TAG} walk_row present_in_outliner=${rowOk} model_holds_${DISC}=${present ? present.held : '?'} absent_disciplines=${present ? JSON.stringify(present.absent) : '?'} forced=${forced}`);
    if (forced) await pg.evaluate(d => { window.discWalk(d, { building: window.__dwName }); }, DISC);
    let W = [], stable = 0;
    for (let i = 0; (rowOk || forced) && i < 240 && stable < 4; i++) { await sleep(2000); const w = await walkedRows(); stable = (w.length && w.length === W.length) ? stable + 1 : 0; W = w; }
    const byDev = {}; W.forEach(w => { byDev[w.device] = (byDev[w.device] || 0) + 1; });
    say(`${TAG} walk row=${rowOk} walked_rows=${W.length} by_device=${JSON.stringify(byDev)}`);
    if (!W.length) { check('U1 WALKED', 'the walk committed rows carrying _dw', null, `row=${rowOk} rows=0 (nothing judged)`); say(`${TAG}_VERDICT INCONCLUSIVE fail=${fail} inconclusive=${inconclusive}`); return; }
    check('U1 WALKED', 'the walk committed walked rows to the op-log (through the outliner\'s row; forced = the row\'s handler called directly, the model already holds the discipline)', forced ? null : true, `rows=${W.length} forced=${forced}`);
    // U1b (§RVT-WALK-UNFINISHED): re-derived here from the model's own tables, not from the filter's log: the room box(es) holding each walked point, and whether an
    // element of the walk's discipline terminals whose family name holds the device word has its box centre in that room
    const u1b = await pg.evaluate(async (disc) => { const db = await window.OpenBuildingDb.get(), q = (s, a) => { try { const st = db.prepare(s); if (a) st.bind(a); const o = []; while (st.step()) o.push(st.get()); st.free(); return o; } catch (e) { return []; } };
      let rooms = q("SELECT center_x-size_x/2, center_x+size_x/2, center_y-size_y/2, center_y+size_y/2, center_z-size_z/2, center_z+size_z/2 FROM ifc_spaces WHERE size_x > 0.1 AND size_y > 0.1");   // the rooms the file states
      if (!rooms.length) rooms = q("SELECT b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ FROM elements_meta m JOIN element_world_bbox b ON b.guid=m.guid WHERE m.ifc_class='IfcSpace'");
      const el = q("SELECT (b.minX+b.maxX)/2,(b.minY+b.maxY)/2,(b.minZ+b.maxZ)/2, lower(coalesce((SELECT value FROM element_pset_native p WHERE p.guid=m.guid AND p.pset='Other' AND p.name='Family'),'')) FROM elements_meta m JOIN element_world_bbox b ON b.guid=m.guid WHERE m.ifc_class LIKE 'Ifc%Terminal' AND m.discipline=?", [disc]);
      let judged = 0, bad = 0, noRoom = 0, noKind = 0;
      window.Bonsai.oplog._geomOps().filter(o => o.parameters && o.parameters._dw && o.parameters._dw.disc === disc && o.parameters._dw.ifc && !o.undone).forEach(o => {
        const P = o.parameters, pt = [P.placement.x, P.placement.y, P._dw.cz], word = String(P._dw.device || P._dw.name || '').replace(/_/g, ' ').toLowerCase();
        const kind = el.filter(e => word && e[3].indexOf(word) >= 0); if (!kind.length) { noKind++; return; }
        const rs = rooms.filter(r => pt[0] >= r[0] && pt[0] <= r[1] && pt[1] >= r[2] && pt[1] <= r[3] && pt[2] >= r[4] - 0.3 && pt[2] <= r[5] + 0.3); if (!rs.length) { noRoom++; return; }
        judged++;
        // the walker placed it for ONE room; boxes of neighbouring rooms can overlap the point, so it is a violation only when EVERY room box holding the point is fitted
        if (rs.every(r => kind.some(e => e[0] >= r[0] - 0.05 && e[0] <= r[1] + 0.05 && e[1] >= r[2] - 0.05 && e[1] <= r[3] + 0.05 && e[2] >= r[4] - 0.3 && e[2] <= r[5] + 0.3))) bad++; });
      return { judged, bad, noRoom, noKind, rooms: rooms.length }; }, DISC);
    if (!forced) check('U1b UNFINISHED ROOMS', 'no walked row sits in a room that already held an element of its kind (room boxes and family names read from the model here)', u1b.judged === 0 ? null : u1b.bad === 0, `judged=${u1b.judged} in_a_fitted_room=${u1b.bad} no_room_box_at_point=${u1b.noRoom} kind_not_in_file=${u1b.noKind} rooms=${u1b.rooms}`);
    A.logs.filter(l => /§DW-UNFINISHED/.test(l)).forEach(l => say('  ' + l));
    const saveBack = async vport => {
      await pg.evaluate(p => { window.__rvtVaultPort = p; window.__rvtHandback = null; const o = document.getElementById('rvt-handback'); if (o) o.remove(); }, vport);
      await pg.evaluate(() => { const p = document.getElementById('m-export-panel'); if (!p || p.style.display === 'none') document.getElementById('b-export').click(); });
      await pg.waitForSelector('#m-export-panel .me-row[data-key="rvt"]', { timeout: 10000 });
      const t0 = Date.now(); await pg.evaluate(() => document.querySelector('#m-export-panel .me-row[data-key="rvt"]').click());
      await pg.waitForFunction(() => window.__rvtHandback && (window.__rvtHandback.reason || document.getElementById('rvt-handback')), { timeout: 900000, polling: 1000 });
      await sleep(3000);
      const r = await pg.evaluate(() => ({ hb: window.__rvtHandback, dom: Array.from(document.querySelectorAll('#rvt-handback .rvt-hb-row')).map(d => d.getAttribute('data-status')) }));
      r.secs = (Date.now() - t0) / 1000; return r;
    };
    const ed = path.join(OUT, STEM + '.edited.rvt'), tally = rows => { const t = {}; rows.forEach(r => { const k = r.status === 'applied' ? 'applied' : String(r.reason || r.status).split(':')[0].split(' (')[0]; t[k] = (t[k] || 0) + 1; }); return t; };
    // RED: no element-adding writer beside the instrument
    v1 = await startVault(false);
    const r0 = await saveBack(v1.port), rows0 = ((r0.hb || {}).rows || []).filter(r => r.kind === 'insert');
    check('RED NO-RVTCLONE', 'without the element-adding writer every walked row answers no_rvtclone and no .edited.rvt is downloaded (U2 / U3 can fail)',
      rows0.length > 0 && rows0.every(r => r.status !== 'applied' && /^no_rvtclone/.test(String(r.reason))) && !fs.existsSync(ed), `insert_rows=${rows0.length} ${JSON.stringify(tally(rows0))} edited_file=${fs.existsSync(ed)}`);
    try { v1.v.kill(); } catch (e) { } v1 = null;
    v2 = await startVault(true);
    const r1 = await saveBack(v2.port), hb = r1.hb || {}, rows = hb.rows || [], ins = rows.filter(r => r.kind === 'insert');
    const listed = rows.filter(r => !r.kind && r.what === 'GEOM_INSERT' && /^insert_/.test(String(r.reason))).concat(rows.filter(r => !r.kind && /^insert\b/.test(String(r.what)) && /^capability:/.test(String(r.reason))));
    const ap = ins.filter(r => r.status === 'applied'), named = ap.filter(r => /= element \d+ \(a copy of element \d+\)/.test(String(r.what))).length;
    // the instrument's own result rows (the page keeps them): new id, template, the vector it wrote (feet)
    const ids = (((hb.result || {}).ops) || []).filter(o => o.kind === 'insert' && o.status === 'applied' && o.detail).map(o => [o.detail.new_element_id, o.detail.template, o.detail.d_ft]);
    say(`${TAG} save_back secs=${r1.secs.toFixed(1)} rows=${rows.length} insert_rows=${ins.length} ${JSON.stringify(tally(ins))} other_rows_about_inserts=${listed.length} dom_rows=${r1.dom.length}`);
    (fs.readFileSync(path.join(OUT, 'vault.log'), 'utf8').match(/^§VAULT_(INSERT|APPLY) .*$/gm) || []).forEach(l => say('  ' + l.replace(/\d{6,}/g, 'N')));
    { const why = {}; ins.concat(listed).filter(r => r.status !== 'applied').forEach(r => { const k = String(r.reason || r.status).replace(/\d{3,}/g, 'N').slice(0, 220); why[k] = (why[k] || 0) + 1; }); say(`${TAG} why_not_written ${JSON.stringify(why)}`); }
    const accounted = ins.length + listed.length;
    check('U2 ROWS', 'one result row per walked row: applied (a new element id, a copy of a named element) or listed with its reason; the panel shows every row',
      accounted === W.length && ap.length > 0 && ids.length === ap.length && named === ap.length && ins.every(r => r.status === 'applied' || r.reason) && r1.dom.length === rows.length,
      `walked=${W.length} rows_about_them=${accounted} applied=${ap.length} with_new_id=${ids.length} named_in_panel=${named} dom=${r1.dom.length}/${rows.length}`);
    const onDisk = fs.existsSync(ed) ? sha(ed) : null;
    check('U3 BYTES', 'the downloaded file is the very file the instrument wrote; the source is untouched', !!onDisk && onDisk === hb.output_sha256 && sha(RVT) === srcSha, `on_disk=${onDisk && onDisk.slice(0, 12)} output_sha256=${String(hb.output_sha256 || '').slice(0, 12)} source_unchanged=${sha(RVT) === srcSha}`);
    if (!onDisk || !ap.length) { check('U4 REOPEN', 'the walked items are in the reopened model', null, 'nothing was written'); }
    else {
      await pg.close(); EDITED = ed;
      const B = await openPage('/__edited.rvt'), m1 = await model(B.pg, ids.map(x => x[0]).concat(ids.map(x => x[1]))), n1 = Object.values(m1.byClass).reduce((a, b) => a + b, 0);
      let found = 0, cls = 0, same = 0, worst = 0; const FT = 0.3048, delta = true;
      ids.forEach(([nid, tid, d]) => { const q = m1.at[nid], t1 = m1.at[tid]; if (!q) return; found++; cls += /^Ifc\w*Terminal$/.test(q.cls);
        // in the REOPENED model the new element sits at its template + the vector the instrument reported writing (plan), at the template's height
        if (t1) { const e = Math.hypot(q.c[0] - t1.c[0] - d[0] * FT, q.c[1] - t1.c[1] - d[1] * FT); worst = Math.max(worst, e); same += e <= 0.01 && Math.abs(q.c[2] - t1.c[2]) <= 0.01; } });
      say(`${TAG} reopened secs=${B.secs.toFixed(1)} elements=${m0.elements}->${m1.elements} ${DISC}_terminals=${n0}->${n1} `);
      check('U4 REOPEN', 'each applied row\'s new ElementId is a terminal of the reopened model, displaced from its template by the vector the instrument wrote (<= 0.01 m in plan, at the height of its template), and the class count grew by exactly the applied rows',
        delta ? (found === ap.length && cls === ap.length && same === ap.length && n1 === n0 + ap.length) : (found === ap.length && cls === ap.length && n1 === n0 + ap.length ? null : false),
        `applied=${ap.length} found=${found} terminal_class=${cls} at_asked_vector=${same} worst_m=${worst.toFixed(4)} terminals ${n0}->${n1}` + (delta ? '' : ' (no change file exposed by the page: positions not judged)'));
    }
    say(`${TAG}_VERDICT ${fail ? 'FAIL' : inconclusive ? 'PASS_WITH_INCONCLUSIVE' : 'PASS'} fail=${fail} inconclusive=${inconclusive} walk=${forced ? 'FORCED (no outliner row: the model holds the discipline)' : 'outliner_row'} NOT_CLAIMED=revit_opens_it(decision 11)`);
  } catch (e) { say(`${TAG} ERROR ${String(e && e.message || e).slice(0, 300)}${e && e.cause ? ' cause=' + String(e.cause.message || e.cause).slice(0, 200) : ''}`); say(LAST()); say(`${TAG}_VERDICT INCONCLUSIVE fail=${fail} inconclusive=${inconclusive + 1} reason=harness_error`); process.exitCode = 2; }
  finally { for (const v of [v1, v2]) { try { v && v.v.kill(); } catch (e) { } } try { await br.close(); } catch (e) { } server.close(); if (fail) process.exitCode = 1; }
})();
