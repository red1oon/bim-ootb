#!/usr/bin/env node
// SPDX-License-Identifier: GPL-2.0-only
// ⚠ DO NOT REMOVE — erp_view.js: the ERP page over the door's current data, on this machine only (bim-compiler prompts/NEURO_SYMBOLIC_ORDER_CONTRACT.md §ONE-PATH step 3).
// Witness: common/door/tests/witness_erp_link.js (W-ERP-LINK). READ THE §ERP_VIEW lines after every run.
// ISSUE: the door answers in JSON; a person could not SEE the record an AI drafted. WHAT: serves this checkout's files and ONE made file, erp/door_view.db = the seed plus the
//   door's record of changes (the door's own boot, common/door/erp_cli.js: nothing folded here), so the page's own ?seed= and ?window=&record= open the record.
//   A VIEW: what is typed in that page stays in that page; it does not come back to the door's record. 127.0.0.1 only; reads only.
// usage: node erp/tools/erp_view.js [port]     (started for you by the door verb erp.view; BIM_OBJECT_OPLOG names the record of changes, as for every door call)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..', '..'), CLI = require(path.join(ROOT, 'common', 'door', 'erp_cli.js'));
const say = (s) => process.stderr.write('§ERP_VIEW ' + s + '\n');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.db': 'application/octet-stream' };
let made = null;   // { key, bytes }: rebuilt when the record of changes grows
async function viewDb() {
  const st = CLI.viewState(), key = (() => { try { const s = fs.statSync(st.oplog); return s.size + ':' + s.mtimeMs; } catch (e) { return 'none'; } })();
  if (made && made.key === key) return made.bytes;
  const t0 = Date.now(), O = await CLI.boot({}), bytes = Buffer.from(O.db.export());
  made = { key, bytes }; say('built door_view.db ops=' + O.ops.length + ' bytes=' + bytes.length + ' ms=' + (Date.now() - t0));
  return bytes;
}
const server = http.createServer((q, r) => {
  const rel = decodeURIComponent(q.url.split('?')[0]);
  if (q.method !== 'GET') { r.writeHead(405); r.end(); return; }
  if (rel === '/erp/' + CLI.VIEW_DB) { viewDb().then(b => { r.writeHead(200, { 'Content-Type': MIME['.db'], 'Cache-Control': 'no-store' }); r.end(b); }, e => { say('FAIL door_view.db ' + (e && e.message || e)); r.writeHead(500); r.end(); }); return; }
  const p = path.resolve(ROOT, '.' + rel);
  if (p !== ROOT && p.indexOf(ROOT + path.sep) !== 0) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); });
});
server.listen(Number(process.argv[2] || 0), '127.0.0.1', () => {
  const st = CLI.viewState(), url = 'http://127.0.0.1:' + server.address().port;
  fs.mkdirSync(path.dirname(st.file), { recursive: true }); fs.writeFileSync(st.file, JSON.stringify({ url, pid: process.pid, oplog: st.oplog }));
  say('ready url=' + url + ' pid=' + process.pid + ' oplog=' + st.oplog + ' state=' + st.file);
});
const bye = () => { try { const st = CLI.viewState(); if (st.live && st.live.pid === process.pid) fs.unlinkSync(st.file); } catch (e) { /* gone */ } process.exit(0); };
process.on('SIGTERM', bye); process.on('SIGINT', bye);
