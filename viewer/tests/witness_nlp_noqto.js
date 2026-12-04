// ⚠ DO NOT REMOVE — WITNESS W-NLP-NOQTO / G7 (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G7). READ viewer/tests/witness_nlp_noqto.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "a quantity the file does not hold is SAID so — never a missing-table throw (which fell into the legacy regex guess) and never '0 m³' for absent data".
// Real DBs: Terminal_meta / Duplex / SampleHouse (no qto_cache) and HHS_Office (qto_cache with M2/M/EA, no M3). Truth = independent SQL here (sqlite_master, uom counts, SUM(qty)).
//   Q1 no-qto DB: area/length/volume → refused needs=data, no SQL planned      Q2 HHS volume (no M3 rows) → refused, not "0 m³"
//   Q3 HHS area/length still answered and == independent SUM(qty) — discriminating: the rule must not over-refuse
//   Q4 no quantity question is suggested on a no-qto DB      Q5 both callers (nlp.js, find_ask.js) mine qtoUoms (through ctxFrom since G13)
//   Q6 a quantity matching NO take-off rows (HHS pipe length) → "No results", not "0 m" — truth = matching row count here
//   RED CONTROL MUT: the G7 rule removed from a decoder copy → Q1 must FAIL (formatResult throws on the missing table), else the verdict is INCONCLUSIVE.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const SRC = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console }); return m.exports; };
const DBS = { Terminal: 'modeller/Terminal_meta.db', HHS: 'buildings/HHS_Office_Federated_extracted.db', Duplex: 'modeller/Duplex_extracted.db', SampleHouse: 'modeller/SampleHouse_extracted.db' };
const QS = ['total area of walls', 'what is the total area of the slabs', 'pipe length', 'total length of beams', 'what is the volume of the slabs', 'total volume of walls on level 1'];
let fail = 0, pass = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };

