// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MODELLER_MASTER.md §RVT-OPEN-VIEWER (Witness: W-RVT-OPEN). Read the § log after every run.
// ISSUE: a Revit user holds a .rvt, not an IFC, and the Viewer's Open door could not read it at all.
// WHAT:  ON since §RVT-ROUNDTRIP-TOUR T-G2 (kill switch ?rvt=0 / localStorage rvt_off=1); scene.js loads this file only when a .rvt is picked.
//        The .rvt is converted to IFC4 text in a Worker (rvt_worker.js, the vendored clean-room reader lib/rvt-0.29.0) and the text is
//        handed, as a File, to the EXISTING import route A._openIfcFiles — no second import path.
//        - Size tiers (§RVT-VAULT-HELPER): ≤ 100 MB in the tab; above, the Vault dialog (A._vaultDialog) recommends the local instrument
//          rvt-vault (127.0.0.1:47800) and offers the tab only up to RVT_MAX_BYTES, the largest size §RVT-WASM-MEM read within budget.
//          A helper already running takes any .rvt over 100 MB with no dialog. It never opens part of a model.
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
  // §RVT-VAULT-HELPER size tiers (owner 2026-12-15: "Be practical set is 100Mb since it's faster and do for IFC file import too"):
  // ≤ 100 MB the browser, no dialog (the long tail of DIY projects needs no install); above it the Vault dialog recommends the local
  // instrument (rvt-vault, tools/rvt-vault/) and still offers the browser up to the browser limit; above that limit, no browser option.
  var PRACTICAL = 100 * 1048576, IFC_LIMIT = 900 * 1048576, HELPER = 'http://127.0.0.1:' + (window.__rvtVaultPort || 47800);   // the port is fixed (47800); the hook is the witness's only (the Modeller's vaultUrl has the same)
  var LIMIT_LINE = 'Definitely cannot hide in vault. Install local instrument.';   // the owner's words, verbatim
  var KEY = 'rvt_yellow_pending';
  var say = function (t) { if (A.status) A.status.textContent = t; };
  var mb = function (n) { return Math.round(n / 1048576); };

  function yellowLine(hist, table) {
    var bad = [];
    Object.keys(hist).forEach(function (k) {
      var c = table[k];
      if (c && c.verdict !== 'GO') bad.push(c.ifc.replace(/^Ifc/, '') + ' (' + hist[k] + '): ' + c.why.join(', '));
    });
    return { bad: bad };
  }
  function histOf(text) { var h = {}, re = /^#\d+\s*=\s*(IFC[A-Z0-9]+)\(/gm, m; while ((m = re.exec(text))) h[m[1]] = (h[m[1]] || 0) + 1; return h; }

  // the helper answers /v1/hello in 300 ms or it is not there
  // LargeRVT §4i (W-RVT-MERGE-OPEN, measured 2026-12-19): right after a merge the tab is busy (the BVH build), the 300 ms abort fired before the answer was
  // read, and a RUNNING instrument was taken for absent (the Vault dialog shown on the third file). Measured reach from a tab holding 1, 2, 3 merged models under software GL: 8 ms, 1.1 s, 5.6 s. One retry with a 10 s wait; an absent instrument
  // refuses the connection at once, so the retry costs nothing when there is none.
  A._vaultHello = async function () { return (await vaultHelloOnce(300)) || (await vaultHelloOnce(10000)); };
  async function vaultHelloOnce(ms) {
    var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, ms);
    try { var r = await fetch(HELPER + '/v1/hello', { signal: ac.signal, cache: 'no-store' }); var h = r.ok ? await r.json() : null; if (h && window.RvtSavedParams) window.RvtSavedParams.sawInstrument(); return h; }   // §4k: an answer is remembered (sawInstrument), so a small file may ask next time   // no-store: never a service-worker copy of the instrument's answer (same defect as the Modeller's, 2026-12-18)
    catch (e) { return null; } finally { clearTimeout(t); }
  }
  // LargeRVT §4k fix 1: may a file ≤ 100 MB ask the instrument first? The one rule both apps use (rvt_saved_params.js probeSmall)
  A._vaultProbeSmall = async function () { await savedParamsLib(); return window.RvtSavedParams.probeSmall(); };

  // The Vault dialog. kind 'rvt' | 'ifc'; resolves 'helper' (the instrument answered), 'browser' or 'cancel'.
  A._vaultDialog = function (f, kind, limit) {
    var over = f.size > limit, rvt = kind === 'rvt';
    console.log('§VAULT_PANEL shown kind=' + kind + ' file_mb=' + mb(f.size) + ' tier=' + (over ? 'above_browser_limit' : 'large') + ' limit_mb=' + mb(limit));
    return new Promise(function (resolve) {
      var bg = document.createElement('div');
      bg.id = 'vault-dialog';
      bg.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font:14px/1.45 system-ui,sans-serif';
      var box = document.createElement('div');
      box.style.cssText = 'max-width:520px;background:#1d2228;color:#e8e8e8;border:1px solid #444;border-radius:8px;padding:18px 20px;box-shadow:0 6px 24px rgba(0,0,0,.5)';
      var p = function (t, css) { var d = document.createElement('div'); d.textContent = t; if (css) d.style.cssText = css; box.appendChild(d); return d; };
      p('Open the vault', 'font-size:17px;font-weight:600;margin-bottom:8px');
      p('This ' + (rvt ? 'Revit' : 'IFC') + ' file is ' + mb(f.size) + ' MB. Files over 100 MB open much faster with the local instrument: a small program that runs only on this computer. Nothing is uploaded anywhere.');
      if (over) p(LIMIT_LINE, 'margin-top:8px;font-weight:600;color:#ffd75e');
      if (!rvt) p('The local instrument reads Revit files today; large IFC files come next.', 'margin-top:6px;color:#aaa;font-size:13px');
      var wait = p('', 'margin-top:8px;color:#9fd3ff;font-size:13px');
      var row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:14px'; box.appendChild(row);
      var btn = function (id, t, primary) {
        var b = document.createElement('button'); b.id = id; b.textContent = t;
        b.style.cssText = 'padding:7px 14px;border-radius:6px;cursor:pointer;border:1px solid ' + (primary ? '#3b82f6;background:#2563eb;color:#fff;font-weight:600' : 'rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#ddd');
        row.appendChild(b); return b;
      };
      var timer = null, done = function (v) { if (timer) clearInterval(timer); bg.remove(); console.log('§VAULT_PANEL choice=' + v + ' kind=' + kind); resolve(v); };
      btn('vault-cancel', 'Cancel').onclick = function () { done('cancel'); };
      if (!over) btn('vault-browser', 'Continue in browser').onclick = function () { done('browser'); };
      if (rvt) btn('vault-install', 'Install local instrument', true).onclick = function () {
        // §RVT-ROUNDTRIP-TOUR T-G2, measured (Chrome 147, live https origin): the page reaches 127.0.0.1 only after the browser's "apps and services on
        // this device" (loopback) permission is allowed; denied → "Permission was denied … loopback address space". The instrument needs no other header.
        wait.textContent = 'Download rvt-vault for this computer and run it (the page opens in a new tab). If the browser asks to let this site reach apps on this computer, choose Allow. This window carries on by itself when it starts.';
        window.open('https://github.com/red1oon/bim-ootb/releases?q=rvt-vault&expanded=true', '_blank', 'noopener');   // §RVT-ROUNDTRIP-TOUR T-G1: the instrument's releases (archives + SHA256SUMS)
        console.log('§VAULT_PANEL install_clicked kind=' + kind);
        var tries = 0;
        if (!timer) timer = setInterval(async function () {
          tries++;
          var h = await A._vaultHello();
          if (h) { console.log('§VAULT_PANEL helper_found after_s=' + tries * 2 + ' version=' + h.version); done('helper'); }
          else wait.textContent = 'Waiting for the local instrument… (' + tries * 2 + ' s)';
        }, 2000);
      };
      bg.appendChild(box); document.body.appendChild(bg);
    });
  };

  // .ifc over 100 MB (called from scene.js A._openIfcFiles, trial flag on): 'browser' lets the existing import go on
  A._vaultGateIfc = async function (files) {
    var big = Array.prototype.reduce.call(files, function (a, f) { return f.size > a.size ? f : a; }, files[0]);
    if (big.size <= PRACTICAL) return 'browser';
    return A._vaultDialog(big, 'ifc', IFC_LIMIT);
  };

  // LargeRVT §4k fix 2: the importer whose output a built record holds (its text, and every file its worker importScripts): a changed importer never serves an old DB
  function viewerStamp() { return window.RvtSavedParams.codeStamp(['import.js', 'import_worker.js']); }
  async function finish(f, r, how) {
    var ifcText = r.ifc || '', hist = r.built ? (r.built.hist || {}) : (r.hist || histOf(ifcText));
    var entities = 0, types = 0;
    for (var k in hist) { entities += hist[k]; types++; }
    var table = (await fetch('lib/rvt-0.29.0/rvt_bridge_classes.json').then(function (r) { return r.json(); }).catch(function () { return { classes: {} }; })).classes || {};
    var elements = 0;
    for (var k2 in hist) if (table[k2]) elements += hist[k2];
    console.log('§RVT_OPEN_CONVERT via=' + how.via + ' secs=' + how.secs.toFixed(1) + (how.wasm_mb != null ? ' wasm_mb=' + how.wasm_mb : '') + ' ifc_bytes=' + (r.built ? 'not_read' : ifcText.length) +
      ' entities=' + entities + ' types=' + types + ' measured_class_elements=' + elements + (how.extra || ''));
    var y = yellowLine(hist, table);
    var text = 'Revit file (trial): opened by a third-party reader (YELLOW: check before relying on it). IFC stays the standard route.' +
      (y.bad.length ? ' Not yet reliable here: ' + y.bad.join('; ') + '.' : ' Every class in this file passed our check against Revit\'s own IFC export.');
    console.log('§RVT_OPEN_YELLOW classes=' + y.bad.length + (y.bad.length ? ' [' + y.bad.join(' | ') + ']' : ''));
    var stem = f.name.replace(/\.rvt$/i, '');
    try { sessionStorage.setItem(KEY, JSON.stringify({ stem: stem, text: text, t: Date.now() })); } catch (e) { /* private mode: the line is still logged */ }
    // Opening a model either reloads the page (?db=…: the banner shows after the reload) or merges into the scene already open
    // (no reload: show it here). beforeunload fires when a navigation starts, so 3 s with no beforeunload = no reload.
    var leaving = false, onLeave = function () { leaving = true; };
    window.addEventListener('beforeunload', onLeave);
    var RS = window.RvtSavedParams, t1 = performance.now();
    if (r.built) {   // LargeRVT §4k fix 2: the DB the first open's import produced, handed to the same open the import calls
      var B = r.built;
      if (B.meta && B.geo) await A._openSplitDbBytes(B.name + '_meta.db', new Uint8Array(await B.meta.arrayBuffer()), new Uint8Array(await B.geo.arrayBuffer()));
      else await A._openDbBytes(B.name + '.db', new Uint8Array(await B.db.arrayBuffer()));
      RS.phase('viewer', 'open_built', (performance.now() - t1) / 1000, ' split=' + !!(B.meta && B.geo));
    } else {
      var ifcFile = new File([ifcText], stem + '.ifc', { type: 'application/x-step' });
      ifcFile._fromRvt = true;   // scene.js: its own size gate already ran
      await A._openIfcFiles([ifcFile], { onBuilt: async function (out) {
        RS.phase('viewer', 'ifc_import', (performance.now() - t1) / 1000, ' split=' + !!out.split);
        var rec = out.split ? { meta: new Uint8Array(out.record.metaDb), geo: new Uint8Array(out.record.geoDb) } : { db: new Uint8Array(out.record.extractedDb || out.record.metaDb) };
        rec.name = out.buildingName; rec.hist = hist; rec.meta_rvt = r.meta || null;
        if (r.sha256) await RS.keepBuilt(r.sha256, 'viewer', r.stamp, rec);
      } });
    }
    setTimeout(function () {
      window.removeEventListener('beforeunload', onLeave);
      if (!leaving) A._rvtShowPendingYellow('in_place');
    }, 3000);
  }

  async function viaTab(f) {
    await savedParamsLib();
    // LargeRVT §4b R2 (W-RVT-CACHE): convert once — the same file (SHA-256) opens from the kept reader output, the reader is not run
    // LargeRVT §4g: the ONE tab route of both apps (rvt_saved_params.js convertInTab: worker + progress bar + Mark / Comments); this file's own copy is gone
    var r = await window.RvtSavedParams.cached(f, { app: 'viewer', stamp: viewerStamp(), onText: say, convert: async function () {
      var res = await window.RvtSavedParams.convertInTab(f, '', say);
      if (!res.ok) {
        console.log('§RVT_OPEN_FAIL reason=reader wasm_mb=' + res.wasm_mb + ' secs=' + (res.secs || 0).toFixed(1) + ' error=' + JSON.stringify(res.error));
        say('Could not read this Revit file: ' + res.error);
      }
      return res;
    } });
    if (!r || !r.ok) return;
    await finish(f, r, { via: r.hit ? 'tab+cache' : 'tab', secs: r.secs, wasm_mb: r.wasm_mb, extra: r.hit ? ' cache=' + (r.built ? 'built' : 'hit') : ' revit=' + r.revit + ' reader_warnings=' + r.warnings });
  }


  // the ONE load site of rvt_saved_params.js in this file (the tab route's params read and the instrument route share it)
  A._rvtSavedParamsLib = function () { return savedParamsLib(); };   // §RVT-FILM-V2 F3: the Viewer's save borrows the bar through this one load site
  function savedParamsLib() { return window.RvtSavedParams ? Promise.resolve() : new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = 'rvt_saved_params.js?v=9c009836'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }); }
  async function viaHelper(f) {
    say('The local instrument is reading the Revit file on this computer…');
    // §RVT-BIG-TWIN: the shared route (rvt_saved_params.js viaHelper): IFC + Mark / Comments + the file's identity in one open
    await savedParamsLib();
    var r = await window.RvtSavedParams.cached(f, { app: 'viewer', stamp: viewerStamp(), url: HELPER, onText: say, convert: function () { return window.RvtSavedParams.viaHelper(f, HELPER, say); } });   // LargeRVT §4b R2 + §4k
    if (!r.ok) { console.log('§RVT_OPEN_FAIL reason=helper error=' + JSON.stringify(r.error)); say('The local instrument could not read this file: ' + String(r.error).slice(0, 200)); return; }
    await finish(f, r, { via: r.hit ? 'helper+cache' : r.via, secs: r.secs, extra: (r.built ? ' cache=built' : ' helper_diag="' + (r.diag || '') + '"') + (r.sha256 ? ' sha256=' + r.sha256.slice(0, 12) : '') });
  }

  // §RVT-AFFIRM (bim-compiler prompts/RVT_AFFIRMATION_BOX.md, W-RVT-AFFIRM): a licensed-user affirmation, once per browser storage, BEFORE any .rvt byte is read. Fails closed: no module = no read.
  A._rvtAffirm = function (ctx) {
    return new Promise(function (res) {
      var go = function () { window.RvtAffirm.ensure(ctx).then(function (r) { res(!!(r && r.ok)); }); };
      if (window.RvtAffirm) return go();
      var sc = document.createElement('script'); sc.src = '../common/rvt_affirm.js?v=d699f1a4'; sc.onload = go;
      sc.onerror = function () { console.warn('§RVT_AFFIRM state=load_fail ctx=' + ctx); res(false); };
      document.head.appendChild(sc);
    });
  };
  A._openRvtFiles = async function (files) {
    var f = files[0];
    if (!(await A._rvtAffirm('viewer-open'))) { console.log('§RVT_OPEN_REFUSE reason=affirm_declined name=' + f.name); say('Cancelled: the Revit file was not read.'); return; }
    if (files.length > 1) console.log('§RVT_OPEN_NOTE only the first file is read, ' + files.length + ' were picked');
    console.log('§RVT_OPEN_START name=' + f.name + ' bytes=' + f.size);
    // LargeRVT §4k fix 1: a running instrument takes the file at any size (native reader: 17 s where the tab takes 71-90 s on the 64 MB school file)
    await savedParamsLib();   // the route rule, the cache and the hello's memory live there
    var why = f.size <= PRACTICAL ? await A._vaultProbeSmall() : 'large';
    if (!why) { console.log('§RVT_OPEN_ROUTE via=tab reason=small probe=skipped'); return viaTab(f); }
    var h = await A._vaultHello();
    if (!h && f.size <= PRACTICAL) { console.log('§RVT_OPEN_ROUTE via=tab reason=small probe=' + why + ' helper=absent'); return viaTab(f); }
    if (h) { console.log('§RVT_OPEN_ROUTE via=helper reason=running version=' + h.version + ' bytes=' + f.size + ' probe=' + why); return viaHelper(f); }
    var choice = await A._vaultDialog(f, 'rvt', RVT_MAX_BYTES);
    if (choice === 'helper') { console.log('§RVT_OPEN_ROUTE via=helper reason=installed'); return viaHelper(f); }
    if (choice === 'browser' && f.size <= RVT_MAX_BYTES) { console.log('§RVT_OPEN_ROUTE via=tab reason=user_chose'); return viaTab(f); }
    console.log('§RVT_OPEN_REFUSE reason=' + (f.size > RVT_MAX_BYTES ? 'size' : 'cancel') + ' bytes=' + f.size + ' max=' + RVT_MAX_BYTES);
    say(f.size > RVT_MAX_BYTES ? 'This Revit file is over the browser limit (' + mb(RVT_MAX_BYTES) + ' MB). ' + LIMIT_LINE : 'Cancelled.');
  };
})();
