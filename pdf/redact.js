// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// redact.js - REAL REDACTION and the CLEAN COPY (bim-compiler prompts/PDF_EDITING_BASICS.md F1.2 R1-R8, F1.3 A2): text is REMOVED from the content stream (the glyph codes are gone, every kept glyph stays where it was),
//   and the file is rewritten from its catalog so nothing else keeps a copy: no history, no older revision, no unreferenced object, no metadata string that holds the removed text.
// Implementing PDF_EDITING_BASICS.md F1 - Witness: W-REDACT (pdf/tests/witness_redact.js), W-AUDIT (pdf/tests/witness_audit.js).
//   redact(bytes, targets, opts) -> Promise<{ ok, bytes, items, pages, removed:[{ page, items, glyphs }], notReached:[{ page, reason, n, message }], cleaned:{...}, refused:[{ page, reason, message }], note }>
//     target = { page, box:[x0,y0,x1,y1] } (page points, y down: the unit of every run box) | { text, pages?:[n...] } (every occurrence, spaces ignored, case ignored)
//     opts   = { marker:true (a black box where it was; only a marker), allowPictures:false, keepHistory:false (internal: the audit keeps it) }
//     ALL OR NOTHING: one refusal -> ok:false and `bytes` is the input, unchanged. Every refusal is named and said in words. The removed text is never in the result.
//   clean(bytes, { drop:[kind...] }) -> Promise<{ ok, bytes, cleaned, refused }>   the same rewrite with no redaction: kinds from audit.js (info xmp id embedded history javascript links annots bookmarks pagelabels thumbs alt appdata)
//     (revisions, unreferenced objects and object streams always go: it is a full rewrite from the catalog). `embedded` drops every embedded file, `history` only the ones this editor made.
// ONE owner of "where the text is": the engine's runs (pdf_write.js interpret). The writer here shares the engine's tokenizer, file reader and Flate (PdfWrite.kit); nothing is re-implemented.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./pdf_write.js'), require('./audit.js'), (function () { try { return require('./pictures.js'); } catch (e) { return null; } })()); else root.PdfRedact = factory(root.PdfWrite, root.PdfAudit, root.PdfPictures); })(typeof self !== 'undefined' ? self : this, function (PW, AU, PP) {
  'use strict';
  var K = PW.kit, strOf = AU.strOf, isDict = AU.isDict, nm = AU.nm;
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  function squash(s) { return String(s == null ? '' : s).replace(/\s+/g, ''); }
  function hexOf(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += ('0' + bytes[i].toString(16)).slice(-2); return s; }
  function num(v) { return K.fmt(v); }

  // ── the glyphs of one run: the engine's own advance rule (interpret.show), so a removed glyph can be replaced by EXACTLY its advance ──
  function glyphsOf(r) {
    var f = r.font, bpc = f.bpc, size = r.size, Th = r.Th, sp = f.code[' '] != null && f.w[f.code[' ']] > 0 ? f.w[f.code[' ']] / 2 : 150, pen = 0, n = 0, pend = 0, lastSpace = false, out = [], text = '';
    (Array.isArray(r.els) ? r.els : []).forEach(function (el, ei) {
      if (typeof el === 'number') { pen -= el / 1000 * size * Th; if (n) pend -= el; return; }
      if (!el || !el.str) return;
      for (var i = 0; i + bpc <= el.str.length; i += bpc) {
        var c = bpc === 2 ? el.str[i] * 256 + el.str[i + 1] : el.str[i], w = c in f.w ? f.w[c] : f.dw, u = c in f.uni ? f.uni[c] : '�', space = bpc === 1 && c === 32 ? r.Tw : 0;
        if (pend >= sp && n && !lastSpace && u !== ' ') text += ' '; pend = 0; lastSpace = u === ' ';
        var adv = (w / 1000 * size + r.Tc + space) * Th, p0 = pen; pen += adv; n++; text += u;
        out.push({ ei: ei, bytes: el.str.slice(i, i + bpc), code: c, w: w, adv: adv, ch: u, num: size && Th ? -(w + (r.Tc + space) * 1000 / size) : 0, x0: r.pen0 + p0 * r.k, x1: r.pen0 + (pen - r.Tc * Th) * r.k });
      }
    });
    out.text = text; return out;
  }
  // the operator that replaces the run: its own pre-text, then [ kept strings and the numbers that stand for the removed glyphs ] TJ
  function rebuild(r, gl, gone) {
    var parts = [], buf = [], pend = 0, gi = 0, flushS = function () { if (buf.length) { parts.push('<' + hexOf(buf) + '>'); buf = []; } }, flushN = function () { if (pend) { parts.push(num(pend)); pend = 0; } };
    // walk the glyphs in order, with the numbers between them, exactly as glyphsOf did
    r.els.forEach(function (el, k) {
      if (typeof el === 'number') { flushS(); pend += el; return; }
      if (!el || !el.str) return;
      while (gi < gl.length && gl[gi].ei === k) { var g = gl[gi]; if (gone[gi]) { flushS(); pend += g.num /*MUT-KERN*/; } else { flushN(); g.bytes.forEach(function (b) { buf.push(b); }); } gi++; }
    });
    flushS(); flushN();
    return r.pre + '[' + parts.join(' ') + '] TJ';
  }

  // ── which glyphs a target covers, per page ──
  function lineOf(runs) {   // the page's flat, readable runs grouped by baseline (one line = one baseline within a third of a line height), left to right
    var rs = runs.map(function (r, i) { return { r: r, i: i }; }).filter(function (o) { return o.r.n > 0 && o.r.flat && o.r.known; }).sort(function (a, b) { return a.r.y - b.r.y || a.r.x0 - b.r.x0; }), lines = [];
    rs.forEach(function (o) { var L = lines[lines.length - 1]; if (L && Math.abs(L.y - o.r.y) <= 0.34 * Math.max(o.r.h, L.h)) { L.runs.push(o); } else lines.push({ y: o.r.y, h: o.r.h, runs: [o] }); });
    lines.forEach(function (L) { L.runs.sort(function (a, b) { return a.r.x0 - b.r.x0; }); });
    return lines;
  }
  function overlaps(a, b) { return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; }
  function runBox(r) { return [Math.min(r.x0, r.x1), r.y - 0.8 * r.h, Math.max(r.x0, r.x1), r.y + 0.2 * r.h]; }

  async function formsWithText(F, P) {   // how many Form XObjects the page paints that hold text operators (their text is not reached in this slice)
    var rs = F.res(P.pg.inh.Resources), xd = rs && rs.dict ? F.res(rs.dict.XObject) : null, n = 0; if (!xd || !xd.dict) return 0;
    for (var k of Object.keys(xd.dict)) { var r = xd.dict[k], o = r && r.ref != null ? F.obj(r.ref) : null; if (!o || !o.stream || !o.val || nm(F.res(o.val.dict.Subtype)) !== 'Form') continue; try { var t = AU.latin((await F.data(o)).bytes.subarray(0, 4000000)); if (/\bBT\b/.test(t) && /\b(Tj|TJ)\b/.test(t)) n++; } catch (e) { n++; } }
    return n;
  }
  async function ofPages(F, pages, targets, opts, fontCache) {
    var refused = [], removed = {}, notReached = [], needles = [], markers = {}, splices = {}, annotKill = {}, err = function (page, reason, message) { refused.push({ page: page, reason: reason, message: message }); };
    var byPage = {}, strT = [];
    targets.forEach(function (t, ti) {
      if (t && typeof t.text === 'string') { if (!squash(t.text)) return err(null, 'bad-target', 'the text to remove is empty'); strT.push({ t: t, n: 0 }); return; }
      var p = Number(t && t.page), b = t && t.box;
      if (!Array.isArray(b) || b.length !== 4 || b.some(function (v) { return typeof v !== 'number' || !isFinite(v); }) || !(b[2] > b[0] && b[3] > b[1])) return err(t && t.page, 'bad-target', 'target ' + (ti + 1) + ' names no rectangle');
      if (!(p >= 1 && p <= pages.length)) return err(t.page, 'no-such-page', 'the file has ' + pages.length + ' page(s)');
      (byPage[p] = byPage[p] || { boxes: [], strs: [] }).boxes.push(b.slice());
    });
    strT.forEach(function (w) { var ps = Array.isArray(w.t.pages) && w.t.pages.length ? w.t.pages.map(Number) : pages.map(function (x, i) { return i + 1; }); ps.forEach(function (p) { if (!(p >= 1 && p <= pages.length)) return err(p, 'no-such-page', 'the file has ' + pages.length + ' page(s)'); (byPage[p] = byPage[p] || { boxes: [], strs: [] }).strs.push(w); }); });
    var pageNums = Object.keys(byPage).map(Number).sort(function (a, b) { return a - b; }), hits = 0;
    for (var p of pageNums) {
      var P = await K.pageOf(F, pages, p, fontCache);
      if (P.lock) { err(p, P.lock.reason, P.lock.message); continue; }
      var runs = P.runs, mark = {}, mk = [], vb = P.vb, ymax = Math.max(vb[1], vb[3]), x0v = Math.min(vb[0], vb[2]), W = byPage[p], ok = true;
      var take = function (ri, gi) { (mark[ri] = mark[ri] || {})[gi] = 1; };
      var empty = {}, annotBox = {};
      W.boxes.forEach(function (b, bi) {
        var found = 0, bad = null;
        runs.forEach(function (r, ri) {
          if (!(r.n > 0)) return;
          if (!r.flat) { var len = Math.abs(r.adv || 0) * (r.size ? r.h / r.size : 1) + r.h; if (!bad && r.pen0 >= b[0] - len && r.pen0 <= b[2] + len && r.y >= b[1] - len && r.y <= b[3] + len) bad = { reason: 'rotated-text', message: 'text near the rectangle on page ' + p + ' is rotated or skewed: it cannot be removed here' }; return; }
          if (!overlaps(runBox(r), [b[0] - 0.5, b[1] - 0.5, b[2] + 0.5, b[3] + 0.5])) return;
          if (!r.known || r.carry || !r.size || !r.Th) { if (!bad) bad = { reason: 'unreadable-text', message: 'text in the rectangle on page ' + p + ' is in a font whose letter widths this page cannot read (' + (r.why || 'unknown font') + ')' }; return; }
          glyphsOf(r).forEach(function (g, gi) { if (PW.inBox((g.x0 + g.x1) / 2, r.y, b)) { take(ri, gi); found++; } });
        });
        if (bad) { err(p, bad.reason, bad.message); ok = false; return; }
        if (!found) { empty[bi] = 1; return; }   // said below, after the annotations under it have been looked at
        mk.push({ box: b.slice(), kind: 'box' });
      });
      var inForm = null;
      W.strs.forEach(function (w) {
        var needle = squash(w.t.text).toLowerCase(), lines = lineOf(runs), n = 0;
        runs.forEach(function (r) { if (!(r.n > 0) || (r.flat && r.known && !r.carry && r.size && r.Th)) return; if (squash(r.text || '').toLowerCase().indexOf(needle) >= 0) { err(p, r.flat ? 'unreadable-text' : 'rotated-text', 'the text occurs on page ' + p + ' in a run this page cannot take apart (' + (r.flat ? 'its font has no readable widths' : 'it is rotated or skewed') + ')'); ok = false; } });
        lines.forEach(function (L) {
          var chars = []; L.runs.forEach(function (o) { var r = o.r; if (r.carry || !r.size || !r.Th) return; glyphsOf(r).forEach(function (g, gi) { Array.from(g.ch).forEach(function (ch) { if (/\s/.test(ch)) return; chars.push({ ch: ch.toLowerCase(), ri: o.i, gi: gi, g: g }); }); }); });
          var s = chars.map(function (c) { return c.ch; }).join(''), at = s.indexOf(needle);
          while (at >= 0) {
            var x0 = Infinity, x1 = -Infinity; chars.slice(at, at + needle.length)/*MUT-FIRSTRUN*/.forEach(function (c) { take(c.ri, c.gi); x0 = Math.min(x0, c.g.x0); x1 = Math.max(x1, c.g.x1); }); n++;
            mk.push({ box: [x0, L.y - 0.8 * L.h, x1, L.y + 0.2 * L.h], kind: 'text' }); needles.push(w.t.text);
            at = s.indexOf(needle, at + needle.length);
          }
        });
        w.n += n; w.unread = (w.unread || 0) + runs.filter(function (r) { return r.n > 0 && !r.known; }).length;
      });
      if (!ok) continue;
      if (W.strs.length && mk.length) { var nf = await formsWithText(F, P); if (nf) notReached.push({ page: p, reason: 'text-in-form', n: nf, message: 'page ' + p + ' paints ' + nf + ' form object(s) that hold text: text inside a form is not reached in this slice' }); }
      // annotations: a rectangle covers them (a form field there is refused), and an annotation whose own text holds a target goes
      var kill = [], strs = W.strs.map(function (w) { return w.t.text; });
      AU.annotsOf(F, pages[p - 1]).forEach(function (a) {
        var st = nm(F.res(a.dict.Subtype)) || '?', rc = F.res(a.dict.Rect), over = false;
        if (Array.isArray(rc) && rc.length === 4) { var rr = rc.map(function (v) { return Number(F.res(v)); }), box = [Math.min(rr[0], rr[2]) - x0v, ymax - Math.max(rr[1], rr[3]), Math.max(rr[0], rr[2]) - x0v, ymax - Math.min(rr[1], rr[3])]; W.boxes.forEach(function (b, bi) { if (overlaps(box, b)) { over = true; annotBox[bi] = 1; } }); }
        var holds = hasNeedle(F, a.dict, strs); for (var up = F.res(a.dict.Parent), hop = 0; !holds && isDict(up) && hop < 8; up = F.res(up.dict.Parent), hop++) holds = hasNeedle(F, up.dict, strs);   // a form field's value sits on its parent field
        if ((over || holds) && st === 'Widget') { err(p, 'form-field-under-box', 'a form field on page ' + p + ' lies under the rectangle or holds the text: clear it with Fill first'); ok = false; return; }
        if ((over || holds) && st !== 'Popup' && a.num != null) kill.push({ num: a.num, st: st });
      });
      Object.keys(empty).forEach(function (bi) { if (annotBox[bi]) { mk.push({ box: W.boxes[bi].slice(), kind: 'box' }); } else { err(p, 'no-text-found', 'no text is drawn inside the rectangle on page ' + p + ': nothing was removed'); ok = false; } });
      if (!ok) continue;
      if (W.boxes.length && PP && PP.list) {   // pictures under a rectangle: text only in this slice
        var pics = []; try { pics = await PP.list(F.b, p); } catch (e) { pics = []; }
        var under = pics.filter(function (x) { return x.box && W.boxes.some(function (b) { return overlaps(x.box, b); }); }).length + (pics.inlineBoxes || []).filter(function (x) { return W.boxes.some(function (b) { return overlaps(x, b); }); }).length;
        if (under) { if (!opts.allowPictures) { err(p, 'picture-under-box', 'a picture on page ' + p + ' lies under the rectangle: only text is removed in this slice, a picture is not (it stays as it is)'); continue; } notReached.push({ page: p, reason: 'picture-under-box', n: under, message: under + ' picture(s) on page ' + p + ' under the rectangle were kept as they are (text only)' }); }
      }
      var sp = [], gtot = 0;
      Object.keys(mark).forEach(function (ri) { var r = runs[Number(ri)], gl = glyphsOf(r), gone = {}; Object.keys(mark[ri]).forEach(function (g) { gone[g] = 1; gtot++; }); sp.push({ si: r.si, s: r.s, e: r.e, text: rebuild(r, gl, gone) }); });
      if (!sp.length && !kill.length) continue;
      splices[p] = { P: P, sp: sp }; removed[p] = { page: p, items: mk.length, glyphs: gtot }; markers[p] = mk; annotKill[p] = kill; hits += mk.length;
    }
    strT.forEach(function (w) { if (!w.n && !refused.length) err(null, 'no-text-found', 'the text was not found on ' + (Array.isArray(w.t.pages) && w.t.pages.length ? 'page(s) ' + w.t.pages.join(', ') : 'any page') + ': nothing was removed' + (w.unread ? ' (' + w.unread + ' text run(s) in fonts this page cannot read were not looked into)' : '')); });
    return { refused: refused, removed: removed, notReached: notReached, needles: needles, markers: markers, splices: splices, annotKill: annotKill, hits: hits, totalStr: strT.reduce(function (n, w) { return n + w.n; }, 0) };
  }
  function hasNeedle(F, v, needles) {   // a dictionary's own strings (deep, not through references) hold one of the texts
    if (!needles.length) return false; var found = false;
    (function walk(x, depth) { if (found || depth > 12 || !x) return; if (Array.isArray(x)) return x.forEach(function (y) { walk(y, depth + 1); }); if (x.str) { var t = squash(strOf(x)).toLowerCase(); needles.forEach(function (n) { if (t.indexOf(squash(n).toLowerCase()) >= 0) found = true; }); return; } if (x.dict) Object.keys(x.dict).forEach(function (k) { walk(x.dict[k], depth + 1); }); })({ dict: v }, 0);
    return found;
  }

  // ── the clean copy: the objects reachable from the catalog, written once, as ordinary objects, with the dropped kinds and the scrubbed strings ──
  function hasJs(F, v) { var acts = []; (function a(x, d) { var r = F.res(x); if (!isDict(r) || d > 8) return; acts.push(r.dict); var nx = F.res(r.dict.Next); if (Array.isArray(nx)) nx.forEach(function (y) { a(y, d + 1); }); else if (nx) a(nx, d + 1); })(v, 0); return acts.some(function (d) { return nm(F.res(d.S)) === 'JavaScript'; }); }
  async function writeClean(F, opts) {
    var drop = {}; (opts.drop || []).forEach(function (k) { drop[k] = 1; });
    var dropFiles = !!drop.embedded, dropEditor = dropFiles || !!drop.history || opts.dropEditorFiles, needles = (opts.needles || []).map(function (n) { return squash(n).toLowerCase(); }).filter(function (n) { return n.length >= 4; });
    /*MUT-META*/
    var cleaned = {}, bump = function (k, n) { cleaned[k] = (cleaned[k] || 0) + (n == null ? 1 : n); }, ov = opts.ov || {}, kill = opts.annotKill || {}, killSet = {}, pageOfNum = {}, embTree = {}, seen = {}, out = {}, order = [];
    F.pages().forEach(function (pg, i) { if (pg.num != null) { pageOfNum[pg.num] = i + 1; (kill[i + 1] || []).forEach(function (k) { killSet[k.num] = k.st; }); } });
    function annotDrop(r, a) {   // is this annotation (an array element) removed
      var o = r && r.ref != null ? F.obj(r.ref) : null, d = o ? o.val : F.res(r); if (!isDict(d)) return null; var st = nm(F.res(d.dict.Subtype)) || '?', num = r && r.ref != null ? r.ref : null;
      if (num != null && killSet[num]) return killSet[num];
      if (drop.links && st === 'Link') return 'Link'; if (drop.annots && st !== 'Link' && st !== 'Widget') return st;
      if (needles.length && st !== 'Widget' && hasNeedle(F, d.dict, needles)) return st; return null;
    }
    function filterTree(d) {   // an EmbeddedFiles name tree node: the editor's own files out of its Names, its kids marked
      var nd = Object.assign({}, d.dict), ch = false, nms = F.res(d.dict.Names);
      if (Array.isArray(nms)) { var keep = []; for (var i = 0; i + 1 < nms.length; i += 2) { var nme = strOf(F.res(nms[i])); if (nme === AU.HISTORY || nme === AU.MARKS) { bump('history'); ch = true; continue; } keep.push(nms[i], nms[i + 1]); } if (ch) nd.Names = keep; }
      var kids = F.res(d.dict.Kids); if (Array.isArray(kids)) kids.forEach(function (k) { if (k && k.ref != null) embTree[k.ref] = 1; });
      return ch ? { dict: nd } : d;
    }
    // copy on write: the same object when nothing changes
    function walk(v, key, own) {
      if (Array.isArray(v)) { var ch = false, o = v.map(function (x) { var y = walk(x, key); if (y !== x) ch = true; return y; }); return ch ? o : v; }
      if (!v || typeof v !== 'object') return v;
      if (v.str) { if (needles.length && key !== 'ID') { var t = squash(strOf(v)).toLowerCase(); if (t && needles.some(function (n) { return t.indexOf(n) >= 0; })) { bump('strings'); return { str: [], hex: true }; } } return v; }
      if (!v.dict) return v;
      var d = v.dict, nd = null, ks = Object.keys(d), set = function (k, val) { if (!nd) nd = Object.assign({}, d); if (val === undefined) delete nd[k]; else nd[k] = val; };
      var isStruct = nm(F.res(d.Type)) === 'StructElem';
      ks.forEach(function (k) {
        var x = d[k];
        if (k === 'Metadata' && drop.xmp) { set(k); bump('xmp'); return; }
        if (k === 'Thumb' && drop.thumbs) { set(k); bump('thumbs'); return; }
        if (k === 'PieceInfo' && drop.appdata) { set(k); bump('appdata'); return; }
        if (k === 'PageLabels' && drop.pagelabels) { set(k); bump('pagelabels'); return; }
        if (k === 'Outlines' && drop.bookmarks && d.Pages != null) { set(k); bump('bookmarks'); return; }
        if (k === 'EmbeddedFiles') { if (dropFiles) { set(k); bump('embedded'); return; } if (dropEditor) { if (x && x.ref != null) embTree[x.ref] = 1; else if (isDict(x)) { var nx = filterTree(x); if (nx !== x) set(k, nx); } } }
        if (k === 'AF' && dropFiles) { set(k); bump('embedded'); return; }
        if (k === 'JavaScript' && drop.javascript && isDict(F.res(x)) && (F.res(x).dict.Names != null || F.res(x).dict.Kids != null)) { set(k); bump('javascript'); return; }
        if ((k === 'A' || k === 'OpenAction') && drop.javascript && hasJs(F, x)) { set(k); bump('javascript'); return; }
        if (k === 'AA' && drop.javascript) { var aa = F.res(x); if (isDict(aa)) { var na = Object.assign({}, aa.dict), c2 = 0; Object.keys(na).forEach(function (t) { if (hasJs(F, na[t])) { delete na[t]; c2++; } }); if (c2) { bump('javascript', c2); if (Object.keys(na).length) set(k, { dict: na }); else set(k); return; } } }
        if (isStruct && drop.alt && (k === 'Alt' || k === 'ActualText')) { set(k); bump('alt'); return; }
        if (k === 'Annots' && (drop.links || drop.annots || needles.length || Object.keys(killSet).length)) {
          var arr = F.res(x); if (Array.isArray(arr)) {
            var gone = {}, keep = []; arr.forEach(function (r) { var why = annotDrop(r); if (why) { gone[r && r.ref] = 1; bump(why === 'Link' ? 'links' : 'annots'); } });
            arr.forEach(function (r) { if (gone[r && r.ref]) return; var o = r && r.ref != null ? F.obj(r.ref) : null, d2 = o && isDict(o.val) ? o.val.dict : null; if (d2 && d2.Parent && d2.Parent.ref != null && gone[d2.Parent.ref] && nm(F.res(d2.Subtype)) === 'Popup') { bump('annots'); return; } keep.push(r); });
            if (keep.length !== arr.length) { if (x && x.ref != null) { ov[x.ref] = { val: keep }; } else set(k, keep); if (keep.length === 0 && !(x && x.ref != null)) set(k); }
          }
        }
        var cur = nd && k in nd ? nd[k] : x, y = walk(cur, k); if (y !== cur) set(k, y);
      });
      return nd ? { dict: nd } : v;
    }
    var roots = [], root = F.trailer.Root && F.trailer.Root.ref; if (root == null) throw K.fail('damaged', 'the file has no catalog');
    roots.push(root); if (F.trailer.Info && F.trailer.Info.ref != null && !drop.info) roots.push(F.trailer.Info.ref); else if (drop.info) bump('info');
    if (needles.length && !drop.xmp) { var cat0 = F.res(F.trailer.Root), mo = cat0 && cat0.dict.Metadata && cat0.dict.Metadata.ref != null ? F.obj(cat0.dict.Metadata.ref) : null; if (mo && mo.stream) { try { var mb = (await F.decode(mo, true)).bytes; if (needles.some(function (nd) { return inBytes(mb, variantsOf(nd)); })) drop.xmp = 1; } catch (e) { /* unreadable metadata stays: the residue check names it */ } } }
    var todo = roots.slice(), nodes = {};
    while (todo.length) {
      var n = todo.pop(); if (seen[n]) continue; var o = F.obj(n), ovn = ov[n], base = ovn && ovn.val !== undefined ? { val: ovn.val } : o; if (!base) continue; seen[n] = 1;
      var val = base.val, nv;
      if (embTree[n] && isDict(val)) { nv = filterTree(val); } else nv = val;
      nv = walk(nv, '');
      var changed = nv !== base.val || !!ovn || (o && o.inStm != null);
      nodes[n] = { val: nv, changed: changed, o: o, data: ovn && ovn.data ? ovn.data : null };
      AU.refsOf(nv, []).forEach(function (r) { if (!seen[r]) todo.push(r); });
    }
    /*MUT-ORPHANS*/
    return { nodes: nodes, cleaned: cleaned, drop: drop, root: root, info: !drop.info && F.trailer.Info && F.trailer.Info.ref != null && nodes[F.trailer.Info.ref] ? F.trailer.Info.ref : null };
  }
  async function assemble(F, W, dropId) {
    var b = F.b, nums = Object.keys(W.nodes).map(Number).sort(function (a, c) { return a - c; }), parts = [], pos = 0, at = {}, size = 0, bounds = F.bounds;
    var ver = /^%PDF-1\.[0-9]/.exec(String.fromCharCode.apply(null, Array.prototype.slice.call(b.subarray(0, 8)))), hdr = K.bytesOf((ver ? ver[0] : '%PDF-1.7') + '\n%\xE2\xE3\xCF\xD3\n');
    parts.push(hdr); pos = hdr.length;
    var nextBound = function (off) { var lo = 0, hi = bounds.length; while (lo < hi) { var mid = (lo + hi) >> 1; if (bounds[mid] > off) hi = mid; else lo = mid + 1; } return lo < bounds.length ? bounds[lo] : b.length; };
    for (var n of nums) {
      var N = W.nodes[n], piece, x = F.xref[n], gen = N.o && x && x.type === 1 ? x.gen || 0 : 0;
      if (!N.changed && N.o && x && x.type === 1 && x.use) piece = b.subarray(x.off, nextBound(x.off));
      else if (N.o && N.o.stream || N.data) {
        var data = N.data || b.subarray(N.o.stream.start, N.o.stream.start + N.o.stream.len), dict = Object.assign({}, N.val.dict); dict.Length = data.length;
        piece = K.concat([K.bytesOf(n + ' ' + gen + ' obj\n' + K.ser({ dict: dict }) + '\nstream\n'), data, K.bytesOf('\nendstream\nendobj\n')]);
      } else piece = K.bytesOf(n + ' ' + gen + ' obj\n' + K.ser(N.val) + '\nendobj\n');
      at[n] = { pos: pos, gen: gen }; parts.push(piece); pos += piece.length; if (n + 1 > size) size = n + 1;
    }
    var free = [0]; for (var k = 1; k < size; k++) if (!at[k]) free.push(k);
    var x = 'xref\n0 ' + size + '\n';
    for (var j = 0; j < size; j++) { if (at[j]) x += ('0000000000' + at[j].pos).slice(-10) + ' ' + ('00000' + at[j].gen).slice(-5) + ' n \n'; else x += ('0000000000' + (free[free.indexOf(j) + 1] || 0)).slice(-10) + ' ' + (j === 0 ? '65535' : '00000') + ' f \n'; }
    var tr = { Size: size, Root: { ref: W.root, gen: 0 } }; if (W.info != null) tr.Info = { ref: W.info, gen: 0 };
    if (!dropId && F.trailer.ID) tr.ID = F.trailer.ID;
    parts.push(K.bytesOf(x + 'trailer\n' + K.ser({ dict: tr }) + '\nstartxref\n' + pos + '\n%%EOF\n'));
    return K.concat(parts);
  }
  // R7: the engine reads its own result again: it parses, keeps the pages, and holds none of the removed texts where a copy could sit
  var CONTENTISH = /^(Image|CIDFontType0C|OpenType)$/;
  function variantsOf(needle) { var n = needle.toLowerCase(), u16 = ''; for (var i = 0; i < n.length; i++) u16 += '\0' + n[i]; return [n, u16]; }
  function inBytes(b, vs) { var s = ''; for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, Array.prototype.slice.call(b.subarray(i, Math.min(b.length, i + 8192)))); s = s.toLowerCase(); return vs.some(function (v) { return s.indexOf(v) >= 0; }); }
  function drawnText(s) { var out = [], re = /\[((?:[^\]\\]|\\.)*)\]\s*TJ|(\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]*>)\s*(?:Tj|'|")/g, m; function strs(t) { var r = '', q = /\(((?:[^()\\]|\\.)*)\)|<([0-9A-Fa-f\s]*)>/g, k; while ((k = q.exec(t))) { if (k[1] !== undefined) r += k[1].replace(/\\(.)/g, '$1'); else { var h = k[2].replace(/\s+/g, ''); if (h.length % 2) h += '0'; for (var i = 0; i < h.length; i += 2) r += String.fromCharCode(parseInt(h.substr(i, 2), 16)); } } return r; } while ((m = re.exec(s))) out.push(m[1] !== undefined ? strs(m[1]) : strs(m[2])); return out.join(''); }
  async function residue(out, needles, scope, onlyPages) {
    var found = [], F = await new K.PdfFile(out).load(), pages = F.pages();
    if (!needles.length) return { found: found, pages: pages.length };
    var contents = {}, skip = {}; pages.forEach(function (pg, i) { F.contents(pg).forEach(function (n) { contents[n] = 1; if (onlyPages && onlyPages.indexOf(i + 1) < 0) skip[n] = 1; }); });
    for (var k of Object.keys(F.xref)) {
      var n = Number(k), x = F.xref[k]; if (!x.use || n === 0) continue; var o = F.obj(n); if (!o || !o.stream) continue; var d = o.val && o.val.dict || {}, st = nm(F.res(d.Subtype));
      if (CONTENTISH.test(st || '') || d.Length1 != null || d.FunctionType != null || d.ShadingType != null || (d.N != null && !d.Type && !d.Subtype)) continue;
      if ((scope === 'meta' && contents[n]) || skip[n]) continue;
      var data; try { data = (await F.decode(o, true)).bytes; } catch (e) { continue; }
      if (/begincmap|\/CIDInit/.test(AU.latin(data.subarray(0, Math.min(data.length, 300))))) continue;   // a character map (ToUnicode) lists code numbers and structure words, it is not a copy of the page's text
      for (var nd of needles) { var vs = variantsOf(nd); if (inBytes(data, vs) || squash(drawnText(AU.latin(data.subarray(0, Math.min(data.length, 2000000))))).toLowerCase().indexOf(squash(nd).toLowerCase()) >= 0) { found.push({ object: n, kind: contents[n] ? 'page content' : nm(F.res(d.Type)) || st || 'stream' }); break; } }
    }
    if (scope === 'all') for (var p = 1; p <= pages.length; p++) { if (onlyPages && onlyPages.indexOf(p) < 0) continue; var P = await K.pageOf(F, pages, p, {}); if (P.lock) continue; var tx = squash(P.runs.map(function (r) { return r.text; }).join('')).toLowerCase(); needles.forEach(function (nd) { if (tx.indexOf(squash(nd).toLowerCase()) >= 0) found.push({ page: p, kind: 'page text' }); }); }
    return { found: found, pages: pages.length };
  }

  async function redact(bytes, targets, opts) {
    opts = opts || {}; var t0 = Date.now(), refused = [], out = bytes, res = null;
    var fail = function (page, reason, message) { refused.push({ page: page, reason: reason, message: message }); };
    try {
      if (!bytes || !bytes.length) throw K.fail('not-a-pdf', 'the file is empty');
      if (!Array.isArray(targets) || !targets.length) throw K.fail('no-targets', 'nothing was given to remove');
      var F = await new K.PdfFile(bytes).load(), pages = F.pages(), fontCache = {};
      var S = await ofPages(F, pages, targets, opts, fontCache);
      S.refused.forEach(function (r) { refused.push(r); });
      if (!refused.length) {
        var ov = {}, nsp = 0;
        for (var p of Object.keys(S.splices).map(Number)) {
          var P = S.splices[p].P, byStream = {};
          S.splices[p].sp.forEach(function (sp) { (byStream[sp.si] = byStream[sp.si] || []).push(sp); });
          for (var si of Object.keys(byStream).map(Number)) {
            var st = P.streams[si], parts = [], pos = 0; byStream[si].sort(function (a, c) { return a.s - c.s; }).forEach(function (sp) { parts.push(st.bytes.subarray(pos, sp.s), K.bytesOf(sp.text)); pos = sp.e; nsp++; });
            parts.push(st.bytes.subarray(pos)); var data = K.concat(parts); if (st.flate) data = await K.deflate(data);
            /*MUT-BOXONLY*/ ov[st.obj.num] = { val: { dict: Object.assign({}, st.obj.val.dict, { Length: data.length }) }, data: data };   // a direct /Length: an indirect one would stay reachable as an object of its own
          }
        }
        var needles = S.needles.slice(); if (!needles.length) needles = []; var scope = S.totalStr ? 'all' : 'meta';
        // the text under a rectangle also names what to scrub from metadata: the text of every run it removed from, read back from the input
        var rectNeedles = await rectTexts(F, pages, targets, fontCache); rectNeedles.forEach(function (t) { if (squash(t).length >= 4) needles.push(t); });
        var keepH = !!opts.keepHistory; /*MUT-HISTORY*/
        var W = await writeClean(F, { drop: keepH ? [] : ['history'], dropEditorFiles: !keepH, ov: ov, annotKill: S.annotKill, needles: needles });
        var cleanBytes = await assemble(F, W, true);
        // the marker: ONE content stream per page that filled a box (after the removal; never what hides anything)
        var final = cleanBytes, mk = [];
        if (opts.marker !== false) {
          var jobs = Object.keys(S.markers).map(Number).map(function (p) { return { page: p, build: function (ctx) { var c = '', bx = []; S.markers[p].forEach(function (m) { var b = m.box, x0 = b[0] + ctx.x0 - 0.5, y0 = ctx.ymax - b[3] - 0.5, w = b[2] - b[0] + 1, h = b[3] - b[1] + 1; c += '0 g ' + num(x0) + ' ' + num(y0) + ' ' + num(w) + ' ' + num(h) + ' re f\n'; bx.push(b); }); return { content: c, boxes: bx }; } }; });
          var ap = await PW.appendToPages(cleanBytes, jobs); if (!ap.ok) { ap.refused.forEach(function (r) { fail(r.page, r.reason, r.message); }); } else { final = ap.bytes; mk = ap.pages; }
        }
        if (!refused.length) {
          var strPages = []; targets.forEach(function (t) { if (t && typeof t.text === 'string') (Array.isArray(t.pages) && t.pages.length ? t.pages.map(Number) : pages.map(function (x, i) { return i + 1; })).forEach(function (p) { if (strPages.indexOf(p) < 0) strPages.push(p); }); });
          var rs = await residue(final, needles.filter(function (n) { return squash(n).length >= 4; }), scope, strPages);
          if (/*MUT-RESIDUE*/ rs.found.length) { fail(null, 'still-in-file', 'the removed text is still in the file: ' + rs.found.slice(0, 5).map(function (f) { return f.object != null ? 'object ' + f.object + ' (' + f.kind + ')' : f.kind + ' of page ' + f.page; }).join('; ') + (rs.found.some(function (f) { return f.kind === 'EmbeddedFile'; }) ? '. An attached file holds it: remove the attached files first (What is inside this file), then redact again' : rs.found.some(function (f) { return f.kind === 'XObject'; }) ? '. A form object that the page paints holds it as text: text inside forms is not reached in this slice' : '')); refused[refused.length - 1].where = rs.found.slice(0, 20); }
          else if (rs.pages !== pages.length) fail(null, 'damaged', 'the clean copy has ' + rs.pages + ' page(s), the file had ' + pages.length);
          else {
            var live = Object.keys(F.xref).filter(function (k) { return F.xref[k].use && Number(k) > 0; }).length, written = Object.keys(W.nodes).length;
            var items = Object.keys(S.removed).reduce(function (n, p) { return n + S.removed[p].items; }, 0), plist = Object.keys(S.removed).map(Number).sort(function (a, c) { return a - c; });
            res = { ok: true, refused: [], bytes: final, items: items, pages: plist, removed: plist.map(function (p) { return S.removed[p]; }), notReached: S.notReached, cleaned: Object.assign({}, W.cleaned, { objectsLive: live, objectsWritten: written }), marker: mk.length, scope: scope,
              note: 'redacted ' + items + ' item' + (items === 1 ? '' : 's') + ' on page' + (plist.length === 1 ? ' ' : 's ') + plist.join(', ') };
          }
        }
      }
    } catch (e) { fail(null, e && e.named ? e.named : 'damaged', (e && e.message) || String(e)); }
    var ok = !refused.length && !!res; if (!ok) { out = bytes; res = null; } else out = res.bytes;
    refused.forEach(function (r) { log('§RDX-REFUSED page=' + r.page + ' reason=' + r.reason + ' message="' + r.message + '"'); });
    log('§RDX-WRITE ok=' + ok + ' targets=' + (Array.isArray(targets) ? targets.length : 0) + (res ? ' items=' + res.items + ' pages=' + res.pages.join(',') + ' glyphs=' + res.removed.reduce(function (n, r) { return n + r.glyphs; }, 0) + ' marker=' + res.marker + ' scope=' + res.scope + ' cleaned=' + JSON.stringify(res.cleaned) + ' notReached=' + res.notReached.length : ' refused=' + refused.length) + ' bytesIn=' + (bytes ? bytes.length : 0) + ' bytesOut=' + out.length + ' ms=' + (Date.now() - t0));
    return ok ? res : { ok: false, bytes: bytes, items: 0, pages: [], removed: [], notReached: [], cleaned: {}, refused: refused, note: null };
  }
  async function rectTexts(F, pages, targets, fontCache) {   // the text each rectangle covers (read from the INPUT's runs, kept in memory for this call only)
    var out = [];
    for (var t of targets) {
      if (!t || typeof t.text === 'string' || !Array.isArray(t.box)) continue; var p = Number(t.page), P = await K.pageOf(F, pages, p, fontCache); if (P.lock) continue;
      P.runs.forEach(function (r) { if (!(r.n > 0) || !r.flat || !r.known || r.carry || !r.size || !r.Th || !overlaps(runBox(r), t.box)) return; var s = ''; glyphsOf(r).forEach(function (g) { if (PW.inBox((g.x0 + g.x1) / 2, r.y, t.box)) s += g.ch; }); if (s.trim()) out.push(s.trim()); });
    }
    return out;
  }
  // what a target would remove, nothing kept: the SAME pipeline as redact() (so every refusal, the still-in-file check included, is known before the button is pressed)
  async function find(bytes, targets, opts) {
    try {
      var r = await redact(bytes, targets, { marker: false, allowPictures: false }), only = !r.ok && r.refused.length > 0 && r.refused.every(function (x) { return x.reason === 'picture-under-box'; }), refused = r.refused, rr = r;
      if (only) { rr = await redact(bytes, targets, { marker: false, allowPictures: true }); }   // a picture under a box is a choice (text only), the rest of the pipeline is judged as if it were made
      var out = rr.ok ? { ok: !only, items: rr.items, found: rr.removed, refused: only ? refused : [], notReached: rr.notReached } : { ok: false, items: 0, found: [], refused: rr.refused, notReached: [] };
      log('§RDX-FIND ok=' + out.ok + ' items=' + out.items + ' pages=' + out.found.map(function (f) { return f.page; }).join(',') + ' refused=' + out.refused.map(function (x) { return x.reason; }).join(',')); return out;
    } catch (e) { return { ok: false, items: 0, found: [], refused: [{ page: null, reason: e && e.named ? e.named : 'damaged', message: (e && e.message) || String(e) }], notReached: [] }; }
  }
  async function clean(bytes, opts) {
    opts = opts || {}; var t0 = Date.now(), refused = [], res = null, out = bytes;
    try {
      if (!bytes || !bytes.length) throw K.fail('not-a-pdf', 'the file is empty');
      var F = await new K.PdfFile(bytes).load(), n0 = F.pages().length, W = await writeClean(F, { drop: opts.drop || [], dropEditorFiles: false, needles: [] }), b = await assemble(F, W, (opts.drop || []).indexOf('id') >= 0);
      var G = await new K.PdfFile(b).load(); if (G.pages().length !== n0) throw K.fail('damaged', 'the clean copy has ' + G.pages().length + ' page(s), the file had ' + n0);
      /*MUT-REVKEPT*/
      var live = Object.keys(F.xref).filter(function (k) { return F.xref[k].use && Number(k) > 0; }).length;
      res = { ok: true, bytes: b, cleaned: Object.assign({}, W.cleaned, { objectsLive: live, objectsWritten: Object.keys(W.nodes).length }), refused: [] }; out = b;
    } catch (e) { refused.push({ page: null, reason: e && e.named ? e.named : 'damaged', message: (e && e.message) || String(e) }); }
    refused.forEach(function (r) { log('§RDX-REFUSED page=null reason=' + r.reason + ' message="' + r.message + '"'); });
    log('§RDX-CLEAN ok=' + !refused.length + ' drop=' + (opts.drop || []).join(',') + (res ? ' cleaned=' + JSON.stringify(res.cleaned) : ' refused=' + refused.length) + ' bytesIn=' + (bytes ? bytes.length : 0) + ' bytesOut=' + out.length + ' ms=' + (Date.now() - t0));
    return res || { ok: false, bytes: bytes, cleaned: {}, refused: refused };
  }
  return { redact: redact, find: find, clean: clean, glyphsOf: glyphsOf };
});
