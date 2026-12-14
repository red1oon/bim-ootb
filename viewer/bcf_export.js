// bcf_export.js — the Viewer's BCF 2.1 EXPORT GLUE (its import is viewer/bcf_import.js + common/bcf_read.js, prompts/BCF_IMPORT.md): which issues, which camera, which selection.
// The bytes are written by the ONE writer common/bcf_write.js (window.BcfWrite, prompts/SPEC_COORDINATION.md §C1 — Witness: W-BCF-ROUNDTRIP); this file carries no zip / CRC / XML code.
// One BCF Topic per saved Issue (A._getAllIssues(), viewer/issues.js) — clashes AND freeform notes both export, not just clashes.
// An IMPORTED topic (kind:'bcf', viewer/bcf_import.js) goes back AS READ (its folder verbatim: same Topic Guid, title, author, dates, every comment and viewpoint); only a status the
// user changed here is written into it (TopicStatus + ModifiedDate/ModifiedAuthor), so the consultant's tool sees its own topic come back, not a new one.
// The per-clash domain mapping (status→BCF-status, severity→BCF-priority, description/title shape) is ported from ~/IfcOpenShell/src/bonsai/bonsai/bim/module/federation/bcf/bcf_generator.py's
// BCFGenerator, re-sourced from the Viewer's OWN real fields:
//   status   ← A._clashStatuses[A._clashPairKey(guid_a,guid_b)] (viewer/measure.js's lifecycle: '' / 'Reviewed' / 'Resolved' / 'Accepted')
//   priority ← the issue's own stored `severity` label ('Hard clash'/'Soft clash'/'Clearance violation', viewer/clash_rules.json)
//   viewpoint← the issue's own captured camera_pos/camera_target (clash_snag.js), converted to the MODEL frame (A.three2ifc); the isometric-from-bbox fallback
//              (viewpoint_manager.generate_clash_viewpoint) only when no camera was stored
//   snapshot ← the issue's own stored PNG blob (issues.js `jpeg_blob`, PNG bytes despite the name); none → no <Snapshot> (BCF-valid, optional)
//   GUIDs    ← <Selection> of the viewpoint (markup.xsd: ReferenceLink is a URL, so element GUIDs are not written there)
function setupBcfExport(A) {
  function W() { var w = (typeof self !== 'undefined' && self.BcfWrite) || (typeof BcfWrite !== 'undefined' ? BcfWrite : null); if (!w) throw new Error('the BCF writer (common/bcf_write.js) is not loaded'); return w; }   // eslint-disable-line no-undef
  function _uuid() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.from(b, function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  // ── domain mapping, ported from bcf_generator.py's _map_status_to_bcf/_calculate_priority,
  // re-keyed onto the Viewer's REAL status/severity vocabulary (see file header). ──────────────────
  function _statusToBcf(status) {
    if (status === 'Resolved') return 'Resolved';
    if (status === 'Accepted') return 'Closed';
    return 'Open';                                  // '' or 'Reviewed' — still open in the Viewer's cycle
  }
  function _priorityFromSeverity(label) {
    if (label === 'Hard clash') return 'Critical';
    if (label === 'Soft clash') return 'Major';
    if (label === 'Clearance violation') return 'Minor';
    return 'Normal';
  }
  function _friendlyClass(ifcClass) { return (ifcClass || '?').replace('Ifc', '').replace('StandardCase', ''); }

  // Isometric camera fallback for issues saved without a live viewpoint — pure port of
  // viewpoint_manager.py's generate_clash_viewpoint(angle='isometric') (bpy/mathutils dropped, the
  // actual math is plain vector arithmetic).
  function _isometricViewpoint(center, bboxSize) {
    var distance = (bboxSize || 5) * 1.5;
    var off = [1, -1, 1], ol = Math.hypot(off[0], off[1], off[2]);
    var offset = [off[0] / ol * distance, off[1] / ol * distance, off[2] / ol * distance];
    var pos = [center[0] + offset[0], center[1] + offset[1], center[2] + offset[2]];
    var d = [center[0] - pos[0], center[1] - pos[1], center[2] - pos[2]];
    var dl = Math.hypot(d[0], d[1], d[2]) || 1;
    return { pos: pos, dir: [d[0] / dl, d[1] / dl, d[2] / dl], up: [0, 0, 1] };
  }

  // ── one Issue record (viewer/issues.js schema) → one resolved topic-fields object. ────────────────
  function _issueToTopic(issue) {
    var isClash = issue.type === 'clash';
    var dateIso = issue.timestamp || new Date().toISOString();
    var refGuids = isClash ? [issue.element_guid, issue.element_b_guid].filter(Boolean) : [issue.element_guid].filter(Boolean);

    var status = '';
    if (isClash && A._clashPairKey && A._clashStatuses) {
      status = A._clashStatuses[A._clashPairKey(issue.element_guid, issue.element_b_guid)] || '';
    }

    var title, description, labels;
    if (isClash) {
      var nameA = issue.element_name || _friendlyClass(issue.element_class);
      var nameB = issue.element_b_name || _friendlyClass(issue.element_b_class);
      title = 'Clash: ' + nameA + ' vs ' + nameB;
      description = 'Element A: ' + nameA + ' (' + (issue.element_class || '?') + ')\n' +
        'Element B: ' + nameB + ' (' + (issue.element_b_class || '?') + ')\n' +
        'Disciplines: ' + (issue.discipline_pair || '').replace('|', ' vs ') + '\n' +
        'Overlap: ' + (issue.overlap_mm != null ? issue.overlap_mm + 'mm' : 'n/a') + '\n' +
        'Storey: ' + (issue.storey || '?') + '\n' +
        'Status: ' + (status || 'Open');
      labels = [issue.discipline_pair || '', issue.element_class || '', issue.element_b_class || ''].filter(Boolean);
    } else {
      title = issue.notes ? issue.notes.slice(0, 80) : ('Site note — ' + (issue.element_name || issue.element_class || issue.element_guid || 'unlabeled'));
      description = (issue.notes || '') + '\nElement: ' + (issue.element_name || issue.element_guid || '?') +
        (issue.storey ? ('\nStorey: ' + issue.storey) : '');
      labels = [issue.discipline || ''].filter(Boolean);
    }

    var camera;
    try {
      var pos = typeof issue.camera_pos === 'string' ? JSON.parse(issue.camera_pos) : issue.camera_pos;
      var tgt = typeof issue.camera_target === 'string' ? JSON.parse(issue.camera_target) : issue.camera_target;
      if (pos && tgt) {
        // BCF coordinates are the model's world (IFC, Z up); camera_pos/camera_target are three.js scene numbers (clash_snag.js) -> A.three2ifc
        // (scene.js; prompts/BCF_IMPORT.md "Frame": this used to write the scene numbers with an up of (0,0,1), wrong in every other tool).
        if (A.three2ifc) {
          var pI = A.three2ifc(pos.x, pos.y, pos.z), tI = A.three2ifc(tgt.x, tgt.y, tgt.z);
          pos = { x: pI.ix, y: pI.iy, z: pI.iz }; tgt = { x: tI.ix, y: tI.iy, z: tI.iz };
        }
        var d = [tgt.x - pos.x, tgt.y - pos.y, tgt.z - pos.z], dl = Math.hypot(d[0], d[1], d[2]) || 1;
        camera = { pos: [pos.x, pos.y, pos.z], dir: [d[0] / dl, d[1] / dl, d[2] / dl], up: [0, 0, 1], fov: 60 };
      }
    } catch (e) {}
    if (!camera) {
      // No stored viewpoint — fall back to the Federation module's isometric-from-position math.
      var c0 = refGuids.length && A.dbQuery ? A.dbQuery('SELECT center_x, center_y, center_z FROM element_transforms WHERE guid = ?', [refGuids[0]]) : [];   // IFC (the columns are center_*, prompts/BCF_IMPORT.md)
      var center = c0.length ? [c0[0][0], c0[0][1], c0[0][2]] : [0, 0, 0];
      var iso = _isometricViewpoint(center, 5);
      camera = { pos: iso.pos, dir: iso.dir, up: iso.up, fov: 60 };
    }

    var topicGuid = _uuid(), vpGuid = _uuid(), author = A._bcfAuthor ? A._bcfAuthor() : 'BIM OOTB Viewer';   // A._bcfAuthor: the team identity when one is known (SPEC_COORDINATION §C4), else the app
    return {   // the bcf_read.js Topic shape (common/bcf_write.js writes it)
      guid: topicGuid, folder: topicGuid, type: isClash ? 'Clash' : 'Comment', status: _statusToBcf(status),
      priority: isClash ? _priorityFromSeverity(issue.severity) : 'Normal', index: null,
      title: title, description: description, labels: labels, date: dateIso, author: author,
      modifiedDate: null, modifiedAuthor: null, dueDate: null, assignedTo: null, stage: null, referenceLinks: [],
      header: { filename: (A.activeBuilding || 'model') + '.ifc', date: dateIso, ifcProject: null },
      comments: issue.notes && isClash ? [{ guid: _uuid(), date: dateIso, author: author, text: issue.notes, viewpointGuid: null, modifiedDate: null, modifiedAuthor: null }] : [],
      viewpoints: [{ guid: vpGuid, file: 'viewpoint.bcfv', snapshotName: issue.jpeg_blob && issue.jpeg_blob.size ? 'snapshot.png' : null, index: null,
        camera: { kind: 'perspective', pos: camera.pos, dir: camera.dir, up: camera.up, fov: camera.fov }, selection: refGuids, visibility: { defaultVisible: true, exceptions: [] }, coloring: [], clipping: [] }],
      primary: 0
    };
  }

  // an IMPORTED row (kind:'bcf') -> its topic as read + the one edit the Viewer can make (the status: viewer/issues.js 'open' | 'fixed')
  function _importedToTopic(issue) {
    var b = issue.bcf, t = {}; Object.keys(b).forEach(function (k) { t[k] = b[k]; });
    var wasDone = /^(closed|resolved)$/i.test(String(b.status || '')), isDone = issue.status === 'fixed';
    if (wasDone !== isDone) t.edit = { status: isDone ? 'Resolved' : 'Open', modifiedDate: issue.status_changed_at || new Date().toISOString(), modifiedAuthor: A._bcfAuthor ? A._bcfAuthor() : 'BIM OOTB Viewer' };
    return t;
  }

  // ── browser side: collect real Issues → topics → common/bcf_write.js → download. ────────────────────
  A.exportBcf = async function (opts) {
    opts = opts || {};
    var allIssues = await A._getAllIssues();
    var issues = opts.ids ? allIssues.filter(function (i) { return opts.ids.indexOf(i.id) !== -1; }) : allIssues;
    if (!issues.length) { console.log('§BCF export skipped — no saved issues'); if (A.status) A.status.textContent = 'No issues to export as BCF'; return null; }
    var topics = issues.map(function (i) { return i.kind === 'bcf' && i.bcf && i.bcf.raw ? _importedToTopic(i) : _issueToTopic(i); });
    if (topics.some(function (t) { return t.edit; }) && !(typeof self !== 'undefined' && self.InvoiceXml) && A.lazy) await A.lazy('bcfimport');   // an edited imported topic is re-read by the ONE XML reader
    var xmlTree = typeof self !== 'undefined' && self.InvoiceXml ? self.InvoiceXml.xmlTree : opts.xmlTree;
    var entries = [], withSnapshot = 0, verbatim = 0, edited = 0;
    for (var i = 0; i < issues.length; i++) {
      var t = topics[i];
      if (!t.raw && t.viewpoints[0].snapshotName) { t.viewpoints[0].snapshotBytes = new Uint8Array(await issues[i].jpeg_blob.arrayBuffer()); withSnapshot++; }
      if (t.raw) { if (t.edit) edited++; else verbatim++; }
      entries = entries.concat(W().topicEntries(t, { xmlTree: xmlTree }));
    }
    var bytes = W().build(entries);
    console.log('§BCF export topics=' + issues.length + ' withSnapshot=' + withSnapshot + ' imported_verbatim=' + verbatim + ' imported_edited=' + edited + ' zipB=' + bytes.length);

    if (opts.download !== false) {
      var blob = new Blob([bytes], { type: 'application/octet-stream' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = (A.activeBuilding || 'model') + '.bcfzip'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      if (A.status) A.status.textContent = 'Exported ' + issues.length + ' issue(s) as BCF';
    }
    return { bytes: bytes, topicCount: issues.length };
  };

  // Exposed for node witnesses (pure builders only — no DOM/IDB dependency).
  A._bcf = { zipStore: function (f) { return W().zipStore(f); }, _statusToBcf: _statusToBcf, _priorityFromSeverity: _priorityFromSeverity, _issueToTopic: _issueToTopic, _importedToTopic: _importedToTopic };
  console.log('§BCF_EXPORT_MODULE loaded');
}
