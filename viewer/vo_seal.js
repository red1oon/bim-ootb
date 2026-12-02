/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// vo_seal.js — §S11 SEALED VARIATION ORDER (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S11). ⚠ DO NOT REMOVE.
// A short SEAL over {building, rate pack, VO amount, op_hash of every ACTIVE edit op up to the tip}, appended to the VO's Description; verify() re-computes it and names what changed.
// PURE (the hasher is passed in: crypto.subtle in the browser, node's crypto in the witness). Holds no rate, no price, no approval step (approval is ERP-side, S9 Q2).
// HONEST LIMIT: the op-log's edge signer is a DEMO key, so the seal is tamper-EVIDENT (a silent change shows), NOT an authenticated signature. The word is "sealed", never "certified".
// Witness: viewer/tests/witness_s11_pure.js (W-S11-PURE).
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.VoSeal = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var MARK = ' | SEAL v1 ';

  // canonical JSON: keys sorted, no whitespace — the same input always gives the same bytes, whatever the insertion order.
  function canonical(o) {
    if (Array.isArray(o)) return '[' + o.map(canonical).join(',') + ']';
    if (o && typeof o === 'object') return '{' + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ':' + canonical(o[k]); }).join(',') + '}';
    return JSON.stringify(o);
  }
  function _cost(gt) { return String(Number(gt)); }   // '127.010' (issue) and 127.01 (read back from the store) are the same amount
  function _input(building, pack, cost, hashes) { return canonical({ v: 1, building: building, pack: pack, cost: _cost(cost), ops: hashes }); }

  // ops = EVERY edit op row, id order: [{id, hash, undone}] (undone ones stay in kernel_ops). At issue time: the active ones up to the tip are what the VO was made from.
  async function compose(sha, ctx) {   // ctx = {building, pack, grandTotal, ops}
    var active = (ctx.ops || []).filter(function (o) { return !o.undone; });
    if (!active.length) return null;                                   // nothing to seal: no edit behind this VO
    var tip = active[active.length - 1], seal = await sha(_input(ctx.building, ctx.pack, ctx.grandTotal, active.map(function (o) { return o.hash; })));
    return { seal: seal, tip: tip.hash, n: active.length, suffix: MARK + seal.slice(0, 16) + ' tip=' + tip.hash.slice(0, 8) + ' n=' + active.length };
  }

  function parse(desc) {
    var m = /\| SEAL v1 ([0-9a-f]{16}) tip=([0-9a-f]{8}) n=(\d+)\s*$/.exec(String(desc || ''));
    return m ? { seal16: m[1], tip8: m[2], n: Number(m[3]) } : null;
  }

  // outcome: none | cannot-check | edits-changed | amount-or-pack-changed | match   (never a guess)
  async function verify(sha, desc, ctx) {   // ctx = {building, pack, grandTotal, ops (all edit op rows, id order)}
    var p = parse(desc); if (!p) return { outcome: 'none', text: 'not sealed' };
    var all = ctx.ops || [], tip = null;
    for (var i = 0; i < all.length; i++) if (all[i].hash && all[i].hash.slice(0, 8) === p.tip8) { tip = all[i]; break; }
    if (!tip) return { outcome: 'cannot-check', text: 'sealed — cannot be checked in this session' };
    var active = all.filter(function (o) { return !o.undone && o.id <= tip.id; });
    if (active.length !== p.n) return { outcome: 'edits-changed', text: 'the edits behind this VO have changed since it was sent (undone or added)' };
    var seal = await sha(_input(ctx.building, ctx.pack, ctx.grandTotal, active.map(function (o) { return o.hash; })));
    return seal.slice(0, 16) === p.seal16 ? { outcome: 'match', text: 'sealed — matches the edits and amount it was sent with' }
      : { outcome: 'amount-or-pack-changed', text: 'the amount or the rate pack differs from when it was sent' };
  }

  return { compose: compose, verify: verify, parse: parse, canonical: canonical, MARK: MARK };
});
