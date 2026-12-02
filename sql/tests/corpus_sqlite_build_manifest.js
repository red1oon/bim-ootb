#!/usr/bin/env node
// ⚠ DO NOT REMOVE - builds sql/tests/corpus_sqlite_manifest.json (the PUBLIC SQLite corpus of bim-compiler prompts/SQL_LOCAL_EDITOR.md §S4). A one-off maintenance tool: READ THE OUTPUT.
// WHAT: takes a candidate list (tab-separated: repo, path, bytes, gitBlobSha - made by the GitHub tree API, db-like file extensions only), keeps repos whose licence is on the permissive list
//   (GitHub's SPDX id, plus two manual notes below), pins each repo at its CURRENT head commit, downloads each file from raw.githubusercontent.com at that commit, records sha256 + bytes. Files are NOT
//   committed: corpus_sqlite_fetch.js re-fetches them into an empty folder outside any code dir. NEVER add a file of the owner's; never a repo of unclear licence; no browser/app profile DB.
// Usage: node sql/tests/corpus_sqlite_build_manifest.js <candidates.tsv> <scratch folder for the downloads>
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
var CAND = process.argv[2], DL = process.argv[3]; if (!CAND || !DL) { console.error('usage: corpus_sqlite_build_manifest.js <candidates.tsv> <download folder>'); process.exit(2); }
fs.mkdirSync(DL, { recursive: true });
var OK_SPDX = /^(MIT|Apache-2\.0|BSD-2-Clause|BSD-3-Clause|Unlicense|CC0-1\.0|ISC|CC-BY-4\.0|CC-BY-SA-4\.0|0BSD|MPL-2\.0)$/;
var MANUAL = { 'sqlite/sqlite': 'Public domain (https://sqlite.org/copyright.html)', 'lerocha/chinook-database': 'MIT (its LICENSE.md text; GitHub reports NOASSERTION)', 'sql-js/sql.js': 'MIT (its LICENSE; GitHub reports NOASSERTION)' };
var PER_REPO = 24, MAX_BYTES = 40 * 1024 * 1024, MIN_BYTES = 512;
function sh(args) { var o = cp.spawnSync('gh', args, { encoding: 'utf8' }); return o.status === 0 ? o.stdout.trim() : ''; }
var rows = fs.readFileSync(CAND, 'utf8').split('\n').filter(Boolean).map(function (l) { return l.split('\t'); }).filter(function (r) { return r[1] !== 'TRUNCATED'; });
var byRepo = {}; rows.forEach(function (r) { (byRepo[r[0]] = byRepo[r[0]] || []).push({ path: r[1], bytes: Number(r[2]), blob: r[3] }); });
var seenBlob = {}, sources = [], files = [], skipped = {};
Object.keys(byRepo).sort().forEach(function (repo) {
  var spdx = sh(['api', 'repos/' + repo, '--jq', '.license.spdx_id // "NONE"']), lic = MANUAL[repo] || (OK_SPDX.test(spdx) ? spdx + ' (the repo\'s licence as GitHub reports it)' : null);
  if (!lic) { skipped[repo] = 'licence ' + spdx; return; }
  var branch = sh(['api', 'repos/' + repo, '--jq', '.default_branch']), commit = sh(['api', 'repos/' + repo + '/commits/' + branch, '--jq', '.sha']);
  if (!commit) { skipped[repo] = 'no commit'; return; }
  var list = byRepo[repo].filter(function (f) { return f.bytes >= MIN_BYTES && f.bytes <= MAX_BYTES && !seenBlob[f.blob]; }).sort(function (a, b) { return a.path < b.path ? -1 : 1; });
  var step = Math.max(1, Math.ceil(list.length / PER_REPO)); list = list.filter(function (f, i) { return i % step === 0; }).slice(0, PER_REPO);
  var src = { repo: repo, commit: commit, license: lic, raw: 'https://raw.githubusercontent.com/' + repo + '/' + commit + '/' }, si = sources.length, kept = 0;
  list.forEach(function (f) {
    var out = path.join(DL, 'dl.bin'), o = cp.spawnSync('curl', ['-sfL', '--max-time', '120', '-o', out, src.raw + f.path.split('/').map(encodeURIComponent).join('/')]);
    if (o.status !== 0) return; var b = fs.readFileSync(out); if (b.length !== f.bytes) return;
    var sha = crypto.createHash('sha256').update(b).digest('hex'); if (files.some(function (x) { return x.sha256 === sha; })) return;
    seenBlob[f.blob] = 1; files.push({ src: si, path: f.path, bytes: b.length, sha256: sha }); kept++;
  });
  if (kept) sources.push(src); else skipped[repo] = 'nothing downloadable';
});
fs.writeFileSync(path.join(__dirname, 'corpus_sqlite_manifest.json'), JSON.stringify({
  note: 'SQL_LOCAL_EDITOR §S4: a PUBLIC SQLite corpus NOT made by us, used only as untrusted measurement input (never committed, never edited in place on disk). Fetch with node sql/tests/corpus_sqlite_fetch.js <empty folder outside any code dir>. Licences are the repos\' own, checked ' + new Date().toISOString().slice(0, 10) + '; no file was audited individually; no file of the owner and no browser/app profile database is in it.',
  built: new Date().toISOString().slice(0, 10), sources: sources, files: files }, null, 1));
console.log('§SQC-MANIFEST sources=' + sources.length + ' files=' + files.length + ' bytes=' + files.reduce(function (s, f) { return s + f.bytes; }, 0) + ' skippedRepos=' + JSON.stringify(skipped));
