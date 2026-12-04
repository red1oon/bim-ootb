// ⚠ DO NOT REMOVE — WITNESS W-NLP-BUCKETA / G6 (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G6). READ viewer/tests/witness_nlp_bucketa.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "the bucket-A questions users ask (compare, an element id, a name, materials, the top floor) are answered EXACTLY from the file,
//   or refused with the reason — never guessed". Before G6 all of them were refused (relational / did not understand).
// Real DBs: HHS_Office, Terminal_meta, Duplex. Truth = independent SQL here (published SYNONYMS → LIKE-OR; exact storey strings; spatial_structure.center_z).
//   B1 compare two nouns == two SQL counts       B2 compare two storeys == two SQL counts       B3 a one-sided compare → refused relational
//   B4 (G14a) a real 22-char id typed as FREE TEXT is no longer a decoder value → refused (never answered): the GUID lookup MOVED to `#` = W-NLP-HASHGUID
//      (viewer/tests/witness_nlp_hashguid.js H1 exact id · H2 prefix count · H3 case kept · H5 this refusal) — one GUID path in the app, common/help/help_guid.js      B5 named / called / "quoted" == SQL LIKE; no cue → still refused
//   B6 material breakdown == SQL GROUP BY with the NULL bucket kept; "no material assigned" == SQL IS NULL count
//   B7 top floor refused (needs=data) where SQL shows a storey without elevation (all 3 DBs); CONTROL: HHS's real elevations with only its elevated storeys → == SQL argmax
//   B8 suggest never offers an element name
//   RED CONTROLS: MUT1 compare keeps one operand → B1 FAILS; else INCONCLUSIVE. (MUT2 'the GUID lowercased → B4 fails' MOVED with the GUID path: W-NLP-HASHGUID MUT, HelpGuid caseless → H3 fails.)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const SRC = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console }); return m.exports; };
const DBS = { HHS: 'buildings/HHS_Office_Federated_extracted.db', Terminal: 'modeller/Terminal_meta.db', Duplex: 'modeller/Duplex_extracted.db' };
let fail = 0, pass = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };

