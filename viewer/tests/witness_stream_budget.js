#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-STREAM-BUDGET (bim-compiler prompts/BROWSER_SCALE_GROWTH.md WI-8 D2, §STREAM_BUDGET, 2026-12-11)
// ISSUE it proves or disproves: "a streaming frame does 2,000 elements of work, ~230 ms, whatever the machine" (Hospital, measured
// streamTick p50 222 ms on main @ 8ba2d4caf) — and that sizing the batch to a time budget changes NOTHING that is drawn.
// Two cold Hospital loads, fresh normal profile each: ?streamBudget=0 (the old fixed 2,000) and the default budget.
//   WRONG   §CONTRACT_CHECK differs · budget load's tickMs p90 > 1.5 × budgetMs · no §STREAM_BUDGET line on the budget load ·
//           its flush frame max exceeds its flush max by > 10 ms (§FLUSH_OWN_FRAME, WI-8 D3) ·
//           a §PAGEERROR.
//   INCONCLUSIVE  either load lacks §CONTRACT_CHECK, or the budget load judged < 10 work frames.
// Reports both loads' streamMs (wall, first tick → stream end; paint skipped while streaming on the CPU renderer, so real-GPU
// paint per extra frame is NOT in it — the owner's live log carries that cost).
// Red control: the judge on the budget load's real line with p90 set to 3 × budget must say WRONG.
// USE: PORT=8611 node viewer/tests/witness_stream_budget.js --run LOGFILE  |  --log LOGFILE.   Read the log after every run.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const argv = process.argv.slice(2), runAt = argv.indexOf('--run'), logAt = argv.indexOf('--log');
const RUNS = [['OFF', '&streamBudget=0'], ['ON', '']];
const TAGS = /§CONTRACT_CHECK|§STREAM_BUDGET|§PAGEERROR/;
const num = (l, k) => { const m = (l || '').match(new RegExp(k + '=(-?[0-9.]+)')); return m ? Number(m[1]) : null; };

function judgeLoads(off, on) {   // off/on = arrays of lines of one load each
  const bad = [], inc = [], g = (L, re) => L.find(l => re.test(l)) || '';
  const cOff = g(off, /§CONTRACT_CHECK/).replace(/^.*§CONTRACT_CHECK/, ''), cOn = g(on, /§CONTRACT_CHECK/).replace(/^.*§CONTRACT_CHECK/, '');
  if (!cOff || !cOn) inc.push('missing §CONTRACT_CHECK');
  else if (cOff !== cOn) bad.push('contract differs: OFF' + cOff + ' vs ON' + cOn);
  const sb = g(on, /§STREAM_BUDGET /);
  if (!sb) bad.push('no §STREAM_BUDGET on the budget load');
  else {
    const budget = num(sb, 'budgetMs'), p90 = num(sb, 'p90'), wf = num(sb, 'workFrames');
    if (!(wf >= 10)) inc.push('workFrames=' + wf);
    if (!(budget > 0)) bad.push('budget load has budgetMs=' + budget);
    else if (p90 > 1.5 * budget) bad.push('tickMs p90=' + p90 + ' > 1.5 x ' + budget);
    // §FLUSH_OWN_FRAME (WI-8 D3): a flush frame is the flush alone — steps sharing it show as frame − flush > 10 ms
    const ffMax = num(sb.replace(/^.*flushFrameMs/, ''), 'max'), fMax = num(sb.replace(/^.*flushMs max/, 'flushMs max'), 'flushMs max');
    if (ffMax == null || fMax == null) bad.push('§STREAM_BUDGET lacks flushFrameMs/flushMs');
    else if (ffMax - fMax > 10) bad.push('flush frame ' + ffMax + ' ms vs flush ' + fMax + ' ms (steps share the flush frame)');
  }
  if (off.concat(on).some(l => /§PAGEERROR/.test(l))) bad.push('pageerror');
  return { bad, inc };
}

