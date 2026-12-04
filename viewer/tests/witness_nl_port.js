// ⚠ DO NOT REMOVE — WITNESS W-NL-PORT / G16 (1) the viewer port (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G16 (1)). READ viewer/tests/witness_nl_port.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "the NL tab can read the main tab's open building — SELECT only, capped — and nothing else"
//   (the NL tab takes the building from hello-back / state; nothing hard-wires a sample building).
// HOW: viewer/nlp.js is loaded in a vm sandbox (stub DOM / registry / BroadcastChannel, as witness_nlp_link.js) and setupNlp(A) runs for real;
//   A.db is a REAL sql.js Database over buildings/HHS_Office_Federated_extracted.db. Truth = the same SQL run directly on an independent handle.
//   P1  hello-back carries app / building / dbUrl / elements (elements == direct COUNT); a building change → `state` before the next reply; none when unchanged
//   P2  a SELECT (params, WITH … SELECT, a write word inside a quoted string, replace()) returns the same columns + rows as the direct run
//   P3  UPDATE / DELETE / stacked / PRAGMA / ATTACH / comment-hidden write / CTE writes (SQLite allows them — checked here) … → error 'refused: …',
//       and the DB unchanged afterwards (row count + a checksum over every row); the port refuses everything erp/sql_lens.js Lens.classify refuses
//   P4  a query over the 5,000 cap → capped:true, rows.length == 5000 (== the direct first 5000), total == direct COUNT
//   P5  select → the app's focusElement when present (P5f: called with the guids, item+frame); without it highlightGuids lights exactly those meshes; > 2,000 guids = count only (nothing lit); one guid → A.zoomToGuid
//   P6  run {name} exact runs the feature once + posts asked; 'fly' does NOT run 'Fly Tour' and replies asked {error:'no such feature'}; never the NL path; platform gate as ask
//   P7  no building loaded → error 'no building loaded'
//   RED CONTROL MUT: the classifier made permissive (always ok) → P3 must FAIL (the UPDATE changes the DB checksum), else INCONCLUSIVE.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const NLP = fs.readFileSync(path.join(ROOT, 'viewer/nlp.js'), 'utf8');
const DBF = path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db');
let fail = 0, pass = 0, inconclusive = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };
const J = x => JSON.stringify(x);

function fakeEl() {
  const t = { style: {}, children: [], classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, dataset: {},
    appendChild(c) { this.children.push(c); return c; }, insertBefore(c) { this.children.push(c); return c; }, removeChild() {}, remove() {},
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, getAttribute() { return null; }, focus() {}, blur() {}, click() {},
    querySelector() { return null; }, querySelectorAll() { return []; }, contains() { return false; },
    getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }; }, value: '', textContent: '', innerHTML: '' };
  return new Proxy(t, { get(o, k) { if (k in o) return o[k]; if (typeof k === 'symbol') return undefined; return function () { return fakeEl(); }; } });
}

// the checksum the refusals must leave unchanged: row count + an FNV hash over every row of elements_meta + the schema
function checksum(db) {
  try { db.exec('SELECT 1 FROM elements_meta LIMIT 1'); } catch (e) { return 'gone:' + e.message; }   // the table itself dropped (only a mutant can)
  const n = db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0];
  const r0 = db.exec('SELECT * FROM elements_meta ORDER BY guid'), s0 = db.exec('SELECT type, name, sql FROM sqlite_master ORDER BY name');
  const r = r0.length ? r0[0].values : [], sch = s0.length ? s0[0].values : [];
  let h = 2166136261; const s = J(r) + J(sch);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return n + ':' + h.toString(16);
}

