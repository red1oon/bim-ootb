#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-DW-DEWORDS, prompts/PDF2BIM_VECTOR_PROBE.md §67. Read the log after every run.
// ISSUE THIS PROVES OR DISPROVES: a German-named room ("Küche", "Bad / Dusche / WC") got no space type, so the schedule walk placed nothing in it;
// and adding German must not change any English / Malay label. Runs the SHIPPED _spaceTypeFor / placeSchedule / applyRulesPatch on the real duplex_rules.db.
// Command: NODE_PATH=~/bim-compiler/node_modules node modeller/tests/witness_dw_german_room_words.js
'use strict';
const fs = require('fs'), path = require('path');
const initSqlJs = require('sql.js');
const ROOT = path.join(__dirname, '..', '..'), DW = require(path.join(ROOT, 'modeller', 'disc_walker.js'));
let fail = 0, pass = 0; const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; console.log((ok ? '  PASS ' : '  ✗ FAIL ') + name + ' got=' + JSON.stringify(got) + (ok ? '' : ' want=' + JSON.stringify(want))); };
const typeOf = l => DW._spaceTypeFor('ACMV', { label: l });
const NAMES = [['Küche', 'KITCHEN'], ['Kochen', 'KITCHEN'], ['Kochen/Essen', 'KITCHEN'], ['Wohnen/Essen', 'OPEN_PLAN'], ['Wohnen', 'LIVING'], ['Wohnzimmer', 'LIVING'], ['Essen', 'DINING'], ['Esszimmer', 'DINING'],
  ['Schlafzimmer 1', 'BEDROOM'], ['Kinderzimmer 2', 'BEDROOM'], ['Bad', 'BATHROOM'], ['Bad / Dusche / WC 1', 'BATHROOM'], ['Dusche/WC', 'BATHROOM'], ['WC', 'BATHROOM'], ['Diele', 'CORRIDOR'], ['Flur', 'CORRIDOR'],
  ['Windfang', 'LOBBY'], ['Treppe 1', 'STAIR'], ['Arbeitszimmer', 'OFFICE'], ['Abstellraum 2', 'STORAGE'], ['Speis', 'STORAGE'], ['SPK', 'STORAGE'], ['Technikraum', 'MECHANICAL'], ['Technik', 'MECHANICAL'], ['HZG', 'MECHANICAL'],
  ['Offene Küche', 'KITCHEN'], ['KÜCHE', 'KITCHEN'], ['Zimmer', 'BEDROOM'], ['Zimmer 1', 'BEDROOM'], ['Zimmer 2', 'BEDROOM'],
  ['Schlafen', 'BEDROOM'], ['KIND', 'BEDROOM'], ['Arbeiten', 'OFFICE'], ['DU/WC', 'BATHROOM']];   // §75: short forms printed on a catalogue plan
