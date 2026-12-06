// ⚠ DO NOT REMOVE — WITNESS W-HUD-CUE (bim-compiler prompts/HUD_GLASSES_CUES.md "Step 1 BUILD NOTES"). READ viewer/tests/witness_hud_cue.log AFTER EVERY RUN; an exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: "the HUD cue's arrowDeg / distanceM are the target's bearing minus the heading (clockwise from model north, IFC +Y), wrapped to (-180,180],
//   and the distance is the horizontal distance" — the one function the phone overlay (and later the glasses) trusts. A wrong sign, a degree/radian mix, a missing wrap or swapped axes would
//   send a worker the wrong way and every other check would still be green.
// HOW: viewer/hud_cue.js is loaded from source in a vm sandbox (pure part only: cueOf, wrap180, shouldEmit, splitLabel, distText).
//   T1 a hand-checked table (N/E/S/W, the 180 wrap, behind, heading 170/350 across the +-180 seam, offsets, dz, same point, label cap, kind/id)
//   T2 wrap180 boundary table (180 stays 180, -180 -> 180, 540, 190)
//   T3 REAL targets: the centroids of every storey + every IfcClass(>=5 elems) of the HHS Office DB (sql.js, AVG over element_transforms) x 6 poses x 7 headings, vs an INDEPENDENT formula
//      (project the offset on the pose's forward/right axes: atan2(v.right, v.forward); no bearing-minus-heading, no wrap) within 0.06 deg / 0.06 m (cueOf rounds to 0.1)
//   T4 the change rule table (shouldEmit) and the label/distance text rules
//   RED CONTROLS (each must make the witness FAIL, else INCONCLUSIVE): heading sign flipped · degrees/radians mixed · wrap removed · x/y axes swapped · change rule always-false.
// RUN: ln -s ~/bim-ootb/node_modules node_modules (worktree) ; node viewer/tests/witness_hud_cue.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const ROOT = path.resolve(__dirname, '../..'), SRC = fs.readFileSync(path.join(ROOT, 'viewer/hud_cue.js'), 'utf8');
const LOGF = path.join(__dirname, 'witness_hud_cue.log'), lines = [];
const S = m => { lines.push(m); console.log(m); };
let DBF = path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db'); if (!fs.existsSync(DBF) || fs.statSync(DBF).size < 4096) DBF = path.join(os.homedir(), 'bim-ootb/buildings/HHS_Office_Federated_extracted.db');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, console }, { filename: 'hud_cue.js' }); return m.exports; };
const near = (a, b, tol) => Math.abs(a - b) <= tol, angNear = (a, b, tol) => { let d = Math.abs(a - b) % 360; if (d > 180) d = 360 - d; return d <= tol; };

