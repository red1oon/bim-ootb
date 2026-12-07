// ⚠ DO NOT REMOVE — WITNESS W-NL-LAYERS (prompts/NLP_GUIDED_CATEGORIES.md "Layers you can go back out of" + "Wording review" + "Build plan — layers + wording", 2026-12-07, written BEFORE code).
//   READ viewer/tests/witness_nl_layers.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: owner 2026-12-07 — "as we go into a layer, there can be retracting layers … NL offers 'Back to Menu?' or 'Go back?'. As NL speaks present tasks, user intuitively
//   catch if it's at right layer". Talk must (1) name a layer on entering it, (2) OFFER the way out when a layer runs out (past the last item, "no" with nothing left, two misses, a dead end) — "Back to Menu?"
//   or "Go back to <layer>?" — and "yes" must land in the parent AT the item it was on, "no" must move nothing, (3) never add a word, and (4) speak the 13 reworded lines of the owner-delegated wording
//   review word for word, with no "Say …" instruction left outside letter / number mode and the final gate. A Talk that dead-ends silently, returns to item 1, adds a recogniser word, or still says
//   "Say clash." is the defect this must catch.
// SCOPE: the REAL viewer/find_talk.js facade + the REAL nl/voice.js over a page stub (the stub only COUNTS what the page is told; its clash list, rows and features are declared HERE as independent
//   truth). The real page (HHS) is judged by the existing probes (probe_menu_round / probe_find_talk / probe_walk_there), not here.
// RUN: node viewer/tests/witness_nl_layers.js
//   N1 entering a layer, the first line names it: "Menu." · "Find something." · "Take a fly tour." · "Clash analysis. <pair>. Clash 1 of 5: …" (the name on entry ONLY: "next" says "Clash 2 of 5: …") ·
//      "Map to walk there is displayed."; depth Menu 1 · clash framed 3 · walk there 4
//   N2 L2 runs out ("next" past the last clash): "That was the last one." then "Back to Menu?"; yes -> "Menu." and the chain resumes AT the clash item; depth 1
//   N3 L3 runs out ("no" to "Do you want to walk there?"): "Go back to clash analysis?"; yes -> "Clash analysis. Clash 2 of 5: …" of the clash framed NOW (row id unchanged, 0 new frames), no walk-there
//      offer until the next framing; "next" then frames + offers again
//   N4 L4, two misses: "Sorry, I didn't catch that." · "Still not clear. Try a quieter place, or type it." then "Go back to clash analysis?" (yes / no heard); yes -> the walk-there moment ends, same clash
//   N5 "no" / "stop" to a way out: nothing is said, nothing runs, the stack is unchanged
//   N6 every logged depth is within 1..4 (0 only after "reset")
//   N7 the recogniser list at a way-out offer is a SUBSET of the same moment's ordinary offer (the clash list's "Do you want to walk there?"); no "layer back" / "offer" word
//   N8 the review's rows 1–13 word for word (r1 no clash · r3 help · r4 miss 1 · r5 L1 keeps the letter offer · r6 push again · r7 close · r8 push late · r9 item dead ends · r10 layer dead ends · r11/r12 source)
//   N9 no line said in any case starts with "Say " or holds " say " as an instruction, outside letter / number mode and the final gate ("Say yes to run …")
//   N10 every dead-end line is followed by an offer (a "Do you want …?", "Back to Menu?" or "Go back to …?")
//   N11 a finger tap on another clash after an item dead end drops the stale "next one" offer and offers "Do you want to walk there?" (found on the real page by P-WALK-THERE)
//   MUT (each must FAIL its check, else INCONCLUSIVE): noRunOut -> N2 · backAtFirst -> N3 · backSpoken -> N7 · sayClash -> N9 · deadNoOffer -> N10 · closeOneWord -> N8 · pendSticks -> N11
// Also prints the WORDING PROGRESSION TABLE (layer · transition · line · file:line found in the shipped source) for the owner's review.
// VERDICT: §W-NL-LAYERS checks=<n> fail=<n> red=<k>/<m> layersEntered=<n> linesJudged=<n> verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise, setTimeout, clearTimeout }); return m.exports; };
const LOG = path.join(__dirname, 'witness_nl_layers.log'), out = []; const S = m => { out.push(m); console.log(m); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), sleep = ms => new Promise(r => setTimeout(r, ms));
let linesJudged = 0, layersEntered = 0; const ALL_SAID = [], TABLE = [];

