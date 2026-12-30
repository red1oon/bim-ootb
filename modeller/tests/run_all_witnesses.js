#!/usr/bin/env node
// ⚠ DO NOT REMOVE — the ALLWITNESS runner (prompts/DXF2BIM_FOUNDATION_LANE.md §3 (d)). Issue it proves or disproves: "green means everything ran". A witness that cannot run on this machine (missing generated inputs, no real sheets, no python module) is neither a pass nor invisible: it is listed, and the LIST is pinned in tests/witness_status_baseline.json, so a witness that STOPS running (or one that starts) changes the output and fails the run until a person looks.
// Runs every modeller/tests/witness_dxf_*.js plus witness_ifc_valid / witness_ifc_open_one (P-X) / witness_viewer_db_export (U8) / witness_walked_export (M-3) / witness_format / witness_standards_pack / witness_reg_report(_ui) (RR.5/RR.6) and viewer/tests/witness_info_dxf2bim.js. Each is PASS (rc 0, no FAIL line, no SKIP), SKIP (it printed §SKIP), ENV (it died on a missing input of this machine: ENOENT / MISSING input / a module under a bim-compiler checkout that is not here / an unopenable database) or FAIL (anything else). Exit 1 on any FAIL, and on any difference between the ENV + SKIP sets and the baseline (use --update after a person has read the difference).
// usage: SHED_RAW_DIR=<raw shed set> NODE_PATH=~/bim-compiler/node_modules node modeller/tests/run_all_witnesses.js [--update] [--only <substring>] [--without-shed]
//   §D117 R4: a full run without SHED_RAW_DIR is REFUSED (exit 2); --without-shed runs it and the verdict line says INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const RESULTS = require(path.join(__dirname, '..', '..', 'witness_kit', 'results.js'));   // E-2 (bim-compiler CODE_ARCHITECTURE_DESIGN.md Part E, E1)
const T = __dirname, V = path.join(T, '..', '..', 'viewer', 'tests'), BASE = path.join(T, 'witness_status_baseline.json');
const upd = process.argv.includes('--update'), only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
// §D117 R4 green means everything ran: a full run needs the raw shed set (its cases SKIP without it, and for 15 days that SKIP was read as "this machine's", §D116)
const noShed = process.argv.includes('--without-shed');
if (!only && !upd && !process.env.SHED_RAW_DIR && !noShed) { console.log('§ALLWITNESS REFUSED SHED_RAW_DIR is not set: the shed-set cases would SKIP and the run would judge less than it says. Set it (see prompts/DXF2BIM_ARCHITECT_REVIEW.md, the runner line) or pass --without-shed for an INCONCLUSIVE run (§D117 R4).'); process.exit(2); }
// §L59 item 7 (§L58 REVIEW gap 8): SET is not enough. A moved folder turned ~30 shed witnesses into ENV / SKIP while the run still read as a full one; the material must be THERE.
if (!only && !upd && !noShed) {
  const os_ = require('os'), dxfs = d => { try { return fs.readdirSync(d).filter(f => /\.dxf$/i.test(f)).length; } catch (e) { return 0; } };
  const raw = process.env.SHED_RAW_DIR, mk = process.env.SHED_MARKED_DIR || process.env.SHED_MARKED || path.join(os_.homedir(), 'Videos/dxf2bim_film_work/why/cli/marked');
  const bad = [[raw, 'SHED_RAW_DIR (the 9 raw shed sheets)'], [mk, 'SHED_MARKED_DIR / SHED_MARKED (the 9 CLI-marked shed sheets)']].filter(([d]) => dxfs(d) < 9);
  if (bad.length) { console.log('§ALLWITNESS REFUSED the shed material is not there: ' + bad.map(([d, w]) => w + ' = ' + d + ' holds ' + dxfs(d) + ' .dxf').join('; ') + ' (a moved folder makes the shed cases ENV / SKIP; point the variables at it, or run --without-shed for an INCONCLUSIVE run)'); process.exit(2); }
}
const files = fs.readdirSync(T).filter(f => /^witness_(dxf_.*|ifc_valid|ifc_open_one|viewer_db_export|walked_export|format|standards_pack|ids|reg_report|reg_report_ui)\.js$/.test(f)).sort().map(f => path.join(T, f)).concat([path.join(V, 'witness_info_dxf2bim.js')]).filter(f => !only || f.includes(only));
const ENVSIG = /ENOENT|MISSING input|Cannot find module '\/home\/[^']*\/(Projects\/)?bim-compiler|cannot be readonly|Received undefined|file is not a database|no such file or directory/;
// Inputs the db-argument witnesses take (Node model dbs from scripts/extractIFC2DB.js, regenerate them: see the RESUME block of prompts/DXF2BIM_ARCHITECT_REVIEW.md). A witness whose files all exist RUNS with them and is PASS or FAIL;
// one whose files are missing is ENV as before ("green means everything ran"). Built and stamped by modeller/tools/witness_dbs.js into ~/.cache/dxf2bim/db (§D79; DXF_DB_DIR overrides).
const WDB = require(path.join(T, '..', 'tools', 'witness_dbs.js')), INPUTS = { arrange: ['DXARC'], evidence: ['DXARC'], yellow_group: ['DXARC'], slab_edge: ['DXARC', 'HHSM2', 'JKR3'], bridge_long: ['CLINIC2'], curtain: ['HHSM2'], curtain_elev: ['HHSM2'], door_elev: ['CLINIC2'], door_swings: ['DXARC'], door_tag: ['DXARC'], exclude_std: ['DXARC'], level_datum: ['SCASTLE', 'DXARC'],
  north: ['DXARC'], quality: ['HHSM2'], recessed: ['CLINIC2'], section_cut: ['DXARC'], section_onlevel: ['DXARC'], sheet_view: ['DXARC'], sidecar: ['DXARC'], slab_estimate: ['HHSM2'], slab_level: ['JKR3'], slab_outline: ['HHSM2'], stairs: ['DXARC'],
  storey_absorb: ['JKR2'], tag_width: ['HHSM2', 'DXARC'], valid: ['DXARC'], wall_line: ['DXARC'], walltop_default: ['HHSM2'], wand: ['DXARC'], win_tag_width: ['HHSM2'], window_angled: ['DXARC'], window_parts: ['JKR2'], window_schedule: ['DXARC'], wing_back: ['DXARC'], wing_vs_straight: ['DXARC'] };
