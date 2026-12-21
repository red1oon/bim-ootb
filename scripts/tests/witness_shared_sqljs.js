#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-SHARED-SQLJS (bim-compiler prompts/JASAD_ROADMAP.md "STATUS — J6", J6-L2b; bim-ootb #4250).
// Read the log after every run: the exit code is not evidence. Verdict line:
//   §SHARED_SQLJS_W pages= loaders= same_sha= precached= double_download_bytes= red= verdict=PASS|FAIL|INCONCLUSIVE
// ISSUE THIS PROVES OR DISPROVES: "a user of the viewer (or the modeller) and the ERP downloads sql-wasm.{js,wasm} twice, once from common/lib/ and once from
//   erp/sqljs/ (681,075 bytes measured 2026-12-21); after J6-L2b the ERP, nl/ and reports/nl_*.html load the one common/lib/ copy and nothing is fetched twice".
// POPULATION: the shipped files of erp/ (not tests/, lib/, sqljs/), nl/, reports/nl_*.html, and the two others that named erp/sqljs/ (capex/, common/comm/);
//   and, for the double-download count, the shipped files of viewer/ and modeller/.
// HOW (independent of the code it judges): a plain text read of each file, comments removed, with two regexes: a whole 'X/sql-wasm.js|wasm' literal, and a
//   locateFile directory 'X/' + f (the viewer's `(f === 'sql-wasm.wasm' ? A : B) + f` form gives A for the wasm). Every path is resolved from the folder of the
//   PAGE that runs it (a loader of erp/ runs in an erp/ page), the bytes of each target are hashed with node crypto, and an app's LOAD LIST is the set of
//   (resolved path, sha) it fetches. Double download = for each sha both apps load, its size when they load it under no common path.
// CLAIMS: S1 pages+loaders: every file of the population that loads sql-wasm names the shared path, none names erp/sqljs/ or viewer/lib/sql-wasm.
//   S2 same_sha: common/lib/sql-wasm.{js,wasm} = erp/sqljs/ = viewer/lib/ = modeller/lib/ (sha-256), so the switch changes no byte a page runs.
//   S3 precached: the ERP worker (erp/sw.js run in a vm; erp/sw.src.js when sw.js is not written) lists ../common/lib/sql-wasm.{js,wasm}; so do the viewer's and
//      the modeller's (they did before).
//   S4 double_download_bytes: viewer+ERP and modeller+ERP, counted as above, on origin/main's merge base (before) and on this tree (after): before > 0, after = 0.
//   S5 the ERP's database opens in node with the shared file: common/lib/sql-wasm.js + .wasm open erp/ad_seed.db and read ad_table.
// RED: R1 a page still naming erp/sqljs/ (erp/period_close_ui.js as it was) is caught by S1 · R2 the load lists of the base tree give the 681,075 bytes
//   (the counter can say "twice"; the base = the parent of the commit that added this witness, so it holds on main too, bim-ootb #4252) · R3 a planted copy with one byte changed is refused by S2's comparison.
// Command: node scripts/tests/witness_shared_sqljs.js
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), P = path.posix, say = s => process.stdout.write(s + '\n');
const git = a => cp.execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
let fails = 0; const inconclusive = [], C = {};
const claim = (id, ok, info) => { C[id] = !!ok; if (!ok) fails++; say(`  §SHARED_SQLJS_CLAIM id=${id} ok=${ok ? 'Y' : 'N'} ${info}`); return ok; };
const red = { j: 0, c: 0 }, redSay = (id, caught, info) => { red.j++; if (caught) red.c++; else fails++; say(`  §SHARED_SQLJS_RED id=${id} detected=${caught ? 'Y' : 'N'} ${info}`); };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

