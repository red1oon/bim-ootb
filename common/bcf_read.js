// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// bcf_read.js - the ONE reader of a BCF file (BCF-XML 2.0 / 2.1 / 3.0, buildingSMART): the entries of the unzipped .bcf/.bcfzip in, the topics out. PURE (node + browser, UMD).
// Implementing bim-ootb prompts/BCF_IMPORT.md "The reader" - Witness: W-BCF-IMPORT (viewer/tests/witness_bcf_import.js); coloring, clipping, raw: prompts/SPEC_COORDINATION.md §C1 (W-BCF-ROUNDTRIP). The writer is common/bcf_write.js.
// Unzip is NOT here: erp/ad_attachment.js zipParse is the one zip reader (STORE + DEFLATE, CRC-checked). XML is NOT parsed here: pdf/invoice_xml.js xmlTree is the one XML
// reader (W-XML-DROP N3). Both are looked up when read() is called, never at load, so this file forces no load order.
// Reads only. Nothing is defaulted: a field the file does not carry is null (a list is []), a camera with a missing or non-numeric coordinate is null plus a problem line.
// API: read(entries:[{name, data:Uint8Array}], opts?:{xmlTree}) -> { version, topics:[Topic], problems:[{name, why}] }
//      resolve(guids, have:Set|function) -> { resolved:[], unresolved:[] }   (exact string equality only: a GUID the building does not hold is UNRESOLVED, never matched)
//   Topic = { guid, folder, type, status, title, priority, index, author, date, modifiedAuthor, modifiedDate, assignedTo, dueDate, stage, description, labels:[],
//             header:{ filename, date, ifcProject }, comments:[{ guid, date, author, text, viewpointGuid, modifiedDate, modifiedAuthor }],
//             viewpoints:[{ guid, file, snapshotName, index, camera, selection:[], visibility:{ defaultVisible, exceptions:[] }, coloring:[{color, guids:[]}], clipping:[{location, direction}] }],
//             primary (index into viewpoints, -1 = none), referenceLinks:[], raw:{<file in the topic folder>: bytes} (the folder as read: bcf_write.js re-exports it verbatim),
//             snapshot:{ name, type, bytes } | null }
//   camera = { kind:'perspective'|'orthogonal', pos:[x,y,z], dir:[x,y,z], up:[x,y,z], fov (perspective, degrees) | scale (orthogonal ViewToWorldScale), aspect | null }  (model world coordinates, as written)
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.BcfRead = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function xmlReader(opts) {   // the one XML reader, found at call time: opts.xmlTree (a node caller passes require('pdf/invoice_xml.js').xmlTree), else window.InvoiceXml loaded beside this file
    if (opts && typeof opts.xmlTree === 'function') return opts.xmlTree;
    var g = typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : {});
    if (g.InvoiceXml && g.InvoiceXml.xmlTree) return g.InvoiceXml.xmlTree;
    throw new Error('the XML reader (pdf/invoice_xml.js) is not loaded');
  }
  var dec = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;
  function text(u8) { var s = dec.decode(u8); return s.charCodeAt(0) === 0xFEFF ? s.slice(1) : s; }
  function kids(n, name) { return ((n && n.c) || []).filter(function (k) { return k.n === name; }); }
  function kid(n, name) { return kids(n, name)[0] || null; }
  function leaf(n) { return n ? n.t.replace(/\r\n?/g, '\n') : null; }          // exact text of a leaf element (entities decoded by the reader), never trimmed; line ends normalised as XML 1.0 §2.11 says a reader must
  function word(n) { var s = n ? String(n.t).trim() : ''; return s === '' ? null : s; }   // a value that is one word / number / date: surrounding blanks are layout
  function num(n) { var s = word(n); if (s == null) return NaN; var v = Number(s); return isFinite(v) ? v : NaN; }
  function vec(n) { var v = [num(kid(n, 'X')), num(kid(n, 'Y')), num(kid(n, 'Z'))]; return (v.every(function (x) { return !isNaN(x); })) ? v : null; }
  function intOrNull(n) { var v = num(n); return isNaN(v) ? null : v; }
  function joinPath(folder, file) {
    var parts = (folder ? folder.split('/') : []).concat(String(file).replace(/\\/g, '/').split('/')), out = [];
    parts.forEach(function (p) { if (p === '' || p === '.') return; if (p === '..') out.pop(); else out.push(p); });
    return out.join('/');
  }
  function imgType(name) { return /\.jpe?g$/i.test(name) ? 'image/jpeg' : /\.png$/i.test(name) ? 'image/png' : null; }

  function readCamera(vi, where, problems) {
    var pc = kid(vi, 'PerspectiveCamera'), oc = kid(vi, 'OrthogonalCamera'), c = pc || oc;
    if (!c) return null;
    var pos = vec(kid(c, 'CameraViewPoint')), dir = vec(kid(c, 'CameraDirection')), up = vec(kid(c, 'CameraUpVector'));
    var extra = pc ? num(kid(c, 'FieldOfView')) : num(kid(c, 'ViewToWorldScale'));
    if (!pos || !dir || !up || isNaN(extra)) { problems.push({ name: where, why: (pc ? 'PerspectiveCamera' : 'OrthogonalCamera') + ' with a missing or non-numeric value' }); return null; }
    var cam = { kind: pc ? 'perspective' : 'orthogonal', pos: pos, dir: dir, up: up, aspect: intOrNull(kid(c, 'AspectRatio')) };
    if (pc) cam.fov = extra; else cam.scale = extra;
    return cam;
  }
  function guidsOf(list) { var out = []; list.forEach(function (c) { var g = c.a.IfcGuid; if (g != null && g !== '' && out.indexOf(g) < 0) out.push(g); }); return out; }
  function readVisualization(vi, where, problems) {
    var comps = kid(vi, 'Components'), sel = [], exc = [], defVis = true;
    if (comps) {
      var s = kid(comps, 'Selection'), v = kid(comps, 'Visibility');
      if (s) sel = guidsOf(kids(s, 'Component'));
      if (v) { defVis = String(v.a.DefaultVisibility == null ? 'true' : v.a.DefaultVisibility).trim().toLowerCase() !== 'false'; exc = guidsOf(kids(kid(v, 'Exceptions'), 'Component')); }
      var old = kids(comps, 'Component');   // BCF 2.0: <Components><Component IfcGuid Selected Visible>
      if (old.length) {
        sel = sel.concat(guidsOf(old.filter(function (c) { return String(c.a.Selected).toLowerCase() === 'true'; }))).filter(function (g, i, a) { return a.indexOf(g) === i; });
        exc = exc.concat(guidsOf(old.filter(function (c) { return String(c.a.Visible).toLowerCase() === 'false'; }))).filter(function (g, i, a) { return a.indexOf(g) === i; });
      }
    }
    var coloring = [], col = comps ? kid(comps, 'Coloring') : null;   // BCF 2.1/3.0 Components/Coloring/Color@Color (6 or 8 hex digits, ARGB when 8) + its components
    if (col) kids(col, 'Color').forEach(function (c) { var hex = c.a.Color == null ? null : String(c.a.Color).trim(); var g = guidsOf(kids(c, 'Component').concat(kids(kid(c, 'Components'), 'Component')));
      if (!hex || !/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(hex)) { problems.push({ name: where, why: 'Coloring/Color with a bad Color attribute ' + JSON.stringify(c.a.Color) }); return; } coloring.push({ color: hex, guids: g }); });
    var clipping = [];   // ClippingPlanes/ClippingPlane(Location, Direction); BCF 3.0: "The Direction vector points in the invisible direction meaning the half-space that is clipped"
    kids(kid(vi, 'ClippingPlanes'), 'ClippingPlane').forEach(function (cp) { var L = vec(kid(cp, 'Location')), D = vec(kid(cp, 'Direction'));
      if (!L || !D) { problems.push({ name: where, why: 'ClippingPlane with a missing or non-numeric value' }); return; } clipping.push({ location: L, direction: D }); });
    return { camera: readCamera(vi, where, problems), selection: sel, visibility: { defaultVisible: defVis, exceptions: exc }, coloring: coloring, clipping: clipping };
  }

  function rawOf(folder, files) { var out = {}, pre = folder ? folder + '/' : ''; Object.keys(files).forEach(function (n) { if (folder && n.indexOf(pre) === 0 && n.length > pre.length) out[n.slice(pre.length)] = files[n]; }); return out; }
  function readTopic(folder, markupRoot, files, xmlTree, problems) {
    var topic = kid(markupRoot, 'Topic');
    if (!topic) { problems.push({ name: folder + '/markup.bcf', why: 'no <Topic>' }); return null; }
    var hdrFile = kid(kid(markupRoot, 'Header'), 'File') || kid(kid(kid(markupRoot, 'Header'), 'Files'), 'File');   // 2.1 Header/File, 3.0 Header/Files/File
    var labelsNodes = kids(topic, 'Labels'), labels = [];
    labelsNodes.forEach(function (l) { var inner = kids(l, 'Label'); if (inner.length) inner.forEach(function (x) { if (word(x) != null) labels.push(leaf(x)); }); else if (word(l) != null) labels.push(leaf(l)); });
    var commentNodes = kids(markupRoot, 'Comment').concat(kids(kid(topic, 'Comments'), 'Comment'));   // 2.1 Markup/Comment, 3.0 Topic/Comments/Comment
    var comments = commentNodes.map(function (c) {
      var vp = kid(c, 'Viewpoint');
      return { guid: c.a.Guid || null, date: word(kid(c, 'Date')), author: word(kid(c, 'Author')), text: leaf(kid(c, 'Comment')),
        viewpointGuid: vp ? (vp.a.Guid || null) : null, modifiedDate: word(kid(c, 'ModifiedDate')), modifiedAuthor: word(kid(c, 'ModifiedAuthor')) };
    });
    var refs = [];
    kids(markupRoot, 'Viewpoints').concat(kids(topic, 'Viewpoints')).forEach(function (n) {   // 2.1: repeated Markup/Viewpoints; 3.0: Topic/Viewpoints/ViewPoint
      var inner = kids(n, 'ViewPoint'); (inner.length ? inner : [n]).forEach(function (r) { refs.push(r); });
    });
    var viewpoints = refs.map(function (r, i) {
      var file = word(kid(r, 'Viewpoint')), snap = word(kid(r, 'Snapshot'));
      var vp = { guid: r.a.Guid || null, file: file, snapshotName: snap ? joinPath(folder, snap) : null, index: intOrNull(kid(r, 'Index')), order: i, camera: null, selection: [], visibility: { defaultVisible: true, exceptions: [] }, coloring: [], clipping: [] };
      if (file) {
        var path = joinPath(folder, file), bytes = files[path];
        if (!bytes) problems.push({ name: path, why: 'viewpoint file named in the markup is not in the archive' });
        else { var vi = xmlTree(text(bytes)); if (!vi || vi.n !== 'VisualizationInfo') problems.push({ name: path, why: 'not a <VisualizationInfo>' }); else { var v = readVisualization(vi, path, problems); vp.camera = v.camera; vp.selection = v.selection; vp.visibility = v.visibility; vp.coloring = v.coloring; vp.clipping = v.clipping; } }
      }
      if (vp.snapshotName && !files[vp.snapshotName]) { problems.push({ name: vp.snapshotName, why: 'snapshot named in the markup is not in the archive' }); vp.snapshotName = null; }
      return vp;
    });
    if (!viewpoints.length && (files[joinPath(folder, 'viewpoint.bcfv')] || files[joinPath(folder, 'snapshot.png')])) {   // BCF 2.0 default names, no reference in the markup
      var d = { guid: null, file: files[joinPath(folder, 'viewpoint.bcfv')] ? 'viewpoint.bcfv' : null, snapshotName: files[joinPath(folder, 'snapshot.png')] ? joinPath(folder, 'snapshot.png') : null, index: null, order: 0, camera: null, selection: [], visibility: { defaultVisible: true, exceptions: [] }, coloring: [], clipping: [] };
      if (d.file) { var vi0 = xmlTree(text(files[joinPath(folder, d.file)])); if (vi0 && vi0.n === 'VisualizationInfo') { var v0 = readVisualization(vi0, joinPath(folder, d.file), problems); d.camera = v0.camera; d.selection = v0.selection; d.visibility = v0.visibility; d.coloring = v0.coloring; d.clipping = v0.clipping; } }
      viewpoints.push(d);
    }
    var primary = -1;
    viewpoints.forEach(function (v, i) { if (primary < 0 && v.file === 'viewpoint.bcfv') primary = i; });
    if (primary < 0) viewpoints.forEach(function (v, i) { if (v.index != null && (primary < 0 || v.index < viewpoints[primary].index)) primary = i; });
    if (primary < 0 && viewpoints.length) primary = 0;
    var pv = primary >= 0 ? viewpoints[primary] : null, snapshot = null;
    if (pv && pv.snapshotName) snapshot = { name: pv.snapshotName, type: imgType(pv.snapshotName), bytes: files[pv.snapshotName] };
    viewpoints.forEach(function (v) { delete v.order; });
    return {
      guid: topic.a.Guid || null, folder: folder, type: topic.a.TopicType || null, status: topic.a.TopicStatus || null,
      title: leaf(kid(topic, 'Title')), priority: word(kid(topic, 'Priority')), index: intOrNull(kid(topic, 'Index')),
      author: word(kid(topic, 'CreationAuthor')), date: word(kid(topic, 'CreationDate')), modifiedAuthor: word(kid(topic, 'ModifiedAuthor')), modifiedDate: word(kid(topic, 'ModifiedDate')),
      assignedTo: word(kid(topic, 'AssignedTo')), dueDate: word(kid(topic, 'DueDate')), stage: word(kid(topic, 'Stage')), description: leaf(kid(topic, 'Description')), labels: labels,
      header: hdrFile ? { filename: word(kid(hdrFile, 'Filename')), date: word(kid(hdrFile, 'Date')), ifcProject: hdrFile.a.IfcProject || null } : null,
      comments: comments, viewpoints: viewpoints, primary: primary, snapshot: snapshot,
      referenceLinks: kids(topic, 'ReferenceLink').map(leaf).filter(function (x) { return x != null; }),
      raw: rawOf(folder, files)   // the topic's folder AS READ (every file, bytes untouched): bcf_write.js writes it back verbatim, so nothing the file carries is lost on a re-export
    };
  }

  function read(entries, opts) {
    var xmlTree = xmlReader(opts), files = {}, problems = [], topics = [], version = null;
    (entries || []).forEach(function (e) { files[String(e.name).replace(/\\/g, '/')] = e.data; });
    if (files['bcf.version']) { var v = xmlTree(text(files['bcf.version'])); if (v && v.n === 'Version') version = v.a.VersionId || word(kid(v, 'DetailedVersion')); }
    else problems.push({ name: 'bcf.version', why: 'absent' });
    Object.keys(files).filter(function (n) { return /(^|\/)markup\.bcf$/i.test(n); }).sort().forEach(function (n) {
      var folder = n.indexOf('/') >= 0 ? n.slice(0, n.lastIndexOf('/')) : '';
      var m = xmlTree(text(files[n]));
      if (!m || m.n !== 'Markup') { problems.push({ name: n, why: m && m.n === '#toodeep' ? 'nested too deep' : 'not a <Markup>' }); return; }
      var t = readTopic(folder, m, files, xmlTree, problems); if (t) topics.push(t);
    });
    return { version: version, topics: topics, problems: problems };
  }

  function resolve(guids, have) {
    var has = typeof have === 'function' ? have : function (g) { return have.has(g); }, r = { resolved: [], unresolved: [] };
    (guids || []).forEach(function (g) { (has(g) ? r.resolved : r.unresolved).push(g); });
    return r;
  }

  return { read: read, resolve: resolve };
});
