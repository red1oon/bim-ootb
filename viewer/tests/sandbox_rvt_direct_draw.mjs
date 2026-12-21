// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SANDBOX (not shipped, not a witness yet). Spec/result: bim-ootb prompts/RVT_LANE.md §RVT-DIRECT-DRAW SANDBOX. Read the § lines.
// ISSUE IT EXPOSES: can the Viewer draw a .rvt from the reader's own triangles (skipping IFC text + web-ifc)? Per ElementId: does the reader's
//   direct GLB (modelToGlb) hold the same elements, triangles and extents as today's path (modelToIfcStep -> web-ifc, Viewer settings + transform),
//   and what does each leg cost? usage: node viewer/tests/sandbox_rvt_direct_draw.mjs <file.rvt> [label]   (counts only for a private file)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), LIB = path.join(HERE, '..', 'lib', 'rvt-0.29.0'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'rvtdd-'));
fs.copyFileSync(path.join(LIB, 'rvt.js'), path.join(TMP, 'rvt_glue.mjs')); const m = await import(path.join(TMP, 'rvt_glue.mjs'));   // the vendored reader is an ES module named .js
const require = createRequire(import.meta.url); const WI = require(process.env.WEB_IFC || (process.env.HOME + '/bim-compiler/node_modules/web-ifc'));
m.initSync({ module: fs.readFileSync(path.join(LIB, 'rvt_bg.wasm')) });
const av = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; return [Math.hypot(n[0], n[1], n[2]) / 2, (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6]; };
const Cut = require(path.join(HERE, '..', 'rvt_opening_cut.js'));
const mem = () => (process.memoryUsage().rss / 1048576).toFixed(0);
let t = Date.now(); const r = m.openRvtBytesWithDiagnosticsModeAndOpenLimits(new Uint8Array(fs.readFileSync(process.argv[2])), 'scaffold', null, null);
const tOpen = Date.now() - t;
// (a) TODAY: IFC text -> web-ifc (Viewer settings + transform)
t = Date.now(); const ifc = m.modelToIfcStep(r.model); const tIfcText = Date.now() - t; const ifcMB = (ifc.length / 1048576).toFixed(1);
t = Date.now(); const api = new WI.IfcAPI(); await api.Init(); const oe = console.error, ol = console.log; let wiErr = 0; console.error = console.log = (...a) => { if (String(a[0]).includes('WEB-IFC')) wiErr++; };
const mid = api.OpenModel(new TextEncoder().encode(ifc), { COORDINATE_TO_ORIGIN: false, USE_FAST_BOOLS: true, OPTIMIZE_PROFILES: true });
const A = {};
api.StreamAllMeshes(mid, f => {
  let ln; try { ln = api.GetLine(mid, f.expressID); } catch (e) { return; }
  let id = ln && ln.Tag && ln.Tag.value; if (!id || !/^\d+$/.test(String(id))) { const mm = /:(\d{3,9})$/.exec((ln && ln.Name && ln.Name.value) || ''); id = mm && mm[1]; }
  if (!id) return; let tris = 0, g_area = 0, g_vol = 0; const g_keep = []; const lo = [1e18, 1e18, 1e18], hi = [-1e18, -1e18, -1e18]; const n = f.geometries.size();
  for (let i = 0; i < n; i++) { const g = f.geometries.get(i), md = api.GetGeometry(mid, g.geometryExpressID), v = api.GetVertexArray(md.GetVertexData(), md.GetVertexDataSize()), ix = api.GetIndexArray(md.GetIndexData(), md.GetIndexDataSize());
    if (v.length / 6 === 8 && ix.length === 36 && n > 1) { md.delete && md.delete(); continue; }
    tris += ix.length / 3; const M = g.flatTransformation; const W = [];
    for (let k = 0; k < v.length; k += 6) { const x = v[k], y = v[k + 1], z = v[k + 2], w = [M[0] * x + M[4] * y + M[8] * z + M[12], -(M[2] * x + M[6] * y + M[10] * z + M[14]), M[1] * x + M[5] * y + M[9] * z + M[13]]; W.push(w); for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], w[a]); hi[a] = Math.max(hi[a], w[a]); } }
    for (let k = 0; k < ix.length; k += 3) { const r = av(W[ix[k]], W[ix[k + 1]], W[ix[k + 2]]); g_area += r[0]; g_vol += r[1]; if (ln.constructor && /WALL/i.test(ln.constructor.name || '')) g_keep.push([W[ix[k]], W[ix[k + 1]], W[ix[k + 2]]]); }
    md.delete && md.delete(); }
  const o = A[id] || (A[id] = { tris: 0, area: 0, vol: 0, keep: [], lo: [1e18, 1e18, 1e18], hi: [-1e18, -1e18, -1e18] }); o.tris += tris; o.area += g_area; o.vol += g_vol; o.keep.push(...g_keep); for (let a = 0; a < 3; a++) { o.lo[a] = Math.min(o.lo[a], lo[a]); o.hi[a] = Math.max(o.hi[a], hi[a]); }
});
console.error = oe; console.log = ol; const tWebIfc = Date.now() - t; const memA = mem();
// (b) DIRECT: the reader's own GLB
t = Date.now(); const glb = m.modelToGlb(r.model); const tGlb = Date.now() - t;
const dv = new DataView(glb.buffer, glb.byteOffset); const jl = dv.getUint32(12, true); const J = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + jl)));
const binOff = 20 + jl + 8, B = {};
const acc = i => { const a = J.accessors[i], bv = J.bufferViews[a.bufferView], off = binOff + (bv.byteOffset || 0) + (a.byteOffset || 0); const C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType]; const nc = { SCALAR: 1, VEC3: 3 }[a.type]; return new C(glb.buffer.slice(glb.byteOffset + off, glb.byteOffset + off + a.count * nc * C.BYTES_PER_ELEMENT)); };
const mul = (P, Q) => { const R = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) R[j * 4 + i] += P[k * 4 + i] * Q[j * 4 + k]; return R; };
const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const walk = (ni, PM) => { const nd = J.nodes[ni], M = nd.matrix ? mul(PM, nd.matrix) : PM;
  if (nd.mesh != null) { const ent = nd.extras && r.model.entities[nd.extras.entityIndex]; const id = ent && ent.type_guid && /^\d+$/.test(ent.type_guid) ? ent.type_guid : null;   // the reader's own ElementId (the IFC Tag)
    if (id) { const o = B[id] || (B[id] = { tris: 0, lo: [1e18, 1e18, 1e18], hi: [-1e18, -1e18, -1e18], type: nd.extras && nd.extras.ifcType });
      for (const p of J.meshes[nd.mesh].primitives) { const pos = acc(p.attributes.POSITION); let nt = p.indices != null ? J.accessors[p.indices].count / 3 : pos.length / 9;
        if (p.indices != null && nt % 2 === 0) { const ix = acc(p.indices), h = nt / 2 * 3; let rev = true; for (let k = 0; k < h && rev; k += 3) rev = ix[h + k] === ix[k] && ix[h + k + 1] === ix[k + 2] && ix[h + k + 2] === ix[k + 1]; if (rev) { nt /= 2; o.dedup = (o.dedup || 0) + 1; } }   // body_geometry two_sided(): the second half is the first wound the other way
        o.tris += nt;
        for (let k = 0; k < pos.length; k += 3) { const x = pos[k], y = pos[k + 1], z = pos[k + 2], w = [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]; for (let a = 0; a < 3; a++) { o.lo[a] = Math.min(o.lo[a], w[a]); o.hi[a] = Math.max(o.hi[a], w[a]); } } } } }
  (nd.children || []).forEach(c => walk(c, M)); };
