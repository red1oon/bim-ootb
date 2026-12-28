// SPDX-License-Identifier: GPL-2.0-only
// ⚠ DO NOT REMOVE — W-ERP-MCP (bim-compiler prompts/ERP_WS_API.md §13). READ THE LOG (§EMCP lines); exit code is not evidence.
// ISSUE: an AI had to be handed raw request formats to reach the Kernel ERP. Does the MCP server offer exactly the identity's grant as tools, and stay inside it?
// HOW: a real identity (ws_agent --mcp), the real host (ws_server), the server as a child process spoken to in JSON-RPC, as an AI app does.
// PROVES: erp/tools/erp_mcp.js, erp/ws_agent.js
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { start } = require('../ws_server.js'), Agent = require('../ws_agent.js');
let fails = 0;
const claim = (id, ok, text) => { if (!ok) fails++; console.log('§EMCP ' + id + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + text); };
const wait = (ms) => new Promise(r => setTimeout(r, ms));

function client(cfg) {
  const p = cp.spawn(process.execPath, [path.join(__dirname, '..', 'tools', 'erp_mcp.js'), cfg], { stdio: ['pipe', 'pipe', 'pipe'] });
  let buf = '', n = 0, errlog = ''; const waiting = {};
  p.stderr.on('data', d => { errlog += d; });
  p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (waiting[m.id]) waiting[m.id](m); } });
  const rpc = (method, params) => new Promise((ok, no) => { const id = ++n; const t = setTimeout(() => no(new Error('no answer to ' + method + ' ' + errlog)), 20000); waiting[id] = (m) => { clearTimeout(t); ok(m); }; p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  return { rpc, tool: async (name, args) => { const r = (await rpc('tools/call', { name, arguments: args })).result; return { isError: r.isError, text: r.content[0].text }; }, close: () => p.kill(), log: () => errlog };
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'erpmcp-')), jr = path.join(dir, 'journal.jsonl'), config = path.join(dir, 'ws_host.json');
  fs.writeFileSync(config, JSON.stringify({ state: 'ACTIVE' }));
  const server = await start(0, [], { agentsDir: dir, journal: jr, config }), url = 'http://127.0.0.1:' + server.address().port, K = server.kernel;
  const made = await Agent.create({ dir, name: 'ai-mcp', client: 11, org: 11, write: true, mcp: true, url,
    read: ['C_BPartner:Value,Name', 'C_Order:DocumentNo,DocStatus,GrandTotal'],
    create: ['C_Order:AD_Org_ID,C_BPartner_ID,C_BPartner_Location_ID,C_DocTypeTarget_ID,M_Warehouse_ID,M_PriceList_ID,C_Currency_ID,C_PaymentTerm_ID,SalesRep_ID,DateOrdered,DateAcct,DatePromised,Description',
      'C_OrderLine:AD_Org_ID,C_Order_ID,Line,M_Product_ID,QtyEntered,QtyOrdered,C_UOM_ID,PriceEntered,PriceActual,PriceList,C_Tax_ID'],
    docaction: ['C_Order:PR'] });
  await wait(900);
  claim('M0', !!made.mcp && (fs.statSync(made.mcp).mode & 0o077) === 0, 'identity file written, readable by its owner only');
  const mcp = client(made.mcp);
  const init = await mcp.rpc('initialize', { protocolVersion: '2025-06-18', clientInfo: { name: 'witness' } });
  claim('M1', init.result.serverInfo.name === 'erp' && !!init.result.capabilities.tools, 'initialize answers as an MCP tools server');
  const tools = (await mcp.rpc('tools/list', {})).result.tools, names = tools.map(t => t.name).sort();
  const want = ['erp_create_c_order', 'erp_create_c_orderline', 'erp_docaction_c_order_pr', 'erp_query_c_bpartner', 'erp_query_c_order'];
  claim('M2', JSON.stringify(names) === JSON.stringify(want), 'tools are exactly the grant: ' + names.join(','));
  const act = tools.find(t => t.name === 'erp_docaction_c_order_pr');
  claim('M3', !!act && Object.keys(act.inputSchema.properties).join() === 'record_id', 'the document action is fixed: no action argument');
  const q = await mcp.tool('erp_query_c_bpartner', { filter: "value='C&W'" });
  claim('M4', !q.isError && /C&W Construction/.test(q.text), 'query returns the known partner: ' + q.text.slice(0, 120));
  const day = '2006-12-15 00:00:00';
  const o = await mcp.tool('erp_create_c_order', { values: { AD_Org_ID: 11, C_BPartner_ID: 117, C_BPartner_Location_ID: 112, C_DocTypeTarget_ID: 133, M_Warehouse_ID: 103, M_PriceList_ID: 101, C_Currency_ID: 100, C_PaymentTerm_ID: 106, SalesRep_ID: 101, DateOrdered: day, DateAcct: day, DatePromised: day, Description: 'by MCP' } });
  const id = Number((/"@RecordID"\s*:\s*(\d+)/.exec(o.text) || [])[1]);
  claim('M5', !o.isError && id > 0, 'order created: ' + o.text.slice(0, 120));
  const l = await mcp.tool('erp_create_c_orderline', { values: { AD_Org_ID: 11, C_Order_ID: id, Line: 10, M_Product_ID: 134, QtyEntered: 2, QtyOrdered: 2, C_UOM_ID: 100, PriceEntered: 60, PriceActual: 60, PriceList: 60, C_Tax_ID: 104 } });
  const pr = await mcp.tool('erp_docaction_c_order_pr', { record_id: id, docAction: 'CO' });
  const st = K.one('SELECT docstatus AS s FROM c_order WHERE c_order_id=?', [id]);
  claim('M6', !l.isError && !pr.isError && st && st.s === 'IP', `line added, prepare run, a smuggled docAction=CO ignored: status=${st && st.s} ${pr.text.slice(0, 100)}`);
  const no = await mcp.tool('erp_create_c_order', { values: { AD_Org_ID: 11, IsSOTrx: 'N' } });
  claim('M7', no.isError && /IsSOTrx/i.test(no.text), 'a column outside the grant is refused: ' + no.text.slice(0, 140));
  const last = K.journal[K.journal.length - 1];
  claim('M8', !!last && /^ws:ai-mcp\//.test(last.actor), 'the journal names the agent: ' + (last && last.actor));
  Agent.revoke({ dir, name: 'ai-mcp' }); await wait(900);
  const r = await mcp.tool('erp_query_c_bpartner', {});
  claim('M9', r.isError && /User invalid/.test(r.text), 'after revoke: ' + r.text.slice(0, 120));
  fs.writeFileSync(config, JSON.stringify({ state: 'STOPPED' }));
  const off = await mcp.tool('erp_query_c_bpartner', {});
  claim('M10', off.isError && /stopped/.test(off.text), 'plugin stopped: ' + off.text);
  mcp.close(); server.close();
  console.log('§EMCP_VERDICT ' + (fails ? 'FAIL' : 'PASS'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§EMCP_VERDICT INCONCLUSIVE ' + e.stack); process.exit(1); });
