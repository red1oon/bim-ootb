// ⚠ DO NOT REMOVE — W-LEDGER-CORE (bim-compiler prompts/MOBILE_PERF.md WO-36 A: the signed-ledger funnel moved out of erp/crud_overlay.js into the DOM-free erp/ledger_core.js). READ THE LOG after every
//   run: the §W-LEDGER-CORE lines are the verdict; the exit code is not evidence. Real ERP page + real viewer page, headless Chromium, SOFTWARE rendering only (--disable-gpu), never headed.
// THE ISSUES this proves or disproves:
//   L1 SAME-LEDGER  ONE scripted ERP session (a Request created through the form, then its status edited through the form; a Standard group created, edited, a Resolution created and deleted) is run on
//                   a scratch copy of origin/main (WLC_MAIN=<dir>, made with `git archive origin/main`) and on this tree. The two ledgers must be equal op for op: same ids, op types, tables, parameters,
//                   group boundaries. Fields random BY DESIGN are excluded and listed in the log (EXCLUDED below). ONE stated exception: the History row legacy writes for a changed Request
//                   (RequestEventHandler.java :109-219, WO-36 C): one added CRUD_CREATE r_requestaction + the Current Info columns on that r_request update - and nothing else.
//   L2 CHAIN        verifyChain ok on both ledgers (read back from the IndexedDB `ops` store into a fresh db).
//   L3 TAMPER       a row altered after the fact is refused: verifyChain on the altered copy says FAIL (and the door verifier common/door/ledger_sign.js agrees).
//   L4 VIEWER-LOG   the viewer's own building op-log verifies the same (verdict + length) before and after the ledger module is loaded and commits in that page (KernelOps.create(): its own signer); and
//                   the global KernelOps still has NO signer afterwards. RED: the device signer installed on the global KernelOps breaks that log's verification (the defect the second instance prevents).
//   L5 RACE         two pages commit at the same time: every op lands, the chain verifies, nothing lost. RED: the commit lock removed -> the same judge must FAIL.
// Run: node erp/tests/witness_ledger_core.js > erp/tests/witness_ledger_core.log   (WLC_MAIN=/path/to/origin-main-copy; WLC_PART=l1|l45|all)
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const HERE = path.join(__dirname, '..', '..'), MAIN = process.env.WLC_MAIN || '', PART = process.env.WLC_PART || 'all';
const OUT = process.env.WLC_OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'wlc-')); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.sql': 'text/plain', '.bin': 'application/octet-stream' };
const say = s => console.log(s), sleep = ms => new Promise(r => setTimeout(r, ms));
const checks = [], reds = [];
const check = (n, ok, why) => { checks.push([n, !!ok]); say('§W-LEDGER-CORE-CHECK ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + (why ? ' - ' + why : '')); };
const red = (n, fired, why) => { reds.push([n, !!fired]); say('§W-LEDGER-CORE-RED ' + n + ' ' + (fired ? 'FIRED (the judge said FAIL, as it must)' : 'NOT-FIRED') + (why ? ' - ' + why : '')); };
function serve(root) { const s = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(root, p), (e, buf) => { if (e) { res.writeHead(404); res.end('404 ' + p); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(buf); }); }); return new Promise(r => s.listen(0, '127.0.0.1', () => r({ s, base: 'http://127.0.0.1:' + s.address().port }))); }
// fields random by design (never compared): the wall clock, the minted ids, the device key and everything derived from them
const EXCLUDED = ['op_uuid', 'timestamp', 'prev_hash', 'op_hash', 'sig', 'gid', 'parameters.signed_by', 'any string shaped like a UUID or a "YYYY-MM-DD hh:mm:ss" stamp inside parameters', 'user_tag'];
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, STAMP = /\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(\.\d+)?Z?/g;
function norm(row) { let p = row.parameters; try { const o = JSON.parse(p); delete o.signed_by; p = JSON.stringify(o, (k, v) => v); } catch (e) { /* keep text */ } p = p.replace(UUID, '<uuid>').replace(STAMP, '<ts>'); return { id: row.id, op_type: row.op_type, input_guids: row.input_guids, output_guid: row.output_guid, undone: row.undone, branch_id: row.branch_id, grouped: row.gid != null, parameters: p }; }
// group boundaries: a row's group = the run of consecutive rows sharing one gid; compare the SIZE sequence
function groups(rows) { const out = []; let last = null; rows.forEach(r => { const g = r.gid == null ? null : r.gid; if (g != null && g === last) out[out.length - 1]++; else out.push(1); last = g; }); return out; }