const HB = Cut.holesByHost(r.model); const cutStat = { walls: 0, cut: 0, refused: {}, volOk: 0, areaOk: 0, areaJudged: 0, extOk: 0, judged: 0, worstVol: 0, worstArea: 0, neg: 0 }; const perWall = {};
const cutWalk = (ni, PM) => { const nd = J.nodes[ni], M = nd.matrix ? mul(PM, nd.matrix) : PM; const ei = nd.extras && nd.extras.entityIndex;
  if (nd.mesh != null && ei != null && HB.holes[ei]) { const ent = r.model.entities[ei], w = perWall[ei] || (perWall[ei] = { ent, parts: [], refused: null });
    for (const p of J.meshes[nd.mesh].primitives) { const pos = acc(p.attributes.POSITION), ix = acc(p.indices);
      const cube = p.attributes.POSITION === 0, L = ent.extrusion.width_feet, T = ent.extrusion.depth_feet, H = ent.extrusion.height_feet;
      const wf = new Float64Array(pos.length); for (let k = 0; k < pos.length; k += 3) { wf[k] = cube ? pos[k] * L : pos[k]; wf[k + 1] = cube ? pos[k + 1] * T : pos[k + 1]; wf[k + 2] = cube ? pos[k + 2] * H + H / 2 : pos[k + 2]; }
      const B = Cut.boxOf(wf); let out;
      if (!B) { w.refused = w.refused || 'a_part_is_not_a_box_square_to_the_wall'; out = { vertices: wf, indices: ix }; }
      else { const c = Cut.cutBox(B, HB.holes[ei]); if (c.refused === 'no_opening_inside_the_box') out = { vertices: wf, indices: ix }; else if (c.refused) { w.refused = w.refused || c.refused; out = { vertices: wf, indices: ix }; } else out = c; }
      const Wd = []; for (let k = 0; k < out.vertices.length; k += 3) { let x = out.vertices[k], y = out.vertices[k + 1], z = out.vertices[k + 2]; if (cube) { x /= L; y /= T; z = (z - H / 2) / H; } Wd.push([M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]); }
      w.parts.push({ W: Wd, F: out.indices, dbl: !B }); } }
  (nd.children || []).forEach(ch => cutWalk(ch, M)); };
