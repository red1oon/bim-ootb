// ⚠ DO NOT REMOVE — PROBE (real audio) for prompts/NLP_GUIDED_CATEGORIES.md §G17 (4) Part A/B. READ THE OUTPUT/LOG; an exit code is not evidence.
// Usage: python3 -m http.server 8794 --bind 127.0.0.1 (from the repo root);
//        node nl/tests/probe_voice_audio.js <port> <picks.json> <wav-dir> [pageQuery]
// picks.json = [{term, group}] in the order of wav-dir/pNN.wav (Kokoro TTS WAVs kept OUTSIDE the repo). Each WAV is fed to headless Chromium as the
// fake microphone; the page's own mic button is clicked; the §NL_VOICE lines are read. Reports X of N recognised AND snapped to the intended term,
// or exactly what the API said (§NL_VOICE off reason=...). Part B: pass the page query ?vosk_model=<url>&vosk_lib=<url> (a local copy; the consent dialog is accepted). No screenshots, no GPU (software rendering).
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('os').homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright'));
const [PORT, PICKS, WAVS, QUERY] = [process.argv[2] || '8794', process.argv[3], process.argv[4], process.argv[5] || ''];
const PROFILE = fs.mkdtempSync(path.join(require('os').tmpdir(), 'nlvoice-probe-'));   // ONE profile for the whole run: the Vosk model downloads once, then is read from browser storage
const HEADED = !!process.env.HEADED, LIMIT = +process.env.LIMIT || 1e9, WAIT = +process.env.WAIT_S || 22;   // HEADED=1 runs under xvfb-run (env -u DBUS_SESSION_BUS_ADDRESS), the project rule for a headed browser
(async () => {
  const picks = JSON.parse(fs.readFileSync(PICKS, 'utf8')); let ok = 0, n = 0; const offs = new Map();
  for (let i = 0; i < Math.min(picks.length, LIMIT); i++) {
    const wav = path.join(WAVS, 'p' + String(i).padStart(2, '0') + '.wav');
    const ctx0 = await chromium.launchPersistentContext(PROFILE, { headless: !HEADED, permissions: ['microphone'], args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + wav + '%noloop', '--disable-gpu'] });
    const br = { version: () => 'chromium', close: () => ctx0.close() }, pg = ctx0.pages()[0] || await ctx0.newPage(), lines = [], errs = [];
    pg.on('requestfinished', r => { if (/objectstorage\.[^/]*oraclecloud\.com\/.*\/voice\//.test(r.url())) console.log('  §PROBE fetched from OCI: ' + r.url().split('/o/')[1]); });   // where the model and the library really came from
    pg.on('dialog', d => { console.log('  §PROBE dialog: ' + d.message().slice(0, 120)); d.accept(); });   // the one-time model-download consent (Part B)
    pg.on('console', m => { const t = m.text(); if (/§NL_VOICE/.test(t)) lines.push(t); }); pg.on('pageerror', e => errs.push(e.message)); let crashed = false; pg.on('crash', () => { crashed = true; });
    try {
      await pg.goto(`http://127.0.0.1:${PORT}/nl/index.html?db=../buildings/HHS_Office_Federated_extracted.db${QUERY}`);
      await pg.waitForFunction(() => !document.getElementById('q').disabled, null, { timeout: 120000 });
      if (i === 0) console.log('§PROBE browser', br.version(), JSON.stringify(await pg.evaluate(() => ({ SR: typeof (window.SpeechRecognition || window.webkitSpeechRecognition), available: typeof (window.SpeechRecognition || window.webkitSpeechRecognition || {}).available, phrasesCtor: typeof window.SpeechRecognitionPhrase }))));
      await pg.click((await pg.isVisible('#oneMic')) ? '#oneMic' : '#mic');   // the ONE view (default) has its own Listen button
      for (let t = 0; t < WAIT * 4 && !crashed && !lines.some(l => /snap heard=|off reason=|confirm pending/.test(l)); t++) await pg.waitForTimeout(250);
      const off = lines.find(l => /off reason=/.test(l)), snap = lines.find(l => /snap heard=/.test(l));
      n++;
      if (crashed) { offs.set('PAGE-CRASH', (offs.get('PAGE-CRASH') || 0) + 1); console.log(`§PROBE ${i} "${picks[i].term}" PAGE CRASHED after click · voice lines=${JSON.stringify(lines)}`); }
      else if (off) { const r = off.replace(/^.*reason=/, ''); offs.set(r, (offs.get(r) || 0) + 1); console.log(`§PROBE ${i} "${picks[i].term}" OFF ${r}`); }
      else if (snap) { const m = /heard=(".*") -> (null|".*")$/.exec(snap), term = m && m[2] !== 'null' ? JSON.parse(m[2]) : null, hit = term === picks[i].term; if (hit) ok++;
        console.log(`§PROBE ${i} "${picks[i].term}" heard=${m && m[1]} snapped=${term === null ? 'null' : JSON.stringify(term)} ${hit ? 'HIT' : 'MISS'}`); }
      else { offs.set('no-result-in-' + WAIT + 's', (offs.get('no-result-in-' + WAIT + 's') || 0) + 1); console.log(`§PROBE ${i} "${picks[i].term}" NOTHING in ${WAIT}s (no snap, no off) lines=${JSON.stringify(lines)}`); }
      if (errs.length) console.log('  page errors: ' + errs.slice(0, 2).join(' | '));
    } catch (e) { n++; offs.set('error', (offs.get('error') || 0) + 1); console.log(`§PROBE ${i} ERROR ${e.message.split('\n')[0]}`); }
    await br.close();
  }
  console.log(`§PROBE_RESULT ${ok} of ${n} phrases recognised AND snapped to the intended list-2 term` + (offs.size ? ' · voice OFF: ' + [...offs].map(([r, c]) => `${r} ×${c}`).join(', ') : ''));
  process.exit(0);
})();
