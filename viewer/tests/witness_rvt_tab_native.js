#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-TAB-NATIVE. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-DECISION-LOG. Read the § log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: every score of the .rvt lane is taken on the native reader, but a user opens the file in the page, whose reader is a 32-bit wasm with limits of its own:
//   a site's terrain and 14 light fixtures were drawn natively and not in the tab, and no test said so.
//   TN1 each file: the tab's reader (the vendored wasm, the page's own two calls) decides on every element as the native reader did (class, BodySource, reason)
//   TN2 its wasm memory at the end (it never shrinks: the peak) stays under TN_MAX_MB (3200 of the 4096 a tab has)
//   RED one element's source changed must be seen
// It reads each .rvt with the wasm, one after another: run it in a capped scope. usage: TN_FILES="/a.rvt=/native_a.ifc;…" node --max-old-space-size=4000 viewer/tests/witness_rvt_tab_native.js
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), url = require('url'), E = process.env, LIB = path.join(__dirname, '../lib/rvt-0.29.0'), MAX = +(E.TN_MAX_MB || 3200);
const files = (E.TN_FILES || '').split(';').filter(Boolean).map(x => x.split('=')).filter(x => x.length === 2 && x.every(p => fs.existsSync(p)));
let fail = 0, judged = 0; const mask = s => s.replace(/\d{2,}/g, '#');
function read(t) {   // IFC text -> guid-free map: Revit ElementId -> class | BodySource | reason
  const P = {}, S = {}, D = {}, El = {}, out = new Map();
  for (const l of t.split('\n')) { const m = /^#(\d+)=(IFC[A-Z0-9]+)\((.*)\);\s*$/.exec(l); if (!m) continue;
    if (m[2] === 'IFCPROPERTYSINGLEVALUE') { const q = /^'(BodySource|SavedMeshRefusal)',\$,IFC\w+\('((?:[^']|'')*)'\)/.exec(m[3]); if (q) P[m[1]] = q[1] + ':' + mask(q[2]); }
    else if (m[2] === 'IFCPROPERTYSET') { if (m[3].includes("'RvtElementRecordGeometry'")) S[m[1]] = m[3].slice(m[3].lastIndexOf('(')).match(/#\d+/g).map(x => x.slice(1)); }
    else if (m[2] === 'IFCRELDEFINESBYPROPERTIES') { const r = m[3].match(/#\d+/g).map(x => x.slice(1)); (D[r[r.length - 1]] || (D[r[r.length - 1]] = [])).push(...r.slice(1, -1)); }
    else { const q = /^'[^']{22}',#\d+,(?:'(?:[^']|'')*'|\$),(?:'(?:[^']|'')*'|\$),(?:'(?:[^']|'')*'|\$),(?:#\d+|\$),(?:#\d+|\$),'(\d+)'/.exec(m[3]); if (q) El[m[1]] = [q[1], m[2]]; } }
  for (const s in S) for (const e of D[s] || []) if (El[e]) out.set(El[e][0], El[e][1] + '|' + S[s].map(x => P[x]).filter(Boolean).sort().join('|'));
  return out;
}
const differ = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter(k => a.get(k) !== b.get(k));
(async () => {
  if (!files.length) { console.log('§W_RVT_TAB_NATIVE verdict=INCONCLUSIVE no TN_FILES'); process.exitCode = 2; return; }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tabnat')), glue = path.join(tmp, 'rvt.mjs'); fs.copyFileSync(path.join(LIB, 'rvt.js'), glue);
  let i = 0;
  for (const [rvt, ifc] of files) {
    fs.copyFileSync(glue, path.join(tmp, `g${++i}.mjs`));   // a fresh module a file: the memory of one read is not the next one's
    const m = await import(url.pathToFileURL(path.join(tmp, `g${i}.mjs`)).href), w = m.initSync({ module: fs.readFileSync(path.join(LIB, 'rvt_bg.wasm')) }), t0 = Date.now();
    let text = ''; try { text = m.modelToIfcStep(m.openRvtBytesWithDiagnosticsModeAndOpenLimits(new Uint8Array(fs.readFileSync(rvt)), 'scaffold', null, null).model); } catch (e) { console.log(`§W_RVT_TAB_NATIVE_TN1 file=${i} the tab's reader stopped: ${String(e && e.message || e).slice(0, 160)} → FAIL`); fail++; continue; }
    const mb = Math.round(w.memory.buffer.byteLength / 1048576), a = read(text), b = read(fs.readFileSync(ifc, 'utf8')), d = differ(a, b), by = {}; d.forEach(k => { const c = (a.get(k) || b.get(k)).split('|')[0]; by[c] = (by[c] || 0) + 1; });
    judged++; const ok = a.size > 0 && !d.length; if (!ok) fail++; if (mb > MAX) fail++;
    console.log(`§W_RVT_TAB_NATIVE_TN1 file=${i} elements tab=${a.size} native=${b.size} decided_differently=${d.length} ${JSON.stringify(by)} → ${ok ? 'PASS' : 'FAIL'}`);
    console.log(`§W_RVT_TAB_NATIVE_TN2 file=${i} mb_of_file=${Math.round(fs.statSync(rvt).size / 1048576)} wasm_peak_mb=${mb} bar=${MAX} secs=${((Date.now() - t0) / 1000).toFixed(1)} → ${mb > MAX ? 'FAIL' : 'PASS'}`);
    if (i === 1) { const c = new Map(a), k = [...c.keys()][0]; c.set(k, c.get(k) + 'x'); const red = differ(c, a).length === 1; if (!red) fail++; console.log(`§W_RVT_TAB_NATIVE_RED one element's source changed is seen → ${red ? 'PASS' : 'FAIL'}`); }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`§W_RVT_TAB_NATIVE verdict=${!judged ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'} files=${judged} fail=${fail}`); process.exitCode = !judged ? 2 : fail ? 1 : 0;
})();
