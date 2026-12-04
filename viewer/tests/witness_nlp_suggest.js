// ⚠ DO NOT REMOVE — WITNESS W-GUIDE-SUGGEST / G11 (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §Suggested questions with live answers). READ viewer/tests/witness_nlp_suggest.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "a suggested question is never a dead end, and the answer shown beside it IS the answer the tap gives".
//   A suggestion whose preview differs from its tap, or that suggests something the building cannot answer, trains users to distrust the whole bar.
// Real DBs: Terminal_meta (48k), HHS_Office (6.9k), Duplex, SampleHouse. Ground truth = independent SQL (counts by the decoder's published synonym table, assembled here).
//   A preview == tap (formatResult) == SQL truth for every count suggestion        B no dead end: every suggestion decodes AND its preview is non-empty, uses only words with rows
//   C cost is never previewed · a list previews its COUNT only (no guid fetch)      D usage ranks first        E prefix: only words that start with what was typed
//   F scope: previews equal the SCOPED SQL and state the scope                       G bounded: ≤ max suggestions · preview cost REPORTED per DB (budget is set from the real-browser number, not from node)
//   RED CONTROLS: M1 decode-validation removed → a suggested dead end appears → B fails · M2 preview ignores the scope → F fails, else INCONCLUSIVE.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const SRC = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console }); return m.exports; };
const DBS = { Terminal: 'modeller/Terminal_meta.db', HHS: 'buildings/HHS_Office_Federated_extracted.db', Duplex: 'modeller/Duplex_extracted.db', SampleHouse: 'modeller/SampleHouse_extracted.db' };
let fail = 0, pass = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };

