#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md §CI-NEXT item 2 (V1). Issue: bim-ootb #4469. Witness: devtools/code-facts/tests/witness_verdict_count.js.
// ISSUE: a witness that prints no verdict line is judged by its exit code alone (NO-VERDICT, or PASS from_exit): it cannot say that it judged nothing. Nobody knew how many there are.
// WHAT:  reads every tracked witness_*.js with the parser. It states a verdict when a STRING of it, or of a helper it requires (followed through), holds what
//        witness_kit/results.js reads: `verdict=` or `_VERDICT `. A comment does not count. A file that does not parse is counted as without one, and named.
// USE:   node scripts/count_witness_verdicts.js [--root DIR] [--list]   -> §WITNESS_VERDICTS witnesses=N with=N without=N ; --list: one §WITNESS_NO_VERDICT line each
'use strict';
const fs = require('fs'), path = require('path'), K = path.join(__dirname, '..', 'witness_kit');
const { trackedFiles } = require('./lib/tracked_files.js');
const espree = require(require(path.join(K, 'paths.js')).nodeModule('espree'));
const STATES = /verdict=|_VERDICT(\s|$)/, WITNESS = /(^|\/)witness_[\w.-]+\.js$/;
// globalReturn: Node runs a script as a function body, so a top-level return is valid
const parse = src => { for (const sourceType of ['script', 'module']) { try { return espree.parse(src, { ecmaVersion: 'latest', sourceType, allowHashBang: true, ecmaFeatures: { globalReturn: sourceType === 'script' } }); } catch (e) { /* the other kind */ } } return null; };
const each = (n, f) => { if (!n || typeof n.type !== 'string') return; f(n); for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && each(c, f)); else if (v && typeof v.type === 'string') each(v, f); } };

/** One file: does one of its strings state a verdict, and what does it require (each as the literal parts of the argument, joined). null = does not parse. */
function factsOf(src) {
  const ast = parse(src); if (!ast) return null;
  let states = false; const needs = [];
  each(ast, n => {
    const s = n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateElement' ? n.value.cooked : null;
    if (s && STATES.test(s)) states = true;
    if (n.type === 'CallExpression' && n.callee.name === 'require' && n.arguments[0]) { const parts = []; each(n.arguments[0], x => { if (x.type === 'Literal' && typeof x.value === 'string') parts.push(x.value); }); if (parts.length) needs.push(parts.join('/')); }
  });
  return { states, needs };
}
/** The tracked file a require names: relative to the asking file, else the one file whose path ends with it (require(path.join(ROOT, 'witness_kit', 'contract.js'))). */
function resolve(from, need, set, all) {
  const withJs = p => set.has(p) ? p : set.has(p + '.js') ? p + '.js' : set.has(p + '/index.js') ? p + '/index.js' : null;
  if (need.startsWith('.')) { const hit = withJs(path.posix.normalize(path.posix.join(path.posix.dirname(from), need))); if (hit) return hit; }
  const tail = need.replace(/^(\.\.?\/)+/, ''); if (!tail.includes('/') && !need.startsWith('.')) return null;   // a package name
  const ends = all.filter(f => ('/' + f).endsWith('/' + tail) || ('/' + f).endsWith('/' + tail + '.js'));
  return ends.length === 1 ? ends[0] : ends.find(f => path.posix.dirname(f) === path.posix.dirname(from)) || null;
}
function count(root) {
  const all = trackedFiles(root).filter(f => /\.js$/.test(f) && !/(^|\/)node_modules\//.test(f)), set = new Set(all), cache = new Map();
  const facts = f => { if (!cache.has(f)) { let s = null; try { s = fs.readFileSync(path.join(root, f), 'utf8'); } catch (e) { /* gone */ } cache.set(f, s == null ? null : factsOf(s)); } return cache.get(f); };
  const states = (f, seen) => { const x = facts(f); if (!x) return false; if (x.states) return true;
    return x.needs.some(n => { const h = resolve(f, n, set, all); if (!h || seen.has(h) || WITNESS.test(h)) return false; seen.add(h); return states(h, seen); }); };   // another witness's verdict is not this one's
  const witnesses = all.filter(f => WITNESS.test(f) && !f.startsWith('witness_kit/')), without = [], unparsed = [];
  for (const f of witnesses) { if (!facts(f)) unparsed.push(f); if (!states(f, new Set([f]))) without.push(f); }
  return { witnesses, without, unparsed };
}
module.exports = { count, factsOf, resolve };
if (require.main === module) {
  const i = process.argv.indexOf('--root'), r = count(i >= 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..'));
  if (process.argv.includes('--list')) r.without.forEach(f => console.log('§WITNESS_NO_VERDICT ' + f + (r.unparsed.includes(f) ? ' (does not parse)' : '')));
  console.log('§WITNESS_VERDICTS witnesses=' + r.witnesses.length + ' with=' + (r.witnesses.length - r.without.length) + ' without=' + r.without.length + ' unparsed=' + r.unparsed.length);
}
