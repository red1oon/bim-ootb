#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — door.js: THE DOOR, the one command engine every actor goes through (D4). READ THE §-LOG (stderr) after every run.
// Spec: bim-compiler prompts/NEURO_SYMBOLIC_ORDER_CONTRACT.md §0.4 (detail 3 grammar, 3a layers, tier 2) and §0.6/§0.7 (actors, record, envelope).
// Witnesses: common/door/tests/witness_door_*.js (W-DOOR-SHAPE/-DUP/-SAME, W-VOCAB-FRESH/-NOESCAPE, W-REPLY-HONEST, W-DSL).
//
// A line `[name =] app.verb key=value …` (one per line, `--` comments, "quoted values", `{expr}` arithmetic) is parsed, validated against the vocabulary
// (verbs.json; the SAME generated validator serves the AI connector), bound to an actor, recorded in a journal BEFORE it runs, and then the verb's
// existing CLI is called (calls.cli; never new logic). The reply is one envelope {request, verb, actor, status, answer, why, notChecked, ops, next, ms};
// answer is the engine's own JSON, unchanged. No AI parses anything here. No eval, no SQL, no shell: a verb can only name a CLI from the fixed table below.
//   node common/door/door.js [--actor human] [--request ID] [--journal FILE] 'modeller.lines building=HospitalGarage'
//   node common/door/door.js [--actor human] --script FILE|-          (several lines; named results flow downwards; stops at the first line that is not ok)
//   node common/door/door.js --script FILE --dry                       (the whole file on a throw-away copy of the op-log and of this folder's files; nothing real changes. bim-compiler prompts/ERP_MIS_WINDOW_FROM_CSV.md §12.14, W-DOOR-SCRIPT)
// Exit: 0 ok · 3 refused / claim / inconclusive (an answer, not a failure) · 1 error · 2 usage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
// ONE resolver (bim_mcp.js asks it too). A file is looked for BESIDE this script first (the flat download an outsider makes: bim_mcp.js, edit_cli.js,
// door.js, verbs.json in one folder), then at its place in the repo layout. Missing files are reported with the exact curl line from the live site.
const LIVE = 'https://red1oon.github.io/bim-ootb/';
const FILES = {   // name -> [repo path from the repo root, name beside door.js]
  'door.js': ['common/door/door.js'], 'render.js': ['common/door/render.js'], 'verbs.json': ['common/door/verbs.json'], 'edit_cli.js': ['modeller/tools/edit_cli.js'], 'model_session.js': ['modeller/tools/model_session.js'],
  'msg_core.js': ['common/door/msg_core.js'], 'messages.json': ['common/door/vocab/messages.json'],
  'bim_mcp.js': ['modeller/tools/bim_mcp.js'], 'viewer_verbs.js': ['viewer/tools/viewer_verbs.js'], 'viewer_driver.js': ['viewer/tools/viewer_driver.js'], 'film_path_vis.js': ['viewer/tools/film_path_vis.js'], 'schedule_verbs.js': ['viewer/tools/schedule_verbs.js'], 'object_cli.js': ['common/door/object_cli.js'], 'erp_cli.js': ['common/door/erp_cli.js'], 'walk_cli.js': ['modeller/tools/walk_cli.js'], 'ops_cli.js': ['common/door/ops_cli.js'], 'legacy_cli.js': ['common/door/legacy_cli.js']
};
function locate(name) {
  const beside = path.join(__dirname, name), repo = path.join(ROOT, FILES[name][0]);
  return fs.existsSync(beside) ? beside : repo;   // when neither exists, the repo path is what the error names
}
const curlFor = (names) => names.map(n => 'curl -O ' + LIVE + FILES[n][0]).join('\n');
function missingFiles(names) { return names.filter(n => !fs.existsSync(locate(n))); }
// The text a person or an AI reads as an ANSWER lives in the message catalog (vocab/messages.json, keys door.*), read by msg_core.js through the resolver above
// (bim-compiler prompts/VOCAB_MESSAGE_CATALOG.md §6, P2b; witness W-MSG-DOOR). PINNED TO ENGLISH: the envelope, the journal and what an AI receives never change;
// a person's terminal translates, the door does not. Read once, on the first message. No built-in English is kept as a fallback: a missing catalog is named with its curl line.
const CATALOG = ['msg_core.js', 'messages.json'];
const catalogMissing = (miss) => 'the message catalog is not beside door.js (' + miss.join(', ') + '). Fetch it:\n' + curlFor(miss);   // the one literal left (named exemption: it cannot come from a missing catalog)
let MSG = null;
const M = function () {
  if (!MSG) { const miss = missingFiles(CATALOG); if (miss.length) throw new Error(catalogMissing(miss)); MSG = require(locate('msg_core.js')).create(JSON.parse(fs.readFileSync(locate('messages.json'), 'utf8'))); }
  return MSG.t.apply(null, arguments);
};
// The ONLY programs a verb may call. A vocabulary entry names one of these keys; it never names a path or a program (W-VOCAB-NOESCAPE).
const CLI_TABLE = { edit_cli: locate('edit_cli.js'), model_session: locate('model_session.js'), viewer_verbs: locate('viewer_verbs.js'), film_path_vis: locate('film_path_vis.js'), schedule_verbs: locate('schedule_verbs.js'), object_cli: locate('object_cli.js'), erp_cli: locate('erp_cli.js'), walk_cli: locate('walk_cli.js'), ops_cli: locate('ops_cli.js'), legacy_cli: locate('legacy_cli.js') };
const HARM = ['read', 'trial', 'draft', 'writes', 'posts', 'sends'];   // draft (bim-compiler NEURO_SYMBOLIC_ORDER_CONTRACT §ONE-PATH): a document or a line added to an open draft; posts nothing
const STATUS = ['ok', 'refused', 'claim', 'error', 'inconclusive'];
// §0.6 detail 4. Only the local actors are wired; any other name (email, mobile, device, an outside system) has no proof here: read only, the rest is a claim.
const ACTORS = { human: { proof: 'local-session', allow: HARM }, ai: { proof: 'local-user', allow: ['read', 'trial', 'draft'] } };
const NO_PROOF = { proof: 'none', allow: ['read'] };
const BREAK = () => process.env.DOOR_BREAK || '';   // the witnesses' falsifiers: shape | float | halve | confirm_ai | confirm_twice | continue | dry_real
// §12.14 S4: the programs that keep every write in the op-log (their headers: "Writes never touch the .db: each op is appended to an op-log"), so a dry run on a copy of that log holds their writes back
const OPLOG_CLIS = ['erp_cli', 'object_cli'];

