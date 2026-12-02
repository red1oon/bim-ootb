#!/usr/bin/env node
// ⚠ DO NOT REMOVE - re-fetches the PUBLIC .xlsx corpus named by corpus_xlsx_manifest.json into an EMPTY folder OUTSIDE any code dir (like pdf/tests/corpus_edit_pages.js's set). READ the output: a sha256 mismatch is reported, never ignored.
// Files are named <n>.<ext> (n = index in the manifest); no source file name is kept in the folder. Usage: node xls/tests/corpus_xlsx_fetch.js <empty folder>
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
var DIR = process.argv[2]; if (!DIR) { console.error('usage: corpus_xlsx_fetch.js <empty folder>'); process.exit(2); }
fs.mkdirSync(DIR, { recursive: true }); if (fs.readdirSync(DIR).length) { console.error('§XLPC-FETCH the folder is not empty: ' + DIR); process.exit(2); }
var man = JSON.parse(fs.readFileSync(path.join(__dirname, 'corpus_xlsx_manifest.json'), 'utf8')), ok = 0, bad = 0, miss = 0;
man.files.forEach(function (f, i) {
  var S = man.sources[f.src], url = S.raw + f.path.split('/').map(encodeURIComponent).join('/'), out = path.join(DIR, i + '.' + f.ext);
  var o = cp.spawnSync('curl', ['-sfL', '--max-time', '60', '-o', out, url]); if (o.status !== 0) { miss++; console.log('§XLPC-FETCH-MISS index=' + i + ' repo=' + S.repo); return; }
  if (crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex') !== f.sha256) { bad++; fs.unlinkSync(out); console.log('§XLPC-FETCH-SHA-MISMATCH index=' + i + ' repo=' + S.repo); return; } ok++;
});
console.log('§XLPC-FETCH files=' + man.files.length + ' ok=' + ok + ' shaMismatch=' + bad + ' missing=' + miss);
process.exit(bad || miss ? 1 : 0);
