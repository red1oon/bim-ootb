// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// bcf_write.js - the ONE writer of a BCF file (BCF-XML 2.1, buildingSMART): topics in, the bytes of a .bcfzip out. PURE (node + browser, UMD, window.BcfWrite).
// Implementing bim-ootb prompts/SPEC_COORDINATION.md §C1 - Witness: W-BCF-ROUNDTRIP (viewer/tests/witness_bcf_roundtrip.js). The inverse of common/bcf_read.js: a topic READ
// there is written back here field for field. Used by viewer/bcf_export.js and modeller/bcf_export.js (each keeps only its app glue: which issues, which camera, which selection).
// Element order follows markup.xsd / visinfo.xsd (buildingSMART BCF-XML release_2_1). Numbers are model coordinates in metres and degrees (README: "fixed units (meters for length
// and degrees for angle)"): the caller converts its scene frame BEFORE calling (the Viewer: A.three2ifc); nothing here knows a scene.
// API: build(entries) -> Uint8Array   entries = [{name, bytes}] (bcf.version is added first when absent)
//      topicEntries(topic) -> [{name, bytes}]   topic = the bcf_read.js Topic shape, plus per viewpoint {snapshotBytes?, coloring?, clipping?} and topic.raw (an imported folder kept verbatim)
//      markupXml(topic), visinfoXml(viewpoint), serialize(tree) (a pdf/invoice_xml.js xmlTree node back to text), zipStore, crc32, xmlEsc
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.BcfWrite = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ── CRC32 (polynomial 0xEDB88320, the zip standard) + a minimal STORE-method zip. Fixed DOS time 1980-01-01 (0x21/0): identical inputs -> identical bytes. ──
  var CRC_T = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipStore(files) {                 // files: [{name:String, bytes:Uint8Array}] -> Uint8Array
    var enc = new TextEncoder(), parts = [], cd = [], off = 0;
    files.forEach(function (f) {
      var nb = enc.encode(f.name), b = f.bytes, crc = crc32(b);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true);
      lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, b.length, true); lh.setUint32(22, b.length, true);
      lh.setUint16(26, nb.length, true);
      parts.push(new Uint8Array(lh.buffer), nb, b);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, b.length, true); ch.setUint32(24, b.length, true);
      ch.setUint16(28, nb.length, true); ch.setUint32(42, off, true);
      cd.push(new Uint8Array(ch.buffer), nb);
      off += 30 + nb.length + b.length;
    });
    var cdLen = cd.reduce(function (s, a) { return s + a.length; }, 0);
    var eo = new DataView(new ArrayBuffer(22));
    eo.setUint32(0, 0x06054b50, true); eo.setUint16(8, files.length, true); eo.setUint16(10, files.length, true);
    eo.setUint32(12, cdLen, true); eo.setUint32(16, off, true);
    var out = new Uint8Array(off + cdLen + 22), p = 0;
    parts.concat(cd, [new Uint8Array(eo.buffer)]).forEach(function (a) { out.set(a, p); p += a.length; });
    return out;
  }

  function xmlEsc(s) { return String(s == null ? '' : s).replace(/[<>&"']/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]; }); }
  var DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = ' xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
  function num(v) { var s = String(+v); return /e/i.test(s) ? (+v).toFixed(12).replace(/0+$/, '').replace(/\.$/, '') : s; }   // shortest round-trip text of a double (no fixed 6 places: a re-export must keep every digit read)

  // ── a tiny element builder: E(name, attrs, kids|text). null kids / null text drop the element (an absent field is not written). ──
  function E(n, a, c) { return { n: n, a: a || {}, c: Array.isArray(c) ? c.filter(Boolean) : [], t: Array.isArray(c) ? '' : (c == null ? null : String(c)) }; }
  function opt(n, v) { return v == null || v === '' ? null : E(n, null, v); }
  var ROOT_DROP = { xsi: 1, xsd: 1, xmlns: 1, schemaLocation: 1, noNamespaceSchemaLocation: 1 };   // namespace declarations (xmlTree strips the prefix): the writer states its own
  function serialize(node, depth, isRoot) {
    depth = depth || 0; var pad = new Array(depth + 1).join('  ');
    var attrs = Object.keys(node.a || {}).filter(function (k) { return node.a[k] != null && !(isRoot && ROOT_DROP[k]); }).map(function (k) { return ' ' + k + '="' + xmlEsc(node.a[k]) + '"'; }).join('');
    if (isRoot) attrs = NS + attrs;
    var kids = (node.c || []).filter(Boolean);
    if (kids.length) return pad + '<' + node.n + attrs + '>\n' + kids.map(function (k) { return serialize(k, depth + 1, false); }).join('') + pad + '</' + node.n + '>\n';
    if (node.t == null) return pad + '<' + node.n + attrs + ' />\n';
    return pad + '<' + node.n + attrs + '>' + xmlEsc(node.t) + '</' + node.n + '>\n';
  }
  function doc(tree) { return DECL + serialize(tree, 0, true); }

  // ── markup.bcf of one topic (markup.xsd order: Header, Topic, Comment*, Viewpoints*) ──
  function markupTree(t) {
    var h = t.header;
    var header = h ? E('Header', null, [E('File', { IfcProject: h.ifcProject || null }, [opt('Filename', h.filename), opt('Date', h.date)])]) : null;
    var topic = E('Topic', { Guid: t.guid, TopicType: t.type || null, TopicStatus: t.status || null }, [].concat(
      (t.referenceLinks || []).map(function (r) { return E('ReferenceLink', null, r); }),
      [E('Title', null, t.title == null ? '' : t.title), opt('Priority', t.priority), t.index != null ? E('Index', null, String(t.index)) : null],
      (t.labels || []).map(function (l) { return E('Labels', null, l); }),          // 2.1: <Labels> repeated, one text each (3.0 wraps them in <Labels><Label>)
      [E('CreationDate', null, t.date), E('CreationAuthor', null, t.author), opt('ModifiedDate', t.modifiedDate), opt('ModifiedAuthor', t.modifiedAuthor),
        opt('DueDate', t.dueDate), opt('AssignedTo', t.assignedTo), opt('Stage', t.stage), opt('Description', t.description)]));
    var comments = (t.comments || []).map(function (c) {
      return E('Comment', { Guid: c.guid }, [E('Date', null, c.date), E('Author', null, c.author), E('Comment', null, c.text == null ? '' : c.text),
        c.viewpointGuid ? E('Viewpoint', { Guid: c.viewpointGuid }, null) : null, opt('ModifiedDate', c.modifiedDate), opt('ModifiedAuthor', c.modifiedAuthor)]);
    });
    var vps = (t.viewpoints || []).map(function (v) {
      return E('Viewpoints', { Guid: v.guid }, [opt('Viewpoint', v.file), opt('Snapshot', v.snapshotName ? v.snapshotName.split('/').pop() : null), v.index != null ? E('Index', null, String(v.index)) : null]);
    });
    return E('Markup', null, [header, topic].concat(comments, vps));
  }
  function markupXml(t) { return doc(markupTree(t)); }

  // ── one .bcfv (visinfo.xsd order: Components(Selection?, Visibility, Coloring?), camera, Lines?, ClippingPlanes?) ──
  function pt(n, v) { return E(n, null, [E('X', null, num(v[0])), E('Y', null, num(v[1])), E('Z', null, num(v[2]))]); }
  function comp(g) { return E('Component', { IfcGuid: g.ifcGuid || (typeof g === 'string' ? g : null) }, g.authoringToolId ? [E('AuthoringToolId', null, g.authoringToolId)] : null); }
  function visinfoTree(v) {
    var vis = v.visibility || { defaultVisible: true, exceptions: [] };
    var components = E('Components', null, [
      (v.selection || []).length ? E('Selection', null, v.selection.map(comp)) : null,
      E('Visibility', { DefaultVisibility: vis.defaultVisible === false ? 'false' : 'true' }, (vis.exceptions || []).length ? [E('Exceptions', null, vis.exceptions.map(comp))] : null),
      (v.coloring || []).length ? E('Coloring', null, v.coloring.map(function (k) { return E('Color', { Color: k.color }, k.guids.map(comp)); })) : null]);
    var c = v.camera, cam = null;
    if (c) {
      cam = c.kind === 'orthogonal'
        ? E('OrthogonalCamera', null, [pt('CameraViewPoint', c.pos), pt('CameraDirection', c.dir), pt('CameraUpVector', c.up), E('ViewToWorldScale', null, num(c.scale))])
        : E('PerspectiveCamera', null, [pt('CameraViewPoint', c.pos), pt('CameraDirection', c.dir), pt('CameraUpVector', c.up), E('FieldOfView', null, num(c.fov))]);
    }
    var clip = (v.clipping || []).length ? E('ClippingPlanes', null, v.clipping.map(function (p) { return E('ClippingPlane', null, [pt('Location', p.location), pt('Direction', p.direction)]); })) : null;
    return E('VisualizationInfo', { Guid: v.guid }, [components, cam, clip]);
  }
  function visinfoXml(v) { return doc(visinfoTree(v)); }

  // ── one topic -> its archive entries. An IMPORTED topic (topic.raw = its folder as read) goes back verbatim, except markup.bcf when the app changed
  //    the status (topic.edit = {status, modifiedDate, modifiedAuthor}): then that one tree is edited (TopicStatus + ModifiedDate/ModifiedAuthor in schema order) and re-serialised;
  //    every other element of the file, known to us or not (BimSnippet, DocumentReference, RelatedTopic, ...), stays as read. ──
  var TOPIC_ORDER = ['ReferenceLink', 'Title', 'Priority', 'Index', 'Labels', 'CreationDate', 'CreationAuthor', 'ModifiedDate', 'ModifiedAuthor', 'DueDate', 'AssignedTo', 'Stage', 'Description', 'BimSnippet', 'DocumentReference', 'RelatedTopic'];
  function setLeaf(parent, name, value) {
    var at = parent.c.filter(function (k) { return k.n === name; })[0];
    if (at) { at.t = value; at.c = []; return; }
    var rank = TOPIC_ORDER.indexOf(name), i = 0;
    while (i < parent.c.length && TOPIC_ORDER.indexOf(parent.c[i].n) <= rank) i++;
    parent.c.splice(i, 0, { n: name, a: {}, c: [], t: value });
  }
  function rawEntries(t, xmlTree) {
    var enc = new TextEncoder(), dec = new TextDecoder('utf-8'), out = [];
    Object.keys(t.raw).sort().forEach(function (rel) {
      var bytes = t.raw[rel];
      if (rel === 'markup.bcf' && t.edit) {
        if (typeof xmlTree !== 'function') throw new Error('bcf_write: an edited imported topic needs the XML reader (pdf/invoice_xml.js xmlTree)');
        var s = dec.decode(bytes); if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
        var m = xmlTree(s), topic = (m.c || []).filter(function (k) { return k.n === 'Topic'; })[0];
        if (!topic) throw new Error('bcf_write: imported markup has no <Topic>');
        if (t.edit.status != null) topic.a.TopicStatus = t.edit.status;
        if (t.edit.modifiedDate) setLeaf(topic, 'ModifiedDate', t.edit.modifiedDate);
        if (t.edit.modifiedAuthor) setLeaf(topic, 'ModifiedAuthor', t.edit.modifiedAuthor);
        bytes = enc.encode(doc(m));
      }
      out.push({ name: t.folder + '/' + rel, bytes: bytes });
    });
    return out;
  }
  function topicEntries(t, opts) {
    if (t.raw && t.raw['markup.bcf']) return rawEntries(t, opts && opts.xmlTree);
    var enc = new TextEncoder(), folder = t.folder || t.guid, out = [{ name: folder + '/markup.bcf', bytes: enc.encode(markupXml(t)) }];
    (t.viewpoints || []).forEach(function (v) {
      if (v.file) out.push({ name: folder + '/' + v.file, bytes: enc.encode(visinfoXml(v)) });
      if (v.snapshotName && v.snapshotBytes) out.push({ name: folder + '/' + v.snapshotName.split('/').pop(), bytes: v.snapshotBytes });
    });
    return out;
  }
  var VERSION_21 = DECL + '<Version VersionId="2.1"' + NS + '>\n  <DetailedVersion>2.1</DetailedVersion>\n</Version>\n';
  function build(entries) {
    var list = (entries || []).slice();
    if (!list.some(function (e) { return e.name === 'bcf.version'; })) list.unshift({ name: 'bcf.version', bytes: new TextEncoder().encode(VERSION_21) });
    return zipStore(list);
  }

  return { build: build, topicEntries: topicEntries, markupXml: markupXml, visinfoXml: visinfoXml, markupTree: markupTree, visinfoTree: visinfoTree, serialize: function (n) { return doc(n); },
    zipStore: zipStore, crc32: crc32, xmlEsc: xmlEsc, VERSION_21: VERSION_21 };
});
