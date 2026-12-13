#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-FAMILY-BOM-REPLAY (prompts/SPEC_PARAMETRIC_FAMILY.md §2.0). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a retrofit that re-derives the family's sizing (the BOM engine) could change a model saved before it".
 * The saved models: op-logs written by W-DESIGNER-CHAIN with SAVE_OPLOG=<dir> on UNTOUCHED main — p3_furniture (Duplex opened, a furniture piece flexed),
 * p3_family (palette doors flexed, a door TYPE duplicated and edited with both doors following, a window flexed on w and h), p4_railing (Clinic: the
 * railing counted 13 → 17, its pasted copy at 15, + Part IV's walls / room / schedule rows). Each is re-opened in a FRESH page by the real
 * #b-open ▸ "Open local .db…" chooser. Per model, the record:
 *   per fid: vertex count + FNV-1a of the position bytes + visible (the W-RELOAD-FOLD snapshot) · the §FAMILY-COUNT fold counts · verifyChain ·
 *   one Ctrl+Z then one Ctrl+Y (both snapshots recorded; whether Ctrl+Y returns the opened scene is recorded too) · the IFC export
 *   (OverallWidth / OverallHeight per IfcDoor / IfcWindow, the point count of every IfcCartesianPointList3D, the file with GUIDs and dates blanked: its hash).
 *   PHASE=record writes it as the BASELINE (run on main); PHASE=replay (any build) re-opens the same files and judges, per model:
 *   R1 same fid set and every fid's hash · R2 same counts · R3 verify=true, the Ctrl+Z and Ctrl+Y scenes = the baseline's byte-exact ·
 *   R4 the IFC: same Overall sizes, same point counts, same normalised hash. Nothing opened / nothing drawn → INCONCLUSIVE.
 * usage: DIR=<saved dir> PHASE=record|replay flock <lock> timeout 2400 node modeller/tests/witness_family_bom_replay.js > log 2>&1
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const DIR = process.env.DIR, PHASE = process.env.PHASE || 'replay', BASE = path.join(DIR || '.', 'baseline.json');
const MODELS = ['p3_furniture', 'p3_family', 'p4_railing'];
const SNAP = () => {
  const out = {};
  for (const m of window.Bonsai.group().children) {
    if (!m.isMesh || m.userData.featureId == null) continue;
    const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length);
    let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
    const k = String(m.userData.featureId), rec = [p.count, h, m.visible ? 1 : 0].join(',');
    out[k] = out[k] ? out[k] + '|' + rec : rec;
  }
  return out;
};
const diff = (a, b) => { const ka = Object.keys(a || {}), kb = Object.keys(b || {}), all = new Set(ka.concat(kb)), d = []; all.forEach(k => { if ((a || {})[k] !== (b || {})[k]) d.push(k); }); return { n: all.size, d }; };
function ifcFacts(txt) {
  const ov = [], pts = []; let m;
  const re = /^#\d+\s*=\s*(IFCDOOR|IFCWINDOW)\((.*)\);$/gm;
  while ((m = re.exec(txt))) ov.push(m[1] + ' ' + m[2].replace(/'[0-9A-Za-z_$]{22}'/g, "'G'").replace(/#\d+/g, '#'));   // its name and Overall sizes, references blanked
  const rp = /IFCCARTESIANPOINTLIST3D\(\((.*?)\)\)/gs; while ((m = rp.exec(txt))) pts.push((m[1].match(/\(/g) || []).length);
  const norm = txt.replace(/'[0-9A-Za-z_$]{22}'/g, "'G'").replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[^']*/g, 'T').replace(/,\d{9,10},/g, ',TS,');
  return { overall: ov.sort(), points: pts, hash: crypto.createHash('sha256').update(norm).digest('hex').slice(0, 16), bytes: txt.length };
}

runE2E('W-FAMILY-BOM-REPLAY', async (t) => {
  const pg = t.pg;
  if (!DIR || !fs.existsSync(DIR)) { console.log('§FBR INCONCLUSIVE no DIR'); t.assert('INCONCLUSIVE no saved models', false, String(DIR)); return; }
  const base = PHASE === 'replay' && fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : null;
  if (PHASE === 'replay' && !base) { t.assert('INCONCLUSIVE no baseline.json (run PHASE=record on main first)', false, BASE); return; }
  const url = pg.url().replace(/\?.*$/, ''), rec = {};
  const settle = async (page) => {
    let last = -1, lastD = null, stable = 0;
    for (let i = 0; i < 300 && stable < 4; i++) {
      const s = await page.evaluate(() => { if (!(window.Bonsai && window.Bonsai.group && window.Bonsai.group())) return { n: -1, d: 0 }; let n = 0, d = 0;
        for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue; n++; const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length);
          let h = 0x811c9dc5 ^ m.userData.featureId; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; } d = (d + h) >>> 0; } return { n, d }; }).catch(() => ({ n: -1, d: 0 }));
      if (s.n > 0 && s.n === last && s.d === lastD) stable++; else stable = 0; last = s.n; lastD = s.d; await t.sleep(1000);
    }
    return last;
  };
  for (const M of MODELS) {
    const file = path.join(DIR, M + '.db'); if (!fs.existsSync(file)) { console.log('§FBR ' + M + ' INCONCLUSIVE missing ' + file); t.assert(M + ' INCONCLUSIVE (no saved file)', false, file); continue; }
    const ctx = await pg.browser().createBrowserContext(), p = await ctx.newPage(); await p.setViewport({ width: 1280, height: 860, deviceScaleFactor: 1 });
    const errs = [], lines = []; p.on('pageerror', e => errs.push(String(e).slice(0, 180))); p.on('console', m => { const s = m.text(); if (/^§/.test(s)) lines.push(s); });
    await p.goto(url, { waitUntil: 'load', timeout: 60000 }); await p.waitForFunction('window.__sceneReady===true && !!window.SQL && !!window.Bonsai', { timeout: 60000 }).catch(() => {}); await t.sleep(1500);
    await p.click('#b-open'); await t.sleep(300);
    const [ch] = await Promise.all([p.waitForFileChooser({ timeout: 10000 }), p.click('#m-open-panel .mo-row[data-key="__local"]')]); await ch.accept([file]);
    const n = await settle(p);
    const S = await p.evaluate(SNAP), counts = lines.filter(l => /^§FAMILY-COUNT fold /.test(l)).map(l => l.replace(/^§FAMILY-COUNT fold /, '')).sort();
    const verify = await p.evaluate(async () => { try { const db = await window.Bonsai.oplog._ensureDb(); const v = await window.KernelOps.verifyChain(db); return !!v.ok; } catch (e) { return 'ERR:' + e.message; } });
    const key = async (k) => { await p.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); const c0 = await p.evaluate(() => window.Bonsai.oplog.cursor); await p.keyboard.down('Control'); await p.keyboard.press(k); await p.keyboard.up('Control');
      const t0 = Date.now(); while (Date.now() - t0 < 30000 && await p.evaluate(() => window.Bonsai.oplog.cursor) === c0) await t.sleep(150); await settle(p); };
    await key('KeyZ'); const SZ = await p.evaluate(SNAP); await key('KeyY'); const SY = await p.evaluate(SNAP);
    const ifc = await p.evaluate(async () => { try { const r = await window.Bonsai.ifc.exportModel({ download: false }); let s = ''; const CH = 32766; for (let i = 0; i < r.bytes.length; i += CH) s += String.fromCharCode.apply(null, r.bytes.subarray(i, Math.min(i + CH, r.bytes.length))); return s; } catch (e) { return null; } });
    const F = ifc ? ifcFacts(ifc) : null, bom = lines.filter(l => /^§FAMILY-BOM /.test(l)).length;
    await ctx.close();
    const dY = diff(S, SY), R = { meshes: n, fids: Object.keys(S).length, S, counts, verify, SZ, SY, redoDiff: dY.d.slice(0, 8), redoSame: diff(S, SY).d.length === 0, ifc: F, errs: errs.length };
    rec[M] = R;
    console.log('§FBR ' + M + ' ' + PHASE + ' meshes=' + n + ' fids=' + R.fids + ' counts=' + JSON.stringify(counts) + ' verify=' + verify + ' redoSame=' + R.redoSame + ' undoDiff=' + diff(S, SZ).d.length + ' redoDiff=' + JSON.stringify(R.redoDiff) +
      ' ifc=' + (F ? JSON.stringify({ overall: F.overall.length, points: F.points.length, hash: F.hash, bytes: F.bytes }) : 'none') + ' §FAMILY-BOM lines=' + bom + ' errs=' + errs.length + (errs[0] ? ' ' + errs[0] : ''));
    if (!(n > 0)) { t.assert(M + ' INCONCLUSIVE (the open drew nothing)', false, ''); continue; }
    if (PHASE === 'record') { t.assert(M + ' recorded (verify=true, no page error)', verify === true && !errs.length, JSON.stringify({ verify, redoSame: R.redoSame, errs: errs.length })); continue; }
    const B = base[M]; if (!B) { t.assert(M + ' INCONCLUSIVE (not in the baseline)', false, ''); continue; }
    const d1 = diff(B.S, S), dz = diff(B.SZ, SZ), dy = diff(B.SY, SY);
    t.assert(M + ' R1 same fid set and every fid\'s mesh hash as the baseline', d1.d.length === 0 && d1.n > 0, d1.d.length + ' of ' + d1.n + ' differ ' + JSON.stringify(d1.d.slice(0, 5)));
    t.assert(M + ' R2 same §FAMILY-COUNT counts', JSON.stringify(B.counts) === JSON.stringify(counts), JSON.stringify({ base: B.counts, now: counts }));
    t.assert(M + ' R3 verify=true; the Ctrl+Z scene and the Ctrl+Y scene = the baseline\'s byte-exact (Ctrl+Y = the opened scene: ' + R.redoSame + ', as on the baseline: ' + B.redoSame + ')', verify === true && dz.d.length === 0 && dy.d.length === 0 && R.redoSame === B.redoSame, JSON.stringify({ verify, undoDiff: dz.d.length, redoDiff: dy.d.length }));
    t.assert(M + ' R4 IFC: same Overall sizes, point counts and normalised hash', !!F && !!B.ifc && JSON.stringify(B.ifc.overall) === JSON.stringify(F.overall) && JSON.stringify(B.ifc.points) === JSON.stringify(F.points) && B.ifc.hash === F.hash,
      JSON.stringify({ overall: [B.ifc && B.ifc.overall.length, F && F.overall.length], points: [B.ifc && B.ifc.points.length, F && F.points.length], hash: [B.ifc && B.ifc.hash, F && F.hash] }));
  }
  if (PHASE === 'record') { fs.writeFileSync(BASE, JSON.stringify(rec)); console.log('§FBR baseline written ' + BASE); }
}, { protocolTimeout: 600000 });
