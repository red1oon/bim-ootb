#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — the builder of the command table behind the "Ribbon layout" (prompts/SPEC_REVIT_LENS.md §2a, §3). Read the log after every run.
 * Names and places of commands come from Autodesk's public Revit 2024 help and are never typed here; only state.json is kept by hand.
 *   node modeller/tools/build_revit_lens.js                    build modeller/revit_lens.json from the three source files
 *   node modeller/tools/build_revit_lens.js --check            the tracked table is what the sources give (writes nothing)
 *   node modeller/tools/build_revit_lens.js --extract [CACHE]  read the cached help pages again into revit_lens/help_2024.json
 *   node modeller/tools/build_revit_lens.js --fetch [CACHE]    fill the cache (about 4,000 small pages, a few at a time; a page already there is not asked for again)
 */
'use strict';
/* global Buffer */
const fs = require('fs'), path = require('path'), os = require('os');
const DIR = path.join(__dirname, 'revit_lens'), OUT = path.join(__dirname, '..', 'revit_lens.json'), arg = process.argv.slice(2);
const CACHE = arg[1] || path.join(os.homedir(), '.cache/revit_help_2024'), HOST = 'https://help.autodesk.com';
// the user help; left out: What's New, API, Dynamo, installation, troubleshooting, release notes
const BOOKS = ['Revit-DocumentPresent', 'Revit-Model', 'Revit-ArchDesign', 'Revit-StructEng', 'Revit-MEPEng', 'Revit-Customize', 'Revit-Collaborate', 'Revit-GetStarted', 'Revit-Analyze', 'Revit-GDiR', 'Revit-CarbonInsights', 'Revit-HaveYouTried', 'Revit-Cloud'];
const read = f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')), slug = s => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Fill the cache with the help pages of BOOKS, three at a time. */
async function fetchHelp() {
  fs.mkdirSync(path.join(CACHE, 'pages'), { recursive: true }); const toc = path.join(CACHE, 'toctree.json');
  if (!fs.existsSync(toc)) fs.writeFileSync(toc, Buffer.from(await (await fetch(HOST + '/view/RVT/2024/ENU/data/toctree.json')).arrayBuffer()));
  const seen = new Set(), walk = n => { if (n.ln) seen.add(n.ln); (n.children || []).forEach(walk); }; JSON.parse(fs.readFileSync(toc, 'utf8')).books.forEach(walk);
  const todo = [...seen].filter(l => BOOKS.includes(l.split('/')[4]) && l.endsWith('.htm')); let i = 0, got = 0, had = 0, bad = 0;
  const one = async () => { while (i < todo.length) { const l = todo[i++], f = path.join(CACHE, 'pages', l.split('/')[4] + '__' + path.basename(l)); if (fs.existsSync(f)) { had++; continue; }
    try { const r = await fetch(HOST + l); if (!r.ok) throw new Error(r.status); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); got++; } catch (e) { bad++; } await new Promise(r => setTimeout(r, 250)); } };
  await Promise.all([one(), one(), one()]); console.log('§REVIT_LENS_FETCH pages=' + todo.length + ' got=' + got + ' had=' + had + ' failed=' + bad + ' verdict=' + (bad ? 'INCOMPLETE' : 'OK')); return bad ? 1 : 0;
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', reg: '', trade: '' }, A = '\u25b8', PIC = '\u25a3';
const plain = t => t.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : e in ENT ? ENT[e] : m);
/** The command paths a help page states: "X tab ▸ Y panel ▸ (Z drop-down ▸) ▣ (Name)". @returns {{tab,panel,drop,name}[]} */
function pathsOf(html) {
  const out = [], text = plain(html.replace(/<span[^>]*glyphArrow[^>]*>[\s\S]*?<\/span>/g, A).replace(/<\/(li|p|div|td|dd|dt|h\d|tr)>|<br\s*\/?>|<(li|p|div|td|ul|ol)\b[^>]*>/g, '\n').replace(/<img[^>]*>/g, PIC).replace(/<[^>]+>/g, ''));
  for (let line of text.split('\n')) { line = line.replace(/\s+/g, ' ').trim(); if (!line.includes(A)) continue;
    const re = /((?:Modify \| ?)?[A-Z][^.,;:\u25b8()]*?) tab ?\u25b8 ?([^\u25b8.;]*?) panel(?: title)? ?\u25b8 ?((?:[^\u25b8]*? drop-down(?: list)? ?\u25b8 ?)*)(.*?)(?=(?:Modify \| ?)?[A-Z][^.,;:\u25b8()]*? tab ?\u25b8|$)/g; let m;
    while ((m = re.exec(line))) { const clean = s => s.replace(/\u25a3/g, '').replace(/\s+/g, ' ').trim();
      const tab = clean(m[1]).replace(/^.*\b(?:[Cc]lick|[Oo]n the|[Ss]elect|[Uu]se|[Tt]he) (?=[A-Z])/, ''), n = m[4].match(/^ ?\u25a3? ?\(((?:[^()]|\([^)]*\))*)\)/);
      let name = clean(n ? n[1] : m[4].replace(/\u25a3/g, '').trim().split(/[.,;:()]| to | and | \u25b8/)[0]), drop = clean(m[3]).replace(/ ?\u25b8 ?$/, '').split(A).pop().replace(/ drop-down(?: list)?/, '').trim();
      if (name.includes(A)) { const q = name.split(A).map(s => s.trim()); name = q.pop(); drop = q.pop().replace(/ drop-down$/, ''); }
      out.push({ tab, panel: clean(m[2]), drop, name }); } }
  return out;
}

