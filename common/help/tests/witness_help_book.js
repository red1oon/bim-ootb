// ⚠ DO NOT REMOVE — W-HELP-BOOK (bim-compiler prompts/VOCAB_MESSAGE_CATALOG.md §14.5.4). READ THE LOG (common/help/tests/logs/witness_help_book*.log); an exit code is not evidence.
// PROVES: common/help/help_panel.js the guide rows and their search, modeller/tools/build_guide.js the generated file
// ISSUE it proves or disproves: "a person in the Modeller asks the Help panel about a tool the guide describes and gets nothing from the guide".
// Method: the REAL modeller.html in headless Chromium, no outside network; what the person SEES is read from the panel (rows, text, links). N is counted HERE from docs/ModellerGuide.md (its heading lines),
// never from the built file, so a thin file cannot pass.
//   B1 every section is listed when the guide's rows are opened from the top, in the guide's order          B2 every section is found by its own heading; clicked, it shows its own words and links to its place on the page
//   B3 every section with words is found by the first words of its own text (first 5 rows) and shows them   B4 questions a person types: the section that answers is in the first 5 rows and on screen without scrolling
//   B5 guide.json is not fetched before the panel opens, once after                                         B6 one visit, Help never opened, server gone: the panel still lists every section
//   B7 the shipped file is what the build makes from the guide now                                          B8 opening a row does not move it under the hand; a nonsense word finds nothing
// Red controls: HB_ROOT=<a checkout of main> (0 sections: FAIL) · HB_BREAK=drop (one section taken out of the served file: B1-B3 FAIL) · HB_BREAK=nopassage (a body hit shows no words: B3 FAIL).
// Run: node common/help/tests/witness_help_book.js   (the guide: --guide <file.md>, default origin/master of ~/bim-compiler)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { Witness } = require('../../../witness_kit/contract.js');
const HERE = path.join(__dirname, '..', '..', '..'), ROOT = process.env.HB_ROOT || HERE, BR = process.env.HB_BREAK || '';
const { chromium } = require(process.env.PW || path.join(os.homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright'));
const LOGD = path.join(__dirname, 'logs'); fs.mkdirSync(LOGD, { recursive: true });
const LOGF = path.join(LOGD, 'witness_help_book' + (process.env.HB_ROOT ? '_main' : '') + (BR ? '_break_' + BR : '') + '.log'); fs.writeFileSync(LOGF, '');
const say = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); };
const G = require('../../../modeller/tools/build_guide.js');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.sql': 'text/plain' };
const TOP = 5;
// what a person types -> the section (start of its heading) that answers. Written from the guide before the first run.
const ASK = [['stair', 'Stair —'], ['how do I draw a wall', 'Wall —'], ['hip roof', 'Roof —'], ['copy a door into a wall', 'Copy into wall'], ['cut seems to do nothing', 'Troubleshooting'], ['wall stands far below the building', 'Troubleshooting'],
  ['how do I join two walls', 'Levels and corners'], ['railing', 'Railings that grow'], ['which level does a wall stand on', 'Wall —'], ['open a rvt file', 'Revit files'], ['how much does my edit cost', 'See what your edit costs'], ['send to erp', 'Send it to ERP'],
  ['sheets as pdf', 'Sheets —'], ['room area', 'Room —'], ['rotate', 'Rotate'], ['how do I draw a roof', 'Roof —'], ['how do I make a stair', 'Stair —'], ['how do I export to ifc', 'IFC —'], ['how do I save', 'Save'], ['how do I open my own building', 'Open your own building'], ['check ids file', 'Check against an IDS file'], ['delete', 'Delete'], ['update ready', 'Troubleshooting']];

