#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-S13-PURE (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S13.1). Read the log after every run.
// PROVES: viewer/proj_order_state.js
// ISSUE (S9-F1, seen while filming): right after Generate the Modeller offered "edited: a variant … choose A or B" and said the order held more (or, unedited,
//   less by a cent) than the selection prices at. On the REAL erp/ad_seed.db and the REAL Duplex DB, through orderGap + decide (the panel's two calls):
//   F1a order generated FROM the stretched wall -> no variant, no note      F1b generated unedited, untouched -> no note (cents), no variant
//   F1c generated unedited, then stretched      -> variant A+B, no note     F1d order holds two walls, one selected -> note "more"
//   F1e generated stretched, stretched again    -> variant                  F1f generated stretched, edit undone -> no variant, the note says the order holds more
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const V = path.join(__dirname, '..'), ROOT = path.join(V, '..');
const initSqlJs = require(path.join(ROOT, 'modeller', 'lib', 'sql-wasm.js'));
const BigDecimal = require(path.join(ROOT, 'erp', 'bigdecimal.js'));
const ED = require(path.join(V, 'edit_delta.js')), PS = require(path.join(V, 'proj_order_state.js'));
const ProjFold = require(path.join(V, 'proj_fold.js')), VoFold = require(path.join(V, 'vo_fold.js')), ProjControl = require(path.join(V, 'proj_control.js'));
const rt = {}; vm.runInNewContext(fs.readFileSync(path.join(V, 'rates.js'), 'utf8') + '\n;__o.RATES=RATES;__o.LABOR_RATES=LABOR_RATES;__o.SEQUENCE_RULES=SEQUENCE_RULES;__o.RATES_DEFAULT=RATES_DEFAULT;', { __o: rt, console, window: undefined });
const env = { EditDelta: ED, ProjFold, VoFold, ProjControl, BigDecimal, RATES: rt.RATES, RATES_DEFAULT: rt.RATES_DEFAULT, SEQUENCE_RULES: rt.SEQUENCE_RULES, LABOR_RATES: rt.LABOR_RATES };
const out = [], realLog = console.log, quiet = f => { console.log = () => {}; try { return f(); } finally { console.log = realLog; } };
const NOW = '2026-12-27 09:00:00', BUILD = 'Duplex';

