// ⚠ DO NOT REMOVE — PROBE P-FIND-TALK (wiring on the REAL page, not a unit witness) for prompts/NLP_GUIDED_CATEGORIES.md §G18 (9)(c). READ ITS OUTPUT (and viewer/tests/probe_find_talk.log); the exit code is not evidence.
// The real viewer/viewer.html on the HHS Office building, headless desktop 1400x900, software GL, service worker blocked. A headless browser has no speech recogniser and no local voice, so the page's
//   voice is the documented test seam `window.__findTalkTest = { engine (stub, callbacks captured), say (records), walkWait }` (set by this probe BEFORE the page loads; never set in production).
//   The questions are fed through voice.js's own `final()` exactly as a recogniser would (the snap → ask → say chain is the real one); Find's real askRun answers.
// ISSUE THIS PROVES OR DISPROVES: the unit witnesses (W-FIND-TALK, W-AUDIO-MODE) judge the rules; this judges that the PAGE follows them: Talk pill + bands mounted in Find ▸ Ask, a spoken question gets
//   Find's own answer card + the one sentence, a typed / tapped question is spoken once, the three sizes fold the REAL panel, and a live mic is never invisible (sampled every 100 ms).
// RUN: node viewer/tests/probe_find_talk.js   (serves this checkout; the HHS DB falls back to ~/bim-ootb when the checkout's copy is a pointer stub)
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_find_talk.log'), out = [];
let MUT = null, MUTAPPLIED = false; const MUTS = {   // source mutants of the SERVED find_talk.js (each red control must make its check FAIL)
  wrongTotal: [["return Object.keys(c).reduce(function (a, k) { return a + c[k]; }, 0); }", "return Math.max.apply(null, Object.keys(c).map(function (k) { return c[k]; })); }"]],
  catWrong: [["o.mut === 'catWrong' ?", 'true ?']],   // a spoken category runs the FIRST category instead of the one named
  noGate: [["o.mut !== 'noGate'", 'false'], ["armed === low(x.t) || o.mut === 'noGate'", 'true']],  // the push without the gate
  noSelect: [["if (ans && ans.guids && ans.guids.length && o.select && o.mut !== 'noSelect')", 'if (false)']],   // Talk film finding 2: "show doors" selects and frames nothing again
  followStays: [["if (o.mut !== 'followStays') follow = [];", '']],   // D-A: the follow-up phrases never leave the grammar
  noLast: [["_dq.ctx.last = _lastCarry();", '_dq.ctx.last = null;']],   // D-A: Find never hands the decoder its last answered plan
  oldFit: [["need = Math.max(need, FIT_PAD * Math.abs(c.dot(right)) / tanH - f, FIT_PAD * Math.abs(c.dot(up)) / tanV - f);", 'need = Math.max(need, FIT_PAD * Math.abs(c.dot(right)) / tanH, FIT_PAD * Math.abs(c.dot(up)) / tanV);']] };   // Talk film finding 6: the fit ignores each corner's depth (the old centre cross-section) so the near corners leave the frame
const MUTFILE = { oldFit: /\/viewer\/nf_room\.js$/, noLast: /\/viewer\/find_ask\.js$/ };   // the served file a mutant edits (default: find_talk.js)
 const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0, checks = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); return ok; };
