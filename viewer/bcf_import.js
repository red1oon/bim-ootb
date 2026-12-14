// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// bcf_import.js - BCF IMPORT into the Issue Log: a consultant's .bcf/.bcfzip comes back in, one issue per topic, and a click on it restores its view.
// Implementing bim-ootb prompts/BCF_IMPORT.md "The Viewer glue" - Witness: W-BCF-IMPORT (viewer/tests/witness_bcf_import.js). Loaded on demand (APP.lazy('bcfimport')), never at boot.
// READ THE LOG: §BCF_IMPORT (counts, resolved / unresolved GUIDs), §BCF_IMPORT_UNRESOLVED, §BCF_IMPORT_PROBLEM, §BCF_RESTORE (the camera / selection / visibility a click applied).
// Owners reused, none re-implemented: unzip = erp/ad_attachment.js zipParse · XML + topics = common/bcf_read.js (on pdf/invoice_xml.js xmlTree) · the store = viewer/issues.js
// (IndexedDB bim_ootb_issues/issues) · camera = HistoryTap field 'cam' (viewer/universal_history.js) · selection = A.focusElement / A.clearFocusElement (nf_panel_search.js)
// · visibility = A.filterByGuids (panels.js) · IFC <-> three.js = A.ifc2three (scene.js) · clipping = renderer.clippingPlanes · colouring = A.showRuleModeTint (rule_checklist.js) (SPEC_COORDINATION §C1). A GUID resolves only by exact equality with elements_meta.guid; the rest is counted, never matched.
function setupBcfImport(A) {
  var TAG = '§BCF_IMPORT', MAX_BYTES = 64 * 1048576;   // PERF BUDGET (CLAUDE.md): the whole archive is held in memory while it is read

  function _guidsIn(guids) {   // the subset of guids the open building holds (elements_meta), exact equality, IN chunks of 500
    var have = new Set(); if (!guids.length || !A.dbQuery) return have;
    for (var i = 0; i < guids.length; i += 500) {
      var part = guids.slice(i, i + 500);
      A.dbQuery('SELECT guid FROM elements_meta WHERE guid IN (' + part.map(function () { return '?'; }).join(',') + ')', part).forEach(function (r) { have.add(r[0]); });
    }
    return have;
  }
  function _statusOf(bcfStatus) { var s = String(bcfStatus || '').toLowerCase(); return (s === 'closed' || s === 'resolved') ? 'fixed' : 'open'; }   // inverse of bcf_export.js _statusToBcf (Resolved / Closed are done)

  // one topic -> one Issue Log row (viewer/issues.js schema + kind:'bcf' + the topic as read)
  function _issueOf(t, have, fileName, bld) {
    var pv = t.primary >= 0 ? t.viewpoints[t.primary] : null;
    var sel = window.BcfRead.resolve(pv ? pv.selection : [], have), exc = window.BcfRead.resolve(pv ? pv.visibility.exceptions : [], have);
    var g = sel.resolved[0] || '', meta = g ? (A.dbQuery('SELECT ifc_class, element_name, storey, discipline FROM elements_meta WHERE guid = ?', [g])[0] || []) : [];
    var bcf = {};
    Object.keys(t).forEach(function (k) { if (k !== 'snapshot') bcf[k] = t[k]; });
    bcf.source = fileName; bcf.imported_at = new Date().toISOString();
    bcf.resolved = { selection: sel.resolved, unresolved: sel.unresolved, exceptions: exc.resolved, exceptionsUnresolved: exc.unresolved };
    return {
      kind: 'bcf', bcf: bcf,
      jpeg_blob: t.snapshot && t.snapshot.bytes ? new Blob([t.snapshot.bytes], { type: t.snapshot.type || 'application/octet-stream' }) : null,
      timestamp: t.date || null, element_guid: g, element_class: meta[0] || '', element_name: meta[1] || '', storey: meta[2] || '', discipline: meta[3] || '',
      building: bld, notes: t.description || '', status: _statusOf(t.status),
      gps_lat: null, gps_lng: null, gps_accuracy: null, compass_heading: null
    };
  }

  // the bytes of a .bcf / .bcfzip -> issue rows (a topic already imported for this building is REPLACED, same row id)
  A.importBcfBytes = async function (u8, fileName) {
    fileName = fileName || 'file.bcf';
    if (!(u8 instanceof Uint8Array)) u8 = new Uint8Array(u8);
    if (u8.length > MAX_BYTES) { console.log(TAG + ' REFUSED file=' + fileName + ' bytes=' + u8.length + ' over=' + MAX_BYTES); if (A.status) A.status.textContent = 'BCF file too large (' + Math.round(u8.length / 1048576) + ' MB, limit 64 MB)'; return null; }
    var entries;
    try { entries = await window.AdAttachment.zipParse(u8); }
    catch (e) { console.log(TAG + ' REFUSED file=' + fileName + ' why=' + JSON.stringify(e.message)); if (A.status) A.status.textContent = 'Not a readable BCF file: ' + e.message; return null; }
    var r = window.BcfRead.read(entries), bld = A.activeBuilding || '';
    var all = [], allExc = [];
    r.topics.forEach(function (t) { var pv = t.primary >= 0 ? t.viewpoints[t.primary] : null; if (pv) { all = all.concat(pv.selection); allExc = allExc.concat(pv.visibility.exceptions); } });
    var have = _guidsIn(all.concat(allExc).filter(function (g, i, a) { return a.indexOf(g) === i; }));
    var existing = (await A._getAllIssues()).filter(function (i) { return i.kind === 'bcf' && i.bcf && (i.building || '') === bld; });
    var db = await A._openIssuesDB(), tx = db.transaction('issues', 'readwrite'), store = tx.objectStore('issues'), ids = [], replaced = 0;
    var c = { comments: 0, viewpoints: 0, persp: 0, ortho: 0, nocam: 0, snapshots: 0, sel: 0, selRes: 0, exc: 0, excRes: 0 }, unresolved = [];
    var rows = r.topics.map(function (t) {
      var row = _issueOf(t, have, fileName, bld), old = existing.filter(function (i) { return i.bcf.guid && i.bcf.guid === t.guid; })[0];
      if (old) { row.id = old.id; replaced++; }
      c.comments += t.comments.length; c.viewpoints += t.viewpoints.length; if (row.jpeg_blob) c.snapshots++;
      var pv = t.primary >= 0 ? t.viewpoints[t.primary] : null, cam = pv && pv.camera;
      if (!cam) c.nocam++; else if (cam.kind === 'orthogonal') c.ortho++; else c.persp++;
      c.sel += row.bcf.resolved.selection.length + row.bcf.resolved.unresolved.length; c.selRes += row.bcf.resolved.selection.length;
      c.exc += row.bcf.resolved.exceptions.length + row.bcf.resolved.exceptionsUnresolved.length; c.excRes += row.bcf.resolved.exceptions.length;
      row.bcf.resolved.unresolved.concat(row.bcf.resolved.exceptionsUnresolved).forEach(function (g) { unresolved.push({ topic: t.guid, guid: g }); });
      return row;
    });
    rows.forEach(function (row) { var q = row.id != null ? store.put(row) : store.add(row); q.onsuccess = function () { ids.push(q.result); }; });
    await new Promise(function (res, rej) { tx.oncomplete = res; tx.onerror = function () { rej(tx.error); }; });
    db.close();
    console.log(TAG + ' file=' + fileName + ' version=' + r.version + ' topics=' + r.topics.length + ' comments=' + c.comments + ' viewpoints=' + c.viewpoints +
      ' persp=' + c.persp + ' ortho=' + c.ortho + ' nocam=' + c.nocam + ' snapshots=' + c.snapshots + ' sel=' + c.sel + ' sel_resolved=' + c.selRes + ' sel_unresolved=' + (c.sel - c.selRes) +
      ' vis_exc=' + c.exc + ' vis_exc_resolved=' + c.excRes + ' problems=' + r.problems.length + ' replaced=' + replaced + ' building=' + bld + ' ids=' + ids.join(','));
    unresolved.slice(0, 50).forEach(function (u) { console.log(TAG + '_UNRESOLVED topic=' + u.topic + ' guid=' + u.guid); });
    if (unresolved.length > 50) console.log(TAG + '_UNRESOLVED more=' + (unresolved.length - 50));
    r.problems.forEach(function (p) { console.log(TAG + '_PROBLEM name=' + p.name + ' why=' + JSON.stringify(p.why)); });
    if (A.status) A.status.textContent = 'Imported ' + r.topics.length + ' BCF issue(s)' + (c.sel - c.selRes ? ' · ' + (c.sel - c.selRes) + ' element(s) not in this building' : '');
    var panel = document.getElementById('issues-panel');
    if (panel && panel.classList.contains('active') && A._renderIssueList) await A._renderIssueList();
    return { ids: ids, topics: r.topics.length, counts: c, unresolved: unresolved.length, problems: r.problems, version: r.version };
  };

  // the Issues toolbar's file input (viewer.html #issues-import-bcf-file)
  A.importBcfFiles = async function (files) {
    var out = [];
    for (var i = 0; i < (files || []).length; i++) { var f = files[i]; out.push(await A.importBcfBytes(new Uint8Array(await f.arrayBuffer()), f.name)); }
    return out;
  };

  // ClippingPlanes (SPEC_COORDINATION §C1): BCF 3.0 README "The Direction vector points in the invisible direction meaning the half-space that is clipped"; three.js keeps the side where
  // normal.p + constant >= 0, so the scene plane's normal is -Direction (axis swap only: A.ifc2threeDir) through ifc2three(Location). Global renderer.clippingPlanes (the section owner the
  // Viewer's own tools use); the previous BCF set is replaced or cleared on the next restore, never left behind.
  function _applyClipping(list) {
    var R = A.renderer; if (!R || typeof THREE === 'undefined' || !A.ifc2three || !A.ifc2threeDir) return 0;
    if (A._bcfClip && R.clippingPlanes === A._bcfClip) R.clippingPlanes = [];
    A._bcfClip = null;
    if (!list.length) return 0;
    var planes = list.map(function (c) {
      var d = A.ifc2threeDir(c.direction[0], c.direction[1], c.direction[2]), L = A.ifc2three(c.location[0], c.location[1], c.location[2]);
      var n = new THREE.Vector3(-d.x, -d.y, -d.z).normalize();
      return new THREE.Plane().setFromNormalAndCoplanarPoint(n, new THREE.Vector3(L.x, L.y, L.z));
    });
    R.clippingPlanes = planes; A._bcfClip = planes; if (A.markDirty) A.markDirty();
    return planes.length;
  }
  // Coloring (BCF README: "The color is given in ARGB format ... If 8 digits are present, the first two represent the alpha"): resolved GUIDs are tinted through the Viewer's ONE
  // generic tint (rule_checklist.js A.showRuleModeTint, {guid: key} + {key: colour}); unresolved GUIDs are counted, never matched; alpha is not representable there and is counted.
  function _applyColoring(groups) {
    var out = { groups: 0, resolved: 0, total: 0, alpha: 0, why: null };
    if (A._bcfTintOn && A.exitRuleModeTint) { A.exitRuleModeTint(); A._bcfTintOn = false; }
    if (!groups.length) return out;
    var all = []; groups.forEach(function (g) { out.total += g.guids.length; all = all.concat(g.guids); });
    var have = _guidsIn(all.filter(function (g, i, a) { return a.indexOf(g) === i; })), map = {}, colors = {};
    groups.forEach(function (g) { var hex = g.color.length === 8 ? g.color.slice(2) : g.color; if (g.color.length === 8) out.alpha++; colors[hex] = '#' + hex.toLowerCase(); var n = 0;
      g.guids.forEach(function (x) { if (have.has(x)) { map[x] = hex; n++; } }); out.resolved += n; if (n) out.groups++; });
    if (out.total > 1000 && A.status) A.status.textContent = 'This BCF view colours ' + out.total + ' elements (over 1000)';   // BCF README "Optimization Rules"
    if (!out.resolved) { out.why = 'none_resolved'; return out; }
    if (!A.showRuleModeTint) { out.why = 'no_tint_owner'; return out; }
    A.showRuleModeTint(map, colors); A._bcfTintOn = true;
    return out;
  }

  // A CLICK on an imported issue: visibility, then selection, then the camera, each through its owner
  A.bcfRestoreIssue = async function (iss) {
    var t = iss && iss.bcf, pv = t && t.primary >= 0 ? t.viewpoints[t.primary] : null;
    if (!pv) { console.log('§BCF_RESTORE topic=' + (t && t.guid) + ' skip=no-viewpoint'); return null; }
    var have = _guidsIn(pv.selection.concat(pv.visibility.exceptions).filter(function (g, i, a) { return a.indexOf(g) === i; }));
    var sel = window.BcfRead.resolve(pv.selection, have), exc = window.BcfRead.resolve(pv.visibility.exceptions, have), vis;
    if (A.filterByGuids) {
      if (!pv.visibility.defaultVisible && exc.resolved.length) { A.filterByGuids(new Set(exc.resolved)); vis = 'isolate'; }
      else if (!pv.visibility.defaultVisible) { vis = exc.unresolved.length ? 'skipped_unresolved' : 'skipped_empty'; }
      else if (exc.resolved.length) { var hide = new Set(exc.resolved), keep = new Set(); A.dbQuery('SELECT guid FROM elements_meta').forEach(function (r) { if (!hide.has(r[0])) keep.add(r[0]); }); A.filterByGuids(keep); vis = 'hide'; }
      else { if (A.activeGuidFilter) A.filterByGuids(null); vis = 'all'; }
    }
    if (sel.resolved.length) {
      if (!A.focusElement && A.loadNavigate) await A.loadNavigate();
      if (A.focusElement) A.focusElement(sel.resolved, { item: sel.resolved.length === 1, frame: false });
    } else if (A.clearFocusElement && A.focusedGuids && A.focusedGuids.length) A.clearFocusElement();
    var clip = _applyClipping(pv.clipping || []), color = _applyColoring(pv.coloring || []);
    var cam = pv.camera, line = '§BCF_RESTORE topic=' + t.guid + ' sel=' + sel.resolved.length + '/' + pv.selection.length +
      ' vis=' + pv.visibility.defaultVisible + ':' + exc.resolved.length + '/' + pv.visibility.exceptions.length + ':' + vis +
      ' clip=' + (pv.clipping || []).length + ' clipApplied=' + clip + ' color=' + color.groups + ':' + color.resolved + '/' + color.total + (color.alpha ? ' alphaIgnored=' + color.alpha : '') + (color.why ? ' colorSkip=' + color.why : '');
    if (!cam || !A.ifc2three || !window.HistoryTap) { console.log(line + ' cam=none' + (cam ? ' skip=no-frame-or-tap' : '')); return { sel: sel, vis: vis, cam: null }; }
    var P = cam.pos, D = cam.dir, dl = Math.hypot(D[0], D[1], D[2]) || 1, u = [D[0] / dl, D[1] / dl, D[2] / dl];
    var p3 = A.ifc2three(P[0], P[1], P[2]), q3 = A.ifc2three(P[0] + u[0], P[1] + u[1], P[2] + u[2]);
    var d3 = [q3.x - p3.x, q3.y - p3.y, q3.z - p3.z];   // a direction = the difference of two converted points (the map is affine)
    var fov = cam.kind === 'perspective' ? cam.fov : (A.camera && A.camera.fov) || 60, dist = null, pivot;
    if (cam.kind === 'orthogonal') { dist = cam.scale / (2 * Math.tan(fov * Math.PI / 360)); pivot = 'ortho_scale'; }
    else {
      var along = function (c) { return c ? (c[0] - P[0]) * u[0] + (c[1] - P[1]) * u[1] + (c[2] - P[2]) * u[2] : 0; };
      var ctr = null;
      if (sel.resolved.length) { var part = sel.resolved.slice(0, 500); var s = A.dbQuery('SELECT AVG(center_x), AVG(center_y), AVG(center_z) FROM element_transforms WHERE guid IN (' + part.map(function () { return '?'; }).join(',') + ')', part)[0]; if (s && s[0] != null) ctr = s; }
      if (ctr && along(ctr) > 0.1) { dist = along(ctr); pivot = 'sel'; }
      else { var m = A.dbQuery('SELECT AVG(center_x), AVG(center_y), AVG(center_z) FROM element_transforms')[0]; if (m && m[0] != null && along(m) > 0.1) { dist = along(m); pivot = 'model'; } }
      if (dist == null) { dist = 1; pivot = 'fallback'; }
    }
    var tg = [p3.x + d3[0] * dist, p3.y + d3[1] * dist, p3.z + d3[2] * dist], view = { p: [p3.x, p3.y, p3.z], t: tg };
    if (cam.kind === 'perspective') view.f = cam.fov;
    window.HistoryTap.applyView({ cam: view }, 'BCF ' + (t.title || t.guid));
    var f6 = function (a) { return a.map(function (x) { return (+x).toFixed(6); }).join(','); };
    console.log(line + ' cam=' + (cam.kind === 'orthogonal' ? 'ortho' : 'persp') + ' pos_ifc=' + f6(P) + ' dir_ifc=' + f6(u) + ' fov=' + (+fov).toFixed(3) +
      (cam.kind === 'orthogonal' ? ' scale=' + cam.scale : '') + ' pivot=' + pivot + ' dist=' + dist.toFixed(3) + ' three_pos=' + f6(view.p));
    return { sel: sel, vis: vis, cam: view, pivot: pivot };
  };

  console.log('§BCF_IMPORT_MODULE loaded');
}
if (typeof window !== 'undefined') window.setupBcfImport = setupBcfImport;
