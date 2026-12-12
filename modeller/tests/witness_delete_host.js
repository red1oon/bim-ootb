#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-DELETE-HOST: a deleted host takes its hosted doors / windows and their holes, as ONE undo step.
 * Spec: prompts/SPEC_INCREMENTAL_FOLD.md §7 (owner 2026-12-12: "Go with the crowd, easier on learning curve"). Read the log after every run.
 * ISSUE: "deleting a wall left its doors floating (main before #3948) / sprang them back to pre-move positions (after #3948)":
 *   deleteFeature undid the wall + its own rows only; its fillings stayed, and a moved wall's derived ride went with the wall.
 * METHOD (Duplex, real Open, settle on the SCENE — mesh count + a position digest stable 4 s, never by polling oplog.length):
 *   pick the wall with the most fillings in Bonsai.relations (≥ 2), nudge it once with the Move tool's arrow key (commitMove →
 *   ride:'derived'), Escape, select it, press the REAL Delete key (the modeller's keydown → deleteSelected).
 *   D1 the wall, every filling of rideClosure(wall) and their holes are gone: no mesh for those fids, the tied cuts + the wall's rows
 *      undone, no OTHER fid changed (per-fid vertex count + FNV-1a of the position bytes)
 *   D2 the toast names the counts by class: "Deleted wall + <n doors>, <n windows>" with an "Undo" button
 *   D3 ONE Ctrl+Z restores everything per fid (identical to the scene before the delete); ONE history node was pushed
 *   D4 delete ONE door of another host (Delete key): only that door goes and its tied cut is undone (the host's hole closes: the host
 *      fid stays, its hash may change); no other fid changes; the toast's own Undo button restores it per fid
 *   D5 a wall with no fillings and no cut on it: exactly its own rows undone, one fid gone. INCONCLUSIVE if the building has none.
 * A claim that judged nothing prints INCONCLUSIVE, never PASS.
 * Run: node modeller/tests/witness_delete_host.js   (BLDG=Duplex default)
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const BLDG = process.env.BLDG || 'Duplex';

const SNAP = () => {
  const out = {};
  for (const m of window.Bonsai.group().children) {
    if (!m.isMesh || m.userData.featureId == null || m.userData.anchor) continue;
    const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length);
    let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
    const k = String(m.userData.featureId), rec = [p.count, h, m.visible ? 1 : 0].join(',');
    out[k] = out[k] ? out[k] + '|' + rec : rec;
  }
  return out;
};
const diff = (a, b) => {
  const ka = Object.keys(a), kb = Object.keys(b);
  return { onlyA: ka.filter(k => !(k in b)), onlyB: kb.filter(k => !(k in a)), differ: ka.filter(k => k in b && a[k] !== b[k]) };
};
const dstr = (d) => 'gone=' + d.onlyA.length + (d.onlyA.length ? '[' + d.onlyA.slice(0, 12) + ']' : '') + ' new=' + d.onlyB.length +
  (d.onlyB.length ? '[' + d.onlyB.slice(0, 6) + ']' : '') + ' changed=' + d.differ.length + (d.differ.length ? '[' + d.differ.slice(0, 8) + ']' : '');
const sameSet = (a, b) => { const A = a.map(String).sort(), B = b.map(String).sort(); return A.length === B.length && A.every((x, i) => x === B[i]); };