// ── independent truth (the owner's words / the review's table, 2026-12-07) ──
const ROWS = [3, 4, 7, 9, 12], PAIR = 'MEP and architecture. ', SENT = id => 'Clash ' + (ROWS.indexOf(id) + 1) + ' of ' + ROWS.length + ': wall and beam.';
const L = { menu: 'Menu.', find: 'Find something.', fly: 'Take a fly tour.', clashIn: 'Clash analysis. ', map: 'Map to walk there is displayed.', last: 'That was the last one.', toMenu: 'Back to Menu?', toClash: 'Go back to clash analysis?',
  walkThere: 'Do you want to walk there?', clashQ: 'Do you want to do clash analysis?', findQ: 'Do you want to find something?', next1: 'Do you want the next one?', miss1: "Sorry, I didn't catch that.", miss2: 'Still not clear. Try a quieter place, or type it.',
  letters: 'Say out each letter?', noClash: 'There is no clash on screen.', noRoute: 'There is no route to that clash.', gone: 'That clash is no longer on the list.', na: 'That one is not available.', notFramed: 'The first clash could not be framed.',
  noMatrix: 'The clash matrix is not available here.', noClashes: 'No clashes in this building.', noShare: 'Share is not available here.', noSel: 'Nothing is selected.', noDoor: 'The walk could not start from the door.',
  close: 'Close everything?', closing: 'Closing everything.', again: 'Push again?', wait: 'Please wait.', closed: 'That question has closed.' };
const OPEN_IDS = ['find', 'walk', 'fly', 'measure', 'clash', 'xray', 'issues', 'share'];
const FEATURES = { find: ['Find / Navigate', 'safe'], walk: ['Walk', 'safe'], fly: ['Fly Tour', 'safe'], measure: ['Measure', 'safe'], clash: ['Clash Matrix', 'changes'], xray: ['X-Ray / Bbox', 'safe'], issues: ['Issues', 'changes'], share: ['Share', 'final'] };
const RAIL = [['save', 'Export', 'final'], ['palette', 'Palette', 'safe'], ['help', 'Help', 'safe']];
const QS = ['how many doors', 'show doors', 'how many walls', 'show walls'];
const OFFER_RE = /^(Do you want |Back to Menu\?|Go back to )/;

