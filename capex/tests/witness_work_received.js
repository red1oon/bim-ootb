#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-WORK-RECEIVED (spec prompts/CAPEX_DASHBOARD.md §WORK-RECEIVED). READ THE LOG: every verdict is a §WORK_RECEIVED line; the exit code is not evidence.
// THE ISSUE it proves/disproves: "a contractor's order on a project is received in part and the Dashboard still shows no work: Actual, Physical and every figure by phase stay 0".
// HOW: our own ERP store in memory. The Viewer's fold (viewer/proj_fold.js) makes the projects, Generate PO (AD_Process 225) the orders, the document engine completes orders and receipts and reverses a receipt.
//   The expected figures are counted from the raw rows in whole numbers (BigInt), with none of the code under test; the tags tell which cable a line belongs to.
//   Projects: ONE (100 m at 4) · LIST (the 12 made-up cables x 5 steps) · TWO (one product in two phases, one tag in both). Where a claim needs a state a person can make, it is made by SQL on a copy, and the line says so.
// CLAIMS R1..R10 on their lines. Red controls: the PA row is changed and its claim must FAIL. INCONCLUSIVE when the page was not run (WORK_PAGE=0) or nothing was judged.
// Run: node devtools/code-facts/code-facts.js run capex/tests/witness_work_received.js      (WORK_PAGE=0 = without the browser)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto'), KIT = require('../../witness_kit/paths.js'), ROOT = KIT.ootb();
if (!globalThis.crypto || !globalThis.crypto.subtle) globalThis.crypto = crypto.webcrypto;
if (!process.env.SQLJS) process.env.SQLJS = KIT.nodeModule('sql.js');
const out = s => process.stdout.write(s + '\n'), LOGS = []; console.log = function () { LOGS.push(Array.prototype.join.call(arguments, ' ')); }; console.warn = console.log;
let judged = 0, fails = 0, incon = 0, redN = 0, redSeen = 0; const J = JSON.stringify;
const ck = (n, ok, i) => { judged++; if (!ok) fails++; out('  §WORK_RECEIVED ' + (ok ? 'PASS' : 'FAIL') + ' ' + n + (i === undefined ? '' : ' · ' + (typeof i === 'string' ? i : J(i)))); };
const inc = (n, w) => { incon++; out('  §WORK_RECEIVED INCONCLUSIVE ' + n + ' · ' + w); };
const A = require('../adapters.js'), T = require('../tiles.js'), PT = require('../pa_tiles.js'), MA = require('../tools/migration_apply.js'), PF = require(path.join(ROOT, 'viewer/proj_fold.js'));
const MIG = path.join(ROOT, 'capex/legacy/migration/iD13/postgresql'), SEQ = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/rates/sequence_rules.json'), 'utf8')).SEQUENCE_RULES, TODAY = '2027-01-01', NOW = TODAY + ' 10:00:00', USD = '100', NOTAV = 'no data (not available)', NOPA = 'no data (' + T.NOPA + ')';
const dec = (v, sc) => { const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(v)); if (!m) throw new Error('not a plain decimal: ' + v); const f = (m[3] || '').padEnd(sc, '0'); if (f.length > sc) throw new Error('more than ' + sc + ' decimals: ' + v); return BigInt(m[1] + m[2] + f); };
// 1e-5 money -> the page's two places, half away from zero (all amounts here are above zero)
const two = b => { const c = (b + 500n) / 1000n; return c / 100n + '.' + String(c % 100n).padStart(2, '0'); };
const four = (a, b) => { const r = (a * 1000000n * 2n + b) / (b * 2n), x = (r + 50n) / 100n; return x / 10000n + '.' + String(x % 10000n).padStart(4, '0'); };

// the made-up list of 12 cables and 5 steps (as tests/witness_fold_items.js); price = the contractor's
const CABLES = [['A1-01', 41.5], ['A1-011', 18.25], ['A1-01#pull', 7.125], ['A2 / N', 63], ['A2 / E', 63], ['B-7.1', 102.4], ['B-7.2', 99.999], ['C·spare', 12], ['10', 5.5], ['D (HV)', 240.75], ['É-3', 33.3], ["O'Neil 4", 0.5]].map(c => ({ name: c[0], m: c[1] }));
const STEPS = [['pull', 'Pull the cable', 'M', 4], ['fix', 'Fix the cable', 'M', 2.05], ['gland', 'Gland', 'EA', 27], ['term', 'Terminate', 'EA', 41.25], ['test', 'Test', 'EA', 90]].map((s, i) => ({ id: s[0], name: s[1], unit: s[2], price: s[3], value: 'W-STEP-' + s[0].toUpperCase(), seq: (i + 1) * 10 }));
const qtyOf = (c, s) => s.unit === 'M' ? c.m : 2;
const row = (tag, s, qty, task) => ({ disc: 'CABLE', cls: 'IfcCableSegment', storey: 'L1', count: 1, unit: s.unit, qty, rate: 1, cost: qty, taskId: task || s.id, guids: ['g_' + tag + (task || s.id)], product: { value: s.value, name: s.name, type: 'S', stocked: false }, item: tag });
const sched = ph => ({ start: '2026-11-01', phaseSeq: Object.fromEntries(ph.map((p, i) => [p[1], (i + 1) * 10])), tasks: ph.map(p => ({ id: p[0], phase: p[1], storey: 'all', guids: [] })) });

