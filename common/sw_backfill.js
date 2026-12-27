// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/OFFLINE_HUB_SW_SCOPE_GAP.md §FIRST-VISIT. Witness: tests/witness_offline_first_visit.js. Read the log after every run.
// ISSUE: a file the page loads before its service worker takes control, and that is on no precache list, was never stored: it failed offline after one visit.
// WHAT: one file, two halves. In a PAGE it hands the worker the URLs the page loaded (KEEP_LOADED). In a WORKER (importScripts) it stores those it does not hold yet,
//   keyed without the query, as the worker's fetch handler looks them up. CACHE_NAME and CDN_ASSETS are the worker's own constants.
'use strict';
(function () {
  if (typeof window === 'undefined') {
    var keep = function (app, urls) {
      var held = 0, stored = 0, failed = 0, cdn = typeof CDN_ASSETS === 'undefined' ? [] : CDN_ASSETS;
      return caches.open(CACHE_NAME).then(function (cache) {
        return Promise.all(urls.map(function (url) {
          var key = url.split('?')[0];
          if (!(key.indexOf(self.location.origin + '/') === 0 || cdn.indexOf(key) !== -1) || !/\.(js|mjs|css|json|wasm)$/.test(key)) return null;
          return cache.match(key).then(function (hit) {
            if (hit) { held++; return null; }
            return fetch(url).then(function (resp) {
              if (!resp || resp.status !== 200) { failed++; return null; }
              return cache.put(key, resp).then(function () { stored++; });
            }).catch(function () { failed++; });
          });
        }));
      }).then(function () { console.log('§KEEP_LOADED app=' + app + ' offered=' + urls.length + ' held=' + held + ' stored=' + stored + ' failed=' + failed); });
    };
    self.addEventListener('message', function (event) {
      if (!event.data || event.data.type !== 'KEEP_LOADED') return;
      var p = keep(self.registration.scope.replace(/\/$/, '').split('/').pop(), event.data.urls || []);
      if (event.waitUntil) event.waitUntil(p);
    });
    return;
  }
  if (!('serviceWorker' in navigator) || typeof PerformanceObserver === 'undefined') return;
  var urls = new Set(), timer = null;
  function send() {
    var worker = navigator.serviceWorker.controller;
    if (!worker || !urls.size) return;   // not controlled yet: kept for the controllerchange below
    worker.postMessage({ type: 'KEEP_LOADED', urls: Array.from(urls) });
    urls.clear();
  }
  function soon() { clearTimeout(timer); timer = setTimeout(send, 1500); }
  new PerformanceObserver(function (list) { list.getEntries().forEach(function (e) { urls.add(e.name); }); soon(); }).observe({ type: 'resource', buffered: true });
  navigator.serviceWorker.addEventListener('controllerchange', soon);
  navigator.serviceWorker.ready.then(soon);
})();
