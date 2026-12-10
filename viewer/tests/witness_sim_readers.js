// ⚠ DO NOT REMOVE — WITNESS W-SIM-READERS (prompts/NLP_GUIDED_CATEGORIES.md "Item 3d"). READ viewer/tests/witness_sim_readers.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: owner 2026-12-10 "Mock up the RFID and NFC parts too". The mockup is honest only if (a) the RFID gate stands where the DATA puts it (the floor edge the aisles open onto)
//   and says it is a default, never in a model that has its own doors, (b) nothing is simulated unless asked (?simreaders=1), (c) a simulated NFC tap goes through the REAL Web NFC path of
//   viewer/anchor_read.js and only when the walker is at the tag, once per approach, (d) a simulated gate read goes through the REAL reader seam, flagged simulated in the entry's own line, once per pass, and
//   never into a pick walk, and (e) a real Web NFC is never replaced by the stand-in.
// SCOPE: the REAL tools/tag_elements_patch.js (build) over the REAL GardenWorld + HHS DBs; the REAL viewer/anchor_read.js + viewer/sim_readers.js in a vm page stub over those DBs with their patch applied
//   (sql.js, the self-heal loader's way: the whole patch file). The camera is an IFC point (three2ifc = identity); the consumer is a recorder (A.hereAnchor). The real pages are judged by P-SIM-READERS.
//   R1 GardenWorld -> ONE gate at the floor's y-min edge midpoint (recomputed here from the aisle strips) + ONE RFID_READER marking it, the patch line says "default"; HHS -> no gate, NFC 116
//   R2 the main.js boot line loads 'simreaders' only for a URL with simreaders=1 · R3 a stand-in NDEFReader + AnchorRead.nfc scanning: the camera 0.9 m from a tag -> ONE read through the real path, the
//   entry gets the DOOR guid; a second tick there -> still one; a fresh walker 1.5 m away -> none · R4 the camera 1.5 m from the gate reader -> §ANCHOR_IN via=rfid … simulated=true, the gate guid; away to 5 m and
//   back -> a second read; a pick walk open -> 0 reads, held · R5 a real NDEFReader present -> not replaced, standIn=false
// MUTANTS (each must FAIL its check): gateAnyEdge -> R1 · simAlwaysOn -> R2 · tapAnyDistance -> R3 · rfidNotFlagged -> R4
// RUN: node viewer/tests/witness_sim_readers.js   VERDICT: §W-SIM-READERS checks=<n> fail=<n> red=<k>/4 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const ROOT = path.resolve(__dirname, '../..');
const TP = require(path.join(ROOT, 'tools/tag_elements_patch.js'));
const ARsrc = fs.readFileSync(path.join(ROOT, 'viewer/anchor_read.js'), 'utf8'), SRsrc = fs.readFileSync(path.join(ROOT, 'viewer/sim_readers.js'), 'utf8'), MAINsrc = fs.readFileSync(path.join(ROOT, 'viewer/main.js'), 'utf8');
const LOG = path.join(__dirname, 'witness_sim_readers.log'), out = []; const S = m => { out.push(m); console.log(m); };
const GW = path.join(ROOT, 'buildings/warehouse_gardenworld.db'), HHS = path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db');

