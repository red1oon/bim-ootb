#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-RELOAD-FOLD: a reloaded (or imported) Duplex log draws the same scene it drew before.
 * Spec: prompts/SPEC_INCREMENTAL_FOLD.md §6 (§6.3). Read the log after every run.
 * ISSUE: "a reloaded Duplex log draws nothing" — after a page reload + re-Open, or a Native .db imported into a fresh page, the fold
 *   threw `GEOM_CUT parent 112 not found` and 0 meshes were drawn (§5.6 step 3 RESULT, probe_reload*.log).
 * METHOD: per-fid snapshot (vertex count + FNV-1a of the position bytes + visible — the witness_fold_incr_parity.js snapshot), taken after
 *   the scene MESH COUNT settles (stable 4 s), never by polling oplog.length.
 * CLAIMS:
 *   R1     reload + re-Open (no edit): same fid set, 0 fids differ, no page error.
 *   R2     a real copy-into-wall (#b-insopen + its click hook), then reload + re-Open: same fid set and hashes as before the reload.
 *   R2-L5  after that reload a Move-tool nudge of the target wall carries the copy by the wall's delta (≤1e-6 m) — W-LINK-ROWS L5 on screen.
 *   R3     Export ▸ Native .db of the R2 state → a FRESH page (new browser context: empty storage, no building open) → the real
 *          #b-open ▸ "Open local .db…" chooser → same fid set and hashes as the R2 state.
 *   R4     the same log WITHOUT the meshes it names (geom_assets dropped = a .db exported before §6) imported into a fresh page: no page
 *          error, a named §RELOAD-FOLD line lists the missing meshes, and no mesh is drawn for a fid whose real mesh is missing (never a box).
 *   Nothing judged (0 fids, no plan, no export) → INCONCLUSIVE, never PASS.
 * Run: [BLDG=Duplex|SampleCastle] node modeller/tests/witness_reload_fold.js   (default Duplex)
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const fs = require('fs'), path = require('path'), os = require('os');
const BLDG = process.env.BLDG || 'Duplex';

const SNAP = () => {
  const out = {};
  for (const m of window.Bonsai.group().children) {
    if (!m.isMesh || m.userData.featureId == null) continue;
    const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length);
    let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
    const k = String(m.userData.featureId), rec = [p.count, h, m.visible ? 1 : 0].join(',');
    out[k] = out[k] ? out[k] + '|' + rec : rec;
  }
  return out;
};
// diagnostic only (not compared): per fid vertex count + AABB (1e-6 m) + which path made the mesh
const SNAPX = () => {
  const out = {};
  for (const m of window.Bonsai.group().children) {
    if (!m.isMesh || m.userData.featureId == null) continue;
    m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, r = (v) => Math.round(v * 1e6);
    out[String(m.userData.featureId)] = [m.geometry.attributes.position.count, r(b.min.x), r(b.min.y), r(b.min.z), r(b.max.x), r(b.max.y), r(b.max.z), m.userData.foldMade || '-'].join(',');
  }
  return out;
};
const diff = (a, b) => {
  const ka = Object.keys(a), kb = Object.keys(b), onlyA = ka.filter(k => !(k in b)), onlyB = kb.filter(k => !(k in a));
  const differ = ka.filter(k => k in b && a[k] !== b[k]);
  return { nA: ka.length, nB: kb.length, onlyA, onlyB, differ, same: ka.length > 0 && !onlyA.length && !onlyB.length && !differ.length };
};
const dstr = (d) => 'fids ' + d.nA + '→' + d.nB + ' missing=' + d.onlyA.length + (d.onlyA.length ? '[' + d.onlyA.slice(0, 6) + ']' : '') +
  ' extra=' + d.onlyB.length + ' differ=' + d.differ.length + (d.differ.length ? '[' + d.differ.slice(0, 6) + ']' : '');

