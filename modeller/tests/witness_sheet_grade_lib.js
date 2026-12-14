// ⚠ DO NOT REMOVE — shared arms of W-SHEET-GRADE (prompts/SPEC_SHEETS.md §7) and W-ROUNDTRIP-CLOSED (§ROUND-TRIP-CLOSED, the second lap): ONE implementation of
// "an edit moves only the edited element on the sheet". Callers inject their own say / ok / na (the § log of their witness).
'use strict';
const fs = require('fs'), path = require('path');

// ── SPEC_SHEETS §7: regenerate on edit. The edit is the model's: one interior, non-gridded, non-host wall's bbox + placement moved +0.5 m in X (its mesh rides on
// element_transforms.center, std2d.js worldVerts). Re-written at the same scales, composed with the SAME rows (every view's row kept), rendered again.
// Exported for W-ROUNDTRIP-CLOSED's second lap (the same claim on the re-imported model).
async function moveArm(c) {
  const { sdb, SQL, S, SC, sheet, prefix, PLAN, project, say, ok, na, M, ROOT } = c, tryReq = p => { try { return require(p); } catch (e) { return null; } }, f2 = v => Number(v).toFixed(2), SP = tryReq(path.join(M, 'sheet_pdf.js')), id = c.id || 'R1 MOVE';
  if (!SP || !SC.penOf) { ok(id, 'no sheet PDF to regenerate', false, 'sheet_pdf.js missing'); return; }
  const qOf = db => sql => { const r = db.exec(sql); return r.length ? r[0].values.map(v => Object.fromEntries(r[0].columns.map((k, i) => [k, v[i]]))) : []; };
  const q0 = qOf(sdb), R0 = S.writeStdSet(q0, prefix), hosts = new Set(q0('SELECT host_guid h FROM rel_fills_host').map(r => r.h));
  const cand = R0.log.filter(l => /^§WALL /.test(l) && / axis=x=/.test(l) && /bear=False ext=False/.test(l) && /gridded=False/.test(l) && !/pieces=/.test(l)).map(l => ({ guid: /guid=(\S+)/.exec(l)[1], storey: /storey='([^']+)'/.exec(l)[1], line: l })).filter(w => !hosts.has(w.guid));
  const gridKey = R => JSON.stringify([R.grid.x.map(g => g.slice(0, 2)), R.grid.y.map(g => g.slice(0, 2))]);
  let pick = null, db1 = null;
  for (const w of cand) { const d = new SQL.Database(sdb.export()); d.run('UPDATE element_world_bbox SET minX = minX + 0.5, maxX = maxX + 0.5 WHERE guid = ?', [w.guid]); d.run('UPDATE element_transforms SET center_x = center_x + 0.5 WHERE guid = ?', [w.guid]);
    if (gridKey(S.writeStdSet(qOf(d), prefix)) === gridKey(R0)) { pick = w; db1 = d; break; } d.close(); }
  if (!pick) { na(id, `VACUOUS: no interior wall moves without changing the derived grid (candidates=${cand.length})`); return; }
  say(`  §${id.split(' ')[0]} wall=${pick.guid} storey='${pick.storey}' moved +0.5 m in X; candidates=${cand.length}; ${pick.line.slice(0, 120)}`);
  const q1 = qOf(db1), sets = {}, at = (q, sc, k) => (sets[k + sc] = sets[k + sc] || S.writeStdSet(q, prefix, { scale: sc }));
  const rows = Object.fromEntries(sheet.views.map(v => [v.id, { x: v.row.x, y: v.row.y }]));
  const viewsFor = (q, k) => Object.keys(PLAN).map(vid => ({ id: vid, scale: PLAN[vid], text: at(q, PLAN[vid], k).files[`${prefix}_${vid}_std.dxf`] })).filter(v => v.text);
  const A = SC.compose(viewsFor(q0, 'a'), { paper: sheet.paper, rows, project }), B = SC.compose(viewsFor(q1, 'b'), { paper: sheet.paper, rows, project });
  if (!A.ok || !B.ok) { ok(id, 'the edited model does not compose with the kept rows', false, B.log.join(' ')); return; }
  // DXF, entity by entity (our reader); entity i = sheet item i
  const DSV = require(path.join(ROOT, 'viewer/dxf_sheet_view.js')), ea = DSV.parse(SC.toDxf(A)).ents, eb = DSV.parse(SC.toDxf(B)).ents, scaleOf = Object.fromEntries(B.views.map(v => [v.id, v.scale]));
  const nums = e => e.g.filter(g => /^(10|20|11|21|40)$/.test(g[0])).map(g => [g[0], +g[1]]).slice(e.type === 'HATCH' ? 2 : 0) /* a HATCH's first 10/20 is its elevation point, not geometry */, gid = e => { const i = e.g.findIndex(g => g[0] === '1001' && g[1] === 'BIMGUID'); return i >= 0 ? e.g[i + 1][1] : null; };
  let moved = 0, same = 0; const other = [], wrong = [];
  if (ea.length !== eb.length) other.push(`entity count ${ea.length} -> ${eb.length}`);
  else ea.forEach((e, i) => { const f = eb[i], na0 = nums(e), nb0 = nums(f), view = B.list[i] && B.list[i].view, dx = view ? 500 / scaleOf[view] : 0;
    const eq = na0.length === nb0.length && na0.every((x, j) => x[0] === nb0[j][0] && Math.abs(x[1] - nb0[j][1]) < 1e-9);
    if (gid(e) === pick.guid) { const sh = na0.length === nb0.length && na0.every((x, j) => Math.abs(nb0[j][1] - x[1] - (/^1\d$/.test(x[0]) ? dx : 0)) < 1e-6); if (sh) moved++; else wrong.push(`${e.type} ${e.layer} ${view}`); }
    else if (eq) same++; else other.push(`${e.type} ${e.layer} ${view} ${gid(e) || ''}`); });
  // PDF: the path multiset before / after (read by the PDF2BIM reader)
  let PD = require(path.join(ROOT, 'common/pdfwriter/pdfkit.standalone.js')); if (PD.default) PD = PD.default;
  const font = new Uint8Array(fs.readFileSync(path.join(ROOT, 'common/pdfwriter/fonts/LiberationSans-Regular.ttf')));
  const warn = console.warn, lg = console.log; console.warn = () => {}; console.log = (...a) => { if (!/polyfill|Path2D/.test(String(a[0]))) lg(...a); };
  const pdfjs = require(path.join(M, 'lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(M, 'lib/pdfjs/pdf.worker.min.js'); const Rd = require(path.join(M, 'pdf2dxf/pdf_reader.js'));
  const pathsOf = async sh => { const by = await SP.render(sh, { PDFDocument: PD, font, penOf: d => SC.penOf(d, sh.lineGroup), date: new Date(Date.UTC(2026, 11, 14)) }), R = await Rd.read(pdfjs, new Uint8Array(by)), m = new Map();
    R.pages['1'].paths.forEach(p => { const k = p.d + '|' + p.sw.toFixed(4); m.set(k, (m.get(k) || 0) + 1); }); return m; };
  const pa = await pathsOf(A), pb = await pathsOf(B); console.warn = warn; console.log = lg;
  const diff = (x, y) => { let n = 0; x.forEach((v, k) => { n += Math.max(0, v - (y.get(k) || 0)); }); return n; }, removed = diff(pa, pb), added = diff(pb, pa);
  const wallItems = A.list.filter(d => d.guid === pick.guid && d.k !== 'text' && d.k !== 'fill').length, wv = B.list.find(d => d.guid === pick.guid), wsc = wv ? scaleOf[wv.view] : null;
  ok(id, 'an edit changes more than the edited element on the sheet, or the edited element does not move 500/scale mm', moved > 0 && !wrong.length && !other.length && removed === added && removed === wallItems,
    `wall_entities_moved=${moved} (500/${wsc} = ${wsc ? (500 / wsc).toFixed(2) : '-'} mm in x) unchanged=${same} other_changed=${other.length}${other.length ? ' [' + other.slice(0, 6) + ']' : ''} wrong=${wrong.length} pdf_paths_removed=${removed} added=${added} wall_paths=${wallItems}`);
  db1.close();
}

// ── SPEC_SHEETS §11.2: N1 NOTE-FIT — a general note widens its view, so the sheet needs a larger paper than its drawings. A note's printed box = PDFKit
// widthOfString (Liberation Sans, height / cap 0.688) x its height; it must lie inside the x-range of its own view's non-text items; and the auto paper
// of the 4-view witness sheet must be A1 (the size class measured after the fix).
function noteFitArm(c) {
  const { sheet, say, ok, na, ROOT } = c, id = 'N1 NOTE-FIT';
  let PD = require(path.join(ROOT, 'common/pdfwriter/pdfkit.standalone.js')); if (PD.default) PD = PD.default;
  const pdoc = new PD({ autoFirstPage: false }); pdoc.registerFont('LS', fs.readFileSync(path.join(ROOT, 'common/pdfwriter/fonts/LiberationSans-Regular.ttf'))); pdoc.font('LS');
  const MM = 72 / 25.4, wid = (s, h) => { pdoc.fontSize(h / 0.688 * MM); return pdoc.widthOfString(String(s)) / MM; };
  const over = [], seen = []; let notes = 0;
  sheet.views.forEach(v => { const own = sheet.list.filter(d => d.view === v.id), g = own.filter(d => d.k !== 'text'), xs = [];
    g.forEach(d => (d.a ? [d.a, d.b] : d.pts ? d.pts : d.o ? [[d.o[0] - (d.r || 0)], [d.o[0] + (d.r || 0)]] : []).forEach(p => xs.push(p[0])));
    if (!xs.length) return; const x0 = Math.min(...xs), x1 = Math.max(...xs);
    own.filter(d => d.k === 'text' && d.layer === 'A-ANNO-NOTE').forEach(d => { notes++; const w = wid(d.s, d.h), a = d.p[0] - (d.mid ? w / 2 : 0), b = a + w;
      seen.push(`${v.id}:"${String(d.s).slice(0, 24)}" ${a.toFixed(1)}..${b.toFixed(1)} in ${x0.toFixed(1)}..${x1.toFixed(1)}`);
      if (a < x0 - 1e-6 || b > x1 + 1e-6) over.push(`${v.id} "${String(d.s).slice(0, 24)}…" left_over=${(x0 - a).toFixed(1)} right_over=${(b - x1).toFixed(1)} mm`); }); });
  seen.forEach(l => say('  §N1 ' + l));
  if (!notes) { na(id, 'VACUOUS: no view on the sheet carries a note'); return; }
  // the plan views' boxes = their drawing + 2 x PAD (5 mm): a note adds nothing to a view's width
  const wide = sheet.views.filter(v => /^FLOOR_/.test(v.id)).map(v => { const xs = []; sheet.list.filter(d => d.view === v.id && d.k !== 'text').forEach(d => (d.a ? [d.a, d.b] : d.pts ? d.pts : d.o ? [[d.o[0] - (d.r || 0)], [d.o[0] + (d.r || 0)]] : []).forEach(p => xs.push(p[0])));
    return { id: v.id, extra: (v.box.x1 - v.box.x0) - (Math.max(...xs) - Math.min(...xs)) - 10 }; }).filter(w => w.extra > 0.05);
  // the size class, with its cause: the next ISO size down, the column right of the two 1:50 plans (auto fit places them top-left, GAP apart) vs the widest other view
  const SC = c.SC, order = SC.PAPER_ORDER, i = order.indexOf(sheet.paper), down = i > 0 ? order[i - 1] : null, plans = sheet.views.filter(v => /^FLOOR_/.test(v.id)), rest = sheet.views.filter(v => !/^FLOOR_/.test(v.id));
  if (down && plans.length && rest.length) { const W = SC.PAPERS[down][0] - 10, right = Math.max(...plans.map(v => v.box.x1)) + 10, need = Math.max(...rest.map(v => v.box.x1 - v.box.x0)), who = rest.find(v => v.box.x1 - v.box.x0 === need).id;
    say(`  §N1_SIZE paper=${sheet.paper} next_down=${down} its_column_right_of_the_plans=${(W - right).toFixed(1)} mm widest_other_view=${who} ${need.toFixed(1)} mm short=${(need - (W - right)).toFixed(1)} mm`); }
  ok(id, 'a general note widens its view, so the sheet needs a larger paper than its drawings (note box outside its view\'s drawing, or a plan box wider than its drawing)', !over.length && !wide.length,
    `notes=${notes} outside=${over.length} [${over.slice(0, 4).join('; ')}] plan_boxes_wider_than_drawing=[${wide.map(w => w.id + ' +' + w.extra.toFixed(1) + ' mm')}] paper=${sheet.paper}`);
}
// ── SPEC_SHEETS §11.1: O1 DIM-TEXT — a printed dimension value overlaps another one. Boxes from the font the sheet PDF prints (PDFKit widthOfString,
// Liberation Sans at height / cap 0.688; cap height tall), turned by the text's rotation; NOT the writer's own 0.9 x height estimate. Judged on every
// std2d view at 1:50, 1:100, 1:200 (paper = model / scale) and on the composed sheet's list.
function dimTextArm(c) {
  const { q, S, sheet, prefix, say, ok, na, ROOT } = c, DSV = require(path.join(ROOT, 'viewer/dxf_sheet_view.js')), id = 'O1 DIM-TEXT';
  let PD = require(path.join(ROOT, 'common/pdfwriter/pdfkit.standalone.js')); if (PD.default) PD = PD.default;
  const pdoc = new PD({ autoFirstPage: false }); pdoc.registerFont('LS', fs.readFileSync(path.join(ROOT, 'common/pdfwriter/fonts/LiberationSans-Regular.ttf'))); pdoc.font('LS');
  const CAP = 0.688, MM = 72 / 25.4, wid = (s, h) => { pdoc.fontSize(h / CAP * MM); return pdoc.widthOfString(String(s)) / MM; };
  const box = (d, k) => { const h = d.h / k, w = wid(d.s, h), px = d.p[0] / k, py = d.p[1] / k, x0 = d.mid ? -w / 2 : 0, y0 = d.mid ? -h / 2 : 0, r = (d.rot || 0) * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
    const P = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]].map(([x, y]) => [px + x * cs - y * sn, py + x * sn + y * cs]);
    return [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))]; };
  const pairs = (T, k) => { const B = T.map(d => box(d, k)), out = []; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j];
    if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1e-6 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1e-6) out.push(`${T[i].s}/${T[j].s}@${a[0].toFixed(1)},${a[1].toFixed(1)}`); } return out; };
  let n = 0, bad = 0; const per = [];
  for (const sc of [50, 100, 200]) { const R = S.writeStdSet(q, prefix, { scale: sc }); let tot = 0; const ex = [];
    Object.keys(R.files).sort().forEach(f => { const T = DSV.toDrawList(DSV.parse(R.files[f])).list.filter(d => d.k === 'text' && d.layer === 'A-ANNO-DIMS'); n += T.length; const o = pairs(T, sc); tot += o.length; if (o.length) ex.push(f.replace(prefix + '_', '').replace('_std.dxf', '') + ':' + o.length + '[' + o.slice(0, 2) + ']'); });
    bad += tot; per.push(`1:${sc}=${tot}`); say(`  §O1 1:${sc} overlapping_value_pairs=${tot} ${ex.join(' ')}`); }
  const ST = sheet.list.filter(d => d.k === 'text' && d.layer === 'A-ANNO-DIMS'), so = []; ['view'].forEach(() => { const byV = {}; ST.forEach(d => (byV[d.view] = byV[d.view] || []).push(d)); Object.keys(byV).forEach(v => pairs(byV[v], 1).forEach(p => so.push(v + ':' + p))); });
  say(`  §O1 sheet values=${ST.length} overlapping_value_pairs=${so.length} ${so.slice(0, 4).join(' ')}`);
  if (!n || !ST.length) { na(id, `VACUOUS: values read set=${n} sheet=${ST.length}`); return; }
  ok(id, 'a printed dimension value overlaps another one (font boxes, every view, 1:50 / 1:100 / 1:200, and the composed sheet)', !bad && !so.length, `values=${n} ${per.join(' ')} sheet=${so.length}`);
}

