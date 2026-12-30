#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-NWD-R4. SCOPE: bim-ootb prompts/NWD_PRIOR_ART.md §NWD-R4. Read the log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: can we read the 4D schedule Navisworks stored in a real coordination .nwd, task by task, and link each task to the model
// elements it drives — from the file's bytes only (NwcIO for the container + node table)?
//   N1 NO-NETWORK  — every NwcIO-based run (stream dump, node table) printed §RVTIO_NONET verdict=PASS with socket=0.
//   N2 DECODE      — tasks > 0 and the strict decoder consumes the stream exactly. RED: stream cut to half / by one byte -> REFUSED.
//   N3 DATES       — each date in 2015..2035 and start <= end, per pair; evidence for the two INFERRED labels. RED: structural flips
//                    (tag word, string length) -> REFUSED; a seeded single-byte-flip campaign is REPORTED (refused vs accepted), not asserted.
//   N4 HIERARCHY   — pre-order child counts form ONE tree (parents exist, no cycle, counts agree). RED: a child count + 1 -> REFUSED.
//   N5 ATTACHMENT  — share of tasks with an attachment; of attachment paths, the share resolving to exactly one selection set; of set item ids, the
//                    share that are valid node ids; share of attachments reaching >= 1 element (GUID) and >= 1 Revit Element ID.
//                    RED: a path altered by one character -> unresolved.
// usage: NWD_FILE=<x.nwd> [OUT=<private dir, default ~/.cache/rvt_bridge/runs/nwd_r4>] [NWD_R4_REUSE=1 to skip the NwcIO runs] node witness_nwd_r4.js
// Private values (names, dates, ids) are written ONLY under OUT (tasks.tsv, summary.json carries counts). Every line of THIS log carries counts only.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const M = require('./nwd_timeliner.js');
const OUT = process.env.OUT || path.join(os.homedir(), '.cache/rvt_bridge/runs/nwd_r4');
const say = s => console.log(s);
let fail = 0, inc = 0, judged = 0;
const check = (id, issue, ok, d) => { if (ok === null) { inc++; say(`INCONCLUSIVE ${id} | ${issue} | ${d}`); return; } judged++; if (!ok) fail++; say(`${ok ? 'PASS' : 'FAIL'} ${id} | ${issue} | ${d}`); };
const t0 = Date.now();

// ---- run the NwcIO tools (N1) -----------------------------------------------------------------------------------------------------------
let runInfo = null;
if (process.env.NWD_R4_REUSE !== '1') {
  let file = process.env.NWD_FILE;
  if (!file) { const f = cp.spawnSync('bash', ['-c', 'find ~/Downloads -maxdepth 2 -iname "*.nwd" -newermt 2026-12-20 | head -1'], { encoding: 'utf8' }).stdout.trim(); file = f; }
  if (!file || !fs.existsSync(file)) { say('§W_NWD_R4_VERDICT INCONCLUSIVE reason=no_nwd_file'); process.exit(2); }
  const r = cp.spawnSync('bash', [path.join(__dirname, 'dump_streams', 'run.sh')], { env: { ...process.env, NWD_FILE: file, OUT }, encoding: 'utf8' });
  if (r.status !== 0) { say(`§W_NWD_R4_VERDICT FAIL reason=run_sh_exit_${r.status}`); process.exit(1); }
}
const tail = n => { try { return fs.readFileSync(path.join(OUT, n), 'utf8'); } catch { return ''; } };
const nonet = ['dump', 'tree'].map(n => { const e = tail(n + '.err'); const l = e.split('\n').find(x => x.startsWith('§RVTIO_NONET')) || ''; const rss = (/Maximum resident set size \(kbytes\): (\d+)/.exec(e) || [])[1]; const el = (/Elapsed \(wall clock\) time \(h:mm:ss or m:ss\): ([0-9:.]+)/.exec(e) || [])[1];
  return { n, pass: /verdict=PASS/.test(l) && /socket=0/.test(l), sockets: (/socket=(\d+)/.exec(l) || [])[1], rss_mb: rss ? Math.round(rss / 1024) : null, wall: el }; });
check('N1 NO-NETWORK', 'every NwcIO run (stream dump, node table) made zero sockets', nonet.every(x => x.pass) && nonet.every(x => x.sockets === '0'), nonet.map(x => `${x.n}:sockets=${x.sockets} wall=${x.wall} peak_rss_mb=${x.rss_mb}`).join(' '));

