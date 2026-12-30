#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-RELEASE-JASAD-NOTE (bim-compiler prompts/JASAD_ROADMAP.md letter M, M3; bim-ootb #4263).
// Read the log after every run: the exit code is not evidence. Verdict line:
//   §RELEASE_JASAD_W appended= idempotent= body_kept= text_same= workflow_step= no_machine_path= red= verdict=PASS|FAIL|INCONCLUSIVE
// ISSUE THIS PROVES OR DISPROVES: "a release's notes end with JASAD.md, once, and the release's own notes are not changed".
// PROVES: scripts/release_jasad_note.js, JASAD.md
// The independent side: a stand-in `gh` written HERE (it keeps a release body in a file and records every call), and a plain text read of the
// two workflow files. RED CONTROLS: an edit that fails must fail the script · a workflow text without the step must be judged N.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), SCRIPT = path.join(ROOT, 'scripts', 'release_jasad_note.js');
const say = l => console.log(l);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jasadnote-w-')), bin = path.join(tmp, 'bin'); fs.mkdirSync(bin);
const BODY = path.join(tmp, 'body.md'), CALLS = path.join(tmp, 'calls.log');
// the stand-in: `gh release view <tag> --json body --jq .body` prints the kept body; `gh release edit <tag> --notes-file <f>` replaces it (or fails when GH_STUB_FAIL_EDIT=1)
fs.writeFileSync(path.join(bin, 'gh'), `#!/usr/bin/env bash
echo "$@" >> "${CALLS}"
if [ "$1 $2" = "release view" ]; then cat "${BODY}"; exit 0; fi
if [ "$1 $2" = "release edit" ]; then [ "$GH_STUB_FAIL_EDIT" = "1" ] && { echo "stub: edit refused" >&2; exit 1; }; cp "$5" "${BODY}"; exit 0; fi
exit 2
`, { mode: 0o755 });
const run = env => cp.spawnSync(process.execPath, [SCRIPT, 'v9.9.9'], { encoding: 'utf8', env: Object.assign({}, process.env, { PATH: bin + path.delimiter + process.env.PATH }, env || {}) });
const calls = () => { try { return fs.readFileSync(CALLS, 'utf8').split('\n').filter(Boolean); } catch (e) { return []; } };

const OWN = '## [9.9.9] (2026-12-22)\n\n### Features\n\n* a change (#1)\n\n* é — a line with other letters';
const jasad = fs.readFileSync(path.join(ROOT, 'JASAD.md'), 'utf8').trim();
fs.writeFileSync(BODY, OWN + '\n');
const r1 = run(), after1 = fs.readFileSync(BODY, 'utf8'), edits1 = calls().filter(c => c.startsWith('release edit')).length;
const appended = r1.status === 0 && /action=appended .*verdict=PASS/.test(r1.stdout) && edits1 === 1 && (after1.match(/<!-- JASAD-NOTE -->/g) || []).length === 1;
const bodyKept = after1.startsWith(OWN + '\n');
const textSame = after1.trim().endsWith(jasad) && after1.split('<!-- JASAD-NOTE -->\n')[1].trim() === jasad;
const r2 = run(), after2 = fs.readFileSync(BODY, 'utf8'), edits2 = calls().filter(c => c.startsWith('release edit')).length;
const idempotent = r2.status === 0 && /action=already .*verdict=PASS/.test(r2.stdout) && edits2 === 1 && after2 === after1;

// the workflows: the step sits after the add-on's attach step, under the same condition, in both files (plain text)
const stepIn = text => { const a = text.indexOf('node devtools/vscode/pack.js --attach "${{ steps.release.outputs.tag_name }}"'), b = text.indexOf('node scripts/release_jasad_note.js "${{ steps.release.outputs.tag_name }}"');
  if (a < 0 || b < a) return false; const step = text.slice(text.lastIndexOf('- name:', b), b); return step.includes('if: ${{ steps.release.outputs.release_created }}') && step.includes('GH_TOKEN'); };
const WF = ['release-please.yml', 'auto-publish-release.yml'].map(f => fs.readFileSync(path.join(ROOT, '.github', 'workflows', f), 'utf8'));
const wfN = WF.filter(stepIn).length;
const noPath = !/\/home\/|\/tmp\/|~\//.test(jasad);

// red controls
fs.writeFileSync(BODY, OWN + '\n');
const r3 = run({ GH_STUB_FAIL_EDIT: '1' }), red1 = r3.status !== 0 && /verdict=FAIL/.test(r3.stdout) && fs.readFileSync(BODY, 'utf8') === OWN + '\n';
const red2 = !stepIn(WF[0].replace(/node scripts\/release_jasad_note\.js[^\n]*\n/, ''));
const red = [red1, red2].filter(Boolean).length;
say(`  ${red1 ? 'PASS' : 'FAIL'} red: a refused edit fails the script and leaves the notes as they were`);
say(`  ${red2 ? 'PASS' : 'FAIL'} red: a workflow without the step is judged N`);
fs.rmSync(tmp, { recursive: true, force: true });

const judged = jasad.length > 0 && calls !== null;
const verdict = !judged ? 'INCONCLUSIVE' : (appended && idempotent && bodyKept && textSame && wfN === 2 && noPath && red === 2) ? 'PASS' : 'FAIL';
say(`§RELEASE_JASAD_W appended=${appended ? 'Y' : 'N'} idempotent=${idempotent ? 'Y' : 'N'} body_kept=${bodyKept ? 'Y' : 'N'} text_same=${textSame ? 'Y' : 'N'} workflow_step=${wfN}/2 no_machine_path=${noPath ? 'Y' : 'N'} jasad_bytes=${jasad.length} red=${red}/2 verdict=${verdict}`);
process.exit(verdict === 'PASS' ? 0 : 1);
