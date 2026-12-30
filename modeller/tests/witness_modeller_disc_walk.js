#!/usr/bin/env node
/**
 * W-UX-DISC — headless witness for "Disc = walker" (RESUME_MODELLER_UX_OUTLINER_PILL §W-UX-4):
 *   • a discipline node in the bom-graph is a clickable WALKER entry point (carries data-disc + a ▶ glyph)
 *   • click STR → SURFACES the real STR walk (swbInit done at Open) + expands the STR Walker tab
 *   • click MEP on Clinic → generic 'MEP' has no measured rule in terminal_rules.db → HONEST refusal, NO fabricated run
 *     (retargeted from SampleCastle 2026-07-11 — SampleCastle_ARC.db is ARC-only since feat/embed-8-arc-buildings;
 *      see bim-compiler prompts/WITNESS_SAMPLECASTLE_MEP_STALE.md. Clinic_ARC.db: ARC|1984 MEP|99 PLB|3 STR|534.)
 *
 * Wiring gate (TestArchitecture §Browser Testing); the STR walk VALUES are proven by the node W-STR-* suite.
 * Serves viewer/ + the repo modeller/ residents (the live ../modeller/<db> playground).
 */
'use strict';
require('../tools/tool_click');   // a real click on a tool opens its group first (SPEC_REVIT_LENS §4d)
var http = require('http'), fs = require('fs'), path = require('path');
var { chromium } = require(path.join(process.env.HOME, 'bim-ootb', 'tests', 'node_modules', 'playwright'));   // absolute — no NODE_PATH dependency (same pattern as witness_dw_pixelprobe's puppeteer)

var ROOT = path.join(__dirname, '..', '..');
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm',
  '.json': 'application/json', '.css': 'text/css', '.db': 'application/octet-stream', '.data': 'application/octet-stream' };

function serve() {
  return new Promise(function (resolve) {
    var srv = http.createServer(function (req, res) {
      var p = decodeURIComponent(req.url.split('?')[0]);
      var fp = path.join(ROOT, p === '/' ? 'modeller/modeller.html' : p);
      fs.readFile(fp, function (e, buf) {
        if (e) { res.statusCode = 404; return res.end('nf'); }
        res.setHeader('Content-Type', MIME[path.extname(fp)] || 'application/octet-stream');
        res.setHeader('Accept-Ranges', 'bytes');
        res.end(buf);
      });
    });
    srv.listen(0, function () { resolve(srv); });
  });
}

async function openResidentAndSeed(page, key) {
  await page.click('#b-open');
  await page.waitForTimeout(120);
  await page.click('#m-open-panel .mo-row[data-key="' + key + '"]');
  await page.waitForFunction(function (k) {
    var t = window.BOMTreeOutliner && window.BOMTreeOutliner._currentTree && window.BOMTreeOutliner._currentTree();
    return !!t && Object.keys(t.nodes).some(function (id) { return t.nodes[id].kind === 'disc'; });
  }, key, { timeout: 25000 }).catch(function () {});
  await page.waitForTimeout(300);
}

