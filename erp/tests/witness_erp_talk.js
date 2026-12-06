// ⚠ DO NOT REMOVE — WITNESS W-ERP-TALK (prompts/NLP_GUIDED_CATEGORIES.md §G18 (4b) "ERP Talk = the CtxHelp How To box"). READ erp/tests/witness_erp_talk.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the ERP gets Talk THROUGH its existing How To box — the How To core answers, the card's own links act, nl/voice.js is reused unchanged — with no
//   second answer engine. A spoken menu name must ask the How To; "yes" must run the card's FIRST action, "no" move to the next; nothing outside the list acts; the keywords do so.
// RUN: node erp/tests/witness_erp_talk.js   (node: erp/howto_talk.js's facade over a stub How To core that returns real card shapes + nl/voice.js with a recording speaker)
//   T1 list 2 = the menu leaves + the card's action phrases + the keywords, no duplicates (case-folded)
//   T2 (compact, §G18 (4b) follow-up rule 1 — expectation CHANGED from "Sales Order is a window." / "Close (in Sales Order): …") a window card → ONE sentence "Sales Order: a window." (the process of the card is not spoken), choices ["open Sales Order", "new Sales Order"]; a card without New → no "new" choice; a process-only card → "<name>: a process."; an action card → "Close: <first description sentence>."
//   T3 voice "Sales Order" → asked once; the walk's FIRST offer is "Do you want to open Sales Order?", the LATER one "New?" (rule 1); "yes" → the card's 'win' link ran once · again: "no" then "yes" → the 'new' link ran once
//   T6 (rule 2) a walk over ["new Business Partner"] → first offer "Do you want to create a new Business Partner?"; a different name later → verb + name ("Run Create Sales Orders from Expense?")
//   T7 (rule 3) after "yes" the opened action is not offered again: the restarted walk offers only the rest; a card with one action → nothing offered after "Opening Product." (walk quiet)
//   T8 (rule 4) typed question: Listening + speaker on → spoken (the compact sentence) · no session → silent · speaker off → silent
//   T9 (rule 7) engine choice with a stub SpeechRecognition.available: 'available' → native (the engine's prepare is never called, no consent) · 'downloadable'/'unavailable' → the engine
//   T10 (§G18 (9)(c) follow-up 2 rule 2) voice "number nine nine zero zero zero one" → the How To is asked `#990001` ONCE and the page's own sentence is spoken ("Project 990001: opened."); "nine" alone / "number" alone / "number nine [unk]" ask NOTHING; the recogniser grammar gets "number" + the digit words, list 2 does not; a facade ask "number 990001" asks `#990001`
//   T4 an unknown spoken word → the How To was not asked, no link ran
//   T5 keywords: "Menu" → showMenu once · "reset" → clear once · "shutdown" once → close 0 · "shutdown" twice → close once
//   MUT (red controls) closeOnFirst → T5's judge FAILS · noOpen (no open vocabulary) / noNumber (facade ask does not map) / digitsInList (the digit words in list 2) → T10's judge FAILS · reoffer (the acted phrase stays in choicesNow) → T7's judge FAILS · typedSilent → T8's judge FAILS · preferNative off (the old engine-first start) → T9's judge FAILS
// VERDICT: §W-ERP-TALK checks=9 fail=<n> red=<k>/7 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path');
const HT = require(path.join(__dirname, '..', 'howto_talk.js')), V = require(path.join(__dirname, '..', '..', 'nl', 'voice.js'));
const LOG = path.join(__dirname, 'witness_erp_talk.log'), out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LEAVES = ['Sales Order', 'Purchase Order', 'Business Partner', 'Product', 'Generate Shipments'];
// real card shapes (help_search.js card: window {id,name}, process {id,name,report}, action {code,name,description}, dym [names])
const CARDS = {
  'sales order': { card: { window: { id: 143, name: 'Sales Order' }, action: null, process: { id: 200, name: 'Create Sales Orders from Expense', report: false }, dym: [] }, links: [['win', 143, 'Sales Order'], ['new', 143, 'New']] },
  'expense': { card: { window: null, action: null, process: { id: 200, name: 'Create Sales Orders from Expense', report: false }, dym: [] }, links: [['proc', 200, 'Create Sales Orders from Expense']] },
  'product': { card: { window: { id: 140, name: 'Product' }, action: null, process: null, dym: [] }, links: [['win', 140, 'Product']] },
  'close a sales order': { card: { window: { id: 143, name: 'Sales Order' }, action: { code: 'CL', name: 'Close', description: 'Finally close this document' }, process: null, dym: [] }, links: [['win', 143, 'Sales Order']] },
};
function rig(extra) {
  const ran = [], asked = [], said = [], calls = { menu: 0, clear: 0, close: 0 };
  const F = HT.facade(Object.assign({ leaves: () => LEAVES.slice(),
    howtoAsk: q => { asked.push(q); const k = CARDS[q.toLowerCase()]; if (!k) return { card: null, actions: [] };
      return { card: k.card, actions: k.links.map(([kind, id, txt]) => ({ p: (kind === 'new' ? 'new ' + k.card.window.name : kind === 'proc' ? 'run ' + txt : 'open ' + txt), kind, id, name: kind === 'new' ? k.card.window.name : txt, run: () => { ran.push(kind + ':' + id); return true; } })) }; },
    cardOf: q => { const k = CARDS[q.toLowerCase()]; return k ? k.card : null; },
    showMenu: () => calls.menu++, clear: () => calls.clear++, close: () => calls.close++, log: () => {} }, extra || {}));
  const vc = V.create({ core: F, ask: t => F.ask(t), say: t => { said.push(t); return Promise.resolve(); }, log: () => {}, canSpeak: () => true, walkWhen: () => true, walkWait: 5000, mut: extra && extra.vmut });
  return { F, vc, ran, asked, said, calls };
}
(async () => {
  const res = {}; let red = 0;
  { const r = rig(); await r.F.ask('Sales Order'); const L = r.F.flat(), low = L.map(x => x.toLowerCase());
    res.T1 = LEAVES.every(x => L.includes(x)) && L.includes('open Sales Order') && L.includes('new Sales Order') && HT.KEYS.every(k => L.includes(k)) && new Set(low).size === low.length;
    S((res.T1 ? 'PASS' : 'FAIL') + ' T1 list 2 (' + L.length + '): ' + JSON.stringify(L)); }
  { const r = rig(); const t = await r.F.ask('Sales Order'), ch = r.F.choicesNow(); await r.F.ask('Product'); const ch2 = r.F.choicesNow(); const ta = await r.F.ask('close a sales order'), tp = await r.F.ask('expense');
    res.T2 = t.text === 'Sales Order: a window.' && JSON.stringify(ch) === JSON.stringify(['open Sales Order', 'new Sales Order']) && !ch2.some(x => /^new /.test(x)) && ta.text === 'Close: Finally close this document.' && tp.text === 'Create Sales Orders from Expense: a process.';
    S((res.T2 ? 'PASS' : 'FAIL') + ' T2 ' + JSON.stringify(t.text) + ' · choices ' + JSON.stringify(ch) + ' · Product choices ' + JSON.stringify(ch2) + ' · action card ' + JSON.stringify(ta.text) + ' · process card ' + JSON.stringify(tp.text)); }
  { const r = rig(); await r.vc.final('sales order'); await sleep(30); const firstWalk = r.said.find(s => /^Do you want to/.test(s)); await r.vc.final('yes'); await sleep(30);
    const a1 = r.ran.slice(); const r2 = rig(); await r2.vc.final('sales order'); await sleep(30); await r2.vc.final('no'); await sleep(30); await r2.vc.final('yes'); await sleep(30);
    res.T3 = r.asked.length === 1 && r.said.includes('Sales Order: a window.') && firstWalk === 'Do you want to open Sales Order?' && r2.said.includes('New?') && !r2.said.some(x => /^Do you want to (create a new|new)/.test(x)) && JSON.stringify(a1) === JSON.stringify(['win:143']) && JSON.stringify(r2.ran) === JSON.stringify(['new:143']);
    S((res.T3 ? 'PASS' : 'FAIL') + ' T3 asked ' + JSON.stringify(r.asked) + ' · spoken ' + JSON.stringify(r.said.slice(0, 3)) + ' · yes ran ' + JSON.stringify(a1) + ' · no,yes ran ' + JSON.stringify(r2.ran) + ' · second walk spoken ' + JSON.stringify(r2.said.slice(0, 4)));
    r.vc.walk([]); r2.vc.walk([]); }
  { const r = rig(); const k = await r.vc.final('banana split'); await sleep(20);
    res.T4 = r.asked.length === 0 && r.ran.length === 0 && k.kind === 'refused'; S((res.T4 ? 'PASS' : 'FAIL') + ' T4 "banana split": ' + JSON.stringify(k) + ' · asked ' + r.asked.length + ' · ran ' + r.ran.length); }
  const single = async extra => { const r = rig(extra); await r.F.ask('shutdown'); return r.calls.close; };
  { const r = rig(); await r.F.ask('Menu'); await r.F.ask('reset'); const one = await single(); const r2 = rig(); await r2.F.ask('shutdown'); await r2.F.ask('close all');
    res.T5 = r.calls.menu === 1 && r.calls.clear === 1 && one === 0 && r2.calls.close === 1;
    S((res.T5 ? 'PASS' : 'FAIL') + ' T5 menu ' + r.calls.menu + ' · clear ' + r.calls.clear + ' · one shutdown → close ' + one + ' · two → close ' + r2.calls.close); }
  { const r = rig(); await r.vc.walk(['new Business Partner', 'open Sales Order', 'new Sales Order', 'run Create Sales Orders from Expense']); await sleep(10); await r.vc.final('no'); await sleep(10); await r.vc.final('no'); await sleep(10); await r.vc.final('no'); await sleep(10); await r.vc.final('more'); await sleep(10);
    const sp = r.said.filter(x => !/^Sales Order/.test(x));
    res.T6 = JSON.stringify(sp) === JSON.stringify(['Do you want to create a new Business Partner?', 'Open Sales Order?', 'New?', 'More?', 'Run Create Sales Orders from Expense?']);
    S((res.T6 ? 'PASS' : 'FAIL') + ' T6 spoken ' + JSON.stringify(sp)); r.vc.walk([]); }
  const T7 = async extra => { const r = rig(extra); await r.vc.final('sales order'); await sleep(20); await r.vc.final('yes'); await sleep(40); const afterYes = r.said.slice(r.said.indexOf('Opening Sales Order.') + 1); r.vc.walk([]);
    const q = rig(extra); await q.vc.final('product'); await sleep(20); await q.vc.final('yes'); await sleep(40); const tail = q.said.slice(q.said.indexOf('Opening Product.') + 1); const walking = q.vc.state().walking; q.vc.walk([]);
    return { afterYes, tail, walking, ok: afterYes.length > 0 && !afterYes.some(x => /open Sales Order/i.test(x)) && afterYes[0] === 'Do you want to create a new Sales Order?' && tail.length === 0 && !walking }; };
  { const t = await T7(); res.T7 = t.ok; S((res.T7 ? 'PASS' : 'FAIL') + ' T7 after "yes" on open Sales Order, spoken ' + JSON.stringify(t.afterYes) + ' · one-action card (Product) after "Opening Product." spoken ' + JSON.stringify(t.tail) + ' · walking=' + t.walking); }
  const T8 = async extra => { const r = rig(extra), on = r.F.typed('Sales Order', { listening: true, speaker: true }), nos = r.F.typed('Sales Order', { listening: false, speaker: true }), spk = r.F.typed('Sales Order', { listening: true, speaker: false }), blank = r.F.typed('  ', { listening: true, speaker: true });
    return { on, nos, spk, blank, ok: !!on && on.spoken === true && on.text === 'Sales Order: a window.' && nos.spoken === false && nos.reason === 'no-session' && spk.spoken === false && spk.reason === 'speaker-off' && blank === null }; };
  { const t = await T8(); res.T8 = t.ok; S((res.T8 ? 'PASS' : 'FAIL') + ' T8 typed: listening → ' + JSON.stringify(t.on) + ' · no session → ' + JSON.stringify(t.nos) + ' · speaker off → ' + JSON.stringify(t.spk)); }
  const T9 = async (availState, extra) => { let prepared = 0, started = 0, nativeStarted = 0, logs = [];
    function SR() { this.start = () => { nativeStarted++; }; this.stop = () => {}; this.processLocally = false; } SR.available = async () => availState; SR.install = async () => false;
    const eng = { name: 'stub-vosk', prepare: async () => { prepared++; return true; }, start: async () => { started++; }, stop() {}, setPhrases: async () => {} };
    const F = HT.facade({ leaves: () => LEAVES.slice(), howtoAsk: () => ({ card: null, actions: [] }), log: () => {} });
    const vc = V.create(Object.assign({ core: F, ask: t => F.ask(t), say: () => Promise.resolve(), log: s => logs.push(s), canSpeak: () => true, walkWhen: () => false, SR, engine: eng, preferNative: true }, extra || {}));
    const ok = await vc.start(); const st = vc.state(); vc.stop(); return { ok, native: st.native, phase: st.phase, prepared, started, nativeStarted, line: logs.find(l => /engine=/.test(l)) }; };
  const judgeT9 = (a, b) => a.ok && a.native === true && a.prepared === 0 && a.nativeStarted === 1 && b.native === false && b.prepared === 1 && b.started === 1 && b.nativeStarted === 0;
  { const a = await T9('available'), b = await T9('downloadable'); res.T9 = judgeT9(a, b);
    S((res.T9 ? 'PASS' : 'FAIL') + ' T9 available → ' + JSON.stringify(a) + ' · downloadable → ' + JSON.stringify(b)); }
  { const m = await single({ mut: 'closeOnFirst' }), det = m !== 0; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT closeOnFirst: one shutdown → close ' + m + (det ? ' (T5 judge FAILS as it must)' : '')); }
  { const t = await T7({ mut: 'reoffer', vmut: 'noOfferMemory' }), det = !t.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT reoffer: T7 judge ' + (det ? 'FAILS as it must' : 'passed') + ' · spoken after yes ' + JSON.stringify(t.afterYes)); }
  { const t = await T8({ mut: 'typedSilent' }), det = !t.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT typedSilent: T8 judge ' + (det ? 'FAILS as it must' : 'passed')); }
  { const a = await T9('available', { preferNative: false }), b = await T9('downloadable', { preferNative: false }), det = !judgeT9(a, b); if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT engine-first (preferNative off): T9 judge ' + (det ? 'FAILS as it must' : 'passed') + ' · available → native=' + a.native + ' prepared=' + a.prepared); }
  const T10 = async mut => {   // the stub page answers `#990001` like the real one: a key hit that opened the Project window
    const asked = [], said = [], DOCS = { '#990001': { number: '990001', hits: [{}], opened: { win: 130, pk: 990001 }, byKey: true, name: 'Project', keyTried: true }, '#5': { number: '5', hits: [{}, {}], byKey: true, keyTried: true }, '#999999': { number: '999999', none: true, hits: [], keyTried: true } };
    const F = HT.facade({ leaves: () => LEAVES.slice(), mut, howtoAsk: q => { asked.push(q); return { card: DOCS[q] ? { doc: DOCS[q] } : null, actions: [] }; }, log: () => {} });
    const vc = V.create({ core: F, ask: t => F.ask(t), say: t => { said.push(t); return Promise.resolve(); }, log: () => {}, canSpeak: () => true, walkWhen: () => false, walkWait: 5000 });
    const r1 = await vc.final('number nine nine zero zero zero one'); await sleep(10); const a1 = asked.slice(), s1 = said.slice();
    await vc.final('nine'); await vc.final('number'); await vc.final('number nine [unk]'); await vc.final('[unk] nine'); await vc.final('number nine point five'); await sleep(10); const a2 = asked.slice();
    await vc.final('number five'); await sleep(10); await vc.final('number nine nine nine nine nine nine'); await sleep(10);
    const t = await F.ask('number 990001');
    return { a1, s1, extra: asked.length - a2.length, a2, said, g: F.grammarExtra(), flat: F.flat(), r1, typed: t, asked,
      ok: JSON.stringify(a1) === '["#990001"]' && s1.indexOf('Project 990001: opened.') >= 0 && a2.length === 1 && said.indexOf('Several records numbered 5: pick one on the screen.') >= 0 && said.indexOf('No document or record 999999.') >= 0
        && F.grammarExtra().indexOf('number') >= 0 && ['zero', 'one', 'nine'].every(w => F.grammarExtra().indexOf(w) >= 0) && !F.flat().some(x => /^(number|zero|one|two|nine)$/i.test(x)) && asked[asked.length - 1] === '#990001' && t.text === 'Project 990001: opened.' }; };
  { const t = await T10(); res.T10 = t.ok; S((t.ok ? 'PASS' : 'FAIL') + ' T10 voice "number nine nine zero zero zero one" asked ' + JSON.stringify(t.a1) + ' → spoken ' + JSON.stringify(t.s1) + ' · "nine" / "number" / "number nine [unk]" / "[unk] nine" / "number nine point five" asked nothing more (asked total ' + t.a2.length + ') · "number five" → ' + JSON.stringify(t.said.filter(x => /Several/.test(x))) + ' · "number nine nine nine nine nine nine" → ' + JSON.stringify(t.said.filter(x => /No document/.test(x))) + ' · facade ask "number 990001" → ' + JSON.stringify(t.typed && t.typed.text) + ' · grammar ' + JSON.stringify(t.g.slice(0, 3)) + '… list 2 holds none of them'); }
  for (const mut of ['noOpen', 'noNumber', 'digitsInList']) { const t = await T10(mut), det = !t.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT ' + mut + ': T10 judge ' + (det ? 'FAILS as it must' : 'passed') + ' · asked ' + JSON.stringify(t.asked.slice(0, 3))); }
  const ks = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10'], fail = ks.filter(k => res[k] !== true).length, v = red < 7 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-ERP-TALK checks=10 fail=' + fail + ' red=' + red + '/7 verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1; setTimeout(() => process.exit(process.exitCode), 50);
})();
