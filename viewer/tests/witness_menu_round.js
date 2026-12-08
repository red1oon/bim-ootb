// ⚠ DO NOT REMOVE — WITNESS W-MENU-ROUND (prompts/NLP_GUIDED_CATEGORIES.md "Menu opening round — build spec (2026-12-07, written BEFORE code)"). READ viewer/tests/witness_menu_round.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: owner 2026-12-07 — "Menu" by voice must be a chain of LEADING QUESTIONS (the user only answers yes / no / next / stop), opening with the common openings
//   (find, walk, fly, measure, clash, see through walls, issue, share), the rest (save, open, …) only AFTER the opening round, in the rail's own on-screen order; "yes" runs the feature's OWN handler;
//   the element questions are no longer the first offers. A chain that starts at an element question, orders the rounds wrongly, runs the wrong thing / nothing on "yes", skips a final gate, or adds
//   a word to the moment is a defect this must catch.
// SCOPE: the REAL viewer/find_talk.js facade + the REAL nl/voice.js over a page stub (the stub only COUNTS what the page would be told). The rail data (features, order, drawers) is declared HERE as
//   independent truth; the REAL page (the rail's own registry, the Clash Matrix on HHS) is judged by viewer/tests/probe_menu_round.js.
// RUN: node viewer/tests/witness_menu_round.js
//   M1 "Menu" -> "Menu." then the FIRST offer is "Do you want to find something?" (item 'menu find'), never an element question · M2 "next" x N walks the opening table in order, then the second round in the
//   rail's order, then "That was the last one."; no "More?" break, no offer twice · M3 the second round follows a SAVED rail order · M4 no second-round line before the opening round's last
//   · M5 "yes" on clash analysis: the page's listOpen once, first clash framed, the NEXT offer is "Do you want to walk there?" ("yes" -> the route once) · M6 "yes" on find: the page's own Find opener, then the element questions are offered
//   · M7 "yes" on share: "Say yes to run Share", 0 shares until the second yes; "no" 0 · M8 a plain feature ("fly"): its own handler runs once, nothing is offered after it · M9 a FINAL second-round feature (save) meets the same gate
//   · M10 "stop" ends the chain, nothing runs · M11 an absent feature (wrong platform / not registered) is skipped and logged · M12 the moment's recogniser list is a SUBSET of the ordinary walk's plus 'off' / 'close' (owner 2026-12-08) (printed: counts) and holds no number / digit word
//   · M13 a typed item without a Menu is refused; typed Find vocabulary unchanged
//   MUT (each must FAIL its check, else INCONCLUSIVE): elementsFirst -> M1 · orderBroken -> M2 · secondFirst -> M4 · menuNoRun -> M6 · menuNoGate -> M7 · newWord -> M12
// VERDICT: §W-MENU-ROUND checks=<n> fail=<n> red=<k>/<m> linesJudged=<n> verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }); return m.exports; };
const LOG = path.join(__dirname, 'witness_menu_round.log'), out = []; const S = m => { out.push(m); console.log(m); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let linesJudged = 0;

// ── independent truth, written here (the owner's words, 2026-12-07) ──
const OPEN_LINES = ['Do you want to find something?', 'Do you want to walk the site?', 'Do you want to take a fly tour?', 'Do you want to measure?', 'Do you want to do clash analysis?', 'Do you want to see through walls?', 'Do you want to log an issue?', 'Do you want to share?'];
const OPEN_IDS = ['find', 'walk', 'fly', 'measure', 'clash', 'xray', 'issues', 'share'];
const FEATURES = { find: ['Find / Navigate', 'safe'], walk: ['Walk', 'safe'], fly: ['Fly Tour', 'safe'], measure: ['Measure', 'safe'], clash: ['Clash Matrix', 'changes'], xray: ['X-Ray / Bbox', 'safe'], issues: ['Issues', 'changes'], share: ['Share', 'final'] };
// the rail as the page shows it (panels.js _defaultOrder filtered to on-screen pills): name, consequence, drawer members (panels.js _drawerIds)
const RAIL = [['save', 'Export', 'final'], ['open', 'Open Building', 'final'], ['navigate', 'Navigate', 'safe', ['find', 'walk', 'fly']], ['inspect', 'Inspect', 'safe', ['measure', 'clash', 'xray', 'issues']], ['palette', 'Palette', 'safe'], ['camview', 'Camera / View', 'safe', ['precision', 'cam-reset']], ['share', 'Share', 'final'], ['settings', 'Settings', 'changes'], ['help', 'Help', 'safe']];
const SECOND_IDS = ['save', 'open', 'palette', 'camview', 'settings', 'help'];   // the rail minus what the opening round offered (share itself; navigate / inspect = drawers whose items were offered)
const SECOND_LINES = ['Do you want to save?', 'Do you want to open a file?', 'Do you want to open Palette?', 'Do you want to open Camera and View?', 'Do you want to open Settings?', 'Do you want to open Help?'];   // layers build 2026-12-07: "Do you want to open {name}?", a slash read "and"
const ROWS = [3, 4, 7, 9, 12], SENT = id => 'Clash ' + (ROWS.indexOf(id) + 1) + ' of ' + ROWS.length + ': wall and beam.', LAST = 'That was the last one.';
const QS = ['how many doors', 'show doors', 'how many walls', 'show walls', 'how many slabs', 'how many storeys'];

function rig(FT, mut, o2) {
  o2 = o2 || {}; const logs = [], rail = o2.rail || RAIL.slice();
  const page = { menus: 0, runs: [], shares: 0, opens: 0, at: null, frames: [], wtCalls: 0, asked: [], said: [], rows: ROWS.slice(), logs };
  const F = FT.facade({ mut, log: s => logs.push(s), terms: () => [{ t: 'clash', act: true, clash: true }, { t: 'share', act: true, share: true }, { t: 'send', act: true, share: true }].concat(QS.map(t => ({ t, dq: 'count' }))),
    run: async t => { page.asked.push(t); return { verdict: 'OK', summary: '1 — ' + t, plan: null }; }, showMenu: () => { page.menus++; },
    menuFeature: id => { if (o2.absent && o2.absent[id]) return { ok: false, reason: o2.absent[id] }; const f = FEATURES[id]; return f ? { ok: true, name: f[0], consequence: f[1] } : { ok: false, reason: 'not-registered' }; },
    menuRail: () => rail.map(r => ({ id: r[0], name: r[1], consequence: r[2], members: r[3] || [] })),
    menuRun: async id => { page.runs.push(id); return { ok: true }; },
    listOpen: async () => { page.opens++; page.at = ROWS[0]; page.frames.push(ROWS[0]); return { ok: true, rows: ROWS.length, id: ROWS[0], text: SENT(ROWS[0]) }; }, listRows: () => page.rows.slice(), listAt: () => page.at,
    listFrame: id => { page.at = id; page.frames.push(id); return { id, pos: ROWS.indexOf(id) + 1, of: ROWS.length, text: SENT(id) }; },
    rowsOnScreen: () => QS.map(t => ({ t, ok: true })), walkThere: async () => { page.wtCalls++; return { ok: true, steps: 3 }; }, walkThereOn: () => false, glasses: () => false,
    share: async () => { page.shares++; return { ok: true, text: 'Sharing this view.' }; }, keyOf: t => t });
  let phr = [], eng = { prepare: async () => true, start: async o => { phr = o.phrases; }, setPhrases: async p => { phr = p; }, stop() {} };
  const v = V.create({ core: F, engine: eng, mut, missQuietMs: 0, say: async t => { page.said.push(t); }, canSpeak: () => true, walkWhen: () => true, walkWait: 600000, ask: t => F.ask(t), log: s => logs.push(s), silenceMs: 1e9, idleStopMs: 1e9 });
  return { page, F, v, phrases: () => phr.slice() };
}
const fin = async (v, w) => { const x = await v.final(w); await new Promise(res => setTimeout(res, 5)); return x; };   // the walk's offer is spoken a few microtasks after the answer returns
const offers = (r, from) => r.page.said.slice(from || 0).filter(l => /^Do you want|^That was the last one/.test(l));
async function walkAll(r) { const seen = []; for (let i = 0; i < 40 && r.v.state().walking; i++) { await fin(r.v, 'next'); } return seen; }

async function M1(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r.v, 'menu'); const said = r.page.said.slice(), w = r.v.state().walking, first = offers(r)[0], ch = r.F.choicesNow(12);
  linesJudged++; return { ok: w && said[0] === 'Menu.' && first === OPEN_LINES[0] && ch[0] === 'menu find' && !ch.some(t => QS.indexOf(t) >= 0) && !said.some(l => /^Do you want to ask/.test(l)) && r.page.menus === 1, said: said.slice(0, 3), ch: ch.slice(0, 2) }; }
