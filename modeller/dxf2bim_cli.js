#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// dxf2bim_cli.js — the DXF2BIM structure chain WITHOUT the Modeller (lane §L8): raw 2D sheets -> accepted suggestions -> the few facts a person states -> typed body layers -> bodies.
// The same pure modules the page uses (dxf2suggest.js, dxf2prep.js, dxf2bodies.js, dxf2structure.js, dxf2bim_import.js): nothing here knows a drawing; every rule is witnessed in Node.
//
// usage: node dxf2bim_cli.js --sheets a.dxf b.dxf ... --out <dir> [--accept-suggestions]
//          [--set NAME] [--level N] [--datum <sheet-substr>:<z m>@<drawing y>] [--haxis <sheet-substr>:<+X|-X|+Y|-Y>]
//          [--layer <plan|elev|section|roof>:<layer>=<kind>[@<sheet-substr>]] [--exclude <sheet-substr>:x0,y0,x1,y1] [--bodyz <kind>=<z0 m>,<z1 m>] [--size <body id>:<x|y|w|d>=<metres>] [--choice <key>=<value>] [--ifc]
//   --accept-suggestions  accept every suggestion (PR-*) until none is left (the page's "Accept all"), before and after the typed facts
//   --set / --level       @SET on every sheet without one / @LEVEL on every plan sheet            (the page's Set / Level (m) fields)
//   --datum               one @Z level datum: the sheet whose name contains <sheet-substr>        (the page's "Level datums (@Z)" add row)
//   --layer               @LAYER=<layer>,<kind> on every sheet of that role holding the layer (the page's pooled Layers select), or only on the sheets whose name contains <sheet-substr> (the page's per-sheet row)
//   --exclude             @EXCLUDE=x0,y0,x1,y1 (drawing units) on the sheet whose name contains <sheet-substr>: plan regions wholly inside are skipped and counted (the page's Exclude tool)
//   --bodyz               @BODYZ=<kind>,<z0>,<z1> on the first plan sheet                         (the page's "Body heights" add row)
//   --complete            add the floor slab and the gabled roof the drawings imply (derived, amber, yellow defaults; §L13.2)
//   --default             @DEFAULT=<key>,<value> on the first plan sheet (a setting for an element the drawings do not carry; §L18): --default door.height=2.4
//   --pack                rate pack name for bill.json (default cidb2024_my; viewer/rates/<name>.json)
//   --size                @SIZE=<body id>,<x|y|w|d>,<metres> on the first plan sheet              (the user's number for one body side, §L10.9)
//   --choice              a default the user changes, e.g. loops.snap_tol=0.1, column.type_name=
//   --report              also write <out>/regulatory_report.html (implies --ifc; RR.5): the model's facts, its rule checks, load summary, bill and assumptions
//   --impact              rank the used defaults by measured impact: the set judged again per option, Δ bill / Δ own weight / Δ bodies (§IMPACT lines; §D99 P2)
//   --fact                a fact the model cannot give, for the report: --fact plot_area_m2=1200 --fact soil_kPa=150 --fact district=Dhaka (absent = "not stated")
//   --ifc-in <file.ifc>   no 2D sheets: build the analytical model from ANY IFC (needs --analytical and --out; web-ifc + sql.js as for --ifc) (§D105)
//   --analytical          also write <out>/model.std (STAAD.Pro) + <out>/analytical.json (dxf2bim-analytical/1): a starting analytical model, not a design (dxf2analytical.js, §D103)
//   --trace               also write <out>/trace.json {guid: key}: the literal key of the one line that built each body (F.21, a dev aid; the model files are unchanged)
//   --ifc                 also write <out>/model.ifc (IFC4, typed bodies, via dxf2ifc.js + web-ifc: `require('web-ifc')`, else $WEB_IFC, else ~/bim-compiler/node_modules/web-ifc)
// writes <out>/marked/<sheet>_marked.dxf (the settings sheets), verdict.json, bodies.json, ops.json; prints §CLI lines; exit 0 = the set qualifies, 2 = it does not.
'use strict';
const fs = require('fs'), path = require('path'), { Buffer } = require('buffer');
const DxfParser = require('./lib/dxf-parser.js'), MK = require('./dxf2bim/dxf2marks.js'), I = require('./dxf2bim_import.js'), P = require('./dxf2prep.js'),
  B = require('./dxf2bodies.js'), SG = require('./dxf2suggest.js'), ST = require('./dxf2structure.js'), RG = require('./reg_report.js');

