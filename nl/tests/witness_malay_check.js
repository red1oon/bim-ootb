// ⚠ DO NOT REMOVE — W-MALAY-CHECK for prompts/NL_VOICE.md "Malay check page (2026-12-07)". READ nl/tests/witness_malay_check.log after every run; the exit code is not evidence.
// ISSUES THIS PROVES OR DISPROVES (each check names its issue):
//   M1  the page must be self-contained: loads with 0 page errors and makes 0 requests beyond its own file (no script, font, image, beacon, recogniser).
//   M2  SpeechRecognition.available() crashes automated Chromium: under navigator.webdriver (a headless run IS one) the page prints "skipped: automated browser" and calls available() 0 times.
//   M3  on a real device (webdriver masked, a spy standing in for the API): available() is asked EXACTLY for ms-MY, id-ID, en-US with processLocally:true; install() is never called; the answers are printed;
//       only ms / id voices are listed, each with name, lang, localService; the user agent is printed.
//   M4  "Copy result" puts exactly the shown text on the clipboard (what the owner pastes back).
//   M0  VACUOUS GUARD: the run reached "done" in both modes; else INCONCLUSIVE, never PASS.
// RED CONTROLS (each served-file mutant must make ITS check FAIL, else the witness cannot see the defect): noGuard (webdriver guard removed) -> M2 · beacon (a fetch to an outside host) -> M1 · callsInstall (install() called) -> M3
// RUN: node nl/tests/witness_malay_check.js
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const FILE = path.join(__dirname, '..', 'malay_check.html'), LOG = path.join(__dirname, 'witness_malay_check.log'), out = [];
const S = m => { out.push(m); console.log(m); };
const MUTS = {
  noGuard: { ed: [['if (navigator.webdriver) {', 'if (false) {']], want: ['M2'] },
  beacon: { ed: [["put('done');", "fetch('https://example.invalid/b').catch(function () {}); put('done');"]], want: ['M1'] },
  callsInstall: { ed: [["put('SpeechRecognition.install present", "SR && SR.install && SR.install({ langs: ['ms-MY'], processLocally: true }); put('SpeechRecognition.install present"]], want: ['M3'] } };
