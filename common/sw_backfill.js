// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/OFFLINE_HUB_SW_SCOPE_GAP.md §FIRST-VISIT. Witnesses: tests/witness_offline_first_visit.js, tests/witness_offline_guarantee.js (§GUARANTEE). Read the log after every run.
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
    // §GUARANTEE (same spec, §GUARANTEE): a worker that was given OFFLINE_SET keeps the whole set for a device that chose offline.
    if (typeof OFFLINE_SET === 'undefined') return;
    self.OfflineSet = (function () {
      var MARK = 'offline-choice-' + CACHE_PREFIX, META = self.registration.scope + '__offline_set__';

      function wanted() {
        return OFFLINE_SET.map(function (e) { return [new URL(e[0], self.registration.scope).href, e[1]]; })
          .concat(CDN_ASSETS.map(function (u) { return [u, 'cdn']; }));
      }
      function chosen() { return caches.has(MARK); }
      function held(cache) { return cache.match(META).then(function (r) { return r ? r.json() : {}; }); }
      function has(cache, url) { return cache.match(url, { ignoreVary: true }); }

      /** Fill this version's cache with the whole set. `fresh` = URLs install has just fetched from the network. Unchanged files are copied from an older cache, not downloaded. */
      async function fill(o) {
        o = o || {};
        var cache = await caches.open(CACHE_NAME), meta = await held(cache), older = [];
        for (var name of await caches.keys()) if (name.indexOf(CACHE_PREFIX) === 0 && name !== CACHE_NAME) { var c = await caches.open(name); older.push([c, await held(c)]); }
        var list = wanted().concat((o.extra || []).map(function (u) { return [u, 'data']; })), queue = list.slice(), res = { done: 0, total: list.length, downloaded: 0, copied: 0, missing: [] };
        async function one(url, hash) {
          if ((meta[url] === hash || (o.fresh && o.fresh.has(url))) && await has(cache, url)) { meta[url] = hash; return; }
          for (var i = 0; i < older.length; i++) {
            if (older[i][1][url] !== hash) continue;
            var kept = await has(older[i][0], url);
            if (kept) { await cache.put(url, kept); meta[url] = hash; res.copied++; return; }
          }
          try {
            var resp = await fetch(url, { cache: 'reload' });
            if (resp && resp.status === 200) { await cache.put(url, resp); meta[url] = hash; res.downloaded++; return; }
          } catch (e) { /* counted below */ }
          delete meta[url]; res.missing.push(url);
        }
        async function lane() { while (queue.length) { var e = queue.shift(); await one(e[0], e[1]); res.done++; if (o.report && res.done % 20 === 0) o.report({ count: res.done, total: res.total }); } }
        await Promise.all([lane(), lane(), lane(), lane(), lane(), lane()]);
        await cache.put(META, new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
        console.log('§OFFLINE_FILL total=' + res.total + ' downloaded=' + res.downloaded + ' copied=' + res.copied + ' missing=' + res.missing.length + (res.missing.length ? ' ' + res.missing.slice(0, 10).join(' ') : ''));
        return res;
      }

      /** Every file of the set looked up by name. */
      async function check() {
        var cache = await caches.open(CACHE_NAME), meta = await held(cache), missing = [], list = wanted();
        for (var e of list) if (meta[e[0]] !== e[1] || !await has(cache, e[0])) missing.push(e[0]);
        console.log('§OFFLINE_CHECK total=' + list.length + ' missing=' + missing.length);
        return { total: list.length, missing: missing };
      }

      /** install: on a device that chose offline, a version that cannot fill the whole set does not install; the old worker and its cache stay. */
      async function onInstall(installed) {
        if (!await chosen()) return;
        var res = await fill({ fresh: new Set(installed.map(function (u) { return new URL(u, self.registration.scope).href; })) });
        if (res.missing.length) { console.warn('§OFFLINE_UPDATE_KEPT_OLD missing=' + res.missing.length); throw new Error('offline set incomplete: ' + res.missing.length + ' file(s)'); }
      }

      self.addEventListener('message', function (event) {
        var d = event.data, port = event.ports && event.ports[0];
        if (!d || !port || (d.type !== 'OFFLINE_CHOOSE' && d.type !== 'OFFLINE_CHECK')) return;
        var p = (async function () {
          var res;
          if (d.type === 'OFFLINE_CHOOSE') { await caches.open(MARK); res = await fill({ extra: d.extra, report: function (x) { port.postMessage(x); } }); }
          else res = await check();
          res.finished = true; res.chosen = await chosen();
          port.postMessage(res);
        })();
        if (event.waitUntil) event.waitUntil(p);
      });

      return { onInstall: onInstall };
    })();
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
