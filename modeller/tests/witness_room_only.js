#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — WITNESS W-ROOM-ONLY. Spec: bim-ootb prompts/DISC_WALK_SCHEDULE_SOURCE.md §7 (owner 2026-12-19: "normal room only MEP walking").
// Read the § log after every run; the exit code is not evidence.
// THE ISSUE IT EXPOSES: a complex-class building whose rooms are known was still filled with another building's per-storey bands outside the
// served rooms (a .rvt school: ELEC 1,105 band items beside 768 room items). §7 rule 5b: when at least half of the spaces are rooms the walker
// knows, the walk is the room schedule alone.
//   R1 UNCHANGED: every shipped Modeller building × every discipline, walked with the rule OFF (share = Infinity, the code before §7) and ON:
//      count, provisional and mode equal. A building that cannot reach the rule says so (VACUOUS for R1 is not possible: 8 buildings × 4 discs).
//   R2 ROOMS KNOWN: the public Duplex model walked under a complex-class name (terminal rules + the schedule source): mode 'schedule',
//      provisional 0, §DW-ROOM-ONLY logged.
//   R3 ROOMS UNKNOWN: the same model with 3 of every 4 room labels blanked: the rule does not fire, the walk is 'schedule+measured' as before.
//   RED: share = 2 (never) → R2 must FAIL (run with ROOM_ONLY_RED=1).
// Run: node modeller/tests/witness_room_only.js > log 2>&1      (RED: ROOM_ONLY_RED=1 node modeller/tests/witness_room_only.js)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), MOD = path.join(ROOT, 'modeller');
const MODELS = process.env.MODELS_DIR || MOD;   // model DBs are not in a fresh worktree (git-ignored): default the shared checkout's
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  PASS ' : '  FAIL ') + m); };

(async () => {
  const H = require(path.join(MOD, 'tools', 'walk_node.js'));
  const SQL = await require(path.join(ROOT, 'common', 'lib', 'sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ROOT, 'common', 'lib', 'sql-wasm.wasm')) });
  const quiet = (fn) => { const l = console.log, lines = []; console.log = (...a) => lines.push(a.join(' ')); try { return { r: fn(), lines }; } finally { console.log = l; } };
  let stack; { const q = console.log; console.log = () => {}; stack = await H.loadStack(SQL); console.log = q; }
  const walk = (bytes, key, disc, share) => {
    globalThis.__dwRoomOnlyShare = share;
    const o = quiet(() => { H.openBuildingRules(SQL, stack, key); return H.summarize(H.walkLive(SQL, stack, disc, bytes, key, [], {})); });
    delete globalThis.__dwRoomOnlyShare;
    return { s: o.r, lines: o.lines };
  };
  const findModel = (f) => [MODELS, path.join(require('os').homedir(), 'bim-ootb', 'modeller')].map(d => path.join(d, f)).filter(p => fs.existsSync(p) && fs.statSync(p).size > 10240)[0];

  // R1 — unchanged fleet
  const fleet = JSON.parse(fs.readFileSync(path.join(MOD, 'buildings_manifest.json'), 'utf8')).buildings;
  let judged = 0, fired = 0;
  for (const b of fleet) {
    const f = findModel(b.db); if (!f) { console.log('  NOTE R1 ' + b.key + ' model not held here'); continue; }
    const bytes = new Uint8Array(fs.readFileSync(f));
    for (const d of ['ELEC', 'ACMV', 'FP', 'PLB']) {
      const off = walk(bytes, b.key, d, Infinity), on = walk(bytes, b.key, d, undefined);
      if (!off.s || !on.s) continue;
      const same = off.s.count === on.s.count && off.s.provisional === on.s.provisional && off.s.mode === on.s.mode;
      judged++; if (on.lines.some(l => l.includes('§DW-ROOM-ONLY'))) fired++;
      if (!same) ok(false, `R1 ${b.key}/${d} changed: off ${off.s.count}/${off.s.provisional}/${off.s.mode} on ${on.s.count}/${on.s.provisional}/${on.s.mode}`);
      else pass++;
    }
  }
  console.log(`§W_ROOM_ONLY_R1 judged=${judged} fired=${fired} (every shipped building × discipline equal with the rule off and on)`);
  ok(judged >= 16, `R1 judged ${judged} building-disciplines (≥ 16, not vacuous)`);
  ok(fired === 0, `R1 the rule fired on 0 shipped buildings (got ${fired})`);

  // R2 / R3 — the public Duplex on the complex class
  const dpx = findModel('Duplex_ARC.db');
  if (!dpx) { console.log('§W_ROOM_ONLY verdict=INCONCLUSIVE reason=no Duplex_ARC.db'); process.exit(2); }
  const KEY = 'RoomOnlyProbe_complex';   // matches neither the residential nor the farm name: terminal rules + the schedule source
  const share = process.env.ROOM_ONLY_RED === '1' ? 2 : undefined;
  const r2 = walk(new Uint8Array(fs.readFileSync(dpx)), KEY, 'ELEC', share);
  const roLine = r2.lines.find(l => l.includes('§DW-ROOM-ONLY')) || '';
  console.log(`§W_ROOM_ONLY_R2 count=${r2.s.count} placed=${r2.s.placed} provisional=${r2.s.provisional} mode=${r2.s.mode} line="${roLine.slice(0, 200)}"`);
  ok(r2.s.mode === 'schedule', `R2 rooms known → mode 'schedule' (got ${r2.s.mode})`);
  ok(r2.s.provisional === 0 && r2.s.count > 0, `R2 no band items, the rooms placed (count ${r2.s.count}, provisional ${r2.s.provisional})`);
  ok(!!roLine, 'R2 §DW-ROOM-ONLY logged');

  const db = new SQL.Database(new Uint8Array(fs.readFileSync(dpx)));
  const blank = (t, guidCol, cols, where) => {
    if (!db.exec(`SELECT 1 FROM sqlite_master WHERE type='table' AND name='${t}'`).length) return 0;
    const g = (db.exec(`SELECT ${guidCol} FROM ${t} WHERE ${where} ORDER BY ${guidCol}`)[0] || { values: [] }).values.map(v => v[0]);
    g.forEach((id, i) => { if (i % 4) db.run(`UPDATE ${t} SET ${cols} WHERE ${guidCol}=?`, [id]); });
    return g.length;
  };
  const n1 = blank('elements_meta', 'guid', "element_name=NULL", "ifc_class='IfcSpace'");
  const n2 = blank('spatial_structure', 'guid', "object_type='', name='0'", "type='IfcSpace'");
  const r3 = walk(db.export(), KEY, 'ELEC', undefined);
  console.log(`§W_ROOM_ONLY_R3 spaces_blanked_of=${n1 + n2} count=${r3.s.count} provisional=${r3.s.provisional} mode=${r3.s.mode} fired=${r3.lines.some(l => l.includes('§DW-ROOM-ONLY'))}`);
  ok(!r3.lines.some(l => l.includes('§DW-ROOM-ONLY')), 'R3 3 of 4 labels blanked → the rule does not fire');
  ok(r3.s.mode !== 'schedule' || r3.s.provisional > 0 || r3.s.count === 0, `R3 the walk keeps its old shape (mode ${r3.s.mode})`);

  console.log(`§W_ROOM_ONLY verdict=${fail ? 'FAIL' : 'PASS'} pass=${pass} fail=${fail}${share ? ' (RED control: FAIL is the expected answer)' : ''}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('§W_ROOM_ONLY verdict=FAIL harness ' + (e && e.stack || e)); process.exit(1); });
