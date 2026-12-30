#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-FLIP-DOORS. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-FLIP-SHIP. Read the § log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: rvt-rs 4980cbe refuses an element's whole saved mesh when its graphics hold a GFlipControl (a door / window's one-way flip
//   grip), so the element becomes a bounding-box block. We carried the fix as patch 0001 until 2026-12-22; upstream merged the same line
//   (rvt-rs #2373 / #2379) and our pin moved to that commit (§RVT-PIN-AC16C88): "patched" below = OUR CURRENT reader, "pinned" = the OLD
//   pin 4980cbe unpatched (the RED control; give it by VAULT_PIN / RVT_IFC_PIN). Is the fix
//   really in BOTH readers (the local instrument and the tab's wasm), is it right (door sizes vs Revit's own IFC), and does it break nothing?
//   F1  instrument (native reader) on the architecture file: doors within 5 cm of Revit's IFC (sorted local extents, by ElementId) >= 75 / 80,
//       and GFlipControl refusals = 0 (rvt-ifc --diagnostics of the SAME patched source tree)
//   F2  the tab's wasm: (a) vendored rvt_bg.wasm carries the patch: the bare literal "GFlipControl" occurs 1 time (the pinned build: 0 times) and
//       its sha256 is the one recorded in tools/rvt-readers/patches/ ; (b) the page's real .rvt open path (witness_rvt_open.js, headless, swiftshader)
//       on a public sample writes the same IFC entities as the patched native reader ; (c) the architecture file does NOT fit the tab (wasm32 4 GB):
//       the attempt in Node is logged, never the proof.
//   F3  RED: the unpatched pinned instrument must FAIL F1 (doors within 5 cm < 75, GFlipControl refusals > 0)
//   F4  no regression: IFC entity histogram + BodySource histogram patched == pinned for the structure / plumbing files and the public samples;
//       on the architecture file no element of the pinned reader is lost and only bodies move (saved_graphics_mesh up, the box sources down).
//       (Until §RVT-PIN-10A3C6AE the claim was "the product count is unchanged". Upstream now exports categories the old pin did not and gives
//       plumbing fixtures Revit's class, so the count differs by design: the claim is by ElementId, lost = 0; what is added is counted here and
//       judged one by one against Revit's own export by W-RVT-PIN-MOVE PM2. RED inside: one id taken out must read lost = 1.) Openings are
//       counted apart, never fewer than the pin's: patch 0004 writes one more, a door's hole in a second wall that Revit's own IFC has too
//       (each hole is judged by W-RVT-DOOR-HOLES, prompts/RVT_DOOR_HOLES.md)
// Private inputs by ENV path, never committed; counts only in the log; INCONCLUSIVE (exit 2) without them.
// usage: RVT_ARCH=… REVIT_IFC=… [RVT_STRUCT=… RVT_PLUMB=…] [VAULT_PATCHED=… VAULT_PIN=… RVT_IFC_PATCHED=… RVT_IFC_PIN=…] [RVT_WASM_PIN=<unpatched wasm>] node viewer/tests/witness_rvt_flip_doors.js
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), net = require('net'), crypto = require('crypto'), H = process.env.HOME, E = process.env;
const ROOT = path.join(__dirname, '..', '..'), WORK = E.RVT_WORK || path.join(H, '.cache/rvt_bridge/runs/flip_doors');
const LOG = E.RVT_LOG || path.join(WORK, 'witness_rvt_flip_doors.log');   // outside the repo: it holds private file names
fs.mkdirSync(WORK, { recursive: true });
const out = []; const log = s => { out.push(s); console.log(s); fs.writeFileSync(LOG, out.join('\n') + '\n'); };
const CAP = ['systemd-run', '--user', '--scope', '--quiet', '-p', 'MemoryMax=14G', '-p', 'MemorySwapMax=0', '--'];   // an uncapped reader OOM-killed the terminal once
const VP = E.VAULT_PATCHED || path.join(H, '.cache/rvt_bridge/vault-target/release/rvt-vault'), VN = E.VAULT_PIN || path.join(H, '.cache/rvt_bridge/vault-target-pin/release/rvt-vault');
const IP = E.RVT_IFC_PATCHED || path.join(H, '.cache/rvt_bridge/rvt-ifc-flip-target/release/rvt-ifc'), IN = E.RVT_IFC_PIN || path.join(H, '.cache/rvt_bridge/src/rvt-rs/target/release/rvt-ifc');
const PUB = path.join(H, '.cache/rvt_bridge/public/magnetar'), SAMPLES = ['2024_Core_Interior.rvt', 'Revit_IFC5_Einhoven.rvt'].map(n => path.join(PUB, n));
const PROBE = path.join(__dirname, 'witness_rvt_flip_doors_probe.py');
const fails = [], inconclusive = [], judged = [];
const sh = (cmd, args, o) => cp.spawnSync(cmd, args, Object.assign({ encoding: 'utf8', maxBuffer: 1 << 28 }, o || {}));
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const tag = f => crypto.createHash('md5').update(f).digest('hex').slice(0, 6);   // private names never reach the log: a tag does