(async () => {
  const SQL = await initSqlJs({ wasmBinary: fs.readFileSync(path.join(ROOT, 'modeller', 'lib', 'sql-wasm.wasm')) });
  const bdb = new SQL.Database(fs.readFileSync(path.join(ROOT, 'modeller', 'Duplex_extracted.db')));
  const seed = fs.readFileSync(path.join(ROOT, 'erp', 'ad_seed.db'));
  // the walls whose unedited line has a fraction (the cents case needs rate x area not to be a whole number)
  const walls = bdb.exec("SELECT m.guid FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE m.ifc_class='IfcWallStandardCase' AND t.bbox_x>0 ORDER BY t.bbox_x*t.bbox_y*t.bbox_z DESC, m.guid LIMIT 40")[0].values.map(v => v[0]);
  const rows = (g, e) => PS.pricedRowsFor(bdb, g, env, e || null).rows;
  const whole = x => x.compareTo(x.setScale(0, BigDecimal.RoundingMode.HALF_UP)) === 0;
  const A = walls.find(g => !whole(PS.rowsAmount(rows([g]), env).IfcWallStandardCase)), B = walls.find(g => g !== A);
  if (!A || !B) { console.log('§S13_PURE SUMMARY INCONCLUSIVE no wall pair'); process.exit(1); }
  const net = fy => ED.netEdits([{ op_type: 'GEOM_SCALE', parameters: { parent: 1, fx: 1, fy, fz: 1 } }]).get(1);
  const E = fy => ({ [A]: net(fy) });
  const run = (name, orderGuids, orderEdits, sel, selEdits, want) => {
    const erp = new SQL.Database(seed);
    quiet(() => PS.generate(erp, BUILD, rows(orderGuids, orderEdits), env, NOW, 'USD'));
    const edited = Object.keys(selEdits).length > 0;
    const st = PS.readState(erp, BUILD, rows(sel, selEdits).map(r => r.cls), env), gap = PS.orderGap(st, bdb, sel, env, selEdits, null), d = PS.decide(st, edited && gap.pending);
    const got = { kind: d.kind, actions: d.actions.join('|'), note: gap.note };
    const ok = got.kind === want.kind && got.actions === want.actions && got.note === want.note;
    out.push(ok ? 'PASS' : 'FAIL');
    console.log('§S13_PURE ' + name + ' edited=' + edited + ' orderAmt=' + gap.orderAmt + ' partsAmt=' + gap.partsAmt + ' pending=' + gap.pending + ' got=' + JSON.stringify(got) + ' want=' + JSON.stringify(want) + ' => ' + out[out.length - 1]);
    erp.close();
  };
  const IN = { kind: 'in-po', actions: '', note: null }, VAR = { kind: 'variant', actions: 'deleteReissue|issueVO', note: null };
  run('F1a GENERATED-FROM-EDIT', [A], E(1.25), [A], E(1.25), IN);
  run('F1b UNEDITED-CENTS', [A], {}, [A], {}, IN);
  run('F1c EDITED-AFTER', [A], {}, [A], E(1.25), VAR);
  run('F1d SCOPE', [A, B], {}, [A], {}, { kind: 'in-po', actions: '', note: 'more' });
  run('F1e EDITED-AGAIN', [A], E(1.25), [A], E(1.5), { kind: 'variant', actions: 'deleteReissue|issueVO', note: 'less' });
  run('F1f UNDONE', [A], E(1.25), [A], {}, { kind: 'in-po', actions: '', note: 'more' });   // the order really holds the undone stretch: said, without A/B
  // F2 (§S13.2): the fold's lines must be on a tab legacy shows. Tabs, where-clauses and display logic are read from the seed's own AD_Tab rows of window 130.
  {
    const erp = new SQL.Database(seed); const p = quiet(() => PS.generate(erp, BUILD, rows([A]), env, NOW, 'USD'));
    const level = String(erp.exec('SELECT ProjectLineLevel FROM C_Project WHERE C_Project_ID=' + p.projectId)[0].values[0][0]);
    const nLines = erp.exec('SELECT COUNT(*) FROM C_ProjectLine WHERE c_project_id=' + p.projectId)[0].values[0][0];
    const tabs = erp.exec("SELECT t.Name, t.WhereClause, t.DisplayLogic, a.TableName FROM AD_Tab t JOIN AD_Table a ON a.AD_Table_ID=t.AD_Table_ID WHERE t.AD_Window_ID=130 AND t.IsActive='Y' AND a.TableName='C_ProjectLine' ORDER BY t.SeqNo")[0].values;
    const shown = l => !l || l.split('|').some(c => c.trim() === '@ProjectLineLevel@=' + level);
    const seen = tabs.map(t => ({ tab: t[0], shown: shown(t[2]), rows: erp.exec('SELECT COUNT(*) FROM C_ProjectLine WHERE c_project_id=' + p.projectId + ' AND ' + t[1])[0].values[0][0] }));
    const visible = seen.filter(t => t.shown).reduce((s, t) => s + t.rows, 0);
    out.push(nLines > 0 && visible === nLines ? 'PASS' : nLines ? 'FAIL' : 'INCONCLUSIVE');
    console.log('§S13_PURE F2 LINES-REACHABLE level=' + level + ' lines=' + nLines + ' visible=' + visible + ' tabs=' + JSON.stringify(seen) + ' => ' + out[out.length - 1]);
    erp.close();
  }
  const n = s => out.filter(v => v === s).length;
  console.log('§S13_PURE SUMMARY ' + n('PASS') + ' PASS / ' + n('FAIL') + ' FAIL verdict=' + (n('FAIL') || !out.length ? 'FAIL' : n('INCONCLUSIVE') ? 'INCONCLUSIVE' : 'PASS'));
  process.exit(n('FAIL') || !out.length ? 1 : 0);
})().catch(e => { console.log('§S13_PURE FAIL ' + e.stack); process.exit(1); });
