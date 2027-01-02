// ⚠ DO NOT REMOVE — W-WORK-STEPS (bim-compiler prompts/datacentre_cabling.md §B7.3). READ THE LOG: the exit code is not the evidence.
// PROVES: common/work_steps.js the rows and the programme of elements that state their steps, viewer/find_erp_push.js the push of such elements
// ISSUE it proves or disproves: "a cable reaches the order as one thing per metre: its steps, their own quantities and dates are lost; or they land in the building's project, where a push replaces them or orders them twice".
// The file, the names, quantities, dates and rates below are MADE UP. Sums are worked out here from that list, never by the code under test.
// RED CONTROLS: the shipped source with ONE text replaced (found exactly once); the claim named must fail on it.
'use strict';
const fs = require('fs'), path = require('path');
const KIT = require('../../witness_kit/paths.js'), ROOT = KIT.ootb(), J = JSON.stringify;
const out = s => process.stdout.write(s + '\n'), LOGS = []; console.log = console.warn = function () { LOGS.push(Array.prototype.join.call(arguments, ' ')); };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), load = (f, src) => { const m = { exports: {} }; new Function('module', 'require', 'window', src || read(f))(m, p => require(path.resolve(ROOT, path.dirname(f), p)), globalThis); return m.exports; };
const q = (db, s, p) => { const r = db.exec(s, p || []); return r.length ? r[0].values : []; }, th = x => Math.round(Number(x) * 1000);
let pass = 0, fail = 0, red = 0; const ck = (n, ok, i) => { ok ? pass++ : fail++; out('  ' + (ok ? 'PASS' : 'FAIL') + ' ' + n + (i ? ' — ' + i : '')); };

// ── the made-up file: 4 elements with steps in discipline ZZ (two of one name), 1 wall, 1 door without ──
const WORK = { g1: ['Run 1', [['Pull', 20, 120.5, 'M', '2026-05-04', '2026-05-09'], ['Join', 30, 4, 'EA', null, null]]], g2: ['Run 2', [['Pull', 20, 60, 'M', '2026-05-01', null], ['Test', 40, 1, 'EA', null, null]]],
  g3: ['Twin', [['Pull', 20, 7.25, 'M', 'soon', null]]], g4: ['Twin', [['Cut', 10, 8, 'M', null, '2026-05-03'], ['Pull', 20, 8, 'M', null, null], ['Join', 30, 2, 'EA', null, null]]] };
const LIST = [].concat(...Object.keys(WORK).map(g => WORK[g][1].map(s => ({ g, name: WORK[g][0] === 'Twin' ? 'Twin ' + g : WORK[g][0], step: s[0], qty: s[2], unit: s[3] })))), ORDER = ['Cut', 'Pull', 'Join', 'Test'], BLD = 'Made-up house';
const RATES = { IfcWall: { rate: 10, unit: 'M2' }, IfcZz: { rate: 99, unit: 'M' }, 'ZZ:Pull': { rate: 4.1, unit: 'M' }, 'ZZ:Join': { rate: 5, unit: 'M' }, 'ZZ:Test': { rate: null, unit: 'EA' } };   // Cut: no row at all.   // Join: a rate per M for a step in pieces is no rate for it
const isSet = s => s === 'Pull', AMOUNT = LIST.filter(l => isSet(l.step)).reduce((a, l) => a + th(l.qty) * 41, 0);   // ten-thousandths

