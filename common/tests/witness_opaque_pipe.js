#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/* ⚠ DO NOT REMOVE — W-OPAQUE (bim-compiler prompts/ERPSecurity.md §21 D-1). READ THE LOG (§OPQ lines), the exit code is not evidence.
 * ISSUE: the opaque pipe must be a faithful pipe (round trip, list, first-writer-wins) AND must leave the carrier nothing but equal-sized, hash-named, sealed objects.
 *   O1 round trip at the size boundaries (0, 1, 100, the chunk-0 capacity +-1, one chunk, 3 chunks + 5, 100 KB)   O2 every stored object is EXACTLY `chunk` bytes
 *   O3 no stored name contains any part of the logical name, a kid-like 16-hex segment, or the word "kid"/"o"/"h"/"m" path pieces beyond s/<space>/x/<64 hex>
 *   O4 a wrong laneKey reads nothing (get null, list empty)   O5 one flipped byte in any chunk reads as absent (never as wrong data)   O6 putIfAbsent: first writer wins, a loser's tails do not corrupt the winner
 *   O7 list(prefix) returns exactly the logical names under the prefix, sorted, once each   O8 a withheld tail reads as absent   CTL the checks can fail: a plaintext-naming base is caught by O3's detector
 * Verdict §OPQ-VERDICT PASS | FAIL | INCONCLUSIVE.   Run: node common/tests/witness_opaque_pipe.js | tee <log> */
