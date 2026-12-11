#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-LINKS-INDEX: the ONE relation index (window.Bonsai.relations) answers exactly what the swXEdges scan
 * answered. Spec: prompts/SPEC_INCREMENTAL_FOLD.md §5.2 + build step §5.6-1. Read the log after every run.
 * ISSUE: the host↔filling relation was re-derived by a scan of window.swXEdges.fills in every consumer (commitMove, _healOps,
 *   _gateRel, clipboard, bay_add, roommove, itemdrag). §5 needs ONE index that link rows can later join; moving the consumers onto it
 *   must not change a single answer, or a door stops riding its wall / the gate stops seeing a door-in-wall as expected contact.
 * METHOD (real Open of Duplex, headless swiftshader): the ORACLE is the pre-index code, copied verbatim into this witness (the
 *   ridersFor loop and _gateRel's fills loop as they stood on main f09e0ea9). For EVERY host and EVERY filling of the building's
 *   rel_fills_host rows, compare the oracle with the shipped index readers.
 * CLAIMS:
 *   X0 VOLUME     the building has fills rows that resolve to featureIds (else INCONCLUSIVE: nothing judged)
 *   X1 CHILDREN   per host fid: Bonsai.relations.childrenOf(h) and SdgCascade.ridersFor([h]) == the oracle's riders (same order)
 *   X2 ALL-HOSTS  ridersFor(every host at once) == oracle (the multi-select path, dedup across hosts)
 *   X3 HOSTOF     per filling fid: Bonsai.relations.hostOf(f) == the oracle's last-wins host
 *   X4 GATE       window.__gateRel(): hostOf map and related(h,f) for every row == the oracle's _gateRel loop (anchors excluded)
 *   X5 ONE INDEX  two reads return the SAME object (built once); a reassigned fills array (what _publishCopies does) rebuilds it
 * RED control: LINKS_INDEX_RED=1 removes one child from the live index after Open → X1 MUST fail (the witness can see a wrong index).
 * Run: BLDG=Duplex node modeller/tests/witness_links_index.js
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const BLDG = process.env.BLDG || 'Duplex';
const RED = !!process.env.LINKS_INDEX_RED;

runE2E('W-LINKS-INDEX', async (t) => {
  const pg = t.pg;
  await t.open(BLDG);
  // settle on the scene mesh count (not oplog.length polling — see §2 RESULT flake note)
  { let last = -1, stable = 0; for (let i = 0; i < 300 && stable < 4; i++) { const n = await pg.evaluate(() => (window.Bonsai && window.Bonsai.group && window.Bonsai.group()) ? window.Bonsai.group().children.filter(o => o.isMesh).length : -1); if (n > 0 && n === last) stable++; else stable = 0; last = n; await t.sleep(1000); } }
  await pg.waitForFunction(() => !!(window.__arcFidByGuid && window.swXEdges && Array.isArray(window.swXEdges.fills) && window.SdgCascade && window.Bonsai.relations), { timeout: 60000 }).catch(() => {});
  const r = await pg.evaluate((red) => {
    const X = window.swXEdges, fills = X && X.fills, fbg = window.__arcFidByGuid, gbf = window.__arcGuidByFid;
    if (!fills || !fbg || !gbf) return { vacuous: 'no fills/bridge' };
    // ── ORACLE: main f09e0ea9 sdg_cascade.js ridersFor, verbatim ──
    function oldRiders(movedFids, movedSet) {
      const out = [], seen = {}; movedSet = movedSet || new Set(movedFids);
      for (let i = 0; i < movedFids.length; i++) {
        const g = gbf[movedFids[i]]; if (g == null) continue;
        for (let j = 0; j < fills.length; j++) { const e = fills[j];
          if (e.host_guid === g && e.filling_guid != null) { const rfid = fbg[e.filling_guid]; if (rfid != null && !movedSet.has(rfid) && !seen[rfid]) { seen[rfid] = 1; out.push(rfid); } } }
      }
      return out;
    }
    // ── ORACLE: main f09e0ea9 modeller.html _gateRel fills loop, verbatim ──
    const anc = window.__arcAnchorFids || null, isAnc = (fid) => !!(anc && anc.has(fid));
    const oRel = {}, oHostGate = {}, oHostRaw = {};
    fills.forEach(e => { const h = fbg[e.host_guid], f = fbg[e.filling_guid]; if (h != null && f != null) oHostRaw[f] = h; if (h != null && f != null && !isAnc(h) && !isAnc(f)) { oRel[Math.min(h, f) + '|' + Math.max(h, f)] = 1; oHostGate[f] = h; } });
    const R = window.Bonsai.relations, idx = R.index();
    if (red && idx) { const k = Object.keys(idx.byHostGuid).find(g => idx.byHostGuid[g].length); if (k) idx.byHostGuid[k].pop(); }
    const hosts = Array.from(new Set(fills.map(e => fbg[e.host_guid]).filter(h => h != null)));
    const fillings = Array.from(new Set(fills.map(e => fbg[e.filling_guid]).filter(f => f != null)));
    const x1bad = [];
    for (const h of hosts) {
      const want = JSON.stringify(oldRiders([h])), a = JSON.stringify(R.childrenOf(h).filter(f => f !== h)), b = JSON.stringify(window.SdgCascade.ridersFor([h], gbf, fbg, fills, new Set([h])));
      const c = JSON.stringify(R.ridersFor([h]));
      if (a !== want || b !== want || c !== want) x1bad.push({ h, want, childrenOf: a, ridersFor: b, relRiders: c });
    }
    const allW = JSON.stringify(oldRiders(hosts)), allG = JSON.stringify(R.ridersFor(hosts));
    const x3bad = fillings.filter(f => (R.hostOf(f) == null ? null : R.hostOf(f)) !== (oHostRaw[f] == null ? null : oHostRaw[f]));
    const G = window.__gateRel(), x4bad = [];
    const gk = Object.keys(G.hostOf).sort().join(','), ok = Object.keys(oHostGate).sort().join(',');
    if (gk !== ok) x4bad.push('hostOf keys differ');
    Object.keys(oHostGate).forEach(f => { if (G.hostOf[f] !== oHostGate[f]) x4bad.push('hostOf ' + f); });
    fills.forEach(e => { const h = fbg[e.host_guid], f = fbg[e.filling_guid]; if (h == null || f == null) return; if (G.related(h, f) !== !!oRel[Math.min(h, f) + '|' + Math.max(h, f)]) x4bad.push('related ' + h + '|' + f); });
    const same = R.index() === R.index();
    const saved = X.fills; X.fills = saved.slice(); const rebuilt = R.index() !== idx && JSON.stringify(R.index().pairs) === JSON.stringify(idx.pairs); X.fills = saved;
    const restored = R.index() === idx;
    const kinds = {}; fillings.forEach(f => { const k = R.kind(f); kinds[k] = (kinds[k] || 0) + 1; });
    return { rows: fills.length, pairs: idx ? idx.pairs.length : 0, hosts: hosts.length, fillings: fillings.length, anchors: anc ? anc.size : 0,
      x1bad: x1bad.slice(0, 4), x1n: x1bad.length, allEq: allW === allG, allN: JSON.parse(allW).length, x3bad: x3bad.slice(0, 6), x3n: x3bad.length,
      x4bad: x4bad.slice(0, 6), x4n: x4bad.length, gateHostOf: Object.keys(G.hostOf).length, same, rebuilt, restored, kinds };
  }, RED);
  console.log('§W-LINKS-INDEX building=' + BLDG + (RED ? ' RED-CONTROL(one child dropped from the index)' : '') + ' ' + JSON.stringify(r));
  if (r.vacuous || !(r.pairs > 0)) { console.log('  ⚠ X0 INCONCLUSIVE: ' + (r.vacuous || 'no fills row resolved to featureIds') + ' — nothing judged'); t.assert('X0 VOLUME', false, 'INCONCLUSIVE'); return; }
  t.assert('X0 VOLUME (fills rows resolve to featureIds)', r.pairs > 0, 'rows=' + r.rows + ' pairs=' + r.pairs + ' hosts=' + r.hosts + ' fillings=' + r.fillings + ' anchors=' + r.anchors);
  t.assert('X1 CHILDREN (every host: childrenOf / ridersFor == the swXEdges scan)', r.x1n === 0, r.x1n + ' of ' + r.hosts + ' hosts differ' + (r.x1n ? ' e.g. ' + JSON.stringify(r.x1bad) : ''));
  t.assert('X2 ALL-HOSTS (one ridersFor over every host == the scan)', r.allEq, 'riders=' + r.allN);
  t.assert('X3 HOSTOF (every filling: hostOf == the scan, last row wins)', r.x3n === 0, r.x3n + ' of ' + r.fillings + ' differ' + (r.x3n ? ' ' + JSON.stringify(r.x3bad) : '') + ' kinds=' + JSON.stringify(r.kinds));
  t.assert('X4 GATE (__gateRel hostOf + related == _gateRel\'s fills loop)', r.x4n === 0, 'gate hostOf n=' + r.gateHostOf + (r.x4n ? ' ' + JSON.stringify(r.x4bad) : ''));
  t.assert('X5 ONE INDEX (same object on re-read; rebuilt when the fills array is replaced; back on restore)', r.same && r.rebuilt && r.restored, 'same=' + r.same + ' rebuilt=' + r.rebuilt + ' restored=' + r.restored);
  t.assert('no page errors', t.errs.length === 0, 'n=' + t.errs.length + (t.errs.length ? ' ' + t.errs[0] : ''));
}, { protocolTimeout: 900000 });
