// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-INSTALLER-BASH-SYNTAX. Proves/disproves: BIMCompiler#6 "`&;` is invalid bash — the Mac/Linux self-host installer stops before the
// server starts". Takes the REAL script array out of common/about_diy.js, joins it as the page does, runs `bash -n` on it. Read the log: §INSTALLER lines.
// Prints INCONCLUSIVE (never PASS) when the array or bash is not found.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const src = fs.readFileSync(path.join(__dirname, '..', 'common', 'about_diy.js'), 'utf8');
const i = src.indexOf("['#!/usr/bin/env bash'");
const j = i < 0 ? -1 : src.indexOf("].join('\\n')", i);
if (j < 0) { console.log('§INSTALLER_VERDICT INCONCLUSIVE no *nix installer array in common/about_diy.js'); process.exit(2); }
const REPO_ZIP = 'https://example.invalid/main.zip';
const script = eval(src.slice(i, j + 1) + ".join('\\n')");
const f = path.join(os.tmpdir(), 'bim_installer_' + process.pid + '.sh'); fs.writeFileSync(f, script + '\n');
const r = cp.spawnSync('bash', ['-n', f], { encoding: 'utf8' }); fs.unlinkSync(f);
if (r.error) { console.log('§INSTALLER_VERDICT INCONCLUSIVE bash not runnable: ' + r.error.message); process.exit(2); }
console.log('§INSTALLER lines=' + script.split('\n').length + ' bash -n rc=' + r.status + (r.stderr ? ' stderr=' + r.stderr.trim() : ''));
console.log('§INSTALLER_VERDICT ' + (r.status === 0 ? 'PASS' : 'FAIL'));
process.exit(r.status === 0 ? 0 : 1);
