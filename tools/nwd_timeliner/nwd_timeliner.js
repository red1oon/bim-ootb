// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-NWD-R4. SCOPE: bim-ootb prompts/NWD_PRIOR_ART.md §NWD-R4. Read the log after EVERY run; exit 0 is not evidence.
// A native Navisworks TimeLiner (4D schedule) decoder, written from the BYTES of one owned .nwd (owner 2026-12-20: "You may write the decoder
// as you are working on the file not any SDK"). No SDK, no API, no Navisworks, no disassembly. Inputs: the decompressed container streams that
// tools/nwd_timeliner/dump_streams writes with NwcIO (MIT, IOExtend / mahach666): LcTlTimelinerElement, LcTlSimulateDurationElement,
// LcTlSimulateTimeElement, LcOpSelectionSetsElement, and the node table.
// Conventions (little-endian) are the object-stream conventions NwcIO documents: i64/f64 aligned to 8 from the stream start, strings
// [len][bytes][zero pad to 4], len -1 = null string.  STRICT: any structural violation throws NwdError with the byte offset; there is no fallback.
// Field names are ours. A field whose meaning the bytes do not show is `unknown_<offset>` with its raw value. Labels that are INFERENCES are
// listed in INFERRED below with the evidence the witness measures.
'use strict';

class NwdError extends Error { constructor(msg, off) { super(`${msg} @0x${off.toString(16)}`); this.offset = off; } }

const I64_NULL = -(2n ** 63n);          // a date slot holding INT64_MIN is "no date"
const TAG = { DATASOURCE: 60, TASK: 61, TASKTYPE: 62, APPEARANCE: 63, CONFIG: 64 };

// Labels that are inference, not read from a field name in the file. Witness N3 prints the evidence for each.
const INFERRED = {
  'task.date_pair_1': 'actual start / actual end (null on most tasks, start-only on in-progress tasks, clock times with minutes)',
  'task.date_pair_2': 'planned start / planned end (valid on every task, 08:00 / 17:00 working-day pattern, summary spans its children)',
};

class Rd {
  constructor(buf, name) { this.b = buf; this.p = 0; this.name = name; this.unknown = []; }
  fail(msg) { throw new NwdError(`${this.name}: ${msg}`, this.p); }
  need(n) { if (n < 0 || this.p + n > this.b.length) this.fail(`read of ${n} bytes passes the end (${this.b.length})`); }
  i32() { this.need(4); const v = this.b.readInt32LE(this.p); this.p += 4; return v; }
  u32() { this.need(4); const v = this.b.readUInt32LE(this.p); this.p += 4; return v; }
  align8() { if (this.p % 8 === 4) { this.need(4); if (this.b.readInt32LE(this.p) !== 0) this.fail('alignment pad is not zero'); this.p += 4; } }
  i64() { this.align8(); this.need(8); const v = this.b.readBigInt64LE(this.p); this.p += 8; return v; }
  f64() { this.align8(); this.need(8); const v = this.b.readDoubleLE(this.p); this.p += 8; return v; }
  str() {
    const n = this.i32(); if (n === -1) return null;
    if (n < 0) this.fail(`string length ${n} is negative`);
    const padded = (n + 3) & ~3; this.need(padded);
    for (let i = n; i < padded; i++) if (this.b[this.p + i] !== 0) this.fail('string pad is not zero');
    const s = this.b.toString('utf8', this.p, this.p + n);
    if (Buffer.from(s, 'utf8').compare(this.b, this.p, this.p + n) !== 0) this.fail('string is not valid UTF-8');
    this.p += padded; return s;
  }
  // a word the layout expects to be `expect`; a different value is kept as unknown_<offset> (never silently dropped)
  word(expect) { const off = this.p, v = this.i32(); if (v !== expect) this.unknown.push({ name: `unknown_${off}`, value: v }); return v; }
  words(n, expect) { for (let i = 0; i < n; i++) this.word(expect); }
  expectWord(v, what) { const off = this.p, g = this.i32(); if (g !== v) { this.p = off; this.fail(`${what}: expected ${v}, found ${g}`); } }
  atEnd() { return this.p === this.b.length; }
}

