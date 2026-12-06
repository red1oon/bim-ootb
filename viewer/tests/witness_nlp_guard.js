// ⚠ DO NOT REMOVE — WITNESS W-NLP-GUARD (2026-12-04, prompts/NLP_DECODER_GUARD.md). READ viewer/tests/witness_nlp_guard.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "the typed-NL decoder answers only what it understood". Measured before the fix: 40% of 63 user-style questions were
//   SILENT-WRONG, and 388/388 single-edit typos were silent-wrong (unknown noun dropped, storey+verb answered "every element on that level").
// Real DBs: Terminal_meta (48k), HHS_Office (6.9k), Duplex, SampleHouse. Ground truth = independent SQL here, never the decoder's own SQL.
//   W-I1 typo corpus: 0 silent-wrong         W-I2 every fixed typo has the plan of the correct word, and says so in desc   W-I3 vocabulary (alias/Malay/class) vs SQL
//   W-I4 refuse flags (relational/judgment/action/schedule/followup)  W-I5 material filter vs SQL  W-I6 headline = COUNT(DISTINCT storey)
//   W-I7 fewest includes zero storeys     W-I8 "top floor" refused        W-REG regression gold vs SQL
//   W-I9 (G18 (8) rule 1) two named disciplines are both, or the absent one is named — independent SQL per discipline; MUT9 the old one-discipline parse FAILS it
//   RED CONTROL MUT: guard disabled (a decoder copy with the unknown-word refusal removed) must FAIL W-I1, else the verdict is INCONCLUSIVE.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const SRC = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console }); return m.exports; };
const DBS = { Terminal: 'modeller/Terminal_meta.db', HHS: 'buildings/HHS_Office_Federated_extracted.db', Duplex: 'modeller/Duplex_extracted.db', SampleHouse: 'modeller/SampleHouse_extracted.db' };
let fail = 0, pass = 0;
const ok = (id, cond, msg) => { if (cond) { pass++; console.log('PASS ' + id + ' ' + msg); } else { fail++; console.log('FAIL ' + id + ' ' + msg); } };

