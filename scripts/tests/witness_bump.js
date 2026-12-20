#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-BUMP (bim-compiler prompts/EDITOR_MAINTAINABILITY_STUDY.md §8 S5)
// ISSUE IT PROVES OR DISPROVES: "scripts/bump.js makes exactly the edits that stop a by-hand change being served stale
// (page ?v= = the file's content code, that page's sw CACHE_VERSION +1) and nothing else; a dry run and a bad target write nothing."
// Runs on a TEMP COPY of viewer/viewer.html, viewer/sw.js, erp/idempiere.html, erp/sw.js + one real target file.
// C5 (§14 N2): a LAZY module (viewer/main.js modules[], not precached on purpose) stays lazy: its loader list and the
// loader's own ?v= go up, PRECACHE_ASSETS is untouched, and the not-precached line is a NOTE, never a WARN.
// C7 (B1): an inline page literal goes up with its module in a modules.json app (red on the old bump.js: BUMP_W_BUMP=<old bump.js>).
// B3-OUT (#3379): bump.js's regex path is deleted, so C1, C2, C5 and C6 (which ran on a copy of the viewer pages WITHOUT viewer/modules.json, i.e. on the regex path) now run on
//   the manifest path: the temp copy also holds viewer/modules.json and every file its `order` names (the manifest writes them all). Same targets, same assertions, none deleted.
// B4-HASH (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md Part B, "B4-HASH BUILD SPEC"; bim-ootb #3397): a `?v=` is the first 8 hex of the SHA-256 of the file it names, not a number the press raises.
//   MOVED, none deleted: C2 (page line: `?v=N` -> `?v=N+1` became `?v=<old code>` -> `?v=<sha256(file)[0..8]>`, computed here with node crypto), C5 (the lazy list line and the loader's page tag
//   carry the codes), C6 (a loader and its lazy module in one press), C7 (the inline literal carries the code; modules.json holds no `v`). The temp copy's target files are CHANGED
//   first (a comment line appended): a press of an unchanged file correctly writes nothing, so "the press writes the exact edits" needs a changed file to judge.
// J6-L3 (bim-compiler prompts/JASAD_ROADMAP.md §J6-L3; bim-ootb #4243): the committed worker is <app>/sw.src.js and the press never touches it (its CACHE_VERSION is the slot 'v0'); the served
//   sw.js is generated with a version derived from the files. MOVED, none deleted: "CACHE_VERSION +1" in C2, C5, C7 became "the source's lines unchanged AND the derived version of the temp
//   tree moved" (dv = the generator run on the temp tree, before and after the press).
// Prints §BUMP_W <case> PASS|FAIL and §BUMP_W_VERDICT. A no-op bump.js fails C2 (that is the red control).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const BUMP = path.join(REPO, 'scripts', 'bump.js');
const COPY = ['viewer/viewer.html', 'viewer/sw.src.js', 'viewer/main.js', 'erp/idempiere.html', 'erp/sw.src.js'];
const MSX = require(path.join(REPO, 'scripts', 'lib', 'manifest_source.js')), dvOf = (t, app) => { const g = MSX.swGenerate(t, app, MSX.fsIo(t)); return g.fails.length ? 'FAIL:' + g.fails[0] : g.version; };   // J6-L3
const html = fs.readFileSync(path.join(REPO, 'viewer/viewer.html'), 'utf8');
const sha8 = buf => require('crypto').createHash('sha256').update(buf).digest('hex').slice(0, 8);
const m = [...html.matchAll(/src="([a-z0-9_]+\.js)\?v=([0-9a-f]+)"/g)].find(x => fs.existsSync(path.join(REPO, 'viewer', x[1])));
if (!m) { console.log('§BUMP_W_VERDICT INCONCLUSIVE no viewer.html script with ?v= found'); process.exit(1); }
const TARGET = 'viewer/' + m[1], V = m[2];
const n = html.split(m[0]).length - 1;   // how many times the page loads it (normally 1)
// C5 target: a LAZY module — in viewer/main.js modules[] ('nf_room.js?v=1'), loaded on first use, NOT precached on purpose.
const mainSrc = fs.readFileSync(path.join(REPO, 'viewer/main.js'), 'utf8');
const lz = [...mainSrc.matchAll(/'([a-z0-9_]+\.js)\?v=([0-9a-f]+)'/g)].find(x => fs.existsSync(path.join(REPO, 'viewer', x[1])) && !html.includes(x[1] + '?v='));
const LAZY = lz ? 'viewer/' + lz[1] : null;

