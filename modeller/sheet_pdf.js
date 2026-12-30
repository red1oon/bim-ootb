/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// ⚠ DO NOT REMOVE — the sheet as a VECTOR PDF (prompts/SPEC_SHEETS.md §5, witness W-SHEET-GRADE P1-P6). Read the log after every run (§SHEET_PDF).
// Pure: the composed sheet (modeller/sheet_compose.js, paper mm, y up) -> PDF bytes through the ONE PDF writer, common/pdfwriter (PDFKit, injected, never
// copied or edited). Page = the ISO paper in points (mm x 72 / 25.4), no margin; lines are stroked paths with the sheet's pen (width + dash, from
// SheetCompose.penOf), fills are fills, TEXT IS TEXT (Liberation Sans embedded, the ERP's font file) at a size whose capital height = the DXF text height.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.SheetPdf = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MM = 72 / 25.4, CAP = 1409 / 2048;   // Liberation Sans: capHeight 1409 of 2048 units per em (the font's OS/2 table), so size = h / CAP gives capitals h mm high
  const INK = '#000000', AMBER = '#b45309', POCHE = '#8c8c8c';   // print colours: black ink; a yellow (not stated) title-block value in dark amber so it stays legible on white; the cut-wall fill grey
  // render(sheet, {PDFDocument, font: Uint8Array, penOf(d) -> {w: mm, dash: [mm..] | null}, date: Date, title}) -> Promise<Uint8Array>
  function render(sheet, o) {
    const W = sheet.mm[0], H = sheet.mm[1], X = x => x * MM, Y = y => (H - y) * MM;
    const doc = new o.PDFDocument({ size: [W * MM, H * MM], margin: 0, autoFirstPage: true, compress: true,
      info: { Title: o.title || 'Sheet', Creator: 'BIM OOTB Modeller (SPEC_SHEETS)', Producer: 'PDFKit (common/pdfwriter)', CreationDate: o.date || new Date(0), ModDate: o.date || new Date(0) } });
    const chunks = [], done = new Promise((res, rej) => { doc.on('data', c => chunks.push(c)); doc.on('end', () => res(concat(chunks))); doc.on('error', rej); });
    doc.registerFont('LS', o.font); doc.font('LS');
    const st = { paths: 0, texts: 0, fills: 0 };
    const stroke = d => { const p = o.penOf(d); doc.lineWidth(p.w * MM).strokeColor(INK).lineCap('butt').lineJoin('miter'); if (p.dash) doc.dash(p.dash[0] * MM, { space: (p.dash[1] || p.dash[0]) * MM }); else doc.undash(); return p; };
    sheet.list.forEach(d => {
      if (d.k === 'line') { stroke(d); if (Array.isArray(o.penOf(d).dash) && o.penOf(d).dash.length > 2) dashN(doc, o.penOf(d).dash); doc.moveTo(X(d.a[0]), Y(d.a[1])).lineTo(X(d.b[0]), Y(d.b[1])).stroke(); st.paths++; }
      else if (d.k === 'poly') { const p = stroke(d); if (p.dash && p.dash.length > 2) dashN(doc, p.dash); d.pts.forEach((q, i) => i ? doc.lineTo(X(q[0]), Y(q[1])) : doc.moveTo(X(q[0]), Y(q[1]))); if (d.closed) doc.closePath(); doc.stroke(); st.paths++; }
      else if (d.k === 'circle') { stroke(d); doc.circle(X(d.o[0]), Y(d.o[1]), d.r * MM).stroke(); st.paths++; }
      else if (d.k === 'arc') { stroke(d); const pt = a => [X(d.o[0] + d.r * Math.cos(a * Math.PI / 180)), Y(d.o[1] + d.r * Math.sin(a * Math.PI / 180))], a = pt(d.a0), z = pt(d.a1), sw = ((d.a1 - d.a0) % 360 + 360) % 360;
        doc.path('M ' + a[0] + ' ' + a[1] + ' A ' + d.r * MM + ' ' + d.r * MM + ' 0 ' + (sw > 180 ? 1 : 0) + ' 0 ' + z[0] + ' ' + z[1]).stroke(); st.paths++; }
      else if (d.k === 'fill') { doc.undash(); d.pts.forEach((q, i) => i ? doc.lineTo(X(q[0]), Y(q[1])) : doc.moveTo(X(q[0]), Y(q[1]))); doc.closePath().fill(d.layer === 'A-WALL-PATT' ? POCHE : INK); st.fills++; }
      else if (d.k === 'text' && String(d.s).trim()) {
        const size = d.h / CAP * MM, s = String(d.s); doc.fontSize(size); doc.fillColor(d.yellow ? AMBER : INK);
        const w = doc.widthOfString(s), px = X(d.p[0]), py = Y(d.p[1]), dx = d.mid ? -w / 2 : 0, dy = d.mid ? d.h * MM / 2 : 0;   // MIDDLE_CENTER: the capitals' middle on the point
        doc.save(); if (d.rot) doc.rotate(-d.rot, { origin: [px, py] });
        doc.text(s, px + dx, py + dy, { lineBreak: false, baseline: 'alphabetic' }); doc.restore(); st.texts++;
      }
    });
    doc.end();
    return done.then(bytes => { (o.log || (() => {}))(`§SHEET_PDF bytes=${bytes.length} paths=${st.paths} fills=${st.fills} texts=${st.texts} fonts=1 page_pt=${(W * MM).toFixed(2)}x${(H * MM).toFixed(2)}`); return bytes; });
  }
  // a dash pattern of more than one on/off pair (CENTER: long, gap, dot, gap): PDFKit's dash() takes one pair, so the PDF dash array is set directly
  function dashN(doc, pat) { doc.addContent('[' + pat.map(v => (v * MM).toFixed(4)).join(' ') + '] 0 d'); }
  function concat(chunks) { let n = 0; chunks.forEach(c => { n += c.length; }); const u = new Uint8Array(n); let o = 0; chunks.forEach(c => { u.set(c, o); o += c.length; }); return u; }
  return { render, MM, CAP };
});
