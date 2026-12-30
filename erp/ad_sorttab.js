// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_sorttab.js — a sort tab (AD_Tab.IsSortTab): two lists and four buttons, as legacy has it (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-WINDOWBODY; Witness W-LF-WINDOWBODY).
//   Port of org.adempiere.ui.zk/WEB-INF/src/org/adempiere/webui/adwindow/ADSortTab.java: dynInit :187-282 (what the lists show, read from the dictionary), loadData :405-520,
//   the moves :556-706, saveData :738-845. Loaded on first use by idempiere.html, which reads the rows and writes the changes; nothing here names a window, tab or table
//   but the one legacy itself names (AD_PrintFormatItem, :430-436). `changed` is needSave (:1072).
(function (root) {
  'use strict';
  function yes(v) { return v === 'Y' || v === true || v === 1; }
  // META — the dictionary's rows of the sort column, the yes-no column, the parent, key and identifier columns (:187-196), in SeqNo order
  function metaSql(tableId, orderId, yesNoId) {
    return 'SELECT t.tablename AS t, c.ad_column_id AS id, c.columnname AS n, e.name AS label, c.isparent AS p, c.iskey AS k, c.isidentifier AS i, c.columnsql AS q FROM ad_table t JOIN ad_column c ON c.ad_table_id=t.ad_table_id JOIN ad_element e ON e.ad_element_id=c.ad_element_id'
      + ' WHERE t.ad_table_id=' + Number(tableId) + ' AND (c.ad_column_id=' + (Number(orderId) || 0) + ' OR c.ad_column_id=' + (Number(yesNoId) || 0) + " OR c.isparent='Y' OR c.iskey='Y' OR c.isidentifier='Y') ORDER BY c.seqno IS NULL, c.seqno";
  }
  function describe(rows, orderId, yesNoId) {   // :210-270
    var d = { table: null, order: null, orderLabel: '', yesNo: null, parent: null, key: null, idents: [] };
    (rows || []).forEach(function (r) {
      d.table = r.t;
      if (Number(r.id) === Number(orderId)) { d.order = r.n; d.orderLabel = r.label; } else if (yesNoId && Number(r.id) === Number(yesNoId)) d.yesNo = r.n;
      else if (yes(r.p)) d.parent = r.n; else if (yes(r.k)) d.key = r.n;
      if (yes(r.i)) d.idents.push(r.q ? '(' + String(r.q).split(r.t + '.').join('t.') + ')' : 't.' + r.n);
    });
    return d;
  }
  // rowsSql — :413-460. o = { parentId, clientId, sep (IDENTIFIER_SEPARATOR), reportViewId }
  function rowsSql(d, o) {
    var id = d.idents.map(function (x) { return "COALESCE(" + x + ",'')"; }).join(" || '" + String(o.sep == null ? '_' : o.sep).replace(/'/g, "''") + "' || ") || 'NULL';
    var s = 'SELECT t.' + d.key + ' AS k, ' + id + ' AS n, t.' + d.order + ' AS s, t.ad_client_id AS c, t.ad_org_id AS o, ' + (d.yesNo ? 't.' + d.yesNo : 'NULL') + ' AS y FROM ' + d.table + ' t WHERE ' + (d.parent ? 't.' + d.parent + '=' + (Number(o.parentId) || 0) : '1=1');
    var rv = Number(o.reportViewId) || 0;
    if (d.table === 'AD_PrintFormatItem' && rv > 0) s += ' AND (t.ad_column_id IN (SELECT ad_column_id FROM ad_reportview_column WHERE ad_reportview_id=' + rv + " AND isactive='Y') OR (SELECT count(*) FROM ad_reportview_column WHERE ad_reportview_id=" + rv + " AND isactive='Y')=0)";   // LEGACY: ADSortTab.java:434
    return s + ' AND t.ad_client_id IN (0,' + (Number(o.clientId) || 0) + ')';
  }
  // load — the two lists (:461-520): the yes rows by number (no number last), then name; the others by name; one yes row the role may not change makes the whole tab read-only
  function load(d, rows, canUpdate, collate) {
    var cmp = collate || function (a, b) { return a < b ? -1 : a > b ? 1 : 0; }, nul = function (v) { return v == null || v === '' ? Infinity : Number(v); }, st = { d: d, no: [], yes: [], selNo: [], selYes: [], changed: false, readWrite: true };
    (rows || []).map(function (r, i) { return { r: r, i: i }; }).sort(function (a, b) {
      if (d.yesNo) { var x = yes(a.r.y), y = yes(b.r.y); if (x !== y) return x ? -1 : 1; }
      var p = nul(a.r.s), q = nul(b.r.s); return p !== q ? (p < q ? -1 : 1) : cmp(String(a.r.n == null ? '' : a.r.n), String(b.r.n == null ? '' : b.r.n)) || a.i - b.i;
    }).forEach(function (x) {
      var r = x.r, seq = Math.trunc(Number(r.s) || 0), y = d.yesNo ? yes(r.y) : seq !== 0, e = { key: r.k, name: r.n == null || String(r.n).trim() === '' ? '<' + r.k + '>' : String(r.n), sort: seq, yes: y, upd: !!canUpdate(Number(r.c), Number(r.o)) };
      if (y) st.yes.push(e); else st.no.splice(place(st.no, e.name), 0, e); if (y && !e.upd) st.readWrite = false;
    });
    return st;
  }
  // place — noModel.addElement :146-160: the available list is kept in String.compareTo order, an equal name going in where Arrays.binarySearch meets it
  function place(list, name) { var lo = 0, hi = list.length - 1; while (lo <= hi) { var m = (lo + hi) >>> 1, n = list[m].name; if (n < name) lo = m + 1; else if (n > name) hi = m - 1; else return m; } return lo; }
  function picked(list, sel) { return sel.map(function (i) { return list[i]; }).filter(Boolean); }
  // across — migrateValueAcrossLists :556-575, migrateLists :583-616: every selected item goes in at the place of the other list's selected item (else at the top), one after the other, so the last one stands first
  function across(st, toYes, at) {
    var from = toYes ? st.no : st.yes, to = toYes ? st.yes : st.no, selFrom = toYes ? st.selNo : st.selYes, selTo = toYes ? st.selYes : st.selNo, end = at != null ? at : selTo.length ? selTo[0] : 0, keep = picked(to, selTo);
    picked(from, selFrom).forEach(function (e) { if (!e.upd) return; from.splice(from.indexOf(e), 1); to.splice(Math.min(end, to.length), 0, e); });
    st.selNo = []; st.selYes = []; st[toYes ? 'selYes' : 'selNo'] = keep.map(function (e) { return to.indexOf(e); });
    st.changed = true; return st;
  }
  // step — migrateValueWithinYesList(Event) :622-688: up (-1) or down (+1); a row at the edge stops the move
  function step(st, by) {
    var idx = st.selYes.slice().sort(function (a, b) { return a - b; }), change = false, i, k, t; if (!idx.length) return st;
    for (i = by < 0 ? 0 : idx.length - 1; by < 0 ? i < idx.length : i >= 0; i -= by) {
      k = idx[i]; if (by < 0 ? k === 0 : k >= st.yes.length - 1) break; if (!st.yes[k].upd || !st.yes[k + by].upd) break;
      t = st.yes[k]; st.yes[k] = st.yes[k + by]; st.yes[k + by] = t; idx[i] = k + by; change = true;
    }
    if (change) { st.selYes = idx; st.changed = true; } return st;
  }
  // within — a drop inside the yes list :697-716: each dragged item goes in before the item it was dropped on
  function within(st, at) {
    var end = st.yes[at], sel = picked(st.yes, st.selYes); if (!end) return st;
    sel.forEach(function (e) { if (e === end) return; st.yes.splice(st.yes.indexOf(e), 1); st.yes.splice(st.yes.indexOf(end), 0, e); });
    st.selYes = []; st.changed = true; return st;
  }
  // changes — saveData :738-845: the rows to write, in legacy's order: the available ones that had a number or were chosen get 0 (and N), the chosen ones 10, 20, 30 … (and Y); a row already so is not written
  function changes(st) {
    var out = [], n = 0, put = function (e, seq, y) { var c = {}; c[st.d.order.toLowerCase()] = seq; if (st.d.yesNo) c[st.d.yesNo.toLowerCase()] = y ? 'Y' : 'N'; out.push({ key: e.key, name: e.name, changes: c, item: e, sort: seq, yes: y }); };
    st.no.forEach(function (e) { if (e.upd && !(e.sort === 0 && (!st.d.yesNo || !e.yes))) put(e, 0, false); });
    st.yes.forEach(function (e) { if (!e.upd) return; n += 10; if (!(e.sort === n && (!st.d.yesNo || e.yes))) put(e, n, true); });
    return out;
  }
  function saved(st, list) { list.forEach(function (c) { c.item.sort = c.sort; c.item.yes = c.yes; }); st.changed = false; return st; }
  // click — a ZK list with several selectable rows: a plain click takes one, Ctrl adds or takes away, Shift takes the range
  function click(st, side, i, ev) {
    var k = side === 'yes' ? 'selYes' : 'selNo', s = st[k];
    if (ev && ev.shiftKey && s.length) { var a = Math.min(s[0], i), b = Math.max(s[0], i); st[k] = []; for (var j = a; j <= b; j++) st[k].push(j); if (s[0] !== st[k][0]) st[k].reverse(); }
    else if (ev && (ev.ctrlKey || ev.metaKey)) { var at = s.indexOf(i); if (at >= 0) s.splice(at, 1); else s.push(i); } else st[k] = [i];
    return st;
  }
  // draw — init() :288-399. o = { available: the left head's label, off (no parent record: resetDetailForNewParentRecord :1141), changed: fn, icon: fn(name) -> element }
  function draw(host, st, o) {
    var D = host.ownerDocument, el = function (t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, off = o.off || !st.readWrite; host.innerHTML = '';
    var box = el('div', 'idmp-sorttab' + (off ? ' off' : '')), redraw = function (was) { draw(host, st, o); if (st.changed && (!was || st.undone)) o.changed(true); };
    [['no', o.available, [['MoveLeft', function () { across(st, false); }], ['MoveRight', function () { across(st, true); }]]], ['yes', st.d.orderLabel, [['MoveUp', function () { step(st, -1); }], ['MoveDown', function () { step(st, 1); }]]]].forEach(function (L) {
      var side = L[0], list = el('div', 'st-list'), head = el('div', 'st-head'), hb = el('span', 'st-btns'), body = el('div', 'st-body'), sel = side === 'yes' ? st.selYes : st.selNo; list.setAttribute('data-sort-list', side);
      head.appendChild(el('span', 'st-label', L[1]));
      L[2].forEach(function (b) { var x = el('button'); x.type = 'button'; x.setAttribute('data-sort-btn', b[0]); x.appendChild(o.icon(b[0])); x.disabled = !!off; x.addEventListener('click', function () { var was = st.changed; b[1](); redraw(was); }); hb.appendChild(x); });
      head.appendChild(hb); list.appendChild(head); list.appendChild(body);
      st[side].forEach(function (e, i) {
        var r = el('div', 'st-row' + (sel.indexOf(i) >= 0 ? ' sel' : ''), e.name); r.setAttribute('data-key', e.key); body.appendChild(r); if (off) return; r.draggable = true;
        r.addEventListener('click', function (ev) { click(st, side, i, ev); draw(host, st, o); });
        r.addEventListener('dblclick', function () { var was = st.changed; click(st, side, i); across(st, side === 'no'); if (side === 'no') st.selYes = [st.yes.indexOf(e)]; redraw(was); });   // a row brought over by a double click stands chosen, one taken out does not (recorded)
        r.addEventListener('dragstart', function (ev) { if (sel.indexOf(i) < 0) click(st, side, i, { ctrlKey: true }); st._drag = side; ev.dataTransfer.setData('text/plain', String(e.key)); ev.dataTransfer.effectAllowed = 'move'; });
        r.addEventListener('dragover', function (ev) { if (st._drag) ev.preventDefault(); });
        r.addEventListener('drop', function (ev) { ev.preventDefault(); var was = st.changed, f = st._drag; st._drag = null; if (!f) return; if (f !== side) across(st, side === 'yes', i); else if (side === 'yes') within(st, i); redraw(was); });   // DragListener :980-1023
      });
      box.appendChild(list);
    });
    host.appendChild(box);
  }
  var api = { metaSql: metaSql, describe: describe, rowsSql: rowsSql, load: load, across: across, step: step, within: within, changes: changes, saved: saved, click: click, draw: draw };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AdSortTab = api;
})(typeof window !== 'undefined' ? window : globalThis);
