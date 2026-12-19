// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — dev_tools_process.mjs: HOT chunk of plugins/dev_tools.mjs, class org.kernel.devtools.DeveloperTools (AD_Process 9560001). READ THE LOG: §DEVTOOLS lines.
// Implementing bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §F.42 — Witness: W-DEV-TOOLS-PLUGIN (erp/tests/witness_dev_tools_plugin.js).
// G1b (PART G): LoadQuery puts the read-only Query port (devtools/code-facts/query.js) on the page, bound to ctx.db. Witness claim DEV9.
// DEV-ONLY: refuses unless the page is on localhost / 127.0.0.1 / ::1 (DEV7). Writes nothing; one same-origin fetch (the tree root from devtools/hover/erp_index.json, read in activate()).
export const CLASSNAME = 'org.kernel.devtools.DeveloperTools';
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|::1)$/;
const ST = { root: null, note: null, db: null };
const here = (rel) => new URL(rel, import.meta.url);
const hostName = () => (typeof location !== 'undefined' && location.hostname) || '';

export async function activate(ctx) {
  ST.db = (ctx && ctx.db) || null;   // the host's own database extension point: what Query asks (G1b)
  if (typeof document !== 'undefined' && LOCAL.test(hostName())) {   // the root of the tree this page is served from (written by node scripts/dev.js / gen_erp_index.js)
    try { const r = await fetch(here('../../devtools/hover/erp_index.json')); ST.root = r.ok ? (await r.json()).root || null : null; ST.note = r.ok ? null : 'no erp_index.json (HTTP ' + r.status + ')'; }
    catch (e) { ST.note = 'erp_index.json unreadable: ' + (e && e.message); }
  }
  console.log('§DEVTOOLS-LIB host=' + (hostName() || 'none') + ' local=' + LOCAL.test(hostName()) + ' root=' + ST.root + (ST.note ? ' note=' + ST.note : ''));
  ctx.process.defineProcess(CLASSNAME, function (SvrProcess) {
    function DeveloperTools() { SvrProcess.call(this); this.LoadHover = true; this.OpenVSCode = true; this.LoadQuery = true; }
    DeveloperTools.prototype = Object.create(SvrProcess.prototype);
    DeveloperTools.prototype.prepare = function () {
      const para = this.getParameter();
      for (let i = 0; i < para.length; i++) {
        const name = para[i].getParameterName(), pv = para[i].getParameter();
        if (pv == null) continue;
        if (name === 'LoadHover') this.LoadHover = 'Y' === pv || pv === true;
        else if (name === 'OpenVSCode') this.OpenVSCode = 'Y' === pv || pv === true;
        else if (name === 'LoadQuery') this.LoadQuery = 'Y' === pv || pv === true;
      }
    };
    DeveloperTools.prototype.doIt = function () {
      const h = hostName();
      if (typeof document === 'undefined' || !LOCAL.test(h)) throw new Error('Developer Tools runs only on a page served from localhost (this page: ' + (h || 'no page') + '). Nothing was loaded and no link was built.');
      const said = [];
      if (this.LoadHover) {
        if (window.__ERP_HOVER) said.push('the code-layer hover was already on this page');
        else { const s = document.createElement('script'); s.src = here('../../devtools/hover/erp_hover.js').href + '?' + Date.now(); document.head.appendChild(s); said.push('the code-layer hover is loading: hover a field, then press 1-9 (Alt+1-9 in a text field)'); }
      }
      if (this.OpenVSCode) {
        if (!ST.root) said.push('VS Code was NOT opened: the tree root is unknown (' + (ST.note || 'no index') + '). Run: node scripts/dev.js');
        else { const a = document.createElement('a'); a.href = 'vscode://file' + (ST.root.charAt(0) === '/' ? '' : '/') + ST.root; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); said.push('opened ' + a.href + ' (VS Code starts if it was not running)'); }
      }
      if (this.LoadQuery) {   // PART G, G1b: iDempiere's Query (read-only dev port) in this page's console, bound to the live database
        const bind = () => { window.Query = window.CodeFactsQuery.on(ST.db); console.log('§DEVTOOLS-QUERY bound handle=' + (typeof ST.db.prepare === 'function' ? 'sqljs' : 'query')); };
        if (!ST.db) said.push('Query was NOT loaded: this page gave the plugin no database');
        else if (window.CodeFactsQuery) { bind(); said.push('Query was already on this page');  }
        else { const s = document.createElement('script'); s.src = here('../../devtools/code-facts/query.js').href + '?' + Date.now(); s.onload = bind; document.head.appendChild(s); said.push('Query is loading: in the console type new Query("AD_Window", "Name LIKE ?").setParameters("Sales%").list() (read-only)'); }
      }
      this.addLog('Developer Tools (localhost): ' + (said.join('; ') || 'nothing selected'));
      console.log('§DEVTOOLS-RUN host=' + h + ' hover=' + this.LoadHover + ' open=' + this.OpenVSCode + ' query=' + this.LoadQuery + ' root=' + ST.root);
      return 'Developer Tools: ' + (said.join('; ') || 'nothing selected') + '. Nothing was changed.';
    };
    return DeveloperTools;
  });
}