// §D79: the inputs live in the stamped cache of modeller/tools/witness_dbs.js (~/.cache/dxf2bim/db, DXF_DB_DIR overrides); a db that is missing or no longer matches its
// sources is not fed to a witness: the witness is ENV with that reason and the command that fixes it.
const argsOf = name => { const k = INPUTS[name.replace(/^witness_dxf_/, '')]; if (!k) return []; const bad = k.filter(n => WDB.check(n) !== 'fresh');
  return bad.length ? { env: bad.map(n => n + ' ' + WDB.check(n)).join(', ') + ' (run: node modeller/tools/witness_dbs.js)' } : k.map(WDB.dbPath); };
const res = {};
files.forEach(f => {
  const name = path.basename(f, '.js'), a = argsOf(name);
  if (a.env) { res[name] = 'ENV'; console.log('ENV   ' + name + '  (input ' + a.env + ')'); return; }
  const t0 = Date.now(), r = cp.spawnSync('node', [f].concat(a), { encoding: 'utf8', timeout: 590000, env: process.env }), out = (r.stdout || '') + (r.stderr || '');
  const hasFail = /§FAIL|^FAIL|^\s*(❌|✗)| FAIL [1-9]/m.test(out) || /§W-[A-Z-]+ FAIL/.test(out), skip = /§SKIP/.test(out);
  let st; if (r.status === 0 && !hasFail) st = skip ? 'SKIP' : 'PASS'; else if (ENVSIG.test(out) && !hasFail) st = 'ENV'; else if (r.status === 2 && !hasFail && /§VACUOUS|§INCONCLUSIVE/.test(out)) st = 'ENV';   // exit 2 + a VACUOUS/INCONCLUSIVE line = the witness judged nothing (a private input absent): INCONCLUSIVE, not FAIL (nightly 2026-12-12: accept_page, airgap)
  else st = 'FAIL';
  RESULTS.record(path.join(__dirname, '..', '..'), path.resolve(f), { out: out + (st === 'ENV' ? '\nverdict=INCONCLUSIVE (ENV: a missing input on this machine)' : st === 'SKIP' ? '\nverdict=SKIP' : ''), exit: r.status, seconds: (Date.now() - t0) / 1000, cwd: path.relative(path.join(__dirname, '..', '..'), process.cwd()) });   // E-2: last run in ~/.cache
  res[name] = st; console.log((st + '    ').slice(0, 5) + ' ' + name + '  (' + ((Date.now() - t0) / 1000).toFixed(1) + 's' + (st !== 'PASS' ? ', ' + (out.split('\n').filter(l => /§SKIP|MISSING|Error|ENOENT|FAIL/.test(l))[0] || '').replace(/\s+/g, ' ').slice(0, 110) : '') + ')');
});
const counts = {}; Object.values(res).forEach(s => { counts[s] = (counts[s] || 0) + 1; });
console.log('§ALLWITNESS ' + (noShed && !process.env.SHED_RAW_DIR ? 'INCONCLUSIVE (run --without-shed: the shed-set cases did not run, §D117 R4) ' : '') + Object.entries(counts).map(([k, v]) => k + '=' + v).join(' ') + ' of ' + files.length);
const pinned = Object.keys(res).filter(n => res[n] === 'ENV' || res[n] === 'SKIP').sort().map(n => n + ':' + res[n]);
if (upd) { fs.writeFileSync(BASE, JSON.stringify({ note: 'witnesses that cannot run on the build machine and why; a change here fails the runner until a person reads it', env_or_skip: pinned.filter(x => !(((fs.existsSync(BASE) && JSON.parse(fs.readFileSync(BASE, 'utf8')).skip_without_scan_lib) || []).includes(x) && !process.env.SCAN_LIB_DIR)), skip_without_scan_lib: (fs.existsSync(BASE) && JSON.parse(fs.readFileSync(BASE, 'utf8')).skip_without_scan_lib) || undefined }, null, 1) + '\n'); console.log('§NOTE baseline written: ' + pinned.length + ' witnesses'); process.exit(counts.FAIL ? 1 : 0); }
// the baseline is the machine WITH every private input. Two inputs are optional, each with the cases it decides (nightly 2026-12-12: the run was FAILed for the set it did not have, whatever its witnesses said):
//   SCAN_LIB_DIR unset -> the 4 scan-set cases that need the DEWP library export SKIP (their own §SKIP line says so: INCONCLUSIVE, never PASS);  BTDIR set -> witness_dxf_libtypes finds its building-types file and runs.
const BJ = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : null;
const base = BJ ? BJ.env_or_skip.filter(x => !(process.env.BTDIR && x === 'witness_dxf_libtypes:ENV')).concat(process.env.SCAN_LIB_DIR ? [] : (BJ.skip_without_scan_lib || [])) : null, diff = base ? pinned.filter(x => !base.includes(x)).map(x => '+' + x).concat(base.filter(x => !pinned.includes(x) && (!only || x.includes(only))).map(x => '-' + x)) : ['(no baseline)'];
if (diff.length && !only) console.log('§FAIL the ENV/SKIP set changed: ' + diff.join(' '));
process.exit(counts.FAIL || (diff.length && !only) ? 1 : 0);
