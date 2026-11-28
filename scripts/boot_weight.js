#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MOBILE_PERF.md §P3 SPEC 4 (W-BOOT-WEIGHT). Read the output line, not the exit code alone.
// ISSUE: viewer boot JS grew 6.8x in six months (1.51 -> 10.24 MB, MOBILE_PERF §2026-11-26 REVIEW A) with nothing to stop it.
// WHAT:  sums the bytes of every <script src> viewer/viewer.html loads at boot (whatever folder: common/, erp/, modeller/ are counted —
//        the scope-blind guard), plus the modules.json lazy tier for context. One line: §BOOT_WEIGHT eager_bytes= tags= desk_bytes= desk_files= lazy_bytes=.
//        WO-2 (MOBILE_PERF "WO-2"): a flagged module's tag is a `desk` site (viewer/viewer.html writes it only off a phone), so eager_bytes IS the phone number from then on; desk_bytes = the
//        files only a desktop loads (so desktop growth stays visible). The ratchet stays on eager_bytes.
//        WO-37 (MOBILE_PERF "WO-37"): eager_bytes counts only static <script src> tags, but a phone page also fetches code at boot that is NOT a tag
//        (three.webgpu/three.core/three.module, OrbitControls, three-mesh-bvh, Sky.js, sql-wasm.js, sql-wasm.wasm = 8 files, ~2.5 MB; every "phone boot MB" quoted
//        before WO-37 was that much too low). boot_fetch_bytes = the static tags PLUS those, for a PHONE (the desk tags are not in the page on a phone). eager_bytes keeps its meaning.
//        DERIVATION RULE (from the code, no hand list of files; `node scripts/boot_weight.js --fetch-list` prints every file with the reason):
//          1. viewer/loader.js, whole file (it runs at boot): every `import('<literal>')` and `fetch('<literal>')`; the literals of the LIBS table that a `loadLibAt(<n>, ...)` call loads,
//             except a call that is the `else` branch of a `_caps.phone` test (a phone does not make it: counted in phone_skipped).
//          2. the BOOT_FNS entry functions (the viewer's init chain — today viewer/scene.js `setupScene`; top-level function, ends at the next column-0 `}`): every `import('<literal>')` inside.
//             An `import(` literal anywhere else in a static-tag file is NOT boot (deferred_literals, counted, not summed).
//          3. closure: for every file reached by an `import()`, its static `import ... from '<spec>'` / `export ... from '<spec>'` / `import '<spec>'` specifiers, a bare specifier through the
//             page's `<script type="importmap">`; a relative one against the importing file. A bare specifier the import map does not hold is `unresolved`.
//          4. external (http(s)://) literals are CDN fallbacks: counted in external, never summed. A non-literal `import(x)` in an entry scope, and a runtime-built `'<dir>/' + x + '.js'` name in a static-tag
//             file, are printed as `unresolved` (never silently dropped; the runtime-built ones are not all boot — the witness W-BOOT-FETCH judges the ones that are).
//        The tool is judged against a real phone page by viewer/tests/witness_boot_fetch.js (W-BOOT-FETCH).
// USE:   node scripts/boot_weight.js            (print)
//        node scripts/boot_weight.js --check    (ratchet: exit 1 when eager bytes exceed scripts/boot_weight_baseline.json by > 1 %;
//                                                 prints LOWER-THE-BASELINE when they dropped by > 1 %, so the gain is locked in)
//        node scripts/boot_weight.js --fetch-list   (print every boot-fetched file with its bytes and the rule that found it)
//        node scripts/boot_weight.js --root <dir>   (measure another tree, e.g. a `git archive` of an older commit)
//        node scripts/boot_weight.js --write    (rewrite the baseline to today's numbers — only with a reason in the commit)
'use strict';
const fs = require('fs'), path = require('path');
const SCRIPT_ROOT = path.resolve(__dirname, '..'), BASE = path.join(__dirname, 'boot_weight_baseline.json');
const BOOT_FNS = { 'viewer/scene.js': ['setupScene'] };   // rule 2: the init chain's entry functions (the only non-loader boot imports today)
const posix = p => p.split(path.sep).join('/');
const isExt = s => /^(https?:)?\/\//.test(s);

