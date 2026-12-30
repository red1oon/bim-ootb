#!/usr/bin/env node
// PROVES: modeller/host_hole.js the opening read from the hole in a wall's own mesh
/**
 * # ⚠ DO NOT REMOVE — W-HOST-HOLE (prompts/SPEC_PALETTE_LIBRARY.md §2a A). Read the log after every run.
 * ISSUE: a model that names the wall a door stands in but states no opening box (Hospital: 57 types) had every door refused for the Palette, though its walls carry the holes.
 * Node, no browser: the real page modules through node_page.js, one process per building, side by side. Claims H1 to H3: SPEC §2a.
 * Duplex is judged on its walls AS THE FILE BAKED THEM (slide_hosts.baked_hash): in the scene those holes are our own cuts, and reading them back would prove nothing.
 * RED control: HOLE_BREAK=1 reads in the page's own directions, not the wall's: Hospital must FAIL.
 */
'use strict';
const cp = require('child_process'), fs = require('fs'), H = require('../host_hole.js'), T = '§HOST-HOLE ';
let pass = 0, fail = 0, inc = 0; const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); };

async function one(key) {
  const P = await require('./node_page.js').page({ also: ['designer_palette.js'] }), w = window, L = w.Bonsai.library, ID = w.Bonsai.itemdrag, op = await P.openResident(key); if (!op) return { why: 'served geometry not found' };
  const q = s => { try { const r = op.db.exec(s); return r.length ? r[0].values : []; } catch (e) { return []; } }, fbg = w.__arcFidByGuid, host = Object.fromEntries(q('SELECT filling_guid, host_guid FROM rel_fills_host')), auth = {}, baked = Object.fromEntries(q('SELECT host_guid, baked_hash FROM slide_hosts'));
  q('SELECT filling_guid, x0, y0, z0, x1, y1, z1 FROM slide_openings').forEach(v => { auth[v[0]] = v.slice(1); });
  let raw = {}; if (Object.keys(baked).length) { const g = new w.SQL.Database(fs.readFileSync(await P.geoFile(key))); raw = w.RealGeometry.resolveHashes(g, Object.values(baked)); g.close(); }
  const mesh = f => { const m = P.mesh(f), g = m && m.geometry; if (!g) return null; const p = g.attributes.position.array; return { p, i: g.index ? g.index.array : Uint32Array.from({ length: p.length / 3 }, (_, k) => k) }; };
  const R = []; w.DesignerPalette.componentTypes(op.db).forEach(t => t.guids.forEach(g => {
    const r = { type: t.name }, f = fbg[g], h = host[g], hf = h && fbg[h]; R.push(r); if (f == null || hf == null) { r.no = 'no wall in the scene'; return; }
    let W = mesh(hf); if (baked[h]) { const x = raw[baked[h]]; if (!x) { r.no = 'baked wall not found'; return; } L.registerRealGeometry([Object.assign({ hash: baked[h] }, x, { v: x.positions, f: x.faces })]); const o = L.foldInsert({ id: hf, parameters: Object.assign({}, ID._insertParams(hf), { realGeomHash: baked[h] }) }); W = { p: o.positions, i: o.indices }; r.baked = true; }
    const o = H.read(W, mesh(f)); if (!o.ok) { r.no = o.reason; return; }
    const u = auth[g], k = Math.abs(Math.cos(o.yaw)) > 0.7 ? 1 : 0, n = /(\d{3,4})(?:mm|w)?\s*x\s*(\d{3,4})/.exec(t.name); r.w = o.w; r.h = o.h;
    if (u) r.auth = Math.max(Math.abs(o.w - Math.abs(u[3 + k] - u[k])), Math.abs(o.h - Math.abs(u[5] - u[2]))); if (n) r.name = Math.max(Math.abs(o.w - n[1] / 1000), Math.abs(o.h - n[2] / 1000));
  }));
  return { R };
}
// a wall 4 x 0.2 x 3 with a hole through it (rings of [along, up]), turned by deg; and a part w x h standing at its middle
function made(deg, holeRing, part) {
  const S = window.THREE, s = new S.Shape([[0, 0], [4, 0], [4, 3], [0, 3]].map(p => new S.Vector2(...p))); if (holeRing) s.holes.push(new S.Path(holeRing.map(p => new S.Vector2(...p))));
  const up = new S.Matrix4().makeRotationX(Math.PI / 2), turn = new S.Matrix4().makeRotationZ(deg * Math.PI / 180).setPosition(100, 50, 7), g = new S.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }).applyMatrix4(up).applyMatrix4(turn), b = new S.BoxGeometry(part[1] - part[0], 0.1, part[3] - part[2]).translate((part[0] + part[1]) / 2, -0.1, (part[2] + part[3]) / 2).applyMatrix4(turn);
  const m = x => { const p = x.attributes.position.array; return { p, i: x.index ? x.index.array : Uint32Array.from({ length: p.length / 3 }, (_, k) => k) }; }; return H.read(m(g), m(b));
}
if (process.argv[2]) { if (process.env.HOLE_BREAK) { const a = H.read; let src = fs.readFileSync(require.resolve('../host_hole.js'), 'utf8').replace('var yaw = acrossOf(wall.p, wall.i);', 'var yaw = acrossOf(wall.p, wall.i); yaw = Math.round(yaw / (Math.PI / 2)) * Math.PI / 2;'); const m = { exports: {} }; new Function('module', 'exports', src)(m, m.exports); H.read = m.exports.read; if (H.read === a) process.exit(3); }
  one(process.argv[2]).then(o => process.stdout.write('\n@@' + JSON.stringify(o) + '\n', () => process.exit(0))).catch(e => { console.error(e && e.stack || e); process.exit(1); }); }
