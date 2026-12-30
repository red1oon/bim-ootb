#!/usr/bin/env node
// PROVES: modeller/designer_palette.js the shipped library: loaded, listed and placed, modeller/tools/harvest_library.js the harvest
/**
 * # ⚠ DO NOT REMOVE — W-PALETTE-LIBRARY (prompts/SPEC_PALETTE_LIBRARY.md §2, §2a). Read the log after every run.
 * ISSUE: "why isn't our library organised to give doors when we go so many embedded models to draw from??" (owner 2026-12-30): a new page had an empty Palette, though the shipped models state 115 door types.
 * Node, no browser: the real palette, planner, op-log, fold, kernel and IFC writer through node_page.js. Stood in: the palette's IndexedDB (in memory, EMPTY) and the page's pick, so the click and the service worker
 * are NOT judged here (witness_palette.js PART=library). Claims L1 to L7: SPEC §2a. RED control: MODELLER_SRC=<main>/modeller must FAIL.
 */
'use strict';
const fs = require('fs'), path = require('path'), SRC = process.env.MODELLER_SRC, T = '§PALETTE-LIBRARY-W ', J = JSON.stringify;
let pass = 0, fail = 0, inc = 0; const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); return c; };
const near = (a, b, t) => Math.abs(a - b) <= (t || 1e-5);
const end = () => { const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' src=' + (SRC || 'this checkout') + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2); };
function memoryIdb() { const m = new Map(), later = f => setTimeout(f, 0), os = { getAll: () => ({ result: [...m.values()].map(v => structuredClone(v)) }), put: e => { m.set(e.key, structuredClone(e)); return {}; }, clear: () => m.clear() };
  const db = { objectStoreNames: { contains: () => true }, close() { }, transaction: () => { const t = { objectStore: () => os }; later(() => t.oncomplete()); return t; } }; return { put: e => m.set(e.key, structuredClone(e)), open: () => { const r = { result: db }; later(() => r.onsuccess()); return r; } }; }
