#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC (W-APP-SURFACE)
// SCOPE: prove scripts/gen_app_surface.js obeys R1-R6, and that the index it wrote is
//        current. ISSUE PROVED: "the god object has three spellings, so grep lies."
//        If R5/R6 regress the index silently under-reports and navigation breaks again.
// Run: node tests/witness_app_surface.js   — exit 0 = pass. Read the §-log either way.
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const IDX = path.join(ROOT, 'internal/APP_SURFACE.md');

let fail = 0;
const ok = (id, cond, msg) => {
  console.log(`§APP_SURFACE_W ${cond ? 'PASS' : 'FAIL'} ${id} — ${msg}`);
  if (!cond) fail++;
};

const gen = () => execFileSync('node', [path.join(ROOT, 'scripts/gen_app_surface.js')], { encoding: 'utf8' });
const out = gen();
const idx = fs.readFileSync(IDX, 'utf8');
gen();
const idx2 = fs.readFileSync(IDX, 'utf8');

// R4 — the index is a pure function of the tree: two runs are byte-identical, so a
//      diff in git review means the CODE changed, never that the generator drifted.
ok('R4', idx === idx2, 'two consecutive runs produce an identical index (deterministic)');

// R1 — a field written somewhere is listed with a real file:line, not left blank.
ok('R1', /\| `APP\.camera` \| `[\w./-]+:\d+`/.test(idx), 'APP.camera resolves to a write site');

// R7 — that write site is production code, not whichever test the walk happened to hit first.
ok('R7', /\| `APP\.camera` \| `viewer\//.test(idx), 'APP.camera shows its viewer/ definition, not a test');

// R5 — the `A.` spelling is found. APP.camera is written as `A.camera` in scene.js.
ok('R5', /`APP\.camera`.*\*\(as `A\.`\)\*/.test(idx), 'A. alias resolved (camera written as A.camera)');

// R6 — the lowercase `app.` spelling is found. time_machine.js writes app._tmOn.
ok('R6', /`APP\._tmOn`.*\*\(as `app\.`\)\*/.test(idx), 'app. alias resolved (_tmOn written as app._tmOn)');

// R2 — a name with no writer anywhere is reported as phantom, not silently dropped.
//      APP._walkMode is read once (viewer/panels.js) and written nowhere in the tree.
ok('R2', /`APP\._walkMode`.*— \*phantom\*/.test(idx), '_walkMode listed as phantom (dead guard)');

// R3 — vendored code is never scanned; web-ifc defines thousands of names we must not index.
ok('R3', !/web-ifc|\/lib\//.test(idx), 'no vendored path leaked into the index');

// R8 — the tool does not index itself off its own spec comments.
ok('R8', !/gen_app_surface\.js:|witness_app_surface\.js:/.test(idx), 'generator/witness excluded from their own index');

// R9 — prose is not code. viewer/effects.js:4567 says "Set A._emberEnabled = true to
//      re-arm for experiments" in a comment. That sentence must NOT become a definition.
ok('R9', !/`APP\._emberEnabled` \| `viewer\/effects\.js:4567`/.test(idx),
   'comment prose not indexed as a write site');

// R9b — a `/*` inside a `//` comment must not hide the code after it (NEURO contract §19.2).
//       Real case: viewer/tools.js:25 `// ...buildings/*.db...` blanked A.screenshot (tools.js:613).
//       Temp tree: a file that binds A, a `// a/*.db` line, then `A.x = 1` and a later `*/`.
const os = require('os');
const r9b = (extraEnv) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appsurf-'));
  fs.mkdirSync(path.join(dir, 'viewer'));
  fs.writeFileSync(path.join(dir, 'viewer/t.js'),
    'function setupT(A) {\n// a/*.db\nA.x = 1;\n/* real block */\nA.y = 2;\n}\n');
  execFileSync('node', [path.join(ROOT, 'scripts/gen_app_surface.js')],
    { encoding: 'utf8', env: { ...process.env, APPSURF_ROOT: dir, APPSURF_OUT: dir, ...extraEnv } });
  const t = fs.readFileSync(path.join(dir, 'APP_SURFACE.md'), 'utf8');
  fs.rmSync(dir, { recursive: true, force: true });
  return t;
};
const good = r9b({});
ok('R9b', /`APP\.x` \| `viewer\/t\.js:3`/.test(good) && !/`APP\.x`.*phantom/.test(good) && /`APP\.y` \| `viewer\/t\.js:5`/.test(good),
   'A.x after a `// a/*.db` line is written (t.js:3), not phantom; A.y after a real block comment kept (t.js:5)');
const red = r9b({ APPSURF_OLD_STRIP: '1' });
ok('R9b-RED', /`APP\.x`.*phantom|!`APP\.x`/.test(red) || !/`APP\.x` \| `viewer\/t\.js:3`/.test(red),
   'falsifier APPSURF_OLD_STRIP=1: old strip order loses A.x (R9b would FAIL) -> caught');
ok('R9c', /`APP\.screenshot` \| `viewer\/tools\.js:\d+`/.test(idx), 'APP.screenshot (real tree) resolves to its tools.js write site');

// R5 negative — the gate holds: a bare local `A` in a file that never binds A to APP
//               must not pollute. THREE.js math helpers use `A.x`/`A.y` heavily.
ok('R5n', !/`APP\.(elements|isVector3)`/.test(idx), 'unbound local `A` did not pollute the index');

// R5b — ISSUE (#2961): "a field written in a file that says `var A = APP;` shows as PHANTOM".
//       Real case: viewer/grid_overlay.js `function setupGridOverlay(APP) { var A = APP; … A.toggleGridOverlay = …`.
//       Temp tree: one file binds by declaration (its write must be indexed), one declares an unrelated local A
//       (its write must NOT be indexed: the red control for the widened gate).
const r5b = (() => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appsurf-'));
  fs.mkdirSync(path.join(dir, 'viewer'));
  fs.writeFileSync(path.join(dir, 'viewer/bound.js'), 'function setupB(APP) {\n  var A = APP;\n  A.aliasField = 1;\n}\nvar z = APP.aliasField;\n');
  fs.writeFileSync(path.join(dir, 'viewer/local.js'), 'function f() {\n  var A = {};\n  A.localOnly = 1;\n}\n');
  execFileSync('node', [path.join(ROOT, 'scripts/gen_app_surface.js')],
    { encoding: 'utf8', env: { ...process.env, APPSURF_ROOT: dir, APPSURF_OUT: dir } });
  const t = fs.readFileSync(path.join(dir, 'APP_SURFACE.md'), 'utf8');
  fs.rmSync(dir, { recursive: true, force: true });
  return t;
})();
ok('R5b', /`APP\.aliasField` \| `viewer\/bound\.js:3`/.test(r5b) && !/`APP\.aliasField`.*phantom/.test(r5b),
   'a write in a `var A = APP;` file is indexed (bound.js:3), not phantom');
