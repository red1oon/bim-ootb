#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-DEV-START (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §F.42, claims DEV1 DEV2 DEV3 DEV4 DEV8; JASAD_ROADMAP.md D2: DEV9). READ THE LOG: every verdict is a §DEVS line, the exit code is not the evidence.
// THE ISSUE: "one command to start the developer tools" can plan without acting (DEV1), write an index naming another tree (DEV2), start a second server on every run (DEV3), silently point the editor at
//   the wrong tree (DEV4), or drift from the guide that tells people to run it (DEV8). Judged by files, ports and HTTP answers; VS Code is never started here (--no-code).
// Local only (it starts a server, needs python3 and a free port); not in the CI fast tier. Command: node scripts/tests/witness_dev_start.js 2>&1 | tee /tmp/doctor_logs/devstart.log
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), http = require('http'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), DEV = path.join(ROOT, 'scripts', 'dev.js');
const say = (s) => console.log(s); let judged = 0, failed = 0, incon = 0;
const check = (key, rule, ok, info) => { judged++; if (!ok) failed++; say('  §DEVS-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info).slice(0, 500))); };
const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const listening = (port) => new Promise((r) => { const s = net.connect({ port, host: '127.0.0.1' }); s.once('connect', () => { s.destroy(); r(true); }); s.once('error', () => r(false)); });
const get = (port, p) => new Promise((r) => { http.get({ host: '127.0.0.1', port, path: p }, (res) => { let b = ''; res.on('data', (d) => { b += d; }); res.on('end', () => { try { r({ s: res.statusCode, j: JSON.parse(b) }); } catch (e) { r({ s: res.statusCode, j: null }); } }); }).on('error', () => r({ s: 0, j: null })); });
const dev = (args) => cp.spawnSync(process.execPath, [DEV, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
const IDX = path.join(ROOT, 'devtools', 'hover', 'erp_index.json'), TIDX = path.join(ROOT, 'devtools', 'hover', 'trace_index.json'), PIDF = path.join(ROOT, '.setup', 'dev_server.pid');
const DICT = path.join(os.tmpdir(), 'devs-dict-' + process.pid, 'code_facts.db'); process.env.CODE_FACTS_DICT = DICT;   // D2: this witness's own dictionary, never the shared one
const stamp = () => [IDX, TIDX, PIDF, DICT].map((f) => fs.existsSync(f) ? fs.statSync(f).mtimeMs + ':' + fs.statSync(f).size : 'absent').join('|');
const pids = [];
(async () => {
  if (!cp.spawnSync('sh', ['-c', 'command -v python3']).stdout.length) { say('§DEVS verdict=INCONCLUSIVE judged=0 why=python3 not found'); process.exit(2); }
  try {
    // ── DEV1: a dry run acts on nothing ──
    const p1 = await freePort(), s0 = stamp(), r1 = dev(['--dry-run', '--no-code', '--port', String(p1)]);
    check('DEV1-dry-run', 'dry run lists every step (D1 setup, index, server, code, URLs) and changes no file and starts no listener', r1.status === 0 && /§DEV_SETUP .*verdict=DRY/.test(r1.stdout) && /§DEV_INDEX would write/.test(r1.stdout) && /§DEV_SERVE would start/.test(r1.stdout) && /§DEV_CODE skipped/.test(r1.stdout) && (r1.stdout.match(/§DEV_URL /g) || []).length === 3 && /verdict=DRY/.test(r1.stdout) && stamp() === s0 && !(await listening(p1)), { out: r1.stdout.slice(-300), same: stamp() === s0 });
    // ── DEV2: a real run ──
    const r2 = dev(['--no-code', '--port', String(p1)]); const pid = fs.existsSync(PIDF) ? Number(fs.readFileSync(PIDF, 'utf8')) : 0; if (pid) pids.push(pid);
    const ix = fs.existsSync(IDX) ? JSON.parse(fs.readFileSync(IDX, 'utf8')) : null, tix = fs.existsSync(TIDX) ? JSON.parse(fs.readFileSync(TIDX, 'utf8')) : null, g = await get(p1, '/devtools/hover/erp_index.json');
    check('DEV2-index-and-server', 'a real run writes the ERP index (root = this tree), the trace index, starts a server on the port that answers the index with the SAME root, and ends PASS', r2.status === 0 && !!ix && ix.root === ROOT && !!tix && g.s === 200 && g.j && g.j.root === ROOT && /§DEV_SERVE port=\d+ started pid=\d+ listening=Y serves=this tree/.test(r2.stdout) && /§DEV steps=6 gaps=0 verdict=PASS/.test(r2.stdout), { root: ix && ix.root, served: g.j && g.j.root, out: r2.stdout.slice(-400) });
    check('DEV2-urls', 'it prints the three page URLs on that port', ['erp/idempiere.html', 'viewer/viewer.html', 'modeller/modeller.html'].every((u) => r2.stdout.includes('§DEV_URL http://localhost:' + p1 + '/' + u)), r2.stdout.slice(-300));
    // ── DEV3: idempotent ──
    const r3 = dev(['--no-code', '--port', String(p1)]), pid3 = fs.existsSync(PIDF) ? Number(fs.readFileSync(PIDF, 'utf8')) : 0;
    check('DEV3-idempotent', 'a second run starts no second server (pid file unchanged, said skipped=present) and still ends PASS', r3.status === 0 && /§DEV_SERVE port=\d+ listening=Y serves=this tree skipped=present/.test(r3.stdout) && pid3 === pid && !/started pid=/.test(r3.stdout), { out: r3.stdout.slice(-300), pid, pid3 });
    // ── DEV9 (JASAD D2): the dictionary: the first real run built it, the second says skipped=fresh, a touched app file makes the next run rebuild; red: a deleted one is rebuilt
    const meta = () => { try { return fs.statSync(DICT).mtimeMs; } catch (e) { return 0; } };
    check('DEV9-dict-built', 'the first real run builds the Code Dictionary into $CODE_FACTS_DICT (§DEV_DICT built)', /§DEV_DICT built why=missing /.test(r2.stdout) && fs.existsSync(DICT) && fs.statSync(DICT).size > 1e5, (r2.stdout.match(/§DEV_DICT[^\n]*/) || [''])[0]);
    check('DEV9-dict-fresh', 'the second run builds nothing (§DEV_DICT skipped=fresh)', /§DEV_DICT skipped=fresh /.test(r3.stdout), (r3.stdout.match(/§DEV_DICT[^\n]*/) || [''])[0]);
    const m0 = meta(), touched = path.join(ROOT, 'viewer', 'scene.js'), keepT = fs.statSync(touched); fs.utimesSync(touched, new Date(), new Date());
    const r9 = dev(['--no-code', '--port', String(p1)]); fs.utimesSync(touched, keepT.atime, keepT.mtime);
    check('DEV9-dict-touched', 'a touched app file (viewer/scene.js, its time only) makes the next run rebuild (why=stale-files)', /§DEV_DICT built why=stale-files /.test(r9.stdout) && meta() > m0, (r9.stdout.match(/§DEV_DICT[^\n]*/) || [''])[0]);
    fs.rmSync(DICT, { force: true }); const r9b = dev(['--no-code', '--port', String(p1)]);
    check('DEV9-dict-red-deleted', 'red: a deleted dictionary is rebuilt (why=missing), not reported present or fresh', /§DEV_DICT built why=missing /.test(r9b.stdout) && !/§DEV_DICT skipped/.test(r9b.stdout) && fs.existsSync(DICT), (r9b.stdout.match(/§DEV_DICT[^\n]*/) || [''])[0]);
    // ── DEV4: a port that serves ANOTHER tree is named, not taken over ──
    const other = fs.mkdtempSync(path.join(os.tmpdir(), 'devs-other-')); fs.mkdirSync(path.join(other, 'devtools', 'hover'), { recursive: true }); fs.writeFileSync(path.join(other, 'devtools', 'hover', 'erp_index.json'), JSON.stringify({ root: '/some/other/tree', entries: [] }));
    const p4 = await freePort(), srv = cp.spawn('python3', ['-m', 'http.server', String(p4), '--bind', '127.0.0.1'], { cwd: other, stdio: 'ignore', detached: true }); srv.unref(); pids.push(srv.pid);
    for (let i = 0; i < 40 && !(await listening(p4)); i++) await new Promise((r) => setTimeout(r, 150));
    const pidBefore = fs.existsSync(PIDF) ? fs.readFileSync(PIDF, 'utf8') : '', r4 = dev(['--no-code', '--port', String(p4)]);
    check('DEV4-other-tree', 'a port already serving another tree is reported as ANOTHER tree with its root, ends FAIL with a gap and a fix, and no server was started over it', r4.status === 1 && /§DEV_SERVE port=\d+ listening=Y serves=ANOTHER tree \/some\/other\/tree/.test(r4.stdout) && /§DEV_GAP step=D3/.test(r4.stdout) && (fs.existsSync(PIDF) ? fs.readFileSync(PIDF, 'utf8') : '') === pidBefore && (await get(p4, '/devtools/hover/erp_index.json')).j.root === '/some/other/tree', { out: r4.stdout.slice(-400), status: r4.status });
    fs.rmSync(other, { recursive: true, force: true });
    // ── DEV8: the guide names the command and its flags are the script's ──
    let guide = process.env.GUIDE ? fs.readFileSync(process.env.GUIDE, 'utf8') : null;
    if (!guide) { const c = path.join(ROOT, '..', 'bim-compiler'); const r = cp.spawnSync('git', ['-C', c, 'show', 'origin/master:docs/DeveloperGuide.md'], { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status === 0) guide = r.stdout; }
    if (!guide) { incon++; say('§DEVS-DEV8 INCONCLUSIVE why=no Developer Guide found (set GUIDE=<path> or have bim-compiler beside this tree)'); }
    else {
      const flags = (fs.readFileSync(DEV, 'utf8').match(/node scripts\/dev\.js ((?:\[[^\]]+\] ?)+)/) || [0, ''])[1].match(/--[a-z-]+/g) || [];
      check('DEV8-guide', 'the Developer Guide names `node scripts/dev.js`, the System Admin process "Developer Tools (VS Code)", and every flag the script documents (' + flags.join(' ') + ')', /node scripts\/dev\.js/.test(guide) && /Developer Tools \(VS Code\)/.test(guide) && flags.length >= 4 && flags.every((f) => guide.includes(f)), { flags });
    }
  } finally { pids.forEach((p) => { try { process.kill(-p, 'SIGTERM'); } catch (e) { try { process.kill(p, 'SIGTERM'); } catch (e2) { /* gone */ } } }); try { fs.rmSync(PIDF, { force: true }); } catch (e) { /* none */ } }
  say('§DEVS verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : incon ? 'PASS-WITH-INCONCLUSIVE' : 'PASS') + ' judged=' + judged + ' failed=' + failed + ' inconclusive=' + incon);
  process.exit(failed ? 1 : 0);
})();