// the instrument: start it, POST the file to /v1/convert, keep the IFC, stop it (one run per file, capped)
async function viaInstrument(bin, file, name) {
  const ifc = path.join(WORK, name + '.ifc'); if (E.RVT_REUSE && fs.existsSync(ifc)) return { ifc, secs: 0, reused: true };
  const port = await freePort(), t0 = Date.now();
  const v = cp.spawn(CAP[0], CAP.slice(1).concat([bin, '--port', String(port)]), { stdio: ['ignore', 'pipe', 'pipe'] });
  let up = false; v.stdout.on('data', b => { if (String(b).includes('§VAULT_LISTEN')) up = true; });
  for (let i = 0; i < 100 && !up; i++) await new Promise(r => setTimeout(r, 100));
  if (!up) { v.kill(); return { error: 'instrument did not listen' }; }
  const r = sh('curl', ['-sS', '--max-time', '2400', '-H', 'Origin: http://localhost', '-X', 'POST', '-T', file, '-o', ifc, '-w', '%{http_code}', `http://127.0.0.1:${port}/v1/convert`]);
  v.kill(); const code = (r.stdout || '').trim();
  return code === '200' ? { ifc, secs: (Date.now() - t0) / 1000 } : { error: `http ${code} ${String(r.stderr).slice(0, 120)}` };
}
// the reader's own refusal list (rvt-ifc --diagnostics), capped: how many saved meshes were refused, and how many by GFlipControl
function refusals(bin, file, name) {
  const js = path.join(WORK, name + '.diag.json'); if (!(E.RVT_REUSE && fs.existsSync(js))) {
    const r = sh(CAP[0], CAP.slice(1).concat([bin, file, '--large-model', '-o', path.join(WORK, name + '.rvtifc.ifc'), '--diagnostics', js]));
    if (!fs.existsSync(js)) return { error: String(r.stderr).slice(0, 200) };
  }
  const j = JSON.parse(fs.readFileSync(js, 'utf8')), m = (j.exported || {}).saved_mesh_refusals || {};
  let all = 0, flip = 0; for (const k of Object.keys(m)) { all += m[k]; if (k.includes('GFlipControl')) flip += m[k]; }
  try { fs.unlinkSync(path.join(WORK, name + '.rvtifc.ifc')); } catch (e) { /* kept only for the sidecar */ }
  return { all, flip, elements: (j.exported || {}).building_elements, bbox: (j.exported || {}).bounding_box_bodies };
}
const hist = f => { const r = sh('python3', [PROBE, 'hist', f]); const l = r.stdout.split('\n'); return { line: l[0], ent: l[1] || '' }; };
const bodyOf = line => (/bodysource=(.*)$/.exec(line) || [])[1] || '';
const sourceCount = (line, key) => +((new RegExp("'" + key + "', (\\d+)").exec(bodyOf(line))) || [0, 0])[1];

