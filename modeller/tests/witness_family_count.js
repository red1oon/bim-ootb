#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-FAMILY-COUNT, node part (prompts/SPEC_PARAMETRIC_FAMILY.md §1). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a railing made longer stretches the gap between two balusters instead of adding balusters: the §0 rule has no notion of repeated pieces".
 * Population = the public residents' OWN meshes (buildings/<B>_extracted.db component_geometries): Clinic's level guard rail (the spike), Duplex's
 * guard rail (a stair rail: must be refused), the first Clinic mesh with an accepted run on h (class-blind check). The rule is the shipped
 * modeller/family_flex.js, or FF_PATH=<file> (e.g. main's, for the RED). Every claim is a number off the mesh; a claim that judged nothing prints
 * INCONCLUSIVE (= not passed).
 *   C1  Clinic level rail: w = ext + 0.5 → the baluster run holds ⌊(span + 0.5)/P⌋ + 1 pieces (re-analysed off the result); w = ext − 0.3 → likewise;
 *       w = ext → the input unchanged (no new indices, positions byte-identical)
 *   C2  every piece of the new run is an exact copy of the source's first baluster; the off-pitch end pieces keep their shape
 *   C3  every step of the new run = P (≤1e-4); start gap as measured (≤1e-4); end gap ≥ measured and < measured + P
 *   C4  overall w = typed (≤1e-5); the rest's kept bands unchanged (≤1e-4); h and d extents unchanged
 *   C6  w below the least size → family-count-too-small (names it); the least size itself → n' = 2
 *   C7  Duplex guard rail (stair rail) refused on w: family-oblique-band, naming its crossing faces
 *   C8  class-blind on h: the first Clinic mesh whose h holds an accepted run grows by count on h (n' by C1's formula, pitch kept)
 *   CENSUS  per building: meshes, meshes with runs, accepted / refused per axis (logged, not judged)
 * usage: node modeller/tests/witness_family_count.js > log 2>&1      (FF_PATH=<family_flex.js> to judge another build)
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const FF = require(process.env.FF_PATH ? path.resolve(process.env.FF_PATH) : '../family_flex.js');
const find = b => [path.join(__dirname, '..', '..', 'buildings', b + '_extracted.db'), path.join(os.homedir(), 'bim-ootb', 'buildings', b + '_extracted.db')].find(p => fs.existsSync(p) && fs.statSync(p).size > 0);
const initSqlJs = require([path.join(__dirname, '..', '..', 'node_modules', 'sql.js'), path.join(os.homedir(), 'bim-compiler', 'node_modules', 'sql.js')].find(p => fs.existsSync(p)));
let pass = 0, fail = 0, inc = 0;
const ok = (name, c, why) => { if (c) pass++; else fail++; console.log('§FC ' + (c ? 'PASS' : 'FAIL') + ' ' + name + ' — ' + why); };
const INC = (name, why) => { inc++; console.log('§FC INCONCLUSIVE ' + name + ' — ' + why); };
const r4 = v => Math.round(v * 1e4) / 1e4;
const arr = (vb, fb) => [new Float32Array(vb.buffer.slice(vb.byteOffset, vb.byteOffset + vb.byteLength)), new Uint32Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.byteLength))];

