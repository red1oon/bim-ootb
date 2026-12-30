// ⚠ DO NOT REMOVE — W-LEDGER-MEMORY: the signed ledger gives back the memory each commit takes, and a save or a read does not get slower as the ledger grows. READ THE LOG after every run: the §LMEM lines are the verdict, the exit code is not evidence.
// THE ISSUES this proves or disproves (specs: bim-compiler build/erp/logs_s11/mem_SPEC.md, mc_SPEC.md):
//   M1 wasm memory grows with every signed commit (the bound texts of each hydrate and the replaced sidecars were never freed) · M2 giving memory back changed a recorded row
//   M3 a session of many commits that write process instance and print format rows, with a window opened after each, runs out of memory.
//   M4 a save, the reads a window makes and the change audit after a save each work through the whole ledger again, so a click waits longer the longer the day.
// LMEM_BREAK=M1 | M3 | M4 serves the pages the OLD holding (the releases and the kept state undone in the text) -> that row must FAIL; LMEM_BREAK=M2 changes one stored character before the compare -> M2 must FAIL.
// LMEM_BASE=<dir> (a git archive of the unfixed code) makes M2 compare with that code itself; without it, with the old holding restored by text. LMEM_ONLY=M1,M2,M3,M4 picks rows. INCONCLUSIVE when nothing was judged.
// Run: ~/.cache/bim_bridge/browser_slot.sh node erp/tests/witness_ledger_memory.js 2>&1 | tee <log>
// PROVES: erp/ledger_core.js _setSide _closeRetired _runTask _tipShadowOn _modelQuery _catchUp _markSync, erp/kernel_ops.js freeBound replayRowsInto commitGroup readOpsRecordsAfter, erp/crud_core.js crudOps listTip changeLogAll
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), nodeCrypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..'), BREAK = process.env.LMEM_BREAK || '', ONLY = (process.env.LMEM_ONLY || 'M1,M2,M3,M4').split(','), BASE = process.env.LMEM_BASE || '';
const ROWS = 40, N1 = Number(process.env.LMEM_N1) || 200, N3 = Number(process.env.LMEM_N3) || 148, N2 = 30, BOUND1 = 64, BOUND3 = 64, N4 = [10, 100, 200], BOUND4 = { save: 150, reads: 1200, audit: 150 };   // MB. The page starts at 16; released, 200 commits end at 19.3; the old holding passes 64 before commit 40 (mem_probe_before_commits.log)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.sql': 'text/plain' };
let pass = 0, fail = 0, inc = 0;
const ok = (id, name, c, d) => { console.log('§LMEM ' + id + ' ' + (c === null ? 'INCONCLUSIVE' : c ? 'PASS' : 'FAIL') + ' ' + name + ' | ' + d); c === null ? inc++ : c ? pass++ : fail++; };
// the old holding: each release undone by text; a text that is not found exactly once cannot be undone (undone=false -> INCONCLUSIVE)
const UNDO = { 'kernel_ops.js': [["typeof st.freemem === 'function') st.freemem();", "typeof st.freemem === 'function') { /* old holding */ }"]],
  'ledger_core.js': [['try { d.close(); }', 'try { /* old holding */ }'], ['if (!ok()) return Promise.resolve(null);', 'return Promise.resolve(null);']],
  'crud_core.js': [['db.__crudOps = now ? { at: now, ops: ops } : null;', 'db.__crudOps = null;']] };
