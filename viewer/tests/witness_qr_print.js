#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — WITNESS W-QR-PRINT (prompts/NLP_GUIDED_CATEGORIES.md "Item 3c": QR labels from the ERP Report button + the viewer's signpost sheet). READ viewer/tests/witness_qr_print.log after every run.
// ISSUE THIS PROVES OR DISPROVES: a label is only useful if what its QR CARRIES is the id the walk reads (a bin's locator id, a Request's UU, a signpost's GUID) for EVERY row printed — a QR of the wrong
//   column, of the printed name, or of a row next to it looks identical on paper. So every QR the print path draws is DECODED by an independent reader and compared with the row it was printed for.
// SCOPE: the REAL erp/report_overlay.js (tabFormats / foldTab / printFormatHtml over the ONE foldPrint), the REAL erp/ad_site_task_overlay.js rows on erp/ad_seed.db (sql.js), erp/qrcode.min.js and
//   viewer/qrcode.min.js (the drawing libs), the REAL viewer/go_there.js signpostLabels. DECODER: ZXing core (legacy's own QR stack) via tests/tools/QrDecode.java — java + the jar from the legacy dev setup
//   (ZXING_JAR, else ~/idempiere-dev-setup/...); absent -> INCONCLUSIVE, never PASS.
//   R1 Bin Label over EVERY M_Locator row: one label per row, decoded == that row's M_Locator_ID, its Value printed in the same label · R2 Job Tag over every R_Request row: decoded == R_Request_UU
//   R3 the seed's non-QRC barcode item (NW7 on "Shipment Header", over the m_inout rows: the view's DocumentNo is m_inout's) -> written as text with data-barcode, no image
//   R4 the Report gate over the whole dictionary: tabFormats(table) is non-empty exactly for the tables that hold an active AD_PrintFormat (counted both ways)
//   R5 the signpost sheet: GoThere.signpostLabels over a route of REAL HHS rows (doors + a room, a clash last) -> one label per signpost, none for the clash, the room named by the model, decoded == GUID
// MUTANTS (each must FAIL its check): qrValueSwap (the QR of the printed NAME) -> R1 · barcodeAllAsQr (any barcode type drawn as a QR) -> R3 · sheetName (the sheet's QR = the name) -> R5
// RUN: node viewer/tests/witness_qr_print.js   VERDICT: §W-QR-PRINT checks=<n> fail=<n> red=<k>/3 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(__dirname, 'witness_qr_print.log'), out = [], TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'wqrp-'));
const S = m => { out.push(m); console.log(m); };
const JAR = process.env.ZXING_JAR || [path.join(os.homedir(), 'idempiere-dev-setup/idempiere/org.idempiere.p2.targetplatform/target/target-platform-repository/plugins/com.google.zxing.core_3.4.1.jar'),
  path.join(os.homedir(), 'idempiere-dev-setup/idempiere/org.idempiere.p2/target/repository/plugins/com.google.zxing.core_3.4.1.jar')].find(f => fs.existsSync(f));
