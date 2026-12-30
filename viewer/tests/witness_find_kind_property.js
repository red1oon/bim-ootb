// ⚠ DO NOT REMOVE — Scope guard
// Scope: node §-witness for prompts/BIM_PROJECT_FINANCE_LANE.md §KIND_PROPERTY — the ONE owner viewer/find_kind_property.js,
//   run on the REAL Civil Works model (element_psets as the importer wrote it), not a fixture.
//   Issue it proves or disproves: Find › Geotechnical lists ONE "Building Element Proxy (9145)" row, so the piles (7,575) cannot be
//   selected or pushed. PASS = the rule names the kinds (piles 7,575, ...) from the data; FAIL = it does not, or it fires elsewhere.
//   Falsifiers (each must change the verdict): F1 one pile loses its kind value (coverage) · F2 every kind value made equal (1 value) ·
//   F3 the table absent. INCONCLUSIVE (exit 2) when the model DB is absent or has no element_psets (nothing judged).
//   READ tests/witness_find_kind_property.log before any conclusion (exit code is NOT evidence).
// Run: cd <wt>/viewer && MODEL_DB=<the owner's Civil Works model db> node tests/witness_find_kind_property.js   (default buildings/CivilWorks.db)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const initSqlJs = require(process.env.SQLJS || path.join(os.homedir(), 'bim-ootb/tests/node_modules/sql.js'));
const K = Object.assign({}, require('../find_kind_property.js'));
// BREAK=hardcode — the rule this owner replaces (a typed property name, cpe_road_panels.js style): the witness MUST FAIL (F1/F2 + the survey)
if (process.env.BREAK === 'hardcode') K.pick = (q, g) => ((g.col === 'storey' || g.col === 'discipline') && q("SELECT 1 FROM sqlite_master WHERE name='element_psets'").length) ? { pset: '02 Civil Works Design Parameter (Geotech)', name: '15_Name', values: 4 } : null;
const DBP = process.env.MODEL_DB || path.join(__dirname, '..', 'buildings', 'CivilWorks.db');
const log = [];
let fails = 0, judged = 0, inconclusive = null;
function S(m) { log.push(m); console.log(m); }
function verdict(ok, label, detail) { judged++; if (!ok) fails++; S('   ' + (ok ? 'OK  ' : 'FAIL') + ' ' + label + (detail ? ' — ' + detail : '')); }
function finish() {
  const v = inconclusive ? 'INCONCLUSIVE (' + inconclusive + ')' : fails ? 'FAIL (fails=' + fails + ' judged=' + judged + ')' : 'PASS (judged=' + judged + ')';
  S('\n§W-FIND-KIND ' + v);
  fs.writeFileSync(path.join(__dirname, 'witness_find_kind_property.log'), log.join('\n') + '\n');
  process.exit(inconclusive ? 2 : fails ? 1 : 0);
}
function qOf(db) { return (sql, p) => { const r = db.exec(sql, p || []); return r.length ? r[0].values : []; }; }
// every (discipline, class) group the disc tree lists, with what the rule says about it
function survey(q) {
  return q('SELECT discipline, ifc_class, COUNT(*) FROM elements_meta WHERE discipline IS NOT NULL GROUP BY 1, 2').map(r => {
    const g = { col: 'discipline', val: r[0], ifc: r[1] }, p = K.pick(q, g);
    return { disc: r[0], ifc: r[1], n: r[2], prop: p ? (p.pset + '/' + p.name) : null, rows: p ? K.values(q, g, p) : [] };
  });
}
(async () => {
  if (process.env.BREAK) S('   §BREAK ' + process.env.BREAK + ' (this run must FAIL)');
  S('§W-FIND-KIND — Find type row → its kinds from the data (' + path.basename(DBP) + ')');
  if (!fs.existsSync(DBP)) { inconclusive = 'model db absent: set MODEL_DB'; return finish(); }
  const SQL = await initSqlJs();
  const buf = fs.readFileSync(DBP), db = new SQL.Database(buf), q = qOf(db);
  if (!q("SELECT 1 FROM sqlite_master WHERE name='element_psets'").length) { inconclusive = 'model has no element_psets: nothing to judge'; return finish(); }
  const t0 = Date.now(), all = survey(q), ms = Date.now() - t0;
  const fired = all.filter(x => x.prop);
  S('   §FIND_KIND_SURVEY groups=' + all.length + ' fired=' + fired.length + ' ms=' + ms);
  fired.forEach(x => S('   §FIND_KIND col=discipline val=' + x.disc + ' ifc=' + x.ifc + ' n=' + x.n + ' prop="' + x.prop + '" values=' + x.rows.length +
    ' rows=[' + x.rows.map(r => r.label + ':' + r.count).join(',') + ']'));
  const geo = all.find(x => x.disc === 'GEOTECH' && x.ifc === 'IfcBuildingElementProxy');
  if (!geo) { inconclusive = 'no GEOTECH proxy group in this model'; return finish(); }
  verdict(!!geo.prop && /\/15_Name$/.test(geo.prop), 'GEOTECH proxies: the rule picks 15_Name (4 values) over 01_Component_Name (2)', geo.prop);
  const want = { 'PILE EMBANKMENT': 7575, 'SOIL NAILING': 1338, 'HORIZONTAL DRAIN': 228, 'REINFORCED CONCRETE WALL': 4 };
  Object.keys(want).forEach(k => { const r = geo.rows.find(x => x.label === k); verdict(!!r && r.count === want[k], 'row "' + k + '" count == ' + want[k], r ? String(r.count) : 'missing'); });
  verdict(geo.rows.length && geo.rows[0].label === 'PILE EMBANKMENT', 'largest kind first (piles)', geo.rows[0] && geo.rows[0].label);
  verdict(geo.rows.reduce((a, r) => a + r.count, 0) === geo.n, 'kind rows sum == the type row (' + geo.n + ')');
  const p = K.pick(q, { col: 'discipline', val: 'GEOTECH', ifc: 'IfcBuildingElementProxy' });
  const pg = K.guids(q, { col: 'discipline', val: 'GEOTECH', ifc: 'IfcBuildingElementProxy' }, p, 'PILE EMBANKMENT');
  verdict(pg.length === 7575 && new Set(pg).size === 7575, 'the piles row selects 7575 distinct guids', String(pg.length));
  verdict(fired.length === 1, 'fires on NO other group of this model', fired.map(x => x.disc + '/' + x.ifc).join(','));
  verdict(K.pick(q, { col: 'discipline; DROP', val: 'GEOTECH', ifc: 'IfcBuildingElementProxy' }) === null, 'a column other than storey/discipline is refused');
  // scope: a building that holds no GEOTECH → null (the tree's bld filter)
  const blds = q('SELECT DISTINCT building FROM elements_meta WHERE building IS NOT NULL').map(r => r[0]);
  const other = blds.find(b => !q("SELECT 1 FROM elements_meta WHERE building=? AND discipline='GEOTECH' LIMIT 1", [b]).length);
  if (other) verdict(K.pick(q, { col: 'discipline', val: 'GEOTECH', ifc: 'IfcBuildingElementProxy', bld: other }) === null, 'scoped to a building without GEOTECH → none', other);
  else S('   §FIND_KIND_SCOPE n/a — every building holds GEOTECH (' + blds.length + ' buildings)');
  // ── falsifiers: break the DATA, the rule must change its answer
  const G = { col: 'discipline', val: 'GEOTECH', ifc: 'IfcBuildingElementProxy' };
  const f1 = new SQL.Database(buf), q1 = qOf(f1);
  f1.run("DELETE FROM element_psets WHERE rowid = (SELECT p.rowid FROM element_psets p JOIN elements_meta m ON m.guid=p.guid WHERE m.discipline='GEOTECH' AND p.name='15_Name' AND p.value='PILE EMBANKMENT' LIMIT 1)");
  const r1 = K.pick(q1, G); S('   §FIND_KIND_F1 one pile without 15_Name → prop=' + (r1 ? r1.pset + '/' + r1.name : 'null'));
  verdict(!r1 || !/15_Name$/.test(r1.name), 'F1 coverage: 15_Name no longer picked when one element lacks it');
  const f2 = new SQL.Database(buf), q2 = qOf(f2);
  f2.run("UPDATE element_psets SET value='X' WHERE name='15_Name'");
  const r2 = K.pick(q2, G); S('   §FIND_KIND_F2 15_Name all equal → prop=' + (r2 ? r2.pset + '/' + r2.name : 'null'));
  verdict(!r2 || r2.name !== '15_Name', 'F2 one value: a property naming the project is not a kind');
  const f3 = new SQL.Database(buf), q3 = qOf(f3);
  f3.run('DROP TABLE element_psets');
  verdict(K.pick(q3, G) === null && survey(q3).every(x => !x.prop), 'F3 no element_psets table → none (the tree as before)');
  [db, f1, f2, f3].forEach(d => d.close());
  finish();
})().catch(e => { S('   [error] ' + (e && e.stack || e)); inconclusive = 'error: ' + e.message; finish(); });
