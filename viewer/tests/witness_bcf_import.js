#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-BCF-IMPORT (bim-ootb prompts/BCF_IMPORT.md "Witness design"). READ THE LOG after every run: viewer/tests/logs/w_bcf_import.log (the §W-BCF-IMPORT lines are the result, not the exit code).
// ISSUE IT PROVES OR DISPROVES: "a consultant's BCF issues cannot come back in" — both apps only EXPORTED BCF. This proves an imported topic keeps its title, status, author, date,
// comments, camera and component GUIDs (round trip of OUR two writers), that a file another tool wrote is read field for field against an independent oracle (Info-ZIP + text
// counts), that GUIDs the open building does not hold are reported UNRESOLVED and never matched, and — end of chain — that clicking the imported issue on the real Viewer page
// puts the camera and the selection back, read from page state as numbers (never a screenshot).
//   RT   round trip: viewer/bcf_export.js (3 issues on real Duplex GUIDs) + modeller/bcf_export.js (1 topic) -> zipParse -> BcfRead.read; per topic 7 fields: title, status, author,
//        date, comments, camera (position <= 1 mm, direction <= 0.01 deg; expected IFC camera computed HERE from the issue's three.js numbers, not taken from the exporter), GUID set.
//   TP   third party: 2 buildingSMART BCF-XML v2.1 test files (iabi.BCF library; CC BY-ND 4.0, fixtures/bcf/NOTICE.md) vs Info-ZIP `unzip` + text counts; GUIDs vs Duplex.
//   RED  R1 one <Comment> dropped -> RT red · R2 CameraViewPoint X moved 2 mm -> RT red · R3 a resolver that matches every GUID -> TP resolution red. Each MUST turn red.
//   PAGE real viewer.html?db=buildings/Duplex_extracted.db, headless chromium + swiftshader, the real #issues-import-bcf-file input and a real click on the imported card.
// INCONCLUSIVE, never PASS, when nothing was judged (no Duplex DB, a fixture whose sha256 changed, no topic, the page never became ready).
// Run (shared browser lock):  flock <lock> node viewer/tests/witness_bcf_import.js [--no-page]     Env: BLD_DIR (default ~/bim-ootb/buildings when the tree has no Duplex DB)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), http = require('http'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..');
fs.mkdirSync(path.join(__dirname, 'logs'), { recursive: true });
const LOGF = path.join(__dirname, 'logs', 'w_bcf_import.log'); fs.writeFileSync(LOGF, '');
const out = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); };
const S = (m) => out('§W-BCF-IMPORT ' + m);
let pass = 0, fail = 0, inc = 0;
const chk = (id, ok, info) => { ok ? pass++ : fail++; S((ok ? 'PASS ' : 'FAIL ') + id + (info ? '  ' + info : '')); return ok; };
const incon = (id, why) => { inc++; S('INCONCLUSIVE ' + id + ' — ' + why); };

// erp/ad_attachment.js reads its zip with the browser's DecompressionStream('deflate-raw'); Node before 20.x lacks that format (the same shim as common/door/object_cli.js).
(function shim() {
  let ok = true; try { new CompressionStream('deflate-raw'); new DecompressionStream('deflate-raw'); } catch (e) { ok = false; }
  if (ok) return;
  const zlib = require('zlib'), mk = (fn) => class extends TransformStream { constructor() { const parts = []; super({ transform(c) { parts.push(Buffer.from(c)); }, flush(ctl) { ctl.enqueue(new Uint8Array(fn(Buffer.concat(parts)))); } }); } };
  globalThis.CompressionStream = mk(zlib.deflateRawSync); globalThis.DecompressionStream = mk(zlib.inflateRawSync);
})();
const AA = require(path.join(ROOT, 'erp', 'ad_attachment.js'));
const XML = require(path.join(ROOT, 'pdf', 'invoice_xml.js'));
const BCF_SRC = fs.readFileSync(path.join(ROOT, 'common', 'bcf_read.js'), 'utf8');
const loadReader = (src) => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, TextDecoder, self: undefined, globalThis: {} }); return m.exports; };
const BR = loadReader(BCF_SRC);
const readBcf = async (u8, reader) => (reader || BR).read(await AA.zipParse(u8), { xmlTree: XML.xmlTree });
const MB = require(path.join(ROOT, 'modeller', 'bcf_export.js'));

// ── Duplex, the public resident ──
const DB_NAME = 'Duplex_extracted.db';
const BLD = fs.existsSync(path.join(ROOT, 'buildings', DB_NAME)) ? path.join(ROOT, 'buildings') : (process.env.BLD_DIR || path.join(os.homedir(), 'bim-ootb', 'buildings'));
const DUPLEX = path.join(BLD, DB_NAME);

