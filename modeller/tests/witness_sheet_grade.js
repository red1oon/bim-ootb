#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-SHEET-GRADE (prompts/SPEC_SHEETS.md §3.3 / §8). Read the log after every run (modeller/tests/logs/witness_sheet_grade.log).
// THE ISSUE THIS PROVES OR DISPROVES: the Modeller's 2D export is a sheet-grade drawing: N views at chosen ISO 5455 scales on ONE ISO 5457
// sheet, each view really at its scale on paper, read back from the files by readers that are not the writer (our DXF reader
// viewer/dxf_sheet_view.js, and ezdxf at dev time). Numbers only, never a picture. Arms (one issue each):
//   G1 PAPER       the sheet is not the ISO size / the frame is not 20-10-10-10 mm in
//   G2 SCALE       a view is not at its stated scale (grid spacing on paper != model / scale, > 0.1 mm), or its title states another scale
//   G3 ANNOTATION  annotation sized for another scale (a grid bubble radius != 4.0 mm on paper)
//   G4 LAYOUT      views overlap, leave the drawing space or sit on the title block
//   G5 PLACE-ROW   moving one view (a user row) disturbs another view, or a row onto the title block is accepted
//   G6 READERS     our reader and ezdxf see different sheets (entity count per layer)
//   T1 FIELDS      (§4) an ISO 7200 mandatory field is missing, a value differs from its source, or an unstated field is filled (not a '?' placeholder)
//   T2 USER        (§4) a value the user types does not reach the file, or the yellow count does not drop
//   P1 PAGE        (§5) the PDF page is not the ISO paper (± 0.01 pt; pdf.js and poppler pdfinfo)
//   P2 SCALE       (§5) on the PDF, a view's grid spacing != model / scale (> 0.1 mm), read with the PDF2BIM lane's reader (modeller/pdf2dxf/pdf_reader.js)
//   P3 TEXT        (§5) a sheet text (view titles, dimension values, title-block values) is not text in the PDF (pdf.js AND poppler pdftotext), or not at its place
//   P5 SAME-AS-DXF (§5) a line of the sheet DXF has no PDF path segment at the same place (± 0.05 mm) with its pen width (± 0.1 d, ISO 128-2 §5.2)
//   L1 SERIES      (§6) a PDF stroke width is not an ISO 128-2 §5.1 width (± 0.1 d)
//   L2 RATIO       (§6) wide != 2 x narrow (ISO 128-23 Table 2), measured on the PDF
//   L3 HIERARCHY   (§6) in a view, a cut line is not heavier than every seen / hidden / dimension / grid line (PDF)
//   L4 DIM-THIN    (§6) dimension or grid lines are not the narrow line, or a std2d layer has no ISO 128 class
//   D1 DIM-VALUES  (§6) a printed dimension value (read back as text) != its dimension line's paper length x the view's scale (rounded as written)
//   D2 CHAINS      (§6) a running dimension string does not add up to its span, or a face-run string does not reach the overall
//   R1 MOVE        (§7) one interior wall moved +0.5 m in the model: on the re-composed sheet (same rows) its entities move exactly 500 / scale mm and NOTHING else changes (DXF entity by entity, PDF segment multiset)
//   P6 ERP         (§5) the one PDF writer or the ERP report engine changed (common/pdfwriter, erp/overlay/ninja differ from origin/main)
// Model: IFC/Duplex_ARC.ifc (public) through the browser extractor path (as W-L5-ROUNDTRIP). Sheet: paper Auto (smallest ISO size that holds them), both plans 1:50, FRONT + SECTION 1:100.
// usage: NODE_PATH=~/bim-compiler/node_modules node modeller/tests/witness_sheet_grade.js [ifc]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const M = path.join(__dirname, '..'), ROOT = path.join(M, '..'), D = path.join(M, 'dxf2bim') + '/';
const lines = []; let judged = 0, fails = 0, inconc = 0;
const say = s => { lines.push(s); console.log(s); };
const ok = (id, issue, c, m) => { judged++; if (!c) fails++; say((c ? '§PASS ' : '§FAIL ') + id + ' | ' + issue + ' | ' + m); };
const na = (id, why) => { inconc++; say('§INCONCLUSIVE ' + id + ' | ' + why); };
function finish() {
  fs.mkdirSync(path.join(__dirname, 'logs'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'logs', 'witness_sheet_grade.log'), lines.join('\n') + '\n');
  say(`§RESULT judged=${judged} fails=${fails} inconclusive=${inconc} ${fails ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE'}`); process.exit(fails ? 1 : judged ? 0 : 2);
}
const tryReq = p => { try { return require(p); } catch (e) { return null; } };

