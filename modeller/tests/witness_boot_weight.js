#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-BOOT-WEIGHT (bim-compiler prompts/BROWSER_BOOT_WEIGHT.md, §MEASURED 2026-12-12 moves 1-4). Read the log after every run.
 *
 * THE ISSUE THIS PROVES OR DISPROVES: "the Modeller page open loads code only actions use". Measured on main f27d8028: the bare page
 * fetched 73 JS files, 8.66 MB decoded, and `common/lib/web-ifc-api-iife.js` (5.9 MB, 68% of it) is used only by Export / reports.
 * A file moved to load-on-first-use must (B1) not be fetched by the page open or by opening a building, (B2) be fetched ONCE at the
 * first action that needs it and that action must still work, (B3) show the open's weight as numbers, never "lighter" with no number.
 *
 *   B1 ABSENT-AT-OPEN   — after the bare page open AND after opening Duplex, no resource entry names a moved file. RED on main
 *                         (each was a <script> tag). This is also the falsifier: put the tag back and B1 fails.
 *   B2 FIRST-USE        — per group, the real action: webifc = #b-export ▸ IFC (the user's click), then a second export + re-import
 *                         of its bytes: the file is fetched exactly once, the export says "IFC exported", the bytes are an
 *                         ISO-10303-21 file whose re-import counts the same walls/products > 0. A group with no action run = INCONCLUSIVE.
 *   B3 WEIGHT-NUMBERS   — §BOOT_WEIGHT line at the bare open: js files, jsKB (decoded), moved KB, heapMB after GC. Heap must be a
 *                         number and jsKB > 0, else INCONCLUSIVE (a weight claim with no number).
 * Groups (BW_GROUPS, default all): webifc; designer (designer_wall.js + wall_geom.js + roof_geom.js, first use = a real click on #b-wall, then a 2-click wall:
 * each fetched exactly once, the tool turns on, the wall commits, one "loaded on first use" line each; designer_param.js (§3 GEOM_PARAM), first use =
 * that wall selected and "h=3.2" + Enter in #dim-param: fetched exactly once, the edit commits one row; then, through #b-slab, a floor (§2: nothing
 * fetched again)). INCONCLUSIVE counts as not passed (exit 1), never PASS.
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_boot_weight.js > log 2>&1
 */
'use strict';
const path = require('path');
const { runE2E } = require('./e2e_harness.js');
const GROUPS = {
  webifc: { files: ['common/lib/web-ifc-api-iife.js'] },
  // §WALL (prompts/SPEC_DESIGNER_PARITY.md §1 / §5 "Lazy"): the Wall tool and the wall footprint owner load on the first Wall click
  // §SLAB/§ROOF (§2, §5 "WallGeom, RoofGeom … one lazy module"): roof_geom.js comes with wall_geom.js; the Slab / Roof tools are the same module
  // + §PARAM (SPEC_DESIGNER_PARITY.md §3): designer_param.js, the dimension edit, on the first edit
  // + §PALETTE (SPEC_DESIGNER_PARITY.md §5): designer_palette.js, the palette store + panel, comes with the Wall tool (its type list shows the palette's wall types)
  // + §LEVEL (SPEC_LEVELS_JOINS.md §1.3): level_geom.js comes in the same promise as wall_geom.js / roof_geom.js
  designer: { files: ['modeller/designer_wall.js', 'modeller/wall_geom.js', 'modeller/roof_geom.js', 'modeller/level_geom.js', 'modeller/designer_param.js', 'modeller/designer_palette.js'] },
};
const want = (process.env.BW_GROUPS || Object.keys(GROUPS).join(',')).split(',').filter(g => GROUPS[g]);
const BLDG = process.env.BLDG || 'Duplex';