const undoOf = f => { let t = fs.readFileSync(path.join(ROOT, 'erp', f), 'utf8'); for (const u of UNDO[f]) { if (t.split(u[0]).length !== 2) return null; t = t.replace(u[0], u[1]); } return t; };
const canUndo = Object.keys(UNDO).every(f => undoOf(f) !== null);
const LEDGER_PAGE = '<!doctype html><meta charset="utf-8"><script src="lib/sql-wasm-fts5.js"></script><script src="crud_core.js"></script><script src="kernel_ops.js"></script><script src="erp_signer.js"></script><script src="ledger_core.js"></script>';
function serve(root, old) {
  const s = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, p), n = path.basename(p);
    if (p === '/erp/__ledger.html' || p === '/erp/__blank.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(n === '__blank.html' ? '<!doctype html>' : LEDGER_PAGE); return; }
    if (old && UNDO[n] && path.dirname(p) === '/erp') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); r.end(undoOf(n)); return; }
    fs.stat(f, (e, st) => { if (e || st.isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': st.size }); fs.createReadStream(f).pipe(r); }); });
  return new Promise(res => s.listen(0, '127.0.0.1', () => res({ s, base: 'http://localhost:' + s.address().port })));
}
const MB = b => (b / 1048576).toFixed(1);

// one ERP page, n commits; ops(i) is built IN the page from the plan name; open = a window of the menu after each commit
async function session(b, id, old, n, bound) {
  const srv = await serve(ROOT, old), cx = await b.newContext({ viewport: { width: 1400, height: 900 } }), pg = await cx.newPage(), errs = [], marks = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.dismiss().catch(() => {})); pg.on('console', m => { if (/out of memory/i.test(m.text())) errs.push(m.text().slice(0, 160)); });
  try {
    await pg.goto(srv.base + '/erp/idempiere.html?login=GardenAdmin&window=232', { waitUntil: 'load', timeout: 180000 });
    await pg.waitForFunction(() => window.IdmpGridTab && window.__crud && window.SQL && document.querySelector('#idmp-toolbar button[data-tb="new"]'), null, { timeout: 180000 }); await pg.waitForTimeout(2500);
    const cdp = await cx.newCDPSession(pg), leaves = await pg.evaluate(() => Array.from(document.querySelectorAll('#idmp-tree .idmp-row.leaf[data-menu-id]')).map(e => e.getAttribute('data-menu-id')));
    const mark = async at => { const s = await pg.evaluate(() => ({ wasm: window.SQL.HEAPU8.length, ops: window.__crud.kernelDb().exec('SELECT COUNT(*) FROM kernel_ops')[0].values[0][0] })), g = await cdp.send('Runtime.getHeapUsage').catch(() => ({}));
      marks.push(Object.assign({ at }, s)); console.log('§LMEM_COST ' + id + (old ? ' (old holding)' : '') + ' commits=' + at + ' ops=' + s.ops + ' wasmMB=' + MB(s.wasm) + ' heapMB=' + MB(g.usedSize || 0) + ' buffersMB=' + MB(g.backingStorageSize || 0)); return s; };
    const s0 = await mark(0); let done = 0, written = 0, opened = 0;
    for (let i = 1; i <= n; i++) {
      const r = await pg.evaluate(([id, i, rows]) => new Promise(res => {
        const std = { actor: window.APP.actor, clientId: window.APP.clientId, orgId: 0 }, ops = [], add = (t, f) => ops.push({ op_type: 'CRUD_CREATE', table: t, id: null, fields: f, cas: null, stdDefaults: std });
        const items = n => { for (let k = 0; k < n; k++) add('ad_printformatitem', { name: 'LMEM ' + i + '-' + k, printname: 'Column ' + k, seqno: k * 10, isactive: 'Y', ad_printformat_id: 100 }); };
        if (id === 'M1') items(rows); else { add('ad_pinstance', { ad_process_id: 110, record_id: i, isprocessing: 'N' }); for (let k = 0; k < 3; k++) add('ad_pinstance_para', { seqno: k * 10, parametername: 'P' + k, p_string: 'value ' + i }); if (i % 10 === 1) items(rows); }   // M3: a report run each, and a new format for each tenth
        window.__crud.applyOpGroup(ops, x => res({ ok: !!(x && x.committed && x.verifyOk), n: ops.length, why: x && x.reason }));
      }), [id, i, ROWS]).catch(e => ({ ok: false, why: e.message }));
      if (!r.ok) { errs.push('commit ' + i + ' ' + r.why); break; } done++; written += r.n;
      if (id === 'M3') { opened += await pg.evaluate(m => { const x = Array.from(document.querySelectorAll('#idmp-wintabs .idmp-wintab .x')); x.slice(0, -1).forEach(e => e.click()); const l = document.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + m + '"]'); if (l) l.click(); return l ? 1 : 0; }, leaves[i % leaves.length]); await pg.waitForTimeout(300); }
      if (i % Math.ceil(n / 4) === 0 || i === n) { const s = await mark(i); if (old && s.wasm > 4 * bound * 1048576) break; }   // the old holding is proven well before the tab dies
    }
    const last = marks[marks.length - 1], v = errs.length ? null : await pg.evaluate(async () => { const v = await window.KernelOps.verifyChain(window.__crud.kernelDb()); return { ok: v.ok, len: v.len }; });
    const why = 'commits ' + done + ' of ' + n + ', rows ' + written + ', ops ' + s0.ops + ' -> ' + last.ops + (id === 'M3' ? ', windows opened ' + opened : '') + '; wasm ' + MB(s0.wasm) + ' -> ' + MB(last.wasm) + ' MB, bound ' + bound + '; ledger verifier ' + JSON.stringify(v) + (errs.length ? ' errors=' + errs.slice(0, 3).join(' | ') : '');
    const judged = done > 0 && last.ops >= s0.ops + written && (id !== 'M3' || opened > 0);
    return { judged, good: last.wasm <= bound * 1048576 && !errs.length && done === n && !!(v && v.ok), errs, why };
  } finally { await cx.close(); srv.s.close(); }
}

