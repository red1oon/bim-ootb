#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS §CODEFACTS_ACTIVATE (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §F.4 "Glue check",
// issue #2920). Read the log after every run: exit code is not evidence.
// PROVES: devtools/vscode/code-facts/extension.js activate
// ISSUE THIS PROVES OR DISPROVES: "the pure modules are right but the extension never wires them into VS Code" —
//   activate() must register exactly 2 definition providers and 5 hover providers for `javascript` (F-19 added one of each, §F.28), and those
//   providers, called the way VS Code calls them on a document, must give the answers the pure modules give.
// HOW: a fixture-side stub of the few `vscode` calls extension.js uses (no VS Code, no npm). The workspace folder
//   is this real checkout, so the providers read the real internal/APP_SURFACE.md and the real specs.
// RED CONTROLS: a made-up field and a plain word give no definition and no hover; a phantom gives a hover, no jump.
// Not proven here: how VS Code itself draws the hover or follows its links (the stub is not VS Code).
// Command: node devtools/vscode/code-facts/tests/witness_codefacts_activate.js
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const EXT = path.resolve(__dirname, '..');
const { reg, restore } = require('./vscode_stub').install(ROOT);   // the shared stub (§F.25); was inline here

let fail = 0;
function check(label, cond) { console.log('  ' + (cond ? 'PASS ' : 'FAIL ') + label); if (!cond) fail++; }
// O6: how many times the add-on's source calls <name>( as a statement of activate() itself ("direct": it runs at activation), and inside a nested function
// ("late": it runs on a later event). Read with the parser, apart from the stub's own counter; null when no parser is installed (then nothing is judged).
function callSites(name) {
  let espree; try { espree = require(require(path.join(ROOT, 'witness_kit', 'paths.js')).nodeModule('espree')); } catch (e) { return null; }
  const ast = espree.parse(fs.readFileSync(path.join(EXT, 'extension.js'), 'utf8'), { ecmaVersion: 'latest', sourceType: 'script' });
  const act = ast.body.find(n => n.type === 'FunctionDeclaration' && n.id.name === 'activate'), out = { direct: 0, late: 0 };
  (function walk(n, depth) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === name) depth ? out.late++ : out.direct++;
    const d = /Function/.test(n.type) && n !== act ? depth + 1 : depth;
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(c => walk(c, d)); else if (v && typeof v.type === 'string') walk(v, d); }
  })(act, 0);
  return out;
}
let inconclusive = 0;

const ext = require(path.join(EXT, 'extension.js'));
const os = require('os');
const STORE = fs.mkdtempSync(path.join(os.tmpdir(), 'code-facts-activate-'));
const context = { subscriptions: [], extensionPath: EXT, storageUri: { fsPath: STORE } };
const api = ext.activate(context);
const committedFile = api.indexFile();

const isJs = r => r.sel && r.sel.language === 'javascript';
const nDef = reg.definition.filter(isJs).length, nHover = reg.hover.filter(isJs).length;
check('activate() registered 2 definition providers for javascript (n=' + nDef + '; APP field + F-19 catalog, §F.28)', nDef === 2 && reg.definition.length === 2);
check('activate() registered 5 hover providers for javascript (n=' + nHover + '; APP field + F-19 catalog + §TAG, §F.28 + the Code Dictionary table hover, PART G G7 + the legacy-citation hover, JASAD R6)', nHover === 5 && reg.hover.length === 5);

// Call the providers the way VS Code does. The sample lines are assembled from pieces so this file adds no
// field to the real index (scripts/gen_app_surface.js reads string literals too).
const S = require(path.join(EXT, 'lib', 'app_surface_index.js'));
const index = S.loadSurface(ROOT);
const names = Array.from(index.fields.keys()).sort();
const defName = names.find(n => S.resolve(index, n).kind === 'definition');
const phName = names.find(n => index.fields.get(n).phantom);
const G = 'AP' + 'P', DOT = '.';
function doc(line) { return { uri: { fsPath: path.join(ROOT, 'viewer', 'zz_activate_probe.js'), scheme: 'file' }, lineAt() { return { text: line }; }, getText() { return line; } }; }   // a real document always has a uri (G13 reads it)
const at = (line, word) => ({ line: 0, character: line.indexOf(word) + 1 });
const hovers = (d, pos) => reg.hover.map(h => h.p.provideHover(d, pos)).filter(Boolean);
const define = (d, pos) => reg.definition[0].p.provideDefinition(d, pos);

