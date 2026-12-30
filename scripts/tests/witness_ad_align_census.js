#!/usr/bin/env node
// WITNESS W-AD-ALIGN-CENSUS: the Code Dictionary's count of table names written into the ERP's window engine is the engine files' count.
// Spec: bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §AD-ALIGN SPEC, rows J1-J3 (JASAD roadmap letter X).
// Read the log after every run: exit code is not evidence. Verdict line: §AD_ALIGN_CENSUS … verdict=PASS|FAIL|INCONCLUSIVE.
// USE: node scripts/tests/witness_ad_align_census.js [--root <tree>]
//
// ISSUE THIS PROVES OR DISPROVES: "a branch on a table name can enter the window engine without the dictionary seeing it (or the dictionary counts what is not one)".
// PROVES: scripts/lib/engine_literals.js
// PROVES: scripts/gen_code_dict.js §AD-ALIGN J2
//
// POPULATION: every file <erp>/modules.json declares layer engine (a page: its inline scripts).
// Independent side: this file's own pass, no parser: scripts/lib/js_scan.js blanks comments (and string bodies, to know what is inside a string), then patterns for a
//   comparison, a `case`, a [ … ] and a { … } with 2+ names. The table names are the same list (the started kernel's AD_Table), asked once.
// PLANTED (in memory, never the tree): a compare in an engine file raises uncited by 1; in a model file nothing; with // OURS: it is ours, not uncited; with // LEGACY:
//   it is legacy_hardcode; a name in a comment or in a SQL string is no row. RED: a reader that skips inline scripts counts less than the dictionary.
// INCONCLUSIVE, never PASS: no file declares layer engine, no table name, or the two sides are both empty.
'use strict';
const fs = require('fs'), path = require('path');
const paths = require('../../witness_kit/paths.js'), gen = require('../gen_code_dict.js'), EL = require('../lib/engine_literals.js'), ERP = require('../lib/erp_schema.js');
const scan = require('../lib/js_scan.js').scan;
const ri = process.argv.indexOf('--root'), ROOT = path.resolve(ri > 0 ? process.argv[ri + 1] : paths.ootb());
const say = l => console.log(l), LINE = o => '§AD_ALIGN_CENSUS ' + Object.entries(o).map(([k, v]) => k + '=' + v).join(' ');
const CENSUS_FILES = ['idempiere.html', 'crud_overlay.js', 'ad_ui.js', 'ad_toolbar.js', 'ad_find.js', 'desktop_frame.js', 'ad_process.js', 'ad_lens.js', 'ad_data.js', 'ad_parser.js', 'ad_access.js', 'ad_docfsm.js', 'ad_recent.js'];   // the spec's hand census, for the explanation only

