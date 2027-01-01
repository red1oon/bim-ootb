// ⚠ DO NOT REMOVE — W-FOLD-ITEMS (bim-compiler prompts/datacentre_cabling.md B7 part 2 "The fold", corrections 2 and 3). READ THE LOG: every verdict is a §FOLD_ITEMS line, the exit code is not the evidence.
// PROVES: viewer/proj_fold.js product and item on a row, viewer/find_erp_push.js a refused push is told, viewer/find_talk.js the spoken answer to a refused push
// THE ISSUES, each with the claim that shows it:
//   L  "the second cable of one step is taken for the first": 12 made-up cables x 5 made-up steps are 60 lines, by value; sums by phase and the bar's total are the list's own; folded again adds nothing
//   V  "a changed list reads the same": a changed length, a renamed cable and another product each give a new version tag and the lines are replaced
//   O  "a changed list replaces a line that is ordered already, so Generate PO orders it a second time": refused, told how many, not one byte of the database changed
//   D  "a task without dates gets the schedule's first day": no date on it, nor on a phase of which no task has one; dated ones as before; a date a person gave stays
//   P  "a contractor's step is made as a stocked item": product type S, not stocked, name and value as given; a class's product as before
//   H  "Generate PO refuses a project made here: nobody filled in its user, warehouse and payment term" (§B7.4): they are there by legacy's own rule, a person's stay, and G runs without typing them
//   X  "a product with tags on some rows only": stopped before anything is written
//   B  "a building without the two fields folds differently than before": three public models, with and without their 4D run: version tag, rows, amounts and notes the same as at commit ec8dc234b
//   G  Generate PO (AD_Process 225, erp/processes/ProjectGenPO.js) on that project, in memory: one order a contractor, each line's description = its cable's tag; again = nothing; carried back to the store the Viewer
//      reads (erp/bim_orders_overlay.js syncRows), the next changed push is refused
//   S  "the person is told the push succeeded": find_erp_push.js in node: the status says why, no success sound, nothing stored or sent on; the "Push again?" text says what happens
// RED CONTROLS: each is the shipped source with ONE text replaced (found exactly once); its claim must FAIL on it. Cable names, lengths, rates and prices below are MADE UP for the test.
// INCONCLUSIVE when something could not be judged (a building, its 4D run or the base commit is not on this machine). Run: node devtools/code-facts/code-facts.js run tests/witness_fold_items.js
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const KIT = require('../witness_kit/paths.js'), ROOT = KIT.ootb(), BASE = 'ec8dc234b';
if (!globalThis.crypto || !globalThis.crypto.subtle) globalThis.crypto = crypto.webcrypto;
const out = s => process.stdout.write(s + '\n'), LOGS = []; console.log = function () { LOGS.push(Array.prototype.join.call(arguments, ' ')); }; console.warn = console.log;
let judged = 0, fails = 0, incon = 0, redN = 0, redSeen = 0;
const ck = (n, ok, i) => { judged++; if (!ok) fails++; out('  §FOLD_ITEMS ' + (ok ? 'PASS' : 'FAIL') + ' ' + n + (i ? ' · ' + i : '')); };
const inc = (n, why) => { incon++; out('  §FOLD_ITEMS INCONCLUSIVE ' + n + ' · ' + why); };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const load = (src, file) => { const m = { exports: {} }; new Function('module', 'require', 'self', src)(m, p => require(path.resolve(path.dirname(path.join(ROOT, file)), p)), undefined); return m.exports; };
const once = (src, a, b) => { if (src.split(a).length !== 2) throw new Error('the text to break stands ' + (src.split(a).length - 1) + ' times in the source: ' + a.slice(0, 60)); return src.replace(a, () => b); };
const FOLD = 'viewer/proj_fold.js', PUSH = 'viewer/find_erp_push.js', SRC = read(FOLD), PSRC = read(PUSH);
const SEQ = JSON.parse(read('viewer/rates/sequence_rules.json')).SEQUENCE_RULES, NOW = '2027-01-01 10:00:00', B = 'FOLD_ITEMS_WITNESS';
const q = (db, sql, p) => { const r = db.exec(sql, p || []); return r.length ? r[0].values : []; };
const sha = db => crypto.createHash('sha256').update(db.export()).digest('hex');
const J = JSON.stringify;
// exact decimals, nothing of the code under test: '12.345' -> thousandths x hundredths as BigInt
const dec = (v, sc) => { const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(v)); if (!m) throw new Error('not a plain decimal: ' + v); const f = (m[3] || '').padEnd(sc, '0'); if (f.length > sc) throw new Error('more than ' + sc + ' decimals: ' + v); return BigInt(m[1] + m[2] + f); };