async function openWin(page, base, wid) { await page.goto('about:blank'); await page.goto(base + '/erp/idempiere.html?login=GardenAdmin&window=' + wid, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab && window.__crud, null, { timeout: 90000 }); await sleep(1200); }
const nOps = page => page.evaluate(() => { const db = window.__crud.kernelDb(); return db ? db.exec('SELECT COUNT(*) FROM kernel_ops')[0].values[0][0] : -1; });
async function waitOps(page, n, ms) { for (let i = 0; i < (ms || 20000) / 200; i++) { if ((await nOps(page)) >= n) return true; await sleep(200); } return false; }
const setFld = (page, col, val) => page.evaluate(([c, v]) => { const e = document.querySelector('#idmp-inline-mount select[data-col="' + c + '"], #idmp-inline-mount input[data-col="' + c + '"], #idmp-inline-mount textarea[data-col="' + c + '"]'); if (!e) return false; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [col, String(val)]);
const dumpOps = page => page.evaluate(async () => { const idb = await new Promise(r => { const q = indexedDB.open('glassbowl_kernel_ops', 2); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); const rows = await window.KernelOps.readAllOpsRecords(idb, 'ops'); idb.close(); return rows; });
const verifyRows = (page, rows) => page.evaluate(async rows => { const SQL = window.APP && APP._SQL ? APP._SQL : await window.initSqlJs({ locateFile: f => 'sqljs/' + f }); const db = new SQL.Database(); window.KernelOps.ensureTable(db); window.KernelOps.replayRowsInto(db, rows); const v = await window.KernelOps.verifyChain(db); return { ok: !!v.ok, why: v.why || null, len: v.len }; }, rows);

// ONE scripted ERP session, run unchanged on both trees
async function session(base, tag) {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--disable-gpu-compositing'] });
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }), page = await ctx.newPage(), logs = [];
  page.on('console', m => logs.push(m.text())); page.on('pageerror', e => logs.push('PAGEERR ' + e.message)); page.on('dialog', d => d.dismiss().catch(() => {}));
  await openWin(page, base, 232);
  const seed = await page.evaluate(() => window.__crud.withModelTrx(q => { const t = q('SELECT t.r_requesttype_id AS t, t.r_statuscategory_id AS c FROM r_requesttype t WHERE t.isactive=\'Y\' ORDER BY t.r_requesttype_id LIMIT 1', [])[0]; const st = q('SELECT r_status_id AS s, isopen, isclosed FROM r_status WHERE r_statuscategory_id=? AND isactive=\'Y\' ORDER BY seqno, r_status_id', [t.c]); return { type: t.t, cat: t.c, statuses: st }; }));
  say('§WLC_SESSION ' + tag + ' seed type=' + seed.type + ' category=' + seed.cat + ' statuses=' + JSON.stringify(seed.statuses.map(s => s.s)));
  // 1 a Request created through the form (the real Save), 2 its status edited through the form
  let n0 = await nOps(page);
  await page.click('#idmp-toolbar button[data-tb="new"]'); await page.waitForSelector('#idmp-inline-mount .cfrow', { timeout: 20000 }); await sleep(800);
  say('§WLC_SESSION ' + tag + ' form set summary=' + await setFld(page, 'summary', 'WLC request one') + ' type=' + await setFld(page, 'r_requesttype_id', seed.type) + ' status=' + await setFld(page, 'r_status_id', seed.statuses[0].s));
  await sleep(500); await page.evaluate(() => document.querySelector('#idmp-inline-mount .ic-vb[data-v="save"]').click());
  const created = await waitOps(page, n0 + 1, 30000); await sleep(1500);
  const rid = await page.evaluate(() => { const s = window.IdmpGridTab.snapshot(); return s.currentKey; });
  say('§WLC_SESSION ' + tag + ' request created ok=' + created + ' id=' + rid);
  n0 = await nOps(page);
  const second = seed.statuses.find(s => String(s.s) !== String(seed.statuses[0].s)) || seed.statuses[0];
  // the status edit goes through the ERP's own commit funnel (applyOp: afterSave model rules run, as on a form save); the FORM edit is judged separately below (it is refused on origin/main)
  const edited = await page.evaluate(async ([rid, to]) => {
    const A = window.__crud, cur = A.withModelTrx(q => q('SELECT r_status_id AS s FROM r_request WHERE r_request_id=?', [rid])[0]);
    const w = new Promise(r => { const h = ev => { window.removeEventListener('overlay:committed', h); r(ev.detail); }; window.addEventListener('overlay:committed', h); setTimeout(() => { window.removeEventListener('overlay:committed', h); r(null); }, 20000); });
    A.applyOp({ key: 'r_request', table: 'r_request', verb: 'update', op_type: 'CRUD_UPDATE', id: rid, changes: { r_status_id: { old: cur.s, new: to } }, actor: window.APP.actor, ownerGated: false });
    return !!(await w);
  }, [Number(rid), second.s]);
  await sleep(1500);
  say('§WLC_SESSION ' + tag + ' status edit saved ok=' + edited + ' ops=' + ((await nOps(page)) - n0));
  // 3 create / update / delete on two more tables (the ERP's own commit funnel, applyOp)
  const created2 = await page.evaluate(async () => {
    const A = window.__crud, ids = {}, waitCommit = () => new Promise(r => { const h = ev => { window.removeEventListener('overlay:committed', h); r(ev.detail); }; window.addEventListener('overlay:committed', h); setTimeout(() => { window.removeEventListener('overlay:committed', h); r(null); }, 20000); });
    const std = { actor: window.APP.actor, clientId: window.APP.clientId, orgId: 0 };
    let w = waitCommit(); A.applyOp({ key: 'r_group', table: 'r_group', verb: 'create', op_type: 'CRUD_CREATE', fields: { name: 'WLC group', description: 'one' }, cas: null, stdDefaults: std, ownerGated: false }); let d = await w; ids.group = d && d.createdId;
    w = waitCommit(); A.applyOp({ key: 'r_group', table: 'r_group', verb: 'update', op_type: 'CRUD_UPDATE', id: ids.group, changes: { description: { old: 'one', new: 'two' } }, actor: window.APP.actor, ownerGated: false }); await w;
    w = waitCommit(); A.applyOp({ key: 'r_resolution', table: 'r_resolution', verb: 'create', op_type: 'CRUD_CREATE', fields: { name: 'WLC resolution' }, cas: null, stdDefaults: std, ownerGated: false }); d = await w; ids.res = d && d.createdId;
    w = waitCommit(); A.applyOp({ key: 'r_resolution', table: 'r_resolution', verb: 'delete', op_type: 'CRUD_DELETE', id: ids.res, ownerGated: false, actor: window.APP.actor }); await w;
    return ids;
  });
  say('§WLC_SESSION ' + tag + ' direct ops ' + JSON.stringify(created2));
  await sleep(800);
  const rows = await dumpOps(page); fs.writeFileSync(path.join(OUT, tag + '_ledger.json'), JSON.stringify(rows));
  const v = await verifyRows(page, rows);
  const bad = rows.map(r => Object.assign({}, r)), kx = Math.max(0, bad.length - 2); bad[kx].parameters = bad[kx].parameters.replace(/\{/, '{"x_tamper":1,');
  const tamper = { intact: v, altered: await verifyRows(page, bad), row: bad[kx].id };
  // the form edit of the same Request (status back to the first one): origin/main refuses it (the key never reached beforeSave), the branch commits it with ONE History row
  const h0 = await page.evaluate(() => window.__crud.withModelTrx(q => q('SELECT COUNT(*) AS n FROM r_requestaction', [])[0].n)); n0 = await nOps(page);
  await setFld(page, 'r_status_id', seed.statuses[0].s); await sleep(500);
  await page.evaluate(() => { const t = document.querySelector('#idmp-toolbar button[data-tb="save"]'); const v = document.querySelector('#idmp-inline-mount .ic-vb[data-v="save"]'); (t && !t.disabled ? t : v).click(); });
  const formSaved = await waitOps(page, n0 + 1, 15000); await sleep(1500);
  const h1 = await page.evaluate(() => window.__crud.withModelTrx(q => q('SELECT COUNT(*) AS n FROM r_requestaction', [])[0].n));
  const form = { saved: formSaved, history: h1 - h0 };
  say('§WLC_SESSION ' + tag + ' FORM status edit saved=' + formSaved + ' history_rows_added=' + form.history);
  fs.writeFileSync(path.join(OUT, tag + '_console.log'), logs.join('\n'));
  const errs = logs.filter(l => /PAGEERR/.test(l));
  say('§WLC_SESSION ' + tag + ' ledger rows=' + rows.length + ' types=' + JSON.stringify(rows.map(r => r.op_type + ':' + ((() => { try { return JSON.parse(r.parameters).table; } catch (e) { return '?'; } })())).join(',')) + ' verify=' + JSON.stringify(v) + ' pageerrors=' + errs.length + (errs.length ? ' ' + errs.slice(0, 2).join(' | ') : ''));
  await b.close();
  return { rows, v, tamper, form, ok: created && edited && created2.group != null && created2.res != null, errs };
}

(async () => {
  say('§W-LEDGER-CORE start part=' + PART + ' excluded_fields=' + JSON.stringify(EXCLUDED));
  const A = await serve(HERE);
  if (PART === 'all' || PART === 'l1') {
    if (!MAIN || !fs.existsSync(path.join(MAIN, 'erp', 'idempiere.html'))) { check('L1-SAME-LEDGER', false, 'WLC_MAIN (a git archive of origin/main) missing - INCONCLUSIVE, not a pass'); }
    else {
      const M = await serve(MAIN);
      const rb = await session(A.base, 'branch'), rm = await session(M.base, 'main');
      check('L1-session-ran', rb.ok && rm.ok && rb.rows.length > 0 && rm.rows.length > 0, 'branch ops=' + rb.rows.length + ' main ops=' + rm.rows.length + ' (a session that wrote nothing would be VACUOUS)');
      // the History exception, named: ops on the branch that main does not have
      // a created row's pk is -opId (crud_core listTip): the History row takes one op id, so every later reference to a created row is shifted by it; undo that shift on the branch side before comparing
      const histIds = rb.rows.filter(r => { try { const p = JSON.parse(r.parameters); return r.op_type === 'CRUD_CREATE' && p.table === 'r_requestaction'; } catch (e) { return false; } }).map(r => Number(r.id));
      const unshift = r => { try { const o = JSON.parse(r.parameters); if (typeof o.id === 'number' && o.id < 0) { const a = -o.id, back = histIds.filter(h => h < a).length; o.id = -(a - back); return Object.assign({}, r, { parameters: JSON.stringify(o) }); } } catch (e) { /* as is */ } return r; };
      const nb = rb.rows.map(unshift).map(norm), nm = rm.rows.map(norm);
      const isHist = (o) => { try { const p = JSON.parse(o.parameters.replace(/<uuid>|<ts>/g, 'x')); return o.op_type === 'CRUD_CREATE' && p.table === 'r_requestaction'; } catch (e) { return false; } };
      const hist = nb.filter(isHist), restB = nb.filter(o => !isHist(o)), reqUpd = o => { try { return o.op_type === 'CRUD_UPDATE' && JSON.parse(o.parameters.replace(/<uuid>|<ts>/g, 'x')).table === 'r_request'; } catch (e) { return false; } };
      // ids shift by the History row(s) in between: compare WITHOUT ids, in order, and check the exception is exactly what is allowed
      const CURRENT_INFO = ['datelastaction', 'lastresult', 'confidentialtypeentry', 'endtime', 'r_standardresponse_id', 'r_mailtext_id', 'result', 'startdate', 'closedate', 'processed'];
      let diffs = [], idx = 0;
      const strip = o => { const c = Object.assign({}, o); delete c.id; return c; };
      for (let i = 0; i < nm.length; i++) {
        const a = strip(restB[i] || {}), m = strip(nm[i]);
        if (reqUpd(nm[i]) && restB[i] && reqUpd(restB[i]) && a.parameters !== m.parameters) {   // the Request status edit: only Current Info columns may differ
          const pa = JSON.parse(restB[i].parameters).changes || {}, pm = JSON.parse(nm[i].parameters).changes || {}, extra = Object.keys(pa).filter(k => !(k in pm)), lost = Object.keys(pm).filter(k => !(k in pa)), moved = Object.keys(pm).filter(k => k in pa && JSON.stringify(pa[k]) !== JSON.stringify(pm[k]));
          if (extra.every(k => CURRENT_INFO.indexOf(k) >= 0) && !lost.length && !moved.length) { say('§WLC_L1_EXCEPTION request update: ' + extra.length + ' Current Info column(s) added by the change block: ' + extra.join(',')); continue; }
          diffs.push('op ' + i + ' r_request update differs beyond Current Info: extra=' + extra + ' lost=' + lost + ' moved=' + moved); continue;
        }
        if (JSON.stringify(a) !== JSON.stringify(m)) diffs.push('op ' + i + ' main=' + JSON.stringify(m).slice(0, 220) + ' branch=' + JSON.stringify(a).slice(0, 220));
        idx++;
      }
      if (restB.length !== nm.length) diffs.push('op count without the History row: branch ' + restB.length + ' main ' + nm.length);
      const gb = groups(rb.rows.filter(r => !isHist(norm(r)))).join(','), gm = groups(rm.rows).join(',');
      say('§WLC_L1 branch ops=' + nb.length + ' main ops=' + nm.length + ' History rows added=' + hist.length + ' (exception) compared=' + idx + ' group sizes branch(no History)=' + gb + ' main=' + gm);
      diffs.slice(0, 6).forEach(d => say('§WLC_L1_DIFF ' + d));
      check('L1-SAME-LEDGER', diffs.length === 0 && gb === gm && hist.length === 1, 'diffs=' + diffs.length + ' history_rows=' + hist.length + ' (exactly one is the stated exception)');
      check('L1b-FORM-EDIT-HISTORY', rb.form.saved && rb.form.history === 1 && !rm.form.saved, 'branch form edit saved=' + rb.form.saved + ' History rows added=' + rb.form.history + ' | origin/main form edit saved=' + rm.form.saved + ' (a twin gap: legacy writes the History row, RequestEventHandler.java :109-219)');
      check('L2-CHAIN', rb.v.ok && rm.v.ok && rb.v.len === rb.rows.length, 'branch ' + JSON.stringify(rb.v) + ' main ' + JSON.stringify(rm.v));
      check('L3-TAMPER-REFUSED', rb.tamper && !rb.tamper.altered.ok && rb.tamper.intact.ok, 'untouched ' + JSON.stringify(rb.tamper && rb.tamper.intact) + ' / row ' + (rb.tamper && rb.tamper.row) + ' altered -> ' + JSON.stringify(rb.tamper && rb.tamper.altered));
      M.s.close();
    }
  }

  // red control of L1's own judge: a comparator that cannot say NO is no comparator (the branch ledger with one parameter changed must produce a diff)
  if (PART === 'all' || PART === 'l1') {
    const f = path.join(OUT, 'branch_ledger.json');
    if (fs.existsSync(f)) { const rows = JSON.parse(fs.readFileSync(f, 'utf8')), a = rows.map(norm), b = rows.map(r => Object.assign({}, r, { parameters: r.parameters.replace(/"name":"WLC group"/, '"name":"WLC grouq"') })).map(norm); red('L1-judge-says-NO-on-a-changed-parameter', a.some((x, i) => JSON.stringify(x) !== JSON.stringify(b[i])), 'one field of one op changed'); }
  }
  if (PART === 'all' || PART === 'l45') {
    // ═══ L5 RACE: two ERP pages, one origin, commit at the same time ═══
    const race = async (lockOff) => {
      const b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--disable-gpu-compositing'] }), ctx = await b.newContext({ viewport: { width: 1200, height: 800 } });
      const P1 = await ctx.newPage(), P2 = await ctx.newPage(); [P1, P2].forEach(p => { p.on('dialog', d => d.dismiss().catch(() => {})); });
      await openWin(P1, A.base, 232); await openWin(P2, A.base, 232);
      const N = 6;
      const burst = (page, tag) => page.evaluate(async ([tag, N, lockOff]) => {
        if (lockOff) navigator.locks.request = function (n, a, b2) { const cb = typeof a === 'function' ? a : b2; return Promise.resolve(cb({})); };   // R3: the commit lock removed
        const A = window.__crud, std = { actor: window.APP.actor, clientId: window.APP.clientId, orgId: 0 }, out = [];
        for (let i = 0; i < N; i++) out.push(new Promise(r => { A.applyOpGroup([{ op_type: 'CRUD_CREATE', table: 'r_group', id: null, fields: { name: 'L5-' + tag + '-' + i }, cas: null, stdDefaults: std }], r); }));
        return Promise.all(out);
      }, [tag, N, lockOff]);
      const [r1, r2] = await Promise.all([burst(P1, 'A'), burst(P2, 'B')]);
      await sleep(1000);
      const rows = await dumpOps(P1), v = await verifyRows(P1, rows);
      const names = rows.map(r => { try { const p = JSON.parse(r.parameters); return p.table === 'r_group' && p.fields ? p.fields.name : null; } catch (e) { return null; } }).filter(Boolean);
      const want = []; for (let i = 0; i < N; i++) { want.push('L5-A-' + i); want.push('L5-B-' + i); }
      const lost = want.filter(w => names.indexOf(w) < 0), dupIds = rows.length - new Set(rows.map(r => r.id)).size;
      await b.close();
      return { committed: r1.concat(r2).filter(x => x && x.committed).length, asked: 2 * N, landed: want.length - lost.length, lost, chain: v, dupIds, ops: rows.length };
    };
    const ok5 = r => r.committed === r.asked && r.lost.length === 0 && r.chain.ok && r.dupIds === 0;
    const r5 = await race(false); say('§WLC_L5 locked: ' + JSON.stringify(r5));
    check('L5-RACE-LOCKED', ok5(r5), 'committed ' + r5.committed + '/' + r5.asked + ' landed ' + r5.landed + '/' + r5.asked + ' lost=' + JSON.stringify(r5.lost) + ' chain=' + JSON.stringify(r5.chain) + ' duplicateIds=' + r5.dupIds);
    const r3 = await race(true); say('§WLC_L5 UNLOCKED (red control R3): ' + JSON.stringify(r3));
    red('R3-no-lock-L5-judge-FAILS', !ok5(r3), 'with the lock removed: committed ' + r3.committed + '/' + r3.asked + ' landed ' + r3.landed + '/' + r3.asked + ' chain=' + JSON.stringify(r3.chain) + ' duplicateIds=' + r3.dupIds);
    // ═══ L4 VIEWER-LOG: the viewer's own building op-log is untouched by loading the ledger module ═══
    const vb = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--disable-gpu-compositing'] }), V = await (await vb.newContext({ viewport: { width: 1400, height: 900 } })).newPage(), VL = [];
    V.on('console', m => VL.push(m.text())); V.on('pageerror', e => VL.push('PAGEERR ' + e.message));
    await V.goto(A.base + '/viewer/viewer.html?db=buildings/Duplex_extracted.db', { waitUntil: 'domcontentloaded' });
    let ready = false; for (let i = 0; i < 240 && !ready; i++) { await V.waitForTimeout(1000); ready = await V.evaluate(() => !!(window.APP && APP.db && APP._SQL && window.KernelOps && window.ProjOrderState && APP.streaming === false)).catch(() => false); }
    say('§WLC_L4 viewer ready=' + ready);
    if (!ready) check('L4-VIEWER-LOG', false, 'viewer never ready - INCONCLUSIVE');
    else {
      const L4 = await V.evaluate(async ({ base }) => {
        const KO = window.KernelOps, db = APP.db, out = {};
        for (let i = 0; i < 3; i++) await KO.commitOp(db, 'SECTION_CUT', { name: 'wlc' + i, axis: 'x', constant: i });
        await KO.sealChain(db); out.before = await KO.verifyChain(db); out.beforeLen = db.exec('SELECT COUNT(*) FROM kernel_ops')[0].values[0][0];
        const load = u => new Promise((res, rej) => { const s = document.createElement('script'); s.src = base + u; s.onload = res; s.onerror = () => rej(new Error(u)); document.head.appendChild(s); });
        for (const u of ['/erp/op_upcaster.js', '/erp/erp_signer.js', '/erp/crud_core.js', '/erp/ledger_core.js']) await load(u);
        const K2 = KO.create(); out.separate = K2 !== KO && typeof K2.commitGroup === 'function';
        if (window.ERP && window.ERP.OpUpcaster) window.ERP.OpUpcaster.install(K2);
        await window.ErpSigner.installSigner(K2, { dbName: 'bim_erp_signer' }); K2.setContentSigning(true);
        const SQLm = APP._SQL, scratch = new SQLm.Database(); scratch.run('CREATE TABLE r_group (r_group_id INTEGER PRIMARY KEY, name TEXT)');
        const LC = window.LedgerCore.create({ global: window, core: window.CrudCore, kernel: () => K2, withBundle: cb => cb(scratch), initSql: () => Promise.resolve(SQLm), hooks: {} });
        const res = await new Promise(r => LC.applyOpGroup([{ op_type: 'CRUD_CREATE', table: 'r_group', id: null, fields: { name: 'wlc-l4' }, cas: null, stdDefaults: { actor: 1, clientId: 11, orgId: 0 } }], r));
        out.ledgerCommit = res; out.ledgerSigned = LC.SIDE.exec('SELECT COUNT(*) FROM kernel_ops WHERE sig IS NOT NULL')[0].values[0][0];
        out.after = await KO.verifyChain(db); out.afterLen = db.exec('SELECT COUNT(*) FROM kernel_ops')[0].values[0][0];
        await KO.commitOp(db, 'SECTION_CUT', { name: 'wlc-after', axis: 'x', constant: 9 });   // the viewer's own op after the ledger module is loaded: still UNSIGNED
        await KO.sealChain(db); out.unsignedAfter = db.exec('SELECT COUNT(*) FROM kernel_ops WHERE sig IS NOT NULL')[0].values[0][0]; out.verifyAfterOwnOp = await KO.verifyChain(db);
        // RED: the device signer installed on the viewer's OWN kernel (what a shared module-global signer did) -> the building log no longer verifies
        await window.ErpSigner.installSigner(KO, { dbName: 'bim_erp_signer' }); out.red = await KO.verifyChain(db);
        return out;
      }, { base: A.base });
      say('§WLC_L4 ' + JSON.stringify(L4));
      check('L4-VIEWER-LOG', ready && L4.before.ok && L4.after.ok && L4.verifyAfterOwnOp.ok && L4.before.len === L4.after.len && L4.before.tip === L4.after.tip && L4.verifyAfterOwnOp.len === L4.before.len + 1 && L4.unsignedAfter === 0 && L4.separate && L4.ledgerCommit.committed && L4.ledgerSigned === 1, 'before ' + JSON.stringify(L4.before) + ' after ' + JSON.stringify(L4.after) + ' rows ' + L4.beforeLen + '->' + L4.afterLen + ' viewer ops signed after=' + L4.unsignedAfter + ' ledger op signed=' + L4.ledgerSigned);
      red('L4-global-signer-breaks-the-building-log', !L4.red.ok, 'device signer on the viewer\'s own KernelOps -> verifyChain ' + JSON.stringify(L4.red));
    }
    await vb.close();
  }
  A.s.close();
  const fails = checks.filter(c => !c[1]).length, redOk = reds.filter(r => r[1]).length;
  say('§W-LEDGER-CORE checks=' + checks.length + ' fail=' + fails + ' red=' + redOk + '/' + reds.length + ' verdict=' + (checks.length === 0 ? 'INCONCLUSIVE' : fails ? 'FAIL' : 'PASS(part=' + PART + ')'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§W-LEDGER-CORE-CRASH ' + (e && e.stack || e)); process.exit(3); });
