// ⚠ DO NOT REMOVE — PROBE (wiring on the REAL NL page, headless, no screenshots) for prompts/NL_VOICE.md Part D D3 / D4 / D7. Read its § lines; the exit code is not evidence.
// What it proves on nl/index.html itself: a miss spoken by the voice is SHOWN in the status line word for word (D3) and nothing ran; "louder"/"softer" show their line (D4); a press on the pill holds the voice (D7).
// RUN: node nl/tests/probe_voice_pkg_page.js   (serves this checkout; the HHS DB falls back to ~/bim-ootb when the checkout's copy is a pointer stub)
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { chromium } = require(path.join(os.homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright'));
const ROOT = path.resolve(__dirname, '../..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.svg': 'image/svg+xml' };
const out = []; const S = m => { out.push(m); console.log(m); };
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ headless: true }), pg = await br.newPage({ viewport: { width: 1400, height: 900 } }), errs = [];
  pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { if (/§NL_VOICE (line|sound|hold)/.test(m.text())) S('  ' + m.text()); });
  await pg.goto(o + '/nl/index.html?db=../buildings/HHS_Office_Federated_extracted.db&sheet=1');
  await pg.waitForFunction(() => /loaded|elements/i.test((document.getElementById('status') || {}).textContent || ''), null, { timeout: 120000 });
  for (let i = 0; i < 200 && !(await pg.evaluate(() => !!window.__nlVoice)); i++) await pg.waitForTimeout(100);
  const st = () => pg.evaluate(() => document.getElementById('micState').textContent);
  const asked0 = await pg.evaluate(() => document.querySelectorAll('#log .turn, #log > *').length);
  await pg.evaluate(() => window.__nlVoice.final('[unk]')); await pg.waitForTimeout(300); const m1 = await st();
  const asked1 = await pg.evaluate(() => document.querySelectorAll('#log .turn, #log > *').length);
  S(`§PROBE D3 first miss → status line ${JSON.stringify(m1)} · turns ${asked0} → ${asked1} (nothing ran) → ${m1.startsWith("Sorry, I didn't catch that.") && asked0 === asked1 ? 'PASS' : 'FAIL'}`);
  await pg.waitForTimeout(3300);
  await pg.evaluate(() => window.__nlVoice.final('[unk]')); await pg.waitForTimeout(300); const m2 = await st();
  S(`§PROBE D3 second miss (3.3 s after the first: the M6 quiet window is 3 s) → ${JSON.stringify(m2)} → ${m2 === 'Still not clear. Try a quieter place, or touch the screen. Say out each letter?' ? 'PASS' : 'FAIL'}`);
  await pg.evaluate(() => window.__nlVoice.final('louder')); await pg.waitForTimeout(300); const m3 = await st(); const pr = await pg.evaluate(() => window.__nlVoice.prefs.vol());
  S(`§PROBE D4 "louder" at the maximum → ${JSON.stringify(m3)} · volume ${pr} → ${m3 === "That's as loud as I can go. Turn up your device volume." && pr === 1 ? 'PASS' : 'FAIL'}`);
  await pg.evaluate(() => window.__nlVoice.final('softer')); await pg.waitForTimeout(300); const pr2 = await pg.evaluate(() => window.__nlVoice.prefs.vol()), ls = await pg.evaluate(() => localStorage.getItem('bim_nl_voice_prefs_v1'));
  S(`§PROBE D4 "softer" → volume ${pr2}, remembered ${ls} → ${pr2 === 0.8 && /"vi":3/.test(ls) ? 'PASS' : 'FAIL'}`);
  await pg.evaluate(() => { const p = document.getElementById('talkPill'); p.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await pg.waitForTimeout(60);
  const h1 = await pg.evaluate(() => window.__nlVoice.state().held); await pg.evaluate(() => { const p = document.getElementById('talkPill'); p.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); }); await pg.waitForTimeout(60);
  const h2 = await pg.evaluate(() => window.__nlVoice.state().held);
  S(`§PROBE D7 press on the pill → held ${h1} · release → held ${h2} → ${h1 === true && h2 === false ? 'PASS' : 'FAIL'}`);
  S(`§PROBE page errors ${errs.length}${errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''} → ${errs.length === 0 ? 'PASS' : 'FAIL'}`);
  const bad = out.filter(l => /→ FAIL/.test(l)).length; S('§PROBE-VOICE-PKG-PAGE verdict=' + (bad ? 'FAIL' : 'PASS') + ' (' + out.filter(l => /→ PASS/.test(l)).length + ' pass)');
  fs.writeFileSync(path.join(__dirname, 'probe_voice_pkg_page.log'), out.join('\n') + '\n'); await br.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('§PROBE ERROR ' + (e && e.stack || e)); process.exit(2); });
