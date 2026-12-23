#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC (W-APP-SURFACE)
// SCOPE: one pure report — walk the tree and emit internal/APP_SURFACE.md, an index of
//        every field on the viewer's god object: where it is WRITTEN and where it is READ.
// WHY:   the object is written as `A.foo` (modules are `setupX(A)`, §12.3) and read as
//        `APP.foo`. Same object, two spellings. So `grep 'APP.camera ='` returns NOTHING
//        and a newcomer concludes the field is undefined. With no build and no types, grep
//        is the only navigation there is — and a one-character alias breaks it. This
//        script is the symbol table the architecture never got.
// RULES (each is a case in tests/witness_app_surface.js):
//   R1 a name written `A.x =` or `APP.x =`   → listed with every write site
//   R2 a name only ever read                 → listed under PHANTOM (no writer found)
//   R3 vendored/minified/archive paths       → never scanned (not our code)
//   R4 counts in the header                  → recomputed each run, never hand-edited
//   R5 bare `A.x` counts ONLY in a file that binds A to APP (setupX(A) / = window.APP)
//   R5b `var A = APP;` inside `function setupX(APP)` is a binding too (viewer/grid_overlay.js; #2961: its writes showed as PHANTOM)
//   R5d a file that binds LATE: `var A = null;` at the top and `A = APP;` (or `A = app;`) inside its init is bound too
//       (viewer/grid_drag.js, grid_scissors.js, wh_walk.js, cpe_freeze_perf.js: their sites were in no index).
//   R5c the parts of a split file bind it as a later parameter: `function* __split_x(NF, A, …)`, and navigate_*.js as
//       `function init(A, nav)`. Both are bindings (#2974: 138 of 281 "phantoms" had a writer in such a file).
//   R11 a phantom that DOES have a same-named write through a local `A.`/`app.` the gate could not tie to the object is
//       listed a second time, under "untied write", with that site. The gate is a text rule and will miss a form again;
//       R11 makes the miss visible instead of calling a live field dead.
//   R12 with APPSURF_SITES=1 and a private APPSURF_OUT, every write and read site is also written as APP_SITES.json (#2983)
//   R6 same gate for the third spelling, lowercase `app.x` (time_machine.js writes this one)
//   R7 the "written at" column shows a PRODUCTION write site when one exists, never a test's
//   R8 this script and its witness are excluded — they quote `APP.x` in prose and would self-index
//   R10 a sub-folder that is itself a git checkout → never scanned (a copy of this tree, not this tree)
//   R9 comments are stripped before matching. A regex cannot tell code from prose, and this
//      tree documents its own fields IN prose ("set A._bloomOff = false to try it again").
//      R9 uses the single-pass tokenizer scripts/lib/js_scan.js (a `/*` in a `//` line no longer hides code).
//      Without R9 those 30 sentences enter the index as definitions. R8 patched one instance
//      of this class (the tool indexing itself); R9 closes the class.
//   R13 (G13) bare `A.x` / `app.x` is judged per DECLARATION by the parse (scripts/lib/shared_object_binding.js), not per file:
//       EXACT / PROBABLE sites are indexed with that word; a site whose name is declared as something else leaves the index
//       and is counted (`left=`). Where no name of the code stands at the site (a string, a block that does not parse) the
//       file's text gate R5 / R6 still decides, as TEXT. APPSURF_TEXT_GATE=1 restores the per-file gate everywhere (falsifier).
//       A PROBABLE write counts as a writer: a live field must never be called dead (R11).
//   R14 (O7, bim-ootb #4294) the object under ANOTHER local name is a site too, when the parse is certain: `var a = window.APP; a.x`, `var A2 = A`,
//       `function A() { return window.APP } … A().x` (scripts/lib/shared_object_binding.js aliasSites(), EXACT only). Each is indexed with `as` = the
//       name as written. A by-name-only tie under another name is NOT added. APPSURF_NO_ALIAS=1 gives the index without this rule (falsifier).
//   R15 (R9a, bim-ootb #4313) in a git tree the files are git's: tracked, and new ones git does not ignore (scripts/lib/tracked_files.js workingFiles()). A Playwright
//       report in an ignored folder was read as code. A tree that is not git's (a ZIP, a planted copy) is walked as before. APPSURF_WALK=1 walks always (falsifier).
// NON-INVENT: every line number is a real match; nothing is inferred or carried over.
// Run: node scripts/gen_app_surface.js   (writes internal/APP_SURFACE.md, prints the counts)
'use strict';
const fs = require('fs'), path = require('path');
const { scan } = require('./lib/js_scan');
const binding = require('./lib/shared_object_binding');
const { workingFiles } = require('./lib/tracked_files');