// ── the made-up list: 12 cables, 5 steps ── (two names share a beginning and one holds the sign the keys are joined with)
const CABLES = [['A1-01', 41.5], ['A1-011', 18.25], ['A1-01#pull', 7.125], ['A2 / N', 63], ['A2 / E', 63], ['B-7.1', 102.4], ['B-7.2', 99.999], ['C·spare', 12], ['10', 5.5], ['D (HV)', 240.75], ['É-3', 33.3], ["O'Neil 4", 0.5]].map(c => ({ name: c[0], m: c[1] }));
const STEPS = [['pull', 'Pull the cable', 'M', 1, 4.1], ['fix', 'Fix the cable', 'M', 1, 1.35], ['gland', 'Gland', 'EA', 2, 18], ['term', 'Terminate', 'EA', 2, 27.5], ['test', 'Test', 'EA', 1, 60]].map((s, i) => ({ id: s[0], name: s[1], unit: s[2], per: s[3], rate: s[4], value: 'W-STEP-' + s[0].toUpperCase(), seq: (i + 1) * 10 }));
const qtyOf = (c, s) => s.unit === 'M' ? c.m * s.per : s.per;
function rowsOf(cables, steps) {
  const r = [];
  cables.forEach((c, i) => (steps || STEPS).forEach(s => r.push({ disc: 'CABLE', cls: 'IfcCableSegment', storey: 'L' + (1 + i % 2), count: 1, unit: s.unit, qty: qtyOf(c, s), rate: s.rate, cost: Math.round(qtyOf(c, s) * s.rate), taskId: s.id, guids: ['cable_' + i], product: { value: s.value, name: s.name, type: 'S', stocked: false }, item: c.name })));
  return r;
}
const phaseOf = s => 'Cabling ' + s.name, schedOf = days => ({ start: '2026-11-01', phaseSeq: Object.fromEntries(STEPS.map(s => [phaseOf(s), s.seq])), tasks: STEPS.map(s => Object.assign({ id: s.id, phase: phaseOf(s), storey: 'all', guids: [] }, days ? days(s) : {})) });
const opts = x => Object.assign({ seqRules: SEQ, packCurrencyISO: 'USD', clientId: 11, orgId: 11, now: NOW, schedule: schedOf() }, x || {});
const changed = () => CABLES.map((c, i) => i === 3 ? { name: c.name, m: 64.5 } : c);
const LINES = "SELECT l.description, p.Value, l.plannedqty, l.plannedprice, l.plannedamt, h.Name FROM C_ProjectLine l JOIN M_Product p ON p.M_Product_ID=l.m_product_id JOIN C_Project j ON j.C_Project_ID=l.c_project_id JOIN C_ProjectPhase h ON h.C_ProjectPhase_ID=l.c_projectphase_id WHERE j.Value=? ORDER BY l.c_projectline_id";
const linesIn = db => q(db, LINES, [B]);
// the list against the lines, by value: every (cable, step) once, its quantity, price and amount
function sameAsList(db, cables) {
  const got = linesIn(db), left = new Map(got.map(l => [l[0] + '\u0000' + l[1], l])); let ok = got.length === cables.length * STEPS.length && left.size === got.length;
  cables.forEach(c => STEPS.forEach(s => { const l = left.get(c.name + '\u0000' + s.value); if (!l || dec(l[2], 3) !== dec(qtyOf(c, s), 3) || dec(l[3], 2) !== dec(s.rate, 2) || dec(l[4], 5) !== dec(qtyOf(c, s), 3) * dec(s.rate, 2) || l[5] !== phaseOf(s)) ok = false; }));
  return { ok, n: got.length };
}
const listSum = (cables, steps) => cables.reduce((a, c) => a + steps.reduce((b, s) => b + dec(qtyOf(c, s), 3) * dec(s.rate, 2), 0n), 0n);

