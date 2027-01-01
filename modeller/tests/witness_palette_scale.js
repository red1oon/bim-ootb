#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-PALETTE-SCALE (prompts/SPEC_PALETTE_LIBRARY.md §1 L0a; MODELLER_MASTER sweep row 22). Read the log after every run.
 * ISSUE: "Add this model's types" took 58 s on Hospital: the planner's context (every row, every scene box) was built again for each door / window occurrence.
 * Node, no browser: the REAL palette, planner, op-log and fold through node_page.js, one process per building. Stood in: the palette's IndexedDB store
 * (in memory, structured clones), so the disk time of the store is NOT judged here. Claims P1 … P4: SPEC §1 L0a.
 * PROVES: modeller/designer_palette.js, modeller/bonsai_itemdrag.js
 * Terminal is not in the list: its patch states no types, so Add refuses it (no-types-in-model) and there is nothing to time; add it when it has them.
 * RED control: MODELLER_SRC=<main>/modeller must FAIL. BUILDINGS=Hospital,Duplex narrows it.
 */
'use strict';
const cp = require('child_process'), crypto = require('crypto'), SRC = process.env.MODELLER_SRC, T = '§PALETTE-SCALE ', LIMIT = 1000;
let pass = 0, fail = 0, inc = 0;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); };
const na = (n, why) => { inc++; console.log(T + 'INCONCLUSIVE ' + n + ' | ' + why); };

function memoryIdb() {   // the calls the palette makes, no more
  const m = new Map(), later = f => setTimeout(f, 0);
  const os = { getAll: () => ({ result: [...m.values()].map(v => structuredClone(v)) }), put: e => { m.set(e.key, structuredClone(e)); return {}; } };
  const db = { objectStoreNames: { contains: () => true }, close() { }, transaction: () => { const t = { objectStore: () => os }; later(() => t.oncomplete()); return t; } };
  return { open: () => { const r = { result: db }; later(() => r.onsuccess()); return r; } };
}
async function one(key) {
  const P = await require('./node_page.js').page({ src: SRC, also: ['designer_palette.js'] }), w = window, PL = w.DesignerPalette, ID = w.Bonsai.itemdrag;
  const op = await P.openResident(key); if (!op) return { why: 'served geometry not found' };
  globalThis.indexedDB = memoryIdb(); Object.assign(w.OpenBuildingDb, { get: async () => op.db, now: () => op.db });
  const lines = [], log = console.log, ctx = ID._insCtx; let built = 0;
  ID._insCtx = function () { built++; return ctx.apply(this, arguments); }; console.log = (...a) => { lines.push(a.join(' ')); log(...a); };
  const r = await PL.addModelTypes(); ID._insCtx = ctx; console.log = log;
  const all = PL.cached().map(e => { const c = Object.assign({}, e); delete c.added; if (c.mesh) c.mesh = Object.assign({}, c.mesh, { v: [...c.mesh.v], f: [...c.mesh.f] }); return c; }).sort((a, b) => a.key < b.key ? -1 : 1);
  const fids = PL.componentTypes(op.db).flatMap(t => t.guids).map(g => (w.__arcFidByGuid || {})[g]).filter(f => f != null);
  const step = fids.length > 200 ? 20 : 1, read = ID.sourceReader ? ID.sourceReader() : f => ID.sourceRecordAt(f); let judged = 0, differ = 0, ok = 0;
  fids.forEach((f, i) => { const a = read(f); if (i % step) return; const b = ID.sourceRecordAt(f); judged++; if (a.ok) ok++; if (JSON.stringify(a) !== JSON.stringify(b)) differ++; });
  return { r: { ok: r.ok, reason: r.reason, entries: r.entries, ms: r.ms }, built, occ: fids.length, judged, differ, okRecords: ok, phase: lines.find(l => /§PALETTE-ADD-PHASE/.test(l)) || null, sha: crypto.createHash('sha256').update(JSON.stringify(all)).digest('hex').slice(0, 16) };
}
if (process.argv[2]) one(process.argv[2]).then(o => { process.stdout.write('\n@@' + JSON.stringify(o) + '\n', () => process.exit(0)); }).catch(e => { console.error(e && e.stack || e); process.exit(1); });
else (async () => {
  // side by side, three at a time (each holds a whole building); the verdicts are printed in the listed order
  const keys = (process.env.BUILDINGS || 'Hospital,SampleCastle,Clinic,Duplex').split(','), got = {}, queue = keys.slice();
  const child = key => new Promise(res => cp.execFile(process.execPath, [__filename, key], { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 540000 }, (e, stdout, stderr) => { got[key] = { stdout, stderr, status: e ? e.code : 0 }; res(); }));
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await child(queue.shift()); }));
  for (const key of keys) {
    const c = got[key], m = /\n@@(.*)\n/.exec(c.stdout || '');
    if (!m) { chk(key + ' RUN', false, 'no result, exit=' + c.status + ' ' + String(c.stderr).slice(-400)); continue; }
    const o = JSON.parse(m[1]); if (o.why) { na(key, o.why); continue; }
    if (!o.r.ok) { na(key, 'Add refused: ' + o.r.reason + ' (nothing to time)'); continue; }
    console.log(T + key + ' entries=' + o.r.entries + ' occurrences=' + o.occ + ' ms=' + o.r.ms + ' entriesSha=' + o.sha + ' | ' + (o.phase || 'no phase line'));
    chk(key + ' P1 Add ≤ ' + LIMIT + ' ms', o.r.ms <= LIMIT, 'ms=' + o.r.ms);
    if (o.occ) { chk(key + ' P2 shared context = own context', o.differ === 0 && o.judged > 0, 'judged=' + o.judged + ' of ' + o.occ + ' with-opening=' + o.okRecords + ' differ=' + o.differ);
      chk(key + ' P3 the context is built once', o.built === 1, 'built=' + o.built + ' for ' + o.occ + ' occurrences'); } else na(key + ' P2 P3', 'no door / window occurrence in the scene');
    chk(key + ' P4 the phase line', !!o.phase, o.phase || 'absent');
  }
  const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' src=' + (SRC || 'this checkout') + ' verdict=' + v);
  process.exit(fail ? 1 : v === 'PASS' ? 0 : 2);
})();
