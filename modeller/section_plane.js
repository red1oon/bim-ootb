// SPDX-License-Identifier: MIT
// section_plane.js — §SECTION the Modeller's section cut (prompts/SPEC_DESIGNER_PARITY.md §9a — Witness: W-SECTION-CUT). Read the log after every run.
// A VIEW, not an edit: no op-log row, no undo entry; Save and export are untouched. Loaded on the first click of #b-section (BROWSER_BOOT_WEIGHT rule 4).
// The mechanism is the Viewer's (viewer/grid_views.js applyFloorClip): ONE THREE.Plane and THREE's own clipping. The Viewer sets it per material because
// it fades and hides some classes; the Modeller clips everything, so the plane is set renderer-wide (renderer.clippingPlanes): every mesh an edit, an
// undo or a paste builds after the cut is clipped too, with no re-apply hook to forget. THREE keeps a point when plane.distanceToPoint(p) >= 0:
//   plan       normal (0, 0, −1), constant z   → keeps z ≤ cut   (the Viewer's floor cut, Z-up)
//   section X  normal (−1, 0, 0), constant x   → keeps x ≤ cut
//   section Y  normal (0, −1, 0), constant y   → keeps y ≤ cut
// Picking: kept(point) is the ONE predicate pickAt / the drawing tools' own pick / the marquee ask, so a click never selects what is not drawn.
// Log tag §SECTION.
(function () {
  'use strict';
  const TAG = '§SECTION', MODES = ['off', 'plan', 'x', 'y'], LABEL = { off: 'Off', plan: 'Plan', x: 'Section X', y: 'Section Y' };
  const AXIS = { plan: 2, x: 0, y: 1 }, PLAN_OFFSET = 1.0;   // the Viewer's DEFAULT_CUT_OFFSET (viewer/section_cut.js): a plan cut 1 m above the floor
  const S = {
    mode: 'off', value: null, plane: null, ctx: null,
    // the scene's box over the Bonsai meshes that are drawn (visible, not an anchor) — the plan default and the vertical cuts' centre
    sceneBox() {
      const THREE = this.ctx.THREE, g = window.Bonsai && window.Bonsai.group && window.Bonsai.group(); if (!g) return null;
      const b = new THREE.Box3(); let n = 0;
      for (const m of g.children) { if (!m.isMesh || !m.visible || (m.userData && m.userData.anchor)) continue; const mb = new THREE.Box3().setFromObject(m); if (isFinite(mb.min.x)) { b.union(mb); n++; } }
      return n ? b : null;
    },
    // the floor a plan cut stands on: the level most elements stand on (the commonest element base z, 1 cm bins; a tie → the lower), read off the
    // drawn meshes — the lowest z would cut through the footings, and the Modeller has no active level yet (z = 0 is not every model's floor)
    floorZ() {
      const THREE = this.ctx.THREE, g = window.Bonsai.group(), bins = new Map();
      for (const m of g.children) { if (!m.isMesh || !m.visible || (m.userData && m.userData.anchor)) continue; const mb = new THREE.Box3().setFromObject(m); if (!isFinite(mb.min.z)) continue;
        const k = Math.round(mb.min.z * 100); bins.set(k, (bins.get(k) || 0) + 1); }
      let best = null; bins.forEach((n, k) => { if (!best || n > best.n || (n === best.n && k < best.k)) best = { k, n }; });
      return best ? { z: best.k / 100, n: best.n, bins: bins.size } : null;
    },
    defaultValue(mode) {
      const b = this.sceneBox(); if (!b) return null;
      if (mode === 'plan') { const f = this.floorZ(); console.log(TAG + ' floor z=' + f.z.toFixed(2) + ' (' + f.n + ' elements stand there, of ' + f.bins + ' base levels) + ' + PLAN_OFFSET + ' m'); return f.z + PLAN_OFFSET; }
      return mode === 'x' ? (b.min.x + b.max.x) / 2 : (b.min.y + b.max.y) / 2;
    },
    /** Where a plan cut of a level at height z stands. */
    planAt(z) { return z + PLAN_OFFSET; },
    // set(mode, value?) — value null = the default for that mode
    set(mode, value) {
      const C = this.ctx, THREE = C.THREE, R = C.renderer;
      if (mode === 'off') {
        this.mode = 'off'; this.value = null; this.plane = null; R.clippingPlanes = []; this._sync();
        console.log(TAG + ' off (nothing clipped)'); C.setStat('section off'); return { ok: true, mode: 'off' };
      }
      if (!MODES.includes(mode)) return { ok: false, reason: 'section-mode', why: 'no section mode ' + mode };
      const v = value != null ? +value : this.defaultValue(mode);
      if (v == null) { console.log(TAG + '-REFUSE reason=section-no-scene (nothing on screen to cut)'); C.setStat('⛔ section: nothing on screen to cut'); return { ok: false, reason: 'section-no-scene' }; }
      if (!isFinite(v)) { console.log(TAG + '-REFUSE reason=section-not-a-number value=' + value); C.setStat('⛔ section: the position must be a number (m)'); return { ok: false, reason: 'section-not-a-number' }; }
      const k = AXIS[mode], n = [0, 0, 0]; n[k] = -1;
      this.mode = mode; this.value = v; this.plane = new THREE.Plane(new THREE.Vector3(n[0], n[1], n[2]), v);
      R.clippingPlanes = [this.plane]; this._sync();
      const ax = 'xyz'[k];
      console.log(TAG + ' ' + mode + ' at ' + ax + '=' + v.toFixed(3) + ' normal=(' + n.join(',') + ') constant=' + v.toFixed(6) + ' (kept: ' + ax + ' <= ' + v.toFixed(3) + ')');
      C.setStat('section: ' + LABEL[mode].toLowerCase() + ' at ' + ax + ' = ' + v.toFixed(3) + ' m (beyond: ' + ax + ' > ' + v.toFixed(3) + ' hidden) · type a position, Enter');
      return { ok: true, mode, value: v };
    },
    cycle() { return this.set(MODES[(MODES.indexOf(this.mode) + 1) % MODES.length]); },
    // is this world point drawn? (true when there is no cut)
    kept(p) { if (!this.plane || !p) return true; return this.plane.distanceToPoint(p) >= -1e-6; },
    // is this world box wholly beyond the cut? (box: THREE.Box3)
    beyond(b) { if (!this.plane || !b) return false; const k = AXIS[this.mode]; return (k === 0 ? b.min.x : k === 1 ? b.min.y : b.min.z) > this.value + 1e-6; },
    _sync() {
      const C = this.ctx, on = this.mode !== 'off';
      if (C.btn) { C.btn.classList.toggle('on', on); const sp = C.btn.querySelector('span'); if (sp) sp.textContent = on ? LABEL[this.mode] : 'Section'; }
      if (C.field) { C.field.style.display = on ? '' : 'none'; if (on) C.field.value = (+this.value).toFixed(3); }
      if (C.requestRender) C.requestRender();
    },
    init(ctx) { this.ctx = ctx; return this; },
  };
  window.SectionPlane = S;
  console.log(TAG + ' section_plane.js loaded');
})();
