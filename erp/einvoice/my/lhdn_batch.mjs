// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — lhdn_batch.mjs: the MyInvois Portal's BATCH UPLOAD Excel, rendered from prepared documents (L3, bim-compiler prompts/EINVOICE_MY.md §13 E3b SPEC). Witness: W-EINV-BATCH
//   (erp/tests/witness_einv_batch.js). READ THE LOG: §EINV-BATCH lines; the exit code is not the evidence.
// PURE, like lhdn_ubl.mjs: takes the documents lhdn_doc.prepare() made (the ONE model) and decides no fact. IMPORTS NOTHING: no SheetJS (it stays out of the ERP's load and the PDF doorway's), the
//   workbook is a minimal OOXML package (shared strings, one styles part, STORED zip + CRC-32), deterministic bytes (a fixed zip time) so the same documents always make the same file.
// THE LAYOUT is LHDN's template's (§0.6, §13.0), read as DATA from lhdn_batch_columns.json (generated from the template by build_lhdn_codes.mjs): the 11 visible sheets in order, column A = the row
//   labels, row 4 = the column names, data from row 6; each cell has the type and number format of LHDN's own sample cell in its column (money a number, IssuanceDateTime a date, TaxRate a FRACTION).
//   LHDN's row-3 comments and row-5 sample values are not copied; the 10 hidden code sheets are not written (the portal validates against its own tables).
// Money: the doc's decimal strings are written as the cell values' text - no Number on money.
'use strict';

const BATCH_SHEETS = ['Documents', 'DocumentLineItems', 'LineItemsTaxes', 'DocumentTotalTax'];   // the four mandatory sheets (FAQ Q30); the other seven are written empty
const DEC = /^-?\d+(\.\d+)?$/;
const blank = (v) => v == null || String(v).trim() === '';

// a decimal string shifted two places left, no float: "8.00" -> "0.08", "10" -> "0.1"
export function percentToFraction(s) {
  s = String(s).trim(); if (!DEC.test(s)) return null;
  const neg = s[0] === '-', body = neg ? s.slice(1) : s, [ip, fp = ''] = body.split('.'), digits = ip + fp;
  let point = ip.length - 2, d = digits;
  if (point <= 0) { d = '0'.repeat(1 - point) + d; point = 1; }
  let out = (d.slice(0, point).replace(/^0+(?=\d)/, '') || '0') + '.' + d.slice(point);
  out = out.replace(/\.?0+$/, '') || '0';
  return (neg && out !== '0' ? '-' : '') + out;
}
// 'YYYY-MM-DD' or 'YYYY-MM-DDThh:mm:ssZ' (UTC) -> the Excel date serial as an exact decimal string (days since 1899-12-30; the fraction to 10 places, integer arithmetic)
export function excelSerial(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})Z?)?$/.exec(String(s).trim()); if (!m) return null;
  const secs = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) / 1000, days = Math.floor(secs / 86400) + 25569, rem = secs - (days - 25569) * 86400;
  if (!rem) return String(days);
  return days + '.' + String(Math.round(rem * 1e10 / 86400)).padStart(10, '0').replace(/0+$/, '');
}

// how a column is written: from LHDN's sample cell; a column whose sample is empty: a number when row 2 says Decimal / Number, a date for the BillingPeriod dates (the template's only other
//   10-character date column, PrePaymentDate, is a date cell - the ONE inference, EINVOICE_MY §13.1 part 1), else text '@'
export function kinds(cols) {
  const docs = cols.sheets.find((s) => s.name === 'Documents'), dateZ = ((docs && docs.columns.find((c) => c.name === 'PrePaymentDate')) || {}).z || 'yyyy\\-mm\\-dd', out = {};
  cols.sheets.forEach((s) => { out[s.name] = s.columns.map((c) => {
    if (c.t === 's') return { kind: 's', z: c.z };
    if (c.t === 'n') return { kind: /y/.test(c.z || '') ? 'date' : 'n', z: c.z };
    if (/^(Decimal|Number)/i.test(String(c.len || ''))) return { kind: 'n', z: 'General' };
    if (/Date$/.test(c.name) && String(c.len) === '10') return { kind: 'date', z: dateZ };
    return { kind: 's', z: '@' };
  }); });
  return out;
}

