// Copyright (c) 2025-2026 Redhuan D. Oon  SPDX-License-Identifier: MIT
// organise_fixture.js - PDFs for W-PDF-ORGANISE made by a REAL tool (LibreOffice Writer's PDF export) at test time into a temp folder: no PDF binary is committed.
// Each page holds ONE unique token (ORG<set>-<nn>) so a page's identity is its text: poppler `pdftotext -f N -l N` says which source page sits at N.
//   make(dir, { set:'A', pages:6, landscape:false, links:true, outline:true, name:'a' }) -> { file, pages, tokens:['ORGA-01',...] } | null (no soffice)
//   A has a heading per page (LibreOffice exports them as the PDF's bookmarks = an outline) and a link on page 1 to page 4 (an internal link): the two things pdf-lib cannot carry.
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process');
function fodt(o) {
  var NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink"';
  var w = o.landscape ? '27.94cm' : '21cm', h = o.landscape ? '21.59cm' : '29.7cm', body = '';
  for (var i = 1; i <= o.pages; i++) {
    var tok = 'ORG' + o.set + '-' + ('0' + i).slice(-2), st = i === 1 ? '' : ' text:style-name="P1"';
    body += o.outline === false ? '<text:p' + st + '>Chapter ' + tok + '</text:p>' : '<text:h text:outline-level="1"' + st + '>Chapter ' + tok + '</text:h>';   // outline:false = no headings = no bookmarks in the PDF
    body += '<text:p>' + (o.links && i === 1 ? '<text:a xlink:type="simple" xlink:href="#TARGET4">jump to page four</text:a> ' : '') + (o.links && i === 4 ? '<text:bookmark text:name="TARGET4"/>' : '') + 'Body of ' + tok + ' sits on page ' + i + ' of set ' + o.set + '.</text:p>';
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n<office:document ' + NS + ' office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.text"><office:automatic-styles>' +
    '<style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="' + w + '" fo:page-height="' + h + '" fo:margin-top="2cm" fo:margin-bottom="2cm" fo:margin-left="2cm" fo:margin-right="2cm"/></style:page-layout>' +
    '<style:style style:name="P1" style:family="paragraph"><style:paragraph-properties fo:break-before="page"/></style:style></office:automatic-styles>' +
    '<office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles><office:body><office:text>' + body + '</office:text></office:body></office:document>\n';
}
function have(c) { return !cp.spawnSync(c, ['--version'], { encoding: 'utf8' }).error; }
function make(dir, o) {
  o = Object.assign({ set: 'A', pages: 6, landscape: false, links: false, outline: true, name: 'fx' }, o || {}); if (!have(process.env.PDFORG_SOFFICE || 'soffice')) return null;
  fs.mkdirSync(dir, { recursive: true }); var src = path.join(dir, o.name + '.fodt'), prof = 'file://' + path.join(dir, 'lo_profile'); fs.writeFileSync(src, fodt(o));
  var r = cp.spawnSync(process.env.PDFORG_SOFFICE || 'soffice', ['-env:UserInstallation=' + prof, '--headless', '--norestore', '--convert-to', 'pdf:writer_pdf_Export:{"ExportBookmarks":{"type":"boolean","value":"true"}}', '--outdir', dir, src], { encoding: 'utf8', env: Object.assign({}, process.env, { DBUS_SESSION_BUS_ADDRESS: '' }), timeout: 180000 });
  var f = path.join(dir, o.name + '.pdf'); if (!fs.existsSync(f)) return null;
  var toks = []; for (var i = 1; i <= o.pages; i++) toks.push('ORG' + o.set + '-' + ('0' + i).slice(-2));
  return { file: f, pages: o.pages, tokens: toks, out: String(r.stdout || '') + String(r.stderr || '') };
}
module.exports = { make: make, fodt: fodt };