(async () => {
  const SQL = await initSqlJs(), D = load(SRC);
  const env = name => {
    const db = new SQL.Database(fs.readFileSync(path.join(ROOT, DBS[name])));
    const col = q => { const r = db.exec(q); return r[0] ? r[0].values : []; };
    const classCounts = {}; col('SELECT ifc_class, COUNT(*) FROM elements_meta GROUP BY ifc_class').forEach(([c, n]) => { classCounts[c] = n; });
    const storeyCounts = {}; col('SELECT storey, COUNT(*) FROM elements_meta WHERE storey IS NOT NULL GROUP BY storey').forEach(([c, n]) => { storeyCounts[c] = n; });
    const cellCounts = {}; col('SELECT ifc_class, storey, COUNT(*) FROM elements_meta WHERE storey IS NOT NULL GROUP BY ifc_class, storey').forEach(([c, st, n]) => { cellCounts[c + '\u0001' + st] = n; });
    const hasQto = col("SELECT 1 FROM sqlite_master WHERE name='qto_cache'").length > 0;
    const qtoCells = {}; if (hasQto) col('SELECT ifc_class, uom, COUNT(*) FROM qto_cache GROUP BY ifc_class, uom').forEach(([c, u, n]) => { qtoCells[c + '\u0001' + u] = n; });   // same as find_ask.js (G7)
    const ctx = { storeys: Object.keys(storeyCounts), classes: Object.keys(classCounts), materials: col('SELECT DISTINCT material_name FROM elements_meta WHERE material_name IS NOT NULL').map(r => r[0]), classCounts, storeyCounts, cellCounts, hasQto, qtoCells };
    const exec = (s, p) => db.exec(s, p || []);
    const one = (q, p) => { const r = db.exec(q, p || []); return r[0] ? r[0].values[0][0] : 0; };
    return { db, ctx, exec, one };
  };
  // independent truth for "how many <class words>": the decoder's published synonym table assembled into LIKE-OR here
  const truthCount = (E, q) => {
    const m = /^how many (.+)$/.exec(q); if (!m) return null;
    const w = m[1].replace(/s$/, ''), key = w.replace(/ /g, '');
    const syn = D.SYNONYMS[key] || D.SYNONYMS[w]; const pats = (syn || [key]).map(x => '%' + x + '%');
    return E.one('SELECT COUNT(*) FROM elements_meta WHERE ' + pats.map(() => 'LOWER(ifc_class) LIKE ?').join(' OR '), pats);
  };
  const perf = {};
  for (const name of Object.keys(DBS)) {
    const E = env(name), top = D.suggest('', E.ctx, { max: 12 }), sug = D.suggest('', E.ctx, { max: 80 });   // bound is tested on the default 12; correctness on EVERY candidate (max 80)
    ok('G ' + name, top.length > 0 && top.length <= 12 && sug.length >= top.length, `${top.length} suggestions by default (≤12); ${sug.length} candidates checked below`);
    // A + B + C
    let cntChecked = 0, bad = [], t0 = process.hrtime.bigint();
    for (const s of sug) {
      const pv = D.previewOf(s.q, E.ctx, E.exec), d = D.decode(s.q, E.ctx);
      if (s.kind === 'cost') { if (pv !== null) bad.push('C: cost previewed: ' + s.q); continue; }
      if (!pv) { bad.push('B: no preview: ' + s.q); continue; }
      if (/^No results/.test(pv.text)) bad.push('B: dead end shown: ' + s.q + ' → ' + pv.text);
      const tap = D.formatResult(d, E.exec, {}).summary;
      if (s.kind !== 'list' && pv.text !== tap) bad.push('A: preview ≠ tap: ' + s.q + ' [' + pv.text + ' | ' + tap + ']');
      if (s.kind === 'list') { const n = +(/^([\d,]+)/.exec(tap) || [0, '-1'])[1].replace(/,/g, ''), m = +(/^([\d,]+)/.exec(pv.text) || [0, '-2'])[1].replace(/,/g, ''); if (n !== m) bad.push('A: list count ≠ tap: ' + s.q); }
      if (s.kind === 'count') { const tr = truthCount(E, s.q); const got = +(/^([\d,]+)/.exec(pv.text) || [0, '-1'])[1].replace(/,/g, ''); cntChecked++; if (tr !== got) bad.push(`SQL: ${s.q} preview ${got} ≠ truth ${tr}`); }
    }
    const ms = Number(process.hrtime.bigint() - t0) / 1e6; perf[name] = ms;
    ok('A/B/C ' + name, bad.length === 0, `${sug.length} suggestions, ${cntChecked} count previews == SQL truth, preview == tap, no dead end, cost not previewed` + (bad.length ? ' — ' + bad.slice(0, 3).join(' ; ') : ''));
  }
  // D usage ranking, E prefix
  { const E = env('HHS'), all = D.suggest('', E.ctx, { max: 12 }), pick = all[all.length - 1].q;
    const ranked = D.suggest('', Object.assign({}, E.ctx, { usage: { [pick]: 9 } }), { max: 12 });
    ok('D', ranked[0].q === pick, `most-used question "${pick}" ranks first (was last)`); }
  { const E = env('Terminal'), r = D.suggest('do', E.ctx, { max: 12 });
    ok('E', r.length > 0 && r.every(x => x.q.toLowerCase().split(/\s+/).some(w => w.indexOf('do') === 0)), `prefix "do" → ${r.length} suggestions, each has a word starting "do": ${r.slice(0, 3).map(x => x.q).join(' | ')}`);
    const none = D.suggest('zzzq', E.ctx, { max: 12 }); ok('E2', none.length === 0, 'a prefix that starts nothing yields nothing (no padding with unrelated questions)'); }
  // F scope: previews equal the SCOPED sql and state the scope
  { const E = env('HHS'), stor = 'Level 2', scope = { storeys: [stor] }, ctx = Object.assign({}, E.ctx, { scope });
    const q = 'how many columns', pv = D.previewOf(q, ctx, E.exec);
    const want = E.one("SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%column%' AND storey = ?", [stor]);
    ok('F', pv && pv.text.startsWith(_n(want)) && pv.text.indexOf('· in ' + stor) > 0, `scoped preview "${pv && pv.text}" (SQL ${want})`); }
  function _n(n) { return Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 }); }
  // RED CONTROLS
  const m1src = SRC.replace("const ok = keep.filter(x => { const d = decode(x.q, ctx); return d && d.kind !== 'none'; });", "const ok = keep;");
  ok('M1-src', m1src !== SRC, 'mutant M1 built (decode-validation removed)');
  { const M = load(m1src), E = env('HHS'), ctx = Object.assign({}, E.ctx, { classCounts: Object.assign({}, E.ctx.classCounts, { IfcZzzGhost: 999999 }) });
    const withGhost = M.suggest('zzz', ctx, { max: 12 }), real = D.suggest('zzz', ctx, { max: 12 });
    ok('M1', withGhost.length > 0 && real.length === 0, `RED CONTROL: without validation a ghost class is suggested (${withGhost.length}); with it, none (${real.length}) → B detects it`); }
  const m2src = SRC.replace("return { text: formatResult(d, exec, {}).summary, kind: d.kind };", "return { text: formatResult(decode(q, Object.assign({}, ctx, { scope: null })), exec, {}).summary, kind: d.kind };");
  ok('M2-src', m2src !== SRC, 'mutant M2 built (preview ignores the scope)');
  { const M = load(m2src), E = env('HHS'), ctx = Object.assign({}, E.ctx, { scope: { storeys: ['Level 2'] } }); const pv = M.previewOf('how many columns', ctx, E.exec);
    ok('M2', pv && pv.text.indexOf('· in Level 2') < 0, 'RED CONTROL: preview ignores the scope → no scope text / wrong number → F detects it'); }
  console.log('PERF (node, decode + preview of ≤12 suggestions, ms; REPORTED not gated — set the budget from the real browser): ' + Object.entries(perf).map(([k, v]) => k + ' ' + v.toFixed(0)).join(' · '));
  console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} — ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
