#!/usr/bin/env node
// PROVES: modeller/tool_rail.js every tool has one group and a click on the group shows exactly its tools
// PROVES: modeller/revit_lens.js with the ribbon on our tray is gone and every tool of it can still be pressed
/**
 * # ⚠ DO NOT REMOVE — W-TOOL-GROUPS (prompts/SPEC_REVIT_LENS.md §4d). Read the log after every run.
 * ISSUE: the Modeller's tools are 36 unnamed circles, and with the ribbon on they stand there a second time. Judged on the real page by real clicks, counted from #bar itself, never from a list kept here.
 *   G1 every button of #bar has a group that exists · G2 closed: only the heads, Help and the pill are in sight; each head, clicked, shows exactly its tools, each answering at its own middle, the others folded
 *   G3 a tool started from elsewhere (its shortcut's path, Help) shows its own buttons · G4 pill ON: no button of the tray in sight, and EVERY available one can be pressed on the ribbon: its own handler is reached (X of N)
 *   G8 every tool of ours on the ribbon shows its name and its drawing · G9 the Palette, opened under the ribbon, ends on the page
 *   G5 a running tool's buttons are on the ribbon, on any tab · G6 one click on the pill brings our face back exactly · G7 the pill is clear of everything in both faces
 * VACUOUS (INCONCLUSIVE), not PASS, when #bar is empty. GROUPS_BREAK=1 (red control): a button with no group is put into #bar and one ribbon button is taken away.
 */