// ── the guide, read here on its own: heading lines outside code fences and drawings, and each section's first words ──
const norm = (s) => String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const unmark = (s) => s.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]*>/g, '').replace(/[*`]/g, '');
const slug = (s) => s.normalize('NFKD').replace(/[^\x00-\x7f]/g, '').replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/[-\s]+/g, '-');
function readSections(md) {
  const out = []; let fence = false, svg = false, seen = {};
  md.split('\n').forEach((ln) => {
    if (/^```/.test(ln)) { fence = !fence; return; }
    if (/<svg/.test(ln)) svg = true; if (svg) { if (/<\/svg>/.test(ln)) svg = false; return; }
    const h = !fence && ln.match(/^(#{1,4}) (.+)$/);
    if (h) { const n = unmark(h[2]).trim(); let a = slug(n); if (seen[a]) a += '_' + seen[a]++; else seen[a] = 1; out.push({ a, n, l: h[1].length, body: [] }); return; }
    if (out.length) out[out.length - 1].body.push(ln);
  });
  out.forEach((s) => {   // the first run of plain words: a paragraph, a step or a table row; no picture, no rule, no table head
    const paras = []; let cur = '';
    s.body.concat(['']).forEach((ln, i) => { const row = /^\|/.test(ln), t = ln.trim();
      if (!t || row || /^(---|!\[|>|[-*] |\d+\. )/.test(t)) { if (cur) paras.push(cur); cur = ''; }
      if (row) { if (!/^\|[-| :]+\|$/.test(t) && !/^\|[-| :]+\|$/.test((s.body[i + 1] || '').trim())) paras.push(unmark(t).split('|').map((x) => x.trim()).filter(Boolean).sort((x, y) => y.length - x.length)[0] || ''); return; }
      if (t && !/^(---|!\[)/.test(t)) cur += (cur ? ' ' : '') + unmark(t.replace(/^(>|[-*] |\d+\. )\s*/, '')); });
    const w = paras.map((p) => norm(p).split(' ')).find((x) => x.length >= 4); s.first = w ? w.slice(0, 10).join(' ') : '';
    const nw = (x) => x.trim().split(/\s+/).length, p = paras.find((x) => nw(x) >= 6 && norm(x)) || paras.slice().sort((q, r) => nw(r) - nw(q)).find((x) => norm(x).split(' ').length >= 4) || '', raw = p.split(/\s+/); let k = 0; while (k < raw.length && norm(raw.slice(0, k + 1).join(' ')).split(' ').length <= 10) k++; s.typed = raw.slice(0, k).join(' '); s.first = norm(s.typed);   // typed as the guide writes it: its first paragraph of six words or more, counted as a person types them (GEOM_GRID_MOVE is one)
  });
  return out;
}

const pageFns = () => {
  const N = (s) => String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const list = () => document.getElementById('cmd-list');
  const rows = () => [...document.querySelectorAll('#cmd-palette .cmd-row')];
  const name = (r) => (r.firstChild ? r.firstChild.textContent : '').replace(/\s+/g, ' ').trim();
  const under = (r) => { const d = r.nextElementSibling; return d && !d.classList.contains('cmd-row') && d.style.display !== 'none' ? d : null; };
  const type = (v) => { const i = document.getElementById('cmd-search'); i.value = v; i.dispatchEvent(new Event('input')); };
  const seen = (r) => { const a = r.getBoundingClientRect(), b = list().getBoundingClientRect(); return a.height > 0 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1; };
  const at = (n) => rows().findIndex((r) => r.hasAttribute('data-book') && N(name(r)) === n);   // the guide's row, not a toolbar row of the same name ("Move")
  const bookRows = () => rows().filter((r) => r.hasAttribute('data-book'));
  window.__hb = { N, sleep, rows, bookRows, name, under, type, seen, at };
};

async function serve(root) {
  const hits = [], s = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); hits.push(p);
    fs.readFile(path.join(root, p), (e, b) => { if (e) { r.writeHead(404); r.end(); return; }
      if (BR === 'drop' && /\/help\/guide\.json$/.test(p)) { const j = JSON.parse(b); j.sections = j.sections.filter((x) => !/^stair-/.test(x.a)); b = JSON.stringify(j); }
      if (BR === 'nopassage' && /\/help\/help_panel\.js$/.test(p)) b = String(b).replace("return best ? best.html : '';", "return '';");
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  return { hits, base: 'http://127.0.0.1:' + s.address().port, close: () => new Promise((ok) => { s.close(ok); s.closeAllConnections(); }) };
}
const ready = (pg) => pg.waitForFunction('window.__sceneReady === true && window.HelpPanel && window.HelpQuery && document.getElementById("m-help")', null, { timeout: 180000 });
async function openHelp(pg) { await pg.evaluate(() => document.getElementById('m-help').click()); await pg.waitForSelector('#cmd-search', { timeout: 30000 }); await pg.waitForTimeout(700); }
// open the guide's rows from the top, one click at a time, until nothing new appears; the names in the order they stand
const openAll = (want) => (async () => {
  const H = window.__hb, W = new Set(want), done = new Set(); let guard = 0;
  const root = H.rows()[0]; if (!root) return { root: '', names: [] };
  const rootName = H.name(root); root.click(); await H.sleep(50);
  for (;;) { const r = H.bookRows().find((x) => W.has(H.N(H.name(x))) && !done.has(H.N(H.name(x)))); if (!r || guard++ > 300) break; done.add(H.N(H.name(r))); r.click(); await H.sleep(5); }
  return { root: rootName, names: H.bookRows().map((x) => H.N(H.name(x))).filter((x) => W.has(x)) };
})();

(async () => {
  let md; const gi = process.argv.indexOf('--guide');
  try { md = gi > 0 ? fs.readFileSync(process.argv[gi + 1], 'utf8') : G.readGuide(); } catch (e) { say('§WITNESS_HELP_BOOK verdict=INCONCLUSIVE — the guide cannot be read: ' + String(e.message).split('\n')[0]); process.exit(2); }
  const S = readSections(md), want = S.map((s) => norm(s.n)); let extra = 0, bad = 0, inc = 0;
  const chk = (id, ok, m) => { extra++; if (!ok) bad++; say('  ' + (ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const srv = await serve(ROOT), br = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] });
  say('§HELP_BOOK_WITNESS start root=' + ROOT + ' guide-sections=' + S.length + ' with-words=' + S.filter((s) => s.first).length + ' chromium=' + br.version() + (BR ? ' HB_BREAK=' + BR : ''));
  const rowsOut = S.map((s) => ({ a: s.a, n: s.n, first: s.first, typed: s.typed, listed: false, nameRank: 0, opened: false, link: '', wordRank: 0, shown: false }));
  try {
    const ctx = await br.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' }), pg = await ctx.newPage(), errs = [], logs = [];
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 160))); pg.on('console', (m) => { const t = m.text(); if (/§HELP_BOOK/.test(t)) logs.push(t); });
    await pg.addInitScript(pageFns);
    await pg.goto(srv.base + '/modeller/modeller.html', { waitUntil: 'load', timeout: 120000 }); await ready(pg); await pg.waitForTimeout(1500);
    const guideHits = () => srv.hits.filter((p) => /\/help\/guide\.json$/.test(p)).length, before = guideHits();
    await openHelp(pg);
    chk('B5', before === 0 && guideHits() === 1, 'guide.json fetched ' + before + ' times before the panel was opened, ' + guideHits() + ' after; ' + (logs.find((l) => /_LOAD/.test(l)) || 'no §HELP_BOOK_LOAD line'));
    // B1
    const o = await pg.evaluate(openAll, want), inOrder = o.names.join('|') === want.join('|');
    S.forEach((s, i) => { rowsOut[i].listed = o.names.includes(norm(s.n)); });
    chk('B1', inOrder, o.names.length + ' of ' + S.length + ' sections listed under the first row "' + o.root + '", in the guide\'s order=' + inOrder);
    // B8a: open the last chapter with the list scrolled: the row stays under the hand
    const st = await pg.evaluate(async (n) => { const H = window.__hb, i = H.at(n); if (i < 0) return null; const l = document.getElementById('cmd-list'); H.rows()[i].scrollIntoView({ block: 'center' }); const t0 = H.rows()[i].getBoundingClientRect().top, s0 = l.scrollTop; H.rows()[i].click(); await H.sleep(50); return { moved: Math.round(H.rows()[H.at(n)].getBoundingClientRect().top - t0), scroll: s0 }; }, want[want.length - 1]);
    if (!st) chk('B8a', false, 'the last section has no row'); else chk('B8a', st.scroll > 0 && Math.abs(st.moved) <= 1, 'a row opened with the list scrolled ' + st.scroll + ' px moves ' + st.moved + ' px');
    // B2, B3 — on a fresh panel state
    await pg.reload({ waitUntil: 'load' }); await ready(pg); await openHelp(pg);
    await pg.evaluate(() => window.__hb.type('zz')); await pg.waitForTimeout(800);   // the first typed query fetches the index
    for (const r of rowsOut) {
      const x = await pg.evaluate(async ([n, typed, first, own]) => {
        const H = window.__hb, o = { nameRank: 0, opened: false, link: '', wordRank: 0, shown: false };
        H.type(typed); let i = H.at(n); o.nameRank = i + 1;
        if (i >= 0) { H.rows()[i].click(); await H.sleep(5); i = H.at(n); const u = H.under(H.rows()[i]);
          if (u) { o.opened = !first || H.N(u.textContent).includes(first); const a = u.querySelector('.cmd-howto-guide a'); o.link = a ? a.href : ''; } H.rows()[i].click(); }
        if (first) { H.type(own); i = H.at(n); const q = ' ' + H.N(own) + ' ';   // its place among the rows the typed words do not NAME: a sentence that says Export and Roof lists those tools first, by design
          o.named = i < 0 ? 0 : H.rows().slice(0, i).filter((r) => { const w = H.N(H.name(r).split(' — ')[0]); return w && q.includes(' ' + w + ' '); }).length; o.wordRank = i < 0 ? 0 : i + 1 - o.named; const u = i >= 0 && H.under(H.rows()[i]); o.shown = !!u && H.N(u.textContent).includes(first); }
        H.type(''); return o;
      }, [norm(r.n), r.n, r.first, r.typed]);
      Object.assign(r, x);
    }
    const url = (r) => G.GUIDE + '#' + r.a;
    // B4
    for (const [q, head] of ASK) {
      const exp = head && S.find((s) => s.n.startsWith(head)), inGuide = norm(md).includes(norm(q));
      const x = await pg.evaluate(([q, n]) => { const H = window.__hb, t0 = performance.now(); H.type(q); const ms = Math.round(performance.now() - t0), i = n ? H.at(n) : -1; document.getElementById('cmd-list').scrollTop = 0; const r = { rank: i + 1, seen: i >= 0 && H.seen(H.rows()[i]), ms, n: H.rows().length, top: H.rows().slice(0, 5).map(H.name) }; H.type(''); return r; }, [q, exp ? norm(exp.n) : '']);
      if (!head) { say('  §HELP_BOOK_ASK "' + q + '" the guide has ' + (inGuide ? 'these words: give this question its section' : 'no such words today; not judged') + '; first rows ' + JSON.stringify(x.top)); if (inGuide) inc++; continue; }
      chk('B4 "' + q + '"', !!exp && x.rank > 0 && x.rank <= TOP && x.seen, 'expected "' + head + '" is row ' + x.rank + ' of ' + x.n + ', on screen=' + x.seen + ' (' + x.ms + ' ms) first rows ' + JSON.stringify(x.top));
    }
    const none = await pg.evaluate(() => { window.__hb.type('zqxwv'); const n = window.__hb.rows().length; window.__hb.type(''); return n; });
    chk('B8b', none === 0, 'a nonsense word finds ' + none + ' rows'); chk('B0', errs.length === 0, 'page errors ' + errs.length + (errs[0] ? ' ' + errs[0] : ''));
    await ctx.close();
    // B7
    if (ROOT === HERE) { const now = JSON.stringify(G.build(md)) + '\n', cur = fs.existsSync(G.OUT) ? fs.readFileSync(G.OUT, 'utf8') : ''; chk('B7', now === cur, 'modeller/help/guide.json is what the build makes from the guide now: ' + (now === cur) + ' (' + Buffer.byteLength(cur) + ' bytes)' + (now === cur ? '' : ' — run node modeller/tools/build_guide.js')); }
    // B6 — a visit with the service worker, Help never opened; then the server is gone
    const c2 = await br.newContext({ viewport: { width: 1440, height: 900 } }), p2 = await c2.newPage();
    await p2.addInitScript(pageFns); await p2.goto(srv.base + '/modeller/modeller.html', { waitUntil: 'load', timeout: 120000 }); await ready(p2);
    const swOk = await p2.evaluate(async () => { const r = await Promise.race([navigator.serviceWorker.ready, new Promise((ok) => setTimeout(() => ok(null), 90000))]); return !!(r && r.active); }); await p2.waitForTimeout(1500);
    await srv.close(); let off = null;
    try { await p2.reload({ waitUntil: 'load', timeout: 120000 }); await ready(p2); await openHelp(p2); off = await p2.evaluate(openAll, want); } catch (e) { say('  offline page: ' + String(e.message).split('\n')[0]); }
    if (!swOk || !off) { inc++; say('  INCONCLUSIVE B6 service worker active=' + swOk + ', page up without the server=' + !!off); } else chk('B6', off.names.join('|') === want.join('|'), 'server gone after one visit in which Help was not opened: ' + off.names.length + ' of ' + S.length + ' sections listed');
    await c2.close();
    const X = (f) => rowsOut.filter(f).length, W = rowsOut.filter((r) => r.first).length;
    say('§HELP_BOOK_SECTIONS N=' + S.length + ' listed=' + X((r) => r.listed) + ' found-by-name=' + X((r) => r.nameRank > 0 && r.nameRank <= TOP) + ' opened-with-own-words=' + X((r) => r.opened) + ' linked=' + X((r) => r.link === url(r)) + ' found-by-own-words=' + X((r) => r.wordRank > 0 && r.wordRank <= TOP) + '/' + W + ' words-shown=' + X((r) => r.shown) + '/' + W);
    rowsOut.filter((r) => !(r.listed && r.nameRank > 0 && r.nameRank <= TOP && r.opened && r.link === url(r) && (!r.first || (r.wordRank > 0 && r.wordRank <= TOP && r.shown)))).slice(0, 12).forEach((r) => say('  §HELP_BOOK_MISS ' + JSON.stringify(r)));
    const res = Witness('HELP_BOOK_ROWS').population(() => rowsOut)
      .schema({ type: 'object', required: ['a', 'n', 'listed', 'nameRank', 'opened', 'link', 'wordRank', 'shown'], properties: { a: { type: 'string', minLength: 1 }, n: { type: 'string', minLength: 1 }, nameRank: { type: 'integer' }, wordRank: { type: 'integer' } } })
      .invariant('B1 every section is listed', (rs) => rs.every((r) => r.listed))
      .invariant('B2 every section is found by its heading, opens with its own words, links to its place', (rs) => rs.every((r) => r.nameRank > 0 && r.nameRank <= TOP && r.opened && r.link === url(r)))
      .invariant('B3 every section with words is found by its first words and shows them', (rs) => rs.some((r) => r.first) && rs.every((r) => !r.first || (r.wordRank > 0 && r.wordRank <= TOP && r.shown)))
      .redControl((rs) => { rs[rs.length - 1].listed = false; rs[0].nameRank = 0; return rs; }).run(say);
    bad += res.fail; extra += res.pass + res.fail;
  } finally { await br.close(); await srv.close().catch(() => {}); }
  const v = bad ? 'FAIL' : inc ? 'INCONCLUSIVE' : 'PASS';
  say('§WITNESS_HELP_BOOK pass=' + (extra - bad) + ' fail=' + bad + ' inconclusive=' + inc + ' verdict=' + v + (BR ? ' HB_BREAK=' + BR : ''));
  process.exit(v === 'PASS' ? 0 : 1);
})().catch((e) => { say('§WITNESS_HELP_BOOK verdict=FAIL ' + (e && e.stack || e)); process.exit(1); });