'use strict';
if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) globalThis.crypto = require('crypto').webcrypto;
var path = require('path'), nodeCrypto = require('crypto'), COMM = path.join(__dirname, '..', 'comm');
var PIPE = require(path.join(COMM, 'comm_pipe.js')), OPQ = require(path.join(COMM, 'comm_opaque_pipe.js'));
var judged = 0, fails = 0;
function ok(id, text, c, d) { judged++; if (!c) fails++; console.log('   ' + (c ? 'PASS' : 'FAIL') + ' §OPQ-' + id + ' ' + text + (d ? ' - ' + d : '')); return c; }
function eq(a, b) { return !!a && !!b && a.length === b.length && Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0; }
(async function () {
  var S = 4096, SP = nodeCrypto.randomBytes(32).toString('hex'), KID = nodeCrypto.randomBytes(8).toString('hex'), lane = new Uint8Array(nodeCrypto.randomBytes(32));
  var base = PIPE.memPipe('b'), op = OPQ.opaquePipe(base, { laneKey: lane, chunk: S });
  var L = function (t) { return 's/' + SP + '/o/' + KID + '/' + t; };
  // O1
  var sizes = [0, 1, 100, 4096 - 28 - 29 - L('x').length - 1, 4096 - 28 - 29 - L('x').length, 4096 - 28 - 29 - L('x').length + 1, 4096, 3 * 4096 + 5, 100000], bad = [];
  for (var i = 0; i < sizes.length; i++) { var pay = new Uint8Array(nodeCrypto.randomBytes(sizes[i])); await op.put(L('rt' + i), pay); var got = await op.get(L('rt' + i)); if (!eq(got, pay)) bad.push(sizes[i]); }
  ok('O1', 'round trip at ' + sizes.length + ' size boundaries', bad.length === 0, bad.length ? 'FAILED sizes ' + bad.join(',') : 'all equal');
  var absent = await op.get(L('never-written')); ok('O1b', 'an absent name reads null', absent === null);
  // O2 / O3
  var names = base._names(), lens = new Set(); for (var n of names) lens.add((await base.get(n)).length);
  ok('O2', 'every stored object is exactly ' + S + ' bytes', lens.size === 1 && lens.has(S), names.length + ' objects, distinct sizes: ' + Array.from(lens).join(','));
  var rx = new RegExp('^s/' + SP + '/x/[0-9a-f]{64}$'), leaky = names.filter(function (x) { return !rx.test(x) || x.indexOf(KID) >= 0 || x.indexOf('rt') >= 0 || /\/(o|h|r|m)\//.test(x); });
  ok('O3', 'every name is s/<space>/x/<64 hex> and carries no kid, no logical segment, no o/h/r/m path', leaky.length === 0, leaky.length + ' of ' + names.length + ' leak' + (leaky[0] ? ' e.g. ' + leaky[0].slice(0, 70) : ''));
  // O3b name INDEPENDENCE: a textual check cannot see a leak encoded as hex, so compare the SAME logical names under two different lane keys: the 64-hex names must agree only by chance (1 in 16 per position)
  // pair names by the logical name: one fresh pipe per (name, key)
  var same = 0, total = 0;
  for (var r = 0; r < 40; r++) { var lg = L('ind' + r + '-' + 'abcdefghij'.slice(r % 7)), x1 = PIPE.memPipe('x1'), x2 = PIPE.memPipe('x2'); await OPQ.opaquePipe(x1, { laneKey: new Uint8Array(nodeCrypto.randomBytes(32)), chunk: S }).put(lg, new Uint8Array([r])); await OPQ.opaquePipe(x2, { laneKey: new Uint8Array(nodeCrypto.randomBytes(32)), chunk: S }).put(lg, new Uint8Array([r]));
    var h1 = x1._names()[0].split('/').pop(), h2 = x2._names()[0].split('/').pop(); for (var c = 0; c < 64; c++) { total++; if (h1[c] === h2[c]) same++; } }
  var exp = total / 16, sd = Math.sqrt(total * (1 / 16) * (15 / 16));
  ok('O3b', 'the same logical name under two lane keys gives names that agree only by chance (no key-independent part)', same <= exp + 5 * sd, 'equal hex positions ' + same + ' of ' + total + ' (chance ' + exp.toFixed(0) + ' +- ' + sd.toFixed(1) + ', limit ' + Math.round(exp + 5 * sd) + ')');
  // CTL: the O3 detector catches a plaintext-naming base
  var ctl = ['s/' + SP + '/o/' + KID + '/h1'].filter(function (x) { return !rx.test(x) || x.indexOf(KID) >= 0; }).length === 1; ok('CTL', 'the name detector flags a plaintext-named object', ctl);
  // O4
  var wrong = OPQ.opaquePipe(base, { laneKey: new Uint8Array(nodeCrypto.randomBytes(32)), chunk: S });
  ok('O4', 'a wrong laneKey reads nothing', (await wrong.get(L('rt2'))) === null && (await wrong.list('s/' + SP + '/')).length === 0, 'get null, list empty');
  // O5
  var tp = PIPE.memPipe('t'), ot = OPQ.opaquePipe(tp, { laneKey: lane, chunk: S }), big = new Uint8Array(nodeCrypto.randomBytes(3 * S)); await ot.put(L('tamper'), big);
  var tn = tp._names(), flipped = 0, wrongData = 0, absentN = 0;
  for (var k = 0; k < tn.length; k++) { var b = new Uint8Array(await tp.get(tn[k])); b[S >> 1] ^= 1; await tp.put(tn[k], b); var g2 = await ot.get(L('tamper')); if (g2 === null) absentN++; else if (!eq(g2, big)) wrongData++; b[S >> 1] ^= 1; await tp.put(tn[k], b); flipped++; }
  ok('O5', 'a flipped byte in any chunk reads as absent, never as wrong data', flipped > 1 && wrongData === 0 && absentN === flipped, flipped + ' chunks tried, absent ' + absentN + ', wrong data ' + wrongData);
  ok('O5b', 'after restoring the bytes the value reads again', eq(await ot.get(L('tamper')), big));
  // O6
  var pb = PIPE.memPipe('p'), po = OPQ.opaquePipe(pb, { laneKey: lane, chunk: S }), A = new Uint8Array(nodeCrypto.randomBytes(3 * S)), B2 = new Uint8Array(nodeCrypto.randomBytes(3 * S));
  var w1 = await po.putIfAbsent(L('once'), A), w2 = await po.putIfAbsent(L('once'), B2);
  ok('O6', 'putIfAbsent: first writer wins, loser gets false, and the winner still reads intact', w1 === true && w2 === false && eq(await po.get(L('once')), A), 'first ' + w1 + ' second ' + w2);
  // O7
  var lo = await op.list('s/' + SP + '/o/' + KID + '/rt'), want = sizes.map(function (_, i) { return L('rt' + i); }).sort();
  ok('O7', 'list(prefix) returns exactly the logical names under the prefix, sorted, once', JSON.stringify(lo) === JSON.stringify(want), lo.length + ' of ' + want.length);
  ok('O7b', 'list with a prefix that matches nothing is empty', (await op.list('s/' + SP + '/o/' + KID + '/zzz')).length === 0);
  // O8
  var wb = PIPE.memPipe('w'), wo = OPQ.opaquePipe(wb, { laneKey: lane, chunk: S }); await wo.put(L('wh'), big); var tails = wb._names(); var any = tails[0]; wb._withhold(any);
  var gw = await wo.get(L('wh')); wb._restore(any); ok('O8', 'a withheld chunk reads as absent (never partial)', gw === null && eq(await wo.get(L('wh')), big));
  // O9 the name map survives a reload (ERPSecurity §30 F1): only NEW objects are opened, and the map is plain JSON
  var cbase = PIPE.memPipe('cache'), cw = OPQ.multiOpaquePipe(cbase, { laneKeys: [lane], chunk: S }), kb = {};
  for (var ci = 0; ci < 12; ci++) await cw.put(L('c' + ci), new Uint8Array(nodeCrypto.randomBytes(40 + ci)));
  var r1 = OPQ.multiOpaquePipe(cbase, { laneKeys: [lane], chunk: S, knownBy: kb }), l1 = await r1.list('s/' + SP + '/o/' + KID + '/c'), op1 = r1.opened();
  var kb2 = JSON.parse(JSON.stringify(kb)), r2 = OPQ.multiOpaquePipe(cbase, { laneKeys: [lane], chunk: S, knownBy: kb2 }), l2 = await r2.list('s/' + SP + '/o/' + KID + '/c'), op2 = r2.opened();
  await cw.put(L('c-new'), new Uint8Array([1, 2, 3])); var l3 = await r2.list('s/' + SP + '/o/' + KID + '/c'), op3 = r2.opened();
  var r4 = OPQ.multiOpaquePipe(cbase, { laneKeys: [lane], chunk: S }), l4 = await r4.list('s/' + SP + '/o/' + KID + '/c'), op4 = r4.opened();      // control: NO saved map -> everything opened again
  ok('O9', 'after a reload with the saved name map only NEW objects are opened (' + op1 + ' opened cold; 0 after reload; 1 for one new object; a pipe without the map opens all ' + op4 + ' again)', l1.length === 12 && JSON.stringify(l1) === JSON.stringify(l2) && op1 === 12 && op2 === 0 && l3.length === 13 && op3 === 1 && op4 === 13, 'cold ' + op1 + ', reload ' + op2 + ', +1 new ' + op3 + ', no-map control ' + op4 + ', map entries ' + Object.keys(kb2).reduce(function (a, k) { return a + Object.keys(kb2[k]).length; }, 0));
  // ── G: over the GitHub carrier (the real ghPipe against the in-process stand-in): two devices, opaque lanes ──
  var STAND = require('./gh_standin.js'), gh = await STAND.start(), api = 'http://127.0.0.1:' + gh.port, SPG = nodeCrypto.randomBytes(32).toString('hex');
  var kidA = nodeCrypto.randomBytes(8).toString('hex'), kidB = nodeCrypto.randomBytes(8).toString('hex'), laneG = new Uint8Array(nodeCrypto.randomBytes(32)), brA = nodeCrypto.randomBytes(32).toString('hex'), brB = nodeCrypto.randomBytes(32).toString('hex');
  var ghA = PIPE.ghPipe({ api: api, owner: 'o', repo: 'r', token: 't', self: kidA, minGapMs: 0, opaque: true, branch: brA }), ghB = PIPE.ghPipe({ api: api, owner: 'o', repo: 'r', token: 't', self: kidB, minGapMs: 0, opaque: true, branch: brB });
  var oA = OPQ.opaquePipe(ghA, { laneKey: laneG, chunk: S }), oB = OPQ.opaquePipe(ghB, { laneKey: laneG, chunk: S }), LG = function (k, t) { return 's/' + SPG + '/o/' + k + '/' + t; }, bigG = new Uint8Array(nodeCrypto.randomBytes(2 * S + 77));
  await oA.putMany([{ name: LG(kidA, 'bundle-1'), bytes: bigG }, { name: 'x-ignored', bytes: new Uint8Array([1]) }].slice(0, 1)); await oB.putMany([{ name: LG(kidB, 'bundle-1'), bytes: new Uint8Array([9, 9, 9]) }]);
  var seenByB = await oB.get(LG(kidA, 'bundle-1')), lsB = await oB.list('s/' + SPG + '/o/'), refsRes = await (await fetch(api + '/repos/o/r/git/matching-refs/heads/dev/')).json(), refNames = refsRes.map(function (x) { return x.ref; });
  ok('G1', 'device B reads device A\'s multi-chunk object through GitHub and lists both logical names', eq(seenByB, bigG) && lsB.length === 2, 'read ' + eq(seenByB, bigG) + ', listed ' + lsB.length);
  var carrierNames = await ghB.list(''), leakG = carrierNames.concat(refNames).filter(function (x) { return x.indexOf(kidA) >= 0 || x.indexOf(kidB) >= 0 || /\/(o|h|r|m)\//.test(x.replace(/^refs\/heads\/dev\//, '')); });
  ok('G2', 'on the GitHub carrier no tree path and no BRANCH name contains a device kid or an o/h/r/m path', leakG.length === 0 && carrierNames.length > 3 && refNames.length === 2, carrierNames.length + ' tree paths, ' + refNames.length + ' branches, leaks ' + leakG.length);
  var plain = PIPE.ghPipe({ api: api, owner: 'o', repo: 'r', token: 't', self: kidA, minGapMs: 0 }), refused = null; try { await OPQ.opaquePipe(plain, { laneKey: laneG, chunk: S }).putMany([{ name: LG(kidA, 'nope'), bytes: new Uint8Array([1]) }]); } catch (e) { refused = String(e.message); }
  ok('G3', 'without opts.opaque the unchanged ghPipe still refuses names outside the kid prefix (default behaviour is untouched)', refused !== null && /not under my prefix/.test(refused), refused ? 'refused: ' + refused.replace(/s\/[0-9a-f]{64}.*? is not/, '<name> is not').slice(0, 80) : 'NOT refused');
  gh.close();
  if (!judged) { console.log('§OPQ-VERDICT INCONCLUSIVE nothing judged'); process.exit(2); }
  console.log('§OPQ-VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + fails);
  process.exit(fails ? 3 : 0);
})().catch(function (e) { console.log('§OPQ-VERDICT INCONCLUSIVE threw ' + e.stack); process.exit(2); });
