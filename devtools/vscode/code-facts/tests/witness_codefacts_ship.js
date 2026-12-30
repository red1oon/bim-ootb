#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-SHIP-PANEL, first version (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §F.12c, issue #2947).
// PROVES: devtools/vscode/code-facts/lib/ship.js check syntaxOf fetchBack
// Read the log after every run: exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: "a broken or un-bumped change ships, or a merge is called live when the site is not on it".
// POPULATION: a fixture repo made here (one app with a service worker, a page, a script, a version.json) and a FAKE live site
//   (a function that answers like the web server would), plus this real repo's Check.
// CASES (§F.2's own): (a) a planted syntax error stops at Check, later steps are not run; (a2) a module worker is read as a module, and a faulty one still stops; (b) a precached file changed without a
//   bump stops at Check; (c) the live site on an older CACHE_VERSION → Fetch back FAIL; (d) a live version.json whose sha is not
//   main's → FAIL. RED CONTROL: a clean fixture, and a changed-and-bumped one, pass every step; a matching live site passes.
// No parser or no git → INCONCLUSIVE. The real network is used ONLY with --live (one read of the project's public site).
// Command: node devtools/vscode/code-facts/tests/witness_codefacts_ship.js [--live]
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const S = require('../lib/ship');
const J = require('../lib/js_facts');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SEC = '§';
let fail = 0;
function check(label, cond) { console.log('  ' + (cond ? 'PASS ' : 'FAIL ') + label); if (!cond) fail++; return !!cond; }
function summary(f, verdict) { console.log(SEC + 'SHIP_PANEL ' + Object.keys(f).map(k => k + '=' + f[k]).join(' ') + ' verdict=' + verdict); }
if (!J.loadTs(ROOT)) { summary({ parser: 'N' }, 'INCONCLUSIVE'); process.exit(0); }

