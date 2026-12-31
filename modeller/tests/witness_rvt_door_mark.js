#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-DOOR-MARK. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-DOOR-MARK. Read the log after EVERY run; exit 0 is not evidence. Data only, never a picture.
// ISSUE IT EXPOSES: a door's Mark (Revit's door number) was held shut in the write table because our reader was thought not to show it. Does the page show the number RvtIO
//   reads, does a new one saved back arrive in the file, and is anything else changed?
// Chain (headless Chromium): the local instrument · the Modeller opens a public .rvt · a door that fills an opening and one that fills none · the Properties panel's Revit
//   block · Set (the real button) · Save back · the downloaded file read again by our reader (the vendored wasm) and by RvtIO's own export.
//   DM1 the panel holds the door's Mark before any edit, source "Revit", the value RvtIO reads for that door (and every door of the file reads the same by both)
//   DM2 Save back says written for each door asked
//   DM3 the downloaded file: both readers give the new Mark; every other element's saved parameters and the reader's whole IFC are the source's; the source file untouched
//   DM4 the Viewer opens the downloaded file and its info panel shows the new Mark of each door asked
//   RED-a the reader as it was before the pin that reads it (git history) does NOT give the doors' Marks, so DM1's read fails on it
//   RED-b the table without the door-Mark row: no file written, the row says capability:untested
// usage: RVT_FILE=<a public .rvt with doors> VAULT_BIN=<rvt-vault> OUTDIR=<dir> [RVTIO_NONET=<rvtio_nonet.sh>] [RVTIO_CLI=<RvtIO.Cli>] [OLD_REV=<git rev>] node modeller/tests/witness_rvt_door_mark.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process'), net = require('net'), url = require('url');
const ROOT = path.join(__dirname, '..', '..'), H = process.env.HOME, E = process.env, CACHE = path.join(H, '.cache/rvt_bridge');
const RVT = E.RVT_FILE || '', VAULT = E.VAULT_BIN || '', NONET = E.RVTIO_NONET || path.join(CACHE, 'work/rvtio_nonet.sh'), OUT = E.OUTDIR || '';
const CLI = E.RVTIO_CLI || path.join(CACHE, 'src/RvtIO-0110/src/RvtIO.Cli/bin/Release/net8.0/RvtIO.Cli'), OLD_REV = E.OLD_REV || '0ebe93bb3~1', LIB = 'viewer/lib/rvt-0.29.0';
const CHILD = process.argv[2] === '--read';
const say = s => console.log(s), sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'), sleep = ms => new Promise(r => setTimeout(r, ms));
const lost = [RVT, VAULT, NONET, CLI].filter(f => !f || !fs.existsSync(f));
if (!CHILD && (lost.length || !OUT)) { say('§W_RVT_DOOR_MARK verdict=INCONCLUSIVE missing=' + JSON.stringify(lost) + ' outdir=' + !!OUT); process.exit(2); }
const Params = require(path.join(ROOT, 'viewer', 'rvt_saved_params.js'));
let fail = [], judged = 0; const check = (id, ok, t) => { judged++; if (!ok) fail.push(id); say('§W_RVT_DOOR_MARK_' + id + ' ' + t + ' → ' + (ok ? 'PASS' : 'FAIL')); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };

