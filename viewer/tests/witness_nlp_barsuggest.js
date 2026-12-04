// ⚠ DO NOT REMOVE — WITNESS W-NLP-BARSUGGEST / G13 (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G13). READ viewer/tests/witness_nlp_barsuggest.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "the NL bar suggests the SAME questions with the SAME live answers as Find ▸ Ask, from ONE context miner" — before G13 the bar offered
//   nothing while typing, and the two callers mined the building context separately (nlp.js _nlpVocab vs find_ask.js _dqCtx), free to drift.
// Real DBs: Terminal_meta, HHS_Office, Duplex, SampleHouse. Truth = the context mined INDEPENDENTLY here with its own SQL.
//   S1 BimDecoder.ctxFrom == independent mining, every field, 4 DBs        S2 suggestions + previews from ctxFrom == from the independent ctx
//   S3 nlp.js renders suggest() rows, fills previewOf() one per requestAnimationFrame behind a generation guard     S4 nlp.js and find_ask.js take their context from ctxFrom only
//   S5 the NL bar bumps the shared usage log only for an answered question
//   S6 the ↑/↓/Enter suggestion keys are in the LIVE keydown handler (the one added after `removeEventListener('keydown', input._kd)`) — found in the browser: wired into the removed one, Enter ran the raw text
//   RED CONTROL MUT: ctxFrom drops cellCounts → S1 must FAIL, else INCONCLUSIVE.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const SRC = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8');
const NLP = fs.readFileSync(path.join(ROOT, 'viewer/nlp.js'), 'utf8'), FA = fs.readFileSync(path.join(ROOT, 'viewer/find_ask.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console }); return m.exports; };
const DBS = { Terminal: 'modeller/Terminal_meta.db', HHS: 'buildings/HHS_Office_Federated_extracted.db', Duplex: 'modeller/Duplex_extracted.db', SampleHouse: 'modeller/SampleHouse_extracted.db' };
let fail = 0, pass = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };
const canon = o => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v)) ? Object.keys(v).sort().reduce((a, x) => (a[x] = v[x], a), {}) : (Array.isArray(v) ? v.slice().sort() : v));

