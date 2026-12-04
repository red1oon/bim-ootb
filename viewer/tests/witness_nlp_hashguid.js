// ⚠ DO NOT REMOVE — WITNESS W-NLP-HASHGUID / G14a (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G14a). READ viewer/tests/witness_nlp_hashguid.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "the NL bar has ONE GUID path, the Help core's: a line led by `#` is a case-sensitive GlobalId PREFIX (>= HelpGuid.MIN chars)
//   answered through common/help/help_grammar.js + help_guid.js, and the decoder's own weaker 22-char GUID path (G6 RX_GUID) is gone".
//   Before G14a the NL bar needed the full 22-char id typed as free text (decoder.js RX_GUID) — a second GUID path beside the Help panels' `#`.
// Real DB: buildings/HHS_Office_Federated_extracted.db via node_modules/sql.js. Truth = independent SQL written here (substr(guid,1,n) = ?, BINARY = case-sensitive).
// The nlp.js `#` branch (function _hashGuid) is LIFTED from viewer/nlp.js and run over the real DB with stub toast / highlight / zoom — the shipped code, not a copy.
//   H1 `#<real 22-char guid>` → exactly that element, highlighted + zoomed (LEAFZOOM)
//   H2 6-char prefixes → total == independent SQL count; hits == the first MAX rows of the same SQL order (one prefix > MAX, one with 2..MAX rows: the whole set)
//   H3 the prefix with ONE letter's case flipped → 0 hits, "No element whose id starts with …" (independent SQL 0; the unflipped prefix has rows: discriminating)
//   H4 `#ab` (< MIN) → the usage line, NO SQL run
//   H5 static: decoder.js has no RX_GUID / 'guid' fpart / guids.push; decode('where is element <guid>') answers no GUID (refused or 'none'; the log says which)
//   H6 static: nlp.js executeQuery calls _hashGuid BEFORE BimDecoder.decode; _hashGuid uses HelpGrammar.parse + HelpGuid.plan + HelpGuid.answer
//   RED CONTROL MUT: help_guid.js loaded with its own falsifier __HQ_BREAK='caseless' → H3 must FAIL, else INCONCLUSIVE.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const NLP = fs.readFileSync(path.join(ROOT, 'viewer/nlp.js'), 'utf8');
const DEC = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8');
const HGR = fs.readFileSync(path.join(ROOT, 'common/help/help_grammar.js'), 'utf8');
const HGU = fs.readFileSync(path.join(ROOT, 'common/help/help_guid.js'), 'utf8');
const load = (src, extra) => { const m = { exports: {} }; vm.runInNewContext(src, Object.assign({ module: m, exports: m.exports, console }, extra || {})); return m.exports; };
let fail = 0, pass = 0, inconclusive = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };

