#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-MEP-SMOOTH-FAST (bim-compiler prompts/BROWSER_SCALE_GROWTH.md §MEP_SMOOTH_FAST, 2026-12-11)
// ISSUE it proves or disproves: "§MEP_SMOOTH_NORMALS costs 3.4 s of a Hospital load (CPU profile), mostly accessor calls" — AND
// that the faster loop writes the SAME normals. OLD = the per-geometry loop text taken verbatim from a given streaming.js (between
// `var acc = new Map(), k, i, a, b, c;` and `if (wrote) {`); NEW = A._mepSmoothSpans from this tree's streaming.js. Both run on
// minimal BufferAttribute stand-ins (getX/setXYZ over typed arrays, as three r186) for EVERY geometry of a real geometry DB, whole
// index as one span, crease 55°. Normals arrays and the wrote/kept counts must be byte-identical.
//   WRONG any difference, or NEW not faster.  INCONCLUSIVE 0 geometries or nothing written.  PASS otherwise.
// USE: node viewer/tests/witness_mep_smooth_fast.js OLD_streaming.js GEO_DB          Read the log after every run.
'use strict';
const fs = require('fs'), path = require('path');
const initSqlJs = require(path.join(__dirname, '../../node_modules/sql.js'));
const [OLDP, GEO] = process.argv.slice(2);
function Attr(arr, size) { this.array = arr; this.itemSize = size; this.count = arr.length / size; this.normalized = false; this.isInterleavedBufferAttribute = false; }
Attr.prototype.getX = function (i) { return this.array[i * this.itemSize]; };
Attr.prototype.getY = function (i) { return this.array[i * this.itemSize + 1]; };
Attr.prototype.getZ = function (i) { return this.array[i * this.itemSize + 2]; };
Attr.prototype.setXYZ = function (i, x, y, z) { const o = i * this.itemSize; this.array[o] = x; this.array[o + 1] = y; this.array[o + 2] = z; return this; };
const oldSrc = fs.readFileSync(OLDP, 'utf8'), a0 = oldSrc.indexOf('      var acc = new Map(), k, i, a, b, c;'), a1 = oldSrc.indexOf('      if (wrote) {', a0);
if (a0 < 0 || a1 < 0) { console.log('§W_MEP_FAST_VERDICT INCONCLUSIVE — old loop text not found'); process.exit(2); }
const OLD = new Function('pos', 'nor', 'idx', 'spans', 'cosCrease', 'var vertsKeptHard = 0;\n' + oldSrc.slice(a0, a1) + '\nreturn { wrote: wrote, kept: vertsKeptHard };');
const newSrc = fs.readFileSync(path.join(__dirname, '../streaming.js'), 'utf8'), n0 = newSrc.indexOf('  A._mepSmoothSpans = function'), n1 = newSrc.indexOf('\n  };\n', n0);
const A = {}; new Function('A', newSrc.slice(n0, n1 + 5))(A); const NEW = A._mepSmoothSpans;
function vnormals(p, f) { const n = new Float32Array(p.length); for (let t = 0; t + 2 < f.length; t += 3) { const a = f[t] * 3, b = f[t + 1] * 3, c = f[t + 2] * 3;
  const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const k of [a, b, c]) { n[k] += nx; n[k + 1] += ny; n[k + 2] += nz; } }
  for (let i = 0; i < n.length; i += 3) { const L = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= L; n[i + 1] /= L; n[i + 2] /= L; } return n; }
(async () => {
  const SQL = await initSqlJs(), db = new SQL.Database(fs.readFileSync(GEO)), st = db.prepare('SELECT vertices, faces FROM component_geometries');
  const cos = Math.cos(55 * Math.PI / 180); let n = 0, wrote = 0, diff = 0, tOld = 0, tNew = 0;
  while (st.step()) {
    const [vb, fb] = st.get(); if (!vb || !fb || vb.byteLength < 36) continue;
    const v = new Float32Array(vb.buffer.slice(vb.byteOffset, vb.byteOffset + vb.byteLength)), f = new Uint32Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.byteLength));
    const p = new Float32Array(v.length); for (let i = 0; i < v.length; i += 3) { p[i] = v[i]; p[i + 1] = v[i + 2]; p[i + 2] = -v[i + 1]; }
    const nr = vnormals(p, f), pos = new Attr(p, 3), idx = new Attr(f, 1), spans = [[0, f.length]];
    const nOld = new Attr(nr.slice(), 3), nNew = new Attr(nr.slice(), 3); n++;
    let t = process.hrtime.bigint(); const ro = OLD(pos, nOld, idx, spans, cos); tOld += Number(process.hrtime.bigint() - t);
    t = process.hrtime.bigint(); const rn = NEW(pos, nNew, idx, spans, cos); tNew += Number(process.hrtime.bigint() - t);
    let ok = ro.wrote === rn.wrote && ro.kept === rn.kept;
    for (let i = 0; ok && i < nOld.array.length; i++) if (!Object.is(nOld.array[i], nNew.array[i])) ok = false;
    if (!ok) diff++; wrote += rn.wrote;
  }
  console.log(`§W_MEP_FAST geoms=${n} vertsWritten=${wrote} diffs=${diff} oldMs=${(tOld / 1e6).toFixed(0)} newMs=${(tNew / 1e6).toFixed(0)}`);
  const verdict = diff ? 'WRONG' : (!n || !wrote) ? 'INCONCLUSIVE' : tNew >= tOld ? 'WRONG' : 'PASS';
  console.log('§W_MEP_FAST_VERDICT ' + verdict); process.exit(verdict === 'PASS' ? 0 : verdict === 'WRONG' ? 1 : 2);
})();
