// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — lhdn_print.mjs: the block a firm's OWN printed invoice carries for LHDN (L4, bim-compiler prompts/EINVOICE_MY.md §17 E5 SPEC). Witness: W-EINV-QR (erp/tests/witness_einv_qr.js).
// LHDN G v4.8 §2.4.4: "In the event the Supplier shares the visual representation of the e-Invoice to the Buyer, the Supplier is required to ensure that the QR code is embedded accordingly" - the QR
//   holds the validation link {envbaseurl}/{uuid}/share/{longId} (§2.3.3, §2.3.5; the SDK). PURE: the register's row in, the block out; the host (report_overlay.js) draws the QR.
// Rules: only OUR OWN, INDIVIDUAL e-invoice (IsSOTrx Y, not consolidated: a receipt in a monthly consolidated e-invoice carries none, §1 step 5); a QR only for Valid or rejection-requested (still
//   valid until cancelled, G §2.3.6); a CANCELLED one gets words and NO QR (a QR must never make a cancelled document look valid); the link is REBUILT from the rules' portal + uuid + longId, never a
//   stored free text.
'use strict';

const SAY = { VA: 'Valid', RJ: 'Valid (the buyer has requested rejection)' };
// block(einv, rules) -> null | { title, lines, qr, caption }    einv = the LHDN_EInvoice row (lower-case keys) linked to the printed invoice, or null
export function block(einv, rules) {
  if (!einv) return null;
  if (String(einv.issotrx || 'Y') !== 'Y' || String(einv.isconsolidated) === 'Y') return null;
  const st = String(einv.status || '');
  if (st === 'CA') return { title: 'LHDN e-Invoice', lines: ['UUID ' + (einv.uuid || '-'), 'This e-invoice was cancelled with LHDN.'], qr: null, caption: null };
  if (!(st in SAY) || !einv.uuid || !einv.longid) return null;
  const ok = /^[A-Za-z0-9-]+$/.test(einv.uuid) && /^[A-Za-z0-9-]+$/.test(einv.longid); if (!ok) return null;
  const lines = ['UUID ' + einv.uuid];
  if (einv.datevalidated) lines.push('Validated ' + String(einv.datevalidated).slice(0, 19) + ' (Malaysia time)');
  lines.push('Status ' + SAY[st]);
  return { title: 'LHDN e-Invoice', lines, qr: rules.portalBaseUrl.value + einv.uuid + '/share/' + einv.longid, caption: 'Scan to verify on the MyInvois Portal' };
}
