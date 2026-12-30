#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RVT-OLD-INSTRUMENT. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-OLD-INSTRUMENT. Read the § log after EVERY run.
// ISSUE IT EXPOSES: a file over 100 MB is read by the local instrument; one released before a reader change goes on drawing the old shapes and its user
//   is not told. Does the page say so when it is older, and say nothing when it is not?
//   OI1 same patches: nothing shown · OI2 other patches and a lower version: one box, its words, its link · OI3 other patches, version not lower: nothing
//   OI4 no record beside the reader, or no version: nothing, state=unknown · OI5 the record is the patches folder's hash and not ahead of Cargo.toml
//   OI6 the same old instrument asked twice: one box · RED the file before this change shows nothing on OI2's case · OI7 both apps' instrument route goes through cached()
// WHAT IT IS NOT: a browser run: the shipped cached() runs in Node against a real local HTTP server and a small stand-in for the page's elements.
// usage: node viewer/tests/witness_rvt_old_instrument.js
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..'), OLD_REV = 'ec9cfc18c', fails = [], open = [];
const claim = (n, ok) => { if (!ok) fails.push(n); return ok ? 'PASS' : 'FAIL'; };
const REC = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/lib/rvt-0.29.0/reader_build.json'), 'utf8'));
let hello = {}, record = REC;
const el = () => { const e = { style: {}, kids: [], attrs: {}, setAttribute(k, v) { e.attrs[k] = v; }, appendChild(c) { e.kids.push(c); c.up = e; }, remove() { e.up.kids = e.up.kids.filter(k => k !== e); } }; return e; };
async function run(src, port, times) {
  const body = el(), lines = [], say = console.log;
  global.document = { body, head: el(), createElement: el, currentScript: { src: `http://127.0.0.1:${port}/viewer/rvt_saved_params.js?v=x` } };
  const m = { exports: {} }; new Function('module', 'exports', src)(m, m.exports);
  console.log = s => lines.push(String(s));
  for (let i = 0; i < (times || 1); i++) {
    await m.exports.cached({ size: 1, arrayBuffer: async () => new ArrayBuffer(1) }, { url: `http://127.0.0.1:${port}`, convert: async () => ({ ok: true, ifc: 'x', byTag: {} }) });
    for (let t = 0; t < 100 && !lines.filter(l => /§RVT_INSTRUMENT_AGE/.test(l))[i]; t++) await new Promise(r => setTimeout(r, 10));
  }
  console.log = say; delete global.document;
  return { boxes: body.kids.filter(k => k.id === 'rvt-old-instrument'), state: (/state=(\w+)/.exec(lines.filter(l => /§RVT_INSTRUMENT_AGE/.test(l)).pop() || '') || [])[1] || 'no line' };
}
(async () => {
  const srv = http.createServer((q, r) => {
    q.resume();
    if (/\/v1\/hello$/.test(q.url)) return r.end(JSON.stringify(hello));
    if (/\/v1\/identity$/.test(q.url)) return r.end(JSON.stringify({ source_sha256: 'ab'.repeat(32) }));
    if (/\/viewer\/lib\/rvt-0\.29\.0\/reader_build\.json$/.test(q.url) && record) return r.end(JSON.stringify(record));
    r.statusCode = 404; r.end();
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const NEW = fs.readFileSync(path.join(ROOT, 'viewer/rvt_saved_params.js'), 'utf8');
  const words = b => b ? b.kids.map(k => k.textContent).join(' | ') : '';
  hello = { version: REC.instrument, reader: 'r', patches: REC.patches }; let a = await run(NEW, port);
  console.log(`§W_RVT_OLD_INSTRUMENT_OI1 same patches ${REC.patches}: boxes=${a.boxes.length} state=${a.state} → ${claim('OI1', a.boxes.length === 0 && a.state === 'same')}`);
  hello = { version: '0.4.0', reader: 'r', patches: 'aaaaaaaaaaaaaaaa' }; a = await run(NEW, port); const w = words(a.boxes[0]), link = a.boxes[0] && a.boxes[0].kids[1].href;
  console.log(`§W_RVT_OLD_INSTRUMENT_OI2 0.4.0 against ${REC.instrument}: boxes=${a.boxes.length} state=${a.state} words=${JSON.stringify(w)} link=${link} → ${claim('OI2', a.boxes.length === 1 && a.state === 'older' && w.includes('0.4.0') && w.includes(REC.instrument) && /^https:\/\/github\.com\/red1oon\/bim-ootb\/releases/.test(link))}`);
  hello = { version: '0.3.0', reader: 'r' }; const b = await run(NEW, port);
  console.log(`§W_RVT_OLD_INSTRUMENT_OI2b an instrument that names no patches: boxes=${b.boxes.length} state=${b.state} → ${claim('OI2b', b.boxes.length === 1 && b.state === 'older')}`);
  hello = { version: '99.10.0', reader: 'r', patches: 'bbbbbbbbbbbbbbbb' }; a = await run(NEW, port);
  record = { patches: REC.patches, instrument: '0.9.0' }; hello = { version: '0.10.0', reader: 'r', patches: 'cc' }; const c = await run(NEW, port); record = REC;
  console.log(`§W_RVT_OLD_INSTRUMENT_OI3 newer than the page: boxes=${a.boxes.length} state=${a.state} ; 0.10.0 against 0.9.0 (by number, not by letter): boxes=${c.boxes.length} state=${c.state} → ${claim('OI3', !a.boxes.length && a.state === 'not_older' && !c.boxes.length && c.state === 'not_older')}`);
  record = null; hello = { version: '0.4.0', reader: 'r', patches: 'aa' }; a = await run(NEW, port); record = REC; hello = { reader: 'r', patches: 'aa' }; const d = await run(NEW, port);
  console.log(`§W_RVT_OLD_INSTRUMENT_OI4 no record: boxes=${a.boxes.length} state=${a.state} ; no version: boxes=${d.boxes.length} state=${d.state} → ${claim('OI4', !a.boxes.length && a.state === 'unknown' && !d.boxes.length && d.state === 'unknown')}`);
  const PD = path.join(ROOT, 'tools/rvt-readers/patches'), h = crypto.createHash('sha256'), names = fs.readdirSync(PD).filter(x => /^rvt-rs-.*\.patch$/.test(x)).sort();
  names.forEach(n => h.update(fs.readFileSync(path.join(PD, n)))); const now = h.digest('hex').slice(0, 16);
  const cargo = /^version = "(.*)"/m.exec(fs.readFileSync(path.join(ROOT, 'tools/rvt-vault/Cargo.toml'), 'utf8'))[1], num = v => v.split('.').reduce((t, x) => t * 1000 + +x, 0);
  console.log(`§W_RVT_OLD_INSTRUMENT_OI5 patch files=${names.length} hash=${now} record=${REC.patches} instrument=${REC.instrument} Cargo.toml=${cargo} → ${claim('OI5', now === REC.patches && num(REC.instrument) <= num(cargo))}`);
  hello = { version: '0.4.0', reader: 'r', patches: 'aa' }; a = await run(NEW, port, 2);
  console.log(`§W_RVT_OLD_INSTRUMENT_OI6 asked twice in one page: boxes=${a.boxes.length} → ${claim('OI6', a.boxes.length === 1)}`);
  let old = null; try { old = cp.execFileSync('git', ['-C', ROOT, 'show', OLD_REV + ':viewer/rvt_saved_params.js'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }); } catch (e) { old = null; }
  if (!old) { open.push('RED'); console.log(`§W_RVT_OLD_INSTRUMENT_RED INCONCLUSIVE (${OLD_REV} is not in this checkout)`); }
  else { a = await run(old, port); console.log(`§W_RVT_OLD_INSTRUMENT_RED the file at ${OLD_REV}, the same old instrument: boxes=${a.boxes.length} state=${a.state} → ${a.boxes.length === 0 ? 'RED AS EXPECTED' : claim('RED', false)}`); }
  const calls = f => (fs.readFileSync(path.join(ROOT, f), 'utf8').match(/RvtSavedParams\.cached\(\s*\w+\s*,\s*\{ url:/g) || []).length;
  console.log(`§W_RVT_OLD_INSTRUMENT_OI7 instrument route through cached(): viewer=${calls('viewer/rvt_open.js')} modeller=${calls('modeller/rvt_params.js')} → ${claim('OI7', calls('viewer/rvt_open.js') === 1 && calls('modeller/rvt_params.js') === 1)}`);
  srv.close();
  console.log(`§W_RVT_OLD_INSTRUMENT verdict=${fails.length ? 'FAIL ' + fails.join(',') : open.length ? 'INCONCLUSIVE ' + open.join(',') : 'PASS'}`);
  process.exit(fails.length ? 1 : 0);
})();
