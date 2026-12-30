#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-SIL-FAST (bim-compiler prompts/BROWSER_SCALE_GROWTH.md §SIL_FAST, 2026-12-11)
// ISSUE it proves or disproves: "streaming got 5x slower after 2026-08-15" — the CPU profile of a Hospital load put ~7.9 s in
// §DUCT_SILHOUETTE (_weld's string keys 2.46 s, wmed's object sorts 3.3 s) — AND that the faster weld/median change NO output.
// For EVERY geometry of a real geometry DB (decoded exactly as scene.js blobToGeometry: Y/Z swap, Uint32 faces, area-weighted
// vertex normals), the OLD and NEW silhouette_refine.js run silMeasure + silRefine on identical inputs; outputs must be
// byte-identical: measure fields, refined position / index / normal arrays, the refined-or-not decision, and the final stats.
//   WRONG any difference, or NEW not faster.  INCONCLUSIVE 0 geometries, or 0 refined (nothing judged).  PASS otherwise.
// USE: node viewer/tests/witness_sil_fast.js OLD_silhouette_refine.js GEO_DB [MAX]      Read the log after every run.
'use strict';
const fs = require('fs'), path = require('path');
const initSqlJs = require(path.join(__dirname, '../../node_modules/sql.js'));
const fresh = (p) => { delete require.cache[require.resolve(p)]; return require(p); };
const [OLDP, GEO, MAX] = process.argv.slice(2);
const OLD = fresh(path.resolve(OLDP)), NEW = fresh(path.resolve(__dirname, '../silhouette_refine.js'));
function normals(pos, idx) {   // deterministic area-weighted vertex normals (inputs only need to be the same for both sides)
  const n = new Float32Array(pos.length);
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { n[k] += nx; n[k + 1] += ny; n[k + 2] += nz; }
  }
  for (let i = 0; i < n.length; i += 3) { const L = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= L; n[i + 1] /= L; n[i + 2] /= L; }
  return n;
}
const same = (a, b) => { if (!a && !b) return true; if (!a || !b || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false; return true; };
(async () => {
  const SQL = await initSqlJs(), db = new SQL.Database(fs.readFileSync(GEO));
  const st = db.prepare('SELECT geometry_hash, vertices, faces FROM component_geometries'); let n = 0, refined = 0, diff = 0, tOld = 0, tNew = 0, firstDiff = '';
  OLD.resetStats(); NEW.resetStats();
  while (st.step() && (!MAX || n < +MAX)) {
    const [h, vb, fb] = st.get(); if (!vb || !fb || vb.byteLength < 36) continue;
    const v = new Float32Array(vb.buffer.slice(vb.byteOffset, vb.byteOffset + vb.byteLength)), f = new Uint32Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.byteLength));
    const pos = new Float32Array(v.length); for (let i = 0; i < v.length; i += 3) { pos[i] = v[i]; pos[i + 1] = v[i + 2]; pos[i + 2] = -v[i + 1]; }
    const nor = normals(pos, f); n++;
    let t = process.hrtime.bigint(); const mo = OLD.silMeasure(pos, f), ro = OLD.silRefine(pos, f, nor); tOld += Number(process.hrtime.bigint() - t);
    t = process.hrtime.bigint(); const mn = NEW.silMeasure(pos, f), rn = NEW.silRefine(pos, f, nor); tNew += Number(process.hrtime.bigint() - t);
    let ok = JSON.stringify(mo) === JSON.stringify(mn) && !!ro === !!rn;
    if (ok && ro) { refined++; ok = same(ro.position, rn.position) && same(ro.index, rn.index) && same(ro.normal, rn.normal); }
    if (!ok) { diff++; if (!firstDiff) firstDiff = h; }
  }
  const so = JSON.stringify(OLD.stats(), (k, x) => k === 'ms' ? 0 : x), sn = JSON.stringify(NEW.stats(), (k, x) => k === 'ms' ? 0 : x);
  if (so !== sn) diff++;
  console.log(`§W_SIL_FAST geoms=${n} refined=${refined} diffs=${diff}${firstDiff ? ' firstDiff=' + firstDiff : ''} statsEqual=${so === sn} oldMs=${(tOld / 1e6).toFixed(0)} newMs=${(tNew / 1e6).toFixed(0)}`);
  const v = diff ? 'WRONG' : (!n || !refined) ? 'INCONCLUSIVE' : tNew >= tOld ? 'WRONG' : 'PASS';
  console.log(`§W_SIL_FAST_VERDICT ${v}` + (tNew >= tOld && !diff ? ' (not faster)' : ''));
  process.exit(v === 'PASS' ? 0 : v === 'WRONG' ? 1 : 2);
})();
