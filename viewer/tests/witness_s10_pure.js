#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-S10-PURE (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S10-WITNESS). Read the §S10_PURE log after every run.
// SPEC: viewer/change_ledger.js composes the session total of a Modeller's net edits from the S8/S9 owners only. On the REAL Duplex DB each claim names what falsifies it:
//   L1 EQUALS-ORDER-BASIS  ledger.costDelta == an INDEPENDENT recompute (per class: rate x round3(sum qty after) - rate x round3(sum qty before)), exact. (a ledger with its own pricing path fails)
//   L2 MOVE-COUNTS         a moved-only part is COUNTED (edits 3) but adds 0 cost vs the same ledger without it. (a move billed as a quantity change / a move not counted fails)
//   L3 EMPTY-IS-NULL       no net edit -> null (the UI then shows nothing, never "0 edits").
//   L4 LABOUR-SUM          labourSecsDelta == the independent sum of EditDelta.deltaForEdit over the edited parts; the line says labour-days AND "finish date not re-solved".
//   L5 NO-OWN-RATE         change_ledger.js holds no rate/duration literal (the Modeller-owns-no-rates rule, RATES_SOURCE_OF_TRUTH §5).
//   L6 GATE-PASSTHROUGH    the gate tally is shown exactly as handed in; absent -> null (the UI prints "—", never 0).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const V = path.join(__dirname, '..'), ROOT = path.join(V, '..');
const initSqlJs = require(path.join(ROOT, 'modeller', 'lib', 'sql-wasm.js'));
const BigDecimal = require(path.join(ROOT, 'erp', 'bigdecimal.js'));
const SA = require(path.join(V, 'schedule_author.js'));
const ED = require(path.join(V, 'edit_delta.js')), PS = require(path.join(V, 'proj_order_state.js'));
const rt = {}; vm.runInNewContext(fs.readFileSync(path.join(V, 'rates.js'), 'utf8') + '\n;__o.RATES=RATES;__o.LABOR_RATES=LABOR_RATES;__o.SEQUENCE_RULES=SEQUENCE_RULES;__o.RATES_DEFAULT=RATES_DEFAULT;__o.SEQUENCE_DEFAULT=SEQUENCE_DEFAULT;__o.SEQUENCE_NAME_OVERRIDES=SEQUENCE_NAME_OVERRIDES;', { __o: rt, console: { log() {}, warn() {} } });
const out = []; const G = (n, s, d) => { out.push(s); console.log('§S10_PURE ' + n + ' ' + s + ' ' + d); };
const CL_PATH = path.join(V, 'change_ledger.js');
(async () => {
  let CL; try { CL = require(CL_PATH); } catch (e) { G('L0 MODULE', 'FAIL', 'viewer/change_ledger.js absent (' + e.code + ') — RED on today\'s main'); process.exit(1); }
  const env = { EditDelta: ED, ProjOrderState: PS, BigDecimal, RATES: rt.RATES, RATES_DEFAULT: rt.RATES_DEFAULT, SEQUENCE_RULES: rt.SEQUENCE_RULES, SEQUENCE_DEFAULT: rt.SEQUENCE_DEFAULT, SEQUENCE_NAME_OVERRIDES: rt.SEQUENCE_NAME_OVERRIDES, LABOR_RATES: rt.LABOR_RATES, ScheduleAuthor: SA };
  const SQL = await initSqlJs({ wasmBinary: fs.readFileSync(path.join(ROOT, 'modeller', 'lib', 'sql-wasm.wasm')) });
  const db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'modeller', 'Duplex_extracted.db')));
  const top = (cls, n) => db.exec("SELECT m.guid FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE m.ifc_class='" + cls + "' AND t.bbox_x>0 ORDER BY t.bbox_x*t.bbox_y*t.bbox_z DESC LIMIT " + n)[0].values.map(v => v[0]);
  const walls = top('IfcWallStandardCase', 3);
  const mCls = Object.keys(rt.RATES).filter(c => rt.RATES[c].unit === 'M' && db.exec("SELECT COUNT(*) FROM elements_meta WHERE ifc_class='" + c + "'")[0].values[0][0] > 0)[0];
  const lin = mCls ? top(mCls, 1)[0] : null;
  const scale = (fy) => ED.netEdits([{ op_type: 'GEOM_SCALE', parameters: { parent: 1, fx: 1, fy, fz: 1 } }]).get(1);
  const move = ED.netEdits([{ op_type: 'GEOM_MOVE', parameters: { parent: 1, dx: 1, dy: 0, dz: 0 } }]).get(1);
  const E2 = {}; E2[walls[0]] = scale(1.25); E2[walls[1]] = scale(1.5);
  const E3 = Object.assign({}, E2); E3[walls[2]] = move;
  const quiet = f => { const l = console.log; console.log = () => {}; try { return f(); } finally { console.log = l; } };
  const L2 = quiet(() => CL.compose(db, E2, env)), L3 = quiet(() => CL.compose(db, E3, env));

  // L1 — independent oracle (the witness's own copy of the order-line rule: MProjectLine.beforeSave, PlannedPrice x PlannedQty round3)
  const byCls = (rows) => { const q = {}, r = {}, o = {}; rows.forEach(x => { q[x.cls] = (q[x.cls] || 0) + x.qty; if (r[x.cls] == null) r[x.cls] = x.rate; }); Object.keys(q).forEach(c => { o[c] = BigDecimal.of(String(r[c])).multiply(BigDecimal.of(String(Math.round(q[c] * 1000) / 1000))); }); return o; };
  const guids2 = Object.keys(E2), a = byCls(PS.pricedRowsFor(db, guids2, env, E2).rows), b = byCls(PS.pricedRowsFor(db, guids2, env, null).rows);
  let indep = BigDecimal.ZERO; Object.keys(a).forEach(c => { indep = indep.add(a[c].subtract(b[c] || BigDecimal.ZERO)); });
  G('L1 EQUALS-ORDER-BASIS', L2 && indep.signum() !== 0 ? (BigDecimal.of(String(L2.costDelta)).compareTo(indep) === 0 ? 'PASS' : 'FAIL') : 'INCONCLUSIVE', 'ledger=' + (L2 && L2.costDelta) + ' independent=' + indep.toString());
  // L2
  G('L2 MOVE-COUNTS', L2 && L3 ? (L2.edits === 2 && L3.edits === 3 && L3.costDelta === L2.costDelta ? 'PASS' : 'FAIL') : 'FAIL', 'edits ' + (L2 && L2.edits) + '->' + (L3 && L3.edits) + ' cost ' + (L2 && L2.costDelta) + '->' + (L3 && L3.costDelta));
  // L3
  const z1 = CL.compose(db, {}, env), z2 = CL.compose(db, { [walls[0]]: { fx: 1, fy: 1, fz: 1, dx: 0, dy: 0, dz: 0, ops: 0, unsupported: [] } }, env);
  G('L3 EMPTY-IS-NULL', z1 === null && z2 === null ? 'PASS' : 'FAIL', 'noEdits=' + z1 + ' zeroOpNet=' + z2);
  // L4
  const EL = {}; EL[walls[0]] = scale(1.25); if (lin) EL[lin] = scale(1.6);
  const LL = quiet(() => CL.compose(db, EL, env));
  let secs = 0; Object.keys(EL).forEach(g => { secs += quiet(() => ED.deltaForEdit(db, g, EL[g], env)).labourSecsDelta; });
  const txt = LL ? CL.line(LL) : '';
  G('L4 LABOUR-SUM', LL ? (LL.labourSecsDelta === secs && /labour-days/.test(txt) && /finish date not re-solved/.test(txt) ? (lin && secs !== 0 ? 'PASS' : 'INCONCLUSIVE') : 'FAIL') : 'FAIL', 'unit-M class=' + mCls + ' secs=' + (LL && LL.labourSecsDelta) + ' independent=' + secs + ' line="' + txt + '"');
  // L5
  const src = fs.readFileSync(CL_PATH, 'utf8').replace(/\/\/.*$/gm, '');
  const bad = src.match(/\brate\s*[:=]\s*[0-9]|_productivity_basis_secs\s*[:=]\s*[0-9]|\b28800\b|RATES\s*=\s*\{/g);
  G('L5 NO-OWN-RATE', bad ? 'FAIL' : 'PASS', 'literals=' + JSON.stringify(bad));
  // L6
  const g1 = quiet(() => CL.compose(db, E2, env, { gate: { red: 2, orange: 5 } })), g0 = quiet(() => CL.compose(db, E2, env));
  G('L6 GATE-PASSTHROUGH', g1 && g1.gate && g1.gate.red === 2 && g1.gate.orange === 5 && g0.gate === null && /RED 2/.test(CL.line(g1)) && /gate —/.test(CL.line(g0)) ? 'PASS' : 'FAIL', 'with=' + JSON.stringify(g1 && g1.gate) + ' without=' + (g0 && g0.gate));
  const v = out.every(s => s === 'PASS') ? 'PASS' : (out.includes('FAIL') ? 'FAIL' : 'INCONCLUSIVE');
  console.log('§S10_PURE VERDICT ' + v + ' ' + out.join(','));
  process.exit(v === 'FAIL' ? 1 : 0);
})();
