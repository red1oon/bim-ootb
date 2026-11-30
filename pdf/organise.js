// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// organise.js - the ONE owner of "which pages, in which order, turned how" for the Organise mode of the PDF page, and of the bytes that come out of it.
// Implementing bim-compiler prompts/SHEET_FRONT_DOOR.md section 41 (slice 41-A) - Witness: W-PDF-ORGANISE (pdf/tests/witness_pdf_organise.js).
// Clean room (PDF_EDITOR.md section 1): the behaviour is the public convention of the page organisers (select, reorder, rotate, delete, insert, extract, split, merge);
//   no code or artwork of any of them is used. Writes with pdf-lib (MIT, vendored unmodified at pdf/lib/pdf-lib/, loaded only when Organise is first pressed).
// A page list is an array of { f, p, rot, blank? }: file index, 1-based page of that file, the rotation ADDED by the user (0/90/180/270; the page's own /Rotate stays
//   under it), blank:true = an empty page the size of page (f, p). Every operation returns a NEW list (the old one is the Undo step).
// list ops:  identity(n) rotate(list, idx, deg) remove(list, idx) insertBlank(list, after) moveStep(list, sel, delta) moveTo(list, sel, at) pick(sel, anchor, i, mods, n)
// words:     parseRanges(text, n) splitParts(n, mode, arg) rangeLabel(positions) baseName(name) lossWords(losses)
// bytes:     prepare(PL, files, list) -> docs        assemble(PL, docs, list, meta) -> { bytes }        zip(files) -> Uint8Array (store-only, section 41 'one .zip')
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.PdfOrganise = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PW_WORDS = 'is password-protected: organising it would remove its protection';   // as section 38 D1: the page cannot write encryption
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  function mod360(a) { return ((a % 360) + 360) % 360; }

  // ── list operations (pure) ──
  var uid = 0;   // a page keeps its id through every operation: the grid moves the same element, a rotation redraws only that one
  function identity(n, f) { var l = []; for (var i = 1; i <= n; i++) l.push({ id: ++uid, f: f || 0, p: i, rot: 0 }); return l; }
  function clone(it) { var o = { id: it.id, f: it.f, p: it.p, rot: it.rot }; if (it.blank) o.blank = true; return o; }
  function rotate(list, idx, deg) { var s = {}; idx.forEach(function (i) { s[i] = 1; }); return list.map(function (it, i) { var o = clone(it); if (s[i]) o.rot = mod360(o.rot + deg); return o; }); }
  function remove(list, idx) { var s = {}; idx.forEach(function (i) { s[i] = 1; }); var out = list.filter(function (it, i) { return !s[i]; }).map(clone); return out.length ? out : null; }   // never an empty PDF: null
  function insertBlank(list, after) {   // an empty page after index `after` (-1 = at the very start), the size (and turn) of its neighbour: the page before it, else the page after
    var nb = list[after] || list[after + 1] || list[0], out = list.map(clone); out.splice(after + 1, 0, { id: ++uid, f: nb.f, p: nb.p, rot: nb.rot, blank: true }); return out;
  }
  function moveStep(list, sel, delta) {   // each selected page one step; a block against the edge stays; returns { list, sel }
    var n = list.length, S = new Array(n).fill(false), L = list.map(clone); sel.forEach(function (i) { S[i] = true; });
    if (delta > 0) { for (var i = n - 2; i >= 0; i--) if (S[i] && !S[i + 1]) { var t = L[i]; L[i] = L[i + 1]; L[i + 1] = t; S[i] = false; S[i + 1] = true; } }
    else { for (var j = 1; j < n; j++) if (S[j] && !S[j - 1]) { var u = L[j]; L[j] = L[j - 1]; L[j - 1] = u; S[j] = false; S[j - 1] = true; } }
    var ns = []; S.forEach(function (b, k) { if (b) ns.push(k); }); return { list: L, sel: ns };
  }
  function moveTo(list, sel, at) {   // the selected pages, in their order, land together at the gap `at` (0..n, counted in the OLD list); returns { list, sel }
    var S = {}; sel.forEach(function (i) { S[i] = 1; }); var moved = [], rest = [], before = 0;
    list.forEach(function (it, i) { if (S[i]) { moved.push(clone(it)); if (i < at) before++; } else rest.push(clone(it)); });
    var pos = at - before, out = rest.slice(0, pos).concat(moved, rest.slice(pos)), ns = []; for (var k = 0; k < moved.length; k++) ns.push(pos + k); return { list: out, sel: ns };
  }
  // the selection, as a person makes it: click = that page only; Shift = the range from the anchor; Ctrl / Cmd = add or remove that page; returns { sel (sorted), anchor }
  function pick(sel, anchor, i, mods, n) {
    mods = mods || {}; var set = {}; sel.forEach(function (k) { set[k] = 1; });
    if (mods.shift && anchor != null && anchor >= 0 && anchor < n) { var a = Math.min(anchor, i), b = Math.max(anchor, i), s2 = {}; if (mods.ctrl) Object.keys(set).forEach(function (k) { s2[k] = 1; }); for (var k = a; k <= b; k++) s2[k] = 1; set = s2; return { sel: keys(set), anchor: anchor }; }
    if (mods.ctrl) { if (set[i]) delete set[i]; else set[i] = 1; return { sel: keys(set), anchor: i }; }
    return { sel: [i], anchor: i };
  }
  function keys(set) { return Object.keys(set).map(Number).sort(function (a, b) { return a - b; }); }

  // ── words ──
  function rangeLabel(positions) {   // 1-based positions -> '1-3,5,8-12'
    var p = positions.slice().sort(function (a, b) { return a - b; }).filter(function (v, i, a) { return i === 0 || v !== a[i - 1]; }), out = [], i = 0;
    while (i < p.length) { var j = i; while (j + 1 < p.length && p[j + 1] === p[j] + 1) j++; out.push(j > i ? p[i] + '-' + p[j] : String(p[i])); i = j + 1; }
    return out.join(',');
  }
  function baseName(name) { return String(name || 'document').replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]+/g, '_') || 'document'; }
  // ranges typed as '1-3, 5, 8-': each item is its own part; refused in words
  function parseRanges(text, n) {
    var raw = String(text == null ? '' : text).split(/[,;]/).map(function (s) { return s.trim(); }).filter(function (s) { return s !== ''; });
    if (!raw.length) return { ok: false, message: 'Type the pages to split at, for example 1-3, 5, 8-' };
    var parts = [];
    for (var i = 0; i < raw.length; i++) {
      var m = /^(\d+)\s*(?:(-)\s*(\d*))?$/.exec(raw[i]); if (!m) return { ok: false, message: '"' + raw[i] + '" is not a page or a range. Use numbers like 1-3, 5, 8-' };
      var a = Number(m[1]), b = m[2] ? (m[3] === '' ? n : Number(m[3])) : a;
      if (a < 1 || a > n || b < 1 || b > n) return { ok: false, message: 'Page ' + (a < 1 || a > n ? a : b) + ' does not exist; this PDF has ' + n + '.' };
      if (b < a) return { ok: false, message: '"' + raw[i] + '" runs backwards: ' + a + ' is after ' + b + '.' };
      parts.push([a, b]);
    }
    return { ok: true, parts: parts };
  }
  // the parts of a split: [{ label, idx:[0-based positions] }]; mode 'ranges' (arg = the typed words), 'every' (arg = N pages), 'page' (every page)
  function splitParts(n, mode, arg) {
    var mk = function (a, b) { var idx = []; for (var k = a; k <= b; k++) idx.push(k - 1); return { label: rangeLabel(idx.map(function (x) { return x + 1; })), idx: idx }; };
    if (mode === 'ranges') { var r = parseRanges(arg, n); if (!r.ok) return r; return { ok: true, parts: r.parts.map(function (x) { return mk(x[0], x[1]); }) }; }
    var step = mode === 'page' ? 1 : Number(arg);
    if (!(step >= 1) || step !== Math.floor(step)) return { ok: false, message: 'Type how many pages each part has: a whole number from 1.' };
    var parts = []; for (var s = 1; s <= n; s += step) parts.push(mk(s, Math.min(n, s + step - 1)));
    return { ok: true, parts: parts };
  }
  function lossWords(L) {   // what pdf-lib cannot carry, said (never silent): section 41
    var w = [];
    if (L.outline) w.push(L.outline > 1 ? 'The bookmarks of ' + L.outline + ' files were not kept.' : 'The bookmarks of this file were not kept.');
    if (L.links) w.push(L.links + (L.links === 1 ? ' link' : ' links') + ' to other pages ' + (L.links === 1 ? 'was' : 'were') + ' not kept.');
    if (L.fields) w.push(L.fields + (L.fields === 1 ? ' form field' : ' form fields') + ' ' + (L.fields === 1 ? 'is' : 'are') + ' not fillable any more (' + (L.fields === 1 ? 'it shows' : 'they show') + ' as printed).');
    if (L.einvoice) w.push(L.einvoice > 1 ? 'The invoice data attached to ' + L.einvoice + ' files was not kept: it describes the whole document.' : 'The invoice data attached to this file was not kept: it describes the whole document.');
    if (L.attachments) w.push(L.attachments + (L.attachments === 1 ? ' attached file was' : ' attached files were') + ' not kept.');
    if (L.histories) w.push((L.histories === 1 ? 'The history of the added file' : 'The histories of ' + L.histories + ' added files') + ' ' + (L.histories === 1 ? 'was' : 'were') + ' not carried (its fingerprint is in the entry).');
    return w.join(' ');
  }

  // ── bytes: pdf-lib does the copying ──
  function PName(PL, s) { return PL.PDFName.of(s); }
  function nameText(PL, o) { try { return o && o.decodeText ? o.decodeText() : o && o.asString ? o.asString() : ''; } catch (e) { return ''; } }
  function embeddedNames(PL, doc) {   // the names of the embedded files (ISO 32000-2 7.11.4), from the catalog's /Names /EmbeddedFiles tree
    var out = [];
    try {
      var names = doc.catalog.lookup(PName(PL, 'Names')); if (!(names && names.lookup)) return out;
      var walk = function (node, depth) {
        if (!node || !node.lookup || depth > 6) return; var arr = node.lookup(PName(PL, 'Names')); if (arr && arr.size) for (var i = 0; i + 1 < arr.size(); i += 2) out.push(nameText(PL, arr.lookup(i)));
        var kids = node.lookup(PName(PL, 'Kids')); if (kids && kids.size) for (var k = 0; k < kids.size(); k++) walk(kids.lookup(k), depth + 1);
      };
      walk(names.lookup(PName(PL, 'EmbeddedFiles')), 0);
    } catch (e) { /* a damaged tree: counted as none */ }
    return out;
  }
  function isGoTo(PL, annot) {   // a link whose target is a page (or a named place) of the SAME file: pdf-lib would drag the whole document in with it
    var d = annot.lookup(PName(PL, 'Dest')); if (d) return true;
    var a = annot.lookup(PName(PL, 'A')); if (a && a.lookup) { var s = a.lookup(PName(PL, 'S')); if (s && String(s) === '/GoTo') return true; }
    return false;
  }
  // an e-invoice's data file (Factur-X / ZUGFeRD / XRechnung CII, or UBL): an attached .xml whose root says so; by name only when the bytes are not at hand. SHEET_FRONT_DOOR 41.1
  function isEInvoice(name, bytes) {
    if (!/\.xml$/i.test(String(name))) return false;
    if (!bytes) return /factur|zugferd|xrechnung|invoice/i.test(name);
    var t = ''; try { t = new TextDecoder('utf-8').decode(bytes.subarray ? bytes.subarray(0, 1048576) : bytes); } catch (e) { return false; }
    return /CrossIndustryInvoice|CrossIndustryDocument|<(\w+:)?(Invoice|CreditNote)[\s>]/.test(t);
  }
  // 41.1 (1): an Organise that keeps the SAME document - one source file, each of its pages at most once, any mix of turn / reorder / delete / blank - is written by changing the loaded SOURCE in place
  function sameDocument(list) { var seen = {}; return list.every(function (it) { if (it.f !== 0) return false; if (it.blank) return true; if (seen[it.p]) return false; seen[it.p] = 1; return true; }); }
  function dropEmbedded(PL, doc, name) {   // take one embedded file out of the catalog's /Names /EmbeddedFiles tree (the old marks of a file whose page 1 changed)
    var n = 0;
    try {
      var names = doc.catalog.lookup(PName(PL, 'Names')); if (!(names && names.lookup)) return 0;
      var walk = function (node, depth) {
        if (!node || !node.lookup || depth > 6) return; var arr = node.lookup(PName(PL, 'Names'));
        if (arr && arr.size) for (var i = 0; i + 1 < arr.size();) { if (nameText(PL, arr.lookup(i)) === name) { arr.remove(i); arr.remove(i); n++; } else i += 2; }
        var kids = node.lookup(PName(PL, 'Kids')); if (kids && kids.size) for (var k = 0; k < kids.size(); k++) walk(kids.lookup(k), depth + 1);
      };
      walk(names.lookup(PName(PL, 'EmbeddedFiles')), 0);
    } catch (e) { /* a damaged tree: nothing taken out */ }
    return n;
  }
  // pdf-lib 1.17.1 reads a stream whose /Length is an INDIRECT number by looking for 'endstream' and cutting the end-of-line before it - and cuts one byte too many when the stream's last data byte is 0x0D
  //   and the end-of-line is a lone 0x0A (measured: ghostscript then says "ignoring zlib error: incorrect data check" on the result, silent on the source). We put the byte back: the declared length says by how many
  //   bytes the stream is short, the missing byte is read from the SOURCE bytes just after the stream's own last 16 bytes. Returns how many streams were repaired.
  function repairStreams(PL, doc, src) {
    var fixed = 0;
    doc.context.enumerateIndirectObjects().forEach(function (pair) {
      var o = pair[1]; if (!(o && o.contents && o.dict)) return; var L = o.dict.get(PName(PL, 'Length')); if (!(L && L.objectNumber != null)) return;   // only a length that is a reference
      var want = doc.context.lookup(L); want = want && want.asNumber ? want.asNumber() : null; if (want == null || want !== o.contents.length + 1 || o.contents.length < 16) return;
      var tail = o.contents.subarray(o.contents.length - 16), at = -1;
      for (var i = 0; i + 17 <= src.length && at < 0; i++) { if (src[i] !== tail[0]) continue; var k = 1; while (k < 16 && src[i + k] === tail[k]) k++; if (k === 16) { var nx = String.fromCharCode.apply(null, src.subarray(i + 17, i + 17 + 12)); if (/^\r?\n?endstream/.test(nx)) at = i + 16; } }
      if (at < 0) return; var b = new Uint8Array(o.contents.length + 1); b.set(o.contents); b[o.contents.length] = src[at]; o.contents = b; fixed++;
    });
    return fixed;
  }
  async function assembleInPlace(PL, files, list, opts) {
    opts = opts || {}; var doc;
    try { doc = await PL.PDFDocument.load(files[0].bytes, { updateMetadata: false, throwOnInvalidObject: false }); }
    catch (e) { var enc = e && (e.name === 'EncryptedPDFError' || /encrypt/i.test(e.message || '')); var err = new Error(enc ? files[0].name + ' ' + PW_WORDS : files[0].name + ' could not be read for organising (' + ((e && e.message) || e) + ')'); err.named = enc ? 'encrypted' : 'damaged'; throw err; }
    var rs = repairStreams(PL, doc, files[0].bytes); if (rs) log('§PDFORG-REPAIR streams=' + rs);
    var src = doc.getPages().slice(), byP = {}; src.forEach(function (p, i) { byP[i + 1] = p; });
    for (var i = src.length - 1; i >= 0; i--) doc.removePage(i);   // every page out, then back in the arranged order: the document (catalog, attachments, XMP) is the same object
    for (var k = 0; k < list.length; k++) {
      var it = list[k], sp = byP[it.p], base = mod360(sp.getRotation().angle), pg;
      if (it.blank) { var mb = sp.getMediaBox(); pg = doc.insertPage(k, [mb.width, mb.height]); pg.setRotation(PL.degrees(mod360(base + it.rot))); }
      else { doc.insertPage(k, sp); sp.setRotation(PL.degrees(mod360(base + it.rot))); }
    }
    (opts.dropEmbedded || []).forEach(function (nm) { dropEmbedded(PL, doc, nm); });
    var bytes = await doc.save({ useObjectStreams: false });
    log('§PDFORG-BUILD inplace=true pages=' + list.length + ' bytes=' + bytes.length + ' blanks=' + list.filter(function (x) { return x.blank; }).length + ' rotated=' + list.filter(function (x) { return x.rot; }).length);
    return { bytes: bytes };
  }

  // load every file the list uses, say what cannot be carried, and cut what would drag the rest of the file in (page back-references): done ONCE per file on the loaded
  //   copy in memory; the user's bytes are never touched.  -> docs[f] = { doc, losses:{ outline, links, fields, attachments }, size }
  async function prepare(PL, files, list) {
    var used = {}; list.forEach(function (it) { (used[it.f] = used[it.f] || {})[it.p] = 1; });
    var docs = {};
    for (var fi = 0; fi < files.length; fi++) {
      if (!used[fi]) continue; var doc;
      try { doc = await PL.PDFDocument.load(files[fi].bytes, { updateMetadata: false, throwOnInvalidObject: false }); }
      catch (e) { var enc = e && (e.name === 'EncryptedPDFError' || /encrypt/i.test(e.message || '')); var err = new Error(enc ? files[fi].name + ' ' + PW_WORDS : files[fi].name + ' could not be read for organising (' + ((e && e.message) || e) + ')'); err.named = enc ? 'encrypted' : 'damaged'; throw err; }
      var rs = repairStreams(PL, doc, files[fi].bytes); if (rs) log('§PDFORG-REPAIR streams=' + rs);
      var L = { outline: !!doc.catalog.lookup(PName(PL, 'Outlines')), attachments: 0 }, pages = doc.getPages();
      L.einvoice = false; embeddedNames(PL, doc).forEach(function (n) { if (n === '_door_history.jsonl' || n === '_door_tags.json') return; if (isEInvoice(n, files[fi].attachments && files[fi].attachments[n])) L.einvoice = true; else L.attachments++; });
      var per = {};
      Object.keys(used[fi]).forEach(function (pk) {
        var page = pages[Number(pk) - 1]; if (!page) return; var node = page.node, pl = per[pk] = { links: 0, fields: 0 };
        node.delete(PName(PL, 'B')); node.delete(PName(PL, 'Thumb'));   // article beads and the thumbnail point back into the file
        var an = node.lookup(PName(PL, 'Annots')); if (!an || !an.size) return;
        var keep = [], n0 = an.size();
        for (var i = 0; i < n0; i++) {
          var ref = an.get(i), a = an.lookup(i); if (!(a && a.lookup)) continue;
          var st = a.lookup(PName(PL, 'Subtype')), sub = st ? String(st) : '';
          if (sub === '/Link' && isGoTo(PL, a)) { pl.links++; continue; }   // a link to another page: said, not kept
          if (sub === '/Widget') { pl.fields++; a.delete(PName(PL, 'Parent')); }   // the look stays, the field does not
          a.delete(PName(PL, 'P')); keep.push(ref);
        }
        node.set(PName(PL, 'Annots'), doc.context.obj(keep));
      });
      docs[fi] = { doc: doc, losses: L, per: per, size: files[fi].bytes.length };
    }
    return docs;
  }
  function lossesOf(docs, list) {   // the total, counted over the pages the list takes (a page left out loses nothing); the outline and the attachments are the file's, counted once per file used
    var t = { outline: 0, links: 0, fields: 0, attachments: 0, histories: 0, einvoice: 0 }, seen = {};
    list.forEach(function (it) {
      if (it.blank) return; var d = docs[it.f]; if (!d) return; var pl = d.per[it.p]; if (pl) { t.links += pl.links; t.fields += pl.fields; }
      if (!seen[it.f]) { seen[it.f] = 1; if (d.losses.outline) t.outline++; t.attachments += d.losses.attachments; if (d.losses.einvoice) t.einvoice++; }
    });
    return t;
  }
  // one new document from the list: pages copied (ONE copy call per file so fonts and images are shared), turned by their /Rotate, blanks of the neighbour's MediaBox
  async function assemble(PL, docs, list, meta) {
    meta = meta || {}; var out = await PL.PDFDocument.create(), perFile = {}, copies = {};
    list.forEach(function (it) { if (!it.blank) (perFile[it.f] = perFile[it.f] || {})[it.p] = 1; });
    var fk = Object.keys(perFile); for (var a = 0; a < fk.length; a++) {
      var idx = Object.keys(perFile[fk[a]]).map(Number).sort(function (x, y) { return x - y; }), pgs = await out.copyPages(docs[fk[a]].doc, idx.map(function (p) { return p - 1; }));
      idx.forEach(function (p, k) { copies[fk[a] + ':' + p] = pgs[k]; });
    }
    var firstDoc = docs[list[0].f] && docs[list[0].f].doc;
    for (var i = 0; i < list.length; i++) {
      var it = list[i], src = docs[it.f].doc.getPage(it.p - 1), base = mod360(src.getRotation().angle), pg;
      if (it.blank) { var mb = src.getMediaBox(); pg = out.addPage([mb.width, mb.height]); }
      else { pg = copies[it.f + ':' + it.p]; out.addPage(pg); }
      var turn = mod360((it.blank ? base : mod360(pg.getRotation().angle)) + it.rot); pg.setRotation(PL.degrees(turn));
    }
    if (firstDoc) { try { var t = firstDoc.getTitle(); if (t) out.setTitle(t); var au = firstDoc.getAuthor(); if (au) out.setAuthor(au); var su = firstDoc.getSubject(); if (su) out.setSubject(su); } catch (e) { /* no document info */ } }
    var bytes = await out.save({ useObjectStreams: false });   // a classic cross-reference table: every tool here reads it and pdf_write.js edits it (measured, section 41 result)
    log('§PDFORG-BUILD pages=' + list.length + ' files=' + fk.length + ' bytes=' + bytes.length + ' blanks=' + list.filter(function (x) { return x.blank; }).length + ' rotated=' + list.filter(function (x) { return x.rot; }).length);
    return { bytes: bytes };
  }

  // ── a .zip of the split's parts: our own writer, STORED (no compression): section 41 / APPNOTE 4.3 (local header, central directory, end record). PDFs are already compressed
  //   inside, so deflate would save little; no library is needed for it.
  var CRC = null;
  function crc32(u8) {
    if (!CRC) { CRC = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
    var c2 = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c2 = CRC[(c2 ^ u8[i]) & 255] ^ (c2 >>> 8); return (c2 ^ 0xFFFFFFFF) >>> 0;
  }
  function zip(files, when) {   // files: [{ name, data:Uint8Array }] -> Uint8Array
    var d = when || new Date(), dosT = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dosD = (((d.getFullYear() - 1980) & 127) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    var enc = new TextEncoder(), loc = [], cen = [], off = 0, total = 0;
    if (files.length > 65535) throw new Error('A .zip holds at most 65,535 files; this split makes ' + files.length + '. Split into fewer parts.');
    files.forEach(function (f) {
      var nm = enc.encode(f.name), crc = crc32(f.data), n = f.data.length; if (n >= 0xFFFFFFFF) throw new Error('A part is too large for a .zip (4 GB).');
      var lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, dosT, true); lh.setUint16(12, dosD, true); lh.setUint32(14, crc, true); lh.setUint32(18, n, true); lh.setUint32(22, n, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
      var ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dosT, true); ch.setUint16(14, dosD, true); ch.setUint32(16, crc, true); ch.setUint32(20, n, true); ch.setUint32(24, n, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      loc.push(new Uint8Array(lh.buffer), nm, f.data); cen.push(new Uint8Array(ch.buffer), nm); off += 30 + nm.length + n;
    });
    var cdSize = cen.reduce(function (s, x) { return s + x.length; }, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
    var parts = loc.concat(cen, [new Uint8Array(end.buffer)]); parts.forEach(function (p) { total += p.length; }); var out = new Uint8Array(total), o = 0; parts.forEach(function (p) { out.set(p, o); o += p.length; }); return out;
  }
  return { PW_WORDS: PW_WORDS, identity: identity, rotate: rotate, remove: remove, insertBlank: insertBlank, moveStep: moveStep, moveTo: moveTo, pick: pick, rangeLabel: rangeLabel, baseName: baseName, parseRanges: parseRanges, splitParts: splitParts, lossWords: lossWords, prepare: prepare, repairStreams: repairStreams, lossesOf: lossesOf, sameDocument: sameDocument, assembleInPlace: assembleInPlace, isEInvoice: isEInvoice, dropEmbedded: dropEmbedded, assemble: assemble, zip: zip, crc32: crc32, mod360: mod360 };
});