async function M2(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r.v, 'menu'); await walkAll(r); const o = offers(r), want = OPEN_LINES.concat(SECOND_LINES, [LAST]); linesJudged += o.length;
  return { ok: eq(o, want) && !r.page.said.includes('More?') && !r.page.said.includes('Or say more.') && new Set(o).size === o.length && !r.v.state().walking && r.page.runs.length === 0, got: o, want: want.length }; }
async function M3(FT, mut) { const saved = [RAIL[8], RAIL[7], RAIL[6], RAIL[5], RAIL[4], RAIL[3], RAIL[2], RAIL[1], RAIL[0]], r = rig(FT, mut, { rail: saved }); await r.v.start(); await fin(r.v, 'menu'); await walkAll(r);
  const want = OPEN_LINES.concat(['Do you want to open Help?', 'Do you want to open Settings?', 'Do you want to open Camera and View?', 'Do you want to open Palette?', 'Do you want to open a file?', 'Do you want to save?'], [LAST]); const o = offers(r); linesJudged += o.length; return { ok: eq(o, want), got: o.slice(8) }; }
async function M4(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r.v, 'menu'); await walkAll(r); const o = offers(r), lastOpen = o.indexOf(OPEN_LINES[7]), firstSecond = Math.min(...SECOND_LINES.map(l => o.indexOf(l)));
  return { ok: lastOpen >= 0 && firstSecond > lastOpen && o[0] === OPEN_LINES[0], lastOpen, firstSecond }; }