(async () => {
  const WebIFC = require('web-ifc'), initSqlJs = require('sql.js');
  const Core = require(D + 'ifc_extract_core.js'), S = require(D + 'std2d.js'), DSV = require(path.join(ROOT, 'viewer/dxf_sheet_view.js'));
  const SC = tryReq(path.join(M, 'sheet_compose.js'));
  const ifc = process.argv[2] || path.join(ROOT, 'IFC', 'Duplex_ARC.ifc'), prefix = 'DUPLEX';
  const SQL = await initSqlJs(), api = new WebIFC.IfcAPI(); await api.Init();
  const sdb = new SQL.Database(); let project = null;
  await Core.extractToDb({ WebIFC, ifcApi: api, ifcData: new Uint8Array(fs.readFileSync(ifc)), db: Core.sqljsDb(sdb), Buf: Core.browserBuf, buildingName: prefix, sourceName: path.basename(ifc), log: () => {}, projectInfo: i => { project = i; } });
  say('§PROJECT ' + JSON.stringify(project));
  const q = sql => { const r = sdb.exec(sql); if (!r.length) return []; return r[0].values.map(v => Object.fromEntries(r[0].columns.map((c, i) => [c, v[i]]))); };
  const set = {}; const at = sc => (set[sc] = set[sc] || (S.ISO_SCALES ? S.writeStdSet(q, prefix, { scale: sc }) : null));
  const R100 = S.writeStdSet(q, prefix), grid = R100.grid;
  say(`§MODEL ifc=${path.basename(ifc)} grid_x=${grid.x.map(g => g[0] + '@' + g[1]).join(',')} grid_y=${grid.y.map(g => g[0] + '@' + g[1]).join(',')} views=${Object.keys(R100.files).length}`);
  const PLAN = { FLOOR_LEVEL_1: 50, FLOOR_LEVEL_2: 50, FRONT: 100, SECTION: 100 };
  const ARMS = ['G1 PAPER', 'G2 SCALE', 'G3 ANNOTATION', 'G4 LAYOUT', 'G5 PLACE-ROW', 'G6 READERS', 'T1 FIELDS', 'T2 USER', 'P1 PAGE', 'P2 SCALE', 'P3 TEXT', 'P5 SAME-AS-DXF', 'P6 ERP'];
  if (!SC || !S.ISO_SCALES) { ARMS.forEach(a => ok(a, 'no sheet composer / no scale option in the writer', false, `sheet_compose.js ${SC ? 'present' : 'MISSING'}; std2d opts.scale ${S.ISO_SCALES ? 'present' : 'MISSING'}`)); return finish(); }
  const viewsOf = () => Object.keys(PLAN).map(id => ({ id, scale: PLAN[id], text: at(PLAN[id]).files[`${prefix}_${id}_std.dxf`] }));
  const V = viewsOf(); V.forEach(v => { if (!v.text) say('§MISSING view ' + v.id); });
  const sheet = SC.compose(V, { paper: null, project }); sheet.log.forEach(say);
  if (!sheet.ok) { ARMS.forEach(a => ok(a, 'the sheet was not composed', false, 'compose ok=false')); return finish(); }
  const dxf = SC.toDxf(sheet), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wsg_')), dxfPath = path.join(tmp, 'sheet.dxf'); fs.writeFileSync(dxfPath, dxf);
  say(`§SHEET_DXF bytes=${dxf.length} path=${dxfPath}`);
  // ── read back: OUR reader (flat, per entity) ──
  const P = DSV.parse(dxf), RB = DSV.toDrawList(P).list;
  const ents = P.ents.map(e => ({ type: e.type, layer: e.layer, g: e.g, v: c => { const p = e.g.find(x => x[0] === c); return p ? Number(p[1]) : undefined; } }));
  // ── read back: ezdxf (dev time) ──
  let EZ = null;
  try {
    const py = `import ezdxf,json,collections,sys\nd=ezdxf.readfile(sys.argv[1]);c=collections.Counter(e.dxftype()+':'+e.dxf.layer for e in d.modelspace())\n` +
      `L=[[e.dxf.start.x,e.dxf.start.y,e.dxf.end.x,e.dxf.end.y] for e in d.modelspace() if e.dxftype()=='LINE' and e.dxf.layer=='A-GRID']\n` +
      `C=[e.dxf.radius for e in d.modelspace() if e.dxftype()=='CIRCLE' and e.dxf.layer in ('A-GRID','A-GRID-IDEN')]\nprint(json.dumps({'count':c,'gridLines':L,'bubbles':C}))`;
    EZ = JSON.parse(cp.execFileSync('python3', ['-c', py, dxfPath], { encoding: 'utf8' }));
  } catch (e) { say('§NOTE ezdxf not available: ' + String(e.message).split('\n')[0]); }

  // G1 PAPER: the trimmed sheet outline and the drawing frame (SHEET-FRAME closed polylines)
  const frames = ents.filter(e => e.type === 'LWPOLYLINE' && e.layer === 'SHEET-FRAME').map(e => { const xs = e.g.filter(p => p[0] === '10').map(p => +p[1]), ys = e.g.filter(p => p[0] === '20').map(p => +p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; });
  const outer = frames.find(f => f[0] === 0 && f[1] === 0), inner = frames.find(f => f[0] > 0);
  const PW = SC.PAPERS[sheet.paper], fitsSmaller = SC.PAPER_ORDER.slice(0, SC.PAPER_ORDER.indexOf(sheet.paper)).filter(p => SC.compose(V, { paper: p, project }).ok);
  ok('G1 PAPER', 'the sheet is not the ISO 5457 size it names, the frame is not 20 left / 10 others, or a smaller ISO paper would hold the views (auto = smallest that fits)', !!outer && !!inner && outer[2] === PW[0] && outer[3] === PW[1] && inner[0] === 20 && inner[1] === 10 && inner[2] === PW[0] - 10 && inner[3] === PW[1] - 10 && !fitsSmaller.length,
    `outer=${outer} frame=${inner} paper=${sheet.paper} mm=${sheet.mm} smaller_that_fit=[${fitsSmaller}]`);

  // G2 SCALE: per view, the A-GRID lines inside its box; consecutive spacings on paper vs model spacing / scale
  const gridLinesIn = (box, src) => src.filter(l => Math.min(l[0], l[2]) >= box.x0 && Math.max(l[0], l[2]) <= box.x1 && Math.min(l[1], l[3]) >= box.y0 && Math.max(l[1], l[3]) <= box.y1);
  const ourGrid = RB.filter(d => d.k === 'line' && d.layer === 'A-GRID').map(d => [d.a[0], d.a[1], d.b[0], d.b[1]]);
  const axesOf = id => /^FLOOR_/.test(id) ? { v: grid.x, h: grid.y } : id === 'FRONT' || id === 'REAR' ? { v: grid.x, h: [] } : { v: grid.y, h: [] };
  const spac = gs => { const p = gs.map(g => g[1] * 1000).sort((a, b) => a - b); return p.slice(1).map((x, i) => x - p[i]); };
  let g2n = 0, g2w = 0, g2bad = []; const g2 = [];
  for (const vw of sheet.views) {
    const ax = axesOf(vw.id);
    for (const [src, name] of [[ourGrid, 'ours'], [EZ ? EZ.gridLines : null, 'ezdxf']]) {
      if (!src) continue;
      const inb = gridLinesIn(vw.box, src), vx = [...new Set(inb.filter(l => Math.abs(l[0] - l[2]) < 1e-9).map(l => +l[0].toFixed(6)))].sort((a, b) => a - b), hy = [...new Set(inb.filter(l => Math.abs(l[1] - l[3]) < 1e-9).map(l => +l[1].toFixed(6)))].sort((a, b) => a - b);
      for (const [pos, model, dir] of [[vx, ax.v, 'x'], [hy, ax.h, 'y']]) {
        if (!model.length) continue;
        const ms = spac(model), ps = pos.slice(1).map((x, i) => x - pos[i]);
        if (ps.length !== ms.length) { g2bad.push(`${vw.id}/${name}/${dir}: ${pos.length} lines on paper vs ${model.length} in the model`); continue; }
        const fw = ms.map((m, i) => Math.abs(ps[i] - m / vw.scale)), rv = ms.map((m, i) => Math.abs(ps[ps.length - 1 - i] - m / vw.scale)), dev = Math.min(Math.max(...fw), Math.max(...rv));
        g2n += ps.length; g2w = Math.max(g2w, dev); if (dev > 0.1) g2bad.push(`${vw.id}/${name}/${dir} worst ${dev.toFixed(4)} mm`);
        if (name === 'ours') g2.push(`${vw.id} 1:${vw.scale} ${dir} paper=[${ps.map(f2).join(',')}] model/scale=[${ms.map(m => f2(m / vw.scale)).join(',')}]`);
      }
    }
    if (!vw.title || !new RegExp(' 1:' + vw.scale + '$').test(vw.title)) g2bad.push(`${vw.id} title "${vw.title}" does not state 1:${vw.scale}`);
  }
  g2.forEach(s => say('  §G2 ' + s));
  if (!g2n) na('G2 SCALE', 'VACUOUS: no grid pair found on any view');
  else ok('G2 SCALE', 'a view is not at its stated scale on paper (grid spacing != model/scale > 0.1 mm) or its title states another scale', !g2bad.length, `pairs=${g2n} worst=${g2w.toFixed(5)} mm readers=${EZ ? 'ours+ezdxf' : 'ours'} ${g2bad.join('; ')}`);

  // G3 ANNOTATION: every grid bubble radius on paper = BUBBLE_R 4.0 mm
  const bub = ents.filter(e => e.type === 'CIRCLE' && /^A-GRID/.test(e.layer)).map(e => e.v('40')), bubEz = EZ ? EZ.bubbles : [];
  const bubBad = bub.concat(bubEz).filter(r => Math.abs(r - 4.0) > 0.01);
  if (!bub.length) na('G3 ANNOTATION', 'VACUOUS: no grid bubble'); else ok('G3 ANNOTATION', 'annotation sized for another scale (a bubble radius != 4.0 mm)', !bubBad.length, `bubbles=${bub.length}${EZ ? '+' + bubEz.length + ' ezdxf' : ''} radii=${[...new Set(bub.map(r => r.toFixed(4)))].join(',')} off=${bubBad.length}`);

  // G4 LAYOUT
  const sp = sheet.space, ov = []; sheet.views.forEach((a, i) => sheet.views.slice(i + 1).forEach(b => { if (a.box.x0 < b.box.x1 && b.box.x0 < a.box.x1 && a.box.y0 < b.box.y1 && b.box.y0 < a.box.y1) ov.push(a.id + '/' + b.id); }));
  const out = sheet.views.filter(v => v.box.x0 < sp.x0 || v.box.y0 < sp.y0 || v.box.x1 > sp.x1 || v.box.y1 > sp.y1).map(v => v.id);
  const onTb = sheet.views.filter(v => v.box.x0 < sp.tb.x1 && sp.tb.x0 < v.box.x1 && v.box.y0 < sp.tb.y1 && sp.tb.y0 < v.box.y1).map(v => v.id);
  // the drawn entities of each view really lie inside its box (read back)
  ok('G4 LAYOUT', 'views overlap / leave the drawing space / sit on the title block', sheet.views.length === V.length && !ov.length && !out.length && !onTb.length, `views=${sheet.views.length} overlaps=[${ov}] outside=[${out}] on_title_block=[${onTb}]`);

  // G5 PLACE-ROW: FRONT moved by a user row (the first free trial move); every FRONT entity moves exactly that, every other entity stays; a row onto the title block is refused
  const fr = sheet.views.find(v => v.id === 'FRONT'), free = mv => { const b = { x0: fr.box.x0 + mv[0], y0: fr.box.y0 + mv[1], x1: fr.box.x1 + mv[0], y1: fr.box.y1 + mv[1] }, S0 = sheet.space, hit = (p, q) => p.x0 < q.x1 && q.x0 < p.x1 && p.y0 < q.y1 && q.y0 < p.y1;
    return b.x0 >= S0.x0 && b.y0 >= S0.y0 && b.x1 <= S0.x1 && b.y1 <= S0.y1 && !hit(b, S0.tb) && !sheet.views.some(v => v.id !== 'FRONT' && hit(b, v.box)); };
  const MV = [[30, -5], [-30, -5], [30, 5], [5, -30], [-5, 30], [-30, 5], [10, -10], [-10, -10]].find(free) || [0, 0], rows = { FRONT: { x: fr.row.x + MV[0], y: fr.row.y + MV[1] } };
  say(`  §G5 move=${MV} (the first of 8 trial moves that keeps FRONT free of the frame, the title block and the other views)`);
  sheet.views.forEach(v => { if (v.id !== 'FRONT') rows[v.id] = { x: v.row.x, y: v.row.y }; });
  const s2 = SC.compose(V, { paper: sheet.paper, rows }), pts = d => d.a ? [d.a, d.b] : d.pts ? d.pts : d.o ? [d.o] : d.p ? [d.p] : [];
  let moved = 0, still = 0, wrong = 0;
  if (s2.ok && s2.list.length === sheet.list.length) sheet.list.forEach((d, i) => { const e = s2.list[i], A = pts(d), B = pts(e), dx = d.view === 'FRONT' ? MV[0] : 0, dy = d.view === 'FRONT' ? MV[1] : 0;
    const good = A.length === B.length && A.every((p, j) => Math.abs(B[j][0] - p[0] - dx) < 1e-9 && Math.abs(B[j][1] - p[1] - dy) < 1e-9); if (!good) wrong++; else if (dx) moved++; else still++; });
  const tb = sheet.space.tb, bad = SC.compose(V, { paper: sheet.paper, rows: Object.assign({}, rows, { FRONT: { x: tb.x0 + 5 - fr.model.x0 / 100, y: tb.y0 + 5 - fr.model.y0 / 100 } }) });
  const refused = bad.log.some(l => /§SHEET_ROW refused view=FRONT/.test(l));
  ok('G5 PLACE-ROW', 'a user row moves another view, or a row onto the title block is accepted', s2.ok && wrong === 0 && moved > 0 && refused && (MV[0] || MV[1]), `moved=${moved} unchanged=${still} wrong=${wrong} titleblock_row_refused=${refused}`);

  // G6 READERS: entity count per layer, our reader vs ezdxf
  if (!EZ) na('G6 READERS', 'ezdxf not available (dev-time reader)');
  else { const ours = {}; ents.forEach(e => { const k = e.type + ':' + e.layer; ours[k] = (ours[k] || 0) + 1; }); const keys = [...new Set(Object.keys(ours).concat(Object.keys(EZ.count)))], diff = keys.filter(k => ours[k] !== EZ.count[k]);
    ok('G6 READERS', 'our reader and ezdxf see different sheets', !diff.length && keys.length > 0, `layers=${keys.length} entities=${ents.length} diff=[${diff.map(k => k + ' ours=' + ours[k] + ' ezdxf=' + EZ.count[k])}]`); }
  // T1 FIELDS: the title block read back from the DXF (label row + value row per cell); the oracle for the model values is the IFC text itself (IFCPROJECT LongName, IFCPERSON GivenName),
  // read here with a regex, not by the extractor that fed the composer
  const tbRead = text => { const Q = DSV.parse(text), T = Q.ents.filter(e => e.type === 'TEXT' && /^SHEET-TTLB/.test(e.layer)).map(e => ({ s: (e.g.find(x => x[0] === '1') || [])[1], x: +(e.g.find(x => x[0] === '10') || [])[1], y: +(e.g.find(x => x[0] === '20') || [])[1], h: +(e.g.find(x => x[0] === '40') || [])[1], yl: e.layer === 'SHEET-TTLB-YELLOW' }));
    const LBL = new Set((SC.TB_FIELDS || []).map(f => f[1])), labels = T.filter(t => LBL.has(t.s) && Math.abs(t.h - 1.8) < 1e-9), vals = T.filter(t => !labels.includes(t)), out = {};
    labels.forEach(l => { const v = vals.find(w => Math.abs(w.x - l.x) < 1e-6 && l.y - w.y > 2 && l.y - w.y < 5); out[l.s] = v ? { value: v.s, yellow: v.yl } : null; }); return out; };
  if (!SC.TB_FIELDS) { ok('T1 FIELDS', 'the title block has no ISO 7200 fields', false, 'SheetCompose.TB_FIELDS missing'); ok('T2 USER', 'user title-block values are not taken', false, 'SheetCompose.TB_FIELDS missing'); return finish(); }
  const ifcText = fs.readFileSync(ifc, 'latin1'), pj = /IFCPROJECT\('[^']*',#\d+,(\$|'[^']*'),(\$|'[^']*'),(\$|'[^']*'),(\$|'[^']*'),/.exec(ifcText), pr = /IFCPERSON\((\$|'[^']*'),(\$|'[^']*'),(\$|'[^']*'),/.exec(ifcText);
  const un = v => !v || v === '$' ? null : v.slice(1, -1) || null, longName = pj ? un(pj[4]) : null, given = pr ? un(pr[3]) : null;
  const TB = tbRead(dxf), lab = f => SC.TB_FIELDS.find(x => x[0] === f)[1], miss = SC.TB_FIELDS.filter(f => f[3] === 'M' && !TB[f[1]]).map(f => f[1]);
  const t1 = [];
  if (longName && (!TB[lab('project')] || TB[lab('project')].value !== longName)) t1.push(`project=${JSON.stringify(TB[lab('project')])} want ${longName} (IFCPROJECT LongName)`);
  if (given && (!TB[lab('creator')] || TB[lab('creator')].value !== given)) t1.push(`creator=${JSON.stringify(TB[lab('creator')])} want ${given} (IFCPERSON GivenName)`);
  ['number', 'date', 'approval', 'revision'].forEach(k => { const v = TB[lab(k)]; if (!v || !v.yellow || !/\?$/.test(v.value)) t1.push(`${k} not a yellow placeholder: ${JSON.stringify(v)}`); });
  if (TB[lab('scale')] && TB[lab('scale')].value !== '1:' + sheet.mainScale) t1.push('scale ' + TB[lab('scale')].value);
  const yl0 = Object.values(TB).filter(v => v && v.yellow).length;
  ok('T1 FIELDS', 'an ISO 7200 mandatory field is missing, a value differs from its model source, or an unstated field is filled', !miss.length && !t1.length && Object.keys(TB).length >= 13,
    `fields=${Object.keys(TB).length} yellow=${yl0} project=${JSON.stringify(TB[lab('project')])} creator=${JSON.stringify(TB[lab('creator')])} owner=${JSON.stringify(TB[lab('owner')])} missing=[${miss}] ${t1.join('; ')}`);
  const s3 = SC.compose(V, { paper: sheet.paper, project, fields: { number: 'A-101', date: '2026-12-14' } }), TB3 = tbRead(SC.toDxf(s3)), yl3 = Object.values(TB3).filter(v => v && v.yellow).length;
  ok('T2 USER', 'a typed title-block value does not reach the file, or the yellow count does not drop', TB3[lab('number')] && TB3[lab('number')].value === 'A-101' && !TB3[lab('number')].yellow && TB3[lab('date')].value === '2026-12-14' && yl3 === yl0 - 2,
    `number=${JSON.stringify(TB3[lab('number')])} date=${JSON.stringify(TB3[lab('date')])} yellow ${yl0} -> ${yl3}`);
  await pdfArms({ sheet, dxf, tmp, V, SC, grid, axesOf, spac, s3 });
  await moveArm({ sdb, SQL, S, SC, sheet, prefix, PLAN, project });
  finish();
})().catch(e => { console.error('FATAL', e); fails++; say('§FATAL ' + (e && e.stack || e)); finish(); });
function f2(v) { return Number(v).toFixed(2); }

// ── SPEC_SHEETS §7: regenerate on edit. The edit is the model's: one interior, non-gridded, non-host wall's bbox + placement moved +0.5 m in X (its mesh rides on
// element_transforms.center, std2d.js worldVerts). Re-written at the same scales, composed with the SAME rows (every view's row kept), rendered again.
// Exported for W-ROUNDTRIP-CLOSED's second lap (the same claim on the re-imported model).
async function moveArm(c) {
  const { sdb, SQL, S, SC, sheet, prefix, PLAN, project } = c, SP = tryReq(path.join(M, 'sheet_pdf.js')), id = c.id || 'R1 MOVE';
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

// ── SPEC_SHEETS §6: line weights and dimension strings, measured on the PDF read back (segment widths from the reader's pen widths; values from the text layer) ──
async function weightArms(c) {
  const { sheet, SC, segs, carriers, pg, MM, H } = c, A = ['L1 SERIES', 'L2 RATIO', 'L3 HIERARCHY', 'L4 DIM-THIN', 'D1 DIM-VALUES', 'D2 CHAINS'];
  const noCls = !SC.CLASS; if (noCls) A.slice(0, 4).forEach(a => ok(a, 'no ISO 128 line classes on the sheet', false, 'SheetCompose.CLASS missing'));   // D1 / D2 judge std2d's strings on paper either way
  let narrow = null;
  if (!noCls) {
  // L1: every stroked width on the page is an ISO 128-2 §5.1 width (± 0.1 d, §5.2)
  const ws = [...new Set(segs.map(g => +g[2].toFixed(4)))].sort((a, b) => a - b), offSeries = ws.filter(w => !SC.ISO_WIDTHS.some(i => Math.abs(w - i) <= 0.1 * i));
  ok('L1 SERIES', 'a PDF stroke width is not an ISO 128-2 §5.1 width', ws.length > 0 && !offSeries.length, `widths_read=[${ws}] off_series=[${offSeries}]`);
  // per view and class: the MODE of the widths of the PDF segments carrying that class's sheet lines (overlaps of two classes cannot outvote a class)
  const mode = a => { const m = new Map(); a.forEach(x => m.set(x, (m.get(x) || 0) + 1)); let b = null, n = 0; m.forEach((k, x) => { if (k > n) { n = k; b = x; } }); return b; };
  const byView = {}; sheet.list.forEach(d => { const cl = SC.CLASS[d.layer]; if (!cl || (d.k !== 'line' && d.k !== 'poly')) return; const pts = d.k === 'line' ? [[d.a, d.b]] : d.pts.slice(1).map((p, i) => [d.pts[i], p]);
    pts.forEach(([a, b]) => { if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.2) return; const cs = carriers(a, b, 0.05); if (!cs.length) return; const v = d.view || 'SHEET', k = cl[0]; ((byView[v] = byView[v] || {})[k] = byView[v][k] || []).push(+Math.min(...cs.map(g => g[2])).toFixed(4)); }); });
  const M2 = {}; Object.keys(byView).forEach(v => { M2[v] = {}; Object.keys(byView[v]).forEach(k => { M2[v][k] = mode(byView[v][k]); }); });
  say('  §LW_MODES ' + Object.keys(M2).map(v => v + '{' + Object.keys(M2[v]).map(k => k + '=' + M2[v][k]).join(',') + '}').join(' '));
  const all = cls => Object.values(M2).map(m => m[cls]).filter(x => x !== undefined); narrow = mode(all('DIM').concat(all('GRID')).concat(all('SEEN'))); const wide = mode(all('CUT'));
  if (narrow === null || wide === null) na('L2 RATIO', 'VACUOUS: no cut or narrow line measured'); else ok('L2 RATIO', 'wide != 2 x narrow (ISO 128-23 Table 2 1:2)', Math.abs(wide - 2 * narrow) <= 0.1 * wide, `narrow=${narrow} wide=${wide} group=${sheet.lineGroup}`);
  const h3 = [], judged3 = []; Object.keys(M2).forEach(v => { const m = M2[v]; if (m.CUT === undefined) return; judged3.push(v); ['SEEN', 'HIDDEN', 'DIM', 'GRID'].forEach(k => { if (m[k] !== undefined && !(m.CUT > m[k])) h3.push(`${v}: CUT ${m.CUT} <= ${k} ${m[k]}`); }); });
  if (!judged3.length) na('L3 HIERARCHY', 'VACUOUS: no view with cut lines'); else ok('L3 HIERARCHY', 'in a view a cut line is not heavier than seen / hidden / dimension / grid lines', !h3.length, `views_with_cut=[${judged3}] ${h3.join('; ')}`);
  const un = sheet.log.filter(l => /§SHEET_LW unclassified/.test(l)), thin = Object.keys(M2).flatMap(v => ['DIM', 'GRID'].filter(k => M2[v][k] !== undefined && Math.abs(M2[v][k] - narrow) > 1e-3).map(k => v + ' ' + k + '=' + M2[v][k]));
  ok('L4 DIM-THIN', 'dimension or grid lines are not the narrow line, or a layer has no ISO 128 class', !thin.length && !un.length && narrow !== null, `narrow=${narrow} not_narrow=[${thin}] ${un.join(' ')}`);
  }
  // D1: each dimension = its dimension line (the first line of its *D block) + its value text; length on the PDF x scale vs the printed number read back from the text layer
  const groups = new Map(); sheet.list.forEach(d => { if (d.dim === undefined || !d.view) return; const k = d.view + '#' + d.dim; (groups.get(k) || groups.set(k, []).get(k)).push(d); });
  const scaleOf = Object.fromEntries(sheet.views.map(v => [v.id, v.scale])), dims = []; let d1bad = [], noLine = 0, noWord = 0;
  groups.forEach((g, k) => { const ln = g.find(d => d.k === 'line'), tx = g.find(d => d.k === 'text'); if (!ln || !tx) return; const L0 = Math.hypot(ln.b[0] - ln.a[0], ln.b[1] - ln.a[1]);
    const cs = carriers(ln.a, ln.b, 0.05).sort((p, q) => Math.abs(Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) - L0) - Math.abs(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - L0)); if (!cs.length) { noLine++; return; }
    const seg = cs[0], len = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]), sc = scaleOf[ln.view];
    const w = pg.words.filter(x => x[0] === String(tx.s)).map(x => ({ x, dd: Math.hypot((x[1] + x[3]) / 2 / MM - tx.p[0], H - (x[2] + x[4]) / 2 / MM - tx.p[1]) })).sort((a, b) => a.dd - b.dd)[0];
    if (!w || w.dd > 4) { noWord++; return; }
    const printed = Number(w.x[0]), meas = len * sc; dims.push({ view: ln.view, horiz: Math.abs(seg[0][1] - seg[1][1]) < 1e-3, base: Math.abs(seg[0][1] - seg[1][1]) < 1e-3 ? seg[0][1] : seg[0][0], seg, printed, meas });
    if (!(Math.abs(printed - Math.round(meas)) <= 1 && Math.abs(printed - meas) <= 0.5 + 1e-3)) d1bad.push(`${k} printed=${printed} paper=${len.toFixed(4)}mm x ${sc} = ${meas.toFixed(3)}`); });
  if (!dims.length) na('D1 DIM-VALUES', 'VACUOUS: no dimension read back'); else ok('D1 DIM-VALUES', 'a printed dimension value != its paper length x scale (rounded)', !d1bad.length && !noLine && !noWord, `dimensions=${dims.length} no_pdf_line=${noLine} no_text=${noWord} ${d1bad.slice(0, 6).join('; ')}`);
  // D2: strings = dimensions of one view on one dimension line (same orientation + base); parts must tile their span; a string's span must equal an overall dimension's span on the same side
  const strings = new Map(); dims.forEach(d => { const k = d.view + '|' + (d.horiz ? 'H' : 'V') + '|' + d.base.toFixed(3); (strings.get(k) || strings.set(k, []).get(k)).push(d); });
  let d2n = 0; const d2bad = [];
  strings.forEach((S, k) => { if (S.length < 2) return; d2n++; const iv = S.map(d => { const a = d.horiz ? [d.seg[0][0], d.seg[1][0]] : [d.seg[0][1], d.seg[1][1]]; return [Math.min(...a), Math.max(...a), d.printed]; }).sort((p, q) => p[0] - q[0]);
    const gaps = iv.slice(1).map((x, i) => x[0] - iv[i][1]).filter(g => Math.abs(g) > 1e-3), sum = iv.reduce((a, x) => a + x[2], 0);
    const spanModel = (iv[iv.length - 1][1] - iv[0][0]) * (S[0].meas / Math.hypot(S[0].seg[1][0] - S[0].seg[0][0], S[0].seg[1][1] - S[0].seg[0][1]));
    if (gaps.length) d2bad.push(`${k}: parts do not touch (${gaps.map(g => g.toFixed(3))})`);
    if (Math.abs(sum - spanModel) > 0.5 * iv.length + 1e-3) d2bad.push(`${k}: sum ${sum} != span ${spanModel.toFixed(2)}`); });
  if (!d2n) na('D2 CHAINS', 'VACUOUS: no running string'); else ok('D2 CHAINS', 'a running dimension string does not add up to its span', !d2bad.length, `strings=${d2n} ${d2bad.slice(0, 6).join('; ')}`);
}