// scene.js A.ifc2three / A.three2ifc (the formula, written out here as the oracle; the page arm uses the page's own)
const OFF = { x: 12.5, y: -3.25, z: 1.75 };
const three2ifc = (x, y, z) => ({ ix: x + OFF.x, iy: -z + OFF.y, iz: y + OFF.z });
const ifc2three = (ix, iy, iz) => ({ x: ix - OFF.x, y: iz - OFF.z, z: -(iy - OFF.y) });
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const angDeg = (a, b) => { const A = norm(a), B = norm(b); return Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]))) * 180 / Math.PI; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const setEq = (a, b) => { const A = [...new Set(a)].sort(), B = [...new Set(b)].sort(); return JSON.stringify(A) === JSON.stringify(B); };
const PNG = new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A].concat(Array.from({ length: 600 }, (_, i) => (i * 37 + 11) & 255)));

function fieldsOf(t, exp) {   // the 7 RT fields of one topic: [name, ok, detail]
  const pv = t && t.primary >= 0 ? t.viewpoints[t.primary] : null, cam = pv && pv.camera;
  const comments = t ? t.comments.map(c => ({ text: c.text, author: c.author, date: c.date })) : [];
  const dP = cam ? dist(cam.pos, exp.cam.pos) : Infinity, dA = cam ? angDeg(cam.dir, exp.cam.dir) : Infinity;
  return [
    ['title', !!t && t.title === exp.title, JSON.stringify(t && t.title)],
    ['status', !!t && t.status === exp.status, t && t.status],
    ['author', !!t && t.author === exp.author, t && t.author],
    ['date', !!t && t.date === exp.date, t && t.date],
    ['comments', JSON.stringify(comments) === JSON.stringify(exp.comments), 'n=' + comments.length + '/' + exp.comments.length],
    ['camera', dP <= 0.001 && dA <= 0.01, 'dPos=' + (dP * 1000).toFixed(4) + 'mm dDir=' + dA.toExponential(2) + 'deg'],
    ['guids', !!pv && setEq(pv.selection, exp.guids), pv ? pv.selection.length + '/' + exp.guids.length : 'no viewpoint']
  ];
}
function judgeRT(parsed, expected) {   // -> {ok, eq, n, lines}; topics matched by Topic Guid
  let eq = 0, n = 0; const lines = [];
  for (const e of expected) {
    const t = parsed.topics.find(x => x.guid === e.guid), f = fieldsOf(t, e), k = f.filter(x => x[1]).length;
    eq += k; n += f.length; lines.push({ id: e.label, k, of: f.length, bad: f.filter(x => !x[1]).map(x => x[0] + '(' + x[2] + ')'), detail: f.map(x => x[0] + '=' + (x[1] ? 'ok' : 'NO') + '[' + x[2] + ']').join(' ') });
  }
  return { ok: eq === n && n > 0 && parsed.topics.length === expected.length, eq, n, lines };
}

