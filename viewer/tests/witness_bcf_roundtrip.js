#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-BCF-ROUNDTRIP (bim-ootb prompts/SPEC_COORDINATION.md §C1). READ THE LOG after every run: viewer/tests/logs/w_bcf_roundtrip.log (the §W-BCF-ROUNDTRIP lines are the
// result, not the exit code). INCONCLUSIVE, never PASS, when nothing was judged.
// ISSUES IT PROVES OR DISPROVES:
//   (1) re-exporting an imported BCF issue loses its title, comments, author, dates and Topic Guid (the consultant's tool sees a new topic, not its own);
//   (2) clipping planes and colouring of an imported viewpoint are read by nobody;
//   (3) two BCF writers (viewer/bcf_export.js + modeller/bcf_export.js) carry the same zip / CRC / XML code;
//   (4) what our writer emits is not valid BCF 2.1 (markup.xsd / visinfo.xsd).
// ARMS (the oracle is never our own JS: Python stdlib zipfile + xml.etree via tools/bcf_leaves.py, the BCF 2.1 XSD via xmlschema, Info-ZIP):
//   RT-TP   buildingSMART MaximumInformation.bcf (CC BY-ND 4.0, fixtures/bcf/NOTICE.md) -> the REAL importer (viewer/bcf_import.js) -> the REAL exporter (viewer/bcf_export.js +
//           common/bcf_write.js): per topic folder, X of N leaves (every attribute + leaf text of every XML file, sha256 of every other file) equal in the re-export.
//   RT-EDIT the user marks one imported issue Fixed: the re-export differs from the original in EXACTLY Topic@TopicStatus (-> Resolved) + Topic/ModifiedDate + Topic/ModifiedAuthor.
//   RT-OWN  our own issues: export -> import -> export -> the second archive's topic folders equal the first's, leaf for leaf.
//   XSD     every markup.bcf / .bcfv our two apps WRITE (Viewer issues, Modeller topic, the edited markup) is valid against IfcOpenShell's copy of the BCF 2.1 XSD.
//   CLIP-R  the reader returns MaximumInformation's ClippingPlanes and Coloring equal to the oracle (numbers exact, GUID sets equal).
//   ONE     the BCF XML templates + zip writer exist in ONE file (common/bcf_write.js): no other viewer/ modeller/ common/ source carries "<VisualizationInfo" or a STORE-zip writer.
//   PAGE    real viewer.html?db=buildings/Duplex_extracted.db: a BCF with 2 clipping planes + colouring on real Duplex walls is imported through the real file input and its card
//           CLICKED; renderer.clippingPlanes equal the expected planes (normal = -Direction in the scene frame, computed HERE from the file's numbers and the page's modelOffset, <= 1e-9),
//           and the tint owner holds the coloured walls with the file's colour.
//   RED     R1 one <Comment> dropped from the re-export -> RT-TP red · R2 a plane judged with the Direction NOT negated -> PAGE clip red · R3 an edit that also touched the Title -> RT-EDIT red.
// Run (shared browser lock): flock <lock> node viewer/tests/witness_bcf_roundtrip.js [--no-page]     Env: BLD_DIR (Duplex DB), DXF2BIM_PY (python with xmlschema)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), http = require('http'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..');
fs.mkdirSync(path.join(__dirname, 'logs'), { recursive: true });
const LOGF = path.join(__dirname, 'logs', 'w_bcf_roundtrip.log'); fs.writeFileSync(LOGF, '');
const out = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); };
const S = (m) => out('§W-BCF-ROUNDTRIP ' + m);
let pass = 0, fail = 0, inc = 0;
const chk = (id, ok, info) => { ok ? pass++ : fail++; S((ok ? 'PASS ' : 'FAIL ') + id + (info ? '  ' + info : '')); return ok; };
const incon = (id, why) => { inc++; S('INCONCLUSIVE ' + id + ' — ' + why); };
(function shim() {   // erp/ad_attachment.js unzips with DecompressionStream('deflate-raw'): the same shim as witness_bcf_import.js for an older node
  let ok = true; try { new CompressionStream('deflate-raw'); new DecompressionStream('deflate-raw'); } catch (e) { ok = false; }
  if (ok) return;
  const zlib = require('zlib'), mk = (fn) => class extends TransformStream { constructor() { const parts = []; super({ transform(c) { parts.push(Buffer.from(c)); }, flush(ctl) { ctl.enqueue(new Uint8Array(fn(Buffer.concat(parts)))); } }); } };
  globalThis.CompressionStream = mk(zlib.deflateRawSync); globalThis.DecompressionStream = mk(zlib.inflateRawSync);
})();
const AA = require(path.join(ROOT, 'erp', 'ad_attachment.js'));
const XML = require(path.join(ROOT, 'pdf', 'invoice_xml.js')); globalThis.InvoiceXml = XML;   // bcf_read.js finds the ONE XML reader at call time, as in the page
const BR = require(path.join(ROOT, 'common', 'bcf_read.js'));
let BW = null; try { BW = require(path.join(ROOT, 'common', 'bcf_write.js')); } catch (e) { BW = null; }
const MB = require(path.join(ROOT, 'modeller', 'bcf_export.js'));
const PY = process.env.DXF2BIM_PY || (fs.existsSync(path.join(os.homedir(), '.venvs', 'dxf2bim-dev', 'bin', 'python')) ? path.join(os.homedir(), '.venvs', 'dxf2bim-dev', 'bin', 'python') : 'python3');
const XSD_DIR = process.env.BCF_XSD_DIR || path.join(os.homedir(), 'IfcOpenShell', 'src', 'bcf', 'bcf', 'v2', 'xsd');
const FIX = path.join(__dirname, 'fixtures', 'bcf', 'MaximumInformation.bcf'), FIX_SHA = '4c8b726dbbf14748dc387b56c154ab694add52ff22ca98ab943574d9d2615209';
const DB_NAME = 'Duplex_extracted.db';
const BLD = fs.existsSync(path.join(ROOT, 'buildings', DB_NAME)) ? path.join(ROOT, 'buildings') : (process.env.BLD_DIR || path.join(os.homedir(), 'bim-ootb', 'buildings'));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'wbcfrt-'));
const PNG = new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A].concat(Array.from({ length: 400 }, (_, i) => (i * 29 + 7) & 255)));
const OFF = { x: 12.5, y: -3.25, z: 1.75 };
const three2ifc = (x, y, z) => ({ ix: x + OFF.x, iy: -z + OFF.y, iz: y + OFF.z }), ifc2three = (ix, iy, iz) => ({ x: ix - OFF.x, y: iz - OFF.z, z: -(iy - OFF.y) });

