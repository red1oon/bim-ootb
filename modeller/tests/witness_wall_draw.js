#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-WALL-DRAW (prompts/SPEC_DESIGNER_PARITY.md §1 GEOM_WALL). Read the log after every run; an exit code is not evidence.
 * ISSUE: "we cannot draw a wall by its centre line, and an arc wall leaves the file as nothing". The Wall tool (designer_wall.js, loaded on the
 * first click) is driven through the real toolbar with real mouse clicks; every claim is a number read off app state (op rows, B-rep volumes from
 * the worker's own fold, mesh AABBs, raycasts, the exported file re-read), never pixels. A claim that judged nothing prints INCONCLUSIVE (= not passed).
 *   X0  (measure; RED expected on main) a sketched rectangle moved by the Move tool (real select + M + →) and exported: the file's wall, re-read by
 *       our own extractor (ifc_open_db.js + ifc_extract_core.js, node), has the on-screen world bbox (≤1e-6 m)?
 *   W1  line: 2 clicks, typed t / h → 1 GEOM_WALL row; mesh AABB = footprint ⊕ height (≤1e-6 m); B-rep volume = L·t·h (≤1e-6 rel)
 *   W2  rectangle: 2 corners → 4 rows in ONE gid; volume of their union = Σ volumes = the band 2t(a+b)·h (mitred: no overlap, no gap);
 *       ONE Ctrl+Z removes all 4, Ctrl+Y restores them with per-fid position hashes identical
 *   W3  arc: centre, start, end → volume = ½(ro²−ri²)·Δa·h. RED control: the sketch arc at the same centre / radius is the PIE ½r²Δa·h and
 *       must FAIL the band formula (the witness can tell a band from a sector)
 *   W4  export the line + arc + rectangle, re-open the file in a FRESH page through the real Open ▸ local file: 6 IfcWall; each with an Axis
 *       (Curve2D) and a SweptSolid Body; the arc wall's profile is an IfcIndexedPolyCurve with IfcArcIndex; re-extracted volumes vs W1–W3.
 *       RED (main): the sketch arc exports 0 products (bonsai_ifc.js:336)
 *   W5  (Duplex) copy-into-wall onto a drawn line wall: 3 rows (INSERT + CUT + LINK) in one gid; the hole goes through (ray); the export has
 *       +1 IfcOpeningElement / RelVoids / RelFills. RED (main): refused target-not-wall
 *   W6  every §1 refusal from a real gesture, 0 rows: zero-length, no-thickness, no-height, arc-thickness-exceeds-radius, arc-sweep-full,
 *       self-overlap, target-curved, off-wall
 *   J0  (measure) two walls of DIFFERENT gestures overlapping at a corner, then Save: §WALL-JOIN gate=<GREEN|RED|INCONCLUSIVE>
 *   cost: one §WALL commit rows= ms= line per gesture (printed in §WD-COST).
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_wall_draw.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { runE2E } = require('./e2e_harness');
const ROOT = path.join(__dirname, '..', '..'), NM = path.join(os.homedir(), 'bim-compiler', 'node_modules');
const WebIFC = require(path.join(NM, 'web-ifc')), initSqlJs = require(path.join(NM, 'sql.js'));
const Core = require(path.join(ROOT, 'modeller', 'dxf2bim', 'ifc_extract_core.js')), IOD = require(path.join(ROOT, 'modeller', 'ifc_open_db.js'));
let GridRead = null; try { GridRead = require(path.join(ROOT, 'common', 'ifc_grid_read.js')); } catch (e) { /* older tree */ }
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'designer');
const T6 = 1e-6, VREL = 1e-6;
const inc = (t, name, why) => { console.log('§WD INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-WALL-DRAW', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  fs.mkdirSync(OUT, { recursive: true });
  // ── page helpers (plan camera, a real click at a world point, volumes from the worker's fold, per-fid mesh facts) ──
  await pg.evaluate(() => {
    window.__wd = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); return true; },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      hash(f) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; } return p.count + ':' + h; },
      meshVol(f) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, ix = m.geometry.index; let v = 0; const n = ix ? ix.count : p.count; const g = i => ix ? ix.getX(i) : i;
        for (let i = 0; i + 2 < n; i += 3) { const a = g(i), b = g(i + 1), c = g(i + 2); v += (p.getX(a) * (p.getY(b) * p.getZ(c) - p.getZ(b) * p.getY(c)) - p.getY(a) * (p.getX(b) * p.getZ(c) - p.getZ(b) * p.getX(c)) + p.getZ(a) * (p.getX(b) * p.getY(c) - p.getY(b) * p.getX(c))) / 6; } return Math.abs(v); },
      async vols(fids, union) { if (window.Bonsai.queryFeatures) { const q = await window.Bonsai.queryFeatures(fids, { volume: true, union: !!union }); return { by: 'brep', volumes: q.volumes, union: q.union }; }
        const out = {}; fids.forEach(f => { out[f] = this.meshVol(f); }); return { by: 'mesh', volumes: out, union: null }; },
      rows(n) { const O = window.Bonsai.oplog, gidOf = new Map(O._allGeom().map(o => [o.id, o.gid])); return O._geomOps().slice(n).map(o => ({ id: o.id, op_type: o.op_type, gid: gidOf.get(o.id), p: o.parameters })); },
      len() { return window.Bonsai.oplog.length; },
    };
  });
  // a real click at a world point on z = 0; the pixel must be the canvas (a refusal toast lingers ~7 s and a real user would wait for it too)
  const click = async (x, y) => {
    const p = await pg.evaluate((a, b) => window.__wd.px(a, b, 0), x, y);
    let el = null; for (let i = 0; i < 40; i++) { el = await pg.evaluate((a, b) => { const e = document.elementFromPoint(a, b); return e === window.A.renderer.domElement ? null : (e ? e.tagName + '#' + e.id + '.' + e.className : 'none'); }, p[0], p[1]); if (!el) break; await sleep(250); }
    if (el) console.log('§WD click (' + x + ',' + y + ') blocked by ' + el);
    await pg.mouse.move(p[0], p[1]); await sleep(40); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(220);
  };
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const settle = async (mark) => { const r = await t.foldSettled(mark, 60000); return r; };
  const costs = [];
  const hasWall = await pg.evaluate(() => !!document.getElementById('b-wall'));
  console.log('§WD page wallTool=' + hasWall + ' queryFeatures=' + await pg.evaluate(() => !!window.Bonsai.queryFeatures));

  // the Wall tool: first click loads designer_wall.js; set mode by the mode button, type t / h
  const wallOn = async () => { const on = await pg.evaluate(() => !!(window.DesignerWall && window.DesignerWall.active)); if (!on) { const m = t.slog.length; await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, m, 30000); } };
  const wallOff = async () => { if (await pg.evaluate(() => !!(window.DesignerWall && window.DesignerWall.active))) { await t.clickSel('#b-wall'); await sleep(200); } };
  const wallMode = async (m) => { for (let i = 0; i < 5 && await pg.evaluate(() => window.DesignerWall.mode) !== m; i++) { await t.clickSel('#b-wallmode'); await sleep(120); } return pg.evaluate(() => window.DesignerWall.mode); };
  // one gesture: clicks → the §WALL commit or §WALL-REFUSE line, the rows it wrote
  const gesture = async (pts, endKey) => {
    const n0 = await pg.evaluate(() => window.__wd.len()), mark = t.slog.length;
    for (const p of pts) await click(p[0], p[1]);
    if (endKey) { await pg.keyboard.press(endKey); }
    const l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, mark, 30000);
    if (l && /^§WALL commit /.test(l)) { await settle(mark); costs.push(l); }
    const rows = await pg.evaluate(n => window.__wd.rows(n), n0);
    return { line: l, rows, n0 };
  };
  let WG = null; try { WG = require(path.join(ROOT, 'modeller', 'wall_geom.js')); } catch (e) { WG = null; }   // absent on main (before §1)
  const fp = (P) => WG.footprint(P);
  const rel = (a, b) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-12);

  // ═════ the EMPTY model (fresh page, nothing opened) ═════
  await pg.evaluate(() => window.__wd.plan(4, 3, 16));
  const W = { lineFid: null, rectFids: [], arcFid: null, expect: {} };
  if (!hasWall) {
    ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'].forEach(k => inc(t, k, 'no #b-wall on this page (main before §1)'));
    // the RED controls that need no Wall tool: today's sketch arc (centre, start, end) is a PIE, and it leaves the file as nothing
    await t.clickSel('#b-sketch'); await sleep(300);
    for (let i = 0; i < 6 && await pg.evaluate(() => window.Bonsai.sketch.mode) !== 'arc'; i++) { await t.clickSel('#b-constrain'); await sleep(120); }
    await pg.evaluate(() => window.__wd.plan(10, 3, 16));
    for (const p of [[10, 2], [12.5, 2], [10, 5]]) await click(p[0], p[1]);
    await typeIn('#dim-depth', '3');
    const n0 = await pg.evaluate(() => window.__wd.len()), mk = t.slog.length; await t.clickSel('#b-extrude'); await waitLine(/§OPLOG commit rowId=/, mk, 30000); await settle(mk);
    const sk = (await pg.evaluate(n => window.__wd.rows(n), n0)).find(r => r.op_type === 'GEOM_EXTRUDE_POLY');
    if (sk) {
      const a = sk.p.profile.arc, sw = ((a.endAngle - a.startAngle) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), pie = 0.5 * a.r * a.r * sw * sk.p.depth, band = 0.5 * ((a.r + 0.1) ** 2 - (a.r - 0.1) ** 2) * sw * sk.p.depth;
      const vr = await pg.evaluate(fid => window.__wd.vols([fid]), sk.id), vs = vr.volumes[sk.id];
      const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return { walls: r.walls }; });
      console.log('§WD MAIN-RED sketch arc fid=' + sk.id + ' vol(' + vr.by + ')=' + vs + ' pie=' + pie + ' band(t=0.2)=' + band + ' exportedWalls=' + ex.walls + ' (the arc profile is skipped: 0 products for it)');
    }
    await pg.keyboard.press('Escape');
  } else {
    await wallOn(); await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
    await pg.evaluate(() => window.__wd.plan(4, 3, 16));
    // ── W1 line ──
    await wallMode('line');
    const g1 = await gesture([[1, 1], [7, 1]]);
    const r1 = g1.rows.filter(r => r.op_type === 'GEOM_WALL');
    if (r1.length !== 1) t.assert('W1 LINE one GEOM_WALL row', false, 'rows=' + JSON.stringify(g1.rows.map(r => r.op_type)) + ' line=' + g1.line);
    else {
      const P = r1[0].p, f = fp(P), bb = WG.bbox(f), L = Math.hypot(P.axis.line[1][0] - P.axis.line[0][0], P.axis.line[1][1] - P.axis.line[0][1]);
      const want = [bb[0], bb[1], P.base.z, bb[2], bb[3], P.base.z + P.height], box = await pg.evaluate(f => window.__wd.box(f), r1[0].id);
      const dmax = box ? Math.max(...box.map((v, i) => Math.abs(v - want[i]))) : Infinity;
      const v = await pg.evaluate(f => window.__wd.vols([f]), r1[0].id), vol = v.volumes[r1[0].id], vw = L * P.thickness * P.height;
      console.log('§WD W1 row=' + JSON.stringify(P) + ' aabb=' + JSON.stringify(box) + ' want=' + JSON.stringify(want) + ' dmax=' + dmax.toExponential(2) + ' vol(' + v.by + ')=' + vol + ' L·t·h=' + vw);
      t.assert('W1 LINE 1 row; mesh AABB = footprint ⊕ height (≤1e-6 m); volume = L·t·h (≤1e-6 rel)', g1.rows.length === 1 && dmax <= T6 && rel(vol, vw) <= VREL && v.by === 'brep',
        'rows=' + g1.rows.length + ' dmax=' + dmax.toExponential(2) + ' vol=' + vol + ' want=' + vw + ' rel=' + rel(vol, vw).toExponential(2));
      W.lineFid = r1[0].id; W.expect[r1[0].id] = vw;
    }
    // W1-DIM: the shipped floating dimension shows the length the next click would make (hover after the first click), then Escape: nothing written
    {
      const n0 = await pg.evaluate(() => window.__wd.len());
      await click(1, -2); const q = await pg.evaluate(() => window.__wd.px(4.5, -2, 0)); await pg.mouse.move(q[0] - 3, q[1]); await pg.mouse.move(q[0], q[1]); await sleep(250);
      const dl = await pg.evaluate(() => window.__dimLabel ? window.__dimLabel.text : null);
      await pg.keyboard.press('Escape'); await sleep(200); const n1 = await pg.evaluate(() => window.__wd.len());
      console.log('§WD W1-DIM label="' + dl + '" (cursor 3.50 m from the first point) rows ' + n0 + '→' + n1);
      t.assert('W1-DIM the floating dimension reads the hovered length (3.50 m) and Escape writes nothing', dl === '3.50 m' && n1 === n0, 'label=' + dl + ' rows ' + n0 + '→' + n1);
      if (!(await pg.evaluate(() => window.DesignerWall.active))) await wallOn();
    }
    // ── W2 rectangle ──
    await wallMode('rect');
    const g2 = await gesture([[1, 3], [6, 7]]);
    const r2 = g2.rows.filter(r => r.op_type === 'GEOM_WALL'), gids = new Set(r2.map(r => r.gid));
    if (r2.length !== 4) t.assert('W2 RECT 4 rows in one gid', false, 'rows=' + r2.length + ' line=' + g2.line);
    else {
      const P = r2[0].p, a = 5, b = 4, tt = P.thickness, h = P.height, band = 2 * tt * (a + b) * h;
      const v = await pg.evaluate(f => window.__wd.vols(f, true), r2.map(r => r.id)), sum = r2.reduce((s, r) => s + v.volumes[r.id], 0);
      console.log('§WD W2 ids=' + r2.map(r => r.id) + ' gids=' + [...gids] + ' vols=' + JSON.stringify(v.volumes) + ' Σ=' + sum + ' union=' + v.union + ' band 2t(a+b)h=' + band);
      t.assert('W2 RECT 4 rows in ONE gesture gid; union volume = Σ volumes = band 2t(a+b)·h (≤1e-6 rel: mitred, no overlap, no gap)',
        gids.size === 1 && /^gesture-grp-/.test([...gids][0] || '') && rel(v.union, band) <= VREL && rel(sum, band) <= VREL, 'union=' + v.union + ' Σ=' + sum + ' band=' + band);
      const h0 = await pg.evaluate(ids => ids.map(f => window.__wd.hash(f)), r2.map(r => r.id));
      await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
      let m = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control');
      { const t0 = Date.now(); while (Date.now() - t0 < 20000 && await pg.evaluate(() => window.__wd.len()) !== g2.n0) await sleep(200); } await settle(m);
      const afterUndo = await pg.evaluate(ids => ({ len: window.__wd.len(), gone: ids.filter(f => !window.__wd.mesh(f)).length }), r2.map(r => r.id));
      m = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyY'); await pg.keyboard.up('Control');
      { const t0 = Date.now(); while (Date.now() - t0 < 20000 && await pg.evaluate(() => window.__wd.len()) !== g2.n0 + 4) await sleep(200); } await settle(m);
      const h1 = await pg.evaluate(ids => ids.map(f => window.__wd.hash(f)), r2.map(r => r.id));
      console.log('§WD W2 undo len=' + afterUndo.len + ' (before the gesture ' + g2.n0 + ') meshesGone=' + afterUndo.gone + '/4 redo hashes ' + JSON.stringify(h0) + ' -> ' + JSON.stringify(h1));
      t.assert('W2 UNDO/REDO one Ctrl+Z removes all 4 (len back, 4 meshes gone); Ctrl+Y restores them, per-fid hash identical', afterUndo.len === g2.n0 && afterUndo.gone === 4 && JSON.stringify(h0) === JSON.stringify(h1) && h0.every(x => x),
        'len=' + afterUndo.len + ' gone=' + afterUndo.gone + ' sameHash=' + (JSON.stringify(h0) === JSON.stringify(h1)));
      W.rectFids = r2.map(r => r.id); r2.forEach(r => { W.expect[r.id] = v.volumes[r.id]; });
    }
    // ── W3 arc + its RED control (the sketch arc at the same centre / radius) ──
    await wallMode('arc');
    const C = [10, 2], S = [12.5, 2], E = [10, 5];
    await pg.evaluate(() => window.__wd.plan(10, 3, 16));
    const g3 = await gesture([C, S, E]);
    const r3 = g3.rows.filter(r => r.op_type === 'GEOM_WALL');
    if (r3.length !== 1) t.assert('W3 ARC one row', false, 'rows=' + r3.length + ' line=' + g3.line);
    else {
      const P = r3[0].p, f = fp(P).frame, band = 0.5 * (f.ro * f.ro - f.ri * f.ri) * f.sweep * P.height;
      const v = await pg.evaluate(fid => window.__wd.vols([fid]), r3[0].id), vol = v.volumes[r3[0].id];
      console.log('§WD W3 arc=' + JSON.stringify(P.axis.arc) + ' ri=' + f.ri + ' ro=' + f.ro + ' Δa=' + f.sweep + ' vol=' + vol + ' band=' + band);
      t.assert('W3 ARC volume = ½(ro²−ri²)·Δa·h (≤1e-6 rel)', rel(vol, band) <= VREL, 'vol=' + vol + ' band=' + band + ' rel=' + rel(vol, band).toExponential(2));
      W.arcFid = r3[0].id; W.expect[r3[0].id] = vol; W.arcRow = { c: f.c, ri: f.ri, ro: f.ro, sweep: f.sweep, h: P.height };
      // RED control: today's sketch arc at the same centre and radius
      await wallOff();
      await t.clickSel('#b-sketch'); await sleep(300);
      for (let i = 0; i < 6 && await pg.evaluate(() => window.Bonsai.sketch.mode) !== 'arc'; i++) { await t.clickSel('#b-constrain'); await sleep(120); }
      await pg.evaluate(() => window.__wd.plan(10, 3, 16));
      for (const p of [C, S, E]) await click(p[0], p[1]);
      await typeIn('#dim-depth', String(P.height));
      const n0 = await pg.evaluate(() => window.__wd.len()), mk = t.slog.length; await t.clickSel('#b-extrude'); await waitLine(/§OPLOG commit rowId=/, mk, 30000); await settle(mk);
      const sk = (await pg.evaluate(n => window.__wd.rows(n), n0)).find(r => r.op_type === 'GEOM_EXTRUDE_POLY');
      if (!sk) inc(t, 'W3-RED', 'the sketch arc committed nothing');
      else {
        const a = sk.p.profile.arc, sw = WG.sweep(a.startAngle, a.endAngle), pie = 0.5 * a.r * a.r * sw * sk.p.depth;
        const vr = await pg.evaluate(fid => window.__wd.vols([fid]), sk.id), vs = vr.volumes[sk.id];
        console.log('§WD W3-RED sketch arc fid=' + sk.id + ' vol(' + vr.by + ')=' + vs + ' pie=' + pie + ' band formula=' + band + ' relToBand=' + rel(vs, band).toExponential(2));
        t.assert('W3-RED the sketch arc (same centre/radius) is the PIE (≈½r²Δa·h) and FAILS the band formula', rel(vs, pie) < 1e-3 && rel(vs, band) > 1e-2, 'vol=' + vs + ' pie=' + pie + ' band=' + band);
        W.sketchArc = sk.id;
      }
      await wallOn();
    }
    // ── W4 export → a FRESH page, real Open ▸ local file ──
    if (W.lineFid != null && W.rectFids.length === 4 && W.arcFid != null) {
      const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return { b64: btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')), walls: r.walls }; });
      const bytes = Buffer.from(ex.b64, 'base64'), f = path.join(OUT, 'W4_walls.ifc'); fs.writeFileSync(f, bytes);
      const txt = bytes.toString('latin1'), lines = new Map(); txt.split(/;\s*\n/).forEach(s => { const m = /^\s*#(\d+)\s*=\s*([A-Z0-9_]+)\s*\((.*)\)\s*$/s.exec(s); if (m) lines.set(+m[1], { t: m[2], a: m[3] }); });
      const refs = s => (s.match(/#\d+/g) || []).map(x => +x.slice(1));
      const walls = [...lines].filter(([, l]) => l.t === 'IFCWALL');
      const detail = walls.map(([id, l]) => { const pds = refs(l.a)[1] != null ? lines.get(refs(l.a).find(r => (lines.get(r) || {}).t === 'IFCPRODUCTDEFINITIONSHAPE')) : null;
        const reps = pds ? refs(pds.a).map(r => lines.get(r)).filter(x => x && x.t === 'IFCSHAPEREPRESENTATION') : [];
        const kinds = reps.map(r => (r.a.match(/'([^']*)'/g) || []).slice(0, 2).join('/'));
        let arcIdx = false; reps.forEach(r => refs(r.a).forEach(sid => { const s = lines.get(sid); if (s && s.t === 'IFCEXTRUDEDAREASOLID') { const pr = lines.get(refs(s.a)[0]); const cv = pr && lines.get(refs(pr.a)[0]); if (cv && cv.t === 'IFCINDEXEDPOLYCURVE' && /IFCARCINDEX\(\(\d+,\d+,\d+\)\)/.test(cv.a)) arcIdx = true; } }));
        return { id, kinds, arcIdx }; });
      let arcProfile = null;
      for (const [, l] of lines) if (l.t === 'IFCINDEXEDPOLYCURVE' && /IFCARCINDEX/.test(l.a)) { const pl = lines.get(refs(l.a)[0]); if (pl) arcProfile = (pl.a.match(/\(\s*-?[\d.E+-]+\s*,\s*-?[\d.E+-]+\s*\)/g) || []).map(x => x.replace(/[()]/g, '').split(',').map(Number)); }
      const axisBody = detail.filter(d => d.kinds.includes("'Axis'/'Curve2D'") && d.kinds.includes("'Body'/'SweptSolid'")).length, arcN = detail.filter(d => d.arcIdx).length;
      console.log('§WD W4 file=' + f + ' bytes=' + bytes.length + ' IfcWall=' + walls.length + ' axis+body=' + axisBody + ' arcIndexProfiles=' + arcN + ' ' + JSON.stringify(detail));
      // the fresh page: real Open ▸ local file
      const br = pg.browser(), p2 = await br.newPage(); await p2.setViewport({ width: 1280, height: 860 });
      const l2 = []; p2.on('console', m => { const x = m.text(); if (/^§/.test(x)) l2.push(x); }); const e2 = []; p2.on('pageerror', e => e2.push(String(e).slice(0, 200)));
      await p2.goto(pg.url().replace(/\?.*$/, ''), { waitUntil: 'load', timeout: 60000 });
      await p2.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 60000 }).catch(() => {});
      await p2.click('#b-open'); await p2.waitForSelector('#m-open-panel .mo-row[data-key="__local"]', { visible: true, timeout: 20000 });
      const [fc] = await Promise.all([p2.waitForFileChooser({ timeout: 20000 }), p2.click('#m-open-panel .mo-row[data-key="__local"]')]); await fc.accept([f]);
      await p2.waitForFunction('!!window.__dwBuf', { timeout: 180000, polling: 500 }).catch(() => {}); await sleep(3000);
      const dbb = await p2.evaluate(() => window.__dwBuf ? btoa(Array.from(new Uint8Array(window.__dwBuf), c => String.fromCharCode(c)).join('')) : null);
      await p2.close();
      if (!dbb) inc(t, 'W4 EXPORT', 'the fresh page did not open the file (no __dwBuf); errors=' + JSON.stringify(e2.slice(0, 2)));
      else {
        const SQL = await initSqlJs(), db = new SQL.Database(Buffer.from(dbb, 'base64'));
        const q = s => { const r = db.exec(s); return r.length ? r[0].values : []; };
        const cls = q("SELECT ifc_class, count(*) FROM elements_meta GROUP BY ifc_class");
        const vols = q("SELECT m.guid, m.element_name, c.vertices, c.faces FROM elements_meta m JOIN element_instances i ON i.guid=m.guid JOIN component_geometries c ON c.geometry_hash=i.geometry_hash WHERE m.ifc_class='IfcWall'").map(r => {
          const v = new Float32Array(new Uint8Array(r[2]).buffer), ix = new Int32Array(new Uint8Array(r[3]).buffer); let s = 0;
          for (let k = 0; k + 2 < ix.length; k += 3) { const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3; s += (v[a] * (v[b + 1] * v[c + 2] - v[b + 2] * v[c + 1]) - v[a + 1] * (v[b] * v[c + 2] - v[b + 2] * v[c]) + v[a + 2] * (v[b] * v[c + 1] - v[b + 1] * v[c])) / 6; }
          const pk = new Set(); for (let k = 0; k < v.length; k += 3) pk.add(Math.round(v[k] * 1e5) + ',' + Math.round(v[k + 1] * 1e5));
          return { name: r[1], vol: Math.abs(s), plan: pk.size }; });
        db.close();
        const byName = {}; vols.forEach(x => { byName[x.name] = x.vol; });
        const am = vols.find(x => x.name === 'Wall ' + W.arcFid), arcMesh = am ? { plan: am.plan, N: am.plan / 2 - 1 } : null;   // outer + inner arc: N+1 plan points each
        const cmp = Object.keys(W.expect).map(fid => { const got = byName['Wall ' + fid]; return { fid: +fid, want: W.expect[fid], got, rel: got != null ? rel(got, W.expect[fid]) : null, arc: +fid === W.arcFid }; });
        const nWall = (cls.find(c => c[0] === 'IfcWall') || [0, 0])[1];
        console.log('§WD W4 re-opened classes=' + JSON.stringify(cls) + ' volumes=' + JSON.stringify(cmp) + ' pageErrors=' + e2.length + ' openLines=' + l2.filter(x => /IFC-OPEN|EXTRACT/.test(x)).slice(-2).join(' | ').slice(0, 300));
        t.assert('W4 EXPORT 6 IfcWall written, each with Axis/Curve2D + Body/SweptSolid; the arc profile is an IfcIndexedPolyCurve with IfcArcIndex (file text)',
          walls.length === 6 && axisBody === 6 && arcN === 1, 'IfcWall=' + walls.length + ' axis+body=' + axisBody + ' arcIndex=' + arcN);
        t.assert('W4 RE-OPEN the fresh page re-extracts 6 IfcWall through the real Open ▸ local file', nWall === 6, 'IfcWall=' + nWall);
        const straight = cmp.filter(c => !c.arc), arc = cmp.find(c => c.arc);
        t.assert('W4 VOLUMES the straight walls re-extract at their B-rep volume (≤1e-4 rel)', straight.length === 5 && straight.every(c => c.rel != null && c.rel <= 1e-4), JSON.stringify(straight.map(c => [c.fid, c.rel && +c.rel.toExponential(2)])));
        // the arc: the FILE carries the exact band (its 6 profile points on ro / ri about the axis centre, ≤1e-9); what the extractor makes of it is its
        // own N-gon (web-ifc segments the arc): the re-extracted volume must equal the band of that N-gon, ½(ro²−ri²)·N·sin(Δa/N)·h, N read off its mesh
        const aw = W.arcRow, ap = arcProfile;
        let onArc = null; if (ap && aw) { const c = aw.c, d = (p, r) => Math.abs(Math.hypot(p[0] - c[0], p[1] - c[1]) - r); onArc = Math.max(d(ap[0], aw.ro), d(ap[1], aw.ro), d(ap[2], aw.ro), d(ap[3], aw.ri), d(ap[4], aw.ri), d(ap[5], aw.ri)); }
        const nGon = arcMesh ? arcMesh.N : null, vN = nGon && aw ? 0.5 * (aw.ro * aw.ro - aw.ri * aw.ri) * nGon * Math.sin(aw.sweep / nGon) * aw.h : null;
        console.log('§WD W4 arc file points on the band radii dmax=' + onArc + ' extractor N=' + nGon + ' (distinct plan points ' + (arcMesh && arcMesh.plan) + ') vol=' + (arc && arc.got) + ' N-gon band=' + vN + ' exact=' + (arc && arc.want) + ' tessellation term rel=' + (arc && arc.rel != null ? arc.rel.toExponential(2) : null));
        t.assert('W4 ARC the file holds the exact band (profile points on ro / ri ≤1e-9) and the re-extracted volume = the extractor\'s own N-gon band (≤1e-4 rel)',
          onArc != null && onArc <= 1e-9 && !!arc && vN != null && rel(arc.got, vN) <= 1e-4, 'onArc=' + onArc + ' N=' + nGon + ' got=' + (arc && arc.got) + ' N-gon=' + vN + ' rel=' + (vN && arc ? rel(arc.got, vN).toExponential(2) : null));
        const skN = W.sketchArc != null ? (byName['Wall ' + W.sketchArc] != null ? 1 : 0) : null;
        console.log('§WD W4-RED the sketch arc (fid ' + W.sketchArc + ') exported products=' + skN + ' (bonsai_ifc.js skips profile.arc)');
      }
    } else inc(t, 'W4 EXPORT', 'W1–W3 did not all commit');
    // ── W6 refusals (each from a real gesture, 0 rows) ──
    await pg.evaluate(() => window.__wd.plan(4, -6, 16));
    const refuse = async (name, setup, pts, endKey) => {
      if (setup) await setup();
      const n0 = await pg.evaluate(() => window.__wd.len()), mark = t.slog.length;
      for (const p of pts) await click(p[0], p[1]);
      if (endKey) await pg.keyboard.press(endKey);
      const l = await waitLine(new RegExp('^§WALL-REFUSE reason=' + name + ' |^§WALL commit '), mark, 15000); await sleep(300);
      const n1 = await pg.evaluate(() => window.__wd.len());
      t.assert('W6 REFUSE ' + name + ' (a real gesture, 0 rows written)', !!l && /§WALL-REFUSE/.test(l) && n1 === n0, (l || '(no line)').slice(0, 200) + ' rows ' + n0 + '→' + n1);
      await pg.keyboard.press('Escape'); await sleep(100); if (!(await pg.evaluate(() => window.DesignerWall.active))) await wallOn();
    };
    await wallMode('line');
    await refuse('zero-length', null, [[1, -6], [1.1, -6]]);
    await refuse('no-thickness', () => typeIn('#dim-wall-t', ''), [[1, -6]]);
    await typeIn('#dim-wall-t', '0.2');
    await refuse('no-height', () => typeIn('#dim-wall-h', ''), [[1, -6]]);
    await typeIn('#dim-wall-h', '3');
    await wallMode('arc');
    await refuse('arc-thickness-exceeds-radius', () => typeIn('#dim-wall-t', '1.2'), [[4, -6], [4.5, -6], [4, -5]]);
    await typeIn('#dim-wall-t', '0.2');
    await refuse('arc-sweep-full', null, [[4, -6], [6, -6], [7, -6]]);
    await wallMode('polyline');
    await refuse('self-overlap', null, [[0, -8], [4, -8], [4, -5], [2, -10]]);
    await wallMode('line');
  }

  // ═════ X0: a sketched rectangle, moved by the Move tool, exported (measure; RED expected on main) ═════
  await wallOff();
  { let m = t.slog.length; await t.clickSel('#b-clear'); await sleep(800); }
  await t.clickSel('#b-sketch'); await sleep(300);
  for (let i = 0; i < 6 && await pg.evaluate(() => window.Bonsai.sketch.mode) !== 'axis'; i++) { await t.clickSel('#b-constrain'); await sleep(120); }
  await pg.evaluate(() => window.__wd.plan(3, 2, 14));
  for (const p of [[1, 1], [5, 1], [5, 3], [1, 3]]) await click(p[0], p[1]);
  await typeIn('#dim-depth', '3');
  { const mk = t.slog.length; await t.clickSel('#b-extrude'); await waitLine(/§OPLOG commit rowId=/, mk, 30000); await settle(mk); }
  const sk = await pg.evaluate(() => { const o = window.Bonsai.oplog._geomOps().filter(x => x.op_type === 'GEOM_EXTRUDE_POLY').pop(); return o ? o.id : null; });
  if (sk == null) inc(t, 'X0', 'no sketch solid committed');
  else {
    // select it (a real click on its top), Move (M), → (one step of #dim-move = 1 m)
    await pg.evaluate(() => window.__wd.plan(3, 2, 14));
    const c = await pg.evaluate(f => { const b = window.__wd.box(f); return [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, b[5]]; }, sk);
    const pp = await pg.evaluate((x, y, z) => window.__wd.px(x, y, z), c[0], c[1], c[2]); await pg.mouse.click(pp[0], pp[1]); await sleep(500);
    if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    const sel = await pg.evaluate(() => window.Bonsai._selId);
    await pg.keyboard.press('m'); await sleep(300);
    const mk = t.slog.length; await pg.keyboard.press('ArrowRight'); await waitLine(/§MOVE commit /, mk, 20000); await settle(mk);
    const mv = await pg.evaluate(f => window.Bonsai.oplog._geomOps().filter(o => o.op_type === 'GEOM_MOVE' && o.parameters.parent === f).map(o => o.parameters), sk);
    await pg.keyboard.press('Escape'); await sleep(200);
    const screen = await pg.evaluate(f => window.__wd.box(f), sk);
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const bytes = Buffer.from(ex, 'base64'); fs.writeFileSync(path.join(OUT, 'X0_moved_sketch.ifc'), bytes);
    const api = new WebIFC.IfcAPI(); await api.Init(); const SQL = await initSqlJs();
    const o = await IOD.open({ WebIFC, ifcApi: api, SQL, Core, GridRead: GridRead || undefined, bytes: new Uint8Array(bytes), name: 'X0', log: () => {} });
    const db = o.db || o; let rows = [];
    try { const r = db.exec("SELECT b.minX,b.minY,b.minZ,b.maxX,b.maxY,b.maxZ FROM element_world_bbox b JOIN elements_meta m ON m.guid=b.guid WHERE m.ifc_class='IfcWall'"); rows = r.length ? r[0].values : []; } catch (e) { rows = []; }
    const fileBox = rows[0] || null, dmax = fileBox && screen ? Math.max(...fileBox.map((v, i) => Math.abs(v - screen[i]))) : null;
    console.log('§WD X0 georefOffset=' + JSON.stringify(o.georefOffset)); console.log('§WD X0 sketch fid=' + sk + ' selected=' + sel + ' moves=' + JSON.stringify(mv) + ' screen=' + JSON.stringify(screen) + ' file(re-extracted)=' + JSON.stringify(fileBox) + ' dmax=' + dmax);
    if (!mv.length || !fileBox) inc(t, 'X0', 'moves=' + mv.length + ' fileWalls=' + rows.length);
    else {
      console.log('§WALL-X0 result=' + (dmax <= T6 ? 'GREEN' : 'RED') + ' dmax=' + dmax.toExponential(3) + ' (the exported sketched solid ' + (dmax <= T6 ? 'stands where the screen shows it' : 'is NOT where the screen shows it') + ')');
      t.assert('X0 a moved sketch solid exports where the screen shows it (re-extracted world bbox = on-screen bbox ≤1e-6 m)', dmax <= T6, 'dmax=' + dmax.toExponential(3));
    }
  }

  // ═════ Duplex: W5 (door into a drawn wall), target-curved / off-wall, J0 ═════
  if (hasWall) {
    await t.open('Duplex');
    { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
    await t.foldSettled(0);
    // a clear 10 m square: 4 m beyond the building's plan bbox (+x side), read from the scene's own meshes
    const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 4), Math.floor(all.min.y)]; });
    const src = await pg.evaluate(() => {
      const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
      const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => { const fo = byId.get(o.parameters.slide.fillingFid); return fo && fo.parameters.ifc_class === 'IfcDoor' ? { fid: fo.id, cut: o.id } : null; }).filter(Boolean).sort((a, b) => a.fid - b.fid);
      return c[0] || null;
    });
    console.log('§WD W5 clear ground at ' + gx + ',' + gy + ' source door=' + JSON.stringify(src));
    await wallOn(); await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3'); await wallMode('line');
    await pg.evaluate((x, y) => window.__wd.plan(x + 4, y + 4, 18), gx, gy);
    const gL = await gesture([[gx + 1, gy + 2], [gx + 8, gy + 2]]);
    const wl = gL.rows.find(r => r.op_type === 'GEOM_WALL');
    await wallMode('arc');
    const gA = await gesture([[gx + 4, gy + 5], [gx + 7, gy + 5], [gx + 4, gy + 8]]);
    const wa = gA.rows.find(r => r.op_type === 'GEOM_WALL');
    await wallOff();
    if (!src || !wl) inc(t, 'W5 DOOR', 'source=' + JSON.stringify(src) + ' wall=' + (wl && wl.id));
    else {
      const P = wl.p, ax = P.axis.line, mid = [(ax[0][0] + ax[1][0]) / 2, (ax[0][1] + ax[1][1]) / 2, 1.0];
      // select the source door with a real click, arm Copy into wall, click the drawn wall at its middle (plan view: the wall's top face)
      await pg.evaluate(f => window.__e2e.framePickable(f), src.fid); await t.clickOn(src.fid); await sleep(400); await t.flySettle();
      const selOk = await pg.evaluate(f => window.Bonsai._selId === f, src.fid);
      await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
      const exportCounts = () => pg.evaluate(async () => { const r = await window.Bonsai.ifc.build(), api = await window.Bonsai.ifc._init(), T = window.WebIFC, id = api.OpenModel(r.bytes);
        const n = ty => { try { return api.GetLineIDsWithType(id, T[ty]).size(); } catch (e) { return -1; } }; const o = { opening: n('IFCOPENINGELEMENT'), voids: n('IFCRELVOIDSELEMENT'), fills: n('IFCRELFILLSELEMENT'), doors: n('IFCDOOR'), walls: n('IFCWALL') }; api.CloseModel(id); return o; });
      const probe = (fid, x, y, z) => pg.evaluate((f, x, y, z) => { const m = window.__wd.mesh(f); if (!m) return 'nomesh'; const b = new window.THREE.Box3().setFromObject(m), thinX = (b.max.x - b.min.x) < (b.max.y - b.min.y);
        const o = new window.THREE.Vector3(thinX ? b.min.x - 1 : x, thinX ? y : b.min.y - 1, z), d = new window.THREE.Vector3(thinX ? 1 : 0, thinX ? 0 : 1, 0); m.updateMatrixWorld(true);
        return new window.THREE.Raycaster(o, d, 0, (thinX ? b.max.x - b.min.x : b.max.y - b.min.y) + 2).intersectObject(m, false).length ? 'solid' : 'open'; }, fid, x, y, z);
      // the pick: a real click on the drawn wall's top face from above (re-verified: the pixel's first hit is that wall)
      await pg.evaluate((x, y) => window.__wd.plan(x, y, 12), mid[0], mid[1]);
      const ex0 = await exportCounts();
      const px = await pg.evaluate((x, y) => window.__wd.px(x, y, 3), mid[0], mid[1]);
      const first = await pg.evaluate((p) => { const cv = window.A.renderer.domElement.getBoundingClientRect(), rc = new window.THREE.Raycaster(); rc.setFromCamera(new window.THREE.Vector2((p[0] - cv.left) / cv.width * 2 - 1, -((p[1] - cv.top) / cv.height) * 2 + 1), window.A.camera); const h = rc.intersectObjects(window.Bonsai.group().children.filter(o => o.isMesh && o.visible && !o.userData.anchor), false)[0]; return h ? h.object.userData.featureId : null; }, px);
      const before = await pg.evaluate(() => window.__wd.len()), mark = t.slog.length;
      await pg.mouse.click(px[0], px[1]);
      const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, mark, 30000); if (il && /commit/.test(il)) await settle(mark);
      const added = await pg.evaluate(n => window.__wd.rows(n), before);
      const ins = added.find(o => o.op_type === 'GEOM_INSERT'), cut = added.find(o => o.op_type === 'GEOM_CUT'), lnk = added.find(o => o.op_type === 'GEOM_LINK');
      console.log('§WD W5 selected=' + selOk + ' firstHit=' + first + ' (want ' + wl.id + ') ' + (il || '(no §INSOPEN line)').slice(0, 300));
      t.assert('W5 DOOR one click on drawn wall #' + wl.id + ' → GEOM_INSERT + GEOM_CUT(parent = the wall, void.through=host) + GEOM_LINK in ONE gid',
        added.length === 3 && !!ins && !!cut && !!lnk && String(cut.p.parent) === String(wl.id) && cut.p.void.through === 'host' && ins.gid === cut.gid && cut.gid === lnk.gid, 'rows=' + JSON.stringify(added.map(o => [o.op_type, o.gid])) + ' line=' + (il || '').slice(0, 120));
      if (ins && cut) {
        const v = cut.p.void, cc = [(v.c1[0] + v.c2[0]) / 2, (v.c1[1] + v.c2[1]) / 2, (v.c1[2] + v.c2[2]) / 2];
        const holeNow = await probe(wl.id, ...cc), beside = await probe(wl.id, cc[0] + (Math.abs(ax[1][0] - ax[0][0]) > 0.5 ? 2.5 : 0), cc[1] + (Math.abs(ax[1][1] - ax[0][1]) > 0.5 ? 2.5 : 0), cc[2]);
        const ex1 = await exportCounts();
        console.log('§WD W5 hole at ' + JSON.stringify(cc.map(x => +x.toFixed(3))) + ' ray=' + holeNow + ' (beside it: ' + beside + ') export ' + JSON.stringify(ex0) + ' -> ' + JSON.stringify(ex1));
        t.assert('W5 HOLE a thickness ray through the opening centre passes the drawn wall (and is solid 2.5 m along it)', holeNow === 'open' && beside === 'solid', 'hole=' + holeNow + ' beside=' + beside);
        t.assert('W5 EXPORT +1 IfcOpeningElement, +1 IfcRelVoidsElement, +1 IfcRelFillsElement, +1 IfcDoor', ex1.opening === ex0.opening + 1 && ex1.voids === ex0.voids + 1 && ex1.fills === ex0.fills + 1 && ex1.doors === ex0.doors + 1, JSON.stringify({ ex0, ex1 }));
      }
      // W6 target-curved and off-wall (copy-into-wall onto the arc wall / at the very end of the line wall)
      const tryInto = async (name, target, at) => {
        await pg.evaluate(f => window.__e2e.framePickable(f), src.fid); await t.clickOn(src.fid); await sleep(400); await t.flySettle();
        await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
        await pg.evaluate((x, y) => window.__wd.plan(x, y, 12), at[0], at[1]);
        const p = await pg.evaluate((x, y, z) => window.__wd.px(x, y, z), at[0], at[1], 3);
        const hit = await pg.evaluate((q) => { const cv = window.A.renderer.domElement.getBoundingClientRect(), rc = new window.THREE.Raycaster(); rc.setFromCamera(new window.THREE.Vector2((q[0] - cv.left) / cv.width * 2 - 1, -((q[1] - cv.top) / cv.height) * 2 + 1), window.A.camera); const h = rc.intersectObjects(window.Bonsai.group().children.filter(o => o.isMesh && o.visible && !o.userData.anchor), false)[0]; const e = document.elementFromPoint(q[0], q[1]); return { fid: h ? h.object.userData.featureId : null, el: e === window.A.renderer.domElement ? 'canvas' : (e ? e.tagName + '#' + e.id : 'none'), sel: window.Bonsai._selId }; }, p);
        console.log('§WD ' + name + ' pick at ' + JSON.stringify(at) + ' firstHit=' + hit.fid + ' (want ' + target + ') pixelOn=' + hit.el + ' selected=' + hit.sel + ' armed=' + t.slog.slice(-40).some(l => /§INSOPEN armed source=/.test(l)));
        const n0 = await pg.evaluate(() => window.__wd.len()), mk = t.slog.length; await pg.mouse.click(p[0], p[1]);
        const l = await waitLine(/§INSOPEN REFUSED|§INSOPEN commit /, mk, 20000); await sleep(300); const n1 = await pg.evaluate(() => window.__wd.len());
        t.assert('W6 REFUSE ' + name + ' (copy-into-wall, a real click, 0 rows)', !!l && new RegExp('kind=' + name + ' ').test(l) && n1 === n0, (l || '(no line)').slice(0, 200) + ' rows ' + n0 + '→' + n1);
        await pg.keyboard.press('Escape'); await sleep(200);
      };
      if (wa) { const f = fp(wa.p).frame, am = (f.a0 + f.a1) / 2; await tryInto('target-curved', wa.id, [f.c[0] + f.r * Math.cos(am), f.c[1] + f.r * Math.sin(am)]); } else inc(t, 'W6 REFUSE target-curved', 'no arc wall in Duplex');
      const Lw = Math.hypot(ax[1][0] - ax[0][0], ax[1][1] - ax[0][1]), endAt = [ax[1][0] - 0.15 * (ax[1][0] - ax[0][0]) / Lw, ax[1][1] - 0.15 * (ax[1][1] - ax[0][1]) / Lw];   // 0.15 m in from the end, ON the axis
      await tryInto('off-wall', wl.id, endAt);
    }
    // ── J0: two walls of DIFFERENT gestures overlapping at a corner, then Save ──
    await wallOn(); await wallMode('line');
    await pg.evaluate((x, y) => window.__wd.plan(x + 4, y + 4, 18), gx, gy);
    await pg.evaluate((x, y) => window.__wd.plan(x + 4, y + 12, 18), gx, gy);
    const j1 = await gesture([[gx + 1, gy + 10], [gx + 5, gy + 10]]), j2 = await gesture([[gx + 5, gy + 10], [gx + 5, gy + 14]]);   // clear of W5's walls
    await wallOff();
    const jIds = j1.rows.concat(j2.rows).filter(r => r.op_type === 'GEOM_WALL').map(r => r.id);
    const mS = t.slog.length; await t.clickSel('#b-save');
    const gl = await waitLine(/§SAVE_GATE red=/, mS, 120000); await sleep(1500);
    const red = gl ? +(gl.match(/red=(\d+)/) || [])[1] : null, judged = t.slog.slice(mS).filter(l => /§SAVE|§SDG/.test(l)).slice(0, 6);
    const involves = gl && jIds.length ? jIds.some(id => new RegExp('\\b' + id + '\\b').test(t.slog.slice(mS).join(' '))) : false;
    const verdict = gl == null ? 'INCONCLUSIVE' : (red > 0 && involves ? 'RED' : (red === 0 ? 'GREEN' : 'INCONCLUSIVE'));
    console.log('§WALL-JOIN gate=' + verdict + ' walls=' + jIds.join(',') + ' line=' + (gl || '(no §SAVE_GATE line)') + ' namesTheWalls=' + involves + ' | ' + judged.join(' | ').slice(0, 400));
  }
  console.log('§WD-COST ' + costs.map(l => l.replace(/^§WALL commit /, '')).join(' || '));
  t.slog.filter(l => /^§WALL|^§INSOPEN|^§IFC §WALL|§WALL-XF|§WALL-ARC|§WALL-EXPORT/.test(l)).forEach(l => console.log('  app: ' + l.slice(0, 300)));
}, { protocolTimeout: 1800000 });
