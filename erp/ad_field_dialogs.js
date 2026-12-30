// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_field_dialogs.js — the dialogs behind a field's own button, as legacy has them (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-FORMFIELDS; Witness W-LF-FORMFIELDS D, C, E rows). READ THE LOG: §FDLG lines.
//   Ports org.adempiere.webui: window/WLocatorDialog, WAccountDialog, WLocationDialog, WPAttributeDialog + WPAttributeInstance, WImageDialog; the date box's calendar (ZK z-calendar) and the number box's calculator.
//   One function per display type, called by the form's box (crud_overlay.js) and by the info window's criteria; no window is named. o = { anchor, title, value, text, mandatory, ctx, clientId, onOk(id, text), onCancel }.
//   A dialog saves its own row when OK is pressed (legacy: its own transaction): one signed op group (__crud.applyOpGroup); the form's record is saved apart.
(function (g) {
  'use strict';
  function DL() { return g.AdDialog; } function D() { return g.AdDisplay; }
  function log(s) { console.log('§FDLG ' + s); }
  // err(message, detail, noWindow) — Dialog.error (:128): the message, the detail under it; its title is the window's, the application's where legacy passes window 0 (WLocationDialog)
  function head(noWin) { return g.IdmpHost.boxTitle(noWin); }
  function err(message, detail, noWin) { g.AdMessageBox.error(g.AdMessageBox.compose(message, detail), head(noWin)); }
  function q(sql, p) { return g.AdInfoWindow.query(sql, p || []); }   // base + this session's rows, legacy's SQL converted
  function el(t, cls, txt) { var e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function opts(sel, list, v) { sel.innerHTML = ''; list.forEach(function (o) { var x = el('option', null, o[1]); x.value = o[0]; sel.appendChild(x); }); sel.value = v == null ? '' : String(v); if (sel.selectedIndex < 0 && sel.options.length) sel.selectedIndex = 0; return sel; }
  function ctxNum(c, n) { var v = c ? c[n] != null && c[n] !== '' ? c[n] : c[n.toLowerCase()] : null; return Number(v) || 0; }
  function access(cl) { return 'AD_Client_ID IN (0,' + (Number(cl) || 0) + ')'; }
  function grid(d, w) { var x = el('div', 'dgrid'); x.style.gridTemplateColumns = w || '30% minmax(0,1fr)'; d.body.appendChild(x); return x; }
  function row(gr, label, ctl, must) { var l = el('label', null, label); if (must) l.appendChild(el('i', 'req', '*')); gr.appendChild(l); gr.appendChild(ctl); ctl._lab = l; return ctl; }
  function show(ctl, on) { ctl.style.display = ctl._lab.style.display = on ? '' : 'none'; }
  function text(k, v, ro) { var i = el('input'); i.type = 'text'; i.autocomplete = 'off'; i.value = v == null ? '' : v; i.readOnly = !!ro; i.setAttribute('data-fd', k); return i; }
  function select(k, list, v) { var s = opts(el('select'), list, v); s.setAttribute('data-fd', k); return s; }
  // one signed op group of new rows and changes; refs between them as { __opRef: i }
  function mk(table, f) { var C = g.__crud.core, ks = Object.keys(f).filter(function (k) { return f[k] != null && f[k] !== ''; }), v = {}; ks.forEach(function (k) { v[k] = f[k]; });
    var op = C.buildOp('create', { key: table, fields: ks.map(function (k) { return { col: k, type: /_id$/.test(k) || /^(valuenumber|currentnext)$/.test(k) ? 'number' : 'string' }; }) }, v, null, { orgId: f.ad_org_id != null ? f.ad_org_id : 0 }); ks.forEach(function (k) { if (typeof f[k] === 'object') op.fields[k] = f[k]; }); return op; }
  function change(table, id, old, now) { var c = {}; Object.keys(now).forEach(function (k) { var a = old[k] == null ? null : old[k], b = now[k] == null || now[k] === '' ? null : now[k]; if (String(a == null ? '' : a) !== String(b == null ? '' : b)) c[k] = { old: a, new: b }; }); return Object.keys(c).length ? { op_type: 'CRUD_UPDATE', key: table, table: table, verb: 'update', id: id, changes: c } : null; }
  function commit(ops, cb) { ops = ops.filter(Boolean); if (!ops.length) { cb(true, []); return; } g.__crud.applyOpGroup(ops, function (r) { var ok = !!(r && r.committed); log('commit ops=' + ops.length + ' ok=' + ok + (ok ? ' gid=' + r.gid + ' verifyChain=' + (r.verifyOk ? 'ok' : 'FAIL') : ' reason=' + (r && r.reason))); if (!ok) err(DL().msg('SaveError', 'Could not save changes'), r && r.reason); cb(ok, ok ? (r.ids || []).map(function (i) { return -Number(i); }) : []); }); }   // crud_core.listTip: a created row's key is -opId
  function fillMandatory(names) { err(DL().msg('FillMandatory', 'Fill mandatory fields: '), names.join(' - ')); }

  // ── WLocatorDialog (260 x 350, a popup without a title): the warehouse's locators, or a new one
  function locator(o) {
    var m = DL().msg, t = DL().translate, e = DL().element, wh = ctxNum(o.ctx, 'M_Warehouse_ID'), pid = ctxNum(o.ctx, 'M_Product_ID'), c = access(o.clientId);
    var wOnly = wh;   // getOnly_Warehouse_ID: the window's warehouse; MLocatorLookup.run :384-415
    var list = q('SELECT l.m_locator_id AS k, l.value AS n FROM m_locator l JOIN m_warehouse w ON w.m_warehouse_id=l.m_warehouse_id WHERE l.isactive=\'Y\' AND w.isactive=\'Y\' AND l.' + c + (wOnly ? ' AND l.m_warehouse_id=' + wOnly : '') +
      (o.productOnly && pid ? " AND (l.isdefault='Y' OR EXISTS (SELECT 1 FROM m_product p WHERE p.m_locator_id=l.m_locator_id AND p.m_product_id=" + pid + ') OR EXISTS (SELECT 1 FROM m_storage s WHERE s.m_locator_id=l.m_locator_id AND s.m_product_id=' + pid + '))' : '') + ' ORDER BY ' + (wOnly ? '' : 'w.name,') + 'l.value');
    if (!list.length) { err(m('DRP-001', 'No Warehouse')); return null; }
    var d = DL().open({ id: 'idmp-locator', cls: 'locator-dialog', anchor: o.anchor, width: 260, height: 350, onOk: ok, onClose: function (w) { if (w !== 'ok' && o.onCancel) o.onCancel(); } }), gr = grid(d); gr.classList.add('left');
    var L = row(gr, t('M_Locator_ID'), select('locator', (o.mandatory ? [] : [['', '']]).concat(list.map(function (x) { return [x.k, x.n]; })), o.value)), nl = el('label'), nw = el('input'); nw.type = 'checkbox'; nw.setAttribute('data-fd', 'new'); nl.style.textAlign = 'left'; nl.appendChild(nw); nl.appendChild(document.createTextNode(' ' + m('CreateNew', 'Create New Record'))); gr.appendChild(el('span')); gr.appendChild(nl);
    var W1 = row(gr, t('M_Warehouse_ID'), select('m_warehouse_id', q('SELECT m_warehouse_id AS k, name AS n FROM m_warehouse WHERE ' + c + (wOnly ? ' AND m_warehouse_id=' + wOnly : '') + ' ORDER BY 2').map(function (x) { return [x.k, x.n]; }))), W2 = row(gr, t('M_Warehouse_ID'), text('warehouse', '', true));
    var T1 = row(gr, e('M_LocatorType_ID'), select('m_locatortype_id', [['', '']].concat(q("SELECT m_locatortype_id AS k, name AS n FROM m_locatortype WHERE isactive='Y' AND " + c + ' ORDER BY 2').map(function (x) { return [x.k, x.n]; })))), T2 = row(gr, e('M_LocatorType_ID'), text('locatortype', '', true));
    var X = row(gr, e('X'), text('x')), Y = row(gr, e('Y'), text('y')), Z = row(gr, e('Z'), text('z')), K = row(gr, t('Value'), text('value'));
    function disp() { var r = L.value ? q('SELECT l.*, w.name AS wn, y.name AS tn FROM m_locator l JOIN m_warehouse w ON w.m_warehouse_id=l.m_warehouse_id LEFT JOIN m_locatortype y ON y.m_locatortype_id=l.m_locatortype_id WHERE l.m_locator_id=?', [Number(L.value)])[0] : null; if (!r) return; W2.value = r.wn || ''; T2.value = r.tn || ''; X.value = r.x || ''; Y.value = r.y || ''; Z.value = r.z || ''; K.value = r.value || ''; W1.value = r.m_warehouse_id; T1.value = r.m_locatortype_id || ''; }
    function mode() { var on = nw.checked; show(W1, on); show(W2, !on); show(T1, on); show(T2, !on); [X, Y, Z, K].forEach(function (i) { i.readOnly = !on; }); }
    function whs() { return q('SELECT value, separator, ad_org_id FROM m_warehouse WHERE m_warehouse_id=?', [Number(W1.value) || 0])[0]; }
    function key() { var w = whs(); if (nw.checked && w) K.value = [w.value, X.value, Y.value, Z.value].join(w.separator == null ? '.' : w.separator); }   // createValue
    L.onchange = disp; nw.onchange = mode; W1.onchange = X.onchange = Y.onchange = Z.onchange = key; disp(); mode();
    function ok() {
      if (!nw.checked) { o.onOk(L.value, L.selectedOptions[0] ? L.selectedOptions[0].textContent : ''); return true; }
      var miss = [[W1, t('M_Warehouse_ID')], [K, t('Value')], [X, e('X')], [Y, e('Y')], [Z, e('Z')]].filter(function (p) { return !p[0].value; }).map(function (p) { return p[1]; }); if (miss.length) { fillMandatory(miss); return false; }
      var old = q("SELECT m_locator_id AS k, value AS n FROM m_locator WHERE isactive='Y' AND m_warehouse_id=? AND x=? AND y=? AND z=?", [Number(W1.value), X.value, Y.value, Z.value])[0]; if (old) { o.onOk(old.k, old.n); return true; }   // MLocator.get :145-183
      commit([mk('m_locator', { ad_org_id: Number(whs().ad_org_id) || 0, m_warehouse_id: Number(W1.value), value: K.value, x: X.value, y: Y.value, z: Z.value, priorityno: 50, isdefault: 'N', isactive: 'Y', m_locatortype_id: T1.value ? Number(T1.value) : null })], function (good, ids) { if (good) { o.onOk(ids[0], K.value); d.close('ok'); } }); return false;
    }
    log('locator rows=' + list.length + ' warehouse=' + wOnly + ' value=' + (o.value || '')); return d;
  }

  // ── WAccountDialog (750 x 500): the schema's elements as parameters, the combinations found, a new combination saved from them
  var ELEM = { OO: 'AD_Org_ID', AC: 'Account_ID', SA: 'C_SubAcct_ID', PR: 'M_Product_ID', BP: 'C_BPartner_ID', MC: 'C_Campaign_ID', LF: 'C_LocFrom_ID', LT: 'C_LocTo_ID', PJ: 'C_Project_ID', SR: 'C_SalesRegion_ID', OT: 'AD_OrgTrx_ID', AY: 'C_Activity_ID', U1: 'User1_ID', U2: 'User2_ID' };   // MAcctSchemaElement.ELEMENTTYPE_*
  function account(o) {
    var as = ctxNum(o.ctx, 'C_AcctSchema_ID') || ctxNum(o.ctx, '$C_AcctSchema_ID'), c = access(o.clientId), m = DL().msg;
    if (o.text != null && o.text !== '' && o.text !== '%') {   // cmd_text: an alias or a combination that begins so; only one is taken
      var like = o.text.toUpperCase() + (/%$/.test(o.text) ? '' : '%'), h = q('SELECT c_validcombination_id AS k, combination AS n FROM c_validcombination WHERE c_acctschema_id=? AND (UPPER(alias) LIKE ? OR UPPER(combination) LIKE ?) AND ' + c, [as, like, like]); if (h.length === 1) { log('account text="' + o.text + '" key=' + h[0].k); o.onOk(h[0].k, h[0].n); return null; } }
    var S = q('SELECT s.name, s.hasalias, s.gaap FROM c_acctschema s WHERE s.c_acctschema_id=?', [as])[0]; if (!S) return null;
    var el0 = q("SELECT elementtype AS t, name AS n, ismandatory AS m FROM c_acctschema_element WHERE c_acctschema_id=? AND isactive='Y' ORDER BY seqno", [as]).filter(function (x) { return ELEM[x.t]; });
    var F = q("SELECT c.columnname AS c, f.name AS n, COALESCE(f.ad_reference_id,c.ad_reference_id) AS r, COALESCE(f.ad_reference_value_id,c.ad_reference_value_id) AS v, f.isdisplayedgrid AS d, f.displaylogic AS dl FROM ad_field f JOIN ad_column c ON c.ad_column_id=f.ad_column_id WHERE f.isactive='Y' AND f.ad_tab_id=(SELECT MIN(t.ad_tab_id) FROM ad_tab t JOIN ad_window w ON w.ad_window_id=t.ad_window_id WHERE t.ad_window_id=153 AND t.seqno=10) ORDER BY f.seqnogrid, f.seqno"), by = {}; F.forEach(function (f) { by[f.c] = f; });   // SystemIDs.WINDOW_ACCOUNTCOMBINATION
    var taken = null, d = DL().open({ id: 'idmp-account', cls: 'account-dialog', title: o.title, width: 750, height: 500, max: true, closable: false, onOk: ok, onClose: function (w) { if (w === 'ok') o.onOk(taken.k, taken.n); else if (o.onCancel) o.onCancel(); } });
    var top = el('div'), gr = el('div', 'dgrid'), tb = el('div'); top.style.cssText = 'display:flex;align-items:flex-start;flex:0 0 auto'; gr.style.cssText = 'flex:1;grid-template-columns:auto minmax(0,1fr) auto minmax(0,1fr);padding:10px'; tb.style.cssText = 'display:flex;gap:2px;padding:10px 5px'; top.appendChild(gr); top.appendChild(tb); d.body.appendChild(top);
    var P = {}, desc = el('div'), res = el('div', 'iwgrid'), st = el('div', 'iwstat'), rows = [], cur = null; desc.style.cssText = 'grid-column:1 / -1;font-style:italic;min-height:16px';
    if (S.hasalias === 'Y') P.Alias = row(gr, by.Alias ? by.Alias.n : 'Alias', text('Alias')); P.Combination = row(gr, by.Combination ? by.Combination.n : 'Combination', text('Combination'));
    if (S.hasalias !== 'Y') { gr.appendChild(el('span')); gr.appendChild(el('span')); }
    el0.forEach(function (x) { var col = ELEM[x.t], f = by[col] || { n: x.n, r: 19 }; P[col] = row(gr, f.n, lookBox(col, f, o)); });
    gr.appendChild(desc); d.body.appendChild(res); st.appendChild(el('span', null, 'AcctSchema[' + as + '-' + S.name + ']')); var cnt = el('span', 'n'); st.appendChild(cnt); d.win.appendChild(st);
    [['refresh', 'Refresh', 'redo2', function () { find(true); }], ['ignore', 'Ignore', 'undo2', function () { Object.keys(P).forEach(function (k) { put(k, ''); }); desc.textContent = ''; }], ['save', 'AccountNewUpdate', 'save', function () { save(function () {}); }]].forEach(function (b) { var x = DL().button({ key: b[0], title: m(b[1]), ico: b[2], on: b[3] }); x.style.minWidth = '42px'; tb.appendChild(x); });
    function val(k) { return P[k] ? P[k].get ? P[k].get() : P[k].value.trim() : ''; } function put(k, v) { if (!P[k]) return; if (P[k].set) P[k].set(v); else P[k].value = v == null ? '' : v; }
    var shown = F.filter(function (f) { return f.d === 'Y'; }), on = {}; shown.forEach(function (f) { on[f.c] = !f.dl || !g.AdEvaluator || g.AdEvaluator.evaluate(f.dl, null, o.ctx || {}) !== false; });   // the tab's grid: every column shown in the grid (GridView.setupFields :453-459; initAccount's setDisplayed(false) does not reach it), a select and an indicator column before them (setupColumns :682-708); a cell its display logic hides is blank
    function draw() { res.innerHTML = '<table><thead><tr><th style="width:22px"></th><th style="width:22px"></th>' + shown.map(function (f) { return '<th>' + esc(f.n) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r, i) { return '<tr data-key="' + r.c_validcombination_id + '" data-i="' + i + '"' + (r === cur ? ' class="sel"' : '') + '><td></td><td></td>' + shown.map(function (f) { return '<td>' + esc(on[f.c] ? cell(f, r[f.c.toLowerCase()]) : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
      res.querySelectorAll('tbody tr').forEach(function (tr) { tr.onclick = function () { cur = rows[Number(tr.getAttribute('data-i'))]; desc.textContent = cur.description || ''; res.querySelectorAll('tr.sel').forEach(function (x) { x.classList.remove('sel'); }); tr.classList.add('sel'); }; tr.ondblclick = function () { tr.onclick(); d.ok.click(); }; }); }
    function ask(w, p) { rows = q('SELECT * FROM c_validcombination WHERE c_acctschema_id=? AND ' + c + (w ? ' AND ' + w : '') + ' ORDER BY combination', [as].concat(p || [])); cur = rows[0] || null; desc.textContent = cur ? cur.description || '' : ''; draw(); }
    function find(alias) { var w = [], p = []; if (alias) ['Alias', 'Combination'].forEach(function (k) { var v = val(k); if (v) { w.push('UPPER(' + k + ') LIKE ?'); p.push(v.toUpperCase() + (/%$/.test(v) ? '' : '%')); } }); el0.forEach(function (x) { var k = ELEM[x.t], v = val(k); if (v !== '') { w.push(k + '=?'); p.push(Number(v)); } }); ask(w.join(' AND '), p); cnt.textContent = rows.length; log('account find rows=' + rows.length + ' where=' + w.join(' AND ')); }
    function load(r) { Object.keys(P).forEach(function (k) { put(k, r ? r[k.toLowerCase()] : ''); }); desc.textContent = r ? r.description || '' : ''; }
    var base = null; if (Number(o.value)) { ask('c_validcombination_id=?', [Number(o.value)]); base = cur; load(cur); } else { rows = []; draw(); }
    // action_Save: the mandatory elements, an equal combination (its alias updated), else a new one with the texts of MAccount.setValueDescription
    function save(done) {
      var miss = el0.filter(function (x) { return x.m === 'Y' && val(ELEM[x.t]) === ''; }).map(function (x) { return x.n; }); if (!miss.length) ['AD_Org_ID', 'Account_ID'].forEach(function (k) { if (val(k) === '') miss.push(DL().element(k)); }); if (miss.length) { err(m('FillMandatory', 'Fill mandatory fields: '), miss.join(', ')); return; }
      var w = [], p = [as]; el0.forEach(function (x) { var k = ELEM[x.t], v = val(k); if (v === '') w.push(k + ' IS NULL'); else { w.push(k + '=?'); p.push(Number(v)); } }); var ex = q('SELECT * FROM c_validcombination WHERE c_acctschema_id=? AND ' + w.join(' AND ') + ' AND AD_Client_ID=' + (Number(o.clientId) || 0), p)[0], al = val('Alias'), end = function () { find(false); if (cur) load(cur); base = cur; done(cur); };
      if (ex) { commit([P.Alias ? change('c_validcombination', ex.c_validcombination_id, { alias: ex.alias }, { alias: al }) : null], end); return; }
      var f = { ad_org_id: 0, c_acctschema_id: as, isactive: 'Y', isfullyqualified: 'Y', alias: al }; el0.forEach(function (x) { var v = val(ELEM[x.t]); if (v !== '') f[ELEM[x.t].toLowerCase()] = Number(v); }); var T = texts(f, el0, o); f.combination = T[0]; f.description = T[1]; commit([mk('c_validcombination', f)], function (good) { if (good) end(); });
    }
    function ok() {
      var dirty = el0.some(function (x) { var k = ELEM[x.t]; return String(base && base[k.toLowerCase()] != null ? base[k.toLowerCase()] : '') !== String(val(k)); }), fin = function () { if (!cur) return; taken = { k: cur.c_validcombination_id, n: cur.combination }; d.close('ok'); };
      if (dirty) g.AdMessageBox.ask(m('CreateNewAccountCombination?', ''), head(), function (y) { if (y) save(function (r) { if (r) fin(); }); }); else { if (cur) fin(); else d.close('cancel'); } return false;
    }
    log('account schema=' + as + ' elements=' + el0.map(function (x) { return x.t; }).join(',') + ' value=' + (o.value || '')); return d;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); }
  function cell(f, v) { if (v == null || v === '') return ''; var r = Number(f.r); if (r === 20) return v === 'Y' ? '☑' : '☐'; if (/_ID$/.test(f.c)) { var t = name(f.c, r, f.v, v); return t == null ? '' : t; } var x = D().text(r, v); return x != null ? x : v; }
  function name(col, r, vid, v) { var li = g.ADData.lookupInfo(g.__idmpDb, col, r === 18 || r === 30 ? r : 19, vid); if (!li) return null; var x = q('SELECT ' + li.expr + ' AS n FROM ' + li.table + ' L0 WHERE L0.' + li.key + '=?', [v])[0]; return x ? String(x.n).replace(/^_/, '') : null; }
  // MAccount.setValueDescription: each element's value for the combination, its name for the description, "_" where it has none, joined by the schema's separator
  function texts(f, els, o) { var as = q('SELECT separator AS s FROM c_acctschema WHERE c_acctschema_id=?', [f.c_acctschema_id])[0], sep = as && as.s ? as.s : '-', a = [], b = [];
    els.forEach(function (x) { var k = x.t === 'LT' && f.c_locto_id ? 'C_LocFrom_ID' : ELEM[x.t], v = f[k.toLowerCase()], t = /^L[FT]$/.test(x.t) ? 'c_location' : x.t === 'AC' || x.t === 'U1' || x.t === 'U2' ? 'c_elementvalue' : x.t === 'OT' ? 'ad_org' : k.replace(/_ID$/, '').toLowerCase(), one = null; if (v != null) try { one = q('SELECT * FROM ' + t + ' WHERE ' + t + '_id=?', [v])[0]; } catch (e) {} if (!one) { if (x.t === 'OO') { a.push('*'); b.push('*'); } else { a.push('_'); b.push('_'); } return; } if (/^L[FT]$/.test(x.t)) { a.push(one.postal); b.push(one.city); return; } a.push(one.value); b.push(one.name); }); return [a.join(sep), b.join(sep)]; }
  // a lookup inside a dialog: a list, or for a Search reference the text box with its info window
  function lookBox(col, f, o) {
    var r = Number(f.r), li = g.ADData.lookupInfo(g.__idmpDb, col, r === 18 || r === 30 ? r : 19, f.v), where = ' WHERE L0.isactive=\'Y\' AND L0.' + access(o.clientId);
    if (r !== 30 || !li) { var s = select(col, [['', '']].concat(li ? q('SELECT L0.' + li.key + ' AS k, ' + li.expr + ' AS n FROM ' + li.table + ' L0' + where + ' ORDER BY 2').map(function (x) { return [x.k, x.n]; }) : [])); s.get = function () { return s.value; }; s.set = function (v) { s.value = v == null ? '' : v; }; return s; }
    var box = el('span', 'iwbox'), i = text(col), b = el('button', 'pick'), v = ''; b.type = 'button'; b.innerHTML = '<img src="theme/default/images/' + D().buttonImage(30, li.table) + '16.png" alt="">'; box.appendChild(i); box.appendChild(b);
    box.get = function () { return v; }; box.set = function (x) { v = x == null ? '' : String(x); i.value = v === '' ? '' : name(col, r, f.v, v) || ''; };
    var go = function (typed) { g.AdInfoWindow.search({ id: 'idmp-infowin-2', info: li, column: col, query: i.value, typed: typed, ctx: o.ctx, clientId: o.clientId, onPick: function (ids) { box.set(ids[0]); }, onCancel: function () { box.set(v); } }); };
    b.onclick = function () { go(false); }; i.onchange = function () { if (i.value.trim() === '') box.set(''); else go(true); }; return box;
  }

  // ── WLocationDialog (380 x 420, a popup): the rows stand in the country's own order (C_Country.CaptureSequence; "!" = mandatory); OK saves the address itself
  var LOCF = { A1: 'address1', A2: 'address2', A3: 'address3', A4: 'address4', A5: 'address5', Com: 'comments', C: 'city', P: 'postal', A: 'postal_add', R: 'c_region_id', CO: 'c_country_id' }, LOCL = { address1: 'Address1', address2: 'Address2', address3: 'Address3', address4: 'Address4', address5: 'Address5', comments: 'Comments' };
  function sequence(ds) { return String(ds || '').split('@').map(function (s) { s = s.trim(); var k = /^CO/.test(s) ? 'CO' : /^Com/.test(s) ? 'Com' : (/^A[1-5]/.exec(s) || [])[0] || (/^[CPAR]/.exec(s) || [])[0]; return k ? { f: LOCF[k], must: /!$/.test(s) } : null; }).filter(Boolean); }   // initLocation :566-615: each token between "@", the text between them starts none of these letters
  function defaultCountry(cl) { var a = q('SELECT ad_language AS l FROM ad_client WHERE ad_client_id=?', [Number(cl) || 0])[0], cc = String((a && a.l) || 'en_US').split('_')[1] || 'US', c = q('SELECT c_country_id AS k FROM c_country WHERE countrycode=? ORDER BY 1', [cc])[0]; return c ? Number(c.k) : 100; }   // MCountry.getDefault
  function location(o) {
    var id = Number(o.value) || 0, L = id ? q('SELECT * FROM c_location WHERE c_location_id=?', [id])[0] || {} : {}, m = DL().msg, isNew = !L.c_location_id, V = {}, ctl = {}, seq = [], C = null;
    ['address1', 'address2', 'address3', 'address4', 'address5', 'comments', 'city', 'postal', 'postal_add', 'c_region_id'].forEach(function (k) { V[k] = L[k] == null ? '' : L[k]; }); V.c_country_id = L.c_country_id || defaultCountry(o.clientId);
    var d = DL().open({ id: 'idmp-location', cls: 'location-dialog', anchor: o.anchor, width: 382, height: 420, onOk: ok, onClose: function (w) { if (w !== 'ok' && o.onCancel) o.onCancel(); } }), gr = grid(d), ln = el('div'); ln.style.cssText = 'text-align:right;padding:0 15px 10px';
    var full = function () { return ['address1', 'address2', 'address3', 'address4', 'city'].map(function (k) { return V[k]; }).concat([ctl.c_region_id && ctl.c_region_id.selectedOptions[0] ? ctl.c_region_id.selectedOptions[0].textContent : '', C ? C.name : '']).join(', ').replace(/ /g, '+'); }, sys = function (n) { var r = q('SELECT value AS v FROM ad_sysconfig WHERE name=? AND isactive=\'Y\' ORDER BY ad_client_id DESC', [n])[0]; return r && r.v; };
    var map = sys('LOCATION_MAPS_URL_PREFIX'); if (map) ln.appendChild(DL().button({ key: 'map', label: m('Map', 'Map'), on: function () { take(); g.open(map + full(), '_blank', 'noopener'); } })); d.body.appendChild(ln);
    function take() { Object.keys(ctl).forEach(function (k) { V[k] = ctl[k].value; }); }
    function draw() {
      C = q('SELECT * FROM c_country WHERE c_country_id=?', [Number(V.c_country_id)])[0] || {}; gr.innerHTML = ''; ctl = {}; seq = sequence(C.capturesequence).filter(function (s) { return s.f !== 'c_region_id' || C.hasregion === 'Y'; });
      seq.forEach(function (s) {
        var k = s.f, x, lab = LOCL[k] ? DL().element(LOCL[k]) : k === 'city' ? m('City') : k === 'postal' ? m('Postal') : k === 'postal_add' ? m('PostalAdd', 'Additional ZIP') : k === 'c_country_id' ? m('Country') : C.regionname && String(C.regionname).trim() ? C.regionname : m('Region');
        if (k === 'c_country_id') x = select(k, q("SELECT c_country_id AS k, name AS n FROM c_country WHERE isactive='Y'").sort(function (a, b) { return String(a.n).localeCompare(String(b.n), 'en'); }).map(function (r) { return [r.k, r.n]; }), V[k]);
        else if (k === 'c_region_id') x = select(k, [['', '']].concat(q("SELECT c_region_id AS k, name AS n FROM c_region WHERE isactive='Y' AND c_country_id=? ORDER BY name", [Number(V.c_country_id)]).map(function (r) { return [r.k, r.n]; })), V[k]);
        else { x = text(k, V[k]); x.maxLength = 60; var ph = C['placeholder' + k]; if (ph) x.placeholder = ph; }
        x.setAttribute('data-loc', k); ctl[k] = row(gr, lab, x);
      });
      if (ctl.city) { var dl = el('datalist'); dl.id = 'idmp-loc-city'; q('SELECT name AS n FROM c_city WHERE isactive=\'Y\' AND c_country_id=? ORDER BY name LIMIT 500', [Number(V.c_country_id)]).forEach(function (r) { var p = el('option'); p.value = r.n; dl.appendChild(p); }); gr.appendChild(dl); ctl.city.setAttribute('list', dl.id); }
      if (ctl.c_country_id) ctl.c_country_id.onchange = function () { take(); V.city = ''; V.c_region_id = ''; draw(); ctl.c_country_id.focus(); };   // the new country's own format
      if (ctl.c_region_id) ctl.c_region_id.onchange = function () { take(); V.city = ''; draw(); ctl.c_region_id.focus(); };
    }
    function ok() {
      take(); var ORD = ['address1', 'address2', 'address3', 'address4', 'address5', 'comments', 'city', 'c_region_id', 'postal', 'postal_add'], names = seq.slice().sort(function (a, b) { return ORD.indexOf(a.f) - ORD.indexOf(b.f); }).filter(function (s) { return s.must && String(V[s.f]).trim() === ''; }).map(function (s) { return DL().translate(LOCL[s.f] || { city: 'C_City_ID', c_region_id: 'C_Region_ID', postal: 'Postal', postal_add: 'PostalAdd' }[s.f]); }); if (names.length) { err(m('FillMandatory'), names.join(', '), true); return false; }   // validate_OK: its own order, commas
      if (C.hasregion !== 'Y') V.c_region_id = '';                                                                                    // MLocation.beforeSave :724-729
      var now = {}; Object.keys(V).forEach(function (k) { now[k] = V[k] === '' ? null : /_id$/.test(k) ? Number(V[k]) : String(V[k]); }); var ch = isNew ? mk('c_location', Object.assign({ ad_org_id: 0, isactive: 'Y' }, now)) : change('c_location', id, L, now), moved = isNew || String(L.city || '') !== String(now.city || '');
      commit([ch], function (good, ids) { if (!good) return; var nid = isNew ? ids[0] : id; log((isNew ? 'location created id=' : 'location updated id=') + nid + ' fields=' + JSON.stringify(now)); o.onOk(nid, null, { cityChanged: moved }); d.close('ok'); }); return false;
    }
    draw(); if (ctl[seq[0] && seq[0].f]) ctl[seq[0].f].focus(); log('location id=' + id + ' country=' + V.c_country_id + ' sequence="' + (C.capturesequence || '') + '" rows=' + seq.map(function (s) { return s.f; }).join(',')); return d;
  }

  // ── WPAttributeDialog (500 wide): the instance's Lot, Serial No, Guarantee Date and attributes; a product's own attributes in the Product window
  function attribute(o) {
    var MA = g.ModelAsi, m = DL().msg, t = DL().translate, r = { q: q }, id = Number(o.value) || 0, pw = !!o.productWindow, pid = o.productId; if (!pid && !pw) { o.onOk('', ''); return null; }
    var fm = MA.form(r, pid, pw); if (!fm.ok) { err(m('PAttributeNoAttributeSet')); return null; }
    var S = q('SELECT * FROM m_attributeset WHERE m_attributeset_id=?', [fm.setId])[0]; if (!pw && S.isinstanceattribute !== 'Y') { err(m('PAttributeNoInstanceAttribute')); return null; }
    if (!fm.lot && !fm.serno && !fm.guaranteedate && !fm.attributes.length) { err(m('PAttributeNoInfo')); return null; }
    var d = DL().open({ id: 'idmp-asi', cls: 'pattribute-dialog', title: t('M_AttributeSetInstance_ID'), width: 500, max: true, closable: false, onOk: ok, onClose: function (w) { if (w !== 'ok' && o.onCancel) o.onCancel(); } });
    var nb = grid(d, '29% minmax(0,1fr)'), gr = grid(d), ck = el('input'), cl = el('label'), I = {}, newLot = false, newSer = false, cur = {}; nb.style.padding = '17px 15px'; nb.style.rowGap = '13px'; gr.style.padding = '15px 15px 27px'; gr.style.rowGap = '9px'; ck.type = 'checkbox'; ck.setAttribute('data-fd', 'newedit'); cl.style.textAlign = 'left'; cl.appendChild(ck); nb.appendChild(cl);
    var say = function (k, en) { cl.lastChild !== ck && cl.lastChild.remove(); cl.appendChild(document.createTextNode(' ' + m(k, en))); }, ex = null, bNew = null;
    if (pw) {
      say('EditRecord', 'Edit Record'); ex = select('existing', [['', '']].concat(q("SELECT asi.m_attributesetinstance_id AS k, asi.description AS n FROM m_attributesetinstance asi WHERE asi.isactive='Y' AND asi.m_attributeset_id=? AND EXISTS (SELECT 1 FROM m_attributeinstance i JOIN m_attribute a ON a.m_attribute_id=i.m_attribute_id WHERE i.m_attributesetinstance_id=asi.m_attributesetinstance_id AND a.isinstanceattribute='N') ORDER BY 2", [fm.setId]).map(function (x) { return [x.k, x.n]; })), id || ''); nb.appendChild(ex);
      bNew = DL().button({ key: 'newrecord', label: m('NewRecord', 'New Record'), on: function () { id = 0; ex.value = ''; ck.checked = false; ck.disabled = bNew.disabled = true; load(); edit(true); } }); nb.appendChild(bNew); nb.appendChild(el('span')); ex.onchange = function () { if (!ex.value) return; id = Number(ex.value); load(); ck.checked = false; ck.disabled = bNew.disabled = false; edit(false); };
    } else { say(id ? 'EditRecord' : 'NewRecord', id ? 'Edit Record' : 'New Record'); nb.appendChild(DL().button({ key: 'select', label: m('SelectExisting'), on: function () { instances(o, function (k, n) { d.close('ok'); o.onOk(k, n); }); } })); }
    ck.onchange = function () { edit(ck.checked); };
    fm.attributes.forEach(function (a) { var x = a.type === 'L' ? select('attr' + a.id, [['', '']].concat((a.options || []).map(function (p) { return [p.id, p.name]; }))) : text('attr' + a.id); I['attr' + a.id] = row(gr, a.name, x, a.mandatory); if (pw) x._lab.style.fontWeight = 'bold'; x._attr = a; if (a.type === 'D') x.onchange = function () { x.value = D().date(D().parseDate(x.value)); }; });
    if (fm.lot) { I.lot = row(gr, t('Lot'), text('lot')); I.m_lot_id = row(gr, t('M_Lot_ID'), select('m_lot_id', [['', '']].concat(q('SELECT l.m_lot_id AS k, l.name AS n FROM m_lot l WHERE l.m_product_id=?', [pid]).map(function (x) { return [x.k, x.n]; })))); I.m_lot_id.onchange = function () { if (I.m_lot_id.value) { I.lot.value = I.m_lot_id.selectedOptions[0].textContent; I.lot.readOnly = true; } else I.lot.readOnly = false; newLot = false; };
      if (fm.lotCounter) { I.blot = DL().button({ key: 'newlot', label: m('New', 'New'), on: function () { var c = q('SELECT * FROM m_lotctl WHERE m_lotctl_id=?', [S.m_lotctl_id])[0]; if (!c) return; I.lot.value = MA.counter(c).name; I.lot.readOnly = true; newLot = true; } }); gr.appendChild(I.blot); gr.appendChild(el('span')); I.blot.style.justifySelf = 'start'; } }
    if (fm.serno) { I.serno = row(gr, t('SerNo'), text('serno')); if (fm.sernoCounter) { I.bser = DL().button({ key: 'newserno', label: m('New', 'New'), on: function () { var c = q('SELECT * FROM m_sernoctl WHERE m_sernoctl_id=?', [S.m_sernoctl_id])[0]; if (!c) return; I.serno.value = MA.counter(c).name; newSer = true; } }); gr.appendChild(I.bser); gr.appendChild(el('span')); I.bser.style.justifySelf = 'start'; } I.serno.oninput = function () { newSer = false; }; }
    if (fm.guaranteedate) { var gb = el('span', 'iwbox'), gd = text('guaranteedate'), gc = el('button', 'pick'); gb.style.width = '147px'; gc.type = 'button'; gc.innerHTML = '<img src="theme/default/images/Calendar16.png" alt="">'; gb.appendChild(gd); gb.appendChild(gc); I.guaranteedate = gd; gd.onchange = function () { gd.value = D().date(D().parseDate(gd.value)); }; gc.onclick = function () { if (!gd.readOnly) calendar(gd, D().parseDate(gd.value), function (v) { gd.value = D().date(v); }); }; row(gr, t('GuaranteeDate'), gb); }
    var ds = row(gr, t('Description'), text('description', '', true)), today = g.AdCallout.Env.stamp(Date.now()).day;
    function load() {   // setEditorAttribute + the instance's own fields
      cur = id ? q('SELECT * FROM m_attributesetinstance WHERE m_attributesetinstance_id=?', [id])[0] || {} : {}; var iv = {}; if (id) q('SELECT * FROM m_attributeinstance WHERE m_attributesetinstance_id=?', [id]).forEach(function (x) { iv[x.m_attribute_id] = x; }); cur._inst = iv;
      fm.attributes.forEach(function (a) { var x = iv[a.id]; I['attr' + a.id].value = !x ? '' : a.type === 'L' ? x.m_attributevalue_id || '' : a.type === 'N' ? D().number(22, x.valuenumber) : a.type === 'D' ? D().date(x.valuedate) : x.value || ''; });
      if (I.lot) { I.lot.value = cur.lot || ''; I.m_lot_id.value = cur.m_lot_id || ''; } if (I.serno) I.serno.value = cur.serno || ''; if (I.guaranteedate) I.guaranteedate.value = id ? D().date(cur.guaranteedate) : fm.guaranteeDays > 0 ? D().date(new Date(Date.parse(today + 'T00:00:00Z') + fm.guaranteeDays * 86400000).toISOString().slice(0, 10)) : ''; ds.value = cur.description || '';
    }
    function edit(on) { Object.keys(I).forEach(function (k) { var x = I[k]; if (/^(SELECT|BUTTON)$/.test(x.tagName)) x.disabled = !on; else x.readOnly = !on || (k === 'lot' && !!I.m_lot_id.value); }); }   // cmd_newEdit :1016-1040
    d.body.querySelectorAll('.dgrid>button').forEach(function (b) { b.style.height = '29px'; });   // the running legacy's rows: 33 px apart, its text buttons 29 high (fixture legacy_fielddialogs.json: 500 x 339, 500 x 304)
    load(); if (pw) { ck.checked = false; ck.disabled = bNew.disabled = !id; edit(!id); } else { ck.checked = !id; edit(!id); } d.place();
    function ok() {
      var attrs = {}; fm.attributes.forEach(function (a) { var v = I['attr' + a.id].value; attrs[a.id] = a.type === 'N' ? D().parseNumber(v, 22) : a.type === 'D' ? D().parseDate(v) : v; });
      var gdv = I.guaranteedate ? D().parseDate(I.guaranteedate.value) : '', vals = { lot: newLot ? '' : I.lot ? I.lot.value : '', serno: newSer ? '' : I.serno ? I.serno.value : '', guaranteedate: gdv, newLot: newLot, newSerNo: newSer, attrs: attrs };
      if (id && !ck.checked) { o.onOk(id, cur.description || ''); return true; }                                                    // nothing was opened for change: the instance as it stands
      var pl = MA.plan(r, { productId: pid, mode: 'dialog', productWindow: pw, today: today, values: vals, org: (g.APP && g.APP.orgId) != null ? g.APP.orgId : 0 }); if (!pl.ok) { if (pl.mandatory && pl.mandatory.length) err(m('FillMandatory'), ' - ' + pl.mandatory.join(' - ')); else err(pl.errors.join('; ')); return false; }
      var ops = [], a0 = pl.rows[0], lot = -1, at = -1; if (a0.lotRef) { ops.push(mk('m_lot', pl.rows[1].fields)); lot = 0; }
      var af = Object.assign({}, a0.fields); if (lot >= 0) af.m_lot_id = { __opRef: lot }; else if (I.m_lot_id && I.m_lot_id.value) af.m_lot_id = Number(I.m_lot_id.value);
      if (id) ops.push(change('m_attributesetinstance', id, cur, { lot: af.lot, serno: af.serno, guaranteedate: af.guaranteedate, description: pl.description, m_lot_id: af.m_lot_id })); else { ops.push(mk('m_attributesetinstance', af)); at = ops.length - 1; }
      pl.rows.forEach(function (rw) {
        if (rw.table === 'm_attributeinstance') { var was = id ? cur._inst[rw.fields.m_attribute_id] : null; if (was && was.m_attributeinstance_id) ops.push(change('m_attributeinstance', was.m_attributeinstance_id, was, rw.fields)); else ops.push(mk('m_attributeinstance', Object.assign({ m_attributesetinstance_id: id || { __opRef: at } }, rw.fields))); }
        else if (rw.update) { var c = q(rw.update.key === 'm_lotctl' ? 'SELECT currentnext FROM m_lotctl WHERE m_lotctl_id=?' : 'SELECT currentnext FROM m_sernoctl WHERE m_sernoctl_id=?', [rw.update.id])[0]; ops.push(change(rw.update.key, rw.update.id, c || {}, { currentnext: rw.update.fields.currentnext })); }
      });
      commit(ops, function (good, ids) { if (!good) return; var nid = id || ids[at]; log('attribute ' + (id ? 'updated' : 'created') + ' id=' + nid + ' set=' + fm.setId + ' desc="' + pl.description + '"'); d.close('ok'); o.onOk(nid, pl.description); }); return false;
    }
    log('attribute product=' + pid + ' set=' + fm.setId + ' instance=' + id + ' productWindow=' + pw + ' lot=' + fm.lot + ' serno=' + fm.serno + ' guarantee=' + fm.guaranteedate + ' attributes=' + fm.attributes.length); return d;
  }
  // WPAttributeInstance (1000 x 550): the product's instances in stock, oldest guarantee first; "Show All" = those without a quantity too
  function instances(o, pick) {
    var wh = ctxNum(o.ctx, 'M_Warehouse_ID'), t = DL().translate, m = DL().msg, dt = ctxNum(o.ctx, 'C_DocType_ID'), b = dt ? q('SELECT docbasetype AS b, docsubtypeinv AS s FROM c_doctype WHERE c_doctype_id=?', [dt])[0] : null, bp = ctxNum(o.ctx, 'C_BPartner_ID'), life = ''; if (b && (b.b === 'MMR' || b.s === 'CA')) wh = 0;
    var nm = q('SELECT p.name AS p, w.name AS w FROM m_product p LEFT JOIN m_warehouse w ON w.m_warehouse_id=? WHERE p.m_product_id=?', [wh, o.productId])[0] || {}, sel = null, rows = [];
    if (bp) { var sl = q('SELECT bp.shelflifeminpct AS a, bpp.shelflifemindays AS d FROM c_bpartner bp LEFT JOIN c_bpartner_product bpp ON bpp.c_bpartner_id=bp.c_bpartner_id AND bpp.m_product_id=? WHERE bp.c_bpartner_id=?', [o.productId, bp])[0] || {}; if (Number(sl.a) > 0) life += " AND COALESCE(CAST(((julianday(date(asi.guaranteedate))-julianday(date('now')))/p.guaranteedays)*100 AS INTEGER),0)>=" + Number(sl.a); if (Number(sl.d) > 0) life += " AND COALESCE(julianday(date(asi.guaranteedate))-julianday(date('now')),0)>=" + Number(sl.d); }
    var d = DL().open({ id: 'idmp-asi-instances', cls: 'pattribute-instance-dialog', title: m('PAttributeInstance', 'Product Attribute Instance') + (nm.w ? nm.p + ' - ' + nm.w : ''), width: 1000, height: 550, max: true, closable: false, onOk: function () { if (!sel) return false; pick(sel.k, sel.d); return true; } });
    var top = el('label'), all = el('input'), res = el('div', 'iwgrid'), H = [' ', t('Description'), t('Lot'), t('SerNo'), t('GuaranteeDate'), t('M_Locator_ID'), t('QtyAvailable'), t('QtyOnHand'), t('QtyReserved'), t('QtyOrdered'), t('GuaranteeDays')]; all.type = 'checkbox'; all.setAttribute('data-fd', 'showall'); top.style.cssText = 'padding:4px 8px;text-align:right'; top.appendChild(all); top.appendChild(document.createTextNode(' ' + m('ShowAll', 'Show All'))); d.body.appendChild(top); d.body.appendChild(res); all.onchange = load;
    function load() { sel = null; d.ok.disabled = true;
      rows = q('SELECT s.m_attributesetinstance_id AS k, asi.description AS d, asi.lot AS l, asi.serno AS s, asi.guaranteedate AS g, l.value AS v, SUM(s.qtyonhand-s.qtyreserved) AS a, SUM(s.qtyonhand) AS h, SUM(s.qtyreserved) AS r, SUM(s.qtyordered) AS o FROM m_storage s JOIN m_locator l ON s.m_locator_id=l.m_locator_id JOIN m_product p ON s.m_product_id=p.m_product_id LEFT JOIN m_attributesetinstance asi ON s.m_attributesetinstance_id=asi.m_attributesetinstance_id WHERE s.m_product_id=?' + (wh ? ' AND l.m_warehouse_id=' + wh : '') +
        (all.checked ? '' : ' AND (s.qtyonhand<>0 OR s.qtyreserved<>0 OR s.qtyordered<>0)' + life) + ' GROUP BY s.m_attributesetinstance_id, asi.description, asi.lot, asi.serno, asi.guaranteedate, l.value, s.m_locator_id ORDER BY asi.guaranteedate, SUM(s.qtyonhand)', [o.productId]);
      res.innerHTML = '<table><thead><tr>' + H.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (x, i) { return '<tr data-i="' + i + '"><td></td>' + [x.d, x.l, x.s, D().date(x.g), x.v].map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + [x.a, x.h, x.r, x.o].map(function (v) { return '<td style="text-align:right">' + esc(D().number(29, v)) + '</td>'; }).join('') + '<td>' + (x.g ? Math.round((Date.parse(String(x.g).slice(0, 10)) - Date.parse(new Date().toISOString().slice(0, 10))) / 864e5) : '') + '</td></tr>'; }).join('') + '</tbody></table>';
      res.querySelectorAll('tbody tr').forEach(function (tr) { tr.onclick = function () { sel = rows[Number(tr.getAttribute('data-i'))]; res.querySelectorAll('tr.sel').forEach(function (z) { z.classList.remove('sel'); }); tr.classList.add('sel'); d.ok.disabled = false; }; tr.ondblclick = function () { tr.onclick(); d.ok.click(); }; }); log('instances product=' + o.productId + ' warehouse=' + wh + ' rows=' + rows.length); }
    load(); return d;
  }

  // ── WImageDialog (640 x 540): Upload, Capture, the name, the picture; Reset empties it; OK saves the AD_Image row
  var IMGT = /^image\/(jpeg|png|gif|tiff|bmp|x-icon|vnd\.microsoft\.icon)$/;
  function dataUrl(v) { if (v == null || v === '') return null; if (typeof v === 'string') return /^data:/.test(v) ? v : /^[A-Za-z0-9+/=\s]+$/.test(v) ? 'data:' + mime(v) + ';base64,' + v.replace(/\s/g, '') : null; var s = ''; for (var i = 0; i < v.length; i++) s += String.fromCharCode(v[i]); var b = btoa(s); return 'data:' + mime(b) + ';base64,' + b; }
  function mime(b) { return /^iVBOR/.test(b) ? 'image/png' : /^R0lG/.test(b) ? 'image/gif' : /^Qk/.test(b) ? 'image/bmp' : /^AAABAA/.test(b) ? 'image/x-icon' : /^(SUkq|TU0A)/.test(b) ? 'image/tiff' : 'image/jpeg'; }
  function image(o) {
    var id = Number(o.value) || 0, R = id ? q('SELECT * FROM ad_image WHERE ad_image_id=?', [id])[0] || {} : {}, pic = dataUrl(R.binarydata), url = R.imageurl, m = DL().msg, stream = null;
    var d = DL().open({ id: 'idmp-image', cls: 'image-dialog', title: DL().translate('AD_Image_ID'), width: 640, height: 540, closable: false, onOk: ok, onClose: function (w) { stop(); if (w !== 'ok' && o.onCancel) o.onCancel(); } }), top = el('div'), f = el('input'), nm = text('name', id ? R.name : '-'), im = el('img'), vid = el('video');
    top.style.cssText = 'display:flex;align-items:center;gap:16px;padding:9px 7px;border-bottom:1px solid #d9d9d9'; f.type = 'file'; f.accept = 'image/*'; f.style.display = 'none'; f.setAttribute('data-fd', 'file'); nm.style.width = '186px'; im.alt = ''; im.style.cssText = 'flex:1;min-height:0;object-fit:contain;max-width:100%'; vid.style.cssText = 'display:none;flex:1;min-height:0'; vid.autoplay = true;
    top.appendChild(DL().button({ key: 'upload', label: 'Upload', on: function () { f.click(); } })); top.appendChild(f); top.appendChild(DL().button({ key: 'capture', label: 'Capture', on: capture })); top.appendChild(nm); d.body.appendChild(top); d.body.appendChild(im); d.body.appendChild(vid);
    d.tool({ key: 'Reset', title: m('Reset', 'Reset'), ico: 'undo2', on: function () { pic = null; url = null; nm.value = ''; draw(); } });
    function draw() { var s = pic || (url && /^(https?:|\/|data:)/.test(url) ? url : null); im.style.visibility = s ? '' : 'hidden'; if (s) im.src = s; } draw();
    f.onchange = function () { var x = f.files[0]; if (!x) return; if (!IMGT.test(x.type)) { err(m('UploadImageTypeNotAllowed')); return; } var rd = new FileReader(); rd.onload = function () { pic = rd.result; url = x.name; nm.value = x.name; draw(); log('image read name="' + x.name + '" type=' + x.type + ' bytes=' + x.size); }; rd.readAsDataURL(x); };
    function stop() { if (stream) stream.getTracks().forEach(function (k) { k.stop(); }); stream = null; vid.style.display = 'none'; im.style.display = ''; }
    function capture() { if (stream) { var c = el('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight; c.getContext('2d').drawImage(vid, 0, 0); pic = c.toDataURL('image/png'); nm.value = 'CapturedImage'; stop(); draw(); return; } var md = g.navigator.mediaDevices; if (!md || !md.getUserMedia) return; md.getUserMedia({ video: true }).then(function (s) { stream = s; vid.srcObject = s; vid.style.display = ''; im.style.display = 'none'; }).catch(function (e) { err(String(e.message || e)); }); }
    function ok() {   // onSave: a picture is saved with its name; an emptied one keeps the row with the name "-"
      var has = !!pic || (!!url && !!R.imageurl && url === R.imageurl), b64 = pic ? pic.replace(/^data:[^,]*,/, '') : null, now = { name: has ? nm.value || R.name || '-' : '-', imageurl: url || null, binarydata: b64 }; if (!has && !id) { o.onOk('', null); return true; }
      var was = Object.assign({}, R, { binarydata: R.binarydata == null ? null : String(dataUrl(R.binarydata)).replace(/^data:[^,]*,/, '') }), op = id ? change('ad_image', id, was, now) : mk('ad_image', Object.assign({ ad_org_id: 0, isactive: 'Y', entitytype: 'U' }, now));
      commit([op], function (good, ids) { if (!good) return; d.close('ok'); o.onOk(id || ids[0], now.name, { created: !id }); }); return false;
    }
    log('image id=' + id + ' data=' + (pic ? 'Y' : 'N')); return d;
  }

  // ── the date box's calendar (ZK z-calendar): "Mar 2001" between the arrows; its month opens the months, its year the years; the weeks begin on the locale's first day
  function calendar(anchor, value, pick) {
    var old = document.querySelector('.cfcal'); if (old) { old.remove(); if (old._for === anchor) return null; }
    if (!document.getElementById('cfcal-css')) { var st = el('style'); st.id = 'cfcal-css'; st.textContent = '.cfcal{position:fixed;z-index:2400;background:#fff;color:rgba(0,0,0,.9);border:1px solid rgb(217,217,217);border-radius:4px;box-shadow:0 3px 6px 0 rgba(0,0,0,.24);font:12px system-ui;padding:8px;user-select:none}.cfcal .h{display:flex;align-items:center;justify-content:space-between;height:28px}.cfcal a{cursor:pointer;padding:3px 6px;border-radius:4px}.cfcal a:hover,.cfcal td:hover{background:rgb(224,242,255)}.cfcal table{border-collapse:collapse}.cfcal th,.cfcal td{width:30px;height:28px;text-align:center;font-weight:400;padding:0;cursor:pointer;border-radius:4px}.cfcal.big td{width:52px;height:44px}.cfcal .out{color:rgba(0,0,0,.34)}.cfcal .sel{background:rgb(0,147,249);color:#fff}'; document.head.appendChild(st); }
    var L = D().locale(), v = /^(\d{4})-(\d\d)-(\d\d)/.exec(value || ''), n = new Date(), y = v ? Number(v[1]) : n.getFullYear(), mo = v ? Number(v[2]) - 1 : n.getMonth(), dy = v ? Number(v[3]) : n.getDate(), Y = y, M = mo, view = 'day', box = el('div', 'cfcal'), first = 0; box._for = anchor; box.setAttribute('role', 'dialog');
    try { var lo = new Intl.Locale(L.tag), wi = lo.getWeekInfo ? lo.getWeekInfo() : lo.weekInfo; first = wi ? wi.firstDay % 7 : 0; } catch (e) {}
    var nm = function (o, a, b, c) { return new Intl.DateTimeFormat(L.tag, o).format(new Date(a, b, c)); }, iso = function (dt) { return dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2); };
    function done(s) { off(); pick(s); }
    function draw() {
      box.innerHTML = ''; box.className = 'cfcal' + (view === 'day' ? '' : ' big'); var h = el('div', 'h'), l = el('a', null, '‹'), r = el('a', null, '›'), ti = el('span'), dec = Math.floor(Y / 10) * 10; l.setAttribute('aria-label', 'Prev'); r.setAttribute('aria-label', 'Next'); ti.className = 't';
      if (view === 'day') { var a = el('a', 'm', nm({ month: 'short' }, Y, M, 1)); a.onclick = function () { view = 'month'; draw(); }; ti.appendChild(a); ti.appendChild(document.createTextNode(' ')); }
      var yt = el('a', 'y', view === 'year' ? (dec - 1) + '-' + (dec + 10) : String(Y)); yt.onclick = function () { view = 'year'; draw(); }; ti.appendChild(yt); h.appendChild(l); h.appendChild(ti); h.appendChild(r); box.appendChild(h);
      var step = function (k) { if (view === 'day') { M += k; Y += Math.floor(M / 12); M = (M + 12) % 12; } else Y += view === 'month' ? k : 10 * k; draw(); }; l.onclick = function () { step(-1); }; r.onclick = function () { step(1); };
      var t = el('table'), i, j, tr, td;
      if (view === 'day') { tr = el('tr'); for (i = 0; i < 7; i++) tr.appendChild(el('th', null, nm({ weekday: 'short' }, 2023, 0, 1 + (first + i) % 7))); t.appendChild(tr);
        var s = new Date(Y, M, 1); s.setDate(1 - (s.getDay() - first + 7) % 7); for (i = 0; i < 6; i++) { tr = el('tr'); for (j = 0; j < 7; j++) { td = el('td', (s.getMonth() !== M ? 'out' : '') + (s.getFullYear() === y && s.getMonth() === mo && s.getDate() === dy ? ' sel' : ''), String(s.getDate())); td.setAttribute('data-day', iso(s)); (function (x) { td.onclick = function () { done(x); }; })(iso(s)); tr.appendChild(td); s.setDate(s.getDate() + 1); } t.appendChild(tr); } }
      else for (i = 0; i < 3; i++) { tr = el('tr'); for (j = 0; j < 4; j++) { var k = i * 4 + j; td = el('td', (view === 'month' ? Y === y && k === mo : dec - 1 + k === y) ? 'sel' : '', view === 'month' ? nm({ month: 'short' }, Y, k, 1) : String(dec - 1 + k)); (function (z) { td.onclick = function () { if (view === 'month') { M = z; view = 'day'; } else { Y = dec - 1 + z; view = 'month'; } draw(); }; })(k); tr.appendChild(td); } t.appendChild(tr); }
      box.appendChild(t);
    }
    function out(e) { if (!box.contains(e.target)) off(); } function key(e) { if (e.key === 'Escape') { e.stopPropagation(); off(); } } function off() { box.remove(); document.removeEventListener('mousedown', out, true); document.removeEventListener('keydown', key, true); }
    draw(); document.body.appendChild(box); var q0 = anchor.getBoundingClientRect(), b0 = box.getBoundingClientRect(); box.style.left = Math.max(0, Math.min(q0.left, g.innerWidth - b0.width)) + 'px'; box.style.top = (q0.bottom + b0.height > g.innerHeight ? Math.max(0, q0.top - b0.height) : q0.bottom) + 'px'; document.addEventListener('mousedown', out, true); document.addEventListener('keydown', key, true); return box;
  }

  // ── the number box's calculator (component/NumberBox.getCalculatorPopup): a line, four rows of keys, "=" or Enter puts the result in the box
  function calculator(m, v, done) {
    var old = document.querySelector('.cfcalc'); if (old) { old.remove(); if (old._for === m) return; }
    var A = D(), d = el('div', 'cfcalc'), sep = A.locale().dec; d._for = m; v = v == null ? '' : String(v);
    d.innerHTML = '<input type=text maxlength=250 size=30>' + [['AC', '7', '8', '9', '*'], ['C', '4', '5', '6', '/'], ['%', '1', '2', '3', '-'], ['$', sep, '0', '=', '+']].map(function (r) { return '<div>' + r.map(function (k) { return '<button type=button data-k="' + k + '">' + k + '</button>'; }).join('') + '</div>'; }).join('');
    var i = d.firstChild, put = function () { var x = A.calc(i.value); if (x == null) return; d.remove(); done(x); }; i.value = v === '' || v === '0' ? '' : v.replace('.', sep);
    d.addEventListener('click', function (ev) { ev.stopPropagation(); ev.preventDefault(); var k = ev.target.getAttribute('data-k'); if (!k) return; if (k === '=') { put(); return; } if (k === 'AC') i.value = ''; else if (k === 'C') i.value = i.value.slice(0, -1); else if (k !== '$') i.value += /[-+*/%]/.test(k) ? ' ' + k + ' ' : k; i.focus(); });
    d.addEventListener('keydown', function (ev) { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); put(); } else if (ev.key === 'Escape') d.remove(); });
    ['input', 'change'].forEach(function (n) { d.addEventListener(n, function (ev) { ev.stopPropagation(); }); });
    var q1 = m.getBoundingClientRect(); d.style.left = Math.max(4, Math.min(q1.left, g.innerWidth - 250)) + 'px'; d.style.top = q1.bottom + 2 + 'px'; document.body.appendChild(d); i.focus();
    setTimeout(function () { document.addEventListener('mousedown', function off(ev) { if (d.contains(ev.target)) return; d.remove(); document.removeEventListener('mousedown', off, true); }, true); }, 0);
  }

  g.AdFieldDialogs = { calculator: calculator, locator: locator, account: account, location: location, sequence: sequence, attribute: attribute, instances: instances, image: image, dataUrl: dataUrl, calendar: calendar };
})(typeof window !== 'undefined' ? window : globalThis);
