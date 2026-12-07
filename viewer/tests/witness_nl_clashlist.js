// ⚠ DO NOT REMOVE — WITNESS W-NL-CLASHLIST (prompts/NLP_GUIDED_CATEGORIES.md "G18 (8) build spec 2026-12-07"). READ viewer/tests/witness_nl_clashlist.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the owner's list words by voice — "Clash" opens the viewer's clash list and frames its FIRST entry; "Next" said again and again walks DOWN that list, each entry framed in turn,
//   and past the end says "That was the last one."; "first one" … is the n-th row of the list on screen; a finger tap on a row moves "Next" too (same act); "Send" = "Share" behind the same "Say yes to run Share" gate.
//   A Next that skips or repeats a row, ends silently, runs the walk's "no" instead, or sends without a yes is a defect this must catch.
// SCOPE OF WHAT IS JUDGED HERE: the REAL viewer/find_talk.js facade + the REAL nl/voice.js over a page stub that serves the list (rows = the Clash Matrix's own [data-clash-idx] ids, declared below as
//   independent truth; the REAL matrix on the REAL page — first row id, camera target == the SQL overlap centre — is judged by viewer/tests/probe_nl_clashlist.js).
// RUN: node viewer/tests/witness_nl_clashlist.js
//   L1 "Clash" → the page's listOpen ONCE, the FIRST row framed (== rows[0]), the sentence is the page's own words · L2 "Next" x (N-1) frames rows[1..N-1] in order (frame log == the independent expected sequence)
//   L3 one more "Next" says exactly "That was the last one." and frames nothing; again → the same · L4 "third one" frames rows[2]; a 7th with 5 rows is not a word of the moment (refused)
//   L5 a finger tap on row 2 (the viewer's own current-row moves, the facade is not told) then "Next" → row 3 · L6 (follow-up 2026-12-07) the clash moment's ONE offer is "Do you want to walk there?" (choicesNow == [walk there <row>], never in the recogniser); another question ends the moment
//   (the walk's offers come back, "next" is no longer a word) · L7 by VOICE: "next" in the list moment frames the next row and starts NO walk; without a list "next" is the walk's "no"
//   L8 "send" / "share" by voice: "Say yes to run Share" (both words), 0 shares; "no" 0; "yes" exactly 1; typed ask without the yes is refused, 0 · L9 no clash list: "second one" runs Find's second question row, an
//   unavailable row is said, a row past the end is refused · L10 the list closed on the page → "next" is not a word and frames nothing
//   L11 (only with VOSK_MODEL_TGZ) the small model's lexicon holds every word of the new terms
//   MUT (each must make its check FAIL, else INCONCLUSIVE): skipRow → L2 · repeatRow → L2 · noLast → L3 · offerNotAsked → L7 · nextIsNo → L7 · sendNoGate → L8
// VERDICT: §W-NL-CLASHLIST checks=11 fail=<n> red=<k>/6 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }); return m.exports; };
const LOG = path.join(__dirname, 'witness_nl_clashlist.log'), out = []; const S = m => { out.push(m); console.log(m); };
const ROWS = [3, 4, 7, 9, 12];   // the independent truth: the ids a real list shows ([data-clash-idx] in DOM order; ascending, hidden ones skipped) — an arbitrary non-contiguous sequence so a "+1" shortcut cannot pass
const SENT = id => 'Clash ' + (ROWS.indexOf(id) + 1) + ' of ' + ROWS.length + ': wall and beam.';