// M4: the ledger grows by commits of ROWS rows; at each mark the same work is timed: a save of one changed value, the reads of an unwritten table (what a window asks for by the hundred), the change audit that follows a save
async function timing(b, old) {
  const srv = await serve(ROOT, old), cx = await b.newContext({ viewport: { width: 1400, height: 900 } }), pg = await cx.newPage(), errs = [], out = []; let audit = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.dismiss().catch(() => {})); pg.on('console', m => { const x = /§ADMIN3-CHANGEAUDIT rebuilt rows=(\d+).* ms=(\d+)/.exec(m.text()); if (x) audit.push(Number(x[2])); });
  const mid = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  try {
    await pg.goto(srv.base + '/erp/idempiere.html?login=GardenAdmin&window=232', { waitUntil: 'load', timeout: 180000 });
    await pg.waitForFunction(() => window.IdmpGridTab && window.__crud && window.__tipRead && document.querySelector('#idmp-toolbar button[data-tb="new"]'), null, { timeout: 180000 }); await pg.waitForTimeout(2500);
    let done = 0;
    for (const at of N4) {
      while (done < at) { done++; const r = await pg.evaluate(([i, rows]) => new Promise(res => { const std = { actor: window.APP.actor, clientId: window.APP.clientId, orgId: 0 }, ops = []; for (let k = 0; k < rows; k++) ops.push(k % 4 === 3 ? { op_type: 'CRUD_UPDATE', table: 'ad_user', id: 101, changes: { description: { old: null, new: 'LMEM ' + i + '-' + k } }, actor: window.APP.actor } : { op_type: 'CRUD_CREATE', table: 'ad_printformatitem', id: null, fields: { name: 'LMEM ' + i + '-' + k, seqno: k, isactive: 'Y', ad_printformat_id: 100 }, cas: null, stdDefaults: std }); window.__crud.applyOpGroup(ops, res); }), [done, ROWS]); if (!r.committed) { errs.push('commit ' + done + ' ' + r.reason); return { out, errs }; } }
      await pg.waitForTimeout(old ? 6000 : 1500); audit = []; const save = [];
      for (let k = 0; k < 5; k++) { save.push(await pg.evaluate(k => new Promise(res => { const t = performance.now(); window.__crud.applyOpGroup([{ op_type: 'CRUD_UPDATE', table: 'ad_user', id: 101, changes: { description: { old: null, new: 'timed ' + k } }, actor: window.APP.actor }], () => res(performance.now() - t)); }), k)); const n = audit.length; for (let w = 0; w < 300 && audit.length === n; w++) await pg.waitForTimeout(100); }
      const reads = await pg.evaluate(() => { const t = performance.now(); let n = 0; for (let k = 0; k < 100; k++) n += window.__tipRead.rows('SELECT name FROM ad_role WHERE ad_role_id=102').length; return { ms: performance.now() - t, n }; }), ops = await pg.evaluate(() => window.__crud.kernelDb().exec('SELECT COUNT(*) FROM kernel_ops')[0].values[0][0]);
      const m = { commits: at, ops, save: Math.round(mid(save)), reads: Math.round(reads.ms), audit: audit.length ? mid(audit) : null, n: reads.n }; out.push(m); console.log('§LMEM_TIME M4' + (old ? ' (old holding)' : '') + ' commits=' + at + ' ops=' + ops + ' save_ms=' + m.save + ' reads100_ms=' + m.reads + ' audit_ms=' + m.audit);
      if (old && (m.save > 2 * BOUND4.save || m.reads > 2 * BOUND4.reads || m.audit > 2 * BOUND4.audit)) break;
    }
    return { out, errs };
  } finally { await cx.close(); srv.s.close(); }
}

