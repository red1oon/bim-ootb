// Copyright (c) 2025-2026 Redhuan D. Oon. SPDX-License-Identifier: MIT
// xls/sw.js - the /xls page works with no network (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.2 R13, the discipline of pdf/sw.js).
// NETWORK FIRST, cache as the fallback: online, you always get the current files; offline, the last copy seen. Every file index.html loads is listed in ASSETS and precached at install.
// GET requests to this page's own origin only: the user's workbook is read with the File API and never passes through here, and nothing is ever sent anywhere.
'use strict';
var CACHE = 'xls-page-v1';
var ASSETS = ['./', 'index.html', 'xhost.js', 'xlsx_patch.js', 'xlsx_features.js', 'sheetread.js', 'calc.js', 'recalc.js', 'history.js', 'grid.js', 'app.js', '../erp/sheet_history.js', '../erp/sheet_addin/host_shim.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('xls-page-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) { if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); } return r; }).catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (m) { return m || Response.error(); }); }));
});
