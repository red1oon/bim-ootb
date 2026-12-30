// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SELFHOST-NO-BEACON. Proves/disproves: "a downloaded self-host copy still reports to the owner's GoatCounter" (BIMCompiler#98, owner:
// "strip it from the self-host zip too"). Builds the archive a GitHub `main.zip` would be (every tracked file under bim-ootb-main/), emits the REAL installer
// script from common/about_diy.js, runs it in a scratch HOME with stubbed curl / python3 -m http.server / open, then greps EVERY .html page of the unpacked copy.
// Read the log: §SELFHOST lines. INCONCLUSIVE (never PASS) when unzip/bash/python3 are missing or the installer was not run to the end.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const ROOT = path.join(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'selfhost_'));
const sh = (c, o) => cp.spawnSync('bash', ['-c', c], Object.assign({ encoding: 'utf8', cwd: tmp }, o || {}));
for (const t of ['unzip', 'zip', 'python3', 'git']) if (sh('command -v ' + t).status) { console.log('§SELFHOST_VERDICT INCONCLUSIVE missing tool ' + t); process.exit(2); }
// 1. the archive: tracked + new files of the working tree, under bim-ootb-main/ (what GitHub's archive of main contains)
const files = cp.execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f)) && fs.statSync(path.join(ROOT, f)).isFile() && !fs.lstatSync(path.join(ROOT, f)).isSymbolicLink());
const stage = path.join(tmp, 'stage', 'bim-ootb-main');
for (const f of files) { fs.mkdirSync(path.dirname(path.join(stage, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(stage, f)); }
const z = sh('cd stage && zip -qr ../main.zip bim-ootb-main'); if (z.status) { console.log('§SELFHOST_VERDICT INCONCLUSIVE zip failed ' + z.stderr); process.exit(2); }
// 2. the installer exactly as the About box emits it
const src = fs.readFileSync(path.join(ROOT, 'common', 'about_diy.js'), 'utf8');
const i = src.indexOf("['#!/usr/bin/env bash'"), j = src.indexOf("].join('\\n')", i);
if (i < 0 || j < 0) { console.log('§SELFHOST_VERDICT INCONCLUSIVE no installer array'); process.exit(2); }
const REPO_ZIP = 'https://example.invalid/main.zip';
fs.writeFileSync(path.join(tmp, 'install.sh'), eval(src.slice(i, j + 1) + ".join('\\n')") + '\n');
// 3. stubs: curl copies the archive; `python3 -m http.server` returns at once (the real python3 still runs the strip script); open/xdg-open do nothing
const bin = path.join(tmp, 'bin'); fs.mkdirSync(bin);
const put = (n, body) => { fs.writeFileSync(path.join(bin, n), '#!/usr/bin/env bash\n' + body + '\n', { mode: 0o755 }); };
const realPy = sh('command -v python3').stdout.trim();
put('curl', 'while [ $# -gt 0 ]; do [ "$1" = "-o" ] && out="$2"; shift; done; cp "' + path.join(tmp, 'main.zip') + '" "$out"');
put('python3', '[ "$1" = "-m" ] && { echo "§SELFHOST stub: server not started"; exit 0; }; exec ' + realPy + ' "$@"');
put('xdg-open', 'exit 0'); put('open', 'exit 0');
const home = path.join(tmp, 'home'); fs.mkdirSync(home);
const r = sh('PATH="' + bin + ':$PATH" HOME="' + home + '" OSTYPE=linux-gnu bash ' + path.join(tmp, 'install.sh'));
console.log(r.stdout.trim().split('\n').filter(l => /§SELFHOST/.test(l)).join('\n'));
if (r.status !== 0) { console.log('§SELFHOST installer rc=' + r.status + ' ' + (r.stderr || '').slice(0, 300)); console.log('§SELFHOST_VERDICT FAIL installer did not run to the end'); process.exit(1); }
// 4. the copy
const copy = path.join(home, 'bim-ootb', 'bim-ootb-main'); if (!fs.existsSync(path.join(copy, 'index.html'))) { console.log('§SELFHOST_VERDICT INCONCLUSIVE no index.html in the unpacked copy'); process.exit(2); }
const hits = [], pages = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.html?$/i.test(e.name)) { pages.push(p); if (/goatcounter|gc\.zgo\.at/i.test(fs.readFileSync(p, 'utf8'))) hits.push(path.relative(copy, p)); } } })(copy);
console.log('§SELFHOST html_pages_in_copy=' + pages.length + ' pages_with_goatcounter=' + hits.length + (hits.length ? ' ' + hits.join(',') : ''));
const live = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const liveGated = /location\.hostname!==\'red1oon\.github\.io\'/.test(live) && /data-goatcounter/.test(live);
console.log('§SELFHOST hosted source index.html still carries the gated beacon: ' + liveGated);
const ok = !hits.length && liveGated && pages.length > 20;
console.log('§SELFHOST_VERDICT ' + (ok ? 'PASS' : 'FAIL'));
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(ok ? 0 : 1);
