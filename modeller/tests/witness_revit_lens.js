#!/usr/bin/env node
// PROVES: modeller/revit_lens.js the ribbon is what its table says and each lit button runs the tool it names
// PROVES: modeller/tools/build_revit_lens.js the table is what the sources give
/**
 * # ⚠ DO NOT REMOVE — W-REVIT-LENS (prompts/SPEC_REVIT_LENS.md §5, §4a). Read the log after every run.
 * ISSUE: a Revit user cannot find our tools, and nobody can say how far the Modeller is from Revit. Judged over the WHOLE table on the real page, by real clicks, never one happy button.
 *   L0 the tracked table is what the builder makes of its sources · L5 with the ribbon off no file of it is fetched
 *   L1 the screen is the table: every row under its tab and panel in the table's order, nothing on the screen without a row (both ways)
 *   L2 every lit command, clicked, starts the tool and kind its row names (a panel it opens stands below the ribbon); its witness file exists and is about that tool
 *   L3 every grey command says why, and a click on it changes nothing (rows of the model, running tool) · L3b a command whose button is off says what it needs
 *   L4 the count on the screen is the table's own · L6 no visible control of the page lies under the ribbon · L6b Help and Schedule, opened, cover neither the ribbon nor our buttons · L5b off again: every control stands where it stood
 * VACUOUS (INCONCLUSIVE), not PASS, when the table is empty or no lit row was run. LENS_BREAK=1 (red control): one lit row is dropped from the screen and one grey row is made to look lit.
 */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), { runE2E } = require('./e2e_harness'), ROOT = path.join(__dirname, '..', '..');