function parseArgs(argv) {
  const a = { sheets: [], layer: [], datum: [], haxis: [], bodyz: [], size: [], pack: [], default: [], choice: [], exclude: [], fact: [], out: null, accept: false, set: null, level: null, ifc: false, complete: false, report: false, impact: false, analytical: false, ifcIn: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--sheets') { while (i + 1 < argv.length && !argv[i + 1].startsWith('--')) a.sheets.push(argv[++i]); }
    else if (k === '--accept-suggestions') a.accept = true;
    else if (k === '--ifc') a.ifc = true;
    else if (k === '--report') { a.report = true; a.ifc = true; }   // RR.5: the Regulatory Report needs the model file
    else if (k === '--complete') a.complete = true;
    else if (k === '--analytical') a.analytical = true;   // §D103
    else if (k === '--impact') a.impact = true;   // §D99 P2: rank the used defaults by what each option moves (bill, own weight, bodies)
    else if (k === '--trace') a.trace = true;   // F.21: record which line built each body (trace.json + §DXF_TRACE); the model files are unchanged   // §D99 P2: rank the used defaults by what each option moves (bill, own weight, bodies)
    else if (k === '--ifc-in') a.ifcIn = argv[++i];
    else if (['--out', '--set', '--level'].includes(k)) a[k.slice(2)] = argv[++i];
    else if (['--layer', '--datum', '--haxis', '--bodyz', '--size', '--pack', '--default', '--choice', '--exclude', '--fact'].includes(k)) a[k.slice(2)].push(argv[++i]);
    else throw new Error('unknown argument ' + k);
  }
  if (a.ifcIn) { if (!a.analytical || !a.out) throw new Error('--ifc-in needs --analytical and --out <dir>'); return a; }
  if (!a.sheets.length || !a.out) throw new Error('need --sheets <dxf...> and --out <dir>');
  return a;
}
const ROLE_VIEW = { plan: 'PLAN', elev: 'ELEV', section: 'SECTION', roof: 'ROOF' };

function load(file) {
  const text = fs.readFileSync(file, 'utf8'), dxf = new DxfParser().parseSync(text);
  const marks = MK.readMarks(dxf.entities).map(m => { const r = /^@([A-Z]+)=(.*)$/.exec(m.raw.replace(/\s+@BY=\S+$/, '')); return { key: r[1], value: r[2], x: m.x, y: m.y, source: 'file' }; });
  const sh = { name: path.basename(file), text, dxf, marks };
  if (/\nHATCH\r?\n/.test(text)) { sh.hatchLayers = {}; require('./dxf2hatch.js').parseHatches(text).hatches.forEach(h => { if (h.layer) sh.hatchLayers[h.layer] = (sh.hatchLayers[h.layer] || 0) + 1; }); }   // layers that hold only hatches are typeable too (§L11)
  sh.fileSig = marks.map(m => [SG.markText(m, true), m.x, m.y]);
  return sh;
}

