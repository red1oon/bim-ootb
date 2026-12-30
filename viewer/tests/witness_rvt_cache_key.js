#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-CACHE-KEY. SPEC: bim-ootb prompts/LargeRVT.md §4b-K. Read the § log after EVERY run; exit 0 is not evidence.
// Implementing LargeRVT.md §4b-K — Witness: W-RVT-CACHE-KEY
// ISSUE IT EXPOSES: the convert-once store (§4b) was keyed by the file's SHA-256 only, so a .rvt opened BEFORE the reader changed (a pin move,
//   a patch of ours) kept the OLD reader's IFC until the user cleared the store: a reader fix did not reach the user who had opened the file.
//   Is the file read again when the reader changes, and still read ONCE when it does not?
//   K1 same file, same reader, twice: the 2nd is a hit, convert not called
//   K2 same file, ANOTHER reader (one byte of the wasm changed): a miss, convert called, the answer is the new reader's
//   K3 RED: the same sequence against the code BEFORE §4b-K (git show OLD_REV:viewer/rvt_saved_params.js) answers the OLD reader's output
//   K4 an entry the old code kept under the bare SHA-256 is never answered, and is deleted at that file's next miss; ONE entry per file after
//   K5 the instrument route: identity = what /v1/hello says (patches changed = miss, same = hit, an instrument without the field = its
//      version + reader line); hello not answering = no read, no write, convert runs
//   K6 the tab call sites give the wasm's place (Viewer '' by default, Modeller base '../viewer/'); the instrument's build.rs hashes the same
//      patch files in the same order as the record beside the wasm; with VAULT_BIN given, the running instrument's hello says that hash
//      (not given = that half INCONCLUSIVE, named)
// WHAT IT IS NOT: a browser run. The real cached() of the shipped file runs in Node against an in-memory store that answers IndexedDB's
//   calls; that a PAGE does the same is W-RVT-CACHE's (modeller/tests, a browser witness), not shown here.
// usage: [VAULT_BIN=/path/rvt-vault] node viewer/tests/witness_rvt_cache_key.js
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), http = require('http'), nodeCrypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..'), OLD_REV = '335ae5921';   // main before §4b-K: the RED's code
const fails = [], partial = [], judged = [];
const log = s => console.log(s);
const claim = (name, ok) => { judged.push(name); if (!ok) fails.push(name); return ok ? 'PASS' : 'FAIL'; };

// ── an in-memory store answering the IndexedDB calls cached() makes (open / createObjectStore / transaction / get / put / getAllKeys / delete)
function memoryIdb() {
  const dbs = {};
  const later = fn => setTimeout(fn, 0);
  global.IDBKeyRange = { bound: (lo, hi) => ({ lo, hi }) };
  global.indexedDB = {
    open(name) {
      const q = {}; const fresh = !dbs[name]; const data = dbs[name] = dbs[name] || {};
      const db = {
        createObjectStore(st) { data[st] = data[st] || new Map(); },
        transaction(st) {
          const t = {}; let pending = 0, done = false;
          const fin = () => { if (!pending && !done) { done = true; later(() => t.oncomplete && t.oncomplete()); } };
          const req = fn => { const r = {}; pending++; later(() => { r.result = fn(); r.onsuccess && r.onsuccess(); pending--; fin(); }); return r; };
          t.objectStore = () => ({
            get: k => req(() => data[st].get(k)),
            put: (v, k) => req(() => { data[st].set(k, v); }),
            delete: k => req(() => { data[st].delete(k); }),
            getAllKeys: range => req(() => [...data[st].keys()].filter(k => !range || (k >= range.lo && k <= range.hi)).sort()),
          });
          later(fin); return t;
        },
      };
      later(() => { q.result = db; if (fresh && q.onupgradeneeded) q.onupgradeneeded(); q.onsuccess && q.onsuccess(); });
      return q;
    },
  };
  return { keys: () => [...(dbs.bimootb_rvt_convert_v1 && dbs.bimootb_rvt_convert_v1.out || new Map()).keys()], raw: () => dbs.bimootb_rvt_convert_v1.out };
}

