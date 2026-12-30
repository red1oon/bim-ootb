// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_helpwindow.js — the Help window of a window, as legacy writes it (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-WINDOWBODY; Witness W-LF-TOOLBAR H1).
//   Port of org.adempiere.webui.apps.HelpWindow (getHeader :121-238, getContent :243-263, getTabBox :351-431, getFieldsBox :439-500, getFieldBox :509-602) and its style sheet
//   (theme default css/fragment/help-window.css.dsp). Pure: the window's model (AdParser.getWindow, already in the session's language) and the words in, the document out. The texts are written
//   as legacy writes them (its Html component does not escape the dictionary's text; field_help.js has the same rule). Loaded on first use by idempiere.html, which opens it as a tab of the desktop.
(function (root) {
  'use strict';
  function s(v) { return v == null ? '' : String(v); }
  function table(cls, rows) { return '<table cellspacing="0" cellpadding="0" border="0" width="100%"' + (cls ? ' class="' + cls + '"' : '') + '><tbody>' + rows.join('') + '</tbody></table>'; }
  function row(inner, tdAttr, trAttr) { return '<tr' + (trAttr ? ' ' + trAttr : '') + '><td' + (tdAttr ? ' ' + tdAttr : '') + '>' + inner + '</td></tr>'; }
  function name(n) { return '<a name="' + n + '"></a> '; }
  function up(n) { return ' &nbsp; &nbsp; <a href="#' + n + '" title="Up one level">..</a>'; }
  function tag(t, x) { return '<' + t + '>' + x + ' </' + t + '>'; }   // the blank: ECS writes the end tag on its own line
  var GAP = row('&nbsp;');
  // the fields of a tab in the grid tab's order, each with its place in it (GridTab.getField(j)); shown = GridField.isDisplayed(false) :1297: the display logic is not asked; no entry without a header
  function fields(tab) {
    return (tab.fields || []).filter(function (f) { return f.isColumnActive !== false; }).map(function (f, j) { return { f: f, j: j }; })
      .filter(function (x) { return x.f.isDisplayed && s(x.f.name) !== ''; });
  }
  // html — opts: { prefix, msg(value) -> text, tech(entityType) -> its name, or null when IsShowTechnicalInfOnHelp is off }
  function html(win, opts) {
    var p = opts.prefix, msg = opts.msg, tabs = win.tabs || [];
    var tech = function (cls, et, close) { return opts.tech && et ? [row(tag('p', msg('EntityType') + ': ' + opts.tech(et) + ' [ ' + et + close), 'class="' + cls + '"')] : []; };
    var part = function (cls, x) { return s(x) !== '' ? [row(tag('p', x), 'class="' + cls + '"'), GAP] : []; };
    var head = table('help-window-header', [row(name(p) + tag('h3', msg('Window') + ': ' + s(win.name)), 'class="help-window-title"'), GAP]
      .concat(part('help-window-description', win.description), part('help-window-help', win.help), tech('help-window-entitytype-help', win.entityType, ' ]'), [GAP, row(name(p + 'Tabs') + tag('h4', msg('Tabs')), 'class="help-window-tabs"'), GAP]));
    var left = table('help-window-content-l', tabs.map(function (t, i) { return row('<a href="#' + p + 'Tab' + i + '">' + s(t.name) + '</a>'); })), right = [];
    tabs.forEach(function (t, i) {
      var fs = fields(t), help = s(t.help) !== '' ? [row(tag('p', t.help), 'colspan="2"', 'class="help-window-tab-help"'), row('&nbsp;', 'colspan="2"')] : [];
      right.push(row(table('help-window-tab', ['<tr class="help-window-tab-header"><td class="help-window-tab-name" width="40%">' + name(p + 'Tab' + i) + tag('h3', msg('Tab') + ': ' + s(t.name)) + up(p) + '</td><td class="help-window-tab-description" width="60%">' + (s(t.description) !== '' ? tag('h5', t.description) : '') + '</td></tr>']
        .concat(help, tech('help-window-tab-entitytype-help', t.entityType, ' ]'), [GAP]))));
      right.push(row(table('help-window-fields', [row(name(p + 'Fields' + i) + tag('h4', msg('Fields'))), GAP,
        row(tag('p', fs.map(function (x) { return (x.j > 0 ? ' &nbsp; ' : '') + '<a href="#' + p + 'Field' + i + '-' + x.j + '">' + s(x.f.name) + ' </a>'; }).join('')), '', 'class="help-window-fields-link"'), GAP])));
      fs.forEach(function (x) {
        var sect = function (cls, v) { return s(v) !== '' ? [row(tag('p', v), '', 'class="' + cls + '"'), GAP] : []; };
        right.push(row(table('help-window-field', [row(name(p + 'Field' + i + '-' + x.j) + tag('h4', msg('Field') + ': ' + s(x.f.name)) + up(p + 'Tab' + i), '', 'class="help-window-field-name"'), GAP]
          .concat(sect('help-window-field-description', x.f.description), sect('help-window-field-help', x.f.help), tech('help-window-field-entitytype-help', x.f.entityType, ' ]'), [GAP])))); });
    });
    return '<a name="top"></a>' + table('', [row(head), row(table('help-window-content', ['<tr valign="top"><td width="20%">' + left + '</td><td width="80%">' + table('help-window-content-r', right) + '</td></tr>']))]);
  }
  // help-window.css.dsp, with the boxes ZK draws around the document (window content 5 px, layout centre 2 px; the window is 99 % wide)
  var CSS = '#idmp-main.help-on > :not(#idmp-wintabs):not(.help-window){visibility:hidden}' +
    '.help-window{position:absolute;left:0;bottom:0;width:99%;box-sizing:border-box;padding:7px;background:#fff;color:rgba(0,0,0,.9);font:12px/normal -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif,"Apple Color Emoji","Segoe UI Emoji";line-height:12px}' +
    '.help-window .hw-scroll{width:100%;height:100%;overflow:auto}.help-window table{border-collapse:separate;font-size:12px;color:inherit;box-sizing:border-box}.help-window td{padding:0;vertical-align:middle}.help-window tr[valign=top]>td{vertical-align:top}' +
    '.help-window p,.help-window h3,.help-window h4,.help-window h5{display:inline}.help-window p{margin:0}.help-window h3{margin:1em 0}.help-window h4{margin:1.33em 0}.help-window h5{margin:1.67em 0}.help-window-header{padding:10px 0 10px 20px}.help-window .help-window-title{color:#f00}.help-window .help-window-tabs{color:#00c}' +
    '.help-window-content{border-top:1px solid #ddd!important}.help-window-content-r{border-left:1px solid #ddd!important;padding:5px}.help-window-tab{border-bottom:1px solid #ddd!important}.help-window-tab-header{background-color:#e6e6fa}' +
    '.help-window .help-window-fields{border-bottom:1px solid #ddd!important;color:#60c;padding:5px 15px}.help-window-field{border-bottom:1px solid #ddd!important;padding:5px 15px}.help-window-field-name{color:#00c}' +
    '.help-window-content-r a{color:#3465a4;text-decoration:underline}.help-window-content-r a:hover{text-decoration:none}.help-window-content-l a{color:#000;text-decoration:none}' +
    '.help-window .help-window-content-l td{padding:8px 20px;border-bottom:1px solid #ddd}.help-window .help-window-tab td{padding:5px 15px 0 15px}.help-window .help-window-tab td.help-window-tab-name{padding:3px 15px;color:#006}.help-window .help-window-tab td.help-window-tab-description{padding:3px}.help-window-content-l tr:hover td{background-color:#eee}';
  // element — the document in its frame; a link goes to its place inside the document (the address bar keeps the desktop's own state)
  function element(win, opts) {
    if (!document.getElementById('hw-css')) { var st = document.createElement('style'); st.id = 'hw-css'; st.textContent = CSS; document.head.appendChild(st); }
    var w = document.createElement('div'), sc = document.createElement('div'); w.className = 'help-window'; sc.className = 'hw-scroll'; sc.innerHTML = html(win, opts); w.appendChild(sc);
    w.addEventListener('click', function (ev) { var a = ev.target.closest ? ev.target.closest('a[href^="#"]') : null; if (!a) return; ev.preventDefault();
      var to = Array.prototype.filter.call(w.querySelectorAll('a[name]'), function (x) { return x.getAttribute('name') === a.getAttribute('href').slice(1); })[0]; if (to) to.scrollIntoView(); });
    return w;
  }
  var api = { html: html, fields: fields, element: element };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AdHelpWindow = api;
})(typeof window !== 'undefined' ? window : this);