// ───────────────────────── exact decimal (BigInt coefficient + scale; no floating point) ─────────────────────────
const DIV_DIGITS = 30;   // division carries 30 fractional digits, rounded half up
class Dec {
  constructor(big, scale) { while (scale > 0 && big % 10n === 0n) { big /= 10n; scale--; } this.big = big; this.scale = scale; }
  static parse(s) {
    const m = /^([+-]?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(String(s).trim());
    if (!m) return null;
    let scale = (m[3] || '').length - (m[4] ? +m[4] : 0), big = BigInt(m[2] + (m[3] || ''));
    if (scale < 0) { big *= 10n ** BigInt(-scale); scale = 0; }
    return new Dec(m[1] === '-' ? -big : big, scale);
  }
  static of(x) { return x instanceof Dec ? x : Dec.parse(typeof x === 'number' ? String(x) : x); }
  static align(a, b) { const s = Math.max(a.scale, b.scale); return [a.big * 10n ** BigInt(s - a.scale), b.big * 10n ** BigInt(s - b.scale), s]; }
  add(o) { const [x, y, s] = Dec.align(this, o); return new Dec(x + y, s); }
  sub(o) { const [x, y, s] = Dec.align(this, o); return new Dec(x - y, s); }
  mul(o) { return new Dec(this.big * o.big, this.scale + o.scale); }
  div(o) {
    if (o.big === 0n) throw new Error(M('door.division_by_zero'));
    const neg = (this.big < 0n) !== (o.big < 0n), n = (this.big < 0n ? -this.big : this.big) * 10n ** BigInt(o.scale + DIV_DIGITS), d = (o.big < 0n ? -o.big : o.big) * 10n ** BigInt(this.scale);
    const q = (2n * n + d) / (2n * d);
    return new Dec(neg ? -q : q, DIV_DIGITS);
  }
  neg() { return new Dec(-this.big, this.scale); }
  toString() {
    const neg = this.big < 0n, a = (neg ? -this.big : this.big).toString().padStart(this.scale + 1, '0'), i = a.slice(0, a.length - this.scale), f = a.slice(a.length - this.scale);
    return (neg ? '-' : '') + i + (f ? '.' + f : '');
  }
}

// ───────────────────────── vocabulary and the generated validator ─────────────────────────
const TYPES = {   // door-side shape checks; the engine checks meaning (does the grid line exist?). `number` is handled apart.
  building: { re: /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,63}$/, get what() { return M('door.type.building'); } },
  grid_line: { re: /^[A-Za-z][A-Za-z0-9_]{0,15}$/, get what() { return M('door.type.grid_line'); } },
  discipline: { re: /^[A-Za-z0-9_]{1,16}$/, get what() { return M('door.type.discipline'); } },
  string: { re: /^[^\u0000-\u001f]{1,200}$/, get what() { return M('door.type.string'); } },
  file: { re: /^[^\u0000-\u001f]{1,500}$/, get what() { return M('door.type.file'); } }
};
const jsType = (t) => (t === 'number' ? 'number' : 'string');
function loadVocab(file) {
  const j = JSON.parse(fs.readFileSync(file || locate('verbs.json'), 'utf8')), byVerb = new Map();
  for (const e of j.verbs) { if (byVerb.has(e.verb)) throw new Error(M('door.vocab_duplicate', e.verb)); byVerb.set(e.verb, e); }
  // an ALIAS (CLI_ERP_IVR §11) is the canonical entry under an old name: it may not differ in harm, inputs, calls, actors, returns or witness (W-VOCAB-COMPOSE C4)
  const AL = ['verb', 'app', 'title', 'alias_of', 'deprecated', 'mcp_name'], sig = (e) => JSON.stringify(Object.keys(e).filter(k => AL.indexOf(k) < 0).sort().map(k => [k, e[k]]));
  for (const e of j.verbs) if (e.alias_of) { const c = byVerb.get(e.alias_of); if (!c) throw new Error(M('door.vocab_alias_none', e.verb, e.alias_of)); if (!process.env.DOOR_BREAK && sig(e) !== sig(c)) throw new Error(M('door.vocab_alias_differs', e.verb, e.alias_of)); }
  return { verbs: j.verbs, byVerb, raw: j };
}
// The one validator. `args` is typed: a number input is a finite JS number or a Dec; every other input a string. Returns null (fine) or the reason.
function validate(entry, args) {
  args = args || {};
  const names = entry.inputs.map(i => i.name), miss = entry.inputs.filter(i => i.required && (args[i.name] === undefined || args[i.name] === null || args[i.name] === '')).map(i => i.name);
  if (miss.length) {   // §1d.1: a key typed close to a missing input is named as a misspelling (never applied)
    const near = Object.keys(args).filter(k => names.indexOf(k) < 0).map(k => ({ k, n: require('./assist_core.js').nearest(k, miss, 1)[0] })).filter(x => x.n);
    return near.length ? M('door.missing_input_near', miss.join(', '), near.map(x => M('door.near_item', x.k, x.n.name)).join('; ')) : M('door.missing_input', miss.join(', '));
  }
  const extra = Object.keys(args).filter(k => names.indexOf(k) < 0);
  // §0.13: a verb that declares calls.rest takes further column=value inputs; the ENGINE checks each column against the dictionary (reflection). The door only checks the shape.
  if (extra.length && entry.calls && entry.calls.rest) { const bad = extra.filter(k => typeof args[k] !== 'string' || !TYPES.string.re.test(args[k]) || !/^[A-Za-z_]\w{0,63}$/.test(k)); return bad.length ? M('door.input_must_be', bad[0], TYPES.string.what) : shapeOf(entry, args); }
  if (extra.length) return M('door.unknown_input', extra.join(', '), entry.verb, names.join(', '));
  return shapeOf(entry, args);
}
function shapeOf(entry, args) {
  if (BREAK() === 'shape') return null;
  for (const i of entry.inputs) {
    const v = args[i.name]; if (v === undefined) continue;
    if (i.type === 'number') { if (!(v instanceof Dec) && !(typeof v === 'number' && isFinite(v))) return M('door.input_number', i.name); continue; }
    if (typeof v !== 'string') return M('door.input_string', i.name);
    const T = TYPES[i.type]; if (!T) return M('door.input_unknown_type', i.name, i.type);
    if (!T.re.test(v)) return M('door.input_type_got', i.name, T.what, v.slice(0, 60));
    if (i.enum && i.enum.indexOf(v) < 0) return M('door.input_enum_got', i.name, i.enum.join(', '), v);
  }
  return null;
}
// Text from a line (or a template/expression result) -> the input's type. Units are never written on the line.
function coerce(inp, raw) {
  if (inp.type === 'number') {
    if (raw instanceof Dec || typeof raw === 'number') return raw;
    const d = Dec.parse(raw);
    if (!d) { const hint = /^-?\d+(\.\d+)?[A-Za-z]+$/.test(String(raw)); throw new Error(inp.unit ? (hint ? M('door.plain_number_unit_hint', inp.name, inp.unit, raw) : M('door.plain_number_unit', inp.name, inp.unit, raw)) : (hint ? M('door.plain_number_hint', inp.name, raw) : M('door.plain_number', inp.name, raw))); }
    return d;
  }
  return raw instanceof Dec ? raw.toString() : (typeof raw === 'number' ? String(raw) : raw);
}
const decStr = (v) => (v instanceof Dec ? v : Dec.of(v)).toString();
function buildArgv(entry, args) {   // the argv template: strings with {input} holes; {"if":"input","args":[…]} for optional inputs
  const sub = (s) => s.replace(/\{(\w+)\}/g, (m, k) => { const i = entry.inputs.filter(x => x.name === k)[0], v = args[k]; return i && i.type === 'number' ? decStr(v) : String(v); });
  const out = [];
  for (const t of entry.calls.argv) { if (typeof t === 'string') out.push(sub(t)); else if (args[t.if] !== undefined) t.args.forEach(a => out.push(sub(a))); }
  if (entry.calls.rest) Object.keys(args).filter(k => !entry.inputs.some(i => i.name === k)).forEach(k => out.push(entry.calls.rest.flag, k + '=' + args[k]));
  return out;
}
// A tool is offered when its program can run here, or when the door can say how to fetch it (the published download: FETCHABLE). An ERP tool in a folder
// without erp_cli.js is not offered: it could only answer "needs a checkout" (bim-compiler NEURO_SYMBOLIC_ORDER_CONTRACT.md §ONE-PATH step 1; W-MCP-DOWNLOAD D1).
const FETCHABLE = { edit_cli: ['edit_cli.js'], viewer_verbs: ['viewer_verbs.js', 'viewer_driver.js'] };
const canOffer = (e, cli) => !e.calls || !!FETCHABLE[e.calls.cli] || (!!cli[e.calls.cli] && fs.existsSync(cli[e.calls.cli]));
function mcpTools(vocab, cli) {   // the connector's tools/list, generated: legacy names, descriptions and schemas byte for byte (W-VOCAB-FRESH)
  return vocab.verbs.filter(e => e.mcp_name && canOffer(e, cli || CLI_TABLE)).map(e => ({
    name: e.mcp_name, description: e.description,
    // a verb that takes more than its named inputs (calls.rest, e.g. column=value) says so, so a client sends them
    inputSchema: Object.assign({ type: 'object', properties: Object.fromEntries(e.inputs.map(i => [i.name, { type: jsType(i.type), description: i.description }])), required: e.inputs.filter(i => i.required).map(i => i.name) },
      e.calls && e.calls.rest ? { additionalProperties: { type: 'string', description: e.calls.rest.what } } : {})
  }));
}

