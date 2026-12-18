#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-TIMELINER. SCOPE: bim-ootb prompts/RVT_LANE.md §RVT-TIMELINER. Read the log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: can our 4D schedule be handed to Navisworks Timeliner as its own exchange file, and does Timeliner (as NwcIO models it) then
// show every element in the SAME state as our Time Machine at the same date?
//   T1 WRITE    — every task and every element of the persisted run is written (or counted lossy: no node in the .nwc); our parseTimelinerXML reads
//                 back the same task ids and dates.
//   T2 NWCIO    — NwcIO's own serializer loads the file: same task count, attached nodes all exist in the .nwc, no warnings.
//   T3 STATES   — at N dates inside the run (never on a window boundary), NwcIO's GetNodeStateAt = ours (NotStarted / InProgress = frontier /
//                 Completed = placed: time_machine.js's rule, §I) on 100 % of the elements both hold.
//   RED-1       — one element's played window shifted +2 days → T3 < 100 %.    RED-2 — one task's nodes dropped → those read Completed in NwcIO → T3 < 100 %.
// Input = the PERSISTED run (scripts/cache_4d_run.js, PRIMAL LAW 5; never re-solved here). Played layer = the one the scrubber plays.
// usage: BLD=<name> BLD_DIR=<dir with <name>_extracted.db> NWC=<model.nwc|nwd> NWC_JSON=<NwcIO json of it> node viewer/tests/witness_rvt_timeliner.js > log 2>&1
// NwcIO runs through bim-compiler scripts/rvt_bridge/rvtio_nonet.sh (RVTIO_NONET), harness tools/nwd2db/tlsim (TLSIM). Counts only.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const FS = require(path.join(ROOT, 'viewer', 'foreign_schedule.js')), C4 = require(path.join(ROOT, 'scripts', 'cache_4d_run.js'));
const BLD = process.env.BLD, NWC = process.env.NWC, NWC_JSON = process.env.NWC_JSON;
const NONET = process.env.RVTIO_NONET || path.join(os.homedir(), '.cache/rvt_bridge/runs/nwd_r2/rvtio_nonet.sh');
const TLSIM = process.env.TLSIM || path.join(os.homedir(), '.cache/rvt_bridge/tlsim-bin/tlsim');
const OUT = process.env.OUTDIR || path.join(os.homedir(), '.cache/rvt_bridge/runs/tl', BLD || 'x');
let fail = 0, inconclusive = 0, judged = 0;
const say = s => console.log(s);
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } judged++; if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const C = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
const compress = u => { let n = BigInt('0x' + u.replace(/-/g, '')), s = ''; for (let i = 0; i < 22; i++) { s = C[Number(n % 64n)] + s; n /= 64n; } return s; };   // UUID → IFC GlobalId
const DAY = 86400000, P0 = Date.parse(C4.PROJECT_START + 'T00:00:00Z');
function sim(xml, nodesFile, dates, tag) {
  const xf = path.join(OUT, tag + '.xml'), tf = path.join(OUT, tag + '.tsv'); fs.writeFileSync(xf, xml);
  const env = Object.assign({}, process.env, { RVTIO_SRC: path.join(os.homedir(), '.cache/rvt_bridge/src/NwcIO'), RVTIO_PIN: '421d248', RVTIO_BIN: TLSIM, RVTIO_NONET_LOG: path.join(OUT, tag + '.trace'), TLSIM_NODES: nodesFile, DOTNET_ROOT: path.join(os.homedir(), '.dotnet') });
  const r = cp.spawnSync('bash', [NONET, NWC, xf, tf].concat(dates.map(d => new Date(d).toISOString())), { env, encoding: 'utf8', maxBuffer: 1 << 26 });
  const txt = (r.stdout || '') + (r.stderr || ''), st = new Map();
  if (fs.existsSync(tf)) for (const l of fs.readFileSync(tf, 'utf8').split('\n')) { if (!l) continue; const [d, n, s] = l.split('\t'); st.set(d + '|' + n, s); }
  return { txt, st, nonet: (/§RVTIO_NONET .*verdict=(\w+)/.exec(txt) || [])[1], load: (txt.split('\n').find(l => l.startsWith('§TLSIM_LOAD')) || '') };
}
(async () => {
  if (!BLD || !NWC || !NWC_JSON || !fs.existsSync(NWC) || !fs.existsSync(NWC_JSON)) { say('§W_RVT_TL_VERDICT INCONCLUSIVE reason=missing_inputs'); process.exitCode = 2; return; }
  fs.mkdirSync(OUT, { recursive: true });
  const run = C4.read(BLD); if (!run || !run.play) { say('§W_RVT_TL_VERDICT INCONCLUSIVE reason=no_persisted_run (run scripts/cache_4d_run.js ' + BLD + ')'); process.exitCode = 2; return; }
  const J = JSON.parse(fs.readFileSync(NWC_JSON, 'utf8')), nodeOfG = new Map();
  (function w(n) { if (n.guid && /^[0-9a-f-]{36}$/i.test(n.guid)) nodeOfG.set(compress(n.guid), n.id); (n.children || []).forEach(w); })(Array.isArray(J.sceneTree) ? { children: J.sceneTree } : J.sceneTree);
  const tasks = (run.tasks || []).map(t => ({ id: t.id, name: t.phase + ' · ' + t.storey, start: P0 + t.sDays * DAY, end: P0 + t.eDays * DAY, elements: (t.guids || []).filter(g => run.play[g]).map(g => ({ guid: g, start: run.play[g].s, end: run.play[g].e })) }));
  const els = tasks.flatMap(t => t.elements), withNode = els.filter(e => nodeOfG.has(e.guid));
  say(`§W_RVT_TL_INPUT bld=${BLD === 'PUBLIC' ? 'public_sample' : 'private'} run_elements=${run.els.length} tasks=${tasks.length} task_elements=${els.length} with_a_nwc_node=${withNode.length} nwc_nodes_with_guid=${nodeOfG.size} code=${run.codeKey || '-'}`);
  // T1
  const xml = FS.toTimelinerXML(tasks, { nodeOf: g => nodeOfG.has(g) ? nodeOfG.get(g) : null, name: 'BIM OOTB 4D' }), back = FS.parseTimelinerXML(xml);
  const okDates = back.length === tasks.length && back.every((b, i) => b.id === tasks[i].id && Date.parse(b.start) === tasks[i].start && Date.parse(b.end) === tasks[i].end);
  const kids = back.reduce((a, b) => a + b.children.length, 0);
  check('T1 WRITE', 'every task and element is written (or counted lossy) and our reader reads back the same ids and dates', okDates && kids === withNode.length, `tasks=${back.length}/${tasks.length} element_tasks=${kids} lossy_no_node=${els.length - withNode.length} bytes=${xml.length}`);
  // dates: 8 instants spread over the played run, nudged off every window boundary
  const bounds = new Set(); els.forEach(e => { bounds.add(e.start); bounds.add(e.end); });
  const lo = Math.min(...els.map(e => e.start)), hi = Math.max(...els.map(e => e.end));
  const dates = []; for (let k = 1; k <= 8; k++) { let d = Math.round(lo + (hi - lo) * k / 9); while (bounds.has(d)) d += 1; dates.push(d); }
  const nodesFile = path.join(OUT, 'nodes.txt'); fs.writeFileSync(nodesFile, withNode.map(e => nodeOfG.get(e.guid)).join('\n') + '\n');
  const ours = (e, d) => e.start <= d && e.end <= d ? 'Completed' : e.start <= d && d < e.end ? 'InProgress' : 'NotStarted';
  const agree = (S, list) => { let n = 0, eq = 0; for (const d of dates) { const ds = new Date(d).toISOString(); for (const e of list) { const s = S.st.get(ds + '|' + nodeOfG.get(e.guid)); if (s == null) continue; n++; if (s === ours(e, d)) eq++; } } return { n, eq }; };
  // T2 + T3
  const S = sim(xml, nodesFile, dates, 'main'); say('  nwcio: ' + S.load + ' nonet=' + S.nonet);
  const m = /tasks=(\d+) top=(\d+) attached_nodes=(\d+) nodes_in_model=(\d+) attached_missing=(\d+) warnings=(\d+)/.exec(S.load) || [];
  check('T2 NWCIO', 'NwcIO\'s own serializer loads our file: same task count, every attached node exists in the .nwc, no warnings, no network', S.nonet === 'PASS' && +m[2] === tasks.length && +m[1] === tasks.length + kids && +m[5] === 0 && +m[6] === 0,
    `top=${m[2]} all=${m[1]} attached=${m[3]} missing=${m[5]} warnings=${m[6]} nonet=${S.nonet}`);
  const A = agree(S, withNode), per = dates.map(d => { const c = { NotStarted: 0, InProgress: 0, Completed: 0 }; withNode.forEach(e => c[ours(e, d)]++); return c.NotStarted + '/' + c.InProgress + '/' + c.Completed; });
  check('T3 STATES', 'at 8 dates NwcIO\'s per-element state = our Time Machine\'s on every element both hold', A.n ? A.eq === A.n && A.n === dates.length * withNode.length : null, `agree=${A.eq}/${A.n} (elements ${withNode.length} x dates ${dates.length}) ours_not/in/done_per_date=${per.join(' ')}`);
  // RED-1: one element whose state flips within +2 days of some date
  const pick = withNode.find(e => dates.some(d => ours(e, d) !== ours({ start: e.start + 2 * DAY, end: e.end + 2 * DAY }, d)));
  if (!pick) check('RED-1 SHIFT', 'a shifted window must break T3', null, 'no element whose state a +2 day shift would change');
  else { const t2 = tasks.map(t => Object.assign({}, t, { elements: t.elements.map(e => e === pick ? { guid: e.guid, start: e.start + 2 * DAY, end: e.end + 2 * DAY } : e) }));
    const R1 = agree(sim(FS.toTimelinerXML(t2, { nodeOf: g => nodeOfG.has(g) ? nodeOfG.get(g) : null }), nodesFile, dates, 'red1'), withNode);
    check('RED-1 SHIFT', 'one element shifted +2 days: the agreement must drop', R1.eq < R1.n, `agree=${R1.eq}/${R1.n}`); }
  // RED-2: drop one task's nodes (a task that has at least one element NOT completed at some date)
  const tDrop = tasks.find(t => t.elements.some(e => nodeOfG.has(e.guid) && dates.some(d => ours(e, d) !== 'Completed')));
  if (!tDrop) check('RED-2 DROP', 'a dropped element set must break T3', null, 'no task to drop');
  else { const R2 = agree(sim(FS.toTimelinerXML(tasks, { nodeOf: g => (nodeOfG.has(g) && !tDrop.elements.some(e => e.guid === g)) ? nodeOfG.get(g) : null }), nodesFile, dates, 'red2'), withNode);
    check('RED-2 DROP', 'one task\'s element set dropped: NwcIO reads them Completed, the agreement must drop', R2.eq < R2.n, `agree=${R2.eq}/${R2.n} dropped_elements=${tDrop.elements.length}`); }
  say(`§W_RVT_TL_VERDICT ${fail ? 'FAIL' : inconclusive ? 'PASS_WITH_INCONCLUSIVE' : 'PASS'} judged=${judged} fail=${fail} inconclusive=${inconclusive}`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { say('§W_RVT_TL_ERROR ' + (e && e.stack || e)); process.exitCode = 2; });
