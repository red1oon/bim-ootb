// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter O, O1 (the names: a field that lost its writer shows its readers at once).
//   Witness: devtools/code-facts/tests/witness_broken.js (W-BROKEN). Read the log after every run: exit code is not evidence. Issue: bim-ootb #4268.
// ISSUE: a field of the shared object (A / APP) is a name on a plain object. Remove the line that sets it and nothing says which lines still read it;
//   a Java IDE lists those lines as compile errors at once. And nothing lists the fields that are set for nobody.
// WHAT:  broken({ root, base }) -> the field index of the BASE commit against the field index of the working tree: each read of a field that had a
//   writer and has none now, as file:line, with where it was set; and each read of a NEW name nothing sets. unread({ root }) -> the fields that are
//   set and read by no app code (the cleaning work list), with the test files that still read each. Both read the sites file of the ONE field
//   index (scripts/gen_app_surface.js, APPSURF_SITES=1): no second parser, no rule of its own about what a field is.
//   The base index is built once per commit from `git archive` and kept beside the dictionary, keyed on the commit AND the generator's own text.
// Read-only: writes nothing inside the repo.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
const TOOL = path.join(__dirname, '..', '..');
const GEN = path.join(TOOL, 'scripts', 'gen_app_surface.js');
const isProd = f => !/test|witness|probe|spike|poc/i.test(f);   // gen_app_surface.js R11's own rule (advise.js uses the same): a harness that fakes the object is not a writer
const cacheDir = () => path.join(process.env.CODE_FACTS_CACHE || path.join(os.homedir(), '.cache', 'bim_code_facts'), 'sites');

/** One run of the field index over `root`; returns its sites: { field: { w: [[file, line, as, cert, pos]], r: [[file, line, cert, pos]] } }. */
function sitesOf(root) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cf_sites_'));
  try {
    const r = cp.spawnSync(process.execPath, [GEN], { env: Object.assign({}, process.env, { APPSURF_ROOT: root, APPSURF_OUT: out, APPSURF_SITES: '1' }), input: '', encoding: 'utf8', maxBuffer: 64e6 });
    const f = path.join(out, 'APP_SITES.json');
    if (r.status !== 0 || !fs.existsSync(f)) throw new Error('the field index did not run on ' + root + ': ' + String(r.stderr || r.stdout).trim().split('\n').pop());
    return JSON.parse(fs.readFileSync(f, 'utf8')).fields;
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
}

