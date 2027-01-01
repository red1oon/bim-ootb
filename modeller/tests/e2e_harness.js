'use strict';
/**
 * e2e_harness.js — shared rig for the modeller's real-user, maths-asserted E2E suite (RESUME: user standard 2026-07-01,
 * see feedback_test_real_user_path_not_seams). Every tool test drives the REAL production path with REAL input
 * (puppeteer pg.mouse → Chrome pointer events, real toolbar clicks, the real history slider) and asserts by NUMBERS off
 * window.Bonsai.oplog + the scene graph + readPixels — never by eye, never via an engine seam. Also captures real
 * screenshots into modeller/tests/e2e_shots/ for the ModellerUserGuide (non-invent: real app frames).
 *
 * Usage:
 *   const { runE2E } = require('./e2e_harness');
 *   runE2E('W-E2E-INSERT', async (t) => {
 *     await t.open('Duplex');
 *     ... t.assert('A1 …', cond, detail);
 *   });
 *
 * ctx (t) API:
 *   t.pg                         puppeteer Page
 *   t.open(key)                  click Open → resident <key> → wait building → fit; injects window.__e2e helpers
 *   t.proj(x,y,z) -> [sx,sy,z]   project a world point to client px (THREE global, camera=window.A.camera)
 *   t.centre(fid) -> [x,y,z]     bbox-centre of the mesh with that featureId (world)
 *   t.pick() -> {fid,centre}     real mouse click on the largest-footprint element → selects it; null if none
 *   t.clickSel(sel)              await t.pg.click(sel)
 *   t.drag(downPx,upPx,steps)    real mouse down→move→up (CSS px)
 *   t.oplog() -> {len,cur}       op-log length + cursor (the maths oracle)
 *   t.lastOp() -> {op_type,parameters,...}   newest GEOM op
 *   t.census(pred)               count dwRoot/group meshes matching pred(userData,obj)
 *   t.pixsum() -> int            strided readPixels checksum (frame changed?)
 *   t.verifyChain() -> bool      KernelOps.verifyChain on the live db
 *   t.undoToCursor(c)            drive the real #hist-slider back to cursor c
 *   t.shot(label)                screenshot → e2e_shots/<NAME>-<label>.png
 *   t.slog                       captured §-console lines
 *   t.assert(name,cond,detail)   tally a claim
 *   t.sleep(ms)
 */
require('../tools/tool_click');   // a real click on a tool opens its group first (SPEC_REVIT_LENS §4d)
const http = require('http'), fs = require('fs'), path = require('path');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROOT = path.join(__dirname, '..', '..');
const SHOTS = path.join(__dirname, 'e2e_shots');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.db': 'application/octet-stream', '.data': 'application/octet-stream' };

function serve() {
  return http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/modeller/modeller.html';
    fs.readFile(path.join(ROOT, p), (e, b) => {
      if (e) { r.writeHead(404); r.end('404 ' + p); return; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Accept-Ranges': 'bytes' }); r.end(b);
    });
  });
}

