// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// audit.js - "WHAT DOES THIS FILE HOLD": the read-only inspector of a PDF, the ONE owner of where a copy of something can sit in a file (bim-compiler prompts/PDF_EDITING_BASICS.md F1.3 A1).
// Implementing PDF_EDITING_BASICS.md F1 (A1) - Witness: W-AUDIT (pdf/tests/witness_audit.js).
//   scan(bytes) -> Promise<{ ok, items:[{ kind, count, where, detail }], bytes, pages, ... }> | { ok:false, reason, message }
//   FACTS ONLY (house rule): a count, a place, a name. No word in this file's output says safe, unsafe, clean or leak.
//   Kinds: info xmp id embedded javascript links annots forms layers bookmarks pagelabels thumbs alt appdata revisions unreferenced objstreams trailing.
//   The graph helpers (reach, strOf, ...) are exported for pdf/redact.js, which removes what this file lists (one reader of the file's structure, not two).
// Reads through the engine's own file reader (pdf_write.js PdfFile: cross-reference tables and streams, object streams, hybrids) and tokenizer; no library.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./pdf_write.js')); else root.PdfAudit = factory(root.PdfWrite); })(typeof self !== 'undefined' ? self : this, function (PW) {
  'use strict';
  var K = PW.kit, HISTORY = '_door_history.jsonl', MARKS = '_door_tags.json';
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  // a PDF string (bytes) as text: UTF-16BE with a BOM, UTF-8 with a BOM, else PDFDocEncoding read as Latin-1 (the bytes the file holds, no guess)
  function strOf(v) {
    if (!v || !v.str) return typeof v === 'string' ? v : '';
    var b = v.str, s = '', i;
    if (b.length >= 2 && b[0] === 254 && b[1] === 255) { for (i = 2; i + 1 < b.length; i += 2) s += String.fromCharCode(b[i] * 256 + b[i + 1]); return s; }
    if (b.length >= 3 && b[0] === 239 && b[1] === 187 && b[2] === 191) { try { return decodeURIComponent(escape(String.fromCharCode.apply(null, b.slice(3)))); } catch (e) { /* not UTF-8: Latin-1 below */ } }
    for (i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return s;
  }
  function isDict(v) { return !!v && !Array.isArray(v) && typeof v === 'object' && !!v.dict; }
  function nm(v) { return v && v.name != null ? v.name : null; }
  // every object number a value refers to (deep, through arrays and dictionaries)
  function refsOf(v, out) { if (!v || typeof v !== 'object') return out; if (Array.isArray(v)) { for (var i = 0; i < v.length; i++) refsOf(v[i], out); return out; } if (v.ref != null) { out.push(v.ref); return out; } if (v.dict) { var ks = Object.keys(v.dict); for (var j = 0; j < ks.length; j++) refsOf(v.dict[ks[j]], out); } return out; }
  // the objects reachable from the roots (object numbers): the live graph. `over` = { num: value } replaces an object's value for the walk (the writer's changed objects).
  function reach(F, roots, over) {
    var seen = {}, todo = roots.slice(), n = 0;
    while (todo.length) {
      var r = todo.pop(); if (r == null || seen[r]) continue; var o = over && over[r] ? over[r] : F.obj(r); if (!o) continue; seen[r] = 1; n++;
      var refs = refsOf(o.val || o, []); for (var i = 0; i < refs.length; i++) if (!seen[refs[i]]) todo.push(refs[i]);
    }
    return seen;
  }
  // a name tree or number tree (§7.9.6, §7.9.7): every [key, value] leaf, kids followed (depth and size capped)
  function leaves(F, node, key, out, depth) {
    var d = F.res(node); if (!isDict(d) || depth > 16 || out.length > 100000) return out;
    var arr = F.res(d.dict[key]); if (Array.isArray(arr)) for (var i = 0; i + 1 < arr.length; i += 2) out.push([F.res(arr[i]), arr[i + 1]]);
    var kids = F.res(d.dict.Kids); if (Array.isArray(kids)) kids.forEach(function (k) { leaves(F, k, key, out, depth + 1); });
    return out;
  }
  function streamText(F, o) { return F.decode(o, true).then(function (d) { return d.bytes; }); }
  function latin(b) { var s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return s; }
  function annotsOf(F, pg) { var a = F.res(pg.dict.Annots), out = []; if (Array.isArray(a)) a.forEach(function (r) { var o = r && r.ref != null ? F.obj(r.ref) : null, d = o ? o.val : F.res(r); if (isDict(d)) out.push({ num: r && r.ref != null ? r.ref : null, dict: d.dict }); }); return out; }
  function actionsOf(F, d, out, depth) {   // an action dictionary and its /Next chain
    var a = F.res(d); if (!isDict(a) || depth > 8) return out; out.push(a.dict); var nx = F.res(a.dict.Next); if (Array.isArray(nx)) nx.forEach(function (x) { actionsOf(F, x, out, depth + 1); }); else if (nx) actionsOf(F, nx, out, depth + 1); return out;
  }
  function jsOf(F, holder) {   // a /A and /AA (every trigger) of a dictionary: the JavaScript actions it carries
    var out = [], acts = []; if (holder.A) actionsOf(F, holder.A, acts, 0); var aa = F.res(holder.AA); if (isDict(aa)) Object.keys(aa.dict).forEach(function (k) { actionsOf(F, aa.dict[k], acts, 0); });
    acts.forEach(function (a) { if (nm(F.res(a.S)) === 'JavaScript') out.push(a); }); return out;
  }
  async function scan(bytes) {
    var t0 = Date.now(), out = { ok: false, items: [], bytes: bytes ? bytes.length : 0 };
    try {
      if (!bytes || !bytes.length) throw K.fail('not-a-pdf', 'the file is empty');
      var F = await new K.PdfFile(bytes).load(), pages = F.pages(), root = F.res(F.trailer.Root), cat = root.dict, items = [], add = function (kind, count, where, detail) { items.push({ kind: kind, count: count, where: where || [], detail: detail || {} }); };
      // info (§14.3.3): the document information dictionary
      var inf = F.res(F.trailer.Info), keys = [], vals = {}; if (isDict(inf)) Object.keys(inf.dict).forEach(function (k) { var v = F.res(inf.dict[k]); var s = v && v.str ? strOf(v) : v && v.name != null ? v.name : typeof v === 'number' ? String(v) : ''; if (s !== '') { keys.push(k); vals[k] = s; } });
      add('info', keys.length, [], { keys: keys, values: vals });
      // xmp (§14.3.2): the catalog's /Metadata stream
      var xo = cat.Metadata && cat.Metadata.ref != null ? F.obj(cat.Metadata.ref) : null, xmp = { present: false };
      if (xo && xo.stream) { try { var xb = await streamText(F, xo), xt = latin(xb); xmp = { present: true, size: xb.length, tool: (/<xmp:CreatorTool>([^<]*)</.exec(xt) || [])[1] || null, producer: (/<pdf:Producer>([^<]*)</.exec(xt) || [])[1] || null, creator: (/<dc:creator>[\s\S]*?<rdf:li[^>]*>([^<]*)</.exec(xt) || [])[1] || null, title: (/<dc:title>[\s\S]*?<rdf:li[^>]*>([^<]*)</.exec(xt) || [])[1] || null }; } catch (e) { xmp = { present: true, size: xo.stream.len, unreadable: true }; } }
      add('xmp', xmp.present ? 1 : 0, [], xmp);
      add('id', Array.isArray(F.res(F.trailer.ID)) ? 1 : 0, [], { values: Array.isArray(F.res(F.trailer.ID)) ? F.res(F.trailer.ID).length : 0 });
      // embedded files (§7.11.4): the name tree, associated files, file attachment annotations
      var emb = [], names = F.res(cat.Names), ef = isDict(names) ? leaves(F, names.dict.EmbeddedFiles, 'Names', [], 0) : [], seenSpec = {};
      var noteSpec = async function (nameKey, spec, page) {
        var sd = F.res(spec); if (!isDict(sd)) return; var key = spec && spec.ref != null ? spec.ref : null; if (key != null && seenSpec[key]) return; if (key != null) seenSpec[key] = 1;
        var efd = F.res(sd.dict.EF), fref = isDict(efd) ? (efd.dict.F || efd.dict.UF) : null, fo = fref && fref.ref != null ? F.obj(fref.ref) : null, name = nameKey != null ? strOf(nameKey) : strOf(F.res(sd.dict.UF) || F.res(sd.dict.F)), size = fo && fo.stream ? fo.stream.len : 0, entries = null;
        if (fo && fo.stream) { try { var fb = await streamText(F, fo); size = fb.length; if (name === HISTORY) entries = latin(fb).split('\n').filter(Boolean).length; } catch (e) { /* size stays the stored size */ } }
        emb.push({ name: name, size: size, page: page || null, history: name === HISTORY, marks: name === MARKS, entries: entries });
      };
      for (var q of ef) await noteSpec(q[0], q[1], null);
      var af = F.res(cat.AF); if (Array.isArray(af)) for (var a1 of af) await noteSpec(null, a1, null);
      var pend = [];
      // pages: annotations (comments, links, form widgets), thumbnails, JavaScript, private application data
      var js = [], links = [], annots = {}, authors = {}, thumbs = [], appdata = [], widgets = 0, uriCount = 0;
      if (cat.OpenAction) { var oa = F.res(cat.OpenAction); if (isDict(oa) && nm(F.res(oa.dict.S)) === 'JavaScript') js.push({ where: 'document open action' }); }
      jsOf(F, cat).forEach(function () { js.push({ where: 'document trigger' }); });
      var jt = isDict(names) ? leaves(F, names.dict.JavaScript, 'Names', [], 0) : []; jt.forEach(function (q) { js.push({ where: 'document script "' + strOf(q[0]) + '"' }); });
      if (cat.PieceInfo) appdata.push({ where: 'document' });
      pages.forEach(function (pg, pi) {
        var p = pi + 1; if (pg.dict.Thumb) thumbs.push(p); if (pg.dict.PieceInfo) appdata.push({ where: 'page ' + p });
        jsOf(F, pg.dict).forEach(function () { js.push({ where: 'page ' + p + ' trigger' }); });
        annotsOf(F, pg).forEach(function (an) {
          var st = nm(F.res(an.dict.Subtype)) || '?';
          jsOf(F, an.dict).forEach(function () { js.push({ where: 'page ' + p + ' ' + st }); });
          if (st === 'Widget') { widgets++; return; }
          if (st === 'Popup') return;
          if (st === 'Link') {
            var acts = []; if (an.dict.A) actionsOf(F, an.dict.A, acts, 0);
            acts.forEach(function (a) { var s = nm(F.res(a.S)) || '?'; if (s === 'URI') { uriCount++; links.push({ page: p, kind: 'URI', target: strOf(F.res(a.URI)) }); } else if (s === 'GoToR' || s === 'Launch') { var fs = F.res(a.F); links.push({ page: p, kind: s, target: isDict(fs) ? strOf(F.res(fs.dict.UF) || F.res(fs.dict.F)) : strOf(fs) }); } else if (s !== 'JavaScript') links.push({ page: p, kind: s, target: '' }); });
            if (!acts.length && an.dict.Dest) links.push({ page: p, kind: 'Dest', target: '' });
            return;
          }
          if (st === 'FileAttachment') { var fsx = an.dict.FS; if (fsx) pend.push(noteSpec(null, fsx, p)); }
          annots[st] = annots[st] || []; annots[st].push(p);
          var au = strOf(F.res(an.dict.T)); if (au) authors[au] = (authors[au] || 0) + 1;
        });
      });
      await Promise.all(pend); add('embedded', emb.length, [], { files: emb });   // the attachments found on pages are read asynchronously
      add('javascript', js.length, js.map(function (j) { return j.where; }), {});
      add('links', links.length, links.map(function (l) { return l.page; }), { uris: uriCount, list: links });
      var an = Object.keys(annots).reduce(function (n, k) { return n + annots[k].length; }, 0);
      add('annots', an, Object.keys(annots).map(function (k) { return k + ' x' + annots[k].length + ' (page ' + annots[k].filter(function (x, i, a) { return a.indexOf(x) === i; }).join(',') + ')'; }), { bySubtype: Object.keys(annots).reduce(function (o, k) { o[k] = annots[k].length; return o; }, {}), authors: authors });
      // form fields with a value (§12.7)
      var af2 = F.res(cat.AcroForm), valued = [], total = 0;
      if (isDict(af2)) (function walk(list, prefix, depth) {
        var arr = F.res(list); if (!Array.isArray(arr) || depth > 16) return;
        arr.forEach(function (r) { var f = F.res(r); if (!isDict(f)) return; var t = strOf(F.res(f.dict.T)), full = prefix ? prefix + (t ? '.' + t : '') : t, kids = F.res(f.dict.Kids); if (Array.isArray(kids) && kids.some(function (k) { var kd = F.res(k); return isDict(kd) && kd.dict.T != null; })) return walk(kids, full, depth + 1);
          total++; var v = F.res(f.dict.V), s = v && v.str ? strOf(v) : v && v.name != null ? v.name : Array.isArray(v) ? v.map(function (x) { return strOf(F.res(x)); }).join('; ') : ''; if (s !== '' && s !== 'Off') valued.push({ name: full, kind: nm(F.res(f.dict.FT)) || '?' }); });
      })(af2.dict.Fields, '', 0);
      add('forms', valued.length, [], { fields: total, valued: valued.map(function (v) { return v.name; }) });
      // optional content (layers), bookmarks, page labels
      var ocp = F.res(cat.OCProperties), ocgs = [], off = {};
      if (isDict(ocp)) { var ol = F.res(ocp.dict.OCGs); (Array.isArray(ol) ? ol : []).forEach(function (r) { var g = F.res(r); ocgs.push({ ref: r && r.ref, name: isDict(g) ? strOf(F.res(g.dict.Name)) : '' }); }); var dd = F.res(ocp.dict.D), of = isDict(dd) ? F.res(dd.dict.OFF) : null; (Array.isArray(of) ? of : []).forEach(function (r) { if (r && r.ref != null) off[r.ref] = 1; }); }
      add('layers', ocgs.length, [], { names: ocgs.map(function (g) { return g.name; }), hidden: ocgs.filter(function (g) { return off[g.ref]; }).map(function (g) { return g.name; }) });
      var ol2 = F.res(cat.Outlines), titles = [], nOut = 0;
      if (isDict(ol2)) (function walk(ref, depth) { var seen = {}, cur = ref; while (cur && cur.ref != null && !seen[cur.ref] && nOut < 100000) { seen[cur.ref] = 1; var o = F.obj(cur.ref); if (!o || !isDict(o.val)) break; nOut++; if (titles.length < 5) titles.push(strOf(F.res(o.val.dict.Title))); if (o.val.dict.First && depth < 16) walk(o.val.dict.First, depth + 1); cur = o.val.dict.Next; } })(ol2.dict.First, 0);
      add('bookmarks', nOut, [], { titles: titles });
      var pl = F.res(cat.PageLabels); add('pagelabels', isDict(pl) ? leaves(F, pl, 'Nums', [], 0).length : 0, [], {});
      add('thumbs', thumbs.length, thumbs, {});
      // alt text and /ActualText in the structure tree
      var st = F.res(cat.StructTreeRoot), nAlt = 0, nodes = 0;
      if (isDict(st)) (function walk(k, depth) { var d = F.res(k); if (Array.isArray(d)) return d.forEach(function (x) { walk(x, depth + 1); }); if (!isDict(d) || depth > 64 || nodes > 200000) return; nodes++; if (d.dict.Alt != null || d.dict.ActualText != null) nAlt++; if (d.dict.K != null) walk(d.dict.K, depth + 1); })(st.dict.K, 0);
      add('alt', nAlt, [], {});
      add('appdata', appdata.length, appdata.map(function (a) { return a.where; }), {});
      // revisions: the cross-reference sections after the first, and the older versions of objects they leave in the file
      var older = 0, olderBytes = 0, secs = F.sections || [], live = F.xref, bounds = F.bounds, nextBound = function (off) { var lo = 0, hi = bounds.length; while (lo < hi) { var mid = (lo + hi) >> 1; if (bounds[mid] > off) hi = mid; else lo = mid + 1; } return lo < bounds.length ? bounds[lo] : bytes.length; };
      for (var si = 1; si < secs.length; si++) secs[si].ents.forEach(function (e) { var n = e[0], x = e[1]; if (!x.use || n === 0) return; var cur = live[n]; if (x.type === 1) { if (cur && cur.use && cur.type === 1 && cur.off === x.off) return; older++; olderBytes += Math.max(0, nextBound(x.off) - x.off); } else { if (cur && cur.use && cur.type === 2 && cur.stm === x.stm && cur.idx === x.idx) return; older++; } });
      var eofs = 0, end = -1; for (var ix = K.indexOf(bytes, '%%EOF', 0); ix >= 0; ix = K.indexOf(bytes, '%%EOF', ix + 1)) { eofs++; end = ix; }
      add('revisions', Math.max(0, secs.length - 1), [], { sections: secs.length, eofMarkers: eofs, olderObjects: older, olderBytes: olderBytes });
      // unreferenced objects: live in the cross-reference, reached by nothing from the catalog (and the info and the encryption)
      var roots = [F.trailer.Root && F.trailer.Root.ref, F.trailer.Info && F.trailer.Info.ref].filter(function (x) { return x != null; }), seen = reach(F, roots), un = 0, unBytes = 0, osCount = 0, osInside = 0;
      Object.keys(live).forEach(function (k) { var n = Number(k), x = live[k]; if (n === 0 || !x.use || seen[n]) return; if (F.xobjs[n]) return; var o = x.type === 1 ? F.obj(n) : null, tp = o && isDict(o.val) ? nm(F.res(o.val.dict.Type)) : null; if (tp === 'ObjStm' || tp === 'XRef') return; un++; if (x.type === 1) unBytes += Math.max(0, nextBound(x.off) - x.off); });
      Object.keys(F.os).forEach(function (k) { osCount++; osInside += F.os[k].nums.length; });
      add('unreferenced', un, [], { bytes: unBytes });
      add('objstreams', osCount, [], { objects: osInside });
      var after = end >= 0 ? bytes.length - (end + 5) : 0, pad = 0; if (end >= 0) for (var z = end + 5; z < bytes.length; z++) if (bytes[z] === 10 || bytes[z] === 13 || bytes[z] === 32) pad++; else break;
      add('trailing', Math.max(0, after - pad) > 0 ? 1 : 0, [], { bytes: Math.max(0, after - pad) });
      out = { ok: true, items: items, bytes: bytes.length, pages: pages.length, version: latin(bytes.subarray(0, 8)).replace(/[^\x20-\x7e]/g, '') };
      log('§AUDIT-SCAN ok=true bytes=' + bytes.length + ' pages=' + pages.length + ' ms=' + (Date.now() - t0) + ' ' + items.map(function (i) { return i.kind + '=' + i.count; }).join(' '));
    } catch (e) { out = { ok: false, reason: e && e.named ? e.named : 'damaged', message: (e && e.message) || String(e), items: [], bytes: bytes ? bytes.length : 0 }; log('§AUDIT-SCAN ok=false reason=' + out.reason + ' message="' + out.message + '"'); }
    return out;
  }
  function item(r, kind) { return (r.items || []).filter(function (i) { return i.kind === kind; })[0] || { kind: kind, count: 0, where: [], detail: {} }; }
  return { scan: scan, item: item, strOf: strOf, isDict: isDict, nm: nm, refsOf: refsOf, reach: reach, leaves: leaves, annotsOf: annotsOf, jsOf: jsOf, latin: latin, HISTORY: HISTORY, MARKS: MARKS };
});
