// ⚠ DO NOT REMOVE — WITNESS W-NLP-ALTS / G8 (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G8). READ viewer/tests/witness_nlp_alts.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "every refusal that can offer a next step offers one that WORKS, built from the user's own words — never a dead end, never an
//   invented element". Before G8 a refusal only said why.
// Real DBs: Terminal_meta, HHS_Office. Questions: the 63-question probe (viewer/tests/data/nlp_probe_63.json) + typos found by search. Truth = the decoder's own answer to the
//   alternative (A1: it must answer) and independent SQL for the compare (A4).
//   A1 every alt of every probe refusal is answered (not refused / none)      A2 an alt names no element the user did not type (except a did-you-mean candidate of a typed word)
//   A3 an ambiguous typo ("lifhts") → the slot candidates' questions, in the user's plural; non-slot candidates ('plan', 'price') are not offered
//   A4 relational with two nouns → a compare alt, == two SQL counts      A5 action / schedule / followup / scope → no alts      A6 nlp.js shows d.alts as chips whose tap runs the alt
//   A7 with a Find selection, an alt that would contradict it (scope chooser) is NOT offered — the validation is what removes it
//   RED CONTROL MUT: the decode-validation of alts removed → A7 must FAIL (the probe alone never trips it: every candidate there already answers), else INCONCLUSIVE.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const SRC = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console }); return m.exports; };
const DBS = { Terminal: 'modeller/Terminal_meta.db', HHS: 'buildings/HHS_Office_Federated_extracted.db' };
const QS = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/tests/data/nlp_probe_63.json'), 'utf8')).map(x => x.q).concat(['how many lifhts on level 2', 'how many planes on level 2', 'how many pices']);
let fail = 0, pass = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };

