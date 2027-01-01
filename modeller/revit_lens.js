// SPDX-License-Identifier: MIT
// revit_lens.js — §REVIT_LENS the "Ribbon layout" (prompts/SPEC_REVIT_LENS.md §4a, §4d, §4f, §4g — Witness: W-REVIT-LENS, W-TOOL-GROUPS, W-MODIFY-TAB). Read the log after every run.
// The commands a person knows from Revit, under the names and in the places they know, drawn from ONE table (revit_lens.json, built by tools/build_revit_lens.js).
// Nothing is laid out here by hand: a command with no row cannot appear, and a row with no tool is grey and says why. Loaded at the first switch-on only.
// The ribbon holds those commands only. While it is on our tray is hidden, and each tool of it stands in the quick row, at the command it is, or in OUR OWN box at the foot of the left column.
// A lit button presses the Modeller's OWN button, key or field (`ours`): there is no second way into a tool, and what ours refuses this one refuses.
// A part selected with no tool running opens the Modify tab under its name; the tab before comes back when nothing is selected.
(function () {
  'use strict';
  var TAG = '§REVIT_LENS', KEY = 'dagevu_modeller_ribbon', ctx = null, table = null, bar = null, menu = null, open = null, obs = null, on = false, tabRows = [], box = null, group = '', back = null, watch = { attributes: true, attributeFilter: ['disabled', 'class', 'title', 'style'], childList: true, characterData: true, subtree: true };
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
    '#rl .rl-grid{display:grid;grid-auto-flow:column;grid-template-rows:repeat(6,10px);gap:1px 3px}#rl .rl-cmd{grid-row:span 2}#rl .rl-cmd.mid{grid-row:span 3}#rl .rl-cmd.mid svg{width:19px;height:19px}#rl .rl-cmd.mute>span{display:none}#rl .rl-cmd.mute{justify-content:center}#rl .rl-cmd>u{text-decoration:none;font-size:9px}#rl .rl-cmd{display:flex;align-items:center;gap:5px;padding:0 5px;white-space:nowrap;text-align:left}' +
    '#rl .rl-cmd svg{width:14px;height:14px;flex:0 0 auto}#rl .rl-cmd.big{grid-row:1/7;flex-direction:column;justify-content:center;gap:4px}#rl .rl-cmd.big svg{width:24px;height:24px}' +
    '#rl .rl-cmd:hover,#rl-menu .rl-cmd:hover{background:#2c3140;border-color:#39404f}#rl .grey,#rl-menu .grey{color:#5b6473;cursor:default}#rl .off,#rl-menu .off{opacity:.55}#rl .partly svg,#rl-menu .partly svg{color:#ffb74d}#rl .have svg,#rl-menu .have svg{color:#4fc3f7}' +
    '#rl-menu{position:fixed;z-index:41;background:#1b1d23;border:1px solid #39404f;border-radius:6px;padding:4px;display:flex;flex-direction:column;color:#c7cdd8;font:11px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45)}' +
    '#rl-menu .rl-cmd{display:flex;align-items:center;gap:6px;padding:4px 10px 4px 6px;background:none;border:1px solid transparent;border-radius:4px;color:inherit;font:inherit;text-align:left;cursor:pointer}#rl-menu svg{width:14px;height:14px}' +
    'body.ribbon-on #bonsai-outliner{top:var(--rl-h)!important;height:calc(100vh - var(--rl-h) - var(--rl-own))!important}'+
    '#rl-own{position:fixed;left:0;bottom:0;width:240px;box-sizing:border-box;z-index:12;background:#1b1d23;border-top:2px solid #4fc3f7;border-right:1px solid #2c303a;color:#c7cdd8;font:11px system-ui,sans-serif;user-select:none;padding:4px 8px 6px;transition:transform .18s}body.ol-collapsed #rl-own{transform:translateX(-100%)}' +
    '#rl-own .rl-own-title{color:#7f8aa0;font-size:10px;padding-bottom:3px}#rl-own .rl-own-heads{display:flex;flex-wrap:wrap;gap:3px}#rl-own button{background:none;border:1px solid transparent;border-radius:4px;color:inherit;font:inherit;cursor:pointer}#rl-own .rl-own-heads button{border-color:#2c303a;padding:2px 7px}#rl-own .rl-own-heads .on{background:#26304a;border-color:#4fc3f7}' +
    'body.ribbon-on #s9-erp-btn{left:auto!important;right:16px;bottom:100px!important}body.ribbon-on #s9-panel{left:252px!important}' +   // its place was over the list and our box
    '#rl-own .rl-panel{padding:5px 0 0;max-height:40vh;overflow-y:auto;scrollbar-width:thin}#rl-own .rl-grid{display:grid;grid-template-columns:1fr 1fr;gap:1px 4px}#rl-own .rl-cmd{display:flex;align-items:center;gap:5px;min-height:21px;padding:0 4px;text-align:left;min-width:0}#rl-own .rl-cmd span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#rl-own .rl-cmd svg{width:14px;height:14px;flex:0 0 auto}#rl-own button:hover{background:#2c3140;border-color:#39404f}#rl-own .off{opacity:.55}#rl-own .lit{background:#26304a;border-color:#4fc3f7}' +
    'body.ribbon-on #title{display:none}body.ribbon-on #ol-show{top:calc(var(--rl-h) + 10px)}' +
    'body.ribbon-on :is(#ins-panel,#pp-panel,#edit-report,#palette-panel,#rules-ed,#dxf-panel,#dm-panel,#team-people,#ids-check-panel){top:calc(var(--rl-h) + 58px)!important}' +
    'body.ribbon-on #palette-panel{max-height:calc(100vh - var(--rl-h) - 74px)!important;box-sizing:border-box}' +   // 58 px under the ribbon, 16 px of page below
    'body.ribbon-on #cmd-palette{top:var(--rl-h)!important;height:calc(100vh - var(--rl-h) - var(--rl-own) - 2px)!important}';   // the Help panel stands where the Outliner does

  function icon(name) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (table.icons[name] || '') + '</svg>'; }
  function hover(r) { return r.name + (r.state === 'partly' ? ' (partly)' : '') + ': ' + r.does + (blocked(r) && r.ours.needs ? ' ' + r.ours.needs : ''); }
  /** Our own button is off, or not shown: the ribbon's is off too. */
  function blocked(r) { if (!lit(r)) return false; var o = r.ours, b = o.button && $(o.button); return !!((o.button && (!b || b.disabled)) || (o.sel && !selected().length) || (o.focus && !o.key && !visible(o.focus)) || (o.held && !window.Bonsai.clipboard.held)); }
  var selected = function () { return Array.from(window.Bonsai._selSet || []); };
  var visible = function (id) { var e = $(id); return !!e && getComputedStyle(e).display !== 'none' && (e.matches('input,select') || !!e.querySelector('input')); };
  /** Put the hand in a field of ours: its value is marked, so a number typed replaces it. */
  function focus(id, text) { var e = $(id); if (e && !e.matches('input,select')) e = e.querySelector('input'); if (!e) return false; e.focus(); if (text) e.value = text; else if (e.select) e.select(); return true; }
  /** Press a key of ours, as "Control+c". */
  function press(k) { var K = k.split('+'), z = K.pop(); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: z, ctrlKey: K.includes('Control'), shiftKey: K.includes('Shift'), bubbles: true, cancelable: true })); }

  /** Run one command of the ribbon: press our own button and set the kind the row names. A grey one says why and does nothing. @returns {Promise<string>} */
  async function run(r) {
    closeMenu(); var o = r.ours, D = window.DesignerWall;
    if (!lit(r)) { ctx.setStat(r.name + ': ' + r.does); console.log(TAG + ' grey id=' + r.id + ' (' + r.does + ')'); return 'grey'; }
    if (blocked(r)) { ctx.setStat(r.name + ': ' + (o.needs || 'not available now.')); console.log(TAG + ' off id=' + r.id + ' needs=' + JSON.stringify(o.needs || '')); return 'off'; }
    if (o.leave) { if (D && D.active) D.toggle(false); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); ctx.setStat('select: click an element'); }
    else if (o.key || o.focus) { if (o.key) press(o.key); if (o.focus && !focus(o.focus, o.text)) { console.warn(TAG + ' FAIL id=' + r.id + ' field=' + o.focus + ' is not there'); return 'fail'; } }
    else {
      var b = $(o.button), P = o.panel && $(o.panel), shown = P && P.style.display !== 'none';
      if (o.toggle || (o.tool ? !(D && D.active && D.tool === o.tool) : o.stay ? !b.classList.contains('on') : !shown)) await b.onclick();                 // a second press keeps the tool on, as the ribbon's user expects
      D = window.DesignerWall; if (o.tool && !(D && D.active && D.tool === o.tool)) { console.warn(TAG + ' FAIL id=' + r.id + ' tool=' + o.tool + ' did not start'); return 'fail'; }
      if (o.kind && D.kind !== o.kind) D.cycleKind(o.kind);
      if (o.mark !== undefined) { D.bearing = o.mark; window.StructuralMark.paint(); }   // the structural command draws marked, the architectural one unmarked
      if (o.level) { var s = $('dim-level'); s.value = 'new'; s.dispatchEvent(new Event('change')); var n = $('dim-level-name'); if (n) n.focus(); }
    }
    console.log(TAG + ' run id=' + r.id + ' button=' + (o.button || 'none') + (o.key ? ' key=' + o.key : '') + (o.focus ? ' field=' + o.focus : '') + (o.tool ? ' tool=' + o.tool : '') + (o.kind ? ' kind=' + D.kind : '')); return 'run';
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
  /** Our own box: the tools no command presses, by group, one group open at a time; a running tool's buttons stand first and are open while it runs. */
  function fill() {
    var T = [].filter.call($('bar').querySelectorAll('button[data-ctx]'), shown), L = (T.length ? [{ name: 'Running tool', tools: T }] : []).concat(rest()), now = T.length ? 'Running tool' : group, key = now + '|' + L.map(function (q) { return q.name + ':' + q.tools.map(function (b) { return b.id; }); }).join();
    if (box.dataset.key === key) return; box.dataset.key = key; box.textContent = ''; box.appendChild(el('div', 'rl-own-title', OURS)); var H = el('div', 'rl-own-heads'); box.appendChild(H);
    L.forEach(function (q) { var b = el('button', q.name === now ? 'on' : '', q.name); b.dataset.ownHead = q.name; b.setAttribute('aria-expanded', q.name === now ? 'true' : 'false'); b.onclick = function () { group = group === q.name ? '' : q.name; fill(); size(); mirror(); }; H.appendChild(b);
      if (q.name === now) { var P = ownPanel(q.name, q.tools, q.name === 'Running tool' ? ' rl-now' : ''); P.lastChild.remove(); box.appendChild(P); } });
  }
  /** Our buttons as they are now: name, hover, on, off. */
  function mirror() {
    var h = box.offsetHeight; fill(); if (box.offsetHeight !== h) size();
    document.querySelectorAll('#rl [data-press],#rl-own [data-press]').forEach(function (m) { var b = $(m.dataset.press); if (!b) return; var s = b.querySelector('span'), sign = m.querySelector('i'); if (sign && sign.textContent !== b.textContent.trim()) sign.textContent = b.textContent.trim();   // the flag follows the language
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
    table.tabs.forEach(function (t) { var b = el('button', 'rl-tab ' + (t.name === tab ? 'on' : t.judged ? '' : 'grey'), t.name === 'Modify' && back ? 'Modify | ' + kindOf(selected()) : t.name); b.dataset.tab = t.name; b.title = t.judged ? t.name : t.name + ': not compared yet, ' + t.n + ' commands';
      b.onclick = function () { if (t.judged) { if (back) back = { tab: back.tab, left: t.name !== 'Modify' }; draw(t.name); } else { ctx.setStat(b.title); console.log(TAG + ' tab=' + t.name + ' not compared'); } }; T.appendChild(b); });
    tabRows.forEach(function (r) { if (r.state === 'have') h++; else if (r.state === 'partly') p++; });
    var c = el('span', 'rl-count', tab + ': ' + h + ' done, ' + p + ' partly, of ' + tabRows.length); c.dataset.have = h; c.dataset.partly = p; c.dataset.n = tabRows.length; T.appendChild(c);
    table.panels[tab].forEach(function (name) {
      var box = el('div', 'rl-panel'), g = el('div', 'rl-grid'), seen = {}; box.dataset.panel = name;
      tabRows.filter(function (r) { return r.panel === name; }).forEach(function (r) { var b;
        if (r.drop) { if (seen[r.drop]) return; seen[r.drop] = 1; var kids = tabRows.filter(function (q) { return q.panel === name && q.drop === r.drop; }), any = kids.some(lit);
          b = el('button', 'rl-cmd ' + (kids.some(function (q) { return q.state === 'have'; }) ? 'have' : any ? 'partly' : 'grey')); b.dataset.drop = name + '/' + r.drop; b.innerHTML = icon(r.icon); b.appendChild(el('span', '', r.drop + ' \u25be')); b.title = r.drop; b.onclick = function (e) { e.stopPropagation(); drop(b, kids); };
        } else b = cmd(r);
        if (r.big) b.classList.add('big'); if (r.size) b.classList.add(r.size); if (r.mute) { b.classList.add('mute'); b.setAttribute('aria-label', r.drop || r.name); if (r.drop) b.appendChild(el('u', '', '\u25be')); } g.appendChild(b); });   // a button Revit shows without words: its name on hover
      box.appendChild(g); box.appendChild(el('div', 'rl-title', name)); P.appendChild(box); });
    bar.appendChild(T); bar.appendChild(P); paint();
    console.log(TAG + ' tab=' + tab + ' commands=' + tabRows.length + ' have=' + h + ' partly=' + p + ' none=' + (tabRows.length - h - p));
  }
  /** On / off and hover of every button shown, from our own buttons' state now. */
  function paint() { document.querySelectorAll('#rl [data-id],#rl-menu [data-id]').forEach(function (b) { var r = tabRows.find(function (q) { return q.id === b.dataset.id; }); if (!r) return; b.classList.toggle('off', blocked(r)); var o = lit(r) && r.ours, k = o && (o.stay || o.toggle) && $(o.button); b.classList.toggle('lit', !!k && k.classList.contains('on')); b.title = hover(r); }); mirror(); }

  var NAMES = { IfcWall: 'Walls', IfcWallStandardCase: 'Walls', IfcDoor: 'Doors', IfcWindow: 'Windows', IfcSlab: 'Floors', IfcCovering: 'Ceilings', IfcRoof: 'Roofs', IfcColumn: 'Columns', IfcBeam: 'Beams', IfcMember: 'Beams', IfcStair: 'Stairs', IfcStairFlight: 'Stairs', IfcRailing: 'Railings', IfcFooting: 'Foundations', IfcFurnishingElement: 'Furniture', IfcFurniture: 'Furniture' };
  /** What the selection is, in one word, for the tab's name. */
  function kindOf(ids) { var K = {}; ids.forEach(function (f) { K[NAMES[ctx.classOf(f)] || 'Elements'] = 1; }); var L = Object.keys(K); return L.length === 1 ? L[0] : 'Multi-Select'; }
  /** The selection changed. A tool that is running keeps its own tab; a tab the person opened meanwhile is left open. */
  function onSelect() {
    if (!on) return; var ids = selected(), D = window.DesignerWall, P = window.DesignerPalette, busy = (D && D.active) || (P && P.placing), M = table.tabs.find(function (t) { return t.name === 'Modify' && t.judged; });
    if (ids.length && M && !busy) { if (!back) back = { tab: open, left: false }; if (!back.left) draw('Modify'); console.log(TAG + ' select n=' + ids.length + ' tab=' + open + ' name=' + kindOf(ids)); }
    else if (!ids.length && back) { var b = back; back = null; draw(b.left ? open : b.tab); console.log(TAG + ' select n=0 tab=' + open); }
    else paint();
  }

  function size() { var h = on ? bar.offsetHeight : 0; document.documentElement.style.setProperty('--rl-h', h + 'px'); document.documentElement.style.setProperty('--rl-own', (on ? box.offsetHeight : 0) + 'px'); document.body.dataset.top = h; }   // the page's own tool rail reads body[data-top]
  function show(v) {
    on = !!v; document.body.classList.toggle('ribbon-on', on); bar.style.display = box.style.display = on ? '' : 'none'; closeMenu(); if (on) fill(); else back = null; size(); window.dispatchEvent(new Event('resize')); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { }
    if (ctx.btn) ctx.btn.setAttribute('aria-pressed', on ? 'true' : 'false'); if (on) paint(); window.ProjectBrowser.show(on, ctx.setStat); console.log(TAG + ' ' + (on ? 'on' : 'off') + ' height=' + (on ? bar.offsetHeight : 0)); return on;
  }
  window.RevitLens = {
    get on() { return on; }, get table() { return table; }, run: run,
    /** Switch the ribbon on or off; the first time also reads the table and builds it. ctx = { setStat, btn, undo, redo, src } */
    async toggle(c) {
      ctx = c || ctx;
      if (!table) { var r = await fetch(ctx.src); if (!r.ok) throw new Error('its table did not load (' + r.status + ')'); var t = await r.text(); table = JSON.parse(t); console.log(TAG + ' table bytes=' + t.length + ' rows=' + table.rows.length + ' tabs=' + table.tabs.length);
        var s = el('style'); s.textContent = CSS; document.head.appendChild(s); bar = el('div'); bar.id = 'rl'; bar.style.display = 'none'; document.body.appendChild(bar); box = el('div'); box.id = 'rl-own'; document.body.appendChild(box); window.addEventListener('dagevu:select', onSelect); window.addEventListener('bonsai:oplog', function () { if (on) paint(); });
        document.addEventListener('pointerdown', function (e) { if (menu && !menu.contains(e.target) && !(e.target.closest && e.target.closest('[data-drop]'))) closeMenu(); }, true); window.addEventListener('resize', function () { if (on) size(); });
        obs = new MutationObserver(function () { if (on) { paint(); window.ProjectBrowser.seen(); } }); obs.observe($('bar'), watch);
        bar.style.display = ''; draw(table.tabs.find(function (q) { return q.judged; }).name); }
      return show(!on);
    }
  };
})();
