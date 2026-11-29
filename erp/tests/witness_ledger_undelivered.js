#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-LEDGER-UNDELIVERED (bim-compiler prompts/MOBILE_PERF.md WO-46, the STAMP half). READ THE LOG after every run: the §W-LEDGER-UNDELIVERED lines are the verdict; the exit code is not evidence.
// THE ISSUE this proves or disproves: "a change committed through a ledger with NO delivery hook (the viewer's, viewer/request_ledger.js:36 `hooks:{}`) looks exactly like a row from before the device
//   joined a team, so the team sync can never tell it was meant to leave". The ledger itself must record the fact (erp/ledger_core.js _stampUndelivered) WITHOUT touching the signed op, and a ledger WITH
//   the hook (the ERP page) must record nothing, so its rows behave exactly as before. The CATCH-UP at Visit is NOT part of this witness: it is not built (WO-46 stop condition 1, no recorded join moment).
//   S1 a hookless commit -> the row's op_uuid is stamped (and only it); the stamp holds a time, no row content
//   S2 a hooked commit (deliverCommitted present) -> NOTHING stamped; the hook was called once with the row (the privacy case: the ERP page's rows are never stamped)
//   S3 the signed bytes are identical with and without the stamp: the same op committed on a hooked and a hookless ledger (same op_uuid, same ts, same signer) gives rows equal in EVERY column
//   S4 two commits -> two stamps, the first kept (a stamp is never rewritten: its `at` is the first commit's); a second ledger instance on the same IndexedDB reads the same stamps
//   S5 a stamp-write failure never fails the commit (the row is appended, the commit resolves) and leaves the row unstamped = private
//   RED R1 the stamp not written (mutated source) -> S1 must FAIL.   RED R2 the stamp applied to hooked ledgers too (mutated source) -> S2 must FAIL.
//   RED R3 the stamp written INTO the row (parameters) (mutated source) -> S3 must FAIL.
// Run: node erp/tests/witness_ledger_undelivered.js > erp/tests/witness_ledger_undelivered.log
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), nodeCrypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const SRC_K = fs.readFileSync(path.join(ROOT, 'erp', 'kernel_ops.js'), 'utf8'), SRC_L = fs.readFileSync(path.join(ROOT, 'erp', 'ledger_core.js'), 'utf8');
const log = []; let checks = 0, fails = 0;
const S = s => { log.push(s); console.log(s); };
const check = (n, ok, why) => { checks++; if (!ok) fails++; S('§W-LEDGER-UNDELIVERED ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + (why ? ' — ' + why : '')); return !!ok; };
const mutate = (src, from, to) => { if (src.indexOf(from) < 0) throw new Error('red control: snippet not found: ' + from); return src.replace(from, to); };

// a minimal in-memory IndexedDB: only what ledger_core.js and KernelOps.appendOpsRecords/readAllOpsRecords use (open, object stores, get/put/add, a cursor); async like the real one
function fakeIdb(shared) {
  const dbs = shared || {};
  const later = f => Promise.resolve().then(f);
  function mkStore(m) { return { get: k => { const r = {}; later(() => { r.result = m.rows.has(k) ? m.rows.get(k) : undefined; r.onsuccess && r.onsuccess({ target: r }); }); return r; },
    put: (v, k) => { const r = {}; later(() => { if (m.failPut) { m.aborted = true; r.onerror && r.onerror(); return; } m.rows.set(k, JSON.parse(JSON.stringify(v))); r.onsuccess && r.onsuccess({ target: { result: k } }); }); return r; },
    add: v => { const r = {}; later(() => { const k = ++m.auto; m.rows.set(k, JSON.parse(JSON.stringify(v))); r.onsuccess && r.onsuccess({ target: { result: k } }); }); return r; },
    openCursor: () => { const r = {}, keys = Array.from(m.rows.keys()).filter(k => typeof k === 'number').sort((a, b) => a - b); let i = 0; const step = () => { later(() => { const cur = i < keys.length ? { value: m.rows.get(keys[i]), continue: () => { i++; step(); } } : null; r.onsuccess && r.onsuccess({ target: { result: cur } }); }); }; step(); return r; } }; }
  return { dbs, open(name) { const req = {}; later(() => { let d = dbs[name]; const fresh = !d; if (fresh) d = dbs[name] = { stores: {}, names: [] };
    const db = { objectStoreNames: { contains: n => !!d.stores[n] }, createObjectStore: n => { d.stores[n] = { rows: new Map(), auto: 0 }; }, close() {},
      transaction: (n) => { const st = d.stores[n], tx = {}; const fin = () => later(() => later(() => later(() => { if (st.aborted) { st.aborted = false; tx.error = new Error('request failed'); tx.onabort && tx.onabort(); } else tx.oncomplete && tx.oncomplete(); }))); fin(); const os = mkStore(st); return Object.assign(tx, { objectStore: () => os }); } };
    req.result = db; if (fresh) req.onupgradeneeded && req.onupgradeneeded(); req.onsuccess && req.onsuccess(); }); return req; } };
}

// ONE ledger instance over the real kernel + real ledger_core in a vm window; `hooks` is what the page injects
async function ledger(opts) {
  opts = opts || {};
  const SQLJS = require(process.env.SQLJS || (os.homedir() + '/bim-ootb/node_modules/sql.js')), SQL = await SQLJS();
  const idb = fakeIdb(opts.idb), con = [], w = { console: { log: m => con.push(String(m)), warn: m => con.push('WARN ' + m) }, crypto: nodeCrypto.webcrypto, Promise, Uint8Array, JSON, Math, Date, Object, Array, String, Number, Error, TextEncoder, TextDecoder, setTimeout, clearTimeout, indexedDB: idb, location: { search: '' }, navigator: {} };
  w.window = w; w.globalThis = w; vm.createContext(w);
  vm.runInContext(SRC_K, w); vm.runInContext(opts.src || SRC_L, w);
  const K = w.KernelOps.create();
  K.setContentSigning(true);
  const gids = { next: null };
  const key = Buffer.from('w-ledger-undelivered-fixed-key'), hmac = h => nodeCrypto.createHmac('sha256', key).update(String(h)).digest('hex');
  K.setSigner({ sign: async h => hmac(h), verify: async (h, sig) => hmac(h) === sig }, 'witness-signer');   // a deterministic signer: the same bytes give the same signature, so "identical sig" means something
  const LC = w.LedgerCore.create({ global: w, core: { _commitMeta: () => ({ gid: gids.next, baseTs: 1795000000000 }) }, kernel: () => K, withBundle: cb => cb(null), initSql: () => Promise.resolve(SQL), hooks: opts.hooks || {} });
  const side = await new Promise(res => LC.withSidecar(res));
  return { LC, K, side, con, idb, w, gids };
}
// ONE commit: the same op (fixed op_uuid and ts, so two ledgers produce the same bytes) through the real group commit + the real _sidePersist
async function commit(L, uu, ts, note) {
  L.gids.next = 'gid-' + uu;   // a fixed group id per op: the same op on two ledgers gets the same group, the same bytes
  const r = await L.LC.sealAndPersist(L.K, L.side, [{ op_type: 'CRUD_CREATE', op_uuid: uu, params: { table: 'r_requestupdate', id: null, fields: { r_requestupdate_uu: uu, result: note || 'x' } } }]);
  return r;
}
const ids = L => { const r = L.side.exec('SELECT id, op_uuid FROM kernel_ops ORDER BY id'); return r.length ? r[0].values : []; };
const rowsOf = L => L.K.allRowsPlain(L.side);
const UU1 = nodeCrypto.randomUUID(), UU2 = nodeCrypto.randomUUID(), TS = '2026-11-29 09:00:00';

async function cases(src, tag) {
  const out = {};
  // S1 hookless
  const A = await ledger({ src });
  const r1 = await commit(A, UU1, TS, 'reply one');
  const st1 = await A.LC.undeliveredStamps(), keys1 = Object.keys(st1), appended = ids(A);
  out.S1 = !!(r1.res && r1.res.committed) && appended.length >= 1 && keys1.length >= 1 && keys1.every(k => appended.some(a => a[1] === k)) && keys1.length === appended.filter(a => a[1]).length && keys1.every(k => typeof st1[k].at === 'number' && Object.keys(st1[k]).join() === 'at');
  out.S1d = 'committed=' + !!(r1.res && r1.res.committed) + ' rows=' + appended.length + ' stamped=' + keys1.length + ' stamp=' + JSON.stringify(st1[keys1[0]] || null) + ' log=' + A.con.filter(l => /^§UNDELIVERED/.test(l)).join(' | ');
  // S4 second commit: two stamps, first kept
  const at1 = keys1.length ? st1[keys1[0]].at : null; await new Promise(r => setTimeout(r, 15));
  const r4 = await commit(A, UU2, TS, 'reply two'), st4 = await A.LC.undeliveredStamps(), keys4 = Object.keys(st4);
  const B = await ledger({ src, idb: A.idb.dbs }), stB = await B.LC.undeliveredStamps();
  out.S4 = !!(r4.res && r4.res.committed) && keys4.length === keys1.length * 2 && keys1.every(k => st4[k].at === at1) && JSON.stringify(stB) === JSON.stringify(st4);
  out.S4d = 'stamps ' + keys1.length + '->' + keys4.length + ' first.at kept=' + (keys1.length ? st4[keys1[0]].at === at1 : '?') + ' second instance reads the same=' + (JSON.stringify(stB) === JSON.stringify(st4));
  // S2 hooked
  let hookCalls = 0, hookRows = 0;
  const H = await ledger({ src, hooks: { deliverCommitted: (rows) => { hookCalls++; hookRows += rows.length; return Promise.resolve(); } } });
  const r2 = await commit(H, UU1, TS, 'reply one'), stH = await H.LC.undeliveredStamps();
  out.S2 = !!(r2.res && r2.res.committed) && Object.keys(stH).length === 0 && hookCalls === 1 && hookRows >= 1 && !H.con.some(l => /^§UNDELIVERED stamped=[1-9]/.test(l));
  out.S2d = 'committed=' + !!(r2.res && r2.res.committed) + ' stamps=' + Object.keys(stH).length + ' hook calls=' + hookCalls + ' rows handed=' + hookRows;
  // S3 same op on both -> rows equal in every column
  const ra = rowsOf(A).filter(r => r.op_uuid === UU1 || (JSON.parse(r.parameters).fields || {}).r_requestupdate_uu === UU1), rh = rowsOf(H);
  const rb = ra.length ? ra : rowsOf(A).slice(0, rh.length);
  const norm = r => JSON.stringify(Object.keys(r).sort().map(k => [k, r[k]]));
  // what was PERSISTED (the append-only `ops` store the team sync and every other tab read) must be equal too, not only the in-memory sidecar
  const pa = await A.K.readAllOpsRecords(A.idb.dbs['glassbowl_kernel_ops'] && await new Promise(r => { const q = A.idb.open('glassbowl_kernel_ops'); q.onsuccess = () => r(q.result); }), 'ops'), ph = await H.K.readAllOpsRecords(await new Promise(r => { const q = H.idb.open('glassbowl_kernel_ops'); q.onsuccess = () => r(q.result); }), 'ops');
  const pa1 = pa.filter(r => r.op_uuid === UU1), ph1 = ph.filter(r => r.op_uuid === UU1), pEq = pa1.length === 1 && ph1.length === 1 && norm(pa1[0]) === norm(ph1[0]);
  out.S3 = rh.length >= 1 && rb.length === rh.length && rb.every((r, i) => norm(r) === norm(rh[i])) && !/undelivered/i.test(JSON.stringify(rb)) && pEq && !/undelivered/i.test(JSON.stringify(pa));
  out.S3d = 'rows hookless=' + rb.length + ' hooked=' + rh.length + ' identical in every column=' + (rb.length === rh.length && rb.every((r, i) => norm(r) === norm(rh[i]))) + ' persisted rows equal=' + pEq + ' (sig ' + String(rh[0] && rh[0].sig).slice(0, 16) + ', differing columns: ' + JSON.stringify(rb[0] && rh[0] ? Object.keys(rh[0]).filter(k => rb[0][k] !== rh[0][k]) : '?') + ')';
  // S5 stamp-write failure: the commit still succeeds, the row stays unstamped
  const F = await ledger({ src }); F.idb.dbs['glassbowl_kernel_ops'].stores['log'].failPut = true;
  const r5 = await commit(F, UU1, TS, 'reply one'), stF = await F.LC.undeliveredStamps();
  out.S5 = !!(r5.res && r5.res.committed) && ids(F).length >= 1 && Object.keys(stF).length === 0;
  out.S5d = 'committed=' + !!(r5.res && r5.res.committed) + ' rows=' + ids(F).length + ' stamps=' + Object.keys(stF).length + ' log=' + F.con.filter(l => /UNDELIVERED/.test(l)).join(' | ').slice(0, 120);
  return out;
}

(async () => {
  S('§W-LEDGER-UNDELIVERED START ' + new Date().toISOString().slice(0, 10));
  const N = await cases(SRC_L, 'green');
  const NAMES = {
    S1: 'S1 a hookless commit -> the row\'s op_uuid is stamped (only it), the stamp holds a time and nothing else',
    S2: 'S2 a hooked commit (the ERP page) -> NOTHING stamped; the hook was called once with the row',
    S3: 'S3 the signed bytes are identical with and without the stamp (same op, hooked vs hookless: every column equal)',
    S4: 'S4 two commits -> two stamps, the first never rewritten; a second ledger instance reads the same stamps',
    S5: 'S5 a stamp-write failure never fails the commit; the row stays unstamped (private)' };
  Object.keys(NAMES).forEach(k => check(NAMES[k], N[k], N[k + 'd']));
  S('\n── RED CONTROLS ──');
  const reds = [];
  const R1 = await cases(mutate(SRC_L, "return _stampUndelivered(rows).then(function () { return _relayPush(rows); })", "return _relayPush(rows)"), 'R1');
  reds.push(!R1.S1); S('§W-LEDGER-UNDELIVERED RED R1 the stamp not written -> S1 ' + (!R1.S1 ? 'FAILS as required' : 'still passes (control NOT detected)') + ' — ' + R1.S1d.slice(0, 140));
  const R2 = await cases(mutate(SRC_L, "if (typeof hooks.deliverCommitted === 'function' || !_IDB || LEDGER) {", "if (!_IDB || LEDGER) {"), 'R2');
  reds.push(!R2.S2); S('§W-LEDGER-UNDELIVERED RED R2 the stamp applied to hooked ledgers too -> S2 ' + (!R2.S2 ? 'FAILS as required' : 'still passes (control NOT detected)') + ' — ' + R2.S2d);
  const R3 = await cases(mutate(SRC_L, "var rows = K.rowsByIds(db, ids);", "var rows = K.rowsByIds(db, ids); if (typeof hooks.deliverCommitted !== 'function') rows.forEach(function (r) { r.parameters = r.parameters.replace(/}$/, ',\"undelivered\":1}'); });"), 'R3');
  reds.push(!R3.S3); S('§W-LEDGER-UNDELIVERED RED R3 the stamp written INTO the stored row -> S3 ' + (!R3.S3 ? 'FAILS as required' : 'still passes (control NOT detected)') + ' — ' + R3.S3d);
  const popOk = checks === 5 && [N.S1, N.S2, N.S3, N.S4, N.S5].every(v => v !== undefined);
  const verdict = fails ? 'FAIL' : !popOk ? 'INCONCLUSIVE' : reds.every(Boolean) ? 'PASS' : 'FAIL(red control not detected)';
  S('§W-LEDGER-UNDELIVERED checks=' + checks + ' fail=' + fails + ' reds=' + reds.filter(Boolean).length + '/3 ' + (reds.every(Boolean) ? 'detected' : 'NOT ALL DETECTED') + ' population=' + (popOk ? 'ok' : 'VACUOUS') + ' verdict=' + verdict + ' (stamp half only: the catch-up at Visit is NOT built, WO-46 stop condition 1)');
  fs.writeFileSync(path.join(__dirname, 'witness_ledger_undelivered.log'), log.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { S('§W-LEDGER-UNDELIVERED ERROR ' + (e && e.stack || e)); process.exit(2); });