/** The second read of one file: [{ line, table, shape }]. */
function second(file, src, T) {
  const out = [], Q = `(['"\`])(\\w+)\\`, parts = [];
  if (file.endsWith('.html')) { const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi; let m; while ((m = re.exec(src))) if (!/\bsrc\s*=/.test(m[1]) && !/json|importmap/.test(m[1])) parts.push({ code: m[2], line0: src.slice(0, m.index + m[0].indexOf('>') + 1).split('\n').length - 1 }); }
  else parts.push({ code: src, line0: 0 });
  for (const p of parts) {
    const { code, mask } = scan(p.code), lineAt = i => p.line0 + p.code.slice(0, i).split('\n').length, has = n => T.has(n.toLowerCase());
    const real = i => mask[i] === p.code[i] && mask[i] !== ' ';   // the character at i is code, not the inside of a string or a comment
    const push = (i, table, shape) => out.push({ line: lineAt(i), table, shape });
    let m; const a = new RegExp('(===|!==|==|!=)\\s*' + Q + '2', 'g'), b = new RegExp(Q + '1\\s*(===|!==|==|!=)', 'g'), c = new RegExp('\\bcase\\s+' + Q + '1\\s*:', 'g');
    while ((m = a.exec(code))) if (real(m.index) && has(m[3])) push(m.index + m[0].indexOf(m[2], m[1].length), m[3], m[1]);
    while ((m = b.exec(code))) if (real(m.index + m[0].length - 1) && has(m[2])) push(m.index, m[2], m[3]);
    while ((m = c.exec(code))) if (real(m.index) && has(m[2])) push(m.index + m[0].indexOf(m[1]), m[2], 'case');
    // [ … ] and { … }: matched on the mask (strings blanked), split into their own top-level members
    const open = [];
    for (let i = 0; i < mask.length; i++) {
      const ch = mask[i];
      if (ch === '[' || ch === '{' || ch === '(') open.push({ ch, at: i, cuts: [i] });
      else if (ch === ',' && open.length) open[open.length - 1].cuts.push(i);
      else if ((ch === ']' || ch === '}' || ch === ')') && open.length) {
        const g = open.pop(); if (g.ch === '(') continue; g.cuts.push(i);
        const members = g.cuts.slice(1).map((end, k) => ({ from: g.cuts[k] + 1, text: code.slice(g.cuts[k] + 1, end) }));
        const hit = members.map(x => { const r = g.ch === '[' ? /^\s*(['"`])(\w+)\1\s*$/.exec(x.text) : /^\s*(?:(['"`]?)(\w+)\1)\s*:/.exec(x.text); return r && has(r[2]) ? { at: x.from + x.text.indexOf(r[2]), name: r[2] } : null; }).filter(Boolean);
        if (hit.length > 1) hit.forEach(h => push(h.at, h.name, g.ch === '[' ? 'array' : 'object-key'));
      }
    }
  }
  return out.map(x => Object.assign(x, { file }));
}
const key = x => x.file + ':' + x.line + ' ' + x.table.toLowerCase();
const diff = (a, b) => { const left = new Map(); for (const x of b) left.set(key(x), (left.get(key(x)) || 0) + 1); return a.filter(x => { const n = left.get(key(x)) || 0; if (n) left.set(key(x), n - 1); return !n; }); };
const by = (rows, f) => { const m = {}; for (const r of rows) m[f(r)] = (m[f(r)] || 0) + 1; return m; };
const show = o => Object.entries(o).map(([k, v]) => k + ':' + v).join(',') || '-';

(async () => {
  const done = (o, code) => { say(LINE(o)); process.exit(code); };
  const names = (await ERP.rows(ROOT)).adTables, T = new Set(names.map(n => n.toLowerCase()));
  const res = await gen.buildAll({ root: ROOT, apps: ['erp'], log: () => {} }), rows = gen.tablesOf(res).CF_EngineLiteral, e = res.engine;
  say('  ' + EL.line(e));
  if (e.why || !e.files.length || !T.size) done({ engine_files: e.files.length, literals: 'NOT_JUDGED', verdict: 'INCONCLUSIVE' }, 1);
  const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), M = JSON.parse(read('erp/modules.json'));
  const other = e.files.flatMap(f => second(f, read(f), T)), dict = rows.map(r => ({ file: r.File, line: r.Line, table: r.TableName, shape: r.Shape, cls: r.Class }));
  const onlyDict = diff(dict, other), onlyOther = diff(other, dict);
  onlyDict.forEach(x => say('  ONLY_DICTIONARY ' + key(x) + ' ' + x.shape)); onlyOther.forEach(x => say('  ONLY_SECOND_READ ' + key(x) + ' ' + x.shape));
  const same = !onlyDict.length && !onlyOther.length;
  // the classes, read again from the raw line
  const lines = new Map(), rawLine = x => { if (!lines.has(x.file)) lines.set(x.file, read(x.file).split('\n')); return lines.get(x.file)[x.line - 1] || ''; };
  const cls2 = by(other, x => /\/\/.*\bLEGACY:\s*\w+\.java:\d+/.test(rawLine(x)) ? 'legacy_hardcode' : /\/\/.*\bOURS:\s*\S/.test(rawLine(x)) ? 'ours' : 'uncited'), cls1 = by(dict, x => x.cls);
  const clsSame = EL.CLASSES.every(c => (cls1[c] || 0) === (cls2[c] || 0));
  // every row's line holds its table name
  const astray = dict.filter(x => !rawLine(x).includes(x.table));
  dict.forEach(x => say('  ROW ' + x.file + ':' + x.line + ' ' + x.table + ' ' + x.shape + ' ' + x.cls));
  // the difference from the spec's hand census (30 comparisons + 4 lists, another commit): by file, comparisons apart from list members
  const CMP = new Set(['===', '!==', '==', '!=', 'case']), inCensus = f => CENSUS_FILES.includes(path.basename(f));
  for (const f of e.files) { const d = dict.filter(x => x.file === f); if (d.length) say('  FILE ' + f + ' comparisons=' + d.filter(x => CMP.has(x.shape)).length + ' list_members=' + d.filter(x => !CMP.has(x.shape)).length + ' in_hand_census=' + (inCensus(f) ? 'Y' : 'N')); }

  // planted, in memory
  const eng = 'erp/ad_ui.js', model = e.files.length && Object.keys(M.modules).find(f => M.modules[f].layer === 'model' && f.endsWith('.js'));
  const plant = (file, text) => { const r = EL.read({ manifest: M, tables: T, readFile: f => f === file ? read(f) + text : read(f) }); if (r.errors.length) throw new Error('a planted file does not parse: ' + r.errors[0]); return { total: r.rows.length, c: by(r.rows, x => x.cls) }; };
  const base = plant(null, ''), d = (p, c) => (p.c[c] || 0) - (base.c[c] || 0), fn = body => '\nfunction _zz(t) { ' + body + '\n}\n';
  const P = [], check = (ok, label) => { say((ok ? '  PASS ' : '  FAIL ') + label); P.push(ok); };
  const p1 = plant(eng, fn("return t === 'c_order';")); check(e.files.includes(eng) && d(p1, 'uncited') === 1 && p1.total - base.total === 1, 'planted compare in an engine file (' + eng + '): uncited +' + d(p1, 'uncited'));
  const p2 = plant(model, fn("return t === 'c_order';")); check(!!model && !e.files.includes(model) && p2.total === base.total, 'the same in a model file (' + model + '): rows +' + (p2.total - base.total));
  const p3 = plant(eng, fn("return t === 'c_order';   // OURS: test")); check(d(p3, 'ours') === 1 && d(p3, 'uncited') === 0, 'with // OURS: test: ours +' + d(p3, 'ours') + ' uncited +' + d(p3, 'uncited'));
  const p4 = plant(eng, fn("return t === 'c_order';   // LEGACY: GridTab.java:2113")); check(d(p4, 'legacy_hardcode') === 1 && d(p4, 'uncited') === 0, 'with // LEGACY: legacy_hardcode +' + d(p4, 'legacy_hardcode'));
  const p5 = plant(eng, fn("// t === 'c_order'\n var s = \"SELECT 1 FROM x WHERE a='c_order' AND t === 'c_order'\"; return s;")); check(p5.total === base.total, 'a table name in a comment and in a SQL string: rows +' + (p5.total - base.total));
  const page = 'erp/idempiere.html', src = read(page), at = src.indexOf('</script>', src.lastIndexOf('<script>'));
  const planted = src.slice(0, at) + "\nif (window._zz === 'c_order') {}\n" + src.slice(at), want = planted.slice(0, planted.indexOf("window._zz")).split('\n').length;
  const p6 = EL.read({ manifest: M, tables: T, readFile: f => f === page ? planted : read(f) }).rows.filter(r => r.file === page && r.line === want);
  check(p6.length === 1, 'planted in an inline script of ' + page + ': a row at line ' + want + ' (the line in the .html)');
  // red: a reader that skips inline scripts
  const noPage = EL.read({ manifest: Object.assign({}, M, { inline: {} }), tables: T, readFile: read }).rows, cmpHand = noPage.filter(x => CMP.has(x.shape) && inCensus(x.file)).length;
  const red = noPage.length < dict.length ? 1 : 0;
  say('  ' + (red ? 'PASS' : 'FAIL') + ' red: a reader that skips inline scripts counts ' + noPage.length + ' of ' + dict.length + ' (comparisons in the hand census\'s files: ' + cmpHand + ')');
  // vacuity: an empty engine set is not a zero
  const empty = EL.line({ files: [], rows: [], lists: 0, undeclared: 1, why: 'planted: no engine file' }); check(/engine_table_literals=NOT_JUDGED/.test(empty), 'an empty engine set prints no number');

  const judged = dict.length > 0 && other.length > 0;
  const ok = same && clsSame && !astray.length && P.every(Boolean) && red === 1;
  done({ engine_files: e.files.length, literals: dict.length, by_file: show(by(dict, x => path.basename(x.file))), lists: e.lists, same_as_second_read: same && clsSame ? 'Y' : 'N(only_dictionary=' + onlyDict.length + ',only_second=' + onlyOther.length + ')',
    classes: show(cls1), planted: P.filter(Boolean).length + '/' + P.length, red: red + '/1', layer_undeclared: e.undeclared, verdict: !judged ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL' }, judged && ok ? 0 : 1);
})().catch(err => { say('§AD_ALIGN_CENSUS verdict=INCONCLUSIVE why=' + JSON.stringify(String(err && err.stack || err))); process.exit(1); });
