#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-BLOCKS. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-BLOCKS-1. Read the § log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: after patch 0001 the pinned rvt-rs still refuses whole saved meshes for reasons that are a LIMIT or an UNREAD FLAG, not
//   curved maths, so those elements stay bounding-box blocks: (a) "native field value budget exceeded" (1,000,000 values per graph) on the
//   architecture file, (b) "scaled instance mode is not qualified" (a flagged GInstance on a 2023+ file, whatever its matrix) + GText on the
//   school. Patches 0002 + 0003 lift them. Does each element they newly draw match AUTODESK'S OWN geometry of it (a number, never a look),
//   and does nothing that was drawn before change?
//   Since pin c696cd4d both fixes are UPSTREAM (rvt-rs #2410, prompts/RVT_LANE.md §RVT-PIN-C696CD4) and the patches are dropped: NEW = our current
//   reader, BASE = the kept plain build of pin ac16c88, the last pin that still shows both defects (F3 needs a reader that does).
//   F1a architecture file: budget refusals of the NEW reader = 0; every newly drawn element matches Revit's own IFC by ElementId (sorted local
//       extents within 5 cm, or the least-area box where the two IFCs turn the body about its own axis); one miss = FAIL; none judged = VACUOUS
//   F1b school: scaled-instance refusals of the NEW reader <= the non-rotation count it must keep refusing; every newly drawn element matches the
//       Autodesk-written .nwc's world box by ElementId (5 cm); the calibration line says how far oracle and frame agree where both drew before
//   F3  RED: the BASE reader (pin + 0001) must show the defect: budget refusals > 0 (arch) and scaled-instance refusals > 0 (school)
//   F4  no regression: no element of the base is lost (by ElementId), every body drawn from its saved mesh before keeps triangle count +
//       extents (1 mm): architecture, school, structure, plumbing and the two public samples.
//       (Until §RVT-PIN-10A3C6AE: "building elements identical" and, for the samples, "entity + BodySource histograms identical". Upstream now
//       exports categories the base pin did not, so those counts differ by design: lost = 0 is the claim, what is added is counted here and
//       judged one by one against Revit's own export by W-RVT-PIN-MOVE PM2. RED inside the probe: one id taken out must read lost = 1.)
//   F5  the instrument carries the same three patches: its IFC of the school has the same BodySource histogram as the NEW rvt-ifc
//   F2  the tab's wasm: (a) the vendored rvt_bg.wasm matches the recorded hash (rebuilt from the same patched tree); (b) the page's open path
//       is a browser leg: INCONCLUSIVE here unless F2B=1 (the owner's Chrome must be free: no headless browser while he works)
// Private inputs by ENV path, never committed; counts only in the log; INCONCLUSIVE (exit 2) without the core inputs.
// usage: RVT_ARCH=… REVIT_ARC_TABLE=… RVT_SCHOOL=… NWC_BOXES=… [RVT_STRUCT=… RVT_PLUMB=…] [IFC_NEW=… IFC_BASE=… VAULT_NEW=…] [RVT_REUSE=1]
//        node viewer/tests/witness_rvt_blocks.js
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), net = require('net'), crypto = require('crypto'), H = process.env.HOME, E = process.env;
const ROOT = path.join(__dirname, '..', '..'), WORK = E.RVT_WORK || path.join(H, '.cache/rvt_bridge/runs/blocks_witness');
const LOG = E.RVT_LOG || path.join(WORK, 'witness_rvt_blocks.log');   // outside the repo: the work folder holds private file names
fs.mkdirSync(WORK, { recursive: true });
const out = []; const log = s => { out.push(s); console.log(s); fs.writeFileSync(LOG, out.join('\n') + '\n'); };
const CAP = ['systemd-run', '--user', '--scope', '--quiet', '-p', 'MemoryMax=14G', '-p', 'MemorySwapMax=0', '--', 'nice', '-n', '19'];   // an uncapped reader OOM-killed the terminal once
const IFC_NEW = E.IFC_NEW || path.join(H, '.cache/rvt_bridge/rvt-ifc-blocks-target/release/rvt-ifc');
const IFC_BASE = E.IFC_BASE || path.join(H, '.cache/rvt_bridge/rvt-ifc-flip-target/release/rvt-ifc');   // a reader WITHOUT the two fixes: the plain build of pin ac16c88 since §RVT-PIN-C696CD4 (before: the pin with no patch of ours); give it by IFC_BASE
const VAULT_NEW = E.VAULT_NEW || path.join(H, '.cache/rvt_bridge/vault-target/release/rvt-vault');
const PUB = path.join(H, '.cache/rvt_bridge/public/magnetar'), SAMPLES = ['2024_Core_Interior.rvt', 'Revit_IFC5_Einhoven.rvt'].map(n => path.join(PUB, n));
const PROBE = path.join(__dirname, 'witness_rvt_blocks_probe.py'), HIST = path.join(__dirname, 'witness_rvt_flip_doors_probe.py');
const fails = [], inconclusive = [], judged = [];
const sh = (cmd, args, o) => cp.spawnSync(cmd, args, Object.assign({ encoding: 'utf8', maxBuffer: 1 << 28 }, o || {}));
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const tag = f => crypto.createHash('md5').update(f).digest('hex').slice(0, 6);   // private names never reach the log: a tag does
const num = (l, k) => +(((new RegExp(k + '=(\\d+)')).exec(l || '')) || [0, 0])[1];
const line = (txt, t) => (txt.split('\n').find(l => l.startsWith(t)) || '');

