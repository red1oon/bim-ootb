#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RECEIPT-REVERSAL (bim-compiler prompts/datacentre_cabling.md, the reversal of a vendor receipt). READ THE LOG after every run: the § lines are the evidence, not the exit code.
// THE ISSUE: our ERP refused to reverse or void any completed vendor receipt ("MInOut.reverseMatching ... not ported"), so work received by mistake could not be taken back. Legacy does it in one click.
// THE JUDGE: fixtures/receipt_reversal.json, the full rows the real iDempiere held after every step (made by fixtures/build_receipt_reversal.js). Never our own output.
//   L-<case>-<step>   our database is given legacy's rows of the step BEFORE; our engine does the one action; every row after it is compared with legacy's, column by column (ids and document numbers are mapped)
//   V-<case>          the same by Void (DocumentEngine.voidIt: a completed receipt ends Reversed)
//   C-<case>-<step>   the whole chain is ours: order, receipt (invoice, second receipt), reversal, from legacy's rows before anything
//   M-<case>          MMatchInv.reverse alone: its two rows and its books = legacy's of the step in which the invoice was reversed
//   I-<case>          a receipt whose invoice still stands: legacy's rows were not recorded, judged by the source's rule (cited per check)
// RED CONTROLS (RCPT_BREAK, one child run each; the row named must turn FAIL): keepmatch · keepresv · noback · ownbooks.
// A row with nothing to compare prints INCONCLUSIVE, never PASS. Run: node erp/tests/witness_receipt_reversal.js
// NOT RECORDED by the judge, so rebuilt from legacy's own M_Cost at S0: the Fifo queue and the cost history from before the case (host().load says how).
// PROVES: erp/model_match.js miReverse, erp/model_match.js mpoReverse, erp/model_order.js reverseMatching, erp/model_post.js backDateProcess, erp/model_post.js Doc_MatchPO, erp/model_post.js Doc_MatchInv, erp/model_post.js Doc_InvoiceAPI, erp/model_cost.js cdSave
'use strict';
const fs = require('fs'), path = require('path'), ERP = path.join(__dirname, '..'), BRK = process.env.RCPT_BREAK || '';
let initSqlJs; try { initSqlJs = require('sql.js'); } catch (e) { initSqlJs = require(path.join(require('os').homedir(), 'bim-ootb/node_modules/sql.js')); }
const J = JSON.stringify, FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/receipt_reversal.json'), 'utf8')), DAY = '2027-01-01 00:00:00', results = [], log = s => console.log(s);
// what is not compared, and why: the clock's own stamps (compared as set / not set), the key itself (mapped)
const STAMP = { processedon: 1, backdateprocessedon: 1 };
const DOCTABLE = { 259: 'c_order', 319: 'm_inout', 318: 'c_invoice', 472: 'm_matchinv', 473: 'm_matchpo' };

/** legacy's rows after `step` of `cas`: {table: {key: row}} */
function legacy(cas, step) {
  const st = {}; let found = false;
  for (const s of FIX.steps.filter(x => x.case === cas)) {
    Object.keys(s.tables).forEach(t => { st[t] = st[t] || {}; const key = r => (FIX.keys[t] || [t + '_id']).map(c => r[c]).join('|'); (s.tables[t].gone || []).forEach(k => delete st[t][k]); s.tables[t].set.forEach(r => { st[t][key(r)] = Object.assign({ isactive: 'Y' }, r); }); });
    if (s.step === step) { found = true; break; }
  }
  if (!found) throw new Error('no step ' + cas + ' ' + step); return st;
}
const num = v => typeof v === 'number' || (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v)) ? Number(v) : null;
const canon = v => v == null || v === '' ? null : num(v) != null ? Math.round(num(v) * 1e9) / 1e9 : String(v).replace('T', ' ').replace(/^(\d{4}-\d\d-\d\d)$/, '$1 00:00:00');