(async () => {
  const SQL = await initSqlJs(), E = {};
  for (const k in DBS) {
    const db = new SQL.Database(fs.readFileSync(path.join(ROOT, DBS[k])));
    const rows = (q, p) => { try { const r = db.exec(q, p || []); return r[0] ? r[0].values : []; } catch (e) { return []; } };
    const col = q => rows(q).map(v => v[0]);
    const storeyElev = Object.fromEntries(rows("SELECT name, center_z FROM spatial_structure WHERE type = 'IfcBuildingStorey' AND center_z IS NOT NULL"));
    E[k] = { db, rows, one: (q, p) => (rows(q, p)[0] || [0])[0], exec: (s, p) => db.exec(s, p || []),
      ctx: { storeys: col('SELECT DISTINCT storey FROM elements_meta WHERE storey IS NOT NULL'), classes: col('SELECT DISTINCT ifc_class FROM elements_meta'),
             materials: col('SELECT DISTINCT material_name FROM elements_meta WHERE material_name IS NOT NULL'), qtoUoms: col('SELECT DISTINCT uom FROM qto_cache'), storeyElev } };
  }
  const like = (D, noun) => { const pats = (D.SYNONYMS[noun] || [noun]).map(x => '%' + x + '%'); return { sql: '(' + pats.map(() => 'LOWER(ifc_class) LIKE ?').join(' OR ') + ')', params: pats }; };
  const cnt = (D, k, noun, storey) => { const w = [], p = []; if (noun) { const l = like(D, noun); w.push(l.sql); p.push(...l.params); } if (storey) { w.push('storey = ?'); p.push(storey); }
    return E[k].one('SELECT COUNT(*) FROM elements_meta' + (w.length ? ' WHERE ' + w.join(' AND ') : ''), p); };
  const ans = (D, k, q, ctx) => { const d = D.decode(q, ctx || E[k].ctx); return { d, f: d.refuse || d.kind === 'none' ? null : D.formatResult(d, E[k].exec, {}) }; };
  const pairOf = f => f && f.table && f.table.vals ? f.table.vals.map(v => v[1]) : [];
  const D = load(SRC);

  const b1 = (D) => { const bad = [];
    for (const [k, q, a, b, st] of [['HHS', 'compare doors and walls on level 2', 'door', 'wall', 'Level 2'], ['Terminal', 'are there more doors than walls', 'door', 'wall', null], ['HHS', 'doors vs columns', 'door', 'column', null]]) {
      const r = ans(D, k, q), got = pairOf(r.f), tr = [cnt(D, k, a, st), cnt(D, k, b, st)];
      if (r.d.kind !== 'compare' || got.join() !== tr.join()) bad.push(`${k} "${q}": ${r.d.kind} ${got.join('/')} ≠ SQL ${tr.join('/')}`); else console.log(`   ${k} "${q}" → ${r.f.summary}`);
    } return bad; };
  { const bad = b1(D); ok('B1', !bad.length, 'compare two element nouns == two SQL counts' + (bad.length ? ' — ' + bad.join(' ; ') : '')); }
  { const bad = [];
    for (const [k, q, noun, s1, s2] of [['HHS', 'compare level 1 and level 2', null, 'Level 1', 'Level 2'], ['HHS', 'doors on level 1 vs level 3', 'door', 'Level 1', 'Level 3'], ['HHS', 'how many doors on level 1 vs 2', 'door', 'Level 1', 'Level 2']]) {
      const r = ans(D, k, q), got = pairOf(r.f), tr = [cnt(D, k, noun, s1), cnt(D, k, noun, s2)];
      if (r.d.kind !== 'compare' || got.join() !== tr.join() || tr[0] === tr[1]) bad.push(`"${q}": ${got.join('/')} ≠ SQL ${tr.join('/')}`); else console.log(`   "${q}" → ${r.f.summary}`);
    } ok('B2', !bad.length, 'compare two storeys == two SQL counts (and the two differ: discriminating)' + (bad.length ? ' — ' + bad.join(' ; ') : '')); }
  { const r = D.decode('compare doors on level 1', E.HHS.ctx); ok('B3', r.refuse && r.needs === 'relational', 'one-sided compare → refused: "' + r.desc + '"'); }
  const g = E.HHS.rows("SELECT guid FROM elements_meta WHERE guid GLOB '*[a-z]*' AND ifc_class = 'IfcDoor' LIMIT 1")[0][0];
  const flip = g.replace(/[a-z]/, c => c.toUpperCase());
  // G14a: B4 = the new truth — the decoder answers NO GUID (the real id and its case-flipped twin both refused); the lookup is `#` (W-NLP-HASHGUID)
  const b4 = (D) => { const r1 = ans(D, 'HHS', 'where is element ' + g), r2 = ans(D, 'HHS', 'show ' + flip), sqlG = E.HHS.one('SELECT COUNT(*) FROM elements_meta WHERE guid = ?', [g]);
    return { pass: sqlG === 1 && !r1.f && r1.d.refuse && !r2.f && r2.d.refuse,
      msg: `"where is element ${g}" (SQL rows ${sqlG}) → ${r1.f ? 'ANSWERED ' + r1.f.summary : 'refused needs=' + r1.d.needs}; "show ${flip}" → ${r2.f ? 'ANSWERED ' + r2.f.summary : 'refused needs=' + r2.d.needs} — moved to # (W-NLP-HASHGUID)` }; };
  { const r = b4(D); ok('B4', r.pass, r.msg); }
  { const nm = 'Drehflügel', tr = E.HHS.one("SELECT COUNT(*) FROM elements_meta WHERE " + like(D, 'door').sql + " AND LOWER(element_name) LIKE ?", like(D, 'door').params.concat(['%' + nm.toLowerCase() + '%']));
    const got = ['doors named "' + nm + '"', 'doors called ' + nm, 'show doors “' + nm + '”'].map(q => { const r = ans(D, 'HHS', q); return r.f ? +(/^([\d,]+)/.exec(r.f.summary) || [0, '-1'])[1].replace(/,/g, '') : r.d.desc; });
    const nocue = D.decode('doors drehflugel', E.HHS.ctx);
    ok('B5', got.every(x => x === tr) && tr > 0 && nocue.refuse, `named / called / quoted → ${got.join(' / ')} == SQL LIKE ${tr}; without a cue → refused ${nocue.needs}`); }
  { const r = ans(D, 'HHS', 'walls by material'), l = like(D, 'wall');
    const tr = E.HHS.rows("SELECT COALESCE(NULLIF(material_name, ''), '(no material assigned)'), COUNT(*) FROM elements_meta WHERE " + l.sql + ' GROUP BY 1 ORDER BY 2 DESC, 1', l.params);
    const got = (r.f ? r.f.table.vals : []).slice().sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
    const nn = E.HHS.one("SELECT COUNT(*) FROM elements_meta WHERE material_name IS NULL OR material_name = ''"), rn = ans(D, 'HHS', 'show elements with no material assigned');
    const gotN = rn.f ? +(/^([\d,]+)/.exec(rn.f.summary) || [0, '-1'])[1].replace(/,/g, '') : -1;
    ok('B6', JSON.stringify(got) === JSON.stringify(tr) && tr.some(x => x[0] === '(no material assigned)') && gotN === nn,
      `walls by material == SQL GROUP BY (${tr.length} rows incl. no-material) → "${r.f && r.f.summary}"; no material assigned ${gotN} == SQL ${nn}`); }
  { const bad = [];
    for (const k of Object.keys(E)) {
      const lacks = E[k].ctx.storeys.filter(x => !/^unknown$/i.test(x) && typeof E[k].ctx.storeyElev[x] !== 'number');
      const d = D.decode('how many doors on the top floor', E[k].ctx);
      if (!(lacks.length && d.refuse && d.needs === 'data')) bad.push(k + ': lacks ' + lacks.length + ' → ' + (d.refuse ? d.needs : d.desc)); else console.log(`   ${k}: ${lacks.length} storey(s) without elevation (e.g. "${lacks[0]}") → refused data`);
    }
    // CONTROL (labelled, not a building truth): HHS's REAL elevations, storey list cut to the storeys that HAVE one
    const ctl = Object.assign({}, E.HHS.ctx, { storeys: E.HHS.ctx.storeys.filter(x => typeof E.HHS.ctx.storeyElev[x] === 'number') });
    const top = E.HHS.one("SELECT name FROM spatial_structure WHERE type = 'IfcBuildingStorey' AND center_z IS NOT NULL ORDER BY center_z DESC LIMIT 1");
    const r = ans(D, 'HHS', 'how many doors on the top floor', ctl), got = r.f ? +(/^([\d,]+)/.exec(r.f.summary) || [0, '-1'])[1].replace(/,/g, '') : -1, tr = cnt(D, 'HHS', 'door', top);
    const low = ans(D, 'HHS', 'how many doors on the lowest floor', ctl), lowS = E.HHS.one("SELECT name FROM spatial_structure WHERE type = 'IfcBuildingStorey' AND center_z IS NOT NULL ORDER BY center_z ASC LIMIT 1");
    if (got !== tr || r.d.desc.indexOf(top) < 0 || low.d.desc.indexOf(lowS) < 0) bad.push(`control: ${got} on "${r.d.desc}" ≠ SQL ${tr} doors on ${top}; lowest → ${low.d.desc}`);
    else console.log(`   CONTROL: top floor = ${top} (SQL argmax center_z), ${got} doors == SQL ${tr}; lowest = ${lowS}`);
    ok('B7', !bad.length, 'top floor refused where a storey lacks elevation; answered == SQL argmax when all have one' + (bad.length ? ' — ' + bad.join(' ; ') : '')); }
  { const names = new Set(E.HHS.rows('SELECT DISTINCT LOWER(element_name) FROM elements_meta WHERE element_name IS NOT NULL').map(r => r[0]));
    const sug = ['', 'dreh', 'show', 'how many'].flatMap(p => D.suggest(p, Object.assign({ classCounts: Object.fromEntries(E.HHS.rows('SELECT ifc_class, COUNT(*) FROM elements_meta GROUP BY 1')) }, E.HHS.ctx), { max: 80 }));
    const leak = sug.filter(x => /drehfl|stahlzarge/i.test(x.q) || [...names].some(n => n.length > 6 && x.q.toLowerCase().indexOf(n) >= 0));
    ok('B8', sug.length > 0 && !leak.length, `${sug.length} suggestions checked, none carries an element name` + (leak.length ? ' — ' + leak.slice(0, 2).map(x => x.q).join(' ; ') : '')); }
  { const cut = SRC.replace("ops: nouns.hits.map(h => ({ label: h.label, sql: h.sql, params: h.params })) }", "ops: nouns.hits.slice(0, 1).map(h => ({ label: h.label, sql: h.sql, params: h.params })) }");
    const bad = cut === SRC ? [] : b1(load(cut)); ok('MUT1', cut !== SRC && bad.length > 0, 'compare keeps one operand → B1 fails (' + bad.length + ' wrong, e.g. ' + (bad[0] || '-') + ')'); }
  // MUT2 (GUID lowercased → B4 fails) retired here with the decoder's GUID path (G14a); its red control is now W-NLP-HASHGUID MUT (HelpGuid caseless → H3 fails).
  console.log(`\nW-NLP-BUCKETA ${fail ? 'FAIL' : 'PASS'} ${pass}/${pass + fail}`);
  process.exitCode = fail ? 1 : 0;
})();
