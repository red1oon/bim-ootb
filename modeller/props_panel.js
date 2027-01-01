// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// props_panel.js — the Modeller's Properties panel (prompts/DXF2BIM_ARCHITECT_REVIEW.md U1, W-PROPS-PANEL). Read the log after every run.
// Select a part: see what the model knows about it. The content is the IFC writer's own element for that part (Dxf2Ifc.fromEls: class, name, ObjectType, PredefinedType, material
// and the Dxf2Bim_Evidence pset), so the panel shows what the IFC carries, by construction; nothing here reads a drawing or computes a value. The part -> body mapping is the convert's bridge
// (__arcGuidByFid: fid -> 'dxf-' + body guid). rowsFor / render are pure (Node + browser); the DOM half is one fixed panel driven by update(ids, primary). Log tag §PROPS.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PropsPanel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§PROPS';
  // the pset's keys, grouped by prefix in a fixed order; a key no group claims goes to Other (never dropped)
  var GROUPS = [
    { title: 'Source', test: function (k) { return /^(Provenance|Kind|SourceSheet|SourceHandle|SourceLayer|SourceGuid|SizeBasis)$/.test(k); } },
    { title: 'Size (m)', test: function (k) { return /^(Size_.+|Z0|Z1)$/.test(k); } },
    { title: 'Drawing notes', test: function (k) { return /^Note(Source)?_/.test(k); } },
    { title: 'Schedule', test: function (k) { return /^Sched(Source|Basis)?_/.test(k); } }
  ];
  var _cache = { els: null, by: null };
  // the writer's elements for the gate's bodies, keyed by body guid (recomputed only when the bodies array changes)
  function writerElements(els, Dxf2Ifc, ST) {
    if (_cache.els === els && _cache.by) return _cache.by;
    var W = Dxf2Ifc.fromEls(els, ST), by = {};
    els.forEach(function (e, i) { by[e.guid] = { el: e, w: W[i] }; });
    _cache.els = els; _cache.by = by; return by;
  }
  // ctx: { guidByFid (the bridge), R (the gate's run: els, ST), Dxf2Ifc, ifcClassOf(fid) (the op's class, for parts with no body) }
  // §PARAM (prompts/SPEC_DESIGNER_PARITY.md §3): an element with editable dimensions (a drawn wall, a sketched solid) lists each value with its
  // SOURCE — its own row, or the GEOM_PARAM override that set it (ctx.params = Bonsai.params.rows, the one owner). Added to whatever else is shown.
  // §TYPE (SPEC_DESIGNER_PARITY.md §4): an element with a type names it and how many elements share it (ctx.typeOf = Bonsai.types.typeOf, the types' own index)
  function rowsFor(fid, ctx) {
    var m = rowsFor0(fid, ctx), pr = ctx && ctx.params ? ctx.params(fid) : null, ty = ctx && ctx.typeOf ? ctx.typeOf(fid) : null;
    if (pr && pr.length) m.params = pr;
    var lb = ctx && ctx.bearing ? ctx.bearing(fid) : null; if (lb) m.head.push(['Load-bearing', lb]);   // §MARK (structural_mark.js, the one owner)
    var fr = ctx && ctx.familyRules ? ctx.familyRules(fid) : null; if (fr && fr.rules && fr.rules.length) m.rules = fr.rules;   // §2 THE YELLOW LADDER
    if (ty && !ty.missing) m.type = { key: ty.key, name: ty.name, n: ty.n, layers: ty.layers ? ty.layers.map(function (l) { return (l.material || '') + ' ' + (+l.thickness); }).join(' | ') : null };
    return m;
  }
  function rowsFor0(fid, ctx) {
    var g = ctx.guidByFid && ctx.guidByFid[fid], guid = g && /^dxf-/.test(g) ? g.slice(4) : null, R = ctx.R;
    var hit = guid && R && R.els && ctx.Dxf2Ifc ? writerElements(R.els, ctx.Dxf2Ifc, R.ST)[guid] : null;
    if (!hit && ctx.part) return buildingRows(fid, ctx.part);   // U7: an opened building's part — what its DB states
    if (!hit) {
      var cls = (ctx.ifcClassOf && ctx.ifcClassOf(fid)) || null;
      if (ctx.pending) return { fid: fid, guid: g || null, cls: cls, source: 'pending', head: [['IFC class', cls || 'not known'], ['GlobalId / guid', g || 'not known']], groups: [], note: 'reading the building\'s data…' };
      return { fid: fid, guid: g || null, cls: cls, source: 'other', head: [['IFC class', cls || 'not known'], ['GlobalId / guid', g || 'not known']],
        groups: [], note: 'no drawing evidence: this part was not converted from the 2D set' };
    }
    var w = hit.w, p = w.props || {}, keys = ctx.Dxf2Ifc.written(p), used = {}, groups = [];   /* the names the file carries (the writer's own filter) */
    GROUPS.forEach(function (G) {
      var rows = keys.filter(function (k) { return !used[k] && G.test(k); });
      if (G.title === 'Drawing notes') {   // each note beside its source: Note_X then NoteSource_X
        var notes = rows.filter(function (k) { return /^Note_/.test(k); }), out = [];
        notes.forEach(function (k) { out.push(k); var s = 'NoteSource_' + k.slice(5); if (rows.indexOf(s) >= 0) out.push(s); });
        rows.forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); }); rows = out;
      }
      rows.forEach(function (k) { used[k] = 1; });
      if (rows.length) groups.push({ title: G.title, rows: rows.map(function (k) { return [k, String(p[k])]; }) });
    });
    var rest = keys.filter(function (k) { return !used[k]; });
    if (rest.length) groups.push({ title: 'Other', rows: rest.map(function (k) { return [k, String(p[k])]; }) });
    return { fid: fid, guid: guid, cls: w['class'], source: 'drawing',
      head: [['IFC class', w['class']], ['Name', w.name], ['ObjectType (label)', w.objectType || '—'], ['PredefinedType', w.predefined || '—'], ['Material', w.material || '—']],
      groups: groups, pset: 'Dxf2Bim_Evidence' };
  }
  // U7: a part of an opened building, from the building's DB (OpenBuildingDb.partOf): elements_meta + element_type head, one group per Pset_*Common set (occurrence / type stated)
  function buildingRows(fid, P) {
    var m = P.meta, head = [['IFC class', m.ifc_class], ['Name', m.element_name || '—'], ['Storey', m.storey || '—'], ['Material', m.material_name || '—']];
    if (P.type) head.push(['Type', P.type.type_name || '—']);
    head.push(['GlobalId', P.guid]);
    var groups = [], by = {};
    (P.psets || []).forEach(function (r) { var k = r.pset; if (!by[k]) { by[k] = { title: k, rows: [], src: {} }; groups.push(by[k]); } by[k].rows.push([r.name, String(r.value)]); by[k].src[r.source || 'occurrence'] = 1; });
    groups.forEach(function (G) { G.title = G.title + ' (' + Object.keys(G.src).sort().join(' + ') + ')'; delete G.src; });
    var note = P.psets === null ? 'this building\'s database stores no property sets' : !P.psets.length ? 'its IFC states no Pset_*Common set for this part' : null;
    return { fid: fid, guid: P.guid, cls: m.ifc_class, source: 'building', head: head, groups: groups, note: note, intro: 'Its standard property sets, from the building\'s database:' };
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function render(m, nSel) {
    var row = function (r) { return '<div class="pp-r" data-pp-key="' + esc(r[0]) + '"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; };
    var h = '<div class="pp-h"><span>PROPERTIES' + (nSel > 1 ? ' · ' + nSel + ' selected, the last one shown' : '') + '</span><button id="pp-close" title="Close until the selection changes">×</button></div>';
    h += m.head.map(row).join('');
    if (m.type) h += '<div class="pp-r" data-pp-type="' + esc(m.type.key) + '" data-pp-type-n="' + esc(m.type.n) + '"><span>Type</span><b>' + esc(m.type.name) + ' · ' + esc(m.type.n) + ' element' + (m.type.n === 1 ? '' : 's') + ' (edit it: layer1=…, h=… in the type field)</b></div>' +
      (m.type.layers ? '<div class="pp-r" data-pp-key="Layers"><span>Layers</span><b>' + esc(m.type.layers) + '</b></div>' : '');
    if (m.params) h += '<div class="pp-g" data-pp-group="Dimensions">Sizes (change one in the boxes at the bottom left)</div>' + m.params.map(function (r) {
      return '<div class="pp-r" data-pp-param="' + esc(r.path) + '" data-pp-src="' + esc(r.source) + '"><span>' + esc(r.label) + '</span><b>' + esc(r.value) + ' <i style="color:#8a93a0;font-style:normal">· ' + esc(r.source) + '</i></b></div>'; }).join('');
    if (m.rules) h += '<div class="pp-g" data-pp-group="How it resizes">How it resizes (yellow = a guess you can switch)</div>' + m.rules.map(ruleRow).join('');
    if (m.source === 'other' || m.source === 'pending') return h + '<div class="pp-n" data-pp-note>' + esc(m.note) + '</div>';
    if (m.intro) { h += '<div class="pp-n" data-pp-source="' + esc(m.source) + '">' + esc(m.intro) + '</div>'; if (m.note) h += '<div class="pp-n" data-pp-note>' + esc(m.note) + '</div>'; }
    else h += '<div class="pp-n">What its IFC carries (property set ' + esc(m.pset) + '):</div>';
    m.groups.forEach(function (G) { h += '<div class="pp-g" data-pp-group="' + esc(G.title) + '">' + esc(G.title) + '</div>' + G.rows.map(row).join(''); });
    return h;
  }
  // §2.2 (SPEC_PARAMETRIC_FAMILY.md §2.2): one resize rule — the 2D yellow-marker look (dxf_meta_editor.js .dm-defrow / .dm-src.default / .dm-src.user):
  // DEFAULT and CONVENTION yellow (row tint + 'default' chip), CHOSEN blue 'you', SIBLING / IFC / SHAPE the level word in grey; hover = the basis; a switchable
  // rule carries a select of its options (a band 'lo–hi', a count strategy)
  var COUNT_TXT = { pitch: 'keep pitch', fixed: 'fixed number', maxgap: 'max gap (convention)' };
  function optTxt(o) { return Array.isArray(o) ? (+o[0]).toFixed(3) + '–' + (+o[1]).toFixed(3) + ' (' + (o[1] - o[0]).toFixed(3) + ' m)' : (COUNT_TXT[o] || String(o)); }
  function ruleRow(R) {
    var chip = R.level === 'CHOSEN' ? '<span class="dm-src user" data-src="user">you</span>' : R.yellow ? '<span class="dm-src default" data-src="default" title="' + esc(R.level + ': ' + R.basis) + '">' + esc(R.level === 'CONVENTION' ? 'convention' : 'default') + '</span>' : '<span class="dm-src" data-src="' + esc(R.level.toLowerCase()) + '">' + esc(R.level.toLowerCase()) + '</span>';
    var sel = R.path && R.options && R.options.length > 1 ? '<select class="pp-rsel" data-pp-rule="' + esc(R.path) + '">' + R.options.map(function (o) { var v = JSON.stringify(o); return '<option value="' + esc(v) + '"' + (v === JSON.stringify(R.value) ? ' selected' : '') + '>' + esc(optTxt(o)) + '</option>'; }).join('') + '</select>' : '';
    return '<div class="pp-r pp-rule' + (R.yellow ? ' dm-defrow' : '') + '" data-pp-rule-key="' + esc(R.key) + '" data-pp-level="' + esc(R.level) + '" title="' + esc(R.level + ': ' + R.basis) + '"><span>' + esc(R.text) + '</span><b>' + sel + ' ' + chip + '</b></div>';
  }
  function logLine(m) { return TAG + ' fid=' + m.fid + ' guid=' + m.guid + ' source=' + m.source + ' groups=' + m.groups.length + ' rows=' + m.groups.reduce(function (n, G) { return n + G.rows.length; }, 0) +
    (m.params ? ' params=' + m.params.map(function (r) { return r.path + '=' + r.value + '(' + r.source + ')'; }).join(',') : '') + (m.rules ? ' rules=' + m.rules.map(function (r) { return r.key + ':' + r.level; }).join(',') : '') + (m.type ? ' type=' + m.type.key + '(' + m.type.name + ',n=' + m.type.n + ')' : ''); }

  // ---- browser only below ----
  var panel = null, closedFor = null, shownFor = null, KEY = 'dagevu_modeller_props', off = false;   // off: the person's own switch (SPEC_REVIT_LENS.md §10.1), kept on this machine; the content is still made, only not shown
  try { off = localStorage.getItem(KEY) === '0'; } catch (e) { /* a private window, or Node: shown */ }
  /** The switch: hide the panel, or show it (also when its × closed it for this selection). @returns {boolean} on */
  function toggle() {
    var hid = panel && shownFor != null && panel.style.display === 'none'; off = !off && !hid; closedFor = null; try { localStorage.setItem(KEY, off ? '0' : '1'); } catch (e) { /* as above */ }
    if (panel && shownFor != null) { panel.style.display = off ? 'none' : 'block'; if (!off) place(panel); }
    console.log(TAG + ' switch=' + (off ? 'off' : 'on') + ' fid=' + shownFor); if (btn) btn.classList.toggle('on', !off); return !off;
  }
  var btn = typeof document !== 'undefined' && document.getElementById ? document.getElementById('b-props') : null; if (btn) { btn.classList.toggle('on', !off); btn.onclick = toggle; }   // its button stands in the page before this file
  function ensure() {
    if (panel) return panel;
    var st = document.createElement('style');
    st.textContent = '#pp-panel{position:fixed;top:60px;right:70px;width:300px;max-height:calc(100vh - 190px);overflow:auto;z-index:30;background:#1b1d23;border:1px solid #2c303a;border-radius:10px;' +
      'color:#c7cdd8;font:12px system-ui,sans-serif;padding:8px 10px;box-shadow:0 8px 30px rgba(0,0,0,.45);display:none}' +
      '#pp-panel .pp-h{display:flex;justify-content:space-between;align-items:center;font-size:10px;letter-spacing:.14em;color:#5b6473;margin-bottom:6px}' +
      '#pp-panel .pp-h button{background:none;border:0;color:#8a93a0;font-size:16px;cursor:pointer;padding:0 2px}' +
      '#pp-panel .pp-r{display:flex;gap:8px;justify-content:space-between;padding:2px 0;border-bottom:1px solid #23262e}#pp-panel .pp-r span{color:#8a93a0;flex:0 0 auto;max-width:48%;overflow-wrap:anywhere}' +
      '#pp-panel .pp-r b{font-weight:500;color:#e6e9ef;text-align:right;overflow-wrap:anywhere}#pp-panel .pp-g{margin:8px 0 2px;color:#9fb4c8;font-size:11px}#pp-panel .pp-n{margin:8px 0 2px;color:#8a93a0}' +
      // §2.2 the 2D yellow-marker look, the same classes and colours as dxf_meta_editor.js (.dm-defrow, .dm-src.default, .dm-src.user)
      '#pp-panel .dm-defrow{background:rgba(245,217,10,.16);border-radius:6px}#pp-panel .dm-src{font-size:9px;color:#5b6473;white-space:nowrap;margin-left:4px}#pp-panel .dm-src.user{color:#8ec5ff}' +
      '#pp-panel .dm-src.default{background:#f5d90a;color:#1a1a1a;border-radius:3px;padding:0 4px}#pp-panel .pp-rsel{background:#13151a;border:1px solid #2c303a;border-radius:4px;color:#c7cdd8;font-size:10px;max-width:130px}';
    document.head.appendChild(st);
    panel = document.createElement('div'); panel.id = 'pp-panel'; document.body.appendChild(panel); return panel;
  }
  // U1 (runner find: W-SHED-WALL-EDIT E1a could not click #b-move): the panel never covers a toolbar control or a left-side panel. It sits left of the right-hand rail (right: 70px,
  // the side panels' convention), below every visible #bar control in its column, and narrows (to 220 px) so it clears the outliner / 2D / meta-editor panels; with less room than that (a 1024 px screen with the meta editor open) it opens on top of them.
  function visible(b) { var cs = getComputedStyle(b); return cs.display !== 'none' && cs.visibility !== 'hidden' && b.getClientRects().length > 0; }   /* offsetParent is null for fixed controls */
  function place(P) {
    var W = window.innerWidth, H = window.innerHeight, leftLim = 0;
    ['bonsai-outliner', 'dxf-panel', 'dm-panel', 'ins-panel'].forEach(function (id) { var e = document.getElementById(id); if (e && visible(e)) { var q = e.getBoundingClientRect(); if (q.top < H / 2) leftLim = Math.max(leftLim, Math.ceil(q.right) + 8); } });
    var room = W - 70 - leftLim, width = Math.max(220, Math.min(300, room)); P.style.width = width + 'px';
    P.style.zIndex = room < 220 ? '32' : '30'; P.setAttribute('data-pp-overlay', room < 220 ? '1' : '0');   /* no room beside the open panels: on top of them (x closes it), still clear of the toolbar */
    var x0 = W - 70 - width, x1 = W - 70, top = 60;
    Array.prototype.forEach.call(document.querySelectorAll('#bar button, #bar input, #bar select, #bar label'), function (b) {
      if (!visible(b)) return; var q = b.getBoundingClientRect(); if (!q.width || !q.height) return;
      if (q.right > x0 && q.left < x1 && q.top < H / 2) top = Math.max(top, Math.ceil(q.bottom) + 8); });
    P.style.top = top + 'px'; P.style.maxHeight = 'calc(100vh - ' + (top + 130) + 'px)';
  }
  if (typeof window !== 'undefined') window.addEventListener('resize', function () { if (panel && panel.style.display === 'block') place(panel); });
  // ids: the selection; primary: the part shown. Called by the Modeller's setSelectionIds (its one owner of the selection).
  function update(ids, primary, ctx) {
    var P = ensure(), key = (ids || []).join(',') + '|' + primary; shownFor = primary == null ? null : primary;
    if (primary == null) { P.style.display = 'none'; closedFor = null; return null; }
    if (closedFor === key) return null;
    closedFor = null;
    var m = rowsFor(primary, ctx);
    P.innerHTML = render(m, (ids || []).length); P.style.display = off ? 'none' : 'block'; if (!off) place(P);
    P.querySelector('#pp-close').onclick = function () { closedFor = key; P.style.display = 'none'; console.log(TAG + ' closed fid=' + primary); };
    Array.prototype.forEach.call(P.querySelectorAll('select[data-pp-rule]'), function (sel) { sel.onchange = function () { if (ctx && ctx.switchRule) ctx.switchRule(primary, sel.getAttribute('data-pp-rule'), JSON.parse(sel.value)); }; });   // §2.2 a switch = one row
    console.log(logLine(m));
    return m;
  }
  return { rowsFor: rowsFor, buildingRows: buildingRows, render: render, update: update, toggle: toggle, get on() { return !off; }, logLine: logLine, GROUPS: GROUPS };
});