function rig(FT, mut, o2) {
  o2 = o2 || {}; const logs = [];
  const page = { runs: [], shares: 0, opens: 0, at: null, frames: [], wtCalls: 0, wtOn: false, asked: [], said: [], rows: ROWS.slice(), closes: 0, pushes: 0, later: [], logs };
  const F = FT.facade({ mut, log: s => logs.push(s), terms: () => [{ t: 'clash', act: true, clash: true }, { t: 'share', act: true, share: true }, { t: 'send', act: true, share: true }].concat(o2.erp ? [{ t: 'send to ERP', act: true, erp: 'send' }] : [], o2.cat ? [{ t: 'Level 1', cat: { mode: 'storey', value: 'Level 1' } }] : [], QS.map(t => ({ t, dq: 'count' }))),
    run: async t => { page.asked.push(t); return { verdict: 'OK', summary: '1 — ' + t, plan: null }; }, showMenu: () => {},
    menuFeature: id => { const f = FEATURES[id]; return f ? { ok: true, name: f[0], consequence: f[1] } : { ok: false, reason: 'not-registered' }; },
    menuRail: () => RAIL.map(r => ({ id: r[0], name: r[1], consequence: r[2], members: [] })), menuRun: async id => { page.runs.push(id); return { ok: true }; },
    listOpen: async () => { page.opens++; if (o2.open) return o2.open(page); page.at = ROWS[0]; page.frames.push(ROWS[0]); return { ok: true, rows: ROWS.length, id: ROWS[0], text: PAIR + SENT(ROWS[0]) }; },
    listRows: () => page.opens ? page.rows.slice() : [], listAt: () => page.at, listText: id => SENT(id),
    listFrame: id => { if (o2.badRow === id) return null; page.at = id; page.frames.push(id); return { id, pos: ROWS.indexOf(id) + 1, of: ROWS.length, text: SENT(id) }; },
    rowsOnScreen: () => QS.map((t, i) => ({ t, ok: !(o2.badOrd && i === 1) })),
    walkThere: async () => { page.wtCalls++; if (o2.wt) return o2.wt; page.wtOn = true; return { ok: true, steps: 3 }; }, walkThereOn: () => page.wtOn, glasses: () => !!o2.glasses,
    recalibrate: async () => (o2.noDoor ? { ok: false } : { ok: true }), walkStep: async () => ({ steps: 1 }),
    runCategory: async () => ({ text: '', cost: '', title: '' }),
    share: async () => { if (o2.noShare) return null; page.shares++; return { ok: true, text: 'Sharing this view.' }; },
    push: async () => { page.pushes++; return o2.push ? o2.push() : { state: 'pushed', text: 'Project Order: PO-1.' }; }, pushAnswer: async () => ({ state: 'cancelled', text: '' }),
    sayLater: t => { page.later.push(t); return true; }, close: () => { page.closes++; }, keyOf: t => t });
  let phr = [], eng = { prepare: async () => true, start: async o => { phr = o.phrases; }, setPhrases: async p => { phr = p; }, stop() {} };
  const v = V.create({ core: F, engine: eng, mut, say: async t => { page.said.push(t); ALL_SAID.push(t); }, canSpeak: () => true, walkWhen: () => true, walkWait: 600000, ask: t => F.ask(t), log: s => logs.push(s), silenceMs: 1e9, idleStopMs: 1e9 });
  return { page, F, v, phrases: () => phr.slice(), depths: () => logs.filter(l => /§FIND_TALK layer .*depth=/.test(l)).map(l => +(/depth=(\d+)/.exec(l) || [0, -1])[1]) };
}
const fin = async (r, w) => { const x = await r.v.final(w); await sleep(5); return x; };
const said = (r, from) => r.page.said.slice(from || 0);
const lastSaid = r => r.page.said.slice(-1)[0];
async function toMenuLine(r, line) { await r.v.start(); await fin(r, 'menu'); for (let i = 0; i < 30 && r.v.state().walking && lastSaid(r) !== line; i++) await fin(r, 'next'); return lastSaid(r) === line; }
let MUT_RUN = false;
function note(layer, trans, line) { if (!MUT_RUN && line && !TABLE.some(t => t[2] === line)) TABLE.push([layer, trans, line]); }   // the table is the SHIPPED wording: mutant runs never write it
const entered = r => { layersEntered += r.page.logs.filter(l => /§FIND_TALK layer enter /.test(l)).length; };