'use strict';
const { runE2E } = require('./e2e_harness');
runE2E('W-TOOL-GROUPS', async (t) => {
  const pg = t.pg, sleep = t.sleep, until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 15000)) { if (await fn()) return true; await sleep(60); } return false; };
  await until(() => pg.evaluate(() => !!document.getElementById('b-sketch') && !document.getElementById('b-sketch').disabled && !!document.getElementById('m-help')), 60000); await sleep(1200);
  // on main there is no group: a red, not a crash
  if (process.env.GROUPS_BREAK) await pg.evaluate(() => { const b = document.createElement('button'); b.id = 'b-stray'; b.title = 'stray'; document.getElementById('bar').appendChild(b); });
  const all = await pg.evaluate(() => [...document.querySelectorAll('#bar button')].filter(b => !b.dataset.head).map(b => ({ id: b.id, g: b.dataset.group || '', ctx: !!b.dataset.ctx, shown: b.style.display !== 'none' })));
  if (!all.length) { console.log('§W-TOOL-GROUPS tools=0 VACUOUS verdict=INCONCLUSIVE'); process.exit(2); }
  const strayGone = b => !process.env.GROUPS_BREAK || b.id !== 'b-stray';   // the red control's button does not outlive the reload below
  const heads = await pg.evaluate(() => [...document.querySelectorAll('#bar [data-head]')].map(h => ({ id: h.dataset.head, title: h.title }))), ok = heads.map(h => h.id).concat('help'), stray = all.filter(b => !ok.includes(b.g)).map(b => b.id);
  t.assert('G1 every tool has a group that exists', heads.length === 6 && !stray.length, 'tools=' + all.length + ' groups=' + heads.map(h => h.title).join() + ' without=' + JSON.stringify(stray)); if (!heads.length) return;

  // in sight = it answers at its own middle
  const sight = () => pg.evaluate(() => [...document.querySelectorAll('#bar button,#m-pill')].filter(e => { const r = e.getBoundingClientRect(); if (!r.width || +getComputedStyle(e).opacity < 0.9) return false; const q = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!q && (q === e || e.contains(q)); }).map(e => e.dataset.head ? 'head:' + e.dataset.head : e.id).sort());
  const same = (a, b) => a.join() === b.slice().sort().join(), base = heads.map(h => 'head:' + h.id).concat('m-help', 'm-pill');
  const openNow = () => pg.evaluate(() => { const h = document.querySelector('#bar [data-head].open'); return h ? h.dataset.head : ''; }), head = h => t.clickSel('#bar [data-head="' + h + '"]');
  const first = await openNow(); if (first) { await head(first); await sleep(400); } const closed = await sight();
  t.assert('G2 folded: six groups, Help and the pill, nothing else', same(closed, base) && first === 'file', 'open at the first visit=' + first + ' in sight=' + closed.join());
  const bad = []; let opened = 0; const place = {};
  for (const h of heads) { await head(h.id); await sleep(350); const s = await sight(), want = base.concat(all.filter(b => b.g === h.id && b.shown).map(b => b.id)); if (same(s, want)) opened++; else bad.push(h.id + ' missing=' + want.filter(x => !s.includes(x)) + ' extra=' + s.filter(x => !want.includes(x)));
    place[h.id] = await pg.evaluate(g => { const y = e => e.getBoundingClientRect(), H = y(document.querySelector('#bar [data-head="' + g + '"]')); return [...document.querySelectorAll('#bar button[data-group="' + g + '"]')].filter(b => y(b).width).every(b => y(b).left !== H.left || y(b).top > H.top); }, h.id); }
  t.assert('G2 each group, clicked, shows exactly its tools below it and folds the others', opened === heads.length && Object.values(place).every(Boolean), opened + ' of ' + heads.length + ' ' + JSON.stringify(bad));
  await pg.reload(); await until(() => pg.evaluate(() => !!document.querySelector('#bar.rolled') && !document.getElementById('b-sketch').disabled), 60000); await sleep(1500);
  t.assert('G2b the open group is kept over a reload', await openNow() === heads[heads.length - 1].id, 'open=' + await openNow());

  // G3 the Wall tool pressed while its group is folded, as Help and the ribbon do
  await head('view'); await pg.evaluate(() => document.getElementById('b-wall').click()); await until(() => pg.evaluate(() => { const b = document.getElementById('b-wallmode'); return !!b && b.style.display !== 'none'; })); await sleep(500);
  const g3 = await sight(); t.assert('G3 a tool started from elsewhere shows its own buttons', await openNow() === 'build' && g3.includes('b-wallmode') && g3.includes('b-wall'), 'open=' + await openNow());
  await pg.evaluate(() => window.DesignerWall.toggle(false)); await sleep(300); await head('change'); await sleep(400);

  // G4 the pill ON
  const snap = () => pg.evaluate(() => { const o = {}; document.querySelectorAll('#bar button,#bonsai-outliner,#m-pill,#title,#hist,#stat').forEach(e => { const r = e.getBoundingClientRect(); if (r.width) o[e.dataset.head || e.id] = [r.left, r.top, r.width, r.height].map(Math.round).join(); }); return o; });
  const before = await snap(); await t.clickSel('#m-pill'); await until(() => pg.evaluate(() => !!(window.RevitLens && window.RevitLens.on)), 30000); await sleep(700);
  if (process.env.GROUPS_BREAK) await pg.evaluate(() => { const e = document.querySelector('#rl [data-press="b-save"]'); if (e) e.remove(); });
  const left = (await sight()).filter(x => x !== 'm-pill'); t.assert('G4 the ribbon on: no button of our tray in sight', !left.length, JSON.stringify(left));
  // G8 what a person sees on each mirrored tool: its name, and its drawing (or the sign the button itself carries, as the language flag)
  const faces = []; for (const tab of ['Architecture', 'DAGeVu']) { await (await pg.evaluateHandle(k => [...document.querySelectorAll('#rl .rl-tab')].find(b => b.dataset.tab === k), tab)).click(); await sleep(400);
    faces.push(...await pg.evaluate(k => [...document.querySelectorAll('#rl [data-press]')].map(m => { const s = m.querySelector('svg'), r = s && s.getBoundingClientRect(), i = m.querySelector('i'), n = m.querySelector('span'), q = !!m.closest('.rl-quick'); return { id: k + ':' + m.dataset.press, quick: q, name: q ? m.title.trim() : n ? n.textContent.trim() : '', drawn: !!(s && s.children.length && r.width > 5) || !!(i && i.textContent.trim()) }; }), tab)); }
  const blank = faces.filter(f => !f.name || !f.drawn).map(f => f.id + (f.name ? '' : ' no name') + (f.drawn ? '' : ' no drawing')); t.assert('G8 every tool of ours on the ribbon has its name and its drawing', faces.length > 25 && !blank.length, (faces.length - blank.length) + ' of ' + faces.length + ' ' + JSON.stringify(blank.slice(0, 6)));
  { const b = await pg.evaluate(async () => { await document.getElementById('b-palette').onclick(); await new Promise(r => setTimeout(r, 1500)); const e = document.getElementById('palette-panel'), r = e.getBoundingClientRect(), o = [r.top, r.bottom, innerHeight, document.getElementById('rl').offsetHeight].map(Math.round); await document.getElementById('b-palette').onclick(); return o; }); t.assert('G9 the Palette ends above the bottom of the page', b[1] <= b[2] && b[0] >= b[3], 'top=' + b[0] + ' bottom=' + b[1] + ' page=' + b[2] + ' ribbon=' + b[3]); }
  // tool by tool: its own handler is replaced by a mark, its button switched on, and the ribbon pressed by a real click where that tool stands there; the mark must come
  const tabs = await pg.evaluate(() => [...document.querySelectorAll('#rl .rl-tab')].filter(b => !b.classList.contains('grey')).map(b => b.dataset.tab)), toTab = async k => { if (await pg.evaluate(() => document.querySelector('#rl .rl-tab.on').dataset.tab) !== k) await (await pg.evaluateHandle(q => [...document.querySelectorAll('#rl .rl-tab')].find(b => b.dataset.tab === q), k)).click(); };
  const avail = all.filter(b => b.shown && !b.ctx && strayGone(b)).map(b => b.id), reach = {}, el = async (sel, k, v) => { const h = await pg.evaluateHandle((s, a, b) => [...document.querySelectorAll(s)].find(e => e.dataset[a] === b) || null, sel, k, v); return h.asElement(); };
  await pg.evaluate(() => { window.__stop = e => { if (e.target.closest && e.target.closest('#bar button')) { window.__hit++; e.stopImmediatePropagation(); e.preventDefault(); } }; window.addEventListener('click', window.__stop, true); });   // World History and Teams listen beside onclick
  for (const id of avail) { await pg.evaluate(q => { const b = document.getElementById(q); window.__hit = 0; b.__real = b.onclick; b.__off = b.disabled; b.onclick = () => { window.__hit++; }; b.disabled = false; }, id); await sleep(30);
    let b = await el('#rl .rl-quick [data-press]', 'press', id), via = 'quick';
    if (!b) { const r = await pg.evaluate(q => { const x = window.RevitLens.table.rows.find(e => (e.state === 'have' || e.state === 'partly') && e.ours.button === q); return x ? { id: x.id, tab: x.tab, drop: x.drop && x.panel + '/' + x.drop } : null; }, id); via = r ? r.tab : tabs[tabs.length - 1]; await toTab(via); await sleep(40);
      if (r && r.drop) { const d = await el('#rl [data-drop]', 'drop', r.drop); await d.click(); await sleep(40); } b = r ? await el('#rl [data-id],#rl-menu [data-id]', 'id', r.id) : await el('#rl .rl-panels [data-press]', 'press', id); }
    if (b) { await b.click(); await sleep(30); } if (await pg.evaluate(() => window.__hit > 0)) reach[id] = via; else console.log('  §LOST ' + id + ' via=' + via + ' button=' + !!b + ' said=' + t.slog.slice(-2).join(' | ').slice(0, 160) + ' at=' + (b && await b.evaluate(e => { const r = e.getBoundingClientRect(), q = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e.isConnected + ' ' + e.disabled + ' ' + (q ? q.tagName + '#' + q.id + '.' + q.className : 'none'); })));
    await pg.evaluate(q => { const e = document.getElementById(q); e.onclick = e.__real; e.disabled = e.__off; }, id); }
  await pg.evaluate(() => window.removeEventListener('click', window.__stop, true));
  const lost = avail.filter(x => !reach[x]), by = {}; avail.forEach(x => { const k = reach[x] || 'lost'; by[k] = (by[k] || 0) + 1; });
  t.assert('G4 the ribbon on: every tool of our tray can be pressed there', avail.length > 30 && !lost.length, (avail.length - lost.length) + ' of ' + avail.length + ' ' + JSON.stringify(by) + ' lost=' + JSON.stringify(lost)); await sleep(200);
  const off = await pg.evaluate(() => [...document.querySelectorAll('#rl [data-press]')].filter(m => { const b = document.getElementById(m.dataset.press); return b && m.disabled !== b.disabled; }).map(m => m.dataset.press)); t.assert('G4b a tool that is off is off on the ribbon too', !off.length, JSON.stringify(off));

  // G5 undo and redo by the quick row, a running tool's own buttons on every tab
  await pg.evaluate(async () => { await window.Bonsai.wallGeom(); await window.Bonsai.oplog.commitGesture([{ op_type: 'GEOM_WALL', params: { axis: { line: [[0, 0], [5, 0]] }, thickness: 0.2, height: 3, base: { z: 0 }, justify: 'centre' } }]); });
  const cur = () => pg.evaluate(() => window.Bonsai.oplog.cursor), c0 = await cur(); await t.clickSel('#rl [data-press="undo"]'); await until(async () => (await cur()) !== c0); const c1 = await cur(); await t.clickSel('#rl [data-press="redo"]'); await until(async () => (await cur()) === c0); t.assert('G5 Undo and Redo of the quick row', c1 < c0 && await cur() === c0, c0 + ' → ' + c1 + ' → ' + await cur());
  const now = []; for (const tab of [tabs[0], tabs[tabs.length - 1]]) { await (await pg.evaluateHandle(k => [...document.querySelectorAll('#rl .rl-tab')].find(b => b.dataset.tab === k), tab)).click(); await pg.evaluate(() => { if (!window.DesignerWall.active) document.getElementById('b-wall').click(); }); await until(() => pg.evaluate(() => window.DesignerWall.active)); await sleep(300);
    const m0 = await pg.evaluate(() => window.DesignerWall.mode), b = await pg.$('#rl .rl-now [data-press="b-wallmode"]'); if (b) await b.click(); await sleep(200); now.push(tab + ' ' + m0 + ' → ' + await pg.evaluate(() => window.DesignerWall.mode)); }
  t.assert('G5 a running tool\'s own buttons are on the ribbon and work', now.length === 2 && now.every(x => { const q = x.split(' ').slice(-3); return q[0] !== q[2]; }), now.join(' | ')); await pg.evaluate(() => window.DesignerWall.toggle(false)); await sleep(300); t.assert('G5b and go when it stops', !(await pg.$('#rl .rl-now')));
  // G7 the pill, both faces
  const pill = () => pg.evaluate(() => { const e = document.getElementById('m-pill'), r = e.getBoundingClientRect(), over = [...document.querySelectorAll('#bar button,#hist input,#hist span,#stat,#rl')].filter(x => { const q = x.getBoundingClientRect(); return q.width && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }).map(x => x.id || x.tagName); return { corner: innerWidth - r.right < 40 && innerHeight - r.bottom < 40, over }; });
  const pOn = await pill(); await pg.evaluate(() => window.ToolRail.show('change', 'witness')); await t.clickSel('#m-pill'); await sleep(900); const after = await snap(), pOff = await pill(), moved = [...new Set(Object.keys(before).concat(Object.keys(after)))].filter(k => k !== 'stat' && before[k] !== after[k]);
  t.assert('G6 one click brings our face back exactly', !moved.length && await pg.evaluate(() => document.getElementById('rl').style.display === 'none'), 'moved=' + JSON.stringify(moved.slice(0, 5).map(k => k + ' ' + before[k] + ' → ' + after[k])));
  t.assert('G7 the pill is in its corner, clear of everything, in both faces', pOn.corner && pOff.corner && !pOn.over.length && !pOff.over.length, JSON.stringify([pOn, pOff]));
});
