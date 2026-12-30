#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-REFUSE-STANDIN. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-REFUSE-STANDIN. Read the § log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: where a .rvt HOLDS a saved mesh the reader could not read, the reader writes the element's record box instead, and the apps
//   drew that box as if it were the element (the fallback the IFC-era §GEOM-HARDFAIL rule forbids). Is every such box REFUSED, and only those?
//   R1  the rule over the Modeller's own open of a reader IFC: the refused set (StandinBox.refusedFromPsets over element_pset_native) EQUALS the set
//       read straight from the IFC text (box BodySource + SavedMeshRefusal "partial…"), and holds no saved_graphics_mesh body
//   R3  the Modeller's buildSeedOps (ARC seed + the rest): every refused element that is seedable is skipped with reason reader-refused-mesh and is in
//       NO op; nothing else changes: the ops of every other element are identical with and without the gate
//   RED without the gate (StandinBox not loaded) the same seed draws the refused elements (readerRefused=0, they are in the ops)
//   R4  an IFC-only building (public Duplex_ARC.ifc): no RvtElementRecordGeometry rows, ops byte-identical with and without the gate
//   R2  the Viewer, through the page's REAL .rvt open path (headless, swiftshader, log only; RVT_PAGE=<a .rvt> + RVT_PAGE_IFC=<its native reader IFC>):
//       the import keeps the two tags (element_psets rows) and streaming prints §RVT_REFUSED_STANDIN refused = the set read from the IFC text, FAIL-tagged
// Private inputs by ENV (a reader IFC each, never committed); counts only; INCONCLUSIVE (exit 2) when nothing was judged.
// usage: RVT_IFCS=a.ifc:b.ifc node viewer/tests/witness_rvt_refuse_standin.js
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), E = process.env, H = E.HOME;
const ROOT = path.join(__dirname, '..', '..'), NM = E.NM || path.join(H, 'bim-compiler', 'node_modules');   // web-ifc + sql.js, as witness_rvtdelta_make.js
const LOG = E.RVT_LOG || path.join(H, '.cache/rvt_bridge/runs/refuse_standin/witness_rvt_refuse_standin.log');
fs.mkdirSync(path.dirname(LOG), { recursive: true });
const out = []; const log = s => { out.push(s); process.stdout.write(s + '\n'); fs.writeFileSync(LOG, out.join('\n') + '\n'); };
const fails = [], judged = [], inconclusive = [];
const tag = f => crypto.createHash('md5').update(f).digest('hex').slice(0, 6);
const SB = require(path.join(ROOT, 'viewer', 'standin_box.js'));
const ArcEditable = require(path.join(ROOT, 'modeller', 'arc_editable.js'));
const rows = (db, q) => { try { const r = db.exec(q); return r.length ? r[0].values : []; } catch (e) { return []; } };