(async () => {
  const SQL = await initSqlJs();
  const db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db')));
  const rows = (q, p) => { const r = db.exec(q, p || []); return r[0] ? r[0].values : []; };
  const one = (q, p) => (rows(q, p)[0] || [null])[0];
  const prefCount = pre => one('SELECT COUNT(*) FROM elements_meta WHERE substr(guid,1,?) = ?', [pre.length, pre]);
  const prefRows = pre => rows('SELECT guid FROM elements_meta WHERE substr(guid,1,?) = ? ORDER BY ifc_class, element_name, guid', [pre.length, pre]).map(r => r[0]);

  const branch = (NLP.match(/\n  function _hashGuid\(text\) \{[\s\S]*?\n  \}\n/) || [''])[0];
  // run the shipped branch: HelpGrammar + HelpGuid (optionally the caseless falsifier), stub UI, a counting A.db over the real DB
  const harness = (hqBreak) => {
    const HelpGrammar = load(HGR), HelpGuid = load(HGU, hqBreak ? { __HQ_BREAK: hqBreak } : {});
    const S = { toasts: [], hl: null, zoom: null, cleared: 0, sql: 0, logs: [] };
    const A = { db: { exec: (s, p) => { S.sql++; return db.exec(s, p || []); } }, zoomToGuid: g => { S.zoom = g; } };
    const ctx = { HelpGrammar, HelpGuid, A, JSON, console: { log: m => S.logs.push(String(m)) },
      showToast: (summary, data, type) => S.toasts.push({ summary, data, type }), highlightGuids: g => { S.hl = g.slice(); }, clearHighlights: () => { S.cleared++; } };
    vm.runInNewContext(branch + '\nthis.__run = _hashGuid;', ctx);
    return { run: t => { S.toasts = []; S.hl = null; S.zoom = null; S.sql = 0; S.logs = []; const handled = ctx.__run(t); return Object.assign({ handled }, JSON.parse(JSON.stringify(S))); }, MIN: HelpGuid.MIN, MAX: HelpGuid.MAX };
  };
  if (!branch) { ok('H0', false, 'function _hashGuid(text) not found in viewer/nlp.js'); }
  const H = harness('');
  const g = one("SELECT guid FROM elements_meta WHERE guid GLOB '*[a-z]*' AND ifc_class = 'IfcDoor' ORDER BY guid LIMIT 1");
  const pre6 = one("SELECT substr(guid,1,6) p FROM elements_meta WHERE substr(guid,1,6) GLOB '*[A-Za-z]*' GROUP BY 1 HAVING COUNT(*) > ? ORDER BY COUNT(*) DESC, p LIMIT 1", [H.MAX]);   // a prefix with more than MAX rows
  const small = one("SELECT substr(guid,1,6) p FROM elements_meta GROUP BY 1 HAVING COUNT(*) BETWEEN 2 AND ? ORDER BY COUNT(*) DESC, p LIMIT 1", [H.MAX - 1]);
  const flipAt = pre6.search(/[A-Za-z]/), flip = pre6.slice(0, flipAt) + (pre6[flipAt] === pre6[flipAt].toLowerCase() ? pre6[flipAt].toUpperCase() : pre6[flipAt].toLowerCase()) + pre6.slice(flipAt + 1);

  { const r = H.run('#' + g), tr = rows('SELECT guid, ifc_class FROM elements_meta WHERE guid = ?', [g]);
    ok('H1', r.handled && tr.length === 1 && r.hl && r.hl.length === 1 && r.hl[0] === g && r.zoom === g && r.toasts.length === 1 && r.toasts[0].summary.indexOf(g) >= 0 && /kind=one .*LEAFZOOM/.test(r.logs.join('\n')),
      `"#${g}" → highlight ${JSON.stringify(r.hl)} zoom ${r.zoom} toast "${r.toasts[0] && r.toasts[0].summary}" (SQL rows ${tr.length}, ${tr[0] && tr[0][1]})`); }
  const h2 = (Hx) => { const bad = [], seen = [];
    for (const pre of [pre6, small]) {
      const r = Hx.run('#' + pre), tc = prefCount(pre), tg = prefRows(pre).slice(0, Hx.MAX), m = /^(\d+) elements whose id starts with /.exec(r.toasts[0] ? r.toasts[0].summary : '');
      const got = m ? +m[1] : -1;
      seen.push(`"#${pre}" → ${got} (SQL ${tc}), ${r.hl ? r.hl.length : 0} highlighted`);
      if (!(tc > 1 && got === tc && r.hl && JSON.stringify(r.hl) === JSON.stringify(tg) && (tc > Hx.MAX) === /first \d+ shown/.test(r.toasts[0].summary))) bad.push(pre);
    }
    return { bad, seen, discr: prefCount(pre6) > H.MAX && prefCount(small) <= H.MAX }; };
  { const r = h2(H); ok('H2', !r.bad.length && r.discr, r.seen.join(' ; ') + ' — total == independent SQL, highlighted == its first MAX rows' + (r.bad.length ? ' — wrong: ' + r.bad.join(',') : '')); }
  const h3 = (Hx) => { const r = Hx.run('#' + flip), tc = prefCount(flip), orig = prefCount(pre6);
    return { pass: r.handled && tc === 0 && orig > 0 && r.hl === null && r.zoom === null && r.toasts.length === 1 && r.toasts[0].summary === 'No element whose id starts with ' + flip,
      msg: `"#${flip}" (case-flipped "${pre6}", SQL ${tc}; unflipped SQL ${orig}) → "${r.toasts[0] && r.toasts[0].summary}", highlighted ${r.hl ? r.hl.length : 0}` }; };
  { const r = h3(H); ok('H3', r.pass, r.msg); }
  { const r = H.run('#ab'), r0 = H.run('#');
    ok('H4', r.handled && r.sql === 0 && r.toasts.length === 1 && r.toasts[0].summary === 'Type # then at least ' + H.MIN + ' characters of an element GlobalId' && r0.handled && r0.sql === 0 && /kind=usage/.test(r.logs.join('')),
      `"#ab" → "${r.toasts[0] && r.toasts[0].summary}", SQL run ${r.sql}; "#" alone → usage, SQL run ${r0.sql}`); }
  { const D = load(DEC), ctx = D.ctxFrom(s => db.exec(s)), d = D.decode('where is element ' + g, ctx), d2 = D.decode(g, ctx);
    const staticGone = !/RX_GUID/.test(DEC) && !/k: 'guid'/.test(DEC) && !/guids\.push/.test(DEC);
    const noAns = x => (x.refuse || x.kind === 'none') && JSON.stringify(x.params || []).indexOf(g) < 0;
    ok('H5', staticGone && noAns(d) && noAns(d2), `decoder.js: no RX_GUID / 'guid' fpart / guids.push = ${staticGone}; "where is element ${g}" → ${d.refuse ? 'refused needs=' + d.needs + ' "' + d.desc + '"' : 'kind=' + d.kind}; bare id → ${d2.refuse ? 'refused needs=' + d2.needs : 'kind=' + d2.kind} — the id is now looked up with #`); }
  { const ex = (NLP.match(/\n  function executeQuery\(text\) \{[\s\S]*?\n  \}\n/) || [''])[0];
    const iH = ex.indexOf('if (_hashGuid(text)) return;'), iD = ex.indexOf('BimDecoder.decode(');
    ok('H6', iH > 0 && iD > iH && /HelpGrammar\.parse\(text\)/.test(branch) && /g\.kind !== 'doc'/.test(branch) && /HelpGuid\.plan\(/.test(branch) && /HelpGuid\.answer\(/.test(branch),
      `nlp.js executeQuery: _hashGuid at ${iH} before BimDecoder.decode at ${iD}; branch uses HelpGrammar.parse + kind 'doc' + HelpGuid.plan + HelpGuid.answer`); }
  { const M = harness('caseless'), r = h3(M);
    if (r.pass) { inconclusive++; console.log('INCONCLUSIVE MUT caseless HelpGuid did NOT make H3 fail — H3 cannot see a lost case: ' + r.msg); }
    else { pass++; console.log('PASS MUT caseless HelpGuid (__HQ_BREAK) → H3 FAILS as it must: ' + r.msg); } }
  const verdict = fail ? 'FAIL' : inconclusive ? 'INCONCLUSIVE' : 'PASS';
  console.log(`\nW-NLP-HASHGUID ${verdict} ${pass}/${pass + fail + inconclusive}`);
  process.exitCode = verdict === 'PASS' ? 0 : 1;
})();
