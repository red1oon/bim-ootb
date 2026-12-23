#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-CODEFACTS-BUMP-CODE (bim-compiler prompts/JASAD_ROADMAP.md letter R, R9d; bim-ootb #4313).
// Read the log after every run: exit code is not evidence. Verdict line: §CODEFACTS_BUMP_CODE … verdict=PASS|FAIL|INCONCLUSIVE.
// PROVES: devtools/vscode/code-facts/lib/ship.js [needsBump gives the manifest check's own lines for one file, and nothing for a file that is not stale]
// PROVES: scripts/lib/manifest_source.js [staleCodes and --check say the same lines]
// ISSUE THIS PROVES OR DISPROVES: "a boot file was edited and saved, `gen_manifest.js --check` named its stale ?v= code, and the Problems list showed nothing".
// HOW: a planted repo of the repo's own shape (viewer/ with modules.json made by --init, sw.src.js, two pages), the REAL extension.js through the shared vscode
//   stub, a save of the edited file. INDEPENDENT SIDE: the §MANIFEST_FAIL lines printed by a separate run of scripts/gen_manifest.js --check on that repo, and the
//   code itself, hashed here. The quick fix is pressed for real (scripts/bump.js on the planted repo).
// RED CONTROL: the add-on before this change: CODEFACTS_EXT=<main checkout>/devtools/vscode/code-facts gives warnings=0 and verdict=FAIL.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..'), EXT = process.env.CODEFACTS_EXT ? path.resolve(process.env.CODEFACTS_EXT) : path.resolve(__dirname, '..');
const FX = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'code-facts-bumpcode-'))), REPO = path.join(FX, 'repo');
let fail = 0, n = 0; const check = (label, ok) => { n++; if (!ok) fail++; console.log('  ' + (ok ? 'PASS ' : 'FAIL ') + label); return !!ok; };
const w = (rel, txt) => { fs.mkdirSync(path.dirname(path.join(REPO, rel)), { recursive: true }); fs.writeFileSync(path.join(REPO, rel), txt); };
const git = (...a) => cp.spawnSync('git', a, { cwd: REPO, encoding: 'utf8' }), commit = m => { git('add', '-A'); git('-c', 'user.name=w', '-c', 'user.email=w@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '--no-verify', '-m', m); };
const gen = (...a) => cp.spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'gen_manifest.js'), ...a, '--root', REPO], { encoding: 'utf8' });
const hash8 = rel => crypto.createHash('sha256').update(fs.readFileSync(path.join(REPO, rel))).digest('hex').slice(0, 8);
const stale = () => (gen('--check').stdout || '').split('\n').filter(l => /^§MANIFEST_FAIL .* still says /.test(l)).map(l => l.slice('§MANIFEST_FAIL '.length));   // the check, run apart

