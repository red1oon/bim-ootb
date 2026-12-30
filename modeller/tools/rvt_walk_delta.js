#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — rvt_walk_delta.js (bim-ootb prompts/RVT_LANE.md §RVT-CREATE-INSERT). Read the §RVT_WALK_DELTA lines after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: does the page's own chain turn a WALK on a .rvt-read model into `insert` ops the instrument can write? Without a browser:
//   the shipped walker in the page's order (modeller/tools/walk_node.js) → the walked rows in the shape modeller.html `_commitDiscWalk` commits
//   (placement {x, y, z = seat}, _dw {disc, ifc, name, cz = the walker's z}) → the shipped RvtDelta.build with the shipped control table
//   (RvtCapability.decide over modeller/rvt_write_capability.json) → the change file. No walk or mapping logic lives here.
// usage: node modeller/tools/rvt_walk_delta.js --db MODEL.db --rvt SOURCE.rvt --release 2025 --discipline PLB --out DELTA.json [--no-table]
//   --no-table = the change-file writer on its own (no gate), for a study run; printed as gate=off. Counts only on stdout (a team file's names stay out).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..'), MOD = path.join(ROOT, 'modeller');
const say = s => console.log('§RVT_WALK_DELTA ' + s);
(async () => {
  const a = {}, av = process.argv.slice(2);
  for (let i = 0; i < av.length; i++) { const m = /^--([\w-]+)$/.exec(av[i]); if (!m) continue; a[m[1]] = (i + 1 < av.length && !/^--/.test(av[i + 1])) ? av[++i] : true; }
  if (!a.db || !a.rvt || !a.out || !a.discipline) { say('USAGE --db MODEL.db --rvt SOURCE.rvt --release 2025 --discipline PLB --out DELTA.json [--no-table]'); process.exit(2); }
  const SQL = await require(path.join(ROOT, 'common', 'lib', 'sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ROOT, 'common', 'lib', 'sql-wasm.wasm')) });
  const H = require(path.join(MOD, 'tools', 'walk_node.js')), RvtDelta = require(path.join(MOD, 'rvt_delta.js')), RvtCapability = require(path.join(MOD, 'rvt_capability.js'));
  const name = path.basename(a.rvt).replace(/\.rvt$/i, ''), raw = new Uint8Array(fs.readFileSync(a.db));
  const log = console.log; let w, stack;
  console.log = function () { };                                        // the walker's own lines name rooms and families of the file: kept off stdout (counts only)
  try { stack = await H.loadStack(SQL); H.openBuildingRules(SQL, stack, name); w = H.walkLive(SQL, stack, a.discipline, raw, name, [], {}); } finally { console.log = log; }
  const P = (w && w.placements) || [], sum = H.summarize(w);
  say(`walk discipline=${a.discipline} placements=${P.length} placed=${sum.placed} provisional=${sum.provisional} mode=${sum.mode} by_class=${JSON.stringify(sum.byClass)}`);
  // the rows _commitDiscWalk commits (modeller.html: every branch writes placement.z = p.z - bz/2 and _dw.cz = p.z)
  const ops = P.map((p, i) => { const bz = p.bz > 0 ? p.bz : 0.18; return { id: 1000000 + i, op_type: 'GEOM_INSERT', undone: 0,
    parameters: JSON.stringify({ placement: { x: +p.x.toFixed(4), y: +p.y.toFixed(4), z: +(p.z - bz / 2).toFixed(4), rot: +((p.yaw || 0) * 180 / Math.PI).toFixed(4) },
      _dw: { disc: p.disc || a.discipline, storey: p.storey || '', prov: p.prov || '', ifc: p.ifc_class, name: p.element_name || p.device || null, device: p.device || null, provisional: !!p.provisional, cz: +p.z.toFixed(4) } }) }; });
  const db = new SQL.Database(raw), table = JSON.parse(fs.readFileSync(path.join(MOD, 'rvt_write_capability.json'), 'utf8'));
  const sha = crypto.createHash('sha256').update(fs.readFileSync(a.rvt)).digest('hex');
  const r = RvtDelta.build({ db, ops, guidByFid: {}, source: { kind: 'rvt', sha256: sha, revit: a.release ? String(a.release) : null }, made: { app: 'rvt_walk_delta.js' }, engine: 'rvt-vault',
    capability: a['no-table'] ? null : q => RvtCapability.decide(table, q) });
  const ins = r.delta.ops.filter(o => o.kind === 'insert'), na = {};
  r.delta.not_applied_here.forEach(x => { const k = String(x.reason).split(':')[0] + (/^capability/.test(x.reason) ? ':' + String(x.reason).split(':')[1] : ''); na[k] = (na[k] || 0) + 1; });
  fs.writeFileSync(a.out, JSON.stringify(r.delta));
  say(`delta walked_rows=${ops.length} insert_ops=${ins.length} candidates=${r.stats.insert_candidates} name_matched=${ins.filter(o => o.provenance.name_matched).length} not_applied=${JSON.stringify(na)} gate=${a['no-table'] ? 'off' : 'table'} validate=${RvtDelta.validate(r.delta).length} out=${path.basename(a.out)}`);
  say(`verdict ${!P.length ? 'INCONCLUSIVE (the walk placed nothing)' : ins.length ? 'OK' : 'NOTHING_TO_WRITE'}`);
})().catch(e => { say('ERROR ' + (e && e.message || e)); process.exit(1); });