(async () => {
  const SQL = await initSqlJs(), E = {};
  for (const k in DBS) {
    const db = new SQL.Database(fs.readFileSync(path.join(ROOT, DBS[k])));
    const col = q => { try { const r = db.exec(q); return r[0] ? r[0].values.map(v => v[0]) : []; } catch (e) { return []; } };
    E[k] = { db, exec: (s, p) => db.exec(s, p || []), one: (q, p) => { const r = db.exec(q, p || []); return r[0] ? r[0].values[0][0] : 0; },
      ctx: { storeys: col('SELECT DISTINCT storey FROM elements_meta WHERE storey IS NOT NULL'), classes: col('SELECT DISTINCT ifc_class FROM elements_meta'),
             materials: col('SELECT DISTINCT material_name FROM elements_meta WHERE material_name IS NOT NULL'), qtoUoms: col('SELECT DISTINCT uom FROM qto_cache') } };
  }
  const a1 = (D) => { const bad = []; let n = 0, refused = 0;
    for (const k in E) for (const q of QS) { const d = D.decode(q, E[k].ctx); if (!d.refuse) continue; refused++;
      for (const a of d.alts || []) { n++; const r = D.decode(a, E[k].ctx); if (r.refuse || r.kind === 'none') bad.push(`${k} "${q}" → "${a}" ${r.refuse ? 'refused ' + r.needs : 'none'}`); } }
    return { bad, n, refused }; };
  const D = load(SRC);
  { const r = a1(D); ok('A1', r.n > 10 && !r.bad.length, `${r.refused} refusals, ${r.n} alternatives, every one answered` + (r.bad.length ? ' — ' + r.bad.slice(0, 3).join(' ; ') : '')); }
  { const bad = [], NOUNY = new Set(Object.keys(D.SYNONYMS));
    for (const k in E) for (const q of QS) { const d = D.decode(q, E[k].ctx); if (!d.refuse) continue;
      const typed = q.toLowerCase(), cands = [].concat(...(d.suggest || []).map(x => x[1]));
      for (const a of d.alts || []) a.split(' ').forEach(w => { const s = D.singularize(w);
        if (NOUNY.has(s) && typed.indexOf(s) < 0 && cands.indexOf(s) < 0) bad.push(`${k} "${q}" → "${a}" invents "${w}"`); }); }
    ok('A2', !bad.length, 'no alternative names an element the user did not type (did-you-mean candidates of a typed word excepted)' + (bad.length ? ' — ' + bad.slice(0, 3).join(' ; ') : '')); }
  { const d = D.decode('how many lifhts on level 2', E.HHS.ctx), d2 = D.decode('how many planes on level 2', E.HHS.ctx);
    ok('A3', d.needs === 'unknown' && d.alts.indexOf('how many lights on level 2') >= 0 && !d2.alts.some(a => /\b(plan|price)\b/.test(a)) && d2.alts.indexOf('how many plates on level 2') >= 0,
      `"lifhts" → ${JSON.stringify(d.alts)}; "planes" → ${JSON.stringify(d2.alts)} (no 'plan' / 'price')`); }
  { const d = D.decode('which walls are next to the stair', E.Terminal.ctx), a = (d.alts || []).find(x => /^compare /.test(x));
    const f = a ? D.formatResult(D.decode(a, E.Terminal.ctx), E.Terminal.exec, {}) : null, got = f ? f.table.vals.map(v => v[1]).join('/') : '-';
    const like = n => { const p = (D.SYNONYMS[n] || [n]).map(x => '%' + x + '%'); return E.Terminal.one('SELECT COUNT(*) FROM elements_meta WHERE ' + p.map(() => 'LOWER(ifc_class) LIKE ?').join(' OR '), p); };
    const tr = [like('wall'), like('stair')].join('/');
    ok('A4', d.needs === 'relational' && a && got === tr, `"which walls are next to the stair" → "${a}" = ${got} == SQL ${tr}`); }
  { const bad = [];
    for (const [q, ctx] of [['hide the ceilings', null], ['which tasks are delayed', null], ['and on level 3?', null], ['how many doors here', null]]) { const d = D.decode(q, E.HHS.ctx); if (!d.refuse || (d.alts && d.alts.length)) bad.push(q + ' → ' + JSON.stringify(d.alts)); }
    ok('A5', !bad.length, 'action / schedule / followup / scope refusals offer no invented path' + (bad.length ? ' — ' + bad.join(' ; ') : '')); }
  { const nlp = fs.readFileSync(path.join(ROOT, 'viewer/nlp.js'), 'utf8'), blk = (nlp.match(/function _showAlts[\s\S]{0,500}/) || [''])[0];
    ok('A6', /d\.alts && d\.alts\.length\) _showAlts\(d\.alts\)/.test(nlp) && /_bandChip\(q,/.test(blk) && /executeQuery\(q\)/.test(blk), 'nlp.js renders d.alts as chips; a tap asks that question'); }
  // A7: HHS with STRUCTURE selected in Find; "are the architectural doors safe" (judgment) — the candidate "show architectural doors" contradicts the selection → the chooser, a dead end for a chip
  const a7 = (D) => { const ctx = Object.assign({}, E.HHS.ctx, { scope: { disciplines: ['STR'] } }), d = D.decode('are the architectural doors safe', ctx);
    const dead = (d.alts || []).filter(a => { const r = D.decode(a, ctx); return r.refuse || r.kind === 'none'; });
    return { pass: d.needs === 'judgment' && !dead.length, msg: `STR selected, "are the architectural doors safe" → alts ${JSON.stringify(d.alts)}; dead ends ${JSON.stringify(dead)}` }; };
  { const r = a7(D); ok('A7', r.pass, r.msg); }
  { const cut = SRC.replace("const r = decode0(q, ctx); if (r && !r.refuse && r.kind !== 'none') out.push(q);", 'out.push(q);');
    const r = cut === SRC ? { pass: true, msg: 'mutation did not apply' } : a7(load(cut)); ok('MUT', cut !== SRC && !r.pass, 'validation removed → A7 fails: ' + r.msg); }
  console.log(`\nW-NLP-ALTS ${fail ? 'FAIL' : 'PASS'} ${pass}/${pass + fail}`);
  process.exitCode = fail ? 1 : 0;
})();
