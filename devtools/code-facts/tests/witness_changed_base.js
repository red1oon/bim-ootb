#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-CHANGED-BASE (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §CI-WASTE W1). READ THE LOG: §CHANGED_BASE_W must say verdict=PASS.
// PROVES: devtools/code-facts/impact.js
// ISSUE: when the base branch has moved on, `impact --changed` / the merge gate counted the BASE's new commits as this branch's change and asked for their witnesses
//   (2026-12-31: 9 Modeller witnesses asked of an ERP-only branch). Only what the branch itself changed (committed or not) may be listed.
// RED CONTROL: a plain `git diff <base>` of the same repository does list the base's file.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const IMPACT = require(path.join(__dirname, '..', 'impact.js'));
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'w_base_'));
const g = (...a) => cp.execFileSync('git', ['-C', d, '-c', 'user.name=w', '-c', 'user.email=w@w', ...a], { encoding: 'utf8' });
const put = (f, t) => fs.writeFileSync(path.join(d, f), t);
g('init', '-q', '-b', 'main'); put('mine.js', 'a\n'); put('theirs.js', 'a\n'); put('dirty.js', 'a\n'); g('add', '.'); g('commit', '-qm', '1');
g('switch', '-qc', 'work'); put('mine.js', 'b\n'); g('commit', '-qam', 'mine');
g('switch', '-q', 'main'); put('theirs.js', 'b\n'); g('commit', '-qam', 'theirs'); g('switch', '-q', 'work'); put('dirty.js', 'b\n');
const got = [...IMPACT.changedLines(d, 'main').keys()].sort().join(), plain = g('diff', '--name-only', 'main').trim().split('\n').sort().join();
let bad = false; try { IMPACT.changedLines(d, 'no_such_ref'); } catch (e) { bad = true; }
fs.rmSync(d, { recursive: true, force: true });
const ok = got === 'dirty.js,mine.js', red = plain.includes('theirs.js'), verdict = ok && red && bad ? 'PASS' : 'FAIL';
console.log(`§CHANGED_BASE_W listed=${got} plain_diff=${plain} red=${red ? 'detected' : 'MISSED'} unknown_base_is_an_error=${bad ? 'Y' : 'N'} verdict=${verdict}`);
process.exit(verdict === 'PASS' ? 0 : 1);
