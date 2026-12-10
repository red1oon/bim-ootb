#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — WITNESS W-TAGS (prompts/NLP_GUIDED_CATEGORIES.md "Item 3b": QR / NFC / RFID tags as model elements + the yellow lit box). READ viewer/tests/witness_tags.log after every run.
// ISSUE THIS PROVES OR DISPROVES: the owner asked for the tags to be "distinct IFC elements of comm type injected into the model", placed where they fit, and to light up when near and in frame. That is only true
//   if (T1) every tag sits where the data says (one per door / bin, on the marked element's face, its storey) and none is put at an invented spot, (T2) a tag's payload reaches the walk as the element it MARKS,
//   (T3) the phone pays for ONE marker shape, not one per tag, and (T4) the lit set is exactly the near + in-view tags, nearest first, at most 3.
// SCOPE: the shipped patches buildings/patches/<db>.sql applied by sqlite3 to TEMP copies of the two POC DBs (the self-heal loader applies the same file at load; P-TAGS judges that on the real page);
//   the REAL viewer/anchor_read.js (node vm, the consumers are recorders) and the REAL viewer/tag_lit.js select(). Truth is recomputed HERE from the marked elements' own rows.
//   T1 placement (a door without a tag must duplicate a tagged one: the viewer draws one of the two) · T2 the entry resolves a tag · T3 one shared marker shape · T4 the lit selection == brute force over a grid of poses (in-view = a 120 deg cone ahead of the pose, the frustum's stand-in)
// MUTANTS (each must FAIL its check): tagOffMark (generator: NFC at the door centre + 1 m) -> T1 · noResolve (the entry does not map a tag) -> T2 · litBehind (inView ignored) -> T4
// RUN: node viewer/tests/witness_tags.js   VERDICT: §W-TAGS checks=<n> fail=<n> red=<k>/3 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(__dirname, 'witness_tags.log'), out = [], TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'wtags-'));
const S = m => { out.push(m); console.log(m); };
const GEN = require(path.join(ROOT, 'tools', 'tag_elements_patch.js')), LIT = require(path.join(ROOT, 'viewer', 'tag_lit.js'));
const DBS = { hhs: 'HHS_Office_Federated_extracted.db', gw: 'warehouse_gardenworld.db' };
const dbPath = f => { const a = path.join(ROOT, 'buildings', f); return fs.existsSync(a) && fs.statSync(a).size > 4096 ? a : path.join(os.homedir(), 'bim-ootb', 'buildings', f); };
const sql = (db, q) => { const o = cp.execFileSync('sqlite3', ['-separator', '\t', db, q], { encoding: 'utf8', maxBuffer: 1 << 27 }).trim(); return o ? o.split('\n').map(l => l.split('\t')) : []; };
function patched(f, patchText, tag) { const t = path.join(TMP, tag + '_' + f); fs.copyFileSync(dbPath(f), t); cp.execFileSync('sqlite3', [t], { input: patchText, maxBuffer: 1 << 27 }); return t; }
const block = s => { const a = s.indexOf('-- §TAG_ELEMENTS BEGIN'), b = s.indexOf('-- §TAG_ELEMENTS END'); return a >= 0 && b > a ? s.slice(a, s.indexOf('\n', b) + 1) : ''; };

