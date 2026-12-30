// SPDX-License-Identifier: MIT
// revit_lens.js — §REVIT_LENS the "Ribbon layout" (prompts/SPEC_REVIT_LENS.md §4a, §4d — Witness: W-REVIT-LENS, W-TOOL-GROUPS). Read the log after every run.
// The commands a person knows from Revit, under the names and in the places they know, drawn from ONE table (revit_lens.json, built by tools/build_revit_lens.js).
// Nothing is laid out here by hand: a command with no row cannot appear, and a row with no tool is grey and says why. Loaded at the first switch-on only.
// While it is on our tray is hidden, and every tool of it stands here too: in the quick row, on a Revit tab, or on the one tab of ours, which is filled from #bar at each drawing.
// A lit button presses the Modeller's OWN button (`ours`): there is no second way into a tool, and what our button refuses this one refuses.
(function () {
  'use strict';
  var TAG = '§REVIT_LENS', KEY = 'dagevu_modeller_ribbon', ctx = null, table = null, bar = null, menu = null, open = null, obs = null, on = false, tabRows = [], watch = { attributes: true, attributeFilter: ['disabled', 'class', 'title', 'style'], childList: true, characterData: true, subtree: true };
  var OURS = 'DAGeVu', QUICK = ['b-home', 'b-open', 'b-save', 'undo', 'redo', 'b-view', 'b-section'];
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var $ = function (id) { return document.getElementById(id); };
  var lit = function (r) { return r.state === 'have' || r.state === 'partly'; };

  // What already stands at the top of the page starts below the ribbon (--rl-h). Rules hold only while <body> carries .ribbon-on.
  var CSS = '#rl{position:fixed;top:0;left:0;right:0;z-index:40;background:#1b1d23;border-bottom:1px solid #2c303a;color:#c7cdd8;font:11px system-ui,sans-serif;user-select:none}' +
    '#rl button{background:none;border:1px solid transparent;border-radius:4px;color:inherit;font:inherit;cursor:pointer}' +
    '#rl .rl-tabs{display:flex;align-items:center;gap:2px;padding:2px 8px 0;border-bottom:1px solid #2c303a;overflow:hidden;white-space:nowrap}#rl .rl-tab{padding:4px 9px;border-radius:4px 4px 0 0}#rl .rl-tab.on{background:#2a2f3a;color:#fff}' +
    '#rl .rl-count{margin-left:auto;padding:0 6px;color:#9aa3b2;font-family:ui-monospace,monospace}#rl .rl-quick{display:flex;gap:1px;margin-right:8px;padding-right:8px;border-right:1px solid #2c303a}#rl .rl-quick .rl-cmd{padding:3px 5px}#rl .rl-quick .rl-cmd span{display:none}#rl .rl-cmd.lit{background:#1f3147;border-color:#4fc3f7;color:#9fd4f7}#rl .rl-cmd i{width:14px;font-style:normal;text-align:center}#rl .rl-now{background:#20303c}' +
    '#rl .rl-panels{display:flex;overflow-x:auto;scrollbar-width:thin}' +
    '#rl .rl-panel{flex:0 0 auto;display:flex;flex-direction:column;border-right:1px solid #2c303a;padding:3px 5px 2px}#rl .rl-title{text-align:center;color:#7f8aa0;font-size:10px;padding-top:2px}' +
    '#rl .rl-grid{display:grid;grid-auto-flow:column;grid-template-rows:repeat(3,21px);gap:1px 3px}#rl .rl-cmd{display:flex;align-items:center;gap:5px;padding:0 5px;white-space:nowrap;text-align:left}' +
    '#rl .rl-cmd svg{width:14px;height:14px;flex:0 0 auto}#rl .rl-cmd.big{grid-row:1/4;flex-direction:column;justify-content:center;gap:4px}#rl .rl-cmd.big svg{width:24px;height:24px}' +
    '#rl .rl-cmd:hover,#rl-menu .rl-cmd:hover{background:#2c3140;border-color:#39404f}#rl .grey,#rl-menu .grey{color:#5b6473;cursor:default}#rl .off,#rl-menu .off{opacity:.55}#rl .partly svg,#rl-menu .partly svg{color:#ffb74d}#rl .have svg,#rl-menu .have svg{color:#4fc3f7}' +
    '#rl-menu{position:fixed;z-index:41;background:#1b1d23;border:1px solid #39404f;border-radius:6px;padding:4px;display:flex;flex-direction:column;color:#c7cdd8;font:11px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45)}' +
    '#rl-menu .rl-cmd{display:flex;align-items:center;gap:6px;padding:4px 10px 4px 6px;background:none;border:1px solid transparent;border-radius:4px;color:inherit;font:inherit;text-align:left;cursor:pointer}#rl-menu svg{width:14px;height:14px}' +
    'body.ribbon-on #bonsai-outliner{top:var(--rl-h)!important;height:calc(100vh - var(--rl-h))!important}body.ribbon-on #title{display:none}body.ribbon-on #ol-show{top:calc(var(--rl-h) + 10px)}' +
    'body.ribbon-on :is(#ins-panel,#pp-panel,#edit-report,#palette-panel,#rules-ed,#dxf-panel,#dm-panel,#team-people,#ids-check-panel){top:calc(var(--rl-h) + 58px)!important}' +
    'body.ribbon-on #palette-panel{max-height:calc(100vh - var(--rl-h) - 74px)!important;box-sizing:border-box}' +   // 58 px under the ribbon, 16 px of page below
    'body.ribbon-on #cmd-palette{top:var(--rl-h)!important;height:calc(100vh - var(--rl-h) - 2px)!important}';   // the Help panel stands where the Outliner does

  function icon(name) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (table.icons[name] || '') + '</svg>'; }
  function hover(r) { return r.name + (r.state === 'partly' ? ' (partly)' : '') + ': ' + r.does + (blocked(r) && r.ours.needs ? ' ' + r.ours.needs : ''); }
  /** Our own button is off, or not shown: the ribbon's is off too. */
  function blocked(r) { var b = lit(r) && r.ours.button && $(r.ours.button); return !!(lit(r) && r.ours.button && (!b || b.disabled)); }

  /** Run one command of the ribbon: press our own button and set the kind the row names. A grey one says why and does nothing. @returns {Promise<string>} */
  async function run(r) {
    closeMenu(); var o = r.ours, D = window.DesignerWall;
    if (!lit(r)) { ctx.setStat(r.name + ': ' + r.does); console.log(TAG + ' grey id=' + r.id + ' (' + r.does + ')'); return 'grey'; }
    if (blocked(r)) { ctx.setStat(r.name + ': ' + (o.needs || 'not available now.')); console.log(TAG + ' off id=' + r.id + ' needs=' + JSON.stringify(o.needs || '')); return 'off'; }
    if (o.leave) { if (D && D.active) D.toggle(false); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); ctx.setStat('select: click an element'); }
    else {
      var b = $(o.button), P = o.panel && $(o.panel), shown = P && P.style.display !== 'none';
      if (o.tool ? !(D && D.active && D.tool === o.tool) : !shown) await b.onclick();                 // a second press keeps the tool on, as the ribbon's user expects
      D = window.DesignerWall; if (o.tool && !(D && D.active && D.tool === o.tool)) { console.warn(TAG + ' FAIL id=' + r.id + ' tool=' + o.tool + ' did not start'); return 'fail'; }
      if (o.kind && D.kind !== o.kind) D.cycleKind(o.kind);
      if (o.level) { var s = $('dim-level'); s.value = 'new'; s.dispatchEvent(new Event('change')); var n = $('dim-level-name'); if (n) n.focus(); }
    }
    console.log(TAG + ' run id=' + r.id + ' button=' + (o.button || 'none') + (o.tool ? ' tool=' + o.tool : '') + (o.kind ? ' kind=' + D.kind : '')); return 'run';
  }

  function cmd(r, label) { var b = el('button', 'rl-cmd ' + (lit(r) ? r.state : 'grey')); b.dataset.id = r.id; b.innerHTML = icon(r.icon); b.appendChild(el('span', '', label || r.name)); b.onclick = function () { run(r); }; return b; }
  // ── our own tools on the ribbon: each mirrors a button of #bar (name, icon, on, off) and presses it ──
  var shown = function (b) { return b.style.display !== 'none'; }, groups = function () { return window.ToolRail.GROUPS.concat([{ id: 'help', name: 'Help' }]); };
  /** The mirror of one button of ours, or of Undo / Redo, which have a key and no button. */
  function own(id) {
    var b = el('button', 'rl-cmd'), k = { undo: ['Undo (Ctrl+Z)', 'undo-2'], redo: ['Redo (Ctrl+Shift+Z)', 'redo-2'] }[id], src = $(id), ic = src && src.querySelector('svg'); b.dataset.press = id;
    b.innerHTML = k ? icon(k[1]) : ic ? ic.outerHTML : ''; if (!k && !ic) b.appendChild(el('i', '', src.textContent.trim())); /* the language button's picture is a sign, not a drawing */ b.appendChild(el('span')); if (k) { b.title = k[0]; b.lastChild.textContent = k[0]; }
    b.onclick = function (e) { e.stopPropagation(); closeMenu(); console.log(TAG + ' press=' + id); if (k) ctx[id](); else src.click(); }; return b;
  }
  /** Every tool of ours that neither the quick row nor a lit command of an openable tab presses, by group: what our own tab holds. */
  function rest() {
    var taken = {}; QUICK.forEach(function (id) { taken[id] = 1; }); table.rows.forEach(function (r) { if (lit(r) && r.ours.button) taken[r.ours.button] = 1; });
    return groups().map(function (g) { return { name: g.name, tools: window.ToolRail.tools(g.id).filter(function (b) { return !b.dataset.ctx && shown(b) && !taken[b.id]; }) }; }).filter(function (p) { return p.tools.length; });
  }
  function ownPanel(name, tools, cls) { var box = el('div', 'rl-panel' + (cls || '')), g = el('div', 'rl-grid'); box.dataset.own = name; tools.forEach(function (b) { g.appendChild(own(b.id)); }); box.appendChild(g); box.appendChild(el('div', 'rl-title', name)); return box; }
  /** The buttons that exist only while a tool runs stand first on whatever tab is open. */
  function running() {
    var P = bar.querySelector('.rl-panels'), was = P.querySelector('.rl-now'), T = [].filter.call($('bar').querySelectorAll('button[data-ctx]'), shown), key = T.map(function (b) { return b.id; }).join();
    if (was ? was.dataset.key === key : !key) return; if (was) was.remove(); if (key) { var n = ownPanel('Running tool', T, ' rl-now'); n.dataset.key = key; P.insertBefore(n, P.firstChild); P.scrollLeft = 0; }
  }
  /** Our buttons as they are now: name, hover, on, off. A tool shown or taken away since the last drawing redraws our own tab. */
  function mirror() {
    running(); if (open === OURS && rest().map(function (p) { return p.tools.map(function (b) { return b.id; }); }).join() !== bar.dataset.own) return draw(OURS);
    bar.querySelectorAll('[data-press]').forEach(function (m) { var b = $(m.dataset.press); if (!b) return; var s = b.querySelector('span'), sign = m.querySelector('i'); if (sign && sign.textContent !== b.textContent.trim()) sign.textContent = b.textContent.trim();   // the flag follows the language
      m.lastChild.textContent = s && s.textContent.trim() || b.getAttribute('aria-label') || (b.title || b.id).split(/[:—]/)[0].trim(); m.title = b.title; m.disabled = b.disabled; m.classList.toggle('off', b.disabled); m.classList.toggle('lit', b.classList.contains('on')); });
  }

  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function drop(btn, rows) {
    var was = menu && menu.dataset.of === btn.dataset.drop; closeMenu(); if (was) return; menu = el('div'); menu.id = 'rl-menu'; menu.dataset.of = btn.dataset.drop;
    rows.forEach(function (r) { menu.appendChild(cmd(r)); }); document.body.appendChild(menu); var q = btn.getBoundingClientRect();
    menu.style.top = q.bottom + 2 + 'px'; menu.style.left = Math.max(4, Math.min(q.left, window.innerWidth - menu.offsetWidth - 4)) + 'px'; paint();
  }

  /** Draw one judged tab from its rows, in their order. */
  function draw(tab) {
    open = tab; tabRows = table.rows.filter(function (r) { return r.tab === tab; }); closeMenu(); bar.textContent = '';
    var T = el('div', 'rl-tabs'), P = el('div', 'rl-panels'), h = 0, p = 0, Q = el('div', 'rl-quick'); QUICK.forEach(function (id) { Q.appendChild(own(id)); }); T.appendChild(Q);
    table.tabs.forEach(function (t) { var b = el('button', 'rl-tab ' + (t.name === tab ? 'on' : t.judged ? '' : 'grey'), t.name); b.dataset.tab = t.name; b.title = t.judged ? t.name : t.name + ': not compared yet, ' + t.n + ' commands';
      b.onclick = function () { if (t.judged) draw(t.name); else { ctx.setStat(b.title); console.log(TAG + ' tab=' + t.name + ' not compared'); } }; T.appendChild(b); });
    var o = el('button', 'rl-tab' + (tab === OURS ? ' on' : ''), OURS); o.dataset.tab = OURS; o.title = 'The tools that have no place on the other tabs yet'; o.onclick = function () { draw(OURS); }; T.appendChild(o);
    if (tab === OURS) { var L = rest(); bar.dataset.own = L.map(function (q) { return q.tools.map(function (b) { return b.id; }); }).join(); L.forEach(function (q) { P.appendChild(ownPanel(q.name, q.tools)); }); bar.appendChild(T); bar.appendChild(P); paint(); console.log(TAG + ' tab=' + OURS + ' tools=' + L.reduce(function (n, q) { return n + q.tools.length; }, 0)); return; }
    tabRows.forEach(function (r) { if (r.state === 'have') h++; else if (r.state === 'partly') p++; });
    var c = el('span', 'rl-count', tab + ': ' + h + ' done, ' + p + ' partly, of ' + tabRows.length); c.dataset.have = h; c.dataset.partly = p; c.dataset.n = tabRows.length; T.appendChild(c);
    table.panels[tab].forEach(function (name) {
      var box = el('div', 'rl-panel'), g = el('div', 'rl-grid'), seen = {}; box.dataset.panel = name;
      tabRows.filter(function (r) { return r.panel === name; }).forEach(function (r) { var b;
        if (r.drop) { if (seen[r.drop]) return; seen[r.drop] = 1; var kids = tabRows.filter(function (q) { return q.panel === name && q.drop === r.drop; }), any = kids.some(lit);
          b = el('button', 'rl-cmd ' + (kids.some(function (q) { return q.state === 'have'; }) ? 'have' : any ? 'partly' : 'grey')); b.dataset.drop = name + '/' + r.drop; b.innerHTML = icon(r.icon); b.appendChild(el('span', '', r.drop + ' \u25be')); b.title = r.drop; b.onclick = function (e) { e.stopPropagation(); drop(b, kids); };
        } else b = cmd(r);
        if (r.big) b.classList.add('big'); g.appendChild(b); });
      box.appendChild(g); box.appendChild(el('div', 'rl-title', name)); P.appendChild(box); });
    bar.appendChild(T); bar.appendChild(P); paint();
    console.log(TAG + ' tab=' + tab + ' commands=' + tabRows.length + ' have=' + h + ' partly=' + p + ' none=' + (tabRows.length - h - p));
  }
  /** On / off and hover of every button shown, from our own buttons' state now. */
  function paint() { document.querySelectorAll('#rl [data-id],#rl-menu [data-id]').forEach(function (b) { var r = tabRows.find(function (q) { return q.id === b.dataset.id; }); if (!r) return; b.classList.toggle('off', blocked(r)); b.title = hover(r); }); mirror(); }

  function size() { var h = on ? bar.offsetHeight : 0; document.documentElement.style.setProperty('--rl-h', h + 'px'); document.body.dataset.top = h; }   // the page's own tool rail reads body[data-top]
  function show(v) {
    on = !!v; document.body.classList.toggle('ribbon-on', on); bar.style.display = on ? '' : 'none'; closeMenu(); size(); window.dispatchEvent(new Event('resize')); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { }
    if (ctx.btn) ctx.btn.setAttribute('aria-pressed', on ? 'true' : 'false'); if (on) paint(); window.ProjectBrowser.show(on, ctx.setStat); console.log(TAG + ' ' + (on ? 'on' : 'off') + ' height=' + (on ? bar.offsetHeight : 0)); return on;
  }
  window.RevitLens = {
    get on() { return on; }, get table() { return table; }, run: run,
    /** Switch the ribbon on or off; the first time also reads the table and builds it. ctx = { setStat, btn, undo, redo, src } */
    async toggle(c) {
      ctx = c || ctx;
      if (!table) { var r = await fetch(ctx.src); if (!r.ok) throw new Error('its table did not load (' + r.status + ')'); var t = await r.text(); table = JSON.parse(t); console.log(TAG + ' table bytes=' + t.length + ' rows=' + table.rows.length + ' tabs=' + table.tabs.length);
        var s = el('style'); s.textContent = CSS; document.head.appendChild(s); bar = el('div'); bar.id = 'rl'; bar.style.display = 'none'; document.body.appendChild(bar);
        document.addEventListener('pointerdown', function (e) { if (menu && !menu.contains(e.target) && !(e.target.closest && e.target.closest('[data-drop]'))) closeMenu(); }, true); window.addEventListener('resize', function () { if (on) size(); });
        obs = new MutationObserver(function () { if (on) { paint(); window.ProjectBrowser.seen(); } }); obs.observe($('bar'), watch);
        bar.style.display = ''; draw(table.tabs.find(function (q) { return q.judged; }).name); }
      return show(!on);
    }
  };
})();
