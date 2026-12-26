// bonsai_grid.js — Bonsai architectural authoring grid: the "2D correlation" substrate.
// prompts/BONSAI_KERNEL_RESEARCH.md Item 3 (2D grid overlay). In the VIEWER the column grid is
// DETECTED from a BIM db (grid_dims.js GridDims.detectGrids); in the MODELLER the grid is the INPUT
// you author against — define a column grid (A/B/C × 1/2/3), render it on the XY sketch plane, and
// SNAP sketch clicks to gridlines so every authored wall corner carries a grid reference (A-1, B-1…).
// This is the lean authoring counterpart to the shipped grid overlay; gridline-drag recomposition via
// grid_kinematics is a follow-on leg.
(function () {
  'use strict';
  const TAG = '§GRID';

  function labelSprite(text, x, y, z0) {
    const THREE = window.THREE;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
    const cx = cv.getContext('2d'); cx.fillStyle = '#6fb0e8'; cx.font = 'bold 40px ui-monospace, monospace';
    cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(text, 32, 34);
    const tex = new THREE.CanvasTexture(cv);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.position.set(x, y, (z0 || 0) + 0.02); sp.scale.set(0.6, 0.6, 1); return sp;
  }

  const Grid = {
    // xs/ys = gridline coordinates; xlabels/ylabels = their architectural refs (A.. / 1..).
    xs: [], ys: [], xlabels: [], ylabels: [], active: false, _group: null, snapTol: 0.4, z: 0,   // z = the plane the grid is drawn/dragged on (0 = the sketch plane; a column-derived grid sits at the columns' foot — §GRID-SPAN-GATE)

    // the name on a line's bubble (C1), for what the user reads; the id (gx3 = its place in the list) stays in rows and logs
    nameOf(id) { const l = (id[1] === 'x' ? this.xlabels : this.ylabels)[+id.slice(2)]; return l == null || l === '' ? id : String(l); },

    define(spec) {
      const given = !!spec; spec = spec || {};
      this.xs = spec.xs || [0, 4, 8, 12];
      this.ys = spec.ys || [0, 3, 6];
      this.xlabels = spec.xlabels || this.xs.map((_, i) => String.fromCharCode(65 + i));   // A,B,C…
      this.ylabels = spec.ylabels || this.ys.map((_, i) => String(i + 1));                  // 1,2,3…
      if (this.snapTol == null && spec.snapTol) this.snapTol = spec.snapTol;
      this.z = (spec.z != null) ? spec.z : 0;
      this._isDefault = !given;   // §GRID-SPAN-GATE: true only for the untouched no-arg default (modeller.html boot) — a user/witness-authored grid is never replaced
      this.source = spec.source || (given ? (spec.columnDerived ? 'columns' : 'authored') : 'default');   // §GRID-OWN
      this.xreach = spec.xreach || this.xs.map(() => null); this.yreach = spec.yreach || this.ys.map(() => null);   // a stated line's own [from, to]; null = across the whole grid
      this._baseXreach = this.xreach.slice(); this._baseYreach = this.yreach.slice(); this.slanted = spec.slanted || [];
      this._columnDerived = !!spec.columnDerived;            // §GRID-SPAN-GATE: lines were measured from the building's own columns (swbGridSpec)
      this._baseXlabels = this.xlabels.slice(); this._baseYlabels = this.ylabels.slice();
      this._baseXs = this.xs.slice(); this._baseYs = this.ys.slice();   // immutable base — grid coords FOLD from this + active GEOM_GRID_MOVE deltas (M1)
      console.log(TAG + ' define xs=[' + this.xs + '] ys=[' + this.ys + '] labels=' + this.xlabels.join('') + '/' + this.ylabels.join(''));
      if (this._group) this.render();
      return this;
    },

    // §GRID-OWN (prompts/SPEC_MOVE_GRID.md §2 — Witness: W-GRID-OWN): the building's own lines in place of the untouched default: the file's stated grid (`stated`, set when the building is
    // opened), else the walker's column lines. A grid a person made is never replaced; a log whose moves were made on other lines keeps those lines (a gx / gy id is a place in a list).
    stated: null, statedRows: null,
    layOwn() {
      if (!this._isDefault) return this.source;
      const O = window.Bonsai && window.Bonsai.oplog, other = O && O.db && O._geomOps ? O._geomOps().filter(o => o.op_type === 'GEOM_GRID_MOVE' && o.parameters.gridId && o.parameters.grid !== 'stated').length : 0;
      const cols = window.swbGridSpec ? window.swbGridSpec() : null, st = this.stated;
      if (st && !other) {
        let z = cols ? cols.z : null; if (z == null) { const g = window.Bonsai.group && window.Bonsai.group(), b = g && g.children.length ? new window.THREE.Box3().setFromObject(g) : null; z = b && isFinite(b.min.z) ? b.min.z : 0; }
        this.define(Object.assign({}, st, { z }));
        console.log(TAG + '-OWN source=stated xs=' + st.xs.length + ' ys=' + st.ys.length + ' slanted=' + st.slanted.length + ' labels=' + st.xlabels.concat(st.ylabels).join(','));
      } else if (cols) { this.define(cols); console.log('§GRID-SPAN grid=column-derived xs=' + cols.xs.length + ' ys=' + cols.ys.length + ' (the walker\'s measured lattice; was the default A–D×1–3)' + (st ? ' — the file states a grid, but ' + other + ' move(s) in this log were made on these lines' : '')); }
      this.foldFromOplog();   // a moved line stands where it was moved to
      return this.source;
    },
    // the lines of GridAxes.lines(db) as a spec of this grid: those square to the page; the slanted ones are drawn, not dragged
    statedSpec(lines, GA) {
      const pick = ax => lines.filter(l => GA.axisOf(l) === ax).map(l => { const k = ax === 'X' ? 0 : 1, j = 1 - k; return { v: (l.a[k] + l.b[k]) / 2, r: [Math.min(l.a[j], l.b[j]), Math.max(l.a[j], l.b[j])], label: l.label }; }).sort((p, q) => p.v - q.v);
      const X = pick('X'), Y = pick('Y'); if (!X.length && !Y.length) return null;
      return { source: 'stated', xs: X.map(l => l.v), ys: Y.map(l => l.v), xlabels: X.map(l => l.label), ylabels: Y.map(l => l.label), xreach: X.map(l => l.r), yreach: Y.map(l => l.r), slanted: lines.filter(l => !GA.axisOf(l)).map(l => ({ a: l.a, b: l.b, label: l.label })) };
    },

    // §GRID-EXPORT (prompts/SPEC_MOVE_GRID.md §5 — Witness: W-GRID-EXPORT): the file's axis rows (`statedRows`, kept at Open, every storey's own) with each line where the log's moves have put it
    exportRows() {
      const st = this.stated, rows = this.statedRows; if (!rows || !rows.length) return null;
      const O = window.Bonsai && window.Bonsai.oplog, all = O && O.db && O._geomOps ? O._geomOps() : [], by = {}; let moved = 0;
      if (st) all.slice(0, typeof O.cursor === 'number' ? O.cursor : all.length).forEach(o => { const p = o.parameters, m = o.op_type === 'GEOM_GRID_MOVE' && p.grid === 'stated' && /^g([xy])(\d+)$/.exec(p.gridId || ''); if (m) by[p.gridId] = (by[p.gridId] || 0) + (p.delta || 0); });
      const L = Object.keys(by).map(id => { const x = id[1] === 'x', i = +id.slice(2); return { k: x ? 0 : 1, v: (x ? st.xs : st.ys)[i], label: (x ? st.xlabels : st.ylabels)[i], d: by[id] }; });
      const out = rows.map(r => { const q = Object.assign({}, r), h = L.find(l => l.label === (r.tag == null ? '' : String(r.tag).trim()) && (l.k ? Math.abs(r.y0 - l.v) < 0.02 && Math.abs(r.y1 - l.v) < 0.02 : Math.abs(r.x0 - l.v) < 0.02 && Math.abs(r.x1 - l.v) < 0.02));
        if (h) { moved++; if (h.k) { q.y0 += h.d; q.y1 += h.d; } else { q.x0 += h.d; q.x1 += h.d; } } return q; });
      return { rows: out, moved, lines: L };
    },

    // M1 fix: the authoring gridline positions are a FOLD of the op-log — the defined base + the delta of every
    // ACTIVE GEOM_GRID_MOVE (non-undone AND within the scrub cursor, the SAME set the geometry fold renders).
    // Re-derived on every op-log change so undo/redo/scrub revert the grid deterministically. Previously
    // bonsai_gridmove.commit mutated grid.xs imperatively and undo never reverted it → next snap used a stale line.
    foldFromOplog() {
      const O = window.Bonsai && window.Bonsai.oplog;
      if (!this._baseXs || !this._baseYs || !O || !O.db) return;
      const xs = this._baseXs.slice(), ys = this._baseYs.slice();
      const xl = (this._baseXlabels || this.xlabels).slice(), yl = (this._baseYlabels || this.ylabels).slice();
      const xr = (this._baseXreach || []).slice(), yr = (this._baseYreach || []).slice();
      const ops = O._geomOps ? O._geomOps() : [];
      const upto = (typeof O.cursor === 'number') ? Math.min(O.cursor, ops.length) : ops.length;
      const splitSeen = {};
      for (let i = 0; i < upto; i++) {
        const op = ops[i]; if (!op) continue;
        const p = op.parameters || {};
        // §GRID-SPAN-GATE: "Add one more" lands a column line as GEOM_INSERT rows carrying params.spanSplit
        // {id,axis,index,pos} — folded here IN OP ORDER so later gx/gy indices (recorded at their commit time) stay right.
        if (op.op_type === 'GEOM_INSERT' && p.spanSplit) {
          const sp = p.spanSplit; if (splitSeen[sp.id]) continue; splitSeen[sp.id] = 1;
          const arr = sp.axis === 'x' ? xs : ys, lab = sp.axis === 'x' ? xl : yl;
          if (sp.index >= 0 && sp.index <= arr.length) { (sp.axis === 'x' ? xr : yr).splice(sp.index, 0, null); arr.splice(sp.index, 0, sp.pos); lab.splice(sp.index, 0, (lab[sp.index - 1] || '') + '.5'); }
          continue;
        }
        // §D89 (DXF2BIM_FOUNDATION_LANE.md): "add a bay" lands as GEOM_INSERT rows carrying params.bayCopy {id,axis,index,pos,pitch,dir} — the lines beyond
        // the hinge shift by the pitch and the new line goes in at `index` (its label = the hinge line's + 'A'), once per gesture, in op order.
        if (op.op_type === 'GEOM_INSERT' && p.bayCopy) {
          const bc = p.bayCopy; if (splitSeen[bc.id]) continue; splitSeen[bc.id] = 1;
          const arr = bc.axis === 'x' ? xs : ys, lab = bc.axis === 'x' ? xl : yl, hinge = bc.pos - bc.dir * bc.pitch;
          for (let j = 0; j < arr.length; j++) if (bc.dir > 0 ? arr[j] > hinge + 1e-6 : arr[j] < hinge - 1e-6) arr[j] += bc.dir * bc.pitch;
          if (bc.index >= 0 && bc.index <= arr.length) { const hl = lab[bc.dir > 0 ? bc.index - 1 : bc.index] || ''; (bc.axis === 'x' ? xr : yr).splice(bc.index, 0, null); arr.splice(bc.index, 0, bc.pos); lab.splice(bc.index, 0, hl + 'A'); }
          continue;
        }
        if (op.op_type !== 'GEOM_GRID_MOVE') continue;
        const mm = /^g([xy])(\d+)$/.exec(p.gridId || '');
        if (!mm || !p.delta) continue;
        const arr = mm[1] === 'x' ? xs : ys, idx = +mm[2];
        if (idx >= 0 && idx < arr.length) arr[idx] += p.delta;
      }
      const changed = xs.length !== this.xs.length || ys.length !== this.ys.length ||
        xs.some((v, i) => v !== this.xs[i]) || ys.some((v, i) => v !== this.ys[i]);
      this.xs = xs; this.ys = ys; this.xlabels = xl; this.ylabels = yl; this.xreach = xr; this.yreach = yr;
      if (changed && this._group && this.active) this.render();   // only rebuild lines when a grid coord actually moved
    },

    render() {
      const THREE = window.THREE; if (!THREE || !window.A || !window.A.scene) return;
      if (!this.xs.length) this.define();
      if (!this._group) { this._group = new THREE.Group(); this._group.name = 'BonsaiGrid'; window.A.scene.add(this._group); }
      while (this._group.children.length) this._group.remove(this._group.children[0]);
      const mat = new THREE.LineBasicMaterial({ color: 0x35506e });
      const line = (a, b, m) => this._group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a[0], a[1], this.z), new THREE.Vector3(b[0], b[1], this.z)]), m || mat));
      this.xs.forEach((x, i) => { const r = this.span('x', i); line([x, r[0]], [x, r[1]]); this._group.add(labelSprite(this.xlabels[i], x, r[0] - 0.6, this.z)); });
      this.ys.forEach((y, j) => { const r = this.span('y', j); line([r[0], y], [r[1], y]); this._group.add(labelSprite(this.ylabels[j], r[0] - 0.6, y, this.z)); });
      if (this.slanted.length) { const faint = new THREE.LineBasicMaterial({ color: 0x35506e, transparent: true, opacity: 0.4 }); this.slanted.forEach(l => { line(l.a, l.b, faint); this._group.add(labelSprite(l.label, l.a[0], l.a[1] - 0.6, this.z)); }); }
      console.log(TAG + ' render lines=' + (this.xs.length + this.ys.length));
    },

    // where a line runs along itself: its own reach, else from the first to the last line across it
    span(axis, i) { const r = (axis === 'x' ? this.xreach : this.yreach)[i], o = axis === 'x' ? this.ys : this.xs; return r || [o.length ? o[0] : 0, o.length ? o[o.length - 1] : 0]; },

    show(on) {
      this.active = on !== false;
      if (this.active) this.render(); else if (this._group) this._group.visible = false;
      if (this.active && this._group) this._group.visible = true;
      return this.active;
    },

    _nearest(v, arr) {
      let bi = 0, bd = Infinity;
      arr.forEach((a, i) => { const d = Math.abs(a - v); if (d < bd) { bd = d; bi = i; } });
      return { i: bi, d: bd, v: arr[bi] };
    },

    // Snap a point to the nearest gridlines (independently per axis, within snapTol). Returns the
    // snapped coords + the architectural grid reference of any axis that snapped (the 2D correlation).
    snap(x, y) {
      if (!this.active || !this.xs.length) return { x, y, ref: null, snappedX: false, snappedY: false };
      const nx = this._nearest(x, this.xs), ny = this._nearest(y, this.ys);
      const sx = nx.d <= this.snapTol, sy = ny.d <= this.snapTol;
      const ox = sx ? nx.v : x, oy = sy ? ny.v : y;
      const ref = (sx ? this.xlabels[nx.i] : '·') + '-' + (sy ? this.ylabels[ny.i] : '·');
      return { x: ox, y: oy, ref, snappedX: sx, snappedY: sy };
    },

    // Which gridlines does a coordinate lie on (exact)? Used to report a wall's grid correlation.
    refAt(x, y, tol) {
      tol = tol || 1e-6;
      const xi = this.xs.findIndex(a => Math.abs(a - x) <= tol);
      const yi = this.ys.findIndex(a => Math.abs(a - y) <= tol);
      return { x: xi >= 0 ? this.xlabels[xi] : null, y: yi >= 0 ? this.ylabels[yi] : null };
    }
  };

  window.Bonsai = window.Bonsai || {};
  window.Bonsai.grid = Grid;
  // Re-derive grid coords from the op-log on every change (commit/undo/redo/delete/clear/reload all _emit this).
  // Scrub does NOT _emit → scrubToShared calls foldFromOplog directly at its call site.
  window.addEventListener('bonsai:oplog', () => { try { Grid.foldFromOplog(); } catch (e) {} });
  console.log(TAG + ' module loaded');
})();
