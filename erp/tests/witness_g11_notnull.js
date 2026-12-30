#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-G11-NOTNULL (bim-compiler prompts/SQLiteIDEMPIERE.md §G11). READ THE LOG: verdict = §G11_VERDICT; the exit code alone is not evidence.
// THE ISSUE: legacy declares a column NOT NULL and the started twin holds NULL there, so a record link, a status line or a filter shows what legacy can never show.
//   N1 a cell legacy's own row gives is still NULL · N2 a cell legacy's constant DEFAULT gives is still NULL · N3 a cell left NULL has no true reason · N4 a value written is not legacy's ·
//   N5 a cell that held a value was changed · N6 a second start changes something · N7 a start-up path does not run it (kernel, web-service host, command line, page) · N8 a record SAVED at run time still gets NULL ·
//   N9 the hashed patches changed (every paired team would break).
//   N10 a completed document reads as a new one: the DEFAULT was written whatever its DocStatus. a: Processed on every completed, closed, reversed document of the started kernel · b: every state value written on a document
//   or its lines is what legacy's own completions hold · c: Posted says whether the record has books · d: a state no rule settles (voided) is left NULL and a closed document's lines too (planted rows).
// ORACLE: tests/fixtures/legacy_notnull.json (oracle_legacy_notnull.js, the stock legacy database); for N10 tests/fixtures/legacy_completion.json (oracle_legacy_completion.js, the documents the running legacy completed). The overlay's own data file is never read here.
// BREAK (MUST FAIL and name the column): G11_BREAK=fact_acct.createdby or G11_BREAK=c_order.posted keeps that column out of the overlay; G11_BREAK=state (DocStatus ignored) -> N10a N10b N10d; G11_BREAK=posted (the books ignored) -> N10c. G11_PAGE=0 skips the page start (said in the log).
// Run: node erp/tests/witness_g11_notnull.js 2>&1 | tee <log>
// PROVES: erp/ad_seed_equal_overlay.js
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process'), ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'legacy_notnull.json'), 'utf8'));
global.window = global.window || {}; if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const say = console.log, BREAK = /^(state|posted)$/.test(process.env.G11_BREAK || '') ? process.env.G11_BREAK + '.*' : process.env.G11_BREAK || '', C = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'legacy_completion.json'), 'utf8')), J = JSON.stringify; let pass = 0, fail = 0, inc = 0;
const ok = (id, name, c, d) => { say('§G11 ' + id + ' ' + (c === null ? 'INCONCLUSIVE' : c ? 'PASS' : 'FAIL') + ' ' + name + (d ? ' | ' + d : '')); c === null ? inc++ : c ? pass++ : fail++; };
// what legacy gives a column by itself: { v } = a constant DEFAULT, { why } = nothing the twin may write
function given(d) {
  if (!d) return { why: 'legacy has no DEFAULT' }; if (/^NULL(::|$)/.test(d)) return { why: 'legacy DEFAULT is NULL' };
  const s = /^'((?:[^']|'')*)'::/.exec(d); if (s) return { v: s[1].replace(/''/g, "'") }; const n = /^\(*(-? ?\(?\d+(?:\.\d+)?)\)*(::\w+)?\)*(::\w+)?$/.exec(d); if (n) return { v: n[1].replace(/[ (]/g, '') };
  return { why: 'legacy DEFAULT ' + d + ' is the moment of the insert, not recorded in the seed' };
}
const NN = {}; Object.keys(F.tables).forEach(t => { NN[t] = F.tables[t].split(' ').map(x => { const i = x.indexOf('='); return Object.assign({ c: i < 0 ? x : x.slice(0, i) }, given(i < 0 ? '' : decodeURIComponent(x.slice(i + 1)))); }); });
const same = (a, b) => String(a) === String(b) || (a !== '' && b !== '' && !isNaN(a) && !isNaN(b) && Number(a) === Number(b));
// measure(q): every NOT NULL column of every table this database holds; q = sql -> rows
function measure(q) {
  const m = { cols: 0, nullCols: 0, cells: 0, left: [], fill: [], row: 0, rowNull: 0, def: 0, none: 0 }, tabs = {};
  q("SELECT lower(m.name) AS t, lower(p.name) AS c FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type='table'").forEach(r => { (tabs[r.t] = tabs[r.t] || {})[r.c] = 1; });
  Object.keys(NN).forEach(t => { if (!tabs[t]) return; const cs = NN[t].filter(x => tabs[t][x.c]); if (!cs.length) return; m.cols += cs.length;
    const cnt = q('SELECT ' + cs.map((x, i) => 'SUM("' + x.c + '" IS NULL) AS n' + i).join(',') + ' FROM "' + t + '"')[0];
    cs.forEach((x, i) => { const n = Number(cnt['n' + i] || 0); if (!n) return; m.nullCols++; m.cells += n; const R = F.rows[t], L = R && R.cells[x.c]; let byRow = 0;
      if (L) q('SELECT "' + R.key + '" AS k FROM "' + t + '" WHERE "' + x.c + '" IS NULL').forEach(r => { if (L[r.k] != null) byRow++; });
      m.row += byRow; const rest = n - byRow; if (byRow) m.fill.push(t + '.' + x.c + ' ' + byRow + ' (legacy row)'); if (!rest) return;
      if (x.v !== undefined) { m.def += rest; m.fill.push(t + '.' + x.c + ' ' + rest + ' (DEFAULT ' + x.v + ')'); } else { m.none += rest; m.left.push({ t: t, c: x.c, n: rest, why: x.why }); } }); });
  return m;
}
const line = m => 'columns clean ' + (m.cols - m.nullCols) + ' of ' + m.cols + ', null_columns=' + m.nullCols + ' null_cells=' + m.cells + ' [legacy row ' + m.row + ' · legacy default ' + m.def + ' · neither ' + m.none + ']';
(async () => {
  const OV = require(path.join(ERP, 'ad_seed_equal_overlay.js')), Kernel = require(path.join(ERP, 'ws_kernel.js')), real = OV.notNull, opts = BREAK ? { skip: { [BREAK]: 1 } } : undefined;
  const quiet = async f => { const l = console.log; console.log = () => {}; try { return await f(); } finally { console.log = l; } };
  const live = db => real(db, opts);
  // the started kernel with the step held back = the seed as it was; then the step itself on the SAME database
  OV.notNull = () => null; const k = await quiet(() => Kernel.load()); OV.notNull = live;
  const before = measure(k.q); say('§G11 before ' + line(before));
  // N8: the write path. Three records saved through the kernel, with the step held back and with it
  const S = { clientId: 11, orgId: 11, userId: 101, roleId: 102, warehouseId: 103, actor: 'user:101' };
  const make = [['c_cash', { c_cashbook_id: null, name: 'G11', statementdate: '2026-12-24 00:00:00', dateacct: '2026-12-24 00:00:00', docstatus: 'DR', docaction: 'CO' }], ['ad_toolbarbutton', { name: 'G11', componentname: 'G11', isactive: 'Y' }], ['m_product', { value: 'G11', name: 'G11', c_uom_id: 100, m_product_category_id: 105, c_taxcategory_id: 107, producttype: 'I' }]];
  const nulls = (K, how) => make.map(([t, f]) => { const g = Object.assign({}, f); if (t === 'c_cash') g.c_cashbook_id = K.one('SELECT c_cashbook_id AS i FROM c_cashbook WHERE ad_client_id=11').i;
    const r = K.inTrx(S, null, (trx, ML) => ML.save(trx, t, null, g)); if (!r.ok || !r.ids.length) return { t: t, err: r.error || 'nothing saved' };
    const row = K.one('SELECT * FROM ' + t + ' WHERE ' + t + '_id=?', [r.ids[0]]), cs = NN[t].filter(x => x.c in row); return { t: t, of: cs.length, nul: cs.filter(x => row[x.c] == null).map(x => x.c + (x.v !== undefined ? ' (DEFAULT ' + x.v + ')' : ' (none)')), id: r.ids[0], wrong: cs.filter(x => x.v !== undefined && !(x.c in g) && row[x.c] != null && !same(row[x.c], x.v)).map(x => x.c + '=' + row[x.c] + ' DEFAULT ' + x.v) }; });
  const listed = K => { const dd = {}, out = { n: 0, of: 0, miss: [], tables: new Set() }; K.q('SELECT lower(tablename) AS t, lower(columnname) AS c, defaultvalue AS d FROM ad_ddl_default').forEach(r => { dd[r.t + '.' + r.c] = r.d; });
    Object.keys(NN).forEach(t => { const have = K.colsOf(t); NN[t].forEach(x => { if (x.v === undefined || have.indexOf(x.c) < 0 || x.c === t + '_id' || x.c === 'isactive') return; out.of++; const d = dd[t + '.' + x.c]; if (d != null && same(d, x.v)) out.n++; else { out.miss.push(t + '.' + x.c + '=' + x.v + (d != null ? ' listed ' + d : '')); out.tables.add(t); } }); }); return out; };
  if (process.env.G11_OLD) { say('§G11_OLD ' + J({ rows: await quiet(() => nulls(k)), listed: (l => ({ n: l.n, of: l.of, tables: l.tables.size }))(listed(k)) })); process.exit(0); }   // the child run below: a process of its own, model_layer.js keeps its lists per process
  const snap = {}; const read = () => { const o = {}; k.q("SELECT name AS n FROM sqlite_master WHERE type='table'").forEach(r => { o[r.n.toLowerCase()] = k.db.exec('SELECT rowid,* FROM "' + r.n + '"')[0]; }); return o; };
  Object.assign(snap, read());
  const t0 = process.hrtime.bigint(), res = await quiet(() => live(k.db)), ms = Number(process.hrtime.bigint() - t0) / 1e6, after = measure(k.q); say('§G11 after  ' + line(after) + ' ms=' + ms.toFixed(0) + ' ' + J(res));
  const rowFill = before.row, none = before.cells === 0;
  ok('N1', 'every cell legacy holds in its own row has a value', none || !rowFill ? null : after.row === 0, (rowFill - after.row) + ' of ' + rowFill + ' cells' + (after.row ? ' STILL NULL: ' + after.fill.filter(x => /legacy row/.test(x)).join('; ') : ''));
  ok('N2', "every cell legacy's DEFAULT gives has a value", none || !before.def ? null : after.def === 0, (before.def - after.def) + ' of ' + before.def + ' cells' + (after.def ? ' STILL NULL: ' + after.fill.filter(x => /DEFAULT/.test(x)).join('; ') : ''));
  const whys = {}; after.left.forEach(x => { const w = whys[x.why] = whys[x.why] || { columns: 0, cells: 0 }; w.columns++; w.cells += x.n; });
  after.left.forEach(x => say('§G11_LEFT ' + x.t + '.' + x.c + ' cells=' + x.n + ' why=' + x.why));
  ok('N3', 'what stays NULL is listed with its reason, and is what neither source gives', after.cells === after.none + after.row + after.def && after.none <= before.none, after.left.length + ' columns ' + after.none + ' cells ' + J(whys));
  // N4 / N5: cell by cell over every table of the database
  const now = read(); let judged = 0, bad = [], kept = 0, changed = [], src = { row: 0, def: 0, state: 0, books: 0 }; const st = [], bk = [];
  const stateOf = (t, cols, rb) => { const i = cols.indexOf('docstatus'); if (i >= 0 && cols.indexOf('processed') >= 0) return rb[i]; const ch = C.children[t], p = ch && now[ch.parent]; if (!p) return null; const pc = p.columns.map(c => c.toLowerCase()), pi = pc.lastIndexOf(ch.parent + '_id'), x = p.values.find(v => v[pi] === rb[cols.indexOf(ch.parent + '_id')]); return x ? x[pc.indexOf('docstatus')] : null; };
  Object.keys(snap).forEach(t => { const a = snap[t], b = now[t]; if (!a || t === 'ad_ddl_default') return; if (a.values.length !== b.values.length) { changed.push(t + ' rows ' + a.values.length + ' -> ' + b.values.length); return; }
    const cols = a.columns.map(c => c.toLowerCase()), R = F.rows[t], ki = R ? cols.lastIndexOf(R.key) : -1, defs = {}; (NN[t] || []).forEach(x => { defs[x.c] = x; });
    a.values.forEach((ra, i) => { const rb = b.values[i]; for (let j = 0; j < ra.length; j++) { if (ra[j] === rb[j] || (ra[j] instanceof Uint8Array && rb[j] instanceof Uint8Array && Buffer.compare(ra[j], rb[j]) === 0)) { if (ra[j] !== null) kept++; continue; } if (ra[j] !== null) { changed.push(t + '.' + cols[j] + ' ' + ra[j] + ' -> ' + rb[j]); continue; }
      judged++; const L = R && R.cells[cols[j]] && R.cells[cols[j]][ra[ki]], D = defs[cols[j]], want = L != null ? L : D && D.v;
      if (L == null && cols[j] === 'posted') { src.books++; bk.push([t, ra[cols.lastIndexOf(t + '_id')], rb[j]]); continue; }
      if (L == null && /^(processed|isapproved|docaction)$/.test(cols[j])) { const s0 = stateOf(t, cols, rb); if (s0 && !/^(DR|IP|IN)$/.test(s0)) { src.state++; st.push({ t: t, c: cols[j], s: s0, v: rb[j] }); continue; } }
      L != null ? src.row++ : src.def++; if (want === undefined || !same(rb[j], want)) bad.push(t + '.' + cols[j] + ' wrote ' + rb[j] + ' legacy ' + want); } }); });
  ok('N4', "every value written is legacy's", judged ? !bad.length : null, (src.row + src.def - bad.length) + ' of ' + (src.row + src.def) + ' cells (from its row ' + src.row + ', from the DEFAULT ' + src.def + '; judged by N10: ' + src.state + ' by the document\'s state, ' + src.books + ' Posted)' + (bad.length ? ' BAD ' + bad.slice(0, 5).join('; ') : ''));
  // N10: documents by their state
  const docT = Object.keys(now).filter(t => now[t] && ['docstatus', 'processed'].every(c => now[t].columns.some(x => x.toLowerCase() === c))), D0 = { rows: 0, y: 0, tables: 0, off: [], filled: 0, ftab: 0 };
  docT.forEach(t => { const cs = now[t].columns.map(c => c.toLowerCase()), di = cs.indexOf('docstatus'), pi = cs.indexOf('processed'); let n = 0, f = 0; now[t].values.forEach((r, i) => { if (!/^(CO|CL|RE)$/.test(r[di])) return; n++; if (r[pi] === 'Y') D0.y++; else D0.off.push(t + ' ' + r[di] + '=' + r[pi]); if (snap[t].values[i][pi] === null) f++; }); D0.rows += n; if (n) D0.tables++; D0.filled += f; if (f) D0.ftab++; });
  ok('N10a', 'every completed, closed or reversed document reads Processed = Y', D0.rows && D0.filled ? D0.y === D0.rows : null, D0.y + ' of ' + D0.rows + ' documents in ' + D0.tables + ' of ' + docT.length + ' document tables; ' + D0.filled + ' of them in ' + D0.ftab + ' table had no value in the seed' + (D0.off.length ? ' NOT Y: ' + D0.off.slice(0, 6).join('; ') : ''));
  const grp = {}; let sGood = 0, sBad = [], sNo = []; st.forEach(x => { const O = (C.docs[x.t] ? (C.docs[x.t][x.s] || {})[x.c] : C.children[x.t] && C.children[x.t].states[x.s]) || null, ks = O && Object.keys(O), g = x.t + '.' + x.c + ' ' + x.s + ' -> ' + x.v; grp[g] = (grp[g] || 0) + 1; if (!ks) sNo.push(g); else if (ks.length === 1 && ks[0] === x.v) sGood++; else sBad.push(g + ' legacy ' + J(O)); });
  ok('N10b', "every state value written is what legacy's own completions hold", st.length && !sNo.length ? !sBad.length : sBad.length ? false : null, sGood + ' of ' + st.length + ' cells ' + J(grp) + (sNo.length ? ' NOT RECORDED ' + sNo[0] : '') + (sBad.length ? ' BAD ' + sBad.slice(0, 3).join('; ') : ''));
  const books = (t, id) => !!k.one('SELECT 1 AS x FROM fact_acct f JOIN ad_table a ON a.ad_table_id=f.ad_table_id WHERE lower(a.tablename)=? AND f.record_id=? LIMIT 1', [t, id]);
  // planted: a completed document with books whose Posted is NULL; a voided and a closed one with their lines
  const inv = k.one('SELECT i.c_invoice_id AS i FROM c_invoice i JOIN fact_acct f ON f.record_id=i.c_invoice_id JOIN ad_table a ON a.ad_table_id=f.ad_table_id WHERE a.tablename=\'C_Invoice\' AND i.ad_client_id=f.ad_client_id'), od = k.one("SELECT o.c_order_id AS i, o.docstatus AS s FROM c_order o WHERE o.docstatus='DR' AND EXISTS (SELECT 1 FROM c_orderline l WHERE l.c_order_id=o.c_order_id)");
  k.db.run('SAVEPOINT n10'); if (inv) k.db.run('UPDATE c_invoice SET posted=NULL WHERE c_invoice_id=' + inv.i); const vals = {};
  if (od) for (const s of ['VO', 'CL', 'CO']) { k.db.run("UPDATE c_order SET processed=NULL, docstatus='" + s + "' WHERE c_order_id=" + od.i); k.db.run('UPDATE c_orderline SET processed=NULL WHERE c_order_id=' + od.i); await quiet(() => live(k.db)); vals[s] = [k.one('SELECT processed AS p FROM c_order WHERE c_order_id=' + od.i).p, k.one('SELECT group_concat(DISTINCT COALESCE(processed,\'null\')) AS p FROM c_orderline WHERE c_order_id=' + od.i).p]; }
  const pp = inv && k.one('SELECT posted AS p FROM c_invoice WHERE c_invoice_id=' + inv.i).p; k.db.run('ROLLBACK TO n10'); k.db.run('RELEASE n10');
  const bBad = bk.filter(x => (books(x[0], x[1]) ? 'Y' : 'N') !== x[2]);
  ok('N10c', 'Posted written = the record has books in Fact_Acct', bk.length && inv ? !bBad.length && pp === 'Y' : null, (bk.length - bBad.length) + ' of ' + bk.length + ' cells (' + bk.filter(x => x[2] === 'Y').length + ' with books); planted invoice ' + (inv && inv.i) + ' with books -> ' + pp);
  ok('N10d', 'a voided document and the lines of a closed one are left NULL, a completed one is not', od ? J(vals) === J({ VO: [null, 'null'], CL: ['Y', 'null'], CO: ['Y', 'Y'] }) : null, 'order ' + (od && od.i) + ' [header, lines] ' + J(vals));
  ok('N5', 'no cell that held a value was changed', kept ? !changed.length : null, kept + ' cells compared, changed ' + changed.length + (changed.length ? ' ' + changed.slice(0, 5).join('; ') : ''));
  const r2 = await quiet(() => live(k.db)); ok('N6', 'a second start changes 0 cells', r2.defaults_added + r2.rows_from_legacy + r2.rows_from_default === 0, J(r2));
  // N7: each start-up path as shipped (its own database)
  const same0 = m => m.row === 0 && m.def === 0;
  const kn = measure((await quiet(() => Kernel.load())).q); ok('N7a', 'the kernel start (ws_kernel.js: web service, witnesses, bridge) ends clean', same0(kn), line(kn));
  // the web-service host starts its kernel itself: the database it serves is the one its own Kernel.load call returned
  let hostK = null; const load0 = Kernel.load; Kernel.load = async (...a) => (hostK = await load0(...a)); const srv = await quiet(() => require(path.join(ERP, 'ws_server.js')).start(0)); Kernel.load = load0; if (srv && srv.close) srv.close();
  if (hostK) { const ws = measure(hostK.q); ok('N7b', 'the web-service host start (ws_server.js start) ends clean', same0(ws), line(ws)); } else ok('N7b', 'the web-service host start', null, 'it loaded no kernel');
  const cli = await quiet(async () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'g11-')); Object.assign(process.env, { ERP_SNAPSHOT: 'off', DOOR_PLUGINS: 'off' }); const O = await require(path.join(ROOT, 'common/door/erp_cli.js')).boot({ oplog: path.join(dir, 'none.oplog') }); fs.rmSync(dir, { recursive: true, force: true });
    return measure(x => { const r = O.db.exec(x); return r.length ? r[0].values.map(v => { const o = {}; r[0].columns.forEach((c, n) => { o[c] = v[n]; }); return o; }) : []; }); });
  ok('N7e', 'the command line start (common/door/erp_cli.js) ends clean', same0(cli), line(cli));
  const nu = await quiet(() => nulls(k)), was = JSON.parse(/§G11_OLD (.*)/.exec(cp.execFileSync(process.execPath, [__filename], { encoding: 'utf8', env: Object.assign({}, process.env, { G11_OLD: '1', G11_BREAK: '' }), maxBuffer: 1 << 28 }))[1]), old = was.rows;
  old.forEach(x => say('§G11 N8 without the step: ' + J(x))); nu.forEach(x => say('§G11 N8 with it: ' + J(x)));
  ok('N8a', 'a record saved at run time holds no NULL in a NOT NULL column', nu.some(x => x.err) || !old.some(x => x.nul && x.nul.length) ? null : nu.every(x => !x.nul.length), nu.map(x => x.t + ' ' + (x.err || (x.of - x.nul.length) + ' of ' + x.of)).join(' · ') + ' (without the step: ' + old.map(x => x.t + ' ' + (x.err || x.nul.length + ' NULL')).join(' · ') + ')');
  const l0 = was.listed, l1 = listed(k); ok('N8b', "every constant DEFAULT of a NOT NULL column is in the write path's list (ad_ddl_default; IsActive is stamped by every write path)", l1.of ? l1.n === l1.of : null, l1.n + ' of ' + l1.of + ' (without the step ' + l0.n + ', short on ' + l0.tables + ' tables)' + (l1.miss.length ? ' MISSING ' + l1.miss.slice(0, 8).join('; ') : ''));
  let g; try { g = cp.execSync('git -C ' + J(ROOT) + ' diff --stat origin/main -- erp/patches/ad_seed.db.sql erp/patches/mfg.sql', { encoding: 'utf8' }).trim(); } catch (e) { g = null; } ok('N9', 'the hashed patches are not touched (Team base)', g === null ? null : g === '', g === null ? 'no origin/main here' : g || 'no difference to origin/main');
  if (process.env.G11_PAGE === '0') say('§G11 N7c not run (G11_PAGE=0)'); else await page(same0, after);
  say('§G11_VERDICT ' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE') + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + (BREAK ? ' break=' + BREAK + ' (FAIL expected)' : '')); process.exit(fail ? 1 : 0);
})().catch(e => { say('§G11_VERDICT FAIL harness ' + (e && e.stack || e)); process.exit(1); });
async function page(same0, kernel) {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.sql': 'text/plain' };
  const srv = require('http').createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.stat(f, (e, s) => { if (e || s.isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': s.size }); fs.createReadStream(f).pipe(r); }); });
  await new Promise(r => srv.listen(0, r)); const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright')), b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
  try {
    const pg = await b.newPage(), log = []; pg.on('console', m => log.push(m.text())); if (BREAK) await pg.route('**/ad_seed_equal_overlay.js*', async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace('API.notNull(db, opts)', 'API.notNull(db, {skip:' + J({ [BREAK]: 1 }) + '})') }); });
    await pg.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?lang=en_US', { waitUntil: 'load' }); await pg.waitForFunction(() => document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 90000 });
    log.filter(x => /^§(SEED_NOTNULL|IDEMPIERE boot)/.test(x)).forEach(x => say('§G11 page: ' + x));
    // the page's database, read whole and measured by the same function
    const bytes = await pg.evaluate(() => { const u = window.__idmpDb.export(); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); });
    const SQL = await require(process.env.SQLJS || (os.homedir() + '/bim-ootb/tests/node_modules/sql.js'))(), db = new SQL.Database(Buffer.from(bytes, 'base64')); db.create_function('trunc', v => v == null ? null : String(v).slice(0, 10) + ' 00:00:00'); const q = s => { const r = db.exec(s); return r.length ? r[0].values.map(v => { const o = {}; r[0].columns.forEach((c, i) => { o[c] = v[i]; }); return o; }) : []; };
    const m = measure(q); ok('N7c', 'the page start ends clean', same0(m), line(m) + (same0(m) ? '' : ' STILL NULL: ' + m.fill.slice(0, 12).join('; ')));
    const had = {}; kernel.left.forEach(x => { had[x.t + '.' + x.c] = x.n; }); say('§G11 page: left NULL beyond the kernel (rows only the page has): ' + (m.left.filter(x => x.n > (had[x.t + '.' + x.c] || 0)).map(x => x.t + '.' + x.c + ' +' + (x.n - (had[x.t + '.' + x.c] || 0))).join(', ') || 'none'));
    ['fact_acct', 'fact_acct_balance', 'ad_sysconfig'].forEach(t => { const r = q('SELECT COUNT(*) AS n, SUM(createdby IS NULL) AS z FROM ' + t + ' WHERE ad_client_id IN (0,11)')[0]; ok('N7d', 'the page holds CreatedBy on every ' + t + ' row of System and GardenWorld', r.n ? !r.z : null, (r.n - r.z) + ' of ' + r.n); });
  } finally { await b.close(); srv.close(); }
}
