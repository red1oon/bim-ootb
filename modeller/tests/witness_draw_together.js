#!/usr/bin/env node
// PROVES: modeller/draw_together.js every element painted once and rightly, by itself or merged
/**
 * # ⚠ DO NOT REMOVE — W-DRAW-TOGETHER (prompts/SPEC_MOVE_GRID.md §6). Read the log after every run.
 * ISSUE: one draw call for each element kept Hospital's 7,471 structural elements out of the Modeller. Merged painting may lose, double or misplace an element, or keep an old look.
 * Node, no browser: the real seed, fold and three.js through node_page.js. What a paint would draw is read INSIDE paint(): the triangles of every visible mesh, by place and colour.
 * RED control: DT_BREAK=stale (the compare before each paint answers yes always) must FAIL.
 */
'use strict';
const fs = require('fs'), path = require('path'), T = '§DRAW-TOGETHER-W ', J = JSON.stringify; let pass = 0, fail = 0;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); };
(async () => {
  const P = await require('./node_page.js').page({}), w = window, O = P.O, B = w.Bonsai, src = fs.readFileSync(path.join(P.MOD, 'draw_together.js'), 'utf8');
  (0, eval)(process.env.DT_BREAK === 'stale' ? src.replace('if (b && same(m, b))', 'if (b)') : src); const D = w.DrawTogether;
  const key = 'Hospital', geo = await P.geoFile(key); if (!geo) { console.log(T + 'verdict=INCONCLUSIVE no geometry file'); process.exit(2); }
  const db = new w.SQL.Database(fs.readFileSync(path.join(P.MOD, key + '_ARC.db'))), g = new w.SQL.Database(fs.readFileSync(geo)), pf = path.join(P.MOD, 'patches', key + '_ARC.db.sql'); if (fs.existsSync(pf)) P.applyPatch(db, fs.readFileSync(pf, 'utf8'));
  await O.setModelKey('dt_' + key);
  const r = await w.ArcEditable.seedArc(db, { structure: true, hasGroup: () => false, geoDb: g, building: key, registerGeometry: x => B.library.registerRealGeometry(x), commitGroup: (ops, gid, x) => O.commitSeedGroup(ops, gid, Object.assign({ verify: false }, x)) });
  const G = B.group(), vis = () => G.children.filter(m => m.isMesh && m.visible);
  // a painting as numbers: for each colour, triangles, area and the area-weighted middle. Merged or not, the sums must be the same.
  const sum = list => { const o = {}; list.forEach(m => { const p = m.geometry.attributes.position, ix = m.geometry.index.array, t = m.material, k = t.color.getHexString() + '/' + t.emissive.getHexString() + '/' + t.opacity, s = o[k] = o[k] || [0, 0, 0, 0, 0], a = p.array, M = m.matrix.elements;
    m.updateMatrix(); for (let i = 0; i < ix.length; i += 3) { const q = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], u = [0, 1, 2].map(d => a[q[1] + d] - a[q[0] + d]), v = [0, 1, 2].map(d => a[q[2] + d] - a[q[0] + d]), A = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
      if (!(A > 1e-12)) continue; s[0]++; s[1] += A; for (let d = 0; d < 3; d++) s[2 + d] += A * ((a[q[0] + d] + a[q[1] + d] + a[q[2] + d]) / 3 + M[12 + d]); } }); return o; };
  const diff = (a, b) => { const bad = []; new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { const x = a[k] || [0, 0, 0, 0, 0], y = b[k] || [0, 0, 0, 0, 0]; if (x[0] !== y[0] || [1, 2, 3, 4].some(i => Math.abs(x[i] - y[i]) > 1e-6 * (Math.abs(x[1]) * 100 + 1))) bad.push(k + ' ' + x.map(v => +v.toFixed(3)) + ' / ' + y.map(v => +v.toFixed(3))); }); return bad; };
  let calls = 0, drawn = null; const paint = (n, look) => { for (let i = 0; i < (n || 1); i++) D.paint(G, () => { if (i < (n || 1) - 1) return; const L = []; G.children.forEach(m => { if (m.isMesh && m.visible) L.push(m); if (m.name === 'DrawTogether') m.children.forEach(x => L.push(x)); }); calls = L.length; drawn = look === false ? null : sum(L); }); return calls; };
  const judge = (name, extra) => { const bad = diff(sum(vis()), drawn); chk(name, !bad.length, (extra || '') + ' calls=' + calls + ' colours=' + Object.keys(drawn).length + (bad.length ? ' WRONG ' + J(bad.slice(0, 3)) : '')); };
  const bytes = () => { const seen = new Set(); let n = 0; const add = a => { if (a && !seen.has(a.buffer)) { seen.add(a.buffer); n += a.buffer.byteLength; } }; G.children.forEach(m => { if (m.isMesh) { add(m.geometry.attributes.position.array); add(m.geometry.attributes.normal && m.geometry.attributes.normal.array); } }); return n; };
  const n0 = vis().length, by0 = bytes(), want = sum(vis()), kids = G.children.slice(); paint(D.QUIET + 2); const by1 = bytes();
  chk('D5 Hospital: all 14,400 held, the paint under the 8,315 calls of the architecture alone', r.structure.held === 7471 && n0 === 14400 && calls < 8315 && D.state.chunks.length > 0, 'held=' + J(r.structure).slice(0, 120) + ' visible=' + n0 + ' calls=' + calls + ' merged=' + D.state.last.merged);
  judge('D1 merged, the building is what it was: triangles, area and middle by colour'); chk('D1b and so are the elements themselves', !diff(want, sum(vis())).length, 'elements=' + vis().length);
  chk('D3 outside a paint the scene is as it was', G.children.length === kids.length && G.children.every((m, i) => m === kids[i]) && vis().length === n0, 'children=' + G.children.length);
  let left = false; try { D.paint(G, () => { throw new Error('x'); }); } catch (e) { left = true; } chk('D3b also after a paint that threw', left && vis().length === n0 && G.children.length === kids.length, 'visible=' + vis().length);
  chk('D4 one copy of positions and normals', by1 <= by0 * 1.001, 'before=' + (by0 / 1048576).toFixed(1) + ' MB after=' + (by1 / 1048576).toFixed(1) + ' MB');
  const M = vis().filter(m => m.__tg), pick = [M[0], M[7], M[M.length >> 1], M[M.length - 1]], base = calls;
  pick.forEach(m => m.material.emissive.setHex(0x1e66c8)); paint(); judge('D2 four selected', 'solo=' + (calls - base)); pick.forEach(m => m.material.emissive.setHex(0)); paint(); judge('D2 and let go'); chk('D2 let go is merged again', calls === base, calls + ' = ' + base);
  pick.forEach(m => { m.visible = false; }); paint(); judge('D2 four hidden'); pick.forEach(m => { m.visible = true; }); paint(); judge('D2 and shown');
  pick[1].position.x = 1.5; paint(); judge('D2 one held by the hand, 1.5 m off'); pick[1].position.x = 0; paint(); judge('D2 and put back');
  const f = pick[2].userData.featureId; await O.commit({ op_type: 'GEOM_MOVE', parameters: { parent: f, dx: 2, dy: 0, dz: 0 } }); paint(); judge('D2 one moved by an edit (the fold makes it anew)', 'new mesh=' + (B.meshFor(f) !== pick[2])); await O.undo(); paint(); judge('D2 and undone');
  M.slice(0, 5000).forEach(m => { m.material.color.setHex(0xaabbcc); }); paint(); judge('D2 5,000 recoloured, at once', 'before they are merged'); paint(2 * D.QUIET + 4); judge('D2 5,000 recoloured, merged by the new colour'); chk('D2 and few calls again', calls < base + 200, calls + ' was ' + base);
  G.children.filter(m => m.__tg).slice(0, 9000).forEach(m => G.remove(m)); paint(); judge('D2 9,000 taken out'); paint(D.QUIET + 2); judge('D2 the rest merged again', 'chunks=' + D.state.chunks.length);
  const t = []; for (let i = 0; i < 40; i++) { const a = performance.now(); D.paint(G, () => { }); t.push(performance.now() - a); } console.log(T + 'compare before a paint, ms: ' + t.sort((a, b) => a - b)[20].toFixed(2) + ' (median of 40, ' + G.children.length + ' elements)');
})().catch(e => { fail++; console.log(T + 'FAIL ERROR | ' + String(e && e.stack || e).slice(0, 900)); }).then(() => { console.log(T + 'pass=' + pass + ' fail=' + fail + ' verdict=' + (fail || !pass ? 'FAIL' : 'PASS')); process.exit(fail || !pass ? 1 : 0); });
