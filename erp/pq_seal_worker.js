// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// pq_seal_worker.js — signs one period seal with SLH-DSA off the page thread (about 6 s at SHA2-256s), for erp_pq_seal.js (bim-compiler prompts/ERPSecurity.md §34).
/* global importScripts, NobleSlhDsa */
importScripts('../common/lib/noble-slh-dsa.js');
self.onmessage = function (ev) {
  try { var d = ev.data, sig = NobleSlhDsa[d.scheme].sign(new Uint8Array(d.msg), new Uint8Array(d.sk)); self.postMessage({ sig: sig }, [sig.buffer]); }
  catch (e) { self.postMessage({ error: String(e && e.message || e) }); }
};
