// ⚠ DO NOT REMOVE — WITNESS W-ERP-TALK (prompts/NLP_GUIDED_CATEGORIES.md §G18 (4b) "ERP Talk = the CtxHelp How To box"). READ erp/tests/witness_erp_talk.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the ERP gets Talk THROUGH its existing How To box — the How To core answers, the card's own links act, nl/voice.js is reused unchanged — with no
//   second answer engine. A spoken menu name must ask the How To; "yes" must run the card's FIRST action, "no" move to the next; nothing outside the list acts; the keywords do so.
// RUN: node erp/tests/witness_erp_talk.js   (node: erp/howto_talk.js's facade over a stub How To core that returns real card shapes + nl/voice.js with a recording speaker)
//   T1 list 2 = the menu leaves + the card's action phrases + the keywords, no duplicates (case-folded)
//   T2 a window card → "Sales Order is a window." and choices ["open Sales Order", "new Sales Order"]; a card without New → no "new" choice; an action card names action + window
//   T3 voice "Sales Order" → asked once; the walk says "Do you wish to open Sales Order?"; "yes" → the card's 'win' link ran once · again: "no" then "yes" → the 'new' link ran once
//   T4 an unknown spoken word → the How To was not asked, no link ran
//   T5 keywords: "Menu" → showMenu once · "reset" → clear once · "shutdown" once → close 0 · "shutdown" twice → close once
//   MUT (red control) the facade with o.mut='closeOnFirst' → T5's single-shutdown judge must FAIL
// VERDICT: §W-ERP-TALK checks=5 fail=<n> red=<k>/1 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path');
const HT = require(path.join(__dirname, '..', 'howto_talk.js')), V = require(path.join(__dirname, '..', '..', 'nl', 'voice.js'));
const LOG = path.join(__dirname, 'witness_erp_talk.log'), out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LEAVES = ['Sales Order', 'Purchase Order', 'Business Partner', 'Product', 'Generate Shipments'];
// real card shapes (help_search.js card: window {id,name}, process {id,name,report}, action {code,name,description}, dym [names])
const CARDS = {
  'sales order': { card: { window: { id: 143, name: 'Sales Order' }, action: null, process: null, dym: [] }, links: [['win', 143, 'Sales Order'], ['new', 143, 'New']] },
  'product': { card: { window: { id: 140, name: 'Product' }, action: null, process: null, dym: [] }, links: [['win', 140, 'Product']] },
  'close a sales order': { card: { window: { id: 143, name: 'Sales Order' }, action: { code: 'CL', name: 'Close', description: 'Finally close this document' }, process: null, dym: [] }, links: [['win', 143, 'Sales Order']] },
};
function rig(extra) {
  const ran = [], asked = [], said = [], calls = { menu: 0, clear: 0, close: 0 };
  const F = HT.facade(Object.assign({ leaves: () => LEAVES.slice(),
    howtoAsk: q => { asked.push(q); const k = CARDS[q.toLowerCase()]; if (!k) return { card: null, actions: [] };
      return { card: k.card, actions: k.links.map(([kind, id, txt]) => ({ p: (kind === 'new' ? 'new ' + k.card.window.name : kind === 'proc' ? 'run ' + txt : 'open ' + txt), kind, id, name: kind === 'new' ? k.card.window.name : txt, run: () => { ran.push(kind + ':' + id); return true; } })) }; },
    showMenu: () => calls.menu++, clear: () => calls.clear++, close: () => calls.close++, log: () => {} }, extra || {}));
  const vc = V.create({ core: F, ask: t => F.ask(t), say: t => { said.push(t); return Promise.resolve(); }, log: () => {}, canSpeak: () => true, walkWhen: () => true, walkWait: 5000 });
  return { F, vc, ran, asked, said, calls };
}
(async () => {
  const res = {}; let red = 0;
  { const r = rig(); await r.F.ask('Sales Order'); const L = r.F.flat(), low = L.map(x => x.toLowerCase());
    res.T1 = LEAVES.every(x => L.includes(x)) && L.includes('open Sales Order') && L.includes('new Sales Order') && HT.KEYS.every(k => L.includes(k)) && new Set(low).size === low.length;
    S((res.T1 ? 'PASS' : 'FAIL') + ' T1 list 2 (' + L.length + '): ' + JSON.stringify(L)); }
  { const r = rig(); const t = await r.F.ask('Sales Order'), ch = r.F.choicesNow(); await r.F.ask('Product'); const ch2 = r.F.choicesNow(); const ta = await r.F.ask('close a sales order');
    res.T2 = t.text === 'Sales Order is a window.' && JSON.stringify(ch) === JSON.stringify(['open Sales Order', 'new Sales Order']) && !ch2.some(x => /^new /.test(x)) && /^Close \(in Sales Order\): Finally close this document\.$/.test(ta.text);
    S((res.T2 ? 'PASS' : 'FAIL') + ' T2 ' + JSON.stringify(t.text) + ' · choices ' + JSON.stringify(ch) + ' · Product choices ' + JSON.stringify(ch2) + ' · action card ' + JSON.stringify(ta.text)); }
  { const r = rig(); await r.vc.final('sales order'); await sleep(30); const firstWalk = r.said.find(s => /^Do you wish to/.test(s)); await r.vc.final('yes'); await sleep(30);
    const a1 = r.ran.slice(); const r2 = rig(); await r2.vc.final('sales order'); await sleep(30); await r2.vc.final('no'); await sleep(30); await r2.vc.final('yes'); await sleep(30);
    res.T3 = r.asked.length === 1 && r.said.includes('Sales Order is a window.') && firstWalk === 'Do you wish to open Sales Order?' && JSON.stringify(a1) === JSON.stringify(['win:143']) && JSON.stringify(r2.ran) === JSON.stringify(['new:143']);
    S((res.T3 ? 'PASS' : 'FAIL') + ' T3 asked ' + JSON.stringify(r.asked) + ' · spoken ' + JSON.stringify(r.said.slice(0, 3)) + ' · yes ran ' + JSON.stringify(a1) + ' · no,yes ran ' + JSON.stringify(r2.ran));
    r.vc.walk([]); r2.vc.walk([]); }
  { const r = rig(); const k = await r.vc.final('banana split'); await sleep(20);
    res.T4 = r.asked.length === 0 && r.ran.length === 0 && k.kind === 'refused'; S((res.T4 ? 'PASS' : 'FAIL') + ' T4 "banana split": ' + JSON.stringify(k) + ' · asked ' + r.asked.length + ' · ran ' + r.ran.length); }
  const single = async extra => { const r = rig(extra); await r.F.ask('shutdown'); return r.calls.close; };
  { const r = rig(); await r.F.ask('Menu'); await r.F.ask('reset'); const one = await single(); const r2 = rig(); await r2.F.ask('shutdown'); await r2.F.ask('close all');
    res.T5 = r.calls.menu === 1 && r.calls.clear === 1 && one === 0 && r2.calls.close === 1;
    S((res.T5 ? 'PASS' : 'FAIL') + ' T5 menu ' + r.calls.menu + ' · clear ' + r.calls.clear + ' · one shutdown → close ' + one + ' · two → close ' + r2.calls.close); }
  { const m = await single({ mut: 'closeOnFirst' }), det = m !== 0; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT closeOnFirst: one shutdown → close ' + m + (det ? ' (T5 judge FAILS as it must)' : '')); }
  const ks = ['T1', 'T2', 'T3', 'T4', 'T5'], fail = ks.filter(k => res[k] !== true).length, v = red < 1 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-ERP-TALK checks=5 fail=' + fail + ' red=' + red + '/1 verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1; setTimeout(() => process.exit(process.exitCode), 50);
})();