// R8: the tool must not index itself — both files quote `APP.x` in their own spec text.
const SKIP = ['/lib/', '/node_modules/', '.min.', 'web-ifc', 'qrcode', '/archive/', '/.git',
  'scripts/gen_app_surface.js', 'tests/witness_app_surface.js'];
const ROOT = path.resolve(process.env.APPSURF_ROOT || path.join(__dirname, '..'));
const OUT_DIR = process.env.APPSURF_OUT || path.join(ROOT, 'internal');

const skipped = p => SKIP.some(s => p.includes(s)) ||
  (path.basename(p) === 'sw.js' && fs.existsSync(path.join(path.dirname(p), 'sw.src.js')));   // J6-L3 (#4243): a generated worker (gitignored) is its sw.src.js, which is read
const CODE = /\.(js|mjs|html)$/;
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (skipped(p)) continue;
    if (e.isDirectory()) {
      // R10: a sub-folder that is itself a git checkout (an agent worktree under .claude/worktrees/, a nested clone)
      // is a COPY of this tree, not this tree. Indexing it made 1,082 rows cite the copy as the write site (#2930).
      if (fs.existsSync(path.join(p, '.git'))) continue;
      walk(p, out);
    } else if (CODE.test(e.name)) out.push(p);
  }
  return out;
}

