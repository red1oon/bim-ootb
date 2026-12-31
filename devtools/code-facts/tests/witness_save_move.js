#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-SAVE-MOVE (bim-compiler prompts/JASAD_ROADMAP.md AA1). Read the log after every run: exit code is not evidence.
// Verdict line: §SAVE_MOVE_W pass= fail= verdict=PASS|FAIL.
// PROVES: devtools/vscode/code-facts/lib/save_move.js callFor and the editor commands
// ISSUE THIS PROVES OR DISPROVES: the editor writes the new call itself; a call that differs from the old statement, or from what a person wrote for the same
//   move, would change what is saved.
// POPULATION: N = every frozen (moved) row of common/tests/dict_save_sites.json. INDEPENDENT SIDE: the tree's own DictSave call of that row (hand-written
//   by the lane when it moved it), read by dict_save_freeze.js engineCalls; a row whose shape is not provable is counted refused, never guessed.
// RED CONTROLS: R1 a value written inside the SQL is refused · R2 columns and values that do not match are refused · R3 write() with no kept row edits nothing.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), SM = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'lib', 'save_move.js'));
const FZ = require(path.join(ROOT, 'scripts', 'dict_save_freeze.js')), DictSave = require(path.join(ROOT, 'common', 'dict_save.js'));
let pass = 0, fail = 0; const chk = (n, c, d) => { if (c) pass++; else fail++; console.log('§SAVE_MOVE_W ' + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + d); };
(async () => {
  const doc = JSON.parse(fs.readFileSync(path.join(ROOT, FZ.FILE), 'utf8')), files = [...new Set(doc.sites.map(r => r.file))];
  const calls = new Map(files.map(f => [f, fs.existsSync(path.join(ROOT, f)) ? FZ.engineCalls(fs.readFileSync(path.join(ROOT, f), 'utf8')) : []])), pair = FZ.pairUp(doc.sites, calls, []);
  const sq = a => JSON.stringify(a.map(x => String(x).replace(/\s+/g, ''))), byKeys = (keys, vals) => sq(keys.map((k, i) => k + '=' + vals[i]).sort());
  let built = 0, refused = [], same = 0, differ = [];
  for (const r of doc.sites) {
    const c = SM.callFor(r, DictSave); if (c.why) { refused.push(r.file + ':' + r.line + ' ' + c.why); continue; } built++;
    const read = FZ.engineCalls('function f(){ ' + c.text('db') + '; }')[0], theirs = pair.calls.get(r);
    const mine = read && read.verb === r.verb && byKeys(read.cols.concat(read.where), read.args) === byKeys(c.cols.concat(c.where), r.args);
    const person = theirs && theirs.verb === read.verb && String(theirs.table).toLowerCase() === String(read.table).toLowerCase() && byKeys(theirs.cols.concat(theirs.where), theirs.args) === byKeys(read.cols.concat(read.where), read.args);
    if (mine && person) same++; else differ.push(r.file + ':' + r.line);
  }
  chk('V1 every call built from a kept statement reads back as that statement', built > 30 && built + refused.length === doc.sites.length && !differ.length, 'rows=' + doc.sites.length + ' built=' + built + ' refused=' + refused.length + ' same_as_the_hand_written_move=' + same + '/' + built);
  chk('V2 the calls built are the calls a person wrote for the same move (the rows that differ are named)', same + differ.length === built, 'same=' + same + ' differ=' + differ.length + ' ' + differ.slice(0, 5).join(' '));
  console.log('§SAVE_MOVE_W refused: ' + (refused.slice(0, 6).join(' ; ') || 'none'));
  const bad = SM.callFor({ via: 'run', sql: "UPDATE t SET a='x' WHERE id=?", args: ['id'], verb: 'update' }, DictSave), short = SM.callFor({ via: 'run', sql: 'UPDATE t SET a=?,b=? WHERE id=?', args: ['a', 'id'], verb: 'update' }, DictSave);
  chk('R1 RED a value written inside the SQL is refused', !!bad.why && !bad.text, bad.why || 'built!');
  chk('R2 RED columns and values that do not match are refused', /3 columns but 2 values/.test(short.why || ''), short.why || 'built!');
  const edits = [], vs = { window: { activeTextEditor: { selection: { active: { line: 0 } }, document: { uri: { fsPath: path.join(ROOT, 'viewer', 'zz_not_there.js') }, getText: () => "function f(d){ d.run('UPDATE t SET a=? WHERE id=?', [a, id]); }" }, edit: f => { edits.push(1); return true; } }, showWarningMessage: () => {}, showInformationMessage: () => {} } };
  const w = await SM.write(vs, { appendLine() {} }, ROOT);
  chk('R3 RED write() with no kept statement for the line edits nothing', w.ok === false && /not kept yet/.test(w.why) && !edits.length, w.why);
  const p = SM.readProof("  FAIL a hand-written row save is left beside a moved one: viewer/a.js:180 UPDATE x SET y=?\nmoved_proved=3/3\ntext_same=3/3\nverdict=FAIL\n");
  chk('V3 the save test\'s answer is read from its own lines', p.verdict === 'FAIL' && p.moved === '3/3' && p.fails.length === 1 && p.fails[0].file === 'viewer/a.js' && p.fails[0].line === 180 && p.fails[0].left, JSON.stringify(p));
})().catch(e => { chk('ERROR', false, String(e.stack).slice(0, 600)); }).then(() => { console.log('§SAVE_MOVE_W pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE')); process.exit(fail ? 1 : 0); });
