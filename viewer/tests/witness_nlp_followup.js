// ⚠ DO NOT REMOVE — WITNESS W-NLP-FOLLOWUP / G5 (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G5). READ viewer/tests/witness_nlp_followup.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "a follow-up ('and on level 3?', 'what about the walls') answers the LAST question with ONE slot changed — exactly, visibly — and is
//   refused (never guessed) when there is nothing to carry". Before G5 every follow-up was refused needs=followup.
// Real DBs: Terminal_meta (federated: 'level 2' resolves to 4 storey names — truth there only for classes that sit on Aras storeys alone) and HHS_Office (Level 1…). Truth = independent SQL here (published SYNONYMS → LIKE-OR, exact storey strings).
//   F1 no last → refused followup      F2 storey swap == SQL and == the full question, and ≠ the un-carried reading (discriminating)
//   F3 noun swap keeps the storey == SQL   F4 discipline added == SQL   F5 rank carry == the full question   F6 own verb wins (show → how many) == SQL
//   F7 nothing named → refused followup   F8 unknown word in a follow-up → refused unknown   F9 desc states the carry   F10 a breakdown carries nothing
//   F11 nlp.js keeps the carry in memory only (no localStorage) and per building
//   RED CONTROL MUT: the merge ignores the last plan's noun → F2 must FAIL, else the verdict is INCONCLUSIVE.
//   F12 (G17 (1), 2026-12-04) a storey's own words are not an element: HHS "how many slabs on level 1" → "and on roof level" == SQL slabs on Roof Level (was "No results — count roof roof"),
//       and "how many slabs on roof level" counts slabs only (desc has no "+ roof"). RED CONTROL MUT2: storey words read as nouns again → F12 must FAIL.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const SRC = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console }); return m.exports; };
const DBS = { Terminal: 'modeller/Terminal_meta.db', HHS: 'buildings/HHS_Office_Federated_extracted.db' };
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
  const num = s => +(/^([\d,]+)/.exec(s || '') || [0, '-1'])[1].replace(/,/g, '');
  // independent truth: count of <noun> on <exact storey> [in <discipline>]
  const truth = (D, k, noun, storey, disc) => { const pats = (D.SYNONYMS[noun] || [noun]).map(x => '%' + x + '%');
    const w = ['(' + pats.map(() => 'LOWER(ifc_class) LIKE ?').join(' OR ') + ')'], p = pats.slice();
    if (storey) { w.push('storey = ?'); p.push(storey); } if (disc) { w.push('discipline = ?'); p.push(disc); }
    return E[k].one('SELECT COUNT(*) FROM elements_meta WHERE ' + w.join(' AND '), p); };
  // a conversation: each answered turn's carry becomes the next turn's ctx.last (what nlp.js does)
  const talk = (D, k, qs) => { let last = null; return qs.map(q => { const d = D.decode(q, Object.assign({ last }, E[k].ctx));
    const f = d.refuse || d.kind === 'none' ? null : D.formatResult(d, E[k].exec, {}); if (f) last = d.carry || null; return { q, d, f }; }); };
  const D = load(SRC);
  const f2 = (D) => { const t = talk(D, 'Terminal', ['how many doors on level 2', 'and on level 3?']);
    const got = t[1].f ? num(t[1].f.summary) : -1, tr = truth(D, 'Terminal', 'door', 'Aras 03'), full = num(D.formatResult(D.decode('how many doors on level 3', E.Terminal.ctx), E.Terminal.exec, {}).summary);
    const all3 = E.Terminal.one("SELECT COUNT(*) FROM elements_meta WHERE storey = 'Aras 03'");
    return { pass: got === tr && got === full && got !== all3, msg: `Terminal "how many doors on level 2" → "and on level 3?" = ${got}; SQL doors on Aras 03 = ${tr}; full question = ${full}; every element on Aras 03 = ${all3} (must differ)` }; };

  { const d = D.decode('and on level 3?', E.Terminal.ctx); ok('F1', d.refuse && d.needs === 'followup', 'no last question → refused followup: "' + d.desc + '"'); }
  { const r = f2(D); ok('F2', r.pass, r.msg); }
  { const t = talk(D, 'Terminal', ['how many doors on level 2', 'what about the walls']);
    const got = t[1].f ? num(t[1].f.summary) : -1, tr = truth(D, 'Terminal', 'wall', 'Aras 02');
    ok('F3', got === tr, `"what about the walls" keeps level 2: ${got} == SQL walls on Aras 02 ${tr}`); }
  { const t = talk(D, 'HHS', ['how many proxies on level 2', 'and mep']);   // HHS proxies on Level 2: ARC 293 + MEP 2 — the discipline must narrow it (discriminating)
    const got = t[1].f ? num(t[1].f.summary) : -1, tr = truth(D, 'HHS', 'proxy', 'Level 2', 'MEP'), wide = truth(D, 'HHS', 'proxy', 'Level 2');
    ok('F4', got === tr && tr !== wide && /mep/.test(t[1].d.desc), `"and mep" adds the discipline: ${got} == SQL MEP proxies on Level 2 ${tr} (all disciplines ${wide}) — "${t[1].d.desc}"`); }
  { const t = talk(D, 'Terminal', ['which floor has the most doors', 'and pipes?']);
    const full = D.formatResult(D.decode('which floor has the most pipes', E.Terminal.ctx), E.Terminal.exec, {}).summary;
    ok('F5', t[1].f && t[1].d.kind === 'rank' && t[1].f.summary.replace(/ \(follow-up of:.*?\)/, '') === full, `rank carry: "${t[1].f && t[1].f.summary}" == full "${full}"`); }
  { const t = talk(D, 'HHS', ['show doors on level 2', 'and how many on level 3']);
    const got = t[1].f ? num(t[1].f.summary) : -1, tr = truth(D, 'HHS', 'door', 'Level 3');
    ok('F6', t[1].d.kind === 'count' && got === tr, `own verb wins: kind=${t[1].d.kind}, ${got} == SQL doors on Level 3 ${tr}`); }
  { const t = talk(D, 'HHS', ['how many doors on level 2', 'and?']); ok('F7', t[1].d.refuse && t[1].d.needs === 'followup', 'nothing named → refused: "' + t[1].d.desc + '"'); }
  { const t = talk(D, 'HHS', ['how many doors on level 2', 'and the blorps']); ok('F8', t[1].d.refuse && t[1].d.needs === 'unknown', 'unknown word in a follow-up → refused ' + t[1].d.needs); }
  { const t = talk(D, 'HHS', ['how many doors on level 2', 'and on level 3?', 'what about level 1']);
    ok('F9', /\(follow-up of: count door level 2\)/.test(t[1].d.desc) && /\(follow-up of: count door level 3\)/.test(t[2].d.desc) && num(t[2].f && t[2].f.summary) === truth(D, 'HHS', 'door', 'Level 1'),
      `carry is stated and chains: "${t[1].d.desc}" → "${t[2].d.desc}"`); }
  { const t = talk(D, 'HHS', ['what disciplines are there', 'and doors?']); ok('F10', !t[0].d.carry && t[1].d.refuse && t[1].d.needs === 'followup', 'a breakdown carries nothing → follow-up refused'); }
  { const nlp = fs.readFileSync(path.join(ROOT, 'viewer/nlp.js'), 'utf8'), blk = (nlp.match(/let _nlpLast[\s\S]{0,300}/) || [''])[0];
    ok('F11', /last: _lastCarry\(\)/.test(nlp) && /_nlpLast\.bld === A\.activeBuilding/.test(blk) && !/localStorage[^\n]*_nlpLast|_nlpLast[^\n]*localStorage/.test(nlp), 'nlp.js passes ctx.last from a memory-only, per-building carry'); }
  const f12 = (D) => { const t = talk(D, 'HHS', ['how many slabs on level 1', 'and on roof level']), got = t[1].f ? num(t[1].f.summary) : -1, tr = truth(D, 'HHS', 'slab', 'Roof Level');
    const dq = D.decode('how many slabs on roof level', E.HHS.ctx), full = dq.refuse ? -1 : num(D.formatResult(dq, E.HHS.exec, {}).summary);
    return { pass: tr > 0 && got === tr && full === tr && !/\+ roof/.test(dq.desc || '') && !/count roof/.test(t[1].d.desc || ''),
      msg: `"and on roof level" after slabs on level 1 = ${got} ("${t[1].f ? t[1].f.summary : t[1].d.desc}"); "how many slabs on roof level" = ${full} ("${dq.desc}"); SQL slabs on Roof Level = ${tr}` }; };
  { const r = f12(D); ok('F12', r.pass, r.msg); }
  { const cut = SRC.replace('const inStorey = storey ? storeyNameTokens(rawTokens, ctx.storeys) : new Set();', 'const inStorey = new Set();');
    const r = cut === SRC ? { pass: true, msg: 'mutation did not apply' } : f12(load(cut));
    ok('MUT2', cut !== SRC && !r.pass, 'storey words read as nouns again → F12 fails: ' + r.msg); }
  { const cut = SRC.replace('cNouns = nouns || L.nouns', 'cNouns = nouns');
    const r = cut === SRC ? { pass: true, msg: 'mutation did not apply' } : f2(load(cut));
    ok('MUT', cut !== SRC && !r.pass, 'merge ignores the last noun → F2 fails: ' + r.msg); }
  // F13 (Talk film finding 5, 2026-12-06): the film's "and on level 2" after "how many doors" was refused. NOT a decoder defect: given the last plan the decoder carries the class (= the SQL), and with
  //   no last plan the same words are refused `followup` — which is what Find ▸ Ask / Talk give (find_ask.js _dqCtx passes no ctx.last; Talk's closed list 2 holds no follow-up phrase). Pinned here so a change is seen.
  const f13 = D => { const t = talk(D, 'HHS', ['how many doors', 'and on level 2']), got = t[1].f ? num(t[1].f.summary) : -1, tr = truth(D, 'HHS', 'door', 'Level 2'), all = truth(D, 'HHS', 'door');
    const bare = D.decode('and on level 2', E.HHS.ctx);
    return { pass: tr > 0 && tr !== all && got === tr && bare.refuse && bare.needs === 'followup', msg: `"how many doors" -> "and on level 2" = ${got} == SQL doors on Level 2 ${tr} (whole building ${all}, must differ) · the same words with no last plan: refused ${bare.needs}` }; };
  { const r = f13(D); ok('F13', r.pass, r.msg); }
  { const cut = SRC.replace('cNouns = nouns || L.nouns', 'cNouns = nouns');
    const r = cut === SRC ? { pass: true, msg: 'mutation did not apply' } : f13(load(cut));
    ok('MUT3', cut !== SRC && !r.pass, 'merge ignores the last noun -> F13 fails: ' + r.msg); }
  console.log(`\nW-NLP-FOLLOWUP ${fail ? 'FAIL' : 'PASS'} ${pass}/${pass + fail}`);
  process.exitCode = fail ? 1 : 0;
})();
