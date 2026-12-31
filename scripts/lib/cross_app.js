// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md §SOC S1 (the direction ratchet). Witness: scripts/tests/witness_cross_app.js (W-CROSS-APP).
//   Read its log after every run: exit code is not evidence.
// ISSUE: the Viewer loads files of the ERP, the ERP files of the Viewer, common/ files of both: an edit in one app breaks another, and nothing said when one more file joined.
// RULE:  an app may use common/, never another app; common/ uses no app.
// WHAT:  read(root)  -> every file one app folder takes from another, from three places and never from a comment: the app's modules.json (`manifest`), its pages' <script src>
//                       and versioned assets (`page`), and the string literals of its parsed code, inline page scripts and import maps too (`code`): a path that names a file
//                       of the tree. The pieces of a path joined in one call (path.join(ROOT, 'erp', 'x.js')) are read as that path.
//        judge(root) -> those rows against the declared ones: a line {"question":"takes <file>"} of <app>/questions.json, the file that holds the writers contract.
//   The app folders are FOLDERS below; the two plugin folders hr_bim_asset/ and geomapping/ are judged like an app; the other folders of the repo are not.
//   A page opened (.html) or a download offered (.zip) is a link, not a file taken: counted apart. So is a path built at run time ('../erp/' + name): listed, never guessed.
// Dev-side only (required by scripts/gen_code_dict.js); nothing here is named by a page, a loader or sw.js.
'use strict';
const fs = require('fs'), path = require('path'), P = path.posix;
const PR = require('./page_refs.js');
const G = () => require('../gen_code_dict.js');   // lazy: it requires this file
const FOLDERS = ['viewer', 'modeller', 'erp', 'common', 'capex', 'nl', 'pdf', 'sql', 'hr_bim_asset', 'geomapping'];
const NOT_APP = /(?:^|\/)(?:tests|node_modules|locales|vendor)\//, LINK = /\.(?:html?|zip|md)$/i, NAMES_A_FILE = /\.\w{1,8}$/;
const BUILT = new RegExp('(?:^|/)(' + FOLDERS.filter(f => f !== 'common').join('|') + ')/(?:[\\w.-]+/)*$');   // a literal that stops at a folder of another app: the rest is added at run time
const SPEAKS = new RegExp('[/\'"`](?:' + FOLDERS.join('|') + ')[/\'"`]');   // a path into another app folder holds that folder's name: a source without one is not parsed
const questionOf = file => 'takes ' + file;
const folderOf = f => { const a = f.split('/')[0]; return f.includes('/') && FOLDERS.includes(a) ? a : null; };

/** Every string an ast holds, with where it stands: [{ text, pos, open }] (open = more is added to it at run time). The literals of one call that follow each other are also given joined by '/'. */
function strings(ast) {
  const out = [], add = (text, n, open) => { if (text && text.length < 300) out.push({ text, pos: n.range[0], open: !!open }); };
  const lit = n => n && n.type === 'Literal' && typeof n.value === 'string' ? n.value : n && n.type === 'TemplateLiteral' && n.quasis.length === 1 ? n.quasis[0].value.cooked : null;
  (function walk(n, parent) {
    const t = lit(n);
    if (t != null) add(t, n, parent && parent.type === 'BinaryExpression' && parent.operator === '+');
    else if (n.type === 'TemplateLiteral') n.quasis.forEach(q => add(q.value.cooked, q, true));
    if (n.type === 'CallExpression') for (let i = 0; i < n.arguments.length; i++) if (lit(n.arguments[i]) != null) { let j = i; const w = []; while (j < n.arguments.length && lit(n.arguments[j]) != null) w.push(lit(n.arguments[j++])); if (w.length > 1) add(w.join('/'), n.arguments[i]); i = j; }
    for (const k in n) { if (k === 'range' || k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c, n)); else if (v && typeof v.type === 'string') walk(v, n); }
  })(ast, null);
  return out;
}

/**
 * @param {string} root
 * @returns {{takes:{app:string,from:string,file:string,places:{file:string,line:number,how:string}[]}[], links:number, built:{file:string,line:number,text:string}[], sources:number, unparsed:string[], apps:string[]}}
 */
