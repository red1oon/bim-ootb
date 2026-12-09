// ⚠ DO NOT REMOVE — WITNESS W-QR-ANCHOR, the PICK part (prompts/NLP_GUIDED_CATEGORIES.md "QR SIGNPOST" rules 2-5 + its W-QR-ANCHOR Q1, Q2, Q6, Q8 as they apply to the pick walk; WAREHOUSE STREAM item 3).
//   READ viewer/tests/witness_qr_anchor_pick.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: a picker can confirm the bin by SCANNING its printed label instead of saying "yes" (the CHECK RULE's stated edge: a spoken yes at the wrong bin is not caught; a label is),
//   through the walk's EXISTING gate (WHWalk.scanInput(code, via)), and a scan never posts on a guess:
//   Q1 with Talk on, "check" first says "Scan the bin, or say yes."; a scan of the TARGET bin = the confirm (the gate MATCH via=qr) -> "You are at bin <name>." -> "<qty> picked?" -> yes = the pick kept
//   Q2 a scan of ANOTHER bin of this model -> 0 picks kept, the step unchanged, the ONE pick anchor moved to it, the line "You are at bin <name>. You are still <n> metres out."
//   Q6 n == the MODEL distance from the SCANNED bin to the target (element_transforms centres, read here independently), whole metres; never said at the target
//   Q8 hostile labels (owner 2026-12-09 "OFFLINE MODE - Protected from intrusion"): https://example.invalid/x, javascript:alert(1), <script>…</script>, a 10 kB string, a known id with a suffix -> each refused
//      ONCE ("That label is not in this model."), 0 navigation, 0 requests (fetch / XHR / a src or href set / window.open), 0 DOM write carrying the payload, nothing anchored, nothing kept
// SCOPE: the REAL viewer/wh_walk.js (its gate, its mission walk, confirmQty) run in a vm over a recording DOM stub (every textContent / innerHTML / attribute / src / href write, every navigation and
//   request is logged), the REAL viewer/wh_route.js (scanClass + missionSteps), the REAL viewer/find_talk.js facade (pickScanned / pickCheck / pickTurn) + the REAL nl/voice.js, over the REAL
//   buildings/warehouse_gardenworld.db (bins, centres) + erp/ad_seed.db (the walk's own three lines, names). The mission file is built here from those rows in the shape
//   viewer/mission_processor.js writes (proven by W-PICK-MISSION M3); the page's Talk hooks (find_talk.js mount: pickNow / pickAnchor / pickDistance / A._pickOnScan) are mirrored one-to-one.
//   Not judged: a camera (BarcodeDetector) or a real phone; Q3-Q5 / Q7 (walk there signposts, NFC) belong to the SITE stream.
// RUN: node viewer/tests/witness_qr_anchor_pick.js
// MUTS scanNoConfirm (a target scan taken as another bin) -> Q1 · scanAnyMatches (WHRoute.scanClass: any known bin = the target) -> Q2 · distFromCamera (the distance read from where the person was before
//   the scan) -> Q6 · followUrl (wh_walk.js scanInput opens a URL payload) -> Q8 (each must FAIL)
// VERDICT: §W-QR-ANCHOR-PICK checks=<n> fail=<n> red=<k>/4 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path');
const { SRC, sleep, mustSub, loadData, world, heard } = require('./lib_wh_walk_vm.js');
const LOG = path.join(__dirname, 'witness_qr_anchor_pick.log'), out = []; const S = m => { out.push(m); console.log(m); };
const HOSTILE = ['https://example.invalid/x', 'javascript:alert(1)', '<script>alert(1)</script>', 'A'.repeat(10240), '101x'];
const MUT_SRC = {
  scanAnyMatches: s => ({ route: mustSub(s.route, "if (knownBins && Object.prototype.hasOwnProperty.call(knownBins, code)) return { kind: 'anchor', code: code };", "if (knownBins && Object.prototype.hasOwnProperty.call(knownBins, code)) return { kind: 'target', code: code };") }),
  followUrl: s => ({ walk: mustSub(s.walk, "    var s = currentStep(), c = window.WHRoute.scanClass(raw, s.m_locator_id, binIds());", "    if (/^[a-z]+:/i.test(String(raw))) window.location.href = String(raw);\n    var s = currentStep(), c = window.WHRoute.scanClass(raw, s.m_locator_id, binIds());") }) };

async function scanned(r, code, via) { const n = r.rec.said.length; const ok = r.WH.scanInput(code, via || 'qr'); for (let i = 0; i < 40 && r.rec.said.length === n; i++) await sleep(5); await sleep(40); return { ok, said: r.rec.said.slice(n) }; }
const kept = r => r.WH._state.done.filter(Boolean).map(d => d.qty);