(async () => {
  const ARCH = E.RVT_ARCH, REV = E.REVIT_IFC;
  if (!ARCH || !REV || !fs.existsSync(ARCH) || !fs.existsSync(REV) || !fs.existsSync(VP) || !fs.existsSync(VN)) {
    log(`§W_RVT_FLIP_DOORS verdict=INCONCLUSIVE reason=missing input (RVT_ARCH, REVIT_IFC, the patched and the pinned instrument) — nothing was judged`); process.exit(2);
  }
  log(`§W_RVT_FLIP_DOORS_INPUT arch_mb=${(fs.statSync(ARCH).size / 1048576).toFixed(0)} patched_instrument=${sha(VP).slice(0, 12)} pinned_instrument=${sha(VN).slice(0, 12)}`);

  // ── F1 + F3: the architecture file through the patched and the pinned instrument; the doors against Revit's own IFC
  const A = await viaInstrument(VP, ARCH, 'arch_patched'), B = await viaInstrument(VN, ARCH, 'arch_pinned');
  if (A.error || B.error) { log(`§W_RVT_FLIP_DOORS_F1 INCONCLUSIVE instrument: patched=${A.error || 'ok'} pinned=${B.error || 'ok'}`); inconclusive.push('F1/F3'); }
  else {
    log(`§W_RVT_FLIP_DOORS_RUN patched_secs=${A.secs.toFixed(0)} pinned_secs=${B.secs.toFixed(0)}`);
    const pr = sh('python3', [PROBE, 'doors', REV, A.ifc, B.ifc]); const L = pr.stdout.split('\n');
    const rv = L.find(l => l.startsWith('§FLIP_REVIT_DOORS')) || '', dl = L.filter(l => l.startsWith('§FLIP_DOORS'));
    log('  ' + rv); dl.forEach(l => log('  ' + l.replace(/file=\S+/, 'file=' + (l.includes('arch_patched') ? 'patched' : 'pinned'))));
    const num = (l, k) => +((new RegExp(k + '=(\\d+)').exec(l || '')) || [0, 0])[1];
    const jp = num(dl[0], 'judged'), okp = num(dl[0], 'within_0.05m'), jn = num(dl[1], 'judged'), okn = num(dl[1], 'within_0.05m');
    const rp = refusals(IP, ARCH, 'arch_patched'), rn = refusals(IN, ARCH, 'arch_pinned');
    if (rp.error || rn.error) log(`  §FLIP_REFUSALS INCONCLUSIVE ${rp.error || ''} ${rn.error || ''}`);
    else log(`  §FLIP_REFUSALS patched_total=${rp.all} patched_GFlipControl=${rp.flip} pinned_total=${rn.all} pinned_GFlipControl=${rn.flip} building_elements patched=${rp.elements} pinned=${rn.elements} bounding_box_bodies patched=${rp.bbox} pinned=${rn.bbox}`);
    if (!jp) { log('§W_RVT_FLIP_DOORS_F1 INCONCLUSIVE no door was judged (VACUOUS)'); inconclusive.push('F1'); }
    else {
      const f1 = okp >= 75 && !rp.error && rp.flip === 0; judged.push('F1');
      log(`§W_RVT_FLIP_DOORS_F1 doors_within_5cm=${okp}/${jp} (need >=75) GFlipControl_refusals=${rp.error ? '?' : rp.flip} → ${f1 ? 'PASS' : 'FAIL'}`); if (!f1) fails.push('F1');
      const f3 = okn < 75 && !rn.error && rn.flip > 0; judged.push('F3');
      log(`§W_RVT_FLIP_DOORS_F3_RED pinned doors_within_5cm=${okn}/${jn} GFlipControl_refusals=${rn.error ? '?' : rn.flip} → ${f3 ? 'RED AS EXPECTED (the unpatched reader fails F1)' : 'FAIL (the control does not fail: the witness cannot tell the patch)'}`); if (!f3) fails.push('F3');
    }
    // F4 architecture: products unchanged, bodies move
    const ha = hist(A.ifc), hb = hist(B.ifc), el = (rp.error || rn.error) ? [0, 1] : [rp.elements, rn.elements];
    log('  ' + ha.line.replace('§FLIP_HIST', '§FLIP_HIST_ARCH_PATCHED')); log('  ' + hb.line.replace('§FLIP_HIST', '§FLIP_HIST_ARCH_PINNED'));
    const opens = h => +((/'IFCOPENINGELEMENT', (\d+)/.exec(h.ent) || [0, 0])[1]), prod = h => +((/ products=(\d+)/.exec(h.line) || [])[1]) - opens(h), entA = +((/file_entities=(\d+)/.exec(ha.line) || [])[1]), entB = +((/file_entities=(\d+)/.exec(hb.line) || [])[1]);
    const sg = [sourceCount(ha.line, 'saved_graphics_mesh'), sourceCount(hb.line, 'saved_graphics_mesh')];
    const il = (sh('python3', [PROBE, 'ids', A.ifc, B.ifc]).stdout.split('\n').find(l => l.startsWith('§FLIP_IDS')) || ''), idn = k => +((new RegExp(' ' + k + '=(\\d+)').exec(il) || [0, -1])[1]);
    const f4a = idn('b') > 0 && idn('lost') === 0 && idn('red_one_id_removed_lost') === 1 && opens(ha) >= opens(hb) && opens(hb) > 0 && sg[0] > sg[1] && el[1] > 0 && el[0] >= el[1]; judged.push('F4_arch');
    log(`§W_RVT_FLIP_DOORS_F4_ARCH building_elements patched=${el[0]} pinned=${el[1]} element_ids_with_a_body patched=${idn('a')} pinned=${idn('b')} lost=${idn('lost')} added=${idn('added')} (added: judged against Revit by W-RVT-PIN-MOVE PM2) red_one_id_removed_lost=${idn('red_one_id_removed_lost')} products_of_the_old_class_list patched=${prod(ha)} pinned=${prod(hb)} openings patched=${opens(ha)} pinned=${opens(hb)} saved_graphics_bodies patched=${sg[0]} pinned=${sg[1]} (entities ${entA} vs ${entB}) → ${f4a ? 'PASS' : 'FAIL'}`); if (!f4a) fails.push('F4_arch');
  }

  // ── F4 other files: identical histograms patched vs pinned (the structure / plumbing files and the public samples hold no GFlipControl refusal)
  // Since the pin move the two readers differ by 15 upstream commits, not by one line: what changed on every other file is judged body by
  // body by W-RVT-PIN-MOVE (viewer/tests/witness_rvt_pin_move.py). The histogram claim runs only when asked (FLIP_F4_OTHERS=1).
  if (!E.FLIP_F4_OTHERS) log('§W_RVT_FLIP_DOORS_F4_others superseded_by=W-RVT-PIN-MOVE (PM2, PM3) not_run_here');
  const others = [['struct', E.RVT_STRUCT], ['plumb', E.RVT_PLUMB]].concat(SAMPLES.map((f, i) => ['sample' + i, f])).filter(x => E.FLIP_F4_OTHERS && x[1] && fs.existsSync(x[1]));
  for (const [nm, f] of others) {
    const p = await viaInstrument(VP, f, nm + '_patched'), n = await viaInstrument(VN, f, nm + '_pinned');
    if (p.error || n.error) { log(`§W_RVT_FLIP_DOORS_F4_${nm} INCONCLUSIVE ${p.error || n.error}`); inconclusive.push('F4_' + nm); continue; }
    const hp = hist(p.ifc), hn = hist(n.ifc); judged.push('F4_' + nm);
    const same = hp.line === hn.line && hp.ent === hn.ent, nEnt = +((/file_entities=(\d+)/.exec(hp.line) || [])[1]);
    log(`§W_RVT_FLIP_DOORS_F4_${nm} file=${tag(f)} entities=${nEnt} bodysource_and_entity_histograms patched==pinned → ${same ? 'PASS' : 'FAIL'}${nEnt ? '' : ' (VACUOUS: 0 entities)'}`);
    if (!same || !nEnt) fails.push('F4_' + nm);
  }

  // ── F2 (a): the vendored wasm carries the patch
  const W = path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt_bg.wasm'), wb = fs.readFileSync(W), bare = b => (b.toString('latin1').match(/(?<!Bi)GFlipControl/g) || []).length;
  const rec = fs.readFileSync(path.join(ROOT, 'tools/rvt-readers/patches/rvt_bg.wasm.sha256'), 'utf8').trim().split(/\s+/)[0];
  const f2a = bare(wb) === 1 && sha(W) === rec; judged.push('F2a');
  let ctl = ''; if (E.RVT_WASM_PIN && fs.existsSync(E.RVT_WASM_PIN)) { const c = bare(fs.readFileSync(E.RVT_WASM_PIN)); ctl = ` pinned_wasm_literal=${c} (RED ${c === 0 ? 'as expected' : 'NOT as expected'})`; if (c !== 0) fails.push('F2a_red'); } else ctl = ' pinned_wasm_literal=INCONCLUSIVE (no RVT_WASM_PIN)';
  log(`§W_RVT_FLIP_DOORS_F2a vendored_wasm bare_GFlipControl_literals=${bare(wb)} sha256_matches_record=${sha(W) === rec}${ctl} → ${f2a ? 'PASS' : 'FAIL'}`); if (!f2a) fails.push('F2a');
  // (b) the page's own .rvt open path on a public sample: the tab writes the same IFC as the patched native reader
  const nat = path.join(WORK, 'sample0_patched.ifc');
  if (fs.existsSync(nat) && fs.existsSync(SAMPLES[0])) {
    const r = sh('node', [path.join(__dirname, 'witness_rvt_open.js')], { env: Object.assign({}, E, { RVT_SMALL: SAMPLES[0], NATIVE_IFC: nat, RVT_LOG: path.join(WORK, 'witness_rvt_open.log') }), timeout: 900e3 });
    const par = (r.stdout.match(/§W_RVT_OPEN_C_PARITY[^\n]*/) || [''])[0]; judged.push('F2b');
    log(`§W_RVT_FLIP_DOORS_F2b tab (vendored wasm, the page's open path) vs patched native: ${par.replace(/^§W_RVT_OPEN_C_PARITY /, '') || 'NO PARITY LINE'} → ${/EQUAL/.test(par) ? 'PASS' : 'FAIL'}`); if (!/EQUAL/.test(par)) fails.push('F2b');
  } else { log('§W_RVT_FLIP_DOORS_F2b INCONCLUSIVE no patched native IFC of the public sample'); inconclusive.push('F2b'); }
  // (c) the architecture file in the tab's reader (Node, the SAME wasm): expected to hit the wasm32 ceiling; logged, never the proof
  if (E.F2_TRY_BIG) {
    const mjs = path.join(WORK, 'f2c.mjs');   // an ES module: rvt.js is one; the file is made here, run from the work folder
    fs.copyFileSync(path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt.js'), path.join(WORK, 'rvt_glue.mjs'));   // the shipped glue, as an .mjs so Node reads it as a module
    fs.writeFileSync(mjs, `import fs from 'node:fs'; import * as m from './rvt_glue.mjs';
m.initSync({ module: fs.readFileSync('${W}') });
try { const b = new Uint8Array(fs.readFileSync(process.argv[2])); m.openRvtBytesWithDiagnosticsMode(b, 'scaffold'); console.log('F2c READ_OK'); }
catch (e) { console.log('F2c REFUSED ' + String((e && e.message) || e).slice(0, 160)); }
`);
    const r = sh(CAP[0], CAP.slice(1).concat(['node', '--max-old-space-size=4096', mjs, ARCH]), { timeout: 900e3, cwd: WORK });
    log(`§W_RVT_FLIP_DOORS_F2c architecture file in the tab's wasm reader (Node): ${((r.stdout || '') + ' ' + (r.stderr || '')).replace(/\s+/g, ' ').trim().slice(0, 240) || 'exit ' + r.status} (the ceiling is wasm32, LargeRVT §2: not the proof)`);
  }

  // F1 and F3 are the claim: without them the run judged the guards around it, not the fix (INCONCLUSIVE, never PASS)
  const core = judged.includes('F1') && judged.includes('F3');
  const v = fails.length ? 'FAIL ' + fails.join(',') : (!core ? 'INCONCLUSIVE (F1/F3 not judged)' : (inconclusive.length ? 'PASS (partial; INCONCLUSIVE: ' + inconclusive.join(',') + ')' : 'PASS'));
  log(`§W_RVT_FLIP_DOORS verdict=${v} judged=${judged.join(',')}`); process.exit(fails.length ? 1 : (core ? 0 : 2));
})().catch(e => { log('§W_RVT_FLIP_DOORS verdict=FAIL harness ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