(J.scenes[J.scene || 0].nodes).forEach(n => walk(n, I4));
(J.scenes[J.scene || 0].nodes).forEach(n => cutWalk(n, I4));
for (const [ei, w] of Object.entries(perWall)) { cutStat.walls++; if (w.refused) { cutStat.refused[w.refused] = (cutStat.refused[w.refused] || 0) + 1; continue; } cutStat.cut++;
  let ar = 0, vo = 0; const lo = [1e18, 1e18, 1e18], hi = [-1e18, -1e18, -1e18];
  for (const pt of w.parts) { pt.W.forEach(q => { for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], q[a]); hi[a] = Math.max(hi[a], q[a]); } }); for (let k = 0; k < pt.F.length; k += 3) { const q = av(pt.W[pt.F[k]], pt.W[pt.F[k + 1]], pt.W[pt.F[k + 2]]); ar += q[0]; vo += q[1]; } }
  const T = A[w.ent.type_guid]; if (!T) continue; cutStat.judged++; if (vo < 0) cutStat.neg++;
  const dv = Math.abs(Math.abs(vo) - Math.abs(T.vol)) / Math.max(1e-9, Math.abs(T.vol)); cutStat.worstVol = Math.max(cutStat.worstVol, dv); if (dv <= 1e-3) cutStat.volOk++;
  if (w.parts.length === 1) { cutStat.areaJudged++; const da = Math.abs(ar - T.area) / Math.max(1e-9, T.area); cutStat.worstArea = Math.max(cutStat.worstArea, da); if (da <= 1e-3) cutStat.areaOk++;
    else { // who is right? ours watertight (every edge in exactly 2 triangles) and web-ifc's duplicate faces (same 3 corners twice)
      const key = p => p.map(x => x.toFixed(5)).join(','), edges = new Map(), pt = w.parts[0];
      for (let k = 0; k < pt.F.length; k += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const e = [key(pt.W[pt.F[k + a]]), key(pt.W[pt.F[k + b]])].sort().join('|'); edges.set(e, (edges.get(e) || 0) + 1); }
      const open = [...edges.values()].filter(c => c !== 2).length, seen = new Set(); let dupA = 0, dupN = 0;
      for (const t of T.keep) { const k = t.map(key).sort().join('|'); if (seen.has(k)) { dupN++; dupA += av(t[0], t[1], t[2])[0]; } seen.add(k); }
      const te = new Map(); for (const t of T.keep) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const e = [key(t[a]), key(t[b])].sort().join('|'); te.set(e, (te.get(e) || 0) + 1); }
      const tOpen = [...te.values()].filter(c => c !== 2).length;
      const hs = HB.holes[ei].map(o => [o.u0, o.u1, o.v0, o.v1, o.w0, o.w1].map(x => +x.toFixed(3))), ex = w.ent.extrusion;
      console.log(`§SANDBOX_CUT_AREA_AUDIT2 today_edges_not_in_two_triangles=${tOpen} wall_ext_ft=${[ex.width_feet, ex.depth_feet, ex.height_feet].map(x => +x.toFixed(3))} holes_uvw_ft=${JSON.stringify(hs)}`);
      console.log(`§SANDBOX_CUT_AREA_AUDIT ours_area=${ar.toFixed(4)} ours_edges_not_in_two_triangles=${open} today_area=${T.area.toFixed(4)} today_duplicate_faces=${dupN} their_area=${dupA.toFixed(4)} today_minus_duplicates=${(T.area - dupA).toFixed(4)} volume_ours=${Math.abs(vo).toFixed(4)} volume_today=${Math.abs(T.vol).toFixed(4)}`); } }
  const de = Math.max(...[0, 1, 2].map(a => Math.abs((T.hi[a] - T.lo[a]) - [hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]][a]))); if (de <= 0.001) cutStat.extOk++; }
