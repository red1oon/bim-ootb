// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-ERP-DRAFT (bim-compiler prompts/NEURO_SYMBOLIC_ORDER_CONTRACT.md §ONE-PATH). READ THE LOG (§EDRAFT lines); an exit code is not evidence.
// ISSUE: an AI reached the ERP by a second surface that skipped the door's actors and holds. Does the ONE connector (bim_mcp.js, tools from verbs.json) let an AI draft an order through the
//   existing create path, and nothing more?
// PROVES: common/door/erp_cli.js, common/door/door.js
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'edraft-'));
let fails = 0;
const claim = (id, ok, text) => { if (!ok) fails++; console.log('§EDRAFT ' + id + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + text); };
const p = cp.spawn(process.execPath, [path.join(ROOT, 'modeller', 'tools', 'bim_mcp.js')], { stdio: ['pipe', 'pipe', 'pipe'], env: Object.assign({}, process.env, { BIM_OBJECT_OPLOG: path.join(tmp, 'ops.jsonl'), BIM_DOOR_JOURNAL: path.join(tmp, 'door.jsonl') }) });
let buf = '', n = 0, err = ''; const waiting = {};
p.stderr.on('data', d => { err += d; });
p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); try { const m = JSON.parse(line); if (waiting[m.id]) waiting[m.id](m); } catch (e) { console.log('§EDRAFT stdout not protocol: ' + line.slice(0, 120)); } } });
const rpc = (method, params) => new Promise((ok, no) => { const id = ++n; const t = setTimeout(() => no(new Error('no answer to ' + method + ' ' + err.slice(-400))), 120000); waiting[id] = m => { clearTimeout(t); ok(m); }; p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
const tool = async (name, args) => { const r = (await rpc('tools/call', { name, arguments: args })).result; return { isError: r.isError, text: r.content.map(c => c.text).join(' | ') }; };

(async () => {
  await rpc('initialize', { protocolVersion: '2025-06-18' });
  const tools = (await rpc('tools/list', {})).result.tools, names = tools.map(t => t.name);
  claim('E1', ['erp_draft', 'erp_find', 'erp_read', 'erp_list', 'erp_prepare', 'erp_complete', 'bim_try_shift'].every(x => names.includes(x)), 'one server offers both: ' + names.join(','));
  const draft = tools.find(t => t.name === 'erp_draft'), keys = Object.keys(draft.inputSchema.properties);
  console.log('§EDRAFT_SCHEMA erp_draft args=' + keys.join(','));
  claim('E0', !!draft.inputSchema.additionalProperties && /column=value/.test(draft.inputSchema.additionalProperties.description) && !tools.find(t => t.name === 'bim_try_shift').inputSchema.additionalProperties, 'the schema says column values are allowed (and says nothing new for the BIM tools)');
  const argsFor = (kind, cols) => Object.assign({ kind }, cols);
  const o = await tool('erp_draft', argsFor('Order', { issotrx: 'Y', C_BPartner_ID: 'C&W Construction', M_Warehouse_ID: '103' }));
  claim('E2', !o.isError && /"docStatus":\s*"DR"/.test(o.text), 'an AI draft goes straight in: ' + o.text.slice(0, 160));
  const number = (/"number":\s*"(\d+)"/.exec(o.text) || [])[1];
  const l = await tool('erp_draft', argsFor('C_OrderLine', { order: number, M_Product_ID: 'Patio Table', QtyEntered: '3' }));
  claim('E3', !l.isError && /"qtyordered":\s*3/.test(l.text) && /"linenetamt":\s*202.5/.test(l.text), 'the line has what the screen gives (ordered 3, total 202.5): ' + l.text.slice(0, 120));
  const bad = await tool('erp_draft', argsFor('Order', { issotrx: 'Y', C_BPartner_ID: '117', DocStatus: 'CO', GrandTotal: '120', Posted: 'Y' }));
  claim('E4', /system makes DocStatus, GrandTotal, Posted/.test(bad.text), 'status, totals and posted are refused: ' + bad.text.slice(0, 160));
  const bp = await tool('erp_draft', argsFor('Business Partner', { Name: 'X', Value: 'X' }));
  claim('E5', /not a document or a line of one/.test(bp.text), 'master data is not a draft: ' + bp.text.slice(0, 140));
  const pr = await tool('erp_prepare', { kind: 'Order', id: '1500004' });
  claim('E6', pr.isError && /Held as a claim, not run/.test(pr.text), 'prepare is held for a person: ' + pr.text.slice(0, 140));
  const ops = fs.existsSync(path.join(tmp, 'ops.jsonl')) ? fs.readFileSync(path.join(tmp, 'ops.jsonl'), 'utf8').trim().split('\n').length : 0;
  claim('E7', ops >= 2 && !/"Posted":"Y"|fact_acct/i.test(fs.readFileSync(path.join(tmp, 'ops.jsonl'), 'utf8')), 'the op log holds the two drafts and no posting: ops=' + ops);
  p.kill();
  console.log('§EDRAFT_VERDICT ' + (fails ? 'FAIL' : 'PASS'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§EDRAFT_VERDICT INCONCLUSIVE ' + e.stack); p.kill(); process.exit(1); });