async function N1(FT, mut) {
  const R = {};
  { const r = rig(FT, mut); await r.v.start(); await fin(r, 'menu'); R.menu = [said(r)[0], r.F.layers().length]; note('L1 Menu', 'enter', said(r)[0]); entered(r); }
  { const r = rig(FT, mut); const at = await toMenuLine(r, L.findQ); const n0 = r.page.said.length; await fin(r, 'yes'); const s = said(r, n0); R.find = [at, s[0], /^Do you want to ask: /.test(s[1] || ''), r.F.layers().length]; note('L2 Find', 'enter', s[0]); entered(r); r.v.stop(); }
  { const r = rig(FT, mut); const at = await toMenuLine(r, 'Do you want to take a fly tour?'); const n0 = r.page.said.length; await fin(r, 'yes'); R.fly = [at, said(r, n0)[0], eq(r.page.runs, ['fly']), r.F.layers().length]; note('L2 a plain feature', 'enter', said(r, n0)[0]); entered(r); r.v.stop(); }
  { const r = rig(FT, mut); await r.v.start(); await fin(r, 'clash'); const s0 = said(r)[0], d0 = r.F.layers().length; await fin(r, 'next'); const s1 = said(r).filter(x => /Clash 2 of/.test(x))[0];
    await fin(r, 'yes'); const s2 = lastSaid(r), d2 = r.F.layers().length; R.clash = [s0, d0, s1, s2, d2]; note('L2 Clash analysis', 'enter', s0); note('L3 a clash', 'next item', s1); note('L3 a clash', 'offer', L.walkThere); note('L4 Walk there', 'enter', s2); entered(r); r.v.stop(); }
  const ok = R.menu[0] === L.menu && R.menu[1] === 1 && R.find[0] && R.find[1] === L.find && R.find[2] && R.find[3] === 2 && R.fly[0] && R.fly[1] === L.fly && R.fly[2] && R.fly[3] === 2 &&
    R.clash[0] === L.clashIn + PAIR + SENT(3) && R.clash[1] === 3 && R.clash[2] === SENT(4) && R.clash[3] === L.map && R.clash[4] === 4;
  linesJudged += 6; return { ok, R };
}
async function N2(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r, 'clash'); for (let i = 1; i < ROWS.length; i++) await fin(r, 'next'); const n0 = r.page.said.length; await fin(r, 'next'); const s = said(r, n0), w = r.v.state().walking;
  const n1 = r.page.said.length; await fin(r, 'yes'); const s2 = said(r, n1), d = r.F.layers().length; r.v.stop(); note('L2 Clash analysis', 'run-out', s[0]); note('L2 Clash analysis', 'run-out offer', s[1]); note('L1 Menu', 'back (resumes at its item)', s2[1]); linesJudged += 4;
  return { ok: s[0] === L.last && s[1] === L.toMenu && w && s2[0] === L.menu && s2[1] === L.clashQ && d === 1, s, s2, d }; }
async function N3(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r, 'clash'); await fin(r, 'next'); const f0 = r.page.frames.slice(), at0 = r.page.at; const n0 = r.page.said.length; await fin(r, 'no'); const s = said(r, n0);
  const n1 = r.page.said.length; await fin(r, 'yes'); const s2 = said(r, n1), f1 = r.page.frames.slice(), w1 = r.v.state().walking, d1 = r.F.layers().length; await fin(r, 'next'); const f2 = r.page.frames.slice(), s3 = lastSaid(r); r.v.stop();
  note('L3 a clash', 'run-out offer', s[0]); note('L2 Clash analysis', 'back (resumes at the clash)', s2[0]); linesJudged += 3;
  return { ok: s[0] === L.toClash && s2[0] === L.clashIn + SENT(at0) && s2.length === 1 && eq(f1, f0) && r.page.at === ROWS[2] && !w1 && d1 === 2 && eq(f2, f0.concat([ROWS[2]])) && s3 === L.walkThere, s, s2, f0, f1, f2, d1, w1 }; }
async function N4(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r, 'clash'); await fin(r, 'yes'); const d0 = r.F.layers().length, f0 = r.page.frames.slice(); const n0 = r.page.said.length; await fin(r, '[unk]'); await fin(r, '[unk]'); const s = said(r, n0), ph = r.phrases();
  const n1 = r.page.said.length; await fin(r, 'yes'); const s2 = said(r, n1), m = r.F.momentNow(), d1 = r.F.layers().length; r.v.stop(); note('any layer', 'miss 1', s[0]); note('any layer', 'miss 2', s[1]); note('L4 Walk there', 'two misses -> offer', s[2]); linesJudged += 4;
  return { ok: d0 === 4 && s[0] === L.miss1 && s[1] === L.miss2 && s[2] === L.toClash && ph.indexOf('yes') >= 0 && ph.indexOf('no') >= 0 && s2[0] === L.clashIn + SENT(3) && m === null && d1 === 2 && eq(r.page.frames, f0), s, s2, d0, d1, m }; }
