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
//   T5 (Step 1b, 2026-12-06) the target rule chooseTarget: WALK = the NEAREST selected element by HORIZONTAL distance from the pose (kind item, id = its guid, label = its class, mode nearest); CAMERA = the selection centroid, labelled by the selection (mode centroid).
//      A hand table (an element 50 m up, 3D would pick another) + REAL selections (every storey of the HHS Office: all its element centres) x 6 poses x 7 headings vs an INDEPENDENT minimum (a plain scan of hypot(dx,dy), no shared code),
//      and the whole cue from it (arrowDeg / distanceM vs the independent forward/right projection). Non-vacuity is printed: how many cases the nearest is NOT the element nearest the centroid, and how many a 3D rule would have chosen another element.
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
  const R = { checks: 0, fails: [], pop: { t1: 0, t3: 0, t5: 0 } };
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
  const sel = {}; db.exec("SELECT m.storey, t.guid, t.center_x, t.center_y, t.center_z, m.ifc_class FROM elements_meta m JOIN element_transforms t ON t.guid=m.guid WHERE m.storey IS NOT NULL AND t.center_x IS NOT NULL AND t.center_y IS NOT NULL")[0].values.forEach(r => { const e = sel[r[0]] || (sel[r[0]] = { ids: [], xs: [], ys: [], zs: [], cls: {} }); e.ids.push(r[1]); e.xs.push(r[2]); e.ys.push(r[3]); e.zs.push(r[4] == null ? 0 : r[4]); e.cls[r[1]] = r[5]; });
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
    // T5 the target rule (Step 1b)
    { const mkSel = st => { const e = sel[st]; return { ids: e.ids, xs: Float64Array.from(e.xs), ys: Float64Array.from(e.ys), zs: Float64Array.from(e.zs) }; };
      // hand table: pose (0,0,z 1.6); A (0,10,0) B (3,4,50) C (6,0,0): horizontal distances 10 / 5 / 6 -> B; 3D distances 10.1 / 50.2 / 6.2 -> C (a 3D rule is wrong); the farthest is A
      { const c = { ids: ['A', 'B', 'C'], xs: [0, 3, 6], ys: [10, 4, 0], zs: [0, 50, 0] }, cls = { A: 'IfcWall', B: 'IfcDoor', C: 'IfcBuildingElementProxy' }, mk = (walk, pose) => H.chooseTarget({ walk, pose, label: 'STOREY:Level 2', centroid: () => ({ x: 3, y: 4.67, z: 16.7, ids: c.ids }), centres: () => c, classOf: id => cls[id] });
        const w = mk(true, { x: 0, y: 0, z: 1.6, headingDeg: 0, src: 'walk' }), k = mk(false, { x: 0, y: 0, z: 1.6, headingDeg: 0, src: 'camera' }), e = mk(true, { x: 6, y: 0.2, z: 1.6, headingDeg: 0, src: 'walk' });
        R.pop.t5 = (R.pop.t5 || 0) + 3;
        ck('T5 hand walk', w && w.id === 'B' && w.kind === 'item' && w.mode === 'nearest' && w.label === 'Door' && w.x === 3 && w.y === 4 && w.z === 50, 'nearest horizontally = B (5.0 m; A 10.0, C 6.0; 3D would pick C): ' + JSON.stringify(w));
        ck('T5 hand camera', k && k.mode === 'centroid' && k.kind === 'storey' && k.id === 'Level 2' && k.label === 'Level 2' && k.x === 3, 'orbit camera keeps the centroid, labelled by the selection: ' + JSON.stringify(k));
        ck('T5 hand label', e && e.id === 'C' && e.label === 'Building Element Proxy', 'a pose beside C names its class as words: ' + JSON.stringify(e) + ' · classLabel(IfcDoor)=' + H.classLabel('IfcDoor')); }
      let n = 0, bad = 0, diffCentroid = 0, diff3d = 0, firstBad = '', camBad = 0, worst = 0;
      Object.keys(sel).forEach(st => { const c = mkSel(st), e = sel[st], cx = e.xs.reduce((a, b) => a + b, 0) / e.xs.length, cy = e.ys.reduce((a, b) => a + b, 0) / e.ys.length, cz = e.zs.reduce((a, b) => a + b, 0) / e.zs.length;
        poses.forEach(([px, py]) => heads.forEach(hd => {
          const pose = { x: px, y: py, z: 1.6, headingDeg: hd, src: 'walk' };
          // independent oracle: a plain scan, minimum horizontal distance (and the id set at that minimum, so a tie is not a false alarm)
          let dmin = Infinity, dmin3 = Infinity, i3 = -1, ic = -1, dcm = Infinity; for (let i = 0; i < e.xs.length; i++) { const d = Math.hypot(e.xs[i] - px, e.ys[i] - py); if (d < dmin) dmin = d; const d3 = Math.hypot(e.xs[i] - px, e.ys[i] - py, e.zs[i] - 1.6); if (d3 < dmin3) { dmin3 = d3; i3 = i; } const dc = Math.hypot(e.xs[i] - cx, e.ys[i] - cy); if (dc < dcm) { dcm = dc; ic = i; } }
          const ties = []; for (let i = 0; i < e.xs.length; i++) if (Math.hypot(e.xs[i] - px, e.ys[i] - py) - dmin < 1e-9) ties.push(e.ids[i]);
          const t = H.chooseTarget({ walk: true, pose, label: 'STOREY:' + st, centroid: () => ({ x: cx, y: cy, z: cz, ids: e.ids }), centres: () => c, classOf: id => e.cls[id] }); n++;
          const chosenD = t ? Math.hypot(t.x - px, t.y - py) : NaN, cue = t ? H.cueOf({ pose, target: t }) : null, hr = hd * Math.PI / 180, vx = t ? t.x - px : 0, vy = t ? t.y - py : 0, wantA = Math.atan2(vx * Math.cos(hr) - vy * Math.sin(hr), vx * Math.sin(hr) + vy * Math.cos(hr)) * 180 / Math.PI;
          const ok = !!t && t.mode === 'nearest' && t.kind === 'item' && ties.indexOf(t.id) >= 0 && near(chosenD, dmin, 1e-9) && t.label === H.classLabel(e.cls[t.id]) && near(cue.distanceM, dmin, 0.06) && (dmin < 0.05 || angNear(cue.arrowDeg, wantA, 0.06));
          if (!ok) { bad++; if (!firstBad) firstBad = st + ' pose(' + px.toFixed(1) + ',' + py.toFixed(1) + ') h=' + hd + ' chose ' + (t && t.id) + ' d=' + chosenD + ' want min ' + dmin; } else worst = Math.max(worst, Math.abs(chosenD - dmin));
          if (t && e.ids[ic] !== t.id) diffCentroid++; if (t && e.ids[i3] !== t.id && dmin3 > dmin + 1e-9) diff3d++;
          const k = H.chooseTarget({ walk: false, pose: Object.assign({}, pose, { src: 'camera' }), label: 'STOREY:' + st, centroid: () => ({ x: cx, y: cy, z: cz, ids: e.ids }), centres: () => { throw new Error('the orbit camera must not read per-element centres'); }, classOf: () => { throw new Error('no class in camera mode'); } });
          if (!(k && k.mode === 'centroid' && k.kind === 'storey' && k.id === st && k.label === st && near(k.x, cx, 1e-9) && near(k.y, cy, 1e-9))) camBad++; })); });
      R.pop.t5 = (R.pop.t5 || 0) + n; R.t5nv = { diffCentroid, diff3d, n };
      ck('T5 real selections', n > 0 && bad === 0, n + ' cases (' + Object.keys(sel).length + ' storeys of ' + path.basename(DBF) + ' x ' + poses.length + ' poses x ' + heads.length + ' headings), ' + bad + ' wrong' + (firstBad ? ' · first: ' + firstBad : '') + ' · worst |chosen distance - independent minimum| ' + worst.toExponential(1) + ' m');
      ck('T5 camera mode', n > 0 && camBad === 0, 'the orbit camera keeps the centroid (mode centroid, kind storey, id = the storey, label = the selection) in ' + n + ' cases, ' + camBad + ' wrong, per-element centres never read');
      ck('T5 non-vacuous', diffCentroid > 0 && diff3d > 0, 'the nearest is NOT the element nearest the centroid in ' + diffCentroid + ' of ' + n + ' cases, and a 3D rule would have chosen ANOTHER element in ' + diff3d + ' (a witness that cannot tell these apart would be vacuous)'); }
    return R;
  };

  const base = judge(load(SRC), 'base');
  S('T1/T2/T3/T4 checks=' + base.checks + ' · hand-table cases=' + base.pop.t1 + ' · real cases=' + base.pop.t3);
  base.fails.forEach(f => S('FAIL ' + f));
  S('§HUD_CUE_W T5 walk target = the NEAREST selected element: ' + base.pop.t5 + ' cases; non-vacuity: nearest != the element nearest the centroid in ' + base.t5nv.diffCentroid + ' of ' + base.t5nv.n + ', a 3D rule would choose another element in ' + base.t5nv.diff3d);
  if (!base.fails.length) S('PASS all ' + base.checks + ' checks on the shipped hud_cue.js');

  // red controls
  const MUTS = [
    ['nearest computed in 3D (height counted)', [['i = c && c.ids.length ? nearestIndex(o.pose, c.xs, c.ys) : -1;', 'i = c && c.ids.length ? (function () { var b = -1, bd = Infinity, k; for (k = 0; k < c.xs.length; k++) { var dx = c.xs[k] - o.pose.x, dy = c.ys[k] - o.pose.y, dz = c.zs[k] - (o.pose.z || 0), d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; b = k; } } return b; })() : -1;']]],
    ['the FARTHEST element instead of the nearest', [['if (d < bd) { bd = d; best = i; }', 'if (best < 0 || d > bd) { bd = d; best = i; }']]], ['walk mode keeps the centroid (Step 1b not applied)', [['if (o.walk) {', 'if (false) {']]], ['label = the selection in walk mode, not the class', [["label: classLabel(o.classOf(c.ids[i])) || 'Element'", "label: splitLabel(o.label).text"]]],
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
  const judged = base.pop.t1 > 0 && base.pop.t3 > 0 && base.pop.t5 > 0;
  const fail = base.fails.length + (MUTS.length - mutInc - mutOk);
  S('\nW-HUD-CUE ' + (!judged || mutInc ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS') + ' checks=' + base.checks + ' fails=' + base.fails.length + ' real_cases=' + base.pop.t3 + ' t5_cases=' + base.pop.t5 + ' centroids=' + cents.length + ' mutants_caught=' + mutOk + '/' + MUTS.length);
  fs.writeFileSync(LOGF, lines.join('\n') + '\n');
  process.exitCode = fail ? 1 : (!judged || mutInc) ? 2 : 0;
})();