function boot(src, SQL, bytes, mobile) {
  const posted = [], chans = [], ran = {}, nlpCalls = [], logs = [], zooms = [];
  class BC { constructor(name) { this.name = name; chans.push(this); } postMessage(m) { posted.push(JSON.parse(JSON.stringify(m))); } close() {} }
  const reg = [
    { id: 'fly', name: 'Fly Tour', fn() { ran.fly = (ran.fly || 0) + 1; } },
    { id: 'sanity', name: 'Sanity', platform: 'desktop', fn() { ran.sanity = (ran.sanity || 0) + 1; } },
  ];
  const store = {};
  const doc = { body: fakeEl(), head: fakeEl(), documentElement: fakeEl(), createElement: () => fakeEl(), createElementNS: () => fakeEl(),
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {} };
  const BimDecoder = { decode() { return { refuse: true, needs: 'outofscope', desc: 'not answered', alts: [] }; }, formatResult() { return { summary: '', guids: [] }; },
    ctxFrom() { return {}; }, suggest() { return []; }, previewOf() { return null; } };
  const sb = { console: { log: (...a) => logs.push(a.join(' ')), warn: (...a) => logs.push(a.join(' ')), error: (...a) => logs.push(a.join(' ')) },
    document: doc, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    BroadcastChannel: BC, BimDecoder, ProvTotals: { count: () => 'COUNT(*)' }, requestAnimationFrame: () => 0, setTimeout: () => 0, clearTimeout() {},
    innerWidth: 1280, innerHeight: 800, navigator: { userAgent: 'node' }, _mainPillActions: reg, _isMobile: !!mobile, URL,
    location: { href: 'https://example.test/bim-ootb/viewer/viewer.html?db=../buildings/HHS_Office_Federated_extracted.db', search: '?db=../buildings/HHS_Office_Federated_extracted.db' },
    JSON, Object, Math, String, Array, Set, Map, Number, Boolean };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(src + '\n;this.setupNlp = setupNlp;', sb, { filename: 'nlp.js' });
  const db = new SQL.Database(new Uint8Array(bytes));
  // the scene: one stub mesh per guid of the first 30 slabs (the NL bar's highlightGuids walks A.collectMeshes + A.guidMap)
  const slabGuids = db.exec("SELECT guid FROM elements_meta WHERE ifc_class = 'IfcSlab' ORDER BY guid LIMIT 30")[0].values.map(v => v[0]);
  const meshes = slabGuids.map((g, i) => ({ id: 1000 + i, isMesh: true, material: { emissive: { hex: 0, setHex(h) { this.hex = h; } } } }));
  const guidMap = {}; meshes.forEach((m, i) => { guidMap[m.id] = slabGuids[i]; });
  const A = { db, activeBuilding: 'HHS_Office_Federated', DB_URL: '../buildings/HHS_Office_Federated_extracted.db',
    collectMeshes: f => meshes.filter(f), guidMap, status: {}, zoomToGuid: g => zooms.push(g) };
  sb.setupNlp(A);
  const real = A._nlpExecute; A._nlpExecute = function (q) { nlpCalls.push(q); return real.apply(this, arguments); };
  const ch = chans.find(c => c.name === 'bim-nl');
  const send = m => { const before = posted.length; ch.onmessage({ data: m }); return posted.slice(before); };
  const lit = () => meshes.filter(m => m.material.emissive.hex !== 0).map(m => guidMap[m.id]);
  return { A, db, ch, posted, ran, nlpCalls, logs, zooms, send, lit, slabGuids, reset() { posted.length = 0; nlpCalls.length = 0; zooms.length = 0; for (const k in ran) delete ran[k]; } };
}

