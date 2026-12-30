#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CF-PSET-FLOW (bim-compiler prompts/JASAD_ROADMAP.md §L1). Read the log after every run: exit code is not evidence.
// Verdict line: §CF_PSET_FLOW checks= passed= red= planted= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: a property-set NAME is data, not a table or a column, so the table-level Code Dictionary could not follow it. The .rvt reader tags every
//   element's body (pset RvtElementRecordGeometry: BodySource, SavedMeshRefusal); the Viewer's import DROPPED that set with a plain JS filter
//   (`_psName !== 'RvtSavedParameters'`, viewer/import_worker.js line 1093) and nobody read it, so box stand-ins were drawn as the elements (bim-ootb #4257 fixed it).
//   `code-facts q @pset-flow <name>` must make that visible BEFORE the fix and show it healed AFTER.
// PROVES: scripts/lib/data_names.js, scripts/gen_code_dict.js, devtools/code-facts/queries.json
// POPULATION: the viewer + modeller sources of bim-ootb at the commit BEFORE #4257 (the RED baseline) and AT #4257 (a11cc6c46), each a plain `git archive` into a temp tree
//   (never a checkout), each built into its own dictionary by the generator and asked through the real terminal verb (`code-facts q @pset-flow …`, $CODE_FACTS_DICT).
// Independent sides: the line numbers and the reading files are taken here with `git show` + a plain text scan of the same commit (written apart from data_names.js).
// RED CONTROLS: the BEFORE expectation applied to the AFTER output must FAIL, and the AFTER expectation applied to the BEFORE output must FAIL; a name no file holds
//   in a tree with no filter is NOT FOUND, never UNREAD. PLANTED: a tree with one case per form (and three look-alikes that must NOT be rows).
// INCONCLUSIVE (never PASS) when the two commits are not in this clone (a shallow clone) or when no row at all was found.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), CLI = path.join(__dirname, '..', 'code-facts.js'), GEN = path.join(ROOT, 'scripts', 'gen_code_dict.js');
const AT = 'a11cc6c46', SET = 'RvtElementRecordGeometry', CONTROL = 'RvtSavedParameters';
const say = l => console.log(l), git = (...a) => cp.execFileSync('git', ['-C', ROOT, ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
const checks = []; let planted = 0, red = 0;
const check = (id, what, ok, detail) => { checks.push({ id, ok: !!ok }); say(`  ${ok ? 'PASS' : 'FAIL'} ${id} ${what}${detail ? '  — ' + detail : ''}`); };
const inconclusive = why => { say(`§CF_PSET_FLOW checks=0 passed=0 red=0 planted=0 verdict=INCONCLUSIVE (${why})`); process.exit(2); };

let BEFORE; try { git('cat-file', '-e', AT + '^{commit}'); BEFORE = git('rev-parse', AT + '^').trim(); git('cat-file', '-e', BEFORE + '^{commit}'); } catch (e) { inconclusive('the commits of bim-ootb #4257 are not in this clone (a shallow clone): nothing was judged'); }

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'cfpsetflow-'));
function treeOf(rev, name) {                                     // a plain archive of the two apps at a commit: never a checkout of the shared tree
  const dir = path.join(work, name); fs.mkdirSync(dir);
  const tar = cp.spawnSync('sh', ['-c', `git -C '${ROOT}' archive ${rev} viewer modeller | tar -x -C '${dir}'`], { encoding: 'utf8' });
  if (tar.status !== 0) inconclusive('git archive failed for ' + rev);
  return dir;
}
function build(dir, name, apps) {                                 // the dictionary of that tree, by the generator itself, in its own file
  const out = path.join(work, name + '.db'), t0 = Date.now();
  const r = cp.spawnSync(process.execPath, [GEN, '--root', dir, '--app', (apps || ['viewer', 'modeller']).join(','), '--out', out], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  const log = (r.stdout || '') + (r.stderr || ''); fs.writeFileSync(path.join(work, name + '.log'), log);
  return { out, ms: Date.now() - t0, log, ok: r.status === 0 && fs.existsSync(out) };
}
function ask(db, q, args) {                                       // the REAL terminal verb: code-facts q @… --json
  const r = cp.spawnSync(process.execPath, [CLI, 'q', q, ...args, '--json'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CODE_FACTS_DICT: db }) });
  try { return JSON.parse(r.stdout); } catch (e) { return null; }
}
// the independent side: a plain text scan of the tree's files (not the generator's parser): lines holding a needle, outside comments
const hand = (dir, needle, pick) => { const hits = [];
  (function walk(d) { for (const n of fs.readdirSync(d)) { const p = path.join(d, n), rel = path.relative(dir, p); if (fs.statSync(p).isDirectory()) { if (!/^(?:tests|lib|vendor|sqljs|locales|node_modules)$/.test(n)) walk(p); } else if (/\.m?js$/.test(n)) fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => { if (l.indexOf(needle) >= 0 && !/^\s*\/\//.test(l) && (!pick || pick.test(l))) hits.push(rel + ':' + (i + 1)); }); } })(dir);
  return hits; };

const tB = treeOf(BEFORE, 'before'), tA = treeOf(AT, 'after');
const dB = build(tB, 'before'), dA = build(tA, 'after');
if (!dB.ok || !dA.ok) { say(dB.log.slice(-600) + '\n' + dA.log.slice(-600)); inconclusive('the generator did not build a dictionary'); }
const fB = ask(dB.out, '@pset-flow', [SET]), fA = ask(dA.out, '@pset-flow', [SET]), cB = ask(dB.out, '@pset-flow', [CONTROL]), cA = ask(dA.out, '@pset-flow', [CONTROL]);
if (!fB || !fA || !cB || !cA) inconclusive('code-facts q @pset-flow printed no rows (the verb failed)');
const show = (tag, rows) => rows.forEach(r => say(`  §PSET_FLOW ${tag} ${r.Role} ${r.File}${r.Line !== '' ? ':' + r.Line : ''} ${r.FunctionName || ''} ${r.Certainty || ''} · ${r.Note}`));
say(`§PSET_FLOW_TREES before=${BEFORE.slice(0, 9)} after=${AT} (the commit before #4257 and #4257 itself)`);
show('BEFORE ' + SET, fB); show('AFTER  ' + SET, fA); show('BEFORE ' + CONTROL, cB); show('AFTER  ' + CONTROL, cA);
const total = fB.length + fA.length + cB.length + cA.length;
if (!total || ![fB, fA, cB, cA].some(r => r.some(x => x.Role === 'KEEP' || x.Role === 'DROP' || x.Role === 'READ'))) inconclusive('no data-role row was found in either tree (VACUOUS)');

// ── the independent expectations (plain text of the same commit) ────────────────────────────────────────────────
const gateB = hand(tB, "!== '" + CONTROL + "'", /_psSkip/), gateA = hand(tA, "!== '" + SET + "'", /_psSkip/);
const readersA = hand(tA, "'" + SET + "'", /pset\s*=\s*'/).map(h => h.split(':')[0]).sort(), readersB = hand(tB, "'" + SET + "'", /pset\s*=\s*'/);
const has = (rows, role, file, line) => rows.some(r => r.Role === role && (!file || r.File === file) && (line == null || String(r.Line) === String(line)));
const lineOf = h => (h[0] || '').split(':')[1], fileOf = h => (h[0] || '').split(':')[0];

// D1 BEFORE: the filter that drops the set is named with its line; the set is UNREAD
check('P1-DROP', `BEFORE #4257: ${SET} is DROPPED at viewer/import_worker.js:${lineOf(gateB)} (the line a plain text scan finds the skip filter on)`, gateB.length === 1 && fileOf(gateB) === 'viewer/import_worker.js' && has(fB, 'DROP', 'viewer/import_worker.js', lineOf(gateB)), 'filter hits by text: ' + gateB.join(','));
check('P1-UNREAD', `BEFORE #4257: ${SET} prints UNREAD and no READ row (a text scan finds ${readersB.length} reader of it as "pset = '…'")`, has(fB, 'UNREAD') && !fB.some(r => r.Role === 'READ') && readersB.length === 0, '');
// D2 AFTER: kept at the same filter, read by the two files a text scan finds
check('P2-KEEP', `AT #4257: ${SET} is KEPT at viewer/import_worker.js:${lineOf(gateA)}, not DROPPED`, gateA.length === 1 && has(fA, 'KEEP', fileOf(gateA), lineOf(gateA)) && !fA.some(r => r.Role === 'DROP'), 'filter hits by text: ' + gateA.join(','));
const readA = fA.filter(r => r.Role === 'READ').map(r => r.File).sort();
check('P2-READERS', `AT #4257: readers = the files a text scan finds (${readersA.join(', ')}), no UNREAD`, readersA.length >= 2 && JSON.stringify(readA) === JSON.stringify(readersA) && !has(fA, 'UNREAD') && readA.includes('viewer/streaming.js') && readA.includes('modeller/arc_editable.js'), 'readers: ' + readA.join(', '));
// the two property names the import keeps are a Kind=prop row of the set
const pA = ask(dA.out, '@pset-flow', ['BodySource']);
check('P2-PROPS', 'AT #4257: BodySource (a property of the set) is KEPT by the import list and READ by modeller/arc_editable.js', !!pA && has(pA, 'KEEP', 'viewer/import_worker.js') && has(pA, 'READ', 'modeller/arc_editable.js'), '');
// D3 control: a name untouched by the fix reads the same on both
const sig = rows => rows.filter(r => r.Role !== 'TEST' || r.File).map(r => r.Role + ' ' + r.File).sort().join(' | ');
check('P3-CONTROL', `${CONTROL} (untouched by #4257) reads the same on both: ${sig(cA)}`, sig(cB) === sig(cA) && cA.some(r => r.Role === 'READ') && cA.some(r => r.Role === 'KEEP') && cA.some(r => r.Role === 'WRITE'), '');

// RED controls: the instrument must be able to say NO
const defect = rows => has(rows, 'DROP', 'viewer/import_worker.js') && has(rows, 'UNREAD'), healed = rows => has(rows, 'KEEP', 'viewer/import_worker.js') && has(rows, 'READ', 'viewer/streaming.js') && !has(rows, 'UNREAD');
check('R1-RED', 'the DEFECT expectation fails on the AFTER output (a witness that cannot fail is no witness)', defect(fB) && !defect(fA), ''); red++;
check('R2-RED', 'the HEALED expectation fails on the BEFORE output', healed(fA) && !healed(fB), ''); red++;
// the premise of the issue: the table-level dictionary was blind to it
const tab = ask(dB.out, '@tables-of', ['viewer/import_worker.js']);
check('R3-BLIND', 'the premise: `q @tables-of viewer/import_worker.js` lists no table that carries the set (the worker builds rows; import_db_builder.js writes them)', !!tab && !tab.some(r => /psets?$/i.test(r.Name)), `${tab ? tab.length : '?'} row(s)`);

// ── PLANTED: one case per form, and look-alikes that must not be rows ────────────────────────────────────────────
const P = path.join(work, 'planted'); fs.mkdirSync(path.join(P, 'viewer'), { recursive: true });
fs.writeFileSync(path.join(P, 'viewer', 'zz_planted.js'), [
  "function keepFilter(psets) {",
  "  var psName = 'x', skipIt = true;",
  "  var _psSkip = skipIt && _psName !== 'ZzKeptSet' && _psName !== 'ZzAlsoKept';          // a skip filter: two names pass",
  "  var _psOnly = _psName === 'ZzGatedSet' ? ['ZzPropOne', 'ZzPropTwo'] : null;           // a property list OF a set",
  "  for (var i = 0; i < 1; i++) { if (_psName === 'ZzSkippedSet') continue; }            // an `if … continue` skip",
  "  return A.dbQuery(\"SELECT guid, value FROM element_psets WHERE pset = 'ZzReadSet' AND name IN ('ZzReadProp')\");",
  "}",
  "function writer() { return \"#1=IFCPROPERTYSET('g',#2,'ZzWrittenSet',$,(#3));\"; }",
  "function lookalikes(color, ps, label) {",
  "  if (color === 'ZzNotASet') return 1;                                                 // a colour, not a pset",
  "  if (ps === 'ZzBareLetters') return 2;                                                 // a bare `ps` is not matched",
  "  var note = 'the pset ZzOnlyInText is described here';                                 // prose",
  "  return label === 'ZzLabel' ? 3 : 4;",
  "}",
  "// _psName !== 'ZzInAComment'",
].join('\n') + '\n');
const dP = build(P, 'planted', ['viewer']), pq = n => dP.ok ? (ask(dP.out, '@pset-flow', [n]) || []) : [];
const want = [['ZzKeptSet', 'KEEP', 'a name passed by a skip filter'], ['ZzAlsoKept', 'KEEP', 'the second name of the same filter'], ['ZzSkippedSet', 'DROP', 'an `if … continue` on equality'], ['ZzPropOne', 'KEEP', 'a property list of a set'],
  ['ZzReadSet', 'READ', 'a SQL pset = literal'], ['ZzReadProp', 'READ', 'a SQL name IN (…) on a pset table'], ['ZzWrittenSet', 'WRITE', 'an IFCPROPERTYSET literal']];
for (const [n, role, what] of want) { const rows = pq(n); planted++; check('PL-' + n, `planted ${what} -> ${role}`, has(rows, role, 'viewer/zz_planted.js'), rows.map(r => r.Role).join(',')); }
const gateRows = pq('ZzSomethingElse');
planted++; check('PL-DROP', 'planted: a name the skip filter does not list gets a DROP row at the filter line (3)', has(gateRows, 'DROP', 'viewer/zz_planted.js', 3) && has(gateRows, 'UNREAD'), '');
for (const n of ['ZzNotASet', 'ZzBareLetters', 'ZzLabel', 'ZzOnlyInText', 'ZzInAComment']) { const rows = pq(n); planted++; check('PL-NOT-' + n, 'planted look-alike is NOT a row (a colour / a bare `ps` / a label / prose / a comment)', rows.every(r => r.Role === 'DROP' || r.Role === 'UNREAD' || r.Role === 'NOT FOUND'), rows.map(r => r.Role).join(',')); }

// a tree with no filter at all: a name nobody holds is NOT FOUND (never UNREAD: nothing was judged about it)
const P2 = path.join(work, 'planted2'); fs.mkdirSync(path.join(P2, 'viewer'), { recursive: true });
fs.writeFileSync(path.join(P2, 'viewer', 'zz_plain.js'), "function f(db) { return db.exec('SELECT guid FROM tasks WHERE id = 1'); }   // a statement, so the tree has tables; no pset anywhere\n");
const dP2 = build(P2, 'planted2', ['viewer']), nf = dP2.ok ? (ask(dP2.out, '@pset-flow', ['ZzNobodyHoldsThis']) || []) : [];
planted++; check('PL-NOTFOUND', 'planted: a name no file holds, in a tree with no filter, is NOT FOUND (and never UNREAD)', nf.length === 1 && nf[0].Role === 'NOT FOUND', nf.map(r => r.Role).join(','));

// ── the cost: time and size, on the real tree at #4257 (budget < +10 % of `dict`) ────────────────────────────
const m = /§CODE_DICT_DATANAME app=viewer\+modeller rows=(\d+) names=(\d+) .*?gates=(\d+) .*?ms=(\d+)/.exec(dA.log);
let bytesAll = fs.statSync(dA.out).size, bytesPart = 0;
(async () => {
  try {   // the size of CF_DataName = the file with and without it (VACUUM), in the repo's own sql.js
    const SQL = await require(require(path.join(ROOT, 'witness_kit', 'paths.js')).nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(dA.out));
    db.exec('DROP TABLE CF_DataName'); db.exec('VACUUM'); bytesPart = bytesAll - db.export().length; db.close();
  } catch (e) { /* size stays 0: said below */ }
  const ms = m ? +m[4] : NaN, pctT = ms / dA.ms * 100, pctB = bytesPart / bytesAll * 100;
  say(`§CF_DATANAME_COST rows=${m ? m[1] : '?'} names=${m ? m[2] : '?'} gates=${m ? m[3] : '?'} generator_ms=${dA.ms} in_data_names_ms=${isNaN(ms) ? '?' : ms} (${pctT.toFixed(2)} % of the build) table_bytes=${bytesPart} of ${bytesAll} (${pctB.toFixed(2)} %) budget=10 %`);
  check('C1-COST', 'CF_DataName costs < 10 % of the dictionary build time and file size (measured here, viewer + modeller at #4257)', !!m && bytesPart > 0 && pctT < 10 && pctB < 10, '');
  const passed = checks.filter(c => c.ok).length, ok = passed === checks.length;
  say(`§CF_PSET_FLOW checks=${checks.length} passed=${passed} red=${red} planted=${planted} verdict=${ok ? 'PASS' : 'FAIL'}`);
  try { fs.rmSync(work, { recursive: true, force: true }); } catch (e) { /* temp */ }
  process.exit(ok ? 0 : 1);
})();
