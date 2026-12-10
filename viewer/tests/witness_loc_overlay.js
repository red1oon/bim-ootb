// ⚠ DO NOT REMOVE — WITNESS W-LOC-OVERLAY (prompts/NLP_GUIDED_CATEGORIES.md "QR SIGNPOST" (d) LOCATOR OVERLAY; WAREHOUSE STREAM item 4). READ viewer/tests/witness_loc_overlay.log after every run;
//   the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the picker gets a sense of WHERE on the route they are (owner 2026-12-09: "current cube images linked to before/after with ABL labelling to give context location sense"),
//   from the data only: at every step the pick walk shows the bin BEFORE (done), NOW and AFTER of the route, each labelled Aisle · Rack · Bin from the compiled warehouse BOM, a Level ONLY when the data
//   carries a real one (NL rule 4: GardenWorld carries none, so none is shown), and the glasses get the same three as a flat strip [before ✓] — [NOW] — [after] through the glasses seam.
//   L1 at step i the overlay's three bins == route[i-1], route[i], route[i+1] (none past an end), and the phone keeps at most 3 bin boxes + 1 line on screen, the old ones disposed (PHONE MEMORY GUARD 3)
//   L2 each ABL label == the BOM's aisle + rack + bin, read here independently from m_bom_line (AISLE_A > RACK_HQ > [101]); no Level on GardenWorld (its locators' X/Y/Z hold the name or 0, read here)
//   L3 the strip pushed to a stub glasses device == the same three short labels (Aisle Bin), in order before / now / after, the before one ticked
//   L4 (GLASSES GO LIVE, 2026-12-10) the device is registered NOT live, as on the page: the walk opens with 0 pushes; the first bin confirmed by the voice-check yes -> `§HUD_DEVICE live why=bin-voice-check` ONCE and the
//      CURRENT step's strip pushed at once (before the fix: never live off walk there, so the glasses got nothing on a pick walk; the rig forced the gate open = scope-blind)
// SCOPE: the REAL viewer/wh_walk.js (overlay in focusStep), viewer/wh_route.js (overlayAt / stripOf / ablOf / realLevel), viewer/route_line.js (the line), in a vm over a recording DOM + a tracking scene
//   (viewer/tests/lib_wh_walk_vm.js), over the REAL buildings/warehouse_gardenworld.db + erp/ad_seed.db; a pick mission file whose ABL HQ's own ablOf wrote. Not judged: pixels, a real phone, real glasses.
// RUN: node viewer/tests/witness_loc_overlay.js
// MUTS overlayShift (after = route[i+2]) -> L1 · ablInvented (a Level 1 added where the data has none) -> L2 · stripOrder (the strip sent after / now / before) -> L3 · noLiveAtBin (scanInput without the go-live) -> L4 (each must FAIL)
// VERDICT: §W-LOC-OVERLAY checks=<n> fail=<n> red=<k>/4 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path');
const { SRC, sleep, mustSub, loadData, world } = require('./lib_wh_walk_vm.js');
const LOG = path.join(__dirname, 'witness_loc_overlay.log'), out = []; const S = m => { out.push(m); console.log(m); };
const MUT_SRC = {
  overlayShift: s => ({ route: mustSub(s.route, "after: S[idx + 1] || null };", "after: S[idx + 2] || null };") }),
  ablInvented: s => ({ route: mustSub(s.route, "lv = level == null || level === '' ? null : String(level);", "lv = level == null || level === '' ? '1' : String(level);") }),
  stripOrder: s => ({ route: mustSub(s.route, "return ['before', 'now', 'after'].map(function (k) {", "return ['after', 'now', 'before'].map(function (k) {") }),
  noLiveAtBin: s => ({ walk: mustSub(s.walk, "    stopQr();\n    _liveAt(via);", "    stopQr();") }) };

