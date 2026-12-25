#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-KANBAN-FIELD (bim-compiler prompts/CLI_ERP_IVR.md §38b). READ THE §-LOG after every run; an exit code is not evidence.
// ISSUE: the Kanban board was draggable only when grouped by DocStatus; any other group-by field was a read-only heat map. Legacy's Kanban (org.red1.ninja MKanbanBoard.java:134-153,
//   MKanbanCard.changeStatus :159-171) moves a card on a LIST or TABLE column board: refused with KDB_CompletedCard when the table has a DocAction column and the record is CO/VO/RE/CL,
//   else the column is set and the record saved through the model's save rules. D3, a divergence, until this witness passes.
//   KF1 Sales Order grouped by Priority (a list field): the columns == the active AD_Ref_List values of its reference (independent SQL on ad_seed.db, X of N), each card sits in its record's value (independent SQL on the fixture image)
//   KF2 a Drafted order dragged to another Priority: the board card and the DOM move, the record reads the new value on a re-read of the tip, a signed CRUD_UPDATE op exists, the books (Fact_Acct) and its DocStatus are untouched
//   KF3 a Completed order dragged to another Priority: refused with the KDB_CompletedCard text in a message box above the board, value unchanged, no write op, card back   [falsifiers KANBAN_BREAK=completed, KANBAN_BREAK=nobox: must FAIL]
//   KF4 a table with no DocAction (the dictionary says which) opens straight on a boardable field (F4) and a move is kept whatever the record is
//   KF5 a move the model refuses (a registered AFTER_CHANGE save rule) puts the card back with the reason; the tip keeps the old value                        [falsifier KANBAN_BREAK=fieldoptimistic: must FAIL]
//   INCONCLUSIVE (never PASS) when a board has < 2 columns or 0 cards, or a premise row (a DR and a CO order) is missing.
// Fixture: the door makes the Drafted orders (common/door/erp_cli.js new); its op-log image (seed + patch + ops) is served as ?seed=. Temp op-log/journal/snapshot dir; the owner's files are never touched.
// Run: node erp/tests/witness_kanban_field.js 2>&1 | tee build/kf/after_field.log      (serve from the REPO root: the page loads ../common/*; needs NODE_PATH to sql.js's node_modules for none: only playwright)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), REPO = path.join(ROOT, '..');
let judged = 0, failed = 0, inc = 0;
const chk = (name, ok, info) => { judged++; if (!ok) failed++; console.log('  ' + (ok ? '✅' : '❌') + ' ' + name + (info ? '  ' + info : '')); };
const incon = (id, why) => { inc++; console.log('§KANBAN-FIELD INCONCLUSIVE ' + id + ' — ' + why); };
const end = () => { const v = failed ? 'FAIL' : (inc || !judged ? 'INCONCLUSIVE' : 'PASS'); console.log('§KANBAN-FIELD-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + ' inconclusive=' + inc + (process.env.KANBAN_BREAK ? ' break=' + process.env.KANBAN_BREAK : '')); };
const LEGACY_COMPLETED = "This card can't be moved to that status because it was already Completed.";   // KDB_CompletedCard, 2Pack_2.0.0 (typed here: an independent oracle, not read from the lens)
const REFUSE_TEXT = 'W-KANBAN-FIELD save rule: Priority Minor is refused';

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kanban_field_')), env = Object.assign({}, process.env, { BIM_OBJECT_OPLOG: path.join(tmp, 'ops.jsonl'), BIM_DOOR_JOURNAL: path.join(tmp, 'j.jsonl'), ERP_SNAPSHOT_DIR: path.join(tmp, 'snap') });
  delete env.KANBAN_BREAK; fs.writeFileSync(env.BIM_OBJECT_OPLOG, '');
  const cli = (argv, extra) => { const r = spawnSync(process.execPath, [path.join(REPO, 'common/door/erp_cli.js')].concat(argv), { env: Object.assign({}, env, extra || {}), encoding: 'utf8' }); let j = null; try { j = JSON.parse(r.stdout); } catch (e) {} return { j, code: r.status, err: r.stderr }; };
  const ordArgs = ['new', '--kind', 'Order', '--where', 'issotrx=Y', '--where', 'C_DocTypeTarget_ID=132', '--where', 'C_BPartner_ID=112', '--where', 'SalesRep_ID=101'];
  const A = cli(ordArgs), B = cli(ordArgs);
  const L = A.j ? cli(['new', '--kind', 'C_OrderLine', '--where', 'order=' + A.j.number, '--where', 'm_product_id=137', '--where', 'qtyentered=2']) : { code: 1 };
  cli(['sum', '--kind', 'Order', '--column', 'GrandTotal'], { ERP_OPIMAGE: 'on', ERP_OPIMAGE_MIN: '1' });
  const imgFile = fs.existsSync(env.ERP_SNAPSHOT_DIR) ? fs.readdirSync(env.ERP_SNAPSHOT_DIR).filter(f => /^opimg-.*\.db$/.test(f)).map(f => path.join(env.ERP_SNAPSHOT_DIR, f))[0] : null;
  console.log('§KANBAN-FIELD fixture orderA=' + (A.j && A.j.id) + ' orderB=' + (B.j && B.j.id) + ' lineA=' + L.code + ' image=' + (imgFile ? path.basename(imgFile) : 'none'));
  if (!A.j || !B.j || L.code !== 0 || !imgFile) { incon('KF1-KF5', 'the door could not make the fixture orders/image'); return end(); }
  const SEED = 'kanban_field_fixture.db';
  const sq = (db, s) => (spawnSync('sqlite3', ['-readonly', db, s], { encoding: 'utf8' }).stdout || '').trim();
  const SEEDDB = path.join(ROOT, 'ad_seed.db');

  const { chromium } = require(process.env.PW || path.join(os.homedir(), 'bim-ootb/tests/node_modules/playwright'));
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.sql': 'text/plain' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    const file = p === '/erp/' + SEED ? imgFile : path.join(REPO, p);
    fs.readFile(file, (e, buf) => { if (e) { res.writeHead(404); res.end('404 ' + p); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(buf); });
  });
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch(), logs = [], errs = [];
  const openPage = async (windowId) => {
    const page = await browser.newPage();
    if (process.env.KANBAN_BREAK) await page.addInitScript((b) => { window.KANBAN_BREAK = b; if (b === 'nobox') window.addEventListener('DOMContentLoaded', () => { window.AdMessageBox.zk = t => { document.getElementById('idmp-status-main').textContent = t; }; }); }, process.env.KANBAN_BREAK);
    page.on('console', m => logs.push(m.text())); page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://localhost:' + server.address().port + '/erp/idempiere.html?client=garden&window=' + windowId + '&seed=' + SEED, { waitUntil: 'networkidle' });
    await page.waitForSelector('#idmp-login-users .idmp-login-user:not(.disabled)', { timeout: 20000 });
    await page.click('#idmp-login-users .idmp-login-user:not(.disabled)'); await page.waitForSelector('#idmp-login-ok', { timeout: 5000 }); await page.click('#idmp-login-ok');
    await page.waitForSelector('[data-ad-table]', { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(1200);
    await page.waitForFunction(() => window.IdmpPillActions && typeof window.IdmpPillActions.kanban === 'function', { timeout: 20000 });
    return page;
  };
  const board = (page) => page.evaluate(() => { const b = window.__idmpKanban && window.__idmpKanban.board; return b ? { kind: b.kind || 'docstatus', field: b.field || null, cols: b.columns.map(c => c.status), labels: b.columns.map(c => c.label), cards: b.cards.map(c => ({ key: c.key, id: c.id, status: c.status })) } : null; });
  const settledN = () => logs.filter(l => /§KANBAN-CHROME settled/.test(l)).length;
  const drop = async (page, id, to) => {
    const n0 = settledN(), l0 = logs.length;
    const key = await page.evaluate((a) => { const b = window.__idmpKanban.board, c = b.cards.find(x => String(x.id) === String(a.id)); if (!c) return null; window.__idmpKanban._onDrop(c.key, a.to); return c.key; }, { id, to });
    if (!key) return { key: null };
    for (let i = 0; i < 80 && settledN() === n0; i++) await page.waitForTimeout(250);
    await page.waitForTimeout(500);
    const st = await page.evaluate((a) => { const b = window.__idmpKanban.board, c = b.cards.find(x => x.key === a.key), el = document.querySelector('.kanban-card[data-key="' + a.key + '"]'), col = el && el.closest('.kanban-col-body'); return { card: c && c.status, dom: col && col.dataset.status }; }, { key });
    return Object.assign({ key, slice: logs.slice(l0) }, st);
  };
  // the record's value by a re-read of the TIP (base + signed ops), the host's own reader, after the sidecar is hydrated
  const tipVal = (page, table, pk, id, col) => page.evaluate((a) => new Promise((res) => { const c = window.__crud; const rd = () => { try { const r = window.__tipRead.rows('SELECT ' + a.col + ' AS v FROM ' + a.table + ' WHERE ' + a.pk + '=' + a.id); res(r.length ? r[0].v : null); } catch (e) { res('err:' + e.message); } }; if (c && c.withSidecar) c.withSidecar(rd); else rd(); }), { table, pk, id, col });
  const tipCount = (page, sql) => page.evaluate((s) => new Promise((res) => { const c = window.__crud; const rd = () => { try { const r = window.__tipRead.rows(s); res(r.length ? Number(r[0].n) : null); } catch (e) { res('err:' + e.message); } }; if (c && c.withSidecar) c.withSidecar(rd); else rd(); }), sql);
  const updateOps = (page, table, id, col) => page.evaluate((a) => new Promise((res) => window.__crud.withSidecar((sdb) => { try { const r = sdb.exec("SELECT parameters FROM kernel_ops WHERE op_type='CRUD_UPDATE' AND undone=0"); const n = r.length ? r[0].values.filter(v => { try { const p = JSON.parse(v[0]); return String(p.table).toLowerCase() === a.table && String(p.id) === String(a.id) && p.changes && Object.keys(p.changes).some(k => k.toLowerCase() === a.col); } catch (e) { return false; } }).length : 0; res(n); } catch (e) { res('err:' + e.message); } })), { table, id, col });
  const fieldLogs = (slice, re) => (slice || []).filter(l => re.test(l));

  try {
    // ════════ orders window: DocStatus board first (the premise: a CO order on the board), then Priority ════════
    const page = await openPage(143);
    await page.evaluate(() => { window.IdmpPillActions.kanban(); });
    await page.waitForFunction(() => window.__idmpKanban && window.__idmpKanban.board, { timeout: 20000 }).catch(() => {});
    const b0 = await board(page);
    console.log('§KANBAN-FIELD board0 ' + JSON.stringify(b0).slice(0, 400));
    if (!b0) { incon('KF1-KF5', 'the Kanban board did not mount'); return; }
    const aOnBoard = b0.cards.find(c => String(c.id) === String(A.j.id)), bOnBoard = b0.cards.find(c => String(c.id) === String(B.j.id));
    if (!aOnBoard || !bOnBoard) { incon('KF2-KF5', 'premise rows missing: order A on board=' + !!aOnBoard + ' order B on board=' + !!bOnBoard); return; }
    const toCO = await drop(page, A.j.id, 'CO');   // premise only: complete A through the board's own DocStatus path (W-KANBAN-LEGACY KL2)
    console.log('§KANBAN-FIELD premise A->CO card=' + toCO.card + ' dom=' + toCO.dom);
    const haveCO = toCO.card === 'CO' && toCO.dom === 'CO';
    // switch the group-by to Priority
    const sw = await page.evaluate(() => { const sel = [].slice.call(document.querySelectorAll('select')).filter(s => [].slice.call(s.options).some(o => o.value === 'PriorityRule'))[0]; if (!sel) return { found: false, options: [].slice.call(document.querySelectorAll('select')).map(s => [].slice.call(s.options).map(o => o.value).join(',')).slice(0, 3) }; sel.value = 'PriorityRule'; sel.dispatchEvent(new Event('change')); return { found: true }; });
    await page.waitForTimeout(700);
    const pb = await board(page);
    console.log('§KANBAN-FIELD board-priority sel=' + JSON.stringify(sw) + ' ' + JSON.stringify(pb).slice(0, 500));

    // ── KF1 ──
    if (!pb || pb.kind !== 'field' || pb.cols.length < 2 || pb.cards.length === 0) incon('KF1', 'the Priority board has ' + (pb ? pb.cols.length : 0) + ' columns and ' + (pb ? pb.cards.length : 0) + ' cards (needs >= 2 and >= 1)');
    else {
      const vid = sq(SEEDDB, "SELECT c.ad_reference_value_id FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE t.tablename='C_Order' AND c.columnname='PriorityRule'");
      const want = sq(SEEDDB, "SELECT value FROM ad_ref_list WHERE ad_reference_id=" + Number(vid) + " AND isactive='Y' ORDER BY name").split('\n').filter(Boolean);
      const ids = pb.cards.map(c => c.id).join(',');
      const recVals = {}; sq(imgFile, 'SELECT c_order_id||"|"||COALESCE(priorityrule,"") FROM c_order WHERE c_order_id IN (' + ids + ')').split('\n').filter(Boolean).forEach(l => { const [i, v] = l.split('|'); recVals[i] = v; });
      const sitting = pb.cards.filter(c => String(c.status) === String(recVals[String(c.id)]) || (String(c.id) === String(A.j.id) && false));
      const inList = want.filter(w => pb.cols.indexOf(w) >= 0);
      console.log('§KANBAN-FIELD KF1 list=' + vid + ' want=' + JSON.stringify(want) + ' got=' + JSON.stringify(pb.cols) + ' columns ' + inList.length + ' of ' + want.length + ' ; cards in their record\'s value ' + sitting.length + ' of ' + pb.cards.length);
      chk('KF1 Sales Order by Priority: columns == the active list values of its reference (independent SQL, ' + inList.length + ' of ' + want.length + '), in the list\'s order, and each of the ' + pb.cards.length + ' cards sits in its record\'s value (' + sitting.length + ' of ' + pb.cards.length + ')',
        want.length > 0 && JSON.stringify(want) === JSON.stringify(pb.cols) && sitting.length === pb.cards.length, 'want=' + want.join(',') + ' got=' + pb.cols.join(','));
    }
    const pbA = pb && pb.cards.find(c => String(c.id) === String(A.j.id)), pbB = pb && pb.cards.find(c => String(c.id) === String(B.j.id));
    const otherOf = (v, prefer) => (pb ? pb.cols : []).filter(c => c !== v && c !== '9' && c !== prefer)[0];
    // ── KF2: B (Drafted) to another Priority ──
    if (!pb || pb.kind !== 'field' || !pbB) incon('KF2', 'order B is not on the Priority board');
    else {
      const to = otherOf(pbB.status), fromV = pbB.status;
      const fa0 = await tipCount(page, 'SELECT count(*) AS n FROM fact_acct'), dsB0 = await tipVal(page, 'c_order', 'c_order_id', B.j.id, 'docstatus'), ops0 = await updateOps(page, 'c_order', B.j.id, 'priorityrule');
      const r = await drop(page, B.j.id, to);
      const val = await tipVal(page, 'c_order', 'c_order_id', B.j.id, 'priorityrule'), ops1 = await updateOps(page, 'c_order', B.j.id, 'priorityrule'), fa1 = await tipCount(page, 'SELECT count(*) AS n FROM fact_acct'), dsB1 = await tipVal(page, 'c_order', 'c_order_id', B.j.id, 'docstatus');
      console.log('§KANBAN-FIELD KF2 from=' + fromV + ' to=' + to + ' card=' + r.card + ' dom=' + r.dom + ' tip=' + val + ' updateOps ' + ops0 + '->' + ops1 + ' fact_acct ' + fa0 + '->' + fa1 + ' docstatus ' + dsB0 + '->' + dsB1);
      chk('KF2 a Drafted order dragged ' + fromV + ' -> ' + to + ': card + DOM in the target column, the tip reads ' + to + ', one signed CRUD_UPDATE op, books and DocStatus untouched',
        r.key && r.card === to && r.dom === to && String(val) === String(to) && ops1 === ops0 + 1 && fa1 === fa0 && dsB1 === dsB0, 'card=' + r.card + ' dom=' + r.dom + ' tip=' + val + ' ops ' + ops0 + '->' + ops1 + ' fact_acct ' + fa0 + '->' + fa1);
    }
    // ── KF3: A (Completed) to another Priority ──
    if (!haveCO || !pbA) incon('KF3', 'premise row missing: a Completed order on the Priority board (A card=' + toCO.card + ', on board=' + !!pbA + ')');
    else {
      const to = otherOf(pbA.status), fromV = pbA.status;
      const opsA0 = await updateOps(page, 'c_order', A.j.id, 'priorityrule');
      const r = await drop(page, A.j.id, to);
      const mb = await page.evaluate(() => { const w = document.querySelector('.idmp-dlg.msgbox'), r = w && w.getBoundingClientRect(), e = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return w ? { text: w.querySelector('[data-del-msg]').textContent, title: w.querySelector('.hd').innerText.trim(), above: !!(e && w.contains(e)), board: !!document.querySelector('.kanban-card') } : null; });   // W-MESSAGEBOX M2: WKanbanBoard.java:662 Messagebox.show
      if (mb) await page.click('.idmp-dlg.msgbox [data-del-ok]');
      const val = await tipVal(page, 'c_order', 'c_order_id', A.j.id, 'priorityrule'), opsA1 = await updateOps(page, 'c_order', A.j.id, 'priorityrule');
      const refused = (r.slice || []).some(l => /§KANBAN-FIELD refused/.test(l) && l.indexOf(LEGACY_COMPLETED) >= 0);
      console.log('§KANBAN-FIELD KF3 from=' + fromV + ' to=' + to + ' card=' + r.card + ' dom=' + r.dom + ' tip=' + val + ' refusedWithLegacyText=' + refused + ' box=' + JSON.stringify(mb) + ' updateOps ' + opsA0 + '->' + opsA1);
      chk('KF3 a Completed order dragged ' + fromV + ' -> ' + to + ': refused with legacy\'s KDB_CompletedCard text in a message box above the board, value unchanged (' + fromV + '), no write op, card back',
        r.key && refused && mb && mb.text === LEGACY_COMPLETED && mb.above && mb.board && r.card === fromV && r.dom === fromV && String(val) === String(fromV) && opsA1 === opsA0, 'card=' + r.card + ' tip=' + val + ' refused=' + refused + ' ops ' + opsA0 + '->' + opsA1);
    }
    // ── KF5: a save rule refuses (a registered model validator, the mechanism a plugin uses) ──
    if (!pb || pb.kind !== 'field' || !pbB) incon('KF5', 'order B is not on the Priority board');
    else {
      await page.evaluate((t) => { window.AdModelVal.registerValidator('c_order', 'AFTER_CHANGE', 'W.kanban.field.refuse', (c, info) => String(info && info.record && info.record.priorityrule) === '9' ? t : null); }, REFUSE_TEXT);
      const cur = (await board(page)).cards.find(c => String(c.id) === String(B.j.id)).status;
      const opsB0 = await updateOps(page, 'c_order', B.j.id, 'priorityrule');
      const r = await drop(page, B.j.id, '9');
      const val = await tipVal(page, 'c_order', 'c_order_id', B.j.id, 'priorityrule'), opsB1 = await updateOps(page, 'c_order', B.j.id, 'priorityrule');
      const refused = (r.slice || []).some(l => /§KANBAN-FIELD refused/.test(l) && l.indexOf(REFUSE_TEXT) >= 0), rolled = (r.slice || []).some(l => /§MODEL-SAVE-ROLLBACK/.test(l));
      console.log('§KANBAN-FIELD KF5 from=' + cur + ' to=9 card=' + r.card + ' dom=' + r.dom + ' tip=' + val + ' refusedWithReason=' + refused + ' rollback=' + rolled + ' updateOps ' + opsB0 + '->' + opsB1);
      chk('KF5 a move the model refuses (save rule on Priority 9): card back in ' + cur + ', the save\'s reason shown, nothing sealed, the tip keeps ' + cur,
        r.key && refused && rolled && r.card === cur && r.dom === cur && String(val) === String(cur) && opsB1 === opsB0, 'card=' + r.card + ' dom=' + r.dom + ' tip=' + val + ' refused=' + refused + ' rollback=' + rolled);
      await page.evaluate(() => { window.AdModelVal.unregisterValidator('c_order', 'AFTER_CHANGE', 'W.kanban.field.refuse'); });
    }
    await page.close();

    // ════════ KF4: a table with NO DocAction column (the dictionary says which) ════════
    //   windows tried in order: the first whose first tab's table has no DocAction column (dictionary SQL) and which opens as a field board of >= 2 columns and >= 2 cards (Request has 1 seed row)
    let p2 = null, bb = null, kf4Win = null, tn4 = null;
    for (const w of [141, 146, 144, 192, 139]) {
      const tn = sq(SEEDDB, "SELECT t.tablename FROM ad_tab tb JOIN ad_table t ON t.ad_table_id=tb.ad_table_id WHERE tb.ad_window_id=" + w + " AND tb.seqno=10");
      const da = sq(SEEDDB, "SELECT count(*) FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE t.tablename='" + tn + "' AND lower(c.columnname)='docaction' AND c.isactive='Y'");
      if (da !== '0') { console.log('§KANBAN-FIELD KF4 skip window=' + w + ' table=' + tn + ' (has DocAction)'); continue; }
      const pg = await openPage(w);
      await pg.evaluate(() => { window.IdmpPillActions.kanban(); });
      await pg.waitForFunction(() => window.__idmpKanban && window.__idmpKanban.board, { timeout: 20000 }).catch(() => {});
      const bd = await board(pg);
      console.log('§KANBAN-FIELD KF4 try window=' + w + ' table=' + tn + ' dictionaryDocActionCols=' + da + ' ' + JSON.stringify(bd && { kind: bd.kind, field: bd.field, cols: bd.cols.length, cards: bd.cards.length }));
      if (bd && bd.kind === 'field' && bd.cols.length >= 2 && bd.cards.length >= 2) { p2 = pg; bb = bd; kf4Win = w; tn4 = tn; break; }
      await pg.close();
    }
    if (!bb) incon('KF4', 'no candidate window opened as a field board with >= 2 columns and >= 2 cards');
    else {
      // F4: the board opened by itself on a field board (no DocStatus here). Its default field may be one the dictionary says is not updateable (AD_Org_ID): a drop there is refused by the save, as legacy's
      //   set_ValueOfColumn. The move itself is judged on a boardable field the dictionary says IS writable (independent SQL), picked through the group-by selector.
      const writable = sq(SEEDDB, "SELECT c.columnname FROM ad_field f JOIN ad_column c ON c.ad_column_id=f.ad_column_id JOIN ad_tab tb ON tb.ad_tab_id=f.ad_tab_id WHERE tb.ad_window_id=" + kf4Win + " AND tb.seqno=10 AND f.isdisplayed='Y' AND COALESCE(f.isreadonly,'N')<>'Y' AND COALESCE(c.isupdateable,'Y')<>'N' AND c.iskey='N' AND c.ad_reference_id IN (17,18,19,30) AND c.columnname<>'DocStatus' ORDER BY f.seqno").split('\n').filter(Boolean);
      let moved = null, tried = [];
      for (const w of writable) {
        const ok = await p2.evaluate((v) => { const sel = [].slice.call(document.querySelectorAll('select')).filter(s => [].slice.call(s.options).some(o => o.value === v))[0]; if (!sel) return false; sel.value = v; sel.dispatchEvent(new Event('change')); return true; }, w);
        await p2.waitForTimeout(500);
        const bd = ok ? await board(p2) : null; tried.push(w + ':' + (ok ? (bd && bd.kind === 'field' ? bd.cols.length + 'c/' + bd.cards.length + 'k' : 'notfield') : 'notoffered'));
        if (bd && bd.kind === 'field' && bd.cols.length >= 2 && bd.cards.length >= 1 && bd.cards.some(c => bd.cols.some(x => x !== c.status))) { moved = bd; break; }
      }
      console.log('§KANBAN-FIELD KF4 writable boardable fields (dictionary)=' + JSON.stringify(writable) + ' tried=' + JSON.stringify(tried));
      if (!moved) incon('KF4', 'no writable boardable field offered a board with a card and a second column; tried ' + JSON.stringify(tried));
      else {
        const card = moved.cards[0], to = moved.cols.filter(c => c !== card.status)[0], field = moved.field, col = field.toLowerCase(), tl = tn4.toLowerCase();
        const r = await drop(p2, card.id, to);
        const val = await tipVal(p2, tl, tl + '_id', card.id, col), ops = await updateOps(p2, tl, card.id, col);
        const noDA = (r.slice || []).some(l => /§KANBAN-FIELD drop/.test(l) && /hasDocAction=false/.test(l) && /completedRefusal=N/.test(l));
        console.log('§KANBAN-FIELD KF4 table=' + tn4 + ' defaultField=' + bb.field + ' movedField=' + field + ' from=' + card.status + ' to=' + to + ' card=' + r.card + ' dom=' + r.dom + ' tip=' + val + ' updateOps=' + ops + ' hasDocAction=false-logged=' + noDA);
        chk('KF4 ' + tn4 + ' (window ' + kf4Win + ', no DocAction column) opens by itself as a field board on ' + bb.field + ' (F4); on writable field ' + field + ' a card dragged ' + card.status + ' -> ' + to + ' is kept: card+DOM moved, the tip reads ' + to + ', a signed op exists',
          bb.kind === 'field' && r.key && r.card === to && r.dom === to && String(val) === String(to) && ops === 1 && noDA, 'card=' + r.card + ' dom=' + r.dom + ' tip=' + val + ' ops=' + ops);
      }
      await p2.close();
    }
    console.log('§KANBAN-FIELD pageErrors=' + (errs.length ? errs.slice(0, 3).join(' | ') : 0));
  } catch (e) { incon('KF*', 'run failed: ' + (e && e.stack || e)); }
  finally { await browser.close(); server.close(); end(); }
})();
