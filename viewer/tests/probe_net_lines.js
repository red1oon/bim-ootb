// ⚠ DO NOT REMOVE — PROBE P-NET-LINES (the real page) for prompts/NLP_GUIDED_CATEGORIES.md "Owner decisions 2026-12-07" #2. READ ITS OUTPUT (and viewer/tests/probe_net_lines.log); the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the app said nothing when the network was cut or came back. Owner 2026-12-07: "When cut offline ... say 'You are Offline' and when ON, say 'Your are online.'" (typo fixed).
//   N1  Talk LISTENING: the browser's offline event -> the app's own voice says exactly "You are offline." once; online -> exactly "You are online." once; `§NET_STATE offline spoken=true` / `online spoken=true`.
//   N2  a REPEATED event of the same state says nothing again (once per change): offline, offline, online, online -> 2 lines, not 4.
//   N3  Talk NOT listening (mic off, panel mounted): nothing is spoken; the status line carries the exact line; `§NET_STATE ... spoken=false`.
//   N4  Talk never mounted (Find never opened): the same status line, `spoken=false`, no page error.
//   N0  VACUOUS GUARD: the page reached the viewer (guidMap loaded) and the seam recorded speech at all; else INCONCLUSIVE (never PASS).
// Real viewer/viewer.html on HHS Office, headless desktop, software GL, service worker blocked; context.setOffline drives the real browser events. Voice = the documented test seam window.__findTalkTest (stub engine + recording speaker).
//   Spoken text is read from the recorded speaker, never from a picture.
// RED CONTROLS (a served-file mutant must make ITS check FAIL, else INCONCLUSIVE): noSpeak (main.js: talkSay never called) -> N1 · repeats (main.js: the once-per-change guard off) -> N2
// RUN: node viewer/tests/probe_net_lines.js
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.sql': 'text/plain', '.png': 'image/png' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_net_lines.log'), out = [];
let MUT = null; const MUTSEEN = {};
const MUTS = {
  noSpeak: { re: /\/viewer\/main\.js$/, ed: [['!!(APP.talkSay && APP.talkSay(line))', 'false']] },
  repeats: { re: /\/viewer\/main\.js$/, ed: [['if (_netAnnounced === online) return;', '']] } };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const INIT = () => {
  window.__said = []; window.__stub = { listening: false, cb: null };
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; window.__stub.listening = true; }, stop() { window.__stub.listening = false; }, setPhrases: async () => {}, level: () => 0.5 } };
};
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; }
      if (MUT && MUTS[MUT].re.test(p)) { const src = String(b); const o2 = MUTS[MUT].ed.reduce((a, [x, t]) => a.replace(x, t), src); if (o2 === src) S('§PROBE MUTANT ' + MUT + ' DID NOT APPLY to ' + p); else MUTSEEN[MUT] = true; b = Buffer.from(o2); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const loaded = pg => pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false);

  async function open(mount) {
    const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await ctx.addInitScript(INIT);
    const pg = await ctx.newPage(), errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('dialog', d => d.dismiss());
    pg.on('console', m => { const t = m.text(); if (/§NET_STATE|§NET_STATUS/.test(t)) logs.push(t); });
    for (let g = 0; g < 2 && !(await loaded(pg)); g++) { await pg.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 }); for (let i = 0; i < 3000 && !(await loaded(pg)); i++) await sleep(100); }
    if (mount) { await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
      await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!window.__findTalk && !!document.getElementById('find-talk-pill'))); i++) await sleep(200); await sleep(1500); }
    return { ctx, pg, errs, logs, ok: await loaded(pg) };
  }
  const pill = async (pg, want) => { for (let k = 0; k < 3; k++) { const on = await pg.evaluate(() => !!window.__stub.listening); if (on === want) return true; await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 60; i++) { await sleep(100); if ((await pg.evaluate(() => !!window.__stub.listening)) === want) return true; } } return false; };
  const lines = (pg) => pg.evaluate(() => ({ said: window.__said.filter(x => /^You are (on|off)line\.$/.test(x)), all: window.__said.length, status: (document.getElementById('status') || {}).textContent }));
  const cnt = (L, re) => L.filter(l => re.test(l)).length;

  async function drive(mut, only) {
    MUT = mut; const R = [], ck = (id, ok, m) => { if (only && only.indexOf(id) < 0) return; R.push([id, !!ok, m]); if (!mut) S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
    // ── N1 / N2 / N3: Talk mounted ──
    { const { ctx, pg, errs, logs, ok } = await open(true);
      const mic = await pill(pg, true);
      await ctx.setOffline(true); await sleep(500); const a = await lines(pg);
      await pg.evaluate(() => window.dispatchEvent(new Event('offline'))); await sleep(300); const b = await lines(pg);   // a repeat of the same state
      await ctx.setOffline(false); await sleep(500); const c = await lines(pg);
      await pg.evaluate(() => window.dispatchEvent(new Event('online'))); await sleep(300); const d = await lines(pg);
      ck('N0', ok && mic, 'the page reached the viewer (loaded=' + ok + ') and the Talk pill listens (' + mic + ')');
      ck('N1', a.said.length === 1 && a.said[0] === 'You are offline.' && c.said.length === 2 && c.said[1] === 'You are online.' && cnt(logs, /§NET_STATE offline spoken=true/) === 1 && cnt(logs, /§NET_STATE online spoken=true/) === 1,
        'Talk LISTENING: offline -> spoken ' + JSON.stringify(a.said) + '; online -> spoken ' + JSON.stringify(c.said) + ' · `§NET_STATE offline spoken=true` x' + cnt(logs, /§NET_STATE offline spoken=true/) + ', `online spoken=true` x' + cnt(logs, /§NET_STATE online spoken=true/));
      ck('N2', b.said.length === 1 && d.said.length === 2 && cnt(logs, /§NET_STATE/) === 2, 'a repeated event says nothing again: after offline,offline -> ' + b.said.length + ' line; after online,online -> ' + d.said.length + ' lines in all; `§NET_STATE` lines ' + cnt(logs, /§NET_STATE/) + ' (must be 2)');
      if (!mut) {   // N3 mic off, same page
        const off = await pill(pg, false); const before = (await lines(pg)).said.length; const l0 = cnt(logs, /§NET_STATE/);
        await ctx.setOffline(true); await sleep(500); const e = await lines(pg); const n1 = cnt(logs, /§NET_STATE/) - l0;
        await ctx.setOffline(false); await sleep(500); const f = await lines(pg); const n2 = cnt(logs, /§NET_STATE/) - l0;
        ck('N3', off && e.said.length === before && e.status === 'You are offline.' && n1 === 1 && f.said.length === before && f.status === 'You are online.' && n2 === 2 && cnt(logs, /§NET_STATE offline spoken=false/) === 1 && cnt(logs, /§NET_STATE online spoken=false/) === 1,
          'Talk NOT listening (mic off ' + off + '): offline -> nothing spoken (' + (e.said.length - before) + ' new lines), status line ' + JSON.stringify(e.status) + ', `§NET_STATE offline spoken=false` x' + cnt(logs, /§NET_STATE offline spoken=false/) + ' · back online -> nothing spoken (' + (f.said.length - before) + ' new), status line ' + JSON.stringify(f.status) + ', `online spoken=false` x' + cnt(logs, /§NET_STATE online spoken=false/) + ' · `§NET_STATE` lines since the mic went off: ' + n1 + ' after the cut, ' + n2 + ' after the return (must be 1, 2)');
      }
      ck('N5', errs.length === 0, 'page errors: ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''));
      await ctx.close(); }
    // ── N4: Talk never mounted ──
    if (!mut) { const { ctx, pg, errs, logs, ok } = await open(false);
      const has = await pg.evaluate(() => typeof APP.talkSay);
      await ctx.setOffline(true); await sleep(500); const a = await lines(pg); await ctx.setOffline(false); await sleep(300);
      ck('N4', ok && a.all === 0 && a.status === 'You are offline.' && cnt(logs, /§NET_STATE offline spoken=false/) === 1 && errs.length === 0,
        'Talk never mounted (A.talkSay ' + has + '): offline -> status line ' + JSON.stringify(a.status) + ', nothing spoken (' + a.all + '), `spoken=false` x' + cnt(logs, /§NET_STATE offline spoken=false/) + ', page errors ' + errs.length);
      await ctx.close(); }
    return R;
  }
  const base = process.env.ONLY_RED ? [] : await drive(null, null);
  const want = { noSpeak: ['N1'], repeats: ['N2'] };
  let redOk = 0, redN = 0;
  for (const m of (process.env.ONLY_BASE ? [] : Object.keys(want))) {
    const R = await drive(m, want[m]); redN++;
    const judged = R.length === want[m].length, failed = R.filter(x => !x[1]).map(x => x[0]), detected = judged && failed.length > 0 && MUTSEEN[m];
    if (detected) redOk++; S((detected ? 'PASS' : 'FAIL') + ' RED ' + m + ': ' + (MUTSEEN[m] ? '' : 'MUTANT NEVER SERVED · ') + 'checks ' + want[m].join('+') + ' ' + (detected ? 'FAIL as they must (' + failed.join('+') + ')' : 'did NOT detect the defect (judged ' + R.length + ')'));
  }
  const fail = base.filter(x => !x[1]).length + (redN - redOk), vacuous = base.length < 6 || !(base.find(x => x[0] === 'N0') || [0, false])[1];
  S('§P-NET-LINES checks=' + base.length + ' fail=' + base.filter(x => !x[1]).length + ' red=' + redOk + '/' + redN + ' verdict=' + (vacuous ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('§P-NET-LINES ERROR ' + (e && e.stack || e)); process.exit(2); });
