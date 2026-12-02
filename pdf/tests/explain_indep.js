// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// explain_indep.js - the INDEPENDENT half of W-EXPLAIN (bim-compiler prompts/PDF_EDITING_BASICS.md F2.3 / F2.4), shared by witness_explain.js and corpus_explain.js: figures are read by poppler (`pdftotext -bbox`), parsed and added by
//   THIS file (BigInt), and the page's explanation is compared with them. Nothing here calls the page's reader to read a number, only to say WHERE a figure is (its box).
'use strict';
var cp = require('child_process');
var CENT = 0.005;
function words(file, p) {   // poppler's words with their boxes in page points, y down
  var o = cp.spawnSync('pdftotext', ['-bbox', '-f', String(p), '-l', String(p), file, '-'], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 60000 }), out = [], re = /<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g, m;
  if (o.status !== 0) return null;
  while ((m = re.exec(o.stdout || ''))) out.push({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], s: m[5].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'") });
  return out;
}
function up(x, s) { return x.n * BigInt(10) ** BigInt(s - x.s); }
function eq(a, b) { var s = Math.max(a.s, b.s); return up(a, s) === up(b, s); }
function sub(a, b) { var s = Math.max(a.s, b.s); return { n: up(a, s) - up(b, s), s: s }; }
function add(a, b) { var s = Math.max(a.s, b.s); return { n: up(a, s) + up(b, s), s: s }; }
function abs(a) { return { n: a.n < BigInt(0) ? -a.n : a.n, s: a.s }; }
function lt(a, num, den) { var s = a.s; return abs(a).n * BigInt(den) < BigInt(num) * BigInt(10) ** BigInt(s); }   // |a| < num/den
function show(a) { var s = a.s, n = a.n, ng = n < BigInt(0), t = (ng ? -n : n).toString(); while (t.length <= s) t = '0' + t; return (ng ? '-' : '') + (s ? t.slice(0, t.length - s) + '.' + t.slice(t.length - s) : t); }
function roundHalfUp(x, dp) {   // x = {n, s} rounded to dp decimals, half away from zero
  if (x.s <= dp) return { n: x.n * BigInt(10) ** BigInt(dp - x.s), s: dp };
  var d = BigInt(10) ** BigInt(x.s - dp), ng = x.n < BigInt(0), a = ng ? -x.n : x.n, q = a / d, r = a % d; if (r * BigInt(2) >= d) q += BigInt(1); return { n: ng ? -q : q, s: dp };
}
// a printed figure -> exact decimal; style 'comma' = 1.234,56, anything else 1,234.56; brackets and a minus sign: negative (both: positive, as the page prints them); a lone dash is zero
function parseFig(text, style) {
  var t = String(text).replace(/[\s ]/g, ''); if (/^[-–—]$/.test(t)) return { n: BigInt(0), s: 0 };
  t = t.replace(/[^0-9.,()\-−]/g, ''); var br = t.indexOf('(') >= 0, mn = /[-−]/.test(t), body = t.replace(/[()\-−]/g, '');
  body = style === 'comma' ? body.replace(/\./g, '').replace(',', '.') : body.replace(/,/g, '');
  var m = /^(\d+)(?:\.(\d+))?$/.exec(body); if (!m) return null; var f = m[2] || '', n = BigInt(m[1] + f); return { n: br !== mn ? -n : n, s: f.length };
}
function figureAt(ws, box) {   // the figure poppler reads in a box (page points): its words whose centre lies in the box (1 pt slack), left to right, joined
  var inb = (ws || []).filter(function (w) { var cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2; return cx >= box[0] - 1 && cx <= box[2] + 1 && cy >= box[1] - 1 && cy <= box[3] + 1; }).sort(function (a, b) { return a.x0 - b.x0; });
  return inb.length ? inb.map(function (w) { return w.s; }).join('') : null;
}
// the cells the page's checks CLAIM, listed here from R.checks directly (the oracle of "no relation": nothing outside this set may be explained by a page relation)
function claimed(R) {
  var set = {}; (R.checks || []).forEach(function (c) {
    if (c.kind === 'SUM' || c.kind === 'TOTAL' || c.kind === 'ROWCELL') set[c.cell] = 1;
    else if (c.kind === 'ROW' || c.kind === 'PROD') c.body.forEach(function (r) { set[c.target + r] = 1; });
  }); return set;
}
// one explanation against poppler: val(page, cell) -> the decimal poppler reads there (or null)
function verify(o, style, val) {
  var why = [], self = val(o.page, o.cell); if (!self) return { ok: false, why: ['figure unreadable by poppler'] };
  var tv = o.terms.map(function (t) { return val(t.page, t.cell); }); if (tv.some(function (v) { return !v; })) return { ok: false, why: ['a contributing figure unreadable by poppler'] };
  var pp = parseFig(o.printed, style); if (!pp || !eq(pp, self)) why.push('printed ' + o.printed + ' != poppler ' + show(self));
  o.terms.forEach(function (t, i) { var p = parseFig(t.text, style); if (!p || !eq(p, tv[i])) why.push('term ' + t.cell + ' shows ' + t.text + ', poppler ' + show(tv[i])); });
  var comp = { n: BigInt(0), s: 0 }, shown = parseFig(o.computed, style);
  if (o.kind === 'PROD' || o.kind === 'LINE') { comp = roundHalfUp({ n: tv[0].n * tv[1].n, s: tv[0].s + tv[1].s }, o.kind === 'LINE' ? 2 : Math.max(self.s, shown ? shown.s : 0)); }
  else tv.forEach(function (v, i) { comp = add(comp, o.terms[i].k < 0 ? { n: -v.n, s: v.s } : v); });
  if (!shown || !eq(shown, comp)) why.push('computed ' + o.computed + ' != independent ' + show(comp));
  var d = abs(sub(self, comp)), exact = d.n === BigInt(0), near = !exact && lt(d, 5, 1000), expect = exact || near;
  if (!near && o.holds !== expect) why.push('holds=' + o.holds + ' but independent difference is ' + show(d));
  var dd = o.diff == null ? null : parseFig(o.diff, style); if (o.diff != null && (!dd || !eq(dd, d))) why.push('diff ' + o.diff + ' != independent ' + show(d));
  var last = o.lines[o.lines.length - 1]; if (o.holds === false && !/does not add up/.test(last)) why.push('a failing relation is not said to fail'); if (o.holds === true && !/It adds up/.test(last)) why.push('a holding relation is not said to hold');
  return { ok: !why.length, why: why, holds: o.holds, exact: exact, near: near };
}
module.exports = { words: words, parseFig: parseFig, figureAt: figureAt, claimed: claimed, verify: verify, eq: eq, show: show, CENT: CENT };
