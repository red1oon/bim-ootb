// SPDX-License-Identifier: MIT
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MODELLER_MASTER.md §RVT-ROUNDTRIP-TOUR T-G3 (Witness: W-RVT-PROP-EDIT). Read the § log after every run.
// ISSUE: a Revit user who opens a .rvt in the Modeller had no way to change a text parameter (Mark / Comments) of an element, so nothing
//        could ever be handed back to Revit (RVT_LANE REDEMPTION GATE G3).
// WHAT:  (1) open(file): the Modeller's "Open .rvt" (on since T-G2; kill switch ?rvt=0): the Viewer's own worker converts it (viewer/rvt_saved_params.js
//        convertInTab: the same vendored reader, the reader's saved Mark / Comments ride in the IFC as the pset RvtSavedParameters) and the IFC
//        goes to the EXISTING openIfcFile; the .rvt is kept in memory (source.sha256 + the bytes) for "Save back to Revit".
//        (2) the Properties panel gains a "Revit" block for an element with an ElementId: Mark / Comments, current = the latest active
//        `rvt.*` GEOM_PARAM row, else the reader's value. Set = ONE existing GEOM_PARAM row {parent, path:'rvt.<RvtIO built-in name>', value,
//        expect: the reader's value} (decision 3: no new op kind; the fold drops GEOM_PARAM rows; Ctrl+Z undoes it). Log tag §RVT_PARAM.
//        (3) bim-ootb prompts/RVT_LANE.md §RVT-ONE-APPLY: a Type row (the Revit types of the same IFC class, read from the opened IFC's IfcRelDefinesByType:
//        the type object's Tag = the Revit type ElementId) whose Set is ONE GEOM_PARAM row {path:'rvt.ELEM_TYPE_PARAM', value, expect}; Save back sends
//        set_param, move, delete and retype to the instrument's one apply path (engine 'rvt-vault') and shows one row per op.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RvtParams = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PARAMS = { Mark: 'ALL_MODEL_MARK', Comments: 'ALL_MODEL_INSTANCE_COMMENTS' }, PSET = 'RvtSavedParameters';
  var RVT_MAX_BYTES = 167362560;   // §RVT-WASM-MEM: the largest file the tab read within budget (the Viewer's gate, the same reader)
  var PRACTICAL = 100 * 1048576, LIMIT_LINE = 'Definitely cannot hide in vault. Install local instrument.';   // §RVT-VAULT-HELPER tiers (the owner's words, verbatim)
  function par(o) { var P = o && (o.parameters != null ? o.parameters : o.params); if (typeof P === 'string') { try { P = JSON.parse(P); } catch (e) { P = null; } } return P || {}; }
  // current(fid, ops, reader) → { Mark: {value, source:'edit'|'reader'|'none', row}, Comments: … } — pure; ops = the live op-log (undone rows skipped)
  function current(fid, ops, reader) {
    var out = {};
    Object.keys(PARAMS).forEach(function (label) {
      var path = 'rvt.' + PARAMS[label], v = { value: reader && reader[label] != null ? reader[label] : null, source: reader && reader[label] != null ? 'reader' : 'none', row: null };
      (ops || []).forEach(function (o) {
        if (o.undone || o.op_type !== 'GEOM_PARAM') return;
        var p = par(o); if (String(p.parent) !== String(fid) || p.path !== path) return;
        v = { value: p.value, source: 'edit', row: o.id };
      });
      out[label] = v;
    });
    return out;
  }
  // plan(fid, label, value, ops, info) → { row } | { refuse, why } — pure; info = { tag (ElementId) , reader {Mark,Comments} }
  function plan(fid, label, value, ops, info) {
    if (!PARAMS[label]) return { refuse: 'param_not_supported', why: label + ' is not a Revit text parameter we hand back (Mark, Comments)' };
    if (!info || !/^-?\d+$/.test(String(info.tag || ''))) return { refuse: 'no_element_id', why: 'this element has no Revit ElementId: it cannot be handed back' };
    value = String(value == null ? '' : value);
    var cur = current(fid, ops, info.reader)[label];
    if (String(cur.value == null ? '' : cur.value) === value) return { refuse: 'unchanged', why: label + ' is already "' + value + '"' };
    var expect = info.reader && info.reader[label] != null ? info.reader[label] : null;
    return { row: { op_type: 'GEOM_PARAM', parameters: { parent: fid, path: 'rvt.' + PARAMS[label], value: value, expect: expect } } };
  }

  // §RVT-ONE-APPLY: typesOf(ifcText) → { typeOf: { elementTag: typeTag }, name: { typeTag: 'Family:Type' }, cls: { elementTag: 'IFCDOOR' }, byCls: { IFCDOOR: [typeTag, …] } }
  // Pure: two passes over the reader's IFC (the rels first, then only the entities they name); a type is offered for a class only when an element of that class uses it.
  var TYPE_PATH = 'rvt.ELEM_TYPE_PARAM';
  function stepArgs(t) { var a = [], d = 0, q = false, cur = ''; for (var i = 0; i < t.length; i++) { var c = t[i]; if (q) { cur += c; if (c === "'") q = false; continue; } if (c === "'") { q = true; cur += c; } else if (c === '(') { d++; cur += c; } else if (c === ')') { d--; cur += c; } else if (c === ',' && d === 0) { a.push(cur); cur = ''; } else cur += c; } a.push(cur); return a; }
  function unq(v) { return /^'.*'$/.test(v || '') ? v.slice(1, -1) : null; }
  function typesOf(ifc) {
    var out = { typeOf: {}, name: {}, cls: {}, byCls: {}, rels: 0 }, rels = [], want = {}, ent = {}, re = /^#(\d+)=\s*(IFC[A-Z0-9]+)\((.*)\);\s*$/gm, m;
    if (!ifc) return out;
    while ((m = re.exec(ifc))) { if (m[2] !== 'IFCRELDEFINESBYTYPE') continue; var a = stepArgs(m[3]), objs = (a[4] || '').replace(/[()#\s]/g, '').split(',').filter(Boolean), ty = (a[5] || '').replace('#', ''); rels.push([objs, ty]); want[ty] = 1; objs.forEach(function (o) { want[o] = 1; }); }
    re.lastIndex = 0;
    while ((m = re.exec(ifc))) { if (want[m[1]]) { var b = stepArgs(m[3]); ent[m[1]] = { cls: m[2], name: unq(b[2]), tag: unq(b[7]) }; } }
    rels.forEach(function (r) {
      var t = ent[r[1]]; if (!t || !/^\d+$/.test(t.tag || '')) return;
      out.name[t.tag] = t.name; out.rels++;
      r[0].forEach(function (o) { var e = ent[o]; if (!e || !/^\d+$/.test(e.tag || '')) return; out.typeOf[e.tag] = t.tag; out.cls[e.tag] = e.cls; var L = out.byCls[e.cls] || (out.byCls[e.cls] = []); if (L.indexOf(t.tag) < 0) L.push(t.tag); });
    });
    return out;
  }
  // typeCurrent(fid, tag, ops, types) → { value (type tag), source:'edit'|'reader'|'none', row }
  function typeCurrent(fid, tag, ops, types) {
    var r = types && types.typeOf[tag], v = { value: r || null, source: r ? 'reader' : 'none', row: null };
    (ops || []).forEach(function (o) { if (o.undone || o.op_type !== 'GEOM_PARAM') return; var p = par(o); if (String(p.parent) === String(fid) && p.path === TYPE_PATH) v = { value: String(p.value), source: 'edit', row: o.id }; });
    return v;
  }
  // planType(fid, tag, typeTag, ops, types) → { row } | { refuse, why } — pure: only a type of the same IFC class that the file already has (no creation)
  function planType(fid, tag, typeTag, ops, types) {
    if (!/^-?\d+$/.test(String(tag || ''))) return { refuse: 'no_element_id', why: 'this element has no Revit ElementId: it cannot be handed back' };
    var reader = types && types.typeOf[tag], cls = types && types.cls[tag];
    if (!reader || !cls) return { refuse: 'no_type', why: 'the reader gave this element no Revit type' };
    typeTag = String(typeTag);
    if ((types.byCls[cls] || []).indexOf(typeTag) < 0) return { refuse: 'not_a_type_of_this_class', why: 'type ' + typeTag + ' is not used by any ' + cls + ' in this file (no new types are created)' };
    if (typeCurrent(fid, tag, ops, types).value === typeTag) return { refuse: 'unchanged', why: 'the type is already ' + (types.name[typeTag] || typeTag) };
    return { row: { op_type: 'GEOM_PARAM', parameters: { parent: fid, path: TYPE_PATH, value: typeTag, expect: reader, name: types.name[typeTag] || null, expectName: types.name[reader] || null } } };
  }

  // ---- browser only below ----
  var source = null;   // { name, stem, sha256, bytes (ArrayBuffer), meta, size } of the .rvt last opened here
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('load ' + src)); }; document.head.appendChild(s); }); }
  // §RVT-AFFIRM (bim-compiler prompts/RVT_AFFIRMATION_BOX.md, W-RVT-AFFIRM): the licensed-user affirmation, once per browser storage, before any .rvt byte is read or written. Fails closed.
  function affirm(ctx) {
    return new Promise(function (res) {
      var go = function () { window.RvtAffirm.ensure(ctx).then(function (r) { res(!!(r && r.ok)); }); };
      if (window.RvtAffirm) return go();
      var sc = document.createElement('script'); sc.src = '../common/rvt_affirm.js?v=d699f1a4'; sc.onload = go;
      sc.onerror = function () { console.warn('§RVT_AFFIRM state=load_fail ctx=' + ctx); res(false); };
      document.head.appendChild(sc);
    });
  }
  async function open(file, ui) {
    if (!(await affirm('modeller-open'))) { console.log('§RVT_OPEN_REFUSE app=modeller reason=affirm_declined'); if (ui && ui.setStat) ui.setStat('Cancelled: the Revit file was not read.'); return; }
    ui = ui || {};
    var say = function (t) { if (ui.setStat) ui.setStat(t); };
    console.log('§RVT_OPEN_START app=modeller name=' + file.name + ' bytes=' + file.size);
    // §RVT-BIG-TWIN (bim-ootb prompts/RVT_LANE.md + prompts/LargeRVT.md R1, Witness: W-RVT-BIG-TWIN): the Viewer's size tiers. <= 100 MB the tab;
    // above, the local instrument when it answers (any size: it reads natively); else the tab up to the browser limit; above it, refuse.
    var t0 = performance.now(), r, via = 'tab', sha, bytes;
    // LargeRVT §4k fix 1 (W-RVT-LOADTIME): a running instrument takes the file at any size; a file ≤ 100 MB asks only when asking cannot raise the browser's
    // loopback-permission prompt for someone who never installed it (probeSmall: the same rule as the Viewer's A._vaultProbeSmall)
    if (!window.RvtSavedParams) await loadScript('../viewer/rvt_saved_params.js?v=9c009836');
    var why = file.size > PRACTICAL ? 'large' : await window.RvtSavedParams.probeSmall();
    var helper = why ? await hello() : null;
    if (!helper && file.size <= PRACTICAL) console.log('§RVT_OPEN_ROUTE_PROBE app=modeller probe=' + (why || 'skipped') + ' helper=' + (why ? 'absent' : 'not_asked'));
    var stamp = window.RvtSavedParams.codeStamp([new URL(WORKER, location.href).href, 'dxf2bim/native_maps.json']);   // §4k fix 2: the open worker + its importScripts + the maps it fetches
    if (helper) {
      via = 'helper';
      console.log('§RVT_OPEN_ROUTE app=modeller via=helper reason=running version=' + helper.version + ' bytes=' + file.size + ' probe=' + why);
      say('The local instrument is reading the Revit file on this computer (nothing is uploaded)…');
      r = await window.RvtSavedParams.cached(file, { app: 'modeller', stamp: stamp, url: vaultUrl(), onText: say, convert: function () { return window.RvtSavedParams.viaHelper(file, vaultUrl(), say); } });   // LargeRVT §4b R2: convert once
      if (!r.ok) { console.log('§RVT_OPEN_FAIL app=modeller reason=helper error=' + JSON.stringify(r.error)); say('The local instrument could not read this Revit file: ' + String(r.error).slice(0, 200)); return null; }
      bytes = file;   // the picked File: disk-backed, never copied into the tab; Save back streams it to the instrument
      sha = r.sha256 || hex(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));   // only an old instrument gives no SHA-256
    } else {
      if (file.size > RVT_MAX_BYTES) { console.log('§RVT_OPEN_REFUSE app=modeller reason=size bytes=' + file.size + ' max=' + RVT_MAX_BYTES + ' helper=absent'); say('This Revit file is over the browser limit (' + Math.round(RVT_MAX_BYTES / 1048576) + ' MB). ' + LIMIT_LINE); return null; }
      console.log('§RVT_OPEN_ROUTE app=modeller via=tab reason=' + (file.size > PRACTICAL ? 'no_helper' : 'small') + ' bytes=' + file.size);
      say('Reading the Revit file (trial) in this tab (nothing is uploaded)…');
      var th = performance.now(); bytes = await file.arrayBuffer(); sha = hex(await crypto.subtle.digest('SHA-256', bytes)); window.RvtSavedParams.phase('modeller', 'hash', (performance.now() - th) / 1000, ' by=tab');
      r = await window.RvtSavedParams.cached(file, { app: 'modeller', stamp: stamp, sha: sha, onText: say, convert: function () { return window.RvtSavedParams.convertInTab(file, '../viewer/', say); } });   // LargeRVT §4b R2: convert once
      if (!r.ok) { console.log('§RVT_OPEN_FAIL app=modeller reason=reader error=' + JSON.stringify(r.error)); say('Could not read this Revit file: ' + r.error); return null; }
    }
    var stem = file.name.replace(/\.rvt$/i, '');
    if (r.hit) via += r.built ? '+built' : '+cache';
    var types = r.built ? (r.built.types || { typeOf: {}, name: {}, cls: {}, byCls: {}, rels: 0 }) : typesOf(r.ifc);   // §RVT-ONE-APPLY: the Revit types the reader's IFC carries (Type row + the retype's expect); a built hit kept them
    source = { name: file.name, stem: stem, sha256: sha, bytes: bytes, meta: r.meta || {}, size: file.size, byTag: r.byTag || {}, via: via, types: types };
    console.log('§RVT_TYPES rels=' + types.rels + ' typed_elements=' + Object.keys(types.typeOf).length + ' types=' + Object.keys(types.name).length + ' classes=' + Object.keys(types.byCls).length);
    window.__rvtSource = source;
    console.log('§RVT_OPEN_CONVERT app=modeller via=' + via + ' secs=' + ((performance.now() - t0) / 1000).toFixed(1) + ' ifc_bytes=' + (r.built ? 'not_read' : r.ifc.length) + ' sha256=' + sha.slice(0, 12) +
      ' document_guid=' + (source.meta.document_guid ? 'yes' : 'MISSING') + ' cloud=' + !!source.meta.single_user_cloud_model);
    // the IFC as a File: the kept Blob when there is one (no copy of the text into the page), else the text the reader gave
    var ifcFile = r.ifcBlob ? new File([r.ifcBlob], stem + '.ifc', { type: 'application/x-step' }) : r.ifc != null ? new File([r.ifc], stem + '.ifc', { type: 'application/x-step' }) : null;
    var RS = window.RvtSavedParams, t1 = performance.now();
    // LargeRVT §4k: fix 2 = a built hit hands the worker's kept DB to the same open (the worker is skipped); fix 3 = the open worker skips §SRC-SHAPE (built on the first export instead)
    var o = r.built ? { name: stem, prebuilt: new Uint8Array(await r.built.db.arrayBuffer()), lazySourceShape: true }
      : { name: stem, noSourceShape: true, lazySourceShape: true, onBuilt: function (db) {
        RS.phase('modeller', 'ifc_import', (performance.now() - t1) / 1000);
        RS.keepBuilt(sha, 'modeller', r.stamp, { db: db, name: stem, types: types, byTag: r.byTag || {}, meta_rvt: r.meta || null });   // not awaited: the open does not wait for the write
      } };
    o.onReady = function () { RS.phase('modeller', 'ready', (performance.now() - t0) / 1000, ' via=' + via); };
    if (ui.openIfc) ui.openIfc(ifcFile, o);
    return source;
  }
  async function infoOf(guid) {   // { tag, reader } from the open DB (element_source_id + the RvtSavedParameters pset the open kept)
    var db = window.OpenBuildingDb && await window.OpenBuildingDb.get(); if (!db || !guid) return null;
    var q = function (sql, a) { try { var st = db.prepare(sql); st.bind(a); var o = []; while (st.step()) o.push(st.get()); st.free(); return o; } catch (e) { return []; } };
    var t = q('SELECT tag FROM element_source_id WHERE guid=?', [guid]), reader = {};
    q('SELECT name, value FROM element_pset_native WHERE guid=? AND pset=?', [guid, PSET]).forEach(function (r) { reader[r[0]] = r[1]; });
    return { tag: t.length ? String(t[0][0]) : null, reader: reader };
  }
  function ops() { var O = window.Bonsai && window.Bonsai.oplog; return O && O._geomOps ? O._geomOps().filter(function (o) { return !o.undone; }) : []; }
  async function set(fid, guid, label, value, ui) {
    ui = ui || {};
    var info = await infoOf(guid), p = plan(fid, label, value, ops(), info);
    if (p.refuse) { console.log('§RVT_PARAM_REFUSE reason=' + p.refuse + ' fid=' + fid + ' label=' + label + ' (nothing committed)'); if (ui.setStat) ui.setStat('⛔ ' + p.why); return { ok: false, reason: p.refuse }; }
    var res = await window.Bonsai.oplog.commit(p.row, {});
    if (!res || res.id == null) { console.log('§RVT_PARAM_REFUSE reason=commit_failed fid=' + fid + ' label=' + label + ' verify=' + (res && res.verify)); if (ui.setStat) ui.setStat('⛔ the edit was not recorded'); return { ok: false, reason: 'commit_failed' }; }
    console.log('§RVT_PARAM_SET row=' + res.id + ' fid=' + fid + ' element_id=' + info.tag + ' path=' + p.row.parameters.path + ' value=' + JSON.stringify(p.row.parameters.value) + ' expect=' + JSON.stringify(p.row.parameters.expect) + ' verify=' + res.verify);
    if (ui.syncHistory) ui.syncHistory();
    if (ui.setStat) ui.setStat(label + ' of Revit element ' + info.tag + ' → "' + p.row.parameters.value + '" (one signed row, Ctrl+Z undoes it; File ▸ Save back to Revit writes it)');
    return { ok: true, row: res.id };
  }
  async function setType(fid, guid, typeTag, ui) {
    ui = ui || {};
    var info = await infoOf(guid), p = planType(fid, info && info.tag, typeTag, ops(), source && source.types);
    if (p.refuse) { console.log('§RVT_TYPE_REFUSE reason=' + p.refuse + ' fid=' + fid + ' (nothing committed)'); if (ui.setStat) ui.setStat('⛔ ' + p.why); return { ok: false, reason: p.refuse }; }
    var res = await window.Bonsai.oplog.commit(p.row, {});
    if (!res || res.id == null) { console.log('§RVT_TYPE_REFUSE reason=commit_failed fid=' + fid); if (ui.setStat) ui.setStat('⛔ the edit was not recorded'); return { ok: false, reason: 'commit_failed' }; }
    console.log('§RVT_TYPE_SET row=' + res.id + ' fid=' + fid + ' element_id=' + info.tag + ' type=' + p.row.parameters.value + ' expect=' + p.row.parameters.expect + ' verify=' + res.verify);
    if (ui.syncHistory) ui.syncHistory();
    if (ui.setStat) ui.setStat('Type of Revit element ' + info.tag + ' → ' + (p.row.parameters.name || p.row.parameters.value) + ' (one signed row, Ctrl+Z undoes it; Save back to Revit writes it)');
    return { ok: true, row: res.id };
  }
  // render(fid, guid, ui): the "Revit" block appended to #pp-panel (called after the Properties panel drew the part)
  async function render(fid, guid, ui) {
    var P = document.getElementById('pp-panel'); if (!P || !guid) return null;
    var info = await infoOf(guid); if (!info || !info.tag) return null;
    var cur = current(fid, ops(), info.reader), old = document.getElementById('pp-rvt'); if (old) old.remove();
    var box = document.createElement('div'); box.id = 'pp-rvt';
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    box.innerHTML = '<div class="pp-g">Revit (element ' + esc(info.tag) + ')</div>' + Object.keys(PARAMS).map(function (l) {
      return '<div class="pp-r" data-rvt-param="' + l + '"><span>' + l + '</span><b><input class="pp-rsel" data-rvt-input="' + l + '" value="' + esc(cur[l].value) + '" style="width:110px"> <button data-rvt-set="' + l + '" class="pp-rsel">Set</button> <span class="dm-src' + (cur[l].source === 'edit' ? ' user">you' : '">' + (cur[l].source === 'reader' ? 'Revit' : '—')) + '</span></b></div>';
    }).join('');
    var T = source && source.types, tc = T ? typeCurrent(fid, info.tag, ops(), T) : null, tcls = T && T.cls[info.tag];
    if (tc && tcls && (T.byCls[tcls] || []).length) {   // §RVT-ONE-APPLY: the Type row (types of the same class only)
      var row = document.createElement('div'); row.className = 'pp-r'; row.setAttribute('data-rvt-param', 'Type');
      row.innerHTML = '<span>Type</span><b><select class="pp-rsel" data-rvt-input="Type" style="width:150px">' + T.byCls[tcls].map(function (t) { return '<option value="' + esc(t) + '"' + (t === tc.value ? ' selected' : '') + '>' + esc(T.name[t] || t) + '</option>'; }).join('') +
        '</select> <button data-rvt-settype="1" class="pp-rsel">Set</button> <span class="dm-src' + (tc.source === 'edit' ? ' user">you' : '">Revit') + '</span></b>';
      box.appendChild(row);
      row.querySelector('button').onclick = function () { setType(fid, guid, row.querySelector('select').value, ui).then(function () { render(fid, guid, ui); }); };
    }
    P.appendChild(box);
    Array.prototype.forEach.call(box.querySelectorAll('button[data-rvt-set]'), function (b) {
      b.onclick = function () { var l = b.getAttribute('data-rvt-set'); set(fid, guid, l, box.querySelector('[data-rvt-input="' + l + '"]').value, ui).then(function () { render(fid, guid, ui); }); };
    });
    console.log('§RVT_PARAM_PANEL fid=' + fid + ' element_id=' + info.tag + ' ' + Object.keys(PARAMS).map(function (l) { return l + '=' + JSON.stringify(cur[l].value) + '(' + cur[l].source + ')'; }).join(' ') + ' type=' + (tc ? tc.value + '(' + tc.source + ') options=' + ((T.byCls[tcls] || []).length) : 'none'));
    return cur;
  }
  // ── §RVT-ROUNDTRIP-TOUR T-G6 (Witness: W-RVT-HANDBACK-UI): "Save back to Revit…" — the change file (RvtDelta, engine rvtio) + the kept .rvt
  // bytes → the local instrument's POST /v1/apply → one result row per op (applied / YELLOW refused + reason) and one YELLOW row per
  // not_applied_here entry → downloads <stem>.edited.rvt + <stem>.rvtdelta.result.json. Oracle for the witness: window.__rvtHandback.
  var READER = 'rvt-rs 0.29.0 @ 4980cbe';
  var WORKER = 'ifc_open_worker.js';   // WORKER: the open worker str_walker_outliner.js runs (its code stamp, §4k)
  function vaultUrl() { return 'http://127.0.0.1:' + (window.__rvtVaultPort || 47800); }   // the port is fixed (47800); the hook is the witness's only
  async function hello() {
    // a page busy drawing a big scene answers a fetch late (LargeRVT §4i / §4j: the Viewer's reach took 4.7 s with three models and gave up at 0.3 s). An ABSENT instrument refuses at once, so only a TIMEOUT is retried: once, with a long wait.
    // §RVT-FILM-V2 (takes 2026-12-20, measured twice): on a busy page the abort timer and the instrument's answer wait in the same queue and the timer runs first, so a LISTENING instrument
    // was called absent after 7 tries of 10 s. A short timeout cannot tell "busy" from "absent" here; an absent instrument REFUSES the connection at once. So: one quick try, then ONE
    // try with a 3-minute cap whose only job is to end a hung socket; the wait is said in the log.
    for (var i = 0; i < 2; i++) {
      if (i) console.log('§RVT_HELLO_WAIT (no answer read in 0.6 s: the page is busy or the instrument slow; waiting for the answer itself, a refusal would end this at once)');
      var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, i ? 180000 : 600);
      try { var r = await fetch(vaultUrl() + '/v1/hello', { signal: ac.signal, cache: 'no-store' }); var h = r.ok ? await r.json() : null; if (h && window.RvtSavedParams) window.RvtSavedParams.sawInstrument(); return h; } catch (e) { if (!(e && e.name === 'AbortError')) { console.log('§RVT_HELLO_FAIL error=' + String(e && e.name || e) + ' (not a timeout: the instrument is not there)'); return null; } } finally { clearTimeout(t); }   // no-store: the Modeller's service worker answers a plain GET from its cache otherwise · §4k: an answer is remembered (sawInstrument), so a small file may ask next time
    }
    return null;
  }
  function download(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 5000); }
  function showRows(rows, head) {
    var old = document.getElementById('rvt-handback'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'rvt-handback';
    d.style.cssText = 'position:fixed;bottom:74px;right:330px;z-index:42;width:380px;max-height:50vh;overflow:auto;padding:10px 12px;background:rgba(20,22,30,0.96);border:1px solid #2c303a;border-radius:12px;color:#c7cdd8;font:12px system-ui,sans-serif';
    var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    d.innerHTML = '<div style="display:flex;justify-content:space-between;font-size:10px;letter-spacing:.14em;color:#5b6473;margin-bottom:6px"><span>SAVE BACK TO REVIT</span><button id="rvt-handback-x" style="background:none;border:0;color:#8a93a0;cursor:pointer">×</button></div>' +
      '<div style="margin-bottom:6px">' + esc(head) + '</div>' + rows.map(function (r) {
        var y = r.status !== 'applied';
        return '<div class="rvt-hb-row" data-status="' + esc(r.status) + '" style="padding:3px 6px;margin:2px 0;border-radius:6px;' + (y ? 'background:rgba(245,217,10,.16)' : 'background:rgba(70,185,85,.14)') + '">' +
          '<b>' + esc(r.what) + '</b> — ' + esc(r.status === 'applied' ? 'written into the .rvt' : r.status + ': ' + r.reason) + '</div>';
      }).join('');
    document.body.appendChild(d); d.querySelector('#rvt-handback-x').onclick = function () { d.remove(); };
  }
  function whatOf(o, r) {   // one readable line per op, the same for every kind
    var id = r.element_id;
    if (r.kind === 'set_param') return (o.param ? o.param.name.replace(/^ALL_MODEL_(INSTANCE_)?/, '').toLowerCase() : 'parameter') + ' of element ' + id + ' = "' + (r.value == null ? '' : r.value) + '"';
    if (r.kind === 'move') { var v = o.value || {}; return 'move of element ' + id + ' by (' + [v.dx, v.dy, v.dz].map(function (x) { return (+x || 0).toFixed(3); }).join(', ') + ') m'; }
    if (r.kind === 'retype') return 'type of element ' + id + ' → ' + ((o.value && o.value.name) || r.value);
    if (r.kind === 'delete') return 'delete element ' + id;
    if (r.kind === 'insert') return 'new ' + (((o.provenance || {}).device) || ((o.target || {}).class) || 'element') + (r.detail && r.detail.new_element_id ? ' = element ' + r.detail.new_element_id + ' (a copy of element ' + r.detail.template + ')' : ' (a copy of an element like ' + id + ')');   // §RVT-CREATE-INSERT
    return r.kind + ' of element ' + id;
  }
  async function needDelta() { if (!window.RvtDelta) await loadScript('rvt_delta.js?v=bf29c113'); }   // the ONE lazy site of rvt_delta.js (Save back + the walk filter)
  async function saveBack(ui) {
    ui = ui || {};
    var say = function (t) { if (ui.setStat) ui.setStat(t); }, out = { rows: [], reason: null };
    window.__rvtHandback = out;
    if (!(await affirm('modeller-saveback'))) { out.reason = 'affirm_declined'; console.log('§RVT_HANDBACK refused reason=affirm_declined'); say('Cancelled: nothing was written.'); return out; }
    var fin = function (reason, text) { out.reason = reason; console.log('§RVT_HANDBACK refused reason=' + reason); say(text); showRows([], text); return out; };
    if (!source) return fin('no_rvt_source', 'Open a Revit .rvt first: Save back writes into the file you opened.');
    await needDelta();
    var db = await window.OpenBuildingDb.get(), O = window.Bonsai.oplog;
    var src = { kind: 'rvt', file: source.name, sha256: source.sha256, revit: source.meta.revit || null, document_guid: source.meta.document_guid || null, document_increments: source.meta.document_increments == null ? null : source.meta.document_increments, reader: READER };
    // §RVT-PARITY step 2: the control table (modeller/rvt_write_capability.json) decides which ops may be written; this menu only asks it
    if (!window.RvtCapability) await loadScript('rvt_capability.js?v=73078f66');
    if (!window.__rvtCapTable) { try { window.__rvtCapTable = await (await fetch('rvt_write_capability.json?v=b2294188')).json(); } catch (e) { window.__rvtCapTable = null; } }
    if (!window.__rvtCapTable) return fin('no_capability_table', 'The write-back control table did not load: nothing is written without it.');
    var capTable = window.__rvtCapTable, capDecide = function (q) { return window.RvtCapability.decide(capTable, q); };
    // ALL rows, the undone ones flagged: the Modeller's Delete is soft (the opened element's seed row is undone), so the change file needs them (§RVT-ONE-APPLY)
    var allRows = O._rowsGet ? O._rowsGet().all.map(function (r) { return r.undone ? Object.assign({}, r.op, { undone: 1 }) : r.op; }) : O._geomOps();
    var b = window.RvtDelta.build({ db: db, ops: allRows, guidByFid: window.__arcGuidByFid || {}, source: src, made: { app: 'BIM OOTB Modeller', at: new Date().toISOString() }, engine: 'rvt-vault', capability: capDecide });   // §RVT-ONE-APPLY: set_param, move, delete, retype
    console.log(b.line);
    var d = b.delta;
    var na = d.not_applied_here.map(function (x) { return { what: x.op + (x.global_id ? ' on ' + x.global_id.slice(0, 8) : ''), status: 'not applied', reason: x.reason }; });
    if (!d.ops.length) { out.rows = na; console.log('§RVT_HANDBACK ops=0 applied=0 yellow=' + na.length + ' bytes=0'); say('Nothing to write back: no edit the control table lets through (see why below).'); showRows(na, 'Nothing to write back into the .rvt.'); return out; }
    var h = await hello();
    if (!h) return fin('no_instrument', 'Start the local instrument (rvt-vault) on this computer, then Save back again: it writes the .rvt here, nothing is uploaded.');
    say('The local instrument is writing ' + d.ops.length + ' change' + (d.ops.length > 1 ? 's' : '') + ' into a copy of ' + source.name + '…');
    var j = new TextEncoder().encode(JSON.stringify(d)), pre = new Uint8Array(4); new DataView(pre.buffer).setUint32(0, j.length);
    var t0 = performance.now(), resp, raw;
    var stopWatch = window.RvtSavedParams && window.RvtSavedParams.watch ? window.RvtSavedParams.watch(vaultUrl(), 'Save back (' + Math.round(source.size / 1048576) + ' MB)', say) : function () { };   // §RVT-PROGRESS
    try { resp = await fetch(vaultUrl() + '/v1/apply', { method: 'POST', body: new Blob([pre, j, source.bytes]), headers: { 'Content-Type': 'application/octet-stream' } }); raw = new Uint8Array(await resp.arrayBuffer()); }
    catch (e) { stopWatch(); return fin('instrument_unreachable', 'The local instrument stopped answering.'); }
    stopWatch();
    var n = raw.length >= 4 ? new DataView(raw.buffer).getUint32(0) : 0, res = null;
    try { res = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))); } catch (e) { return fin('bad_answer', 'The local instrument answered ' + resp.status + ' with no result.'); }
    var bytes = raw.subarray(4 + n);
    out.rows = (res.ops || []).map(function (r) { var o = d.ops[r.i] || {}; return { what: whatOf(o, r), kind: r.kind, status: r.status, reason: r.reason || '' }; }).concat(na);
    // an instrument without the one apply path (0.3.x) answers move / delete / retype "rvtio_unsupported": those rows stay YELLOW, as they should
    out.result = res; out.output_sha256 = res.output_sha256 || null; out.downloaded = [];
    if (bytes.length) {
      out.download_sha256 = hex(await crypto.subtle.digest('SHA-256', bytes));
      download(new Blob([bytes], { type: 'application/octet-stream' }), source.stem + '.edited.rvt'); out.downloaded.push(source.stem + '.edited.rvt');
    }
    download(new Blob([JSON.stringify(res, null, 1)], { type: 'application/json' }), source.stem + '.rvtdelta.result.json'); out.downloaded.push(source.stem + '.rvtdelta.result.json');
    var applied = out.rows.filter(function (r) { return r.status === 'applied'; }).length;
    console.log('§RVT_HANDBACK ops=' + d.ops.length + ' applied=' + applied + ' yellow=' + (out.rows.length - applied) + ' bytes=' + bytes.length + ' sha256=' + (out.download_sha256 || '-').slice(0, 12) + ' code=' + resp.status + ' nonet=' + res.nonet + ' secs=' + ((performance.now() - t0) / 1000).toFixed(1));
    var head = applied ? applied + ' change' + (applied > 1 ? 's' : '') + ' written into ' + source.stem + '.edited.rvt (saved to your downloads). Open it in Revit, or reopen it here.' : 'Nothing was written: see why below.';
    say(head); showRows(out.rows, head);
    return out;
  }
  // §RVT-WALK-UNFINISHED (bim-ootb prompts/RVT_LANE.md, owner decision 15): the walk of a discipline the .rvt-opened model already holds keeps only the placements
  // whose room holds no element of their kind. The rule itself is RvtDelta.unfinished (one definition with Save back's template rule); this only loads it.
  async function walkFilter(placements) {
    if (!source) return null;
    await needDelta();
    var db = await window.OpenBuildingDb.get(), rooms = {};   // the room boxes = the walker's own room source (the ONE owner: DiscWalker.spacesOf)
    ((window.DiscWalker && window.DiscWalker.spacesOf && window.DiscWalker.spacesOf(db)) || []).forEach(function (r) { rooms[r.guid] = [r.x0, r.x1, r.y0, r.y1, r.z0, r.z1]; });
    return window.RvtDelta.unfinished(db, placements, rooms);
  }
  return { walkFilter: walkFilter, PARAMS: PARAMS, PSET: PSET, TYPE_PATH: TYPE_PATH, current: current, plan: plan, typesOf: typesOf, typeCurrent: typeCurrent, planType: planType, open: open, set: set, setType: setType, render: render, infoOf: infoOf, saveBack: saveBack, source: function () { return source; } };
});