(async function main() {
  if (!fs.existsSync(DUPLEX)) { incon('ALL', 'no Duplex DB at ' + DUPLEX + ' (set BLD_DIR)'); return finish(); }
  const SQL = await require('sql.js')();
  const db = new SQL.Database(fs.readFileSync(DUPLEX));
  const q = (s, a) => { const st = db.prepare(s); st.bind(a || []); const r = []; while (st.step()) r.push(st.get()); st.free(); return r; };
  const duplexGuids = new Set(q('SELECT guid FROM elements_meta').map(r => r[0]));
  const walls = q("SELECT m.guid, m.element_name FROM elements_meta m JOIN element_transforms t USING(guid) WHERE m.ifc_class = 'IfcWallStandardCase' ORDER BY m.guid LIMIT 2");
  const door = q("SELECT m.guid, m.element_name FROM elements_meta m JOIN element_transforms t USING(guid) WHERE m.ifc_class = 'IfcDoor' ORDER BY m.guid LIMIT 1")[0];
  S('DUPLEX db=' + DUPLEX + ' elements=' + duplexGuids.size + ' walls=' + walls.map(w => w[0]).join(',') + ' door=' + (door && door[0]));
  if (walls.length < 2 || !door) { incon('ALL', 'Duplex has no 2 walls + 1 door with transforms'); return finish(); }

  // ───────────────────────────── RT: our own writers -> the reader ─────────────────────────────
  const ctx = { console: { log: (m) => out('  [export] ' + m), warn: () => {} }, TextEncoder, crypto: crypto.webcrypto, Blob, Uint8Array, Uint32Array, DataView, ArrayBuffer, Math, JSON, Date, Array, String, Object,
    BcfWrite: require(path.join(ROOT, 'common', 'bcf_write.js')) };   // the ONE writer (SPEC_COORDINATION §C1): the page loads it beside bcf_export.js
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'viewer', 'bcf_export.js'), 'utf8'), ctx);
  const ISS = [
    { id: 1, type: 'clash', element_guid: walls[0][0], element_b_guid: walls[1][0], element_name: 'Wall <A> & "1"', element_b_name: walls[1][1], element_class: 'IfcWallStandardCase', element_b_class: 'IfcWallStandardCase',
      discipline_pair: 'ARC|ARC', severity: 'Hard clash', overlap_mm: 40, storey: 'Level 1', notes: 'Reroute the duct above the beam\nsecond line <b>&amp;</b>', timestamp: '2026-12-01T08:30:00.000Z',
      camera_pos: JSON.stringify({ x: 4.25, y: 6.5, z: -9.75 }), camera_target: JSON.stringify({ x: 1, y: 1.5, z: -2 }), jpeg_blob: new Blob([PNG], { type: 'image/png' }) },
    { id: 2, type: 'clash', element_guid: walls[1][0], element_b_guid: door[0], element_name: walls[1][1], element_b_name: door[1], element_class: 'IfcWallStandardCase', element_b_class: 'IfcDoor',
      discipline_pair: 'ARC|ARC', severity: 'Soft clash', overlap_mm: 5, storey: 'Level 1', notes: '', timestamp: '2026-12-02T10:00:00.000Z',
      camera_pos: { x: -3, y: 12, z: 7 }, camera_target: { x: 0.5, y: 0, z: 0.25 } },
    { id: 3, element_guid: door[0], element_name: door[1], element_class: 'IfcDoor', discipline: 'ARC', storey: 'Level 1', notes: 'Door swing hits the cabinet', timestamp: '2026-12-03T12:15:00.000Z' }
  ];
  const STAT = {}; STAT[walls[0][0] + '|' + walls[1][0]] = 'Resolved'; STAT[walls[1][0] + '|' + door[0]] = 'Accepted';
  const A = { activeBuilding: 'Duplex', modelOffset: OFF, three2ifc, ifc2three, _clashStatuses: STAT, _clashPairKey: (a, b) => a + '|' + b,
    dbQuery: (s, a) => q(s, a), _getAllIssues: async () => ISS, status: null };
  ctx.setupBcfExport(A);
  const vx = await A.exportBcf({ download: false });
  const vEntries = await AA.zipParse(vx.bytes), vParsed = BR.read(vEntries, { xmlTree: XML.xmlTree });
  // expected, from the issues themselves (the camera through the scene.js formula; titles/status/comment through the exporter's own documented mapping)
  const camOf = (iss) => {
    if (iss.camera_pos) { const p0 = typeof iss.camera_pos === 'string' ? JSON.parse(iss.camera_pos) : iss.camera_pos, t0 = typeof iss.camera_target === 'string' ? JSON.parse(iss.camera_target) : iss.camera_target;
      const P = three2ifc(p0.x, p0.y, p0.z), T = three2ifc(t0.x, t0.y, t0.z); return { pos: [P.ix, P.iy, P.iz], dir: norm([T.ix - P.ix, T.iy - P.iy, T.iz - P.iz]) }; }
    const c = q('SELECT center_x, center_y, center_z FROM element_transforms WHERE guid = ?', [iss.element_guid])[0], d = 7.5 / Math.sqrt(3);   // isometric fallback (bcf_generator.py): (1,-1,1) * 1.5 * 5
    return { pos: [c[0] + d, c[1] - d, c[2] + d], dir: norm([-1, 1, -1]) };
  };
  const vTopics = vParsed.topics.slice().sort((a, b) => (a.date < b.date ? -1 : 1));   // the 3 issues have distinct dates: match topic <- issue by date order
  const vExp = ISS.map((iss, i) => {
    const t = ctx.setupBcfExport && A._bcf._issueToTopic(iss), clash = iss.type === 'clash';
    return { label: 'viewer#' + iss.id, guid: vTopics[i] && vTopics[i].guid, title: t.title, status: t.status, author: 'BIM OOTB Viewer', date: iss.timestamp,
      comments: clash && iss.notes ? [{ text: iss.notes, author: 'BIM OOTB Viewer', date: iss.timestamp }] : [], cam: camOf(iss), guids: clash ? [iss.element_guid, iss.element_b_guid] : [iss.element_guid] };
  });
  S('RT viewer export bytes=' + vx.bytes.length + ' topics=' + vParsed.topics.length + ' version=' + vParsed.version + ' problems=' + vParsed.problems.length + ' statuses=' + vExp.map(e => e.status).join(','));
  const mo = { topicGuid: '0f6b2c1e-9d7a-4c55-8e21-3a4b5c6d7e8f', vpGuid: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d', title: 'Modeller <issue> & "quotes"', author: 'W-BCF-IMPORT', dateIso: '2026-12-04T09:00:00.000Z',
    filename: 'Duplex.ifc', components: [{ ifcGuid: walls[0][0], authoringToolId: 'fid:7' }, { ifcGuid: null, authoringToolId: 'fid:8' }], camera: { pos: [1.5, 2.25, -3.125], dir: norm([0.3, -0.2, 0.9]), up: [0, 1, 0], fov: 55 }, snapshot: PNG };
  const mBytes = MB.buildBcfzip(mo), mParsed = BR.read(await AA.zipParse(mBytes), { xmlTree: XML.xmlTree });
  const mExp = [{ label: 'modeller#1', guid: mo.topicGuid, title: mo.title, status: 'Open', author: mo.author, date: mo.dateIso, comments: [], cam: { pos: mo.camera.pos, dir: mo.camera.dir }, guids: [walls[0][0]] }];
  const rtV = judgeRT(vParsed, vExp), rtM = judgeRT(mParsed, mExp);
  rtV.lines.concat(rtM.lines).forEach(l => S('RT topic=' + l.id + ' fields ' + l.k + '/' + l.of + ' ' + l.detail));
  chk('RT1 viewer export -> import: ' + rtV.eq + ' of ' + rtV.n + ' fields equal over ' + vExp.length + ' topics', rtV.ok);
  chk('RT2 modeller export -> import: ' + rtM.eq + ' of ' + rtM.n + ' fields equal over 1 topic (the component with no IfcGuid is not invented)', rtM.ok);
  const snapV = vParsed.topics.filter(t => t.snapshot), snapOk = snapV.length === 1 && Buffer.compare(Buffer.from(snapV[0].snapshot.bytes), Buffer.from(PNG)) === 0;
  const snapM = mParsed.topics[0] && mParsed.topics[0].snapshot;
  chk('RT3 snapshots: viewer ' + snapV.length + ' of 1 issue with a photo, bytes equal; modeller bytes equal', snapOk && !!snapM && Buffer.compare(Buffer.from(snapM.bytes), Buffer.from(PNG)) === 0, 'viewerSnap=' + snapV.length + ' modellerSnap=' + (snapM ? snapM.bytes.length : 0));

  // ───────────────────────────── RED controls ─────────────────────────────
  const enc = new TextEncoder(), dec = new TextDecoder();
  const rezip = (entries, fn) => A._bcf.zipStore(entries.map(e => ({ name: e.name, bytes: fn(e.name, e.data) || e.data })));
  const withComment = vParsed.topics.find(t => t.comments.length);
  const r1 = rezip(vEntries, (n, d) => n === withComment.folder + '/markup.bcf' ? enc.encode(dec.decode(d).replace(/ {2}<Comment Guid="[^"]+">[\s\S]*?\n {2}<\/Comment>\n/, '')) : null);
  const r1j = judgeRT(BR.read(await AA.zipParse(r1), { xmlTree: XML.xmlTree }), vExp);
  chk('R1 RED one <Comment> dropped -> RT turns red (' + r1j.eq + ' of ' + r1j.n + ', bad: ' + r1j.lines.filter(l => l.bad.length).map(l => l.id + ':' + l.bad.map(b => b.split('(')[0]).join('+')).join(' ') + ')', !r1j.ok && r1j.lines.some(l => l.bad.some(b => /^comments/.test(b))));
  const r2 = rezip(vEntries, (n, d) => n === vParsed.topics[0].folder + '/viewpoint.bcfv' ? enc.encode(dec.decode(d).replace(/(<CameraViewPoint>\s*<X>)([-\d.eE+]+)(<\/X>)/, (m, a, x, b) => a + (Number(x) + 0.002) + b)) : null);
  const r2j = judgeRT(BR.read(await AA.zipParse(r2), { xmlTree: XML.xmlTree }), vExp);
  chk('R2 RED CameraViewPoint X moved 2 mm -> RT turns red (' + r2j.eq + ' of ' + r2j.n + ', bad: ' + r2j.lines.filter(l => l.bad.length).map(l => l.id + ':' + l.bad.join('+')).join(' ') + ')', !r2j.ok && r2j.lines.some(l => l.bad.some(b => /^camera/.test(b))));

  // ───────────────────────────── TP: a file another tool wrote ─────────────────────────────
  const FIX = path.join(__dirname, 'fixtures', 'bcf'), SHA = { 'MaximumInformation.bcf': '4c8b726dbbf14748dc387b56c154ab694add52ff22ca98ab943574d9d2615209', 'OrthogonalCamera.bcf': 'a737090d67f77229c9368dfa672e8534d28aa68680940f743e2ba96f8d0b6773' };
  let unzipOk = true; try { cp.execFileSync('unzip', ['-v'], { stdio: 'ignore' }); } catch (e) { unzipOk = false; }
  const tpGuids = [];
  if (!unzipOk) incon('TP', 'Info-ZIP unzip (the independent oracle) is not installed');
  for (const f of Object.keys(SHA)) {
    if (!unzipOk) break;
    const p = path.join(FIX, f), buf = fs.existsSync(p) ? fs.readFileSync(p) : null;
    if (!buf || crypto.createHash('sha256').update(buf).digest('hex') !== SHA[f]) { incon('TP ' + f, 'fixture absent or its sha256 changed'); continue; }
    const names = cp.execFileSync('unzip', ['-Z1', p]).toString().trim().split('\n');
    const raw = (n) => cp.execFileSync('unzip', ['-p', p, n], { maxBuffer: 1 << 26 });
    const txt = (n) => raw(n).toString('utf8').replace(/\r\n?/g, '\n');
    const one = (s, tag) => { const m = new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>').exec(s); return m ? m[1] : null; };
    const guidsIn = (s, tag) => { const m = new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>').exec(s); return m ? [...m[1].matchAll(/IfcGuid="([^"]+)"/g)].map(x => x[1]) : []; };
    const markups = names.filter(n => /\/markup\.bcf$/.test(n)).sort();
    const parsed = await readBcf(new Uint8Array(buf));
    let topicsOk = 0;
    for (const mk of markups) {
      const folder = mk.slice(0, mk.lastIndexOf('/')), m = txt(mk), t = parsed.topics.find(x => x.folder === folder);
      const vpFiles = [...m.matchAll(/<Viewpoint>([^<]+)<\/Viewpoint>/g)].map(x => x[1]);
      const fields = [];
      fields.push(['title', !!t && t.title === one(m, 'Title')]);
      fields.push(['author', !!t && t.author === one(m, 'CreationAuthor')]);
      fields.push(['date', !!t && t.date === one(m, 'CreationDate')]);
      fields.push(['comments', !!t && t.comments.length === (m.match(/<Comment Guid=/g) || []).length]);
      fields.push(['viewpoints', !!t && t.viewpoints.length === vpFiles.length]);
      let camOk = !!t, selOk = !!t, excOk = !!t;
      for (const vf of vpFiles) {
        const v = txt(folder + '/' + vf), vp = t && t.viewpoints.find(x => x.file === vf);
        const kind = /<OrthogonalCamera>/.test(v) ? 'orthogonal' : /<PerspectiveCamera>/.test(v) ? 'perspective' : null;
        const cvp = one(v, 'CameraViewPoint'), pos = cvp ? ['X', 'Y', 'Z'].map(k => Number(one(cvp, k))) : null;
        camOk = camOk && !!vp && !!vp.camera === !!kind && (!kind || (vp.camera.kind === kind && dist(vp.camera.pos, pos) <= 1e-9));
        selOk = selOk && !!vp && setEq(vp.selection, guidsIn(v, 'Selection'));
        excOk = excOk && !!vp && setEq(vp.visibility.exceptions, guidsIn(v, 'Exceptions'));
      }
      fields.push(['cameras', camOk], ['selection', selOk], ['exceptions', excOk]);
      const pv = t && t.primary >= 0 ? t.viewpoints[t.primary] : null;
      const snapLen = pv && pv.snapshotName ? raw(pv.snapshotName).length : 0;
      fields.push(['snapshot', !!t && (t.snapshot ? t.snapshot.bytes.length : 0) === snapLen && (!pv || !pv.snapshotName || snapLen > 0)]);
      const k = fields.filter(x => x[1]).length; if (k === fields.length) topicsOk++;
      if (pv) pv.selection.concat(pv.visibility.exceptions).forEach(g => tpGuids.push(g));
      S('TP ' + f + ' topic=' + (t ? t.guid : folder) + ' "' + (t && t.title) + '" fields ' + k + '/' + fields.length + ' ' + fields.map(x => x[0] + '=' + (x[1] ? 'ok' : 'NO')).join(' ') +
        (t ? ' comments=' + t.comments.length + ' viewpoints=' + t.viewpoints.length + ' primary=' + t.primary + (pv && pv.camera ? ' cam=' + pv.camera.kind + '@' + pv.camera.pos.join(',') : '') + ' sel=' + (pv ? pv.selection.length : 0) + ' exc=' + (pv ? pv.visibility.exceptions.length : 0) + ' snapshotB=' + (t.snapshot ? t.snapshot.bytes.length : 0) : ''));
    }
    chk('TP ' + f + ': ' + topicsOk + ' of ' + markups.length + ' topics parsed with every field equal to the Info-ZIP oracle (version ' + parsed.version + ', problems ' + parsed.problems.length + ')', markups.length > 0 && topicsOk === markups.length && parsed.topics.length === markups.length);
  }
  if (tpGuids.length) {
    const uniq = [...new Set(tpGuids)], indep = uniq.filter(g => duplexGuids.has(g));
    const res = BR.resolve(uniq, duplexGuids);
    chk('TP-RES third-party GUIDs vs Duplex: ' + res.resolved.length + ' of ' + uniq.length + ' resolved, ' + res.unresolved.length + ' UNRESOLVED (independent intersection = ' + indep.length + ')', setEq(res.resolved, indep) && res.resolved.length + res.unresolved.length === uniq.length && res.resolved.every(g => duplexGuids.has(g)));
    const MUT = BCF_SRC.replace('(has(g) ? r.resolved : r.unresolved).push(g);', '(true ? r.resolved : r.unresolved).push(g);');
    const r3 = MUT !== BCF_SRC ? loadReader(MUT).resolve(uniq, duplexGuids) : null;
    chk('R3 RED a resolver that matches every GUID -> TP-RES turns red (' + (r3 ? r3.resolved.length + ' "resolved" vs independent ' + indep.length : 'mutation did not apply') + ')', !!r3 && !setEq(r3.resolved, indep));
  } else if (unzipOk) incon('TP-RES', 'no third-party GUID was read');

  // ───────────────────────────── PAGE: the end of the chain ─────────────────────────────
  if (process.argv.includes('--no-page')) incon('PAGE', '--no-page');
  else await page(walls, duplexGuids);
  return finish();
})().catch(e => { S('FAIL harness ' + (e && e.stack || e)); fail++; finish(); });

async function page(walls, duplexGuids) {
  let puppeteer; try { puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e) { incon('PAGE', 'puppeteer not found'); return; }
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.db': 'application/octet-stream', '.png': 'image/png', '.svg': 'image/svg+xml', '.sql': 'text/plain' };
  const server = http.createServer((qq, r) => {
    let p = decodeURIComponent(qq.url.split('?')[0]); if (p === '/') p = '/viewer/viewer.html';
    let f = path.join(ROOT, p); if (!fs.existsSync(f) && /^\/buildings\//.test(p)) f = path.join(BLD, p.slice('/buildings/'.length));
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end('404 ' + p); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(b); });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 240000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'wbcfimp-'));
  try {
    const pg = await br.newPage(); await pg.setViewport({ width: 1400, height: 900 });
    const slog = [], errs = []; pg.on('console', m => { const t = m.text(); if (/§BCF|§FOCUS_ELEM|§FILTER_GUIDS|§LAZY name=bcfimport|§LOAD_FAIL/.test(t)) { slog.push(t); out('  [page] ' + t.slice(0, 400)); } }); pg.on('pageerror', e => errs.push(String(e.message).slice(0, 200)));
    await pg.goto(base + '/viewer/viewer.html?db=buildings/Duplex_extracted.db', { waitUntil: 'domcontentloaded', timeout: 120000 });
    const ready = await pg.waitForFunction(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length && APP.streaming === false && APP.lazy && APP.camera && APP.controls && window.HistoryTap && APP.three2ifc), { timeout: 180000, polling: 500 }).then(() => true, () => false);
    if (!ready) { incon('PAGE', 'the Duplex page never became ready (errors: ' + errs.slice(0, 3).join(' | ') + ')'); return; }
    const waitLog = async (re, from, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 60000)) { const hit = slog.slice(from).find(l => re.test(l)); if (hit) return hit; await new Promise(r => setTimeout(r, 100)); } return null; };
    const settled = () => pg.waitForFunction(() => { const p = APP.camera.position, k = p.x.toFixed(6) + p.y.toFixed(6) + p.z.toFixed(6); const s = window.__wbcfSettle || (window.__wbcfSettle = { k: '', n: 0 }); if (s.k === k) s.n++; else { s.k = k; s.n = 0; } return s.n >= 5; }, { timeout: 30000, polling: 100 }).then(() => pg.evaluate(() => { window.__wbcfSettle = null; }));
    await settled();
    // 1. one issue with a KNOWN camera (the page's own, as clash_snag.js stores it) on two real Duplex walls, exported by the real APP.exportBcf
    const orig = await pg.evaluate(async (wa, wb, png) => {
      const p = APP.camera.position, t = APP.controls.target, cam = { pos: [p.x, p.y, p.z], tgt: [t.x, t.y, t.z] };
      const db = await APP._openIssuesDB(); let tx = db.transaction('issues', 'readwrite'); tx.objectStore('issues').clear();
      tx.objectStore('issues').add({ type: 'clash', element_guid: wa, element_b_guid: wb, element_name: 'Wall A', element_b_name: 'Wall B', element_class: 'IfcWallStandardCase', element_b_class: 'IfcWallStandardCase',
        discipline_pair: 'ARC|ARC', severity: 'Hard clash', storey: '', notes: 'W-BCF-IMPORT page note', timestamp: '2026-12-05T07:00:00.000Z', building: APP.activeBuilding || '',
        camera_pos: JSON.stringify({ x: p.x, y: p.y, z: p.z }), camera_target: JSON.stringify({ x: t.x, y: t.y, z: t.z }), jpeg_blob: new Blob([new Uint8Array(png)], { type: 'image/png' }) });
      await new Promise(r => { tx.oncomplete = r; });
      const res = await APP.exportBcf({ download: false }); let b64 = ''; const u8 = res.bytes, CH = 32766;
      for (let i = 0; i < u8.length; i += CH) b64 += btoa(String.fromCharCode.apply(null, u8.subarray(i, Math.min(i + CH, u8.length))));
      tx = db.transaction('issues', 'readwrite'); tx.objectStore('issues').clear(); await new Promise(r => { tx.oncomplete = r; }); db.close();
      return { cam, b64, building: APP.activeBuilding || '' };
    }, walls[0][0], walls[1][0], Array.from(PNG));
    const own = path.join(TMP, 'Duplex_own.bcfzip'); fs.writeFileSync(own, Buffer.from(orig.b64, 'base64'));
    // 2. move the camera away (so a restore that does nothing is caught), then import through the real file input
    await pg.evaluate(() => { APP.camera.position.set(APP.camera.position.x + 7, APP.camera.position.y + 4, APP.camera.position.z - 6); APP.controls.target.set(APP.controls.target.x - 3, APP.controls.target.y, APP.controls.target.z + 2); APP.controls.update(); });
    await settled();
    const moved = await pg.evaluate(() => [APP.camera.position.x, APP.camera.position.y, APP.camera.position.z]);
    const awayM = dist(moved, orig.cam.pos);
    let mark = slog.length;
    await (await pg.$('#issues-import-bcf-file')).uploadFile(own);
    const impLine = await waitLog(/^§BCF_IMPORT file=/, mark, 60000);
    chk('P1 the real file input imported our own export: ' + (impLine ? impLine.replace(/^§BCF_IMPORT /, '').slice(0, 220) : 'no §BCF_IMPORT line'), !!impLine && /topics=1 /.test(impLine) && /sel=2 sel_resolved=2 sel_unresolved=0/.test(impLine));
    // 3. open the Issue Log, CLICK the imported card
    await pg.evaluate(() => { if (!document.getElementById('issues-panel').classList.contains('active')) window.toggleIssues(); });
    const card = await pg.waitForSelector('#issues-list .issue-bcf[data-bcf-topic]', { timeout: 30000 }).catch(() => null);
    if (!card) { chk('P2 the imported issue is listed', false, 'no .issue-bcf card'); return; }
    mark = slog.length; await card.click();
    const rl = await waitLog(/^§BCF_RESTORE topic=/, mark, 30000);
    await settled();
    const st = await pg.evaluate(async () => {
      const p = APP.camera.position, t = APP.controls.target, rows = (await APP._getAllIssues()).filter(i => i.kind === 'bcf');
      return { pos: [p.x, p.y, p.z], tgt: [t.x, t.y, t.z], fov: APP.camera.fov, focused: (APP.focusedGuids || []).slice(), filter: APP.activeGuidFilter ? APP.activeGuidFilter.size : null,
        rows: rows.map(r => ({ title: r.bcf.title, status: r.bcf.status, author: r.bcf.author, date: r.bcf.date, comments: r.bcf.comments.map(c => c.text), snap: r.jpeg_blob ? r.jpeg_blob.size : 0, building: r.building, listStatus: r.status })) };
    });
    const dP = dist(st.pos, orig.cam.pos), dA = angDeg([st.tgt[0] - st.pos[0], st.tgt[1] - st.pos[1], st.tgt[2] - st.pos[2]], [orig.cam.tgt[0] - orig.cam.pos[0], orig.cam.tgt[1] - orig.cam.pos[1], orig.cam.tgt[2] - orig.cam.pos[2]]);
    S('PAGE own: away_before_click=' + awayM.toFixed(3) + 'm restore=' + (rl || 'none').slice(0, 300));
    if (awayM < 1) incon('P2', 'the camera was not moved away before the click (NO-OP risk)');
    else chk('P2 click -> camera back: position ' + (dP * 1000).toFixed(4) + ' mm (<= 1), direction ' + dA.toExponential(2) + ' deg (<= 0.01), fov ' + st.fov, !!rl && dP <= 0.001 && dA <= 0.01 && st.fov === 60);
    chk('P3 click -> selection = the 2 walls: focusedGuids ' + st.focused.length + ' ' + JSON.stringify(st.focused), setEq(st.focused, [walls[0][0], walls[1][0]]));
    const r0 = st.rows[0] || {};
    chk('P4 the stored issue row: title/status/author/date/comment/snapshot', st.rows.length === 1 && r0.title === 'Clash: Wall A vs Wall B' && r0.status === 'Open' && r0.author === 'BIM OOTB Viewer' && r0.date === '2026-12-05T07:00:00.000Z' &&
      JSON.stringify(r0.comments) === JSON.stringify(['W-BCF-IMPORT page note']) && r0.snap === PNG.length && r0.building === orig.building, JSON.stringify(r0));
    // 4. the third-party file on the same page: unresolved GUIDs counted, click puts the camera at the file's numbers, nothing selected, nothing hidden
    const tp = path.join(__dirname, 'fixtures', 'bcf', 'MaximumInformation.bcf');
    mark = slog.length;
    await (await pg.$('#issues-import-bcf-file')).uploadFile(tp);
    const tl = await waitLog(/^§BCF_IMPORT file=MaximumInformation/, mark, 60000);
    const nUnres = slog.slice(mark).filter(l => /^§BCF_IMPORT_UNRESOLVED topic=7ddc3ef0/.test(l)).length;
    const indep = ['0cSRUx$EX1NRjqiKcYQ$a0', '1jQQiGIAnFzxOUzrdmJYDS', '0fdpeZZEX3FwJ7x0ox5kzF', '23Zwlpd71EyvHlH6OZ77nK', '1OpjQ1Nlv4sQuTxfUC_8zS'].filter(g => duplexGuids.has(g)).length;
    chk('P5 third-party import on Duplex: ' + (tl ? tl.replace(/^§BCF_IMPORT /, '').slice(0, 200) : 'no line') + ' · unresolved lines=' + nUnres + ' (independent in-Duplex count = ' + indep + ')',
      !!tl && /topics=2 /.test(tl) && /sel=5 sel_resolved=0 sel_unresolved=5/.test(tl) && /vis_exc=5 vis_exc_resolved=0/.test(tl) && nUnres === 10 && indep === 0);
    await pg.evaluate(() => window._issueBackToList && window._issueBackToList());
    const tcard = await pg.waitForSelector('#issues-list .issue-bcf[data-bcf-topic="7ddc3ef0-0ab7-43f1-918a-45e38b42369c"]', { timeout: 30000 }).catch(() => null);
    if (!tcard) { chk('P6 the third-party topic is listed', false); return; }
    mark = slog.length; await tcard.click();
    const tr = await waitLog(/^§BCF_RESTORE topic=7ddc3ef0/, mark, 30000);
    await settled();
    const s2 = await pg.evaluate(() => { const p = APP.camera.position, t = APP.controls.target, P = APP.three2ifc(p.x, p.y, p.z), T = APP.three2ifc(t.x, t.y, t.z);
      return { pos: [P.ix, P.iy, P.iz], dir: [T.ix - P.ix, T.iy - P.iy, T.iz - P.iz], focused: (APP.focusedGuids || []).length, filter: APP.activeGuidFilter ? APP.activeGuidFilter.size : null }; });
    const want = { pos: [-47.18794250488281, 43.829200744628906, 10.666350364685059], dir: [0.6745243072509766, -0.6599355936050415, -0.33091068267822266] };   // Viewpoint_fc4019d7 (Index 0 = the primary), read from the file
    const d2 = dist(s2.pos, want.pos), a2 = angDeg(s2.dir, want.dir);
    S('PAGE third-party restore=' + (tr || 'none').slice(0, 300));
    chk('P6 click third-party issue -> camera at the file\'s numbers (three2ifc read-back): position ' + (d2 * 1000).toFixed(4) + ' mm, direction ' + a2.toExponential(2) + ' deg; selected ' + s2.focused + '; visibility not applied (filter ' + s2.filter + ')',
      !!tr && d2 <= 0.001 && a2 <= 0.01 && s2.focused === 0 && s2.filter === null && /vis=false:0\/5:skipped_unresolved/.test(tr));
    if (errs.length) S('PAGE pageerrors=' + errs.length + ' first=' + errs.slice(0, 2).join(' | '));
  } finally { await br.close(); server.close(); }
}

function finish() {
  const verdict = fail ? 'FAIL' : (pass === 0 || inc ? (pass ? 'INCONCLUSIVE' : 'INCONCLUSIVE') : 'PASS');
  S('VERDICT ' + verdict + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc);
  process.exitCode = fail ? 1 : (verdict === 'PASS' ? 0 : 2);
}