// the refused set read straight from the STEP text: pset RvtElementRecordGeometry -> its two properties -> the products it is related to
function fromText(txt) {
  const ent = {}, re = /^#(\d+)=\s*([A-Z0-9]+)\((.*)\);\s*$/gm; let m;
  while ((m = re.exec(txt))) ent[m[1]] = [m[2], m[3]];
  const val = {}, pset = {}, refused = new Set(), sg = new Set();
  for (const id in ent) {
    const [t, a] = ent[id];
    if (t === 'IFCPROPERTYSINGLEVALUE') { const k = /^'(BodySource|SavedMeshRefusal)',\$,IFC[A-Z]+\('((?:[^']|'')*)'\)/.exec(a); if (k) val[id] = [k[1], k[2]]; }
    else if (t === 'IFCPROPERTYSET' && a.includes("'RvtElementRecordGeometry'")) { const p = /\(([#\d,]+)\)\);?$/.exec(a + ')') || /\(([#\d,]+)\)\s*$/.exec(a); pset[id] = ((p && p[1]) || '').split(',').map(s => s.replace('#', '')); }
  }
  for (const id in ent) {
    const [t, a] = ent[id]; if (t !== 'IFCRELDEFINESBYPROPERTIES') continue;
    const mm = /\(([#\d,]+)\),#(\d+)\s*$/.exec(a); if (!mm || !pset[mm[2]]) continue;
    const kv = {}; pset[mm[2]].forEach(p => { if (val[p]) kv[val[p][0]] = val[p][1]; });
    mm[1].split(',').forEach(o => { const g = (/^'([0-9A-Za-z_$]{22})'/.exec((ent[o.replace('#', '')] || [])[1] || '') || [])[1]; if (!g) return;
      if (SB.isReaderBox(kv.BodySource) && kv.SavedMeshRefusal && !/^(no_saved_|no_triangles|not_a_candidate|not_offered)/.test(kv.SavedMeshRefusal)) refused.add(g); if (kv.BodySource === 'saved_graphics_mesh') sg.add(g); });
  }
  return { refused, sg };
}
function seed(db, name, withGate) {
  const keep = globalThis.StandinBox; if (!withGate) delete globalThis.StandinBox; else globalThis.StandinBox = SB;
  const quiet = console.error, ql = console.log; let line = ''; console.error = console.log = s => { s = String(s); if (/§RVT-REFUSE-STANDIN building=/.test(s)) line += s.replace(/ by_class=.*/, '') + ' '; };
  let a, b; try { a = ArcEditable.buildSeedOps(db, db, { building: name }); b = ArcEditable.buildSeedOps(db, db, { building: name, rest: true }); }
  finally { console.error = quiet; console.log = ql; if (keep) globalThis.StandinBox = keep; }
  const ops = a.ops.concat(b.ops), skip = a.skipped.concat(b.skipped);
  return { ops, opGuids: new Set(ops.map(o => o.outputGuid)), refusedSkip: new Set(skip.filter(s => s.reason === 'reader-refused-mesh').map(s => s.guid)), n: (a.readerRefused || 0) + (b.readerRefused || 0), line: line.trim() };
}
// the page leg: a static server over the tree, headless Chromium, the Open door, the file chooser answered with the .rvt; § lines only
async function pageLeg(file) {
  const http = require('http'), { chromium } = require(E.PW || (H + '/bim-ootb/tests/node_modules/playwright'));
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.db': 'application/octet-stream', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const server = http.createServer((q, res) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(ROOT, path.normalize(u));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader'] });
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; } catch (e) { } });
  await ctx.addInitScript(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);
  const page = await ctx.newPage(), lines = [], t0 = Date.now();
  page.on('console', m => { const t = m.text(); if (t.includes('§')) lines.push(t); });
  page.on('filechooser', fc => fc.setFiles(file).catch(() => {}));
  await page.goto(`http://127.0.0.1:${server.address().port}/viewer/viewer.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.APP && typeof window.APP.openModelDb === 'function', null, { timeout: 120e3 });
  await page.evaluate(() => { window.APP.openModelDb(); });
  let modal = false;
  while (Date.now() - t0 < 900e3 && !lines.some(l => l.startsWith('§RVT_REFUSED_STANDIN bld='))) {
    await new Promise(r => setTimeout(r, 500));
    if (!modal && await page.locator('#merge-new-btn').isVisible().catch(() => false)) { modal = true; await page.locator('#merge-new-btn').click().catch(() => {}); }
  }
  await new Promise(r => setTimeout(r, 1500));   // the card line follows the stream line
  const dbRows = await page.evaluate(() => { try { return APP.db.exec("SELECT COUNT(*) FROM element_psets WHERE pset='RvtElementRecordGeometry'")[0].values[0][0]; } catch (e) { return -1; } }).catch(() => -1);
  fs.writeFileSync(LOG.replace(/\.log$/, '') + '.page.raw.log', lines.join('\n') + '\n');
  await browser.close(); server.close();
  return { lines, dbRows, secs: (Date.now() - t0) / 1000 };
}
const opKey = o => JSON.stringify([o.outputGuid, o.op_type, o.params]);

(async () => {
  const SQL = await require(path.join(NM, 'sql.js'))();
  const WI = require(path.join(NM, 'web-ifc')), api = new WI.IfcAPI(); await api.Init();
  const Core = require(path.join(ROOT, 'modeller', 'dxf2bim', 'ifc_extract_core.js')), IOD = require(path.join(ROOT, 'modeller', 'ifc_open_db.js'));
  const open = async f => (await IOD.open({ WebIFC: WI, ifcApi: api, SQL, Core, bytes: new Uint8Array(fs.readFileSync(f)), name: 'w' + tag(f), log: () => {} })).db;
  const files = (E.RVT_IFCS || '').split(':').filter(f => f && fs.existsSync(f));
  if (!files.length) log('§W_RVT_REFUSE_STANDIN_INPUT no reader IFC given (RVT_IFCS): R1/R3/RED not judged');
  for (const f of files) {
    const nm = tag(f), txt = fs.readFileSync(f, 'latin1'), T = fromText(txt);
    let db; try { db = await open(f); } catch (e) { log(`§W_RVT_REFUSE_STANDIN_${nm} INCONCLUSIVE open failed ${String(e && e.message).slice(0, 120)}`); inconclusive.push(nm); continue; }
    const pr = rows(db, "SELECT guid, name, value FROM element_pset_native WHERE pset = 'RvtElementRecordGeometry' AND name IN ('BodySource','SavedMeshRefusal')");
    const rf = SB.refusedFromPsets(pr), got = new Set(Object.keys(rf.refused));
    const same = got.size === T.refused.size && [...got].every(g => T.refused.has(g)), sgHit = [...got].filter(g => T.sg.has(g)).length;
    if (!T.refused.size) { log(`§W_RVT_REFUSE_STANDIN_R1 file=${nm} INCONCLUSIVE the IFC text holds no refused box (VACUOUS)`); inconclusive.push('R1_' + nm); }
    else { const ok = same && sgHit === 0; judged.push('R1_' + nm); log(`§W_RVT_REFUSE_STANDIN_R1 file=${nm} refused_db=${got.size} refused_text=${T.refused.size} sets_equal=${same} saved_mesh_refused=${sgHit} outside_rule=${rf.outside} → ${ok ? 'PASS' : 'FAIL'}`); if (!ok) fails.push('R1_' + nm); }
    const meta = new Set(rows(db, 'SELECT guid FROM elements_meta').map(r => r[0])), seedable = [...got].filter(g => meta.has(g));
    const G = seed(db, nm, true), N = seed(db, nm, false);
    const inOps = seedable.filter(g => G.opGuids.has(g)).length, skipped = seedable.filter(g => G.refusedSkip.has(g)).length;
    const other = o => !got.has(o.outputGuid), gk = G.ops.filter(other).map(opKey).sort(), nk = N.ops.filter(other).map(opKey).sort();
    const othersSame = gk.length === nk.length && gk.every((k, i) => k === nk[i]);
    log(`  §W_RVT_REFUSE_STANDIN_SEEDLOG file=${nm} ${G.line || '(no §RVT-REFUSE-STANDIN line)'}`);
    if (!seedable.length) { log(`§W_RVT_REFUSE_STANDIN_R3 file=${nm} INCONCLUSIVE no refused element is in elements_meta (VACUOUS)`); inconclusive.push('R3_' + nm); }
    else {
      const ok = inOps === 0 && G.n > 0 && othersSame; judged.push('R3_' + nm);
      log(`§W_RVT_REFUSE_STANDIN_R3 file=${nm} seedable_refused=${seedable.length} skipped_reader_refused_mesh=${skipped} refused_in_ops=${inOps} seed_count=${G.n} other_ops_identical=${othersSame} (${gk.length}) → ${ok ? 'PASS' : 'FAIL'}`); if (!ok) fails.push('R3_' + nm);
      const nIn = seedable.filter(g => N.opGuids.has(g)).length, red = N.n === 0 && nIn > 0; judged.push('RED_' + nm);
      log(`§W_RVT_REFUSE_STANDIN_RED file=${nm} without_gate refused=${N.n} refused_elements_drawn=${nIn}/${seedable.length} → ${red ? 'RED AS EXPECTED (the boxes are drawn without the gate)' : 'FAIL (the control does not show the defect)'}`); if (!red) fails.push('RED_' + nm);
    }
    db.close();
  }
  // R4 an IFC-only resident: the rule never fires, the seed is byte-identical
  const DUP = path.join(ROOT, 'IFC', 'Duplex_ARC.ifc');
  if (fs.existsSync(DUP)) {
    const db = await open(DUP), pr = rows(db, "SELECT count(*) FROM element_pset_native WHERE pset = 'RvtElementRecordGeometry'")[0];
    const G = seed(db, 'duplex', true), N = seed(db, 'duplex', false), a = G.ops.map(opKey), b = N.ops.map(opKey);
    const ok = (pr ? +pr[0] : 0) === 0 && a.length > 0 && a.length === b.length && a.every((k, i) => k === b[i]) && G.n === 0; judged.push('R4');
    log(`§W_RVT_REFUSE_STANDIN_R4 ifc_only=Duplex_ARC.ifc record_geometry_rows=${pr ? pr[0] : 0} ops=${a.length} identical_with_and_without_gate=${a.length === b.length && a.every((k, i) => k === b[i])} → ${ok ? 'PASS' : 'FAIL'}`); if (!ok) fails.push('R4');
    db.close();
  } else { log('§W_RVT_REFUSE_STANDIN_R4 INCONCLUSIVE no IFC/Duplex_ARC.ifc'); inconclusive.push('R4'); }
  // R2 the Viewer page: open the .rvt the way a user does, read only the page's own § lines and its DB
  if (E.RVT_PAGE && fs.existsSync(E.RVT_PAGE) && E.RVT_PAGE_IFC && fs.existsSync(E.RVT_PAGE_IFC)) {
    const want = fromText(fs.readFileSync(E.RVT_PAGE_IFC, 'latin1')).refused.size;
    const r = await pageLeg(E.RVT_PAGE);
    const ln = r.lines.find(l => l.startsWith('§RVT_REFUSED_STANDIN bld=')) || '', got = +((/ refused=(\d+)/.exec(ln) || [])[1]);
    log('  §W_RVT_REFUSE_STANDIN_PAGE ' + (r.lines.find(l => l.startsWith('§RVT_PSETS')) || '(no §RVT_PSETS line)').replace(/file=\S+ /, ''));
    log('  §W_RVT_REFUSE_STANDIN_PAGE ' + (ln.replace(/ by_class=.*/, '') || '(no §RVT_REFUSED_STANDIN line)') + ' card=' + (r.lines.find(l => l.startsWith('§RVT_REFUSED_STANDIN_CARD')) || 'none'));
    const ok = want > 0 && got === want && / FAIL /.test(ln) && r.dbRows > 0; judged.push('R2');
    log(`§W_RVT_REFUSE_STANDIN_R2 page=${tag(E.RVT_PAGE)} record_geometry_rows_in_db=${r.dbRows} refused_page=${isNaN(got) ? 'none' : got} refused_text=${want} secs=${r.secs.toFixed(0)} → ${ok ? 'PASS' : 'FAIL'}`); if (!ok) fails.push('R2');
  } else { log('§W_RVT_REFUSE_STANDIN_R2 INCONCLUSIVE page leg not run (RVT_PAGE + RVT_PAGE_IFC)'); inconclusive.push('R2'); }
  const core = judged.some(k => k.startsWith('R3_')) && judged.some(k => k.startsWith('RED_'));   // R2 joins the claim when its inputs are given
  const v = fails.length ? 'FAIL ' + fails.join(',') : (!core ? 'INCONCLUSIVE (R3/RED not judged)' : (inconclusive.length ? 'PASS (partial; INCONCLUSIVE: ' + inconclusive.join(',') + ')' : 'PASS'));
  log(`§W_RVT_REFUSE_STANDIN verdict=${v} judged=${judged.join(',')}`); process.exit(fails.length ? 1 : (core ? 0 : 2));
})().catch(e => { log('§W_RVT_REFUSE_STANDIN verdict=FAIL harness ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