ok('R5b-RED', !/localOnly/.test(r5b), 'an unrelated local `var A = {}` still adds nothing to the index');
ok('R5b-real', /`APP\.toggleGridOverlay` \| `viewer\/grid_overlay\.js:\d+`/.test(idx) && !/`APP\.toggleGridOverlay` \| — \*phantom\*/.test(idx),
   'APP.toggleGridOverlay (real tree) resolves to its grid_overlay.js write site');

// R5c + R11 — ISSUE (#2974): "a field written in a split-file part shows as PHANTOM; and when the gate misses a form the
//       index calls a live field dead". Temp tree: a split part and an init() module (writes must be indexed), a file
//       that binds through a name the gate cannot tie (its write must be listed as UNTIED, with the site), and a true
//       phantom (read only: the red control, it must NOT be listed as untied).
const r11 = (() => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appsurf-'));
  fs.mkdirSync(path.join(dir, 'viewer'));
  fs.writeFileSync(path.join(dir, 'viewer/part.js'), 'window.__parts.x = function* __split_big_x(NF, A, nav) {\n  A.fromSplit = 1;\n};\n');
  fs.writeFileSync(path.join(dir, 'viewer/nav.js'), 'function init(A, nav) {\n  A.fromInit = 1;\n}\n');
  fs.writeFileSync(path.join(dir, 'viewer/odd.js'), 'var ref = null;\nfunction go() {\n  var A = ref;\n  A.untiedOne = 1;\n}\n');
  fs.writeFileSync(path.join(dir, 'viewer/reader.js'), 'var z = [APP.fromSplit, APP.fromInit, APP.untiedOne, APP.trulyDead];\n');
  const line = execFileSync('node', [path.join(ROOT, 'scripts/gen_app_surface.js')],
    { encoding: 'utf8', env: { ...process.env, APPSURF_ROOT: dir, APPSURF_OUT: dir } });
  const t = fs.readFileSync(path.join(dir, 'APP_SURFACE.md'), 'utf8');
  fs.rmSync(dir, { recursive: true, force: true });
  return { t, line };
})();
ok('R5c', /`APP\.fromSplit` \| `viewer\/part\.js:2`/.test(r11.t) && /`APP\.fromInit` \| `viewer\/nav\.js:2`/.test(r11.t),
   'writes in a `function* __split_x(NF, A, …)` part and in `function init(A, nav)` are indexed');
