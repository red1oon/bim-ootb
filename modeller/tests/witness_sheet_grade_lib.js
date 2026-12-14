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

module.exports = { moveArm };