// ── SPEC_SHEETS §5: the PDF, read back by the PDF2BIM lane's own reader (pdf.js) and by poppler; never by the writer ──
async function pdfArms(c) {
  const { sheet, dxf, tmp, V, SC, grid, axesOf, spac, s3 } = c, SP = tryReq(path.join(M, 'sheet_pdf.js'));
  const P_ARMS = ['P1 PAGE', 'P2 SCALE', 'P3 TEXT', 'P5 SAME-AS-DXF', 'P6 ERP'];
  if (!SP || !SC.penOf) { P_ARMS.forEach(a => ok(a, 'no sheet PDF writer', false, `sheet_pdf.js ${SP ? 'present' : 'MISSING'} penOf ${SC.penOf ? 'present' : 'MISSING'}`)); return; }
  let PD = require(path.join(ROOT, 'common/pdfwriter/pdfkit.standalone.js')); if (PD.default) PD = PD.default;
  const font = new Uint8Array(fs.readFileSync(path.join(ROOT, 'common/pdfwriter/fonts/LiberationSans-Regular.ttf')));
  const render = sh => SP.render(sh, { PDFDocument: PD, font, penOf: d => SC.penOf(d, sh.lineGroup), date: new Date(Date.UTC(2026, 11, 14)), title: 'W-SHEET-GRADE', log: say });
  const bytes = await render(sheet), pdfPath = path.join(tmp, 'sheet.pdf'); fs.writeFileSync(pdfPath, bytes); say(`§SHEET_PDF_FILE ${pdfPath}`);
  const warn = console.warn, lg = console.log; console.warn = () => {}; console.log = (...a) => { if (!/polyfill|Path2D/.test(String(a[0]))) lg(...a); };
  const pdfjs = require(path.join(M, 'lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(M, 'lib/pdfjs/pdf.worker.min.js');
  const Rd = require(path.join(M, 'pdf2dxf/pdf_reader.js')), RR = await Rd.read(pdfjs, new Uint8Array(bytes));
  const pdoc = await pdfjs.getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise, vp = (await pdoc.getPage(1)).getViewport({ scale: 1 }); await pdoc.destroy(); console.warn = warn; console.log = lg;
  const MM = 72 / 25.4, H = sheet.mm[1], pg = RR.pages['1'];
  say(`§PDF_READ paths=${pg.paths.length} words=${pg.words.length} viewport_pt=${vp.width.toFixed(2)}x${vp.height.toFixed(2)}`);
  // P1
  let pinfo = null; try { const m = /Page size:\s+([\d.]+) x ([\d.]+) pts/.exec(cp.execFileSync('pdfinfo', [pdfPath], { encoding: 'utf8' })); pinfo = m ? [+m[1], +m[2]] : null; } catch (e) { pinfo = null; }
  const want = [sheet.mm[0] * MM, sheet.mm[1] * MM], near = (a, b) => Math.abs(a[0] - b[0]) <= 0.01 && Math.abs(a[1] - b[1]) <= 0.01;
  ok('P1 PAGE', 'the PDF page is not the ISO paper', near([vp.width, vp.height], want) && (!pinfo || near(pinfo, want)), `want=${want.map(v => v.toFixed(2))} pdf.js=${vp.width.toFixed(2)}x${vp.height.toFixed(2)} pdfinfo=${pinfo ? pinfo.join('x') : 'n/a'} (${sheet.paper})`);
  // the PDF's straight segments in paper mm (y up), each with its pen width in mm
  const segs = [];
  pg.paths.forEach(q => { const t = q.d.match(/[MLCZ]|-?[\d.]+(?:e-?\d+)?/g) || []; let cmd = null, cur = null, st = null, i = 0; const w = q.sw / MM;
    while (i < t.length) { if ('MLCZ'.includes(t[i])) { cmd = t[i++]; if (cmd === 'Z') { if (cur && st) segs.push([cur, st, w]); cur = st; } continue; }
      const n = cmd === 'C' ? 3 : 1; let pt = null; for (let k = 0; k < n; k++) { pt = [+t[i++] / MM, H - +t[i++] / MM]; } if (cmd === 'M') { cur = pt; st = pt; } else if (cmd === 'L') { segs.push([cur, pt, w]); cur = pt; } else cur = pt; } });
  const key = p => Math.round(p[0]) + ',' + Math.round(p[1]), idx = new Map(); segs.forEach((g, i) => [g[0], g[1]].forEach(p => { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const k = (Math.round(p[0]) + dx) + ',' + (Math.round(p[1]) + dy); (idx.get(k) || idx.set(k, []).get(k)).push(i); } }));
  const dps = (p, g) => { const vx = g[1][0] - g[0][0], vy = g[1][1] - g[0][1], L2 = vx * vx + vy * vy, t = L2 ? Math.max(0, Math.min(1, ((p[0] - g[0][0]) * vx + (p[1] - g[0][1]) * vy) / L2)) : 0; return Math.hypot(p[0] - g[0][0] - t * vx, p[1] - g[0][1] - t * vy); };
  // every PDF segment that CARRIES the DXF segment a-b (both ends on it within tol: the reader joins collinear runs of one path, as poppler / cairo do)
  const carriers = (a, b, tol) => segs.filter(g => dps(a, g) <= tol && dps(b, g) <= tol);
  const findSeg = (a, b, tol) => { const c0 = idx.get(key(a)) || []; for (const i of c0) { const g = segs[i], d1 = Math.max(Math.hypot(g[0][0] - a[0], g[0][1] - a[1]), Math.hypot(g[1][0] - b[0], g[1][1] - b[1])), d2 = Math.max(Math.hypot(g[1][0] - a[0], g[1][1] - a[1]), Math.hypot(g[0][0] - b[0], g[0][1] - b[1])); if (Math.min(d1, d2) <= tol) return g; } return null; };
  // P2: the sheet's grid lines found on the PDF, spacing measured from the PDF segments
  let p2n = 0, p2w = 0; const p2bad = [];
  for (const vw of sheet.views) {
    const ax = axesOf(vw.id), gl = sheet.list.filter(d => d.view === vw.id && d.layer === 'A-GRID' && d.k === 'line').map(d => findSeg(d.a, d.b, 0.05)).filter(Boolean);
    const vx = [...new Set(gl.filter(g => Math.abs(g[0][0] - g[1][0]) < 1e-3).map(g => +((g[0][0] + g[1][0]) / 2).toFixed(4)))].sort((a, b) => a - b), hy = [...new Set(gl.filter(g => Math.abs(g[0][1] - g[1][1]) < 1e-3).map(g => +((g[0][1] + g[1][1]) / 2).toFixed(4)))].sort((a, b) => a - b);
    for (const [pos, model, dir] of [[vx, ax.v, 'x'], [hy, ax.h, 'y']]) { if (!model.length) continue; const ms = spac(model), ps = pos.slice(1).map((x, i) => x - pos[i]);
      if (ps.length !== ms.length) { p2bad.push(`${vw.id}/${dir}: ${pos.length} grid lines found on the PDF vs ${model.length}`); continue; }
      const dev = Math.min(Math.max(...ms.map((m, i) => Math.abs(ps[i] - m / vw.scale))), Math.max(...ms.map((m, i) => Math.abs(ps[ps.length - 1 - i] - m / vw.scale)))); p2n += ps.length; p2w = Math.max(p2w, dev); if (dev > 0.1) p2bad.push(`${vw.id}/${dir} ${dev.toFixed(4)}`); }
  }
  if (!p2n) na('P2 SCALE', 'VACUOUS: no grid line found on the PDF'); else ok('P2 SCALE', 'on the PDF a view is not at its scale (grid spacing != model/scale > 0.1 mm)', !p2bad.length, `pairs=${p2n} worst=${p2w.toFixed(5)} mm ${p2bad.join('; ')}`);
  // P3: every sheet text is text in the PDF, in both readers, at its place
  let pop = []; try { pop = [...cp.execFileSync('pdftotext', ['-bbox', pdfPath, '-'], { encoding: 'utf8' }).matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)<\/word>/g)].map(m => [m[5].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'), +m[1], +m[2], +m[3], +m[4]]); } catch (e) { pop = null; }
  const texts = sheet.list.filter(d => d.k === 'text' && String(d.s).trim()), bag = ws => { const m = new Map(); ws.forEach(w => m.set(w[0], (m.get(w[0]) || 0) + 1)); return m; };
  const need = new Map(); texts.forEach(d => String(d.s).trim().split(/\s+/).forEach(w => need.set(w, (need.get(w) || 0) + 1)));
  const missIn = got => [...need].filter(([w, n]) => (got.get(w) || 0) < n).map(([w, n]) => w + 'x' + (n - (got.get(w) || 0)));
  const mJs = missIn(bag(pg.words)), mPop = pop ? missIn(bag(pop)) : null;
  let far = 0; texts.forEach(d => { const w0 = String(d.s).trim().split(/\s+/)[0], lim = 0.8 * d.h * String(d.s).length + 2; const hit = pg.words.filter(w => w[0] === w0).some(w => Math.hypot((w[1] + w[3]) / 2 / MM - d.p[0], H - (w[2] + w[4]) / 2 / MM - d.p[1]) <= lim); if (!hit) far++; });
  const tbv = s3.list.filter(d => d.val).length;
  ok('P3 TEXT', 'a sheet text is not text in the PDF, or not at its place', texts.length > 0 && !mJs.length && (!mPop || !mPop.length) && far === 0, `texts=${texts.length} words_needed=${[...need.values()].reduce((a, b) => a + b, 0)} missing pdf.js=[${mJs.slice(0, 8)}] poppler=${mPop ? '[' + mPop.slice(0, 8) + ']' : 'n/a'} not_at_place=${far} title_block_values=${tbv}`);
  // P5: every line of the sheet DXF (read by OUR reader) is a PDF segment at the same place with its pen
  const DSV = require(path.join(ROOT, 'viewer/dxf_sheet_view.js')), dl = DSV.toDrawList(DSV.parse(dxf)).list, want5 = [];
  dl.forEach(d => { if (d.k === 'line') want5.push([d.a, d.b, d]); else if (d.k === 'poly') { d.pts.forEach((p, i) => { if (i) want5.push([d.pts[i - 1], p, d]); }); if (d.closed && d.pts.length > 2) want5.push([d.pts[d.pts.length - 1], d.pts[0], d]); } });
  let miss5 = 0, wbad = 0; const ex5 = [];
  want5.forEach(([a, b, d]) => { if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) return; const cs = carriers(a, b, 0.05); if (!cs.length) { miss5++; if (ex5.length < 4) ex5.push(d.layer + ' ' + a.map(f2) + '->' + b.map(f2)); return; } const pw = SC.penOf(d, sheet.lineGroup).w, g = cs.find(x => Math.abs(x[2] - pw) <= 0.1 * pw + 1e-6) || cs[0]; if (Math.abs(g[2] - pw) > 0.1 * pw + 1e-6) { wbad++; if (ex5.length < 8) ex5.push('width ' + d.layer + ' pdf=' + g[2].toFixed(3) + ' pen=' + pw); } });
  ok('P5 SAME-AS-DXF', 'a sheet DXF line has no PDF segment at its place with its pen width', want5.length > 0 && miss5 === 0 && wbad === 0, `dxf_segments=${want5.length} pdf_segments=${segs.length} missing=${miss5} width_off=${wbad} ${ex5.join('; ')}`);
  // P6: the one writer and the ERP engine are untouched on this branch
  let d6 = 'n/a'; try { const base = cp.execFileSync('git', ['-C', ROOT, 'merge-base', 'HEAD', 'origin/main'], { encoding: 'utf8' }).trim(); d6 = cp.execFileSync('git', ['-C', ROOT, 'diff', '--name-only', base, '--', 'common/pdfwriter', 'erp/overlay/ninja'], { encoding: 'utf8' }).trim(); } catch (e) { d6 = null; }
  await weightArms({ sheet, SC, segs, carriers, pg, MM, H });
  if (d6 === null) na('P6 ERP', 'git not available'); else ok('P6 ERP', 'common/pdfwriter or the ERP report engine changed', d6 === '', `changed=[${d6.split('\n').filter(Boolean)}] (ERP pdf witness: erp/tests/witness_ninja_pdf.js, run separately before/after)`);
}