function run(H) {   // T1+T2; returns { R: { checks, fails[], pop }, ck }
  const R = { checks: 0, fails: [], pop: { t1: 0, t3: 0 } };
  const ck = (n, ok, m) => { R.checks++; if (!ok) R.fails.push(n + ' ' + m); return ok; };
  // T1: hand-checked (bearing clockwise from +Y; arrow = bearing - heading in (-180,180]); the numbers are worked by hand, not computed
  const P = (x, y, h) => ({ x, y, z: 1.6, headingDeg: h, src: 'walk' }), Tg = (x, y, z, label) => ({ x, y, z: z == null ? 1.6 : z, kind: 'storey', id: 'g1', label: label || 'Level 2' });
  const s10 = Math.sin(-170 * Math.PI / 180) * 10, c10 = Math.cos(-170 * Math.PI / 180) * 10, s170 = Math.sin(170 * Math.PI / 180) * 10, c170 = Math.cos(170 * Math.PI / 180) * 10;
  const T1 = [
    ['north ahead', P(0, 0, 0), Tg(0, 10), 0, 10], ['east = right', P(0, 0, 0), Tg(10, 0), 90, 10], ['south = behind (+180 stays +180)', P(0, 0, 0), Tg(0, -10), 180, 10], ['west = left', P(0, 0, 0), Tg(-10, 0), -90, 10],
    ['facing east, east ahead', P(0, 0, 90), Tg(10, 0), 0, 10], ['facing east, north is left', P(0, 0, 90), Tg(0, 10), -90, 10], ['facing south, north behind', P(0, 0, 180), Tg(0, 10), 180, 10],
    ['seam: heading 170, bearing -170 -> +20', P(0, 0, 170), Tg(s10, c10), 20, 10], ['seam: heading -170, bearing 170 -> -20', P(0, 0, -170), Tg(s170, c170), -20, 10],
    ['heading 350, bearing 10 -> +20', P(0, 0, 350), Tg(10 * Math.sin(10 * Math.PI / 180), 10 * Math.cos(10 * Math.PI / 180)), 20, 10],
    ['behind, offset pose (5,5)->(5,-5)', P(5, 5, 0), Tg(5, -5), 180, 10], ['offset pose, NE at heading 45 -> 0', P(100, 200, 45), Tg(110, 210), 0, 14.1],
    ['3-4-5 triangle: east 3 north 4, heading 0', P(0, 0, 0), Tg(3, 4), 36.9, 5], ['same point -> arrow 0, distance 0', P(2, 2, 77), Tg(2, 2), 0, 0]];
  T1.forEach(([n, p, t, a, d]) => { const c = H.cueOf({ pose: p, target: t }); R.pop.t1++; ck('T1 ' + n, near(c.arrowDeg, a, 0.05) && near(c.distanceM, d, 0.05), 'arrowDeg ' + c.arrowDeg + ' want ' + a + ' · distanceM ' + c.distanceM + ' want ' + d); });
  { const c = H.cueOf({ pose: P(0, 0, 0), target: Tg(3, 4, 4.6) }); ck('T1 dz', c.dzM === 3 && c.distanceM === 5, 'horizontal distance only (5), height difference apart (dzM ' + c.dzM + ' want 3)'); }
  { const c = H.cueOf({ pose: P(0, 0, 0), target: Tg(0, 10, 1.6, 'The very long label here') }); ck('T1 label', c.label === 'The very long', '<= 3 words: "' + c.label + '"'); }
  { const c = H.cueOf({ pose: P(0, 0, 0), target: { x: 0, y: 5, z: 0, kind: 'item', id: 'ABC', label: 'Door' } }); ck('T1 target', c.target.kind === 'item' && c.target.id === 'ABC' && c.label === 'Door' && c.pose === 'walk', 'target {kind,id} + pose source carried: ' + JSON.stringify(c.target)); }
  // T2
  [[180, 180], [-180, 180], [540, 180], [190, -170], [-190, 170], [0, 0], [360, 0], [-90, -90]].forEach(([a, w]) => ck('T2 wrap180(' + a + ')', H.wrap180(a) === w, 'got ' + H.wrap180(a) + ' want ' + w));
  return { R, ck };
}

