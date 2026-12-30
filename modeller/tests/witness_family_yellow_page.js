#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-FAMILY-YELLOW, page part (prompts/SPEC_PARAMETRIC_FAMILY.md §2.2 / §2.5). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a part's resize rule is guessed from its shape and shown as a fact: the user cannot see which part of it is evidence and which is a guess,
 * nor switch a guess". Real page, real gestures (Open Duplex, Wall tool, Copy into wall ×3, raycast-verified clicks, typed #dim-param / #dim-type + Enter,
 * the #dim-retype list, the Properties panel's rule <select>, Ctrl+Z / Ctrl+Y). Setup as W-FAMILY-TYPE (wall A, three copies D1 / D3 / D2), the door
 * picked by RULE: the opened model's first door whose w stretch is DEFAULT. Numbers off app state only; nothing judged → INCONCLUSIVE.
 *   P1  D1 selected → the panel's "How it resizes" group; its w stretch row is DEFAULT: yellow row (dm-defrow) + the yellow 'default' chip
 *   P2  w = +0.2 typed, then the w band switched in the row's <select> to the band left of the centre → ONE GEOM_PARAM {path: 'rule.w.band'}; the
 *       mesh's w bands: that band +0.2, the centre band back to its source size; Ctrl+Z byte-exact; Ctrl+Y back
 *   P4  re-selected: the w stretch row reads CHOSEN with the blue 'you' chip
 *   P3  types follow: D2 w = +0.2, `new=` a type on D2, D3 retyped to it (#dim-retype); D2's w band switched → ONE GEOM_TYPE_OVERRIDE; D2 AND D3
 *       both show the switched bands; D1 (untyped) unchanged
 *   PAR incremental = cold replay after each committing step. RED on main: no ladder, no "How it resizes" group.
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_family_yellow_page.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { runE2E } = require('./e2e_harness');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'designer', 'family_yellow');
const T4 = 1e-4;
const inc = (t, name, why) => { console.log('§FYP INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-FAMILY-YELLOW-PAGE', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  fs.mkdirSync(OUT, { recursive: true });
  await pg.evaluate(() => {
    window.__ff = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); return true; },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      hash(f) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16) + ':' + p.count; },
      // the mesh's distinct planes along world axis k, from its min (1e-4 m apart = one plane)
      planes(f, k) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, a = []; for (let i = 0; i < p.count; i++) a.push(k === 0 ? p.getX(i) : k === 1 ? p.getY(i) : p.getZ(i)); a.sort((x, y) => x - y);
        const o = []; for (const v of a) if (!o.length || v - o[o.length - 1] > 1e-4) o.push(v); return o.map(v => Math.round((v - o[0]) * 1e5) / 1e5); },
      rows(n) { const O = window.Bonsai.oplog; return O._geomOps().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.parameters })); },
      len() { return window.Bonsai.oplog.length; },
      allLen() { return window.Bonsai.oplog._allGeom().length; },
      ray(fid, x, y, z) { const m = this.mesh(fid); if (!m) return 'nomesh'; const b = new window.THREE.Box3().setFromObject(m), thinX = (b.max.x - b.min.x) < (b.max.y - b.min.y);
        const o = new window.THREE.Vector3(thinX ? b.min.x - 1 : x, thinX ? y : b.min.y - 1, z), d = new window.THREE.Vector3(thinX ? 1 : 0, thinX ? 0 : 1, 0); m.updateMatrixWorld(true);
        return new window.THREE.Raycaster(o, d, 0, (thinX ? b.max.x - b.min.x : b.max.y - b.min.y) + 2).intersectObject(m, false).length ? 'solid' : 'open'; },
      snap() { const out = {}; for (const m of window.Bonsai.group().children) { if (!m.isMesh || m.userData.featureId == null) continue;
        const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
        m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, r = v => Math.round(v * 1e6), k = String(m.userData.featureId);
        const rec = [p.count, h, r(b.min.x), r(b.min.y), r(b.min.z), r(b.max.x), r(b.max.y), r(b.max.z), m.visible ? 1 : 0].join(',');
        out[k] = out[k] ? out[k] + '|' + rec : rec; } return out; },
      async parity() { const O = window.Bonsai.oplog, inc = this.snap(); await window.Bonsai.clearKernelCache(); window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
        const full = this.snap(), keys = new Set(Object.keys(inc).concat(Object.keys(full))), diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k); return { fids: keys.size, ndiff: diff.length, diff: diff.slice(0, 5) }; },
    };
  });
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__ff.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(40); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(220); };
  const costs = [];
  const PAR = async (name, step) => {
    const r = await pg.evaluate(() => window.__ff.parity());
    console.log('§FYP PAR ' + name + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' e.g. ' + JSON.stringify(r.diff) : '') + ' | ' + ((step && step.line) || (step && step.fb) || 'no §FOLD-INCR line'));
    t.assert('PAR ' + name + ' incremental scene = cold full replay (per fid)', r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' fids differ');
  };
  const edit = async (text) => {
    const n0 = await pg.evaluate(() => window.__ff.allLen()), mark = t.slog.length;
    await typeIn('#dim-param', ''); await pg.click('#dim-param'); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    const l = await waitLine(/^§PARAM commit |^§PARAM-REFUSE /, mark, 60000);
    if (l && /^§PARAM commit /.test(l)) { await t.foldSettled(mark, 60000); costs.push(l); }
    await blur();
    const rows = await pg.evaluate(n => window.Bonsai.oplog._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.p || o.parameters })), n0);
    const fi = t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null, fb = t.slog.slice(mark).filter(x => /§FOLD-INCR-FALLBACK/.test(x)).pop() || null;
    return { line: l, rows, step: { line: fi, fb }, mark };
  };
  const key = async (k) => { await blur(); const mark = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press(k); await pg.keyboard.up('Control');
    await waitLine(/§OPLOG (undo|redo|setUndone)/, mark, 30000); await t.foldSettled(mark, 60000);
    return { line: t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null, fb: t.slog.slice(mark).filter(x => /§FOLD-INCR-FALLBACK/.test(x)).pop() || null }; };
  // select a filling by a real click on its face seen THROUGH its hole (the camera level with its centre, across the wall's thin axis)
  const selectSide = async (fid) => { for (const side of [-5, 5]) if (await selectSide1(fid, side)) return true; return false; };
  const selectSide1 = async (fid, side) => {
    const r = await pg.evaluate((f, sd) => { const b = window.__ff.box(f); if (!b) return null; const c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], thinX = (b[3] - b[0]) < (b[4] - b[1]);
      const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 0, 1); cam.position.set(thinX ? c[0] + sd : c[0], thinX ? c[1] : c[1] + sd, c[2]); ctl.target.set(c[0], c[1], c[2]); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender();
      const p = window.__ff.px(c[0], c[1], c[2]), cv = window.A.renderer.domElement.getBoundingClientRect(), rc = new window.THREE.Raycaster(); rc.setFromCamera(new window.THREE.Vector2((p[0] - cv.left) / cv.width * 2 - 1, -((p[1] - cv.top) / cv.height) * 2 + 1), cam);
      const h = rc.intersectObjects(window.Bonsai.group().children.filter(o => o.isMesh && o.visible && !o.userData.anchor), false)[0]; return { p, first: h ? h.object.userData.featureId : null }; }, fid, side);
    if (!r) return false;
    await pg.mouse.click(r.p[0], r.p[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    const sel = await pg.evaluate(() => window.Bonsai._selId);
    if (sel !== fid) console.log('§FYP select-side want=' + fid + ' firstHit=' + r.first + ' selected=' + sel);
    return sel === fid;
  };

  // ═════ setup: wall A (gx+1 → gx+10), three copies of one Duplex door: D1 at +3.5, D3 at +6.0 (stays on the old, no type), D2 at +8.6 ═════
  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await t.foldSettled(0);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 4), Math.floor(all.min.y)]; });
  const src = await pg.evaluate(() => {
    const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
    const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => { const fo = byId.get(o.parameters.slide.fillingFid); return fo && fo.parameters.ifc_class === 'IfcDoor' && fo.parameters.realGeomHash ? { fid: fo.id, cut: o.id, hash: fo.parameters.realGeomHash } : null; }).filter(Boolean);
    return c.length ? c : null;
  });
  // the rule pick (never a name): the doors of the opened model whose w stretch rule is DEFAULT (several interior bands: a guess to switch); main: no ladder
  if (src) { const pick = await pg.evaluate(async (cands) => { await window.Bonsai.paramLib(); const DP = window.DesignerParam; if (!DP.ladderLib) return { none: 'no ladder (main before §2)' }; await DP.ladderLib();
      const out = []; for (const c of cands) { const L = DP.familyRules(c.fid); const w = L && L.rules.find(r => r.key === 'w.stretch'); if (w && w.level === 'DEFAULT' && w.options.length > 2) out.push(Object.assign({ opts: w.options }, c)); } return { out }; }, src);
    console.log('§FYP pick ' + JSON.stringify(pick).slice(0, 300));
    if (!pick.out || !pick.out.length) { inc(t, 'P1', 'no door with a DEFAULT w rule: ' + (pick.none || 'none of ' + src.length)); return; }
    src.length = 0; pick.out.forEach(x => src.push(x)); }
  await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, 0, 30000);
  await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
  for (let i = 0; i < 5 && await pg.evaluate(() => window.DesignerWall.mode) !== 'line'; i++) { await t.clickSel('#b-wallmode'); await sleep(120); }
  await pg.evaluate((x, y) => window.__ff.plan(x + 5, y + 2, 18), gx, gy);
  const draw = async (a, b) => { const n0 = await pg.evaluate(() => window.__ff.len()), mark = t.slog.length; await click(a[0], a[1]); await click(b[0], b[1]);
    const l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, mark, 30000); if (l && /commit/.test(l)) await t.foldSettled(mark, 60000);
    return (await pg.evaluate(n => window.__ff.rows(n), n0)).find(r => r.op_type === 'GEOM_WALL') || null; };
  const wA = await draw([gx + 1, gy + 2], [gx + 10, gy + 2]);
  await t.clickSel('#b-wall'); await sleep(200);
  if (!wA || !src) { inc(t, 'SETUP', 'wallA=' + (wA && wA.id) + ' door=' + JSON.stringify(src)); return; }
  const A = wA.id;
  const copyInto = async (at) => {
    let picked = null;
    for (const c of src) { await t.flySettle(); const fr = await t.framePickable(c.fid); if (!fr) continue;
      await pg.mouse.click(fr.pt[0], fr.pt[1]); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
      if (await pg.evaluate(() => window.Bonsai._selId) === c.fid) { picked = c; break; } }
    if (!picked) return null;
    await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    await pg.evaluate((x, y) => window.__ff.plan(x, y, 12), at[0], at[1]);
    const n0 = await pg.evaluate(() => window.__ff.len()), mark = t.slog.length, p = await pg.evaluate((x, y) => window.__ff.px(x, y, 3), at[0], at[1]);
    await pg.mouse.click(p[0], p[1]); const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, mark, 30000); if (il && /commit/.test(il)) await t.foldSettled(mark, 60000);
    const added = await pg.evaluate(n => window.__ff.rows(n), n0), ins = added.find(o => o.op_type === 'GEOM_INSERT'), cut = added.find(o => o.op_type === 'GEOM_CUT');
    await pg.keyboard.press('Escape'); await sleep(200);
    console.log('§FYP copy at ' + at.map(v => v.toFixed(2)) + ' → ' + (il || '(no line)').slice(0, 140));
    return ins && cut ? { D: ins.id, cut: cut.id, v: cut.p.void } : null;
  };
  const c1 = await copyInto([gx + 3.5, gy + 2]), c3 = await copyInto([gx + 6.0, gy + 2]), c2 = await copyInto([gx + 8.6, gy + 2]);
  if (!c1 || !c2 || !c3) { inc(t, 'SETUP', 'copies ' + JSON.stringify([c1, c2, c3])); return; }
  const D1 = c1.D, D2 = c2.D, D3 = c3.D;
  const facts = (d) => pg.evaluate((f) => { const b = window.__ff.box(f); if (!b) return null; const kw = (b[3] - b[0]) >= (b[4] - b[1]) ? 0 : 1;
    return { w: b[3 + kw] - b[kw], h: b[5] - b[2], pw: window.__ff.planes(f, kw), hash: window.__ff.hash(f) }; }, d);
  const all = async () => ({ d1: await facts(D1), d2: await facts(D2), d3: await facts(D3) });
  const W0 = (await facts(D1)).w, H0 = (await facts(D1)).h, r6 = v => Math.round(v * 1e6) / 1e6;
  const near = (a, b) => Math.abs(a - b) <= T4;
  const bandsKept = (f0, f) => JSON.stringify(f0.pw.slice(0, 2)) === JSON.stringify(f.pw.slice(0, 2)) && near(f0.w - f0.pw[f0.pw.length - 2], f.w - f.pw[f.pw.length - 2]);
  const typed = async (sel, text, re) => { const n0 = await pg.evaluate(() => window.__ff.allLen()), mark = t.slog.length;
    await typeIn(sel, ''); await pg.click(sel); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    const l = await waitLine(re, mark, 60000); if (l && !/REFUSE/.test(l)) await t.foldSettled(mark, 60000); await blur();
    const rows = await pg.evaluate(n => window.Bonsai.oplog._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.p || o.parameters, gid: o.gid })), n0);
    return { line: l, rows, step: { line: t.slog.slice(mark).filter(x => /§FOLD-INCR changed=/.test(x)).pop() || null, fb: t.slog.slice(mark).filter(x => /§FOLD-INCR-FALLBACK/.test(x)).pop() || null } }; };
  const TYPE_RE = /^§FAMILY-TYPE (duplicate|edit) |^§TYPE-REFUSE |^§TYPE-EDIT /;
  const states = [];
  const s0 = await all(); states.push(s0);
  console.log('§FYP setup A=' + A + ' D1=' + D1 + ' D2=' + D2 + ' D3=' + D3 + ' W0=' + W0 + ' H0=' + H0 + ' ' + JSON.stringify(s0));


  const bandsOf = async (d) => { const f = await facts(d); return f ? f.pw.slice(1).map((v, i) => Math.round((v - f.pw[i]) * 1e4) / 1e4) : null; };
  const panel = () => pg.evaluate(() => { const P = document.getElementById('pp-panel'); if (!P || P.style.display !== 'block') return null;
    return { group: !!P.querySelector('[data-pp-group="How it resizes"]'), rows: Array.from(P.querySelectorAll('.pp-rule')).map(r => ({ key: r.getAttribute('data-pp-rule-key'), level: r.getAttribute('data-pp-level'), yellow: r.classList.contains('dm-defrow'),
      chip: (r.querySelector('.dm-src') || {}).getAttribute ? r.querySelector('.dm-src').getAttribute('data-src') : null, chipBg: r.querySelector('.dm-src') ? getComputedStyle(r.querySelector('.dm-src')).backgroundColor : null,
      sel: r.querySelector('select') ? r.querySelector('select').getAttribute('data-pp-rule') : null, opts: r.querySelector('select') ? Array.from(r.querySelector('select').options).map(o => o.value) : [] })) }; });
  const waitPanel = async (key, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 20000)) { const p = await panel(); if (p && p.rows.some(r => r.key === key)) return p; await sleep(250); } return panel(); };
  // ═════ P1 ═════
  if (!(await selectSide(D1))) { inc(t, 'P1', 'D1 could not be selected by a click'); return; }
  const p1 = await waitPanel('w.stretch'), r1 = p1 && p1.rows.find(r => r.key === 'w.stretch');
  console.log('§FYP P1 panel=' + JSON.stringify(p1).slice(0, 600));
  t.assert('P1 D1 selected → "How it resizes"; its w stretch row is DEFAULT, yellow (dm-defrow) with the yellow default chip', !!p1 && p1.group && !!r1 && r1.level === 'DEFAULT' && r1.yellow && r1.chip === 'default' && r1.chipBg === 'rgb(245, 217, 10)', JSON.stringify(r1));
  if (!r1 || !r1.sel) { inc(t, 'P2-P4', 'no switch on the w stretch row'); return; }
  // ═════ P2 ═════
  const e0 = await edit('w=' + r6(W0 + 0.2)); console.log('§FYP P2 w= ' + (e0.line || '(no line)').slice(0, 160));
  const bW = await bandsOf(D1), hW = (await facts(D1)).hash;
  // the band left of the centre: the interior option just before the selected one
  const opts = r1.opts.map(o => JSON.parse(o)), ci = await pg.evaluate(() => { const s = document.querySelector('#pp-panel select[data-pp-rule="rule.w.band"]'); return s ? s.selectedIndex : -1; });
  const target = opts[ci - 1];
  const n0 = await pg.evaluate(() => window.__ff.allLen()), m2 = t.slog.length;
  await pg.select('#pp-panel select[data-pp-rule="rule.w.band"]', JSON.stringify(target));
  const l2 = await waitLine(/^§FAMILY-RULE-SWITCH |^§PARAM-REFUSE /, m2, 30000); if (l2 && /SWITCH/.test(l2)) await t.foldSettled(m2, 60000);
  const rows2 = await pg.evaluate(n => window.Bonsai.oplog._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.p || o.parameters })), n0), bS = await bandsOf(D1), hS = (await facts(D1)).hash;
  console.log('§FYP P2 switch ' + (l2 || '(no line)').slice(0, 200) + ' rows=' + JSON.stringify(rows2) + ' bands ' + JSON.stringify(bW) + ' → ' + JSON.stringify(bS) + ' | ' + (t.slog.slice(m2).find(l => /^§FAMILY-BOM /.test(l)) || '').slice(0, 200));
  // the switched band (index ci-1 in band order, possibly mirrored by the door's yaw) grew by 0.2, the old centre band is back at its source size
  const grew = (b0, b1) => { if (!b0 || !b1 || b0.length !== b1.length) return false; const d = b1.map((v, i) => Math.round((v - b0[i]) * 1e4) / 1e4); return d.filter(x => x !== 0).length === 2 && d.some(x => Math.abs(x - 0.2) <= 1e-4) && d.some(x => Math.abs(x + 0.2) <= 1e-4); };
  t.assert('P2 the band switched in the select → ONE GEOM_PARAM rule.w.band; one band +0.2 and the centre band back by 0.2 (w unchanged)', rows2.length === 1 && rows2[0].op_type === 'GEOM_PARAM' && rows2[0].p.path === 'rule.w.band' && grew(bW, bS), JSON.stringify({ rows: rows2.length, bW, bS }));
  await PAR('P2 switch');
  await key('KeyZ'); const hU = (await facts(D1)).hash; await key('KeyY'); const hR = (await facts(D1)).hash;
  t.assert('P2 Ctrl+Z → D1 byte-identical to before the switch; Ctrl+Y → the switched mesh', hU === hW && hR === hS, JSON.stringify({ hW, hU, hS, hR }));
  // ═════ P4 ═════
  await pg.evaluate(() => window.Bonsai.select(null)); await sleep(300); await selectSide(D1);
  const p4 = await waitPanel('w.stretch'), r4 = p4 && p4.rows.find(r => r.key === 'w.stretch');
  t.assert('P4 re-selected: the w stretch row reads CHOSEN with the blue "you" chip, not yellow', !!r4 && r4.level === 'CHOSEN' && r4.chip === 'user' && !r4.yellow, JSON.stringify(r4));
  // ═════ P3 types follow ═════
  const hD1 = (await facts(D1)).hash;
  if (!(await selectSide(D2))) { inc(t, 'P3', 'D2 could not be selected'); return; }
  await edit('w=' + r6(W0 + 0.2));
  const eT = await typed('#dim-type', 'new=Yellow ladder', TYPE_RE); console.log('§FYP P3 new= ' + (eT.line || '').slice(0, 160));
  const KEY = (eT.rows.find(r => r.op_type === 'GEOM_TYPE') || {}).id;
  if (!(await selectSide(D3))) { inc(t, 'P3', 'D3 could not be selected'); return; }
  { const m3 = t.slog.length; await pg.select('#dim-retype', String(KEY)); const l3 = await waitLine(/^§TYPE-RETYPE |^§TYPE-REFUSE /, m3, 60000); if (l3 && !/REFUSE/.test(l3)) await t.foldSettled(m3, 60000); console.log('§FYP P3 retype ' + (l3 || '').slice(0, 140)); }
  const b2 = await bandsOf(D2), b3 = await bandsOf(D3);
  if (!(await selectSide(D2))) { inc(t, 'P3', 'D2 could not be re-selected'); return; }
  const pT = await waitPanel('w.stretch'), rT = pT && pT.rows.find(r => r.key === 'w.stretch');
  const optsT = rT ? rT.opts.map(o => JSON.parse(o)) : [], ciT = await pg.evaluate(() => { const s = document.querySelector('#pp-panel select[data-pp-rule="rule.w.band"]'); return s ? s.selectedIndex : -1; });
  const nT = await pg.evaluate(() => window.__ff.allLen()), mT = t.slog.length;
  if (rT && ciT > 0) await pg.select('#pp-panel select[data-pp-rule="rule.w.band"]', JSON.stringify(optsT[ciT - 1]));
  const lT = await waitLine(/^§FAMILY-RULE-SWITCH |^§PARAM-REFUSE /, mT, 30000); if (lT && /SWITCH/.test(lT)) await t.foldSettled(mT, 60000);
  const rowsT = await pg.evaluate(n => window.Bonsai.oplog._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.p || o.parameters })), nT), b2s = await bandsOf(D2), b3s = await bandsOf(D3), hD1b = (await facts(D1)).hash;
  console.log('§FYP P3 ' + (lT || '(no line)').slice(0, 200) + ' rows=' + JSON.stringify(rowsT) + ' D2 ' + JSON.stringify(b2) + ' → ' + JSON.stringify(b2s) + ' D3 ' + JSON.stringify(b3) + ' → ' + JSON.stringify(b3s));
  t.assert('P3 a typed door\'s switch = ONE GEOM_TYPE_OVERRIDE rule.w.band; D2 AND D3 (its type) both take the switched bands; D1 untouched', rowsT.length === 1 && rowsT[0].op_type === 'GEOM_TYPE_OVERRIDE' && rowsT[0].p.path === 'rule.w.band' && grew(b2, b2s) && grew(b3, b3s) && hD1b === hD1,
    JSON.stringify({ rows: rowsT.map(r => r.op_type), b2, b2s, b3, b3s, d1: hD1b === hD1 }));
  await PAR('P3 type switch');
}, { protocolTimeout: 600000 });