function run(args, log) {
  const say = log || (s => console.log(s));
  const sheets = args.sheets.map(load);
  const SETX = I.setWith('DX');
  const ctx = { MK, sheets: () => sheets,
    gridLayers: sh => SETX.QUALIFY.layers.grid.concat(sh.marks.filter(m => m.key === 'LAYER' && /,grid$/.test(m.value)).map(m => m.value.replace(/,grid$/, ''))),
    levelLayers: () => SETX.MAP_LEVL.rules.filter(r => r.type === 'levelline').map(r => r.pattern),
    setting: k => { const c = (args.choice || []).find(q => q.startsWith(k + '=')); return c ? c.slice(k.length + 1) : undefined; },   // §D107
    bodies: () => lastR };   // §D114 PR-BODYZ-DRAWN reads the last check's result (none before the first check)
  let lastR = null;
  const sug = SG.create(ctx), get1 = SG.get1, viewOf = SG.viewOf;
  const put = (sh, key, value, x, y, rule) => {   // the page's confirm: a single key replaces, a multi key adds (once)
    const multi = SG.SINGLE_POS[key] !== undefined || ['EXCLUDE', 'WALLTOP', 'TAG', 'LAYER', 'BODYZ', 'SCHEDULE', 'LABEL', 'OPENING'].includes(key);
    if (!multi) sh.marks = sh.marks.filter(q => q.key !== key);
    else if (sh.marks.some(q => SG.canonOne(q) === SG.canonOne({ key, value, x: x || 0, y: y || 0 }))) return false;
    sh.marks.push({ key, value: String(value), x: x || 0, y: y || 0, source: 'user', rule: rule || null });
    say('§CLI mark sheet=' + sh.name + ' @' + key + '=' + value + (x || y ? ' at ' + x + ',' + y : '') + (rule ? ' (' + rule + ')' : ''));
    return true;
  };
  const acceptAll = (tag) => {
    let total = 0;
    for (let round = 1; round <= 8; round++) {
      let n = 0;
      sheets.forEach(sh => { sug.proposalsFor(sh).list.forEach(p => { if (put(sh, p.key, p.value, p.x, p.y, p.rule)) n++; }); });
      total += n; if (!n) break;
    }
    say('§CLI accept-all ' + tag + ' accepted=' + total); return total;
  };
  if (args.accept) acceptAll('1');
  if (args.set) sheets.forEach(sh => { const s0 = get1(sh, 'SET'); if (!s0 || s0.value === SG.SET_PLACEHOLDER || (s0.rule && s0.value !== args.set)) put(sh, 'SET', args.set); });   // §D114 --set also overrides a name read from a title (never a file's own)   // §D98: --set replaces the placeholder Accept-all took
  if (args.level !== null) sheets.forEach(sh => { if (viewOf(sh) === 'PLAN') put(sh, 'LEVEL', args.level); });
  if (args.accept) acceptAll('2');
  args.haxis.forEach(h => { const [n, v] = h.split(':'); const sh = sheets.find(s => s.name.includes(n)); if (!sh) throw new Error('--haxis: no sheet ' + n); put(sh, 'HAXIS', v); });
  args.datum.forEach(d => { const m = /^(.+?):([-\d.]+)@([-\d.]+)$/.exec(d); if (!m) throw new Error('--datum <sheet>:<z>@<y>: ' + d); const sh = sheets.find(s => s.name.includes(m[1])); if (!sh) throw new Error('--datum: no sheet ' + m[1]); const nz = sh.marks.length; sh.marks = sh.marks.filter(q => !(q.key === 'Z' && Number(q.value) === Number(m[2]))); if (sh.marks.length < nz) say('§CLI override sheet=' + sh.name + ' @Z=' + m[2] + ': the typed datum replaces the one of that height');   // §D114 typed wins
    put(sh, 'Z', m[2], 0, Number(m[3])); });
  if (args.accept) acceptAll('3');
  args.layer.forEach(l => { const m = /^(plan|elev|section|roof):(.+)=([a-z]+)(?:@(.+))?$/.exec(l); if (!m) throw new Error('--layer <role>:<layer>=<kind>[@<sheet>]: ' + l);
    sheets.filter(sh => viewOf(sh) === ROLE_VIEW[m[1]] && (!m[4] || sh.name.includes(m[4])) && (sh.dxf.entities.some(e => e.layer === m[2]) || (sh.hatchLayers && sh.hatchLayers[m[2]]))).forEach(sh => { sh.marks = sh.marks.filter(q => !(q.key === 'LAYER' && q.value.startsWith(m[2] + ','))); put(sh, 'LAYER', m[2] + ',' + m[3]); }); });
  (args.exclude || []).forEach(x => { const m = /^(.+?):([-\d.]+),([-\d.]+),([-\d.]+),([-\d.]+)$/.exec(x); if (!m) throw new Error('--exclude <sheet>:x0,y0,x1,y1: ' + x); const sh = sheets.find(s => s.name.includes(m[1])); if (!sh) throw new Error('--exclude: no sheet ' + m[1]); const nx = sh.marks.length; sh.marks = sh.marks.filter(q => !(q.key === 'EXCLUDE' && q.rule === 'PR-EXCLUDE-JOINT')); if (sh.marks.length < nx) say('§CLI override sheet=' + sh.name + ' a typed --exclude replaces the default PR-EXCLUDE-JOINT box'); put(sh, 'EXCLUDE', m.slice(2, 6).join(',')); });   // §D115 typed wins
  args.bodyz.forEach(b => { const m = /^([a-z]+)=([-\d.]+),([-\d.]+)$/.exec(b); if (!m) throw new Error('--bodyz <kind>=<z0>,<z1>: ' + b); const sh = sheets.find(s => viewOf(s) === 'PLAN'); if (!sh) throw new Error('--bodyz: no plan sheet'); put(sh, 'BODYZ', m[1] + ',' + m[2] + ',' + m[3]); });
  (args.size || []).forEach(z => { const m = /^(.+):([xywd])=([\d.]+)$/.exec(z); if (!m) throw new Error('--size <body id>:<x|y|w|d>=<metres>: ' + z); const sh = sheets.find(s => viewOf(s) === 'PLAN'); if (!sh) throw new Error('--size: no plan sheet'); put(sh, 'SIZE', m[1] + ',' + m[2] + ',' + m[3]); });
  (args.default || []).forEach(z => { const m = /^([a-z][a-z0-9_]*(?:\.[a-z0-9_]+)+)=(.+)$/.exec(z); if (!m) throw new Error('--default <dotted.key>=<value>: ' + z); const sh = sheets.find(s => viewOf(s) === 'PLAN'); if (!sh) throw new Error('--default: no plan sheet'); put(sh, 'DEFAULT', m[1] + ',' + m[2]); });
  const choices = {}; args.choice.forEach(c => { const i = c.indexOf('='); choices[c.slice(0, i)] = c.slice(i + 1); });

  // effective sheets -> the importer's own reader (with the pre-processor) -> the structure judgement
  let eff = sheets.map(sh => ({ name: sh.name, text: SG.effText(sh, MK, true) }));
  let read = I.readSheets(eff, { prep: P, prepChoices: choices });
  if (args.accept && !(process.env.DXF_NO_PREFILL)) {   // §D114 the page re-checks after every change: a check, then the rows that need its result (PR-BODYZ-DRAWN), then the final check
    const refJ0 = JSON.parse(fs.readFileSync(path.join(__dirname, 'synthetic_ref.json'), 'utf8')), pre = ST.judge(read, { I, B, choices, complete: args.complete ? {} : null, ref: refJ0 });
    lastR = pre.gate && pre.gate.R; let n4 = 0; sheets.forEach(sh => { sug.proposalsFor(sh).list.forEach(p => { if (['PR-BODYZ-DRAWN', 'PR-BODYZ-CHAIN', 'PR-EXCLUDE-JOINT'].indexOf(p.rule) >= 0 && put(sh, p.key, p.value, p.x, p.y, p.rule)) n4++; }); }); lastR = null; say('§CLI accept-all 4 (after a check: body heights) accepted=' + n4);
    if (n4) { eff = sheets.map(sh => ({ name: sh.name, text: SG.effText(sh, MK, true) })); read = I.readSheets(eff, { prep: P, prepChoices: choices }); }
  }
  const packName = (args.pack && args.pack[0]) || 'cidb2024_my', packFile = path.join(__dirname, '..', 'viewer', 'rates', packName + '.json'), packJ = fs.existsSync(packFile) ? JSON.parse(fs.readFileSync(packFile, 'utf8')) : null;
  const BL0 = require('./dxf2bill.js'), complete = args.complete ? {} : null;
  const refJ = JSON.parse(fs.readFileSync(path.join(__dirname, 'synthetic_ref.json'), 'utf8'));
  const out = ST.judge(read, { I, B, choices, complete, ref: refJ });
  say('§CLI ' + out.log);
  { const G0 = out.gate && out.gate.R && out.gate.R.bodies && out.gate.R.bodies.report && out.gate.R.bodies.report.guide; if (G0) require('./dxf2gapguide.js').logLines(G0).forEach(l => say(l)); }   // §D110
  // §L10.8 every typed dimension override against its own measured length (per sheet unit), one row per distinct conflict
  const PR = require('./dxf2pair.js'), audit = { rows: [], counts: {} };
  read.forEach(sh => { const k = sh.factor, u = Math.abs(k - 0.0254) < 1e-9 ? 'in' : Math.abs(k - 0.001) < 1e-12 ? 'mm' : Math.abs(k - 1) < 1e-12 ? 'm' : null; if (!u || !sh.dxf) return;
    const a = PR.auditDims(PR.dimsOf(sh.dxf.entities, sh.name), { unit: u }); a.rows.forEach(r => audit.rows.push(r)); Object.keys(a.counts).forEach(c => { audit.counts[c] = (audit.counts[c] || 0) + a.counts[c]; }); });
  say('§DIMAUDIT ' + Object.keys(audit.counts).map(c => c + '=' + audit.counts[c]).join(' ') + ' rows=' + audit.rows.length);
  // §L12 entity accounting: every model-space entity is read by the product or listed as dropped
  const AC = require('./dxf2account.js'), HT = require('./dxf2hatch.js'), account = { sheets: {}, dropped: {} };
  sheets.forEach(sh => { const a = AC.account(sh.text, sh.dxf.entities, { HATCH: HT.parseHatches(sh.text).hatches.length, LEADER: HT.parseLeaders(sh.text).length }); account.sheets[sh.name] = { total: a.total, dropped: a.dropped }; a.dropped.forEach(d => { account.dropped[d.type] = (account.dropped[d.type] || 0) + d.n; }); });
  say('§ACCOUNT entities=' + Object.keys(account.sheets).reduce((n, k) => n + account.sheets[k].total, 0) + ' dropped=' + (Object.keys(account.dropped).map(k => k + ':' + account.dropped[k]).join(',') || 'none'));
  // §L13.1 the bill: every body priced by the reference's stated formula x the rate pack's class rate (nothing guessed: no rate = 0 + flag); T14b weights from load_summary.js (RegReport.billAndLoad, shared with the Modeller page)
  const R0 = out.gate && out.gate.R, BLR = RG.billAndLoad(R0 && R0.els, R0 && R0.defaults_table, { LS: require('./load_summary.js'), BL: BL0, ref: refJ, pack: packJ, packName }), billRes = BLR.bill, lsRes = BLR.loadSummary;
  if (billRes) say(billRes.log);
  return { sheets, eff, read, out, choices, audit, account, bill: billRes, loadSummary: lsRes };
}

