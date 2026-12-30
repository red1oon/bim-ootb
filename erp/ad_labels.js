// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_labels.js — the toolbar's Label / Tag, for a record of any table (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-TOOLBARFEAT; Witness W-LF-TOOLBARFEAT, erp/tests/witness_lf_toolbarfeat.js: READ THE LOG).
//   A port of org.adempiere.webui: window/LabelAction (the popup), apps/LabelsSearch + LabelsSearchController (the search box, its list, assign), panel/LabelsPanel (the record's labels, the x), and
//   org.compiere.model: MLabel (calculateHexColor, buildStyle, getByName), MLabelAssignment (hasAnyAssignment, hasLabelAssignment). Loaded on first use by idempiere.html.
//   host = { rows(sql) -> [{col:value}] over the tip, commit(ops) -> Promise<bool>, msg(value, english), std (stdDefaults of a create), clientId, autoColor (AD_SysConfig LABEL_AUTOMATIC_COLOR) }; ctx = { tableId, recordId, recordUU }
(function (root) {
  'use strict';
  function lit(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
  // ── the colour of a name (MLabel.calculateHexColor): UUID.nameUUIDFromBytes(name) -> its text's String.hashCode() % 32 -> the list ──
  var COLORS = ['#FFB300', '#FF6800', '#A6BDD7', '#CEA262', '#007D34', '#F6768E', '#00538A', '#FF7A5C', '#53377A', '#FF8E00', '#B32851', '#F4C800', '#93AA00', '#F13A13', '#1EABAF', '#3178C1', '#B83140', '#0C1326', '#C71BEF', '#4600AE', '#21AA1F', '#1238C1', '#0C8077', '#3F5CE3', '#1A5300', '#0CA452', '#A77A42', '#293C8D', '#F8155D', '#49C600', '#803120', '#8C0D22'];
  function md5(bytes) {   // RFC 1321; the browser's crypto.subtle has no MD5
    var S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21], n = bytes.length, len = ((n + 8 >> 6) + 1) * 64, b = new Uint8Array(len), dv = new DataView(b.buffer), h = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476];
    b.set(bytes); b[n] = 128; dv.setUint32(len - 8, n * 8, true); dv.setUint32(len - 4, Math.floor(n / 536870912), true);
    for (var o = 0; o < len; o += 64) { var A = h[0], B = h[1], C = h[2], D = h[3];
      for (var i = 0; i < 64; i++) { var r = i >> 4, f = r === 0 ? B & C | ~B & D : r === 1 ? D & B | ~D & C : r === 2 ? B ^ C ^ D : C ^ (B | ~D), g = r === 0 ? i : r === 1 ? (5 * i + 1) % 16 : r === 2 ? (3 * i + 5) % 16 : 7 * i % 16;
        var x = A + f + (Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0) + dv.getInt32(o + g * 4, true) | 0, s = S[r * 4 + i % 4]; A = D; D = C; C = B; B = B + (x << s | x >>> 32 - s) | 0; }
      h[0] = h[0] + A | 0; h[1] = h[1] + B | 0; h[2] = h[2] + C | 0; h[3] = h[3] + D | 0; }
    var out = new Uint8Array(16), od = new DataView(out.buffer); h.forEach(function (v, k) { od.setInt32(k * 4, v, true); }); return out;
  }
  function nameUUID(text) { var d = md5(new TextEncoder().encode(String(text))); d[6] = d[6] & 15 | 48; d[8] = d[8] & 63 | 128; var x = Array.prototype.map.call(d, function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); return [x.slice(0, 8), x.slice(8, 12), x.slice(12, 16), x.slice(16, 20), x.slice(20)].join('-'); }
  function color(text) { var u = nameUUID(text), h = 0; for (var i = 0; i < u.length; i++) h = h * 31 + u.charCodeAt(i) | 0; return COLORS[Math.abs(h % 32)]; }
  function styleOf(host, label) {   // MLabel.buildStyle: the computed colour, then the category's style, then the label's own
    var css = host.autoColor === false ? '' : 'color: ' + color(label.name) + ';';
    [label.cstyle, label.lstyle].forEach(function (id) { if (Number(id) > 0) css += host.rows('SELECT inlinestyle AS s FROM ad_styleline WHERE ad_style_id=' + Number(id) + " AND isactive='Y' AND inlinestyle IS NOT NULL ORDER BY line").map(function (r) { return String(r.s).trim().replace(/;$/, ''); }).join('; ') + ';'; });
    return css;
  }
  // ── the rows ──
  function whereRec(ctx) { return 'ad_table_id=' + Number(ctx.tableId) + (ctx.recordUU ? ' AND record_uu=' + lit(ctx.recordUU) : ' AND record_id=' + Number(ctx.recordId)); }   // hasAnyAssignment: by UU, by Record_ID when the record has none
  function has(host, ctx) { return Number((host.rows('SELECT COUNT(*) AS n FROM ad_labelassignment WHERE ' + whereRec(ctx))[0] || {}).n) > 0; }
  function assigned(host, ctx) {   // LabelsPanel.update: the record's assignments by Created
    return host.rows('SELECT ad_labelassignment_id AS id, ad_label_id AS label, created FROM ad_labelassignment WHERE ' + whereRec(ctx) + ' ORDER BY created, ad_labelassignment_id DESC').map(function (a) {
      var l = host.rows('SELECT l.name AS name, l.ad_labelstyle_id AS lstyle, c.ad_labelstyle_id AS cstyle FROM ad_label l LEFT JOIN ad_labelcategory c ON c.ad_labelcategory_id=l.ad_labelcategory_id WHERE l.ad_label_id=' + Number(a.label))[0] || { name: '' };
      return { id: Number(a.id), label: Number(a.label), name: String(l.name), style: styleOf(host, l) }; });
  }
  // onSearchEcho: legacy's own statement (its category join joins every category, as written there); the text itself as a new label when none has exactly that name; sel = the exact one, else the first
  function search(host, ctx, text) {
    if (!text) return { items: [], sel: -1 };
    var allowed = "CASE WHEN l.ad_labelcategory_id > 0 AND c.iscanbeusedinalltables = 'N' AND t.ad_table_id <> " + Number(ctx.tableId) + " THEN 'N' ELSE 'Y' END";
    var items = host.rows('SELECT l.ad_label_id AS id, l.name AS name, COUNT(a.ad_labelassignment_id) AS n, ' + allowed + ' AS ok FROM ad_label l LEFT JOIN ad_labelassignment a ON a.ad_label_id = l.ad_label_id ' +
      'LEFT JOIN ad_labelcategory c ON c.ad_labelcategory_id = c.ad_labelcategory_id LEFT JOIN ad_labelcategorytable t ON t.ad_labelcategory_id = c.ad_labelcategory_id ' +
      'WHERE l.ad_client_id = ' + Number(host.clientId) + ' AND lower(l.name) LIKE lower(' + lit('%' + text + '%') + ') GROUP BY l.ad_label_id, l.name, ' + allowed + ' ORDER BY COUNT(a.ad_labelassignment_id) DESC')
      .map(function (r) { return { id: Number(r.id), name: String(r.name), count: Number(r.n), allowed: r.ok === 'Y' }; });
    var sel = 0, found = false; items.forEach(function (x, i) { if (x.name.toUpperCase() === text.toUpperCase()) { found = true; sel = i; } });
    if (!found) items.push({ id: 0, name: text, count: 0, allowed: true });
    return { items: items, sel: sel };
  }
  // assign (onSelect): the signed ops -> [] when there is nothing to write (the record has it already)
  function assignOps(host, ctx, it) {
    if (!it || !it.allowed) return null; var id = it.id, ops = [], C = Number(host.clientId);
    var op = function (table, fields) { var o = { key: table, table: table, verb: 'create', op_type: 'CRUD_CREATE', cas: null, op_uuid: null, fields: fields }; if (host.std) o.stdDefaults = host.std; ops.push(o); };
    if (!id) { var ex = host.rows('SELECT ad_label_id AS id FROM ad_label WHERE ad_client_id=' + C + " AND isactive='Y' AND upper(name) LIKE " + lit(it.name.toUpperCase()) + ' ORDER BY name')[0]; if (ex) id = Number(ex.id); }   // MLabel.getByName
    var org = id ? Number((host.rows('SELECT ad_org_id AS o FROM ad_label WHERE ad_label_id=' + id)[0] || {}).o) || 0 : 0;
    if (!id) op('ad_label', { ad_org_id: 0, isactive: 'Y', name: it.name });
    else if (Number(host.rows('SELECT COUNT(*) AS n FROM ad_labelassignment WHERE ad_label_id=' + id + ' AND ' + whereRec(ctx))[0].n) > 0) return [];
    var f = { ad_org_id: org, isactive: 'Y', ad_label_id: id || { __opRef: 0 }, ad_table_id: Number(ctx.tableId), record_id: ctx.recordId == null ? null : Number(ctx.recordId) }; if (ctx.recordUU) f.record_uu = ctx.recordUU;
    op('ad_labelassignment', f); return ops;
  }
  function removeOps(assignmentId) { return [{ key: 'ad_labelassignment', table: 'ad_labelassignment', verb: 'delete', op_type: 'CRUD_DELETE', op_uuid: null, id: assignmentId, tombstone: true, reversible: true }]; }
  // ── the popup ──  open(host, ctx, anchor, onChange): onChange() after every write (the button's pressed state)
  function open(host, ctx, anchor, onChange) {
    var doc = root.document, old = doc.getElementById('idmp-label-pop'); if (old) { old._close(); return null; }
    var el = function (tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    var pop = el('div'), box = el('div', 'lb-search'), inp = el('input'), btn = el('button', 'lb-btn', '▾'), list = el('div', 'lb-list'), panel = el('div', 'lb-panel'), found = { items: [], sel: -1 }, busy = false;
    pop.id = 'idmp-label-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', host.msg('Label', 'Label / Tag')); inp.type = 'text'; inp.placeholder = host.msg('TypeToSearchOrCreate', 'Type to Search or Create'); btn.type = 'button'; btn.tabIndex = -1; list.style.display = 'none';
    box.appendChild(inp); box.appendChild(btn); box.appendChild(list); pop.appendChild(box); pop.appendChild(panel);
    var write = function (ops, what) { if (busy) return Promise.resolve(false); busy = true; return host.commit(ops).then(function (ok) { busy = false; console.log('§LABEL ' + what + ' table=' + ctx.tableId + ' record=' + (ctx.recordId == null ? '' : ctx.recordId) + ' uu=' + (ctx.recordUU || '') + ' ops=' + ops.length + ' committed=' + !!ok); pills(); if (onChange) onChange(); return ok; }); };
    var pills = function () { panel.innerHTML = ''; assigned(host, ctx).forEach(function (a) { var p = el('span', 'lb-pill'), n = el('span', 'lb-name', a.name), x = el('span', 'lb-x', 'x'); n.setAttribute('style', a.style); p.setAttribute('data-label', a.label); x.setAttribute('role', 'button'); x.addEventListener('click', function () { write(removeOps(a.id), 'remove'); }); p.appendChild(n); p.appendChild(x); panel.appendChild(p); }); };
    var mark = function (i) { found.sel = i; Array.prototype.forEach.call(list.children, function (r, k) { r.classList.toggle('sel', k === i); if (k === i && r.scrollIntoView) r.scrollIntoView({ block: 'nearest' }); }); };
    var shut = function () { list.style.display = 'none'; };
    var draw = function () { list.innerHTML = ''; found = search(host, ctx, inp.value); list.style.display = '';
      found.items.forEach(function (it, i) { var r = el('div', 'lb-row' + (it.allowed ? '' : ' off')), n = el('span', 'lb-name', it.name); n.style.color = color(it.name); r.appendChild(n); if (it.id) r.appendChild(el('span', 'lb-count', '(' + it.count + ')'));
        r.appendChild(el('span', 'lb-ico', it.id ? (it.allowed ? '' : '✕') : '+')); r.addEventListener('mousedown', function (e) { e.preventDefault(); }); r.addEventListener('click', function () { choose(i); }); list.appendChild(r); }); mark(found.sel); };
    var choose = function (i) { var ops = assignOps(host, ctx, found.items[i]); if (!ops) return; var done = function () { inp.value = ''; found = { items: [], sel: -1 }; shut(); inp.focus(); }; if (ops.length) write(ops, 'assign').then(done); else done(); };
    inp.addEventListener('blur', function () { root.setTimeout(function () { if (doc.activeElement !== inp) shut(); }, 150); });   // the list goes with the focus, as a bandbox's
    inp.addEventListener('input', draw); btn.addEventListener('click', function () { if (list.style.display === 'none') draw(); else shut(); inp.focus(); });
    inp.addEventListener('keydown', function (e) { var n = found.items.length;
      if (e.key === 'Enter') { e.preventDefault(); if (found.sel >= 0) choose(found.sel); } else if (e.key === 'ArrowUp' && found.sel > 0) { e.preventDefault(); mark(found.sel - 1); inp.value = found.items[found.sel].name; } else if (e.key === 'ArrowDown' && found.sel + 1 < n) { e.preventDefault(); mark(found.sel + 1); inp.value = found.items[found.sel].name; }
      else if (e.key === 'Escape') { if (list.style.display !== 'none') shut(); else pop._close(); } e.stopPropagation(); });
    var out = function (e) { if (!pop.contains(e.target)) pop._close(); };
    pop._close = function () { doc.removeEventListener('mousedown', out, true); pop.remove(); };
    var r = anchor.getBoundingClientRect(); pop.style.left = Math.max(4, Math.min(r.left, root.innerWidth - 204)) + 'px'; pop.style.top = r.bottom + 'px'; doc.body.appendChild(pop); pills(); inp.focus(); doc.addEventListener('mousedown', out, true);
    console.log('§LABEL open table=' + ctx.tableId + ' record=' + (ctx.recordId == null ? '' : ctx.recordId) + ' labels=' + panel.children.length); return pop;
  }
  var api = { color: color, nameUUID: nameUUID, has: has, assigned: assigned, search: search, assignOps: assignOps, removeOps: removeOps, open: open };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AdLabels = api;
})(typeof window !== 'undefined' ? window : globalThis);