(async () => {
  const SQL = await initSqlJs(), E = {};
  for (const k in DBS) {
    const db = new SQL.Database(fs.readFileSync(path.join(ROOT, DBS[k])));
    const col = q => { try { const r = db.exec(q); return r[0] ? r[0].values.map(v => v[0]) : []; } catch (e) { return []; } };
    const hasT = db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='qto_cache'").length > 0;   // independent truth
    const cc = {}; db.exec('SELECT ifc_class, COUNT(*) FROM elements_meta GROUP BY ifc_class')[0].values.forEach(([c, n]) => { cc[c] = n; });
    const ctx = { storeys: col('SELECT DISTINCT storey FROM elements_meta WHERE storey IS NOT NULL'), classes: Object.keys(cc), classCounts: cc,
      materials: col('SELECT DISTINCT material_name FROM elements_meta WHERE material_name IS NOT NULL'), hasQto: hasT, qtoUoms: col('SELECT DISTINCT uom FROM qto_cache') };
    E[k] = { db, ctx, hasT, exec: (s, p) => db.exec(s, p || []) };
  }
  // Q1/MUT core: every quantity question on every no-qto DB → refused needs=data; returns the list of violations
  const q1 = (D) => { const bad = [];
    for (const k in E) { if (E[k].hasT) continue;
      for (const q of QS) {
        let d, f; try { d = D.decode(q, E[k].ctx); if (!d.refuse) f = D.formatResult(d, E[k].exec, {}); } catch (e) { bad.push(k + ' "' + q + '" THROWS ' + e.message); continue; }
        if (!(d.refuse && d.needs === 'data' && !d.sql)) bad.push(k + ' "' + q + '" → ' + (d.refuse ? 'needs=' + d.needs : (f && f.summary)));
      } }
    return bad; };
  const D = load(SRC);
  const noq = Object.keys(E).filter(k => !E[k].hasT);
  ok('T0', noq.length >= 3 && E.HHS.hasT, 'truth: no qto_cache in ' + noq.join('/') + '; HHS has one (uoms ' + E.HHS.ctx.qtoUoms.join('/') + ')');
  { const bad = q1(D); ok('Q1', bad.length === 0, `${noq.length * QS.length} quantity questions on no-qto DBs → refused needs=data, no SQL` + (bad.length ? ' — ' + bad.slice(0, 3).join(' ; ') : ''));
    const s = D.decode('total area of walls', E.Terminal.ctx); console.log('   e.g. Terminal: "' + s.desc + '"'); }
  { const m3 = E.HHS.db.exec("SELECT COUNT(*) FROM qto_cache WHERE uom='M3'")[0].values[0][0];
    const d = D.decode('what is the volume of the slabs', E.HHS.ctx);
    ok('Q2', m3 === 0 && d.refuse && d.needs === 'data', `HHS has ${m3} M3 rows → volume refused (${d.refuse ? d.desc : 'ANSWERED ' + D.formatResult(d, E.HHS.exec, {}).summary})`); }
  { const bad = [];
    for (const [q, uom, cls] of [['total area of walls', 'M2', 'wall'], ['total area of slabs', 'M2', 'slab'], ['total length of beams', 'M', 'beam']]) {
      const d = D.decode(q, E.HHS.ctx);
      if (d.refuse) { bad.push(q + ' over-refused: ' + d.desc); continue; }
      const got = +(/^([\d,]+)/.exec(D.formatResult(d, E.HHS.exec, {}).summary) || [0, '-1'])[1].replace(/,/g, '');
      const pats = (D.SYNONYMS[cls] || [cls]).map(x => '%' + x + '%');   // the decoder's PUBLISHED synonym table, assembled into LIKE-OR here (beam = beam|member)
      const tr = Math.round(E.HHS.db.exec('SELECT COALESCE(SUM(qty),0) FROM qto_cache WHERE uom=? AND (' + pats.map(() => 'LOWER(ifc_class) LIKE ?').join(' OR ') + ')', [uom].concat(pats))[0].values[0][0]);
      if (got !== tr) bad.push(`${q}: ${got} ≠ truth ${tr}`); else console.log(`   ${q}: ${got} == SUM(qty) ${tr}`);
    }
    ok('Q3', bad.length === 0, 'HHS area/length still answered and == independent SUM(qty)' + (bad.length ? ' — ' + bad.join(' ; ') : '')); }
  { const bad = [];
    for (const k of noq) D.suggest('', E[k].ctx, { max: 80 }).concat(D.suggest('total', E[k].ctx, { max: 80 })).forEach(x => { if (x.kind === 'qto' || /\b(area|length|volume)\b/.test(x.q)) bad.push(k + ': ' + x.q); });
    ok('Q4', bad.length === 0, 'no quantity question suggested on ' + noq.join('/') + (bad.length ? ' — ' + bad.slice(0, 3).join(' ; ') : '')); }
  { const nlp = fs.readFileSync(path.join(ROOT, 'viewer/nlp.js'), 'utf8'), fa = fs.readFileSync(path.join(ROOT, 'viewer/find_ask.js'), 'utf8');
    // G13: both callers take their context from the ONE miner BimDecoder.ctxFrom — which must mine qtoUoms (and is run here on the no-qto DB: [] → the refusal)
    const viaCtx = /BimDecoder\.ctxFrom\(/.test(nlp) && /BimDecoder\.ctxFrom\(/.test(fa) && /ctx\.qtoUoms = q\('SELECT DISTINCT uom FROM qto_cache'\)/.test(SRC);
    const mined = viaCtx ? D.ctxFrom(s => E.Terminal.db.exec(s)) : null;
    ok('Q5', viaCtx && Array.isArray(mined.qtoUoms) && mined.qtoUoms.length === 0 && D.decode('total area of walls', mined).needs === 'data', 'nlp.js and find_ask.js mine qtoUoms through ctxFrom; on Terminal it is [] and the question is refused needs=data'); }
  { const d = D.decode('pipe length', E.HHS.ctx), f = D.formatResult(d, E.HHS.exec, {});
    const pats = (D.SYNONYMS.pipe || ['pipe']).map(x => '%' + x + '%');
    const rows = E.HHS.db.exec("SELECT COUNT(*) FROM qto_cache WHERE uom='M' AND (" + pats.map(() => 'LOWER(ifc_class) LIKE ?').join(' OR ') + ')', pats)[0].values[0][0];
    ok('Q6', rows === 0 && /^No results/.test(f.summary), `HHS pipe length: ${rows} matching take-off rows → "${f.summary}"`); }
  // MUT: the G7 rule removed → Q1 must fail
  { const cut = SRC.replace(/if \(Array\.isArray\(ctx\.qtoUoms\)[^\n]*\n[^\n]*\n/, '');
    const bad = cut === SRC ? ['mutation did not apply'] : q1(load(cut));
    ok('MUT', cut !== SRC && bad.length > 0, 'G7 rule removed → Q1 fails (' + bad.length + ' violations, e.g. ' + (bad[0] || '-') + ')'); }
  console.log(`\nW-NLP-NOQTO ${fail ? 'FAIL' : 'PASS'} ${pass}/${pass + fail}`);
  process.exitCode = fail ? 1 : 0;
})();
