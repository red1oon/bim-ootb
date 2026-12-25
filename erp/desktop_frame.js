// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// desktop_frame.js - the frame around the open windows, as legacy's desktop has it (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-SHELL items 1 and 2; Witness: W-LF-SHELL). READ THE LOG: §FRAME lines.
//   header left  HeaderPanel.java:78-138 - logo, ONE search box (GlobalSearch), the Menu button that opens the menu tree (MenuTreePanel)
//   left panel   DashboardController.renderColumns with IsShowInDashboard=N - the user's side gadgets (Favorites: DPFavourites; Recent Items: DPRecentItems)
//   preference   Preference -> Manage Gadgets (WPreference, WGadgets -> PA_DashboardPreference); the panels' own state in AD_Preference (UserPreference MenuCollapsed / HelpCollapsed)
//   side panels  DefaultDesktop.doCreatePart:225-340 - the state after sign-in is the user's two rows (no row = shown); after that ONLY the user's click on a panel's own control moves it, and stores it. Opening or closing windows
//                does nothing to them. Owner, 2026-12-24: "Side panels is not auto but as u mentioned, clicked to draw them off or back. U know i am talking about parity."
// The page hands in what it owns (init(host)): rows(sql) = its one reader (bundle + signed ops), write(ops, cb) = one signed group, op(verb, table, o), menu() = the role's menu, open(node), openNew(node), newable(windowId),
//   recentItems, recentRemove, zoom, msg(value, english), config(name). No window, tab or menu entry is named here.
(function (global) {
  'use strict';
  var H = null, D = global.document, $ = function (id) { return D.getElementById(id); };
  var WINDOW_MENU = 105, RECENT_MAX = 7, FIRST = 50;   // SystemIDs.WINDOW_MENU, AbstractDesktop.updateRecentMenuItem :181, MenuSearchController.INITIAL_LOADING_SIZE
  function q(sql) { return H.rows(sql); }
  function app() { return global.APP || {}; }
  function log(m) { console.log('§FRAME ' + m); }
  function lit(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
  function el(tag, cls, txt) { var e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function btn(cls, glyph, tip, fn) { var b = el('button', cls, glyph); b.type = 'button'; b.title = tip; b.setAttribute('aria-label', tip); b.addEventListener('click', function (e) { e.stopPropagation(); fn(e); }); return b; }
  function plain(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }   // Util.deleteAccents + lower case
  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }   // String.compareTo
  function on() { return app().actor != null && app().clientId != null; }

  // ---- AD_Preference (the user's own rows, org 0) ----
  function tenant(win, user) { var u = win ? null : q('SELECT ad_client_id AS c FROM ad_user WHERE ad_user_id=' + Number(user != null ? user : app().actor))[0]; return Number(u ? u.c : app().clientId); }
  function prefRow(attr, win, user) {   // a panel's row belongs to the user's own tenant (UserPreference.java:106), the recent menu items to the session's (Query.setClient_ID)
    return q("SELECT ad_preference_id AS id, value AS v FROM ad_preference WHERE isactive='Y' AND preferencefor='W' AND ad_client_id=" + tenant(win, user) + ' AND ad_user_id=' + Number(user != null ? user : app().actor) + ' AND attribute=' + lit(attr) + ' AND ' + (win ? 'ad_window_id=' + win : 'ad_window_id IS NULL') + ' AND ad_process_id IS NULL')[0] || null; }
  function pref(attr, user) { var r = on() ? prefRow(attr, null, user) : null; return r ? String(r.v) : null; }
  // UserPreference.PROPERTIES / VALUES: saving one of the user's own attributes writes every attribute that has a value: the stored one, else its default (loadPreference, savePreference). The English base has the name "English".
  var PROPS = [['Language', 'English'], ['MenuCollapsed', 'N'], ['HelpCollapsed', 'N'], ['HeaderCollapsed', 'N'], ['RecordInfoDefaultTab', 'C']];
  function setPref(attr, value, win, user) {   // user: UserPreference.savePreference for the user it was loaded for
    if (!on()) return; var ops = [], own = !win && PROPS.some(function (p) { return p[0] === attr; });
    (own ? PROPS : [[attr, value]]).forEach(function (p) {
      var r = prefRow(p[0], win, user), v = p[0] === attr ? value : r ? r.v : p[1]; if (r && String(r.v) === String(v)) return;
      ops.push(r ? H.op('update', 'ad_preference', { id: r.id, changes: { value: { old: r.v, new: v } } })
        : H.op('create', 'ad_preference', { fields: { ad_client_id: tenant(win, user), ad_org_id: 0, ad_user_id: Number(user != null ? user : app().actor), ad_window_id: win || null, attribute: p[0], value: v, preferencefor: 'W', isactive: 'Y' } }));
    });
    if (ops.length) H.write(ops, function (ok) { log('preference ' + attr + '=' + value + ' saved=' + ok + ' rows=' + ops.length); });
  }

  // ---- the two side panels ----
  var moved = false;   // the user has clicked since the sign-in: a late read of the signed rows no longer decides
  function signin() { var l = $('idmp-login'); return !on() || !l || l.style.display !== 'none'; }
  function desk() { D.body.classList.toggle('idmp-signin', signin()); }
  function show(menu, help) {
    var b = D.body.classList, m = $('idmp-tab-left'), h = $('idmp-help'); b.toggle('idmp-menu-collapsed', !menu); b.remove('idmp-menu-peek'); h.style.display = help ? '' : 'none'; b.toggle('idmp-help-off', !help);
    m.title = menu ? 'Hide menu' : 'Show menu'; m.setAttribute('aria-label', m.title); m.setAttribute('aria-expanded', String(menu)); m.firstElementChild.textContent = menu ? '\u25c2' : '\u00bb';
  }
  function menuOpen() { return !D.body.classList.contains('idmp-menu-collapsed'); }
  function helpOpen() { return $('idmp-help').style.display !== 'none'; }
  function panels() { desk(); show(pref('MenuCollapsed') !== 'Y', pref('HelpCollapsed') !== 'Y'); log('panels menu=' + menuOpen() + ' help=' + helpOpen()); }
  function clickMenu(e) {   // the splitter folds; on the folded strip the arrow opens for good, the strip itself only floats the panel over the window until the next click elsewhere (ZK LayoutRegion slide)
    if (!menuOpen() && !(e && e.target.closest('.arrow')) && e && e.detail) { D.body.classList.toggle('idmp-menu-peek'); return; }
    if (menuOpen() && e && e.detail && !e.target.closest('.arrow')) return;   // the open panel's edge is for dragging; its button folds it
    moved = true; var open = !menuOpen(); show(open, helpOpen()); setPref('MenuCollapsed', open ? 'N' : 'Y'); log('click menu open=' + open);
  }
  function clickHelp() { moved = true; var open = !helpOpen(); show(menuOpen(), open); setPref('HelpCollapsed', open ? 'N' : 'Y'); log('click help open=' + open); }

  // the edges (DefaultDesktop.java:250-262, 304-316): dragged by the splitter beside its button; the end of the drag keeps the width for the user in the session's tenant (updateSideControllerWidthPreference :495-566)
  var EDGE = { 'idmp-tab-left': ['idmp-menu', 'SideController.Width', 1], 'idmp-tab-right': ['idmp-help', 'HelpController.Width', -1] };
  function edges() { Object.keys(EDGE).forEach(function (id) { var bar = $(id), panel = $(EDGE[id][0]), dir = EDGE[id][2];
    bar.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('.arrow') || (dir > 0 && !menuOpen())) return; e.preventDefault(); bar.setPointerCapture(e.pointerId); var x0 = e.clientX, w0 = panel.getBoundingClientRect().width, w = w0, other = $(EDGE[dir > 0 ? 'idmp-tab-right' : 'idmp-tab-left'][0]).getBoundingClientRect().width, sign = D.documentElement.dir === 'rtl' ? -dir : dir;
      var mv = function (ev) { w = Math.round(Math.max(EDGE_MIN, Math.min(global.innerWidth - other - EDGE_REST, w0 + sign * (ev.clientX - x0)))); panel.style.flexBasis = w + 'px'; }, up = function () { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); if (w !== w0) { setWidth(EDGE[id][1], w + 'px'); log('edge ' + EDGE[id][1] + '=' + w); } };
      bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); }); }); }
  var EDGE_MIN = 1, EDGE_REST = 16;   // measured on the running legacy: down to 1 px, up to the other panel and the two 8 px edges
  function widthRow(attr) { return on() ? q("SELECT ad_preference_id AS id, value AS v FROM ad_preference WHERE isactive='Y' AND preferencefor='W' AND ad_process_id IS NULL AND ad_client_id=" + Number(app().clientId) + ' AND ad_user_id=' + Number(app().actor) + ' AND attribute=' + lit(attr))[0] || null : null; }
  function setWidth(attr, v) { var r = widthRow(attr); H.write([r ? H.op('update', 'ad_preference', { id: r.id, changes: { value: { old: r.v, new: v } } }) : H.op('create', 'ad_preference', { fields: { ad_user_id: Number(app().actor), attribute: attr, value: v, preferencefor: 'W', isactive: 'Y' } })], function (ok) { log('preference ' + attr + '=' + v + ' saved=' + ok); }); }
  function widths() {   // :318-340: a width wider than the page is not used, two that do not fit together neither
    var px = ['SideController.Width', 'HelpController.Width'].map(function (a) { var r = widthRow(a), n = r && /^\d+(px)?$/.test(r.v) ? parseInt(r.v, 10) : null; return n != null && n <= global.innerWidth ? n : null; }); if (px[0] != null && px[1] != null && px[0] + px[1] > global.innerWidth) px = [null, null];
    $('idmp-menu').style.flexBasis = px[0] != null ? px[0] + 'px' : ''; $('idmp-help').style.flexBasis = px[1] != null ? px[1] + 'px' : '';
  }

  // ---- the menu's leaves ----
  function leaves() { var out = []; (function walk(ns) { (ns || []).forEach(function (n) { if (n.isSummary || (n.children && n.children.length)) walk(n.children); else out.push(n); }); })((H.menu() || {}).tree); return out; }
  function leafOf(id) { return leaves().filter(function (n) { return Number(n.id) === Number(id); })[0] || null; }
  function noteUsed(id) {
    var attr = app().roleId + '|RecentMenuItems', r = on() ? prefRow(attr, WINDOW_MENU) : null, old = r && r.v ? String(r.v).split(',') : [];
    setPref(attr, [String(id)].concat(old.filter(function (x) { return x !== String(id); })).slice(0, RECENT_MAX).join(','), WINDOW_MENU);
  }
  function run(node, asNew) { closeAll(); if (asNew) { noteUsed(node.id); H.openNew(node); } else H.open(node); }
  var GLYPH = { W: '\u25a4', R: '\u25a6', P: '\u2699', T: '\u2699', F: '\u21c4', X: '\u25a1', I: '\u24d8' };

  // ---- Favourites (AD_Tree_Favorite, AD_Tree_Favorite_Node) ----
  function favTree() { var r = q("SELECT ad_tree_favorite_id AS id FROM ad_tree_favorite WHERE isactive='Y' AND ad_user_id=" + Number(app().actor))[0]; return r ? Number(r.id) : null; }
  function favRows() {
    var t = favTree(); if (t == null) return [];
    var rs = q("SELECT ad_tree_favorite_node_id AS id, COALESCE(parent_id,0) AS parent, COALESCE(seqno,0) AS seq, name, issummary AS folder, ad_menu_id AS menu, iscollapsible AS shut, isfavourite AS star FROM ad_tree_favorite_node WHERE isactive='Y' AND ad_tree_favorite_id=" + t + ' AND ad_client_id IN (0,' + Number(app().clientId) + ')');
    rs.forEach(function (r) { r.id = Number(r.id); r.parent = Number(r.parent); r.folder = r.folder === 'Y'; r.leaf = r.folder ? null : leafOf(r.menu); });
    var made = function (r) { return r.id < 0 ? 1e12 - r.id : r.id; };   // a row of this device carries a negative id; it is newer than any shipped one
    return rs.filter(function (r) { return r.folder || r.leaf; }).sort(function (a, b) { return Number(a.seq) - Number(b.seq) || fresh.indexOf(b.id) - fresh.indexOf(a.id) || (a.name == null) - (b.name == null) || cmp(String(a.name || ''), String(b.name || '')) || made(a) - made(b); });
  }
  var opened = {};   // the folders as this session left them; one that takes an entry opens (moveNode: renderItemByPath)
  var fresh = [];   // added in this session: shown first, the newest first, until the next sign-in reads them in their stored order (DPFavourites.addNodeInTree)
  function favCreate(f, done) {
    var put = function (tree) { H.write([H.op('create', 'ad_tree_favorite_node', { fields: { ad_tree_favorite_id: tree, ad_menu_id: f.menu || null, parent_id: f.parent || null, seqno: 0, name: f.name || null, issummary: f.folder ? 'Y' : 'N', iscollapsible: f.shut === false ? 'N' : 'Y', isfavourite: f.star ? 'Y' : 'N', isactive: 'Y' } })],
      function (ok) { log('favourite add menu=' + (f.menu || '') + ' folder=' + (f.name || '') + ' saved=' + ok); var had = favRows().filter(function (r) { return fresh.indexOf(r.id) < 0 && known.indexOf(r.id) < 0; }).map(function (r) { return r.id; }); fresh = fresh.concat(had); drawWest(); if (done) done(ok); }); };
    var known = favRows().map(function (r) { return r.id; }), t = favTree(); if (t != null) return put(t);
    H.write([H.op('create', 'ad_tree_favorite', { fields: { ad_user_id: Number(app().actor), isactive: 'Y' } })], function (ok) { if (ok) put(favTree()); });
  }
  function favDelete(ids, done) { H.write(ids.map(function (id) { return H.op('delete', 'ad_tree_favorite_node', { id: id }); }), function (ok) { log('favourite delete ids=' + ids.join(',') + ' saved=' + ok); drawWest(); if (done) done(ok); }); }
  function favUpdate(id, ch, done) { H.write([H.op('update', 'ad_tree_favorite_node', { id: id, changes: ch })], function (ok) { drawWest(); if (done) done(ok); }); }
  function starred() { var m = {}; favRows().forEach(function (r) { if (r.star === 'Y' && r.menu != null) m[Number(r.menu)] = r.id; }); return m; }
  var favSel = null;
  function favGadget(body, bar) {
    var rs = favRows(), all = false;
    var level = function (parent, host) { rs.filter(function (r) { return r.parent === parent; }).forEach(function (r) {
      var row = el('div', 'fav-row' + (r.id === favSel ? ' sel' : '')), kids = null; row.setAttribute('data-fav-id', r.id); row.draggable = true;
      if (r.folder) { kids = el('div', 'fav-kids'); kids.hidden = opened[r.id] != null ? !opened[r.id] : r.shut === 'Y'; }
      row.appendChild(el('span', 'ic', r.folder ? '\ud83d\udcc1' : GLYPH[r.leaf.action] || '\u00b7')); row.appendChild(el('span', 'nm', r.folder ? r.name : r.leaf.name));
      if (!r.folder) { row.setAttribute('data-menu-id', r.leaf.id); if (r.leaf.action === 'W' && H.newable(r.leaf.windowId)) row.appendChild(btn('fav-new', '\uff0b', H.msg('New', 'New'), function () { run(r.leaf, true); })); }
      row.addEventListener('click', function () { if (r.folder) { favSel = r.id; kids.hidden = !kids.hidden; opened[r.id] = !kids.hidden; bar.edit.disabled = false; } else run(r.leaf); });
      row.addEventListener('contextmenu', function (e) { e.preventDefault(); popMenu(e, [[H.msg('delete', 'Delete'), function () { favDelete(rs.filter(function (x) { return x.id === r.id || x.parent === r.id; }).map(function (x) { return x.id; })); }]]
        .concat(r.folder ? [[r.shut === 'Y' ? H.msg('DefaultExpanded', 'Default Expanded') : H.msg('DefaultCollapsed', 'Default Collapsed'), function () { favUpdate(r.id, { iscollapsible: { old: r.shut, new: r.shut === 'Y' ? 'N' : 'Y' } }); }]] : [])); });
      row.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', 'fav:' + r.id); });
      row.addEventListener('dragover', function (e) { e.preventDefault(); });
      row.addEventListener('drop', function (e) { e.preventDefault(); e.stopPropagation(); favDrop(e.dataTransfer.getData('text/plain'), r, rs, e); });
      host.appendChild(row); if (kids) { host.appendChild(kids); level(r.id, kids); }
    }); };
    level(0, body);
    body.addEventListener('dragover', function (e) { e.preventDefault(); }); body.addEventListener('drop', function (e) { e.preventDefault(); favDrop(e.dataTransfer.getData('text/plain'), null, rs, e); });
    bar.appendChild(btn('gb-expand', '\u2922', H.msg('Tooltip_ExpandCollapseTree', 'Expand/Collapse Tree'), function () { all = !all; body.querySelectorAll('.fav-kids').forEach(function (k) { k.hidden = !all; opened[k.previousSibling.getAttribute('data-fav-id')] = all; }); }));
    bar.appendChild(btn('gb-add', '\ud83d\udcc1\uff0b', H.msg('AddFolder', 'Add Folder'), function () { folderDialog(null, rs); }));
    bar.edit = btn('gb-edit', '\u270e', H.msg('EditFolder', 'Edit Folder'), function () { folderDialog(rs.filter(function (r) { return r.id === favSel; })[0], rs); }); bar.edit.disabled = favSel == null; bar.appendChild(bar.edit);
    bar.appendChild(btn('gb-launch', '\u21c5', H.msg('AutoLaunch', 'Automatic Launch'), launchDialog));
    return rs.length;
  }
  // ADTreeFavoriteOnDropListener.onEvent :80-185: an entry of the menu tree is added to the folder, or beside the entry, it lands on; a favourite lands after an entry, and on a folder the user says which
  function favDrop(data, on, rs, e) {
    var m = /^(menu|fav):(-?\d+)$/.exec(data || ''); if (!m) return; var id = Number(m[2]), src = m[1] === 'fav' ? rs.filter(function (r) { return r.id === id; })[0] : null, into = !on ? 0 : on.folder ? on.id : on.parent;
    var there = function (menu) { if (!rs.some(function (r) { return r.parent === into && Number(r.menu) === Number(menu); })) return false; H.tell(H.msg('AlreadyExists', 'A record already exists')); return true; };   // isMenuExists
    if (!src) { if (m[1] === 'menu' && !there(id)) favCreate({ menu: id, parent: into }); return; }
    if (!on || on.id === src.id) return; for (var p = on; p; p = rs.filter(function (r) { return r.id === p.parent; })[0]) if (p.id === src.id) return;   // a folder does not go into itself
    if (!src.folder && (on.folder || on.parent !== src.parent) && there(src.menu)) return;
    if (!on.folder) return favMove(src, on, false, rs);
    popMenu(e, [[H.msg('InsertAfter', 'Insert after'), function () { favMove(src, on, false, rs); }], [H.msg('MoveInto', 'Move into'), function () { favMove(src, on, true, rs); }]]);
  }
  function favMove(src, on, into, rs) {   // moveNode :330-440: out of the old list, into the new one, then parent and SeqNo 0, 1, 2 ... of both lists where they differ
    var to = into ? on.id : on.parent, list = function (p) { return rs.filter(function (r) { return r.parent === p && r !== src; }); }, neu = list(to), ops = []; neu.splice(into ? 0 : neu.indexOf(on) + 1, 0, src);
    var write = function (p, ls) { ls.forEach(function (r, i) { var ch = {}; if (r.parent !== p) ch.parent_id = { old: r.parent || null, new: p || 0 }; if (Number(r.seq) !== i) ch.seqno = { old: r.seq, new: i }; if (Object.keys(ch).length) ops.push(H.op('update', 'ad_tree_favorite_node', { id: r.id, changes: ch })); }); };
    if (into) opened[on.id] = true; if (src.parent !== to) write(src.parent, list(src.parent)); write(to, neu); if (ops.length) H.write(ops, function (ok) { log('favourite move id=' + src.id + ' to=' + to + ' ops=' + ops.length + ' saved=' + ok); drawWest(); });
  }
  function folderDialog(edit, rs) {   // FavouriteFolderDialog
    var d = dialog(edit ? H.msg('EditFolder', 'Edit Folder') : H.msg('AddFolder', 'Add Folder')), sel = rs.filter(function (r) { return r.id === favSel; })[0], box = function (t, v) { var l = el('label', 'df-chk'), i = el('input'); i.type = 'checkbox'; i.checked = v; l.appendChild(i); l.appendChild(D.createTextNode(' ' + t)); d.body.appendChild(l); return i; };
    d.body.appendChild(el('div', null, H.msg('CurrentFolderSelected', 'Current folder selected') + ' : ' + (sel ? sel.name : '[ Root ]')));
    var root = edit ? null : box(H.msg('AddAsRoot', 'Add Root'), false), exp = box(H.msg('DefaultExpanded', 'Default Expanded'), edit ? edit.shut !== 'Y' : false), name = el('input'); name.placeholder = H.msg('AddFolderFavTree', 'Add a folder to Favorite Tree'); name.value = edit ? edit.name : ''; d.body.appendChild(name);
    d.ok(function () { if (!name.value.trim()) { name.focus(); return false; }
      if (edit) favUpdate(edit.id, { name: { old: edit.name, new: name.value }, iscollapsible: { old: edit.shut, new: exp.checked ? 'N' : 'Y' } }); else favCreate({ folder: true, name: name.value, parent: root.checked || !sel ? 0 : sel.id, shut: !exp.checked }); });
    name.focus();
  }

  // ---- Recent Items (DPRecentItems): the list, its labels and the delete are the page's ----
  function recentGadget(body, bar) {
    var load = function () { H.recentItems(function (items) { body.textContent = ''; items.forEach(function (it) {
      var a = el('a', 'ri-item', it.label); a.href = '#'; a.draggable = true; a.setAttribute('data-ri-id', it.id); a.setAttribute('data-ri-window', it.windowId);
      a.addEventListener('click', function (e) { e.preventDefault(); closeAll(); H.zoom(it.windowId, it.column, it.value); }); a.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', String(it.id)); }); body.appendChild(a); });
      log('recentitems shown=' + items.length); }); };
    bar.appendChild(btn('ri-refresh', '\u21bb', H.msg('Refresh', 'ReQuery'), load));
    var bin = el('span', 'ri-trash', '\ud83d\uddd1'); bin.title = H.msg('DeleteRecentItem', 'Drag and Drop here to delete recent item'); bar.appendChild(bin);
    bin.addEventListener('dragover', function (e) { e.preventDefault(); }); bin.addEventListener('drop', function (e) { e.preventDefault(); var id = e.dataTransfer.getData('text/plain'); if (/^-?\d+$/.test(id)) H.recentRemove(Number(id), load); });
    load(); return 1;
  }
  var KIND = { favourites: favGadget, recentitems: recentGadget };

  // ---- gadgets: which, where (DashboardHome.select over the user's PA_DashboardPreference rows) ----
  function prefs() { return on() ? q("SELECT pa_dashboardpreference_id AS id, pa_dashboardcontent_id AS content, isactive, isshowindashboard, columnno, line, iscollapsedbydefault, flexgrow FROM pa_dashboardpreference WHERE ad_org_id=0 AND ad_client_id=" + Number(app().clientId) + ' AND ad_role_id=' + Number(app().roleId) + ' AND ad_user_id=' + Number(app().actor)) : []; }
  function gadgets() { return global.DashboardHome ? global.DashboardHome.select(function (sql, p) { var i = 0; return q(sql.replace(/\?/g, function () { return lit(p[i++]); })); }, { client: app().clientId, role: app().roleId, user: app().actor }, prefs()) : null; }
  function gadgetRow(x, active) { return { ad_org_id: 0, ad_role_id: Number(app().roleId), ad_user_id: Number(app().actor), columnno: x.row.columnno, line: x.row.line, iscollapsedbydefault: x.row.iscollapsedbydefault, isshowindashboard: x.row.isshowindashboard, pa_dashboardcontent_id: x.id, isactive: active, flexgrow: x.row.flexgrow == null ? 1 : x.row.flexgrow }; }   // createDashboardPreference :1302-1320
  function drawWest() {
    var host = $('idmp-west'); if (!host || !on()) return; var g = gadgets(); if (!g) { log('west waits (dashboard_home.js not loaded)'); return; }
    host.textContent = ''; var names = [];
    g.side.forEach(function (x) {
      var draw = KIND[x.kind]; if (!draw) { log('side gadget NOT-PORTED id=' + x.id + ' kind=' + x.kind); return; }
      var box = el('div', 'idmp-gadget'), head = el('div', 'gh', x.name), body = el('div', 'gb'), bar = el('div', 'gbar'); box.setAttribute('data-gadget-id', x.id); box.setAttribute('data-gadget-kind', x.kind);
      var fold = function (shut) { box.classList.toggle('shut', shut); }; if (String(x.row.iscollapsible) === 'Y') { head.appendChild(btn('gfold', '\u2303', 'Collapse', function () { fold(!box.classList.contains('shut')); })); fold(x.collapsed); }
      box.appendChild(head); box.appendChild(body); box.appendChild(bar); host.appendChild(box); draw(body, bar); names.push(x.name);
    });
    log('west gadgets=' + JSON.stringify(names));
  }
  function gadgetDialog() {   // WGadgets
    var g = gadgets(); if (!g) return; var ps = prefs(), by = {}, show = {}, dirty = {}; ps.forEach(function (p) { by[Number(p.content)] = p; });
    var all = {}; g.allowed.forEach(function (x) { all[x.id] = x; show[x.id] = !(by[x.id] && by[x.id].isactive === 'N'); });
    var d = dialog(H.msg('DashboardGadgets', 'Dashboard Gadgets')); d.box.id = 'idmp-gadgets';
    lists(d, Object.keys(all).map(function (i) { return all[i]; }), function (x) { return show[x.id]; }, function (x, v) { show[x.id] = v; dirty[x.id] = 1; }, H.msg('Show', 'Show'), function (a, b) { return cmp(a.name, b.name); });
    d.ok(function () {
      var ops = Object.keys(dirty).filter(function (id) { return show[id] !== !(by[id] && by[id].isactive === 'N'); }).map(function (id) { var x = all[id], p = by[id], v = show[id] ? 'Y' : 'N';
        return p ? H.op('update', 'pa_dashboardpreference', { id: p.id, changes: { isactive: { old: p.isactive, new: v } } })
          : H.op('create', 'pa_dashboardpreference', { fields: gadgetRow(x, v) }); });
      if (ops.length) H.write(ops, function (ok) { log('gadgets saved=' + ok + ' ops=' + ops.length); drawWest(); H.redrawHome(); });
    });
  }

  // two lists, a double click or an arrow moves the picked rows (WGadgets, LoginOpenSequenceDialog)
  function lists(d, all, isOn, set, right, order) {
    var wrap = el('div', 'df-lists'), sel = { false: el('select'), true: el('select') };
    var fill = function () { [false, true].forEach(function (k) { sel[k].textContent = ''; all.filter(function (x) { return !!isOn(x) === k; }).sort(order).forEach(function (x) { var o = el('option', null, x.name); o.value = x.id; sel[k].appendChild(o); }); }); };
    var move = function (from) { Array.prototype.slice.call(sel[from].selectedOptions).forEach(function (o) { set(all.filter(function (x) { return String(x.id) === o.value; })[0], !from); }); fill(); };
    [false, true].forEach(function (k) {
      var c = el('div'), head = k ? right : H.msg('Available', 'Available Choices'); sel[k].multiple = true; sel[k].size = 12; sel[k].addEventListener('dblclick', function () { move(k); });
      if (k) { var m = el('div', 'df-mid'); m.appendChild(btn('df-add', '\u203a', right, function () { move(false); })); m.appendChild(btn('df-del', '\u2039', H.msg('Available', 'Available Choices'), function () { move(true); })); wrap.appendChild(m); }
      c.appendChild(el('div', 'df-h', head)); c.appendChild(sel[k]); wrap.appendChild(c);
    });
    d.body.appendChild(wrap); fill();
  }
  // Automatic Launch: LoginOpenSequenceDialog (LoginOpenSeqNo 0, 1, 2 ... in the picked order, empty = not launched) and DefaultDesktop.automaticOpen
  function launchRows() { var t = favTree(); return t == null ? [] : q('SELECT ad_tree_favorite_node_id AS id, ad_menu_id AS menu, loginopenseqno AS seq FROM ad_tree_favorite_node WHERE ad_menu_id>0 AND isactive=\'Y\' AND ad_tree_favorite_id=' + t).map(function (r) { var n = leafOf(r.menu); return { id: r.id, leaf: n, name: n && n.name, old: r.seq, at: r.seq == null || r.seq === '' ? null : Number(r.seq) }; }).filter(function (r) { return r.leaf; }); }
  function launchDialog() {
    var rs = launchRows(), next = 1 + Math.max.apply(null, [-1].concat(rs.map(function (r) { return r.at == null ? -1 : r.at; }))), d = dialog(H.msg('AutoLaunch', 'Automatic Launch'));
    lists(d, rs, function (r) { return r.at != null; }, function (r, v) { r.at = v ? next++ : null; }, H.msg('Selected', 'Selected'), function (a, b) { return a.at != null ? a.at - b.at : cmp(a.name, b.name); });
    d.ok(function () { rs.filter(function (r) { return r.at != null; }).sort(function (a, b) { return a.at - b.at; }).forEach(function (r, i) { r.at = i; });
      var ops = rs.filter(function (r) { return String(r.at) !== String(r.old == null || r.old === '' ? null : Number(r.old)); }).map(function (r) { return H.op('update', 'ad_tree_favorite_node', { id: r.id, changes: { loginopenseqno: { old: r.old, new: r.at } } }); });
      if (ops.length) H.write(ops, function (ok) { log('automatic launch saved=' + ok + ' ops=' + ops.length); }); });
  }
  function autoOpen() { launchRows().filter(function (r) { return r.at != null; }).sort(function (a, b) { return a.at - b.at; }).forEach(function (r) { log('automatic launch menu=' + r.leaf.id); H.open(r.leaf); }); }
  // MenuTreeFilterPanel: which kinds of entry the tree shows
  var KINDS = [['R', 'Report', 'Report'], ['PT', 'Process', 'Process'], ['F', 'WorkflowPanel', 'Workflow'], ['W', 'Window', 'Window'], ['X', 'AD_Form_ID', 'Special Form'], ['I', 'AD_InfoWindow_ID', 'Info Window']], off = {};
  function filterTree(e) {
    var p = el('div', 'df-pop'); p.id = 'idmp-treefilter'; var r = e.currentTarget.getBoundingClientRect(); p.style.left = r.left + 'px'; p.style.bottom = (global.innerHeight - r.top) + 'px';
    KINDS.forEach(function (k) { var l = el('label', 'df-chk'), c = el('input'); c.type = 'checkbox'; c.checked = !off[k[0]]; c.addEventListener('change', function () { off[k[0]] = !c.checked; showKinds(); }); l.appendChild(c); l.appendChild(D.createTextNode(' ' + (/_ID$/.test(k[1]) ? H.element(k[1]) : H.msg(k[1], k[2])))); p.appendChild(l); });
    var fl = el('label', 'df-chk'), fc = el('input'); fc.type = 'checkbox'; fc.checked = flat; fc.addEventListener('change', function () { flatView(fc.checked); }); fl.appendChild(fc); fl.appendChild(D.createTextNode(' ' + H.msg('FlatView', 'Flat View'))); p.appendChild(fl);
    $('idmp-menupop').appendChild(p); setTimeout(function () { D.addEventListener('mousedown', function f(ev) { if (p.contains(ev.target)) return; p.remove(); D.removeEventListener('mousedown', f); }); }, 0);
  }
  // MenuTreeFilterPanel.toggleFlatView :177-330: the folders below the top are gone, every entry stands under its top folder, by kind (their names' order) and label; off = the tree as it was
  var flat = false, was = null, ORDER = { X: 0, I: 1, P: 2, T: 2, R: 3, W: 4, F: 5 };
  function flatView(on) {
    if (on === flat) return; flat = on; var tree = $('idmp-tree');
    if (!on) { was.forEach(function (w) { w[1].forEach(function (n) { w[0].appendChild(n); }); }); was = null; }
    else { was = Array.prototype.map.call(tree.querySelectorAll('.idmp-children'), function (k) { return [k, Array.prototype.slice.call(k.childNodes)]; });
      Array.prototype.forEach.call(tree.children, function (top) { var kids = top.querySelector('.idmp-children'); if (!kids) return; var row = function (n) { return n.querySelector('.idmp-row'); }, ls = Array.prototype.filter.call(kids.querySelectorAll('.idmp-node'), function (n) { return row(n).classList.contains('leaf'); });
        ls.sort(function (a, b) { return ORDER[row(a).dataset.action] - ORDER[row(b).dataset.action] || cmp(row(a).querySelector('.nm').textContent, row(b).querySelector('.nm').textContent); }).forEach(function (n) { kids.appendChild(n); }); }); }
    tree.classList.toggle('flat', on); log('flat view=' + on);
  }
  function showKinds() { var hide = Object.keys(off).filter(function (k) { return off[k]; }).join(''); D.querySelectorAll('#idmp-tree .idmp-row.leaf').forEach(function (r) { r.style.display = hide.indexOf(r.dataset.action) >= 0 ? 'none' : ''; }); }

  // ---- small windows ----
  function dialog(title) {
    var mask = el('div', 'df-mask'), box = el('div', 'df-box'), head = el('div', 'df-head', title), body = el('div', 'df-body'), foot = el('div', 'df-foot'), shut = function () { mask.remove(); };
    head.appendChild(btn('df-x', '\u00d7', 'Close', shut)); box.appendChild(head); box.appendChild(body); box.appendChild(foot); mask.appendChild(box); D.body.appendChild(mask);
    return { box: box, body: body, foot: foot, close: shut, ok: function (fn, only) { foot.appendChild(btn('df-ok', '\u2713', 'OK', function () { if (fn() !== false) shut(); })); if (!only) foot.appendChild(btn('df-cancel', '\u2717', 'Cancel', shut)); } };
  }
  function popMenu(e, items) { var p = el('div', 'df-pop'); p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px'; items.forEach(function (it) { p.appendChild(btn('', it[0], it[0], function () { p.remove(); it[1](); })); }); D.body.appendChild(p); setTimeout(function () { D.addEventListener('click', function f() { p.remove(); D.removeEventListener('click', f); }); }, 0); }
  // WPreference over WQuickEntry: the quick-entry fields of the User Preference window (kept by Save), the three links, and for the shipped tenants' own users the two switches that live in the session's memory only
  function preference(anchor) {
    var old = $('idmp-pref'); if (old) { old.remove(); return; } var p = el('div', 'df-pop'); p.id = 'idmp-pref'; p.style.right = '0'; p.style.top = anchor.getBoundingClientRect().bottom + 2 + 'px';
    var mem = app().sessionIni || (app().sessionIni = {}), win = H.prefWindow(), row = q('SELECT * FROM ad_userpreference WHERE ad_user_id=' + Number(app().actor) + ' AND ad_client_id=' + Number(app().clientId))[0] || {}, eds = {};
    var tick = function (name, tip, on, change) { var l = el('label', 'df-chk'), c = el('input'); c.type = 'checkbox'; c.checked = on; if (tip) l.title = tip; l.appendChild(c); l.appendChild(el('span', null, name)); if (change) c.addEventListener('change', function () { change(c.checked); }); p.appendChild(l); return c; };
    var quick = H.windowAccess(win) ? q("SELECT c.columnname AS c, f.name AS n, f.description AS d, f.displaylogic AS l, COALESCE(f.ad_reference_id,c.ad_reference_id) AS r FROM ad_field f JOIN ad_column c ON c.ad_column_id=f.ad_column_id JOIN ad_tab t ON t.ad_tab_id=f.ad_tab_id WHERE t.ad_window_id=" + win + " AND f.isactive='Y' AND f.isquickentry='Y' ORDER BY f.seqno") : [];
    quick.filter(function (f) { return Number(f.r) === 20; }).forEach(function (f) { eds[f.c.toLowerCase()] = tick(f.n, f.d, row[f.c.toLowerCase()] === 'Y'); });
    var link = function (t, fn) { p.appendChild(btn('df-link', t, t, function () { p.remove(); fn(); })); };
    var up = q("SELECT ad_window_id AS w FROM ad_table WHERE lower(tablename)='ad_userpreference'")[0], me = leafOf(53246);   // Env.getZoomWindowID, SystemIDs.MY_PROFILE_MENU_ID
    if (up && H.windowAccess(up.w)) link(H.msg('MorePreferences', 'More Preferences'), function () { H.zoom(Number(up.w), 'ad_userpreference_id', row.ad_userpreference_id); });
    if (me) link(me.name, function () { run(me); }); link(H.msg('ManageGadgets', 'Manage Gadgets'), gadgetDialog);
    if (Number(app().clientId) <= 20 && Number(app().actor) <= 102) {   // WPreference.init
      var tip = function (v) { return (q('SELECT msgtip AS t FROM ad_message WHERE value=' + lit(v))[0] || {}).t; }, notes = el('div', 'df-notes'), more = quick.filter(function (f) { return Number(f.r) !== 20; });
      p.appendChild(el('div', 'df-space')); tick(H.msg('AdempiereSys', 'Dictionary Maintenance'), tip('AdempiereSys'), !!mem.AdempiereSys, function (v) { mem.AdempiereSys = v; });
      var show = function () { notes.hidden = !mem.LogMigrationScript; }; tick(H.msg('LogMigrationScript', 'Log Migration Script'), tip('LogMigrationScript'), !!mem.LogMigrationScript, function (v) { mem.LogMigrationScript = v; show(); });
      more.forEach(function (f) { var i = el('input'); i.type = 'text'; i.value = row[f.c.toLowerCase()] || ''; notes.appendChild(el('div', 'df-line', f.n + ':')); notes.appendChild(i); eds[f.c.toLowerCase()] = i; }); p.appendChild(notes); show();
    }
    p.appendChild(btn('df-save', '\ud83d\udcbe', H.msg('Save', 'Save Changes'), function () {   // onSave -> actionSave
      var ch = {}, now = {}; Object.keys(eds).forEach(function (c) { var v = eds[c].type === 'checkbox' ? (eds[c].checked ? 'Y' : 'N') : eds[c].value || null; now[c] = v; if (v !== (row[c] == null || row[c] === '' ? null : row[c])) ch[c] = { old: row[c], new: v }; });
      p.remove(); if (!Object.keys(ch).length || row.ad_userpreference_id == null) return; H.write([H.op('update', 'ad_userpreference', { id: row.ad_userpreference_id, changes: ch })], function (ok) { log('user preference ' + JSON.stringify(ch) + ' saved=' + ok); if (ok) H.prefSaved(now); });
    })); D.body.appendChild(p);
  }

  // ---- the search box (GlobalSearch): tab Menu (MenuSearchController), tab Search (DocumentSearchController) ----
  var tab = 0, more = false, cur = -1, items = [];
  function search() { return $('idmp-search'); }
  function menuList(text) {
    var ls = leaves().map(function (n) { return n; }).sort(function (a, b) { return cmp(String(a.name), String(b.name)); }), r = prefRow(app().roleId + '|RecentMenuItems', WINDOW_MENU);
    var top = (r && r.v ? String(r.v).split(',') : []).map(function (id) { return ls.filter(function (n) { return String(n.id) === id; })[0]; }).filter(Boolean);
    ls = top.concat(ls.filter(function (n) { return top.indexOf(n) < 0; })); var typed = plain(text).trim();
    return typed ? ls.filter(function (n) { var l = plain(n.name); return typed.length < 3 ? l.indexOf(typed) === 0 : l.indexOf(typed) >= 0; }) : ls;
  }
  function documents(text) {   // doSearch :  "/CODE text" over AD_SearchDefinition; a definition without a code answers plain text
    var m = /^\/(\S+) (.*)$/.exec(text), defs = q("SELECT * FROM ad_searchdefinition WHERE isactive='Y' AND " + (m ? 'upper(transactioncode)=' + lit(m[1].toUpperCase()) : 'transactioncode IS NULL')), str = m ? m[2] : text, out = [];
    defs.forEach(function (d) {
      var t = q('SELECT tablename AS t FROM ad_table WHERE ad_table_id=' + Number(d.ad_table_id))[0], tn = t && t.t, like = d.datatype === 'I' ? String(Number(str.replace(/\D/g, ''))) : lit(/%$/.test(str) ? str : str + '%'), key = tn + '_ID', base;
      if (!tn) return;
      if (d.searchtype === 'T') { var c = q('SELECT columnname AS c FROM ad_column WHERE ad_column_id=' + Number(d.ad_column_id))[0].c; base = 'SELECT ' + key + ' AS id FROM ' + tn + ' WHERE ' + (d.datatype === 'I' ? c + '=' + like : 'upper(' + c + ') LIKE upper(' + like + ')'); }
      else base = 'SELECT ' + key + ' AS id FROM (' + String(d.query).replace(/\?/g, like).replace(/@#AD_Client_ID@/gi, Number(app().clientId)).replace(/@#AD_Org_ID@/gi, Number(app().orgId)) + ')';
      var has = function (c) { return q('SELECT 1 AS x FROM ad_column WHERE ad_table_id=' + Number(d.ad_table_id) + " AND isactive='Y' AND lower(columnname)=" + lit(c)).length; }, trx = has('issotrx') ? 'issotrx' : has('isreceipt') && Number(d.po_window_id) ? 'isreceipt' : null;
      [[d.ad_window_id, 'Y'], [d.po_window_id, 'N']].forEach(function (w) {
        if (!Number(w[0]) || !H.windowAccess(w[0])) return; var where = Number(d.po_window_id) && trx ? ' AND ' + trx + "='" + w[1] + "'" : '';
        q('SELECT ' + key + ' AS id FROM ' + tn + ' WHERE ' + key + ' IN (' + base + ') AND ad_client_id IN (0,' + Number(app().clientId) + ')' + where + ' LIMIT ' + (Number(H.config('MAX_RESULTS_PER_SEARCH_IN_DOCUMENT_CONTROLLER')) || 3))
          .forEach(function (r) { out.push({ win: Number(w[0]), name: H.windowName(w[0]), label: H.identify(tn, r.id), col: key, id: r.id }); });
      });
    });
    return out.sort(function (a, b) { return cmp(a.name, b.name) || cmp(a.label, b.label); });
  }
  function drawSearch() {
    var pop = $('idmp-gpop'), text = search().value, list = el('div', 'gs-list'); cur = -1; items = []; pop.textContent = '';
    if (text.charAt(0) === '/') tab = 1;
    var bar = el('div', 'gs-tabs'); [H.msg('Menu', 'Menu'), H.msg('search', 'Search')].forEach(function (t, i) { var b = btn('gs-tab' + (i === tab ? ' sel' : ''), t, t, function () { tab = i; more = false; drawSearch(); search().focus(); }); bar.appendChild(b); }); pop.appendChild(bar); pop.appendChild(list);
    if (tab === 0) {
      var ls = menuList(text), st = starred(), cut = !more && ls.length > FIRST, typed = plain(text).trim();
      (cut ? ls.slice(0, FIRST) : ls).forEach(function (n) {
        var row = el('div', 'gs-row'), nm = el('span', 'nm'), at = typed ? plain(n.name).indexOf(typed) : -1; row.setAttribute('data-menu-id', n.id); row.appendChild(el('span', 'ic', GLYPH[n.action] || '\u00b7'));
        if (at >= 0) { var cut = function (x) { return x.replace(/&/g, ''); }; nm.appendChild(D.createTextNode(cut(n.name.slice(0, at)))); nm.appendChild(el('b', null, cut(n.name.slice(at, at + typed.length)))); nm.appendChild(D.createTextNode(cut(n.name.slice(at + typed.length)))); }   // component/Label drops '&' (the highlighted parts are Labels, :720-745)
         else nm.textContent = n.name; row.appendChild(nm);
        if (n.action === 'W' && H.newable(n.windowId)) row.appendChild(btn('gs-new', '\uff0b', H.msg('New', 'New'), function () { run(n, true); }));
        var has = st[Number(n.id)] != null, star = btn('gs-star', has ? '\u2605' : '\u2606', has ? H.msg('RemoveFromFavourites', 'Remove From Favourites') : H.msg('AddToFavourites', 'Add To Favourites'), function () {
          var s = starred()[Number(n.id)]; if (s != null) favDelete([s], drawSearch); else favCreate({ menu: Number(n.id), star: true }, drawSearch); }); row.appendChild(star);
        row.addEventListener('click', function () { run(n); }); list.appendChild(row); items.push({ row: row, label: n.name, go: function () { run(n); } });
      });
      if (cut) { var mo = el('div', 'gs-row gs-more', '...'); mo.addEventListener('click', function () { more = true; drawSearch(); }); list.appendChild(mo); }
      if (!ls.length) list.appendChild(el('div', 'gs-none', H.msg('FindZeroRecords', 'No Records found')));
    } else if (!text || (text.charAt(0) === '/' && text.indexOf(' ') < 0)) q("SELECT transactioncode AS c, name FROM ad_searchdefinition WHERE isactive='Y' AND transactioncode IS NOT NULL ORDER BY transactioncode").forEach(function (d) { list.appendChild(el('div', 'gs-guide', '/' + d.c + ' ' + d.name)); });
    else { var last = null; documents(text).forEach(function (r) { if (r.name !== last) list.appendChild(el('div', 'gs-win', last = r.name)); var row = el('div', 'gs-row gs-doc', r.label), go = function () { closeAll(); H.zoom(r.win, r.col, r.id); }; row.addEventListener('click', go); list.appendChild(row); items.push({ row: row, label: r.label, go: go }); }); }
    pop.hidden = false;
  }
  function step(d) { var n = cur + d; if (n < 0 || n >= items.length) return; if (items[cur]) items[cur].row.classList.remove('sel'); cur = n; items[cur].row.classList.add('sel'); items[cur].row.scrollIntoView({ block: 'nearest' }); search().value = items[cur].label; }
  function enter() {   // onOk: the picked row, the exact name, else the first that starts with 3 letters or more
    if (items[cur]) return items[cur].go(); if (tab !== 0) return items.length === 1 ? items[0].go() : undefined; var t = search().value.toLowerCase(); if (!t) return;
    var x = items.filter(function (i) { return i.label.toLowerCase() === t; })[0] || (t.length >= 3 ? items.filter(function (i) { return i.label.toLowerCase().indexOf(t) === 0; })[0] : null); if (x) { search().value = x.label; x.go(); }
  }
  function openTree() { var p = $('idmp-menupop'), was = p.hidden; closeAll(); p.hidden = !was; }
  function closeAll() { var g = $('idmp-gpop'), m = $('idmp-menupop'), p = $('idmp-pref'); D.body.classList.remove('idmp-menu-peek', 'menu-open'); if (g) g.hidden = true; if (m) m.hidden = true; if (p) p.remove(); }

  function init(host) {
    H = host; var s = search(); s.placeholder = s.title = $('idmp-search-btn').title = 'Alt+G'; $('idmp-search-btn').addEventListener('click', function () { s.focus(); });
    ['focus', 'click'].forEach(function (v) { s.addEventListener(v, function () { $('idmp-menupop').hidden = true; if (on() && $('idmp-gpop').hidden) { more = false; drawSearch(); } }); }); s.addEventListener('input', function () { more = false; if (on()) drawSearch(); });
    s.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1); } else if (e.key === 'Enter') { e.preventDefault(); enter(); } });
    $('idmp-menubtn').addEventListener('click', function (e) { e.stopPropagation(); openTree(); });
    $('idmp-pref-btn').addEventListener('click', function (e) { e.stopPropagation(); preference(e.currentTarget); });
    $('idmp-tree-expand').addEventListener('click', function (e) { var b = e.currentTarget, open = !b.classList.contains('on'); b.classList.toggle('on', open); D.querySelectorAll('#idmp-tree .idmp-children').forEach(function (k) { k.parentNode.classList.toggle('open', open); }); D.querySelectorAll('#idmp-tree .idmp-node > .idmp-row:not(.leaf) .tw').forEach(function (t) { t.textContent = open ? '\u25be' : '\u25b8'; }); });
    $('idmp-tree-filter').addEventListener('click', filterTree);
    D.addEventListener('mousedown', function (e) { if (!e.target.closest('#idmp-gsearch, #idmp-menupop, #idmp-menubtn, #idmp-pref, #idmp-pref-btn, #idmp-menu, #idmp-tab-left, #idmp-burger')) closeAll(); });
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); else if (e.altKey && on() && !signin()) { if (e.code === 'KeyG') { e.preventDefault(); s.focus(); } else if (e.code === 'KeyM') { e.preventDefault(); openTree(); } } });
    edges(); $('idmp-tab-left').addEventListener('click', clickMenu); $('idmp-tab-right').addEventListener('click', function (e) { if (!e.detail || e.target.closest('.arrow')) clickHelp(); }); $('idmp-help-btn').addEventListener('click', clickHelp);
    new MutationObserver(desk).observe($('idmp-login'), { attributes: true, attributeFilter: ['style'] }); desk();   // the sign-in page stands before the desktop: no panel on it, as legacy
  }
  function login(choice) {   // choice = what was picked on the role page (the user's rows are written from it) · a session is on: the panels at the user's own width and state, the gadgets once the overlay's selection rule and the signed ops are there
    moved = false; favSel = null; fresh = []; opened = {}; app().sessionIni = {}; widths(); search().value = '';
    $('idmp-west').textContent = ''; var n = 0; (function go() { if (global.DashboardHome) drawWest(); else if (n++ < 100) setTimeout(go, 100); else log('west empty: no gadget selection (overlay off)'); })();
    H.ready(function () { drawWest(); widths(); if (!moved) panels(); (function rows(k) { if (global.DashboardHome || k > 100) { if (choice && global.DesktopUser) global.DesktopUser.signinRows(choice); } else setTimeout(function () { rows(k + 1); }, 100); })(0); }); panels(); if (global.DesktopUser) global.DesktopUser.draw();
  }
  global.DesktopFrame = { host: function () { return H; }, dialog: dialog, gadgets: gadgets, gadgetRow: gadgetRow, userPref: pref, setUserPref: setPref, init: init, login: login, clickHelp: clickHelp, helpOpen: helpOpen, noteUsed: noteUsed, prefs: prefs, drawWest: drawWest, menuList: menuList, openTree: openTree, autoOpen: autoOpen, closeAll: closeAll };
})(typeof window !== 'undefined' ? window : globalThis);