async function runE2E(NAME, body, opts) {
  opts = opts || {};
  try { fs.mkdirSync(SHOTS, { recursive: true }); } catch (e) {}
  const server = serve();
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: opts.protocolTimeout || 180000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await br.newPage(); await pg.setViewport({ width: opts.width || 1280, height: opts.height || 860, deviceScaleFactor: opts.dpr || 1 });
  const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 180)));
  const slog = []; pg.on('console', m => { const t = m.text(); if (/^§/.test(t)) slog.push(t); });
  // §NET-FAILLOG (MODELLER_MASTER §MODELLER-NET-AUDIT class 2 SCOPE-BLIND, 2026-09-26): the app reports most failures as
  // console lines, not pageerrors (the catalog was empty 3 months behind 1,194 'insert fold fail' warnings no check read).
  // Capture every warning/error line and every line naming a failure, so the run log shows what NO-ERROR never saw.
  const FAILRE = /§[\w-]*(FAIL|REFUSE|ERR)\b|fold fail|\bREFUSED?\b|\bunknown (product|op|class)\b/i;
  // Noise measured on the 58-witness baseline and excluded: summary lines whose only fail-word carries a zero count
  // ('§GEOM-HARDFAIL total=0 of 196', '§LAYER-GATE … refused=0'), and the browser's own favicon probe (+ its console twin).
  const NOISE = /§GEOM-HARDFAIL total=0 |§LAYER-GATE armed .* refused=0 |favicon\.ico|^Failed to load resource: the server responded with a status of 404/;
  const flog = []; pg.on('console', m => { const ty = m.type(), x = m.text(); if (NOISE.test(x)) return; if (ty === 'error' || ty === 'warn' || ty === 'warning' || FAILRE.test(x)) flog.push(ty + ': ' + x.slice(0, 200)); });
  pg.on('response', r => { const u = r.url().replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, ''); if (r.status() >= 400 && !NOISE.test(u)) flog.push('http' + r.status() + ': ' + u); });

  let pass = 0, fail = 0;
  const t = {
    pg, sleep, slog, errs,
    assert(n, c, x) { if (c) { pass++; console.log('  ✅ ' + n + (x ? '  ' + x : '')); } else { fail++; console.log('  ❌ ' + n + (x ? '  ' + x : '')); } },
    async shot(label) { try { await pg.screenshot({ path: path.join(SHOTS, NAME + '-' + label + '.png') }); } catch (e) {} },
    async open(key, oo) {
      oo = oo || {}; const m0 = slog.length;   // §GUIDE-POC additive: {panelOpen:true} = caller already clicked #b-open; {noFit:true} = leave the camera as Open left it
      if (!oo.panelOpen) await pg.click('#b-open'); await sleep(200);
      if (oo.rowText) await pg.evaluate(txt => { const r = Array.from(document.querySelectorAll('#m-open-panel .mo-row')).find(x => new RegExp(txt).test(x.textContent)); if (r) r.click(); }, oo.rowText);   // §S9 additive: a chooser row WITHOUT a data-key (the 'FROM IFC' rows)
      else await pg.click('#m-open-panel .mo-row[data-key="' + key + '"]');
      await pg.waitForFunction(() => !!window.__dwBuf, { timeout: 30000 }).catch(() => {});
      await sleep(2200);
      for (let i = 0; i < 600 && !slog.slice(m0).some(l => /§STR-HELD building=/.test(l)); i++) await sleep(100);   // §STR-HELD: the file's structure is a second seed group; a witness that counts rows starts after it (the shapes may come over the network: up to a minute)
      if (!oo.noFit) { const fit = await pg.$('#b-fit'); if (fit) { await fit.click(); await sleep(600); } }
      await pg.evaluate(() => {
        window.__e2e = {
          proj(x, y, z) { const v = new window.THREE.Vector3(x, y, z).project(window.A.camera); const cv = window.A.renderer.domElement, r = cv.getBoundingClientRect(); return [(v.x * 0.5 + 0.5) * r.width + r.left, (-v.y * 0.5 + 0.5) * r.height + r.top, v.z]; },
          centre(fid) { const g = window.Bonsai.group(); const m = g.children.find(o => o.isMesh && o.userData.featureId === fid); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); const c = new window.THREE.Vector3(); b.getCenter(c); return [c.x, c.y, c.z]; },
          pixsum() { const r = window.A.renderer; r.render(window.A.scene, window.A.camera); const gl = r.getContext(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let s = 0; for (let i = 0; i < px.length; i += 257) s = (s + px[i]) >>> 0; return s; },
          candidates() { const g = window.Bonsai.group(); const out = []; const cv = window.A.renderer.domElement, r = cv.getBoundingClientRect(); for (const m of g.children) { if (!m.isMesh || m.userData.featureId == null) continue; const b = new window.THREE.Box3().setFromObject(m); if (!isFinite(b.min.x)) continue; const c = new window.THREE.Vector3(); b.getCenter(c); const p = this.proj(c.x, c.y, c.z); if (p[0] < r.left + 24 || p[0] > r.right - 24 || p[1] < r.top + 24 || p[1] > r.bottom - 24 || p[2] > 1) continue; const sz = new window.THREE.Vector3(); b.getSize(sz); out.push({ fid: m.userData.featureId, sx: p[0], sy: p[1], vol: sz.x * sz.y * sz.z, sz: [sz.x, sz.y, sz.z] }); } out.sort((a, b) => b.vol - a.vol); return out.slice(0, 40); }
          // §F2-FRAMING: dolly the camera to a genuine element CLOSE-UP (spec G4) along the CURRENT view
          // direction — target the element's bbox centre, distance so the element fills `fill` of the frame
          // height. Pure camera maths off the real mesh bbox; no scene mutation.
          , frame(fid, fill) { const g = window.Bonsai.group(); const m = g.children.find(o => o.isMesh && o.userData.featureId === fid); if (!m) return false; const b = new window.THREE.Box3().setFromObject(m); if (!isFinite(b.min.x)) return false; const c = new window.THREE.Vector3(); b.getCenter(c); const s = new window.THREE.Vector3(); b.getSize(s); const rad = Math.max(s.x, s.y, s.z) * 0.5 || 1; const cam = window.A.camera, ctl = window.A.controls; const dir = new window.THREE.Vector3().subVectors(cam.position, ctl.target).normalize(); const dist = Math.max(rad / Math.tan(cam.fov * Math.PI / 360) / fill, rad * 1.5); ctl.target.copy(c); cam.position.copy(c).addScaledVector(dir, dist); ctl.update(); if (window.A.requestRender) window.A.requestRender(); return true; }
          , dolly(f) { const cam = window.A.camera, ctl = window.A.controls; const d = new window.THREE.Vector3().subVectors(cam.position, ctl.target); cam.position.copy(ctl.target).addScaledVector(d, f); ctl.update(); if (window.A.requestRender) window.A.requestRender(); return true; }
          // §L3-AIM (W-E2E-CUT-LAYERS L3 fix, 2026-09-25): place the camera where this element's OWN face is
          // the FIRST raycast hit (clickPointFor's oracle — the same visible/non-anchor mesh list pickAt uses)
          // AND that pixel is on the canvas (document.elementFromPoint — a real user cannot click through the
          // Outliner/toolbar). Why: frame(fid, fill) keeps the CURRENT view direction; from the open view's
          // iso direction a low interior wall sits behind upper-storey slabs/walls, so clickPointFor() was
          // null and clickOn()'s bbox-centre fallback selected the OCCLUDER instead. Measured on origin/main
          // 39673dd7 (Duplex, 27 wallish layered walls): frame(fid,0.5) → 0/27 have a verified point (8
          // candidates × 2 attempts, 0 selections, the click picked fid 55/22 — the page's own pickAt was
          // right, the aim was wrong). With this placement search → 26/27; the one left, fid 87 (the 7-layer
          // party-wall core), is enclosed on every side by walls 5/14/13/6/90 (0.06 m interpenetration), a
          // data fact of the resident, not a pick defect. Pure camera maths off the real mesh bbox: face-on to
          // the thin axis from either side at 4 stand-offs, then 8 yaws × 2 distances. Returns the verified
          // CSS-px click point (null = genuinely unreachable) and leaves the camera at that placement.
          , framePickable(fid) {
            const g = window.Bonsai.group(); const m = g.children.find(o => o.isMesh && o.userData.featureId === fid); if (!m) return null;
            const b = new window.THREE.Box3().setFromObject(m); if (!isFinite(b.min.x)) return null;
            const c = b.getCenter(new window.THREE.Vector3()), s = b.getSize(new window.THREE.Vector3());
            const cam = window.A.camera, ctl = window.A.controls, cv = window.A.renderer.domElement;
            const thin = s.x <= s.y ? 'x' : 'y', half = (thin === 'x' ? s.x : s.y) / 2;
            const ps = [];
            for (const gap of [1.0, 1.8, 2.6, 3.4]) for (const side of [1, -1]) { const p = c.clone(); p[thin] += side * (half + gap); ps.push({ tag: 'face-' + thin + (side > 0 ? '+' : '-') + '-' + gap, pos: p }); }
            for (const dist of [2.0, 3.5]) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ps.push({ tag: 'yaw' + (k * 45) + '-' + dist, pos: c.clone().add(new window.THREE.Vector3(Math.cos(a) * Math.cos(0.35), Math.sin(a) * Math.cos(0.35), Math.sin(0.35)).multiplyScalar(dist)) }); }
            // The on-canvas test is applied PER SAMPLE POINT (clickPointFor's `ok`), not per placement: after a
            // selection the page shows UI over part of the canvas, and the first face point of an otherwise
            // good placement can sit under it (measured: face-y+-1.8 on fid 88 → (935,648) blocked after
            // select, every other sample of the same placement fine). `blocked` names the last blocker for the log.
            let blocked = null;
            const onCanvas = (p) => { const el = document.elementFromPoint(p[0], p[1]); if (el === cv) return true; blocked = el ? (el.tagName + '#' + el.id) : 'null'; return false; };
            for (const p of ps) {
              cam.position.copy(p.pos); ctl.target.copy(c); ctl.update(); cam.updateMatrixWorld(true);
              const pt = this.clickPointFor(fid, onCanvas); if (!pt) continue;
              if (window.A.requestRender) window.A.requestRender();
              return { tag: p.tag, pt: pt, cam: cam.position.toArray().map(v => +v.toFixed(2)) };
            }
            return { unreachable: true, blocked: blocked };
          }
          // §F2-FRAMING: deterministic overhead plan view over (cx,cy) at height h — the exact camera pattern
          // the app itself uses for its own top-down moments (modeller.html §deep-link: up=(0,1,0), position
          // above, target below). Saved/restored so tool state after the shot is untouched.
          , overhead(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; this._camSave = { pos: cam.position.clone(), tgt: ctl.target.clone(), up: cam.up.clone() }; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); if (window.A.requestRender) window.A.requestRender(); return true; }
          , camRestore() { if (!this._camSave) return false; const cam = window.A.camera, ctl = window.A.controls; cam.position.copy(this._camSave.pos); ctl.target.copy(this._camSave.tgt); cam.up.copy(this._camSave.up); ctl.update(); this._camSave = null; if (window.A.requestRender) window.A.requestRender(); return true; }
          // §F2-FRAMING: find a ground square that is clear IN PLAN (no mesh bbox above it at ANY height —
          // roofs included), nearest the building for context. EXTRACTED from the live scene, not a hardcoded
          // "known clear" constant (the old (2,0)-(4.4,2.4) spot sits under the Duplex roof: clear at ground
          // level, roof-occluded from above — every plan capture there was doomed).
          , clearGround(size) {
            const g = window.Bonsai.group();
            const boxes = []; const all = new window.THREE.Box3();
            for (const m of g.children) { if (!m.isMesh) continue; const b = new window.THREE.Box3().setFromObject(m); if (!isFinite(b.min.x)) continue; boxes.push(b); all.union(b); }
            // Nearest-to-centroid finds interior COURTYARDS — plan-clear but wall-occluded from the camera,
            // so the tool's ground clicks hit walls instead (measured: 1/4 sketch points registered there).
            // Require: plan-clear AND outside the building footprint AND on the CAMERA side — the square
            // just outside the bbox edge facing the camera has open sightlines by construction.
            const camP = window.A.camera.position;
            const tx = Math.min(Math.max(camP.x, all.min.x), all.max.x), ty = Math.min(Math.max(camP.y, all.min.y), all.max.y);
            const cands = [];
            for (let x = all.min.x - 10; x <= all.max.x + 10; x += 1) for (let y = all.min.y - 10; y <= all.max.y + 10; y += 1) cands.push([x, y]);
            cands.sort((a, b) => ((a[0] - tx) ** 2 + (a[1] - ty) ** 2) - ((b[0] - tx) ** 2 + (b[1] - ty) ** 2));
            const cv = window.A.renderer.domElement, r = cv.getBoundingClientRect();
            const meshes = g.children.filter(m => m.isMesh);
            // Prefer squares ON the rendered grid (the guide captions say "on the grid"; the floor is black
            // beyond the GridHelper) — measured from the actual helper in the scene, fallback = anywhere.
            let gridBox = null;
            window.A.scene.children.forEach(o => { if (o.type === 'GridHelper') gridBox = new window.THREE.Box3().setFromObject(o); });
            const inGrid = ([x, y]) => !gridBox || (x >= gridBox.min.x && x + size <= gridBox.max.x && y >= gridBox.min.y && y + size <= gridBox.max.y);
            cands.sort((a, b) => (inGrid(a) === inGrid(b)) ? 0 : (inGrid(a) ? -1 : 1));
            const rc = new window.THREE.Raycaster();
            const occluded = (px, py) => {   // a mesh between the camera and this ground point ⇒ the click would hit IT, not the ground
              const gp = new window.THREE.Vector3(px, py, 0);
              const dir = gp.clone().sub(camP); const dist = dir.length(); dir.normalize();
              rc.set(camP, dir); rc.far = dist - 0.05;
              return rc.intersectObjects(meshes, false).length > 0;
            };
            for (const [x0, y0] of cands) {
              let clear = true;
              for (const b of boxes) { if (x0 + size > b.min.x && x0 < b.max.x && y0 + size > b.min.y && y0 < b.max.y) { clear = false; break; } }
              if (!clear) continue;
              // every corner must PROJECT inside the canvas (pointerdown listens on the canvas only) AND be
              // unoccluded from the camera (a courtyard square is plan-clear but its clicks hit the walls)
              let ok = true;
              for (const [px, py] of [[x0, y0], [x0 + size, y0], [x0, y0 + size], [x0 + size, y0 + size]]) {
                const p = this.proj(px, py, 0);
                if (p[0] < r.left + 24 || p[0] > r.right - 24 || p[1] < r.top + 24 || p[1] > r.bottom - 24 || p[2] > 1 || occluded(px, py)) { ok = false; break; }
              }
              if (ok) return [x0, y0];
            }
            return null;
          }
          , bboxScreen(fid) { const g = window.Bonsai.group(); const m = g.children.find(o => o.isMesh && o.userData.featureId === fid); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); if (!isFinite(b.min.x)) return null; let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity; for (let i = 0; i < 8; i++) { const x = (i & 1) ? b.max.x : b.min.x, y = (i & 2) ? b.max.y : b.min.y, z = (i & 4) ? b.max.z : b.min.z; const p = this.proj(x, y, z); if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0]; if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; } return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }; }
          // Anti-flake (2026-07-30, found chasing W-E2E-CUT/W-E2E-SEL-TINT-REFOLD pick()=null runs): clicking a
          // candidate's projected BBOX CENTRE is a lottery — a low wall's centre is routinely occluded by an
          // upper-storey mesh, so whether the click lands depends on sub-pixel camera state that varies run to
          // run. Return a VERIFIED click point instead: sample the mesh's own triangle centroids, project each,
          // and keep the first whose raycast FIRST HIT (same raycast the app's pick uses) is this very mesh.
          // Deterministic given the camera; null = genuinely not visible from here (caller skips the candidate).
          // `ok` (optional, §L3-AIM): an extra per-point predicate (CSS px → bool) — e.g. "this pixel is on the
          // canvas, not under a panel". Absent ⇒ byte-identical to before (every existing caller passes none).
          , clickPointFor(fid, ok) {
            const g = window.Bonsai.group(); const m = g.children.find(o => o.isMesh && o.userData.featureId === fid); if (!m) return null;
            const cam = window.A.camera, rc = new window.THREE.Raycaster();
            const meshes = g.children.filter(o => o.isMesh);
            const cv = window.A.renderer.domElement, r = cv.getBoundingClientRect();
            m.updateMatrixWorld();
            const pos = m.geometry.attributes.position, idx = m.geometry.index;
            const triN = idx ? idx.count / 3 : pos.count / 3;
            const samples = Math.min(triN, 60), p = new window.THREE.Vector3();
            for (let s = 0; s < samples; s++) {
              const ti = Math.floor(s * triN / samples);
              const a = idx ? idx.getX(ti * 3) : ti * 3, b = idx ? idx.getX(ti * 3 + 1) : ti * 3 + 1, c = idx ? idx.getX(ti * 3 + 2) : ti * 3 + 2;
              p.set((pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3).applyMatrix4(m.matrixWorld);
              const sp = this.proj(p.x, p.y, p.z);
              if (sp[0] < r.left + 8 || sp[0] > r.right - 8 || sp[1] < r.top + 8 || sp[1] > r.bottom - 8 || sp[2] > 1) continue;
              rc.setFromCamera(new window.THREE.Vector2(((sp[0] - r.left) / r.width) * 2 - 1, -(((sp[1] - r.top) / r.height) * 2 - 1)), cam);
              const hits = rc.intersectObjects(meshes, false);
              if (hits.length && hits[0].object === m && (!ok || ok([sp[0], sp[1]]))) return [sp[0], sp[1]];
            }
            return null;
          }
        }; return true;
      });
      // §OPEN-SETTLE (2026-08-07, guide-recapture hardening): on a loaded machine the fixed 2200/600ms
      // sleeps above aren't always enough — candidates() (on-screen-projected, camera-dependent) has been
      // observed returning 0 immediately post-fit, then 40 ~1-1.5s later once the fit/damping settles. This
      // is camera-timing flake, not an app bug (mesh/candidate DATA is present throughout — see diag capture
      // in RESUME_MODELLER_GUIDE_SCREENSHOT_FIX.md 2026-08-07). Poll instead of trusting the fixed sleep so
      // t.pick() never starts its scan against a transiently-empty candidate list.
      if (!oo.noFit) { const t0 = Date.now(); let n = 0;
        while (Date.now() - t0 < 6000) { n = await pg.evaluate(() => window.__e2e.candidates().length); if (n > 0) break; await sleep(200); }
        console.log('  §OPEN-SETTLE candidates=' + n + ' waitedMs=' + (Date.now() - t0)); }
    },
    // §NET-AUDIT RACE (2026-09-26, W-E2E-RSARM A5 root cause): pixels are only valid on a settled camera. A commit
    // that re-selects (commitScale → selectMany) starts a fresh §ZOOM-SEL fly, so projecting right after it gave the
    // ring drag stale pixels (committed GEOM_MOVE instead of GEOM_ROTATE). Settle a LIVE fly before projecting.
    async proj(x, y, z) { if (await pg.evaluate(() => !!window.__flyLive)) await this.flySettle(); return pg.evaluate((a, b, c) => window.__e2e.proj(a, b, c), x, y, z); },
    centre(fid) { return pg.evaluate(f => window.__e2e.centre(f), fid); },
    // real mouse click ON the mesh with this featureId, at a raycast-verified point (anti-flake — see
    // __e2e.clickPointFor); falls back to the projected bbox centre if no verified point is visible.
    async clickOn(fid) {
      let pt = await pg.evaluate(f => window.__e2e.clickPointFor(f), fid);
      if (!pt) { const c = await this.centre(fid); if (!c) return false; pt = await this.proj(c[0], c[1], c[2]); }
      await pg.mouse.click(pt[0], pt[1]); await sleep(250);
      return true;
    },
    pixsum() { return pg.evaluate(() => window.__e2e.pixsum()); },
    async bboxScreen(fid) { return pg.evaluate(f => window.__e2e.bboxScreen(f), fid); },
    // §F2-FRAMING: fly the camera to a real element close-up (spec G4 "element close-up") — use BEFORE
    // shotClip so the clip region is a legible close-up, not a sliver of a wide shot. fill≈0.4 → the element
    // spans ~40% of the frame height. Logged so a silent no-op (mesh not found) can't hide again.
    async frameElement(fid, fill) {
      // §NET-AUDIT RACE (2026-09-26, W-E2E-SCALE root cause): a §ZOOM-SEL fly started AFTER pick() settled (e.g. by
      // #b-move re-selecting) keeps lerping the camera and overwrites this placement a few frames later; the
      // witness then drags from stale pixels (measured: the scaleX-cube press became a 'move X' GEOM_MOVE and
      // logged '§ZOOM-SEL yield'). Settle any in-flight fly BEFORE placing the camera.
      await this.flySettle();
      const ok = await pg.evaluate((f, fl) => window.__e2e.frame(f, fl), fid, fill == null ? 0.4 : fill);
      await sleep(350);
      console.log('  §SHOTFRAME fid=' + fid + ' fill=' + (fill == null ? 0.4 : fill) + ' ok=' + ok);
      return ok;
    },
    // §L3-AIM: camera to a placement from which `fid`'s own face is the first raycast hit and on the canvas
    // (see __e2e.framePickable). No sleep and no rAF wait: the placement is synchronous and pickAt raycasts
    // with the live camera object whose matrices __e2e.framePickable already updated — a rendered frame is
    // not a precondition for the pick (an earlier draft waited two rAF frames; at the ~0.15 fps measured here
    // that was a multi-second window in which a still-live §ZOOM-SEL fly moved the camera off the placement
    // and the re-verify failed — the caller must settle/yield the fly BEFORE aiming, see the witness).
    // Returns {tag, pt:[sx,sy], cam} or null (unreachable). Logged.
    async framePickable(fid) {
      let r = await pg.evaluate(f => window.__e2e.framePickable(f), fid);
      const blocked = r && r.unreachable ? r.blocked : null;
      if (r && r.unreachable) r = null;
      console.log('  §L3-AIM fid=' + fid + (r ? ' via=' + r.tag + ' pt=[' + r.pt.map(v => v.toFixed(1)).join(',') + '] cam=[' + r.cam.join(',') + ']' : ' UNREACHABLE (no placement puts its own face first in the ray on the canvas' + (blocked ? '; last on-canvas blocker=' + blocked : '') + ')'));
      return r;
    },
    async dolly(f) { await pg.evaluate(x => window.__e2e.dolly(x), f); await sleep(250); },
    async clearGround(size) { const r = await pg.evaluate(s => window.__e2e.clearGround(s), size); console.log('  §CLEARGROUND size=' + size + ' -> ' + JSON.stringify(r)); return r; },
    // §F2-FRAMING: pan the (already plan) mode camera over (cx,cy) — the deterministic stand-in for the real
    // user panning to their drawing area. Sketch/Route enter at a FIXED plan view over (2,1.5), which on the
    // Duplex is roof — everything drawn there is roof-occluded in every capture. No restore needed mid-mode:
    // exitSketch/exitRoute restore their own savedCam.
    async overheadTo(cx, cy, h) { await pg.evaluate((a, b, c) => window.__e2e.overhead(a, b, c), cx, cy, h == null ? 12 : h); await sleep(350); },
    // §F2-FRAMING fix (guide-screenshot card): the old clip was NOT clamped to the viewport — any element
    // whose bbox+margin left the page made puppeteer THROW, and the catch fell back to a full wide shot,
    // SILENTLY. That silent fallback (plus pick() always choosing the biggest slab) is exactly how 8 broken
    // guide frames shipped. Now: clamp to the viewport, enforce a minimum legible clip, and LOG the §SHOTCLIP
    // decision so a fallback is visible in the witness log.
    _clampClip(clip) {
      const vw = pg.viewport().width, vh = pg.viewport().height;
      const MIN = 320;   // a clip smaller than this is an unreadable sliver — grow it around its centre
      let { x, y, width, height } = clip;
      if (width < MIN) { x -= (MIN - width) / 2; width = MIN; }
      if (height < MIN) { y -= (MIN - height) / 2; height = MIN; }
      x = Math.max(0, Math.min(x, vw - 16)); y = Math.max(0, Math.min(y, vh - 16));
      width = Math.min(width, vw - x); height = Math.min(height, vh - y);
      return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
    },
    async shotClip(label, fid, margin) {
      const b = await this.bboxScreen(fid);
      if (!b) { console.log('  §SHOTCLIP ' + label + ' FALLBACK=full (no bbox for fid=' + fid + ')'); return this.shot(label); }
      const m = margin == null ? 48 : margin;
      const clip = this._clampClip({ x: b.x - m, y: b.y - m, width: b.width + m * 2, height: b.height + m * 2 });
      console.log('  §SHOTCLIP ' + label + ' clip=' + JSON.stringify(clip) + ' (bbox ' + Math.round(b.width) + 'x' + Math.round(b.height) + ' +m' + m + ')');
      try { await pg.screenshot({ path: path.join(SHOTS, NAME + '-' + label + '.png'), clip }); }
      catch (e) { console.log('  §SHOTCLIP ' + label + ' FALLBACK=full (screenshot threw: ' + String(e && e.message).slice(0, 80) + ')'); await this.shot(label); }
    },
    async shotPts(label, pts, margin) {   // clip around a set of known client-space [x,y] points (e.g. a sketch profile)
      const m = margin == null ? 120 : margin;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const [x, y] of pts) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
      const clip = this._clampClip({ x: minX - m, y: minY - m, width: (maxX - minX) + m * 2, height: (maxY - minY) + m * 2 });
      console.log('  §SHOTCLIP ' + label + ' clip=' + JSON.stringify(clip) + ' (pts=' + pts.length + ' +m' + m + ')');
      try { await pg.screenshot({ path: path.join(SHOTS, NAME + '-' + label + '.png'), clip }); }
      catch (e) { console.log('  §SHOTCLIP ' + label + ' FALLBACK=full (screenshot threw: ' + String(e && e.message).slice(0, 80) + ')'); await this.shot(label); }
    },
    // opts.prefer='wall': §F2-FRAMING — guide frames captioned "the wall" used to get the BIGGEST element
    // (always a floor/roof slab; vol-desc order). Prefer wall-like candidates (tall, thin, room-scale) and
    // require the click to have selected THAT candidate (the old code returned whatever got selected).
    async pick(opts) {
      opts = opts || {};
      const wallish = c => c.sz && c.sz[2] >= 1.2 && Math.min(c.sz[0], c.sz[1]) <= 0.6 && Math.max(c.sz[0], c.sz[1]) >= 1.0 && Math.max(c.sz[0], c.sz[1]) <= 8;
      // opts.cuttable (W-E2E-CUT / W-E2E-SEL-TINT-REFOLD subject guard, 2026-07-30): keep only candidates the
      // PRODUCTION cut gate itself accepts — a rotated/non-box/non-layered ARC insert is HONESTLY refused by
      // bCut (Bonsai.canCut returns false), so a cut witness that picks one measures the refusal path, not
      // the cut. Eligibility is asked OF the production gate (reused, not re-implemented); a non-GEOM_INSERT
      // solid is worker-cuttable natively. §LAYER-SOLID-SEED (CUT_GATE_CSG_SPEC.md §THE CALL): canCut() now
      // also accepts a real authored multi-layer wall (not just a plain box) — was Bonsai._insertCutBox
      // directly, widened to canCut() so this witness can reach the SAME real-wall population the fix adds.
      const filterCuttable = async (list) => {
        if (!opts.cuttable) return list;
        const ok = await pg.evaluate(fids => {
          const ops = window.Bonsai.oplog._geomOps(); const byId = new Map(ops.map(o => [o.id, o]));
          const out = {};
          fids.forEach(f => { const op = byId.get(f); if (!op) { out[f] = false; return; } let c = false; try { c = window.Bonsai.canCut(op); } catch (e) { } out[f] = !!c; });
          return out;
        }, list.map(c => c.fid));
        return list.filter(c => ok[c.fid]);
      };
      // opts.axisSafe (2026-08-07, guide-recapture card, W-E2E-MOVE finding): a Move/Scale gizmo's per-axis
      // handle is LOCAL to the insert (§F2-FRAMING precedent in witness_e2e_scale.js: "the scaleX cube sits
      // on the insert's LOCAL x"). The size-only `wallish` heuristic can't tell a real wall from a genuinely
      // TILTED insert with the same world-AABB proportions — found live: fid=69 in Duplex is an IfcWindow
      // with placement.rotY=90° (a real pitch, not a wall) that "wallish" happily matched, and a world-+X
      // drag on it produced a 1.2m world-Z shift the op-log never recorded (local-X ≠ world-X once rotY≠0).
      // Filter to inserts whose OWN placement has near-zero rotX/rotY — world axes == local axes, so a
      // world-X drag and the op's dx/dy/dz mean the same thing (the assumption every axis-drag witness makes).
      const filterAxisSafe = async (list) => {
        if (!opts.axisSafe) return list;
        const ok = await pg.evaluate(fids => {
          const ops = window.Bonsai.oplog._geomOps(); const byId = new Map(ops.map(o => [o.id, o]));
          const out = {};
          fids.forEach(f => { const op = byId.get(f); if (!op) { out[f] = false; return; }
            if (op.op_type !== 'GEOM_INSERT') { out[f] = true; return; }
            const pl = op.parameters && op.parameters.placement;
            out[f] = !pl || (Math.abs(pl.rotX || 0) < 1e-6 && Math.abs(pl.rotY || 0) < 1e-6); });
          return out;
        }, list.map(c => c.fid));
        return list.filter(c => ok[c.fid]);
      };
      let cands = await filterAxisSafe(await filterCuttable(await pg.evaluate(() => window.__e2e.candidates())));
      // opts.maxVol (2026-08-07, W-E2E-MOVE finding): headless-swiftshader crashed reproducibly (3/3 runs,
      // "Target closed") capturing a close-up right after dragging Duplex's single BIGGEST panel (fid=112,
      // vol=11.38 — an 8.8m exterior wall with 2 hosted fillings; re-fold retessellates the whole span). Not
      // chased further (a real GPU-driver/software-rasterizer resource limit, not app logic — out of a
      // guide-screenshot lane's scope) — cap candidate volume so witnesses needing a legible single-element
      // close-up don't land on the pathological largest mesh in the building.
      if (opts.maxVol != null) cands = cands.filter(c => c.vol <= opts.maxVol);
      if (opts.prefer === 'wall') {
        cands = cands.filter(wallish).concat(cands.filter(c => !wallish(c)));
      }
      // §ZOOM-SEL: every selection now auto-flies the camera (modeller.html zoomToSelection). A real user
      // acts on the SETTLED frame, so pick() waits out the fly (window.__flyLive oracle) before returning —
      // otherwise every coordinate a witness computes right after pick() is stale mid-flight. On a wrong-fid
      // hit the fly also moved the camera, so the remaining precomputed candidate coords are stale too:
      // refetch them and restart the scan.
      for (let attempt = 0; attempt < 2; attempt++) {
        for (const c of cands) {
          // Anti-flake: click a raycast-VERIFIED point on the candidate itself (see __e2e.clickPointFor),
          // not its bbox centre — a centre occluded by an upper storey made pick() return null run-to-run.
          const pt = await pg.evaluate(f => window.__e2e.clickPointFor(f), c.fid);
          if (!pt && opts.prefer) continue;   // candidate genuinely not visible from this camera → next
          const cx = pt ? pt[0] : c.sx, cy = pt ? pt[1] : c.sy;
          await pg.mouse.move(cx, cy); await sleep(40); await pg.mouse.click(cx, cy); await sleep(120);
          const sel = await pg.evaluate(() => Array.from(window.Bonsai._selSet || []));
          if (sel.length === 1 && (!opts.prefer || sel[0] === c.fid)) { await this.flySettle(); return { fid: sel[0], centre: await this.centre(sel[0]) }; }
          if (sel.length) {
            // selected the WRONG element (occluder in front of the candidate's projected centre) → the camera
            // flew to it, so every remaining candidate's precomputed coords are stale. Restore the EXACT frame
            // they were computed from (deselect = no fly on empty, then re-Fit = deterministic whole-model
            // frame, same as t.open's) and keep marching the list.
            await this.flySettle();
            await pg.evaluate(() => window.Bonsai.select(null));
            const fit = await pg.$('#b-fit'); if (fit) { await fit.click(); await sleep(600); }
          }
        }
        cands = await filterAxisSafe(await filterCuttable(await pg.evaluate(() => window.__e2e.candidates())));
        if (opts.maxVol != null) cands = cands.filter(c => c.vol <= opts.maxVol);
        if (opts.prefer === 'wall') cands = cands.filter(wallish).concat(cands.filter(c => !wallish(c)));
      }
      return null;
    },
    // §ZOOM-SEL: wait for an in-flight zoom-to-selection camera fly (plus OrbitControls damping tail) to
    // finish — headless-swiftshader rAF runs ~14fps so the 25-frame fly takes ~2s wall-clock.
    // §NET-AUDIT RACE (2026-09-26): under CPU load swiftshader rAF drops far enough that the fly outlives maxMs; the
    // old loop then returned SILENTLY with the fly still live, and it overwrote the witness's camera a few frames
    // later (measured: W-E2E-SCALE, 3 runs in parallel, camera ended on the fly's own dist=4.92 endpoint and the
    // drag press landed off-viewport at (1251,866) of 1200x850). On timeout, yield the fly exactly as a user's grab
    // does (OrbitControls 'start' → modeller.html §FLY-YIELD) so the camera stops where it is, and say so.
    async flySettle(maxMs) {
      const t0 = Date.now(); maxMs = maxMs || 15000;
      while (Date.now() - t0 < maxMs && await pg.evaluate(() => !!window.__flyLive)) await sleep(120);
      if (await pg.evaluate(() => !!window.__flyLive)) {
        await pg.evaluate(() => window.A.controls.dispatchEvent({ type: 'start' }));
        const t1 = Date.now(); while (Date.now() - t1 < 30000 && await pg.evaluate(() => !!window.__flyLive)) await sleep(120);
        console.log('  §E2E-FLYSETTLE timeout=' + maxMs + 'ms → yielded (user-grab path); stopped=' + !(await pg.evaluate(() => !!window.__flyLive)) + ' after ' + (Date.now() - t1) + 'ms');
      }
      await sleep(300);
    },
    clickSel(sel) { return pg.click(sel); },
    /** The Opening button on the selected element: a wall opens its four boxes (SPEC_REVIT_LENS.md §10.3), Enter cuts what they propose, the middle; what is no wall is cut at the press. */
    async cutOpening() { const n = slog.length; await pg.click('#b-cut'); for (let i = 0; i < 150 && !slog.slice(n).some(l => /^§OPENING open |op=GEOM_CUT/.test(l)); i++) await sleep(100); if (slog.slice(n).some(l => /^§OPENING open /.test(l))) await pg.keyboard.press('Enter'); },
    async drag(down, up, steps) { await pg.mouse.move(down[0], down[1]); await sleep(40); await pg.mouse.down(); await sleep(40); await pg.mouse.move((down[0] + up[0]) / 2, (down[1] + up[1]) / 2, { steps: Math.max(2, (steps || 6) >> 1) }); await sleep(30); await pg.mouse.move(up[0], up[1], { steps: steps || 6 }); await sleep(60); await pg.mouse.up(); await sleep(450); },
    oplog() { return pg.evaluate(() => ({ len: window.Bonsai.oplog.length, cur: window.Bonsai.oplog.cursor })); },
    lastOp() { return pg.evaluate(() => { const ops = window.Bonsai.oplog._geomOps(); const o = ops[ops.length - 1] || null; return o ? { op_type: o.op_type, parameters: o.parameters, id: o.id } : null; }); },
    census(predSrc) { return pg.evaluate(src => { const f = eval('(' + src + ')'); const g = window.Bonsai.group(); const root = g.children.find(o => o.userData && o.userData.dwRoot); const all = g.children.concat(root ? root.children : []); let n = 0, inst = 0; for (const o of all) { if (f(o.userData || {}, o)) { n++; inst += (o.isInstancedMesh ? (o.count || 0) : 1); } } return { n, inst }; }, predSrc.toString()); },
    verifyChain() { return pg.evaluate(async () => { try { const db = await window.Bonsai.oplog._ensureDb(); const v = await window.KernelOps.verifyChain(db); return !!v.ok; } catch (e) { return 'ERR:' + e.message; } }); },
    // foldSettled(mark, ms): wait on the CONDITION "a `§BONSAI chain` fold line arrived after slog index `mark` AND the kernel has no job
    // in flight" — never a fixed sleep (SPEC_DAGEVU_SLIDE.md §7, 2026-12-11: a Duplex re-fold re-seeds 18 layered walls with 36 authored
    // cuts, ~1-5 s under swiftshader, so the old fixed sleeps read the pre-edit mesh). Returns {ok, waitedMs, line}.
    async foldSettled(mark, ms) {
      const t0 = Date.now(), lim = ms || 180000;
      while (Date.now() - t0 < lim) {
        const ls = slog.slice(mark).filter(l => /^§BONSAI chain ops=/.test(l));
        if (ls.length && await pg.evaluate(() => !!(window.Bonsai && window.Bonsai._pending && window.Bonsai._pending.size === 0))) return { ok: true, waitedMs: Date.now() - t0, line: ls[ls.length - 1] };
        await sleep(250);
      }
      return { ok: false, waitedMs: Date.now() - t0, line: null };
    },
    undoToCursor(c) { return pg.evaluate(cur => { const s = document.getElementById('hist-slider'); s.value = cur; s.dispatchEvent(new Event('input', { bubbles: true })); }, c).then(() => sleep(700)); },
  };

  // §COMMIT-TAIL additive (SPEC_INCREMENTAL_FOLD.md §8 — Witness: W-COMMIT-TAIL): opts.preload = a page function run before any page script
  // (puppeteer evaluateOnNewDocument), so a witness can instrument listeners the page registers at load. Absent = byte-unchanged behaviour.
  if (opts.preload) await pg.evaluateOnNewDocument(opts.preload);
  // the page as it is for a person who has already met the "Keep it on this computer" line (first_step.js offers it once, after the first own change, where a sw.js is built): W-FIRST-STEP judges that line, elsewhere it only takes a click meant for the drawing
  if (!opts.keepOffer) await pg.evaluateOnNewDocument(() => { try { localStorage.setItem('mod_keep_offered', '1'); } catch (e) { /* no storage: no line either */ } });
  console.log('═══ ' + NAME + ' — real-user, maths-asserted (headless swiftshader) ═══');
  // §GUIDE-POC additive: opts.url / env E2E_URL points the SAME rig at a deployed page (the live site) instead of the local server.
  await pg.goto(opts.url || process.env.E2E_URL || `http://localhost:${port}/modeller/modeller.html`, { waitUntil: 'load', timeout: 60000 });
  await pg.waitForFunction('window.__sceneReady===true && !!window.THREE && !!window.A && !!window.Bonsai', { timeout: 30000 }).catch(() => {});

  let fatal = null;
  try { await body(t); } catch (e) { fatal = String(e && e.message) + ' | ' + ((e.stack || '').split('\n')[1] || ''); }
  t.assert('NO-ERROR (no pageerror / no fatal)', errs.length === 0 && !fatal, (fatal || '') + ' ' + errs.slice(0, 2).join(' | '));
  { const keys = {}, first = {}; for (const l of flog) { const k = l.replace(/[0-9.]+/g, '#').slice(0, 90); keys[k] = (keys[k] || 0) + 1; if (!first[k]) first[k] = l; }
    const all = Object.entries(keys).sort((a, b) => b[1] - a[1]), top = all.slice(0, 8);
    console.log('§NET-FAILLOG ' + NAME + ' n=' + flog.length + ' kinds=' + all.length);
    for (const [k, c] of top) console.log('§NET-FAILLOG-KIND ' + NAME + ' x' + c + ' ' + first[k].slice(0, 220)); }

  await br.close(); server.close();
  console.log(NAME + ': ' + pass + ' PASS / ' + fail + ' FAIL');
  // §MULTIRUN (MODELLER_MASTER.md row 24, 2026-09-15): this process.exit() is why `smoke_arc_only.js`
  // silently ran ONE of its two buildings for months and still exited 0 — the first `await runE2E(...)`
  // never returns, so every later iteration is unreachable and nothing reports the omission. The exit is
  // KEPT as the default because every other witness is a single run and CI reads its exit code. A caller
  // that runs more than one must pass `opts.noExit` and own the exit itself (see smoke_arc_only.js):
  // runE2E then RESOLVES with {name, pass, fail} instead. Single-run callers are byte-unchanged.
  if (opts.noExit) return { name: NAME, pass: pass, fail: fail };
  // the one verdict line of a single-run witness, for `code-facts run` and the change gate (JASAD Y1, Y3): without it the gate reads NO-VERDICT. No assert made = nothing judged = INCONCLUSIVE, never PASS.
  console.log('§WITNESS_E2E ' + NAME + ' pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE'));
  process.exit(fail ? 1 : 0);
}

module.exports = { runE2E, serve };