const want = S.resolve(index, defName);
const l1 = '  var v = ' + G + DOT + defName + ';';
const d1 = define(doc(l1), at(l1, defName));
check('F12 on a written field (' + defName + ') → ' + want.file + ':' + want.line,
  !!d1 && d1.uri.fsPath === path.join(ROOT, want.file) && d1.position.line === want.line - 1
  && S.lineHasField(fs.readFileSync(d1.uri.fsPath, 'utf8').split('\n')[d1.position.line], defName));
const h1 = hovers(doc(l1), at(l1, defName));
check('hover on it → one hover, "written at", with a link to that line',
  h1.length === 1 && /written at \[/.test(h1[0].contents.value) && h1[0].contents.value.includes('#L' + want.line));

const l2 = '  if (' + G + DOT + phName + ') {}';
const h2 = hovers(doc(l2), at(l2, phName));
check('phantom (' + phName + ') → hover says PHANTOM, F12 gives nothing',
  define(doc(l2), at(l2, phName)) == null && h2.length === 1 && /PHANTOM — read, never written/.test(h2[0].contents.value));

const l3 = '  var v = ' + G + DOT + 'zzNotAField__ + plainWord;';
check('red control: made-up field → no definition, no hover',
  define(doc(l3), at(l3, 'zzNotAField__')) == null && hovers(doc(l3), at(l3, 'zzNotAField__')).length === 0);
check('red control: a plain word → no definition, no hover',
  define(doc(l3), at(l3, 'plainWord')) == null && hovers(doc(l3), at(l3, 'plainWord')).length === 0);

const SEC = '§';
const l4 = "  console.log('" + SEC + "HOSTED_BEFORE_HOST n=' + n);";
const h4 = hovers(doc(l4), at(l4, 'HOSTED'));
check(SEC + 'TAG hover → one hover naming the tag, with printers from this repo',
  h4.length === 1 && h4[0].contents.value.startsWith('**' + SEC + 'HOSTED_BEFORE_HOST**') && /printed by:/.test(h4[0].contents.value));
// a per-run suffix: the bare name is quoted in a spec file (bim-compiler CODE_ARCHITECTURE_DESIGN.md), so it stopped being made-up
const l5 = "  console.log('" + SEC + 'ZZ_NOT_A_TAG_' + Date.now().toString(36).toUpperCase() + "');";
const h5 = hovers(doc(l5), at(l5, 'ZZ_NOT'));
check('made-up ' + SEC + 'TAG → hover says "no spec found" (never silent)', h5.length === 1 && /no spec found/.test(h5[0].contents.value));
// One-click bump (F-6): the provider offers its two actions for Code Facts' own warning only, each bound to the registered command
{
  const offers = a => { try { return a.p.provideCodeActions({ uri: { scheme: 'file', fsPath: path.join(ROOT, 'viewer', 'scene.js') } }, null, { diagnostics: [{ code: 'code-facts.bump' }] }) || []; } catch (e) { return []; } };
  const ap = (reg.actions || []).find(a => offers(a).length);   // found by what it answers, not by its position
  const actSites = callSites('registerCodeActionsProvider');
  const some = path.join(ROOT, 'viewer', 'scene.js');
  const adoc = { uri: { scheme: 'file', fsPath: some } };
  const mine = ap ? ap.p.provideCodeActions(adoc, null, { diagnostics: [{ code: 'code-facts.bump' }] }) : [];
  const other = ap ? ap.p.provideCodeActions(adoc, null, { diagnostics: [{ code: 'no-undef' }] }) : ['x'];
  check('quick fix: 2 actions for Code Facts\'s own warning (' + mine.map(a => a.title.slice(0, 28)).join(' | ') + '), write then dry run, both bound to codeFacts.bumpThisFile with the file',
    !!reg.diags['code-facts-bump'] && reg.diags['code-facts-bump'].name === 'code-facts-bump' && mine.length === 2 && mine.every(a => a.command.command === 'codeFacts.bumpThisFile' && a.command.arguments[0] === 'viewer/scene.js') &&
    mine[0].command.arguments[1] === true && mine[1].command.arguments[1] === false && mine[0].isPreferred === true);
  check('red control: another tool\'s warning gets no Code Facts action', other.length === 0);
  if (!actSites) { inconclusive++; console.log('  INCONCLUSIVE code-action providers: no parser installed, the count was not judged'); }
  else check('code-action providers: the stub saw ' + (reg.actions || []).length + ', the source registers ' + actSites.direct + ' at activation (' + actSites.late + ' later)', (reg.actions || []).length === actSites.direct && actSites.direct >= 1);
  // on this checkout as it is, saving a file must not raise the warning unless the rule says so: compare with the lib's own answer
  const Sh = require(path.join(EXT, 'lib', 'ship.js'));
  reg.onSave(adoc);
  const flagged = reg.diags['code-facts-bump'].m.has(some) && reg.diags['code-facts-bump'].m.get(some).length === 1;
  check('on save the warning is set exactly when the lib\'s rule says so (flagged=' + flagged + ')', flagged === !!Sh.needsBump(ROOT, 'viewer/scene.js'));
}
check('2 reference providers registered for javascript (Find All References: a shared-object field, §F.19; a Code Dictionary table, PART G G7)', (reg.refs || []).length === 2 && reg.refs.every(r => r.sel.language === 'javascript'));
check('commands registered: ' + reg.commands.join(', '), require('../package.json').contributes.commands.every(c => reg.commands.includes(c.command)) /* every command the add-on declares is registered (was a fixed count of 15, stale since PART G) */ && ['codeFacts.askSaved', 'codeFacts.whoTouchesTable', 'codeFacts.dictBuild'].every(c => reg.commands.includes(c)) /* PART G G7 */ && reg.commands.includes('codeFacts.bumpButton') /* §F.34 */ && reg.commands.includes('codeFacts.heapImpact') /* §F.31 */ && reg.commands.includes('codeFacts.shipDeploy') && reg.commands.includes('codeFacts.newWitnessForFile') && reg.commands.includes('codeFacts.bumpThisFile') && reg.commands.includes('codeFacts.contextForFile') && ['codeFacts.shipRunLocal', 'codeFacts.shipCheck', 'codeFacts.shipFetchBack'].every(c => reg.commands.includes(c)) && reg.commands.includes('codeFacts.costIfDeployed') && reg.commands.includes('codeFacts.openLogLine'));
{ const sv = callSites('onDidSaveTextDocument');   // was a fixed count of 5, stale since letter I
  if (!sv) { inconclusive++; console.log('  INCONCLUSIVE save listeners: no parser installed, the count was not judged'); }
  else check('save listeners: the stub saw ' + reg.saves + ', the source registers ' + sv.direct + ' at activation (' + sv.late + ' later, on an event)', reg.saves === sv.direct && sv.direct >= 1); }
// Run and ship (§F.12c): the side-bar list and the Check step, through the registered wiring, on this real checkout
{
  const items = reg.tree ? reg.tree.p.getChildren().map(s => reg.tree.p.getTreeItem(s)) : [];
  check('the "Run & Ship" list has 6 steps (5 = Deploy main now, §F.29; 3m = memory, §F.31), each bound to a registered command (' + items.map(i => i.label).join(' | ') + ')',
    reg.tree && reg.tree.id === 'codeFactsRunShip' && items.length === 6 && items.every(i => reg.commands.includes(i.command.command)));
  const chk = api.shipCheck();
  check('Check prints its three steps and a verdict (' + (chk[chk.length - 1] || '').slice(0, 60) + ')',
    chk.some(l => l.startsWith(SEC + 'SHIP_SYNTAX')) && chk.some(l => l.startsWith(SEC + 'SHIP_AUDIT verdict=PASS')) && /SHIP_CHECK verdict=(PASS|FAIL)/.test(chk[chk.length - 1]));
}
// Values beside the code (§F.12b), through the registered CodeLens provider, on this real checkout: a log is stamped by the
// repo's own stamper at the current commit, so a tag printed by an unchanged file must get a lens, and an unstamped copy must not.
check('1 CodeLens provider registered for javascript', (reg.lens || []).length === 1 && reg.lens[0].sel.language === 'javascript');
{
  const T2 = require(path.join(EXT, 'lib', 'tag_index.js'));
  const pr = (T2.buildPrinterIndex(ROOT).tags.get(SEC + 'HOSTED_BEFORE_HOST') || []).find(x => x.rank === 0);
  const text = fs.readFileSync(pr.abs, 'utf8');
  const lensDoc = { uri: { fsPath: pr.abs }, getText() { return text; }, lineAt(i) { return { text: text.split('\n')[i] }; } };
  const tagHover = () => { const t = text.split('\n')[pr.line - 1]; return reg.hover.map(h => h.p.provideHover(lensDoc, { line: pr.line - 1, character: t.indexOf(SEC + 'HOSTED') + 2 })).filter(Boolean).map(h => h.contents.value).join('\n'); };
  const logsDir = path.join(ROOT, 'logs'), probe = path.join(logsDir, 'codefacts_activate_lens_probe.log');
  const cp2 = require('child_process');
  const dirtyN = cp2.spawnSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n').filter(Boolean).length;
  const fileClean = dirtyN <= 10 && cp2.spawnSync('git', ['diff', '--quiet', 'HEAD', '--', pr.file], { cwd: ROOT }).status === 0;   // a stamp names at most 10 dirty files: over that nothing can be proven, and no lens is right
  fs.mkdirSync(logsDir, { recursive: true });
  const V = 'hostedTotal=' + (9e12 + Date.now());   // O6: a value no real log can hold (the old probe value, 7, also matched a real stamped 725)
  fs.writeFileSync(probe, SEC + 'HOSTED_BEFORE_HOST ' + V + ' (no stamp)' + '\n');
  const hoverUnstamped = tagHover();
  const unstamped = reg.lens[0].p.provideCodeLenses(lensDoc).filter(c => c.command.title.includes(V)).length;
  fs.writeFileSync(probe, require(path.join(ROOT, 'scripts', 'log_stamp.js')).stampLine(ROOT, 'activate witness') + '\n' + SEC + 'HOSTED_BEFORE_HOST ' + V + ' matched=7' + '\n');
  const fut = new Date(Date.now() + 5000); fs.utimesSync(probe, fut, fut);          // a new mtime, so the cached scan is dropped
  const got = reg.lens[0].p.provideCodeLenses(lensDoc).filter(c => c.command.title.includes(V + ' matched=7'));
  const hoverStamped = tagHover();
  fs.rmSync(probe);
  check('red control: an unstamped log gives no lens (n=' + unstamped + ')', unstamped === 0);
  // §F.15 step 2: the hover on the printing line names the reason, or carries the provable value
  // the hard half: the unstamped probe's own value is never quoted. The other half (the hover names a reason) can be judged only when no OTHER stamped log
  // holds this tag: a real one may (the 4D cache does, after a run at this commit), and then the hover rightly shows that log's value.
  const otherLog = /last value: `/.test(hoverUnstamped) && !hoverUnstamped.includes(V);
  check('red control: with only an unstamped probe log the tag hover never quotes its value (other_stamped_log=' + (otherLog ? 'Y' : 'N') + ')', !hoverUnstamped.includes(V));
  if (otherLog) { inconclusive++; console.log('  INCONCLUSIVE the hover names a reason when no stamped log holds the tag: another stamped log holds it here (' + ((/last value[^\n]*/.exec(hoverUnstamped) || [''])[0]).slice(0, 110) + ')'); }
  else check('red control: with only an unstamped log the tag hover names a reason (' + ((/last value[^\n]*/.exec(hoverUnstamped) || [''])[0]) + ')', /last value not shown: (no stamped log found|tag not in any stamped log)/.test(hoverUnstamped));
  if (fileClean) check('with a stamped log at this commit the tag hover carries the value, its log and commit (' + ((/last value[^\n]*/.exec(hoverStamped) || [''])[0]).slice(0, 90) + ')',
    new RegExp('last value: `.*' + V + ' matched=7` — codefacts_activate_lens_probe\\.log:2 @ [0-9a-f]{7}').test(hoverStamped));
  // #2980: that line comes right after the tag's name, before the spec places (it must not sit under the fold)
  if (fileClean) check('the last-value line is the first thing under the tag name, before the list of spec places',
    /^\*\*[^\n]+\*\*\n\nlast value: /.test(hoverStamped) && hoverStamped.indexOf('last value') < hoverStamped.indexOf('printed by:'));
  if (!fileClean) console.log('  NOTE ' + pr.file + ' differs from HEAD in this checkout, or more than 10 files do (' + dirtyN + '): the lens rightly shows nothing, not judged');
  else check('a stamped log at this commit → a lens on ' + pr.file + ':' + pr.line + ' (' + (got[0] && got[0].command.title.slice(0, 70)) + '…)',
    got.length >= 1 && got[0].range.start.line === pr.line - 1 && got[0].command.command === 'codeFacts.openLogLine');
}
// Cost if deployed (§F.12a), through the registered wiring, on this real checkout
const costLines = api.costIfDeployed();
check('"Cost if deployed" prints one ' + SEC + 'DEPLOY_COST line per app (' + costLines.filter(l => l.startsWith(SEC + 'DEPLOY_COST app=')).length + ')',
  costLines.filter(l => l.startsWith(SEC + 'DEPLOY_COST app=')).length >= 3);
const fileDoc = rel => ({ uri: { fsPath: path.join(ROOT, rel) } });
const stBoot = api.statusText(fileDoc('viewer/scene.js')), stNone = api.statusText(fileDoc('scripts/log_stamp.js'));
check('status bar: a page script says "start-up" (' + stBoot + '); a dev script says "' + stNone + '"', /viewer: start-up/.test(stBoot || '') && stNone === 'not loaded at start');


// §F.5: after the first refresh the providers read a fresh copy in the storage folder, never the committed one.
api.whenFresh().then(async r => {
  const now = api.indexFile();
  const fresh = !!r && !!now && now.startsWith(STORE) && now !== committedFile && fs.existsSync(now);
  check('before the refresh the providers read the committed index', committedFile === path.join(ROOT, 'internal', 'APP_SURFACE.md'));
  check('after it they read a fresh copy in the storage folder (' + (r ? r.line : 'refresh failed') + ')', fresh);
  const d6 = define(doc(l1), at(l1, defName));
  check('F12 still resolves from the fresh copy, at a line that mentions the field',
    !!d6 && S.lineHasField(fs.readFileSync(d6.uri.fsPath, 'utf8').split('\n')[d6.position.line], defName));
  // A save must not start a generator run by itself (~4 s each). Only a lookup that misses after a save does, once.
  const runs0 = api.refreshRuns();
  reg.onSave({ fileName: path.join(ROOT, 'viewer', 'anything.js') });
  hovers(doc(l1), at(l1, defName));                       // a hit: no run
  const afterHit = api.refreshRuns() - runs0;
  hovers(doc(l3), at(l3, 'zzNotAField__'));               // a miss after a save: one run
  hovers(doc(l3), at(l3, 'zzNotAField__'));               // a second miss: no further run
  const afterMiss = api.refreshRuns() - runs0;
  check('a save alone, and a lookup that hits, start no generator run (n=' + afterHit + ')', afterHit === 0);
  check('a lookup that misses after a save starts exactly one (n=' + afterMiss + ')', afterMiss === 1);
  const runLines = await api.shipRunLocal();
  check('Run local starts the repo\'s own serve task and lists each app (' + reg.taskRun + ')', /^Serve repo/.test(reg.taskRun || '') && runLines.filter(l => /SHIP_RUN app=/.test(l)).length >= 3);
  context.subscriptions.forEach(d => d.dispose());
  fs.rmSync(STORE, { recursive: true, force: true });
  restore();
  console.log('§CODEFACTS_ACTIVATE definition=' + nDef + ' hover=' + nHover + ' commands=' + reg.commands.length
    + ' fresh=' + (fresh ? 'Y' : 'N') + ' checks_failed=' + fail + ' inconclusive=' + inconclusive + ' verdict=' + (fail === 0 ? (inconclusive ? 'PASS-WITH-INCONCLUSIVE' : 'PASS') : 'FAIL'));
  if (fail) process.exitCode = 1;
});