// one reader run: IFC + the reader's own diagnostics (capped); reused when RVT_REUSE and both exist
function read(bin, file, name) {
  const ifc = path.join(WORK, name + '.ifc'), dj = path.join(WORK, name + '.diag.json');
  if (!(E.RVT_REUSE && fs.existsSync(ifc) && fs.existsSync(dj))) {
    const t0 = Date.now(), r = sh(CAP[0], CAP.slice(1).concat([bin, file, '--large-model', '-o', ifc, '--diagnostics', dj]));
    if (!fs.existsSync(dj)) return { error: String(r.stderr || '').slice(-200) };
    log(`  §W_RVT_BLOCKS_READ ${name} secs=${((Date.now() - t0) / 1000).toFixed(0)}`);
  }
  const x = (JSON.parse(fs.readFileSync(dj, 'utf8')).exported) || {}, m = x.saved_mesh_refusals || {};
  const by = k => Object.keys(m).filter(r => r.includes(k)).reduce((a, r) => a + m[r], 0);
  return { ifc, elements: x.building_elements, bbox: x.bounding_box_bodies, all: Object.values(m).reduce((a, b) => a + b, 0),
           budget: by('native field value budget exceeded'), scaled: by('scaled instance mode is not qualified'), gtext: by('GText') };
}
function table(ifc, name, world) {
  const js = path.join(WORK, name + '.json');
  if (!(E.RVT_REUSE && fs.existsSync(js))) {
    const r = sh('nice', ['-n', '19', 'python3', PROBE, 'table', ifc, js], { env: Object.assign({}, E, world ? { BLOCKS_WORLD: '1' } : {}) });
    log('  ' + (line(r.stdout, '§BLOCKS_TABLE') || '§BLOCKS_TABLE FAIL ' + String(r.stderr).slice(-160)).replace('§BLOCKS_TABLE', '§BLOCKS_TABLE_' + name));
  }
  return js;
}
const rd = (r, nm) => `${nm}: elements=${r.elements} bbox_bodies=${r.bbox} refusals=${r.all} budget=${r.budget} scaled_instance=${r.scaled} gtext=${r.gtext}`;
// F4's element half: none of the base's ElementIds missing in NEW, and the probe's own RED (one id taken out reads lost=1)
const elem = j => { const l = line(j, '§BLOCKS_ELEMENTS'); return { ok: !!l && num(l, 'base') > 0 && num(l, 'lost') === 0 && num(l, 'red_one_id_removed_lost') === 1, txt: l.replace('§BLOCKS_ELEMENTS ', 'element_ids ') + ' (added: judged by W-RVT-PIN-MOVE PM2)' }; };

