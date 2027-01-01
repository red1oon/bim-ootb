// ⚠ DO NOT REMOVE — W-RVT-STANDIN-BOXES. SCOPE: bim-ootb prompts/RVT_LANE.md §RVT-FILM-V3 F6. Read the § log after every run; the exit code is not evidence.
// ISSUE IT EXPOSES: film v2.1 showed the Jebel architecture model as "all blocks": elements with no saved mesh arrive from the third-party
// reader as ONE box of their whole extent, and a few of those boxes (a roof coping, cable runs, a mesh) hold 79-94 % of the model inside them.
// It proves: (C1) the rule finds NOTHING on the IFC library (held out: an IFC-only building must stay identical), (C2) it finds the stand-ins
// of the saved Jebel scene and leaves no drawn box holding >= 10 % of a building, (C3) on planted rows it finds a planted stand-in and says
// VACUOUS / nothing-to-judge instead of passing on empty input. Counts only on stdout (the private set's names never printed).
// Run: node viewer/tests/witness_rvt_standin_boxes.js   [SAVED_DB=<merged scene .db>] [LIB_DIR=<dir of *_extracted.db>]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const S = require('../standin_box.js');
const H = os.homedir(), SAVED = process.env.SAVED_DB || path.join(H, '.cache/rvt_bridge/runs/merge_savedb/merged_saved.db');
const LIB = process.env.LIB_DIR || path.join(H, 'bim-ootb/buildings');
const LIBS = (fs.existsSync(LIB) ? fs.readdirSync(LIB) : []).filter(n => n.endsWith('_extracted.db')).sort().map(n => path.join(LIB, n));   // every library DB present; printed by number (a set may be private)
let pass = 0, fail = 0, inconc = 0; const say = s => console.log(s);
const check = (id, issue, ok, d) => { if (ok === null) { inconc++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } ok ? pass++ : fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const q = (db, sql) => { const r = cp.spawnSync('sqlite3', ['-readonly', '-separator', '\t', db, sql], { encoding: 'utf8', maxBuffer: 1 << 30 }); if (r.status) throw new Error((r.stderr || '').trim().slice(0, 160)); return r.stdout.split('\n').filter(Boolean).map(l => l.split('\t')); };
// the rows the stream draws (streaming.js query, same columns), per building; the box set = meshes of <= 12 triangles (faces <= 144 bytes)
function perBuilding(db) {
  const tabs = q(db, "SELECT name FROM sqlite_master WHERE type='table'").map(r => r[0]);
  if (!['elements_meta', 'element_instances', 'element_transforms', 'component_geometries'].every(t => tabs.includes(t))) return null;
  const hasB = q(db, 'PRAGMA table_info(elements_meta)').some(r => r[1] === 'building'), hasBB = q(db, 'PRAGMA table_info(element_transforms)').some(r => r[1] === 'bbox_x');
  if (!hasBB) return null;
  const box = new Set(q(db, 'SELECT geometry_hash FROM component_geometries WHERE length(faces) <= 144').map(r => r[0]));
  const rows = q(db, `SELECT m.guid, i.geometry_hash, '', '', t.center_x, t.center_y, t.center_z, 0, 0, 0, '', m.ifc_class, m.element_name, t.bbox_x, t.bbox_y, t.bbox_z, ${hasB ? 'm.building' : "''"}
    FROM elements_meta m JOIN element_instances i ON i.guid = m.guid JOIN element_transforms t ON t.guid = m.guid WHERE i.geometry_hash IS NOT NULL AND m.ifc_class != 'IfcOpeningElement'`)
    .map(r => r.map((v, k) => ([4, 5, 6, 13, 14, 15].includes(k) ? (v === '' ? null : +v) : v)));
  const by = {}; rows.forEach(r => (by[r[16]] = by[r[16]] || []).push(r));
  return Object.keys(by).map(b => ({ n: by[b].length, r: S.find(by[b], h => box.has(h)) }));
}
// C4 parts that share ONE placement origin and lie side by side: none stands in for another once the file says where their middles are; without it the old reading calls them all stand-ins
{ const N = 200, tray = k => ['t' + k, 'h', '', '', 0, 0, 0, 0, 0, 0, '', 'IfcFlowSegment', 'Tray', 2, 0.1, 0.1], rows = Array.from({ length: N }, (_, k) => tray(k)), off = {}; rows.forEach((r, k) => { off[r[0]] = [1, k, 3]; });
  const db = { exec: () => [{ values: rows.map(r => [r[0], ...off[r[0]]]) }] }, L = console.log; console.log = () => {}; const kept = S.filterRows(rows, () => true, 'x', db).length, old = S.filterRows(rows, () => true, 'x', null).length; console.log = L;
  check('C4 ONE ORIGIN', 'trays that share a placement origin are all drawn (bim-compiler prompts/datacentre_cabling.md)', kept === N && old === 0, `drawn=${kept} of ${N}, without the offsets=${old}`); }
// C1 held out
let libJudged = 0, libStand = 0, libMax = 0, libDetail = [];
LIBS.forEach((f, k) => { const tag = 'lib' + (k + 1);
  let r; try { r = perBuilding(f); } catch (e) { libDetail.push(tag + ':err'); return; }
  if (!r) { libDetail.push(tag + ':no-geometry-table'); return; }
  r.forEach(b => { libJudged += b.r.judged; libStand += b.r.standins.length; libMax = Math.max(libMax, b.r.maxShareLeft); });
  libDetail.push(tag + ':parts=' + r.length + ',elements=' + r.reduce((a, b) => a + b.n, 0) + ',standins=' + r.reduce((a, b) => a + b.r.standins.length, 0));
});
say('§W_STANDIN_LIB ' + libDetail.join(' '));
check('C1 HELD-OUT IFC LIBRARY', 'an IFC-only building keeps every element drawn: the rule finds no stand-in on the library', libJudged ? libStand === 0 : null,
  `box_shaped_judged=${libJudged} standins=${libStand} largest_share=${(100 * libMax).toFixed(1)}% (rule: ${100 * S.SHARE}% and >= ${S.MIN_INSIDE} inside)`);
// C2 the saved Jebel scene
let sv = null; try { sv = fs.existsSync(SAVED) ? perBuilding(SAVED) : null; } catch (e) { sv = null; }
if (!sv) check('C2 JEBEL STAND-INS', 'the reader stand-ins of the saved scene are found', null, 'no saved scene DB (SAVED_DB=' + (fs.existsSync(SAVED) ? 'unreadable' : 'absent') + ')');
else {
  const counts = sv.map(b => b.r.standins.length).sort((a, b) => b - a), left = Math.max(...sv.map(b => b.r.maxShareLeft)), top = Math.max(...sv.map(b => b.r.standins.length ? b.r.standins[0].share : 0));
  check('C2 JEBEL STAND-INS', 'the reader stand-ins of the saved scene are found (spec: 6 / 3 / 0) and no drawn box still holds >= 10 % of its building',
    JSON.stringify(counts) === '[6,3,0]' && left < S.SHARE, `buildings=${sv.length} standins_by_building=${JSON.stringify(counts)} largest_hidden_share=${(100 * top).toFixed(1)}% max_share_left=${(100 * left).toFixed(1)}%`);
}
// C3 planted rows (RED + VACUOUS): one 12-triangle box around 50 of 60 elements; then the same rows with no box-shaped mesh; then no rows
const planted = []; for (let i = 0; i < 60; i++) planted.push(['g' + i, 'h' + i, '', '', i < 50 ? i % 10 : 100 + i, i < 50 ? Math.floor(i / 10) : 100, 1, 0, 0, 0, '', 'IfcWall', 'w', 1, 1, 1]);
planted.push(['big', 'BOX', '', '', 5, 3, 1, 0, 0, 0, '', 'IfcBuildingElementProxy', 'COPING', 30, 30, 10]);
const p1 = S.find(planted, h => h === 'BOX'), p2 = S.find(planted, () => false);
const logs = []; const _l = console.log; console.log = s => logs.push(s); S.filterRows([], () => true, 'planted'); console.log = _l;
check('C3 PLANTED', 'a planted stand-in is found; no box-shaped mesh = nothing judged (not a pass on empty input); no rows = VACUOUS',
  p1.standins.length === 1 && p1.standins[0].guid === 'big' && p2.judged === 0 && p2.standins.length === 0 && /VACUOUS/.test(logs.join(' ')),
  `planted_found=${p1.standins.length} share=${(100 * (p1.standins[0] || { share: 0 }).share).toFixed(1)}% no_box_judged=${p2.judged} empty_line=${/VACUOUS/.test(logs.join(' ')) ? 'VACUOUS' : 'missing'}`);
say(`§W_RVT_STANDIN_BOXES_VERDICT ${fail ? 'FAIL' : inconc ? 'INCONCLUSIVE' : 'PASS'} pass=${pass} fail=${fail} inconclusive=${inconc}`);
process.exitCode = fail ? 1 : inconc ? 2 : 0;
