/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// ⚠ DO NOT REMOVE — the SHEET: N std2d views at ISO 5455 scales on ONE ISO 5457 sheet (prompts/SPEC_SHEETS.md §2-§3, witness W-SHEET-GRADE
// modeller/tests/witness_sheet_grade.js). Read the log after every run (§SHEET lines).
// Pure (no DOM): views = std2d view DXF texts (model space, 1 unit = 1 model mm), each at its own scale; a layout row puts the view's model
// point (0,0) (its ANCHOR) at paper (x, y) mm, so paper = row + model / scale. Output = one draw list in paper mm (our reader's shapes:
// viewer/dxf_sheet_view.js toDrawList) + the sheet DXF (std2d's own DXF writer, 1 unit = 1 paper mm, §2: no paper-space viewports, because
// our reader and dxf-parser do not read them). Every convention is cited in SPEC_SHEETS §1; nothing here is a guess: an auto row is YELLOW
// (by=auto) until the user moves the view (by=user).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../viewer/dxf_sheet_view.js'), require('./dxf2bim/std2d_dxf.js'), require('./dxf2bim/std2d.js'));
  else root.SheetCompose = factory(root.DxfSheetView, root.Std2dDxf, root.Std2d);
})(typeof self !== 'undefined' ? self : this, function (DSV, DXF, STD) {
  'use strict';
  // ISO 5457:1999 Table 1 trimmed sizes (mm); §4.1 A0-A3 horizontal, A4 vertical (width x height as drawn)
  const PAPERS = { A4: [210, 297], A3: [420, 297], A2: [594, 420], A1: [841, 594], A0: [1189, 841] }, PAPER_ORDER = ['A4', 'A3', 'A2', 'A1', 'A0'];
  const BORDER_LEFT = 20, BORDER = 10, FRAME_W = 0.7;   // ISO 5457 §4.2 (filing margin 20 mm incl. the frame; others 10 mm; frame 0.7 mm)
  const TB_W = 180, TB_ROW = 7, TB_ROWS = 8, TB_H = TB_ROW * TB_ROWS;   // ISO 7200 §6: total width 180 mm (the row height and count are this layout's, stated)
  const GAP = 10, PAD = 5;   // between views / around a view's drawn box (mm paper): layout spacing, stated
  const SHEET_LAYERS = { 'SHEET-FRAME': [7, 70, 'Continuous'], 'SHEET-TTLB': [7, 25, 'Continuous'], 'SHEET-TTLB-YELLOW': [2, 25, 'Continuous'], 'SHEET-GRID': [7, 35, 'Continuous'] };   // SHEET-GRID: ISO 5457 §4.4 grid reference system (SPEC_SHEETS §11.3)   // YELLOW = a title-block value the model does not state (SPEC_SHEETS §4)
  const ISO_SCALES = (STD && STD.ISO_SCALES) || [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];

  const f2 = v => Number(v).toFixed(2);
  function bimguid(e) { for (let i = 0; i + 1 < e.g.length; i++) if (e.g[i][0] === '1001' && e.g[i][1] === 'BIMGUID' && e.g[i + 1][0] === '1000') return e.g[i + 1][1]; return null; }
  function gv(e, c) { const p = e.g.find(q => q[0] === c); return p ? p[1] : undefined; }

  // one view: its DXF read by OUR reader, entity by entity, so every drawn shape keeps the entity it came from (type, linetype, BIMGUID, dimension)
  function readView(id, text, scale, layerTable) {
    if (ISO_SCALES.indexOf(scale) < 0) throw new Error('§SHEET refused view=' + id + ' scale=' + scale + ' not ISO 5455 §5.1');
    const P = DSV.parse(text), items = [];
    P.ents.forEach((e, ei) => {
      const one = DSV.toDrawList({ layers: P.layers, ents: [e], blocks: P.blocks, header: P.header, dimstyles: P.dimstyles, blockBase: P.blockBase }).list;
      const lt = gv(e, '6') || (layerTable[e.layer] ? layerTable[e.layer][2] : 'Continuous'), guid = bimguid(e);
      one.forEach(d => { d.ent = ei; d.etype = e.type; d.lt = d.k === 'text' || d.k === 'fill' ? null : lt; d.guid = guid; if (e.type === 'DIMENSION') d.dim = ei; items.push(d); });
    });
    // a cut hatch written without its own BIMGUID (std2d writes the SOLID hatch before the wall's outline) belongs to the closed outline with the SAME boundary
    // points: identity by geometry, not by order (SPEC_SHEETS §7: the edited element's hatch moves with it)
    const pk = pts => pts.map(p => p[0].toFixed(6) + ',' + p[1].toFixed(6)).sort().join(';'), byPts = new Map();
    items.forEach(d => { if (d.k === 'poly' && d.closed && d.guid) byPts.set(pk(d.pts), d.guid); });
    items.forEach(d => { if (d.k === 'fill' && !d.guid) { const g = byPts.get(pk(d.pts)); if (g) d.guid = g; } });
    const b = DSV.bounds(items);
    // a text's extent, not only its insertion point (our reader's bounds take the point): width ~ 0.8 x height per character (Liberation Sans: mean advance
    // ~0.55 em, em = h / 0.688), so a level text written to the right of its mark stays inside the view's box
    items.forEach(d => { if (d.k !== 'text' || !b) return; const w = 0.8 * d.h * String(d.s).length, c = Math.cos((d.rot || 0) * Math.PI / 180), sn = Math.sin((d.rot || 0) * Math.PI / 180), x0 = d.mid ? -w / 2 : 0;
      [[x0, -d.h / 2], [x0 + w, -d.h / 2], [x0, d.h], [x0 + w, d.h]].forEach(q => { const x = d.p[0] + q[0] * c - q[1] * sn, y = d.p[1] + q[0] * sn + q[1] * c; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); }); });
    const title = items.filter(d => d.k === 'text' && d.layer === 'A-ANNO-TTLB' && / 1:\d+$/.test(d.s)).map(d => d.s)[0] || null;
    return { id, scale, items, model: b, title };
  }
  function paperBox(v) { const b = v.model; return { w: (b.x1 - b.x0) / v.scale + 2 * PAD, h: (b.y1 - b.y0) / v.scale + 2 * PAD }; }
  function rowToBox(v, row) { const b = v.model; return { x0: row.x + b.x0 / v.scale - PAD, y0: row.y + b.y0 / v.scale - PAD, x1: row.x + b.x1 / v.scale + PAD, y1: row.y + b.y1 / v.scale + PAD }; }
  // ISO 5457 §4.3 / §4.4 (SPEC_SHEETS §11.3): the grid reference border 5 mm outside the frame (Figure 4); the centring marks reach 10 mm into the drawing space
  const GRID_OUT = 5, MARK_IN = 10, GRID_FIELD = 50, GRID_TXT = 3.5, FIELDS = { A0: [24, 16], A1: [16, 12], A2: [12, 8], A3: [8, 6], A4: [6, 4] };   // Table 2: long x short side
  function space(paper) {
    const P = PAPERS[paper], S = { W: P[0], H: P[1], x0: BORDER_LEFT, y0: BORDER, x1: P[0] - BORDER, y1: P[1] - BORDER, tb: { x0: P[0] - BORDER - TB_W, y0: BORDER, x1: P[0] - BORDER, y1: BORDER + TB_H } }, h = FRAME_W / 2;
    S.marks = [{ x0: S.W / 2 - h, x1: S.W / 2 + h, y0: S.y1 - MARK_IN, y1: S.y1 }, { x0: S.W / 2 - h, x1: S.W / 2 + h, y0: S.y0, y1: S.y0 + MARK_IN },   // the marks' parts inside the drawing space: obstacles, like the title block
      { x0: S.x0, x1: S.x0 + MARK_IN, y0: S.H / 2 - h, y1: S.H / 2 + h }, { x0: S.x1 - MARK_IN, x1: S.x1, y0: S.H / 2 - h, y1: S.H / 2 + h }];
    return S;
  }
  const TOUCH = 1e-6, overlap = (a, b) => a.x0 < b.x1 - TOUCH && b.x0 < a.x1 - TOUCH && a.y0 < b.y1 - TOUCH && b.y0 < a.y1 - TOUCH;   // §11.2b: boxes may touch
  const inside = (a, S) => a.x0 >= S.x0 - TOUCH && a.y0 >= S.y0 - TOUCH && a.x1 <= S.x1 + TOUCH && a.y1 <= S.y1 + TOUCH;
  // §11.3: a centring mark may not run under a view's DRAWING (its box less PAD); the PAD margin may touch it
  const inner = b => ({ x0: b.x0 + PAD, y0: b.y0 + PAD, x1: b.x1 - PAD, y1: b.y1 - PAD });
  function boxOk(box, S, others) { return inside(box, S) && !overlap(box, S.tb) && !(S.marks || []).some(m => overlap(inner(box), m)) && !others.some(o => overlap(box, o)); }

  // auto first fit (YELLOW): each view in set order takes the highest, then left-most free spot; candidate spots = the drawing space's top-left
  // corner and the corners next to / below the views already placed (GAP apart); never over the title block. Rows only for views without a user row.
  // §11.2b (witness W-SHEET-GRADE N2): no spot at GAP apart → the same fit with the boxes touching (the drawings stay 2 x PAD apart); rows carry the gap used.
  function autoFit(views, paper, fixed) { return fitAt(views, paper, fixed, GAP) || fitAt(views, paper, fixed, 0); }
  function fitAt(views, paper, fixed, gap) {
    const S = space(paper), rows = {}, taken = Object.keys(fixed || {}).map(id => rowToBox(views.find(v => v.id === id), fixed[id]));
    for (const v of views) {
      if (fixed && fixed[v.id]) continue;
      const pb = paperBox(v), xs = [S.x0 + GAP / 2].concat(taken.map(b => b.x1 + gap), S.marks.map(m => m.x1 + GAP / 2)), tops = [S.y1 - GAP / 2].concat(taken.map(b => b.y0 - gap), S.marks.map(m => m.y0 - GAP / 2));   // §11.3: spots past a centring mark too
      const cand = []; tops.forEach(t => xs.forEach(x => cand.push({ x0: x, y0: t - pb.h, x1: x + pb.w, y1: t })));
      cand.sort((a, b) => b.y1 - a.y1 || a.x0 - b.x0);
      const box = cand.find(c => boxOk(c, S, taken)); if (!box) return null;
      rows[v.id] = { x: box.x0 + PAD - v.model.x0 / v.scale, y: box.y0 + PAD - v.model.y0 / v.scale, by: 'auto', gap }; taken.push(box);
    }
    return rows;
  }

  // views: [{id, text, scale}] (set order); opts: {paper: 'A1'|null (auto), rows: {id: {x, y}} user rows, fields: {...} (item 2), lineGroup}
  function compose(viewsIn, opts) {
    opts = opts || {}; const log = [], layerTable = (STD && STD.LAYERS) || {};
    const views = viewsIn.map(v => readView(v.id, v.text, v.scale, layerTable));
    const user = {}; Object.keys(opts.rows || {}).forEach(id => { if (views.some(v => v.id === id)) user[id] = { x: Number(opts.rows[id].x), y: Number(opts.rows[id].y), by: 'user' }; });
    let paper = opts.paper || null, rows = null, paperBy = 'user';
    if (paper) rows = autoFit(views, paper, user);
    else { paperBy = 'auto';   // §11.4 (found): a paper whose space refuses a kept user row is not "a paper that fits" (else every view kept -> A4 -> every row refused -> §SHEET_FIT none)
      const userFit = p => { const S0 = space(p); return Object.keys(user).every(id => { const b = rowToBox(views.find(v => v.id === id), user[id]); return inside(b, S0) && !overlap(b, S0.tb); }); };
      for (const pass of [true, false]) { for (const p of PAPER_ORDER) { if (pass && !userFit(p)) continue; rows = autoFit(views, p, user); if (rows) { paper = p; break; } } if (rows) break; } }
    if (!rows) { const need = views.reduce((a, v) => a + paperBox(v).w * paperBox(v).h, 0); log.push(`§SHEET_FIT none paper=${paper || 'any'} views=${views.length} view_area_mm2=${Math.round(need)}`); return { ok: false, log, views }; }
    const S = space(paper); Object.assign(rows, user);
    // a user row that leaves the space / meets the title block or another view is refused (its view goes back to its auto row)
    const placed = [];
    for (const v of views) {
      let r = rows[v.id], box = rowToBox(v, r);
      if (r.by === 'user' && !boxOk(box, S, placed)) {
        log.push(`§SHEET_ROW refused view=${v.id} x=${f2(r.x)} y=${f2(r.y)} (outside the drawing space, on the title block, on a centring mark or on another view)`);
        const alt = autoFit(views, paper, Object.fromEntries(views.filter(w => w !== v && rows[w.id]).map(w => [w.id, rows[w.id]])));
        if (!alt) { log.push(`§SHEET_FIT none view=${v.id}`); return { ok: false, log, views }; }
        r = rows[v.id] = alt[v.id]; box = rowToBox(v, r);
      }
      placed.push(box); v.row = r; v.box = box;
    }
    if (views.some(v => v.row.gap === 0)) log.push(`§SHEET_GAP gap=0 paper=${paper} views=${views.filter(v => v.row.gap === 0).map(v => v.id).join(',')} (no spot ${GAP} mm apart: the view boxes touch, the drawings stay ${2 * PAD} mm apart; auto = YELLOW, the user can move them)`);
    // ISO 5455 §4.2: the main scale (title block) = the scale of the view with the largest paper area
    const main = views.slice().sort((a, b) => (b.box.x1 - b.box.x0) * (b.box.y1 - b.box.y0) - (a.box.x1 - a.box.x0) * (a.box.y1 - a.box.y0))[0];
    const list = [];
    views.forEach(v => {
      const s = v.scale, T = p => [v.row.x + p[0] / s, v.row.y + p[1] / s];
      v.items.forEach(d => {
        const o = Object.assign({}, d, { view: v.id });
        if (d.a) { o.a = T(d.a); o.b = T(d.b); } if (d.pts) o.pts = d.pts.map(T); if (d.o) { o.o = T(d.o); o.r = d.r / s; } if (d.p) { o.p = T(d.p); o.h = d.h / s; }
        list.push(iden(o));
      });
      log.push(`§SHEET_VIEW id=${v.id} scale=1:${s} box=${f2(v.box.x0)},${f2(v.box.y0)},${f2(v.box.x1)},${f2(v.box.y1)} anchor=${f2(v.row.x)},${f2(v.row.y)} by=${v.row.by} items=${v.items.length} title="${v.title || '-'}"`);
    });
    const tb = titleBlock(S, paper, views, main, opts), frame = frameItems(S, paper), gi = frame.filter(d => d.layer === 'SHEET-GRID');
    log.push(`§SHEET_GRID paper=${paper} fields=${(FIELDS[paper] || []).join('x')} sides=${S.H > S.W ? 2 : 4} lines=${gi.filter(d => d.k === 'line').length} labels=${gi.filter(d => d.k === 'text').length} marks=${frame.filter(d => d.cls === 'mark').length} (ISO 5457 §4.3/§4.4, Table 2)`);
    frame.concat(tb.items).forEach(d => list.push(d));
    log.unshift(`§SHEET paper=${paper} by=${paperBy} mm=${S.W}x${S.H} views=${views.length} main_scale=1:${main.scale} (ISO 5455 §4.2: ${main.id})`);
    tb.log.forEach(l => log.push(l));
    const lg = LINE_GROUPS[opts.lineGroup] ? Number(opts.lineGroup) : 0.5, un = [...new Set(list.filter(d => d.k !== 'text' && d.k !== 'fill' && !CLASS[d.layer]).map(d => d.layer))];
    log.push(`§SHEET_LW group=${lg} by=${LINE_GROUPS[opts.lineGroup] ? 'user' : 'default'} narrow=${LINE_GROUPS[lg][0]} wide=${LINE_GROUPS[lg][1]} extra=${LINE_GROUPS[lg][2]} symbols=${LINE_GROUPS[lg][3]} frame=0.7 (ISO 128-23 Table 2, ISO 5457 §4.2)`);
    un.forEach(l => log.push(`§SHEET_LW unclassified layer=${l} (no ISO 128 class: SPEC_SHEETS §6 must class it)`));
    return { ok: true, paper, mm: [S.W, S.H], space: S, views: views.map(v => ({ id: v.id, scale: v.scale, row: v.row, box: v.box, model: v.model, title: v.title })), mainScale: main.scale, list, fields: tb.fields, lineGroup: LINE_GROUPS[opts.lineGroup] ? Number(opts.lineGroup) : 0.5, log };
  }

  function frameItems(S, paper) {
    const L = 'SHEET-FRAME', R = (x0, y0, x1, y1) => ({ k: 'poly', layer: L, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], closed: true, lt: 'Continuous', cls: 'frame' });
    const out = [Object.assign(R(0, 0, S.W, S.H), { trim: true }), R(S.x0, S.y0, S.x1, S.y1),
      { k: 'text', layer: L, p: [S.W - BORDER - 8, (BORDER - GRID_OUT) / 2], h: 3.5, s: paper, rot: 0, mid: true }];   // ISO 5457 §3: the size designation in the bottom border, right corner (between the trimmed edge and the grid reference border, §11.3)
    return out.concat(gridItems(S, paper));
  }
  // ISO 5457 §4.3 centring marks + §4.4 grid reference system (SPEC_SHEETS §11.3): fields of 50 mm from the axes of symmetry, the corner fields take the rest;
  // numerals left to right top and bottom, letters (no I, O) top down left and right; A4 (portrait) only top and right; labels 3.5 mm upright; lines 0.35 mm.
  function gridItems(S, paper) {
    const G = 'SHEET-GRID', F = FIELDS[paper] || [0, 0], portrait = S.H > S.W, nH = portrait ? F[1] : F[0], nV = portrait ? F[0] : F[1], LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ', o = GRID_OUT;
    const items = [{ k: 'poly', layer: G, pts: [[S.x0 - o, S.y0 - o], [S.x1 + o, S.y0 - o], [S.x1 + o, S.y1 + o], [S.x0 - o, S.y1 + o]], closed: true, lt: 'Continuous', cls: 'grid' }];
    const cuts = (ax, n) => { const c = []; for (let k = 1; k < n / 2; k++) c.push(ax - GRID_FIELD * k, ax + GRID_FIELD * k); return c.sort((a, b) => a - b); };
    const xs = cuts(S.W / 2, nH), ys = cuts(S.H / 2, nV), xe = [S.x0].concat(xs.filter(v => v < S.W / 2), [S.W / 2], xs.filter(v => v > S.W / 2), [S.x1]), ye = [S.y0].concat(ys.filter(v => v < S.H / 2), [S.H / 2], ys.filter(v => v > S.H / 2), [S.y1]);
    const tx = (s, x, y) => items.push({ k: 'text', layer: G, p: [x, y], h: GRID_TXT, s, rot: 0, mid: true });
    const sides = [['top', true], ['right', false]].concat(portrait ? [] : [['bottom', true], ['left', false]]);
    sides.forEach(([side, horiz]) => {
      const a = side === 'top' ? S.y1 : side === 'bottom' ? S.y0 : side === 'left' ? S.x0 : S.x1, b = a + (side === 'top' || side === 'right' ? o : -o), mid = (a + b) / 2;
      (horiz ? xs : ys).forEach(v => items.push(horiz ? { k: 'line', layer: G, a: [v, a], b: [v, b], lt: 'Continuous' } : { k: 'line', layer: G, a: [a, v], b: [b, v], lt: 'Continuous' }));
      if (horiz) xe.slice(1).forEach((v, i) => tx(String(i + 1), (xe[i] + v) / 2, mid));
      else ye.slice(1).forEach((v, i) => tx(LET[ye.length - 2 - i], mid, (ye[i] + v) / 2));
    });
    const m = MARK_IN;   // the four centring marks: from the grid reference border to 10 mm inside the frame, 0.7 mm (SHEET-FRAME)
    [[[S.W / 2, S.y1 + o], [S.W / 2, S.y1 - m]], [[S.W / 2, S.y0 - o], [S.W / 2, S.y0 + m]], [[S.x0 - o, S.H / 2], [S.x0 + m, S.H / 2]], [[S.x1 + o, S.H / 2], [S.x1 - m, S.H / 2]]]
      .forEach(([p, q]) => items.push({ k: 'line', layer: 'SHEET-FRAME', a: p, b: q, lt: 'Continuous', cls: 'mark' }));
    return items;
  }
  // ── SPEC_SHEETS §4: the ISO 7200 fields, each with its value AND its source (model | derived | user | yellow). Nothing is invented: a field the model does not
  // state is a YELLOW placeholder ending in '?' until the user fills it. A model value equal to its own field's label ('Project Name' in IfcProject.LongName,
  // seen in SampleHouse_ARC.ifc) is the authoring tool's unfilled default, so it counts as not stated.
  const PLACEHOLDER_OF = { 'project name': 1, 'project number': 1, 'project status': 1 };
  const stated = v => (v === null || v === undefined || String(v).trim() === '' || PLACEHOLDER_OF[String(v).trim().toLowerCase()]) ? null : String(v).trim();
  // the ISO 7200 fields in title-block order: [key, ISO label, clause, obligation]
  const TB_FIELDS = [['title', 'Title', '5.2.2', 'M'], ['project', 'Supplementary title (project)', '5.2.3', 'O'], ['number', 'Identification number', '5.1.3', 'M'], ['revision', 'Revision index', '5.1.4', 'O'],
    ['date', 'Date of issue', '5.1.5', 'M'], ['sheet', 'Sheet', '5.1.6/5.1.7', 'M'], ['scale', 'Scale', 'ISO 5455 4.1', 'M'], ['paper', 'Paper size', '5.3.11', 'O'],
    ['creator', 'Creator', '5.3.5', 'M'], ['approval', 'Approval person', '5.3.4', 'M'], ['owner', 'Legal owner', '5.1.2', 'M'], ['doctype', 'Document type', '5.3.6', 'M'], ['status', 'Document status', '5.3.8', 'O']];
  const YELLOW_TEXT = { project: 'Project name', number: 'Drawing no.', revision: 'Rev.', date: 'Date of issue', creator: 'Creator', approval: 'Approved by', owner: 'Legal owner' };
  // project: {name, longName, person, organization} from the extractor hook (or {name: project_metadata.project_name, building} from a .db); user: {key: text}
  // SPEC_SHEETS §11.4: the BIM Document register (the ERP's Export Register JSON, read only): the row of THIS model's file = the row whose sha256 is one of the
  // file's (several revisions of one file -> the highest rev); never matched by name or guess. -> { row, statusName, line }
  function registerMatch(reg) {
    if (!reg || !Array.isArray(reg.rows)) return null;
    const shas = (reg.sha256 || []).filter(Boolean).map(h => String(h).toLowerCase()), hits = reg.rows.filter(r => r && r.sha256 && shas.indexOf(String(r.sha256).toLowerCase()) >= 0).sort((a, b) => Number(b.rev) - Number(a.rev));
    const row = hits[0] || null, st = row && (reg.states || []).find(s => s[0] === String(row.status)), sh = shas.length ? shas[0].slice(0, 12) : '-';
    return { row, statusName: st ? st[1] : null, line: `§SHEET_TB_REGISTER rows=${reg.rows.length} matched=${row ? row.no + '/' + row.rev : 0} by=sha256 sha=${sh}` + (row ? ` status=${row.status}${st ? '' : ' (code not in the plugin STATES: status stays the convention)'}` : ` reason=${shas.length ? 'no register row carries this file' : 'the model file has no sha256'}`) };
  }
  function titleFields(views, main, paper, project, user, sheetNo, rm) {
    project = project || {}; user = user || {}; const out = {};
    const put = (k, v, src) => { out[k] = { value: v, src }; };
    put('title', views.map(v => (v.title || v.id).replace(/\s+1:\d+$/, '').replace(/\s*\(FFL [^)]*\)/, '').replace(/\s+AT X=.*$/, '').trim()).join(', '), 'derived');   // the view names, without the level / cut position each view title already carries
    const pn = stated(project.longName) || stated(project.name) || stated(project.building);
    if (pn) put('project', pn, 'model:' + (stated(project.longName) ? 'IfcProject.LongName' : stated(project.name) ? 'IfcProject.Name' : 'IfcBuilding.Name'));
    put('sheet', (sheetNo || [1, 1]).join(' / '), 'derived'); put('scale', '1:' + main.scale, 'derived:ISO 5455 4.2'); put('paper', paper, 'derived');
    if (stated(project.person)) put('creator', stated(project.person), 'model:IfcOwnerHistory.OwningUser.ThePerson');
    if (stated(project.organization)) put('owner', stated(project.organization), 'model:IfcOwnerHistory.OwningUser.TheOrganization');
    put('doctype', 'Drawing', 'convention'); put('status', 'In preparation', 'convention:ISO 7200 5.3.8');
    if (rm && rm.row) { const r = rm.row; if (stated(r.no)) put('number', stated(r.no), 'register:BIM_Document.DeliverableNo'); if (stated(r.rev)) put('revision', stated(r.rev), 'register:BIM_Document.Revision');
      if (rm.statusName) put('status', rm.statusName, 'register:BIM_Document.DocStatus'); }
    Object.keys(user).forEach(k => { const v = stated(user[k]); if (v && TB_FIELDS.some(f => f[0] === k) && k !== 'title' && k !== 'scale' && k !== 'paper' && k !== 'sheet') put(k, v, 'user'); });
    return TB_FIELDS.map(f => { const o = out[f[0]] || { value: YELLOW_TEXT[f[0]] + ' ?', src: 'yellow' }; return { key: f[0], field: f[1], clause: f[2], ob: f[3], value: o.value, src: o.src, yellow: o.src === 'yellow' }; });
  }
  // the block: 180 x 56 mm, bottom right of the drawing space (ISO 5457 4.1, ISO 7200 6): two full-width rows (title, project), then two columns of six fields
  function titleBlock(S, paper, views, main, opts) {
    const rm = registerMatch(opts.register), L = 'SHEET-TTLB', tb = S.tb, items = [], log = rm ? [rm.line] : [], F = titleFields(views, main, paper, opts.project, opts.fields, opts.sheetNo, rm), H = TB_ROW;
    const ln = (a, b) => items.push({ k: 'line', layer: L, a, b, lt: 'Continuous', cls: 'tb' });
    items.push({ k: 'poly', layer: L, pts: [[tb.x0, tb.y0], [tb.x1, tb.y0], [tb.x1, tb.y1], [tb.x0, tb.y1]], closed: true, lt: 'Continuous', cls: 'tb' });
    for (let i = 1; i < TB_ROWS; i++) ln([tb.x0, tb.y1 - i * H], [tb.x1, tb.y1 - i * H]);
    ln([tb.x0 + TB_W / 2, tb.y0], [tb.x0 + TB_W / 2, tb.y1 - 2 * H]);
    const cell = (f, x, row) => { const y0 = tb.y1 - (row + 1) * H;
      items.push({ k: 'text', layer: L, p: [x + 1.5, y0 + H - 2.3], h: 1.8, s: f.field, rot: 0, mid: false, tb: f.key });
      const cw = (x === tb.x0 && row < 2 ? TB_W : TB_W / 2) - 3, hv = Math.max(1.8, Math.min(2.5, cw / (0.8 * Math.max(1, String(f.value).length))));   // shrink a long value to its cell (not below 1.8 mm)
      items.push({ k: 'text', layer: f.yellow ? 'SHEET-TTLB-YELLOW' : L, p: [x + 1.5, y0 + 1.2], h: hv, s: String(f.value), rot: 0, mid: false, tb: f.key, val: true, src: f.src, yellow: f.yellow });
      log.push(`§SHEET_TB field="${f.field}" iso=${f.clause} ${f.ob} value="${f.value}" src=${f.src}`); };
    cell(F[0], tb.x0, 0); cell(F[1], tb.x0, 1);
    F.slice(2).forEach((f, i) => cell(f, tb.x0 + (i < 6 ? 0 : TB_W / 2), 2 + (i % 6)));
    log.push(`§SHEET_TB_SUMMARY fields=${F.length} yellow=${F.filter(f => f.yellow).length} model=${F.filter(f => /^model/.test(f.src)).length} user=${F.filter(f => f.src === 'user').length} register=${F.filter(f => /^register/.test(f.src)).length}`);
    return { items, log, fields: F };
  }

  // ── SPEC_SHEETS §6 the ISO 128 line classes. ISO 128-23:1999 Table 1 gives each std2d layer its line type; Table 2 the widths of ONE line group
  // (narrow : wide : extra-wide = 1 : 2 : 4, plus the width for graphical symbols); ISO 128-2:2020 §5.1 the width series. Default group 0.5 (YELLOW): its
  // wide line 0.5 mm is the cut-wall weight the writer already states (A-WALL-FULL 0.50). FRAME = ISO 5457 §4.2 0.7 mm whatever the group.
  const LINE_GROUPS = { 0.25: [0.13, 0.25, 0.5, 0.18], 0.35: [0.18, 0.35, 0.7, 0.25], 0.5: [0.25, 0.5, 1, 0.35], 0.7: [0.35, 0.7, 1.4, 0.5], 1: [0.5, 1, 2, 0.7] };   // [narrow, wide, extra-wide, symbols]
  const ISO_WIDTHS = [0.13, 0.18, 0.25, 0.35, 0.5, 0.7, 1, 1.4, 2];
  const CLASS = {   // layer -> [class, ISO 128-23 Table 1 item]
    'A-WALL-FULL': ['CUT', '01.2.1'], 'A-WALL-PRTN': ['CUT', '01.2.1'], 'A-WALL-CURT': ['CUT', '01.2.1'], 'A-COLS': ['CUT', '01.2.1'], 'S-COLS': ['CUT', '01.2.1'], 'S-SLAB': ['CUT', '01.2.1'], 'A-SECT': ['CUT', '01.2.1'],
    'A-WALL': ['SEEN', '01.1.11'], 'A-ROOF': ['SEEN', '01.1.11'], 'A-FLOR-OTLN': ['SEEN', '01.1.11'], 'A-FLOR-LEVL': ['SEEN', '01.1.11'], 'S-FNDN': ['HIDDEN', '02.1.3'], 'A-DOOR': ['SEEN', '01.1.12'], 'A-GLAZ': ['SEEN', '01.1.12'], 'A-GLAZ-SILL': ['SEEN', '01.1.12'], 'A-FLOR-STRS': ['SEEN', '01.1.4'],
    'A-GLAZ-OVHD': ['HIDDEN', '02.1.3'], 'A-DOOR-OVHD': ['HIDDEN', '02.1.3'], 'A-FLOR-STRS-OVHD': ['HIDDEN', '02.1.3'], 'A-ANNO-DIMS': ['DIM', '01.1.7/01.1.8'], 'A-GRID': ['GRID', '01.1.5'],
    'A-GRID-IDEN': ['SYMBOL', '§5 graphical symbols'], 'A-ANNO-LEVL': ['SYMBOL', '§5 graphical symbols'], 'A-ANNO-TTLB': ['SYMBOL', '§5 graphical symbols'], 'A-ANNO-NOTE': ['SEEN', '01.1.9'],
    'A-WALL-PATT': ['HATCH', '01.1.2'], 'SHEET-FRAME': ['FRAME', 'ISO 5457 §4.2'], 'SHEET-GRID': ['GRIDREF', 'ISO 5457 §4.4'], 'SHEET-TTLB': ['TB', 'narrow (ISO 7200 states none)'], 'SHEET-TTLB-YELLOW': ['TB', 'narrow (ISO 7200 states none)'] };
  function widthOf(cls, group) { const g = LINE_GROUPS[group] || LINE_GROUPS[0.5]; return cls === 'CUT' ? g[1] : cls === 'SYMBOL' ? g[3] : cls === 'FRAME' ? 0.7 : cls === 'GRIDREF' ? 0.35 : g[0]; }
  // the pen of a drawn shape on the sheet (DXF + PDF): ISO 128 width of its class and the dash pattern = the DXF LTYPE pattern (std2d_dxf.js: DASHED 12.7/-6.35,
  // CENTER 31.75/-6.35/6.35/-6.35) x the sheet's $LTSCALE 0.5 (Doc scale 1). A layer with no class keeps the narrow width and is reported (cls null).
  const LT_PAT = { DASHED: [12.7, 6.35], CENTER: [31.75, 6.35, 6.35, 6.35] }, LTSCALE = 0.5;
  function penOf(d, group) {
    const layers = Object.assign({}, (STD && STD.LAYERS) || {}, SHEET_LAYERS), L = layers[d.layer], lt = String(d.lt || (L && L[2]) || 'Continuous').toUpperCase(), pat = LT_PAT[lt], c = CLASS[d.layer];
    return { w: widthOf(c ? c[0] : null, group), dash: pat ? pat.map(v => v * LTSCALE) : null, layer: d.layer, cls: c ? c[0] : null, iso: c ? c[1] : null };
  }
  // the grid bubbles and their labels are graphical symbols (ISO 128-23 §5), not grid lines: on the sheet they take the NCS layer A-GRID-IDEN
  function iden(d) { return d.layer === 'A-GRID' && (d.k === 'circle' || d.k === 'text') ? Object.assign(d, { layer: 'A-GRID-IDEN' }) : d; }

  // the sheet DXF: one drawing in paper mm, std2d's writer; layers = std2d's + the sheet's, each with the ISO 128 width of its class in the sheet's line group
  function toDxf(sheet) {
    const base = Object.assign({}, (STD && STD.LAYERS) || {}, SHEET_LAYERS, { 'A-GRID-IDEN': [1, 25, 'Continuous'] }), layers = {};
    Object.keys(base).forEach(n => { const c = CLASS[n]; layers[n] = [base[n][0], Math.round(widthOf(c ? c[0] : null, sheet.lineGroup) * 100), base[n][2]]; });
    const doc = new DXF.Doc({ layers, scale: 1, dim: { txt: 2.5, asz: 1.2 } });
    sheet.list.forEach(d => {
      const o = { linetype: d.lt && layers[d.layer] && d.lt !== layers[d.layer][2] ? d.lt : undefined, guid: d.guid || undefined };
      if (d.k === 'line') doc.line(d.layer, d.a, d.b, o);
      else if (d.k === 'poly') doc.lwpoly(d.layer, d.pts, !!d.closed, o);
      else if (d.k === 'circle') doc.circle(d.layer, d.o, d.r, o);
      else if (d.k === 'arc') doc.arc(d.layer, d.o, d.r, d.a0, d.a1, o);
      else if (d.k === 'fill') doc.hatch(d.layer, 256, d.pts, o);
      else if (d.k === 'text') doc.text(d.layer, d.s, d.p, d.h, { align: d.mid ? 'MIDDLE_CENTER' : 'BOTTOM_LEFT', rot: d.rot || 0, guid: o.guid });
    });
    return doc.toString();
  }

  return { PAPERS, PAPER_ORDER, ISO_SCALES, BORDER_LEFT, BORDER, FRAME_W, TB_W, TB_H, GAP, PAD, readView, autoFit, compose, toDxf, space, rowToBox, titleFields, registerMatch, TB_FIELDS, penOf, widthOf, LINE_GROUPS, ISO_WIDTHS, CLASS };
});