async function scenario(D, mut) {
  const r = await world(D, { mut, src: MUT_SRC[mut] ? MUT_SRC[mut](SRC) : {} }), R = { opened: r.opened, err: null };
  if (!r.opened) { R.err = 'the mission walk did not open: ' + r.rec.logs.filter(l => /§WH/.test(l)).slice(-3).join(' | '); return R; }
  const S = r.WH._state, tgt1 = String(S.steps[0].m_locator_id);
  // Q1: "check" says the scan line first; a scan of the target = the confirm
  R.check = await heard(r, 'check');
  const q1 = await scanned(r, tgt1, 'qr'); R.q1 = { ok: q1.ok, said: q1.said, gate: r.rec.logs.filter(l => /§WH scan=.* via=qr MATCH/.test(l)).length, anchor: r.page.anchor };
  R.q1.after = await heard(r, 'yes'); R.q1.kept = kept(r); R.q1.idx = S.idx;
  // Q2 + Q6: at step 2 (target = steps[1]), scan two OTHER bins of this model, one after the other
  const tgt2 = String(S.steps[S.idx] ? S.steps[S.idx].m_locator_id : ''), others = Object.keys(D.bins).filter(id => id !== tgt2).sort((a, b) => Math.hypot(D.bins[b].x - D.bins[tgt2].x, D.bins[b].y - D.bins[tgt2].y) - Math.hypot(D.bins[a].x - D.bins[tgt2].x, D.bins[a].y - D.bins[tgt2].y));
  const far = others[0], near = others[others.length - 1], idx0 = S.idx, k0 = kept(r).length;
  const sFar = await scanned(r, 'WH:' + far, 'qr'), sNear = await scanned(r, near, 'typed');
  R.q2 = { tgt: tgt2, far, near, far_said: sFar.said, near_said: sNear.said, ok: [sFar.ok, sNear.ok], idx: [idx0, S.idx], kept: kept(r).length - k0, anchor: r.page.anchor, targetAfter: r.pickNow() && r.pickNow().step.bin };
  R.q2.truth = { far: Math.round(Math.hypot(D.bins[tgt2].x - D.bins[far].x, D.bins[tgt2].y - D.bins[far].y)), near: Math.round(Math.hypot(D.bins[tgt2].x - D.bins[near].x, D.bins[tgt2].y - D.bins[near].y)) };
  R.q2.names = { far: D.names[far], near: D.names[near] };
  R.domSeen = r.rec.writes.some(x => x.indexOf('You are at bin ' + D.names[near] + '.') >= 0);   // the recorder SEES the walk's status writes (else Q8's 0 would be vacuous)
  // Q8: hostile payloads, each fed to the SAME gate as the camera
  const a8 = r.page.anchor, w0 = r.rec.writes.length, rq0 = r.rec.requests.length, nv0 = r.rec.nav.length, k8 = kept(r).length; R.q8 = [];
  for (const h of HOSTILE) {
    const n = r.rec.said.length, wi = r.rec.writes.length; const res = await scanned(r, h, 'qr');
    const sig = h.slice(0, 24), inDom = r.rec.writes.slice(wi).filter(x => x.indexOf(sig) >= 0).length;
    R.q8.push({ p: h.length > 40 ? h.slice(0, 12) + '…(' + h.length + ')' : h, ok: res.ok, said: r.rec.said.slice(n), inDom });
  }
  R.q8sum = { requests: r.rec.requests.slice(rq0), nav: r.rec.nav.slice(nv0), anchor: [a8, r.page.anchor], kept: kept(r).length - k8, idx: S.idx, domHits: r.rec.writes.slice(w0).filter(x => HOSTILE.some(h => x.indexOf(h.slice(0, 24)) >= 0)).length };
  R.logs = r.rec.logs.filter(l => /§PICK_|§WH scan|§PICK_SCAN/.test(l)); r.v.stop(); return R;
}
function judges(D) {
  const SCAN = 'Scan the bin, or say yes.', UNK = 'That label is not in this model.';
  return {
    Q1: R => { const nm = D.names[String(D.file.tasks[0].pick.bin)], q = D.file.tasks[0].pick.qty, want = ['You are at bin ' + nm + '.', q + ' picked?'];
      return [R.check[0] === SCAN && R.q1.ok === true && R.q1.gate === 1 && JSON.stringify(R.q1.said.slice(0, 2)) === JSON.stringify(want) && R.q1.anchor === String(D.file.tasks[0].pick.bin) && JSON.stringify(R.q1.kept) === JSON.stringify([q]) && R.q1.idx === 1,
        '"check" -> ' + JSON.stringify(R.check.slice(0, 2)) + ' · scan of the target -> gate ' + R.q1.ok + ' (MATCH via=qr lines ' + R.q1.gate + ') said ' + JSON.stringify(R.q1.said) + ' want ' + JSON.stringify(want) + ' · "yes" -> kept ' + JSON.stringify(R.q1.kept) + ' step ' + R.q1.idx + ' · anchor ' + R.q1.anchor]; },
    Q2: R => { const q = R.q2, wNear = 'You are at bin ' + q.names.near + '.';
      return [q.ok[0] === false && q.ok[1] === false && q.idx[0] === q.idx[1] && q.kept === 0 && q.anchor === q.near && q.targetAfter === q.tgt && (q.near_said[0] || '').indexOf(wNear) === 0 && (q.far_said[0] || '').indexOf('You are at bin ' + q.names.far + '.') === 0,
        'target ' + q.tgt + ' · scan ' + q.far + ' then ' + q.near + ': gate ' + JSON.stringify(q.ok) + ' step ' + JSON.stringify(q.idx) + ' picks kept +' + q.kept + ' anchor ' + q.anchor + ' target after ' + q.targetAfter + ' · said ' + JSON.stringify(q.far_said) + ' ' + JSON.stringify(q.near_said)]; },
    Q6: R => { const q = R.q2, f = 'You are at bin ' + q.names.far + '. You are still ' + q.truth.far + ' metres out.', n = 'You are at bin ' + q.names.near + '. You are still ' + q.truth.near + ' metres out.';
      return [q.far_said[0] === f && q.near_said[0] === n && q.truth.far !== q.truth.near && !/metres/.test(R.q1.said.join(' ')),
        'said ' + JSON.stringify([q.far_said[0], q.near_said[0]]) + ' want ' + JSON.stringify([f, n]) + ' (model distance from the scanned bin, independent: ' + q.truth.far + ' / ' + q.truth.near + ' m) · at the target: ' + JSON.stringify(R.q1.said)]; },
    Q8: R => { const s = R.q8sum, each = R.q8.every(x => x.ok === false && x.said.filter(y => y === UNK).length === 1 && x.said.length === 1 && x.inDom === 0);
      return [R.domSeen && each && s.requests.length === 0 && s.nav.length === 0 && s.anchor[0] === s.anchor[1] && s.kept === 0 && s.domHits === 0 && R.q8.length === HOSTILE.length,
        R.q8.map(x => JSON.stringify(x.p) + ' -> gate ' + x.ok + ' said ' + JSON.stringify(x.said) + ' dom ' + x.inDom).join(' · ') + ' || requests ' + JSON.stringify(s.requests) + ' navigation ' + JSON.stringify(s.nav) + ' anchor ' + JSON.stringify(s.anchor) + ' picks kept +' + s.kept + ' payload DOM writes ' + s.domHits + ' (the recorder saw the walk\'s own status line: ' + R.domSeen + ')']; } };
}
(async () => {
  let checks = 0, fail = 0, red = 0, vac = false; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  try {
    const D = await loadData(), J = judges(D);
    S('§QR_DATA bins=' + Object.keys(D.bins).length + ' tasks=' + D.file.tasks.map(t => t.pick.bin + ':' + t.pick.qty).join(','));
    if (Object.keys(D.bins).length < 3 || D.file.tasks.length < 2) { vac = true; S('§W-QR-ANCHOR-PICK VACUOUS too few bins / tasks to judge'); }
    const R = await scenario(D, null);
    if (R.err) { S('§WITNESS_ERR ' + R.err); fail++; } else {
      R.logs.slice(0, 16).forEach(l => S('  ' + l.slice(0, 220)));
      for (const k of ['Q1', 'Q2', 'Q6', 'Q8']) { let v; try { v = J[k](R); } catch (e) { v = [false, 'not judged: ' + e.message]; } ck(k, v[0], v[1]); }
      for (const [mut, k] of [['scanNoConfirm', 'Q1'], ['scanAnyMatches', 'Q2'], ['distFromCamera', 'Q6'], ['followUrl', 'Q8']]) {
        let v; try { const M = await scenario(D, mut); v = M.err ? [false, M.err] : J[k](M); } catch (e) { v = [false, 'threw ' + e.message]; }
        if (!v[0]) red++; S('RED ' + mut + ' ' + k + ' ' + (!v[0] ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1].slice(0, 700));
      }
    }
  } catch (e) { S('§WITNESS_ERR ' + e.stack); fail++; }
  S('§W-QR-ANCHOR-PICK checks=' + checks + ' fail=' + fail + ' red=' + red + '/4 verdict=' + (vac || !checks ? 'INCONCLUSIVE' : fail || red < 4 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