// the independent truth: ABL straight from m_bom_line (BIN element_ref -> its rack -> the rack's aisle + short name), the level from the ERP locator's own X/Y/Z
function truthOf(D) {
  const rows = D.all(D.bdb, 'SELECT bom_id, child_product_id, role, element_ref FROM m_bom_line'), T = {};
  rows.filter(r => r[2] === 'BIN' && r[3]).forEach(bin => { let ids = []; try { ids = JSON.parse(bin[3]); } catch (e) { return; }
    const rack = rows.find(r => r[2] === 'RACK' && r[1] === bin[0]); ids.forEach(id => { T[String(id)] = { aisle: rack ? String(rack[0]).replace(/^AISLE_/, '') : '?', rack: rack ? rack[3] : '?' }; }); });
  Object.keys(T).forEach(id => { const l = D.all(D.edb, 'SELECT value, x, y, z FROM m_locator WHERE m_locator_id=?', [Number(id)])[0]; T[id].xyz = l ? [l[1], l[2], l[3]] : null; T[id].value = l ? l[0] : null;
    T[id].levelReal = !!(l && l[3] != null && String(l[3]) !== String(l[0]) && !(String(l[1]) === '0' && String(l[2]) === '0' && String(l[3]) === '0')); });
  return T;
}
async function walk(mut) {
  const src = MUT_SRC[mut] ? MUT_SRC[mut](SRC) : {}, D = await loadData({ route: src.route }), pushes = [], hud = { name: 'stub glasses', push: c => pushes.push(JSON.parse(JSON.stringify(c))) };
  const r = await world(D, { mut, src, hud }), R = { D, steps: [], err: null };
  if (!r.opened) { R.err = 'the mission walk did not open'; return R; }
  const order = D.file.tasks.slice().sort((a, b) => a.seq - b.seq).map(t => String(t.pick.bin)), WH = r.WH, S0 = WH._state;
  // L4: open = not live, nothing pushed; the first bin confirmed by the voice-check yes (find_talk pickMatch's own call) -> live once + the current strip
  await sleep(20); R.pushesAtOpen = pushes.length; R.liveAtOpen = !!r.APP.hudDeviceLive; WH.scanInput(order[0], 'voice-check'); await sleep(10);
  R.liveLines = r.rec.logs.filter(l => /^§HUD_DEVICE live /.test(l)); R.firstPush = pushes[0] || null; R.pushesAfterMatch = pushes.length;
  for (let i = 0; i < order.length; i++) {
    await sleep(20);
    const line = r.rec.logs.filter(l => /^§LOC_OVERLAY /.test(l)).slice(-1)[0] || '', m = /before=(\S+) now=(\S+) after=(\S+) abl=(\[.*?\]) boxes=(\d+) line=(\d)/.exec(line) || [];
    const boxes = [...r.live].filter(x => x.userData && x.userData._hlOverlay === true).length, lines = [...r.live].filter(x => x.userData && x.userData._routeOwner === 'pick-overlay').length;
    R.steps.push({ i, idx: S0.idx, got: [m[1], m[2], m[3]], abl: m[4] ? JSON.parse(m[4]) : null, boxes, lines, logged: { boxes: +m[5], line: +m[6] }, push: pushes.slice(-1)[0] || null, line });
    if (i < order.length - 1) { WH.confirmHere(); await WH.confirmQty(); }
  }
  R.liveLinesEnd = r.rec.logs.filter(l => /^§HUD_DEVICE live /.test(l)).length; R.order = order; R.T = truthOf(D); R.pushes = pushes.length; r.v.stop(); return R;
}
const J = {
  L4: R => { const want = [R.order[0], R.order[1]].filter(Boolean).map((id, k) => ({ label: R.T[id].aisle + ' ' + id, done: false })), got = R.firstPush && R.firstPush.strip ? R.firstPush.strip.map(x => ({ label: x.label, done: !!x.done })) : null;
    const ok = R.pushesAtOpen === 0 && !R.liveAtOpen && R.liveLines.length === 1 && /why=bin-voice-check$/.test(R.liveLines[0]) && R.pushesAfterMatch === 1 && JSON.stringify(got) === JSON.stringify(want) && R.liveLinesEnd === 1;
    return [ok, 'at open: live=' + R.liveAtOpen + ' pushes=' + R.pushesAtOpen + ' · after the first voice-check yes: ' + JSON.stringify(R.liveLines) + ' pushes=' + R.pushesAfterMatch + ' strip ' + JSON.stringify(got) + ' want ' + JSON.stringify(want) + ' · live lines over the walk=' + R.liveLinesEnd]; },
  L1: R => { const bad = R.steps.filter(s => { const want = [R.order[s.i - 1] || '-', R.order[s.i], R.order[s.i + 1] || '-'], n = want.filter(x => x !== '-').length;
      return JSON.stringify(s.got) !== JSON.stringify(want) || s.boxes !== n || s.boxes > 3 || s.lines > 1 || s.logged.boxes !== n; });
    return [R.steps.length === R.order.length && R.steps.length >= 3 && !bad.length, R.steps.map(s => 'step ' + s.i + ' overlay ' + s.got.join('/') + ' want ' + [R.order[s.i - 1] || '-', R.order[s.i], R.order[s.i + 1] || '-'].join('/') + ' boxes on screen ' + s.boxes + ' line meshes ' + s.lines).join(' · ')]; },
  L2: R => { const seen = {}; R.steps.forEach(s => [0, 1, 2].forEach(k => { const id = s.got[k]; if (id && id !== '-' && s.abl) seen[id] = s.abl[k]; }));
    const ids = Object.keys(seen), bad = ids.filter(id => { const t = R.T[id]; return !t || seen[id] !== 'Aisle ' + t.aisle + ' · ' + t.rack + ' · ' + id || (!t.levelReal && /Level/.test(seen[id])); });
    return [ids.length >= 2 && !bad.length && ids.every(id => !R.T[id].levelReal), ids.map(id => id + ' -> ' + JSON.stringify(seen[id]) + ' want ' + JSON.stringify(R.T[id] && 'Aisle ' + R.T[id].aisle + ' · ' + R.T[id].rack + ' · ' + id) + ' (ERP X/Y/Z ' + JSON.stringify(R.T[id] && R.T[id].xyz) + ' level real=' + (R.T[id] && R.T[id].levelReal) + ')').join(' · ')]; },
  L3: R => { const bad = R.steps.filter(s => { const want = [[R.order[s.i - 1], true], [R.order[s.i], false], [R.order[s.i + 1], false]].filter(x => x[0]).map(x => ({ label: R.T[x[0]].aisle + ' ' + x[0], done: x[1] }));
      const got = s.push && s.push.strip ? s.push.strip.map(x => ({ label: x.label, done: !!x.done })) : null; return JSON.stringify(got) !== JSON.stringify(want); });
    return [R.pushes >= R.steps.length && !bad.length, R.steps.map(s => 'step ' + s.i + ' pushed ' + JSON.stringify(s.push && s.push.strip && s.push.strip.map(x => (x.done ? '✓ ' : '') + x.label))).join(' · ') + ' (pushes ' + R.pushes + ')']; } };
