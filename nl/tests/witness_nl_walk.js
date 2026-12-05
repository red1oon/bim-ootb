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
//   W8 speaker off (canSpeak false) → walk() refuses, nothing is spoken
//   MUT (red controls) o.mut='runOnNo' → W2's judge must FAIL (a choice ran on "no") · o.mut='longOffers' (every offer a full sentence, "Or say more.") → W1's and W9's judges must FAIL; else NOT-DETECTED → INCONCLUSIVE
// VERDICT: §W-NL-WALK checks=9 fail=<n> red=<k>/2 verdict=PASS|FAIL|INCONCLUSIVE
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
  { const r = rig({ walkWait: 5000 }); await r.vc.walk(CH); await sleep(20); await r.vc.final(EXTRA); await sleep(20);
    res.W4 = JSON.stringify(r.asked) === JSON.stringify([EXTRA]) && !r.vc.state().walking;
    S((res.W4 ? 'PASS' : 'FAIL') + ' W4 exact term "' + EXTRA + '": ran ' + JSON.stringify(r.asked) + ' · walking=' + r.vc.state().walking); }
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
  const ks = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9'], fail = ks.filter(k => res[k] !== true).length;
  const v = red < 2 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-NL-WALK checks=9 fail=' + fail + ' red=' + red + '/2 verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1;
  setTimeout(() => process.exit(process.exitCode), 50);
})();