/** Cached pages → help_2024.json: the paths on the main tabs, one row each with the pages that state it; the rest only counted. */
function extract() {
  const face = read('face_2024.json'), main = new Map(face.tabs.map(t => [slug(t), t])), dir = path.join(CACHE, 'pages'), rows = new Map(), apart = { contextual: new Set(), other: new Set() }; let nameless = 0, stated = 0;
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []; if (!files.length) { console.log('§REVIT_LENS_EXTRACT pages=0 verdict=INCONCLUSIVE (no cache at ' + dir + ': --fetch first)'); return 2; }
  for (const f of files) for (const p of pathsOf(fs.readFileSync(path.join(dir, f), 'utf8'))) { stated++;
    if (!p.name || !p.panel || p.name.length > 60 || /drop-down|dialog launcher/i.test(p.name)) { nameless++; continue; }
    const tab = main.get(slug(p.tab)) || main.get(slug(face.tab_alias[p.tab] || '')), k = [tab || p.tab, p.panel, p.drop, p.name].map(slug).join('/');
    if (!tab) { (/^Modify/.test(p.tab) ? apart.contextual : apart.other).add(k); continue; }
    if (!rows.has(k)) rows.set(k, { tab, panel: p.panel, drop: p.drop, name: p.name, pages: new Set() }); rows.get(k).pages.add(f.split('__')[1].replace(/\.htm$/, '')); }
  const L = [...rows.keys()].sort().map(k => { const r = rows.get(k); return { tab: r.tab, panel: r.panel, drop: r.drop, name: r.name, pages: [...r.pages].sort().slice(0, 3), n: r.pages.size }; });
  const o = { source: HOST + '/view/RVT/2024/ENU', release: '2024', pages_read: files.length, apart: { contextual: apart.contextual.size, other_tabs: apart.other.size }, rows: L };
  fs.writeFileSync(path.join(DIR, 'help_2024.json'), JSON.stringify(o).replace(/\{"tab"/g, '\n{"tab"') + '\n');
  console.log('§REVIT_LENS_EXTRACT pages=' + files.length + ' paths=' + stated + ' without_a_name=' + nameless + ' rows=' + L.length + ' contextual=' + apart.contextual.size + ' other_tabs=' + apart.other.size + ' verdict=' + (L.length ? 'OK' : 'INCONCLUSIVE')); return 0;
}

/** The three source files → the table. A row that fits nowhere is an error, never dropped silently. */
function table() {
  const help = read('help_2024.json'), face = read('face_2024.json'), st = read('state.json'), err = [], rows = [], by = new Map();
  const add = r => { r.id = [r.tab, r.panel, r.drop, r.name].filter(Boolean).map(slug).join('/'); if (by.has(r.id)) return by.get(r.id); by.set(r.id, r); rows.push(r); return r; };
  const alias = face.alias || {}, key = h => [h.tab, h.panel, h.drop, h.name].map(slug).join('/'), src = {};
  for (const h of help.rows) { const k = key(h), to = alias[k]; if (to === null) continue; (src[to || k] = src[to || k] || []).push(h); }
  for (const tab of face.tabs) { const F = face.faces[tab], used = new Set(); let o = 0;
    const take = k => { used.add(k); const L = src[k] || []; return { stated: L.reduce((a, h) => a + h.n, 0), pages: [...new Set(L.flatMap(h => h.pages))].slice(0, 3) }; };
    if (F) for (const P of F) for (const it of P.items) { const b = { tab, panel: P.panel, order: 0, big: !!it.big, icon: it.icon, size: it.size, mute: it.mute };
      if (!it.drop) { add(Object.assign(b, { drop: '', name: it.name, order: ++o }, take([tab, P.panel, '', it.name].map(slug).join('/')))); continue; }
      const pre = [tab, P.panel, it.name].map(slug).join('/') + '/', kids = it.drop.map(n => [n, pre + slug(n)]); Object.keys(src).filter(k => k.startsWith(pre) && !kids.some(q => q[1] === k)).forEach(k => err.push('the help places ' + k + ' in a drop-down whose face does not list it'));
      kids.forEach(([n, k]) => add({ tab, panel: P.panel, drop: it.name, name: n, order: ++o, big: !!it.big, icon: it.icon, size: it.size, mute: it.mute, ...take(k) })); }
    for (const k of Object.keys(src).filter(k => k.startsWith(slug(tab) + '/') && !used.has(k))) { const h = src[k][0]; const away = (face.elsewhere || []).includes(k); if (F && !away) { err.push('the help places ' + k + ' on a tab whose face does not show it'); continue; }
      add(Object.assign({ tab, panel: h.panel, drop: h.drop, name: h.name, order: null, big: false, away }, take(k))); } }
  for (const r of rows) { const s = st.rows[r.id]; const away = r.away; delete r.away; r.state = s ? s.state : face.faces[r.tab] && !away ? 'none' : 'unjudged'; r.does = s ? s.does : ''; if (s) for (const k of ['ours', 'witness', 'since']) if (s[k]) r[k] = s[k];
    if (face.faces[r.tab] && !s && !away) err.push('no state for ' + r.id); if ((r.state === 'have' || r.state === 'partly') && !(r.ours && r.witness)) err.push(r.id + ' is lit with no tool or no witness');
    if (r.witness && !fs.existsSync(path.join(__dirname, '..', '..', r.witness))) err.push(r.id + ': no such witness ' + r.witness); }
  for (const id of Object.keys(st.rows)) if (!by.has(id)) err.push('state.json holds ' + id + ', which is no command');
  // A tab with a verdict and no face is counted here and not drawn: its rows stay out of the page's table (no icon; a lit one would take its tool out of our box, which the tab does not show).
  const n = s => rows.filter(r => r.state === s).length, icons = read('lucide.json').icons, L = rows.filter(r => r.state !== 'unjudged' && face.faces[r.tab]);
  L.forEach(r => { if (!icons[r.icon]) err.push(r.id + ': no icon ' + r.icon); });
  // the page gets the rows of the tabs that have a face, without their source pages, and only the number of the others (help_2024.json holds every row and its pages)
  const lean = L.map(r => { const q = Object.assign({}, r); delete q.pages; delete q.stated; for (const k of ['drop', 'big']) if (!q[k]) delete q[k]; return q; });
  return { err, rows, out: { release: help.release, source: help.source, tabs: face.tabs.map(t => ({ name: t, judged: !!face.faces[t], n: rows.filter(r => r.tab === t).length })), panels: Object.fromEntries(Object.entries(face.faces).map(([t, F]) => [t, F.map(P => P.panel)])), icons: Object.fromEntries([...new Set(L.map(r => r.icon).concat('undo-2', 'redo-2'))].sort().map(k => [k, icons[k]])), rows: lean },
    line: 'commands=' + rows.length + ' tabs=' + face.tabs.length + ' judged=' + (rows.length - n('unjudged')) + ' have=' + n('have') + ' partly=' + n('partly') + ' none=' + n('none') + ' not_planned=' + n('not-planned') + ' unjudged=' + n('unjudged') + ' drawn=' + L.length };
}
const text = o => JSON.stringify(o).replace(/\{"tab"/g, '\n{"tab"') + '\n';

module.exports = { pathsOf, table, text, OUT };
if (require.main === module) (async () => {
  if (arg[0] === '--fetch') process.exit(await fetchHelp()); if (arg[0] === '--extract') process.exit(extract());
  const T = table(); T.err.forEach(e => console.log('§REVIT_LENS_TABLE ERROR ' + e)); const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text(T.out);
  if (arg[0] !== '--check' && !T.err.length) fs.writeFileSync(OUT, text(T.out));
  const v = !T.rows.length ? 'INCONCLUSIVE' : T.err.length || (arg[0] === '--check' && !same) ? 'FAIL' : 'PASS';
  console.log('§REVIT_LENS_TABLE ' + T.line + ' errors=' + T.err.length + (arg[0] === '--check' ? ' tracked_file=' + (same ? 'same' : 'STALE') : ' bytes=' + (T.err.length ? 0 : fs.statSync(OUT).size)) + ' verdict=' + v); process.exit(v === 'PASS' ? 0 : 1);
})();
