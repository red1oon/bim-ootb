// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// cable_way_view.js: what a PHONE shows when the address of a cable's order line is opened (the row of a day sheet, on screen or in its PDF): the cable lit from panel to panel, its metres in words, and one button that takes the person
// along it, waypoint by waypoint, each with the name of the part the cable lies in and the metres so far.
// Spec: bim-compiler prompts/datacentre_cabling.md §B9. Witness: viewer/tests/witness_cable_phone.js (W-CABLE-PHONE). READ THE LOG: §CABLE_WAY open= / step= / hand= / tap= / closed.
// LOADED by APP.lazy('cableway'), asked by A.applyFindScope (viewer/nf_panel_search.js) on a phone, for a cable; never at page start, never on a desk.
// Nothing of it is a second mechanism: the line, the zoom and the words are Find's own (A.showCable, viewer/nf_trees.js), the walk is the Viewer's turn-by-turn walk (A.walkAlong, viewer/navigate_engine.js), the waypoints are
// common/cable_way.js's. The camera stays in the person's fingers: a touch rests the walk, the button goes on with it.
(function () {
  'use strict';
  var REST_MS = 1400, TALL = 'min-height:48px;border:0;border-radius:10px;font:600 17px sans-serif;cursor:pointer;';
  function t(k, d) { return (typeof _TRL !== 'undefined' && _TRL[k]) || d; }
  function m1(v) { return v.toFixed(1) + ' m'; }

  window.setupCableWay = function (A) {
    var S = null;      // the cable on the screen: {guid, run, way, timer, hand}

    function el(id) { return document.getElementById(id); }
    function card() {
      var d = el('cable-way'); if (d) return d;
      d = document.createElement('div'); d.id = 'cable-way';
      d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 104px);z-index:299;max-width:520px;box-sizing:border-box;padding:10px 12px;border-radius:12px;' +
        'background:rgba(0,0,0,.8);color:#fff;font:500 16px/1.4 sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.45);pointer-events:auto';
      d.innerHTML = '<div id="cable-way-text" style="padding-right:40px"></div><div id="cable-way-tap" style="color:#ffd400"></div><div id="cable-way-buttons" style="display:flex;gap:8px;margin-top:8px"></div>' +
        '<button type="button" id="cable-way-close" style="position:absolute;top:2px;right:2px;width:44px;height:44px;border:0;background:transparent;color:#fff;font:600 24px sans-serif;cursor:pointer">×</button>';
      ['pointerdown', 'pointerup'].forEach(function (k) { d.addEventListener(k, function (e) { e.stopPropagation(); }); });
      document.body.appendChild(d); el('cable-way-close').setAttribute('aria-label', t('ui_close', 'Close')); el('cable-way-close').onclick = function () { close('button'); };
      return d;
    }
    function buttons(list) {
      var b = el('cable-way-buttons'); b.innerHTML = '';
      list.forEach(function (x) { var q = document.createElement('button'); q.type = 'button'; q.id = x[0]; q.textContent = x[1]; q.disabled = !!x[3];
        q.style.cssText = TALL + (x[4] ? 'flex:1;background:#ff9100;color:#000' : 'min-width:64px;background:#2c3a4a;color:#fff') + (x[3] ? ';opacity:.4' : ''); q.onclick = x[2]; b.appendChild(q); });
    }
    function nameOf(guid) { var r = guid ? A.dbQuery('SELECT element_name FROM elements_meta WHERE guid = ?', [guid]) : []; return (r.length && r[0][0]) || t('ui_cable_way_noname', 'a part without a name'); }

    // ── the walk ──
    function rest() { if (S && S.timer) { clearTimeout(S.timer); S.timer = null; } }
    function pause() { S.playing = false; rest(); }
    function go() { rest(); S.timer = setTimeout(function () { S.timer = null; A.advanceNavStep(); }, REST_MS); }
    function bar(i) {
      var last = i === S.way.stops.length - 1;
      buttons([['cable-way-back', '‹', function () { pause(); A.goBackStep(); }, i === 0],
        last ? ['cable-way-go', t('ui_cable_way_again', 'Walk it again'), start, false, true]
          : S.timer ? ['cable-way-go', t('ui_cable_way_pause', 'Pause'), function () { pause(); bar(A.navCurrentStep); }, false, true] : ['cable-way-go', t('ui_cable_way_on', 'Go on'), function () { S.playing = true; A.advanceNavStep(); }, false, true],
        ['cable-way-next', '›', function () { pause(); A.advanceNavStep(); }, last]]);
    }
    function step(i) {
      var w = S.way, s = w.stops[i], last = i === w.stops.length - 1, text = el('cable-way-text');
      if (S.playing && !last) go(); else rest();
      text.innerHTML = ''; [nameOf(s.part), t('ui_cable_way_far', '{m} of {all} · place {i} of {n}').replace('{m}', m1(s.m)).replace('{all}', m1(w.metres)).replace('{i}', i + 1).replace('{n}', w.stops.length)].concat(last && S.end ? [t('ui_cable_way_end', 'and {m} left at each end.').replace('{m}', m1(S.end))] : [])
        .forEach(function (x, k) { var d = document.createElement('div'); d.textContent = x; if (!k) d.style.cssText = 'font-size:20px;font-weight:700;color:#ffb74d'; text.appendChild(d); });
      el('cable-way-tap').textContent = '';
      light(s.part); bar(i);
      console.log('§CABLE_WAY step=' + (i + 1) + '/' + w.stops.length + ' part=' + s.part + ' m=' + s.m.toFixed(3) + ' at=' + [s.x, s.y, s.z].join(','));
    }
    function light(part) { A.focusElement(new Set([S.guid].concat(part && part !== S.guid ? [part] : [])), { item: true, frame: false }); }      // the cable and the one part, never the part alone
    function start() {
      S.playing = true;
      A.walkAlong({ waypoints: S.way.stops, near_m: 4, onStep: step, onStop: function () { if (S) pause(); } });
    }

    // ── the fingers ──
    function away() { return A.camera.position.distanceTo(A.controls.target); }
    function handOn() { if (!S) return; if (S.timer) { pause(); bar(A.navCurrentStep); } clearTimeout(S.up); if (!S.hand) S.hand = { d: away(), q: A.camera.quaternion.clone() }; }
    // two fingers never leave the glass at one moment: a touch is over when nothing has touched for a little while
    function handOff() { if (!S) return; clearTimeout(S.up); S.up = setTimeout(handSaid, 250); }
    function handSaid() { if (!S || !S.hand) return; var h = S.hand; S.hand = null; console.log('§CABLE_WAY hand=1 away_m=' + h.d.toFixed(2) + '>' + away().toFixed(2) + ' turned_deg=' + (A.camera.quaternion.angleTo(h.q) * 180 / Math.PI).toFixed(1) + ' step=' + (A.navActive ? A.navCurrentStep + 1 : 0)); }
    // a tap on the model while a cable is shown (viewer/picking.js): the part is named here and lit beside the cable. The other parts are faint and a tap goes through them, so most taps land on the cable: then the part is named
    // that the cable lies in THERE, by the stretch of the way nearest to the finger. guid null = beside everything: the cable stays as it is
    function partAt(point) {
      var best = Infinity, at = null, w = S.way ? S.way.stops : []; w.slice(0, -1).forEach(function (a, i) {
        var p = A.ifc2three(a.x, a.y, a.z), q = A.ifc2three(w[i + 1].x, w[i + 1].y, w[i + 1].z), d = [q.x - p.x, q.y - p.y, q.z - p.z], v = [point.x - p.x, point.y - p.y, point.z - p.z], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
        var t01 = l ? Math.max(0, Math.min(1, (d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / l)) : 0, m = Math.hypot(v[0] - d[0] * t01, v[1] - d[1] * t01, v[2] - d[2] * t01); if (a.part && m < best) { best = m; at = a; } });
      return at;
    }
    function tapped(guid, point) {
      if (!S) return false; if (S.timer) { pause(); bar(A.navCurrentStep); }
      if (!guid) { console.log('§CABLE_WAY tap=none'); return true; }
      var s = guid === S.guid ? partAt(point) : (S.way ? S.way.stops : []).filter(function (x) { return x.part === guid; })[0] || null, p = guid === S.guid && s ? s.part : guid;
      el('cable-way-tap').textContent = nameOf(p) + ' · ' + (s ? t('ui_cable_way_at', 'on the way, at {m}').replace('{m}', m1(s.m)) : t('ui_cable_way_off', 'not on this way'));
      light(p); console.log('§CABLE_WAY tap=' + p + ' on_way=' + (s ? 1 : 0) + ' at=' + (point ? [point.x, point.y, point.z].map(function (v) { return v.toFixed(3); }).join(',') : '') + ' said=' + JSON.stringify(el('cable-way-tap').textContent)); return true;
    }

    function close(why) {
      if (!S) return; rest(); var was = S.guid; if (A.navActive) A.stopNavigation(); S = null; A._cableTap = null; A.controls.removeEventListener('start', handOn); A.controls.removeEventListener('end', handOff);
      A.clearRoutePoints('cable'); if (A.clearFocusElement) A.clearFocusElement(); var d = el('cable-way'); if (d) d.style.display = 'none'; if (A.markDirty) A.markDirty(); console.log('§CABLE_WAY closed=' + was + ' why=' + why);
    }

    // the lowest place of the way on the screen once the camera stands where it is flying to (-1 = the lower edge)
    function lowest(c) {
      if (!c.eye) return 0; var cam = A.camera.clone(), lo = 1; cam.position.copy(c.eye); cam.lookAt(c.centre); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      c.points.forEach(function (p) { var q = A.ifc2three(p.x, p.y, p.z); lo = Math.min(lo, new THREE.Vector3(q.x, q.y, q.z).project(cam).y); }); return lo;
    }

    /** Shows one cable on this screen. False = the file has no walked way for this element, and nothing is shown. */
    A.openCableWay = function (guid) {
      close('new'); var d = card(), text = el('cable-way-text');
      var show = function (mult) { var c = A.showCable(guid, text, mult); Array.from(text.children).forEach(function (x, i) { x.style.fontSize = i ? '16px' : '20px'; }); if (c && text.firstChild) text.firstChild.textContent = nameOf(guid) + ' · ' + text.firstChild.textContent; return c; };      // Find's words, at a size a hand's width away
      d.style.display = 'block'; el('cable-way-tap').textContent = ''; buttons([]);
      var c = show(1.4); if (!c) { d.style.display = 'none'; console.log('§CABLE_WAY open=' + guid + ' shown=0 (no such cable in cable_routes)'); return false; }
      S = { guid: guid, end: c.end, way: null, timer: null, hand: null, up: null, playing: false }; A._cableTap = tapped; A.controls.addEventListener('start', handOn); A.controls.addEventListener('end', handOff);
      if (c.followed) { S.way = window.CableWay.of(A.db, c.run); if (S.way && S.way.stops.length > 1) buttons([['cable-way-go', t('ui_cable_way_walk', 'Walk it'), start, false, true]]);
        var low = lowest(c), room = 1 - 2 * (window.innerHeight - d.getBoundingClientRect().top + 8) / window.innerHeight;      // the card stands over the lower part of the screen: farther back, until the whole way is above it
        if (-low > room) show(1.4 * Math.min(6, -low / Math.max(0.1, room))); }
      console.log('§CABLE_WAY open=' + guid + ' shown=1 followed=' + (c.followed ? 1 : 0) + ' stops=' + (S.way ? S.way.stops.length : 0) + ' unnamed=' + (S.way ? S.way.unnamed : 0) + ' metres=' + (S.way ? S.way.metres : 'none'));
      return true;
    };
  };
})();
