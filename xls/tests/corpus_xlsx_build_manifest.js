#!/usr/bin/env node
// ⚠ DO NOT REMOVE - builds xls/tests/corpus_xlsx_manifest.json (the PUBLIC .xlsx corpus of bim-compiler prompts/XLS_LOCAL_EDITOR.md §X4). A one-off maintenance tool: READ THE OUTPUT.
// WHAT: lists .xlsx/.xlsm/.xlsb/.xls files of public repos AT A PINNED COMMIT (GitHub tree API via `gh`), keeps a deterministic sample (sorted path, every k-th, size-capped), downloads each from raw.githubusercontent.com
//   at that commit, records sha256 + bytes. The files are NOT committed: corpus_xlsx_fetch.js re-fetches them into an empty folder outside any code dir. NEVER add a file of the owner's; never a repo of unclear licence.
// Usage: node xls/tests/corpus_xlsx_build_manifest.js <scratch folder for the downloads>
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
var OUT = path.join(__dirname, 'corpus_xlsx_manifest.json'), DL = process.argv[2]; if (!DL) { console.error('usage: corpus_xlsx_build_manifest.js <download folder>'); process.exit(2); }
fs.mkdirSync(DL, { recursive: true });
var SOURCES = [
  { repo: 'apache/poi', branch: 'trunk', license: 'Apache-2.0 (repo LICENSE; the POI test-data ships with the Apache release)', prefix: 'test-data/spreadsheet/', quota: { xlsx: 140, xlsm: 20, xlsb: 8, xls: 12 } },
  { repo: 'jmcnamara/XlsxWriter', branch: 'main', license: 'BSD-2-Clause (repo LICENSE.txt). These are the reference files XlsxWriter compares against, made by Excel itself.', prefix: 'xlsxwriter/test/comparison/xlsx_files/', quota: { xlsx: 80 } },
  { repo: 'ClosedXML/ClosedXML', branch: 'develop', license: 'MIT (repo LICENSE)', prefix: '', quota: { xlsx: 50, xlsm: 4 } },
  { repo: 'tafia/calamine', branch: 'master', license: 'MIT (repo LICENSE-MIT)', prefix: 'tests/', quota: { xlsx: 40, xlsb: 5, xls: 4 } },
  { repo: 'pandas-dev/pandas', branch: 'main', license: 'BSD-3-Clause (repo LICENSE)', prefix: 'pandas/tests/io/data/excel/', quota: { xlsx: 20, xlsm: 3, xlsb: 3, xls: 2 } },
  { repo: 'LibreOffice/core', branch: 'master', license: 'MPL-2.0 (repo COPYING.MPL; sc/qa test documents, written by LibreOffice itself or by Excel)', treeRoot: 'sc', prefix: 'sc/qa/', quota: { xlsx: 90, xlsm: 5 } }
];
function gh(args) { var o = cp.spawnSync('gh', ['api'].concat(args), { encoding: 'utf8', maxBuffer: 1 << 28 }); if (o.status !== 0) throw new Error('gh api ' + args.join(' ') + ': ' + o.stderr.slice(0, 200)); return o.stdout; }
function sha256(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
var man = { note: 'XLS_LOCAL_EDITOR §X4: a PUBLIC .xlsx corpus NOT made by us, used only as untrusted measurement input (never committed, never edited in place on disk). Fetch with node xls/tests/corpus_xlsx_fetch.js <empty folder outside any code dir>. Licences are the repos\' own, checked 2026-12-02; no file was audited individually.', built: '2026-12-02', sources: [], files: [] };
SOURCES.forEach(function (S, si) {
  var sha = gh(['repos/' + S.repo + '/commits/' + S.branch, '--jq', '.sha']).trim();
  var tree = JSON.parse(gh(['repos/' + S.repo + '/git/trees/' + sha + (S.treeRoot ? ':' + S.treeRoot : '') + '?recursive=1']));   // a huge repo: ask for one subtree
  if (S.treeRoot) tree.tree.forEach(function (t) { t.path = S.treeRoot + '/' + t.path; });
  var cand = tree.tree.filter(function (t) { return t.type === 'blob' && t.path.indexOf(S.prefix) === 0 && /\.(xlsx|xlsm|xlsb|xls)$/i.test(t.path) && !/themes\//.test(t.path); });
  man.sources.push({ repo: S.repo, commit: sha, license: S.license, raw: 'https://raw.githubusercontent.com/' + S.repo + '/' + sha + '/', truncatedTree: !!tree.truncated });
  Object.keys(S.quota).forEach(function (ext) {
    var cap = ext === 'xls' ? 600000 : 1500000, list = cand.filter(function (t) { return t.path.toLowerCase().slice(-ext.length - 1) === '.' + ext && t.size <= cap; }).sort(function (a, b) { return a.path < b.path ? -1 : 1; });
    var q = S.quota[ext], step = Math.max(1, list.length / q), pick = []; for (var i = 0; i < list.length && pick.length < q; i += step) pick.push(list[Math.floor(i)]);
    pick.forEach(function (t) {
      var url = man.sources[si].raw + t.path.split('/').map(encodeURIComponent).join('/'), f = path.join(DL, 'dl_' + man.files.length);
      var o = cp.spawnSync('curl', ['-sfL', '--max-time', '60', '-o', f, url]); if (o.status !== 0) { console.log('skip (download failed) ' + S.repo + ' ' + t.path); return; }
      var b = fs.readFileSync(f); man.files.push({ src: si, path: t.path, ext: ext, bytes: b.length, sha256: sha256(b) });
    });
    console.log(S.repo + ' ' + ext + ' candidates=' + list.length + ' picked=' + pick.length);
  });
});
fs.writeFileSync(OUT, JSON.stringify(man, null, 1) + '\n');
console.log('§XLPC-MANIFEST files=' + man.files.length + ' sources=' + man.sources.length + ' -> ' + OUT);