(async () => {
  let checks = 0, fail = 0, red = 0; const ck = (id, v) => { checks++; if (!v[0]) fail++; S((v[0] ? 'PASS ' : 'FAIL ') + id + ' ' + v[1]); };
  try {
    const SQL = await require(path.join(os.homedir(), 'bim-ootb', 'node_modules', 'sql.js'))();
    const open = (f) => { const db = new SQL.Database(fs.readFileSync(f)); db.exec(fs.readFileSync(path.join(path.dirname(f), 'patches', path.basename(f) + '.sql'), 'utf8')); return db; };
    const gw = open(GW), hhs = open(HHS), q = (db, s, p) => { const r = db.exec(s, p || []); return r.length ? r[0].values : []; };

    // ── R1: the default gate, judged against the strips read here
    function judgeR1(mut) {
      const g = TP.build(GW, { mut }), h = TP.build(HHS, {});
      const fl = q(gw, "SELECT t.center_x, t.center_y, t.bbox_x, t.bbox_y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcSlab' ORDER BY t.bbox_x * t.bbox_y DESC LIMIT 1")[0];
      const ymin = fl[1] - fl[3] / 2, strips = q(gw, "SELECT t.center_y - t.bbox_y / 2 FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcSlab' AND m.guid <> 'GW_SITE_FLOOR'").map(r => r[0]);
      const atYmin = strips.filter(v => Math.abs(v - ymin) < 0.01).length, rf = g.tags.filter(t => t.kind === 'RFID');
      const ok = !!g.gate && Math.abs(g.gate.cx - fl[0]) < 1e-6 && Math.abs(g.gate.cy - ymin) < 1e-6 && atYmin === strips.length && rf.length === 1 && rf[0].mark.guid === g.gate.guid && /DEFAULT gate/.test(g.block) && /a default/.test(g.block)
        && !h.gate && h.tags.filter(t => t.kind === 'NFC').length === 116 && h.tags.filter(t => t.kind === 'RFID').length === 0;
      return [ok, 'GardenWorld gate ' + (g.gate ? g.gate.guid + ' at (' + g.gate.cx + ', ' + g.gate.cy + ') edge ' + g.gate.edge : 'none') + ' · the floor y-min edge = ' + ymin + ', aisle strips opening onto it ' + atYmin + ' of ' + strips.length + ', want (' + fl[0] + ', ' + ymin + ') · RFID readers ' + rf.length + ' · HHS gate ' + (h.gate ? 'ADDED' : 'none') + ', NFC ' + h.tags.filter(t => t.kind === 'NFC').length];
    }
    ck('R1', judgeR1(null));

    // ── R2: the boot line, evaluated for two URLs
    function judgeR2(src) {
      const line = src.split('\n').find(l => /APP\.lazy\('simreaders'\)/.test(l) && /if \(APP\.db/.test(l)); if (!line) return [false, 'no boot line'];
      const run = search => { const got = []; vm.runInNewContext(line, { APP: { db: true, lazy: n => { got.push(n); return Promise.resolve(); } }, location: { search }, console }); return got; };
      const a = run(''), b = run('?db=x&hud=1'), c = run('?simreaders=1');
      return [!a.length && !b.length && c.length === 1, 'no flag -> ' + JSON.stringify(a) + ' · ?hud=1 -> ' + JSON.stringify(b) + ' · ?simreaders=1 -> ' + JSON.stringify(c)];
    }
    ck('R2', judgeR2(MAINsrc));

    // ── the page stub: REAL anchor_read.js + REAL sim_readers.js in one window
    function page(db, o) {
      o = o || {}; const logs = [], rec = [];
      const win = { TextEncoder, TextDecoder, AbortController, document: null, WHWalk: { isOpen: () => !!o.pick, scanInput: () => false } };
      if (o.realNfc) win.NDEFReader = function RealNDEF() {};
      const ctx = { window: win, console: { log: m => logs.push(m), warn() {} }, TextDecoder, TextEncoder, AbortController, setInterval, clearInterval, setTimeout, clearTimeout, Math, String, JSON, Object, Array, Number, RegExp, Promise, isFinite, navigator: {} };
      vm.runInNewContext(ARsrc, ctx, { filename: 'anchor_read.js' });
      let src = SRsrc; if (o.mut === 'tapAnyDistance' || o.mut === 'rfidNotFlagged') { /* the module's own mut hook */ }
      vm.runInNewContext(src, ctx, { filename: 'sim_readers.js' });
      const A = { dbQuery: (s, p) => q(db, s, p), camera: { position: { x: 0, y: 0, z: 0 } }, three2ifc: (x, y, z) => ({ ix: x, iy: y, iz: z }), hereAnchor: (id, via) => { rec.push([id, via]); return true; } };
      win.setupAnchorRead(A); win.setupSimReaders(A, { window: win, mut: o.mut }); A.simReaders.stop();
      return { win, A, logs, rec, at: (x, y, z) => { A.camera.position = { x, y, z }; A.simReaders.tick(); } };
    }
    const tag = q(hhs, "SELECT m.guid, t.center_x, t.center_y, COALESCE(t.center_z, 0), (SELECT value FROM element_pset_common WHERE guid = m.guid AND pset = 'BIMOOTB_Tag' AND name = 'Marks') FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid JOIN element_pset_common p ON p.guid = m.guid AND p.pset = 'BIMOOTB_Tag' AND p.name = 'ObjectType' AND p.value = 'NFC_TAG' ORDER BY m.guid LIMIT 1")[0];
    function judgeR3(mut) {
      const a = page(hhs, { mut }); a.win.AnchorRead.nfc((t, via) => { a.A.anchorInput(t, via); return false; });
      a.at(tag[1] + 0.9, tag[2], tag[3]); a.at(tag[1] + 0.9, tag[2], tag[3]);
      const b = page(hhs, { mut }); b.win.AnchorRead.nfc((t, via) => { b.A.anchorInput(t, via); return false; }); b.at(tag[1] + 1.5, tag[2], tag[3]);
      const c = page(hhs, { mut }); c.at(tag[1] + 0.5, tag[2], tag[3]);   // no reader scanning: a tap reaches nothing
      const sim = a.logs.filter(l => /^§SIM_READER kind=nfc/.test(l));
      return [a.A.simReaders.standIn === true && a.rec.length === 1 && a.rec[0][0] === tag[4] && a.rec[0][1] === 'nfc' && sim.length === 1 && /simulated=true/.test(sim[0]) && b.rec.length === 0 && c.rec.length === 0,
        'tag ' + tag[0] + ' marks door ' + tag[4] + ' · 0.9 m, two ticks -> ' + JSON.stringify(a.rec) + ' · ' + (sim[0] || 'no §SIM line') + ' · 1.5 m -> ' + b.rec.length + ' reads · not scanning -> ' + c.rec.length];
    }
    ck('R3', judgeR3(null));
    const rd = q(gw, "SELECT m.guid, t.center_x, t.center_y, COALESCE(t.center_z, 0), (SELECT value FROM element_pset_common WHERE guid = m.guid AND pset = 'BIMOOTB_Tag' AND name = 'Marks') FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid JOIN element_pset_common p ON p.guid = m.guid AND p.pset = 'BIMOOTB_Tag' AND p.name = 'ObjectType' AND p.value = 'RFID_READER'")[0] || [];
    function judgeR4(mut) {
      const a = page(gw, { mut }); a.at(rd[1], rd[2] - 1.5, rd[3]); a.at(rd[1], rd[2] - 5, rd[3]); a.at(rd[1], rd[2] - 1.5, rd[3]);
      const inl = a.logs.filter(l => /^§ANCHOR_IN via=rfid/.test(l));
      const p = page(gw, { mut, pick: true }); p.at(rd[1], rd[2] - 1.5, rd[3]);
      return [a.rec.length === 2 && a.rec[0][0] === rd[4] && a.rec[0][1] === 'rfid' && inl.length === 2 && inl.every(l => /simulated=true/.test(l)) && p.rec.length === 0 && p.logs.some(l => /rfid held \(pick walk open\)/.test(l)),
        'reader ' + rd[0] + ' marks ' + rd[4] + ' · 1.5 m, 5 m, 1.5 m -> ' + JSON.stringify(a.rec) + ' · ' + JSON.stringify(inl) + ' · a pick walk open -> ' + p.rec.length + ' reads, held=' + p.logs.some(l => /held/.test(l))];
    }
    ck('R4', judgeR4(null));
    { const r = page(hhs, { realNfc: true }); ck('R5', [r.A.simReaders.standIn === false && r.win.NDEFReader.name === 'RealNDEF', 'a real NDEFReader present -> standIn=' + r.A.simReaders.standIn + ' NDEFReader=' + r.win.NDEFReader.name]); }

    // ── mutants
    { const r = judgeR1('gateAnyEdge'), c = !r[0]; if (c) red++; S('RED gateAnyEdge R1 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
    { const src = MAINsrc.replace("/[?&]simreaders=1/.test(location.search)", 'true'), r = judgeR2(src), c = src !== MAINsrc && !r[0]; if (c) red++; S('RED simAlwaysOn R2 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
    { const r = judgeR3('tapAnyDistance'), c = !r[0]; if (c) red++; S('RED tapAnyDistance R3 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
    { const r = judgeR4('rfidNotFlagged'), c = !r[0]; if (c) red++; S('RED rfidNotFlagged R4 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
  } catch (e) { S('§WITNESS_ERR ' + e.stack); fail++; }
  S('§W-SIM-READERS checks=' + checks + ' fail=' + fail + ' red=' + red + '/4 verdict=' + (!checks ? 'INCONCLUSIVE' : fail || red < 4 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
