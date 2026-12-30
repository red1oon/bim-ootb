#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-E2E-INSERT-OPENING: §INSERT-WITH-OPENING (prompts/SPEC_DAGEVU_SLIDE.md §8) on the REAL Open path with REAL clicks:
 * select an authored Duplex window → Copy into wall → click a wall → a copy of that window stands in that wall with its own opening cut,
 * one undo removes both. Read the log after every run. Node twin: witness_insert_opening.js (W-INSERT-OPENING).
 * ISSUE: the Modeller had no way to put a real door/window into a wall WITH its opening (queue item d of §STRATEGY-ASSEMBLE-HANDOFF).
 * CLAIMS (numbers off app state + raycasts against the TARGET wall mesh only — never pixels):
 *   E1 ARM       a real click selects the source window; `#b-insopen` is enabled for it (and was disabled before the selection)
 *   E2 COMMIT    a real click on the target wall commits exactly 3 rows — GEOM_INSERT (copy-of:<src>) + GEOM_CUT (parent = target,
 *                slide.fillingFid = the copy's id) + GEOM_LINK (child = the copy, host = target, via = the cut; §5.3) — in ONE gesture gid
 *   E3 HOLE      after the fold, a thickness-axis ray through the new opening centre PASSES the target (it HIT before the click), and the
 *                copy is drawn with the source mesh's own triangle count
 *   E6 EXPORT    Bonsai.ifc.build() after the insert vs before it: IfcOpeningElement +1, IfcRelVoidsElement +1, IfcRelFillsElement +1, and one
 *                more product of the source's class
 *   E4 UNDO      ONE Ctrl+Z → op-log length back, the new-opening point is SOLID again, the copy's mesh is gone
 *   E5 REFUSE    red control: armed again, a real click on a SLAB commits 0 rows and logs `§INSOPEN REFUSED kind=target-not-wall`
 * E2E_URL=<live modeller.html> runs the same witness against the deployed page.
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const URL = process.env.E2E_URL || undefined;

runE2E('W-E2E-INSERT-OPENING', async (t) => {
  const pg = t.pg;
  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await t.sleep(300); }
  await t.foldSettled(0);
  const has = await pg.evaluate(() => !!(window.Bonsai.itemdrag && window.Bonsai.itemdrag.planInsertWithOpeningAt && document.getElementById('b-insopen')));
  if (!has) { console.log('W-E2E-INSERT-OPENING: INCONCLUSIVE — no #b-insopen / planner on this page (main before §8); nothing judged'); t.assert('E0 FEATURE PRESENT', false, 'missing'); return; }

  // the source: the door/window with the NARROWEST tied authored opening (the node twin's rule), read from the live op-log
  const src = await pg.evaluate(() => {
    const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o])), g = window.Bonsai.group();
    const box = f => { const m = g.children.find(o => o.isMesh && o.userData.featureId === f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); return [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]; };
    const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => {
      const f = o.parameters.slide.fillingFid, fo = byId.get(f), hb = box(o.parameters.parent), v = o.parameters.void; if (!fo || !hb) return null;
      const k = (hb[1] - hb[0]) < (hb[3] - hb[2]) ? 0 : 1, a = 1 - k; return { fid: f, cls: fo.parameters.ifc_class, w: Math.abs(v.c2[a] - v.c1[a]), cut: o.id, host: o.parameters.parent };
    }).filter(x => x && (x.cls === 'IfcWindow' || x.cls === 'IfcDoor')).sort((p, q) => (p.w - q.w) || (p.fid - q.fid));
    return c[0] || null;
  });
  console.log('  §INSOPEN-E2E source ' + JSON.stringify(src));
  if (!src) { t.assert('E1 ARM (a source door/window with a tied opening exists)', false, 'INCONCLUSIVE — none'); return; }

  // E1 — real selection of the source, button enabled only then
  const disBefore = await pg.evaluate(() => document.getElementById('b-insopen').disabled);
  await pg.evaluate(f => window.__e2e.framePickable(f), src.fid);
  await t.clickOn(src.fid); await t.sleep(400);
  await t.flySettle();   // a selection starts a §ZOOM-SEL camera fly — every pixel below is computed on a settled camera
  const sel = await pg.evaluate(() => ({ sel: window.Bonsai._selId, dis: document.getElementById('b-insopen').disabled }));
  t.assert('E1 ARM (real click selects the source window #' + src.fid + '; #b-insopen disabled before, enabled now)', disBefore === true && sel.sel === src.fid && sel.dis === false, JSON.stringify({ disBefore, sel }));
  if (sel.sel !== src.fid) return;

  // the target: a wall whose plan is ok at its middle, reachable by a real click at that point (camera face-on, raycast-verified)
  const nextId = await pg.evaluate(async () => { const db = await window.Bonsai.oplog._ensureDb(); return Number(db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops')[0].values[0][0]) + 1; });
  const cands = await pg.evaluate((sfid, nid) => {
    const ops = window.Bonsai.oplog._geomOps(), g = window.Bonsai.group(), out = [];
    for (const o of ops) {
      if (o.op_type !== 'GEOM_INSERT' || !o.parameters || !/^IfcWall/.test(o.parameters.ifc_class || '')) continue;
      const m = g.children.find(x => x.isMesh && x.userData.featureId === o.id); if (!m || !m.visible) continue;
      const b = new window.THREE.Box3().setFromObject(m), mid = [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2];
      const p = window.Bonsai.itemdrag.planInsertWithOpeningAt(sfid, o.id, mid, nid);
      if (p.ok) out.push({ fid: o.id, centre: p.centre, void: p.void, thinX: (b.max.x - b.min.x) < (b.max.y - b.min.y), box: [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z] });
    }
    return out;
  }, src.fid, nextId);
  console.log('  §INSOPEN-E2E candidate walls (plan ok at the middle) n=' + cands.length + ' fids=' + cands.map(c => c.fid).join(','));
  // thickness-axis probe against ONE mesh → 'solid' | 'open'
  const probe = (fid, x, y, z) => pg.evaluate((f, x, y, z) => {
    const m = window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f); if (!m) return 'nomesh';
    const b = new window.THREE.Box3().setFromObject(m), thinX = (b.max.x - b.min.x) < (b.max.y - b.min.y);
    const o = new window.THREE.Vector3(thinX ? b.min.x - 1 : x, thinX ? y : b.min.y - 1, z), d = new window.THREE.Vector3(thinX ? 1 : 0, thinX ? 0 : 1, 0);
    m.updateMatrixWorld(true); return new window.THREE.Raycaster(o, d, 0, (thinX ? b.max.x - b.min.x : b.max.y - b.min.y) + 2).intersectObject(m, false).length ? 'solid' : 'open';
  }, fid, x, y, z);
  let pick = null;
  for (const c of cands) {
    const v = c.void, vc = [(v.c1[0] + v.c2[0]) / 2, (v.c1[1] + v.c2[1]) / 2, (v.c1[2] + v.c2[2]) / 2];
    const r = await pg.evaluate((cand, vc) => {
      // stand face-on to the wall's thin side, level with the opening centre, and check the pixel's FIRST visible hit is this wall
      const cam = window.A.camera, ctl = window.A.controls, g = window.Bonsai.group(), list = g.children.filter(o => o.isMesh && o.visible && !o.userData.anchor);
      const tgt = new window.THREE.Vector3(vc[0], vc[1], vc[2]);
      for (const dist of [2.5, 4, 6]) for (const side of [1, -1]) {
        cam.position.set(vc[0] + (cand.thinX ? side * dist : 0), vc[1] + (cand.thinX ? 0 : side * dist), vc[2] + 0.3); ctl.target.copy(tgt); ctl.update(); cam.updateMatrixWorld(true);
        const ndc = tgt.clone().project(cam), rc = new window.THREE.Raycaster(); rc.setFromCamera(new window.THREE.Vector2(ndc.x, ndc.y), cam);
        const h = rc.intersectObjects(list, false)[0];
        if (h && h.object.userData.featureId === cand.fid) {
          const cv = window.A.renderer.domElement.getBoundingClientRect(); if (window.A.requestRender) window.A.requestRender();
          return { px: [cv.left + (ndc.x + 1) / 2 * cv.width, cv.top + (1 - ndc.y) / 2 * cv.height], hit: [h.point.x, h.point.y, h.point.z], side, dist };
        }
      }
      return null;
    }, c, vc);
    if (r) { pick = Object.assign({ target: c.fid, vc, cand: c }, r); break; }
  }
  console.log('  §INSOPEN-E2E pick ' + JSON.stringify(pick && { target: pick.target, px: pick.px.map(v => +v.toFixed(1)), hit: pick.hit.map(v => +v.toFixed(3)), vc: pick.vc.map(v => +v.toFixed(3)) }));
  if (!pick) { t.assert('E2 COMMIT (a target wall point is clickable)', false, 'INCONCLUSIVE — no candidate wall point reachable'); return; }

  // E6 baseline: the export BEFORE the insert
  const exportCounts = () => pg.evaluate(async (cls) => {
    const r = await window.Bonsai.ifc.build(), api = await window.Bonsai.ifc._init(), T = window.WebIFC, id = api.OpenModel(r.bytes);
    const n = ty => { try { return api.GetLineIDsWithType(id, T[ty]).size(); } catch (e) { return -1; } };
    const out = { opening: n('IFCOPENINGELEMENT'), voids: n('IFCRELVOIDSELEMENT'), fills: n('IFCRELFILLSELEMENT'), cls: n(cls) }; api.CloseModel(id); return out;
  }, src.cls === 'IfcDoor' ? 'IFCDOOR' : 'IFCWINDOW');
  const ex0 = await exportCounts();
  const preProbe = await probe(pick.target, ...pick.vc);

  // E2 — arm + the real click
  await t.clickSel('#b-insopen'); await t.sleep(300);
  if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  { // the camera must still be where the pick was verified: re-verify the pixel's first hit right before the click
    const still = await pg.evaluate((px, fid) => { const cv = window.A.renderer.domElement.getBoundingClientRect(), rc = new window.THREE.Raycaster();
      rc.setFromCamera(new window.THREE.Vector2((px[0] - cv.left) / cv.width * 2 - 1, -((px[1] - cv.top) / cv.height) * 2 + 1), window.A.camera);
      const h = rc.intersectObjects(window.Bonsai.group().children.filter(o => o.isMesh && o.visible && !o.userData.anchor), false)[0]; return h ? h.object.userData.featureId : null; }, pick.px, pick.target);
    console.log('  §INSOPEN-E2E pixel re-check first hit=' + still + ' (want ' + pick.target + ')'); }
  const armed = t.slog.some(l => l.indexOf('§INSOPEN armed source=' + src.fid) >= 0);
  const before = await t.oplog(), mark = t.slog.length;
  await pg.mouse.move(pick.px[0], pick.px[1]); await t.sleep(60); await pg.mouse.click(pick.px[0], pick.px[1]);
  { const t0 = Date.now(); while (Date.now() - t0 < 20000 && (await t.oplog()).len === before.len && !t.slog.slice(mark).some(l => /§INSOPEN REFUSED/.test(l))) await t.sleep(250); }
  const fs1 = (await t.oplog()).len !== before.len ? await t.foldSettled(mark) : { ok: false, waitedMs: 0, line: '(nothing committed)' }; console.log('  §INSOPEN-E2E fold-after-insert settled=' + fs1.ok + ' waitedMs=' + fs1.waitedMs + ' ' + (fs1.line || '').slice(0, 140));
  t.slog.slice(mark).filter(l => /§INSOPEN/.test(l)).forEach(l => console.log('    app: ' + l.slice(0, 260)));
  const after = await t.oplog();
  const added = await pg.evaluate(n => { const O = window.Bonsai.oplog, gidOf = new Map(O._allGeom().map(o => [o.id, o.gid])); return O._geomOps().slice(n).map(o => ({ id: o.id, op_type: o.op_type, gid: gidOf.get(o.id), p: o.parameters })); }, before.len);
  const ins = added.find(o => o.op_type === 'GEOM_INSERT'), cut = added.find(o => o.op_type === 'GEOM_CUT'), lnk = added.find(o => o.op_type === 'GEOM_LINK');
  // §LINK-ROWS (SPEC_INCREMENTAL_FOLD.md §5.3): the copy's relation to its wall is a third row of the same gesture, GEOM_LINK {child: copy, host: target, via: cut}
  const linkOk = !!lnk && lnk.p.child === (ins && ins.id) && String(lnk.p.host) === String(pick.target) && lnk.p.via === (cut && cut.id) && lnk.gid === (ins && ins.gid);
  t.assert('E2 COMMIT (armed=' + armed + '; one real click on wall #' + pick.target + ' → exactly GEOM_INSERT(copy-of:' + src.fid + ') + GEOM_CUT(parent=#' + pick.target + ', fillingFid=copy) + GEOM_LINK(copy→#' + pick.target + ') in ONE gesture gid)',
    armed && added.length === 3 && linkOk && !!ins && !!cut && ins.p.provenance === 'copy-of:' + src.fid && String(cut.p.parent) === String(pick.target) && cut.p.slide && cut.p.slide.fillingFid === ins.id && ins.gid === cut.gid && /^gesture-grp-/.test(ins.gid || ''),
    'rows=' + added.length + ' ' + JSON.stringify(added.map(o => ({ id: o.id, t: o.op_type, gid: o.gid }))));
  if (!ins || !cut) return;

  // E3 — the hole is there, the copy is drawn with the source's own mesh
  const cv = cut.p.void, cc = [(cv.c1[0] + cv.c2[0]) / 2, (cv.c1[1] + cv.c2[1]) / 2, (cv.c1[2] + cv.c2[2]) / 2];
  const postProbe = await probe(pick.target, ...cc);
  const tris = await pg.evaluate((a, b) => { const g = window.Bonsai.group(), m = f => g.children.find(o => o.isMesh && o.userData.featureId === f), n = x => x ? (x.geometry.index ? x.geometry.index.count : x.geometry.attributes.position.count) / 3 : null; return { copy: n(m(a)), source: n(m(b)) }; }, ins.id, src.fid);
  console.log('  §INSOPEN-E2E hole at ' + JSON.stringify(cc.map(v => +v.toFixed(3))) + ' before=' + preProbe + ' after=' + postProbe + ' tris=' + JSON.stringify(tris));
  t.assert('E3 HOLE (a thickness ray through the new opening centre HIT wall #' + pick.target + ' before and PASSES it now; the copy is drawn with the source mesh\'s triangle count)',
    preProbe === 'solid' && postProbe === 'open' && tris.copy != null && tris.copy === tris.source, 'before=' + preProbe + ' after=' + postProbe + ' tris=' + JSON.stringify(tris));

  // E6 — export after the insert
  const ex1 = await exportCounts();
  console.log('  §INSOPEN-E2E export before=' + JSON.stringify(ex0) + ' after=' + JSON.stringify(ex1));
  t.assert('E6 EXPORT (IfcOpeningElement +1, IfcRelVoidsElement +1, IfcRelFillsElement +1, ' + (src.cls === 'IfcDoor' ? 'IFCDOOR' : 'IFCWINDOW') + ' +1)',
    ex0.opening >= 0 && ex1.opening === ex0.opening + 1 && ex1.voids === ex0.voids + 1 && ex1.fills === ex0.fills + 1 && ex1.cls === ex0.cls + 1, JSON.stringify({ ex0, ex1 }));

  // E4 — ONE Ctrl+Z
  await pg.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  const markU = t.slog.length;
  await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control');
  { const t0 = Date.now(); while (Date.now() - t0 < 20000 && (await t.oplog()).len !== before.len) await t.sleep(250); }
  const fs2 = await t.foldSettled(markU); console.log('  §INSOPEN-E2E fold-after-undo settled=' + fs2.ok + ' waitedMs=' + fs2.waitedMs);
  const u = await t.oplog(), undoProbe = await probe(pick.target, ...cc), copyGone = await pg.evaluate(f => !window.Bonsai.group().children.some(o => o.isMesh && o.userData.featureId === f), ins.id);
  t.assert('E4 UNDO (ONE Ctrl+Z → length ' + after.len + '→' + before.len + ', the new-opening point is SOLID again, the copy is gone)', u.len === before.len && undoProbe === 'solid' && copyGone, 'len=' + u.len + ' probe=' + undoProbe + ' copyGone=' + copyGone);

  // E5 — red control: armed again, a click on a slab
  await pg.evaluate(f => window.__e2e.framePickable(f), src.fid); await t.clickOn(src.fid); await t.sleep(400); await t.flySettle();
  const slab = await pg.evaluate(() => { const o = window.Bonsai.oplog._geomOps().find(x => x.op_type === 'GEOM_INSERT' && x.parameters && x.parameters.ifc_class === 'IfcSlab'); return o ? o.id : null; });
  await t.clickSel('#b-insopen'); await t.sleep(300);
  if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  const fr5 = slab != null ? await pg.evaluate(f => window.__e2e.framePickable(f), slab) : null, sp = fr5 && fr5.pt ? fr5.pt : null;   // framePickable → {pt:[x,y]} | {unreachable}
  const b5 = await t.oplog(), mark5 = t.slog.length;
  if (sp) { await pg.mouse.click(sp[0], sp[1]); await t.sleep(1200); }
  const a5 = await t.oplog(), ref = t.slog.slice(mark5).find(l => /§INSOPEN REFUSED kind=target-not-wall/.test(l));
  console.log('  §INSOPEN-E2E red control slab=' + slab + ' px=' + JSON.stringify(sp) + ' ' + (ref || '(no refusal line)').slice(0, 200));
  t.assert('E5 REFUSE (red control: a real click on slab #' + slab + ' commits 0 rows and logs §INSOPEN REFUSED kind=target-not-wall)', !!sp && a5.len === b5.len && !!ref, 'len ' + b5.len + '→' + a5.len);
  await pg.keyboard.press('Escape');
}, { width: 1280, height: 860, dpr: 1, url: URL });