// `A` counts as the god object ONLY in a file that actually binds it to APP —
// a `setupX(A)`/`(A)` module entry, an explicit `= window.APP`, or a declared `var A = APP` (R5b). Without this
// gate, any unrelated local named `A` pollutes the index (R5).
const BINDS_A = /function\s+setup\w*\s*\(\s*A\s*[,)]|\(\s*A\s*\)\s*(?:=>|\{)|\bA\s*=\s*window\.APP\b|\b(?:var|let|const)\s+A\s*=\s*APP\b|function\s*\*?\s*(?:__split_\w+|init)\s*\((?:\s*\w+\s*,)*\s*A\s*[,)]|(?<![\w.$])A\s*=\s*(?:APP|app)\s*;/;
const BINDS_app = /function\s+\w*\s*\(\s*app\s*[,)]|\bapp\s*=\s*window\.APP\b|\bvar\s+app\s*=\s*(?:window\.)?APP\b/;
const W_APP = /(?<![\w.])window\.APP\.([A-Za-z_]\w*)\s*=(?!=)|(?<![\w.])APP\.([A-Za-z_]\w*)\s*=(?!=)/g;
const W_A   = /(?<![\w.])A\.([A-Za-z_]\w*)\s*=(?!=)/g;
const W_app = /(?<![\w.])app\.([A-Za-z_]\w*)\s*=(?!=)/g;
const R_APP = /(?<![\w.])(?:window\.)?APP\.([A-Za-z_]\w*)/g;
const R_A   = /(?<![\w.])A\.([A-Za-z_]\w*)/g;
const R_app = /(?<![\w.])app\.([A-Za-z_]\w*)/g;

const writes = new Map(), reads = new Map(), untied = new Map();   // untied: R11
const add = (m, k, v) => (m.get(k) || m.set(k, []).get(k)).push(v);

// R13: the parser. Without it only the text gate is left, and the repo's own index must not be rewritten from the weaker rule.
const TEXT_GATE = process.env.APPSURF_TEXT_GATE === '1';
const lib = TEXT_GATE ? null : binding.load();
if (!lib && !TEXT_GATE && !process.env.APPSURF_OUT) {
  console.error('§APP_SURFACE verdict=REFUSED: espree / eslint-scope not found (run `npm ci`); internal/APP_SURFACE.md left as it is');
  process.exit(2);
}
const left = [];                                   // sites the per-file gate indexed and the parse does not: [rel, line, as, field, declLine]
const tally = { EXACT: 0, PROBABLE: 0, TEXT: 0 }, held = new Map();   // held: PROBABLE declarations, judged after the last file
let parsedFiles = 0, unparsed = 0;
const HAS_LOCAL = /(?<![\w.])(?:A|app)\.[A-Za-z_]/;
const NO_ALIAS = process.env.APPSURF_NO_ALIAS === '1', HAS_OBJECT = /(?<![\w$])(?:APP|A|app)(?![\w$])/;   // R14: a file that names the object at all may hold another local name of it
let aliasSites = 0;

/** R15: git's list in the walk's own order (folder by folder, by name), so the index does not move when the source of the list does. */
function gitFiles() {
  const ls = process.env.APPSURF_WALK === '1' ? null : workingFiles(ROOT);
  if (!ls) return null;
  const byName = (x, y) => { const a = x.split('/'), b = y.split('/'); let i = 0; while (i < a.length && a[i] === b[i]) i++; return a[i] === undefined ? -1 : b[i] === undefined ? 1 : a[i] < b[i] ? -1 : a[i] > b[i] ? 1 : 0; };
  return ls.filter(f => CODE.test(f)).sort(byName).map(f => path.join(ROOT, f)).filter(p => !skipped(p));
}
const files = gitFiles() || walk(ROOT, []);
for (const f of files) {
  const rel = path.relative(ROOT, f);
  // R9: blank out comment bodies, preserving line count and column offsets so every
  // reported file:line still points at the real line in the untouched file.
  const raw = fs.readFileSync(f, 'utf8');
  // One tokenizer pass (scripts/lib/js_scan.js): a `/*` inside a `//` line comment must not open a
  // block comment (NEURO contract §19.2). APPSURF_OLD_STRIP=1 restores the old two-regex order (falsifier).
  const src = process.env.APPSURF_OLD_STRIP === '1' ? raw
    .replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"\\])\/\/[^\n]*/g, (m, p) => p + ' '.repeat(m.length - p.length))
    : scan(raw).code;
  const gate = { A: BINDS_A.test(src), app: BINDS_app.test(src) };   // R5 / R6: the per-file text gate
  let an = null;
  if (lib && (HAS_LOCAL.test(src) || (!NO_ALIAS && HAS_OBJECT.test(src)))) { an = binding.analyse(lib, raw, /\.html$/.test(f)); if (an.parsed) parsedFiles++; else unparsed++; }
  // R13: is the name at this offset the shared object? → 'EXACT' | 'TEXT' (indexed now), a PROBABLE declaration (held until
  // every file is read), or null (not indexed)
  const judge = (name, pos, line, field) => {
    const hit = an ? an.at(pos, name) : null;
    if (!hit) return gate[name] ? 'TEXT' : null;
    if (hit.cert === binding.NO) { if (gate[name]) left.push([rel, line, name, field, hit.line, 'declared as something else']); return null; }
    if (hit.cert === binding.EXACT) return 'EXACT';
    let d = held.get(hit.decl); if (!d) held.set(hit.decl, d = { rel, name, line: hit.line, gate: gate[name], sites: [] });
    return d;
  };
  let off = 0;
  src.split('\n').forEach((ln, i) => {
    let m;
    W_APP.lastIndex = 0;
    while ((m = W_APP.exec(ln))) add(writes, m[1] || m[2], { rel, line: i + 1, as: 'APP', cert: 'EXACT', pos: off + m.index });
    R_APP.lastIndex = 0;
    while ((m = R_APP.exec(ln))) add(reads, m[1], { rel, line: i + 1, cert: 'EXACT', pos: off + m.index });
    for (const [name, W, R] of [['A', W_A, R_A], ['app', W_app, R_app]]) {
      const wAt = new Set();
      W.lastIndex = 0;
      while ((m = W.exec(ln))) wAt.add(m.index);
      R.lastIndex = 0;
      while ((m = R.exec(ln))) {
        const cert = judge(name, off + m.index, i + 1, m[1]), site = { rel, line: i + 1, as: name, pos: off + m.index, field: m[1], w: wAt.has(m.index) };
        if (cert && typeof cert === 'object') cert.sites.push(site);
        else place(site, cert);
      }
    }
    off += ln.length + 1;
  });
  if (an && an.parsed && !NO_ALIAS) {   // R14: the sites through another local name of the object
    const starts = [0]; for (let i = raw.indexOf('\n'); i >= 0; i = raw.indexOf('\n', i + 1)) starts.push(i + 1);
    const lineAt = pos => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= pos) lo = mid; else hi = mid - 1; } return lo + 1; };
    for (const x of an.aliasSites()) { place({ rel, line: lineAt(x.pos), as: x.as, pos: x.pos, field: x.field, w: x.w }, 'EXACT'); aliasSites++; }
  }
}
// R13: a PROBABLE declaration is tied by its NAME only (`mount(A, …)`, `D.A`), so it must also look like the object: it is kept
// when at least half of the distinct fields used through it are fields a certain site names; else its sites are not indexed.
// APPSURF_KNOWN (JASAD I2, a one-file run of the editor's `code-facts advise`): a file of field names, one per line, that the REST of the tree already
// names at a certain site, so a one-file tree judges a PROBABLE declaration as the whole tree does. Unset (every other run): nothing is added.
const known = process.env.APPSURF_KNOWN ? fs.readFileSync(process.env.APPSURF_KNOWN, 'utf8').split('\n').map(x => x.trim()).filter(Boolean) : [];
const certain = new Set([...writes.keys(), ...reads.keys(), ...known]);
let probDecls = 0, probDropped = 0;
for (const d of held.values()) {
  const fields = [...new Set(d.sites.map(x => x.field))], known = fields.filter(n => certain.has(n)).length;
  const keep = known * 2 >= fields.length && known > 0;
  if (keep) probDecls++; else probDropped++;
  for (const x of d.sites) {
    if (!keep && d.gate) left.push([x.rel, x.line, x.as, x.field, d.line, 'by name only, and its fields are not the object\'s']);
    place(x, keep ? 'PROBABLE' : null);
  }
}
function place(x, cert) {
  if (cert) { tally[cert]++; add(reads, x.field, { rel: x.rel, line: x.line, cert, pos: x.pos }); }
  if (x.w) { if (cert) add(writes, x.field, { rel: x.rel, line: x.line, as: x.as, cert, pos: x.pos }); else add(untied, x.field, { rel: x.rel, line: x.line, as: x.as, pos: x.pos }); }
}