/** The sites of a commit, built once (the commit's .js / .mjs / .html files through `git archive`) and kept; a changed generator makes a new key. */
function baseSites(root, ref) {
  const sha = cp.execFileSync('git', ['-C', root, 'rev-parse', '--verify', ref + '^{commit}'], { encoding: 'utf8' }).trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('not a commit: ' + ref);
  const key = crypto.createHash('sha1').update(fs.readFileSync(GEN)).update(fs.readFileSync(path.join(TOOL, 'scripts', 'lib', 'js_scan.js'))).update(fs.readFileSync(path.join(TOOL, 'scripts', 'lib', 'shared_object_binding.js'))).update(fs.readFileSync(path.join(TOOL, 'scripts', 'lib', 'tracked_files.js'))).digest('hex').slice(0, 10);
  const file = path.join(cacheDir(), sha + '_' + key + '.json');
  if (fs.existsSync(file)) return { sha, fields: JSON.parse(fs.readFileSync(file, 'utf8')), cached: true };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cf_base_'));
  try {
    const tar = path.join(tmp, 'base.tar'), tree = path.join(tmp, 'tree'); fs.mkdirSync(tree);
    const names = cp.execFileSync('git', ['-C', root, 'ls-tree', '-r', '--name-only', sha], { encoding: 'utf8', maxBuffer: 64e6 });
    const kinds = ['js', 'mjs', 'html'].filter(x => new RegExp('\\.' + x + '$', 'm').test(names));   // git archive refuses a pattern that matches no file
    if (!kinds.length) throw new Error('no .js / .mjs / .html file in ' + sha);
    cp.execFileSync('git', ['-C', root, 'archive', '-o', tar, sha, '--'].concat(kinds.map(x => ':(glob)**/*.' + x)));
    cp.execFileSync('tar', ['-xf', tar, '-C', tree]);
    const fields = sitesOf(tree);
    fs.mkdirSync(cacheDir(), { recursive: true }); fs.writeFileSync(file, JSON.stringify(fields));
    return { sha, fields, cached: false };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

/** One field's sites, sorted out: its app writers, and its reads that are not the writing itself (the index lists a write's own place as a read too). */
function facts(s) {
  const w = (s.w || []).filter(x => isProd(x[0])), own = new Set((s.w || []).map(x => x[0] + '@' + x[4]));
  const reads = (s.r || []).filter(x => !own.has(x[0] + '@' + x[3]));
  return { w, app: reads.filter(x => isProd(x[0])), tests: reads.filter(x => !isProd(x[0])) };
}

/** Pure: the two indexes against each other. Rows: { File, Line, Field, Kind: 'lost-writer'|'no-writer', Where: 'app'|'test', WasSetAt }. */
function judge(before, after) {
  const rows = []; let lost = 0, fresh = 0, gone = 0;
  for (const n of Object.keys(before)) if (!after[n]) gone++;
  for (const n of Object.keys(after).sort()) {
    const a = facts(after[n]); if (a.w.length || !(a.app.length + a.tests.length)) continue;
    const b = before[n] ? facts(before[n]) : null;
    const kind = b && b.w.length ? 'lost-writer' : !b || !(b.app.length + b.tests.length) ? 'no-writer' : null;   // null = it was a field nothing set before too: not this change's
    if (!kind) continue;
    if (kind === 'lost-writer') lost++; else fresh++;
    const was = kind === 'lost-writer' ? b.w[0][0] + ':' + b.w[0][1] : '';
    for (const [where, list] of [['app', a.app], ['test', a.tests]]) for (const x of list) rows.push({ File: x[0], Line: x[1], Field: n, Kind: kind, Where: where, WasSetAt: was });
  }
  rows.sort((p, q) => (p.Where === q.Where ? 0 : p.Where === 'app' ? -1 : 1) || (p.File < q.File ? -1 : p.File > q.File ? 1 : p.Line - q.Line));
  const app = rows.filter(r => r.Where === 'app').length;
  return { rows, stats: { fields_before: Object.keys(before).length, fields_after: Object.keys(after).length, gone, lost_writer: lost, new_no_writer: fresh, read_sites: rows.length, app, tests: rows.length - app,
    unread_before: unreadOf(before).length, unread_after: unreadOf(after).length, verdict: app ? 'BROKEN' : rows.length ? 'TESTS-ONLY' : 'CLEAN' } };
}

/** Pure: the fields set by app code and read by no app code. Rows: { Field, File, Line, Writes, TestReads, TestFiles }. */
function unreadOf(fields, under) {
  const rows = [];
  for (const n of Object.keys(fields).sort()) {
    const f = facts(fields[n]); if (!f.w.length || f.app.length) continue;
    if (under && !f.w.some(x => x[0].startsWith(under))) continue;
    rows.push({ Field: n, File: f.w[0][0], Line: f.w[0][1], Writes: f.w.length, TestReads: f.tests.length, TestFiles: [...new Set(f.tests.map(x => x[0]))].join(' ') });
  }
  return rows.sort((p, q) => (p.File < q.File ? -1 : p.File > q.File ? 1 : p.Line - q.Line));
}

/** O5 (bim-compiler JASAD_ROADMAP.md letter O; bim-ootb #4279): the `// KEEP: <why>` marks. A LINE comment on the line of a write of the field (read by the parser:
 *  a `//` inside a string is not a comment). One marked write keeps the field. Sets on each row Kept = the reason ('' = none) and KeepEmpty = a mark with no reason. */
function markKept(root, fields, rows) {
  const marks = new Map(), of = f => {
    if (!marks.has(f)) { const m = new Map(); let text = ''; try { text = fs.readFileSync(path.join(root, f), 'utf8'); } catch (e) { text = ''; }
      if (/\/\/\s*KEEP:/.test(text)) { const E = require(require(path.join(__dirname, '..', '..', 'witness_kit', 'paths.js')).nodeModule('espree')); let cs = [];
        for (const sourceType of ['script', 'module']) { try { cs = E.parse(text, { ecmaVersion: 'latest', sourceType, comment: true, loc: true }).comments; break; } catch (e) { cs = []; } }
        for (const c of cs) { const k = c.type === 'Line' ? /^\s*KEEP:(.*)$/.exec(c.value) : null; if (k) m.set(c.loc.start.line, k[1].trim()); } }
      marks.set(f, m); }
    return marks.get(f); };
  for (const r of rows) { r.Kept = ''; r.KeepEmpty = false;
    for (const w of fields[r.Field].w || []) { if (!isProd(w[0]) || !/\.m?js$/.test(w[0])) continue; const why = of(w[0]).get(w[1]); if (why == null) continue; if (why) { r.Kept = why; r.KeepEmpty = false; break; } r.KeepEmpty = true; } }
  return rows;
}

function broken(o) {
  const t0 = Date.now(), root = path.resolve(o.root), base = baseSites(root, o.base || 'HEAD'), after = o.after || sitesOf(root), j = judge(base.fields, after);
  return Object.assign(j, { base: base.sha, cached: base.cached, seconds: Math.round((Date.now() - t0) / 100) / 10 });
}
function unread(o) { const root = path.resolve(o.root), fields = o.fields || sitesOf(root); return { rows: markKept(root, fields, unreadOf(fields, o.under)), fields: Object.keys(fields).length, all: fields }; }

const brokenLine = r => '§BROKEN base=' + r.base.slice(0, 9) + ' fields=' + r.stats.fields_before + '->' + r.stats.fields_after + ' gone=' + r.stats.gone + ' lost_writer=' + r.stats.lost_writer +
  ' new_no_writer=' + r.stats.new_no_writer + ' read_sites=' + r.stats.read_sites + ' (app=' + r.stats.app + ' tests=' + r.stats.tests + ') set_never_read=' + r.stats.unread_before + '->' + r.stats.unread_after +
  ' base_index=' + (r.cached ? 'kept' : 'built') + ' seconds=' + r.seconds + ' verdict=' + r.stats.verdict;
/** One row as an editor reads an error: file:line: what. */
const say = r => r.File + ':' + r.Line + ': ' + (r.Where === 'app' ? 'error' : 'warning (a test)') + ': APP.' + r.Field + ' is read here; ' +
  (r.Kind === 'lost-writer' ? 'nothing sets it now (it was set at ' + r.WasSetAt + ')' : 'no file sets a field of that name');

module.exports = { cacheDir, sitesOf, baseSites, facts, judge, unreadOf, markKept, broken, unread, brokenLine, say, isProd };
