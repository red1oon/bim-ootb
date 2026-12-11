#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-PHONE-AUTO-CULL (bim-compiler prompts/MOBILE_PERF.md §PHONE_AUTO_CULL + amendment 2026-12-12)
// ISSUE it proves or disproves: "on a phone the 'o' occlusion layer must be pressed by hand and is refused below 50,000 elements"
// (owner: "mobile should auto 'o'clussion for even >2000 elements" … "automatically") — AND that turning it on automatically
// never blanks the view, restores exactly, and leaves desktop and small buildings untouched.
// Four cold loads, fresh profile each (Pixel 5 emulation unless DESK):
//   P_AUTO  phone, Schependomlaan (3,284 elements)        → §PHONE_AUTO_CULL armed + §DLOD_NAV_ENGAGE; then at 5 fixed camera
//           stops: draw calls + visible real meshes; then 'o' off (→ §PHONE_AUTO_CULL optOut) and a 200-ray pick hash.
//   P_BASE  phone, Schependomlaan, ?autoCull=0 (baseline)  → no arm; the same 5 stops + the same pick hash.
//   P_SMALL phone, Duplex (1,122 elements)                 → §PHONE_AUTO_CULL skip=small, no engage.
//   DESK    desktop, Schependomlaan                        → no §PHONE_AUTO_CULL line, no engage.
//   WRONG   P_AUTO not armed/engaged · a P_AUTO stop draws 0 calls or shows 0 real meshes · any P_AUTO stop draws MORE than
//           P_BASE · pick hash after 'o' off ≠ P_BASE · no optOut line · P_SMALL or DESK armed/engaged · §CONTRACT_CHECK differs
//           between P_AUTO and P_BASE · §PAGEERROR.
//   INCONCLUSIVE  a load missing, or no stop reached the engaged state.
// Frame time on a CPU renderer is not judged (draw calls are). Red control: P_AUTO with one stop's draws set above P_BASE.
// USE: PORT=8611 node viewer/tests/witness_phone_auto_cull.js --run LOGFILE  |  --log LOGFILE.   Read the log after every run.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const argv = process.argv.slice(2), runAt = argv.indexOf('--run'), logAt = argv.indexOf('--log');
const RUNS = [['P_AUTO', 'Schependomlaan', '', true], ['P_BASE', 'Schependomlaan', '&autoCull=0', true], ['P_SMALL', 'Duplex', '', true], ['DESK', 'Schependomlaan', '', false]];
const TAGS = /§PHONE_AUTO_CULL|§DLOD_NAV_ENGAGE|§DLOD_NAV_GATE|§CONTRACT_CHECK|§PAGEERROR|§W_PAC_/;

function judgeLines(all) {
  const of = (t) => all.filter(l => l.startsWith('[' + t + '] ')).map(l => l.slice(t.length + 3));
  const has = (L, re) => L.some(l => re.test(l)), g = (L, re) => L.find(l => re.test(l)) || '';
  const bad = [], inc = [];
  const A = of('P_AUTO'), B = of('P_BASE'), S = of('P_SMALL'), D = of('DESK');
  if (!A.length || !B.length || !S.length || !D.length) inc.push('a load is missing');
  if (!has(A, /§PHONE_AUTO_CULL armed/)) bad.push('P_AUTO not armed');
  if (!has(A, /§DLOD_NAV_ENGAGE/)) bad.push('P_AUTO never engaged');
  if (!has(A, /§PHONE_AUTO_CULL optOut/)) bad.push('P_AUTO no optOut line after o-off');
  if (has(B, /§PHONE_AUTO_CULL armed/) || has(B, /§DLOD_NAV_ENGAGE/)) bad.push('P_BASE armed/engaged despite ?autoCull=0');
  if (!has(S, /§PHONE_AUTO_CULL skip=small/) || has(S, /§DLOD_NAV_ENGAGE/)) bad.push('P_SMALL not skipped');
  if (has(D, /§PHONE_AUTO_CULL/) || has(D, /§DLOD_NAV_ENGAGE/)) bad.push('DESK touched');
  const cA = g(A, /§CONTRACT_CHECK/).replace(/^.*§CONTRACT_CHECK/, ''), cB = g(B, /§CONTRACT_CHECK/).replace(/^.*§CONTRACT_CHECK/, '');
  if (cA !== cB) bad.push('contract differs');
  const stops = (L) => L.filter(l => /§W_PAC_STOP/.test(l)).map(l => ({ k: +(l.match(/stop=(\d+)/) || [])[1], calls: +(l.match(/calls=(\d+)/) || [])[1], real: +(l.match(/realVisible=(\d+)/) || [])[1], eng: /engaged=1/.test(l) }));
  const sA = stops(A), sB = stops(B);
  if (!sA.some(s => s.eng)) inc.push('no P_AUTO stop engaged');
  for (const s of sA) {
    if (!(s.calls > 0) || !(s.real > 0)) bad.push('stop ' + s.k + ' blank (calls=' + s.calls + ' real=' + s.real + ')');
    const b = sB.find(x => x.k === s.k); if (!b) { inc.push('P_BASE stop ' + s.k + ' missing'); continue; }
    if (s.calls > b.calls) bad.push('stop ' + s.k + ' draws ' + s.calls + ' > base ' + b.calls);
  }
  const pA = (g(A, /§W_PAC_PICK/).match(/hash=(\S+)/) || [])[1], pB = (g(B, /§W_PAC_PICK/).match(/hash=(\S+)/) || [])[1];
  if (!pA || !pB) inc.push('pick hash missing'); else if (pA !== pB) bad.push('picks after o-off ' + pA + ' != base ' + pB);
  if (all.some(l => /§PAGEERROR/.test(l))) bad.push('pageerror');
  return { bad, inc, sA, sB };
}

