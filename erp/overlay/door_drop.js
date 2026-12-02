// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// overlay/door_drop.js - DRAG A MARKED WORKBOOK ONTO THE ERP, A DRAFT APPEARS (bim-compiler prompts/SHEET_FRONT_DOOR.md section 29.5, slice 1) - an OVERLAY over erp/idempiere.html
//   (prompts/ERP_DEPTH_FILM.md section EXTENSION-LAYER LAW): the windows stay the legacy twin and gain no viewer; the core carries no line of this. Witness: W-DOOR-DROP (erp/tests/witness_door_drop.js).
// WHAT IT DOES: a `window` listener (bubble phase) for dragover / drop that acts only when the event carries files, is not already handled by an element that wants it (the six drop zones
//   of the page call preventDefault on their own element, so e.defaultPrevented is true here and this file stays out), is not on a file input, and is not over the open Attachment dialog.
//   Per dropped file, each judged on its own: an .xlsx that carries `_door_tags` is read with the existing sheet-door readers (xlsx_host.js + host_shim.js), SheetDoor.file runs UNCHANGED inside
//   __crud.withModelTrx (the same Trx the page's own Import menu entry uses, idempiere.html runProcess), the one op group is committed with __crud.applyOpGroup, the dropped file's bytes are attached
//   to the new record through the page's generic attachment module (window.__idmpAttach, W-ATTACH), and the record is shown in its standard window (IdmpHost.zoom = AEnv.zoom). The door passes no
//   DocAction: Import Invoice's own default PR leaves the document In Progress, not posted (legacy ImportInvoice.java:53, MInvoice.java:1811-1814); completing it is the window's own button.
// MASTER DATA AT THE DROP (SHEET_FRONT_DOOR.md section 29.8, slice 2b): a document whose partner or products the books do not hold is first only PLANNED (SheetDoor.file runs legacy's own Import Invoice up to its commit points and
//   takes the run back); ONE dialog asks, in plain words, before anything is written. Cancel (or Escape) writes nothing. OK: legacy's own order, each step a signed group - Import Product makes the products (it commits,
//   ImportProduct.java:435, :652), Import Invoice's new-partner loop makes the partner, its location and its contact (it commits at ImportInvoice.java:649), then the document is filed, then the file attached. Nothing is
//   defaulted here: every created row is what the two legacy processes and the model classes give (erp/processes/ImportInvoice.js, ImportProduct.js, model_master.js).
// TWIN RULES kept, only said in words (nothing softened): organisation * -> legacy's own "Invalid Org" from Import Invoice (ImportInvoice.java: AD_Org_ID must be > 0 for a document); a second invoice of
//   the same number / partner / type -> legacy's unique index c_invoice_documentno_target; the process's own error text for an unknown partner / product ("No BPartner" ...).
// A DROPPED PDF (SHEET_FRONT_DOOR.md §34.3, slice B): a file that starts %PDF- is read by the SAME files the PDF page uses (pdf.js, pdf_open.js, report_reader.js, pdf_history.js, sheet_history.js, door_marks.js - loaded on the first PDF
//   drop only, none of them before it, and a workbook drop loads none of them). Its marks are the embedded file _door_tags.json (none: "not marked for the ERP yet"); its carried history must verify AND match the printed page (else it was changed
//   outside the PDF page: refused in words); then the ERP READS THE PRINTED PAGE AGAIN, takes the marked cells (never the file's say-so) and runs the SAME runner(...).file as a workbook: same checks, same dialog, same draft, the PDF attached.
// A DROPPED PDF THAT CARRIES ITS OWN INVOICE (SHEET_FRONT_DOOR.md §40): a Factur-X / ZUGFeRD (CII) or UBL invoice embedded in the PDF is found by pdf/invoice_xml.js (the ONE reader, also W-HAND-MARKS's oracle) and the draft is made from THAT DATA, no marks needed: its own arithmetic is
//   judged first (EN 16931 business rules, pdf/door_xml.js judge), the side is decided from the buyer / seller against our client / organisation (AD_Client.Name, AD_Org.Name, AD_OrgInfo.TaxID; neither -> refused), and the data becomes the same template + cells a marked page becomes, so the SAME runner,
//   dialog, checks and draft follow. A file with marks AND data: the data wins, a disagreeing mark is refused by name. The books' own tax decides the total (legacy computes tax; the draft keeps it): a different total than the data's is said in words, never hidden.
// A CODE ON THE PAGE IS DATA (SHEET_FRONT_DOOR.md §43): the QR codes of a dropped PDF are read on this device (pdf/code_scan.js; the browser's reader or the vendored jsQR, lazily) and decoded by the ONE table of formats (pdf/code_formats.js).
//   Their facts CHECK the draft before anything is written: the total (and currency, seller tax number) against the invoice data, or against the marked total - a contradiction is refused in words; a seller tax number the books hold on exactly one
//   partner picks that partner (supplier invoices); a MyInvois UUID and its verify link go into the drop's own words and the attachment's text note (AD_Attachment.TextMsg) - NO new column. A QR has no line items: it never drafts by itself.
// A DROPPED MYINVOIS FILE (SHEET_FRONT_DOOR.md §48.3): a file that is neither PDF nor zip and whose text starts '<' or '{' is read by the SAME reader (pdf/invoice_xml.js: UBL 2.1 XML, LHDN's JSON form, the SDK's Get Document answer) and goes through the SAME readData
//   as a PDF's embedded data. Only the engine and the data readers are loaded (XML_LOAD, picked from PDF_LOAD: no second literal). A 3-letter country (MyInvois writes MYS) becomes the books' own 2-letter code by C_Country.ISOCountryCodeAlpha3 before staging (legacy matches
//   I_Invoice.CountryCode on C_Country.CountryCode). The MyInvois UUID, status and validation link of a Get Document answer go into the drop's words and the attachment's text note (§43's channel, no new column); a bare UBL file is said to carry no UUID.
// "USE <NAME>" (§33 change 4): when the printed partner is not found by search key and its printed name equals (trimmed, case-insensitive) the Name of EXACTLY ONE active partner of the client, the dialog offers Use <Name> / Create new / Cancel.
//   Use changes only the STAGED row's partner key (what a user does in legacy's Import Invoice window before pressing the process); no document or master row is touched, nothing is created.
// NO per-window / per-table code: the table comes from the engine's answer (res.record.table), its window from ad_table.AD_Window_ID / PO_Window_ID, the key from the committed group.
// NOTHING is loaded before a drop: SheetJS, the engine, the readers and the attachment module come on the first drop (a page with no drop requests none of them).
// Reads the core only through published seams: window.APP, window.__crud (withModelTrx, applyOpGroup, withTipQuery, withSidecar), window.ModelLayer, window.AdProcess, window.__idmpAttach, window.IdmpHost.zoom.
(function () {
  'use strict';
  if (window.DoorDrop) return;
  // lazy loads: '<path>?v=CODE' literals are kept current by scripts/bump.js (erp/modules.json list of this file)
  var me = document.currentScript && document.currentScript.src, BASE = me ? me.replace(/[^\/]*(\?.*)?$/, '') : '';   // erp/overlay/
  var LOAD = [['XLSX', '../xlsx.mini.min.js?v=3120abba'], ['SheetDoor', '../sheet_door.js?v=e82eb518'], ['SheetAddinExcel', '../sheet_addin/excel_host.js?v=75fb24e0'],
    ['SheetAddinXlsx', '../sheet_addin/xlsx_host.js?v=1b26dcdd'], ['SheetAddin', '../sheet_addin/host_shim.js?v=ed437ff0']];
  // a PDF drop loads these instead of the workbook readers (the engine, SheetDoor = LOAD[1], is the one file both share: one literal, so the manifest lists it once): the PDF page's own files, never a second copy
  var PDF_LOAD = [['pdfjsLib', '../../modeller/lib/pdfjs/pdf.min.js'], ['SheetHistory', '../sheet_history.js'], LOAD[1], ['ReportReader', '../../pdf/report_reader.js'],
    ['PdfOpen', '../../pdf/pdf_open.js'], ['PdfHistory', '../../pdf/pdf_history.js'], ['DoorRoles', '../../pdf/door_roles.js'], ['DoorMarks', '../../pdf/door_marks.js'], ['InvoiceXml', '../../pdf/invoice_xml.js'], ['DoorXml', '../../pdf/door_xml.js'],
    ['CodeFormats', '../../pdf/code_formats.js'], ['PdfCodes', '../../pdf/code_scan.js']], WORKER = '../../modeller/lib/pdfjs/pdf.worker.min.js';
  var XML_LOAD = PDF_LOAD.filter(function (x) { return ['SheetDoor', 'DoorRoles', 'DoorMarks', 'InvoiceXml', 'DoorXml'].indexOf(x[0]) >= 0; });   // §48.3 rule 7: a bare e-invoice file needs only the engine and the data readers
  var TAGS = '_door_tags', chain = Promise.resolve(), first = true, firstPdf = true, last = null, CUR = { codes: [], root: null };   // CUR: the QR codes of the PDF being read now (§43; drops are taken one at a time, `chain`)

  function log(s) { try { console.log(s); } catch (e) { /* no console */ } }
  function el(tag, attrs, text) { var e = document.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text != null) e.textContent = text; return e; }
  function hasFiles(e) { var t = e.dataTransfer && e.dataTransfer.types; for (var i = 0; t && i < t.length; i++) if (t[i] === 'Files') return true; return false; }
  function onFileInput(e) { var t = e.target; return !!(t && t.closest && t.closest('input[type=file]')); }
  function dialogOpen() { return !!document.getElementById('att-ov'); }   // the Attachment dialog (ad_attachment.js): legacy's own drop area, not ours
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = BASE + src; s.onload = res; s.onerror = function () { rej(new Error(src.replace(/\?.*/, '') + ' could not be loaded')); }; document.head.appendChild(s); }); }
  function loadList(list) { return list.reduce(function (p, x) { return p.then(function () { return window[x[0]] ? null : loadScript(x[1]); }); }, Promise.resolve()); }
  function loadAll() { return loadList(LOAD); }

  // ── what the user is told: one line per file, plain words ──
  function noteBox() {
    var n = document.getElementById('door-drop-note'); if (n) return n;
    n = el('div', { id: 'door-drop-note', role: 'status', 'aria-live': 'polite' });
    n.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:200;max-width:min(680px,92vw);padding:9px 34px 9px 14px;border-radius:6px;background:#1d2733;color:#fff;font:13px/1.45 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.3)';
    var x = el('button', { type: 'button', 'aria-label': 'Close' }, '×'); x.style.cssText = 'position:absolute;right:6px;top:4px;border:0;background:transparent;color:#fff;font-size:18px;cursor:pointer';
    x.addEventListener('click', function () { n.remove(); }); n.appendChild(x); document.body.appendChild(n); return n;
  }
  function say(name, state, text) {
    var n = noteBox(), row = n.querySelector('[data-door-drop-file="' + String(name).replace(/"/g, '') + '"]');
    if (!row) { row = el('div', { 'data-door-drop-file': name }); n.appendChild(row); }
    row.setAttribute('data-state', state); row.textContent = (name ? name + ': ' : '') + text;
    log('§DOOR-DROP-SAY file="' + name + '" state=' + state + ' text="' + text + '"');
  }
  function resetNote() { var n = document.getElementById('door-drop-note'); if (n) n.remove(); }
  // legacy's own process text ("ERR=No BPartner, ") without its markup
  function plain(t) { return String(t || '').replace(/ERR=/g, '').replace(/\s*,\s*$/, '').replace(/\s+/g, ' ').trim(); }

  function tip(sql, args) { return window.__crud.withTipQuery(function (q) { return q(sql, args || []); }) || []; }
  function sidecarReady() { return new Promise(function (res) { var C = window.__crud; if (C && typeof C.withSidecar === 'function' && typeof C.kernelDb === 'function' && !C.kernelDb()) C.withSidecar(function () { res(); }); else res(); }); }
  function commit(ops) { return new Promise(function (res) { window.__crud.applyOpGroup(ops, function (cr) { res(cr || { committed: false }); }); }); }

  // ── the one dialog (SHEET_FRONT_DOOR.md 29.8 item 3): plain words, shown BEFORE anything is written. Cancel is the safe default (focus starts on it; Escape = Cancel; Enter acts only on the button that has focus). No browser
  //   alert / confirm / prompt (they block automation and cannot be styled). ──
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function askWords(needs) {
    var parts = [];
    if (needs.partners.length) parts.push(plural(needs.partners.length, 'new Business Partner', 'new Business Partners') + ' (' + needs.partners.map(function (p) { return p.name || p.value; }).join(', ') + ')');
    if (needs.products.length) parts.push(plural(needs.products.length, 'new Product', 'new Products') + ' (' + needs.products.map(function (p) { return p.value; }).join(', ') + ')');
    return 'This document needs ' + parts.join(' and ') + '. Create ' + (needs.partners.length + needs.products.length === 1 ? 'it' : 'them') + ' and draft the invoice?' +
      (needs.sameName ? ' ' + needs.sameName.count + ' Business Partners are already named "' + needs.sameName.name + '", so none can be picked for you.' : '');   // two or more equal names: no "Use" offered, said in words (§34.3)
  }
  // ONE dialog builder for both questions: plain words, shown BEFORE anything is written. Cancel is always the Escape answer; Tab / Shift+Tab stay inside the dialog; Enter acts only on the button that has focus. No browser alert / confirm / prompt
  //   (they block automation and cannot be styled). buttons = [{ key, label, value }] in the order they are laid out; focus = the key that starts with focus.
  function choose(name, text, buttons, focus, shown, answered) {
    return new Promise(function (resolve) {
      var back = document.activeElement, ov = el('div', { id: 'door-drop-ask', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'door-drop-ask-t' }), box = el('div', {}), t = el('div', { id: 'door-drop-ask-t', 'data-ask': 'text' }, name + ': ' + text);
      ov.style.cssText = 'position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45)';
      box.style.cssText = 'max-width:min(520px,92vw);padding:18px 20px;border-radius:8px;background:#1d2733;color:#fff;font:14px/1.5 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.45)';
      var row = el('div', {}), els = buttons.map(function (b) { var e = el('button', { type: 'button', 'data-ask': b.key }, b.label); e.style.cssText = 'padding:6px 16px;border-radius:6px;border:1px solid #6fb0ee;background:' + (b.primary ? '#2a5f99' : 'transparent') + ';color:#fff;font:inherit;cursor:pointer'; return e; });
      row.style.cssText = 'margin-top:14px;display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap';
      var done = function (v) { document.removeEventListener('keydown', key, true); ov.remove(); try { if (back && back.focus) back.focus(); } catch (e) { /* gone */ } log(answered(v)); resolve(v); };
      var key = function (e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(buttons.filter(function (b) { return b.key === 'cancel'; })[0].value); }
        else if (e.key === 'Tab') { e.preventDefault(); var at = els.indexOf(document.activeElement); els[(at + (e.shiftKey ? els.length - 1 : 1) + (at < 0 ? 1 : 0)) % els.length].focus(); }   // focus stays inside the dialog
      };
      els.forEach(function (e, i) { e.addEventListener('click', function () { done(buttons[i].value); }); row.appendChild(e); });
      box.appendChild(t); box.appendChild(row); ov.appendChild(box); document.body.appendChild(ov);
      document.addEventListener('keydown', key, true); els[buttons.map(function (b) { return b.key; }).indexOf(focus)].focus();
      log(shown(t.textContent));
    });
  }
  function ask(name, needs) {
    return choose(name, askWords(needs), [{ key: 'cancel', label: 'Cancel', value: false }, { key: 'ok', label: 'OK', value: true, primary: true }], 'cancel',
      function (text) { return '§DOOR-DROP-ASK-SHOWN file="' + name + '" partners=' + needs.partners.length + ' products=' + needs.products.length + ' text="' + text + '"'; },
      function (v) { return '§DOOR-DROP-ASK file="' + name + '" answer=' + (v ? 'OK' : 'Cancel'); });
  }
  // the partner the books already hold under this printed NAME (§34.3): exact name, trimmed, case-insensitive, active, this client. Returns { printed, rows } - the dialog offers Use only for exactly one.
  function sameName(printed) {
    var C = window.APP && window.APP.clientId, p = String(printed == null ? '' : printed).trim();
    if (!p) return { printed: p, rows: [] };
    return { printed: p, rows: tip("SELECT c_bpartner_id AS id, value, name FROM c_bpartner WHERE ad_client_id=? AND isactive='Y' AND lower(trim(name))=lower(?) ORDER BY c_bpartner_id", [C, p.toLowerCase()]) };
  }
  // §43: the active partners of this client that hold this tax number (C_BPartner.TaxID), compared as letters and digits only, case ignored
  function byTaxId(taxId) {
    var C = window.APP && window.APP.clientId, n = window.CodeFormats.norm(taxId); if (!n) return [];
    return tip("SELECT c_bpartner_id AS id, value, name, taxid FROM c_bpartner WHERE ad_client_id=? AND isactive='Y' AND taxid IS NOT NULL AND trim(taxid) <> '' ORDER BY c_bpartner_id", [C]).filter(function (x) { return window.CodeFormats.norm(x.taxid) === n; });
  }
  function askUse(name, printed, hit, needs) {
    var more = needs.products.length ? ' (The ' + plural(needs.products.length, 'new Product', 'new Products') + ' it also needs will be asked about next.)' : '';
    return choose(name, 'The partner "' + printed + '" is not in the books under that key, but a Business Partner named "' + hit.name + '" is (key ' + hit.value + '). Use ' + hit.name + ', or create a new partner?' + more,
      [{ key: 'cancel', label: 'Cancel', value: 'cancel' }, { key: 'create', label: 'Create new', value: 'create' }, { key: 'use', label: 'Use ' + hit.name, value: 'use', primary: true }], 'use',
      function (text) { return '§DOOR-DROP-USE-SHOWN file="' + name + '" printed="' + printed + '" name="' + hit.name + '" key=' + hit.value + ' text="' + text + '"'; },
      function (v) { return '§DOOR-DROP-USE file="' + name + '" answer=' + v; });
  }

  // the runner host_shim.fileIt calls: ONE Trx over the page's tip-shadowed books per step; on ok its op group is committed (a refusal commits nothing). A document that needs master data is first only PLANNED
  //   (nothing is committed): the dialog asks; on OK legacy's own order follows - the products (Import Product commits, ImportProduct.java:435/:652), the partner with its location and contact (Import Invoice commits
  //   at :649), then the document - each its own signed group; on Cancel nothing was written.
  function runner(out, fileName) {
    return { file: async function (tpl, cells0, ledgerLines, noSavedResult) {
      var cells = cells0;   // the staged row's values; "Use <Name>" replaces ONE of them (the partner key) in a copy, never the file's
      await sidecarReady();
      var ML = window.ModelLayer, AP = window.AdProcess;
      var run = function (stage) {
        var box = null;
        window.__crud.withModelTrx(function (query, env) {
          var trx = new ML.Trx(query, env), r = window.SheetDoor.file(trx, { AP: AP, ML: ML }, tpl, cells, { AD_Client_ID: env.client, AD_Org_ID: env.org, noSavedResult: noSavedResult || [], stage: stage });
          box = { r: r, ops: r.ok ? trx.groupOps() : [], log: trx.log };
        });
        if (box) box.log.forEach(function (l) { if (/^§(SHEET_DOOR|IMPORT_INVOICE|IMPORT_PRODUCT)/.test(l)) log(l); });
        return box;
      };
      var fail = function (r, words) { r.ok = false; r.verdict = 'REFUSED'; r.reason = words; out.r = r; return { result: r, ledgerLine: null, facts: null }; };
      var box = run(undefined);
      if (!box) return fail({ writes: [], checks: [] }, 'the books are not ready');
      var r = box.r; out.r = r; out.groups = []; out.made = { partners: [], products: [] };
      // §34.3 "Use <Name>": the partner is not found by search key - legacy's Import Invoice either would make it (NEEDS-MASTER) or cannot ("No BPartner", e.g. no country printed) - and the printed name is the Name of EXACTLY ONE active
      //   partner: the user may use that one. Only the STAGED row's partner key changes (the engine is run again on it); nothing is created. Two or more equal names: no offer, said in words (the dialog below, or the refusal).
      var unresolved = (r.verdict === 'NEEDS-MASTER' && r.needs && r.needs.partners.length === 1) || (!r.ok && !out.cancelled && /No BPartner/.test(String(r.reason || '')));
      var hint = codeHint(CUR.codes);   // §43
      if (unresolved && hint && hint.taxId && tpl.header && tpl.header.partner && tpl.fixed && tpl.fixed.issotrx === 'N') {   // §43: the supplier by the TAX NUMBER its code gives: exactly one active partner of the client holds it
        var tx = byTaxId(hint.taxId);
        log('§DOOR-DROP-TAXMATCH file="' + fileName + '" taxId=' + hint.taxId + ' matches=' + tx.length);
        if (tx.length === 1) {
          cells = Object.assign({}, cells0); cells[tpl.header.partner] = tx[0].value; out.used = { name: tx[0].name, value: tx[0].value, byTaxId: hint.taxId };
          box = run(undefined); if (!box) return fail({ writes: [], checks: [] }, 'the books are not ready'); r = box.r; out.r = r; unresolved = false;
          log('§DOOR-DROP-USED file="' + fileName + '" key=' + out.used.value + ' by=taxid verdict=' + r.verdict);
        }
      }
      if (unresolved && tpl.header && tpl.header.partner) {
        var printed = String((tpl.header.partnername && cells[tpl.header.partnername]) || cells[tpl.header.partner] || '').trim(), same = sameName(printed);
        log('§DOOR-DROP-SAMENAME file="' + fileName + '" printed="' + printed + '" matches=' + same.rows.length);
        if (same.rows.length === 1) {
          var pick = await askUse(fileName, printed, same.rows[0], r.needs || { partners: [], products: [] });
          if (pick === 'cancel') { out.cancelled = true; return fail({ writes: [], checks: [] }, 'cancelled'); }
          if (pick === 'use') {
            cells = Object.assign({}, cells0); cells[tpl.header.partner] = same.rows[0].value; out.used = { name: same.rows[0].name, value: same.rows[0].value };
            box = run(undefined); if (!box) return fail({ writes: [], checks: [] }, 'the books are not ready'); r = box.r; out.r = r;
            log('§DOOR-DROP-USED file="' + fileName + '" key=' + out.used.value + ' verdict=' + r.verdict);
          }
        } else if (same.rows.length > 1) { out.sameName = { name: printed, count: same.rows.length }; if (r.needs) r.needs.sameName = out.sameName; }
      }
      if (r.verdict === 'NEEDS-MASTER') {
        out.needs = r.needs;
        if (!(await ask(fileName, r.needs))) { out.cancelled = true; return fail({ writes: [], checks: [] }, 'cancelled'); }       // Cancel: nothing at all was written
        var steps = [r.needs.products.length ? 'products' : null, r.needs.partners.length ? 'partners' : null].filter(Boolean);
        for (var i = 0; i < steps.length; i++) {
          var b = run(steps[i]);
          if (!b || !b.r.ok) { var rr = b ? b.r : { writes: [], checks: [] }; return fail(rr, (rr.reason || 'it could not be made') + (out.groups.length ? ' (what was made before it stays)' : '')); }
          var c = await commit(b.ops); out.groups.push({ what: steps[i], ops: b.ops, cr: c });
          if (!c.committed) return fail({ writes: [], checks: [] }, 'the books did not accept the new ' + steps[i] + ' (' + (c.reason || 'not committed') + ')');
          out.made[steps[i]] = b.r.created[steps[i]];
        }
        box = run('invoice'); if (!box) return fail({ writes: [], checks: [] }, 'the books are not ready'); r = box.r; out.r = r;
      }
      out.ops = box.ops;
      if (r.ok) {
        var cr = await commit(box.ops); out.cr = cr;
        if (!cr.committed) { r.ok = false; r.verdict = 'REFUSED'; r.reason = 'the books did not accept it (' + (cr.reason || 'not committed') + ')'; }
      }
      return { result: r, ledgerLine: null, facts: null };
    } };
  }

  // the committed header record: its key from the group, its dictionary rows (table id, window)
  function whereIs(rec, ops, cr) {
    var t = String(rec.table).toLowerCase(), idx = -1;
    for (var i = 0; i < ops.length; i++) if (ops[i].op_type === 'CRUD_CREATE' && String(ops[i].table || ops[i].key).toLowerCase() === t) { idx = i; break; }
    var id = idx >= 0 && cr.ids && cr.ids[idx] != null ? -Number(cr.ids[idx]) : null;   // listTip gives a CRUD_CREATE row the pk -(kernel op id) (crud_overlay _resolveOpRefs)
    var d = tip('SELECT ad_table_id, ad_window_id, po_window_id FROM ad_table WHERE lower(tablename)=?', [t])[0] || {};
    var win = String(rec.issotrx) === 'N' && d.po_window_id != null ? d.po_window_id : d.ad_window_id;   // AEnv.getZoomWindowID: the table's window, its PO window for a purchase-side record
    // the committed row, read back: its key column is the dictionary's (AD_Column.IsKey), and its <Table>_UU is what the window's own Attachment button looks the record up by
    //   (MAttachment.get: Record_ID when > 0, else Record_UU; a record made in this session has a negative id) - so the attachment is saved under both, as the dialog does (ad_attachment.js ctxFor)
    var kc = (tip("SELECT columnname FROM ad_column WHERE ad_table_id=? AND iskey='Y'", [d.ad_table_id])[0] || {}).columnname, row = id != null && kc ? tip('SELECT * FROM ' + t + ' WHERE ' + kc + '=?', [id])[0] : null;
    return { id: row ? id : null, uu: row && row[t + '_uu'] != null ? String(row[t + '_uu']) : null, tableId: d.ad_table_id, windowId: win };
  }
  async function attach(rec, at, file, bytes) {
    var A = window.__idmpAttach; if (!A) throw new Error('the attachment module is not available');
    var AT = await A.load(); if (!AT) throw new Error('the attachment module did not load');
    var r = await AT.save(A.host(), { tableId: at.tableId, tableName: rec.table, recordId: at.id, recordUU: at.uu }, null, AT.addEntry([], file.name, bytes), at.note || '');   // at.note: the codes' words (§43), the attachment's text note
    log('§DOOR-DROP-ATTACH file="' + file.name + '" record=' + at.id + ' ok=' + r.ok + ' op=' + r.op + ' bytes=' + r.bytes + ' store=' + (r.store ? 1 : 0));
    return r;
  }

  // ── a dropped PDF (§34.3): the marks it carries, the printed page read AGAIN, the history judged by the PDF page's own checker ──
  function isPdf(b) { return b.length > 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d; }   // "%PDF-" at byte 0
  var STATUS = 'Z0';   // the engine writes its plain words of a refusal to the template's status cell; a PDF has no cell to hold it, so the overlay names one it never reads back
  // -> { words } (a refusal, in plain words) | { tpl, cells } (what runner.file takes: exactly what a workbook drop hands it)
  async function readPdf(name, bytes, A) {
    CUR.codes = []; CUR.root = null;
    var refuse = function (words, why) { log('§DOOR-DROP-PDF file="' + name + '" refused=' + why); return { words: words }; };
    try { await loadList(PDF_LOAD); window.pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(BASE + WORKER, location.href).href; } catch (e) { log('§DOOR-DROP-ERROR load ' + (e && e.message)); return { words: 'The ERP could not load what it needs to read this PDF (' + (e && e.message) + ').' }; }
    var r = await window.PdfOpen.open(window.pdfjsLib, bytes);
    if (!r.ok) return refuse(r.named === 'needs-password' || r.named === 'wrong-password' ? 'This PDF is locked with a password, so the ERP cannot read it.' : 'This PDF is damaged and could not be opened (' + r.message + ').', r.named);
    CUR.codes = await codesOf(name, bytes);   // §43: what the QR codes on the pages say (none: [])
    var data = window.InvoiceXml.find(r.attachments || {});   // §40 rule (1): the invoice rides inside the PDF as data - then THE DATA is the invoice, not marks
    (data.ignored || []).forEach(function (x) { log('§DOOR-DROP-XML file="' + name + '" ignored=' + x.name + ' why="' + x.why + '"'); });
    if (data.found) return readData(name, r, data, A, refuse);
    var raw = r.attachments && r.attachments[window.PdfOpen.MARKS];
    if (!raw && CUR.codes.length) return refuse('This file is not marked for the ERP yet, and it carries no invoice data. ' + codeSays(CUR.codes) + ' A QR code has no line items, so it cannot make a draft by itself: mark the file on the PDF page, or use a file that carries its invoice data.', 'no-codes-only');
    if (!raw) return refuse('This file is not marked for the ERP yet.', 'no-marks');
    var tpl = window.DoorMarks.parse(raw);
    if (!tpl) return refuse('This PDF carries marks for the ERP that could not be read. Open it on the PDF page and mark it again.', 'marks-unreadable');
    if (!A.orgId) return refuse('Choose an organisation at login: a document cannot be filed under *.', 'org-star');   // legacy: Import Invoice refuses AD_Org_ID 0 (Invalid Org)
    // the carried history must verify AND be bound to the numbers the page prints now (pdf_history.js check, the PDF page's own judge); none carried is judged by the checks below alone
    var c = await window.PdfHistory.check(window.SheetHistory, window.ReportReader, r.history, r.items);
    log('§DOOR-DROP-PDF file="' + name + '" pages=' + r.pages + ' history=' + c.state + ' entries=' + c.entries + (c.of != null ? ' cells=' + c.of + ' differ=' + c.differ : '') + ' sheet=' + tpl.sheet);
    if (c.state === 'ok' && c.history && c.history[0] && c.history[0].hash) CUR.root = String(c.history[0].hash);   // §53: the first entry's hash outlives every edit; the head does not
    if (c.state === 'broken') return refuse('This PDF was changed outside the PDF page: the history kept inside it does not hold together (entry ' + c.brokenAt + ' of ' + c.entries + '). Open it on the PDF page and save it again.', 'history-broken');
    if (c.state === 'mismatch') return refuse('This PDF was changed outside the PDF page: ' + c.first.cell + (c.first.page > 1 ? ' on page ' + c.first.page : '') + ' prints ' + (c.first.printed === undefined ? '(nothing)' : c.first.printed) + ', but the history kept inside it says ' + (c.first.history === undefined ? '(nothing)' : c.first.history) + '. Open it on the PDF page and save it again.', 'history-mismatch');
    var page = window.PdfHistory.pageOf(tpl.sheet);
    if (!page || page > r.pages) return refuse('The marks name a page this PDF does not have (' + tpl.sheet + '). Open it on the PDF page and mark it again.', 'no-such-page');
    var extraPage = window.DoorMarks.pagesOf(tpl).filter(function (q) { return q > r.pages; })[0];   // §50: the marks may name more than one page; every one must be there
    if (extraPage) return refuse('The marks name a page this PDF does not have (page ' + extraPage + '). Open it on the PDF page and mark it again.', 'no-such-page');
    var memo = {}, rd = function (q) { return memo[q] || (memo[q] = window.ReportReader.read(r.items, { page: q, textCells: true })); };   // the printed pages read AGAIN (a page with no table gives its text as cells, §50.2b): the values come from the pages, never from the file's say-so
    var E = window.DoorMarks.engine(tpl, rd), J = window.DoorMarks.judge(window.SheetDoor, tpl, rd);
    log('§DOOR-DROP-PDF file="' + name + '" page=' + page + ' ready=' + J.ready + ' verdict=' + J.verdict + ' pages=' + window.DoorMarks.pagesOf(tpl).join(','));
    if (!J.ready) return refuse('Not filed: ' + J.words, 'not-ready');
    var tpl2 = Object.assign({}, E.tpl, { header: Object.assign({}, E.tpl.header, { status: STATUS }) });
    var cm = codeCheckMarks(name, CUR.codes, E.tpl, E.cells); if (cm.words) return refuse(cm.words, 'code-' + cm.fact);   // §43: a code's total against the marked total
    return { tpl: tpl2, cells: E.cells };
  }

  // ── §43 a code on the page is data ──
  // the QR codes of the dropped PDF, read on this device and decoded by the table -> [{ page, via, dec }]. Never throws: a file whose pages cannot be searched is dropped as it was before (the reason is logged).
  async function codesOf(name, bytes) {
    try {
      var doc = await window.pdfjsLib.getDocument({ data: bytes.slice(0), isEvalSupported: false, useSystemFonts: false, verbosity: 0 }).promise, res;
      try { res = await window.PdfCodes.scan(window.pdfjsLib, doc, {}); } finally { try { await doc.destroy(); } catch (e) { /* gone */ } }
      var list = res.codes.map(function (c) { return { page: c.page, via: c.via, dec: window.CodeFormats.decode(c.bytes) }; });
      log('§DOOR-DROP-CODES file="' + name + '" pages=' + res.pages + ' mightCarry=' + res.might + ' found=' + list.length + ' decoder=' + res.decoder + (list.length ? ' formats=' + list.map(function (c) { return 'p' + c.page + ':' + c.dec.id + (c.dec.ok ? '' : '(unreadable)'); }).join(',') : ''));
      return list;
    } catch (e) { log('§DOOR-DROP-CODES file="' + name + '" error="' + (e && e.message || e) + '"'); return []; }
  }
  function codeSays(codes) { return codes.map(function (c) { return 'The QR code on page ' + c.page + ' is ' + c.dec.words + '.'; }).join(' '); }   // what the codes say, no check made
  // a code's facts against the invoice DATA (CodeFormats.erpCheck): -> { words, fact } for the first contradiction, else {}
  function codeCheckData(name, codes, inv) {
    for (var i = 0; i < codes.length; i++) {
      var c = codes[i]; if (!c.dec.ok) continue; var e = window.CodeFormats.erpCheck(c.dec, inv);
      log('§DOOR-DROP-CODE file="' + name + '" page=' + c.page + ' format=' + c.dec.id + ' checked=' + e.checked.join(',') + ' contradicts=' + e.contradicts.length + (e.notes.length ? ' notes="' + e.notes.join(' ') + '"' : ''));
      c.checked = e.checked; if (e.contradicts.length) return { words: 'Not filed: ' + e.contradicts[0].words + ' (the QR code on page ' + c.page + ' is ' + c.dec.name + ').', fact: e.contradicts[0].fact };
    }
    return {};
  }
  // a code's total against the figure marked as the page's Total (the marks path): none marked = nothing to compare it with, said in the log
  function codeCheckMarks(name, codes, tpl, cells) {
    var addr = tpl.header && tpl.header.grandtotal, printed = addr ? window.CodeFormats.figure(cells[addr]) : null;
    for (var i = 0; i < codes.length; i++) {
      var c = codes[i]; if (!c.dec.ok || c.dec.facts.total == null) continue;
      var same = printed != null && window.CodeFormats.decEq(printed, c.dec.facts.total);
      log('§DOOR-DROP-CODE file="' + name + '" page=' + c.page + ' format=' + c.dec.id + ' marksTotal=' + (printed == null ? 'none' : printed) + ' codeTotal=' + c.dec.facts.total + ' same=' + (printed == null ? 'n/a' : same));
      if (printed != null && !same) return { words: 'Not filed: The QR code says the total is ' + c.dec.facts.total + '; the total marked on the page prints ' + printed + ' (the QR code on page ' + c.page + ' is ' + c.dec.name + ').', fact: 'total' };
      c.checked = printed != null ? ['total'] : [];
    }
    return {};
  }
  function codeHint(codes) { var h = (codes || []).filter(function (c) { return c.dec.ok && c.dec.facts.sellerTaxId; })[0]; return h ? { taxId: h.dec.facts.sellerTaxId } : null; }
  // what the draft says about the codes (the drop's own words) and what the attachment keeps (its text note): the MyInvois UUID and verify link; what was checked; what a code cannot say
  function codeSaid(codes) {
    return codes.map(function (c) {
      var d = c.dec, link = d.links[0];
      if (!d.ok) return 'The QR code on page ' + c.page + ': ' + d.words;
      return 'The QR code on page ' + c.page + ' is ' + d.words.replace(/ \u00b7 Verify on the MyInvois portal$/, '') + (link ? '; verify it on the portal: ' + link.href : '') + '. ' + (c.checked && c.checked.length ? 'It agrees with the invoice on: ' + c.checked.join(', ') + '. ' : 'It was read; nothing in it could be checked against this invoice. ') + d.limits;
    }).join(' ');
  }
  function codeNote(codes) { return codes.length ? 'QR codes read on this device when this file was dropped (SHEET_FRONT_DOOR 43): ' + codeSaid(codes) : ''; }

  // our side of the books, as the side rule reads it (§40 rule 4): the client's name, the organisation's name and the organisation's tax id (legacy AD_OrgInfo.TaxID, X_AD_OrgInfo.COLUMNNAME_TaxID). The demo books' "?" is no tax id (door_xml.js normTax drops it).
  function oursOf(A) {
    var c = tip('SELECT name FROM ad_client WHERE ad_client_id=?', [A.clientId])[0] || {}, o = tip('SELECT o.name AS name, i.taxid AS taxid FROM ad_org o LEFT JOIN ad_orginfo i ON i.ad_org_id = o.ad_org_id WHERE o.ad_org_id=?', [A.orgId])[0] || {};
    return { client: c.name || null, org: o.name || null, taxIds: o.taxid ? [o.taxid] : [] };
  }
  // §40: the embedded invoice data -> { words } (a refusal) | { tpl, cells, data } exactly like a marked page. The order is the spec's: lines present (2), the data's own arithmetic (3), the side (4), marks that disagree (6), then the data becomes the document (5).
  async function readData(name, r, data, A, refuse) {
    if (data.error) return refuse('The invoice data inside this PDF could not be read (' + data.error + ').', 'xml-unreadable');
    var inv = data.inv, SD = window.SheetDoor, DX = window.DoorXml;
    log('§DOOR-DROP-XML file="' + name + '" xml=' + data.name + ' syntax=' + inv.syntax + ' profile="' + inv.profile + '" type=' + inv.typeCode + ' number="' + inv.number + '" lines=' + (inv.lines || []).length + (inv.skippedLines ? ' skippedGroupLines=' + inv.skippedLines : ''));
    if (!A.orgId) return refuse('Choose an organisation at login: a document cannot be filed under *.', 'org-star');   // legacy: Import Invoice refuses AD_Org_ID 0 (Invalid Org)
    var v = DX.judge(SD, inv);
    log('§DOOR-DROP-XML-ARITH file="' + name + '" ok=' + v.ok + (v.ok ? '' : ' rule=' + v.rule) + ' ran=' + JSON.stringify(v.ran));
    if (!v.ok) return refuse(v.words, 'xml-' + v.rule);
    var ours = oursOf(A), sd = DX.side(inv, ours);
    log('§DOOR-DROP-XML-SIDE file="' + name + '" ok=' + sd.ok + ' side=' + sd.side + ' by="' + sd.by + '" seller="' + inv.seller.name + '" buyer="' + inv.buyer.name + '" client="' + ours.client + '" org="' + ours.org + '"');
    if (!sd.ok) return refuse(sd.words, 'xml-side');
    var raw = r.attachments && window.PdfOpen && r.attachments[window.PdfOpen.MARKS], marks = 'none';   // a bare e-invoice file (§48.3) carries no marks and loads no PdfOpen
    if (raw) {   // §40 rule 6: the data wins; a marked field that disagrees with it is refused by name (the printed page is read again for the marked cells only)
      var tpl = window.DoorMarks.parse(raw), page = tpl && window.PdfHistory.pageOf(tpl.sheet);
      if (!tpl || !page || page > r.pages || window.DoorMarks.pagesOf(tpl).some(function (q) { return q > r.pages; })) marks = 'unreadable-ignored';
      else {
        var xm = {}, xrd = function (q) { return xm[q] || (xm[q] = window.ReportReader.read(r.items, { page: q, textCells: true })); }, xe = window.DoorMarks.engine(tpl, xrd), ag = xe.ok ? DX.marksAgree(SD, xe.tpl, xe.assembled.R, inv, sd.side) : { ok: false, role: 'pages', words: xe.problems.join(' ') }; marks = ag.ok ? 'agree' : 'disagree:' + ag.role;
        log('§DOOR-DROP-XML-MARKS file="' + name + '" marks=' + marks + (ag.ok ? '' : ' words="' + ag.words + '"'));
        if (!ag.ok) return refuse(ag.words, 'xml-mark-' + ag.role);
      }
    }
    var cd = codeCheckData(name, CUR.codes, inv); if (cd.words) return refuse(cd.words, 'code-' + cd.fact);   // §43: a code that contradicts the data is refused, in words, before anything is made
    var tax = null;   // §42: a SUPPLIER invoice keeps the tax printed on it, through legacy's own import columns C_Tax_ID / TaxAmt; a customer invoice is made by our own tax rules and is not changed
    if (sd.side === 'supplier') {
      var books = { taxes: tip('SELECT c_tax_id AS id, name, rate, istaxexempt AS exempt, issummary AS summary, isactive AS active FROM c_tax WHERE ad_client_id=?', [A.clientId]), precision: (tip('SELECT stdprecision AS p FROM c_currency WHERE iso_code=?', [inv.currency])[0] || {}).p };
      tax = DX.taxFor(SD, inv, books);
      log('§DOOR-DROP-XML-TAX file="' + name + '" ok=' + tax.ok + (tax.ok ? ' lines=' + tax.lines.length + ' cents=' + JSON.stringify(tax.lines.map(function (x) { return x.cents; }).filter(function (c) { return c !== '0'; })) + ' precision=' + books.precision : ' rule=' + tax.rule + ' words="' + tax.words + '"'));
      if (!tax.ok) return refuse(tax.words, 'xml-' + tax.rule);
    }
    var P0 = sd.side === 'supplier' ? inv.seller : inv.buyer, invP = inv;   // §48.3 rule 5: a 3-letter country (ISO 3166 alpha-3, MyInvois's MYS) -> the books' own 2-letter code (C_Country.ISOCountryCodeAlpha3 -> CountryCode), the code legacy's import matches
    if (P0 && /^[A-Za-z]{3}$/.test(String(P0.country || '').trim())) {
      var a3 = String(P0.country).trim().toUpperCase(), cc = tip("SELECT countrycode AS c FROM c_country WHERE UPPER(isocountrycodealpha3)=? AND isactive='Y'", [a3]);
      log('§DOOR-DROP-XML-COUNTRY file="' + name + '" alpha3=' + a3 + ' books=' + cc.map(function (x) { return x.c; }).join(','));
      if (cc.length !== 1) return refuse('The invoice data gives the country of ' + P0.name + ' as ' + a3 + ', which ' + (cc.length ? 'more than one country' : 'no country') + ' in your books has as its 3-letter code (the Country window).', 'xml-country');
      var P1 = Object.assign({}, P0, { country: cc[0].c }); invP = Object.assign({}, inv, sd.side === 'supplier' ? { seller: P1 } : { buyer: P1 });
    }
    var pl = DX.plan(SD, invP, sd.side, tax);
    log('§DOOR-DROP-XML-PLAN file="' + name + '" side=' + sd.side + ' partner="' + pl.partner.name + '" key="' + pl.partner.key + '" country=' + pl.partner.country + ' lines=' + inv.lines.length + ' marks=' + marks);
    return { tpl: pl.tpl, cells: pl.cells, data: { inv: inv, side: sd.side } };
  }

  // ── §48.3: a dropped e-invoice FILE (MyInvois UBL XML, its JSON form, or the SDK's Get Document answer; any UBL / CII invoice file) -> readData, as a PDF's embedded data ──
  function isText(b) { var i = b.length > 2 && b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF ? 3 : 0; while (i < b.length && i < 4096 && (b[i] === 0x20 || b[i] === 0x09 || b[i] === 0x0A || b[i] === 0x0D)) i++; return i < b.length && (b[i] === 0x3C || b[i] === 0x7B); }   // '<' or '{' after a BOM / blanks
  async function readBare(name, bytes, A) {
    CUR.codes = [];
    var refuse = function (words, why) { log('§DOOR-DROP-XML file="' + name + '" refused=' + why); return { words: words }; };
    try { await loadList(XML_LOAD); } catch (e) { log('§DOOR-DROP-ERROR load ' + (e && e.message)); return { words: 'The ERP could not load what it needs to read this file (' + (e && e.message) + ').' }; }
    var inv = window.InvoiceXml.parse(window.InvoiceXml.decode(bytes));
    log('§DOOR-DROP-BARE file="' + name + '" read=' + (inv.error ? 'error' : inv.syntax) + (inv.error ? ' why="' + inv.error + '"' : ' scheme=' + (inv.scheme || '-') + ' type=' + inv.typeCode + ' uuid=' + (inv.myinvois && inv.myinvois.uuid || '-') + ' status=' + (inv.myinvois && inv.myinvois.status || '-')));
    if (inv.error) return refuse('This file is not marked for the ERP yet, and it is not an invoice the ERP can read as data (' + inv.error + ').', 'bare-unreadable');
    var r = await readData(name, { attachments: {} }, { found: true, name: name, inv: inv }, A, refuse);
    if (r.data) r.data.kind = /^\s*\{/.test(window.InvoiceXml.decode(bytes.slice(0, 64)).replace(/^\uFEFF/, '')) ? 'json-data' : 'xml-data';
    return r;
  }
  // what a MyInvois document's drop says (the drop's words and the attachment's text note): its UUID, its status when downloaded and the validation link the SDK describes ({envbaseurl}/{uuid}/share/{longId}, Get Document) - or that the file carries none
  function myinvoisSaid(inv) {
    if (!inv || inv.scheme !== 'MyInvois') return '';
    var m = inv.myinvois;
    if (!m || !m.uuid) return 'This file is a MyInvois ' + window.InvoiceXml.MYINVOIS_TYPES[inv.typeCode] + '; it does not carry its MyInvois UUID (the QR code on its PDF does).';
    var link = m.longId && /^[A-Za-z0-9]+$/.test(m.uuid) && /^[A-Za-z0-9]+$/.test(m.longId) ? 'https://myinvois.hasil.gov.my/' + m.uuid + '/share/' + m.longId : null;
    return 'MyInvois e-invoice UUID ' + m.uuid + (m.status ? ', status ' + m.status + ' when this file was downloaded' : '') + (m.validated ? ', validated ' + m.validated : '') + '.' + (link ? ' Its validation link on the production portal: ' + link + ' (an e-invoice issued in LHDN\'s sandbox has the same path on preprod.myinvois.hasil.gov.my).' : ' The file gives no long id, so no validation link can be made.') + ' Whether it is still valid can be told only by the portal.';
  }

  // ── THE DOOR CLAIMS (bim-compiler prompts, the e-invoice lane file, §14.1 part 1: the DOOR CLAIMS): a started plugin may claim a dropped file BEFORE the door's own readers (window.PluginDoor, the bundles' host owns the registry).
  //   Nobody to ask for this kind -> nothing loaded, the door goes on as before. Each claimer gets { name, bytes, kind, workbook (xlsx, the door's SheetJS) | inv (json / xml, the ONE reader) } and the door's
  //   own write path (api.save: __crud.withModelTrx + one applyOpGroup). The first non-null answer is the drop's result; null from all = the door goes on; a claimer that throws is logged and skipped.
  function claimApi() {
    return { save: function (fn) { return new Promise(function (res) { var C = window.__crud, ML = window.ModelLayer, box = { ops: null, err: null, out: null };
      try { C.withModelTrx(function (query, env) { var trx = new ML.Trx(query, env); box.out = fn(trx, ML); box.ops = trx.groupOps(); (trx.log || []).forEach(function (l) { log(l); }); }); } catch (e) { box.err = String(e && e.message || e); }
      if (!box.ops) { res({ ok: false, err: box.err }); return; } if (!box.ops.length) { res({ ok: true, committed: false, out: box.out }); return; }
      C.applyOpGroup(box.ops, function (cr) { res({ ok: !!(cr && cr.committed), committed: !!(cr && cr.committed), out: box.out, err: cr && !cr.committed ? (cr.error || 'not committed') : null }); }); }); } };
  }
  async function askClaims(name, bytes, zip) {
    var PD = window.PluginDoor, kind = isPdf(bytes) ? 'pdf' : zip ? 'xlsx' : isText(bytes) ? (/^\s*\{/.test(new TextDecoder().decode(bytes.slice(0, 64)).replace(/^\uFEFF/, '')) ? 'json' : 'xml') : null;
    if (!PD || !kind || !PD.any(kind)) return null;
    try { await PD.wake(kind); } catch (e) { log('§DOOR-CLAIM-ERR wake kind=' + kind + ' ' + (e && e.message)); }
    var who = PD.claimers(kind); if (!who.length) return null;
    var file = { name: name, bytes: bytes, kind: kind };
    try {
      if (kind === 'xlsx') { await loadAll(); file.workbook = window.XLSX.read(bytes, { type: 'array' }); }
      if (kind === 'json' || kind === 'xml') { await loadList(XML_LOAD); file.inv = window.InvoiceXml.parse(window.InvoiceXml.decode(bytes)); }
    } catch (e) { log('§DOOR-CLAIM-ERR read file="' + name + '" kind=' + kind + ' ' + (e && e.message)); return null; }
    for (var i = 0; i < who.length; i++) {
      var r = null; try { r = await who[i].claim(file, claimApi()); } catch (e) { log('§DOOR-CLAIM-ERR file="' + name + '" by=' + who[i].id + ' ' + (e && e.message)); r = null; }
      log('§DOOR-CLAIM file="' + name + '" kind=' + kind + ' by=' + who[i].id + ' state=' + (r ? r.state : 'passed'));
      if (r) return { state: r.state || 'recorded', text: r.text || '', by: who[i].id };
    }
    return null;
  }

  // the door's second notice (the e-invoice lane file §15.1 part 1, bim-compiler prompts): after the door has DRAFTED a record from a file, each claimer of that kind with a `filed` is told what was made, with the data
  //   the draft came from and the PDF's decoded codes, and gets the same write path. Its text is added to the drop's words; a throw is logged and never undoes the draft.
  async function tellFiled(name, kind, inv, codes, record) {
    var PD = window.PluginDoor, who = PD && kind && PD.filers ? PD.filers(kind) : []; if (!who.length) return '';
    var file = { name: name, kind: kind, inv: inv || null, codes: (codes || []).map(function (c) { return { id: c.dec && c.dec.id, ok: !!(c.dec && c.dec.ok), facts: (c.dec && c.dec.facts) || null }; }) }, said = [];
    for (var i = 0; i < who.length; i++) {
      var r = null; try { r = await who[i].filed(file, record, claimApi()); } catch (e) { log('§DOOR-FILED-ERR file="' + name + '" by=' + who[i].id + ' ' + (e && e.message)); r = null; }
      log('§DOOR-FILED file="' + name + '" kind=' + kind + ' by=' + who[i].id + ' said=' + (r && r.text ? 'Y' : 'N')); if (r && r.text) said.push(r.text);
    }
    return said.join(' ');
  }

  // ── §53 the file's identity: what the ERP computes from the dropped file alone, kept on the attachment's text note, looked up BEFORE the engine runs ──
  var ST_OPEN = { DR: 'In Progress', IP: 'In Progress', IN: 'Invalid', NA: 'Not Approved', AP: 'Approved', WC: 'Waiting Confirmation', WP: 'Waiting Payment', '??': 'not completed' }, ST_DONE = { CO: 'Completed', CL: 'Closed' };   // VO / RE (voided, reversed) = free again (§25: unlock goes through the ERP's void)
  async function sha256Hex(bytes) { var h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), o = ''; for (var i = 0; i < h.length; i++) o += ('0' + h[i].toString(16)).slice(-2); return o; }
  function identityNote(sha, root) { return 'File identity: sha256 ' + sha + (root ? '; history root ' + root : '') + '.'; }
  // the record an attachment row points at, read through the dictionary (ad_table -> its key column): { table, documentno, doctype, status } | null when the record is gone
  function recordOf(a) {
    var t = tip('SELECT tablename FROM ad_table WHERE ad_table_id=?', [a.ad_table_id])[0]; if (!t) return null;
    var tn = String(t.tablename).toLowerCase(), kc = (tip("SELECT columnname FROM ad_column WHERE ad_table_id=? AND iskey='Y'", [a.ad_table_id])[0] || {}).columnname; if (!kc) return null;
    var row = tip('SELECT * FROM ' + tn + ' WHERE ' + kc + '=?', [a.record_id])[0]; if (!row) return null;
    var dt = row.c_doctypetarget_id != null ? tip('SELECT name FROM c_doctype WHERE c_doctype_id=?', [row.c_doctypetarget_id])[0] : null;
    return { table: tn, documentno: row.documentno, doctype: dt && dt.name || 'document', status: String(row.docstatus || '??') };
  }
  // -> null (new file) | { words, why }: a refusal in plain words. sha = same bytes; root = an edited copy of a file the ERP already has
  function priorFile(sha, root) {
    var look = function (needle) { return tip("SELECT ad_attachment_id, ad_table_id, record_id FROM ad_attachment WHERE isactive='Y' AND textmsg LIKE ? ORDER BY ad_attachment_id", ['%' + needle + '%']); };
    var hits = look('File identity: sha256 ' + sha), edited = false;
    if (!hits.length && root) { hits = look('history root ' + root); edited = true; }
    for (var i = 0; i < hits.length; i++) {
      var r = recordOf(hits[i]); if (!r) continue;   // the record is gone: the file is free again
      if (r.status === 'VO' || r.status === 'RE') continue;
      var what = r.doctype + ' ' + r.documentno;
      if (ST_DONE[r.status]) return { why: 'filed-' + r.status, words: (edited ? 'An earlier copy of this file became ' : 'Already filed as ') + what + ' and it is ' + ST_DONE[r.status] + ': a completed document is not changed by a file.' };
      if (edited) return { why: 'edited-copy', words: 'An earlier copy of this file became ' + what + ' (' + (ST_OPEN[r.status] || ST_OPEN['??']) + '). Updating a draft from an edited copy is not built yet: void or delete that draft, then drop this file again.' };
      return { why: 'already-drafted', words: 'Already drafted as ' + what + ' (' + (ST_OPEN[r.status] || ST_OPEN['??']) + '). Nothing new was made.' };
    }
    return null;
  }

  // one file, from bytes to words. Returns { name, state: 'drafted'|'refused', text, ... }
  async function one(file) {
    var name = file.name, bytes = new Uint8Array(await file.arrayBuffer()), A = window.APP || {};
    var done = function (state, text, more) { say(name, state, text); var o = Object.assign({ name: name, state: state, text: text }, more || {}); log('§DOOR-DROP file="' + name + '" bytes=' + bytes.length + ' state=' + state); return o; };
    if (A.actor == null || A.clientId == null || !window.__idmpDb || !window.__crud) return done('refused', 'Log in first, then drop the file.');
    var zip = bytes.length > 3 && bytes[0] === 0x50 && bytes[1] === 0x4b, wb = null, pdf = null;
    var cl = await askClaims(name, bytes, zip); if (cl) return done(cl.state, cl.text, { claimedBy: cl.by });   // §14.1 part 1: a started plugin may claim the file first
    if (isPdf(bytes)) { pdf = await readPdf(name, bytes, A); if (pdf.words) return done('refused', pdf.words); }
    else if (!zip && isText(bytes)) { pdf = await readBare(name, bytes, A); if (pdf.words) return done('refused', pdf.words); }   // §48.3: an e-invoice file (the variable keeps its name: what follows is the PDF data path, unchanged)
    else if (zip) {
      try { await loadAll(); } catch (e) { log('§DOOR-DROP-ERROR load ' + (e && e.message)); return done('refused', 'The ERP could not load what it needs to read this file (' + (e && e.message) + ').'); }
      try { wb = window.XLSX.read(bytes, Object.assign({ type: 'array' }, window.SheetAddinXlsx.READ)); } catch (e) { wb = null; }   // a zip that is no workbook is a file with no marks
    }
    if (!pdf && (!wb || wb.SheetNames.indexOf(TAGS) < 0)) return done('refused', 'This file is not marked for the ERP yet.');
    if (!pdf && !A.orgId) return done('refused', 'Choose an organisation at login: a document cannot be filed under *.');   // legacy: Import Invoice refuses AD_Org_ID 0 (Invalid Org)
    var sha = await sha256Hex(bytes), root = pdf ? CUR.root : null, prior = priorFile(sha, root);   // §53: the same file again, or an edited copy of one the ERP already filed - said BEFORE the engine or any dialog
    log('§DOOR-DROP-IDENTITY file="' + name + '" sha256=' + sha.slice(0, 12) + ' root=' + (root ? String(root).slice(0, 12) : '-') + ' prior=' + (prior ? prior.why : 'none'));
    if (prior) return done('refused', prior.words, { duplicate: prior.why });
    var out = {}, res;
    if (pdf) {   // the SAME runner.file a workbook reaches through the shim: same checks, same dialog, same draft
      var fo = await runner(out, name).file(pdf.tpl, pdf.cells, [], []), r0 = fo.result || {}, st = (r0.writes || []).filter(function (w) { return w.cell === STATUS; })[0];
      res = { verdict: r0.verdict, ok: !!r0.ok, text: st ? String(st.value) : (r0.reason || r0.verdict), result: r0 };
    } else {
      var host = window.SheetAddinXlsx.create(window.XLSX, wb, { engineValue: window.SheetAddinExcel.engineValue }), shim = window.SheetAddin.create(host, { SheetDoor: window.SheetDoor, runner: runner(out, name) });
      res = await shim.fileIt();
    }
    var r = out.r || res.result || {};
    var madeWords = function () { var m = out.made || { partners: [], products: [] }, p = []; if (m.partners.length) p.push(plural(m.partners.length, 'Business Partner', 'Business Partners') + ' (' + m.partners.map(function (x) { return x.name || x.value; }).join(', ') + ')'); if (m.products.length) p.push(plural(m.products.length, 'Product', 'Products') + ' (' + m.products.map(function (x) { return x.value; }).join(', ') + ')'); return p.join(' and '); };
    if (out.cancelled) return done('cancelled', 'Cancelled: nothing was created.', { committed: false });
    if (!r.ok) { var why = plain(res.text || r.reason || res.verdict); return done('refused', (/^Not filed/i.test(why) ? why : 'Not filed: ' + why) + (/[.!]$/.test(why) ? '' : '.') + (out.sameName ? ' ' + out.sameName.count + ' Business Partners are already named "' + out.sameName.name + '", so none can be picked for you.' : '') + (madeWords() ? ' Created before this stopped: ' + madeWords() + '.' : ''), { verdict: r.verdict, committed: !!(out.groups && out.groups.length) }); }
    var rec = r.record, at = whereIs(rec, out.ops, out.cr), att = null, attErr = null;
    if (at.id == null) log('§DOOR-DROP-ERROR the committed record could not be found again (' + rec.table + ' ' + rec.documentno + ')');
    at.note = identityNote(sha, root);   // §53: the file's identity leads the attachment's text note
    if (pdf && CUR.codes.length) at.note += ' ' + codeNote(CUR.codes);   // §43: what the QR codes said goes in the attachment's text note
    var mySaid = pdf && pdf.data ? myinvoisSaid(pdf.data.inv) : '';   // §48.3 rule 4
    if (mySaid) at.note = (at.note ? at.note + ' ' : '') + mySaid;
    try { if (at.id == null) throw new Error('the new record could not be found'); att = await attach(rec, at, file, bytes); if (!att.ok) attErr = 'not saved'; } catch (e) { attErr = e && e.message || String(e); }
    var shown = false; try { shown = !!(window.IdmpHost && at.windowId != null && at.id != null && window.IdmpHost.zoom(at.windowId, null, at.id)); } catch (e) { shown = false; }
    var taxNote = '';   // a CUSTOMER invoice keeps the BOOKS' tax (our own tax rules made it; §40, §42 rule 3); when that makes another total than the data's, say so. A supplier invoice keeps the data's tax (§42): the engine refuses a draft whose total is not BT-112
    if (pdf && pdf.data && r.invoice && pdf.data.inv.grand != null) {
      var fg = window.SheetDoor.dec(r.invoice.grandtotal), dg = window.SheetDoor.dec(pdf.data.inv.grand), same = !!fg && !!dg && window.SheetDoor.decEq(fg, dg);
      log('§DOOR-DROP-XML-TOTAL file="' + name + '" books=' + (fg && window.SheetDoor.decStr(fg)) + ' data=' + (dg && window.SheetDoor.decStr(dg)) + ' same=' + same);
      if (!same) taxNote = ' The ERP\'s own tax makes the total ' + (fg && window.SheetDoor.decStr(fg)) + '; the invoice data says ' + window.SheetDoor.decStr(dg) + '.';
    }
    if (pdf && CUR.codes.length) taxNote += ' ' + codeSaid(CUR.codes) + (out.used && out.used.byTaxId ? ' The partner was found by the tax number ' + out.used.byTaxId + ' that code gives.' : '');   // §43: the codes, in the drop's own words
    if (mySaid) taxNote += ' ' + mySaid;
    var words = 'Drafted: ' + (rec.doctype || 'document') + ' ' + rec.documentno + ', ' + (r.invoice && r.invoice.docstatusname || 'In Progress') + '.' + taxNote + (out.used ? ' Used the existing Business Partner ' + out.used.name + ' (key ' + out.used.value + ').' : '') + (madeWords() ? ' Created: ' + madeWords() + '.' : '') + ' Open it and press Complete.' + (attErr ? ' The file could not be attached (' + attErr + ').' : '');
    log('§DOOR-DROP-DRAFT file="' + name + '" table=' + rec.table + ' record=' + at.id + ' documentno=' + rec.documentno + ' window=' + at.windowId + ' shown=' + shown + ' attached=' + (!attErr) + ' ops=' + out.ops.length + ' gid=' + (out.cr && out.cr.gid) + ' groups=' + (out.groups ? out.groups.length + 1 : 1) + ' created=' + (madeWords() || '-') + ' kind=' + (pdf ? (pdf.data ? (pdf.data.kind || 'pdf-data') : 'pdf') : 'xlsx') + (mySaid ? ' myinvois=' + (pdf.data.inv.myinvois && pdf.data.inv.myinvois.uuid || 'no-uuid') : '') + (out.used ? ' used=' + out.used.value : ''));
    if (at.id != null) { var fkind = isPdf(bytes) ? 'pdf' : zip ? 'xlsx' : isText(bytes) ? (/^\s*\{/.test(new TextDecoder().decode(bytes.slice(0, 64)).replace(/^\uFEFF/, '')) ? 'json' : 'xml') : null;
      var fsaid = await tellFiled(name, fkind, pdf && pdf.data ? pdf.data.inv : null, pdf ? CUR.codes : [], { table: rec.table, id: at.id, documentno: rec.documentno }); if (fsaid) words += ' ' + fsaid; }
    return done('drafted', words, { record: at.id, table: rec.table, documentno: rec.documentno, windowId: at.windowId, attached: !attErr, shown: shown });
  }

  function take(files) {
    var list = [].slice.call(files || []);
    var job = chain.then(async function () {
      var t0 = performance.now(), out = [], seen = [], obs = null, pdfIn = false;   // the resource timing buffer of a page this busy is full (250): what this drop brings is watched from here
      if (firstPdf) for (var k = 0; k < list.length; k++) { try { pdfIn = pdfIn || isPdf(new Uint8Array(await list[k].slice(0, 5).arrayBuffer())); } catch (e) { /* judged when it is read */ } }
      if ((first || (firstPdf && pdfIn)) && window.PerformanceObserver) { try { obs = new PerformanceObserver(function (l) { seen = seen.concat(l.getEntries()); }); obs.observe({ type: 'resource' }); } catch (e) { obs = null; } }
      resetNote();
      for (var i = 0; i < list.length; i++) {
        try { out.push(await one(list[i])); } catch (e) { say(list[i].name, 'refused', 'Could not read this file: ' + (e && e.message || e)); out.push({ name: list[i].name, state: 'refused', text: 'Could not read this file' }); log('§DOOR-DROP-ERROR file="' + list[i].name + '" ' + (e && e.stack || e)); }
      }
      if (first || (firstPdf && pdfIn)) {   // what the first drop cost: the files that came with it, their bytes, the time and the heap (and, apart, what the first PDF drop cost: the PDF readers come with it)
        var kind = first ? 'first=Y' : '', wasPdf = firstPdf && pdfIn; first = false; if (wasPdf) firstPdf = false;
        var rs = seen.concat(obs ? obs.takeRecords() : []); if (obs) obs.disconnect();
        var bytes = rs.reduce(function (s, x) { return s + (x.encodedBodySize || x.transferSize || 0); }, 0);
        if (wasPdf) log('§DOOR-DROP-COST-PDF firstPdf=Y files=' + list.length + ' requests=' + rs.length + ' bytes=' + bytes + ' ms=' + Math.round(performance.now() - t0) + ' heapMB=' + (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1) + ' loaded=' + rs.map(function (x) { return x.name.replace(/^.*\//, '').replace(/\?.*/, ''); }).join(','));
        if (kind) log('§DOOR-DROP-COST first=Y files=' + list.length + ' requests=' + rs.length + ' bytes=' + bytes + ' ms=' + Math.round(performance.now() - t0) + ' heapMB=' + (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1) + ' loaded=' + rs.map(function (x) { return x.name.replace(/^.*\//, '').replace(/\?.*/, ''); }).join(','));
      }
      last = out; return out;
    });
    chain = job.catch(function () { /* the next drop starts clean */ });
    return job;
  }

  window.addEventListener('dragover', function (e) {
    if (e.defaultPrevented || !hasFiles(e) || onFileInput(e)) return;
    e.preventDefault(); try { e.dataTransfer.dropEffect = dialogOpen() ? 'none' : 'copy'; } catch (x) { /* read-only in some browsers */ }
  }, false);
  window.addEventListener('drop', function (e) {
    if (e.defaultPrevented || !hasFiles(e) || onFileInput(e)) return;
    e.preventDefault();                                   // never let the browser open the file in place of the ERP
    if (dialogOpen()) return;                              // the Attachment dialog is open: it is not ours
    take(e.dataTransfer.files);
  }, false);
  window.DoorDrop = { take: take, last: function () { return last; } };
  log('§DOOR-DROP overlay ready (nothing loaded until a file is dropped)');
})();