const INIT = () => {   // the test seam: a stub recogniser engine + a recording speaker
  window.__said = []; window.__cancels = 0; window.__stub = { listening: false, cb: null };
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => { window.__cancels++; };   // NL_VOICE Part D D7: the speaker's cancel is the seam's too
  window.__findTalkTest = { walkWait: 600000, say,
    engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; window.__phr = o.phrases; window.__stub.listening = true; }, stop() { window.__stub.listening = false; }, setPhrases: async p => { window.__phr = p; }, level: () => 0.5 + 0.4 * Math.sin(performance.now() / 90) } };
};
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } if (MUT && (MUTFILE[MUT] || /\/viewer\/find_talk\.js$/).test(p)) { const src = String(b); b = Buffer.from(MUTS[MUT].reduce((a, [f, t]) => a.replace(f, t), src)); MUTAPPLIED = b.toString() !== src; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(INIT);
  const pg = await ctx.newPage(), errs = [], logs = [];
  pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { const t = m.text(); if (/§FIND_TALK|§ASK_|§NL_VOICE (off|mic|line|listening|stop|hold)/.test(t)) logs.push(t); }); pg.on('dialog', d => d.dismiss());
  const openFind = async () => {
    await pg.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 });
    for (let i = 0; i < 3000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
    await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  };
  await openFind(); await pg.click('#find-mode-ask');
  for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
  const total = await pg.evaluate(() => APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0]), els0 = await pg.evaluate(() => Object.keys(APP.guidMap).length);
  S('§PROBE ' + (logs.find(l => /§FIND_TALK ready/.test(l)) || 'NO READY LINE — WRONG') + ' · ' + (logs.find(l => /§FIND_TALK terms/.test(l)) || 'no terms line') + ' · building ' + total + ' elements');
  // P1 the Talk row is in the Ask pane; no Talk element carries .bim-panel
  const p1 = await pg.evaluate(() => ({ inPane: !!document.querySelector('#find-ask-pane #find-talk-row #find-talk-pill'), bimPanel: [...document.querySelectorAll('#find-talk-row,#find-talk-float,#find-talk-dot,#find-talk-pill')].filter(e => e.classList.contains('bim-panel')).length,
    sizes: [...document.querySelectorAll('#find-talk-row .ft-size')].map(b => b.id + (b.hidden ? ':hidden' : ':shown')) }));
  ck('P1', p1.inPane && p1.bimPanel === 0, 'the Talk pill row is the first thing in #find-ask-pane · Talk elements with .bim-panel: ' + p1.bimPanel + ' · size buttons ' + JSON.stringify(p1.sizes));
  // P2 bands: every data-question row has a swatch whose count title + colour equal the independent SQL; every template row is outlined
  const p2 = async (pg, total) => {
    const rowsOf = () => pg.evaluate(() => [...document.querySelectorAll('#find-ask-catalog .ask-q')].map(r => { const b = r.querySelector('.ft-band'), cs = b ? getComputedStyle(b) : null; return { dq: r.classList.contains('ask-dq'), q: (APP._askTalk.suggestions()[+r.getAttribute('data-k')] || {}).text, cls: b ? b.className : null, title: b ? b.title : null, aria: b ? b.getAttribute('aria-label') : null, bgc: cs ? cs.backgroundColor : '', border: cs ? cs.borderTopWidth + ' ' + cs.borderTopStyle : null }; }));
    const seen = {}, checked = [], bad = []; let dqN = 0, dqLabelled = 0, act = [];
    const judge = async rows => { for (const r of rows) {
      if (!r.dq) { if (r.cls) act.push(r); continue; } if (seen[r.q]) continue; seen[r.q] = 1; dqN++; if (r.cls && r.title) dqLabelled++;
      const m = /^(?:how many|show) ([a-z ]+)$/.exec(r.q || ''); if (!m) continue;
      const want = await pg.evaluate(w => { const cls = APP.db.exec('SELECT DISTINCT ifc_class FROM elements_meta')[0].values.map(x => x[0]).filter(c => BimDecoder.noun(c) === w); if (!cls.length) return null; const core = cls[0].replace(/^Ifc/, ''); return APP.db.exec('SELECT COUNT(*) FROM elements_meta WHERE ifc_class LIKE ?', ['%' + core + '%'])[0].values[0][0]; }, m[1].trim());
      if (want == null) continue; const hue = await pg.evaluate(([n, N]) => window.TalkCore.bandHue(n, N), [want, total]);
      const exp = await pg.evaluate(([h, n]) => { const e = document.createElement('span'); e.style.background = 'hsl(' + h + ' ' + (n > 0 ? '70%' : '78%') + ' 52%)'; document.body.appendChild(e); const c = getComputedStyle(e).backgroundColor; e.remove(); return c; }, [hue, want]);   // the browser's own colour for the expected hue
      const ok = r.title === Number(want).toLocaleString('en-US') + ' element' + (want === 1 ? '' : 's') + ' of ' + Number(total).toLocaleString('en-US') && r.aria === r.title && r.bgc === exp;
      checked.push(r.q); if (!ok) bad.push(r.q + ' title ' + r.title + ' bg ' + r.bgc + ' vs ' + exp + ' want n=' + want + ' hue=' + hue); } };
    const settled = async () => { let rows = await rowsOf(); for (let i = 0; i < 200 && !rows.every(r => !r.dq || /cost/.test(r.q || '') || /element/.test(r.title || '')); i++) { await sleep(250); rows = await rowsOf(); } return rows; };   // a row is banded in the preview step (one per animation frame, slow on software GL): wait until every countable row has its band
    await judge(await settled());
    for (const w of ['door', 'column', 'slab', 'plate', 'wall']) { await pg.evaluate(w => { const i = document.getElementById('find-name'); i.value = w; i.dispatchEvent(new Event('input', { bubbles: true })); }, w); await sleep(600); await judge(await settled()); }
    await pg.evaluate(() => { const i = document.getElementById('find-name'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(600);
    return { ok: dqN > 0 && checked.length >= 6 && bad.length === 0 && dqLabelled === dqN && act.length > 0 && act.every(r => /act/.test(r.cls) && r.border === '2px solid'), dqN, dqLabelled, checked, bad, nAct: act.length };
  };
  { const r = await p2(pg, total);
    ck('P2', r.ok, r.dqN + ' data-question rows seen (empty box + 5 typed words), ' + r.dqLabelled + ' carry a swatch with a count title · ' + r.checked.length + ' independently checked against SQL (title == "N elements of ' + total + '", colour == bandHue\'s): ' + JSON.stringify(r.checked) + (r.bad.length ? ' BAD ' + JSON.stringify(r.bad.slice(0, 3)) : '') + ' · ' + r.nAct + ' action rows outlined (2px solid, no fill)'); }
  // P3 pill tap → Listening, the waveform moves
  await pg.click('#find-talk-pill'); for (let i = 0; i < 100 && !(await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100);
  await sleep(300);
  const samples = []; for (let i = 0; i < 8; i++) { samples.push(await pg.evaluate(() => [...document.querySelectorAll('#find-talk-pill .wave i')].map(b => b.style.transform).join('|'))); await sleep(70); }
  const txt = await pg.evaluate(() => document.getElementById('find-talk-txt').textContent), distinct = new Set(samples).size;
  ck('P3', txt === 'Listening' && distinct >= 5 && logs.some(l => /§FIND_TALK voice ready engine=test/.test(l)), 'pill tap → "' + txt + '", the stub engine started, ' + distinct + ' of 8 waveform samples distinct (' + (logs.find(l => /voice ready/.test(l)) || 'no voice line') + ')');
  // the sampler: a live mic must always have a visible pill or dot
  await pg.evaluate(() => { window.__mic = []; const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; window.__micT = setInterval(() => { const L = window.__findTalk.voice() && window.__findTalk.voice().state().phase === 'listening'; window.__mic.push({ L, pill: vis(document.getElementById('find-talk-pill')), dot: vis(document.getElementById('find-talk-dot')), size: window.__findTalk.size() }); }, 100); });
  // P4 voice "how many doors" → Find's own answer card + one sentence
  const doorsN = await pg.evaluate(() => APP.db.exec("SELECT COUNT(*) FROM elements_meta WHERE ifc_class LIKE '%Door%'")[0].values[0][0]), cards0 = await pg.evaluate(() => document.querySelectorAll('.ask-card').length);
  await pg.evaluate(() => { window.__said.length = 0; return window.__stub.cb.final('how many doors'); }); await sleep(900);
  const said4 = await pg.evaluate(() => window.__said.slice()), card4 = await pg.evaluate(() => { const c = [...document.querySelectorAll('.ask-card')].pop(); return { n: document.querySelectorAll('.ask-card').length, text: c ? c.textContent : '' }; });
  const want4 = 'There are ' + doorsN.toLocaleString('en-US') + ' doors.';
  ck('P4', said4[0] === want4 && said4.filter(x => x === want4).length === 1 && card4.n === cards0 + 1 && card4.text.includes(String(doorsN)) && /^Do you want to /.test(said4[1] || ''),
    'voice "how many doors" → spoken ' + JSON.stringify(said4.slice(0, 3)) + ' (want ' + JSON.stringify(want4) + ' once, then the walk\'s first offer) · answer cards ' + cards0 + ' → ' + card4.n + ' · card "' + card4.text.replace(/\s+/g, ' ').slice(0, 90) + '"');
  // P5 a TAPPED question while Listening is spoken once; a keyword by voice works
  await pg.evaluate(() => window.__stub.cb.final('stop')); await sleep(100); await pg.evaluate(() => { window.__said.length = 0; });
  const tapped = await pg.evaluate(() => { const r = [...document.querySelectorAll('#find-ask-catalog .ask-dq')].find(x => /^how many columns/.test(x.textContent.trim()) || /^how many members/.test(x.textContent.trim())); if (!r) return null; const t = r.textContent.trim().replace(/\s+\d.*$/, ''); r.click(); return t; });
  await sleep(900); const said5 = await pg.evaluate(() => window.__said.slice());
  ck('P5', !!tapped && said5.length === 1 && /^There are [\d,]+ /.test(said5[0]), 'tapping the row ' + JSON.stringify(tapped) + ' while Listening → spoken once: ' + JSON.stringify(said5));
  // P6 fold to the pill: the REAL panel is folded (state kept), the float pill is visible, nothing else changed
  await pg.evaluate(() => { const o = APP.closeFindPanel; window.__closeCalls = 0; APP.closeFindPanel = function () { window.__closeCalls++; return o.apply(this, arguments); }; });
  await pg.click('#find-talk-s-pill'); await sleep(300);
  const f6 = await pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0, P = document.getElementById('find-panel'); return { panelDisplay: getComputedStyle(P).display, inline: P.style.display, floatVisible: v(document.getElementById('find-talk-float')), pillVisible: v(document.getElementById('find-talk-pill')), dot: v(document.getElementById('find-talk-dot')), els: Object.keys(APP.guidMap).length, askMode: APP.askIsActive(), cards: document.querySelectorAll('.ask-card').length, sizeKey: localStorage.getItem('bim_find_talk_size_v1'), rule: window.__findTalk.visible(), closeCalls: window.__closeCalls, folded: document.getElementById('find-panel').classList.contains('ft-folded') }; });
  ck('P6', f6.panelDisplay === 'none' && f6.folded && f6.closeCalls === 0 && f6.cards >= 2 && f6.floatVisible && f6.pillVisible && !f6.dot && f6.els === els0 && f6.askMode && f6.sizeKey === 'pill' && f6.rule.pill && !f6.rule.panel,
    'fold → pill: Find panel computed display ' + f6.panelDisplay + ' (hidden by the Talk fold, closeFindPanel called ' + f6.closeCalls + '×; its state kept: Ask mode ' + f6.askMode + ', ' + f6.cards + ' answer cards) · float pill visible ' + f6.floatVisible + ' · dot ' + f6.dot + ' · model elements ' + els0 + ' → ' + f6.els + ' · stored size ' + f6.sizeKey + ' · rule ' + JSON.stringify(f6.rule));
  // P7 pure audio: no pill, the dot is visible, everything else Talk is hidden; a spoken question still answers and walks; Menu brings the panel back
  await pg.click('#find-talk-s-audio'); await sleep(300);
  const f7 = await pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0, ids = ['find-panel', 'find-talk-float', 'find-talk-row', 'find-talk-pill'], vis = {}; ids.forEach(i => { vis[i] = v(document.getElementById(i)); }); return { vis, dot: v(document.getElementById('find-talk-dot')), label: document.getElementById('find-talk-dot').getAttribute('aria-label'), rule: window.__findTalk.visible(), sizeKey: localStorage.getItem('bim_find_talk_size_v1') }; });
  ck('P7a', Object.values(f7.vis).every(x => !x) && f7.dot && f7.rule.dot && f7.sizeKey === 'audio' && /Microphone on/.test(f7.label), 'audio only: visible elements ' + JSON.stringify(f7.vis) + ' · dot visible ' + f7.dot + ' ("' + f7.label + '") · stored ' + f7.sizeKey);
  await pg.evaluate(() => { window.__said.length = 0; return window.__stub.cb.final('how many slabs'); }); await sleep(900);
  const slabN = await pg.evaluate(() => APP.db.exec("SELECT COUNT(*) FROM elements_meta WHERE ifc_class LIKE '%Slab%'")[0].values[0][0]), said7 = await pg.evaluate(() => window.__said.slice());
  ck('P7b', said7[0] === 'There are ' + slabN + ' slabs.' && /^Do you want to /.test(said7[1] || ''), 'audio only, voice "how many slabs" → spoken ' + JSON.stringify(said7.slice(0, 2)) + ' (want "There are ' + slabN + ' slabs." then the walk)');
  await pg.evaluate(() => window.__stub.cb.final('stop')); await sleep(100); await pg.evaluate(() => { window.__said.length = 0; return window.__stub.cb.final('Menu'); }); await sleep(700);
  const f7c = await pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0; return { size: window.__findTalk.size(), panel: v(document.getElementById('find-panel')), pillRow: v(document.getElementById('find-talk-row')), dot: v(document.getElementById('find-talk-dot')), said: window.__said.slice() }; });
  ck('P7c', f7c.size === 'open' && f7c.panel && f7c.pillRow && !f7c.dot && f7c.said.includes('Here is the menu.'), 'audio only, voice "Menu" → size ' + f7c.size + ', Find panel visible ' + f7c.panel + ', the pill row in the pane ' + f7c.pillRow + ', dot ' + f7c.dot + ' (the pill shows the mic), spoken ' + JSON.stringify(f7c.said));
  // P7d a live mic with Find CLOSED by its ✕ (size open, Ask pane gone from the screen): the dot takes over; reopening hands back to the pill
  await pg.evaluate(() => APP.closeFindPanel()); await sleep(400);
  const f7d = await pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0; return { panel: v(document.getElementById('find-panel')), pill: v(document.getElementById('find-talk-pill')), dot: v(document.getElementById('find-talk-dot')), L: window.__findTalk.voice().state().phase === 'listening', size: window.__findTalk.size() }; });
  await pg.evaluate(() => APP.openFindPanel('')); await sleep(500);
  const f7e = await pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0; return { panel: v(document.getElementById('find-panel')), pill: v(document.getElementById('find-talk-pill')), dot: v(document.getElementById('find-talk-dot')) }; });
  ck('P7d', f7d.size === 'open' && f7d.L && !f7d.panel && !f7d.pill && f7d.dot && f7e.panel && f7e.pill && !f7e.dot, 'size open, mic on, Find closed by ✕ → panel ' + f7d.panel + ', pill ' + f7d.pill + ', dot ' + f7d.dot + ' (a live mic is never invisible) · Find reopened → panel ' + f7e.panel + ', pill ' + f7e.pill + ', dot ' + f7e.dot);
  // P8 stop from the dot: fold to audio again, tap the dot → mic off → dot gone (nothing on screen); the sampler never saw a live mic with nothing visible
  await pg.click('#find-talk-s-audio'); await sleep(250);
  await pg.click('#find-talk-dot'); await sleep(400);
  const f8 = await pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0; clearInterval(window.__micT); const m = window.__mic; return { dot: v(document.getElementById('find-talk-dot')), listening: window.__stub.listening, phase: window.__findTalk.voice().state().phase, n: m.length, live: m.filter(x => x.L).length, blind: m.filter(x => x.L && !x.pill && !x.dot).length, sizes: [...new Set(m.map(x => x.size))] }; });
  ck('P8', !f8.dot && !f8.listening && f8.phase !== 'listening' && f8.live > 20 && f8.blind === 0, 'tap the dot → mic off (stub listening ' + f8.listening + ', phase ' + f8.phase + '), dot gone · sampled every 100 ms: ' + f8.n + ' samples, ' + f8.live + ' with the mic on, ' + f8.blind + ' with the mic on and neither pill nor dot visible · sizes seen ' + JSON.stringify(f8.sizes));
  // P9 remembered per device: reload with the stored size → the panel comes up folded after the first open; a later explicit open restores it.
  //   NL_VOICE Part D D8 CHANGED the stored size from 'audio' to 'pill': the P8 dot tap turns the mic off, and audio-only folds back to the Talk pill FIRST so "Tap Talk" points at something visible (expectation changed, check kept)
  const stored = await pg.evaluate(() => localStorage.getItem('bim_find_talk_size_v1')); logs.length = 0;
  await openFind(); await sleep(1500);
  const f9 = await pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0; return { size: window.__findTalk && window.__findTalk.size(), panel: v(document.getElementById('find-panel')), folded: document.getElementById('find-panel').classList.contains('ft-folded'), dot: v(document.getElementById('find-talk-dot')), inline: document.getElementById('find-panel').style.display }; });
  await pg.evaluate(() => APP.openFindPanel('')); await sleep(600);   // ONE click on the toolbar's Find opens it (folded = hidden, not 'shown')
  const f9b = await pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0; return { size: window.__findTalk.size(), panel: v(document.getElementById('find-panel')), stored: localStorage.getItem('bim_find_talk_size_v1') }; });
  ck('P9', stored === 'pill' && f9.size === 'pill' && f9.folded && !f9.panel && !f9.dot && f9b.size === 'open' && f9b.panel, 'stored "' + stored + '" → after reload + the first open: size ' + f9.size + ', Find panel folded ' + f9.folded + ' (inline display ' + f9.inline + ', visible ' + f9.panel + '), mic off so no dot ' + !f9.dot + ' · a later explicit open of Find restores: size ' + f9b.size + ', panel visible ' + f9b.panel + ', stored ' + f9b.stored);
  await pg.close(); await ctx.close();   // the first page's render loop would starve the P11 pages (software GL)
  // ── P11 (§G18 (9)(c) follow-up): a Find CATEGORY and the › ERP push by voice, on the real page ──
  //   P11a  A.findCategories() == the independent SQL (X of N) and each tree row's own label == the category's label
  //   P11b  for EVERY category: SAY it (stub engine → voice.js → the facade) and TAP its row (a real pointerup on the tree row), each starting from ANOTHER selection:
  //         same guid set, same bar text, same cost text, same tooltip (0 mismatches of N); the spoken sentence == "<head>: <n> elements, cost <cost>." built here from the bar's DOM text
  //   P11c  "send to ERP" → the gate line, 0 `§PROJ_PUSH project=` lines; "yes" → exactly 1 + the page's status / link said; again → the prompt, "no" → still 1; again + "yes" → 2
  const mkPage = async () => { const c = await br.newContext({ viewport: { width: 800, height: 520 }, serviceWorkers: 'block' }); await c.addInitScript(INIT); const g = await c.newPage(), pl = [], er = [];
    g.on('console', m => { const t = m.text(); if (/§PROJ_PUSH|§FIND_MULTISEL|§FIND_TALK (category|push|gate|bar|follow)|§ASK_FOLLOW|§NL_VOICE confirm/.test(t)) pl.push(t); }); g.on('pageerror', e => er.push(String(e.message))); g.on('dialog', d => d.dismiss());
    await g.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 });
    for (let i = 0; i < 3000; i++) { if (await g.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
    await g.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await g.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
    await g.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !(await g.evaluate(() => !!window.__findTalk && !!document.getElementById('find-talk-pill'))); i++) await sleep(200); await sleep(1500);
    await g.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await g.evaluate(() => window.__stub.listening)); i++) await sleep(100);
    return { g, pl, er, c }; };
  const SNAP = () => { const A = window.APP, s = A.findSelection(), set = s.set ? [...s.set].sort() : [], b = e => (document.getElementById(e) || {}); let h = 0; for (const x of set.join('|')) h = (h * 31 + x.charCodeAt(0)) >>> 0;
    return { n: set.length, h, text: b('find-selected-text').textContent, cost: b('find-selected-cost').textContent, title: b('find-selected-cost').title, barShown: getComputedStyle(document.getElementById('find-selected')).display !== 'none' }; };
  const settleSel = async g => { await g.evaluate(() => APP.findSelection().ready); await sleep(300); };   // the bar's cost is FINAL when the page says so (A.findSelection().ready), then a short look
  const p11cat = async (pg, cats) => {
    const rows = [], bad = [];
    const mark = () => pg.evaluate(() => { window.__selTok = window.APP.findSelection().set; });
    const moved = () => pg.evaluate(() => window.APP.findSelection().set !== window.__selTok);
    const waitMoved = async () => { for (let i = 0; i < 100 && !(await moved()); i++) await sleep(150); await settleSel(pg); };
    const tap = async c => { await pg.evaluate(() => document.getElementById('find-mode-find').click()); await sleep(150); const ok = await pg.evaluate(c0 => { if (APP._setTreeMode) APP._setTreeMode(c0.mode); const row = [...document.querySelectorAll('[data-find-parent]')].find(r => r.getAttribute('data-find-parent') === c0.value); if (!row) return false; window.__selTok = APP.findSelection().set; row.querySelector('span:nth-child(2)').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse' })); return true; }, c);
      if (ok) await waitMoved(); const sn = await pg.evaluate(SNAP); await pg.evaluate(() => document.getElementById('find-mode-ask').click()); await sleep(150); return ok ? sn : null; };
    const say = async c => { await pg.evaluate(() => window.__stub.cb.final('stop')); await pg.evaluate(() => { window.__said.length = 0; }); await mark();   // NL_VOICE D2: while the walk offers choices only the offered one is heard — changing topic = "stop" first
     await pg.evaluate(l => window.__stub.cb.final(l), c.label); await waitMoved(); for (let i = 0; i < 40 && !(await pg.evaluate(() => window.__said.length)); i++) await sleep(100);
      return { sn: await pg.evaluate(SNAP), said: await pg.evaluate(() => window.__said.slice()) }; };
    // pass A: SAY every category in turn (each starts from the previous category's selection, so each one must really move it); pass B: TAP every category, walking back from a different one
    // (a warm-up tap of the first category first), so each tap also starts from another selection. 2N + 1 drills.
    const SA = [], TB = [];
    await tap(cats[cats.length - 1]);   // warm-up (not judged): the first selection after load waits for the ERP database (its currency precision) before the cost is final; Talk then waits up to 30 s and says no cost rather than a transitional figure
    for (let i = 0; i < cats.length; i++) { const t0 = Date.now(); SA.push(await say(cats[i])); console.log('§PROBE P11b say ' + (i + 1) + '/' + cats.length + ' ' + JSON.stringify(cats[i].label) + ' ' + (Date.now() - t0) + ' ms'); }
    await tap(cats[0]); for (let i = cats.length - 1; i >= 0; i--) { const t0 = Date.now(); TB[i] = await tap(cats[i]); console.log('§PROBE P11b tap ' + (i + 1) + '/' + cats.length + ' ' + JSON.stringify(cats[i].label) + ' ' + (Date.now() - t0) + ' ms'); }
    for (let i = 0; i < cats.length; i++) { const c = cats[i], sd = SA[i], tp = TB[i], S1 = sd.sn;
      const head = String(S1.text).split(' · ')[0], m = /(\d[\d,]*) elements?/.exec(S1.title || ''), want = head + (m || /\d/.test(S1.cost) ? ': ' + [m ? m[1] + ' element' + (m[1] === '1' ? '' : 's') : null, /\d/.test(S1.cost) ? 'cost ' + S1.cost.trim() : null].filter(Boolean).join(', ') : ' selected') + '.';
      const same = tp && S1.h === tp.h && S1.n === tp.n && S1.text === tp.text && S1.cost === tp.cost && S1.title === tp.title;
      rows.push({ label: c.label, mode: c.mode, n: S1.n, same: !!same, sentenceOk: sd.said[0] === want, said: sd.said[0], want, barShown: S1.barShown, cost: S1.cost });
      if (!same || sd.said[0] !== want) bad.push(c.label + ': ' + (same ? '' : 'say ' + JSON.stringify([S1.n, S1.h, S1.text, S1.cost]) + ' vs tap ' + JSON.stringify(tp && [tp.n, tp.h, tp.text, tp.cost])) + (sd.said[0] === want ? '' : ' said ' + JSON.stringify(sd.said[0]) + ' want ' + JSON.stringify(want))); }
    return { rows, bad };
  };
  const dbCats = async pg => pg.evaluate(() => { const col = c => (APP.db.exec('SELECT DISTINCT ' + c + ' FROM elements_meta WHERE ' + c + ' IS NOT NULL')[0] || { values: [] }).values.map(r => r[0]); return { storey: col('storey'), discipline: col('discipline') }; });
  const p11a = async pg => { const sql = await dbCats(pg), got = await pg.evaluate(() => APP.findCategories().map(c => ({ mode: c.mode, value: c.value, label: c.label })));
    const rowLabels = await pg.evaluate(async () => { await new Promise(r => setTimeout(r, 50)); const out = {}; for (const m of ['storey', 'disc']) { APP._setTreeMode(m); document.querySelectorAll('[data-find-parent]').forEach(r => { out[m + '|' + r.getAttribute('data-find-parent')] = (r.querySelector('span:nth-child(2)') || {}).textContent; }); } return out; });
    const ex = sql.storey.map(v => 'storey|' + v).concat(sql.discipline.map(v => 'disc|' + v)).sort(), have = got.map(c => c.mode + '|' + c.value).sort(), labelBad = got.filter(c => rowLabels[c.mode + '|' + c.value] !== c.label && !String(rowLabels[c.mode + '|' + c.value] || '').startsWith(c.label));
    return { got, N: ex.length, same: JSON.stringify(ex) === JSON.stringify(have), labelBad, rowLabels }; };
  const p11push = async (pg, pl, cats) => {
    const R = {}, cnt = () => pl.filter(l => /§PROJ_PUSH project=/.test(l)).length, saidNow = () => pg.evaluate(() => window.__said.slice()), waitCnt = async n => { for (let i = 0; i < 400 && cnt() < n; i++) await sleep(150); };
    const waitSaid = async re => { for (let i = 0; i < 200; i++) { const s = await saidNow(); if (s.some(x => re.test(x))) return s; await sleep(150); } return saidNow(); };
    const say = async t => { if (!/^(yes|no)$/.test(t)) await pg.evaluate(() => window.__stub.cb.final('stop')); return pg.evaluate(x => window.__stub.cb.final(x), t); };   // D2: "stop" first when changing topic (not before a yes / no)
    await pg.evaluate(() => { window.__said.length = 0; });
    await say(cats[0].label); await waitSaid(/elements|cost|selected/); await sleep(600);
    const bar0 = await pg.evaluate(SNAP); R.bar = bar0; R.said0 = (await saidNow())[0];
    R.offered = await pg.evaluate(() => window.__findTalk.facade.flat().filter(t => /erp/i.test(t)));
    await pg.evaluate(() => { window.__said.length = 0; }); await say('send to ERP'); const s1 = await waitSaid(/Say yes to run/); R.gate = s1.find(x => /Say yes to run/.test(x)); await sleep(500); R.afterSay = cnt();
    await say('yes'); await waitCnt(1); const s2 = await waitSaid(/Project Order|Select|Nothing costable|not reported|ERP/); R.afterYes = cnt(); R.reported = s2.filter(x => !/Say yes|Do you want/.test(x));
    R.status = await pg.evaluate(() => (document.getElementById('status') || {}).textContent); R.link = await pg.evaluate(() => { const a = document.getElementById('find-erp-open'); return a ? { shown: getComputedStyle(a).display !== 'none', text: a.textContent, href: a.getAttribute('href') } : null; });
    await pg.evaluate(() => { window.__said.length = 0; }); await say('send to ERP'); await waitSaid(/Say yes to run/); await say('yes'); const s3 = await waitSaid(/Push again/); await sleep(400);
    R.promptShown = await pg.evaluate(() => !!document.getElementById('find-erp-again')); R.againSaid = s3.find(x => /Push again/.test(x)); R.afterAgainAsk = cnt(); R.pendingAgain = await pg.evaluate(() => window.__findTalk.voice().state().pending);
    await say('no'); await sleep(800); R.afterNo = cnt(); R.promptGone = await pg.evaluate(() => !document.getElementById('find-erp-again')); R.noSaid = (await saidNow()).includes('Not pushed.');
    await pg.evaluate(() => { window.__said.length = 0; }); await say('send to ERP'); await waitSaid(/Say yes to run/); await say('yes'); await waitSaid(/Push again/); await say('yes'); await waitCnt(2); R.afterAgainYes = cnt();
    return R; };
  { const P = await mkPage(); const pg11 = P.g, pl = P.pl;
    const a = await p11a(pg11); ck('P11a', a.same && a.N >= 4 && a.labelBad.length === 0, 'A.findCategories() == the independent SQL: ' + a.got.length + ' of ' + a.N + ' categories (storeys + disciplines), each label == its tree row\'s own text' + (a.labelBad.length ? ' · LABEL ≠ ROW ' + JSON.stringify(a.labelBad.slice(0, 3)) : '') + ' · ' + JSON.stringify(a.got.map(c => c.label)));
    const cats = a.got, r = await p11cat(pg11, cats);
    ck('P11b', r.rows.length === cats.length && cats.length >= 4 && r.bad.length === 0 && r.rows.every(x => x.barShown), 'SAY vs TAP, each from another selection: ' + r.rows.filter(x => x.same).length + ' of ' + cats.length + ' categories gave the same guid set + bar text + cost + tooltip · ' + r.rows.filter(x => x.sentenceOk).length + ' of ' + cats.length + ' spoken sentences == "<head>: <n> elements, cost <cost>." from the bar\'s own DOM · the bar on screen in Ask: ' + r.rows.filter(x => x.barShown).length + ' · e.g. ' + JSON.stringify(r.rows.slice(0, 2).map(x => x.said)) + (r.bad.length ? ' · BAD ' + JSON.stringify(r.bad.slice(0, 2)) : ''));
    const R = await p11push(pg11, pl, cats.filter(c => c.mode === 'storey').concat(cats)[0] ? [cats.filter(c => c.mode === 'storey')[0]] : cats);
    ck('P11c', /Say yes to run send to ERP/.test(R.gate || '') && R.afterSay === 0 && R.afterYes === 1 && R.reported.some(x => /Project Order: /.test(x)) && R.promptShown && /^Push again\?/.test(R.againSaid || '') && R.pendingAgain === 'push again' && R.afterAgainAsk === 1 && R.afterNo === 1 && R.promptGone && R.noSaid && R.afterAgainYes === 2 && R.offered.includes('send to ERP'),
      'the bar said ' + JSON.stringify(R.said0) + ' · offered ' + JSON.stringify(R.offered) + ' · "send to ERP" → ' + JSON.stringify(R.gate) + ', pushes ' + R.afterSay + ' · "yes" → pushes ' + R.afterYes + ', said ' + JSON.stringify(R.reported) + ' (page status ' + JSON.stringify(R.status) + ', link ' + JSON.stringify(R.link && R.link.text) + ') · again → prompt shown ' + R.promptShown + ' said ' + JSON.stringify(R.againSaid) + ' pending ' + R.pendingAgain + ', pushes ' + R.afterAgainAsk + ' · "no" → pushes ' + R.afterNo + ', prompt gone ' + R.promptGone + ', "Not pushed." ' + R.noSaid + ' · again + "yes" → pushes ' + R.afterAgainYes);
    ck('P11d', P.er.length === 0, 'page errors in the category / push drive: ' + P.er.length + (P.er.length ? ' ' + JSON.stringify(P.er.slice(0, 2)) : ''));
    S('§PROBE push log: ' + JSON.stringify(pl.filter(l => /§PROJ_PUSH project=|§PROJ_PUSH_AGAIN|§FIND_TALK (push|gate)/.test(l)).map(l => l.slice(0, 200)))); await P.c.close(); }
  // RED P11-catWrong: the served find_talk.js runs the FIRST category whatever was said → P11b must FAIL; RED P11-noGate: the push without the gate → P11c must FAIL
  for (const [mut, what] of [['catWrong', 'a spoken category runs another category'], ['noGate', 'the push without the gate']]) { MUT = mut; MUTAPPLIED = false;
    const P = await mkPage(); const pg = P.g, pl = P.pl; const a = await p11a(pg); let det = false, why = '';
    if (mut === 'catWrong') { const r = await p11cat(pg, a.got.slice(0, 3)); det = r.bad.length > 0; why = r.bad.length + ' of 3 categories differ from the tap'; }
    else { await pg.evaluate(() => window.__stub.cb.final('stop')); await pg.evaluate(() => { window.__said.length = 0; }); await pg.evaluate(l => window.__stub.cb.final(l), a.got.filter(c => c.mode === 'storey')[0].label); await sleep(3000); await pg.evaluate(() => window.__stub.cb.final('stop')); await pg.evaluate(() => { window.__said.length = 0; }); await pg.evaluate(() => window.__stub.cb.final('send to ERP')); await sleep(3000);
      const n = pl.filter(l => /§PROJ_PUSH project=/.test(l)).length; det = n > 0; why = 'one spoken "send to ERP" with no yes → ' + n + ' push line(s) (want 0)'; }
    checks++; if (!MUTAPPLIED || !det) fail++; S((MUTAPPLIED && det ? 'PASS' : 'FAIL') + ' RED P11-' + mut + ' (' + what + '): mutant applied ' + MUTAPPLIED + ' · the probe ' + (det ? 'FAILS as it must — ' + why : 'did NOT detect it (the probe judged nothing)')); await P.c.close(); MUT = null; }
  // ── P15-P17 (Talk film findings 2, 4, 6 on the REAL page): a spoken "show doors" selects + frames its set through the viewer's OWN group zoom; a spoken storey reframes each time and fits ALL 8 corners of the
  //    selection box; "how many storeys" with one storey selected says "1 storey." — camera numbers read from the live camera (APP.camera), the box from the app's own element table (as NF._bboxOfGuids), never a picture
  const FRAMEJ = () => { const A = window.APP, s = A.findSelection && A.findSelection().set; if (!s || !s.size) return { set: 0 };
    const rows = A.dbQuery('SELECT guid, center_x, center_y, center_z, bbox_x, bbox_y, bbox_z FROM element_transforms'); A.camera.updateMatrixWorld(); A.camera.updateProjectionMatrix();
    const V = A.camera.position.constructor, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; let n = 0;
    for (const r of rows) { if (r[1] == null || !s.has(r[0])) continue; const c = A.ifc2three(r[1], r[2], r[3]), hx = Math.max(r[4] || 0.05, 0.05) / 2, hy = Math.max(r[6] || 0.05, 0.05) / 2, hz = Math.max(r[5] || 0.05, 0.05) / 2; n++;
      [[c.x - hx, c.y - hy, c.z - hz], [c.x + hx, c.y + hy, c.z + hz]].forEach(p => p.forEach((v, i) => { mn[i] = Math.min(mn[i], v); mx[i] = Math.max(mx[i], v); })); }
    let inK = 0, worst = 0; for (let i = 0; i < 8; i++) { const v = new V(i & 1 ? mx[0] : mn[0], i & 2 ? mx[1] : mn[1], i & 4 ? mx[2] : mn[2]).project(A.camera); const m = Math.max(Math.abs(v.x), Math.abs(v.y)); worst = Math.max(worst, m); if (m <= 1 && v.z >= -1 && v.z <= 1) inK++; }
    const c = A.camera, t = A.controls.target; return { set: s.size, withBox: n, corners: inK, worst, pos: [c.position.x, c.position.y, c.position.z], tgt: [t.x, t.y, t.z], centre: [0, 1, 2].map(i => (mn[i] + mx[i]) / 2), size: [0, 1, 2].map(i => mx[i] - mn[i]) }; };
  const camStill = async g => { let last = '', since = Date.now(), t0 = Date.now(); while (Date.now() - t0 < 120000) { const c = await g.evaluate(() => { const c = APP.camera, t = APP.controls.target; return [c.position.x, c.position.y, c.position.z, t.x, t.y, t.z].map(v => v.toFixed(3)).join(','); }); if (c !== last) { last = c; since = Date.now(); } else if (Date.now() - since >= 1500) return true; await sleep(200); } return false; };
  const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const p15 = async () => { const P = await mkPage(), g = P.g, R = {}; const sayW = async (t, re) => { await g.evaluate(() => window.__stub.cb.final('stop')); await g.evaluate(() => { window.__said.length = 0; }); await g.evaluate(l => window.__stub.cb.final(l), t);
      for (let i = 0; i < 400 && !(await g.evaluate(r => window.__said.some(x => new RegExp(r).test(x)), re)); i++) await sleep(150); return g.evaluate(() => window.__said.slice()); };
    R.cam0 = await g.evaluate(() => { const c = APP.camera; return [c.position.x, c.position.y, c.position.z]; }); R.set0 = (await g.evaluate(FRAMEJ)).set;
    R.saidDoors = (await sayW('show doors', '^Showing ')).find(x => /^Showing /.test(x)); R.still1 = await camStill(g); R.doors = await g.evaluate(FRAMEJ);
    R.sqlDoors = await g.evaluate(() => { const cls = APP.db.exec('SELECT DISTINCT ifc_class FROM elements_meta')[0].values.map(x => x[0]).filter(c => BimDecoder.noun(c) === 'doors'); return cls.length ? APP.db.exec('SELECT COUNT(*) FROM elements_meta WHERE ifc_class IN (' + cls.map(c => "'" + c + "'").join(',') + ')')[0].values[0][0] : null; });
    R.doorsLog = P.pl.filter(l => /§FIND_TALK frame/.test(l)).map(l => l.slice(0, 260));
    const cats = (await g.evaluate(() => APP.findCategories())).filter(c => c.mode === 'storey'); R.cats = cats.map(c => c.label); const pick = n => cats.find(c => c.label === n) || null, L1 = pick('Level 1'), L2 = pick('Level 2');
    if (L1 && L2) { await sayW(L1.label, 'elements|selected'); await g.evaluate(() => APP.findSelection().ready); R.still2 = await camStill(g); R.l1 = await g.evaluate(FRAMEJ);
      await sayW(L2.label, 'elements|selected'); await g.evaluate(() => APP.findSelection().ready); R.still3 = await camStill(g); R.l2 = await g.evaluate(FRAMEJ);
      const said = await sayW('how many storeys', '^[0-9]+ storey'); R.storeys = said.find(x => /storey/.test(x)); }
    R.zoomLog = P.pl.filter(l => /§FIND_TALK frame settled/.test(l)).length; R.er = P.er.length; await P.c.close(); return R; };
  const j3 = a => a ? a.map(v => v.toFixed(2)).join(',') : '?';
  const judge15 = R => { const bad = [];
    if (!R.doors || R.doors.set < 1) return ['no selection after "show doors"']; const n = Number((/Showing ([\d,]+)/.exec(R.saidDoors || '') || [])[1].replace(/,/g, ''));
    if (R.doors.set !== n || n !== R.sqlDoors) bad.push('selected ' + R.doors.set + ' vs said ' + n + ' vs SQL ' + R.sqlDoors);
    const mv = dist3(R.cam0, R.doors.pos); if (!(mv > 1)) bad.push('the camera moved only ' + mv.toFixed(3) + ' (want > 1) after "show doors"');
    if (R.doors.corners !== 8) bad.push('doors: ' + R.doors.corners + ' of 8 box corners in frame');
    if (!(R.doors.worst >= 0.9 && R.doors.worst <= 1.0)) bad.push('doors: the frame is not tight/inside: worst NDC ' + R.doors.worst.toFixed(3) + ' (want 0.90..1.00)');
    if (dist3(R.doors.tgt, R.doors.centre) > 0.05) bad.push('doors: the camera target is not the box centre (' + j3(R.doors.tgt) + ' vs ' + j3(R.doors.centre) + ')');
    return bad; };
  const judge16 = R => { const bad = []; if (!R.l1 || !R.l2) return ['Level 1 / Level 2 are not both storeys here: ' + JSON.stringify(R.cats)];
    [['Level 1', R.l1], ['Level 2', R.l2]].forEach(([nm, f]) => { if (f.corners !== 8) bad.push(nm + ': ' + f.corners + ' of 8 box corners in frame'); if (!(f.worst >= 0.9 && f.worst <= 1.0)) bad.push(nm + ': worst NDC ' + f.worst.toFixed(3) + ' (want 0.90..1.00)'); if (dist3(f.tgt, f.centre) > 0.05) bad.push(nm + ': target != box centre'); });
    if (!(dist3(R.l1.pos, R.l2.pos) > 0.5)) bad.push('Level 2 did not reframe: camera moved ' + dist3(R.l1.pos, R.l2.pos).toFixed(3)); if (!(dist3(R.l1.tgt, R.l2.tgt) > 0.5)) bad.push('Level 2: the target did not move'); return bad; };
  { const R = await p15(); S('§PROBE P15 camera: before ' + j3(R.cam0) + ' -> after "show doors" ' + j3(R.doors && R.doors.pos) + ' (moved ' + (R.doors && R.doors.pos ? dist3(R.cam0, R.doors.pos).toFixed(2) : '?') + ') · said ' + JSON.stringify(R.saidDoors) + ' · selected ' + (R.doors && R.doors.set) + ' · SQL ' + R.sqlDoors + ' · corners ' + (R.doors && R.doors.corners) + '/8 worst NDC ' + (R.doors && R.doors.worst.toFixed(3)) + ' · ' + JSON.stringify(R.doorsLog));
    const b15 = judge15(R); ck('P15', !b15.length && R.still1 && R.er === 0, 'Talk film finding 2: a spoken "show doors" selected + framed its set through the viewer\'s own group zoom: ' + (R.doors ? R.doors.set : 0) + ' selected == said == SQL ' + R.sqlDoors + ', camera moved ' + (R.doors && R.doors.pos ? dist3(R.cam0, R.doors.pos).toFixed(2) : '?') + ', box corners ' + (R.doors && R.doors.corners) + '/8 · ' + b15.join(' | '));
    S('§PROBE P16 Level 1: cam ' + j3(R.l1 && R.l1.pos) + ' tgt ' + j3(R.l1 && R.l1.tgt) + ' box ' + j3(R.l1 && R.l1.size) + ' corners ' + (R.l1 && R.l1.corners) + '/8 worst ' + (R.l1 && R.l1.worst.toFixed(3)) + ' · Level 2: cam ' + j3(R.l2 && R.l2.pos) + ' tgt ' + j3(R.l2 && R.l2.tgt) + ' box ' + j3(R.l2 && R.l2.size) + ' corners ' + (R.l2 && R.l2.corners) + '/8 worst ' + (R.l2 && R.l2.worst.toFixed(3)) + ' · moved ' + (R.l1 && R.l2 ? dist3(R.l1.pos, R.l2.pos).toFixed(2) : '?'));
    const b16 = judge16(R); ck('P16', !b16.length && R.still2 && R.still3, 'Talk film finding 6: each spoken storey reframes and fits ALL 8 selection-box corners: Level 1 ' + (R.l1 && R.l1.corners) + '/8, Level 2 ' + (R.l2 && R.l2.corners) + '/8, the camera target = the box centre each time, Level 2 moved the camera ' + (R.l1 && R.l2 ? dist3(R.l1.pos, R.l2.pos).toFixed(2) : '?') + ' · ' + b16.join(' | '));
    ck('P17', R.storeys === '1 storey.', 'Talk film finding 4: "how many storeys" with Level 2 selected said ' + JSON.stringify(R.storeys) + ' (want "1 storey.")'); }
  for (const [mut, id, what] of [['noSelect', 'P15', '"show doors" selects and frames nothing'], ['oldFit', 'P16', 'the fit ignores each corner\'s depth (the old centre cross-section)']]) { MUT = mut; MUTAPPLIED = false;
    const R = await p15(); const bad = id === 'P15' ? judge15(R) : judge16(R); const det = MUTAPPLIED && bad.length > 0; checks++; if (!det) fail++;
    S((det ? 'PASS' : 'FAIL') + ' RED ' + id + '-' + mut + ' (' + what + '): mutant applied ' + MUTAPPLIED + ' · the probe ' + (det ? 'FAILS as it must — ' + bad.slice(0, 2).join(' | ') : 'did NOT detect it (the probe judged nothing)')); MUT = null; }
  // ── P18 (D-A, prompts/NLP_GUIDED_CATEGORIES.md "D-A", on the REAL page): Find holds the last answered question; "and on <storey>" is in the recogniser's list ONLY right after a count ──
  //    ISSUE: "how many doors" then "and on level 2" was refused in Find. The list the recogniser is handed is read raw from the stub engine (start / setPhrases), the answer from the live card and SQL.
  const p18 = async () => { const P = await mkPage(), g = P.g, R = {};
    const said = () => g.evaluate(() => window.__said.slice()), fu = () => g.evaluate(() => (window.__phr || []).filter(t => /^and on /.test(t)));
    const sayW = async (t, re, stopFirst) => { if (stopFirst !== false) await g.evaluate(() => window.__stub.cb.final('stop')); await g.evaluate(() => { window.__said.length = 0; }); await g.evaluate(l => window.__stub.cb.final(l), t);
      for (let i = 0; i < 400 && !(await g.evaluate(r => window.__said.some(x => new RegExp(r).test(x)), re)); i++) await sleep(150); return said(); };
    const waitFu = async want => { let r = []; for (let i = 0; i < 60; i++) { r = await fu(); if (!!r.length === want) break; await sleep(150); } return r; };
    R.start = (await fu()).length; await sayW('show doors', '^Showing '); R.afterList = (await waitFu(false)).length;
    R.saidCount = (await sayW('how many doors', '^There are')).find(x => /^There (are|is) /.test(x)); R.after = await waitFu(true);
    R.storeys = await g.evaluate(() => APP._askTalk.ctx().storeys.filter(s => !/unknown/i.test(s)).map(s => 'and on ' + s.toLowerCase()));
    R.saidFollow = (await sayW('and on level two', 'follow-up of', false)).find(x => /follow-up of/.test(x)); R.card = await g.evaluate(() => { const c = [...document.querySelectorAll('.ask-card')].pop(); return c ? c.textContent : null; });
    R.sql = await g.evaluate(() => { const cls = APP.db.exec('SELECT DISTINCT ifc_class FROM elements_meta')[0].values.map(x => x[0]).filter(c => BimDecoder.noun(c) === 'doors'); return APP.db.exec("SELECT COUNT(*) FROM elements_meta WHERE storey = 'Level 2' AND ifc_class IN (" + cls.map(c => "'" + c + "'").join(',') + ')')[0].values[0][0]; });
    R.afterFollow = (await waitFu(true)).length;   // a follow-up is itself a count: the moment goes on
    const c0 = P.pl.filter(l => /§FIND_TALK category/.test(l)).length; await sayW('Level 2', 'elements|selected'); await g.evaluate(() => APP.findSelection().ready); R.cat = P.pl.filter(l => /§FIND_TALK category/.test(l)).slice(c0); R.afterCat = (await waitFu(false)).length;
    R.last = P.pl.filter(l => /§ASK_FOLLOW/.test(l)).slice(-3); R.er = P.er.length; await P.c.close(); return R; };
  const judge18 = R => { const bad = [], n = Number((/(\d[\d,]*) doors/.exec(R.saidFollow || '') || [])[1] || NaN);
    if (R.start !== 0) bad.push('at start the list holds ' + R.start + ' follow-up phrases'); if (R.afterList !== 0) bad.push('after "show doors" ' + R.afterList);
    if (!R.after || R.after.length !== R.storeys.length || !R.storeys.every(t => R.after.indexOf(t) >= 0)) bad.push('right after the count the list holds ' + JSON.stringify(R.after) + ' want every storey ' + JSON.stringify(R.storeys));
    if (!(n === R.sql && R.sql > 0) || !/Level 2/.test(R.saidFollow || '') || !/\(follow-up of how many doors\)/.test(R.saidFollow || '')) bad.push('the follow-up said ' + JSON.stringify(R.saidFollow) + ' want ' + R.sql + ' doors on Level 2 with "(follow-up of how many doors)"');
    if (!/follow-up of: /.test(R.card || '') || !new RegExp('(^|[^0-9,])' + R.sql + '([^0-9,]|$)').test(R.card || '')) bad.push('the answer card does not carry the count ' + R.sql + ' with the decoder\'s own follow-up statement: ' + JSON.stringify((R.card || '').slice(0, 140)));
    if (R.afterFollow !== R.storeys.length) bad.push('after the follow-up the moment did not go on: ' + R.afterFollow);
    if (R.cat.length !== 1 || !/category "Level 2" mode=storey/.test(R.cat[0] || '')) bad.push('"Level 2" said afterwards was not the category select: ' + JSON.stringify(R.cat)); if (R.afterCat !== 0) bad.push('after the category ' + R.afterCat + ' follow-up phrases remain');
    return bad; };
  { const R = await p18(); S('§PROBE P18 start ' + R.start + ' · after "show doors" ' + R.afterList + ' · after "how many doors" ' + JSON.stringify(R.saidCount) + ' list holds ' + (R.after && R.after.length) + ' of ' + (R.storeys && R.storeys.length) + ' storeys (' + JSON.stringify((R.after || []).slice(0, 4)) + ') · "and on level two" said ' + JSON.stringify(R.saidFollow) + ' · SQL doors on Level 2 ' + R.sql + ' · card ' + JSON.stringify((R.card || '').slice(0, 120)) + ' · after the follow-up ' + R.afterFollow + ' · "Level 2" -> ' + JSON.stringify(R.cat) + ' then ' + R.afterCat + ' · ' + JSON.stringify(R.last));
    const b18 = judge18(R); ck('P18', !b18.length && R.er === 0, 'D-A on the real page: "how many doors" -> the recogniser is handed ' + (R.after && R.after.length) + ' "and on <storey>" phrases (none at start, none after "show doors", none after the category) · "and on level two" -> ' + (R.saidFollow || 'REFUSED') + ' == SQL ' + R.sql + ' · a bare "Level 2" is the category select · ' + b18.join(' | ')); }
  for (const [mut, what] of [['noLast', 'Find never hands the decoder its last answered plan (find_ask.js)'], ['followStays', 'the follow-up phrases never leave the grammar (find_talk.js)']]) { MUT = mut; MUTAPPLIED = false;
    const R = await p18(); const bad = judge18(R); const det = MUTAPPLIED && bad.length > 0; checks++; if (!det) fail++;
    S((det ? 'PASS' : 'FAIL') + ' RED P18-' + mut + ' (' + what + '): mutant applied ' + MUTAPPLIED + ' · the probe ' + (det ? 'FAILS as it must — ' + bad.slice(0, 2).join(' | ') : 'did NOT detect it (the probe judged nothing)')); MUT = null; }
  // P12-P14 (NL_VOICE Part D, on the REAL page with the stub engine): D3 the miss line is SHOWN (#find-talk-line) and SPOKEN · D8 audio-only folds back to the pill BEFORE the stop line is spoken and shown · D7 a press cuts the speech, a hold listens, release sends
    const dBlock = async () => { const P = await mkPage(); const g = P.g;
    for (let i = 0; i < 100 && !(await g.evaluate(() => window.__stub.listening)); i++) await sleep(100);   // mkPage already tapped the pill: the mic is ON
    await g.evaluate(() => window.__stub.cb.final('[unk]')); await sleep(300);
    const m = await g.evaluate(() => ({ line: (document.getElementById('find-talk-line') || {}).textContent, shown: document.getElementById('find-talk-line') && getComputedStyle(document.getElementById('find-talk-line')).display !== 'none', said: window.__said.slice(-1)[0] }));
    ck('P12', m.line === "Sorry, I didn't catch that. Say it again, or say help." && m.shown && m.said === m.line, 'D3 a miss said on the real page: line SHOWN ' + JSON.stringify(m.line) + ' (visible ' + m.shown + ') · SPOKEN ' + JSON.stringify(m.said));
    await g.evaluate(() => { window.__findTalk.setSize('audio', 'probe'); }); await sleep(300);
    const a0 = await g.evaluate(() => ({ phase: window.__findTalk.voice().state().phase, size: window.__findTalk.size(), dot: getComputedStyle(document.getElementById('find-talk-dot')).display, said: window.__said.length }));
    await g.evaluate(() => document.getElementById('find-talk-dot').click()); await sleep(500);
    const a1 = await g.evaluate(() => ({ size: window.__findTalk.size(), dot: getComputedStyle(document.getElementById('find-talk-dot')).display, line: document.getElementById('find-talk-line').textContent, said: window.__said.slice(-1)[0], listening: window.__stub.listening, pillVisible: !!document.getElementById('find-talk-float') && getComputedStyle(document.getElementById('find-talk-float')).display !== 'none' }));
    S('  §PROBE P13 context: stubListening ' + (await g.evaluate(() => window.__stub.listening)) + ' · voice lines ' + JSON.stringify(P.pl.filter(l => /§NL_VOICE/.test(l)).slice(-8)));
    ck('P13', a0.size === 'audio' && a0.dot !== 'none' && a1.size === 'pill' && a1.pillVisible && a1.line === 'Listening off. Tap Talk to speak again.' && a1.said === a1.line && !a1.listening, 'D8 audio-only: phase ' + a0.phase + ', dot shown (' + a0.dot + ') → tap the dot → size ' + a1.size + ' (pill visible ' + a1.pillVisible + ') · mic ' + (a1.listening ? 'ON' : 'off') + ' · line SHOWN ' + JSON.stringify(a1.line) + ' · SPOKEN ' + JSON.stringify(a1.said));
    await g.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await g.evaluate(() => window.__stub.listening)); i++) await sleep(100);
    const c0 = await g.evaluate(() => window.__cancels); await g.evaluate(() => { const p = document.getElementById('find-talk-pill'); p.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await sleep(60);
    const c1 = await g.evaluate(() => ({ cancels: window.__cancels, held: window.__findTalk.voice().state().held })); await sleep(350);
    await g.evaluate(() => { const p = document.getElementById('find-talk-pill'); p.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); }); await sleep(100);
    const c2 = await g.evaluate(() => ({ held: window.__findTalk.voice().state().held, listening: window.__stub.listening }));
    ck('P14', c1.cancels === c0 + 1 && c1.held === true && c2.held === false && c2.listening === true, 'D7 hold-to-talk on the real pill: press → speech cancelled ' + (c1.cancels - c0) + '× at once, held=' + c1.held + ' · after the hold + release held=' + c2.held + ', mic still ' + (c2.listening ? 'ON' : 'off'));
    await P.c.close(); };
  if (process.env.P_ONLY === 'D') { await dBlock(); S('§P-FIND-TALK ONLY-D checks=' + checks + ' fail=' + fail); await br.close(); srv.close(); process.exit(fail ? 1 : 0); }
  await dBlock();
  ck('P10', errs.length === 0, 'page errors: ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''));
  // RED CONTROL on the real page: find_talk.js served with the band's total = the largest class (not the building) → P2 must FAIL, else the probe judged nothing
  MUT = 'wrongTotal'; { const ctx2 = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); const pg2 = await ctx2.newPage(), lg2 = []; pg2.on('console', m => { const t = m.text(); if (/§FIND_TALK ready/.test(t)) lg2.push(t); });
    await pg2.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 });
    for (let i = 0; i < 3000; i++) { if (await pg2.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
    await pg2.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg2.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
    await pg2.click('#find-mode-ask'); for (let i = 0; i < 150 && !lg2.length; i++) await sleep(200); await sleep(2500);
    const r = await p2(pg2, total), det = !r.ok && r.bad.length > 0; checks++; if (!det) fail++; S((det ? 'PASS' : 'FAIL') + ' RED P2-MUT band total = the largest class: P2 ' + (det ? 'FAILS as it must — ' + r.bad.length + ' of ' + r.checked.length + ' rows wrong, e.g. ' + JSON.stringify(r.bad[0]) : 'passed (the probe judged nothing)')); await ctx2.close(); MUT = null; }
  S('§P-FIND-TALK checks=' + checks + ' fail=' + fail + ' verdict=' + (checks < 20 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'));
  S('§PROBE log lines: ' + logs.length + ' since reload; first-load FIND_TALK lines kept in the run output');
  fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('§P-FIND-TALK ERROR ' + (e && e.stack || e)); process.exit(2); });
