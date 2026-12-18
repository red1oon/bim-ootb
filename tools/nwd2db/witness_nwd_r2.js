#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-NWD-R2. SCOPE: bim-ootb prompts/NWD_PRIOR_ART.md §NWD-R2. Read the log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: is a model's Navisworks file, turned into a SECOND building DB by tools/nwd2db/nwd2db.js, the SAME building as the .rvt's DB
// (same GlobalIds, same places), in the Viewer's own schema, and does the Viewer open it alone and beside the .rvt's DB?
//   N1 ELEMENTS — DB elements = NWC nodes with an IfcGuid and >= 1 triangle mesh (counted here from the scene JSON, independently); every element has a
//                 transform and an instance; component_geometries > 0.
//   N2 IDS      — of the NWC elements whose Revit ElementId is a Tag in the .rvt's IFC (RVT_IFC), the share whose guid = that IFC's GlobalId (>= 95 %);
//                 and the share of the DB's guids that are in the .rvt DB.   RED: the --scramble build must score < 5 % on both.
//   N3 BOXES    — for guids in both DBs, the max corner difference of the world boxes (centre +/- extent/2, + each DB's georef offset): >= 90 % within 0.10 m.
//   N4 VIEWER   — headless Chromium (software GL): the Viewer opens the .rvt DB, then merges the NWD DB beside it through its own _mergeDbIntoScene;
//                 the merge adds exactly the NWD guids the .rvt DB lacks (the Viewer keeps one element per GlobalId), meshes are drawn; and the
//                 NWD DB alone opens with elements_meta > 0 and meshes drawn > 0.
// usage: NWC_SCENE=<x.scene.json> RVT_DB=<the .rvt's Viewer DB> [RVT_IFC=<the reader's IFC of the .rvt>] OUT=<nwd.db> node tools/nwd2db/witness_nwd_r2.js > log 2>&1
// Private inputs by env path only; this log carries counts only.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), http = require('http'), os = require('os');
const ROOT = path.join(__dirname, '..', '..');
const NM = [path.join(os.homedir(), 'bim-compiler', 'node_modules'), path.join(ROOT, 'node_modules')].find(p => fs.existsSync(path.join(p, 'sql.js')));
const SCENE = process.env.NWC_SCENE, RVT_DB = process.env.RVT_DB, RVT_IFC = process.env.RVT_IFC, OUT = process.env.OUT;
let fail = 0, inconclusive = 0, judged = 0;
const say = s => console.log(s);
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } judged++; if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const build = (out, extra) => { const r = cp.spawnSync(process.execPath, ['--max-old-space-size=8000', path.join(__dirname, 'nwd2db.js'), SCENE, out, '--rvt-db', RVT_DB].concat(extra || []), { encoding: 'utf8', maxBuffer: 1 << 26 }); return (r.stdout || '') + (r.stderr || ''); };
function ifcTags(file) {   // Tag (ElementId) -> GlobalId from the STEP text (an IfcRoot's 8th argument, IfcTypeObjects excluded)
  const m = new Map(), re = /^#\d+=\s*(IFC[A-Z0-9]+)\('([0-9A-Za-z_$]{22})',(.*)\);\s*$/;
  for (const l of fs.readFileSync(file, 'latin1').split('\n')) {
    const g = re.exec(l); if (!g || /TYPE$/.test(g[1]) || /^IFCREL/.test(g[1])) continue;
    const a = []; let d = 0, q = false, cur = '';
    for (const c of g[3]) { if (q) { cur += c; if (c === "'") q = false; continue; } if (c === "'") { q = true; cur += c; } else if (c === '(') { d++; cur += c; } else if (c === ')') { d--; cur += c; } else if (c === ',' && d === 0) { a.push(cur); cur = ''; } else cur += c; }
    a.push(cur);
    if (a.length >= 7 && /^'\d+'$/.test(a[6]) && !m.has(a[6].slice(1, -1))) m.set(a[6].slice(1, -1), g[2]);
  }
  return m;
}
(async () => {
  if (!SCENE || !RVT_DB || !OUT || !fs.existsSync(SCENE) || !fs.existsSync(RVT_DB)) { say(`§W_NWD_R2_VERDICT INCONCLUSIVE reason=missing_inputs scene=${!!SCENE && fs.existsSync(SCENE)} rvt_db=${!!RVT_DB && fs.existsSync(RVT_DB)} out=${!!OUT}`); process.exitCode = 2; return; }
  const SQL = await require(path.join(NM, 'sql.js'))();
  const log1 = build(OUT), red = path.join(os.tmpdir(), 'w_nwd_r2_red_' + process.pid + '.db'), log2 = build(red, ['--scramble']);
  log1.split('\n').filter(l => /^§NWD_R2_/.test(l)).forEach(l => say('  tool: ' + l));
  if (!fs.existsSync(OUT)) { say('§W_NWD_R2_VERDICT FAIL reason=tool_wrote_nothing'); process.exitCode = 1; return; }
  const N = new SQL.Database(fs.readFileSync(OUT)), Rd = new SQL.Database(fs.readFileSync(RVT_DB)), Rs = new SQL.Database(fs.readFileSync(red));
  const q = (db, s) => (db.exec(s)[0] || { values: [] }).values;
  // N1 — the expected count from the scene JSON, independently of the tool
  const S = JSON.parse(fs.readFileSync(SCENE, 'utf8')), E = new Map(S.Elements.map(e => [e.Id, e])), G = new Map(S.Geometries.map(g => [g.Id, g]));
  const up = id => { let e = E.get(id); while (e) { if (e.IfcGuid) return e.IfcGuid; e = e.ParentId == null ? null : E.get(e.ParentId); } return null; };
  const want = new Set(); for (const i of S.Instances) { const g = G.get(i.GeometryId); if (g && !g.Topology && (g.Indices || []).length >= 3) { const u = up(i.ElementId); if (u) want.add(u); } }
  const got = new Set(q(N, 'SELECT guid FROM elements_meta').map(r => r[0]));
  const noTr = q(N, 'SELECT COUNT(*) FROM elements_meta m LEFT JOIN element_transforms t ON t.guid=m.guid WHERE t.guid IS NULL')[0][0], noIn = q(N, 'SELECT COUNT(*) FROM elements_meta m LEFT JOIN element_instances i ON i.guid=m.guid WHERE i.guid IS NULL')[0][0], geo = q(N, 'SELECT COUNT(*) FROM component_geometries')[0][0];
  check('N1 ELEMENTS', 'DB elements = NWC nodes with an IfcGuid and a triangle mesh; each has a transform and an instance; geometry stored',
    got.size === want.size && [...want].every(g => got.has(g)) && noTr === 0 && noIn === 0 && geo > 0, `db=${got.size} expected=${want.size} without_transform=${noTr} without_instance=${noIn} component_geometries=${geo}`);
  // N2 — ids
  const rvtGuids = new Set(q(Rd, 'SELECT guid FROM elements_meta').map(r => r[0]));
  const score = db => { const eid = q(db, "SELECT guid, value FROM element_psets WHERE pset='NwcElement' AND name='ElementId'"), gs = q(db, 'SELECT guid FROM elements_meta').map(r => r[0]);
    let a = null; if (RVT_IFC && fs.existsSync(RVT_IFC)) { const T = ifcTags(RVT_IFC); let m = 0, eq = 0; eid.forEach(([g, id]) => { if (T.has(id)) { m++; if (T.get(id) === g) eq++; } }); a = { matched: m, equal: eq }; }
    return { a, inRvt: gs.filter(g => rvtGuids.has(g)).length, n: gs.length }; };
  const s1 = score(N), s0 = score(Rs), pct = (x, n) => n ? x / n * 100 : 0;
  check('N2 IDS', 'NWC element guid = the .rvt\'s GlobalId on the ElementId-matched set (>= 95 %); share of guids found in the .rvt DB reported',
    s1.a ? pct(s1.a.equal, s1.a.matched) >= 95 : (s1.n ? pct(s1.inRvt, s1.n) >= 60 ? true : false : null),
    `by_elementid ${s1.a ? s1.a.equal + '/' + s1.a.matched + ' (' + pct(s1.a.equal, s1.a.matched).toFixed(1) + '%)' : 'n/a (no RVT_IFC)'} · guids_in_rvt_db ${s1.inRvt}/${s1.n} (${pct(s1.inRvt, s1.n).toFixed(1)}%) of rvt_db ${rvtGuids.size}`);
  check('RED SCRAMBLE', 'a GUID-scrambled build must fail the id check (< 5 %)', (s0.a ? pct(s0.a.equal, s0.a.matched) < 5 : true) && pct(s0.inRvt, s0.n) < 5,
    `by_elementid ${s0.a ? s0.a.equal + '/' + s0.a.matched : 'n/a'} · guids_in_rvt_db ${s0.inRvt}/${s0.n}`);
  // N3 — boxes in world frame (each DB's georef offset added back)
  const off = db => ['x', 'y', 'z'].map(k => Number((q(db, `SELECT value FROM project_metadata WHERE key='georef_offset_${k}'`)[0] || [0])[0]));
  const oN = off(N), oR = off(Rd), box = (db, o) => { const m = new Map(); q(db, 'SELECT guid, center_x, center_y, center_z, bbox_x, bbox_y, bbox_z FROM element_transforms').forEach(([g, x, y, z, bx, by, bz]) => { if (bx == null) return; m.set(g, [x - bx / 2 + o[0], y - by / 2 + o[1], z - bz / 2 + o[2], x + bx / 2 + o[0], y + by / 2 + o[1], z + bz / 2 + o[2]]); }); return m; };
  const BN = box(N, oN), BR = box(Rd, oR); let m3 = 0, w3 = 0; const dv = [];
  for (const [g, b] of BN) { const r = BR.get(g); if (!r) continue; m3++; const d = Math.max(...b.map((v, i) => Math.abs(v - r[i]))); dv.push(d); if (d <= 0.10) w3++; }
  dv.sort((a, b) => a - b);
  check('N3 BOXES', 'matched elements sit in the same place: >= 90 % of world boxes within 0.10 m of the .rvt DB\'s', m3 ? pct(w3, m3) >= 90 : null,
    `matched=${m3} within_0.10m=${w3} (${pct(w3, m3).toFixed(1)}%) median=${(dv[dv.length >> 1] || 0).toFixed(3)}m p90=${(dv[Math.floor(dv.length * 0.9)] || 0).toFixed(3)}m offsets nwd=${JSON.stringify(oN)} rvt=${JSON.stringify(oR)}`);
  // N4 — the headless Viewer
  let pw = null; try { pw = require(path.join(os.homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright')); } catch (e) { }
  if (!pw) { check('N4 VIEWER', 'opens alone and beside the .rvt DB', null, 'no playwright'); }
  else {
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
    const server = http.createServer((qq, s) => { let u = decodeURIComponent(qq.url.split('?')[0]); const f = u === '/__nwd.db' ? OUT : u === '/__rvt.db' ? RVT_DB : path.join(ROOT, path.normalize(u));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
    await new Promise(r => server.listen(0, '127.0.0.1', r)); const PORT = server.address().port;
    const br = await pw.chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=8192'] });
    const logs = [];
    const openOne = async (which) => {
      const ctx = await br.newContext({ serviceWorkers: 'block' }), pg = await ctx.newPage();
      pg.on('console', m => { const t = m.text(); if (/§(MERGE|OPEN_DB|STREAM)/.test(t)) logs.push(which + ' ' + t.replace(/\[[^\]]*\]/g, '[…]').replace(/(file|key)=\S+/g, '$1=…').slice(0, 200)); });   // building / file names are private: counts only
      await pg.goto(`http://127.0.0.1:${PORT}/viewer/viewer.html`, { waitUntil: 'domcontentloaded' });
      await pg.waitForFunction(() => window.APP && typeof window.APP._openDbBytes === 'function', null, { timeout: 120e3 });
      await pg.evaluate(async u => { const b = new Uint8Array(await (await fetch(u)).arrayBuffer()); await window.APP._openDbBytes(u.slice(3), b); }, which === 'nwd' ? '/__nwd.db' : '/__rvt.db');
      await pg.waitForURL(/db=import/, { timeout: 600e3 });
      await pg.waitForFunction(() => { try { return APP.db && APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] > 0 && !APP.streaming && APP.buildingsRendered && APP.buildingsRendered.size > 0; } catch (e) { return false; } }, null, { timeout: 900e3 });
      await new Promise(r => setTimeout(r, 3000));
      return { ctx, pg };
    };
    const meshes = pg => pg.evaluate(() => { let n = 0; (APP.scene || window.scene).traverse(o => { if (o.isMesh && o.visible) n++; }); return n; });
    try {
      const a = await openOne('nwd'); const aN = await a.pg.evaluate(() => APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0]), aM = await meshes(a.pg); await a.ctx.close();
      const b = await openOne('rvt'); const bN = await b.pg.evaluate(() => APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0]), bM = await meshes(b.pg), bB = await b.pg.evaluate(() => Object.keys(APP.buildingCentres || {}).length);
      const ok = await b.pg.evaluate(async () => { const u = new Uint8Array(await (await fetch('/__nwd.db')).arrayBuffer()); return APP._mergeDbIntoScene('nwd_second.db', u); });
      await b.pg.waitForFunction(() => !APP.streaming && !(APP._mergePending && APP._mergePending.length), null, { timeout: 900e3 }); await new Promise(r => setTimeout(r, 4000));
      const cN = await b.pg.evaluate(() => APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0]), cM = await meshes(b.pg), cB = await b.pg.evaluate(() => Object.keys(APP.buildingCentres || {}).length);
      await b.ctx.close();
      const newOnly = [...got].filter(g => !rvtGuids.has(g)).length;
      say(`§W_NWD_R2_VIEWER nwd_alone elements=${aN} meshes=${aM} · rvt elements=${bN} meshes=${bM} buildings=${bB} · merged ok=${ok} elements=${cN} meshes=${cM} buildings=${cB} expected_added=${newOnly}`);
      check('N4 VIEWER', 'the NWD DB opens alone (elements, meshes drawn); merged beside the .rvt DB it adds exactly its guids the .rvt DB lacks, as a second building, meshes drawn',
        aN === got.size && aM > 0 && ok !== false && cN === bN + newOnly && cB === bB + 1 && cM > bM, `alone ${aN}/${aM} · merged +${cN - bN} (expected +${newOnly}) buildings ${bB}->${cB} meshes ${bM}->${cM}`);
    } catch (e) { check('N4 VIEWER', 'opens alone and beside the .rvt DB', false, 'error ' + String(e && e.message).slice(0, 200)); }
    logs.filter(l => /MERGE_(START|CENTRES|GEOREF|FAIL)|OPEN_DB/.test(l)).slice(0, 12).forEach(l => say('  log: ' + l));
    await br.close(); server.close();
  }
  try { fs.unlinkSync(red); } catch (e) { }
  say(`§W_NWD_R2_VERDICT ${fail ? 'FAIL' : inconclusive ? 'PASS_WITH_INCONCLUSIVE' : 'PASS'} judged=${judged} fail=${fail} inconclusive=${inconclusive}`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { say('§W_NWD_R2_ERROR ' + (e && e.stack || e)); process.exitCode = 2; });