const isProd = r => !/test|witness|probe|spike|poc/i.test(r.rel);
const names = [...new Set([...writes.keys(), ...reads.keys()])].sort();
const phantom = names.filter(n => !writes.has(n));
// R11: only production writes count as a lead (a test harness that fakes the object is not a writer)
const suspect = phantom.filter(n => (untied.get(n) || []).some(isProd));
const aliasOnly = names.filter(n => writes.has(n) && writes.get(n).every(w => w.as !== 'APP'));

const L = [];
L.push('# APP surface — generated index', '');
L.push('> **Generated. Do not hand-edit.** `node scripts/gen_app_surface.js`');
L.push('> Spec: `scripts/gen_app_surface.js` §W-APP-SURFACE. See CodeScrapBook §2 and §14.', '');
L.push('The viewer god object is **written as `A.x`** (every module is `setupX(A)`) and');
L.push('**read as `APP.x`**. Same object, two spellings — so `grep \'APP.camera =\'` finds');
L.push('nothing. This index is the missing "go to definition".', '');
L.push('| | |', '|---|---:|');
L.push(`| files scanned | ${files.length} |`);
L.push(`| distinct fields | ${names.length} |`);
L.push(`| written only as \`A.x\`/\`app.x\` (invisible to an \`APP.\` grep) | ${aliasOnly.length} |`);
L.push(`| read but never written (phantom) | ${phantom.length} |`);
L.push(`| — of those, read from production code | ${phantom.filter(n => reads.get(n).some(isProd)).length} |`);
L.push(`| — of those, with an untied write: NOT proven dead (R11) | ${suspect.length} |`);
L.push('');
if (phantom.length) {
  L.push('## Phantom fields — read, never written', '');
  L.push('Each is a guard that can never be true, or a writer that was removed. Check before use.', '');
  L.push('| field | first read site | prod? |', '|---|---|---|');
  for (const n of phantom) {
    const r = reads.get(n)[0];
    L.push(`| \`APP.${n}\` | \`${r.rel}:${r.line}\` | ${reads.get(n).some(isProd) ? '**yes**' : 'no' } |`);
  }
  L.push('');
}
if (suspect.length) {
  L.push('## Phantom, but an untied write exists', '');
  L.push('The index found no writer it can tie to the shared object, yet production code assigns a field of this name through a', 'local `A.`/`app.` it could not tie. Probably NOT dead: read that line before trusting "phantom".', '');
  L.push('| field | untied write site |', '|---|---|');
  for (const n of suspect) { const u = untied.get(n).find(isProd); L.push(`| \`APP.${n}\` | \`${u.rel}:${u.line}\` *(as \`${u.as}.\`)* |`); }
  L.push('');
}
L.push('## All fields', '');
L.push('| field | written at | writes | reads |', '|---|---|---:|---:|');
for (const n of names) {
  const w = writes.get(n);
  const d = w && (w.find(x => isProd(x) && x.cert !== 'PROBABLE') || w.find(isProd) || w[0]);   // R7: show the production definition, not a test's; R13: a certain one before a probable one
  const at = d ? `\`${d.rel}:${d.line}\`` + (d.as !== 'APP' ? ' *(as `' + d.as + '.`)*' : '') + (d.cert === 'PROBABLE' ? ' *(probable)*' : '') : '— *phantom*';
  L.push(`| \`APP.${n}\` | ${at} | ${w ? w.length : 0} | ${(reads.get(n) || []).length} |`);
}
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'APP_SURFACE.md'), L.join('\n') + '\n');
// R12: every site, as data, for a tool that lists references (Code Facts "Find All References"). Written ONLY into a
// private output folder (APPSURF_OUT) and only when asked (APPSURF_SITES=1): the repo's committed index stays one file.
if (process.env.APPSURF_SITES === '1' && process.env.APPSURF_OUT) {
  const sites = {};
  for (const n of names) {
    sites[n] = { w: (writes.get(n) || []).map(x => [x.rel, x.line, x.as, x.cert, x.pos]), r: (reads.get(n) || []).map(x => [x.rel, x.line, x.cert, x.pos]) };
  }
  // v2 (R13): each site also carries its certainty and its offset in the file; `left` = what the per-file gate indexed and the parse does not;
  // `untied` (R11, JASAD I2): every write the gate could not tie, by field: [rel, line, as, pos]
  const untiedSites = {}; for (const [n, arr] of untied) untiedSites[n] = arr.map(x => [x.rel, x.line, x.as, x.pos]);
  fs.writeFileSync(path.join(OUT_DIR, 'APP_SITES.json'), JSON.stringify({ v: 2, binding: lib ? 'parse' : 'text', fields: sites, left, untied: untiedSites }));
}
console.log(`§APP_SURFACE files=${files.length} fields=${names.length} alias_only=${aliasOnly.length} phantom=${phantom.length} untied=${suspect.length} binding=${lib ? 'parse' : 'text'} parsed=${parsedFiles} unparsed=${unparsed} alias=${aliasSites} exact=${tally.EXACT} probable=${tally.PROBABLE} text=${tally.TEXT} probable_decls=${probDecls} probable_dropped=${probDropped} left=${left.length}`);
