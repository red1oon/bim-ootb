#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md, letter M (M3, revised 2026-12-22); bim-ootb #4263.
// Read the log after every run: the exit code is not evidence. Line: §RELEASE_JASAD_NOTE tag= action=appended|already verdict=PASS|FAIL
// ISSUE: a release said nothing about JASAD: what it is, why it exists, where a developer starts.
// WHAT: appends JASAD.md (the ONE copy of that text, at the top of the repository) to the notes of a release, once. The release's own notes are
//   kept as they are; a second run changes nothing (the marker line is found).
// USE:  node scripts/release_jasad_note.js <release tag>       (run by release-please.yml and auto-publish-release.yml right after the add-on is attached)
// Witness: scripts/tests/witness_release_jasad_note.js (W-RELEASE-JASAD-NOTE).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const MARK = '<!-- JASAD-NOTE -->', ROOT = path.resolve(__dirname, '..');
const say = l => console.log(l), fail = why => { say(`§RELEASE_JASAD_NOTE verdict=FAIL reason="${why}"`); process.exit(1); };

const tag = process.argv[2];
if (!tag || tag.startsWith('--')) fail('a release tag is needed');
let text; try { text = fs.readFileSync(path.join(ROOT, 'JASAD.md'), 'utf8').trim(); } catch (e) { fail('JASAD.md is not readable'); }
if (!text) fail('JASAD.md is empty');
const view = cp.spawnSync('gh', ['release', 'view', tag, '--json', 'body', '--jq', '.body'], { encoding: 'utf8' });
if (view.status !== 0) fail('gh release view ' + tag + ' failed: ' + String(view.stderr || '').trim().slice(0, 120));
const body = String(view.stdout || '').replace(/\n$/, '');
if (body.includes(MARK)) { say(`§RELEASE_JASAD_NOTE tag=${tag} action=already verdict=PASS`); process.exit(0); }
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'jasad-note-')), 'notes.md');
fs.writeFileSync(file, body + '\n\n---\n' + MARK + '\n' + text + '\n');
const edit = cp.spawnSync('gh', ['release', 'edit', tag, '--notes-file', file], { encoding: 'utf8' });
if (edit.status !== 0) fail('gh release edit ' + tag + ' failed: ' + String(edit.stderr || '').trim().slice(0, 120));
say(`§RELEASE_JASAD_NOTE tag=${tag} action=appended notes_bytes=${body.length} jasad_bytes=${text.length} verdict=PASS`);
