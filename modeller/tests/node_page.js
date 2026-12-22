// # ⚠ DO NOT REMOVE — node_page.js: the Modeller page WITHOUT a browser, for node witnesses. Read the log of every witness that uses it after each run.
// It loads the REAL shipped scripts (kernel_ops, bonsai_oplog, bonsai_kernel, bonsai_library, wall / roof / level geometry, designer_*, itemdrag, sdg_cascade …),
// the REAL three.js, the REAL occt worker (bonsai_kernel_worker.js + lib/kernel + cut_move.js, copied byte for byte to a scoped ESM folder: the technique of
// witness_cut_move.mjs) and the REAL relation index (Bonsai.relations, cut out of modeller.html by its own markers, never retyped). Only browser services are
// stood in: script tags, localStorage, Worker's message channel, a scene Group. No geometry and no fold rule is written here.
//   const P = await require('./node_page.js').page({ src: '<modeller dir>' });   src defaults to this checkout (a red control passes another checkout's modeller/)
//   await P.openResident('Duplex')   seeds the resident as the page's Open does (patch → seedArc → signed op-log → fold)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { pathToFileURL } = require('url');

function applyPatch(db, sql) {
  let buf = [], fails = 0;
  sql.split('\n').forEach(ln => { if (!ln.trim().length || /^\s*--/.test(ln)) return; buf.push(ln); if (/;\s*$/.test(ln)) { try { db.run(buf.join('\n')); } catch (e) { fails++; } buf = []; } });
  return fails;
}
async function page(opts) {
  opts = opts || {};
  const MOD = path.resolve(opts.src || path.join(__dirname, '..')), REPO = path.join(MOD, '..');
  const w = global.window = globalThis, store = {}, nodeFetch = global.fetch;
  global.self = globalThis;
  global.location = { href: 'http://localhost/modeller/modeller.html', search: '', origin: 'http://localhost' };
  if (!global.crypto) global.crypto = require('crypto').webcrypto;
  const EV = {}; w.addEventListener = (t, f) => { (EV[t] = EV[t] || []).push(f); }; w.removeEventListener = (t, f) => { EV[t] = (EV[t] || []).filter(x => x !== f); };
  w.dispatchEvent = (e) => { (EV[e.type] || []).forEach(f => f(e)); return true; };
  if (!w.CustomEvent) w.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } };
  global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const fileOf = (u) => { const p = decodeURIComponent(new URL(u, location.href).pathname); return path.join(REPO, p); };
  // a page script, in the global scope as a <script> runs
  const run = (file) => { document.currentScript = { src: 'http://localhost/' + path.relative(REPO, file).split(path.sep).join('/') }; try { let code = fs.readFileSync(file, 'utf8'); if (/web-ifc-api-iife/.test(file)) code = '(function (process) {' + code + '\n;globalThis.WebIFC = WebIFC;})()';   /* a web build: it refuses when it sees node's process */ vm.runInThisContext(code, { filename: file }); } finally { document.currentScript = null; } };
  const lazy = [];
  global.document = { currentScript: null, readyState: 'complete', getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() { }, createElement: t => ({ tag: t, style: {}, setAttribute() { }, appendChild() { } }), body: { appendChild() { } },
    head: { appendChild(s) { if (!s.src) return; const f = fileOf(s.src); setTimeout(() => { try { if (!fs.existsSync(f)) throw new Error('404 ' + f); run(f); lazy.push(path.basename(f)); if (s.onload) s.onload(); } catch (e) { console.error('§NODE-PAGE lazy load failed ' + f + ' ' + e.message); if (s.onerror) s.onerror(e); } }, 0); } } };
  global.fetch = async (u) => { const f = fileOf(u); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, status: 200, headers: { get: () => String(b.length) }, json: async () => JSON.parse(b.toString('utf8')), text: async () => b.toString('utf8'), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true, writable: true });

  // the worker: its own module scope is this process (it reads self.onmessage / self.postMessage); one message at a time, in order, answered with fresh buffers
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'node-page-')); process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* the janitor takes it */ } });
  fs.mkdirSync(path.join(tmp, 'lib', 'kernel'), { recursive: true });
  for (const f of fs.readdirSync(path.join(MOD, 'lib', 'kernel'))) fs.copyFileSync(path.join(MOD, 'lib', 'kernel', f), path.join(tmp, 'lib', 'kernel', f));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  fs.copyFileSync(path.join(MOD, 'bonsai_kernel_worker.js'), path.join(tmp, 'worker.mjs')); fs.copyFileSync(path.join(MOD, 'cut_move.js'), path.join(tmp, 'cut_move.js'));
  let host = null, early = []; self.postMessage = m => { if (host) setImmediate(() => host.onmessage && host.onmessage({ data: m })); else early.push(m); };
  await import(pathToFileURL(path.join(tmp, 'worker.mjs')).href);
  const onmsg = self.onmessage; let chain = Promise.resolve();
  global.Worker = class { constructor() { host = this; early.splice(0).forEach(m => self.postMessage(m)); } postMessage(d) { const c = structuredClone(d); chain = chain.then(() => onmsg({ data: c })); } terminate() { } };

  for (const f of ['three.module.min.js', 'three.core.min.js']) fs.copyFileSync(path.join(MOD, 'lib', f), path.join(tmp, 'lib', f));
  const THREE = await import(pathToFileURL(path.join(tmp, 'lib', 'three.module.min.js')).href);
  w.THREE = THREE; const scene = new THREE.Scene(); w.A = { scene, requestRender() { } };
  const initSqlJs = require(path.join(REPO, 'common', 'lib', 'sql-wasm.js')), wasmBinary = fs.readFileSync(path.join(REPO, 'common', 'lib', 'sql-wasm.wasm'));
  w.initSqlJs = () => initSqlJs({ wasmBinary }); w.SQL = await w.initSqlJs();
  for (const f of ['cut_move.js', 'bonsai_kernel.js', '../common/dict_save.js', 'kernel_ops.js', 'bonsai_oplog.js', 'open_building_db.js', 'source_shape.js', 'bonsai_ifc.js', 'grid_kinematics.js', 'cross_edges.js', 'real_geometry.js', '../viewer/standin_box.js', 'arc_editable.js', 'sdg_cascade.js', 'clipboard.js', 'bonsai_library.js', 'bonsai_roommove.js', 'bonsai_itemdrag.js', ...(opts.also || [])]) run(path.join(MOD, f));
  await (w.Bonsai.library.ready || Promise.resolve());
  // Bonsai.relations is page code: the block between its own first and last lines in modeller.html
  const html = fs.readFileSync(path.join(MOD, 'modeller.html'), 'utf8'), a = html.indexOf('let _relMemo = null;'), b = html.indexOf('\n};', html.indexOf('window.Bonsai.relations = {', a));
  if (a < 0 || b < 0) throw new Error('node_page: the Bonsai.relations block was not found in modeller.html');
  w._activeOps = () => { const O = w.Bonsai.oplog, all = O._geomOps(); return all.slice(0, Math.min(O.cursor, all.length)); };
  w._commitUserGesture = ops => w.Bonsai.oplog.commitGesture(ops); w.syncHistory = () => { };
  vm.runInThisContext('(function () {' + html.slice(a, b + 3) + '\n})()', { filename: 'modeller.html#Bonsai.relations' });
  const O = w.Bonsai.oplog; O._idleMs = 1e8;

  const P = { MOD, REPO, THREE, O, B: w.Bonsai, store, lazy, applyPatch, run: f => run(path.join(MOD, f)),
    async tool() { await w.Bonsai.wallGeom(); await w.Bonsai.paramLib(); if (!w.DesignerWall) run(path.join(MOD, 'designer_wall.js')); w.DesignerWall.ctx = w.DesignerWall.ctx || { THREE, setStat() { } }; return w.DesignerWall; },
    async geoFile(key) { const src = fs.readFileSync(path.join(MOD, 'str_walker_outliner.js'), 'utf8'), base = (/var GEO_BASE = '([^']+)'/.exec(src) || [])[1], m = new RegExp("key: '" + key + "',[^\\n]*?geoDb: '([^']+)',\\s*geoV: (\\d+)").exec(src); if (!m) return null;
      const dir = path.join(os.homedir(), '.cache', 'bim-modeller-geo'), fp = path.join(dir, 'v' + m[2] + '_' + m[1]); fs.mkdirSync(dir, { recursive: true });
      if (!fs.existsSync(fp) || fs.statSync(fp).size < 1024) { const r = await nodeFetch(base + m[1] + '?v=' + m[2]), buf = Buffer.from(await r.arrayBuffer()); if (!r.ok || buf.slice(0, 15).toString() !== 'SQLite format 3') return null; fs.writeFileSync(fp, buf); }
      return fp; },
    async openResident(key) {
      const geo = await P.geoFile(key); if (!geo) return null;
      const db = new w.SQL.Database(fs.readFileSync(path.join(MOD, key + '_ARC.db'))), pf = path.join(MOD, 'patches', key + '_ARC.db.sql'); if (fs.existsSync(pf)) applyPatch(db, fs.readFileSync(pf, 'utf8'));
      w.__dwBuf = db.export(); w.__dwName = key; const bdb = new w.SQL.Database(w.__dwBuf), gdb = new w.SQL.Database(fs.readFileSync(geo));
      await O.setModelKey('mo_' + key);
      const seed = await w.ArcEditable.seedArc(bdb, { geoDb: gdb, building: key, registerGeometry: x => w.Bonsai.library.registerRealGeometry(x), commitGroup: (ops, gid) => O.commitSeedGroup(ops, gid, { verify: false }) });
      w.swXEdges = w.CrossEdges.deriveAll(bdb); gdb.close(); db.close();
      return { seed, db: bdb };
    },
    // facts read off the scene the fold built
    mesh: fid => w.Bonsai.meshFor(fid),
    box(fid) { const m = w.Bonsai.meshFor(fid); if (!m) return null; const p = m.geometry.attributes.position, b = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; for (let k = 0; k < 3; k++) { b[2 * k] = Math.min(b[2 * k], v[k]); b[2 * k + 1] = Math.max(b[2 * k + 1], v[k]); } } return b; },
    boxes() { const o = {}; w.Bonsai.group().children.forEach(m => { if (m.isMesh && m.userData.featureId != null) o[m.userData.featureId] = P.box(m.userData.featureId); }); return o; },
    // save → a cold page state → reopen from the saved bytes (the op-log's own reload: clears the kernel cache, reads localStorage, folds)
    async reopen() { O._save(); w.Bonsai.group().clear(); w.Bonsai._proj = null; await O.reload(); return O.verify(); } };
  return P;
}
module.exports = { page, applyPatch };
