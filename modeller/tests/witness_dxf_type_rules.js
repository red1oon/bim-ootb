#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-TYPE-RULES + W-LAYERS-RULES (prompts/DXF2BIM_ARCHITECT_REVIEW.md §D117 R1 + R2, §D118.6). Read the log after every run; exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: "a building type is thin and changes building facts only" was practice, not a check (§D116.1). Since §D118 a type is a PRESET of
// facets and its values are entries of `layered`. An entry that adds a key, overrides how a drawing is READ (suggest / Set / analytical keys), carries a value of the
// wrong kind, cites nothing, uses an unknown layer or facet, claims `measured` with n = 0, or ties another entry of the same key at the same specificity must fail here,
// on EVERY entry of the live registry; a preset that names an unknown facet, or still carries `overrides`, fails too.
'use strict';
const path = require('path'), REG = require(path.join(__dirname, '..', 'element_defaults.json')), DF = require(path.join(__dirname, '..', 'dxf2defaults.js'));
const READER = ['suggest', 'Set', 'analytical'];   // §D117 R2: drawing reading, sheet handling, analysis snapping: the same for every building type
const KINDS = ['standard', 'measured', 'convention'];
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const weight = when => Object.keys(when).reduce((s, L) => s + Math.pow(2, DF.RANK[L] - 1), 0);

// -> [problems] for one registry object; pure, so the falsifiers below run the SAME checks on broken copies
function problems(reg) {
  const out = [], base = reg.defaults || {}, F = reg.facets || {}, srcs = reg.sources || [];
  const known = L => (F[L] || []).map(f => f.value);
  Object.keys(F).forEach(L => { if (!DF.RANK[L]) out.push(`facets.${L}: not a layer (${DF.LAYERS.join(', ')})`); (F[L] || []).forEach(f => { if (!f.value || !String(f.about || '').trim()) out.push(`facets.${L}: a value without its about`); }); });
  DF.LAYERS.forEach(L => { const b = base['building.' + L]; if (!b) out.push(`building.${L}: the facet key is missing from the base`); else if (JSON.stringify((b.options || []).slice().sort()) !== JSON.stringify(known(L).slice().sort())) out.push(`building.${L}: options ${JSON.stringify(b.options)} differ from facets.${L}`); });
  Object.keys(reg.building_types || {}).forEach(T => {
    const t = reg.building_types[T];
    if (t.overrides) out.push(`${T}: still carries overrides (§D118: values live in layered)`);
    Object.keys(t.facets || {}).forEach(L => { if (!DF.RANK[L]) out.push(`${T}.facets.${L}: not a layer`); else if (known(L).indexOf(t.facets[L]) < 0) out.push(`${T}.facets.${L}=${t.facets[L]}: not a listed facet`); });
  });
  (reg.layered || []).forEach((e, i) => {
    const id = `layered[${i}] ${e.key} ${JSON.stringify(e.when)}`, b = base[e.key], w = e.when || {};
    if (!b) { out.push(`${id}: not a base key (a layer adds no key)`); return; }
    if (READER.indexOf(b.element) >= 0) out.push(`${id}: element ${b.element} is drawing reading, the same for every building`);
    if (/^building\./.test(e.key)) out.push(`${id}: a layer does not set a building facet or type`);
    if (!Object.keys(w).length) out.push(`${id}: an empty when (that is the base)`);
    Object.keys(w).forEach(L => { if (!DF.RANK[L]) out.push(`${id}: ${L} is not a layer`); else if (known(L).indexOf(w[L]) < 0) out.push(`${id}: ${L}=${w[L]} is not a listed facet`); });
    if (e.value === undefined || e.value === null) out.push(`${id}: no value`);
    else if (b.unit === 'text') { if (Array.isArray(b.options) && b.options.length && b.options.map(String).indexOf(String(e.value)) < 0) out.push(`${id}: ${e.value} is not one of the base options`); }
    else if (typeof e.value !== 'number' || !isFinite(e.value) || e.value < 0) out.push(`${id}: ${JSON.stringify(e.value)} is not a non-negative number (dxf2defaults reads every non-text key as one)`);
    if (!String(e.basis || '').trim()) out.push(`${id}: no basis (the evidence behind the value)`);
    if (KINDS.indexOf(e.kind) < 0) out.push(`${id}: kind ${e.kind} is not one of ${KINDS.join(' | ')}`);
    if (!(Number.isInteger(e.n) && e.n >= 0)) out.push(`${id}: n ${e.n} is not a count`);
    if (e.kind === 'measured' && !(e.n >= 1)) out.push(`${id}: measured with n = ${e.n}`);
    if (!(e.sources || []).length) out.push(`${id}: cites no source`);
    (e.sources || []).forEach(l => { const s = srcs.find(q => q.label === l); if (!s || !s.url || !s.confidence) out.push(`${id}: source "${l}" is not listed with url + confidence`); });
  });
  const seen = {};
  (reg.layered || []).forEach(e => { if (!e.when || !Object.keys(e.when).every(L => DF.RANK[L])) return; const k = e.key + ' ' + JSON.stringify(Object.keys(e.when).sort().map(L => [L, e.when[L]])); (seen[k] = seen[k] || []).push(e); });
  Object.keys(seen).forEach(k => { if (seen[k].length > 1) out.push(`${k}: ${seen[k].length} entries at the same layers and facets (specificity ${weight(seen[k][0].when)}): refused, never file-ordered`); });
  return out;
}