// M2: the same commits with a pinned clock, ids and key; signatures are random by nature (ECDSA), so the second run is handed the first run's signature for the same message, and only for the same one
async function replay(b, root, old, jwk, sigs) {
  const srv = await serve(root, old), cx = await b.newContext(), pg = await cx.newPage();
  try {
    await pg.goto(srv.base + '/erp/__blank.html');
    await pg.evaluate(async jwk => { const alg = { name: 'ECDSA', namedCurve: 'P-256' }, pub = Object.assign({}, jwk); delete pub.d; pub.key_ops = ['verify']; const pair = { privateKey: await crypto.subtle.importKey('jwk', jwk, alg, false, ['sign']), publicKey: await crypto.subtle.importKey('jwk', pub, alg, true, ['verify']) };
      await new Promise((r, j) => { const q = indexedDB.open('bim_erp_signer', 1); q.onupgradeneeded = () => q.result.createObjectStore('keys'); q.onsuccess = () => { const t = q.result.transaction('keys', 'readwrite'); t.objectStore('keys').put(pair, 'edge'); t.oncomplete = () => { q.result.close(); r(); }; t.onerror = j; }; q.onerror = j; }); }, jwk);
    await pg.goto(srv.base + '/erp/__ledger.html', { waitUntil: 'load' });
    return await pg.evaluate(async ([sigs, N, ROWS]) => {
      let t = 1766600000000, u = 0; Date.now = () => t;   // the clock stands still within a commit: how often the code looks at it is not recorded
      crypto.randomUUID = () => '00000000-0000-4000-8000-' + String(++u).padStart(12, '0');
      const made = {}, real = crypto.subtle.sign.bind(crypto.subtle), hex = x => Array.from(new Uint8Array(x)).map(c => c.toString(16).padStart(2, '0')).join(''); let reused = 0;
      crypto.subtle.sign = async (a, k, m) => { const key = new TextDecoder().decode(m); if (sigs && sigs[key]) { reused++; return new Uint8Array(sigs[key].match(/../g).map(h => parseInt(h, 16))).buffer; } const s = await real(a, k, m); made[key] = hex(s); return s; };
      const SQL = await initSqlJs({ locateFile: () => 'lib/sql-wasm-fts5.wasm' }), K = window.KernelOps, base = new SQL.Database(); base.run('CREATE TABLE ad_note(ad_note_id INTEGER PRIMARY KEY, textmsg TEXT, amt NUMERIC)');
      await window.ErpSigner.installSigner(K, { dbName: 'bim_erp_signer' }); K.setContentSigning(true);
      const LC = window.LedgerCore.create({ global: window, core: window.CrudCore, kernel: () => K, withBundle: cb => cb(base), initSql: () => Promise.resolve(SQL), signer: () => window.ErpSigner, hooks: {} });
      const reads = [];
      for (let i = 1; i <= N; i++) { const ops = []; for (let k = 0; k < ROWS; k++) { const prev = -(1 + (i - 2) * ROWS + k); ops.push(i > 1 && k % 10 === 1 ? { op_type: 'CRUD_UPDATE', table: 'ad_note', id: prev, changes: { textmsg: { old: null, new: 'edit ' + i + ' é 漢 \u{1F600}' } } } : i > 1 && k === 7 ? { op_type: 'CRUD_DELETE', table: 'ad_note', id: prev } : { op_type: 'CRUD_CREATE', table: 'ad_note', id: null, fields: { textmsg: k % 5 ? 'row ' + i + '-' + k + ' "q" \'s\'' : null, amt: k / 3 } }); }
        t += 1000; const r = await new Promise(res => LC.applyOpGroup(ops, res)); if (!r.committed || !r.verifyOk) return { err: 'commit ' + i + ' ' + JSON.stringify(r) };
        if (i % 10 === 0) reads.push(LC.withTipQuery(q => q('SELECT COUNT(*) AS n, SUM(LENGTH(textmsg)) AS l, SUM(amt) AS a FROM ad_note WHERE amt >= ?', [0]))[0]); }
      const K2 = K.create(); await window.ErpSigner.installSigner(K2, { dbName: 'bim_erp_signer' }); K2.setContentSigning(true);   // a second tab: its own ledger over the same store
      const L2 = window.LedgerCore.create({ global: window, core: window.CrudCore, kernel: () => K2, withBundle: cb => cb(base), initSql: () => Promise.resolve(SQL), signer: () => window.ErpSigner, hooks: {} }), one = (L, n) => new Promise(res => { t += 1000; L.applyOpGroup([{ op_type: 'CRUD_CREATE', table: 'ad_note', id: null, fields: { textmsg: n, amt: 1 } }], res); });
      for (let i = 0; i < 6; i++) { const r = await one(i % 2 ? L2 : LC, 'tab ' + i); if (!r.committed || !r.verifyOk) return { err: 'two tabs ' + i + ' ' + JSON.stringify(r) }; }
      t += 1000; await K.commitGroup(LC.SIDE, [{ op_type: 'CRUD_CREATE', params: { table: 'ad_note', fields: { textmsg: 'never stored', amt: 1 } } }], {}); await one(LC, 'after a change that was not stored');
      const undone = K.undoOp(LC.SIDE); await LC.sidePersist(K, LC.SIDE, [undone.id]); await one(L2, 'after the undo, other tab'); await one(LC, 'after the undo');
      const stored = await K.readAllOpsRecords(LC.IDB, LC.OPS_STORE), v = await new Promise(res => LC.withFreshSide(K, (d, done) => K.verifyChain(d).then(x => { done(); res({ ok: x.ok, len: x.len }); })));
      return { stored, side: K.allRowsPlain(LC.SIDE), v, reads, made, reused, wasm: SQL.HEAPU8.length };
    }, [sigs, N2, ROWS]);
  } finally { await cx.close(); srv.s.close(); }
}

