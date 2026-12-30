// bcf_export.js — §Q3 (prompts/RESUME_MODELLER_POLISH2.md — Witness: W-E2E-BCF): the Modeller's BCF 2.1 EXPORT GLUE.
// Produces a genuine .bcfzip (bcf.version + <TopicGuid>/markup.bcf + viewpoint.bcfv + snapshot.png) that
// Navisworks/Solibri/BIMcollab can open. The bytes are written by the ONE writer common/bcf_write.js (prompts/SPEC_COORDINATION.md §C1,
// W-BCF-ROUNDTRIP); the import is the Viewer's (viewer/bcf_import.js; the Modeller has no issue store). The camera numbers are the Modeller scene's,
// which IS the model frame (Z up, metres, IFC world: measured by W-E2E-BCF B4 against IfcOpenShell). NON-INVENT: Component IfcGuids come ONLY from the real
// fid→guid bridge (window.__arcGuidByFid — extracted-building guids) or a §Q2 instance pick's real guid;
// an authored fid with no real guid is listed by AuthoringToolId alone — never a fabricated IfcGuid.
// (Aligning authored-only fids with bonsai_ifc.js's synthesized export guids is a follow-up, not MVP.)
(function () {
  'use strict';
  var TAG = '§BCF';
  // the ONE writer: common/bcf_write.js (window.BcfWrite in the page, require() in node) — prompts/SPEC_COORDINATION.md §C1; this file keeps only the Modeller's glue
  function W() {
    var w = (typeof window !== 'undefined' && window.BcfWrite) || null;
    if (!w && typeof require === 'function') { try { w = require('../common/bcf_write.js'); } catch (e) { w = null; } }
    if (!w) throw new Error('the BCF writer (common/bcf_write.js) is not loaded');
    return w;
  }
  function n6(v) { return (+v).toFixed(6); }

  // ── pure builder: everything is passed in, nothing read from globals (unit-witnessable) ─────────
  function buildBcfzip(o) {   // {topicGuid, vpGuid, title, author, dateIso, filename, components:[{ifcGuid?,authoringToolId}], camera:{pos,dir,up,fov}, snapshot:Uint8Array}
    var comps = (o.components || []).map(function (c) { return { ifcGuid: c.ifcGuid || null, authoringToolId: c.authoringToolId }; });
    var topic = { guid: o.topicGuid, folder: o.topicGuid, type: 'Issue', status: 'Open', title: o.title, date: o.dateIso, author: o.author,
      header: { filename: o.filename, date: o.dateIso, ifcProject: null }, labels: [], comments: [],
      viewpoints: [{ guid: o.vpGuid, file: 'viewpoint.bcfv', snapshotName: 'snapshot.png', snapshotBytes: o.snapshot, index: null,
        camera: { kind: 'perspective', pos: o.camera.pos, dir: o.camera.dir, up: o.camera.up, fov: o.camera.fov }, selection: comps, visibility: { defaultVisible: true, exceptions: [] } }] };
    return W().build(W().topicEntries(topic));
  }

  // ── browser side: collect live state → build → download ────────────────────────────────────────
  function _uuid() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.from(b, function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function _snapshotPng() {
    var A = window.A;
    A.renderer.render(A.scene, A.camera);   // renderer has NO preserveDrawingBuffer → render-then-read same tick (viewer/tools.js idiom)
    var durl = A.renderer.domElement.toDataURL('image/png');
    var bin = atob(durl.slice(durl.indexOf(',') + 1)), u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }
  function exportBcf(opts) {
    opts = opts || {};
    var A = window.A;
    if (!A || !A.camera || !A.controls) throw new Error('no scene/camera');
    var ids = (window.Bonsai && window.Bonsai._selSet && window.Bonsai._selSet.size) ? Array.from(window.Bonsai._selSet) : [];
    var gb = window.__arcGuidByFid || {};
    var components = ids.map(function (fid) { return { ifcGuid: gb[fid] || null, authoringToolId: 'fid:' + fid }; });
    var ip = window.__instPickActive;        // §Q2: an actively-picked walked/assembly instance with a REAL guid
    if (ip && ip.guid) components.push({ ifcGuid: ip.guid, authoringToolId: 'inst:' + ip.disc + ':' + ip.i });
    var pos = A.camera.position, tg = A.controls.target, up = A.camera.up;
    var d = { x: tg.x - pos.x, y: tg.y - pos.y, z: tg.z - pos.z };
    var dl = Math.hypot(d.x, d.y, d.z) || 1;
    var name = opts.title || ((window.__dwName || 'model') + ' — DAGeVu issue');
    var o = {
      topicGuid: _uuid(), vpGuid: _uuid(), title: name,
      author: opts.author || 'DAGeVu Modeller', dateIso: new Date().toISOString(),
      filename: (window.__dwName || 'model') + '.ifc',
      components: components,
      camera: { pos: [pos.x, pos.y, pos.z], dir: [d.x / dl, d.y / dl, d.z / dl], up: [up.x, up.y, up.z], fov: A.camera.fov },
      snapshot: _snapshotPng()
    };
    var bytes = buildBcfzip(o);
    console.log(TAG + ' export topic=' + o.topicGuid + ' components=' + components.length +
      ' withGuid=' + components.filter(function (c) { return c.ifcGuid; }).length +
      ' snapshotB=' + o.snapshot.length + ' zipB=' + bytes.length + ' cam=(' + n6(pos.x) + ',' + n6(pos.y) + ',' + n6(pos.z) + ') fov=' + n6(A.camera.fov));
    if (opts.download !== false) {
      try {
        var blob = new Blob([bytes], { type: 'application/octet-stream' });   // same download idiom as bonsai_ifc.js
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = (window.__dwName || 'model') + '.bcfzip'; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      } catch (e) { console.warn(TAG + ' download failed ' + e); }
    }
    return { bytes: bytes, topicGuid: o.topicGuid, vpGuid: o.vpGuid, components: components, camera: o.camera, title: name };
  }

  var Bcf = { exportBcf: exportBcf, buildBcfzip: buildBcfzip, zipStore: function (f) { return W().zipStore(f); }, xmlEsc: function (x) { return W().xmlEsc(x); } };
  if (typeof window !== 'undefined') { window.Bonsai = window.Bonsai || {}; window.Bonsai.bcf = Bcf; }
  if (typeof module !== 'undefined' && module.exports) module.exports = Bcf;   // node witnesses can unit-drive the pure builders
})();
