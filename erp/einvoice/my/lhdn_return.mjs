// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — lhdn_return.mjs: LHDN's ANSWER BACK (L3, bim-compiler prompts/EINVOICE_MY.md §14 E4 SPEC). Reads the files a MyInvois Portal user brings back - the Documents export (.xlsx),
//   the batch Upload Result (.xlsx), the SDK's Get Document answer (already parsed by the ONE reader, pdf/invoice_xml.js) - and matches each row to the plugin's own e-invoices. Witness: W-EINV-RETURN
//   (erp/tests/witness_einv_return.js). READ THE LOG: §EINV-RETURN lines.
// PURE, imports nothing: a workbook comes in as the door's SheetJS object (cells by A1 reference, a hyperlink as cell.l.Target), the labels as data (lhdn_portal_labels.json, from LHDN's own locale
//   files), the rules as data. No clock, no database: `match` takes a lookup of the books' rows and returns the changes; the plugin writes them.
// What is NOT taken (said, §14.1 part 3): the export's dates (local text, minutes, the exporting browser's zone); a received e-invoice (another supplier's TIN) - E4b.
'use strict';

const RANK = { PR: 0, IV: 1, FI: 1, VA: 2, RJ: 3, CA: 4 };   // an answer never moves an e-invoice BACKWARD from a final one (§14.1 part 3)
const CODE = { Valid: 'VA', Invalid: 'IV', Cancelled: 'CA', Submitted: 'SU' };
const blank = (v) => v == null || String(v).trim() === '';
const txt = (c) => (c == null || c.v == null ? null : String(c.v).trim() || null);
const col = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const lastRow = (ws) => { const m = /:[A-Z]+(\d+)$/.exec(ws['!ref'] || '') || /^[A-Z]+(\d+)$/.exec(ws['!ref'] || ''); return m ? Number(m[1]) : 0; };
export const linkParts = (u) => { const m = /\/([A-Za-z0-9-]+)\/share\/([A-Za-z0-9-]+)/.exec(String(u || '')); return m ? { uuid: m[1], longId: m[2] } : null; };

// readAnswer(file, labels) -> null | { kind: 'export'|'upload'|'document', lang, rows: [...], skipped: [{ row, why }] }
//   file = { kind: 'xlsx'|'json'|'xml', workbook?, inv? }
export function readAnswer(file, labels) {
  if (!file) return null;
  if (file.kind === 'xlsx' && file.workbook) return readExport(file.workbook, labels) || readUpload(file.workbook, labels);
  if ((file.kind === 'json' || file.kind === 'xml') && file.inv && file.inv.myinvois && file.inv.myinvois.uuid) return readDocument(file.inv);
  return null;
}
function readExport(wb, labels) {
  for (const sn of wb.SheetNames || []) {
    const ws = wb.Sheets[sn]; if (!ws) continue;
    const head = labels.exportKeys.map((k, i) => txt(ws[col(i) + '1']));
    const lang = Object.keys(labels.langs).find((l) => labels.langs[l].headers.every((h, i) => head[i] === h));
    if (!lang) continue;
    const L = labels.langs[lang], at = (k) => labels.exportKeys.indexOf(k), rows = [], skipped = [];
    for (let r = 2; r <= lastRow(ws); r++) {
      const c = (k) => ws[col(at(k)) + r], number = txt(c('internalId')), uuid = txt(c('documentUUId'));
      if (!number && !uuid) continue;
      const word = txt(c('status')), en = word == null ? null : L.status[word];
      if (word != null && !en) { skipped.push({ row: r, why: 'status "' + word + '" is not one of the portal\'s words (' + Object.keys(L.status).join(', ') + ')' }); continue; }
      const lk = c('PublicLink'), lp = linkParts(lk && lk.l && lk.l.Target), rejected = !blank(txt(c('rejectRequestDate')));
      let status = en ? CODE[en] : null;
      if (rejected && status !== 'CA') status = 'RJ';   // a Request for Rejection Date: the buyer asked; LHDN keeps it Valid until the supplier cancels (G §2.3.6)
      rows.push({ row: r, number, uuid: uuid || (lp && lp.uuid), longId: lp ? lp.longId : null, status, rejected, supplierTin: txt(c('SupplierTIN')), buyerTin: txt(c('BuyerTIN')), validated: null, errors: [] });
    }
    return { kind: 'export', lang, sheet: sn, rows, skipped };
  }
  return null;
}
function readUpload(wb, labels) {
  const U = labels.upload, ws = wb.Sheets[U.sheet]; if (!ws) return null;
  if (!U.headers.every((h, i) => txt(ws[col(i) + '1']) === h)) return null;
  const by = {}, order = [];
  for (let r = 2; r <= lastRow(ws); r++) {
    const number = txt(ws['A' + r]); if (!number) continue;
    if (!by[number]) { by[number] = { row: r, number, uuid: null, longId: null, status: null, rejected: false, supplierTin: null, buyerTin: null, validated: null, errors: [], code: txt(ws['B' + r]), guid: txt(ws['C' + r]) }; order.push(number); }
    const e = txt(ws['D' + r]); if (e) by[number].errors.push(e);
  }
  const rows = order.map((n) => { const x = by[n]; if (x.errors.length) x.status = 'IV'; else if (Number(x.code) === U.failedStatus) { x.status = 'IV'; x.errors.push('refused at upload (status ' + x.code + ')'); } return x; });
  return { kind: 'upload', lang: null, sheet: U.sheet, rows, skipped: [] };
}
function readDocument(inv) {
  const m = inv.myinvois, en = m.status && CODE[m.status] ? m.status : null, tin = ((inv.seller && inv.seller.ids) || []).filter((x) => x.scheme === 'TIN').map((x) => x.id)[0] || (inv.seller && inv.seller.taxId) || null;
  const btin = ((inv.buyer && inv.buyer.ids) || []).filter((x) => x.scheme === 'TIN').map((x) => x.id)[0] || null;
  return { kind: 'document', lang: null, rows: [{ row: 1, number: inv.number || null, uuid: m.uuid, longId: m.longId || null, status: en ? CODE[en] : null, rawStatus: m.status || null, rejected: false,
    supplierTin: tin, buyerTin: btin, validated: m.validated || null, errors: [] }], skipped: m.status && !en ? [{ row: 1, why: 'status "' + m.status + '" is not one LHDN\'s SDK lists' }] : [] };
}

