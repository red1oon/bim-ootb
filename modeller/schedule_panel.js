// SPDX-License-Identifier: MIT
// schedule_panel.js — §SCHEDULE the editable schedule (prompts/SPEC_DESIGNER_PARITY.md §9d — Witness: W-SCHEDULE-EDIT). Read the log after every run.
// A table of the model's doors, windows (placed components with their own mesh: families) and drawn walls: id, class, type, and the sizes the
// Properties panel lists. NO SECOND EDIT PATH: a size cell's Enter calls DesignerParam.commitTyped(fid, '<path>=<value>', ui) — the very call the
// #dim-param field makes on Enter — and the type cell calls DesignerParam.retype([fid], key, ui) — the #dim-retype change handler's call. So a cell
// edit IS the typed edit: the same GEOM_PARAM / GEOM_RETYPE row, the same refusals. Values are read only through DesignerParam (rows / typeOf / typesFor,
// the Properties panel's own source), never from a mesh. Loaded on the first click of #b-schedule (BROWSER_BOOT_WEIGHT rule 4). Log tag §SCHEDULE.
// §14 (prompts/SPEC_REVIT_LENS.md — Witness: W-SCHEDULE-CATEGORY): the same panel shows ONE category; which elements and which columns is schedule_category.js. Its cells are the cells above: one edit path.
(function () {
  'use strict';
  const TAG = '§SCHEDULE';
  // the columns per row kind: [path typed in the field, header]
  const COLS = { component: [['w', 'w'], ['h', 'h']], wall: [['t', 't'], ['h', 'h']] };
  const PATH = { component: { w: 'w', h: 'h' }, wall: { t: 'thickness', h: 'height' } };
  const PAGE = 500;   // rows of one category drawn at once; a button draws the next
  const BOX = 'background:#13151a;color:#c7cdd8;border:1px solid #2c303a;border-radius:4px;font-size:11px', esc = s => String(s == null ? '' : s).replace(/[<&"]/g, c => ({ '<': '&lt;', '&': '&amp;', '"': '&quot;' })[c]);
  const S = {
    ctx: null, el: null, open: false, category: null, shown: PAGE, _t: null,
    init(ctx) { this.ctx = ctx; window.addEventListener('bonsai:refold', () => { if (this.open) this._soon(); }); return this; },
    _soon() { clearTimeout(this._t); this._t = setTimeout(() => this.refresh(), 60); },
    DP() { return window.DesignerParam; },
    // the rows, by rule: GEOM_INSERT of a door / window class with its own real mesh, and every GEOM_WALL — active at the cursor; by class, then id
    list() {
      const DP = this.DP(), ops = DP.liveOps(), out = [];
      for (const o of ops) {
        const P = o.parameters || {};
        let kind = null;
        if (o.op_type === 'GEOM_WALL') kind = 'wall';
        else if (o.op_type === 'GEOM_INSERT' && P.realGeomHash && !P.anchorOnly && (P.ifc_class === 'IfcDoor' || P.ifc_class === 'IfcWindow')) kind = 'component';
        if (!kind) continue;
        const R = DP.rows(o.id, ops) || [], val = {};
        R.forEach(r => { val[r.path] = r; });
        const T = DP.typeOf(o.id, ops), cells = COLS[kind].map(([k]) => { const r = val[PATH[kind][k]]; return { k, path: PATH[kind][k], value: r ? r.value : null, source: r ? r.source : null }; });
        out.push({ fid: o.id, kind, op_type: o.op_type, cls: kind === 'wall' ? (P.ifc_class || 'IfcWall') : P.ifc_class, type: T && !T.missing ? { key: T.key, name: T.name } : null, cells });
      }
      out.sort((a, b) => (a.cls < b.cls ? -1 : a.cls > b.cls ? 1 : a.fid - b.fid));
      return out;
    },
    toggle() { return this.open ? this.close() : this.show(); },
    /** category: its name (ScheduleCategory.categories); none = the doors, windows and drawn walls of the whole building. */
    async show(category) {
      const C = this.ctx; if (C.paramLib) await C.paramLib();
      this.category = category || null; this.shown = PAGE; if (category) await window.ScheduleCategory.load();
      if (!this.el) {
        const d = document.createElement('div'); d.id = 'sched-panel';
        d.style.cssText = 'position:fixed;top:64px;right:14px;z-index:42;max-height:60vh;overflow:auto;min-width:420px;padding:8px 10px;background:rgba(20,22,30,0.95);border:1px solid #2c303a;border-radius:10px;color:#c7cdd8;font:11px system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,0.5)';
        document.body.appendChild(d); this.el = d;
        window.addEventListener('resize', () => { if (this.open) this._place(); });
        d.addEventListener('keydown', (e) => this._key(e));
        d.addEventListener('change', (e) => this._change(e));
        d.addEventListener('click', (e) => { const what = e.target.getAttribute && e.target.getAttribute('data-sch'); if (what === 'close') { this.close(); return; } if (what === 'more') { this.shown += PAGE; this.refresh(); return; }
          const tr = e.target.closest && e.target.closest('tr[data-fid],tr[data-guid]'); if (!tr || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
          if (tr.hasAttribute('data-fid')) { if (C.select) C.select(+tr.getAttribute('data-fid')); } else if (C.look) C.look(tr.getAttribute('data-guid')); });
      }
      this.open = true; this.el.style.display = ''; this._place(); if (C.btn) C.btn.classList.add('on');
      this.refresh(); return { ok: true };
    },
    // never over the toolbar: the Modeller's buttons are a row along the top and a rail down the right edge; the panel sits below the row and to the
    // left of the rail (the row wraps, and starts below the ribbon when that is on) (W-DESIGNER-CHAIN PART=4 found the table over the rail's Schedule and Section buttons: the click meant to close it selected a row)
    _place() {
      const bar = document.getElementById('bar'), W = window.innerWidth; let topRow = 0, railLeft = W;
      if (bar) for (const b of bar.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(b).display === 'none') continue;
        if (r.right < W - 40) topRow = Math.max(topRow, r.bottom); else railLeft = Math.min(railLeft, r.left); }
      const top = Math.round(Math.max(64, topRow + 8, (+document.body.dataset.top || 0) + 8)), right = Math.round(W - railLeft + 8);
      this.el.style.top = top + 'px'; this.el.style.right = right + 'px'; this.el.style.maxHeight = 'calc(100vh - ' + (top + 90) + 'px)';
      console.log(TAG + ' placed top=' + top + ' right=' + right + ' (top row bottom ' + Math.round(topRow) + ', right rail left ' + Math.round(railLeft) + ')');
    },
    close() { this.open = false; if (this.el) this.el.style.display = 'none'; if (this.ctx.btn) this.ctx.btn.classList.remove('on'); console.log(TAG + ' closed'); return { ok: true }; },
    _top(title) { return '<div style="display:flex;align-items:center;font-size:10px;letter-spacing:.14em;color:#5b6473;margin:2px 2px 6px"><span style="flex:1">SCHEDULE · ' + esc(title) + ' · a cell is the same edit as the typed field</span><button data-sch="close" title="Close the schedule" style="background:none;border:0;color:#7d8696;font-size:14px;cursor:pointer">×</button></div>'; },
    _table(heads, rows) { return '<table style="border-collapse:collapse;width:100%"><thead><tr style="color:#7d8696;text-align:left">' + heads.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>'; },
    /** A size that can be typed: {k, path, value, source}. */
    _box(c) { return '<input data-sch="cell" data-k="' + esc(c.k) + '" data-v="' + esc(c.value) + '" value="' + esc(c.value) + '" title="' + esc(c.path + ' · ' + (c.source || '')) + '" style="width:64px;' + BOX + ';padding:2px 4px">'; },
    /** The type of one row, as a choice when it may take another: DesignerParam.typesFor, the #dim-retype list. `none` = the words when it has none. */
    _type(r, ops, kept, none) {
      const key = r.op_type + '|' + (r.op_type === 'GEOM_INSERT' ? r.fid : ''), T = kept[key] || (kept[key] = this.DP().typesFor(r.op_type, ops, [r.fid]));
      return !T.length ? esc(r.type ? r.type.name : none || '—') : '<select data-sch="type" style="' + BOX + ';max-width:150px"><option value="">' + esc(r.type ? r.type.name : none || '(no type)') + '</option>' +
        T.filter(x => !r.type || String(x.key) !== String(r.type.key)).map(x => '<option value="' + esc(x.key) + '">→ ' + esc(x.name) + '</option>').join('') + '</select>';
    },
    refresh() {
      if (!this.open || !this.el || !this.DP()) return null;
      if (this.category) return this._category();
      const ops = this.DP().liveOps(), L = this.list(), kept = {};
      this.el.innerHTML = this._top(L.length + ' ELEMENTS') + this._table(['#', 'class', 'type', 'w / t', 'h'], L.map(r => '<tr data-fid="' + r.fid + '" style="border-top:1px solid #23262e"><td>' + r.fid + '</td><td>' + esc(String(r.cls).replace(/^Ifc/, '')) + '</td><td>' + this._type(r, ops, kept) + '</td>' +
        r.cells.map(c => '<td>' + (c.value == null ? '—' : this._box(c)) + '</td>').join('') + '</tr>'));
      console.log(TAG + ' rows=' + L.length + ' doors=' + L.filter(r => r.cls === 'IfcDoor').length + ' windows=' + L.filter(r => r.cls === 'IfcWindow').length + ' walls=' + L.filter(r => r.kind === 'wall').length);
      return L;
    },
    _category() {
      const SC = window.ScheduleCategory; if (!SC.ready) { SC.load().then(() => this.refresh()); return null; }
      const T = SC.table(this.category, this.shown), ops = this.DP().liveOps(), kept = {}, up = this.el.scrollTop;
      const cell = (r, h) => { const c = r.cells[h]; return h === 'Type' && r.fid != null ? this._type(r, ops, kept, c && c.value) : !c ? '' : c.k ? this._box(c) : esc(c.value); };
      this.el.innerHTML = this._top(T.name.toUpperCase() + ' · ' + T.n) + this._table(T.columns, T.rows.map(r => '<tr ' + (r.fid != null ? 'data-fid="' + r.fid + '"' : 'data-guid="' + esc(r.guid) + '"') + ' style="border-top:1px solid #23262e">' + T.columns.map(h => '<td style="padding-right:8px">' + cell(r, h) + '</td>').join('') + '</tr>')) +
        (T.rows.length < T.n ? '<button data-sch="more" style="' + BOX + ';margin:6px 2px;padding:3px 8px;cursor:pointer">' + (T.n - T.rows.length) + ' more</button>' : '');
      this.el.scrollTop = up; console.log(TAG + ' category=' + T.name + ' rows=' + T.rows.length + ' of ' + T.n + ' columns=' + T.columns.join()); return T.rows;
    },
    // Enter in a size cell = the #dim-param Enter: DesignerParam.commitTyped(fid, '<k>=<value>', ui); Esc puts the old value back
    async _key(e) {
      const t = e.target; if (!t || t.getAttribute('data-sch') !== 'cell') return;
      if (e.key === 'Escape') { t.value = t.getAttribute('data-v'); t.blur(); return; }
      if (e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation();
      const fid = +t.closest('tr').getAttribute('data-fid'), text = t.getAttribute('data-k') + '=' + t.value;
      return this.editCell(fid, text, t);
    },
    async editCell(fid, text, input) {
      const C = this.ctx, DP = this.DP();
      console.log(TAG + ' cell fid=' + fid + ' typed=' + JSON.stringify(text) + ' → DesignerParam.commitTyped (the #dim-param path)');
      const r = await DP.commitTyped(fid, text, { setStat: C.setStat, toast: C.toast, syncHistory: C.syncHistory });
      if (!(r && r.ok) && input) input.value = input.getAttribute('data-v');
      this.refresh(); return r;
    },
    // the type cell = the #dim-retype change: DesignerParam.retype([fid], key, ui)
    async _change(e) {
      const t = e.target; if (!t || t.getAttribute('data-sch') !== 'type' || !t.value) return;
      const fid = +t.closest('tr').getAttribute('data-fid'); return this.retypeCell(fid, t.value);
    },
    async retypeCell(fid, key) {
      const C = this.ctx, DP = this.DP();
      console.log(TAG + ' type fid=' + fid + ' key=' + key + ' → DesignerParam.retype (the #dim-retype path)');
      const r = await DP.retype([fid], key, { setStat: C.setStat, toast: C.toast, syncHistory: C.syncHistory });
      this.refresh(); return r;
    },
  };
  window.SchedulePanel = S;
  console.log(TAG + ' schedule_panel.js loaded');
})();
