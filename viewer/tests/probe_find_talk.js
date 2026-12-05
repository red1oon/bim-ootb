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
let MUT = null; const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0, checks = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); return ok; };
const INIT = () => {   // the test seam: a stub recogniser engine + a recording speaker
  window.__said = []; window.__stub = { listening: false, cb: null };
  window.__findTalkTest = { walkWait: 600000, say: t => { window.__said.push(t); return Promise.resolve(); },
    engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; window.__stub.listening = true; }, stop() { window.__stub.listening = false; }, setPhrases: async () => {}, level: () => 0.5 + 0.4 * Math.sin(performance.now() / 90) } };
};
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } if (MUT && /\/viewer\/find_talk\.js$/.test(p)) b = Buffer.from(String(b).replace("return Object.keys(c).reduce(function (a, k) { return a + c[k]; }, 0); }", "return Math.max.apply(null, Object.keys(c).map(function (k) { return c[k]; })); }")); r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(INIT);
  const pg = await ctx.newPage(), errs = [], logs = [];
  pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { const t = m.text(); if (/§FIND_TALK|§ASK_/.test(t)) logs.push(t); }); pg.on('dialog', d => d.dismiss());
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
  // P9 remembered per device: reload with the stored size audio → the panel comes up folded after the first open; a later explicit open restores it
  const stored = await pg.evaluate(() => localStorage.getItem('bim_find_talk_size_v1')); logs.length = 0;
  await openFind(); await sleep(1500);
  const f9 = await pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0; return { size: window.__findTalk && window.__findTalk.size(), panel: v(document.getElementById('find-panel')), folded: document.getElementById('find-panel').classList.contains('ft-folded'), dot: v(document.getElementById('find-talk-dot')), inline: document.getElementById('find-panel').style.display }; });
  await pg.evaluate(() => APP.openFindPanel('')); await sleep(600);   // ONE click on the toolbar's Find opens it (folded = hidden, not 'shown')
  const f9b = await pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0; return { size: window.__findTalk.size(), panel: v(document.getElementById('find-panel')), stored: localStorage.getItem('bim_find_talk_size_v1') }; });
  ck('P9', stored === 'audio' && f9.size === 'audio' && f9.folded && !f9.panel && !f9.dot && f9b.size === 'open' && f9b.panel, 'stored "' + stored + '" → after reload + the first open: size ' + f9.size + ', Find panel folded ' + f9.folded + ' (inline display ' + f9.inline + ', visible ' + f9.panel + '), mic off so no dot ' + !f9.dot + ' · a later explicit open of Find restores: size ' + f9b.size + ', panel visible ' + f9b.panel + ', stored ' + f9b.stored);
  ck('P10', errs.length === 0, 'page errors: ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''));
  // RED CONTROL on the real page: find_talk.js served with the band's total = the largest class (not the building) → P2 must FAIL, else the probe judged nothing
  MUT = 'wrongTotal'; { const ctx2 = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); const pg2 = await ctx2.newPage(), lg2 = []; pg2.on('console', m => { const t = m.text(); if (/§FIND_TALK ready/.test(t)) lg2.push(t); });
    await pg2.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 });
    for (let i = 0; i < 3000; i++) { if (await pg2.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
    await pg2.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg2.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
    await pg2.click('#find-mode-ask'); for (let i = 0; i < 150 && !lg2.length; i++) await sleep(200); await sleep(2500);
    const r = await p2(pg2, total), det = !r.ok && r.bad.length > 0; checks++; if (!det) fail++; S((det ? 'PASS' : 'FAIL') + ' RED P2-MUT band total = the largest class: P2 ' + (det ? 'FAILS as it must — ' + r.bad.length + ' of ' + r.checked.length + ' rows wrong, e.g. ' + JSON.stringify(r.bad[0]) : 'passed (the probe judged nothing)')); await ctx2.close(); MUT = null; }
  S('§P-FIND-TALK checks=' + checks + ' fail=' + fail + ' verdict=' + (checks < 14 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'));
  S('§PROBE log lines: ' + logs.length + ' since reload; first-load FIND_TALK lines kept in the run output');
  fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('§P-FIND-TALK ERROR ' + (e && e.stack || e)); process.exit(2); });