const tParse = Date.now() - t - tGlb;
// compare per ElementId (units: detect the scale from the median extent ratio, report it)
const both = Object.keys(A).filter(k => B[k]), ext = (o, a) => o.hi[a] - o.lo[a];
const ratios = both.map(k => ext(A[k], 0) / Math.max(1e-9, ext(B[k], 0))).filter(x => isFinite(x) && x > 0).sort((x, y) => x - y); const S = ratios[ratios.length >> 1] || 1;
let triEq = 0, boxEq = 0, worst = 0; const axisMap = [0, 1, 2];
for (const k of both) { if (A[k].tris === B[k].tris) triEq++;
  const ea = [0, 1, 2].map(a => ext(A[k], a)), eb = [0, 2, 1].map(a => S * ext(B[k], a));   // glTF is Y-up: its (x, y, z) extents = IFC (x, z, y)
  const d = Math.max(...[0, 1, 2].map(a => Math.abs(ea[a] - eb[a]))); worst = Math.max(worst, d); if (d <= 0.001) boxEq++; }
const onlyA = Object.keys(A).filter(k => !B[k]).length, onlyB = Object.keys(B).filter(k => !A[k]).length;
console.log(`§SANDBOX_DIRECT file=${process.argv[3] || 'f'} open_ms=${tOpen} | TODAY ifc_text_ms=${tIfcText} ifc_mb=${ifcMB} webifc_ms=${tWebIfc} webifc_errors=${wiErr} elements=${Object.keys(A).length} | DIRECT glb_ms=${tGlb} parse_ms=${tParse} glb_mb=${(glb.length / 1048576).toFixed(1)} elements=${Object.keys(B).length}`);
console.log(`§SANDBOX_COMPARE in_both=${both.length} only_today=${onlyA} only_direct=${onlyB} unit_scale=${S.toFixed(4)} same_triangles=${triEq}/${both.length} same_extents_1mm=${boxEq}/${both.length} worst_extent_diff_m=${worst.toFixed(4)} triangles_today=${both.reduce((s, k) => s + A[k].tris, 0)} triangles_direct=${both.reduce((s, k) => s + B[k].tris, 0)} rss_mb=${mem()}`);
const byC = {}; both.forEach(k => { const t = B[k].type, c = byC[t] || (byC[t] = { n: 0, same: 0, fewer: 0, more: 0 }); c.n++; if (A[k].tris === B[k].tris) c.same++; else if (B[k].tris < A[k].tris) c.fewer++; else c.more++; });
console.log('§SANDBOX_TRI_BY_CLASS (after removing the reversed copy) ' + Object.entries(byC).sort((a, b) => (b[1].n - b[1].same) - (a[1].n - a[1].same)).map(([t, c]) => `${t} n=${c.n} same=${c.same} direct_fewer=${c.fewer} direct_more=${c.more}`).join(' | '));
const oa = Object.keys(B).filter(k => !A[k]).map(k => B[k].type); const cnt = {}; oa.forEach(x => cnt[x] = (cnt[x] || 0) + 1); console.log('§SANDBOX_ONLY_DIRECT_TYPES ' + JSON.stringify(cnt).slice(0, 300));
console.log(`§SANDBOX_CUT hosting_walls=${cutStat.walls} cut=${cutStat.cut} refused=${JSON.stringify(cutStat.refused)} judged_vs_today=${cutStat.judged} same_volume_0.1pct=${cutStat.volOk} same_area_0.1pct=${cutStat.areaOk}/${cutStat.areaJudged}(single-part walls) same_extents_1mm=${cutStat.extOk} worst_volume_rel=${cutStat.worstVol.toExponential(2)} worst_area_rel=${cutStat.worstArea.toExponential(2)} inside_out=${cutStat.neg}`);
