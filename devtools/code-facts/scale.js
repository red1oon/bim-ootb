// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md J2 (the SCALE ratchets, read from what was already run). Witness:
//   devtools/code-facts/tests/witness_scale.js (W-SCALE). Read the log after every run: exit code is not evidence.
// ISSUE: how large a model a tab holds is known only from bakes that were run once and read by hand (CLAUDE.md §PERF BUDGET). This is a
//   HARVESTER, not a measurer: it reads saved logs and runs nothing.
// WHAT:  harvest({ dirs, now }) -> { logs, rows: [{ Building, Vertices, HeapPeakBytes, HeapPerMillionVerts, Log, LoggedAt, CodeStamp, Stale }] };
//   NUMBERS[name](o) -> { value | null, why, rows }. Measured 2026-12-21: the bake header `sw=v<N> db=<building>` names the building and the code;
//   heap is `§NIGHT_MEM_WITNESS heapMB=` (performance.memory.usedJSHeapSize / 1048576, viewer/*); NO saved log carries a model's vertex count,
//   so the per-vertex numbers are NOT MEASURED until a bake prints `§SCALE_SUMMARY building= verts= heap_peak= disposed=` (the lever: the bake lane's).
//   A log older than 60 days, or with no code stamp, is STALE: shown, not used for a number.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const HOME = os.homedir();
/** Where saved logs are (SCALE_LOG_DIRS=dir:dir overrides; a witness plants its own). */
function defaultDirs() {
  if (process.env.SCALE_LOG_DIRS) return process.env.SCALE_LOG_DIRS.split(':').filter(Boolean);
  const d = [path.join(HOME, 'Downloads'), path.join(HOME, 'Videos'), path.join(HOME, 'films')];
  try { for (const x of fs.readdirSync(path.join(HOME, '.cache', 'bim4d'))) d.push(path.join(HOME, '.cache', 'bim4d', x)); } catch (e) { /* none */ }
  return d;
}
function logsUnder(dir, depth) {
  const out = []; let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return out; }
  for (const e of ents) { const p = path.join(dir, e.name); if (e.isDirectory() && depth > 0) out.push(...logsUnder(p, depth - 1)); else if (e.isFile() && /\.log$/.test(e.name)) out.push(p); }
  return out;
}
/** One log -> { building, stamp, heapPeak (bytes), verts, disposed } or null when it holds no heap and no summary line. */
function readLog(file) {
  let t; try { t = fs.readFileSync(file, 'latin1'); } catch (e) { return null; }
  if (t.indexOf('§NIGHT_MEM_WITNESS') < 0 && t.indexOf('§SCALE_SUMMARY') < 0) return null;
  const head = /\bsw=(v\d+) db=([^\s"]+)/.exec(t), sum = [...t.matchAll(/§SCALE_SUMMARY building=(\S+) verts=(\d+) heap_peak=(\d+)(?: disposed=(\d+))?/g)].pop();
  let peak = null; for (const m of t.matchAll(/§NIGHT_MEM_WITNESS heapMB=(\d+(?:\.\d+)?)/g)) { const b = Math.round(+m[1] * 1048576); if (peak == null || b > peak) peak = b; }   // the PEAK, not the last line
  if (sum && (peak == null || +sum[3] > peak)) peak = +sum[3];
  return { building: sum ? sum[1] : head ? head[2] : null, stamp: head ? head[1] : null, heapPeak: peak, verts: sum ? +sum[2] : null, disposed: sum && sum[4] != null ? +sum[4] : null };
}
function harvest(o) {
  o = o || {}; const now = o.now || Date.now(), dirs = o.dirs || defaultDirs(), files = [...new Set(dirs.flatMap(d => logsUnder(d, 3)))].sort();
  const per = new Map(); let logs = 0;
  for (const f of files) {
    const r = readLog(f); if (!r) continue; logs++;
    const at = fs.statSync(f).mtimeMs, stale = !r.stamp || (now - at) > 60 * 864e5, b = r.building || '(no building named)';
    const row = { Building: b, Vertices: r.verts, HeapPeakBytes: r.heapPeak, HeapPerMillionVerts: r.verts && r.heapPeak ? r.heapPeak / (r.verts / 1e6) : null, Disposed: r.disposed,
      Log: f.startsWith(HOME) ? '~' + f.slice(HOME.length) : f, LoggedAt: new Date(at).toISOString().slice(0, 10), CodeStamp: r.stamp || '-', Stale: stale };
    const had = per.get(b);   // per building: the freshest log that is not stale wins; then the highest heap
    if (!had || (had.Stale && !stale) || (had.Stale === stale && (row.HeapPeakBytes || 0) > (had.HeapPeakBytes || 0))) per.set(b, row);
  }
  return { logs, rows: [...per.values()].sort((a, b) => (b.HeapPeakBytes || 0) - (a.HeapPeakBytes || 0)) };
}
const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const NUMBERS = {
  heap_gb_per_million_vertices(o) {
    const h = harvest(o), use = h.rows.filter(r => !r.Stale && r.HeapPerMillionVerts != null);
    if (!h.logs) return { value: null, why: 'no saved log with a heap line on this machine (a CI runner has none)', rows: [] };
    if (!use.length) return { value: null, why: h.logs + ' logs, ' + h.rows.length + ' buildings with a heap peak, none with a vertex count: no log prints one yet (§SCALE_SUMMARY, the bake lane)', rows: h.rows };
    return { value: Math.round(median(use.map(r => r.HeapPerMillionVerts / 1e9)) * 1000) / 1000, rows: use };
  },
  largest_model_loaded_vertices(o) {
    const h = harvest(o), use = h.rows.filter(r => !r.Stale && r.Vertices != null);
    if (!use.length) return { value: null, why: h.logs ? 'no saved log prints a model\'s vertex count yet (§SCALE_SUMMARY)' : 'no saved log on this machine', rows: h.rows };
    return { value: Math.max(...use.map(r => r.Vertices)), rows: use };
  },
  geometry_released_off_screen(o) {
    const h = harvest(o), use = h.rows.filter(r => !r.Stale && r.Disposed != null);
    if (!use.length) return { value: null, why: 'no saved log reports geometry disposed (CLAUDE.md: nothing is disposed off screen today)', rows: h.rows };
    return { value: Math.max(...use.map(r => r.Disposed)), rows: use };
  },
};
module.exports = { NUMBERS, harvest, readLog, defaultDirs };