runE2E('W-DELETE-HOST', async (t) => {
  const pg = t.pg;
  await t.open(BLDG);
  // settle on the scene (W-RELOAD-FOLD's rule): count AND digest stable for 4 samples, after the seed's promise
  const settle = async (label) => {
    await pg.evaluate(() => (window.__arcSeedReady && window.__arcSeedReady.then) ? Promise.race([window.__arcSeedReady, new Promise(r => setTimeout(r, 120000))]) : null).catch(() => {});
    let last = -1, lastD = null, stable = 0;
    for (let i = 0; i < 300 && stable < 4; i++) {
      const s = await pg.evaluate(() => {
        if (!(window.Bonsai && window.Bonsai.group && window.Bonsai.group())) return { n: -1, d: 0 };
        let n = 0, d = 0;
        for (const m of window.Bonsai.group().children) {
          if (!m.isMesh || m.userData.featureId == null) continue; n++;
          const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length);
          let h = 0x811c9dc5 ^ (+m.userData.featureId || 0); for (let i = 0; i < u.length; i += 7) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
          d = (d + h) >>> 0;
        }
        return { n, d };
      }).catch(() => ({ n: -1, d: 0 }));
      if (s.n > 0 && s.n === last && s.d === lastD) stable++; else stable = 0;
      last = s.n; lastD = s.d; await t.sleep(1000);
    }
    console.log('  §DELHOST-W settle ' + label + ' meshes=' + last + ' stable=' + stable);
    return last;
  };
  const n0 = await settle('open');
  await pg.waitForFunction(() => !!(window.__arcFidByGuid && window.swXEdges && Array.isArray(window.swXEdges.fills) && window.Bonsai.relations), { timeout: 60000 }).catch(() => {});
  if (!(n0 > 0)) { t.assert('D0 VOLUME', false, 'INCONCLUSIVE: the open drew nothing'); return; }

  // the plan oracle: hosts and fillings from the relation index, classes from the library component of each insert, tied cuts from the log
  await pg.evaluate(() => {
    const B = window.Bonsai, O = B.oplog;
    window.__dh = {
      cls(fid) { const op = O._geomOps().find(o => o.id === fid); if (!op) return null; const c = op.op_type === 'GEOM_INSERT' && B.library && B.library.get(op.parameters.hash); return (c && c.ifc_class) || op.parameters.ifc_class || null; },
      tiedCuts(fid) { return O._geomOps().filter(o => o.op_type === 'GEOM_CUT' && o.parameters.slide && String(o.parameters.slide.fillingFid) === String(fid)).map(o => o.id); },
      ownRows(fid) { return O._geomOps().filter(o => o.id === fid || o.parameters.parent === fid).map(o => o.id); },
      active(ids) { const s = new Set(O._geomOps().map(o => o.id)); return ids.filter(i => s.has(i)); },
      delNodes() { const MH = window.ModellerHistory; return MH && MH.list ? MH.list().filter(e => /^Delete #/.test(e.label || '')).length : -1; },
      toasts() { return Array.from(document.querySelectorAll('#toast-stack .toast')).map(el => ({ text: el.textContent, btn: (el.querySelector('.toast-act') || {}).textContent || null })); },
    };
  });
  const plan = await pg.evaluate(() => {
    const B = window.Bonsai, R = B.relations, D = window.__dh, ops = B.oplog._geomOps();
    const ins = ops.filter(o => o.op_type === 'GEOM_INSERT' && !o.parameters.anchorOnly && B.meshFor(o.id));
    const walls = ins.filter(o => /^IfcWall/.test(D.cls(o.id) || ''));
    const hosts = walls.map(o => ({ h: o.id, kids: R.rideClosure(o.id).filter(k => B.meshFor(k)) })).filter(x => x.kids.length >= 2)
      .sort((a, b) => (b.kids.length - a.kids.length) || (a.h - b.h));
    const host = hosts[0] || null;
    // D4: a door (or window) of ANOTHER host, with exactly one tied cut
    let door = null;
    for (const x of walls.map(o => ({ h: o.id, kids: R.rideClosure(o.id) })).filter(x => x.kids.length && (!host || x.h !== host.h))) {
      const k = x.kids.find(k => B.meshFor(k) && D.tiedCuts(k).length === 1 && /^Ifc(Door|Window)/.test(D.cls(k) || ''));
      if (k != null) { door = { fid: k, host: x.h, cls: D.cls(k), cuts: D.tiedCuts(k) }; break; }
    }
    // D5: a wall with no fillings and no cut on it
    const bare = walls.find(o => (!host || o.id !== host.h) && (!door || o.id !== door.host) && R.rideClosure(o.id).length === 0 &&
      !ops.some(c => c.op_type === 'GEOM_CUT' && c.parameters.parent === o.id));
    return {
      walls: walls.length, hostsWith2: hosts.length,
      host: host ? { h: host.h, cls: D.cls(host.h), kids: host.kids, kidCls: host.kids.map(k => D.cls(k)), cuts: host.kids.map(k => D.tiedCuts(k)).flat(),
        hostCuts: ops.filter(c => c.op_type === 'GEOM_CUT' && c.parameters.parent === host.h).map(c => c.id) } : null,
      door, bare: bare ? { fid: bare.id, rows: D.ownRows(bare.id) } : null,
    };
  });
  console.log('§DELHOST-W building=' + BLDG + ' walls=' + plan.walls + ' hostsWith≥2fillings=' + plan.hostsWith2 + ' host=' + JSON.stringify(plan.host) + ' door=' + JSON.stringify(plan.door) + ' bare=' + JSON.stringify(plan.bare));
  if (!plan.host) { t.assert('D1 VOLUME', false, 'INCONCLUSIVE: no wall hosts ≥ 2 fillings in Bonsai.relations'); return; }
  const H = plan.host;

  const blur = () => pg.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  const key = async (k, ctrl) => { await blur(); if (ctrl) await pg.keyboard.down('Control'); await pg.keyboard.press(k); if (ctrl) await pg.keyboard.up('Control'); };
  const snap = () => pg.evaluate(SNAP);
  const waitFor = async (pred, ms) => { const t0 = Date.now(); let s = await snap(); while (Date.now() - t0 < (ms || 30000) && !pred(s)) { await t.sleep(300); s = await snap(); } await t.sleep(400); return settle('step'); };
  const toastLines = (mark) => t.slog.slice(mark).filter(l => /^§TOAST /.test(l));

  // move the host once by the Move tool's arrow nudge (commitMove: a ride:'derived' row)
  await pg.evaluate(h => window.Bonsai.select(h), H.h);
  await pg.click('#b-move'); await t.sleep(600);
  const preMove = await snap(), len0 = (await t.oplog()).len;
  await key('ArrowRight');
  await waitFor(s => s[H.h] !== preMove[H.h]);
  await key('Escape'); await t.sleep(300);
  const moveRows = await pg.evaluate(n => window.Bonsai.oplog._geomOps().slice(n).map(o => o.op_type + '#' + o.id + '(p' + o.parameters.parent + (o.parameters.ride ? ' ride=' + o.parameters.ride : '') + (o.parameters.induced ? ' ' + o.parameters.induced : '') + ')'), len0);
  const S0 = await snap();
  const movedKids = H.kids.filter(k => S0[k] !== preMove[k]);
  console.log('§DELHOST-W move host=' + H.h + ' rows=' + JSON.stringify(moveRows) + ' kids moved=' + movedKids.length + '/' + H.kids.length);

  // D1/D2: select the wall, press the real Delete key
  const nodes0 = await pg.evaluate(() => window.__dh.delNodes());
  const hostRows = await pg.evaluate(h => window.__dh.ownRows(h), H.h);
  await pg.evaluate(h => window.Bonsai.select(h), H.h); await t.sleep(200);
  const mark = t.slog.length;
  await key('Delete');
  const gone = [H.h].concat(H.kids);
  await waitFor(s => gone.every(f => !(String(f) in s)), 20000);
  const S1 = await snap(), d1 = diff(S0, S1);
  const leftRows = await pg.evaluate(ids => window.__dh.active(ids), hostRows.concat(H.cuts));
  const others = d1.differ.concat(d1.onlyA.filter(f => gone.map(String).indexOf(f) < 0));
  const delLine = t.slog.slice(mark).find(l => /§DELETE-HOST /.test(l)) || t.slog.slice(mark).find(l => /§OPLOG delete /.test(l)) || '(no delete line)';
  console.log('§DELHOST-W D1 ' + dstr(d1) + ' want gone=' + JSON.stringify(gone) + ' rowsStillActive=' + JSON.stringify(leftRows) + ' | ' + delLine);
  t.assert('D1 DELETE-HOST (wall ' + H.h + ' + ' + H.kids.length + ' fillings gone, their ' + H.cuts.length + ' holes + the wall\'s ' + hostRows.length + ' rows undone, nothing else changed)',
    sameSet(d1.onlyA, gone) && d1.onlyB.length === 0 && others.length === 0 && leftRows.length === 0,
    dstr(d1) + ' stillActive=' + JSON.stringify(leftRows));

  // D2: the toast names the counts by class
  const nd = H.kidCls.filter(c => /^IfcDoor/.test(c || '')).length, nw = H.kidCls.filter(c => /^IfcWindow/.test(c || '')).length, no = H.kids.length - nd - nw;
  const word = (c) => c ? c.replace(/^Ifc/, '').replace(/StandardCase$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase() : 'element';
  const parts = []; if (nd) parts.push(nd + ' door' + (nd > 1 ? 's' : '')); if (nw) parts.push(nw + ' window' + (nw > 1 ? 's' : '')); if (no) parts.push(no + ' other');
  const want = 'Deleted ' + word(H.cls) + ' + ' + parts.join(', ');
  const tl = toastLines(mark), dom = await pg.evaluate(() => window.__dh.toasts());
  const hit = tl.find(l => l.indexOf(want) >= 0), btn = dom.find(x => x.text.indexOf(want) >= 0);
  console.log('§DELHOST-W D2 want="' + want + '" toastLines=' + JSON.stringify(tl) + ' dom=' + JSON.stringify(dom));
  t.assert('D2 TOAST ("' + want + '" + an Undo button)', !!hit && !!btn && btn.btn === 'Undo', hit ? hit + ' btn=' + (btn && btn.btn) : 'no matching toast');

  // D3: ONE Ctrl+Z restores everything, one history node
  const nodes1 = await pg.evaluate(() => window.__dh.delNodes());
  await key('KeyZ', true);
  await waitFor(s => gone.every(f => String(f) in s), 30000);
  const S2 = await snap(), d3 = diff(S0, S2);
  console.log('§DELHOST-W D3 undo vs before-delete: ' + dstr(d3) + ' historyDeleteNodes ' + nodes0 + '→' + nodes1);
  t.assert('D3 ONE UNDO (one Ctrl+Z: every fid identical to before the delete; one history node)', d3.onlyA.length === 0 && d3.onlyB.length === 0 && d3.differ.length === 0 && nodes1 === nodes0 + 1,
    dstr(d3) + ' nodes ' + nodes0 + '→' + nodes1);

  // D4: delete ONE door of another host — only it + its hole; the toast's Undo button restores it
  if (!plan.door) console.log('  ⚠ D4 INCONCLUSIVE: no door/window with exactly one tied cut on another host');
  else {
    const Dd = plan.door, T0 = await snap();
    await pg.evaluate(f => window.Bonsai.select(f), Dd.fid); await t.sleep(200);
    const m4 = t.slog.length;
    await key('Delete');
    await waitFor(s => !(String(Dd.fid) in s), 20000);
    const T1 = await snap(), d4 = diff(T0, T1), cutLeft = await pg.evaluate(ids => window.__dh.active(ids), Dd.cuts);
    const oth4 = d4.differ.filter(f => f !== String(Dd.fid) && f !== String(Dd.host));
    console.log('§DELHOST-W D4 door=' + Dd.fid + ' (' + Dd.cls + ') host=' + Dd.host + ' cuts=' + JSON.stringify(Dd.cuts) + ' ' + dstr(d4) + ' cutStillActive=' + JSON.stringify(cutLeft) +
      ' hostChanged=' + (d4.differ.indexOf(String(Dd.host)) >= 0) + ' toasts=' + JSON.stringify(toastLines(m4)));
    t.assert('D4 DOOR ALONE (door ' + Dd.fid + ' gone + its hole undone; host ' + Dd.host + ' stays; nothing else changed)',
      sameSet(d4.onlyA, [Dd.fid]) && d4.onlyB.length === 0 && (String(Dd.host) in T1) && cutLeft.length === 0 && oth4.length === 0, dstr(d4) + ' cutStillActive=' + JSON.stringify(cutLeft));
    const bt = await pg.$$('#toast-stack .toast .toast-act');
    if (!bt.length) t.assert('D4b TOAST UNDO BUTTON restores the door per fid', false, 'no toast Undo button');
    else {
      await bt[bt.length - 1].click();
      await waitFor(s => String(Dd.fid) in s, 30000);
      const d4b = diff(T0, await snap());
      t.assert('D4b TOAST UNDO BUTTON restores the door per fid', !d4b.onlyA.length && !d4b.onlyB.length && !d4b.differ.length, dstr(d4b));
    }
  }

  // D5: a wall with nothing hosted and no cut deletes only itself
  if (!plan.bare) console.log('  ⚠ D5 INCONCLUSIVE: no wall without fillings and cuts on ' + BLDG);
  else {
    const W = plan.bare, U0 = await snap();
    await pg.evaluate(f => window.Bonsai.select(f), W.fid); await t.sleep(200);
    const m5 = t.slog.length;
    await key('Delete');
    await waitFor(s => !(String(W.fid) in s), 20000);
    const d5 = diff(U0, await snap()), still = await pg.evaluate(ids => window.__dh.active(ids), W.rows);
    const undoneN = await pg.evaluate(ids => ids.length - window.__dh.active(ids).length, W.rows);
    const casc = t.slog.slice(m5).filter(l => /§DELETE-HOST /.test(l));
    console.log('§DELHOST-W D5 wall=' + W.fid + ' rows=' + JSON.stringify(W.rows) + ' ' + dstr(d5) + ' stillActive=' + JSON.stringify(still) + ' cascadeLines=' + casc.length);
    t.assert('D5 PLAIN WALL (only wall ' + W.fid + ' gone, exactly its ' + W.rows.length + ' rows undone, no cascade)',
      sameSet(d5.onlyA, [W.fid]) && !d5.onlyB.length && !d5.differ.length && still.length === 0 && undoneN === W.rows.length && casc.length === 0, dstr(d5) + ' cascadeLines=' + casc.length);
    await key('KeyZ', true); await waitFor(s => String(W.fid) in s, 30000);
  }
  t.assert('no page errors', t.errs.length === 0, 'n=' + t.errs.length + (t.errs.length ? ' ' + t.errs[0] : ''));
}, { protocolTimeout: 1800000 });
