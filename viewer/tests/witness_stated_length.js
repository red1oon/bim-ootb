#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-STATED-LENGTH (bim-compiler prompts/datacentre_cabling.md §B6.2). READ THE LOG (viewer/tests/logs/witness_stated_length.log); an exit code is not evidence.
// PROVES: common/stated_length.js the one owner of an element's length, viewer/nf_highlight_cost.js _selectionPriced, viewer/proj_order_state.js pricedRowsFor, viewer/analysis_sidecar.js compute5D, viewer/edit_delta.js readRecord,
//   viewer/schedule_author.js _linearWeighting and foldCost, viewer/main.js the 4D_QTO relay, viewer/boq_charts.html and viewer/mep_report.html the length query, capex/tools/fold_inputs.js compute5D
// ISSUE it proves or disproves: "a reader takes the longest side of a cable's box for its length, or leaves out a cable that has no box; or the change for cables moved the numbers of a building that has none".
// Method: each reader's OWN code is run (the page-bound ones by cutting their statement out of the file), on the public Duplex, with a spy on db.exec.
//   L1 Duplex as it is, and Duplex with a property table that states no length: every SQL text is what it is without the owner, and so are the totals
//   L2 a copy with 5 made-up cables (3 with a box, 2 without): the metres of IfcCableSegment = the sum of the stated rows, all 5 counted; every other class as in L1
//   L3 one cable that turns a corner: its length, not its box's side · the crew time of a cable follows its length · a row that states nothing usable leaves the box
//   L4 the rate: billed per M, not set (0 and named so, never another class's price), and a rate a person sets is used
// Red control, run every time: window.__statedLengthOff puts the old expression back; each reader must then miss the sum of L2.
//   BASE=<commit> also runs every reader of that commit beside today's on Duplex (git archive into a temp folder): the texts and totals before = after.
// INCONCLUSIVE, never PASS: no Duplex, a statement that could not be cut out, or a reader that saw no metres on Duplex.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), cp = require('child_process');
const P = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract.js');
const LOGF = path.join(__dirname, 'logs', 'witness_stated_length.log'); fs.mkdirSync(path.dirname(LOGF), { recursive: true }); fs.writeFileSync(LOGF, '');
const say = (m) => { process.stdout.write(m + '\n'); fs.appendFileSync(LOGF, m + '\n'); };
const stop = (why) => { say('§WITNESS_STATED_LENGTH INCONCLUSIVE ' + why + ' — nothing judged'); process.exit(2); };
const quiet = (fn) => { const k = ['log', 'warn', 'error'], was = k.map((x) => console[x]); k.forEach((x) => { console[x] = () => {}; }); try { return fn(); } finally { k.forEach((x, i) => { console[x] = was[i]; }); } };

const CABLE = 'IfcCableSegment', BLDG = 'Ifc2x3_Duplex_Federated', Q = 'Qto_CableSegmentBaseQuantities', TABLE = 'CREATE TABLE element_pset_common (guid TEXT, pset TEXT, name TEXT, value TEXT, source TEXT, PRIMARY KEY (guid, pset, name))';
// [guid, stated metres, box or null]: turns two corners · longer than its box · the engineer's figure, shorter than its box · two that could not be followed
const CABLES = [['cable_1', 16, [10, 6, 0.1]], ['cable_2', 12.345, [3, 0.1, 2.5]], ['cable_3', 5.5, [8, 4, 0.1]], ['cable_4', 40, null], ['cable_5', 9.1, null]];
const SUM = CABLES.reduce((s, c) => s + c[1], 0), SIDES = CABLES.reduce((s, c) => s + (c[2] ? Math.max(...c[2]) : 0), 0);

/** The text of one statement of a page-bound file, from `from` up to (not with) `to`; null when it is not there once. */
function cut(root, file, from, to) { const s = fs.readFileSync(path.join(root, file), 'utf8'), a = s.split(from); if (a.length !== 2) return null; const e = a[1].indexOf(to); return e < 0 ? null : from + a[1].slice(0, e); }