function judge(logFile) {
  const all = fs.readFileSync(logFile, 'utf8').split('\n');
  const of = (t) => all.filter(l => l.startsWith('[' + t + '] ')).map(l => l.slice(t.length + 3));
  const off = of('OFF'), on = of('ON');
  for (const [t, L] of [['OFF', off], ['ON', on]]) console.log('§W_SB_LOAD tag=' + t + ' ' + ((L.find(l => /§STREAM_BUDGET /.test(l)) || '(no §STREAM_BUDGET)').replace(/^.*§STREAM_BUDGET /, '')));
  const r = judgeLoads(off, on);
  // red control on REAL lines: the budget line's p90 pushed to 3 x budget
  let red = 'not-run'; const i = on.findIndex(l => /§STREAM_BUDGET /.test(l));
  if (i >= 0) { const b = num(on[i], 'budgetMs'); const m = on.slice(); m[i] = m[i].replace(/p90=[0-9.]+/, 'p90=' + (3 * b)); red = judgeLoads(off, m).bad.length ? 'caught' : 'MISSED'; }
  if (red === 'MISSED') r.bad.push('red control not detected');
  const v = r.bad.length ? 'WRONG' : (r.inc.length || red !== 'caught') ? 'INCONCLUSIVE' : 'PASS';
  console.log(`§W_STREAM_BUDGET_VERDICT ${v} streamMs OFF=${num(off.find(l => /§STREAM_BUDGET /.test(l)), 'streamMs')} ON=${num(on.find(l => /§STREAM_BUDGET /.test(l)), 'streamMs')} redControl=${red}` +
    (r.bad.length ? ' failed=' + r.bad.join(' | ') : '') + (r.inc.length ? ' inconclusive=' + r.inc.join(' | ') : ''));
  return v;
}

async function run(logFile) {
  let puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { puppeteer = require(path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); }
  const PORT = process.env.PORT || 8611, BLD = process.env.BLD || 'Hospital', out = fs.createWriteStream(logFile);
  for (const [tag, q] of RUNS) {
    const b = await puppeteer.launch({ headless: 'new', protocolTimeout: 2400000, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'wsb-')),
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
    try {
      const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 });
      p.on('console', m => { const t = m.text(); if (TAGS.test(t)) out.write('[' + tag + '] ' + t.slice(0, 400) + '\n'); });
      p.on('pageerror', e => out.write('[' + tag + '] §PAGEERROR ' + e.message + '\n'));
      // CPU renderer: skip the paint while streaming only (same method as every BROWSER_SCALE_GROWTH load probe).
      await p.evaluateOnNewDocument(() => { const iv = setInterval(() => { const A = window.APP; if (!A || !A.renderer || A.renderer.__s) return;
        const r = A.renderer.render.bind(A.renderer); A.renderer.__s = 1; A.renderer.render = function () { if (A.streaming) return; return r.apply(null, arguments); }; clearInterval(iv); }, 50); });
      await p.goto(`http://localhost:${PORT}/viewer/viewer.html?db=/buildings/${BLD}_extracted.db${q}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
      await p.waitForFunction(() => window.APP && window.APP.activeBuilding && window.APP.buildingsRendered && window.APP.buildingsRendered.has(window.APP.activeBuilding) && !window.APP.streaming, { timeout: 2400000, polling: 500 });
    } finally { await b.close(); }
  }
  await new Promise(r => out.end(r));
}

(async () => {
  if (runAt >= 0) await run(argv[runAt + 1]);
  const f = runAt >= 0 ? argv[runAt + 1] : argv[logAt + 1];
  if (!f) { console.log('USE: --run LOGFILE | --log LOGFILE'); process.exit(2); }
  const v = judge(f); process.exit(v === 'PASS' ? 0 : v === 'WRONG' ? 1 : 2);
})().catch(e => { console.error(e); process.exit(2); });
