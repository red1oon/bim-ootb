// Copyright (c) 2025-2026 Redhuan D. Oon. SPDX-License-Identifier: MIT
// pdf/sw.js - the PDF page works with no network (bim-compiler prompts/PDF_EDITOR.md §3 "one page, all local").
// NETWORK FIRST, cache as the fallback: a user who is online always gets the current files (no stale-script class of bug, no version
// to bump per deploy); a user who is offline gets the last copy seen. The Organise files (lib/pdf-lib/pdf-lib.min.js, organise.js, organise_ui.js: SHEET_FRONT_DOOR §41) are NOT precached
// (the page loads them only when Organise is first pressed; 0.5 MB it may never need); lib/jsqr/jsQR.js (SHEET_FRONT_DOOR §43, 0.25 MB) is likewise fetched only when a page might carry a QR code and kept by the same handler: the fetch handler below keeps them as soon as that first press fetched them, so Organise then works offline. The user's PDF never passes through here: it is read with the File API.
'use strict';
var CACHE = 'pdf-page-v1';
var ASSETS = ['./', 'index.html', 'pdf_open.js', 'code_formats.js', 'code_scan.js', 'report_reader.js', 'pdf_write.js', 'pdf_history.js', 'edit_layer.js', 'pictures.js', 'pictures_ui.js', 'pictures_add.js', 'add_text.js', 'add_text_ui.js', 'forms.js', 'forms_ui.js', 'timeline.js', 'timeline_ui.js', 'verify_ui.js', 'verify.js', 'explain_ui.js', 'explain.js', 'audit.js', 'audit_ui.js', 'redact.js', 'redact_ui.js', 'merge_copies.js', 'merge_copies_ui.js', 'readme_panel.js', 'README.md', '../modeller/pdf2dxf/pdf_reader.js', '../erp/sheet_history.js', '../erp/sheet_addin/host_shim.js', '../modeller/lib/pdfjs/pdf.min.js', '../modeller/lib/pdfjs/pdf.worker.min.js', '../erp/xlsx.mini.min.js',
  // the files a FIRST press of Organise / Mark loads (index.html loadOrganise / loadMarks): lazy, but needed with the network OFF (measured 2026-12-02 with the server stopped: these 7 answered 503; SHEET_FRONT_DOOR §53.3 method)
  'lib/pdf-lib/pdf-lib.min.js', 'organise.js', 'organise_ui.js', 'door_roles.js', 'door_marks.js', 'door_marks_panel.js', '../erp/sheet_door.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('pdf-page-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) { if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); } return r; }).catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (m) { return m || Response.error(); }); }));
});
