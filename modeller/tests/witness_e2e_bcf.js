#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-E2E-BCF: real-user witness for §Q3 (prompts/RESUME_MODELLER_POLISH2.md).
 * ISSUE IT PROVES: the Modeller had NO real BCF interop — the Teams "BCF deep-links" are an internal JSON
 * digest no external tool can open. This proves a genuine BCF 2.1 .bcfzip leaves the app: the container is
 * validated by an INDEPENDENT tool (Info-ZIP `unzip -t`, not our own writer), and every value inside is read
 * back from the ARTIFACT and compared to the live app state (camera, selection guid) — maths, not eyes.
 *
 * CLAIMS:
 *   B1 ZIP-VALID   — `unzip -t` (independent implementation) exits 0 on the exported bytes.
 *   B2 STRUCTURE   — exactly bcf.version + <topic>/markup.bcf + <topic>/viewpoint.bcfv + <topic>/snapshot.png.
 *   B3 COMPONENT   — viewpoint.bcfv carries the selected element's REAL IfcGuid (the extracted-building guid
 *                    from __arcGuidByFid) inside <Selection>; markup.bcf carries the Topic + Viewpoints refs.
 *   B4 CAMERA      — (CORRECTED 2026-12-14, prompts/SPEC_COORDINATION.md §C1) THE ISSUE: a BCF camera must be in the MODEL frame
 *                    (IFC world, Z up, metres: BCF-XML README "fixed units (meters ...)"), and the old B4 only compared the file with
 *                    the live camera that produced it — that proves a copy, not a frame. Now: the camera is put AT a point computed
 *                    from an INDEPENDENT IFC reader (IfcOpenShell world AABB of the picked wall's GlobalId in IFC/Duplex_ARC.ifc), the
 *                    file's CameraViewPoint must equal that point ≤1 mm and CameraDirection must point at the AABB centre ≤0.01°;
 *                    plus B4-FRAME: K sampled elements' scene AABBs equal their IfcOpenShell world AABBs ≤1 mm (§BCF_FRAME line).
 *                    FieldOfView == camera.fov.
 *   B5 SNAPSHOT    — snapshot.png begins with the PNG magic and is >1KB (a real rendered frame).
 *   B6 BUTTON      — the real #b-bcf toolbar click runs the same path (#stat says "BCF exported").
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
runE2E('W-E2E-BCF', async (t) => {
  await t.open('Duplex');
  const sel = await t.pick({ prefer: 'wall' });
  if (!sel) { t.assert('select a wall', false, 'no pick'); return; }
  const expected = await t.pg.evaluate((fid) => ({
    guidByFid: window.__arcGuidByFid ? (window.__arcGuidByFid[fid] || null) : null,   // the bridge is fid→guid
    cam: { pos: [window.A.camera.position.x, window.A.camera.position.y, window.A.camera.position.z],
      tgt: [window.A.controls.target.x, window.A.controls.target.y, window.A.controls.target.z],
      fov: window.A.camera.fov }
  }), sel.fid);

  // export through the SAME function the button calls (download suppressed), bytes back as base64 chunks
  const r = await t.pg.evaluate(() => {
    const res = window.Bonsai.bcf.exportBcf({ download: false, title: 'W-E2E-BCF <check> & "escape"' });
    let b64 = ''; const u8 = res.bytes, CH = 32766;   // divisible by 3 — chunked btoa concat stays a valid base64 stream
    for (let i = 0; i < u8.length; i += CH) b64 += btoa(String.fromCharCode.apply(null, u8.subarray(i, Math.min(i + CH, u8.length))));
    return { b64: b64, topic: res.topicGuid, comps: res.components, cam: res.camera, n: u8.length };
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wbcf-'));
  const zipPath = path.join(dir, 'issue.bcfzip');
  fs.writeFileSync(zipPath, Buffer.from(r.b64, 'base64'));
  console.log('  §BCF bytes=' + r.n + ' topic=' + r.topic + ' comps=' + JSON.stringify(r.comps));

  // B1 — independent container validation
  let zipOk = false, zipOut = '';
  try { zipOut = execSync('unzip -t ' + JSON.stringify(zipPath) + ' 2>&1').toString(); zipOk = true; }
  catch (e) { zipOut = String(e.stdout || e); }
  t.assert('B1 ZIP-VALID (Info-ZIP unzip -t exits 0)', zipOk, zipOut.trim().split('\n').pop());

  // B2 — structure
  execSync('cd ' + JSON.stringify(dir) + ' && unzip -o -q issue.bcfzip');
  const names = execSync('cd ' + JSON.stringify(dir) + " && unzip -Z1 issue.bcfzip").toString().trim().split('\n').sort();
  const want = ['bcf.version', r.topic + '/markup.bcf', r.topic + '/snapshot.png', r.topic + '/viewpoint.bcfv'].sort();
  t.assert('B2 STRUCTURE (the 4 canonical BCF entries)', JSON.stringify(names) === JSON.stringify(want), JSON.stringify(names));

  // B3 — component guid + markup refs, read back from the artifact
  const markup = fs.readFileSync(path.join(dir, r.topic, 'markup.bcf'), 'utf8');
  const vp = fs.readFileSync(path.join(dir, r.topic, 'viewpoint.bcfv'), 'utf8');
  const version = fs.readFileSync(path.join(dir, 'bcf.version'), 'utf8');
  const selGuid = expected.guidByFid;
  const b3 = !!selGuid && vp.includes('<Selection>') && vp.includes('IfcGuid="' + selGuid + '"') &&
    markup.includes('Guid="' + r.topic + '"') && markup.includes('<Viewpoint>viewpoint.bcfv</Viewpoint>') &&
    markup.includes('W-E2E-BCF &lt;check&gt; &amp; &quot;escape&quot;') && /VersionId="2.1"/.test(version);
  t.assert('B3 COMPONENT (real IfcGuid in <Selection>, topic + escaped title in markup, version 2.1)', b3,
    'selGuid=' + selGuid + ' inVp=' + (selGuid ? vp.includes('IfcGuid="' + selGuid + '"') : '?'));

  // B4 — the camera in the file is in the MODEL frame: read against IfcOpenShell, not against the camera that wrote it
  const num = (xml, tag1, tag2) => { const m = new RegExp('<' + tag1 + '>[\\s\\S]*?<' + tag2 + '>(-?[\\d.eE+-]+)</' + tag2 + '>').exec(xml); return m ? +m[1] : NaN; };
  const fov = +(/<FieldOfView>(-?[\d.eE+-]+)<\/FieldOfView>/.exec(vp) || [])[1];
  t.assert('B4a FIELD OF VIEW == camera.fov', Math.abs(fov - expected.cam.fov) < 1e-5, 'fov=' + fov + ' live=' + expected.cam.fov);
  const PY = require('./pyenv'), IFC = path.join(__dirname, '..', '..', 'IFC', 'Duplex_ARC.ifc');
  const sample = await t.pg.evaluate(() => {   // K elements with a real GlobalId: their scene AABB (Box3 of the mesh, matrixWorld applied)
    const g = window.__arcGuidByFid || {}, grp = window.Bonsai && window.Bonsai.group ? window.Bonsai.group() : null, out = [];
    if (!grp) return out;
    for (const m of grp.children) { const f = m.userData && m.userData.featureId; if (!m.isMesh || f == null || !g[f]) continue;
      const b = new THREE.Box3().setFromObject(m); out.push({ fid: f, guid: g[f], min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z] }); if (out.length >= 12) break; }
    return out;
  });
  const guids = sample.map(x => x.guid).concat(selGuid && !sample.some(x => x.guid === selGuid) ? [selGuid] : []);
  let ios = {};
  const pyScript = "import sys, json, ifcopenshell, ifcopenshell.geom\nf = ifcopenshell.open(sys.argv[1]); s = ifcopenshell.geom.settings(); s.set('use-world-coords', True)\nout = {}\nfor g in sys.argv[2:]:\n    try:\n        e = f.by_guid(g); v = ifcopenshell.geom.create_shape(s, e).geometry.verts\n        out[g] = [min(v[0::3]), min(v[1::3]), min(v[2::3]), max(v[0::3]), max(v[1::3]), max(v[2::3])]\n    except Exception as x:\n        out[g] = None\nprint(json.dumps(out))";
  try { ios = JSON.parse(require('child_process').execFileSync(PY, ['-I', '-c', pyScript, IFC].concat(guids), { maxBuffer: 1 << 24 }).toString()); }
  catch (e) { console.log('  §BCF_FRAME ifcopenshell unavailable: ' + String(e.message).slice(0, 160)); }
  const judged = sample.filter(x => ios[x.guid]), dev = judged.map(x => Math.max.apply(null, [0, 1, 2].map(k => Math.max(Math.abs(x.min[k] - ios[x.guid][k]), Math.abs(x.max[k] - ios[x.guid][k + 3])))));
  const maxDev = dev.length ? Math.max.apply(null, dev) : NaN;
  console.log('  §BCF_FRAME sampled=' + sample.length + ' judged=' + judged.length + ' maxAabbDevM=' + (isNaN(maxDev) ? 'n/a' : maxDev.toExponential(3)) + ' per=' + JSON.stringify(judged.map((x, i) => x.guid + ':' + dev[i].toExponential(1))));
  if (!judged.length) t.assert('B4-FRAME scene AABB == IfcOpenShell world AABB (INCONCLUSIVE: nothing judged)', false, 'judged=0');
  else t.assert('B4-FRAME scene AABB == IfcOpenShell world AABB ≤1 mm (' + judged.length + ' of ' + sample.length + ' elements judged)', maxDev <= 0.001, 'maxDev=' + maxDev.toExponential(3) + ' m');
  const box = selGuid && ios[selGuid];
  if (!box) { t.assert('B4 CAMERA in the model frame (INCONCLUSIVE: no IfcOpenShell box for the picked wall ' + selGuid + ')', false, 'no oracle'); }
  else {
    const C = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2], P = [C[0] + 6, C[1] - 7, C[2] + 4];   // a point in IFC world coordinates, from the independent reader
    const r2 = await t.pg.evaluate((a) => {   // the camera put at that IFC point (the Modeller is Z-up: its frame is what this claim tests), exported through the same function
      const A = window.A; A.camera.position.set(a.P[0], a.P[1], a.P[2]); A.controls.target.set(a.C[0], a.C[1], a.C[2]); A.camera.up.set(0, 0, 1); A.controls.update();
      const res = window.Bonsai.bcf.exportBcf({ download: false, title: 'W-E2E-BCF frame' });
      let b64 = ''; const u8 = res.bytes, CH = 32766; for (let i = 0; i < u8.length; i += CH) b64 += btoa(String.fromCharCode.apply(null, u8.subarray(i, Math.min(i + CH, u8.length))));
      return { b64, topic: res.topicGuid };
    }, { P, C });
    const zip2 = path.join(dir, 'frame.bcfzip'); fs.writeFileSync(zip2, Buffer.from(r2.b64, 'base64'));
    const vp2 = execSync('unzip -p ' + JSON.stringify(zip2) + ' ' + JSON.stringify(r2.topic + '/viewpoint.bcfv')).toString();
    const cvp = ['X', 'Y', 'Z'].map(a => num(vp2, 'CameraViewPoint', a)), cdir = ['X', 'Y', 'Z'].map(a => num(vp2, 'CameraDirection', a));
    const want = [C[0] - P[0], C[1] - P[1], C[2] - P[2]], wl = Math.hypot(...want), dl = Math.hypot(...cdir) || 1;
    const dPos = Math.hypot(cvp[0] - P[0], cvp[1] - P[1], cvp[2] - P[2]);
    const ang = Math.acos(Math.max(-1, Math.min(1, (cdir[0] * want[0] + cdir[1] * want[1] + cdir[2] * want[2]) / (dl * wl)))) * 180 / Math.PI;
    console.log('  §BCF_FRAME camera file=' + JSON.stringify(cvp) + ' ifcopenshell=' + JSON.stringify(P) + ' dPos=' + dPos.toExponential(3) + 'm dDir=' + ang.toExponential(3) + 'deg');
    t.assert('B4 CAMERA in the MODEL frame (CameraViewPoint == IfcOpenShell-derived point ≤1 mm, direction at the wall\'s IFC centre ≤0.01°)', dPos <= 0.001 && ang <= 0.01,
      'dPos=' + (dPos * 1000).toFixed(4) + 'mm dDir=' + ang.toExponential(2) + 'deg');
  }

  // B5 — real PNG snapshot
  const png = fs.readFileSync(path.join(dir, r.topic, 'snapshot.png'));
  const magic = png.length > 8 && png[0] === 0x89 && png[1] === 0x50 && png[2] === 0x4E && png[3] === 0x47;
  t.assert('B5 SNAPSHOT (PNG magic, >1KB rendered frame)', magic && png.length > 1024, 'bytes=' + png.length);

  // B6 — the real toolbar path drives the same export: Export pill ▸ BCF menu row (the flat #b-bcf
  // button was consolidated into the #b-export menu — prompts/EXPORT_MENU_NATIVE_DB.md; handler unchanged).
  await t.clickSel('#b-export'); await t.sleep(250);
  await t.clickSel('#m-export-panel .me-row[data-key="bcf"]'); await t.sleep(600);
  const stat = await t.pg.evaluate(() => document.getElementById('stat').textContent);
  t.assert('B6 BUTTON (#b-export ▸ BCF → "BCF exported" in #stat)', /BCF exported/.test(stat), 'stat="' + stat.slice(0, 70) + '"');
}, { width: 1200, height: 850, dpr: 1 });
