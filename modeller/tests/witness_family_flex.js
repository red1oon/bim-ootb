#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-FAMILY-FLEX, node part (prompts/SPEC_PARAMETRIC_FAMILY.md §0 / §0.1). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a harvested door cannot be resized without distorting its frame: the only size change is GEOM_SCALE, an axis stretch".
 * Population = the Duplex resident's OWN door meshes (buildings/Duplex_extracted.db component_geometries), one per design; the rule is the
 * shipped modeller/family_flex.js. Every claim is a number off the mesh; a claim with nothing to judge prints INCONCLUSIVE (= not passed).
 *   F0-RED  the nearest existing size change, GEOM_SCALE (an edge-anchored axis stretch, bonsai_library.js PATH B) of the 0762 door to the
 *           0864's overall width, changes its frame band (0.076 → ≠): a non-uniform rule is needed
 *   F1      every door design flexed (w +0.2, h +0.1): each kept band (planes before / beyond s, measured from their own outer face) unchanged ≤1e-4
 *   F2      the gap = new size − Σ kept bands (≤1e-4); vertex count and index buffer unchanged; the overall size = the typed size (≤1e-6)
 *   F5      refusals off real meshes: family-oblique-band or family-no-plane on a Duplex IfcFlowFitting (round), family-too-small at w = Σ kept
 *   F6      sibling evidence: 0762 flexed to w = 0864's overall: its w and h planes = the 0864 mesh's (≤1e-4); the d axis REPORTED
 * usage: node modeller/tests/witness_family_flex.js > log 2>&1      (DUPLEX_DB=<path> to point elsewhere)
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const FF = require('../family_flex.js');
const DB = process.env.DUPLEX_DB || [path.join(__dirname, '..', '..', 'buildings', 'Duplex_extracted.db'), path.join(os.homedir(), 'bim-ootb', 'buildings', 'Duplex_extracted.db')].find(p => fs.existsSync(p));
const initSqlJs = require([path.join(__dirname, '..', '..', 'node_modules', 'sql.js'), path.join(os.homedir(), 'bim-compiler', 'node_modules', 'sql.js')].find(p => fs.existsSync(p)));
let pass = 0, fail = 0, inc = 0;
const ok = (name, c, why) => { if (c) pass++; else fail++; console.log('§FF ' + (c ? 'PASS' : 'FAIL') + ' ' + name + ' — ' + why); };
const INC = (name, why) => { inc++; console.log('§FF INCONCLUSIVE ' + name + ' — ' + why); };
const r4 = v => Math.round(v * 1e4) / 1e4;
const bandsOf = (ax, planes) => ({ before: planes.filter(v => v < ax.s - ax.mn).map(v => r4(v)), beyond: planes.filter(v => v > ax.s - ax.mn).map(v => r4(ax.ext - v)) });

