// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// forms_ui.js - the form fields of ONE page as controls over the page (E4, bim-compiler prompts/PDF_EDITING_BASICS.md E4.2 R10). No PDF code here: the fields come from
//   PdfForms.list (forms.js, the one owner), a commit goes back to the page through hooks.commit(field, value), which writes it with PdfForms.fill.
// mount(div, size, page, fields, hooks) -> { count, locked, skipped } - one control per visible widget of this page over its /Rect (positions in % of the page, so it follows any width):
//   text -> input / textarea, check box -> checkbox, radio -> radio (one per widget), choice -> select (an editable combo: input + datalist); a locked field is a box that says why when tapped.
//   A control carries data-field (the full name), data-kind, data-page. A commit is the `change` event (Enter, leaving the field, a click on a box, a pick in a list).
// hooks: commit(field, value) -> Promise, locked(field), busy() -> bool
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.FormsUI = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function place(e, b, W, H) { e.style.left = (b[0] / W * 100) + '%'; e.style.top = (b[1] / H * 100) + '%'; e.style.width = (Math.max(1, b[2] - b[0]) / W * 100) + '%'; e.style.height = (Math.max(1, b[3] - b[1]) / H * 100) + '%'; }
  function mount(div, size, page, fields, hooks) {
    document.querySelectorAll('.ff-layer').forEach(function (x) { x.remove(); });   // one form layer at a time: the page that was filled before has none now
    var W = size[0], H = size[1], lay = el('div', 'ff-layer'), out = { count: 0, locked: 0, skipped: 0 }, k = (div.clientWidth || W) / W; lay.dataset.page = page;
    fields.forEach(function (f) {
      f.widgets.forEach(function (w, wi) {
        if (w.page !== page) return;
        if (!w.rect || w.hidden || f.kind === 'pushbutton') { out.skipped++; return; }
        var c, h = w.rect[3] - w.rect[1], fs = Math.max(8, Math.min(18, h * k * 0.62));
        if (f.lock) {
          c = el('div', 'ff-c ff-lk'); c.dataset.lock = f.lock; c.title = 'Locked: ' + f.why; c.addEventListener('click', function () { hooks.locked(f); }); out.locked++;
        } else if (f.kind === 'text') {
          c = f.multiline ? el('textarea', 'ff-c') : el('input', 'ff-c'); if (f.password) c.type = 'password'; else if (!f.multiline) c.type = 'text'; if (f.maxLen > 0) c.maxLength = f.maxLen; c.value = f.value || ''; c.autocomplete = 'off'; c.spellcheck = false;
          c.addEventListener('change', function () { hooks.commit(f, c.value); });
        } else if (f.kind === 'checkbox') {
          c = el('input', 'ff-c'); c.type = 'checkbox'; c.checked = !!f.value; c.addEventListener('change', function () { hooks.commit(f, c.checked); });
        } else if (f.kind === 'radio') {
          c = el('input', 'ff-c'); c.type = 'radio'; c.name = 'ff-' + f.id; c.checked = f.value !== '' && f.value === f.states[wi]; c.dataset.state = f.states[wi]; c.title = f.labels[wi];
          c.addEventListener('change', function () { if (c.checked) hooks.commit(f, f.states[wi]); });
        } else if (f.kind === 'choice' && f.combo && f.edit) {
          c = el('input', 'ff-c'); c.type = 'text'; c.value = f.value || ''; var dl = el('datalist'); dl.id = 'ffl-' + f.id + '-' + wi; f.options.forEach(function (o) { var op = el('option'); op.value = o.value; op.label = o.display; dl.appendChild(op); }); c.setAttribute('list', dl.id); lay.appendChild(dl);
          c.addEventListener('change', function () { hooks.commit(f, c.value); });
        } else if (f.kind === 'choice') {
          c = el('select', 'ff-c'); if (!f.combo) { c.size = Math.max(2, Math.floor(h / 14)); if (f.multi) c.multiple = true; }
          if (f.combo) { var none = el('option'); none.value = ''; none.textContent = ''; c.appendChild(none); }
          f.options.forEach(function (o) { var op = el('option'); op.value = o.value; op.textContent = o.display; op.selected = f.multi ? (f.value || []).indexOf(o.value) >= 0 : f.value === o.value; c.appendChild(op); });
          c.addEventListener('change', function () { hooks.commit(f, f.multi ? Array.prototype.filter.call(c.options, function (o) { return o.selected; }).map(function (o) { return o.value; }) : c.value); });
        } else { out.skipped++; return; }
        c.classList.add('ff-' + f.kind); c.dataset.field = f.name; c.dataset.kind = f.kind; c.dataset.page = page; c.dataset.w = String(wi); c.style.fontSize = fs + 'px'; place(c, w.rect, W, H); lay.appendChild(c); out.count++;
      });
    });
    div.appendChild(lay); return out;
  }
  return { mount: mount };
});
