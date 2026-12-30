#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-FOLD-INCR-PARITY + W-FOLD-INCR-COST: an edit re-derives only the features it touches, and the scene it leaves
 * is IDENTICAL to a full replay of the log. Spec: prompts/SPEC_INCREMENTAL_FOLD.md §3 (§3.6). Read the log after every run.
 * ISSUE: every edit replayed the whole log into a cleared scene (Terminal 2.4–4.1 s per edit, §AUTHOR-FEASIBILITY RESULT). A partial
 *   update is only worth having if it can never silently diverge from the replayed truth — this witness is that guarantee.
 * METHOD: after every step (real oplog paths: commit / commitGesture / undo / redo / scrubTo / deleteFeature), snapshot the scene per
 *   featureId — vertex count, FNV-1a hash of the position bytes, AABB (1e-6 m), visible, colour, anchor — then force a FULL replay of
 *   the same cursor (window.__foldFull) and snapshot again. Any per-fid difference = WRONG.
 * CLAIMS (per step i):
 *   P<i> PARITY   incremental scene == full replay (0 fids differ, same fid set)
 *   I<i> INCR     the step took the incremental path (§FOLD-INCR line). A step that fell back (§FOLD-INCR-FALLBACK) proves nothing about
 *                 the incremental path → INCONCLUSIVE, never PASS (its parity is then full-vs-full)
 *   C1  COST      (Terminal) one GEOM_MOVE commit: the §FOLD-INCR ms ≤ 100 (main: 2.4–4.1 s re-fold)
 * RED control: FOLD_INCR_RED=1 drops GEOM_ROTATE from the touch set (window.__foldIncrDrop) → P2 MUST fail; if it passes, the witness
 *   is blind and its greens mean nothing.
 * §3.7 step 4 (worker path, F0c-a seed cache, F0c-b per-feature cut-move key) — steps 11.. (Wn), after the host steps:
 *   W  cut a wall (first GEOM_CUT on an un-promoted cuttable insert: promotion flip), undo it (flip back), redo it, slide a door with its
 *      hole (GEOM_MOVE door + GEOM_CUT_MOVE its cut in ONE commitGesture — the rows bonsai_itemdrag resolveDrop writes), undo the slide,
 *      redo it, a leaf GEOM_EXTRUDE_POLY (optimistic append, no fold) + a GEOM_CUT on it in one step, undo that cut.
 *   ORACLE for cache-key bugs: before EVERY reference fold the worker cache is dropped (Bonsai.clearKernelCache) → the full replay is
 *   COLD, so a stale op_hash/seed/cut-move key cannot hide in both sides.
 *   K  (slide, Duplex/SampleCastle) the worker re-cut ONLY the slid host's cuts: regen rebuilt ≤ cuts on that host, seedBuilt = 0
 *      (main re-keyed every cut in the building: Duplex rebuilt=36 for one slide, 4.8 s).
 * RED control 2: CMKEY_RED=1 makes the worker ignore the slid host's cut-move key suffix (window.__cmKeyDrop) → the slide step's P MUST
 *   fail (stale hole served from cache); if it passes, the cold-cache oracle cannot see a wrong cache key.
 * §5.6 step 2 (links, kind 'l'): a ride:'derived' host move, its undo, its redo, and the old rider-row shape of the same move — each
 *   compared with the replay like every other step. §5.6 step 3: GEOM_LINK of a host-path pick under that host, a derived move of the host
 *   (the linked element rides), GEOM_UNLINK, and the unlink undone. RED control 3: LINK_TOUCH_RED=1 drops the riders from the derived row's touch set
 *   (window.__linkTouchDrop) → the derived step's P MUST fail (only judged when that step folds incrementally).
 * §7 DELETE-HOST (kind 'd'): delete that host (its fillings + holes + the linked pick go with it, one row set) and the undo of exactly
 *   those rows — each compared with the cold replay.
 * §WALL W7 (prompts/SPEC_DESIGNER_PARITY.md §1, kind 'wall'): draw a 3-wall chain (one GEOM_WALL gesture, mitred), undo it, redo it (id-targeted),
 *   a door copied into the first drawn wall (GEOM_INSERT + GEOM_CUT {through:'host'} + GEOM_LINK, the copy-into-wall planner's own rows), the drawn
 *   wall moved with its door (ride:'derived'), and that move undone — each compared with the cold replay. A wall step whose incremental fold says
 *   touched=0 is INCONCLUSIVE (it judged nothing), never PASS.
 * §SLAB/§ROOF C5 (prompts/SPEC_DESIGNER_PARITY.md §2, kind 'slab'): draw a floor (GEOM_SLAB), a hip roof (GEOM_ROOF), undo the roof, redo it (id-targeted),
 *   delete the floor (deleteFeature) and undo that delete — each compared with the cold replay; touched=0 is INCONCLUSIVE, never PASS.
 * §PARAM P6 (prompts/SPEC_DESIGNER_PARITY.md §3, kind 'param'): GEOM_PARAM height 3 → 3.2 on the drawn wall that holds the door, its undo, its redo,
 *   thickness 0.2 → 0.3 (the door's through-host hole follows the new faces), then delete-host of that edited wall and its undo — each compared with the
 *   cold replay. RED control 4: PARAM_KEY_RED=1 makes the worker ignore the ':p' key suffix (window.__paramKeyDrop) → the param steps' P MUST fail.
 * §PALETTE (SPEC_DESIGNER_PARITY.md §5b, kind 'palette'): a palette door type into a typed wall (TYPE + INSERT + CUT + LINK, one gesture), its undo / redo.
 * §TYPE T5 (prompts/SPEC_DESIGNER_PARITY.md §4, kind 'type'): 3 walls of a new layered type + a 2nd type in one gesture, an Edit type on a layer, its undo /
 *   redo, an Edit type on the default height, a retype of one wall and its undo — each compared with the cold replay. RED control 5: TYPE_KEY_RED=1 (the type's
 *   part left out of the worker key digest, window.__typeKeyDrop) → the type-edit steps' P MUST fail. RED control 6: TYPE_TOUCH_RED=first|all (the type edit's
 *   touch set keeps the first instance / none, window.__typeTouchDrop) — recorded: a drawn wall is a worker solid re-keyed by its digest on every worker fold.
 * Not covered (said, not hidden): GEOM_GRID_MOVE (its commands need a real grid gesture).
 * Run: BLDG=SampleCastle|Terminal|Duplex node modeller/tests/witness_fold_incr_parity.js
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const BLDG = process.env.BLDG || 'SampleCastle';
const RED = !!process.env.FOLD_INCR_RED;
const CMKEY_RED = !!process.env.CMKEY_RED;
const LINK_RED = !!process.env.LINK_TOUCH_RED;
const PARAM_RED = !!process.env.PARAM_KEY_RED;
const TYPE_KEY_RED = !!process.env.TYPE_KEY_RED, TYPE_TOUCH_RED = process.env.TYPE_TOUCH_RED ? (process.env.TYPE_TOUCH_RED === '1' ? 'first' : process.env.TYPE_TOUCH_RED) : '';

runE2E('W-FOLD-INCR-PARITY', async (t) => {
  const pg = t.pg;
  await t.open(BLDG);
  let last = -1, stable = 0;
  for (let i = 0; i < 300 && stable < 4; i++) { const n = await pg.evaluate(() => (window.Bonsai && window.Bonsai.oplog && window.Bonsai.oplog.db) ? window.Bonsai.oplog.length : -1); if (n > 0 && n === last) stable++; else stable = 0; last = n; await t.sleep(1000); }
  if (!(last > 0)) { console.log('§W-FOLD-INCR building=' + BLDG + ' INCONCLUSIVE: the open seeded no op-log'); return; }
  const pick = await pg.evaluate((red) => {
    window.__foldIncrDrop = red ? 'GEOM_ROTATE' : null;
    window.__fiLines = []; const o = console.log; console.log = function (...a) { const s = String(a[0]); if (/§FOLD-INCR/.test(s)) window.__fiLines.push(s); return o.apply(console, a); };
    const B = window.Bonsai, ops = B.oplog._geomOps(), prom = B._computeSeeds(ops).promoted;
    const ins = ops.filter(x => x.op_type === 'GEOM_INSERT' && !prom.has(x.id) && !x.parameters.anchorOnly && B.meshFor(x.id) &&
      !(x.parameters.placement && (x.parameters.placement.rotX || x.parameters.placement.rotY)));
    window.__snap = () => {
      const out = {};
      for (const m of B.group().children) {
        if (!m.isMesh || m.userData.featureId == null) continue;
        const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length);
        let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
        m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, r = (v) => Math.round(v * 1e6);
        const k = String(m.userData.featureId); const rec = [p.count, h, r(b.min.x), r(b.min.y), r(b.min.z), r(b.max.x), r(b.max.y), r(b.max.z), m.visible ? 1 : 0,
          m.material && m.material.color ? m.material.color.getHex() : -1, m.userData.anchor ? 1 : 0].join(',');
        out[k] = out[k] ? out[k] + '|' + rec : rec;
      }
      return out;
    };
    // worker-path targets: an un-promoted cuttable insert (not one of the 3 host picks), and a GEOM_CUT tied to a filling (the slide)
    const three = ins.slice(0, 3).map(x => x.id);
    const cutT = ins.find(x => three.indexOf(x.id) < 0 && B.canCut(x));
    let cutVoid = null;
    if (cutT) {
      const b = new window.THREE.Box3().setFromObject(B.meshFor(cutT.id)), lx = b.max.x - b.min.x, ly = b.max.y - b.min.y, h = b.max.z - b.min.z;
      const thinX = lx < ly, cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, hl = Math.min(0.3, 0.2 * (thinX ? ly : lx));
      cutVoid = { c1: [thinX ? b.min.x - 0.1 : cx - hl, thinX ? cy - hl : b.min.y - 0.1, b.min.z + 0.3 * h], c2: [thinX ? b.max.x + 0.1 : cx + hl, thinX ? cy + hl : b.max.y + 0.1, b.min.z + 0.6 * h] };
    }
    const sc = ops.find(o => o.op_type === 'GEOM_CUT' && o.parameters.slide && o.parameters.slide.fillingFid != null && B.meshFor(o.parameters.parent) && B.meshFor(o.parameters.slide.fillingFid));
    let slide = null;
    if (sc) {
      const b = new window.THREE.Box3().setFromObject(B.meshFor(sc.parameters.parent));
      slide = { cut: sc.id, host: sc.parameters.parent, door: sc.parameters.slide.fillingFid, axis: (b.max.x - b.min.x) >= (b.max.y - b.min.y) ? 'x' : 'y',
        hostCuts: ops.filter(o => o.op_type === 'GEOM_CUT' && String(o.parameters.parent) === String(sc.parameters.parent)).length };
    }
    // §LINK-RIDE (§5.4) target: a host whose riders are known to the relation index (Duplex: 18 such hosts), the one with the most riders
    let link = null;
    if (B.relations && B.relations.rideClosure && window.swXEdges && window.__arcFidByGuid) {
      const fbg = window.__arcFidByGuid, hs = Array.from(new Set((window.swXEdges.fills || []).map(e => fbg[e.host_guid]).filter(h => h != null && B.meshFor(h))));
      for (const h of hs) { const k = B.relations.rideClosure(h); if (k.length && (!link || k.length > link.riders.length)) link = { host: h, riders: k }; }
    }
    return { n: ops.length, fids: three, pool: ins.length, cutT: cutT ? cutT.id : null, cutVoid, slide, cuts: ops.filter(o => o.op_type === 'GEOM_CUT').length, link };
  }, RED);
  console.log('§W-FOLD-INCR link-ride target=' + JSON.stringify(pick.link) + (LINK_RED ? ' RED-CONTROL-3(the riders dropped from the derived row\'s touch set)' : ''));
  console.log('§W-FOLD-INCR building=' + BLDG + ' ops=' + pick.n + ' hostInserts=' + pick.pool + ' picked=' + JSON.stringify(pick.fids) + (RED ? ' RED-CONTROL(drop GEOM_ROTATE)' : '') +
    ' | worker: cuts=' + pick.cuts + ' cutTarget=' + pick.cutT + ' slide=' + JSON.stringify(pick.slide) + (CMKEY_RED ? ' RED-CONTROL-2(cut-move key of host ' + (pick.slide && pick.slide.host) + ' ignored)' : ''));
  if (pick.fids.length < 3) { console.log('  ⚠ INCONCLUSIVE: fewer than 3 host-path inserts to edit'); return; }
  const [a, b, c] = pick.fids;
  const steps = [
    ['move a', `await O.commit({ op_type: 'GEOM_MOVE', parameters: { parent: ${a}, dx: 0.25, dy: 0, dz: 0 } }, {})`],
    ['rotate b', `await O.commit({ op_type: 'GEOM_ROTATE', parameters: { parent: ${b}, drot: 15 } }, {})`],
    ['scale c', `await O.commit({ op_type: 'GEOM_SCALE', parameters: { parent: ${c}, fx: 1.2, fy: 1, fz: 1 } }, {})`],
    ['gesture a+b', `await O.commitGesture([{ op_type: 'GEOM_MOVE', params: { parent: ${a}, dx: 0, dy: 0.3, dz: 0 } }, { op_type: 'GEOM_MOVE', params: { parent: ${b}, dx: 0, dy: 0.3, dz: 0 } }])`],
    ['room move a+c', `await O.commit({ op_type: 'GEOM_ROOM_MOVE', parameters: { members: [{ featureId: ${a} }, { featureId: ${c} }], dx: 0.1, dy: 0.1, dz: 0 } }, {})`],
    ['undo', `await O.undo()`],
    ['redo', `await O.redo()`],
    ['scrub back 3', `await O.scrubTo(O.cursor - 3)`],
    ['scrub forward', `await O.scrubTo(O.length)`],
    ['delete b', `await O.deleteFeature(${b})`],
  ];
  // §3.7 step 4 worker-path steps (kind 'w'); a step whose target the building lacks is skipped with INCONCLUSIVE, never PASS
  const W = [];
  if (pick.cutT != null) {
    W.push(['cut a wall (promotion flip)', `await O.commit({ op_type: 'GEOM_CUT', parameters: { parent: ${pick.cutT}, void: ${JSON.stringify(pick.cutVoid)} } }, {})`]);
    W.push(['undo the cut (flip back)', `await O.undo()`]);
    W.push(['redo the cut', `await O.redo()`]);
  } else console.log('  ⚠ INCONCLUSIVE cut-a-wall steps: no un-promoted cuttable insert on ' + BLDG);
  if (pick.slide) {
    const s = pick.slide, dx = s.axis === 'x' ? 0.05 : 0, dy = s.axis === 'y' ? 0.05 : 0;
    W.push(['slide door ' + s.door + ' + its hole #' + s.cut, `await O.commitGesture([{ op_type: 'GEOM_MOVE', params: { parent: ${s.door}, dx: ${dx}, dy: ${dy}, dz: 0, induced: 'fills-opening' } }, { op_type: 'GEOM_CUT_MOVE', params: { cutId: ${s.cut}, parent: ${s.host}, dx: ${dx}, dy: ${dy}, dz: 0, induced: 'fills-opening' } }])`, 'slide']);
    W.push(['undo the slide', `await O.undo()`]);
    W.push(['redo the slide', `await O.redo()`]);
  } else console.log('  ⚠ INCONCLUSIVE slide steps (and K): no GEOM_CUT tied to a filling on ' + BLDG);
  W.push(['leaf extrude + cut on it', `const r = await O.commit({ op_type: 'GEOM_EXTRUDE_POLY', parameters: { profile: { points: [[0, -60], [4, -60], [4, -59.8], [0, -59.8]] }, depth: 3 } }, {}); await O.commit({ op_type: 'GEOM_CUT', parameters: { parent: r.id != null ? r.id : O._geomOps().slice(-1)[0].id, void: { c1: [1, -61, 1], c2: [2, -58, 2] } } }, {})`]);
  W.push(['undo the leaf cut', `await O.undo()`]);
  W.forEach(w => steps.push([w[0], w[1], w[2] || 'w']));
  // §WALL W7 steps (kind 'wall'): far from the building (y = -70), so nothing else is touched; undo/redo id-targeted (setUndone)
  {
    const door = pick.slide ? pick.slide.door : null;
    steps.push(['draw a 3-wall chain', `const WG = await window.Bonsai.wallGeom(); const c = WG.chain([[0, -70], [6, -70], [6, -66], [2, -66]], { thickness: 0.2, height: 3 }); if (!c.ok) throw new Error('chain refused ' + c.reason); const r = await O.commitGesture(c.rows.map(P => ({ op_type: 'GEOM_WALL', params: P }))); window.__wallIds = r.ids`, 'wall']);
    steps.push(['undo the wall chain', `await O.setUndone(window.__wallIds, true)`, 'wall']);
    steps.push(['redo the wall chain', `await O.setUndone(window.__wallIds, false)`, 'wall']);
    if (door != null) {
      steps.push(['door ' + door + ' copied into the drawn wall', `const w = window.__wallIds[0], db = await O._ensureDb(), nid = Number(db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops')[0].values[0][0]) + 1;
        const p = window.Bonsai.itemdrag.planInsertWithOpeningAt(${door}, w, [3, -70, 1], nid); if (!p.ok) throw new Error('plan refused ' + p.refusal.kind + ' ' + p.refusal.why);
        const lk = window.Bonsai.relations.linkOp(nid, w, 'fills-opening', nid + 1, { childNew: true }); if (!lk.ok) throw new Error('link refused ' + lk.why);
        const r = await O.commitGesture(p.ops.concat([lk.op])); if (r.ids[0] !== nid) throw new Error('ids ' + r.ids + ' != ' + nid); window.__wallDoor = r.ids`, 'wall']);
      steps.push(['move the drawn wall with its door', `await O.commit({ op_type: 'GEOM_MOVE', parameters: { parent: window.__wallIds[0], dx: 0, dy: -0.5, dz: 0, ride: 'derived' } }, {}); window.__wallMv = O._geomOps().slice(-1)[0].id`, 'wall']);
      steps.push(['undo the wall move', `await O.setUndone([window.__wallMv], true)`, 'wall']);
      // §PARAM P6 (SPEC_DESIGNER_PARITY.md §3, kind 'param'): a dimension changed after placing on the drawn wall that holds the door — height, its undo /
      // redo, thickness (the door's through-host hole follows), then delete-host of the edited wall and its undo
      steps.push(['param height 3 → 3.2 on the drawn wall with its door', `await window.Bonsai.paramLib(); await O.commit({ op_type: 'GEOM_PARAM', parameters: { parent: window.__wallIds[0], path: 'height', value: 3.2 } }, {}); window.__pH = O._geomOps().slice(-1)[0].id`, 'param']);
      steps.push(['undo the height edit', `await O.setUndone([window.__pH], true)`, 'param']);
      steps.push(['redo the height edit', `await O.setUndone([window.__pH], false)`, 'param']);
      steps.push(['param thickness 0.2 → 0.3 (the through-host hole follows)', `await O.commit({ op_type: 'GEOM_PARAM', parameters: { parent: window.__wallIds[0], path: 'thickness', value: 0.3 } }, {})`, 'param']);
      steps.push(['delete-host the edited wall (its door, hole and GEOM_PARAM rows go too)', `const r = await O.deleteFeature(window.__wallIds[0]); window.__pDel = r.deleted; console.log('§FOLD-INCR-W delete-host rows=' + r.deleted.length + ' fillings=' + JSON.stringify(r.fillings) + ' holes=' + JSON.stringify(r.holes))`, 'd']);
      steps.push(['undo the edited-wall delete', `await O.setUndone(window.__pDel, false)`, 'd']);
    } else console.log('  ⚠ INCONCLUSIVE wall door steps: no door with a tied cut on ' + BLDG);
    // §TYPE T5 (prompts/SPEC_DESIGNER_PARITY.md §4, kind 'type'): 3 walls of a NEW layered type + a second type in ONE gesture (the Wall tool's rows:
    // wall_geom.js chain + typeRef, the type rows last, keys = their row ids), an Edit type on a layer (every instance re-derives), its undo / redo, an
    // Edit type on the default height, a retype of one wall to the second type and its undo — each compared with the cold replay.
    // RED controls 5/6: TYPE_KEY_RED=1 (the type's part left out of the worker key digest) and TYPE_TOUCH_RED=first|all (the type edit's touch set).
    steps.push(['draw 3 walls of a new layered type (+ a 2nd type), one gesture', `await window.Bonsai.paramLib(); const WG = await window.Bonsai.wallGeom(), db = await O._ensureDb(), nx = Number(db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops')[0].values[0][0]) + 1;
      const c = WG.chain([[0, -76], [6, -76], [6, -72], [2, -72]], { thickness: 0.25, height: 3 }); if (!c.ok) throw new Error('chain refused ' + c.reason);
      const k1 = nx + c.rows.length, k2 = k1 + 1, rows = c.rows.map(P => { const Q = Object.assign({}, P, { typeRef: k1 }); delete Q.thickness; delete Q.height; return { op_type: 'GEOM_WALL', params: Q }; });
      rows.push({ op_type: 'GEOM_TYPE', params: { key: k1, cls: 'IfcWallType', kind: 'drawn', name: 'Par Ext', params: { layers: [{ material: 'a', thickness: 0.1 }, { material: 'b', thickness: 0.05 }, { material: 'c', thickness: 0.1 }], height: 3 }, source: { typed: true } } });
      rows.push({ op_type: 'GEOM_TYPE', params: { key: k2, cls: 'IfcWallType', kind: 'drawn', name: 'Par Int', params: { thickness: 0.12, height: 2.8 }, source: { typed: true } } });
      const r = await O.commitGesture(rows); if (r.ids[c.rows.length] !== k1) throw new Error('type key ' + r.ids[c.rows.length] + ' != ' + k1); window.__tyW = r.ids.slice(0, c.rows.length); window.__tyK = [k1, k2]`, 'type']);
    steps.push(['type edit layer1 0.1 → 0.15 (every instance)', `const r = await O.commit({ op_type: 'GEOM_TYPE_OVERRIDE', parameters: { parent: window.__tyK[0], path: 'layers[0].thickness', value: 0.15 } }, {}); window.__tyO = r.id`, 'type']);
    steps.push(['undo the type edit', `await O.setUndone([window.__tyO], true)`, 'type']);
    steps.push(['redo the type edit', `await O.setUndone([window.__tyO], false)`, 'type']);
    steps.push(['type edit default height 3 → 3.4', `await O.commit({ op_type: 'GEOM_TYPE_OVERRIDE', parameters: { parent: window.__tyK[0], path: 'height', value: 3.4 } }, {})`, 'type']);
    steps.push(['retype one wall to the 2nd type', `const r = await O.commitGesture([{ op_type: 'GEOM_RETYPE', params: { parent: window.__tyW[1], typeRef: window.__tyK[1] } }]); window.__tyR = r.ids`, 'type']);
    steps.push(['undo the retype', `await O.setUndone(window.__tyR, true)`, 'type']);
    // §PALETTE (prompts/SPEC_DESIGNER_PARITY.md §5b, kind 'palette'): the rows a palette door writes (designer_palette.js placeAt): a door type kept as
    // the planner's SOURCE record, placed into the typed wall = GEOM_INSERT {typeRef} + GEOM_CUT + GEOM_LINK + GEOM_TYPE {kind:'component'} in ONE
    // gesture; its undo and redo — each compared with the cold replay
    if (door != null) {
      steps.push(['palette door type into the typed wall (INSERT + CUT + LINK + TYPE, one gesture)', `await window.Bonsai.paramLib(); const sr = window.Bonsai.itemdrag.sourceRecordAt(${door}); if (!sr.ok) throw new Error('source refused ' + sr.refusal.kind);
        const rec = JSON.parse(JSON.stringify(sr.record)); rec.from = { palette: 'parity' }; const w = window.__tyW[0], db = await O._ensureDb(), nid = Number(db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops')[0].values[0][0]) + 1;
        const p = window.Bonsai.itemdrag.planInsertWithOpeningFrom(rec, w, [3, -76, 1], nid); if (!p.ok) throw new Error('plan refused ' + p.refusal.kind + ' ' + p.refusal.why);
        const lk = window.Bonsai.relations.linkOp(nid, w, 'fills-opening', nid + 1, { childNew: true }); if (!lk.ok) throw new Error('link refused ' + lk.why);
        const k = nid + 3; p.ops[0].parameters.typeRef = k;
        const ops = p.ops.concat([lk.op, { op_type: 'GEOM_TYPE', params: { key: k, cls: 'IfcDoorType', kind: 'component', name: 'Par Door', params: { realGeomHash: rec.params.realGeomHash, ifc_class: 'IfcDoor' }, source: { model: 'parity', palette: 'parity' } } }]);
        const r = await O.commitGesture(ops); if (r.ids[0] !== nid || r.ids[3] !== k) throw new Error('ids ' + r.ids + ' != ' + nid + '..' + k); window.__palD = r.ids`, 'palette']);
      steps.push(['undo the palette door', `await O.setUndone(window.__palD, true)`, 'palette']);
      steps.push(['redo the palette door', `await O.setUndone(window.__palD, false)`, 'palette']);
    } else console.log('  ⚠ INCONCLUSIVE palette door steps: no door with a tied cut on ' + BLDG);
  }
  // §SLAB/§ROOF C5 steps (kind 'slab'): far from the building and from §TYPE T5's walls (y = -88…-84), the rows the Slab / Roof tools write (roof_geom.js checks them first)
  {
    const slab = { boundary: { points: [[0, -88], [6, -88], [6, -84], [0, -84]] }, thickness: 0.2, base: { z: 0 }, kind: 'floor', ifc_class: 'IfcSlab', predefined_type: 'FLOOR' };
    const roof = { footprint: { points: [[0, -88], [6, -88], [6, -84], [0, -84]] }, pitchDeg: 30, gable: [], overhang: 0.2, thickness: 0.2, base: { z: 3 }, ifc_class: 'IfcRoof', predefined_type: 'HIP_ROOF' };
    steps.push(['draw a floor slab', `await window.Bonsai.wallGeom(); const b = window.RoofGeom.checkSlab(${JSON.stringify(slab)}); if (b) throw new Error('slab refused ' + b.reason); const r = await O.commitGesture([{ op_type: 'GEOM_SLAB', params: ${JSON.stringify(slab)} }]); window.__slabId = r.ids[0]`, 'slab']);
    steps.push(['draw a hip roof', `const b = window.RoofGeom.checkRoof(${JSON.stringify(roof)}); if (b) throw new Error('roof refused ' + b.reason); const r = await O.commitGesture([{ op_type: 'GEOM_ROOF', params: ${JSON.stringify(roof)} }]); window.__roofId = r.ids[0]`, 'slab']);
    steps.push(['undo the roof', `await O.setUndone([window.__roofId], true)`, 'slab']);
    steps.push(['redo the roof', `await O.setUndone([window.__roofId], false)`, 'slab']);
    steps.push(['delete the floor slab', `const r = await O.deleteFeature(window.__slabId); window.__slabDel = r.deleted`, 'slab']);
    steps.push(['undo the slab delete', `await O.setUndone(window.__slabDel, false)`, 'slab']);
  }
  // §LINK-RIDE steps (kind 'l', SPEC_INCREMENTAL_FOLD.md §5.4/§5.6 step 2): a ride:'derived' host move (1 row, riders follow on screen), its
  // undo/redo, and the OLD shape of the same move (host row + one induced rider row per rider, what main writes) — both must equal the replay.
  if (pick.link) {
    const L = pick.link;
    // undo/redo id-TARGETED (setUndone): O.redo() re-applies the LOWEST-id undone row, which by now is an earlier step's (bonsai_oplog.js §MHIST-ROWS)
    steps.push(['derived host move ' + L.host + ' (' + L.riders.length + ' riders)', `await O.commit({ op_type: 'GEOM_MOVE', parameters: { parent: ${L.host}, dx: 0.2, dy: 0, dz: 0, ride: 'derived' } }, {}); window.__lnkId = O._geomOps().slice(-1)[0].id`, 'l']);
    steps.push(['undo the derived move', `await O.setUndone([window.__lnkId], true)`, 'l']);
    steps.push(['redo the derived move', `await O.setUndone([window.__lnkId], false)`, 'l']);
    steps.push(['old-shape host move (rider rows)', `await O.commitGesture([{ op_type: 'GEOM_MOVE', params: { parent: ${L.host}, dx: 0, dy: 0.15, dz: 0 } }].concat(${JSON.stringify(L.riders)}.map(r => ({ op_type: 'GEOM_MOVE', params: { parent: r, dx: 0, dy: 0.15, dz: 0, induced: 'hosted-by' } }))))`, 'l']);
    // §5.6 step 3: link rows — element c (one of the host-path picks) linked under the host, the host moved (c rides), c unlinked, the unlink undone
    steps.push(['link ' + c + ' under host ' + L.host, `const r = await window.Bonsai.relations.link(${c}, ${L.host}, 'fills-opening'); if (!r.ok) throw new Error('link refused ' + r.why)`, 'l']);
    steps.push(['derived host move with the linked element', `await O.commit({ op_type: 'GEOM_MOVE', parameters: { parent: ${L.host}, dx: 0, dy: -0.2, dz: 0, ride: 'derived' } }, {})`, 'l']);
    steps.push(['unlink ' + c, `const r = await window.Bonsai.relations.unlink(${c}); if (!r.ok) throw new Error('unlink refused ' + r.why); window.__unlId = O._geomOps().slice(-1)[0].id`, 'l']);
    steps.push(['undo the unlink', `await O.setUndone([window.__unlId], true)`, 'l']);
    // §7 DELETE-HOST: the host goes with every filling the index says rides it (extracted + the linked pick c) and their holes, as ONE set
    // of rows; its undo is the history node's own replay (setUndone of exactly those rows) — both compared with the cold replay
    steps.push(['delete host ' + L.host + ' with its fillings', `const r = await O.deleteFeature(${L.host}); window.__delRows = r.deleted; console.log('§FOLD-INCR-W delete-host rows=' + r.deleted.length + ' fillings=' + JSON.stringify(r.fillings) + ' holes=' + JSON.stringify(r.holes)); if (!r.fillings || !r.fillings.length) throw new Error('delete took no fillings')`, 'd']);
    steps.push(['undo the host delete', `await O.setUndone(window.__delRows, false)`, 'd']);
  } else console.log('  ⚠ INCONCLUSIVE link-ride steps: no host with riders in the relation index on ' + BLDG);
  if (LINK_RED) await pg.evaluate(() => { window.__linkTouchDrop = true; });
  if (TYPE_KEY_RED) { await pg.evaluate(() => { window.__typeKeyDrop = true; }); console.log('§W-FOLD-INCR RED-CONTROL-5(TYPE_KEY_RED: the type part left out of the worker key digest) — the type steps\' P MUST fail'); }
  if (TYPE_TOUCH_RED) { await pg.evaluate((m) => { window.__typeTouchDrop = m; }, TYPE_TOUCH_RED); console.log('§W-FOLD-INCR RED-CONTROL-6(TYPE_TOUCH_RED=' + TYPE_TOUCH_RED + ': the type edit\'s touch set ' + (TYPE_TOUCH_RED === 'all' ? 'empty' : 'keeps only the first instance') + ')'); }
  if (PARAM_RED) { await pg.evaluate(() => { window.__paramKeyDrop = true; }); console.log('§W-FOLD-INCR RED-CONTROL-4(PARAM_KEY_RED: the worker ignores the §PARAM :p key suffix) — the param steps\' P MUST fail'); }
  if (CMKEY_RED && pick.slide) await pg.evaluate((h) => { window.__cmKeyDrop = h; }, pick.slide.host);
  let i = 0;
  for (const [name, src, kind] of steps) {
    i++;
    const r = await pg.evaluate(async (src) => {
      const O = window.Bonsai.oplog; window.__fiLines = [];
      const t0 = performance.now();
      await (new Function('O', 'return (async () => { ' + src + '; })()'))(O);
      const wall = performance.now() - t0, lines = window.__fiLines.slice();
      const inc = window.__snap();
      await window.Bonsai.clearKernelCache();   // COLD oracle: a stale worker cache key cannot hide on both sides
      window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
      const full = window.__snap();
      const keys = new Set(Object.keys(inc).concat(Object.keys(full)));
      const diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k);
      return { wall, lines, fids: keys.size, diff: diff.slice(0, 5), ndiff: diff.length };
    }, src);
    const incLine = r.lines.find(l => /§FOLD-INCR changed=/.test(l)), fb = r.lines.find(l => /FALLBACK/.test(l));
    console.log('§W-FOLD-INCR step=' + i + ' "' + name + '" wallMs=' + Math.round(r.wall) + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' e.g. ' + JSON.stringify(r.diff) : '') + ' | ' + (incLine || fb || 'no §FOLD-INCR line'));
    { const dl = r.lines.find(l => /§FOLD-INCR-W delete-host/.test(l)); if (dl) console.log('  ' + dl); }
    t.assert('P' + i + ' PARITY ' + name, r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' fids differ from the full replay');
    if (incLine && (kind === 'wall' || kind === 'slab' || kind === 'type' || kind === 'palette') && / touched=0 /.test(incLine)) { console.log('  ⚠ I' + i + ' INCONCLUSIVE ' + name + ': the incremental fold touched nothing'); t.assert('I' + i + ' INCR ' + name + ' INCONCLUSIVE (touched=0)', false, incLine.replace(/^.*§FOLD-INCR /, '')); }
    else if (incLine) t.assert('I' + i + ' INCR ' + name, (kind && kind !== 'l' && kind !== 'd') ? / worker=1 /.test(incLine) : true, incLine.replace(/^.*§FOLD-INCR /, ''));
    else console.log('  ⚠ I' + i + ' INCONCLUSIVE ' + name + ': no incremental fold (' + (fb ? fb.replace(/^.*REASON=|^.*reason=/, 'reason=') : 'no line') + ') — P' + i + ' compared full vs full');
    if (kind === 'slide') {
      const rg = incLine && incLine.match(/regen\[rebuilt=(\d+) hits=(\d+) tess=(\d+) tessHits=(\d+) seedBuilt=(\d+) seedHits=(\d+)\]/);
      if (!rg) console.log('  ⚠ K INCONCLUSIVE: the slide took no incremental worker fold');
      else t.assert('K COST slide re-cuts only its host (rebuilt ≤ ' + pick.slide.hostCuts + ' cuts on host ' + pick.slide.host + ' of ' + pick.cuts + ' in the building; seedBuilt = 0)',
        +rg[1] <= pick.slide.hostCuts && +rg[5] === 0, 'rebuilt=' + rg[1] + ' hits=' + rg[2] + ' tess=' + rg[3] + ' seedBuilt=' + rg[5] + ' seedHits=' + rg[6] + ' fold ms=' + ((incLine.match(/ ms=(\d+)/) || [])[1]) + ' commit wall ' + Math.round(r.wall) + ' ms');
    }
    if (BLDG === 'Terminal' && i === 1 && incLine) { const ms = +((incLine.match(/ms=(\d+)/) || [])[1]); t.assert('C1 COST one move', ms <= 100, 'fold ' + ms + ' ms (main: 2.4–4.1 s); commit wall ' + Math.round(r.wall) + ' ms'); }
  }
  t.assert('no page errors', t.errs.length === 0, 'n=' + t.errs.length + (t.errs.length ? ' ' + t.errs[0] : ''));
}, { protocolTimeout: 1800000 });