(async () => {
  let initSqlJs; try { initSqlJs = require(path.join(ROOT, 'node_modules/sql.js')); } catch (e) { S('W-HUD-CUE INCONCLUSIVE SETUP sql.js not found (ln -s ~/bim-ootb/node_modules node_modules): ' + e.message); process.exitCode = 2; fs.writeFileSync(LOGF, lines.join('\n') + '\n'); return; }
  if (!fs.existsSync(DBF)) { S('W-HUD-CUE INCONCLUSIVE SETUP ' + DBF + ' missing'); process.exitCode = 2; fs.writeFileSync(LOGF, lines.join('\n') + '\n'); return; }
  const SQL = await initSqlJs(), db = new SQL.Database(new Uint8Array(fs.readFileSync(DBF)));
  const cents = db.exec("SELECT 'storey:'||m.storey, AVG(t.center_x), AVG(t.center_y), AVG(t.center_z), COUNT(*) FROM elements_meta m JOIN element_transforms t ON t.guid=m.guid WHERE m.storey IS NOT NULL AND t.center_x IS NOT NULL GROUP BY m.storey " +
    "UNION ALL SELECT 'class:'||m.ifc_class, AVG(t.center_x), AVG(t.center_y), AVG(t.center_z), COUNT(*) FROM elements_meta m JOIN element_transforms t ON t.guid=m.guid WHERE t.center_x IS NOT NULL GROUP BY m.ifc_class HAVING COUNT(*) >= 5")[0].values
    .map(r => ({ id: r[0], x: r[1], y: r[2], z: r[3], n: r[4] }));
  const xs = cents.map(c => c.x), ys = cents.map(c => c.y), ext = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  const poses = [[ext.x0, ext.y0], [ext.x1, ext.y1], [(ext.x0 + ext.x1) / 2, (ext.y0 + ext.y1) / 2], [ext.x0 - 25, ext.y1 + 40], [0, 0], [ext.x1 + 7.3, ext.y0 - 3.1]], heads = [0, 37, 90, 181, 270, -123, 359.5];
  S('§HUD_CUE_W real targets: ' + cents.length + ' centroids (storeys + classes >= 5 elements) from ' + path.basename(DBF) + ' x ' + poses.length + ' poses x ' + heads.length + ' headings = ' + cents.length * poses.length * heads.length + ' cases');

  const judge = (H, label) => {
    const { R, ck } = run(H);
    let n = 0, bad = 0, worst = 0, firstBad = '';
    cents.forEach(c => poses.forEach(([px, py]) => heads.forEach(h => {
      const cue = H.cueOf({ pose: { x: px, y: py, z: 1.6, headingDeg: h }, target: { x: c.x, y: c.y, z: c.z, kind: 'storey', id: c.id, label: c.id } });
      const hr = h * Math.PI / 180, fx = Math.sin(hr), fy = Math.cos(hr), rx = Math.cos(hr), ry = -Math.sin(hr), vx = c.x - px, vy = c.y - py;   // forward = (sin h, cos h), right = (cos h, -sin h)
      const wantA = Math.atan2(vx * rx + vy * ry, vx * fx + vy * fy) * 180 / Math.PI, wantD = Math.hypot(vx, vy); n++;
      const ok = (Math.hypot(vx, vy) < 0.05 || angNear(cue.arrowDeg, wantA, 0.06)) && near(cue.distanceM, wantD, 0.06) && cue.arrowDeg > -180 && cue.arrowDeg <= 180;
      if (!ok) { bad++; if (!firstBad) firstBad = c.id + ' pose(' + px.toFixed(1) + ',' + py.toFixed(1) + ') h=' + h + ' got ' + cue.arrowDeg + '/' + cue.distanceM + ' want ' + wantA.toFixed(2) + '/' + wantD.toFixed(2); }
      else worst = Math.max(worst, Math.min(Math.abs(cue.arrowDeg - wantA), 360 - Math.abs(cue.arrowDeg - wantA)));
    })));
    R.pop.t3 = n; ck('T3 real targets', n > 0 && bad === 0, n + ' cases, ' + bad + ' wrong' + (firstBad ? ' · first: ' + firstBad : '') + ' · worst |err| ' + worst.toFixed(3) + ' deg');
    // T4 change rule + text rules
    const base = { arrowDeg: 10, distanceM: 20, label: 'Level 2', target: { kind: 'storey', id: 'Level 2' }, pose: 'camera' }, mv = o => Object.assign({}, base, o);
    [['first cue', null, base, true], ['identical', base, base, false], ['arrow +1.9 deg', base, mv({ arrowDeg: 11.9 }), false], ['arrow +2 deg', base, mv({ arrowDeg: 12 }), true],
      ['arrow over the seam 179 -> -179 (2 deg)', mv({ arrowDeg: 179 }), mv({ arrowDeg: -179 }), true], ['arrow 179 -> -180.. 180 (1 deg)', mv({ arrowDeg: 179 }), mv({ arrowDeg: 180 }), false],
      ['distance +0.4 m', base, mv({ distanceM: 20.4 }), false], ['distance -0.5 m', base, mv({ distanceM: 19.5 }), true], ['other label', base, mv({ label: 'Level 3' }), true], ['other target id', base, mv({ target: { kind: 'storey', id: 'x' } }), true], ['pose source walk -> camera', mv({ pose: 'walk' }), mv({ pose: 'camera' }), true], ['settled: 1.9 deg + 0.4 m behind -> one more emit', base, mv({ arrowDeg: 11.9, distanceM: 20.4 }), true, true], ['settled: identical -> no emit', base, base, false, true], ['not settled: 1.9 deg behind -> hold', base, mv({ arrowDeg: 11.9 }), false, false], ['no next cue', base, null, false]]
      .forEach(([n, a, b, w, st]) => ck('T4 emit ' + n, H.shouldEmit(a, b, st) === w, 'shouldEmit -> ' + H.shouldEmit(a, b, st) + ' want ' + w));
    [['STOREY:Level 2', 'storey', 'Level 2'], ['ITEM:Door 12', 'item', 'Door 12'], ['no tag here', 'selection', 'no tag here'], ['', 'selection', '']].forEach(([i, k, t]) => { const r = H.splitLabel(i); ck('T4 label "' + i + '"', r.kind === k && r.text === t, JSON.stringify(r)); });
    [[0.04, '0.0 m'], [4.52, '4.5 m'], [9.96, '10.0 m'], [12, '12 m'], [12.5, '13 m'], [999.4, '999 m'], [1500, '1.5 km']].forEach(([m, w]) => { const r = H.distText(m); ck('T4 dist ' + m, r === w, '"' + r + '" want "' + w + '"'); });
    return R;
  };

  const base = judge(load(SRC), 'base');
  S('T1/T2/T3/T4 checks=' + base.checks + ' · hand-table cases=' + base.pop.t1 + ' · real cases=' + base.pop.t3);
  base.fails.forEach(f => S('FAIL ' + f));
  if (!base.fails.length) S('PASS all ' + base.checks + ' checks on the shipped hud_cue.js');

  // red controls
  const MUTS = [
    ['heading sign flipped', [['- p.headingDeg', '+ p.headingDeg']]], ['degrees/radians mixed (bearing left in radians)', [['Math.atan2(tx - px, ty - py) * 180 / Math.PI', 'Math.atan2(tx - px, ty - py)']]],
    ['no wrap to (-180,180]', [['return a > 180 ? a - 360 : a;', 'return a;']]], ['x/y axes swapped (bearing from +X)', [['Math.atan2(tx - px, ty - py)', 'Math.atan2(ty - py, tx - px)']]],
    ['change rule never emits', [['if (!next) return false; if (!prev) return true;', 'return false;']]], ['no settle emit (stale cue stays in the hysteresis band)', [['return !!settled &&', 'return false &&']]], ['distance not horizontal (3D)', [['d = Math.sqrt(dx * dx + dy * dy)', 'd = Math.sqrt(dx * dx + dy * dy + ((t.z || 0) - (p.z || 0)) * ((t.z || 0) - (p.z || 0)))']]]];
  let mutOk = 0, mutInc = 0;
  MUTS.forEach(([name, subs]) => {
    let m = SRC, built = true; subs.forEach(([f, t]) => { if (!m.includes(f)) built = false; m = m.replace(f, t); });
    if (!built) { mutInc++; S('INCONCLUSIVE MUT "' + name + '": the line to mutate was not found'); return; }
    const R = judge(load(m), name);
    if (R.fails.length) { mutOk++; S('PASS MUT "' + name + '" -> the witness FAILS (' + R.fails.length + ' checks red; first: ' + R.fails[0].slice(0, 110) + ')'); } else S('FAIL MUT "' + name + '" -> the witness stayed GREEN: it cannot see this defect');
  });
  const judged = base.pop.t1 > 0 && base.pop.t3 > 0;
  const fail = base.fails.length + (MUTS.length - mutInc - mutOk);
  S('\nW-HUD-CUE ' + (!judged || mutInc ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS') + ' checks=' + base.checks + ' fails=' + base.fails.length + ' real_cases=' + base.pop.t3 + ' centroids=' + cents.length + ' mutants_caught=' + mutOk + '/' + MUTS.length);
  fs.writeFileSync(LOGF, lines.join('\n') + '\n');
  process.exitCode = fail ? 1 : (!judged || mutInc) ? 2 : 0;
})();
