// ⚠ DO NOT REMOVE — WITNESS W-STOP-WORK (prompts/NLP_GUIDED_CATEGORIES.md "Item 5" = spec (h)). READ viewer/tests/witness_stop_work.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: owner 2026-12-09 "NL can ask, once scanned a location, 'Are you stopping to work here?' if Yes, then services appear" (+ "the user is offered to load by discipline when
//   stopping at a part of the ARC"). True only if (a) it is asked on a SITE walk, once per spot, never on a pick walk or with no walk (NL rule 7: hands free), (b) "yes" shows what the DATA says — the mission
//   task's own discipline when the task is here, else the disciplines actually present at the spot, likeliest first, one at a time (rules 2, 4), and (c) leaving the spot gives the view back (PHONE MEMORY GUARD:
//   what a stop loads, leaving releases).
// SCOPE: the REAL viewer/here_offers.js + the REAL viewer/whats_here.js (vm; its spotOf / stopWorkOffer / _stopWorkShow / release over the REAL HHS DB through sql.js) + the REAL viewer/hud_cue.js + the REAL
//   find_talk.js facade + the REAL nl/voice.js. Stubbed (said): A.filterDiscs keeps exactly the listed disciplines of the model (hidden = the model's disciplines minus the list — panels.js does the same over
//   meshes); the page's _hereTalk = F.here + confirmAsk (find_talk.js mount); the camera as an IFC point (three2ifc = identity). The real page is judged by P-STOP-WORK.
//   S1 a site walk, an anchor -> the chain's last question is "Are you stopping to work here?"; the same spot again in the same walk -> not asked · S2 yes + the mission task here -> shown == the task element's
//   own discipline, said "Showing the <word> here.", hidden == every model discipline but ARC + it · S3 yes, no task -> the offers == the non-ARC disciplines within 5 m (computed here in JS from every element
//   centre, independent of the page's SQL), most elements first; "no" -> the next; "yes" -> that one shown · S4 a pick walk open -> never asked; no walk -> never asked · S5 the camera 10 m away -> released
//   within the 1 s check, hidden == what it was before the stop
// MUTANTS (each must FAIL its check): askEveryScan -> S1 · fixedServices (the task path always shows MEP) -> S2 · askOnPick (the pick-walk guard dropped) -> S4
// RUN: node viewer/tests/witness_stop_work.js   VERDICT: §W-STOP-WORK checks=<n> fail=<n> red=<k>/3 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FTsrc = SRC('viewer/find_talk.js'), HOsrc = SRC('viewer/here_offers.js'), WHsrc = SRC('viewer/whats_here.js'), HCsrc = SRC('viewer/hud_cue.js');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }, { filename: 'find_talk.js' }); return m.exports; };
const loadHO = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, console, Math, String, JSON, Object, Array, Number, RegExp }, { filename: 'here_offers.js' }); return m.exports; };
const loadHC = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, console, Math, String, JSON, Object, Array, Number, RegExp, Float64Array, isFinite, performance: { now: () => 0 } }, { filename: 'hud_cue.js' }); return m.exports; };
const MUT = {
  askEveryScan: ['viewer/whats_here.js', 'if (_asked[sp.id]) {', 'if (false) {'],
  fixedServices: ['viewer/here_offers.js', "shown(mut === 'fixedServices' ? 'MEP' : spot.taskDisc, 'task')", "shown('MEP', 'task')"],
  askOnPick: ['viewer/whats_here.js', 'return on && !pickOpen();', 'return on;'] };
const LOG = path.join(__dirname, 'witness_stop_work.log'), out = []; const S = m => { out.push(m); console.log(m); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), sleep = ms => new Promise(r => setTimeout(r, ms));
const ASK = 'Are you stopping to work here?', WORDS = { ARC: 'architecture', STR: 'structure', MEP: 'services' };

