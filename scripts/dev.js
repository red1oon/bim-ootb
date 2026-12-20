#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §F.42 (owner 2026-12-03: "a singular script to do all this ... launch VSC if it is not launched"). Witness: scripts/tests/witness_dev_start.js (W-DEV-START).
//   READ THE OUTPUT: the exit code is not evidence; every step prints a §DEV_* line and the last is §DEV ... verdict=.
// ONE command to start working on this tree:   node scripts/dev.js [--install] [--port N] [--no-code] [--dry-run]
//   D1b the service workers <app>/sw.js, written from <app>/sw.src.js (J6-L3: not in git)
//   D1 scripts/setup.js (deps, tools, Code Facts; --install = your NORMAL VS Code profile, the only profile touch)  D2 the hover indexes of THIS tree (erp + modeller)
//   D2b the Code Dictionary when missing or stale (JASAD D2; $CODE_FACTS_DICT for a file of your own)
//   D3 a server for THIS tree on the port (default 8000): started detached when the port is free, left alone when it already serves THIS tree, named + not taken over when it serves another
//   D4 VS Code: `code <tree>/bim.code-workspace` (focuses the window that holds it, else opens one, starting VS Code when it was not running)  D5 the page URLs.
// Idempotent (a second run changes nothing and says skipped=present). --dry-run changes nothing. No network beyond localhost (setup.js's `npm ci` aside). No writes outside the folder.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), net = require('net'), http = require('http');
const ROOT = path.resolve(__dirname, '..'), argv = process.argv.slice(2), has = f => argv.includes(f);
const DRY = has('--dry-run'), INSTALL = has('--install'), NOCODE = has('--no-code'), pi = argv.indexOf('--port');
const PORT = pi >= 0 && /^\d+$/.test(argv[pi + 1] || '') ? +argv[pi + 1] : 8000;
const say = s => console.log(s); let hard = 0;
const sh = n => { const r = cp.spawnSync('sh', ['-c', 'command -v ' + n], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };
/** The dictionary's state for THIS tree: missing | another-tree | stale-head | stale-files | fresh (CF_Meta root + head; app files newer than the file). */
async function dictState(file) {
  if (!fs.existsSync(file)) return { state: 'missing' };
  let root = '', head = ''; try { const SQL = await require(require(path.join(ROOT, 'witness_kit', 'paths.js')).nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(file)); const r = db.exec("SELECT Name, Value FROM CF_Meta WHERE Name IN ('root','head')")[0]; (r ? r.values : []).forEach(([k, v]) => { if (k === 'root') root = v; else head = v; }); db.close(); } catch (e) { return { state: 'stale-head' }; }
  if (root && path.resolve(root) !== ROOT && !process.env.CODE_FACTS_DICT) return { state: 'another-tree', root };
  let now = ''; try { now = cp.execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { /* no git */ }
  if (now && head !== now) return { state: 'stale-head', head };
  const made = fs.statSync(file).mtimeMs; let files = []; try { files = cp.execFileSync('git', ['-C', ROOT, 'ls-files', 'viewer', 'modeller', 'erp', 'common'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(f => /\.m?js$/.test(f)); } catch (e) { /* no git */ }
  if (files.some(f => { try { return fs.statSync(path.join(ROOT, f)).mtimeMs > made; } catch (e) { return false; } })) return { state: 'stale-files', head };
  return { state: 'fresh', head };
}
const gap = (step, what, fix) => { hard++; say(`§DEV_GAP step=${step} what=${JSON.stringify(what)}` + (fix ? ` fix=${JSON.stringify(fix)}` : '')); };
const listening = port => new Promise(res => { const s = net.connect({ port, host: '127.0.0.1' }); s.once('connect', () => { s.destroy(); res(true); }); s.once('error', () => res(false)); s.setTimeout(800, () => { s.destroy(); res(false); }); });
const getJson = (port, p) => new Promise(res => { const q = http.get({ host: '127.0.0.1', port, path: p, timeout: 2000 }, r => { let b = ''; r.on('data', d => { b += d; }); r.on('end', () => { try { res({ status: r.statusCode, json: JSON.parse(b) }); } catch (e) { res({ status: r.statusCode, json: null }); } }); }); q.on('error', () => res({ status: 0, json: null })); q.on('timeout', () => { q.destroy(); res({ status: 0, json: null }); }); });

(async () => {
  say(`§DEV_START tree=${ROOT} port=${PORT} install=${INSTALL} code=${NOCODE ? 'off' : 'on'} dry=${DRY}`);
  // D1 setup
  const sa = [path.join(ROOT, 'scripts', 'setup.js')].concat(INSTALL ? ['--install'] : [], DRY ? ['--dry-run'] : []);
  const s = cp.spawnSync(process.execPath, sa, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  const sv = (s.stdout.match(/§SETUP steps=\d+ ok=\d+ gaps=\d+ verdict=\w+/) || ['NO §SETUP VERDICT'])[0];
  say('§DEV_SETUP ' + sv); if (!/verdict=(PASS|DRY)/.test(sv)) gap('D1', 'setup.js did not pass: ' + sv, 'run node scripts/setup.js and read its §SETUP_GAP lines');
  // D1b the service workers (bim-compiler prompts/JASAD_ROADMAP.md §J6-L3, bim-ootb #4243): <app>/sw.js is not in git; it is written from <app>/sw.src.js, CACHE_VERSION derived from the files
  if (DRY) say('§DEV_SW would run node scripts/gen_manifest.js --sw (writes viewer/sw.js, erp/sw.js, modeller/sw.js)');
  else { const g = cp.spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'gen_manifest.js'), '--sw'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }), v = (g.stdout.match(/§MANIFEST_SW_DONE .*/) || ['NO §MANIFEST_SW_DONE'])[0];
    say('§DEV_SW ' + v); if (g.status !== 0) gap('D1b', 'the service workers were not written: ' + String(g.stdout + g.stderr).trim().slice(-160), 'run node scripts/gen_manifest.js --sw and read its §MANIFEST_FAIL lines'); }
  // D2 indexes (this tree; they hold this tree's absolute path, so they are git-ignored and per machine)
  const idx = path.join(ROOT, 'devtools', 'hover', 'erp_index.json'), tidx = path.join(ROOT, 'devtools', 'hover', 'trace_index.json');
  if (DRY) say(`§DEV_INDEX would write ${path.relative(ROOT, idx)} and ${path.relative(ROOT, tidx)} (present=${fs.existsSync(idx) && fs.existsSync(tidx)})`);
  else {
    const a = cp.spawnSync(process.execPath, [path.join(ROOT, 'devtools', 'hover', 'gen_erp_index.js'), '--root', ROOT], { cwd: ROOT, encoding: 'utf8' });
    const b = cp.spawnSync(process.execPath, [path.join(ROOT, 'devtools', 'hover', 'gen_trace_index.js'), '--root', ROOT], { cwd: ROOT, encoding: 'utf8' });
    let root = null; try { root = JSON.parse(fs.readFileSync(idx, 'utf8')).root; } catch (e) { /* said below */ }
    say(`§DEV_INDEX erp=${a.status === 0 ? 'written' : 'FAILED'} trace=${b.status === 0 ? 'written' : 'FAILED'} root=${root}`);
    if (a.status !== 0 || root !== ROOT) gap('D2', 'the ERP hover index was not written for this tree: ' + (a.stderr || a.stdout).trim().slice(-160), 'run node devtools/hover/gen_erp_index.js');
    if (b.status !== 0) say('§DEV_INDEX_SOFT trace index not written (the Modeller hover only): ' + (b.stderr || b.stdout).trim().slice(-120));
  }
  // D2b the Code Dictionary (bim-compiler prompts/JASAD_ROADMAP.md D2): built when missing or stale (another HEAD, or an app file changed after it); the file is
  //   lib/code_dict.js dictFile() ($CODE_FACTS_DICT, else the shared one). The shared file built from ANOTHER tree is never replaced from here: set CODE_FACTS_DICT.
  { const CD = require(path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'lib', 'code_dict.js')), dfile = CD.dictFile(), ds = await dictState(dfile);
    if (ds.state === 'fresh') say(`§DEV_DICT skipped=fresh file=${dfile} head=${ds.head.slice(0, 9)}`);
    else if (ds.state === 'another-tree') say(`§DEV_DICT skipped=another-tree file=${dfile} built_from=${ds.root} fix=${JSON.stringify('CODE_FACTS_DICT=<a file of your own> node scripts/dev.js (the shared dictionary of ' + ds.root + ' is left as it is)')}`);
    else if (DRY) say(`§DEV_DICT would build (${ds.state}) file=${dfile}`);
    else { const t0 = Date.now(), g = cp.spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'gen_code_dict.js')], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }), ok = g.status === 0 && fs.existsSync(dfile);
      say(`§DEV_DICT ${ok ? 'built' : 'FAILED'} why=${ds.state} file=${dfile} ms=${Date.now() - t0}`); if (!ok) gap('D2b', 'the Code Dictionary was not built: ' + String(g.stderr || g.stdout).trim().slice(-160), 'run node devtools/code-facts/code-facts.js dict'); } }
  // D3 server
  const up = await listening(PORT);
  if (up) {
    const g = await getJson(PORT, '/devtools/hover/erp_index.json'), other = g.json && g.json.root;
    if (DRY || !g.json) say(`§DEV_SERVE port=${PORT} listening=Y serves=${g.status === 200 ? (other === ROOT ? 'this tree' : 'another tree ' + other) : 'unknown (HTTP ' + g.status + ')'} skipped=present`);
    else if (other === ROOT) say(`§DEV_SERVE port=${PORT} listening=Y serves=this tree skipped=present`);
    else { say(`§DEV_SERVE port=${PORT} listening=Y serves=ANOTHER tree ${other}`); gap('D3', 'port ' + PORT + ' already serves another tree (' + other + '), not taken over', 'stop it, or run node scripts/dev.js --port <free port>'); }
  } else if (DRY) say(`§DEV_SERVE would start python3 -m http.server ${PORT} --bind 127.0.0.1 in ${ROOT} (port free)`);
  else if (!sh('python3')) gap('D3', 'python3 not found', 'install python3, or serve the folder with any static server on port ' + PORT);
  else {
    const ch = cp.spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, detached: true, stdio: 'ignore' }); ch.unref();
    fs.mkdirSync(path.join(ROOT, '.setup'), { recursive: true }); fs.writeFileSync(path.join(ROOT, '.setup', 'dev_server.pid'), String(ch.pid));
    let ok = false; for (let i = 0; i < 40 && !ok; i++) { await new Promise(r => setTimeout(r, 150)); ok = await listening(PORT); }
    const g = ok ? await getJson(PORT, '/devtools/hover/erp_index.json') : { json: null };
    say(`§DEV_SERVE port=${PORT} started pid=${ch.pid} listening=${ok ? 'Y' : 'N'} serves=${g.json && g.json.root === ROOT ? 'this tree' : 'NOT VERIFIED'}`);
    if (!ok) gap('D3', 'the server did not come up on ' + PORT, 'run node scripts/setup.js --serve ' + PORT);
  }
  // D4 VS Code
  const ws = fs.existsSync(path.join(ROOT, 'bim.code-workspace')) && fs.existsSync(path.join(ROOT, '..', 'bim-compiler')) ? path.join(ROOT, 'bim.code-workspace') : ROOT, code = sh('code');
  if (NOCODE) say('§DEV_CODE skipped (--no-code)');
  else if (!code) say(`§DEV_CODE_GAP code is not on PATH fix=${JSON.stringify("VS Code: Command Palette > Shell Command: Install 'code' command in PATH; or open it yourself on " + ws)}`);
  else if (DRY) say(`§DEV_CODE would run: code ${JSON.stringify(ws)} (focuses the window holding it, else opens one; starts VS Code if it is not running)`);
  else { cp.spawn(code, [ws], { detached: true, stdio: 'ignore' }).unref(); say(`§DEV_CODE launched code ${JSON.stringify(ws)}${INSTALL ? ' (your normal profile: the vscode:// hover links land in this window)' : ' (no --install: if Code Facts is not installed in your normal profile, run again with --install)'}`); }
  // D5 URLs
  ['erp/idempiere.html', 'viewer/viewer.html', 'modeller/modeller.html'].forEach(p => say(`§DEV_URL http://localhost:${PORT}/${p}`));
  say(`§DEV_NEXT hover: in the ERP page open System Admin > General Rules > Developer Tools (VS Code) (enable the plugin once under Plugins & Releases)`);
  say(`§DEV steps=6 gaps=${hard} verdict=${DRY ? 'DRY' : hard ? 'FAIL' : 'PASS'}`);
  process.exit(hard && !DRY ? 1 : 0);
})();