// the live registry: every preset and every layered entry
const live = problems(REG), types = Object.keys(REG.building_types || {}), LY = REG.layered || [];
ok('T0 not vacuous: the registry has presets with facets and layered entries to judge', types.length >= 2 && types.some(T => Object.keys(REG.building_types[T].facets || {}).length) && LY.length >= 1, `presets=${types.length} [${types.join(', ')}] layered=${LY.length}`);
ok('T1 R1 + R2 + §D118 rules hold on every preset and layered entry of the live registry', live.length === 0, live.length ? live.join(' | ') : `${LY.length} entries checked`);
const perType = T => DF.create(REG, [], { 'building.type': T }).table().filter(q => q.source === 'type' && q.layer).length;
console.log('§TYPE_RULES ' + types.map(T => `${T}=${perType(T)}`).join(' ') + ` layered=${LY.length} reader_keys=${Object.keys(REG.defaults).filter(k => READER.indexOf(REG.defaults[k].element) >= 0).length} of ${Object.keys(REG.defaults).length}`);
console.log('§LAYERS_RULES ' + DF.LAYERS.map(L => L + '=[' + ((REG.facets || {})[L] || []).map(f => f.value).join(',') + ']').join(' ') + ' kinds=' + KINDS.map(k => k + ':' + LY.filter(e => e.kind === k).length).join(','));

// falsifiers: the same checks must catch each break
const copy = () => JSON.parse(JSON.stringify(REG)), first = r => r.layered[0];
const breaks = [
  ['F1 an entry for a drawing-reading key (suggest.grid_reach)', r => { r.layered.push({ key: 'suggest.grid_reach', value: 1, when: { use: 'dwelling' }, basis: 'x', kind: 'convention', n: 1, sources: [r.sources[0].label] }); }],
  ['F2 an entry without a basis', r => { delete first(r).basis; }],
  ['F3 an entry for a key the base lacks', r => { r.layered.push({ key: 'roof.knee_wall_invented', value: 0.2, when: { use: 'dwelling' }, basis: 'x', kind: 'convention', n: 1, sources: [r.sources[0].label] }); }],
  ['F4 an entry with no source', r => { first(r).sources = []; }],
  ['F5 a text value for a numeric key', r => { r.layered.find(e => r.defaults[e.key].unit !== 'text').value = 'tall'; }],
  ['F6 two entries of one key at equal specificity', r => { const e = JSON.parse(JSON.stringify(first(r))); e.value = e.value + 1; r.layered.push(e); }],
  ['F7 an unknown facet in a when', r => { first(r).when = { country: 'Atlantis' }; }],
  ['F8 measured with n = 0', r => { const e = r.layered.find(q => q.kind === 'measured'); e.n = 0; }],
  ['F9 a preset that still carries overrides', r => { r.building_types['Farming Shed'].overrides = { 'door.height': { value: 1.83, basis: 'x' } }; }],
  ['F10 a preset naming an unlisted facet', r => { r.building_types['German Einfamilienhaus'].facets.style = 'NoSuchMaker'; }]
];
breaks.forEach(([id, f]) => { const r = copy(); f(r); const added = problems(r).filter(q => live.indexOf(q) < 0); ok(id + ': caught', added.length > 0, added.join(' | ') || 'NOT caught'); });

console.log(`§RESULT judged=${judged} fails=${fails} ${fails ? 'FAIL' : 'PASS'}`);
process.exit(fails ? 1 : 0);