function write(res, dir) {
  fs.mkdirSync(path.join(dir, 'marked'), { recursive: true });
  res.eff.forEach(f => fs.writeFileSync(path.join(dir, 'marked', f.name.replace(/\.dxf$/i, '') + '_marked.dxf'), f.text));
  const g = res.out.gate, R = g.R;
  const TY = require('./dxf2typology.js'), tRow = ((g.R && g.R.defaults_table) || []).find(r => r.key === 'building.type'), typology = TY.advise(R && R.els || [], tRow ? tRow.value : null, null);
  console.log('§TYPOLOGY type=' + (typology.type || 'none') + ' rows=' + typology.rows.length + (typology.rows.length ? ' ' + JSON.stringify(typology.measured) : ''));
  typology.rows.forEach(r => console.log('§TYPOLOGY ' + r.code + ' ' + r.message));
  if (res.out.ledger) { const L = res.out.ledger; console.log('§LEDGER ' + Object.keys(L.totals).sort().map(k => k + '=' + L.totals[k].layers + 'L/' + L.totals[k].geometry + 'e').join(' ')); L.flagged.forEach(r => console.log('§LEDGER_FLAG ' + r.status + ' ' + r.sheet + ' layer=' + r.layer + ' typed=' + (r.typed || '-') + ' geometry=' + r.geometry + ' used=' + r.used_entities + ' bodies=' + r.bodies)); }
  const RUNFMT = 'dxf2bim-run/1';   // §F2 the output contract (docs/DXF2BIM_FORMAT.md, modeller/schemas/): a reader checks this before reading anything else
  fs.writeFileSync(path.join(dir, 'verdict.json'), JSON.stringify({ format: RUNFMT, layer_ledger: res.out.ledger ? { totals: res.out.ledger.totals, rows: res.out.ledger.rows } : null, defaults_table: g.R && g.R.defaults_table, defaults_invalid: g.R && g.R.defaults_invalid, typology, entity_account: res.account, dimension_audit: res.audit, ok: g.ok, structure: g.structure, verdict: g.verdict, refused: g.refused, defaults: res.out.defaults.map(r => ({ key: r.key, value: r.value, kind: r.kind, why: r.why || null, evidence: r.evidence || null, basis: r.basis || null, element: r.element || null })), report: R && R.bodies && R.bodies.report, run_id: R && R.run_id }, null, 1));
  const bodies = (R && R.els || []).map(e => { const xs = e.vertices.map(v => v[0]), ys = e.vertices.map(v => v[1]); return { guid: e.guid, mark: e.mark || null, size: e.size || null, class: e.class, kind: e.kind, storey: e.storey, z0: e.z0, z1: e.z1, height_source: e.height_source, prov: e.prov, ifc: e.ifc, sheet: e.sheet, handle: e.handle, bbox: [Math.min(...xs), Math.min(...ys), e.z0, Math.max(...xs), Math.max(...ys), e.z1] }; });
  if (res.bill) fs.writeFileSync(path.join(dir, 'bill.json'), JSON.stringify(Object.assign({ format: RUNFMT }, res.bill), null, 1));
  fs.writeFileSync(path.join(dir, 'bodies.json'), JSON.stringify(bodies, null, 1));
  fs.writeFileSync(path.join(dir, 'format.json'), JSON.stringify({ format: RUNFMT, marks_format: 'dxf2bim-marks/1', files: { 'verdict.json': 'object', 'bodies.json': 'array of bodies (no wrapper: existing consumers read it as an array)', 'ops.json': 'object (when the set qualifies)', 'bill.json': 'object (when a pack is found)', 'model.ifc': 'IFC4 (with --ifc)', 'marked/*_marked.dxf': 'the settings sheets' } }, null, 1));
  if (g.ok) { const T = I.toOps(R, { hashHex: I.sha256Hex }); fs.writeFileSync(path.join(dir, 'ops.json'), JSON.stringify({ format: RUNFMT, run_id: R.run_id, inserts: T.inserts.map(o => ({ op_type: o.op_type, outputGuid: o.outputGuid, params: o.params })), assets: T.assets.length, skipped: T.skipped }, null, 1)); }
  return bodies;
}