// ---- decode (N2) -------------------------------------------------------------------------------------------------------------------------
const S = n => fs.readFileSync(path.join(OUT, 'streams', n + '.bin'));
let tl = null, sets = null, sim = null, durn = null, tlBuf, decodeMs;
try { tlBuf = S('LcTlTimelinerElement'); const t1 = Date.now(); tl = M.decodeTimeliner(tlBuf); decodeMs = Date.now() - t1; sets = M.decodeSelectionSets(S('LcOpSelectionSetsElement')); sim = M.decodeSimulateTime(S('LcTlSimulateTimeElement')); durn = M.decodeSimulateDuration(S('LcTlSimulateDurationElement')); }
catch (e) { say(`FAIL N2 DECODE | decoder refused the real stream | ${e.message}`); fail++; judged++; }
const refuses = (fn) => { try { fn(); return false; } catch (e) { return e instanceof M.NwdError || e instanceof RangeError; } };
if (tl) {
  const unk = tl.tasks.reduce((a, t) => a + t.unknown.length, 0);
  check('N2 DECODE', 'tasks decoded > 0 and the stream is consumed exactly (no unread byte, no unknown nonzero word in a zero slot)', tl.tasks.length > 0 ? (unk === 0) : null,
    `tasks=${tl.tasks.length} appearances=${tl.appearances.length} task_types=${tl.task_types.length} data_sources=${tl.data_sources.length} data_source_fields=${tl.data_sources[0].fields.length} stream_bytes=${tlBuf.length} unknown_nonzero_words=${unk} decode_ms=${decodeMs}`);
  const half = tlBuf.subarray(0, tlBuf.length >> 1), minus1 = tlBuf.subarray(0, tlBuf.length - 1), tail4 = Buffer.concat([tlBuf, Buffer.from([0, 0, 0, 0])]);
  check('N2-RED cut', 'the stream cut to half, cut by one byte, or given 4 extra bytes is REFUSED (a diagnostic with an offset), never a silent success', refuses(() => M.decodeTimeliner(half)) && refuses(() => M.decodeTimeliner(minus1)) && refuses(() => M.decodeTimeliner(tail4)), 'cases=3');
  const sh = sets.nodes.length; check('N2 SELSETS', 'LcOpSelectionSetsElement decodes and is consumed exactly', sh > 0 ? true : null, `nodes=${sh} folders=${sets.nodes.filter(n => n.kind === 4).length} sets=${sets.nodes.filter(n => n.kind === 5).length} items=${sets.nodes.reduce((a, n) => a + (n.items ? n.items.length : 0), 0)}`);
  check('N2 SIMULATE', 'LcTlSimulateTimeElement (8 bytes) and LcTlSimulateDurationElement (176 bytes) decode and are consumed exactly', sim && durn ? true : null, `sim_time_valid=${sim.time !== null} duration_start_valid=${durn.start !== null} duration_end_valid=${durn.end !== null} overlay_text_len=${durn.overlay_text.length}`);

  // ---- N3 dates ------------------------------------------------------------------------------------------------------------------------
  const LO = Date.UTC(2015, 0, 1) / 1000, HI = Date.UTC(2036, 0, 1) / 1000, inWin = v => v === null || (v >= LO && v < HI);
  const P = (k) => { let nn = 0, v = 0, sOnly = 0, eOnly = 0, bothNull = 0, out = 0, order = 0; for (const t of tl.tasks) { const { start: a, end: b } = t[k]; if (a === null && b === null) bothNull++; else if (b === null) sOnly++; else if (a === null) eOnly++; else v++; if (!inWin(a) || !inWin(b)) out++; if (a !== null && b !== null && a > b) order++; } return { both: v, start_only: sOnly, end_only: eOnly, both_null: bothNull, out_of_window: out, start_after_end: order }; };
  const p1 = P('date_pair_1'), p2 = P('date_pair_2');
  const simOk = inWin(sim.time) && inWin(durn.start) && inWin(durn.end) && (durn.start === null || durn.end === null || durn.start <= durn.end);
  check('N3 DATES', 'dates parse into 2015..2035 and start <= end, both pairs, simulation time and interval', (p1.both + p2.both) > 0 ? (p1.out_of_window === 0 && p2.out_of_window === 0 && p1.start_after_end === 0 && p2.start_after_end === 0 && simOk) : null,
    `pair1{both=${p1.both} start_only=${p1.start_only} end_only=${p1.end_only} null=${p1.both_null} out=${p1.out_of_window} start>end=${p1.start_after_end}} pair2{both=${p2.both} start_only=${p2.start_only} end_only=${p2.end_only} null=${p2.both_null} out=${p2.out_of_window} start>end=${p2.start_after_end}} sim_ok=${simOk}`);
  // evidence for the INFERRED labels (pair 1 = actual, pair 2 = planned)
  const hhmm = v => { const d = new Date(v * 1000); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  let p2_0800 = 0, p2_1700 = 0, p1_odd = 0, p1_n = 0;
  for (const t of tl.tasks) { const a = t.date_pair_2; if (a.start !== null && hhmm(a.start) === 480) p2_0800++; if (a.end !== null && hhmm(a.end) === 1020) p2_1700++; const b = t.date_pair_1; for (const v of [b.start, b.end]) if (v !== null) { p1_n++; if (v % 3600 !== 0) p1_odd++; } }
  const n = tl.tasks.length;
  say(`§N3_INFERRED labels pair1=actual pair2=planned | pair2 valid on ${p2.both}/${n} tasks (pair1 on ${p1.both + p1.start_only + p1.end_only}/${n}); pair2 starts at 08:00 on ${p2_0800}, ends at 17:00 on ${p2_1700}; pair1 values with a non-whole-hour clock ${p1_odd}/${p1_n}; pair1 start-only (in progress) ${p1.start_only}`);
  // roll-up: a summary task's pair should span its children (planned: all tasks; actual: where present). Evidence the pairs are real schedule dates.
  const kids = new Map(); for (const t of tl.tasks) if (t.parent >= 0) { if (!kids.has(t.parent)) kids.set(t.parent, []); kids.get(t.parent).push(t); }
  const roll = k => { let sum = 0, eq = 0, within = 0; for (const [pi, ks] of kids) { const par = tl.tasks[pi][k]; const st = ks.map(c => c[k].start).filter(v => v !== null), en = ks.map(c => c[k].end).filter(v => v !== null); if (!st.length || !en.length || par.start === null || par.end === null) continue; sum++; const mn = Math.min(...st), mx = Math.max(...en); if (par.start === mn && par.end === mx) eq++; if (par.start <= mn && par.end >= mx) within++; } return `summaries_judged=${sum} span_equals_children=${eq} span_covers_children=${within}`; };
  say(`§N3_ROLLUP planned(pair2): ${roll('date_pair_2')} | actual(pair1): ${roll('date_pair_1')}`);
  // RED: structural flips
  const flip = (off, bytes) => { const b = Buffer.from(tlBuf); for (let i = 0; i < bytes.length; i++) b[off + i] = bytes[i]; return b; };
  const t1 = tl.tasks[1];
  const redTag = refuses(() => M.decodeTimeliner(flip(tl.tasks[0].offset, [0x7f])));
  const redLen = refuses(() => M.decodeTimeliner(flip(t1.offset + 4, [0xff, 0xff, 0xff, 0x7f])));
  const redHead = refuses(() => M.decodeTimeliner(flip(0, [9])));
  check('N3-RED structural', 'a flipped task tag, a task-name length of 2^31-1, and a changed stream head word are each REFUSED', redTag && redLen && redHead, `tag=${redTag} name_len=${redLen} head=${redHead}`);
  // seeded single-byte flip campaign, reported not asserted
  let seed = 4; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let refused = 0, accepted = 0, acceptedChangedDate = 0; const K = 200;
  for (let i = 0; i < K; i++) { const off = Math.floor(rnd() * tlBuf.length), b = Buffer.from(tlBuf); b[off] ^= 0x40 | Math.floor(rnd() * 192); try { const d = M.decodeTimeliner(b); accepted++; if (JSON.stringify(d.tasks.map(t => [t.date_pair_1, t.date_pair_2])) !== JSON.stringify(tl.tasks.map(t => [t.date_pair_1, t.date_pair_2]))) acceptedChangedDate++; } catch (e) { if (e instanceof M.NwdError || e instanceof RangeError) refused++; else throw e; } }
  say(`§N3_FLIP_CAMPAIGN seeded=4 flips=${K} refused=${refused} accepted_silently=${accepted} of_which_changed_a_date=${acceptedChangedDate} | a flipped value byte (a date, an id, a name character) cannot be refused by structure: reported, not hidden`);

  // ---- N4 hierarchy --------------------------------------------------------------------------------------------------------------------
  const tc = M.treeCheck(tl.tasks);
  check('N4 HIERARCHY', 'pre-order child counts form one tree: one root, every parent exists before its child, child counts agree', n > 0 ? (tc.roots === 1 && tc.bad_parent === 0 && tc.child_count_mismatch === 0) : null, `roots=${tc.roots} bad_parent=${tc.bad_parent} child_count_mismatch=${tc.child_count_mismatch} max_depth=${tc.max_depth} leaves=${tl.tasks.filter(t => t.child_count === 0).length}`);
  const tk = tl.tasks.find(t => t.child_count > 0 && t.index > 0);
  check('N4-RED child count', 'one task\'s child count + 1 is REFUSED', refuses(() => M.decodeTimeliner(flip(tk.child_count_offset, [tk.child_count + 1]))), `case=1 count_was=${tk.child_count}`);

  // ---- N5 attachments ------------------------------------------------------------------------------------------------------------------
  const withAtt = tl.tasks.filter(t => t.attachments.length > 0), strs = withAtt.reduce((a, t) => a + t.attachments.length, 0);
  const paths = []; for (const t of withAtt) for (const a of t.attachments) for (const p of M.splitAttachment(a)) paths.push({ t: t.index, p });
  const res = paths.map(x => ({ ...x, hits: M.resolvePath(sets, x.p) }));
  const one = res.filter(x => x.hits.length === 1).length, amb = res.filter(x => x.hits.length > 1).length, miss = res.filter(x => x.hits.length === 0).length;
  const uniq = new Set(paths.map(x => x.p)).size;
  const multi = withAtt.filter(t => t.attachments.some(a => a.includes(';'))).length;
  say(`§N5_ATTACH tasks=${n} with_attachment=${withAtt.length} (${(100 * withAtt.length / n).toFixed(1)}%) attachment_strings=${strs} strings_with_several_paths=${multi} paths=${paths.length} unique_paths=${uniq} resolved_one_set=${one} ambiguous=${amb} unresolved=${miss}`);
  // node table (private) for item -> node -> subtree -> element
  const tsv = path.join(OUT, 'tree.tsv');
  let nodeStat = null, taskRows = null;
  if (fs.existsSync(tsv)) {
    const lines = fs.readFileSync(tsv, 'utf8').split('\n'); if (lines[lines.length - 1] === '') lines.pop(); const N = lines.length;
    const par = new Int32Array(N), isEl = new Uint8Array(N), eid = new Int32Array(N), size = new Int32Array(N).fill(1); let okOrder = true;
    for (let i = 0; i < N; i++) { const f = lines[i].split('\t'); if (+f[0] !== i) okOrder = false; par[i] = +f[1]; isEl[i] = +f[3]; eid[i] = f[4] ? +f[4] : 0; }
    for (let i = N - 1; i > 0; i--) size[par[i]] += size[i];
    const cEl = new Int32Array(N + 1), cEid = new Int32Array(N + 1); for (let i = 0; i < N; i++) { cEl[i + 1] = cEl[i] + isEl[i]; cEid[i + 1] = cEid[i] + (eid[i] ? 1 : 0); }
    nodeStat = { N, okOrder, elements: cEl[N], eids: cEid[N] };
    // item validity
    let items = 0, valid = 0, maxId = -1; for (const nd of sets.nodes) if (nd.items) for (const v of nd.items) { items++; if (v < N) valid++; if (v > maxId) maxId = v; }
    check('N5 ITEMS', 'every selection-set item id is a node id of the model tree (ids are the tree\'s pre-order index)', okOrder && items > 0 ? (valid === items) : null, `node_table=${N} items=${items} valid=${valid} max_item_id=${maxId} node_table_in_preorder=${okOrder}`);
    // per task: union of subtrees of all items of all resolved sets
    let tReachNode = 0, tReachEl = 0, tReachEid = 0, pathsResolved = 0, setsNoItems = 0; const setReach = new Map(); const rows = new Map();
    const reach = si => { if (setReach.has(si)) return setReach.get(si); const it = sets.nodes[si].items; if (it.length === 0) { setsNoItems++; } const seen = []; let nodes = 0, el = 0, ei = 0;
      for (const v of it) { if (v >= N) continue; nodes += size[v]; el += cEl[v + size[v]] - cEl[v]; ei += cEid[v + size[v]] - cEid[v]; seen.push(v); } const r = { items: it.length, nodes, el, ei }; setReach.set(si, r); return r; };
    for (const t of withAtt) { let nodes = 0, el = 0, ei = 0, np = 0, nr = 0; for (const a of t.attachments) for (const p of M.splitAttachment(a)) { np++; const h = M.resolvePath(sets, p); if (h.length === 1) { nr++; const r = reach(h[0]); nodes += r.nodes; el += r.el; ei += r.ei; } }
      pathsResolved += nr; if (nodes > 0) tReachNode++; if (el > 0) tReachEl++; if (ei > 0) tReachEid++; rows.set(t.index, { np, nr, nodes, el, ei }); }
    taskRows = rows;
    const share = x => withAtt.length ? (100 * x / withAtt.length).toFixed(1) + '%' : 'n/a';
    check('N5 ATTACH', 'tasks with an attachment: share whose paths resolve to one selection set each, and reach >= 1 element (GUID node) and >= 1 Revit Element ID', withAtt.length > 0 ? (tReachNode > 0) : null,
      `tasks_with_attachment=${withAtt.length} reach_nodes=${tReachNode} (${share(tReachNode)}) reach_element_guid=${tReachEl} (${share(tReachEl)}) reach_revit_element_id=${tReachEid} (${share(tReachEid)}) paths_resolved=${pathsResolved}/${paths.length} node_table_elements=${nodeStat.elements} node_table_revit_ids=${nodeStat.eids} sets_in_use=${setReach.size} sets_with_no_items=${setsNoItems}`);
  } else check('N5 ITEMS', 'node table present', null, 'tree.tsv missing');
  // RED: one character changed in a resolved path -> unresolved
  const ex = res.find(x => x.hits.length === 1);
  check('N5-RED path', 'a resolved path with one character changed no longer resolves', ex ? M.resolvePath(sets, ex.p.slice(0, -1) + (ex.p.endsWith('X') ? 'Y' : 'X')).length === 0 : null, 'case=1');

  // ---- private outputs (names, dates, ids) ---------------------------------------------------------------------------------------------
  const iso = v => v === null ? '' : new Date(v * 1000).toISOString().slice(0, 16);
  const hdr = ['index', 'parent', 'depth', 'unique_id', 'id', 'name', 'planned_start', 'planned_end', 'actual_start', 'actual_end', 'task_type', 'attach_paths', 'attach_resolved', 'reach_nodes', 'reach_element_guid_nodes', 'reach_revit_element_ids'];
  const out = [hdr.join('\t')];
  for (const t of tl.tasks) { const r = taskRows && taskRows.get(t.index); out.push([t.index, t.parent, t.depth, t.unique_id, t.id, (t.name || '').replace(/[\t\n]/g, ' '), iso(t.date_pair_2.start), iso(t.date_pair_2.end), iso(t.date_pair_1.start), iso(t.date_pair_1.end), t.task_type === null ? '' : t.task_type, r ? r.np : 0, r ? r.nr : 0, r ? r.nodes : '', r ? r.el : '', r ? r.ei : ''].join('\t')); }
  fs.writeFileSync(path.join(OUT, 'tasks.tsv'), out.join('\n') + '\n');
  const types = {}; for (const t of tl.tasks) { const k = t.task_type === null ? '(none)' : t.task_type === '' ? '(empty)' : t.task_type; types[k] = (types[k] || 0) + 1; }
  say(`§N2_TASK_TYPES defined=${tl.task_types.length} used=${Object.keys(types).length} counts=${JSON.stringify(Object.values(types).sort((a, b) => b - a))}`);
  const summary = { tasks: n, with_name: tl.tasks.filter(t => t.name).length, with_planned: p2.both + p2.start_only + p2.end_only, with_actual: p1.both + p1.start_only + p1.end_only, with_attachment: withAtt.length, paths: paths.length, resolved_one_set: one, unresolved: miss, ambiguous: amb, nodeStat, nonet };
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
}
const verdict = fail > 0 ? 'FAIL' : (inc > 0 || judged === 0) ? 'INCONCLUSIVE' : 'PASS';
say(`§W_NWD_R4_VERDICT ${verdict} judged=${judged} fail=${fail} inconclusive=${inc} seconds=${((Date.now() - t0) / 1000).toFixed(1)}`);
process.exitCode = verdict === 'PASS' ? 0 : verdict === 'FAIL' ? 1 : 2;