(async () => {
  const SQL = await initSqlJs(), dbs = {}, ctxs = {};
  for (const k in DBS) {
    const db = new SQL.Database(fs.readFileSync(path.join(ROOT, DBS[k]))); dbs[k] = db;
    const col = (q) => { const r = db.exec(q); return r[0] ? r[0].values.map(v => v[0]) : []; };
    ctxs[k] = { storeys: col('SELECT DISTINCT storey FROM elements_meta WHERE storey IS NOT NULL'), classes: col('SELECT DISTINCT ifc_class FROM elements_meta'), materials: col('SELECT DISTINCT material_name FROM elements_meta WHERE material_name IS NOT NULL') };
  }
  const one = (k, sql, p) => { const r = dbs[k].exec(sql, p || []); return r[0] ? r[0].values[0][0] : 0; };
  const D = load(SRC);
  // number a decoded plan returns (sum of count column / list count / first cell)
  const run = (k, d) => { const x = D.formatResult(d, (s, p) => dbs[k].exec(s, p || []), {}); return x; };
  const num = (k, d) => { const f = run(k, d); const m = /^([\d,]+)/.exec(f.summary || ''); return m ? +m[1].replace(/,/g, '') : 0; };
  const T = ctxs.Terminal, H = ctxs.HHS;

  // ── W-I1 / W-I2 typo corpus ─────────────────────────────────────────────────────────────
  const corpus = (Dec, label) => {
    const words = Object.keys(Dec.SYNONYMS).filter(w => w.length >= 4);
    const mut = w => { const o = new Set(); for (let i = 0; i < w.length; i++) o.add(w.slice(0, i) + w.slice(i + 1));
      for (let i = 0; i < w.length - 1; i++) o.add(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
      for (let i = 0; i < w.length; i++) o.add(w.slice(0, i) + w[i] + w.slice(i));
      const sub = { a: 's', e: 'r', i: 'o', o: 'p', u: 'y' }; for (let i = 0; i < w.length; i++) if (sub[w[i]]) o.add(w.slice(0, i) + sub[w[i]] + w.slice(i + 1)); o.delete(w); return [...o]; };
    let n = 0, fixed = 0, honest = 0, silent = 0, wrongFix = 0; const ex = [];
    for (const w of words) {
      const base = Dec.decode('how many ' + w + 's on level 2', T);
      for (const m of mut(w)) { n++;
        const d = Dec.decode('how many ' + m + 's on level 2', T);
        if (d.kind === 'none') honest++;
        else if (d.sql === base.sql && JSON.stringify(d.params) === JSON.stringify(base.params)) { if (/\(read "/.test(d.desc)) fixed++; else { silent++; ex.push(m + ' (answered, not announced)'); } }
        else { silent++; ex.push(m + '→' + d.desc); } }
    }
    console.log(`  [${label}] ${n} single-edit typos of ${words.length} words: fixed+announced ${fixed} (${(100 * fixed / n).toFixed(0)}%), honest refusal ${honest} (${(100 * honest / n).toFixed(0)}%), SILENT-WRONG ${silent}`);
    if (ex.length) console.log('    silent e.g. ' + ex.slice(0, 6).join(' | '));
    return { n, fixed, honest, silent };
  };
  const c = corpus(D, 'guard');
  ok('W-I1', c.silent === 0, `typo corpus: ${c.silent} silent-wrong of ${c.n} (was 388/388 before the fix)`);
  ok('W-I2', c.fixed > 0 && c.fixed + c.honest === c.n, `every typo is either fixed-and-announced (${c.fixed}) or refused (${c.honest}); none answered silently`);

  // ── W-I3 vocabulary vs ground-truth SQL ─────────────────────────────────────────────────
  const eq = (id, k, q, sqlTruth, params) => { const d = D.decode(q, ctxs[k]); const got = d.kind === 'none' ? 'REFUSED:' + d.desc : num(k, d); const want = one(k, sqlTruth, params);
    ok(id, got === want, `[${k}] "${q}" → ${got} (SQL truth ${want})`); };
  // truth = the EXACT class. The earlier truth '%light%' (847) also counted 32 IfcStairFlight + 1 IfcRampFlight (f-LIGHT) and passed vacuously because the decoder shared the flaw; fixed 2026-12-04 (camel-word-start match)
  eq('W-I3a', 'Terminal', 'how many luminaires', "SELECT COUNT(*) FROM elements_meta WHERE ifc_class = 'IfcLightFixture'");
  eq('W-I3a2', 'Terminal', 'how many lights', "SELECT COUNT(*) FROM elements_meta WHERE ifc_class = 'IfcLightFixture'");   // a plain noun must not leak into IfcStairFlight
  eq('W-I3b', 'Terminal', 'how many pipe fittings', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%pipefitting%'");
  eq('W-I3c', 'Terminal', 'berapa banyak pintu di aras 2', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%door%' AND storey IN (SELECT DISTINCT storey FROM elements_meta WHERE storey GLOB '*[^0-9]02' OR storey GLOB '*[^0-9]2')");
  eq('W-I3d', 'Terminal', 'how many flow terminals', "SELECT COUNT(*) FROM elements_meta WHERE ifc_class='IfcFlowTerminal'");
  eq('W-I3e', 'Terminal', 'how many lifts', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%transport%'");

  // ── W-I4 refusals ───────────────────────────────────────────────────────────────────────
  const need = (id, q, n) => { const d = D.decode(q, T); ok(id, d.kind === 'none' && d.refuse === true && d.needs === n, `"${q}" → refuse needs=${d.needs} (want ${n})`); };
  need('W-I4a', 'doors on floors with sprinklers', 'relational'); need('W-I4b', 'are there more doors than on level 2', 'relational');   // G6: a two-noun compare is answered now (witness_nlp_bucketa B1); a one-sided one is still refused
  need('W-I4c', 'rooms with no windows', 'relational'); need('W-I4d', 'is this design compliant with fire code', 'judgment');
  need('W-I4e', 'how can I reduce cost', 'judgment'); need('W-I4f', 'hide the ceilings', 'action'); need('W-I4g', 'which tasks are delayed', 'schedule');
  need('W-I4h', 'and on level 3?', 'followup'); need('W-I4i', 'compare doors on level 1', 'relational');   // G6: two storeys are answered now (bucketa B2)
  need('W-I4l', 'which doors are in the rooms on level 3', 'relational');   // was silently "corrected" rooms→roofs before the cue was read
  { const d = D.decode('how many storeys does it have', T); ok('W-I4m', d.kind === 'group', '"how many storeys does it have" understood (does/it are filler): ' + d.kind); }
  const dd = D.decode('doors and windows', T); ok('W-I4j', dd.kind === 'list', 'compound "doors and windows" is NOT refused as relational');
  const rm = D.decode('show me room 204', T); ok('W-I4k', rm.kind === 'none' && rm.refuse, '"room 204" refused, not corrected to "roof"');

  // ── W-I5 material filter ────────────────────────────────────────────────────────────────
  eq('W-I5a', 'Terminal', 'how many copper elements', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(material_name) LIKE '%copper%'");
  eq('W-I5b', 'Terminal', 'show me aluminum pipes', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(material_name) LIKE '%aluminum%' AND LOWER(ifc_class) LIKE '%pipe%'");
  eq('W-I5c', 'Terminal', 'how many concrete columns', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(material_name) LIKE '%concrete%' AND (LOWER(ifc_class) LIKE '%column%' OR LOWER(ifc_class) LIKE '%pillar%' OR LOWER(ifc_class) LIKE '%post%')");
  { const d = D.decode('how many unobtainium doors', T); ok('W-I5d', d.kind === 'none' && d.refuse && d.unknown.includes('unobtainium'), 'a material not in this building is refused, not silently ignored'); }

  // ── W-I6 headline ───────────────────────────────────────────────────────────────────────
  for (const k of ['Terminal', 'HHS']) { const f = run(k, D.decode('how many storeys', ctxs[k]));
    ok('W-I6', f.summary === `${one(k, 'SELECT COUNT(DISTINCT storey) FROM elements_meta')} storeys`, `[${k}] "how many storeys" headline "${f.summary}"`); }

  // ── W-I7 fewest includes zero ───────────────────────────────────────────────────────────
  { const d = D.decode('which level has the fewest windows', T), f = run('Terminal', d);
    const zero = one('Terminal', "SELECT COUNT(*) FROM (SELECT DISTINCT storey s FROM elements_meta WHERE storey IS NOT NULL) WHERE s NOT IN (SELECT storey FROM elements_meta WHERE LOWER(ifc_class) LIKE '%window%' AND storey IS NOT NULL)");
    ok('W-I7', zero > 0 ? /\(0\)/.test(f.summary) : true, `Terminal: ${zero} storeys have no windows → "${f.summary}" must report a 0-window storey`); }
  { const f = run('HHS', D.decode('which level has the fewest windows', H));
    ok('W-I7b', one('HHS', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%window%'") > 0 || /^No results/.test(f.summary), `HHS: no windows anywhere → "${f.summary}"`); }

  // ── W-I8 top floor ──────────────────────────────────────────────────────────────────────
  { const d = D.decode('how many lights are on the top floor', T); ok('W-I8', d.kind === 'none' && d.refuse, `"top floor" → ${d.kind}${d.refuse ? ' refused' : ''}: ${d.desc}`);
    const r = D.decode('top 3 floors with most doors', T); ok('W-I8b', !(r.refuse && r.unknown && r.unknown.includes('top')), '"top" still works as a rank word when not followed by floor'); }

  // ── W-REG regression gold ───────────────────────────────────────────────────────────────
  for (const k of ['Terminal', 'HHS', 'Duplex', 'SampleHouse']) {
    eq('W-REG', k, 'how many doors', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%door%' OR LOWER(ifc_class) LIKE '%doorway%'");
    eq('W-REG', k, 'number of columns', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%column%' OR LOWER(ifc_class) LIKE '%pillar%' OR LOWER(ifc_class) LIKE '%post%'");
    eq('W-REG', k, 'total number of walls', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%wall%' OR LOWER(ifc_class) LIKE '%partition%'");
  }
  eq('W-REG', 'Terminal', 'show me all the stairs', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%stair%' OR LOWER(ifc_class) LIKE '%staircase%' OR LOWER(ifc_class) LIKE '%steps%'");
  { const d = D.decode('what is the most common element', T), f = run('Terminal', d), top = one('Terminal', 'SELECT ifc_class FROM elements_meta GROUP BY ifc_class ORDER BY COUNT(*) DESC LIMIT 1');
    // Augmented Display finding 4 (2026-12-06): the headline names the class in the decoder's OWN wording ("flow fitting"), never the raw IFC name; the independent rule is restated here
    const want = String(top).replace(/^Ifc/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
    ok('W-REG', f.summary.startsWith(want + ' \u2014') && !/Ifc/.test(f.summary), `most common element → "${f.summary}" (SQL truth ${top} → "${want}")`); }
  { const d = D.decode('doors not on level 1', H); const want = one('HHS', "SELECT COUNT(*) FROM elements_meta WHERE LOWER(ifc_class) LIKE '%door%' AND storey NOT IN ('Level 1')");
    ok('W-REG', num('HHS', d) === want, `HHS "doors not on level 1" → ${num('HHS', d)} (SQL truth ${want})`); }

  // ── W-I9 (G18 (8) rule 1, 2026-12-07) TWO DISCIPLINES ARE BOTH, OR A STATED REFUSAL — never the first one silently. Measured before the fix: "architecture and electrical" on Terminal answered 35,552 (ARC only), on HHS
  //    1,774 with no word that electrical was absent. Truth = an independent SQL count per discipline; the missing one is named in the plan, the summary AND the spoken sentence.
  const I9 = (Dec, label) => {
    const TCm = require(path.join(ROOT, 'common/talk/talk_core.js')), res = { judged: 0, bad: [] };
    for (const k of ['Terminal', 'HHS']) {
      const held = {}; for (const r of (dbs[k].exec('SELECT discipline, COUNT(*) FROM elements_meta WHERE discipline IS NOT NULL GROUP BY discipline')[0] || { values: [] }).values) held[r[0]] = r[1];
      const ctx = Object.assign({}, ctxs[k], { discCounts: held }), exec = (s, p) => dbs[k].exec(s, p || []);
      for (const [q, codes, words] of [['show architecture and electrical', ['ARC', 'ELEC'], ['architecture', 'electrical']], ['how many architecture and electrical', ['ARC', 'ELEC'], ['architecture', 'electrical']], ['show architecture and structure', ['ARC', 'STR'], ['architecture', 'structure']]]) {
        const d = Dec.decode(q, ctx), f = d && !d.refuse ? Dec.formatResult(d, exec, {}) : null, said = f ? TCm.sentenceOf(d, f) : null;
        const have = codes.filter(c => held[c] > 0), miss = codes.filter(c => !(held[c] > 0)), want = have.length ? one(k, "SELECT COUNT(*) FROM elements_meta WHERE discipline IN (" + have.map(c => "'" + c + "'").join(',') + ")") : 0;
        res.judged++; const got = f ? +(/^([\d,]+)/.exec(f.summary) || [0, '0'])[1].toString().replace(/,/g, '') : -1;
        const names = words.filter((w, i) => have.indexOf(codes[i]) >= 0 || true), missW = words.filter((w, i) => miss.indexOf(codes[i]) >= 0);
        const said_ok = said && have.every((c, i) => said.indexOf(words[codes.indexOf(c)]) >= 0) && missW.every(w => said.indexOf('no ' + w) >= 0 || said.indexOf(w) >= 0) && (!missW.length || /^The file has no /.test(said));
        if (!(got === want && said_ok && (!missW.length || (f.summary.indexOf('has no ' + missW[0]) >= 0)))) res.bad.push(k + ' ' + q + ': got ' + got + ' want ' + want + ' said ' + JSON.stringify(said));
      }
    }
    console.log('  [' + label + '] W-I9 judged ' + res.judged + ' two-discipline questions over 2 DBs, wrong ' + res.bad.length + (res.bad.length ? ' e.g. ' + res.bad.slice(0, 3).join(' | ') : ''));
    return res;
  };
  { const r = I9(D, 'shipped'); ok('W-I9', r.judged === 6 && r.bad.length === 0, `two disciplines = both (Terminal ARC∪ELEC == SQL) or the absent one NAMED (HHS has no ELEC: "The file has no electrical elements; showing …"); judged ${r.judged}, wrong ${r.bad.length}`);
    if (r.judged === 0) console.log('INCONCLUSIVE W-I9: nothing judged'); }
  { const m9 = SRC.replace("words.push(t); } }", "words.push(t); break; } }"); ok('MUT9-src', m9 !== SRC, 'mutant built (the OLD one-discipline parse: first discipline token only)');
    const r = I9(load(m9), 'MUTANT one discipline'); ok('MUT9', r.bad.length > 0, `RED CONTROL: with the old one-discipline parse ${r.bad.length} of ${r.judged} two-discipline questions are wrong → W-I9 detects the silent drop`); }

  // ── RED CONTROL: guard removed must FAIL W-I1 ───────────────────────────────────────────
  const mutSrc = SRC.replace("if (P.unknown.length) return refuse(", "if (false && P.unknown.length) return refuse(");
  ok('MUT-src', mutSrc !== SRC, 'mutant built (unknown-word refusal disabled)');
  const mc = corpus(load(mutSrc), 'MUTANT guard off');
  ok('MUT', mc.silent > 0, `RED CONTROL: with the guard off the corpus is silent-wrong ${mc.silent}/${mc.n} → W-I1 is detecting the defect`);

  console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} — ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