// F.21 slice 1: trace.json {guid: key} for every body + §DXF_TRACE (coverage) + §DXF_TRACE_UNTRACED (each body no producer claimed: the site that still needs a stamp)
function traceReport(els, map) {
  const t = {}, un = [], keys = {};
  (els || []).forEach(e => { const k = map.get(e.guid); if (k) { t[e.guid] = k; keys[k] = (keys[k] || 0) + 1; } else un.push(e); });
  return { trace: t, untraced: un, keys, elements: (els || []).length };
}
function writeTrace(res, dir, map) {
  const R = res.out.gate && res.out.gate.R, T = traceReport(R && R.els, map);
  fs.writeFileSync(path.join(dir, 'trace.json'), JSON.stringify({ format: 'dxf2bim-trace/1', trace: T.trace }, null, 1));
  console.log('§DXF_TRACE elements=' + T.elements + ' traced=' + (T.elements - T.untraced.length) + ' untraced=' + T.untraced.length + ' keys=' + Object.keys(T.keys).length);
  T.untraced.forEach(e => console.log('§DXF_TRACE_UNTRACED guid=' + e.guid + ' class=' + e.class + ' kind=' + (e.kind || '-') + ' handle=' + e.handle + ' layer=' + (e.layer || '-')));
  // the canvas shows the INSERTS (ops.json), not R.els: toOps joins wall pieces into new bodies, so the inserts are judged too
  const opsF = path.join(dir, 'ops.json'), ins = fs.existsSync(opsF) ? (JSON.parse(fs.readFileSync(opsF, 'utf8')).inserts || []) : [];
  const unIns = ins.filter(o => !map.get(String(o.outputGuid || '').replace(/^dxf-/, '')));
  ins.forEach(o => { const gd = String(o.outputGuid || '').replace(/^dxf-/, ''); if (map.get(gd) && !T.trace[gd]) T.trace[gd] = map.get(gd); });
  fs.writeFileSync(path.join(dir, 'trace.json'), JSON.stringify({ format: 'dxf2bim-trace/1', trace: T.trace }, null, 1));
  console.log('§DXF_TRACE inserts=' + ins.length + ' inserts_untraced=' + unIns.length);
  unIns.forEach(o => console.log('§DXF_TRACE_UNTRACED insert=' + o.outputGuid + ' class=' + ((o.params || {}).ifc_class || '-') + ' handle=' + (((o.params || {}).provenance || {}).dxf_handle || '-')));
  T.inserts = ins.length; T.untracedInserts = unIns; return T;
}

