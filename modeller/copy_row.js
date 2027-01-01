// SPDX-License-Identifier: MIT
// copy_row.js — §ROW the selected elements repeated in a line (prompts/SPEC_REVIT_LENS.md §11.3 — Witness: W-ROW-OF-COPIES). Read the log after every run.
// Loaded at the first press of the Row button. What is here is the boxes, the lights that show where the copies go, and the steps; each copy is made by the ONE copy path
// (clipboard.js build, through Bonsai.clipboard.pasteRow), all in one gesture. Nothing remembers the row afterwards: the copies are elements like any other.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CopyRow = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§ROW', MOST = 2000, SHOWN = 100, FIELDS = [['n', 'How many', 'The number in the row, the selected one counted'], ['x', 'Along X', 'How far apart along X; a minus sign goes the other way'], ['y', 'Along Y', 'How far apart along Y; a minus sign goes the other way'], ['z', 'Up', 'How much higher each one stands; a minus sign goes down']];
  /** Where the copies go: { shifts: [[dx, dy, dz], …] } for the second to the last, or { reason, why }. v = { n, x, y, z, last: the distance is the whole way }, size = how many elements are selected. */
  function steps(v, size) {
    if (!size) return { reason: 'nothing-selected', why: 'Select what is to be repeated first.' };
    if (!(v.n >= 2) || v.n % 1) return { reason: 'too-few', why: 'How many: type a whole number, 2 or more (the selected one counts).' };
    if (![v.x, v.y, v.z].every(isFinite)) return { reason: 'no-size', why: 'Type the distances in metres, as 4.2 or -4.2.' };
    if (Math.hypot(v.x, v.y, v.z) < 1e-3) return { reason: 'no-distance', why: 'Type how far apart they stand, or click where the second one goes.' };
    if ((v.n - 1) * size > MOST) return { reason: 'too-many', why: 'That makes ' + (v.n - 1) * size + ' elements; one row takes ' + MOST + ' at most.' };
    var k = v.last ? 1 / (v.n - 1) : 1, out = [], r = function (q) { return +q.toFixed(9); };
    for (var i = 1; i < v.n; i++) out.push([r(v.x * k * i), r(v.y * k * i), r(v.z * k * i)]);
    return { shifts: out };
  }

  // ---- browser only below ----
  var ctx = null, box = null, fids = null, light = null, grp = null, down = null;
  function field(k) { return box.querySelector('[data-row="' + k + '"]'); }
  function read() { var v = { last: field('last').checked }; FIELDS.forEach(function (f) { var t = field(f[0]).value.trim(), m = /^-\s*/.exec(t); v[f[0]] = f[0] === 'n' ? (/^\d+$/.test(t) ? +t : NaN) : t === '' ? 0 : (m ? -1 : 1) * ctx.metres(m ? t.slice(m[0].length) : t); }); return v; }
  function wipe() { if (grp) ctx.scene.remove(grp); grp = null; if (window.A && window.A.requestRender) window.A.requestRender(); }
  function draw() {
    wipe(); if (!fids) return; var s = steps(read(), fids.length); if (!s.shifts) return; grp = new ctx.THREE.Group(); grp.name = 'row-of-copies';
    s.shifts.slice(0, SHOWN).forEach(function (q) { var m = light.ghost.clone(); m.position.set(q[0], q[1], q[2]); grp.add(m); }); ctx.scene.add(grp);
  }
  function key(e) {
    if (!fids) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); toggle(false); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); make(); }
  }
  function init(c) {
    ctx = c; box = document.createElement('div'); box.id = 'dim-row-copies'; box.style.cssText = 'display:none;pointer-events:auto;gap:6px;align-items:center;background:#13151a;border:1px solid #ffb74d;border-radius:5px;padding:1px 7px;color:#9aa3b2;font-size:11px;white-space:nowrap';
    FIELDS.forEach(function (f) { var l = document.createElement('label'), i = document.createElement('input'); i.dataset.row = f[0]; i.setAttribute('aria-label', f[1]); i.title = f[2] + '. Enter makes the row, Escape leaves'; i.style.cssText = 'width:' + (f[0] === 'n' ? 32 : 48) + 'px;box-sizing:border-box;background:#0e1014;border:1px solid #2c303a;border-radius:4px;color:#e6e9f0;padding:4px;font-size:11px;outline:none'; l.append(f[1] + ' ', i, f[0] === 'n' ? '' : ' m');
      i.addEventListener('focus', function () { i.select(); }); box.appendChild(l); });
    var t = document.createElement('label'), k = document.createElement('input'); k.type = 'checkbox'; k.dataset.row = 'last'; k.style.verticalAlign = 'middle'; t.title = 'Ticked: the distance is from the first to the last, and the others stand evenly between'; t.append(k, ' to the last one'); box.appendChild(t);
    box.addEventListener('input', draw); box.addEventListener('keydown', key); c.row.insertBefore(box, c.row.firstChild);
    window.addEventListener('keydown', function (e) { if (fids && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) key(e); }, true);
    window.addEventListener('dagevu:select', function () { if (fids && String(ctx.selected()) !== String(fids)) toggle(false); });
    window.addEventListener('bonsai:oplog', function () { if (fids && !fids.every(function (f) { return window.Bonsai.meshFor(f); })) toggle(false); });
    c.canvas.addEventListener('pointerdown', function (e) { down = fids && e.button === 0 ? [e.clientX, e.clientY] : null; });   // a drag still turns the view: only a click points
    c.canvas.addEventListener('pointerup', function (e) { var d = down; down = null; if (fids && d && Math.abs(e.clientX - d[0]) + Math.abs(e.clientY - d[1]) <= 4) point(e.clientX, e.clientY); });
  }
  /** A click: the middle of the second one (of the last one, with the tick) goes there. */
  function point(cx, cy) {
    var h = light.held, q = ctx.planAt(cx, cy, h[4]); if (!q) return; var r = function (v) { return String(+v.toFixed(4)); };
    field('x').value = r(q[0] - (h[0] + h[1]) / 2); field('y').value = r(q[1] - (h[2] + h[3]) / 2); draw(); field('n').focus(); console.log(TAG + ' pointed x=' + field('x').value + ' y=' + field('y').value);
  }
  async function make() {
    var v = read(), f = fids, s = steps(v, f.length); if (!s.shifts) { console.log(TAG + '-REFUSE reason=' + s.reason + ' (nothing committed)'); ctx.setStat('⛔ ' + s.why); ctx.toast('⛔ ' + s.why, 'error'); return s; }
    toggle(false); var r = await ctx.paste(f, s.shifts); if (!r.ok) { ctx.toast('⛔ ' + r.why, 'error'); return r; }
    console.log(TAG + ' commit of=' + f.length + ' in-row=' + v.n + ' step=' + s.shifts[0] + ' elements=' + r.items.length + ' gid=' + r.gid); if (!r.uncut.length && !r.gate) ctx.setStat('A row of ' + v.n + ': ' + r.items.length + ' element' + (r.items.length > 1 ? 's' : '') + ' made (Ctrl+Z takes them all back)'); return r;
  }
  /** @param {boolean} [on] @returns {boolean} open now */
  function toggle(on) {
    if (on === undefined) on = !fids;
    if (on) {
      var L = ctx.selected(); light = L.length ? ctx.ghostOf(L) : null; if (!light) { ctx.setStat('Row: ' + steps({}, 0).why); return false; }
      fids = L; FIELDS.forEach(function (f) { field(f[0]).value = f[0] === 'n' ? '2' : ''; }); field('last').checked = false; box.style.display = 'flex'; field('n').focus();
      ctx.setStat('Row: type how many and how far apart, or click where the second one goes; then Enter'); console.log(TAG + ' open fids=' + L.join(','));
    } else if (fids) { fids = null; box.style.display = 'none'; wipe(); light.ghost.geometry.dispose(); light.ghost.material.dispose(); light = null; if (box.contains(document.activeElement)) document.activeElement.blur(); console.log(TAG + ' closed'); }
    ctx.btn.classList.toggle('on', on); ctx.applyCursor(); return on;
  }
  return { steps: steps, init: init, toggle: toggle, get active() { return !!fids; } };
});
