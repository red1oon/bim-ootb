#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-SW-GENERATED (bim-compiler prompts/JASAD_ROADMAP.md §J6-L3; bim-ootb #4243).
// Read the log after every run: the exit code is not evidence. Verdict line:
//   §SW_GEN_W apps= same_as_committed= derived_version= tests_reading= deploy_step= live_fetch= red= verdict=PASS|FAIL|INCONCLUSIVE
// ISSUE THIS PROVES OR DISPROVES: "the service workers can be WRITTEN at deploy time instead of committed, with CACHE_VERSION derived from the files,
//   without changing one byte of what a user's browser runs except the version, and without ever serving a stale file".
// POPULATION: the six apps with a service worker (viewer, erp, modeller: generated from <app>/sw.src.js; pdf, xls, oplogpic: committed, served as they are).
// CLAIMS, each judged against a side the generator does not compute:
//   G1 same_as_committed  generated sw.js = sw.src.js with ONLY the CACHE_VERSION literal replaced (plain text replace), and the switch moved nothing: sw.src.js
//                         = the last committed sw.js but for the CACHE_VERSION line (line by line). The three committed workers are tracked and parse.
//   G2 derived_version    two runs give the same bytes; the version = 'v' + 8 hex of the SHA-256 of "<file> <code>" lines this witness builds ITSELF (git ls-files,
//                         its own filter, the outside files read by RUNNING the worker in a vm, node crypto); a changed precache file changes it, a changed
//                         tests/ file of the app and a file outside that the worker does not name do not.
//   G3 tests_reading      the node-only tests that read a sw.js pass on the generated files (each by its own verdict line, never its exit code alone).
//   G4 deploy_step        plain text of the workflow files: deploy-pages.yml writes sw.js BEFORE the agent-zip rebuild (#4246: the runner's zlib writes other zip bytes than
//                         the commit, so a version taken after it cannot be reproduced from the commit), before the version stamp and before the minify step;
//                         ci.yml writes it before the first test that reads it (fast-checks) and before the browser tests (e2e); dev.js writes it; .gitignore
//                         holds the three sw.js and git tracks none of them.
//   G5 live_fetch         (only with --live [--ref REF], after a merge) each app's sw.js from the live site: generated apps = the generator's output at REF, run in a vm
//                         (CACHE_VERSION, PRECACHE_ASSETS, LOCAL_LIBS) and, when esbuild 0.23.0 is found (SW_GEN_ESBUILD=<dir>), byte-equal to that output minified
//                         the way deploy-pages.yml minifies it; committed apps = their bytes at REF. Without --live: live_fetch=NOT-RUN (said, never PASS).
// RED CONTROLS (each must be DETECTED in the same run): R1 a generated text with one PRECACHE entry dropped · R2 a generated text whose version is
//   another hex · R3 a "generator" that ignores a changed precache file (the version does not move) · R4 a live text with one entry dropped (with --live).
// NOT RUN here (named on a §SW_GEN_NOT_RUN line): the browser witnesses and tests/specs/38-offline-pwa.spec.js (its VIEWER_URL is a /dev/ path that no
//   longer exists). Fails on main before this change, not judged: viewer/tests/poc_precache_trim.js (A: shell libs), erp/tests/witness_core_untouched.js (CU4).
// Command: node scripts/tests/witness_sw_generated.js [--quick] [--live [--ref REF]]   (--quick leaves out the two slow tests of G3: roundtrip, bump parity)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm'), crypto = require('crypto'), https = require('https');
const ROOT = path.resolve(__dirname, '..', '..'), P = path.posix, say = s => process.stdout.write(s + '\n');
const MS = require(path.join(ROOT, 'scripts', 'lib', 'manifest_source.js'));
const argv = process.argv.slice(2), QUICK = argv.includes('--quick'), LIVE = argv.includes('--live'), REF = argv.includes('--ref') ? argv[argv.indexOf('--ref') + 1] : 'HEAD';
const GEN = ['viewer', 'erp', 'modeller'], COMMITTED = ['pdf', 'xls', 'oplogpic'], SITE = 'https://red1oon.github.io/bim-ootb';
const git = (a, o) => cp.execFileSync('git', a, Object.assign({ cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }, o || {}));
let fails = 0; const inconclusive = [];
const claim = (id, ok, info) => { if (!ok) fails++; say(`  §SW_GEN_CLAIM id=${id} ok=${ok ? 'Y' : 'N'} ${info}`); return ok; };
const sha8 = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 8);

