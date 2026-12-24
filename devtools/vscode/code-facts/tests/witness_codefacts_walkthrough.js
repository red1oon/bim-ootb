#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CODEFACTS-WALKTHROUGH (bim-compiler prompts/JASAD_ROADMAP.md letter R, R8; bim-ootb #4319). Read the log after every run: exit code is not evidence.
// Verdict lines: §WALKTHROUGH_PAGE verdict=PASS|FAIL|INCONCLUSIVE (are the steps the page's?), then §CODEFACTS_WALKTHROUGH … page_part=<that verdict> verdict=PASS|FAIL|INCONCLUSIVE.
//   The last line judges only what this repo holds, so it runs in CI, where there is no bim-compiler: page_part=INCONCLUSIVE there, said on both lines, never PASS.
// PROVES: devtools/vscode/gen_walkthrough.js R8, devtools/vscode/code-facts/package.json contributes.walkthroughs
// ISSUE THIS PROVES OR DISPROVES: "a step of the walkthrough can never be ticked, because its command does not exist", and "the walkthrough and the page say different things".
// HOW: the commands are the ones the REAL extension.js registers through the shared vscode stub, not the ones package.json lists. The page is read here a second time, by plain text
//   splits written apart from the generator.
// RED CONTROLS: a step naming a command nobody registers; a step without its text file; a page whose row was edited.
// Command: node devtools/vscode/code-facts/tests/witness_codefacts_walkthrough.js [--page <file>]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const EXT = path.resolve(__dirname, '..'), ROOT = path.resolve(EXT, '..', '..', '..'), W = require(path.join(ROOT, 'devtools', 'vscode', 'gen_walkthrough.js'));
let fail = 0, n = 0; const ck = (what, ok) => { n++; if (!ok) fail++; console.log('  ' + (ok ? 'PASS ' : 'FAIL ') + what); return !!ok; };
const pkg = JSON.parse(fs.readFileSync(path.join(EXT, 'package.json'), 'utf8')), steps = (pkg.contributes.walkthroughs || []).flatMap(w => w.steps), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_walk_'));
const { reg, restore } = require('./vscode_stub').install(ROOT);
require(path.join(EXT, 'extension.js')).activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } });
/** What is wrong with a list of steps: [] when each can be ticked, pressed and read. */
const wrong = list => list.flatMap(s => {
  const done = (s.completionEvents || []).map(e => (/^onCommand:(.+)$/.exec(e) || [])[1]), pressed = [...s.description.matchAll(/\]\(command:([\w.]+)\)/g)].map(m => m[1]), out = [];
  if (!done.length || done.some(c => !c)) out.push(s.id + ': no command completes it');
  for (const c of new Set(done.concat(pressed).filter(Boolean))) if (!reg.commands.includes(c)) out.push(s.id + ': ' + c + ' is not registered');
  if (!pressed.some(c => done.includes(c))) out.push(s.id + ': no button runs the command that ticks it');
  if (!s.media || !s.media.markdown || !fs.existsSync(path.join(EXT, s.media.markdown))) out.push(s.id + ': its text file is missing');
  return out; });
const bad = wrong(steps); bad.forEach(x => console.log('    ' + x));
const own = ck('every step (' + steps.length + ') is ticked by a command the add-on registers (' + reg.commands.length + '), has a button for it and its text', steps.length > 0 && !bad.length);
const planted = JSON.parse(JSON.stringify(steps.slice(0, 1))); if (planted[0]) { planted[0].completionEvents = ['onCommand:codeFacts.zzNobody']; }
const red1 = ck('red: a step naming a command nobody registers is refused: ' + wrong(planted).join('; '), wrong(planted).some(x => /zzNobody is not registered/.test(x)));
const noFile = JSON.parse(JSON.stringify(steps.slice(0, 1))); if (noFile[0]) noFile[0].media.markdown = 'walkthrough/none.md';
const red2 = ck('red: a step whose text file is missing is refused', wrong(noFile).some(x => /text file is missing/.test(x)));
const meta = pkg.codeFactsGenerated || {}; ck('the block says what made it and from which page (' + meta.page + ' at ' + String(meta.page_commit).slice(0, 9) + ')', /gen_walkthrough\.js/.test(meta.by || '') && meta.page === W.PAGE && /^[0-9a-f]{40}$/.test(meta.page_commit || ''));
restore();

