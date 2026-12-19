// §SEP witness — THE ISSUE it proves/disproves: can the 4D schedule and 5D rates be used with NO building database and NO geometry?
// Judged on the JSON the plan writes (builder `<out>_4d.json`, `<out>_5d.json`, `<out>_rates.json`). Usage: node witness_sep_schedule_rates_json.js <4d> <5d> <rates>
'use strict';
const fs = require('fs'), path = require('path');
const [f4, f5, fr] = process.argv.slice(2);
if (![f4, f5, fr].every((f) => f && fs.existsSync(f))) { console.log('§SEP-VERDICT INCONCLUSIVE inputs missing - nothing judged'); process.exit(2); }
global.window = {};
const API = require(path.join(__dirname, '..', 'viewer', 'analysis_sidecar.js'));
const d4 = JSON.parse(fs.readFileSync(f4, 'utf8')), d5 = JSON.parse(fs.readFileSync(f5, 'utf8')), RATES = JSON.parse(fs.readFileSync(fr, 'utf8'));
let judged = 0, failed = 0; const chk = (n, ok, i) => { judged++; if (!ok) failed++; console.log('§SEP-CHECK ' + n + ' ' + i + ' ' + (ok ? 'OK' : 'FAIL')); };
// 4D: the JSON becomes the captured schedule; no cpm generator and no DB is called
let cpmCalls = 0; const cpmNever = () => { cpmCalls++; return []; };
const j4 = API.json4D(d4); chk('4d-accepted', !!j4 && j4.tasks.length === d4.tasks.length, 'json4D accepts the 4d.v1 file (' + (j4 && j4.tasks.length) + ' tasks)');
const s4 = API.compute4D('civil_works_sequel', () => j4, cpmNever, null, null);
chk('4d-source', s4.source === 'json_4d' && s4.tasks.length === d4.tasks.length, 'compute4D uses the JSON schedule: source=' + s4.source);
chk('4d-no-generator', cpmCalls === 0, 'the CPM generator was not called (calls=' + cpmCalls + ')');
// 5D: the JSON rows are priced by the rates JSON only
const j5 = API.json5D(d5); chk('5d-accepted', !!j5 && j5.rows.length === d5.rows.length, 'json5D accepts the 5d.v1 file (' + (j5 && j5.rows.length) + ' rows)');
const priced = API.apply5DRates(j5, RATES, 'BDT');
chk('5d-priced-from-rates', priced.length === j5.rows.length && priced.every((r) => RATES[r.cls] && r.rate === RATES[r.cls].rate), 'every row priced from the rates JSON');
chk('5d-cost', priced.every((r) => r.cost === Math.round(r.rate * r.qty)), 'cost = round(rate x quantity)');
chk('no-geometry', d4.tasks.every((t) => Array.isArray(t.elements) && t.elements.length === 0), 'no element guid on any task');
console.log('§SEP-VERDICT ' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed + ' total_BDT=' + priced.reduce((a, r) => a + r.cost, 0));
process.exit(failed ? 1 : 0);