// Our reader, in a process of its own (`--read <libDir> <file> <out.json> [ids.json]`): the wasm's memory never shrinks, and RvtIO's export runs beside it.
// Without ids: the whole conversion (door tags, which fill an opening, a hash of the IFC) and then the saved parameters of every element; with ids: those only.
async function readChild(libDir, file, out, idsFile) {
  const m = path.join(path.dirname(out), 'rvt_' + path.basename(out, '.json') + '.mjs'); fs.writeFileSync(m, fs.readFileSync(path.join(libDir, 'rvt.js')));
  const rvt = await import(url.pathToFileURL(m).href); await rvt.default({ module_or_path: fs.readFileSync(path.join(libDir, 'rvt_bg.wasm')) });
  const b = new Uint8Array(fs.readFileSync(file)), r = {};
  if (idsFile) r.ids = JSON.parse(fs.readFileSync(idsFile, 'utf8'));
  else {
    const ifc = rvt.modelToIfcStep(rvt.openRvtBytesWithDiagnosticsModeAndOpenLimits(b, 'scaffold', null, null).model), cls = {}, ref = {}, gid = {};
    for (const t of Params.tagsOf(ifc)) { if (t.cls === 'IFCOPENINGELEMENT') continue; cls[t.tag] = t.cls; if (t.cls === 'IFCDOOR') { ref[t.ref] = +t.tag; gid[t.tag] = t.gid; } }
    const hosted = new Set(); for (const x of ifc.matchAll(/IFCRELFILLSELEMENT\([^;]*,(#\d+)\);/g)) if (ref[x[1]]) hosted.add(ref[x[1]]);
    Object.assign(r, { ids: Object.keys(cls).map(Number), cls, gid, hosted: [...hosted], ifcHash: crypto.createHash('sha256').update(ifc.split('\n').filter(l => !/^FILE_NAME\(|^#\d+=IFCOWNERHISTORY\(/.test(l)).join('\n')).digest('hex') });
  }
  const j = JSON.parse(rvt.savedParameters(b, Float64Array.from(r.ids), null));
  fs.writeFileSync(out, JSON.stringify(Object.assign(r, { els: j.elements, by: Params.pick(j).byTag, release: j.release })));
}
function read(libDir, file, name, idsFile) {
  const out = path.join(OUT, name + '.json'); fs.rmSync(out, { force: true });
  const r = cp.spawnSync(process.execPath, [__filename, '--read', libDir, file, out].concat(idsFile ? [idsFile] : []), { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0 || !fs.existsSync(out)) throw new Error('the reader did not read ' + name + ': status=' + r.status + ' signal=' + r.signal + ' ' + String(r.stderr).split('\n').filter(Boolean).slice(-1)[0]);
  return JSON.parse(fs.readFileSync(out, 'utf8'));
}
// RvtIO's own export: data.collection[] = { object: ElementId, properties: [group, { name: value }, …] }
function rvtioMarks(f) {
  const out = path.join(OUT, 'rvtio.json'); fs.rmSync(out, { force: true });
  cp.spawnSync(CLI, [f, '--json', out], { stdio: 'ignore', env: Object.assign({ DOTNET_ROOT: path.join(H, '.dotnet') }, process.env, { DOTNET_EnableDiagnostics: '0' }) });
  const m = {}; if (!fs.existsSync(out)) return null;
  for (const e of JSON.parse(fs.readFileSync(out, 'utf8')).data.collection) for (const g of e.properties || []) if (g && typeof g === 'object' && g.Mark !== undefined) m[e.object] = g.Mark;
  fs.unlinkSync(out); return m;
}

(async () => {
  if (CHILD) return readChild(...process.argv.slice(3));
  const puppeteer = require(path.join(H, 'bim-compiler', 'node_modules', 'puppeteer'));
  fs.mkdirSync(OUT, { recursive: true }); fs.readdirSync(OUT).filter(f => /\.(rvt|crdownload)$|result\.json$/.test(f)).forEach(f => fs.unlinkSync(path.join(OUT, f)));   // this witness's own downloads of an earlier run
  const sha0 = sha(RVT), LIBDIR = path.join(ROOT, LIB);
  const A = read(LIBDIR, RVT, 'source'), cls = A.cls, ids = A.ids, gidOf = A.gid, hosted = new Set(A.hosted.map(String));
  const doors = ids.filter(i => cls[i] === 'IFCDOOR'), io = rvtioMarks(RVT);
  if (!doors.length || !io) { say('§W_RVT_DOOR_MARK verdict=INCONCLUSIVE doors=' + doors.length + ' rvtio_export=' + !!io); process.exit(2); }
  const marked = doors.filter(d => A.by[d] && A.by[d].Mark), agree = doors.filter(d => ((A.by[d] || {}).Mark || '') === (io[d] || ''));
  say(`  file release=${A.release} elements=${ids.length} doors=${doors.length} with_mark=${marked.length} fill_an_opening=${hosted.size} agree_with_rvtio=${agree.length}`);

  // RED-a: the reader before the pin that reads the door's number
  let oldMarked = null;
  try {
    const dir = path.join(OUT, 'reader_old'); fs.mkdirSync(dir, { recursive: true });
    for (const p of ['rvt.js', 'rvt_bg.wasm']) fs.writeFileSync(path.join(dir, p), cp.execFileSync('git', ['-C', ROOT, 'show', OLD_REV + ':' + LIB + '/' + p], { maxBuffer: 1 << 28 }));
    const list = path.join(OUT, 'door_ids.json'); fs.writeFileSync(list, JSON.stringify(doors));
    const o = read(dir, RVT, 'old', list).by; oldMarked = doors.filter(d => o[d] && o[d].Mark).length;
  } catch (e) { say('  old reader not run: ' + String(e.message).split('\n')[0].slice(0, 200)); }
  if (oldMarked === null) say('§W_RVT_DOOR_MARK_RED-a the reader before the pin could not be run → INCONCLUSIVE');
  else check('RED-a', marked.length > 0 && oldMarked < marked.length, `the reader of ${OLD_REV} gives the Mark of ${oldMarked} of ${doors.length} doors, today's of ${marked.length}`);

  delete process.env.DBUS_SESSION_BUS_ADDRESS;
  let written = null;
  const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = p === '/__fixture.rvt' ? RVT : p === '/__written.rvt' && written ? written : path.join(ROOT, path.normalize(p)); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const vport = await new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  const vlog = fs.openSync(path.join(OUT, 'vault.log'), 'w'), vault = cp.spawn(VAULT, ['--port', String(vport), '--rvtio-nonet', NONET], { stdio: ['ignore', vlog, vlog] });
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--js-flags=--max-old-space-size=4096', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const pg = await br.newPage(), L = []; pg.on('console', m => { const t = m.text(); if (/§RVT/.test(t)) L.push(t); }); pg.on('pageerror', e => L.push('PAGEERROR ' + e.message));
    await pg.evaluateOnNewDocument(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);
    await (await pg.target().createCDPSession()).send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
    await pg.goto(`http://127.0.0.1:${server.address().port}/modeller/modeller.html`, { waitUntil: 'load', timeout: 60000 }); await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 60000 });
    await pg.evaluate(async n => { window.__openRvt(new File([await (await fetch('/__fixture.rvt')).blob()], n)); }, 'sample.rvt');
    await pg.waitForFunction(() => window.__rvtSource && window.__arcFidByGuid && Object.keys(window.__arcFidByGuid).length > 0, { timeout: 600000, polling: 1000 }); await sleep(2000);
    // the doors the page holds as parts with a real body (a box body is never written back, by the change file's own rule)
    const parts = await pg.evaluate(async () => { const db = await window.OpenBuildingDb.get(), q = s => { const r = db.exec(s); return r.length ? r[0].values : []; };
      const boxed = new Set(q("SELECT guid FROM element_pset_native WHERE pset='RvtElementRecordGeometry' AND name='BodySource' AND value LIKE '%box'").map(r => r[0]));
      return q("SELECT s.guid, s.tag FROM element_source_id s JOIN elements_meta m ON m.guid = s.guid WHERE m.ifc_class = 'IfcDoor' ORDER BY CAST(s.tag AS INTEGER)").filter(r => !boxed.has(r[0]) && window.__arcFidByGuid[r[0]] != null).map(r => ({ guid: r[0], id: +r[1] })); });
    const can = parts.filter(p => marked.includes(p.id)), pick = [can.find(p => hosted.has(String(p.id))), can.find(p => !hosted.has(String(p.id)))].filter(Boolean);
    say(`  door_parts=${parts.length} with_mark=${can.length} asked=${pick.length} of_them_filling_no_opening=${pick.filter(p => !hosted.has(String(p.id))).length}`);
    if (!pick.length) throw new Error('no door part with a Mark and a real body');
    const want = new Map(), shown = [];
    for (let k = 0; k < pick.length; k++) {
      const p = pick[k], value = 'DM-' + (k + 1);
      await pg.evaluate(g => window.Bonsai.selectByGuid(g), p.guid); await pg.waitForFunction(id => { const h = document.querySelector('#pp-rvt .pp-g'); return h && h.textContent.includes('element ' + id + ')'); }, { timeout: 30000 }, p.id);
      shown.push(await pg.evaluate(() => { const r = document.querySelector('#pp-rvt [data-rvt-param="Mark"]'); return { value: r.querySelector('input').value, src: r.querySelector('.dm-src').textContent }; }));
      await pg.evaluate(v => { document.querySelector('#pp-rvt [data-rvt-input="Mark"]').value = v; document.querySelector('#pp-rvt [data-rvt-set="Mark"]').click(); }, value); await sleep(2000);
      want.set(p.id, value);
    }
    check('DM1', agree.length === doors.length && pick.every((p, k) => shown[k].src === 'Revit' && shown[k].value === io[p.id]), `panel=${pick.filter((p, k) => shown[k].value === io[p.id] && shown[k].src === 'Revit').length} of ${pick.length} doors show RvtIO's value before any edit; whole file: ${agree.length} of ${doors.length} doors read the same by both`);
    const save = async red => { await pg.evaluate(async (port, red) => { window.__rvtVaultPort = port; window.__rvtHandback = null; const o = document.getElementById('rvt-handback'); if (o) o.remove(); const t = await (await fetch('rvt_write_capability.json')).json(); if (red) t.cells = t.cells.filter(c => !(c.param === 'ALL_MODEL_MARK' && /IfcDoor/.test(c.element_class || ''))).concat([{ op_kind: 'GEOM_PARAM', element_class: 'IfcDoor', param: 'ALL_MODEL_MARK', engine: 'rvtio', status: 'untested', note: 'witness control' }]); window.__rvtCapTable = t; await window.RvtParams.saveBack({}); }, vport, red); await sleep(3000);
      return pg.evaluate(() => window.__rvtHandback); };
    const edited = () => fs.readdirSync(OUT).filter(f => /\.edited.*\.rvt$/.test(f)).map(f => path.join(OUT, f));
    const red = await save(true); check('RED-b', !edited().length && red.rows.length === pick.length && red.rows.every(r => r.status !== 'applied' && r.reason === 'capability:untested'), `without the door-Mark row: files=${edited().length} rows=${JSON.stringify(red.rows.map(r => r.reason))}`);
    const got = await save(false), rows = got.rows || [];
    if (rows.some(r => r.status === 'applied')) for (let i = 0; i < 240 && (!edited().length || fs.readdirSync(OUT).some(f => /\.crdownload$/.test(f))); i++) await new Promise(z => setTimeout(z, 500));   // the browser is still saving the file when the page has answered (33 MB, 2026-12-31)
    check('DM2', rows.length === pick.length && rows.every(r => r.status === 'applied') && edited().length === 1, `asked=${pick.length} written=${rows.filter(r => r.status === 'applied').length} files=${edited().length} reasons=${JSON.stringify([...new Set(rows.filter(r => r.status !== 'applied').map(r => r.reason.replace(/\d+/g, '#').slice(0, 100)))])}`);
    L.filter(l => /§RVTDELTA|§RVT_HANDBACK|§RVT_PARAM|PAGEERROR/.test(l)).forEach(l => say('  ' + l.slice(0, 220)));
    await pg.close();   // the written file is read, and then opened in the Viewer, without the Modeller's memory beside them
    if (edited().length !== 1) check('DM3', false, 'no written file to reopen');
    else {
      const f = edited()[0], B = read(LIBDIR, f, 'written'), io1 = rvtioMarks(f) || {};
      const ours = pick.filter(p => ((B.by[p.id] || {}).Mark || '') === want.get(p.id)).length, theirs = pick.filter(p => io1[p.id] === want.get(p.id)).length;
      const strip = a => JSON.stringify((a || []).filter(x => x.parameter_id !== -1001203)), otherParams = ids.filter(i => want.has(i) ? strip(B.els[i]) !== strip(A.els[i]) : JSON.stringify(B.els[i]) !== JSON.stringify(A.els[i])).length;
      const otherRvtio = Object.keys(Object.assign({}, io, io1)).filter(i => !want.has(+i) && io[i] !== io1[i]).length, sameIfc = B.ifcHash === A.ifcHash && B.ids.length === ids.length;
      check('DM3', ours === pick.length && theirs === pick.length && !otherParams && !otherRvtio && sameIfc && sha(RVT) === sha0,
        `new Mark read by our reader ${ours} of ${pick.length}, by RvtIO ${theirs} of ${pick.length}; other saved parameters changed on ${otherParams} of ${ids.length} elements; other Marks RvtIO reads otherwise=${otherRvtio}; the reader's IFC ${sameIfc ? 'is the source\'s' : 'DIFFERS'}; source untouched=${sha(RVT) === sha0}`);
      // DM4: the Viewer's own open of the written file and its info panel (the call the pick path makes)
      written = f;
      const vg = await br.newPage(), V = []; vg.on('console', m => { const t = m.text(); if (/§RVT/.test(t)) V.push(t); }); vg.on('pageerror', e => V.push('PAGEERROR ' + e.message));
      await vg.evaluateOnNewDocument(h => { try { delete window.showOpenFilePicker; delete Window.prototype.showOpenFilePicker; localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);
      await vg.goto(`http://127.0.0.1:${server.address().port}/viewer/viewer.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await vg.waitForFunction(() => window.APP && typeof window.APP.openModelDb === 'function', { timeout: 120000 });
      const copy = path.join(OUT, 'written_copy.rvt'); fs.copyFileSync(f, copy);
      const [chooser] = await Promise.all([vg.waitForFileChooser({ timeout: 60000 }), vg.evaluate(() => { window.APP.openModelDb(); })]); await chooser.accept([copy]);
      const press = id => vg.evaluate(i => { const b = document.getElementById(i); if (b && b.offsetParent !== null && !b.dataset.witness) { b.dataset.witness = '1'; b.click(); } }, id);
      for (let i = 0; i < 1200 && !V.some(l => /§RVT_OPEN_YELLOW_SHOWN|§RVT_OPEN_FAIL|§RVT_OPEN_REFUSE/.test(l)); i++) { await sleep(500); await press('merge-new-btn').catch(() => { }); await press('vault-browser').catch(() => { }); }
      await vg.waitForFunction(g => { try { return window.APP.db && window.APP.dbQuery("SELECT 1 FROM element_psets WHERE guid=? AND pset='RvtSavedParameters'", [g]).length > 0; } catch (e) { return false; } }, { timeout: 300000, polling: 1000 }, gidOf[pick[0].id]).catch(() => { });
      const seen = [];
      for (const p of pick) seen.push(await vg.evaluate(g => { try { window.APP._rvtInfo(g); const b = document.querySelector('#info-rvt [data-rvt-info="Mark"] b'); return b ? b.textContent : null; } catch (e) { return null; } }, gidOf[p.id]));
      const okv = pick.filter((p, k) => seen[k] === want.get(p.id)).length;
      check('DM4', okv === pick.length, `the Viewer's info panel shows the new Mark for ${okv} of ${pick.length} doors of the written file`);
      fs.unlinkSync(copy); V.filter(l => /§RVT_(INFO|SAVED_PARAMS)|PAGEERROR/.test(l)).forEach(l => say('  ' + l.slice(0, 220)));
    }
  } catch (e) { fail.push('RUN'); say('§W_RVT_DOOR_MARK_RUN ' + e.message.split('\n')[0] + ' → FAIL'); }
  finally { await br.close().catch(() => { }); vault.kill(); server.close(); }
  say(`§W_RVT_DOOR_MARK release=${A.release} verdict=${fail.length ? 'FAIL ' + fail.join(',') : judged < 6 ? 'INCONCLUSIVE' : 'PASS'} judged=${judged} revit=not_opened`); process.exit(fail.length ? 1 : judged < 6 ? 2 : 0);
})();
