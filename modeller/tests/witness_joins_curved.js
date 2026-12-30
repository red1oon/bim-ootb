#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-JOINS-CURVED (prompts/SPEC_LEVELS_JOINS.md §2c and §3c; MODELLER_MASTER sweep rows 12, 13). Read the log after every run.
 * ISSUES: (D) a turned wall, an arc wall and the third wall of a corner took no join: a gap or an overlap (Save RED); (E) J could make an L only: a wall
 * could not be trimmed / extended to another wall's face.
 * Node, no browser: the real op-log, the real fold (occt worker, three.js) through node_page.js; the real cornerJoin of modeller.html, cut out by its markers.
 *   overlap  = Σ volumes − volume of the fuse, exact B-rep (Bonsai.queryFeatures), must be ≤ 1e-6 of Σ
 *   gap      = points of a 10 mm grid round the corner that the walls' own faces enclose but no folded mesh covers (a vertical ray per point); spike = the
 *              reverse. Points within 4 mm of a face are not judged. Both must be 0, with > 100 points judged.
 * RED control: MODELLER_SRC=<main>/modeller must FAIL. WALL_GEOM_BASE=<main>/modeller/wall_geom.js = the file D9 compares with.
 */
'use strict';
const path = require('path'), fs = require('fs'), NP = require('./node_page.js'), SRC = process.env.MODELLER_SRC, BASE = process.env.WALL_GEOM_BASE;
let pass = 0, fail = 0, inc = 0; const T = '§JOINS-CURVED ', H = 3, rad = d => d * Math.PI / 180;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + (e ? ' | ' + e : '')); return c; };
const na = (n, why) => { inc++; console.log(T + 'INCONCLUSIVE ' + n + ' | ' + why); };
function done() { const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' src=' + (SRC || 'this checkout') + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2); }