ok('R11', /`APP\.untiedOne` \| `viewer\/odd\.js:4` \*\(as `A\.`\)\*/.test(r11.t) && /`APP\.untiedOne` \| — \*phantom\*/.test(r11.t) && /untied=1\b/.test(r11.line),
   'a phantom with a same-named write the gate cannot tie is listed as UNTIED with its site (odd.js:4), and counted (' + r11.line.trim() + ')');
ok('R11-RED', /`APP\.trulyDead` \| `viewer\/reader\.js:1`/.test(r11.t) && !/`APP\.trulyDead` \| `[^`]+` \*\(as/.test(r11.t),
   'a phantom with no write anywhere is in the phantom table and NOT in the untied table');
ok('R5c-real', /`APP\.focusElement` \| `viewer\/nf_panel_search\.js:\d+`/.test(idx),
   'APP.focusElement (real tree) resolves to its nf_panel_search.js write site');

// R5d — ISSUE (#4179): "a file that binds the shared object LATE (`var A = null;` … `A = APP;` inside init) is in no index".
//       Real case: viewer/grid_drag.js (`var A = null; … function init(APP, state) { A = APP;`), whose `A.db` reads gave no site.
//       Temp tree: a late binder (its write must be indexed) and a file whose `A` is assigned something that is NOT the
//       shared object (`A = other;`: its write must NOT be indexed: the red control for the widened gate).
const r5d = (() => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appsurf-'));
  fs.mkdirSync(path.join(dir, 'viewer'));
  fs.writeFileSync(path.join(dir, 'viewer/late.js'), 'var A = null;\nfunction init(APP, state) {\n  A = APP;\n}\nfunction go() {\n  A.lateField = 1;\n}\n');
  fs.writeFileSync(path.join(dir, 'viewer/other.js'), 'var A = null;\nfunction init(other) {\n  A = other;\n}\nfunction go() {\n  A.notShared = 1;\n}\n');
  execFileSync('node', [path.join(ROOT, 'scripts/gen_app_surface.js')],
    { encoding: 'utf8', env: { ...process.env, APPSURF_ROOT: dir, APPSURF_OUT: dir } });
  const t = fs.readFileSync(path.join(dir, 'APP_SURFACE.md'), 'utf8');
  fs.rmSync(dir, { recursive: true, force: true });
  return t;
})();
ok('R5d', /`APP\.lateField` \| `viewer\/late\.js:6`/.test(r5d), 'a write in a file that binds late (`var A = null;` … `A = APP;`) is indexed (late.js:6)');
ok('R5d-RED', !/notShared/.test(r5d), 'a late `A = other;` (not the shared object) still adds nothing to the index');
ok('R5d-real', /`APP\.onSectionOff` \| `viewer\/grid_scissors\.js:\d+`/.test(idx), 'APP.onSectionOff (real tree) resolves to its grid_scissors.js write site');

// ── G13 (R13): the binding is judged per DECLARATION by the parse, not per file ─────────────────────────────────────────
// ISSUE: "the per-file text gate misses a file that binds inside each function, and indexes an unrelated local `A` in a
//        file that also binds the object". Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G "G13 BUILD SPEC".
const sitesRun = (root, extraEnv) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appsurf-'));
  const line = execFileSync('node', [path.join(ROOT, 'scripts/gen_app_surface.js')],
    { encoding: 'utf8', env: { ...process.env, APPSURF_ROOT: root, APPSURF_OUT: dir, APPSURF_SITES: '1', ...extraEnv } }).trim();
  const data = JSON.parse(fs.readFileSync(path.join(dir, 'APP_SITES.json'), 'utf8'));
  fs.rmSync(dir, { recursive: true, force: true });
  const set = new Map();
  for (const f of Object.keys(data.fields)) {
    for (const x of data.fields[f].w) set.set(x[0] + ':' + x[1] + ':' + f + ':W', x[3]);
    for (const x of data.fields[f].r) set.set(x[0] + ':' + x[1] + ':' + f + ':R', x[2]);
  }
  const num = k => { const m = new RegExp('\\b' + k + '=(\\d+)').exec(line); return m ? Number(m[1]) : NaN; };
  return { line, data, set, num };
};
const oldRun = sitesRun(ROOT, { APPSURF_TEXT_GATE: '1' }), newRun = sitesRun(ROOT, {});
const parseOn = / binding=parse /.test(newRun.line + ' ');
if (!parseOn) {
  console.log('§APP_SURFACE_W INCONCLUSIVE B1-B5 — the parser was not found on this machine (' + newRun.line + '): nothing of G13 was judged');
  fail++;
} else {
  // B1 — nothing the text gate indexed is lost silently: it is still indexed, or it is listed with the line its name is declared on.
  const leftKeys = new Set(newRun.data.left.map(x => x[0] + ':' + x[1] + ':' + x[3]));
  const gone = [...oldRun.set.keys()].filter(k => !newRun.set.has(k));
  const unexplained = gone.filter(k => !leftKeys.has(k.replace(/:[WR]$/, '')));
  const noDecl = newRun.data.left.filter(x => !(x[4] > 0)).length;
  const reasons = {}; for (const x of newRun.data.left) reasons[x[5]] = (reasons[x[5]] || 0) + 1;
  unexplained.slice(0, 8).forEach(k => console.log('  left the index with no reason: ' + k));
  ok('B1', oldRun.set.size > 10000 && unexplained.length === 0 && noDecl === 0,
    `of ${oldRun.set.size} sites the text gate indexed, ${oldRun.set.size - gone.length} are still indexed and ${gone.length} left the index, each listed with its declaration line (unexplained ${unexplained.length}, no line ${noDecl}) · ${JSON.stringify(reasons)}`);

  // B2 — the files G11 left untied gain their sites (the parse's own numbers; the text gate gave none).
  const perFile = run => { const m = {}; for (const k of run.set.keys()) { if (!/:R$/.test(k)) continue; const f = k.split(':')[0]; m[f] = (m[f] || 0) + 1; } return m; };
  const oF = perFile(oldRun), nF = perFile(newRun);
  const SIX = ['viewer/universal_history.js', 'viewer/find_ask.js', 'viewer/find_talk.js', 'viewer/find_erp_push.js', 'modeller/dxf_import_ui.js', 'viewer/find_ask_grammar.js'];
  ok('B2', SIX.every(f => !(oF[f] > 0) && nF[f] > 0),
    'files with no site under the text gate now have theirs: ' + SIX.map(f => path.basename(f) + ' ' + (oF[f] || 0) + '→' + (nF[f] || 0)).join(' · '));

  // B3 / B4 — a planted tree, exact. One file holds every form; the text gate ties the whole file (it sees `= window.APP`).
  const plant = (extraEnv) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appsurf-'));
    fs.mkdirSync(path.join(dir, 'viewer'));
    fs.writeFileSync(path.join(dir, 'viewer/mixed.js'), [
      'function one() { var A = window.A; A.pExact = 1; }',                          // 1 EXACT (the spec's form)
      'function oneB() { var A = window.APP; A.pExactB = 1; }',                      // 2 EXACT
      'function two() { var A = {}; A.pLocal = 1; }',                                // 3 not the object
      'function three(A, n) { A.pShared = 2; A.pParam = 1; }',                       // 4 PROBABLE (a parameter, by name; pShared is known)
      'function four(A, B) { A.pMathX = B.pMathX; A.pMathY = 1; }',                  // 5 by name only, no known field: not indexed
      'function _get() { return window.A || window.APP; }',                          // 6
      'function five() { var A = _get(); A.pViaCall = 1; }',                         // 7 EXACT (every return is the object)
      'function six(other) { var A = null; A = APP; A = other; A.pBoth = 1; }',      // 8 given both: not tied
      'var H = {}; function setupH(app) { H = app; } function seven() { H.x = 1; }', // 9 (not named A: never a site)
      'function eight(app) { var A = {}; A = app; A.pHolder = 1; }',                 // 10 EXACT (a holder, then the object)
      'function nine() { var A = D.A; A.pShared = 3; }',                             // 11 PROBABLE (a member named A)
      'function ten() { var A = TMS.A(); A.pShared = 4; }',                          // 12 PROBABLE (an accessor named A)
      'var z = APP.pShared;',                                                        // 13
    ].join('\n') + '\n');
    const r = sitesRun(dir, extraEnv);
    fs.rmSync(dir, { recursive: true, force: true });
    return r;
  };
  const pl = plant({}), plText = plant({ APPSURF_TEXT_GATE: '1' });
  const c = (r, line, field) => r.set.get('viewer/mixed.js:' + line + ':' + field + ':W');
  const b3 = c(pl, 1, 'pExact') === 'EXACT' && c(pl, 2, 'pExactB') === 'EXACT' && c(pl, 3, 'pLocal') === undefined && c(pl, 4, 'pParam') === 'PROBABLE'
    && c(pl, 5, 'pMathX') === undefined && c(pl, 5, 'pMathY') === undefined && c(pl, 7, 'pViaCall') === 'EXACT' && c(pl, 10, 'pHolder') === 'EXACT'
    && c(pl, 11, 'pShared') === 'PROBABLE' && c(pl, 12, 'pShared') === 'PROBABLE';
  ok('B3', b3, 'planted: `var A = window.A` EXACT · `var A = {}` not indexed · a parameter `A` PROBABLE · a parameter `A` whose fields are not the object\'s not indexed · `var A = _get()` EXACT · a holder then the object EXACT · `D.A` and `TMS.A()` PROBABLE (' + pl.line + ')');
  ok('B3-RED', c(plText, 3, 'pLocal') !== undefined && c(plText, 5, 'pMathY') !== undefined,
    'falsifier APPSURF_TEXT_GATE=1: the per-file gate DOES index the unrelated `var A = {}` and the math parameter (the defect this closes) -> caught');
  ok('B4', c(pl, 8, 'pBoth') === undefined && pl.data.left.some(x => x[1] === 8 && x[3] === 'pBoth' && x[4] === 8),
    'a name given both the object and something else is not tied, and is listed as left with its declaration line');
  ok('B3-left', pl.data.left.some(x => x[1] === 3 && x[3] === 'pLocal') && pl.data.left.some(x => x[1] === 5 && /by name only/.test(x[5])),
    'the planted sites the text gate indexed and the parse does not are in the left list, each with its reason');

  // B5 — on the real tree the untied count goes down and the phantom count does not go up.
  ok('B5', newRun.num('untied') < oldRun.num('untied') && newRun.num('phantom') <= oldRun.num('phantom'),
    `real tree: untied ${oldRun.num('untied')}→${newRun.num('untied')} · phantom ${oldRun.num('phantom')}→${newRun.num('phantom')} · fields ${oldRun.num('fields')}→${newRun.num('fields')} · sites ${oldRun.set.size}→${newRun.set.size} (exact=${newRun.num('exact')} probable=${newRun.num('probable')} text=${newRun.num('text')})`);
  // B6 — the committed index is the parse's (a tree whose index was written by the text gate would be stale).
  ok('B6', / binding=parse /.test(out + ' ') && newRun.num('fields') === Number((/distinct fields \| (\d+)/.exec(idx) || [])[1]),
    'internal/APP_SURFACE.md was written by the parse and holds the same field count as the sites run');

  // ── O7 (R14): the object under ANOTHER local name is a site too ─────────────────────────────────────────────────────────
  // ISSUE: "a read written `a.x` after `var a = window.APP`, or `A().x`, is in no index: the comb calls a field the films read dead, and
  //        `code-facts broken` does not list that reader when the writer goes". Spec: bim-compiler prompts/JASAD_ROADMAP.md letter O, "O7"; bim-ootb #4294.
  const plantC = (extraEnv) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appsurf-'));
    fs.mkdirSync(path.join(dir, 'viewer'));
    fs.writeFileSync(path.join(dir, 'viewer/alias.js'), [
      'function one() { var a = window.APP; a.cWrite = 1; return a.cRead; }',                 // 1 EXACT, a write and a read
      'function G() { return window.APP || window.A; }',                                      // 2
      'function two() { return G().cCall; }',                                                 // 3 EXACT (every return of G is the object)
      'var H = {}; function setupH(app) { H = app; } function three() { H.cHolder = 1; }',    // 4 EXACT (a holder, then the object)
      'function four(first) { var p = first.A; return p.cPoint; }',                           // 5 by name only, under another name: NOT a site
      'function five(o) { var b = window.APP; b = o; return b.cBoth; }',                      // 6 given the object and something else: NOT a site
      'function six() { var c = window.APP; /* c.cComment */ return c; }',                    // 7 named in a comment only: NOT a site
      'function seven(q) { return q.cParam; } seven(window.APP);',                            // 8 a parameter: not followed
      'var z = APP.cRead;',                                                                   // 9
    ].join('\n') + '\n');
    const r = sitesRun(dir, extraEnv);
    fs.rmSync(dir, { recursive: true, force: true });
    return r;
  };
  const pc = plantC({}), pcOff = plantC({ APPSURF_NO_ALIAS: '1' }), k = (r, line, field, m) => r.set.get('viewer/alias.js:' + line + ':' + field + ':' + m), asOf = (r, field) => ((r.data.fields[field] || { w: [] }).w[0] || [])[2];
  const c1 = k(pc, 1, 'cWrite', 'W') === 'EXACT' && k(pc, 1, 'cRead', 'R') === 'EXACT' && k(pc, 3, 'cCall', 'R') === 'EXACT' && k(pc, 4, 'cHolder', 'W') === 'EXACT' && asOf(pc, 'cWrite') === 'a' && asOf(pc, 'cHolder') === 'H'
    && !pc.data.fields.cPoint && !pc.data.fields.cBoth && !pc.data.fields.cComment && !pc.data.fields.cParam && pc.num('alias') === 4;
  ok('C1', c1, 'planted: `var a = window.APP` a write and a read EXACT · `G().f` EXACT · a holder then the object EXACT · `p = first.A`, a name given two things, a comment and a parameter are NOT sites (' + pc.line + ')');
  ok('C1-RED', k(pcOff, 1, 'cWrite', 'W') === undefined && k(pcOff, 3, 'cCall', 'R') === undefined && k(pcOff, 4, 'cHolder', 'W') === undefined && pcOff.num('alias') === 0 && k(pcOff, 9, 'cRead', 'R') === 'EXACT',
    'falsifier APPSURF_NO_ALIAS=1: none of the planted sites is indexed (the defect this closes); the plain `APP.cRead` still is -> caught');
  // C2 / C3 — the real tree: nothing the index held is lost, and the film files gain their readers.
  const offRun = sitesRun(ROOT, { APPSURF_NO_ALIAS: '1' }), lostC = [...offRun.set.keys()].filter(key => !newRun.set.has(key));
  ok('C2', offRun.set.size > 10000 && lostC.length === 0 && newRun.num('alias') > 0 && offRun.num('alias') === 0,
    `real tree: every one of the ${offRun.set.size} sites of the index without the rule is in the index with it (lost ${lostC.length}); sites ${offRun.set.size}→${newRun.set.size} · alias=${newRun.num('alias')} · fields ${offRun.num('fields')}→${newRun.num('fields')} · phantom ${offRun.num('phantom')}→${newRun.num('phantom')}`);
  const readsIn = (r, file) => [...r.set.keys()].filter(key => /:R$/.test(key) && key.startsWith(file + ':')).length, FILM = 'viewer/cinema_path_editor.js';
  const readOnlyNow = Object.keys(newRun.data.fields).filter(n => offRun.data.fields[n] && offRun.data.fields[n].w.length && newRun.data.fields[n].r.length > offRun.data.fields[n].r.length && offRun.data.fields[n].r.every(x => offRun.data.fields[n].w.some(w => w[0] === x[0] && w[4] === x[3])));
  ok('C3', readsIn(newRun, FILM) > readsIn(offRun, FILM) && readOnlyNow.length > 0,
    `real tree: ${FILM} read sites ${readsIn(offRun, FILM)}→${readsIn(newRun, FILM)}; ${readOnlyNow.length} field(s) whose only "reads" were their own writes have a reader now (${readOnlyNow.slice(0, 4).join(', ')}…)`);
  ok('C4', /\*\(as `(?!A\.|app\.|APP\.)[\w$]+(?:\(\))?\.`\)\*/.test(idx) && new RegExp(' alias=' + newRun.num('alias') + ' ').test(out + ' '),
    'internal/APP_SURFACE.md was written with the rule: it shows a field written through another local name, and the run that wrote it counted the same alias sites');
}

console.log(`§APP_SURFACE_W ${out.trim()}`);
console.log(`§APP_SURFACE_W ${fail ? 'FAILED ' + fail : 'ALL PASS'}`);
process.exit(fail ? 1 : 0);