(async () => {
  let checks = 0, fail = 0, red = 0, vac = false; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  try {
    const R = await walk(null);
    if (R.err) { S('§WITNESS_ERR ' + R.err); fail++; } else {
      S('§LOC_DATA route=' + R.order.join(',') + ' bins in BOM=' + Object.keys(R.T).length + ' with a real level=' + Object.keys(R.T).filter(id => R.T[id].levelReal).length);
      R.steps.forEach(s => S('  ' + s.line.slice(0, 260)));
      if (R.order.length < 3) { vac = true; S('§W-LOC-OVERLAY VACUOUS a route of < 3 steps has no before AND after'); }
      for (const k of ['L1', 'L2', 'L3', 'L4']) { let v; try { v = J[k](R); } catch (e) { v = [false, 'not judged: ' + e.message]; } ck(k, v[0], v[1]); }
      for (const [mut, k] of [['overlayShift', 'L1'], ['ablInvented', 'L2'], ['stripOrder', 'L3'], ['noLiveAtBin', 'L4']]) {
        let v; try { const M = await walk(mut); v = M.err ? [false, M.err] : J[k](M); } catch (e) { v = [false, 'threw ' + e.message]; }
        if (!v[0]) red++; S('RED ' + mut + ' ' + k + ' ' + (!v[0] ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1].slice(0, 600));
      }
    }
  } catch (e) { S('§WITNESS_ERR ' + e.stack); fail++; }
  S('§W-LOC-OVERLAY checks=' + checks + ' fail=' + fail + ' red=' + red + '/4 verdict=' + (vac || !checks ? 'INCONCLUSIVE' : fail || red < 4 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