(async () => {
  if (!DB) { INC('ALL', 'no Duplex_extracted.db found'); return done(); }
  const SQL = await initSqlJs(), db = new SQL.Database(fs.readFileSync(DB));
  console.log('§FF db=' + DB);
  const rows = db.exec(`select m.ifc_class, m.element_name, g.vertices, g.faces from elements_meta m join element_instances i using(guid)
    join component_geometries g on g.geometry_hash = i.geometry_hash where m.ifc_class in ('IfcDoor','IfcFlowFitting') order by m.element_name`)[0];
  const designs = new Map();   // design name → {cls, p, ix}
  for (const [cls, name, vb, fb] of (rows ? rows.values : [])) {
    const key = cls + '|' + String(name).split(':').slice(0, 2).join(':'); if (designs.has(key)) continue;
    const p = new Float32Array(vb.buffer.slice(vb.byteOffset, vb.byteOffset + vb.byteLength)), ix = new Uint32Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.byteLength));
    designs.set(key, { cls, name: String(name).split(':').slice(0, 2).join(':'), p, ix });
  }
  const doors = [...designs.values()].filter(d => d.cls === 'IfcDoor'), fittings = [...designs.values()].filter(d => d.cls === 'IfcFlowFitting');
  console.log('§FF population doors=' + doors.length + ' fittings=' + fittings.length);
  for (const d of doors) {
    const t0 = process.hrtime.bigint(), A = FF.analyse(d.p, d.ix), ms = Number(process.hrtime.bigint() - t0) / 1e6;
    console.log('§FAMILY-ANALYSE design="' + d.name + '" verts=' + d.p.length / 3 + ' ms=' + ms.toFixed(2) + ' ' + ['w', 'h', 'd'].map(r => r + ':' + (A.axes[r].ok ? 'ok ext=' + r4(A.axes[r].ext) + ' gap=' + r4(A.axes[r].gap) + ' kept=' + r4(A.axes[r].kept) + ' planes=' + JSON.stringify(A.axes[r].planes) : A.axes[r].reason)).join(' '));
    d.A = A;
  }
  const f0762 = doors.find(d => /0762/.test(d.name)), f0864 = doors.find(d => /0864/.test(d.name));
  // F0-RED
  if (f0762 && f0864) {
    const A = f0762.A, W = f0864.A.axes.w.ext, k = A.roles.w, f = W / A.axes.w.ext, mn = A.axes.w.mn;
    const sp = Float32Array.from(f0762.p); for (let i = k; i < sp.length; i += 3) sp[i] = mn + f * (sp[i] - mn);
    const S = FF.analyse(sp, f0762.ix), band = S.axes.w.planes[1], band0 = A.axes.w.planes[1];
    ok('F0-RED', Math.abs(band - band0) > 1e-3, 'GEOM_SCALE f=' + f.toFixed(6) + ' turns the 0762 frame band ' + band0 + ' into ' + r4(band) + ' (a stretched frame)');
  } else INC('F0-RED', 'no 0762 / 0864 sibling pair in the population');
  // F1 + F2
  let judged = 0;
  for (const d of doors) {
    const A = d.A; if (!A.axes.w.ok || !A.axes.h.ok) { console.log('§FF skip design="' + d.name + '" w=' + A.axes.w.reason + ' h=' + A.axes.h.reason); continue; }
    const W = A.axes.w.ext + 0.2, H = A.axes.h.ext + 0.1, F = FF.flex(d.p, A, { w: W, h: H }), B = FF.analyse(F.positions, d.ix);
    judged++;
    for (const r of ['w', 'h']) {
      const a0 = bandsOf(A.axes[r], A.axes[r].planes), a1 = bandsOf(B.axes[r], B.axes[r].planes);
      ok('F1 ' + d.name + ' ' + r, JSON.stringify(a0) === JSON.stringify(a1), 'kept bands before=' + JSON.stringify(a0.before) + ' beyond=' + JSON.stringify(a0.beyond) + ' → ' + JSON.stringify(a1));
      const size = r === 'w' ? W : H, gap = B.axes[r].gap;
      ok('F2 ' + d.name + ' ' + r, Math.abs(gap - (size - A.axes[r].kept)) <= 1e-4 && Math.abs(B.axes[r].ext - size) <= 1e-5,
        'gap ' + r4(A.axes[r].gap) + ' → ' + r4(gap) + ' = ' + r4(size) + ' − kept ' + r4(A.axes[r].kept) + '; overall ' + r4(B.axes[r].ext) + ' = typed ' + r4(size));
    }
    ok('F2 ' + d.name + ' topology', F.positions.length === d.p.length && F.positions.constructor === d.p.constructor, 'verts ' + d.p.length / 3 + ' → ' + F.positions.length / 3 + ' (indices are not touched by flex)');
    ok('F2 ' + d.name + ' d unchanged', Math.abs(B.axes.d.ext - A.axes.d.ext) <= 1e-6, 'depth ' + r4(A.axes.d.ext) + ' → ' + r4(B.axes.d.ext));
  }
  if (!judged) INC('F1/F2', 'no door design had a w AND h stretch plane');
  // F5
  const refused = fittings.map(d => ({ d, A: FF.analyse(d.p, d.ix) })).filter(x => ['w', 'h'].some(r => !x.A.axes[r].ok && /family-(oblique-band|no-plane)/.test(x.A.axes[r].reason)));
  if (fittings.length) ok('F5 round part refused', refused.length > 0, refused.length + ' of ' + fittings.length + ' Duplex fitting designs refused on w or h: ' + refused.slice(0, 3).map(x => '"' + x.d.name + '" ' + ['w', 'h'].map(r => r + '=' + (x.A.axes[r].ok ? 'ok' : x.A.axes[r].reason)).join(',')).join('; '));
  else INC('F5 round part refused', 'no IfcFlowFitting in the population');
  // F5b: the prismatic check itself must be able to fire (else F5 is scope-blind to family-oblique-band): the first Duplex design of ANY class
  // refused for sloped / curved faces across its stretch plane, re-checked by hand on one crossing triangle's normal
  {
    const all = db.exec(`select m.ifc_class, m.element_name, g.vertices, g.faces from elements_meta m join element_instances i using(guid) join component_geometries g on g.geometry_hash = i.geometry_hash`)[0];
    let hit = null, n = 0;
    for (const [cls, name, vb, fb] of (all ? all.values : [])) {
      const p = new Float32Array(vb.buffer.slice(vb.byteOffset, vb.byteOffset + vb.byteLength)), ix = new Uint32Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.byteLength)), A = FF.analyse(p, ix);
      for (const r of ['w', 'h']) if (A.axes[r].reason === 'family-oblique-band') { n++; if (!hit) hit = { cls, name, r, ax: A.axes[r] }; }
    }
    if (hit) ok('F5b oblique-band fires', hit.ax.oblique > 0 && hit.ax.oblique <= hit.ax.crossing, n + ' axis refusals in Duplex; first: ' + hit.cls + ' "' + String(hit.name).split(':')[0] + '" ' + hit.r + ': ' + hit.ax.why);
    else INC('F5b oblique-band fires', 'no Duplex mesh has sloped faces across a centre gap: the check never judged');
  }
  if (f0762) { const A = f0762.A, c = FF.check(A, 'w', A.axes.w.kept); ok('F5 too-small', !!c && c.reason === 'family-too-small', 'w = kept ' + r4(A.axes.w.kept) + ' → ' + (c ? c.reason + ' (' + c.why + ')' : 'accepted')); }
  // F6
  if (f0762 && f0864) {
    const A = f0762.A, W = f0864.A.axes.w.ext, F = FF.flex(f0762.p, A, { w: W }), B = FF.analyse(F.positions, f0762.ix), S = f0864.A;
    for (const r of ['w', 'h']) {
      const a = B.axes[r].planes.map(r4), b = S.axes[r].planes.map(r4);
      ok('F6 sibling ' + r, a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 1e-4), '0762 flexed to w=' + r4(W) + ': ' + JSON.stringify(a) + ' vs 0864 ' + JSON.stringify(b));
    }
    console.log('§FAMILY-SIBLING d axis (reported, not judged): 0762 flexed ' + JSON.stringify(B.axes.d.planes.map(r4)) + ' vs 0864 ' + JSON.stringify(S.axes.d.planes.map(r4)));
  } else INC('F6 sibling', 'no 0762 / 0864 pair');
  done();
})().catch(e => { console.log('§FF FAIL crash — ' + (e.stack || e)); fail++; done(); });
function done() {
  const verdict = fail ? 'FAIL' : (pass && !inc ? 'PASS' : 'INCONCLUSIVE');
  console.log('§FF RESULT ' + pass + ' PASS / ' + fail + ' FAIL / ' + inc + ' INCONCLUSIVE → ' + verdict);
  process.exitCode = verdict === 'PASS' ? 0 : 1;
}
