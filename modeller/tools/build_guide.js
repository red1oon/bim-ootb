#!/usr/bin/env node
// ⚠ DO NOT REMOVE — modeller/tools/build_guide.js: BUILD modeller/help/guide.json, the Modeller User Guide as the Help panel shows it. Spec: bim-compiler prompts/VOCAB_MESSAGE_CATALOG.md §14.5.4.
// READ THE §GUIDE_BUILD LINES after a run; an exit code is not evidence. The file is generated from docs/ModellerGuide.md, never edited by hand: re-run after a guide edit.
//   source  — git show origin/master:docs/ModellerGuide.md in ~/bim-compiler (as erp/tools/build_help_pack.js reads its guide), or --guide <file.md>
//   html    — `python3 -m markdown` with the docs site's own extensions (mkdocs.yml), so every anchor is the published one
//   section — one per heading (h1-h4), its own words up to the next heading. Only the presentation changes: pictures and drawings are left out (the page has them), a table row
//             becomes a paragraph (first cell, then each further cell after its column's own heading: the panel is 238 px wide), links become absolute.
// Usage: node modeller/tools/build_guide.js [--guide <file.md>] [--check]     --check writes nothing and exits 1 when the shipped file differs
'use strict';
/* global Buffer */
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const OUT = path.join(__dirname, '..', 'help', 'guide.json');
const FILE = 'docs/ModellerGuide.md', GUIDE = 'https://red1oon.github.io/BIMCompiler/ModellerGuide/';
const EXT = ['tables', 'footnotes', 'admonition', 'attr_list', 'md_in_html', 'toc'];
const log = (s) => console.log('§GUIDE_BUILD ' + s);

function readGuide() {
  const i = process.argv.indexOf('--guide'); if (i > 0) return fs.readFileSync(process.argv[i + 1], 'utf8');
  return cp.execFileSync('git', ['-C', path.join(os.homedir(), 'bim-compiler'), 'show', 'origin/master:' + FILE], { encoding: 'utf8', maxBuffer: 1 << 26 });
}
const blobOf = (text) => { const b = Buffer.from(text, 'utf8'); return crypto.createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex'); };   // git's own name for this text
function toHtml(text) {
  return cp.execFileSync('python3', ['-m', 'markdown'].concat(...EXT.map((x) => ['-x', x])), { input: text, encoding: 'utf8', maxBuffer: 1 << 26 });
}
const tidy = (s) => s.replace(/\s+/g, ' ').trim();
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const plain = (html) => tidy(unesc(html.replace(/<[^>]*>/g, ' ')));
function link(href) {   // a link of the guide's own page source -> the published address
  if (/^https?:|^mailto:/.test(href)) return href;
  if (href[0] === '#') return GUIDE + href;
  return new URL(href.replace(/(^|\/)index\.md/, '$1').replace(/\.md(?=#|$)/, '/'), GUIDE.replace(/[^/]+\/$/, '')).href;
}
const KEEP = { p: 'p', li: 'li', ul: 'ul', ol: 'ol', blockquote: 'blockquote', strong: 'b', em: 'i', code: 'code', pre: 'pre', br: 'br', b: 'b', i: 'i' };
function clean(html) {
  let h = html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<img\b[^>]*>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<hr\s*\/?>/g, '');
  h = h.replace(/<table>([\s\S]*?)<\/table>/g, (m, t) => {
    const cells = (tr) => [...tr.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((x) => x[1].trim()), rows = [...t.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((x) => cells(x[1])), head = rows.shift() || [];
    return rows.map((r) => '<p>' + r.map((c, i) => (i && c ? '<br />' + (plain(head[i] || '') ? '<em>' + head[i] + ':</em> ' : '') : '') + c).join('') + '</p>').join('\n');
  });
  const open = [];
  h = h.replace(/<(\/?)([a-zA-Z][\w-]*)\b([^>]*)>/g, (m, end, tag, attrs) => {
    const t = tag.toLowerCase();
    if (t === 'a') { if (end) return open.pop() ? '</a>' : ''; const x = attrs.match(/href="([^"]*)"/); open.push(!!x); return x ? '<a href="' + link(unesc(x[1])).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '">' : ''; }
    if (KEEP[t]) return '<' + end + KEEP[t] + '>';
    if (/^(div|span|details|summary|sup|section|figure|figcaption)$/.test(t)) return '';
    return m.replace(/</g, '&lt;').replace(/>/g, '&gt;');   // not HTML: a word the guide wrote in angle brackets
  });
  let was; do { was = h; h = h.replace(/<(p|li|b|i|blockquote|ul|ol)>\s*<\/\1>/g, ''); } while (h !== was);
  return tidy(h).replace(/> (?=<(?:p|ul|ol|li|blockquote|\/ul|\/ol|\/li|\/blockquote)\b)/g, '>');
}
function build(text) {
  const html = toHtml(text), re = /<h([1-4]) id="([^"]*)"[^>]*>([\s\S]*?)<\/h\1>/g, hs = []; let m;
  while ((m = re.exec(html))) hs.push({ a: m[2], n: tidy(unesc(m[3].replace(/<[^>]*>/g, ''))), l: +m[1], s: m.index, e: re.lastIndex });
  if (!hs.length) throw new Error('no heading in the guide');
  return { spec: 'bim-compiler prompts/VOCAB_MESSAGE_CATALOG.md §14.5.4', guide: GUIDE, src: { file: FILE, blob: blobOf(text) },
    sections: hs.map((h, i) => ({ a: h.a, n: h.n, l: h.l, h: clean(html.slice(h.e, i + 1 < hs.length ? hs[i + 1].s : html.length)) })) };
}
module.exports = { build, readGuide, plain, GUIDE, FILE, OUT };
if (require.main === module) {
  const g = build(readGuide()), text = JSON.stringify(g) + '\n', words = g.sections.filter((s) => plain(s.h)).length;
  log('sections=' + g.sections.length + ' with-words=' + words + ' levels=' + [1, 2, 3, 4].map((l) => g.sections.filter((s) => s.l === l).length).join('/') + ' bytes=' + Buffer.byteLength(text) + ' gzip=' + require('zlib').gzipSync(text).length + ' src=' + g.src.blob.slice(0, 12));
  if (process.argv.includes('--check')) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text; log('check ' + (same ? 'same' : 'DIFFERS')); process.exit(same ? 0 : 1); }
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, text); log('written ' + path.relative(path.join(__dirname, '..', '..'), OUT));
}
