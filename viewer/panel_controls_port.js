// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — prompts/NLP_GUIDED_CATEGORIES.md "G17 (B)"; witness nl/tests/witness_controls.js (read its log). LAZY (APP.lazy('nlcontrols'), loaded by viewer/nlp.js when the NL tab first asks for `controls`): everything the NL tab needs and the canvas never does —
// list / all / apply (validate, run the control's own set(), read the value BACK) / sync (announce a change nobody notified: a key, a row click) + the `bim-nl` messages controls → controls-result, set → controls-state, and controls-state on every canvas-side change.
// It reads the registry (window.PanelControls, viewer/panel_controls.js) only when called, never at load.
(function (root) {
  'use strict';
  var seen = {}, wired = false, tm = 0;
  var PC = function () { return root.PanelControls; }, num = function (x) { return typeof x === 'function' ? x() : x; }, up = function (c) { try { return c.available ? !!c.available() : true; } catch (e) { return false; } };
  function view(c) {
    var v = null; try { v = c.get(); } catch (e) { v = null; }
    var o = { id: c.id, label: c.label, type: c.type, value: v, available: up(c) };
    if (c.type === 'range') { o.min = num(c.min); o.max = num(c.max); o.step = num(c.step) || 1; } if (c.type === 'choice') o.options = c.options.map(function (x) { return { value: x.value, label: x.label }; });
    return o;
  }
  function list(f) { return (PC().reg[f] || []).map(view); }
  function all() { var o = {}; Object.keys(PC().reg).forEach(function (f) { o[f] = list(f); }); return o; }
  function apply(f, id, v) {
    var c = PC().find(f, id); if (!c) return { error: 'no such control' };
    var cur = function () { return view(c).value; }, bad = function (m) { return { error: m, value: cur() }; };
    if (!up(c)) return bad('not available now');
    if (c.type === 'toggle' && typeof v !== 'boolean') return bad('a toggle takes true or false');
    if (c.type === 'range') { var lo = num(c.min), hi = num(c.max); if (typeof v !== 'number' || !isFinite(v) || v < lo || v > hi) return bad('a number from ' + lo + ' to ' + hi); }
    if (c.type === 'choice' && !c.options.some(function (x) { return x.value === v; })) return bad('one of ' + c.options.map(function (x) { return x.label; }).join(' / '));
    PC().q++; try { c.set(v); } catch (e) { PC().q--; return bad(String(e && e.message || e)); } PC().q--;
    var now = cur(), ok = c.type === 'range' ? Math.abs(now - v) <= (num(c.step) || 1) / 2 + 1e-9 : now === v;
    PC().notify(f, id); return ok ? { value: now } : bad('not applied: it reads ' + now);
  }
  function sync() {
    Object.keys(PC().reg).forEach(function (f) { PC().reg[f].forEach(function (c) { var k = f + '\u0000' + c.id, v = JSON.stringify(view(c).value); if (k in seen && seen[k] !== v) PC().notify(f, c.id); else seen[k] = v; }); });
  }
  // ── the port: feature NAME (as viewer/nlp.js _linkFeature) ⇄ registry id (the action's id) ──
  var acts = function () { return root._mainPillActions || []; }, nameOf = function (a) { return a.name || (a.id ? a.id.charAt(0).toUpperCase() + a.id.slice(1) : ''); };
  function idOf(name) { var k = String(name).trim().toLowerCase(), l = acts(); for (var i = 0; i < l.length; i++) if (l[i] && nameOf(l[i]).toLowerCase() === k) return l[i].id; return null; }
  function handle(m, post) {
    if (m.type === 'help') {   // "Help me" (G17): the viewer's own help for questions = Find, in Ask mode
      var A = root.APP || {}, ok = typeof A.openFindPanel === 'function';
      if (ok) { A.openFindPanel(''); var b = root.document && root.document.querySelector('#find-mode-ask'); if (b) b.click(); }
      return post(ok ? { type: 'asked', q: 'help me', summary: 'opened Find \u203a Ask', from: 'viewer' } : { type: 'asked', q: 'help me', error: 'no help panel here', from: 'viewer' });
    }
    if (!wired) { wired = true; sync();   // seeds the snapshot; from now on a key / pointer event re-reads every control (debounced) and a canvas change reaches the NL tab
      PC().onChange(function (f, id, v) { seen[f + '\u0000' + id] = JSON.stringify(v); var a = acts().filter(function (x) { return x && x.id === f; })[0]; if (a) post({ type: 'controls-state', feature: nameOf(a), control: id, value: v, ctl: list(f).filter(function (x) { return x.id === id; })[0] || null, error: null, from: 'viewer', app: 'viewer' }); });
      var d = root.document; if (d) ['keyup', 'pointerup'].forEach(function (t) { d.addEventListener(t, function () { if (!tm) tm = setTimeout(function () { tm = 0; sync(); }, 300); }, true); }); }
    if (m.type === 'controls') { var out = {}, al = all(); acts().forEach(function (a) { if (a && al[a.id] && !(a.platform === 'desktop' && root._isMobile)) out[nameOf(a)] = al[a.id]; });
      post({ type: 'controls-result', id: m.id, from: 'viewer', app: 'viewer', features: out }); return; }
    if (m.type === 'set') { var fid = idOf(m.feature), r = fid ? apply(fid, String(m.control), m.value) : { error: 'no such feature' };
      post({ type: 'controls-state', feature: m.feature, control: m.control, value: r.value === undefined ? null : r.value, ctl: fid ? list(fid).filter(function (x) { return x.id === m.control; })[0] || null : null, error: r.error || null, from: 'viewer', app: 'viewer' }); }
  }
  var api = { list: list, all: all, apply: apply, sync: sync, handle: handle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NlControls = api;
})(typeof window !== 'undefined' ? window : globalThis);
