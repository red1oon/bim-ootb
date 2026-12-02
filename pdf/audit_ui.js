// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// audit_ui.js - the "What is inside this file" panel of the PDF page: Look inside lists what the file holds (pdf/audit.js), each removable item has a Remove (pdf/redact.js clean copy). Facts only: no verdict word.
// Implementing bim-compiler prompts/PDF_EDITING_BASICS.md F1.3 A1-A3 - Witness: W-AUDIT (pdf/tests/witness_audit.js, case AU4).  No PDF code here.
// init(host): host = { hasFile() -> bool, bytes() -> Promise<the file as Download PDF would give it, history inside>, apply(bytes, note) -> Promise (the page reopens the copy), say(text) }.
(function (root, factory) { root.PdfAuditUI = factory(root.PdfAudit, root.PdfRedact); })(typeof self !== 'undefined' ? self : this, function (AU, RX) {
  'use strict';
  var host = null, last = null, busy = false;
  var $ = function (id) { return document.getElementById(id); };
  var CSS = '#au-row{margin:4px 0 8px}#au-list{list-style:none;margin:6px 0;padding:0;font-size:12px}#au-list li{margin:4px 0;display:flex;gap:6px;flex-wrap:wrap;align-items:baseline}#au-list .au-n{font-weight:600}#au-list .au-d{color:var(--mute);flex-basis:100%}#au-list button{padding:0 8px}#au-say{font-size:12px;color:var(--mute)}';
  var LABEL = { info: 'Document information', xmp: 'Metadata block (XMP)', id: 'File identifier', embedded: 'Attached files', javascript: 'JavaScript', links: 'Links', annots: 'Comments and marks', forms: 'Form fields with a value', layers: 'Layers',
    bookmarks: 'Bookmarks', pagelabels: 'Page labels', thumbs: 'Page thumbnails', alt: 'Alt text', appdata: 'Application data', revisions: 'Earlier saves kept inside', unreferenced: 'Objects nothing refers to', objstreams: 'Packed object streams', trailing: 'Bytes after the end of the file' };
  var ORDER = ['info', 'xmp', 'id', 'embedded', 'javascript', 'links', 'annots', 'forms', 'layers', 'bookmarks', 'pagelabels', 'thumbs', 'alt', 'appdata', 'revisions', 'unreferenced', 'objstreams', 'trailing'];
  var DROP = { info: ['info'], xmp: ['xmp'], id: ['id'], embedded: ['embedded'], javascript: ['javascript'], links: ['links'], annots: ['annots'], bookmarks: ['bookmarks'], pagelabels: ['pagelabels'], thumbs: ['thumbs'], alt: ['alt'], appdata: ['appdata'], revisions: [], unreferenced: [], objstreams: [], trailing: [] };
  var STAYS = { forms: 'listed only: a value is cleared with the form fill', layers: 'listed only: what a hidden layer draws is page content' };
  function log(s) { console.log(s); }
  function css() { if (document.getElementById('au-css')) return; var s = document.createElement('style'); s.id = 'au-css'; s.textContent = CSS; document.head.appendChild(s); }
  function kb(n) { return n < 1024 ? n + ' bytes' : (n / 1024).toFixed(1) + ' KB'; }
  function detail(i) {
    var d = i.detail || {};
    switch (i.kind) {
      case 'info': return Object.keys(d.values || {}).map(function (k) { return k + ': ' + d.values[k]; }).join('; ');
      case 'xmp': return [d.title && 'title: ' + d.title, d.creator && 'creator: ' + d.creator, d.tool && 'tool: ' + d.tool, d.producer && 'producer: ' + d.producer, d.size && kb(d.size)].filter(Boolean).join('; ');
      case 'embedded': return (d.files || []).map(function (f) { return f.name + ' (' + kb(f.size) + (f.history ? ', this page\'s own history, ' + f.entries + ' entries' : f.marks ? ', this page\'s marks' : '') + ')'; }).join('; ');
      case 'javascript': return i.where.join('; ');
      case 'links': return (d.list || []).map(function (l) { return 'page ' + l.page + ' ' + l.kind + (l.target ? ' ' + l.target : ''); }).join('; ');
      case 'annots': return i.where.join('; ') + (d.authors && Object.keys(d.authors).length ? '; by ' + Object.keys(d.authors).join(', ') : '');
      case 'forms': return d.valued.join(', ') + ' (of ' + d.fields + ' fields)';
      case 'layers': return (d.names || []).join(', ') + ((d.hidden || []).length ? '; off when opened: ' + d.hidden.join(', ') : '');
      case 'bookmarks': return (d.titles || []).join(', ') + (i.count > (d.titles || []).length ? ', ...' : '');
      case 'thumbs': return 'pages ' + i.where.join(', ');
      case 'appdata': return i.where.join(', ');
      case 'revisions': return d.sections + ' cross-reference sections, ' + d.eofMarkers + ' end-of-file markers; ' + d.olderObjects + ' older object versions still in the file (' + kb(d.olderBytes) + ')';
      case 'unreferenced': return kb(d.bytes);
      case 'objstreams': return d.objects + ' objects packed inside';
      case 'trailing': return kb(d.bytes);
      default: return '';
    }
  }
  function render(r) {
    var ul = $('au-list'); ul.innerHTML = ''; last = r;
    if (!r.ok) { $('au-say').textContent = 'This file could not be read: ' + r.message + '.'; return; }
    var none = [];
    ORDER.forEach(function (k) {
      var i = AU.item(r, k); if (!i.count) { none.push(LABEL[k]); return; }
      var li = document.createElement('li'); li.dataset.kind = k; var n = document.createElement('span'); n.className = 'au-n'; n.textContent = LABEL[k] + ': ' + i.count;
      li.appendChild(n);
      if (DROP[k]) { var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Remove'; b.dataset.kind = k; b.setAttribute('aria-label', 'Remove ' + LABEL[k]); b.addEventListener('click', function () { remove(k); }); li.appendChild(b); } else { var s = document.createElement('span'); s.textContent = STAYS[k] || ''; li.appendChild(s); }
      var d = document.createElement('span'); d.className = 'au-d'; d.textContent = detail(i); li.appendChild(d); ul.appendChild(li);
    });
    var all = document.createElement('li'); all.dataset.kind = 'all'; var ab = document.createElement('button'); ab.type = 'button'; ab.id = 'au-all'; ab.textContent = 'Remove all that can be removed'; ab.addEventListener('click', function () { remove('all'); }); all.appendChild(ab); ul.appendChild(all);
    $('au-say').textContent = 'Looked at: ' + r.bytes + ' bytes, ' + r.pages + ' pages. Found none of: ' + none.join(', ') + '.';
    log('§AUDIT-PANEL kinds=' + ORDER.filter(function (k) { return AU.item(r, k).count; }).map(function (k) { return k + '=' + AU.item(r, k).count; }).join(',') + ' bytes=' + r.bytes);
  }
  async function look() { if (busy || !host.hasFile()) return; busy = true; $('au-say').textContent = 'Looking...'; try { render(await AU.scan(await host.bytes())); } finally { busy = false; } }
  async function remove(kind) {
    if (busy || !host.hasFile()) return; busy = true;
    try {
      var drop = kind === 'all' ? ORDER.filter(function (k) { return DROP[k] && AU.item(last, k).count; }).reduce(function (a, k) { return a.concat(DROP[k]); }, []) : DROP[kind], b = await host.bytes();
      var r = await RX.clean(b, { drop: drop }); if (!r.ok) { $('au-say').textContent = 'Nothing was changed: ' + r.refused.map(function (x) { return x.message; }).join(' '); return; }
      var gone = drop.indexOf('embedded') >= 0 && AU.item(last, 'embedded').detail.files.some(function (f) { return f.history; });
      await host.apply(r.bytes, gone ? 'history removed at ' + new Date().toISOString().replace(/\.\d+Z$/, 'Z') : null);
      var again = await AU.scan(await host.bytes()); busy = false; render(again);
      $('au-say').textContent = 'Removed: ' + (kind === 'all' ? 'everything listed that can be removed' : LABEL[kind]) + '. ' + $('au-say').textContent; log('§AUDIT-REMOVE kind=' + kind + ' drop=' + drop.join(',') + ' bytesBefore=' + b.length + ' bytesAfter=' + r.bytes.length);
    } finally { busy = false; }
  }
  function sync() { if (!host || !$('au-go')) return; var has = host.hasFile(); $('au-go').disabled = !has; if (!has) { last = null; $('au-list').innerHTML = ''; $('au-say').textContent = 'Lists what this file holds: its information, attached files, comments, links, earlier saves.'; } }
  function init(h) {
    host = h; css(); var aside = document.querySelector('aside'); if (!aside) return;
    var hd = document.createElement('h3'); hd.id = 'au-h'; hd.textContent = 'What is inside this file'; var row = document.createElement('div'); row.id = 'au-row';
    row.innerHTML = '<button id="au-go" type="button" disabled title="List what the file holds: its information, attached files, comments, links, earlier saves, and where each one is">Look inside</button><ul id="au-list"></ul><div id="au-say" role="status" aria-live="polite">Lists what this file holds: its information, attached files, comments, links, earlier saves.</div>';
    var at = $('at-h') || null; aside.insertBefore(hd, at); aside.insertBefore(row, at); $('au-go').addEventListener('click', look); sync();
  }
  return { init: init, sync: sync, look: look };
});