(async () => {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'code-facts-ship-'));
  const w = (rel, txt) => { fs.mkdirSync(path.dirname(path.join(TMP, rel)), { recursive: true }); fs.writeFileSync(path.join(TMP, rel), txt); };
  const g = a => cp.spawnSync('git', a, { cwd: TMP, encoding: 'utf8' });
  if (g(['init', '-q']).status !== 0) { summary({ git: 'N' }, 'INCONCLUSIVE'); return; }
  const sw = v => "const CACHE_VERSION = '" + v + "';\nconst PRECACHE_ASSETS = ['page.html', 'a.js'];\n";
  w('scripts/lib/find_ts.js', fs.readFileSync(path.join(ROOT, 'scripts', 'lib', 'find_ts.js'), 'utf8'));
  w('app/sw.js', sw('v1')); w('app/page.html', '<script src="a.js"></script>\n'); w('app/a.js', 'var a = 1;\n'); w('app/version.json', '{"sha":"placeholder"}\n');
  g(['add', '-A']); g(['-c', 'user.name=w', '-c', 'user.email=w@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '--no-verify', '-m', 'base']);
  const sha = (g(['rev-parse', 'HEAD']).stdout || '').trim();
  const show = r => r.lines.forEach(l => console.log('    ' + l.slice(0, 210)));

  // RED CONTROL: clean
  const c0 = S.check(TMP, 'HEAD'); show(c0);
  const cleanOk = check('red control: a clean fixture passes Check (the audit script is absent there and is reported SKIPPED, not passed)',
    c0.ok && c0.lines.some(l => /SHIP_AUDIT verdict=SKIPPED/.test(l)) && c0.lines.some(l => /SHIP_BUMP app=app verdict=PASS precached_files_changed=0/.test(l)));

  // (a) a planted syntax error
  w('app/a.js', 'var a = ;\n');
  const ca = S.check(TMP, 'HEAD'); show(ca);
  const aOk = check('(a) a planted syntax error stops at the syntax step; the audit and bump steps are not run',
    !ca.ok && ca.stoppedAt === 'syntax' && !ca.lines.some(l => /SHIP_AUDIT|SHIP_BUMP/.test(l)) && ca.lines.some(l => /file=app\/a\.js/.test(l)));

  // (a2) a MODULE worker (import / export in a .js file) is read as a module, not refused; one with a real fault still stops, with the module's own message.
  //   ISSUE (2026-12-30): `node --check` reads a .js file as a script, so Check stopped at "syntax" on any change that held modeller/bonsai_kernel_worker.js.
  w('app/a.js', 'var a = 1;\n'); w('app/worker.js', 'import { x } from "./y.js";\nexport const b = x + 1;\n');
  const cm = S.check(TMP, 'HEAD'), s1 = S.syntaxOf(TMP, 'app/worker.js'); show(cm);
  w('app/worker.js', 'import { x } from "./y.js";\nexport const b = ;\n');
  const cmb = S.check(TMP, 'HEAD'), s2 = S.syntaxOf(TMP, 'app/worker.js'); show(cmb);
  const modOk = check('(a2) a module worker passes the syntax step (kind=' + s1.kind + '); the same file with a fault stops there, and the message is the module\'s own (' + s2.msg.slice(0, 60) + ')',
    cm.stoppedAt !== 'syntax' && cm.lines.some(l => /SHIP_SYNTAX files=1 verdict=PASS/.test(l)) && s1.ok && !cmb.ok && cmb.stoppedAt === 'syntax' && !s2.ok && /Unexpected token/.test(s2.msg) && !/Cannot use import statement/.test(s2.msg));
  // red: the check as it was (one `node --check <file>`) refuses the GOOD module
  w('app/worker.js', 'import { x } from "./y.js";\nexport const b = x + 1;\n');
  const old = require('child_process').spawnSync(process.execPath, ['--check', 'app/worker.js'], { cwd: TMP, encoding: 'utf8' });
  // a node that detects module syntax in a .js file by itself (20.19, 22) accepts it: there the fault never showed, and the red control has nothing to show
  const modRed = old.status !== 0 ? check('red: the old step (node --check <file>) refuses that good module (exit ' + old.status + ')', true) : (console.log('  NOTE red not shown on ' + process.version + ': this node reads a module in a .js file itself, so the old step passed here too'), 'NA');
  fs.unlinkSync(path.join(TMP, 'app', 'worker.js'));

  // (b) a valid change to a precached file, no bump
  w('app/a.js', 'var a = 2;\n');
  const cb = S.check(TMP, 'HEAD'); show(cb);
  const bOk = check('(b) a precached file changed without a bump stops at the bump step, naming the app',
    !cb.ok && cb.stoppedAt === 'bump' && cb.lines.some(l => /SHIP_BUMP app=app verdict=FAIL precached_files_changed=1 cache_version=v1 \(unchanged\) first=app\/a\.js/.test(l)));

  // RED CONTROL: the same change WITH a bump
  w('app/sw.js', sw('v2'));
  const cc = S.check(TMP, 'HEAD'); show(cc);
  const bumpedOk = check('red control: the same change with CACHE_VERSION bumped v1->v2 passes', cc.ok && cc.lines.some(l => /cache_version=v1->v2/.test(l)));

  // One-click bump (decision F-6): the rule for ONE file, and the repo's own bump script run through the lib, on a second
  // fixture whose page carries a ?v= (the form scripts/bump.js edits).
  const FX = fs.mkdtempSync(path.join(os.tmpdir(), 'code-facts-bumpfix-'));
  const w2 = (rel, txt) => { fs.mkdirSync(path.dirname(path.join(FX, rel)), { recursive: true }); fs.writeFileSync(path.join(FX, rel), txt); };
  const g2 = a => cp.spawnSync('git', a, { cwd: FX, encoding: 'utf8' });
  g2(['init', '-q']);
  w2('scripts/lib/find_ts.js', fs.readFileSync(path.join(ROOT, 'scripts', 'lib', 'find_ts.js'), 'utf8'));
  // J6-L3 (bim-ootb #4243): this fixture app has the repo's own shape: the worker is committed as viewer/sw.src.js (CACHE_VERSION = the slot 'v0'), sw.js is generated
  w2('viewer/sw.src.js', "const CACHE_VERSION = 'v0';\nconst PRECACHE_ASSETS = [\n  'page.html',\n  'a.js',\n];\n");
  w2('viewer/page.html', '<script src="a.js?v=3"></script>\n'); w2('viewer/a.js', 'var a = 1;\n'); w2('viewer/loose.js', 'var loose = 1;\n');
  g2(['add', '-A']); g2(['-c', 'user.name=w', '-c', 'user.email=w@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '--no-verify', '-m', 'files']);
  // B3-OUT (#3379): bump.js's regex path is deleted, so this fixture app is the viewer with a modules.json written by the repo's own --init (it was `app/`, no list: the regex path)
  const ini = cp.spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'gen_manifest.js'), '--init', 'viewer', '--root', FX], { encoding: 'utf8' }); if (ini.status !== 0) console.log('    §SHIP_FIXTURE_INIT exit=' + ini.status + ' ' + (ini.stdout || '').slice(-200));
  g2(['add', '-A']); g2(['-c', 'user.name=w', '-c', 'user.email=w@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '--no-verify', '-m', 'base']);
  const read2 = rel => fs.readFileSync(path.join(FX, rel), 'utf8');
  const n0 = S.needsBump(FX, 'viewer/a.js', ROOT);
  w2('viewer/a.js', 'var a = 2;\n'); w2('viewer/loose.js', 'var loose = 2;\n');
  const n1 = S.needsBump(FX, 'viewer/a.js', ROOT), nLoose = S.needsBump(FX, 'viewer/loose.js', ROOT);
  const needOk = check('one file, edited: the manifest check\'s own line names it and the page that still has the old code (' + JSON.stringify(n1) + ')', !!n1 && n1.lines.length === 1 && /^viewer\/a\.js changed but viewer\/page\.html:1 still says \?v=[0-9a-f]{8}; run: node scripts\/bump\.js viewer\/a\.js --write$/.test(n1.lines[0]));   // R9d (#4313): was "needs NO bump" (the rule asked only whether CACHE_VERSION moved, which a generated worker does by itself)
  const needRedOk = check('red controls: the same file BEFORE the edit, and an edited file no page names, are not flagged', n0 === null && nLoose === null);
  const dvFX = () => ((cp.spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'gen_manifest.js'), '--sw', '--print', '--root', FX], { encoding: 'utf8' }).stdout || '').match(/§MANIFEST_SW app=viewer .*\bversion=(v[0-9a-f]{8})/) || [])[1] || null;
  const before = read2('viewer/sw.src.js') + read2('viewer/page.html'), dv0 = dvFX();
  const dry = S.bump(FX, 'viewer/a.js', false, process.execPath, ROOT); dry.lines.forEach(l => console.log('    ' + l.slice(0, 200)));
  const dryOk = check('the dry run (the repo\'s own scripts/bump.js) names the page edit, no CACHE_VERSION (J6-L3), and writes nothing', dry.ok && !dry.lines.some(l => /CACHE_VERSION/.test(l)) && dry.lines.some(l => /ref=a\.js v=[0-9a-f]{8}->[0-9a-f]{8} /.test(l)) &&
    read2('viewer/sw.src.js') + read2('viewer/page.html') === before && /mode=dry exit=0 verdict=PASS/.test(dry.lines[dry.lines.length - 1]));
  const wr = S.bump(FX, 'viewer/a.js', true, process.execPath, ROOT);
  const n2 = S.needsBump(FX, 'viewer/a.js', ROOT), c2 = S.check(FX, 'HEAD');
  // B4-HASH (#3397): the page's code is the first 8 hex of the SHA-256 of the edited file (moved from "?v= 3 -> 4"; same fixture, same press)
  const code = require('crypto').createHash('sha256').update(fs.readFileSync(path.join(FX, 'viewer/a.js'))).digest('hex').slice(0, 8);
  const dv1 = dvFX();
  const appliedOk = check('the applied bump writes the page\'s ?v= = the file\'s code, leaves sw.src.js as it was, and the DERIVED version moves (' + dv0 + ' -> ' + dv1 + '); Check passes',
    wr.ok && /CACHE_VERSION = 'v0'/.test(read2('viewer/sw.src.js')) && read2('viewer/page.html').includes('a.js?v=' + code + '"') && !!dv0 && !!dv1 && dv0 !== dv1 && n2 === null && c2.ok);
  const noScript = S.bump(FX, 'viewer/a.js', false, process.execPath);
  check('a repo without scripts/bump.js → INCONCLUSIVE, nothing run', !noScript.ok && /verdict=INCONCLUSIVE/.test(noScript.lines[0]));
  fs.rmSync(FX, { recursive: true, force: true });

  // Fetch back against a fake live site (main = the committed fixture: v1, sha)
  const site = (swText, json) => async url => (/\/app\/sw\.js/.test(url) ? { status: 200, text: swText } : /version\.json/.test(url) ? { status: 200, text: json } : { status: 404, text: '' });
  const fGood = await S.fetchBack(TMP, { site: 'http://fake.invalid', base: 'HEAD', get: site('const CACHE_VERSION="v1",x=1;', JSON.stringify({ sha: sha.slice(0, 8) })) }); show(fGood);
  const goodOk = check('red control: a live site on main\'s version and sha → Fetch back PASS (minified form read by the parser)', fGood.ok);
  const fOld = await S.fetchBack(TMP, { site: 'http://fake.invalid', base: 'HEAD', get: site("const CACHE_VERSION = 'v0';", JSON.stringify({ sha: sha.slice(0, 8) })) }); show(fOld);
  const cOk = check('(c) the live site on an older CACHE_VERSION → Fetch back FAIL', !fOld.ok && fOld.lines.some(l => /app=app http=200 live=v0 main=v1 match=N/.test(l)));
  const fSha = await S.fetchBack(TMP, { site: 'http://fake.invalid', base: 'HEAD', get: site("const CACHE_VERSION = 'v1';", '{"sha":"0000000f"}') }); show(fSha);
  const dOk = check('(d) a live version.json whose sha is not main\'s → Fetch back FAIL', !fSha.ok && fSha.lines.some(l => /version\.json http=200 live_sha=0000000f .* match=N/.test(l)));
  const fDown = await S.fetchBack(TMP, { site: 'http://fake.invalid', base: 'HEAD', get: async () => ({ status: 0, text: '' }) });
  check('an unreachable site is a FAIL, never a pass', !fDown.ok && fDown.verdict === 'FAIL');
  const fBroken = await S.fetchBack(TMP, { site: 'http://fake.invalid', base: 'HEAD', get: site("const CACHE_VERSION = 'v1';", '{"sha":"' + sha.slice(0, 8) + '","pr":12\n13}') }); show(fBroken);
  check('a live stamp that is not valid JSON (the 2026-11-13 deploy: two PR numbers on two lines) → FAIL, named as unreadable',
    !fBroken.ok && fBroken.verdict === 'FAIL' && fBroken.lines.some(l => /live_sha=unreadable/.test(l)));
  const fNoStamp = await S.fetchBack(TMP, { site: 'http://fake.invalid', base: 'HEAD', get: async url => (/sw\.js/.test(url) ? { status: 200, text: "const CACHE_VERSION = 'v1';" } : { status: 404, text: '<html>' }) }); show(fNoStamp);
  const noStampOk = check('versions match but the live site carries no deploy stamp → INCONCLUSIVE, never PASS', !fNoStamp.ok && fNoStamp.verdict === 'INCONCLUSIVE');
  fs.rmSync(TMP, { recursive: true, force: true });

  // O6 (bim-compiler prompts/JASAD_ROADMAP.md): a GENERATED worker (sw.src.js in git, sw.js written at deploy). Check must write it first with the repo's own
  // writer, and stop at "sw" when that writer does not say PASS. Its own fixture, with a stand-in writer whose answer the case sets.
  const GEN = fs.mkdtempSync(path.join(os.tmpdir(), 'code-facts-ship-gen-'));
  const wGen = (rel, txt) => { fs.mkdirSync(path.dirname(path.join(GEN, rel)), { recursive: true }); fs.writeFileSync(path.join(GEN, rel), txt); };
  const gitGen = a => cp.spawnSync('git', a, { cwd: GEN, encoding: 'utf8' });
  const standIn = says => "const fs = require('fs');\nif (process.argv.includes('--sw')) { " + (says === 'PASS' ? "fs.copyFileSync('gen/sw.src.js', 'gen/sw.js'); " : '') + (says ? "console.log('" + SEC + "MANIFEST_SW_DONE apps=1 written=" + (says === 'PASS' ? 1 : 0) + " fails=" + (says === 'PASS' ? 0 : 1) + " verdict=" + says + "');" : '') + " }\n";
  wGen('scripts/lib/find_ts.js', fs.readFileSync(path.join(ROOT, 'scripts', 'lib', 'find_ts.js'), 'utf8'));
  wGen('gen/sw.src.js', sw('v1')); wGen('gen/page.html', '<script src="a.js"></script>\n'); wGen('gen/a.js', 'var a = 1;\n'); wGen('.gitignore', 'gen/sw.js\n');
  wGen('scripts/gen_manifest.js', standIn('PASS'));
  gitGen(['init', '-q']); gitGen(['add', '-A']); gitGen(['-c', 'user.name=w', '-c', 'user.email=w@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '--no-verify', '-m', 'base']);
  const genOk = S.check(GEN, 'HEAD'); show(genOk);
  const swWritten = check('O6 a generated worker: Check writes it first (' + SEC + 'SHIP_SW verdict=PASS written=1) and the file is there afterwards',
    genOk.lines.some(l => /SHIP_SW verdict=PASS apps=1 written=1 fails=0$/.test(l)) && fs.existsSync(path.join(GEN, 'gen', 'sw.js')) && genOk.stoppedAt !== 'sw');
  fs.rmSync(path.join(GEN, 'gen', 'sw.js')); wGen('scripts/gen_manifest.js', standIn('FAIL'));
  const genBad = S.check(GEN, 'HEAD'); show(genBad);
  wGen('scripts/gen_manifest.js', standIn(''));
  const genMute = S.check(GEN, 'HEAD'); show(genMute);
  const swRed = check('O6 red: a writer that says FAIL, and one that says nothing, each stop Check at "sw"; the audit and bump steps are not run',
    [genBad, genMute].every(r => !r.ok && r.stoppedAt === 'sw' && !r.lines.some(l => /SHIP_AUDIT|SHIP_BUMP/.test(l)) && r.lines.some(l => /SHIP_SW verdict=FAIL/.test(l))));
  fs.rmSync(GEN, { recursive: true, force: true });

  // this real repo: what Run local and Check say now (compared with the commit it stands on, so a clean tree passes)
  const run = S.runLocalLines(ROOT); run.forEach(l => console.log('    ' + l));
  const realRun = check('real repo: Run local lists each app with its disk version and local URL (' + run.filter(l => l.startsWith(SEC + 'SHIP_RUN app=')).length + ')',
    run.filter(l => /SHIP_RUN app=\S+ disk_version=v[0-9a-z]+ url=http:\/\/localhost:8000\/\S+\.html/.test(l)).length >= 3);
  const rc = S.check(ROOT, 'HEAD'); show(rc);
  const dirtyJs = cp.spawnSync('git', ['status', '--porcelain', '--', '*.js'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n').filter(Boolean).length;
  const realCheck = check('real repo: Check runs the real precache audit and passes on this tree (' + dirtyJs + ' JS files differ from HEAD)', rc.ok && rc.lines.some(l => /SHIP_AUDIT verdict=PASS/.test(l)));
  console.log('    live site derived from the git remote: ' + S.liveSite(ROOT));
  let live = 'not_run';
  if (process.argv.includes('--live')) {
    const fb = await S.fetchBack(ROOT, { base: 'origin/main' }); show(fb);
    live = fb.verdict;
    check('real site answered for every app (whether it matches main depends on the deploy, so it is reported, not judged)', fb.lines.filter(l => / http=200 /.test(l)).length >= 3);
  }
  const yn = x => (x ? 'Y' : 'N');
  summary({ syntax_stops: yn(aOk), module_worker_read: yn(modOk), module_red: modRed === 'NA' ? 'NA' : yn(modRed), bump_stops: yn(bOk), old_live_fails: yn(cOk), wrong_sha_fails: yn(dOk), red_clean: yn(cleanOk), red_bumped: yn(bumpedOk), one_file_needs: yn(needOk), one_file_red: yn(needRedOk), dry_writes_nothing: yn(dryOk), applied: yn(appliedOk), red_live_match: yn(goodOk), no_stamp_inconclusive: yn(noStampOk),
    sw_written: yn(swWritten), sw_red: yn(swRed), real_run: yn(realRun), real_check: yn(realCheck), real_live: live }, fail === 0 ? 'PASS' : 'FAIL');
  if (fail) process.exitCode = 1;
})().catch(e => { console.log('  FAIL witness crashed: ' + (e && e.stack)); summary({ crashed: 'Y' }, 'FAIL'); process.exitCode = 1; });
