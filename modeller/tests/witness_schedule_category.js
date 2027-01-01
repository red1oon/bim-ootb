#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-SCHEDULE-CATEGORY (prompts/SPEC_REVIT_LENS.md §14). Read the log after every run.
 * PROVES: modeller/schedule_category.js categories; modeller/schedule_category.js table; modeller/schedule_panel.js show; modeller/project_browser.js schedules
 * ISSUE: no schedule of ONE category could be had: the doors with their sizes, the windows, the rooms.
 * The real page, real clicks on the Project Browser's lines and the panel's rows. Wanted numbers come from SQL over the opened file (window.__dwBuf) and from the corners of the meshes on the screen, never from the module.
 * The panel's place (§10.8): ISSUE, the table stood over the tool tray's buttons. C12 opens each group of the tray with the panel open and asks what a click at the middle of each tool would meet.
 * PROVES: modeller/tool_rail.js keepFree
 * SCHEDULE_BREAK=overtray (red control of C12): the panel stays at the default place of its style.
 * SCHEDULE_BREAK=1 (red control): one element is taken out of every category, and a size is read 1 cm off. KEY=<resident> picks the building (Duplex; SampleHouse has no rooms).
 */
'use strict';
const { gap, hands } = require('./gap_rig'), KEY = process.env.KEY || 'Duplex';
gap('W-SCHEDULE-CATEGORY', async (t, row) => {
  const pg = t.pg, H = hands(t); await t.open(KEY); await t.foldSettled(0).catch(() => {}); await t.sleep(1500);
  await H.ribbon(); if (!await H.until(() => pg.evaluate(() => document.querySelectorAll('[data-bnode^="s|c|"]').length > 0), 30000)) return 'no category stands under Schedules';
  const BR = process.env.SCHEDULE_BREAK || ''; if (BR === 'overtray') await pg.evaluate(() => { window.ToolRail.keepFree = () => {}; });
  if (BR === '1') await pg.evaluate(() => { const S = window.ScheduleCategory, T = S.table, C = S.categories; S.categories = () => C().map(c => ({ name: c.name, n: c.n - 1 }));
    S.table = (n, u) => { const R = T(n, u); R.rows = R.rows.slice(1); R.n--; R.rows.forEach(r => ['Length', 'Width', 'Height', 'Thickness'].forEach(h => { if (r.cells[h]) r.cells[h] = Object.assign({}, r.cells[h], { value: String(+r.cells[h].value + 0.01) }); })); return R; }; window.Bonsai.outliner.refresh(); });
  // the file, by hand: a class is its words; two spellings of the wall are one
  const file = await pg.evaluate(() => { const d = new SQL.Database(new Uint8Array(window.__dwBuf)), q = s => { try { const r = d.exec(s); return r.length ? r[0].values : []; } catch (e) { return []; } };
    const o = { n: q("SELECT replace(ifc_class, 'StandardCase', '') c, count(*) FROM elements_meta WHERE ifc_class NOT IN ('IfcSpace', 'IfcOpeningElement') GROUP BY c ORDER BY c"), rooms: q("SELECT r.guid, r.name, r.size_x * r.size_y, l.name FROM spatial_structure r JOIN spatial_structure l ON l.guid = r.parent_guid WHERE r.type = 'IfcSpace'"),
      level: q('SELECT guid, storey FROM elements_meta'), host: q('SELECT filling_guid, host_guid FROM rel_fills_host WHERE filling_guid IS NOT NULL'), names: q('SELECT guid, element_name FROM elements_meta') }; d.close(); return o; });
  const WORD = { IfcSpace: 'Rooms', IfcFurniture: 'Furniture', IfcBuildingElementProxy: 'Building Element Proxies' }, word = c => WORD[c] || c.slice(3).replace(/([a-z])([A-Z])/g, '$1 $2') + 's';
  const want = file.n.map(([c, n]) => [word(c), n, c]).concat(file.rooms.length ? [['Rooms', file.rooms.length, 'IfcSpace']] : []).sort((a, b) => a[0] < b[0] ? -1 : 1);
  // what the log placed without a row in the file (walked columns, drawn walls) is not the file's: counted apart, by its own rule
  const extra = await pg.evaluate(() => { const g = window.__arcGuidByFid || {}; return Bonsai.oplog._geomOps().filter(o => g[o.id] == null && !(o.parameters || {}).parent && /^GEOM_(WALL|SLAB|ROOF|COLUMN|BEAM|STAIR|INSERT)$/.test(o.op_type)).length; });
  const lines = () => pg.evaluate(() => [...document.querySelectorAll('[data-bnode^="s|c|"]')].map(d => [d.dataset.bnode.slice(4), +(/\((\d+)\)\s*$/.exec(d.textContent) || [])[1]]));
  row('C1', 'a line for each category of the file, with its count by SQL (' + want.length + ' categories, ' + want.reduce((a, w) => a + w[1], 0) + ' elements, placed here: ' + extra + ')', JSON.stringify(await lines()), JSON.stringify(want.map(w => w.slice(0, 2))));

  const click = async name => { const sel = '[data-bnode="s|c|' + name + '"]', m = t.slog.length; await pg.$eval(sel, e => e.scrollIntoView({ block: 'center' })); await t.clickSel(sel); await H.until(() => t.slog.slice(m).some(l => l.includes('§SCHEDULE category=' + name + ' ')), 60000); await t.sleep(100); };
  const read = () => pg.evaluate(() => { const p = document.getElementById('sched-panel'), heads = [...p.querySelectorAll('th')].map(h => h.textContent), g = window.__arcGuidByFid || {};
    return { title: p.textContent.split(' · ').slice(0, 3).join(' · '), heads, rows: [...p.querySelectorAll('tbody tr')].map(tr => { const o = { fid: tr.dataset.fid ? +tr.dataset.fid : null, guid: tr.dataset.guid || g[tr.dataset.fid] || null }; [...tr.children].forEach((td, i) => { const f = td.querySelector('input,select'); o[heads[i]] = f ? (f.tagName === 'SELECT' ? f.options[f.selectedIndex].textContent : f.value) : td.textContent; }); return o; }) }; });
  // the element's own: its mesh's box in the scene, and whether the box is its size (two thirds of its upright faces along x or y, by area)
  const own = () => pg.evaluate(() => { const O = {}; Bonsai.group().children.forEach(m => { if (!m.isMesh || m.userData.featureId == null || m.userData.anchor) return; m.updateMatrixWorld(true); const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count, b = new THREE.Box3().setFromObject(m), v = [0, 1, 2].map(() => new THREE.Vector3()), e = new THREE.Vector3(), f = new THREE.Vector3(); let all = 0, al = 0;
    for (let i = 0; i < n; i += 3) { v.forEach((x, k) => x.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m.matrixWorld)); e.subVectors(v[1], v[0]).cross(f.subVectors(v[2], v[0])); const a = e.length(); if (!(a > 0) || Math.abs(e.z) / a > 0.5) continue; all += a; if (Math.max(Math.abs(e.x), Math.abs(e.y)) / a > 0.999) al += a; }
    const d = [b.max.x - b.min.x, b.max.y - b.min.y]; O[m.userData.featureId] = { long: Math.max(...d), thin: Math.min(...d), h: b.max.z - b.min.z, straight: all > 0 && al / all > 0.66 }; }); return O; });
  const O = await own(), LV = Object.fromEntries(file.level), HO = Object.fromEntries(file.host), NM = Object.fromEntries(file.names), RM = Object.fromEntries(file.rooms.map(r => [r[0], r])), sum = { ok: 0, bad: [], sizes: 0, blank: 0, rows: 0, levels: 0, hosts: 0, wantHosts: 0, oblique: 0 }, cols = {};
  for (const [name, n, cls] of want) {
    await click(name); const T = await read(), bad = []; cols[name] = T.heads.join(); if (T.rows.length !== Math.min(n, 500) || new Set(T.rows.map(r => r.guid || r.fid)).size !== T.rows.length) bad.push('rows ' + T.rows.length + ' of ' + n);
    if (T.heads.some(h => T.rows.every(r => r[h] === '' || r[h] == null))) bad.push('an empty column');
    for (const r of T.rows) { sum.rows++;
      if (cls === 'IfcSpace') { const w = RM[r.guid]; if (!w || r.Number !== w[1] || r.Level !== w[3] || Math.abs(+r['Area of its box'] - w[2]) > 6e-4) bad.push('room ' + r.guid); else { sum.levels++; sum.sizes++; } continue; }
      if ((r.Level || '') !== (LV[r.guid] || '')) bad.push('level ' + r.guid); else if (r.Level) sum.levels++;
      const h = HO[r.guid], id = h && (/:(\d{5,})/.exec(NM[h] || '') || [])[1]; if (h && window_(cls)) { sum.wantHosts++; if (r.Host && (!id || r.Host.includes('#' + id))) sum.hosts++; else bad.push('host ' + r.guid + ' ' + r.Host); }
      const b = O[r.fid]; if (!b) { if (['Length', 'Width', 'Height', 'Thickness', 'Depth'].some(k => r[k])) bad.push('a size of nothing ' + r.guid); continue; }
      const flat = /^Ifc(Slab|Covering|Roof)/.test(cls), is = flat ? { Length: b.long, Width: b.thin, Thickness: b.h } : { Length: b.long, Width: r.Length ? b.thin : b.long, Height: b.h, Thickness: b.thin, Depth: b.thin };
      for (const k of Object.keys(is)) { if (!r[k]) { if (T.heads.includes(k)) sum.blank++; continue; } sum.sizes++; if (!b.straight && k !== 'Height') sum.oblique++; if (Math.abs(+r[k] - is[k]) > 1.1e-3) bad.push(k + ' ' + r[k] + ' is ' + is[k].toFixed(4) + ' ' + r.guid); } }
    if (bad.length) sum.bad.push(name + ': ' + bad.length + ' ' + bad.slice(0, 2).join(' | ')); else sum.ok++; console.log('  · ' + T.title + '  ' + T.heads.join(' · ') + (bad.length ? '  BAD ' + bad.slice(0, 3).join(' | ') : ''));
  }
  function window_(c) { return c === 'IfcDoor' || c === 'IfcWindow'; }
  console.log('§W-SCHEDULE-CATEGORY building=' + KEY + ' categories=' + sum.ok + '/' + want.length + ' rows=' + sum.rows + ' sizes=' + sum.sizes + ' blank=' + sum.blank + ' levels=' + sum.levels + ' hosts=' + sum.hosts + '/' + sum.wantHosts + ' given_though_at_an_angle=' + sum.oblique);
  row('C2', 'every category: as many rows as the file has, each once, its sizes those of its own mesh, its level and its wall those of the file (' + sum.rows + ' rows, ' + sum.sizes + ' sizes, ' + sum.hosts + ' hosts)', [sum.ok, sum.bad], [want.length, []]);
  const has = (n, L) => L.every(h => (cols[n] || '').split(',').includes(h));
  row('C3', 'the columns a door, a window, a wall and a room need', [has('Doors', ['Width', 'Height', 'Type', 'Level']), has('Windows', ['Width', 'Height', 'Type', 'Level']), has('Walls', ['Length', 'Height', 'Thickness']), !file.rooms.length || has('Rooms', ['Type', 'Level', 'Area of its box'])], [true, true, true, true]);

  // a click on a row
  await click('Doors'); const D = (await read()).rows, d = D[0].fid, log0 = await H.count(), pick = async sel => { const h = await pg.$(sel); await h.evaluate(e => e.scrollIntoView({ block: 'center' })); await h.click(); await t.sleep(400); };
  await pick('#sched-panel tr[data-fid="' + d + '"] td'); row('C4', 'a click on a door\'s row selects that door, and writes nothing', [await pg.evaluate(() => [...Bonsai._selSet]), await H.count()], [[d], log0]);
  if (file.rooms.length) { await click('Rooms'); const g = file.rooms[3][0]; await pick('#sched-panel tr[data-guid="' + g + '"] td'); row('C5', 'a click on a room\'s row looks at that room', await pg.evaluate(() => (window.__lastGuidFrame || {}).guid), g); }
  await click('Doors');
  // an edit, by typing in the cell
  const cell = '#sched-panel tr[data-fid="' + d + '"] input[data-k="w"]', w0 = +D[0].Width, wall = () => pg.evaluate(f => { const b = new THREE.Box3().setFromObject(Bonsai.meshFor(f)), s = b.getSize(new THREE.Vector3()); return Math.max(s.x, s.y); }, d), n0 = (await H.rows()).length;
  // SPEC_PARAMETRIC_FAMILY §3: a door whose hole is part of its wall's own shape (the file names the wall, the log has no opening row) is refused, for the hole would stay behind. Which of the two it is, is read before the typing
  const baked = !!HO[D[0].guid] && !(await H.rows()).some(r => r.op === 'GEOM_CUT' && r.p.slide && String(r.p.slide.fillingFid) === String(d)), m6 = t.slog.length;
  await H.still(); await H.type(cell, (w0 + 0.05).toFixed(3)); await pg.keyboard.press('Enter'); if (baked) { await H.until(() => t.slog.slice(m6).some(l => l.includes('§PARAM-REFUSE')), 60000); await t.sleep(600); } else await H.until(async () => Math.abs(await wall() - w0 - 0.05) < 2e-3, 60000); await t.sleep(600); const R = (await H.rows()).slice(n0), doors = async () => (await lines()).find(l => l[0] === 'Doors')[1];
  if (baked) { console.log('  · the hole of this door is part of its wall\'s shape: C6 is the refusal, C7 (its undo) is not judged on this building');
    row('C6', 'a width typed for a door whose hole is part of its wall: refused by the size box\'s own rule, nothing written, the cell and the door as before', [R.length, t.slog.slice(m6).some(l => l.includes('§PARAM-REFUSE reason=family-opening-baked fid=' + d + ' ')), await pg.$eval(cell, e => +e.value), await wall(), await doors()], [0, true, w0, w0, D.length], 2e-3);
  } else {
    row('C6', 'a width typed in the cell: one row of the kind the size box writes, the door that wide, the cell says so, the count stays', [R.length, R[0] && R[0].op, R[0] && R[0].p.path, R[0] && R[0].p.parent, await pg.$eval(cell, e => +e.value), await wall(), await doors()], [1, 'GEOM_PARAM', 'w', d, w0 + 0.05, w0 + 0.05, D.length], 2e-3);
    await H.undo(); await H.until(async () => Math.abs(await wall() - w0) < 2e-3, 60000); await t.sleep(600); row('C7', 'one Ctrl+Z: the door and its cell as before', [(await H.rows()).length, await pg.$eval(cell, e => +e.value), await wall()], [n0, w0, w0], 2e-3); }
  // a deletion, by the key
  await pick('#sched-panel tr[data-fid="' + d + '"] td'); await H.blur(); await pg.keyboard.press('Delete'); await H.until(async () => (await doors()) === D.length - 1, 60000); await t.sleep(900);
  row('C8', 'the door deleted: the line and the open list have one less', [await doors(), (await read()).rows.length, (await read()).rows.some(r => r.fid === d)], [D.length - 1, D.length - 1, false]);
  await H.undo(); await H.until(async () => (await doors()) === D.length, 60000); await t.sleep(900); row('C9', 'undone: it is back in both', [await doors(), (await read()).rows.some(r => r.fid === d)], [D.length, true]);
  // a wall drawn here
  await pg.evaluate(async () => { const b = new THREE.Box3().setFromObject(Bonsai.group()); await Bonsai.oplog.commitGesture([{ op_type: 'GEOM_WALL', params: { axis: { line: [[b.max.x + 5, 0], [b.max.x + 9, 3]] }, thickness: 0.2, height: 2.7, base: { z: 0 }, justify: 'centre' } }]); });
  const nw = want.find(w => w[0] === 'Walls')[1]; await H.until(async () => (await lines()).find(l => l[0] === 'Walls')[1] === nw + 1, 30000); await click('Walls'); const last = (await H.rows()).filter(r => r.op === 'GEOM_WALL').pop().id, W = (await read()).rows.find(r => r.fid === last) || {};
  row('C10', 'a wall drawn here, at an angle, joins the walls with its own sizes', [(await lines()).find(l => l[0] === 'Walls')[1], +W.Length, +W.Height, +W.Thickness], [nw + 1, 5, 2.7, 0.2], 1e-3);
  // the whole list, as before
  const all = '[data-bnode="s|all"]'; await pg.$eval(all, e => e.scrollIntoView({ block: 'center' })); await t.clickSel(all); await t.sleep(500); const A = await read();
  row('C11', 'the line of the whole building opens its old list', [A.heads.join(), A.rows.length], ['#,class,type,w / t,h', want.filter(w => w[0] === 'Doors' || w[0] === 'Windows').reduce((a, w) => a + w[1], 0) + 1]);
  // the panel beside our own tray: the ribbon off, each group opened in turn
  await click('Walls'); await t.clickSel('#m-pill'); await H.until(() => pg.evaluate(() => !RevitLens.on), 20000); let met = 0; const under = [];
  for (const g of await pg.evaluate(() => window.ToolRail.GROUPS.map(x => x.id))) { await pg.evaluate(id => window.ToolRail.show(id, 'C12'), g); await t.sleep(900);
    const r = await pg.evaluate(() => [].filter.call(document.querySelectorAll('#bar button'), b => b.getBoundingClientRect().width > 0).map(b => { const q = b.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return e && e.closest('button') === b ? '' : (b.id || b.dataset.head) + ' under ' + (e ? e.id || (e.closest('[id]') || {}).id : 'nothing'); }));
    met += r.length; under.push(...r.filter(Boolean).map(x => g + ': ' + x)); }
  const at = await pg.evaluate(() => { const q = document.getElementById('sched-panel').getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom, window.innerWidth, window.innerHeight].map(Math.round); });
  row('C12', 'the panel open, each group of the tray opened: the middle of every tool in sight is that button (' + met + ' looked at; panel ' + at.slice(0, 4) + ' of ' + at.slice(4) + ')', [met > 20, under, at[0] >= 0 && at[2] > at[0] && at[3] <= at[5]], [true, [], true]);
}, { protocolTimeout: 900000 });
