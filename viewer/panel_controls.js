// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — NLP_GUIDED_CATEGORIES.md "G17 (B)"; witness nl/tests/witness_controls.js. Boot-sized registry: declare(feature, {id, label, type:'toggle'|'range'|'choice', min, max, step, options, get, set, available}); notify; onChange. Rest: panel_controls_port.js (lazy).
(function (root) {
  'use strict';
  var reg = {}, subs = [], api = { q: 0 };
  function find(f, id) { var l = reg[f] || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  api.declare = function (f, c) {
    if (!f || !c || !c.id || !c.label || typeof c.get !== 'function' || typeof c.set !== 'function' || !/^(toggle|range|choice)$/.test(c.type)) return false;
    var l = reg[f] || (reg[f] = []), i = l.indexOf(find(f, c.id)); if (i >= 0) l[i] = c; else l.push(c); return true;
  };
  api.notify = function (f, id) {
    if (api.q || !find(f, id)) return; var v = null; try { v = find(f, id).get(); } catch (e) { v = null; }
    subs.slice().forEach(function (fn) { try { fn(f, id, v); } catch (e) { /* never breaks the panel */ } });
  };
  api.onChange = function (fn) { subs.push(fn); }; api.reg = reg; api.find = find;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PanelControls = api;
})(typeof window !== 'undefined' ? window : null);