const date = v => v === I64_NULL ? null : Number(v);   // unix seconds, UTC

// ---- LcTlSimulateTimeElement: one i64 -----------------------------------------------------------------------------------------------------
function decodeSimulateTime(buf) {
  const r = new Rd(buf, 'LcTlSimulateTimeElement');
  const t = r.i64(); if (!r.atEnd()) r.fail('bytes remain');
  return { time: date(t), offset: 0 };
}

// ---- LcTlSimulateDurationElement ----------------------------------------------------------------------------------------------------------
function decodeSimulateDuration(buf) {
  const r = new Rd(buf, 'LcTlSimulateDurationElement');
  const o = {};
  o.unknown_0 = r.i32(); r.word(0);                // 100, 0
  o.unknown_8 = r.i32(); r.word(0); o.unknown_16 = r.i32(); r.word(0);
  o.unknown_24 = r.i32(); o.unknown_28 = r.i32();
  o.overlay_text = r.str();                        // the on-screen text template ($DAY, $WEEK, $COLOR_* legend)
  o.unknown_after_text = [r.i32(), r.i32(), r.i32()];
  o.font = r.str(); o.font_size = r.i32(); o.font_weight = r.i32();
  o.start = date(r.i64()); o.end = date(r.i64());   // the simulation interval (pre-aligned i64 pair)
  o.unknown_tail = [r.i32(), r.i32(), r.i32(), r.i32(), r.i32(), r.i32()];
  if (!r.atEnd()) r.fail('bytes remain');
  o.unknown_nonzero = r.unknown; return o;
}

// ---- LcTlTimelinerElement -----------------------------------------------------------------------------------------------------------------
function listHeader(r, what) {                      // [4][-1][6 zero words][count]
  r.expectWord(4, `${what} list head`); r.expectWord(-1, `${what} list head`); r.words(6, 0); const n = r.i32();
  if (n < 0 || n > 1e6) r.fail(`${what} count ${n} implausible`); return n;
}

function readAppearance(r) {
  r.expectWord(TAG.APPEARANCE, 'appearance tag');
  const name = r.str(); const d = []; for (let i = 0; i < 7; i++) d.push(r.f64());
  return { name, doubles: d };                      // d[3..5] read as r,g,b on White/Grey/Red/Green (1,1,1 / .75 / 1,0,0 / 0,1,0): inference, not labelled
}

function readTaskType(r) {
  r.expectWord(TAG.TASKTYPE, 'task type tag');
  const name = r.str(); r.words(6, 0);
  const slots = []; for (let i = 0; i < 5; i++) { const mode = r.i32(); const s = r.str(); slots.push({ mode, name: s }); }
  return { name, slots };                           // 5 (mode, appearance-name|null) slots; mode meaning not labelled
}

function readDataSource(r) {
  r.expectWord(TAG.DATASOURCE, 'data source tag');
  const o = { name: r.str() }; r.words(6, 0);
  o.loader = r.str(); o.display = r.str(); o.unknown_i64 = { offset: r.p, value: Number(r.i64()) }; o.import_time = date(r.i64()); o.source_path = r.str();
  const n = r.i32(); if (n < 0 || n > 10000) r.fail(`field count ${n} implausible`);
  o.fields = []; for (let i = 0; i < n; i++) o.fields.push({ internal: r.str(), display: r.str() });
  r.words(4, 0);
  o.mapped_columns = []; for (let i = 0; i < 4; i++) o.mapped_columns.push({ internal: r.str(), display: r.str() });
  o.unknown_after_columns = r.i32();               // 10 in the one file seen
  r.words(28, 0);
  return o;
}

