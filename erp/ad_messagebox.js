// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_messagebox.js — legacy's message box, once (bim-compiler prompts/SQLiteIDEMPIERE.md G2; Witness W-MESSAGEBOX). Numbers measured on the running legacy (tests/fixtures/legacy_messagebox.json).
//   Ports org.adempiere.webui: window/Dialog.java:130 (warn), :212 (error), :291 (ask: OK | Cancel, true on OK alone), :579 (info) over component/Messagebox.java:147-269 (icon, text, buttons right in the foot), :325-406 (centred, closable, masked), :483 (Esc = Cancel; Enter does nothing).
//   zk() is ZK's own org.zkoss.zul.Messagebox.show(text), which a plugin may call instead (Kanban, WKanbanBoard.java:663): the application's name as title, an OK button with its text.
//   The window it stands in is ad_dialog.js; texts and titles are the caller's (AD_Message through the page's _findMsg). No table and no window is named here.
(function (g) {
  'use strict';
  var CSS = '.idmp-dlg.msgbox{border:1px solid rgb(217,217,217);max-width:none}.idmp-dlg.msgbox>.hd{height:33px;box-sizing:border-box}.idmp-dlg.msgbox .mc{display:flex;align-items:center;padding:8px}.idmp-dlg.msgbox .mi{flex:0 0 72px;display:flex;justify-content:center;margin-right:4px}.idmp-dlg.msgbox .mi>*{width:32px;height:32px;display:block}' +
    '.idmp-dlg.msgbox .mt{margin-bottom:3px;min-width:230pt;max-width:450pt;max-height:350pt;overflow:auto;text-align:left;white-space:pre-line;line-height:17px;color:rgba(0,0,0,.9)}.idmp-dlg.msgbox>.ft{box-sizing:border-box;height:45px;gap:4px;padding:12px 19px 8px 15px;background:rgb(247,250,255);border-top:1px solid transparent}.idmp-dlg.msgbox .db{width:56px;box-sizing:border-box;padding:0}.idmp-dlg.msgbox .db[data-dlg=cancel]{background:rgb(241,241,241);color:rgb(17,17,17)}' +
    '.idmp-dlg.msgbox.zk>.hd{height:35px}.idmp-dlg.msgbox.zk .mc{align-items:flex-start;padding:16px 13px 12px 16px}.idmp-dlg.msgbox.zk .mi{flex:0 0 32px;margin:0}.idmp-dlg.msgbox.zk .mt{margin:0;box-sizing:border-box;min-width:0;max-width:none;flex:1;padding:4px 16px 16px;line-height:14px;min-height:48px}.idmp-dlg.msgbox.zk>.ft{height:45px;padding:0 16px 16px 0;background:#fff;border-top:0}.idmp-dlg.msgbox.zk .db{width:61px;height:29px}' +
    '@media (max-width:399px){.idmp-dlg.msgbox:not(.zk){width:100%!important}.idmp-dlg.msgbox .mt{min-width:180pt;flex:1}}';
  // the glyphs of the theme's font icons (font-icons.css.dsp:63-306), drawn as shapes. info has none: Messagebox asks for "InformationMessageBox", a name the theme does not hold, so legacy's info box shows no icon
  var DISC = function (color, path) { return '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15.5" fill="' + color + '"/><g fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">' + path + '</g></svg>'; };
  var KIND = {
    error: { ico: 'ErrorMessageBox', color: 'rgb(255, 0, 0)', path: '<path d="M10.5 10.5l11 11M21.5 10.5l-11 11"/>' },
    warn: { ico: 'ExclamationMessageBox', color: 'rgb(255, 255, 0)', path: '<path d="M16 7.5v10M16 23.5v.1"/>' },
    ask: { ico: 'QuestionMessageBox', color: 'rgb(0, 128, 0)', path: '<path d="M11.5 12.2c.3-5.6 9.2-5.2 9 .2-.1 3.4-4.500 3.300-4.500 6.300M16 24v.1"/>', cancel: true },
    info: { ico: 'InformationMessageBox' },
    zk: { ico: 'z-messagebox-information', color: 'rgb(0, 147, 249)', path: '<path d="M16 15v8.500M16 8.800v.1"/>' }
  };
  function css() { if (document.getElementById('idmp-msgbox-css')) return; var s = document.createElement('style'); s.id = 'idmp-msgbox-css'; s.textContent = CSS; document.head.appendChild(s); }
  function el(cls) { var e = document.createElement('div'); e.className = cls; return e; }
  // open(kind, text, title, cb) — cb(true) on OK, cb(false) on Cancel, Esc or the X
  function open(kind, text, title, cb) {
    css(); var K = KIND[kind], A = g.AdDialog, zk = kind === 'zk', c = el('mc'), i = el('mi'), t = el('mt'), okText = A.msg('OK', 'OK');
    var d = A.open({ id: 'idmp-delete-ov', cls: 'msgbox ' + kind, title: title == null ? g.document.title : title, width: zk ? 360 : g.innerWidth, cancel: false, onClose: function (why) { console.log('§MSGBOX close kind=' + kind + ' by=' + why); if (cb) cb(why === 'ok'); } });
    d.win.setAttribute('role', 'alertdialog'); d.win.setAttribute('data-kind', kind); d.win.querySelector('.hd .ti').setAttribute('data-del-title', '1');
    i.setAttribute('data-ico', K.ico); if (K.path) i.innerHTML = DISC(K.color, K.path); t.setAttribute('data-del-msg', '1'); t.textContent = String(text == null ? '' : text).replace(/<br\s*\/?>/gi, '\n');
    c.appendChild(i); c.appendChild(t); d.body.appendChild(c);
    var ok = A.button({ key: 'Ok', title: zk ? '' : okText, label: zk ? okText : '', ico: zk ? null : 'check', on: function () { d.close('ok'); } }); ok.setAttribute('data-del-ok', '1'); d.foot.appendChild(ok);
    if (K.cancel) { var no = A.button({ key: 'Cancel', title: A.msg('Cancel', 'Cancel'), ico: 'xmark', on: function () { d.close('cancel'); } }); no.setAttribute('data-del-cancel', '1'); d.foot.appendChild(no); }
    if (!zk) d.win.style.width = 'max-content'; d.place(); if (zk) d.win.style.top = Math.min(100, parseInt(d.win.style.top, 10)) + 'px';   // a ZK window without a position stands 100 px down at most (Window.ts:304)
    var m = d.el.querySelector('.idmp-dlg-mask'); m.style.zIndex = 100001; d.win.style.zIndex = 100002;   // above every surface of the page (the lens panels stand at 9000)
    m.addEventListener('mousedown', function (e) { e.preventDefault(); });   // a click on the mask leaves the focus in the box, so Esc still answers
    d.win.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });   // measured: Enter on legacy's box does nothing, though OK holds the focus
    ok.focus(); console.log('§MSGBOX open kind=' + kind + ' title="' + (title || '') + '" text="' + t.textContent.replace(/\s+/g, ' ').slice(0, 200) + '"');
    return d;
  }
  function kind(k) { return function (text, title, cb) { return open(k, text, title, cb); }; }
  // compose — Dialog.constructMessage :71-85: the AD_Message text, a line break, the detail
  function compose(message, detail) { return [message, detail].filter(function (x) { return x != null && x !== ''; }).join('\n'); }
  g.AdMessageBox = { error: kind('error'), warn: kind('warn'), info: kind('info'), ask: kind('ask'), zk: kind('zk'), compose: compose };
})(typeof window !== 'undefined' ? window : globalThis);
