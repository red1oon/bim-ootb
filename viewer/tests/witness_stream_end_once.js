#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-STREAM-END-ONCE (bim-compiler prompts/BROWSER_SCALE_GROWTH.md WI-8 D1, §STREAM_END_ONCE, 2026-12-11)
// ISSUE it proves or disproves: "stream-end work runs on every progressive flush" — A._flushInstanced is also the progressive
// flush (every 5,000 elements), so its tail (billboard lookups + §PHOTO_PREWARM) ran mid-stream: two LIKE scans per flush, and the
// prewarm armed at 500 elements fired its 8 s idle timeout MID-STREAM — one frozen streaming frame of seconds, and MEP smoothing
// covered only what had streamed so far (same Hospital files: geoms=1573 on one run, 1979 on another).
// Two cold Hospital loads, fresh normal profile each. Per load, from the console in order:
//   WRONG   §PHOTO_PREWARM or §MEP_SMOOTH_NORMALS before §CONTRACT_CHECK · more than one §BILLBOARD_NAME line · §STREAM_END_ONCE
//           count ≠ 1 or its at= not N/N · the two loads' §MEP_SMOOTH_NORMALS geoms= differ · a §PAGEERROR.
//   INCONCLUSIVE  a load never logged §CONTRACT_CHECK or §PHOTO_PREWARM (nothing judged).
// Red control: the judge runs again on load 1's real lines with §PHOTO_PREWARM moved before §CONTRACT_CHECK — it must say WRONG.
// USE: PORT=8611 node viewer/tests/witness_stream_end_once.js --run LOGFILE  |  --log LOGFILE.   Read the log after every run.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const argv = process.argv.slice(2), runAt = argv.indexOf('--run'), logAt = argv.indexOf('--log');
const TAGS = /§CONTRACT_CHECK|§PHOTO_PREWARM|§MEP_SMOOTH_NORMALS|§BILLBOARD_NAME|§BILLBOARD_ART|§STREAM_END_ONCE|§PAGEERROR/;
const LOADS = ['L1', 'L2'];

// judge(lines of ONE load, in console order) → { bad: [], inc: [], geoms }
function judgeLoad(L) {
  const bad = [], inc = [], at = (re) => L.findIndex(l => re.test(l));
  const iC = at(/§CONTRACT_CHECK/), iP = at(/§PHOTO_PREWARM/), iM = at(/§MEP_SMOOTH_NORMALS/);
  if (iC < 0) inc.push('no §CONTRACT_CHECK');
  if (iP < 0) inc.push('no §PHOTO_PREWARM');
  if (iC >= 0 && iP >= 0 && iP < iC) bad.push('§PHOTO_PREWARM before §CONTRACT_CHECK');
  if (iC >= 0 && iM >= 0 && iM < iC) bad.push('§MEP_SMOOTH_NORMALS before §CONTRACT_CHECK');
  const nName = L.filter(l => /§BILLBOARD_NAME/.test(l)).length;
  if (nName > 1) bad.push('§BILLBOARD_NAME x' + nName);
  const ends = L.filter(l => /§STREAM_END_ONCE/.test(l));
  if (ends.length !== 1) bad.push('§STREAM_END_ONCE x' + ends.length);
  else { const m = ends[0].match(/at=(\d+)\/(\d+)/); if (!m || m[1] !== m[2]) bad.push('§STREAM_END_ONCE not at the end: ' + ends[0].slice(0, 80)); }
  if (L.some(l => /§PAGEERROR/.test(l))) bad.push('pageerror');
  const g = ((L[iM] || '').match(/geoms=(\d+)/) || [])[1];
  return { bad, inc, geoms: g == null ? null : Number(g), nName, iC, iP };
}

