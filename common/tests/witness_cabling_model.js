// ⚠ DO NOT REMOVE — W-CABLING-MODEL (bim-compiler prompts/datacentre_cabling.md §B5.3). READ THE LOG (common/tests/logs/witness_cabling_model*.log); an exit code is not evidence.
// PROVES: common/cabling_model.js the walk of a building file and its questions and what it writes back
// ISSUE it proves or disproves: "the walker adds cable or a crossing nobody agreed to, or asks nothing where the trays plainly stop".
// Method: a made-up cable list beside real public pipes (common/tests/cabling_fixture.js). The made-up engineer leaves 6 m on every cable and, on three, crosses a 1 m hole the trays do not show. Lengths expected are computed there, not here.
// Red controls: every route 20 % long (built in) · CM_BREAK=assume (a crossing taken without asking) · CM_BREAK=deaf (no question asked)
'use strict';
const fs = require('fs'), path = require('path'), { Witness } = require('../../witness_kit/contract.js'), P = require('../../witness_kit/paths.js');
const BR = process.env.CM_BREAK || '', LOGD = path.join(__dirname, 'logs'); fs.mkdirSync(LOGD, { recursive: true }); const LOGF = path.join(LOGD, 'witness_cabling_model' + (BR ? '_break_' + BR : '') + '.log'); fs.writeFileSync(LOGF, '');
const say = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); };
let src = fs.readFileSync(path.join(__dirname, '..', 'cabling_model.js'), 'utf8'); const swap = (a, b) => { if (!src.includes(a)) throw new Error('CM_BREAK: not in the module any more: ' + a); src = src.replace(a, b); };
if (BR === 'assume') swap("w.confirmed = (confirmed || [])", "w.confirmed = (confirmed && confirmed.length ? confirmed : [{ end: 'u4a', part: 'u1', distance_m: 1 }])");
if (BR === 'deaf') swap('if (!best) return null;', 'return null;');
const mod = { exports: {} }; new Function('module', 'window', 'require', src)(mod, undefined, (f) => require(path.join(__dirname, '..', f))); const M = mod.exports;
(async () => {
  const SQL = await require(P.nodeModule('sql.js'))(), fx = require('./cabling_fixture.js').build(SQL), db = new SQL.Database(fx.bytes), none = new SQL.Database(), m = M.read(db), s = M.defaults();
  const walkAll = (conf, set) => { const w = M.walk(m, set, conf); return { w, r: m.runs.map((x) => M.follow(m, w, x, set)) }; };
  const a = walkAll([], s), u = M.usual(m, a.r, s), c = M.crossing(m, a.w, a.r, s), b = c ? walkAll(c.crossings, s) : a, c2 = c ? M.crossing(m, b.w, b.r, s) : null, no = c ? M.crossing(m, a.w, a.r, s, c.crossings.map((x) => x.end + '>' + x.part)) : null;
  const set6 = Object.assign({}, s, { end_m: u ? u.each_end_m : 0 }); M.write(db, m, b.r, set6);
  const back = db.exec('SELECT run_id, metres, why, points, confirmed FROM cable_routes ORDER BY rowid')[0].values, kept = Object.fromEntries(db.exec('SELECT key, value FROM cable_settings')[0].values), U = (r) => m.runs.map((x, i) => [x, r[i]]).filter(([x]) => x.id[0] === 'U');
  say(`§CM_WALK runs=${m.runs.length} followed=${a.r.filter((x) => !x.why).length} usual_m=${u && u.middle_m.toFixed(2)} each_end_m=${u && u.each_end_m} | question cables=${c && c.runs.join()} gaps=${c && c.crossings.length} widest_m=${c && c.widest_m.toFixed(2)} | after yes: confirmed on ${b.r.filter((x) => x.confirmed).length} routes, next question=${c2 ? c2.runs.join() : 'none'}`);
  const rows = (k) => m.runs.map((x, i) => ({ id: x.id, engineer: x.length_m === null ? -1 : x.length_m, why: b.r[i].why || '', metres: b.r[i].why ? 0 : M.told(b.r[i], set6).metres * k }));
  const V = Witness('CABLING_MODEL').population(() => rows(1))
    .schema({ type: 'object', required: ['id', 'engineer', 'why', 'metres'], properties: { metres: { type: 'number', minimum: 0 } } })
    .invariant('M1 a file without port_boxes is refused, not read as empty', () => M.read(none) === null && M.states(none) === false)
    .invariant('M2 what the engineer leaves (6 m) is found, and only said: no route holds it before a yes', () => u && u.steady && Math.abs(u.middle_m - fx.LEFT) < 0.06 && u.each_end_m === 3 && a.r.every((x, i) => x.why || Math.abs(M.told(x, s).metres - x.metres) < 1e-9))
    .invariant('M3 before a yes the three cables go the long way round, over 60 m, and no crossing is taken', () => U(a.r).length === 3 && U(a.r).every(([, r]) => r.metres > 60 && r.confirmed === 0))
    .invariant('M4 the question is that one 1 m hole, for those three cables', () => !!c && c.crossings.length === 1 && Math.abs(c.widest_m - 1) < 1e-6 && c.crossings[0].end === 'u4a' && c.crossings[0].part === 'u1' && c.runs.slice().sort().join() === 'U1,U2,U3')
    .invariant('M5 after a yes they are short, one confirmed crossing each, and nothing more is asked; after a no the same hole is not asked again', () => !!c && U(b.r).every(([, r]) => r.metres < 25 && r.confirmed === 1) && !c2 && !no)
    .invariant('M6 with the 3 m left at each panel every cable is the engineer\'s to 1 m', (r) => { const q = r.filter((x) => !x.why && x.engineer > 0); return q.length === 27 && q.every((x) => Math.abs(x.metres - x.engineer) <= 1); })
    .invariant('M7 the two cables with an end not in the model say so', (r) => r.filter((x) => x.why).map((x) => x.id + x.why).join() === 'X1from_not_in_model,X2to_not_in_model')
    .invariant('M8 written back: one row a cable, the same metres, the points and the settings', () => back.length === m.runs.length && back.every((v, i) => v[0] === m.runs[i].id && (b.r[i].why ? v[2] === b.r[i].why && v[1] === null : Math.abs(v[1] - b.r[i].metres) < 1e-9 && JSON.parse(v[3]).length === b.r[i].points.length)) && kept.end_m === '3' && kept.reach_m === '1')
    .redControl(() => rows(1.2)).run(say);
  say(`§W_CABLING_MODEL pass=${V.pass} fail=${V.fail} ran=${V.ran} verdict=${V.fail ? 'FAIL' : V.ran ? 'PASS' : 'INCONCLUSIVE'}${BR ? ' break=' + BR : ''}`);
})().catch((e) => { say('§W_CABLING_MODEL verdict=FAIL ' + (e && e.stack || e)); process.exit(1); });