const VMAN = JSON.parse(fs.readFileSync(path.join(REPO, 'viewer/modules.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'witness_bump_'));
for (const f of [...new Set([...COPY, 'viewer/modules.json', ...Object.keys(VMAN.order)]), TARGET, ...(LAZY ? [LAZY] : []), 'viewer/__unloaded_probe.js']) {
  fs.mkdirSync(path.join(tmp, path.dirname(f)), { recursive: true });
  if (f.endsWith('__unloaded_probe.js')) fs.writeFileSync(path.join(tmp, f), '// exists, but no page loads it\n');
  else fs.copyFileSync(path.join(REPO, f), path.join(tmp, f));
}
const touch = f => fs.appendFileSync(path.join(tmp, f), '\n// witness_bump touch\n');   // a changed file: the press has something to write
touch(TARGET);
const snap = () => Object.fromEntries([...COPY, TARGET].map(f => [f, fs.readFileSync(path.join(tmp, f), 'utf8')]));
const run = args => { try { return { code: 0, out: cp.execFileSync('node', [BUMP, ...args, '--root', tmp], { encoding: 'utf8' }) }; }
  catch (e) { return { code: e.status, out: String(e.stdout || '') }; } };
const changedLines = (a, b) => { const x = a.split('\n'), y = b.split('\n'); const d = []; for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) d.push([x[i], y[i]]); return d; };
let fails = 0;
const check = (c, ok, info) => { if (!ok) fails++; console.log(`§BUMP_W ${c} ${ok ? 'PASS' : 'FAIL'} ${info}`); };

try {
  const s0 = snap();
  const r1 = run([TARGET]);
  check('C1-dry-run-writes-nothing', r1.code === 0 && JSON.stringify(snap()) === JSON.stringify(s0) && /written=0/.test(r1.out), `target=${TARGET} exit=${r1.code}`);

  const oldV = dvOf(tmp, 'viewer'), r2 = run([TARGET, '--write']); const s2 = snap(), newV = dvOf(tmp, 'viewer');
  const dv = changedLines(s0['viewer/viewer.html'], s2['viewer/viewer.html']);
  const ds = changedLines(s0['viewer/sw.src.js'], s2['viewer/sw.src.js']);
  const code = sha8(fs.readFileSync(path.join(tmp, TARGET)));
  const pageOk = dv.length === n && dv.every(([a, b]) => a.replace(`${m[1]}?v=${V}"`, `${m[1]}?v=${code}"`) === b);
  const untouched = ['erp/idempiere.html', 'erp/sw.src.js', 'viewer/main.js', TARGET].every(f => s0[f] === s2[f]);   // (the target was changed BEFORE s0; the press does not edit it)
  check('C2-write-exact-edits', r2.code === 0 && pageOk && ds.length === 0 && /^v[0-9a-f]{8}$/.test(oldV) && /^v[0-9a-f]{8}$/.test(newV) && newV !== oldV && untouched,
    `page_lines=${dv.length} (want ${n}) v=${V}->${code} sw_source_lines=${ds.length} derived_version ${oldV}->${newV} others_untouched=${untouched}`);

  const s3 = snap(); const r3 = run(['viewer/__no_such_file.js', '--write']);
  check('C3-missing-file-exit2-no-write', r3.code === 2 && JSON.stringify(snap()) === JSON.stringify(s3), `exit=${r3.code}`);
  const r4 = run(['viewer/__unloaded_probe.js', '--write']);
  check('C4-unloaded-file-exit2-no-write', r4.code === 2 && JSON.stringify(snap()) === JSON.stringify(s3), `exit=${r4.code}`);
  // C5 — lazy loading is KEPT: bumping a lazy module edits its loader's list (+ the loader's own ?v= in the page, since the
  // loader is precached), bumps the sw once, says NOTE (never WARN) about precache, and never touches PRECACHE_ASSETS.
  if (!LAZY) { check('C5-lazy-module', false, 'INCONCLUSIVE no lazy module found in viewer/main.js'); }
  else {
    touch(LAZY);   // a changed lazy module (after C2, so C2 judges one target only)
    const t0 = snap(); const sw0 = fs.readFileSync(path.join(tmp, 'viewer/sw.src.js'), 'utf8'), d0 = dvOf(tmp, 'viewer');
    const r5 = run([LAZY, '--write']); const t5 = snap(); const sw5 = fs.readFileSync(path.join(tmp, 'viewer/sw.src.js'), 'utf8'), d5 = dvOf(tmp, 'viewer');
    const dm = changedLines(t0['viewer/main.js'], t5['viewer/main.js']);
    const dh = changedLines(t0['viewer/viewer.html'], t5['viewer/viewer.html']);
    const ds5 = changedLines(sw0, sw5);
    const pre = s => (/PRECACHE_ASSETS\s*=\s*\[([\s\S]*?)\n\];/.exec(s) || [, ''])[1];
    const ok = r5.code === 0 && dm.length === 1 && dm[0][1] === dm[0][0].replace(`${lz[1]}?v=${lz[2]}'`, `${lz[1]}?v=${sha8(fs.readFileSync(path.join(tmp, LAZY)))}'`) &&
      dh.length === 1 && /main\.js\?v=[0-9a-f]{8}/.test(dh[0][1]) && ds5.length === 0 && d5 !== d0 && pre(sw0) === pre(sw5) &&
      /§BUMP_NOTE not_precached/.test(r5.out) && !/§BUMP_WARN/.test(r5.out);
    check('C5-lazy-module-kept-lazy', ok, `lazy=${LAZY} exit=${r5.code} main_lines=${dm.length} page_lines=${dh.length} (main.js ?v=) sw_source_lines=${ds5.length} derived_version ${d0}->${d5} precache_unchanged=${pre(sw0) === pre(sw5)} note=${/§BUMP_NOTE not_precached/.test(r5.out)} warn=${/§BUMP_WARN/.test(r5.out)}`);
  }
  // C6 (bim-ootb #3201) — a loader AND a lazy module it lists are bumped together (what --changed does when a PR touches both):
  // the loader's list entry goes up and the page's reference to the loader goes up ONCE. The old code skipped the whole loader in
  // the round where it was itself a target and stopped with §BUMP_ERR not_loaded_by_any_page_or_loader (exit 2): that is the red run.
  if (!LAZY) { check('C6-loader-with-its-lazy-module', false, 'INCONCLUSIVE no lazy module found in viewer/main.js'); }
  else {
    touch(LAZY); touch('viewer/main.js');   // C5's press consumed the first change: change both again (the loader too, so it is itself a target)
    const r6 = run(['viewer/main.js', LAZY]);
    const listLine = (r6.out.match(new RegExp('^§BUMP loader=viewer/main\\.js ref=' + lz[1].replace('.', '\\.') + ' ', 'mg')) || []).length;
    const pageLine = (r6.out.match(/^§BUMP page=viewer\/viewer\.html ref=main\.js /mg) || []).length;
    check('C6-loader-with-its-lazy-module', r6.code === 0 && listLine === 1 && pageLine === 1 && !/§BUMP_ERR/.test(r6.out),
      `targets=viewer/main.js+${LAZY} exit=${r6.code} list_line=${listLine} page_line=${pageLine} err=${/§BUMP_ERR/.test(r6.out)}`);
  }
  // C7 (B1, owner B1-Q2; bim-compiler CODE_ARCHITECTURE_DESIGN.md "B1 BUILD SPEC" §4/§6): in an app whose lists are written from
  // <app>/modules.json, a module referenced ONLY by a literal inside an inline page script goes up with its module: the literal, the
  // module's one `v` in modules.json and the app's CACHE_VERSION, and the copy still passes the manifest check. The old bump.js cannot see
  // an inline literal (it prints §BUMP_ERR not_loaded_by_any_page_or_loader, exit 2): that is the red run.
  {
    const MS = require(path.join(REPO, 'scripts', 'lib', 'manifest_source.js'));
    const app = ['modeller', 'erp', 'viewer'].find(a => MS.hasSource(REPO, a));
    if (!app) check('C7-inline-literal-goes-up', false, 'INCONCLUSIVE no app has a modules.json');
    else {
      const m = JSON.parse(fs.readFileSync(path.join(REPO, MS.sourceFile(app)), 'utf8')), { b0 } = MS.expand(m);
      const t = b0.modules.find(x => x.sites.length && x.sites.every(z => z.kind === 'inline' && !m.order[z.in][z.at].pin) && fs.existsSync(path.join(REPO, x.file)));
      if (!t) check('C7-inline-literal-goes-up', false, 'INCONCLUSIVE no module is referenced by inline literals only');
      else {
        const t2 = fs.mkdtempSync(path.join(os.tmpdir(), 'witness_bump_b1_'));
        try {
          for (const f of [...Object.keys(m.order), m.sw, MS.sourceFile(app), t.file]) { fs.mkdirSync(path.join(t2, path.dirname(f)), { recursive: true }); fs.copyFileSync(path.join(REPO, f), path.join(t2, f)); }
          fs.appendFileSync(path.join(t2, t.file), '\n// witness_bump touch\n');   // a changed file
          const d0 = dvOf(t2, app), site = t.sites[0], pg0 = fs.readFileSync(path.join(t2, site.in), 'utf8'), sw0 = fs.readFileSync(path.join(t2, m.sw), 'utf8'), old = (new RegExp("['\"`]" + site.as.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\?v=([0-9a-f]+)')).exec(pg0)[1];
          let r7; try { r7 = { code: 0, out: cp.execFileSync('node', [process.env.BUMP_W_BUMP || BUMP, t.file, '--write', '--root', t2], { encoding: 'utf8' }) }; } catch (e) { r7 = { code: e.status, out: String(e.stdout || '') }; }
          const pg1 = fs.readFileSync(path.join(t2, site.in), 'utf8'), sw1 = fs.readFileSync(path.join(t2, m.sw), 'utf8'), m1 = JSON.parse(fs.readFileSync(path.join(t2, MS.sourceFile(app)), 'utf8')), code = sha8(fs.readFileSync(path.join(t2, t.file)));
          const lit = new RegExp("['\"`]" + site.as.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\?v=' + code + "['\"`]");
          const line = new RegExp('^§BUMP inline=' + site.in.replace(/[./]/g, '\\$&') + ' ref=' + site.as.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' v=' + old + '->' + code + ' ', 'm').test(r7.out);
          const cv0 = (/CACHE_VERSION\s*=\s*'([^']+)'/.exec(sw0) || [])[1], cv1 = (/CACHE_VERSION\s*=\s*'([^']+)'/.exec(sw1) || [])[1], d1 = dvOf(t2, app), inApp = site.in.startsWith(app + '/') || t.file.startsWith(app + '/');
          const onlyLit = changedLines(pg0, pg1).length === t.sites.filter(z => z.in === site.in).length;
          const c = MS.check(t2, app, { skipReview: true });
          check('C7-inline-literal-goes-up', r7.code === 0 && line && lit.test(pg1) && onlyLit && !('v' in m1.modules[t.file]) && cv0 === MSX.SW_SLOT && cv1 === MSX.SW_SLOT && m1.cacheVersion === MSX.SW_SLOT && (!inApp || d1 !== d0) && sw1 === sw0 && !c.fails.length,
            `module=${t.file} inline_sites=${t.sites.length} exit=${r7.code} bump_line=${line} literal_v=${old}->${code}:${lit.test(pg1)} page_lines_changed=${changedLines(pg0, pg1).length} manifest_has_v=${'v' in m1.modules[t.file]} sw_source_literal=${cv0}->${cv1} derived_version ${d0}->${d1} manifest_check_fails=${c.fails.length}${c.fails.length ? ' first=' + JSON.stringify(c.fails[0].slice(0, 120)) : ''}`);
        } finally { fs.rmSync(t2, { recursive: true, force: true }); }
      }
    }
  }
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
console.log(`§BUMP_W_VERDICT ${fails ? 'FAIL' : 'PASS'} judged=7 failed=${fails}`);
process.exit(fails ? 1 : 0);
