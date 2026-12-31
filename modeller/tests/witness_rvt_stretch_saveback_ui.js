#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-STRETCH-SAVEBACK. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-W8-STRETCH. Read the log after EVERY run; exit 0 is not evidence. Data only, never a picture.
// ISSUE IT EXPOSES: a duct taken hold of in the Modeller could be made longer or shorter, priced and undone, and that was left out of the saved .rvt. Does the same scale now arrive
//   in the file the user gets, through the page's own Save back, with the open joint said, and is one that may not be written still said, by name?
// Chain (headless Chromium): the local instrument · the Modeller opens a public .rvt with ducts · FileServices.hold on straight ducts lying on an axis · each scaled by the page's own scale path (one longer, one
//   shorter, one on two axes) · ONE Save back ·
//   SS1 the longer and the shorter one are applied, each line saying its axis, both lengths and the joint left open; the one scaled on two axes is listed, not written
//   SS2 the downloaded file, reopened by the reader: the high end of each by (factor - 1) x length, the low end where it was (1e-5 ft), the third duct and every other element as before
//   SS3 the file the user opened is untouched
//   RED the table without the pipe and duct scale rows: the same edits give no written file
// usage: RVT_FILE=<a public HVAC sample> VAULT_BIN=<rvt-vault> RVTIO_NONET=<rvtio_nonet.sh> RVTMOVE_BIN=<rvtmove> RVT_BIN=<dir of rvt-elements> OUTDIR=<dir> node modeller/tests/witness_rvt_stretch_saveback_ui.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process'), net = require('net');
const ROOT = path.join(__dirname, '..', '..'), H = process.env.HOME, E = process.env, CACHE = path.join(H, '.cache/rvt_bridge');
const RVT = E.RVT_FILE || '', VAULT = E.VAULT_BIN || '', NONET = E.RVTIO_NONET || path.join(CACHE, 'work/rvtio_nonet.sh'), MOVE = E.RVTMOVE_BIN || path.join(CACHE, 'rvtmove-bin4/rvtmove'), RVT_BIN = E.RVT_BIN || '', OUT = E.OUTDIR || '';
const say = s => console.log(s), sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'), sleep = ms => new Promise(r => setTimeout(r, ms));
const lost = [RVT, VAULT, NONET, MOVE, path.join(RVT_BIN, 'rvt-elements')].filter(f => !f || !fs.existsSync(f));
if (lost.length || !OUT) { say('§W_RVT_STRETCH_SAVEBACK verdict=INCONCLUSIVE missing=' + JSON.stringify(lost) + ' outdir=' + !!OUT); process.exit(2); }
const puppeteer = require(path.join(H, 'bim-compiler', 'node_modules', 'puppeteer'));
let fail = [], judged = 0; const check = (id, ok, t) => { judged++; if (!ok) fail.push(id); say('§W_RVT_STRETCH_SAVEBACK_' + id + ' ' + t + ' → ' + (ok ? 'PASS' : 'FAIL')); };
const read = f => { const o = cp.spawnSync(path.join(RVT_BIN, 'rvt-elements'), [f], { encoding: 'utf8', maxBuffer: 1 << 30 }), m = new Map(); let x = JSON.parse(o.stdout); (x.elements || x).forEach(e => m.set(e.id, e)); return m; };
const fv = (e, k) => (e.fields.find(f => f.name === k) || {}).value, ends = e => [['start_x', 'start_y', 'start_z'], ['end_x', 'end_y', 'end_z']].map(p => p.map(k => fv(e, 'm_duct_' + k))), same = (a, b) => JSON.stringify(Object.assign({}, a, { byte_range: 0 })) === JSON.stringify(Object.assign({}, b, { byte_range: 0 }));
const axisOf = e => { const [a, b] = ends(e), off = [0, 1, 2].filter(k => Math.abs(b[k] - a[k]) > 1e-6); return off.length === 1 ? off[0] : null; }, len = e => Math.hypot(...[0, 1, 2].map(k => ends(e)[1][k] - ends(e)[0][k]));
const connectors = e => e.fields.map(f => /^m_connector_(\d+)_element$/.exec(f.name)).filter(Boolean).map(m => +m[1]);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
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
    // straight ducts on an axis, joined at their ends only, away from the project's zero, longer than 1.5 ft and of no length that is also a size
    const fit = p => { const e = before.get(p.id); if (!e || e.class_name !== 'Duct' || axisOf(e) == null || connectors(e).some(n => n > 1)) return false; const l = len(e), w = fv(e, 'm_curve_width'); return l > 2.5 && Math.abs(l - w) > 0.01 && Math.abs(l - 2 * w) > 0.01 && Math.max(...ends(e)[0].map(Math.abs)) > 30; };
    const good = parts.filter(fit), a = good[0], b = good.find(p => a && p.id !== a.id && axisOf(before.get(p.id)) !== axisOf(before.get(a.id))) || good[1], c = good.find(p => a && b && p.id !== a.id && p.id !== b.id);
    say(`  ducts_seen=${parts.length} usable=${good.length} longer=${a && a.id} shorter=${b && b.id} two_axes=${c && c.id}`); if (!a || !b || !c) throw new Error('fewer than three straight ducts on an axis among the parts seen');
    const PLAN = [[a, 1.5, false], [b, 0.75, false], [c, 1.25, true]];
    for (const [p, f, both] of PLAN) { const ax = 'xyz'[axisOf(before.get(p.id))], other = 'xyz'[(axisOf(before.get(p.id)) + 1) % 3]; const fid = await pg.evaluate(async (g, ax, other, f, both) => { await window.FileServices.hold(g); window.Bonsai.selectByGuid(g); await new Promise(r => setTimeout(r, 900)); await window.__commitScale(ax, f); if (both) { await new Promise(r => setTimeout(r, 900)); await window.__commitScale(other, f); } await new Promise(r => setTimeout(r, 900)); return (window.__arcFidByGuid || {})[g]; }, p.guid, ax, other, f, both); say(`  held and scaled id=${p.id} fid=${fid} axis=${ax}${both ? '+' + other : ''} x${f}`); }
    const save = async red => { await pg.evaluate(async (port, red) => { window.__rvtVaultPort = port; window.__rvtHandback = null; const o = document.getElementById('rvt-handback'); if (o) o.remove(); const t = await (await fetch('rvt_write_capability.json')).json(); if (red) t.cells = t.cells.filter(c => !(c.op_kind === 'GEOM_SCALE' && /IfcDuctSegment/.test(c.element_class || ''))); window.__rvtCapTable = t; await window.RvtParams.saveBack({}); }, vport, red); await sleep(2500);
      return pg.evaluate(() => ({ hb: window.__rvtHandback, dom: Array.from(document.querySelectorAll('#rvt-handback .rvt-hb-row')).map(d => d.textContent) })); };
    const red = await save(true), got0 = fs.readdirSync(OUT).filter(f => /\.edited\.rvt$/.test(f)); check('RED', !got0.length && red.hb.rows.length >= 2 && red.hb.rows.every(r => r.status !== 'applied'), `without the table's scale rows: files=${got0.length} rows=${JSON.stringify(red.hb.rows.map(r => r.reason))}`);
    const r = await save(false), rows = r.hb.rows || [], ok = rows.filter(x => x.status === 'applied'), no = rows.filter(x => x.status !== 'applied');
    const said = [[a, 1.5], [b, 0.75]].filter(([p, f]) => { const l = len(before.get(p.id)) * 0.3048; return ok.some(x => x.what.includes(`length of element ${p.id} x ${f.toFixed(3)} along ${'xyz'[axisOf(before.get(p.id))]}`) && x.what.includes(`(${l.toFixed(3)} to ${(l * f).toFixed(3)} m)`) && /joined at its moved end stayed where/.test(x.what)); });
    check('SS1', ok.length === 2 && said.length === 2 && no.length === 1 && /^stretch_on_more_than_one_axis/.test(no[0].reason) && r.dom.length === 3, `asked=3 applied=${ok.length} lines_saying_axis_lengths_and_open_joint=${said.length} not=${JSON.stringify(no.map(x => x.what + ': ' + x.reason))} panel=${r.dom.length} first="${(ok[0] || {}).what}"`);
    const f = fs.readdirSync(OUT).filter(f => /\.edited\.rvt$/.test(f)).map(f => path.join(OUT, f)); if (f.length !== 1) check('SS2', false, 'downloaded files=' + f.length);
    else { const after = read(f[0]), ids = [a.id, b.id];
      const off = Math.max(...[[a, 1.5], [b, 0.75]].map(([p, q]) => { const s = before.get(p.id), ax = axisOf(s), u = ends(s), v = ends(after.get(p.id)), hi = u[1][ax] > u[0][ax] ? 1 : 0, want = u.map(x => x.slice()); want[hi][ax] += (q - 1) * len(s);
        const miss = w => Math.max(...[0, 1].flatMap(i => [0, 1, 2].map(k => Math.abs(v[i][k] - w[i][k])))); return Math.min(miss(want), miss([want[1], want[0]])); }));   // the reader may name start and end the other way
      const other = [...before.keys()].filter(i => !ids.includes(i) && !(after.get(i) && same(before.get(i), after.get(i))));
      check('SS2', off < 1e-5 && !other.length && after.size === before.size, `ducts=2 ends off where they must stand by at most ${off.toExponential(2)} ft; other elements that read otherwise=${other.length} of ${before.size - 2}`); }
    check('SS3', sha(RVT) === sha0, 'the opened file has its bytes');
    say('  ' + ((fs.readFileSync(path.join(OUT, 'vault.log'), 'utf8').match(/^§VAULT_APPLY .*$/mg) || []).pop() || 'no §VAULT_APPLY line'));
    L.filter(l => /§RVTDELTA|§RVT_HANDBACK|PAGEERROR/.test(l)).forEach(l => say('  ' + l.slice(0, 260)));
  } catch (e) { fail.push('RUN'); say('§W_RVT_STRETCH_SAVEBACK_RUN ' + e.message.split('\n')[0] + ' → FAIL'); }
  finally { await br.close().catch(() => { }); vault.kill(); server.close(); }
  say(`§W_RVT_STRETCH_SAVEBACK verdict=${judged < 4 && !fail.length ? 'INCONCLUSIVE' : fail.length ? 'FAIL ' + fail.join(',') : 'PASS'} judged=${judged} revit=not_opened`); process.exit(fail.length ? 1 : judged < 4 ? 2 : 0);
})();
