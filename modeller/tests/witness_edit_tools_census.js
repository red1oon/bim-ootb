#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-EDIT-TOOLS-CENSUS (prompts/SPEC_LEVELS_JOINS.md §3 step 0). Read the log after every run; an exit code is not evidence.
 * ISSUE: "which edit tools work on DRAWN walls, slabs and roofs is not known one by one" — a MEASUREMENT, not a pass/fail of a feature: it prints
 * one §EDIT-CENSUS line per (tool × element) cell and asserts only that each cell was judged (a cell it could not reach prints INCONCLUSIVE).
 * Duplex, clear ground; a wall, a floor and a hip roof drawn with the real tools. Tools: move and rotate are the gizmo's commits (window.__commitMove /
 * commitRotate through the selection: what the drag calls), scale the gizmo's scale commit; mirror / offset / split / trim-extend are looked for as
 * controls on the page (toolbar buttons, gizmo handles, a command) — absent = "no control". For a tool that exists, a cell records: the row written,
 * whether the mesh moved as asked (AABB, ≤1e-5), whether the IFC export holds the element where the screen shows it (IfcOpenShell world bbox ≤1e-4),
 * and whether one Ctrl+Z restores it byte-for-byte.
 * usage: flock /tmp/claude-1000/browser.lock timeout 1800 node modeller/tests/witness_edit_tools_census.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { runE2E } = require('./e2e_harness');
const OUT = path.join(os.homedir(), '.cache', 'author_feas', 'edit_tools');
const sleep = ms => new Promise(r => setTimeout(r, ms));

