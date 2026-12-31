#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-INSULATED-SAVEBACK. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-W8-INSULATION. Read the log after EVERY run; exit 0 is not evidence. Data only, never a picture.
// ISSUE IT EXPOSES: Save back moved a pipe in the .rvt and left the insulation that covers it at the old place, and no line told the person. Is such an edit now refused, by name, and nothing of it written?
// Chain (headless Chromium): the local instrument · the Modeller opens a public .rvt with insulated pipes · one insulated pipe moved, one insulated pipe made longer, one plain pipe moved, by the page's own paths · Save back ·
//   IS1 the parts the page holds as covered = the reader's own (m_insulation_host), by id and by insulation
//   IS2 both insulated edits are refused, each line naming the pipe and its insulation; the plain pipe is written
//   IS3 the downloaded file, reopened by the reader: the plain pipe off by the vector, every other element (the insulated pipes and their insulation) as before
//   RED the covers withheld from the page, the same edits again. GUARD=no (the released instrument): the insulated pipe IS written, its insulation stays where it was, and no line says so: the fault this
//       witness is for, read in the file. GUARD=yes (an instrument with the check of §RVT-W8-INSULATION): the instrument refuses it by name
// On page code from before the change IS1 and IS2 fail.
// usage: GUARD=yes|no RVT_FILE=<public Golden Nugget services sample> VAULT_BIN=<rvt-vault> RVTIO_NONET=<rvtio_nonet.sh> RVTMOVE_BIN=<rvtmove> RVT_BIN=<dir of rvt-elements> OUTDIR=<dir> node modeller/tests/witness_rvt_insulated_saveback_ui.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process'), net = require('net');
const ROOT = path.join(__dirname, '..', '..'), H = process.env.HOME, E = process.env, CACHE = path.join(H, '.cache/rvt_bridge'), GUARD = E.GUARD || '';
const RVT = E.RVT_FILE || '', VAULT = E.VAULT_BIN || '', NONET = E.RVTIO_NONET || path.join(CACHE, 'work/rvtio_nonet.sh'), MOVE = E.RVTMOVE_BIN || path.join(CACHE, 'rvtmove-bin4/rvtmove'), RVT_BIN = E.RVT_BIN || '', OUT = E.OUTDIR || '';
const say = s => console.log(s), sleep = ms => new Promise(r => setTimeout(r, ms));
const lost = [RVT, VAULT, NONET, MOVE, path.join(RVT_BIN, 'rvt-elements')].filter(f => !f || !fs.existsSync(f));
if (lost.length || !OUT || !/^(yes|no)$/.test(GUARD)) { say('§W_RVT_INSULATED_SAVEBACK verdict=INCONCLUSIVE missing=' + JSON.stringify(lost) + ' outdir=' + !!OUT + ' guard=' + GUARD); process.exit(2); }
const puppeteer = process.argv[2] === '--slim' ? null : require(path.join(H, 'bim-compiler', 'node_modules', 'puppeteer'));
let fail = [], judged = 0; const check = (id, ok, t) => { judged++; if (!ok) fail.push(id); say('§W_RVT_INSULATED_SAVEBACK_' + id + ' ' + t + ' → ' + (ok ? 'PASS' : 'FAIL')); };
// one element = {id, cls, ends, host, digest of all it reads as but its place in the file}: the reader's own answer is hundreds of MB, so a child process reduces it
if (process.argv[2] === '--slim') {
  const o = cp.spawnSync(path.join(RVT_BIN, 'rvt-elements'), [process.argv[3]], { encoding: 'utf8', maxBuffer: 1 << 30 }), x = JSON.parse(o.stdout), num = (e, k) => (e.fields.find(f => f.name === k) || {});
  fs.writeFileSync(process.argv[4], JSON.stringify((x.elements || x).map(e => ({ id: e.id, cls: e.class_name, host: num(e, 'm_insulation_host').id, ends: e.class_name === 'Pipe' ? ['start', 'end'].map(w => ['x', 'y', 'z'].map(k => num(e, `m_pipe_axis_${w}_${k}`).value)) : null,
    digest: crypto.createHash('sha256').update(JSON.stringify(Object.assign({}, e, { byte_range: 0 }))).digest('hex') })))); process.exit(0);
}
const read = f => { const t = path.join(OUT, 'slim.json'), o = cp.spawnSync(process.execPath, [__filename, '--slim', f, t], { encoding: 'utf8' }); if (o.status !== 0) throw new Error('the reader gave no elements: ' + (o.stderr || '').slice(0, 200)); const m = new Map(JSON.parse(fs.readFileSync(t, 'utf8')).map(e => [e.id, e])); fs.unlinkSync(t); return m; };
const ends = e => e.ends, same = (a, b) => a.digest === b.digest;
const axisOf = e => { const [a, b] = ends(e), off = [0, 1, 2].filter(k => Math.abs(b[k] - a[k]) > 1e-6); return off.length === 1 ? off[0] : null; }, len = e => { const [a, b] = ends(e); return Math.hypot(...[0, 1, 2].map(k => b[k] - a[k])); };
// the reader's IFC with the bodies of everything but the pipes left out (81 of its 100 MB): every element, link and property stays, so the open fits a 5 GB cap
function lean(ifc) {
  const L = ifc.split('\n'), line = new Map(), kept = new Set(), styled = [], todo = []; let bodies = 0;
  L.forEach((t, i) => {
    const m = /^#(\d+)=\s*(IFC[A-Z0-9]+)\(/.exec(t); if (!m) return;
    if (m[2] !== 'IFCPIPESEGMENT') { const u = t.replace(/^(#\d+=\s*IFC[A-Z0-9]+\('[^']{22}',(?:#\d+|\$),(?:(?:'(?:[^']|'')*'|\$),){3}#\d+,)#\d+,/, '$1$,'); if (u !== t) { L[i] = t = u; bodies++; } }
    line.set(m[1], i); if (/^#\d+=\s*IFC[A-Z0-9]+\('[^']{22}',/.test(t) || m[2] === 'IFCMAPCONVERSION') todo.push(m[1]); else if (m[2] === 'IFCSTYLEDITEM') styled.push([m[1], (/\(#(\d+)/.exec(t) || [])[1]]);
  });
  const walk = () => { while (todo.length) { const k = todo.pop(); if (kept.has(k) || !line.has(k)) continue; kept.add(k); const r = L[line.get(k)].slice(1).match(/#\d+/g); if (r) r.forEach(x => todo.push(x.slice(1))); } };
  walk(); styled.forEach(([k, of]) => { if (kept.has(of)) todo.push(k); }); walk();
  line.forEach((i, k) => { if (!kept.has(k)) L[i] = null; });
  return { ifc: L.filter(t => t !== null).join('\n'), bodies };
}
const D = [0.3, -0.2, 0.1], MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
const off = (a, b, d) => { const miss = q => Math.max(...[0, 1].flatMap(i => [0, 1, 2].map(k => Math.abs(q[i][k] - a[i][k] - d[k] / 0.3048)))); return Math.min(miss(b), miss([b[1], b[0]])); };   // the reader may name a pipe's ends the other way
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const wipe = () => fs.readdirSync(OUT).filter(f => /\.(rvt|json|crdownload)$/.test(f)).forEach(f => fs.unlinkSync(path.join(OUT, f))); wipe();   // this witness's own downloads
  const before = read(RVT), cover = new Map(); delete process.env.DBUS_SESSION_BUS_ADDRESS;
  before.forEach(e => { const h = e.host; if (h != null) cover.set(h, (cover.get(h) || []).concat(e.id)); });
  say(`  the reader: elements=${before.size} covered_parts=${cover.size}`);
  if (!cover.size) { say('§W_RVT_INSULATED_SAVEBACK verdict=INCONCLUSIVE no insulated part in this file'); process.exit(2); }
  const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = p === '/__fixture.rvt' ? RVT : path.join(ROOT, path.normalize(p)); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const vport = await new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  const vlog = fs.openSync(path.join(OUT, 'vault.log'), 'w'), vault = cp.spawn(VAULT, ['--port', String(vport), '--rvtio-nonet', NONET, '--rvtmove', MOVE], { stdio: ['ignore', vlog, vlog] });
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--js-flags=--max-old-space-size=4096', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const pg = await br.newPage(), L = []; pg.on('console', m => { const t = m.text(); if (/§RVT|§SERVICE-HELD|§FILE-SERVICES/.test(t)) L.push(t); if (/§RVT_CACHE|§RVT_OPEN|§RVT_TYPES|§FILE-SERVICES building=/.test(t)) say('  page: ' + t.slice(0, 220)); }); pg.on('pageerror', e => L.push('PAGEERROR ' + e.message));
    await pg.evaluateOnNewDocument(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);
    await (await pg.target().createCDPSession()).send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
    await pg.goto(`http://127.0.0.1:${server.address().port}/modeller/modeller.html`, { waitUntil: 'load', timeout: 60000 }); await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 60000 });
    // the sample is 97 MB: the tab's own reader reads it into the app's convert-once store (LargeRVT §4b); the open then takes it from there, as for any file opened before.
    // The reader is the same one; of what it wrote, lean() leaves out the bodies this test does not look at. The .rvt that is written into is the whole file.
    const kept = await pg.evaluate(async src => { const lean = new Function('return ' + src)(); if (!window.RvtSavedParams) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../viewer/rvt_saved_params.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      const f = new File([await (await fetch('/__fixture.rvt')).blob()], 'sample.rvt'), r = await window.RvtSavedParams.cached(f, { base: '../viewer/', convert: async () => { const c = await window.RvtSavedParams.convertInTab(f, '../viewer/'); if (!c.ok) return c; const n = c.ifc.length, l = lean(c.ifc); c.ifc = l.ifc; c.note = `ifc_bytes=${n} bodies_left_out=${l.bodies} kept_bytes=${l.ifc.length}`; return c; } }); return r.ok ? r.note : r.error; }, lean.toString()); say('  converted by the tab reader: ' + kept);
    await pg.reload({ waitUntil: 'load', timeout: 60000 }); await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 60000 });
    await pg.evaluate(async n => { window.__openRvt(new File([await (await fetch('/__fixture.rvt')).blob()], n)); }, 'sample.rvt');
    for (let i = 0; i < 2400 && !L.some(l => /§FILE-SERVICES building=|§RVT_OPEN_FAIL/.test(l)); i++) await sleep(250);
    say('  ' + (L.find(l => /§FILE-SERVICES building=/.test(l)) || L.filter(l => /§RVT_OPEN/.test(l)).pop() || 'no §FILE-SERVICES line').slice(0, 200)); await sleep(1500);
    const held = await pg.evaluate(() => (window.__rvtSource && window.__rvtSource.types && window.__rvtSource.types.covers) || {});
    const norm = m => JSON.stringify([...m].map(([k, v]) => [+k, v.map(Number).sort((a, b) => a - b)]).sort((a, b) => a[0] - b[0]));
    check('IS1', norm(cover) === norm(new Map(Object.entries(held))), `covered parts: page=${Object.keys(held).length} reader=${cover.size}`);
    const parts = await pg.evaluate(async () => { const db = await window.OpenBuildingDb.get(); return db.exec("SELECT s.guid, s.tag FROM element_source_id s JOIN elements_meta m ON m.guid = s.guid WHERE m.ifc_class = 'IfcPipeSegment' ORDER BY CAST(s.tag AS INTEGER)")[0].values.filter(r => window.FileServices.has(r[0])).map(r => ({ guid: r[0], id: +r[1] })); });
    const fit = p => { const e = before.get(p.id); return e && e.cls === 'Pipe' && axisOf(e) != null && len(e) > 2.5 && Math.max(...ends(e)[0].map(Math.abs)) > 30; };
    const good = parts.filter(fit), ins = good.filter(p => cover.has(p.id)), a = ins[0], c = ins[1], b = good.find(p => !cover.has(p.id));
    say(`  pipes_seen=${parts.length} usable=${good.length} insulated=${ins.length} move_insulated=${a && a.id} lengthen_insulated=${c && c.id} move_plain=${b && b.id}`); if (!a || !b || !c) throw new Error('fewer than two insulated pipes or no plain one among the parts seen');
    for (const [p, stretch] of [[a, false], [b, false], [c, true]]) { const fid = await pg.evaluate(async (g, d, ax) => { await window.FileServices.hold(g); window.Bonsai.selectByGuid(g); await new Promise(r => setTimeout(r, 900)); if (ax) await window.__commitScale(ax, 1.5); else await window.__commitMove(d[0], d[1], d[2]); await new Promise(r => setTimeout(r, 900)); return (window.__arcFidByGuid || {})[g]; }, p.guid, D, stretch ? 'xyz'[axisOf(before.get(p.id))] : null); say(`  held and ${stretch ? 'made longer' : 'moved'} id=${p.id} fid=${fid} insulation=${cover.get(p.id) || 'none'}`); }
    const save = async red => { await pg.evaluate(async (port, red) => { window.__rvtVaultPort = port; window.__rvtHandback = null; const o = document.getElementById('rvt-handback'); if (o) o.remove(); const t = window.__rvtSource.types, keep = t.covers; if (red) t.covers = {}; try { await window.RvtParams.saveBack({}); } finally { t.covers = keep; } }, vport, red); await sleep(4000);
      return pg.evaluate(() => ({ hb: window.__rvtHandback, dom: Array.from(document.querySelectorAll('#rvt-handback .rvt-hb-row')).map(d => d.textContent) })); };
    const file = () => fs.readdirSync(OUT).filter(f => /\.edited\.rvt$/.test(f)).map(f => path.join(OUT, f));
    const names = (rows, p) => rows.filter(x => new RegExp('\\b' + p.id + '\\b').test(x) && new RegExp('\\b' + cover.get(p.id)[0] + '\\b').test(x) && /insulation/.test(x));
    const r = await save(false), rows = r.hb.rows || [], ok = rows.filter(x => x.status === 'applied'), no = r.dom.filter(t => !/written into the \.rvt$/.test(t));
    r.dom.forEach(t => say('  the person reads: ' + t));
    check('IS2', ok.length === 1 && ok[0].what.includes(`element ${b.id} `) && names(no, a).length === 1 && names(no, c).length === 1 && r.dom.length === 3, `asked=3 written=${ok.length} refused_naming_pipe_and_insulation=${names(no, a).length + names(no, c).length} panel=${r.dom.length}`);
    let f = file(); if (f.length !== 1) check('IS3', false, 'downloaded files=' + f.length);
    else { const after = read(f[0]), m = off(ends(before.get(b.id)), ends(after.get(b.id)), D), other = [...before.keys()].filter(i => i !== b.id && !(after.get(i) && same(before.get(i), after.get(i))));
      check('IS3', m < 1e-5 && !other.length && after.size === before.size, `plain pipe off the vector by ${m.toExponential(2)} ft; other elements that read otherwise=${other.length} of ${before.size - 1} ${other.slice(0, 5)}`); }
    wipe(); const q = await save(true), mine = (q.hb.rows || []).filter(x => x.what.includes(`move of element ${a.id} `)); f = file();
    q.dom.filter(t => t.includes(String(a.id))).forEach(t => say('  covers withheld, the person reads: ' + t));
    if (GUARD === 'yes') check('RED', mine.length === 1 && mine[0].status !== 'applied' && /^insulated_or_lined/.test(mine[0].reason) && mine[0].reason.includes(String(cover.get(a.id)[0])), `the page not knowing, the instrument says: ${mine.map(x => x.status + ' ' + x.reason)}`);
    else if (f.length !== 1) check('RED', false, 'downloaded files=' + f.length);
    else { const after = read(f[0]), n = cover.get(a.id)[0], m = off(ends(before.get(a.id)), ends(after.get(a.id)), D), told = q.dom.some(t => /insulat/i.test(t));
      check('RED', m < 1e-5 && same(before.get(n), after.get(n)) && !told, `the fault without the rule: pipe ${a.id} moved (off the vector by ${m.toExponential(2)} ft), its insulation ${n} where it was=${same(before.get(n), after.get(n))}, any line about insulation=${told}`); }
    say('  ' + (fs.readFileSync(path.join(OUT, 'vault.log'), 'utf8').match(/^§VAULT_APPLY .*$/mg) || ['no §VAULT_APPLY line']).join('\n  '));
    L.filter(l => /§RVTDELTA|§RVT_HANDBACK|PAGEERROR/.test(l)).forEach(l => say('  ' + l.slice(0, 260)));
  } catch (e) { fail.push('RUN'); say('§W_RVT_INSULATED_SAVEBACK_RUN ' + e.message.split('\n')[0] + ' → FAIL'); }
  finally { await br.close().catch(() => { }); vault.kill(); server.close(); wipe(); }
  say(`§W_RVT_INSULATED_SAVEBACK verdict=${judged < 4 && !fail.length ? 'INCONCLUSIVE' : fail.length ? 'FAIL ' + fail.join(',') : 'PASS'} judged=${judged} instrument_guard=${GUARD} revit=not_opened`); process.exit(fail.length ? 1 : judged < 4 ? 2 : 0);
})();
