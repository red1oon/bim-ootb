#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-SCALE (bim-compiler prompts/JASAD_ROADMAP.md J2). Read the log after every run: exit code is not evidence.
// Verdict line: §SCALE_W logs= buildings= with_both= stale= harvested_same= planted= red= empty= real= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "the harvester takes the wrong heap (the last line, not the peak), puts a building with no vertex count into the
//   median, uses a stale log for a number, or prints 0 where it found nothing".
// PROVES: devtools/code-facts/scale.js J2, devtools/code-facts/code-facts.js scale
// POPULATION: a planted log folder (4 logs, 3 buildings, answers known by construction) + every saved log of THIS machine (reported, not judged
//   against a number: a person's bakes differ).
// Independent side: the planted values written here, and the median computed by hand from them.
// RED CONTROL: a harvester that keeps the LAST heap line of a log instead of the peak gives another median; the same judge refuses it.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const SC = require(path.join(__dirname, '..', 'scale.js')), CLI = path.join(__dirname, '..', 'code-facts.js'), say = l => console.log(l);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scale-')), dir = path.join(tmp, 'logs'), empty = path.join(tmp, 'none'); fs.mkdirSync(dir); fs.mkdirSync(empty);
const MB = 1048576, put = (f, t, daysOld) => { const p = path.join(dir, f); fs.writeFileSync(p, t); if (daysOld) { const at = (Date.now() - daysOld * 864e5) / 1000; fs.utimesSync(p, at, at); } };
// building A: 2 M verts, heap lines 900 then 1000 then 700 MB (peak 1000) · building B: 4 M verts, 1500 then 1600 MB · C: heap, no vertex count · D: a stale log
put('a.log', 'bake sw=v9 db=BuildingA gpu=real\n§NIGHT_MEM_WITNESS heapMB=900\n§NIGHT_MEM_WITNESS heapMB=1000\n§SCALE_SUMMARY building=BuildingA verts=2000000 heap_peak=0 disposed=5\n§NIGHT_MEM_WITNESS heapMB=700\n');
put('b.log', 'bake sw=v9 db=BuildingB gpu=real\n§NIGHT_MEM_WITNESS heapMB=1500\n§SCALE_SUMMARY building=BuildingB verts=4000000 heap_peak=0 disposed=12\n§NIGHT_MEM_WITNESS heapMB=1600\n');
put('c.log', 'bake sw=v9 db=BuildingC gpu=real\n§NIGHT_MEM_WITNESS heapMB=3000\n');
put('d.log', 'bake sw=v9 db=BuildingD gpu=real\n§NIGHT_MEM_WITNESS heapMB=9000\n§SCALE_SUMMARY building=BuildingD verts=9000000 heap_peak=0 disposed=99\n', 90);
put('noise.log', 'nothing to do with a bake\n');
const h = SC.harvest({ dirs: [dir] }), by = Object.fromEntries(h.rows.map(r => [r.Building, r]));
const perA = 1000 * MB / 2, perB = 1600 * MB / 4, wantMedian = Math.round(((perA + perB) / 2 / 1e9) * 1000) / 1000;   // GB per million vertices, by hand
const nH = SC.NUMBERS.heap_gb_per_million_vertices({ dirs: [dir] }), nL = SC.NUMBERS.largest_model_loaded_vertices({ dirs: [dir] }), nD = SC.NUMBERS.geometry_released_off_screen({ dirs: [dir] });
const checks = [
  ['4 logs read, the noise file skipped', h.logs === 4],
  ['A: the PEAK heap (1000 MB), not the last line (700)', by.BuildingA && by.BuildingA.HeapPeakBytes === 1000 * MB],
  ['C: heap and no vertex count → listed, not in the median', by.BuildingC && by.BuildingC.Vertices == null && by.BuildingC.HeapPeakBytes === 3000 * MB],
  ['D: 90 days old → STALE, listed, not used', by.BuildingD && by.BuildingD.Stale === true],
  ['the median of A and B by hand = ' + wantMedian + ' GB per million vertices (got ' + nH.value + ')', nH.value === wantMedian],
  ['the largest model = B 4,000,000 (D is stale) (got ' + nL.value + ')', nL.value === 4000000],
  ['geometry released = 12 (got ' + nD.value + ')', nD.value === 12],
];
for (const [t, ok] of checks) say(`  ${ok ? 'PASS' : 'FAIL'} ${t}`);
// red: the LAST heap line instead of the peak
const lastHeap = f => { const m = [...fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/heapMB=(\d+)/g)].pop(); return +m[1] * MB; };
const redMedian = Math.round(((lastHeap('a.log') / 2 + lastHeap('b.log') / 4) / 2 / 1e9) * 1000) / 1000, red = redMedian !== wantMedian;
say(`  ${red ? 'PASS' : 'FAIL'} red: a last-line harvester gives ${redMedian} (want ${wantMedian}): refused`);
// an empty folder (a CI runner): NOT MEASURED, never 0; the terminal says so too
const e = SC.NUMBERS.heap_gb_per_million_vertices({ dirs: [empty] }), cli = cp.spawnSync(process.execPath, [CLI, 'scale', 'heap_gb_per_million_vertices', '--value'], { encoding: 'utf8', input: '', env: Object.assign({}, process.env, { SCALE_LOG_DIRS: empty }) });
const emptyOk = e.value === null && /no saved log/.test(e.why) && /^NOT MEASURED: /m.test(cli.stdout) && !/^0$/m.test(cli.stdout);
say(`  ${emptyOk ? 'PASS' : 'FAIL'} no log: value=${e.value} · the terminal: ${cli.stdout.trim().slice(0, 90)}`);
// this machine's saved logs: reported (a person's bakes differ, so no number is judged here)
const real = SC.harvest();
say(`  NOTE this machine: ${real.logs} logs, ${real.rows.length} buildings, ${real.rows.filter(r => r.Vertices != null && r.HeapPeakBytes != null).length} with both numbers, ${real.rows.filter(r => r.Stale).length} stale`);
fs.rmSync(tmp, { recursive: true, force: true });
const planted = checks.filter(c => c[1]).length, verdict = planted === checks.length && red && emptyOk ? 'PASS' : 'FAIL';
say(`§SCALE_W logs=${h.logs} buildings=${h.rows.length} with_both=${h.rows.filter(r => r.Vertices != null).length} stale=${h.rows.filter(r => r.Stale).length} harvested_same=${planted}/${checks.length} planted=${planted === checks.length ? 'Y' : 'N'} red=${red ? '1/1' : '0/1'} empty=${emptyOk ? 'Y' : 'N'} real_logs=${real.logs} verdict=${verdict}`);
process.exitCode = verdict === 'PASS' ? 0 : 1;
