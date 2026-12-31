#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-PIPE-SAVEBACK. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-W8-PIPE-DUCT step 2. Read the log after EVERY run; exit 0 is not evidence. Data only, never a picture.
// ISSUE IT EXPOSES: a duct taken hold of in the Modeller could be moved, priced and undone, and its move was then left out of the saved .rvt. Does the same move now arrive
//   in the file the user gets, through the page's own Save back, and is a part that may not be written (a flexible duct) still said, by name?
// Chain (headless Chromium): the local instrument · the Modeller opens a public .rvt with ducts · FileServices.hold on several straight ducts and on a flexible one · each moved by the page's own move path · ONE Save back ·
//   PS1 each straight one is applied and its line says the joined parts stay; the flexible one is listed with the instrument's reason; the panel shows the same
//   PS2 the downloaded file, reopened by the reader: both ends of each straight duct by the vector (1e-5 ft), the flexible one and every other element as before
//   PS3 the file the user opened is untouched
//   PS4 the moved ducts went into the copy in ONE write (§RVT-ONE-WRITE: the instrument's own log)
//   RED the table without the pipe and duct rows: the same edits give no written file
// usage: RVT_FILE=<a public HVAC sample> VAULT_BIN=<rvt-vault> RVTIO_NONET=<rvtio_nonet.sh> RVTMOVE_BIN=<rvtmove> RVT_BIN=<dir of rvt-elements> OUTDIR=<dir> node modeller/tests/witness_rvt_pipe_saveback_ui.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process'), net = require('net');
const ROOT = path.join(__dirname, '..', '..'), H = process.env.HOME, E = process.env, CACHE = path.join(H, '.cache/rvt_bridge');
const RVT = E.RVT_FILE || '', VAULT = E.VAULT_BIN || '', NONET = E.RVTIO_NONET || path.join(CACHE, 'work/rvtio_nonet.sh'), MOVE = E.RVTMOVE_BIN || path.join(CACHE, 'rvtmove-bin4/rvtmove'), RVT_BIN = E.RVT_BIN || '', OUT = E.OUTDIR || '';
const say = s => console.log(s), sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'), sleep = ms => new Promise(r => setTimeout(r, ms));
const lost = [RVT, VAULT, NONET, MOVE, path.join(RVT_BIN, 'rvt-elements')].filter(f => !f || !fs.existsSync(f));
if (lost.length || !OUT) { say('§W_RVT_PIPE_SAVEBACK verdict=INCONCLUSIVE missing=' + JSON.stringify(lost) + ' outdir=' + !!OUT); process.exit(2); }
const puppeteer = require(path.join(H, 'bim-compiler', 'node_modules', 'puppeteer'));
let fail = [], judged = 0; const check = (id, ok, t) => { judged++; if (!ok) fail.push(id); say('§W_RVT_PIPE_SAVEBACK_' + id + ' ' + t + ' → ' + (ok ? 'PASS' : 'FAIL')); };
const read = f => { const o = cp.spawnSync(path.join(RVT_BIN, 'rvt-elements'), [f], { encoding: 'utf8', maxBuffer: 1 << 30 }), m = new Map(); let x = JSON.parse(o.stdout); (x.elements || x).forEach(e => m.set(e.id, e)); return m; };
const fv = (e, k) => (e.fields.find(f => f.name === k) || {}).value, ends = e => ['start_x', 'start_y', 'start_z', 'end_x', 'end_y', 'end_z'].map(k => fv(e, 'm_duct_' + k)), same = (a, b) => JSON.stringify(Object.assign({}, a, { byte_range: 0 })) === JSON.stringify(Object.assign({}, b, { byte_range: 0 }));
const D = [0.3, -0.2, 0.1], MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.readdirSync(OUT).filter(f => /\.(rvt|json|crdownload)$/.test(f)).forEach(f => fs.unlinkSync(path.join(OUT, f)));   // this witness's own downloads of an earlier run
  const before = read(RVT), sha0 = sha(RVT); delete process.env.DBUS_SESSION_BUS_ADDRESS;
  const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = p === '/__fixture.rvt' ? RVT : path.join(ROOT, path.normalize(p)); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const vport = await new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  const vlog = fs.openSync(path.join(OUT, 'vault.log'), 'w'), vault = cp.spawn(VAULT, ['--port', String(vport), '--rvtio-nonet', NONET, '--rvtmove', MOVE], { stdio: ['ignore', vlog, vlog] });
  const br = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--js-flags=--max-old-space-size=4096', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const pg = await br.newPage(), L = []; pg.on('console', m => { const t = m.text(); if (/§RVT|§SERVICE-HELD|§FILE-SERVICES/.test(t)) L.push(t); }); pg.on('pageerror', e => L.push('PAGEERROR ' + e.message));
    await pg.evaluateOnNewDocument(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);
    await (await pg.target().createCDPSession()).send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
    await pg.goto(`http://127.0.0.1:${server.address().port}/modeller/modeller.html`, { waitUntil: 'load', timeout: 60000 }); await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 60000 });
    await pg.evaluate(async n => { window.__openRvt(new File([await (await fetch('/__fixture.rvt')).blob()], n)); }, 'sample.rvt');
    for (let i = 0; i < 1200 && !L.some(l => /§FILE-SERVICES building=/.test(l)); i++) await sleep(250);
    say('  ' + (L.find(l => /§FILE-SERVICES building=/.test(l)) || 'no §FILE-SERVICES line').slice(0, 200)); await sleep(1500);
    const parts = await pg.evaluate(async () => { const db = await window.OpenBuildingDb.get(); return db.exec("SELECT s.guid, s.tag FROM element_source_id s JOIN elements_meta m ON m.guid = s.guid WHERE m.ifc_class = 'IfcDuctSegment' ORDER BY CAST(s.tag AS INTEGER)")[0].values.filter(r => window.FileServices.has(r[0])).map(r => ({ guid: r[0], id: +r[1] })); });
    const far = e => Math.max(...ends(e).slice(0, 3).map(Math.abs)) > 30, straight = parts.filter(p => before.get(p.id) && before.get(p.id).class_name === 'Duct' && far(before.get(p.id))).slice(0, 5), flex = parts.find(p => before.get(p.id) && before.get(p.id).class_name === 'FlexDuct');
    say(`  ducts_seen=${parts.length} straight=${straight.map(p => p.id)} flexible=${flex && flex.id}`); if (straight.length < 2 || !flex) throw new Error('fewer than two straight ducts or no flexible duct among the parts seen');
    for (const p of [...straight, flex]) { const fid = await pg.evaluate(async (g, d) => { await window.FileServices.hold(g); window.Bonsai.selectByGuid(g); await new Promise(r => setTimeout(r, 900)); await window.__commitMove(d[0], d[1], d[2]); await new Promise(r => setTimeout(r, 900)); return (window.__arcFidByGuid || {})[g]; }, p.guid, D); say(`  held and moved id=${p.id} fid=${fid}`); }
    const save = async red => { await pg.evaluate(async (port, red) => { window.__rvtVaultPort = port; window.__rvtHandback = null; const o = document.getElementById('rvt-handback'); if (o) o.remove(); const t = await (await fetch('rvt_write_capability.json')).json(); if (red) t.cells = t.cells.filter(c => !/IfcDuctSegment/.test(c.element_class || '')); window.__rvtCapTable = t; await window.RvtParams.saveBack({}); }, vport, red); await sleep(2500);
      return pg.evaluate(() => ({ hb: window.__rvtHandback, dom: Array.from(document.querySelectorAll('#rvt-handback .rvt-hb-row')).map(d => d.textContent) })); };
    const red = await save(true), got0 = fs.readdirSync(OUT).filter(f => /\.edited\.rvt$/.test(f)); check('RED', !got0.length && red.hb.rows.every(r => r.status !== 'applied') && red.hb.rows.length >= 2, `without the table's pipe and duct rows: files=${got0.length} rows=${JSON.stringify(red.hb.rows.map(r => r.reason))}`);
    const r = await save(false), rows = r.hb.rows || [], a = rows.filter(x => x.status === 'applied'), y = rows.filter(x => x.status !== 'applied'), ids = straight.map(p => p.id), joined = id => new Set(before.get(id).fields.filter(f => /^m_connector_\d+_element$/.test(f.name)).map(f => f.id)).size;
    const said = ids.filter(id => a.some(x => x.what.includes('element ' + id + ' ') && x.what.includes(`(the ${joined(id)} it is joined to stay where they were`)));
    check('PS1', a.length === ids.length && said.length === ids.length && y.length === 1 && y[0].what.includes('element ' + flex.id + ' ') && /^flexible_not_measured/.test(y[0].reason) && r.dom.length === ids.length + 1, `asked=${ids.length + 1} applied=${a.length} lines_naming_their_duct_and_its_joints=${said.length} not=${JSON.stringify(y.map(x => x.what + ': ' + x.reason.slice(0, 40)))} panel=${r.dom.length}`);
    const f = fs.readdirSync(OUT).filter(f => /\.edited\.rvt$/.test(f)).map(f => path.join(OUT, f)); if (f.length !== 1) check('PS2', false, 'downloaded files=' + f.length);
    else { const after = read(f[0]), off = Math.max(...ids.flatMap(id => { const p = ends(before.get(id)); return ends(after.get(id)).map((v, i) => Math.abs(v - p[i] - D[i % 3] / 0.3048)); })), other = [...before.keys()].filter(i => !ids.includes(i) && !(after.get(i) && same(before.get(i), after.get(i))));
      check('PS2', off < 1e-5 && !other.length && after.size === before.size, `ducts=${ids.length} ends off the vector by at most ${off.toExponential(2)} ft; other elements that read otherwise=${other.length} of ${before.size - ids.length}`); }
    check('PS3', sha(RVT) === sha0, 'the opened file has its bytes');
    const vl = fs.readFileSync(path.join(OUT, 'vault.log'), 'utf8'), one = vl.match(/^§VAULT_ONE_WRITE .*$/mg) || [];
    check('PS4', one.length === 1 && new RegExp(`parts=${straight.length} records=\\d+ ok=true`).test(one[0]), `one_writes=${one.length} ${(one[0] || '').slice(0, 90)} ${(vl.match(/^§VAULT_APPLY .*$/mg) || []).pop() || ''}`.slice(0, 300));
    L.filter(l => /§RVTDELTA|§RVT_HANDBACK|PAGEERROR/.test(l)).forEach(l => say('  ' + l.slice(0, 260)));
  } catch (e) { fail.push('RUN'); say('§W_RVT_PIPE_SAVEBACK_RUN ' + e.message.split('\n')[0] + ' → FAIL'); }
  finally { await br.close().catch(() => { }); vault.kill(); server.close(); }
  say(`§W_RVT_PIPE_SAVEBACK verdict=${judged < 5 && !fail.length ? 'INCONCLUSIVE' : fail.length ? 'FAIL ' + fail.join(',') : 'PASS'} judged=${judged} revit=not_opened`); process.exit(fail.length ? 1 : judged < 5 ? 2 : 0);
})();