async function N5(FT, mut) { const R = {};
  for (const w of ['no', 'stop']) { const r = rig(FT, mut); await r.v.start(); await fin(r, 'clash'); await fin(r, 'next'); await fin(r, 'no'); const off = lastSaid(r), st0 = JSON.stringify(r.F.layers()), n0 = r.page.said.length, fr0 = r.page.frames.length;
    await fin(r, w); R[w] = { off, after: said(r, n0), same: JSON.stringify(r.F.layers()) === st0, frames: r.page.frames.length - fr0, runs: r.page.runs.length, walking: r.v.state().walking }; r.v.stop(); }
  return { ok: ['no', 'stop'].every(w => R[w].off === L.toClash && R[w].after.length === 0 && R[w].same && R[w].frames === 0 && R[w].runs === 0 && !R[w].walking), R }; }
// N7: base = the SAME moment's ordinary offer ("Do you want to walk there?"), read before the "no"
async function N7(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r, 'clash'); await fin(r, 'next'); const base = r.phrases(); await fin(r, 'no'); const off = lastSaid(r), back = r.phrases(); r.v.stop();
  const bs = new Set(base.map(x => x.toLowerCase())), extra = back.filter(p => !bs.has(p.toLowerCase()));
  S('§W-NL-LAYERS VOCAB way-out-moment=' + back.length + ' same-moment-ordinary-offer=' + base.length + ' extra=' + JSON.stringify(extra));
  return { ok: off === L.toClash && back.length > 0 && extra.length === 0 && !back.some(p => /^layer back|^offer /.test(p)) && ['yes', 'no', 'stop'].every(w => back.indexOf(w) >= 0), n: back.length, base: base.length, extra }; }
