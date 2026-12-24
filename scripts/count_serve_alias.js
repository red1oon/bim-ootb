#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter T, T3. Issue: bim-ootb #4319. Witness: witness_kit/tests/witness_serve_building.js (W-SERVE-BUILDING).
// ISSUE: a test that serves a building's database under another name (/buildings/__w.db) never gets buildings/patches/<file>.sql: it judges a page no user sees, and nobody knew how many do.
// WHAT:  reads every tracked .js / .mjs under a tests/ folder with the parser and finds each place that gives a database a NAME IN A URL: `url === '<…>.db' ? <file> : …` (or the same test in an
//        if), an object of overrides { '<…>.db': <file> }, or .route('<…>.db', …). The file behind it is worked out from the string literals of the expression and of the variables it names
//        (an environment variable's default is such a literal). alias = the file's own name differs; of_a_patched_building = the patch the page would ask for under the file's own name is in the tree (buildings/patches/<file>.sql; for a Modeller test modeller/patches/).
//        A place whose file no literal names (a database made by the test) is counted `unresolved`, never guessed. serveBuilding(…, { as, patch: false }) of witness_kit/serve.js is a stated alias: `stated`.
// USE:   node scripts/count_serve_alias.js [--root DIR] [--json]
'use strict';
const fs = require('fs'), path = require('path'), K = path.join(__dirname, '..', 'witness_kit');
const { trackedFiles } = require('./lib/tracked_files.js'), DB = /[^/\\]\.db$/, base = s => String(s).split(/[\\/]/).pop();
const espree = require(require(path.join(K, 'paths.js')).nodeModule('espree'));
const each = (n, f, up) => { if (!n || typeof n.type !== 'string') return; f(n, up); for (const k of Object.keys(n)) { if (k === 'loc' || k === 'range') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && each(c, f, n)); else if (v && typeof v.type === 'string') each(v, f, n); } };
const parse = src => { for (const sourceType of ['script', 'module']) { try { return espree.parse(src, { ecmaVersion: 'latest', sourceType, loc: true, allowHashBang: true }); } catch (e) { /* the other kind */ } } return null; };
const str = n => n && n.type === 'Literal' && typeof n.value === 'string' ? n.value : n && n.type === 'TemplateLiteral' ? n.quasis[n.quasis.length - 1].value.cooked : null;

/** One file's sites: [{ line, name, files: [db file names], }], or null when it does not parse. */
function sitesOf(src) {
  const ast = parse(src); if (!ast) return null;
  const init = new Map(); each(ast, n => { if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init) (init.get(n.id.name) || init.set(n.id.name, []).get(n.id.name)).push(n.init); });
  const behind = (node, seen, out) => { each(node, n => { const s = str(n); if (s && DB.test(s)) out.add(base(s)); if (n.type === 'Identifier' && init.has(n.name) && !seen.has(n.name)) { seen.add(n.name); init.get(n.name).forEach(x => behind(x, seen, out)); } }); return out; };
  const sites = [], add = (lit, value, extra) => { const files = [...behind(value, new Set(), new Set())]; sites.push(Object.assign({ line: lit.loc.start.line, name: base(str(lit)), files }, extra)); };
  const named = test => { const out = []; each(test, n => { if (n.type === 'BinaryExpression' && /^===?$/.test(n.operator)) for (const s of [n.left, n.right]) if (str(s) && DB.test(str(s)) && /[\\/]/.test(str(s))) out.push(s); }); return out; };
  each(ast, n => {
    if (n.type === 'ConditionalExpression' || n.type === 'IfStatement') named(n.test).forEach(l => add(l, n.consequent));
    if (n.type === 'Property' && str(n.key) && DB.test(str(n.key)) && /[\\/]/.test(str(n.key))) add(n.key, n.value);
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === 'route' && str(n.arguments[0]) && DB.test(str(n.arguments[0])) && n.arguments[1]) add(n.arguments[0], n.arguments[1]);
    if (n.type === 'CallExpression' && (n.callee.name || (n.callee.property || {}).name) === 'serveBuilding' && n.arguments[1] && n.arguments[1].type === 'ObjectExpression') { const p = Object.fromEntries(n.arguments[1].properties.map(x => [x.key && x.key.name, x.value])); if (p.as && str(p.as) && p.patch && p.patch.value === false) add(p.as, n.arguments[0], { stated: true }); }
  });
  return sites;
}
function count(root) {
  const files = trackedFiles(root).filter(f => /(^|\/)tests?\/.*\.m?js$/.test(f)), inDir = d => new Set(trackedFiles(root, d + '/').filter(f => f.startsWith(d + '/patches/') && /\.db\.sql$/.test(f)).map(f => base(f).slice(0, -4)));
  const viewerHas = inDir('buildings'), modellerHas = inDir('modeller'), patchedFor = f => f.startsWith('modeller/') ? modellerHas : viewerHas;   // each app asks its own folder: viewer/scene.js buildings/patches, modeller/str_walker_outliner.js modeller/patches
  const rows = [], bad = []; let serving = 0;
  for (const f of files) {
    let src; try { src = fs.readFileSync(path.join(root, f), 'utf8'); } catch (e) { continue; }
    if (!/\.db\b/.test(src) || !/createServer|route|serveBuilding|\bserve\b|erpPage/.test(src)) continue;   // cheap: such a file can hold no site
    const s = sitesOf(src); if (!s) { bad.push(f); continue; } if (s.length) serving++;
    for (const x of s) { const own = x.files.includes(x.name), alias = !own && x.files.length > 0; rows.push({ File: f, Line: x.line, ServedAs: x.name, Database: x.files.join(' '), Kind: own ? 'own name' : x.stated ? 'stated' : alias ? 'alias' : 'unresolved', Patched: alias && x.files.some(d => patchedFor(f).has(d)) ? 'Y' : 'N' }); }
  }
  const n = f => new Set(rows.filter(f).map(r => r.File)).size, left = rows.filter(r => r.Kind === 'alias' && r.Patched === 'Y');
  return { rows, bad, stats: { witnesses: serving, alias: n(r => r.Kind === 'alias'), of_a_patched_building: n(r => r.Kind === 'alias' && r.Patched === 'Y'), stated: n(r => r.Kind === 'stated'), unresolved: n(r => r.Kind === 'unresolved'), left: new Set(left.map(r => r.File)).size, parse_fail: bad.length, files: files.length } };
}
const line = (s, moved) => '§SERVE_ALIAS witnesses=' + s.witnesses + ' alias=' + s.alias + ' of_a_patched_building=' + s.of_a_patched_building + ' moved=' + (moved || 0) + ' left=' + s.left + ' stated=' + s.stated + ' unresolved=' + s.unresolved + ' files_read=' + s.files + ' parse_fail=' + s.parse_fail;
module.exports = { sitesOf, count, line };
if (require.main === module) {
  const a = process.argv.slice(2), i = a.indexOf('--root'), r = count(path.resolve(i >= 0 ? a[i + 1] : path.join(__dirname, '..')));
  if (a.includes('--json')) console.log(JSON.stringify(r.rows, null, 1));
  else for (const x of r.rows.filter(x => x.Kind !== 'own name')) console.log('  ' + x.File + ':' + x.Line + ' serves ' + (x.Database || 'a database no literal names') + ' as ' + x.ServedAs + ' · ' + x.Kind + (x.Patched === 'Y' ? ' · the building HAS a patch the page never gets' : ''));
  r.bad.forEach(f => console.log('  does not parse: ' + f)); console.log(line(r.stats));
}