function rig(FT, mut) {
  const page = { rows: ROWS.slice(), at: null, frames: [], opens: 0, shares: 0, wtCalls: 0, runs: [], said: [], q: [{ t: 'how many doors', ok: true }, { t: 'show doors', ok: true }, { t: 'how many walls', ok: false }] };
  const F = FT.facade({ mut, log() {}, terms: () => [{ t: 'clash', act: true, clash: true }, { t: 'share', act: true, share: true }, { t: 'send', act: true, share: true }].concat(page.q.filter(x => x.ok).map(x => ({ t: x.t, dq: 'count' }))),
    run: async t => { page.runs.push(t); return { verdict: 'OK', summary: '1 — ' + t, plan: null }; },
    listOpen: async () => { page.opens++; page.rows = ROWS.slice(); const id = page.rows[0]; page.at = id; page.frames.push(id); return { ok: true, rows: page.rows.length, id, text: SENT(id) }; },
    listRows: () => page.rows.slice(), listAt: () => page.at,
    listFrame: id => { if (page.rows.indexOf(id) < 0) return null; page.at = id; page.frames.push(id); return { id, pos: page.rows.indexOf(id) + 1, of: page.rows.length, text: SENT(id) }; },
    rowsOnScreen: () => page.q, walkThere: async () => { page.wtCalls++; return { ok: true, steps: 7 }; }, walkThereOn: () => false, glasses: () => false, share: async () => { page.shares++; return { ok: true, text: 'Sharing this clash.' }; } });
  let phr = [], eng = { prepare: async () => true, start: async o => { phr = o.phrases; }, setPhrases: async p => { phr = p; }, stop() {} };
  const v = V.create({ core: F, engine: eng, mut, say: async t => { page.said.push(t); }, canSpeak: () => true, walkWhen: () => true, walkWait: 600000, ask: t => F.ask(t), log() {}, silenceMs: 1e9, idleStopMs: 1e9 });
  return { page, F, v, phrases: () => phr.slice() };
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let nJudged = 0;

async function L1(FT, mut) { const r = rig(FT, mut); const t = await r.F.ask('clash'); nJudged += r.page.rows.length;
  return { ok: r.page.opens === 1 && eq(r.page.frames, [ROWS[0]]) && t.kind === 'answer' && t.sentence === 'Clash analysis. ' + SENT(ROWS[0]) && r.F.sayOf(t) === 'Clash analysis. ' + SENT(ROWS[0]), opens: r.page.opens, frames: r.page.frames, said: r.F.sayOf(t) }; }
async function L2(FT, mut) { const r = rig(FT, mut); await r.F.ask('clash'); const sayn = [];
  for (let i = 0; i < ROWS.length - 1; i++) sayn.push((await r.F.ask('next')).sentence);
  const want = ROWS.slice(0, ROWS.length); return { ok: eq(r.page.frames, want) && eq(sayn, ROWS.slice(1).map(SENT)), frames: r.page.frames, want }; }
async function L3(FT, mut) { const r = rig(FT, mut); await r.F.ask('clash'); for (let i = 0; i < ROWS.length - 1; i++) await r.F.ask('next'); const n0 = r.page.frames.length;
  const e1 = await r.F.ask('next'), e2 = await r.F.ask('next');
  return { ok: r.page.frames.length === n0 && e1.sentence === 'That was the last one.' && e2.sentence === 'That was the last one.' && r.F.sayOf(e1) === 'That was the last one.', said: [e1.sentence, e2.sentence], extraFrames: r.page.frames.length - n0 }; }
async function L4(FT, mut) { const r = rig(FT, mut); await r.F.ask('clash'); const t = await r.F.ask('third one'), flat = r.F.flat().map(x => x.toLowerCase()), sixth = await r.F.ask('sixth one');
  return { ok: r.page.frames[r.page.frames.length - 1] === ROWS[2] && flat.indexOf('fifth one') >= 0 && flat.indexOf('sixth one') < 0 && sixth.kind === 'refusal' && r.page.frames.length === 2, frames: r.page.frames, sixth: sixth.kind }; }
async function L5(FT, mut) { const r = rig(FT, mut); await r.F.ask('clash'); r.page.at = ROWS[1]; /* the finger tap: the viewer's own current row moves; the facade is not told */ await r.F.ask('next');
  return { ok: r.page.frames[r.page.frames.length - 1] === ROWS[2], frames: r.page.frames }; }
async function L6(FT, mut) { const r = rig(FT, mut); await r.F.ask('clash'); const during = r.F.choicesNow(12), oo = during.length ? r.F.offerOf(during[0]) : null; await r.F.ask('how many doors'); const after = r.F.choicesNow(12), flat = r.F.flat().map(x => x.toLowerCase());
  return { ok: during.length === 1 && new RegExp('^walk there ' + ROWS[0] + '#\\d+$').test(during[0]) && !!oo && oo.line === 'Do you want to walk there?' && oo.spoken === false && after.length > 0 && after.every(t => !/^walk there/.test(t)) && flat.indexOf('next') < 0 && flat.indexOf('walk there') < 0, during, line: oo && oo.line, after: after.length, nextAfter: flat.indexOf('next') >= 0 }; }
// L7 (HUD Step 1d follow-up, owner 2026-12-07): the clash framing OFFERS "Do you want to walk there?" (a leading question); "next" frames the NEXT row (not the walk's "no") and offers again; "no" / "stop" end the offer, frame nothing and walk nowhere;
//   "yes" runs the route once; the recogniser holds no "walk there" and no list-"yes"; without a list "next" is still the walk's "no".
// layers build 2026-12-07 (prompts/NLP_GUIDED_CATEGORIES.md): "no" to the walk-there offer = the item ran out -> the voice offers "Go back to clash analysis?" (w2 walking, said2)
async function L7(FT, mut) { const r = rig(FT, mut); await r.v.start(); await r.v.final('clash'); const f0 = r.page.frames.length, said0 = r.page.said.slice(), w0 = r.v.state().walking, ph0 = r.phrases(); await r.v.final('next'); const f1 = r.page.frames.slice(), w1 = r.v.state().walking, said1 = r.page.said.slice();
  await r.v.final('no'); const w2 = r.v.state().walking, f2 = r.page.frames.length, c2 = r.page.wtCalls, said2 = r.page.said.slice(-1)[0]; await r.v.final('next'); const f3 = r.page.frames.slice(), w3 = r.v.state().walking;
  await r.v.final('stop'); const w4 = r.v.state().walking, c4 = r.page.wtCalls; await r.v.final('next'); const w5 = r.v.state().walking; await r.v.final('yes'); const c5 = r.page.wtCalls; r.v.stop();
  const r2 = rig(FT, mut); await r2.v.final('how many doors'); await r2.v.walk(['how many doors', 'show doors']); const x1 = r2.v.state().walking; await r2.v.final('next'); const noFrame = r2.page.frames.length === 0;
  return { ok: said0.indexOf('Do you want to walk there?') >= 0 && w0 && eq(r.page.frames.slice(0, 1), [ROWS[0]]) && eq(f1, [ROWS[0], ROWS[1]]) && w1 && said1.filter(x => x === 'Do you want to walk there?').length === 2 && w2 && said2 === 'Go back to clash analysis?' && f2 === 2 && c2 === 0 && eq(f3, [ROWS[0], ROWS[1], ROWS[2]]) && w3 && !w4 && c4 === 0 && w5 && c5 === 1 /* after "stop", "next" frames and offers again; its yes runs the route ONCE */ &&
    ph0.indexOf('walk there') < 0 && !ph0.some(t => /^walk there/.test(t)) && ph0.indexOf('yes') >= 0 && ph0.indexOf('no') >= 0 && ph0.indexOf('stop') >= 0 && x1 && noFrame, frames: f3, walking: [w0, w1, w2, w3, w4, w5], offers: said1.filter(x => x === 'Do you want to walk there?').length, wtCalls: [c2, c4, c5], noListWalk: [x1, noFrame] }; }
// L7c: a clash framed AGAIN (the ordinal back to the first one, after its offer was declined) is offered again — the voice's offer memory never swallows a new framing
async function L7c(FT, mut) { const r = rig(FT, mut); await r.v.start(); await r.v.final('clash'); await r.v.final('no'); await r.v.final('first one'); const w = r.v.state().walking, n = r.page.said.filter(x => x === 'Do you want to walk there?').length; r.v.stop(); return { ok: w && n === 2 && eq(r.page.frames, [ROWS[0], ROWS[0]]), walking: w, offers: n, frames: r.page.frames }; }
async function L7b(FT, mut) { const r = rig(FT, mut); await r.v.start(); await r.v.final('clash'); await r.v.final('yes'); const calls = r.page.wtCalls, said = r.page.said.slice(); r.v.stop(); return { ok: calls === 1 && said.indexOf('Do you want to walk there?') >= 0, calls }; }
async function L8(FT, mut) { const R = {};
  for (const w of ['send', 'share']) { const r = rig(FT, mut); await r.v.final('clash'); await r.v.final(w); const s0 = r.page.shares, said = r.page.said.slice(), g = said.indexOf('Say yes to run Share') >= 0;
    await r.v.final('no'); const s1 = r.page.shares; const r2 = rig(FT, mut); await r2.v.final(w); await r2.v.final('yes'); const s2 = r2.page.shares; const typed = rig(FT, mut); const t = await typed.F.ask(w);
    R[w] = { s0, g, s1, s2, typed: typed.page.shares, tk: t.kind }; }
  const ok = ['send', 'share'].every(w => R[w].s0 === 0 && R[w].g && R[w].s1 === 0 && R[w].s2 === 1 && R[w].typed === 0 && R[w].tk === 'info'); return { ok, R }; }
async function L9(FT, mut) { const r = rig(FT, mut); const a = await r.F.ask('second one'), b = await r.F.ask('third one'), c = await r.F.ask('fourth one');
  return { ok: eq(r.page.runs, ['show doors']) && b.sentence === 'That one is not available.' && c.kind === 'refusal' && r.page.frames.length === 0, runs: r.page.runs, b: b.sentence, c: c.kind }; }
async function L10(FT, mut) { const r = rig(FT, mut); await r.F.ask('clash'); r.page.rows = []; const n = await r.F.ask('next'), flat = r.F.flat().map(x => x.toLowerCase());
  return { ok: n.kind === 'refusal' && flat.indexOf('next') < 0 && r.page.frames.length === 1, kind: n.kind, frames: r.page.frames.length }; }

// L11 (judged only when VOSK_MODEL_TGZ is given, outside the repo): the small English model's own lexicon (graph/Gr.fst symbol table, the reader of witness_voice_pkg_vosk.js Q1) holds every WORD of the new terms —
//   a word the recogniser cannot output could never be heard. Truth = the model's symbol table, words = split from the facade's own list-moment grammar (never hand-listed).
function lexicon(tgz) { const os = require('os'), cp = require('child_process'); const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clash-lex-')); let lex = null;
  try { cp.execFileSync('tar', ['-xzf', tgz, '-C', tmp, '--wildcards', '*/graph/Gr.fst']); const f = cp.execSync('find ' + tmp + ' -name Gr.fst').toString().trim(), buf = fs.readFileSync(f), key = Buffer.from('exp/chain_a/tdnn/lgraph/words.txt'), i = buf.indexOf(key);
    if (i > 0) { let p = i + key.length + 16; lex = new Set(); const cnt = Number(buf.readBigInt64LE(i + key.length + 8)); for (let k = 0; k < cnt; k++) { const l = buf.readInt32LE(p); p += 4; lex.add(buf.toString('utf8', p, p + l)); p += l + 8; } } } catch (e) { lex = null; }
  fs.rmSync(tmp, { recursive: true, force: true }); return lex; }
async function L11(FT) { const tgz = process.env.VOSK_MODEL_TGZ; if (!tgz) return { judged: false, why: 'VOSK_MODEL_TGZ not set' }; const lex = lexicon(tgz); if (!lex || !lex.size) return { judged: false, why: 'the lexicon could not be read' };
  const r = rig(FT, null); await r.F.ask('clash'); r.page.rows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];   // a list long enough for every ordinal word (first … ninth)
  const words = [...new Set(r.F.flat().filter(t => /^(clash|share|send|next|\w+ one)$/i.test(t)).flatMap(t => t.toLowerCase().split(/\s+/)))], missing = words.filter(w => !lex.has(w));
  return { judged: true, ok: missing.length === 0 && words.length >= 14, words: words.length, missing, lex: lex.size }; }

