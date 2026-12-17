#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-PROP-EDIT. SCOPE: bim-compiler prompts/MODELLER_MASTER.md §RVT-ROUNDTRIP-TOUR T-G3 (RVT_LANE REDEMPTION GATE G3).
// Read the log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: a Revit user could not change a text parameter (Mark) of an element opened from a .rvt, so nothing could be handed back;
// and an edit that lived only in the page (not the signed op-log), moved geometry, or vanished on reload would make the hand-back lie.
// Chain (headless Chromium, software GL): Modeller (no flag: on since T-G2) → the REAL open (window.__openRvt = the Open panel's .rvt route) of the PUBLIC
// fixture (RVT_FILE, default ~/.cache/rvt_bridge/public/magnetar/2024_Core_Interior.rvt) → select the window by its GlobalId (the Outliner /
// help seam) → the Properties panel's Revit block → type W-01, click Set (the real button) → reload → reopen → the shipped undo.
//   P1 READ    — §RVT_SAVED_PARAMS mark>0 and the DB holds window 20898's Mark as the reader read it ("93", measured with rvt-elements).
//   P2 PANEL   — the panel's Mark field shows the reader's value, source Revit.
//   P3 SET     — ONE active GEOM_PARAM row {path rvt.ALL_MODEL_MARK, value W-01, expect 93}; the panel shows W-01 (you).
//   P4 GEOM    — the window's mesh box is unchanged by the text edit (max corner difference 0 m).
//   P6 UNDO    — in the same session, the shipped Ctrl+Z path (window.__doUndo) → the row leaves the live op list, the panel shows the reader's 93;
//                then redo (or Set again) so the edit stands.
//   P5 RELOAD  — after a page reload and reopening the same file the row is still active and the panel shows W-01.
//   RED (RED_NOCOMMIT=1): the commit is stubbed out → P3 must FAIL (proves P3 can say WRONG).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
const ROOT = path.join(__dirname, '..', '..'), RVT = process.env.RVT_FILE || path.join(process.env.HOME, '.cache/rvt_bridge/public/magnetar/2024_Core_Interior.rvt');
const TAG = process.env.RVT_TAG || '20898', NEWV = 'W-01', RED = process.env.RED_NOCOMMIT === '1';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  const f = p === '/__fixture.rvt' ? RVT : path.join(ROOT, p);
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); });
});
let fail = 0, inconclusive = 0;
const say = s => console.log(s);
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
(async () => {
  if (!fs.existsSync(RVT)) { say('§W_RVT_PROP_EDIT_VERDICT INCONCLUSIVE reason=no_fixture'); process.exitCode = 2; return; }
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const br = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await br.newPage(); const logs = [];
  await pg.evaluateOnNewDocument(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);   // §RVT-AFFIRM: this witness tests the open / hand-back, not the box (W-RVT-AFFIRM does)
  pg.on('console', m => { const t = m.text(); if (/§RVT|§IFC-OPEN-X|§ARC|SEED/.test(t)) logs.push(t); });
  pg.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
  const url = `http://127.0.0.1:${port}/modeller/modeller.html`;
  async function openFixture() {
    await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 60000 });
    if (RED) await pg.evaluate(() => { window.Bonsai.oplog.commit = async () => ({ id: null, verify: 'stubbed' }); });
    await pg.evaluate(async () => { const b = await (await fetch('/__fixture.rvt')).blob(); window.__openRvt(new File([b], '2024_Core_Interior.rvt')); });
    await pg.waitForFunction(() => window.__rvtSource && window.__arcFidByGuid && Object.keys(window.__arcFidByGuid).length > 0, { timeout: 180000 });
    await new Promise(r => setTimeout(r, 1500));
  }
  const state = () => pg.evaluate(async (tag) => {
    const db = await window.OpenBuildingDb.get(), q = (s, a) => { const st = db.prepare(s); st.bind(a || []); const o = []; while (st.step()) o.push(st.get()); st.free(); return o; };
    const g = (q("SELECT s.guid FROM element_source_id s JOIN elements_meta m ON m.guid=s.guid WHERE s.tag=? AND m.ifc_class='IfcWindow'", [tag])[0] || [])[0];
    const mark = (q("SELECT value FROM element_pset_native WHERE guid=? AND pset='RvtSavedParameters' AND name='Mark'", [g])[0] || [])[0];
    const fid = g ? window.__arcFidByGuid[g] : null;
    const rows = window.Bonsai.oplog._geomOps().filter(o => o.op_type === 'GEOM_PARAM').map(o => { const p = typeof o.parameters === 'string' ? JSON.parse(o.parameters) : o.parameters; return { id: o.id, undone: !!o.undone, parent: p.parent, path: p.path, value: p.value, expect: p.expect }; }).filter(r => String(r.parent) === String(fid));
    let box = null; const G = window.Bonsai.group && window.Bonsai.group();
    if (G && fid != null) { const T = window.THREE, b = new T.Box3(); let n = 0; G.traverse(m => { if (m.isMesh && m.userData && String(m.userData.featureId) === String(fid)) { b.expandByObject(m); n++; } }); if (n) box = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; }
    return { guid: g || null, fid, mark: mark == null ? null : mark, rows, box };
  }, TAG);
  const panel = () => pg.evaluate(() => { const r = document.querySelector('#pp-rvt [data-rvt-param="Mark"]'); if (!r) return null; return { value: r.querySelector('input').value, src: r.querySelector('.dm-src').textContent }; });
  async function select(guid) {
    await pg.evaluate(g => window.Bonsai.selectByGuid(g), guid);
    try { await pg.waitForSelector('#pp-rvt [data-rvt-param="Mark"]', { timeout: 20000 }); } catch (e) { /* the panel check reports it */ }
  }
  try {
    await pg.goto(url, { waitUntil: 'load', timeout: 120000 }); await pg.evaluate(() => { try { localStorage.clear(); } catch (e) { } });
    await pg.goto(url, { waitUntil: 'load', timeout: 120000 });
    await openFixture();
    const s0 = await state();
    const sp = logs.find(l => /§RVT_SAVED_PARAMS/.test(l)) || '';
    say(sp || '§RVT_SAVED_PARAMS (no line)'); say(`§W_RVT_PROP_EDIT window tag=${TAG} guid=${s0.guid} fid=${s0.fid} db_mark=${JSON.stringify(s0.mark)} rows=${s0.rows.length}`);
    const nMark = +((sp.match(/ mark=(\d+)/) || [])[1] || 0);
    check('P1 READ', 'the reader\'s Mark reaches the opened DB', s0.guid ? (nMark > 0 && s0.mark === '93') : null, `saved_params_mark=${nMark} db_mark=${JSON.stringify(s0.mark)} (rvt-elements: "93")`);
    if (!s0.guid || s0.fid == null) { check('SESSION', 'the window is an editable part of the opened model', null, `guid=${s0.guid} fid=${s0.fid}`); throw new Error('no window part'); }
    await select(s0.guid);
    const p0 = await panel();
    check('P2 PANEL', 'the Revit block shows the reader\'s value', p0 ? p0.value === '93' && p0.src === 'Revit' : false, JSON.stringify(p0));
    await pg.evaluate(v => { const i = document.querySelector('#pp-rvt [data-rvt-input="Mark"]'); i.value = v; document.querySelector('#pp-rvt [data-rvt-set="Mark"]').click(); }, NEWV);
    await new Promise(r => setTimeout(r, 2500));
    const s1 = await state(), p1 = await panel(), act = s1.rows.filter(r => !r.undone);
    check('P3 SET', 'the edit is ONE signed op-log row with the reader\'s value as expect', act.length === 1 && act[0].path === 'rvt.ALL_MODEL_MARK' && act[0].value === NEWV && act[0].expect === '93' && p1 && p1.value === NEWV && p1.src === 'you',
      `active_rows=${JSON.stringify(act)} panel=${JSON.stringify(p1)}`);
    const d = s0.box && s1.box ? Math.max(...s0.box.map((v, i) => Math.abs(v - s1.box[i]))) : null;
    check('P4 GEOM', 'a text edit does not move the window', d === null ? null : d === 0, `box_before=${JSON.stringify(s0.box && s0.box.map(v => +v.toFixed(4)))} max_diff_m=${d}`);
    if (!RED) {
      const tail = () => pg.evaluate(() => { const o = window.Bonsai.oplog, x = o._geomOps(); return { n: x.length, cursor: o.cursor, last: x.slice(-2).map(y => [y.id, y.op_type, y.undone ? 1 : 0]) }; });
      // P6 in the SAME session (the Modeller's history bar is per session: after a reload Ctrl+Z reaches no earlier row, measured, any op kind; see the spec)
      const u0 = await tail(); await pg.evaluate(() => window.__doUndo()); await new Promise(r => setTimeout(r, 2000));
      await select(s0.guid); const s3 = await state(), p3 = await panel(), u1 = await tail();
      // _geomOps() is the LIVE list (an undone row leaves it; the kernel row stays with undone=1): the row must leave it, the panel go back to Revit's value
      check('P6 UNDO', 'the shipped Ctrl+Z path takes the edit back', s3.rows.length === 0 && u1.n === u0.n - 1 && p3 && p3.value === '93' && p3.src === 'Revit', `live_rows_on_window=${s3.rows.length} live_ops ${u0.n}->${u1.n} panel=${JSON.stringify(p3)}`);
      await pg.evaluate(() => window.__doRedo ? window.__doRedo() : null); await new Promise(r => setTimeout(r, 2000));
      const s4 = await state();
      say('§W_RVT_PROP_EDIT redo active_rows=' + s4.rows.filter(r => !r.undone).length + ' (redo hook ' + (await pg.evaluate(() => !!window.__doRedo)) + ')');
      if (!s4.rows.some(r => !r.undone)) { await select(s0.guid); await pg.evaluate(v => { const i = document.querySelector('#pp-rvt [data-rvt-input="Mark"]'); i.value = v; document.querySelector('#pp-rvt [data-rvt-set="Mark"]').click(); }, NEWV); await new Promise(r => setTimeout(r, 2500)); }
      await pg.reload({ waitUntil: 'load', timeout: 120000 }); await openFixture();
      const s2 = await state(); await select(s2.guid); const p2 = await panel(), act2 = s2.rows.filter(r => !r.undone);
      check('P5 RELOAD', 'the edit survives a reload + reopen', act2.length === 1 && act2[0].value === NEWV && p2 && p2.value === NEWV && p2.src === 'you', `active_rows=${act2.length} panel=${JSON.stringify(p2)}`);
      const t0 = await tail(); await pg.evaluate(() => window.__doUndo()); await new Promise(r => setTimeout(r, 2000)); const t1 = await tail();
      say('§W_RVT_PROP_EDIT post_reload_undo before=' + JSON.stringify(t0) + ' after=' + JSON.stringify(t1) + ' (finding, not judged: the history bar is per session)');
    }
  } catch (e) { say('§W_RVT_PROP_EDIT_ERROR ' + (e && e.message)); fail++; }
  logs.filter(l => /§RVT_(OPEN|PARAM)|PAGEERROR/.test(l)).slice(0, 30).forEach(l => say('  log: ' + l.slice(0, 300)));
  say(`§W_RVT_PROP_EDIT_VERDICT ${RED ? 'RED-RUN ' : ''}${fail ? 'FAIL' : (inconclusive ? 'INCONCLUSIVE' : 'PASS')} fail=${fail} inconclusive=${inconclusive}`);
  process.exitCode = fail ? 1 : 0;
  await br.close(); server.close();
})();