(async () => {
  const SQL = await require(KIT.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'erp/ad_seed.db')));
  fs.readFileSync(path.join(ROOT, 'erp/patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach(st => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* as the page's own boot */ } });
  ['ad_docvalue_overlay.js', 'ad_taxcat_overlay.js'].forEach(f => require(path.join(ROOT, 'erp', f)).ensure(db));
  const k = require(path.join(ROOT, 'erp/ws_kernel.js')).build(db), ML = k.ML, AP = require(path.join(ROOT, 'erp/ad_process.js')), AC = require(path.join(ROOT, 'erp/ad_callout.js')), GE = require(path.join(ROOT, 'erp/goal_engine.js'));
  ['support', 'support_stock', 'views', 'currency', 'uom', 'pricing', 'tax', 'sqlfn'].forEach(m => require(path.join(ROOT, 'erp/callouts', m + '.js')));
  const S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:work-received' }, deps = { SQL, GE, AC, T, A, log: () => {} };

  // ── the CAPEX rows, every script in name order, as SyncDB and the packs apply them ──
  const bad = []; fs.readdirSync(MIG).filter(f => /_CAPEX-.*\.sql$/.test(f)).sort().forEach(f => { const r = MA.apply(fs.readFileSync(path.join(MIG, f), 'utf8'), { file: f, run: s => db.run(s), convertSql: AC.convertSql, log: () => {}, has: t => k.q('SELECT 1 AS x FROM sqlite_master WHERE lower(name)=?', [t]).length > 0 }); if (r.failed) bad.push(f + ' ' + r.failed); });
  const mine = k.q("SELECT pa_measurecalc_id AS i, ad_client_id AS c, pa_measurecalc_uu AS u FROM pa_measurecalc WHERE pa_measurecalc_id BETWEEN 1000090 AND 1000096 ORDER BY 1");
  ck('R0 the 7 rows are installed at System, under the 7 names the page asks for, and no script failed', mine.length === 7 && mine.every(r => r.c === 0) && J(mine.map(r => r.u).sort()) === J(Object.values(PT.WORK).sort()) && !bad.length, { rows: mine.length, bad });

  // ── the three projects: fold, contractors' prices, Generate PO, completion ──
  const act = (fn, tag) => { const trx = new ML.Trx(k.q, k.env(S)); let r; try { r = fn(trx) || { ok: true }; } catch (e) { r = { ok: false, error: e.message }; } const ops = r.ok !== false ? trx.groupOps() : []; if (ops.length) k.commit(S, ops, { ws: 'work', tag }); return Object.assign({ ops }, r, { ok: r.ok !== false }); };
  const made = (r, t) => (r.ops.find(o => o.op_type === 'CRUD_CREATE' && o.table === t) || { fields: {} }).fields[t + '_id'];
  const save = (t, f) => { const r = act(trx => { const s = ML.save(trx, t, null, ML.newPO(trx, t, Object.assign({ ad_client_id: 11, ad_org_id: 11 }, f))); return { ok: s.ok, error: s.error }; }, t); if (!r.ok) throw new Error(t + ' not saved: ' + r.error); return made(r, t); };
  const doc = (t, id, a) => { const r = act(trx => { trx.update(t, trx.get(t, id), { docaction: a }); const x = ML.processIt(trx, t, id, a); return { ok: !!x.ok, error: x.msg }; }, t + a); if (!r.ok) throw new Error(t + ' ' + id + ' ' + a + ': ' + r.error); return k.q('SELECT docstatus AS s FROM ' + t + ' WHERE ' + t + '_id=?', [id])[0].s; };
  const vendors = [114, 121], phasesL = STEPS.map(s => [s.id, 'Cabling ' + s.name]), pid = {};
  const fold = (name, rows, ph) => { const r = PF.foldProjectOrder(db, name, rows, { seqRules: SEQ, packCurrencyISO: 'USD', clientId: 11, orgId: 11, now: NOW, schedule: sched(ph) }); pid[name] = r.projectId; db.run('UPDATE C_Project SET M_PriceList_Version_ID=104 WHERE C_Project_ID=?', [r.projectId]); return r; };
  fold('WORK_ONE', [row('T-100', STEPS[0], 100)], [phasesL[0]]);
  fold('WORK_LIST', CABLES.flatMap(c => STEPS.map(s => row(c.name, s, qtyOf(c, s)))), phasesL);
  fold('WORK_TWO', [row('N-1', STEPS[0], 10, 'n'), row('S-1', STEPS[0], 20, 's'), row('BOTH', STEPS[0], 5, 'n'), row('BOTH', STEPS[0], 7, 's')], [['n', 'North'], ['s', 'South']]);
  STEPS.forEach((s, i) => { const p = k.q('SELECT m_product_id AS i FROM m_product WHERE value=?', [s.value])[0].i, v = vendors[i < 2 ? 0 : 1];
    db.run("INSERT INTO m_product_po (m_product_id,c_bpartner_id,ad_client_id,ad_org_id,isactive,iscurrentvendor,c_currency_id,pricelist,pricepo,pricelastpo,vendorproductno,discontinued) VALUES (?,?,11,0,'Y','Y',100,0,?,0,?,'N')", [p, v, s.price, s.id]);
    db.run("INSERT INTO m_productprice (m_pricelist_version_id,m_product_id,ad_client_id,ad_org_id,isactive,pricelist,pricestd,pricelimit) SELECT v.m_pricelist_version_id,?,11,0,'Y',0,0,0 FROM m_pricelist_version v WHERE v.m_pricelist_version_id=104 OR v.m_pricelist_id=(SELECT po_pricelist_id FROM c_bpartner WHERE c_bpartner_id=?)", [p, v]); });
  const before = A.fromSqlite(db, { client: 11 }), noPO = flatOf(before, 'WORK_ONE');
  const ord = {}; for (const n of Object.keys(pid)) { const r = act(trx => AP.runInTrx(trx, 225, { tableId: 0, recordId: 0, params: { C_Project_ID: pid[n] } }), 'genpo'); if (!r.ok) throw new Error('Generate PO ' + n + ': ' + (r.summary || r.error)); ord[n] = k.q('SELECT c_order_id AS i FROM c_order WHERE c_project_id=? ORDER BY 1', [pid[n]]).map(x => x.i); ord[n].forEach(o => doc('c_order', o, 'CO')); }
  const linesOf = n => k.q('SELECT l.c_orderline_id AS id, l.c_order_id AS o, l.m_product_id AS p, l.description AS d, l.qtyordered AS qo, l.qtydelivered AS qd, l.priceactual AS pr, l.linenetamt AS net, l.c_uom_id AS u, p.value AS v FROM c_orderline l JOIN c_order o ON o.c_order_id=l.c_order_id JOIN m_product p ON p.m_product_id=l.m_product_id WHERE o.c_project_id=? ORDER BY 1', [pid[n]]);
  const receive = (n, want) => { const by = {}; linesOf(n).forEach(l => { const q = want(l); if (q) (by[l.o] = by[l.o] || []).push([l, q]); }); return Object.keys(by).map(o => { const h = k.q('SELECT * FROM c_order WHERE c_order_id=?', [o])[0];
    const io = save('m_inout', { c_order_id: Number(o), c_project_id: h.c_project_id, c_doctype_id: 122, issotrx: 'N', movementtype: 'V+', c_bpartner_id: h.c_bpartner_id, c_bpartner_location_id: h.c_bpartner_location_id, m_warehouse_id: h.m_warehouse_id, movementdate: TODAY + ' 00:00:00', dateacct: TODAY + ' 00:00:00', deliveryrule: 'A', deliveryviarule: 'P', freightcostrule: 'I', priorityrule: '5' });
    by[o].forEach(([l, q], i) => save('m_inoutline', { m_inout_id: io, line: (i + 1) * 10, c_orderline_id: l.id, m_product_id: l.p, movementqty: q, qtyentered: q, c_uom_id: l.u, m_locator_id: 101 })); return { io, status: doc('m_inout', io, 'CO') }; }); };
  out('§WORK_RECEIVED_DATA orders=' + J(ord) + ' lines one/list/two=' + Object.keys(pid).map(n => linesOf(n).length).join('/') + ' carrying a phase=' + k.q('SELECT count(*) AS n FROM c_orderline l JOIN c_order o ON o.c_order_id=l.c_order_id WHERE o.c_project_id IN (' + Object.values(pid) + ') AND l.c_projectphase_id>0')[0].n);

  // ── reading: the page's own way ──
  function flatOf(data, project, status) { const r = PT.compute(deps, data, { today: TODAY, status: status || 'all', org: '', category: '', project }); return Object.assign({ errors: r.pa.errors }, T.flatten(r.tiles)); }
  const read = d => A.fromSqlite(d || db, { client: 11 }), detail = (data, n) => T.projectDetail(data, { today: TODAY }, pid[n], (d2, f2) => PT.compute(deps, d2, f2));
  const ofPhase = (d, name) => { const p = d.phases.find(x => x.name === name); return p && p.work; }, w3 = w => w && [w.received, w.ordered, w.share];
  const sumUp = ls => { const r = ls.reduce((a, l) => a + dec(l.qd, 3) * dec(l.pr, 2), 0n), o = ls.reduce((a, l) => a + dec(l.net, 2) * 1000n, 0n); return [USD + ':' + two(r), USD + ':' + two(o), USD + ':' + four(r, o)]; };
  const change = (slot, f) => data => Object.assign({}, data, { pacalc: data.pacalc.map(r => r.PA_MeasureCalc_UU === PT.WORK[slot] ? f(Object.assign({}, r)) : r) }), same = d => d;
  const KEYD = " AND COALESCE(pl.Description,'')=COALESCE(ol.Description,'')", noDesc = ['phase_received', 'phase_ordered', 'phase_share', 'work_doubtful'].map(s => change(s, r => { if (!r.WhereClause.includes(KEYD)) throw new Error('the description is not in the key of ' + s); r.WhereClause = r.WhereClause.replace(KEYD, ''); return r; })).reduce((a, b) => d => b(a(d)), same);
  const twin = (from, to) => d => change(to, r => { const src = d.pacalc.find(x => x.PA_MeasureCalc_UU === PT.WORK[from]); r.SelectClause = src.SelectClause; return r; })(d);

  ck('R1a ordered, nothing received yet: 0.00 of its 400.00, a share of 0, not "no data"', J([0, 0, 0].map((_, i) => [flatOf(read(), 'WORK_ONE')].map(f => [f.work_received, f.work_ordered, f.work_received_share][i])[0])) === J(['100:0.00', '100:400.00', '100:0.0000']), flatOf(read(), 'WORK_ONE').work_received + ' before the order: ' + noPO.work_received);
  ck('R1b before any order the tile says "no data", never 0', noPO.work_received === 'no data' && noPO.work_received_share === 'no data' && !noPO.errors.length);
  const r1 = receive('WORK_ONE', () => 40), R1 = mut => { const f = flatOf(mut(read()), 'WORK_ONE'); return [f.work_received, f.work_ordered, f.work_received_share]; }, W1 = ['100:160.00', '100:400.00', '100:0.4000'];
  ck('R1c 100 at 4 ordered, 40 received by a completed receipt: 160.00 of 400.00, 0.4000', r1[0].status === 'CO' && J(R1(same)) === J(W1), R1(same));
  const d1 = k.q('SELECT committedamt AS c, invoicedamt AS i FROM c_project WHERE c_project_id=?', [pid.WORK_ONE])[0], f1 = flatOf(read(), 'WORK_ONE');
  ck('R1d C_Project itself still says 0 committed and 0 invoiced (so the figure is not read there); the contract figure is the same order\'s', !Number(d1.c) && !Number(d1.i) && f1.committed_contract === '100:' + Number(k.q('SELECT grandtotal AS g FROM c_order WHERE c_order_id=?', [ord.WORK_ONE[0]])[0].g).toFixed(2), { project: d1, contract: f1.committed_contract });

  // the list: of pull, three cables in part and one in full; of fix, one; of gland, all; of term and test nothing
  const GOT = { 'pull|A1-01': 10.5, 'pull|A1-011': 18.25, 'pull|A1-01#pull': 1.125, 'pull|D (HV)': 200, 'fix|A2 / N': 63 };
  const rl = receive('WORK_LIST', l => { const s = STEPS.find(x => x.value === l.v); return s.id === 'gland' ? 2 : GOT[s.id + '|' + l.d] || 0; });
  const R2 = mut => { const d = detail(mut(read()), 'WORK_LIST'), ls = linesOf('WORK_LIST'), bad = []; STEPS.forEach(s => { const want = sumUp(ls.filter(l => l.v === s.value)), got = w3(ofPhase(d, 'Cabling ' + s.name)); if (J(want) !== J(got)) bad.push([s.id, got, want]); }); const all = sumUp(ls), g = w3(d.work); if (J(all) !== J(g)) bad.push(['whole', g, all]); return { bad, d }; }, g2 = R2(same), tst = ofPhase(g2.d, 'Cabling Test');
  ck('R2a 60 order lines, 5 phases: received, ordered and share of each phase and of the project = counted from the rows', rl.every(x => x.status === 'CO') && linesOf('WORK_LIST').length === 60 && g2.d.phases.length === 5 && !g2.bad.length, g2.bad.length ? g2.bad : g2.d.phases.map(p => p.name + ' ' + p.work.received + ' of ' + p.work.ordered + ' ' + p.work.share));
  ck('R2b a phase with nothing received: 0.00 of its own 2160.00 (12 cables x 2 x 90)', J(w3(tst)) === J(['100:0.00', '100:2160.00', '100:0.0000']), w3(tst));
  ck('R2c every line found its phase: no "no phase" row, no doubtful line', g2.d.work.none === null && g2.d.work.doubtful === 0 && g2.d.work.byPhase === true, { none: g2.d.work.none, doubtful: g2.d.work.doubtful });

  // one product in two phases: N-1 is received, S-1 is not; BOTH is a tag of both phases
  receive('WORK_TWO', l => l.d === 'N-1' ? 4 : l.d === 'BOTH' && Number(l.qo) === 5 ? 5 : 0);
  const R3 = mut => { const d = detail(mut(read()), 'WORK_TWO'); return [w3(ofPhase(d, 'North')), w3(ofPhase(d, 'South')), w3(d.work.none), w3(d.work), d.work.doubtful]; };
  const W3 = [['100:16.00', '100:40.00', '100:0.4000'], ['100:0.00', '100:80.00', '100:0.0000'], ['100:20.00', '100:48.00', '100:0.4167'], ['100:36.00', '100:168.00', '100:0.2143'], 2], g3 = R3(same);
  ck('R3 two lines of one product with different tags are not mixed: North 16.00 of 40.00, South 0.00 of 80.00', J(g3.slice(0, 2)) === J(W3.slice(0, 2)), g3.slice(0, 2));
  ck('R5a a tag that stands in two phases: its 2 lines are named, stand once under "no phase" (20.00 of 48.00), and the whole is 36.00 of 168.00', J(g3.slice(2)) === J(W3.slice(2)), g3.slice(2));
  const onCopy = (sql, n, p) => { const c = new SQL.Database(db.export()); c.run(sql, p || []); const data = read(c); c.close(); return data; };
  { const cols = k.q('PRAGMA table_info(c_projectline)').map(c => c.name), pl = k.q("SELECT c_projectline_id AS i FROM c_projectline WHERE c_project_id=? AND description='N-1'", [pid.WORK_TWO])[0].i;   // on a copy: the project line N-1 stands there twice, in the same phase
    const d = detail(onCopy('INSERT INTO c_projectline (' + cols.join(',') + ') SELECT ' + cols.map(c => c.toLowerCase() === 'c_projectline_id' ? '99000001' : /_uu$/i.test(c) ? "'made-up-uu'" : c).join(',') + ' FROM c_projectline WHERE c_projectline_id=' + pl), 'WORK_TWO');
    ck('R5b the same project line twice in ONE phase (a copy made by SQL): said (3), still counted once in its phase', J(w3(ofPhase(d, 'North'))) === J(W3[0]) && J(w3(d.work)) === J(W3[3]) && d.work.doubtful === 3, [w3(ofPhase(d, 'North')), d.work.doubtful]); }
  { const d = detail(onCopy("UPDATE c_projectline SET c_orderpo_id=NULL WHERE description='N-1' AND c_project_id=" + pid.WORK_TWO), 'WORK_TWO');   // on a copy: the order line N-1 has no project line any more
    ck('R4 an order line no project line points to stands under "no phase" (36.00 of 88.00), North has nothing ordered, the whole stays', J(w3(d.work.none)) === J(['100:36.00', '100:88.00', '100:0.4091']) && J(w3(ofPhase(d, 'North'))) === J(['no data', 'no data', 'no data']) && J(w3(d.work)) === J(W3[3]), [w3(d.work.none), w3(ofPhase(d, 'North')), w3(d.work)]); }

  // another currency: on a copy, the second contractor's order is in EUR
  const EUR = String(k.q("SELECT c_currency_id AS c FROM c_currency WHERE iso_code='EUR'")[0].c), eo = ord.WORK_LIST[1], e7 = onCopy('UPDATE c_order SET c_currency_id=' + EUR + ' WHERE c_order_id=' + eo), l7 = linesOf('WORK_LIST'), e1 = sumUp(l7.filter(l => l.o !== eo)), e2 = sumUp(l7.filter(l => l.o === eo)).map(s => EUR + s.slice(3)), w7 = [0, 1, 2].map(i => [e1[i], e2[i]].sort().join(',')), d7 = detail(e7, 'WORK_LIST');
  ck('R7 an order in another currency stands apart, whole and by phase; nothing is added across', J(w3(d7.work)) === J(w7) && ofPhase(d7, 'Cabling Gland').received === EUR + ':648.00' && ofPhase(d7, 'Cabling Pull the cable').received.startsWith('100:'), w3(d7.work));

  // sources that cannot say: each says so, and no other tile moves
  const full = read(), F0 = flatOf(full, ''), MY = ['work_received', 'work_ordered', 'work_received_share'], others = f => J(Object.keys(F0).filter(x => MY.indexOf(x) < 0).map(x => [x, f[x]]));
  const s1 = flatOf(Object.assign({}, full, { orderlines: [], unavailable: full.unavailable.concat('orderlines') }), ''), s2 = (() => { const d = Object.assign({}, full); delete d.orderlines; return flatOf(d, ''); })(), s3 = flatOf(Object.assign({}, full, { pacalc: full.pacalc.filter(r => Object.values(PT.WORK).indexOf(r.PA_MeasureCalc_UU) < 0) }), '');
  ck('R8a a source that does not serve the order lines: "' + NOTAV + '", never 0, and no other tile moves', MY.every(x => s1[x] === NOTAV && s2[x] === NOTAV) && others(s1) === others(F0) && others(s2) === others(F0) && /^100:\d/.test(F0.work_received), { with: F0.work_received, without: s1.work_received });
  ck('R8b a source without these 7 rows: "' + NOPA + '", and no other tile moves', MY.every(x => s3[x] === NOPA) && others(s3) === others(F0) && !s3.errors.length, s3.work_received);
  const d8 = detail(Object.assign({}, full, { lines: full.lines.map(l => ({ C_ProjectLine_ID: l.C_ProjectLine_ID, C_Project_ID: l.C_Project_ID })) }), 'WORK_TWO'), d8b = detail(Object.assign({}, full, { meta: { client: 11, lacks_lines: ['Description'] } }), 'WORK_TWO');
  ck('R8c project lines read without phase, product, description, order: the whole figure stays, "by phase" says why it is missing', [d8, d8b].every(d => J(w3(d.work)) === J(W3[3]) && !d.work.byPhase && /read without/.test(d.work.noPhaseWhy) && d.phases.every(p => !p.work)), d8.work.noPhaseWhy);
  // the legacy read itself, with a server that answers as legacy does: no order-line type, a project-line type without the four outputs
  { const real = globalThis.fetch, cell = (c, v) => ({ '@column': c, val: v }), ans = { QueryCProjectLine: [[cell('C_ProjectLine_ID', '1'), cell('C_Project_ID', '5')]] };
    globalThis.fetch = async (u, o) => { const st = JSON.parse(o.body).ModelCRUDRequest.ModelCRUD.serviceType; return { status: 200, text: async () => J(st === 'QueryCOrderLine' ? { status: '500', message: 'Service type QueryCOrderLine not configured' } : { WindowTabData: { DataSet: { DataRow: (ans[st] || []).map(f => ({ field: f })) } } }) }; };
    let L; try { L = await A.loadLegacy({ base: 'http://made.up', login: { ClientID: 11 } }); } finally { globalThis.fetch = real; }
    ck('R8d the legacy read says the same: order lines unavailable, and which project line fields the read type lacks', L.unavailable.indexOf('orderlines') >= 0 && J(L.meta.lacks_lines) === J(['PlannedAmt', 'CommittedAmt', 'InvoicedAmt', 'C_ProjectPhase_ID', 'M_Product_ID', 'Description', 'C_OrderPO_ID']) && A.OPTIONAL.indexOf('orderlines') >= 0, L.meta.lacks_lines); }

  // ── the page (before the reversal, so that it has something to show) ──
  // the phases get days (made up), all but the last of the list: a phase without days has no bar to fill
  for (const n of ['WORK_LIST', 'WORK_TWO']) k.q('SELECT c_projectphase_id AS i FROM c_projectphase WHERE c_project_id=? ORDER BY seqno, c_projectphase_id', [pid[n]]).forEach((r, i, all) => { if (n === 'WORK_TWO' || i < all.length - 1) db.run('UPDATE c_projectphase SET startdate=?, enddate=? WHERE c_projectphase_id=?', ['2027-01-' + (10 + i) + ' 00:00:00', '2027-02-' + (10 + 3 * i) + ' 00:00:00', r.i]); });
  const bytes = Buffer.from(db.export()), pageData = read(), fAll = flatOf(pageData, '', 'active');
  if (process.env.WORK_PAGE === '0') inc('R10 the page', 'WORK_PAGE=0: not run');
  else await page(bytes, pageData, fAll);

  // the reversal: legacy leaves QtyDelivered at 0 and the order line as it was (measured on the real iDempiere, step S8). Our own engine is asked first; what it cannot do is said, and the figure is then judged on that state
  //   (R6a turns into a real judgement by itself on the day the engine accepts the reversal)
  let rev = null, why = ''; try { rev = doc('m_inout', r1[0].io, 'RC'); } catch (e) { why = e.message; }
  if (rev) ck('R6a the receipt reversed by our engine: 0.00 of the same 400.00', rev === 'RE' && J(R1(same)) === J(['100:0.00', '100:400.00', '100:0.0000']), R1(same));
  else inc('R6a the receipt reversed by our engine', 'our ERP refuses to reverse a vendor receipt: ' + why);
  const byHand = (n, set) => onCopy('UPDATE c_orderline SET ' + set + ' WHERE c_order_id IN (SELECT c_order_id FROM c_order WHERE c_project_id=' + pid[n] + ')'), asS = (d, r) => flatOf(byHand('WORK_ONE', 'qtyordered=100, qtyreserved=' + r + ', qtydelivered=' + d), 'WORK_ONE'), s6 = MY.map(x => asS(40, 60)[x]), s8 = MY.map(x => asS(0, 100)[x]), d6 = detail(byHand('WORK_LIST', 'qtydelivered=0'), 'WORK_LIST');
  ck('R6b the order line set BY HAND on a copy to what the real iDempiere leaves (measured, steps S6 and S8): 100 ordered / 60 reserved / 40 delivered = 160.00, after the reversal 100 / 100 / 0 = 0.00 of the same 400.00', J(s6) === J(W1) && J(s8) === J(['100:0.00', '100:400.00', '100:0.0000']), [s6, s8]);
  ck('R6c the same by hand on the list: every phase back to 0.00 of its own', d6.phases.length === 5 && d6.phases.every(p => p.work.received === '100:0.00' && p.work.ordered === ofPhase(g2.d, p.name).ordered), d6.work.received + ' of ' + d6.work.ordered);
  { const was = flatOf(read(), 'WORK_ONE').work_received; let st; try { st = doc('c_order', ord.WORK_ONE[0], 'CL'); } catch (e) { st = e.message; } const f = flatOf(read(), 'WORK_ONE'); out('§WORK_RECEIVED_FACT a CLOSED order (' + st + ') leaves the contract figure (' + f.committed_contract + ') and with it the work received (' + was + ' -> ' + f.work_received + '); its line now says ' + J(k.q('SELECT description AS d FROM c_orderline WHERE c_order_id=?', [ord.WORK_ONE[0]])[0].d)); }
  { const ls = linesOf('WORK_LIST'), o = ls.reduce((a, l) => a + dec(l.net, 2) * 1000n, 0n), q = ls.reduce((a, l) => a + dec(l.qo, 3) * dec(l.pr, 2), 0n); out('§WORK_RECEIVED_FACT the list received in full would read ' + two(q) + ' of ' + two(o) + ': the ordered money is rounded line by line (MOrderLine.java:369), the received money once'); }

  // ═══ red controls: the PA row changed, the claim must fail ═══
  const red = (what, caught, i) => { redN++; if (caught) redSeen++; else fails++; out('  §WORK_RECEIVED_RED ' + (caught ? 'caught' : 'NOT CAUGHT') + ' ' + what + ' · ' + J(i)); };
  const x1 = R2(twin('work_ordered', 'work_received')).bad, x2 = R2(twin('phase_ordered', 'phase_received')).bad; red('ordered taken for delivered, whole (R2)', x1.some(b => b[0] === 'whole') && !R2(same).bad.length, x1[0]); red('ordered taken for delivered, by phase: the 4 phases not received in full (R2)', x2.length === 4, x2[0]);
  const x3 = R3(noDesc); red('the description left out of the key (R3)', J(x3.slice(0, 2)) !== J(W3.slice(0, 2)) && J(R3(same)) === J(W3), x3.slice(0, 2));
  const JOIN = ' INNER JOIN C_ProjectLine pl ON (pl.C_OrderPO_ID=ol.C_Order_ID AND pl.M_Product_ID=ol.M_Product_ID' + KEYD + ')', x4 = R3(d => change('work_received', r => { r.SelectClause += JOIN; return r; })(d)); red('a join in place of the sub-select: a line found twice is counted twice (R5)', x4[3][0] === '100:56.00', x4[3]);

  const v = !judged ? 'INCONCLUSIVE' : fails ? 'FAIL' : incon ? 'INCONCLUSIVE' : 'PASS';
  out('§WORK_RECEIVED_VERDICT ' + v + ' judged=' + judged + ' fail=' + fails + ' inconclusive=' + incon + ' red=' + redSeen + '/' + redN); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2);

  async function page(bytes, data, want) {
    const { chromium } = require(KIT.nodeModule('playwright')), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
    const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/__work.db')) { r.writeHead(200, { 'Content-Type': 'application/octet-stream' }); return r.end(bytes); } fs.readFile(path.join(ROOT, u), (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': MIME[path.extname(u)] || 'application/octet-stream' }); r.end(e ? '404' : b); }); });
    await new Promise(r => srv.listen(0, r)); const br = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] }), base = 'http://localhost:' + srv.address().port + '/capex/index.html?db=__work.db&client=11&snapshot=__none.json&today=' + TODAY;
    try {
      for (const th of ['classic', 'executive']) for (const sk of ['light', 'dark']) {
        const pg = await (await br.newContext({ viewport: { width: 1500, height: 900 } })).newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
        await pg.goto(base + '&theme=' + th + '&skin=' + sk, { waitUntil: 'load' }); await pg.waitForFunction(() => window.__capex && window.__capex.rendered, null, { timeout: 60000 });
        const g = await pg.evaluate(keys => { const box = document.querySelector('#view [data-tile="work_received"]'), v = {}; keys.forEach(k => { const e = box && box.querySelector('[data-flat="' + k + '"]'); v[k] = e ? e.getAttribute('data-value') : null; }); return { v, n: document.querySelectorAll('#view [data-tile="work_received"]').length, text: box ? box.textContent.replace(/\s+/g, ' ').slice(0, 130) : null, seen: !!box && box.getBoundingClientRect().height > 0 }; }, MY);
        const num = Number(want.work_received.split(':')[1]).toLocaleString('en-US', { minimumFractionDigits: 2 });
        ck('R10a ' + th + ', ' + sk + ': one "Work received", its three strings = the computation\'s, the amount and the share are in its text', g.n === 1 && g.seen && MY.every(x => g.v[x] === want[x]) && g.text.includes(num) && g.text.includes(Math.round(100 * Number(want.work_received_share.split(':')[1])) + '%') && !errs.length, { text: g.text, want: MY.map(x => want[x]), errs: errs.slice(0, 2) });
        if (th === 'classic') for (const n of ['WORK_LIST', 'WORK_TWO']) {
          await pg.evaluate(h => { location.hash = h; }, '#project/' + pid[n] + '/cost'); await pg.waitForFunction(v => { const b = document.querySelector('#view .pcrumb b'); return b && b.textContent === v; }, n, { timeout: 30000 });
          const c = await pg.evaluate(() => { const two = tr => [].map.call(tr.querySelectorAll('[data-work]'), e => e.getAttribute('data-value')), q = s => document.querySelector('#costTable ' + s), nn = document.querySelector('[data-work-doubtful]'); return { rows: [].map.call(document.querySelectorAll('#costTable tbody tr[data-phase]'), tr => [tr.getAttribute('data-phase')].concat(two(tr))), none: q('tr[data-nophase]') ? two(q('tr[data-nophase]')) : null, total: two(q('tr.total')), heads: [].map.call(document.querySelectorAll('#costTable th'), e => e.textContent), widths: [].map.call(document.querySelectorAll('#costTable tr'), tr => tr.children.length), doubt: nn ? nn.getAttribute('data-work-doubtful') : null, card: document.querySelector('[data-workcard]').textContent.slice(0, 110) }; });
          const d = detail(data, n), pair = w => [w.received, w.share], wrows = d.phases.map(p => [p.name].concat(pair(p.work)));
          ck('R10b ' + sk + ', project ' + n + ', Cost: received and % of ordered of each phase, "no phase" and the total = the computation\'s; every row has a cell under each heading', J(c.rows) === J(wrows) && J(c.none) === J(d.work.none ? pair(d.work.none) : null) && J(c.total) === J(pair(d.work)) && c.heads.includes('Received') && c.heads.includes('% of ordered') && c.widths.every(w => w === c.heads.length) && c.doubt === (d.work.doubtful ? String(d.work.doubtful) : null), c);
          await pg.evaluate(h => { location.hash = h; }, '#project/' + pid[n] + '/schedule'); await pg.waitForFunction(() => { const p = document.querySelector('#view [data-panel="schedule"]'); return p && !p.hidden; }, null, { timeout: 30000 });
          const b = await pg.evaluate(() => [].map.call(document.querySelectorAll('#view .pbar'), e => { const w = [].find.call(document.querySelectorAll('#view .pwork'), x => x.getAttribute('data-phase') === e.getAttribute('data-phase')); return [e.getAttribute('data-phase'), w ? w.getAttribute('data-share') : null, w ? Number(w.getAttribute('width')) / Number(e.getAttribute('width')) : null]; }));
          const wantB = d.phases.filter(p => p.start && p.end).map(p => [p.name, Number(p.work.share.split(':')[1])]), dated = b.filter(x => wantB.some(y => y[0] === x[0])), tag = 'R10c ' + sk + ', project ' + n + ', Schedule: the strip in each phase\'s bar is as long as its share of work received';
          if (!wantB.length) inc(tag, 'its phases have no dates, so no bar is drawn'); else ck(tag, dated.length === wantB.length && b.filter(x => x[1] != null).length === wantB.length && wantB.every(y => dated.some(x => x[0] === y[0] && Number(x[1]) === y[1] && Math.abs(x[2] - Math.min(1, y[1])) < 1e-3)), b);
        }
        await pg.close();
      }
    } finally { await br.close(); srv.close(); }
  }
})().catch(e => { out('§WORK_RECEIVED_ERROR ' + (e && e.stack || e)); out('§WORK_RECEIVED_VERDICT FAIL judged=' + judged + ' fail=' + (fails + 1) + ' (stopped by an error)'); process.exit(1); });
