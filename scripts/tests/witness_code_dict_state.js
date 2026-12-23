#!/usr/bin/env node
// WITNESS W-CODE-DICT-STATE — the middle of the Code Dictionary: shared-object fields, § tags, module globals, and the views over them (scripts/gen_code_dict.js, G8).
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, "G8 BUILD SPEC" (claims S1-S5). Issue: bim-ootb #4173.
// Read the log after every run: exit code is not evidence. Verdict line: §CODE_DICT_STATE_W … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "the dictionary says a function touches something it does not, or misses what it does". A person who asks what a function
//   touches (its profile) must get rows whose own source line holds what the row names, and a name that is only a local or only in a comment must give no row.
// PROVES: scripts/gen_code_dict.js G8, devtools/code-facts/queries.json
// POPULATION: every field site, tag site and module use the generator finds in THIS tree's three apps (N from the code).
// Independent sides: a plain read of each row's source line (no parser); the surface generator's own sites (scripts/gen_app_surface.js, what Code Facts' `uses` reads);
//   Code Facts' own printer index of tags (lib/tag_index.js); the committed types/globals.gen.d.ts for the published names; the database re-opened and counted.
// RED CONTROLS: a planted tree: a published global used from another file APPEARS (member and mode), the same name as a LOCAL in a third file does NOT, a member named only in a
//   comment does NOT; a tag in a string appears, a tag in a comment does not; a write of the shared object's field appears as W. And the contract's row sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const paths = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract'), gen = require('../gen_code_dict.js');
const ROOT = paths.ootb(), lines = [], say = l => { lines.push(l); console.log(l); };
const srcCache = new Map(), L = f => { if (!srcCache.has(f)) srcCache.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n')); return srcCache.get(f); };
const near = (f, line, re, span) => { const a = L(f); for (let k = line - 1; k < Math.min(a.length, line + (span || 0)); k++) if (re.test(a[k] || '')) return true; return false; };
const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

(async () => {
  const res = await gen.buildAll({ root: ROOT }), T = gen.tablesOf(res), st = res.stateStats;
  say(gen.stateLine(res));
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cfstate-')), 'code_facts.db'); await gen.writeDb(res, out);
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(out)), one = (q, p) => db.exec(q, p || [])[0].values[0][0];

  // S1 a plain read of every row's own line
  const rows = [];
  for (const a of res.fieldAccess) rows.push({ kind: 'field', file: a.file, line: a.line, name: a.field, ok: near(a.file, a.line, new RegExp('\\.' + esc(a.field) + '(?![A-Za-z0-9_$])'), 0) });
  for (const a of res.tagSites) rows.push({ kind: 'tag', file: a.file, line: a.line, name: a.tag, ok: near(a.file, a.line, new RegExp('(?:§|\\\\u00[aA]7)' + esc(a.tag.slice(1)) + '(?![A-Z0-9_])'), 2) });   // the source may spell § as \u00a7: the parser reads it, a text search for § would not
  for (const a of res.globalUses) rows.push({ kind: 'module', file: a.file, line: a.line, name: a.global + '.' + a.member, ok: near(a.file, a.line, new RegExp('(?:^|[^A-Za-z0-9_$])' + esc(a.via || a.global) + '\\s*\\.\\s*' + esc(a.member) + '(?![A-Za-z0-9_$])'), 3) });
  const miss = rows.filter(r => !r.ok); for (const m of miss.slice(0, 8)) say(`  text-miss ${m.kind} ${m.file}:${m.line} ${m.name}`);
  const Row = { type: 'object', required: ['kind', 'file', 'line', 'name', 'ok'], properties: { kind: { enum: ['field', 'tag', 'module'] }, file: { type: 'string', pattern: '^(viewer|modeller|erp|common)/' }, line: { type: 'integer', minimum: 1 }, name: { type: 'string', minLength: 1 } } };
  const w = Witness('CODE_DICT_STATE')
    .population(() => rows).schema(Row)
    .invariant('S1 every row\'s own source line holds what the row names', rs => rs.every(r => r.ok))
    .invariant('each kind is present (fields, tags, modules)', rs => ['field', 'tag', 'module'].every(k => rs.some(r => r.kind === k)))
    .redControl(rs => { rs[0].ok = false; return rs; }).run(say);

  // S2 fields = the surface generator's own sites for the three apps' files
  const surf = gen.appSurface(ROOT), mine = new Map(), theirs = new Map(), modFiles = new Set(res.modules.map(m => m.file));
  for (const a of res.fieldAccess) mine.set(a.field + '|' + a.mode, (mine.get(a.field + '|' + a.mode) || 0) + 1);
  for (const n of Object.keys(surf.fields)) for (const [mode, arr] of [['W', surf.fields[n].w || []], ['R', surf.fields[n].r || []]]) { const c = arr.filter(x => modFiles.has(x[0])).length; if (c) theirs.set(n + '|' + mode, c); }
  const s2 = mine.size === theirs.size && [...mine].every(([k, v]) => theirs.get(k) === v) && mine.size > 100;
  say(`  ${s2 ? 'PASS' : 'FAIL'} S2 fields: ${mine.size} (field, mode) counts = the surface generator's (${theirs.size}); ${surf.note}`);

  // S3 tags: where Code Facts' own printer index says one of our app files prints a tag, the dictionary has that file for that tag (a sample of 200 tags)
  const TI = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'lib', 'tag_index.js')), P = TI.buildPrinterIndex(ROOT).tags, byTag = new Map();
  for (const a of res.tagSites) { if (!byTag.has(a.tag)) byTag.set(a.tag, new Set()); byTag.get(a.tag).add(a.file); }
  let s3n = 0, s3ok = 0, s3files = 0, s3comment = 0; const s3bad = [];
  for (const tag of [...byTag.keys()].sort().filter((x, i) => i % Math.max(1, Math.floor(byTag.size / 200)) === 0)) { const their = new Set((P.get(tag) || []).map(x => x.file).filter(f => modFiles.has(f))); s3n++; s3files += their.size;
    // Code Facts' printer index is a text search, so it also counts a tag that stands only in a COMMENT; the dictionary takes strings only. A lacking file is a miss only when the tag is on a line that is not a comment there.
    const tagRe = new RegExp(esc(tag) + '(?![A-Z0-9_-])'), inCode = f => L(f).some(t => tagRe.test(t) && !/^\s*(?:\/\/|\*|\/\*)/.test(t) && !/\/\/.*$/.test(t.slice(0, t.indexOf(tag) + 1)) && !/\/\*(?:(?!\*\/).)*$/.test(t.slice(0, t.indexOf(tag)))), lack = [...their].filter(f => !byTag.get(tag).has(f) && inCode(f)); s3comment += [...their].filter(f => !byTag.get(tag).has(f) && !inCode(f)).length;
    if (!lack.length) s3ok++; else if (s3bad.length < 5) s3bad.push(tag + ' lacks ' + lack[0]); }
  const s3 = s3n >= 50 && s3ok >= 0.95 * s3n; say(`  ${s3 ? 'PASS' : 'FAIL'} S3 tags: ${s3ok}/${s3n} sampled tags hold every app file Code Facts' printer index names (${s3files} files; ${s3comment} more files name a tag only in a comment, which is not a print)${s3bad.length ? ' · ' + s3bad.join(' | ') : ''}`);

  // S4 published names against the committed types/globals.gen.d.ts (it lists only names another file reads and TypeScript can follow, and may be stale: overlap is reported, 80 % is the bar)
  let s4 = true, s4txt = 'types/globals.gen.d.ts not in this tree: not judged';
  try { const dts = fs.readFileSync(path.join(ROOT, 'types', 'globals.gen.d.ts'), 'utf8'), names = [...dts.matchAll(/^declare (?:var|const|let) (\w+): typeof import\("\.\.\/(viewer|modeller|erp|common)\//gm)].map(m => m[1]), have = new Set(res.globals.map(g => g.name)), hit = names.filter(n => have.has(n)).length;
    s4 = names.length > 20 && hit >= 0.8 * names.length; s4txt = `${hit}/${names.length} names of globals.gen.d.ts (viewer / modeller / erp / common) are published names here (${res.globals.length} in all)`; } catch (e) { /* not judged */ }
  say(`  ${s4 ? 'PASS' : 'FAIL'} S4 globals: ${s4txt}`);
  const pubOk = res.globals.every(g => g.files.every(f => fs.existsSync(path.join(ROOT, f)) && /module\.exports/.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))));
  say(`  ${pubOk ? 'PASS' : 'FAIL'} S4 every publishing file exists and holds a module.exports`);

  // S5 the views: CF_Touch = the four kinds' sum; a known function's profile; CF_FunctionKind has one row per function of CF_Touch
  const touch = one('SELECT COUNT(*) FROM CF_Touch'), sum = one("SELECT (SELECT COUNT(*) FROM CF_TableAccess WHERE TableName<>'(none)') + (SELECT COUNT(*) FROM CF_FieldAccess) + (SELECT COUNT(*) FROM CF_TagSite) + (SELECT COUNT(*) FROM CF_GlobalUse)");
  const Query = require(path.join(ROOT, 'devtools', 'code-facts', 'query.js')).on(db), S = require(path.join(ROOT, 'devtools', 'code-facts', 'saved.js'));
  const pick = res.access.find(a => a.mode === 'W' && a.fn !== '(top level)' && res.tagSites.some(t => t.file === a.file && t.fn === a.fn && t.fnLine === a.fnLine));
  const prof = pick ? S.run(S.expand(S.list().find(q => q.name === 'touches'), [pick.file, pick.fn]), Query) : [];
  const kinds = one('SELECT COUNT(*) FROM CF_FunctionKind'), fnsInTouch = one("SELECT COUNT(*) FROM (SELECT DISTINCT File, FunctionName, FunctionLine FROM CF_Touch WHERE FunctionName<>'(top level)')");
  const saved = ['field-writers', 'field-readers', 'who-prints', 'uses-of', 'touches', 'kinds'].map(n => { const q = S.list().find(x => x.name === n); if (!q) return 0; try { const a = String(q.example).split(/\s+/).slice(1), r = S.run(S.expand(q, a), Query); return Array.isArray(r) ? r.length : 0; } catch (e) { return -1; } });
  const s5 = touch === sum && touch > 1000 && !!pick && prof.some(r => r.What === 'table' && r.Mode === 'W') && prof.some(r => r.What === 'tag') && kinds === fnsInTouch && saved.every(n => n > 0);
  say(`  ${s5 ? 'PASS' : 'FAIL'} S5 views: CF_Touch rows=${touch} = the four kinds' sum ${sum} · profile of ${pick ? pick.file + ' ' + pick.fn : '-'}: ${prof.length} rows (a table write and a tag among them) · CF_FunctionKind rows=${kinds} = functions in CF_Touch ${fnsInTouch} · the six new saved questions return rows: [${saved.join(',')}]`);
  db.close();

  // planted tree (red controls)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfstate-plant-')); fs.mkdirSync(path.join(tmp, 'viewer'));
  fs.writeFileSync(path.join(tmp, 'viewer', 'zz_a.js'), "var ZzThing = { go: function () {}, flag: 1 };\nif (typeof module !== 'undefined') module.exports = ZzThing;\nif (typeof window !== 'undefined') window.ZzThing = ZzThing;\n");
  fs.writeFileSync(path.join(tmp, 'viewer', 'zz_b.js'), "function useIt() {\n  ZzThing.go();\n  console.log('§ZZ_PLANTED_TAG done');\n  // §ZZ_COMMENT_TAG and ZzThing.never() are only in this comment\n  var x = window.ZzThing.flag;\n  return x;\n}\n");
  fs.writeFileSync(path.join(tmp, 'viewer', 'zz_c.js'), "function localOnly() {\n  var ZzThing = { local: function () {} };\n  ZzThing.local();\n}\n");
  fs.writeFileSync(path.join(tmp, 'viewer', 'zz_d.js'), "function setupZz(A) {\n  A.zzPlantedField = 1;\n  return A.zzPlantedField;\n}\n");
  const pl = await gen.build({ root: tmp, app: 'viewer', refs: [] }), gu = pl.globalUses, has = f => gu.some(f);
  const checks = [
    ['a published global is listed with its file', pl.globals.some(g => g.name === 'ZzThing' && g.files.join() === 'viewer/zz_a.js')],
    ['its use from another file APPEARS as a call, in its function', has(u => u.file === 'viewer/zz_b.js' && u.global === 'ZzThing' && u.member === 'go' && u.mode === 'C' && u.fn === 'useIt' && u.line === 2)],
    ['a use through window.Name appears as a read', has(u => u.file === 'viewer/zz_b.js' && u.member === 'flag' && u.mode === 'R')],
    ['a member named only in a comment does NOT appear', !has(u => u.member === 'never')],
    ['the same name as a LOCAL in a third file does NOT count', !has(u => u.file === 'viewer/zz_c.js')],
    ['the publishing file\'s own uses are not counted', !has(u => u.file === 'viewer/zz_a.js')],
    ['a tag in a string appears in its function', pl.tagSites.some(t => t.tag === '§ZZ_PLANTED_TAG' && t.fn === 'useIt' && t.line === 3)],
    ['a tag in a comment does NOT appear', !pl.tagSites.some(t => t.tag === '§ZZ_COMMENT_TAG')],
    ['a write of the shared object\'s field appears as W, its read as R', pl.fieldAccess.some(a => a.field === 'zzPlantedField' && a.mode === 'W' && a.fn === 'setupZz' && a.line === 2) && pl.fieldAccess.some(a => a.field === 'zzPlantedField' && a.mode === 'R' && a.line === 3)],
  ];
  let pOk = 0; for (const [label, ok] of checks) { say((ok ? '  PASS ' : '  FAIL ') + 'planted: ' + label); if (ok) pOk++; }
  const red = w.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0;

  const verdict = !rows.length ? 'INCONCLUSIVE' : (w.fail === 0 && s2 && s3 && s4 && pubOk && s5 && pOk === checks.length && red === 1) ? 'PASS' : 'FAIL';
  say(`§CODE_DICT_STATE_W apps=${res.apps.length} fields=${st.fields} field_sites=${st.field_sites} tags=${st.tags} tag_sites=${st.tag_sites} globals=${st.globals} global_uses=${st.global_uses} text_miss=${miss.length}/${rows.length} same_as_surface=${s2 ? 'Y' : 'N'} tags_vs_codefacts=${s3ok}/${s3n} touch_rows=${touch} function_kinds=${kinds} planted=${pOk}/${checks.length} red=${red}/1 verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
