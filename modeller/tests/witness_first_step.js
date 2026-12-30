#!/usr/bin/env node
// PROVES: modeller/first_step.js the first step of a newcomer, modeller/index.html the short address, modeller/sw.src.js the whole set kept for a chosen device
/**
 * # ⚠ DO NOT REMOVE — W-FIRST-STEP (prompts/SPEC_FIRST_STEP.md §4). Read the log after every run.
 * ISSUE: a newcomer was stuck at the very first step: the short address was a 404, the page an empty dark grid, and nothing told how to keep it (owner 2026-12-30).
 * Real browsers over this script's own static server, one browser profile a scenario, two at a time. Claims F1 to F7: SPEC §4. Numbers and page state only.
 * NEEDS modeller/sw.js written (node scripts/gen_manifest.js --sw). RED control: ROOT=<main checkout> must FAIL F1. ONLY=house,empty,file,own,keep narrows it.
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), ROOT = path.resolve(process.env.ROOT || path.join(__dirname, '..', '..')), T = '§FIRST-STEP-W ', J = JSON.stringify;
const puppeteer = require(require.resolve('puppeteer', { paths: [process.cwd(), path.join(os.homedir(), 'bim-compiler')] }));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.sql': 'text/plain' };
let pass = 0, fail = 0, inc = 0; const chk = (n, c, e) => { if (c === null) inc++; else if (c) pass++; else fail++; console.log(T + (c === null ? 'INCONCLUSIVE ' : c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); return !!c; }, sleep = ms => new Promise(r => setTimeout(r, ms));
async function site() {   // one server a scenario: it can go down alone
  const socks = new Set(), s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(ROOT, u); fs.readFile(f, (e, b) => { if (e || !f.startsWith(ROOT)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(b); }); });
  s.on('connection', k => { socks.add(k); k.on('close', () => socks.delete(k)); }); await new Promise(z => s.listen(0, '127.0.0.1', z)); return { url: 'http://localhost:' + s.address().port + '/modeller/', down: () => new Promise(z => { s.close(z); socks.forEach(k => k.destroy()); }) };
}
async function visitor(url, dir, cut) {
  const b = await puppeteer.launch({ headless: 'new', userDataDir: dir, protocolTimeout: 240000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'].concat(cut ? ['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=<-loopback>'] : []) }), p = await b.newPage(); await p.setViewport({ width: 1280, height: 860 });
  const v = { b, p, log: [], errs: [], bytes: 0, status: 0 }; p.on('console', m => v.log.push(m.text())); p.on('pageerror', e => v.errs.push(String(e).slice(0, 160))); const c = await p.createCDPSession(); await c.send('Network.enable'); c.on('Network.loadingFinished', e => { v.bytes += e.encodedDataLength; });
  v.go = async () => { const t0 = Date.now(), r = await p.goto(url, { waitUntil: 'load', timeout: 90000 }).catch(e => { v.errs.push(e.message); return null; }); v.status = r ? r.status() : 0; if (v.status >= 400) return false; await p.waitForFunction('window.__sceneReady === true && window.__restoreDone === true', { timeout: 60000 }).catch(() => {}); return t0; };
  v.until = (f, ms, ...a) => p.waitForFunction(f, { timeout: ms || 40000, polling: 100 }, ...a).then(() => true, () => false);
  v.state = () => p.evaluate(() => ({ parts: window.Bonsai.group() ? window.Bonsai.group().children.filter(m => m.isMesh).length : 0, name: window.__dwName || null, walls: window.Bonsai.oplog._geomOps().filter(o => o.op_type === 'GEOM_WALL').length, card: !!document.getElementById('first-step'), line: !!document.getElementById('keep-line') }));
  // where the house is on the screen (its box's corners, projected) and how much of it the card hides
  v.view = () => p.evaluate(() => { const g = window.Bonsai.group(), B = new window.THREE.Box3().setFromObject(g), c = window.A.camera, w = innerWidth, h = innerHeight, x = [], y = []; for (let k = 0; k < 8; k++) { const q = new window.THREE.Vector3(k & 1 ? B.max.x : B.min.x, k & 2 ? B.max.y : B.min.y, k & 4 ? B.max.z : B.min.z).project(c); if (q.z > 1 || q.z < -1) return { out: true }; x.push((q.x + 1) / 2 * w); y.push((1 - q.y) / 2 * h); }
    const r = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)].map(Math.round), e = document.getElementById('first-step'), k = e && e.getBoundingClientRect(), ov = k ? Math.max(0, Math.min(r[2], k.right) - Math.max(r[0], k.left)) * Math.max(0, Math.min(r[3], k.bottom) - Math.max(r[1], k.top)) : 0;
    return { out: r[0] < 0 || r[1] < 0 || r[2] > w || r[3] > h, box: r, tall: +((r[3] - r[1]) / h).toFixed(2), hidden: +(ov / ((r[2] - r[0]) * (r[3] - r[1]))).toFixed(2) }; });
  v.seen = ms => v.until(() => { const g = window.Bonsai && window.Bonsai.group && window.Bonsai.group(); if (!g || g.children.length < 150) return false; const B = new window.THREE.Box3().setFromObject(g); for (let k = 0; k < 8; k++) { const q = new window.THREE.Vector3(k & 1 ? B.max.x : B.min.x, k & 2 ? B.max.y : B.min.y, k & 4 ? B.max.z : B.min.z).project(window.A.camera); if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || q.z > 1) return false; } return true; }, ms);
  v.house = () => v.until(() => window.__dwName === 'Duplex' && window.Bonsai.group().children.filter(m => m.isMesh).length > 150, 60000);
  v.go1 = id => p.click('#first-step [data-go=' + id + ']');
  v.wall = async (x, y) => { await p.evaluate(async () => { if (window.__arcSeedReady) await window.__arcSeedReady; }); const ok = await p.evaluate(async (x, y) => { await window.Bonsai.wallGeom(); const r = await window.Bonsai.oplog.commitGesture([{ op_type: 'GEOM_WALL', params: { axis: { line: [[x, y], [x + 4, y]] }, thickness: 0.2, height: 3, base: { z: 0 }, ifc_class: 'IfcWall' } }]); return !!window.Bonsai.meshFor(r.ids[0]); }, x, y); await sleep(1200); return ok; };
  return v;
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wfirst-')), S = {
  async house() {
    const s = await site(), D = tmp(); let v = await visitor(s.url, D); const t0 = await v.go(); if (!chk('F1a the short address answers', !!t0, 'status=' + v.status)) { await v.b.close(); await s.down(); return; }
    const early = await v.until(() => document.querySelectorAll('#first-step [data-go]').length === 3, 20000), tc = Date.now() - t0, up = await v.house(), ms = Date.now() - t0, seen = await v.seen(3000), sms = Date.now() - t0, q = await v.view(), a = await v.state();
    chk('F1b no click: the house stands, the card has its three choices', early && up && a.card && a.walls === 0, J(a) + ' card_ms=' + tc + ' house_ms=' + ms + ' MB=' + (v.bytes / 1e6).toFixed(1) + ' (this server does not compress)');
    chk('F1c the WHOLE house is in view within 3 s of its being drawn, a fair size, and not behind the card', seen && !q.out && q.tall > 0.25 && q.hidden < 0.1, 'in view=' + seen + ' ' + J(q) + ' seen_ms=' + sms);
    await v.p.setViewport({ width: 390, height: 760 }); await sleep(700); const ph = await v.p.evaluate(() => { const c = document.getElementById('first-step').getBoundingClientRect(); return c.left >= 0 && c.top >= 0 && c.right <= innerWidth && c.bottom <= innerHeight; }); chk('F1d on a phone the card fits the screen', ph, 'fits=' + ph); await v.p.setViewport({ width: 1280, height: 860 }); await sleep(400);
    await v.go1('house'); const b = await v.state(), w = await v.wall(30, 0), line = await v.until(() => !!document.getElementById('keep-line'), 15000);
    chk('F2a "Change this house": the card goes; the first own change brings the quiet line, not before it', !b.card && !b.line && b.parts >= a.parts && w && line, 'before=' + J(b) + ' line after=' + line);
    await v.p.click('#m-help').catch(() => v.p.evaluate(() => document.getElementById('m-help').click())); await sleep(600); const rows = await v.p.evaluate(() => { const r = [...document.querySelectorAll('#cmd-list .cmd-row')].filter(e => /^(Start again: the three choices|Keep it on this computer)$/.test(e.textContent.trim())); if (r[0]) r[0].click(); return r.length; }), back = await v.until(() => !!document.querySelector('#first-step [data-close]'), 8000);
    chk('F7 Help has the two rows; "Start again" brings the card back, with a way to close it', rows === 2 && back, 'rows=' + rows + ' card=' + back);
    await v.go(); const again = await v.house(), c = await v.state(); chk('F2b the short address again: the house with the change, no card, no second line', again && c.walls === 1 && !c.card && !c.line, J(c)); chk('F2c no page error', !v.errs.length, J(v.errs.slice(0, 3)));
    await v.b.close(); await s.down(); fs.rmSync(D, { recursive: true, force: true });
  },
  async empty() {
    const s = await site(), D = tmp(), v = await visitor(s.url, D); if (!await v.go()) { chk('F3 empty page', false, 'status=' + v.status); await v.b.close(); await s.down(); return; }
    await v.until(() => !!document.getElementById('first-step')); await Promise.all([v.p.waitForNavigation({ timeout: 60000 }), v.go1('empty')]); await v.p.waitForFunction('window.__sceneReady === true && window.__restoreDone === true', { timeout: 60000 }); await sleep(1500); const a = await v.state(), w = await v.wall(0, 0);
    chk('F3a "Start from an empty page": nothing on it, no card', a.parts === 0 && !a.name && !a.card, J(a)); await v.go(); await sleep(4000); const b = await v.state();
    chk('F3b the short address again: that wall, no house, no card', w && b.walls === 1 && b.parts === 1 && !b.name && !b.card, J(b)); await v.b.close(); await s.down(); fs.rmSync(D, { recursive: true, force: true });
  },
  async file() {
    const s = await site(), D = tmp(), v = await visitor(s.url, D); if (!await v.go()) { chk('F4 own file', false, 'status=' + v.status); await v.b.close(); await s.down(); return; }
    await v.house(); let [ch] = await Promise.all([v.p.waitForFileChooser({ timeout: 20000 }), v.go1('file')]); await ch.cancel(); await sleep(500); const a = await v.state();
    [ch] = await Promise.all([v.p.waitForFileChooser({ timeout: 20000 }), v.go1('file')]); await ch.accept([path.join(ROOT, 'IFC', 'SampleHouse_ARC.ifc')]); const up = await v.until(() => /SampleHouse/.test(window.__dwName || '') && window.Bonsai.group().children.filter(m => m.isMesh).length > 10, 90000), b = await v.state();
    chk('F4 "Open my own file": cancelled, the card stays; a file picked, it stands and the card is gone', a.card && up && !b.card, 'cancelled=' + J(a) + ' picked=' + J(b)); await v.b.close(); await s.down(); fs.rmSync(D, { recursive: true, force: true });
  },
  async own() {   // someone who drew here before the card existed: no choice stored
    const s = await site(), D = tmp(), v = await visitor(s.url + 'modeller.html', D); await v.go(); const w = await v.wall(0, 0); await v.b.close(); const v2 = await visitor(s.url, D), ok = await v2.go(); await sleep(4000); const a = ok ? await v2.state() : {};
    chk('F5 an own drawing and no choice made: the drawing, no house over it, no card', w && a.walls === 1 && a.parts === 1 && !a.name && !a.card, J(a) + ' status=' + v2.status); await v2.b.close(); await s.down(); fs.rmSync(D, { recursive: true, force: true });
  },
  async keep() {
    const s = await site(), D = tmp(); let v = await visitor(s.url, D); if (!await v.go()) { chk('F6 keep', false, 'status=' + v.status); await v.b.close(); await s.down(); return; }
    await v.house(); await v.go1('house'); await v.p.evaluate(async () => { await navigator.serviceWorker.ready; }); await v.wall(30, 0); if (!await v.until(() => !!document.querySelector('#keep-line [data-keep]'), 20000)) { chk('F6a the quiet line', false, 'absent'); await v.b.close(); await s.down(); return; }
    const b0 = v.bytes, t0 = Date.now(); await v.p.click('#keep-line [data-keep]'); await v.until(() => !!document.querySelector('#keep-card [data-go=offline]')); await v.p.click('#keep-card [data-go=offline]'); const said = await v.until(() => /ready offline/i.test((document.getElementById('pwa-status') || {}).textContent || ''), 200000), txt = await v.p.evaluate(() => (document.getElementById('pwa-status') || {}).textContent || '');
    const held = await v.p.evaluate(async () => { const e = await navigator.storage.estimate(); return Math.round(e.usage / 1e6); }); chk('F6a "Keep it for use without the network": every file checked', said && /^Ready offline: /.test(txt), txt.slice(0, 200) + ' seconds=' + Math.round((Date.now() - t0) / 1000) + ' on the device MB=' + held);
    await v.b.close(); await s.down(); v = await visitor(s.url, D, true); const ok = await v.go(), up = ok && await v.house(), c = ok ? await v.state() : {}; await sleep(2500); chk('F6b the server down, the browser restarted: the short address opens the house with the change', up && c.walls === 1 && !c.card, J(c) + ' errors=' + J(v.errs.slice(0, 2)));
    await v.b.close(); fs.rmSync(D, { recursive: true, force: true });
  }
};
(async () => {
  if (!fs.existsSync(path.join(ROOT, 'modeller', 'sw.js'))) { console.log(T + 'verdict=INCONCLUSIVE (no modeller/sw.js: node scripts/gen_manifest.js --sw)'); process.exit(2); }
  const Q = (process.env.ONLY || 'house,keep,file,empty,own').split(','); await Promise.all([0, 1].map(async () => { while (Q.length) { const k = Q.shift(); await S[k]().catch(e => chk(k + ' RUN', false, String(e && e.message).slice(0, 300))); } }));
  const r = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' root=' + ROOT + ' verdict=' + r); process.exit(fail ? 1 : r === 'PASS' ? 0 : 2);
})();