(async () => {
  const SQL = await require(KIT.nodeModule('sql.js'))();
  // the ERP data as the Viewer opens it (ProjOrderState.openStore): seed + patch + the two overlays; BIM_StartDate / BIM_EndDate as the BIM Document plugin adds them
  const edb = new SQL.Database(fs.readFileSync(path.join(ROOT, 'erp', 'ad_seed.db')));
  read('erp/patches/ad_seed.db.sql').split(/;\s*\n/).forEach(st => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { edb.run(st); } catch (e) {} });
  ['ad_docvalue_overlay.js', 'ad_taxcat_overlay.js'].forEach(f => require(path.join(ROOT, 'erp', f)).ensure(edb));
  const taskCols = q(edb, 'PRAGMA table_info(C_ProjectTask)').map(r => r[1]); ['BIM_StartDate', 'BIM_EndDate'].forEach(c => { if (!taskCols.includes(c)) edb.run('ALTER TABLE C_ProjectTask ADD COLUMN ' + c + ' TEXT'); });
  const SEED = edb.export(); edb.close(); const erp = () => new SQL.Database(SEED);

  // ═══ the claims, each a function of the module under test: the shipped one below, a broken one in the red controls ═══
  const C = {
    L(PF) { const db = erp(), rows = rowsOf(CABLES), r = PF.foldProjectOrder(db, B, rows, opts()), a = sameAsList(db, CABLES), ph = q(db, 'SELECT h.Name, h.PlannedAmt FROM C_ProjectPhase h JOIN C_Project j ON j.C_Project_ID=h.C_Project_ID WHERE j.Value=?', [B]);
      const byPh = STEPS.every(s => { const p = ph.find(x => x[0] === phaseOf(s)); return p && dec(p[1], 5) === listSum(CABLES, [s]); }), LA = PF.lineAmounts(rows), total = listSum(CABLES, STEPS);
      const n0 = counts(db), r2 = PF.foldProjectOrder(db, B, rowsOf(CABLES), opts()), again = J(counts(db)) === J(n0) && r2.version.state === 'same' && Object.values(r2.created).every(v => v === 0) && sameAsList(db, CABLES).ok; db.close();
      const dn = erp(), noS = opts({ schedule: null }), p1 = PF.foldProjectOrder(dn, B, rowsOf(CABLES), noS), m0 = counts(dn), p2 = PF.foldProjectOrder(dn, B, rowsOf(CABLES), noS), plain = p1.created.lines === 60 && dec(p1.plannedAmt, 5) === total && p2.version.state === 'same' && J(counts(dn)) === J(m0) && p2.plannedAmt === p1.plannedAmt; dn.close();
      return [['L1 12 cables x 5 steps = 60 lines, each with its cable\'s name as description, its own quantity, price and amount', a.ok && r.created.lines === 60, 'lines=' + a.n],
        ['L2 the sum of each of the 5 phases and of the project = the list\'s own', ph.length === 5 && byPh && dec(r.plannedAmt, 5) === total, 'phases=' + ph.length + ' plannedAmt=' + r.plannedAmt],
        ['L3 the bar (lineAmounts) = what is posted: 60 lines, the same total', LA.lines.length === 60 && dec(LA.total.toString(), 5) === total && dec(LA.total.toString(), 5) === dec(r.plannedAmt, 5), 'bar=' + LA.total.toString() + ' lines=' + LA.lines.length],
        ['L4 folded again: nothing added, the same 60 lines', again, 'state=' + r2.version.state + ' ' + J(r2.created)],
        ['L5 the same list without a schedule: 60 lines, the same total, again = nothing added', plain, 'lines=' + p1.created.lines + ' plannedAmt=' + p1.plannedAmt + ' again=' + J(p2.created)]]; },
    V(PF) { const db = erp(), t0 = PF.foldProjectOrder(db, B, rowsOf(CABLES), opts()).version.tag, one = (rows, cables) => { const r = PF.foldProjectOrder(db, B, rows, opts()); return { r, ok: r.version.state === 'replaced' && r.version.replaced.lines === 60 && (!cables || sameAsList(db, cables).ok) && linesIn(db).length === 60 }; };
      const a = one(rowsOf(changed()), changed()), ren = CABLES.map((c, i) => i === 0 ? { name: 'A1-02', m: c.m } : c), b = one(rowsOf(CABLES), CABLES), c = one(rowsOf(ren), ren);
      const other = rowsOf(ren); other.forEach(r => { if (r.taskId === 'test') r.product = Object.assign({}, r.product, { value: 'W-STEP-TEST2', name: 'Test twice' }); }); const d = one(other); db.close();
      return [['V1 a changed length: the version says replaced, 60 lines, the new quantity on them', a.ok && a.r.version.tag !== t0, a.r.version.state + ' ' + J(a.r.version.replaced)], ['V2 back to the first list: the first tag again', b.ok && b.r.version.tag === t0, b.r.version.tag + ' / ' + t0],
        ['V3 only a cable\'s name changed: replaced', c.ok, c.r.version.state], ['V4 only a step\'s product changed: replaced', d.ok, d.r.version.state]]; },
    O(PF) { const db = erp(); PF.foldProjectOrder(db, B, rowsOf(CABLES), opts()); const id = q(db, "SELECT c_projectline_id FROM C_ProjectLine WHERE description='A2 / N' ORDER BY 1 LIMIT 1")[0][0];
      db.run('UPDATE C_ProjectLine SET c_orderpo_id=777001 WHERE c_projectline_id=?', [id]); const h0 = sha(db), r = PF.foldProjectOrder(db, B, rowsOf(changed()), opts()), h1 = sha(db), still = q(db, 'SELECT c_orderpo_id FROM C_ProjectLine WHERE c_projectline_id=?', [id]);
      const s = PF.foldProjectOrder(db, B, rowsOf(CABLES), opts()), kept = q(db, 'SELECT c_orderpo_id FROM C_ProjectLine WHERE c_projectline_id=?', [id]); db.close();
      return [['O1 one line ordered, a length changed: refused, the note names 1 ordered line', r.version.state === 'refused' && !!r.version.refused && r.version.refused.ordered === 1 && r.notes.some(n => /VERSION_REPLACE_REFUSED .* 1 line\(s\) already ordered/.test(n)), J(r.version)],
        ['O2 refused = not one byte of the database changed, the line still holds its order', h0 === h1 && still.length === 1 && still[0][0] === 777001, h0.slice(0, 12) + ' -> ' + h1.slice(0, 12)], ['O3 the same list with that line ordered: not refused, nothing added, the order stays on it', s.version.state === 'same' && Object.values(s.created).every(v => v === 0) && kept.length === 1 && kept[0][0] === 777001, s.version.state]]; },
    D(PF) { const dates = db => ({ ph: q(db, 'SELECT h.Name, h.StartDate, h.EndDate FROM C_ProjectPhase h JOIN C_Project j ON j.C_Project_ID=h.C_Project_ID WHERE j.Value=? ORDER BY h.SeqNo', [B]), tk: q(db, 'SELECT h.Name, t.BIM_StartDate, t.BIM_EndDate FROM C_ProjectTask t JOIN C_ProjectPhase h ON h.C_ProjectPhase_ID=t.C_ProjectPhase_ID JOIN C_Project j ON j.C_Project_ID=h.C_Project_ID WHERE j.Value=? ORDER BY h.SeqNo, t.C_ProjectTask_ID', [B]) });
      const empty = a => a.length === 5 && a.every(x => x[1] == null && x[2] == null), db = erp(); let u, why = ''; try { PF.foldProjectOrder(db, B, rowsOf(CABLES), opts()); u = dates(db); } catch (e) { u = { ph: [], tk: [] }; why = 'threw: ' + e.message; }
      const dbn = erp(); PF.foldProjectOrder(dbn, B, rowsOf(CABLES), opts({ schedule: schedOf(() => ({ sDays: null, eDays: null })) })); const un = dates(dbn); dbn.close();
      // dates a person typed on an undated phase, then the same push again
      db.run("UPDATE C_ProjectPhase SET StartDate='2027-02-03 00:00:00', EndDate='2027-02-09 00:00:00' WHERE Name=?", [phaseOf(STEPS[0])]); db.run("UPDATE C_ProjectTask SET BIM_StartDate='2027-02-03 00:00:00' WHERE C_ProjectPhase_ID=(SELECT C_ProjectPhase_ID FROM C_ProjectPhase WHERE Name=?)", [phaseOf(STEPS[0])]);
      let k = { ph: [[]], tk: [[]] }; try { PF.foldProjectOrder(db, B, rowsOf(CABLES), opts()); k = dates(db); } catch (e) {} db.close();
      // a phase with a dated and an undated task, a phase with dates, a phase without: days 3..8 from 2026-11-01 = 2026-11-04 .. 2026-11-09
      const sch = { start: '2026-11-01', phaseSeq: { P1: 10, P2: 20, P3: 30 }, tasks: [{ id: 'a', phase: 'P1', storey: 'x', guids: [] }, { id: 'b', phase: 'P1', storey: 'y', sDays: 3, eDays: 8, guids: [] }, { id: 'c', phase: 'P2', storey: 'x', sDays: 0, eDays: 2, guids: [] }, { id: 'd', phase: 'P3', storey: 'x', guids: [] }] };
      const dbm = erp(); PF.foldProjectOrder(dbm, B, ['a', 'b', 'c', 'd'].map(t => ({ disc: 'ARC', cls: 'IfcWall', storey: 'x', count: 1, unit: 'M2', qty: 2, rate: 5, cost: 10, taskId: t, guids: [] })), opts({ schedule: sch })); const mx = dates(dbm); dbm.close();
      const z = ' 00:00:00', tk = (p, a, b) => mx.tk.some(x => x[0] === p && x[1] === a && x[2] === b);
      return [['D1 tasks without a day (left out): no date on any of the 5 phases and 5 tasks', empty(u.ph) && empty(u.tk), why || J(u.ph[0])], ['D2 tasks without a day (null): the same', empty(un.ph) && empty(un.tk), J(un.ph[0])],
        ['D3 dated ones as before: a phase\'s window is that of its dated tasks, the undated task and phase carry none', J(mx.ph) === J([['P1', '2026-11-04' + z, '2026-11-09' + z], ['P2', '2026-11-01' + z, '2026-11-03' + z], ['P3', null, null]]) && mx.tk.length === 4 && tk('P1', '2026-11-04' + z, '2026-11-09' + z) && tk('P1', null, null) && tk('P2', '2026-11-01' + z, '2026-11-03' + z) && tk('P3', null, null), J(mx.ph)],
        ['D4 a date a person gave an undated phase and task stays after the same push again', k.ph[0][1] === '2027-02-03' + z && k.ph[0][2] === '2027-02-09' + z && k.tk[0][1] === '2027-02-03' + z, J(k.ph[0])]]; },
    P(PF) { const db = erp(); const r = PF.foldProjectOrder(db, B, rowsOf(CABLES).concat([{ disc: 'ELEC', cls: 'IfcW5Plain', storey: 'L1', count: 2, unit: 'EA', qty: 2, rate: 3, cost: 6, taskId: 'test', guids: [] }]), opts());
      const g = v => q(db, 'SELECT Name, ProductType, IsStocked, IsPurchased, IsActive FROM M_Product WHERE Value=?', [v]), steps = STEPS.map(s => g(s.value)), plain = g('IfcW5Plain'), cat = q(db, "SELECT COUNT(DISTINCT p.M_Product_Category_ID) FROM M_Product p JOIN M_Product_Category c ON c.M_Product_Category_ID=p.M_Product_Category_ID WHERE p.Value LIKE 'W-STEP-%' AND c.Value='BIM-CABLE'"); db.close();
      const du = erp(), un = PF.foldProjectOrder(du, B, rowsOf(CABLES).map(x => x.taskId === 'test' ? Object.assign(x, { rate: 0, cost: 0, unpriced: true }) : x), opts()), said = un.notes.filter(n => /^RATE_NOT_SET /.test(n)); du.close();
      return [['P3 a step without a rate: its 12 lines are named in the notes (their description is the tag alone), no note when all have one', J(said.map(n => n.slice(0, 21))) === J(['RATE_NOT_SET lines=12']) && !r.notes.some(n => /^RATE_NOT_SET/.test(n)), J(said)], ['P1 each step is one product: type S, not stocked, purchased, its name as given, category of the discipline', r.created.products === 6 && steps.every((x, i) => x.length === 1 && J(x[0]) === J([STEPS[i].name, 'S', 'N', 'Y', 'Y'])) && cat[0][0] === 1, J(steps[0])], ['P2 a class beside them stays a stocked item named as today', J(plain) === J([['IfcW5Plain (BIM)', 'I', 'Y', 'Y', 'Y']]), J(plain)]]; },
    H(PF) { const head = (db, v) => q(db, 'SELECT SalesRep_ID, M_Warehouse_ID, C_PaymentTerm_ID FROM C_Project WHERE Value=?', [v])[0], one = (sql) => { const d = erp(), r = q(d, sql)[0][0]; d.close(); return r; };
      const rule = [100, one('SELECT M_Warehouse_ID FROM AD_OrgInfo WHERE AD_Org_ID=11'), one("SELECT C_PaymentTerm_ID FROM C_PaymentTerm WHERE AD_Client_ID=11 AND IsDefault='Y'")];
      const db = erp(); PF.foldProjectOrder(db, B, rowsOf(CABLES), opts()); const a = head(db, B);
      db.run('UPDATE C_Project SET SalesRep_ID=NULL, M_Warehouse_ID=NULL, C_PaymentTerm_ID=NULL WHERE Value=?', [B]); const r2 = PF.foldProjectOrder(db, B, rowsOf(CABLES), opts()), b = head(db, B);
      db.run('UPDATE C_Project SET SalesRep_ID=NULL, M_Warehouse_ID=50001, C_PaymentTerm_ID=NULL WHERE Value=?', [B]); PF.foldProjectOrder(db, B, rowsOf(CABLES), opts()); const c = head(db, B);
      PF.foldAuthoredPhases(db, B + '_A', [{ name: 'P', seqno: 1 }], { now: NOW }); const d = head(db, B + '_A'); db.run('UPDATE AD_OrgInfo SET M_Warehouse_ID=NULL WHERE AD_Org_ID=11'); db.run("UPDATE C_PaymentTerm SET IsDefault='N'");
      const r4 = PF.foldProjectOrder(db, B + '_N', rowsOf(CABLES), opts()), e = head(db, B + '_N'), first = q(db, "SELECT M_Warehouse_ID FROM M_Warehouse WHERE AD_Org_ID=11 AND IsActive='Y' AND COALESCE(IsInTransit,'N')='N' ORDER BY Name")[0][0]; db.close();
      return [['H1 a project made here holds what legacy\'s own window puts into a New record: the user, the organisation\'s warehouse, the default payment term', rule.every(v => v > 0) && J(a) === J(rule) && J(d) === J(rule), J(a) + ' authored phases ' + J(d)],
        ['H2 a project made before this rule gets them at its next push, and nothing else of it changes', J(b) === J(rule) && r2.version.state === 'same' && r2.created.lines === 0, J(b)], ['H3 one of them there = a person\'s hand: none is touched', J(c) === J([null, 50001, null]), J(c)],
        ['H4 no warehouse named for the organisation, no default term: the first a login is offered, and the notes say what is missing', J(e) === J([100, first, null]) && r4.notes.some(n => /^NO_HEADER_DEFAULT default payment term/.test(n)), J(e)]]; },
    X(PF) { const db = erp(), h0 = sha(db), rows = rowsOf(CABLES); delete rows[7].item; let msg = null; try { PF.foldProjectOrder(db, B, rows, opts()); } catch (e) { msg = e.message; } const h1 = sha(db); db.close();
      return [['X1 a product with a tag on some rows and none on others: stopped, naming the product, nothing written', !!msg && msg.indexOf(rows[7].product.value) >= 0 && h0 === h1, J(msg)]]; },
  };
  const HEAD = ['salesrep_id', 'm_warehouse_id', 'c_paymentterm_id'];   // new on every project since §B7.4: judged by H, left out of B
  const TABLES = ['C_Project', 'C_ProjectPhase', 'C_ProjectTask', 'C_ProjectLine', 'M_Product', 'M_Product_Category', 'M_Product_Category_Acct', 'C_Order', 'C_OrderLine'];
  function counts(db) { return TABLES.map(t => q(db, 'SELECT COUNT(*) FROM ' + t)[0][0]); }
  function rowsOfTables(db) { return TABLES.map(t => { const r = db.exec('SELECT * FROM ' + t)[0]; if (!r) return [t]; const keep = r.columns.map((c, i) => /_uu$/i.test(c) || (t === 'C_Project' && HEAD.includes(c.toLowerCase())) ? -1 : i).filter(i => i >= 0); return [t].concat(r.values.map(v => J(keep.map(i => v[i])))); }); }   // all but the random UU columns
  const run = (key, PF, label) => { let res; try { res = C[key](PF); } catch (e) { res = [[key + ' threw', false, e.message]]; } return res; };

  const NEW = load(SRC, FOLD);
  Object.keys(C).forEach(k => run(k, NEW).forEach(r => ck(r[0], r[1], r[2])));

  // ═══ B: three public models against the fold of commit ec8dc234b ═══
  let OLD = null; try { OLD = load(cp.execFileSync('git', ['-C', ROOT, 'show', BASE + ':' + FOLD], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }), FOLD); } catch (e) { inc('B three public models', 'commit ' + BASE + ' is not in this clone'); }
  if (OLD) {
    const FI = require(path.join(ROOT, 'capex/tools/fold_inputs.js')), vm = require('vm'), ctx = vm.createContext({ console: { log() {}, warn() {} }, window: {}, fetch: () => Promise.reject(new Error('no')) });
    vm.runInContext(read('viewer/rates.js') + '\n;this.__R=RATES;', ctx); const hier = JSON.parse(read('viewer/rates/ifc_schema_hierarchy.json'));
    for (const bld of ['Duplex', 'HHS_Office_Federated', 'Hospital']) {
      const f = KIT.input('buildings', bld + '_extracted.db'); if (!fs.existsSync(f) || !fs.statSync(f).size) { inc('B ' + bld, 'no ' + f); continue; }
      const bdb = new SQL.Database(fs.readFileSync(f)), blds = q(bdb, 'SELECT DISTINCT building FROM elements_meta').map(r => r[0]); let sched = null; try { sched = FI.schedule4D(bld, '2026-11-01'); } catch (e) { sched = null; }
      if (!sched) inc('B ' + bld + ' with its 4D run', 'no persisted run for the current code (node scripts/cache_4d_run.js ' + bld + ')');
      for (const s of sched ? [null, sched] : [null]) {
        const priced = FI.apply5DRates(FI.compute5D(bdb, blds, s), ctx.__R), one = PF => { const db = erp(), o = { seqRules: SEQ, hierarchy: hier.hierarchy || hier, packCurrencyISO: 'USD', schedule: s, now: NOW }, r1 = PF.foldProjectOrder(db, bld + '_W', priced, o), t1 = rowsOfTables(db), r2 = PF.foldProjectOrder(db, bld + '_W', priced, o), t2 = rowsOfTables(db), LA = PF.lineAmounts(priced); db.close();
          return { tag: r1.version.tag, lines: r1.created.lines, amt: r1.plannedAmt, all: J([r1, r2, t1, t2, LA.lines.map(l => [l.key, l.taskId, l.rate, l.qty, l.amount.toString()]), LA.total.toString(), priced.map(p => LA.share(p).toString())]) }; };
        const a = one(OLD), b = one(NEW), tagged = priced.length && one(load(once(SRC, "'|' + JSON.stringify([productKey(r), _item(r)]) : '')", "'|' + JSON.stringify([productKey(r), _item(r)]) : '|')"), FOLD)).tag;
        ck('B ' + bld + (s ? ' with its 4D run' : ' without a schedule') + ': tag, notes, every row of ' + TABLES.length + ' tables, line amounts and shares as at ' + BASE, b.lines > 0 && a.all === b.all, 'tag ' + a.tag + ' / ' + b.tag + ' lines ' + a.lines + ' / ' + b.lines + ' amount ' + a.amt + ' / ' + b.amt + ' (rows in: ' + priced.length + ')');
        if (!s) red('a building without the fields gets another tag', tagged && tagged !== a.tag, bld);
      }
      bdb.close();
    }
  }

  // ═══ G: Generate PO on the folded project, in memory (as erp/tests/witness_project_procs.js runs it) ═══
  const db = erp(), P0 = NEW.foldProjectOrder(db, B, rowsOf(CABLES), opts()), pid = P0.projectId;
  // two contractors of the seed: Tree Farm Inc. (114, a purchase price list of its own) and Patio Fun, Inc. (121, none: the project's list)
  const vendors = q(db, "SELECT bp.c_bpartner_id FROM c_bpartner bp WHERE bp.isactive='Y' AND bp.isvendor='Y' AND bp.c_bpartner_id IN (114,121) AND EXISTS (SELECT 1 FROM c_bpartner_location l WHERE l.c_bpartner_id=bp.c_bpartner_id AND l.isactive='Y' AND l.isshipto='Y' AND l.isbillto='Y') ORDER BY 1 LIMIT 2").map(r => r[0]);
  const vendorOf = i => vendors[i < 2 ? 0 : 1], prodId = Object.fromEntries(q(db, "SELECT Value, M_Product_ID FROM M_Product WHERE Value LIKE 'W-STEP-%'"));
  if (vendors.length < 2 || Object.keys(prodId).length !== 5) inc('G Generate PO', 'two vendors of the seed and the 5 step products are needed: ' + J([vendors, prodId]));
  else {
    // what a person fills in: the project's price list version (one contractor has none of its own); each step's contractor and price (made up: 1.5 x the rate); the steps on the price list at 0.
    //   Sales representative, warehouse and payment term are NOT typed in: the fold put them there (§B7.4)
    db.run('UPDATE C_Project SET M_PriceList_Version_ID=104 WHERE C_Project_ID=?', [pid]);
    STEPS.forEach((s, i) => { db.run("INSERT INTO m_product_po (m_product_id,c_bpartner_id,ad_client_id,ad_org_id,isactive,iscurrentvendor,c_currency_id,pricelist,pricepo,pricelastpo,vendorproductno,discontinued) VALUES (?,?,11,0,'Y','Y',100,0,?,0,?,'N')", [prodId[s.value], vendorOf(i), Math.round(s.rate * 150) / 100, s.id]);
      db.run("INSERT INTO m_productprice (m_pricelist_version_id,m_product_id,ad_client_id,ad_org_id,isactive,pricelist,pricestd,pricelimit) SELECT v.m_pricelist_version_id,?,11,0,'Y',0,0,0 FROM m_pricelist_version v WHERE v.m_pricelist_version_id=104 OR v.m_pricelist_id=(SELECT po_pricelist_id FROM c_bpartner WHERE c_bpartner_id=?)", [prodId[s.value], vendorOf(i)]); });
    const store = new SQL.Database(db.export());   // the Viewer's store: the same rows, kept apart from the ERP's
    if (!process.env.SQLJS) process.env.SQLJS = KIT.nodeModule('sql.js');
    const k = require(path.join(ROOT, 'erp/ws_kernel.js')).build(db), ML = k.ML, AP = require(path.join(ROOT, 'erp/ad_process.js')), S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:fold-items' };
    // each of the three emptied in turn: what Generate PO says then. Tried, never committed; the value is put back
    { const says = {}; for (const c of HEAD) { const was = q(db, 'SELECT ' + c + ' FROM C_Project WHERE C_Project_ID=?', [pid])[0][0]; db.run('UPDATE C_Project SET ' + c + '=NULL WHERE C_Project_ID=?', [pid]); let r; try { r = AP.runInTrx(new ML.Trx(k.q, k.env(S)), 225, { tableId: 0, recordId: 0, params: { C_Project_ID: pid } }); } catch (e) { r = { ok: false, summary: 'threw ' + e.message }; }
        says[c] = (r.ok ? 'ok ' : 'refused ') + r.summary; db.run('UPDATE C_Project SET ' + c + '=? WHERE C_Project_ID=?', [was, pid]); }
      ck('G0 without the user or the warehouse Generate PO refuses, in legacy\'s own words (§A0b)', /^refused .*Sales Representative - SalesRep_ID/.test(says.salesrep_id) && /^refused .*M_Warehouse_ID/.test(says.m_warehouse_id), J(says)); }
    const genPO = () => { let t = null; const trx = new ML.Trx(k.q, k.env(S)); try { t = AP.runInTrx(trx, 225, { tableId: 0, recordId: 0, params: { C_Project_ID: pid } }); } catch (e) { t = { ok: false, summary: 'threw ' + e.message, logs: [] }; } const ops = t.ok ? trx.groupOps() : []; if (ops.length) k.commit(S, ops, { ws: 'fold_items' }); return { ok: t.ok, summary: t.summary, logs: t.logs || [], ops }; };
    const r1 = genPO(), orders = k.q('SELECT * FROM c_order WHERE c_project_id=? ORDER BY c_order_id', [pid]), ol = o => k.q('SELECT * FROM c_orderline WHERE c_order_id=?', [o.c_order_id]), all = orders.flatMap(o => ol(o).map(l => [Number(o.c_bpartner_id), Number(l.m_product_id), l.description, Number(l.qtyordered), Number(l.priceactual)]));
    const want = CABLES.flatMap(c => STEPS.map((s, i) => [Number(vendorOf(i)), Number(prodId[s.value]), c.name, qtyOf(c, s), Math.round(s.rate * 150) / 100])), srt = a => J(a.map(x => J(x)).sort());
    ck('G1 one order a contractor: 2 orders, both for this project', r1.ok && orders.length === 2 && J(orders.map(o => Number(o.c_bpartner_id)).sort()) === J(vendors.map(Number).sort()), 'ok=' + r1.ok + ' "' + r1.summary + '" orders=' + J(orders.map(o => [o.documentno, o.c_bpartner_id])));
    ck('G2 60 order lines; each one\'s description = its cable\'s tag, its step, quantity and the contractor\'s price', all.length === 60 && srt(all) === srt(want), 'lines=' + all.length + ' first=' + J(all[0]));
    ck('G3 within an order the product and the description name one line', all.length > 0 && new Set(all.map(x => J(x.slice(0, 3)))).size === all.length);
    const marked = k.q('SELECT count(*) AS n FROM c_projectline WHERE c_project_id=? AND c_orderpo_id>0', [pid])[0].n, n0 = J([k.q('SELECT count(*) AS n FROM c_order')[0].n, k.q('SELECT count(*) AS n FROM c_orderline')[0].n]), r2 = genPO(), n1 = J([k.q('SELECT count(*) AS n FROM c_order')[0].n, k.q('SELECT count(*) AS n FROM c_orderline')[0].n]);
    ck('G4 run again: nothing more, all 60 project lines answer "Line was ordered previously"', marked === 60 && n0 === n1 && r2.ops.length === 0 && r2.logs.filter(l => l.msg === 'Line was ordered previously').length === 60, 'marked=' + marked + ' ' + n0 + ' -> ' + n1);
    // the ERP's own way back to the file the Viewer reads, on a file held in memory
    let bytes = store.export(); const fh = { getFile: async () => ({ arrayBuffer: async () => bytes.slice().buffer }), createWritable: async () => ({ write: async b => { bytes = new Uint8Array(b); }, close: async () => {} }) };
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { storage: { getDirectory: async () => ({ getDirectoryHandle: async () => ({ getFileHandle: async () => fh }) }) } } });
    const BO = require(path.join(ROOT, 'erp/bim_orders_overlay.js')); await BO.syncRows(SQL, s => k.q(s), BO.touched(r1.ops.map(o => ({ parameters: o.params || o.parameters || o }))));
    const back = new SQL.Database(bytes), inStore = q(back, 'SELECT COUNT(*) FROM C_ProjectLine WHERE c_project_id=? AND c_orderpo_id>0', [pid])[0][0], r3 = NEW.foldProjectOrder(back, B, rowsOf(changed()), opts());
    ck('G5 the orders reach the Viewer\'s store, and a changed length pushed from there is refused with all 60 lines named', inStore === 60 && r3.version.state === 'refused' && r3.version.refused.ordered === 60, 'inStore=' + inStore + ' ' + J(r3.version)); back.close(); store.close();
  }
  db.close();

  // ═══ S: what the person is told ═══
  async function told(PF, pushSrc) {
    globalThis.window = globalThis; globalThis.ProjFold = PF; globalThis.SEQUENCE_RULES = SEQ; const sounds = []; globalThis.__sfx = { play: id => sounds.push(id) };
    const made = [], el = tag => { const e = { tag, style: {}, kids: [], textContent: '', setAttribute(a, v) { this[a] = v; }, appendChild(x) { this.kids.push(x); x.parentNode = this; if (x.id) made.push(x); }, removeChild(x) { made.splice(made.indexOf(x), 1); }, focus() {} }; return e; };
    const body = el('body'); globalThis.document = { createElement: el, body, getElementById: id => made.find(x => x.id === id) || null, addEventListener() {}, removeEventListener() {} };
    let sent = 0, saved = 0; globalThis.ErpPushPlan = { planFromDb: () => ({ plan: {}, notes: [] }), bimootbServiceTypes: () => ({}) }; globalThis.ErpRestPush = { pushProjectOrder: async () => { sent++; return { projectId: 5, created: {} }; } };
    const sdb = erp(); globalThis.ProjOrderState = { storeStamp: async () => 'w', shared: async () => ({ db: sdb }), persistShared: async () => { saved++; return true; } };
    const m = { exports: {} }; new Function('module', 'require', 'window', pushSrc)(m, p => require(path.resolve(ROOT, 'viewer', p)), globalThis);
    const A = { activeBuilding: B, _SQL: SQL, status: { textContent: '' }, cachedFetch: () => Promise.reject(new Error('not used')), LEGACY_ERP: { base: 'http://made.up', via: 'witness' }, LEGACY_ERP_CTX: {} }; let rows = rowsOf(CABLES), set = new Set(['g1', 'g2']);
    const api = m.exports.create({ A, elErpOpen: el('a'), getLastSelSet: () => set, getLastSelLabel: () => 'made up', selectionPriced: () => ({ capped: false, elements: 12, rows }), cur: () => 'USD', askErpLogin: async () => ({ user: 'u', pass: 'p', clientId: 11, roleId: 1, orgId: 11, warehouseId: 1 }) });
    const bar = api.basisAmount(set), note = () => q(sdb, 'SELECT Note FROM C_Project WHERE Value=?', [B])[0][0], planned = () => q(sdb, 'SELECT PlannedAmt FROM C_Project WHERE Value=?', [B])[0][0];
    let ask = ''; const push = async () => { const p = api.pushToErp(); await new Promise(r => setTimeout(r, 0)); const d = made.find(x => x.id === 'find-erp-again'); if (d) { ask = d.kids[0].kids.map(x => x.textContent).join(' | '); const yes = d.kids[0].kids.flatMap(x => x.kids).find(x => x.id === 'find-erp-again-push'); yes.onclick(); } await p; return A.status.textContent; };
    await push(); const first = { sent, saved, sounds: sounds.slice(), note: note(), planned: planned(), lines: q(sdb, 'SELECT COUNT(*) FROM C_ProjectLine l JOIN C_Project j ON j.C_Project_ID=l.c_project_id WHERE j.Value=?', [B])[0][0] };
    sdb.run("UPDATE C_ProjectLine SET c_orderpo_id=777001 WHERE description='A2 / N' AND m_product_id=(SELECT M_Product_ID FROM M_Product WHERE Value='W-STEP-PULL')"); rows = rowsOf(changed()); set = new Set(['g3']); const said = await push(), after = { sent, saved, sounds: sounds.slice(first.sounds.length), note: note() };
    sdb.run('UPDATE C_ProjectLine SET c_orderpo_id=NULL WHERE c_orderpo_id=777001'); sdb.run('CREATE TABLE IF NOT EXISTS C_ProjectIssue (C_ProjectIssue_ID INTEGER, C_Project_ID INTEGER)'); sdb.run('INSERT INTO C_ProjectIssue (C_ProjectIssue_ID, C_Project_ID) SELECT 9999901, C_Project_ID FROM C_Project WHERE Value=?', [B]); const said2 = await push(); sdb.close();
    const ends = eval(/var PUSH_END = (\/.*\/);/.exec(read('viewer/find_talk.js'))[1]), okd = bar.detail.reduce((a, d) => a + dec(d.amount, 5), 0n);
    return [['S1 a first push is stored, sent on and sounded as a success', first.lines === 60 && first.sent === 1 && first.saved === 1 && first.sounds.includes('erp_pushed') && first.note === 'g1,g2', J(first)],
      ['S2 the bar\'s figure = what that push posted; its details are the 5 steps by their products', dec(bar.totalExact, 5) === dec(first.planned, 5) && bar.lines === 60 && J(bar.detail.map(d => d.cls).sort()) === J(STEPS.map(s => s.value).sort()) && okd === dec(bar.totalExact, 5), bar.totalExact + ' ' + J(bar.detail[0])],
      ['S3 a changed push with one line ordered: the person is told so, in words, and not that it worked', said === 'Project Order not changed: 1 line is already ordered.' && J(after.sounds) === J(['erp_reject']), J(said) + ' ' + J(after.sounds)],
      ['S4 … and nothing was stored or sent on', after.saved === first.saved && after.sent === first.sent && after.note === first.note, J(after)],
      ['S5 the same for a project with material issued', said2 === 'Project Order not changed: 1 issue is already booked on it.', J(said2)],
      ['S6 the voice ends its wait on that line and does not count it as pushed', ends.test(said) && ends.test(said2) && !/^Project Order: /.test(said), ''],
      ['S7 "Push again?" says what happens: the same adds nothing, another replaces, unless ordered or issued', /The same selection again adds nothing\. A different one replaces its lines, unless something is already ordered or issued\./.test(ask) && !/adds only what is not there/.test(ask), J(ask)]];
  }
  (await told(NEW, PSRC)).forEach(r => ck(r[0], r[1], r[2]));

  // ═══ red controls: one text of the shipped source replaced; the claim named must fail ═══
  function red(what, caught, info) { redN++; if (caught) redSeen++; else fails++; out('  §FOLD_ITEMS_RED ' + (caught ? 'caught' : 'NOT CAUGHT') + ' ' + what + (info ? ' · ' + info : '')); }
  const broken = (what, key, claim, a, b) => { const res = run(key, load(once(SRC, a, b), FOLD)), hit = res.filter(r => !r[1]).map(r => r[0].slice(0, 2)); red(what, hit.includes(claim), 'claims that fail: ' + (hit.join(' ') || 'none')); };
  broken('the tag left out of the lookup of a line', 'L', 'L1', ' AND COALESCE(c_projecttask_id,-1)=? AND (? IS NULL OR description=?)", [projId, prodId, phId, lnTask == null ? -1 : lnTask, item, item])', ' AND COALESCE(c_projecttask_id,-1)=?", [projId, prodId, phId, lnTask == null ? -1 : lnTask])');
  broken('the same, for a list without a schedule', 'L', 'L5', ' AND m_product_id=? AND (? IS NULL OR description=?)", [projId, prodId, item, item])', ' AND m_product_id=?", [projId, prodId])');
  broken('the tag left out of the key of a line', 'L', 'L1', "(it == null ? '' : '\\u001f' + it + '\\u001f')", "''");
  broken('something added to the tag in the description', 'L', 'L1', 'item != null ? item : byDisc', "item != null ? item + ' · ' + cnt + ' ea' : byDisc");
  broken('the ordered check taken out', 'O', 'O1', 'actuals > 0 || ordered > 0', 'actuals > 0');
  broken('an undated task given the schedule\'s first day', 'D', 'D1', 'd === Infinity || d === -Infinity ? null : new Date(', 'd === Infinity || d === -Infinity ? SCH.start + " 00:00:00" : new Date(');
  broken('a person\'s date overwritten by none', 'D', 'D4', 'if (w && !sDate && !eDate) {', 'if (false) {');
  broken('the version tag blind to product and tag', 'V', 'V3', 'r.product || _item(r) != null ?', 'false ?');
  broken('a step made as a stocked item', 'P', 'P1', "own && own.type || 'I'", "'I'");
  broken('a person\'s warehouse overwritten', 'H', 'H3', '!= null) return;\n    var wh', '=== 0) return;\n    var wh');
  broken('the three fields not filled in', 'H', 'H1', '    _fillHeader(db, projId, CL, OG, U, opts, notes);\n', '');
  broken('tagged and untagged rows of one product let through', 'X', 'X1', '_item(r) == null && tagged[productKey(r)]', 'false');
  for (const [what, claim, src] of [['the push told as a success when refused', 'S3', once(PSRC, "r.version.state === 'refused'", 'false')], ['the old sentence of the prompt', 'S7', once(PSRC, 'The same selection again adds nothing. A different one replaces its lines, unless something is already ordered or issued.', 'A second push adds only what is not there yet.')]]) {
    const hit = (await told(NEW, src)).filter(r => !r[1]).map(r => r[0].slice(0, 2)); red(what, hit.includes(claim), 'claims that fail: ' + hit.join(' ')); }

  const v = !judged ? 'INCONCLUSIVE' : fails ? 'FAIL' : incon ? 'INCONCLUSIVE' : 'PASS';
  out('§FOLD_ITEMS_VERDICT ' + v + ' judged=' + judged + ' fail=' + fails + ' inconclusive=' + incon + ' red=' + redSeen + '/' + redN); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2);
})().catch(e => { out('§FOLD_ITEMS_ERROR ' + (e && e.stack || e)); out('§FOLD_ITEMS_VERDICT FAIL judged=' + judged + ' fail=' + (fails + 1) + ' (stopped by an error)'); process.exit(1); });