runE2E('W-EDIT-TOOLS-CENSUS', async (t) => {
  const pg = t.pg; fs.mkdirSync(OUT, { recursive: true });
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const settle = async (mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 90000)) { if (t.slog.slice(mark).some(l => /^§BONSAI chain ops=/.test(l)) && await pg.evaluate(() => !!(window.Bonsai && window.Bonsai._pending && window.Bonsai._pending.size === 0))) return true; await sleep(250); } return false; };
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const noToast = async () => { const t0 = Date.now(); while (Date.now() - t0 < 12000 && await pg.evaluate(() => !!document.querySelector('#toast-stack .toast'))) await sleep(250); };
  const typeIn = async (sel, v) => { await noToast(); await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await blur(); };
  const clickSel = async (sel) => { await pg.click(sel); await sleep(200); };
  const DW = () => pg.evaluate(() => window.DesignerWall ? { active: window.DesignerWall.active, tool: window.DesignerWall.tool, mode: window.DesignerWall.mode, kind: window.DesignerWall.kind } : null);
  const toolOn = async (tool) => { const s = await DW(); if (!(s && s.active && s.tool === tool)) { const m = t.slog.length; await clickSel('#b-' + tool); await waitLine(/§(WALL|SLAB|ROOF) tool on/, m, 60000); } };
  const toolOff = async () => { const s = await DW(); if (s && s.active) { await clickSel('#b-' + s.tool); await sleep(200); } };
  const setMode = async (m) => { for (let i = 0; i < 6 && (await DW()).mode !== m; i++) { await clickSel('#b-wallmode'); await sleep(120); } };
  const setKind = async (k) => { for (let i = 0; i < 4 && (await DW()).kind !== k; i++) { await clickSel('#b-slabkind'); await sleep(120); } };
  const len = () => pg.evaluate(() => window.Bonsai.oplog._allGeom().length);
  const rowsFrom = (n) => pg.evaluate(n0 => window.Bonsai.oplog._allGeom().slice(n0).map(o => ({ id: o.id, op_type: o.op_type, undone: !!o.undone, p: o.p || o.parameters })), n);
  await pg.evaluate(() => {
    window.__ec = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      hash(f) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; } m.updateMatrixWorld(true); return p.count + ':' + h + ':' + m.matrixWorld.elements.map(v => Math.round(v * 1e6)).join(','); },
      controls() {   // what the page offers for the four tools nobody has measured (ids, titles, labels of buttons and gizmo handles)
        const words = { mirror: /mirror|flip/i, offset: /offset/i, split: /split/i, trim: /trim|extend/i }, out = {};
        const els = Array.from(document.querySelectorAll('button, [role=button], .pill, input[type=button]')).map(e => [e.id || '', e.title || '', (e.textContent || '').trim().slice(0, 40)].join(' | '));
        const handles = []; try { window.A.scene.traverse(o => { if (o.userData && (o.userData.moveAxis || o.userData.handle)) handles.push(String(o.userData.moveAxis || o.userData.handle)); }); } catch (e) { }
        Object.keys(words).forEach(k => { out[k] = els.filter(x => words[k].test(x)).concat(handles.filter(x => words[k].test(x))); });
        return { out, buttons: els.length, handles: Array.from(new Set(handles)) };
      },
    };
  });
  const click = async (x, y) => { const p = await pg.evaluate((a, b) => window.__ec.px(a, b, 0), x, y); await pg.mouse.move(p[0], p[1]); await sleep(50); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const undo = async () => { await blur(); const n0 = await pg.evaluate(() => window.Bonsai.oplog.cursor), m = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control');
    const t0 = Date.now(); while (Date.now() - t0 < 30000 && await pg.evaluate(() => window.Bonsai.oplog.cursor) === n0) await sleep(150); await settle(m); };

  await t.open('Duplex');
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await t.foldSettled(0, 180000);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x + 6), Math.floor(all.min.y)]; });
  // the three drawn elements
  const E = {};
  {
    await toolOn('wall'); await setMode('line'); await typeIn('#dim-wall-t', '0.2'); await typeIn('#dim-wall-h', '3');
    await pg.evaluate((x, y) => window.__ec.plan(x, y, 16), gx + 2, gy); let n0 = await len(), m = t.slog.length; await click(gx, gy); await click(gx + 4, gy);
    let l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m); if (l && / commit /.test(l)) await settle(m); E.wall = ((await rowsFrom(n0)).find(r => r.op_type === 'GEOM_WALL') || {}).id;
    await toolOn('slab'); await setKind('floor'); await setMode('rect'); await typeIn('#dim-slab-t', '0.2');
    await pg.evaluate((x, y) => window.__ec.plan(x, y, 16), gx + 2, gy + 6); n0 = await len(); m = t.slog.length; await click(gx, gy + 4); await click(gx + 4, gy + 6);   // 4 × 2: a rotation shows in its box
    l = await waitLine(/^§SLAB commit |§SLAB-REFUSE/, m); if (l && / commit /.test(l)) await settle(m); E.slab = ((await rowsFrom(n0)).find(r => r.op_type === 'GEOM_SLAB') || {}).id;
    await toolOn('roof'); await setMode('rect'); await typeIn('#dim-roof-t', '0.2'); await typeIn('#dim-roof-pitch', '30'); await typeIn('#dim-roof-oh', ''); await typeIn('#dim-roof-z', '3');
    await pg.evaluate((x, y) => window.__ec.plan(x, y, 16), gx + 2, gy + 12); n0 = await len(); m = t.slog.length; await click(gx, gy + 10); await click(gx + 4, gy + 12);
    await waitLine(/§ROOF outline |§ROOF-REFUSE/, m); await blur(); await pg.keyboard.press('Enter');
    l = await waitLine(/^§ROOF commit |§ROOF-REFUSE/, m); if (l && / commit /.test(l)) await settle(m); E.roof = ((await rowsFrom(n0)).find(r => r.op_type === 'GEOM_ROOF') || {}).id;
    console.log('§EDIT-CENSUS roof ' + (l || '(no line)').slice(0, 200) + ' mesh=' + (E.roof != null ? await pg.evaluate(f => !!window.__ec.mesh(f), E.roof) : null) + ' foldLines=' + JSON.stringify(t.slog.slice(m).filter(x => /FAIL|fail|error|REFUSE|§BONSAI chain/.test(x)).slice(-4).map(x => x.slice(0, 140))));
    await toolOff();
  }
  console.log('§EDIT-CENSUS elements ' + JSON.stringify(E));
  const C = await pg.evaluate(() => window.__ec.controls());
  console.log('§EDIT-CENSUS controls buttons=' + C.buttons + ' gizmoHandles=' + JSON.stringify(C.handles) + ' found=' + JSON.stringify(C.out));
  const cells = [];
  const cell = (tool, el, o) => { cells.push(Object.assign({ tool, el }, o)); console.log('§EDIT-CENSUS cell tool=' + tool + ' element=' + el + ' ' + JSON.stringify(o)); };
  // move / rotate / scale through the gizmo's own commits, each judged then undone
  const near = (a, b, e) => Math.abs(a - b) <= e;
  for (const el of ['wall', 'slab', 'roof']) {
    const fid = E[el]; if (fid == null) { ['move', 'rotate', 'scale'].forEach(tl => cell(tl, el, { judged: false, why: 'not drawn' })); continue; }
    for (const tool of ['move', 'rotate', 'scale']) {
      await pg.evaluate(f => window.Bonsai.select(f), fid); await sleep(700);
      const b0 = await pg.evaluate(f => window.__ec.box(f), fid);
      if (!b0) { cell(tool, el, { judged: false, why: 'no mesh on screen for #' + fid }); continue; }
      const h0 = await pg.evaluate(f => window.__ec.hash(f), fid), n0 = await len(), m = t.slog.length;
      const ok = await pg.evaluate(async (tl) => { try { if (tl === 'move') await window.__commitMove(1, 0, 0); else if (tl === 'rotate') { if (window.__commitRotate) await window.__commitRotate(90); else return 'no-commit-hook'; } else { if (window.__commitScale) await window.__commitScale('x', 1.5); else return 'no-commit-hook'; } return 'ok'; } catch (e) { return 'threw ' + e.message; } }, tool);
      await settle(m, 60000); await pg.keyboard.press('Escape'); await sleep(200);
      const rows = await rowsFrom(n0), b1 = await pg.evaluate(f => window.__ec.box(f), fid);
      const c0 = b0 && [(b0[0] + b0[3]) / 2, (b0[1] + b0[4]) / 2], w0 = b0 && [b0[3] - b0[0], b0[4] - b0[1]], w1 = b1 && [b1[3] - b1[0], b1[4] - b1[1]], c1 = b1 && [(b1[0] + b1[3]) / 2, (b1[1] + b1[4]) / 2];
      const asked = tool === 'move' ? (b1 && near(b1[0] - b0[0], 1, 1e-5) && near(b1[3] - b0[3], 1, 1e-5) && near(b1[1], b0[1], 1e-5))
        : tool === 'rotate' ? (b1 && near(w1[0], w0[1], 1e-4) && near(w1[1], w0[0], 1e-4) && near(c1[0], c0[0], 1e-4) && near(c1[1], c0[1], 1e-4))
        : (b1 && near(w1[0], w0[0] * 1.5, 1e-4));
      // export: the element's world bbox in the file vs the screen (IfcOpenShell)
      let exp = null;
      if (rows.length) {
        const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return btoa(Array.from(r.bytes, c => String.fromCharCode(c)).join('')); });
        const f = path.join(OUT, 'cell_' + tool + '_' + el + '.ifc'); fs.writeFileSync(f, Buffer.from(ex, 'base64'));
        const name = (el === 'wall' ? 'Wall ' : el === 'slab' ? 'Floor ' : 'Roof ') + fid;
        const r = cp.spawnSync(require('./pyenv.js'), ['-c', 'import sys,json,ifcopenshell,ifcopenshell.geom as G\nf=ifcopenshell.open(sys.argv[1]);s=G.settings();s.set("use-world-coords",True)\nfor e in f.by_type("IfcProduct"):\n  if e.Name==sys.argv[2]:\n    v=G.create_shape(s,e).geometry.verts;xs,ys,zs=v[0::3],v[1::3],v[2::3];print(json.dumps([min(xs),min(ys),min(zs),max(xs),max(ys),max(zs)]));break\nelse: print("null")', f, name], { encoding: 'utf8' });
        let fb = null; try { fb = JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { fb = null; }
        exp = fb && b1 ? Math.max(...fb.map((v, i) => Math.abs(v - b1[i]))) : null;
      }
      if (rows.length) await undo();   // a refused tool wrote nothing: there is nothing of its to undo (an undo here would take the previous gesture)
      const h2 = await pg.evaluate(f => window.__ec.hash(f), fid);
      cell(tool, el, { judged: true, commit: ok, rows: rows.map(r => r.op_type), meshAsAsked: !!asked, exportDiff: exp, undoByteExact: h2 === h0, box0: b0 && b0.map(v => +v.toFixed(4)), box1: b1 && b1.map(v => +v.toFixed(4)) });
    }
    ['mirror', 'offset', 'split', 'trim-extend'].forEach(tl => { const k = tl === 'trim-extend' ? 'trim' : tl; cell(tl, el, { judged: true, control: C.out[k].length ? C.out[k] : 'none on the page (no button, no gizmo handle, no command)' }); });
  }
  console.log('§EDIT-CENSUS TABLE ' + JSON.stringify(cells.map(c => [c.tool, c.el, c.control ? (Array.isArray(c.control) ? 'control: ' + c.control.join(';') : 'no control') : c.judged ? (c.rows && c.rows.join('+')) + ' mesh=' + c.meshAsAsked + ' export=' + (c.exportDiff == null ? 'n/a' : (+c.exportDiff).toExponential(1)) + ' undo=' + c.undoByteExact : 'not judged'])));
  const unjudged = cells.filter(c => !c.judged);
  t.assert('CENSUS every (tool × element) cell was judged (' + cells.length + ' cells)', cells.length === 21 && unjudged.length === 0, unjudged.map(c => c.tool + '/' + c.el).join(','));
}, { protocolTimeout: 600000 });
