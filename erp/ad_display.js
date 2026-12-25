// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_display.js — how a value is SHOWN by its display type, and read back (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-FORMFIELDS; Witness W-LF-FORMFIELDS). Pure rules; no table or window is named.
//   Ports, org.adempiere.base/src/org/compiere/util: DisplayType.getNumberFormat :674-730, Language.getDateFormat :522-558 / getTimeFormat; org.adempiere.ui.zk: factory/DefaultEditorFactory (the editor of a
//   display type), editor/WYesNoEditor.init + component/Label.setupMandatoryDecorator (where the star stands), component/DatetimeBox. The text of a lookup or a list is ad_data.js (resolveFK / lookupTexts).
(function (root) {
  'use strict';
  var _loc = {};
  // the separators and the short date of a locale: en_US "1,234.50" and MM/dd/yyyy. A short pattern that is not 8 long once day and month have two digits becomes yyyy-MM-dd (Language :530-539).
  function locale(lang) {
    var I = root.ErpI18n, tag = String(lang || (I && I.lang) || 'en_US').replace('_', '-'); if (_loc[tag]) return _loc[tag];
    var L = { tag: tag, group: ',', dec: '.', order: ['month', 'day', 'year'], seps: ['/', '/'] };
    if (tag !== 'en-US') try {
      new Intl.NumberFormat(tag, { numberingSystem: 'latn' }).formatToParts(-1234567.8).forEach(function (p) { if (p.type === 'group') L.group = p.value; if (p.type === 'decimal') L.dec = p.value; });
      var y2 = false, ord = [], sep = []; new Intl.DateTimeFormat(tag, { dateStyle: 'short', calendar: 'gregory', numberingSystem: 'latn' }).formatToParts(new Date(2003, 11, 29)).forEach(function (p) { if (p.type === 'literal') sep.push(p.value); else if (/^(day|month|year)$/.test(p.type)) { ord.push(p.type); if (p.type === 'year') y2 = p.value.length === 2; } });
      if (y2 && ord.length === 3 && sep.join('').length === 2) { L.order = ord; L.seps = sep; } else { L.order = ['year', 'month', 'day']; L.seps = ['-', '-']; }
    } catch (e) { /* an unknown locale keeps en_US */ }
    return (_loc[tag] = L);
  }
  // decimal — DecimalFormat: groups of three, at least min and at most max decimals (HALF_EVEN past max). A text that is no number -> null.
  function decimal(v, min, max, L) {
    var m = /^\s*([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?\s*$/.exec(String(v)); if (!m || (!m[2] && !m[3])) return null; L = L || locale('en_US');
    var ip = m[2] || '0', fr = m[3] || '', x = Number(m[4] || 0), neg = m[1] === '-' && /[1-9]/.test(ip + fr);
    if (x > 0) { while (fr.length < x) fr += '0'; ip += fr.slice(0, x); fr = fr.slice(x); } else if (x < 0) { while (ip.length <= -x) ip = '0' + ip; fr = ip.slice(x) + fr; ip = ip.slice(0, x); }
    if (fr.length > max) {
      var rest = fr.slice(max), all = (ip + fr.slice(0, max)).split(''), up = rest[0] > '5' || (rest[0] === '5' && (/[1-9]/.test(rest.slice(1)) || Number(all[all.length - 1]) % 2 === 1)), i = all.length - 1;
      if (up) { for (; i >= 0; i--) { if (all[i] === '9') all[i] = '0'; else { all[i] = String(Number(all[i]) + 1); break; } } if (i < 0) all.unshift('1'); }
      fr = max ? all.slice(-max).join('') : ''; ip = max ? all.slice(0, -max).join('') : all.join('');
    }
    fr = fr.replace(/0+$/, ''); while (fr.length < min) fr += '0';
    ip = ip.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, L.group);
    return (neg ? '-' : '') + ip + (fr ? L.dec + fr : '');
  }
  // numberFormat(ref) -> [min, max] decimals (getNumberFormat): Integer 0..0, Quantity 0..12, Amount and Costs+Prices 2..12, every other numeric type 1..12. An ID field is shown as an Integer (WNumberEditor.init)
  function numberFormat(ref) { ref = Number(ref); return ref === 11 || ref === 13 ? [0, 0] : ref === 29 ? [0, 12] : ref === 12 || ref === 37 ? [2, 12] : [1, 12]; }
  function number(ref, v, lang) { if (v == null || v === '') return ''; var f = numberFormat(ref), t = decimal(v, f[0], f[1], locale(lang)); return t == null ? String(v) : t; }
  function parseNumber(t, ref, lang) {   // what the user typed -> the stored text ("1,234.50" -> "1234.5"); no number -> the text as typed (the field check refuses it)
    var L = locale(lang), s = String(t == null ? '' : t).trim(); if (s === '') return '';
    var n = s.split(L.group).join('').replace(/[\s\u00a0\u202f]/g, ''); if (L.dec !== '.') n = n.replace(L.dec, '.');
    var p = decimal(n, 0, numberFormat(ref)[1], { group: '', dec: '.' }); return p == null ? s : p === '-0' ? '0' : p;
  }
  function p2(x) { return (Number(x) < 10 ? '0' : '') + Number(x); }
  function date(v, lang) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(v == null ? '' : v)); if (!m) return v == null ? '' : String(v); var L = locale(lang), P = { year: m[1], month: m[2], day: m[3] }; return P[L.order[0]] + L.seps[0] + P[L.order[1]] + L.seps[1] + P[L.order[2]]; }
  function parseDate(t, lang) {   // the locale's order, or yyyy-MM-dd -> yyyy-MM-dd; no date -> the text as typed
    var s = String(t == null ? '' : t).trim(), m = /^(\d{4})-(\d\d?)-(\d\d?)/.exec(s), P = {}; if (s === '') return '';
    if (m) P = { year: m[1], month: m[2], day: m[3] }; else { m = /^(\d{1,4})\D+(\d{1,4})\D+(\d{1,4})$/.exec(s); if (!m) return s; locale(lang).order.forEach(function (k, i) { P[k] = m[i + 1]; }); }
    var y = Number(P.year); if (String(P.year).length <= 2) y += y < 70 ? 2000 : 1900;
    var d = new Date(y, P.month - 1, P.day); return d.getFullYear() === y && d.getMonth() === P.month - 1 && d.getDate() === Number(P.day) ? y + '-' + p2(P.month) + '-' + p2(P.day) : s;
  }
  function time(v) { var m = /(\d\d?):(\d\d)(?::(\d\d))?/.exec(String(v == null ? '' : v)); if (!m) return ''; var h = Number(m[1]); return (h % 12 || 12) + ':' + m[2] + ':' + (m[3] || '00') + ' ' + (h < 12 ? 'AM' : 'PM'); }   // h:mm:ss a
  function parseTime(t) { var m = /^\s*(\d\d?)(?::(\d\d))?(?::(\d\d))?\s*([AaPp])?/.exec(String(t == null ? '' : t)); if (!m) return ''; var h = Number(m[1]); if (m[4]) h = h % 12 + (/p/i.test(m[4]) ? 12 : 0); return p2(h) + ':' + (m[2] || '00') + ':' + (m[3] || '00'); }
  // editor(ref) — DefaultEditorFactory: the kind of box a display type gets. box = a text with its own button.
  var KIND = { 20: 'check', 28: 'button', 17: 'combo', 18: 'combo', 19: 'combo', 200012: 'combo', 200233: 'combo', 200234: 'combo', 30: 'box', 200235: 'box', 21: 'box', 25: 'box', 31: 'box', 33: 'box', 35: 'box', 40: 'box', 11: 'number', 12: 'number', 13: 'number', 22: 'number', 29: 'number', 37: 'number', 15: 'date', 16: 'datetime', 200133: 'datetime', 24: 'time', 32: 'image' };
  // buttonImage(ref, table) — the picture on the box's button: the Locator / Account editors' own, else WSearchEditor :232-258 by the table looked up
  var SEARCH_IMG = { c_bpartner: 'BPartner', m_product: 'Product' };
  function buttonImage(ref, table) { ref = Number(ref); return ref === 31 ? 'Locator' : ref === 25 ? 'Account' : SEARCH_IMG[String(table || '').toLowerCase()] || 'PickOpen'; }
  function editor(ref) { return KIND[Number(ref)] || 'text'; }
  function starred(ref, mandatory) { var k = editor(ref); return !!mandatory && k !== 'check' && k !== 'button'; }   // a Yes-No carries its name in the box and a blank label, a button has none
  // buttonText — WButtonEditor.setValue :268-300. env = { docAction: the element's name, null when DOCACTIONBUTTON_SHOWACTIONNAME = Y; list(referenceId, value) and lookup(value) -> name | null }
  var BUTTON_LIST = { paymentrule: 195, docaction: 135, posted: 234 };
  function buttonText(column, header, v, env) {
    var c = String(column).toLowerCase(); if (v == null || v === '') return header;
    if (c === 'record_id') return header + ' (' + v + ')';
    if (c === 'docaction' && env.docAction) return env.docAction;
    return BUTTON_LIST[c] ? env.list(BUTTON_LIST[c], v) || '' : env.lookup(v) || header;
  }
  // text — a value as the form and the grid show it; null for a type whose text is a lookup's, a list's or the value itself
  function text(ref, v, lang) { switch (editor(ref)) { case 'number': return number(ref, v, lang); case 'date': return date(v, lang); case 'datetime': return v == null || v === '' ? '' : date(v, lang) + ' ' + (time(v) || '12:00:00 AM'); case 'time': return time(v); } return null; }
  // calc — the calculator's "=" (web/js/org/idempiere/commons/calc.js evaluate): + - * / ( ), "%" = /100; a text that is no sum -> null
  function calc(t, lang) {
    var L = locale(lang), s = String(t); if (L.dec !== '.') s = s.split(L.dec).join('.'); s = s.replace(/[^0-9.+\-*/%() ]/g, '').replace(/%/g, '/100 ');
    var k = s.match(/\d*\.?\d+|\d+\.|[-+*/()]/g) || [], i = 0, bad = false;
    function atom() { var x = k[i++], v; if (x === '-') return -atom(); if (x === '+') return atom(); if (x === '(') { v = sum(); if (k[i++] !== ')') bad = true; return v; } if (x == null || !/\d/.test(x)) { bad = true; return 0; } return Number(x); }
    function prod() { var v = atom(); while (k[i] === '*' || k[i] === '/') v = k[i++] === '*' ? v * atom() : v / atom(); return v; }
    function sum() { var v = prod(); while (k[i] === '+' || k[i] === '-') v = k[i++] === '+' ? v + prod() : v - prod(); return v; }
    var r = sum(); return bad || i < k.length || !isFinite(r) ? null : String(r).replace('.', L.dec);
  }
  var api = { locale: locale, decimal: decimal, numberFormat: numberFormat, number: number, parseNumber: parseNumber, date: date, parseDate: parseDate, time: time, parseTime: parseTime, editor: editor, starred: starred, text: text, calc: calc, buttonImage: buttonImage, buttonText: buttonText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AdDisplay = api;
})(typeof window !== 'undefined' ? window : globalThis);