/** The set of files a PHONE page fetches at boot that are not static tags, derived from the code (header rule). opts: root, mutate(relFile, text) -> text (the witness's red control). */
function deriveBootFetch(root, tagRels, opts) {
  const rd = rel => { let tx = fs.readFileSync(path.join(root, rel), 'utf8'); return opts && opts.mutate ? opts.mutate(rel, tx) : tx; };
  const files = new Map(), unresolved = [], external = [], phoneSkipped = [], missing = [];
  let deferred = 0;
  const imap = {};
  try { const m = /<script\s+type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i.exec(fs.readFileSync(path.join(root, 'viewer', 'viewer.html'), 'utf8'));
    if (m) Object.entries(JSON.parse(m[1]).imports || {}).forEach(([k, v]) => { imap[k] = posix(path.normalize(path.join('viewer', v))); }); } catch (e) {}
  const rel = (from, spec) => posix(path.normalize(path.join(path.dirname(from), spec.split('?')[0])));
  const add = (r, why) => { if (tagRels.has(r) || files.has(r)) return false;
    if (!fs.existsSync(path.join(root, r))) { missing.push(r); return false; }
    files.set(r, { bytes: fs.statSync(path.join(root, r)).size, why }); return true; };
  const closure = (r) => {   // rule 3
    const tx = rd(r).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'`\\])\/\/[^\n]*/g, '$1');   // statements only, not comments
    const stmts = [...tx.matchAll(/(?:^|[;}\n])\s*(?:import|export)\b[^;"'`]*?\bfrom\s*(["'])([^"']+)\1/g), ...tx.matchAll(/(?:^|[;}\n])\s*import\s*(["'])([^"']+)\1/g)];
    for (const m of stmts) {
      const spec = m[2]; let tgt = null;
      if (isExt(spec)) { external.push(r + ' -> ' + spec); continue; }
      if (/^(\.{1,2}\/|\/)/.test(spec)) tgt = rel(r, spec);
      else if (imap[spec]) tgt = imap[spec];
      else { const k = Object.keys(imap).find(k => k.endsWith('/') && spec.startsWith(k)); if (k) tgt = posix(path.normalize(path.join(path.dirname(imap[k]) === '.' ? '' : imap[k], spec.slice(k.length)))); }
      if (!tgt) { unresolved.push(r + ' bare specifier "' + spec + '" not in the import map'); continue; }
      if (add(tgt, 'rule 3: ' + r + ' imports "' + spec + '"')) closure(tgt);
    }
  };
  const reach = (from, spec, why, esm) => {
    if (isExt(spec)) { external.push(from + ' -> ' + spec); return; }
    const t = rel(from, spec); if (add(t, why) && esm) closure(t);
  };
  const scanImports = (from, tx, tag) => {   // `import('<literal>')` / non-literal import(x)
    for (const m of tx.matchAll(/\bimport\s*\(\s*(["'])([^"']+)\1\s*\)/g)) reach(from, m[2], tag + ': import("' + m[2] + '") in ' + from, true);
    for (const m of tx.matchAll(/\bimport\s*\(\s*([^"'\s)][^)]{0,40})/g)) unresolved.push(from + ' import(' + m[1].trim() + ') (non-literal)');
  };
  // rule 1: loader.js
  const L = 'viewer/loader.js', lt = rd(L);
  scanImports(L, lt, 'rule 1');
  for (const m of lt.matchAll(/\bfetch\s*\(\s*(["'])([^"']+)\1/g)) reach(L, m[2], 'rule 1: fetch("' + m[2] + '") in ' + L, false);
  const libsBlock = /\bconst\s+LIBS\s*=\s*\[([\s\S]*?)\n\];/.exec(lt), libUrls = libsBlock ? [...libsBlock[1].matchAll(/\burl:\s*(["'])([^"']+)\1/g)].map(m => m[2]) : [];
  for (const m of lt.matchAll(/\bloadLibAt\(\s*(\d+)\s*,/g)) {
    const url = libUrls[+m[1]]; if (!url) { unresolved.push(L + ' loadLibAt(' + m[1] + ') has no LIBS entry'); continue; }
    if (/_caps\.phone\)\s*\{[^}]*\}\s*else\s*$/.test(lt.slice(Math.max(0, m.index - 300), m.index))) { phoneSkipped.push(url); continue; }
    reach(L, url, 'rule 1: loadLibAt(' + m[1] + ') -> LIBS url "' + url + '"', false);
  }
  // rule 2: entry functions of other boot-tier files
  for (const [f, fns] of Object.entries(BOOT_FNS)) {
    if (!fs.existsSync(path.join(root, f))) continue;
    const tx = rd(f); let inEntry = '';
    for (const fn of fns) { const s = new RegExp('^(?:async\\s+)?function\\s+' + fn + '\\s*\\(', 'm').exec(tx); if (!s) { unresolved.push(f + ' entry function ' + fn + ' not found'); continue; }
      const e = tx.indexOf('\n}', s.index); const body = tx.slice(s.index, e < 0 ? tx.length : e + 2); inEntry += body; scanImports(f, body, 'rule 2 (' + fn + ')'); }
    const rest = tx.replace(inEntry, '');
    deferred += (rest.match(/\bimport\s*\(\s*(["'])[^"']+\1\s*\)/g) || []).length;
  }
  // deferred import() literals in the other static-tag files; runtime-built .js names
  for (const tr of tagRels) {
    if (tr === L || BOOT_FNS[tr] || !fs.existsSync(path.join(root, tr))) continue;
    let tx; try { tx = rd(tr); } catch (e) { continue; }
    deferred += (tx.match(/\bimport\s*\(\s*(["'])[^"']+\1\s*\)/g) || []).length;
    for (const m of tx.matchAll(/(["'])([^"'\n]*)\1\s*\+[^;\n]{0,40}\+\s*(["'])\.(?:js|wasm)\3/g)) unresolved.push(tr + " runtime-built name '" + m[2] + "' + x + '." + (m[0].includes('.wasm') ? 'wasm' : 'js') + "'");
  }
  return { files, unresolved, external, phoneSkipped, missing, deferred };
}

function measure(opts) {
  opts = opts || {};
  const ROOT = opts.root || SCRIPT_ROOT, PAGE = path.join(ROOT, 'viewer', 'viewer.html');
  const html = fs.readFileSync(PAGE, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const srcs = [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]).filter(s => !isExt(s));
  let eager = 0; const missing = [], files = [], tagRels = new Set();
  for (const s of srcs) { const f = path.normalize(path.join(path.dirname(PAGE), s.split('?')[0]));
    if (fs.existsSync(f)) { const b = fs.statSync(f).size; eager += b; files.push([path.relative(ROOT, f), b]); tagRels.add(posix(path.relative(ROOT, f))); } else missing.push(s); }
  let lazy = 0; try { const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer', 'modules.json'), 'utf8'));
    for (const [f, v] of Object.entries(m.modules || {})) if (v.load === 'lazy' && fs.existsSync(path.join(ROOT, f))) lazy += fs.statSync(path.join(ROOT, f)).size; } catch (e) {}
  let desk = 0, deskFiles = 0; try { const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer', 'modules.json'), 'utf8'));
    for (const s of (m.order['viewer/viewer.html'] || [])) if (s.kind === 'desk') { const f = path.join(path.dirname(PAGE), s.as); if (fs.existsSync(f)) { desk += fs.statSync(f).size; deskFiles++; } else missing.push(s.as); } } catch (e) {}
  let bf = { files: new Map(), unresolved: [], external: [], phoneSkipped: [], missing: [], deferred: 0 };
  try { bf = deriveBootFetch(ROOT, tagRels, opts); } catch (e) { bf.unresolved.push('derivation threw: ' + e.message); }
  let nonTag = 0; for (const v of bf.files.values()) nonTag += v.bytes;
  return { eager, tags: srcs.length, desk, deskFiles, lazy, missing, top: files.sort((a, b) => b[1] - a[1]).slice(0, 10), tagRels, bootFetch: bf, nonTagBytes: nonTag, bootFetchBytes: eager + nonTag };
}
module.exports = { measure, deriveBootFetch };
if (require.main === module) {
  const argv = process.argv.slice(2), ri = argv.indexOf('--root'), root = ri >= 0 ? path.resolve(argv[ri + 1]) : null;
  const arg = argv.find(a => /^--(check|write|fetch-list)$/.test(a)) || '';
  const r = measure({ root: root || undefined }), ROOT = root || SCRIPT_ROOT, PAGE = path.join(ROOT, 'viewer', 'viewer.html'), bf = r.bootFetch;
  console.log('§BOOT_WEIGHT eager_bytes=' + r.eager + ' eager_MB=' + (r.eager / 1048576).toFixed(2) + ' tags=' + r.tags + ' desk_bytes=' + r.desk + ' desk_files=' + r.deskFiles + ' lazy_bytes=' + r.lazy + ' missing=' + r.missing.length +
    ' boot_fetch_bytes=' + r.bootFetchBytes + ' boot_fetch_MB=' + (r.bootFetchBytes / 1048576).toFixed(2) + ' non_tag_files=' + bf.files.size + ' non_tag_bytes=' + r.nonTagBytes + ' unresolved=' + bf.unresolved.length +
    ' external=' + bf.external.length + ' phone_skipped=' + bf.phoneSkipped.length + ' deferred_literals=' + bf.deferred);
  console.log('§BOOT_WEIGHT_TOP ' + r.top.map(([f, b]) => f + '=' + Math.round(b / 1024) + 'KB').join(' '));
  if (r.missing.length) console.log('§BOOT_WEIGHT_MISSING ' + r.missing.join(' '));
  if (bf.missing.length) console.log('§BOOT_WEIGHT_FETCH_MISSING ' + bf.missing.join(' '));
  for (const u of bf.unresolved) console.log('§BOOT_WEIGHT_UNRESOLVED ' + u);
  if (arg === '--fetch-list') { for (const [f, v] of bf.files) console.log('§BOOT_WEIGHT_FETCH ' + f + ' bytes=' + v.bytes + ' ' + v.why); for (const s of bf.phoneSkipped) console.log('§BOOT_WEIGHT_FETCH_PHONE_SKIPPED ' + s); }
  if (r.tags === 0) { console.log('§BOOT_WEIGHT_VERDICT INCONCLUSIVE no script tags found in ' + path.relative(ROOT, PAGE)); process.exit(1); }
  if (arg === '--write') { fs.writeFileSync(BASE, JSON.stringify({ eager_bytes: r.eager, tags: r.tags, desk_bytes: r.desk, boot_fetch_bytes: r.bootFetchBytes, measured: new Date().toISOString().slice(0, 10) }, null, 2) + '\n'); console.log('§BOOT_WEIGHT_VERDICT WROTE baseline'); process.exit(0); }
  if (arg === '--check') {
    const b = JSON.parse(fs.readFileSync(BASE, 'utf8')), d = (r.eager - b.eager_bytes) / b.eager_bytes;
    const fb = b.boot_fetch_bytes, fd = fb ? (r.bootFetchBytes - fb) / fb : 0;
    if (d > 0.01) { console.log('§BOOT_WEIGHT_VERDICT FAIL eager +' + (d * 100).toFixed(1) + '% over baseline ' + b.eager_bytes + ' — make the new code lazy, or raise the baseline (--write) with a reason'); process.exit(1); }
    if (fd > 0.01) { console.log('§BOOT_WEIGHT_VERDICT FAIL boot_fetch +' + (fd * 100).toFixed(1) + '% over baseline ' + fb + ' — a new boot-time fetch (see --fetch-list); make it lazy, or raise the baseline (--write) with a reason'); process.exit(1); }
    const low = d < -0.01 || fd < -0.01;
    console.log('§BOOT_WEIGHT_VERDICT ' + (low ? 'PASS LOWER-THE-BASELINE (eager ' + (d * 100).toFixed(1) + '%, boot_fetch ' + (fd * 100).toFixed(1) + '%, run --write to lock the gain in)' : 'PASS within 1% of baseline ' + b.eager_bytes + ' (boot_fetch ' + (fb || 'no baseline') + ')'));
  }
}
