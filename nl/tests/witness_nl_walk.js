// ⚠ DO NOT REMOVE — WITNESS W-NL-WALK (prompts/NLP_GUIDED_CATEGORIES.md §G18 (5) rule 5 "the voice walks the list"). READ THE LOG after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: with the panel swiped down to the pill, the user converses by ear. The app speaks each choice — "Do you want to <choice>?" — one at a time;
//   "no" = the next one, "yes" = run it, an exact list term = run that at once, "stop" = end, "more" = the next 3, "repeat"/"back" = this/previous; nothing else runs.
// RUN: node nl/tests/witness_nl_walk.js   (node, no browser: nl/voice.js over a stub core + a stub speaker that records every spoken line)
//   W1 5 choices, no reply → COMPACT speech (§G18 (4b) follow-up rule 1; expectation CHANGED from three full sentences + "Or say more."): the first offer is the full "Do you want to ask: how many doors?", the later ones are keywords — the bare question "How many walls?", "Show slabs?" — then "More?"; the walk ends by itself
//   W2 "no" after A → B is spoken next, nothing ran
//   W3 "yes" after B → the core ran B exactly once and its reply sentence (core.sayOf) was spoken
//   W4 an exact list term while walking → that term ran, the walk ended
//   W5 "stop" → the walk ended, nothing more is spoken
//   W6 a word outside the list ("banana") → nothing ran, the walk goes on
//   W7 "more" during the first round → the 4th choice is spoken next (as a keyword offer: "How many columns?")
//   W9 (rule 1) a "repeat" says the item in FULL again; the verb alone when only the verb changes ("open Sales Order" → "new Sales Order" = "New?"); a different name in full; "new X" first = "Do you want to create a new X?"
//   W10-W13 (§G18 (9)(c) follow-up 2 rule 5): "next" = "no" (walk choice) · "go" is HELD pending the owner (one consonant from "no"): while walking it is refused and runs nothing · at a FINAL gate ("Say yes to run …") only "yes" runs it; "next" / "go" cancel · "next" is in the recogniser phrases while walking, "go" is not
//   PART D (2026-12-06, prompts/NL_VOICE.md D2) CHANGED three expectations, none deleted, and added W4b: while walking the recogniser hears only the walk words + the OFFERED choice + the any-time words, so
//   (W4) saying the OFFERED term exactly runs it and ends the walk, and (W4b) a different list term is NOT heard while walking ("stop" first) · (W12) the final-gate rig offers the final term as the walk's choice ·
//   (W13) the walking list is the walk words + the offered choice only (no other list term, no "number"), the idle list still holds every term and "number".
//   W8 speaker off (canSpeak false) → walk() refuses, nothing is spoken
//   MUT (red controls) o.mut='runOnNo' → W2's judge must FAIL (a choice ran on "no") · o.mut='longOffers' (every offer a full sentence, "Or say more.") → W1's and W9's judges must FAIL; else NOT-DETECTED → INCONCLUSIVE
// VERDICT: §W-NL-WALK checks=9 fail=<n> red=<k>/3 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path');
const V = require(path.join(__dirname, '..', 'voice.js'));
const LOG = path.join(__dirname, 'witness_nl_walk.log'), out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CH = ['how many doors', 'how many walls', 'show slabs', 'how many columns', 'how many beams'], EXTRA = 'how many stairs';
function rig(o) {
  const said = [], asked = [], logs = [];
  const core = { S: { base: {} }, flat: () => CH.concat([EXTRA, 'what can I say']), consequenceOf: () => 'safe', sayOf: t => 'reply to ' + t.q, choicesNow: () => CH.slice() };
  const vc = V.create(Object.assign({ core, say: t => { said.push(t); return Promise.resolve(); }, ask: q => { asked.push(q); return Promise.resolve({ kind: 'answer', q }); },
    log: s => logs.push(s), walkWait: 25, canSpeak: () => true, walkWhen: () => false }, o || {}));
  return { vc, said, asked, logs };
}
(async () => {
  const res = {}; let red = 0;
  const judgeW1 = r => JSON.stringify(r.said) === JSON.stringify(['Do you want to ask: how many doors?', 'How many walls?', 'Show slabs?', 'More?']) && !r.vc.state().walking && r.asked.length === 0;
  { const r = rig(); await r.vc.walk(CH); await sleep(400);
    res.W1 = judgeW1(r);
    S((res.W1 ? 'PASS' : 'FAIL') + ' W1 spoken ' + JSON.stringify(r.said) + ' · walking=' + r.vc.state().walking + ' · ran ' + r.asked.length); }
  const judgeW2 = r => r.said[1] === 'How many walls?' && r.asked.length === 0;
  { const r = rig({ walkWait: 5000 }); await r.vc.walk(CH); await sleep(20); await r.vc.final('no'); await sleep(20);
    res.W2 = judgeW2(r); S((res.W2 ? 'PASS' : 'FAIL') + ' W2 after "no": ' + JSON.stringify(r.said) + ' · ran ' + JSON.stringify(r.asked)); r.vc.walk([]); }
  { const r = rig({ walkWait: 5000 }); await r.vc.walk(CH); await sleep(20); await r.vc.final('no'); await sleep(20); await r.vc.final('yes'); await sleep(20);
    res.W3 = JSON.stringify(r.asked) === JSON.stringify(['how many walls']) && r.said.indexOf('reply to how many walls') >= 0 && !r.vc.state().walking;
    S((res.W3 ? 'PASS' : 'FAIL') + ' W3 after "yes": ran ' + JSON.stringify(r.asked) + ' · spoken ' + JSON.stringify(r.said.slice(-1)) + ' · walking=' + r.vc.state().walking); }
  { const r = rig({ walkWait: 5000 }); await r.vc.walk(CH); await sleep(20); await r.vc.final(CH[0]); await sleep(20); const r2 = rig({ walkWait: 5000 }); await r2.vc.walk(CH); await sleep(20); const k4 = await r2.vc.final(EXTRA); await sleep(20);
    res.W4 = JSON.stringify(r.asked) === JSON.stringify([CH[0]]) && !r.vc.state().walking;
    S((res.W4 ? 'PASS' : 'FAIL') + ' W4 the OFFERED term "' + CH[0] + '" said exactly: ran ' + JSON.stringify(r.asked) + ' · walking=' + r.vc.state().walking);
    res.W4b = r2.asked.length === 0 && r2.vc.state().walking && k4.kind === 'refused';
    S((res.W4b ? 'PASS' : 'FAIL') + ' W4b a list term that is NOT the offered one "' + EXTRA + '" is not heard while walking (D2: "stop" first): ran ' + r2.asked.length + ' · walking=' + r2.vc.state().walking); r2.vc.walk([]); }
  { const r = rig(); await r.vc.walk(CH); await sleep(5); await r.vc.final('stop'); const n = r.said.length; await sleep(200);
    res.W5 = !r.vc.state().walking && r.said.length === n && r.asked.length === 0;
    S((res.W5 ? 'PASS' : 'FAIL') + ' W5 "stop": spoken after stop ' + (r.said.length - n) + ' · walking=' + r.vc.state().walking); }
  { const r = rig({ walkWait: 5000 }); await r.vc.walk(CH); await sleep(20); const k = await r.vc.final('banana'); await sleep(20);
    res.W6 = r.asked.length === 0 && r.vc.state().walking && k.kind === 'refused';
    S((res.W6 ? 'PASS' : 'FAIL') + ' W6 "banana": ' + JSON.stringify(k) + ' · ran ' + r.asked.length + ' · walking=' + r.vc.state().walking); r.vc.walk([]); }
  { const r = rig({ walkWait: 5000 }); await r.vc.walk(CH); await sleep(20); await r.vc.final('more'); await sleep(20);
    res.W7 = r.said[r.said.length - 1] === 'How many columns?' && r.asked.length === 0;
    S((res.W7 ? 'PASS' : 'FAIL') + ' W7 "more": last spoken ' + JSON.stringify(r.said[r.said.length - 1])); r.vc.walk([]); }
  { const r = rig({ canSpeak: () => false }); const ok = await r.vc.walk(CH); await sleep(100);
    res.W8 = ok === false && r.said.length === 0; S((res.W8 ? 'PASS' : 'FAIL') + ' W8 speaker off: walk()=' + ok + ' · spoken ' + r.said.length); }
  const judgeW9 = r1 => JSON.stringify(r1.said) === JSON.stringify(['Do you want to create a new Business Partner?', 'Open Sales Order?', 'Do you want to open Sales Order?', 'New?', 'More?', 'Run Create Sales Orders from Expense?']);
  const runW9 = async mut => { const r = rig({ walkWait: 5000, mut }); await r.vc.walk(['new Business Partner', 'open Sales Order', 'new Sales Order', 'run Create Sales Orders from Expense']); await sleep(10); await r.vc.final('no'); await sleep(10); await r.vc.final('repeat'); await sleep(10); await r.vc.final('no'); await sleep(10); await r.vc.final('no'); await sleep(10); await r.vc.final('more'); await sleep(10); r.vc.walk([]); return r; };
  { const r = await runW9(); res.W9 = judgeW9(r); S((res.W9 ? 'PASS' : 'FAIL') + ' W9 spoken ' + JSON.stringify(r.said)); }
  { const r = rig({ walkWait: 5000, mut: 'runOnNo' }); await r.vc.walk(CH); await sleep(20); await r.vc.final('no'); await sleep(20);
    const det = !judgeW2(r); if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT runOnNo: W2 judge ' + (det ? 'FAILS as it must' : 'passed') + ' · ran ' + JSON.stringify(r.asked)); r.vc.walk([]); }
  { const r = rig({ mut: 'longOffers' }); await r.vc.walk(CH); await sleep(400); const m9 = await runW9('longOffers'), det = !judgeW1(r) && !judgeW9(m9); if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT longOffers: W1 + W9 judges ' + (det ? 'FAIL as they must' : 'passed') + ' · spoken ' + JSON.stringify(r.said)); }
  // ── W10-W13 ──
  const judgeW10 = r => judgeW2(r) && r.vc.state().walking;
  { const r = rig({ walkWait: 5000 }); await r.vc.walk(CH); await sleep(20); await r.vc.final('next'); await sleep(20);
    res.W10 = judgeW10(r); S((res.W10 ? 'PASS' : 'FAIL') + ' W10 "next" moves like "no": ' + JSON.stringify(r.said) + ' · ran ' + JSON.stringify(r.asked) + ' · walking=' + r.vc.state().walking); r.vc.walk([]); }
  { const r = rig({ walkWait: 5000 }); await r.vc.walk(CH); await sleep(20); const k = await r.vc.final('go'); await sleep(20);
    res.W11 = r.asked.length === 0 && r.vc.state().walking && k.kind === 'refused';
    S((res.W11 ? 'PASS' : 'FAIL') + ' W11 "go" is HELD (not a walk word): ' + JSON.stringify(k) + ' · ran ' + r.asked.length + ' · walking=' + r.vc.state().walking); r.vc.walk([]); }
  const GATE = 'send it', gateRig = async () => {   // a FINAL term waits for "yes"; a walk is going on at the same time
    const said = [], asked = [], core = { S: { base: {} }, flat: () => CH.concat([GATE]), choicesNow: () => CH.slice(), consequenceOf: t => t === GATE ? 'final' : 'safe', sayOf: t => 'reply to ' + t.q, choicesNow: () => CH.slice() };
    const vc = V.create({ core, say: t => { said.push(t); return Promise.resolve(); }, ask: q => { asked.push(q); return Promise.resolve({ kind: 'answer', q }); }, log: () => {}, walkWait: 5000, canSpeak: () => true, walkWhen: () => false });
    await vc.walk([GATE].concat(CH)); await sleep(10); await vc.final(GATE); await sleep(10); return { vc, said, asked }; };   // D2: the final term is the OFFERED choice, said exactly
  { const ws = ['go', 'next', 'maybe']; let good = true; const det = [];
    for (const w of ws) { const r = await gateRig(); const pend = r.vc.state().pending === GATE; await r.vc.final(w); await sleep(10); const ok = pend && r.asked.length === 0 && r.vc.state().pending == null; det.push(w + ':' + (ok ? 'nothing ran' : 'RAN')); if (!ok) good = false; }
    const r = await gateRig(); await r.vc.final('yes'); await sleep(10); const yesRuns = JSON.stringify(r.asked) === JSON.stringify([GATE]); res.W12 = good && yesRuns;
    S((res.W12 ? 'PASS' : 'FAIL') + ' W12 at a final gate "go" / "next" / "maybe" run NOTHING (' + det.join(', ') + ') and "yes" runs it once: ' + JSON.stringify(r.asked)); }
  { let phr = []; const eng = { prepare: async () => true, start: async o => { phr = o.phrases; }, setPhrases: async p => { phr = p; }, stop() {} };
    const core = { S: { base: {} }, flat: () => CH.slice(), consequenceOf: () => 'safe', sayOf: () => null, choicesNow: () => CH.slice(), grammarExtra: () => ['number', 'nine'] };
    const vc = V.create({ core, engine: eng, say: () => Promise.resolve(), ask: q => Promise.resolve({ kind: 'answer', q }), log: () => {}, walkWait: 5000, canSpeak: () => true, walkWhen: () => false });
    await vc.start(); const idle = phr.slice(); await vc.walk(CH); await sleep(20); const walking = phr.slice(); vc.walk([]); vc.stop();
    res.W13 = walking.indexOf('next') >= 0 && walking.indexOf('go') < 0 && idle.indexOf('next') < 0 && walking.indexOf('number') < 0 && idle.indexOf('number') >= 0 && walking.indexOf(CH[0]) >= 0 && CH.slice(1).every(c => walking.indexOf(c) < 0) && CH.every(c => idle.indexOf(c) >= 0);
    S((res.W13 ? 'PASS' : 'FAIL') + ' W13 recogniser phrases while walking = the walk words incl. "next" (not "go") + the offered choice only (idle: every term + "number", no "next"); n=' + walking.length); }
  { const r = rig({ walkWait: 5000, mut: 'nextAsYes' }); await r.vc.walk(CH); await sleep(20); await r.vc.final('next'); await sleep(20);
    const det = !judgeW10(r); if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT nextAsYes: W10 judge ' + (det ? 'FAILS as it must' : 'passed') + ' · ran ' + JSON.stringify(r.asked)); r.vc.walk([]); }
  const ks = ['W1', 'W2', 'W3', 'W4', 'W4b', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12', 'W13'], fail = ks.filter(k => res[k] !== true).length;
  const v = red < 3 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-NL-WALK checks=' + ks.length + ' fail=' + fail + ' red=' + red + '/3 verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1;
  setTimeout(() => process.exit(process.exitCode), 50);
})();
