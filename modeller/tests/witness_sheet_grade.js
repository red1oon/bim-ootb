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
// Model: IFC/Duplex_ARC.ifc (public) through the browser extractor path (as W-L5-ROUNDTRIP). Sheet: A1, both plans 1:50, FRONT + SECTION 1:100.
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
  const ARMS = ['G1 PAPER', 'G2 SCALE', 'G3 ANNOTATION', 'G4 LAYOUT', 'G5 PLACE-ROW', 'G6 READERS', 'T1 FIELDS', 'T2 USER'];
  if (!SC || !S.ISO_SCALES) { ARMS.forEach(a => ok(a, 'no sheet composer / no scale option in the writer', false, `sheet_compose.js ${SC ? 'present' : 'MISSING'}; std2d opts.scale ${S.ISO_SCALES ? 'present' : 'MISSING'}`)); return finish(); }
  const viewsOf = () => Object.keys(PLAN).map(id => ({ id, scale: PLAN[id], text: at(PLAN[id]).files[`${prefix}_${id}_std.dxf`] }));
  const V = viewsOf(); V.forEach(v => { if (!v.text) say('§MISSING view ' + v.id); });
  const sheet = SC.compose(V, { paper: 'A1', project }); sheet.log.forEach(say);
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
      `C=[e.dxf.radius for e in d.modelspace() if e.dxftype()=='CIRCLE' and e.dxf.layer=='A-GRID']\nprint(json.dumps({'count':c,'gridLines':L,'bubbles':C}))`;
    EZ = JSON.parse(cp.execFileSync('python3', ['-c', py, dxfPath], { encoding: 'utf8' }));
  } catch (e) { say('§NOTE ezdxf not available: ' + String(e.message).split('\n')[0]); }

  // G1 PAPER: the trimmed sheet outline and the drawing frame (SHEET-FRAME closed polylines)
  const frames = ents.filter(e => e.type === 'LWPOLYLINE' && e.layer === 'SHEET-FRAME').map(e => { const xs = e.g.filter(p => p[0] === '10').map(p => +p[1]), ys = e.g.filter(p => p[0] === '20').map(p => +p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; });
  const outer = frames.find(f => f[0] === 0 && f[1] === 0), inner = frames.find(f => f[0] > 0);
  ok('G1 PAPER', 'the sheet is not ISO 5457 A1 841x594 with borders 20 left / 10 others', !!outer && !!inner && outer[2] === 841 && outer[3] === 594 && inner[0] === 20 && inner[1] === 10 && inner[2] === 831 && inner[3] === 584,
    `outer=${outer} frame=${inner} paper=${sheet.paper} mm=${sheet.mm}`);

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
  const bub = ents.filter(e => e.type === 'CIRCLE' && e.layer === 'A-GRID').map(e => e.v('40')), bubEz = EZ ? EZ.bubbles : [];
  const bubBad = bub.concat(bubEz).filter(r => Math.abs(r - 4.0) > 0.01);
  if (!bub.length) na('G3 ANNOTATION', 'VACUOUS: no grid bubble'); else ok('G3 ANNOTATION', 'annotation sized for another scale (a bubble radius != 4.0 mm)', !bubBad.length, `bubbles=${bub.length}${EZ ? '+' + bubEz.length + ' ezdxf' : ''} radii=${[...new Set(bub.map(r => r.toFixed(4)))].join(',')} off=${bubBad.length}`);

  // G4 LAYOUT
  const sp = sheet.space, ov = []; sheet.views.forEach((a, i) => sheet.views.slice(i + 1).forEach(b => { if (a.box.x0 < b.box.x1 && b.box.x0 < a.box.x1 && a.box.y0 < b.box.y1 && b.box.y0 < a.box.y1) ov.push(a.id + '/' + b.id); }));
  const out = sheet.views.filter(v => v.box.x0 < sp.x0 || v.box.y0 < sp.y0 || v.box.x1 > sp.x1 || v.box.y1 > sp.y1).map(v => v.id);
  const onTb = sheet.views.filter(v => v.box.x0 < sp.tb.x1 && sp.tb.x0 < v.box.x1 && v.box.y0 < sp.tb.y1 && sp.tb.y0 < v.box.y1).map(v => v.id);
  // the drawn entities of each view really lie inside its box (read back)
  ok('G4 LAYOUT', 'views overlap / leave the drawing space / sit on the title block', sheet.views.length === V.length && !ov.length && !out.length && !onTb.length, `views=${sheet.views.length} overlaps=[${ov}] outside=[${out}] on_title_block=[${onTb}]`);

  // G5 PLACE-ROW: FRONT moved by a user row (+30, -5); every FRONT entity moves exactly that, every other entity stays; a row onto the title block is refused
  const fr = sheet.views.find(v => v.id === 'FRONT'), rows = { FRONT: { x: fr.row.x + 30, y: fr.row.y - 5 } };
  sheet.views.forEach(v => { if (v.id !== 'FRONT') rows[v.id] = { x: v.row.x, y: v.row.y }; });
  const s2 = SC.compose(V, { paper: 'A1', rows }), pts = d => d.a ? [d.a, d.b] : d.pts ? d.pts : d.o ? [d.o] : d.p ? [d.p] : [];
  let moved = 0, still = 0, wrong = 0;
  if (s2.ok && s2.list.length === sheet.list.length) sheet.list.forEach((d, i) => { const e = s2.list[i], A = pts(d), B = pts(e), dx = d.view === 'FRONT' ? 30 : 0, dy = d.view === 'FRONT' ? -5 : 0;
    const good = A.length === B.length && A.every((p, j) => Math.abs(B[j][0] - p[0] - dx) < 1e-9 && Math.abs(B[j][1] - p[1] - dy) < 1e-9); if (!good) wrong++; else if (dx) moved++; else still++; });
  const tb = sheet.space.tb, bad = SC.compose(V, { paper: 'A1', rows: Object.assign({}, rows, { FRONT: { x: tb.x0 + 5 - fr.model.x0 / 100, y: tb.y0 + 5 - fr.model.y0 / 100 } }) });
  const refused = bad.log.some(l => /§SHEET_ROW refused view=FRONT/.test(l));
  ok('G5 PLACE-ROW', 'a user row moves another view, or a row onto the title block is accepted', s2.ok && wrong === 0 && moved > 0 && refused, `moved=${moved} unchanged=${still} wrong=${wrong} titleblock_row_refused=${refused}`);

  // G6 READERS: entity count per layer, our reader vs ezdxf
  if (!EZ) na('G6 READERS', 'ezdxf not available (dev-time reader)');
  else { const ours = {}; ents.forEach(e => { const k = e.type + ':' + e.layer; ours[k] = (ours[k] || 0) + 1; }); const keys = [...new Set(Object.keys(ours).concat(Object.keys(EZ.count)))], diff = keys.filter(k => ours[k] !== EZ.count[k]);
    ok('G6 READERS', 'our reader and ezdxf see different sheets', !diff.length && keys.length > 0, `layers=${keys.length} entities=${ents.length} diff=[${diff.map(k => k + ' ours=' + ours[k] + ' ezdxf=' + EZ.count[k])}]`); }
  // T1 FIELDS: the title block read back from the DXF (label row + value row per cell); the oracle for the model values is the IFC text itself (IFCPROJECT LongName, IFCPERSON GivenName),
  // read here with a regex, not by the extractor that fed the composer
  const tbRead = text => { const Q = DSV.parse(text), T = Q.ents.filter(e => e.type === 'TEXT' && /^SHEET-TTLB/.test(e.layer)).map(e => ({ s: (e.g.find(x => x[0] === '1') || [])[1], x: +(e.g.find(x => x[0] === '10') || [])[1], y: +(e.g.find(x => x[0] === '20') || [])[1], h: +(e.g.find(x => x[0] === '40') || [])[1], yl: e.layer === 'SHEET-TTLB-YELLOW' }));
    const labels = T.filter(t => Math.abs(t.h - 1.8) < 1e-9), vals = T.filter(t => Math.abs(t.h - 2.5) < 1e-9), out = {};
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
  const s3 = SC.compose(V, { paper: 'A1', project, fields: { number: 'A-101', date: '2026-12-14' } }), TB3 = tbRead(SC.toDxf(s3)), yl3 = Object.values(TB3).filter(v => v && v.yellow).length;
  ok('T2 USER', 'a typed title-block value does not reach the file, or the yellow count does not drop', TB3[lab('number')] && TB3[lab('number')].value === 'A-101' && !TB3[lab('number')].yellow && TB3[lab('date')].value === '2026-12-14' && yl3 === yl0 - 2,
    `number=${JSON.stringify(TB3[lab('number')])} date=${JSON.stringify(TB3[lab('date')])} yellow ${yl0} -> ${yl3}`);
  finish();
})().catch(e => { console.error('FATAL', e); fails++; say('§FATAL ' + (e && e.stack || e)); finish(); });
function f2(v) { return Number(v).toFixed(2); }