(async () => {
  const ARCH = E.RVT_ARCH, REV = E.REVIT_ARC_TABLE, SCH = E.RVT_SCHOOL, NWC = E.NWC_BOXES;
  const miss = [['RVT_ARCH', ARCH], ['REVIT_ARC_TABLE', REV], ['RVT_SCHOOL', SCH], ['NWC_BOXES', NWC], ['IFC_NEW', IFC_NEW], ['IFC_BASE', IFC_BASE]].filter(x => !x[1] || !fs.existsSync(x[1])).map(x => x[0]);
  if (miss.length) { log(`§W_RVT_BLOCKS verdict=INCONCLUSIVE reason=missing input ${miss.join(',')} — nothing was judged`); process.exit(2); }
  log(`§W_RVT_BLOCKS_INPUT arch_mb=${(fs.statSync(ARCH).size / 1048576).toFixed(0)} school_mb=${(fs.statSync(SCH).size / 1048576).toFixed(0)} new_reader=${sha(IFC_NEW).slice(0, 12)} base_reader=${sha(IFC_BASE).slice(0, 12)}`);

  // ── architecture file: F1a, F3 (budget), F4
  const aN = read(IFC_NEW, ARCH, 'arch_new'), aB = read(IFC_BASE, ARCH, 'arch_base');
  if (aN.error || aB.error) { log(`§W_RVT_BLOCKS_ARCH INCONCLUSIVE reader: new=${aN.error || 'ok'} base=${aB.error || 'ok'}`); inconclusive.push('F1a', 'F3_arch', 'F4_arch'); }
  else {
    log('  §W_RVT_BLOCKS_DIAG ' + rd(aN, 'arch_new')); log('  §W_RVT_BLOCKS_DIAG ' + rd(aB, 'arch_base'));
    const j = sh('python3', [PROBE, 'judge', table(aB.ifc, 'arch_base'), table(aN.ifc, 'arch_new'), REV]).stdout;
    const nw = line(j, '§BLOCKS_NEW '), kp = line(j, '§BLOCKS_KEPT'); j.split('\n').filter(l => /^§BLOCKS_(NEW|KEPT|REFUSALS)/.test(l)).forEach(l => log('  ' + l.replace(/id=\d+/, 'id=…')));
    const jd = num(nw, 'judged'), ok = num(nw, 'within_0.05m');
    if (!jd) { log('§W_RVT_BLOCKS_F1a INCONCLUSIVE no newly drawn element was judged (VACUOUS)'); inconclusive.push('F1a'); }
    else { const f = aN.budget === 0 && ok === jd; judged.push('F1a'); log(`§W_RVT_BLOCKS_F1a budget_refusals new=${aN.budget} newly_drawn_within_5cm=${ok}/${jd} → ${f ? 'PASS' : 'FAIL'}`); if (!f) fails.push('F1a'); }
    const f3 = aB.budget > 0; judged.push('F3_arch'); log(`§W_RVT_BLOCKS_F3_ARCH base budget_refusals=${aB.budget} → ${f3 ? 'RED AS EXPECTED (the base reader shows the defect)' : 'FAIL (the control does not show the defect: the witness cannot tell the patch)'}`); if (!f3) fails.push('F3_arch');
    const ea = elem(j), f4 = aN.elements > 0 && aN.elements >= aB.elements && ea.ok && num(kp, 'drawn_before') > 0 && num(kp, 'changed_or_lost') === 0; judged.push('F4_arch');
    log(`§W_RVT_BLOCKS_F4_ARCH building_elements new=${aN.elements} base=${aB.elements} ${ea.txt} ${kp.replace('§BLOCKS_KEPT ', '')} → ${f4 ? 'PASS' : 'FAIL'}`); if (!f4) fails.push('F4_arch');
  }

  // ── school: F1b, F3 (scaled instance), F4
  const sN = read(IFC_NEW, SCH, 'school_new'), sB = read(IFC_BASE, SCH, 'school_base');
  if (sN.error || sB.error) { log(`§W_RVT_BLOCKS_SCHOOL INCONCLUSIVE reader: new=${sN.error || 'ok'} base=${sB.error || 'ok'}`); inconclusive.push('F1b', 'F3_school', 'F4_school'); }
  else {
    log('  §W_RVT_BLOCKS_DIAG ' + rd(sN, 'school_new')); log('  §W_RVT_BLOCKS_DIAG ' + rd(sB, 'school_base'));
    const tb = table(sB.ifc, 'school_base', true), tn = table(sN.ifc, 'school_new', true);
    const jn = sh('python3', [PROBE, 'judge_nwc', tb, tn, NWC]).stdout; jn.split('\n').filter(l => /^§BLOCKS_NWC_(CAL|NEW|MISS)/.test(l)).forEach(l => log('  ' + l.replace(/id=\d+/, 'id=…')));
    const nw = line(jn, '§BLOCKS_NWC_NEW'), jd = num(nw, 'judged'), ok = num(nw, 'within_0.05m');
    // the one flagged matrix that is not a rotation must stay refused (the rule draws rotations only)
    const keep = +(E.SCALED_KEEP_REFUSED || 1);
    if (!jd) { log('§W_RVT_BLOCKS_F1b INCONCLUSIVE no newly drawn element was in the .nwc (VACUOUS)'); inconclusive.push('F1b'); }
    else { const f = sN.scaled <= keep && sN.gtext === 0 && ok === jd; judged.push('F1b'); log(`§W_RVT_BLOCKS_F1b scaled_instance_refusals new=${sN.scaled} (the non-rotation ones kept: ${keep}) gtext=${sN.gtext} newly_drawn_within_5cm=${ok}/${jd} not_in_nwc=${num(nw, 'not_in_nwc')} → ${f ? 'PASS' : 'FAIL'}`); if (!f) fails.push('F1b'); }
    const f3 = sB.scaled > keep; judged.push('F3_school'); log(`§W_RVT_BLOCKS_F3_SCHOOL base scaled_instance_refusals=${sB.scaled} → ${f3 ? 'RED AS EXPECTED' : 'FAIL (the control does not show the defect)'}`); if (!f3) fails.push('F3_school');
    const jk = sh('python3', [PROBE, 'judge', tb, tn, tn]).stdout, kp = line(jk, '§BLOCKS_KEPT'), es = elem(jk);   // the KEPT check only: oracle = itself
    const f4 = sN.elements > 0 && sN.elements >= sB.elements && es.ok && num(kp, 'drawn_before') > 0 && num(kp, 'changed_or_lost') === 0; judged.push('F4_school');
    log(`§W_RVT_BLOCKS_F4_SCHOOL building_elements new=${sN.elements} base=${sB.elements} ${es.txt} ${kp.replace('§BLOCKS_KEPT ', '')} → ${f4 ? 'PASS' : 'FAIL'}`); if (!f4) fails.push('F4_school');
  }

  // ── F4: structure + plumbing + the two public samples (no element lost, bodies kept)
  for (const [nm, f] of [['struct', E.RVT_STRUCT], ['plumb', E.RVT_PLUMB]].concat(SAMPLES.map((s, i) => ['sample' + i, s])).filter(x => x[1] && fs.existsSync(x[1]))) {
    const n = read(IFC_NEW, f, nm + '_new'), b = read(IFC_BASE, f, nm + '_base');
    if (n.error || b.error) { log(`§W_RVT_BLOCKS_F4_${nm} INCONCLUSIVE ${n.error || b.error}`); inconclusive.push('F4_' + nm); continue; }
    const tb = table(b.ifc, nm + '_base'), tn = table(n.ifc, nm + '_new'), jk = sh('python3', [PROBE, 'judge', tb, tn, tn]).stdout, kp = line(jk, '§BLOCKS_KEPT'), ee = elem(jk);
    const ok = n.elements > 0 && n.elements >= b.elements && ee.ok && num(kp, 'changed_or_lost') === 0; judged.push('F4_' + nm);
    log(`§W_RVT_BLOCKS_F4_${nm} file=${tag(f)} building_elements new=${n.elements} base=${b.elements} ${ee.txt} refusals new=${n.all} base=${b.all} ${kp.replace('§BLOCKS_KEPT ', '')}${num(kp, 'drawn_before') ? '' : ' (VACUOUS: nothing drawn from a saved mesh)'} → ${ok ? 'PASS' : 'FAIL'}`);
    if (!ok) fails.push('F4_' + nm);
  }

  // ── F5: the instrument (built from the same patched tree) gives the school the same BodySource histogram as the NEW rvt-ifc
  if (!fs.existsSync(VAULT_NEW) || sN.error) { log('§W_RVT_BLOCKS_F5 INCONCLUSIVE no instrument binary or no school run'); inconclusive.push('F5'); }
  else {
    const vi = path.join(WORK, 'school_vault.ifc');
    if (!(E.RVT_REUSE && fs.existsSync(vi))) {
      const port = await new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
      const v = cp.spawn(CAP[0], CAP.slice(1).concat([VAULT_NEW, '--port', String(port)]), { stdio: ['ignore', 'pipe', 'pipe'] });
      let up = false; v.stdout.on('data', b => { if (String(b).includes('§VAULT_LISTEN')) up = true; });
      for (let i = 0; i < 100 && !up; i++) await new Promise(r => setTimeout(r, 100));
      if (up) sh('curl', ['-sS', '--max-time', '1200', '-H', 'Origin: http://localhost', '-X', 'POST', '-T', SCH, '-o', vi, `http://127.0.0.1:${port}/v1/convert`]);
      v.kill();
    }
    const bs = t => (/bodysource=(.*)$/m.exec(t) || [])[1] || '';
    const hv = fs.existsSync(vi) ? sh('python3', [HIST, 'hist', vi]).stdout : '', hn = sh('python3', [HIST, 'hist', sN.ifc]).stdout;
    const f5 = !!bs(hv) && bs(hv) === bs(hn); judged.push('F5');
    log(`§W_RVT_BLOCKS_F5 instrument=${sha(VAULT_NEW).slice(0, 12)} school bodysource_histogram instrument==rvt-ifc_new → ${f5 ? 'PASS' : 'FAIL'} (${bs(hv).slice(0, 160) || 'no IFC from the instrument'})`); if (!f5) fails.push('F5');
  }

  // ── F2: (a) the vendored wasm is the recorded rebuild; (b) the page's open path waits for a free browser
  const PD = path.join(ROOT, 'tools/rvt-readers/patches'), W = path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt_bg.wasm'), recl = fs.readFileSync(path.join(PD, 'rvt_bg.wasm.sha256'), 'utf8').trim();
  const rec = recl.split(/\s+/)[0], recP = (/patches=(\w+)/.exec(recl) || [])[1] || 'none';
  const pset = crypto.createHash('sha256').update(Buffer.concat(fs.readdirSync(PD).filter(n => /^rvt-rs-.*\.patch$/.test(n)).sort().map(n => fs.readFileSync(path.join(PD, n))))).digest('hex').slice(0, 16);
  const f2a = sha(W) === rec && recP === pset; judged.push('F2a');   // the wasm is the recorded build AND that build was made from TODAY's patch set
  log(`§W_RVT_BLOCKS_F2a vendored_wasm sha256_matches_record=${sha(W) === rec} built_from_patches=${recP} current_patches=${pset} → ${f2a ? 'PASS' : 'FAIL (the wasm was not rebuilt from these patches)'}`); if (!f2a) fails.push('F2a');
  if (E.F2B !== '1') { log('§W_RVT_BLOCKS_F2b INCONCLUSIVE browser leg not run (F2B=1 when the owner\'s Chrome is free: no headless browser while he works)'); inconclusive.push('F2b'); }
  else {
    const nat = path.join(WORK, 'sample0_new.ifc'), r = sh('node', [path.join(__dirname, 'witness_rvt_open.js')], { env: Object.assign({}, E, { RVT_SMALL: SAMPLES[0], NATIVE_IFC: nat, RVT_LOG: path.join(WORK, 'witness_rvt_open.log') }), timeout: 900e3 });
    const par = (r.stdout.match(/§W_RVT_OPEN_C_PARITY[^\n]*/) || [''])[0]; judged.push('F2b');
    log(`§W_RVT_BLOCKS_F2b tab vs new native: ${par.replace(/^§W_RVT_OPEN_C_PARITY /, '') || 'NO PARITY LINE'} → ${/EQUAL/.test(par) ? 'PASS' : 'FAIL'}`); if (!/EQUAL/.test(par)) fails.push('F2b');
  }

  // F1a, F1b and both F3 are the claim: without them the run judged the guards around it, not the fix (INCONCLUSIVE, never PASS)
  const core = ['F1a', 'F1b', 'F3_arch', 'F3_school'].every(k => judged.includes(k));
  const v = fails.length ? 'FAIL ' + fails.join(',') : (!core ? 'INCONCLUSIVE (F1/F3 not judged)' : (inconclusive.length ? 'PASS (partial; INCONCLUSIVE: ' + inconclusive.join(',') + ')' : 'PASS'));
  log(`§W_RVT_BLOCKS verdict=${v} judged=${judged.join(',')}`); process.exit(fails.length ? 1 : (core ? 0 : 2));
})().catch(e => { log('§W_RVT_BLOCKS verdict=FAIL harness ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