(async () => {
  const MOD = SRC || path.join(__dirname, '..'), FILE = path.join(MOD, 'library', 'palette_library.json'), HL = path.join(MOD, 'tools', 'harvest_library.js');
  // L1 runs beside the rest: the harvest is its own processes
  const L1 = fs.existsSync(HL) ? require(HL).harvest().then(a => ({ a }), e => ({ e })) : null;
  const P = await require('./node_page.js').page({ src: SRC, also: ['designer_palette.js'] }), w = window, O = P.O, B = w.Bonsai, PL = w.DesignerPalette, idb = memoryIdb(), J0 = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : null;
  const listed = () => (PL.library ? PL.library() : []).concat(PL.cached()), withDb = async f => { globalThis.indexedDB = idb; try { return await f(); } finally { delete globalThis.indexedDB; } };
  await O.setModelKey('pal_lib'); await withDb(() => PL.ready());
  const doors = listed().filter(e => e.cls === 'IfcDoorType'), wins = listed().filter(e => e.cls === 'IfcWindowType');
  if (!chk('L3 an empty page, an empty store: the library is listed, doors among them', J0 && listed().length === J0.entries.length && PL.cached().length === 0 && doors.length > 0 && wins.length > 0, 'listed=' + listed().length + ' in the file=' + (J0 ? J0.entries.length : 'no file') + ' doors=' + doors.length + ' windows=' + wins.length + ' own=' + PL.cached().length)) return end();
  const odd = J0.entries.filter(e => !(e.key && e.source && e.source.model && e.source.basis && !e.greyed && (e.source.type_guid || e.source.type_name) && (e.kind !== 'component' || (e.mesh && e.mesh.v && e.record)) && (!/Door|Window/.test(e.cls) || (e.params.opening && e.params.opening.every(v => v > 0.3))) && (e.kind !== 'drawn' || (e.params.layers && near(e.params.layers.reduce((s, l) => s + l.thickness, 0), e.params.thickness, 1e-8)))));
  chk('L2 every entry names its source and can be used; what was left out says why', !odd.length && J0.left.length > 0 && J0.left.every(l => l.reason && l.why) && /tell us/.test(J0.notice), 'entries=' + J0.entries.length + ' not usable=' + J(odd.map(e => e.name)) + ' left=' + J0.left.length);

  // L4 every door and window into its own drawn wall, along x, turned 90 for every second one
  await P.tool(); PL._setCtx({ nextOpId: async () => { const r = O.db.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops'); return Number(r[0].values[0][0]) + 1; } });
  const act = () => O._geomOps().slice(0, O.cursor), vol = async f => (await B.queryFeatures([f], { volume: true })).volumes[f], all = doors.concat(wins), bad = [], th = 0.2, H = 5, LEN = 8;
  const walls = (await O.commitGesture(all.map((e, i) => { const x = 12 * i, up = i % 2; return { op_type: 'GEOM_WALL', params: { axis: { line: up ? [[x, 40], [x, 40 + LEN]] : [[x, 0], [x + LEN, 0]] }, thickness: th, height: H, base: { z: 0 }, ifc_class: 'IfcWall' } }; }))).ids; let hosp = null;
  for (let i = 0; i < all.length; i++) {
    const e = all[i], x = 12 * i, up = i % 2, n0 = act().length, r = await PL.placeAt(e.key, walls[i], up ? [x, 40 + LEN / 2, 1] : [x + LEN / 2, 0, 1]); if (!r.ok) { bad.push(e.name + ': ' + r.reason + ' ' + r.why); continue; }
    const rows = act().slice(n0), v = await vol(walls[i]), want = th * (LEN * H - e.params.opening[0] * e.params.opening[1]), b = P.box(r.ids[0]), k = up ? 1 : 0, mid = (b[2 * k] + b[2 * k + 1]) / 2 - (up ? 40 : x), ow = r.void.c2[k] - r.void.c1[k];
    const row = O._geomOps().find(o => o.id === r.ids[0]).parameters, wid = b[2 * k + 1] - b[2 * k];
    const why = !near(v, want, 1e-3) ? 'wall volume ' + v.toFixed(4) + ' want ' + want.toFixed(4) : rows.map(o => o.op_type).join('+') !== 'GEOM_INSERT+GEOM_CUT+GEOM_LINK+GEOM_TYPE' ? 'rows ' + rows.map(o => o.op_type) : new Set(rows.map(o => o.gid)).size > 1 ? 'more than one gesture' : !near(ow, e.params.opening[0], 1e-4) ? 'hole ' + ow : e.cls === 'IfcDoorType' && !near(r.void.c1[2], 0, 2e-3) ? 'the door stands ' + r.void.c1[2].toFixed(3) + ' m off the floor' : Math.abs(mid - LEN / 2) > 0.2 ? 'off centre ' + mid : wid < e.params.opening[0] - 0.01 || wid > e.params.opening[0] + 0.25 ? 'the part is ' + wid.toFixed(3) + ' wide along the wall, its hole ' + ow.toFixed(3) : P.mesh(r.ids[0]).geometry.attributes.position.count !== e.mesh.v.length / 3 ? 'another mesh' : !row.typeRef ? 'no type' : null;
    if (why) bad.push(e.name + ': ' + why); else if (up && e.source.model === 'Hospital' && !hosp) hosp = { e, r, b };
  }
  chk('L4 every shipped door and window goes into a wall, one gesture, the wall loses exactly the opening', !bad.length, 'placed=' + (all.length - bad.length) + ' of ' + all.length + ' ' + J(bad).slice(0, 700));
  chk('L5 a Hospital door (its wall there is turned against the page) stands square in a wall along y', !!hosp && hosp.b[1] - hosp.b[0] < 0.5 && hosp.b[3] - hosp.b[2] > 0.7, hosp ? '"' + hosp.e.name + '" box across=' + (hosp.b[1] - hosp.b[0]).toFixed(3) + ' along=' + (hosp.b[3] - hosp.b[2]).toFixed(3) : 'none placed'); if (!hosp) return end();

  // L6 undo of the last; the user's own copy hides the shipped one; reopen with no library at all
  const last = act().length; await O.undo(); const un = act().length; await O.redo();
  const mine = structuredClone(Object.assign({}, hosp.e, { origin: undefined })); idb.put(mine); const nLib = PL.library().length; const fetch0 = w.fetch; w.fetch = async () => ({ ok: false, status: 503 });
  const shadow = await withDb(async () => { PL._reset(); await PL.ready(); return { own: PL.cached().length, lib: PL.library().length, got: !!PL.get(mine.key) }; }); w.fetch = fetch0; const h0 = hosp.e.mesh.hash; B.library.releaseRealGeometry(all.map(e => e.mesh.hash)); const vf = await P.reopen(), b2 = P.box(hosp.r.ids[0]);
  chk('L6 one undo takes a door out whole; his own copy hides the shipped one; reopened without the library, it is there', last - un === 4 && shadow.own === 1 && shadow.lib === nLib - 1 && shadow.got && vf.ok && b2 && b2.every((v, i) => near(v, hosp.b[i])), 'undo took ' + (last - un) + ' rows, ' + J(shadow) + ' of ' + nLib + ', chain ok=' + vf.ok + ' mesh ' + h0 + ' back=' + !!b2);
  const out = await B.ifc.build(), api = await B.ifc._init(), id = api.OpenModel(out.bytes), v = api.GetLineIDsWithType(id, w.WebIFC.IFCRELDEFINESBYTYPE), rel = []; for (let i = 0; i < v.size(); i++) { const l = api.GetLine(id, v.get(i)), t = api.GetLine(id, l.RelatingType.value); rel.push([api.GetNameFromTypeCode(t.type).toUpperCase(), t.Name && t.Name.value]); }
  const miss = all.filter(e => !rel.some(r => r[0] === e.cls.toUpperCase() && r[1] === e.name)); chk('L7 the IFC file names the type of each', !miss.length && rel.length > 0, 'type relations=' + rel.length + ' missing=' + J(miss.map(e => e.name)));
  const h = L1 ? await L1 : { e: 'no harvest tool' }; chk('L1 harvested again: the same bytes as the shipped file', !!h.a && h.a.sha === require(HL).sha(fs.readFileSync(FILE)), h.a ? 'sha=' + h.a.sha.slice(0, 16) + ' entries=' + h.a.entries.length : String(h.e).slice(0, 300));
  end();
})().catch(e => { console.log(T + 'FAIL ERROR | ' + String(e && e.stack || e).slice(0, 900).replace(/\n/g, ' ')); fail++; end(); });