// ── SPEC_SHEETS §11.4: T3 REGISTER — the title block from the BIM Document register (read only). The register is written in the shape the ERP's own
// Export Register writes ({no, rev, status, discipline, filekind, sha256, name}); the state names come from the plugin's own STATES export.
async function registerArm(c) {
  const { SC, V, project, ifc, say, ok, ROOT } = c, id = 'T3 REGISTER', DSV = require(path.join(ROOT, 'viewer/dxf_sheet_view.js')), crypto = require('crypto');
  const { STATES } = await import(path.join(ROOT, 'erp/plugins/bim_document.mjs'));
  const sha = crypto.createHash('sha256').update(fs.readFileSync(ifc)).digest('hex'), other = sha.slice(0, -1) + (sha.slice(-1) === '0' ? '1' : '0');
  const reg = h => [{ no: 'A-201', rev: 1, status: 'RE', discipline: 'ARC', filekind: 'IFC', sha256: h, name: 'Duplex model' }, { no: 'A-201', rev: 2, status: 'CO', discipline: 'ARC', filekind: 'IFC', sha256: h, name: 'Duplex model' },
    { no: 'S-100', rev: 3, status: 'IP', discipline: 'STR', filekind: 'DXF', sha256: 'ab'.repeat(32), name: 'Foundation plan' }];
  const tb = text => { const T = DSV.parse(text).ents.filter(e => e.type === 'TEXT' && /^SHEET-TTLB/.test(e.layer)).map(e => ({ s: (e.g.find(x => x[0] === '1') || [])[1], x: +(e.g.find(x => x[0] === '10') || [])[1], y: +(e.g.find(x => x[0] === '20') || [])[1], h: +(e.g.find(x => x[0] === '40') || [])[1], yl: e.layer === 'SHEET-TTLB-YELLOW' }));
    const L = new Set(SC.TB_FIELDS.map(f => f[1])), lab = T.filter(t => L.has(t.s) && Math.abs(t.h - 1.8) < 1e-9), out = {};
    lab.forEach(l => { const v = T.find(w => !lab.includes(w) && Math.abs(w.x - l.x) < 1e-6 && l.y - w.y > 2 && l.y - w.y < 5); out[l.s] = v ? { value: v.s, yellow: v.yl } : null; }); return out; };
  const F = k => SC.TB_FIELDS.find(f => f[0] === k)[1], run = h => { const sh = SC.compose(V, { paper: null, project, register: { rows: reg(h), sha256: [sha], states: STATES } }); return { sh, t: tb(SC.toDxf(sh)), line: sh.log.find(l => /§SHEET_TB_REGISTER/.test(l)) || '(no §SHEET_TB_REGISTER line)' }; };
  const A = run(sha), B = run(other), yl = t => Object.values(t).filter(v => v && v.yellow).length, co = STATES.find(s => s[0] === 'CO')[1];
  say('  §T3 ' + A.line); say('  §T3 control ' + B.line);
  const bad = [];
  if (!A.t[F('number')] || A.t[F('number')].value !== 'A-201' || A.t[F('number')].yellow) bad.push('number ' + JSON.stringify(A.t[F('number')]));
  if (!A.t[F('revision')] || A.t[F('revision')].value !== '2') bad.push('revision ' + JSON.stringify(A.t[F('revision')]));
  if (!A.t[F('status')] || A.t[F('status')].value !== co) bad.push('status ' + JSON.stringify(A.t[F('status')]) + ' want ' + co);
  ['date', 'approval', 'owner'].forEach(k => { const v = A.t[F(k)]; if (!v || !v.yellow || !/\?$/.test(v.value)) bad.push(k + ' filled: ' + JSON.stringify(v)); });
  if (yl(A.t) !== 3) bad.push('yellow=' + yl(A.t) + ' want 3');
  if (yl(B.t) !== 5 || (B.t[F('number')] && !B.t[F('number')].yellow)) bad.push('control (another sha) filled the block: yellow=' + yl(B.t) + ' number=' + JSON.stringify(B.t[F('number')]));
  ok(id, 'a register value does not reach the title block, reaches it for the wrong file, or an unstated field is filled', !bad.length,
    `number=${JSON.stringify(A.t[F('number')])} revision=${JSON.stringify(A.t[F('revision')])} status=${JSON.stringify(A.t[F('status')])} yellow=${yl(A.t)} control_yellow=${yl(B.t)} ${bad.join('; ')}`);
}

module.exports = { moveArm, dimTextArm, noteFitArm, registerArm };
