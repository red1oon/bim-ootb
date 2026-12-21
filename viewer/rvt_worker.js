// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MODELLER_MASTER.md §RVT-OPEN-VIEWER (Witness: W-RVT-OPEN). Read the § log after every run.
// ISSUE: reading a .rvt takes seconds and hundreds of MB; on the page's thread it would freeze the Viewer.
// WHAT:  a module Worker. Receives the file's bytes, runs the vendored clean-room reader (lib/rvt-0.29.0, Apache-2.0, see its LICENSE
//        and NOTICE) in the same mode as its command line (`scaffold`), returns IFC4 text plus a count of each IFC entity type, so the page
//        can say which classes the file holds. The reader's linear memory is reported (it never shrinks: the last value is the peak).
//        §RVT-HYBRID (bim-ootb prompts/RVT_LANE.md, W-RVT-HYBRID): with e.data.hybrid the saved meshes are NOT written as IFC text: the reader's
//        own triangles of them go back as directMeshes (transferred buffers) and the IFC is written from the slim copy (rvt_direct_mesh.js).
import init, * as rvt from './lib/rvt-0.29.0/rvt.js';
import './rvt_direct_mesh.js';   // dual export: sets self.RvtDirectMesh

// §RVT-ROUNDTRIP-TOUR decision 2 (MODELLER_MASTER): op 'params' = the reader's saved parameters of the given ElementIds (its own
// `savedParameters`, the read rvt-elements prints) and the file's identity (`fileMetadata`: document GUID, save counter, cloud flag). Run in
// a worker of its own after the conversion worker ended (the reader opens the file again; wasm memory never shrinks, so a fresh instance
// keeps the conversion's peak as it was). Only the instance values of Mark (-1001203) and Comments (-1010106) are sent back.
var KEEP = { '-1001203': 1, '-1010106': 1 };
async function params(e, t0, mb) {
  var bytes = new Uint8Array(e.data.bytes), j = JSON.parse(rvt.savedParameters(bytes, Float64Array.from(e.data.ids || []), null)), els = {};
  Object.keys(j.elements || {}).forEach(function (id) {
    var keep = (j.elements[id] || []).filter(function (p) { return KEEP[String(p.parameter_id)] && p.level === 'instance'; })
      .map(function (p) { return { parameter_id: p.parameter_id, level: p.level, value: p.value }; });
    if (keep.length) els[id] = keep;
  });
  var md = rvt.fileMetadata(bytes) || {};
  self.postMessage({ ok: true, op: 'params', elements: els, release_read: j.release_read, asked: (e.data.ids || []).length, secs: (performance.now() - t0) / 1000, wasm_mb: mb(),
    meta: { revit: md.revit_version, document_guid: md.document_guid, document_increments: md.document_increments, worksharing: md.worksharing, workshared: md.workshared, single_user_cloud_model: md.single_user_cloud_model } });
}

self.onmessage = async function (e) {
  var t0 = performance.now(), wasm = null;
  var mb = function () { return wasm ? Math.round(wasm.memory.buffer.byteLength / 1048576) : 0; };
  try {
    wasm = await init({ module_or_path: new URL('./lib/rvt-0.29.0/rvt_bg.wasm', import.meta.url) });
    if (e.data.op === 'params') return await params(e, t0, mb);
    // LargeRVT §4g (W-RVT-PROGRESS-BAR): the reader's own progress events (stage, done, total) go to the page; limits null = the
    // defaults, measured to give the same IFC as openRvtBytesWithDiagnosticsMode (only the time stamps differ, as between any two runs).
    // At most 4 messages a second, plus every change of stage. RVT_PROGRESS_BREAK (the witness's RED control) sends none.
    var lastStage = null, lastAt = 0, sent = 0;
    var progress = e.data.noProgress ? null : function (stage, done, total) {
      var now = performance.now();
      if (stage === lastStage && now - lastAt < 250 && !(total && done === total)) return;
      lastStage = stage; lastAt = now; sent++;
      self.postMessage({ op: 'progress', stage: String(stage), done: done == null ? null : +done, total: total == null ? null : +total, secs: (now - t0) / 1000 });
    };
    var r = rvt.openRvtBytesWithDiagnosticsModeAndOpenLimits(new Uint8Array(e.data.bytes), 'scaffold', null, progress);
    var hy = e.data.hybrid ? self.RvtDirectMesh : null, ifc, out = {}, transfer = [], tR = performance.now();
    if (e.data.hybrid && !hy) console.log('§RVT_HYBRID leg=reader verdict=FAIL reason=rvt_direct_mesh_not_loaded (the full IFC is written)');
    if (hy) {
      var sp = hy.split(r.model), glb = rvt.modelToGlb(r.model), glbMb = glb.length / 1048576, tG = performance.now();
      var dm = hy.meshes(glb, sp.direct); glb = null;
      var tM = performance.now(), sl = hy.slim(r.model, dm.byTag);
      ifc = rvt.modelToIfcStep(sl.model);
      var tI = performance.now(), st = dm.stats;
      out = { directMeshes: dm.byTag, directTags: sl.stripped, hybrid: { candidates: sp.count, meshes: st.meshes, stripped: sl.stripped.length, kept: sp.kept, refused: st.refused,
        reversed_dropped: st.reversed_dropped, reversed_kept: st.reversed_kept, tris: st.triangles, verts: st.vertices, glb_mb: +glbMb.toFixed(1),
        secs_glb: (tG - tR) / 1000, secs_mesh: (tM - tG) / 1000, secs_ifc: (tI - tM) / 1000 } };
      transfer = hy.transferables(dm.byTag);
      console.log('§RVT_HYBRID leg=reader candidates=' + sp.count + ' meshes=' + st.meshes + ' stripped=' + sl.stripped.length + ' kept_hosts=' + sp.kept.hosts + ' kept_dup_tag=' + sp.kept.dup_tag +
        ' kept_no_tag=' + sp.kept.no_tag + ' kept_parametric=' + JSON.stringify(sp.kept.parametric) + ' refused=' + JSON.stringify(st.refused) + ' reversed_dropped=' + st.reversed_dropped + ' reversed_kept=' + st.reversed_kept + ' tris=' + st.triangles + ' verts=' + st.vertices +
        ' glb_mb=' + glbMb.toFixed(1) + ' ifc_mb=' + (ifc.length / 1048576).toFixed(1) + ' secs_glb=' + out.hybrid.secs_glb.toFixed(1) + ' secs_mesh=' + out.hybrid.secs_mesh.toFixed(1) + ' secs_ifc=' + out.hybrid.secs_ifc.toFixed(1) + ' wasm_mb=' + mb());
    } else ifc = rvt.modelToIfcStep(r.model);
    var secsIfcLeg = (performance.now() - tR) / 1000;
    var hist = {}, re = /^#\d+\s*=\s*(IFC[A-Z0-9]+)\(/gm, m;
    while ((m = re.exec(ifc))) hist[m[1]] = (hist[m[1]] || 0) + 1;
    var d = r.diagnostics || {};
    self.postMessage(Object.assign({ ok: true, ifc: ifc, hist: hist, wasm_mb: mb(), secs: (performance.now() - t0) / 1000, secs_ifc_leg: secsIfcLeg,
      revit: d.input && d.input.revit_version, warnings: (d.warnings || []).length, progress_sent: sent }, out), transfer);
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message || err).slice(0, 400), wasm_mb: mb(), secs: (performance.now() - t0) / 1000 });
  }
};