// LHDN's UTC instant -> the books' wall clock in Malaysia time (the portal shows UTC+8, FAQ Q29; rules.localUtcOffsetHours), 'YYYY-MM-DD hh:mm:ss'
export function toLocal(iso, offsetHours, addHours) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?Z$/.exec(String(iso || '').trim()); if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) + ((offsetHours || 0) + (addHours || 0)) * 3600000);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

// match(answer, books, rules) -> { results: [{ number, einvId, kind: 'change'|'same'|'unknown'|'received'|'backward'|'skipped', changes, words }] }
//   books = { orgTins: [our orgs' TaxID], einv(number) -> the LHDN_EInvoice row | null }
export function match(answer, books, rules) {
  const tins = (books.orgTins || []).filter((t) => !blank(t)).map((t) => String(t).trim()), out = [];
  (answer.skipped || []).forEach((s) => out.push({ number: null, kind: 'skipped', words: 'row ' + s.row + ': ' + s.why }));
  answer.rows.forEach((r) => {
    let e = null, received = false;
    if (answer.kind !== 'upload' && r.supplierTin && tins.indexOf(r.supplierTin) < 0) {   // a RECEIVED e-invoice: followed only when the register holds it (E4b, §15.1 part 4), found by its UUID
      e = r.uuid && books.received ? books.received(r.uuid) : null; received = true;
      if (!e) { out.push({ number: r.number, kind: 'received', words: r.number + ' (supplier TIN ' + r.supplierTin + ' is not yours: a received e-invoice not in your register)' }); return; }
    } else e = r.number ? books.einv(r.number) : null;
    if (!e) { out.push({ number: r.number, kind: 'unknown', words: (r.number || '(no number)') + ' is not in your e-invoices' }); return; }
    const want = {};
    let st = r.status === 'SU' ? 'FI' : r.status;
    if (st && st !== e.status) {
      if ((RANK[st] || 0) < (RANK[e.status] || 0) && RANK[e.status] >= 2) { out.push({ number: r.number, einvId: e.lhdn_einvoice_id, kind: 'backward', words: r.number + ': this file says ' + st + ' but LHDN already answered ' + e.status + ' (the newer answer stands)' }); return; }
      want.status = st;
    }
    if (r.uuid && r.uuid !== e.uuid) want.uuid = r.uuid;
    if (r.longId && r.longId !== e.longid) want.longid = r.longId;
    const uuid = r.uuid || e.uuid, longId = r.longId || e.longid;
    if (uuid && longId) { const link = rules.portalBaseUrl.value + uuid + '/share/' + longId; if (link !== e.validationurl) want.validationurl = link; }
    if (r.validated) { const v = toLocal(r.validated, rules.localUtcOffsetHours.value), cu = toLocal(r.validated, rules.localUtcOffsetHours.value, rules.cancelHours.value);
      if (v && v !== String(e.datevalidated || '').slice(0, 19)) want.datevalidated = v; if (cu && cu !== String(e.canceluntil || '').slice(0, 19)) want.canceluntil = cu; }
    if (r.errors.length) { const m = r.errors.join('; ').slice(0, 2000); if (m !== e.errormsg) want.errormsg = m; }
    const keys = Object.keys(want);
    out.push({ number: r.number, einvId: e.lhdn_einvoice_id, received, kind: keys.length ? 'change' : 'same', changes: want, words: r.number + (keys.length ? ': ' + keys.map((k) => k + '=' + want[k]).join(', ') : ': already recorded') });
  });
  return { results: out };
}
export const STATUS_WORDS = { VA: 'Valid', IV: 'Invalid', CA: 'Cancelled', RJ: 'Rejection requested', FI: 'Submitted', other: 'UUID / link recorded' };
// the drop's words: "LHDN's answer recorded: 2 Valid, 1 Cancelled · not in your e-invoices: X · received (not yours): Y · ..."
export function words(answer, m) {
  const ch = m.results.filter((x) => x.kind === 'change'), by = {};
  ch.forEach((x) => { const s = x.changes.status || 'other'; by[s] = (by[s] || 0) + 1; });
  const parts = [], name = { export: 'the portal\'s Documents export', upload: 'the portal\'s Upload Result', document: 'LHDN\'s Get Document answer' }[answer.kind];
  const cancelled = ch.filter((x) => x.received && x.changes.status === 'CA').map((x) => x.number);
  parts.push('LHDN\'s answer from ' + name + (answer.lang ? ' (' + answer.lang + ')' : '') + ': ' + (ch.length ? ch.length + ' e-invoice(s) updated (' + Object.keys(by).map((s) => by[s] + ' ' + (STATUS_WORDS[s] || 'details')).join(', ') + ')' : 'nothing new'));
  if (cancelled.length) parts.push('Cancelled by the supplier: ' + cancelled.join(', '));
  [['same', 'already recorded'], ['unknown', 'not in your e-invoices'], ['received', 'received (not yours, not recorded here)'], ['backward', 'not changed, LHDN answered later'], ['skipped', 'rows not read']].forEach(([k, label]) => {
    const xs = m.results.filter((x) => x.kind === k); if (xs.length) parts.push(label + ': ' + xs.map((x) => (k === 'same' || k === 'unknown' ? (x.number || '(no number)') : x.words)).join('; ')); });
  return parts.join(' · ');
}

