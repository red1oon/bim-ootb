#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-MESH-M1. SPEC: bim-ootb prompts/RVT_LANE.md §MESH-FIDELITY M1. Read the § log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: "web-ifc (the Viewer's IFC reader) is more lossy than IfcOpenShell" was said, never measured. On the SAME IFC, per element,
//   how far apart are the triangles of web-ifc (exactly as the Viewer takes them), web-ifc with CIRCLE_SEGMENTS 64, IfcOpenShell default and
//   IfcOpenShell FINE (the reference)? M1a metric self-check (RED), M1b FLAT control, M1c CURVED distribution (a measurement, no pass bar).
// This driver dumps web-ifc's meshes (Viewer settings, Viewer transform) to a binary file; the probe meshes with IfcOpenShell and compares.
// usage: M1_IFC=<file.ifc> [M1_LABEL=name] node viewer/tests/witness_mesh_fidelity_m1.js     (default: the public IFC/Duplex_ARC.ifc)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto'), E = process.env, H = E.HOME;
const ROOT = path.join(__dirname, '..', '..'), NM = E.NM || path.join(H, 'bim-compiler', 'node_modules');
const IFC = E.M1_IFC || path.join(ROOT, 'IFC', 'Duplex_ARC.ifc'), PUBLIC = !E.M1_IFC;
const LABEL = E.M1_LABEL || (PUBLIC ? 'Duplex_ARC' : 'f' + crypto.createHash('md5').update(IFC).digest('hex').slice(0, 6));
const WORK = E.M1_WORK || path.join(H, '.cache/bim_mesh_fidelity/m1'), LOG = path.join(WORK, 'witness_mesh_fidelity_m1.' + LABEL + '.log');
fs.mkdirSync(WORK, { recursive: true });
const out = []; const log = s => { out.push(s); console.log(s); fs.writeFileSync(LOG, out.join('\n') + '\n'); };

// web-ifc meshes exactly as viewer/import_worker.js takes them (GetFlatMesh, box part skipped when others exist, flatTransformation, Y-up -> Z-up)
async function dumpWebIfc(segments, file) {
  if (E.M1_REUSE && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file + '.json', 'utf8'));
  const WI = require(path.join(NM, 'web-ifc')), api = new WI.IfcAPI(); await api.Init();
  const t0 = Date.now(), opts = { COORDINATE_TO_ORIGIN: false, USE_FAST_BOOLS: true, OPTIMIZE_PROFILES: true };
  if (segments) opts.CIRCLE_SEGMENTS = segments;
  const mid = api.OpenModel(new Uint8Array(fs.readFileSync(IFC)), opts);
  const fd = fs.openSync(file, 'w'); let off = 0; const index = {};
  // StreamAllMeshes hands over the same FlatMesh per element that GetFlatMesh (the Viewer's call) returns; only elements with geometry come
  api.StreamAllMeshes(mid, flat => {
    const eid = flat.expressID; let gid = null;
    try { const ln = api.GetLine(mid, eid); gid = ln && ln.GlobalId && ln.GlobalId.value; } catch (e) { gid = null; }
    if (!gid) return;
    const V = [], I = []; let vo = 0; const n = flat.geometries.size();
    for (let gi = 0; gi < n; gi++) {
      const geo = flat.geometries.get(gi), md = api.GetGeometry(mid, geo.geometryExpressID);
      const vs = md.GetVertexDataSize(), is = md.GetIndexDataSize(); if (!vs || !is) { md.delete && md.delete(); continue; }
      const v = api.GetVertexArray(md.GetVertexData(), vs), ix = api.GetIndexArray(md.GetIndexData(), is);
      if (v.length / 6 === 8 && ix.length === 36 && n > 1) { md.delete && md.delete(); continue; }   // the Viewer skips the box part (import_worker.js)
      const m = geo.flatTransformation, vc = v.length / 6;
      for (let k = 0; k < vc; k++) { const x = v[k * 6], y = v[k * 6 + 1], z = v[k * 6 + 2];
        const wx = m[0] * x + m[4] * y + m[8] * z + m[12], wy = m[1] * x + m[5] * y + m[9] * z + m[13], wz = m[2] * x + m[6] * y + m[10] * z + m[14];
        V.push(wx, -wz, wy); }
      for (let k = 0; k < ix.length; k++) I.push(ix[k] + vo);
      vo += vc; md.delete && md.delete();
    }
    if (!I.length) return;
    const vb = Buffer.from(new Float64Array(V).buffer), ib = Buffer.from(new Uint32Array(I).buffer);
    fs.writeSync(fd, vb); fs.writeSync(fd, ib);
    if (index[gid]) index[gid + '#' + eid] = [off, V.length / 3, I.length / 3]; else index[gid] = [off, V.length / 3, I.length / 3];
    off += vb.length + ib.length;
  });
  fs.closeSync(fd); api.CloseModel(mid);
  const meta = { index, secs: (Date.now() - t0) / 1000, segments: segments || 'default' };
  fs.writeFileSync(file + '.json', JSON.stringify(meta));
  return meta;
}

(async () => {
  if (!fs.existsSync(IFC)) { log(`§W_MESH_M1 verdict=INCONCLUSIVE reason=no IFC (${PUBLIC ? IFC : 'M1_IFC'}) — nothing judged`); process.exit(2); }
  const wiPkg = JSON.parse(fs.readFileSync(path.join(NM, 'web-ifc', 'package.json'), 'utf8')).version;
  log(`§W_MESH_M1_INPUT file=${PUBLIC ? path.basename(IFC) : LABEL} mb=${(fs.statSync(IFC).size / 1048576).toFixed(0)} web_ifc=${wiPkg}`);
  const A = await dumpWebIfc(0, path.join(WORK, LABEL + '.webifc_viewer.bin'));
  const B = await dumpWebIfc(64, path.join(WORK, LABEL + '.webifc_seg64.bin'));
  log(`  §W_MESH_M1_WEBIFC viewer_settings elements=${Object.keys(A.index).length} secs=${A.secs.toFixed(0)} · circle_segments_64 elements=${Object.keys(B.index).length} secs=${B.secs.toFixed(0)}`);
  const r = cp.spawnSync('python3', [path.join(__dirname, 'witness_mesh_fidelity_m1_probe.py'), IFC, WORK, LABEL], { encoding: 'utf8', maxBuffer: 1 << 28, env: Object.assign({}, E, { M1_PUBLIC: PUBLIC ? '1' : '' }) });
  (r.stdout || '').split('\n').filter(l => l.startsWith('§')).forEach(l => log(l.startsWith('§W_MESH_M1 ') ? l : '  ' + l));
  if (r.status !== 0 && !(r.stdout || '').includes('§W_MESH_M1 verdict=')) log('§W_MESH_M1 verdict=FAIL probe ' + String(r.stderr || '').slice(-400));
  process.exit(r.status == null ? 1 : r.status);
})().catch(e => { log('§W_MESH_M1 verdict=FAIL harness ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