// the rule-independent measurement: pieces (welded 1e-4, joined by triangles), each with its bbox and its translation-free shape string
function measurePieces(p, ix) {
  const nv = p.length / 3, par = Int32Array.from({ length: nv }, (_, i) => i), fd = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; }, un = (a, b) => { a = fd(a); b = fd(b); if (a !== b) par[b] = a; };
  const q = v => Math.round(v / 1e-4), at = new Map();
  for (let i = 0; i < nv; i++) { const k = q(p[3 * i]) + ',' + q(p[3 * i + 1]) + ',' + q(p[3 * i + 2]); if (at.has(k)) un(at.get(k), i); else at.set(k, i); }
  for (let t = 0; t < ix.length; t += 3) { un(ix[t], ix[t + 1]); un(ix[t], ix[t + 2]); }
  const m = new Map();
  for (let i = 0; i < nv; i++) { const r = fd(i); if (!m.has(r)) m.set(r, { v: [], b: [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity] }); const P = m.get(r); P.v.push(i); for (let k = 0; k < 3; k++) { const x = p[3 * i + k]; P.b[2 * k] = Math.min(P.b[2 * k], x); P.b[2 * k + 1] = Math.max(P.b[2 * k + 1], x); } }
  const out = [...m.values()]; out.forEach(P => { P.shape = P.v.map(i => q(p[3 * i] - P.b[0]) + ',' + q(p[3 * i + 1] - P.b[2]) + ',' + q(p[3 * i + 2] - P.b[4])).sort().join(';'); });
  return out;
}
// the pieces of one shape on one line along k (min of the two other axes equal ≤1e-4), sorted along k
function line(pcs, shape, k, o) { return pcs.filter(P => P.shape === shape && [0, 1, 2].every(a => a === k || Math.abs(P.b[2 * a] - o[a]) <= 1e-4)).sort((a, b) => a.b[2 * k] - b.b[2 * k]); }

