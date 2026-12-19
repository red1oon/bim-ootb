// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, "G1b BUILD SPEC". Witness: erp/tests/witness_dev_tools_plugin.js (DEV10).
//   Read the page's console after loading: one §CF_QUERY_PAGE line says what happened.
// ISSUE: the viewer and the modeller have no plugin host, so the Developer Tools process cannot put Query on their pages.
// WHAT:  a dev loader for those pages, used like the other dev overlays (a bookmark, see devtools/hover/README.md):
//          javascript:(function(){var s=document.createElement('script');s.src='/devtools/code-facts/query_page.js?'+Date.now();document.head.appendChild(s)})()
//        It REFUSES unless the page is on localhost, loads query.js, and sets window.Query to the class. It guesses no database:
//        bind one yourself, e.g.  Q = Query.on(APP.db);  new Q("elements_meta", "ifc_class=?").setParameters("IfcDoor").count()
//        Read-only (query.js builds SELECTs only). Named by no page, sw.js or manifest.
(function () {
  'use strict';
  var h = (typeof location !== 'undefined' && location.hostname) || '';
  if (!/^(localhost|127\.0\.0\.1|\[::1\]|::1)$/.test(h)) { console.log('§CF_QUERY_PAGE refused host=' + (h || 'none') + ' (localhost only); nothing loaded'); return; }
  if (window.CodeFactsQuery) { if (!window.Query) window.Query = window.CodeFactsQuery; console.log('§CF_QUERY_PAGE already loaded'); return; }
  var me = document.currentScript && document.currentScript.src, s = document.createElement('script');
  s.src = (me ? new URL('query.js', me).href : '/devtools/code-facts/query.js') + '?' + Date.now();
  s.onload = function () { window.Query = window.CodeFactsQuery; console.log('§CF_QUERY_PAGE loaded host=' + h + ' · bind a database: Q = Query.on(<the page\'s database>); new Q("<table>", "<where>").list()'); };
  s.onerror = function () { console.log('§CF_QUERY_PAGE could not load ' + s.src + ' (serve the tree: node scripts/dev.js)'); };
  document.head.appendChild(s);
})();
