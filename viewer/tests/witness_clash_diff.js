#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-CLASH-DIFF (bim-ootb prompts/SPEC_COORDINATION.md §C2). READ THE LOG after every run: viewer/tests/logs/w_clash_diff.log (the §W-CLASH-DIFF lines are the result,
// not the exit code). INCONCLUSIVE, never PASS, when nothing was judged.
// ISSUE IT PROVES OR DISPROVES: the clash matrix runs only on the model that is open and remembers nothing, so a coordinator cannot see what a NEW VERSION of a model fixed or broke
// (TOP-STUDY row C2: "Missing: the Viewer matrix re-run on a new model version").
// METHOD (public resident Duplex): v1 = buildings/Duplex_extracted.db as is. On the real viewer.html the person's "Re-run clashes" runs every rule (broad R-tree + triangle-exact
// narrow phase) and stores the run. v2 = a temporary copy (never committed) where TWO elements are moved in element_transforms:
//   X — an ELEC element with NO clash row at all in v1 — moved to the centre of an ARC wall Y, chosen by the witness so that X's moved box overlaps NO other element of any
//       discipline (an independent box test here, over every class): the only new box overlap is X|Y;
//   A — an element with EXACTLY ONE open clash A|B in v1 (and no other row) — moved 200 m away, so it overlaps nothing;
//   D — (C2.1) another element with exactly one open clash D|E in v1, disjoint from A|B — DELETED (its rows in every guid table), a pair whose element is gone.
// v2 is opened (same browser, same origin: the stored run is there; same building_name = the same model). EXPECTED, computed here from the v1 run read on the page (never from the
// classifier): NEW = {X|Y}, RESOLVED = {A|B, D|E}, STILL OPEN = v1's open set minus {A|B, D|E}.
// CLAIMS: D1 the open of v2 re-runs by itself and logs §CLASH-DIFF · D2 NEW / RESOLVED / STILL OPEN equal the expected sets exactly (set equality) · D3 the classification is shown
//   (#clash-diff-panel counts) · D4 its BCF export re-read by common/bcf_read.js gives one topic per classified pair, RESOLVED as TopicStatus Resolved · C1 control: v1 classified
//   against itself gives new=0 resolved=0 · C2 the narrow verdict of X|Y is CLASH (else INCONCLUSIVE: the move did not make an interpenetration).
// C2.1 (SPEC_COORDINATION.md §C2.1) — ISSUE: a row click in the panel did not move the camera (§ZOOM_SET_MISS: diff.js zoomToGuids looked for a per-element mesh the
//   batched scene does not have) and STILL OPEN had no row. D5.<new|resolved|still> clicking one row of each class tints exactly the pair, puts the camera target inside the
//   pair's union box (from the v2 file's rows) and both centres inside the view (NDC) · D6 the D|E row (D deleted) names D as not in this version and frames E alone.
// Run (shared browser lock): flock <lock> node viewer/tests/witness_clash_diff.js      Env: BLD_DIR (default ~/bim-ootb/buildings when the tree has no Duplex DB)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
fs.mkdirSync(path.join(__dirname, 'logs'), { recursive: true });
const LOGF = path.join(__dirname, 'logs', 'w_clash_diff.log'); fs.writeFileSync(LOGF, '');
const out = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); };
const S = (m) => out('§W-CLASH-DIFF ' + m);
let pass = 0, fail = 0, inc = 0;
const chk = (id, ok, info) => { ok ? pass++ : fail++; S((ok ? 'PASS ' : 'FAIL ') + id + (info ? '  ' + info : '')); return ok; };
const incon = (id, why) => { inc++; S('INCONCLUSIVE ' + id + ' — ' + why); };
const DB_NAME = 'Duplex_extracted.db';
const BLD = fs.existsSync(path.join(ROOT, 'buildings', DB_NAME)) ? path.join(ROOT, 'buildings') : (process.env.BLD_DIR || path.join(os.homedir(), 'bim-ootb', 'buildings'));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'wclashdiff-')), V2 = DB_NAME;
// v2 is served at the SAME url as v1 (measured 2026-12-14: the same bytes opened from another url give a different clash run — 532 vs 528 box rows, 18 unjudged —
// so a second url would mix a loader effect into the diff); the page's DB cache is cleared between the two opens so v2 is really fetched
let serveV2 = false;
const setEq = (a, b) => JSON.stringify([...new Set(a)].sort()) === JSON.stringify([...new Set(b)].sort());
const key = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