(async () => {
  const SQL = await initSqlJs(), E = {};
  for (const k in DBS) {
    const db = new SQL.Database(fs.readFileSync(path.join(ROOT, DBS[k])));
    const tbl = t => db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", [t]).length > 0;
    const vals = q => { const r = db.exec(q); return r[0] ? r[0].values : []; };
    // the independent miner (written here, not copied from decoder.js)
    const ind = { classCounts: {}, storeyCounts: {}, cellCounts: {}, qtoCells: {}, storeyElev: {} };
    vals('SELECT ifc_class, COUNT(*) FROM elements_meta GROUP BY 1').forEach(([c, n]) => { ind.classCounts[c] = n; });
    ind.classes = Object.keys(ind.classCounts);
    vals('SELECT storey, COUNT(*) FROM elements_meta WHERE storey IS NOT NULL GROUP BY 1').forEach(([c, n]) => { ind.storeyCounts[c] = n; });
    ind.storeys = Object.keys(ind.storeyCounts);
    vals('SELECT ifc_class, storey, COUNT(*) FROM elements_meta WHERE storey IS NOT NULL GROUP BY 1, 2').forEach(([c, st, n]) => { ind.cellCounts[c + '\u0001' + st] = n; });
    ind.materials = vals('SELECT DISTINCT material_name FROM elements_meta WHERE material_name IS NOT NULL').map(r => r[0]);
    ind.hasQto = tbl('qto_cache');
    ind.qtoUoms = ind.hasQto ? vals('SELECT DISTINCT uom FROM qto_cache').map(r => r[0]) : [];
    if (ind.hasQto) vals('SELECT ifc_class, uom, COUNT(*) FROM qto_cache GROUP BY 1, 2').forEach(([c, u, n]) => { ind.qtoCells[c + '\u0001' + u] = n; });
    if (tbl('spatial_structure')) vals("SELECT name, center_z FROM spatial_structure WHERE type = 'IfcBuildingStorey' AND center_z IS NOT NULL").forEach(([nm, z]) => { ind.storeyElev[nm] = z; });
    E[k] = { db, ind, exec: (s, p) => db.exec(s, p || []) };
  }
  const s1 = (D) => { const bad = [];
    for (const k in E) { const got = D.ctxFrom(s => E[k].db.exec(s));
      for (const f of Object.keys(E[k].ind)) if (canon(got[f]) !== canon(E[k].ind[f])) bad.push(k + '.' + f); }
    return bad; };
  const D = load(SRC);
  { const bad = s1(D); ok('S1', !bad.length, 'ctxFrom == independent mining on ' + Object.keys(E).join('/') + ' (every field)' + (bad.length ? ' — differs: ' + bad.join(', ') : '')); }
  { const bad = []; let n = 0;
    for (const k in E) { const a = D.ctxFrom(s => E[k].db.exec(s)), b = E[k].ind;
      for (const p of ['', 'do', 'how many', 'wal', 'total']) {
        const la = D.suggest(p, a, { max: 6 }).map(x => x.q), lb = D.suggest(p, b, { max: 6 }).map(x => x.q);
        if (la.join('|') !== lb.join('|')) { bad.push(`${k} "${p}" lists differ`); continue; }
        la.forEach(q => { n++; const pa = D.previewOf(q, a, E[k].exec), pb = D.previewOf(q, b, E[k].exec); if (JSON.stringify(pa) !== JSON.stringify(pb)) bad.push(`${k} "${q}" preview differs`); });
      } }
    ok('S2', n > 20 && !bad.length, `${n} suggestions: same list, same preview from ctxFrom as from the independent ctx` + (bad.length ? ' — ' + bad.slice(0, 3).join(' ; ') : '')); }
  { const blk = (NLP.match(/function _sgShow\(\)[\s\S]*?\n  }\n/) || [''])[0];
    ok('S3', /BimDecoder\.suggest\(text, ctx, \{ max: 6 \}\)/.test(blk) && /BimDecoder\.previewOf\(/.test(blk) && /requestAnimationFrame\(step\)/.test(blk) && /gen !== _sgGen/.test(blk) && /_sgT = setTimeout\(_sgShow/.test(NLP),
      'nlp.js: suggest() rows, previewOf() one per animation frame, a newer keystroke cancels (generation guard), debounced input'); }
  { const nv = (NLP.match(/function _nlpVocab\(\)[\s\S]*?\n  }\n/) || [''])[0], dq = (FA.match(/function _dqCtx\(\)[\s\S]*?\n  }\n/) || [''])[0];
    const second = /FROM elements_meta GROUP BY|SELECT DISTINCT storey FROM elements_meta/.test(NLP) || /FROM elements_meta GROUP BY ifc_class/.test(dq);
    ok('S4', /BimDecoder\.ctxFrom\(/.test(nv) && /BimDecoder\.ctxFrom\(/.test(dq) && !second, 'nlp.js _nlpVocab and find_ask.js _dqCtx both use ctxFrom; no second miner left'); }
  { const m = NLP.match(/if \(d && !d\.refuse && d\.kind !== 'none'\) \{[^\n]*_useBump\(/), all = (NLP.match(/_useBump\(/g) || []).length;
    ok('S5', !!m && all === 2, 'the NL bar bumps the shared usage log only in the answered branch (1 definition + 1 call)'); }
  { const live = (NLP.split("input.removeEventListener('keydown', input._kd);")[1] || '').split('\n  });')[0], dead = (NLP.match(/input\._kd = e => \{[\s\S]*?\n  \};/) || [''])[0];
    ok('S6', /_sgRows\.length/.test(live) && /_sgRun\(_sgRows\[_sgSel\]\.q\)/.test(live) && /_sgHide\(\); return;/.test(live) && !/_sgRows/.test(dead), 'suggestion keys live in the re-wired handler (not the removed one)'); }
  { const cut = SRC.replace("q('SELECT ifc_class, storey, COUNT(*) FROM elements_meta WHERE storey IS NOT NULL GROUP BY ifc_class, storey').forEach(r => { ctx.cellCounts[r[0] + '\\u0001' + r[1]] = r[2]; });", '');
    const bad = cut === SRC ? [] : s1(load(cut)); ok('MUT', cut !== SRC && bad.length > 0, 'ctxFrom without cellCounts → S1 fails (' + bad.join(', ') + ')'); }
  console.log(`\nW-NLP-BARSUGGEST ${fail ? 'FAIL' : 'PASS'} ${pass}/${pass + fail}`);
  process.exitCode = fail ? 1 : 0;
})();
