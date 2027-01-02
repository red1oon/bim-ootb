// BIM OOTB — ERP. Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>. SPDX-License-Identifier: MIT
// plugin_release.js — SYSTEM_ADMIN_LANE §6. iDempiere's Plugin Management (OSGi bundles), reframed for a
//   serverless fold-engine — PLUS a Release/Update surface iDempiere has NO in-app equivalent of:
//     · RELEASE — the running release (sw CACHE_VERSION). Check for updates; a new deploy WAITS (gated, not
//       auto-latest) until Apply (→ SKIP_WAITING). "Further releases come through updates," not silent jumps.
//     · PLUGINS — foreign code as plugins over OUR registry (window.PluginRegistry, W-PLUGIN): list / enable /
//       disable / remove, each signed + reversible (Holy-Grail law: foreign imperative code is a plugin).
//     · MODULES — our OWN code, folded as modules: core (always-on substrate) vs optional (features), each at
//       the running release. (Live optional on/off via the pill-gate seam = the immediate follow-up.)
//   NON-INVENT: real sw version, real registry rows; honest where a tier isn't loaded yet. W-PLUGIN-RELEASE.
(function (global) {
  'use strict';

  // ask any SW worker (controller or the waiting one) for its CACHE_VERSION
  function workerVersion(worker) {
    return new Promise(function (res) {
      if (!worker) return res(null);
      try { var ch = new MessageChannel(); ch.port1.onmessage = function (e) { res(e.data && e.data.version || null); };
        worker.postMessage({ type: 'GET_PRECACHE' }, [ch.port2]); setTimeout(function () { res(null); }, 800); }
      catch (e) { res(null); }
    });
  }
  function reg() { return global.__swReg || null; }
  function pluginReg() { try { return (global.PluginEngine && global.PluginEngine._reg && global.PluginEngine._reg()) || null; } catch (e) { return null; } }

  // our own code, folded as modules — core substrate vs optional features (NON-INVENT: these ship in PRECACHE)
  var MODULES = [
    { id: 'ad_parser', core: true, label: 'AD dictionary fold (windows/tabs/fields)' },
    { id: 'idmp_session', core: true, label: 'Session · context (Ctx/Env) · client+org scope' },
    { id: 'ad_data', core: true, label: 'Record read / write fold' },
    { id: 'crud_overlay', core: true, label: 'CRUD + DocAction (signed commit)' },
    { id: 'doc_poster', core: true, label: 'GL posting (== fact_acct)' },
    { id: 'genesis', core: true, label: 'Initial Tenant Setup (op-logged birth)' },
    { id: 'system_tenant', core: true, label: 'System(0) login surface' },
    { id: 'kanban_lens', core: false, label: 'Kanban board' },
    { id: 'plugin_overlay', core: false, label: 'Plugin Engine (foreign bundles)' },
    { id: 'blue_future', core: false, label: 'Blue Future (speculative branch)' },
    { id: 'system_monitor', core: false, label: 'System Monitor' }
  ];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }

  var CSS =
    '#pr-root{position:fixed;inset:0;z-index:1400;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif}' +
    '#pr-root .pr-backdrop{position:absolute;inset:0;background:rgba(8,12,20,.55)}' +
    '#pr-root .pr-modal{position:relative;z-index:1;background:#fff;color:#1b2430;width:1000px;max-width:96vw;max-height:88vh;overflow:auto;border-radius:10px;box-shadow:0 18px 50px rgba(0,0,0,.45)}' +
    '#pr-root .pr-head{display:flex;align-items:center;gap:9px;padding:13px 16px;background:#0a4ea3;color:#fff;border-radius:10px 10px 0 0;position:sticky;top:0}' +
    '#pr-root .pr-head b{font-size:15px}#pr-root .pr-sub{font-size:11px;opacity:.82;flex:1}' +
    '#pr-root .pr-x{background:transparent;border:0;color:#fff;font-size:20px;cursor:pointer;padding:0 4px}' +
    '#pr-root .pr-body{padding:8px 16px 16px}' +
    '#pr-root .pr-grp{color:#0a4ea3;font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:.5px;border-bottom:2px solid #0a4ea3;padding:14px 0 5px;margin-bottom:6px}' +
    '#pr-root .pr-rel{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;padding:4px 0}' +
    '#pr-root .pr-tag{font-weight:700}' +
    '#pr-root .pr-up{background:#fff7e6;border:1px solid #ffd591;color:#ad6800;border-radius:5px;padding:2px 8px;font-size:11.5px;font-weight:700}' +
    '#pr-root .pr-ok{color:#237804;font-weight:600;font-size:12px}' +
    '#pr-root button.pr-btn{background:#0a4ea3;color:#fff;border:0;border-radius:6px;padding:5px 11px;font-size:12px;cursor:pointer}' +
    '#pr-root button.pr-btn.ghost{background:#eef1f5;color:#1b2430}' +
    '#pr-root .pr-row{display:flex;align-items:center;gap:9px;font-size:12.5px;padding:6px 0;border-bottom:1px solid #eef1f5}' +
    '#pr-root .pr-row .nm{font-weight:600}#pr-root .pr-row .meta{color:#8a95a3;font-size:11px}' +
    '#pr-root .pr-row .sp{flex:1}' +
    '#pr-root .pr-badge{display:inline-block;border-radius:4px;font-size:10px;font-weight:700;padding:1px 6px}' +
    '#pr-root .pr-badge.core{background:#f0f5ff;color:#1d39c4;border:1px solid #adc6ff}' +
    '#pr-root .pr-badge.opt{background:#f6ffed;color:#389e0d;border:1px solid #b7eb8f}' +
    '#pr-root .pr-dim{color:#8a95a3;font-size:11.5px;padding:6px 0}';   // (the old .pr-row/.pr-badge rules remain for the Release group's own rows)
  function ensureCss() { if (document.getElementById('pr-css')) return; var s = document.createElement('style'); s.id = 'pr-css'; s.textContent = CSS; document.head.appendChild(s); }

  // A modal belongs to the screen that opened it: Escape closes it (x and backdrop already do); the host closes it on login / logout (idempiere.html doLogin, header Log out).
  function onKey(e) { if (e.key === 'Escape') close(); }
  function close() { var r = document.getElementById('pr-root'); if (r) r.remove(); document.removeEventListener('keydown', onKey); }

  function renderRelease(host, cur, waitingVer) {
    var el = host.querySelector('#pr-release'); if (!el) return;
    if (waitingVer) {
      el.innerHTML = '<div class="pr-rel"><span>Running: <span class="pr-tag">' + esc(cur || '?') + '</span></span>'
        + '<span class="pr-up">Update available &rarr; ' + esc(waitingVer) + '</span>'
        + '<button class="pr-btn" data-pr-apply>Apply update</button></div>'
        + '<div class="pr-dim">A new release is installed but held. Applying activates it and reloads — this is how further releases land (no silent auto-update).</div>';
      el.querySelector('[data-pr-apply]').addEventListener('click', function () {
        var r = reg(); if (r && r.waiting) { console.log('§PLUGIN-RELEASE apply waiting=' + waitingVer); r.waiting.postMessage({ type: 'SKIP_WAITING' }); }
      });
    } else {
      el.innerHTML = '<div class="pr-rel"><span>Running: <span class="pr-tag">' + esc(cur || '(uncontrolled)') + '</span></span>'
        + '<span class="pr-ok">&#10003; up to date</span><button class="pr-btn ghost" data-pr-check>Check for updates</button></div>'
        + '<div class="pr-dim">This app is pinned to its release until you update it — a release/update surface iDempiere has no in-app equivalent of.</div>';
      el.querySelector('[data-pr-check]').addEventListener('click', function () {
        var r = reg(); if (!r) return; console.log('§PLUGIN-RELEASE check');
        r.update().then(function () { return refreshRelease(host); }).catch(function () {});
      });
    }
  }
  function refreshRelease(host) {
    var r = reg();
    return Promise.all([workerVersion(navigator.serviceWorker && navigator.serviceWorker.controller), workerVersion(r && r.waiting)])
      .then(function (v) { console.log('§PLUGIN-RELEASE state running=' + v[0] + ' waiting=' + (v[1] || 'none')); renderRelease(host, v[0], v[1]); });
  }

  // The OSGi stack console (osgi_console.js): the Felix-style Bundles page legacy administrators know. Replaces the old Plugins + Modules lists (Host work H2). Actions go through the registry; the persisted ACTIVE/STARTING list is
  //   re-written after every action so a reload restores the same stack (PluginEngine.persist, plugin_overlay.js).
  function renderConsole(host, cur) {
    var el = host.querySelector('#pr-osgi'); if (!el) return;
    var pr = pluginReg();
    if (!global.OsgiConsole) { el.innerHTML = '<div class="pr-dim">OSGi console module not loaded.</div>'; return; }
    if (!pr) { el.innerHTML = '<div class="pr-dim">Plugin Engine not active yet.</div>'; return; }
    var persist = function () { return (global.PluginEngine && global.PluginEngine.persist) ? global.PluginEngine.persist() : Promise.resolve(); };
    global.OsgiConsole.render(el, {
      systemName: 'BIM OOTB ERP engine (system bundle)', version: cur || '', builtins: MODULES, canWrite: pr.mayWrite(),   // every role sees the console; only the System Administrator gets the controls (W-PLUGIN-ROLE)
      list: function () { return pr.list(); }, describe: function (id) { return pr.describe(id); },
      start: function (id) { console.log('§PLUGIN-RELEASE console start id=' + id); return Promise.resolve(pr.startBundle(id)).then(persist); },
      stop: function (id) { console.log('§PLUGIN-RELEASE console stop id=' + id); return Promise.resolve(pr.stopBundle(id)).then(persist); },
      refresh: function (id) { console.log('§PLUGIN-RELEASE console refresh id=' + id); return Promise.resolve(pr.stopBundle(id)).then(function () { return pr.startBundle(id); }).then(persist); },
      uninstall: function (id) { console.log('§PLUGIN-RELEASE console uninstall id=' + id); return Promise.resolve(pr.uninstallBundle(id)).then(persist); },
      install: function (url) { var abs = new URL(url, global.location ? global.location.href : url).href; console.log('§PLUGIN-RELEASE console install url=' + url + (abs !== url ? ' -> ' + abs : '')); return pr.installBundle(abs).then(function (ins) { return pr.startBundle(ins.id); }).then(persist); },
      setPolicy: function (id, p) { console.log('§PLUGIN-RELEASE console policy id=' + id + ' -> ' + p); pr.setPolicy(id, p); return persist(); },
      reload: function () { return Promise.resolve(); },
      toast: function (m) { console.log('§PLUGIN-RELEASE console msg=' + m); }
    });
  }

  function open() {
    ensureCss(); close();
    var root = document.createElement('div'); root.id = 'pr-root';
    root.innerHTML =
      '<div class="pr-modal"><div class="pr-head"><b>Plugins &amp; Releases</b>'
      + '<span class="pr-sub">iDempiere Plugin Management + the release/update surface it lacks</span>'
      + '<button class="pr-x" data-pr-close title="Close">&times;</button></div>'
      + '<div class="pr-body">'
      + '<div class="pr-grp">Release</div><div id="pr-release"><div class="pr-dim">checking…</div></div>'
      + '<div class="pr-grp">Bundles (OSGi console)</div><div id="pr-osgi"></div>'
      + '</div></div><div class="pr-backdrop" data-pr-close></div>';
    document.body.appendChild(root);
    document.addEventListener('keydown', onKey);
    root.querySelectorAll('[data-pr-close]').forEach(function (e) { e.addEventListener('click', close); });
    console.log('§PLUGIN-RELEASE open');
    workerVersion(navigator.serviceWorker && navigator.serviceWorker.controller).then(function (cur) {
      renderConsole(root, cur); refreshRelease(root);
    });
  }

  // the same console inside a pane of the page (the menu's Plugin Manager)
  function mount(host) {
    ensureCss(); close(); var el = document.createElement('div'); el.id = 'pr-osgi'; host.appendChild(el);
    return workerVersion(navigator.serviceWorker && navigator.serviceWorker.controller).then(function (cur) { renderConsole(host, cur); console.log('§PLUGIN-RELEASE mounted'); });
  }

  global.PluginRelease = { open: open, close: close, mount: mount };
})(typeof window !== 'undefined' ? window : this);
