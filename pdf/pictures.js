// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// pictures.js - adjust an EXISTING picture of a PDF page where it stands: move, resize (proportions kept), rotate, flip, crop, replace, delete, by rewriting the placement
//   (the six numbers of the `cm` before the `Do`) IN PLACE in the page's content stream with the in-house writer (pdf_write.js: tokenizer, file reader, full rewrite). Nothing else is touched.
// Implementing bim-compiler prompts/PDF_EDITING_BASICS.md E3a (spec 2026-12-02) - Witness: W-PICTURES-A (pdf/tests/witness_pictures_a.js).
// list(bytes, page) -> [{ id, name, objNum, box:[x0,y0,x1,y1], crop:[..]|null, visible:[..], m:[6], px:[w,h], lock:null|reason, why }]  .pageLock .inline .forms .page
//   ONE owner of "which pictures can be adjusted" (R2) and the reason for every one that cannot: the page's layer offers exactly the ones this does not lock, rewrite() refuses the same.
// rewrite(bytes, edits) -> Promise<{ ok, bytes, changes, refused }>   ALL OR NOTHING; edit = { page, pic: <image object number>, op: 'move'|'resize'|'rotate'|'flip'|'crop'|'uncrop'|'delete'|'replace', ... }
//   page points, y DOWN (as every run box of E1). move {dx,dy} · resize {sx,sy?,anchor:'tl'|'tr'|'bl'|'br'|'center'} (sy absent = proportions kept) · rotate {deg} · flip {axis:'h'|'v'} · crop {rect} · uncrop · delete · replace {image: PNG/JPEG bytes}
// rewrite also does `insert` (E3b): { page, op:'insert', image, rect:[x0,y0,x1,y1], seeThrough?: T }  seeThrough(rgb, n, T, existingAlpha) = the E3b R3 rule
// decodeImage(bytes) -> { ok, kind, width, height, ... } | { ok:false, reason, message }   the PNG / JPEG a user picks, as a PDF image object (replace here; insert is E3b)
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./pdf_write.js')); else root.PdfPictures = factory(root.PdfWrite); })(typeof self !== 'undefined' ? self : this, function (PW) {
  'use strict';
  var K = PW.kit, Lex = K.Lex, readVal = K.readVal, mul = K.mul, fmt = K.fmt, concat = K.concat, bytesOf = K.bytesOf, ser = K.ser, WS = K.WS, log = K.log, I = [1, 0, 0, 1, 0, 0];
  var FULL_PAGE = 0.85, EPS = 1e-9;
  function inv(m) { var d = m[0] * m[3] - m[1] * m[2]; if (!isFinite(d) || Math.abs(d) < 1e-12) return null; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; }
  function pt(m, x, y) { return [x * m[0] + y * m[2] + m[4], x * m[1] + y * m[3] + m[5]]; }
  function bbox(m) { var q = [pt(m, 0, 0), pt(m, 1, 0), pt(m, 1, 1), pt(m, 0, 1)], xs = q.map(function (p) { return p[0]; }), ys = q.map(function (p) { return p[1]; }); return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)]; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function rect2(b) { return b ? b.map(r2).join(',') : 'none'; }
  function name(v) { return v && v.name != null ? v.name : null; }

  // ── the content stream: every `Do` of an image with the numbers its placement needs ──
  // st = the operands since the last operator, with the byte range of each; the block (q..Q) that holds the Do is the unit that may be rewritten
  function scan(streams, xo, pageUp) {
    var out = { cands: [], inline: [], forms: 0, other: 0 }, root = { ctmIn: I, cms: [], paints: 0, cands: [], crop: null, root: true }, stack = [root], gs = [], g = { ctm: I, foreign: 0 }, path = fresh();
    function fresh() { return { rects: [], other: false, clip: false, reS: -1, si: -1 }; }
    function paint() { stack.forEach(function (f) { f.paints++; }); }
    function done(f) { f.cands.forEach(function (c) { c.paints = f.paints; out.cands.push(c); }); }
    function endPath(t, si) {
      if (path.clip) {
        var top = stack[stack.length - 1], c = g.ctm, one = path.rects.length === 1 && !path.other && Math.abs(c[1]) < EPS && Math.abs(c[2]) < EPS;
        if (one) {
          var r = path.rects[0], xa = r[0] * c[0] + c[4], xb = (r[0] + r[2]) * c[0] + c[4], ya = r[1] * c[3] + c[5], yb = (r[1] + r[3]) * c[3] + c[5], up = [Math.min(xa, xb), Math.min(ya, yb), Math.max(xa, xb), Math.max(ya, yb)];
          if (up[0] <= pageUp[0] + 0.5 && up[1] <= pageUp[1] + 0.5 && up[2] >= pageUp[2] - 0.5 && up[3] >= pageUp[3] - 0.5) { /* a clip that covers the whole page hides nothing */ }
          else if (!top.root && !top.cms.length && !top.crop && path.reS >= 0 && path.si === si) top.crop = { s: path.reS, e: t.e, si: si, local: r.slice(), up: up };   // the first clip of its block, before any cm: what this editor writes for a crop (and what other producers write)
          else g.foreign++;
        } else g.foreign++;
      }
      path = fresh();
    }
    streams.forEach(function (bytes, si) {
      var lx = new Lex(bytes, 0), t, st = [], ends = [], s0 = -1;
      while ((t = lx.next())) {
        if (t.t !== 'kw') { if (s0 < 0) s0 = t.s; st.push(readVal(lx, false, t)); ends.push(lx.pos); continue; }
        var a = st, n = a.length, s = s0 < 0 ? t.s : s0, top = stack[stack.length - 1];
        switch (t.v) {
          case 'q': gs.push(g); g = Object.assign({}, g); stack.push({ ctmIn: g.ctm, cms: [], paints: 0, cands: [], crop: null, root: false }); break;
          case 'Q': if (stack.length > 1) { done(stack.pop()); g = gs.pop(); } break;
          case 'cm': if (n >= 6) { g.ctm = mul(a.slice(-6), g.ctm); top.cms.push({ vals: a.slice(-6), odd: n !== 6, s: s, e: t.e, si: si }); } break;
          case 're': if (n >= 4) { if (!path.rects.length) { path.reS = s; path.si = si; } path.rects.push(a.slice(-4)); } break;
          case 'm': case 'l': case 'c': case 'v': case 'y': case 'h': path.other = true; break;
          case 'W': case 'W*': path.clip = true; break;
          case 'n': endPath(t, si); break;
          case 'f': case 'F': case 'f*': case 'S': case 's': case 'B': case 'B*': case 'b': case 'b*': paint(); endPath(t, si); break;
          case 'sh': case 'Tj': case 'TJ': case '\'': case '"': paint(); break;
          case 'Do': {
            var nm = name(a[n - 1]), x = nm != null ? xo(nm) : null;
            if (!x) out.other++; else if (x.sub !== 'Image') out.forms++;
            else { top.cands.push({ name: nm, ref: x.ref, dict: x.dict, frame: top, ncm: top.cms.length, cms: top.cms.slice(), cm: top.cms[0] || null, ctm: g.ctm, ctmIn: top.ctmIn, nameS: s, nameE: ends[n - 1], doE: t.e, si: si, foreign: g.foreign, crop: top.crop, root: top.root }); }
            paint(); break;
          }
          case 'BI': {
            var u; while ((u = lx.next()) && !(u.t === 'kw' && u.v === 'ID')) { /* the inline image's dictionary */ }
            var p = lx.pos; while (p < bytes.length && !(WS[bytes[p]] && bytes[p + 1] === 69 && bytes[p + 2] === 73 && (p + 3 >= bytes.length || WS[bytes[p + 3]]))) p++; lx.pos = Math.min(bytes.length, p + 3);
            out.inline.push({ ctm: g.ctm }); paint(); break;
          }
          default: break;
        }
        st = []; ends = []; s0 = -1;
      }
    });
    out.end = { ctm: g.ctm, depth: stack.length - 1, foreign: g.foreign };   // what the page's content leaves in force at its end (E3b: an inserted picture is appended there)
    while (stack.length > 1) done(stack.pop());
    done(root);
    return out;
  }

  // ── one page, as the picture engine sees it ──
  async function pageFacts(F, pages, p) {
    var P = await K.pageOf(F, pages, p, {}, true), pg = P.pg;
    if (P.lock) return { P: P, lock: P.lock };
    var vb = (F.res(pg.inh.CropBox) || F.res(pg.inh.MediaBox) || []).map(function (v) { return F.res(v); }), minX = Math.min(vb[0], vb[2]), maxY = Math.max(vb[1], vb[3]), minY = Math.min(vb[1], vb[3]), maxX = Math.max(vb[0], vb[2]);
    var rs = F.res(pg.inh.Resources), xd = rs && rs.dict ? F.res(rs.dict.XObject) : null;
    var xo = function (nm) {
      var v = xd && xd.dict ? xd.dict[nm] : null; if (!v || v.ref == null) return null; var o = F.obj(v.ref); if (!o || !o.stream || !o.val || !o.val.dict) return null;
      var sub = name(F.res(o.val.dict.Subtype)); return { ref: v.ref, sub: sub, dict: o.val.dict };
    };
    return { P: P, lock: null, vb: vb, Pm: [1, 0, 0, -1, -minX, maxY], Pinv: [1, 0, 0, -1, minX, maxY], pageUp: [minX, minY, maxX, maxY], W: maxX - minX, H: maxY - minY, xo: xo, xnames: xd && xd.dict ? Object.keys(xd.dict) : [] };
  }
  // does another page also draw this image object? (the XObject dictionaries are compared first; only a page that lists the same object has its content read)
  async function otherPagesDraw(F, pages, p, ref) {
    var n = 0;
    for (var j = 0; j < pages.length; j++) {
      if (j === p - 1) continue; var rs = F.res(pages[j].inh.Resources), xd = rs && rs.dict ? F.res(rs.dict.XObject) : null; if (!xd || !xd.dict) continue;
      var names = Object.keys(xd.dict).filter(function (k) { return xd.dict[k] && xd.dict[k].ref === ref; }); if (!names.length) continue;
      if (++n > 40) return true;   // a resource dictionary every page lists: not read page by page, taken as shared
      var P = await K.pageOf(F, pages, j + 1, {}, true), refs = P.lock ? F.contents(pages[j]) : null;
      if (P.lock) { if (!refs.length) continue; return true; }   // a page the writer cannot read here: cannot say it does not draw it
      for (var si = 0; si < P.streams.length; si++) { var lx = new Lex(P.streams[si].bytes, 0), t, prev = null; while ((t = lx.next())) { if (t.t === 'kw' && t.v === 'Do' && prev && names.indexOf(prev) >= 0) return true; prev = t.t === 'name' ? t.v : null; } }
    }
    return false;
  }

  async function listPage(F, pages, p, wantRaw) {
    var f = await pageFacts(F, pages, p), out = [];
    out.page = p; out.inline = 0; out.forms = 0; out.pageLock = f.lock; out.raw = null;
    if (f.lock) return out;
    var S = scan(f.P.streams.map(function (s) { return s.bytes; }), f.xo, f.pageUp); out.inline = S.inline.length; out.forms = S.forms; out.facts = f; out.scan = S;
    out.inlineBoxes = S.inline.map(function (i) { return bbox(mul(i.ctm, f.Pm)); });
    var byRef = {}; S.cands.forEach(function (c) { byRef[c.ref] = (byRef[c.ref] || 0) + 1; });
    for (var c of S.cands) {
      var d = c.dict, M = mul(c.ctm, f.Pm), box = bbox(M), why = null, lock = null, lk = function (r, m) { if (!lock) { lock = r; why = m; } };
      var w = F.res(d.Width), h = F.res(d.Height);
      if ((d.SMask != null || d.Mask != null || F.res(d.ImageMask) === true) && !/^DoorImg\d+$/.test(c.name) /*MUT-DOORIMG*/) lk('masked-image', 'the picture has a mask or a soft mask (transparency): masks stay locked in this slice');   // E3b R6: a picture this editor wrote (DoorImg<n>) carries the mask this editor made
      if (byRef[c.ref] > 1) lk('used-twice', 'the same picture is drawn twice on this page: it stays locked in this slice');
      else if (!lock && await otherPagesDraw(F, pages, p, c.ref)) lk('shared-across-pages', 'the same picture is also drawn on another page: it stays locked in this slice');
      var area = Math.abs(M[0] * M[3] - M[1] * M[2]);
      if (area >= FULL_PAGE * f.W * f.H) lk('full-page-scan', 'the picture covers the whole page (a scan): moving it would only show blank paper');
      if (c.root || !c.ncm) lk('unplaced', 'the picture has no block of its own with a placement before it, so a change would move other things too');
      else if (c.cms.some(function (m) { return m.odd; })) lk('composite-placement', 'a matrix of the placement has more or fewer than six numbers');
      else if (c.cms.some(function (m) { return m.si !== c.si; })) lk('split-streams', 'the placement is split across two content streams');
      if (!lock && c.paints !== 1) lk('shared-block', 'the same block of the page also draws something else; moving the picture would move that too');
      if (!lock && c.foreign) lk('clipped-image', 'a clip path is in effect on the picture: moving it would cut or hide it');
      if (!lock && (!inv(c.ctmIn) || !inv(M) || !(area > 1e-6))) lk('degenerate', 'the placement matrix cannot be inverted');
      var crop = c.crop ? bboxRect(c.crop.up, f) : null, vis = crop ? [Math.max(box[0], crop[0]), Math.max(box[1], crop[1]), Math.min(box[2], crop[2]), Math.min(box[3], crop[3])] : box;
      out.push({ id: c.ref, name: c.name, objNum: c.ref, box: box.map(r2), crop: crop ? crop.map(r2) : null, visible: vis.map(r2), m: M.slice(), px: [w, h], lock: lock, why: why, _c: c });
    }
    return out;
  }
  function bboxRect(up, f) { return [up[0] - f.pageUp[0], f.pageUp[3] - up[3], up[2] - f.pageUp[0], f.pageUp[3] - up[1]]; }   // a rect in y-up user space -> page points, y down

  async function list(bytes, page) {
    var F = await new K.PdfFile(bytes).load(), pages = F.pages(); if (!pages[(page || 1) - 1]) throw K.fail('no-such-page', 'no page ' + page);
    var r = await listPage(F, pages, page || 1);
    var pub = r.map(function (x) { var o = Object.assign({}, x); delete o._c; return o; }); pub.page = r.page; pub.inline = r.inline; pub.forms = r.forms; pub.pageLock = r.pageLock; pub.inlineBoxes = r.inlineBoxes || [];
    return pub;
  }

  // ── the edits ──
  function T(dx, dy) { return [1, 0, 0, 1, dx, dy]; }
  function about(M, ax, ay, X) { return mul(M, mul(T(-ax, -ay), mul(X, T(ax, ay)))); }
  function stateOf(box, crop, image) { return 'box ' + rect2(box) + '; crop ' + rect2(crop) + '; image ' + image; }
  function isnum(v) { return typeof v === 'number' && isFinite(v); }

  async function rewrite(bytes, edits, opts) {
    opts = opts || {}; var t0 = Date.now(), refused = [], changes = [], out = bytes, F = null;
    var no = function (e, reason, message) { refused.push({ page: e && e.page, pic: e && e.pic, op: e && e.op, reason: reason, message: message }); };
    try {
      if (!bytes || !bytes.length) throw K.fail('not-a-pdf', 'the file is empty');
      if (!Array.isArray(edits) || !edits.length) throw K.fail('no-edits', 'no edit was given');
      F = await new K.PdfFile(bytes).load(); var pages = F.pages(), cache = {}, touched = {}, added = [], taken = {}, size = Number(F.trailer.Size) || 0, replaced = {};
      Object.keys(F.xref).forEach(function (n) { if (Number(n) >= size) size = Number(n) + 1; });
      var pagePatch = {}, blank = {};
      var mkImage = async function (dec) {   // one new image object (+ its soft mask object): the number of the image
        var objN = size++, dict = { Type: { name: 'XObject' }, Subtype: { name: 'Image' }, Width: dec.width, Height: dec.height, ColorSpace: dec.colorSpace, BitsPerComponent: dec.bpc };
        if (dec.smask) { var sm = size++; replaced[sm] = await imageObject(sm, { Type: { name: 'XObject' }, Subtype: { name: 'Image' }, Width: dec.width, Height: dec.height, ColorSpace: { name: 'DeviceGray' }, BitsPerComponent: 8 }, dec.smask, true); dict.SMask = { ref: sm, gen: 0 }; }
        if (dec.filter) dict.Filter = { name: dec.filter };
        replaced[objN] = await imageObject(objN, dict, dec.data, !dec.filter); return objN;
      };
      for (var e of edits) {
        var p = Number(e && e.page); if (!(p >= 1 && p <= pages.length)) { no(e, 'no-such-page', 'the file has ' + pages.length + ' page(s)'); continue; }
        var L = cache[p] || (cache[p] = await listPage(F, pages, p)); if (L.pageLock) { no(e, L.pageLock.reason, L.pageLock.message); continue; }
        if (e.op === 'insert') {   // E3b: a NEW picture, appended at the end of the page's content (drawn on top)
          var fp = L.facts, endS = L.scan.end, rc = e.rect;
          if (!Array.isArray(rc) || rc.length !== 4 || !rc.every(isnum)) { no(e, 'bad-edit', 'insert needs a rectangle [x0,y0,x1,y1]'); continue; }
          var rx0 = Math.min(rc[0], rc[2]), rx1 = Math.max(rc[0], rc[2]), ry0 = Math.min(rc[1], rc[3]), ry1 = Math.max(rc[1], rc[3]);
          if (rx1 - rx0 < 1 || ry1 - ry0 < 1) { no(e, 'bad-edit', 'the new picture would be narrower or lower than 1 pt'); continue; }
          if (rx1 <= 0 || ry1 <= 0 || rx0 >= fp.W || ry0 >= fp.H) { no(e, 'bad-edit', 'the rectangle is not on the page'); continue; }
          if ((endS.depth !== 0 || endS.foreign) /*MUT-BALANCED*/) { no(e, 'content-not-balanced', 'the page\'s content ends inside an unclosed block or a clip: a picture added at its end would land under it'); continue; }
          var decI = e.image && e.image.pixels ? e.image : { ok: false, reason: 'image-not-supported', message: 'no picture was given' }; if (!decI.ok) { no(e, decI.reason, decI.message); continue; }
          if (e.seeThrough != null) { decI = applySeeThrough(decI, e.seeThrough); if (!decI.ok) { no(e, decI.reason, decI.message); continue; } }
          var Cend = inv(endS.ctm); if (!Cend) { no(e, 'degenerate', 'the matrix left in force at the end of the page cannot be inverted'); continue; }
          var Mi = [rx1 - rx0, 0, 0, -(ry1 - ry0), rx0, ry1], locI = mul(mul(Mi, fp.Pinv), Cend); /*MUT-ENDMATRIX*/
          var keyI = freeName(fp, added, p), objI = await mkImage(decI), txt = '\nq ' + locI.map(fmt).join(' ') + ' cm /' + keyI + ' Do Q\n', Ss = fp.P.streams;
          if (Ss.length) { var SL = Ss[Ss.length - 1]; SL.splices.push({ s: SL.bytes.length, e: SL.bytes.length, text: txt }); touched[SL.obj.num] = SL; }
          else (blank[p] = blank[p] || { pg: fp.P.pg, text: '' }).text += txt;   // a page with no content at all gets a content stream of its own
          added.push({ pg: fp.P.pg, key: keyI, obj: objI, page: p });
          var boxI = [rx0, ry0, rx1, ry1].map(r2); changes.push({ page: p, pic: objI, op: 'insert', cell: 'A' + objI, id: objI, before: { box: null, crop: null }, after: { box: boxI, crop: null, image: objI }, oldText: 'absent', newText: stateOf(boxI, null, objI), kept: null });
          continue;
        }
        var pic = L.filter(function (x) { return x.id === e.pic; })[0]; if (!pic) { no(e, 'no-such-picture', 'page ' + p + ' draws no picture with the image object ' + e.pic); continue; }
        if (pic.lock) { no(e, pic.lock, pic.why); continue; }
        if (taken[p + ':' + pic.id]) { no(e, 'duplicate-edit', 'two edits name the same picture'); continue; }
        var c = pic._c, f = L.facts, M = pic.m, b = pic.box, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, M2 = null, cropUp = undefined, imgNew = null, bad = function (m) { no(e, 'bad-edit', m); };
        var op = e.op;
        if (op === 'move') { if (!isnum(e.dx) || !isnum(e.dy)) { bad('move needs numbers dx and dy'); continue; } M2 = mul(M, T(e.dx, e.dy)); }
        else if (op === 'resize') {
          var sx = e.sx, sy = e.sy == null ? e.sx : e.sy; /*MUT-RESIZEFREE*/
          if (!isnum(sx) || !isnum(sy) || sx < 0.01 || sx > 100 || sy < 0.01 || sy > 100) { bad('resize needs a factor between 0.01 and 100'); continue; }
          var an = e.anchor || 'tl', ax = an === 'center' ? cx : /r$/.test(an) ? b[2] : b[0], ay = an === 'center' ? cy : /^b/.test(an) ? b[3] : b[1];
          if (['tl', 'tr', 'bl', 'br', 'center'].indexOf(an) < 0) { bad('the anchor must be tl, tr, bl, br or center'); continue; }
          if (Math.abs(sx - sy) > 1e-9 && (Math.abs(M[1]) > 1e-9 || Math.abs(M[2]) > 1e-9)) { bad('a turned picture can only be resized keeping its proportions'); continue; }
          M2 = about(M, ax, ay, [sx, 0, 0, sy, 0, 0]);
        }
        else if (op === 'rotate') { if (!isnum(e.deg)) { bad('rotate needs an angle in degrees'); continue; } var rad = e.deg * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad); /*MUT-ROTREV*/ M2 = about(M, cx, cy, [cs, sn, -sn, cs, 0, 0]); }
        else if (op === 'flip') { if (e.axis !== 'h' && e.axis !== 'v') { bad('flip needs the axis h or v'); continue; } M2 = about(M, cx, cy, e.axis === 'h' ? [-1, 0, 0, 1, 0, 0] : [1, 0, 0, -1, 0, 0]); }
        else if (op === 'delete') { M2 = null; }
        else if (op === 'crop') {
          var rc = e.rect; if (!Array.isArray(rc) || rc.length !== 4 || !rc.every(isnum)) { bad('crop needs a rectangle [x0,y0,x1,y1]'); continue; }
          var cr = [Math.max(b[0], Math.min(rc[0], rc[2])), Math.max(b[1], Math.min(rc[1], rc[3])), Math.min(b[2], Math.max(rc[0], rc[2])), Math.min(b[3], Math.max(rc[1], rc[3]))];
          if (cr[2] - cr[0] < 1 || cr[3] - cr[1] < 1) { bad('the crop would leave less than 1 pt of the picture'); continue; }
          if (Math.abs(c.ctmIn[1]) > 1e-9 || Math.abs(c.ctmIn[2]) > 1e-9) { no(e, 'crop-needs-upright-frame', 'the block around the picture is turned or skewed: a crop cannot be written there'); continue; }
          M2 = M; cropUp = cr;
        }
        else if (op === 'uncrop') { if (!c.crop) { bad('the picture has no crop to remove'); continue; } M2 = M; cropUp = null; }
        else if (op === 'replace') {
          var dec = e.image && e.image.pixels ? e.image : { ok: false, reason: 'image-not-supported', message: 'no picture was given' }; if (!dec.ok) { no(e, dec.reason, dec.message); continue; }
          imgNew = dec; var ow = Math.hypot(M[0], M[1]), oh = Math.hypot(M[2], M[3]), ro = ow / oh, rn = dec.width / dec.height, sw = 1, sh = 1, ox = 0, oy = 0; /*MUT-REPLSQ*/
          if (rn > ro) { sh = ro / rn; oy = (1 - sh) / 2; } else { sw = rn / ro; ox = (1 - sw) / 2; }
          M2 = mul([sw, 0, 0, sh, ox, oy], M);
        }
        else { bad('the operation "' + op + '" is not one of move, resize, rotate, flip, crop, uncrop, delete, replace'); continue; }
        // a crop already on the picture follows a move / resize / 90-degree turn / flip; any other turn cannot keep it a rectangle
        var curCrop = c.crop ? bboxRect(c.crop.up, f) : null, newCrop = curCrop;
        if (cropUp !== undefined) newCrop = cropUp;
        else if (op === 'replace' || op === 'delete') newCrop = null;
        else if (curCrop && M2) {
          var Rel = mul(inv(M), M2), z = function (v) { return Math.abs(v) < 1e-7; }, upright = (z(Rel[1]) && z(Rel[2])) || (z(Rel[0]) && z(Rel[3]));
          if (!upright) { no(e, 'crop-blocks-rotation', 'the picture is cropped: remove the crop (uncrop) before turning it by an angle that is not a multiple of 90'); continue; }
          var cs4 = [pt(Rel, curCrop[0], curCrop[1]), pt(Rel, curCrop[2], curCrop[3])]; newCrop = [Math.min(cs4[0][0], cs4[1][0]), Math.min(cs4[0][1], cs4[1][1]), Math.max(cs4[0][0], cs4[1][0]), Math.max(cs4[0][1], cs4[1][1])];
        }
        // the new text of the stream: the six numbers of the cm (converted back through the block's incoming matrix), the clip, the Do's name
        var S = f.P.streams[c.cm.si], sp = S.splices, cm = c.cm, Cin = inv(c.ctmIn), cmText = null;
        if (M2 && op !== 'crop' && op !== 'uncrop') { var up2 = mul(M2, f.Pinv), loc = mul(up2, Cin); if (!loc.every(isFinite)) { no(e, 'degenerate', 'the new placement is not a number'); continue; } cmText = loc.map(fmt).join(' ') + ' cm'; }
        var cropText = null;
        if (newCrop !== undefined && !sameRect(newCrop, curCrop)) {
          if (newCrop) {
            if (Math.abs(c.ctmIn[1]) > 1e-9 || Math.abs(c.ctmIn[2]) > 1e-9) { no(e, 'crop-needs-upright-frame', 'the block around the picture is turned or skewed: a crop cannot be written there'); continue; }
            var u0 = pt(f.Pinv, newCrop[0], newCrop[3]), u1 = pt(f.Pinv, newCrop[2], newCrop[1]), l0 = pt(Cin, u0[0], u0[1]), l1 = pt(Cin, u1[0], u1[1]);
            cropText = fmt(Math.min(l0[0], l1[0])) + ' ' + fmt(Math.min(l0[1], l1[1])) + ' ' + fmt(Math.abs(l1[0] - l0[0])) + ' ' + fmt(Math.abs(l1[1] - l0[1])) + ' re W n ';
          } else cropText = '';
        }
        // splices (s..e replaced by text)
        if (op === 'delete') sp.push({ s: cm.s, e: c.doE, text: '' });
        else {
          if (cropText != null) { if (c.crop) sp.push({ s: c.crop.s, e: c.crop.e, text: cropText }); else sp.push({ s: cm.s, e: cm.s, text: cropText }); }   // an earlier crop is replaced (or removed), a first one goes just before the cm
          if (op === 'replace') {
            var key = freeName(f, added, p), objN = await mkImage(imgNew);
            added.push({ pg: f.P.pg, key: key, obj: objN, page: p }); sp.push({ s: c.nameS, e: c.nameE, text: '/' + key }); c.newImage = objN;
          }
          if (cmText) c.cms.forEach(function (m, k) { sp.push({ s: m.s, e: m.e, text: k ? '1 0 0 1 0 0 cm' : cmText }); });   // several matrices in the block: the first becomes the whole placement, the others the identity (the tokens between them stay)
        }
        S.splices = sp; touched[S.obj.num] = S; taken[p + ':' + pic.id] = true;
        var afterBox = M2 && op !== 'crop' && op !== 'uncrop' ? bbox(M2).map(r2) : (op === 'delete' ? null : pic.box);
        changes.push({ page: p, pic: pic.id, op: op, cell: 'A' + pic.id, id: pic.id, before: { box: pic.box, crop: pic.crop }, after: { box: afterBox, crop: newCrop ? newCrop.map(r2) : null, image: op === 'delete' ? 'removed' : (c.newImage || pic.id) }, oldText: stateOf(pic.box, pic.crop, pic.id), newText: op === 'delete' ? stateOf(pic.box, pic.crop, 'removed') : stateOf(afterBox || pic.box, newCrop, c.newImage || pic.id), kept: op === 'delete' || op === 'replace' ? 'the old picture may stay unused inside the file' : op === 'crop' ? 'the cropped-out pixels are still inside the file' : null });
      }
      if (!refused.length) {
        Object.keys(blank).forEach(function (q) { var cn = size++, tb = bytesOf(blank[q].text); replaced[cn] = concat([bytesOf(cn + ' 0 obj\n' + ser({ dict: { Length: tb.length } }) + '\nstream\n'), tb, bytesOf('\nendstream\nendobj\n')]); pagePatch[blank[q].pg.num] = { Contents: { ref: cn, gen: 0 } }; });
        for (var num of Object.keys(touched)) {
          var St = touched[num], parts = [], pos = 0;
          St.splices.sort(function (x, y) { return x.s - y.s; }).forEach(function (s2) { parts.push(St.bytes.subarray(pos, s2.s), bytesOf(s2.text)); pos = s2.e; });
          parts.push(St.bytes.subarray(pos));
          var data = concat(parts), d2 = Object.assign({}, St.obj.val.dict); if (St.flate) data = await K.deflate(data); d2.Length = data.length;
          replaced[num] = concat([bytesOf(num + ' ' + St.obj.gen + ' obj\n' + ser({ dict: d2 }) + '\nstream\n'), data, bytesOf('\nendstream\nendobj\n')]);
        }
        // the new resource names go into the ONE object that holds each page's XObject dictionary (as a substituted font does, pdf_write.js)
        var byPg = []; added.forEach(function (A) { var x = byPg.filter(function (y) { return y.pg === A.pg; })[0]; if (!x) byPg.push(x = { pg: A.pg, add: [] }); x.add.push(A); });
        byPg.forEach(function (G) {
          var hn = G.pg.inh.ResFrom != null ? G.pg.inh.ResFrom : G.pg.num, hold = F.obj(hn); if (!hold || !hold.val || !hold.val.dict) throw K.fail('damaged', 'the page\'s resources are not in a dictionary');
          if (replaced[hn]) throw K.fail('shared-content', 'two edited pages share one resource dictionary: they cannot be changed in one go yet');
          var val = { dict: Object.assign({}, hold.val.dict) }, rv = val.dict.Resources, rd, xd, xdObj = null;
          if (rv && rv.ref != null) { var ro = F.obj(rv.ref); hold = ro; hn = ro.num; val = { dict: Object.assign({}, ro.val.dict) }; rd = val; }
          else { rd = { dict: Object.assign({}, (rv && rv.dict) || {}) }; val.dict.Resources = rd; if (pagePatch[hn]) { Object.assign(val.dict, pagePatch[hn]); delete pagePatch[hn]; } }
          var xv = rd.dict.XObject; if (xv && xv.ref != null) { xdObj = F.obj(xv.ref); xd = { dict: Object.assign({}, xdObj.val.dict) }; } else { xd = { dict: Object.assign({}, (xv && xv.dict) || {}) }; rd.dict.XObject = xd; }
          G.add.forEach(function (A) { xd.dict[A.key] = { ref: A.obj, gen: 0 }; });
          if (replaced[xdObj ? xdObj.num : hn]) throw K.fail('shared-content', 'two edited pages share one XObject dictionary: they cannot be changed in one go yet');
          if (xdObj) replaced[xdObj.num] = bytesOf(xdObj.num + ' ' + xdObj.gen + ' obj\n' + ser(xd) + '\nendobj\n'); else replaced[hn] = bytesOf(hn + ' ' + hold.gen + ' obj\n' + ser(val) + '\nendobj\n');
        });
        Object.keys(pagePatch).forEach(function (pn) { var po = F.obj(Number(pn)); if (!po || !po.val || !po.val.dict) throw K.fail('damaged', 'the page object cannot be read'); if (replaced[pn]) throw K.fail('shared-content', 'a page object would be written twice'); replaced[pn] = bytesOf(pn + ' ' + po.gen + ' obj\n' + ser({ dict: Object.assign({}, po.val.dict, pagePatch[pn]) }) + '\nendobj\n'); });   // a page that had no /Contents (the Resources are in another object)
        out = await F.build(replaced);
        // the last word: the rewritten file is read again and every edited picture must stand where the edit asked (offered == written)
        var chk = true; /*MUT-NOVERIFY*/
        if (chk) for (var ch of changes) {
          var re = await list(out, ch.page), np = re.filter(function (x) { return x.id === (ch.op === 'replace' ? ch.after.image : ch.pic); })[0];
          if (ch.op === 'delete') { if (np) throw K.fail('damaged', 'the picture is still drawn after its delete (not written)'); continue; }
          if (!np) throw K.fail('damaged', 'the edited picture cannot be found again in the rewritten page (not written)');
          var want = ch.after.box; if (ch.after.crop && (!np.crop || np.crop.some(function (v, i) { return Math.abs(v - ch.after.crop[i]) > 0.02; }))) throw K.fail('damaged', 'the clip of the rewritten picture is not the crop asked for (not written)'); if (np.box.some(function (v, i) { return Math.abs(v - want[i]) > 0.02; })) throw K.fail('damaged', 'the rewritten picture stands at ' + np.box.join(',') + ', not at ' + want.join(',') + ' (not written)');
        }
      }
    } catch (e) { var m = (e && e.message) || String(e); refused.push({ page: null, pic: null, op: null, reason: e && e.named ? e.named : 'damaged', message: m }); }
    var ok = !refused.length && changes.length > 0; if (!ok) { out = bytes; changes = []; }
    refused.forEach(function (r) { log('§PIC-REFUSED page=' + r.page + ' pic=' + r.pic + ' op=' + r.op + ' reason=' + r.reason + ' message="' + r.message + '"'); });
    log('§PIC-WRITE ok=' + ok + ' edits=' + (Array.isArray(edits) ? edits.length : 0) + ' applied=' + changes.length + ' refused=' + refused.length + ' bytesIn=' + (bytes ? bytes.length : 0) + ' bytesOut=' + out.length + ' ms=' + (Date.now() - t0) + (changes.length ? ' ' + changes.map(function (c) { return c.op + ':' + c.pic + ' ' + rect2(c.before.box) + '->' + rect2(c.after.box); }).join(',') : ''));
    changes.forEach(function (c) { if (c.kept) log('§PIC-NOTE op=' + c.op + ' pic=' + c.pic + ' kept="' + c.kept + '"'); });
    return { ok: ok, bytes: out, changes: changes, refused: refused };
  }
  function sameRect(a, b) { if (!a && !b) return true; if (!a || !b) return false; return a.every(function (v, i) { return Math.abs(v - b[i]) < 1e-6; }); }

  // a resource name nobody on the page uses yet (a second replace or insert on the same page must not take over the first one's name)
  function freeName(f, added, p) { var used = {}; (f.xnames || []).forEach(function (k) { used[k] = 1; }); added.forEach(function (a) { if (a.page === p) used[a.key] = 1; }); var k = 1; while (used['DoorImg' + k]) k++; return 'DoorImg' + k; }
  // ── the see-through rule (E3b R3): brightness Y = (299 R + 587 G + 114 B + 500) div 1000 (integers), cut-off T, alpha = round(255 x clamp((T - Y) / 32, 0, 1)) ──
  function luma(r, g, b) { return Math.floor((299 * r + 587 * g + 114 * b + 500) / 1000); }
  function alphaOf(Y, T) { var v = (T - Y) / 32; v = v < 0 ? 0 : v > 1 ? 1 : v; return Math.round(255 * v); }
  function seeThrough(rgb, n, T, existing) { var a = new Uint8Array(n); for (var i = 0; i < n; i++) { var v = alphaOf(luma(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]), T) /*MUT-RULE*/; a[i] = existing && existing[i] < v ? existing[i] : v; } return a; }
  function samp(u, rl, ch, bd, x, y, k) { if (bd === 8) return u[y * rl + x * ch + k]; if (bd === 16) return u[y * rl + (x * ch + k) * 2]; var per = 8 / bd, byte = u[y * rl + Math.floor((x * ch + k) / per)]; return (byte >> (8 - bd * (((x * ch + k) % per) + 1))) & ((1 << bd) - 1); }
  function toRGB8(d) {   // a decoded picture's pixels as 8-bit RGB (gray, RGB, indexed; 1..16 bits)
    var w = d.width, h = d.height, cs = d.colorSpace, idx = Array.isArray(cs), kind = idx ? 'idx' : cs && cs.name === 'DeviceGray' ? 'gray' : cs && cs.name === 'DeviceRGB' ? 'rgb' : null; if (!kind || !d.data) return null;
    var ch = kind === 'rgb' ? 3 : 1, bd = d.bpc, rl = Math.ceil(ch * bd * w / 8), out = new Uint8Array(w * h * 3), mx = (1 << Math.min(bd, 8)) - 1, pal = idx ? cs[3].str : null; if (d.data.length < rl * h) return null;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var o = (y * w + x) * 3;
      if (kind === 'rgb') { out[o] = samp(d.data, rl, 3, bd, x, y, 0); out[o + 1] = samp(d.data, rl, 3, bd, x, y, 1); out[o + 2] = samp(d.data, rl, 3, bd, x, y, 2); }
      else if (kind === 'gray') { var gv = Math.round(samp(d.data, rl, 1, bd, x, y, 0) * 255 / mx); out[o] = out[o + 1] = out[o + 2] = gv; }
      else { var ix = samp(d.data, rl, 1, bd, x, y, 0); out[o] = pal[ix * 3] || 0; out[o + 1] = pal[ix * 3 + 1] || 0; out[o + 2] = pal[ix * 3 + 2] || 0; } }
    return out;
  }
  // a decoded picture with the rule applied: RGB 8-bit colours exactly as they are, the alpha made by the rule (the smaller of it and the picture's own alpha)
  function applySeeThrough(d, T) {
    if (!(Number.isInteger(T) && T >= 50 && T <= 255)) return { ok: false, reason: 'bad-edit', message: 'the see-through cut-off must be a whole number from 50 to 255' };
    if (d.filter) return { ok: false, reason: 'image-not-supported', message: 'this picture is a JPEG file: its pixels must be read by the browser before the see-through rule can be applied' };
    var rgb = toRGB8(d); if (!rgb) return { ok: false, reason: 'image-not-supported', message: 'the picture\'s pixels cannot be read for the see-through rule' };
    return Object.assign({}, d, { colorSpace: { name: 'DeviceRGB' }, bpc: 8, data: rgb, smask: seeThrough(rgb, d.width * d.height, T, d.smask || null), filter: null });
  }
  // ── a PNG / JPEG a user picks, as a PDF image object ──
  async function imageObject(num, dict, data, deflateIt) {
    var body = deflateIt ? await K.deflate(data) : data, d = Object.assign({}, dict); if (deflateIt) d.Filter = { name: 'FlateDecode' }; d.Length = body.length;
    return concat([bytesOf(num + ' 0 obj\n' + ser({ dict: d }) + '\nstream\n'), body, bytesOf('\nendstream\nendobj\n')]);
  }
  function be32(u, i) { return ((u[i] << 24) | (u[i + 1] << 16) | (u[i + 2] << 8) | u[i + 3]) >>> 0; }
  function jpegOf(u) {
    var i = 2, w = 0, h = 0, nc = 0, adobe = false;
    while (i + 4 < u.length) {
      if (u[i] !== 0xFF) { i++; continue; } var m = u[i + 1]; if (m === 0xFF) { i++; continue; } if (m === 0xD8 || (m >= 0xD0 && m <= 0xD7) || m === 0x01) { i += 2; continue; }
      var len = (u[i + 2] << 8) | u[i + 3];
      if (m === 0xEE && len >= 12 && String.fromCharCode(u[i + 4], u[i + 5], u[i + 6], u[i + 7], u[i + 8]) === 'Adobe') adobe = true;
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) { h = (u[i + 5] << 8) | u[i + 6]; w = (u[i + 7] << 8) | u[i + 8]; nc = u[i + 9]; return { w: w, h: h, nc: nc, adobe: adobe, progressive: m === 0xC2, lossless: m === 0xC3 || m >= 0xC5 }; }
      i += 2 + len;
    }
    return null;
  }
  // returns { ok, kind, width, height, colorSpace, bpc, filter?, data, smask?, note }  or the named refusal; pure (no DOM): the page and a test both call it
  function decodeImage(u) {
    var no = function (reason, message) { return { ok: false, reason: reason, message: message }; };
    if (!u || !u.length) return no('image-not-supported', 'the picture file is empty');
    if (u[0] === 0xFF && u[1] === 0xD8) {
      var j = jpegOf(u); if (!j || !j.w || !j.h) return no('image-not-supported', 'this JPEG has no readable size');
      if (j.lossless || j.nc === 4) return no('image-not-supported', 'this JPEG is ' + (j.nc === 4 ? 'CMYK' : 'lossless') + ': only gray and colour (RGB) JPEG pictures can be placed');
      if (j.nc !== 1 && j.nc !== 3) return no('image-not-supported', 'this JPEG has ' + j.nc + ' colour channels');
      return { ok: true, kind: 'jpeg', width: j.w, height: j.h, colorSpace: { name: j.nc === 1 ? 'DeviceGray' : 'DeviceRGB' }, bpc: 8, filter: 'DCTDecode', data: u };
    }
    if (u.length > 33 && u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4E && u[3] === 0x47) {
      var i = 8, w = 0, h = 0, bd = 0, ct = 0, il = 0, plte = null, trns = null, idat = [];
      while (i + 8 <= u.length) {
        var len = be32(u, i), ty = String.fromCharCode(u[i + 4], u[i + 5], u[i + 6], u[i + 7]), d = u.subarray(i + 8, i + 8 + len);
        if (ty === 'IHDR') { w = be32(d, 0); h = be32(d, 4); bd = d[8]; ct = d[9]; il = d[12]; } else if (ty === 'PLTE') plte = d; else if (ty === 'tRNS') trns = d; else if (ty === 'IDAT') idat.push(d); else if (ty === 'IEND') break;
        i += 12 + len;
      }
      if (!w || !h || !idat.length) return no('image-not-supported', 'this PNG is damaged (no header or no data)');
      if (il) return no('image-not-supported', 'this PNG is interlaced: save it again without interlacing');
      if ([0, 2, 3, 4, 6].indexOf(ct) < 0 || [1, 2, 4, 8, 16].indexOf(bd) < 0) return no('image-not-supported', 'this PNG has a colour type or depth that cannot be placed');
      return { ok: true, kind: 'png', width: w, height: h, pending: { ct: ct, bd: bd, plte: plte, trns: trns, idat: concat(idat) } };
    }
    return no('image-not-supported', 'the file is not a PNG or a JPEG');
  }
  // the PNG's pixels (async: Flate) -> the PDF image: colour samples as they are, alpha (a PNG alpha channel or a tRNS) as a separate 8-bit soft mask
  async function finishPng(d) {
    var P = d.pending, ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[P.ct], raw = await K.inflate(P.idat), un = K.unpng(raw, ch, P.bd, d.width), w = d.width, h = d.height, n = w * h;
    if (un.length < Math.ceil(ch * P.bd * w / 8) * h) return { ok: false, reason: 'image-not-supported', message: 'this PNG is cut short' };
    var out = { ok: true, kind: 'png', width: w, height: h, bpc: P.bd }, rl = Math.ceil(ch * P.bd * w / 8);
    var sample = function (x, y, k) { if (P.bd === 8) return un[y * rl + x * ch + k]; if (P.bd === 16) return un[y * rl + (x * ch + k) * 2]; var bits = P.bd, per = 8 / bits, byte = un[y * rl + Math.floor((x * ch + k) / per)]; return (byte >> (8 - bits * (((x * ch + k) % per) + 1))) & ((1 << bits) - 1); };
    if (P.ct === 4 || P.ct === 6) {   // alpha channel: split
      var cc = P.ct === 4 ? 1 : 3, col = new Uint8Array(n * cc), al = new Uint8Array(n);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { for (var k = 0; k < cc; k++) col[(y * w + x) * cc + k] = sample(x, y, k); al[y * w + x] = sample(x, y, cc); }
      out.colorSpace = { name: cc === 1 ? 'DeviceGray' : 'DeviceRGB' }; out.bpc = 8; out.data = col; out.smask = al; return out;
    }
    var hasKey = !!P.trns && (P.ct === 3 || P.ct === 0 || P.ct === 2);
    if (P.ct === 3) {
      if (!P.plte) return { ok: false, reason: 'image-not-supported', message: 'this PNG has no palette' };
      var np = P.plte.length / 3; out.colorSpace = [{ name: 'Indexed' }, { name: 'DeviceRGB' }, np - 1, { str: Array.from(P.plte.subarray(0, np * 3)) }]; out.data = un;
      if (hasKey) { var al3 = new Uint8Array(n); for (var y3 = 0; y3 < h; y3++) for (var x3 = 0; x3 < w; x3++) { var ix = sample(x3, y3, 0); al3[y3 * w + x3] = ix < P.trns.length ? P.trns[ix] : 255; } out.smask = al3; }
      return out;
    }
    if (hasKey) {   // a colour key (gray or RGB): the pixels of that colour become see-through
      var key = P.ct === 0 ? [(P.trns[0] << 8) | P.trns[1]] : [(P.trns[0] << 8) | P.trns[1], (P.trns[2] << 8) | P.trns[3], (P.trns[4] << 8) | P.trns[5]], cc2 = ch, col2 = new Uint8Array(n * cc2), al2 = new Uint8Array(n);
      for (var y2 = 0; y2 < h; y2++) for (var x2 = 0; x2 < w; x2++) { var hit = true; for (var k2 = 0; k2 < cc2; k2++) { var raw16 = P.bd === 16 ? (un[y2 * rl + (x2 * cc2 + k2) * 2] << 8) | un[y2 * rl + (x2 * cc2 + k2) * 2 + 1] : sample(x2, y2, k2); if (raw16 !== key[k2]) hit = false; col2[(y2 * w + x2) * cc2 + k2] = P.bd === 16 ? un[y2 * rl + (x2 * cc2 + k2) * 2] : P.bd === 8 ? raw16 : raw16 * (255 / ((1 << P.bd) - 1)); } al2[y2 * w + x2] = hit ? 0 : 255; }
      out.colorSpace = { name: cc2 === 1 ? 'DeviceGray' : 'DeviceRGB' }; out.bpc = 8; out.data = col2; out.smask = al2; return out;
    }
    out.colorSpace = { name: ch === 1 ? 'DeviceGray' : 'DeviceRGB' }; out.data = un; return out;
  }
  async function decodeImageAsync(u) { var d = decodeImage(u); return d.ok && d.pending ? finishPng(d) : d; }

  // rewrite() takes a decoded image (the page decodes with decodeImageAsync); a raw file is decoded here when it is a JPEG (no Flate needed) - a PNG must come decoded
  var rewriteRaw = rewrite;
  async function rewriteWithImages(bytes, edits, opts) {
    var es = []; for (var e of (edits || [])) { if (e && (e.op === 'replace' || e.op === 'insert') && e.image && !e.image.pixels) { var d = await decodeImageAsync(e.image); es.push(Object.assign({}, e, { image: d.ok ? Object.assign({ pixels: true }, d) : { pixels: true, ok: false, reason: d.reason, message: d.message } })); } else es.push(e); }
    return rewriteRaw(bytes, es, opts);
  }
  function decodeImageSync(u) { return decodeImage(u); }
  return { list: list, rewrite: rewriteWithImages, decodeImage: decodeImageAsync, decodeHeader: decodeImageSync, stateOf: stateOf, seeThrough: seeThrough, luma: luma, alphaOf: alphaOf, toRGB8: toRGB8, applySeeThrough: applySeeThrough };
});
