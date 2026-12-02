// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// verify.js - "Verify this file": what a PDF says about itself, in plain words, as FACTS (no verdict words). PURE (node + browser, UMD): no DOM, no PDF parser.
// Implementing bim-compiler prompts/PDF_EDITING_BASICS.md F2 (F2.2 R1-R4) - Witness: W-VERIFY (pdf/tests/witness_verify.js).
// One owner per question: the chain and its binding to the printed figures = PdfHistory.check (handed in as the result `c`, facts via PdfHistory.facts); the file's hash = sha256() here (WebCrypto, of the bytes handed in:
//   the file AS OPENED); the signature facts = sigFacts() (a count of /FT /Sig, /Type /Sig and /ByteRange in the bytes as stored). Nothing is checked about certificates and nothing is praised or condemned.
// This proves CONSISTENCY of the file with its own record, NOT who made it: the actor names are as typed. The words below never claim a signature, safety, authenticity or validity (witness VF6 holds the list).
// sha256(bytes) -> Promise<hex>   sigFacts(bytes) -> { fields, dicts, byteRanges, compressed }   describe(facts, sha, sig) -> { state, title, lines:[...], sha, sig }   report(PH, c, bytes) -> Promise<describe(...)>
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Verify = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SCOPE = 'This shows whether the file agrees with its own record. It does not show who made it: the names in the record are as typed.';
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  async function sha256(bytes) {
    var c = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto : (typeof require === 'function' ? require('crypto').webcrypto : null);
    if (!c || !c.subtle) throw new Error('verify: no WebCrypto (crypto.subtle) on this host');
    var d = new Uint8Array(await c.subtle.digest('SHA-256', bytes)), h = ''; for (var i = 0; i < d.length; i++) h += (d[i] < 16 ? '0' : '') + d[i].toString(16);
    return h;
  }
  // signature facts, from the file's bytes as stored: a field of type /Sig, a signature dictionary (/Type /Sig), a /ByteRange. Objects kept inside a compressed object stream (/ObjStm) are not unpacked: said, not guessed.
  function sigFacts(bytes) {
    var s = ''; for (var i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(bytes.length, i + 32768)));
    var n = function (re) { var m = s.match(re); return m ? m.length : 0; };
    return { fields: n(/\/FT\s*\/Sig(?![A-Za-z0-9])/g), dicts: n(/\/Type\s*\/Sig(?![A-Za-z0-9])/g), byteRanges: n(/\/ByteRange\s*\[/g), compressed: /\/Type\s*\/ObjStm(?![A-Za-z0-9])/.test(s) };
  }
  function when(at) { return String(at || '').replace('T', ' ').replace(/\.\d+Z$/, 'Z'); }
  function who(e) { return e.actor + ', ' + when(e.at); }
  function sigLines(g) {
    var out = [];
    if (g.fields || g.dicts || g.byteRanges) out.push('Signature entries in the file as stored: ' + g.fields + ' signature field' + (g.fields === 1 ? '' : 's') + ' (/FT /Sig), ' + g.dicts + ' signature dictionar' + (g.dicts === 1 ? 'y' : 'ies') + ' (/Type /Sig), ' + g.byteRanges + ' /ByteRange. This page does not check certificates.');
    else out.push('No signature fields or /ByteRange were found in the file as stored (/FT /Sig, /Type /Sig, /ByteRange). This page does not check certificates.');
    if (g.compressed) out.push('Some objects of this file are stored compressed (/ObjStm); a signature kept inside them is not looked for.');
    return out;
  }
  var NO_HISTORY = 'This file carries no history of its own (an ordinary PDF carries none), so there is no record inside it to compare with.';
  // the panel's words for one file: facts = PdfHistory.facts(check result)
  function describe(f, sha, sig) {
    var L = [], title;
    if (f.state === 'none') {
      title = 'No history inside this file'; /*MUT-VERIFIED*/
      L.push(NO_HISTORY);
      L.push('To compare it with a number someone gave you, ask them for the SHA-256 of the same file: equal numbers mean the same bytes; one changed byte gives a different number.');
    } else if (f.state === 'ok') {
      title = 'The record inside this file is intact';
      L.push('The history inside this file has ' + f.entries + (f.entries === 1 ? ' entry' : ' entries') + ', each linked to the one before.');
      L.push('First entry: ' + who(f.first) + ' (as recorded). Last entry: ' + who(f.last) + ' (as recorded).');
      L.push('Fingerprints: first entry ' + f.genesis + ', last entry ' + f.head + '.');
      L.push('The figures printed on the pages now equal the latest recorded state (' + f.cells + ' cells compared on ' + (f.pages.length === 1 ? 'page ' : 'pages ') + f.pages.join(', ') + ').');
    } else if (f.state === 'mismatch') {
      var d = f.firstDiff, show = function (v) { return v === null ? '(nothing)' : '"' + v + '"'; };
      title = 'The record is intact, but the printed text is different';
      L.push('The history inside this file has ' + f.entries + (f.entries === 1 ? ' entry' : ' entries') + ' and agrees with itself, but the printed text of the pages is not what it recorded.');
      L.push('First difference: page ' + d.page + ', cell ' + d.cell + ' prints ' + show(d.printed) + '; the record says ' + show(d.recorded) + '. ' + f.differ + ' of ' + f.cells + ' cells differ.');
      L.push(f.kind === 'other-file' ? 'A cell is present on one side and missing on the other: the record may belong to a different document.' : 'The text of this file was changed outside this page after the record was made.');
      L.push('Fingerprints of the record: first entry ' + f.genesis + ', last entry ' + f.head + '. Last entry: ' + who(f.last) + ' (as recorded).');
    } else {
      title = 'The record inside this file does not agree with itself';
      L.push('The history inside this file has ' + f.entries + (f.entries === 1 ? ' entry' : ' entries') + ' and breaks at entry ' + f.brokenAt /*MUT-ENTRYNO*/ + ' of ' + f.entries + ' (' + f.why + ').');
    }
    L = L.concat(sigLines(sig));
    L.push('SHA-256 of the file as opened: ' + sha);
    L.push(SCOPE);
    return { state: f.state, title: title, lines: L, sha: sha, sig: sig, facts: f };
  }
  async function report(PH, c, bytes) {
    var sha = await sha256(bytes /*MUT-HASHOTHER*/), sig = sigFacts(bytes), f = PH.facts(c), r = describe(f, sha, sig);
    log('§VERIFY state=' + r.state + ' entries=' + f.entries + (f.state === 'ok' || f.state === 'mismatch' ? ' genesis=' + f.genesis + ' head=' + f.head + ' first="' + who(f.first) + '" last="' + who(f.last) + '"' : '') + (f.state === 'broken' ? ' brokenAt=' + f.brokenAt : '') +
      (f.firstDiff ? ' diff=p' + f.firstDiff.page + '!' + f.firstDiff.cell + ' differ=' + f.differ + ' of=' + f.cells : '') + ' sha256=' + sha + ' sigFields=' + sig.fields + ' sigDicts=' + sig.dicts + ' byteRanges=' + sig.byteRanges + ' compressed=' + sig.compressed + ' bytes=' + bytes.length);
    return r;
  }
  return { sha256: sha256, sigFacts: sigFacts, describe: describe, report: report, SCOPE: SCOPE, NO_HISTORY: NO_HISTORY };
});
