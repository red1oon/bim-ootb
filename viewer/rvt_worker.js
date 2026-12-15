// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MODELLER_MASTER.md §RVT-OPEN-VIEWER (Witness: W-RVT-OPEN). Read the § log after every run.
// ISSUE: reading a .rvt takes seconds and hundreds of MB; on the page's thread it would freeze the Viewer.
// WHAT:  a module Worker. Receives the file's bytes, runs the vendored clean-room reader (lib/rvt-0.29.0, Apache-2.0, see its LICENSE
//        and NOTICE) in the same mode as its command line (`scaffold`), returns IFC4 text plus a count of each IFC entity type, so the page
//        can say which classes the file holds. The reader's linear memory is reported (it never shrinks: the last value is the peak).
import init, * as rvt from './lib/rvt-0.29.0/rvt.js';

self.onmessage = async function (e) {
  var t0 = performance.now(), wasm = null;
  var mb = function () { return wasm ? Math.round(wasm.memory.buffer.byteLength / 1048576) : 0; };
  try {
    wasm = await init({ module_or_path: new URL('./lib/rvt-0.29.0/rvt_bg.wasm', import.meta.url) });
    var r = rvt.openRvtBytesWithDiagnosticsMode(new Uint8Array(e.data.bytes), 'scaffold');
    var ifc = rvt.modelToIfcStep(r.model);
    var hist = {}, re = /^#\d+\s*=\s*(IFC[A-Z0-9]+)\(/gm, m;
    while ((m = re.exec(ifc))) hist[m[1]] = (hist[m[1]] || 0) + 1;
    var d = r.diagnostics || {};
    self.postMessage({ ok: true, ifc: ifc, hist: hist, wasm_mb: mb(), secs: (performance.now() - t0) / 1000,
      revit: d.input && d.input.revit_version, warnings: (d.warnings || []).length });
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message || err).slice(0, 400), wasm_mb: mb(), secs: (performance.now() - t0) / 1000 });
  }
};