function judge(logFile) {
  const all = fs.readFileSync(logFile, 'utf8').split('\n');
  const r = judgeLines(all);
  // red control on REAL lines: one P_AUTO stop's draws pushed above its P_BASE stop must be caught
  let red = 'not-run'; const i = all.findIndex(l => l.startsWith('[P_AUTO] §W_PAC_STOP'));
  if (i >= 0) { const m = all.slice(); m[i] = m[i].replace(/calls=(\d+)/, (x, n) => 'calls=' + (Number(n) + 100000)); red = judgeLines(m).bad.some(b => /draws .* > base/.test(b)) ? 'caught' : 'MISSED'; }
  if (red === 'MISSED') r.bad.push('red control not detected');
  r.sA.forEach(s => { const b = r.sB.find(x => x.k === s.k) || {}; console.log(`§W_PAC_COMPARE stop=${s.k} engaged=${s.eng ? 1 : 0} callsAuto=${s.calls} callsBase=${b.calls} realAuto=${s.real} realBase=${b.real}`); });
  const v = r.bad.length ? 'WRONG' : (r.inc.length || red !== 'caught') ? 'INCONCLUSIVE' : 'PASS';
  console.log(`§W_PHONE_AUTO_CULL_VERDICT ${v} redControl=${red}` + (r.bad.length ? ' failed=' + r.bad.join(' | ') : '') + (r.inc.length ? ' inconclusive=' + r.inc.join(' | ') : ''));
  return v;
}

