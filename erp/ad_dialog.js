// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_dialog.js — the one window a field's dialog stands in (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-FORMFIELDS; Witness W-LF-FORMFIELDS D2, E1, E2). Measured on the running legacy.
//   Ports org.adempiere.webui: component/Window (mode highlighted: a masked window with a title bar, moved by it, sizable, maximizable; mode popup: no title, under the field it belongs to: LayoutUtils.openPopupWindow),
//   component/ConfirmPanel (the footer: tool buttons at the left, OK and Cancel at the right). No table and no window is named here.
(function (g) {
  'use strict';
  var CSS = '.idmp-dlg-mask{position:fixed;inset:0;background:rgb(224,225,227);opacity:.6}.idmp-dlg{position:fixed;display:flex;flex-direction:column;box-sizing:border-box;background:rgb(249,252,255);color:#333;border:0;border-radius:4px;box-shadow:0 3px 6px 0 rgba(0,0,0,.24);font:12px system-ui;max-width:100vw;max-height:100vh;overflow:hidden}' +
    '.idmp-dlg.sizable{resize:both}.idmp-dlg>.hd{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;padding:4px 6px 4px 9px;min-height:24px;font-weight:700;color:rgb(72,72,72);cursor:move;user-select:none}.idmp-dlg>.hd button{width:28px;height:24px;border:0;background:transparent;cursor:pointer;color:inherit;padding:0}' +
    '.idmp-dlg>.bd{flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column;background:#fff}.idmp-dlg>.ft{flex:0 0 auto;display:flex;align-items:center;gap:5px;padding:12px 5px 5px 4px;background:#fff}.idmp-dlg>.ft .gap{flex:1}' +
    '.idmp-dlg .db{display:inline-flex;align-items:center;justify-content:center;min-width:56px;height:24px;border:2px solid transparent;box-shadow:0 2px 4px 0 rgba(0,0,0,.16);border-radius:4px;background:rgb(0,147,249);color:#fff;cursor:pointer;font:inherit;padding:0 8px}.idmp-dlg .db:disabled{background:rgb(217,217,217);color:rgba(0,0,0,.34);cursor:default}' +
    '.idmp-dlg .dgrid{display:grid;align-items:center;gap:8px 5px;padding:15px}.idmp-dlg .dgrid label{text-align:right}.idmp-dlg .dgrid.left label{text-align:left}.idmp-dlg .dgrid label .req{font-style:normal}.idmp-dlg input:not([type=checkbox]):not([type=file]),.idmp-dlg select,.idmp-dlg textarea{box-sizing:border-box;width:100%;min-width:0;height:24px;font:inherit;padding:2px 5px;border:1px solid rgb(236,236,236);border-radius:4px;background:#fff;color:rgba(0,0,0,.9)}.idmp-dlg input[readonly],.idmp-dlg :disabled:not(button){background:#f0f0f0;color:#000}';
  function css() { if (document.getElementById('idmp-dlg-css')) return; var s = document.createElement('style'); s.id = 'idmp-dlg-css'; s.textContent = CSS; document.head.appendChild(s); }
  function ico(n) { return g.OverlayKit && g.OverlayKit.ico ? g.OverlayKit.ico(n, 14) : ''; }
  function rows(sql, p) { var d = g.__idmpDb.exec(sql, p || []); return d.length ? d[0].values : []; }
  // msg — Msg.getMsg / element — Msg.getElement (the SO name) / translate — Msg.translate :676-698: the message first, then the element
  function msg(v, en) { var r = []; try { r = rows('SELECT msgtext FROM ad_message WHERE value=? LIMIT 1', [v]); } catch (e) {} var A = g.AdCallout, t = r.length ? r[0][0] : null; try { if (r.length && A && A.Msg) t = A.Msg.getMsg(null, v) || t; } catch (e2) {} return t ? String(t).replace(/&(?=\w)/g, '') : en == null ? v : en; }
  function element(c, print) { var r = rows('SELECT name, printname FROM ad_element WHERE lower(columnname)=lower(?) LIMIT 1', [c]); return r.length ? String(r[0][print ? 1 : 0]).trim() : ''; }
  function translate(c) { var m = msg(c, ''); return m || element(c) || c; }
  // button(o) — {key: the ConfirmPanel id, title, ico | label, on, off}
  function button(o) { var b = document.createElement('button'); b.type = 'button'; b.className = 'db'; b.setAttribute('data-dlg', String(o.key).toLowerCase()); if (o.title) b.title = o.title; b.innerHTML = o.ico ? ico(o.ico) : ''; if (o.label) b.appendChild(document.createTextNode(o.label)); b.disabled = !!o.off; b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (o.on) o.on(b); }); return b; }
  // open(o) -> {el, body, foot, tool(o) at the left, action(o) before OK, ok, close(why)}; o = {id, cls, title, width, height, anchor (the field: a popup), max, onOk, onCancel, onClose(why)}; why = ok | cancel | x
  function open(o) {
    css(); var old = document.getElementById(o.id); if (old) old.remove();
    var pop = !!o.anchor, root = document.createElement('div'), w = document.createElement('div'), bd = document.createElement('div'), ft = document.createElement('div'), done = false, z = 1850 + document.querySelectorAll('.idmp-dlg-root').length * 2;
    root.id = o.id; root.className = 'idmp-dlg-root'; w.className = 'idmp-dlg ' + (pop ? 'popup ' : 'sizable ') + (o.cls || ''); w.setAttribute('role', 'dialog'); w.style.zIndex = z + 1; w.style.width = Math.min(o.width, g.innerWidth) + 'px'; if (o.height) w.style.height = Math.min(o.height, g.innerHeight) + 'px'; bd.className = 'bd'; ft.className = 'ft';
    function close(why) { if (done) return; done = true; root.remove(); document.removeEventListener('mousedown', out, true); if (o.onClose) o.onClose(why || 'x'); }
    function out(e) { if (!root.contains(e.target) && !(e.target.closest && e.target.closest('.idmp-dlg-root,.cfcal'))) close('x'); }   // a ZK popup closes on a click outside it
    if (!pop) {
      if (o.mask !== false) { var m = document.createElement('div'); m.className = 'idmp-dlg-mask'; m.style.zIndex = z; root.appendChild(m); }   // an overlapped window has none
      var hd = document.createElement('div'), t = document.createElement('span'), ic = document.createElement('span'); hd.className = 'hd'; t.className = 'ti'; t.textContent = o.title || ''; w.setAttribute('aria-label', o.title || ''); hd.appendChild(t); hd.appendChild(ic); w.appendChild(hd);
      if (o.max) { var mb = document.createElement('button'), at = null; mb.type = 'button'; mb.title = 'Maximize'; mb.innerHTML = ico('maximize'); mb.onclick = function () { if (at) { w.style.cssText = at; at = null; mb.title = 'Maximize'; } else { at = w.style.cssText; w.style.left = w.style.top = 0; w.style.width = '100vw'; w.style.height = '100vh'; mb.title = 'Restore'; } }; ic.appendChild(mb); }
      if (o.closable !== false) { var x = document.createElement('button'); x.type = 'button'; x.title = 'Close'; x.innerHTML = ico('xmark'); x.onclick = function () { close('x'); }; ic.appendChild(x); }
      hd.addEventListener('mousedown', function (e) { if (e.target.closest('button')) return; var r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, mv = function (q) { w.style.left = q.clientX - dx + 'px'; w.style.top = Math.max(0, q.clientY - dy) + 'px'; }, up = function () { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); }; document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); e.preventDefault(); });
    }
    w.appendChild(bd); w.appendChild(ft); root.appendChild(w); document.body.appendChild(root);
    // the events of the dialog are its own: the form's change and key handlers under it do not see them
    ['input', 'change', 'keydown', 'click'].forEach(function (n) { root.addEventListener(n, function (e) { e.stopPropagation(); if (n === 'keydown' && e.key === 'Escape') { e.preventDefault(); close('cancel'); } }); });
    var gap = document.createElement('span'); gap.className = 'gap'; ft.appendChild(gap);
    var tool = function (b) { b = b.nodeType ? b : button(b); ft.insertBefore(b, gap); return b; };
    var okB = o.onOk ? button({ key: 'Ok', title: msg('OK', 'OK'), ico: 'check', on: function () { var r = o.onOk(); if (r !== false) close('ok'); } }) : null; if (okB) ft.appendChild(okB);
    var action = function (b) { b = button(b); ft.insertBefore(b, gap.nextSibling); return b; };
    if (o.cancel !== false) ft.appendChild(button({ key: 'Cancel', title: msg('Cancel', 'Cancel'), ico: 'xmark', on: function () { close('cancel'); } }));
    function place() {
      var r = w.getBoundingClientRect(); if (pop) { var a = o.anchor.getBoundingClientRect(), y = a.bottom; if (y + r.height > g.innerHeight) y = Math.max(0, a.top - r.height > 0 ? a.top - r.height : g.innerHeight - r.height); w.style.left = Math.max(0, Math.min(a.left, g.innerWidth - r.width)) + 'px'; w.style.top = y + 'px'; }
      else { w.style.left = Math.round((g.innerWidth - r.width) / 2) + 'px'; w.style.top = Math.max(0, Math.round((g.innerHeight - r.height) / 2)) + 'px'; }
    }
    place(); if (pop) setTimeout(function () { if (!done) document.addEventListener('mousedown', out, true); }, 0);
    console.log('§AD_DIALOG open id=' + o.id + ' mode=' + (pop ? 'popup' : 'highlighted') + ' title="' + (o.title || '') + '"');
    return { el: root, win: w, body: bd, foot: ft, tool: tool, action: action, ok: okB, close: close, place: place };
  }
  // tell(text, title) — Dialog.error / Dialog.warn: the text and OK; ask(text, title, cb) — Dialog.ask
  function tell(text, title, cb) { var d = open({ id: 'idmp-dlg-msg', cls: 'message', title: title || '', width: 400, onOk: function () {}, cancel: false, onClose: function () { if (cb) cb(); } }), p = document.createElement('div'); p.style.cssText = 'padding:15px;white-space:pre-line'; p.setAttribute('data-dlg-text', '1'); p.textContent = String(text).replace(/<br\s*\/?>/gi, '\n'); d.body.appendChild(p); d.place(); d.ok.focus(); return d; }
  function ask(text, title, cb) { var d = open({ id: 'idmp-dlg-msg', cls: 'message', title: title || '', width: 400, onOk: function () {}, onClose: function (w) { cb(w === 'ok'); } }), p = document.createElement('div'); p.style.cssText = 'padding:15px;white-space:pre-line'; p.setAttribute('data-dlg-text', '1'); p.textContent = String(text); d.body.appendChild(p); d.place(); d.ok.focus(); return d; }
  g.AdDialog = { open: open, button: button, tell: tell, ask: ask, msg: msg, element: element, translate: translate, ico: ico };
})(typeof window !== 'undefined' ? window : globalThis);