/** The ten readers of one tree. Each: (db, RATES) -> { metres: {class: m}, count: {class: n} | null }. */
function readers(root) {
  const rq = (f) => quiet(() => require(path.join(root, f))), PT = rq('viewer/provisional_totals.js'), SL = fs.existsSync(path.join(root, 'common/stated_length.js')) ? rq('common/stated_length.js') : null;
  const ED = rq('viewer/edit_delta.js'), PS = rq('viewer/proj_order_state.js'), AS = rq('viewer/analysis_sidecar.js'), SA = rq('viewer/schedule_author.js'), FI = rq('capex/tools/fold_inputs.js');
  const all = (db, sql, p) => { const r = db.exec(sql, p || []); return r.length ? r[0].values : []; }, guidsOf = (db) => all(db, 'SELECT guid FROM elements_meta').map((r) => r[0]);
  const add = (o, k, v) => { o[k] = (o[k] || 0) + (v || 0); return o; }, fold = (rows, cls, m, n) => { const o = { metres: {}, count: n ? {} : null }; rows.forEach((r) => { add(o.metres, cls(r), m(r)); if (n) add(o.count, cls(r), n(r)); }); return o; };
  const find = cut(root, 'viewer/nf_highlight_cost.js', 'var _SELCOST_CAP =', "// the bar's cost ="), relay = (cut(root, 'viewer/main.js', 'var dimSql =', '// S253d: Also relay') || cut(root, 'viewer/main.js', 'var dimRows = APP.db.exec(', '// S253d: Also relay')), boq = (cut(root, 'viewer/boq_charts.html', 'const dimSql =', 'if (dimRows.length)') || cut(root, 'viewer/boq_charts.html', 'const dimRows = db.exec(', 'if (dimRows.length)')), mep = (cut(root, 'viewer/mep_report.html', 'var linSql =', 'if (linR.length)') || cut(root, 'viewer/mep_report.html', 'var linR = db.exec(', '\n'));
  const gone = Object.entries({ find, relay, boq, mep }).filter((x) => !x[1]).map((x) => x[0]); if (gone.length) stop('the statement of ' + gone.join(', ') + ' is not where it was');
  const METRE = (R) => Object.fromEntries(Object.keys(R).map((k) => [k, { rate: 1000, unit: 'M' }]));   // every class billed per metre at 1000 a metre: a reader that gives only money then gives millimetres
  const page = (src, args) => new Function(...Object.keys(args), src)(...Object.values(args)), rows3 = (r) => fold(r.length ? r[0].values : [], (v) => v[1], (v) => v[3]);
  const priced = (db, R) => page(find + '\nreturn _selectionPriced;', { A: { db, dbQuery: (s, p) => all(db, s, p) }, ProvTotals: PT, StatedLen: SL, window: { RATES: R }, RATES: R })(new Set(guidsOf(db)), { uncapped: true });
  const secs = {
    'Find (nf_highlight_cost.js)': (db, R) => fold(priced(db, METRE(R)).rows, (r) => r.cls, (r) => r.qty, (r) => r.count),
    'order state (proj_order_state.js)': (db, R) => fold(PS.pricedRowsFor(db, guidsOf(db), { EditDelta: ED, RATES: METRE(R) }).rows, (r) => r.cls, (r) => r.qty, (r) => r.count),
    'sidecar (analysis_sidecar.js)': (db) => fold(AS.compute5D(db, BLDG).rows, (r) => r.cls, (r) => r.length_m, (r) => r.count),
    'hover (edit_delta.js)': (db) => { const g = all(db, "SELECT guid FROM elements_meta WHERE ifc_class='" + CABLE + "' OR guid IN (SELECT guid FROM elements_meta WHERE ifc_class<>'" + CABLE + "' ORDER BY guid LIMIT 200)").map((r) => r[0]);
      return fold(g.map((x) => ED.readRecord(db, x)).filter(Boolean), (r) => r.cls, (r) => ED.qtyOf('M', r.dims), () => 1); },
    '4D relay (main.js)': (db) => rows3(page(relay + '\nreturn dimRows;', { APP: { db }, ProvTotals: PT, StatedLen: SL, bld: BLDG })),
    '4D/5D page (boq_charts.html)': (db) => rows3(page(boq + '\nreturn dimRows;', { db, ProvTotals: PT, StatedLen: SL, _bldSafe: BLDG })),
    'MEP report (mep_report.html)': (db) => rows3(page(mep + '\nreturn linR;', { db, ProvTotals: PT, StatedLen: SL, bldSafe: BLDG })),
    '4D weighting (schedule_author.js)': (db, R) => { const w = SA._linearWeighting(db, R), cls = Object.fromEntries(all(db, 'SELECT guid, ifc_class FROM elements_meta')); const o = fold(Object.keys(w.length), (g) => cls[g], (g) => w.length[g], () => 1);
      Object.keys(o.metres).forEach((c) => { if (Math.abs(w.avgLength[c] * o.count[c] - o.metres[c]) > 1e-6) o.metres[c] = NaN; }); return o; },   // the class average and the elements' own lengths are two queries: they must agree
    '4D cost (schedule_author.js)': (db, R) => { ['DROP TABLE tasks', 'CREATE TABLE tasks (task_id TEXT, schedule_id TEXT, name TEXT, is_summary INT, schedule_start TEXT)', 'DELETE FROM task_elements'].forEach((s) => db.run(s));
      const c = all(db, 'SELECT DISTINCT ifc_class FROM elements_meta').map((r) => r[0]); c.forEach((k) => { db.run("INSERT INTO tasks VALUES (?,'S',?,0,'2026-01-01')", [k, k]); db.run('INSERT INTO task_elements SELECT ?, guid FROM elements_meta WHERE ifc_class=?', [k, k]); });
      return fold(SA.foldCost(db, 'S', METRE(Object.fromEntries(c.map((k) => [k, 1]))), null, '').phases, (p) => p.name, (p) => p.cost / 1000, (p) => p.elements); },
    'order fold in node (fold_inputs.js)': (db) => fold(FI.compute5D(db, BLDG), (r) => r.cls, (r) => r.length_m, (r) => r.count) };
  return { secs, SL, SA, ED, PS, AS, FI, priced, all, guidsOf };
}