const REFUSE = [
  "UPDATE elements_meta SET storey = 'X'",
  'DELETE FROM elements_meta',
  'SELECT 1; DROP TABLE elements_meta',
  'PRAGMA table_info(elements_meta)',
  "ATTACH DATABASE ':memory:' AS x",
  "SELECT 1 /* */; UPDATE elements_meta SET storey = 'X'",
  "SELECT 1 -- a comment\n; DELETE FROM elements_meta",
  "/* SELECT */ UPDATE elements_meta SET storey = 'X'",
  "WITH x AS (SELECT 1) UPDATE elements_meta SET storey = 'X'",
  'WITH x AS (SELECT guid FROM elements_meta) DELETE FROM elements_meta WHERE guid IN (SELECT guid FROM x)',
  "WITH x AS (SELECT 'zz') INSERT INTO elements_meta(guid) SELECT * FROM x",
  "INSERT INTO elements_meta(guid) VALUES ('zz')",
  "REPLACE INTO elements_meta(guid) VALUES ('zz')",
  'CREATE TABLE zz(a)', 'DROP TABLE elements_meta', 'ALTER TABLE elements_meta ADD COLUMN zz', 'VACUUM', 'DETACH DATABASE x',
  "select 1;\n\n update elements_meta set storey = 'X'", '', '   ;  ',
];
const ALLOW = [
  { sql: 'SELECT guid, ifc_class, storey FROM elements_meta WHERE ifc_class = ? ORDER BY guid', params: ['IfcSlab'] },
  { sql: 'WITH s AS (SELECT storey, COUNT(*) n FROM elements_meta GROUP BY storey) SELECT storey, n FROM s ORDER BY n DESC, storey', params: [] },
  { sql: "SELECT COUNT(*) FROM elements_meta WHERE coalesce(element_name, '') <> 'DROP TABLE elements_meta; UPDATE x'", params: [] },
  { sql: "SELECT replace(ifc_class, 'Ifc', '') c, COUNT(*) FROM elements_meta GROUP BY c ORDER BY c;", params: [] },
  { sql: 'SELECT ifc_class, COUNT(*) FROM elements_meta WHERE storey = :s GROUP BY ifc_class ORDER BY ifc_class', params: { ':s': 'Level 1' } },   // a named parameter (the storey is checked to exist below: P2 needs > 0 rows)
];

