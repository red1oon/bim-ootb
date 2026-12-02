// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// add_text_fixture.js - the MADE files of W-ADD-TEXT (bim-compiler prompts/PDF_EDITING_BASICS.md E2.3). No binary in git: every file is written here, byte for byte the same on every run.
//   plain(pages): a small hand-written classic-xref PDF: each page { contents: string | string[] | null (no /Contents at all), rotate?, box? } with a Helvetica /F1 in its resources.
//   It exists for the pages whose graphics state at the END of their content is unusual (unbalanced q, a top-level cm, a left-over text render mode, an open BT, a clip, no content at all): E2.1 defect (a).
//   Nothing here is a real person's or company's.
'use strict';
function plain(pages) {
  var objs = [], add = function (body) { objs.push(body); return objs.length; };   // object numbers are 1-based, in the order made
  var cat = add(''), pgs = add(''), font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'), kids = [];
  pages.forEach(function (p) {
    var ids = [], cs = p.contents == null ? [] : Array.isArray(p.contents) ? p.contents : [p.contents];
    cs.forEach(function (c) { ids.push(add('<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream')); });
    var box = p.box || [0, 0, 595, 842];
    kids.push(add('<< /Type /Page /Parent ' + pgs + ' 0 R /MediaBox [' + box.join(' ') + ']' + (p.rotate ? ' /Rotate ' + p.rotate : '') + ' /Resources << /Font << /F1 ' + font + ' 0 R >> >>' + (ids.length === 0 ? '' : ids.length === 1 ? ' /Contents ' + ids[0] + ' 0 R' : ' /Contents [' + ids.map(function (i) { return i + ' 0 R'; }).join(' ') + ']') + ' >>'));
  });
  objs[cat - 1] = '<< /Type /Catalog /Pages ' + pgs + ' 0 R >>'; objs[pgs - 1] = '<< /Type /Pages /Kids [' + kids.map(function (k) { return k + ' 0 R'; }).join(' ') + '] /Count ' + kids.length + ' >>';
  var out = '%PDF-1.4\n', off = [];
  objs.forEach(function (b, i) { off.push(out.length); out += (i + 1) + ' 0 obj\n' + b + '\nendobj\n'; });
  var x = out.length; out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(function (o) { return ('0000000000' + o).slice(-10) + ' 00000 n \n'; }).join('');
  out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + cat + ' 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
  return new Uint8Array(Buffer.from(out, 'latin1'));
}
var BASE = 'BT /F1 12 Tf 50 760 Td (BASE TEXT) Tj ET';
// the pages of AT5: [name, spec]
function statePages() {
  return [
    ['a-unbalanced-q-and-scale', { contents: 'q q 0.5 0 0 0.5 0 0 cm\n' + BASE + '\n' }],
    ['b-top-level-cm', { contents: '0.5 0 0 0.5 20 20 cm\n' + BASE + '\n' }],
    ['c-render-mode-3', { contents: 'BT /F1 12 Tf 3 Tr 50 760 Td (BASE TEXT) Tj ET\n' }],
    ['d-open-BT', { contents: 'BT /F1 12 Tf 50 760 Td (BASE TEXT) Tj\n' }],
    ['e-no-contents', { contents: null }],
    ['f-clip-200', { contents: '0 0 200 200 re W n\n' + BASE + '\n' }],
    ['g-two-streams-split-q', { contents: ['q 0.5 0 0 0.5 0 0 cm\n', BASE + '\n'] }],
    ['h-plain', { contents: BASE + '\n' }]
  ];
}
module.exports = { plain: plain, statePages: statePages, BASE: BASE };
