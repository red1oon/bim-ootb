#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-LINK-ROWS (L4 copy-into-wall, L4p paste, L5 reload, L6 cycle): a relation the USER makes is a signed
 * GEOM_LINK row, so the copy rides its new wall now AND after a reload. Spec: prompts/SPEC_INCREMENTAL_FOLD.md §5.3 + §5.5 L4/L5/L6.
 * Read the log after every run.
 * ISSUES:
 *   L4  "a door copied into a wall does not ride that wall": Copy-into-wall (the real #b-insopen mode + its click hook) must write exactly
 *       ONE GEOM_LINK {child: copy, host: target, kind: fills-opening, via: the new cut}; a nudge of the target wall then carries the copy
 *       by the wall's own delta (≤1e-6 m) and the hole with it (a thickness ray through the moved opening centre passes the wall).
 *   L4u "a link once made cannot be ended": GEOM_UNLINK {child} → the next wall nudge leaves the copy where it is; undo of the unlink → rides again.
 *   L4p "a pasted wall drags its pasted door only while the page lives": paste of a hosted pair writes one GEOM_LINK per pasted pair.
 *   L5  "the relation is lost on reload": after a page reload and re-Open, the relation index still names the copy's wall and the pasted
 *       pair (data); and, when the reloaded scene draws, a nudge still carries them on screen (else that half prints INCONCLUSIVE).
 *       MEASURED on main first (RED): main writes no row for either relation (copy-into-wall: none at all; paste: page memory only).
 *   L6  "a link may close a loop": linking a host to its own filling is REFUSED (§LINK-REFUSE reason=cycle), nothing committed.
 * Run: node modeller/tests/witness_link_rows.js   (E2E_URL=… for a deployed page)
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const URL = process.env.E2E_URL || undefined;

runE2E('W-LINK-ROWS', async (t) => {
  const pg = t.pg;
  const settleOpen = async () => {
    let last = -1, stable = 0;
    for (let i = 0; i < 300 && stable < 4; i++) { const n = await pg.evaluate(() => (window.Bonsai && window.Bonsai.group && window.Bonsai.group()) ? window.Bonsai.group().children.filter(o => o.isMesh).length : -1); if (n > 0 && n === last) stable++; else stable = 0; last = n; await t.sleep(1000); }
    await pg.waitForFunction(() => !!(window.__arcFidByGuid && window.swXEdges && Array.isArray(window.swXEdges.fills) && window.SdgCascade), { timeout: 60000 }).catch(() => {});
    return last;
  };
  await t.open('Duplex');
  const n0 = await settleOpen();
  const build = await pg.evaluate(() => ({ link: !!(window.Bonsai.relations && window.Bonsai.relations.link), ops: window.Bonsai.oplog.length }));
  console.log('§W-LINK-ROWS build=' + (build.link ? 'links' : 'main') + ' meshes=' + n0 + ' ops=' + build.ops);
  const blur = () => pg.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  const key = async (k, ctrl) => { await blur(); if (ctrl) await pg.keyboard.down('Control'); await pg.keyboard.press(k); if (ctrl) await pg.keyboard.up('Control'); };
  const centre = (f) => t.centre(f);
  const D = (a, b) => (a && b) ? [b[0] - a[0], b[1] - a[1], b[2] - a[2]] : null;
  const rowsSince = (n) => pg.evaluate(n => window.Bonsai.oplog._geomOps().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.parameters })), n);
  const probe = (fid, c) => pg.evaluate((f, c) => {
    const m = window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f); if (!m) return 'nomesh';
    const b = new window.THREE.Box3().setFromObject(m), thinX = (b.max.x - b.min.x) < (b.max.y - b.min.y);
    const o = new window.THREE.Vector3(thinX ? b.min.x - 1 : c[0], thinX ? c[1] : b.min.y - 1, c[2]), d = new window.THREE.Vector3(thinX ? 1 : 0, thinX ? 0 : 1, 0);
    m.updateMatrixWorld(true); return new window.THREE.Raycaster(o, d, 0, (thinX ? b.max.x - b.min.x : b.max.y - b.min.y) + 2).intersectObject(m, false).length ? 'solid' : 'open';
  }, fid, c);
  let moving = false;
  // nudge `host` once (+X, the Move tool's arrow key = commitMove); return host and child deltas
  const nudge = async (host, child) => {
    await pg.evaluate(h => window.Bonsai.select(h), host); await t.sleep(200);
    if (!moving) { await pg.click('#b-move'); await t.sleep(500); moving = true; }
    const h0 = await centre(host), c0 = await centre(child), len0 = (await t.oplog()).len;
    await key('ArrowRight');
    { const t0 = Date.now(); let h1 = await centre(host); while (h0 && h1 && Date.now() - t0 < 30000 && Math.abs(h1[0] - h0[0]) < 1e-3) { await t.sleep(300); h1 = await centre(host); } }
    await t.sleep(600);
    const h1 = await centre(host), c1 = await centre(child), rows = await rowsSince(len0);
    const dh = D(h0, h1), dc = D(c0, c1), err = dh && dc ? Math.max(...dh.map((v, i) => Math.abs(v - dc[i]))) : Infinity;
    return { dh, dc, err, rides: !!dh && err <= 1e-6 && Math.abs(dh[0]) > 1e-3, rows: rows.map(r => r.op_type + '#' + r.id + (r.p.ride ? '(ride=' + r.p.ride + ')' : '') + (r.p.induced ? '(' + r.p.induced + ')' : '')) };
  };

  // ── L4: copy-into-wall ──
  const plan = await pg.evaluate(async () => {
    const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o])), g = window.Bonsai.group();
    const box = f => { const m = g.children.find(o => o.isMesh && o.userData.featureId === f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); return [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]; };
    const srcs = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => {
      const f = o.parameters.slide.fillingFid, fo = byId.get(f), hb = box(o.parameters.parent), v = o.parameters.void; if (!fo || !hb) return null;
      const k = (hb[1] - hb[0]) < (hb[3] - hb[2]) ? 0 : 1, a = 1 - k; return { fid: f, cls: fo.parameters.ifc_class, w: Math.abs(v.c2[a] - v.c1[a]) };
    }).filter(x => x && (x.cls === 'IfcWindow' || x.cls === 'IfcDoor')).sort((p, q) => (p.w - q.w) || (p.fid - q.fid));
    const db = await window.Bonsai.oplog._ensureDb(), nid = Number(db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops')[0].values[0][0]) + 1;
    for (const s of srcs) for (const o of ops) {
      if (o.op_type !== 'GEOM_INSERT' || !/^IfcWall/.test((o.parameters || {}).ifc_class || '')) continue;
      const b = box(o.id); if (!b) continue; const mid = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2];
      const p = window.Bonsai.itemdrag.planInsertWithOpeningAt(s.fid, o.id, mid, nid);
      if (p.ok) return { src: s.fid, target: o.id, pick: mid, centre: p.centre, void: p.void };
    }
    return null;
  });
  console.log('  §LINK-ROWS copy-into-wall plan ' + JSON.stringify(plan));
  if (!plan) { t.assert('L4 COPY-INTO-WALL (a source and a target exist)', false, 'INCONCLUSIVE — none'); return; }
  await pg.evaluate(f => window.Bonsai.select(f), plan.src); await t.sleep(300);
  await t.clickSel('#b-insopen'); await t.sleep(300);
  const lenA = (await t.oplog()).len;
  const ins = await pg.evaluate((tg, pk) => window.__insOpenAt(tg, pk).then(r => ({ ok: r.ok !== false, ids: r.ids || [] })), plan.target, plan.pick);
  await t.sleep(800);
  const rowsA = await rowsSince(lenA), copy = (rowsA.find(r => r.op_type === 'GEOM_INSERT') || {}).id, cutRow = rowsA.find(r => r.op_type === 'GEOM_CUT');
  const links = rowsA.filter(r => r.op_type === 'GEOM_LINK');
  console.log('  §LINK-ROWS copy-into-wall rows=' + JSON.stringify(rowsA.map(r => ({ id: r.id, t: r.op_type, p: r.op_type === 'GEOM_LINK' ? r.p : undefined }))));
  const lk = links[0] && links[0].p;
  t.assert('L4 ONE LINK (copy-into-wall writes exactly one GEOM_LINK {child: copy, host: target, kind: fills-opening, via: its cut})',
    links.length === 1 && lk.child === copy && lk.host === plan.target && lk.kind === 'fills-opening' && cutRow && lk.via === cutRow.id, 'links=' + links.length + ' rows=' + rowsA.length + (lk ? ' ' + JSON.stringify(lk) : ''));
  if (copy == null) return;
  const cv = cutRow.p.void, cc = [(cv.c1[0] + cv.c2[0]) / 2, (cv.c1[1] + cv.c2[1]) / 2, (cv.c1[2] + cv.c2[2]) / 2];
  const r4 = await nudge(plan.target, copy);
  const holeMoved = await probe(plan.target, [cc[0] + r4.dh[0], cc[1] + r4.dh[1], cc[2] + r4.dh[2]]);
  console.log('  §LINK-ROWS L4 nudge target=' + plan.target + ' copy=' + copy + ' dh=' + JSON.stringify(r4.dh) + ' dc=' + JSON.stringify(r4.dc) + ' err=' + r4.err + ' rows=' + JSON.stringify(r4.rows) + ' holeAtMovedCentre=' + holeMoved);
  t.assert('L4 RIDE (moving the target wall carries the copy by the wall\'s delta ≤1e-6 m, and the hole with it)', r4.rides && holeMoved === 'open', 'err=' + r4.err + ' hole=' + holeMoved);

  // ── L4u: unlink, then undo the unlink ──
  if (build.link) {
    const u = await pg.evaluate(c => window.Bonsai.relations.unlink(c).then(r => ({ ok: !!r.ok, why: r.why || null })), copy); await t.sleep(600);
    const r4u = await nudge(plan.target, copy);
    const lenU = (await t.oplog()).len;
    await key('KeyZ', true); await t.sleep(1200);    // undo the nudge
    await key('KeyZ', true); await t.sleep(1200);    // undo the unlink
    const r4r = await nudge(plan.target, copy);
    console.log('  §LINK-ROWS L4u unlink=' + JSON.stringify(u) + ' afterUnlink dc=' + JSON.stringify(r4u.dc) + ' rows=' + JSON.stringify(r4u.rows) + ' | after undo×2 len ' + lenU + '→' + (await t.oplog()).len + ' rides=' + r4r.rides + ' err=' + r4r.err);
    t.assert('L4u UNLINK (after GEOM_UNLINK the wall moves alone; undo of the unlink → the copy rides again)', u.ok && !r4u.rides && Math.abs(r4u.dc[0]) < 1e-9 && r4r.rides, 'unlinkedStays=' + (Math.abs(r4u.dc[0]) < 1e-9) + ' ridesAfterUndo=' + r4r.rides);
  } else console.log('  ⚠ L4u INCONCLUSIVE: this build has no Bonsai.relations.unlink');

  // ── L4p: paste a hosted pair ──
  const pair = await pg.evaluate(() => {
    const X = window.swXEdges, fbg = window.__arcFidByGuid, gbf = window.__arcGuidByFid;
    const hs = Array.from(new Set(X.fills.map(e => fbg[e.host_guid]).filter(h => h != null))).sort((a, b) => a - b);
    for (const h of hs) { const r = window.SdgCascade.ridersFor([h], gbf, fbg, X.fills, new Set([h])); if (r.length === 1) return { host: h, door: r[0] }; }
    return null;
  });
  let pasted = null;
  if (pair) {
    await pg.evaluate(h => window.Bonsai.select(h), pair.host); await t.sleep(200);
    const lenP = (await t.oplog()).len;
    const res = await pg.evaluate(async () => { window.Bonsai.clipboard.copy(); const r = await window.Bonsai.clipboard.paste([30, 0, 0]); return { ok: r.ok !== false, why: r.why || null, items: (r.items || []).map(i => ({ from: i.from, to: i.to })) }; });
    await t.sleep(800);
    const rowsP = await rowsSince(lenP), linksP = rowsP.filter(r => r.op_type === 'GEOM_LINK');
    const map = {}; (res.items || []).forEach(i => { map[i.from] = i.to; });
    pasted = { host: map[pair.host], door: map[pair.door] };
    console.log('  §LINK-ROWS paste pair=' + JSON.stringify(pair) + ' → ' + JSON.stringify(pasted) + ' res=' + JSON.stringify({ ok: res.ok, why: res.why }) + ' rows=' + JSON.stringify(rowsP.map(r => r.op_type + '#' + r.id)) + ' links=' + JSON.stringify(linksP.map(r => r.p)));
    t.assert('L4p PASTE LINK (a pasted hosted pair writes one GEOM_LINK {child: pasted door, host: pasted wall})', linksP.length === 1 && linksP[0].p.child === pasted.door && linksP[0].p.host === pasted.host, 'links=' + linksP.length);
    if (pasted.host != null && pasted.door != null) {
      const rp = await nudge(pasted.host, pasted.door);
      console.log('  §LINK-ROWS L4p nudge pasted wall rides=' + rp.rides + ' err=' + rp.err + ' rows=' + JSON.stringify(rp.rows));
      t.assert('L4p RIDE before reload (the pasted wall carries its pasted door)', rp.rides, 'err=' + rp.err);
    }
  } else console.log('  ⚠ L4p INCONCLUSIVE: no host with exactly one filling');

  // ── L6: cycle ──
  if (build.link && pair) {
    const lenC = (await t.oplog()).len, mark = t.slog.length;
    const r6 = await pg.evaluate(p => window.Bonsai.relations.link(p.host, p.door, 'fills-opening').then(r => ({ ok: !!r.ok, why: r.why || null })), pair);
    await t.sleep(400);
    const lenC2 = (await t.oplog()).len, refl = t.slog.slice(mark).find(l => /§LINK-REFUSE reason=cycle/.test(l));
    console.log('  §LINK-ROWS L6 link(host ' + pair.host + ' under its own door ' + pair.door + ') → ' + JSON.stringify(r6) + ' rows ' + lenC + '→' + lenC2 + ' ' + (refl || '(no refuse line)'));
    t.assert('L6 CYCLE refused (§LINK-REFUSE reason=cycle, nothing committed)', !r6.ok && lenC2 === lenC && !!refl, JSON.stringify(r6));
  } else console.log('  ⚠ L6 INCONCLUSIVE: this build has no Bonsai.relations.link');
  // ── L5: reload ──
  await t.sleep(3000);   // let the debounced save land
  const before = await pg.evaluate(() => ({ len: window.Bonsai.oplog.length, max: Math.max(...window.Bonsai.oplog._geomOps().map(o => o.id)) }));
  await pg.reload({ waitUntil: 'load' });
  await pg.waitForFunction(() => window.__sceneReady === true && !!window.SQL, { timeout: 60000 }).catch(() => {});
  moving = false;
  await t.open('Duplex');
  await settleOpen();
  const after = await pg.evaluate(() => ({ len: window.Bonsai.oplog.length, max: Math.max(...window.Bonsai.oplog._geomOps().map(o => o.id)) }));
  console.log('  §LINK-ROWS L5 reload oplog before=' + JSON.stringify(before) + ' after=' + JSON.stringify(after));
  const kept = after.max === before.max && after.len === before.len;
  t.assert('L5 LOG KEPT (the reload restores the same op log)', kept, JSON.stringify({ before, after }));
  // the relation, read from the page's own relation answer after the reload (data, not pixels): links build → Bonsai.relations.index();
  // main → SdgCascade.ridersFor over swXEdges + the §ARC-1 bridge (what main's commitMove asks)
  const rel = await pg.evaluate((c, tg, ph, pd) => {
    const R = window.Bonsai.relations, X = window.swXEdges, gbf = window.__arcGuidByFid || {}, fbg = window.__arcFidByGuid || {};
    const kidsOf = (h) => (R && R.childrenOf) ? R.childrenOf(h) : (window.SdgCascade && X ? window.SdgCascade.ridersFor([h], gbf, fbg, X.fills || [], new Set([h])) : []);
    const meshes = window.Bonsai.group().children.filter(o => o.isMesh).length;
    return { copyRides: kidsOf(tg).indexOf(c) >= 0, pastedRides: ph != null ? kidsOf(ph).indexOf(pd) >= 0 : null, meshes,
      linkRows: window.Bonsai.oplog._geomOps().filter(o => o.op_type === 'GEOM_LINK').length };
  }, copy, plan.target, pasted ? pasted.host : null, pasted ? pasted.door : null);
  const foldFail = t.slog.find(l => /not found/.test(l) && /GEOM_CUT|§TOAST/.test(l));
  console.log('  §LINK-ROWS L5 after reload relation: ' + JSON.stringify(rel) + (foldFail ? ' | fold: ' + foldFail.slice(0, 120) : ''));
  t.assert('L5 RELATION KEPT copy-into-wall (after reload the relation index still names the target wall as the copy\'s host)', kept && rel.copyRides, JSON.stringify(rel));
  if (pasted && pasted.host != null) t.assert('L5 RELATION KEPT paste (after reload the pasted wall still carries its pasted door in the index)', kept && rel.pastedRides === true, JSON.stringify(rel));
  if (rel.meshes > 0) {
    const r5 = await nudge(plan.target, copy);
    console.log('  §LINK-ROWS L5 copy-into-wall after reload rides=' + r5.rides + ' dh=' + JSON.stringify(r5.dh) + ' dc=' + JSON.stringify(r5.dc) + ' rows=' + JSON.stringify(r5.rows));
    t.assert('L5 RIDE copy-into-wall (after reload the target wall still carries its copy on screen)', kept && r5.rides, 'err=' + r5.err);
    if (pasted && pasted.host != null) {
      const r5p = await nudge(pasted.host, pasted.door);
      console.log('  §LINK-ROWS L5 paste after reload rides=' + r5p.rides + ' dc=' + JSON.stringify(r5p.dc) + ' rows=' + JSON.stringify(r5p.rows));
      t.assert('L5 RIDE paste (after reload the pasted wall still carries its pasted door on screen)', kept && r5p.rides, 'err=' + r5p.err);
    }
  } else console.log('  ⚠ L5 RIDE INCONCLUSIVE: the reloaded scene drew 0 meshes, nothing to move on screen (' + (foldFail ? foldFail.slice(0, 120) : 'no fold line') + ')');

  t.assert('no page errors', t.errs.length === 0, 'n=' + t.errs.length + (t.errs.length ? ' ' + t.errs[0] : ''));
}, { width: 1280, height: 860, dpr: 1, url: URL, protocolTimeout: 1800000 });
