// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — anchor_read.js: the ONE reader + the ONE entry for "where am I" ids (prompts/NLP_GUIDED_CATEGORIES.md "SITE STREAM build" item 2;
//   QR SIGNPOST rule 6 "any reader is a scanner"). Witness: viewer/tests/witness_anchor_read.js (W-ANCHOR-READ). READ ITS LOG after every run.
// A reader only turns a label into an id string + how it was read (via = qr | nfc | rfid | typed: qr = a camera read, the name the pick gate already logs). It never decides what the id means: the walk that is open does
//   (the pick walk's gate WHWalk.scanInput, the site mission's arrival). The payload is never written into the page, followed or fetched here.
//   AnchorRead.camera(video, onId)  camera QR (BarcodeDetector + getUserMedia, rAF loop); onId(raw, 'qr') returning true stops it. Unsupported / denied -> null.
//   AnchorRead.nfc(onId)            Web NFC (NDEFReader.scan, Chrome on Android); each TEXT record -> onId(text, 'nfc'); other record types are ignored. Absent -> null, logged once.
//   AnchorRead.nfcWrite(id)         program a tag with an id the model knows (a bin's locator id, a signpost's GUID).
//   AnchorRead.reader(name, adapter) an external reader (UHF RFID); adapter.start(feed) calls feed(id). adapter.simulated = true marks a POC stand-in in every line it causes.
//   AnchorRead.stop()               stops every reader this module started.
//   setupAnchorRead(A) -> A.anchorInput(raw, via): hand the id to the walk that is open — a pick walk first, then a site mission's current task, then walk there (a signpost), else WHAT'S HERE (go_there.js hereAnchor, item 4a), else none.
//     A tag element's own id (BIMTAG_*, item 3b) is first resolved to the element it marks (its BIMOOTB_Tag.Marks row).
(function () {
  'use strict';
  var log = function (m) { console.log(m); };
  var cams = [], nfcs = [], readers = {}, nfcSaid = false;

  function camera(video, onId) {
    if (!('BarcodeDetector' in window) || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { log('§ANCHOR_READ camera=unsupported (typed code only)'); return null; }
    var det; try { det = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { log('§ANCHOR_READ camera=unsupported (no qr_code format)'); return null; }
    var me = { on: true, stream: null, raf: 0, stop: null };
    me.stop = function () {
      me.on = false; if (me.raf) { cancelAnimationFrame(me.raf); me.raf = 0; }
      try { if (me.stream) me.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* already stopped */ }
      me.stream = null; if (video) video.srcObject = null;
      var i = cams.indexOf(me); if (i >= 0) cams.splice(i, 1);
    };
    cams.push(me);
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (s) {
      if (!me.on) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      me.stream = s; if (video) { video.srcObject = s; if (video.play) video.play(); }
      log('§ANCHOR_READ camera=on');
      (function tick() {
        if (!me.on) return;
        det.detect(video).then(function (codes) {
          if (codes && codes.length && onId(String(codes[0].rawValue || ''), 'qr') === true) { me.stop(); return; }
          if (me.on) me.raf = requestAnimationFrame(tick);
        }).catch(function () { if (me.on) me.raf = requestAnimationFrame(tick); });
      })();
    }).catch(function (err) { log('§ANCHOR_READ camera=denied (' + (err && err.name || 'error') + ', typed code only)'); me.stop(); });
    return me;
  }

  // NDEF text record: data = [status byte: bit7 = UTF-16, bits0-5 = language length][language][text]. Only TEXT records are ids; a URL record is ignored, never opened.
  function _textOf(rec) {
    if (!rec || rec.recordType !== 'text' || !rec.data) return null;
    try { return new TextDecoder(rec.encoding || 'utf-8').decode(rec.data); } catch (e) { return null; }
  }
  function nfc(onId) {
    if (!('NDEFReader' in window)) { if (!nfcSaid) { nfcSaid = true; log('§ANCHOR_READ nfc=unsupported (Web NFC absent: no NFC on this browser, QR / typed only)'); } return null; }
    var r, me = { on: true, ctl: null, stop: null };
    me.stop = function () { me.on = false; try { if (me.ctl) me.ctl.abort(); } catch (e) { /* done */ } var i = nfcs.indexOf(me); if (i >= 0) nfcs.splice(i, 1); };
    try { r = new window.NDEFReader(); me.ctl = typeof AbortController === 'function' ? new AbortController() : null; } catch (e) { log('§ANCHOR_READ nfc=error ' + e.message); return null; }
    nfcs.push(me);
    r.onreading = function (ev) {
      if (!me.on) return;
      var recs = (ev && ev.message && ev.message.records) || [], used = 0;
      for (var i = 0; i < recs.length; i++) { var t = _textOf(recs[i]); if (t == null) continue; used++; if (onId(t.trim(), 'nfc') === true) { me.stop(); break; } }
      if (!used) log('§ANCHOR_READ nfc=no-text-record records=' + recs.length + ' (other record types are never followed)');
    };
    r.onreadingerror = function () { log('§ANCHOR_READ nfc=unreadable'); };
    r.scan(me.ctl ? { signal: me.ctl.signal } : undefined).then(function () { log('§ANCHOR_READ nfc=on'); })
      .catch(function (e) { log('§ANCHOR_READ nfc=denied (' + (e && e.name || 'error') + ')'); me.stop(); });
    return me;
  }
  function nfcWrite(id) {
    if (!('NDEFReader' in window)) return Promise.reject(new Error('Web NFC absent'));
    var w = new window.NDEFReader();
    return w.write({ records: [{ recordType: 'text', data: String(id) }] }).then(function () { log('§ANCHOR_READ nfc-write ok len=' + String(id).length); return true; });
  }
  function reader(name, adapter) {
    if (!adapter || typeof adapter.start !== 'function') return null;
    if (readers[name]) { try { readers[name].stop(); } catch (e) { /* replaced */ } }
    var sim = adapter.simulated === true;
    readers[name] = adapter;
    adapter.start(function (id) { log('§ANCHOR_READ reader=' + name + ' simulated=' + sim + ' len=' + String(id == null ? '' : id).length); return window.AnchorRead._feed && window.AnchorRead._feed(String(id == null ? '' : id), 'rfid', sim); });
    log('§ANCHOR_READ reader=' + name + ' on simulated=' + sim);
    return adapter;
  }
  function stop() {
    cams.slice().forEach(function (c) { c.stop(); }); nfcs.slice().forEach(function (n) { n.stop(); });
    Object.keys(readers).forEach(function (k) { try { readers[k].stop && readers[k].stop(); } catch (e) { /* done */ } delete readers[k]; });
  }

  window.AnchorRead = { camera: camera, nfc: nfc, nfcWrite: nfcWrite, reader: reader, stop: stop, _feed: null };

  // THE entry. Order = which walk is open: a pick walk (its gate decides: target / another bin / refused), else a site mission's current task (its arrival rule), else none.
  window.setupAnchorRead = function (A) {
    A.anchorInput = function (raw, via, simulated) {
      var id = typeof raw === 'string' ? raw : String(raw == null ? '' : raw), to = 'none', ok = false, tag = false;
      // item 3b: a tag element of the model (tools/tag_elements_patch.js, guid BIMTAG_*) is resolved to the element it MARKS, so every walk sees an id it already knows (a bound query: the payload is data, never SQL)
      if (/^BIMTAG_/.test(id) && typeof A.dbQuery === 'function') { try { var mk = A.dbQuery("SELECT value FROM element_pset_common WHERE guid = ? AND pset = 'BIMOOTB_Tag' AND name = 'Marks'", [id]); if (mk && mk.length && mk[0][0]) { id = String(mk[0][0]); tag = true; } } catch (e) { /* no tag table in this model */ } }
      if (window.WHWalk && typeof window.WHWalk.isOpen === 'function' && window.WHWalk.isOpen() && window.WHWalk.scanInput) { to = 'pick'; ok = window.WHWalk.scanInput(id, via) === true; }
      else if (typeof A.missionAnchor === 'function' && A.missionAnchor.active && A.missionAnchor.active()) { to = 'mission'; ok = A.missionAnchor(id, via) === true; }
      else if (typeof A.walkThereAnchor === 'function' && A.walkThereAnchor.active && A.walkThereAnchor.active()) { to = 'walk'; ok = A.walkThereAnchor(id, via) === true; }   // item 3a: a signpost on the walk-there route
      else if (typeof A.hereAnchor === 'function') { to = 'here'; ok = A.hereAnchor(id, via) === true; }   // item 4a: no walk open — where am I + what is here (viewer/go_there.js)
      else if (typeof A.lazy === 'function') { to = 'here'; ok = null; A.lazy('gothere').then(function () { if (typeof A.hereAnchor === 'function' && A.hereAnchor(id, via) === true && A.hudGoLive) A.hudGoLive('label-' + via); }).catch(function (e) { log('§ANCHOR_IN here load failed ' + (e && e.message)); }); }   // the site shard loads on that first scan
      if (ok === true && A.hudGoLive) A.hudGoLive('label-' + via);   // the glasses go live at the first confirmed point: a label the consumer took (prompts/NLP_GUIDED_CATEGORIES.md GLASSES GO LIVE)
      log('§ANCHOR_IN via=' + via + ' to=' + to + ' ok=' + ok + ' len=' + id.length + (tag ? ' tag=1' : '') + (simulated ? ' simulated=true' : ''));
      return ok;
    };
    window.AnchorRead._feed = function (id, via, sim) { return A.anchorInput(id, via, sim); };
  };
})();
