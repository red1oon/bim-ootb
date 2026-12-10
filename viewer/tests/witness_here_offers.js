// ⚠ DO NOT REMOVE — WITNESS W-HERE-OFFERS (prompts/NLP_GUIDED_CATEGORIES.md "Item 4b" = spec (e)). READ viewer/tests/witness_here_offers.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: owner 2026-12-09 "offers, BIM: … show a connection between the elements in question and ERP: Do you want to see the order for this content (material in bin)? BOM breakdown if
//   applicable? Or its trace? … in glass just the movement number and reads it out, so user can confirm easily". True only if (a) the connection is the two elements' REAL fields (nothing a pset would claim, no
//   value the extractor only derived), (b) the bin's contents / orders / trace are the store's own rows at THAT bin, newest first, (c) "its BOM?" is offered ONLY where a BOM exists (NL rule 4: the data decides),
//   (d) the glasses get the document number and nothing else, the voice names it in "Is that the one?" (rule 5), (e) yes / no / stop drive the chain and nothing else (rules 1, 3), and an IFC GUID scan never
//   opens the 27 MB store (PHONE MEMORY GUARD).
// SCOPE: the REAL viewer/here_offers.js (pure) over the REAL seed erp/ad_seed.db (sql.js) + the REAL viewer/whats_here.js (vm, its fieldsOf / binOffers over the REAL HHS DB) + the REAL find_talk.js facade + the
//   REAL nl/voice.js (confirmAsk / yes / no / stop) over a page stub (the W-WHATS-HERE harness). The real page is judged by P-HERE-OFFERS.
//   O1 the connection line == the two HHS elements' own fields (independent SQL), shared first, no "≈" value, no "pset" · O2 "what is in this bin?" -> the count + the first product + qty == M_StorageOnHand at 101
//   (independent SQL) · O3 over ALL products of bin 101: "its BOM?" offered <=> PP_Product_BOM exists (counted both ways) · O4 "its trace?" -> the documents == M_Transaction of that product at 101, newest first,
//   numbers exact · O5 yes to "Is that the one?" -> the glasses push == { doc } ONLY, the card shows it, the spoken question named it · O6 the chain: phrases yes/no/stop while an offer waits; "no" to the last
//   offer -> nothing more; "stop" -> nothing more; a 22-char GUID scan never opens the store, an integer id does · O7 two clashes here, each with its connection offer: share? "no" -> "how are they connected?"
//   "yes" -> the line + the NEXT clash framed + its share question; "no" -> its connection offer; "no" -> nothing more, Share never ran
//   O8 (2026-12-10) a DISMISSED clash list (measure.js keeps _currentClashes, clears _clashRevealActive) puts no clash in the turn; the same row with the list open puts one
//   O9 (NL "Item 6", CONSTRUCTION CHAIN C4/C5) the REAL whats_here.js with a site mission loaded whose materials carry the project's figures: a REAL HHS curtain wall on Level 1 scanned -> the turn says
//      "<lead> Curtain Wall: 22 m2 planned, 21 issued." and asks "Is a part missing here?"; yes -> ONE report (pick:false) + the pick offer naming "1 m2"; yes -> a second report, same ref, pick:true; the
//      page's A._hereReport puts it in the Send-to-HQ outbox as ONE json file that parses back to the report; the same class on another storey -> no figure, no offer; no mission loaded -> the lead alone
// MUTANTS (each must FAIL its check): bomAlways -> O3 · traceOtherBin -> O4 · glassesFullText -> O5 · stopIgnored -> O6 · noRequeue (a "no" to share ends it) -> O7 · closedRunCounts (whats_here: no open-run guard) -> O8
//   · figureAnyStorey (here_offers: the mission's storey scope dropped) -> O9
// RUN: node viewer/tests/witness_here_offers.js   VERDICT: §W-HERE-OFFERS checks=<n> fail=<n> red=<k>/7 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8'), HOsrc = fs.readFileSync(path.join(ROOT, 'viewer/here_offers.js'), 'utf8');
const WHsrc = fs.readFileSync(path.join(ROOT, 'viewer/whats_here.js'), 'utf8'), HCsrc = fs.readFileSync(path.join(ROOT, 'viewer/hud_cue.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }, { filename: 'find_talk.js' }); return m.exports; };
const loadHO = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, console, Math, String, JSON, Object, Array, Number, RegExp }, { filename: 'here_offers.js' }); return m.exports; };
const loadHC = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, console, Math, String, JSON, Object, Array, Number, RegExp, Float64Array, isFinite, performance: { now: () => 0 } }, { filename: 'hud_cue.js' }); return m.exports; };
const HO_MUT = { glassesFullText: ['function glassesOf(doc) { return { doc: doc.label }; }', 'function glassesOf(doc) { return { doc: doc.label, text: (doc.lines || []).join(\' \') }; }'] };
const File = globalThis.File || require('buffer').File;   // Node 18: File lives in 'buffer'
const LOG = path.join(__dirname, 'witness_here_offers.log'), out = []; const S = m => { out.push(m); console.log(m); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), sleep = ms => new Promise(r => setTimeout(r, ms));
const LEAD = 'You are at Default HQ Locator.', BIN = 101, MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dw = v => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v)); return (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1]; };

