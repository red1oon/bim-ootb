// ⚠ DO NOT REMOVE — WITNESS W-GUIDE-SCOPE / G12 (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §Lend-back). READ viewer/tests/witness_nlp_scope.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "Find's selection is the scope of the NL question — exactly, and never invisibly".
//   A scope that is silently dropped gives a building-wide number under a scoped label; a scope that is applied but not stated gives a right number nobody can trust.
// Real DBs: Terminal_meta (48k), HHS_Office (6.9k). Ground truth = independent SQL here, never the decoder's own plan.
//   S1 discipline scope · S2 storey scope · S3 type scope · S4 discipline AND storey · S5 rank in scope · S6 breakdown in scope · S7 floor-rank in scope
//   S8 cost plan guids · S9 qto in scope · S10 EVERY answer states its scope · S11 empty scope == no scope (no regression) · S12/S13 contradiction → chooser, never an answer
//   S14 "selected/here" with no scope → honest refusal · S15 name scope · S16 qto + name scope refused
//   RED CONTROLS: M1 scope dropped from every WHERE must FAIL S1/S2 · M2 scope applied but not stated must FAIL S10, else INCONCLUSIVE.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const SRC = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console }); return m.exports; };
const DBS = { Terminal: 'modeller/Terminal_meta.db', HHS: 'buildings/HHS_Office_Federated_extracted.db' };
let fail = 0, pass = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };
const NOUNS = { door: "LOWER(ifc_class) LIKE '%door%'", window: "LOWER(ifc_class) LIKE '%window%'", wall: "(LOWER(ifc_class) LIKE '%wall%' OR LOWER(ifc_class) LIKE '%partition%')",
  column: "LOWER(ifc_class) LIKE '%column%'", beam: "(LOWER(ifc_class) LIKE '%beam%' OR LOWER(ifc_class) LIKE '%member%')", pipe: "LOWER(ifc_class) LIKE '%pipe%'", slab: "(LOWER(ifc_class) LIKE '%slab%' OR LOWER(ifc_class) LIKE '%floor%' OR LOWER(ifc_class) LIKE '%deck%')" };

