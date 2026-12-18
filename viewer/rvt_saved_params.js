// SPDX-License-Identifier: MIT
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MODELLER_MASTER.md §RVT-ROUNDTRIP-TOUR decision 2 (Witnesses: W-RVT-PROP-EDIT, W-RVT-REOPEN). Read the § log after every run.
// ISSUE: the reader's IFC (rvt-rs modelToIfcStep) carries NO Mark and NO Comments (measured: 0 'Mark' properties on the public file), but its
//        element read does (savedParameters: window 20898 Mark "93", and "W-01" after RvtIO wrote it). Without them the app can neither show
//        the value a Revit user edits nor prove, on reopen, that the written value came back.
// WHAT:  pure, dual export (browser + Node witness). tagsOf(ifc) lists the IFC's ElementIds (the Tag); pick(json) keeps the two text
//        parameters from savedParameters' answer; inject(ifc, byTag) appends ONE IfcPropertySet 'RvtSavedParameters' (Mark, Comments) per
//        element with a value, plus its IfcRelDefinesByProperties, and names the pset in FILE_DESCRIPTION so a reader can tell from the first
//        2 KB. Values are the reader's, never computed. Log tag §RVT_SAVED_PARAMS.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RvtSavedParams = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PSET = 'RvtSavedParameters';
  // RvtIO's built-in names (its edit-parameters takes the id); the label is what Revit shows
  var PARAMS = [{ label: 'Mark', name: 'ALL_MODEL_MARK', id: -1001203 }, { label: 'Comments', name: 'ALL_MODEL_INSTANCE_COMMENTS', id: -1010106 }];
  function args(rest) {   // split a STEP argument list at depth 0, quotes respected
    var a = [], d = 0, q = false, cur = '';
    for (var i = 0; i < rest.length; i++) {
      var c = rest[i];
      if (q) { cur += c; if (c === "'") q = false; continue; }
      if (c === "'") { q = true; cur += c; } else if (c === '(') { d++; cur += c; } else if (c === ')') { d--; cur += c; } else if (c === ',' && d === 0) { a.push(cur); cur = ''; } else cur += c;
    }
    a.push(cur); return a;
  }
  // tagsOf(ifcText) → [{ ref: '#N', gid, tag }] for every rooted entity whose 8th argument is a whole-number Tag (an IfcElement's ElementId)
  function tagsOf(t) {
    var out = [], re = /^#(\d+)=\s*IFC([A-Z]+)\('([0-9A-Za-z_$]{22})',(.*)\);\s*$/gm, m;
    while ((m = re.exec(t))) {
      if (m[4].indexOf("'") < 0) continue;
      var a = args(m[4]);
      if (a.length >= 7 && /^'-?\d+'$/.test(a[6])) out.push({ ref: '#' + m[1], cls: 'IFC' + m[2], gid: m[3], tag: a[6].slice(1, -1) });
    }
    return out;
  }
  // pick(jsonText | object) → { byTag: { '20898': { Mark: '93' } }, asked, release_read }
  function pick(j) {
    if (typeof j === 'string') j = JSON.parse(j);
    var by = {}, els = (j && j.elements) || {};
    Object.keys(els).forEach(function (id) {
      (els[id] || []).forEach(function (p) {
        PARAMS.forEach(function (P) {
          if (p.parameter_id === P.id && p.level === 'instance' && p.value != null && String(p.value) !== '') { (by[id] = by[id] || {})[P.label] = String(p.value); }
        });
      });
    });
    return { byTag: by, release_read: !!(j && j.release_read) };
  }
  function stepStr(s) {   // ISO 10303-21 string: ' doubled, \ doubled, non-ASCII as \X2\hhhh\X0\
    var o = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c === 39) o += "''"; else if (c === 92) o += '\\\\';
      else if (c < 32 || c > 126) o += '\\X2\\' + ('000' + c.toString(16).toUpperCase()).slice(-4) + '\\X0\\';
      else o += s[i];
    }
    return "'" + o + "'";
  }
  var B64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
  function gid(seed) {   // a deterministic 22-char IFC GlobalId from a seed (same file → same ids, so two conversions compare equal)
    var h = [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b], o = '';
    for (var k = 0; k < 4; k++) for (var i = 0; i < seed.length; i++) { h[k] ^= seed.charCodeAt(i) + k; h[k] = Math.imul(h[k], 0x01000193) >>> 0; }
    o += B64[h[0] % 4];
    for (var n = 1; n < 22; n++) { var w = h[n % 4]; o += B64[(w >>> ((n * 5) % 26)) & 63]; h[n % 4] = Math.imul(w ^ n, 0x9e3779b1) >>> 0; }
    return o;
  }
  // inject(ifcText, byTag) → { text, elements, values } ; byTag from pick(). Elements without a value get nothing.
  function inject(t, byTag) {
    var tags = tagsOf(t), maxId = 0, re = /^#(\d+)=/gm, m;
    while ((m = re.exec(t))) { var n = +m[1]; if (n > maxId) maxId = n; }
    var lines = [], next = maxId + 1, nEl = 0, nVal = 0;
    tags.forEach(function (e) {
      var v = byTag[e.tag]; if (!v || e.cls === 'IFCOPENINGELEMENT') return;   // the reader also tags a window's opening with its ElementId: the value belongs to the element
      var props = [];
      PARAMS.forEach(function (P) { if (v[P.label] != null) { lines.push('#' + next + '=IFCPROPERTYSINGLEVALUE(' + stepStr(P.label) + ',$,IFCTEXT(' + stepStr(v[P.label]) + '),$);'); props.push('#' + next++); nVal++; } });
      if (!props.length) return;
      var ps = '#' + next++;
      lines.push(ps + '=IFCPROPERTYSET(' + stepStr(gid(e.gid + ':pset')) + ",$,'" + PSET + "',$,(" + props.join(',') + '));');
      lines.push('#' + next++ + '=IFCRELDEFINESBYPROPERTIES(' + stepStr(gid(e.gid + ':rel')) + ',$,$,$,(' + e.ref + '),' + ps + ');');
      nEl++;
    });
    if (!lines.length) return { text: t, elements: 0, values: 0, tags: tags.length };
    var end = t.lastIndexOf('ENDSEC;');
    var out = t.slice(0, end) + lines.join('\n') + '\n' + t.slice(end);
    out = out.replace(/FILE_DESCRIPTION\(\(([^;]*?)\)\s*,/, function (all, inner) { return 'FILE_DESCRIPTION((' + inner + ",'" + PSET + "'),"; });
    return { text: out, elements: nEl, values: nVal, tags: tags.length };
  }
  // marked(firstBytesText) → true when the header names the pset (the Viewer import keeps only that pset then)
  function marked(head) { return /FILE_DESCRIPTION\([^;]*RvtSavedParameters/.test(head); }
  // ── browser half: the two workers of viewer/rvt_worker.js (base = the URL of the viewer folder, e.g. '' in the Viewer, '../viewer/' in the Modeller)
  function work(base, msg, transfer) {
    return new Promise(function (resolve) {
      var w = new Worker(base + 'rvt_worker.js?v=7be02d0c', { type: 'module' });
      w.onmessage = function (e) { w.terminate(); resolve(e.data); };
      w.onerror = function (e) { w.terminate(); resolve({ ok: false, error: e.message || 'worker failed to start' }); };
      w.postMessage(msg, transfer);
    });
  }
  // withParams(file, ifcText, base) → { text (the IFC with the pset), byTag, meta, line } ; never throws: a failed read keeps the IFC as it was
  async function withParams(file, ifcText, base) {
    var tags = tagsOf(ifcText), ids = [], seen = {};
    tags.forEach(function (e) { if (!seen[e.tag]) { seen[e.tag] = 1; ids.push(+e.tag); } });
    var bytes = await file.arrayBuffer(), r = await work(base, { op: 'params', bytes: bytes, ids: ids }, [bytes]);
    if (!r.ok) { var bad = '§RVT_SAVED_PARAMS asked=' + ids.length + ' verdict=FAIL error=' + JSON.stringify(r.error); console.log(bad); return { text: ifcText, byTag: {}, meta: null, line: bad }; }
    var pk = pick({ elements: r.elements, release_read: r.release_read }), inj = inject(ifcText, pk.byTag), n = { Mark: 0, Comments: 0 };
    Object.keys(pk.byTag).forEach(function (k) { if (pk.byTag[k].Mark != null) n.Mark++; if (pk.byTag[k].Comments != null) n.Comments++; });
    var line = '§RVT_SAVED_PARAMS asked=' + ids.length + ' mark=' + n.Mark + ' comments=' + n.Comments + ' injected_elements=' + inj.elements + ' values=' + inj.values +
      ' release_read=' + r.release_read + ' secs=' + (r.secs || 0).toFixed(1) + ' wasm_mb=' + r.wasm_mb + ' cloud=' + !!(r.meta && r.meta.single_user_cloud_model) + ' workshared=' + !!(r.meta && r.meta.workshared) + (ids.length ? '' : ' VACUOUS — no ElementId in the IFC');
    console.log(line);
    return { text: inj.text, byTag: pk.byTag, meta: r.meta, line: line };
  }
  // convertInTab(file, base) → the conversion worker, then withParams: { ok, ifc, hist, meta, byTag, secs } (the Modeller's .rvt open)
  async function convertInTab(file, base) {
    var bytes = await file.arrayBuffer(), r = await work(base, { bytes: bytes }, [bytes]);
    if (!r.ok) return r;
    var p = await withParams(file, r.ifc, base);
    return { ok: true, ifc: p.text, hist: r.hist, secs: r.secs, wasm_mb: r.wasm_mb, revit: r.revit, warnings: r.warnings, meta: p.meta, byTag: p.byTag };
  }
  // §RVT-BIG-TWIN (bim-ootb prompts/RVT_LANE.md, Witness: W-RVT-BIG-TWIN): the local instrument's ONE-open route for a file the tab cannot read.
  // POST /v1/convert-twin → 4-byte length + {elements, release_read, asked, meta, source_sha256, counts, diag} + the IFC text; the values go in
  // through the SAME pick + inject as the tab route (no second injector). An older instrument (404) falls back to /v1/convert, IFC only.
  // viaHelper(file, url) → { ok, ifc, hist, meta, byTag, sha256, secs, asked, via } | { ok:false, error }
  // §RVT-PROGRESS (prompts/LargeRVT.md §4c, owner 2026-12-18 "Do show status message of ops progress"): while an instrument job runs, ask
  // GET /v1/progress once a second and put its REAL phase / reader stage / upload share / seconds into the status line (no invented percentage:
  // the reader's partition scan reports only its start and end). One §RVT_PROGRESS line per change of phase or stage. Returns stop().
  var STEP = { receiving: 'sending the file to the local instrument', hashing: 'checking the file', reading: 'reading the Revit file', 'writing-ifc': 'writing the model',
    'revit-parameters': 'reading the Revit parameters (Mark, Comments)', sending: 'handing the result to this page', 'rvtio-writing': 'writing your changes into a copy' };
  var STAGE = { 'schema-parse': 'reading the file layout', 'candidate-scan': 'finding the elements', 'element-decode': 'decoding the elements', 'partition-scan': 'scanning the stored partitions',
    'saved-graphics': 'reading saved geometry', 'saved-meshes': 'reading saved meshes', 'partition-recovery': 'recovering element records (the long step)' };
  function watch(url, label, onText) {
    var last = '', stop = false, n = 0, bad = 0;
    var tick = async function () {
      if (stop) return;
      var ac = new AbortController(), to = setTimeout(function () { ac.abort(); }, 2000);   // a stuck poll must never stop the loop
      try {
        var p = await (await fetch(url + '/v1/progress', { signal: ac.signal, cache: 'no-store' })).json();
        if (p.kind !== 'idle') {
          var what = p.phase === 'receiving' && p.length ? STEP.receiving + ' ' + Math.floor(100 * p.received / p.length) + ' %' : (p.phase === 'reading' && STAGE[p.stage]) ? STAGE[p.stage] + (p.total ? ' ' + p.done + ' of ' + p.total : '') : (STEP[p.phase] || p.phase);
          var key = p.phase + '/' + p.stage; n++;
          if (key !== last) { console.log('§RVT_PROGRESS kind=' + p.kind + ' phase=' + p.phase + ' stage=' + (p.stage || '-') + ' secs=' + p.secs + ' polls=' + n); last = key; }
          if (onText) onText(label + ': ' + what + ' · ' + Math.round(p.secs) + ' s');
        }
      } catch (e) { bad++; if (bad === 1 || bad % 30 === 0) console.log('§RVT_PROGRESS_POLL fail=' + bad + ' error=' + String(e && e.name || e)); }
      clearTimeout(to);
      if (!stop) setTimeout(tick, 1000);
    };
    setTimeout(tick, 400);
    return function () { stop = true; };
  }
  async function viaHelper(file, url, onText) {
    var stopWatch = watch(url, 'Revit file (' + Math.round(file.size / 1048576) + ' MB)', onText);
    try { return await viaHelper1(file, url); } finally { stopWatch(); }
  }
  async function viaHelper1(file, url) {
    var t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now()), r;
    try { r = await fetch(url + '/v1/convert-twin', { method: 'POST', body: file, headers: { 'Content-Type': 'application/octet-stream' } }); }
    catch (e) { return { ok: false, error: 'helper_unreachable: ' + String(e && e.message || e) }; }
    if (r.status === 404) {
      console.log('§RVT_SAVED_PARAMS skipped reason=old_instrument (no /v1/convert-twin: IFC only, no Mark / Comments, no identity)');
      var r2 = await fetch(url + '/v1/convert', { method: 'POST', body: file, headers: { 'Content-Type': 'application/octet-stream' } }), t2 = await r2.text();
      return r2.ok ? { ok: true, ifc: t2, meta: null, byTag: {}, sha256: null, via: 'helper_old', secs: ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) / 1000 } : { ok: false, error: 'status ' + r2.status + ': ' + t2.slice(0, 200) };
    }
    var raw = new Uint8Array(await r.arrayBuffer());
    if (!r.ok) return { ok: false, error: 'status ' + r.status + ': ' + new TextDecoder().decode(raw.subarray(0, 300)) };
    var n = new DataView(raw.buffer, raw.byteOffset, raw.byteLength).getUint32(0), j = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n)));
    var ifc = new TextDecoder().decode(raw.subarray(4 + n)); raw = null;
    var pk = pick({ elements: j.elements, release_read: j.release_read }), inj = inject(ifc, pk.byTag), c = { Mark: 0, Comments: 0 };
    Object.keys(pk.byTag).forEach(function (k) { if (pk.byTag[k].Mark != null) c.Mark++; if (pk.byTag[k].Comments != null) c.Comments++; });
    var secs = ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) / 1000, m = j.meta || {};
    console.log('§RVT_SAVED_PARAMS via=helper asked=' + j.asked + ' mark=' + c.Mark + ' comments=' + c.Comments + ' injected_elements=' + inj.elements + ' values=' + inj.values +
      ' release_read=' + j.release_read + ' secs=' + secs.toFixed(1) + ' cloud=' + !!m.single_user_cloud_model + ' workshared=' + !!m.workshared + ' sha256=' + String(j.source_sha256 || '').slice(0, 12) + (j.asked ? '' : ' VACUOUS — no ElementId in the IFC'));
    return { ok: true, ifc: inj.text, meta: m, byTag: pk.byTag, sha256: j.source_sha256 || null, asked: j.asked, via: 'helper', secs: secs, diag: j.diag };
  }
  // ── LargeRVT §4b R2 "convert once" (Witness: W-RVT-CACHE): the reader's OUTPUT kept by the file's SHA-256 in ONE store both apps share.
  // cached(file, opts) → { ok, ifc, meta, byTag, sha256, via:'cache'|…, secs, hit } ; opts = { url (instrument, or null), onText, convert: () => r }
  // convert() is the caller's own conversion (tab or instrument); on a miss its result is kept (IFC ≤ 400 MB). A hit never runs the reader.
  var CDB = 'bimootb_rvt_convert_v1', CST = 'out', KEEP_MAX = 400 * 1048576;
  function cdb() { return new Promise(function (res, rej) { var q = indexedDB.open(CDB, 1); q.onupgradeneeded = function () { q.result.createObjectStore(CST); }; q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); }; }); }
  function cget(k) { return cdb().then(function (d) { return new Promise(function (res) { var q = d.transaction(CST).objectStore(CST).get(k); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; }); }).catch(function () { return null; }); }
  function cput(k, v) { return cdb().then(function (d) { return new Promise(function (res) { var t = d.transaction(CST, 'readwrite'); t.objectStore(CST).put(v, k); t.oncomplete = function () { res(true); }; t.onerror = function () { res(false); }; }); }).catch(function () { return false; }); }
  function hexOf(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  async function shaOf(file, url) {
    if (url) { var r = await fetch(url + '/v1/identity', { method: 'POST', body: file, headers: { 'Content-Type': 'application/octet-stream' } }); if (r.ok) return (await r.json()).source_sha256; return null; }
    return hexOf(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
  }
  async function cached(file, opts) {
    opts = opts || {}; var now = function () { return (typeof performance !== 'undefined' ? performance.now() : Date.now()); }, t0 = now();
    if (opts.onText) opts.onText('Revit file (' + Math.round(file.size / 1048576) + ' MB): checking whether it was opened before…');
    var sha = opts.sha || null; if (!sha) { try { sha = await shaOf(file, opts.url); } catch (e) { sha = null; } }
    var hashSecs = (now() - t0) / 1000, hit = sha ? await cget(sha) : null;
    if (hit && hit.ifc) {
      console.log('§RVT_CACHE hit sha=' + sha.slice(0, 12) + ' secs=' + ((now() - t0) / 1000).toFixed(1) + ' hash_secs=' + hashSecs.toFixed(1) + ' by=' + (opts.url ? 'instrument' : 'tab') + ' ifc_bytes=' + hit.ifc.length + ' (the reader is not run)');
      return { ok: true, ifc: hit.ifc, meta: hit.meta, byTag: hit.byTag || {}, sha256: sha, via: 'cache', secs: (now() - t0) / 1000, hit: true };
    }
    var r = await opts.convert();
    if (!r || !r.ok) return r;
    r.sha256 = r.sha256 || sha;
    if (!sha) console.log('§RVT_CACHE skip reason=no_sha');
    else if (r.ifc.length > KEEP_MAX) console.log('§RVT_CACHE skip reason=too_large ifc_bytes=' + r.ifc.length + ' max=' + KEEP_MAX);
    else { var ok = await cput(sha, { ifc: r.ifc, meta: r.meta || null, byTag: r.byTag || {}, at: new Date().toISOString(), bytes: file.size }); console.log('§RVT_CACHE miss sha=' + sha.slice(0, 12) + ' kept=' + ok + ' hash_secs=' + hashSecs.toFixed(1) + ' ifc_bytes=' + r.ifc.length); }
    r.hit = false; return r;
  }
  return { cached: cached, PSET: PSET, PARAMS: PARAMS, tagsOf: tagsOf, pick: pick, inject: inject, marked: marked, gid: gid, stepStr: stepStr, withParams: withParams, convertInTab: convertInTab, viaHelper: viaHelper, watch: watch };
});
