#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon. SPDX-License-Identifier: MIT
// corpus_forms_fetch.js - re-fetch a public corpus manifest (corpus_public_manifest.json or corpus_forms_manifest.json) into an EMPTY folder, sha256-checked.
// Usage: node pdf/tests/corpus_forms_fetch.js <manifest.json> <empty folder>      Prints COUNTS only: fetched / sha mismatch (changedAtSource) / unreachable. A file that does not match its sha256 is NOT kept.
'use strict';
var fs = require('fs'), path = require('path'), https = require('https'), crypto = require('crypto');
var man = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), dir = process.argv[3];
if (!dir) { console.error('usage: corpus_forms_fetch.js <manifest> <empty folder>'); process.exit(2); }
fs.mkdirSync(dir, { recursive: true }); if (fs.readdirSync(dir).length) { console.error('the folder must be empty'); process.exit(2); }
function get(u, hops) { return new Promise(function (res) { https.get(u, { headers: { 'User-Agent': 'corpus-fetch' } }, function (r) { if ([301, 302].indexOf(r.statusCode) >= 0 && r.headers.location && (hops || 0) < 4) { r.resume(); return res(get(new URL(r.headers.location, u).href, (hops || 0) + 1)); } if (r.statusCode !== 200) { r.resume(); return res(null); } var b = []; r.on('data', function (x) { b.push(x); }); r.on('end', function () { res(Buffer.concat(b)); }); }).on('error', function () { res(null); }); }); }
var i = 0, n = { fetched: 0, changedAtSource: 0, unreachable: 0 };
async function worker() { while (i < man.files.length) { var k = i++, f = man.files[k], u = man.sources[f.src].raw + f.path.split('/').map(encodeURIComponent).join('/'), b = await get(u); if (!b) { n.unreachable++; continue; } if (crypto.createHash('sha256').update(b).digest('hex') !== f.sha256) { n.changedAtSource++; continue; } fs.writeFileSync(path.join(dir, k + '.pdf'), b); n.fetched++; } }
Promise.all([1, 2, 3, 4, 5, 6].map(worker)).then(function () { console.log('§CORPUS-FETCH manifest=' + path.basename(process.argv[2]) + ' files=' + man.files.length + ' ' + JSON.stringify(n)); });