// ---- the independent sides ---------------------------------------------------------------------------------------------------------------------------
/** Run a worker's text in a vm: what a browser would hold in CACHE_VERSION, PRECACHE_ASSETS and LOCAL_LIBS. */
function runWorker(app, text) {
  const noop = () => {}, ctx = { console: { log: noop, warn: noop, error: noop, info: noop, debug: noop }, URL, setTimeout: noop, clearTimeout: noop, setInterval: noop, addEventListener: noop, importScripts: noop,
    caches: {}, fetch: noop, location: { href: 'https://x.invalid/' + app + '/sw.js', origin: 'https://x.invalid', pathname: '/' + app + '/sw.js', hostname: 'x.invalid', search: '' }, registration: { scope: 'https://x.invalid/' + app + '/' }, navigator: {} };
  ctx.self = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(text + '\n;self.__o = { V: CACHE_VERSION, P: PRECACHE_ASSETS, L: (typeof LOCAL_LIBS === "undefined" ? [] : LOCAL_LIBS) };', ctx, { timeout: 10000 });
  return { V: String(ctx.__o.V), P: Array.from(ctx.__o.P), L: Array.from(ctx.__o.L) };
}
/** The version, built here from scratch: git ls-files of the app folder (this witness's own filter), the outside files the RUNNING worker lists, the source itself. */
function ownVersion(app, readBuf, files, srcText) {
  const skip = f => /(^|\/)(test|tests)\//.test(f) || /\.(md|db)$/.test(f) || f === app + '/sw.js' || f === app + '/sw.src.js';
  const w = runWorker(app, srcText), outside = [...new Set([...w.P, ...w.L].filter(x => typeof x === 'string' && x.startsWith('../')).map(x => P.normalize(P.join(app, x.split(/[?#]/)[0]))))].filter(t => !t.startsWith(app + '/'));
  const lines = [];
  for (const f of files.filter(f => !skip(f)).concat(outside)) { const b = readBuf(f); if (b) lines.push(f + ' ' + sha8(b)); }
  lines.push(app + '/sw.src.js ' + sha8(Buffer.from(srcText, 'utf8')));
  return 'v' + crypto.createHash('sha256').update([...new Set(lines)].sort().join('\n')).digest('hex').slice(0, 8);
}
/** WRONG when the generated text is not the source with only the version literal replaced, or the vm reads another list than the source's. */
function judgeText(app, src, text, version) {
  const want = src.replace(/(const CACHE_VERSION\s*=\s*)'v0'/, (m, a) => a + "'" + version + "'"), a = runWorker(app, src), b = runWorker(app, text);
  return { ok: want === text && b.V === version && JSON.stringify(a.P) === JSON.stringify(b.P) && JSON.stringify(a.L) === JSON.stringify(b.L), entries: b.P.length, libs: b.L.length, vmVersion: b.V };
}

(async () => {
  say(`§SW_GEN_START root=${ROOT} head=${git(['rev-parse', '--short=12', 'HEAD']).trim()} quick=${QUICK ? 'Y' : 'N'} live=${LIVE ? 'Y ref=' + REF : 'N'}`);
  const tracked = git(['ls-files']).split('\n').filter(Boolean), trackedSet = new Set(tracked);
  const readDisk = f => { try { return fs.readFileSync(path.join(ROOT, f)); } catch (e) { return null; } };
  const red = { judged: 0, caught: 0 }, redSay = (id, caught, info) => { red.judged++; if (caught) red.caught++; else fails++; say(`  §SW_GEN_RED id=${id} detected=${caught ? 'Y' : 'N'} ${info}`); };

  // ---- G1 + G2 per generated app
  let same = 0, derived = 0;
  for (const app of GEN) {
    const g1 = MS.swGenerate(ROOT, app), g2 = MS.swGenerate(ROOT, app);
    if (g1.fails.length) { claim('G1', false, `app=${app} the generator failed: ${g1.fails[0]}`); continue; }
    const src = fs.readFileSync(path.join(ROOT, app, 'sw.src.js'), 'utf8'), jt = judgeText(app, src, g1.text, g1.version);
    // the switch moved nothing: sw.src.js against the last committed sw.js (the commit that added sw.src.js, its parent; before that commit exists, the merge-base with origin/main)
    let addSha = ''; try { addSha = git(['log', '--diff-filter=A', '--format=%H', '--', app + '/sw.src.js']).trim().split('\n').filter(Boolean).pop() || ''; } catch (e) { addSha = ''; }
    let base = addSha ? addSha + '^' : '', srcAt = src;
    if (addSha) srcAt = git(['show', addSha + ':' + app + '/sw.src.js']);
    else { try { base = git(['merge-base', 'HEAD', 'origin/main']).trim(); } catch (e) { base = ''; } }
    let old = null; try { old = git(['show', base + ':' + app + '/sw.js']); } catch (e) { old = null; }
    if (old == null) inconclusive.push(`G1 ${app}: no committed ${app}/sw.js at ${base || '(no base)'} to compare with`);
    const a = (old || '').split('\n'), b = srcAt.split('\n'), diff = []; for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) diff.push(i + 1);
    const switchOk = old != null && diff.length === 1 && /^const CACHE_VERSION\s*=/.test(a[diff[0] - 1]) && /^const CACHE_VERSION = 'v0';/.test(b[diff[0] - 1]);
    const notTracked = !trackedSet.has(app + '/sw.js') && trackedSet.has(app + '/sw.src.js');
    if (claim('G1', jt.ok && switchOk && notTracked, `app=${app} generated=source_with_the_version_only:${jt.ok ? 'Y' : 'N'} vm_entries=${jt.entries} vm_libs=${jt.libs} vm_version=${jt.vmVersion} switch_vs=${(base || '-').slice(0, 12)} lines_differing=${diff.length}${diff.length ? '@' + diff.slice(0, 3).join(',') : ''} (only the CACHE_VERSION line: ${switchOk ? 'Y' : 'N'}) sw.js_tracked=${trackedSet.has(app + '/sw.js') ? 'Y' : 'N'} sw.src.js_tracked=${trackedSet.has(app + '/sw.src.js') ? 'Y' : 'N'}`)) same++;
    // G2
    const files = tracked.filter(f => f.startsWith(app + '/')), mine = ownVersion(app, readDisk, files, src);
    const pre0 = JSON.parse(fs.readFileSync(path.join(ROOT, MS.sourceFile(app)), 'utf8')).precacheOrder.map(e => P.normalize(P.join(app, e.split('?')[0]))).find(f => trackedSet.has(f) && f.startsWith(app + '/'));
    const tst = files.find(f => /(^|\/)tests?\/.*\.js$/.test(f)), far = tracked.find(f => f.startsWith('prompts/') || f === 'README.md');
    const ioWith = (f, extra) => { const io = MS.fsIo(ROOT); return { list: io.list, read: x => { const b = io.read(x); return x === f && b ? Buffer.concat([b, Buffer.from(extra)]) : b; } }; };
    const vPre = pre0 ? MS.swGenerate(ROOT, app, ioWith(pre0, '\n// changed\n')).version : null, vTst = tst ? MS.swGenerate(ROOT, app, ioWith(tst, '\n// changed\n')).version : null, vFar = far ? MS.swGenerate(ROOT, app, ioWith(far, '\n// changed\n')).version : null;
    if (!pre0 || !tst || !far) inconclusive.push(`G2 ${app}: no precache file / tests file / outside file to change (${pre0 || '-'} ${tst || '-'} ${far || '-'})`);
    const g2ok = g1.text === g2.text && g1.version === g2.version && /^v[0-9a-f]{8}$/.test(g1.version) && mine === g1.version && vPre && vPre !== g1.version && vTst === g1.version && vFar === g1.version;
    if (claim('G2', g2ok, `app=${app} version=${g1.version} two_runs_same=${g1.text === g2.text ? 'Y' : 'N'} recomputed_here=${mine} keys=${g1.keys.length} outside=${g1.outside.length} changed_precache(${pre0})->${vPre} changed_test(${tst})->${vTst} changed_outside_unnamed(${far})->${vFar}`)) derived++;
    // RED R1, R2, R3 (on the first app only: one of each is enough to show the judges can say WRONG)
    if (app === GEN[0]) {
      const lines = g1.text.split('\n'), at = lines.findIndex(l => /^\s*'[^']+',?\s*(\/\/.*)?$/.test(l) && runWorker(app, g1.text).P.includes(/'([^']+)'/.exec(l)[1]));
      const dropped = lines.filter((l, i) => i !== at).join('\n');
      redSay('R1', at >= 0 && !judgeText(app, src, dropped, g1.version).ok, `${app}: the generated text with its precache entry at line ${at + 1} dropped is judged WRONG`);
      const other = g1.version.slice(0, -1) + (g1.version.slice(-1) === '0' ? '1' : '0'), forged = g1.text.replace("'" + g1.version + "'", "'" + other + "'");
      redSay('R2', other !== g1.version && ownVersion(app, readDisk, files, src) !== other && !judgeText(app, src, forged, g1.version).ok, `${app}: a worker carrying ${other} instead of ${g1.version} is refused by the recomputed version and the text judge`);
      // G2's "a changed precache file moves the version", as a judge of ANY generator: the real one passes it, one that ignores the bytes (always the same version) fails it
      const moves = gen => !!pre0 && gen(ioWith(pre0, '\n// changed\n')) !== gen(MS.fsIo(ROOT)), real = io => MS.swGenerate(ROOT, app, io).version, lazy = () => g1.version;
      redSay('R3', moves(real) && !moves(lazy), `${app}: a generator that keeps ${g1.version} after ${pre0} changed fails "a changed precache file moves the version" (the real one moves it)`);
    }
  }
  // committed apps: tracked, served as they are
  for (const app of COMMITTED) {
    const t = trackedSet.has(app + '/sw.js'), ok = t && cp.spawnSync(process.execPath, ['--check', path.join(ROOT, app, 'sw.js')]).status === 0;
    if (claim('G1', ok, `app=${app} committed sw.js (no CACHE_VERSION to derive: ${app === 'oplogpic' ? 'written by its own editor/build_dist.js' : 'network-first, a fixed cache name'}) tracked=${t ? 'Y' : 'N'} parses=${ok ? 'Y' : 'N'}`)) same++;
  }

  // ---- G3: the tests that read a sw.js, each by its own verdict line
  const T = [
    ['tests/audit_sw_precache.js', [], /^§SW_AUDIT_SUMMARY \d+ found, 0 missing/m],
    ['tests/test_s283_pwa_install.js', [], /PASS 3\.1 [\s\S]*PASS 3\.2 [\s\S]*PASS 3\.3 [\s\S]*PASS 3\.4 /, 'section 3 (Service Worker) only: 4.1 5.36 11.2 fail on main already'],
    ['viewer/tests/witness_film_overlay_lifetime.js', [], /^§OVERLAY_LIFETIME PASS/m],
    ['viewer/tests/poc_offline_surface.js', [], /^§OFFLINE-SURFACE-RESULT PASS/m],
    ['scripts/tests/witness_bump.js', [], /^§BUMP_W_VERDICT PASS/m],
    ['devtools/vscode/code-facts/tests/witness_codefacts_ship.js', [], /^§SHIP_PANEL .* verdict=PASS/m],
    ['scripts/tests/witness_deps_candidates.js', [], /^§DEPS_W .*verdict=PASS/m],
  ].concat(QUICK ? [] : [
    ['tests/witness_bump_parity.js', [], /^§BUMP_PARITY_W_VERDICT PASS/m],
    ['scripts/tests/witness_manifest_roundtrip.js', ['--skip-c9'], /^§MANIFEST_ROUNDTRIP .*verdict=PASS/m, 'C9 left out: it fails on main already, the switch commits do not hold files added since'],
  ]);
  let tp = 0;
  for (const [f, args, re, note] of T) {
    const t0 = Date.now(), r = cp.spawnSync(process.execPath, [path.join(ROOT, f), ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 600000, stdio: ['ignore', 'pipe', 'pipe'] });
    const out = (r.stdout || '') + (r.stderr || ''), ok = re.test(out); if (ok) tp++;
    const last = (out.match(/^§[A-Z_-]+(?:_VERDICT|_RESULT|_SUMMARY|_PANEL|_W|_LIFETIME|ROUNDTRIP)\b.*$/mg) || ['(no verdict line)']).pop();
    say(`  §SW_GEN_TEST file=${f} exit=${r.status} secs=${Math.round((Date.now() - t0) / 1000)} ok=${ok ? 'Y' : 'N'}${note ? ' (' + note + ')' : ''} :: ${last.slice(0, 180)}`);
  }
  claim('G3', tp === T.length, `tests_reading=${tp}/${T.length}${QUICK ? ' (--quick: roundtrip and bump parity left out)' : ''}`);
  say('  §SW_GEN_NOT_RUN tests/specs/38-offline-pwa.spec.js (VIEWER_URL /dev/index.html: a path this tree no longer has) · erp/tests/witness_door_offline.js, erp/tests/witness_film_offline.js, pdf/tests/witness_pdf_offline.js (headless browser: run one at a time by hand) · fail on main already: viewer/tests/poc_precache_trim.js (A), erp/tests/witness_core_untouched.js (CU4)');

  // ---- G4: the steps, read as plain text
  const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), dep = rd('.github/workflows/deploy-pages.yml'), ci = rd('.github/workflows/ci.yml'), gi = rd('.gitignore').split('\n');
  const at = (t, s) => t.indexOf(s), GENL = 'node scripts/gen_manifest.js --sw';
  const dOk = at(dep, GENL) > 0 && at(dep, GENL) < at(dep, 'node erp/tools/build_agent_zips.js') && at(dep, GENL) < at(dep, `grep -oE "CACHE_VERSION = '[^']+'" erp/sw.js`) && at(dep, GENL) < at(dep, 'node scripts/minify_pages.js');
  const fast = ci.slice(0, at(ci, '  live-json-editor:')), e2e = ci.slice(at(ci, '  e2e-tests:'));
  const cOk = at(fast, GENL) > 0 && at(fast, GENL) < at(fast, 'node tests/audit_sw_precache.js') && at(e2e, GENL) > 0 && at(e2e, GENL) < at(e2e, 'npx playwright test');
  const devOk = /'gen_manifest\.js'\), '--sw'\]/.test(rd('scripts/dev.js')), giOk = GEN.every(a => gi.includes(a + '/sw.js'));
  claim('G4', dOk && cOk && devOk && giOk, `deploy_writes_before_zips_stamp_and_minify=${dOk ? 'Y' : 'N'} ci_fast_before_first_reader=${at(fast, GENL) > 0 && at(fast, GENL) < at(fast, 'node tests/audit_sw_precache.js') ? 'Y' : 'N'} ci_e2e_before_playwright=${at(e2e, GENL) > 0 && at(e2e, GENL) < at(e2e, 'npx playwright test') ? 'Y' : 'N'} dev_js=${devOk ? 'Y' : 'N'} gitignore=${giOk ? 'Y' : 'N'}`);

  // ---- G5: the live site (after a merge)
  let live = 'NOT-RUN';
  if (LIVE) {
    const get = u => new Promise(res => { https.get(u, { headers: { 'User-Agent': 'bim-ootb-witness', 'Cache-Control': 'no-cache' }, timeout: 30000 }, r => { const b = []; r.on('data', d => b.push(d)); r.on('end', () => res({ status: r.statusCode, text: Buffer.concat(b).toString('utf8') })); }).on('error', () => res({ status: 0, text: '' })); });
    let esb = null; try { esb = require(process.env.SW_GEN_ESBUILD ? path.join(process.env.SW_GEN_ESBUILD, 'node_modules', 'esbuild') : 'esbuild'); } catch (e) { esb = null; }
    const io = MS.gitIo(ROOT, REF), minify = async t => { const r = await esb.transform(t, { loader: 'js', minifyWhitespace: true, minifySyntax: true, minifyIdentifiers: false, legalComments: 'none', target: t.includes('import.meta') ? 'es2020' : 'es2018' }); return Buffer.byteLength(r.code) < Buffer.byteLength(t) ? r.code : t; };
    let okN = 0;
    for (const app of GEN.concat(COMMITTED)) {
      const r = await get(SITE + '/' + app + '/sw.js?w=' + Date.now());
      if (r.status !== 200) { say(`  §SW_GEN_LIVE app=${app} http=${r.status} ok=N (a 404 here is a P0: the offline app is broken)`); continue; }
      if (GEN.includes(app)) {
        const g = MS.swGenerate(ROOT, app, io); if (g.fails.length) { say(`  §SW_GEN_LIVE app=${app} generator_at_ref_failed=${g.fails[0]}`); continue; }
        let a, b; try { a = runWorker(app, r.text); b = runWorker(app, g.text); } catch (e) { say(`  §SW_GEN_LIVE app=${app} vm_failed=${e.message}`); continue; }
        const vmSame = a.V === b.V && JSON.stringify(a.P) === JSON.stringify(b.P) && JSON.stringify(a.L) === JSON.stringify(b.L);
        const minified = app !== 'modeller';   // scripts/minify_pages.js INCLUDE_DIRS = erp, viewer, common
        const bytes = esb ? (minified ? await minify(g.text) : g.text) === r.text : null;
        const ok = vmSame && bytes !== false; if (ok) okN++;
        say(`  §SW_GEN_LIVE app=${app} http=200 live_version=${a.V} generated_at_ref=${b.V} vm_same=${vmSame ? 'Y' : 'N'} bytes_same=${bytes == null ? 'NOT-JUDGED (no esbuild 0.23.0: set SW_GEN_ESBUILD)' : bytes ? 'Y' : 'N'}${minified ? ' (minified as deploy-pages.yml does)' : ''} ok=${ok ? 'Y' : 'N'}`);
        if (app === GEN[0]) { const L = r.text.replace("'" + a.P[0] + "',", '').replace('"' + a.P[0] + '",', ''), c = runWorker(app, L); redSay('R4', JSON.stringify(c.P) !== JSON.stringify(b.P), `${app}: a live text with its first entry (${a.P[0]}) dropped is judged different`); }
      } else {
        const want = io.read(app + '/sw.js'), ok = !!want && want.toString('utf8') === r.text; if (ok) okN++;
        say(`  §SW_GEN_LIVE app=${app} http=200 committed_at_ref_bytes_same=${ok ? 'Y' : 'N'} ok=${ok ? 'Y' : 'N'}`);
      }
    }
    live = okN + '/' + (GEN.length + COMMITTED.length); if (okN !== GEN.length + COMMITTED.length) fails++;
  }

  const verdict = fails ? 'FAIL' : inconclusive.length ? 'INCONCLUSIVE' : 'PASS';
  inconclusive.forEach(x => say('  §SW_GEN_INCONCLUSIVE ' + x));
  say(`§SW_GEN_W apps=${GEN.length + COMMITTED.length} same_as_committed=${same}/${GEN.length + COMMITTED.length} derived_version=${derived}/${GEN.length} tests_reading=${tp}/${T.length} deploy_step=${dOk && cOk && devOk && giOk ? 'Y' : 'N'} live_fetch=${live} red=${red.caught}/${red.judged} verdict=${verdict}`);
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { say('§SW_GEN_W crashed=' + JSON.stringify(String(e && e.stack || e).slice(0, 300)) + ' verdict=FAIL'); process.exit(1); });