(async () => {
  let initSqlJs; try { initSqlJs = require(path.join(ROOT, 'node_modules/sql.js')); } catch (e) { console.log('INCONCLUSIVE SETUP sql.js not found (ln -s node_modules): ' + e.message); process.exitCode = 2; return; }
  if (!fs.existsSync(DBF)) { console.log('INCONCLUSIVE SETUP ' + DBF + ' missing'); process.exitCode = 2; return; }
  const SQL = await initSqlJs(), bytes = fs.readFileSync(DBF);
  const truth = new SQL.Database(new Uint8Array(bytes));   // the independent handle. Every handle gets its OWN byte copy: sql.js keeps the passed buffer as the file (measured: two handles over one Buffer share writes)
  const tx = (s, p) => { const r = truth.exec(s, p); return r.length ? r[0] : { columns: [], values: [] }; };
  let T; try { T = boot(NLP, SQL, bytes, false); } catch (e) { console.log('INCONCLUSIVE LOAD nlp.js did not load in the vm sandbox: ' + e.message); process.exitCode = 2; return; }
  const N = tx('SELECT COUNT(*) FROM elements_meta').values[0][0];
  console.log('truth: elements_meta COUNT(*) = ' + N);

  // P1
  { const h = T.posted[0];
    ok('P1a', T.posted.length === 1 && h.type === 'hello' && h.app === 'viewer' && h.building === 'HHS_Office_Federated' && h.elements === N, 'the load hello carries app/building/elements: ' + J(h));
    T.reset(); const out = T.send({ type: 'hello', from: 'nltab' }), b = out[0] || {};
    ok('P1', out.length === 1 && b.type === 'hello-back' && b.from === 'viewer' && b.app === 'viewer' && b.building === 'HHS_Office_Federated' && b.elements === N,
      'hello → one hello-back {app, building, elements == direct COUNT ' + N + '}: ' + J(b));
    ok('P1b', b.dbUrl === 'https://example.test/bim-ootb/buildings/HHS_Office_Federated_extracted.db', 'dbUrl = A.DB_URL made absolute against the page: ' + b.dbUrl);
    T.reset(); const q0 = T.send({ type: 'query', id: 'u', sql: 'SELECT 1' });
    ok('P1c', q0.length === 1 && q0[0].type === 'result', 'no change → no state, just the result: ' + q0.map(m => m.type).join(','));
    T.A.activeBuilding = 'Other_Building'; T.reset(); const q1 = T.send({ type: 'query', id: 'v', sql: 'SELECT 1' });
    ok('P1d', q1.length === 2 && q1[0].type === 'state' && q1[0].building === 'Other_Building' && q1[0].elements === N && q1[1].type === 'result' && q1[1].id === 'v',
      'a building change → state (building=' + (q1[0] && q1[0].building) + ') before the result: ' + q1.map(m => m.type).join(','));
    T.reset(); const q2 = T.send({ type: 'select', guids: [] });
    ok('P1e', q2.length === 1 && q2[0].type === 'selected', 'announced once: the next message posts no second state: ' + q2.map(m => m.type).join(','));
    T.A.activeBuilding = 'HHS_Office_Federated'; T.send({ type: 'hello' }); }

  // P2
  ALLOW.forEach((c, i) => {
    T.reset(); const out = T.send({ type: 'query', id: 'a' + i, sql: c.sql, params: c.params }), r = out[0] || {}, d = tx(c.sql, c.params);
    ok('P2.' + i, out.length === 1 && r.type === 'result' && r.id === 'a' + i && !r.error && !r.capped && J(r.columns) === J(d.columns) && J(r.rows) === J(d.values) && d.values.length > 0,
      'same columns + rows as the direct run (' + (r.rows ? r.rows.length : 'none') + ' rows' + (r.error ? ', error ' + r.error : '') + '): ' + c.sql.substring(0, 70)); });

  // P3
  const writes = {};   // does SQLite itself accept the statement (and write)? measured on a scratch copy
  { const scratch = new SQL.Database(new Uint8Array(bytes));
    REFUSE.filter(s => /^WITH/.test(s)).forEach(s => { const base = checksum(scratch); let wrote = false; try { scratch.exec(s); wrote = checksum(scratch) !== base; } catch (e) { wrote = false; } writes[s] = wrote; });
    scratch.close();
    console.log('SQLite accepts the CTE writes (measured): ' + J(REFUSE.filter(s => /^WITH/.test(s)).map(s => s.substring(0, 40) + ' wrote=' + writes[s]))); }
  function p3(TT) {
    const before = checksum(TT.db), bad = [];
    REFUSE.forEach((s, i) => { TT.reset(); const out = TT.send({ type: 'query', id: 'r' + i, sql: s }), r = out[0] || {};
      if (!(out.length === 1 && r.type === 'result' && r.id === 'r' + i && /^refused: /.test(r.error || '') && !r.rows)) bad.push(J(s) + ' -> ' + J(r)); });
    TT.reset(); const nul = TT.send({ type: 'query', id: 'n', sql: null })[0] || {}; if (!/^refused/.test(nul.error || '')) bad.push('null sql -> ' + J(nul));
    TT.reset(); const bp = TT.send({ type: 'query', id: 'p', sql: 'SELECT ?', params: [{ x: 1 }] })[0] || {}; if (!/^refused/.test(bp.error || '')) bad.push('object param -> ' + J(bp));
    const after = checksum(TT.db);
    return { bad, before, after, same: before === after };
  }
  { const r = p3(T);
    ok('P3', r.bad.length === 0, REFUSE.length + 2 + ' statements each → error "refused: …"' + (r.bad.length ? ' BAD: ' + r.bad.join(' | ') : ''));
    ok('P3b', r.same, 'the DB is unchanged afterwards: checksum before ' + r.before + ' == after ' + r.after);
    ok('P3c', ['WITH x AS (SELECT 1) UPDATE elements_meta SET storey = \'X\''].every(s => writes[s] === true), 'the CTE-write case is real: SQLite itself writes through WITH … UPDATE (so refusing it matters)');
    const reasons = T.logs.filter(l => /§NL_PORT query .* refused=/.test(l));
    ok('P3d', reasons.length >= REFUSE.length, 'one §NL_PORT line per refusal with its reason (' + reasons.length + '), e.g. ' + (reasons[8] || '')); }
  // P3 parity with the existing classifier: everything Lens.classify refuses, the port refuses
  { let Lens = null; try { Lens = require(path.join(ROOT, 'erp/sql_lens.js')); } catch (e) { /* reported below */ }
    if (!Lens || !Lens.classify) { inconclusive++; console.log('INCONCLUSIVE P3e erp/sql_lens.js Lens.classify could not be loaded'); }
    else { const corpus = REFUSE.concat(ALLOW.map(c => c.sql)), miss = [];
      corpus.forEach((s, i) => { if (Lens.classify(s).ok) return; T.reset(); const r = T.send({ type: 'query', id: 'L' + i, sql: s })[0] || {}; if (!/^refused/.test(r.error || '')) miss.push(s); });
      const lensAllows = ALLOW.filter(c => !Lens.classify(c.sql).ok).map(c => c.sql);
      ok('P3e', miss.length === 0 && lensAllows.length === 0, 'the port refuses all ' + corpus.filter(s => !Lens.classify(s).ok).length + ' of the corpus Lens.classify refuses; Lens allows every P2 SELECT' + (miss.length ? ' MISS ' + J(miss) : '') + (lensAllows.length ? ' LENS-REFUSES ' + J(lensAllows) : '')); } }

  // P4
  { T.reset(); const s = 'SELECT guid, ifc_class FROM elements_meta ORDER BY guid', r = T.send({ type: 'query', id: 'cap', sql: s })[0] || {}, d = tx(s);
    ok('P4', r.capped === true && r.rows.length === 5000 && r.total === N && d.values.length === N && J(r.rows) === J(d.values.slice(0, 5000)) && J(r.columns) === J(d.columns),
      'over the cap: capped=' + r.capped + ' rows=' + (r.rows && r.rows.length) + ' total=' + r.total + ' (direct COUNT ' + N + '), rows == the direct first 5000');
    T.reset(); const u = T.send({ type: 'query', id: 'uc', sql: "SELECT guid FROM elements_meta WHERE ifc_class = 'IfcSlab'" })[0] || {};
    ok('P4b', !u.capped && u.total === undefined && u.rows.length === tx("SELECT guid FROM elements_meta WHERE ifc_class = 'IfcSlab'").values.length, 'under the cap: no capped / total (' + u.rows.length + ' rows)');
    T.reset(); const ex = T.send({ type: 'query', id: 'e', sql: 'SELECT no_such_col FROM elements_meta' })[0] || {};
    ok('P4c', ex.type === 'result' && ex.id === 'e' && /no such column/.test(ex.error || '') && !ex.rows, 'an exception → {id, error: message}: ' + ex.error);
    ok('P4d', T.logs.some(l => /§NL_PORT query "SELECT guid, ifc_class FROM elements_meta ORDER BY guid" rows=5000 total=6880 CAPPED/.test(l)), 'the §NL_PORT query line carries the sql head + rows/total'); }

  // P5
  { const g3 = T.slabGuids.slice(0, 3); T.reset(); const o = T.send({ type: 'select', guids: g3 })[0] || {};
    ok('P5', J(T.lit().sort()) === J(g3.slice().sort()) && o.type === 'selected' && o.n === 3 && o.lit === 3 && T.zooms.length === 0, 'select 3 → exactly those 3 meshes lit, no zoom: ' + J(o));
    T.reset(); const o1 = T.send({ type: 'select', guids: [T.slabGuids[5]] })[0] || {};
    ok('P5b', J(T.lit()) === J([T.slabGuids[5]]) && T.zooms.length === 1 && T.zooms[0] === T.slabGuids[5] && o1.n === 1, 'one guid → lit + A.zoomToGuid(' + T.zooms[0] + ')');
    const big = tx('SELECT guid FROM elements_meta ORDER BY guid LIMIT 2001').values.map(v => v[0]).concat([]);
    T.reset(); const ob = T.send({ type: 'select', guids: big })[0] || {};
    ok('P5c', T.lit().length === 0 && ob.capped === true && ob.n === 0 && ob.total === 2001 && T.zooms.length === 0, '2,001 guids > HL_CAP 2,000 → count only, nothing lit (as the NL bar): ' + J(ob));
    const at = T.slabGuids.concat(tx("SELECT guid FROM elements_meta WHERE ifc_class <> 'IfcSlab' ORDER BY guid LIMIT 1970").values.map(v => v[0]));
    T.reset(); const oa = T.send({ type: 'select', guids: at })[0] || {};
    ok('P5d', at.length === 2000 && oa.n === 2000 && oa.lit === 30 && T.lit().length === 30, 'exactly 2,000 guids is within the cap (lit the 30 present meshes): ' + J(oa));
    // P5f: when the app's ONE select path exists (Find's focusElement: lights instanced meshes too), the port uses it — not the NL bar's own highlight
    const calls = []; T.A.focusElement = (g, o) => { calls.push([g.slice(), o]); }; T.reset(); const litBefore = J(T.lit().sort());
    const of = T.send({ type: 'select', guids: g3 })[0] || {}, of1 = T.send({ type: 'select', guids: [T.slabGuids[5]] })[0] || {};
    ok('P5f', calls.length === 2 && J(calls[0][0]) === J(g3) && calls[0][1].item === false && calls[1][1].item === true && calls[1][1].frame === true && of.via === 'focusElement' && of.n === 3 && of1.n === 1 && J(T.lit().sort()) === litBefore,
      'with A.focusElement: select goes through it (3 guids item:false, 1 guid item:true + frame), the NL bar own highlight untouched: ' + J(of));
    delete T.A.focusElement; }

  // P6
  { T.reset(); const o = T.send({ type: 'run', name: 'Fly Tour' });
    ok('P6', T.ran.fly === 1 && T.nlpCalls.length === 0 && o.length === 1 && o[0].type === 'asked' && o[0].q === 'Fly Tour', 'run {name:"Fly Tour"} runs it once, posts asked: ' + J(o));
    T.reset(); const o2 = T.send({ type: 'run', name: 'fly' });
    ok('P6b', !T.ran.fly && T.nlpCalls.length === 0 && o2.length === 1 && o2[0].type === 'asked' && o2[0].error === 'no such feature', 'run "fly" does NOT run "Fly Tour", no NL path; replies asked {error:"no such feature"}: ' + J(o2));
    const M = boot(NLP, SQL, bytes, true); M.reset(); const o3 = M.send({ type: 'run', name: 'Sanity' });
    ok('P6c', !M.ran.sanity && M.nlpCalls.length === 0 && o3.length === 1 && o3[0].error === 'no such feature', 'run a platform:desktop feature on a phone → not run');
    M.db.close();
    T.reset(); [{ type: 'run' }, { type: 'run', name: 42 }, { type: 'run', q: 'Fly Tour' }, { type: 'eval', code: 'x' }, { type: 'QUERY', sql: 'SELECT 1' }].forEach(m => T.send(m));
    ok('P6d', !T.ran.fly && T.posted.length === 0 && T.nlpCalls.length === 0, 'bad run / unknown types: nothing ran, nothing posted'); }

  // P7
  { T.A.db = null; T.reset(); const out = T.send({ type: 'query', id: 'z', sql: 'SELECT 1' }), r = out.find(m => m.type === 'result') || {};
    ok('P7', r.id === 'z' && r.error === 'no building loaded' && !r.rows, 'no building → error "no building loaded": ' + J(r));
    const st = out.find(m => m.type === 'state');
    ok('P7b', st && st.elements === null, 'the DB going away is announced as state with elements null: ' + J(st)); }

  // RED CONTROL: the classifier made permissive
  { const A1 = 'function _portClassify(sql) {', mut = NLP.replace(A1, A1 + " return { ok: true, kind: 'select' };");
    if (mut === NLP) { inconclusive++; console.log('INCONCLUSIVE MUT the _portClassify line was not found — the mutant could not be built'); }
    else { const MT = boot(mut, SQL, bytes, false), r = p3(MT);
      ok('MUT', !r.same && r.bad.length > 0, 'permissive classifier → P3 FAILS (checksum ' + r.before + ' -> ' + r.after + ', ' + r.bad.length + ' not refused) — the witness discriminates');
      MT.db.close(); } }

  console.log('\n§NL_PORT lines seen (sample): ' + T.logs.filter(l => /§NL_PORT/.test(l)).slice(0, 5).join(' | '));
  console.log(`\nW-NL-PORT ${fail ? 'FAIL' : inconclusive ? 'INCONCLUSIVE' : 'PASS'} ${pass}/${pass + fail}${inconclusive ? ' inconclusive=' + inconclusive : ''}`);
  process.exitCode = fail ? 1 : inconclusive ? 2 : 0;
})();