// the page, when it is here
const pi = process.argv.indexOf('--page'), page = W.readPage({ page: pi > 0 ? process.argv[pi + 1] : null }); let part = 'INCONCLUSIVE';
if (!page.text) console.log('§WALKTHROUGH_PAGE steps=' + steps.length + ' same_as_page=not_judged verdict=INCONCLUSIVE why=' + JSON.stringify(page.why));
else {
  const read = text => text.split('\n').filter(l => l.startsWith('| ') && !Number.isNaN(parseInt(l.slice(2), 10))).map(l => { const c = l.split(' | '); return { n: c[0].slice(2).trim(), does: c[1], rest: c.slice(2).join(' | ') }; });
  const words = pkg.contributes.commands.map(c => c.title.replace('Code Facts: ', '').split(' (')[0].split(' ')), names = does => words.some(w => { for (let k = w.length; k >= 1; k--) { const t = w.slice(0, k).join(' '); if (does.includes('"' + t + '"') || does.includes('"Code Facts: ' + t + '"') || does.includes('Ship → ' + t + ';') || does.includes('Ship** → ' + t) || does.endsWith('Ship → ' + t)) return true; } return false; }) || does.startsWith('`cf dict`') || does.startsWith('`cf q @`');
  const plain = s => s.replace(/node devtools\/code-facts\/code-facts\.js/g, 'cf').replace(/\]\([^)]*\)/g, ']').replace(/\\\|/g, '|').replace(/\s+/g, ' ');
  const judge = text => { const rows = read(text), want = rows.filter(r => names(r.does)); return { want: want.map(r => r.n), same: steps.filter(s => { const r = want.find(x => 'step' + x.n === s.id); return r && plain(s.description).startsWith(plain(r.does)) && plain(fs.readFileSync(path.join(EXT, s.media.markdown), 'utf8')).includes(plain(r.rest.split(' | ')[0])); }).length }; };
  const j = judge(page.text), d = W.differs(W.wanted(page)), same = ck('the steps are the page\'s rows that name a command: page ' + j.want.join(' ') + ' · walkthrough ' + steps.map(s => s.id.slice(4)).join(' ') + ' · same text ' + j.same, j.want.join() === steps.map(s => s.id.slice(4)).join() && j.same === steps.length);
  const fresh = ck('the generator run now writes the same files (differs: ' + (d.changed.concat(d.extra).join(', ') || 'none') + ')', !d.changed.length && !d.extra.length);
  const row = page.text.split('\n').find(l => l.startsWith('| ' + j.want[0] + ' |')), edited = page.text.replace(row, () => row.replace('| ' + j.want[0] + ' | ', '| ' + j.want[0] + ' | First, ')), red3 = ck('red: a page whose row was edited is seen by both readings', judge(edited).same === steps.length - 1 && W.differs(W.wanted({ text: edited, commit: page.commit })).changed.length > 0);
  part = same && fresh && red3 ? 'PASS' : 'FAIL';
  console.log('§WALKTHROUGH_PAGE steps=' + steps.length + ' same_as_page=' + j.same + '/' + j.want.length + ' page_commit=' + (page.commit || '-').slice(0, 9) + ' verdict=' + part);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log('§CODEFACTS_WALKTHROUGH steps=' + steps.length + ' registered=' + (own ? steps.length : steps.length - new Set(bad.map(x => x.split(':')[0])).size) + '/' + steps.length + ' red=' + (red1 + red2) + '/2 checks_failed=' + fail + ' page_part=' + part + ' verdict=' + (!steps.length ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'));
process.exitCode = !steps.length ? 2 : fail ? 1 : 0;