// N8 — the review's rows, word for word
async function N8(FT, mut) { const R = {}; let ok = true; const chk = (k, c, d) => { R[k] = c ? 'ok' : d; if (!c) ok = false; linesJudged++; };
  { const r = rig(FT, mut, { wt: { ok: false, why: 'no-clash' } }); await r.v.start(); await fin(r, 'clash'); const n0 = r.page.said.length; await fin(r, 'yes'); const s = said(r, n0); await fin(r, 'yes'); note('L3 a clash', 'dead end (row 1)', s[0]); note('L3 a clash', 'dead-end offer (row 1)', s[1]);
    chk('r1', s[0] === L.noClash && s[1] === L.clashQ && r.page.opens === 2, s); r.v.stop(); }
  { const r = rig(FT, mut); await r.v.start(); await fin(r, 'help'); const s = said(r); const t = await r.F.ask('what can I say'); chk('r3', s[0] === L.menu && s[1] === L.findQ && t.text === L.menu, [s.slice(0, 2), t.text]); r.v.stop(); }
  { const r = rig(FT, mut); await r.v.start(); await fin(r, 'menu'); const n0 = r.page.said.length; await fin(r, '[unk]'); const s = said(r, n0); chk('r4', s[0] === L.miss1 && s[1] === L.findQ, s); await fin(r, '[unk]'); const s2 = said(r, n0 + 2); note('L1 Menu', 'miss 2 (no layer under it: letters, as before)', s2[0]);
    chk('r5-L1', s2[0] === L.miss2 + ' ' + L.letters, s2); r.v.stop(); }
  { const r = rig(FT, mut, { erp: true, push: () => ({ state: 'again', text: L.again }) }); r.F.consequenceOf('send to ERP'); const t = await r.F.ask('send to ERP'); note('L2 Find', 'push asks', t.sentence); chk('r6', t.sentence === L.again && t.confirm === 'push again', t.sentence); }
  { const r = rig(FT, mut); await r.v.start(); await fin(r, 'shutdown'); const s = said(r); await fin(r, 'no'); await fin(r, 'shutdown'); const c1 = r.page.closes, n1 = r.page.said.filter(x => x === L.close).length; await fin(r, 'yes'); note('any layer', 'shutdown (row 7)', s[0]);
    chk('r7', s[0] === L.close && c1 === 0 && n1 === 2 && r.page.closes === 1, { s: s.slice(0, 2), c1, n1, closes: r.page.closes }); r.v.stop(); }
  { let lr; const r = rig(FT, mut, { erp: true, push: () => ({ state: 'timeout', text: '', later: new Promise(res => { lr = res; }) }) }); r.F.consequenceOf('send to ERP'); const t = await r.F.ask('send to ERP'); lr({ state: 'pushed', text: 'Project Order: PO-1.' }); await sleep(5);
    note('L2 Find', 'push slow (row 8)', t.text); chk('r8', t.text === L.wait && eq(r.page.later, ['Project Order: PO-1.']), [t.text, r.page.later]); }
  { const r = rig(FT, mut, { wt: { ok: false, why: 'no-route' } }); await r.v.start(); await fin(r, 'clash'); const n0 = r.page.said.length; await fin(r, 'yes'); const s = said(r, n0); await fin(r, 'yes'); note('L3 a clash', 'item dead end (row 9)', s[0]); note('L3 a clash', 'item dead-end offer (row 9)', s[1]);
    chk('r9-route', s[0] === L.noRoute && s[1] === L.next1 && eq(r.page.frames, [3, 4]), [s, r.page.frames]); r.v.stop(); }
  { const r = rig(FT, mut, { wt: { ok: false, why: 'no-route' } }); await r.v.start(); await fin(r, 'clash'); for (let i = 1; i < ROWS.length; i++) await fin(r, 'next'); const n0 = r.page.said.length; await fin(r, 'yes'); const s = said(r, n0);
    chk('r9-last', s[0] === L.noRoute && s[1] === L.toMenu, s); r.v.stop(); }
  { const r = rig(FT, mut, { badRow: 7 }); await r.v.start(); await fin(r, 'clash'); await fin(r, 'next'); const n0 = r.page.said.length; await fin(r, 'next'); const s = said(r, n0); await fin(r, 'yes'); chk('r9-gone', s[0] === L.gone && s[1] === L.next1 && eq(r.page.frames, [3, 4, 9]), [s, r.page.frames]); r.v.stop(); }
  { const r = rig(FT, mut, { badOrd: true }); await r.v.start(); const n0 = r.page.said.length; await fin(r, 'second one'); const s = said(r, n0); await fin(r, 'yes'); chk('r9-ord', s[0] === L.na && s[1] === L.next1 && eq(r.page.asked, [QS[2]]), [s, r.page.asked]); r.v.stop(); }
  { const r = rig(FT, mut, { open: p => ({ ok: false, listable: true, id: ROWS[0], text: L.notFramed }) }); await r.v.start(); await fin(r, 'clash'); const s = said(r); await fin(r, 'yes'); chk('r9-first', s[0] === L.notFramed && s[1] === L.next1 && eq(r.page.frames, [ROWS[1]]), [s, r.page.frames]); r.v.stop(); }
  for (const [k, txt] of [['r10-matrix', L.noMatrix], ['r10-none', L.noClashes]]) { const r = rig(FT, mut, { open: () => ({ ok: false, text: txt }) }); await r.v.start(); await fin(r, 'clash'); const s = said(r); note('L2 Clash analysis', 'layer dead end (row 10)', s[0]); note('L2 Clash analysis', 'layer dead-end offer (row 10)', s[1]);
    await fin(r, 'yes'); const s2 = said(r, 2); chk(k, s[0] === txt && s[1] === L.toMenu && s2[0] === L.menu, [s, s2.slice(0, 2)]); r.v.stop(); }
  { const r = rig(FT, mut, { noShare: true }); await r.v.start(); await fin(r, 'share'); await fin(r, 'yes'); const s = said(r); chk('r10-share', s[1] === L.noShare && s[2] === L.toMenu, s); r.v.stop(); }
  { const r = rig(FT, mut, { cat: true }); await r.v.start(); await fin(r, 'level one'); const s = said(r); chk('r10-select', s[0] === L.noSel && s[1] === L.toMenu, s); r.v.stop(); }
  { const r = rig(FT, mut, { glasses: true, noDoor: true }); await r.v.start(); await fin(r, 'clash'); await fin(r, 'yes'); const n0 = r.page.said.length; await fin(r, 'yes'); const s = said(r, n0); note('L4 Walk there', 'layer dead end (row 10)', s[0]); note('L4 Walk there', 'layer dead-end offer', s[1]);
    chk('r10-door', s[0] === L.noDoor && s[1] === L.toClash, s); r.v.stop(); }
  chk('r11-src', !/still being built/.test(FTsrc) && !/wait\(180000\)/.test(FTsrc), 'the 180 s clash-index cap or its line is still in viewer/find_talk.js');
  chk('r12-src', FTsrc.indexOf("'" + L.closed + "'") >= 0 && FTsrc.indexOf('The prompt is gone.') < 0, 'row 12 line not in the source');
  return { ok, R }; }
