#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-NWD-SUPPLEMENT. SCOPE: bim-ootb prompts/NWD_PRIOR_ART.md §NWD-R2 SUPPLEMENT. Read the log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: can the elements our .rvt reader misses be recovered from Autodesk's own Navisworks cache as an OVERLAY DB, with no element written
// twice, nothing recovered that the current .rvt has deleted, and the recovered parts in the right place?
//   S1 COUNT    — written = NWC elements with a triangle mesh whose GlobalId is absent from the .rvt DB AND whose Revit ElementId is in the current ElemTable
//                 (counted here from the scene JSON + the two inputs, independently of the tool); by category; every row YELLOW + Provenance psets.
//   S2 PLACE    — every recovered top rail sits on a railing of the .rvt DB: its plan box overlaps a railing's plan box (+/- 0.05 m) and its z range lies
//                 within that railing's z range +/- 0.30 m.
//   S3 MERGE    — headless Viewer: the .rvt DB, then the supplement merged through _mergeDbIntoScene: elements = rvt + written, every GlobalId once.
//   RED-1       — one top rail's ElementId removed from the live-id list → that element is refused (written - 1, refused + 1).
//   S1b NO-ROOMS — a Room / Space / Area of the NWC is never written as an element (RED: --include-spaces writes it).
//   RED-2       — a build against an EMPTY .rvt DB writes elements the real .rvt DB already has → the no-duplicate check must FAIL on it.
// usage: NWC_SCENE= RVT_DB= LIVE_IDS= OUT= node tools/nwd2db/witness_nwd_supplement.js > log 2>&1   (private inputs by env path; counts only)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), http = require('http'), os = require('os');
const ROOT = path.join(__dirname, '..', '..');
const NM = [path.join(os.homedir(), 'bim-compiler', 'node_modules'), path.join(ROOT, 'node_modules')].find(p => fs.existsSync(path.join(p, 'sql.js')));
const SCENE = process.env.NWC_SCENE, RVT_DB = process.env.RVT_DB, LIVE = process.env.LIVE_IDS, OUT = process.env.OUT;
let fail = 0, inconclusive = 0, judged = 0;
const say = s => console.log(s);
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } judged++; if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const tmp = n => path.join(os.tmpdir(), 'w_nwd_supp_' + process.pid + '_' + n);
const build = (out, rvt, live, extra) => { const r = cp.spawnSync(process.execPath, ['--max-old-space-size=8000', path.join(__dirname, 'nwd2db.js'), SCENE, out, '--rvt-db', rvt, '--supplement', '--live-ids', live].concat(extra || []), { encoding: 'utf8', maxBuffer: 1 << 26 }); return (r.stdout || '') + (r.stderr || ''); };
const supLine = t => { const m = /§NWD_R2_SUPPLEMENT written=(\d+) already_in_rvt=(\d+) refused_not_in_current_elemtable=(\d+)/.exec(t); return m ? { written: +m[1], already: +m[2], refused: +m[3] } : null; };
(async () => {
  if (![SCENE, RVT_DB, LIVE, OUT].every(p => p && fs.existsSync(p) || p === OUT)) { say('§W_NWD_SUPP_VERDICT INCONCLUSIVE reason=missing_inputs'); process.exitCode = 2; return; }
  const SQL = await require(path.join(NM, 'sql.js'))(), q = (db, s, a) => { const st = db.prepare(s); if (a) st.bind(a); const o = []; while (st.step()) o.push(st.get()); st.free(); return o; };
  const t1 = build(OUT, RVT_DB, LIVE); t1.split('\n').filter(l => /^§NWD_R2_(SUPPLEMENT|DB)/.test(l)).forEach(l => say('  tool: ' + l));
  const D = new SQL.Database(fs.readFileSync(OUT)), Rd = new SQL.Database(fs.readFileSync(RVT_DB));
  const rvtG = new Set(q(Rd, 'SELECT guid FROM elements_meta').map(r => r[0])), live = new Set(fs.readFileSync(LIVE, 'utf8').split('\n').filter(Boolean));
  // S1 — expected, independently from the scene
  const S = JSON.parse(fs.readFileSync(SCENE, 'utf8')), E = new Map(S.Elements.map(e => [e.Id, e])), G = new Map(S.Geometries.map(g => [g.Id, g])), PS = new Map(S.PropertySets.map(p => [p.Id, p]));
  const up = id => { let e = E.get(id); while (e) { if (e.IfcGuid) return e; e = e.ParentId == null ? null : E.get(e.ParentId); } return null; };
  const eidOf = e => { for (const pid of e.PropertySetIds || []) { const p = PS.get(pid); if (p && p.Name === 'Element') for (const x of p.Properties) if (x.Name === 'Id') return String(x.Value && x.Value.Text != null ? x.Value.Text : x.Value); } return null; };
  const meshed = new Map(); for (const i of S.Instances) { const g = G.get(i.GeometryId); if (g && !g.Topology && (g.Indices || []).length >= 3) { const e = up(i.ElementId); if (e) meshed.set(e.IfcGuid, e); } }
  const SPACES = new Set(['Rooms', 'Spaces', 'Areas']), rvtSp = new Set(q(Rd, 'SELECT guid FROM ifc_spaces').map(r => r[0]));
  const want = new Map(), spaceG = []; for (const [g, e] of meshed) { if (rvtG.has(g) || rvtSp.has(g) || !live.has(eidOf(e) || '')) continue; if (SPACES.has(e.Category)) { spaceG.push(g); continue; } want.set(g, e.Category); }
  const got = q(D, 'SELECT guid, material_rgba FROM elements_meta'), byCat = {}; [...want.values()].forEach(c => { byCat[c] = (byCat[c] || 0) + 1; });
  const prov = new Set(q(D, "SELECT guid FROM element_psets WHERE pset='Provenance' AND name='source' AND value='navisworks_cache'").map(r => r[0]));
  check('S1 COUNT', 'written = the meshed NWC elements the .rvt DB lacks whose ElementId is live; every row YELLOW with its provenance',
    got.length === want.size && got.every(([g, c]) => want.has(g) && /^0\.961,0\.851,0\.039/.test(c || '') && prov.has(g)), `written=${got.length} expected=${want.size} by_category=${JSON.stringify(byCat)} top_rails=${byCat['Top Rails'] || 0}`);
  // S1b — a Room / Space / Area is never written as an element (the Viewer keeps them in ifc_spaces); RED: --include-spaces must write it
  const gotG = new Set(got.map(r => r[0])), redS = tmp('rs.db'); build(redS, RVT_DB, LIVE, ['--include-spaces']);
  const redG = new Set(q(new SQL.Database(fs.readFileSync(redS)), 'SELECT guid FROM elements_meta').map(r => r[0]));
  check('S1b NO-ROOMS', 'a Room in the NWC is not written as an element (and the RED build with --include-spaces does write it, so the check can fail)',
    spaceG.length ? spaceG.every(g => !gotG.has(g)) && spaceG.every(g => redG.has(g)) : null, `nwc_rooms_absent_from_rvt=${spaceG.length} written=${spaceG.filter(g => gotG.has(g)).length} red_written=${spaceG.filter(g => redG.has(g)).length}`);
  const cls = q(D, "SELECT m.ifc_class, COUNT(*) FROM elements_meta m JOIN element_psets p ON p.guid=m.guid WHERE p.pset='NwcElement' AND p.name='Category' AND p.value='Top Rails' GROUP BY m.ifc_class");
  say('§W_NWD_SUPP_CLASS top_rails ' + JSON.stringify(cls));
  // S2 — top rails on railings
  const box = (db, where, args) => new Map(q(db, 'SELECT t.guid, center_x, center_y, center_z, bbox_x, bbox_y, bbox_z FROM element_transforms t JOIN elements_meta m ON m.guid=t.guid ' + where, args).map(([g, x, y, z, a, b, c]) => [g, [x - a / 2, y - b / 2, z - c / 2, x + a / 2, y + b / 2, z + c / 2]]));
  const rails = [...box(Rd, "WHERE m.ifc_class='IfcRailing'").values()], tops = box(D, "JOIN element_psets p ON p.guid=m.guid WHERE p.pset='NwcElement' AND p.name='Category' AND p.value='Top Rails'");
  let on = 0; for (const t of tops.values()) if (rails.some(r => t[0] <= r[3] + 0.05 && t[3] >= r[0] - 0.05 && t[1] <= r[4] + 0.05 && t[4] >= r[1] - 0.05 && t[2] >= r[2] - 0.30 && t[5] <= r[5] + 0.30)) on++;
  check('S2 PLACE', 'every recovered top rail sits on a railing of the .rvt DB (plan overlap, z range within the railing\'s +/- 0.30 m)', tops.size ? on === tops.size : null, `on_a_railing=${on}/${tops.size} railings_in_rvt_db=${rails.length}`);
  // RED-1 — a planted ElementId removed from the live list is refused
  const top1 = [...meshed].find(([g, e]) => want.has(g) && e.Category === 'Top Rails'), liveRed = tmp('live.txt');
  if (top1) { const drop = eidOf(top1[1]); fs.writeFileSync(liveRed, [...live].filter(x => x !== drop).join('\n') + '\n'); }
  const r1 = top1 ? supLine(build(tmp('r1.db'), RVT_DB, liveRed)) : null, s0 = supLine(t1);
  check('RED-1 DELETED', 'an element whose ElementId is not in the current ElemTable is refused, never written', r1 && s0 ? r1.written === s0.written - 1 && r1.refused === s0.refused + 1 : null, `written ${s0 && s0.written}->${r1 && r1.written} refused ${s0 && s0.refused}->${r1 && r1.refused}`);
  // RED-2 — against an EMPTY .rvt DB the no-duplicate check must fail (it proves S3's dedupe check can say WRONG)
  const empty = tmp('empty.db'); { const x = new SQL.Database(fs.readFileSync(RVT_DB)); x.run('DELETE FROM elements_meta'); fs.writeFileSync(empty, Buffer.from(x.export())); x.close(); }
  build(tmp('r2.db'), empty, LIVE); const dup = new SQL.Database(fs.readFileSync(tmp('r2.db'))), dupN = q(dup, 'SELECT guid FROM elements_meta').filter(r => rvtG.has(r[0])).length;
  const noDup = q(D, 'SELECT guid FROM elements_meta').filter(r => rvtG.has(r[0])).length;
  check('RED-2 DUPLICATE', 'the duplicate check fails on a build that ignores the .rvt DB, and passes on the real build', dupN > 0 && noDup === 0, `real_build_dupes=${noDup} red_build_dupes=${dupN}`);
  // S3 — the headless Viewer merge
  let pw = null; try { pw = require(path.join(os.homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright')); } catch (e) { }
  if (!pw) check('S3 MERGE', 'the Viewer merges the supplement with no duplicate', null, 'no playwright');
  else {
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
    const server = http.createServer((qq, s) => { let u = decodeURIComponent(qq.url.split('?')[0]); const f = u === '/__sup.db' ? OUT : u === '/__rvt.db' ? RVT_DB : path.join(ROOT, path.normalize(u));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
    await new Promise(r => server.listen(0, '127.0.0.1', r)); const PORT = server.address().port;
    const br = await pw.chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=8192'] });
    try {
      const ctx = await br.newContext({ serviceWorkers: 'block' }), pg = await ctx.newPage();
      await pg.goto(`http://127.0.0.1:${PORT}/viewer/viewer.html`, { waitUntil: 'domcontentloaded' });
      await pg.waitForFunction(() => window.APP && typeof window.APP._openDbBytes === 'function', null, { timeout: 120e3 });
      await pg.evaluate(async () => { const b = new Uint8Array(await (await fetch('/__rvt.db')).arrayBuffer()); await window.APP._openDbBytes('rvt.db', b); });
      await pg.waitForURL(/db=import/, { timeout: 600e3 });
      await pg.waitForFunction(() => { try { return APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] > 0 && !APP.streaming && APP.buildingsRendered.size > 0; } catch (e) { return false; } }, null, { timeout: 900e3 });
      const n0 = await pg.evaluate(() => APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0]);
      const ok = await pg.evaluate(async () => { const u = new Uint8Array(await (await fetch('/__sup.db')).arrayBuffer()); return APP._mergeDbIntoScene('supplement.db', u); });
      await pg.waitForFunction(() => !APP.streaming && !(APP._mergePending && APP._mergePending.length), null, { timeout: 900e3 }); await new Promise(r => setTimeout(r, 3000));
      const [n1, d1, y1] = await pg.evaluate(() => [APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0], APP.db.exec('SELECT COUNT(DISTINCT guid) FROM elements_meta')[0].values[0][0], APP.db.exec("SELECT COUNT(*) FROM elements_meta WHERE material_rgba LIKE '0.961,0.851,0.039%'")[0].values[0][0]]);
      say(`§W_NWD_SUPP_VIEWER rvt_elements=${n0} merged_elements=${n1} distinct_guids=${d1} yellow_rows=${y1} merge_ok=${ok}`);
      check('S3 MERGE', 'merged onto the .rvt DB in the Viewer: elements = rvt + recovered, every GlobalId once, the recovered rows YELLOW', ok !== false && n1 === n0 + got.length && d1 === n1 && y1 >= got.length,
        `${n0} + ${got.length} = ${n1} distinct=${d1} yellow=${y1}`);
      await ctx.close();
    } catch (e) { check('S3 MERGE', 'the Viewer merges the supplement', false, 'error ' + String(e && e.message).slice(0, 200)); }
    await br.close(); server.close();
  }
  ['live.txt', 'r1.db', 'r2.db', 'empty.db', 'rs.db'].forEach(n => { try { fs.unlinkSync(tmp(n)); } catch (e) { } });
  say(`§W_NWD_SUPP_VERDICT ${fail ? 'FAIL' : inconclusive ? 'PASS_WITH_INCONCLUSIVE' : 'PASS'} judged=${judged} fail=${fail} inconclusive=${inconclusive}`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { say('§W_NWD_SUPP_ERROR ' + (e && e.stack || e)); process.exitCode = 2; });
