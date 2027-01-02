// ⚠ DO NOT REMOVE — W-WORK-SHEET (bim-compiler prompts/datacentre_cabling.md §A, steps A3 and A4). READ THE LOG: every verdict is a §WORK_SHEET line, the exit code is not the evidence.
// PROVES: erp/ad_work_sheet_overlay.js the view and its rows, erp/report_overlay.js Suppress Repeats, erp/ad_report.js the report run from those rows
// THE ISSUE: nobody can say which lines of a contractor's purchase order are done on which day, hand him that day's list, or read from it what is left after a part receipt.
//   S1 every line planned for the day once, none of another day · S2 none of another contractor · S3 sheet = order lines, by value · S4 40 of 100 received by a Material Receipt = 40 %, 60 left · S5a taken back = 0 % (the line as legacy leaves it,
//   set by hand) · S5b the same through the receipt's own reversal (INCONCLUSIVE until MInOut.reverseMatching is ported) · S6 a line without a Request is on no sheet and is counted, said once · S7 menu item, questions and columns come from the
//   rows: no rows = no report · S8 what is missing is empty · S9 two Requests of one line and day = one row, both persons told · S10 run again adds 0, the same ids · S11 Suppress Repeats as legacy, in table and file · S12 the Request window shows
//   "Start Plan" with the customisation, not without · S13 a hundred times the lines is still quick · S14 a role that was never given access is still served (found red by W-ROLE-ACCESS-TENANTS, 2027-01-01).
// On our own ERP store in memory: the made-up list of 12 cables x 5 steps, folded, Generate PO, orders completed by the model, Requests filled in as the Requests button does.
// Red controls: the day left out of the view, the contractor left out, done taken from the Request, the count taken out, the mark of Suppress Repeats ignored. Not judged here: PostgreSQL (see the lane file) and the page (witness_work_sheet_live.js).
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), KIT = require(path.join(ROOT, 'witness_kit/paths.js'));
process.env.SQLJS = process.env.SQLJS || KIT.nodeModule('sql.js');
const say = s => process.stdout.write(s + '\n'), LOGS = []; console.log = console.warn = function () { LOGS.push(Array.prototype.join.call(arguments, ' ')); };
let pass = 0, fail = 0, inc = 0, redN = 0, redSeen = 0; const open0 = [], J = JSON.stringify;
const ck = (id, what, ok, got) => { if (ok === null) { inc++; open0.push(id); } else if (ok) pass++; else fail++; say('§WORK_SHEET ' + id + ' ' + (ok === null ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL') + ' ' + what + ' | ' + got); };
const red = (what, caught, got) => { redN++; if (caught) redSeen++; say('§WORK_SHEET red "' + what + '" ' + (caught ? 'CAUGHT' : 'NOT CAUGHT') + ' | ' + got); };
const OV = require('../ad_work_sheet_overlay.js'), AR = require('../ad_report.js'), AP = require('../ad_process.js'), PARSER = require('../ad_parser.js'), UD = require('../ad_userdef.js');
globalThis.AdPrintFormat = require('../ad_printformat.js');
const RO = (() => { const before = globalThis.__report; const m = require('../report_overlay.js'); return (m && (m.foldTab ? m : m.CORE || m.core)) || (globalThis.__report || before).core; })();

const CABLES = [['A1-01', 100], ['A1-011', 18.25], ['A1-01#pull', 7.125], ['A2 / N', 63], ['A2 / E', 63], ['B-7.1', 102.4], ['B-7.2', 99.999], ['C·spare', 12], ['10', 5.5], ['D (HV)', 240.75], ['É-3', 33.3], ["O'Neil 4", 0.5]].map(c => ({ name: c[0], m: c[1] }));
const STEPS = [['pull', 'Pull the cable', 'M', 1, 4], ['fix', 'Fix the cable', 'M', 1, 1.35], ['gland', 'Gland', 'EA', 2, 18], ['term', 'Terminate', 'EA', 2, 27.5], ['test', 'Test', 'EA', 1, 60]].map((s, i) => ({ id: s[0], name: s[1], unit: s[2], per: s[3], rate: s[4], value: 'W-STEP-' + s[0].toUpperCase(), seq: (i + 1) * 10 }));
const qtyOf = (c, s) => s.unit === 'M' ? c.m * s.per : s.per, D1 = '2027-02-01', D2 = '2027-02-02', NAME = 'Work Order Day Sheet';
const S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:work-sheet' };

(async () => {
  const k = await require('../ws_kernel.js').load(), db = k.db, q = (s, p) => k.q(s, p || []), one = (s, p) => q(s, p)[0] || {};
  const at = LOGS.filter(l => /§WORK_SHEET_OVERLAY view/.test(l)).pop(); say('  ' + at);

  // ── the work orders: fold, Generate PO, complete ──
  const PF = (() => { const m = { exports: {} }, f = path.join(ROOT, 'viewer/proj_fold.js'); new Function('module', 'require', 'self', fs.readFileSync(f, 'utf8'))(m, p => require(path.resolve(path.dirname(f), p)), undefined); return m.exports; })();
  const rows = []; CABLES.forEach((c, i) => STEPS.forEach(s => rows.push({ disc: 'CABLE', cls: 'IfcCableSegment', storey: 'L1', count: 1, unit: s.unit, qty: qtyOf(c, s), rate: s.rate, cost: Math.round(qtyOf(c, s) * s.rate), taskId: s.id, guids: ['cable_' + i], product: { value: s.value, name: s.name, type: 'S', stocked: false }, item: c.name })));
  const sched = { start: '2027-01-04', phaseSeq: Object.fromEntries(STEPS.map(s => ['Cabling ' + s.name, s.seq])), tasks: STEPS.map(s => ({ id: s.id, phase: 'Cabling ' + s.name, storey: 'all', guids: [] })) };
  const P = PF.foldProjectOrder(db, 'WORK_SHEET_WITNESS', rows, { seqRules: JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/rates/sequence_rules.json'), 'utf8')).SEQUENCE_RULES, packCurrencyISO: 'USD', clientId: 11, orgId: 11, now: '2027-01-01 10:00:00', schedule: sched }), pid = P.projectId;
  const [V1, V2] = [114, 121], vendor = i => i < 2 ? V1 : V2, prod = Object.fromEntries(q("SELECT value, m_product_id FROM m_product WHERE value LIKE 'W-STEP-%'").map(r => [r.value, r.m_product_id]));
  db.run('UPDATE C_Project SET M_PriceList_Version_ID=104 WHERE C_Project_ID=?', [pid]);
  STEPS.forEach((s, i) => { db.run("INSERT INTO m_product_po (m_product_id,c_bpartner_id,ad_client_id,ad_org_id,isactive,iscurrentvendor,c_currency_id,pricelist,pricepo,pricelastpo,vendorproductno,discontinued) VALUES (?,?,11,0,'Y','Y',100,0,?,0,?,'N')", [prod[s.value], vendor(i), s.rate, s.id]);
    db.run("INSERT INTO m_productprice (m_pricelist_version_id,m_product_id,ad_client_id,ad_org_id,isactive,pricelist,pricestd,pricelimit) SELECT v.m_pricelist_version_id,?,11,0,'Y',0,0,0 FROM m_pricelist_version v WHERE v.m_pricelist_version_id=104 OR v.m_pricelist_id=(SELECT po_pricelist_id FROM c_bpartner WHERE c_bpartner_id=?)", [prod[s.value], vendor(i)]); });
  // the Document Action dialog: the action chosen is saved on the document, then run
  const doc = (t, id, a) => k.inTrx(S, null, (trx, ML) => { const d = ML.save(trx, t, trx.get(t, id), { docaction: a }); if (!d.ok) return { ok: false, error: d.error || d.msg }; const r = ML.processIt(trx, t, id, a); return r.ok ? { ok: true } : { ok: false, error: r.msg || r.error }; });
  const save = (t, f) => { const r = k.inTrx(S, null, (trx, ML) => ML.save(trx, t, null, f)); if (!r.ok) throw new Error(t + ' not saved: ' + (r.error || r.msg)); return r.ids[0] != null && r.ids[0] < 0 ? -r.ids[0] : r.ids[0]; };
  const gen = k.inTrx(S, null, trx => { const r = AP.runInTrx(trx, 225, { tableId: 0, recordId: 0, params: { C_Project_ID: pid } }); return r.ok ? { ok: true } : { ok: false, error: r.summary }; });
  const orders = q('SELECT c_order_id, documentno, c_bpartner_id FROM c_order WHERE c_project_id=? ORDER BY c_order_id', [pid]), lines = () => q('SELECT l.*, o.documentno AS doc, o.c_bpartner_id AS bp, p.name AS step FROM c_orderline l JOIN c_order o ON o.c_order_id=l.c_order_id JOIN m_product p ON p.m_product_id=l.m_product_id WHERE o.c_project_id=? ORDER BY l.c_order_id, l.line', [pid]);
  const draft = () => one('SELECT COUNT(*) AS n FROM rv_worksheet').n;
  if (!gen.ok || orders.length !== 2 || lines().length !== 60) { ck('S0', 'two work orders of 60 lines to judge', null, 'Generate PO ok=' + gen.ok + ' ' + (gen.error || '') + ' orders=' + orders.length + ' lines=' + lines().length); return end(); }

  // ── the days: a Request on an order line, as the Requests button fills it in, its Start Plan and its person typed ──
  const AT = require('../ad_toolbar.js').requests, asks = AT.newValues, person = q("SELECT ad_user_id, name FROM ad_user WHERE c_bpartner_id IN (?,?) AND isactive='Y' ORDER BY ad_user_id", [V1, V2]), anybody = q("SELECT ad_user_id, name FROM ad_user WHERE ad_client_id=11 AND isactive='Y' ORDER BY name");
  const plan = (l, day, who, x) => save('r_request', Object.assign(asks('C_OrderLine', 260, l.c_orderline_id, l.c_orderline_uu, l.bp, c => l[c.toLowerCase()]), { ad_org_id: 11, r_requesttype_id: 990001, r_status_id: 990001, summary: 'witness', confidentialtype: 'C', confidentialtypeentry: 'C', priority: '5', priorityuser: '5', duetype: '7', isescalated: 'N', isselfservice: 'N', isinvoiced: 'N', processed: 'N', datestartplan: day + ' 00:00:00', ad_user_id: who == null ? null : who, salesrep_id: 100, qtyplan: 1 }, x || {}));
  const L = lines(), mine = (bp, n, from) => L.filter(l => Number(l.bp) === bp).slice(from || 0, (from || 0) + n);
  const dayA = mine(V1, 9), dayB = mine(V1, 5, 9), other = mine(V2, 7), free = V1 && L.filter(l => Number(l.bp) === V1).length - 14, A0 = dayA.find(l => l.description === 'A1-01' && l.step === 'Pull the cable');
  let refused = null; try { dayA.forEach((l, i) => plan(l, D1, i === 1 ? null : anybody[0].ad_user_id)); dayB.forEach(l => plan(l, D2, null)); other.forEach(l => plan(l, D1, null)); } catch (e) { refused = e.message; }
  if (refused) { ck('S0', 'Requests on the order lines to judge', null, refused); return end(); }
  const inDraft = draft(); orders.forEach(o => { const r = doc('c_order', o.c_order_id, 'CO'); if (!r.ok) refused = r.error; });
  if (refused) { ck('S0', 'completed orders to judge', null, refused); return end(); }
  ck('S0', 'a draft order has no sheet, a completed one has', inDraft === 0 && draft() === 21, 'rows while draft=' + inDraft + ' completed=' + draft());

  // ── the report as the page runs it: the process of the menu item, its two questions, the format made for the tenant, the printed table ──
  const menu = () => one('SELECT m.action, m.ad_process_id AS p, t.parent_id AS up FROM ad_menu m JOIN ad_treenodemm t ON t.node_id=m.ad_menu_id AND t.ad_tree_id=10 WHERE m.name=? AND m.isactive=?', [NAME, 'Y']);
  const shim = { prepare: s => ({ all: (...a) => q(s, [].concat(...a)), get: (...a) => q(s, [].concat(...a))[0] }) };
  const host = broken => ({ rows: s => q(s), strict: s => q(broken ? broken(s) : s), clientId: 11, std: { now: '2027-01-01 10:00:00', user: 100, client: 11, org: 11 }, msg: (v, en) => en || v, stamp: () => '20270101100000', config: () => '', access: () => 'rv_worksheet.ad_client_id IN (0,11)',
    ensureView: n => q("SELECT 1 AS x FROM sqlite_master WHERE type='view' AND lower(name)=?", [String(n).toLowerCase()]).length > 0, show: (f, v) => String(v), commitIds: ops => Promise.resolve(k.commit(S, ops, null).map(i => -Math.abs(Number(i)))) });
  const sheet = async (bp, day, broken, core) => {
    const m = menu(); if (!m.p) return { ok: false, message: 'no menu item' }; const proc = AP.readProcess(shim, m.p); if (!proc) return { ok: false, message: 'no process' };
    const params = { C_BPartner_ID: bp, DateStartPlan: day }, v = AP.validateParams(proc, params); if (!v.ok) return { ok: false, message: 'missing ' + v.missing.join() };
    const r = await AR.run(host(broken), proc, AP.paramsToParas(proc, params, { C_BPartner_ID: one('SELECT name FROM c_bpartner WHERE c_bpartner_id=?', [bp]).name, DateStartPlan: day }), {}); if (!r.ok) return r;
    const f = (core || RO).foldTab(r.table, r.rows, (s, p) => q(s, p), null, { formatId: r.formatId, sorted: true, show: (x, y) => String(y) }); return Object.assign(r, { proc, heads: f.manifest.heads, texts: f.manifest.texts(), raw: f.manifest.texts(true), html: f.html });
  };
  const judge = (r, want) => { const got = r.ok ? r.rows.map(x => x.c_orderline_id) : [], W = want.map(l => l.c_orderline_id); return { ok: r.ok && got.length === W.length && new Set(got).size === got.length && W.every(x => got.includes(x)), n: got.length, twice: got.length - new Set(got).size, strange: got.filter(x => !W.includes(x)).length }; };
  const a = await sheet(V1, D1), b = await sheet(V1, D2), c = await sheet(V2, D1), ja = judge(a, dayA), jb = judge(b, dayB), jc = judge(c, other), none = await sheet(V1, '2027-02-03');
  ck('S1', 'every line planned for the day once, none of another day', ja.ok && jb.ok && none.ok && none.rows.length === 0, D1 + ' ' + J(ja) + ' of 9, ' + D2 + ' ' + J(jb) + ' of 5, a day without a plan ' + (none.rows || []).length + ' ' + (a.message || ''));
  ck('S2', 'none of another contractor', jc.ok && ja.strange === 0, 'the other contractor the same day ' + J(jc) + ' of 7');
  red('the day left out of the view', !judge(await sheet(V1, D1, s => s.replace(/\(substr\([^)]*datestartplan[^)]*\)='[^']*'\)/i, '(1=1)')), dayA).ok, 'rows=' + (await sheet(V1, D1, s => s.replace(/\(substr\([^)]*datestartplan[^)]*\)='[^']*'\)/i, '(1=1)'))).rows.length);
  red('the contractor left out', !judge(await sheet(V1, D1, s => s.replace(/\(RV_WorkSheet\.C_BPartner_ID=\d+\)/i, '(1=1)')), dayA).ok, 'rows=' + (await sheet(V1, D1, s => s.replace(/\(RV_WorkSheet\.C_BPartner_ID=\d+\)/i, '(1=1)'))).rows.length);

  const HEADS = ['Project', 'Order', 'Line', 'Tag', 'Step', 'Ordered', 'Done so far', 'Left', 'Unit', 'Percent', 'Person', 'Done today', 'Lines without a day', 'Model'], H = n => HEADS.indexOf(n);
  const unit = l => one('SELECT uomsymbol AS u FROM c_uom WHERE c_uom_id=?', [l.c_uom_id]).u, near = (x, y) => Math.abs(Number(x) - Number(y)) < 1e-9;
  const asLines = (r, want) => r.ok && r.texts.length === want.length && want.every((l, i) => { const t = r.texts[i], n = lines().find(x => x.c_orderline_id === l.c_orderline_id); return (i === 0) === (t[H('Order')] === l.doc) && Number(t[H('Line')]) === Number(l.line) && t[H('Tag')] === l.description && t[H('Step')] === l.step &&
    near(t[H('Ordered')], n.qtyordered) && near(t[H('Done so far')], n.qtydelivered) && near(t[H('Left')], n.qtyordered - n.qtydelivered) && t[H('Unit')] === unit(l) && near(t[H('Percent')], Math.round(10000 * n.qtydelivered / n.qtyordered) / 100); });
  ck('S3', 'sheet = order lines, by value, in the order of the lines', asLines(a, dayA) && asLines(c, other), 'first ' + J((a.texts || [])[0]));
  ck('S3b', 'contractor and day stand above the sheet, by name', J(a.said) === J([{ name: 'Contractor', text: one('SELECT name FROM c_bpartner WHERE c_bpartner_id=?', [V1]).name }, { name: 'Day', text: D1 }]), J(a.said));

  // ── a part receipt, by the ERP's own Material Receipt ──
  const loc = one('SELECT m_locator_id AS l FROM m_locator WHERE m_warehouse_id=103 ORDER BY m_locator_id').l, ord = one('SELECT * FROM c_order WHERE c_order_id=?', [A0.c_order_id]), row = r => (r.texts || []).find(t => t[H('Tag')] === 'A1-01' && t[H('Step')] === 'Pull the cable') || [];
  let io = null, ioErr = null;
  try {
    const hd = k.inTrx(S, null, (trx, ML) => ML.save(trx, 'm_inout', null, { ad_org_id: 11, c_doctype_id: 122, issotrx: 'N', movementtype: 'V+', c_order_id: ord.c_order_id, c_bpartner_id: ord.c_bpartner_id, c_bpartner_location_id: ord.c_bpartner_location_id, m_warehouse_id: 103, movementdate: '2027-02-01 00:00:00', dateacct: '2027-02-01 00:00:00', docstatus: 'DR', docaction: 'CO', deliveryrule: 'A', deliveryviarule: 'P', freightcostrule: 'I', priorityrule: '5', processed: 'N', posted: 'N', c_project_id: pid }));
    if (!hd.ok) throw new Error('receipt: ' + hd.error); io = one('SELECT MAX(m_inout_id) AS i FROM m_inout').i;
    save('m_inoutline', { m_inout_id: io, ad_org_id: 11, line: 10, c_orderline_id: A0.c_orderline_id, m_product_id: A0.m_product_id, movementqty: 40, qtyentered: 40, c_uom_id: A0.c_uom_id, m_locator_id: loc });
    const r = doc('m_inout', io, 'CO'); if (!r.ok) throw new Error('not completed: ' + r.error);
  } catch (e) { ioErr = e.message; }
  const got = ioErr ? null : await sheet(V1, D1), g = got ? row(got) : [], show = t => J([t[H('Ordered')], t[H('Done so far')], t[H('Left')], t[H('Percent')]]);
  ck('S4', '40 of 100 received by a Material Receipt = 40 done, 60 left, 40 %; the other lines as they were', got ? show(g) === J(['100', '40', '60', '40']) && asLines(got, dayA) && judge(got, dayA).ok : null, ioErr || show(g));
  const IDS = 'ol.qtydelivered'; db.run('DROP VIEW rv_worksheet'); db.run(OV.SQL.split(IDS).join('r.qtyplan')); const fromReq = await sheet(V1, D1); db.run('DROP VIEW rv_worksheet'); db.run(OV.SQL);
  red('done taken from the Request', got && show(row(fromReq)) !== show(g), show(row(fromReq)));
  // S5: taken back
  const keep = one('SELECT qtydelivered, qtyreserved FROM c_orderline WHERE c_orderline_id=?', [A0.c_orderline_id]);
  db.run('UPDATE c_orderline SET qtydelivered=0, qtyreserved=100 WHERE c_orderline_id=?', [A0.c_orderline_id]); const back = row(await sheet(V1, D1)); db.run('UPDATE c_orderline SET qtydelivered=?, qtyreserved=? WHERE c_orderline_id=?', [keep.qtydelivered, keep.qtyreserved, A0.c_orderline_id]);
  ck('S5a', 'the line as legacy leaves it after the reversal (100 / 100 / 0, measured in the oracle run; set by hand here) = 0 %, 100 left', show(back) === J(['100', '0', '100', '0']), show(back));
  const rev = io && !ioErr ? doc('m_inout', io, 'RC') : { ok: false, error: 'no receipt to reverse' }, after = row(await sheet(V1, D1));
  ck('S5b', 'the receipt reversed by its own action = 0 %, 100 left', rev.ok ? show(after) === J(['100', '0', '100', '0']) : null, rev.ok ? show(after) : 'our side answers: ' + rev.error);

  // ── lines without a day ──
  const cnt = r => (r.texts || []).map(t => t[H('Lines without a day')]), open = one("SELECT COUNT(*) AS n FROM c_order o JOIN c_orderline l ON l.c_order_id=o.c_order_id WHERE o.ad_client_id=11 AND o.issotrx='N' AND o.docstatus='CO' AND o.c_bpartner_id=? AND l.isactive='Y' AND l.qtyordered>l.qtydelivered AND l.c_orderline_id NOT IN (SELECT record_id FROM r_request WHERE ad_table_id=260 AND isactive='Y' AND datestartplan IS NOT NULL AND record_id IS NOT NULL)", [V1]).n;
  const noDay = L.filter(l => Number(l.bp) === V1).slice(14), nowhere = noDay.every(l => !q('SELECT 1 AS x FROM rv_worksheet WHERE c_orderline_id=?', [l.c_orderline_id]).length);
  const now1 = await sheet(V1, D1); plan(noDay[0], D2, null); const now2 = await sheet(V1, D1);
  ck('S6', 'the lines with no Request are on no sheet, counted, and said once; one planned = one fewer', free === 10 && nowhere && Number(cnt(now1)[0]) === open && open >= 10 && cnt(now1).slice(1).every(x => x === '') && Number(cnt(now2)[0]) === open - 1, 'of the project ' + free + ', of the contractor ' + open + ', printed ' + J(cnt(now1)) + ' then ' + cnt(now2)[0]);
  db.run('DROP VIEW rv_worksheet'); db.run(OV.SQL.replace('COALESCE(w.n, 0)', '0')); red('the count taken out', Number(cnt(await sheet(V1, D1))[0]) !== open - 1, 'printed ' + cnt(await sheet(V1, D1))[0]); db.run('DROP VIEW rv_worksheet'); db.run(OV.SQL);

  // ── missing things are empty ──
  const noWho = dayA[1], t1 = now2.texts.find(t => Number(t[H('Line')]) === Number(noWho.line)), cells = h => now2.texts.map(t => t[H(h)]);
  db.run('UPDATE c_order SET c_project_id=NULL WHERE c_order_id=?', [A0.c_order_id]); db.run('UPDATE c_orderline SET qtyordered=0 WHERE c_orderline_id=?', [noWho.c_orderline_id]); const bare = await sheet(V1, D1), t0 = bare.texts.find(t => Number(t[H('Line')]) === Number(noWho.line));
  db.run('UPDATE c_order SET c_project_id=? WHERE c_order_id=?', [pid, A0.c_order_id]); db.run('UPDATE c_orderline SET qtyordered=? WHERE c_orderline_id=?', [noWho.qtyordered, noWho.c_orderline_id]);
  ck('S8', 'no person, no project, nothing ordered = empty cells; the writing column is empty on every line', t1[H('Person')] === '' && cells('Person').filter(x => x === anybody[0].name).length === 8 && bare.rows.length === 9 && bare.texts.every(t => t[H('Project')] === '') && t0[H('Percent')] === '' && cells('Done today').every(x => x === '') && now2.texts[0][H('Project')] !== '',
    'person of line ' + noWho.line + '=' + J(t1[H('Person')]) + ', project=' + J(now2.texts[0][H('Project')]) + ' then ' + J(bare.texts[0][H('Project')]) + ', percent of ordered 0=' + J(t0[H('Percent')]));
  plan(A0, D1, anybody[1].ad_user_id); plan(A0, D1, anybody[2].ad_user_id, { datestartplan: D1 + ' 13:30:00' }); const two = await sheet(V1, D1);
  ck('S9', 'three Requests on one line and day = one row; its persons are told', judge(two, dayA).ok && row(two)[H('Person')] === anybody[0].name + ' + 2', J(judge(two, dayA)) + ' person=' + J(row(two)[H('Person')]));

  // ── rows, not code ──
  const proc = a.proc, para = proc.paras.map(p => [p.name, p.columnName, p.type, !!p.mandatory]), stay = q("SELECT ad_role_id FROM ad_role WHERE ismanual='N'").length, acc = one('SELECT COUNT(*) AS n FROM ad_process_access WHERE ad_process_id=990101').n;
  const again = OV.ensure(db); ck('S10', 'run again: nothing added; every automatic role may run it', again.added === 0 && again.skipped === 0 && again.view === 'present' && again.windows.added === 0 && Number(acc) === stay, J({ view: again.view, added: again.added, present: again.present, windows: again.windows }) + ' roles ' + acc + ' of ' + stay);
  const thin = q("SELECT r.ad_role_id AS id, (SELECT COUNT(*) FROM ad_process_access a WHERE a.ad_role_id=r.ad_role_id) AS n FROM ad_role r WHERE r.ismanual='N' AND r.isactive='Y' AND r.ad_client_id>0").filter(r => Number(r.n) < 100);
  ck('S14', 'its access row does not stop an arrived tenant\'s role from getting all it is due (ad_role_access_overlay.js runs after it)', stay > 0 && !thin.length, 'roles with hardly any process: ' + J(thin));
  const own = () => OV.ROWS.map(t => q('SELECT * FROM ' + t[0] + ' WHERE ' + t[1] + ' IN (' + t[4].map(r => r[0]).join() + ')')).concat(['win', 'tab', 'field'].map(x => q('SELECT * FROM ad_userdef_' + x))), o0 = own(), n0 = o0.reduce((a2, x) => a2 + x.length, 0); require('../ad_seed_equal_overlay.js').ensure(db); const o1 = own(), moved = o0.flatMap((x, i) => x.flatMap((r, j) => Object.keys(r).filter(c2 => r[c2] !== o1[i][j][c2])));
  ck('S15', 'its rows are whole: no column legacy must have filled is left for the next start to fill (found red by W-ERP-BACKUP-TENANT)', n0 === 48 + 18 && !moved.length, 'rows ' + n0 + ' columns filled later ' + J(moved));
  const named = ['erp/ad_report.js', 'erp/ad_printformat.js', 'erp/report_overlay.js', 'erp/idempiere.html', 'erp/ad_process.js', 'erp/ad_toolbar.js'].filter(f => /worksheet|work order day/i.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  const tries = {}; for (const [what, sql] of [['menu', 'DELETE FROM ad_menu WHERE ad_menu_id=990101'], ['report view', 'DELETE FROM ad_reportview WHERE ad_reportview_id=990101'], ['questions', 'DELETE FROM ad_process_para WHERE ad_process_id=990101']]) { db.run('SAVEPOINT t'); db.run(sql); const r = await sheet(V1, D1); tries[what] = r.ok ? 'rows=' + r.rows.length + ' conditions=' + r.said.length : r.message; db.run('ROLLBACK TO t'); db.run('RELEASE t'); }
  ck('S7', 'the menu item under Project Management, its two questions and the columns are rows; without them no report; no file names it', J(para) === J([['Contractor', 'C_BPartner_ID', para[0] && para[0][2], true], ['Day', 'DateStartPlan', 'date', true]]) && J(a.heads) === J(HEADS) && menu().action === 'R' && Number(menu().up) === 160 && tries.menu === 'no menu item' && tries['report view'] === 'Report Info NOT found' && /conditions=0/.test(tries.questions) && !named.length,
    J(para) + ' ' + J(tries) + ' named in ' + J(named));

  // ── Suppress Repeats, on rows of its own ──
  const F = { ad_printformat_id: 1, name: 'x', isform: 'N' }, item = (n, c, o) => Object.assign({ ad_printformatitem_id: n, seqno: n, name: c, printname: c, columnname: c, isprinted: 'Y', printformattype: 'F', isactive: 'Y', ref: 10 }, o), data = [['a', 'a', 1], ['a', 'a', 2], ['b', 'b', 3], [null, null, 4], ['b', 'b', 5]].map(r => ({ x: r[0], y: r[1], n: r[2] }));
  const qq = (on, extra) => s => /FROM ad_table/.test(s) ? [{ ad_table_id: 1 }] : /FROM ad_printformat /.test(s) ? [Object.assign({ isactive: 'Y', isdefault: 'Y' }, F)] : [item(1, 'x', { issuppressrepeats: on }), item(2, 'y', {}), item(3, 'n', extra || {})];
  const col = (r, i) => r.manifest.texts().map(t => t[i]), cellsOf = (h, c2) => Array.from(h.matchAll(new RegExp('data-col="' + c2 + '">([^<]*)<', 'g'))).map(m => m[1]), sup = RO.foldTab('t', data, qq('Y'), null, { show: (f, v) => String(v) }), off = RO.foldTab('t', data, qq('N'), null, { show: (f, v) => String(v) });
  const grp = RO.foldTab('t', data.slice(0, 2).concat({ x: 'a', y: 'z', n: 9 }), s => { const r = qq('Y', { issummarized: 'Y' })(s); if (r.length === 3) r[1].isgroupby = 'Y'; return r; }, null, { show: (f, v) => String(v) });
  ck('S11', 'Suppress Repeats: once until it changes, again after an empty cell or a total row, in the table and in the file; a column without the mark unchanged', J(col(sup, 0)) === J(['a', '', 'b', '', 'b']) && J(cellsOf(sup.html, 'x')) === J(col(sup, 0)) && J(col(sup, 1)) === J(['a', 'a', 'b', '', 'b']) && J(col(grp, 0).filter((x, i) => !grp.manifest.lines[i].fn)) === J(['a', '', 'a']),
    J(col(sup, 0)) + ' ' + J(cellsOf(sup.html, 'x')) + ' plain ' + J(col(sup, 1)) + ' around a total ' + J(col(grp, 0)));
  red('the mark of Suppress Repeats ignored', J(col(off, 0)) !== J(['a', '', 'b', '', 'b']), J(col(off, 0)));

  // ── the day can be typed: the Request window the Requests button opens ──
  const win = custom => { const w = PARSER.getWindow(db, AT.WINDOW), s = { client: 11, org: 11, role: 102, user: 100, lang: 'en_US' }; if (custom) UD.apply(w, x => q(x), s); const t = w.tabs.find(x => Number(x.id) === 402), f = t.fields.find(x => x.columnName === 'DateStartPlan'); return { shown: !!f.isDisplayed, n: t.fields.filter(x => x.isDisplayed).length, after: (t.fields.filter(x => x.isDisplayed)[t.fields.filter(x => x.isDisplayed).indexOf(f) - 1] || {}).columnName }; };
  const w0 = win(false), w1 = win(true), stock = one('SELECT isdisplayed AS d FROM ad_field WHERE ad_field_id=201897').d;
  ck('S12', 'the Request window shows Start Plan with the customisation and not without; nothing else changes, the stock field row is untouched', !w0.shown && w1.shown && w1.n === w0.n + 1 && stock === 'N', J(w0) + ' -> ' + J(w1) + ' AD_Field.IsDisplayed=' + stock);

  // ── quick: some 6,000 more lines of that contractor, 3,000 of them planned ──
  db.run('BEGIN'); const big = one('SELECT MAX(c_orderline_id) AS m FROM c_orderline').m, rq = one('SELECT MAX(r_request_id) AS m FROM r_request').m; for (let i = 1; i <= 6000; i++) { db.run("INSERT INTO c_orderline (c_orderline_id, ad_client_id, ad_org_id, isactive, c_order_id, line, c_bpartner_id, description, m_product_id, c_uom_id, qtyordered, qtydelivered) VALUES (?,11,11,'Y',?,?,?,?,?,?,10,0)", [big + i, A0.c_order_id, 1000 + i, V1, 'x' + i, A0.m_product_id, A0.c_uom_id]); if (i <= 3000) db.run("INSERT INTO r_request (r_request_id, ad_client_id, ad_org_id, isactive, ad_table_id, record_id, datestartplan) VALUES (?,11,11,'Y',260,?,?)", [rq + i, big + i, (i <= 300 ? '2027-03-01' : '2027-03-02') + ' 00:00:00']); }
  const t = Date.now(), fast = await sheet(V1, '2027-03-01'), ms = Date.now() - t; db.run('ROLLBACK'); ck('S13', '300 lines of 6,000 in under two seconds', fast.rows.length === 300 && ms < 2000, 'rows=' + fast.rows.length + ' ms=' + ms);
  end();
})().catch(e => { fail++; say('§WORK_SHEET ERR ' + (e.stack || e)); end(); });
function end() { const ok = !fail && redN >= 5 && redSeen === redN && open0.every(x => x === 'S5b'); say('§WORK_SHEET_VERDICT ' + (fail || redSeen !== redN ? 'FAIL' : !ok ? 'INCONCLUSIVE' : 'PASS') + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + (inc ? ' (not judged: ' + open0.join() + ')' : '') + ' red_controls=' + redSeen + ' of ' + redN); process.exitCode = ok ? 0 : 1; }