// rows(docs, ctx) -> { sheets: { <sheet>: [ { <column>: value } ] }, refused: [{ number, why }] }   ctx = { rules, cols }
//   THE MAPPING (§13.1 part 3): each value is the doc's; nothing is looked up or defaulted here.
export function rows(docs, ctx) {
  const { rules } = ctx, sheets = {}, refused = [], seen = {};
  ctx.cols.sheets.forEach((s) => { sheets[s.name] = []; });
  (docs || []).forEach((d) => {
    if (seen[d.number]) { refused.push({ number: d.number, dup: true, why: 'the number ' + d.number + ' is used twice (eInvoiceNumber must be unique in the file): the second is left out' }); return; }
    seen[d.number] = 1;
    const pa = (p, pre, supplier) => {
      const ls = (p.address && p.address.lines) || [], o = {};
      o[pre + '.TIN'] = p.tin; o[pre + '.Name'] = p.name; o[pre + '.IDType'] = p.idType; o[pre + '.IDNo'] = p.idNo; o[pre + '.SST.No'] = p.sst;
      if (supplier) { o[pre + '.TTX.No'] = p.ttx; o[pre + '.MSIC.Code'] = p.msic; o[pre + '.BusinessActivityDescription'] = p.activity; }
      o[pre + '.Email'] = p.email;
      o[pre + '.Address.AddressLine0'] = ls[0] != null ? ls[0] : null; o[pre + '.Address.AddressLine1'] = ls[1] != null ? ls[1] : null;
      o[pre + '.Address.AddressLine2'] = ls.length > 2 ? ls.slice(2).join(', ') : null;   // the template has three address lines: a 4th+ joins the third (§13.1 part 3)
      o[pre + '.Address.PostalZone'] = p.address.postal; o[pre + '.Address.CityName'] = p.address.city; o[pre + '.Address.State'] = p.address.state; o[pre + '.Address.CountryCode'] = p.address.country;
      o[pre + '.ContactNumber'] = p.phone;
      return o;
    };
    const doc = Object.assign({ eInvoiceNumber: d.number, eInvoiceTypeCode: d.type, eInvoiceVersion: rules.portalDocumentVersion.value, IssuanceDateTime: d.issueDate + 'T' + d.issueTime,
      CurrencyCode: d.currency }, pa(d.supplier, 'Supplier', true), pa(d.buyer, 'Buyer', false), {
      TotalExcludingTax: d.totals.excl, TotalIncludingTax: d.totals.incl, TotalPayableAmount: d.totals.payable, TotalNetAmount: d.totals.excl, TotalTaxAmount: d.totals.tax },
      d.period ? { FrequencyBilling: 'Monthly', 'BillingPeriod.StartDate': d.period.from, 'BillingPeriod.EndDate': d.period.to } : {});
    const lines = d.lines.map((l) => ({ eInvoiceNumber: d.number, ID: l.id, Classification: l.classification, DescriptionProductService: l.description, UnitPrice: l.price, Quantity: l.qty,
      UnitOfMeasurement: l.unit, Subtotal: l.subtotal, TotalTaxAmount: l.taxAmount, TotalExcludingTax: l.subtotal }));
    const ltax = [];
    d.lines.forEach((l) => l.taxes.forEach((t) => ltax.push({ eInvoiceNumber: d.number, 'LineItem.ID': l.id, TaxType: t.type, TaxRate: t.type === 'E' ? null : percentToFraction(t.rate),
      TaxAmount: t.amount, DetailsTaxExemption: t.type === 'E' ? t.exemption : null, TaxableAmount: t.taxable })));
    const dtax = d.taxes.map((t) => ({ eInvoiceNumber: d.number, TaxType: t.type, TotalTaxableAmount: t.taxable, TotalTaxAmount: t.amount, DetailsTaxExemption: t.type === 'E' ? t.exemption : null }));
    // a value that does not fit its column's type refuses the DOCUMENT (by name), never a silent text cell
    const K = ctx.kinds || (ctx.kinds = kinds(ctx.cols)), bad = [];
    [['Documents', [doc]], ['DocumentLineItems', lines], ['LineItemsTaxes', ltax], ['DocumentTotalTax', dtax]].forEach(([sn, rs]) => {
      const cs = ctx.cols.sheets.find((s) => s.name === sn).columns;
      rs.forEach((r) => Object.keys(r).forEach((k) => { const i = cs.findIndex((c) => c.name === k);
        if (i < 0) { bad.push(sn + '.' + k + ' is not a column of LHDN\'s template'); return; }
        const v = r[k]; if (blank(v)) return;
        if (K[sn][i].kind === 'n' && !DEC.test(String(v).trim())) bad.push(sn + '.' + k + ' "' + v + '" is not a number');
        if (K[sn][i].kind === 'date' && excelSerial(v) == null) bad.push(sn + '.' + k + ' "' + v + '" is not a date'); }));
    });
    if (bad.length) { refused.push({ number: d.number, why: bad.join('; ') }); return; }
    sheets.Documents.push(doc); sheets.DocumentLineItems.push(...lines); sheets.LineItemsTaxes.push(...ltax); sheets.DocumentTotalTax.push(...dtax);
  });
  return { sheets, refused };
}

