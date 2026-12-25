// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_treetab.js — the tree beside a tree tab (AD_Tab.HasTree), as legacy has it (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-WINDOWBODY; Witness W-LF-WINDOWBODY).
//   Ports: org.compiere.model.MTree (getDefaultAD_Tree_ID :175-265, loadNodes :268-395, addToTree / checkBuffer :405-460, getNodeDetails :474-595), MTree_Base (getNodeTableName :116-144,
//   getSourceTableName :151-195, :363-385); org.adempiere.webui adwindow/ADTreePanel.java (the panel), panel/TreeSearchPanel.java + component/AutoComplete.java (the search box),
//   component/ADTreeOnDropListener.java (a node dragged onto another), adwindow/ADTabpanel.java (:442-486, :996-1016, :1662-1690, :1721-1812, :1892-1966). Loaded on first use by
//   idempiere.html, which reads and writes. The two lists below ARE the Java's if/else chains, as data: key column -> AD_Tree.TreeType, TreeType -> [source table, suffix of its node table].
(function (root) {
  'use strict';
  function yes(v) { return v === 'Y' || v === true || v === 1; }
  var TYPE_OF_KEY = { ad_menu_id: 'MM', c_elementvalue_id: 'EV', m_product_id: 'PR', c_bpartner_id: 'BP', ad_org_id: 'OO', c_project_id: 'PJ', m_productcategory_id: 'PC', m_bom_id: 'BB', c_salesregion_id: 'SR', c_campaign_id: 'MC', c_activity_id: 'AY',
    cm_cstage_id: 'CS', cm_container_id: 'CC', cm_media_id: 'CM', cm_template_id: 'CT' };   // MTree.java:190-225 (M_ProductCategory_ID as the Java spells it: no table has that key)
  var SOURCE = { MM: ['ad_menu', 'mm'], OO: ['ad_org', ''], PR: ['m_product', 'pr'], PC: ['m_product_category', ''], BB: ['m_bom', ''], EV: ['c_elementvalue', ''], BP: ['c_bpartner', 'bp'], MC: ['c_campaign', ''], PJ: ['c_project', ''], AY: ['c_activity', ''], SR: ['c_salesregion', ''],
    CC: ['cm_container', 'cmc'], CS: ['cm_cstage', 'cms'], CM: ['cm_media', 'cmm'], CT: ['cm_template', 'cmt'], U1: ['c_elementvalue', 'u1'], U2: ['c_elementvalue', 'u2'], U3: ['c_elementvalue', 'u3'], U4: ['c_elementvalue', 'u4'] };
  // defaultTree — getDefaultAD_Tree_ID: the client's own tree of the key's type (all nodes, the default one first), else its custom-table tree. q(sql) -> rows
  function defaultTree(q, clientId, keyColumn) {
    if (!keyColumn) return 0; var t = TYPE_OF_KEY[String(keyColumn).toLowerCase()], c = Number(clientId) || 0, r;
    if (t) r = q("SELECT ad_tree_id AS id FROM ad_tree WHERE ad_client_id=" + c + " AND treetype='" + t + "' AND isactive='Y' AND isallnodes='Y' ORDER BY isdefault DESC, ad_tree_id")[0];
    else r = q("SELECT tr.ad_tree_id AS id FROM ad_tree tr JOIN ad_table t ON tr.ad_table_id=t.ad_table_id WHERE tr.ad_client_id=" + c + " AND tr.treetype='TL' AND tr.isactive='Y' AND lower(t.tablename)='" + String(keyColumn).toLowerCase().replace(/_id$/, '').replace(/'/g, '') + "' ORDER BY tr.ad_tree_id")[0];
    return r ? Number(r.id) : 0;
  }
  // tree — the AD_Tree row with its two tables; linkCol = the column of AD_Tree.Parent_Column_ID (:1005-1011)
  function tree(q, id) {
    var r = q('SELECT ad_tree_id AS id, name, description AS descr, treetype AS tp, ad_table_id AS tid, istreedrivenbyvalue AS byval, isvaluedisplayed AS val, isloadallnodesimmediately AS allo, parent_column_id AS pc FROM ad_tree WHERE ad_tree_id=' + Number(id))[0]; if (!r) return null;
    var s = SOURCE[r.tp], tn = s ? s[0] : r.tid ? String((q('SELECT tablename AS t FROM ad_table WHERE ad_table_id=' + Number(r.tid))[0] || {}).t || '').toLowerCase() : null; if (!tn) return null;
    return { id: Number(r.id), name: r.name, descr: r.descr, type: r.tp, table: tn, node: 'ad_treenode' + (s ? s[1] : ''), byValue: yes(r.byval), showValue: yes(r.val), openAll: r.allo == null || yes(r.allo), linkCol: r.pc ? (q('SELECT columnname AS c FROM ad_column WHERE ad_column_id=' + Number(r.pc))[0] || {}).c || null : null };
  }
  // sql — loadNodes :268-300 and getNodeDetails :474-595, one statement (the node's row beside its record). access = the role's own clauses on the record's table, written for the alias st
  function sql(t, access, linkId) {
    var name = t.showValue && t.type !== 'MM' ? "st.value || ' - ' || st.name" : 'st.name';
    return 'SELECT tn.node_id AS id, tn.parent_id AS parent, tn.seqno AS seq, ' + name + ' AS name, st.description AS descr, st.issummary AS sum FROM ' + t.table + ' st JOIN ' + t.node + ' tn ON tn.node_id=st.' + t.table + '_id WHERE tn.ad_tree_id=' + t.id
      + (t.linkCol && t.type !== 'MM' ? ' AND st.' + t.linkCol + '=' + (Number(linkId) || 0) : '') + (t.type === 'MM' ? '' : (access || []).map(function (a) { return ' AND ' + a; }).join('')) + ' ORDER BY COALESCE(tn.parent_id,-1), tn.seqno';
  }
  // build — addToTree / checkBuffer / the two passes over the buffer: a node hangs under its parent when that is a summary, else under the root
  function build(t, rows) {
    var rt = { id: 0, name: t.name, sum: true, kids: [], up: null, open: true }, by = { 0: rt }, wait = [];
    function hang(p, n) { n.up = p; p.kids.push(n); by[n.id] = n; }
    function fill(n) { if (!n.sum) return; for (var i = 0; i < wait.length; i++) if (wait[i].parent === n.id) { hang(n, wait[i]); wait.splice(i, 1); i--; } }
    (rows || []).forEach(function (r) {
      var n = { id: Number(r.id), parent: Number(r.parent) || 0, name: String(r.name == null ? '' : r.name), descr: r.descr || '', sum: yes(r.sum), kids: [], open: t.openAll }, p; if (n.id === 0 && n.parent === 0) return;
      p = by[n.parent]; if (p && p.sum) { hang(p, n); fill(n); } else wait.push(n);
    });
    for (var i = 0; i < wait.length; i++) { var p = by[wait[i].parent]; if (p && p.sum) { var n = wait.splice(i, 1)[0]; hang(p, n); fill(n); i = -1; } }
    while (wait.length) { var m = wait.shift(); hang(rt, m); fill(m); }
    return rt;
  }
  function find(n, id) { if (n.id === id && n.up) return n; for (var i = 0; i < n.kids.length; i++) { var f = find(n.kids[i], id); if (f) return f; } return null; }
  function each(n, fn) { n.kids.forEach(function (k) { fn(k); each(k, fn); }); }
  function visible(rt) { var out = []; (function walk(n, d) { n.kids.forEach(function (k) { out.push({ node: k, depth: d }); if (k.open) walk(k, d + 1); }); })(rt, 0); return out; }
  function setAll(rt, open) { each(rt, function (n) { if (n.kids.length) n.open = !!open; }); }
  function show(n) { for (var p = n.up; p && p.up; p = p.up) p.open = true; }
  // reveal — ADTabpanel.setSelectedNode :1892-1966: the record's node, its parents opened; a record without one gets a node at the end of the root (addNewNode :1849-1886). rec = { id, name, value, descr, sum }
  function reveal(t, rt, rec) {
    if (!rec || !(rec.id != null && rec.id !== '')) return null; var n = find(rt, Number(rec.id)), nm = (t.showValue ? (rec.value || '') + ' - ' : '') + (rec.name || '');
    if (!n) { n = { id: Number(rec.id), parent: 0, name: nm, descr: rec.descr || '', sum: yes(rec.sum), kids: [], open: false, up: rt }; rt.kids.push(n); } else { if (rec.name != null) n.name = nm; if (rec.sum != null) n.sum = yes(rec.sum); }
    show(n); return n;
  }
  // matches — AutoComplete.refresh: under three letters the names that begin so, from three on those that contain it; the names sorted, each once (a TreeMap by name)
  function matches(rt, text) {
    var c = String(text || '').toLowerCase().trim(), by = {}; each(rt, function (n) { by[n.name] = n; });
    return Object.keys(by).sort().filter(function (k) { var l = k.toLowerCase(); return c.length < 3 ? l.indexOf(c) === 0 : l.indexOf(c) >= 0; }).map(function (k) { return by[k]; });
  }
  // move — ADTreeOnDropListener.moveNode :138-225: after the node it is dropped on, or first inside it; the children of the old and the new parent are numbered 0, 1, 2 … -> [{ id, parent, seq }] to write
  function move(rt, n, to, into) {
    if (n === to) return null; for (var p = to; p; p = p.up) if (p === n) return null;   // a node cannot go under itself
    var old = n.up; old.kids.splice(old.kids.indexOf(n), 1); var par = into ? to : to.up, at = into ? 0 : par.kids.indexOf(to) + 1; par.kids.splice(at, 0, n); n.up = par;
    var out = [], num = function (q) { q.kids.forEach(function (k, i) { out.push({ id: k.id, parent: q.id, seq: i }); }); }; num(old); if (par !== old) num(par); return out;
  }
  // draw — ADTreePanel.init :100-138. o = { label, tip, expand, insertAfter, moveInto: texts; width; sel: node id; pick: fn(node); moved: fn(list); widthDone: fn(px); icon }
  function draw(host, t, rt, o) {
    var D = host.ownerDocument, el = function (g, c, x) { var e = D.createElement(g); if (c) e.className = c; if (x != null) e.textContent = x; return e; }; host.innerHTML = '';
    var bar = el('div', 'tp-search'), lab = el('span', 'tp-label', o.label + ':'), cb = el('span', 'tp-box'), inp = el('input'), dd = el('button', 'tp-dd'), body = el('div', 'tp-body'), foot = el('div', 'tp-foot'), tog = el('button', 'tp-expand' + (o.expanded ? ' on' : ''), o.expand); lab.title = o.tip; inp.type = 'text'; inp.setAttribute('data-tree-search', '1'); dd.type = 'button'; dd.appendChild(o.icon('Caret'));
    bar.appendChild(lab); cb.appendChild(inp); cb.appendChild(dd); bar.appendChild(cb); tog.type = 'button'; tog.setAttribute('data-tree-expand', '1'); foot.appendChild(tog); host.appendChild(bar); host.appendChild(body); host.appendChild(foot);
    var drag = null, popup = function (id, items, x, y, w) { var old = D.getElementById(id); if (old) old.remove(); if (!items.length) return; var p = el('div', 'idmp-treepop'); p.id = id; p.style.left = x + 'px'; p.style.top = y + 'px'; if (w) p.style.minWidth = w + 'px'; items.forEach(function (i) { var b = el('button', null, i[0]); b.type = 'button'; b.addEventListener('mousedown', function (e) { e.preventDefault(); }); b.addEventListener('click', function () { p.remove(); i[1](); }); p.appendChild(b); }); D.body.appendChild(p);
        setTimeout(function () { D.addEventListener('click', function f(e) { if (p.contains(e.target) || e.target === inp || dd.contains(e.target)) return; D.removeEventListener('click', f); p.remove(); }); }, 0); };
    var drop = function (n, to, into) { var ch = move(rt, n, to, into); if (ch) { rows(); o.moved(ch, n); } };
    function rows() {
      body.innerHTML = '';
      visible(rt).forEach(function (v) {
        var n = v.node, r = el('div', 'tp-row' + (n.id === o.sel ? ' sel' : '') + (n.sum ? ' sum' : '')), a = el('span', 'tp-arrow' + (n.kids.length ? '' : ' none')); r.style.paddingLeft = v.depth * (o.indent || 16) + (o.left || 6) + 'px'; r.setAttribute('data-node', n.id); if (n.descr) r.title = n.descr;
        if (n.kids.length) { a.appendChild(o.icon(n.open ? 'CaretDown' : 'CaretRight')); a.setAttribute('data-open', n.open ? '1' : '0'); a.addEventListener('click', function (e) { e.stopPropagation(); n.open = !n.open; rows(); }); }
        r.appendChild(a); r.appendChild(el('span', 'tp-text', n.name)); body.appendChild(r); r.draggable = true;
        r.addEventListener('click', function () { o.pick(n); });
        r.addEventListener('dragstart', function (e) { drag = n; e.dataTransfer.setData('text/plain', String(n.id)); e.dataTransfer.effectAllowed = 'move'; });
        r.addEventListener('dragover', function (e) { if (drag && drag !== n) e.preventDefault(); });
        r.addEventListener('drop', function (e) { e.preventDefault(); var m = drag; drag = null; if (!m || m === n) return; if (!n.sum) { drop(m, n, false); return; }   // :110-136 dropped on a summary node: ask
          var b = r.getBoundingClientRect(); popup('idmp-tree-drop', [[o.insertAfter, function () { drop(m, n, false); }], [o.moveInto, function () { drop(m, n, true); }]], b.left, b.bottom); });
      });
    }
    var list = function (all) { var b = cb.getBoundingClientRect(); popup('idmp-tree-found', matches(rt, all ? '' : inp.value).map(function (n) { return [n.name, function () { inp.value = n.name; show(n); o.pick(n); }]; }), b.left, b.bottom, b.width); };
    inp.addEventListener('input', function () { list(false); }); dd.addEventListener('click', function () { list(true); });
    inp.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; var m = matches(rt, inp.value).filter(function (n) { return n.name === inp.value; })[0], p = D.getElementById('idmp-tree-found'); if (p) p.remove(); if (m) { show(m); o.pick(m); } });
    tog.addEventListener('click', function () { o.expanded = !o.expanded; tog.classList.toggle('on', o.expanded); setAll(rt, o.expanded); rows(); if (o.toggled) o.toggled(o.expanded); });
    rows(); return { rows: rows, select: function (id) { o.sel = id; rows(); var s = body.querySelector('.tp-row.sel'); if (s) s.scrollIntoView({ block: 'nearest' }); } };
  }
  var api = { TYPE_OF_KEY: TYPE_OF_KEY, SOURCE: SOURCE, defaultTree: defaultTree, tree: tree, sql: sql, build: build, find: find, each: each, visible: visible, setAll: setAll, reveal: reveal, matches: matches, move: move, draw: draw };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AdTreeTab = api;
})(typeof window !== 'undefined' ? window : globalThis);