(async () => {
  let checks = 0, fail = 0, red = 0; const ck = (id, v) => { checks++; if (!v[0]) fail++; S((v[0] ? 'PASS ' : 'FAIL ') + id + ' ' + v[1]); };
  try {
    const SQL = await require(path.join(os.homedir(), 'bim-ootb', 'node_modules', 'sql.js'))();
    const seed = new SQL.Database(fs.readFileSync(path.join(ROOT, 'erp/ad_seed.db'))), hhs = new SQL.Database(fs.readFileSync(path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db')));
    const rowsOf = (db, sql, p) => { const r = db.exec(sql, p || []); if (!r.length) return []; const c = r[0].columns; return r[0].values.map(v => { const o = {}; c.forEach((n, i) => { o[n.toLowerCase()] = v[i]; }); return o; }); };
    const q = (sql, p) => rowsOf(seed, sql, p);
    const HO = loadHO(HOsrc), FT = loadFT(FTsrc), HC = loadHC(HCsrc);

    // ── the facade + voice rig (W-WHATS-HERE's), with the page's hereAsk(t, term) and hereDoc -> the card + the glasses (HereOffers.glassesOf)
    function rig(mut, HOx) {
      const page = { framed: [], said: [], shares: 0, docs: [], glasses: [], logs: [], reports: [] }; let v = null;
      const F = FT.facade({ mut, log: m => page.logs.push(m), terms: () => [{ t: 'clash', act: true, clash: true }, { t: 'share', act: true, share: true }],
        run: async t => ({ verdict: 'OK', summary: t, plan: null }), listRows: () => [], listAt: () => null, listFrame: id => { page.framed.push(id); return { id, text: 'Clash ' + id + ': wall and duct.' }; },
        rowsOnScreen: () => [], clear() {}, forget() {}, share: async () => { page.shares++; return { ok: true, text: 'Sharing this clash.' }; }, glasses: () => true,
        hereAsk: (t, term) => setTimeout(() => v.confirmAsk(term || 'share', t), 0), hereDoc: d => { page.docs.push(d.label); page.glasses.push((HOx || HO).glassesOf(d)); }, hereReport: r => { page.reports.push(r); } });
      const eng = { prepare: async () => true, start: async () => {}, setPhrases: async () => {}, stop() {} };
      v = V.create({ core: F, engine: eng, mut, missQuietMs: 0, say: async t => { page.said.push(t); }, canSpeak: () => true, walkWhen: () => false, walkWait: 1, ask: t => F.ask(t), log: m => page.logs.push(m), silenceMs: 1e9, idleStopMs: 1e9 });
      return { page, F, v };
    }
    async function start(r, h) { await r.v.start(); const t = r.F.here(h); if (t && t.confirm) r.v.confirmAsk(t.confirm, t.text); else if (t) r.page.said.push(t.text); await sleep(20); return t; }
    async function say(r, w) { await r.v.final(w); await sleep(40); }

    // ── O1: the REAL whats_here.js (fieldsOf over the REAL HHS DB) builds the connection offer of a clash row; the line is judged against the elements' own fields read here independently
    const pick = (cls) => rowsOf(hhs, "SELECT m.guid, m.ifc_class, m.element_name, m.storey, m.discipline, m.material_name FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.storey = 'Level 1' AND m.ifc_class = ? ORDER BY m.guid LIMIT 1", [cls])[0];
    const wA = pick('IfcWall'), dB = pick('IfcFlowSegment'), wC = pick('IfcWallStandardCase');
    async function connectLine(a, b, open, src) {
      let got = null; const win = { HereOffers: HO, HudCue: HC, _trl: null };
      const A = { dbQuery: (sql, p) => { const r = hhs.exec(sql, p || []); return r.length ? r[0].values : []; }, _currentClashes: [[a.guid, b.guid, a.ifc_class, b.ifc_class, a.discipline, b.discipline, a.element_name, b.element_name, 0]], _clashRevealActive: open !== false,
        _clashPoint: () => ({ x: 0, y: 0, z: 0 }), _hereTalk: h => { got = h; return { text: '' }; }, talkSay: () => true };
      vm.runInNewContext(src || WHsrc, { window: win, console: { log() {} }, document: null, Math, String, JSON, Object, Array, Number, RegExp, Promise, isFinite });
      win.setupWhatsHere(A); await A.whatsHere({ x: 0, y: 0, z: 0 }, ['You are here.']);
      if (open === false) return got ? got.clashes.length : 0;   // O8: the list dismissed -> how many clashes the turn carries
      const c = got && got.clashes[0] && got.clashes[0].connect; return c ? c.yes().say : null;
    }
    const nm = e => String(e.element_name).replace(/:\d+$/, ''), cw = c => c.replace(/^Ifc/, '').replace('StandardCase', '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(), DN = { ARC: 'architecture', STR: 'structure', MEP: 'MEP' };
    const st = v => v && String(v).charAt(0) !== '≈' && v !== 'Unknown' ? v : '';
    // independent expectation: shared storey / discipline / material said once as "Both are …", then each element's class, name and its non-shared stated fields
    function expectLine(a, b) {
      const P = []; const same = k => st(a[k]) && st(a[k]) === st(b[k]);
      if (same('storey')) P.push('Both are on ' + a.storey + '.'); if (same('discipline')) P.push('Both are ' + (DN[a.discipline] || a.discipline) + '.'); if (same('material_name')) P.push('Both are ' + a.material_name + '.');
      const one = e => [cw(e.ifc_class), nm(e), !same('discipline') && st(e.discipline) ? (DN[e.discipline] || e.discipline) : '', !same('material_name') && st(e.material_name) ? e.material_name : '', !same('storey') && st(e.storey) ? e.storey : ''].filter(Boolean).join(', ');
      P.push('One is a ' + one(a) + '.'); P.push('The other is a ' + one(b) + '.'); return P.join(' ');
    }
    { const l1 = await connectLine(dB, wA), e1 = expectLine(dB, wA), l2 = await connectLine(wA, wC), e2 = expectLine(wA, wC);
      ck('O1', [l1 === e1 && l2 === e2 && !/≈|pset/i.test(l1 + l2) && /^Both are on Level 1\./.test(l1),
        'duct+wall ' + JSON.stringify(l1) + (l1 === e1 ? '' : ' WANT ' + JSON.stringify(e1)) + ' · wall+wall ' + JSON.stringify(l2) + (l2 === e2 ? '' : ' WANT ' + JSON.stringify(e2)) + ' · material of the wall in the DB = ' + JSON.stringify(wA.material_name) + ' (derived: not said)']); }

    // ── independent truth for the bin
    const OH = q('SELECT p.name AS name, SUM(s.qtyonhand) AS qty, s.m_product_id AS id FROM m_storageonhand s JOIN m_product p ON p.m_product_id = s.m_product_id WHERE s.m_locator_id = ? GROUP BY s.m_product_id HAVING SUM(s.qtyonhand) <> 0 ORDER BY SUM(s.qtyonhand) DESC, p.name', [BIN]);
    const hasBom = id => q("SELECT COUNT(*) AS n FROM pp_product_bom WHERE m_product_id = ? AND isactive = 'Y'", [id])[0].n > 0;
    const traceTruth = id => q('SELECT t.movementdate AS dt, t.movementqty AS qty, COALESCE(d1.printname, d2.printname) AS pn, COALESCE(io.documentno, mv.documentno) AS no FROM m_transaction t LEFT JOIN m_inoutline il ON il.m_inoutline_id = t.m_inoutline_id LEFT JOIN m_inout io ON io.m_inout_id = il.m_inout_id LEFT JOIN c_doctype d1 ON d1.c_doctype_id = io.c_doctype_id LEFT JOIN m_movementline ml ON ml.m_movementline_id = t.m_movementline_id LEFT JOIN m_movement mv ON mv.m_movement_id = ml.m_movement_id LEFT JOIN c_doctype d2 ON d2.c_doctype_id = mv.c_doctype_id WHERE t.m_locator_id = ? AND t.m_product_id = ? ORDER BY t.movementdate DESC, t.m_transaction_id DESC', [BIN, id]);
    // walk the pure chain over every product (no voice): [{ name, keys, offers }]
    function walkBin(mut) {
      const bin = HO.binOffers(q, BIN, null, mut); if (bin.length !== 1) return { bin, products: [] };
      const r0 = bin[0].yes(), products = []; let offs = r0.offers, i = 0;
      while (offs && i < 50) { products.push({ name: OH[i] && OH[i].name, keys: offs.map(o => o.key), offers: offs }); const nx = offs.filter(o => o.key === 'next-product')[0]; offs = nx ? nx.yes().offers : null; i++; }
      return { bin, first: r0.say, products };
    }
    // O2 + O3 + O4 (judged as functions so the mutants can re-run them)
    function judgeO2(W) { const want = OH.length + ' products here. ' + OH[0].name + ', ' + OH[0].qty + '.'; return [W.first === want && W.products.length === OH.length, 'said ' + JSON.stringify(W.first) + ' want ' + JSON.stringify(want) + ' · products walked ' + W.products.length + ' == on-hand products ' + OH.length]; }
    function judgeO3(W) { let offeredWith = 0, offeredWithout = 0, withB = 0; W.products.forEach((p, i) => { const b = hasBom(OH[i].id); if (b) withB++; if (p.keys.indexOf('bom') >= 0) { if (b) offeredWith++; else offeredWithout++; } });
      return [W.products.length === OH.length && offeredWith === withB && offeredWithout === 0 && withB > 0, 'products ' + W.products.length + ' · with a BOM ' + withB + ' -> offered ' + offeredWith + ' · without a BOM ' + (OH.length - withB) + ' -> offered ' + offeredWithout]; }
    function judgeO4(W) { const i = OH.findIndex(p => p.name === 'Oak Tree'), p = W.products[i], t = p && p.offers.filter(o => o.key === 'trace')[0]; if (!t) return [false, 'no trace offer for Oak Tree'];
      const r = t.yes(), got = r.offers.map(o => o.label), want = traceTruth(OH[i].id).filter(x => x.no != null).map(x => x.pn + ' ' + x.no), asks = r.offers.map(o => o.ask);
      const tt = traceTruth(OH[i].id)[0], ask0 = tt.pn + ' ' + tt.no + ', ' + Math.abs(tt.qty) + ' Oak Tree ' + (tt.qty < 0 ? 'out' : 'in') + ', ' + dw(tt.dt) + '. Is that the one?';
      return [eq(got, want) && got.length > 1 && asks[0] === ask0 && /^As of /.test(r.say), 'Oak Tree trace ' + JSON.stringify(got) + ' want ' + JSON.stringify(want) + ' · first ask ' + JSON.stringify(asks[0]) + ' · ' + JSON.stringify(r.say)]; }
    const W0 = walkBin(null); ck('O2', judgeO2(W0)); ck('O3', judgeO3(W0)); ck('O4', judgeO4(W0));

    // ── O5 by voice: bin -> yes (contents) -> yes (its order) -> "<order>. Is that the one?" -> yes -> the card + the glasses { doc } only
    async function judgeO5(HOx) {
      const r = rig(null, HOx); await start(r, { lead: [LEAD], clashes: [], issues: 0, offers: HOx.binOffers(q, BIN, null) });
      await say(r, 'yes'); await say(r, 'yes'); const askLine = r.page.said[r.page.said.length - 1]; await say(r, 'yes'); r.v.stop();
      const ord = q("SELECT DISTINCT d.printname AS pn, o.documentno AS no FROM m_transaction t JOIN m_inoutline il ON il.m_inoutline_id = t.m_inoutline_id JOIN m_inout io ON io.m_inout_id = il.m_inout_id JOIN c_order o ON o.c_order_id = io.c_order_id JOIN c_doctype d ON d.c_doctype_id = o.c_doctype_id WHERE t.m_locator_id = ? AND t.m_product_id = ? AND t.movementtype = 'V+' ORDER BY o.dateordered DESC, o.c_order_id DESC", [BIN, OH[0].id])[0];
      const label = ord.pn + ' ' + ord.no, g = r.page.glasses[0] || {};
      return [eq(r.page.docs, [label]) && eq(Object.keys(g), ['doc']) && g.doc === label && askLine.indexOf(label) === 0 && /Is that the one\?$/.test(askLine) && r.page.said.some(s => s.indexOf('Showing ' + label + '.') === 0),
        'asked ' + JSON.stringify(askLine) + ' · card ' + JSON.stringify(r.page.docs) + ' · glasses ' + JSON.stringify(r.page.glasses) + ' · said ' + JSON.stringify(r.page.said.slice(-1))]; }
    ck('O5', await judgeO5(HO));

    // ── O6: the chain's words + its end + the store gate
    async function judgeO6(mut) {
      const a = rig(mut); await start(a, { lead: [LEAD], clashes: [], issues: 0, offers: HO.binOffers(q, BIN, null) }); const ph = a.v.phrases().slice().sort();
      await say(a, 'no'); const noEnd = !a.v.state().pending && a.page.said.length === 1; a.v.stop();
      const b = rig(mut); await start(b, { lead: [LEAD], clashes: [], issues: 0, offers: HO.binOffers(q, BIN, null) }); await say(b, 'yes'); const n1 = b.page.said.length; await say(b, 'stop'); await sleep(30);
      const stopEnd = !b.v.state().pending && b.page.said.length === n1; b.v.stop();
      return [eq(ph, ['no', 'stop', 'yes']) && noEnd && stopEnd, 'phrases ' + JSON.stringify(ph) + ' · "no" to the only offer -> nothing more ' + noEnd + ' · "stop" mid-chain -> nothing more ' + stopEnd + ' (said ' + n1 + ' -> ' + b.page.said.length + ', pending ' + JSON.stringify(b.v.state().pending) + ')'];
    }
    const o6 = await judgeO6(null);
    { // the store gate: the REAL whats_here.js binOffers opens ProjOrderState.shared ONLY for an integer id
      const opened = []; const win = { HereOffers: HO, HudCue: HC, _trl: null, ProjOrderState: { shared: async () => { opened.push(1); return { db: seed, src: 'seed' }; } } };
      const A = { _SQL: {}, cachedFetch: async () => null, dbQuery: () => [], _currentClashes: [], _clashPoint: () => null, _hereTalk: h => ({ text: (h.offers || []).map(o => o.key).join(',') }), talkSay: () => true };
      vm.runInNewContext(WHsrc, { window: win, console: { log() {} }, document: null, Math, String, JSON, Object, Array, Number, RegExp, Promise, isFinite }); win.setupWhatsHere(A);
      const g = await A.whatsHere({ x: 0, y: 0, z: 0, id: '0n7wahcm1EpPpR64_XDzc3' }, ['x']), o1 = opened.length, i = await A.whatsHere({ x: 0, y: 0, z: 0, id: '101' }, ['x']);
      const gate = o1 === 0 && opened.length === 1 && g.offers === undefined || false;
      ck('O6', [o6[0] && o1 === 0 && opened.length === 1, o6[1] + ' · store opened by a GUID scan ' + o1 + ', by bin "101" ' + (opened.length - o1)]); void gate; void i;
    }

    // ── O7: the clash side of the chain, by voice
    async function judgeO7(mut) {
      const con = id => ({ key: 'connect', ask: 'Do you want to see how they are connected?', yes: () => ({ say: 'Both are on Level ' + id + '.', offers: [] }) });
      const r = rig(mut); await start(r, { lead: ['You are at Door 2.'], clashes: [{ id: 4, d: 0.5, text: null, connect: con(4) }, { id: 5, d: 1.5, text: null, connect: con(5) }], issues: 0 });
      await say(r, 'no'); const s1 = r.page.said.slice(-1)[0]; await say(r, 'yes'); const s2 = r.page.said.slice(-1)[0]; await say(r, 'no'); const s3 = r.page.said.slice(-1)[0]; await say(r, 'no'); await sleep(30);
      const n = r.page.said.length, pend = r.v.state().pending; r.v.stop();
      return [s1 === 'Do you want to see how they are connected?' && s2 === 'Both are on Level 4. Clash 5: wall and duct. Do you want to share this clash?' && s3 === 'Do you want to see how they are connected?' && n === 4 && !pend && r.page.shares === 0 && eq(r.page.framed, [4, 5]),
        'no -> ' + JSON.stringify(s1) + ' · yes -> ' + JSON.stringify(s2) + ' · no -> ' + JSON.stringify(s3) + ' · no -> said count ' + n + ' pending ' + JSON.stringify(pend) + ' · framed ' + JSON.stringify(r.page.framed) + ' shares ' + r.page.shares]; }
    ck('O7', await judgeO7(null));
    // ── O8 (2026-12-10, film PART 10 dry run): a DISMISSED list (measure.js keeps _currentClashes, clears _clashRevealActive) is not "here": the turn carries 0 clashes; the same row with the list open carries 1
    const judgeO8 = async src => { const shut = await connectLine(dB, wA, false, src), open1 = await connectLine(dB, wA, true, src) ? 1 : 0; return [shut === 0 && open1 === 1, 'list dismissed -> clashes in the turn ' + shut + ' (want 0) · list open -> ' + open1 + ' (want 1: the population is not empty)']; };
    ck('O8', await judgeO8(null));

    // ── O9 (Item 6): the figure + "Is a part missing here?" through the REAL whats_here.js, the REAL facade and voice
    const CW = rowsOf(hhs, "SELECT m.guid, m.storey FROM elements_meta m WHERE m.ifc_class = 'IfcCurtainWall' AND m.storey = 'Level 1' ORDER BY m.guid LIMIT 1")[0];   // no transform join: WHAT'S HERE gets the point from the anchor
    const CW3 = rowsOf(hhs, "SELECT m.guid, m.storey FROM elements_meta m WHERE m.ifc_class = 'IfcCurtainWall' AND m.storey <> 'Level 1' ORDER BY m.guid LIMIT 1")[0];
    const FILE = { v: 1, mission: { id: 'M-SITE-O9', project: 'BIM HHS_Office_Federated Level 1', figures_as_of: '2026-12-10', materials: [{ id: 'uu-door', name: 'Door Set', uom: 'EA', cls: 'IfcDoor', planned: 43, issued: 0 }, { id: 'uu-cw', name: 'Curtain Wall', uom: 'M2', cls: 'IfcCurtainWall', planned: 22, issued: 21 }] }, tasks: [{ storey: 'Level 1' }] };
    async function judgeO9(HOx) {
      async function scan(guid, file) {
        let got = null; const queued = []; const win = { HereOffers: HOx, HudCue: HC, _trl: null };
        const A = { dbQuery: (sql, p) => { const r = hhs.exec(sql, p || []); return r.length ? r[0].values : []; }, _currentClashes: [], _clashRevealActive: false, _clashPoint: () => null, missionFile: () => file,
          _hereTalk: h => { got = h; return { text: '' }; }, talkSay: () => true, queueHqFiles: async files => { for (const f of files) queued.push({ name: f.name, json: JSON.parse(await f.text()) }); return { id: 'q' + queued.length }; } };
        vm.runInNewContext(WHsrc, { window: win, console: { log() {} }, document: null, Math, String, JSON, Object, Array, Number, RegExp, Promise, isFinite, File, Date }); win.setupWhatsHere(A);
        await A.whatsHere({ x: 0, y: 0, z: 0, id: guid }, [LEAD]); return { h: got, A, queued };
      }
      const s1 = await scan(CW.guid, FILE), r = rig(null, HOx); await start(r, s1.h); const t0 = r.page.said[0];
      await say(r, 'yes'); const t1 = r.page.said.slice(-1)[0]; await say(r, 'yes'); const t2 = r.page.said.slice(-1)[0]; await sleep(20); const pend = r.v.state().pending; r.v.stop();
      const R = r.page.reports; if (R[0]) await s1.A._hereReport(R[0]);
      const s3 = await scan(CW3.guid, FILE), s0 = await scan(CW.guid, null);
      const want0 = LEAD + ' Curtain Wall: 22 m2 planned, 21 issued. Is a part missing here?', want1 = 'Noted for the office. Do you want to request the missing part? 1 m2 of Curtain Wall not yet issued.';
      const ok = t0 === want0 && t1 === want1 && t2 === 'Requested.' && !pend && R.length === 2 && R[0].pick === false && R[1].pick === true && R[0].ref === R[1].ref && R[0].guid === CW.guid && R[0].product === 'uu-cw' && R[0].planned === 22 && R[0].issued === 21 && R[0].kind === 'missing-part' &&
        s1.queued.length === 1 && eq(s1.queued[0].json, R[0]) && s3.h && eq(s3.h.lead, [LEAD]) && !s3.h.offers.some(o => o.key === 'missing') && s0.h && eq(s0.h.lead, [LEAD]) && !s0.h.offers.some(o => o.key === 'missing');
      return [ok, 'said ' + JSON.stringify(t0) + (t0 === want0 ? '' : ' WANT ' + JSON.stringify(want0)) + ' · yes -> ' + JSON.stringify(t1) + ' · yes -> ' + JSON.stringify(t2) + ' · reports ' + JSON.stringify(R.map(x => ({ guid: x.guid, product: x.product, planned: x.planned, issued: x.issued, pick: x.pick, ref: x.ref }))) +
        ' · outbox ' + JSON.stringify(s1.queued.map(q => q.name)) + ' · same class on ' + CW3.storey + ' -> lead ' + JSON.stringify(s3.h && s3.h.lead) + ' offers ' + JSON.stringify(s3.h && s3.h.offers.map(o => o.key)) + ' · no mission -> lead ' + JSON.stringify(s0.h && s0.h.lead) + ' offers ' + JSON.stringify(s0.h && s0.h.offers.map(o => o.key))];
    }
    if (!CW || !CW3) ck('O9', [false, 'INCONCLUSIVE no curtain wall on Level 1 and on another storey in HHS']); else ck('O9', await judgeO9(HO));

    // ── mutants
    { const W = walkBin('bomAlways'), r = judgeO3(W), c = !r[0]; if (c) red++; S('RED bomAlways O3 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
    { const W = walkBin('traceOtherBin'), r = judgeO4(W), c = !r[0]; if (c) red++; S('RED traceOtherBin O4 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
    { const src = HOsrc.replace(HO_MUT.glassesFullText[0], () => HO_MUT.glassesFullText[1]), applied = src !== HOsrc, r = await judgeO5(loadHO(src)), c = applied && !r[0]; if (c) red++; S('RED glassesFullText applied=' + applied + ' O5 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
    { const r = await judgeO6('stopIgnored'), c = !r[0]; if (c) red++; S('RED stopIgnored O6 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
    { const r = await judgeO7('noRequeue'), c = !r[0]; if (c) red++; S('RED noRequeue O7 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
    { const src = WHsrc.replace('if (!A._clashRevealActive || !C.length', 'if (!C.length'), applied = src !== WHsrc, r = await judgeO8(src), c = applied && !r[0]; if (c) red++; S('RED closedRunCounts applied=' + applied + ' O8 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
    if (CW && CW3) { const a = "var inScope = mut === 'figureAnyStorey' || tasks.some(", src = HOsrc.replace(a, "var inScope = true || tasks.some("), applied = src !== HOsrc, r = await judgeO9(loadHO(src)), c = applied && !r[0]; if (c) red++; S('RED figureAnyStorey applied=' + applied + ' O9 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
  } catch (e) { S('§WITNESS_ERR ' + e.stack); fail++; }
  S('§W-HERE-OFFERS checks=' + checks + ' fail=' + fail + ' red=' + red + '/7 verdict=' + (!checks ? 'INCONCLUSIVE' : fail || red < 7 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