(async function () {
  var srv = await serve();
  var port = srv.address().port;
  var logs = [];
  var browser = await chromium.launch();
  var page = await browser.newPage();
  page.on('console', function (m) { logs.push(m.text()); });
  page.on('pageerror', function (e) { logs.push('PAGEERROR ' + e.message); });

  await page.goto('http://localhost:' + port + '/modeller/modeller.html', { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(function () { return window.__sceneReady === true && !!window.SQL; }, { timeout: 25000 }).catch(function () {});

  var pass = 0, fail = 0;
  function chk(name, cond, extra) { if (cond) { pass++; console.log('  ✅ ' + name + (extra ? '  ' + extra : '')); } else { fail++; console.log('  ❌ ' + name + (extra ? '  ' + extra : '')); } }
  console.log('═══ W-UX-DISC — disc = walker (headless) ═══');

  // ── STR disc → surfaces the real walk (SampleHouse) ─────────────────────────────────────────────
  await openResidentAndSeed(page, 'SampleHouse');
  var discDom = await page.evaluate(function () {
    var nodes = [].slice.call(document.querySelectorAll('#bo-tree [data-disc]'));
    return { count: nodes.length, hasSTR: nodes.some(function (d) { return d.getAttribute('data-disc') === 'STR'; }),
      glyph: nodes.length ? !!nodes[0].querySelector('.bn-walk') : false };
  });
  chk('B1 discipline nodes are walker entry points (data-disc + ▶ glyph)', discDom.count >= 1 && discDom.glyph, 'discNodes=' + discDom.count);
  chk('B2 SampleHouse exposes an STR disc node', discDom.hasSTR);

  logs.length = 0;
  await page.click('#bo-tree [data-disc="STR"]');
  // §WALK-AFTER-SEED: a disc click now waits for the ARC seed to settle before it walks (window.discWalk →
  // _awaitArcSeed, up to 300 s), so the old fixed 250 ms read the log before any §DISC-WALK line existed
  // (B3/B4/B6 red on main 16b3c205, instrument timing, not the walker). Wait for the line itself.
  async function waitLog(re, ms) { var t0 = Date.now(); while (Date.now() - t0 < ms) { if (logs.some(function (l) { return re.test(l); })) return Date.now() - t0; await page.waitForTimeout(200); } return -1; }
  var strMs = await waitLog(/§DISC-WALK STR /, 120000);
  console.log('  §UXDISC-WAIT STR ms=' + strMs + ' afterSeed="' + (logs.filter(function (l) { return /§WALK-AFTER-SEED/.test(l); })[0] || 'none') + '"');
  var strSurfaced = logs.some(function (l) { return /§DISC-WALK STR surfaced/.test(l); });
  chk('B3 click STR → §DISC-WALK STR surfaced (real walk, not faked)', strSurfaced, logs.filter(function (l) { return /DISC-WALK/.test(l); })[0] || '');
  var strTabOpen = await page.evaluate(function () { return window.Bonsai.outliner._collapsed['tcat|strwalk'] === false; });
  chk('B4 STR Walker tab expanded on STR click', strTabOpen);

  // ── MEP disc → honest refusal (Clinic ships MEP|99 meta rows, but the generic 'MEP' disc has NO
  //    measured rule in terminal_rules.db — Clinic is column-framed → _dwRules routes it there) ─────
  // Retargeted from SampleCastle (WITNESS_SAMPLECASTLE_MEP_STALE.md, 2026-07-11): SampleCastle_ARC.db
  // is ARC-only (ARC|3342, zero MEP rows) since feat/embed-8-arc-buildings, so its MEP node no longer
  // exists — a test-oracle drift, same pattern fix/terminal-oracle-source (PR #725) fixed elsewhere.
  await openResidentAndSeed(page, 'Clinic');
  var mepEl = await page.waitForSelector('#bo-tree [data-disc="MEP"]', { timeout: 30000 }).catch(function () { return null; });
  chk('B5 Clinic exposes an MEP disc node', !!mepEl);

  logs.length = 0;
  var sweepsBefore = await page.evaluate(function () { return (window.Bonsai.oplog && window.Bonsai.oplog.db) ? window.Bonsai.oplog._geomOps().filter(function (o) { return o.op_type === 'GEOM_SWEEP'; }).length : 0; });
  // Harness robustness: if B5 found no MEP node this click throws — catch it (and skip it entirely
  // when mepEl is null, so we don't burn page.click's own 30s selector timeout) so B6-B8 still tally
  // as honest FAILs instead of the whole suite crashing on an uncaught TimeoutError.
  if (mepEl) {
    try { await page.click('#bo-tree [data-disc="MEP"]'); }
    catch (e) { logs.push('HARNESS click [data-disc="MEP"] threw: ' + e.message); }
  } else {
    logs.push('HARNESS no [data-disc="MEP"] node — click skipped, B6 will tally as FAIL');
  }
  // discWalk MEP is async (seed wait + rwInit + route); wait for its honest-refusal (or routed) log to land
  var mepMs = await waitLog(/§DISC-WALK MEP /, 120000);
  console.log('  §UXDISC-WAIT MEP ms=' + mepMs);
  await page.waitForTimeout(300);
  var sweepsAfter = await page.evaluate(function () { return (window.Bonsai.oplog && window.Bonsai.oplog.db) ? window.Bonsai.oplog._geomOps().filter(function (o) { return o.op_type === 'GEOM_SWEEP'; }).length : 0; });
  // DiscWalker (terminal_rules.db) now backs the MEP-family disc click. The generic 'MEP' disc has NO
  // measured rule in terminal_rules.db → honest REFUSE (the named PLB/ACMV/FP/ELEC DO walk — see
  // witness_modeller_terminal_walk.js). Either the old no-walk or the new REFUSE log is an honest refusal.
  var mepRefused = logs.some(function (l) { return /§DISC-WALK MEP (no-walk|REFUSE)/.test(l); });
  var mepRouted = logs.some(function (l) { return /§DISC-WALK MEP (routed|placed)/.test(l); });
  chk('B6 click MEP → honest §DISC-WALK MEP refusal (no measured rule)', mepRefused && !mepRouted, logs.filter(function (l) { return /DISC-WALK MEP/.test(l); })[0] || '');
  chk('B7 NO fabricated run — GEOM_SWEEP count unchanged', sweepsAfter === sweepsBefore, 'before=' + sweepsBefore + ' after=' + sweepsAfter);

  var loadFail = logs.concat([]).filter(function (l) { return /LOAD_FAIL|PAGEERROR/.test(l); });
  chk('B8 no script LOAD_FAIL / pageerror', loadFail.length === 0, loadFail.slice(0, 2).join(' | '));

  if (fail) { console.log('--- DISC-WALK logs ---'); logs.filter(function (l) { return /DISC-WALK|RW_INIT|rwInit|FAIL/.test(l); }).forEach(function (l) { console.log('   ' + l); }); }
  console.log('W-UX-DISC: ' + pass + ' PASS / ' + fail + ' FAIL');
  await browser.close(); srv.close();
  process.exit(fail ? 1 : 0);
})().catch(function (e) {
  // Last-resort net (harness robustness): never die on an uncaught rejection — report + honest FAIL exit.
  console.log('  ❌ UNCAUGHT — witness aborted: ' + String(e && e.message || e).split('\n')[0]);
  process.exit(1);
});
