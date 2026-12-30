#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-FAMILY-COUNT, page part (prompts/SPEC_PARAMETRIC_FAMILY.md §1). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a railing made longer stretches the gap between two balusters instead of adding balusters: the §0 rule has no notion of repeated pieces".
 * Real page, real gestures: Open Clinic, a raycast-verified click on the railing, typed "w=…" + Enter, Ctrl+Z / Ctrl+Y, Ctrl+C / Ctrl+V + a click, export.
 * Every claim is a number off app state (op rows, the scene mesh's own pieces, the exported file), never pixels. A claim that judged nothing prints
 * INCONCLUSIVE (= not passed). The railing = the first IfcRailing insert (by id) whose w plan holds a run the app's own checkFamily accepts (a rule pick).
 *   P1  w = ext + 0.5 → ONE GEOM_PARAM; the scene mesh's run (pieces measured off its world positions) holds ⌊(span + 0.5)/P⌋ + 1 pieces at P;
 *       overall length = typed (RED on main: the §0 stretch accepts, the run keeps 13 pieces and one gap widens)
 *   P2  Ctrl+Z → the mesh byte-identical to before (position hash, vertex count); Ctrl+Y → identical to after
 *   P3  w = 0.2 → §PARAM-REFUSE reason=family-count-too-small, 0 rows
 *   P4  Ctrl+C on the railing, Ctrl+V, a click beside it → ONE paste gesture; the copy carries the w row (same piece count); w = ext + 0.24 typed on
 *       the COPY → its run ⌊(span + 0.24)/P⌋ + 1 pieces; the source untouched (hash)
 *   P5  export (EXPORT=0 skips, logged): the source railing's IfcRailing body point list holds the scene mesh's vertex count
 *   PAR after each committing step the incremental scene = a cold full replay per fid
 * usage: flock <lock> timeout 1800 node modeller/tests/witness_family_count_page.js > log 2>&1      (BLDG=Clinic default)
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { runE2E } = require('./e2e_harness');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'designer', 'family');
const BLDG = process.env.BLDG || 'Clinic', T4 = 1e-4;
const inc = (t, name, why) => { console.log('§FCP INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-FAMILY-COUNT-PAGE', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  fs.mkdirSync(OUT, { recursive: true });
  await pg.evaluate(() => {
    window.__fc = {
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      hash(f) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16) + ':' + p.count; },
      // the part's pieces measured off its WORLD mesh (welded 1e-4, joined by triangles): the run along the longer horizontal axis = the largest
      // set of same-shape pieces on one line at one step; returns {w, n, P, steps, verts}
      run(f) { const m = this.mesh(f); if (!m) return null; const g = m.geometry, p = g.attributes.position.array, ix = g.index ? g.index.array : null; if (!ix) return null;
        const nv = p.length / 3, par = new Int32Array(nv); for (let i = 0; i < nv; i++) par[i] = i; const fd = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; }, un = (a, b) => { a = fd(a); b = fd(b); if (a !== b) par[b] = a; };
        const q = v => Math.round(v / 1e-4), at = new Map(); for (let i = 0; i < nv; i++) { const k = q(p[3 * i]) + ',' + q(p[3 * i + 1]) + ',' + q(p[3 * i + 2]); if (at.has(k)) un(at.get(k), i); else at.set(k, i); }
        for (let t2 = 0; t2 < ix.length; t2 += 3) { un(ix[t2], ix[t2 + 1]); un(ix[t2], ix[t2 + 2]); }
        const pcs = new Map(); for (let i = 0; i < nv; i++) { const r = fd(i); if (!pcs.has(r)) pcs.set(r, { v: [], b: [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity] }); const P = pcs.get(r); P.v.push(i); for (let k = 0; k < 3; k++) { const x = p[3 * i + k]; P.b[2 * k] = Math.min(P.b[2 * k], x); P.b[2 * k + 1] = Math.max(P.b[2 * k + 1], x); } }
        const B = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]; for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { B[2 * k] = Math.min(B[2 * k], p[3 * i + k]); B[2 * k + 1] = Math.max(B[2 * k + 1], p[3 * i + k]); }
        const kw = (B[1] - B[0]) >= (B[3] - B[2]) ? 0 : 1, groups = new Map();
        for (const P of pcs.values()) { const key = P.v.length + '|' + [0, 1, 2].map(a => q(P.b[2 * a + 1] - P.b[2 * a])).join(',') + '|' + [0, 1, 2].filter(a => a !== kw).map(a => q(P.b[2 * a])).join(','); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(P.b[2 * kw]); }
        let best = { n: 0 }; for (const xs of groups.values()) { if (xs.length < 3) continue; xs.sort((a, b) => a - b);
          for (let i = 0; i < xs.length - 1;) { const s = xs[i + 1] - xs[i]; let j = i + 1; while (j + 1 < xs.length && Math.abs((xs[j + 1] - xs[j]) - s) <= 1e-4) j++; if (j - i + 1 > best.n) best = { n: j - i + 1, P: s, first: xs[i], last: xs[j] }; i = j; } }
        return { w: B[2 * kw + 1] - B[2 * kw], kw, n: best.n, P: best.P, span: best.n ? best.last - best.first : 0, verts: nv, pieces: pcs.size }; },
      async parity() { const O = window.Bonsai.oplog, snap = () => { const out = {}; for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue;
          const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
          const k = String(m.userData.featureId), rec = p.count + ',' + h + ',' + (m.visible ? 1 : 0); out[k] = out[k] ? out[k] + '|' + rec : rec; } return out; };
        const inc = snap(); await window.Bonsai.clearKernelCache(); window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
        const full = snap(), keys = new Set(Object.keys(inc).concat(Object.keys(full))), diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k); return { fids: keys.size, ndiff: diff.length, diff: diff.slice(0, 5) }; },
    };
  });
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await blur(); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const allLen = () => pg.evaluate(() => window.Bonsai.oplog._allGeom().length);
  const rowsFrom = n => pg.evaluate(k => window.Bonsai.oplog._allGeom().slice(k).map(o => ({ id: o.id, op_type: o.op_type, gid: o.gid, p: o.p || o.parameters })), n);
  const costs = [];
  const PAR = async (name) => { const r = await pg.evaluate(() => window.__fc.parity()); console.log('§FCP PAR ' + name + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' e.g. ' + JSON.stringify(r.diff) : ''));
    t.assert('PAR ' + name + ' incremental scene = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' fids differ'); };
  const select = async (fid) => { await t.flySettle(); const fr = await t.framePickable(fid); if (!fr || !fr.pt) { console.log('§FCP select #' + fid + ' unreachable ' + JSON.stringify(fr)); return false; }
    await pg.mouse.click(fr.pt[0], fr.pt[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    const s = await pg.evaluate(() => window.Bonsai._selId); if (s !== fid) console.log('§FCP select want=' + fid + ' got=' + s + ' aim=' + JSON.stringify(fr)); return s === fid; };
  const edit = async (text) => { const n0 = await allLen(), mark = t.slog.length;
    await typeIn('#dim-param', ''); await pg.click('#dim-param'); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    const l = await waitLine(/^§PARAM commit |^§PARAM-REFUSE /, mark, 60000); if (l && /^§PARAM commit /.test(l)) { await t.foldSettled(mark, 90000); costs.push(l); }
    await blur(); return { line: l, rows: await rowsFrom(n0), fam: t.slog.slice(mark).filter(x => /^§FAMILY/.test(x)), mark }; };
  const key = async (k) => { await blur(); const mark = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press(k); await pg.keyboard.up('Control');
    await waitLine(/§OPLOG (undo|redo|setUndone)/, mark, 30000); await t.foldSettled(mark, 90000); };

  // ═════ setup: open, pick the railing by rule ═════
  await t.open(BLDG); await t.foldSettled(0, 240000);
  await pg.evaluate(() => window.Bonsai.paramLib());
  // the rule pick (works on any build): the first IfcRailing insert whose scene mesh holds a measured run of >= 3 pieces and whose w + 0.5 the app's
  // own checkFamily accepts
  const pick = await pg.evaluate(async () => { const DP = window.DesignerParam, ops = DP.liveOps(), tried = [];
    for (const o of ops) { const P = o.parameters || {}; if (o.op_type !== 'GEOM_INSERT' || P.ifc_class !== 'IfcRailing' || !P.realGeomHash || P.anchorOnly) continue;
      const R = window.__fc.run(o.id); if (!R || R.n < 3) { tried.push(o.id + ':run=' + (R && R.n)); continue; }
      const W = Math.round((R.w + 0.5) * 1e4) / 1e4, t0 = performance.now(), r = await DP.checkFamily(o.id, o, 'w', W, ops), ms = performance.now() - t0; if (!r.ok) { tried.push(o.id + ':' + r.reason); continue; }
      return { fid: o.id, hash: P.realGeomHash, ext: R.w, W, n: R.n, P: R.P, span: R.span, pieces: R.pieces, verts: R.verts, checkMs: Math.round(ms), tried }; }
    return { fid: null, tried }; });
  console.log('§FAMILY-ANALYSE ' + JSON.stringify(pick));
  if (pick.fid == null) { inc(t, 'SETUP', 'no IfcRailing insert whose w run the app accepts: ' + JSON.stringify(pick.tried.slice(0, 8))); return; }
  const F = pick.fid, want = d => Math.floor((pick.span + d) / pick.P + T4 / pick.P) + 1;
  const r0 = await pg.evaluate(f => window.__fc.run(f), F), h0 = await pg.evaluate(f => window.__fc.hash(f), F);
  console.log('§FCP baseline #' + F + ' run=' + JSON.stringify(r0) + ' hash=' + h0);

  // ═════ P1 ═════
  const s1 = await select(F);
  const e1 = await edit('w=' + pick.W), g1 = e1.rows.filter(r => r.op_type === 'GEOM_PARAM'), r1 = await pg.evaluate(f => window.__fc.run(f), F), h1 = await pg.evaluate(f => window.__fc.hash(f), F);
  console.log('§FCP P1 selected=' + s1 + ' ' + (e1.line || '(no line)').slice(0, 300) + ' fam=' + JSON.stringify(e1.fam.map(x => x.slice(0, 200))) + ' run=' + JSON.stringify(r1));
  t.assert('P1 w=' + pick.W + ' on railing #' + F + ' → ONE GEOM_PARAM', s1 && e1.rows.length === 1 && g1.length === 1 && String(g1[0].p.parent) === String(F) && g1[0].p.path === 'w', (e1.line || '(no line)').slice(0, 200));
  if (r1 && r0 && Math.abs(r1.w - r0.w) < 1e-6 && g1.length === 1) inc(t, 'P1 count', 'NO-OP: a w row was written but the railing did not change length: nothing judged');
  else t.assert('P1 the run holds ' + want(0.5) + ' pieces at the source pitch ' + pick.P.toFixed(4) + '; length = typed (main: ' + pick.n + ', one gap widened)',
    !!r1 && r1.n === want(0.5) && Math.abs(r1.P - pick.P) <= T4 && Math.abs(r1.w - pick.W) <= T4, JSON.stringify({ before: r0, after: r1, want: want(0.5) }));
  await PAR('P1 w=');

  // ═════ P2 undo / redo ═════
  await key('KeyZ'); const hu = await pg.evaluate(f => window.__fc.hash(f), F); await PAR('P2 Ctrl+Z');
  await key('KeyY'); const hy = await pg.evaluate(f => window.__fc.hash(f), F); await PAR('P2 Ctrl+Y');
  console.log('§FCP P2 hash before=' + h0 + ' after=' + h1 + ' undo=' + hu + ' redo=' + hy);
  t.assert('P2 Ctrl+Z restores the railing byte-identical; Ctrl+Y gives the counted one back', hu === h0 && hy === h1 && h1 !== h0, JSON.stringify({ h0, h1, hu, hy }));

  // ═════ P3 refusal ═════
  { const s = await select(F), e = await edit('w=0.2');
    console.log('§FCP P3 selected=' + s + ' ' + (e.line || '(no line)').slice(0, 300) + ' rows=' + e.rows.length);
    t.assert('P3 w=0.2 refused family-count-too-small, 0 rows', s && !!e.line && /^§PARAM-REFUSE reason=family-count-too-small /.test(e.line) && e.rows.length === 0, (e.line || '(no line)').slice(0, 220)); }

  // ═════ P4 copy / paste, then w= on the copy ═════
  { const s = await select(F); await blur();
    const mk = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyC'); await pg.keyboard.up('Control'); await waitLine(/^§CLIPBOARD copy /, mk, 10000);
    await pg.keyboard.down('Control'); await pg.keyboard.press('KeyV'); await pg.keyboard.up('Control'); const pl = await waitLine(/^§CLIPBOARD place /, mk, 10000);
    // a click 3 m beside the railing (across its length), on the paste plane: the app's own projection helper
    const at = await pg.evaluate((f) => { const m = window.__fc.mesh(f), b = new window.THREE.Box3().setFromObject(m), c = b.getCenter(new window.THREE.Vector3()), kw = (b.max.x - b.min.x) >= (b.max.y - b.min.y) ? 0 : 1;
      const tgt = kw === 0 ? [c.x, c.y + 3, b.min.z] : [c.x + 3, c.y, b.min.z], cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set((c.x + tgt[0]) / 2, (c.y + tgt[1]) / 2, b.min.z + 14); ctl.target.set((c.x + tgt[0]) / 2, (c.y + tgt[1]) / 2, b.min.z); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender();
      const p = window.__worldToClient(tgt[0], tgt[1], tgt[2]); return { tgt, px: [p.x, p.y], inView: p.inView }; }, F);
    const n0 = await allLen(), mp = t.slog.length; await pg.mouse.move(at.px[0], at.px[1]); await sleep(150); await pg.mouse.move(at.px[0] + 1, at.px[1]); await sleep(150); await pg.mouse.click(at.px[0] + 1, at.px[1]);
    const pl2 = await waitLine(/^§CLIPBOARD paste /, mp, 60000); if (pl2) await t.foldSettled(mp, 90000);
    const rows = await rowsFrom(n0), ins = rows.filter(r => r.op_type === 'GEOM_INSERT'), par = rows.filter(r => r.op_type === 'GEOM_PARAM'), C = ins.length ? ins[0].id : null;
    const rc = C != null ? await pg.evaluate(f => window.__fc.run(f), C) : null, hs = await pg.evaluate(f => window.__fc.hash(f), F);
    console.log('§FCP P4 copy selected=' + s + ' ' + (pl || '(no place line)').slice(0, 160) + ' | ' + (pl2 || '(no paste line)').slice(0, 220) + ' rows=' + JSON.stringify(rows.map(r => [r.id, r.op_type, r.gid])) + ' copy run=' + JSON.stringify(rc));
    t.assert('P4 Ctrl+C / Ctrl+V + a click = ONE paste gesture: the railing\'s copy + its w row; the copy holds the same ' + want(0.5) + ' pieces',
      !!pl2 && ins.length === 1 && par.length === 1 && String(par[0].p.parent) === String(C) && new Set(rows.map(r => r.gid)).size === 1 && !!rc && rc.n === want(0.5), JSON.stringify({ ins: ins.length, par: par.length, gids: [...new Set(rows.map(r => r.gid))], run: rc }));
    await PAR('P4 paste');
    if (C != null) {
      const W2 = Math.round((pick.ext + 0.24) * 1e4) / 1e4, sc = await select(C), e = await edit('w=' + W2), rc2 = await pg.evaluate(f => window.__fc.run(f), C), hs2 = await pg.evaluate(f => window.__fc.hash(f), F);
      console.log('§FCP P4 copy w=' + W2 + ' selected=' + sc + ' ' + (e.line || '(no line)').slice(0, 260) + ' run=' + JSON.stringify(rc2) + ' source hash ' + hs + ' → ' + hs2);
      t.assert('P4 w=' + W2 + ' on the COPY → its run ' + want(0.24) + ' pieces at the pitch, length typed; the source railing untouched',
        sc && e.rows.length === 1 && !!rc2 && rc2.n === want(0.24) && Math.abs(rc2.P - pick.P) <= T4 && Math.abs(rc2.w - W2) <= T4 && hs2 === hs, JSON.stringify({ rows: e.rows.length, run: rc2, want: want(0.24), src: [hs, hs2] }));
      await PAR('P4 w= on the copy');
    } else inc(t, 'P4 w= on the copy', 'no copy was pasted');
  }

  // ═════ P5 export ═════
  if (process.env.EXPORT === '0') console.log('§FCP P5 skipped (EXPORT=0): not judged');
  else {
    const t0 = Date.now(), ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
    const bytes = Buffer.from(ex, 'base64'), f = path.join(OUT, 'P5_family_count_' + BLDG + '.ifc'); fs.writeFileSync(f, bytes);
    const L = new Map(); bytes.toString('latin1').split(/;\s*\n/).forEach(s => { const m = /^\s*#(\d+)\s*=\s*([A-Z0-9]+)\s*\((.*)\)\s*$/s.exec(s); if (m) L.set(+m[1], { t: m[2], a: m[3] }); });
    const args = a => { const o = []; let d = 0, q = false, cur = ''; for (const ch of a) { if (ch === "'") q = !q; if (!q && ch === '(') d++; if (!q && ch === ')') d--; if (!q && d === 0 && ch === ',') { o.push(cur.trim()); cur = ''; } else cur += ch; } o.push(cur.trim()); return o; };
    const refs = s => (String(s).match(/#\d+/g) || []).map(x => +x.slice(1));
    const rail = [...L.entries()].find(([, v]) => v.t === 'IFCRAILING' && args(v.a)[2] === "'IfcRailing " + F + "'");
    const sceneVerts = (await pg.evaluate(f => window.__fc.run(f), F)).verts;
    let pts = null; if (rail) { const pds = L.get(refs(args(rail[1].a)[6])[0]); const reps = pds ? refs(args(pds.a)[2]).map(i => L.get(i)).filter(Boolean) : [];
      for (const r of reps) for (const it of refs(args(r.a)[3]).map(i => L.get(i)).filter(Boolean)) if (it.t === 'IFCTRIANGULATEDFACESET') { const pl = L.get(refs(args(it.a)[0])[0]); if (pl) pts = (pl.a.match(/\(\s*-?[\d.E+-]+\s*,\s*-?[\d.E+-]+\s*,\s*-?[\d.E+-]+\s*\)/gi) || []).length; } }
    console.log('§FCP P5 file=' + f + ' bytes=' + bytes.length + ' ms=' + (Date.now() - t0) + ' railing=' + (rail ? '#' + rail[0] : 'none') + ' points=' + pts + ' scene verts=' + sceneVerts);
    if (!rail) inc(t, 'P5 export', 'no IfcRailing named "IfcRailing ' + F + '" in the file');
    else t.assert('P5 the exported IfcRailing body holds the counted mesh: ' + sceneVerts + ' points', pts === sceneVerts, JSON.stringify({ pts, sceneVerts }));
  }
  console.log('§FCP-COST ' + costs.map(l => l.replace(/^§PARAM commit /, '')).join(' || '));
  t.slog.filter(l => /^§FAMILY|§PARAM-REFUSE/.test(l)).forEach(l => console.log('  app: ' + l.slice(0, 300)));
}, { protocolTimeout: 1800000 });