runE2E('W-BOOT-WEIGHT', async (t) => {
  const pg = t.pg, cdp = await pg.target().createCDPSession(); await cdp.send('Performance.enable');
  const inconclusive = (n, why) => { console.log('§BOOT_WEIGHT INCONCLUSIVE ' + n + ' ' + why); t.assert(n + ' INCONCLUSIVE', false, why); };
  const res = () => pg.evaluate(() => performance.getEntriesByType('resource').map(e => ({ n: e.name.replace(/^https?:\/\/[^/]+\//, '').replace(/\?.*$/, ''), b: e.decodedBodySize })));
  const hits = (rs, f) => rs.filter(r => r.n === f || r.n.endsWith('/' + f)).length;
  const moved = want.flatMap(g => GROUPS[g].files);

  // B3 the weight of the bare open
  await t.sleep(3000);
  await cdp.send('HeapProfiler.collectGarbage');
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  const r0 = await res(), js = r0.filter(r => /\.m?js$/.test(r.n)), kb = a => Math.round(a.reduce((s, r) => s + (r.b || 0), 0) / 1024);
  const heapMB = m.JSHeapUsedSize ? +(m.JSHeapUsedSize / 1048576).toFixed(1) : null, movedKB = kb(r0.filter(r => moved.some(f => r.n.endsWith(f))));
  console.log('§BOOT_WEIGHT page=modeller.html js=' + js.length + ' jsKB=' + kb(js) + ' wasm=' + r0.filter(r => /\.wasm$/.test(r.n)).length + ' movedFetchedKB=' + movedKB + ' heapMB=' + heapMB + ' scriptMs=' + Math.round((m.ScriptDuration || 0) * 1000) + ' groups=' + want.join(','));
  if (heapMB == null || !(kb(js) > 0)) inconclusive('B3 WEIGHT-NUMBERS', 'heapMB=' + heapMB + ' jsKB=' + kb(js));
  else t.assert('B3 WEIGHT-NUMBERS heap and JS bytes at open are numbers', true, 'js=' + js.length + ' jsKB=' + kb(js) + ' heapMB=' + heapMB);

  // B1 at the bare open
  if (!moved.length) inconclusive('B1 ABSENT-AT-OPEN', 'no group selected (BW_GROUPS=' + process.env.BW_GROUPS + ')');
  for (const f of moved) t.assert('B1 ABSENT-AT-OPEN bare page does not fetch ' + f, hits(r0, f) === 0, 'fetched=' + hits(r0, f));

  // B1 after opening a building (nothing at open may need a moved file)
  await t.open(BLDG);
  let n = 0; for (let i = 0; i < 300 && !n; i++) { n = await pg.evaluate(() => window.Bonsai && window.Bonsai.group ? window.Bonsai.group().children.length : 0); if (!n) await t.sleep(1000); }
  await t.sleep(4000);
  const r1 = await res(); console.log('§BOOT_WEIGHT after-open bldg=' + BLDG + ' meshes=' + n + ' js=' + r1.filter(r => /\.m?js$/.test(r.n)).length + ' jsKB=' + kb(r1.filter(r => /\.m?js$/.test(r.n))));
  // Rule 2 evidence (BROWSER_BOOT_WEIGHT.md): which walkers the Open itself calls, read from their own § lines (not from names)
  const cnt = re => t.slog.filter(l => re.test(l)).length, ri = t.slog.find(l => /§MODELLER-ROOM-INJECT/.test(l)) || '';
  console.log('§BOOT_WEIGHT open-callers bldg=' + BLDG + ' dwInit=' + cnt(/^§DW dwInit /) + ' discRoster=' + cnt(/^§DISC-WALK roster registered/) + ' roomWalker=' + cnt(/^§ROOM-WALKER /) +
    ' rwInit=' + cnt(/^§RW|rwInit/) + ' roomInject="' + ri.slice(0, 140) + '"');
  if (!n) inconclusive('B1 ABSENT-AFTER-OPEN', BLDG + ' drew 0 meshes');
  else for (const f of moved) t.assert('B1 ABSENT-AFTER-OPEN opening ' + BLDG + ' does not fetch ' + f, hits(r1, f) === 0, 'fetched=' + hits(r1, f));

  // B2 webifc: the user's Export ▸ IFC, then a second use + re-import
  if (want.includes('webifc')) {
    const F = GROUPS.webifc.files[0];
    await pg.evaluate(() => document.getElementById('b-export').click());
    await pg.waitForSelector('.me-row[data-key="ifc"]', { visible: true, timeout: 30000 });
    await pg.evaluate(() => document.querySelector('.me-row[data-key="ifc"]').click());
    await pg.waitForFunction(() => /IFC exported|FAIL /.test(document.getElementById('stat').textContent), { timeout: 240000 }).catch(() => {});
    const stat = await pg.evaluate(() => document.getElementById('stat').textContent.slice(0, 160));
    const two = await pg.evaluate(async () => { try { const b = await window.Bonsai.ifc.exportModel({ download: false }), back = await window.Bonsai.ifc.reimport(b.bytes);
      return { head: new TextDecoder().decode(b.bytes.slice(0, 13)), bytes: b.bytes.length, walls: b.walls, back: { walls: back.walls, contained: back.spatial && back.spatial.contained, byClass: back.byClass } }; } catch (e) { return { err: String(e && e.message || e) }; } });
    const r2 = await res(), fetched = hits(r2, F);
    console.log('§BOOT_WEIGHT B2 webifc stat="' + stat + '" fetched=' + fetched + ' second=' + JSON.stringify(two).slice(0, 300));
    const loadLine = t.slog.filter(l => /web-ifc-api-iife\.js loaded on first use/.test(l)).length;
    if (!/IFC exported/.test(stat) && !two.bytes) inconclusive('B2 FIRST-USE webifc', 'no export ran: ' + stat);
    else {
      t.assert('B2 FIRST-USE webifc the user\'s Export ▸ IFC works', /IFC exported/.test(stat), stat);
      t.assert('B2 FIRST-USE webifc fetched exactly once over two exports', fetched === 1, 'fetched=' + fetched);
      t.assert('B2 FIRST-USE webifc the bytes are an IFC file that re-imports with elements', !two.err && two.head === 'ISO-10303-21;' && two.back && (two.back.walls > 0 || two.back.contained > 0),
        two.err || ('head=' + two.head + ' back=' + JSON.stringify(two.back).slice(0, 160)));
      t.assert('B2 FIRST-USE webifc says it loaded on first use (one §-line)', loadLine === 1, 'lines=' + loadLine);
    }
  }
  // B2 designer: the user's Wall click (then a second toggle and a drawn wall: nothing is fetched again)
  if (want.includes('designer')) {
    const F = GROUPS.designer.files, before = await res();
    const pre = F.map(f => hits(before, f));
    await pg.evaluate(() => document.getElementById('b-wall').click());
    await pg.waitForFunction(() => !!(window.DesignerWall && window.DesignerWall.active), { timeout: 60000 }).catch(() => {});
    const on1 = await pg.evaluate(() => !!(window.DesignerWall && window.DesignerWall.active));
    await pg.evaluate(() => { document.getElementById('b-wall').click(); document.getElementById('b-wall').click(); });   // off, on again: no second fetch
    const drew = await pg.evaluate(async () => { const W = window.DesignerWall; W._ui.t.value = '0.2'; W._ui.h.value = '3'; W.cycleMode('line'); W.addPoint(0, -40, true); const r = await W.addPoint(6, -40, true); W.toggle(false); return r && r.ok ? r.rows : (r && r.reason); });
    // §PARAM: select the drawn wall, type h=3.2 in the dimension field, Enter (the field's own keydown) — then a second edit: nothing fetched again
    const edited = await pg.evaluate(async () => {
      const O = window.Bonsai.oplog, w = O._geomOps().filter(o => o.op_type === 'GEOM_WALL').pop(); if (!w) return 'no-wall';
      window.Bonsai.select(w.id); const f = document.getElementById('dim-param'); if (!f) return 'no-field';
      const n0 = O.length, go = async (v) => { const want = O.length + 1; f.value = v; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        for (let i = 0; i < 300 && O.length < want; i++) await new Promise(r => setTimeout(r, 100)); };
      await go('h=3.2'); await go('h=3.4'); return O.length - n0;
    });
    // the Slab tool (the same module): a floor rectangle — nothing fetched again
    await pg.evaluate(() => document.getElementById('b-slab').click());
    await pg.waitForFunction(() => !!(window.DesignerWall && window.DesignerWall.active && window.DesignerWall.tool === 'slab'), { timeout: 60000 }).catch(() => {});
    const slab = await pg.evaluate(async () => { const W = window.DesignerWall; if (!(W.active && W.tool === 'slab')) return 'slab tool off'; W.cycleKind('floor'); W.cycleMode('rect'); W._ui.st.value = '0.2'; W.addCorner(0, -46, true); const r = await W.addCorner(6, -42, true); W.toggle(false); return r && r.ok ? r.rows : (r && r.reason); });
    const after = await res(), fetched = F.map(f => hits(after, f));
    const lines = F.map(f => f.split('/').pop() + ' loaded on first use').map(x => t.slog.filter(l => l.indexOf(x) >= 0).length);
    console.log('§BOOT_WEIGHT B2 designer before=' + JSON.stringify(pre) + ' fetched=' + JSON.stringify(fetched) + ' toolOn=' + on1 + ' drew=' + drew + ' paramEdits=' + edited + ' slab=' + slab + ' firstUseLines=' + JSON.stringify(lines));
    if (!on1) inconclusive('B2 FIRST-USE designer', 'the Wall click did not turn the tool on');
    else {
      t.assert('B2 FIRST-USE designer the user\'s Wall click turns the tool on and a drawn wall commits; the Slab tool then draws a floor', drew === 1 && slab === 1, 'drew=' + drew + ' slab=' + slab);
      t.assert('B2 FIRST-USE designer two typed dimension edits (h=3.2, h=3.4) on that wall each commit one row', edited === 2, 'paramEdits=' + edited);
      t.assert('B2 FIRST-USE designer each file fetched exactly once (Wall click, toggle, a wall, two dimension edits, a floor)', pre.every(n => n === 0) && fetched.every(n => n === 1), 'before=' + JSON.stringify(pre) + ' after=' + JSON.stringify(fetched));
      t.assert('B2 FIRST-USE designer says it loaded on first use (one §-line per file)', lines.every(n => n === 1), JSON.stringify(lines));
    }
  }
}, { protocolTimeout: 1800000 });
