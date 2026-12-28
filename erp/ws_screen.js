// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only
// ⚠ DO NOT REMOVE — ws_screen.js: what a person typing on the screen gets, for a sources-only identity (bim-compiler prompts/ERP_WS_API.md §14 O4). Witness: erp/tests/witness_erp_mcp.js. READ §WS_SCREEN lines.
// ISSUE: the web service saves what it is sent. A screen also runs the dictionary's defaults and callouts, so a line typed there gets QtyOrdered, price, tax; the same line sent by an AI did not.
// WHAT: opens the dictionary's tab for the table (the ported runtime ad_callout.js, nothing new computed here), takes New, enters the given values in field order, returns what the tab holds.
//   The window is the one whose sales/purchase side matches the document; its parent tabs carry the parent records. No table or column name is listed here.
'use strict';
const fs = require('fs'), path = require('path');
const A = require('./ad_callout.js');
fs.readdirSync(path.join(__dirname, 'callouts')).filter(f => /\.js$/.test(f)).sort().forEach(f => { try { require('./callouts/' + f); } catch (e) { console.log('§WS_SCREEN callout file skipped ' + f + ' ' + e.message); } });

const STD = /^(ad_client_id|created|createdby|updated|updatedby|isactive|.*_uu)$/;

function create(host) {
  const q = host.q, one = (sql, p) => q(sql, p || [])[0] || null;
  const table = (name) => one('SELECT ad_table_id AS id, tablename AS n FROM ad_table WHERE lower(tablename)=lower(?)', [name]);
  const rowOf = (t, id) => one('SELECT * FROM ' + t + ' WHERE ' + t + '_id=?', [id]);

  /** The parent records of `row`, top first: the table's parent link columns (AD_Column.IsParent), followed up. */
  function parents(tableName, row) {
    const out = []; let t = tableName, r = row;
    for (let depth = 0; depth < 4; depth++) {
      const link = q("SELECT c.columnname AS c FROM ad_column c JOIN ad_table tb ON tb.ad_table_id=c.ad_table_id WHERE lower(tb.tablename)=lower(?) AND c.isparent='Y' AND c.isactive='Y'", [t]).find(c => Number(r[c.c.toLowerCase()]) > 0);
      if (!link) break;
      const p = table(link.c.replace(/_ID$/i, '')); if (!p) break;
      const prow = rowOf(p.n.toLowerCase(), r[link.c.toLowerCase()]); if (!prow) break;
      out.unshift({ table: p.n, row: prow }); t = p.n; r = prow;
    }
    return out;
  }
  /** Sales or purchase: the record's own flag, else a parent's, else its document type's. */
  function side(row, chain) {
    for (const r of [row].concat(chain.map(c => c.row).reverse())) if (r.issotrx === 'Y' || r.issotrx === 'N') return r.issotrx;
    const dt = row.c_doctypetarget_id || row.c_doctype_id, d = dt ? one('SELECT issotrx AS s FROM c_doctype WHERE c_doctype_id=?', [dt]) : null;
    return d ? d.s : null;
  }
  /** The tab a person would enter this on: writable, in a window of that side, whose parent tabs are the parents' tables; the lowest id of those. */
  function tabFor(tableName, chain, issotrx) {
    const tabs = q("SELECT t.ad_tab_id AS id, t.ad_window_id AS win, t.tablevel AS lvl, t.seqno AS seq, w.issotrx AS so FROM ad_tab t JOIN ad_table tb ON tb.ad_table_id=t.ad_table_id JOIN ad_window w ON w.ad_window_id=t.ad_window_id WHERE lower(tb.tablename)=lower(?) AND t.isactive='Y' AND t.isreadonly='N' AND w.isactive='Y' ORDER BY t.tablevel, t.ad_tab_id", [tableName]);
    for (const tab of tabs.filter(t => !issotrx || t.so === issotrx).concat(tabs)) {
      const up = []; let lvl = Number(tab.lvl);
      for (let i = chain.length - 1; i >= 0; i--) {
        const p = one("SELECT t.ad_tab_id AS id, t.tablevel AS lvl FROM ad_tab t JOIN ad_table tb ON tb.ad_table_id=t.ad_table_id WHERE t.ad_window_id=? AND lower(tb.tablename)=lower(?) AND t.tablevel<? AND t.isactive='Y' ORDER BY t.tablevel DESC, t.seqno", [tab.win, chain[i].table, lvl]);
        if (!p) break; up.unshift({ id: p.id, row: chain[i].row }); lvl = Number(p.lvl);
      }
      if (up.length === chain.length) return { id: tab.id, win: tab.win, so: tab.so, up };
    }
    return null;
  }

  /**
   * @param {object} env the session's env (ws_kernel env) @param {string} tableName @param {object} given values sent, lower-case keys
   * @param {object|null} current the stored row for a change, null for a new record
   * @returns {object|null} column -> value the screen would hold beyond what was sent; null = no screen for this table
   */
  function fill(env, tableName, given, current) {
    const chain = parents(tableName, current || given), issotrx = side(Object.assign({}, current || {}, given), chain), pick = tabFor(tableName, chain, issotrx);
    if (!pick) { console.log('§WS_SCREEN ' + tableName + ' no screen: values saved as sent'); return null; }
    const login = A.sessionContext(env), ctx = new A.Ctx(), W = 1;
    login.keys().forEach(k => ctx.setProperty(k, login.getProperty(k)));
    A.Env.setContext(ctx, W, 'IsSOTrx', issotrx || pick.so || 'Y');
    let parent = null;
    pick.up.forEach((p, i) => { const pt = A.openTab(p.id, { ctx, windowNo: W, tabNo: i, parentTab: parent }); if (pt) { pt.load(p.row, false); pt.updateWindowContext = false; parent = pt; } });
    const tab = A.openTab(pick.id, { ctx, windowNo: W, tabNo: pick.up.length, parentTab: parent });
    if (!tab) return null;
    if (current) tab.load(current, false);
    else {   // New: the defaults, the parent link, then the callouts that run on New
      const link = {}; if (chain.length) { const c = chain[chain.length - 1].table.toLowerCase() + '_id'; link[c] = given[c]; }
      tab.load(link, true); tab.dataNewCallouts();
    }
    tab.getFields().forEach(f => { const c = f.getColumnName().toLowerCase(); if (Object.prototype.hasOwnProperty.call(given, c)) tab.setValue(f.getColumnName(), given[c]); });
    const out = {};
    tab.getFields().forEach(f => {
      const c = f.getColumnName().toLowerCase(), v = tab.getValue(f.getColumnName());
      if (Object.prototype.hasOwnProperty.call(given, c) || STD.test(c) || f.isKey() || v === null || v === undefined || v === '') return;
      const s = A.stored(v); if (s !== null && s !== undefined && (!current || String(current[c]) !== String(s))) out[c] = s;
    });
    console.log('§WS_SCREEN ' + tableName + ' tab=' + pick.id + ' side=' + issotrx + ' sent=' + Object.keys(given).length + ' filled=' + Object.keys(out).length + (tab.msgs.length ? ' messages=' + tab.msgs.join(';') : ''));
    return out;
  }
  return { fill };
}
module.exports = { create };