// the stand-in for a real phone: a spy on the recogniser API + a fixed voice list; webdriver masked
const SPY = () => {
  window.__avail = []; window.__install = [];
  const SR = function () {}; SR.available = o => { window.__avail.push(JSON.stringify(o)); return Promise.resolve({ 'ms-MY': 'downloadable', 'id-ID': 'available', 'en-US': 'available' }[o.langs[0]]); };
  SR.install = o => { window.__install.push(JSON.stringify(o)); return Promise.resolve(true); }; window.SpeechRecognition = SR;
  const V = [['Google Bahasa Indonesia', 'id-ID', false], ['Malay Female', 'ms-MY', true], ['English US', 'en-US', true], ['Idiom', 'ido', true]].map(([name, lang, localService]) => ({ name, lang, localService }));
  Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => V, addEventListener() {} }, configurable: true });
  Object.defineProperty(navigator, 'webdriver', { get: () => false, configurable: true });
};
const AUTOMATED_SPY = () => {   // the automated browser: webdriver stays true; the spy only counts calls
  window.__avail = []; window.__install = [];
  const SR = function () {}; SR.available = o => { window.__avail.push(JSON.stringify(o)); return Promise.resolve('available'); }; SR.install = () => { window.__install.push('x'); }; window.SpeechRecognition = SR;
};
(async () => {
  let MUT = null; const MUTSEEN = {}, served = [];
  const srv = http.createServer((q, r) => { served.push(q.url); if (q.url.split('?')[0] !== '/malay_check.html') { r.writeHead(404); r.end(); return; }
    let b = String(fs.readFileSync(FILE));
    if (MUT) { const o2 = MUTS[MUT].ed.reduce((a, [x, t]) => a.replace(x, t), b); if (o2 === b) S('§MALAY MUTANT ' + MUT + ' DID NOT APPLY'); else MUTSEEN[MUT] = true; b = o2; }
    r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(b); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/malay_check.html';
  const br = await chromium.launch();

  async function drive(mut, only) {
    MUT = mut; served.length = 0; const R = [], ck = (id, ok, m) => { if (only && only.indexOf(id) < 0) return; R.push([id, !!ok, m]); if (!mut) S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
    // ── automated mode (the default here: navigator.webdriver is true) ──
    const c1 = await br.newContext(); await c1.addInitScript(AUTOMATED_SPY); const p1 = await c1.newPage(), e1 = [], req1 = [];
    p1.on('pageerror', e => e1.push(String(e.message))); p1.on('request', q => { if (!/^data:/.test(q.url())) req1.push(q.url()); });
    await p1.route(u => !u.href.startsWith(base) && !/^data:/.test(u.href), r => r.abort());
    await p1.goto(base); const wd = await p1.evaluate(() => navigator.webdriver); await p1.click('#go'); let t1 = ''; for (let i = 0; i < 100 && !/done/.test(t1); i++) { await new Promise(r => setTimeout(r, 100)); t1 = await p1.evaluate(() => document.getElementById('out').textContent); }
    const avail1 = await p1.evaluate(() => window.__avail.length), done1 = /done/.test(t1);
    const outside = req1.filter(u => !u.startsWith(base));
    ck('M1', e1.length === 0 && outside.length === 0 && req1.filter(u => u.startsWith(base)).length === 1 && served.length === 1, 'page errors ' + e1.length + ' · requests: ' + req1.length + ' in all, own file ' + req1.filter(u => u.startsWith(base)).length + ', outside ' + outside.length + (outside.length ? ' ' + JSON.stringify(outside) : '') + ' · the server saw ' + served.length + ' request(s)');
    ck('M2', wd === true && done1 && /on-device availability: skipped: automated browser/.test(t1) && avail1 === 0, 'automated browser (navigator.webdriver=' + wd + '): the page prints "skipped: automated browser" = ' + /skipped: automated browser/.test(t1) + ' and SpeechRecognition.available was called x' + avail1 + ' (must be 0)');
    await c1.close();
    // ── device mode: webdriver masked, spy API, fixed voices ──
    const c2 = await br.newContext(); await c2.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(base).origin }); await c2.addInitScript(SPY); const p2 = await c2.newPage(), e2 = [];
    p2.on('pageerror', e => e2.push(String(e.message))); await p2.route(u => !u.href.startsWith(base) && !/^data:/.test(u.href), r => r.abort());
    await p2.goto(base); await p2.click('#go'); let t2 = ''; for (let i = 0; i < 100 && !/done/.test(t2); i++) { await new Promise(r => setTimeout(r, 100)); t2 = await p2.evaluate(() => document.getElementById('out').textContent); }
    const done2 = /done/.test(t2), st = await p2.evaluate(() => ({ avail: window.__avail.slice(), inst: window.__install.slice(), ua: navigator.userAgent }));
    const voiceLines = t2.split('\n').filter(l => /^\s+voice: /.test(l));
    ck('M3', done2 && JSON.stringify(st.avail) === JSON.stringify(['ms-MY', 'id-ID', 'en-US'].map(l => JSON.stringify({ langs: [l], processLocally: true }))) && st.inst.length === 0
      && /on-device ms-MY: downloadable/.test(t2) && /on-device id-ID \(control\): available/.test(t2) && /on-device en-US \(control\): available/.test(t2) && /install present: yes/.test(t2)
      && voiceLines.length === 2 && voiceLines.some(l => l.indexOf('Malay Female | ms-MY | localService=true') >= 0) && voiceLines.some(l => l.indexOf('Google Bahasa Indonesia | id-ID | localService=false') >= 0) && t2.indexOf('user agent: ' + st.ua) >= 0 && e2.length === 0,
      'device mode: available() asked ' + JSON.stringify(st.avail) + ' · install() called x' + st.inst.length + ' (must be 0) · voice lines ' + voiceLines.length + ' of 4 stand-in voices (ms + id only; "ido" and en-US left out) ' + JSON.stringify(voiceLines.map(s => s.trim())) + ' · user agent printed ' + (t2.indexOf('user agent: ' + st.ua) >= 0) + ' · page errors ' + e2.length);
    let clip = null; try { await p2.click('#copy'); await new Promise(r => setTimeout(r, 300)); clip = await p2.evaluate(() => navigator.clipboard.readText()); } catch (e) { clip = 'ERR ' + e.message; }
    ck('M4', clip === t2 && t2.length > 100, 'Copy result: clipboard == the shown text = ' + (clip === t2) + ' (' + (clip || '').length + ' chars)');
    await c2.close();
    ck('M0', done1 && done2, 'both modes reached "done": automated ' + done1 + ', device ' + done2);
    return R;
  }
  const base_ = await drive(null, null); let redOk = 0, redN = 0;
  for (const m of Object.keys(MUTS)) { const R = await drive(m, MUTS[m].want); redN++; const failed = R.filter(x => !x[1]).map(x => x[0]), detected = R.length === MUTS[m].want.length && failed.length > 0 && MUTSEEN[m];
    if (detected) redOk++; S((detected ? 'PASS' : 'FAIL') + ' RED ' + m + ': ' + (MUTSEEN[m] ? '' : 'MUTANT NEVER SERVED · ') + 'checks ' + MUTS[m].want.join('+') + ' ' + (detected ? 'FAIL as they must (' + failed.join('+') + ')' : 'did NOT detect the defect')); }
  const fail = base_.filter(x => !x[1]).length + (redN - redOk), vac = !(base_.find(x => x[0] === 'M0') || [0, false])[1] || base_.length < 5;
  S('§W-MALAY-CHECK checks=' + base_.length + ' fail=' + base_.filter(x => !x[1]).length + ' red=' + redOk + '/' + redN + ' verdict=' + (vac ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('§W-MALAY-CHECK ERROR ' + (e && e.stack || e)); process.exit(2); });
