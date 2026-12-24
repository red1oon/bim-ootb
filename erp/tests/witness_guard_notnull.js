#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-GUARD-NOTNULL (bim-compiler prompts/SQLiteIDEMPIERE.md §G11). READ THE LOG: verdict = §GUARD_NN_VERDICT; the exit code alone is not evidence.
// THE ISSUE: a journal entry recorded before the NOT NULL step says old = null for a cell the step now fills at the start, and the guarded replay (ws_kernel.js guardEntry) refused the whole ledger.
//   Legacy's rule: such a column never held NULL, so the entry speaks of the same row. It is NOT a looser check:
//   G0 the entry is sound: a start without the step takes it · G1 a start with the step refuses it (the defect; proved here with the overlay's answer held back) and takes it now ·
//   G2 the same cell holding ANOTHER value is still refused · G3 a filled old that differs is still refused · G4 an old NULL in a cell the step does not fill is still refused against a value ·
//   G5 what the guard is told (written) is exactly what the step wrote, every table and column it writes · G6 a column legacy lets be NULL gets no answer.
// The entry is a real one: the kernel, with the step held back, voids demo order 1500003 through the model layer (the same entry a tree without the step records: bim-compiler build/erp/logs_s9/pr_guard_try2.log).
// BREAK (MUST FAIL): GUARD_BREAK=old (the overlay gives no answer) -> G1 · GUARD_BREAK=any (it says yes to every value) -> G2 G4 G5 G6 · GUARD_BREAK=noplant (no difference is planted) -> G2 G3 G4.
// Run: node erp/tests/witness_guard_notnull.js 2>&1 | tee <log>
// PROVES: erp/ws_kernel.js, erp/ad_seed_equal_overlay.js
'use strict';
const path = require('path'), ERP = path.join(__dirname, '..'), say = console.log, BREAK = process.env.GUARD_BREAK || ''; let pass = 0, fail = 0, inc = 0;
global.window = global.window || {}; if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ok = (id, name, c, d) => { say('§GUARD_NN ' + id + ' ' + (c === null ? 'INCONCLUSIVE' : c ? 'PASS' : 'FAIL') + ' ' + name + (d ? ' | ' + d : '')); c === null ? inc++ : c ? pass++ : fail++; };
const OV = require(path.join(ERP, 'ad_seed_equal_overlay.js')), Kernel = require(path.join(ERP, 'ws_kernel.js')), step = OV.notNull, written = OV.written;
const quiet = async f => { const l = console.log; console.log = () => {}; try { return await f(); } finally { console.log = l; } };
const start = async on => { OV.notNull = on ? step : () => null; const k = await quiet(() => Kernel.load()); OV.notNull = step; return k; };
if (BREAK === 'old') OV.written = () => undefined;
if (BREAK === 'any') OV.written = (db, t, key, id, c) => { const r = db.exec('SELECT "' + c + '" FROM "' + t + '" WHERE "' + key + '"=\'' + id + "'"); return r.length ? r[0].values[0][0] : undefined; };
const plant = (k, sql) => { if (BREAK !== 'noplant') k.db.run(sql); };
(async () => {
  const S = { clientId: 11, orgId: 11, userId: 101, roleId: 102, warehouseId: 103, actor: 'user:101' }, old = await start(false);
  const snap = {}; old.q("SELECT name AS n FROM sqlite_master WHERE type='table'").forEach(r => { snap[r.n.toLowerCase()] = old.db.exec('SELECT rowid,* FROM "' + r.n + '"')[0]; });
  const r = old.inTrx(S, null, (t, ML) => { const x = ML.processIt(t, 'c_order', 1500003, 'VO'); return x.ok ? { ok: true } : { ok: false, error: x.msg }; }), text = old.journal.map(e => JSON.stringify(e)).join('\n') + '\n';
  const nul = []; (r.ops || []).forEach(o => Object.keys(o.changes || {}).forEach(c => { if (o.changes[c].old === null) nul.push({ t: o.table, id: o.id, c: c }); }));
  // replay on a start of its own; the transaction is rolled back so that the next row judges the same database
  const replay = k => { k.db.run('SAVEPOINT w'); try { const x = Kernel.replayInto(k.db, text, { guard: true }); return { ok: true, ops: x.ops }; } catch (e) { return { ok: false, why: e.message }; } finally { k.db.run('ROLLBACK TO w'); k.db.run('RELEASE w'); } };
  const o0 = replay(await start(false)), k = await start(true), hit = nul.filter(x => k.one('SELECT "' + x.c + '" AS v FROM ' + x.t + ' WHERE ' + x.t + '_id=?', [x.id]).v != null), free = nul.filter(x => hit.indexOf(x) < 0);
  say('§GUARD_NN entry: ops=' + (r.ops || []).length + ' old NULL cells=' + nul.length + ', filled by the step=' + hit.length + ' ' + (r.error || ''));
  ok('G0', 'a start without the step takes the entry', r.ok && nul.length ? o0.ok : null, JSON.stringify(o0));
  const keep = OV.written; OV.written = () => undefined; const b = replay(k); OV.written = keep; const a = replay(k);
  ok('G1', 'the entry is refused without the rule and taken with it', hit.length && !b.ok ? a.ok : null, 'without: ' + (b.why || 'taken') + ' · with: ' + (a.why || 'taken, ops=' + a.ops));
  const turn = (id, name, x, sql) => { if (!x) return ok(id, name, null, 'no such cell in the entry'); k.db.run('SAVEPOINT p'); plant(k, sql(x)); const y = replay(k); k.db.run('ROLLBACK TO p'); k.db.run('RELEASE p'); ok(id, name, !y.ok && y.why.indexOf(x.t + ' ' + x.id + ' ' + x.c + ' is ') >= 0, x.t + ' ' + x.id + ' ' + x.c + ': ' + (y.why || 'TAKEN')); };
  const set = v => x => 'UPDATE ' + x.t + ' SET "' + x.c + '"=' + v + ' WHERE ' + x.t + '_id=' + x.id;
  turn('G2', 'the filled cell holding another value is refused', hit[0], set("'Y'"));
  let diff = null; (r.ops || []).some(o => o.changes && Object.keys(o.changes).some(c => { if (typeof o.changes[c].old === 'number' && o.id != null) { diff = { t: o.table, id: o.id, c: c }; return true; } return false; }));
  turn('G3', 'a filled old value that differs is refused', diff, set('987654'));
  turn('G4', 'an old NULL the step does not fill is refused against a value', free[0], set('7'));
  // G5: over every table and column the step writes, up to three rows each
  const seen = {}; let judged = 0, bad = [], cols = 0; const same = (x, y) => String(x) === String(y) || Number(x) === Number(y);
  Object.keys(snap).forEach(t => { const p = snap[t]; if (!p || t === 'ad_ddl_default') return; const cs = p.columns.map(c => c.toLowerCase()), key = cs.indexOf(t + '_id', 1) >= 0 ? t + '_id' : t + '_uu', ki = cs.lastIndexOf(key); if (ki < 0) return; let now = null;
    p.values.forEach((row, i) => { if (row[ki] == null) return; for (let j = 1; j < row.length; j++) { if (row[j] !== null || (seen[t + '.' + cs[j]] || 0) >= 3) continue; now = now || k.db.exec('SELECT rowid,* FROM "' + t + '"')[0].values; if (now[i][j] === null) continue; if (!seen[t + '.' + cs[j]]) { cols++; seen[t + '.' + cs[j]] = 0; } seen[t + '.' + cs[j]]++; judged++; const w = OV.written(k.db, t, key, row[ki], cs[j]); if (!(w !== undefined && same(w, now[i][j]))) bad.push(t + ' ' + row[ki] + ' ' + cs[j] + ' step ' + now[i][j] + ' guard told ' + w); } }); });
  // the answer must not depend on what the cell holds now
  let moved = 0; if (hit.length) { k.db.run('SAVEPOINT m'); const was = OV.written(k.db, hit[0].t, hit[0].t + '_id', hit[0].id, hit[0].c); k.db.run(set("'?'")(hit[0])); if (!same(OV.written(k.db, hit[0].t, hit[0].t + '_id', hit[0].id, hit[0].c), was)) moved = 1; k.db.run('ROLLBACK TO m'); k.db.run('RELEASE m'); }
  ok('G5', 'the guard is told exactly what the step wrote', judged ? !bad.length && !moved : null, (judged - bad.length) + ' of ' + judged + ' cells, ' + cols + ' columns' + (moved ? ' · the answer follows the current value' : '') + (bad.length ? ' BAD ' + bad.slice(0, 4).join('; ') : ''));
  const NN = require(path.join(ERP, 'ad_ddl_notnull.js')), nn = NN.c_order.replace(/\*/g, '').split(','), may = k.colsOf('c_order').filter(c => nn.indexOf(c) < 0), said = may.filter(c => { const w = OV.written(k.db, 'c_order', 'c_order_id', 1500003, c); return w != null; });
  ok('G6', 'a column legacy lets be NULL gets no answer', may.length ? !said.length : null, (may.length - said.length) + ' of ' + may.length + ' columns of c_order' + (said.length ? ' ANSWERED ' + said.slice(0, 5).join(',') : ''));
  say('§GUARD_NN_VERDICT ' + (fail ? 'FAIL' : inc ? 'INCONCLUSIVE' : 'PASS') + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + (BREAK ? ' break=' + BREAK + ' (FAIL expected)' : '')); process.exit(fail ? 1 : inc ? 3 : 0);
})().catch(e => { say('§GUARD_NN_VERDICT FAIL harness ' + (e && e.stack || e)); process.exit(1); });