function judge(logFile) {
  const all = fs.readFileSync(logFile, 'utf8').split('\n');
  const of = (t) => all.filter(l => l.startsWith('[' + t + '] ')).map(l => l.slice(t.length + 3));
  const bad = [], inc = [], geoms = [];
  for (const t of LOADS) {
    const r = judgeLoad(of(t));
    r.bad.forEach(x => bad.push(t + ' ' + x)); r.inc.forEach(x => inc.push(t + ' ' + x)); geoms.push(r.geoms);
    console.log(`§W_SEO_LOAD tag=${t} lines=${of(t).length} contractIdx=${r.iC} prewarmIdx=${r.iP} billboardName=${r.nName} geoms=${r.geoms}`);
  }
  if (geoms[0] != null && geoms[1] != null && geoms[0] !== geoms[1]) bad.push('geoms differ ' + geoms[0] + ' vs ' + geoms[1]);
  // red control on REAL lines: move load 1's §PHOTO_PREWARM to before its §CONTRACT_CHECK; the same judge must say WRONG.
  const L1 = of('L1'), iP = L1.findIndex(l => /§PHOTO_PREWARM/.test(l)), iC = L1.findIndex(l => /§CONTRACT_CHECK/.test(l));
  let red = 'not-run';
  if (iP >= 0 && iC >= 0) { const m = L1.slice(); const [p] = m.splice(iP, 1); m.splice(iC, 0, p); red = judgeLoad(m).bad.length ? 'caught' : 'MISSED'; }
  if (red === 'MISSED') bad.push('red control not detected');
  const v = bad.length ? 'WRONG' : (inc.length || red !== 'caught') ? 'INCONCLUSIVE' : 'PASS';
  console.log(`§W_STREAM_END_ONCE_VERDICT ${v} loads=${LOADS.length} geoms=${geoms.join('/')} redControl=${red}` +
    (bad.length ? ' failed=' + bad.join(' | ') : '') + (inc.length ? ' inconclusive=' + inc.join(' | ') : ''));
  return v;
}

async function run(logFile) {
  let puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { puppeteer = require(path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); }
  const PORT = process.env.PORT || 8611, BLD = process.env.BLD || 'Hospital', out = fs.createWriteStream(logFile);
  for (const tag of LOADS) {
    const b = await puppeteer.launch({ headless: 'new', protocolTimeout: 2400000, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'wseo-')),
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
    try {
      const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 });
      let prewarmSeen = false;
      p.on('console', m => { const t = m.text(); if (/§PHOTO_PREWARM/.test(t)) prewarmSeen = true; if (TAGS.test(t)) out.write('[' + tag + '] ' + t.slice(0, 300) + '\n'); });
      p.on('pageerror', e => out.write('[' + tag + '] §PAGEERROR ' + e.message + '\n'));
      // CPU renderer: skip the paint while streaming only (same method as every BROWSER_SCALE_GROWTH load probe).
      await p.evaluateOnNewDocument(() => { const iv = setInterval(() => { const A = window.APP; if (!A || !A.renderer || A.renderer.__s) return;
        const r = A.renderer.render.bind(A.renderer); A.renderer.__s = 1; A.renderer.render = function () { if (A.streaming) return; return r.apply(null, arguments); }; clearInterval(iv); }, 50); });
      await p.goto(`http://localhost:${PORT}/viewer/viewer.html?db=/buildings/${BLD}_extracted.db`, { waitUntil: 'domcontentloaded', timeout: 300000 });
      await p.waitForFunction(() => window.APP && window.APP.activeBuilding && window.APP.buildingsRendered && window.APP.buildingsRendered.has(window.APP.activeBuilding) && !window.APP.streaming, { timeout: 2400000, polling: 500 });
      // §PHOTO_PREWARM is an idle callback (≤ 8 s timeout) after stream end; the CPU renderer's first full paint can hold the main
      // thread for a minute first. Wait for its line, at most 300 s, then 5 s for anything that would follow it.
      for (let k = 0; k < 600 && !prewarmSeen; k++) await new Promise(r => setTimeout(r, 500));
      await new Promise(r => setTimeout(r, 5000));
    } finally { await b.close(); }
  }
  await new Promise(r => out.end(r));
}

(async () => {
  if (runAt >= 0) { await run(argv[runAt + 1]); }
  const f = runAt >= 0 ? argv[runAt + 1] : argv[logAt + 1];
  if (!f) { console.log('USE: --run LOGFILE | --log LOGFILE'); process.exit(2); }
  const v = judge(f); process.exit(v === 'PASS' ? 0 : v === 'WRONG' ? 1 : 2);
})().catch(e => { console.error(e); process.exit(2); });
