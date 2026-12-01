// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — perlu.mjs: "Perlu ke saya?" (do I have to issue e-invoices?) as a PURE function over LHDN's rules as DATA (bim-compiler prompts/EINVOICE_MY.md §12.9, §16 D0 BUILD NOTES).
//   Witness: W-EINV-PERLU (einvois/tests/witness_einv_perlu.js). Imports nothing; no clock (today is an input); no storage; no request.
// THE TABLE is §16.2's, row for row, each outcome naming the sections it rests on (G = IRBM e-Invoice Guideline v4.8, S = e-Invoice Specific Guideline v4.7). A point LHDN's text does not settle is
//   returned as a GAP, never decided here. Not tax advice (§0.4): the page says so.
'use strict';

// amounts as exact cents (BigInt) from a decimal string or number - no float comparison at a boundary
function cents(v) {
  const s = String(v == null ? '' : v).replace(/[,\s]/g, '').replace(/^RM/i, ''); const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null; return BigInt(m[1]) * 100n + BigInt((m[2] || '0').padEnd(2, '0'));
}
// bandOf(amount, rules) -> 'lt3m' | '3to5m' | '5to25m' | '25to100m' | 'gt100m' | null (not an amount)
export function bandOf(amount, rules) {
  const c = cents(amount); if (c == null) return null;
  for (const b of rules.bands.value) {
    const lo = b.from == null ? null : cents(b.from), hi = b.to == null ? null : cents(b.to);
    if (lo != null && (b.fromInclusive ? c < lo : c <= lo)) continue;
    if (hi != null && (b.toInclusive ? c > hi : c >= hi)) continue;
    return b.id;
  }
  return null;
}

// perlu(answers, rules, today 'YYYY-MM-DD') -> { outcome, date, dateRule, relaxedUntil, cites: [...], gaps: [...], notes: [...], past }
//   answers = { business: 'Y'|'N', started: 'pre2023'|'y2023to2025'|'y2026on', band, related: 'Y'|'N' }
export function perlu(a, rules, today) {
  const R = rules.relaxation.value, NB = rules.newBusiness.value, P = rules.phases.value;
  const out = { outcome: null, date: null, dateRule: null, relaxedUntil: null, cites: [], gaps: [], notes: ['reviewed', 'notAdvice'], past: null };
  const big = (b) => ['5to25m', '25to100m', 'gt100m'].indexOf(b) >= 0, upTo5m = (b) => R.bands.indexOf(b) >= 0;
  const exempt = (gap) => { out.outcome = 'TIDAK_WAJIB'; out.cites.push('G 1.6.1(e)'); out.notes.unshift('voluntary', 'stillReceive', 'ownReceipts'); if (gap) out.gaps.push(gap); };
  if (a.business === 'N') { out.outcome = 'TIDAK_WAJIB'; out.cites.push('G 1.6.1(b)'); out.notes.unshift('stillReceive'); return done(out, today); }
  if (!a.started || !a.band || !a.related) return { outcome: null };   // not every question answered
  const related = a.related === 'Y';
  if (related) out.cites.push('G 1.6.10');
  if (a.started === 'pre2023') {
    if (a.band === 'lt3m' && !related) { exempt('A'); return done(out, today); }
    out.date = P[a.band]; out.cites.push('G 1.5 Table 1.1');
    if (upTo5m(a.band)) { out.outcome = 'WAJIB_RELAKSASI'; out.relaxedUntil = R.until; out.cites.push('S 16 Table 16.1', 'S 16.2', 'S 16.3'); }
    else { out.outcome = 'WAJIB'; out.cites.push('S 16 Table 16.1'); out.relaxEnded = R.ended[a.band]; out.notes.unshift('perTransaction'); }
    return done(out, today);
  }
  if (a.started === 'y2023to2025') {
    if (a.band === 'lt3m' && !related) { exempt('B'); return done(out, today); }
    out.outcome = 'BARU'; out.cites.push('G 1.5');
    if (a.band === 'lt3m') { out.gaps.push('C'); return done(out, today); }   // exemption lost (G 1.6.10), but G 1.5's date is written for "at least RM3,000,000"
    out.date = NB.y2023to2025.date;
    if (upTo5m(a.band)) { out.relaxedUntil = R.until; out.cites.push('S 16 Table 16.1'); } else { out.notes.unshift('perTransaction'); }
    return done(out, today);
  }
  if (a.started === 'y2026on') {
    if (a.band === 'lt3m') {
      out.dateRule = 'belowFirstYear'; out.cites.push('G 1.5');
      if (!related) { exempt(null); return done(out, today); }
      out.outcome = 'BARU'; out.gaps.push('C'); return done(out, today);
    }
    out.outcome = 'BARU'; out.cites.push('G 1.5'); out.date = NB.y2026on.date; out.dateRule = 'orCommencement';
    if (upTo5m(a.band)) { out.relaxedUntil = R.until; out.cites.push('S 16 Table 16.1'); out.gaps.push('D'); } else { out.notes.unshift('perTransaction'); }
    return done(out, today);
  }
  return { outcome: null };
}
function done(out, today) {
  if (out.date && today) out.past = String(today) >= out.date;
  if (out.relaxedUntil && today) out.relaxationOver = String(today) > out.relaxedUntil;
  out.cites.push('G 1.6.8');   // every answer: the rules are reviewed from time to time
  return out;
}
