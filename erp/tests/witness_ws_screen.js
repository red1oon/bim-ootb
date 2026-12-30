// SPDX-License-Identifier: GPL-2.0-only
// ⚠ DO NOT REMOVE — W-WS-SCREEN (bim-compiler prompts/NEURO_SYMBOLIC_ORDER_CONTRACT.md §ONE-PATH step 2). READ THE LOG (§WSSCR lines); an exit code is not evidence.
// ISSUE: "what a window lets a person enter" stood in three copies (the door's mis.new, erp/ws_screen.js, a guard in ws_adinterface.js). Does a sources-only web-service identity now
//   get the SAME record the door's mis.new makes from the same values, and the same refusals, with no copy left?
// HOW: the real host (ws_server), a real identity (ws_agent), requests in the host's JSON binding; the door as a person's terminal runs it (door.js, its own op-log), both from the seed.
// PROVES: common/door/erp_cli.js, erp/ws_adinterface.js
//   S1 an order from 3 values: every column the two rows hold is equal, but the columns named in OWN (who and when)   S2 its line from 3 values: the same, and ordered 3, total 202.5
//   S3 a ledger row, though granted, is refused by both, the web service's text = "Sources only: " + the door's       S4 status, total and posted on an order: the same
//   S5 control: with --allow-outputs the ledger row goes in (so S3 is the rule, not something else)                    S6 a column outside the grant is refused (the legacy text)
//   S7 an edit (UpdateBPartner): the changed column is stored, and one a person cannot edit is refused                 S8 expected against actual: same reads same, wrong is flagged, nothing stored
//   S9 the three copies are gone from the tree (ws_screen.js, erp_mcp.js, typable)
// Falsifier: WSSCR_BREAK=noentry (the web service saves a sources-only identity's values as sent, the defect) must FAIL S1 to S4. A claim that judged nothing prints INCONCLUSIVE.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), { start } = require('../ws_server.js'), Agent = require('../ws_agent.js');
let fails = 0, incon = 0, judged = 0;
const claim = (id, ok, text) => { judged++; if (!ok) fails++; console.log('§WSSCR ' + id + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + text); };
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const OWN = /^(created|updated|createdby|updatedby|.*_uu|documentno|c_order_id|c_orderline_id)$/;   // who made it, when, and its own keys: each side has its own login

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wsscr-')), jr = path.join(dir, 'journal.jsonl');
  const server = await start(0, [], { agentsDir: dir, journal: jr }), url = 'http://127.0.0.1:' + server.address().port, K = server.kernel;
  if (process.env.WSSCR_BREAK) { K.breakMode = process.env.WSSCR_BREAK; console.log('§WSSCR BREAK ' + K.breakMode); }
  const call = async (L, method, crud, expect) => {
    const headers = { 'Content-Type': 'application/json' }; if (expect) headers['x-expect'] = JSON.stringify(expect);
    const login = { user: L.user, pass: L.pass, lang: 'en_US', ClientID: L.clientId, RoleID: L.roleId, OrgID: L.orgId, WarehouseID: L.warehouseId, stage: 0 };
    const body = method === 'set_docaction' ? { ModelSetDocActionRequest: { ModelSetDocAction: crud, ADLoginRequest: login } } : { ModelCRUDRequest: { ModelCRUD: crud, ADLoginRequest: login } };
    const res = await fetch(url + '/ADInterface/services/rest/model_adservice/' + method, { method: 'POST', headers, body: JSON.stringify(body) }), text = await res.text();
    return { text, id: Number((/"@RecordID"\s*:\s*(\d+)/.exec(text) || [])[1]) || 0, error: (/"Error"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(text) || [])[1] || null, checked: res.headers.get('x-expect-result') };
  };
  const create = (L, table, values, expect) => call(L, 'create_data', { serviceType: L.typePrefix + 'Create_' + table, TableName: table, RecordID: 0, Action: 'Create', DataRow: { field: Object.entries(values).map(([c, v]) => ({ '@column': c, val: v })) } }, expect);
  // the door, as a person's terminal: its own op-log, the same seed
  const env = Object.assign({}, process.env, { BIM_OBJECT_OPLOG: path.join(dir, 'door_ops.jsonl'), BIM_DOOR_JOURNAL: path.join(dir, 'door_journal.jsonl') });
  const door = (line) => { const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'common', 'door', 'door.js'), line], { encoding: 'utf8', env }); try { return JSON.parse(r.stdout); } catch (e) { return { status: 'unreadable', why: (r.stdout || '').slice(0, 200) + (r.stderr || '').slice(-200) }; } };
  const same = (a, b) => { const diff = []; Object.keys(Object.assign({}, a, b)).filter(c => !OWN.test(c)).forEach(c => { const x = a[c], y = b[c]; if ((x == null ? '' : String(x)) !== (y == null ? '' : String(y)) && !(x != null && y != null && x !== '' && y !== '' && !isNaN(x) && !isNaN(y) && Number(x) === Number(y))) diff.push(c + ': ws=' + x + ' door=' + y); }); return diff; };

  const made = await Agent.create({ dir, name: 'ai-screen', client: 11, org: 11, write: true, create: ['C_Order:IsSOTrx,C_BPartner_ID,M_Warehouse_ID,GrandTotal,DocStatus,Posted', 'C_OrderLine:C_Order_ID,M_Product_ID,QtyEntered',
    'Fact_Acct:AD_Org_ID,C_AcctSchema_ID,Account_ID,DateTrx,DateAcct,C_Currency_ID,AD_Table_ID,Record_ID,PostingType,AmtAcctDr'], docaction: ['C_Order:PR'], types: 'UpdateBPartner' });
  await wait(900);
  const L = made.creds;
  // S1 / S2: the same three values to each
  const wo = await create(L, 'C_Order', { IsSOTrx: 'Y', C_BPartner_ID: 117, M_Warehouse_ID: 103 }), wRow = wo.id ? K.one('SELECT * FROM c_order WHERE c_order_id=?', [wo.id]) : null;
  const dn = door('mis.new kind=C_Order issotrx=Y C_BPartner_ID=117 M_Warehouse_ID=103'), dRow = dn.answer && dn.answer.record;
  if (!wRow || !dRow) { incon++; console.log('§WSSCR S1 INCONCLUSIVE no order to compare: ws=' + (wo.error || wo.text.slice(0, 160)) + ' door=' + (dn.why || dn.status)); }
  else { const d = same(wRow, dRow); console.log('§WSSCR_ORDER columns=' + Object.keys(wRow).length + ' compared=' + Object.keys(wRow).filter(c => !OWN.test(c)).length + ' different=' + d.length + (d.length ? ' :: ' + d.join(' | ') : ''));
    claim('S1', d.length === 0 && Number(wRow.c_doctypetarget_id) > 0 && wRow.docstatus === 'DR', 'an order from IsSOTrx, partner and warehouse: the web service stores what mis.new stores (' + Object.keys(wRow).filter(c => !OWN.test(c)).length + ' columns)' + (d.length ? ' DIFFERENT ' + d.slice(0, 4).join(' | ') : '')); }
  const wl = wo.id ? await create(L, 'C_OrderLine', { C_Order_ID: wo.id, M_Product_ID: 134, QtyEntered: 3 }) : { id: 0, text: 'no order' }, wLine = wl.id ? K.one('SELECT * FROM c_orderline WHERE c_orderline_id=?', [wl.id]) : null;
  const dl = dRow ? door('mis.new kind=C_OrderLine C_Order_ID=' + dRow.c_order_id + ' M_Product_ID=134 QtyEntered=3') : { why: 'no order' }, dLine = dl.answer && dl.answer.record;
  if (!wLine || !dLine) { incon++; console.log('§WSSCR S2 INCONCLUSIVE no line to compare: ws=' + (wl.error || String(wl.text).slice(0, 160)) + ' door=' + (dl.why || dl.status)); }
  else { const d = same(wLine, dLine); console.log('§WSSCR_LINE ws=' + JSON.stringify({ q: wLine.qtyordered, p: wLine.priceactual, t: wLine.c_tax_id, n: wLine.linenetamt }) + ' door=' + JSON.stringify({ q: dLine.qtyordered, p: dLine.priceactual, t: dLine.c_tax_id, n: dLine.linenetamt }) + ' different=' + d.length + (d.length ? ' :: ' + d.join(' | ') : ''));
    claim('S2', d.length === 0 && Number(wLine.qtyordered) === 3 && Number(wLine.linenetamt) === 202.5 && Number(wLine.c_tax_id) > 0, 'its line from order, product and quantity: the same row, ordered 3, total 202.5' + (d.length ? ' DIFFERENT ' + d.slice(0, 4).join(' | ') : '')); }
  // S3 / S4: the refusals, word for word
  const day = '2006-12-15 00:00:00', rows0 = K.one('SELECT count(*) n FROM fact_acct').n;
  const fact = { AD_Org_ID: 11, C_AcctSchema_ID: 101, Account_ID: 620, DateTrx: day, DateAcct: day, C_Currency_ID: 100, AD_Table_ID: 318, Record_ID: 1, PostingType: 'A', AmtAcctDr: 999 };
  const f1 = await create(L, 'Fact_Acct', fact), df1 = door('mis.new kind=Fact_Acct ' + Object.entries(fact).map(([c, v]) => c + '=' + (/\s/.test(String(v)) ? '"' + v + '"' : v)).join(' '));
  console.log('§WSSCR_REFUSED ledger ws=' + JSON.stringify(f1.error) + ' door=' + JSON.stringify(df1.why));
  claim('S3', !!f1.error && !!df1.why && df1.status !== 'ok' && f1.error === 'Sources only: ' + df1.why && K.one('SELECT count(*) n FROM fact_acct').n === rows0, 'a ledger row, though granted, is refused by both in the same words; rows ' + rows0 + ' -> ' + K.one('SELECT count(*) n FROM fact_acct').n);
  const f2 = await create(L, 'C_Order', { IsSOTrx: 'Y', C_BPartner_ID: 117, GrandTotal: 12345, DocStatus: 'CO', Posted: 'Y' }), df2 = door('mis.new kind=C_Order issotrx=Y C_BPartner_ID=117 GrandTotal=12345 DocStatus=CO Posted=Y');
  console.log('§WSSCR_REFUSED order ws=' + JSON.stringify(f2.error) + ' door=' + JSON.stringify(df2.why));
  claim('S4', !!f2.error && /GrandTotal/.test(f2.error) && /DocStatus/.test(f2.error) && /Posted/.test(f2.error) && f2.error === 'Sources only: ' + df2.why, 'a ready-completed order is refused by both in the same words');
  // S5 control
  const opened = await Agent.create({ dir, name: 'ai-open', client: 11, org: 11, write: true, 'allow-outputs': true, create: ['Fact_Acct:AD_Org_ID,C_AcctSchema_ID,Account_ID,DateTrx,DateAcct,C_Currency_ID,AD_Table_ID,Record_ID,PostingType,AmtAcctDr'] });
  await wait(900);
  const f3 = await create(opened.creds, 'Fact_Acct', fact);
  claim('S5', !f3.error && K.one('SELECT count(*) n FROM fact_acct').n === rows0 + 1, 'control: with --allow-outputs the same row goes in, saved as sent' + (f3.error ? ' :: ' + f3.error : ''));
  // S6 outside the grant
  const g = await create(L, 'C_Order', { IsSOTrx: 'Y', C_BPartner_ID: 117, POReference: 'x' });
  claim('S6', !!g.error && /POReference/i.test(g.error) && !/Sources only/.test(g.error), 'a column outside the grant is refused by the grant itself: ' + String(g.error).slice(0, 120));
  // S7 an edit
  const upd = (values) => call(L, 'update_data', { serviceType: 'UpdateBPartner', TableName: 'C_BPartner', RecordID: 117, Action: 'Update', DataRow: { field: Object.entries(values).map(([c, v]) => ({ '@column': c, val: v })) } });
  const u1 = await upd({ URL: 'http://example.test/ws-screen' }), bp = K.one('SELECT url FROM c_bpartner WHERE c_bpartner_id=117');
  claim('S7', !u1.error && bp && bp.url === 'http://example.test/ws-screen', 'an edit goes through the window\'s edit (prepareEdit): URL stored' + (u1.error ? ' :: ' + u1.error : ''));
  // S8 expected against actual
  if (!wo.id) { incon++; console.log('§WSSCR S8 INCONCLUSIVE no order'); }
  else { const total = K.one('SELECT grandtotal AS g FROM c_order WHERE c_order_id=?', [wo.id]).g, act = { serviceType: L.typePrefix + 'DocAction_C_Order_PR', tableName: 'C_Order', recordID: wo.id, docAction: 'PR' };
    const e1 = await call(L, 'set_docaction', act, { GrandTotal: total }), e2 = await call(L, 'set_docaction', act, { GrandTotal: 999999, Description: 'x' });
    const c1 = e1.checked ? JSON.parse(e1.checked) : [], c2 = e2.checked ? JSON.parse(e2.checked) : [];
    console.log('§WSSCR_EXPECT total=' + total + ' right=' + e1.checked + ' wrong=' + e2.checked + (e1.error ? ' error=' + e1.error : ''));
    claim('S8', c1.length === 1 && c1[0].match === true && c2.some(c => c.column === 'GrandTotal' && c.match === false) && c2.some(c => c.checked === false) && K.one('SELECT grandtotal AS g FROM c_order WHERE c_order_id=?', [wo.id]).g === total, 'a right expectation reads same, a wrong one is flagged, text is not compared, nothing expected is stored'); }
  // S9 the copies are gone
  const gone = ['erp/ws_screen.js', 'erp/tools/erp_mcp.js'].filter(f => fs.existsSync(path.join(ROOT, f))), src = fs.readFileSync(path.join(ROOT, 'erp', 'ws_adinterface.js'), 'utf8');
  claim('S9', gone.length === 0 && !/function typable|ws_screen/.test(src) && /prepareNew/.test(src), 'no second copy: ws_screen.js and erp_mcp.js are not in the tree, ws_adinterface.js has no typable and calls prepareNew' + (gone.length ? ' STILL THERE ' + gone.join(',') : ''));
  server.close();
  console.log('§WSSCR_VERDICT ' + (fails ? 'FAIL' : incon || !judged ? 'INCONCLUSIVE' : 'PASS') + ' judged=' + judged + ' failed=' + fails + ' inconclusive=' + incon);
  process.exit(fails ? 1 : incon || !judged ? 2 : 0);
})().catch(e => { console.log('§WSSCR_VERDICT INCONCLUSIVE ' + (e && e.stack || e)); process.exit(2); });
