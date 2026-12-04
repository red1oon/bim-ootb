// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// erp_pq_seal.js — the HYBRID SEAL on closed books (bim-compiler prompts/ERPSecurity.md §34) — Witness: W-PQ-SEAL (erp/tests/witness_pq_seal.js)
// ISSUE: every op is signed with ECDSA P-256 only; a forger with a quantum computer could re-sign an edited history. And the period-close
// signature was never stored (closePeriod returned it, period_close_ui only logged it), so a closed period carried no seal at all.
// WHAT: ONE seal per closed period over its chain tip (the SHA-256 hash chain links that tip to every op of the period), signed by BOTH the
// edge ECDSA key and an SLH-DSA-SHA2-256s key (FIPS 205, hash-based: no lattice, no curve — chosen after the 2026-11-30 lattice papers and the
// CIRG advice "hybrids that combine schemes based on different mathematical foundations"). Valid only if BOTH verify (AND), under an SLH-DSA
// key PINNED from outside the DB (the device's key store, or the downloaded seal file an auditor keeps). No pin = UNANCHORED, never OK.
// STORED AS A CONTROL OP of the books: PERIOD_SEAL, committed right after the PERIOD_CLOSE checkpoint, so it persists with the op log (the sidecar is
// rebuilt from op rows; a side table did NOT survive a reload, poc_period_close_wire W8), travels in the archive and ledger files, and sits in the chain.
//   newKey() -> {scheme, sk, pk} · message(period, tip) · SEAL_TYPE
//   await sealPeriod(db, kernel, close, ecdsa, key, opts) -> seal params   ecdsa = { sign(str)->sigHex, pubHex? }; opts.signSlh(msgBytes, sk) -> sig (a Worker in the page)
//   await verifySeals(db, kernel, { pin, ecdsaVerify(str, sigHex)->bool, ecdsaOnly? }) -> { n, ok, results:[{period, tip, ecdsa, slh, pinned, chain, verdict}] }
//   Browser: sealAfterClose(db, close, signer) (key in IndexedDB 'bim_erp_pq_seal', signs in pq_seal_worker.js, offers period-<n>-seal.json).
(function (global) {
  'use strict';
  var SCHEME = 'slh_dsa_sha2_256s', ALG = 'ecdsa-p256+slh-dsa-sha2-256s', SEAL_TYPE = 'PERIOD_SEAL';
  var LIB = global.NobleSlhDsa ||      // the page loads the lib LAZILY at seal time (_loadLib), never on boot: 58 KB only when a period is sealed
    (function () { if (typeof require !== 'function') return null; try { return require('../common/lib/noble-slh-dsa.js'); } catch (e) { return null; } })();
  function A() { if (!LIB && global.NobleSlhDsa) LIB = global.NobleSlhDsa; return LIB && LIB[SCHEME] ? LIB[SCHEME] : null; }
  function _loadLib() { if (A() || !global.document) return Promise.resolve(!!A());
    return new Promise(function (resolve) { var el = global.document.createElement('script'); el.src = '../common/lib/noble-slh-dsa.js'; el.onload = function () { resolve(!!A()); }; el.onerror = function () { resolve(false); }; (global.document.head || global.document.documentElement).appendChild(el); }); }
  function hex(u8) { return Array.prototype.map.call(new Uint8Array(u8), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(''); }
  function unhex(h) { var a = new Uint8Array(String(h).length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(String(h).substr(i * 2, 2), 16); return a; }
  function message(period, tip) { return 'bim-erp-period-seal|v1|' + period + '|' + tip; }
  function newKey() {
    var a = A(); if (!a) throw new Error('erp_pq_seal: noble-slh-dsa.js not loaded');
    var seed = globalThis.crypto.getRandomValues(new Uint8Array(a.lengths.seed)), kp = a.keygen(seed);
    return { scheme: SCHEME, sk: kp.secretKey, pk: kp.publicKey };
  }
  async function sealPeriod(db, kernel, close, ecdsa, key, opts) {
    opts = opts || {}; var a = A(); if (!a) throw new Error('erp_pq_seal: noble-slh-dsa.js not loaded');
    if (!close || close.tip == null || close.period == null) throw new Error('erp_pq_seal: no closed period to seal');
    var msg = message(close.period, close.tip), t0 = Date.now();
    var ecdsaSig = await ecdsa.sign(msg);
    var slhSig = opts.signSlh ? await opts.signSlh(new TextEncoder().encode(msg), key.sk) : a.sign(new TextEncoder().encode(msg), key.sk);
    var p = { period: close.period, sealed_tip: close.tip, alg: ALG, ecdsa_pub: ecdsa.pubHex || null, ecdsa_sig: ecdsaSig, slh_pub: hex(key.pk), slh_sig: hex(slhSig) };
    var id = kernel.commitOp(db, SEAL_TYPE, p); if (opts.ts != null) db.run('UPDATE kernel_ops SET timestamp=? WHERE id=?', [opts.ts, id]);
    var sr = await kernel.sealChain(db);
    console.log('§PQSEAL period=' + p.period + ' tip=' + String(p.sealed_tip).slice(0, 12) + '… alg=' + ALG + ' slh_sig_bytes=' + slhSig.length + ' ms=' + (Date.now() - t0) + ' stored=op#' + id + ' (' + SEAL_TYPE + ') newTip=' + String(sr.tip).slice(0, 12) + '…');
    return p;
  }
  async function verifySeals(db, kernel, opts) {
    opts = opts || {}; var a = A(), out = { n: 0, ok: 0, results: [], anchor: opts.pin ? 'external' : 'none' };
    var chain = kernel ? await kernel.verifyChain(db) : { ok: false };
    var r = db.exec('SELECT id, parameters, prev_hash FROM kernel_ops ORDER BY id'), rows = r.length ? r[0].values : [], hashes = {};
    var hr = db.exec('SELECT op_hash FROM kernel_ops WHERE op_hash IS NOT NULL'); (hr.length ? hr[0].values : []).forEach(function (v) { hashes[v[0]] = 1; });
    var tr = db.exec("SELECT id, parameters, prev_hash FROM kernel_ops WHERE op_type='" + SEAL_TYPE + "' ORDER BY id"), seals = tr.length ? tr[0].values : [];
    out.n = seals.length;
    for (var i = 0; i < seals.length; i++) {
      var s; try { s = JSON.parse(seals[i][1]); } catch (e) { s = {}; }
      var msg = message(s.period, s.sealed_tip), res = { period: s.period, tip: s.sealed_tip };
      try { res.ecdsa = !!(opts.ecdsaVerify && await opts.ecdsaVerify(msg, s.ecdsa_sig)); } catch (e) { res.ecdsa = false; }
      try { res.slh = !!(a && a.verify(unhex(s.slh_sig), new TextEncoder().encode(msg), unhex(s.slh_pub))); } catch (e) { res.slh = false; }
      res.pinned = !!opts.pin && String(opts.pin).toLowerCase() === String(s.slh_pub).toLowerCase();
      res.chain = !chain.ok ? 'chain-broken' : (seals[i][2] === s.sealed_tip ? 'live' : (hashes[s.sealed_tip] ? 'live' : 'tip-not-in-chain'));
      var pq = opts.ecdsaOnly ? true : (res.slh && res.pinned);
      res.verdict = !opts.pin && !opts.ecdsaOnly ? 'UNANCHORED' : (res.ecdsa && pq && res.chain === 'live' ? 'OK' : 'REFUSED');
      if (res.verdict === 'OK') out.ok++;
      out.results.push(res);
      console.log('§PQSEAL_VERIFY period=' + s.period + ' tip=' + String(s.sealed_tip).slice(0, 12) + '… ecdsa=' + res.ecdsa + ' slh=' + res.slh + ' pinned=' + res.pinned + ' chain=' + res.chain + ' verdict=' + res.verdict + (opts.ecdsaOnly ? ' (ECDSA-ONLY verifier)' : ''));
    }
    return out;
  }

  // ── browser: key in IndexedDB, signing in a Worker (about 6 s at 256s: the page must not freeze), the seal offered as a download ──
  function _idb(op, val) {
    return new Promise(function (resolve, reject) {
      var req = global.indexedDB.open('bim_erp_pq_seal', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('keys'); };
      req.onerror = function () { reject(req.error); };
      req.onsuccess = function () { var t = req.result.transaction('keys', op === 'get' ? 'readonly' : 'readwrite'), st = t.objectStore('keys'), q = op === 'get' ? st.get('slh') : st.put(val, 'slh');
        q.onsuccess = function () { resolve(q.result); }; q.onerror = function () { reject(q.error); }; };
    });
  }
  async function loadOrMintKey() { var k = await _idb('get'); if (k && k.sk && k.pk && k.scheme === SCHEME) return k; k = newKey(); await _idb('put', k); console.log('§PQSEAL key minted scheme=' + SCHEME + ' pk=' + hex(k.pk).slice(0, 16) + '…'); return k; }
  function _workerSign(msgBytes, sk) {
    return new Promise(function (resolve, reject) {
      var w; try { w = new global.Worker('pq_seal_worker.js'); } catch (e) { resolve(A().sign(msgBytes, sk)); return; }      // no Worker: sign inline (the page waits)
      w.onmessage = function (ev) { w.terminate(); if (ev.data && ev.data.sig) resolve(new Uint8Array(ev.data.sig)); else reject(new Error((ev.data && ev.data.error) || 'seal worker failed')); };
      w.onerror = function (ev) { w.terminate(); console.log('§PQSEAL worker unavailable (' + (ev && ev.message || 'error') + '): signing on the page'); try { resolve(A().sign(msgBytes, sk)); } catch (e) { reject(e); } };      // offline/blocked worker: never leave a closed period unsealed
      w.postMessage({ scheme: SCHEME, msg: msgBytes, sk: sk });
    });
  }
  function _download(period, row) {
    try { var blob = new global.Blob([JSON.stringify({ kind: 'PERIOD_SEAL', period: period, seal: row, note: 'keep this file: its slh_pub is the pin an auditor verifies later seals against' })], { type: 'application/json' }),
      url = global.URL.createObjectURL(blob), el = global.document.createElement('a'); el.href = url; el.download = 'period-' + period + '-seal.json';
      (global.document.body || global.document.documentElement).appendChild(el); el.click(); el.remove(); setTimeout(function () { try { global.URL.revokeObjectURL(url); } catch (e) {} }, 4000); return true; } catch (e) { return false; }
  }
  // signer = period_close_ui's { signTip, _verify, pubHex? }
  async function sealAfterClose(db, kernel, close, signer) {
    if (!(await _loadLib())) { console.log('§PQSEAL_OFF noble-slh-dsa.js could not be loaded: period ' + close.period + ' is NOT sealed'); return null; }
    var key = await loadOrMintKey(), row = await sealPeriod(db, kernel, close, { sign: function (m) { return signer.signTip(m); }, pubHex: signer.pubHex }, key, { signSlh: _workerSign });
    console.log('§PQSEAL_FILE period=' + close.period + ' offered=' + _download(close.period, row));
    return row;
  }
  var API = { SCHEME: SCHEME, ALG: ALG, SEAL_TYPE: SEAL_TYPE, message: message, newKey: newKey, sealPeriod: sealPeriod, verifySeals: verifySeals, sealAfterClose: sealAfterClose, loadOrMintKey: loadOrMintKey, available: function () { return !!A(); }, hex: hex };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.ErpPqSeal = API;
})(typeof window !== 'undefined' ? window : globalThis);
