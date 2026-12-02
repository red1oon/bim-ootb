// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// add_text.js - ADD NEW TEXT anywhere on any page of a PDF (a text box like a word processor): real PDF text, a standard font, ONE new content stream appended to the page.
// Implementing bim-compiler prompts/PDF_EDITING_BASICS.md E2 (R1-R11) - Witness: W-ADD-TEXT (pdf/tests/witness_add_text.js).
//   addText(bytes, items) -> Promise<{ ok, bytes, added:[{ page, x, y, lines, box, font, size, color, resource, stream }], refused:[{ page, reason, message }] }>
//   item = { page, x, y, text, font?, size?, color? }: x, y = the LEFT END OF THE FIRST LINE'S BASELINE in page points, y down, from the top-left of the CropBox (else MediaBox), as the engine maps every run (listRuns).
//   ALL OR NOTHING: one refusal -> ok:false and `bytes` is the input, unchanged. Every refusal is named (reason) and said in words (message).
//   The engine part (append a content stream, close the page's graphics state, add the font) is PdfWrite.appendToPages: the ONE owner; this file is the text: encoding, metrics, layout, refusals.
//   Standard fonts, WinAnsi only (no subset problem): a character they cannot show is REFUSED, never dropped or garbled.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./pdf_write.js')); else root.PdfAddText = factory(root.PdfWrite); })(typeof self !== 'undefined' ? self : this, function (PW) {
  'use strict';
  var K = PW.kit, ASC = 0.8, DESC = 0.2, LEAD = 1.2;   // ASC/DESC = the edit layer's own box (edit_layer.js); LEAD = the line leading, x the size (a constant, E2.2 R2)
  var FONTS = ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique', 'Times-Roman', 'Times-Bold', 'Times-Italic', 'Times-BoldItalic', 'Courier', 'Courier-Bold', 'Courier-Oblique', 'Courier-BoldOblique'];
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  function hex(n) { var h = n.toString(16).toUpperCase(); return h.length < 4 ? ('0000' + h).slice(-4) : h; }   // U+0101, U+1F600
  function msg(reason, message) { return { reason: reason, message: message }; }
  var CODE = (function () { var m = {}; for (var c in PW.WIN) if (!(PW.WIN[c] in m)) m[PW.WIN[c]] = Number(c); return m; })();   // character -> WinAnsi code
  function baseOf(family, bold, italic) {   // the face for a family + Bold + Italic choice (the panel's three controls)
    if (family === 'Times') return bold && italic ? 'Times-BoldItalic' : bold ? 'Times-Bold' : italic ? 'Times-Italic' : 'Times-Roman';
    return family + (bold && italic ? '-BoldOblique' : bold ? '-Bold' : italic ? '-Oblique' : '');
  }
  function glyphs(text) {   // the characters of one line as WinAnsi codes; the ones that have none, listed
    var codes = [], miss = []; Array.from(text).forEach(function (ch) { var c = CODE[ch]; if (c == null) { if (miss.indexOf(ch) < 0) miss.push(ch); } else codes.push(c); }); return { codes: codes, miss: miss };
  }
  function widthOf(base, codes, size) { var f = K.stdFont(base), w = 0; codes.forEach(function (c) { w += (c in f.w ? f.w[c] : 0); }); return w / 1000 * size; }
  function literal(codes) { var s = '('; codes.forEach(function (c) { s += c === 40 || c === 41 || c === 92 ? '\\' + String.fromCharCode(c) : c < 32 || c > 126 ? '\\' + ('00' + c.toString(8)).slice(-3) : String.fromCharCode(c); }); return s + ')'; }   /*MUT-ESCAPE*/
  function rgb(hex) { var m = /^#([0-9a-fA-F]{6})$/.exec(String(hex)); if (!m) return null; return [0, 2, 4].map(function (i) { return parseInt(m[1].substr(i, 2), 16) / 255; }); }
  // one item checked and laid out, WITHOUT the file: its refusal (named) or its lines, metrics and box (page points, y down)
  function layout(it) {
    var page = Number(it && it.page), text = it && typeof it.text === 'string' ? it.text.replace(/\r\n?/g, '\n') : '', font = it && it.font != null ? it.font : 'Helvetica', size = it && it.size != null ? Number(it.size) : 12, color = it && it.color != null ? it.color : '#000000';
    var x = Number(it && it.x), y = Number(it && it.y);
    if (!(page >= 1) || page !== Math.floor(page)) return { refuse: msg('no-such-page', 'the page number is not a whole number from 1') };
    if (!/\S/.test(text)) return { refuse: msg('no-text', 'there is no text to add (nothing was typed)') };
    if (FONTS.indexOf(font) < 0) return { refuse: msg('bad-font', 'the font ' + font + ' is not one of the 12 standard faces (' + FONTS.join(', ') + ')') };
    if (!(size >= 4 && size <= 144)) return { refuse: msg('bad-size', 'the size must be from 4 to 144 points (' + it.size + ' was given)') };
    var col = rgb(color); if (!col) return { refuse: msg('bad-color', 'the colour must be written #rrggbb (' + color + ' was given)') };
    if (!isFinite(x) || !isFinite(y)) return { refuse: msg('outside-page', 'the place on the page is not a number') };
    var lines = text.split('\n'), enc = [], ctrl = [], miss = [];
    lines.forEach(function (ln) { Array.from(ln).forEach(function (ch) { if (/[\u0000-\u001f\u007f]/.test(ch) && ctrl.indexOf(ch) < 0) ctrl.push(ch); }); });
    if (ctrl.length) return { refuse: msg('control-character', 'the text holds a control character (' + ctrl.map(function (c) { return c === '\t' ? 'a tab' : 'U+' + hex(c.charCodeAt(0)); }).join(', ') + '): use spaces; a new line is Shift+Enter') };
    lines.forEach(function (ln) { var g = glyphs(ln); enc.push(g.codes); g.miss.forEach(function (c) { if (miss.indexOf(c) < 0) miss.push(c); }); });
    if (miss.length) {
      var shaped = miss.filter(function (c) { return K.SHAPED.test(c); });
      if (shaped.length) return { refuse: msg('script-not-supported', K.scriptOf(shaped.join('')) + ' text: its letters are shaped by the font and no standard PDF font has them') };
      return { refuse: msg('no-glyph', 'the standard fonts show Western European (WinAnsi) letters only; they have no glyph for ' + miss.slice(0, 8).map(function (c) { return '"' + c + '" (U+' + hex(c.codePointAt(0)) + ')'; }).join(', ') + (miss.length > 8 ? ' and ' + (miss.length - 8) + ' more' : '')) };
    }
    var ws = enc.map(function (c) { return widthOf(font, c, size); }), w = Math.max.apply(null, ws), lead = LEAD * size;
    return { page: page, x: x, y: y, font: font, size: size, color: color, col: col, lines: lines, enc: enc, widths: ws, lead: lead, box: [x, y - ASC * size, x + w, y + DESC * size + (lines.length - 1) * lead] };
  }
  function contentOf(L, ctx) {   // the operators of one item, in user space (y up); the page's origin is the CropBox/MediaBox corner
    var out = ['BT', '/' + ctx.font(L.font) + ' ' + K.fmt(L.size) + ' Tf', L.col.map(function (v) { return (Math.round(v * 10000) / 10000).toString(); }).join(' ') + ' rg', K.fmt(L.x + ctx.x0) + ' ' + K.fmt(/*MUT-Y*/ ctx.ymax - L.y) + ' Td'];
    if (L.lines.length > 1) out.push(K.fmt(L.lead) + ' TL');
    L.enc.forEach(function (c, i) { if (i) out.push('T*'); out.push(literal(c) + ' Tj'); });
    out.push('ET'); return out.join('\n') + '\n';
  }
  async function addText(bytes, items) {
    var refused = [], Ls = [];
    if (!Array.isArray(items) || !items.length) refused.push({ page: null, reason: 'no-text', message: 'nothing was given to add' });
    else items.forEach(function (it) { var L = layout(it); if (L.refuse) refused.push({ page: it && it.page, reason: L.refuse.reason, message: L.refuse.message }); else Ls.push(L); });
    if (refused.length) { refused.forEach(function (r) { log('§ADDTEXT-REFUSED page=' + r.page + ' reason=' + r.reason + ' message="' + r.message + '"'); }); log('§ADDTEXT ok=false items=' + (items ? items.length : 0) + ' refused=' + refused.length + ' bytesIn=' + (bytes ? bytes.length : 0)); return { ok: false, bytes: bytes, added: [], refused: refused }; }
    var jobs = Ls.map(function (L) {
      return { page: /*MUT-PAGE*/ L.page, build: function (ctx) {
        var b = L.box; if (b[0] < -0.01 || b[1] < -0.01 || b[2] > ctx.W + 0.01 || b[3] > ctx.H + 0.01 /*MUT-OUTSIDE*/) ctx.refuse('outside-page', 'the text would not lie inside the page (its box is ' + b.map(function (v) { return Math.round(v * 10) / 10; }).join(', ') + ' on a page ' + Math.round(ctx.W * 10) / 10 + ' x ' + Math.round(ctx.H * 10) / 10 + ' points): start it further in, or make it shorter');
        return { content: contentOf(L, ctx), boxes: [L.box] };
      } };
    });
    var r = await PW.appendToPages(bytes, jobs);
    var added = r.ok ? Ls.map(function (L) { var pi = r.pages.filter(function (p) { return p.page === L.page; })[0]; return { page: L.page, x: L.x, y: L.y, lines: L.lines, box: L.box, font: L.font, size: L.size, color: L.color, lead: L.lead, stream: pi ? pi.stream : null }; }) : [];
    log('§ADDTEXT ok=' + r.ok + ' items=' + Ls.length + ' pages=' + (r.ok ? r.pages.map(function (p) { return p.page; }).join(',') : '') + ' bytesIn=' + bytes.length + ' bytesOut=' + r.bytes.length + (r.ok ? added.map(function (a) { return ' p' + a.page + ':"' + a.lines.join('|') + '" ' + a.font + ' ' + a.size + 'pt ' + a.color + ' at ' + (Math.round(a.x * 100) / 100) + ',' + (Math.round(a.y * 100) / 100); }).join('') : ' reason=' + (r.refused[0] && r.refused[0].reason)));
    return { ok: r.ok, bytes: r.bytes, added: added, refused: r.refused };
  }
  return { addText: addText, layout: layout, FONTS: FONTS, baseOf: baseOf, ASC: ASC, DESC: DESC, LEAD: LEAD, widthOf: widthOf };
});