// ── the oracle: Python stdlib reads an archive into {folder: {file: {leaf: value}}} ──
function leavesOf(bytes, tag) { const f = path.join(TMP, tag + '.bcfzip'); fs.writeFileSync(f, Buffer.from(bytes)); return JSON.parse(cp.execFileSync('python3', ['-I', path.join(__dirname, 'tools', 'bcf_leaves.py'), f], { maxBuffer: 1 << 26 }).toString()); }
function compareFolder(a, b) {   // -> {n, eq, diff:[file+leaf]}: every leaf of a (the original) looked up in b
  let n = 0, eq = 0; const diff = [];
  Object.keys(a || {}).forEach((file) => Object.keys(a[file]).forEach((leaf) => { n++; const v = b && b[file] ? b[file][leaf] : undefined; if (v === a[file][leaf]) eq++; else diff.push(file + leaf + ' ' + String(JSON.stringify(a[file][leaf])).slice(0, 40) + '->' + String(JSON.stringify(v)).slice(0, 40)); }));
  Object.keys(b || {}).forEach((file) => Object.keys(b[file]).forEach((leaf) => { if (!a || !a[file] || !(leaf in a[file])) diff.push('+' + file + leaf); }));
  return { n, eq, diff };
}
// ── the REAL importer + exporter, each in a vm with a stand-in A (IndexedDB faked as an in-memory store; no DOM) ──
function fakeStore() {
  const rows = {}; let seq = 0;
  const open = async () => ({ close() {}, transaction() { const tx = { objectStore() { return {
    put(r) { const q = {}; rows[r.id] = r; setTimeout(() => { q.result = r.id; if (q.onsuccess) q.onsuccess(); }, 0); return q; },
    add(r) { const q = {}; r.id = ++seq; rows[r.id] = r; setTimeout(() => { q.result = r.id; if (q.onsuccess) q.onsuccess(); }, 0); return q; },
    clear() { Object.keys(rows).forEach((k) => delete rows[k]); return {}; } }; } }; setTimeout(() => { if (tx.oncomplete) tx.oncomplete(); }, 5); return tx; } });
  return { rows, open, all: async () => Object.keys(rows).map((k) => rows[k]) };
}
function viewerApp(issuesFn, opts) {
  const A = Object.assign({ activeBuilding: 'Duplex', modelOffset: OFF, three2ifc, ifc2three, _clashStatuses: {}, _clashPairKey: (a, b) => a + '|' + b, dbQuery: () => [], status: null, _getAllIssues: issuesFn }, opts || {});
  const ctx = { console: { log: (m) => { if (/§BCF/.test(m)) out('  [app] ' + String(m).slice(0, 300)); }, warn: () => {} }, TextEncoder, TextDecoder, crypto: crypto.webcrypto, Blob, Uint8Array, Uint32Array, DataView, ArrayBuffer, Math, JSON, Date, Array, String, Object, Number, Set, Promise, setTimeout,
    BcfWrite: BW, window: { AdAttachment: AA, BcfRead: BR, InvoiceXml: XML }, document: { getElementById: () => null } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'viewer', 'bcf_export.js'), 'utf8'), ctx); ctx.setupBcfExport(A);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'viewer', 'bcf_import.js'), 'utf8'), ctx); ctx.setupBcfImport(A);
  return A;
}
function xsdCheck(files) {   // [{name, text}] -> [{name, ok, err}] through xmlschema (python) against the BCF 2.1 XSD
  if (!fs.existsSync(path.join(XSD_DIR, 'markup.xsd'))) return null;
  const list = files.map((f, i) => { const p = path.join(TMP, 'x' + i + (/\.bcfv$/.test(f.name) ? '.bcfv' : '.bcf')); fs.writeFileSync(p, f.text); return [f.name, p, /\.bcfv$/.test(f.name) ? 'visinfo.xsd' : 'markup.xsd']; });
  const py = 'import sys, json, xmlschema\nd = sys.argv[1]; L = json.loads(sys.argv[2]); out = []\nfor n, p, x in L:\n    s = xmlschema.XMLSchema(d + "/" + x)\n    try:\n        s.validate(p); out.append([n, True, ""])\n    except Exception as e:\n        out.append([n, False, str(e).split("\\n")[0][:200]])\nprint(json.dumps(out))';
  try { return JSON.parse(cp.execFileSync(PY, ['-I', '-c', py, XSD_DIR, JSON.stringify(list)], { maxBuffer: 1 << 24 }).toString()).map((r) => ({ name: r[0], ok: r[1], err: r[2] })); }
  catch (e) { S('XSD python failed: ' + String(e.message).slice(0, 200)); return null; }
}
const sha = (b) => crypto.createHash('sha256').update(Buffer.from(b)).digest('hex');
const setEq = (a, b) => JSON.stringify([...new Set(a)].sort()) === JSON.stringify([...new Set(b)].sort());