// ───────────────────────── line grammar ─────────────────────────
// Tokens split on spaces; "double quotes" group (the quotes drop); {…} groups with nesting (kept whole); `--` at a token start is a comment.
function tokenize(line) {
  const toks = []; let cur = null, q = false, depth = 0;
  const push = () => { if (cur) { toks.push(cur); cur = null; } };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') q = false; else cur.text += c; continue; }
    if (depth > 0) { cur.text += c; if (c === '{') depth++; else if (c === '}') depth--; continue; }
    if (c === '"') { if (!cur) cur = { text: '', quoted: true }; cur.quoted = true; q = true; continue; }
    if (/\s/.test(c)) { push(); continue; }
    if (c === '-' && line[i + 1] === '-' && !cur) break;   // comment to end of line
    if (!cur) cur = { text: '', quoted: false };
    cur.text += c; if (c === '{') depth++;
  }
  if (q) throw new Error(M('door.unclosed_quote'));
  if (depth > 0) throw new Error(M('door.unclosed_brace', '{'));
  push(); return toks;
}
// -> {blank:true} | {question:true} | {name, verb, kv:[{k, raw, quoted}]} ; throws for a malformed command
function parseLine(line) {
  const toks = tokenize(line);
  if (!toks.length) return { blank: true };
  let name = null, i = 0;
  if (toks.length > 1 && toks[1].text === '=' && !toks[0].quoted && /^[A-Za-z_]\w*$/.test(toks[0].text)) { name = toks[0].text; i = 2; }
  const head = toks[i];
  if (!head || head.quoted || !/^[a-z][a-z0-9]*\.[a-z][a-z0-9_]*$/.test(head.text)) return { question: true, text: line.trim() };
  const kv = [], seen = {};
  for (const t of toks.slice(i + 1)) {
    const m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(t.text);
    if (!m) throw new Error(/^[A-Za-z_][\w-]*=/.test(t.text) ? M('door.not_key_value_key', t.text, t.text.split('=')[0].replace(/-/g, '_')) : M('door.not_key_value', t.text));
    if (seen[m[1]]) throw new Error(M('door.input_twice', m[1]));
    seen[m[1]] = 1; kv.push({ k: m[1], raw: m[2], quoted: t.quoted });
  }
  return { name, verb: head.text, kv };
}