function read(root) {
  root = path.resolve(root);
  const TF = require('./tracked_files.js'), all = TF.workingFiles(root) || TF.trackedFiles(root), have = new Set(all), by = new Map(), links = new Set(), built = [], unparsed = []; let sources = 0;
  /** The file of the tree a path names: from the file's own folder, else from the root once the leading ../ are gone (a page's path is relative to the page, not to the script). */
  const find = (from, text) => { const t = text.split(/[?#]/)[0]; if (!NAMES_A_FILE.test(t) || /^[a-z][\w+.-]*:|^\/\/|\s/i.test(t)) { if (!/^\.{1,2}\//.test(t)) return null; }
    const here = P.normalize(P.join(P.dirname(from), t)), top = P.normalize(t).replace(/^(?:\.{1,2}\/|\/)+/, '');
    for (const c of t.startsWith('/') ? [top] : [here, top]) for (const x of [c, c + '.js', c + '.mjs']) if (have.has(x)) return x;
    return null; };
  const add = (from, to, line, how) => { const a = folderOf(from), b = to && folderOf(to); if (!a || !b || a === b || b === 'common') return;
    if (LINK.test(to)) { links.add(a + '|' + to); return; }
    const k = a + '|' + to, r = by.get(k) || { app: a, from: b, file: to, places: [] }; by.set(k, r);
    if (!r.places.some(p => p.file === from && p.line === line)) r.places.push({ file: from, line, how }); };
  const code = (file, src, text, off) => { if (!SPEAKS.test(text)) return; const body = text.startsWith('#!') ? '//' + text.slice(2) : text, ast = PR.parseJs(body); if (!ast) { unparsed.push(file); return; }
    const line = p => { let n = 1; for (let i = src.indexOf('\n'); i >= 0 && i < off + p; i = src.indexOf('\n', i + 1)) n++; return n; };
    for (const s of strings(ast)) { const m = s.open && BUILT.exec(s.text); if (m && m[1] !== folderOf(file)) built.push({ file, line: line(s.pos), text: s.text });
      const to = find(file, s.text); if (to && folderOf(to) !== folderOf(file)) add(file, to, line(s.pos), 'code'); } };
  for (const app of FOLDERS) {
    const mf = app + '/modules.json', text = have.has(mf) ? fs.readFileSync(path.join(root, mf), 'utf8') : '';
    if (text) { const lines = text.split('\n'); let j = {}; try { j = JSON.parse(text); } catch (e) { unparsed.push(mf); }
      for (const f of Object.keys(j.modules || {})) if (have.has(f)) add(mf, f, Math.max(1, lines.findIndex(l => l.includes('"' + f + '":')) + 1), 'manifest'); }
    for (const f of all.filter(x => x.startsWith(app + '/') && x.endsWith('.html') && !NOT_APP.test(x))) { sources++;
      const src = fs.readFileSync(path.join(root, f), 'utf8'), h = PR.readHtml(src), at = p => src.slice(0, p).split('\n').length;
      for (const t of h.tags.concat(h.hints, h.assets)) add(f, find(f, t.as), at(t.start), 'page');
      for (const b of h.inline) { const js = src.slice(b.start, b.end);
        if (/importmap/i.test(b.type)) { try { Object.values(JSON.parse(js).imports || {}).forEach(v => add(f, find(f, v), at(b.start), 'page')); } catch (e) { unparsed.push(f + ' (import map)'); } }
        else if (!b.type || /javascript|module/i.test(b.type)) code(f, src, js, b.start); } }
    const mine = all.filter(x => x.startsWith(app + '/'));   // a new file not yet added to git too
    for (const f of mine.length ? G().listFiles(root, app, mine) : []) { sources++; const src = fs.readFileSync(path.join(root, f), 'utf8'); code(f, src, src, 0); }
  }
  const takes = [...by.values()].sort((a, b) => FOLDERS.indexOf(a.app) - FOLDERS.indexOf(b.app) || (a.file < b.file ? -1 : 1));
  takes.forEach(t => t.places.sort((a, b) => (a.how === 'manifest') - (b.how === 'manifest') || (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line)));   // the code or the page that takes it first, the manifest's line last
  return { takes, links: links.size, built, sources, unparsed, apps: FOLDERS.filter(a => all.some(f => f.startsWith(a + '/'))) };
}

/** The files one app's questions.json declares: ["erp/bigdecimal.js", …] */
const declaredTakes = doc => (doc.questions || []).map(q => /^takes (\S+)$/.exec(String(q.question || ''))).filter(Boolean).map(m => m[1]);
/** @returns {{pairs:object[], stale:{app:string,file:string}[], links:number, built:object[], sources:number, unparsed:string[]}} pairs = the takes, each with `declared` */
function judge(root, got) {
  got = got || read(root); const said = new Map(FOLDERS.map(a => [a, new Set(declaredTakes(G().readQuestions(root, a).doc))]));
  const pairs = got.takes.map(t => Object.assign({}, t, { declared: said.get(t.app).has(t.file) })), used = new Set(pairs.map(t => t.app + '|' + t.file)), stale = [];
  for (const [app, files] of said) for (const file of files) if (!used.has(app + '|' + file)) stale.push({ app, file });
  return Object.assign({}, got, { pairs, stale });
}
/** Put a file on an app's list (a line of its questions.json). -> was it added? */
function declareTake(doc, file) { if (declaredTakes(doc).includes(file)) return false; (doc.questions = doc.questions || []).push({ question: questionOf(file) }); return true; }

const placeOf = t => t.places[0].file + ':' + t.places[0].line + (t.places.length > 1 ? ' and ' + (t.places.length - 1) + ' more' : '');
/** What a person reads when a new cross-app file fails. */
const undeclaredText = t => '  UNDECLARED cross-app file: ' + t.app + '/ takes ' + t.file + ' from ' + t.from + '/ (' + placeOf(t) + '). ' +
  (t.app === 'common' ? 'common/ uses no app' : 'An app uses common/, never another app') + ': put what is shared in common/ and take it from there (preferred). If it has to stay in ' + t.from + '/, add the line {"question":"' + questionOf(t.file) + '"} to ' +
  t.app + '/questions.json, run code-facts ratchet --accept cross_app_files --why "<reason>", and say why in the PR';
const staleText = s => '  UNUSED cross-app line: ' + s.app + '/ no longer takes ' + s.file + ': remove {"question":"' + questionOf(s.file) + '"} from ' + s.app + '/questions.json (the list only shrinks)';
const perPair = pairs => { const n = new Map(); for (const t of pairs) { const k = t.app + '<-' + t.from; n.set(k, (n.get(k) || 0) + 1); } return [...n].map(e => e.join('=')).join(' ') || '-'; };
const line = j => '§CODE_DICT_CROSS_APP files=' + j.pairs.length + ' undeclared=' + j.pairs.filter(p => !p.declared).length + ' unused_lines=' + j.stale.length + ' (' + perPair(j.pairs) + ') links_not_counted=' + j.links + ' built_at_run_time_not_judged=' + j.built.length + ' sources=' + j.sources + ' unparsed=' + j.unparsed.length;
const lines = j => j.pairs.filter(p => !p.declared).map(undeclaredText).concat(j.stale.map(staleText), line(j));
/** The dictionary's table: one row per file and the app that takes it (File, Line = the first place; TakenBy = every one). */
const COLS = ['CF_CrossApp_ID', 'Name', 'App', 'TakesFrom', 'File', 'Line', 'How', 'Places', 'TakenBy', 'IsDeclared'];
const table = j => ((j && j.pairs) || []).map((t, i) => ({ CF_CrossApp_ID: i + 1, Name: t.file, App: t.app, TakesFrom: t.from, File: t.places[0].file, Line: t.places[0].line, How: [...new Set(t.places.map(p => p.how))].join(', '), Places: t.places.length, TakenBy: t.places.map(p => p.file + ':' + p.line).join(', '), IsDeclared: t.declared ? 'Y' : 'N' }));
module.exports = { FOLDERS, read, judge, declaredTakes, declareTake, questionOf, undeclaredText, staleText, line, lines, perPair, table, COLS };
