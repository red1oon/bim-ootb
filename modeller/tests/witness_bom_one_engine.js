#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-BOM-ONE-ENGINE (prompts/SPEC_PARAMETRIC_FAMILY.md §2.9). Read the log after every run; an exit code is not evidence.
 * ISSUE (owner 2026-12-14, "concern of fragmentation"): "a railing's baluster count and a shed's added bay are the same idea (a REPEAT line, its full-length
 * parts SPAN) but were sized by two private pieces of arithmetic".
 *   E1  the railing count (family_flex.js on Clinic's own level rail, w + 0.5) and the bay (bay_add.js's sizing at the shed's measured 3.048 m pitch, 13 bays)
 *       call the SAME strategy functions of viewer/bom_engine/bom_strategies.js: an instrumented counter on REPEAT and SPAN sees calls from both
 *   E2  no second repeat / stretch arithmetic remains in the Modeller's sizing paths (family_flex.js, bay_add.js, dxf_import_ui.js, tools/model_session.js,
 *       modeller.html's bay gate): a grep for the old idioms finds none, and both files name the engine's REPEAT / SPAN
 *   E3  FALSIFIER: a copy of bay_add.js with its old local stretch put back ((Lm + pitch) / Lm) → the E2 grep finds it
 * usage: node modeller/tests/witness_bom_one_engine.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const M = path.join(__dirname, '..');
const BS = require(path.join(M, '..', 'viewer', 'bom_engine', 'bom_strategies.js'));
let pass = 0, fail = 0, inc = 0;
const ok = (name, c, why) => { if (c) pass++; else fail++; console.log('§BOE ' + (c ? 'PASS' : 'FAIL') + ' ' + name + ' — ' + why); };
const INC = (name, why) => { inc++; console.log('§BOE INCONCLUSIVE ' + name + ' — ' + why); };
// the counter: wrap the engine's functions on the ONE module object every caller requires
const calls = { REPEAT: [], SPAN: [] }; let who = '?';
['REPEAT', 'SPAN'].forEach(k => { const f = BS[k]; BS[k] = function (p) { calls[k].push(who); return f(p); }; });
const FF = require(path.join(M, 'family_flex.js')), BA = require(path.join(M, 'bay_add.js'));
const initSqlJs = require([path.join(M, '..', 'node_modules', 'sql.js'), path.join(os.homedir(), 'bim-compiler', 'node_modules', 'sql.js')].find(p => fs.existsSync(p)));
const find = b => [path.join(M, '..', 'buildings', b + '_extracted.db'), path.join(os.homedir(), 'bim-ootb', 'buildings', b + '_extracted.db')].find(p => fs.existsSync(p) && fs.statSync(p).size > 0);
const OLD = ['Math.floor(span / R.P', 'size - ax.ext', 'c * R.P', '(Lm + pitch) / Lm', 'd = dir * pitch', 'bc.dir * bc.pitch'];
const FILES = ['family_flex.js', 'bay_add.js', 'dxf_import_ui.js', 'tools/model_session.js', 'modeller.html'];
const grepOld = (files) => files.map(f => ({ f: path.basename(f), hits: OLD.filter(x => fs.readFileSync(f, 'utf8').indexOf(x) >= 0) })).filter(x => x.hits.length);

(async () => {
  const SQL = await initSqlJs(), f = find('Clinic');
  if (!f) INC('E1', 'Clinic_extracted.db missing');
  else {
    const db = new SQL.Database(fs.readFileSync(f)), r = db.exec("select vertices, faces from component_geometries where geometry_hash='568e0565501c07fa'")[0];
    const vb = r.values[0][0], fb = r.values[0][1], p = new Float32Array(vb.buffer.slice(vb.byteOffset, vb.byteOffset + vb.byteLength)), ix = new Uint32Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.byteLength));
    who = 'railing'; const A = FF.analyse(p, ix), FX = FF.flex(p, A, { w: A.axes.w.ext + 0.5 }, ix);
    who = 'bay'; const rep = BA.bayRepeat(3.048, 13), sf = BA.spanFactor(39.624, rep.step); who = '?';
    const by = k => calls[k].reduce((a, w) => { a[w] = (a[w] || 0) + 1; return a; }, {});
    console.log('§BOE E1 railing count ' + JSON.stringify(FX.counts) + ' · bay ' + JSON.stringify(rep) + ' span factor ' + sf + ' · calls REPEAT=' + JSON.stringify(by('REPEAT')) + ' SPAN=' + JSON.stringify(by('SPAN')));
    ok('E1 the railing count and the bay call the SAME engine functions (REPEAT from both, SPAN from both)', by('REPEAT').railing > 0 && by('REPEAT').bay > 0 && by('SPAN').railing > 0 && by('SPAN').bay > 0 && FX.counts[0].n === 17 && rep.n === 14,
      JSON.stringify({ REPEAT: by('REPEAT'), SPAN: by('SPAN'), balusters: FX.counts[0].n, bays: rep.n }));
  }
  const hits = grepOld(FILES.map(x => path.join(M, x))), names = ['family_flex.js', 'bay_add.js'].map(x => { const s = fs.readFileSync(path.join(M, x), 'utf8'); return x + ':' + ['.REPEAT(', '.SPAN('].filter(k => s.indexOf(k) >= 0).length; });
  console.log('§BOE E2 old idioms ' + JSON.stringify(OLD) + ' in ' + FILES.join(', ') + ' → ' + JSON.stringify(hits) + ' · engine named: ' + names.join(' '));
  ok('E2 no second repeat / stretch arithmetic in the sizing paths; both callers name REPEAT and SPAN', hits.length === 0 && names.every(x => /:2$/.test(x)), JSON.stringify({ hits, names }));
  // E3 falsifier: put the old local stretch back into a COPY of bay_add.js
  const tmp = path.join(os.tmpdir(), 'bay_add_falsify_' + process.pid + '.js'), src = fs.readFileSync(path.join(M, 'bay_add.js'), 'utf8');
  fs.writeFileSync(tmp, src.replace('f = spanFactor(Lm, rep.step)', 'f = (Lm + pitch) / Lm')); const h3 = grepOld([tmp]); fs.unlinkSync(tmp);
  console.log('§BOE E3 falsifier copy → ' + JSON.stringify(h3));
  ok('E3 FALSIFIER: a local stretch put back into bay_add.js is found by the E2 grep', h3.length === 1 && h3[0].hits.indexOf('(Lm + pitch) / Lm') >= 0, JSON.stringify(h3));
  console.log('§BOE SUMMARY ' + pass + ' PASS / ' + fail + ' FAIL / ' + inc + ' INCONCLUSIVE');
  process.exit(fail || inc ? 1 : 0);
})();
