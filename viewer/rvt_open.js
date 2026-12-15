// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MODELLER_MASTER.md §RVT-OPEN-VIEWER (Witness: W-RVT-OPEN). Read the § log after every run.
// ISSUE: a Revit user holds a .rvt, not an IFC, and the Viewer's Open door could not read it at all.
// WHAT:  a TRIAL, off unless the page was opened with ?rvt=1 (scene.js loads this file only then, only when a .rvt is picked).
//        The .rvt is converted to IFC4 text in a Worker (rvt_worker.js, the vendored clean-room reader lib/rvt-0.29.0) and the text is
//        handed, as a File, to the EXISTING import route A._openIfcFiles — no second import path.
//        - Refuses a file above RVT_MAX_BYTES: the largest size the in-tab measurement (§RVT-WASM-MEM) read within its memory budget.
//          It never opens part of a model.
//        - YELLOW: after the model opens, one line names every class in the file that the W-RVT-BRIDGE measurement did not pass
//          (lib/rvt-0.29.0/rvt_bridge_classes.json) and why. The whole model is YELLOW in any case: the line says so first. Opening reloads the page (?db=…), so
//          the line is kept in sessionStorage and shown by A._rvtShowPendingYellow after the reload.
(function () {
  'use strict';
  var A = window.APP;
  if (!A) { console.warn('§RVT_OPEN_FAIL reason=no_APP'); return; }
  // §RVT-WASM-MEM gate, measured 2026-12-15 on 9 real Revit 2025 files (headless Chromium): the tab's peak grew from 0.7 GB (30 MB file)
  // to 2.2 GB (the largest file that passed, 167,362,560 bytes); a 1.1 GB file failed at the wasm32 4 GB ceiling. The gate is that largest
  // measured pass, not an extrapolation: a bigger file may work, it was not measured.
  var RVT_MAX_BYTES = 167362560;
  var KEY = 'rvt_yellow_pending';
  var say = function (t) { if (A.status) A.status.textContent = t; };

  function yellowLine(hist, table) {
    var bad = [];
    Object.keys(hist).forEach(function (k) {
      var c = table[k];
      if (c && c.verdict !== 'GO') bad.push(c.ifc.replace(/^Ifc/, '') + ' (' + hist[k] + '): ' + c.why.join(', '));
    });
    return { bad: bad };
  }

  A._openRvtFiles = async function (files) {
    var f = files[0];
    if (files.length > 1) console.log('§RVT_OPEN_NOTE only the first file is read, ' + files.length + ' were picked');
    console.log('§RVT_OPEN_START name=' + f.name + ' bytes=' + f.size);
    if (!RVT_MAX_BYTES || f.size > RVT_MAX_BYTES) {
      console.log('§RVT_OPEN_REFUSE reason=size bytes=' + f.size + ' max=' + RVT_MAX_BYTES);
      say('This Revit file is too large to read in a browser tab (' + Math.round(f.size / 1048576) + ' MB; the limit is ' +
          Math.round(RVT_MAX_BYTES / 1048576) + ' MB). Export it to IFC from Revit and open the IFC.');
      return;
    }
    say('Reading the Revit file in this tab (nothing is uploaded)…');
    var bytes = await f.arrayBuffer();
    var tableP = fetch('lib/rvt-0.29.0/rvt_bridge_classes.json').then(function (r) { return r.json(); }).catch(function () { return { classes: {} }; });
    var res = await new Promise(function (resolve) {
      var w = new Worker('rvt_worker.js?v=75cdafb6', { type: 'module' });
      w.onmessage = function (e) { w.terminate(); resolve(e.data); };
      w.onerror = function (e) { w.terminate(); resolve({ ok: false, error: e.message || 'worker failed to start' }); };
      w.postMessage({ bytes: bytes }, [bytes]);
    });
    if (!res.ok) {
      console.log('§RVT_OPEN_FAIL reason=reader wasm_mb=' + res.wasm_mb + ' secs=' + (res.secs || 0).toFixed(1) + ' error=' + JSON.stringify(res.error));
      say('Could not read this Revit file: ' + res.error);
      return;
    }
    var entities = 0, types = 0;
    for (var k in res.hist) { entities += res.hist[k]; types++; }
    var table = (await tableP).classes || {};
    var elements = 0;
    for (var k2 in res.hist) if (table[k2]) elements += res.hist[k2];
    console.log('§RVT_OPEN_CONVERT secs=' + res.secs.toFixed(1) + ' wasm_mb=' + res.wasm_mb + ' ifc_bytes=' + res.ifc.length +
      ' entities=' + entities + ' types=' + types + ' measured_class_elements=' + elements + ' revit=' + res.revit + ' reader_warnings=' + res.warnings);
    var y = yellowLine(res.hist, table);
    var text = 'Opened from a Revit file by a third-party reader (YELLOW: check before relying on it).' +
      (y.bad.length ? ' Not yet reliable here: ' + y.bad.join('; ') + '.' : ' Every class in this file passed our check against Revit\'s own IFC export.');
    console.log('§RVT_OPEN_YELLOW classes=' + y.bad.length + (y.bad.length ? ' [' + y.bad.join(' | ') + ']' : ''));
    var stem = f.name.replace(/\.rvt$/i, '');
    try { sessionStorage.setItem(KEY, JSON.stringify({ stem: stem, text: text, t: Date.now() })); } catch (e) { /* private mode: the line is still logged */ }
    var ifcFile = new File([res.ifc], stem + '.ifc', { type: 'application/x-step' });
    // Opening a model either reloads the page (?db=…: the banner shows after the reload) or merges into the scene already open
    // (no reload: show it here). beforeunload fires when a navigation starts, so 3 s with no beforeunload = no reload.
    var leaving = false, onLeave = function () { leaving = true; };
    window.addEventListener('beforeunload', onLeave);
    await A._openIfcFiles([ifcFile]);
    setTimeout(function () {
      window.removeEventListener('beforeunload', onLeave);
      if (!leaving) A._rvtShowPendingYellow('in_place');
    }, 3000);
  };
})();