(async () => {
  const FT = loadFT(FTsrc), res = {}, det = {};
  const CASES = { L1, L2, L3, L4, L5, L6, L7, L7b, L7c, L8, L9, L10 };
  for (const k of Object.keys(CASES)) { const o = await CASES[k](FT, null); res[k] = o.ok; S((o.ok ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(o).slice(0, 300)); }
  const mutate = (from, to) => { if (FTsrc.split(from).length < 2) return null; return loadFT(FTsrc.split(from).join(to)); };
  const MUTS = [['skipRow', 'L2', 'Next advances by two rows'], ['repeatRow', 'L2', 'Next stays on the same row'], ['noLast', 'L3', 'past the end says nothing'], ['offerNotAsked', 'L7', 'a framed clash is not offered "Do you want to walk there?"'], ['nextIsNo', 'L7', '"next" after the offer is the walk\'s "no" (the clash does not advance)'], ['sendNoGate', 'L8', '"send" runs Share without a yes']];
  let red = 0;
  for (const [m, k, what] of MUTS) { const o = await CASES[k](FT, m), d = !o.ok; if (d) red++; S((d ? 'PASS' : 'NOT-DETECTED') + ' MUT ' + m + ' (' + what + '): ' + k + (d ? ' FAILS as it must — ' + JSON.stringify(o).slice(0, 200) : ' did not notice')); }
  const o11 = await L11(FT); S(o11.judged ? (o11.ok ? 'PASS' : 'FAIL') + ' L11 the recogniser\'s lexicon (' + o11.lex + ' symbols) holds all ' + o11.words + ' words of the new terms' + (o11.missing.length ? ' · MISSING ' + JSON.stringify(o11.missing) : '') : 'NOT-JUDGED L11 (' + o11.why + ') — set VOSK_MODEL_TGZ to judge it'); if (o11.judged && !o11.ok) res.L11 = false;
  const fail = Object.keys(CASES).filter(k => res[k] !== true).length + (res.L11 === false ? 1 : 0), v = nJudged === 0 || red < MUTS.length ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-NL-CLASHLIST checks=12 fail=' + fail + ' red=' + red + '/' + MUTS.length + ' rowsJudged=' + nJudged + ' lexicon=' + (o11.judged ? 'judged' : 'not-judged') + ' verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1; setTimeout(() => process.exit(process.exitCode), 50);
})();