(async () => {
  fs.mkdirSync(REPO); git('init', '-q');
  w('viewer/sw.src.js', "const CACHE_VERSION = 'v0';\nconst PRECACHE_ASSETS = [\n  'page.html',\n  'a.js',\n  'b.js',\n];\n");
  w('viewer/page.html', '<script src="a.js?v=1"></script>\n<script src="b.js?v=1"></script>\n'); w('viewer/two.html', '<p>second page</p>\n<script src="a.js?v=1"></script>\n');
  w('viewer/a.js', 'var a = 1;\n'); w('viewer/b.js', 'var b = 1;\n'); w('viewer/loose.js', 'var loose = 1;\n'); w('internal/APP_SURFACE.md', '');
  for (const app of ['erp', 'modeller']) { w(app + '/sw.src.js', "const CACHE_VERSION = 'v0';\nconst PRECACHE_ASSETS = [\n  'page.html',\n  'x.js',\n];\n"); w(app + '/page.html', '<script src="x.js?v=1"></script>\n'); w(app + '/x.js', 'var x = 1;\n'); }   // --check reads all three apps
  // the add-on asks the scripts of the folder it is opened on: a copy (through a link they would write to the real tree)
  for (const d of ['scripts', 'witness_kit']) fs.cpSync(path.join(ROOT, d), path.join(REPO, d), { recursive: true }); fs.symlinkSync(path.dirname(require(path.join(ROOT, 'witness_kit', 'paths.js')).nodeModule('ajv')), path.join(REPO, 'node_modules')); w('.gitignore', 'node_modules\n*/sw.js\n');
  commit('files'); const runs = ['viewer', 'erp', 'modeller'].flatMap(a => [gen('--init', a), gen('--write', a)]); commit('coded');
  const first = gen('--check'), start = stale(), ran = /^§MANIFEST_CHECK /m.test(first.stdout || '');
  console.log('  fixture: init / write exits=' + runs.map(r => r.status).join('') + ' check ran=' + ran + ' stale lines at the start=' + start.length);
  if (runs.some(r => r.status !== 0) || !ran || start.length) { console.log('§CODEFACTS_BUMP_CODE checks=0 verdict=INCONCLUSIVE (the planted repo is not in order: ' + JSON.stringify((runs.map(r => r.stdout).join('') + first.stdout + first.stderr).slice(-600)) + ')'); process.exitCode = 2; return; }

  const { reg, restore, vscodeStub } = require('./vscode_stub').install(REPO); vscodeStub.window.visibleTextEditors = [];
  require(path.join(EXT, 'extension.js')).activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(FX, 'store') } });
  const uri = rel => ({ scheme: 'file', fsPath: path.join(REPO, rel) }), doc = rel => ({ uri: uri(rel), languageId: 'javascript', getText: () => fs.readFileSync(path.join(REPO, rel), 'utf8') });
  const D = reg.diags['code-facts-bump'].m, warned = rel => D.get(path.join(REPO, rel)) || [], save = rel => reg.onSave(doc(rel));

  save('viewer/a.js'); save('viewer/b.js');
  const quiet = check('nothing edited: a save gives no warning', !warned('viewer/a.js').length && !warned('viewer/b.js').length);
  const old = hash8('viewer/a.js'); w('viewer/a.js', 'var a = 2;\n'); w('viewer/loose.js', 'var loose = 2;\n');
  const said = stale(), mine = said.filter(l => l.startsWith('viewer/a.js '));
  save('viewer/a.js'); save('viewer/b.js'); save('viewer/loose.js');
  const got = warned('viewer/a.js'); console.log('    the check: ' + JSON.stringify(said)); console.log('    the editor: ' + JSON.stringify(got.map(d => d.message)));
  check('the check, run apart, names the edited file on two pages with its old code (' + old + ')', mine.length === 2 && said.length === 2 && mine.every(l => l.includes('?v=' + old)));
  const one = check('the edited file has exactly ONE warning, and its text is the check\'s own lines', mine.length > 0 && got.length === 1 && got[0].severity === 1 && got[0].message.split('\n').sort().join('\n') === mine.slice().sort().join('\n'));
  const none = check('a file that was not edited, and an edited file no page names, have none', !warned('viewer/b.js').length && !warned('viewer/loose.js').length);
  const acts = (reg.actions || []).flatMap(a => a.p.provideCodeActions(doc('viewer/a.js'), null, { diagnostics: got }) || []), fix = acts.find(a => a.isPreferred && a.command && a.command.command === 'codeFacts.bumpThisFile');
  const lib = require(path.join(EXT, 'lib', 'ship.js'));
  const ck = lib.check(REPO, 'HEAD'); ck.lines.forEach(l => console.log('    ' + l.slice(0, 260)));
  const step = check('the Check step stops on the same line', !ck.ok && ck.stoppedAt === 'bump' && mine.some(l => ck.lines.some(x => x.includes(l))));
  let fixed = false;
  if (fix) { await reg.commandFns[fix.command.command](...fix.command.arguments); save('viewer/a.js'); fixed = !stale().length && !warned('viewer/a.js').length && ['viewer/page.html', 'viewer/two.html'].every(p => fs.readFileSync(path.join(REPO, p), 'utf8').includes('a.js?v=' + hash8('viewer/a.js'))); }
  if (!fixed) reg.lines.slice(-12).forEach(l => console.log('    add-on: ' + l.slice(0, 300)));
  check('its quick fix writes the new code on both pages; the check and the editor are then quiet', fixed);
  restore(); fs.rmSync(FX, { recursive: true, force: true });
  console.log('§CODEFACTS_BUMP_CODE checks=' + n + ' failed=' + fail + ' check_lines=' + mine.length + ' warnings=' + got.length + ' same_text=' + (one ? 'Y' : 'N') + ' unedited_quiet=' + (quiet && none ? 'Y' : 'N') + ' check_step=' + (step ? 'Y' : 'N') + ' quick_fix=' + (fixed ? 'Y' : 'N') + ' verdict=' + (mine.length ? (fail ? 'FAIL' : 'PASS') : 'INCONCLUSIVE'));
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('§CODEFACTS_BUMP_CODE verdict=FAIL threw: ' + (e && e.stack)); process.exitCode = 1; });
