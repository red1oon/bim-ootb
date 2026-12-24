#!/usr/bin/env node
// WITNESS W-CODE-DICT-ERP-SCHEMA: the Code Dictionary judges ERP statements against the app's OWN database (the started kernel's), not the seed file.
// Spec: bim-compiler prompts/JASAD_ROADMAP.md letter V, V1b. Issue: bim-ootb #4332.
// Read the log after every run: exit code is not evidence. Verdict line: §CODE_DICT_ERP_SCHEMA … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "a statement on a table the running app has is refused as `no such table`, because the dictionary looks at the seed file only".
// PROVES: scripts/lib/erp_schema.js V1b
// PROVES: scripts/gen_code_dict.js V1b
//
// POPULATION: every statement of the four apps that SQLite could not judge on the old source (CODE_DICT_ERP_SCHEMA=seed) and judges now, on the same tree.
// Independent side: the kernel started HERE (the generator asks one in a child process), each statement prepared with EXPLAIN on its live database by this file's own
//   lines; the tables SQLite opens must be the row's tables. A list by table of what is still refused: a table nothing creates is a finding for its lane, not a failure.
// PLANTED: a statement on a table that neither the seed file nor the patch file creates is EXACT, and a wrong column on it is refused as a column. RED: on the old source it is UNKNOWN.
// FALLBACK: no seed file, a kernel that throws, the switch: each says so. KEPT: an overlay file that changes asks the kernel again.
// INCONCLUSIVE, never PASS: the kernel did not start here, or no statement is newly judged.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const paths = require('../../witness_kit/paths.js'), gen = require('../gen_code_dict.js'), ERP = require('../lib/erp_schema.js');
const ROOT = paths.ootb(), SEEDF = path.join(ROOT, 'erp', 'ad_seed.db'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cderp-'));
process.env.CODE_FACTS_CACHE = path.join(tmp, 'cache');   // what is kept here is this witness's own
const say = l => console.log(l), LINE = o => '§CODE_DICT_ERP_SCHEMA ' + Object.entries(o).map(([k, v]) => k + '=' + v).join(' ');
const seedOnly = async fn => { process.env.CODE_DICT_ERP_SCHEMA = 'seed'; try { return await fn(); } finally { delete process.env.CODE_DICT_ERP_SCHEMA; } };
const OK = c => c === 'EXACT' || c === 'PARTIAL' || c === 'DIFF';

/** The dictionary's rows put together again as statements: key -> { file, line, sql, cert, why, detail, tables }. Two equal statements on one line are told apart by their place. */
function statements(res) {
  const m = new Map();
  for (const a of res.access) { const k = [a.file, a.line, a.pos, a.sql].join('|'); if (!m.has(k)) m.set(k, { file: a.file, line: a.line, sql: a.sql, cert: a.certainty, why: a.why, detail: a.detail || '', tables: new Set() }); if (a.table !== '(none)') m.get(k).tables.add(a.table); }
  return m;
}
/** What SQLite opens for a statement on the live database of the kernel: { opened:Set } or { why }. A function only the page registers gets a stand-in (EXPLAIN never runs it). */
function opened(db, roots, sql) {
  let why = '';
  for (const fill of sql.includes('${}') ? ['?', '', '1'] : ['?']) for (let n = 0; n < 6; n++) {
    let r; try { r = db.exec('EXPLAIN ' + sql.split('${}').join(fill)); } catch (e) {
      const f = /no such function: (\w+)/.exec(e.message); why = why || e.message; if (!f) break;
      for (let k = 0; k <= 8; k++) try { db.create_function(f[1], new Function(...Array.from({ length: k }, (_, i) => 'a' + i), 'return null')); } catch (x) { /* that arity is refused */ }
      continue; }
    const set = new Set(); for (const row of r[0] ? r[0].values : []) { if (row[1] === 'OpenRead' || row[1] === 'OpenWrite') { if (row[4] === 0) set.add(roots.get(row[3]) || '?root' + row[3]); } else if (row[1] === 'Clear' && row[3] === 0) set.add(roots.get(row[2]) || '?root' + row[2]); }
    set.delete('sqlite_sequence'); return { opened: set };
  }
  return { why };
}

(async () => {
  let fails = 0; const P = (ok, label) => { say((ok ? '  PASS ' : '  FAIL ') + label); if (!ok) fails++; return ok; }, count = { planted: 0, red: 0, fallback: 0 }, C = (k, ok, label) => { if (P(ok, k + ': ' + label)) count[k]++; };
  // the fallback part needs no kernel
  const bare = path.join(tmp, 'bare'); fs.mkdirSync(path.join(bare, 'erp'), { recursive: true }); fs.writeFileSync(path.join(bare, 'erp', 'zz.js'), 'function f(db) { return db.exec("SELECT zz FROM zz_t"); }\n');
  const none = await ERP.rows(bare), noneLog = []; await gen.build({ root: bare, app: 'erp', refs: [], log: l => noneLog.push(l) });
  C('fallback', none.from === 'none' && !none.rows.length && /missing/.test(none.why) && noneLog.some(l => /^§CODE_DICT_REF .*erp_schema=none why=/.test(l)), 'a tree with no seed file: ' + ERP.say(none));
  const K0 = await ERP.rows(ROOT), base = { kernel_tables: K0.kernel_tables, seed_tables: K0.seed_tables, kernel_only: K0.kernel_only };
  say('  asked: ' + ERP.say(K0) + ' kernel_tables=' + K0.kernel_tables + ' seed_tables=' + K0.seed_tables);
  if (K0.from !== 'kernel') { say(LINE(Object.assign(base, { fallback_said: count.fallback + '/1', verdict: 'INCONCLUSIVE' })) + ' (the kernel did not start here: ' + K0.why + ')'); return 1; }

  // a kernel that throws, and one whose overlay file changes: small trees with the real seed beside a stand-in kernel
  const fake = path.join(tmp, 'fake'), kf = path.join(fake, 'erp', 'ws_kernel.js'), ov = path.join(fake, 'erp', 'zz_overlay.sql'); fs.mkdirSync(path.dirname(kf), { recursive: true }); fs.symlinkSync(fs.realpathSync(SEEDF), path.join(fake, 'erp', 'ad_seed.db'));
  fs.writeFileSync(kf, 'throw new Error("planted: no start");\n');
  const thrown = await ERP.rows(fake), thrownLog = []; await gen.build({ root: bare, app: 'erp', refs: [path.join(fake, 'erp', 'ad_seed.db')], log: l => thrownLog.push(l) });
  C('fallback', thrown.from === 'seed' && thrown.seed_tables === K0.seed_tables && thrown.kernel_only === 0 && /planted: no start/.test(thrown.why) && thrownLog.some(l => /file=ad_seed\.db .*erp_schema=seed .*why=.*planted: no start/.test(l)), 'a kernel that throws: ' + ERP.say(thrown));
  const sw = await seedOnly(() => ERP.rows(ROOT)); C('fallback', sw.from === 'seed' && sw.seed_tables === K0.seed_tables && /CODE_DICT_ERP_SCHEMA=seed/.test(sw.why), 'the switch: ' + ERP.say(sw));
  fs.writeFileSync(kf, `const fs = require('fs'), path = require('path');
exports.load = async () => { const S = await require(process.env.SQLJS)(), db = new S.Database(); db.exec(fs.readFileSync(path.join(__dirname, 'zz_overlay.sql'), 'utf8')); console.log('noise');
  return { q: s => { const r = db.exec(s)[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c.toLowerCase(), v[i]]))) : []; } }; };\n`);
  fs.writeFileSync(ov, 'CREATE TABLE zz_one (a TEXT);'); const k1 = await ERP.rows(fake), k2 = await ERP.rows(fake); fs.writeFileSync(ov, 'CREATE TABLE zz_one (a TEXT, b TEXT);'); const k3 = await ERP.rows(fake);
  const kept = P(k1.from === 'kernel' && !k1.kept && k2.kept && !k3.kept && /b TEXT/.test(k3.rows[0][2]), `kept: the second ask reads the kept answer (${k2.kept}), an overlay file that changed asks again (${!k3.kept})`);

  // the same tree on the old source and on the new
  const before = await seedOnly(() => gen.buildAll({ root: ROOT })), after = await gen.buildAll({ root: ROOT, log: l => { if (/ad_seed/.test(l)) say('  ' + l); } });
  say('  before ' + gen.statLine(before)); say('  after  ' + gen.statLine(after));
  const B = statements(before), A = statements(after), fresh = [...A].filter(([k, s]) => OK(s.cert) && !(B.has(k) && OK(B.get(k).cert))).map(x => x[1]), lost = [...B].filter(([k, s]) => OK(s.cert) && !(A.has(k) && OK(A.get(k).cert)));
  lost.slice(0, 10).forEach(([, s]) => say('  LOST ' + s.file + ':' + s.line + ' ' + s.sql.slice(0, 120)));
  // refused before for want of a table, refused now for another reason: a fault of the code the seed file hid
  const other = [...A].filter(([k, s]) => s.cert === 'UNKNOWN' && s.why !== 'no_table' && B.has(k) && B.get(k).why === 'no_table').map(x => x[1]);
  other.forEach(s => say('  NOW REFUSED FOR ANOTHER REASON ' + s.file + ':' + s.line + ' ' + s.detail + ' :: ' + s.sql.slice(0, 140)));

  // the independent side: the kernel of this process
  process.env.SQLJS = process.env.SQLJS || paths.nodeModule('sql.js'); const log = console.log; console.log = () => {}; let K; try { K = await require(path.join(ROOT, 'erp', 'ws_kernel.js')).load(); } finally { console.log = log; }
  const roots = new Map([[1, 'sqlite_master']]), views = new Set(); for (const r of K.q('SELECT type, name, tbl_name, rootpage FROM sqlite_master')) { if (r.rootpage) roots.set(r.rootpage, String(r.tbl_name).toLowerCase()); if (r.type === 'view') views.add(String(r.name).toLowerCase()); }
  let same = 0, viaView = 0; const judge = s => { const o = opened(K.db, roots, s.sql); if (o.why != null) return { ok: false, say: 'the kernel refuses it: ' + o.why };
    const mine = [...s.tables].filter(t => !views.has(t)), v = mine.length < s.tables.size; return { ok: mine.every(t => o.opened.has(t)) && (v || o.opened.size === mine.length), v, say: 'opened=[' + [...o.opened] + '] row=[' + [...s.tables] + ']' }; };
  for (const s of fresh) { const j = judge(s); if (j.ok) { same++; if (j.v) viaView++; } else say('  DIFFERS ' + s.file + ':' + s.line + ' ' + j.say + ' :: ' + s.sql.slice(0, 120)); }
  const redJudge = fresh.length > 0 && !judge(Object.assign({}, fresh[0], { tables: new Set([...fresh[0].tables, 'c_order_zz']) })).ok;

  const still = {}; for (const s of A.values()) if (s.cert === 'UNKNOWN' && s.why === 'no_table') { const t = ((/no such table: (?:\w+\.)?([\w$]+)/.exec(s.detail) || [])[1] || '?').toLowerCase(); (still[t] = still[t] || []).push(s); }
  const names = Object.keys(still).sort((x, y) => still[y].length - still[x].length || (x < y ? -1 : 1)); names.forEach(t => say('  still no table ' + t + ' ' + still[t].length + ': ' + [...new Set(still[t].map(s => s.file + ':' + s.line))].slice(0, 4).join(' ')));
  const onKernel = names.filter(t => K0.rows.some(r => ERP.isTable(r) && ERP.nameOf(r) === t)); P(onKernel.length === 0, 'no statement is still refused for want of a table the started kernel has' + (onKernel.length ? ': ' + onKernel.join(', ') : ''));

  // planted: a table neither the seed nor the patch file creates, and no app file by a CREATE in its text
  const patch = fs.readFileSync(path.join(ROOT, 'erp', 'patches', 'ad_seed.db.sql'), 'utf8').toLowerCase(), ownDdl = new Set(after.access.filter(a => a.mode === 'DDL').map(a => a.table));
  const boot = K0.rows.filter(r => r[0] === 'table' && !K0.seedNames.has(ERP.nameOf(r)) && !/^sqlite_/.test(r[1]) && !ownDdl.has(ERP.nameOf(r)) && !new RegExp('create table (?:if not exists )?"?' + ERP.nameOf(r) + '\\b').test(patch)).map(ERP.nameOf).sort()[0];
  if (!boot) P(false, 'planted: no table that only a boot overlay creates was found');
  else { const col = K.q('PRAGMA table_info(' + boot + ')')[0].name, pt = path.join(tmp, 'plant'); fs.mkdirSync(path.join(pt, 'erp'), { recursive: true });
    fs.writeFileSync(path.join(pt, 'erp', 'zz_planted.js'), `function good(db) { return db.exec("SELECT ${col} FROM ${boot} WHERE ${col} = ?"); }\nfunction bad(db) { return db.exec("SELECT zz_no_such_column FROM ${boot}"); }\nfunction ghost(db) { return db.exec("SELECT a FROM zz_no_such_table"); }\n`);
    const run = async () => { const r = await gen.build({ root: pt, app: 'erp', refs: [SEEDF] }); return { r, of: f => r.access.find(a => a.fn === f) || {} }; }, now = await run(), old = await seedOnly(run);
    C('planted', now.of('good').certainty === 'EXACT', `a statement on ${boot}, a table only a boot overlay creates, is ${now.of('good').certainty}`);
    C('planted', now.of('bad').certainty === 'UNKNOWN' && now.of('bad').why === 'no_column', `a wrong column on it is refused as a column (${now.of('bad').why})`);
    C('planted', now.of('ghost').why === 'no_table', `a table nothing creates is still refused (${now.of('ghost').why})`);
    C('planted', (now.r.tables.find(t => t.name === boot) || {}).source === 'db:ad_seed.db+boot', `its Source says the start adds it (${(now.r.tables.find(t => t.name === boot) || {}).source})`);
    C('red', old.of('good').certainty === 'UNKNOWN' && old.of('good').why === 'no_table', `on the old source the same statement is ${old.of('good').certainty} ${old.of('good').why}`); }
  C('red', redJudge, 'the independent side refuses a row that names a table SQLite does not open');

  const dyn = before.stats.dynamic === after.stats.dynamic, newDiff = fresh.filter(s => s.cert === 'DIFF').length;
  P(lost.length === 0, `no statement judged on the old source is refused now (${lost.length})`); P(newDiff === 0 && after.stats.diff === 0, `diff=0 holds (${after.stats.diff})`); P(dyn, `the run-time table names did not move (${before.stats.dynamic} -> ${after.stats.dynamic})`);
  P(same === fresh.length, `each newly judged statement opens the same tables on the kernel's own database (${same}/${fresh.length}, ${viaView} of them through a view)`);
  // sql.js keeps the stack space of an exec that throws: a process that builds once per save (an editor) ran out of it after some 20 builds and then never came back
  const S = await require(paths.nodeModule('sql.js'))(), s0 = S.stackSave(); await gen.build({ root: bare, app: 'erp', refs: [SEEDF] }); const s1 = S.stackSave(); await gen.build({ root: bare, app: 'erp', refs: [SEEDF] });
  P(s0 === s1 && s1 === S.stackSave(), `a build gives sql.js its stack space back (${s0 - S.stackSave()} bytes kept after 2 builds)`);
  const verdict = fails || !kept ? 'FAIL' : fresh.length ? 'PASS' : 'INCONCLUSIVE';
  say(LINE(Object.assign(base, { unknown_before: before.stats.unknown, unknown_after: after.stats.unknown, newly_judged: fresh.length, newly_exact: fresh.filter(s => s.cert === 'EXACT').length, newly_partial: fresh.filter(s => s.cert === 'PARTIAL').length, newly_diff: newDiff, lost: lost.length,
    now_other_reason: other.length, still_no_table: names.reduce((n, t) => n + still[t].length, 0), still_tables: names.length, same_as_kernel_explain: same + '/' + fresh.length, fallback_said: count.fallback + '/3', planted: count.planted + '/4', red: count.red + '/2', verdict })));
  return verdict === 'PASS' ? 0 : 1;
})().then(c => { fs.rmSync(tmp, { recursive: true, force: true }); process.exit(c); }, e => { fs.rmSync(tmp, { recursive: true, force: true }); console.error(e); say('§CODE_DICT_ERP_SCHEMA verdict=FAIL (' + (e && e.message) + ')'); process.exit(1); });