(async () => {
  let checks = 0, fail = 0, red = 0; const ck = (id, v) => { checks++; if (!v[0]) fail++; S((v[0] ? 'PASS ' : 'FAIL ') + id + ' ' + v[1]); };
  try {
    const SQL = await require(path.join(os.homedir(), 'bim-ootb', 'node_modules', 'sql.js'))();
    const hhs = new SQL.Database(fs.readFileSync(path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db')));
    const q = (sql, p) => { const r = hhs.exec(sql, p || []); return r.length ? r[0].values : []; };
    const HC = loadHC(HCsrc), FT = loadFT(FTsrc);
    // every element centre + discipline, in JS (the independent side)
    const E = q("SELECT m.guid, m.discipline, t.center_x, t.center_y, COALESCE(t.center_z, 0) FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.discipline IS NOT NULL AND m.discipline <> '' AND t.center_x IS NOT NULL").map(r => ({ guid: r[0], disc: r[1], x: r[2], y: r[3], z: r[4] }));
    const MODEL_DISCS = Array.from(new Set(E.map(e => e.disc))).sort();
    const near = p => E.filter(e => Math.hypot(e.x - p.x, e.y - p.y) < 5 && Math.abs(e.z - p.z) < HC.REACH_DZ);
    const presentOf = p => { const c = {}; near(p).forEach(e => { c[e.disc] = (c[e.disc] || 0) + 1; }); return Object.keys(c).filter(d => d !== 'ARC').sort((a, b) => c[b] - c[a] || (a < b ? -1 : 1)).map(d => ({ disc: d, n: c[d] })); };
    // the spot: the first element (by guid) with >= 2 non-ARC disciplines within 5 m and a STR element within 3 m (the task)
    let spot = null, task = null;
    for (const e of E.slice().sort((a, b) => (a.guid < b.guid ? -1 : 1))) { const pr = presentOf(e); if (pr.length < 2) continue; const t = near(e).filter(x => x.disc === 'STR' && Math.hypot(x.x - e.x, x.y - e.y) < 3)[0]; if (t) { spot = e; task = t; break; } }
    if (!spot) throw new Error('no spot with two service disciplines and a STR element in HHS');
    const P = { x: spot.x, y: spot.y, z: spot.z, id: spot.guid }, want3 = presentOf(spot);
    S('§W-STOP-WORK spot=' + spot.guid + ' at ' + [spot.x, spot.y, spot.z].map(v => v.toFixed(2)).join(',') + ' present(non-ARC, JS)=' + JSON.stringify(want3) + ' task=' + task.guid + ' (' + task.disc + ') model discs=' + JSON.stringify(MODEL_DISCS));

    // the page: REAL whats_here.js + REAL here_offers.js in one window; the facade + voice; filterDiscs stubbed as panels.js's rule
    function page(muts, opt) {
      const src = f => { let s = f === 'whats_here' ? WHsrc : HOsrc; (muts || []).forEach(k => { const m = MUT[k]; if (m[0].indexOf(f) >= 0) { if (s.indexOf(m[1]) < 0) throw new Error('mutant ' + k + ' anchor'); s = s.replace(m[1], () => m[2]); } }); return s; };
      const HO = loadHO(src('here_offers')), logs = [], said = [];
      const win = { HereOffers: HO, HudCue: HC, _trl: null, WHWalk: { isOpen: () => !!opt.pick } };
      const A = { dbQuery: (sql, p) => q(sql, p), _currentClashes: [], _clashPoint: () => null, walkModeActive: !!opt.walk, missionState: () => null, _tasks: opt.task ? [{ id: 't1', radius_m: 3, elements: [{ guid: task.guid, x: task.x, y: task.y }] }] : [],
        hiddenDiscs: new Set(opt.before || []), _applyDiscVisibility() {}, filterDiscs(list) { A.hiddenDiscs.clear(); if (list && list.length) MODEL_DISCS.forEach(d => { if (list.indexOf(d) < 0) A.hiddenDiscs.add(d); }); },
        camera: { position: { x: P.x, y: P.y, z: 0 } }, three2ifc: (x, y) => ({ ix: x, iy: y, iz: 0 }), talkSay: t => { said.push(t); return true; } };
      vm.runInNewContext(src('whats_here'), { window: win, console: { log: m => logs.push(m) }, document: null, setInterval, clearInterval, Math, String, JSON, Object, Array, Number, RegExp, Promise, isFinite, Set });
      win.setupWhatsHere(A);
      let v = null;
      const F = FT.facade({ log: m => logs.push(m), terms: () => [{ t: 'share', act: true, share: true }], run: async t => ({ verdict: 'OK', summary: t, plan: null }), listRows: () => [], listAt: () => null, listFrame: () => null,
        rowsOnScreen: () => [], clear() {}, forget() {}, share: async () => ({ ok: true }), glasses: () => false, hereAsk: (t, term) => setTimeout(() => v.confirmAsk(term || 'share', t), 0), hereShow: s => A._stopWorkShow(s) });
      v = V.create({ core: F, engine: { prepare: async () => true, start: async () => {}, setPhrases: async () => {}, stop() {} }, missQuietMs: 0, say: async t => { said.push(t); }, canSpeak: () => true, walkWhen: () => false, walkWait: 1, ask: t => F.ask(t), log: m => logs.push(m), silenceMs: 1e9, idleStopMs: 1e9 });
      A._hereTalk = h => { const t = F.here(h); if (!t) return null; if (t.confirm) v.confirmAsk(t.confirm, t.text); else said.push(t.text); return t; };   // = find_talk.js A._hereTalk
      return { A, v, said, logs, start: () => v.start(), scan: async () => { await A.whatsHere(P, ['You are at the spot.']); await sleep(30); }, say: async w => { await v.final(w); await sleep(40); }, stop: () => { v.stop(); A._stopWorkRelease && A._stopWorkRelease('test-end'); } };
    }
    const last = r => r.said[r.said.length - 1] || '';
    async function S1(muts) { const r = page(muts, { walk: true }); await r.start(); await r.scan(); const a = last(r); await r.say('no'); await r.scan(); const b = last(r), pend = r.v.state().pending; r.stop();
      return [a === 'You are at the spot. ' + ASK && b === 'You are at the spot.' && !pend, 'first scan said ' + JSON.stringify(a) + ' · same spot again said ' + JSON.stringify(b) + ' pending=' + JSON.stringify(pend)]; }
    async function S2(muts) { const r = page(muts, { walk: true, task: true }); await r.start(); await r.scan(); await r.say('yes'); const s = last(r), hid = Array.from(r.A.hiddenDiscs).sort(), wantHid = MODEL_DISCS.filter(d => d !== 'ARC' && d !== task.disc);
      const sh = r.logs.filter(l => /^§STOP_WORK show/.test(l))[0] || ''; r.stop();
      return [s === 'Showing the ' + WORDS[task.disc] + ' here.' && new RegExp('disc=' + task.disc + ' why=task').test(sh) && eq(hid, wantHid), 'task element ' + task.guid + ' discipline ' + task.disc + ' · said ' + JSON.stringify(s) + ' · ' + sh + ' · hidden ' + JSON.stringify(hid) + ' want ' + JSON.stringify(wantHid)]; }
    async function S3(muts) { const r = page(muts, { walk: true }); await r.start(); await r.scan(); await r.say('yes'); const a1 = last(r); await r.say('no'); const a2 = last(r); await r.say('yes'); const s = last(r), hid = Array.from(r.A.hiddenDiscs).sort(); r.stop();
      const w = want3.map(p => 'Do you want to see the ' + (WORDS[p.disc] || p.disc) + ' here?'), wantHid = MODEL_DISCS.filter(d => d !== 'ARC' && d !== want3[1].disc);
      return [a1 === w[0] && a2 === w[1] && s === 'Showing the ' + (WORDS[want3[1].disc] || want3[1].disc) + ' here.' && eq(hid, wantHid), 'asked ' + JSON.stringify([a1, a2]) + ' want ' + JSON.stringify(w.slice(0, 2)) + ' · yes -> ' + JSON.stringify(s) + ' hidden ' + JSON.stringify(hid)]; }
    async function S4(muts) { const a = page(muts, { walk: true, pick: true }); await a.start(); await a.scan(); const sa = last(a), pa = a.v.state().pending; a.stop();
      const b = page(muts, { walk: false }); await b.start(); await b.scan(); const sb = last(b), pb = b.v.state().pending; b.stop();
      return [sa === 'You are at the spot.' && !pa && sb === 'You are at the spot.' && !pb, 'pick walk open -> said ' + JSON.stringify(sa) + ' pending=' + JSON.stringify(pa) + ' · no walk -> said ' + JSON.stringify(sb) + ' pending=' + JSON.stringify(pb)]; }
    async function S5() { const r = page([], { walk: true, task: true, before: ['FP'] }); await r.start(); await r.scan(); await r.say('yes'); const during = Array.from(r.A.hiddenDiscs).sort();
      r.A.camera.position.x = P.x + 10; await sleep(1300); const after = Array.from(r.A.hiddenDiscs).sort(), rel = r.logs.filter(l => /^§STOP_WORK release/.test(l))[0] || ''; r.v.stop();
      return [eq(after, ['FP']) && !eq(during, ['FP']) && /why=away/.test(rel), 'hidden before ["FP"] · during ' + JSON.stringify(during) + ' · camera 10 m away -> ' + JSON.stringify(after) + ' · ' + rel]; }
    ck('S1', await S1([])); ck('S2', await S2([])); ck('S3', await S3([])); ck('S4', await S4([])); ck('S5', await S5());
    for (const [k, f, id] of [['askEveryScan', S1, 'S1'], ['fixedServices', S2, 'S2'], ['askOnPick', S4, 'S4']]) { const r = await f([k]), c = !r[0]; if (c) red++; S('RED ' + k + ' ' + id + ' ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + r[1]); }
  } catch (e) { S('§WITNESS_ERR ' + e.stack); fail++; }
  S('§W-STOP-WORK checks=' + checks + ' fail=' + fail + ' red=' + red + '/3 verdict=' + (!checks ? 'INCONCLUSIVE' : fail || red < 3 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