(async () => {
  const SQL = await require(KIT.nodeModule('sql.js'))(), PF = load('viewer/proj_fold.js');
  const building = () => { const d = new SQL.Database(); d.run('CREATE TABLE elements_meta (id INTEGER PRIMARY KEY, guid TEXT, discipline TEXT, ifc_class TEXT, element_name TEXT, storey TEXT); CREATE TABLE element_steps (guid TEXT, step TEXT, seq INTEGER, qty REAL, unit TEXT, done_qty REAL, start TEXT, finish TEXT, PRIMARY KEY (guid, step))');
    Object.keys(WORK).forEach(g => { d.run("INSERT INTO elements_meta (guid, discipline, ifc_class, element_name, storey) VALUES (?,'ZZ','IfcZz',?,'L1')", [g, WORK[g][0]]); WORK[g][1].forEach(s => d.run('INSERT INTO element_steps VALUES (?,?,?,?,?,0,?,?)', [g, ...s])); });
    ['w1', 'd1'].forEach(g => d.run("INSERT INTO elements_meta (guid, discipline, ifc_class, element_name, storey) VALUES (?,'ARC','IfcWall',?,'L1')", [g, g])); return d; };
  const edb = new SQL.Database(fs.readFileSync(path.join(ROOT, 'erp', 'ad_seed.db'))); read('erp/patches/ad_seed.db.sql').split(/;\s*\n/).forEach(st => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { edb.run(st); } catch (e) {} });
  ['ad_docvalue_overlay.js', 'ad_taxcat_overlay.js'].forEach(f => require(path.join(ROOT, 'erp', f)).ensure(edb)); const SEED = edb.export(); edb.close();
  const WALL = { disc: 'ARC', cls: 'IfcWall', storey: 'L1', count: 1, unit: 'M2', qty: 3, rate: 10, cost: 30 };

  /** The page's own push in node: pick `sets` one after another, push each; what the store holds afterwards. */
  async function session(WS, pushSrc, sets, file, name = BLD) {
    const el = () => ({ style: {}, kids: [], textContent: '', setAttribute(a, v) { this[a] = v; }, appendChild(x) { this.kids.push(x); x.parentNode = this; if (x.id) made.push(x); }, removeChild(x) { made.splice(made.indexOf(x), 1); }, focus() {} }), made = [], body = el();
    Object.assign(globalThis, { window: globalThis, ProjFold: PF, WorkSteps: WS, RATES, SEQUENCE_RULES: JSON.parse(read('viewer/rates/sequence_rules.json')).SEQUENCE_RULES, friendlyDisc: d => d === 'ZZ' ? 'Zedding' : d, __sfx: { play() {} }, document: { createElement: el, body, getElementById: id => made.find(x => x.id === id) || null, addEventListener() {}, removeEventListener() {} } });
    let sent = 0; globalThis.ErpPushPlan = { planFromDb: () => ({ plan: {}, notes: [] }), bimootbServiceTypes: () => ({}) }; globalThis.ErpRestPush = { pushProjectOrder: async () => { sent++; return { projectId: 5, created: {} }; } };
    const s = new SQL.Database(SEED); globalThis.ProjOrderState = { storeStamp: async () => 'w', shared: async () => ({ db: s }), persistShared: async () => true };
    let set = null; const A = { activeBuilding: name, db: file || building(), _SQL: SQL, status: { textContent: '' }, cachedFetch: () => Promise.reject(new Error('not used')), LEGACY_ERP: { base: 'http://made.up', via: 'witness' }, LEGACY_ERP_CTX: {} };
    const api = load('viewer/find_erp_push.js', pushSrc).create({ A, elErpOpen: el(), getLastSelSet: () => set, getLastSelLabel: () => 'made up', selectionPriced: x => ({ capped: false, elements: x.size, rows: [Object.assign({}, WALL, { count: x.size, qty: 3 * x.size })] }), cur: () => 'USD', askErpLogin: async () => ({ user: 'u', pass: 'p', clientId: 11, roleId: 1, orgId: 11, warehouseId: 1 }) });
    const R = []; for (const ids of sets) { if (typeof ids === 'function') { ids(s); continue; } set = new Set(ids); const bar = api.basisAmount(set), p = api.pushToErp(); await new Promise(r => setTimeout(r, 0)); const d = made.find(x => x.id === 'find-erp-again'); if (d) d.kids[0].kids.flatMap(x => x.kids).find(x => x.id === 'find-erp-again-push').onclick(); await p;
      const order = {}; q(s, 'SELECT C_Project_ID, Value, PlannedAmt, Note FROM C_Project WHERE Value LIKE ?', [name.slice(0, 13) + '%']).forEach(v => { order[v[1]] = { planned: v[2], note: v[3], phases: q(s, 'SELECT Name, StartDate, EndDate, PlannedAmt FROM C_ProjectPhase WHERE C_Project_ID=? ORDER BY SeqNo', [v[0]]),
        lines: q(s, 'SELECT l.description, h.Name, l.plannedqty, u.Name, l.plannedprice, l.plannedamt, p.Value, p.ProductType, p.IsStocked, l.c_projectline_id FROM C_ProjectLine l JOIN M_Product p ON p.M_Product_ID=l.m_product_id JOIN C_ProjectPhase h ON h.C_ProjectPhase_ID=l.c_projectphase_id LEFT JOIN C_UOM u ON u.C_UOM_ID=p.C_UOM_ID WHERE l.c_project_id=? ORDER BY l.line', [v[0]]) }; });
      R.push({ bar, status: A.status.textContent, asked: !!d, order: JSON.parse(J(order)), sent }); }
    s.close(); return R;
  }
  const OWN = BLD + ' · Zedding', ALL = Object.keys(WORK);
  /** Every claim, on the sources given: [[id, text, ok, info]]. */
  async function claims(WS, pushSrc) {
    const c = [], add = (id, t, ok, i) => c.push([id, t, !!ok, i]), R = await session(WS, pushSrc, [['w1', 'd1'], ALL, ALL, ALL.concat('w1')]), house = R[0].order[BLD], o = R[1].order[OWN] || { lines: [], phases: [] };
    const left = new Map(o.lines.map(l => [l[0] + '|' + l[6], l]));
    add('S1', 'a line for every step the list states, by tag, quantity and phase; none more', o.lines.length === LIST.length && LIST.every(l => { const x = left.get(l.name + '|ZZ:' + l.step); return x && th(x[2]) === th(l.qty) && x[1] === l.step; }), o.lines.length + ' of ' + LIST.length);
    add('S2', 'a step is a service, not stocked', o.lines.length && o.lines.every(l => l[7] === 'S' && l[8] === 'N'));
    add('S3', 'the phases stand in the list\'s order', J(o.phases.map(p => p[0])) === J(ORDER), o.phases.map(p => p[0]).join());
    const z = ' 00:00:00'; add('S4', 'dates only where stated, a word that is no date is none', J(o.phases.map(p => [p[1], p[2]])) === J([[null, '2026-05-03' + z], ['2026-05-01' + z, '2026-05-09' + z], [null, null], [null, null]]), J(o.phases.map(p => [p[1], p[2]])));
    add('S5', 'a rate that is set is used, the class\'s never; not set, or for another unit = 0', o.lines.every(l => Number(l[4]) === (isSet(l[1]) ? 4.1 : 0)) && Math.round(Number(o.planned) * 1e4) === AMOUNT, 'planned=' + o.planned);
    add('S6', 'the bar = what is posted, and counts 3 elements with a rate not set', R[1].bar.totalExact === String(R[1].bar.totalExact) && Math.round(Number(R[1].bar.totalExact) * 1e4) === AMOUNT && R[1].bar.lines === LIST.length && R[1].bar.elements === 4 && R[1].bar.notSet === 3, J([R[1].bar.totalExact, R[1].bar.lines, R[1].bar.notSet]));
    add('S7', 'the status says it', /rate not set for 3 elements/.test(R[1].status), R[1].status);
    add('S8', 'its own project; the building\'s stands untouched beside it', !!house && J(R[1].order[BLD]) === J(house) && house.lines.length === 1);
    add('S9', 'pushed again: asked, nothing added, the same rows', R[2].asked && J(R[2].order) === J(R[1].order));
    add('S10', 'picked with others: left out of the building\'s project, counted and said', R[3].bar.apart && R[3].bar.apart.n === 4 && /4 Zedding items are ordered apart/.test(R[3].status) && R[3].order[BLD].lines.length === 1 && R[3].order[BLD].note.split(',').every(g => !WORK[g]) && J(R[3].order[OWN]) === J(R[2].order[OWN]), R[3].status);
    add('S11', 'sent on to the real iDempiere as any other project (erp_rest_push.js tells the tags apart: §B7.5)', J(R.map(r => r.sent)) === J([1, 2, 3, 4]) && !/not sent/.test(R[1].status), 'sent=' + R.map(r => r.sent));
    const alone = WS.priced(building(), ['g3'], RATES).rows.map(r => r.item); add('S16', 'an element\'s tag is the same whatever is picked with it', J(alone) === J(['Twin g3']), J(alone));
    const long = [BLD + ', block 7, the tower, wing A', BLD + ', block 7, the tower, wing B'], own = []; for (const n of long) own.push(...Object.keys((await session(WS, pushSrc, [['g1']], null, n))[0].order));
    add('S17', 'two long building names that begin alike: a project each, none over legacy\'s 40 characters', own.length === 2 && own[0] !== own[1] && own.every(v => v.length <= 40 && v.endsWith(' · Zedding')), J(own));
    // ISSUE (film rehearsal 2, fault 2): "the Project Order's Note shows the 325 element ids". The lines name their elements themselves (W-ZOOM-LINE L4, W-CABLE-ERP C7: the way back needs no Note)
    const noteIs = v => s => s.run('UPDATE C_Project SET Note=? WHERE Value=?', [v, OWN]), N = (await session(WS, pushSrc, [ALL, noteIs(ALL.join(',')), ALL, noteIs('Call the site office first'), ALL])).map(r => (r.order[OWN] || { note: '-' }).note);
    add('S18', 'the Note of a project whose lines name their elements holds no ids; ids of an earlier push go, a person\'s words stay; the building\'s project keeps its set', J(N) === J([null, null, 'Call the site office first']) && house.note === 'w1,d1', J(N.concat(house.note)));
    return c;
  }
  const SRC = read('common/work_steps.js'), PSRC = read('viewer/find_erp_push.js'), WS = load('common/work_steps.js', SRC);
  (await claims(WS, PSRC)).forEach(c => ck(c[0] + ' ' + c[1], c[2], c[3]));
  // a file without steps: nothing of it is read, the rows are the caller's own
  const bare = building(); bare.run('DROP TABLE element_steps'); ck('S12 a file without the table: null, no service', WS.split(bare, ALL) === null && WS.services(bare).length === 0);
  const A0 = await session(WS, PSRC, [['w1', 'd1'], ALL], bare), B0 = await session(undefined, PSRC, [['w1', 'd1'], ALL], bare); ck('S13 and the push is what it is without this module', J(A0.map(r => [r.bar, r.order])) === J(B0.map(r => [r.bar, r.order])) && !A0[1].order[OWN]);
  ck('S14 the services for the rate editor: each step once, its unit', J(WS.services(building()).map(s => [s.key, s.unit])) === J([['ZZ:Cut', 'M'], ['ZZ:Pull', 'M'], ['ZZ:Join', 'EA'], ['ZZ:Test', 'EA']]), J(WS.services(building()).map(s => s.key)));

  const ed = WS.withUnset({ materials: { IfcWall: { rate: 10, unit: 'M2' }, 'ZZ:Pull': { rate: 7, unit: 'M' } } }, { IfcCab: { rate: null, unit: 'M', desc: 'Cab' }, IfcWall: { rate: 10 } }, building(), d => 'Zedding').materials;
  ck('S15 the rate editor: what has no rate is listed first, a rate that is there stays', J(Object.keys(ed)) === J(['IfcCab', 'ZZ:Cut', 'ZZ:Join', 'ZZ:Test', 'IfcWall', 'ZZ:Pull']) && ed['ZZ:Pull'].rate === 7 && ed['ZZ:Cut'].rate === null && ed['ZZ:Cut'].desc === 'Zedding Cut', J(Object.keys(ed)));

  const once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('the text to break stands ' + (s.split(a).length - 1) + ' times: ' + a); return s.replace(a, () => b); };
  const BREAK = [['a step lost', 'S1', 'w', 'got.forEach(function (r) {\n      var disc', "got.filter(function (r) { return r[1] !== 'Test'; }).forEach(function (r) {\n      var disc"], ['the order of the steps', 'S3', 'w', 't.seq == null ? 99 : t.seq; });\n    return', '99; });\n    return'], ['the class\'s rate', 'S5', 'w', 'rt = R[key]', "rt = R[key] || R[r[8]]"],
    ['another unit\'s rate', 'S5', 'w', ' && rt.unit === r[4]', ''], ['one name for two', 'S1', 'w', "? n + ' ' + r[0] : n", '? n : n'], ['the building\'s project', 'S8', 'p', "var end = own ? ' · ' + own : '';", "var end = '';"], ['the name cut, no mark', 'S17', 'p', "b.slice(0, room - 5) + '~' + ('000' + h.toString(36)).slice(-4)", 'b.slice(0, room)'],
    ['twins of the selection only', 'S16', 'w', 'twins[r[0]] = 1;', 'if (guids.length > 1) twins[r[0]] = 1;'], ['the left out not said', 'S10', 'p', "apartText = apart ?", "apartText = false ?"], ['the ids in the Note again', 'S18', 'p', 'var _lb = !basis.own ?', 'var _lb = true ?'], ['rows counted as elements', 'S6', 'p', 'if (r.item == null) return s + r.count;', 'return s + r.count;']];
  for (const [what, id, which, a, b] of BREAK) { let hit = []; try { hit = (await claims(which === 'w' ? load('common/work_steps.js', once(SRC, a, b)) : WS, which === 'p' ? once(PSRC, a, b) : PSRC)).filter(c => !c[2]).map(c => c[0]); } catch (e) { hit = ['threw ' + e.message]; }
    if (hit.includes(id)) red++; ck('RED ' + what + ' is caught by ' + id, hit.includes(id), 'failing: ' + (hit.join(' ') || 'none')); }
  out('§W_WORK_STEPS pass=' + pass + ' fail=' + fail + ' red=' + red + '/' + BREAK.length + ' verdict=' + (fail ? 'FAIL' : 'PASS')); process.exit(fail ? 1 : 0);
})().catch(e => { out('  ERROR ' + (e && e.stack || e)); out('§W_WORK_STEPS pass=' + pass + ' fail=' + (fail + 1) + ' verdict=FAIL'); process.exit(1); });