// N9 — no "Say …" instruction outside letter / number mode and the final gate, over every line said by every case run before it
async function N9(FT, mut) { if (mut) { const r = rig(FT, mut, { wt: { ok: false, why: 'no-clash' } }); await r.v.start(); await fin(r, 'clash'); await fin(r, 'yes'); r.v.stop(); }
  const EXEMPT = /^Say yes to run |^Say out each letter\?|^Say each letter|^Say the number\.|Say out each letter\?$/, lines = Array.from(new Set(ALL_SAID)), bad = lines.filter(l => !EXEMPT.test(l) && (/^Say /.test(l) || / say [a-z]/i.test(l.replace(/Say out each letter\?/, ''))));
  linesJudged += lines.length; return { ok: lines.length > 20 && bad.length === 0, judged: lines.length, bad }; }
// N11 — a FINGER tap on another clash after an item dead end: the dead end's "Do you want the next one?" is dropped and the tapped clash's "Do you want to walk there?" is offered (found on the real page by P-WALK-THERE, 2026-12-08)
async function N11(FT, mut) { const r = rig(FT, mut, { wt: { ok: false, why: 'no-route' } }); await r.v.start(); await fin(r, 'clash'); await fin(r, 'yes'); const dead = said(r).slice(-2);
  r.page.at = ROWS[3]; r.page.frames.push(ROWS[3]); const n0 = r.page.said.length; if (r.F.offerNow()) { r.F.framed(); await r.v.walk(r.F.choicesNow(12)); } await sleep(5); const s = said(r, n0); r.v.stop();   // the page's own row-tap wrapper (find_talk.js mount: A._flyToClash)
  return { ok: dead[0] === L.noRoute && dead[1] === L.next1 && s[0] === L.walkThere, dead, s }; }
// N10 — every dead-end line is followed by an offer
async function N10(FT, mut) { const R = {}; const cases = [['noClash', { wt: { ok: false, why: 'no-clash' } }, async r => { await fin(r, 'clash'); await fin(r, 'yes'); }, L.noClash], ['noRoute', { wt: { ok: false, why: 'no-route' } }, async r => { await fin(r, 'clash'); await fin(r, 'yes'); }, L.noRoute],
    ['noMatrix', { open: () => ({ ok: false, text: L.noMatrix }) }, async r => { await fin(r, 'clash'); }, L.noMatrix], ['gone', { badRow: 4 }, async r => { await fin(r, 'clash'); await fin(r, 'next'); }, L.gone]];
  for (const [k, o2, act, line] of cases) { const r = rig(FT, mut, o2); await r.v.start(); await act(r); const s = said(r), i = s.indexOf(line); R[k] = { line: i >= 0, next: s[i + 1] || null }; r.v.stop(); }
  return { ok: Object.keys(R).every(k => R[k].line && OFFER_RE.test(R[k].next || '')), R }; }