(async () => {
  const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright')), b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
  console.log('§LMEM start rows=' + ONLY + ' break=' + (BREAK || 'none') + ' old holding can be restored=' + canUndo + ' M2 compares with ' + (BASE || 'the old holding restored by text'));
  try {
    for (const [id, name, n, bound] of [['M1', 'wasm memory stays under its bound over signed commits of ' + ROWS + ' rows', N1, BOUND1], ['M3', 'many commits of process instances and formats, a window opened after each, do not run out of memory', N3, BOUND3]]) {
      if (ONLY.indexOf(id) < 0) continue; const old = BREAK === id; if (old && !canUndo) { ok(id, name, null, 'the text to undo was not found'); continue; }
      const r = await session(b, id, old, n, bound); ok(id, name, r.judged ? r.good : (r.errs.length ? false : null), r.why);
    }
    if (ONLY.indexOf('M4') >= 0) { const name = 'the time of a save, of 100 reads and of the change audit does not grow with the ledger'; if (BREAK === 'M4' && !canUndo) ok('M4', name, null, 'the text to undo was not found'); else {
      const r = await timing(b, BREAK === 'M4'), z = r.out[r.out.length - 1], judged = !!z && r.out.length > 1 && z.n === 100 && r.out.every(m => m.audit != null);
      ok('M4', name, judged ? !r.errs.length && r.out.length === N4.length && z.save <= BOUND4.save && z.reads <= BOUND4.reads && z.audit <= BOUND4.audit : r.errs.length ? false : null, r.out.map(m => m.ops + ' ops: save ' + m.save + ', reads ' + m.reads + ', audit ' + m.audit).join(' | ') + ' ms; bounds ' + JSON.stringify(BOUND4) + (r.errs.length ? ' errors=' + r.errs.slice(0, 3).join(' | ') : '')); } }
    if (ONLY.indexOf('M2') >= 0) { const name = 'every recorded column of every row equals the unfixed holding\'s for the same commits, and the ledger\'s verifier says ok';
      if (!BASE && !canUndo) ok('M2', name, null, 'the text to undo was not found'); else {
        const jwk = nodeCrypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' }); jwk.key_ops = ['sign']; jwk.ext = true;
        const was = await replay(b, BASE || ROOT, !BASE, jwk, null), now = was.err ? {} : await replay(b, ROOT, false, jwk, was.made);
        if (was.err || now.err) ok('M2', name, false, 'before: ' + (was.err || 'ok') + ' after: ' + (now.err || 'not run')); else {
          if (BREAK === 'M2') now.stored[6].parameters = now.stored[6].parameters.replace(/.$/, ' ');   // the closing brace of one stored row: always there, so the break always breaks
          const J = JSON.stringify, cols = Object.keys(was.stored[0] || {}), diff = []; for (let i = 0; i < Math.max(was.stored.length, now.stored.length); i++) cols.forEach(c => { const x = J((was.stored[i] || {})[c]), y = J((now.stored[i] || {})[c]); if (x !== y) diff.push('row ' + i + ' ' + c); });
          const good = !diff.length && was.stored.length === now.stored.length && J(was.side) === J(now.side) && J(was.reads) === J(now.reads) && was.v.ok && now.v.ok;
          ok('M2', name, was.stored.length && now.reused ? good : null, 'stored rows ' + was.stored.length + ' and ' + now.stored.length + ', columns ' + cols.length + ' (' + cols.join(',') + '), different cells ' + diff.length + (diff.length ? ' first: ' + diff.slice(0, 3).join('; ') : '') + '; signed ' + now.stored.filter(r => r.sig).length + ', same message signed again ' + now.reused + '; replayed sidecar equal ' + (J(was.side) === J(now.side)) + '; tip reads equal ' + (J(was.reads) === J(now.reads)) + ' ' + J(now.reads[now.reads.length - 1]) + '; verifier ' + J(was.v) + ' and ' + J(now.v) + '; wasm ' + MB(was.wasm) + ' and ' + MB(now.wasm) + ' MB');
        } } }
  } finally { await b.close(); }
  console.log('§LMEM_VERDICT ' + (fail ? 'FAIL' : inc || !pass ? 'INCONCLUSIVE' : 'PASS') + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc); process.exit(fail || inc ? 1 : 0);
})().catch(e => { console.log('§LMEM_VERDICT FAIL error ' + (e && e.stack || e)); process.exit(1); });