else (async () => {
  const keys = ['Duplex', 'SampleHouse', 'Hospital'], got = {}; await Promise.all(keys.map(k => new Promise(res => cp.execFile(process.execPath, [__filename, k], { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 180000 }, (e, so, se) => { const m = /\n@@(.*)\n/.exec(so || ''); got[k] = m ? JSON.parse(m[1]) : { broken: String(se || e).slice(-300) }; res(); }))));
  const mx = (A, k) => A.reduce((s, r) => Math.max(s, r[k]), 0);
  for (const k of keys) {
    const g = got[k]; if (g.broken) { chk(k + ' RUN', false, g.broken); continue; } if (g.why) { inc++; console.log(T + 'INCONCLUSIVE ' + k + ' | ' + g.why); continue; }
    const ok = g.R.filter(r => !r.no), A = ok.filter(r => r.auth != null), N = ok.filter(r => r.name != null), no = {}; g.R.filter(r => r.no).forEach(r => { no[r.no] = (no[r.no] || 0) + 1; });
    if (k !== 'Hospital') chk('H1 ' + k + ': the hole read = the authored opening (1 mm)', A.length > 0 && A.every(r => r.baked && r.auth <= 1e-3), 'judged=' + A.length + ' on baked walls=' + A.filter(r => r.baked).length + ' largest difference=' + mx(A, 'auth').toFixed(5) + ' m');
    // the names are the file's own words: a hole read elsewhere (another door, the wall's end) would not carry them
    const far = N.filter(r => r.name > 5e-3); chk('H2 ' + k + ': the hole read = the size its type names (5 mm; a hole a little wider is counted, up to 2 cm in 2 % of them)', N.length > 0 && far.length <= 0.02 * N.length && mx(N, 'name') <= 0.02 && (k !== 'Hospital' || ok.length >= 400), 'occurrences=' + g.R.length + ' read=' + ok.length + ' within 5 mm=' + (N.length - far.length) + ' of ' + N.length + ' largest=' + mx(N, 'name').toFixed(4) + ' not read=' + JSON.stringify(no));
  }
  await require('./node_page.js').page({});
  const rect = [[1.5, 0.5], [2.5, 0.5], [2.5, 2.5], [1.5, 2.5]], L = [[1.5, 0.5], [2.5, 0.5], [2.5, 1.6], [2.2, 1.6], [2.2, 2.5], [1.5, 2.5]], t = made(33.7, rect, [1.45, 2.55, 0.45, 2.55]);
  chk('H3a a made wall turned 33.7 degrees: 1.000 x 2.000, sill 0.500', t.ok && Math.abs(t.w - 1) < 1e-4 && Math.abs(t.h - 2) < 1e-4 && Math.abs(t.openingBox.c1[2] - t.hostBox[4] - 0.5) < 1e-4 && Math.abs(t.hostBox[1] - t.hostBox[0] - 0.2) < 1e-4, t.ok ? 'w=' + t.w.toFixed(4) + ' h=' + t.h.toFixed(4) : t.reason);
  [['no-hole', null, [1.5, 2.5, 0.5, 2.5]], ['hole-not-a-rectangle', L, [1.5, 2.5, 0.5, 2.5]], ['hole-larger-than-part', rect, [1.7, 2.3, 0.8, 2.2]]].forEach(([want, ring, part]) => { const r = made(33.7, ring, part); chk('H3b refused: ' + want, !r.ok && r.reason === want, r.ok ? 'read ' + r.w.toFixed(3) + ' x ' + r.h.toFixed(3) : r.reason + ': ' + r.why); });
  const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2);
})();