const SQLJS = [path.join(ROOT, 'node_modules/sql.js'), path.join(os.homedir(), 'bim-ootb/node_modules/sql.js')].find(f => fs.existsSync(f));
const HHS = (() => { const a = path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db'); return fs.existsSync(a) && fs.statSync(a).size > 4096 ? a : path.join(os.homedir(), 'bim-ootb/buildings/HHS_Office_Federated_extracted.db'); })();

function mutate(file, src, mut) {
  const swap = (a, b) => { if (src.indexOf(a) < 0) throw new Error('mutant anchor not found: ' + mut); return src.replace(a, b); };
  if (mut === 'qrValueSwap' && /report_overlay/.test(file)) return swap("var img = qrImg ? qrImg(sv) : null;", "var img = qrImg ? qrImg(String(f.printName)) : null;");
  if (mut === 'barcodeAllAsQr' && /report_overlay/.test(file)) return swap("if (f.barcode === 'QRC') {", "if (f.barcode) {");
  if (mut === 'sheetName' && /go_there/.test(file)) return swap("out.push({ guid: _s(st.guid), kind: st.kind, name:", "out.push({ guid: _s(st.kind === 'room' ? (kn && kn.name) || st.guid : (st.cue || st.kind)), kind: st.kind, name:");
  return src;
}
function load(rel, mut) { const f = path.join(ROOT, rel), m = { exports: {} }, src = mutate(rel, fs.readFileSync(f, 'utf8'), mut); new Function('module', 'exports', 'require', src)(m, m.exports, r => require(/^\./.test(r) ? path.join(path.dirname(f), r) : r)); return m.exports; }
function qrLib(rel) { const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), c); return c.qrcode; }
let nImg = 0, HHSP = null;
function decodeAll(urls) {   // [data: URL] -> [text | 'ERR …'], ZXing, one java launch
  if (!urls.length) return [];
  const files = urls.map(u => { const f = path.join(TMP, 'q' + (nImg++) + '.' + (/image\/png/.test(u) ? 'png' : 'gif')); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); return f; });
  const o = cp.execFileSync('java', ['-cp', JAR, path.join(ROOT, 'tests/tools/QrDecode.java')].concat(files), { encoding: 'utf8', maxBuffer: 1 << 26 });
  const by = {}; o.trim().split('\n').forEach(l => { const t = l.split('\t'); by[t[0]] = /^ERR /.test(t[1]) ? t[1] : Buffer.from(t[1], 'base64').toString('utf8'); });
  return files.map(f => by[f]);
}
const blocks = (html, cls) => html.split('<div class=' + cls).slice(1);
const attr = (s, a) => { const m = new RegExp(a + '="([^"]*)"').exec(s); return m ? m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : null; };
const srcs = s => { const r = []; s.replace(/src="(data:image\/[^"]+)"/g, (_, u) => r.push(u)); return r; };

