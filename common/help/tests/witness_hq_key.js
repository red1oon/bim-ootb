// ⚠ DO NOT REMOVE — W-HQ-KEY (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md §G18 (9)(c) follow-up 2 BUILD SPEC). READ THE LOG; an exit code is not evidence.
// ISSUE it proves or disproves: `#<n>` in the ERP How To box, when no DocumentNo answers, must find a RECORD of ANY window the role holds by its KEY (legacy AEnv.zoom(AD_Table_ID, Record_ID) :161-173 → MTable.getKeyColumns()[0]
// :499-528 = the AD_Column with IsKey), open it read-only (one hit) or list it (several), never shadow a document, never reach a window the role cannot open, never touch a non-numeric number, and write NOTHING.
// The page is the REAL erp/idempiere.html (GardenAdmin), served the same role copy of ad_seed.db as W-HQ-DOC (three kinds of window: unreachable / read-only / read-write). The ORACLE is this witness's own: its own join of the
// dictionary (first tab of each active window, the table's single IsKey column), the window's own WhereClause with @…@ filled, the login client, read through the page's DB handle - never the page's own key query. N comes from the dictionary.
//   K1 the page's KEY target list (HelpActions.KEY_TARGETS_SQL → keyTargets) == the witness's own dictionary join, X of N (window, table, key column); tables with no / several IsKey columns are counted and are NOT targets.
//   K2 for every role-reachable target whose table holds rows in this client (X of N): a key not shadowed by any DocumentNo gives EXACTLY the oracle's hit set (every window whose table holds that key under its own query); one hit = that
//      window is in view on THAT record (state read: _activeWin, the key), no New form.
//   K3 a number that is a DocumentNo AND a record key (real data) → the DOCUMENT answer only (the old behaviour; the document search is first), never the key hits. X of N such numbers.
//   K4 an unknown number → none, nothing opened (the page says it tried the key: keyTried).
//   K5 for every UNREACHABLE window whose table holds rows (X of N): its key never answers with a window outside the role's menu.
//   K6 a number with a non-digit (`#ABC-1`, `#12ab`) never reaches the key search (keyTried false).
//   K7 0 WRITES: kernel_ops before == after over the whole run.
// Red controls (each must FAIL): HQ_BREAK=keyhand (key column by hand = <table>_ID) → K1; HQ_BREAK=docsecond (key search before the document search) → K3; HQ_BREAK=nogate (no role gate) → K5.
// Verdict INCONCLUSIVE when a claim judged nothing. Run: NODE_PATH=~/bim-ootb/node_modules:~/bim-compiler/node_modules node common/help/tests/witness_hq_key.js
'use strict';
const path = require('path');
const H = require('./_hq'), k = H.kit('W-HQ-KEY'), A = require(path.join(H.ERP, 'help_actions.js')), BR = process.env.HQ_BREAK || '';
const up = (s) => String(s).toUpperCase();
(async function main() {
  if (!H.seedOk()) { k.incon('ALL', 'no usable ad_seed.db (an LFS stub?)'); return k.end(); }
  const RS = H.roleSeed();
  let page;
  try {
    try { page = await H.erpPage(BR ? { HQ: BR } : null, { '/erp/ad_seed.db': RS.file }); } catch (e) { k.incon('page', 'no headless chromium / ERP page: ' + String(e.message).split('\n')[0]); return k.end(); }
    const pg = page.pg, st0 = await pg.evaluate(() => window.__idmpHowto.state()), on = new Set(await pg.evaluate(() => window.__idmpFieldHelp.menu().windows));
    const ops = () => pg.evaluate(() => { try { return Number(window.__crud.kernelDb().exec('SELECT count(*) FROM kernel_ops')[0].values[0][0]); } catch (e) { return null; } });
    const ops0 = await ops();
    k.L('session: client=' + st0.clientId + ' role=' + st0.roleId + ' org filter=' + JSON.stringify(st0.roleOrgWhere) + ' menu windows=' + on.size + ' kernel_ops at start=' + ops0 + (BR ? ' · HQ_BREAK=' + BR : ''));
    const qp = (sql) => pg.evaluate((s) => window.__tipRead.rows(s), sql);
    const have = new Set((await qp("SELECT name FROM sqlite_master WHERE type IN ('table','view')")).map((r) => String(r.name).toLowerCase()));
    const colsOf = {}; const hasCol = async (t, c) => { if (!colsOf[t]) colsOf[t] = new Set((await qp("SELECT name FROM pragma_table_info('" + t + "')")).map((r) => String(r.name).toLowerCase())); return colsOf[t].has(c); };
    const winInfo = {}; (await qp('SELECT ad_window_id AS w, issotrx AS s FROM ad_window')).forEach((r) => { winInfo[r.w] = r.s; });
    // ---- the witness's OWN dictionary join (first tab of each active window; the table's IsKey columns) ----
    const tabs = await qp("SELECT b.ad_window_id AS w, t.tablename AS tn, b.whereclause AS wc, b.tablevel AS lv FROM ad_tab b JOIN ad_table t ON t.ad_table_id=b.ad_table_id JOIN ad_window w ON w.ad_window_id=b.ad_window_id WHERE w.isactive='Y' AND b.isactive='Y' AND b.tablevel IS NOT NULL ORDER BY b.ad_window_id, b.seqno");   // the header = the lowest SeqNo of the active tabs (ADP tabs[0]); it must be level 0
    const firstTab = {}; tabs.forEach((r) => { if (!firstTab[r.w]) firstTab[r.w] = r; }); Object.keys(firstTab).forEach((w) => { if (Number(firstTab[w].lv) !== 0) delete firstTab[w]; });
    const keysOf = {}; (await qp("SELECT t.tablename AS tn, c.columnname AS cn FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE c.isactive='Y' AND c.iskey='Y'")).forEach((r) => { (keysOf[String(r.tn).toLowerCase()] = keysOf[String(r.tn).toLowerCase()] || []).push(r.cn); });
    const dict = [], noKey = [], multiKey = []; Object.keys(firstTab).forEach((w) => { const t = firstTab[w], ks = keysOf[String(t.tn).toLowerCase()] || []; if (ks.length === 1) dict.push({ win: Number(w), table: t.tn, key: ks[0] }); else if (ks.length === 0) noKey.push(w); else multiKey.push(w); });
    // ---- K1 ----
    const tg = A.keyTargets(await qp(A.KEY_TARGETS_SQL))   /* the page's own db (it applies erp/patches to the seed on load), the SAME dictionary the oracle reads */, sig = (x) => x.win + '|' + String(x.table).toLowerCase() + '|' + x.key.toLowerCase(), want = new Set(dict.map(sig)), gotS = new Set(tg.map((x) => sig({ win: x.win, table: x.table, key: x.keyCol })));
    const k1ok = dict.filter((d) => gotS.has(sig(d))).length, extra = [...gotS].filter((x) => !want.has(x));
    k.L('K1 dictionary windows=' + Object.keys(firstTab).length + ' · single-key targets (witness join)=' + dict.length + ' · KEY_TARGETS_SQL=' + tg.length + ' · windows whose header table has no IsKey column=' + noKey.length + ' · several=' + multiKey.length + ' · targets whose key is not <table>_ID=' + dict.filter((d) => d.key.toLowerCase() !== d.table.toLowerCase() + '_id').length);
    if (!dict.length) k.incon('K1', 'VACUOUS: no dictionary target'); else k.chk('K1 the key target list is the dictionary\'s (window, table, IsKey column): ' + k1ok + ' of ' + dict.length + ' · extra in the page list ' + extra.length, k1ok === dict.length && extra.length === 0, extra.slice(0, 3).join(' ; '));
    // ---- the oracle ----
    let unresolved = 0; const fill = (w) => { let wc = firstTab[w].wc; if (!wc) return ''; wc = wc.replace(/@IsSOTrx@/gi, winInfo[w] || '').replace(/@#?AD_Client_ID@/gi, String(st0.clientId)).replace(/@#?AD_Org_ID@/gi, '0').replace(/@#?AD_User_ID@/gi, String(st0.userId)).replace(/@#?AD_Role_ID@/gi, String(st0.roleId)); if (wc.indexOf('@') >= 0) { unresolved++; return '1=2'; } return wc; };
    const conds = async (d) => { const c = [fill(d.win)].filter(Boolean); if (await hasCol(d.table, 'ad_client_id')) c.push('AD_Client_ID IN (0,' + st0.clientId + ')'); if (st0.roleOrgWhere && await hasCol(d.table, 'ad_org_id')) c.push(st0.roleOrgWhere); return c; };
    const keyRows = [];   // {win, table, pk, reach}
    const byPk = new Map();
    // a key below 0 (a local, not-yet-synced record) is not a digit string: `#-1` is a non-number to the grammar (K6), not a key lookup
    for (const d of dict) { if (!have.has(d.table.toLowerCase()) || !(await hasCol(d.table, d.key.toLowerCase()))) continue;
      const c = await conds(d), rows = await qp('SELECT ' + d.key + ' AS pk FROM ' + d.table + (c.length ? ' WHERE ' + c.map((x) => '(' + x + ')').join(' AND ') : '') + ' ORDER BY 1');
      rows.forEach((r) => { if (r.pk == null || Number(r.pk) < 0) return; const o = { win: d.win, table: d.table, pk: Number(r.pk), reach: on.has(d.win) }; keyRows.push(o); const a = byPk.get(o.pk) || []; a.push(o); byPk.set(o.pk, a); }); }
    const docRows = [];   // every DocumentNo the role's reachable windows admit
    for (const t of RS.targets) { if (!on.has(t.win) || !have.has(t.table.toLowerCase()) || !firstTab[t.win]) continue; const d = { win: t.win, table: t.table }, c = await conds(d);
      (await qp('SELECT documentno AS docno FROM ' + t.table + (c.length ? ' WHERE ' + c.map((x) => '(' + x + ')').join(' AND ') : '') + ' ORDER BY 1')).forEach((r) => { if (r.docno != null && r.docno !== '') docRows.push({ win: t.win, docno: String(r.docno) }); }); }
    const docHit = (n) => docRows.some((r) => up(r.docno).startsWith(up(n)));
    const reach = (pk) => (byPk.get(pk) || []).filter((o) => o.reach);
    k.L('oracle: key rows=' + keyRows.length + ' in ' + new Set(keyRows.map((o) => o.win)).size + ' windows (reachable ' + new Set(keyRows.filter((o) => o.reach).map((o) => o.win)).size + ') · DocumentNo rows=' + docRows.length + ' · window clauses the oracle could not fill=' + unresolved);
    const ask = (q) => pg.evaluate((s) => { const c = window.__idmpHowto.ask(s); const d = c && c.doc; return { doc: d ? { hits: d.hits, total: d.total, more: d.more, none: d.none, opened: d.opened, byKey: !!d.byKey, keyTried: !!d.keyTried, name: d.name } : null, st: window.__idmpHowto.state() }; }, q);
    const setOf = (l) => new Set(l.map((h) => h.win + '|' + h.pk));
    // ---- K2 ----
    const pairs = dict.filter((d) => on.has(d.win) && keyRows.some((o) => o.win === d.win));
    let k2n = 0, k2ok = 0, opened = 0, openedOk = 0, newBad = 0, shadowed = 0; const bad2 = [];
    for (const d of pairs) {
      const mine = keyRows.filter((o) => o.win === d.win), free = mine.filter((o) => !docHit(String(o.pk)));
      if (!free.length) { shadowed++; continue; }
      const pick = free.find((o) => reach(o.pk).length === 1) || free[0], exp = reach(pick.pk), r = await ask('#' + pick.pk), got = r.doc ? setOf(r.doc.hits) : new Set(), wantS = setOf(exp);
      let ok = !!r.doc && !r.doc.none && r.doc.byKey && (exp.length <= A.MAX ? (got.size === wantS.size && [...got].every((x) => wantS.has(x))) : ([...got].every((x) => wantS.has(x)) && r.doc.total >= A.MAX + 1));
      if (exp.length === 1) { opened++; const good = r.doc && r.doc.opened && r.doc.opened.win === pick.win && Number(r.doc.opened.pk) === pick.pk && r.st.win === pick.win && Number(r.st.key) === pick.pk; if (good) openedOk++; else ok = false; if (r.st.newMode) newBad++; }
      k2n++; if (ok) k2ok++; else if (bad2.length < 3) bad2.push('window ' + d.win + ' ' + d.table + ' #' + pick.pk + ' expected ' + [...wantS].slice(0, 4).join(',') + ' got ' + [...got].slice(0, 4).join(',') + ' byKey=' + (r.doc && r.doc.byKey) + ' state=' + JSON.stringify({ win: r.st.win, key: r.st.key }));
    }
    k.L('K2 reachable windows holding rows=' + pairs.length + ' · judged=' + k2n + ' · every key shadowed by a DocumentNo (not judged here, K3 covers shadowing)=' + shadowed + ' · single-hit opens=' + opened + ' of which the page showed that window on that record=' + openedOk + ' · New form open=' + newBad);
    if (!k2n) k.incon('K2', 'VACUOUS: no reachable window holds a key not shadowed by a document'); else k.chk('K2 a key gives the oracle\'s hit set, one hit opens that record (state read), no New form: ' + k2ok + ' of ' + k2n + ' windows (' + openedOk + ' of ' + opened + ' opened)', k2ok === k2n && openedOk === opened && newBad === 0, bad2.join(' ; '));
    // ---- K3: a number that is a DocumentNo of a reachable window AND the key of a (reachable) record ----
    const both = Array.from(new Set(docRows.filter((r) => /^\d{1,15}$/.test(r.docno) && reach(Number(r.docno)).length).map((r) => String(Number(r.docno))))).slice(0, 12);
    let k3ok = 0; const bad3 = [];
    for (const n of both) {
      const wantDocs = docRows.filter((r) => up(r.docno).startsWith(up(n))), r = await ask('#' + n);
      const ok = !!r.doc && !r.doc.byKey && r.doc.hits.every((h) => wantDocs.some((w) => w.win === h.win && up(w.docno) === up(h.docno))) && r.doc.hits.length > 0;
      if (ok) k3ok++; else if (bad3.length < 3) bad3.push('#' + n + ' byKey=' + (r.doc && r.doc.byKey) + ' windows ' + JSON.stringify((r.doc ? r.doc.hits : []).map((h) => h.win)));
    }
    if (!both.length) k.incon('K3', 'VACUOUS: no number is both a DocumentNo and a key in this client'); else k.chk('K3 a number that is a DocumentNo AND a key answers with the document only: ' + k3ok + ' of ' + both.length + ' numbers (' + both.slice(0, 4).join(', ') + ')', k3ok === both.length, bad3.join(' ; '));
    // ---- K4 ----
    let k4ok = 0; const nums4 = ['99999999', '999999999999999'], bad4 = [];
    for (const n of nums4) { const r = await ask('#' + n), none = !!r.doc && r.doc.none && !r.doc.opened && r.doc.keyTried; if (none) k4ok++; else bad4.push('#' + n + ' ' + JSON.stringify(r.doc)); }
    k.chk('K4 an unknown number is refused (none, nothing opened, the key was tried): ' + k4ok + ' of ' + nums4.length, k4ok === nums4.length, bad4.join(' ; '));
    // ---- K5 ----
    const unW = new Set(RS.unWins), unPairs = dict.filter((d) => unW.has(d.win) && keyRows.some((o) => o.win === d.win));
    let k5ok = 0; const bad5 = [];
    for (const d of unPairs) {
      const mine = keyRows.filter((o) => o.win === d.win), pk = (mine.find((o) => reach(o.pk).length === 0) || mine[0]).pk, r = await ask('#' + pk), got = r.doc ? r.doc.hits : [], leak = got.filter((h) => !on.has(h.win) || unW.has(h.win));
      const wantS = setOf(reach(pk)), ok = !!r.doc && leak.length === 0 && (docHit(String(pk)) || (wantS.size ? (got.length > 0 && got.length === wantS.size) : (r.doc.none && got.length === 0)));
      if (ok) k5ok++; else if (bad5.length < 3) bad5.push('window ' + d.win + ' ' + d.table + ' #' + pk + ' hit windows ' + JSON.stringify(got.map((h) => h.win)) + ' leak=' + JSON.stringify(leak.map((h) => h.win)));
    }
    if (!unPairs.length) k.incon('K5', 'VACUOUS: no unreachable window holds rows in this client'); else k.chk('K5 a key of a window the role cannot reach is not shown (no hit outside the menu): ' + k5ok + ' of ' + unPairs.length + ' unreachable windows', k5ok === unPairs.length, bad5.join(' ; '));
    // ---- K6 ----
    let k6ok = 0; const q6 = ['#ABC-1', '#12ab', '#1.5'], bad6 = [];
    for (const q of q6) { const r = await ask(q); if (r.doc && r.doc.none && !r.doc.keyTried && !r.doc.byKey) k6ok++; else bad6.push(q + ' ' + JSON.stringify(r.doc && { none: r.doc.none, keyTried: r.doc.keyTried })); }
    k.chk('K6 a number with a non-digit never reaches the key search: ' + k6ok + ' of ' + q6.length, k6ok === q6.length, bad6.join(' ; '));
    // ---- K7 ----
    const ops1 = await ops(); k.L('K7 kernel_ops before=' + ops0 + ' after=' + ops1);
    if (ops0 === null || ops1 === null) k.incon('K7', 'kernel_ops is not readable from the page: the write count was not measured'); else k.chk('K7 0 writes: kernel_ops ' + ops0 + ' -> ' + ops1 + ' over the whole run', ops0 === ops1);
    k.L('page errors=' + page.errs.length + (page.errs.length ? ' ' + page.errs.slice(0, 2).join(' | ') : ''));
  } finally { if (page) await page.close(); RS.cleanup(); }
  k.end();
})().catch((e) => { console.log('ERROR', e && e.stack || e); process.exitCode = 2; });
