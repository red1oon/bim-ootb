#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-S11-PURE (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S11-WITNESS). Read the §S11_PURE log after every run.
// SPEC: viewer/vo_seal.js seals a Variation Order over {building, pack, amount, active edit-op hashes up to the tip}. On the REAL erp/ad_seed.db with the REAL vo_fold:
//   1 DETERMINISTIC   same input -> same seal; key order in the input is irrelevant.           (a seal that depends on insertion order fails)
//   2 MATCH           a VO issued through the real vo_fold, suffix appended, verify -> match.
//   3 AMOUNT/PACK     GrandTotal +0.01 -> amount-or-pack-changed; another pack name -> the same. (a seal that ignores the amount or the pack fails)
//   4 EDITS           drop the last active op (an undo) -> edits-changed; add an op -> edits-changed. (a seal that survives an undo fails)
//   5 CANNOT-CHECK    an op-log without the tip hash -> cannot-check, never match.              (a false OK in another session fails)
//   6 NONE            a Description with no suffix -> none; compose with no active op -> null.
//   7 LOOKUP-SAFE     after the suffix the real find-or-create still finds the SAME order (a re-fold adds 0 rows) and readState().vos counts 1. (a suffix that breaks idempotency fails)
//   8 LENGTH          Description <= 255 with 5000 ops.
//   9 UNDO-TIP        the TIP op itself undone -> edits-changed (not cannot-check): its hash is still in the log.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const V = path.join(__dirname, '..'), ROOT = path.join(V, '..');
const out = []; const G = (n, s, d) => { out.push(s); console.log('§S11_PURE ' + n + ' ' + s + ' ' + d); };
const SEAL_PATH = path.join(V, 'vo_seal.js');
const sha = async (s) => crypto.createHash('sha256').update(s).digest('hex');
(async () => {
  let VS; try { VS = require(SEAL_PATH); } catch (e) { G('0 MODULE', 'FAIL', 'viewer/vo_seal.js absent (' + e.code + ') — RED on today\'s main'); process.exit(1); }
  const initSqlJs = require(path.join(ROOT, 'modeller', 'lib', 'sql-wasm.js'));
  const BigDecimal = require(path.join(ROOT, 'erp', 'bigdecimal.js'));
  const SA = require(path.join(V, 'schedule_author.js')), ED = require(path.join(V, 'edit_delta.js')), PS = require(path.join(V, 'proj_order_state.js'));
  const ProjFold = require(path.join(V, 'proj_fold.js')), VoFold = require(path.join(V, 'vo_fold.js')), ProjControl = require(path.join(V, 'proj_control.js'));
  const rt = {}; vm.runInNewContext(fs.readFileSync(path.join(V, 'rates.js'), 'utf8') + '\n;__o.RATES=RATES;__o.LABOR_RATES=LABOR_RATES;__o.SEQUENCE_RULES=SEQUENCE_RULES;__o.RATES_DEFAULT=RATES_DEFAULT;__o.SEQUENCE_DEFAULT=SEQUENCE_DEFAULT;__o.SEQUENCE_NAME_OVERRIDES=SEQUENCE_NAME_OVERRIDES;', { __o: rt, console: { log() {}, warn() {} } });
  const env = { EditDelta: ED, ProjFold, VoFold, ProjControl, BigDecimal, ScheduleAuthor: SA, RATES: rt.RATES, RATES_DEFAULT: rt.RATES_DEFAULT, SEQUENCE_RULES: rt.SEQUENCE_RULES, SEQUENCE_DEFAULT: rt.SEQUENCE_DEFAULT, SEQUENCE_NAME_OVERRIDES: rt.SEQUENCE_NAME_OVERRIDES, LABOR_RATES: rt.LABOR_RATES };
  const quiet = f => { const l = console.log; console.log = () => {}; try { return f(); } finally { console.log = l; } };
  const SQL = await initSqlJs({ wasmBinary: fs.readFileSync(path.join(ROOT, 'modeller', 'lib', 'sql-wasm.wasm')) });
  const bdb = new SQL.Database(fs.readFileSync(path.join(ROOT, 'modeller', 'Duplex_extracted.db')));
  const erp = new SQL.Database(fs.readFileSync(path.join(ROOT, 'erp', 'ad_seed.db')));
  const NOW = '2026-12-02 09:00:00', B = 'Duplex';
  const walls = bdb.exec("SELECT m.guid FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE m.ifc_class='IfcWallStandardCase' AND t.bbox_x>0 ORDER BY t.bbox_x*t.bbox_y*t.bbox_z DESC LIMIT 2")[0].values.map(v => v[0]);
  const net = ED.netEdits([{ op_type: 'GEOM_SCALE', parameters: { parent: 1, fx: 1, fy: 1.25, fz: 1 } }]).get(1);
  const edits = {}; edits[walls[0]] = net;
  // a real Project Order + a real VO through the shipped engines
  const rows0 = PS.pricedRowsFor(bdb, walls, env, null).rows;
  quiet(() => PS.generate(erp, B, rows0, env, NOW, 'USD'));
  const st = PS.readState(erp, B, rows0.map(r => r.cls), env), ex = {}; st.lines.forEach(l => { ex[l.cls] = l.amt; });
  const voRows = PS.voRowsFromEdit(bdb, walls, env, edits, null, ex);
  const vo = quiet(() => PS.issueVO(erp, B, voRows, env, NOW, 'USD'));
  const gt = erp.exec('SELECT GrandTotal, Description FROM C_Order WHERE C_Order_ID=?', [vo.orderId])[0].values[0];
  // a scripted op list with real-shaped hashes (sha256 hex), in id order
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ id: i + 1, hash: crypto.createHash('sha256').update('op' + i).digest('hex'), undone: false }));
  const ops = mk(3), ctx = { building: B, pack: 'USD', grandTotal: gt[0], ops: ops };
  const C = await VS.compose(sha, ctx);
  // 1
  const a = VS.canonical({ b: 1, a: [2, { y: 1, x: 2 }] }), b2 = VS.canonical({ a: [2, { x: 2, y: 1 }], b: 1 });
  const C2 = await VS.compose(sha, { pack: 'USD', ops: mk(3), grandTotal: gt[0], building: B });
  G('1 DETERMINISTIC', a === b2 && C && C2 && C.seal === C2.seal ? 'PASS' : 'FAIL', 'canonicalEqual=' + (a === b2) + ' seal=' + (C && C.seal.slice(0, 16)) + ' again=' + (C2 && C2.seal.slice(0, 16)));
  // append the suffix exactly as the product will (same store write as issueVO)
  erp.run('UPDATE C_Order SET Description = Description || ? WHERE C_Order_ID = ?', [C.suffix, vo.orderId]);
  const desc = erp.exec('SELECT Description FROM C_Order WHERE C_Order_ID=?', [vo.orderId])[0].values[0][0];
  // 2
  const v2 = await VS.verify(sha, desc, ctx);
  G('2 MATCH', v2.outcome === 'match' ? 'PASS' : 'FAIL', 'outcome=' + v2.outcome + ' desc="' + desc + '"');
  // 3
  const v3a = await VS.verify(sha, desc, Object.assign({}, ctx, { grandTotal: Number(gt[0]) + 0.01 })), v3b = await VS.verify(sha, desc, Object.assign({}, ctx, { pack: 'RM' }));
  G('3 AMOUNT/PACK', v3a.outcome === 'amount-or-pack-changed' && v3b.outcome === 'amount-or-pack-changed' ? 'PASS' : 'FAIL', 'amount+0.01=' + v3a.outcome + ' otherPack=' + v3b.outcome);
  // 4
  const dropped = ops.map((o, i) => i === 2 ? Object.assign({}, o, { undone: true }) : o), added = ops.concat([{ id: 4, hash: 'f'.repeat(64), undone: false }]);
  // an op added AFTER the tip does not change what the VO was made from (only ops up to the tip count): an op added BEFORE it does
  const inserted = [{ id: 0, hash: 'e'.repeat(64), undone: false }].concat(ops);
  const v4a = await VS.verify(sha, desc, Object.assign({}, ctx, { ops: ops.map((o, i) => i === 1 ? Object.assign({}, o, { undone: true }) : o) })), v4b = await VS.verify(sha, desc, Object.assign({}, ctx, { ops: inserted })), v4c = await VS.verify(sha, desc, Object.assign({}, ctx, { ops: added }));
  G('4 EDITS', v4a.outcome === 'edits-changed' && v4b.outcome === 'edits-changed' && v4c.outcome === 'match' ? 'PASS' : 'FAIL', 'undoMiddle=' + v4a.outcome + ' opBeforeTip=' + v4b.outcome + ' opAfterTip(not part of this VO)=' + v4c.outcome);
  // 5
  const v5 = await VS.verify(sha, desc, Object.assign({}, ctx, { ops: mk(2) }));
  G('5 CANNOT-CHECK', v5.outcome === 'cannot-check' ? 'PASS' : 'FAIL', 'tipAbsent=' + v5.outcome);
  // 6
  const v6 = await VS.verify(sha, 'BIM VO: Duplex #1', ctx), c6 = await VS.compose(sha, { building: B, pack: 'USD', grandTotal: 1, ops: ops.map(o => Object.assign({}, o, { undone: true })) });
  G('6 NONE', v6.outcome === 'none' && c6 === null ? 'PASS' : 'FAIL', 'noSuffix=' + v6.outcome + ' composeNoActiveOp=' + c6);
  // 7
  const before = erp.exec("SELECT COUNT(*) FROM C_Order WHERE Description LIKE 'BIM VO:%'")[0].values[0][0];
  const again = quiet(() => PS.issueVO(erp, B, voRows, env, NOW, 'USD'));
  const after = erp.exec("SELECT COUNT(*) FROM C_Order WHERE Description LIKE 'BIM VO:%'")[0].values[0][0];
  const st7 = PS.readState(erp, B, rows0.map(r => r.cls), env);
  G('7 LOOKUP-SAFE', again.orderId === vo.orderId && before === after && st7.vos.length === 1 ? 'PASS' : 'FAIL', 'sameOrder=' + (again.orderId === vo.orderId) + ' VOrows ' + before + '->' + after + ' vos=' + st7.vos.length);
  // 8
  const big = await VS.compose(sha, { building: B, pack: 'USD', grandTotal: 1e9, ops: mk(5000) });
  const len = ('BIM VO: Ifc2x3_Duplex_Federated #12' + big.suffix).length;
  G('8 LENGTH', len <= 255 ? 'PASS' : 'FAIL', 'descLength=' + len + ' n=5000');
  // 9
  const v9 = await VS.verify(sha, desc, Object.assign({}, ctx, { ops: ops.map((o, i) => i === 2 ? Object.assign({}, o, { undone: true }) : o) }));
  G('9 UNDO-TIP', v9.outcome === 'edits-changed' ? 'PASS' : 'FAIL', 'tipUndone=' + v9.outcome);
  const v = out.every(s => s === 'PASS') ? 'PASS' : (out.includes('FAIL') ? 'FAIL' : 'INCONCLUSIVE');
  console.log('§S11_PURE VERDICT ' + v + ' ' + out.join(','));
  process.exit(v === 'FAIL' ? 1 : 0);
})();
