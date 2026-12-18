#!/usr/bin/env node
// W-IMPORT-SPACES-LIVE (prompts/IMPORT_KEEPS_IFCSPACE.md, §ROOM-OUTLINE 2026-12-18). Issue: a real page import records the file's rooms; since the owner's REAL ROOMS WIN (2026-12-18) the Viewer shows them\n//   as real rooms (outlines drawn), and the Find panel injection does not compile over them. On a clean main tree (ROOT=) the first check FAILS: there the Viewer ignored the record.
// Software rendering only (SwiftShader), no GPU. Drives the landing pipeline (handleImportFile), then opens the Viewer it would open.
// Usage: IFC=<file.ifc> ROOT=<repo tree> node witness_import_keeps_spaces_live.js
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || path.join(__dirname, '..', '..'), IFC = process.env.IFC;
if (!IFC) { console.log('§WL VERDICT INCONCLUSIVE no IFC named'); process.exit(2); }
const pup = require(path.join(process.env.NODE_MODULES || '/home/red1/bim-compiler/node_modules', 'puppeteer'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.db': 'application/octet-stream', '.sql': 'text/plain', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
let pass = 0, fail = 0; const W = (o, n, d) => { console.log(`§WL ${o ? 'PASS' : 'FAIL'} ${n}${d ? ' — ' + d : ''}`); o ? pass++ : fail++; };
(async () => {
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const br = await pup.launch({ headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--disable-gpu-compositing'] });
  const pg = await br.newPage(); const logs = [];
  pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('PAGEERROR ' + e));
  await pg.evaluateOnNewDocument(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return { focus() {} }; }; });
  await pg.goto(`http://localhost:${port}/index.html?home=1`, { waitUntil: 'load', timeout: 60000 });
  await pg.evaluate(() => window.openHub && window.openHub());
  await pg.waitForFunction(() => typeof window.handleImportFile === 'function', { timeout: 15000 });
  const b64 = fs.readFileSync(IFC).toString('base64');
  if (process.env.IFC2) {   // federated drop: two files, one DB
    const b2 = fs.readFileSync(process.env.IFC2).toString('base64');
    await pg.evaluate(async (a, an, c, cn) => { const mk = (x, n) => { const bin = atob(x), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new File([u], n); }; await window.importMultiIFC([mk(a, an), mk(c, cn)]); }, b64, path.basename(IFC), b2, path.basename(process.env.IFC2));
  } else
  await pg.evaluate(async (b, name) => { const bin = atob(b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); await window.handleImportFile(new File([u], name)); }, b64, path.basename(IFC));
  await pg.waitForFunction(() => window.__opened.some(u => /viewer\.html/.test(u)), { timeout: 90000 }).catch(() => {});
  logs.filter(l => /§IMPORT|PAGEERROR|Failed/.test(l)).slice(-12).forEach(l => console.log('  ' + l.slice(0, 220)));
  const url = (await pg.evaluate(() => window.__opened)).find(u => /viewer\.html/.test(u));
  W(!!url, 'landing import finished and opened the Viewer', url || 'no viewer url');
  if (!process.env.BASELINE) W(logs.some(l => /§IMPORT_SPACES_DB spaces=[1-9]/.test(l)), 'builder recorded the rooms in a real page');
  if (url) {
    const vp = await br.newPage(); const vl = [];
    vp.on('console', m => vl.push(m.text())); vp.on('pageerror', e => vl.push('PAGEERROR ' + e));
    await vp.goto(new URL(url, `http://localhost:${port}/`).href, { waitUntil: 'load', timeout: 90000 });
    await vp.waitForFunction(() => window.APP && window.APP.db, { timeout: 120000 }).catch(() => {});
    await vp.waitForFunction(() => window.APP && window.APP.streaming === false, { timeout: 120000 }).catch(() => {});
    await new Promise(z => setTimeout(z, 3000));
    // §ROOM-OUTLINE (2026-12-18, owner: REAL ROOMS WIN): the load makes the file's rooms real rooms (§ROOM_RECORD), so the needle has nothing to
    // compile over and stays off; the Room lens draws the real rooms, each non-rectangular one as its outline (the draw count, read from the meshes).
    const opened = await vp.evaluate(() => { try { window.APP.openFindPanel(); return true; } catch (e) { return String(e); } });
    await new Promise(z => setTimeout(z, 1500));
    const needle = await vp.evaluate(() => !!document.getElementById('find-needle-btn'));
    await vp.evaluate(() => { const A = window.APP; if (A._setTreeMode) A._setTreeMode('room'); }).catch(() => {});
    for (let i = 0; i < 30 && !vl.some(l => /§ROOM_LENS mode=shell/.test(l)); i++) await new Promise(z => setTimeout(z, 500));
    const lm = (vl.filter(l => /§ROOM_LENS mode=shell/.test(l)).pop() || '').match(/rooms=(\d+) shells=(\d+) outlineShells=(\d+)/);
    const lens = lm ? { rooms: +lm[1], shells: +lm[2], outlineShells: +lm[3] } : null;   // the lens's own draw count (nf_room.js §ROOM_LENS)
    const r = await vp.evaluate(() => { const A = window.APP; if (!A || !A.db) return null; const v = (s) => { try { const x = A.db.exec(s); return x.length ? x[0].values : []; } catch (e) { return []; } };
      const c = (s) => { const x = v(s); return x.length ? x[0][0] : null; };
      return { spaces: c("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcSpace' AND guid NOT LIKE 'RM\\_%' ESCAPE '\\'"), compiled: c("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcSpace' AND guid LIKE 'RM\\_%' ESCAPE '\\'"), recorded: c('SELECT COUNT(*) FROM ifc_spaces'),
        outlined: c('SELECT COUNT(*) FROM ifc_spaces WHERE outline_json IS NOT NULL'), el: c('SELECT COUNT(*) FROM elements_meta') }; }).catch(e => ({ err: String(e) }));
    console.log('  §WL_FIND opened=' + opened + ' needleShown=' + needle + ' lens=' + JSON.stringify(lens));
    console.log('  §WL_STATE ' + JSON.stringify(r));
    vl.filter(l => /§ROOM_RECORD|§NEEDLE|§ROOM_LENS |§LENS_PROBE/.test(l)).slice(0, 8).forEach(l => console.log('    ' + l.replace(/\s+/g, ' ').slice(0, 220)));
    for (let i = 0; i < 30 && !vl.some(l => /§NEEDLE_GAP_FILL/.test(l)); i++) await new Promise(z => setTimeout(z, 500));
    const gm = (vl.find(l => /§NEEDLE_GAP_FILL /.test(l)) || '').match(/compiled=(\d+) droppedOverReal=(\d+) keptInGaps=(\d+)/);
    const r2 = await vp.evaluate(() => { const x = window.APP.db.exec("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcSpace' AND guid LIKE 'RM\\_%' ESCAPE '\\'"); return x.length ? x[0].values[0][0] : null; }).catch(() => null);
    W(vl.some(l => /§ROOM_RECORD real=[1-9]/.test(l)) && r && r.recorded > 0 && r.spaces === r.recorded, 'the Viewer holds the file\'s rooms as real rooms', r ? 'real ' + r.spaces + ' of ' + r.recorded + ' recorded' : 'no state');
    W(!!gm && +gm[1] === +gm[2] + +gm[3], 'the room walker only fills gaps: every compiled room over a real room is dropped, the rest stay marked RM_', gm ? 'compiled ' + gm[1] + ', dropped over real ' + gm[2] + ', kept in gaps ' + gm[3] + ', RM_ rows now ' + r2 : 'no §NEEDLE_GAP_FILL line');
    W(!needle, 'the room-injection needle stays off: the file states its rooms', 'needle shown=' + needle);
    W(lens && lens.rooms > 0 && lens.outlineShells > 0 && lens.outlineShells <= (r ? r.outlined : 0), 'the Room lens draws every real room, the outlined ones from their outline (draw count)', JSON.stringify(lens));
    const errs = vl.filter(l => /^PAGEERROR/.test(l)); W(errs.length === 0, 'no page errors in the Viewer', errs.slice(0, 3).join(' | ').slice(0, 300));
    vl.filter(l => /§LENS_PROBE|§NEEDLE|§ROOM_/.test(l)).slice(0, 6).forEach(l => console.log('  ' + l.slice(0, 200)));
  }
  await br.close(); srv.close();
  console.log(`§WL VERDICT ${fail ? 'FAIL' : 'PASS'} ${pass} of ${pass + fail}`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('§WL VERDICT FAIL ' + e); process.exit(1); });