// receivedRow(file, inv0, ctx) -> null (not recorded: { why }) | { row, source } - E4b (§15.1 part 3). file = the door's `filed` file ({ kind, inv, codes }), inv0 = the DRAFTED C_Invoice row
//   (issotrx, documentno, dateinvoiced, c_currency_id, totallines, grandtotal), ctx = { rules }. Pure: the plugin writes what this returns.
export function receivedRow(file, inv0, ctx) {
  const rules = ctx.rules, inv = file && file.inv, m = inv && inv.myinvois, qr = ((file && file.codes) || []).filter((c) => c.id === 'myinvois' && c.ok && c.facts && c.facts.uuid)[0];
  if (!inv0 || String(inv0.issotrx) !== 'N') return { why: 'not a purchase invoice' };
  const isMy = (inv && inv.scheme === 'MyInvois') || !!qr;
  if (!isMy) return { why: 'not a MyInvois e-invoice' };
  const uuid = (m && m.uuid) || (qr && qr.facts.uuid), longId = (m && m.longId) || (qr && qr.facts.longId);
  if (!uuid) return { why: 'the file carries no MyInvois UUID' };
  const tin = (p) => ((p && p.ids) || []).filter((x) => x.scheme === 'TIN').map((x) => x.id)[0] || (p && p.taxId) || null;
  const base = qr && (!m || !m.uuid) ? 'https://' + qr.facts.host + '/' : rules.portalBaseUrl.value;   // a QR's own host: a sandbox e-invoice keeps its sandbox link
  const st = m && m.status ? ({ Valid: 'VA', Invalid: 'IV', Cancelled: 'CA', Submitted: 'FI' })[m.status] || null : null;   // a QR says nothing about validity (code_formats.js limits): no status
  const day = (inv && inv.date) || String(inv0.dateinvoiced || '').slice(0, 10), d = day ? day.slice(0, 10) + ' 00:00:00' : null;
  const row = { documentno: (inv && inv.number) || inv0.documentno, dockind: (inv && inv.typeCode) || '01', issotrx: 'N', isconsolidated: 'N', datefrom: d, dateto: d,
    buyertin: inv ? tin(inv.buyer) : null, sellertin: inv ? tin(inv.seller) : null, c_currency_id: inv0.c_currency_id, totallines: inv0.totallines, taxtotal: null, grandtotal: inv0.grandtotal,
    status: st, uuid, longid: longId || null, validationurl: longId ? base + uuid + '/share/' + longId : null,
    datevalidated: m && m.validated ? toLocal(m.validated, rules.localUtcOffsetHours.value) : null, canceluntil: m && m.validated ? toLocal(m.validated, rules.localUtcOffsetHours.value, rules.cancelHours.value) : null };
  return { row };
}
