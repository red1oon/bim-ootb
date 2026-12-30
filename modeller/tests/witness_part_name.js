#!/usr/bin/env node
// PROVES: modeller/bom_tree.js partName reads the name and the number out of every name in every building on the disk and loses nothing
// PROVES: modeller/bom_tree_outliner.js a part's row carries its name and its whole GlobalId
/**
 * # ⚠ DO NOT REMOVE — W-PART-NAME (prompts/SPEC_REVIT_LENS.md §4e). Read the log after every run.
 * ISSUE: the tree lists a part by a piece of its code. The rule that reads its name is judged on every element_name of every building found, by what must be true of the answer, not by a second copy of the rule:
 *   N1 nothing is lost and nothing is added: the pieces of the name and of the number are the pieces of the file's text · N2 no word is said twice running · N3 no number of 5 digits is left at the end of a name
 *   N4 a name with a letter or a digit is never "(no name)", one without always is · N5 the forms read by hand from the files · N6 the rows of the tree
 * INCONCLUSIVE when no building is on the disk. NAME_BREAK=1 (red control): the number is left on.
 */
'use strict';
const cp = require('child_process'), fs = require('fs'), path = require('path');
const T = require('../bom_tree.js'), O = require('../bom_tree_outliner.js'), real = T.partName;
const partName = process.env.NAME_BREAK ? n => ({ family: '', type: '', id: null, label: String(n) }) : real;
let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : fail++; console.log('  ' + (c ? '✅ ' : '❌ ') + n + '  ' + (x || '')); };
const dir = process.env.BUILDINGS || path.join(process.env.HOME, 'bim-ootb', 'buildings');
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /_extracted\.db$/.test(f) && fs.statSync(path.join(dir, f)).size > 4096) : [];
const words = s => s.split(/[:,\s]+/).filter(Boolean), set = a => [...new Set(a)].sort().join('\u0001'), bad = { N1: [], N2: [], N3: [], N4: [] }; let names = 0, parts = 0;
for (const f of files) {
  let rows; try { rows = JSON.parse(cp.execFileSync('sqlite3', ['-readonly', '-json', path.join(dir, f), 'SELECT element_name n, count(*) c FROM elements_meta GROUP BY element_name'], { encoding: 'utf8', maxBuffer: 1 << 30 }) || '[]'); } catch (e) { console.log('  §SKIP ' + f + ' ' + String(e.message).split('\n')[1]); continue; }
  rows.forEach(r => { names++; parts += r.c; const n = r.n == null ? '' : String(r.n), p = partName(r.n), says = /[\p{L}\p{N}]/u.test(n), put = (k, x) => { if (bad[k].length < 4) bad[k].push(f + ' ' + JSON.stringify(n) + ' → ' + JSON.stringify(x)); };
    if (says !== !!p.label) put('N4', p.label); if (!says) return;
    if (set(words(n)) !== set(words(p.label).concat(p.id ? words(p.id) : []))) put('N1', p);
    const q = p.label.split(': '); if (q.some((x, i) => x === q[i - 1])) put('N2', p.label);
    if (/:\s*\d{5,}$/.test(p.label)) put('N3', p.label); });
  console.log('  §PART_NAME ' + f + ' names=' + rows.length + ' e.g. ' + rows.slice(-1).map(r => JSON.stringify(r.n) + ' → ' + JSON.stringify(partName(r.n).label))[0]);
}
if (!names) { console.log('§W-PART-NAME names=0 VACUOUS verdict=INCONCLUSIVE'); process.exit(2); }
ok('N1 nothing lost, nothing added', !bad.N1.length, names + ' names of ' + parts + ' parts ' + bad.N1.join(' | ')); ok('N2 no word twice running', !bad.N2.length, bad.N2.join(' | '));
ok('N3 no number left on', !bad.N3.length, bad.N3.join(' | ')); ok('N4 "(no name)" only where the file has none', !bad.N4.length, bad.N4.join(' | '));
[['Basic Wall:Interior - Partition (92mm Stud):138584', 'Basic Wall: Interior - Partition (92mm Stud)', '138584'], ['M_Single-Flush:1250mm x 2010mm:1250mm x 2010mm:146596', 'M_Single-Flush: 1250mm x 2010mm', '146596'],
  ['Stair:Residential - 200mm Max Riser 250mm Tread:151086:1', 'Stair: Residential - 200mm Max Riser 250mm Tread', '151086:1'], ['Assembled Stair:Stair:910497 Run 1', 'Assembled Stair: Stair, Run 1', '910497'],
  ['Curtain Wall:Storefront:407', 'Curtain Wall: Storefront', '407'], ['Pipe Types:300', 'Pipe Types: 300', null], ['Living Room', 'Living Room', null], ['-', '', null], [null, '', null]]
  .forEach(([n, l, i]) => { const p = partName(n); ok('N5 ' + JSON.stringify(n), p.label === l && p.id === i, JSON.stringify([p.label, p.id])); });
const seed = T.seedTree([{ guid: '3bXiCStxP6Fgxdej$yc5T8', storey: 'L1', disc: 'ARC', cls: 'IfcWall', name: 'Basic Wall:Brick:138584' }, { guid: '1qLFz3eN1Anw3p2RKHqagQ', storey: 'L1', disc: 'ARC', cls: 'IfcWall', name: null }], { building: 'B' });
const out = []; (function walk(ns) { ns.forEach(n => n.kind === 'element' ? out.push(n) : walk(n.children)); })(O.treeNodes(O.foldReparents(seed, [])));
ok('N6 a row: name, number, whole GlobalId; no name says so', out.length === 2 && out.some(n => n.label === 'Basic Wall: Brick' && n.sub === '#138584' && n.guid === '3bXiCStxP6Fgxdej$yc5T8') && out.some(n => n.label === '(no name)' && n.sub === '1qLFz3eN1A…'), JSON.stringify(out.map(n => [n.label, n.sub])));
console.log('§W-PART-NAME files=' + files.length + ' names=' + names + ' pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : 'PASS')); process.exit(fail ? 1 : 0);