runE2E('W-RELOAD-FOLD', async (t) => {
  const pg = t.pg, LOGDIR = process.env.RELOAD_LOGDIR || os.tmpdir();
  // settle on the SCENE: the fid-carrying mesh count AND a digest of every mesh's position bytes stable for 4 samples (1 s apart) — the count
  // alone is not enough: an Open seeds the walls, then commits their opening cuts, and that second fold swaps 18 host meshes for worker meshes
  // at the same count (measured, fix1_R1_diag.log). 0 meshes for 90 s = nothing will come.
  const settle = async (page, label) => {
    await page.evaluate(() => (window.__arcSeedReady && window.__arcSeedReady.then) ? Promise.race([window.__arcSeedReady, new Promise(r => setTimeout(r, 120000))]) : null).catch(() => {});
    let last = -1, lastD = null, stable = 0, zeroSince = Date.now();
    for (let i = 0; i < 300 && stable < 4; i++) {
      const s = await page.evaluate(() => {
        if (!(window.Bonsai && window.Bonsai.group && window.Bonsai.group())) return { n: -1, d: 0 };
        let n = 0, d = 0;
        for (const m of window.Bonsai.group().children) {
          if (!m.isMesh || m.userData.featureId == null) continue; n++;
          const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length);
          let h = 0x811c9dc5 ^ m.userData.featureId; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
          d = (d + h) >>> 0;
        }
        return { n, d };
      }).catch(() => ({ n: -1, d: 0 }));
      if (s.n > 0 && s.n === last && s.d === lastD) stable++; else stable = 0;
      if (s.n > 0) zeroSince = Date.now(); else if (Date.now() - zeroSince > 90000) break;
      last = s.n; lastD = s.d; await t.sleep(1000);
    }
    console.log('  §RELOAD-W settle ' + label + ' meshes=' + last + ' stable=' + stable);
    return last;
  };
  const reopen = async () => {
    await t.sleep(3000);   // let the debounced autosave land
    await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => window.__sceneReady === true && !!window.SQL, { timeout: 60000 }).catch(() => {});
    await t.open(BLDG);
    return settle(pg, 'reopen');
  };
  const centre = (f) => t.centre(f);

  const openIn = async (page) => {
    await page.click('#b-open'); await t.sleep(250);
    await page.click('#m-open-panel .mo-row[data-key="' + BLDG + '"]');
    await page.waitForFunction(() => !!window.__dwBuf, { timeout: 30000 }).catch(() => {});
  };
  const newPage = async () => {
    const ctx = await pg.browser().createBrowserContext(), p = await ctx.newPage();
    await p.setViewport({ width: 1280, height: 860, deviceScaleFactor: 1 });
    const errs = [], lines = []; p.on('pageerror', e => errs.push(String(e).slice(0, 180))); p.on('console', m => { const s = m.text(); if (/^§/.test(s)) lines.push(s); });
    await p.goto(base, { waitUntil: 'load', timeout: 60000 });
    await p.waitForFunction('window.__sceneReady===true && !!window.SQL && !!window.Bonsai', { timeout: 60000 }).catch(() => {});
    await t.sleep(1500);
    return { ctx, p, errs, lines };
  };
  const base = pg.url().replace(/\?.*$/, '');

  // ── R1: reload, no edit (own browser context: its own empty storage) ──
  {
    const { ctx, p, errs, lines } = await newPage();
    await openIn(p);
    const n0 = await settle(p, 'R1-open');
    const S0 = await p.evaluate(SNAP), X0 = await p.evaluate(SNAPX);
    if (!(n0 > 0)) console.log('  ⚠ R1 INCONCLUSIVE: the open drew nothing');
    else {
      await t.sleep(10000);   // is the settled scene final? (a later fold that keeps the mesh count would change it unseen)
      const dLate = diff(S0, await p.evaluate(SNAP));
      console.log('  §RELOAD-W R1 open scene 10 s after settle: ' + dstr(dLate));
      await t.sleep(3000);   // let the debounced autosave land
      const mark = lines.length;
      await p.reload({ waitUntil: 'load' });
      await p.waitForFunction(() => window.__sceneReady === true && !!window.SQL, { timeout: 60000 }).catch(() => {});
      await t.sleep(1500);
      await openIn(p);
      await settle(p, 'R1-reopen');
      const S1 = await p.evaluate(SNAP), d1 = diff(S0, S1), X1 = await p.evaluate(SNAPX);
      d1.differ.slice(0, 4).forEach(f => console.log('  §RELOAD-W R1 differ fid=' + f + ' before=' + X0[f] + ' after=' + X1[f] + ' hash ' + S0[f] + ' → ' + S1[f]));
      const said = lines.slice(mark).filter(l => /not found|§RELOAD-FOLD|§TOAST kind=error|geometry-arrived/.test(l)).slice(0, 4);
      // the Open chain after the reload, in order: the instance load, the geometry fetch + seed, the seed's fold (what aborted shows as absent)
      const chain = ['model key → mo_', '§STRWALK-MO editable instance', '§FOLD-NO-BOX', '§ARC-SEED-WIRE', 'commitSeedGroup gid=arcseed-'].map(k => k.replace(/ .*/, '') + '=' + lines.slice(mark).filter(l => l.indexOf(k) >= 0).length);
      console.log('  §RELOAD-W R1 open chain after reload: ' + chain.join(' '));
      console.log('  §RELOAD-W R1 ' + dstr(d1) + ' errs=' + errs.length + (errs[0] ? ' ' + errs[0] : '') + (said.length ? ' | ' + said.join(' | ').slice(0, 260) : ''));
      t.assert('R1 RELOAD (reload + re-Open draws the same fid set, 0 fids differ, no page error)', d1.same && !errs.length, dstr(d1) + ' errs=' + errs.length);
    }
    await ctx.close();
  }

  if (process.env.R1_ONLY) { console.log('  §RELOAD-W R1_ONLY: R2–R4 not run'); return; }
  await t.open(BLDG);
  const nOpen = await settle(pg, 'open');
  const S1 = await pg.evaluate(SNAP);
  if (!(nOpen > 0)) { console.log('  ⚠ R2/R3/R4 INCONCLUSIVE: the open drew nothing'); return; }

  // ── R2: copy-into-wall, reload ──
  const plan = await pg.evaluate(async () => {
    const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o])), g = window.Bonsai.group();
    const box = f => { const m = g.children.find(o => o.isMesh && o.userData.featureId === f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); return [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]; };
    const srcs = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => {
      const f = o.parameters.slide.fillingFid, fo = byId.get(f), hb = box(o.parameters.parent), v = o.parameters.void; if (!fo || !hb) return null;
      const k = (hb[1] - hb[0]) < (hb[3] - hb[2]) ? 0 : 1, a = 1 - k; return { fid: f, cls: fo.parameters.ifc_class, w: Math.abs(v.c2[a] - v.c1[a]) };
    }).filter(x => x && (x.cls === 'IfcWindow' || x.cls === 'IfcDoor')).sort((p, q) => (p.w - q.w) || (p.fid - q.fid));
    const db = await window.Bonsai.oplog._ensureDb(), nid = Number(db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops')[0].values[0][0]) + 1;
    if (!(window.Bonsai.itemdrag && window.Bonsai.itemdrag.planInsertWithOpeningAt)) return null;
    for (const s of srcs) for (const o of ops) {
      if (o.op_type !== 'GEOM_INSERT' || !/^IfcWall/.test((o.parameters || {}).ifc_class || '')) continue;
      const b = box(o.id); if (!b) continue; const mid = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2];
      const p = window.Bonsai.itemdrag.planInsertWithOpeningAt(s.fid, o.id, mid, nid);
      if (p.ok) return { src: s.fid, target: o.id, pick: mid };
    }
    return null;
  });
  console.log('  §RELOAD-W R2 plan ' + JSON.stringify(plan));
  let S2 = null, copy = null;
  if (!plan) console.log('  ⚠ R2 INCONCLUSIVE: no copy-into-wall source/target in the reloaded scene');
  else {
    await pg.evaluate(f => window.Bonsai.select(f), plan.src); await t.sleep(300);
    await t.clickSel('#b-insopen'); await t.sleep(300);
    const lenA = (await t.oplog()).len;
    await pg.evaluate((tg, pk) => window.__insOpenAt(tg, pk), plan.target, plan.pick); await t.sleep(800);
    const rows = await pg.evaluate(n => window.Bonsai.oplog._geomOps().slice(n).map(o => ({ id: o.id, t: o.op_type })), lenA);
    copy = (rows.find(r => r.t === 'GEOM_INSERT') || {}).id;
    await pg.keyboard.press('Escape'); await t.sleep(300);
    await settle(pg, 'after-insopen');
    S2 = await pg.evaluate(SNAP);
    console.log('  §RELOAD-W R2 copy-into-wall rows=' + JSON.stringify(rows) + ' copy=' + copy + ' fids=' + Object.keys(S2).length + ' copyDrawn=' + (copy != null && String(copy) in S2));
    if (copy == null || !(String(copy) in S2)) { console.log('  ⚠ R2 INCONCLUSIVE: the copy-into-wall drew no copy'); S2 = null; }
    else {
      await reopen();
      const S2r = await pg.evaluate(SNAP), d2 = diff(S2, S2r);
      console.log('  §RELOAD-W R2 ' + dstr(d2));
      t.assert('R2 RELOAD AFTER COPY-INTO-WALL (same fid set and hashes as before the reload)', d2.same, dstr(d2));
      // R2-L5: the copy rides its wall on screen after the reload (W-LINK-ROWS L5, on-screen half)
      if (String(copy) in S2r && String(plan.target) in S2r) {
        await pg.evaluate(h => window.Bonsai.select(h), plan.target); await t.sleep(200);
        await pg.click('#b-move'); await t.sleep(500);
        const h0 = await centre(plan.target), c0 = await centre(copy);
        await pg.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
        await pg.keyboard.press('ArrowRight');
        { const t0 = Date.now(); let h1 = await centre(plan.target); while (h0 && h1 && Date.now() - t0 < 30000 && Math.abs(h1[0] - h0[0]) < 1e-3) { await t.sleep(300); h1 = await centre(plan.target); } }
        await t.sleep(600);
        const h1 = await centre(plan.target), c1 = await centre(copy);
        const dh = h0 && h1 ? h1.map((v, i) => v - h0[i]) : null, dc = c0 && c1 ? c1.map((v, i) => v - c0[i]) : null;
        const err = dh && dc ? Math.max(...dh.map((v, i) => Math.abs(v - dc[i]))) : Infinity;
        console.log('  §RELOAD-W R2-L5 nudge target=' + plan.target + ' copy=' + copy + ' dh=' + JSON.stringify(dh) + ' dc=' + JSON.stringify(dc) + ' err=' + err);
        t.assert('R2-L5 RIDE AFTER RELOAD (the target wall carries its copy by the wall\'s delta ≤1e-6 m)', !!dh && Math.abs(dh[0]) > 1e-3 && err <= 1e-6, 'err=' + err);
        await pg.keyboard.press('Escape'); await t.sleep(200);
        await pg.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
        await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control');   // back to the S2 state for R3
        await t.sleep(1500); await settle(pg, 'undo-nudge');
        const back = diff(S2, await pg.evaluate(SNAP));
        console.log('  §RELOAD-W R2-L5 undo of the nudge → ' + dstr(back));
      } else console.log('  ⚠ R2-L5 INCONCLUSIVE: the reloaded scene does not draw the copy (' + copy + ') or its wall (' + plan.target + ')');
    }
  }

  // ── R3 / R4: Native .db into a fresh page ──
  const SREF = S2 || S1;
  const ex = await pg.evaluate(async () => {
    const r = await window.Bonsai.exportDb({ download: false }); const u8 = r.bytes; let b64 = ''; const CH = 32766;
    for (let i = 0; i < u8.length; i += CH) b64 += btoa(String.fromCharCode.apply(null, u8.subarray(i, Math.min(i + CH, u8.length))));
    const db = new window.SQL.Database(u8); let assets = 0; try { assets = db.exec('SELECT COUNT(*) FROM geom_assets')[0].values[0][0]; } catch (e) { assets = 0; }
    // the R4 control: the same bytes with no geom_assets (what a .db exported before §6 carries)
    try { db.run('DROP TABLE IF EXISTS geom_assets'); } catch (e) { }
    const u2 = db.export(); db.close(); let b2 = ''; for (let i = 0; i < u2.length; i += CH) b2 += btoa(String.fromCharCode.apply(null, u2.subarray(i, Math.min(i + CH, u2.length))));
    return { b64, n: u8.length, assets, b2, len: window.Bonsai.oplog.length };
  }).catch(e => ({ err: String(e) }));
  if (!ex || !ex.b64) { console.log('  ⚠ R3/R4 INCONCLUSIVE: export failed ' + (ex && ex.err)); return; }
  const dir = fs.mkdtempSync(path.join(LOGDIR, 'wreload-')), withP = path.join(dir, BLDG + '_native.db'), bareP = path.join(dir, BLDG + '_native_noassets.db');
  fs.writeFileSync(withP, Buffer.from(ex.b64, 'base64')); fs.writeFileSync(bareP, Buffer.from(ex.b2, 'base64'));
  console.log('  §RELOAD-W export bytes=' + ex.n + ' geom_assets=' + ex.assets + ' ops=' + ex.len);
  const fresh = async (file, label) => {
    const { ctx, p: p2, errs, lines } = await newPage();
    await p2.click('#b-open'); await t.sleep(300);
    const [ch] = await Promise.all([p2.waitForFileChooser({ timeout: 10000 }), p2.click('#m-open-panel .mo-row[data-key="__local"]')]);
    await ch.accept([file]);
    await p2.waitForFunction(n => window.Bonsai.oplog.length === n, { timeout: 60000 }, ex.len).catch(() => {});
    const n = await settle(p2, label);
    const S = await p2.evaluate(SNAP), len = await p2.evaluate(() => window.Bonsai.oplog.length);
    const missing = await p2.evaluate(() => { const L = window.Bonsai.library, out = new Set(); for (const o of window.Bonsai.oplog._geomOps()) { const P = o.parameters || {}; if (o.op_type === 'GEOM_INSERT' && P.realGeomHash && !P.anchorOnly && !(L && L.hasRealGeometry && L.hasRealGeometry(P.realGeomHash))) out.add(o.id); } return Array.from(out); });
    await ctx.close();
    return { n, S, len, errs, lines, missing };
  };
  const r3 = await fresh(withP, 'import-fresh');
  const d3 = diff(SREF, r3.S);
  console.log('  §RELOAD-W R3 import ops=' + r3.len + '/' + ex.len + ' ' + dstr(d3) + ' errs=' + r3.errs.length + (r3.errs[0] ? ' ' + r3.errs[0] : '') +
    ' | ' + r3.lines.filter(l => /EXPORT-NATIVE imported|GEOM-ASSETS|§RELOAD-FOLD/.test(l)).slice(0, 4).join(' | ').slice(0, 300));
  t.assert('R3 IMPORT INTO A FRESH PAGE (same fid set and hashes as the exported state, no page error)', r3.len === ex.len && d3.same && !r3.errs.length, dstr(d3));

  const r4 = await fresh(bareP, 'import-noassets');
  const named = r4.lines.find(l => /§RELOAD-FOLD/.test(l) && /missing=[1-9]/.test(l)) || '';
  const boxed = r4.missing.filter(f => String(f) in r4.S);
  console.log('  §RELOAD-W R4 import(no geom_assets) ops=' + r4.len + ' meshes=' + Object.keys(r4.S).length + ' missingFids=' + r4.missing.length + ' drawnAnyway=' + boxed.length +
    ' errs=' + r4.errs.length + (r4.errs[0] ? ' ' + r4.errs[0] : '') + ' | ' + (named || '(no §RELOAD-FOLD line)').slice(0, 220));
  if (!r4.missing.length) console.log('  ⚠ R4 INCONCLUSIVE: the bare import was missing no mesh (nothing to wait for)');
  else t.assert('R4 HONEST WAIT (no page error, a named §RELOAD-FOLD line, nothing drawn in place of a missing real mesh)', !r4.errs.length && !!named && boxed.length === 0 && r4.len === ex.len,
    'errs=' + r4.errs.length + ' named=' + !!named + ' drawnAnyway=' + boxed.length);
}, { width: 1280, height: 860, dpr: 1, url: process.env.E2E_URL || undefined, protocolTimeout: 1800000 });
