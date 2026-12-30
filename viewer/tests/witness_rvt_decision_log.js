#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-DECISION-LOG. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-DECISION-LOG. Read the § log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: a .rvt whose roofs came out flat and whose windows had no panel said nothing about it in the console: the reader writes a reason on every
//   element, the page printed one total, and its refusal rule knew only reasons that begin "partial" and three of the reader's five boxes.
//   DL1 a file read with the saved shapes switched off (DL_FORCED): the verdict is FAIL, says the reader looked at none, and names IfcRoof and IfcWindow as lost whole
//   DL2 the same file read as shipped (DL_GOOD): not FAIL, and elements / saved_shape equal a count made straight from the IFC text by another route
//   DL3 no box the reader drew in place of a shape the file holds passes as real: every element with a box source and a reason is refused, or its reason says there is no shape
//       (a hole and an element with no body are set aside, counted: the import does not take them; the second it logs as §GHOST_ADMISSION)
//   DL4 the page's own log (DL_PAGE = console log of a real open): the verdict line is there and equals the one computed here from DL_PAGE_IFC
//   RED-a the rule as it was ("partial" only, three boxes) misses at least one of DL_HELD's elements; RED-b DL2's judge on the forced file must fail
// usage: DL_FORCED=/f.ifc DL_GOOD=/g.ifc DL_HELD=/a.ifc:/b.ifc [DL_PAGE=/console.log DL_PAGE_IFC=/p.ifc] node viewer/tests/witness_rvt_decision_log.js
'use strict';
const fs = require('fs'), path = require('path'), SB = require('../standin_box.js'), E = process.env, fails = [], open = []; let judged = 0;
const say = (id, text, v) => { if (v === 'PASS' || v === 'FAIL') judged++; if (v === 'FAIL') fails.push(id); if (v === 'INCONCLUSIVE') open.push(id); console.log(`§W_RVT_DECISION_LOG_${id} ${text} → ${v}`); };
// the IFC text -> rows [guid, pset, name, value] + class by guid (relations followed, as the import does)
function read(p) {
  const P = {}, S = {}, R = [], cls = {}, gid = {}, aside = {};   // aside: what the import does not take as an element of the model: a hole, an element with no body
  for (const l of fs.readFileSync(p, 'utf8').split('\n')) {
    const m = /^#(\d+)=(IFC[A-Z0-9]+)\((.*)\);\s*$/.exec(l); if (!m) continue;
    if (m[2] === 'IFCPROPERTYSINGLEVALUE') { const q = /^'(BodySource|SavedMeshRefusal)',\$,IFC\w+\('((?:[^']|'')*)'\)/.exec(m[3]); if (q) P[m[1]] = [q[1], q[2].replace(/''/g, "'")]; }
    else if (m[2] === 'IFCPROPERTYSET') { if (m[3].includes("'RvtElementRecordGeometry'")) S[m[1]] = m[3].slice(m[3].lastIndexOf('(')).match(/#\d+/g).map(x => x.slice(1)); }
    else if (m[2] === 'IFCRELDEFINESBYPROPERTIES') { const r = m[3].match(/#\d+/g).map(x => x.slice(1)); R.push([r[r.length - 1], r.slice(1, -1)]); }
    else { const q = /^'([^']{22})',#\d+,/.exec(m[3]); if (q) { gid[m[1]] = q[1]; cls[q[1]] = m[2]; const b = /^'[^']{22}',#\d+,(?:'(?:[^']|'')*'|\$),(?:'(?:[^']|'')*'|\$),(?:'(?:[^']|'')*'|\$),(?:#\d+|\$),(#\d+|\$)/.exec(m[3]); if (m[2] === 'IFCOPENINGELEMENT') aside[q[1]] = 'opening'; else if (b && b[1] === '$') aside[q[1]] = m[2] + ' with no body'; } }
  }
  const rows = []; for (const [s, es] of R) if (S[s]) for (const e of es) if (gid[e]) for (const x of S[s]) if (P[x]) rows.push([gid[e], 'RvtElementRecordGeometry', P[x][0], P[x][1]]);
  return { rows, cls, aside };
}
const of = p => { const r = read(p); return Object.assign(r, SB.decisions(path.basename(p), r.rows, g => r.cls[g]) || { lines: [], total: { n: 0 } }); };
const last = d => d.lines[d.lines.length - 1] || '';
const other = r => { const b = new Map(); r.rows.forEach(x => { if (x[2] === 'BodySource') b.set(x[0], x[3]); else if (!b.has(x[0])) b.set(x[0], ''); }); return { n: b.size, shape: [...b.values()].filter(v => v === 'saved_graphics_mesh').length }; };
const have = k => E[k] && E[k].split(':').every(p => fs.existsSync(p));
if (have('DL_FORCED')) { const f = of(E.DL_FORCED), v = last(f); console.log(f.lines.filter(l => /class=IFC(ROOF|WINDOW) /.test(l)).join('\n')); say('DL1', v.slice(0, 420), / FAIL the reader looked at no saved shape/.test(v) && /whole_classes_lost=\[[^\]]*IFCROOF/.test(v) && /whole_classes_lost=\[[^\]]*IFCWINDOW/.test(v) ? 'PASS' : 'FAIL'); }
else say('DL1', 'no DL_FORCED', 'INCONCLUSIVE');
const good = d => { const o = other(d); return { ok: d.total.n > 0 && !/ FAIL /.test(last(d)) && o.n === d.total.n && o.shape === d.total.shape, o }; };
if (have('DL_GOOD')) { const g = of(E.DL_GOOD), k = good(g); say('DL2', `${last(g).slice(0, 330)} ; another route: elements=${k.o.n} saved_shape=${k.o.shape}`, k.ok ? 'PASS' : 'FAIL'); if (have('DL_FORCED')) say('RED_b', 'the judge of DL2 on the forced file', good(of(E.DL_FORCED)).ok ? 'FAIL' : 'PASS'); }
else say('DL2', 'no DL_GOOD', 'INCONCLUSIVE');
if (have('DL_HELD')) {
  const old = (s, f) => ['partition_element_record_bbox', 'partition_family_instance_turned_box', 'partition_beam_box_along_axis'].includes(s) && /^partial\b/.test(f); let n = 0, missed = 0, leak = 0; const kinds = {};
  for (const p of E.DL_HELD.split(':')) { const r = read(p), by = {}; r.rows.forEach(x => { (by[x[0]] || (by[x[0]] = {}))[x[2]] = x[3]; });
    for (const g in by) { const s = by[g].BodySource || '', f = by[g].SavedMeshRefusal || ''; if (!/bbox$|_box$|_box_along_axis$|_column_cut$/.test(s) || !f || /^(no_saved_|no_triangles|not_a_candidate|not_offered)/.test(f)) continue;
      n++; if (!SB.readerRefused(s, f)) leak++; if (!old(s, f)) { missed++; const k = r.cls[g] + ' ' + s.replace('partition_', '') + ' "' + f.replace(/\d{2,}/g, '#').slice(0, 45) + '"'; kinds[k] = (kinds[k] || 0) + 1; } } }
  say('DL3', `boxes in place of a held shape=${n}, passed as real by the rule=${leak}`, !n ? 'INCONCLUSIVE' : leak ? 'FAIL' : 'PASS'); say('RED_a', `the rule as it was misses ${missed}: ${JSON.stringify(kinds)}`, missed ? 'PASS' : 'FAIL');
} else say('DL3', 'no DL_HELD', 'INCONCLUSIVE');
if (have('DL_PAGE') && have('DL_PAGE_IFC')) {
  const t = fs.readFileSync(E.DL_PAGE, 'utf8'), m = /§RVT_DECISIONS_VERDICT file=\S.*? (elements=\d+ saved_shape=.*)/.exec(t), pr = read(E.DL_PAGE_IFC), out = {}, seen = new Set(pr.rows.map(x => x[0])); seen.forEach(g => { if (pr.aside[g]) out[pr.aside[g]] = (out[pr.aside[g]] || 0) + 1; });
  const w = last(SB.decisions('p', pr.rows.filter(x => !pr.aside[x[0]]), g => pr.cls[g])).replace(/^.*? (elements=\d+ )/, '$1');
  const num = (l, k) => +((new RegExp(k + '=(\\d+)').exec(l) || [])[1] || NaN), word = l => (/\] (OK|WARN|FAIL)/.exec(l) || [])[1], ghosts = +((/§GHOST_ADMISSION skipped=(\d+)/.exec(t) || [])[1] || 0), pg = m ? m[1] : '';
  const eq = ['saved_shape', 'refused', 'not_looked_at'].every(k => num(pg, k) === num(w, k)) && word(pg) === word(w) && num(w, 'elements') - num(pg, 'elements') === ghosts;
  say('DL4', `page: ${pg.slice(0, 230) || 'NO VERDICT LINE'} | here: ${w.slice(0, 230)} | set aside: ${JSON.stringify(out)}, no body by the page's own §GHOST_ADMISSION=${ghosts}`, m && eq ? 'PASS' : 'FAIL');
} else say('DL4', 'no page log given', 'INCONCLUSIVE');
console.log(`§W_RVT_DECISION_LOG verdict=${!judged ? 'INCONCLUSIVE' : fails.length ? 'FAIL ' + fails.join(',') : 'PASS' + (open.length ? ' (partial; not judged: ' + open.join(',') + ')' : '')} judged=${judged}`);
process.exitCode = !judged ? 2 : fails.length ? 1 : 0;