(async () => {
  const SQL = await initSqlJs(), dbs = {};
  for (const b of ['Clinic', 'Duplex']) { const f = find(b); if (f) { dbs[b] = new SQL.Database(fs.readFileSync(f)); console.log('§FC db ' + b + '=' + f); } }
  console.log('§FC rule=' + (process.env.FF_PATH || 'modeller/family_flex.js (this build)'));
  const mesh = (b, h) => { const r = dbs[b] && dbs[b].exec("select vertices, faces from component_geometries where geometry_hash='" + h + "'")[0]; return r ? arr(...r.values[0]) : null; };
  // the spike's railing, by rule: the first Clinic IfcRailing mesh whose w plan holds a run the rule accepts (the branch's analyse) — a name is only logged
  const pickRail = () => { if (!dbs.Clinic) return null; const R = dbs.Clinic.exec(`select m.element_name, g.geometry_hash, g.vertices, g.faces from elements_meta m join element_instances i using(guid) join component_geometries g on g.geometry_hash = i.geometry_hash where m.ifc_class = 'IfcRailing' group by g.geometry_hash order by g.geometry_hash`)[0];
    const NEW = require('../family_flex.js');
    for (const [name, h, vb, fb] of (R ? R.values : [])) { const [p, ix] = arr(vb, fb), A = NEW.analyse(p, ix); if (A.axes.w.ok && A.axes.w.runs) return { name, h, p, ix, A }; } return null; };
  const rail = pickRail();
  if (!rail) { INC('C1-C6', 'no Clinic railing with an accepted w run (Clinic_extracted.db missing?)'); }
  else {
    const NEW = require('../family_flex.js'), R0 = rail.A.axes.w.runs[0], k = rail.A.roles.w, ext = rail.A.axes.w.ext, b0 = rail.A.bbox;
    const tpl = measurePieces(rail.p, rail.ix).find(P => Math.abs(P.b[2 * k] - R0.first) <= 1e-6), o = [tpl.b[0], tpl.b[2], tpl.b[4]];
    const src = line(measurePieces(rail.p, rail.ix), tpl.shape, k, o), stepsSrc = src.slice(1).map((P, i) => P.b[2 * k] - src[i].b[2 * k]);
    // the source run as measured here (independent of the rule): the longest stretch of equal steps
    let best = [0, 0]; for (let i = 0; i < stepsSrc.length;) { let j = i; while (j + 1 < stepsSrc.length && Math.abs(stepsSrc[j + 1] - stepsSrc[i]) <= 1e-4) j++; if (j - i + 1 > best[1] - best[0]) best = [i, j + 1]; i = j + 1; }
    const run0 = src.slice(best[0], best[1] + 1), P = (run0[run0.length - 1].b[2 * k] - run0[0].b[2 * k]) / (run0.length - 1), span = run0[run0.length - 1].b[2 * k] - run0[0].b[2 * k];
    const startGap = run0[0].b[2 * k] - b0[2 * k], endGap = b0[2 * k + 1] - run0[run0.length - 1].b[2 * k + 1], ends = src.filter(Pc => !run0.includes(Pc));
    console.log('§FAMILY-ANALYSE design="' + rail.name + '" hash=' + rail.h + ' verts=' + rail.p.length / 3 + ' pieces=' + rail.A.pieces + ' w ext=' + r4(ext) + ' run n=' + run0.length + ' P=' + P.toFixed(5) + ' span=' + r4(span) +
      ' startGap=' + r4(startGap) + ' endGap=' + r4(endGap) + ' off-pitch same-shape pieces=' + ends.length + ' rest kept=' + r4(rail.A.axes.w.kept) + ' s=' + r4(rail.A.axes.w.s - rail.A.axes.w.mn));
    const T = (W) => { const A = FF.analyse(rail.p, rail.ix), bad = FF.check(A, 'w', W); if (bad) return { bad }; const F = FF.flex(rail.p, A, { w: W }, rail.ix), ix = F.indices || rail.ix, pcs = measurePieces(F.positions, ix), bb = FF.bboxOf(F.positions);
      const o1 = o.slice(); o1[k] = 0; const ln = line(pcs, tpl.shape, k, o1);
      return { F, ix, pcs, bb, ln, A }; };
    for (const d of [0.5, -0.3]) {
      const W = ext + d, r = T(W), want = Math.floor((span + d) / P + 1e-4 / P) + 1;
      if (r.bad) { ok('C1 w=' + r4(W), false, 'refused ' + r.bad.reason + ': ' + r.bad.why); continue; }
      // the run of the result: same-shape pieces on the line from the first one past the start gap, at whole multiples of P from it (the off-pitch end pieces ride their side)
      const first = r.ln.length ? r.ln.find(Pc => Pc.b[2 * k] >= r.bb[2 * k] + startGap - 1e-4) : null, inRun = first ? r.ln.filter(Pc => Pc.b[2 * k] >= first.b[2 * k] - 1e-9 && Math.abs(((Pc.b[2 * k] - first.b[2 * k]) / P) - Math.round((Pc.b[2 * k] - first.b[2 * k]) / P)) * P <= 1e-4) : [];
      ok('C1 w=' + r4(W) + ' count', inRun.length === want, 'run pieces ' + run0.length + ' → ' + inRun.length + ' (want ⌊(' + r4(span) + (d > 0 ? ' + ' : ' − ') + Math.abs(d) + ')/' + P.toFixed(4) + '⌋ + 1 = ' + want + '); verts ' + rail.p.length / 3 + ' → ' + r.F.positions.length / 3 + '; same-shape pieces on the line ' + src.length + ' → ' + r.ln.length);
      const isCopy = inRun.every(Pc => Pc.shape === tpl.shape) && inRun.length > 0;
      ok('C2 w=' + r4(W) + ' copies', isCopy && ends.length === r.ln.length - inRun.length, inRun.length + ' run pieces, every one the source baluster\'s shape: ' + isCopy + '; off-pitch end pieces of that shape ' + ends.length + ' → ' + (r.ln.length - inRun.length));
      const st = inRun.slice(1).map((Pc, i) => Pc.b[2 * k] - inRun[i].b[2 * k]), sg = inRun.length ? inRun[0].b[2 * k] - r.bb[2 * k] : NaN, eg = inRun.length ? r.bb[2 * k + 1] - inRun[inRun.length - 1].b[2 * k + 1] : NaN;
      ok('C3 w=' + r4(W) + ' pitch', st.length > 0 && st.every(x => Math.abs(x - P) <= 1e-4) && Math.abs(sg - startGap) <= 1e-4 && eg >= endGap - 1e-4 && eg < endGap + P - 1e-6,
        'steps ' + JSON.stringify([...new Set(st.map(x => x.toFixed(4)))]) + ' (P ' + P.toFixed(4) + '); start gap ' + r4(startGap) + ' → ' + r4(sg) + '; end gap ' + r4(endGap) + ' → ' + r4(eg) + ' (< ' + r4(endGap + P) + ')');
      const B = NEW.analyse(r.F.positions, r.ix), ax0 = rail.A.axes.w, ax1 = B.axes.w, bands = (ax, pl) => ({ before: pl.filter(v => v < ax.s - ax.mn).map(r4), beyond: pl.filter(v => v > ax.s - ax.mn).map(v => r4(ax.ext - v)) });
      const k0 = bands(ax0, ax0.planes), k1 = bands(ax1, ax1.planes);
      ok('C4 w=' + r4(W) + ' rest', Math.abs((r.bb[2 * k + 1] - r.bb[2 * k]) - W) <= 1e-5 && JSON.stringify(k0) === JSON.stringify(k1) && [0, 1, 2].filter(a => a !== k).every(a => Math.abs((r.bb[2 * a + 1] - r.bb[2 * a]) - (b0[2 * a + 1] - b0[2 * a])) <= 1e-6),
        'overall ' + r4(ext) + ' → ' + r4(r.bb[2 * k + 1] - r.bb[2 * k]) + ' (typed ' + r4(W) + '); rest kept bands ' + JSON.stringify(k0) + ' → ' + JSON.stringify(k1) + '; other extents ' + [0, 1, 2].filter(a => a !== k).map(a => r4(r.bb[2 * a + 1] - r.bb[2 * a])).join(' × '));
    }
    { const A = FF.analyse(rail.p, rail.ix), F = FF.flex(rail.p, A, { w: ext }, rail.ix), same = !F.indices && F.positions.length === rail.p.length && F.positions.every((v, i) => v === rail.p[i]);
      ok('C1 w=ext identity', same, 'w = ext (' + r4(ext) + '): new indices ' + !!F.indices + ', positions byte-identical ' + same); }
    // C6
    { const least = ext - span + P, A = FF.analyse(rail.p, rail.ix), lo = FF.check(A, 'w', least - 0.05), at = FF.check(A, 'w', least + 1e-6);
      const F = at ? null : FF.flex(rail.p, A, { w: least + 1e-6 }, rail.ix), n2 = F && F.counts ? F.counts[0].n : null;
      ok('C6 too small', !!lo && lo.reason === 'family-count-too-small' && /least w is/.test(lo.why) && !at && n2 === 2,
        'w = ' + r4(least - 0.05) + ' → ' + (lo ? lo.reason + ' (' + lo.why + ')' : 'ACCEPTED') + '; w = the least ' + r4(least) + ' → ' + (at ? at.reason : 'accepted, n\' = ' + n2)); }
  }
  // C7 the Duplex stair guard rail: refused, named, never distorted
  { const R = dbs.Duplex && dbs.Duplex.exec(`select m.element_name, g.geometry_hash, g.vertices, g.faces from elements_meta m join element_instances i using(guid) join component_geometries g on g.geometry_hash = i.geometry_hash where m.ifc_class = 'IfcRailing' group by g.geometry_hash order by g.geometry_hash`)[0];
    const gr = R ? R.values.map(([n, h, vb, fb]) => ({ n, h, m: arr(vb, fb) })).filter(x => x.m[0].length / 3 > 1000) : [];
    if (!gr.length) INC('C7 stair rail refused', 'no Duplex railing with > 1000 vertices (the guard rails)');
    for (const g of gr) { const A = FF.analyse(g.m[0], g.m[1]), c = FF.check(A, 'w', A.axes.w.ext + 0.5);
      ok('C7 ' + g.h + ' refused', !!c && c.reason === 'family-oblique-band', '"' + g.n + '" w + 0.5 → ' + (c ? c.reason + ' (' + c.why + ')' : 'ACCEPTED (would distort the sloped handrail)') + (A.axes.w.runs ? '; runs on w: ' + A.axes.w.runs.map(x => x.n + ' at ' + x.P.toFixed(4)).join(', ') : '')); } }
  // C8 class-blind on h: the first Clinic mesh (by hash) with an accepted h run
  if (dbs.Clinic) {
    const NEW = require('../family_flex.js'), R = dbs.Clinic.exec(`select m.ifc_class, m.element_name, g.geometry_hash, g.vertices, g.faces from elements_meta m join element_instances i using(guid) join component_geometries g on g.geometry_hash = i.geometry_hash group by g.geometry_hash order by g.geometry_hash`)[0];
    let hit = null; const census = { meshes: 0, withRuns: 0, w: { ok: 0, refused: 0 }, h: { ok: 0, refused: 0 } };
    for (const [cls, name, h, vb, fb] of R.values) { const [p, ix] = arr(vb, fb), A = NEW.analyse(p, ix); census.meshes++; if (A.axes.w.runs || A.axes.h.runs) census.withRuns++;
      for (const r of ['w', 'h']) if (A.axes[r].runs) census[r][A.axes[r].ok ? 'ok' : 'refused']++;
      if (!hit && A.axes.h.ok && A.axes.h.runs) hit = { cls, name, h, p, ix }; }
    console.log('§FAMILY-COUNT-CENSUS Clinic ' + JSON.stringify(census));
    if (!hit) INC('C8 count on h', 'no Clinic mesh with an accepted run on h');
    else { const A = FF.analyse(hit.p, hit.ix), Rn = NEW.analyse(hit.p, hit.ix).axes.h.runs[0], H = A.axes.h.ext + Rn.P + 0.01, want = Math.floor((Rn.last - Rn.first + Rn.P + 0.01) / Rn.P) + 1, c = FF.check(A, 'h', H);
      const F = c ? null : FF.flex(hit.p, A, { h: H }, hit.ix), B = F ? NEW.analyse(F.positions, F.indices || hit.ix) : null, R1 = B && B.axes.h.runs ? B.axes.h.runs[0] : null;
      ok('C8 count on h', !!R1 && R1.n === want && Math.abs(R1.P - Rn.P) <= 1e-4 && Math.abs(B.axes.h.ext - H) <= 1e-5, hit.cls + ' "' + String(hit.name).split(':').slice(0, 2).join(':') + '" ' + hit.h + ': h ' + r4(A.axes.h.ext) + ' → ' + r4(H) + ', run ' + Rn.n + ' → ' + (R1 ? R1.n : (c ? c.reason : 'none')) + ' (want ' + want + ') at ' + (R1 ? R1.P.toFixed(4) : '-') + ' (P ' + Rn.P.toFixed(4) + ')'); }
  }
  if (dbs.Duplex) { const NEW = require('../family_flex.js'), R = dbs.Duplex.exec(`select g.vertices, g.faces from component_geometries g`)[0]; const c = { meshes: 0, withRuns: 0, acceptedWithRuns: 0 };
    for (const [vb, fb] of R.values) { const [p, ix] = arr(vb, fb), A = NEW.analyse(p, ix); c.meshes++; if (A.axes.w.runs || A.axes.h.runs) { c.withRuns++; if ((A.axes.w.runs && A.axes.w.ok) || (A.axes.h.runs && A.axes.h.ok)) c.acceptedWithRuns++; } }
    console.log('§FAMILY-COUNT-CENSUS Duplex ' + JSON.stringify(c)); }
  console.log('§FC RESULT ' + pass + ' PASS / ' + fail + ' FAIL / ' + inc + ' INCONCLUSIVE');
  process.exitCode = fail || inc ? 1 : 0;
})();
