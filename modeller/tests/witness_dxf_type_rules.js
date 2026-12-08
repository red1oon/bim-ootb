#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-TYPE-RULES (prompts/DXF2BIM_ARCHITECT_REVIEW.md §D117 R1 + R2). Read the log after every run; exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: "a building type is thin and changes building facts only" was practice, not a check (§D116.1). A type that adds a key,
// overrides how a drawing is READ (suggest / Set / analytical keys), carries a value of the wrong kind, or cites nothing, must fail here, on EVERY type of the live registry.
'use strict';
const path = require('path'), REG = require(path.join(__dirname, '..', 'element_defaults.json'));
const READER = ['suggest', 'Set', 'analytical'];   // §D117 R2: drawing reading, sheet handling, analysis snapping: the same for every building type
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };

// -> [problems] for one registry object; pure, so the falsifiers below run the SAME checks on broken copies
function problems(reg) {
  const out = [], base = reg.defaults || {};
  Object.keys(reg.building_types || {}).forEach(T => {
    const t = reg.building_types[T], ov = t.overrides || {}, keys = Object.keys(ov);
    if (keys.length && !((t.sources || []).length && t.sources.every(s => s.label && s.url && s.confidence))) out.push(`${T}: overrides ${keys.length} keys but cites no source (label, url, confidence)`);
    keys.forEach(k => {
      const b = base[k], o = ov[k];
      if (!b) { out.push(`${T}.${k}: not a base key (a type adds no key)`); return; }
      if (READER.indexOf(b.element) >= 0) out.push(`${T}.${k}: element ${b.element} is drawing reading, the same for every type`);
      if (!o || o.value === undefined || o.value === null) out.push(`${T}.${k}: no value`);
      else if (b.unit === 'text') { if (Array.isArray(b.options) && b.options.length && b.options.map(String).indexOf(String(o.value)) < 0) out.push(`${T}.${k}: ${o.value} is not one of the base options`); }
      else if (typeof o.value !== 'number' || !isFinite(o.value) || o.value < 0) out.push(`${T}.${k}: ${JSON.stringify(o.value)} is not a non-negative number (dxf2defaults reads every non-text key as one)`);
      if (!o || !String(o.basis || '').trim()) out.push(`${T}.${k}: no basis (the evidence behind the value)`);
    });
  });
  return out;
}

// the live registry: every type
const live = problems(REG), types = Object.keys(REG.building_types || {});
const nOv = types.reduce((n, T) => n + Object.keys(REG.building_types[T].overrides || {}).length, 0);
ok('T0 not vacuous: the registry has building types with overrides to judge', types.length >= 2 && nOv >= 1, `types=${types.length} [${types.join(', ')}] overrides=${nOv}`);
ok('T1 R1 + R2 hold on every type of the live registry', live.length === 0, live.length ? live.join(' | ') : `${nOv} overrides checked`);
console.log('§TYPE_RULES ' + types.map(T => `${T}=${Object.keys(REG.building_types[T].overrides || {}).length}`).join(' ') + ` reader_keys=${Object.keys(REG.defaults).filter(k => READER.indexOf(REG.defaults[k].element) >= 0).length} of ${Object.keys(REG.defaults).length}`);

// falsifiers: the same checks must catch each break
const copy = () => JSON.parse(JSON.stringify(REG)), G = 'German Einfamilienhaus';
const breaks = [
  ['F1 an override of a drawing-reading key (suggest.grid_reach)', r => { r.building_types[G].overrides['suggest.grid_reach'] = { value: 1, basis: 'x' }; }],
  ['F2 an override without a basis', r => { const k = Object.keys(r.building_types[G].overrides)[0]; delete r.building_types[G].overrides[k].basis; }],
  ['F3 an override of a key the base lacks', r => { r.building_types[G].overrides['roof.knee_wall_invented'] = { value: 0.2, basis: 'x' }; }],
  ['F4 a type with overrides and no source', r => { r.building_types[G].sources = []; }],
  ['F5 a text value for a numeric key', r => { const k = Object.keys(r.building_types[G].overrides).find(q => r.defaults[q].unit !== 'text'); r.building_types[G].overrides[k].value = 'tall'; }]
];
breaks.forEach(([id, f]) => { const r = copy(); f(r); const added = problems(r).filter(q => live.indexOf(q) < 0); ok(id + ': caught', added.length > 0, added.join(' | ') || 'NOT caught'); });

console.log(`§RESULT judged=${judged} fails=${fails} ${fails ? 'FAIL' : 'PASS'}`);
process.exit(fails ? 1 : 0);