// ───────────────────────── {expr}: exact-decimal arithmetic over inputs and named results ─────────────────────────
// scope: Map name -> {kind:'input', value} | {kind:'result', verb, answer}
function evalExpr(src, scope, vocab) {
  const toks = []; let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if ('+-*/()'.indexOf(c) >= 0) { toks.push({ t: c }); i++; continue; }
    let m = /^\d+(\.\d+)?/.exec(src.slice(i));
    if (m) { toks.push({ t: 'num', v: Dec.parse(m[0]) }); i += m[0].length; continue; }
    m = /^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*|\[[^\]]*\])*/.exec(src.slice(i));
    if (m) { toks.push({ t: 'ref', v: m[0] }); i += m[0].length; continue; }
    throw new Error(M('door.expr_cannot_read', src.slice(i, i + 12), '{' + src + '}'));
  }
  let p = 0;
  const peek = () => toks[p] && toks[p].t, take = () => toks[p++];
  const ref = (text) => {
    const segs = []; const re = /([A-Za-z_]\w*)|\[([^\]]*)\]/g; let m; while ((m = re.exec(text))) segs.push(m[1] !== undefined ? { key: m[1] } : { idx: m[2].replace(/^["']|["']$/g, '') });
    const root = scope.get(segs[0].key); if (!root) throw new Error(M('door.expr_unknown_name', segs[0].key, '{' + src + '}'));
    if (segs.length === 1) { if (root.kind === 'input') return root.value; throw new Error(M('door.expr_whole_result', segs[0].key, (root.verbEntry && root.verbEntry.returns.fields[0] && root.verbEntry.returns.fields[0].path) || M('door.word_field'))); }
    if (root.kind !== 'result') throw new Error(M('door.expr_input_no_fields', segs[0].key));
    const decl = segs.slice(1).map(s => (s.key !== undefined ? '.' + s.key : '[*]')).join('').replace(/^\./, ''), fields = (root.verbEntry.returns.fields || []).map(f => f.path);
    if (fields.indexOf(decl) < 0) throw new Error(M('door.expr_field_undeclared', decl, root.verb, fields.join(', ')));
    let node = root.answer;
    for (const s of segs.slice(1)) {
      if (s.key !== undefined) { if (node == null || typeof node !== 'object' || !(s.key in node)) throw new Error(M('door.expr_answer_no_key', root.verb, s.key, text)); node = node[s.key]; }
      else {
        const e = scope.get(s.idx), key = e && e.kind === 'input' ? String(e.value) : s.idx;
        if (!Array.isArray(node)) throw new Error(M('door.expr_not_list', s.idx, text));
        const hit = node.filter(x => x && x.id === key)[0]; if (!hit) throw new Error(M('door.expr_no_id', root.verb, key, text));
        node = hit;
      }
    }
    if (typeof node === 'number') return Dec.of(node);
    if (typeof node === 'string') return node;
    throw new Error(M('door.expr_field_type', decl));
  };
  const num = (v) => { if (v instanceof Dec) return v; throw new Error(M('door.expr_text', v, '{' + src + '}')); };
  const atom = () => {
    const t = take(); if (!t) throw new Error(M('door.expr_end', '{' + src + '}'));
    if (t.t === 'num') return t.v;
    if (t.t === 'ref') return ref(t.v);
    if (t.t === '-') return num(atom()).neg();
    if (t.t === '(') { const v = sum(); if (peek() !== ')') throw new Error(M('door.expr_paren', '{' + src + '}')); take(); return v; }
    throw new Error(M('door.expr_unexpected', t.t, '{' + src + '}'));
  };
  const prod = () => { let v = atom(); while (peek() === '*' || peek() === '/') { const o = take().t, r = atom(); v = bin(o, v, r); } return v; };
  const sum = () => { let v = prod(); while (peek() === '+' || peek() === '-') { const o = take().t, r = prod(); v = bin(o, v, r); } return v; };
  const bin = (o, a, b) => {
    a = num(a); b = num(b);
    if (BREAK() === 'float') { const x = +a.toString(), y = +b.toString(); return Dec.parse(String(o === '+' ? x + y : o === '-' ? x - y : o === '*' ? x * y : x / y)) || a; }   // falsifier: floating point
    return o === '+' ? a.add(b) : o === '-' ? a.sub(b) : o === '*' ? a.mul(b) : a.div(b);
  };
  const v = sum(); if (p < toks.length) throw new Error(M('door.expr_unexpected', toks[p].t, '{' + src + '}'));
  if (BREAK() === 'halve' && v instanceof Dec) return v.div(Dec.parse('2'));   // falsifier: the arithmetic is wrong
  return v;
}
// a value: exactly {expr} -> typed value; text with {name} holes -> string; else the text
function evalValue(raw, quoted, scope, vocab) {
  if (raw.charAt(0) === '{' && raw.charAt(raw.length - 1) === '}' && !quoted) { let d = 0, whole = true; for (let i = 0; i < raw.length; i++) { if (raw[i] === '{') d++; else if (raw[i] === '}') { d--; if (d === 0 && i < raw.length - 1) whole = false; } } if (whole) return evalExpr(raw.slice(1, -1), scope, vocab); }
  if (raw.indexOf('{') < 0) return raw;
  return raw.replace(/\{([^{}]*)\}/g, (m, e) => { const v = evalExpr(e, scope, vocab); return v instanceof Dec ? v.toString() : v; });
}

// ───────────────────────── the door ─────────────────────────
function createDoor(opts) {
  opts = opts || {};
  const vocab = opts.vocab || loadVocab(opts.vocabFile), cli = Object.assign({}, CLI_TABLE, opts.cli || {});
  const journalFile = opts.journal || process.env.BIM_DOOR_JOURNAL || path.join(os.homedir(), '.cache', 'bim_door', 'journal.jsonl');
  const say = opts.say || ((s) => process.stderr.write('§DOOR ' + s + '\n'));
  const inflight = new Map(), door = { vocab, spawned: 0, journalFile, validate: (v, a) => validate(vocab.byVerb.get(v), a), mcpTools: () => mcpTools(vocab, cli) };
  let seq = 0;
  checkComposed();

  function checkComposed() {   // load-time: a composed verb's body must be readable, its verbs/keys real, harm = the highest of its lines, no cycles
    const state = {};
    const visit = (e, chain) => {
      if (!e.body) return;
      if (chain.indexOf(e.verb) >= 0) throw new Error(M('door.vocab_cycle', e.verb, chain.concat(e.verb).join(' > ')));
      let top = 0, allowed = e.actors.slice();
      e.body.forEach((ln, n) => {
        const pl = parseLine(ln); if (pl.question || pl.blank) throw new Error(M('door.vocab_body_not_command', e.verb, n + 1));
        const t = vocab.byVerb.get(pl.verb); if (!t) throw new Error(M('door.vocab_body_unknown_verb', e.verb, n + 1, pl.verb));
        pl.kv.forEach(x => { if (!t.inputs.some(i => i.name === x.k) && !(t.calls && t.calls.rest)) throw new Error(M('door.vocab_body_unknown_input', e.verb, n + 1, pl.verb, x.k)); });
        visit(t, chain.concat(e.verb));
        top = Math.max(top, HARM.indexOf(t.harm)); allowed = allowed.filter(a => t.actors.indexOf(a) >= 0);
      });
      if (HARM[top] !== e.harm) throw new Error(M('door.vocab_body_harm', e.verb, e.harm, HARM[top]));
      if (allowed.length !== e.actors.length) throw new Error(M('door.vocab_body_actors', e.verb));
    };
    vocab.verbs.forEach(e => visit(e, []));
  }
  // ── journal ──
  function jread() { try { return fs.readFileSync(journalFile, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } }
  function jwrite(o) { fs.mkdirSync(path.dirname(journalFile), { recursive: true }); fs.appendFileSync(journalFile, JSON.stringify(o) + '\n'); }
  const newId = () => 'd-' + Date.now().toString(36) + '-' + process.pid + '-' + (++seq);

  function envelope(base, status, o) {
    const e = { request: base.request, verb: base.verb, actor: base.actor, status, answer: o.answer === undefined ? null : o.answer, why: o.why || null, notChecked: o.notChecked || [], ops: o.ops || [], next: [], ms: Date.now() - base.t0 };
    Object.defineProperty(e, '_raw', { value: o.raw === undefined ? null : o.raw, enumerable: false });
    return e;
  }
  function spawnCli(key, argv) {
    return new Promise((res) => {
      const file = cli[key];
      if (!file || !fs.existsSync(file)) return res({ code: 1, out: '', err: key === 'edit_cli' ? M('door.cli_missing_edit', key, file, curlFor(FETCHABLE.edit_cli)) : key === 'viewer_verbs' ? M('door.cli_missing_viewer', key, file, curlFor(FETCHABLE.viewer_verbs)) : M('door.cli_missing_checkout', key, file) });
      door.spawned++;
      let out = '', err = '';
      const p = spawn(process.execPath, [file].concat(argv), { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
      p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
      p.on('close', code => { err.split('\n').filter(l => /^§LEDGER (excluded|unpinned|revoked) /.test(l)).forEach(l => process.stderr.write(l + '\n')); res({ code, out: out.trim(), err: err.trim() }); });   // §62: a row the door did not count is said where a person sees it
    });
  }
  function engineResult(entry, base, r) {   // each engine's own exit contract -> the envelope's status; its JSON stays inside, unchanged
    const who = entry.calls.who || M('door.who_default'), fail = (why, status) => envelope(base, status || 'error', { why });
    const parse = () => { try { return JSON.parse(r.out); } catch (e) { return undefined; } };
    if (entry.calls.cli === 'edit_cli') {   // exit 0 every edit reported · 3 refused or stopped (an answer) · 2 usage · 1 failed
      if ((r.code === 0 || r.code === 3) && r.out) {
        const a = parse(); if (a === undefined) return fail(M('door.not_json', who.replace(/^the /, '')));
        const edit = (a.edits || []).filter(x => x.refused)[0] || (a.edits || [])[0] || {}, nc = (edit.report && edit.report.notChecked) || [];
        return envelope(base, r.code === 3 ? 'refused' : 'ok', { answer: a, raw: r.out, why: r.code === 3 ? (edit.reason || M('door.refused')) : null, notChecked: nc });
      }
      return fail(M('door.app_failed', r.code, (r.err || r.out || M('door.no_output')).split('\n').slice(-3).join(' ')));
    }
    if (entry.calls.cli === 'viewer_verbs') {   // exit 0 the Viewer answered · 1 an error with the reason on stderr (INCONCLUSIVE/VACUOUS arrive here) · 2 usage
      if (r.code === 0 && r.out) { const a = parse(); return a === undefined ? fail(M('door.viewer_not_json')) : envelope(base, a.verdict === 'OK' ? 'ok' : 'inconclusive', { answer: a, raw: r.out, why: a.verdict === 'OK' ? null : a.summary }); }
      const msg = (r.err.split('\n').filter(l => /VIEWER_VERB FAIL|viewer/.test(l)).pop() || r.err || r.out || M('door.no_output')).replace(/^§VIEWER_VERB FAIL /, '');
      return fail(M('door.viewer_failed', r.code, msg), /the Viewer says (INCONCLUSIVE|VACUOUS)/.test(msg) ? 'inconclusive' : 'error');
    }
    if (entry.calls.cli === 'film_path_vis') {   // exit 0 judged · 3 INCONCLUSIVE (nothing judged) · 1 failed · 2 usage
      const a = parse();
      if ((r.code === 0 || r.code === 3) && a !== undefined) {
        const nc = (a.log || []).filter(l => /not-checked:/.test(l)).map(l => l.replace(/^.*not-checked:\s*/, '')), inc = r.code === 3 || a.verdict === 'INCONCLUSIVE';
        return envelope(base, inc ? 'inconclusive' : 'ok', { answer: a, raw: r.out, why: inc ? ((a.log || []).filter(l => /verdict=INCONCLUSIVE/.test(l))[0] || M('door.nothing_judged')) : null, notChecked: nc });
      }
      return fail(M('door.viewer_failed', r.code, (r.err || r.out || M('door.no_output')).split('\n').slice(-3).join(' ')));
    }
    if (entry.calls.cli === 'schedule_verbs') {   // exit 0 answered (OK | PASS | FAIL are answers) · 3 INCONCLUSIVE (nothing judged) · 1 failed (unknown building) · 2 usage
      const a = parse();
      if ((r.code === 0 || r.code === 3) && a !== undefined) {
        const inc = r.code === 3 || a.verdict === 'INCONCLUSIVE' || a.verdict === 'VACUOUS';
        return envelope(base, inc ? 'inconclusive' : 'ok', { answer: a, raw: r.out, why: inc ? a.summary : null, notChecked: a.notChecked || [] });
      }
      return fail(M('door.viewer_failed', r.code, (r.err.split('\n').filter(l => /SCHED_VERB (FAIL|USAGE)/.test(l)).pop() || r.err || r.out || M('door.no_output')).replace(/^§SCHED_VERB (FAIL|USAGE) /, '')));
    }
    if (entry.calls.cli === 'object_cli') {   // exit 0 answered · 3 refused (a dictionary rule or a missing record: an answer) · 1 failed (unknown kind, no dictionary) · 2 usage
      const a = parse();
      if ((r.code === 0 || r.code === 3) && a !== undefined) return r.code === 3 ? envelope(base, 'refused', { answer: a, raw: r.out, why: a.reason || M('door.refused') }) : a.verdict === 'VACUOUS' ? envelope(base, 'inconclusive', { answer: a, raw: r.out, why: a.summary }) : envelope(base, 'ok', { answer: a, raw: r.out, ops: a.ops || [] });
      return fail(M('door.object_failed', r.code, (r.err.split('\n').filter(l => /§OBJECT FAIL/.test(l)).pop() || r.err || r.out || M('door.no_output')).replace(/^§OBJECT FAIL /, '')));
    }
    if (entry.calls.cli === 'erp_cli') {   // exit 0 answered · 3 refused (not found, not offered, the engine said no: an answer) · 1 failed · 2 usage. `next` = the legal actions the engine reports (verbs(ctx))
      const a = parse();
      if ((r.code === 0 || r.code === 3) && a !== undefined) {
        const e = r.code === 3 ? envelope(base, 'refused', { answer: a, raw: r.out, why: a.reason || M('door.refused') }) : a.verdict === 'VACUOUS' ? envelope(base, 'inconclusive', { answer: a, raw: r.out, why: a.summary }) : envelope(base, 'ok', { answer: a, raw: r.out, ops: a.ops || [], notChecked: a.notChecked || [] });
        const nx = a.actions && a.actions.actions ? a.actions.actions : a.actions; if (Array.isArray(nx)) e.next = nx.slice();
        if (a.object && a.object.offer && a.object.offer.line && !a.dry) { e.offer = a.object.offer; e.next = (e.next || []).concat([a.object.offer.line]); }   // a process may offer its own next step (ProcessInfo answer object); §29.3 after a post: open the project
        return e;
      }
      return fail(M('door.erp_failed', r.code, (r.err.split('\n').filter(l => /§ERP FAIL/.test(l)).pop() || r.err || r.out || M('door.no_output')).replace(/^§ERP FAIL /, '')));
    }
    if (entry.calls.cli === 'ops_cli' || entry.calls.cli === 'legacy_cli') {   // exit 0 answered (a FAIL witness or a DIFFERENT comparison is an answer) · 3 refused (answer.refused) or INCONCLUSIVE (answer.verdict) · 1 failed · 2 usage
      const a = parse();
      if ((r.code === 0 || r.code === 3) && a !== undefined) {
        if (r.code === 3 && a.refused) return envelope(base, 'refused', { answer: a, raw: r.out, why: a.reason || M('door.refused') });
        if (r.code === 3 || a.verdict === 'INCONCLUSIVE' || a.verdict === 'VACUOUS') return envelope(base, 'inconclusive', { answer: a, raw: r.out, why: a.summary });
        return envelope(base, 'ok', { answer: a, raw: r.out, notChecked: a.notChecked || [] });
      }
      return fail(M('door.ops_failed', r.code, (r.err.split('\n').filter(l => /§OPS FAIL/.test(l)).pop() || r.err || r.out || M('door.no_output')).replace(/^§OPS FAIL /, '')));
    }
    if (entry.calls.cli === 'walk_cli') {   // exit 0 answered (verdict OK; VACUOUS = the walk placed nothing, so nothing was counted) · 1 failed (unknown building or discipline, named) · 2 usage
      const a = parse();
      if (r.code === 0 && a !== undefined) return envelope(base, a.verdict === 'OK' ? 'ok' : 'inconclusive', { answer: a, raw: r.out, why: a.verdict === 'OK' ? null : a.summary, notChecked: a.notChecked || [] });
      return fail(M('door.walk_failed', r.code, (r.err.split('\n').filter(l => /§WALK (FAIL|USAGE)/.test(l)).pop() || r.err || r.out || M('door.no_output')).replace(/^§WALK (FAIL|USAGE) /, '')));
    }
    if (entry.calls.cli === 'model_session') {   // exit 0 answered · 3 refused (a rule of the app or no session: an answer) · 1 failed · 2 usage. One Modeller page is kept open in the folder between lines (modeller/tools/model_session.js)
      const a = parse();
      if ((r.code === 0 || r.code === 3) && a !== undefined) return r.code === 3 ? envelope(base, 'refused', { answer: a, raw: r.out, why: a.error || a.reason || M('door.refused') }) : envelope(base, 'ok', { answer: a, raw: r.out, ops: [] });
      return fail(M('door.session_failed', r.code, (r.err || r.out || M('door.no_output')).split('\n').slice(-3).join(' ')));
    }
    return fail(M('door.no_mapping', entry.calls.cli));
  }
  // one command through the whole stack. args are typed. scope is given only for composed bodies and scripts.
  async function execArgs(o) {
    const request = o.request || newId(), actor = o.actor || 'human', base = { request, verb: o.verb || null, actor, t0: Date.now() }, line = o.line || lineOf(o.verb, o.args || {});
    if (inflight.has(request)) { const e = await inflight.get(request); say('request=' + request + ' actor=' + actor + ' verb=' + base.verb + ' status=' + e.status + ' replayed=1 inflight=1'); return e; }
    const done = jread().filter(x => x.request === request && x.state === 'done')[0];
    if (done) { const e = Object.assign({}, done.envelope); Object.defineProperty(e, '_raw', { value: e.answer === null ? null : JSON.stringify(e.answer), enumerable: false }); say('request=' + request + ' actor=' + actor + ' verb=' + base.verb + ' status=' + e.status + ' replayed=1'); return e; }
    const p = (async () => {
      const entry = vocab.byVerb.get(o.verb), prior = jread().filter(x => x.request === request && x.state === 'started')[0];
      jwrite(Object.assign({ request, state: 'started', t: new Date().toISOString(), actor, proof: (ACTORS[actor] || NO_PROOF).proof, line, verb: o.verb || null, inputs: serial(o.args) }, process.env.BIM_DOOR_USER ? { user: Number(process.env.BIM_DOOR_USER) } : {}));   // §30 L4: who, when red1 has a login
      let env;
      try { env = await decide(entry, base, o, prior); } catch (e) { env = envelope(base, 'error', { why: String(e && e.message || e) }); }
      jwrite({ request, state: 'done', t: new Date().toISOString(), envelope: env });
      say('request=' + request + ' actor=' + actor + ' verb=' + base.verb + ' status=' + env.status + ' ms=' + env.ms + (env.status === 'refused' || env.status === 'error' || env.status === 'inconclusive' ? ' why=' + JSON.stringify(String(env.why).slice(0, 120)) : ''));
      return env;
    })();
    inflight.set(request, p);
    try { return await p; } finally { inflight.delete(request); }
  }
  async function decide(entry, base, o, prior) {
    if (!entry) return envelope(base, 'error', { why: M('door.unknown_verb', base.verb, vocab.verbs.map(v => v.verb).join(', ')) });
    const bad = validate(entry, o.args); if (bad) return envelope(base, 'error', { why: bad });
    const A = ACTORS[base.actor] || NO_PROOF;
    if (A.allow.indexOf(entry.harm) < 0) return envelope(base, 'claim', { why: M('door.claim', base.actor, A.proof, A.allow.join('/'), entry.verb, entry.harm, base.request) });
    if (entry.actors.indexOf(base.actor) < 0) return envelope(base, 'refused', { why: M('door.actor_not_allowed', base.actor, entry.verb, entry.actors.join(', ')) });
    if (prior && HARM.indexOf(entry.harm) > 1) return envelope(base, 'refused', { why: M('door.not_rerun', base.request, entry.harm) });
    if (entry.body) return composed(entry, base, o);
    if (opts.dry && entry.harm !== 'read' && OPLOG_CLIS.indexOf(entry.calls.cli) < 0) return envelope(base, 'refused', { why: M('door.dry_cannot_hold', entry.verb, entry.harm, entry.calls.cli) });
    if (!Object.prototype.hasOwnProperty.call(cli, entry.calls.cli)) return envelope(base, 'error', { why: M('door.not_in_table', entry.verb, entry.calls.cli) });
    const env = engineResult(entry, base, await spawnCli(entry.calls.cli, buildArgv(entry, o.args)));
    if (entry.offer && env.status === 'ok') await offerOf(entry, base, o, env);
    return env;
  }
  // §29.3 the next-step offer (bim-compiler prompts/CLI_ERP_IVR.md D16): a verb with `offer.via` asks that read verb, with its own building and selection words, and carries the answer's `offer` {key, line}
  // on its envelope (and the line in `next`). Nothing is decided here: the probe's answer is the engine's (ProjOrderState.decide). A probe that cannot answer offers nothing, and says why.
  async function offerOf(entry, base, o, env) {
    const via = vocab.byVerb.get(entry.offer.via); if (!via) { say('offer via=' + entry.offer.via + ' is not a verb: no offer'); return; }
    const pa = {}; via.inputs.forEach(i => { if (o.args[i.name] !== undefined) pa[i.name] = o.args[i.name]; });
    Object.keys(o.args).filter(k => !entry.inputs.some(i => i.name === k) && !via.inputs.some(i => i.name === k)).forEach(k => { pa[k] = o.args[k]; });   // the selection words
    const r = engineResult(via, Object.assign({}, base, { verb: via.verb }), await spawnCli(via.calls.cli, buildArgv(via, pa))), off = r.status === 'ok' && r.answer && r.answer.offer;
    say('offer from=' + entry.verb + ' via=' + via.verb + ' status=' + r.status + ' offer=' + (off ? off.key + ' ' + JSON.stringify(off.line) : 'none') + (r.status === 'ok' ? '' : ' why=' + JSON.stringify(String(r.why).slice(0, 100))));
    if (off) { env.offer = off; env.next = [off.line]; }
  }
  async function composed(entry, base, o) {   // tier 2: every line is a door command; the first line that is not ok stops the body
    const scope = new Map(); entry.inputs.forEach(i => { if (o.args[i.name] !== undefined) scope.set(i.name, { kind: 'input', value: o.args[i.name] }); });
    const rec = []; let last = null;
    for (let n = 0; n < entry.body.length; n++) {
      const e = await runLine(entry.body[n], { scope, actor: base.actor, request: base.request + '.' + (n + 1) });
      rec.push({ n: n + 1, line: entry.body[n], envelope: e }); last = e;
      if (e.status !== 'ok') return envelope(base, e.status, { answer: { lines: rec }, why: M('door.composed_line', n + 1, e.verb, e.why), notChecked: e.notChecked, raw: JSON.stringify({ lines: rec }) });
    }
    return envelope(base, 'ok', { answer: { lines: rec }, notChecked: last ? last.notChecked : [], raw: JSON.stringify({ lines: rec }) });
  }
  // one text line -> envelope. scope (optional) holds inputs and named results; a named result is stored in it when the line is ok.
  async function runLine(text, ctx) {
    ctx = ctx || {}; const actor = ctx.actor || 'human', request = ctx.request || newId(), base = { request, verb: null, actor, t0: Date.now() };
    let pl;
    try { pl = parseLine(text); } catch (e) { return journalled(base, text, envelope(base, 'error', { why: M('door.cannot_read_line', e.message) })); }
    if (pl.blank) return null;
    if (pl.question) return journalled(base, text, envelope(base, 'refused', { why: M('door.not_a_command', pl.text.slice(0, 80)), answer: { question: M('door.question'), verbs: vocab.verbs.map(v => v.verb) } }));
    const entry = vocab.byVerb.get(pl.verb); base.verb = pl.verb;
    if (!entry) return journalled(base, text, envelope(base, 'error', { why: M('door.unknown_verb', pl.verb, vocab.verbs.map(v => v.verb).join(', ')) }));
    const scope = ctx.scope || new Map(), args = {};
    try {
      for (const x of pl.kv) { const inp = entry.inputs.filter(i => i.name === x.k)[0]; if (!inp) { args[x.k] = x.raw; continue; } args[x.k] = coerce(inp, evalValue(x.raw, x.quoted, scope, vocab)); }
    } catch (e) { return journalled(base, text, envelope(base, 'error', { why: e.message })); }
    const env = await execArgs({ verb: pl.verb, args, actor, request, line: text });
    if (pl.name && env.status === 'ok') scope.set(pl.name, { kind: 'result', verb: pl.verb, verbEntry: entry, answer: env.answer });
    return env;
  }
  function journalled(base, line, env) {   // a line that never reached execArgs is still recorded, and still answered once per request id
    jwrite(Object.assign({ request: base.request, state: 'started', t: new Date().toISOString(), actor: base.actor, proof: (ACTORS[base.actor] || NO_PROOF).proof, line, verb: base.verb }, process.env.BIM_DOOR_USER ? { user: Number(process.env.BIM_DOOR_USER) } : {}));   // §30 L4: who, when red1 has a login
    jwrite({ request: base.request, state: 'done', t: new Date().toISOString(), envelope: env });
    say('request=' + base.request + ' actor=' + base.actor + ' verb=' + base.verb + ' status=' + env.status + ' why=' + JSON.stringify(String(env.why).slice(0, 120)));
    return env;
  }
  function serial(a) { const o = {}; Object.keys(a || {}).forEach(k => { o[k] = a[k] instanceof Dec ? a[k].toString() : a[k]; }); return o; }
  function lineOf(verb, a) { return verb + Object.keys(a).map(k => ' ' + k + '=' + (typeof a[k] === 'string' ? JSON.stringify(a[k]) : (a[k] instanceof Dec ? a[k].toString() : String(a[k])))).join(''); }

  door.execArgs = execArgs;   // typed arguments (the AI connector's JSON maps one to one onto a line)
  door.runLine = runLine;
  door.runScript = async (text, ctx) => {   // several lines, named results flow downwards, stops at the first line that is not ok
    ctx = Object.assign({}, ctx); ctx.scope = ctx.scope || new Map(); const base = ctx.request, out = []; let n = 0;
    for (const ln of String(text).split('\n')) { const c = Object.assign({}, ctx, { request: base ? base + '.' + (++n) : undefined }); const e = await runLine(ln, c); if (!e) continue; out.push(e); if (e.status !== 'ok') break; }
    return out;
  };
  // ── §0.14 the confirm channel: a person lets a held claim through by its request id. The recorded line runs byte for byte, as the person, once. ──
  const CONF = '#confirmed';
  door.claims = () => {
    const all = jread(), confirmed = new Set(all.filter(x => x.state === 'done' && String(x.request).indexOf(CONF) > 0).map(x => String(x.request).split(CONF)[0]));
    return all.filter(x => x.state === 'done' && x.envelope && x.envelope.status === 'claim' && !confirmed.has(x.request)).map(d => { const st = all.filter(x => x.request === d.request && x.state === 'started')[0] || {}, e = vocab.byVerb.get(st.verb); return { request: d.request, t: st.t || d.t, actor: st.actor || null, line: st.line || null, verb: st.verb || null, harm: e ? e.harm : null }; });
  };
  door.confirm = async (id, ctx) => {
    ctx = ctx || {}; const actor = ctx.actor || 'human', base = { request: id + CONF, verb: null, actor, t0: Date.now() }, all = jread();
    const st = all.filter(x => x.request === id && x.state === 'started')[0], dn = all.filter(x => x.request === id && x.state === 'done')[0];
    const out = (status, why) => { const e = envelope(base, status, { why }); e.confirms = id; say('confirm=' + id + ' actor=' + actor + ' status=' + status + ' why=' + JSON.stringify(why.slice(0, 120))); return e; };
    if (!st || !dn) return out('error', M('door.confirm_no_request', id, journalFile, door.claims().map(c => c.request).join(', ') || M('door.none')));
    base.verb = st.verb || null;
    if (!dn.envelope || dn.envelope.status !== 'claim') return out('refused', M('door.confirm_not_claim', id, dn.envelope ? dn.envelope.status : M('door.never_answered')));
    if (actor !== 'human' && BREAK() !== 'confirm_ai') return out('refused', M('door.confirm_not_person', actor));
    const env = await runLine(st.line, { actor: 'human', request: id + CONF + (BREAK() === 'confirm_twice' ? '-' + Date.now() : '') });
    env.confirms = id; return env;
  };
  door.parseLine = parseLine; door.coerce = coerce;
  return door;
}

module.exports = { locate, missingFiles, curlFor, createDoor, loadVocab, validate, coerce, parseLine, tokenize, evalExpr, mcpTools, Dec, CLI_TABLE, HARM, STATUS, ACTORS, TYPES };

if (require.main === module) {
  (async () => {
    const a = process.argv.slice(2), o = { actor: 'human' }; let script = null, form = 'json', outFile = null; const rest = [];
    for (let i = 0; i < a.length; i++) {
      if (a[i] === '--actor') o.actor = a[++i]; else if (a[i] === '--request') o.request = a[++i]; else if (a[i] === '--journal') o.journal = a[++i];
      else if (a[i] === '--script') script = a[++i]; else if (a[i] === '--dry') o.dry = true; else if (a[i] === '--confirm') o.confirm = a[++i]; else if (a[i] === '--claims') o.claims = true;
      else if (a[i] === '--list') form = 'list'; else if (a[i] === '--csv') form = 'csv'; else if (a[i] === '--html') form = 'html'; else if (a[i] === '--json') form = 'json'; else if (a[i] === '--out') outFile = a[++i]; else rest.push(a[i]);
    }
    { const miss = missingFiles(CATALOG); if (miss.length) { console.error('§DOOR FAIL ' + catalogMissing(miss)); process.exit(1); } }   // every answer's text is in the catalog (§6 P2b)
    // the readable forms live in render.js (beside this file in a download, else in the repo); a missing one is named with its curl line
    const needRender = form !== 'json' || outFile || script || (rest.length === 1 && /^\s*(help|\?)(\s|$)/.test(rest[0]));
    let R = null; if (needRender) { if (missingFiles(['render.js']).length) { console.error('§DOOR FAIL ' + M('door.render_missing', curlFor(['render.js']))); process.exit(1); } R = require(locate('render.js')); }
    // §21 the terminal menu (mis.js --menu, the list screen's driver): `menu` (was `/M`, retired 2026-11-15, CLI_ERP_IVR §22.9). A front end only: every step it takes is a door line. `menu role=102`
    if (rest.length && /^menu(\s|$)/i.test(rest[0])) {
      const words = rest[0].trim().split(/\s+/).slice(1).concat(rest.slice(1)), mis = path.join(__dirname, 'mis.js');
      if (!fs.existsSync(mis)) { console.error('§DOOR FAIL ' + M('door.menu_needs_mis')); process.exit(1); }
      const r = require('child_process').spawnSync(process.execPath, [mis, '--menu'].concat(words), { stdio: 'inherit', env: process.env });
      process.exit(r.status == null ? 1 : r.status);
    }
    if (rest.length === 1 && R && R.isHelp(rest[0])) {   // reads nothing, runs nothing, not journalled; the same text for every actor
      let vocab; try { vocab = loadVocab(); } catch (e) { console.error('§DOOR FAIL ' + e.message); process.exit(1); }
      const h = R.help(vocab, rest[0]); (h.ok ? process.stdout : process.stderr).write(h.text); console.error('§DOOR help topic=' + JSON.stringify(rest[0].replace(/^\s*(help|\?)/, '').trim()) + ' ok=' + h.ok); process.exit(h.ok ? 0 : 1);
    }
    if (!script && !o.confirm && !o.claims && rest.length !== 1) { console.error(M('door.usage')); process.exit(2); }
    // §12.14 --dry: the whole file runs on a COPY (the op-log named by BIM_OBJECT_OPLOG, this folder's own files, a new journal) in a temp folder; a later line sees an earlier line's write; the copy is deleted at the end
    let dry = null;
    if (o.dry) {
      if (!script) { console.error('§DOOR FAIL ' + M('door.dry_needs_script')); process.exit(2); }
      const real = process.env.BIM_OBJECT_OPLOG;
      if (!real) { const why = M('door.dry_needs_oplog'); console.error('§DOOR dry refused ' + why); console.log(JSON.stringify({ request: null, verb: null, actor: o.actor, status: 'refused', why, dry: true })); process.exit(3); }
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'door-dry-')), here = process.cwd(); let files = 0, bytes = 0;
      fs.readdirSync(here).forEach(n => { const s = path.join(here, n); let st; try { st = fs.statSync(s); } catch (e) { return; } if (st.isFile()) { fs.copyFileSync(s, path.join(tmp, n)); files++; bytes += st.size; } });
      const log = path.join(tmp, '.door_dry_oplog.jsonl'); if (fs.existsSync(real)) fs.copyFileSync(real, log); else fs.writeFileSync(log, '');
      if (BREAK() !== 'dry_real') process.env.BIM_OBJECT_OPLOG = log;
      if (script !== '-') script = path.resolve(script);
      o.journal = path.join(tmp, '.door_dry_journal.jsonl'); process.chdir(tmp);
      dry = { tmp, files, bytes, real };
      console.error('§DOOR dry copy=' + tmp + ' files=' + files + ' bytes=' + bytes + ' oplog=' + (BREAK() === 'dry_real' ? real + ' (BREAK dry_real: the REAL log)' : log) + ' (subfolders are not copied)');
      process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* gone */ } });
    }
    let door; try { door = createDoor({ journal: o.journal, dry: !!o.dry }); } catch (e) { console.error('§DOOR FAIL ' + e.message); process.exit(1); }
    if (o.claims) { const c = door.claims(); console.error('§DOOR claims held=' + c.length + ' journal=' + door.journalFile); console.log(JSON.stringify({ claims: c })); process.exit(0); }
    if (o.confirm) { const e = await door.confirm(o.confirm, o); console.log(JSON.stringify(e)); process.exit(e.status === 'ok' ? 0 : (e.status === 'error' ? 1 : 3)); }
    // one line's output: stdout in the chosen form; a line that is not ok, or has no rows for the form, writes no file (and says so)
    const folder = dry ? dry.tmp : (script && script !== '-' ? path.dirname(path.resolve(script)) : process.cwd());
    const emit = (e, f, file, append) => {
      const txt = R ? R.render(e, f) : JSON.stringify(e) + '\n';
      if (txt == null) { console.error('§DOOR out form=' + f + ' no rows in this answer' + (file ? '; ' + file + ' not written' : '')); if (!file) console.log(JSON.stringify(e)); return; }
      if (!file) { process.stdout.write(txt); return; }
      if (e.status !== 'ok') { console.error('§DOOR out ' + file + ' not written: status=' + e.status); process.stdout.write(JSON.stringify(e) + '\n'); return; }
      const p = R.inside(folder, file); if (!p) { console.error('§DOOR out ' + file + ' refused: leaves the folder ' + folder); process.stdout.write(JSON.stringify(e) + '\n'); return; }
      fs.mkdirSync(path.dirname(p), { recursive: true }); (append ? fs.appendFileSync : fs.writeFileSync)(p, txt); console.error('§DOOR out ' + p + ' form=' + f + ' bytes=' + Buffer.byteLength(txt) + (append ? ' appended' : ''));
    };
    let envs;
    if (script) {   // a line may end `> file` or `>> file`: that line's rendering goes to the file (form follows the name); the run itself is unchanged
      const text = script === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(script, 'utf8'); envs = [];
      const scope = new Map(); let n = 0, worstStatus = null;
      for (const raw of text.split('\n')) {
        const m = /^(.*?)\s+(>>?)\s*(\S+)\s*$/.exec(raw), line = m ? m[1] : raw, c = Object.assign({}, o, { scope, request: o.request ? o.request + '.' + (++n) : undefined });
        const e = await door.runLine(line, c); if (!e) continue; envs.push(e); worstStatus = e.status;
        if (m) emit(e, R.formOf(m[3]), m[3], m[2] === '>>'); else emit(e, form, outFile, false);
        if (e.status !== 'ok' && BREAK() !== 'continue') break;
      }
      if (dry) console.error('§DOOR dry done lines=' + envs.length + ' last=' + worstStatus + ' copy deleted; the real op-log ' + dry.real + ' was not touched');
      process.exit(!envs.length || worstStatus === 'error' ? 1 : (worstStatus === 'ok' ? 0 : 3));
    }
    envs = [await door.runLine(rest[0], o)].filter(Boolean);
    envs.forEach(e => emit(e, form, outFile, false));
    const worst = envs.length ? envs[envs.length - 1].status : 'error';
    process.exit(worst === 'ok' ? 0 : (worst === 'error' ? 1 : 3));
  })().catch(e => { console.error('§DOOR FAIL ' + (e && e.stack || e)); process.exit(1); });
}