async function main() {
  let checks = 0, fail = 0, red = 0; const inc = [], ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  if (!JAR || !SQLJS) { S('INCONCLUSIVE no ' + (!JAR ? 'ZXing jar (set ZXING_JAR)' : 'sql.js')); S('§W-QR-PRINT checks=0 fail=0 red=0/3 verdict=INCONCLUSIVE'); fs.writeFileSync(LOG, out.join('\n') + '\n'); return; }
  const SQL = await require(SQLJS)(), db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'erp/ad_seed.db')));
  S('§W-QR-PRINT overlay ' + JSON.stringify(require(path.join(ROOT, 'erp/ad_site_task_overlay.js')).ensure(db)));
  const q = (sql, p) => { const st = db.prepare(sql); st.bind(p || []); const r = []; while (st.step()) r.push(st.getAsObject()); st.free(); return r; };
  const ql = (sql, p) => q(sql, p).map(r => { const o = {}; Object.keys(r).forEach(k => { o[k.toLowerCase()] = r[k]; }); return o; });   // the dictionary's mixed-case columns, read the way the print path reads them
  const QE = qrLib('erp/qrcode.min.js'), qrImg = t => { const c = QE(0, 'M'); c.addData(String(t)); c.make(); return c.createDataURL(4, 8); };

  function binLabels(mut) {
    const R = load('erp/report_overlay.js', mut), rows = ql('SELECT * FROM m_locator ORDER BY m_locator_id'), f = R.foldTab('M_Locator', rows, q, qrImg);
    if (!f) return { rows: rows.length, none: true, ok: false };
    const B = blocks(f.html, 'rplabel'), dec = decodeAll(B.map(b => srcs(b)[0] || 'data:,'));
    const bad = []; B.forEach((b, i) => { const r = rows[i]; if (dec[i] !== String(r.m_locator_id) || b.indexOf('>' + r.value + '<') < 0 && b.indexOf(' ' + r.value + '<') < 0) bad.push(r.m_locator_id + ' decoded=' + dec[i] + ' value=' + r.value); });
    return { rows: rows.length, labels: B.length, format: f.format.name, qr: f.qr, bad, ok: rows.length > 0 && B.length === rows.length && !bad.length, sample: dec.slice(0, 3) };
  }
  // R1
  const r1 = binLabels(null); ck('R1', r1.ok, 'Bin Label "' + r1.format + '" over ' + r1.rows + ' M_Locator rows -> labels=' + r1.labels + ' qr=' + r1.qr + ' · decoded by ZXing ' + JSON.stringify(r1.sample) + ' · bad=' + r1.bad.length + ' ' + JSON.stringify(r1.bad.slice(0, 2)));
  // R2
  const R = load('erp/report_overlay.js', null), reqs = ql('SELECT * FROM r_request ORDER BY r_request_id'), f2 = R.foldTab('R_Request', reqs, q, qrImg);
  if (!reqs.length || !f2) { inc.push('R2'); S('INCONCLUSIVE R2 requests=' + reqs.length + ' format=' + !!f2); }
  else { const B = blocks(f2.html, 'rplabel'), dec = decodeAll(B.map(b => srcs(b)[0] || 'data:,')), bad = B.map((b, i) => dec[i] === reqs[i].r_request_uu && b.indexOf(String(reqs[i].documentno)) >= 0 ? null : reqs[i].r_request_id + ' decoded=' + dec[i]).filter(Boolean);
    ck('R2', B.length === reqs.length && !bad.length, 'Job Tag "' + f2.format.name + '" over ' + reqs.length + ' R_Request rows -> labels=' + B.length + ' decoded ' + JSON.stringify(dec) + ' want ' + JSON.stringify(reqs.map(r => r.r_request_uu)) + ' bad=' + JSON.stringify(bad)); }
  // R3 the seed's non-QRC barcode (NW7 DocumentNo Barcode on Shipment Header 122), rows = m_inout
  function r3run(mut) {
    const RR = load('erp/report_overlay.js', mut), fmt = ql('SELECT * FROM ad_printformat WHERE ad_printformat_id = 122')[0];
    const items = ql("SELECT i.*, c.columnname AS columnname FROM ad_printformatitem i LEFT JOIN ad_column c ON c.ad_column_id = i.ad_column_id WHERE i.ad_printformat_id = 122 AND i.isactive = 'Y'");
    const rows = ql('SELECT documentno FROM m_inout ORDER BY m_inout_id').map(r => ({ documentno: r.documentno })), byF = {}, byI = {}; byF[122] = fmt; byI[122] = items;
    const m = RR.foldPrint(fmt, byF, byI, () => rows, null), html = RR.printFormatHtml(m, qrImg, true), nw7 = (html.match(/data-barcode="NW7"/g) || []).length;
    return { rows: rows.length, nw7, imgs: (html.match(/<img /g) || []).length, barcodes: m.barcodes, ok: rows.length > 0 && nw7 === rows.length && !/<img /.test(html) };
  }
  const r3 = r3run(null); if (!r3.rows) { inc.push('R3'); S('INCONCLUSIVE R3 no m_inout rows'); } else ck('R3', r3.ok, 'Shipment Header over ' + r3.rows + ' m_inout rows -> NW7 as text ' + r3.nw7 + ' (data-barcode), images ' + r3.imgs + ', m.barcodes=' + r3.barcodes);
  // R4 the gate over the dictionary
  const withF = new Set(q("SELECT DISTINCT t.tablename FROM ad_printformat f JOIN ad_table t ON t.ad_table_id = f.ad_table_id WHERE f.isactive = 'Y'").map(r => r.TableName || r.tablename));
  const all = q('SELECT tablename FROM ad_table').map(r => r.TableName || r.tablename); let wrong = []; all.forEach(t => { const g = R.tabFormats(t, q).length > 0; if (g !== withF.has(t)) wrong.push(t); });
  ck('R4', all.length > 0 && withF.size > 0 && withF.size < all.length && !wrong.length, 'tables=' + all.length + ' with an active format=' + withF.size + ' (M_Locator ' + withF.has('M_Locator') + ', R_Request ' + withF.has('R_Request') + ') without=' + (all.length - withF.size) + ' · gate disagrees on ' + wrong.length + ' ' + JSON.stringify(wrong.slice(0, 3)));
  // R5 the signpost sheet over REAL HHS rows
  function r5run(mut) {
    if (!HHSP) { HHSP = path.join(TMP, 'hhs_patched.db'); fs.copyFileSync(HHS, HHSP); cp.execFileSync('sqlite3', [HHSP], { input: fs.readFileSync(path.join(ROOT, 'buildings/patches/HHS_Office_Federated_extracted.db.sql'), 'utf8'), maxBuffer: 1 << 27 }); }   // the db as the viewer opens it (the shipped patch: its spatial_structure holds the rooms)
    const G = load('viewer/go_there.js', mut), H = new SQL.Database(fs.readFileSync(HHSP)), hq = (s, p) => { const st = H.prepare(s); st.bind(p || []); const r = []; while (st.step()) r.push(st.get()); st.free(); return r; };
    const doors = hq("SELECT m.guid, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcDoor' AND m.storey = 'Level 1' ORDER BY m.guid LIMIT 3");
    const room = hq("SELECT guid, name FROM spatial_structure WHERE type = 'IfcSpace' AND name IS NOT NULL AND name <> '' ORDER BY guid LIMIT 1")[0];
    H.close(); if (doors.length < 3 || !room) return { err: 'HHS population doors=' + doors.length + ' room=' + !!room };
    const place = 'room ' + String(room[1]).replace(/^≈\s*/, ''), steps = [{ kind: 'door', guid: doors[0][0], cue: 'Entrance door' }, { kind: 'room', guid: room[0], place: place }, { kind: 'door', guid: doors[1][0], cue: 'Door 2' }, { kind: 'stairs', guid: doors[2][0], cue: 'Stairs' }, { kind: 'clash', guid: doors[0][0] + '|' + doors[1][0], cue: 'Clash' }];
    const known = () => null, L = G.signpostLabels(steps, known), QV = qrLib('viewer/qrcode.min.js');
    const dec = decodeAll(L.map(l => { const c = QV(0, 'M'); c.addData(l.guid); c.make(); return c.createDataURL(4, 8); }));
    const want = steps.filter(s => s.kind !== 'clash').map(s => s.guid), names = L.map(l => l.name);
    return { n: L.length, want: want.length, dec, ok: L.length === want.length && L.every((l, i) => l.guid === want[i] && dec[i] === want[i]) && names[1] === place && names[0] === 'Entrance door', names };
  }
  const r5 = r5run(null); if (r5.err) { inc.push('R5'); S('INCONCLUSIVE R5 ' + r5.err); } else ck('R5', r5.ok, 'route of 4 signposts + a clash -> labels=' + r5.n + ' names ' + JSON.stringify(r5.names) + ' · decoded == GUID ' + JSON.stringify(r5.dec.map(d => String(d).slice(0, 8))));
  // mutants
  const m1 = binLabels('qrValueSwap'); if (!m1.ok) red++; S('RED qrValueSwap R1 ' + (!m1.ok ? 'caught' : 'NOT CAUGHT') + ' :: bad=' + (m1.bad || []).length + ' ' + JSON.stringify((m1.bad || []).slice(0, 1)));
  const m3 = r3run('barcodeAllAsQr'); if (!m3.ok) red++; S('RED barcodeAllAsQr R3 ' + (!m3.ok ? 'caught' : 'NOT CAUGHT') + ' :: images=' + m3.imgs + ' nw7 text=' + m3.nw7);
  const m5 = r5run('sheetName'); if (!m5.err && !m5.ok) red++; S('RED sheetName R5 ' + (!m5.err && !m5.ok ? 'caught' : 'NOT CAUGHT') + ' :: decoded ' + JSON.stringify((m5.dec || []).map(d => String(d).slice(0, 12))));
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* temp */ }
  S('§W-QR-PRINT checks=' + checks + ' fail=' + fail + ' red=' + red + '/3 verdict=' + (fail ? 'FAIL' : !checks || inc.length ? 'INCONCLUSIVE inconclusive=' + inc.join(',') : red < 3 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n');
}
main().catch(e => { S('§WITNESS_ERR ' + String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); S('§W-QR-PRINT verdict=FAIL'); fs.writeFileSync(LOG, out.join('\n') + '\n'); });