// ---- a tree: the working tree, or a commit read from git -----------------------------------------------------------------------------------------------
function tree(ref) {
  const list = (ref ? git(['ls-tree', '-r', '--name-only', ref]) : git(['ls-files'])).split('\n').filter(Boolean);
  const cache = new Map(), read = f => { if (!cache.has(f)) { let b = null; try { b = ref ? cp.execFileSync('git', ['show', ref + ':' + f], { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }) : fs.readFileSync(path.join(ROOT, f)); } catch (e) { b = null; } cache.set(f, b); } return cache.get(f); };
  return { list, has: f => list.includes(f), read, over: new Map() };
}
const text = (T, f) => T.over.has(f) ? T.over.get(f) : (T.read(f) || Buffer.alloc(0)).toString('utf8');
const noComments = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const shipped = (f, dirs) => dirs.some(d => f.startsWith(d)) && /\.(html|js|mjs)$/.test(f) && !/(^|\/)(tests?|lib|sqljs|node_modules)\//.test(f) && !/(^|\/)sw(\.src)?\.js$/.test(f);
/** The sql-wasm paths one file fetches, resolved from `base` (the folder of the page that runs it). */
function loads(src, base) {
  let t = noComments(src); const out = [];
  const add = (p, why) => { if (/^[a-z]+:|^\/\//i.test(p)) return; out.push({ p: P.normalize(P.join(base, p.split(/[?#]/)[0])), why }); };
  t = t.replace(/===\s*'sql-wasm\.wasm'\s*\?\s*(['"])([^'"]*\/)\1\s*:\s*(['"])[^'"]*\3/g, (m, q, dir) => { add(dir + 'sql-wasm.wasm', 'mapped'); return ''; });
  for (const m of t.matchAll(/(['"`])([^'"`\s]*?\/)?sql-wasm\.(js|wasm)(\?[^'"`]*)?\1/g)) add((m[2] || '') + 'sql-wasm.' + m[3], 'literal');
  for (const m of t.matchAll(/locateFile[\s\S]{0,80}?(['"`])([^'"`\s]*\/)\1\s*\)?\s*\+\s*\w+/g)) add(m[2] + 'sql-wasm.wasm', 'locateFile');
  return out;
}
/** An app's load list: {path -> sha} of every sql-wasm file its shipped files fetch. pageBase: the folder a file's code runs in. */
function loadList(T, dirs, pageBase) {
  const m = new Map(), by = new Map();
  for (const f of T.list.filter(f => shipped(f, dirs))) for (const x of loads(text(T, f), pageBase(f))) {
    const b = T.read(x.p); if (!b) continue; m.set(x.p, sha(b)); if (!by.has(f)) by.set(f, []); by.get(f).push(x.p);
  }
  return { m, by };
}
const appBase = app => f => f.startsWith(app + '/') ? app : P.dirname(f);
function doubleBytes(T, a, b) {
  const A = loadList(T, [a + '/'], appBase(a)).m, B = loadList(T, ['erp/'], appBase('erp')).m; let n = 0; const why = [];
  // a content both apps fetch costs a second download for every path the ERP fetches it under that the other app does not (the browser caches by URL)
  for (const s of new Set(A.values())) { const pa = [...A].filter(([, t]) => t === s).map(([p]) => p); for (const [pb, t] of B) if (t === s && !pa.includes(pb)) { const sz = T.read(pb).length; n += sz; why.push(`${pa.join(',')}|${pb}=${sz}`); } }
  return { n, why };
}

(() => {
  const T = tree(null);
  // "before" = the tree just before the switch: the parent of the commit that added this witness (on main), else, on the branch that adds it, the merge base with origin/main
  let base = '';
  try { const add = git(['log', '--diff-filter=A', '--format=%H', '--', 'scripts/tests/witness_shared_sqljs.js']).trim().split('\n').filter(Boolean).pop(); base = add ? git(['rev-parse', add + '^']).trim() : git(['merge-base', 'HEAD', 'origin/main']).trim(); } catch (e) { base = ''; }
  // ---- S1: the population names the shared path
  const DIRS = ['erp/', 'nl/', 'reports/nl_', 'capex/', 'common/comm/'];
  const judgeS1 = TT => {
    const rows = [];
    for (const f of TT.list.filter(f => shipped(f, DIRS))) {
      const l = loads(text(TT, f), f.startsWith('erp/') ? 'erp' : P.dirname(f)); if (!l.length) continue;
      const bad = l.filter(x => !x.p.startsWith('common/lib/') && /\/sql-wasm\.(js|wasm)$/.test(x.p));
      rows.push({ f, n: l.length, bad: bad.map(x => x.p) });
    }
    return rows;
  };
  const rows = judgeS1(T), bad = rows.filter(r => r.bad.length), pages = rows.filter(r => r.f.endsWith('.html')).length, loaders = rows.length - pages;
  rows.forEach(r => say(`  §SHARED_SQLJS_FILE file=${r.f} sites=${r.n} ${r.bad.length ? 'NOT_SHARED=' + r.bad.join(',') : 'shared=Y'}`));
  if (!rows.length) inconclusive.push('S1: no file of the population loads sql-wasm');
  claim('S1', rows.length > 0 && !bad.length, `files=${rows.length} pages=${pages} loaders=${loaders} not_shared=${bad.length}`);
  // R1: erp/period_close_ui.js as it was on the base
  if (base) { const TB = tree(null); TB.over.set('erp/period_close_ui.js', git(['show', base + ':erp/period_close_ui.js']));
    const r = judgeS1(TB).filter(x => x.bad.length); redSay('R1', r.some(x => x.f === 'erp/period_close_ui.js' && x.bad.includes('erp/sqljs/sql-wasm.js')), `erp/period_close_ui.js at ${base.slice(0, 12)} names ${r.map(x => x.bad.join(',')).join(' ') || 'nothing'} -> caught`); }
  // ---- S2: same bytes
  const files = ['common/lib', 'erp/sqljs', 'viewer/lib', 'modeller/lib'].flatMap(d => ['sql-wasm.js', 'sql-wasm.wasm'].map(n => d + '/' + n));
  const hs = files.map(f => { const b = T.read(f); return b ? sha(b) : null; }), same = n => { const s = files.map((f, i) => [f, hs[i]]).filter(([f]) => f.endsWith('/' + n)); return s.every(([, h]) => h && h === s[0][1]); };
  claim('S2', same('sql-wasm.js') && same('sql-wasm.wasm'), files.map((f, i) => `${f}=${hs[i] ? hs[i].slice(0, 12) : 'MISSING'}`).join(' '));
  { const b = Buffer.from(T.read('common/lib/sql-wasm.wasm')); b[100] ^= 1; redSay('R3', sha(b) !== hs[files.indexOf('erp/sqljs/sql-wasm.wasm')], 'a copy with one byte changed is told apart from erp/sqljs/sql-wasm.wasm'); }
  // ---- S3: precached
  const pre = app => {
    const f = fs.existsSync(path.join(ROOT, app, 'sw.js')) ? app + '/sw.js' : app + '/sw.src.js', noop = () => {};
    const ctx = { console: { log: noop, warn: noop, error: noop, info: noop }, URL, setTimeout: noop, addEventListener: noop, importScripts: noop, caches: {}, fetch: noop, location: { href: 'https://x.invalid/' + app + '/sw.js', origin: 'https://x.invalid', pathname: '/' + app + '/sw.js' }, registration: { scope: 'https://x.invalid/' + app + '/' }, navigator: {} };
    ctx.self = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8') + '\n;self.__o = [].concat(PRECACHE_ASSETS, typeof LOCAL_LIBS === "undefined" ? [] : LOCAL_LIBS);', ctx);
    const all = new Set(ctx.__o.map(x => P.normalize(P.join(app, String(x).split('?')[0]))));
    return { f, js: all.has('common/lib/sql-wasm.js'), wasm: all.has('common/lib/sql-wasm.wasm') };
  };
  const pp = ['erp', 'viewer', 'modeller'].map(a => Object.assign({ app: a }, pre(a)));
  claim('S3', pp.every(x => x.js && x.wasm), pp.map(x => `${x.app}(${x.f}) js=${x.js ? 'Y' : 'N'} wasm=${x.wasm ? 'Y' : 'N'}`).join(' '));
  // ---- S4: the double download, before and after
  let before = null;
  if (base) { const TB = tree(base); before = ['viewer', 'modeller'].map(a => Object.assign({ a }, doubleBytes(TB, a, 'erp'))); }
  else inconclusive.push('S4: no merge base with origin/main to count "before"');
  const after = ['viewer', 'modeller'].map(a => Object.assign({ a }, doubleBytes(T, a, 'erp')));
  if (before) before.forEach(x => say(`  §SHARED_SQLJS_DOUBLE when=before(${base.slice(0, 12)}) apps=${x.a}+erp bytes=${x.n} ${x.why.join(' ')}`));
  after.forEach(x => say(`  §SHARED_SQLJS_DOUBLE when=after apps=${x.a}+erp bytes=${x.n} ${x.why.join(' ')}`));
  const bv = before ? before[0].n : null;
  if (before) redSay('R2', bv === 681075, `the counter on the base tree says viewer+erp fetch ${bv} bytes twice (measured 2026-12-21: 681,075)`);
  claim('S4', after.every(x => x.n === 0) && (bv == null || bv > 0), `double_download_bytes=${bv == null ? '?' : bv}->${after[0].n} (viewer+erp) ${before ? before[1].n : '?'}->${after[1].n} (modeller+erp)`);
  // ---- S5: the ERP's database opens in node with the shared file
  (async () => {
    try {
      const SQL = await require(path.join(ROOT, 'common', 'lib', 'sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ROOT, 'common', 'lib', 'sql-wasm.wasm')) });
      const db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'erp', 'ad_seed.db'))), n = db.exec('SELECT count(*) FROM ad_table')[0].values[0][0]; db.close();
      claim('S5', n > 0, `common/lib/sql-wasm.js + .wasm opened erp/ad_seed.db: ad_table rows=${n}`);
    } catch (e) { claim('S5', false, 'the shared file did not open erp/ad_seed.db: ' + String(e.message || e).slice(0, 160)); }
    const verdict = fails ? 'FAIL' : inconclusive.length ? 'INCONCLUSIVE' : 'PASS';
    inconclusive.forEach(x => say('  §SHARED_SQLJS_INCONCLUSIVE ' + x));
    say(`§SHARED_SQLJS_W pages=${pages} loaders=${loaders} same_sha=${C.S2 ? 'Y' : 'N'} precached=${pp.filter(x => x.js && x.wasm).length}/3 double_download_bytes=${bv == null ? '?' : bv}->${after[0].n} red=${red.c}/${red.j} verdict=${verdict}`);
    process.exit(verdict === 'PASS' ? 0 : 1);
  })();
})();