runE2E('W-REVIT-LENS', async (t) => {
  const pg = t.pg, sleep = t.sleep, reqs = []; pg.on('request', r => { if (/revit_lens/.test(r.url())) reqs.push(r.url()); });
  const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 20000)) { if (await fn()) return true; await sleep(80); } return false; };
  if (!fs.existsSync(path.join(ROOT, 'modeller/revit_lens.json'))) { t.assert('L0 the table', false, 'there is none (main)'); return; }
  const chk = cp.spawnSync('node', [path.join(ROOT, 'modeller/tools/build_revit_lens.js'), '--check'], { encoding: 'utf8' }), T = JSON.parse(fs.readFileSync(path.join(ROOT, 'modeller/revit_lens.json'), 'utf8')), lit = T.rows.filter(r => r.state === 'have' || r.state === 'partly'), grey = T.rows.filter(r => !lit.includes(r));
  t.assert('L0 the tracked table is what its sources give', /verdict=PASS/.test(chk.stdout), chk.stdout.trim().split('\n').pop());
  if (!T.rows.length || !lit.length) { console.log('§W-REVIT-LENS rows=' + T.rows.length + ' lit=' + lit.length + ' VACUOUS verdict=INCONCLUSIVE'); process.exit(2); }
  await until(() => pg.evaluate(() => !!document.querySelector('#bar.rolled') && !document.getElementById('b-sketch').disabled), 60000); await sleep(1500);
  const place = () => pg.evaluate(() => { const o = {}; document.querySelectorAll('#bar button,#bonsai-outliner,#m-pill,#title,#hist').forEach(e => { const r = e.getBoundingClientRect(); if (r.width) o[e.dataset.head || e.id] = [r.left, r.top, r.width, r.height].map(Math.round).join(); }); return o; });
  const group = await pg.evaluate(() => window.ToolRail.open), before = await place(), boot = await pg.evaluate(() => performance.getEntriesByType('resource').filter(e => /revit_lens/.test(e.name)).length);
  t.assert('L5 the ribbon off: nothing of it is fetched or on the page', boot === 0 && reqs.length === 0 && await pg.evaluate(() => !document.getElementById('rl') && !window.RevitLens), 'fetched=' + boot + ' controls=' + Object.keys(before).length);
  await t.clickSel('#m-pill'); const up = await until(() => pg.evaluate(() => !!(window.RevitLens && window.RevitLens.on)), 30000); await sleep(800);
  t.assert('the switch turns it on', up, t.slog.filter(l => /^§REVIT_LENS/.test(l)).join(' | ').slice(0, 260)); if (!up) return;
  if (process.env.LENS_BREAK) await pg.evaluate(() => { const a = document.querySelector('#rl .rl-cmd.partly[data-id]'); a.remove(); const g = document.querySelector('#rl .rl-cmd.grey[data-id]'); g.onclick = () => document.getElementById('b-wall').onclick(); });

  // L1 what stands on the screen, drop-downs opened one by one with real clicks
  const seen = [], panels = await pg.evaluate(() => [...document.querySelectorAll('#rl .rl-panel')].map(p => p.dataset.panel)), tab = T.tabs.find(x => x.judged).name;
  for (const p of panels) { const L = await pg.evaluate(q => [...document.querySelectorAll('#rl .rl-panel')].find(e => e.dataset.panel === q).querySelectorAll('.rl-cmd').length, p);
    for (let i = 0; i < L; i++) { const h = await pg.evaluateHandle((q, k) => [...document.querySelectorAll('#rl .rl-panel')].find(e => e.dataset.panel === q).querySelectorAll('.rl-cmd')[k], p, i), d = await h.evaluate(e => ({ id: e.dataset.id, drop: e.dataset.drop, text: e.textContent.trim() }));
      if (d.id) { seen.push(p + '|' + d.id + '|' + d.text); continue; } await h.click(); await sleep(40); const k = await pg.evaluate(() => [...document.querySelectorAll('#rl-menu .rl-cmd')].map(e => e.dataset.id + '|' + e.textContent.trim())); k.forEach(x => seen.push(p + '|' + x)); await h.click(); await sleep(20); } }
  const want = T.rows.filter(r => r.tab === tab).map(r => r.panel + '|' + r.id + '|' + r.name), miss = want.filter(x => !seen.includes(x)), extra = seen.filter(x => !want.includes(x)), tabs = await pg.evaluate(() => [...document.querySelectorAll('#rl .rl-tab')].map(e => e.textContent));
  t.assert('L1 the screen is the table, both ways and in order', want.join('\n') === seen.join('\n') && panels.join() === T.panels[tab].join() && tabs.join() === T.tabs.map(x => x.name).concat('DAGeVu').join(), 'rows=' + want.length + ' on screen=' + seen.length + ' missing=' + JSON.stringify(miss.slice(0, 3)) + ' without a row=' + JSON.stringify(extra.slice(0, 3)) + ' tabs=' + tabs.length);
  const c = await pg.evaluate(() => { const e = document.querySelector('#rl .rl-count'); return { t: e.textContent, h: +e.dataset.have, p: +e.dataset.partly, n: +e.dataset.n }; }), nh = T.rows.filter(r => r.state === 'have').length, np = T.rows.filter(r => r.state === 'partly').length;
  t.assert('L4 the count on the screen is the table\'s', c.h === nh && c.p === np && c.n === T.rows.length && c.t === tab + ': ' + nh + ' done, ' + np + ' partly, of ' + T.rows.length, JSON.stringify(c.t));

  // L6 every visible control answers at its own middle
  const under = await pg.evaluate(() => { const bad = []; let n = 0; document.querySelectorAll('#m-pill,#ol-collapse,#bonsai-outliner input,#hist input').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).display === 'none') return; n++; const q = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (q && q.closest('#rl')) bad.push(e.id || e.tagName); }); return { n, bad, h: document.getElementById('rl').offsetHeight, w: document.querySelector('#rl .rl-panels').scrollWidth }; });
  t.assert('L6 no control lies under the ribbon', under.n > 2 && !under.bad.length, 'controls=' + under.n + ' under=' + JSON.stringify(under.bad) + ' ribbon=' + under.w + 'x' + under.h);

  // L6b the panels a person opens from our own buttons: each stands clear of the ribbon, and the schedule of our own rail too
  for (const [b, id] of [['m-help', 'cmd-palette'], ['b-schedule', 'sched-panel']]) { const press = async () => { await pg.evaluate(() => [...document.querySelectorAll('#rl .rl-tab')].find(e => e.dataset.tab === 'DAGeVu').click()); await t.clickSel('#rl [data-press="' + b + '"]'); }; await press(); await until(() => pg.evaluate(k => { const e = document.getElementById(k); return !!e && e.getBoundingClientRect().height > 0; }, id), 20000); await sleep(400);
    const q = await pg.evaluate(k => { const p = document.getElementById(k), r = p && p.getBoundingClientRect(), H = document.getElementById('rl').offsetHeight, over = [...document.querySelectorAll('#rl button')].filter(e => { const s = e.getBoundingClientRect(); if (!s.width || getComputedStyle(e).display === 'none' || s.left + s.width / 2 > innerWidth) return false; const x = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2); return x && p.contains(x); }).map(e => e.id || e.textContent); return r && { top: Math.round(r.top), left: Math.round(r.left), right: Math.round(r.right), bottom: Math.round(r.bottom), H, W: innerWidth, vh: innerHeight, over }; }, id);
    t.assert('L6b ' + id + ' opens clear of the ribbon and of our buttons, on the screen', q && q.top >= q.H && q.left >= 0 && q.right <= q.W && q.bottom <= q.vh + 1 && !q.over.length, JSON.stringify(q)); await press(); await sleep(300); }
  await pg.evaluate(k => [...document.querySelectorAll('#rl .rl-tab')].find(e => e.dataset.tab === k).click(), tab); await sleep(100);

  // L2 L3 every row, by a real click from a page with no tool running
  const state = () => pg.evaluate(() => { const D = window.DesignerWall, s = window.Bonsai.sketch, P = document.getElementById('palette-panel'), L = document.getElementById('dim-level'); return { tool: D && D.active ? D.tool : null, kind: D ? D.kind : null, level: L && L.value, n: window.Bonsai.oplog.length, sketch: document.getElementById('b-extrude').style.display !== 'none', grid: !!window.Bonsai.grid.active, pal: !!(P && P.style.display !== 'none'), clear: !P || P.style.display === 'none' || P.getBoundingClientRect().top >= document.getElementById('rl').offsetHeight, stat: document.getElementById('stat').textContent }; });
  const click = async (r) => { if (r.drop) { const h = await pg.evaluateHandle(k => [...document.querySelectorAll('#rl [data-drop]')].find(e => e.dataset.drop === k), r.panel + '/' + r.drop); await h.click(); await sleep(40); const m = await pg.evaluateHandle(k => [...document.querySelectorAll('#rl-menu [data-id]')].find(e => e.dataset.id === k), r.id); if (!m.asElement()) return null; const q = await m.evaluate(e => e.title); await m.click(); return q; }
    const h = await pg.evaluateHandle(k => [...document.querySelectorAll('#rl [data-id]')].find(e => e.dataset.id === k) || null, r.id); if (!h.asElement()) return null; const q = await h.evaluate(e => e.title); await h.click(); return q; };
  const reset = async () => { await pg.evaluate(() => { const D = window.DesignerWall; if (D && D.active) D.toggle(false); const P = document.getElementById('palette-panel'); if (P && P.style.display !== 'none') document.getElementById('b-palette').onclick(); if (window.Bonsai.grid.active) document.getElementById('b-grid').onclick(); if (document.getElementById('b-extrude').style.display !== 'none') document.getElementById('b-sketch').onclick(); document.activeElement && document.activeElement.blur(); }); await sleep(60); };
  let ran = 0, off = 0; const bad2 = [], bad3 = [], needs = lit.filter(r => r.ours.needs);
  for (const r of lit.filter(r => !r.ours.needs)) { await reset(); if (r.ours.leave) { await pg.evaluate(() => document.getElementById('b-wall').onclick()); await until(async () => (await state()).tool === 'wall'); }
    const m = t.slog.length, q = await click(r); await until(() => Promise.resolve(t.slog.slice(m).some(l => l.startsWith('§REVIT_LENS run id=' + r.id + ' '))), 20000); await sleep(150); const s = await state(), o = r.ours;
    const ok = q && q.startsWith(r.name) && q.includes(r.does) && (o.leave ? s.tool === null : o.tool ? s.tool === o.tool && (!o.kind || s.kind === o.kind) && (!o.level || s.level === 'new') : o.button === 'b-palette' ? s.pal && s.clear : o.button === 'b-sketch' ? s.sketch : o.button === 'b-grid' ? s.grid : false);
    // the witness named by the row is about this tool: its text holds our button, our tool's op or the lens itself
    const w = fs.readFileSync(path.join(ROOT, r.witness), 'utf8'), OP = { wall: 'GEOM_WALL', slab: 'GEOM_SLAB', roof: 'GEOM_ROOF', column: 'GEOM_COLUMN', beam: 'GEOM_BEAM', stair: 'GEOM_STAIR' }, about = o.leave || w.includes(o.button) || (o.tool && w.includes(OP[o.tool])) || (o.panel && /DesignerPalette|designer_palette/.test(w)) || (o.level && /GEOM_LEVEL/.test(w));
    if (ok) ran++; if (!ok || !about) bad2.push(r.id + ' ' + JSON.stringify({ tool: s.tool, kind: s.kind, pal: s.pal, about: !!about })); }
  t.assert('L2 every lit command starts what its row names, and its witness is about that tool', ran === lit.length - needs.length && ran > 0 && !bad2.length, 'ran=' + ran + ' of ' + (lit.length - needs.length) + ' failed=' + JSON.stringify(bad2.slice(0, 4)));
  await reset(); const s0 = await state();
  for (const r of grey) { const m = t.slog.length, q = await click(r); await until(() => Promise.resolve(t.slog.slice(m).some(l => l.startsWith('§REVIT_LENS grey id=' + r.id + ' '))), 3000); const s = await state(); if (!(q && r.does && q.includes(r.does) && s.stat.includes(r.does) && s.n === s0.n && s.tool === null && !s.pal && !s.sketch)) bad3.push(r.id + ' tool=' + s.tool + ' stat=' + JSON.stringify(s.stat.slice(0, 60))); if (s.tool) await reset(); }
  t.assert('L3 every grey command says why and changes nothing', grey.length > 0 && !bad3.length, 'grey=' + grey.length + ' failed=' + JSON.stringify(bad3.slice(0, 4)) + ' rows of the model ' + s0.n + '..' + (await state()).n);
  for (const r of needs) { await click(r); await sleep(100); const s = await state(); if (s.stat.includes(r.ours.needs) && s.n === s0.n) off++; }
  t.assert('L3b a command whose button is off says what it needs', off === needs.length && needs.length > 0, off + ' of ' + needs.length + ' (' + needs.map(r => r.name + ': ' + r.ours.needs).join('; ') + ')');
  // the same command with a wall selected: our own Cut, one row
  const cut = needs.find(r => r.ours.button === 'b-cut'); if (cut) { const f = await pg.evaluate(async () => { await window.Bonsai.wallGeom(); const r = await window.Bonsai.oplog.commitGesture([{ op_type: 'GEOM_WALL', params: { axis: { line: [[0, 0], [5, 0]] }, thickness: 0.2, height: 3, base: { z: 0 }, justify: 'centre' } }]); return r.ids[0]; }); await until(() => pg.evaluate(k => !!window.Bonsai.meshFor(k), f)); await pg.evaluate(k => window.Bonsai.select(k), f); await sleep(300);
    const n = (await state()).n; await click(cut); await until(async () => (await state()).n > n, 30000); const o = await t.lastOp(); t.assert('L2b with a wall selected, Opening ▸ Wall cuts it: one row', (await state()).n === n + 1 && o.op_type === 'GEOM_CUT' && o.parameters.parent === f, 'last=' + (o && o.op_type) + ' parent=' + (o && o.parameters.parent) + ' wall=' + f); }

  await reset(); await pg.evaluate(g => window.ToolRail.show(g, 'witness'), group); await t.clickSel('#m-pill');   // the tools run above opened their own groups; a person's open group is compared like for like
  await sleep(1200); const after = await place(), moved = Object.keys(before).filter(k => before[k] !== after[k]);
  t.assert('L5b off again: every control stands where it stood', !moved.length && await pg.evaluate(() => document.getElementById('rl').style.display === 'none'), 'moved=' + JSON.stringify(moved.slice(0, 5).map(k => k + ' ' + before[k] + ' → ' + after[k])));
});
