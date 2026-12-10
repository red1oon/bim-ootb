// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — sim_readers.js: the NFC and RFID MOCKUP for the POC and the film (prompts/NLP_GUIDED_CATEGORIES.md "Item 3d"; owner 2026-12-10: "Mock up the RFID and NFC parts too").
//   Witness: viewer/tests/witness_sim_readers.js (W-SIM-READERS) + viewer/tests/probe_sim_readers.js (P-SIM-READERS). READ THEIR LOGS after every run.
// Loaded ONLY with ?simreaders=1 (viewer/main.js), never at boot, never for a real user. It feeds the REAL readers of viewer/anchor_read.js — it is not a second reader:
//   NFC  — where the browser has no Web NFC, a stand-in NDEFReader (marked .simulated) so AnchorRead.nfc() runs its real path; while one is scanning, the walk camera within TAP_M of an NFC tag element
//          delivers ONE NDEF text record = the tag's payload (once per approach, re-armed beyond TAP_REARM). A real Web NFC present = no stand-in (the real reader wins).
//   RFID — AnchorRead.reader('gate', adapter) with adapter.simulated = true; the walk camera within GATE_M of an RFID_READER element feeds its payload (once per pass, re-armed beyond GATE_REARM);
//          held while a pick walk is open (a fixed reader logs passes; the pick confirms bins only).
//   Every simulated read shows a small line on screen for SHOW_MS ("NFC tap · simulated" / "RFID gate reader · simulated") and logs §SIM_READER kind= tag= d=. Distances = the coordinator's numbers (spec).
(function (root) {
  'use strict';
  var TAP_M = 1.0, TAP_REARM = 2.0, GATE_M = 2.0, GATE_REARM = 4.0, DZ = 2.2, TICK_MS = 300, SHOW_MS = 2500;
  function setupSimReaders(A, opt) {
    opt = opt || {};
    var W = opt.window || root, mut = opt.mut || null, log = function (s) { console.log(s); }, scanning = [], armed = {}, feedGate = null, badge = null, badgeT = 0;
    function trl(k, d) { return typeof W._trl === 'function' ? (W._trl(k, null, d) || d) : d; }
    function tagsOf(obj) {
      var r = []; try { r = A.dbQuery("SELECT m.guid, t.center_x, t.center_y, COALESCE(t.center_z, 0), (SELECT value FROM element_pset_common WHERE guid = m.guid AND pset = 'BIMOOTB_Tag' AND name = 'Payload') FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid JOIN element_pset_common p ON p.guid = m.guid AND p.pset = 'BIMOOTB_Tag' AND p.name = 'ObjectType' WHERE p.value = ? AND t.center_x IS NOT NULL", [obj]) || []; } catch (e) { r = []; }
      return r.map(function (x) { return { guid: x[0], x: +x[1], y: +x[2], z: +x[3], payload: x[4] || x[0] }; });
    }
    var NFC = tagsOf('NFC_TAG'), RFID = tagsOf('RFID_READER');
    function show(text) {
      var doc = W.document; if (!doc || !doc.body) return;
      if (!badge) { badge = doc.createElement('div'); badge.id = 'sim-reader-line'; badge.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:60;font:11px/1.3 system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.55);padding:2px 6px;border-radius:4px;pointer-events:none'; doc.body.appendChild(badge); }
      badge.textContent = text; badge.style.display = 'block'; clearTimeout(badgeT); badgeT = setTimeout(function () { if (badge) badge.style.display = 'none'; }, SHOW_MS);
    }
    // ── NFC stand-in (only where the browser has no Web NFC)
    var standIn = false;
    if (!('NDEFReader' in W)) {
      var Sim = function () { this.onreading = null; this.onreadingerror = null; };
      Sim.prototype.scan = function (o) { var me = this; scanning.push(me); if (o && o.signal && o.signal.addEventListener) o.signal.addEventListener('abort', function () { var i = scanning.indexOf(me); if (i >= 0) scanning.splice(i, 1); }); return Promise.resolve(); };
      Sim.prototype.write = function () { return Promise.resolve(); };
      Sim.simulated = true; W.NDEFReader = Sim; standIn = true; log('§SIM_READER nfc stand-in installed (no Web NFC on this browser) tags=' + NFC.length);
    } else log('§SIM_READER nfc real Web NFC present: no stand-in');
    // ── RFID: the gate reader through the ONE reader seam
    function startGate() { if (!RFID.length || !W.AnchorRead || !W.AnchorRead.reader) return; W.AnchorRead.reader('gate', { simulated: mut === 'rfidNotFlagged' ? undefined : true, start: function (feed) { feedGate = feed; } }); }
    if (W.AnchorRead) startGate(); else if (A.lazy) A.lazy('anchor').then(startGate).catch(function (e) { log('§SIM_READER rfid anchor load failed ' + (e && e.message)); });
    function here() { var c = A.camera && A.camera.position; if (!c || !A.three2ifc) return null; var p = A.three2ifc(c.x, c.y, c.z); return { x: p.ix, y: p.iy, z: p.iz }; }
    function pickOpen() { var WH = W.WHWalk; return !!(WH && WH.isOpen && WH.isOpen()); }
    function tick() {
      var p = here(); if (!p) return;
      NFC.forEach(function (t) {
        var d = Math.hypot(t.x - p.x, t.y - p.y), near = (mut === 'tapAnyDistance' || d < TAP_M) && Math.abs(t.z - p.z) < DZ;
        if (armed['n' + t.guid] === undefined) armed['n' + t.guid] = true;
        if (d > TAP_REARM) armed['n' + t.guid] = true;
        if (near && armed['n' + t.guid] && scanning.length) {
          armed['n' + t.guid] = false; log('§SIM_READER kind=nfc tag=' + t.guid + ' d=' + d.toFixed(2) + ' simulated=true'); show(trl('sim_nfc_tap', 'NFC tap · simulated'));
          var rec = { recordType: 'text', encoding: 'utf-8', data: new W.TextEncoder().encode(t.payload) };
          scanning.slice().forEach(function (r) { if (typeof r.onreading === 'function') r.onreading({ message: { records: [rec] } }); });
        }
      });
      RFID.forEach(function (t) {
        var d = Math.hypot(t.x - p.x, t.y - p.y), near = d < GATE_M && Math.abs(t.z - p.z) < DZ;
        if (armed['r' + t.guid] === undefined) armed['r' + t.guid] = true;
        if (d > GATE_REARM) armed['r' + t.guid] = true;
        if (near && armed['r' + t.guid] && feedGate) {
          armed['r' + t.guid] = false;
          if (pickOpen()) { log('§SIM_READER rfid held (pick walk open) tag=' + t.guid); return; }
          log('§SIM_READER kind=rfid tag=' + t.guid + ' d=' + d.toFixed(2) + ' simulated=true'); show(trl('sim_rfid_gate', 'RFID gate reader · simulated')); feedGate(t.payload);
        }
      });
    }
    var timer = setInterval(tick, TICK_MS); if (timer && timer.unref) timer.unref();
    A.simReaders = { tick: tick, standIn: standIn, nfc: NFC.length, rfid: RFID.length, stop: function () { clearInterval(timer); } };
    log('§SIM_READER ready nfc_tags=' + NFC.length + ' rfid_readers=' + RFID.length + ' standIn=' + standIn);
  }
  if (root) root.setupSimReaders = setupSimReaders;
})(typeof window !== 'undefined' ? window : null);
