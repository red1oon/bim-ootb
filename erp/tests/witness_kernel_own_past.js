#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-KERNEL-OWN-PAST (prompts/SPEC_MOVE_GRID.md §11). READ THE LOG after every run; the exit code is not evidence.
// PROVES: erp/kernel_ops.js the guard of a save against another tab's newer log once one's own log was pruned and re-sealed
// ISSUE THIS PROVES OR DISPROVES: a tab whose own log was pruned (compact) and re-sealed (sealChain, run after each undo) had every later save refused as "a newer log" (§KRN_PERSIST_STALE): edits lost, nothing told.
//   K1 a pruned log, reopened, one undo, re-sealed: the stored tip is still its own past   K2 a pruned TAIL row that was the stored tip: the same   K3 a tip another tab wrote: still refused, before and after
//   K4 undoOp / redoOp with an id flip that very row and no other; without an id the newest, as before
// NO-OP: a re-seal that changed no hash = FAIL (K1 would prove nothing). Break (MUST exit 1): KP_BREAK=forget (the past is not kept: the kernel of before).
// Run: NODE_PATH=<bim-ootb>/node_modules node erp/tests/witness_kernel_own_past.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { webcrypto } = require('crypto');
let src = fs.readFileSync(path.join(__dirname, '..', 'kernel_ops.js'), 'utf8'); if (process.env.KP_BREAK === 'forget') src = src.replace(/\|\| _ownPast\[storedTip\]/, '');
const quiet = { log() {}, warn() {}, error() {} }, fresh = () => { const w = { crypto: webcrypto }, c = vm.createContext({ window: w, crypto: webcrypto, TextEncoder, console: quiet, setTimeout: () => 0, clearTimeout() {}, Date, JSON, Math, Uint8Array }); vm.runInContext(src, c); return w.KernelOps; };
let bad = 0, n = 0; const t = (id, ok, why) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'PASS ' : 'FAIL ') + id + ' ' + why); };
const tipOf = db => db.exec('SELECT op_hash FROM kernel_ops WHERE op_hash IS NOT NULL ORDER BY id DESC LIMIT 1')[0].values[0][0], flags = db => db.exec('SELECT id, undone FROM kernel_ops ORDER BY id')[0].values.map(r => r.join(':')).join(' ');
(async () => {
  const SQL = await require('sql.js')(), move = i => ({ axis: 'X', label: String(i), from: 0, to: i, cascade: [] });
  // the page that saved: two sessions, the first pruned
  let K = fresh(), db = new SQL.Database(); K.sessionStart(db); K.commitOp(db, 'GRID_MOVE', move(1)); await K.sealFrom(db); K.sessionStart(db); K.commitOp(db, 'GRID_MOVE', move(2)); K.sessionStart(db); await K.sealFrom(db); const c = K.compact(db); await K.sealFrom(db);
  const stored = tipOf(db), bytes = db.export();
  // the next page: reopened, one undo, re-sealed
  K = fresh(); db = new SQL.Database(bytes); const id = db.exec("SELECT id FROM kernel_ops WHERE op_type='GRID_MOVE'")[0].values[0][0]; const f0 = flags(db), u = K.undoOp(db, id), f1 = flags(db); await K.sealChain(db);
  t('K1', c.pruned > 0 && tipOf(db) !== stored && K._storedTipIsAncestor(db, stored), 'rows pruned ' + c.pruned + ', hashes changed by the re-seal ' + (tipOf(db) !== stored) + ', the stored tip is own past: ' + K._storedTipIsAncestor(db, stored));
  const okFlip = f1 === f0.replace(id + ':0', id + ':1') && u && u.id === id; const re = K.redoOp(db, id), f2 = flags(db), last = K.undoOp(db), max = Math.max(...f0.split(' ').map(x => +x.split(':')[0]));
  t('K4', okFlip && re && re.id === id && f2 === f0 && last.id === max && last.id !== id, 'undo by id: ' + f0 + ' -> ' + f1 + '; redo by id: ' + f2 + '; undo without an id took ' + last.id + ' (the newest)');
  const other = 'f'.repeat(64); t('K3', !K._storedTipIsAncestor(db, other) && !fresh()._storedTipIsAncestor(db, stored), 'a tip this log never held is refused; a page that never held it refuses it too');
  // the stored tip is the undone row itself, then pruned
  K = fresh(); db = new SQL.Database(); K.sessionStart(db); const g = K.commitOp(db, 'GRID_MOVE', move(3)); await K.sealFrom(db); const tail = tipOf(db); K.undoOp(db, g); K.compact(db); const gone = !db.exec("SELECT 1 FROM kernel_ops WHERE op_hash='" + tail + "'").length;
  t('K2', gone && K._storedTipIsAncestor(db, tail), 'the stored tip was the pruned row: ' + gone + ', still own past: ' + K._storedTipIsAncestor(db, tail));
  console.log('§W_KP_VERDICT ' + (bad ? 'FAIL' : 'PASS') + ' judged=' + n + ' fail=' + bad); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('§W_KP_VERDICT FAIL error ' + e.stack); process.exit(1); });