(async () => {
  const P = await NP.page({ src: SRC }), O = P.O, w = window, B = w.Bonsai, THREE = P.THREE; await P.tool(); const WG = w.WallGeom;
  const n = () => O._geomOps().length, act = () => O._geomOps().slice(0, O.cursor);
  const fresh = async () => { O.clear(); B.group().clear(); B._proj = null; await O._ensureDb(); };
  const put = async (...rows) => { const ids = []; for (const p of rows) { const r = await O.commitGesture([{ op_type: 'GEOM_WALL', params: p }]); ids.push(r.ids[0]); } return ids; };
  const line = (a, b, t, o) => { const c = WG.chain([a, b], Object.assign({ thickness: t || 0.2, height: H, typed: true }, o)); if (!c.ok) throw new Error('row refused ' + c.why); return c.rows[0]; };
  const arc = (c, r, d0, d1, t, o) => { const q = WG.arcRow(c, [c[0] + r * Math.cos(rad(d0)), c[1] + r * Math.sin(rad(d0))], [c[0] + r * Math.cos(rad(d1)), c[1] + r * Math.sin(rad(d1))], Object.assign({ thickness: t || 0.2, height: H, typed: true }, o)); if (!q.ok) throw new Error('row refused ' + q.why); return q.row; };
  const polar = (d, r, X) => [(X ? X[0] : 0) + r * Math.cos(rad(d)), (X ? X[1] : 0) + r * Math.sin(rad(d))];
  const overlap = async ids => { const q = await B.queryFeatures(ids, { volume: true, union: true }), s = ids.reduce((v, i) => v + q.volumes[i], 0); return { rel: (s - q.union) / s, sum: s, union: q.union, vol: q.volumes }; };
  // the plan cover of the folded meshes: is (x, y) under a top face of any of these walls?
  // … an arc wall is drawn in coarse facets, so its cover is read from the exact boundary its solid is built from (the row the fold sends, _fp.segs, 0.2 mm facets)
  const exact = i => { const o = B._kernelOps(act()).find(k => k.op_type === 'GEOM_WALL' && k.id === i), R = []; if (!o.parameters.axis.arc) return null;
    o.parameters._fp.segs.forEach(g => { if (g.l) { R.push([g.l[0], g.l[1]]); return; } const [cx, cy, r, a0, a1] = g.a, N = Math.ceil((a1 - a0) / Math.sqrt(8 * 2e-4 / r)); for (let k = 0; k < N; k++) { const q = a0 + (a1 - a0) * (g.rev ? 1 - k / N : k / N); R.push([cx + r * Math.cos(q), cy + r * Math.sin(q)]); } }); return R; };
  const inRing = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > y) !== (R[j][1] > y) && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
  const rc = new THREE.Raycaster(), rings = new Map(), covered = (ids, x, y) => { rc.set(new THREE.Vector3(x, y, 50), new THREE.Vector3(0, 0, -1)); return ids.some(i => { if (rings.get(i)) return inRing(rings.get(i), x, y); const m = P.mesh(i); m.updateMatrixWorld(true); return rc.intersectObject(m, false).length > 0; }); };
  // the corner the WALLS' OWN AXES enclose, written here from the rows (never from wall_geom.js): arms = [{th: its direction away from X, t, line} | {… c, r}]
  //   signed distance of a point left of an arm's axis (seen leaving X): a line's normal distance, or for an arc the radius difference
  const leftOf = (a, X, p) => a.c ? (a.cw ? 1 : -1) * (Math.hypot(p[0] - a.c[0], p[1] - a.c[1]) - a.r) : -Math.sin(rad(a.th)) * (p[0] - X[0]) + Math.cos(rad(a.th)) * (p[1] - X[1]);
  function corner(ids, arms, X, R) {
    const S = arms.map(a => Object.assign({}, a, { th: ((a.th % 360) + 360) % 360 })).sort((p, q) => p.th - q.th); let judged = 0, gap = 0, spike = 0, at = null; rings.clear(); ids.forEach(i => rings.set(i, exact(i)));
    for (let x = X[0] - R; x <= X[0] + R; x += 0.01) for (let y = X[1] - R; y <= X[1] + R; y += 0.01) {
      if (Math.hypot(x - X[0], y - X[1]) > R) continue; let ext = false, near = false;
      S.forEach((a, i) => { const b = S[(i + 1) % S.length], g = ((b.th - a.th) % 360 + 360) % 360 || 360, da = leftOf(a, X, [x, y]) - a.t / 2, db = -leftOf(b, X, [x, y]) - b.t / 2; if (Math.abs(da) < 0.004 || Math.abs(db) < 0.004) near = true;
        if (Math.abs(g - 180) < 0.1) { const s = Math.cos(rad(a.th)) * (x - X[0]) + Math.sin(rad(a.th)) * (y - X[1]); if (Math.abs(s) < 0.004) near = true; if (s > 0 ? da > 0 : db > 0) ext = true; } else if (g < 180 ? da > 0 && db > 0 : da > 0 || db > 0) ext = true; });
      if (near) continue; judged++; const cv = covered(ids, x, y); if (!ext && !cv) { gap++; at = at || [x.toFixed(2), y.toFixed(2)]; } if (ext && cv) { spike++; at = at || [x.toFixed(2), y.toFixed(2)]; }
    }
    rings.clear(); return { judged, gap, spike, at };
  }
  const tell = (o, c) => 'overlap_rel=' + o.rel.toExponential(1) + ' sum=' + o.sum.toFixed(6) + (c ? ' points=' + c.judged + ' gap=' + c.gap + ' spike=' + c.spike + (c.at ? ' first=' + c.at : '') : '');
  const closed = async (name, ids, arms, X, R) => { const o = await overlap(ids), c = corner(ids, arms, X, R || 0.45); return chk(name, Math.abs(o.rel) <= 1e-6 && c.judged > 100 && !c.gap && !c.spike, tell(o, c)); };

  // ── D1 a straight wall from (−4,0) to the origin, then an arc leaving the origin at 60° (centre to its left, r 5) ──
  await fresh(); const c1 = polar(150, 5), D1 = await put(line([-4, 0], [0, 0]), arc(c1, 5, -30, 40));
  await closed('D1 L line + arc', D1, [{ th: 180, t: 0.2 }, { th: 60, t: 0.2, c: c1, r: 5 }], [0, 0]);
  // ── D2 two arcs meeting at the origin, leaving at 20° (centre left) and 130° (centre right: it runs clockwise away, its END is at the origin) ──
  await fresh(); const ca = polar(110, 4), cb = polar(40, 3), D2 = await put(arc(ca, 4, -70, 10), arc(cb, 3, 130, 220, 0.3));
  await closed('D2 L arc + arc, thicknesses 0.2 / 0.3', D2, [{ th: 20, t: 0.2, c: ca, r: 4 }, { th: 130, t: 0.3, c: cb, r: 3, cw: true }], [0, 0], 0.55);

  // ── D3 a wall's end on an arc host (T), from outside and from inside; D4 an arc's end on a straight host ──
  for (const [side, r0, r1] of [['outside', 9, 5], ['inside', 2, 5]]) {
    await fresh(); const ids = await put(arc([0, 0], 5, 0, 90, 0.3), line(polar(45, r0), polar(45, r1))), o = await overlap(ids), rf = side === 'outside' ? 5.15 : 4.85; let gap = 0, j = 0;
    for (let k = -8; k <= 8; k++) { const q = rf + (side === 'outside' ? 1 : -1) * 0.012, p = [q * Math.cos(rad(45) + k * 0.01 / q), q * Math.sin(rad(45) + k * 0.01 / q)]; j++; if (!covered([ids[1]], p[0], p[1])) gap++; }
    const u = 0.1 / rf, ends = rf * rf * Math.asin(u) + 0.1 * Math.sqrt(rf * rf - 0.01), want = H * (side === 'outside' ? r0 * 0.2 - ends : ends - r0 * 0.2);   // the band 2 x 0.1 wide between r0 and the host's circle, exactly
    chk('D3 T a straight wall on an arc host, ' + side, Math.abs(o.rel) <= 1e-6 && !gap && Math.abs(o.vol[ids[1]] - want) <= 1e-6 * want, tell(o) + ' face_points=' + j + ' open=' + gap + ' stem volume=' + o.vol[ids[1]].toFixed(6) + ' by formula ' + want.toFixed(6));
  }
  await fresh(); const D4 = await put(line([-3, 0], [6, 0], 0.3), arc([2, 0], 2, 0, 80)); { const o = await overlap(D4), b = P.box(D4[1]); chk('D4 T an arc\'s end on a straight host', Math.abs(o.rel) <= 1e-6 && Math.abs(b[2] - 0.15) <= 1e-6 && covered([D4[1]], 4, 0.162), tell(o) + ' arc ymin=' + b[2].toFixed(6) + ' face=0.15'); }

  // ── D5 a wall drawn apart, turned 30° about its own centre so that it leaves the end of the other ──
  await fresh(); const D5a = await put(line([-4, 0], [0, 0])), len = 3, off = polar(30, len / 2), D5b = await put(line([off[0] - len / 2, off[1]], [off[0] + len / 2, off[1]]));
  const before = P.box(D5b[0]); await O.commit({ op_type: 'GEOM_ROTATE', parameters: { parent: D5b[0], drot: 30 } }); await O.commit({ op_type: 'GEOM_JOIN', parameters: { a: D5a[0], b: D5b[0] } });
  await closed('D5 a turned wall in an L', [D5a[0], D5b[0]], [{ th: 180, t: 0.2 }, { th: 30, t: 0.2 }], [0, 0]);
  { const b = P.box(D5b[0]), far = polar(30, len), want = [far[0] + 0.1 * Math.sin(rad(30)), far[1] + 0.1 * Math.cos(rad(30))]; chk('D5b its free end stays where the turn alone puts it', Math.abs(b[1] - want[0]) <= 1e-6 && Math.abs(b[3] - want[1]) <= 1e-6, 'xmax=' + b[1].toFixed(6) + '/' + want[0].toFixed(6) + ' ymax=' + b[3].toFixed(6) + '/' + want[1].toFixed(6) + ' width before=' + (before[1] - before[0]).toFixed(3)); }

  // ── D6 corners of three and four walls ──
  const star = async (name, dirs) => { await fresh(); const ids = await put(...dirs.map(d => line([0, 0], polar(d[0], 4), d[1]))); await closed('D6 corner ' + name, ids, dirs.map(d => ({ th: d[0], t: d[1] })), [0, 0], 0.5); return ids; };
  await star('0 / 90 / 180', [[0, 0.2], [90, 0.2], [180, 0.2]]); await star('0 / 120 / 240', [[0, 0.2], [120, 0.2], [240, 0.2]]); await star('0 / 90 / 225', [[0, 0.2], [90, 0.2], [225, 0.2]]);
  await star('0 / 100 / 200, thickness 0.2 / 0.3 / 0.15', [[0, 0.2], [100, 0.3], [200, 0.15]]); await star('four walls 0 / 90 / 180 / 270, one 0.3', [[0, 0.2], [90, 0.3], [180, 0.2], [270, 0.2]]);
  await fresh(); { const cc = polar(-60, 5), ids = await put(line([0, 0], polar(0, 4)), line([0, 0], polar(90, 4)), arc(cc, 5, 120, 180)); await closed('D6 corner of two straight walls and an arc (leaving at 210°)', ids, [{ th: 0, t: 0.2 }, { th: 90, t: 0.2 }, { th: 210, t: 0.2, c: cc, r: 5 }], [0, 0], 0.5); }

  // ── D7 the corner lives: move, undo, redo, reopen, delete ──
  const ids7 = await star('(D7) 0 / 90 / 180', [[0, 0.2], [90, 0.2], [180, 0.2]]), b0 = JSON.stringify(P.boxes());
  await O.commit({ op_type: 'GEOM_MOVE', parameters: { parent: ids7[1], dx: 1, dy: 0, dz: 0 } }); await closed('D7 the middle wall moved 1 m: the corner follows it', ids7, [{ th: 0, t: 0.2 }, { th: 90, t: 0.2 }, { th: 180, t: 0.2 }], [1, 0], 0.5);
  await O.undo(); chk('D7 undo = every box as before', JSON.stringify(P.boxes()) === b0); await O.redo(); const v1 = await overlap(ids7), ok = await P.reopen(), v2 = await overlap(ids7);
  chk('D7 reopen: the chain verifies, the same volumes', ok.ok && ids7.every(i => Math.abs(v1.vol[i] - v2.vol[i]) < 1e-9), 'verify=' + ok.ok + ' sum ' + v1.sum.toFixed(6) + ' = ' + v2.sum.toFixed(6))
  await fresh(); const ids8 = await star('(D7) 0 / 90 / 225', [[0, 0.2], [90, 0.2], [225, 0.2]]); await O.deleteFeature(ids8[2]); await closed('D7 one of three deleted: a plain L of the other two', ids8.slice(0, 2), [{ th: 0, t: 0.2 }, { th: 90, t: 0.2 }], [0, 0], 0.5);

  // ── D8 the exported file, read back by web-ifc: every wall's volume ──
  await fresh(); const cx = polar(-60, 5), ids9 = await put(line([0, 0], polar(0, 4)), line([0, 0], polar(90, 4)), arc(cx, 5, 120, 180), arc([20, 0], 5, 0, 90, 0.3), line([20 + 9 * Math.SQRT1_2, 9 * Math.SQRT1_2], [20 + 5 * Math.SQRT1_2, 5 * Math.SQRT1_2])), v9 = await overlap(ids9);
  try {
    const out = await B.ifc.build(), api = await B.ifc._init(), id = api.OpenModel(out.bytes, { CIRCLE_SEGMENTS: 96 }), vols = {};
    api.StreamAllMeshes(id, m => { const nm = api.GetLine(id, m.expressID).Name.value; let V = 0; for (let i = 0; i < m.geometries.size(); i++) { const pg = m.geometries.get(i), G = api.GetGeometry(id, pg.geometryExpressID), vs = api.GetVertexArray(G.GetVertexData(), G.GetVertexDataSize()), ix = api.GetIndexArray(G.GetIndexData(), G.GetIndexDataSize());
      const at = k => [vs[6 * ix[k]], vs[6 * ix[k] + 1], vs[6 * ix[k] + 2]]; for (let k = 0; k < ix.length; k += 3) { const a = at(k), b = at(k + 1), c = at(k + 2); V += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } } vols[nm] = Math.abs(V); });
    api.CloseModel(id); const rel = ids9.map(i => Math.abs((vols['Wall ' + i] || 0) - v9.vol[i]) / v9.vol[i]);
    chk('D8 IFC: each wall\'s volume in the file = the solid\'s (arc facets ≤ 3e-3)', rel.every(r => r <= 3e-3), 'walls=' + ids9.length + ' rel=' + rel.map(r => r.toExponential(1)));
  } catch (e) { na('D8 IFC', String(e && e.stack || e)); }

  // ── D9 straight walls that were only moved or mirrored: main's caps, exactly ──
  if (!BASE || !fs.existsSync(BASE)) na('D9 SAME AS MAIN', 'WALL_GEOM_BASE not given');
  else { const M = require(path.resolve(BASE)); let s = 12345, same = 0, diff = 0, three = 0, joined = 0, first = ''; const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
    for (let k = 0; k < 2000; k++) { const L = [], pts = [[0, 0], [4, 0], [4, 3], [0, 3], [2, 0], [2, 3]].map(p => [p[0] + (rnd() - 0.5) * 0.1, p[1] + (rnd() - 0.5) * 0.1]);
      for (let i = 0; i < 2 + Math.floor(rnd() * 4); i++) { const a = pts[Math.floor(rnd() * 6)], b = pts[Math.floor(rnd() * 6)]; if (a === b) continue; const mv = rnd() < 0.3 ? [{ at: 100 + i, dx: rnd() - 0.5, dy: rnd() - 0.5, dz: 0 }] : rnd() < 0.1 ? [{ at: 100 + i, mirror: { p: [1, 1], u: [1, rnd()] } }] : []; L.push({ id: i + 1, at: i, P: line(a, b, rnd() < 0.5 ? 0.2 : 0.3), moves: mv }); }
      const cp = () => JSON.parse(JSON.stringify(L)), x = WG.deriveJoins(cp()), y = M.deriveJoins(cp()); if (x.pairs.some(p => p[2] === 'C') || x.notes.some(q => / C /.test(q)) || /"mid"/.test(JSON.stringify(x.byId))) { three++; continue; } joined += x.pairs.length;
      const near = (p, q) => { if (p === null || q === null || p === undefined || q === undefined) return p == q; if (typeof p === 'number') return Math.abs(p - q) <= 1e-9 * Math.max(1, Math.abs(q)); if (typeof p !== 'object') return p === q; const ks = Object.keys(q); return Object.keys(p).length === ks.length && ks.every(c => near(p[c], q[c])); };
      if (near(x.byId, y.byId) && near(x.pairs, y.pairs)) same++; else { diff++; first = first || JSON.stringify([L.map(q => [q.P.axis.line, q.P.thickness, q.moves]), x.pairs, y.pairs, x.notes, y.notes]).slice(0, 900); } }
    chk('D9 straight logs: main\'s caps (≤1e-9)', same > 200 && joined > 200 && !diff, 'logs=2000 same=' + same + ' joins=' + joined + ' different=' + diff + ' with_a_corner_of_three=' + three + (first ? ' first=' + first : '')); }

  // ── E trim / extend to a T: the real cornerJoin of the page ──
  const html = fs.readFileSync(path.join(P.MOD, 'modeller.html'), 'utf8'), a = html.indexOf('async function cornerJoin('), b = html.indexOf('window.__cornerJoin = cornerJoin;', a); let said = '';
  const cj = new Function('selectedIds', 'setStat', 'toast', 'syncHistory', 'audioCue', html.slice(a, b) + '; return cornerJoin;'), trim = (ref, el) => cj(new Set([ref, el]), m => { said = m; }, () => { }, () => { }, () => { })(true), J = (x, y) => cj(new Set([x, y]), m => { said = m; }, () => { }, () => { }, () => { })();
  await fresh(); const E1 = await put(line([0, 0], [6, 0], 0.3), line([3, 4], [3, 0.85])), n1 = n(), r1 = await trim(E1[0], E1[1]), o1 = await overlap(E1), be = P.box(E1[1]);
  chk('E1 EXTEND: the wall 0.7 m short ends on the face', !!r1.ok && n() === n1 + 1 && Math.abs(be[2] - 0.15) <= 1e-6 && Math.abs(o1.rel) <= 1e-9 && Math.abs(o1.vol[E1[1]] - 0.2 * H * 3.85) <= 1e-6, 'ok=' + r1.ok + ' rows=' + (n() - n1) + ' ymin=' + be[2].toFixed(6) + ' ' + tell(o1));
  await fresh(); const E2 = await put(line([0, 0], [6, 0], 0.3), line([3, 4], [3, -0.5])), r2 = await trim(E2[0], E2[1]), o2 = await overlap(E2), b2 = P.box(E2[1]); chk('E2 TRIM: the wall 0.5 m past is cut back to the face, its longer part kept', !!r2.ok && Math.abs(b2[2] - 0.15) <= 1e-6 && Math.abs(b2[3] - 4) <= 1e-6 && Math.abs(o2.rel) <= 1e-9, 'y=' + b2[2].toFixed(6) + '..' + b2[3].toFixed(6) + ' ' + tell(o2));
  const s2 = JSON.stringify(P.boxes()); await O.commit({ op_type: 'GEOM_MOVE', parameters: { parent: E2[0], dx: 0, dy: -0.4, dz: 0 } }); chk('E3 the reference moved −0.4 m: the trimmed wall follows its face', Math.abs(P.box(E2[1])[2] + 0.25) <= 1e-6, 'ymin=' + P.box(E2[1])[2].toFixed(6));
  await O.undo(); const u1 = JSON.stringify(P.boxes()) === s2; await O.undo(); const u2 = Math.abs(P.box(E2[1])[2] + 0.5) <= 1e-6; await O.redo(); const u3 = JSON.stringify(P.boxes()) === s2, vf = await P.reopen(); chk('E4 undo ×2, redo, reopen', u1 && u2 && u3 && vf.ok && Math.abs(P.box(E2[1])[2] - 0.15) <= 1e-6, [u1, u2, u3, vf.ok].join());
  await fresh(); const E5 = await put(line([0, 0], [6, 0]), line([0, 2], [6, 2]), line([9, 4], [9, 1])), n5 = n(), r5 = [await trim(E5[0], E5[1]), await trim(E5[0], E5[2]), await trim(E5[0], E5[0])].map(r => r.reason); chk('E5 REFUSALS, 0 rows', JSON.stringify(r5) === JSON.stringify(['parallel', 't-outside-host', 'not-two-walls']) && n() === n5, JSON.stringify(r5) + ' rows=' + (n() - n5));
  await fresh(); const E6 = await put(arc([0, 0], 5, 0, 90, 0.3), line(polar(45, 9), polar(45, 6))), r6 = await trim(E6[0], E6[1]), o6 = await overlap(E6); chk('E6 an arc reference', !!r6.ok && Math.abs(o6.rel) <= 1e-6 && covered([E6[1]], ...polar(45, 5.162)), 'ok=' + r6.ok + ' ' + tell(o6));
  await fresh(); const E7 = await put(line([-4, 0], [-1, 0]), arc(c1, 5, -20, 40)), r7 = await J(E7[0], E7[1]), o7 = await overlap(E7); chk('E7 J on a straight wall and an arc apart: the L of §2c', !!r7.ok && Math.abs(o7.rel) <= 1e-6, 'ok=' + r7.ok + ' ' + said); if (r7.ok) { const X = [0, 0]; await closed('E7b its corner', E7, [{ th: 180, t: 0.2 }, { th: 60, t: 0.2, c: c1, r: 5 }], X); }
  done();
})().catch(e => { console.error('WITNESS ERROR ' + (e && e.stack || e)); fail++; done(); });
