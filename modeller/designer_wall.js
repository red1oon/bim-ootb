// SPDX-License-Identifier: MIT
// designer_wall.js — §WALL the Wall tool (prompts/SPEC_DESIGNER_PARITY.md §1 GEOM_WALL — Witness: W-WALL-DRAW), and on the SAME clicks, snapping,
// typed values and preview the Slab and Roof tools (§2 GEOM_SLAB / GEOM_ROOF — Witness: W-CLASSED-OPS): one drawing module, never a second one.
// Read the log after every run.
// Loaded on the first click of the Wall, Slab or Roof button (modeller.html, BROWSER_BOOT_WEIGHT rule 4; loader copied from bay_add.js's). The page
// hands it its own context (camera, canvas, setStat, syncHistory, audio cue, selection clear) once, at the first toggle; nothing here runs at page open.
// WALL: pick a mode (Line, Polyline, Rectangle, Arc), type a thickness and a height (or a wall type; with no type and no typed value the click is
// refused, never a guessed number), click on the work plane.
// §LEVEL (prompts/SPEC_LEVELS_JOINS.md §1 — Witness: W-LEVELS): the work plane is the ACTIVE LEVEL (#dim-level: no level = z 0, nothing recorded;
// a level of this model; a storey of the opened model — its GEOM_LEVEL row is written with the first element drawn on it; "+ new level…" =
// one typed row). Every drawn row records `level` and stands at its height; a wall's top can be "up to" a level (#dim-wall-top). #dim-level-set
// edits the chosen level (z= / name=): ONE GEOM_LEVEL_SET row — what stands on it moves with it (level_geom.js, bonsai_kernel.js _rideExpand).
//   Line       2 clicks → 1 wall.
//   Polyline   each click adds a wall; Enter ends the chain; a click on the first point closes it (mitred all round).
//   Rectangle  2 opposite corners → 4 walls, mitred.
//   Arc        centre, start, end (the sketch arc's click order) → 1 curved wall (an annular sector).
// SLAB (kind button: Floor / Ceiling / Flat roof — one row type, the class is a field) and ROOF (pitched): a boundary by
//   Outline    click the corners; a click on the first corner closes it (Enter on an open outline is refused boundary-open);
//   Rectangle  2 opposite corners;
//   Pick walls click a wall of a closed, drawn chain: the boundary is its inner face line (floor, ceiling) or its outer face line (flat roof,
//              roof) — read from the walls (roof_geom.js wallChainRing), nothing written to them.
//   Floor: top at the level (z = 0). Ceiling / flat roof: underside at the typed height above the level. Roof: the typed eaves height, pitch,
//   overhang; once the outline closes each edge is a slope — a click on an edge makes it a gable (click again: slope), Enter places the roof.
// COLUMN (§2d — Witness: W-COLUMN-BEAM): a section (a palette / model type, or typed: 0.3x0.5, 0.4, d0.4), then a click where it stands; R turns the next one 90 degrees.
//   Its top: the chosen level, else the typed h, else the next level above the chosen one (no level chosen: a height is typed).
// BEAM (§2d): a section the same way, then its two ends (a click by a column takes its centre); its top = the level + the typed offset.
// STAIR (prompts/SPEC_STAIRS.md — Witness: W-STAIR): a type of this model, or typed (0.2x0.25: highest riser x tread; 0.2x0.25x0.9: + width), or the table's values; then the foot and
//   the direction. It rises from the active level to the next level above; its length follows from the count of steps.
// Typed length + angle (#dim-wall-len / #dim-wall-ang, Enter): the next point at that distance and direction (degrees from +x) from the last one.
// One gesture = ONE commitGesture group (one Ctrl+Z). wall_geom.js / roof_geom.js own every number; a refusal is logged §WALL-REFUSE /
// §SLAB-REFUSE / §ROOF-REFUSE and nothing is written.
// §TYPE (prompts/SPEC_DESIGNER_PARITY.md §4 — Witness: W-TYPE-EDIT): #dim-wall-type picks what is drawn WITH (walls, and since SPEC_PALETTE_LIBRARY.md §6a slabs, ceilings and roofs):
//   "no type"   the typed t and h go on each row (as before);
//   a type      each row carries `typeRef` and no thickness (the type's, Σ layers when it has layers); the height is the type's default — a row
//               states h only when the type has none — so an "Edit type" later moves every wall that follows it;
//   "new type…" the typed name + t (or layers "0.1, 0.05, 0.1" / "brick:0.1, …") + h (its default height) make a GEOM_TYPE row
//               {source:{typed:true}} written in the SAME gesture as its first walls (one Ctrl+Z removes both: no orphan type row). Its key = its row id.
// The type values come from designer_param.js (the one owner, Bonsai.params / Bonsai.types), loaded with the tool.
(function () {
  'use strict';
  const TAG = '§WALL';   // the Wall tool's own lines (§TYPE rows are wall types)
  const TAGS = { wall: '§WALL', slab: '§SLAB', roof: '§ROOF', column: '§COLUMN', beam: '§BEAM', stair: '§STAIR' };
  const MODES = { wall: ['line', 'polyline', 'rect', 'arc'], slab: ['polygon', 'rect', 'pick'], roof: ['polygon', 'rect', 'pick'], column: ['point'], beam: ['line'], stair: ['line'] };
  const LABEL = { line: 'Line', polyline: 'Polyline', rect: 'Rectangle', arc: 'Arc', polygon: 'Outline', pick: 'Pick walls', point: 'Point' };
  const KINDS = ['floor', 'ceiling', 'flatroof', 'room'], KLABEL = { floor: 'Floor', ceiling: 'Ceiling', flatroof: 'Flat roof', room: 'Room' };   // §ROOM (§9b): a room is the 4th kind
  const W = {
    active: false, tool: 'wall', mode: 'line', kind: 'floor', bearing: false, pts: [], edges: null, ctx: null, _ui: null, _grp: null, _modeOf: { wall: 'line', slab: 'rect', roof: 'rect', column: 'point', beam: 'line', stair: 'line' }, rot: 0,
    get WG() { return window.WallGeom; },
    get RG() { return window.RoofGeom; },
    get TAG() { return TAGS[this.tool]; },

    _mkUi() {
      if (this._ui) return this._ui;
      const bar = document.getElementById('bar'), row = document.getElementById('dim-row'), after = document.getElementById('b-wall');
      const css = 'pointer-events:auto;width:58px;box-sizing:border-box;background:#13151a;border:1px solid #2c303a;border-radius:5px;color:#c7cdd8;padding:5px;font-size:11px;outline:none';
      const inp = (id, ph, title) => { const e = document.createElement('input'); e.id = id; e.type = 'number'; e.step = '0.05'; e.placeholder = ph; e.title = title; e.style.cssText = css; e.style.display = 'none'; row.appendChild(e); return e; };
      const btn = (id, title, onclick) => { const b = document.createElement('button'); b.id = id; b.title = title; b.dataset.group = 'build'; b.dataset.ctx = '1';
        b.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18"/></svg><span></span>';
        b.style.display = 'none'; b.onclick = onclick; return b; };
      const mode = btn('b-wallmode', 'Shape: Line, Polyline, Rectangle or Arc for a wall; Outline, Rectangle or Pick walls for a slab or roof (click to change)', () => this.cycleMode());
      const kind = btn('b-slabkind', 'Slab kind: Floor (top at the level), Ceiling or Flat roof (underside at the typed height) — click to change', () => this.cycleKind());
      const anchor = document.getElementById('b-roof') || after;
      if (anchor && anchor.parentNode === bar) { anchor.insertAdjacentElement('afterend', mode); mode.insertAdjacentElement('afterend', kind); } else { bar.appendChild(mode); bar.appendChild(kind); }
      const t = inp('dim-wall-t', 't m', 'Wall thickness (m): typed, there is no wall type yet');
      const h = inp('dim-wall-h', 'h m', 'Wall height (m): typed');
      const st = inp('dim-slab-t', 't m', 'Slab thickness (m): typed, or from a type');
      const so = inp('dim-slab-off', 'h↑ m', 'Ceiling / flat roof: height of its underside above the level (m)');
      const rt = inp('dim-roof-t', 't m', 'Roof thickness (m), measured square to the slope');
      const rp = inp('dim-roof-pitch', '∠ pitch°', 'Roof pitch (degrees, 0 < pitch ≤ 75)'); rp.step = '1';
      const ro = inp('dim-roof-oh', 'over m', 'Roof overhang beyond the outline (m; empty = none)');
      const rz = inp('dim-roof-z', 'eaves m', 'Height of the roof top at the outline above the level (m; empty = at the level)');
      const cs = document.createElement('input'); cs.id = 'dim-col-sec'; cs.type = 'text'; cs.placeholder = '0.3x0.5'; cs.title = 'Section of the column or beam (m, width x depth): 0.3x0.5, 0.4 (square) or d0.4 (round); or pick one from the list'; cs.style.cssText = css.replace('width:58px', 'width:78px'); cs.style.display = 'none'; row.appendChild(cs);
      // §TYPE: what the walls are drawn with (a type of this model, a new type, or none) — the Wall tool only
      const ty = document.createElement('select'); ty.id = 'dim-wall-type'; ty.title = 'Draw with a type of this model or the palette (everything of a type follows an Edit type), a new type, or no type (the typed values)';
      ty.style.cssText = css.replace('width:58px', 'width:118px'); ty.style.display = 'none'; row.appendChild(ty);
      const txt = (id, ph, title, w) => { const e = document.createElement('input'); e.id = id; e.type = 'text'; e.placeholder = ph; e.title = title; e.style.cssText = css.replace('width:58px', 'width:' + w + 'px'); e.style.display = 'none'; row.appendChild(e); return e; };
      const tname = txt('dim-wall-tname', 'type name', 'Name of the new type', 90);
      const tlay = txt('dim-wall-layers', 'layers 0.1,0.05', 'Its layers, outside to inside (m): 0.1, 0.05, 0.1 or brick:0.1, insulation:0.05 — empty = one thickness (t)', 110);
      ty.addEventListener('change', () => { this._paintType(); console.log(TAG + ' type=' + (ty.value || 'none')); });
      // §LEVEL: the active level (the work plane), a new level's name + height, the chosen level's edit, and a wall's top
      const lv = document.createElement('select'); lv.id = 'dim-level'; lv.title = 'Level: the work plane every click lands on, recorded on what you draw (no level = z 0); + new level… types one';
      lv.style.cssText = css.replace('width:58px', 'width:132px'); lv.style.display = 'none'; row.insertBefore(lv, row.firstChild);
      const lname = txt('dim-level-name', 'level name', 'Name of the new level', 84);
      const lz = inp('dim-level-z', 'z m', 'Height of the new level (m, the model\'s frame): Enter writes it');
      const lset = txt('dim-level-set', 'z= / name=', 'Edit the chosen level: z=7.2 moves it and everything on it (one change, one undo); name=… renames it', 84);
      const top = document.createElement('select'); top.id = 'dim-wall-top'; top.title = 'Wall top: its height h, or up to a level (the height follows that level)';
      top.style.cssText = css.replace('width:58px', 'width:112px'); top.style.display = 'none'; row.appendChild(top);
      lv.addEventListener('mousedown', () => this._fillLevels());
      window.addEventListener('bonsai:oplog', () => this._dropGone());
      lv.addEventListener('change', () => { this._paintLevel(); const a = this._activeLevel(); console.log(TAG + ' level active=' + (lv.value || 'none') + ' z=' + (a ? a.z : 0) + (a && a.name ? ' name=' + JSON.stringify(a.name) : '')); this._preview(); });
      top.addEventListener('change', () => { console.log(TAG + ' top=' + (top.value || 'height')); this._paintType(); });
      const newLevel = (e) => { if (e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); this.newLevel(lname.value, lz.value); };
      lname.addEventListener('keydown', newLevel); lz.addEventListener('keydown', newLevel);
      lset.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); this.setLevel(lv.value, lset.value); });
      const len = inp('dim-wall-len', 'len m', 'Typed length (m) of the next wall / edge from the last point (Enter, with the angle)');
      const ang = inp('dim-wall-ang', '∠°', 'Typed direction (degrees from +x) of the next wall / edge (Enter)');
      const typedNext = (e) => { if (e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); this.typedPoint(parseFloat(len.value), parseFloat(ang.value)); };
      len.addEventListener('keydown', typedNext); ang.addEventListener('keydown', typedNext);
      this._ui = { mode, kind, t, h, st, so, rt, rp, ro, rz, cs, len, ang, ty, tname, tlay, lv, lname, lz, lset, top };
      // the page's canvas: capture phase, so a click is not also a pick-select / an orbit start (shift-drag still orbits)
      const cv = this.ctx.canvas;
      cv.addEventListener('pointerdown', (e) => { if (!this.active || e.button !== 0 || e.shiftKey) return; e.stopImmediatePropagation(); e.preventDefault(); this.clickAt(e.clientX, e.clientY); }, true);
      // the shipped floating dimension (modeller.html dimLabelShow, §V7): the length of the wall / edge the next click would make
      // §1b WALL-SNAP: the hover shows where a click would land (Move's marker on a wall corner / face); the floating dimension once a point exists
      cv.addEventListener('pointermove', (e) => { if (!this.active || this.edges || e.buttons || (this.tool !== 'wall' && this.mode === 'pick')) return; const p = this._ground(e.clientX, e.clientY); this._marker(); if (!p || !this.pts.length) return; this._floatDim(p); if (this.tool === 'stair') this._stairGhost(p); });
      window.addEventListener('keydown', (e) => {
        if (!this.active || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
        if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); this.finish(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (this.pts.length || this.edges) { this.pts = []; this.edges = null; this._preview(); this._say(this.tool + ': cleared (nothing committed)'); } else this.toggle(false); }
        else if (this.tool === 'column' && /^r$/i.test(e.key) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); this.rot = (this.rot + 90) % 360; console.log('§COLUMN turn rot=' + this.rot); this._say('column: turned ' + this.rot + '°'); }
        else if (e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); if (!this.edges) { this.pts.pop(); this._preview(); this._say(this.tool + ': ' + this.pts.length + ' point(s)'); } }
      }, true);
      return this._ui;
    },
    _say(s) { if (this.ctx && this.ctx.setStat) this.ctx.setStat(s); },
    _floatDim(p) {
      const C = this.ctx, last = this.pts[this.pts.length - 1]; if (!C.dimLabelShow) return;
      let txt;
      if (this.mode === 'arc') txt = this.pts.length === 1 ? 'r ' + Math.hypot(p[0] - last[0], p[1] - last[1]).toFixed(2) + ' m' : '∠ ' + (this.WG.sweep(Math.atan2(this.pts[1][1] - this.pts[0][1], this.pts[1][0] - this.pts[0][0]), Math.atan2(p[1] - this.pts[0][1], p[0] - this.pts[0][0])) * 180 / Math.PI).toFixed(1) + '°';
      else if (this.mode === 'rect') txt = Math.abs(p[0] - last[0]).toFixed(2) + ' × ' + Math.abs(p[1] - last[1]).toFixed(2) + ' m';
      else txt = Math.hypot(p[0] - last[0], p[1] - last[1]).toFixed(2) + ' m';
      C.dimLabelShow(txt, new C.THREE.Vector3(p[0], p[1], this._planeZ()));
    },
    _paintMode() { const u = this._ui; if (!u) return; u.mode.querySelector('span').textContent = LABEL[this.mode]; u.kind.querySelector('span').textContent = KLABEL[this.kind]; },
    // §TYPE: the type list (this model's types, from the one owner) and which fields the choice needs. §P1 (SPEC_PALETTE_LIBRARY.md §6a — Witness: W-SLAB-TYPE):
    // one list for the three tools, holding the class being drawn (null = it takes no type: a room)
    _typeCls() { return this.tool === 'wall' ? 'IfcWallType' : this.tool === 'roof' ? 'IfcRoofType' : this.tool === 'column' ? 'IfcColumnType' : this.tool === 'beam' ? 'IfcBeamType' : this.tool === 'stair' ? 'IfcStairType' : { floor: 'IfcSlabType', flatroof: 'IfcSlabType', ceiling: 'IfcCoveringType' }[this.kind] || null; },
    _types() { const DP = window.DesignerParam, c = this._typeCls(); return DP && c ? DP.typesFor({ wall: 'GEOM_WALL', slab: 'GEOM_SLAB', roof: 'GEOM_ROOF', column: 'GEOM_COLUMN', beam: 'GEOM_BEAM', stair: 'GEOM_STAIR' }[this.tool]).filter(T => T.cls === c) : []; },
    _fillTypes() {
      const u = this._ui; if (!u) return; const cur = u.ty.value, L = this._types();
      // §PALETTE (SPEC_DESIGNER_PARITY.md §5): the palette's types not yet used in this model (value 'pal:<key>'; the first element drawn with one writes its GEOM_TYPE)
      const PL = this._palTypes(), esc = (x) => String(x).replace(/[<&"]/g, '');
      if (this.tool === 'stair') {   // a type of this model, else what is typed, else the table's values
        u.ty.innerHTML = '<option value="">typed, or the table</option>' + L.map(T => '<option value="' + T.key + '">' + esc(T.name) + '</option>').join('');
        u.ty.value = Array.from(u.ty.options).some(o => o.value === cur) ? cur : ''; this._paintType(); return;
      }
      if (this.tool === 'column' || this.tool === 'beam') {   // a section each: no thickness, and a new one is typed in its own field
        u.ty.innerHTML = '<option value="">typed section</option>' + L.map(T => '<option value="' + T.key + '">' + esc(T.name) + '</option>').join('') + PL.map(e => '<option value="pal:' + e.key + '">◆ ' + esc(e.name) + ' · palette</option>').join('');
        u.ty.value = Array.from(u.ty.options).some(o => o.value === cur) ? cur : ''; this._paintType(); return;
      }
      u.ty.innerHTML = '<option value="">no type (' + (this.tool === 'wall' ? 't, h' : 't') + ')</option>' + L.map(T => '<option value="' + T.key + '">' + String(T.name).replace(/[<&"]/g, '') + ' · ' + (+T.thickness).toFixed(3) + (T.layers ? ' (' + T.layers.length + ' layers)' : '') + '</option>').join('') +
        PL.map(e => '<option value="pal:' + e.key + '">◆ ' + String(e.name).replace(/[<&"]/g, '') + ' · ' + (e.params.thickness ? (+e.params.thickness).toFixed(3) + ' (' + e.params.layers.length + ' layers)' : 'type t') + ' · palette</option>').join('') + '<option value="new">+ new type…</option>';
      u.ty.value = Array.from(u.ty.options).some(o => o.value === cur) ? cur : '';
      this._paintType();
    },
    _paintType() {
      const u = this._ui; if (!u || !this.active) return; const v = u.ty.value, wall = this.tool === 'wall', E = this._palEntry(v), T = v && v !== 'new' && !E ? this._types().find(x => String(x.key) === v) : null;
      u.tname.style.display = u.tlay.style.display = v === 'new' ? '' : 'none';
      u[{ wall: 't', slab: 'st', roof: 'rt', column: 'cs', beam: 'cs', stair: 'cs' }[this.tool]].style.display = T || (E && (E.params.thickness > 0 || E.params.section)) ? 'none' : '';
      if (this.tool === 'column') u.h.style.display = u.top && u.top.value ? 'none' : '';
      if (wall) u.h.style.display = (T && T.height > 0) || (E && E.params.height > 0) || (u.top && u.top.value) ? 'none' : '';   // §LEVEL: a wall up to a level takes no h
    },
    // §PALETTE: the palette's entries of the class being drawn that this model has not used yet (a used one is a model type above), and one entry by its option value
    _palTypes() { const P = window.DesignerPalette; if (!P || !window.DesignerParam) return []; const c = this._typeCls(); return c ? P.cached(c).concat(P.library ? P.library(c) : []).filter(e => P.modelTypeOf(e.key) == null) : []; },
    _palEntry(v) { return v && String(v).indexOf('pal:') === 0 && window.DesignerPalette ? window.DesignerPalette.get(String(v).slice(4)) : null; },
    // the Palette panel's "draw with this type": its tool on (the page), that type chosen (the model's own type row once it has been used)
    async usePaletteType(key) {
      const P = window.DesignerPalette; if (!P) return false;
      if (window.Bonsai && window.Bonsai.paramLib) await window.Bonsai.paramLib();
      await P.ready(); this._fillTypes();
      const mk = P.modelTypeOf(key), want = mk != null ? String(mk) : 'pal:' + key;
      if (!this._ui || !Array.from(this._ui.ty.options).some(o => o.value === want)) { console.log(TAG + ' palette type ' + key + ' not offered'); return false; }
      this._ui.ty.value = want; this._paintType();
      console.log(TAG + ' type=' + want + ' (from the palette)');
      this._say(this.tool + ': drawing with ' + (P.get(key) || {}).name + ' — ' + this._hint());
      return true;
    },
    cycleMode(m) {
      const L = MODES[this.tool];
      this.mode = m && L.includes(m) ? m : L[(L.indexOf(this.mode) + 1) % L.length];
      this._modeOf[this.tool] = this.mode;
      this.pts = []; this.edges = null; this._preview(); this._paintMode();
      console.log(this.TAG + ' mode=' + this.mode);
      this._say(this.tool + ': ' + LABEL[this.mode] + ' — ' + this._hint());
      return this.mode;
    },
    cycleKind(k) {   // §SLAB: Floor → Ceiling → Flat roof → Room (the class is a field of the one GEOM_SLAB row type)
      this.kind = k && KINDS.includes(k) ? k : KINDS[(KINDS.indexOf(this.kind) + 1) % KINDS.length];
      if (this._ui && this._ui.st) { const room = this.kind === 'room'; this._ui.st.placeholder = room ? 'h m' : 't m'; this._ui.st.title = room ? 'Room height (m): typed, or with Pick walls the lowest picked wall\'s height' : 'Slab thickness (m): typed, or from a type'; }
      this.pts = []; this.edges = null; this._preview(); this._paintMode(); this._show(); if (this._ui) this._fillTypes();   // §P1: a ceiling takes covering types, a floor slab types
      console.log('§SLAB kind=' + this.kind);
      this._say('slab: ' + KLABEL[this.kind] + ' — ' + this._hint());
      return this.kind;
    },
    _hint() {
      if (this.edges) return 'click an edge to make it a gable (again: slope), Enter places the roof';
      return { line: 'click the start, then the end', polyline: 'click points; Enter ends, a click on the first point closes', rect: 'click two opposite corners',
        arc: 'click the centre, the start, then the end direction', polygon: 'click the corners; a click on the first corner closes the outline',
        pick: 'click a wall of a closed drawn chain', point: 'click where the column stands (R turns it)' }[this.mode];
    },
    _show() {   // the typed fields of the active tool only
      const u = this._ui, on = this.active, T = this.tool;
      const vis = { mode: on, kind: on && T === 'slab', t: on && T === 'wall', h: on && (T === 'wall' || T === 'column'), cs: on && (T === 'column' || T === 'beam' || T === 'stair'), st: on && T === 'slab', so: on && (T === 'beam' || T === 'slab' && this.kind !== 'floor' && this.kind !== 'room'),
        rt: on && T === 'roof', rp: on && T === 'roof', ro: on && T === 'roof', rz: on && T === 'roof', len: on && T !== 'column', ang: on && T !== 'column', ty: on && !!this._typeCls(), tname: false, tlay: false,
        lv: on, lname: false, lz: false, lset: false, top: on && (T === 'wall' || T === 'column') };
      u.so.title = T === 'beam' ? 'Beam: height of its top above the level (m; empty = at the level, below it: -0.15)' : 'Ceiling / flat roof: height of its underside above the level (m)';
      u.cs.placeholder = T === 'stair' ? '0.2x0.25' : '0.3x0.5'; u.cs.title = T === 'stair' ? 'Stair (m): highest riser x tread, or with the width: 0.2x0.25x0.9; empty = the values of the defaults table' : 'Section of the column or beam (m, width x depth): 0.3x0.5, 0.4 (square) or d0.4 (round); or pick one from the list';
      Object.keys(vis).forEach(k => { u[k].style.display = vis[k] ? '' : 'none'; });
      if (on) this._paintLevel();
      if (window.StructuralMark) window.StructuralMark.paint();   // §MARK: the tick "Load-bearing" of what is drawn next
      if (on && this._typeCls()) this._paintType();   // §TYPE: a chosen type hides t (and h when it has a default); "new type…" shows its name + layers
    },

    // toggle(on, ctx, tool): ctx (first call) = { canvas, camera, scene, THREE, setStat, syncHistory, audioCue, clearSelection, applyCursor, btn, btns }.
    // tool = 'wall' | 'slab' | 'roof' | 'column' | 'beam' (default 'wall'): a click on another tool's button while active switches to it; on its own button turns it off.
    toggle(on, ctx, tool) {
      if (ctx) this.ctx = Object.assign(this.ctx || {}, ctx);
      this._mkUi();
      tool = TAGS[tool] ? tool : this.tool;
      if (on == null && this.active && tool !== this.tool) on = true;
      else on = on == null ? !this.active : !!on;
      if (tool !== this.tool) { this._modeOf[this.tool] = this.mode; this.tool = tool; this.mode = this._modeOf[tool]; this._ui.ty.value = ''; }   // a wall type is not a slab type
      this.active = on; this.bearing = false;   // §MARK: every start of a tool begins unmarked; the tick or the ribbon's structural command sets it
      const B = this.ctx.btns || { wall: this.ctx.btn };
      Object.keys(B).forEach(k => { if (B[k]) B[k].classList.toggle('on', this.active && k === this.tool); });
      this.pts = []; this.edges = null; this._preview(); this._show();
      this._lastSnap = null; if (this.active && this.WG && this.WG.planHull) this._snapIndex(); else if (this.ctx.clearSnapMarker) this.ctx.clearSnapMarker();   // §1b WALL-SNAP
      // §PALETTE: the type list also shows the palette's types (designer_palette.js comes with the tool: one designer group, first use)
      if (this.active && window.Bonsai && window.Bonsai.paramLib) Promise.all([window.Bonsai.paramLib(), window.Bonsai.paletteLib ? window.Bonsai.paletteLib().then(P => P.ready()) : null])
        .then(() => this._fillTypes()).catch(e => console.warn(TAG + ' types not loaded: ' + (e && e.message || e)));
      if (this.active) { this._fillLevels(); if (this.ctx.clearSelection) this.ctx.clearSelection(); this._paintMode(); this._say(this.tool + ': ' + LABEL[this.mode] + ' — ' + this._hint() + ' (type the values first)'); }
      else this._say(this.tool + ' tool off');
      if (this.ctx.applyCursor) this.ctx.applyCursor();
      console.log(this.TAG + ' tool ' + (this.active ? 'on' : 'off') + ' mode=' + this.mode + (this.tool === 'slab' ? ' kind=' + this.kind : ''));
      return this.active;
    },
    _num(e) { const v = parseFloat(e.value); return isFinite(v) ? v : undefined; },
    // the values the gesture draws with: typed (no type), a type's (+ a typed h when it has no default), or a new type's (its own row, written with the walls)
    _opts() {
      const o = this._opts0();
      const lv = this._levelOpts(o); if (lv) return Object.assign(o, { typeErr: lv });   // §LEVEL: base on the active level, top up to a level
      return o;
    },
    _opts0() {
      const u = this._ui, t = parseFloat(u.t.value), h = parseFloat(u.h.value), o = { thickness: t > 0 ? t : undefined, height: h > 0 ? h : undefined, justify: 'centre', baseZ: this._planeZ() };
      return this._typeOpts(o);
    },
    // o {thickness, height} (typed) + the chosen type's values: {typeKey | newType (its row, written with the element) | typeErr}
    _typeOpts(o) {
      const u = this._ui, cls = this._typeCls(), v = cls && u.ty ? u.ty.value : '', DP = window.DesignerParam;
      if (!v || !DP) return o;
      const E = this._palEntry(v);
      if (E) {   // §PALETTE: a palette type, first use in this model → its GEOM_TYPE row, written with what is drawn (one gesture)
        const mk = window.DesignerPalette.modelTypeOf(E.key);
        if (mk != null) { const T = DP.typeEffective(mk); return Object.assign(o, { thickness: T.params.thickness, height: T.params.height > 0 ? T.params.height : o.height, typeKey: T.key, typeHasHeight: T.params.height > 0, typeName: T.name }); }
        const n = window.DesignerPalette.typeRow(E, { thickness: o.thickness, height: o.height });
        if (!n.ok) return Object.assign(o, { typeErr: n });
        return Object.assign(o, { thickness: n.row.params.layers ? DP.sumLayers(n.row.params.layers) : n.row.params.thickness, height: n.row.params.height > 0 ? n.row.params.height : o.height, newType: n.row });
      }
      if (v === 'new') {
        const L = DP.parseLayers(u.tlay.value), n = DP.newTypeRow({ cls, name: u.tname.value, layers: L, thickness: o.thickness, height: o.height });
        if (!n.ok) return Object.assign(o, { typeErr: n });
        return Object.assign(o, { thickness: n.row.params.layers ? DP.sumLayers(n.row.params.layers) : n.row.params.thickness, newType: n.row });
      }
      const T = DP.typeEffective(v); if (!T) return Object.assign(o, { typeErr: { reason: 'no-target', why: 'type #' + v + ' is no longer in this model' } });
      return Object.assign(o, { thickness: T.params.thickness, height: T.params.height > 0 ? T.params.height : o.height, typeKey: T.key, typeHasHeight: T.params.height > 0, typeName: T.name });
    },
    // the rows as written: a typed wall names its type and leaves out what the type gives it (thickness; the height when the type has a default)
    _typed(rows, o, key) {
      if (key == null) return rows;
      return rows.map(P => { const Q = Object.assign({}, P, { typeRef: key }); delete Q.thickness; delete Q.section; if ((o.newType ? o.newType.params.height > 0 : o.typeHasHeight) && !o.top) delete Q.height; return Q; });   // §LEVEL: a wall up to a level keeps its drawn height
    },
    // ── §LEVEL (prompts/SPEC_LEVELS_JOINS.md §1 — Witness: W-LEVELS) ──
    get LG() { return window.LevelGeom; },
    _live() { const DP = window.DesignerParam; if (DP && DP.liveOps) return DP.liveOps(); const O = window.Bonsai.oplog, all = O.db ? O._geomOps() : []; return O.cursor >= all.length ? all : all.slice(0, O.cursor); },
    // the opened model's storeys (level_geom.js modelStoreys, the one reader), read once per buffer; .list = every storey with a height
    _model() {
      const buf = window.__dwBuf, none = { list: [], byName: {}, of: {}, ambiguous: [] }; if (!buf || !window.SQL || !this.LG) return none;
      if (this._msMemo && this._msMemo.buf === buf) return this._msMemo.M;
      let M = none, db = null;
      try { db = new window.SQL.Database(new Uint8Array(buf)); M = this.LG.modelStoreys(db); } catch (e) { console.warn('§LEVEL model storeys not read: ' + e.message); } finally { try { if (db) db.close(); } catch (e) { /* closed */ } }
      this._msMemo = { buf, M };
      console.log(TAG + ' §LEVEL model storeys=' + M.list.length + ' basis=' + M.basis + (M.reason ? ' not-used=' + M.reason : '') + ' from=' + (window.__dwName || 'the open model') + ' ' + JSON.stringify(M.list.map(m => [m.name, m.z])));
      return M;
    },
    // what the level list offers: the log's levels, then the model storeys not yet written as a level (by their GlobalId)
    _levelChoices() {
      const LG = this.LG, ops = this._live(), rows = LG ? LG.levels(ops) : [], used = new Set(rows.map(L => L.source && L.source.guid).filter(Boolean));
      const model = this._model().list.filter(m => !used.has(m.guid));
      return { rows, model, ops };
    },
    // an undo can take away the level or the type the lists still name (each comes with the first element drawn with it): the lists are filled again, and a storey
    // of the opened model stays chosen under its own name (SPEC_STAIRS.md §3a — Witness: W-STAIR-PAGE P5: draw, undo, draw again was refused)
    _dropGone() {
      const u = this._ui; if (!this.active || !u || !u.lv) return; const gone = (v) => v && v !== 'new' && !this._levelDesc(v), DP = window.DesignerParam;
      const lv = gone(u.lv.value) || gone(u.top.value), ty = DP && u.ty.value && !isNaN(+u.ty.value) && !DP.typeEffective(u.ty.value); if (!lv && !ty) return;
      if (lv) this._fillLevels(); if (ty) this._fillTypes();
      console.log(TAG + ' lists filled again (the log changed): level=' + (u.lv.value || 'none') + ' type=' + (u.ty.value || 'none'));
    },
    _fillLevels() {
      const u = this._ui; if (!u || !u.lv) return;
      const C = this._levelChoices(), cur = u.lv.value, curTop = u.top.value, f = (z) => (+z).toFixed(3) + ' m', esc = (x) => String(x).replace(/[<&"]/g, '');
      const opts = C.rows.map(L => '<option value="' + L.key + '">' + esc(L.name) + ' · ' + f(L.z) + (L.source && L.source.model ? ' · model' : '') + '</option>')
        .concat(C.model.map(m => '<option value="m:' + esc(m.guid) + '">' + esc(m.name) + ' · ' + f(m.z) + ' · model' + (m.stated ? ', stated height' : '') + '</option>'));
      u.lv.innerHTML = '<option value="">no level (z 0)</option>' + opts.join('') + '<option value="new">+ new level…</option>';
      u.top.innerHTML = '<option value="">top: height h</option>' + C.rows.map(L => '<option value="' + L.key + '">up to ' + esc(L.name) + '</option>').concat(C.model.map(m => '<option value="m:' + esc(m.guid) + '">up to ' + esc(m.name) + '</option>')).join('');
      const keep = (sel, v) => { if (Array.from(sel.options).some(o => o.value === v)) { sel.value = v; return; }
        // a model storey written since (its row now stands for it): select the row
        const g = /^m:/.test(v) ? v.slice(2) : null, R = g ? C.rows.find(L => L.source && L.source.guid === g) : null, G = (this._lvGuid || {})[v]; sel.value = R ? R.key : G && C.model.some(m => m.guid === G) ? 'm:' + G : ''; };   // G: its row was undone, the storey itself is still there
      keep(u.lv, cur); keep(u.top, curTop);
      this._paintLevel();
    },
    _paintLevel() {
      const u = this._ui; if (!u || !u.lv || !this.active) return; const v = u.lv.value;
      u.lname.style.display = u.lz.style.display = v === 'new' ? '' : 'none';
      u.lset.style.display = v && v !== 'new' ? '' : 'none';
    },
    // a level choice → {key (its row) | null, guid (a model storey), name, z, elevation, model} | null (no level)
    _levelDesc(v) {
      if (!v || v === 'new') return null;
      const C = this._levelChoices();
      if (/^m:/.test(v)) { const m = C.model.find(x => x.guid === v.slice(2)); return m ? { key: null, guid: m.guid, name: m.name, z: m.z, elevation: m.elevation, model: true, stated: !!m.stated } : null; }
      const L = C.rows.find(x => x.key === String(v)); return L ? { key: L.key, guid: L.source && L.source.guid || null, name: L.name, z: L.z, elevation: L.elevation, model: !!(L.source && L.source.model) } : null;
    },
    _activeLevel() { return this._ui && this._ui.lv ? this._levelDesc(this._ui.lv.value) : null; },
    _planeZ() { const a = this._activeLevel(); return a ? a.z : 0; },
    // o gains baseZ (the work plane), lvBase / lvTop (the level descs) and, for a wall up to a level, its height = top − base; a refusal or null
    _levelOpts(o) {
      const a = this._activeLevel(); o.baseZ = a ? a.z : 0; o.lvBase = a;
      const col = this.tool === 'column', pickTop = this._ui.top && this._ui.top.value;
      if ((this.tool !== 'wall' && !col) || (!pickTop && !(col && !(o.height > 0)))) return null;
      const t = pickTop ? this._levelDesc(pickTop) : a ? this._nextLevel(o.baseZ) : null;   // no level chosen: no guess (an opened model's first storey may be far above z 0)
      if (!t && !pickTop) return { reason: 'no-height', why: 'type a height, or choose the level its top goes up to' }; if (!t) return { reason: 'no-target', why: 'the top level is no longer in this model' };
      const h = t.z - o.baseZ;
      if (!(h > 1e-9)) return { reason: 'top-not-above-base', why: 'the top level "' + t.name + '" (z ' + t.z.toFixed(3) + ') is not above the ' + this.tool + '\'s base (z ' + o.baseZ.toFixed(3) + ')' };
      o.lvTop = t; o.height = h; o.top = true;
      return null;
    },
    _nextLevel(z) {   // the lowest level above z: the model's written ones and the opened model's storeys
      const C = this._levelChoices(), L = C.rows.map(r => ({ z: r.z, v: String(r.key) })).concat(C.model.map(m => ({ z: m.z, v: 'm:' + m.guid }))).filter(x => x.z > z + 1e-6).sort((a, b) => a.z - b.z)[0];
      return L ? this._levelDesc(L.v) : null;
    },
    _pendingLevels(o) { const out = []; [o.lvBase, o.lvTop].forEach(d => { if (d && d.key == null && !out.some(x => x.guid === d.guid)) out.push(d); }); return out; },
    async _nextId(n) { const db = await window.Bonsai.oplog._ensureDb(), mr = db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops'); return (mr.length ? Number(mr[0].values[0][0]) : 0) + 1 + n; },
    // the keys the rows will name, and the GEOM_LEVEL rows of the model storeys first used here (written LAST in the gesture, keys predicted)
    _levelKeys(o, nx) {
      const out = { base: null, top: null, rows: [], at: [] }, made = new Map();
      const keyOf = (d) => { if (!d) return null; if (d.key != null) return isNaN(+d.key) ? d.key : +d.key;
        if (made.has(d.guid)) return made.get(d.guid);
        const k = nx++; made.set(d.guid, k); out.at.push({ key: k, d });
        out.rows.push({ op_type: 'GEOM_LEVEL', params: { name: d.name, z: d.z, elevation: d.elevation, source: { model: window.__dwName || 'model', guid: d.guid, placement_z_m: d.stated ? null : d.z, elevation_attr_m: d.elevation } } });
        return k; };
      out.base = keyOf(o.lvBase); out.top = keyOf(o.lvTop);
      return out;
    },
    _leveled(rows, lk) {
      if (lk.base == null && lk.top == null) return rows;
      return rows.map(P => { const Q = Object.assign({}, P); if (lk.base != null) Q.level = lk.base; if (lk.top != null) Q.top = { level: lk.top, offset: 0 }; return Q; });
    },
    _levelWritten(lk, r) {
      if (!lk.at.length) return;
      const ids = r.ids || [], got = ids.slice(ids.length - lk.at.length);
      this._lvGuid = this._lvGuid || {}; lk.at.forEach((a, i) => { this._lvGuid[String(got[i])] = a.d.guid; });
      lk.at.forEach((a, i) => console.log('§LEVEL new key=' + got[i] + ' name=' + JSON.stringify(a.d.name) + ' z=' + a.d.z + ' elevation=' + a.d.elevation + ' source=model guid=' + a.d.guid + ' (written with its first element, one gesture)' + (got[i] !== a.key ? ' §LEVEL-ID-MISMATCH expected=' + a.key : '')));
    },
    _levelRefuse(reason, why) {
      console.log('§LEVEL-REFUSE reason=' + reason + ' — ' + why + ' (nothing committed)');
      this._say('level refused: ' + why); if (window.toast) window.toast('⛔ ' + why, 'error');
      return { ok: false, reason, why };
    },
    // "+ new level…": ONE typed GEOM_LEVEL row (its own gesture, one undo)
    async newLevel(name, z) {
      const LG = this.LG; if (!LG) return this._levelRefuse('no-target', 'level_geom.js is not loaded');
      const ops = this._live(), bad = LG.checkNew(ops, name, z, this._levelChoices().model.map(m => m.name));
      if (bad) return this._levelRefuse(bad.reason, bad.why);
      const O = window.Bonsai.oplog, t0 = performance.now(), zz = +z;
      const r = await O.commit({ op_type: 'GEOM_LEVEL', parameters: { name: String(name).trim(), z: zz, elevation: zz, source: { typed: true } } });
      const key = r ? (r.id != null ? r.id : (r.ids ? r.ids[r.ids.length - 1] : null)) : null;
      console.log('§LEVEL new key=' + key + ' name=' + JSON.stringify(String(name).trim()) + ' z=' + zz + ' source=typed ms=' + Math.round(performance.now() - t0));
      if (this.ctx.syncHistory) this.ctx.syncHistory();
      this._fillLevels(); const u = this._ui; if (u && key != null) { u.lv.value = String(key); u.lname.value = ''; u.lz.value = ''; this._paintLevel(); this._preview(); }
      this._say('new level "' + String(name).trim() + '" at z ' + zz + ' — it is the work plane now (Ctrl+Z undoes it)');
      return { ok: true, key };
    },
    // the chosen level's edit: "z=7.2" (a bare number = z) or "name=Roof 2" → ONE GEOM_LEVEL_SET row; everything on the level follows (the fold)
    async setLevel(v, text) {
      const LG = this.LG, DP = window.DesignerParam; if (!LG) return this._levelRefuse('no-target', 'level_geom.js is not loaded');
      if (!v || v === 'new') return this._levelRefuse('no-target', 'choose a level in the list first');
      const m = /^\s*(?:(z|name)\s*=\s*)?(.*?)\s*$/i.exec(String(text || '')), path = m && m[1] ? m[1].toLowerCase() : 'z', raw = m ? m[2] : '';
      const value = path === 'z' ? (raw === '' || !isFinite(+raw) ? raw : +raw) : raw;
      const O = window.Bonsai.oplog, t0 = performance.now(); let ops = this._live(), def = null;
      // §1.9 (Witness: W-OPENED-LEVEL): a storey of the opened model not used yet gets its level row in this gesture, before the edit
      if (/^m:/.test(String(v))) {
        const d = this._levelDesc(v); if (!d) return this._levelRefuse('no-target', 'that storey is no longer in the open model');
        const lk = this._levelKeys({ lvBase: d }, await this._nextId(0)); def = lk.rows[0]; v = String(lk.base);
        ops = ops.concat([{ id: lk.base, op_type: 'GEOM_LEVEL', parameters: def.params }]);
      }
      const S = path === 'z' ? this._openedOf(ops, v) : null; if (S && S.reason) return this._levelRefuse(S.reason, S.why);
      const c = LG.checkSet(ops, v, path, value, { opened: S && S.opened, extraNames: this._levelChoices().model.map(m => m.name).filter(n => !def || n !== def.params.name) });
      if (!c || !c.ok) return this._levelRefuse(c.reason, c.why);
      // every wall whose height the edit changes passes the §3 rules on its new height (opening-above-top …): ONE refusing wall refuses the edit
      if (path === 'z' && c.walls.length && DP && DP.check) {
        if (window.Bonsai.paramLib) await window.Bonsai.paramLib();
        for (const f of c.walls) {
          const h = c.heights[String(f)], e = DP.effective(f, ops); if (!e) continue;
          const next = JSON.parse(JSON.stringify(e.params)); next.height = h;
          const r = await DP.check(f, 'height', h, { via: 'level', ops, next });
          if (!r.ok) return this._levelRefuse(r.reason, 'wall #' + f + ': ' + r.why);
        }
      }
      const checkMs = performance.now() - t0;
      const T0 = LG.timeline(ops), moved = (T0.bound.get(String(v)) || []).length, tops = (T0.topBound.get(String(v)) || []).length;
      const row = { parent: isNaN(+v) ? v : +v, path, value }, nOp = S ? S.opened.length : 0; if (nOp) row.opened = S.opened;
      const r = def ? await O.commitGesture([def, { op_type: 'GEOM_LEVEL_SET', params: row }]) : await O.commit({ op_type: 'GEOM_LEVEL_SET', parameters: row });
      if (def && String(r.ids[0]) !== String(v)) console.warn('§LEVEL-ID-MISMATCH expected=' + v + ' got=' + r.ids[0]);
      const ms = performance.now() - t0, id = r ? (r.id != null ? r.id : (r.ids ? r.ids[r.ids.length - 1] : null)) : null;
      console.log('§LEVEL commit key=' + v + ' path=' + path + ' value=' + JSON.stringify(value) + ' row=' + id + ' bound=' + moved + ' topBound=' + tops + (S && S.model ? ' opened=' + nOp + ' heldByHost=' + S.held.length + ' (opened elements translate, they are never stretched)' : '') + ' ms=' + Math.round(ms) + ' checkMs=' + Math.round(checkMs) + ' verify=' + (r && r.verify));
      if (this.ctx.syncHistory) this.ctx.syncHistory();
      if (this.ctx.audioCue) this.ctx.audioCue('commit');
      this._fillLevels(); if (this._ui) this._ui.lset.value = '';
      this._say('level ' + c.level.name + ' ' + (path === 'z' ? 'moved to z ' + value + ': ' + (moved + nOp) + ' element(s) on it follow' + (tops ? ', ' + tops + ' wall top(s) up to it' : '') : 'renamed "' + value + '"') + ' (Ctrl+Z undoes it)');
      return Object.assign({ ok: true, ms, path, value, bound: moved, topBound: tops, opened: nOp, key: v }, r);
    },
    // §1.9: the opened elements a height edit of level key moves. A typed level has none ({opened: []}); a storey whose model is not open or whose name the
    // model gives two heights → a refusal {reason, why}; opened undefined = not found → checkSet refuses model-not-open
    _openedOf(ops, key) {
      const L = this.LG.level(ops, key), R = window.Bonsai.relations; if (!L || !(L.source && L.source.model)) return { opened: [], held: [] };
      const M = this._model(), m = M.list.find(x => x.guid === L.source.guid), gbf = window.__arcGuidByFid;
      if (!m || !gbf) return { held: [], model: true };
      if (M.byName[m.name] !== m) return { reason: 'storey-ambiguous', why: 'the opened model gives the storey name "' + m.name + '" ' + (m.name ? 'two heights' : '(none)') + ': which elements stand on it is not known, so nothing is moved' };
      const idx = R && R.index ? R.index() : null;
      return Object.assign({ model: true }, this.LG.openedOn(ops, gbf, M.of, m.name, f => (idx && idx.hostOf[f] != null ? idx.hostOf[f] : null)));
    },
    _ground(cx, cy, raw) {
      const THREE = this.ctx.THREE, cv = this.ctx.canvas, r = cv.getBoundingClientRect(), rc = new THREE.Raycaster();
      rc.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.ctx.camera);
      const hit = new THREE.Vector3();
      if (!rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -this._planeZ()), hit)) return null;   // §LEVEL: the active level's plane
      if (raw) return [hit.x, hit.y];
      // §1b WALL-SNAP (SPEC_DESIGNER_PARITY.md — Witness: W-WALL-SNAP): a wall corner within tol, else a wall face, else the grid (unchanged)
      const sn = this.WG && this.WG.snapPlan ? this.WG.snapPlan(this._snapIndex(), hit.x, hit.y) : null;
      if (sn) { this._lastSnap = sn; return [sn.x, sn.y]; }
      const G = window.Bonsai && window.Bonsai.grid, s = G && G.snap ? G.snap(hit.x, hit.y) : { x: hit.x, y: hit.y };
      this._lastSnap = { kind: 'grid', x: s.x, y: s.y, d: Math.hypot(s.x - hit.x, s.y - hit.y) };
      return [s.x, s.y];
    },
    // §1b WALL-SNAP index: each wall's outline in plan (wall_geom.js planHull of its mesh's world vertices). Walls = the shipped class map and wall
    // classes (bonsai_itemdrag.js: inserts + drawn GEOM_WALL rows). Rebuilt when the op-log or the scene changed; the cost is logged.
    _snapIndex() {
      const B = window.Bonsai, O = B && B.oplog, g = B && B.group ? B.group() : null; if (!g || !O || !B.itemdrag) return [];
      const beam = this.tool === 'beam', key = O.length + ':' + O.cursor + ':' + g.children.length + (beam ? ':b' : '');
      if (this._snapIdx && this._snapIdx.key === key) return this._snapIdx.index;
      const t0 = performance.now(), ID = B.itemdrag, cls = ID._buildInsertMaps().classByFid, WALL = ID.HOST_CLASSES.WALL, cols = beam ? new Set(O._geomOps().filter(o => o.op_type === 'GEOM_COLUMN').map(o => o.id)) : null, v = new this.ctx.THREE.Vector3(), index = [];
      let verts = 0, corners = 0, ncol = 0;
      for (const m of g.children) {
        const f = m.userData.featureId, col = beam && f != null && (cols.has(f) || /^IfcColumn/.test(cls[f] || ''));
        if (!m.isMesh || f == null || !m.visible || m.userData.anchor || (!col && WALL.indexOf(cls[f]) < 0)) continue;
        const pa = m.geometry && m.geometry.attributes.position; if (!pa) continue;
        m.updateMatrixWorld(true); const pts = new Array(pa.count);
        for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); pts[i] = [v.x, v.y]; }
        const hull = this.WG.planHull(pts); if (!hull.length) continue;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const q of hull) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
        index.push(Object.assign({ fid: f, hull, box: [x0, y0, x1, y1] }, col ? { at: [(x0 + x1) / 2, (y0 + y1) / 2] } : {})); ncol += col ? 1 : 0; verts += pa.count; corners += hull.length;
      }
      this._snapIdx = { key, index };
      console.log('§WALL-SNAP index walls=' + (index.length - ncol) + (beam ? ' columns=' + ncol : '') + ' verts=' + verts + ' corners=' + corners + ' ms=' + Math.round(performance.now() - t0));
      return index;
    },
    _marker() {   // Move's snap marker (modeller.html showSnapMarker / clearSnapMarker, passed in ctx) on a wall corner / face
      const C = this.ctx, s = this._lastSnap; if (!C || !C.showSnapMarker) return;
      if (s && (s.kind === 'corner' || s.kind === 'edge' || s.kind === 'column')) C.showSnapMarker(new C.THREE.Vector3(s.x, s.y, this._planeZ())); else if (C.clearSnapMarker) C.clearSnapMarker();
    },
    _pickFid(cx, cy) {   // the drawn element under the click (the scene's own meshes; the first hit)
      const THREE = this.ctx.THREE, cv = this.ctx.canvas, r = cv.getBoundingClientRect(), rc = new THREE.Raycaster();
      rc.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.ctx.camera);
      const g = window.Bonsai && window.Bonsai.group ? window.Bonsai.group() : null; if (!g) return null;
      const SP = window.SectionPlane && window.SectionPlane.plane ? window.SectionPlane : null;   // §SECTION (§9a): what the cut hides is never picked
      const h = rc.intersectObjects(g.children.filter(o => o.isMesh && o.visible && !(o.userData && o.userData.anchor)), false).find(x => !SP || SP.kept(x.point));
      return h && h.object.userData ? h.object.userData.featureId : null;
    },
    clickAt(cx, cy) {
      if (this.tool !== 'wall' && this.mode === 'pick' && !this.edges) return this.pickAt(cx, cy);
      if (this.edges) { const p = this._ground(cx, cy, true); return p ? this.toggleEdge(p[0], p[1]) : null; }
      const p = this._ground(cx, cy); if (!p) { this._say(this.tool + ': click on the work plane'); return null; }
      { const s = this._lastSnap || {}; console.log('§WALL-SNAP kind=' + (s.kind || 'none') + (s.fid != null ? ' fid=' + s.fid : '') + ' at=' + p[0].toFixed(6) + ',' + p[1].toFixed(6) + ' d=' + (s.d != null ? s.d.toFixed(4) : '-') + ' tool=' + this.tool); }
      return this.tool === 'column' ? this.addColumn(p[0], p[1]) : this.tool === 'beam' ? this.addBeam(p[0], p[1]) : this.tool === 'stair' ? this.addStair(p[0], p[1]) : this.tool === 'wall' ? this.addPoint(p[0], p[1], false) : this.addCorner(p[0], p[1], false);
    },
    typedPoint(L, angDeg) {
      if (!this.pts.length) { this._say(this.tool + ': click the first point, then type a length and an angle'); return null; }
      if (!(L > 0) || !isFinite(angDeg)) return this._refuse('zero-length', 'a typed length must be > 0 with an angle');
      const a = angDeg * Math.PI / 180, last = this.pts[this.pts.length - 1];
      return this.tool === 'wall' ? this.addPoint(last[0] + L * Math.cos(a), last[1] + L * Math.sin(a), true) : this.tool === 'beam' ? this.addBeam(last[0] + L * Math.cos(a), last[1] + L * Math.sin(a)) : this.tool === 'stair' ? this.addStair(last[0] + L * Math.cos(a), last[1] + L * Math.sin(a)) : this.addCorner(last[0] + L * Math.cos(a), last[1] + L * Math.sin(a), true);
    },
    _refuse(reason, why) {
      console.log(this.TAG + '-REFUSE reason=' + reason + ' mode=' + this.mode + (this.tool === 'slab' ? ' kind=' + this.kind : '') + ' — ' + why + ' (nothing committed)');
      this._say(this.tool + ' refused: ' + why); if (window.toast) window.toast('⛔ ' + why, 'error');
      return { ok: false, reason, why };
    },
    // addPoint → a commit promise when the gesture is complete, else {ok:true, pending:n}
    addPoint(x, y, typed) {
      const WG = this.WG, o = this._opts(); o.typed = !!typed;
      if (o.typeErr) { this.pts = []; this._preview(); return this._refuse(o.typeErr.reason, o.typeErr.why); }
      if (!(o.thickness > 0)) { this.pts = []; this._preview(); return this._refuse('no-thickness', 'type a wall thickness first, or pick a wall type'); }
      if (!(o.height > 0)) { this.pts = []; this._preview(); return this._refuse('no-height', 'type a wall height first' + (o.typeKey ? ' (the type ' + o.typeName + ' has no default height)' : ', or pick a wall type') + ', or set its top up to a level'); }
      this.pts.push([x, y]); this._preview();
      const n = this.pts.length;
      if (this.mode === 'line' && n === 2) return this._commitChain(this.pts.slice(), false, o);
      if (this.mode === 'rect' && n === 2) {
        const [a, b] = this.pts; let ring = [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]];
        if (WG.polyArea(ring) < 0) ring = ring.reverse();   // CCW, so every wall's left is the inside
        if (!(Math.abs(b[0] - a[0]) > WG.SNAP_TOL && Math.abs(b[1] - a[1]) > WG.SNAP_TOL)) { this.pts = []; this._preview(); return this._refuse('zero-length', 'the rectangle is ' + Math.abs(b[0] - a[0]).toFixed(3) + ' × ' + Math.abs(b[1] - a[1]).toFixed(3) + ' m (a side within ' + WG.SNAP_TOL + ' m is a zero-length wall)'); }
        return this._commitChain(ring, true, o);
      }
      if (this.mode === 'polyline' && n >= 4 && !typed) {
        const f = this.pts[0], l = this.pts[n - 1];
        if (Math.hypot(l[0] - f[0], l[1] - f[1]) <= WG.SNAP_TOL) return this._commitChain(this.pts.slice(0, n - 1), true, o);   // a click on the first point closes the chain
      }
      if (this.mode === 'arc' && n === 3) {
        const r = WG.arcRow(this.pts[0], this.pts[1], this.pts[2], o); this.pts = []; this._preview();
        if (!r.ok) return this._refuse(r.reason, r.why);
        return this._commit([r.row], 'arc', o);
      }
      if (this.mode === 'polyline' && n >= 2) {   // refuse a bad segment at the click that makes it (nothing is committed until Enter)
        const c = WG.chain(this.pts, Object.assign({}, o, { closed: false }));
        if (!c.ok) { this.pts.pop(); this._preview(); return this._refuse(c.reason, c.why); }
      }
      this._say('wall: ' + n + ' point(s) — ' + this._hint());
      return { ok: true, pending: n };
    },
    finish() {
      if (this.tool !== 'wall') {
        if (this.edges) return this._commitRoof();
        if (this.mode === 'polygon' && this.pts.length) { const n = this.pts.length; this.pts = []; this._preview(); return this._refuse('boundary-open', 'the outline is not closed (' + n + ' corner(s)): click its first corner to close it'); }
        return null;
      }
      if (this.mode !== 'polyline') return null;
      if (this.pts.length < 2) { this._say('wall: a chain needs two points'); return null; }
      return this._commitChain(this.pts.slice(), false, this._opts());
    },
    _commitChain(points, closed, o) {
      this.pts = []; this._preview();
      const c = this.WG.chain(points, Object.assign({}, o, { closed }));
      if (!c.ok) return this._refuse(c.reason, c.why);
      return this._commit(c.rows, closed ? 'closed' : 'open', o);
    },
    // a type row written with its first element(s): said, and chosen in the list for the next one
    _typeWritten(o, got, typeAt, n) {
      console.log('§TYPE new key=' + got + ' name=' + JSON.stringify(o.newType.name) + ' cls=' + o.newType.cls + ' params=' + JSON.stringify(o.newType.params) + ' ' + (this.tool === 'wall' ? 'walls=' : 'elements=') + n + ' (written with ' + (this.tool === 'wall' ? 'its walls' : 'its element') + ', one gesture)' + (got !== typeAt ? ' §TYPE-ID-MISMATCH expected=' + typeAt : ''));
      if (o.newType.source && o.newType.source.palette) console.log('§PALETTE-USE entry=' + o.newType.source.palette + ' name=' + JSON.stringify(o.newType.name) + ' from=' + o.newType.source.model + ' type=#' + got + ' thickness=' + (o.newType.params.layers ? window.DesignerParam.sumLayers(o.newType.params.layers) : o.newType.params.thickness) + ' height=' + (o.newType.params.height || 'typed') + ' walls=' + n + ' (first use: the type row written with its walls)');
      if (this._ui) { this._fillTypes(); this._ui.ty.value = String(got); this._ui.tname.value = ''; this._ui.tlay.value = ''; this._paintType(); }
    },
    // §MARK (SPEC_REVIT_LENS.md §10.2): the tick on → the row says so; off → it says nothing
    _marked(P) { const M = window.StructuralMark; return this.bearing && M && M.PSET[P.ifc_class || 'IfcWall'] ? Object.assign({}, P, { loadBearing: true }) : P; },
    async _commit(rows, kind, o) {
      const O = window.Bonsai.oplog, t0 = performance.now();
      o = o || {};
      // §TYPE: a new type is written LAST in the same gesture (its first wall labels the history node); its key = its row id, known before the write
      // (commitGroup appends ids MAX(id)+1…, the copy-into-wall planner's nextId rule) and checked after it
      let key = o.typeKey != null ? (isNaN(+o.typeKey) ? o.typeKey : +o.typeKey) : null, typeAt = null;
      const next = (o.newType || this._pendingLevels(o).length) ? await this._nextId(rows.length) : null; let nx = next;
      if (o.newType) { typeAt = nx++; key = typeAt; }
      const lk = this._levelKeys(o, nx);   // §LEVEL: the model storeys first used here are written LAST, keys predicted the same way
      const wrows = this._leveled(this._typed(rows, o, key), lk), ops = wrows.map(P => ({ op_type: 'GEOM_WALL', params: this._marked(P) }));
      if (o.newType) ops.push({ op_type: 'GEOM_TYPE', params: Object.assign({ key: typeAt }, o.newType) });
      lk.rows.forEach(R => ops.push(R));
      const r = await O.commitGesture(ops);
      this._levelWritten(lk, r);
      const ms = performance.now() - t0;
      if (o.newType) this._typeWritten(o, r.ids[rows.length], typeAt, rows.length);   // the type row follows the walls (a model storey's level row may come after it)
      else if (key != null) console.log('§TYPE walls key=' + key + ' n=' + rows.length + ' (typeRef, no thickness on the row' + (o.typeHasHeight ? ', no height' : '') + ')');
      rows = wrows.map((P, i) => Object.assign({}, P, { thickness: rows[i].thickness, height: rows[i].height }));   // the joins below read the drawn values
      // §WALL-JOIN: a chain's corners close exactly only at one thickness (wall_geom.js joinNotch) — a notch is said, never hidden
      for (let i = 0; i + 1 < rows.length; i++) { const j = this.WG.joinNotch(rows[i], rows[i + 1]); if (!j.closes) console.log(TAG + '-JOIN notch fid=' + r.ids[i] + ',' + r.ids[i + 1] + ' dt=' + j.dt.toFixed(4)); }
      const wids = (r.ids || []).slice(0, rows.length);
      console.log(TAG + ' commit rows=' + rows.length + ' ms=' + Math.round(ms) + ' gid=' + r.gid + ' ids=' + wids.join(',') + (o.newType ? ' +type' : '') + (key != null ? ' typeRef=' + key : '') + ' mode=' + this.mode + ' chain=' + kind +
        (lk.base != null ? ' level=' + lk.base + ' z=' + o.baseZ : '') + (lk.top != null ? ' top=' + lk.top : '') + (lk.rows.length ? ' +levels=' + lk.rows.length : '') + ' verify=' + r.verify);
      this._fillLevels();
      if (this.ctx.syncHistory) this.ctx.syncHistory();
      if (this.ctx.audioCue) this.ctx.audioCue('commit');
      this._say('drew ' + rows.length + ' wall' + (rows.length > 1 ? 's' : '') + ' #' + wids.join(',#') + (o.typeName || (o.newType && o.newType.name) ? ' of type ' + (o.typeName || o.newType.name) : '') + ' (Ctrl+Z undoes the gesture)');
      return Object.assign({ ok: true, rows: rows.length, ms }, r);
    },

    // ── §COLUMN (SPEC_DESIGNER_PARITY.md §2d — Witness: W-COLUMN-BEAM) ──
    // the chosen section (a palette entry, a type of this model, or typed), its type noted on o; or a refusal
    _section(o) {
      const u = this._ui, DP = window.DesignerParam, PL = window.DesignerPalette, v = u.ty.value, E = this._palEntry(v), key = E ? PL.modelTypeOf(E.key) : v || null;
      if (E && key == null) { const n = PL.typeRow(E); if (n.ok) o.newType = n.row; return n.ok ? n.row.params.section : n; }
      if (key == null) return window.SectionGeom.parse(u.cs.value);
      const T = DP.typeEffective(key); if (!T) return { reason: 'no-target', why: 'type #' + key + ' is no longer in this model' };
      o.typeKey = T.key; o.typeName = T.name; return T.params.section;
    },
    async addColumn(x, y) {
      const h = parseFloat(this._ui.h.value), o = { height: h > 0 ? h : undefined }, S = this._section(o); if (S.reason) return this._refuse(S.reason, S.why);
      const lv = this._levelOpts(o); if (lv) return this._refuse(lv.reason, lv.why);
      const P = { section: { rings: S.rings, b: S.b, d: S.d, name: S.name }, at: [x, y], rot: this.rot, height: o.height, base: { z: o.baseZ }, ifc_class: 'IfcColumn', predefined_type: 'COLUMN' }, bad = window.SectionGeom.checkColumn(P);
      return bad ? this._refuse(bad.reason, bad.why) : this._commitDrawn('GEOM_COLUMN', P, 'point', o);
    },
    async addBeam(x, y) {   // §BEAM: the second point places it; its top at the level plus the typed offset
      const o = {}, S = this._section(o); if (S.reason) { this.pts = []; this._preview(); return this._refuse(S.reason, S.why); }
      this.pts.push([x, y]); this._preview(); if (this.pts.length < 2) { this._say('beam: 1 point, ' + this._hint()); return { ok: true, pending: 1 }; }
      const line = this.pts; this.pts = []; this._preview();
      const P = { section: { rings: S.rings, b: S.b, d: S.d, name: S.name }, line, base: { z: this._planeZ() }, offset: this._num(this._ui.so) || 0, ifc_class: 'IfcBeam', predefined_type: 'BEAM' }, bad = window.SectionGeom.checkBeam(P);
      return bad ? this._refuse(bad.reason, bad.why) : this._commitDrawn('GEOM_BEAM', P, 'line', o);
    },

    // ── §STAIR (prompts/SPEC_STAIRS.md — Witness: W-STAIR) ──
    // the defaults table's stair values (element_defaults.json), read once
    async _stairRef() {
      if (this._stRef) return this._stRef;
      const j = await (await fetch(new URL('element_defaults.json', document.baseURI).href)).json();
      return (this._stRef = window.StairGeom.defaultsOf(j));
    },
    // the four values of the stair about to be drawn and where each comes from: a type of this model, what is typed (a new type, or the model's type of that name), the table
    _stairVals(o) {
      const u = this._ui, SG = window.StairGeom, DP = window.DesignerParam, D = this._stRef || {}, NAMES = ['max_riser', 'going', 'width', 'waist'], v = u.ty.value;
      let given = {};
      if (v) { const T = DP.typeEffective(v); if (!T) return { reason: 'no-target', why: 'type #' + v + ' is no longer in this model' }; o.typeKey = T.key; o.typeName = T.name; given = T.params; }
      else { const t = SG.parse(u.cs.value); if (t && t.reason) return t;
        if (t) { const same = this._types().find(x => x.name === t.name), T = same ? DP.typeEffective(same.key) : null;
          if (T) { o.typeKey = T.key; o.typeName = T.name; given = T.params; }
          else { given = { max_riser: t.max_riser, going: t.going }; if (t.width) given.width = t.width; o.newType = { cls: 'IfcStairType', kind: 'drawn', name: t.name, params: Object.assign({}, given), source: { typed: true } }; } } }
      const vals = {}, defaults = [], typed = [];
      NAMES.forEach(k => { if (+given[k] > 0) { vals[k] = +given[k]; typed.push(k); } else if (+D[k] > 0) { vals[k] = +D[k]; defaults.push(k); } });
      const missing = NAMES.filter(k => !(vals[k] > 0)); if (missing.length) return { reason: 'no-defaults', why: 'the defaults table gives no ' + missing.join(', ') + ' for a stair' };
      return { vals, defaults, typed };
    },
    // the stair the two points and the levels give: {P (every value), row (as written: without what its type gives)} or a refusal. b = the direction point
    _stairPlan(a, b, o) {
      const SG = window.StairGeom, V = this._stairVals(o); if (V.reason) return V;
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (!(l >= 0.01)) return { reason: 'no-direction', why: 'the second click gives the direction: it is on the foot' };
      const base = this._activeLevel(); if (!base) return { reason: 'no-rise', why: 'choose the level the stair stands on: it rises to the next level above it' };
      const top = this._nextLevel(base.z); if (!top) return { reason: 'no-rise', why: 'there is no level above "' + base.name + '" for the stair to rise to' };
      const r9 = (x) => Math.round(x * 1e9) / 1e9, P = Object.assign({ at: [a[0], a[1]], dir: [r9(dx / l), r9(dy / l)], height: top.z - base.z, base: { z: base.z } }, V.vals, { defaults: V.defaults, ifc_class: 'IfcStair', predefined_type: 'STRAIGHT_RUN_STAIR' });
      const bad = SG.checkStair(P); if (bad) return bad;
      const row = Object.assign({}, P); if (o.typeKey != null || o.newType) V.typed.forEach(k => { delete row[k]; });
      Object.assign(o, { lvBase: base, lvTop: top, baseZ: base.z, top: true });
      return { P, row, S: SG.stair(P), base, top };
    },
    async addStair(x, y) {   // the second point gives the direction and places it
      await this._stairRef(); if (window.__ensureElementNames) await window.__ensureElementNames();   // §3b the file's names, for what the stair may have to say
      if (!this.pts.length) { const t = this._stairVals({}); if (t.reason) return this._refuse(t.reason, t.why); }
      this.pts.push([x, y]); this._preview(); if (this.pts.length < 2) { this._say('stair: the foot is set, click the direction it rises in'); return { ok: true, pending: 1 }; }
      const a = this.pts[0], b = this.pts[1], o = {}; this.pts = []; this._preview();
      const R = this._stairPlan(a, b, o); if (R.reason) return this._refuse(R.reason, R.why);
      const S = R.S;
      o.stairSay = 'at=' + R.P.at.map(q => q.toFixed(4)) + ' dir=' + R.P.dir.map(q => q.toFixed(6)) + ' rise=' + R.P.height.toFixed(4) + ' risers=' + S.n + ' riser=' + S.riser.toFixed(6) + ' treads=' + (S.n - 1) + ' going=' + S.going + ' run=' + S.run.toFixed(4) + ' width=' + S.width + ' waist=' + R.P.waist + ' volume=' + S.volume.toFixed(6) + ' from-table=[' + R.P.defaults + '] top=level ' + JSON.stringify(R.top.name);
      // decision 3 (SPEC_STAIRS.md §3a — Witness: W-STAIR-HOLE): the opening in every floor above that lies over the flight, in the stair's own gesture
      const F0 = this._stairFit(null, S, true), over = F0 ? F0.over : [], cuts = over.filter(q => q.cuttable), H = cuts.length ? window.StairGeom.hole(R.P, []) : null;
      if (H) o.after = (sid) => cuts.map(q => ({ op_type: 'GEOM_CUT', params: Object.assign({ parent: q.fid, stair: sid, void: Object.assign({}, H, { c1: H.c1.concat(q.z[0]), c2: H.c2.concat(q.z[1]), through: 'host', k: 2 }), provenance: 'stair-opening' }, q.word !== 'floor' ? { host_kind: q.word } : {}) }));
      const r = await this._commitDrawn('GEOM_STAIR', R.row, 'line', o);
      if (r && r.ok) {
        r.holes = cuts.map(q => q.fid); const inWords = cuts.map(q => q.word + ' ' + this._elName(q.fid));
        if (over.length) console.log('§STAIR-HOLE stair=' + r.ids[0] + ' floors-over-it=' + over.filter(q => q.word === 'floor').length + ' ceilings-over-it=' + over.filter(q => q.word !== 'floor').length + ' cut=[' + r.holes + '] not-cut=[' + over.filter(q => !q.cuttable).map(q => q.fid) + ']' + (H ? ' plan=[' + H.c1.concat(H.c2).map(q => q.toFixed(4)) + '] yaw=' + (H.yaw || 0).toFixed(6) : ''));
        r.fit = this._stairFit(r.ids[0], S);
        if (r.holes.length && !r.fit.said.length) this._say('placed a stair #' + r.ids[0] + ', the opening for it cut in ' + inWords.join(', ') + ' (Ctrl+Z undoes both)');
        // §3b (Witness: W-STAIR-REPORT): the flags and the floors opened go to the "What this edit did" panel, which stays until the model changes
        if (window.__placedReport && (r.fit.flags.length || r.holes.length)) r.report = window.__placedReport({ kind: 'stair', fid: r.ids[0],
          what: 'Stair #' + r.ids[0] + ' placed: ' + S.n + ' risers of ' + Math.round(S.riser * 1000) + ' mm, run ' + S.run.toFixed(2) + ' m, ' + R.base.name + ' to ' + R.top.name,
          flags: r.fit.flags, done: cuts.map((q, i) => ({ id: 'opening', fid: q.fid, label: 'Opening cut in ' + inWords[i] })),
          judged: 'Judged against ' + r.fit.walls + ' wall' + (r.fit.walls === 1 ? '' : 's') + ', ' + r.fit.floorsBelow + ' floor' + (r.fit.floorsBelow === 1 ? '' : 's') + ' of its level and ' + r.fit.floorsAbove + ' of the level above' + (r.fit.ceilings ? ', ' + r.fit.ceilings + ' ceiling' + (r.fit.ceilings === 1 ? '' : 's') + ' between them' : '') + ', as they stand on screen.',
          notChecked: window.StairGeom.NOT_CHECKED });
      }
      return r;
    },
    // decision 6: placed and flagged. The walls and floors as they stand on screen (their meshes), judged by stair_geom.js fit(); it says, and stops nothing
    _stairFit(fid, S, quiet) {   // quiet = before the commit: what lies over it, nothing said
      const B = window.Bonsai, O = B && B.oplog, g = B && B.group ? B.group() : null; if (!g || !O) return null;
      const t0 = performance.now(), ops = O._geomOps().slice(0, O.cursor), drawn = new Map(ops.map(o => [o.id, o])), cls = B.itemdrag ? B.itemdrag._buildInsertMaps().classByFid : {}, v = new this.ctx.THREE.Vector3(), parts = [];
      for (const m of g.children) {
        const f = m.userData && m.userData.featureId; if (!m.isMesh || f == null || f === fid || !m.visible || m.userData.anchor) continue;
        const o = drawn.get(f), c = String(cls[f] || ''), kind = (o && o.op_type === 'GEOM_WALL') || /^IfcWall/.test(c) ? 'wall' : (o && o.op_type === 'GEOM_SLAB' && (o.parameters.kind === 'floor' || o.parameters.kind === 'flatroof')) || /^IfcSlab/.test(c) ? 'floor' : (o && o.op_type === 'GEOM_SLAB' && o.parameters.kind === 'ceiling') || /^IfcCovering/.test(c) ? 'ceiling' : null;   // §3c
        const pa = kind && m.geometry && m.geometry.attributes.position; if (!pa) continue;
        m.updateMatrixWorld(true); const pos = new Float64Array(pa.count * 3);
        for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); pos[3 * i] = v.x; pos[3 * i + 1] = v.y; pos[3 * i + 2] = v.z; }
        parts.push({ fid: f, kind, pos, idx: m.geometry.index ? m.geometry.index.array : null });
      }
      const F = window.StairGeom.fit(S, parts), fo = {}; F.over.forEach(q => { fo[q.fid] = drawn.get(q.fid); q.cuttable = !!(fo[q.fid] && B.canCut(fo[q.fid])); }); if (quiet) return F;
      const flags = window.StairGeom.flags(F, f => this._elName(f)), said = flags.map(q => q.label);   // §3b: the words are stair_geom.js's, the names _elName's
      console.log('§STAIR-FIT fid=' + fid + ' through-wall=[' + F.through + '] foot-off-floor=' + F.footOff + ' top-off-floor=' + F.topOff + ' floor-above-over-it=' + F.covered + ' judged walls=' + F.walls + ' floors-below=' + F.floorsBelow + ' floors-above=' + F.floorsAbove + ' ceilings=' + F.ceilings + ' ms=' + Math.round(performance.now() - t0) + (said.length ? ' FLAGGED (the stair stands as placed)' : ' fits'));
      if (said.length) { const msg = 'stair #' + fid + ' is placed, but ' + said.join('; '); this._say(msg + ' (Ctrl+Z undoes it)'); if (window.toast) window.toast('⚠ ' + msg, 'warn'); }
      F.said = said; F.flags = flags; return F;
    },
    // SPEC_STAIRS.md §3b: an element in words. Its name in the opened file (the report's cached reader), else its own name, else its type's; then its number, always
    _elName(fid) {
      const ES = window.EditShapes, DP = window.DesignerParam; let n = null;
      if (ES && ES.metaOf) { const m = ES.metaOf([fid])[0]; n = m && m.name; }
      if (!n && DP) { const e = DP.effective(fid); n = e && ((e.params && e.params.name) || (e.type && e.type.name)); }
      return (n ? '"' + n + '" ' : '') + '#' + fid;
    },
    _stairGhost(p) {   // the true outline under the hand: the flight's plan at the size it will have
      const C = this.ctx; if (!C || !C.scene || !this._grp || this.pts.length !== 1 || !this._stRef) return;
      const R = this._stairPlan(this.pts[0], p, {}); this._preview(); if (R.reason) return;
      const THREE = C.THREE, z = this._planeZ() + 0.02, F = R.S.footprint.concat([R.S.footprint[0]]).map(q => new THREE.Vector3(q[0], q[1], z));
      this._grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(F), new THREE.LineBasicMaterial({ color: 0xf0b45a })));
      if (window.A && window.A.requestRender) window.A.requestRender();
    },

    // ── §SLAB / §ROOF (SPEC_DESIGNER_PARITY.md §2) ──
    _slabVals() {   // the typed fields, the thickness from the chosen type when there is one (§P1)
      const u = this._ui;
      if (this.tool === 'slab') return this._typeOpts({ thickness: this._num(u.st), offset: this._num(u.so) });
      return this._typeOpts({ thickness: this._num(u.rt), pitchDeg: this._num(u.rp), overhang: this._num(u.ro), eaves: this._num(u.rz) });
    },
    addCorner(x, y, typed) {   // a corner of a slab / roof boundary (Outline, Rectangle)
      const v = this._slabVals();
      if (v.typeErr) { this.pts = []; this._preview(); return this._refuse(v.typeErr.reason, v.typeErr.why); }
      if (!(v.thickness > 0)) { this.pts = []; this._preview(); return this._refuse('no-thickness', this.tool === 'slab' && this.kind === 'room' ? 'type the room height first (or use Pick walls: the walls give it)' : 'type a thickness first, or pick a type'); }
      this.pts.push([x, y]); this._preview();
      const n = this.pts.length, TOL = this.WG.SNAP_TOL;
      if (this.mode === 'rect' && n === 2) {
        const [a, b] = this.pts; this.pts = []; this._preview();
        if (!(Math.abs(b[0] - a[0]) > TOL && Math.abs(b[1] - a[1]) > TOL)) return this._refuse('zero-area', 'the rectangle is ' + Math.abs(b[0] - a[0]).toFixed(3) + ' × ' + Math.abs(b[1] - a[1]).toFixed(3) + ' m (a side within ' + TOL + ' m of nothing)');
        return this._boundary(this.RG.ccw([[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]]), 'rect', null);
      }
      if (this.mode === 'polygon' && n >= 2 && !typed) {
        const f = this.pts[0], l = this.pts[n - 1];
        if (Math.hypot(l[0] - f[0], l[1] - f[1]) <= TOL) {   // a click on the first corner closes the outline
          const ring = this.pts.slice(0, n - 1); this.pts = []; this._preview();
          if (ring.length < 3) return this._refuse('zero-area', 'an outline needs 3 corners (it has ' + ring.length + ')');
          return this._boundary(ring, 'polygon', null);
        }
      }
      this._say(this.tool + ': ' + n + ' corner(s) — ' + this._hint());
      return { ok: true, pending: n };
    },
    async pickAt(cx, cy) {   // Pick walls: the face line of the closed drawn chain under the click (read, nothing written to the walls)
      const fid = this._pickFid(cx, cy), O = window.Bonsai.oplog, B = window.Bonsai;
      const side = this.tool === 'slab' && this.kind !== 'flatroof' ? 'inner' : 'outer';
      // §2/§4 SEAM (SPEC_DESIGNER_PARITY.md): each wall's EFFECTIVE parameters from the one owner (designer_param.js resolve, the fold's own call):
      // a typed wall's row states no thickness, and an Edit type / GEOM_PARAM changes it — the raw row would give NaN face lines
      const ops = O._geomOps(); try { await B._needLibs(ops); } catch (e) { return this._refuse('pick-walls-not-closed', 'the wall types could not be read (' + e.message + ')'); }
      const DP = window.DesignerParam;
      // §2b (SPEC_LEVELS_JOINS.md §2b — Witness: W-PICK-JOINED): each wall's footprint WITH its derived join (Bonsai.wallJoins, the fold's own), so an L
      // of separate gestures closes as the screen shows it
      const WJ = B.wallJoins ? B.wallJoins(ops) : null;
      const walls = ops.filter(o => o.op_type === 'GEOM_WALL').map(o => { let P = DP ? DP.resolve(o, ops).parameters : o.parameters; const jc = WJ && WJ.byId[String(o.id)]; if (jc) P = Object.assign({}, P, { _jc: jc }); return { id: o.id, P, xf: null }; });
      if (fid == null || !walls.some(w => String(w.id) === String(fid))) return this._refuse('pick-walls-not-closed', 'no drawn wall under the click' + (fid != null ? ' (#' + fid + ' is not a drawn wall)' : ''));
      try { const q = await B.queryFeatures(walls.map(w => w.id), { xf: true }); walls.forEach(w => { w.xf = (q.xf || {})[String(w.id)] || null; }); }
      catch (e) { return this._refuse('pick-walls-not-closed', 'the walls\' placements could not be read (' + e.message + ')'); }
      const r = this.RG.wallChainRing(walls, fid, side, this.WG);
      if (!r.ok) return this._refuse(r.reason, r.why);
      console.log(this.TAG + ' pick walls=' + r.ids.join(',') + ' side=' + side + ' corners=' + r.ring.length + ' area=' + this.RG.area(r.ring).toFixed(6) + (r.how ? ' joins stored=' + r.how.stored + ' derived=' + r.how.derived + ' reversed=' + r.how.reversed : ''));
      // §ROOM (§9b): a room's height, when none is typed, is read from the walls it is picked from (the lowest of them): evidence, never a guess
      const hs = r.ids.map(id => { const w = walls.find(x => String(x.id) === String(id)); return w && w.P ? +w.P.height : NaN; }).filter(h => h > 0);
      return this._boundary(r.ring, 'pick', { walls: r.ids, side }, hs.length === r.ids.length ? Math.min.apply(null, hs) : null);
    },
    _boundary(ring, how, from, wallH) {   // a closed boundary: a slab commits; a roof is checked, then waits for its edge marks
      const v = this._slabVals(); if (v.typeErr) return this._refuse(v.typeErr.reason, v.typeErr.why);
      if (this.tool === 'slab') {
        let t = v.thickness;
        if (this.kind === 'room' && !(t > 0) && wallH > 0) { t = wallH; console.log('§SLAB room height from walls h=' + wallH + ' (the lowest of ' + (from && from.walls ? from.walls.length : 0) + ' picked walls)'); }
        const P = { boundary: { points: ring.map(p => [p[0], p[1]]) }, thickness: t, base: { z: this._planeZ() }, kind: this.kind, ifc_class: this.RG.KINDS[this.kind].ifc_class, predefined_type: this.RG.KINDS[this.kind].predefined_type };
        if (this.kind !== 'floor' && this.kind !== 'room') P.offset = v.offset;
        if (from) P.boundaryFrom = from;
        const bad = this.RG.checkSlab(P);
        if (bad) return this._refuse(bad.reason, bad.why);
        return this._commitDrawn('GEOM_SLAB', P, how, v);
      }
      const P = this._roofRow(this.RG.ccw(ring), [], from);
      const bad = this.RG.checkRoof(P);
      if (bad) return this._refuse(bad.reason, bad.why);
      this.edges = { ring: P.footprint.points, gable: new Set(), how, from };
      this._preview();
      console.log('§ROOF outline corners=' + ring.length + ' how=' + how + ' — edges: click to mark gables, Enter places');
      this._say('roof: ' + this._hint());
      return { ok: true, pending: 'edges' };
    },
    _roofRow(ring, gable, from) {
      const v = this._slabVals(), g = gable.slice().sort((a, b) => a - b);
      const P = { footprint: { points: ring.map(p => [p[0], p[1]]) }, pitchDeg: v.pitchDeg, gable: g, overhang: v.overhang == null ? 0 : v.overhang, thickness: v.thickness,
        base: { z: this._planeZ() + (v.eaves == null ? 0 : v.eaves) }, ifc_class: 'IfcRoof', predefined_type: this.RG.predefinedType(ring.length, g) };
      if (from) P.boundaryFrom = from;
      return P;
    },
    toggleEdge(x, y) {   // the edge nearest the click (plan distance ≤ the snap tolerance) flips slope ↔ gable
      const ring = this.edges.ring, n = ring.length; let best = -1, bd = Infinity;
      for (let i = 0; i < n; i++) {
        const a = ring[i], b = ring[(i + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], L2 = ux * ux + uy * uy;
        const s = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / L2)), d = Math.hypot(a[0] + s * ux - x, a[1] + s * uy - y);
        if (d < bd) { bd = d; best = i; }
      }
      if (!(bd <= this.WG.SNAP_TOL)) { this._say('roof: click ON an edge (nearest is ' + bd.toFixed(2) + ' m away), or Enter to place'); return { ok: true, edge: null }; }
      const G = this.edges.gable; if (G.has(best)) G.delete(best); else G.add(best);
      const T = this.RG.turns(ring); if (G.has(best) && (T[best] < 0 || T[(best + 1) % n] < 0)) { G.delete(best); this._refuse('roof-gable-at-reflex', 'edge ' + (best + 1) + ' is beside a corner that turns inward: it has to slope'); return { ok: true, edge: null }; }
      this._preview();
      console.log('§ROOF edge=' + best + ' ' + (G.has(best) ? 'gable' : 'slope') + ' gables=[' + Array.from(G).sort((a, b) => a - b) + ']');
      this._say('roof: edge ' + (best + 1) + ' is a ' + (G.has(best) ? 'gable' : 'slope') + ' — Enter places the roof');
      return { ok: true, edge: best, gable: G.has(best) };
    },
    _commitRoof() {
      const E = this.edges; this.edges = null; this._preview();
      const v = this._slabVals(); if (v.typeErr) return this._refuse(v.typeErr.reason, v.typeErr.why);
      const P = this._roofRow(E.ring, Array.from(E.gable), E.from), bad = this.RG.checkRoof(P);
      if (bad) return this._refuse(bad.reason, bad.why);
      return this._commitDrawn('GEOM_ROOF', P, E.how, v);
    },
    async _commitDrawn(opType, P, how, o) {
      const O = window.Bonsai.oplog, t0 = performance.now(); o = o || {};
      const lo = opType === 'GEOM_COLUMN' || opType === 'GEOM_STAIR' ? null : this._levelOpts(o); if (lo) return this._refuse(lo.reason, lo.why);   // §LEVEL: the floor / roof records the active level (a column's are read already)
      // §P1: the type's row after the element, then the level rows; keys predicted as in _commit
      let nx = o.newType || this._pendingLevels(o).length ? await this._nextId(1) : null; const typeAt = o.newType ? nx++ : null, key = typeAt != null ? typeAt : o.typeKey != null ? (isNaN(+o.typeKey) ? o.typeKey : +o.typeKey) : null;
      const lk = this._levelKeys(o, nx), ops = [{ op_type: opType, params: this._marked(this._leveled(this._typed([P], o, key), lk)[0]) }];
      if (o.newType) ops.push({ op_type: 'GEOM_TYPE', params: Object.assign({ key: typeAt }, o.newType) });
      lk.rows.forEach(R => ops.push(R));
      const sid = o.after ? await this._nextId(0) : null, tail = o.after ? o.after(sid) : []; tail.forEach(R => ops.push(R));   // §STAIR-HOLE: last, so the keys above stand
      const r = await O.commitGesture(ops);
      if (tail.length && r.ids[0] !== sid) console.error('§STAIR-HOLE ID-MISMATCH expected=' + sid + ' got=' + r.ids[0]);
      if (o.newType) this._typeWritten(o, r.ids[1], typeAt, 1);
      this._levelWritten(lk, tail.length ? { ids: r.ids.slice(0, r.ids.length - tail.length) } : r); this._fillLevels();
      const ms = performance.now() - t0;
      const what = opType === 'GEOM_STAIR' ? o.stairSay : opType === 'GEOM_COLUMN' ? 'section=' + P.section.name + ' ' + (+P.section.b).toFixed(4) + 'x' + (+P.section.d).toFixed(4) + ' at=' + P.at.map(q => q.toFixed(4)) + ' rot=' + P.rot + ' h=' + P.height + (lk.top != null ? ' top=level ' + lk.top : '') : opType === 'GEOM_BEAM' ? 'section=' + P.section.name + ' ' + (+P.section.b).toFixed(4) + 'x' + (+P.section.d).toFixed(4) + ' line=' + P.line.map(q => q.map(c => c.toFixed(4)).join(',')).join(' to ') + ' top=' + (P.base.z + P.offset).toFixed(4) : opType === 'GEOM_ROOF' ? 'roof ' + P.predefined_type + ' pitch=' + P.pitchDeg + ' gable=[' + P.gable + '] overhang=' + P.overhang : KLABEL[P.kind].toLowerCase() + (P.kind === 'room' ? ' area=' + Math.abs(this.RG.area(P.boundary.points)).toFixed(6) + ' height=' + P.thickness : '');
      console.log(this.TAG + ' commit rows=1 ms=' + Math.round(ms) + ' gid=' + r.gid + ' ids=' + (r.ids || []).slice(0, 1).join(',') + ' mode=' + how + ' ' + what + ' class=' + P.ifc_class + ' ' + P.predefined_type +
        (key != null ? ' typeRef=' + key : '') + (lk.base != null ? ' level=' + lk.base + ' z=' + P.base.z : '') + (lk.rows.length ? ' +levels=' + lk.rows.length : '') + ' verify=' + r.verify);
      if (this.ctx.syncHistory) this.ctx.syncHistory();
      if (this.ctx.audioCue) this.ctx.audioCue('commit');
      this._say('placed ' + (opType === 'GEOM_STAIR' ? 'a stair' : opType === 'GEOM_COLUMN' ? 'a column' : opType === 'GEOM_BEAM' ? 'a beam' : opType === 'GEOM_ROOF' ? 'a roof' : 'a ' + KLABEL[P.kind].toLowerCase()) + ' #' + (r.ids || []).join(',#') + (P.kind === 'room' ? ', area ' + Math.abs(this.RG.area(P.boundary.points)).toFixed(2) + ' m²' : '') + ' (Ctrl+Z undoes it)');
      return Object.assign({ ok: true, rows: 1, ms }, r);
    },
    _preview() {
      const C = this.ctx; if (!C || !C.scene) return;
      if (!this.pts.length && C.dimLabelHide) C.dimLabelHide();
      const THREE = C.THREE;
      if (!this._grp) { this._grp = new THREE.Group(); this._grp.name = 'WallPreview'; C.scene.add(this._grp); }
      while (this._grp.children.length) { const o = this._grp.children.pop(); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }
      const z0 = this._planeZ(), pts = this.pts.map(p => new THREE.Vector3(p[0], p[1], z0 + 0.01));
      pts.forEach(p => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: 0xf0b45a })); m.position.copy(p); this._grp.add(m); });
      if (pts.length >= 2 && this.mode !== 'arc') this._grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xf0b45a })));
      if (this.edges) {   // §ROOF: the outline's edges — slope orange, gable blue
        const R = this.edges.ring;
        R.forEach((a, i) => { const b = R[(i + 1) % R.length]; this._grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a[0], a[1], z0 + 0.02), new THREE.Vector3(b[0], b[1], z0 + 0.02)]),
          new THREE.LineBasicMaterial({ color: this.edges.gable.has(i) ? 0x5aa0f0 : 0xf0b45a }))); });
      }
      if (window.A && window.A.requestRender) window.A.requestRender();
    }
  };
  window.DesignerWall = W;
  console.log('§WALL designer_wall.js module loaded');
})();