// ---- the OOXML package ----
const enc = (s) => new TextEncoder().encode(s);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const colName = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const BUILTIN_FMT = { General: 0, '0': 1, '0.00': 2, '0%': 9, '0.00%': 10, '@': 49 };

// xlsx(sheetRows, cols) -> Uint8Array. sheetRows = rows().sheets
export function xlsx(sheetRows, cols) {
  const K = kinds(cols), strings = [], sIdx = {}, fmts = [], xfs = [0], xfOf = {};
  const si = (s) => { s = String(s); if (!(s in sIdx)) { sIdx[s] = strings.length; strings.push(s); } return sIdx[s]; };
  const xf = (z) => { z = z || 'General'; if (z in xfOf) return xfOf[z]; let id = BUILTIN_FMT[z]; if (id == null) { id = 164 + fmts.length; fmts.push([id, z]); } xfs.push(id); return (xfOf[z] = xfs.length - 1); };
  xfOf.General = 0;
  const L = cols.labels, sheetXml = cols.sheets.map((s) => {
    const ks = K[s.name], out = [];
    const row = (r, cells) => { if (cells.length) out.push('<row r="' + r + '">' + cells.join('') + '</row>'); };
    const str = (ref, v, z) => '<c r="' + ref + '" t="s"' + (z && z !== 'General' ? ' s="' + xf(z) + '"' : '') + '><v>' + si(v) + '</v></c>';
    const head = (r, label, pick) => { const cs = []; if (label != null) cs.push(str('A' + r, label)); if (pick) s.columns.forEach((c, i) => { const v = pick(c); if (!blank(v)) cs.push(str(colName(i + 1) + r, v)); }); row(r, cs); };
    head(1, L[0], (c) => c.need); head(2, L[1], (c) => c.len); head(3, L[2], null); head(4, L[3], (c) => c.name); head(5, L[4], null);
    (sheetRows[s.name] || []).forEach((rec, j) => {
      const r = cols.firstDataRow + j, cs = [];
      s.columns.forEach((c, i) => { const v = rec[c.name]; if (blank(v)) return; const ref = colName(i + 1) + r, k = ks[i];
        if (k.kind === 's') cs.push(str(ref, v, k.z));
        else { const num = k.kind === 'date' ? excelSerial(v) : String(v).trim(); cs.push('<c r="' + ref + '"' + (k.z && k.z !== 'General' ? ' s="' + xf(k.z) + '"' : '') + '><v>' + num + '</v></c>'); } });
      row(r, cs);
    });
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + out.join('') + '</sheetData></worksheet>';
  });
  const NSR = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', n = cols.sheets.length;
  const parts = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      cols.sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + NSR + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + NSR + '"><sheets>' +
      cols.sheets.map((s, i) => '<sheet name="' + esc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      cols.sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + NSR + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') +
      '<Relationship Id="rId' + (n + 1) + '" Type="' + NSR + '/styles" Target="styles.xml"/><Relationship Id="rId' + (n + 2) + '" Type="' + NSR + '/sharedStrings" Target="sharedStrings.xml"/></Relationships>']
  ].concat(sheetXml.map((x, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', x]));
  // styles and strings last: the sheets above registered every format and string they use
  parts.push(['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    (fmts.length ? '<numFmts count="' + fmts.length + '">' + fmts.map(([id, z]) => '<numFmt numFmtId="' + id + '" formatCode="' + esc(z) + '"/>').join('') + '</numFmts>' : '') +
    '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="' + xfs.length + '">' + xfs.map((id) => '<xf numFmtId="' + id + '" fontId="0" fillId="0" borderId="0" xfId="0"' + (id ? ' applyNumberFormat="1"' : '') + '/>').join('') + '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']);
  parts.push(['xl/sharedStrings.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="' + strings.length + '" uniqueCount="' + strings.length + '">' +
    strings.map((s) => '<si><t' + (/^\s|\s$/.test(s) ? ' xml:space="preserve"' : '') + '>' + esc(s) + '</t></si>').join('') + '</sst>']);
  return zipStore(parts.map(([p, x]) => [p, enc(x)]));
}

// a STORED zip (no compression), fixed time 1980-01-01 00:00 -> the same input, the same bytes
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipStore(files) {
  const chunks = [], central = []; let off = 0;
  const u16 = (v) => [v & 0xFF, (v >>> 8) & 0xFF], u32 = (v) => [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF];
  files.forEach(([name, data]) => {
    const nm = enc(name), crc = crc32(data), DATE = 33, TIME = 0;
    const local = Uint8Array.from([].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(TIME), u16(DATE), u32(crc), u32(data.length), u32(data.length), u16(nm.length), u16(0)));
    central.push(Uint8Array.from([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(TIME), u16(DATE), u32(crc), u32(data.length), u32(data.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
    chunks.push(local, nm, data); off += local.length + nm.length + data.length;
  });
  const cdSize = central.reduce((a, c) => a + c.length, 0);
  const end = Uint8Array.from([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cdSize), u32(off), u16(0)));
  const all = chunks.concat(central, [end]), out = new Uint8Array(all.reduce((a, c) => a + c.length, 0)); let p = 0;
  all.forEach((c) => { out.set(c, p); p += c.length; });
  return out;
}

// files(docs, ctx) -> { files: [{ name, bytes, numbers }], refused: [{ number, why }] }   ctx = { rules, cols, name: (k, n) => file name }
//   LHDN's limits for ONE batch file (MyInvois Portal FAQ Q25, lhdn_rules.json): at most batchMaxDocs documents and batchMaxMB bytes; a group over the bytes is halved, a single document over it refused.
export function files(docs, ctx) {
  const maxN = ctx.rules.batchMaxDocs.value, maxB = ctx.rules.batchMaxMB.value * 1024 * 1024, refused = [], ok = [];
  const r0 = rows(docs, ctx); refused.push(...r0.refused);
  const bad = {}; r0.refused.forEach((x) => { if (!x.dup) bad[x.number] = 1; });   // a duplicate leaves out the SECOND only (the first is kept)
  const seen = {}; (docs || []).forEach((d) => { if (!bad[d.number] && !seen[d.number]) { seen[d.number] = 1; ok.push(d); } });
  const out = [], make = (g) => { const b = xlsx(rows(g, ctx).sheets, ctx.cols);
    if (b.length <= maxB) { out.push({ bytes: b, numbers: g.map((d) => d.number) }); return; }
    if (g.length === 1) { refused.push({ number: g[0].number, why: 'alone over ' + ctx.rules.batchMaxMB.value + ' MB in a batch file (' + ctx.rules.batchMaxMB.src + ')' }); return; }
    const h = Math.ceil(g.length / 2); make(g.slice(0, h)); make(g.slice(h)); };
  for (let i = 0; i < ok.length; i += maxN) make(ok.slice(i, i + maxN));
  out.forEach((f, k) => { f.name = ctx.name ? ctx.name(k + 1, out.length) : 'LHDN-eInvoice-batch-' + (k + 1) + 'of' + out.length + '.xlsx'; });
  return { files: out.map((f) => ({ name: f.name, bytes: f.bytes, numbers: f.numbers })), refused };
}
export { BATCH_SHEETS };