(async function main() {
  if (!fs.existsSync(path.join(BLD, DB_NAME))) { incon('ALL', 'no Duplex DB at ' + BLD); return finish(); }
  let puppeteer; try { puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e) { incon('ALL', 'puppeteer not found'); return finish(); }
  const SQL = await require('sql.js')();
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.db': 'application/octet-stream', '.png': 'image/png', '.svg': 'image/svg+xml' };
  const server = http.createServer((qq, r) => {
    const p = decodeURIComponent(qq.url.split('?')[0]); let f = path.join(ROOT, p);
    if (serveV2 && path.basename(p) === DB_NAME) f = path.join(TMP, V2);   // v2: the moved copy, at v1's url
    else if (!fs.existsSync(f) && /\/buildings\/[^/]+$/.test(p)) f = path.join(BLD, path.basename(p));   // /viewer/buildings/<db> too: else the Viewer self-heals to the LIVE copy (OCI), measured 2026-12-14: a different Duplex (1,119 rows)
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end('404 ' + p); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(b); });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const pg = await br.newPage(); await pg.setViewport({ width: 1400, height: 900 });
    const slog = [], errs = []; pg.on('console', (m) => { const t = m.text(); if (/§CLASH-RUN|§CLASH-DIFF|§CLASH_VERSIONS|§LAZY name=clashver|§LOAD_FAIL|§ZOOM_SET|§CLASH_PAIR_VIEW/.test(t)) { slog.push(t); out('  [page] ' + t.slice(0, 300)); } }); pg.on('pageerror', (e) => errs.push(String(e)));
    const openDb = async (name) => {
      await pg.goto(base + '/viewer/viewer.html?db=' + name, { waitUntil: 'domcontentloaded', timeout: 120000 });
      return pg.waitForFunction(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length && APP.streaming === false && APP.lazy && APP.clashNarrow && APP._queryClashesPairAll), { timeout: 240000, polling: 500 }).then(() => true, () => false);
    };
    if (!await openDb('buildings/' + DB_NAME)) { incon('ALL', 'v1 page never ready (' + errs.slice(0, 2).join(' | ') + ')'); return; }
    await pg.evaluate(() => new Promise((res) => { const r = indexedDB.deleteDatabase('bim_ootb_clash_runs'); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
    const hasMod = await pg.evaluate(() => APP.lazy('clashver').then(() => typeof APP.clashVersionRerun === 'function', () => false));
    if (!hasMod) { chk('D0 the Viewer can re-run clashes per version (APP.lazy(\'clashver\'))', false, 'no clashver row / module'); return; }
    // the person's "Re-run clashes" on v1 (stores the run)
    const v1 = await pg.evaluate(async () => { const r = await APP.clashVersionRerun({ show: false }); const ctl = APP.clashClassify(r.cur, r.cur); return { first: !!r.first, pairs: r.cur.pairs, version: r.cur.version, model: r.cur.model, ctl: { new: ctl.new.length, resolved: ctl.resolved.length, still: ctl.still.length } }; });
    const P = v1.pairs, open1 = Object.keys(P).filter((k) => P[k].verdict === 'CLASH'), all1 = Object.keys(P);
    S('v1 model=' + v1.model + ' version=' + v1.version.slice(0, 12) + ' rows=' + all1.length + ' open=' + open1.length + ' first=' + v1.first);
    chk('C1 control: v1 classified against itself -> new=' + v1.ctl.new + ' resolved=' + v1.ctl.resolved + ' still=' + v1.ctl.still, v1.ctl.new === 0 && v1.ctl.resolved === 0 && v1.ctl.still === open1.length);
    if (!open1.length) { incon('ALL', 'v1 has no open clash: nothing to resolve'); return; }
    // choose A (exactly one row, open) and X (no row at all, ELEC), Y (an ARC wall X can sit in alone)
    const cnt = {}; all1.forEach((k) => k.split('|').forEach((g) => { cnt[g] = (cnt[g] || 0) + 1; }));
    const db = new SQL.Database(fs.readFileSync(path.join(BLD, DB_NAME)));
    const q = (s, a) => { const st = db.prepare(s); st.bind(a || []); const r = []; while (st.step()) r.push(st.get()); st.free(); return r; };
    const A1 = open1.map((k) => k.split('|')).find((pr) => cnt[pr[0]] === 1 || cnt[pr[1]] === 1);
    if (!A1) { incon('ALL', 'no open clash whose element has exactly one row'); return; }
    const A = cnt[A1[0]] === 1 ? A1[0] : A1[1], AB = key(A1[0], A1[1]);
    const D1 = open1.map((k) => k.split('|')).find((pr) => key(pr[0], pr[1]) !== AB && pr.indexOf(A1[0]) < 0 && pr.indexOf(A1[1]) < 0 && (cnt[pr[0]] === 1 || cnt[pr[1]] === 1));
    if (!D1) { incon('ALL', 'no second open clash (disjoint from A|B) whose element has exactly one row'); return; }
    const D = cnt[D1[0]] === 1 ? D1[0] : D1[1], E = D === D1[0] ? D1[1] : D1[0], DE = key(D1[0], D1[1]);
    const box0 = q('SELECT m.guid, m.discipline, m.ifc_class, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y, t.bbox_z FROM element_transforms t JOIN elements_meta m USING(guid) WHERE t.bbox_x IS NOT NULL');
    const box = box0.filter((r) => r[0] !== D);   // D is gone in v2: it neither hosts X nor is hit by it
    const lo = (r) => [r[3] - r[6] / 2, r[4] - r[7] / 2, r[5] - r[8] / 2], hi = (r) => [r[3] + r[6] / 2, r[4] + r[7] / 2, r[5] + r[8] / 2];
    const overlaps = (aL, aH, r) => { const L = lo(r), H = hi(r); return [0, 1, 2].every((i) => aH[i] > L[i] && aL[i] < H[i]); };
    let X = null, Y = null;
    for (const x of box.filter((r) => r[1] === 'ELEC' && !cnt[r[0]] && r[0] !== A)) {
      for (const y of box.filter((r) => r[2] === 'IfcWallStandardCase' && r[0] !== A)) {
        const c = [y[3], y[4], y[5]], xL = [c[0] - x[6] / 2, c[1] - x[7] / 2, c[2] - x[8] / 2], xH = [c[0] + x[6] / 2, c[1] + x[7] / 2, c[2] + x[8] / 2];
        const hit = box.filter((r) => r[0] !== x[0] && overlaps(xL, xH, r));
        if (hit.length === 1 && hit[0][0] === y[0] && x[6] < y[6] + y[7]) { X = x; Y = y; break; }
      }
      if (X) break;
    }
    if (!X) { incon('ALL', 'no ELEC element + ARC wall pair where the moved box overlaps the wall alone'); return; }
    S('choice D=' + D + ' (its one open pair ' + DE + ', deleted in v2)');
    S('choice A=' + A + ' (its one open pair ' + AB + ') X=' + X[0] + ' (' + X[2] + ', no row in v1) -> centre of Y=' + Y[0] + ' (' + Y[2] + ')');
    // v2: the two moves, nothing else
    db.run('UPDATE element_transforms SET center_x = ?, center_y = ?, center_z = ? WHERE guid = ?', [Y[3], Y[4], Y[5], X[0]]);
    db.run('UPDATE element_transforms SET center_x = center_x + 200 WHERE guid = ?', [A]);
    ['elements_meta', 'element_transforms', 'element_instances', 'task_elements'].forEach((t) => { try { db.run('DELETE FROM ' + t + ' WHERE guid = ?', [D]); } catch (e) { /* table absent */ } });
    try { db.run('DROP TABLE IF EXISTS elements_rtree'); } catch (e) { /* no prebuilt index */ }
    const boxV2 = {}; q('SELECT guid, center_x, center_y, center_z, bbox_x, bbox_y, bbox_z FROM element_transforms WHERE bbox_x IS NOT NULL').forEach((r) => { boxV2[r[0]] = r.slice(1); });
    fs.writeFileSync(path.join(TMP, V2), Buffer.from(db.export())); db.close();
    const XY = key(X[0], Y[0]);
    const expNew = [XY], expRes = [AB, DE], expStill = open1.filter((k) => k !== AB && k !== DE);
    // open v2: the page re-runs by itself
    const mark = slog.length;
    serveV2 = true;
    await pg.evaluate(() => new Promise((res) => { const r = indexedDB.deleteDatabase('bim_ootb_cache'); r.onsuccess = r.onerror = r.onblocked = () => res(); }).then(() => (self.caches ? caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))) : null)));
    if (!await openDb('buildings/' + DB_NAME)) { incon('ALL', 'v2 page never ready'); return; }
    const got = await pg.waitForFunction(() => !!APP._clashDiff, { timeout: 600000, polling: 1000 }).then(() => true, () => false);
    const line = slog.slice(mark).find((l) => /^§CLASH-DIFF model=.* new=/.test(l));
    chk('D1 opening v2 re-ran the clash matrix by itself: ' + (line || 'no §CLASH-DIFF line'), got && !!line);
    if (!got) return;
    const r2 = await pg.evaluate(() => { const r = APP._clashDiff; return { diff: r.diff, xy: null, pairs: r.cur.pairs, counts: (document.getElementById('cd-counts') || {}).textContent || null }; });
    const d = r2.diff;
    S('expected new=' + JSON.stringify(expNew) + ' resolved=' + JSON.stringify(expRes) + ' still=' + expStill.length + ' | page new=' + JSON.stringify(d.new) + ' resolved=' + JSON.stringify(d.resolved) + ' still=' + d.still.length + ' unknown=' + d.unknown.length);
    const xyV = r2.pairs[XY] ? r2.pairs[XY].verdict : 'none';
    if (xyV !== 'CLASH') incon('C2', 'the narrow verdict of X|Y is ' + xyV + ' (the move did not make an interpenetration): D2 cannot judge NEW');
    else chk('C2 the narrow verdict of X|Y is CLASH', true);
    chk('D2 NEW / RESOLVED / STILL OPEN equal the expected sets exactly: new ' + d.new.length + '/' + expNew.length + ', resolved ' + d.resolved.length + '/' + expRes.length + ', still ' + d.still.length + '/' + expStill.length,
      setEq(d.new, expNew) && setEq(d.resolved, expRes) && setEq(d.still, expStill));
    chk('D3 the classification is shown: ' + JSON.stringify(r2.counts), !!r2.counts && r2.counts.indexOf('NEW ' + d.new.length) >= 0 && r2.counts.indexOf('RESOLVED ' + d.resolved.length) >= 0 && r2.counts.indexOf('STILL OPEN ' + d.still.length) >= 0);
    const bcf = await pg.evaluate(() => { if (!window.BcfWrite) return null; const u8 = APP.clashDiffBcf(); let b = ''; for (let i = 0; i < u8.length; i += 32766) b += btoa(String.fromCharCode.apply(null, u8.subarray(i, Math.min(i + 32766, u8.length)))); return b; });
    if (bcf == null) incon('D4', 'common/bcf_write.js is not loaded on this page');
    else {
      const AA = require(path.join(ROOT, 'erp', 'ad_attachment.js')), XML = require(path.join(ROOT, 'pdf', 'invoice_xml.js')), BR = require(path.join(ROOT, 'common', 'bcf_read.js'));
      const rd = BR.read(await AA.zipParse(new Uint8Array(Buffer.from(bcf, 'base64'))), { xmlTree: XML.xmlTree });
      const sel = (t) => key(t.viewpoints[0].selection[0], t.viewpoints[0].selection[1]);
      const res = rd.topics.filter((t) => t.status === 'Resolved').map(sel), nw = rd.topics.filter((t) => t.labels.indexOf('NEW') >= 0).map(sel);
      chk('D4 BCF export re-read: ' + rd.topics.length + ' topics (want ' + (d.new.length + d.resolved.length + d.still.length) + '), Resolved = ' + JSON.stringify(res) + ', NEW = ' + JSON.stringify(nw),
        rd.topics.length === d.new.length + d.resolved.length + d.still.length && setEq(res, expRes) && setEq(nw, expNew) && rd.problems.length === 0);
    }
    // C2.1: click one row of each class; read the view off the page (tinted GlobalIds, camera target, NDC of each present centre)
    const view = async (pk) => {
      const [a, b] = pk.split('|'), boxes = {}; [a, b].forEach((g) => { if (boxV2[g]) boxes[g] = boxV2[g]; });
      const m0 = slog.length;
      const row = await pg.evaluate((a, b) => {
        const el = Array.prototype.find.call(document.querySelectorAll('#clash-diff-panel .cd-pair'), (e) => e.dataset.a === a && e.dataset.b === b);
        if (!el) return false;
        if (APP.status) APP.status.textContent = '';
        el.click(); return true;
      }, a, b);
      if (!row) return { row: false, logs: [] };
      // arrival: the flight is 2000 ms of wall clock, but a headless frame can stall for seconds (measured: no frame between 1.6 s and 4.8 s), so wait for the camera to
      // reach the target the page's §CLASH_PAIR_VIEW states (the claim below is still judged against the witness's own box); no such line (main) -> a fixed 4 s
      const until = Date.now() + 20000; let tgt = null;
      while (Date.now() < until) {
        await new Promise((r) => setTimeout(r, 250));
        const l = slog.slice(m0).find((x) => /§CLASH_PAIR_VIEW/.test(x)), mm = l && /target=([-\d.]+),([-\d.]+),([-\d.]+)/.exec(l);
        if (mm) tgt = [+mm[1], +mm[2], +mm[3]];
        if (!tgt) { if (Date.now() > until - 16000) break; continue; }
        const t = await pg.evaluate(() => [APP.controls.target.x, APP.controls.target.y, APP.controls.target.z]);
        if ([0, 1, 2].every((j) => Math.abs(t[j] - tgt[j]) < 0.01)) break;
      }
      const v = await pg.evaluate((boxes) => {
        const sel = Array.from(new Set((APP._clashHighlights || []).map((m) => m.userData && m.userData.guid).filter(Boolean))).sort();
        const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity], ndc = {};
        APP.camera.updateMatrixWorld();
        Object.keys(boxes).forEach((g) => {
          const r = boxes[g];
          for (let i = 0; i < 8; i++) { const p = APP.ifc2three(r[0] + ((i & 1) ? 0.5 : -0.5) * r[3], r[1] + ((i & 2) ? 0.5 : -0.5) * r[4], r[2] + ((i & 4) ? 0.5 : -0.5) * r[5]); [p.x, p.y, p.z].forEach((x, j) => { mn[j] = Math.min(mn[j], x); mx[j] = Math.max(mx[j], x); }); }
          const c = APP.ifc2three(r[0], r[1], r[2]), w = new THREE.Vector3(c.x, c.y, c.z).project(APP.camera); ndc[g] = [w.x, w.y, w.z];
        });
        const t = [APP.controls.target.x, APP.controls.target.y, APP.controls.target.z];
        return { row: true, sel, t, mn, mx, ndc, status: APP.status ? APP.status.textContent : '' };
      }, boxes);
      v.logs = slog.slice(m0).filter((l) => /§ZOOM_SET|§CLASH_PAIR_VIEW/.test(l));
      if (v.row) {
        v.inBox = [0, 1, 2].every((j) => v.t[j] >= v.mn[j] - 1e-3 && v.t[j] <= v.mx[j] + 1e-3);
        v.inView = Object.keys(v.ndc).length > 0 && Object.keys(v.ndc).every((g) => { const n = v.ndc[g]; return Math.abs(n[0]) <= 1 && Math.abs(n[1]) <= 1 && n[2] > -1 && n[2] < 1; });
      }
      return v;
    };
    const fmt = (v) => !v.row ? 'no row in the panel' : 'sel=' + JSON.stringify(v.sel) + ' target=' + v.t.map((x) => x.toFixed(2)).join(',') + ' box=' + v.mn.map((x) => x.toFixed(2)).join(',') + '..' + v.mx.map((x) => x.toFixed(2)).join(',') +
      ' ndc=' + JSON.stringify(Object.values(v.ndc).map((n) => n.map((x) => +x.toFixed(3)))) + ' | ' + (v.logs.join(' ; ') || 'no §ZOOM/§CLASH_PAIR_VIEW line');
    const cause = await pg.evaluate((g) => { const s = {}; g.forEach((x) => { s[x] = true; }); return { mesh: APP.collectMeshes((o) => o.isMesh && !o.isInstancedMesh && s[o.userData.guid]).length,
      inst: APP.collectMeshes((o) => o.isInstancedMesh).length, mapped: g.filter((x) => APP.guidMap && APP.guidMap[x] != null).length }; }, XY.split('|'));
    S('cause (the X|Y pair): plain meshes carrying the GlobalId=' + cause.mesh + ' · InstancedMesh batches=' + cause.inst + ' · GlobalIds in APP.guidMap=' + cause.mapped + '/2 — diff.js zoomToGuids looks only for a plain mesh carrying the GlobalId, so it finds 0 of 2 (§ZOOM_SET_MISS)');
    for (const [kind, pk] of [['new', XY], ['resolved', AB], ['still', d.still[0]]]) {
      if (!pk) { incon('D5.' + kind, 'no ' + kind + ' pair'); continue; }
      const v = await view(pk);
      chk('D5.' + kind + ' row ' + pk + ' tints the pair and frames it: ' + fmt(v), v.row && setEq(v.sel, pk.split('|')) && v.inBox && v.inView);
    }
    const v6 = await view(DE);
    chk('D6 row ' + DE + ' (D deleted) says so and frames E alone: status=' + JSON.stringify(v6.status || '') + ' ' + fmt(v6),
      v6.row && (v6.status || '').indexOf(D) >= 0 && /not in this version/.test(v6.status || '') && setEq(v6.sel, [E]) && v6.inBox && v6.inView);
    if (errs.length) S('pageerrors=' + errs.length + ' first=' + errs.slice(0, 2).join(' | '));
  } finally { await br.close(); server.close(); finish(); }
})().catch((e) => { S('FAIL harness ' + (e && e.stack || e)); fail++; finish(); });

let _done = false;
function finish() {
  if (_done) return; _done = true;
  const verdict = fail ? 'FAIL' : (pass === 0 || inc ? 'INCONCLUSIVE' : 'PASS');
  S('VERDICT ' + verdict + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc);
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exitCode = fail ? 1 : (verdict === 'PASS' ? 0 : 2);
}