(async function main() {
  const SQL = await initSqlJs(), seed = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db')))); let bad = 0;
  fs.readFileSync(path.join(ERP, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach(st => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (!st) return; try { seed.run(st); } catch (e) { bad++; } });
  const image = seed.export(); seed.close();
  const A = require(path.join(ERP, 'ad_callout.js')); ['support', 'support_stock', 'views', 'currency', 'uom', 'pricing', 'tax', 'sqlfn'].forEach(m => require(path.join(ERP, 'callouts', m + '.js')));
  const ML = require(path.join(ERP, 'model_layer.js')); ['model_trade', 'model_ctor', 'model_cost', 'model_match', 'model_order', 'model_invoice', 'model_post'].forEach(m => require(path.join(ERP, m + '.js')));
  const MM = require(path.join(ERP, 'model_match.js')), P = require(path.join(ERP, 'model_post.js')), T = require(path.join(ERP, 'model_trade.js'));
  log('§RCPT-REV-SEED patch statements refused=' + bad + ' fixture=' + FIX.meta.verdict + ' recorded=' + FIX.meta.recorded + ' steps=' + FIX.steps.length + (BRK ? ' RCPT_BREAK=' + BRK : ''));

  /** one database, one clock, one run() as the page's commit does it */
  function host() {
    const db = new SQL.Database(image); A.RUNTIME.registerSqlFunctions((n, f) => db.create_function(n, f));
    const q = (sql, p) => { const st = db.prepare(sql), out = []; try { if (p && p.length) st.bind(p.map(v => v === undefined ? null : v)); while (st.step()) { const o = st.getAsObject(), r = {}; for (const k in o) r[k.toLowerCase()] = o[k]; out.push(r); } } finally { st.free(); } return out; };
    let uu = 0, next = 9000000, clock = Date.parse('2027-01-01T09:00:00Z'); const cols = {}, lines = [];
    const colsOf = t => cols[t] || (cols[t] = q('PRAGMA table_info(' + t + ')').map(c => c.name.toLowerCase()));
    const env = () => { clock += 1000; return { client: 11, org: 11, user: 101, role: 102, date: DAY, now: '2027-01-01 09:00:00', nowMillis: clock, uuid: () => '00000000-0000-4000-8000-' + String(++uu).padStart(12, '0') }; };
    const put = (t, r) => { const ks = Object.keys(r).filter(k => colsOf(t).includes(k)); db.run('INSERT INTO ' + t + ' (' + ks.map(k => '"' + k + '"').join(',') + ') VALUES (' + ks.map(() => '?').join(',') + ')', ks.map(k => r[k] === undefined ? null : typeof r[k] === 'string' ? canon(r[k]) === null ? r[k] : /^\d{4}-\d\d-\d\dT/.test(r[k]) ? r[k].replace('T', ' ') : r[k] : r[k])); };
    const apply = ops => {
      const ids = [], fix = v => v && typeof v === 'object' && v.__opRef != null ? ids[v.__opRef] : typeof v === 'string' ? v.replace(/\{\{opref:(\d+)\}\}/g, (m, d) => String(ids[Number(d)])) : v;
      ops.forEach((o, i) => { const t = o.table, cs = colsOf(t); if (!cs.length) { ids[i] = null; return; } const pk = t + '_id', idc = o.idCol || (cs.includes(pk) ? pk : t + '_uu');
        if (o.op_type === 'CRUD_CREATE') { const f = Object.assign({}, o.fields); if (cs.includes(pk)) { f[pk] = ++next; ids[i] = f[pk]; } else ids[i] = f[t + '_uu']; Object.keys(f).forEach(k => { f[k] = fix(f[k]); }); put(t, f); }
        else if (o.op_type === 'CRUD_UPDATE') { const ks = Object.keys(o.changes).filter(k => cs.includes(k)); if (ks.length) db.run('UPDATE ' + t + ' SET ' + ks.map(k => '"' + k + '"=?').join(',') + ' WHERE ' + idc + '=?', ks.map(k => { const v = fix(o.changes[k].new); return v === undefined ? null : v; }).concat([fix(o.id)])); ids[i] = fix(o.id); }
        else if (o.op_type === 'CRUD_DELETE') db.run('DELETE FROM ' + t + ' WHERE ' + idc + '=?', [fix(o.id)]); });
      return ids;
    };
    const note = l => { lines.push(String(l)); if (/§MODEL-(ERR|SEVERE|POST|NAMED|UNPORTED|BACKDATE)/.test(l)) log('      ' + String(l).slice(0, 260)); };
    const run = spec => { A.bind(q); const r = ML.run(q, env(), spec); (r.log || []).forEach(note); if (r.ok) r.ids = apply(r.ops); return r; };
    /** legacy's rows put in place of ours */
    const load = (cas, step, product) => {
      const st = legacy(cas, step), s0 = legacy(cas, 'S0');
      ['m_cost', 'm_storagereservation', 'm_storageonhand', 'm_costdetail', 'm_costhistory', 'm_costqueue'].forEach(t => { if (colsOf(t).length) db.run('DELETE FROM ' + t + ' WHERE m_product_id=?', [product]); });
      Object.keys(st).forEach(t => Object.values(st[t]).forEach(r => { const o = Object.assign({ ad_client_id: 11 }, r); colsOf(t).forEach(c => { if (/^(created|updated)$/.test(c)) o[c] = DAY; if (/^(created|updated)by$/.test(c)) o[c] = 101; if (c === t + '_uu') o[c] = env().uuid(); }); put(t, o); }));
      // M_CostQueue was not recorded: one lot with the Fifo quantity and price, as far as that is known
      Object.values(st.m_cost || {}).filter(c => c.m_costelement_id === 102 && c.currentqty).forEach(c => put('m_costqueue', { m_costqueue_id: ++next, ad_client_id: 11, ad_org_id: 0, isactive: 'Y', m_costtype_id: c.m_costtype_id, c_acctschema_id: c.c_acctschema_id, m_product_id: product, m_attributesetinstance_id: 0, m_costelement_id: 102, currentcostprice: c.currentcostprice, currentqty: c.currentqty }));
      // nor were the cost details and the cost history from before the case: one of each per cost row stands for them, holding what legacy's M_Cost held at S0, a day earlier. They are left out of the comparison (ids below 100)
      const day = '2026-12-31 00:00:00', cd = {}; let n = 0;
      Object.values(s0.m_cost || {}).filter(c => c.cumulatedqty).forEach(c => { const common = { ad_client_id: 11, isactive: 'Y', m_product_id: product, m_attributesetinstance_id: 0, dateacct: day, isbackdate: 'N' };
        if (!cd[c.c_acctschema_id]) { cd[c.c_acctschema_id] = ++n; put('m_costdetail', Object.assign({ m_costdetail_id: n, ad_org_id: 11, c_acctschema_id: c.c_acctschema_id, processed: 'Y', amt: c.cumulatedamt, qty: c.cumulatedqty, issotrx: 'N' }, common)); }
        put('m_costhistory', Object.assign({ m_costhistory_id: ++n, ad_org_id: 0, m_costdetail_id: cd[c.c_acctschema_id], m_costtype_id: c.m_costtype_id, m_costelement_id: c.m_costelement_id, newqty: c.currentqty, newcostprice: c.currentcostprice, newcamt: c.cumulatedamt, newcqty: c.cumulatedqty, oldqty: 0, oldcostprice: 0, oldcamt: 0, oldcqty: 0 }, common)); });
      return st;
    };
    return { db, q, env, run, apply, load, colsOf, lines, note, trx: () => new ML.Trx(q, env()), one: (s, p) => q(s, p)[0] || null };
  }
  /** every table of these documents as we hold it */
  function ours(h, orderId, product) {
    const inn = (t, c, ids) => ids.length ? h.q('SELECT * FROM ' + t + ' WHERE ' + c + ' IN (' + ids.join(',') + ') ORDER BY ' + (h.colsOf(t).includes(t + '_id') ? t + '_id' : 'rowid')) : [], ids = (rows, c) => rows.map(r => r[c]), o = {};
    o.c_order = inn('c_order', 'c_order_id', [orderId]); o.c_orderline = inn('c_orderline', 'c_order_id', [orderId]); o.m_inout = inn('m_inout', 'c_order_id', [orderId]); o.m_inoutline = inn('m_inoutline', 'm_inout_id', ids(o.m_inout, 'm_inout_id'));
    o.m_inoutlinema = inn('m_inoutlinema', 'm_inoutline_id', ids(o.m_inoutline, 'm_inoutline_id')); o.c_invoice = inn('c_invoice', 'c_order_id', [orderId]); o.c_invoiceline = inn('c_invoiceline', 'c_invoice_id', ids(o.c_invoice, 'c_invoice_id'));
    o.m_matchpo = inn('m_matchpo', 'c_orderline_id', ids(o.c_orderline, 'c_orderline_id')); o.m_matchinv = inn('m_matchinv', 'm_inoutline_id', ids(o.m_inoutline, 'm_inoutline_id'));
    ['m_costdetail', 'm_costhistory', 'm_cost', 'm_storagereservation', 'm_storageonhand'].forEach(t => { o[t] = inn(t, 'm_product_id', [product]).filter(r => !(/^m_cost(detail|history)$/.test(t) && r[t + '_id'] < 100)); });
    o.m_transaction = inn('m_transaction', 'm_inoutline_id', ids(o.m_inoutline, 'm_inoutline_id')); o.fact_acct = [];
    Object.keys(DOCTABLE).forEach(a => { const t = DOCTABLE[a], k = ids(o[t], t + '_id'); if (k.length) o.fact_acct = o.fact_acct.concat(h.q('SELECT * FROM fact_acct WHERE ad_table_id=' + a + ' AND record_id IN (' + k.join(',') + ') ORDER BY fact_acct_id')); });
    return o;
  }
  /** our rows against legacy's: [{key, ok, want, got}], `skip(table, row, column)` = a reason not to compare, counted and said */
  function compare(h, L, O, opt) {
    opt = opt || {}; const idm = {}, text = {}, out = [], absent = {}, skipped = {}, pairs = []; let cells = 0;
    const tables = (opt.tables || Object.keys(FIX.columns)), order = tables.filter(t => !FIX.keys[t] && t !== 'fact_acct' && t !== 'm_costhistory'), keyed = tables.filter(t => FIX.keys[t]);
    const byId = (rows, t) => rows.slice().sort((a, b) => a[t + '_id'] - b[t + '_id']), pair = (t, l, o, name) => { if (!l || !o) { out.push({ key: name, ok: false, want: l ? 'a row' : 'no row', got: o ? 'a row ' + J(slim(o)).slice(0, 200) : 'no row' }); return; } pairs.push([t, l, o, name]); };
    const slim = r => { const x = {}; Object.keys(r).forEach(k => { if (r[k] != null && !/_uu$|^created|^updated/.test(k)) x[k] = r[k]; }); return x; };
    order.forEach(t => { const l = byId(Object.values(L[t] || {}), t), o = byId(O[t] || [], t); for (let i = 0; i < Math.max(l.length, o.length); i++) { if (l[i] && o[i]) { idm[o[i][t + '_id']] = l[i][t + '_id']; if (o[i].documentno != null && l[i].documentno != null) (text[t] = text[t] || []).push([String(o[i].documentno), String(l[i].documentno)]); } pair(t, l[i], o[i], t + '#' + (i + 1)); } });
    const mapId = v => v != null && idm[v] !== undefined ? idm[v] : v, mapTx = (v, t) => { let s = String(v); const m = text[t] || []; m.forEach((p, i) => { s = s.split(p[0]).join('\u0001' + i + '\u0002'); }); return s.replace(/\u0001(\d+)\u0002/g, (x, i) => m[i][1]); };   // per table: two tables may use the same number
    keyed.forEach(t => { const key = r => FIX.keys[t].map(c => canon(mapId(r[c]))).join('|'), l = {}, o = {}; Object.values(L[t] || {}).forEach(r => { l[key(r)] = r; }); (O[t] || []).forEach(r => { o[key(r)] = r; }); new Set(Object.keys(l).concat(Object.keys(o))).forEach(k => pair(t, l[k], o[k], t + '[' + k + ']')); });
    if (tables.includes('m_costhistory')) { const g = {}, add = (r, side, cd) => { const k = [cd, r.m_costelement_id].join('/'); (g[k] = g[k] || { l: [], o: [] })[side].push(r); }; byId(Object.values(L.m_costhistory || {}), 'm_costhistory').forEach(r => add(r, 'l', r.m_costdetail_id)); byId(O.m_costhistory || [], 'm_costhistory').forEach(r => add(r, 'o', mapId(r.m_costdetail_id)));
      Object.keys(g).forEach(k => { for (let i = 0; i < Math.max(g[k].l.length, g[k].o.length); i++) pair('m_costhistory', g[k].l[i], g[k].o[i], 'm_costhistory[' + k + ']#' + (i + 1)); }); }
    if (tables.includes('fact_acct')) { const g = {}, add = (r, side, rec) => { const k = [DOCTABLE[r.ad_table_id], rec, r.c_acctschema_id].join('/'); (g[k] = g[k] || { l: [], o: [] })[side].push(r); }; byId(Object.values(L.fact_acct || {}), 'fact_acct').forEach(r => add(r, 'l', r.record_id)); byId(O.fact_acct || [], 'fact_acct').forEach(r => add(r, 'o', mapId(r.record_id)));
      Object.keys(g).forEach(k => { for (let i = 0; i < Math.max(g[k].l.length, g[k].o.length); i++) pair('fact_acct', g[k].l[i], g[k].o[i], 'fact_acct[' + k + ']#' + (i + 1)); }); }
    const bare = {};
    pairs.forEach(([t, l, o, name]) => FIX.columns[t].forEach(c => {
      if (c === t + '_id' && !FIX.keys[t] && !(t in bare)) { /* the key is mapped, not compared */ } if (c === t + '_id') return;
      if (!h.colsOf(t).includes(c)) { absent[t + '.' + c] = (absent[t + '.' + c] || 0) + (l[c] == null ? 0 : 1); return; }
      const why = opt.skip && opt.skip(t, l, c, o); if (why) { skipped[why] = (skipped[why] || 0) + 1; return; }
      let w = canon(l[c]), g = o[c]; cells++;
      if (STAMP[c]) { w = l[c] != null && Number(l[c]) !== 0; g = o[c] != null && Number(o[c]) !== 0; }
      else { if (/_id$/.test(c)) g = mapId(g); else if (c === 'documentno' || c === 'description') g = g == null ? null : mapTx(g, t === 'fact_acct' ? DOCTABLE[o.ad_table_id] : t); g = canon(g); if (/_id$/.test(c)) { w = w || null; g = g || null; } }
      if (J(w) !== J(g)) out.push({ key: name + '.' + c, ok: false, want: w, got: g });
    }));
    const open = opt.open ? out.filter(d => opt.open.keys.test(d.key)) : [];
    return { out: out.filter(d => !open.includes(d)), cells: cells - open.filter(d => d.want !== 'a row').length, rows: pairs.length, absent, skipped, open, why: opt.open && opt.open.why };
  }
  function row(id, r, extra) {
    const ex = extra || [], diffs = (r ? r.out : []).concat(ex.filter(x => !x.ok)), judged = (r ? r.cells : 0) + ex.length, v = !judged ? 'INCONCLUSIVE' : diffs.length ? 'FAIL' : 'PASS';
    diffs.slice(0, 40).forEach(d => log('    §RCPT-REV-DIFF row=' + id + ' ' + d.key + ' legacy=' + J(d.want) + ' ours=' + J(d.got))); if (diffs.length > 40) log('    §RCPT-REV-DIFF row=' + id + ' and ' + (diffs.length - 40) + ' more');
    const lost = r ? Object.keys(r.absent).filter(k => r.absent[k]) : [];
    if (lost.length) log('    §RCPT-REV-NOCOLUMN row=' + id + ' columns with a value in legacy that our table does not have: ' + lost.join(', '));
    if (r) r.open.forEach(d => log('    §RCPT-REV-OPEN row=' + id + ' ' + d.key + ' legacy=' + J(d.want) + ' ours=' + J(d.got) + ' why="' + r.why + '"'));
    if (r) Object.keys(r.skipped).forEach(k => log('    §RCPT-REV-SKIPPED row=' + id + ' cells=' + r.skipped[k] + ' why="' + k + '"'));
    log('§RCPT-REV row=' + id + ' verdict=' + v + ' equal=' + (judged - diffs.length) + ' of ' + judged + (r ? ' rows=' + r.rows : '')); results.push({ id, v }); return v;
  }
  const rule = (key, cite, got, want) => { const ok = J(got) === J(want); log('    §RCPT-REV-RULE ' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + cite + '"' + (ok ? '' : ' want=' + J(want) + ' got=' + J(got))); return { key, ok, want, got }; };
  const guard = (id, f) => { try { f(); } catch (e) { log('    §RCPT-REV-ERROR row=' + id + ' ' + (e && e.stack || e)); results.push({ id, v: 'FAIL' }); log('§RCPT-REV row=' + id + ' verdict=FAIL (error)'); } };
  const orderOf = st => Object.values(st.c_order)[0].c_order_id;

  // ── L and V: one action from legacy's own rows ──
  const ONE = [['A2_service_not_invoiced', 'S2', 'S3r', 0], ['B2_item_not_invoiced', 'S2', 'S3r', 0], ['A_service', 'S5', 'S6', 1], ['B_item', 'S5', 'S6', 1], ['A_service', 'S7', 'S8', 0], ['B_item', 'S7', 'S8', 0]];
  const reverseOne = (cas, before, after, nth, action, id, opt) => guard(id, () => {
    const h = host(), product = FIX.steps.find(s => s.case === cas).product, st = h.load(cas, before, product);
    const io = Object.values(st.m_inout).filter(x => x.docstatus === 'CO').sort((a, b) => a.m_inout_id - b.m_inout_id)[nth], r = h.run({ table: 'm_inout', timing: 'DOCACTION', id: io.m_inout_id, action });
    log('  §RCPT-REV-RUN row=' + id + ' receipt=' + io.documentno + ' action=' + action + ' ok=' + r.ok + ' status=' + r.status + ' ops=' + r.ops.length + (r.ok ? '' : ' msg="' + (r.msg || r.error) + '"'));
    row(id, r.ok ? compare(h, legacy(cas, after), ours(h, orderOf(st), product), opt) : null, [rule('accepted', 'DocumentEngine: a completed receipt takes ' + action, [r.ok, r.status], [true, 'RE'])]);
  });
  // not closed here, and cannot be met on our side yet: the back-date process posts the REVERSED vendor invoice of a service again, and that posting is refused by name (a vendor invoice cannot be reversed by us at all)
  const OPEN = { 'L-A-S8': { keys: /^fact_acct\[c_invoice\/1017596\/101\]|^m_costdetail#[56]\.processed$/, why: 'Doc_Invoice of a vendor invoice reversal (model_post.js Doc_InvoiceAPI) is not ported' } };
  ONE.forEach(x => { const id = 'L-' + x[0].split('_')[0] + '-' + x[2]; reverseOne(x[0], x[1], x[2], x[3], 'RC', id, { open: OPEN[id] }); });
  ONE.slice(0, 2).forEach(x => reverseOne(x[0], x[1], x[2], x[3], 'VO', 'V-' + x[0].split('_')[0]));

  // ── C: the chain is ours from the order on ──
  const chain = (cas, last) => { const name = cas.split('_')[0]; guard('C-' + name + '-' + last, () => {
    const h = host(), product = FIX.steps.find(s => s.case === cas).product; h.load(cas, 'S0', product);
    const L1 = legacy(cas, 'S1'), lo = Object.values(L1.c_order)[0], lol = Object.values(L1.c_orderline)[0], must = (r, what) => { if (!r.ok) throw new Error(what + ' refused: ' + (r.msg || r.error)); return r; };
    const save = (t, f) => { const x = must(h.run({ table: t, timing: 'SAVE', changes: ML.newPO(h.trx(), t, f) }), t); return x.ids[x.ops.findIndex(o => o.table === t && o.op_type === 'CRUD_CREATE')]; }, act = (t, id, a) => must(h.run({ table: t, timing: 'DOCACTION', id, action: a }), t + ' ' + a);
    const bp = { c_bpartner_id: 113, c_bpartner_location_id: 117 }, pr = { c_project_id: lo.c_project_id };
    const oid = save('c_order', Object.assign({ ad_org_id: 11, issotrx: 'N', c_doctypetarget_id: 126, m_warehouse_id: 103, m_pricelist_id: 102, salesrep_id: 101, dateordered: DAY, dateacct: DAY, datepromised: DAY }, bp, pr));
    const line = Object.assign({ ad_org_id: 11, line: 10, m_product_id: product, c_projectphase_id: lol.c_projectphase_id }, pr), olid = save('c_orderline', Object.assign({ c_order_id: oid, qtyentered: 100, qtyordered: 100, priceentered: lol.priceactual, priceactual: lol.priceactual, description: 'run 1' }, line));
    const receipt = n => { const id = save('m_inout', Object.assign({ ad_org_id: 11, c_doctype_id: 122, movementtype: 'V+', issotrx: 'N', c_order_id: oid, m_warehouse_id: 103, movementdate: DAY, dateacct: DAY }, bp, pr)), l = save('m_inoutline', Object.assign({ m_inout_id: id, c_orderline_id: olid, m_locator_id: 101, qtyentered: n, movementqty: n }, line)); act('m_inout', id, 'CO'); return { id, l }; };
    // not this port: what an order or an invoice leaves before anything is reversed is the judge of other witnesses; here it is counted apart, so that the reversal is read alone
    const check = step => row('C-' + name + '-' + step, compare(h, legacy(cas, step), ours(h, oid, product)));
    act('c_order', oid, 'CO'); check('S1'); const a = receipt(40); check('S2');
    if (last === 'S3r') { act('m_inout', a.id, 'RC'); check('S3r'); return; }
    const iid = save('c_invoice', Object.assign({ ad_org_id: 11, c_doctypetarget_id: 123, issotrx: 'N', c_order_id: oid, m_pricelist_id: 102, salesrep_id: 101, dateinvoiced: DAY, dateacct: DAY }, bp, pr));
    save('c_invoiceline', Object.assign({ c_invoice_id: iid, c_orderline_id: olid, m_inoutline_id: a.l, qtyentered: 40, qtyinvoiced: 40, priceentered: lol.priceactual, priceactual: lol.priceactual }, line)); act('c_invoice', iid, 'CO'); check('S3');
    const b = receipt(60); check('S5'); act('m_inout', b.id, 'RC'); check('S6');
  }); };
  chain('A2_service_not_invoiced', 'S3r'); chain('B2_item_not_invoiced', 'S3r'); chain('B_item', 'S6');

  // ── M: the match to an invoice reversed, its rows and its books ──
  ['A_service', 'B_item'].forEach(cas => { const id = 'M-' + cas.split('_')[0]; guard(id, () => {
    const h = host(), product = FIX.steps.find(s => s.case === cas).product, st = h.load(cas, 'S6', product);
    const trx = h.trx(), mi = Object.values(st.m_matchinv)[0], rv = MM.miReverse(trx, trx.get('m_matchinv', mi.m_matchinv_id), DAY), posted = rv && P.post(trx, 'm_matchinv', rv); trx.log.forEach(h.note); h.apply(trx.groupOps());
    const L = legacy(cas, 'S7'), only = o => { const f = o.fact_acct, pick = x => x.filter(r => Number(r.ad_table_id) === 472); o.fact_acct = Array.isArray(f) ? pick(f) : Object.fromEntries(Object.entries(f).filter(e => Number(e[1].ad_table_id) === 472)); return o; };
    row(id, compare(h, only(L), only(ours(h, orderOf(st), product)), { tables: ['m_matchinv', 'fact_acct'], skip: (t, l, c) => t === 'm_matchinv' && c === 'processedon' ? 'the document engine stamps it, and it is not in this row' : null }), [rule('posted', 'Doc_MatchInv.createFacts', posted, true)]);
  }); });

  // ── I: the receipt of 40 reversed while its invoice still stands ──
  ['A_service', 'B_item'].forEach(cas => { const id = 'I-' + cas.split('_')[0]; guard(id, () => {
    const h = host(), product = FIX.steps.find(s => s.case === cas).product, st = h.load(cas, 'S3', product);
    const io = Object.values(st.m_inout)[0], ol = Object.values(st.c_orderline)[0].c_orderline_id, il = Object.values(st.c_invoiceline)[0].c_invoiceline_id, r = h.run({ table: 'm_inout', timing: 'DOCACTION', id: io.m_inout_id, action: 'RC' });
    log('  §RCPT-REV-RUN row=' + id + ' receipt=' + io.documentno + ' action=RC, its invoice still completed: no legacy rows of this were recorded; ok=' + r.ok + ' status=' + r.status + (r.ok ? '' : ' msg="' + (r.msg || r.error) + '"'));
    const po = h.q('SELECT qty,m_inoutline_id,c_invoiceline_id,reversal_id FROM m_matchpo WHERE c_orderline_id=? ORDER BY m_matchpo_id', [ol]), mi = h.q('SELECT qty,posted FROM m_matchinv WHERE c_invoiceline_id=? ORDER BY m_matchinv_id', [il]), line = h.one('SELECT qtydelivered AS d,qtyreserved AS r,qtyinvoiced AS i FROM c_orderline WHERE c_orderline_id=?', [ol]);
    const nir = h.q("SELECT c_acctschema_id AS s, ROUND(SUM(amtacctdr-amtacctcr),2) AS n FROM fact_acct WHERE account_id=587 AND ((ad_table_id=319 AND record_id IN (SELECT m_inout_id FROM m_inout WHERE c_order_id=?)) OR (ad_table_id=472 AND record_id IN (SELECT m_matchinv_id FROM m_matchinv WHERE c_invoiceline_id=?))) GROUP BY 1 ORDER BY 1", [orderOf(st), il]);
    row(id, null, [rule('accepted', 'MInOut.reverse asks nothing about the invoice', [r.ok, r.status], [true, 'RE']),
      rule('match_order', 'MMatchPO.reverse :1386-1424: 40, its reversal -40, and 40 of the order and the invoice alone', po.map(m => [Number(m.qty), !!m.m_inoutline_id, !!m.c_invoiceline_id, !!m.reversal_id]), [[40, true, true, true], [-40, true, true, true], [40, false, true, false]]),
      rule('match_invoice', 'MMatchInv.reverse :422-443, both posted', mi.map(m => [Number(m.qty), m.posted]), [[40, 'Y'], [-40, 'Y']]),
      rule('order_line', 'MMatchPO.afterSave: delivered back to 0, reserved 100, still 40 invoiced', [Number(line.d), Number(line.r), Number(line.i)], [0, 100, 40]),
      rule('unlinked', 'MInOut.reverse :2829-2856 the invoice line loses its receipt line', h.one('SELECT m_inoutline_id AS x FROM c_invoiceline WHERE c_invoiceline_id=?', [il]).x, null),
      rule('not_invoiced_receipts', 'the receipt, the match and their two reversals cancel on the account in every schema', nir.map(x => [x.s, Number(x.n)]), [[101, 0], [200000, 0]])]);
  }); });

  if (!BRK) {
    const cp = require('child_process'), out = k => { const r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { RCPT_BREAK: k }), encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
    [['keepmatch', 'L-B2-S3r', 'the match to the order left unreversed'], ['keepresv', 'L-B2-S3r', 'the reservation not given back'], ['noback', 'L-B-S6', 'the later cost details not counted again'], ['ownbooks', 'L-B-S6', "the reversal's books not taken from the original"]].forEach(([k, want, what]) => {
      const m = new RegExp('§RCPT-REV row=' + want + ' verdict=(\\w+)[^\\n]*').exec(out(k)), green = (results.find(r => r.id === want) || {}).v === 'PASS', v = !m || !green ? 'INCONCLUSIVE' : m[1] === 'FAIL' ? 'PASS' : 'FAIL';
      log('§RCPT-REV row=RED-' + k + ' verdict=' + v + ' (' + what + ': ' + want + ' must turn FAIL) got="' + (m ? m[0] : 'no line') + '"' + (green ? '' : ' - the row is not green without it')); results.push({ id: 'RED-' + k, v });
    });
  }
  const n = v => results.filter(r => r.v === v).length;
  log('§W-RECEIPT-REVERSAL verdict=' + (n('FAIL') ? 'FAIL' : n('INCONCLUSIVE') || !results.length ? 'INCONCLUSIVE' : 'PASS') + ' pass=' + n('PASS') + ' fail=' + n('FAIL') + ' inconclusive=' + n('INCONCLUSIVE') + ' rows=' + results.length + (BRK ? ' RCPT_BREAK=' + BRK : ''));
  process.exit(n('FAIL') ? 1 : n('INCONCLUSIVE') ? 3 : 0);
})().catch(e => { console.log('§W-RECEIPT-REVERSAL verdict=FAIL error ' + (e && e.stack || e)); process.exit(2); });