const NOT = ['Arbeits-Zimmer', 'Wohn Zimmer', 'Gäste Zimmer', 'Ankleide', 'Schrankraum', 'Garderobe', 'Empore', 'Galerie', 'Sauna', 'Bibliothek', 'Kaminzimmer', 'WIFA', 'Balkon', 'Dachterrasse', 'Terrasse', 'Atrium', 'Luftraum', 'Wohnfläche', 'K', 'Che', 'Kind Ecke', 'Nicht Schlafen Ecke'];
(async () => {
  const SQL = await initSqlJs();
  const bin = fs.readFileSync(path.join(ROOT, 'modeller', 'duplex_rules.db'));
  const patch = fs.readFileSync(path.join(ROOT, 'modeller', 'patches', 'duplex_rules.db.sql'), 'utf8');
  const open = withPatch => { const db = new SQL.Database(new Uint8Array(bin)); const log0 = console.log; console.log = () => {}; const ok = DW.applyRulesPatch(db, 'duplex_rules.db', withPatch ? patch : patch.replace(/-- BEGIN §DE-ROOM-WORDS[\s\S]*?-- END §DE-ROOM-WORDS/, '')); console.log = log0; if (!ok) { console.log('  ✗ FAIL patch did not apply'); process.exit(1); } return db; };
  const n = (db, sql) => db.exec(sql)[0].values[0][0];
  const base = open(false), de = open(true);
  console.log('G1 printed German names type as §67 says'); DW.dwOpen(de);
  NAMES.forEach(([l, t]) => eq('"' + l + '"', typeOf(l), t));
  console.log('G2 unmapped and non-room words stay untyped');
  NOT.forEach(l => eq('"' + l + '"', typeOf(l), null));
  console.log('G3 every type value and earlier alias resolves the same with and without the patch');
  const labels = base.exec('SELECT value FROM rule_space_type UNION SELECT alias FROM rule_space_alias')[0].values.map(r => r[0]);
  const all = labels.concat(labels.map(l => 'Staff ' + l.replace(/_/g, ' ')), ['Haz. Stor.', 'Female WC #2', 'Meeting Room', 'Staff Lounge', 'Kitchen / Office']);
  DW.dwOpen(base); const before = all.map(typeOf); DW.dwOpen(de); const after = all.map(typeOf);
  const diff = all.filter((l, i) => before[i] !== after[i]); eq('changed of ' + all.length + ' labels', diff, []);
  console.log('G4 red control: without the block German names are untyped'); DW.dwOpen(base);
  eq('typed without the block (WC is the one earlier alias)', NAMES.filter(([l]) => typeOf(l) !== null).map(x => x[0]), ['Bad / Dusche / WC 1', 'Dusche/WC', 'WC', 'DU/WC']);
  console.log('G5 patch twice, same rows');
  const c = db => n(db, 'SELECT COUNT(*) FROM rule_space_alias'); const c1 = c(de); const log0 = console.log; console.log = () => {}; DW.applyRulesPatch(de, 'duplex_rules.db', patch); console.log = log0;
  eq('alias rows', c(de), c1); eq('the block added rows', c1 > c(base), true);
  console.log('G6 decomposed umlaut'); DW.dwOpen(de);
  eq('NFD exact', typeOf('Küche'.normalize('NFD')), 'KITCHEN'); eq('NFD in a longer name', typeOf('Offene Küche'.normalize('NFD')), 'KITCHEN');
  console.log('G7 a German-named house: the schedule walk places in it');
  const house = () => { const s = new SQL.Database(); s.run('CREATE TABLE elements_meta (guid TEXT, ifc_class TEXT, element_name TEXT, discipline TEXT, storey TEXT); CREATE TABLE element_transforms (guid TEXT, center_x REAL, center_y REAL, center_z REAL, bbox_x REAL, bbox_y REAL, bbox_z REAL, rotation_x REAL DEFAULT 0, rotation_y REAL DEFAULT 0, rotation_z REAL DEFAULT 0);');
    ['Küche', 'Bad / Dusche / WC', 'Schlafzimmer', 'Diele'].forEach((l, i) => { s.run('INSERT INTO elements_meta VALUES (?,?,?,?,?)', ['r' + i, 'IfcSpace', l, 'ARC', 'EG']); s.run('INSERT INTO element_transforms (guid,center_x,center_y,center_z,bbox_x,bbox_y,bbox_z) VALUES (?,?,?,?,?,?,?)', ['r' + i, i * 10, 0, 1.4, 4, 4, 2.6]); }); return s; };
  const walk = (rules, d) => { DW.dwOpen(rules); const log = console.log; console.log = () => {}; const r = DW.placeSchedule(d, house()); console.log = log; return r; };
  ['PLB', 'ELEC'].forEach(d => { const on = walk(de, d), off = walk(base, d); console.log('  §DEWORDS_WALK disc=' + d + ' spaces=' + on.spaces + ' placed_with=' + on.placements.length + ' placed_without=' + off.placements.length + ' untyped_without=' + off.skippedSpaces.length);
    eq(d + ' places with the block', on.placements.length > off.placements.length && on.skippedSpaces.length === 0, true); });
  console.log('§W-DW-DEWORDS ' + (fail ? 'FAIL' : 'PASS') + ' pass=' + pass + ' fail=' + fail);
  process.exit(fail ? 1 : 0);
})();