function webIfc() {
  for (const m of ['web-ifc', process.env.WEB_IFC, path.join(process.env.HOME || '', 'bim-compiler/node_modules/web-ifc')]) { if (!m) continue; try { return require(m); } catch (e) { /* next */ } }
  throw new Error('--ifc needs web-ifc (npm i web-ifc, or set WEB_IFC=<dir>)');
}
function buildIfc(res) {   // the converted parts -> the IFC bytes (in memory)
  const W = webIfc(), R = res.out.gate.R, IFC = require('./dxf2ifc.js');
  return (async () => { const api = new W.IfcAPI(); await api.Init(); return IFC.build(IFC.fromEls(R.els, R.ST), { api, WebIFC: W, name: 'dxf2bim.ifc', buildingType: RG.statedType(R) }); })();
}
async function writeIfc(res, dir) {
  const r = await buildIfc(res);
  fs.writeFileSync(path.join(dir, 'model.ifc'), Buffer.from(r.bytes));
  return r;
}

if (require.main === module) {
  (async () => {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (args.ifcIn) { const m = await analyticalFromIfc(new Uint8Array(fs.readFileSync(args.ifcIn)), registryValues(), path.resolve(args.out)); process.exit(m.refused ? 2 : 0); }
    if (args.trace) globalThis.__DXF_TRACE = new Map();   // F.21 slice 1: ON only for this run
    const res = run(args), traced = globalThis.__DXF_TRACE;
    const bodies = write(res, path.resolve(args.out)), g = res.out.gate;   // write() runs toOps, which builds the joined wall lines: the trace stays on through it
    delete globalThis.__DXF_TRACE;
    if (traced) writeTrace(res, path.resolve(args.out), traced);
    if (args.ifc && g.ok) { const r = await writeIfc(res, path.resolve(args.out)); console.log('§CLI ifc seeded=' + r.seeded + ' typed=' + r.typed + ' coloured=' + r.coloured + ' psets=' + r.withPset + ' styles=' + r.styles + ' byClass=' + JSON.stringify(r.byClass) + ' storeys=' + JSON.stringify(r.storeys)); }
    if (args.report && g.ok) await writeReport(res, path.resolve(args.out), args);
    if (args.analytical && g.ok) await writeAnalytical(res, path.resolve(args.out));
    if (args.impact && g.ok) impact(args);
    const by = {}; bodies.forEach(b => { const k = b.class; by[k] = (by[k] || 0) + 1; });
    console.log('§CLI result ok=' + g.ok + ' bodies=' + bodies.length + ' byClass=' + JSON.stringify(by) + ' left_out=' + (g.structure ? g.structure.left_out : '-') + ' out=' + path.resolve(args.out));
    process.exit(g.ok ? 0 : 2);
  } catch (e) { console.error('§CLI ERROR ' + (e && e.message)); process.exit(1); }
  })();
}
// RR.5: model.ifc -> the shipped extractor (sql.js) -> the shipped rule engines + RuleReport -> reg_report.js composes the page from the owners' outputs
function sqlJs() {
  for (const m of ['sql.js', path.join(process.env.HOME || '', 'bim-compiler/node_modules/sql.js')]) { try { return require(m); } catch (e) { /* next */ } }
  throw new Error('--report needs sql.js');
}
async function writeReport(res, dir, args) {
  const V = path.join(__dirname, '..', 'viewer'), W = webIfc(), api = new W.IfcAPI(); await api.Init();
  const rj = f => JSON.parse(fs.readFileSync(path.join(V, 'rates', f), 'utf8')), packName = (args.pack && args.pack[0]) || 'cidb2024_my', sw = (() => { try { return fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8'); } catch (e) { return ''; } })();   // J6-L3 (#4243): sw.js is generated (gen_manifest.js --sw); none on disk = 'sw ?' in the report
  const facts = {}; (args.fact || []).forEach(f => { const i = f.indexOf('='); if (i > 0) facts[f.slice(0, i).trim()] = f.slice(i + 1).trim(); });
  const out = await RG.fromModel({ ifcBytes: new Uint8Array(fs.readFileSync(path.join(dir, 'model.ifc'))), WebIFC: W, ifcApi: api, SQL: await sqlJs()(), Core: require('./dxf2bim/ifc_extract_core.js'),
    SR: rj('structural_rules.json'), ER: rj('egress_rules.json'), SS: require(path.join(V, 'structural_sanity.js')), ES: require(path.join(V, 'egress_sanity.js')), RRp: require(path.join(V, 'rule_report.js')),
    R: res.out.gate.R, bill: res.bill, loadSummary: res.loadSummary, measures: require('./dxf2bill.js').measures, facts,
    sets: (res.read || []).map(s => s.desc && s.desc.set).concat(args.set ? [args.set] : []),   // the drawings' @SET (R.set is the pipeline's own name); --set only when no sheet states one
    setPlaceholder: SG.SET_PLACEHOLDER, sheets: (res.sheets || []).map(s => s.name), date: args.date || RG.today(new Date()) /* args.date: a witness seam, no CLI flag */, tool: 'BIMCompiler Modeller DXF2BIM (sw ' + ((/CACHE_VERSION = '([^']+)'/.exec(sw) || [])[1] || '?') + ', dxf2bim_cli)',
    packJ: res.bill && fs.existsSync(path.join(V, 'rates', packName + '.json')) ? rj(packName + '.json') : null, sha256: b => require('crypto').createHash('sha256').update(b).digest('hex'),
    leftOut: res.out.gate.structure ? res.out.gate.structure.left_out : null, buildingName: args.set || 'MODEL', log: m => console.log(m) });
  fs.writeFileSync(path.join(dir, 'regulatory_report.html'), out.html);
  out.log.forEach(l => console.log(l));
  return out;
}
// §D103/§D105: the analytical model reads the IFC and only the IFC. DXF route: converted parts -> Dxf2Ifc -> bytes -> here; any IFC: --ifc-in. A refused model writes nothing.
function registryValues() {   // the registry file's defaults (no run behind an arbitrary IFC, so no @DEFAULT overrides)
  const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'element_defaults.json'), 'utf8')).defaults, values = {}, sources = {};
  Object.keys(D).forEach(k => { values[k] = D[k].value; sources[k] = 'default'; });
  return { values, sources };
}
async function analyticalFromIfc(ifcBytes, vs, dir) {
  const AN = require('./dxf2analytical.js'), W = webIfc(), api = new W.IfcAPI(); await api.Init();
  const m = await AN.fromIfc({ ifcBytes, WebIFC: W, ifcApi: api, SQL: await sqlJs()(), Core: require('./dxf2bim/ifc_extract_core.js'), LS: require('./load_summary.js'), values: vs.values, sources: vs.sources });
  m.log.forEach(l => console.log(l));
  if (m.refused) return m;
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'model.std'), AN.toStaad(m)); fs.writeFileSync(path.join(dir, 'analytical.json'), AN.toJSON(m));
  console.log('§ANALYTICAL wrote ' + path.join(dir, 'model.std') + ' + analytical.json');
  return m;
}
async function writeAnalytical(res, dir) {
  const R = res.out.gate.R, values = {}, sources = {};
  (R.defaults_table || []).forEach(r => { values[r.key] = r.value; sources[r.key] = r.source; });
  if (!R.els || !R.els.length) { console.log('§ANALYTICAL refused no_bodies'); return { refused: 'no bodies' }; }
  const built = await buildIfc(res);
  return analyticalFromIfc(new Uint8Array(built.bytes), { values, sources }, dir);
}
// §D99 P2: every option of every used default, through this CLI's own run() (the choice path a person uses), measured by the bill and the load summary
function impact(args, log) {
  const base = {}; (args.choice || []).forEach(c => { const i = c.indexOf('='); base[c.slice(0, i)] = c.slice(i + 1); });
  const first = run(args, () => {}), R = first.out.gate.R;
  if (!R) throw new Error('--impact: the set does not convert (gate not ok)');
  return require('./dxf2impact.js').rank(R.defaults_table, base, ch => {
    const r = run(Object.assign({}, args, { choice: Object.keys(ch).map(k => k + '=' + ch[k]) }), () => {}), G = r.out.gate.R;
    return { bodies: G ? G.els.length : 0, total: r.bill ? r.bill.totals.amount : 0, kN: r.loadSummary ? r.loadSummary.total_kN : 0 };
  }, log || (l => console.log(l)));
}
module.exports = { traceReport, writeTrace, run, write, parseArgs, writeIfc, writeReport, impact, writeAnalytical, analyticalFromIfc, registryValues, buildIfc };