(async () => {
  const FT = loadFT(FTsrc), res = {};
  const CASES = { N1, N2, N3, N4, N5, N7, N8, N9, N10, N11 };
  const depthsAll = [];
  for (const k of Object.keys(CASES)) { const o = await CASES[k](FT, null); res[k] = o.ok; S((o.ok ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(o).slice(0, 700)); }
  // N6: every depth the facade logged in one long session (Menu -> clash -> walk there -> back -> back -> reset)
  { const r = rig(FT, null); await r.v.start(); await fin(r, 'menu'); await fin(r, 'stop'); await fin(r, 'clash'); await fin(r, 'yes'); await fin(r, '[unk]'); await fin(r, '[unk]'); await fin(r, 'yes'); for (let i = 1; i < ROWS.length + 1; i++) await fin(r, 'next'); await fin(r, 'yes'); await fin(r, 'clear');
    const d = r.depths().filter(x => x >= 0), logs = r.page.logs.filter(l => /§FIND_TALK layer /.test(l)), resets = logs.filter(l => / reset depth=0/.test(l)).length; entered(r);
    res.N6 = d.length > 5 && d.every(x => x >= 0 && x <= 4) && resets === 1 && d.filter(x => x === 0).length === resets && d.slice(-1)[0] === 0 && Math.max(...d) === 4; S((res.N6 ? 'PASS' : 'FAIL') + ' N6 depths=' + JSON.stringify(d) + ' resets=' + resets); r.v.stop(); }
  const MUTS = [['noRunOut', 'N2', 'no way-out offer when a layer runs out'], ['backAtFirst', 'N3', '"yes" lands on item 1, not the item it was on'], ['backSpoken', 'N7', 'the way-out item becomes a recogniser word'],
    ['sayClash', 'N9', 'row 1 restored: "Say clash."'], ['deadNoOffer', 'N10', 'a dead end with no offer after it'], ['closeOneWord', 'N8', 'the old twice-close line, no yes gate'], ['pendSticks', 'N11', 'a new framing keeps the stale dead-end offer']];
  let red = 0;
  MUT_RUN = true;
  for (const [m, k, what] of MUTS) { const o = await CASES[k](FT, m), d = !o.ok; if (d) red++; S((d ? 'PASS' : 'NOT-DETECTED') + ' MUT ' + m + ' (' + what + '): ' + k + (d ? ' FAILS as it must — ' + JSON.stringify(o).slice(0, 220) : ' did not notice')); }
  // the WORDING PROGRESSION TABLE: each line found in the shipped source (the literal, or its longest fixed part)
  const SRC = ['common/talk/talk_core.js', 'nl/voice.js', 'viewer/find_talk.js', 'viewer/i18n/ad_message_base.csv'].map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n')]);
  // a line is found as a QUOTED literal (never a comment); a layer name is DERIVED from its opening-round line ("Find something." <- 'Do you want to find something?'); a clash row's text is the page's clashText
  const lit = k => { for (const [f, ls] of SRC) { const i = ls.findIndex(x => x.indexOf("'" + k) >= 0 || x.indexOf('"' + k) >= 0 || x.indexOf(',' + k + ',') >= 0); if (i >= 0) return f + ':' + (i + 1); } return null; };
  const where = line => { let w = lit(line); if (w) return w; const head = line.split(/(?<=[.?]) /)[0], rest = line.slice(head.length).trim();
    const nm = head.replace(/\.$/, ''), menu = lit('Do you want to ' + nm.charAt(0).toLowerCase() + nm.slice(1) + '?') || lit('Do you want to do ' + nm.charAt(0).toLowerCase() + nm.slice(1) + '?');
    if (menu) return 'name derived from the opening-round line at ' + menu + (rest ? ' + the clash row text (page clashText; stub text here)' : '');
    w = lit(head); if (w) return w + ' + a second line'; return /^Clash \d+ of \d+:/.test(line) ? 'page clashText (viewer/find_talk.js; stub text here)' : 'not found'; };
  S('§W-NL-LAYERS TABLE | layer | transition | line | from |');
  TABLE.forEach(t => S('§W-NL-LAYERS TABLE | ' + t[0] + ' | ' + t[1] + ' | ' + t[2] + ' | ' + where(t[2]) + ' |'));
  const fail = Object.keys(res).filter(k => res[k] !== true).length, v = layersEntered === 0 || linesJudged === 0 || red < MUTS.length ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-NL-LAYERS checks=' + Object.keys(res).length + ' fail=' + fail + ' red=' + red + '/' + MUTS.length + ' layersEntered=' + layersEntered + ' linesJudged=' + linesJudged + ' verdict=' + v);
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1; setTimeout(() => process.exit(process.exitCode), 50);
})();