function load(src) {            // the dual-export file, a fresh copy each time (its page-lifetime memo of the wasm's hash must not leak between cases)
  const m = { exports: {} }; new Function('module', 'exports', 'require', src)(m, m.exports, require); return m.exports;
}
const sha = b => nodeCrypto.createHash('sha256').update(b).digest('hex');

async function main() {
  global.crypto = global.crypto || nodeCrypto.webcrypto;
  const NEW = fs.readFileSync(path.join(ROOT, 'viewer/rvt_saved_params.js'), 'utf8');
  const file = { size: 3 * 1048576, arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer }, fsha = sha(Buffer.from([1, 2, 3, 4]));
  let wasm = Buffer.from('the reader, build A'), hello = null, asked = [];
  global.fetch = async (u, o) => {
    asked.push(String(u));
    if (/\/v1\/hello$/.test(u)) { if (!hello) throw new Error('refused'); return { ok: true, json: async () => hello }; }
    if (/\/v1\/identity$/.test(u)) return { ok: true, json: async () => ({ source_sha256: fsha }) };
    if (/rvt_bg\.wasm$/.test(u)) return { ok: true, arrayBuffer: async () => wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) };
    return { ok: false };
  };
  const quiet = console.log; let lines = [];
  const open = async (S, opts, out) => {
    let ran = 0; console.log = s => lines.push(String(s));
    const r = await S.cached(file, Object.assign({ convert: async () => { ran++; return { ok: true, ifc: out, meta: null, byTag: {} }; } }, opts));
    console.log = quiet; return { ran, ifc: r.ifc, hit: !!r.hit };
  };

  // ── K1 / K2 / K4 on the tab route
  let store = memoryIdb(), S = load(NEW);
  store.raw; await open(S, {}, 'made by A');                                   // first open: miss, kept
  const second = await open(S, {}, 'made by A again');
  log(`§W_RVT_CACHE_KEY_K1 same file, same reader: 2nd open hit=${second.hit} convert_calls=${second.ran} answer=${JSON.stringify(second.ifc)} keys_in_store=${store.keys().length} → ${claim('K1', second.hit && second.ran === 0 && second.ifc === 'made by A' && store.keys().length === 1)}`);
  wasm = Buffer.from('the reader, build B'); S = load(NEW);                    // a reloaded page with a rebuilt wasm
  const third = await open(S, {}, 'made by B'), miss = lines.filter(l => /§RVT_CACHE miss/.test(l)).pop() || '';
  log(`§W_RVT_CACHE_KEY_K2 same file, the wasm one byte other: hit=${third.hit} convert_calls=${third.ran} answer=${JSON.stringify(third.ifc)} → ${claim('K2', !third.hit && third.ran === 1 && third.ifc === 'made by B')}`);
  const dropped = +((/dropped=(\d+)/.exec(miss) || [])[1] || -1), keys = store.keys();
  log(`§W_RVT_CACHE_KEY_K4a after the reader changed: entries_of_this_file=${keys.length} dropped_on_the_miss=${dropped} the_kept_one_names_its_reader=${keys.length === 1 && keys[0].startsWith(fsha + '|wasm ')} → ${claim('K4a', keys.length === 1 && dropped === 1 && keys[0].startsWith(fsha + '|wasm '))}`);
  // an entry as the code before §4b-K kept it: under the bare SHA-256
  store = memoryIdb(); S = load(NEW); lines = [];
  await new Promise(res => { const q = indexedDB.open('bimootb_rvt_convert_v1', 1); q.onupgradeneeded = () => q.result.createObjectStore('out'); q.onsuccess = () => { const t = q.result.transaction('out', 'readwrite'); t.objectStore('out').put({ ifc: 'made by the reader before', meta: null, byTag: {} }, fsha); t.oncomplete = res; }; });
  const bare = await open(S, {}, 'made by B'), miss2 = lines.filter(l => /§RVT_CACHE miss/.test(l)).pop() || '';
  log(`§W_RVT_CACHE_KEY_K4b an entry under the bare SHA-256 (the store before this change): answered=${bare.hit} convert_calls=${bare.ran} dropped=${(/dropped=(\d+)/.exec(miss2) || [])[1]} bare_key_left=${store.keys().includes(fsha)} entries=${store.keys().length} → ${claim('K4b', !bare.hit && bare.ran === 1 && /dropped=1/.test(miss2) && !store.keys().includes(fsha) && store.keys().length === 1)}`);

  // ── K3 RED: the code before §4b-K, the same sequence
  let old = null; try { old = cp.execFileSync('git', ['-C', ROOT, 'show', OLD_REV + ':viewer/rvt_saved_params.js'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }); } catch (e) { old = null; }
  if (!old) { log(`§W_RVT_CACHE_KEY_K3_RED INCONCLUSIVE (commit ${OLD_REV} is not in this checkout: the defect is not shown here, so K2 has no control)`); partial.push('K3 RED not run'); }
  else {
    store = memoryIdb(); wasm = Buffer.from('the reader, build A'); let O = load(old);
    await open(O, {}, 'made by A'); wasm = Buffer.from('the reader, build B'); O = load(old);
    const stale = await open(O, {}, 'made by B'); judged.push('K3_RED');
    const red = stale.hit && stale.ran === 0 && stale.ifc === 'made by A';
    log(`§W_RVT_CACHE_KEY_K3_RED the code at ${OLD_REV}, the wasm changed between two opens: hit=${stale.hit} convert_calls=${stale.ran} answer=${JSON.stringify(stale.ifc)} → ${red ? 'RED AS EXPECTED (the old key answers the OLD reader\'s output)' : 'NO RED (the old code does not show the defect: K2 proves nothing)'}`);
    if (!red) fails.push('K3_RED');
  }

  // ── K5 the instrument route
  const URL0 = 'http://127.0.0.1:1'; store = memoryIdb(); S = load(NEW);
  hello = { name: 'rvt-vault', version: '0.4.0', reader: 'rvt-rs 0.29.0 @ 10a3c6a', patches: 'aaaaaaaaaaaaaaaa' };
  await open(S, { url: URL0 }, 'instrument, patches a'); const h2 = await open(S, { url: URL0 }, 'x');
  hello = Object.assign({}, hello, { patches: 'bbbbbbbbbbbbbbbb' }); const h3 = await open(S, { url: URL0 }, 'instrument, patches b');
  hello = { name: 'rvt-vault', version: '0.3.0', reader: 'rvt-rs 0.29.0 @ 4980cbe' }; const h4 = await open(S, { url: URL0 }, 'an older instrument'), h5 = await open(S, { url: URL0 }, 'x');
  const n = store.keys().length; hello = null; lines = [];
  const h6 = await open(S, { url: URL0 }, 'no hello'), noReader = lines.some(l => /§RVT_CACHE skip reason=no_reader/.test(l));
  log(`§W_RVT_CACHE_KEY_K5 instrument: same hello → hit=${h2.hit} ; patches changed → hit=${h3.hit} convert_calls=${h3.ran} ; an instrument with no patches field → miss then hit=${!h4.hit && h5.hit} ; hello not answering → hit=${h6.hit} convert_calls=${h6.ran} logged_no_reader=${noReader} entries ${n} -> ${store.keys().length} → ${claim('K5', h2.hit && !h3.hit && h3.ran === 1 && h3.ifc === 'instrument, patches b' && !h4.hit && h5.hit && h5.ifc === 'an older instrument' && !h6.hit && h6.ran === 1 && noReader && store.keys().length === n && n === 1)}`);

  // ── K6 the call sites and the one patch set
  const viewer = fs.readFileSync(path.join(ROOT, 'viewer/rvt_open.js'), 'utf8'), mod = fs.readFileSync(path.join(ROOT, 'modeller/rvt_params.js'), 'utf8');
  const calls = s => (s.match(/RvtSavedParams\.cached\(\s*\w+\s*,\s*\{[^}]*\}/g) || []);
  const vt = calls(viewer).filter(c => !/url:/.test(c)), mt = calls(mod).filter(c => !/url:/.test(c));
  const wasmAt = b => fs.existsSync(path.join(ROOT, b === '' ? 'viewer' : 'modeller', b, 'lib/rvt-0.29.0/rvt_bg.wasm'));
  const k6a = vt.length === 1 && !/base:/.test(vt[0]) && wasmAt('') && mt.length === 1 && /base: '\.\.\/viewer\/'/.test(mt[0]) && wasmAt('../viewer/');
  asked = []; wasm = Buffer.from('x'); store = memoryIdb(); S = load(NEW); await open(S, { base: '../viewer/' }, 'x');
  const fetched = asked.filter(u => /rvt_bg\.wasm$/.test(u));
  log(`§W_RVT_CACHE_KEY_K6a tab call sites: viewer=${vt.length} (no base: its own folder) modeller=${mt.length} (base '../viewer/') ; both places hold the wasm=${wasmAt('') && wasmAt('../viewer/')} ; with that base cached() reads ${JSON.stringify(fetched)} → ${claim('K6a', k6a && fetched.length === 1 && fetched[0] === '../viewer/lib/rvt-0.29.0/rvt_bg.wasm')}`);
  const PD = path.join(ROOT, 'tools/rvt-readers/patches'), names = fs.readdirSync(PD).filter(x => /^rvt-rs-.*\.patch$/.test(x)).sort();
  const pset = sha(Buffer.concat(names.map(x => fs.readFileSync(path.join(PD, x))))).slice(0, 16), rec = (/patches=(\w+)/.exec(fs.readFileSync(path.join(PD, 'rvt_bg.wasm.sha256'), 'utf8')) || [])[1];
  const brs = fs.readFileSync(path.join(ROOT, 'tools/rvt-vault/build.rs'), 'utf8'), mainrs = fs.readFileSync(path.join(ROOT, 'tools/rvt-vault/src/main.rs'), 'utf8');
  const src6 = /rvt-readers\/patches/.test(brs) && /names\.sort\(\)/.test(brs) && /RVT_PATCHSET/.test(brs) && /\\"patches\\":\\"\{\}\\"/.test(mainrs) && /env!\("RVT_PATCHSET"\)/.test(mainrs);
  log(`§W_RVT_CACHE_KEY_K6b patch files=${names.length} their hash now=${pset} recorded beside the wasm=${rec} ; the instrument's build.rs hashes that folder in name order and main.rs answers it at /v1/hello=${src6} → ${claim('K6b', pset === rec && src6)}`);
  const bin = process.env.VAULT_BIN;
  if (!bin || !fs.existsSync(bin)) { log('§W_RVT_CACHE_KEY_K6c INCONCLUSIVE no VAULT_BIN (the built instrument was not asked for its hello)'); partial.push('K6c instrument not run'); }
  else {
    const port = 47900 + Math.floor(Math.random() * 90), h = cp.spawn(bin, ['--port', String(port)], { stdio: ['ignore', 'pipe', 'pipe'] }); let outp = '';
    h.stdout.on('data', d => { outp += d; });
    await new Promise(r => { const t = setInterval(() => { if (/§VAULT_LISTEN/.test(outp)) { clearInterval(t); r(); } }, 50); setTimeout(() => { clearInterval(t); r(); }, 5000); });
    const body = await new Promise(r => { http.get({ host: '127.0.0.1', port, path: '/v1/hello', headers: { Origin: 'http://localhost:8399' } }, res => { let b = ''; res.on('data', d => { b += d; }); res.on('end', () => r(b)); }).on('error', () => r('')); });
    h.kill(); let j = {}; try { j = JSON.parse(body); } catch (e) { j = {}; }
    log(`§W_RVT_CACHE_KEY_K6c the built instrument's hello: version=${j.version} reader=${JSON.stringify(j.reader)} patches=${j.patches} = the patch files' hash ${pset} → ${claim('K6c', j.patches === pset)}`);
  }
  const core = judged.includes('K2') && judged.includes('K3_RED');
  const v = fails.length ? 'FAIL ' + fails.join(',') : !core ? 'INCONCLUSIVE (K2 or its RED was not judged)' : partial.length ? 'PASS (partial; ' + partial.join('; ') + ')' : 'PASS';
  log(`§W_RVT_CACHE_KEY verdict=${v} judged=${judged.join(',')} (Node, an in-memory store: not a browser run)`);
  process.exit(fails.length ? 1 : core ? 0 : 2);
}
main().catch(e => { console.log('§W_RVT_CACHE_KEY verdict=FAIL threw ' + (e && e.stack || e)); process.exit(1); });
