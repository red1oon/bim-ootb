#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-LAYERS-SAME + W-LAYERS-PICK (prompts/DXF2BIM_ARCHITECT_REVIEW.md §D118.6). Read the log after every run; exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES:
//  SAME: moving the building-type overrides into layers (country / use / construction / style, §D118.2-.4) must not change ONE resolved default. For no type, General,
//        German Einfamilienhaus and Farming Shed, every base key of origin/main resolves to the same value, source class and basis as before (fixture captured on main
//        before the change); typology, bay rule, library filter and the IFC OccupancyType name are unchanged. Falsifier: one migrated value moved by 0.01 is named.
//  PICK: the specificity rule (§D118.3) picks style > construction > use + country > use > country > base; a drawing @DEFAULT and an editor choice beat every layer;
//        an unknown facet value in a sheet is a gap row and the base is used; two overrides of one key with equal specificity are refused, never file-ordered.
// usage: node modeller/tests/witness_dxf_layers.js            (judge)
//        node modeller/tests/witness_dxf_layers.js --capture  (write the fixture; run ONLY on origin/main before the §D118 change)
'use strict';
const fs = require('fs'), path = require('path');
const M = path.join(__dirname, '..'), FIX = path.join(__dirname, 'fixtures', 'd118_layers_same.json');
const DF = require(path.join(M, 'dxf2defaults.js')), TY = require(path.join(M, 'dxf2typology.js')), LT = require(path.join(M, 'dxf2library_types.js'));
const REG = JSON.parse(fs.readFileSync(path.join(M, 'element_defaults.json'), 'utf8'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };

const PRESETS = [null, 'General', 'German Einfamilienhaus', 'Farming Shed'];
// a fixed body set for the typology advisory: 4 columns 6 x 30 m, eave beam 2.0 m, ridge 3.4 m, plus a door
const ELS = [[0, 0], [6, 0], [0, 30], [6, 30]].map(p => ({ class: 'IfcColumn', vertices: [[p[0], p[1], 0], [p[0], p[1], 2]], z1: 2 }))
  .concat([{ class: 'IfcBeam', vertices: [], z1: 2.0 }, { class: 'IfcRoof', vertices: [], z1: 3.4 }, { class: 'IfcDoor', vertices: [], z1: 1.8 }]);
const LIBROWS = [{ id: 'a' }, { id: 'b', building_types: ['Farming Shed'] }, { id: 'c', building_types: ['German Einfamilienhaus', 'General'] }, { id: 'd', building_types: ['General'] }];

// -> { key: [value, source, basis] } for the base keys `keys` + the type-level outputs, under one preset given as an editor choice (or as the drawing's @DEFAULT)
function snap(ref, preset, keys, via) {
  const sheets = via === 'file' && preset ? [{ desc: { defaults: [{ key: 'building.type', value: preset, by: 'witness' }] } }] : [];
  const choices = via !== 'file' && preset ? { 'building.type': preset } : {};
  const D = DF.create(ref, sheets, choices), T = D.type(), out = { keys: {}, type: T };
  keys.forEach(k => { const r = D.table().find(x => x.key === k); out.keys[k] = [r.value, D.source(k), r.basis_in_force]; });
  const bt = (ref.building_types || {})[T] || {};
  out.typology = JSON.stringify(TY.advise(ELS, T, ref));
  out.bay_rule = JSON.stringify((bt.edits && bt.edits.bay_repeat) || null);
  out.library = LT.offered(LIBROWS, T).map(r => r.id).join(',');
  out.occupancy = T;   // dxf2ifc.js writes the type name in force as Pset_BuildingCommon.OccupancyType
  return out;
}
function snapAll(ref, keys) { const o = {}; PRESETS.forEach(p => { o[String(p)] = snap(ref, p, keys, 'choice'); if (p) o[p + '@file'] = snap(ref, p, keys, 'file'); }); return o; }
function diff(a, b) {
  const d = []; Object.keys(a).forEach(p => {
    if (!b[p]) { d.push(p + ': missing'); return; }
    Object.keys(a[p].keys).forEach(k => { if (JSON.stringify(a[p].keys[k]) !== JSON.stringify(b[p].keys[k])) d.push(p + ' ' + k + ': ' + JSON.stringify(a[p].keys[k]) + ' -> ' + JSON.stringify(b[p].keys[k])); });
    ['type', 'typology', 'bay_rule', 'library', 'occupancy'].forEach(f => { if (a[p][f] !== b[p][f]) d.push(p + ' ' + f + ' changed'); });
  });
  return d;
}

if (process.argv.includes('--capture')) {
  const keys = Object.keys(REG.defaults).sort();
  fs.mkdirSync(path.dirname(FIX), { recursive: true });
  fs.writeFileSync(FIX, JSON.stringify({ note: 'W-LAYERS-SAME fixture: dxf2defaults on origin/main BEFORE §D118 (captured by witness_dxf_layers.js --capture); never regenerate after the change', keys: keys, snap: snapAll(REG, keys) }, null, 1) + '\n');
  console.log('§LAYERS_CAPTURE wrote ' + FIX + ' keys=' + keys.length + ' presets=' + PRESETS.length);
  process.exit(0);
}

// ---------- W-LAYERS-SAME ----------
const FX = JSON.parse(fs.readFileSync(FIX, 'utf8')), now = snapAll(REG, FX.keys);
const nType = Object.keys(FX.snap).reduce((n, p) => n + Object.values(FX.snap[p].keys).filter(r => r[1] === 'type').length, 0);
ok('S0 not vacuous: the fixture holds every base key of main under each preset, and type-sourced values to compare', FX.keys.length >= 100 && nType >= 10, 'keys=' + FX.keys.length + ' snapshots=' + Object.keys(FX.snap).length + ' type_sourced=' + nType);
// §D118 PHASE 3 (DXF2BIM_ARCHITECT_REVIEW.md): the one intended difference since the capture: the pitch basis under German Einfamilienhaus cites both makers; its value and
// source must still be the fixture's. Any other difference, or this one with a changed value / source, fails S1.
const INTENDED = /^German Einfamilienhaus(@file)? roof\.slope_deg: /;
const dS1 = diff(FX.snap, now), dInt = dS1.filter(d => INTENDED.test(d)), dOther = dS1.filter(d => !INTENDED.test(d));
const intOk = dInt.every(d => { const m = /: (\[.*\]) -> (\[.*\])$/.exec(d); if (!m) return false; const a = JSON.parse(m[1]), b = JSON.parse(m[2]); return a[0] === b[0] && a[1] === b[1] && /Bien-Zenker/.test(b[2]); });
ok('S1 every base key of main resolves to the same value, source class and basis under no type / General / German Einfamilienhaus / Farming Shed (choice and @DEFAULT); the one intended difference (phase 3: the pitch basis cites both makers) keeps value and source',
  dOther.length === 0 && intOk, dOther.slice(0, 6).join(' | ') || (Object.keys(now).length + ' snapshots x ' + FX.keys.length + ' keys identical but the intended ' + dInt.length + ' (pitch basis, value + source equal: ' + intOk + ')'));
ok('S2 typology advisories, bay rule, library filter and IFC OccupancyType name unchanged for every preset', Object.keys(FX.snap).every(p => ['typology', 'bay_rule', 'library', 'occupancy'].every(f => FX.snap[p][f] === now[p][f])), Object.keys(now).map(p => p + '=' + now[p].occupancy + '/' + now[p].library).join(' '));
const added = Object.keys(REG.defaults).filter(k => FX.keys.indexOf(k) < 0).sort();
console.log('§LAYERS_SAME keys_main=' + FX.keys.length + ' keys_now=' + Object.keys(REG.defaults).length + ' added=[' + added.join(', ') + '] type_sourced=' + nType);
// falsifier: one migrated value moved by 0.01 must be named
{
  const r = JSON.parse(JSON.stringify(REG)); let k = null;
  if (Array.isArray(r.layered) && r.layered.length) { const e = r.layered.find(q => typeof q.value === 'number'); e.value = +(e.value + 0.01).toFixed(4); k = e.key; }
  else { const o = r.building_types['German Einfamilienhaus'].overrides; k = 'wall.height'; o[k].value += 0.01; }
  const d = diff(FX.snap, snapAll(r, FX.keys));
  ok('F1 a migrated value moved by 0.01 is named (' + k + ')', d.some(x => x.indexOf(' ' + k + ':') >= 0), d.slice(0, 2).join(' | ') || 'NOT caught');
}

// ---------- W-LAYERS-PICK (synthetic registry, so the order is judged apart from today's data) ----------
if (!Array.isArray(REG.layered)) { ok('P0 the registry has a `layered` list (§D118.2)', false, 'no layered list: the layer resolver is not in place'); }
else {
  const base = { defaults: { 'building.type': { element: 'Building', value: 'General', unit: 'text', kind: 'guess', basis: 'b', options: ['General', 'X'] } }, building_types: { General: { about: 'g' }, X: { about: 'x', facets: { country: 'C1', use: 'U1', construction: 'K1', style: 'S1' } } } };
  ['country', 'use', 'construction', 'style'].forEach(L => { base.defaults['building.' + L] = { element: 'Building', value: '', unit: 'text', kind: 'guess', basis: 'facet', options: [] }; });
  base.defaults['k'] = { element: 'Wall', value: 1, unit: 'm', kind: 'guess', basis: 'base' };
  base.facets = { country: [{ value: 'C1', about: '' }], use: [{ value: 'U1', about: '' }], construction: [{ value: 'K1', about: '' }], style: [{ value: 'S1', about: '' }] };
  const W = { country: { country: 'C1' }, use: { use: 'U1' }, usecountry: { country: 'C1', use: 'U1' }, construction: { construction: 'K1' }, style: { style: 'S1' } };
  const VAL = { country: 2, use: 3, usecountry: 4, construction: 5, style: 6 };
  const reg = names => { const r = JSON.parse(JSON.stringify(base)); r.layered = names.map(n => ({ key: 'k', value: VAL[n], when: W[n], basis: n, kind: 'convention', n: 1, sources: ['s'] })); return r; };
  const pick = (r, ch, sh) => DF.create(r, sh || [], Object.assign({ 'building.type': 'X' }, ch || {})).get('k');
  const order = ['style', 'construction', 'usecountry', 'use', 'country'];   // §D118.3, most specific first
  let fault = [];
  order.forEach((n, i) => { const rest = order.slice(i); const got = pick(reg(rest)); if (got !== VAL[n]) fault.push(n + ' over [' + rest.slice(1).join(',') + '] -> ' + got); });
  ok('P1 specificity: style > construction > use + country > use > country, each beats every less specific layer', fault.length === 0, fault.join(' | ') || order.join(' > '));
  ok('P2 no applicable layer -> the base value', DF.create(reg(order), [], { 'building.type': 'General' }).get('k') === 1, 'General (no facets) -> ' + DF.create(reg(order), [], { 'building.type': 'General' }).get('k'));
  const file = [{ desc: { defaults: [{ key: 'k', value: 9, by: 'w' }] } }];
  ok('P3 a drawing @DEFAULT beats every layer', pick(reg(order), {}, file) === 9, 'got ' + pick(reg(order), {}, file));
  ok('P4 an editor choice beats every layer', pick(reg(order), { k: 8 }) === 8, 'got ' + pick(reg(order), { k: 8 }));
  const unk = [{ desc: { defaults: [{ key: 'building.style', value: 'NoSuchMaker', by: 'w' }] } }], Du = DF.create(reg(['style']), unk, { 'building.type': 'X' });
  ok('P5 an unknown facet value in a sheet -> a gap row (invalid) and the base is used', Du.get('k') === 1 && Du.invalid().some(b => b.key === 'building.style'), 'k=' + Du.get('k') + ' invalid=' + JSON.stringify(Du.invalid()));
  const tie = reg(['use']); tie.layered.push({ key: 'k', value: 7, when: { use: 'U1' }, basis: 'dup', kind: 'convention', n: 1, sources: ['s'] });
  const Dt = DF.create(tie, [], { 'building.type': 'X' });
  ok('P6 two overrides of one key with equal specificity -> refused (gap row, base), never by file order', Dt.get('k') === 1 && Dt.invalid().some(b => b.key === 'k'), 'k=' + Dt.get('k') + ' invalid=' + JSON.stringify(Dt.invalid()));
  const Df = DF.create(reg(order), [{ desc: { defaults: [{ key: 'building.style', value: 'S1', by: 'w' }] } }], { 'building.type': 'General' });
  ok('P7 a facet stated on its own (no preset) puts its layer in force', Df.get('k') === 6 && Df.facets().style === 'S1', 'k=' + Df.get('k') + ' facets=' + JSON.stringify(Df.facets()));
  // falsifier: swap two ranks in a copy of the resolver's rank table -> P1 must fail
  const RK = DF.RANK, save = Object.assign({}, RK); RK.style = save.construction; RK.construction = save.style;
  const sw = pick(reg(['style', 'construction'])); Object.assign(RK, save);
  ok('F2 swapping two ranks (style <-> construction) changes the pick, so P1 judges the rank table', sw === VAL.construction, 'swapped -> ' + sw);
}

// ---------- §D118 PHASE 3: Bien-Zenker door heads under style (DXF2BIM_ARCHITECT_REVIEW.md §D118 PHASE 3 SPEC) ----------
{ const G = 'German Einfamilienhaus', row = (D, k) => D.table().find(x => x.key === k);
  const viaFile = (ref, kv) => DF.create(ref, [{ desc: { defaults: Object.keys(kv).map(k => ({ key: k, value: kv[k], by: 'witness' })) } }], {});
  const viaChoice = (ref, kv) => DF.create(ref, [], kv);
  const keysAll = Object.keys(REG.defaults), others = D0 => D1 => keysAll.filter(k => k !== 'door.height' && k !== 'building.style' && JSON.stringify([D0.get(k), D0.source(k)]) !== JSON.stringify([D1.get(k), D1.source(k)]));
  const base = viaChoice(REG, { 'building.type': G });
  const e1 = [viaFile(REG, { 'building.type': G, 'building.style': 'Bien-Zenker' }), viaChoice(REG, { 'building.type': G, 'building.style': 'Bien-Zenker' })];
  const b1 = [viaFile(REG, { 'building.type': G }), base];   // each variant against the preset made the same way (a sheet @DEFAULT reads source 'file', a choice 'choice')
  const e1ok = e1.every((D, i) => D.get('door.height') === 2.21 && D.source('door.height') === 'type' && /Bien-Zenker/.test(row(D, 'door.height').basis_in_force) && /17/.test(row(D, 'door.height').basis_in_force) && others(b1[i])(D).length === 0);
  ok('E1 German Einfamilienhaus + building.style=Bien-Zenker (sheet @DEFAULT and editor choice): door.height 2.21 from the type layer, its basis names the maker and the 17 printed sizes; every other key = the preset without style',
    e1ok, e1.map((D, i) => D.get('door.height') + ' ' + D.source('door.height') + ' others changed=' + JSON.stringify(others(b1[i])(D).slice(0, 3))).join(' | ') + ' basis="' + String(row(e1[0], 'door.height').basis_in_force).slice(0, 90) + '"');
  ok('E2 German Einfamilienhaus, no style: door.height = the base 2.1', base.get('door.height') === 2.1 && base.source('door.height') === 'default', 'door.height=' + base.get('door.height') + ' ' + base.source('door.height'));
  const e3 = viaChoice(REG, { 'building.style': 'Bien-Zenker' });
  ok('E3 building.style=Bien-Zenker with no preset: door.height 2.21; roof.slope_deg the base 15 (the pitch needs country + use)', e3.get('door.height') === 2.21 && e3.get('roof.slope_deg') === 15, 'door.height=' + e3.get('door.height') + ' roof.slope_deg=' + e3.get('roof.slope_deg') + ' facets=' + JSON.stringify(e3.facets()));
  const noE = JSON.parse(JSON.stringify(REG)); noE.layered = noE.layered.filter(e => !(e.key === 'door.height' && e.when && e.when.style === 'Bien-Zenker'));
  const ef = viaChoice(noE, { 'building.type': G, 'building.style': 'Bien-Zenker' });
  ok('E-F the Bien-Zenker door.height entry removed: E1 would fail (door.height back to 2.1)', ef.get('door.height') === 2.1 && noE.layered.length === REG.layered.length - 1, 'door.height=' + ef.get('door.height') + ' entries ' + REG.layered.length + ' -> ' + noE.layered.length);
}
console.log(`§RESULT judged=${judged} fails=${fails} ${fails ? 'FAIL' : 'PASS'}`);
process.exit(fails ? 1 : 0);
