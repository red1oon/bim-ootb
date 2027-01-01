// SPDX-License-Identifier: MIT
// tool_rail.js — §TOOL_GROUPS our own tool tray: six round group buttons down the right edge (prompts/SPEC_REVIT_LENS.md §4d — Witness: W-TOOL-GROUPS). Read the log after every run.
// Which group a tool is in is said once, on its button in modeller.html (data-group); the ribbon (revit_lens.js) reads the same mark. data-ctx = shown only while a tool runs.
// A folded tool is hidden by the class .folded, never by style.display: that says "not available now", and the shortcuts, Help and the ribbon go by it.
(function () {
  'use strict';
  var TAG = '§TOOL_GROUPS', KEY = 'dagevu_modeller_tool_group', bar = null, open = '', seen = new Map(), obs = null, kept = [], free = { top: 64, right: 64 };
  var svg = function (d) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  // top to bottom; icons Lucide (ISC)
  var GROUPS = [
    { id: 'file', name: 'File', icon: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>' },
    { id: 'build', name: 'Build', icon: '<path d="m15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/>' },
    { id: 'change', name: 'Change', icon: '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>' },
    { id: 'view', name: 'View', icon: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>' },
    { id: 'fill', name: 'Fill', icon: '<path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2 11 5"/>' },
    { id: 'share', name: 'Share', icon: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>' }];
  var shown = function (b) { return b.style.display !== 'none'; };
  function tools(g) { return [].filter.call(bar.querySelectorAll('button[data-group="' + g + '"]'), function (b) { return !b.dataset.head; }); }

  /** A panel's place beside the tray: below its top row, left of its right edge (prompts/SPEC_REVIT_LENS.md §10.8). */
  function place(el) { el.style.top = free.top + 'px'; el.style.right = free.right + 'px'; el.style.maxHeight = 'calc(100vh - ' + (free.top + 74) + 'px)'; }
  /** Place the heads, and the open group's tools under their head, up the right edge; what does not fit turns the corner and runs left along the top. */
  function layout() {
    if (obs) obs.disconnect();
    var list = tools('help');
    GROUPS.slice().reverse().forEach(function (g) {
      var on = g.id === open, T = tools(g.id); T.forEach(function (b) { b.classList.toggle('folded', !on); });
      if (on) list = list.concat(T.filter(shown).reverse());
      var h = bar.querySelector('[data-head="' + g.id + '"]'); h.classList.toggle('open', on); h.setAttribute('aria-expanded', on ? 'true' : 'false'); list.push(h);
    });
    var P = 40, M = 16, start = 112, top = M + (+document.body.dataset.top || 0), col = Math.max(1, Math.floor((window.innerHeight - top - 40 - start) / P) + 1),
      row = Math.max(4, Math.floor((window.innerWidth - M - P - 252) / P));          // the top row wraps before it runs under the Outliner
    list.forEach(function (b, i) {
      var n = i - col, up = n < 0; b.style.left = 'auto';
      b.style.right = (up ? M : M + (n % row + 1) * P) + 'px'; b.style.bottom = up ? start + i * P + 'px' : 'auto'; b.style.top = up ? 'auto' : top + Math.floor(n / row) * P + 'px';
      b.style.transitionDelay = bar.classList.contains('rolled') ? '0ms' : i * 26 + 'ms';
    });
    var rows = Math.ceil(Math.max(0, list.length - col) / row); free = { top: Math.max(64, top - M + 8, rows ? top + rows * P + 8 : 0), right: M + P + 8 };
    kept = kept.filter(function (el) { return el.isConnected; }); kept.forEach(place);
    if (obs) obs.observe(bar, { attributes: true, attributeFilter: ['style'], childList: true, subtree: true });
  }
  /** Open one group ('' = none), fold the others, and keep the choice on this machine. */
  function show(g, why) { open = g; try { localStorage.setItem(KEY, g); } catch (e) { /* a private window: File again next time */ } layout(); console.log(TAG + ' open=' + (g || 'none') + ' tools=' + (g ? tools(g).filter(shown).length : 0) + ' why=' + why); }
  /** A running tool's own button has just appeared: its group opens, so that it is in sight. */
  function changed() {
    var g = ''; bar.querySelectorAll('button[data-ctx]').forEach(function (b) { var s = shown(b); if (s && !seen.get(b)) g = b.dataset.group; seen.set(b, s); });
    if (g && g !== open) show(g, 'tool'); else layout();
  }
  window.ToolRail = {
    GROUPS: GROUPS, tools: tools, show: show, layout: layout, get open() { return open; },
    /** Asked once by a panel: it stands beside the tray, never over it, and follows when the tray is laid out again. */
    keepFree: function (el) { if (kept.indexOf(el) < 0) kept.push(el); place(el); console.log(TAG + ' keepFree ' + el.id + ' top=' + free.top + ' right=' + free.right); },
    /** Make the heads and take over the tray of the page. */
    mount: function (el) {
      bar = el; var last = null; try { last = localStorage.getItem(KEY); } catch (e) { /* as above */ }
      open = last === null || (last && !GROUPS.some(function (g) { return g.id === last; })) ? 'file' : last;
      GROUPS.forEach(function (g) { var h = document.createElement('button'); h.dataset.head = g.id; h.title = g.name; h.setAttribute('aria-label', g.name); h.innerHTML = svg(g.icon); h.onclick = function () { show(open === g.id ? '' : g.id, 'click'); }; bar.appendChild(h); });
      bar.querySelectorAll('button[data-ctx]').forEach(function (b) { seen.set(b, shown(b)); });
      obs = new MutationObserver(changed); layout(); requestAnimationFrame(function () { bar.classList.add('rolled'); }); window.addEventListener('resize', layout);
      console.log(TAG + ' mounted groups=' + GROUPS.length + ' tools=' + GROUPS.reduce(function (n, g) { return n + tools(g.id).length; }, 0) + ' open=' + (open || 'none'));
    }
  };
})();