(async function main() {
  if (!BW) chk('ONE-0 common/bcf_write.js exists', false, 'not on disk (the shared writer is absent)');
  // ───────────── RT-TP: the third-party file comes back as it came in ─────────────
  const fx = fs.existsSync(FIX) ? fs.readFileSync(FIX) : null;
  if (!fx || sha(fx) !== FIX_SHA) incon('RT-TP', 'fixture missing or its sha256 changed');
  else {
    const st = fakeStore(), A = viewerApp(st.all, { _openIssuesDB: st.open });
    let rex = null;
    try { await A.importBcfBytes(new Uint8Array(fx), 'MaximumInformation.bcf'); rex = await A.exportBcf({ download: false, xmlTree: XML.xmlTree }); } catch (e) { S('RT-TP harness ' + e.message); }
    const L0 = leavesOf(fx, 'orig');
    const topics = Object.keys(L0).filter((k) => k && L0[k]['markup.bcf']);
    if (!rex) chk('RT-TP import -> export ran', false, 'no archive');
    else {
      const L1 = leavesOf(rex.bytes, 'rex');
      let N = 0, X = 0; const bad = [];
      topics.forEach((f) => { const c = compareFolder(L0[f], L1[f]); N += c.n; X += c.eq; S('RT-TP topic=' + f + ' leaves ' + c.eq + '/' + c.n + (c.diff.length ? ' diff=' + c.diff.slice(0, 6).join(' | ') : '')); if (c.diff.length) bad.push(f); });
      const extra = Object.keys(L1).filter((k) => k && !L0[k]);
      chk('RT-TP MaximumInformation.bcf import -> re-export: ' + X + ' of ' + N + ' leaves equal over ' + topics.length + ' topics (every attribute, leaf text and file the topic folders carry)', N > 0 && X === N && !bad.length && !extra.length, extra.length ? 'topics minted that were not in the file: ' + extra.join(',') : '');
      // R1 RED: the judge sees one comment dropped
      const ent = await AA.zipParse(rex.bytes), dec = new TextDecoder(), enc = new TextEncoder();
      const mut = BW ? BW.zipStore(ent.map((e) => ({ name: e.name, bytes: /7ddc3ef0[^/]*\/markup\.bcf$/.test(e.name) ? enc.encode(dec.decode(e.data).replace(/ {2}<Comment Guid="a12766c2[\s\S]*?\n {2}<\/Comment>\r?\n/, '')) : e.data }))) : null;
      const c1 = mut ? compareFolder(L0[topics[0]], leavesOf(mut, 'r1')[topics[0]]) : null;
      chk('R1 RED one <Comment> dropped from the re-export -> RT-TP judge says ' + (c1 ? c1.eq + ' of ' + c1.n : 'n/a'), !!c1 && c1.eq < c1.n);
      // RT-EDIT: the user marks the first topic Fixed in the Viewer
      const row = Object.values(st.rows).find((r) => r.bcf && r.bcf.guid === '7ddc3ef0-0ab7-43f1-918a-45e38b42369c');
      if (!row) incon('RT-EDIT', 'imported row not found');
      else {
        row.status = 'fixed'; row.status_changed_at = '2026-12-14T09:30:00.000Z';
        let ed = null; try { ed = await A.exportBcf({ download: false, xmlTree: XML.xmlTree }); } catch (e) { S('RT-EDIT harness ' + e.message); }
        const L2 = ed ? leavesOf(ed.bytes, 'edit') : {}, f = '7ddc3ef0-0ab7-43f1-918a-45e38b42369c', c2 = compareFolder(L0[f], L2[f]);
        const want = ['markup.bcf/Markup[1]/Topic[1]@TopicStatus', 'markup.bcf/Markup[1]/Topic[1]/ModifiedDate[1]#text', 'markup.bcf/Markup[1]/Topic[1]/ModifiedAuthor[1]#text'];
        const changed = c2.diff.map((d) => d.split(' ')[0]);
        const vals = L2[f] && L2[f]['markup.bcf'] ? [L2[f]['markup.bcf']['/Markup[1]/Topic[1]@TopicStatus'], L2[f]['markup.bcf']['/Markup[1]/Topic[1]/ModifiedDate[1]#text']] : [];
        S('RT-EDIT changed=' + JSON.stringify(changed) + ' values=' + JSON.stringify(vals));
        chk('RT-EDIT marked Fixed -> the re-export differs in exactly TopicStatus + ModifiedDate + ModifiedAuthor (' + c2.eq + ' of ' + c2.n + ' leaves equal)', setEq(changed, want) && changed.length === 3 && vals[0] === 'Resolved' && vals[1] === '2026-12-14T09:30:00.000Z');
        const r3 = changed.concat(['markup.bcf/Markup[1]/Topic[1]/Title[1]#text']);
        chk('R3 RED an edit that also touched the Title -> RT-EDIT judge says FAIL', !setEq(r3, want));
        const ents = ed ? await AA.zipParse(ed.bytes) : [], mk = ents.find((e) => e.name === f + '/markup.bcf');
        if (mk) global.__editedMarkup = dec.decode(mk.data);
      }
      // CLIP-R: the reader's clipping + colouring vs the oracle
      const parsed = BR.read(await AA.zipParse(new Uint8Array(fx)), { xmlTree: XML.xmlTree }), t = parsed.topics.find((x) => x.guid === '7ddc3ef0-0ab7-43f1-918a-45e38b42369c');
      let cOk = 0, cN = 0;
      Object.keys(L0[f0()]).filter((k) => /\.bcfv$/.test(k)).forEach((file) => {
        const leaf = L0[f0()][file], vp = t && t.viewpoints.find((v) => v.file === file); cN++;
        const planes = []; for (let i = 1; leaf['/VisualizationInfo[1]/ClippingPlanes[1]/ClippingPlane[' + i + ']/Location[1]/X[1]#text'] != null; i++) {
          const g = (p, a) => Number(leaf['/VisualizationInfo[1]/ClippingPlanes[1]/ClippingPlane[' + i + ']/' + p + '[1]/' + a + '[1]#text']);
          planes.push({ location: ['X', 'Y', 'Z'].map((a) => g('Location', a)), direction: ['X', 'Y', 'Z'].map((a) => g('Direction', a)) });
        }
        const colors = []; for (let i = 1; leaf['/VisualizationInfo[1]/Components[1]/Coloring[1]/Color[' + i + ']@Color'] != null; i++) {
          const gs = []; for (let j = 1; leaf['/VisualizationInfo[1]/Components[1]/Coloring[1]/Color[' + i + ']/Component[' + j + ']@IfcGuid'] != null; j++) gs.push(leaf['/VisualizationInfo[1]/Components[1]/Coloring[1]/Color[' + i + ']/Component[' + j + ']@IfcGuid']);
          colors.push({ color: leaf['/VisualizationInfo[1]/Components[1]/Coloring[1]/Color[' + i + ']@Color'], guids: gs });
        }
        const ok = !!vp && JSON.stringify(vp.clipping || null) === JSON.stringify(planes) && JSON.stringify((vp.coloring || []).map((c) => ({ color: c.color, guids: c.guids }))) === JSON.stringify(colors);
        if (ok) cOk++;
        S('CLIP-R ' + file + ' oracle planes=' + planes.length + ' colors=' + colors.map((c) => c.color + 'x' + c.guids.length).join(',') + ' reader planes=' + (vp && vp.clipping ? vp.clipping.length : 'none') + ' colors=' + (vp && vp.coloring ? vp.coloring.map((c) => c.color + 'x' + c.guids.length).join(',') : 'none') + ' ' + (ok ? 'equal' : 'DIFFERENT'));
      });
      function f0() { return '7ddc3ef0-0ab7-43f1-918a-45e38b42369c'; }
      chk('CLIP-R reader ClippingPlanes + Coloring equal to the oracle: ' + cOk + ' of ' + cN + ' viewpoints', cN > 0 && cOk === cN);
    }
  }

  // ───────────── RT-OWN + XSD: our own issues ─────────────
  const ISS = [
    { id: 1, type: 'clash', element_guid: '2O2Fr$t4X7Zf8NOew3FNtn', element_b_guid: '2O2Fr$t4X7Zf8NOew3FNqI', element_name: 'Wall <A> & "1"', element_b_name: 'Wall B', element_class: 'IfcWallStandardCase', element_b_class: 'IfcWallStandardCase',
      discipline_pair: 'ARC|ARC', severity: 'Hard clash', overlap_mm: 40, storey: 'Level 1', notes: 'Reroute\nsecond line <b>&amp;</b>', timestamp: '2026-12-01T08:30:00.000Z',
      camera_pos: JSON.stringify({ x: 4.25, y: 6.5, z: -9.75 }), camera_target: JSON.stringify({ x: 1, y: 1.5, z: -2 }), jpeg_blob: new Blob([PNG], { type: 'image/png' }) },
    { id: 2, element_guid: '2O2Fr$t4X7Zf8NOew3FKau', element_name: 'Wall C', element_class: 'IfcWall', discipline: 'ARC', storey: 'Level 1', notes: 'Note on a wall', timestamp: '2026-12-03T12:15:00.000Z',
      camera_pos: { x: -3, y: 12, z: 7 }, camera_target: { x: 0.5, y: 0, z: 0.25 } }
  ];
  let own1 = null; try { own1 = await viewerApp(async () => ISS).exportBcf({ download: false }); } catch (e) { S('RT-OWN harness ' + e.message); }
  if (!own1) chk('RT-OWN first export ran', false);
  else {
    const st = fakeStore(), A = viewerApp(st.all, { _openIssuesDB: st.open });
    await A.importBcfBytes(own1.bytes, 'own.bcfzip');
    const own2 = await A.exportBcf({ download: false, xmlTree: XML.xmlTree });
    const La = leavesOf(own1.bytes, 'own1'), Lb = leavesOf(own2.bytes, 'own2'), fs1 = Object.keys(La).filter((k) => k);
    let N = 0, X = 0; fs1.forEach((f) => { const c = compareFolder(La[f], Lb[f]); N += c.n; X += c.eq; if (c.diff.length) S('RT-OWN topic=' + f + ' diff=' + c.diff.slice(0, 4).join(' | ')); });
    chk('RT-OWN our issues export -> import -> export: ' + X + ' of ' + N + ' leaves equal over ' + fs1.length + ' topics (same Topic Guids: ' + setEq(fs1, Object.keys(Lb).filter((k) => k)) + ')', N > 0 && X === N && setEq(fs1, Object.keys(Lb).filter((k) => k)));
    const ent = await AA.zipParse(own1.bytes), dec = new TextDecoder();
    const files = ent.filter((e) => /(markup\.bcf|\.bcfv)$/.test(e.name)).map((e) => ({ name: 'viewer:' + e.name, text: dec.decode(e.data) }));
    const mz = MB.buildBcfzip({ topicGuid: '0f6b2c1e-9d7a-4c55-8e21-3a4b5c6d7e8f', vpGuid: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d', title: 'Modeller <issue> & "quotes"', author: 'W-BCF-ROUNDTRIP', dateIso: '2026-12-04T09:00:00.000Z',
      filename: 'Duplex.ifc', components: [{ ifcGuid: '2O2Fr$t4X7Zf8NOew3FNtn', authoringToolId: 'fid:7' }, { ifcGuid: null, authoringToolId: 'fid:8' }], camera: { pos: [1.5, 2.25, 3.125], dir: [0, 0.6, -0.8], up: [0, 0, 1], fov: 55 }, snapshot: PNG });
    (await AA.zipParse(mz)).filter((e) => /(markup\.bcf|\.bcfv)$/.test(e.name)).forEach((e) => files.push({ name: 'modeller:' + e.name, text: dec.decode(e.data) }));
    if (global.__editedMarkup) files.push({ name: 'edited:MaximumInformation/markup.bcf', text: global.__editedMarkup });
    const xr = xsdCheck(files);
    if (!xr) incon('XSD', 'no BCF 2.1 XSD at ' + XSD_DIR + ' or no xmlschema in ' + PY);
    else { xr.filter((r) => !r.ok).forEach((r) => S('XSD invalid ' + r.name + ': ' + r.err)); chk('XSD files our writers emit, valid against the BCF 2.1 XSD: ' + xr.filter((r) => r.ok).length + ' of ' + xr.length, xr.length > 0 && xr.every((r) => r.ok)); }
  }

  // ───────────── ONE writer ─────────────
  const srcs = []; ['viewer', 'modeller', 'common'].forEach((d) => (function walk(dir) { fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => { const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!/^(lib|tests|node_modules|fixtures|tools)$/.test(e.name)) walk(p); } else if (/\.(js|mjs|html)$/.test(e.name)) srcs.push(p); }); })(path.join(ROOT, d)));
  // a BCF XML template (a literal <CameraViewPoint>) or a STORE-zip writer that names markup.bcf
  const holders = srcs.filter((p) => { const s = fs.readFileSync(p, 'utf8'); return /<CameraViewPoint>/.test(s) || /0x04034b50/.test(s) && /markup\.bcf/.test(s); }).map((p) => path.relative(ROOT, p));
  chk('ONE the BCF XML + zip writer lives in ' + holders.length + ' file(s): ' + holders.join(', '), holders.length === 1 && holders[0] === 'common/bcf_write.js');

  // ───────────── PAGE ─────────────
  if (process.argv.includes('--no-page')) incon('PAGE', '--no-page');
  else if (!BW) chk('PAGE needs common/bcf_write.js to build its fixture', false);
  else await page();
  finish();
})().catch((e) => { S('FAIL harness ' + (e && e.stack || e)); fail++; finish(); });

async function page() {
  let puppeteer; try { puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e) { incon('PAGE', 'puppeteer not found'); return; }
  if (!fs.existsSync(path.join(BLD, DB_NAME))) { incon('PAGE', 'no Duplex DB at ' + BLD); return; }
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.db': 'application/octet-stream', '.png': 'image/png', '.svg': 'image/svg+xml' };
  const server = http.createServer((qq, r) => {
    const p = decodeURIComponent(qq.url.split('?')[0]); let f = path.join(ROOT, p); if (!fs.existsSync(f) && /^\/buildings\//.test(p)) f = path.join(BLD, p.slice('/buildings/'.length));
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end('404 ' + p); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(b); });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 240000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const pg = await br.newPage(); await pg.setViewport({ width: 1400, height: 900 });
    const slog = [], errs = []; pg.on('console', (m) => { const t = m.text(); if (/§BCF|§RULE_TINT|§LOAD_FAIL/.test(t)) { slog.push(t); out('  [page] ' + t.slice(0, 400)); } }); pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.goto('http://127.0.0.1:' + server.address().port + '/viewer/viewer.html?db=buildings/' + DB_NAME, { waitUntil: 'domcontentloaded', timeout: 120000 });
    const ready = await pg.waitForFunction(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length && APP.streaming === false && APP.lazy && APP.camera && window.HistoryTap && APP.ifc2three && APP.renderer && APP.showRuleModeTint), { timeout: 180000, polling: 500 }).then(() => true, () => false);
    if (!ready) { incon('PAGE', 'the Duplex page never became ready (errors: ' + errs.slice(0, 3).join(' | ') + ')'); return; }
    const waitLog = async (re, from, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 60000)) { const hit = slog.slice(from).find((l) => re.test(l)); if (hit) return hit; await new Promise((r) => setTimeout(r, 100)); } return null; };
    const info = await pg.evaluate(() => { const m = APP.modelOffset; const g = APP.dbQuery("SELECT m.guid FROM elements_meta m JOIN element_transforms t USING(guid) WHERE m.ifc_class LIKE 'IfcWall%' ORDER BY m.guid LIMIT 3").map((r) => r[0]);
      const c = APP.dbQuery('SELECT AVG(center_x), AVG(center_y), AVG(center_z) FROM element_transforms')[0]; return { off: { x: m.x, y: m.y, z: m.z }, walls: g, ctr: c }; });
    if (info.walls.length < 3) { incon('PAGE', 'Duplex has fewer than 3 walls'); return; }
    // the fixture: one topic, primary viewpoint with 2 clipping planes and 2 colour groups (one 8-digit ARGB) on real Duplex walls; camera looking at the model centre
    const C = info.ctr, planes = [{ location: [C[0], C[1], C[2] + 1.2], direction: [0, 0, 1] }, { location: [C[0] + 2, C[1], C[2]], direction: [0.6, 0.8, 0] }];
    const topic = { guid: '5b1d7c00-1111-4a2b-9c3d-4e5f6a7b8c9d', folder: '5b1d7c00-1111-4a2b-9c3d-4e5f6a7b8c9d', type: 'Issue', status: 'Open', title: 'W-BCF-ROUNDTRIP clip + colour', date: '2026-12-14T08:00:00Z', author: 'witness@example.invalid',
      labels: [], comments: [], header: null, viewpoints: [{ guid: '6c2e8d11-2222-4b3c-8d4e-5f6a7b8c9d0e', file: 'viewpoint.bcfv', snapshotName: null, index: null,
        camera: { kind: 'perspective', pos: [C[0] + 15, C[1] - 15, C[2] + 10], dir: [-0.6396, 0.6396, -0.4264], up: [0, 0, 1], fov: 60 }, selection: [], visibility: { defaultVisible: true, exceptions: [] },
        coloring: [{ color: 'FF0000', guids: [info.walls[0], info.walls[1]] }, { color: '8000FF00', guids: [info.walls[2], '0000000000000000000000'] }], clipping: planes }] };
    const fxf = path.join(TMP, 'clip.bcfzip'); fs.writeFileSync(fxf, Buffer.from(BW.build(BW.topicEntries(topic))));
    let mark = slog.length;
    await (await pg.$('#issues-import-bcf-file')).uploadFile(fxf);
    const il = await waitLog(/^§BCF_IMPORT file=clip/, mark, 60000);
    chk('P1 imported through the real file input: ' + (il || 'no line').slice(0, 200), !!il && /topics=1 /.test(il));
    await pg.evaluate(() => { if (!document.getElementById('issues-panel').classList.contains('active')) window.toggleIssues(); });
    const card = await pg.waitForSelector('#issues-list .issue-bcf[data-bcf-topic="' + topic.guid + '"]', { timeout: 30000 }).catch(() => null);
    if (!card) { chk('P2 the imported card is listed', false); return; }
    mark = slog.length; await card.click();
    const rl = await waitLog(/^§BCF_RESTORE topic=5b1d7c00/, mark, 30000);
    await new Promise((r) => setTimeout(r, 800));
    const st = await pg.evaluate(() => ({ planes: (APP.renderer.clippingPlanes || []).map((p) => ({ n: [p.normal.x, p.normal.y, p.normal.z], c: p.constant })),
      tint: (APP._ruleTintMeshes || []).map((m) => ({ color: m.material.color.getHexString(), guids: (m.userData.ruleTintGuids || []).slice() })) }));
    const expect = (neg) => planes.map((p) => { const o = info.off, d = { x: p.direction[0], y: p.direction[2], z: -p.direction[1] }, L = { x: p.location[0] - o.x, y: p.location[2] - o.z, z: -(p.location[1] - o.y) };
      const l = Math.hypot(d.x, d.y, d.z), s = neg ? -1 : 1, n = [s * d.x / l, s * d.y / l, s * d.z / l]; return { n, c: -(n[0] * L.x + n[1] * L.y + n[2] * L.z) }; });
    const judge = (exp) => st.planes.length === exp.length && exp.every((e, i) => Math.hypot(st.planes[i].n[0] - e.n[0], st.planes[i].n[1] - e.n[1], st.planes[i].n[2] - e.n[2]) <= 1e-9 && Math.abs(st.planes[i].c - e.c) <= 1e-9);
    S('PAGE restore=' + (rl || 'none').slice(0, 300) + ' planes=' + JSON.stringify(st.planes) + ' expected=' + JSON.stringify(expect(true)));
    chk('P2 click -> renderer.clippingPlanes = the file\'s 2 planes, normal = -Direction in the scene frame (<= 1e-9): ' + st.planes.length + ' planes', !!rl && judge(expect(true)));
    chk('R2 RED a plane judged with the Direction NOT negated -> P2 judge says FAIL', !judge(expect(false)));
    const red = st.tint.find((t) => t.color === 'ff0000'), green = st.tint.find((t) => t.color === '00ff00');
    chk('P3 click -> the tint owner holds the coloured walls: ff0000 ' + JSON.stringify(red && red.guids) + ', 00ff00 (alpha 80 dropped) ' + JSON.stringify(green && green.guids) + '; the unresolved GUID is not matched',
      !!red && setEq(red.guids, [info.walls[0], info.walls[1]]) && !!green && setEq(green.guids, [info.walls[2]]) && /color=2:3\/4/.test(rl || '') && /alphaIgnored=1/.test(rl || ''));
    if (errs.length) S('PAGE pageerrors=' + errs.length + ' first=' + errs.slice(0, 2).join(' | '));
  } finally { await br.close(); server.close(); }
}

function finish() {
  const verdict = fail ? 'FAIL' : (pass === 0 || inc ? 'INCONCLUSIVE' : 'PASS');
  S('VERDICT ' + verdict + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc);
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exitCode = fail ? 1 : (verdict === 'PASS' ? 0 : 2);
}