async function toLine(r, line) { await r.v.start(); await fin(r.v, 'menu'); for (let i = 0; i < 40 && r.v.state().walking && offers(r).slice(-1)[0] !== line; i++) await fin(r.v, 'next'); return offers(r).slice(-1)[0] === line; }
async function M5(FT, mut) { const r = rig(FT, mut); const at = await toLine(r, OPEN_LINES[4]); const n0 = r.page.said.length; await fin(r.v, 'yes'); const mid = r.page.said.slice(n0), o1 = offers(r).slice(-1)[0], f1 = r.page.frames.slice(), op = r.page.opens; await fin(r.v, 'yes'); r.v.stop();
  return { ok: at && op === 1 && eq(f1, [ROWS[0]]) && mid.includes('Clash analysis. ' + SENT(ROWS[0])) && o1 === 'Do you want to walk there?' && r.page.wtCalls === 1 && r.page.runs.length === 0, op, f1, o1, wt: r.page.wtCalls }; }
async function M6(FT, mut) { const r = rig(FT, mut); const at = await toLine(r, OPEN_LINES[0]); const m0 = r.page.menus; await fin(r.v, 'yes'); const o = offers(r).slice(-1)[0], w = r.v.state().walking; r.v.stop();
  return { ok: at && eq(r.page.runs, ['find']) && w && /^Do you want to ask: /.test(o) && QS.some(q => o.indexOf(q) >= 0), runs: r.page.runs, o, menus: r.page.menus - m0 }; }
async function M7(FT, mut) { const out = {}; let ok = true;
  { const r = rig(FT, mut); const at = await toLine(r, OPEN_LINES[7]); await fin(r.v, 'yes'); const g = r.page.said.includes('Say yes to run Share'), s0 = r.page.shares; await fin(r.v, 'no'); const s1 = r.page.shares; out.no = [at, g, s0, s1]; ok = ok && at && g && s0 === 0 && s1 === 0; r.v.stop(); }
  { const r = rig(FT, mut); await toLine(r, OPEN_LINES[7]); await fin(r.v, 'yes'); const s0 = r.page.shares; await fin(r.v, 'yes'); out.yes = [s0, r.page.shares]; ok = ok && s0 === 0 && r.page.shares === 1; r.v.stop(); }
  { const r = rig(FT, mut); const t = await r.F.ask('menu share'); out.typed = [t.kind, r.page.shares]; ok = ok && r.page.shares === 0; }   // a typed item without a Menu / a gate
  return { ok, out }; }
async function M8(FT, mut) { const r = rig(FT, mut); const at = await toLine(r, OPEN_LINES[2]); const n0 = offers(r).length; await fin(r.v, 'yes'); const w = r.v.state().walking; r.v.stop();
  return { ok: at && eq(r.page.runs, ['fly']) && offers(r).length === n0 && !w, runs: r.page.runs, after: offers(r).length - n0 }; }
async function M9(FT, mut) { const r = rig(FT, mut); const at = await toLine(r, SECOND_LINES[0]); await fin(r.v, 'yes'); const g = r.page.said.includes('Say yes to run Export'), s0 = r.page.runs.slice(); await fin(r.v, 'yes'); r.v.stop();
  return { ok: at && g && s0.length === 0 && eq(r.page.runs, ['save']), g, s0, runs: r.page.runs }; }