// T1: the placement, recomputed HERE from the marked elements' rows (not by calling the generator's tagPoint)
function judgeT1(hhs, gw, patchHhs, patchGw) {
  const MK = 0.15, bad = [];
  const allDoors = sql(hhs, "SELECT m.guid, m.storey, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y, t.bbox_z, m.material_name FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcDoor' AND m.guid NOT GLOB 'BIMTAG_*' AND t.center_x IS NOT NULL");
  // a door with no tag must be a DUPLICATE of a tagged door (the viewer shows one of them): same material, axis-aligned box IoU > 0.9 — computed HERE, not by viewer/dup_shell.js; two tagged doors are never such a pair
  const marked = new Set(sql(hhs, "SELECT value FROM element_pset_common WHERE pset = 'BIMOOTB_Tag' AND name = 'Marks'").map(r => r[0]));
  const box = d => [+d[2] - d[5] / 2, +d[2] + +d[5] / 2, +d[3] - d[6] / 2, +d[3] + +d[6] / 2, +d[4] - d[7] / 2, +d[4] + +d[7] / 2];
  const iou = (a, b) => { const A = box(a), B = box(b), ix = Math.min(A[1], B[1]) - Math.max(A[0], B[0]), iy = Math.min(A[3], B[3]) - Math.max(A[2], B[2]), iz = Math.min(A[5], B[5]) - Math.max(A[4], B[4]); if (ix <= 0 || iy <= 0 || iz <= 0) return 0; const v = ix * iy * iz; return v / ((A[1] - A[0]) * (A[3] - A[2]) * (A[5] - A[4]) + (B[1] - B[0]) * (B[3] - B[2]) * (B[5] - B[4]) - v); };
  const doors = allDoors.filter(d => marked.has(d[0])), untagged = allDoors.filter(d => !marked.has(d[0]));
  untagged.forEach(u => { if (!doors.some(d => d[8] === u[8] && iou(d, u) > 0.9)) bad.push('door ' + u[0] + ' has no tag and duplicates no tagged door'); });
  let dupTagged = 0; for (let i = 0; i < doors.length; i++) for (let j = i + 1; j < doors.length; j++) if (doors[i][8] === doors[j][8] && iou(doors[i], doors[j]) > 0.9) dupTagged++;
  if (dupTagged) bad.push(dupTagged + ' pair(s) of tagged doors are duplicates of each other (two tags on one place)');
  const bins = sql(gw, "SELECT m.guid, m.storey, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcBuildingElementProxy' AND m.guid NOT GLOB '*[^0-9]*'");
  const strips = {}; sql(gw, "SELECT m.guid, t.center_x, t.center_y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcSlab'").forEach(r => { strips[r[0]] = [+r[1], +r[2]]; });
  const tagsOf = db => { const m = {}; sql(db, "SELECT m.guid, m.storey, t.center_x, t.center_y, t.center_z, p.value, (SELECT value FROM element_pset_common WHERE guid = m.guid AND pset = 'BIMOOTB_Tag' AND name = 'ObjectType'), (SELECT predefined_type FROM element_predefined_type WHERE guid = m.guid) FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid JOIN element_pset_common p ON p.guid = m.guid AND p.pset = 'BIMOOTB_Tag' AND p.name = 'Marks' WHERE m.guid GLOB 'BIMTAG_*' AND m.ifc_class = 'IfcCommunicationsAppliance'").forEach(r => { (m[r[5]] = m[r[5]] || []).push(r); }); return m; };
  const th = tagsOf(hhs), tg = tagsOf(gw);
  const near = (a, b) => Math.abs(a - b) < 1e-3;
  doors.forEach(d => { const t = th[d[0]] || []; if (t.length !== 1) { bad.push('door ' + d[0] + ' tags=' + t.length); return; } const r = t[0], cx = +d[2], cy = +d[3], bx = +d[5], by = +d[6];
    const ex = bx <= by ? cx + bx / 2 + MK / 2 : cx, ey = bx <= by ? cy : cy + by / 2 + MK / 2;
    if (!near(+r[2], ex) || !near(+r[3], ey) || !near(+r[4], +d[4]) || r[1] !== d[1] || r[6] !== 'NFC_TAG' || r[7] !== 'USERDEFINED') bad.push('door ' + d[0] + ' tag at ' + [r[2], r[3], r[4]].join(',') + ' want ' + [ex, ey, d[4]].join(',') + ' storey ' + r[1] + '/' + d[1] + ' ' + r[6] + ' ' + r[7]); });
  bins.forEach(b => { const t = tg[b[0]] || []; if (t.length !== 1) { bad.push('bin ' + b[0] + ' tags=' + t.length); return; } const r = t[0], s = strips[b[1]], cx = +b[2], cy = +b[3], dx = s[0] - cx, dy = s[1] - cy;
    const ax = Math.abs(dx) >= Math.abs(dy), off = (ax ? +b[5] : +b[6]) / 2 + MK / 2, ex = ax ? cx + Math.sign(dx || 1) * off : cx, ey = ax ? cy : cy + Math.sign(dy || 1) * off;
    if (!near(+r[2], ex) || !near(+r[3], ey) || !near(+r[4], +b[4]) || r[1] !== b[1] || r[6] !== 'QR_TAG') bad.push('bin ' + b[0] + ' tag at ' + [r[2], r[3]].join(',') + ' want ' + [ex, ey].join(',')); });
  const nT = db => +sql(db, "SELECT count(*) FROM elements_meta WHERE guid GLOB 'BIMTAG_*'")[0][0], rfid = db => +sql(db, "SELECT count(*) FROM element_pset_common WHERE pset = 'BIMOOTB_Tag' AND name = 'ObjectType' AND value = 'RFID_READER'")[0][0];
  // Item 3d (spec change, stated): a warehouse with no door gets ONE default gate + ONE RFID_READER marking it; a model with doors (HHS) gets none
  const gateMark = sql(gw, "SELECT value FROM element_pset_common WHERE pset = 'BIMOOTB_Tag' AND name = 'Marks' AND guid GLOB 'BIMTAG_RFID_*'").map(r => r[0]);
  const extra = nT(hhs) - doors.length + nT(gw) - bins.length - rfid(gw), nUntagged = untagged.length, why = /RFID 1 \(a reader on the DEFAULT gate/.test(patchGw);
  return { ok: !bad.length && !extra && rfid(hhs) === 0 && rfid(gw) === 1 && gateMark.length === 1 && /^BIMGATE_DEFAULT_/.test(gateMark[0]) && why && doors.length > 0 && bins.length > 0, allDoors: allDoors.length, untagged: nUntagged, doors: doors.length, bins: bins.length, nfc: nT(hhs), qr: nT(gw), extra, rfid: rfid(hhs) + rfid(gw), why, bad: bad.slice(0, 4), nbad: bad.length };
}

// T2: the REAL entry in a vm, dbQuery over the patched temp DB
function entry(db, mut) {
  let src = fs.readFileSync(path.join(ROOT, 'viewer', 'anchor_read.js'), 'utf8');
  if (mut === 'noResolve') { const a = "if (/^BIMTAG_/.test(id) && typeof A.dbQuery === 'function')"; if (src.indexOf(a) < 0) throw new Error('mutant noResolve not found'); src = src.replace(a, 'if (false)'); }
  const rec = { calls: [], logs: [] }, window = { WHWalk: null }, A = {};
  A.dbQuery = (q, args) => { let i = 0; const qq = q.replace(/\?/g, () => "'" + String(args[i++]).replace(/'/g, "''") + "'"); return sql(db, qq); };
  A.walkThereAnchor = (id, via) => { rec.calls.push(['walk', id, via]); return true; }; A.walkThereAnchor.active = () => !window.WHWalk;
  const ctx = { window, console: { log: m => rec.logs.push(String(m)) }, navigator: {}, TextDecoder, setTimeout, Promise, requestAnimationFrame: () => 0, cancelAnimationFrame: () => {} };
  vm.createContext(ctx); vm.runInContext(src, ctx); ctx.window.setupAnchorRead(A);
  return { A, rec, window };
}
function judgeT2(hhs, gw, mut) {
  const H = entry(hhs, mut), tags = sql(hhs, "SELECT p.guid, p.value, m.value FROM element_pset_common p JOIN element_pset_common m ON m.guid = p.guid AND m.pset = 'BIMOOTB_Tag' AND m.name = 'Marks' WHERE p.pset = 'BIMOOTB_Tag' AND p.name = 'Payload' ORDER BY p.guid");
  const bad = []; tags.forEach(t => { H.rec.calls.length = 0; H.A.anchorInput(t[1], 'nfc'); const c = H.rec.calls[0]; if (!c || c[1] !== t[2] || c[2] !== 'nfc') bad.push(t[0] + ' -> ' + JSON.stringify(c)); });
  const tagLine = H.rec.logs.filter(l => /§ANCHOR_IN .*tag=1/.test(l)).length;
  H.rec.calls.length = 0; H.A.anchorInput('BIMTAG_NFC_NOT_IN_MODEL', 'nfc'); const unknown = H.rec.calls[0];
  const G = entry(gw, mut); const picks = []; G.window.WHWalk = { isOpen: () => true, scanInput: (id, via) => { picks.push([id, via]); return true; } };
  const qr = sql(gw, "SELECT v.value FROM element_pset_common v JOIN element_pset_common o ON o.guid = v.guid AND o.pset = 'BIMOOTB_Tag' AND o.name = 'ObjectType' AND o.value = 'QR_TAG' WHERE v.pset = 'BIMOOTB_Tag' AND v.name = 'Payload' ORDER BY v.guid").map(r => r[0]); qr.forEach(p => G.A.anchorInput(p, 'qr'));
  const qrOk = qr.length > 0 && picks.length === qr.length && picks.every((p, i) => p[0] === qr[i] && p[1] === 'qr') && !G.rec.logs.some(l => /tag=1/.test(l));
  return { ok: tags.length > 0 && !bad.length && tagLine === tags.length && unknown && unknown[1] === 'BIMTAG_NFC_NOT_IN_MODEL' && qrOk, n: tags.length, bad: bad.slice(0, 3), nbad: bad.length, tagLine, unknown, qr: qr.length, picks: picks.slice(0, 3) };
}

// T3: one shared marker shape
function judgeT3(hhs, gw) {
  const r = {}; [['hhs', hhs], ['gw', gw]].forEach(([k, db]) => {
    const h = sql(db, "SELECT DISTINCT i.geometry_hash FROM element_instances i WHERE i.guid GLOB 'BIMTAG_*'").map(x => x[0]), n = +sql(db, "SELECT count(*) FROM element_instances WHERE guid GLOB 'BIMTAG_*'")[0][0];
    const g = sql(db, "SELECT hex(vertices), hex(faces) FROM component_geometries WHERE geometry_hash = '" + GEN.HASH + "'");
    let ok = h.length === 1 && h[0] === GEN.HASH && g.length === 1, nv = 0, ni = 0, maxAbs = 0, idxOk = false;
    if (g.length) { const v = Buffer.from(g[0][0], 'hex'), f = Buffer.from(g[0][1], 'hex'); nv = v.length / 12; ni = f.length / 4; for (let i = 0; i < v.length; i += 4) maxAbs = Math.max(maxAbs, Math.abs(v.readFloatLE(i))); idxOk = true; for (let i = 0; i < f.length; i += 4) if (f.readUInt32LE(i) >= nv) idxOk = false; }
    ok = ok && nv === 24 && ni === 36 && idxOk && Math.abs(maxAbs - GEN.MARKER / 2) < 1e-6;
    r[k] = { ok, hashes: h, instances: n, nv, ni, maxAbs: +maxAbs.toFixed(4) };
  });
  S('§TAGS_VERTS hhs tags=' + r.hhs.instances + ' gw tags=' + r.gw.instances + ' marker_verts=' + r.hhs.nv + ' (ONE shared shape per model; if drawn one mesh per tag: ' + (r.hhs.instances + r.gw.instances) * 24 + ' verts in all)');
  return { ok: r.hhs.ok && r.gw.ok, r };
}

// T4: TagLit.select vs brute force over a grid of poses around HHS tags; in view = a 120 deg cone ahead
function judgeT4(hhs, mut) {
  const tags = sql(hhs, "SELECT m.guid, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.guid GLOB 'BIMTAG_*'").map(r => ({ guid: r[0], x: +r[1], y: +r[2], z: +r[3] }));
  let poses = 0, judged = 0, behindSeen = 0, capped = 0; const bad = [];
  tags.slice(0, 60).forEach((t0, k) => {
    [0, 90, 180, 270].forEach(hd => [0.8, 2.0, 2.9, 3.5].forEach(r => {
      const a = (hd + k * 7) * Math.PI / 180, pose = { x: t0.x - Math.sin(a) * r, y: t0.y - Math.cos(a) * r, z: t0.z + 0.5 }, head = [Math.sin(a), Math.cos(a)]; poses++;
      const inView = t => { const dx = t.x - pose.x, dy = t.y - pose.y, d = Math.hypot(dx, dy); return d > 1e-9 && (dx * head[0] + dy * head[1]) / d > Math.cos(60 * Math.PI / 180); };
      const cand = tags.map(t => ({ t, d: Math.hypot(t.x - pose.x, t.y - pose.y) })).filter(o => o.d <= 3.0 && Math.abs(o.t.z - pose.z) < 2.2);
      if (cand.some(o => !inView(o.t))) behindSeen++;
      const want = cand.filter(o => inView(o.t)).sort((p, q) => p.d - q.d || (p.t.guid < q.t.guid ? -1 : 1)).slice(0, 3).map(o => o.t.guid);
      if (cand.filter(o => inView(o.t)).length > 3) capped++;
      const got = LIT.select(tags, pose, inView, 3, mut).map(t => t.guid); if (want.length || got.length) judged++;
      if (JSON.stringify(want) !== JSON.stringify(got)) bad.push('pose ' + [pose.x.toFixed(2), pose.y.toFixed(2)] + ' want ' + want + ' got ' + got);
    }));
  });
  return { ok: !bad.length && judged > 0 && behindSeen > 0, poses, judged, behindSeen, capped, bad: bad.slice(0, 2), nbad: bad.length, vacuous: judged === 0 || behindSeen === 0 };
}

(function main() {
  let checks = 0, fail = 0, red = 0, inc = []; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  try {
    const pH = fs.readFileSync(path.join(ROOT, 'buildings', 'patches', DBS.hhs + '.sql'), 'utf8'), pG = fs.readFileSync(path.join(ROOT, 'buildings', 'patches', DBS.gw + '.sql'), 'utf8');
    if (!block(pH) || !block(pG)) { S('INCONCLUSIVE no §TAG_ELEMENTS block in a shipped patch'); inc.push('all'); throw { skip: true }; }
    const hhs = patched(DBS.hhs, pH, 'ship'), gw = patched(DBS.gw, pG, 'ship');
    const t1 = judgeT1(hhs, gw, pH, pG); ck('T1', t1.ok, 'doors=' + t1.allDoors + ' (tagged ' + t1.doors + ', untagged duplicates ' + t1.untagged + ') nfc=' + t1.nfc + ' · bins=' + t1.bins + ' qr=' + t1.qr + ' · extra=' + t1.extra + ' rfid=' + t1.rfid + ' (reason line in the patch: ' + t1.why + ') · off-rule=' + t1.nbad + ' ' + JSON.stringify(t1.bad));
    const t2 = judgeT2(hhs, gw, null); ck('T2', t2.ok, 'nfc payloads=' + t2.n + ' each reached walk there as its door (bad=' + t2.nbad + ' ' + JSON.stringify(t2.bad) + ') · §ANCHOR_IN tag=1 lines=' + t2.tagLine + ' · unknown tag id passed as-is ' + JSON.stringify(t2.unknown) + ' · bin QR payloads=' + t2.qr + ' -> scanInput unchanged ' + JSON.stringify(t2.picks));
    const t3 = judgeT3(hhs, gw); ck('T3', t3.ok, JSON.stringify(t3.r));
    const t4 = judgeT4(hhs, null); if (t4.vacuous) { inc.push('T4'); S('INCONCLUSIVE T4 judged=' + t4.judged + ' behindSeen=' + t4.behindSeen); } else ck('T4', t4.ok, 'poses=' + t4.poses + ' judged(non-empty)=' + t4.judged + ' with a near tag behind=' + t4.behindSeen + ' capped at 3=' + t4.capped + ' · mismatches=' + t4.nbad + ' ' + JSON.stringify(t4.bad));
    // mutants
    const mH = patched(DBS.hhs, block(GEN.build(dbPath(DBS.hhs), { mut: 'tagOffMark' }).block), 'mut');
    const m1 = judgeT1(mH, gw, pH, pG); if (!m1.ok) red++; S('RED tagOffMark T1 ' + (!m1.ok ? 'caught' : 'NOT CAUGHT') + ' :: off-rule=' + m1.nbad + ' ' + JSON.stringify(m1.bad.slice(0, 1)));
    const m2 = judgeT2(hhs, gw, 'noResolve'); if (!m2.ok) red++; S('RED noResolve T2 ' + (!m2.ok ? 'caught' : 'NOT CAUGHT') + ' :: bad=' + m2.nbad + ' ' + JSON.stringify(m2.bad.slice(0, 1)));
    const m3 = judgeT4(hhs, 'litBehind'); if (!m3.ok) red++; S('RED litBehind T4 ' + (!m3.ok ? 'caught' : 'NOT CAUGHT') + ' :: mismatches=' + m3.nbad + ' ' + JSON.stringify(m3.bad.slice(0, 1)));
  } catch (e) { if (!(e && e.skip)) { S('§WITNESS_ERR ' + String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); fail++; } }
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* temp */ }
  S('§W-TAGS checks=' + checks + ' fail=' + fail + ' red=' + red + '/3 verdict=' + (fail ? 'FAIL' : !checks || inc.length ? 'INCONCLUSIVE inconclusive=' + inc.join(',') : red < 3 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n');
})();
