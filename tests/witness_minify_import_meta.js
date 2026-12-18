#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-MINIFY-IMPORT-META (scripts/minify_pages.js §PAYLOAD-MIN-IMPORT-META). Read the log after every run.
// Issue it names: does the Pages minify pass ship a module that uses import.meta with `import_meta={}` in its place
// (found live 2026-12-18: the Viewer's .rvt reader worker failed "Failed to construct 'URL': Invalid URL" on github.io)?
//   M1 every own .js file that uses import.meta still holds `import.meta.url` after the real minify pass, none holds the stub
//   M2 the reader worker (viewer/rvt_worker.js) is among them (the population is not empty)
//   M3 RED: the old settings (target es2018 for everyone) produce the stub on that worker — so M1 can fail
//   M4 a file WITHOUT import.meta keeps target es2018 (its minified bytes equal an es2018-only run): no behaviour change elsewhere
// usage: ESBUILD_DIR=<dir holding node_modules/esbuild 0.23.0> node tests/witness_minify_import_meta.js > log 2>&1
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const ESB = process.env.ESBUILD_DIR || ROOT;
let esbuild; try { esbuild = require(path.join(ESB, 'node_modules', 'esbuild')); } catch (e) { console.log('§W_MINIFY_IMPORT_META_VERDICT INCONCLUSIVE reason=no_esbuild'); process.exit(2); }
let fail = 0, judged = 0;
const say = (id, ok, msg) => { judged++; if (!ok) fail++; console.log(`§W_MINIFY_IMPORT_META ${id} ${ok ? 'PASS' : 'FAIL'} ${msg}`); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'minify-'));
const users = [], plain = [];
for (const d of ['erp', 'viewer', 'common']) {
  (function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name), rel = path.relative(ROOT, full);
      if (/(^|\/)(lib|node_modules|tests|\.git)(\/|$)/.test('/' + rel)) continue;
      if (ent.isDirectory()) walk(full);
      else if (ent.name.endsWith('.js') && !ent.name.endsWith('.min.js')) {
        const src = fs.readFileSync(full, 'utf8');
        (src.includes('import.meta') ? users : plain).push(rel);
      }
    }
  })(path.join(ROOT, d));
}
const sample = plain.filter(r => r.startsWith('viewer/')).slice(0, 1);
for (const rel of users.concat(sample)) { fs.mkdirSync(path.join(tmp, path.dirname(rel)), { recursive: true }); fs.copyFileSync(path.join(ROOT, rel), path.join(tmp, rel)); }
const run = cp.spawnSync('node', [path.join(ROOT, 'scripts', 'minify_pages.js'), tmp], { env: Object.assign({}, process.env, { NODE_PATH: path.join(ESB, 'node_modules') }), encoding: 'utf8' });
const outOf = rel => fs.readFileSync(path.join(tmp, rel), 'utf8');
const bad = users.filter(r => /\bimport_meta\s*=\s*\{\}/.test(outOf(r)) || !outOf(r).includes('import.meta'));
say('M1', run.status === 0 && bad.length === 0, `import.meta files=${users.length} broken_after_minify=${bad.length} ${bad.join(',') || '-'} (minify exit ${run.status})`);
say('M2', users.includes('viewer/rvt_worker.js'), `reader worker in the population=${users.includes('viewer/rvt_worker.js')}`);
const w = fs.readFileSync(path.join(ROOT, 'viewer', 'rvt_worker.js'), 'utf8');
const old = esbuild.transformSync(w, { loader: 'js', minifyWhitespace: true, minifySyntax: true, minifyIdentifiers: false, legalComments: 'none', target: 'es2018' }).code;
say('M3', /\bimport_meta\s*=\s*\{\}/.test(old), `RED old es2018 settings stub the worker=${/\bimport_meta\s*=\s*\{\}/.test(old)}`);
if (sample.length) {
  const s = fs.readFileSync(path.join(ROOT, sample[0]), 'utf8');
  const ref = esbuild.transformSync(s, { loader: 'js', minifyWhitespace: true, minifySyntax: true, minifyIdentifiers: false, legalComments: 'none', target: 'es2018' }).code;
  const got = outOf(sample[0]);
  say('M4', got === ref || got === s, `plain file ${sample[0]} minified exactly as before (es2018)=${got === ref}`);
}
console.log(`§W_MINIFY_IMPORT_META_VERDICT judged=${judged} fail=${fail} verdict=${fail ? 'FAIL' : 'PASS'}`);
process.exit(fail ? 1 : 0);