(async () => {
  const src = P.input('buildings', 'Duplex_extracted.db'); if (!fs.existsSync(src)) stop('no ' + src);
  const SQL = await require(P.nodeModule('sql.js'))(), bytes = fs.readFileSync(src);
  /** A fresh copy of Duplex; `edit` prepares it; the spy then keeps the text of every query that reads a box. */
  const open = (edit) => { const db = new SQL.Database(Uint8Array.from(bytes)); if (edit) edit(db); const ex = db.exec.bind(db); db.sqls = []; db.exec = (s, p) => { if (/bbox_x/.test(s) && /elements_meta m/.test(s)) db.sqls.push(s); return ex(s, p); }; return db; };
  const put = (list) => (db) => { db.run(TABLE); list.forEach(([g, m, b]) => { db.run("INSERT INTO elements_meta (guid, ifc_class, element_name, storey, discipline, building) VALUES (?,?,?,'Level 1','CABLE',?)", [g, CABLE, 'Cable ' + g, BLDG]);
    db.run('INSERT INTO element_pset_common VALUES (?,?,?,?,?)', [g, Q, 'Length', String(m), 'list']); if (b) db.run('INSERT INTO element_transforms (guid, center_x, center_y, center_z, rotation_x, rotation_y, rotation_z, bbox_x, bbox_y, bbox_z) VALUES (?,1,1,1,0,0,0,?,?,?)', [g, ...b]); }); };
  const ratesOf = (root) => { const o = {}; quiet(() => vm.runInNewContext(fs.readFileSync(path.join(root, 'viewer/rates.js'), 'utf8') + '\n;__o.RATES=RATES;__o.getRate=getRate;', { __o: o, console, window: undefined })); return o; };
  const near = (a, b) => typeof a === 'number' && Math.abs(a - b) <= 1e-3, same = (a, b) => JSON.stringify(a) === JSON.stringify(b), others = (o) => { const r = Object.assign({}, o); delete r[CABLE]; return r; };
  const NOW = readers(P.ootb()), RT = ratesOf(P.ootb()), R = RT.RATES, names = Object.keys(NOW.secs), ALONE = { sql: (db, t) => t, key: () => '', count: () => 0 };
  const run = (T, n, db, rates) => { db.sqls.length = 0; const o = quiet(() => T.secs[n](db, rates || R)); o.sqls = db.sqls.slice(); return o; };
  const total = (o) => Object.values(o.metres).reduce((s, v) => s + v, 0);
  /** What a reader gives on the copy with the cables, judged against the rows of the list. */
  const cabled = (n, rows, tag) => { const o = run(NOW, n, open(put(CABLES))), m = o.metres[CABLE] || 0, c = o.count ? o.count[CABLE] || 0 : null; rows.push({ name: tag + n + ': metres of the cables = the sum of the rows' + (c === null ? '' : ', all counted'), got: m.toFixed(3) + (c === null ? '' : ' / ' + c), want: SUM.toFixed(3) + (c === null ? '' : ' / ' + CABLES.length), ok: near(m, SUM) && (c === null || c === CABLES.length) }); return o; };

  const plain = {}; for (const n of names) { plain[n] = run(NOW, n, open()); if (!(total(plain[n]) > 0) || !plain[n].sqls.length) stop('the reader ' + n + ' saw no metres on Duplex'); }
  const judge = () => {
    const rows = [], row = (name, got, want, ok) => rows.push({ name, got: String(got), want: String(want), ok: !!ok });
    for (const n of names) {   // L1
      const keep = Object.assign({}, NOW.SL); Object.assign(NOW.SL, ALONE); let bare; try { bare = run(NOW, n, open()); } finally { Object.assign(NOW.SL, keep); }
      const mute = run(NOW, n, open((db) => { db.run(TABLE); db.run("INSERT INTO element_pset_common SELECT guid, 'Pset_WallCommon', 'Length', '99', 'occurrence' FROM elements_meta LIMIT 5"); }));
      row('L1 ' + n + ': Duplex, the same SQL text and totals as without the owner', plain[n].sqls.length + ' texts, ' + total(plain[n]).toFixed(3) + ' m', bare.sqls.length + ' texts, ' + total(bare).toFixed(3) + ' m', same(plain[n], bare) && same(plain[n], mute));
    }
    for (const n of names) { const o = cabled(n, rows, 'L2 '), a = others(o.metres), b = others(plain[n].metres); row('L2 ' + n + ': every other class as before', Object.keys(a).length + ' classes', Object.keys(b).length + ' classes', same(a, b)); }
    for (const n of names) { const m = run(NOW, n, open(put([CABLES[0]]))).metres[CABLE] || 0; row('L3 ' + n + ': a cable that turns corners gives its length, not its box\'s side', m.toFixed(3), '16.000 (side 10)', near(m, 16)); }
    { const db = open(put(CABLES)), rules = { [CABLE]: { phase: 'MEP Rough-in', sequence: 7, resource: 'E' } }, els = quiet(() => NOW.SA._buildScheduleElements(db, rules, { rates: R, laborRates: { E: { productivity: { [CABLE]: 10 }, crew_size: 1, rate_per_day: 1 } } })), t = CABLES.filter((c) => c[2]).map((c) => (els.find((e) => e.guid === c[0]) || {}).installSecs), w = CABLES.filter((c) => c[2]).map((c) => Math.round(2880 * c[1] / (SUM / CABLES.length)));
      row('L3 the crew time of a cable follows its length', t.join(), w.join(), same(t, w)); }
    { const db = open((d) => { put([['cable_9', 'n/a', [2, 2, 1]]])(d); }), m = run(NOW, names[0], db).metres[CABLE]; row('L3 a row that holds no number states nothing: the box', m, 2, near(m, 2) && NOW.SL.count(db) === 0); }
    { const a = NOW.SL.key(open()), b = quiet(() => NOW.SL.key(open(put(CABLES)))); row('L3 the report\'s saved quantities of the two files never share a name', JSON.stringify(a) + ' / ' + b, '"" / another', a === '' && b.length > 1); }
    const pr = (RR) => quiet(() => { const db = open(put(CABLES)), env = { EditDelta: NOW.ED, RATES: RR, BigDecimal: require(P.ootb('erp/bigdecimal.js')), ScheduleAuthor: NOW.SA, LABOR_RATES: {}, SEQUENCE_RULES: {} };   // L4
      const pick = (rows) => rows.filter((r) => r.cls === CABLE)[0], rec = NOW.ED.deltaFor(NOW.ED.readRecord(db, 'cable_1'), null, { frag: { fragmented: {} }, lin: { avgLength: {} }, db: null }, env);
      return { find: pick(NOW.priced(db, RR).rows), order: pick(NOW.PS.pricedRowsFor(db, NOW.guidsOf(db), env).rows), sidecar: pick(NOW.AS.apply5DRates(NOW.AS.compute5D(db, BLDG), RR)), node: pick(NOW.FI.apply5DRates(NOW.FI.compute5D(db, BLDG), RR)), hover: { unit: rec.unit, rate: rec.rate, qty: rec.qtyBefore, unpriced: !rec.priced || undefined } }; });
    const un = pr(R), setR = pr(Object.assign({}, R, { [CABLE]: { rate: 12.5, unit: 'M', desc: 'Cable' } }));
    Object.keys(un).forEach((k) => { const u = un[k], s = setR[k], f = (r) => r.unit + ' rate ' + r.rate + (r.unpriced ? ' not set' : ''); row('L4 ' + k + ': billed per M, the rate not set and said so; the rate a person sets is used', f(u) + ' | ' + f(s), 'M rate 0 not set | M rate 12.5', f(u) === 'M rate 0 not set' && f(s) === 'M rate 12.5' && near(u.qty, k === 'hover' ? 16 : SUM)); });
    const packs = fs.readdirSync(P.ootb('viewer/rates')).filter((f) => /\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(P.ootb('viewer/rates', f), 'utf8')).materials).filter((m) => m && m[CABLE] && m[CABLE].rate != null).length;
    row('L4 no price is stated anywhere: the built-in row, the packs, getRate', (R[CABLE] || {}).rate + ' / ' + packs + ' packs / ' + RT.getRate(CABLE), 'null / 0 packs / 0', R[CABLE] && R[CABLE].rate === null && !packs && RT.getRate(CABLE) === 0);
    return rows;
  };
  const real = judge();
  // the old expression, reader by reader: each must miss the sum (it gives the boxes' sides, and not the two without a box)
  const red = []; globalThis.__statedLengthOff = true; try { names.forEach((n) => cabled(n, red, 'RED ')); } finally { delete globalThis.__statedLengthOff; }
  red.forEach((r) => real.push({ name: r.name.replace(/: metres.*/, ': the old expression is caught'), got: r.got, want: 'not ' + r.want + ' (sides ' + SIDES.toFixed(3) + ')', ok: !r.ok && near(parseFloat(r.got), SIDES) }));
  if (process.env.BASE) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stated-len-')); cp.execSync('git archive ' + process.env.BASE + " ':(glob)viewer/*.js' ':(glob)viewer/*.html' viewer/rates common ':(glob)capex/tools/*.js' ':(glob)erp/*.js' | tar -x -C " + tmp, { cwd: P.ootb(), stdio: ['ignore', 'ignore', 'pipe'], shell: '/bin/bash' });
    const OLD = readers(tmp), OR = ratesOf(tmp).RATES, strip = (o) => Object.assign({}, o, { sqls: o.sqls.map((s) => s.split(",'" + CABLE + "'").join('')) });
    for (const n of names) { const a = run(OLD, n, open(), OR), b = run(NOW, n, open()); real.push({ name: 'BASE ' + process.env.BASE + ' ' + n + ': Duplex, SQL text and totals before = after', got: b.sqls.length + ' texts, ' + total(b).toFixed(3) + ' m' + (same(a, b) ? '' : ' (but for the new class in the list of classes billed per metre)'), want: a.sqls.length + ' texts, ' + total(a).toFixed(3) + ' m', ok: a.sqls.length > 0 && same(a, strip(b)) }); }
    fs.rmSync(tmp, { recursive: true, force: true });
  } else say('  not run: the readers of an earlier commit beside today\'s (BASE=<commit>)');
  real.forEach((r) => say('  ' + (r.ok ? 'ok  ' : 'FAIL') + ' ' + r.name + ' got=' + r.got + ' want=' + r.want));
  const V = Witness('stated_length').population(() => real)
    .schema({ type: 'object', required: ['name', 'got', 'want', 'ok'], properties: { name: { type: 'string' }, got: { type: 'string' }, want: { type: 'string' }, ok: { type: 'boolean' } } })
    .invariant('every reader, every case holds', (rs) => rs.every((r) => r.ok))
    .invariant('ten readers were judged', () => names.length === 10)
    .redControl(() => { globalThis.__statedLengthOff = true; try { return judge(); } finally { delete globalThis.__statedLengthOff; } })
    .run(say);
  say('§W_STATED_LENGTH pass=' + V.pass + ' fail=' + V.fail + ' ran=' + V.ran + ' verdict=' + (V.fail ? 'FAIL' : V.ran ? 'PASS' : 'INCONCLUSIVE'));
})().catch((e) => { say(String(e && e.stack || e)); stop('the witness itself stopped'); });