// One task; children follow its child count (pre-order). Fixed shape measured on 5,557 tasks of one file.
function readTask(r, ctx, parent, depth) {
  const off = r.p; r.unknown = []; r.expectWord(TAG.TASK, 'task tag');
  const t = { index: ctx.tasks.length, parent, depth, offset: off, unknown: [] };
  ctx.tasks.push(t);
  t.name = r.str(); if (t.name === null) r.fail('task name is null');
  r.words(6, 0);
  t.unknown_flag = r.i32(); t.unknown_flag_offset = r.p - 4;                    // 1 on 5,543 tasks, 0 on 14: meaning not shown by the bytes
  t.unique_id = r.str(); t.id = r.str();                                        // MS Project "Unique ID" / "ID", stored as text
  t.date_pair_1 = { start: date(r.i64()), end: date(r.i64()) };                 // INFERRED actual
  t.flags_1 = [r.i32(), r.i32(), r.i32(), r.i32()];                             // [1, start valid, end valid, 0]
  t.date_pair_2 = { start: date(r.i64()), end: date(r.i64()) };                 // INFERRED planned
  t.flags_2 = [r.i32(), r.i32(), r.i32()];                                      // [1,1,1] on every task
  t.task_type = r.str();                                                        // -1 -> null (no type), len 0 -> ''
  t.data_source = r.str();
  t.unknown_x0 = r.i32();
  const na = r.i32(); if (na < 0 || na > 1000) r.fail(`attachment count ${na} implausible`);
  t.attachments = []; for (let i = 0; i < na; i++) t.attachments.push(r.str());
  r.words(3, 0);
  for (let i = 0; i < 4; i++) r.expectWord(-1, 'task trailer');
  // zero run of unknown fields, then the child count; the next word is the next task tag (or the end of the list)
  const z0 = r.p; let q = r.p, cc = null;
  for (;;) {
    r.need(4); const w = r.b.readInt32LE(q);
    if (w !== 0) { cc = w; q += 4; break; }
    if (q + 8 <= r.b.length && (r.b.readInt32LE(q + 4) === TAG.TASK || r.b.readInt32LE(q + 4) === TAG.CONFIG)) { cc = 0; q += 4; break; }
    if (q + 4 >= r.b.length) r.fail('task zero run reaches the end');
    q += 4;
    if (q - z0 > 400) r.fail('task zero run too long');
  }
  if (cc < 0 || cc > 100000) { r.p = q - 4; r.fail(`child count ${cc} implausible`); }
  t.unknown_zero_words = (q - 4 - z0) / 4; t.child_count_offset = q - 4; r.p = q;
  t.child_count = cc; t.unknown = r.unknown; r.unknown = [];
  for (let i = 0; i < cc; i++) readTask(r, ctx, t.index, depth + 1);
  return t;
}

function decodeTimeliner(buf) {
  const r = new Rd(buf, 'LcTlTimelinerElement'); const out = {};
  out.unknown_0 = r.i32(); if (out.unknown_0 !== 5) r.fail(`stream head ${out.unknown_0} (5 expected)`);
  const na = listHeader(r, 'appearance'); out.appearances = []; for (let i = 0; i < na; i++) out.appearances.push(readAppearance(r));
  const nt = listHeader(r, 'task type'); out.task_types = []; for (let i = 0; i < nt; i++) out.task_types.push(readTaskType(r));
  const nd = listHeader(r, 'data source'); out.data_sources = []; for (let i = 0; i < nd; i++) out.data_sources.push(readDataSource(r));
  const nroot = listHeader(r, 'task'); if (nroot < 1) r.fail('no root task');
  const ctx = { tasks: [] };
  for (let i = 0; i < nroot; i++) readTask(r, ctx, -1, 0);
  out.tasks = ctx.tasks;
  // trailer: [64][-1][6 zero words][mode][string]  (one 5-slot-style record, 1 slot seen); then the end
  r.expectWord(TAG.CONFIG, 'trailer tag'); r.expectWord(-1, 'trailer'); r.words(6, 0);
  out.trailer = { mode: r.i32(), name: r.str(), unknown_end: r.i32() };
  if (!r.atEnd()) r.fail('bytes remain after the trailer');
  return out;
}