(async () => {
  const SQL = await initSqlJs(), D = load(SRC);
  const run = (name, D2) => {
    const db = new SQL.Database(fs.readFileSync(path.join(ROOT, DBS[name])));
    const col = q => { const r = db.exec(q); return r[0] ? r[0].values.map(v => v[0]) : []; };
    const one = (q, p) => { const r = db.exec(q, p || []); return r[0] ? r[0].values[0][0] : 0; };
    const base = { storeys: col('SELECT DISTINCT storey FROM elements_meta WHERE storey IS NOT NULL'), classes: col('SELECT DISTINCT ifc_class FROM elements_meta'), materials: col('SELECT DISTINCT material_name FROM elements_meta WHERE material_name IS NOT NULL') };
    const exec = (s, p) => db.exec(s, p || []);
    const ans = (q, scope, dec) => { const d = (dec || D2).decode(q, Object.assign({}, base, { scope })); return { d, f: d.kind === 'none' ? null : (dec || D2).formatResult(d, exec, {}) }; };
    const num = a => { const m = a.f && /^([\d,]+)/.exec(a.f.summary); return m ? +m[1].replace(/,/g, '') : -1; };
    // a real scope with data: the discipline + storey holding the most elements
    // best noun for a scope: prefer one where the scoped count is DISCRIMINATING (< building-wide), else the biggest — a scope that equals the whole building proves nothing
    const best = (where, params) => { let bn = null, bc = 0, bt = 0, dn = null, dc = 0, dt = 0;
      for (const n in NOUNS) { const c = one('SELECT COUNT(*) FROM elements_meta WHERE ' + NOUNS[n] + ' AND ' + where, params), t = one('SELECT COUNT(*) FROM elements_meta WHERE ' + NOUNS[n]);
        if (c > bc) { bc = c; bn = n; bt = t; } if (c > 0 && c < t && c > dc) { dc = c; dn = n; dt = t; } }
      return dn ? { n: dn, c: dc, total: dt, disc: true } : { n: bn, c: bc, total: bt, disc: false }; };
    const discs = col('SELECT discipline FROM elements_meta WHERE discipline IS NOT NULL GROUP BY discipline ORDER BY COUNT(*) DESC');
    const disc = discs.find(d => best('discipline = ?', [d]).disc) || discs.find(d => best('discipline = ?', [d]).c > 0) || discs[0];   // a discipline whose scoped count really differs from the whole
    const storeysBySize = col("SELECT storey FROM elements_meta WHERE storey IS NOT NULL AND LOWER(storey) NOT LIKE '%unknown%' GROUP BY storey ORDER BY COUNT(*) DESC");
    const stor = storeysBySize.find(st => best('storey = ?', [st]).c > 0) || storeysBySize[0];
    return { db, col, one, base, ans, num, disc, stor, best, exec };
  };
  const results = {};
  const suite = (name, D2, label) => {
    const R = run(name, D2); results[name] = R; const tag = id => id + (label ? '[' + label + ']' : '');
    const { ans, num, one, disc, stor, best } = R;
    // S1 discipline scope — discriminating by construction: a class that SPANS disciplines, scoped to one of them (type + discipline, bare "how many")
    { const rows = R.db.exec("SELECT ifc_class, discipline, COUNT(*) FROM elements_meta WHERE discipline IS NOT NULL GROUP BY 1,2")[0].values;
      const byCls = {}; rows.forEach(([c, d, n]) => { (byCls[c] = byCls[c] || []).push([d, n]); });
      const span = Object.keys(byCls).filter(c => byCls[c].length >= 2).sort((x, y) => byCls[y].reduce((q, r) => q + r[1], 0) - byCls[x].reduce((q, r) => q + r[1], 0))[0];
      if (!span) {   // every class lives in ONE discipline here → discriminate on the whole discipline: bare "how many" with a discipline scope
        const dd = R.col('SELECT discipline FROM elements_meta WHERE discipline IS NOT NULL GROUP BY discipline ORDER BY COUNT(*) ASC LIMIT 1')[0], want = one('SELECT COUNT(*) FROM elements_meta WHERE discipline = ?', [dd]), tot = one('SELECT COUNT(*) FROM elements_meta');
        const a = ans('how many', { disciplines: [dd] });
        ok(tag('S1') + ' ' + name, want > 0 && want < tot && num(a) === want, `bare "how many" scoped to disc ${dd} → ${num(a)} (SQL ${want}, building ${tot})`); }
      else { const d2 = byCls[span].slice().sort((x, y) => y[1] - x[1])[0][0], want = one('SELECT COUNT(*) FROM elements_meta WHERE ifc_class = ? AND discipline = ?', [span, d2]), tot = one('SELECT COUNT(*) FROM elements_meta WHERE ifc_class = ?', [span]);
        const a = ans('how many', { disciplines: [d2], type: span });
        ok(tag('S1') + ' ' + name, want > 0 && want < tot && num(a) === want, `${span} scoped to disc ${d2} → ${num(a)} (SQL ${want}, class-wide ${tot})`); } }
    // S2 storey scope
    { const b = best('storey = ?', [stor]); const a = ans('how many ' + b.n + 's', { storeys: [stor] });
      ok(tag('S2') + ' ' + name, b.c > 0 && b.disc && num(a) === b.c, `"how many ${b.n}s" scope storey ${stor} → ${num(a)} (SQL ${b.c}, building-wide ${b.total}${b.disc ? '' : ' — NON-DISCRIMINATING'})`); }
    // S3 type scope + bare verb counts the selection
    { const cls = R.col('SELECT ifc_class FROM elements_meta GROUP BY ifc_class ORDER BY COUNT(*) DESC LIMIT 1')[0];
      const a = ans('how many', { type: cls }), t = one('SELECT COUNT(*) FROM elements_meta WHERE ifc_class = ?', [cls]);
      ok(tag('S3') + ' ' + name, num(a) === t, `"how many" scope type ${cls} → ${num(a)} (SQL ${t})`); }
    // S4 discipline AND storey
    { const b = best('discipline = ? AND storey = ?', [disc, stor]);
      if (b.c > 0) { const a = ans('how many ' + b.n + 's', { disciplines: [disc], storeys: [stor] }); ok(tag('S4') + ' ' + name, num(a) === b.c, `disc ${disc} AND storey ${stor} "${b.n}" → ${num(a)} (SQL ${b.c})`); }
      else console.log('SKIP S4 ' + name + ' (no noun in disc∧storey)'); }
    // S5 rank in scope
    { const top = one('SELECT ifc_class FROM elements_meta WHERE discipline = ? GROUP BY ifc_class ORDER BY COUNT(*) DESC LIMIT 1', [disc]);
      const a = ans('what is the most common element', { disciplines: [disc] });
      ok(tag('S5') + ' ' + name, a.f && a.f.summary.startsWith(String(top).replace(/^Ifc/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase() + ' \u2014'), `most common in ${disc} → "${a.f && a.f.summary}" (SQL ${top}; the headline names the class in the decoder's own wording since 2026-12-06, Augmented Display finding 4)`); }
    // S6 breakdown in scope: disciplines present on the storey
    { const n = one('SELECT COUNT(DISTINCT discipline) FROM elements_meta WHERE storey = ? AND discipline IS NOT NULL', [stor]);
      const a = ans('what disciplines are there', { storeys: [stor] });
      ok(tag('S6') + ' ' + name, a.f && a.f.summary.startsWith(n + ' disciplines'), `disciplines on ${stor} → "${a.f && a.f.summary}" (SQL ${n})`); }
    // S7 floor-rank in scope
    { const b = best('discipline = ?', [disc]);
      const top = one('SELECT storey FROM elements_meta WHERE ' + NOUNS[b.n] + ' AND discipline = ? AND storey IS NOT NULL GROUP BY storey ORDER BY COUNT(*) DESC LIMIT 1', [disc]);
      const a = ans('which floor has the most ' + b.n + 's', { disciplines: [disc] });
      ok(tag('S7') + ' ' + name, a.f && a.f.summary.startsWith(top), `floor with most ${b.n}s in ${disc} → "${a.f && a.f.summary}" (SQL ${top})`); }
    // S8 cost plan = the scoped guids
    { const a = ans('total cost', { disciplines: [disc] }); const want = one('SELECT COUNT(*) FROM elements_meta WHERE discipline = ?', [disc]);
      const got = a.d.kind === 'cost' ? R.exec(a.d.sql, a.d.params)[0].values.length : -1;
      ok(tag('S8') + ' ' + name, got === want, `"total cost" scope ${disc} → ${got} guids (SQL ${want})`); }
    // S10 every answer states its scope
    { const qs = ['how many ' + best('discipline = ?', [disc]).n + 's', 'what is the most common element', 'what disciplines are there', 'total cost'];
      const allStated = qs.every(q => { const a = ans(q, { disciplines: [disc] }); return a.d.kind !== 'none' && a.d.desc.indexOf('· in ' + disc) >= 0; });
      ok(tag('S10') + ' ' + name, allStated, `${qs.length} answers each state "· in ${disc}"`); }
    // S11 empty scope == no scope
    { const q = 'how many doors'; const x = ans(q, undefined), y = ans(q, {}), z = ans(q, { disciplines: [], storeys: [], type: '', name: '' });
      ok(tag('S11') + ' ' + name, x.d.sql === y.d.sql && x.d.sql === z.d.sql && x.d.desc === z.d.desc && !/ in /.test(x.d.desc.replace(/\bon\b/, '')), 'empty scope = no scope (same plan, no scope text)'); }
    // S12 contradicting discipline
    { const other = disc === 'ELEC' ? 'plumbing' : 'electrical'; const a = ans('how many doors ' + other, { disciplines: [disc] });
      ok(tag('S12') + ' ' + name, a.d.kind === 'none' && a.d.needs === 'choose' && a.d.choose.length === 2, `scope ${disc} vs typed "${other}" → chooser, not an answer`); }
    // S13 contradicting storey
    { const stors = R.base.storeys, other = stors.find(s => s !== stor);
      const lvl = (other.match(/\d+/) || [])[0];
      if (lvl) { const a = ans('how many doors on level ' + parseInt(lvl, 10), { storeys: [stor] }); const resolved = a.d.kind === 'none' ? a.d.needs : 'answered:' + a.d.desc;
        const disjoint = !(String(stor).match(/\d+/g) || []).map(Number).includes(parseInt(lvl, 10));
        ok(tag('S13') + ' ' + name, !disjoint || resolved === 'choose', `scope ${stor} vs typed "level ${parseInt(lvl, 10)}" → ${resolved}`); }
      else console.log('SKIP S13 ' + name); }
    // S14 here/selected
    { const none = ans('how many doors here', undefined), has = ans('how many doors here', { disciplines: [disc] });
      ok(tag('S14') + ' ' + name, none.d.needs === 'scope' && has.d.kind !== 'none', `"here" with no scope → refuse(${none.d.needs}); with scope → ${has.d.kind}`); }
    // S15 name scope
    { const a = ans('how many', { name: 'door' }), t = one("SELECT COUNT(*) FROM elements_meta WHERE LOWER(element_name) LIKE '%door%'");
      ok(tag('S15') + ' ' + name, num(a) === t || (t === 0 && /^No results/.test(a.f.summary)), `scope name "door" → ${a.f && a.f.summary} (SQL ${t})`); }
    return R;
  };
  suite('Terminal', D); suite('HHS', D);
  // S9 / S16 need qto_cache (HHS has it, Terminal does not)
  { const R = results.HHS, stor = R.stor;
    const a = R.ans('total area of walls', { storeys: [stor] }); const want = R.one("SELECT ROUND(SUM(qty)) FROM qto_cache WHERE uom='M2' AND (LOWER(ifc_class) LIKE '%wall%' OR LOWER(ifc_class) LIKE '%partition%') AND storey = ?", [stor]);
    const got = a.f ? +(/^([\d,]+)/.exec(a.f.summary) || [0, -1])[1].toString().replace(/,/g, '') : -1;
    ok('S9', got === want, `HHS "total area of walls" scope ${stor} → ${a.f && a.f.summary} (SQL ${want})`);
    const n = R.ans('total area of walls', { name: 'wall' }); ok('S16', n.d.kind === 'none' && n.d.refuse, 'qto + name scope refused, not silently building-wide'); }
  // RED CONTROLS
    const m1src = SRC.replace("return { sql: w.join(' AND '), params: p, qsql: qw.join(' AND '), qparams: qp,", "return { sql: '1=1', params: [], qsql: '1=1', qparams: [],");
  ok('M1-src', m1src !== SRC, 'mutant M1 built (scope dropped from every WHERE)');
  { const m1 = load(m1src); const R = run('HHS', m1), b = R.best('storey = ?', [R.stor]); const a = R.ans('how many ' + b.n + 's', { storeys: [R.stor] }, m1);
    ok('M1', b.disc && R.num(a) !== b.c, `RED CONTROL: scope dropped → "${b.n}" count ${R.num(a)} ≠ scoped SQL ${b.c} (building-wide ${b.total}) → S2 detects it`); }
  const m2src = SRC.replace("_d.desc += ' \\u00b7 in ' + S.label; _d.scope = S.label;", "_d.scope = S.label;");
  ok('M2-src', m2src !== SRC, 'mutant M2 built (scope applied but not stated)');
  { const R = run('Terminal', load(m2src)); const a = R.ans('how many ' + R.best('discipline = ?', [R.disc]).n + 's', { disciplines: [R.disc] }, load(m2src));
    ok('M2', a.d.desc.indexOf('· in ' + R.disc) < 0, 'RED CONTROL: scope not stated → desc lacks it → S10 detects it'); }
  // S17 (§91, bim-ootb prompts/PDF2BIM_VECTOR_PROBE.md): a question's own words are never its scope. The Find panel's chip writes "total cost" into Find's name box;
  //   since G12 that name became the scope and the UAT guide's B3.1 path answered "No results" (bisected to #3663). nlp.js _scopeFor is the rule; judged on its source.
  { const NL = fs.readFileSync(path.join(ROOT, 'viewer/nlp.js'), 'utf8'), m = /const _scopeFor = (\(sc, q\) => \{[^\n]*\});/.exec(NL);
    const S17 = src => { const mm = /const _scopeFor = (\(sc, q\) => \{[^\n]*\});/.exec(src); if (!mm) return 'no _scopeFor'; const f = vm.runInNewContext(mm[1], {});
      const c = [[f({ disciplines: [], storeys: [], type: '', name: 'total cost' }, 'total cost'), null], [f({ disciplines: [], storeys: [], type: '', name: ' Total Cost ' }, 'total cost'), null],
        [JSON.stringify(f({ disciplines: ['ARC'], storeys: [], type: '', name: 'total cost' }, 'total cost')), JSON.stringify({ disciplines: ['ARC'], storeys: [], type: '', name: '' })],
        [JSON.stringify(f({ disciplines: [], storeys: [], type: '', name: 'door' }, 'total cost')), JSON.stringify({ disciplines: [], storeys: [], type: '', name: 'door' })]];
      const bad = c.map((x, i) => x[0] === x[1] ? null : i).filter(i => i !== null); return bad.length ? 'case ' + bad.join(',') + ' wrong' : ''; };
    const r = m ? S17(NL) : 'no _scopeFor in nlp.js';
    ok('S17', r === '' && /scope: _scopeNow\(text\), last:/.test(NL) && /scope: _scopeNow\(text\), usage:/.test(NL), "the question's own words are never its scope: Find's name box = the question -> no name scope; other facets kept; a real name filter kept; both decode sites pass the question" + (r ? ' — ' + r : ''));
    const mut = NL.replace(/const _scopeFor = \(sc, q\) => \{[^\n]*\};/, 'const _scopeFor = (sc, q) => { return sc; };');
    ok('M3', mut !== NL && S17(mut) !== '', 'RED CONTROL: the #3663 behaviour (the name box always a scope) -> S17 detects it (' + S17(mut) + ')'); }
  console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} — ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