async function M10(FT, mut) { const r = rig(FT, mut); await toLine(r, OPEN_LINES[3]); await fin(r.v, 'stop'); const w = r.v.state().walking, menuNow = r.F.menuNow(), n = offers(r).length; await fin(r.v, 'yes'); r.v.stop();
  return { ok: !w && !menuNow && r.page.runs.length === 0 && r.page.opens === 0 && r.page.said.indexOf("Sorry, I didn't catch that.") >= 0, w, menuNow }; }
async function M11(FT, mut) { const r = rig(FT, mut, { absent: { walk: 'platform=mobile', fly: 'not-registered' } }); await r.v.start(); await fin(r.v, 'menu'); await walkAll(r); const o = offers(r);
  const want = OPEN_LINES.filter(l => !/walk the site|fly tour/.test(l)).concat(SECOND_LINES, [LAST]), skips = r.page.logs.filter(l => /§FIND_TALK menu skip /.test(l)); linesJudged += o.length;
  return { ok: eq(o, want) && skips.length === 2 && /walk reason=platform=mobile/.test(skips.join('|')) && /fly reason=not-registered/.test(skips.join('|')), n: o.length, skips }; }
async function M12(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r.v, 'menu'); const menuP = r.phrases(), r0 = rig(FT, null); await r0.v.start(); await fin(r0.v, 'how many doors'); const base = r0.phrases(), offeredQ = r0.F.choicesNow(12)[0];
  const baseSet = new Set(base.map(x => x.toLowerCase())), extra = menuP.filter(p => !baseSet.has(p.toLowerCase()) && ['off', 'close'].indexOf(p.toLowerCase()) < 0), num = menuP.filter(p => /^(number|zero|one|two|three|four|five|six|seven|eight|nine|oh)$/i.test(p));
  S('§W-MENU-ROUND VOCAB menu-moment=' + menuP.length + ' ordinary-walk-moment=' + base.length + ' extra-over-walk=' + JSON.stringify(extra) + ' menu-words=' + JSON.stringify(menuP.map(x => x.toLowerCase()).sort()));
  return { ok: menuP.length > 0 && extra.length === 0 && menuP.length <= base.length && num.length === 0 && ['yes', 'no', 'next', 'stop', 'off', 'close'].every(w => menuP.indexOf(w) >= 0) && !menuP.some(p => /^menu /.test(p) || /do you want/i.test(p)), menu: menuP.length, base: base.length, extra, offeredQ }; }
async function M13(FT, mut) { const r = rig(FT, mut); const t = await r.F.ask('menu find'), flat = r.F.flat().map(x => x.toLowerCase()); const r2 = rig(FT, mut); await r2.F.ask('menu'); const flat2 = r2.F.flat().map(x => x.toLowerCase());
  return { ok: t.kind === 'refusal' && r.page.runs.length === 0 && eq(flat, flat2) && flat.some(x => x === 'how many doors') && !flat.some(x => /^menu /.test(x)), kind: t.kind }; }

(async () => {
  const FT = loadFT(FTsrc), res = {};
  const CASES = { M1, M2, M3, M4, M5, M6, M7, M8, M9, M10, M11, M12, M13 };
  for (const k of Object.keys(CASES)) { const o = await CASES[k](FT, null); res[k] = o.ok; S((o.ok ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(o).slice(0, 360)); }
  const MUTS = [['elementsFirst', 'M1', 'the element questions are the first offers again'], ['orderBroken', 'M2', 'the opening table is reversed'], ['secondFirst', 'M4', 'the second round comes before the opening round'], ['menuNoRun', 'M6', '"yes" does not run the feature\'s own handler'], ['menuNoGate', 'M7', '"yes" on a final feature skips the "Say yes" gate'], ['newWord', 'M12', 'a new word is added to the moment']];
  let red = 0;
  for (const [m, k, what] of MUTS) { const o = await CASES[k](FT, m), d = !o.ok; if (d) red++; S((d ? 'PASS' : 'NOT-DETECTED') + ' MUT ' + m + ' (' + what + '): ' + k + (d ? ' FAILS as it must — ' + JSON.stringify(o).slice(0, 160) : ' did not notice')); }
  const fail = Object.keys(CASES).filter(k => res[k] !== true).length, v = linesJudged === 0 || red < MUTS.length ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-MENU-ROUND checks=' + Object.keys(CASES).length + ' fail=' + fail + ' red=' + red + '/' + MUTS.length + ' linesJudged=' + linesJudged + ' verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1; setTimeout(() => process.exit(process.exitCode), 50);
})();