// ---- LcOpSelectionSetsElement: tree of folders (kind 4) and sets (kind 5) ---------------------------------------------------------------
function decodeSelectionSets(buf) {
  const r = new Rd(buf, 'LcOpSelectionSetsElement'); const nodes = [];
  const readNode = (parent, depth) => {
    const kind = r.i32(); if (kind !== 4 && kind !== 5) { r.p -= 4; r.fail(`node kind ${kind} (4 folder / 5 set)`); }
    const name = r.str(); r.expectWord(0, 'node'); r.need(16);
    const guid = r.b.subarray(r.p, r.p + 16).toString('hex'); r.p += 16;
    r.expectWord(0, 'node'); const nch = r.i32(); if (nch < 0 || nch > 1e6) r.fail(`child count ${nch}`);
    const idx = nodes.length; const n = { index: idx, kind, name, guid, parent, depth, items: null, children: [] };
    nodes.push(n); if (parent >= 0) nodes[parent].children.push(idx);
    if (kind === 5) {
      const cnt = r.i32(); if (cnt < 0 || cnt * 4 > r.b.length - r.p) r.fail(`item count ${cnt}`);
      n.items = new Array(cnt); for (let i = 0; i < cnt; i++) n.items[i] = r.u32();
      r.expectWord(-1, 'set trailer'); r.align8(); const z = r.i64(); if (z !== 0n) r.fail('set trailer i64 is not zero');
    }
    for (let i = 0; i < nch; i++) readNode(idx, depth + 1);
  };
  const top = r.i32(); if (top < 0 || top > 1e6) r.fail(`top count ${top}`);
  for (let i = 0; i < top; i++) readNode(-1, 0);
  if (!r.atEnd()) r.fail('bytes remain');
  return { top_count: top, nodes };
}

// One attachment string holds one or more selection-set paths joined by ';' (16 of 724 strings in the file seen hold 2-5, some repeated).
// A path is 'lcop_selection_set_tree/A/B/C': the folder names from a top-level node down to a set. Names may hold '/' so the match is greedy on the
// whole remainder. resolvePath returns every SET node index the path names (0 = unresolved, > 1 = ambiguous).
const PATH_PREFIX = 'lcop_selection_set_tree/';
const splitAttachment = s => (typeof s === 'string' ? s.split(';') : []);
function resolvePath(sets, path) {
  if (typeof path !== 'string' || !path.startsWith(PATH_PREFIX)) return [];
  const want = path.slice(PATH_PREFIX.length), hits = [];
  const walk = (idxs, rest) => {
    for (const i of idxs) {
      const n = sets.nodes[i];
      if (rest === n.name) { if (n.kind === 5) hits.push(i); }
      else if (rest.startsWith(n.name + '/') && n.kind === 4) walk(n.children, rest.slice(n.name.length + 1));
    }
  };
  walk(sets.nodes.filter(n => n.parent < 0).map(n => n.index), want);
  return hits;
}

// ---- task tree checks (N4) ------------------------------------------------------------------------------------------------------------
function treeCheck(tasks) {
  let bad = 0, roots = 0, maxDepth = 0;
  for (const t of tasks) {
    if (t.parent < 0) roots++; else if (t.parent >= t.index || !tasks[t.parent]) bad++;
    if (t.depth > maxDepth) maxDepth = t.depth;
  }
  // child_count must match the number of tasks naming it as parent
  const kids = new Array(tasks.length).fill(0); for (const t of tasks) if (t.parent >= 0) kids[t.parent]++;
  let countMismatch = 0; for (const t of tasks) if (kids[t.index] !== t.child_count) countMismatch++;
  return { roots, bad_parent: bad, child_count_mismatch: countMismatch, max_depth: maxDepth };
}

module.exports = { NwdError, decodeTimeliner, decodeSimulateTime, decodeSimulateDuration, decodeSelectionSets, resolvePath, splitAttachment, treeCheck, INFERRED, I64_NULL, PATH_PREFIX };