// In page: 5 fixed stops from the scene's box (outside corner, then inside centre looking ±x/±z at eye height), each held until
// nav-LOD has scanned that pose; draw calls of one paint + real meshes visible. Then (P_AUTO) 'o' off, and picks.
async function stopsAndPicks(p, tag, out) {
  const res = await p.evaluate(async (isAuto) => {
    const A = window.APP, T = window.THREE, wait = (ms) => new Promise(r => setTimeout(r, ms));
    const box = new T.Box3(); A.scene.traverse(o => { if ((o.isBatchedMesh || o.isInstancedMesh || (o.isMesh && o.userData && o.userData.guid)) && !o.userData.isBboxPlaceholder) box.expandByObject(o); });
    const c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3()), eye = box.min.y + 1.6;
    const stops = [[box.max.x + sz.x, box.max.y + sz.y * 0.5, box.max.z + sz.z, c.x, c.y, c.z],
      [c.x, eye, c.z, c.x + 10, eye, c.z], [c.x, eye, c.z, c.x - 10, eye, c.z], [c.x, eye, c.z, c.x, eye, c.z + 10], [c.x, eye, c.z, c.x, eye, c.z - 10]];
    const lines = [];
    for (let k = 0; k < stops.length; k++) {
      const s = stops[k]; A.camera.position.set(s[0], s[1], s[2]); A.controls.target.set(s[3], s[4], s[5]); A.camera.lookAt(s[3], s[4], s[5]); A.controls.update(); A.markDirty && A.markDirty();
      await wait(2500);   // nav-LOD rescans on a pose change (chunked) + fades
      let real = 0; A.scene.traverse(o => { if (o.visible && (o.isBatchedMesh || o.isInstancedMesh || (o.isMesh && o.userData && o.userData.guid)) && !o.userData.isBboxPlaceholder) real++; });
      A.renderer.info.autoReset = false; A.renderer.info.reset(); A.renderer.render(A.scene, A.camera); const calls = A.renderer.info.render.calls; A.renderer.info.autoReset = true;
      lines.push('§W_PAC_STOP stop=' + k + ' engaged=' + (window._dlodNavEngaged ? 1 : 0) + ' calls=' + calls + ' realVisible=' + real);
    }
    if (isAuto && window._dlodNavOn) { window.toggleDlodNav(); await wait(4000); }   // 'o' off → full restore (chunked drain)
    // 200 rays down + across the box, against everything pickable; FNV of guid@distance
    const rc = new T.Raycaster(), targets = []; A.scene.traverse(o => { if ((o.isBatchedMesh || o.isInstancedMesh || o.isMesh) && o.visible && !(o.userData && o.userData.isBboxPlaceholder)) targets.push(o); });
    const id = (h) => { const o = h.object; if (o.isBatchedMesh && A._batchMeta[o.id]) { const m = A._batchMeta[o.id].find(x => x.slotId === h.batchId); return m ? m.guid : 'b?'; }
      if (o.isInstancedMesh && A._instanceMeta && A._instanceMeta[o.id]) { const m = A._instanceMeta[o.id].find(x => x.instanceIndex === h.instanceId); return m ? m.guid : 'i?'; }
      return (o.userData && o.userData.guid) || 'o'; };
    const out = [], N = 10;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = box.min.x + sz.x * (i + 0.5) / N, z = box.min.z + sz.z * (j + 0.5) / N, y = box.min.y + sz.y * (j + 0.5) / N;
      rc.set(new T.Vector3(x, box.max.y + 10, z), new T.Vector3(0, -1, 0)); let h = rc.intersectObjects(targets, false)[0]; out.push(h ? id(h) + '@' + h.distance.toFixed(3) : '-');
      rc.set(new T.Vector3(x, y, box.min.z - 10), new T.Vector3(0, 0, 1)); h = rc.intersectObjects(targets, false)[0]; out.push(h ? id(h) + '@' + h.distance.toFixed(3) : '-');
    }
    let hs = 2166136261 >>> 0; const js = out.join('|'); for (let i = 0; i < js.length; i++) hs = Math.imul(hs ^ js.charCodeAt(i), 16777619) >>> 0;
    lines.push('§W_PAC_PICK hash=' + hs.toString(16) + ' hits=' + out.filter(x => x !== '-').length);
    return lines;
  }, tag === 'P_AUTO');
  res.forEach(l => out.write('[' + tag + '] ' + l + '\n'));
}

async function run(logFile) {
  let puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { puppeteer = require(path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); }
  const PORT = process.env.PORT || 8611, out = fs.createWriteStream(logFile);
  for (const [tag, bld, q, phone] of RUNS) {
    const b = await puppeteer.launch({ headless: 'new', protocolTimeout: 1800000, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'wpac-')),
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
    try {
      const p = await b.newPage();
      if (phone) await p.emulate(puppeteer.KnownDevices['Pixel 5']); else await p.setViewport({ width: 1280, height: 720 });
      p.on('console', m => { const t = m.text(); if (TAGS.test(t)) out.write('[' + tag + '] ' + t.slice(0, 300) + '\n'); });
      p.on('pageerror', e => out.write('[' + tag + '] §PAGEERROR ' + e.message + '\n'));
      await p.goto(`http://localhost:${PORT}/viewer/viewer.html?db=/buildings/${bld}_extracted.db${q}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
      await p.waitForFunction(() => window.APP && window.APP.activeBuilding && window.APP.buildingsRendered && window.APP.buildingsRendered.has(window.APP.activeBuilding) && !window.APP.streaming, { timeout: 1200000, polling: 500 });
      await new Promise(r => setTimeout(r, 4000));   // stream-end arm → _tick engage
      if (tag === 'P_AUTO' || tag === 'P_BASE') await stopsAndPicks(p, tag, out);
      else await new Promise(r => setTimeout(r, 3000));
    } catch (e) { out.write('[' + tag + '] §W_PAC_LOAD_FAIL ' + e.message + '\n'); } finally { await b.close(); }
  }
  await new Promise(r => out.end(r));
}

(async () => {
  if (runAt >= 0) await run(argv[runAt + 1]);
  const f = runAt >= 0 ? argv[runAt + 1] : argv[logAt + 1];
  if (!f) { console.log('USE: --run LOGFILE | --log LOGFILE'); process.exit(2); }
  const v = judge(f); process.exit(v === 'PASS' ? 0 : v === 'WRONG' ? 1 : 2);
})().catch(e => { console.error(e); process.exit(2); });
