// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter V, V1b. Issue: bim-ootb #4332. Witness: scripts/tests/witness_code_dict_erp_schema.js (W-CODE-DICT-ERP-SCHEMA).
//   Read the log after every run: the §CODE_DICT_REF line says which source answered, the exit code does not.
// ISSUE: the Code Dictionary judged ERP statements against the FILE erp/ad_seed.db. The app never runs on that file alone: erp/ws_kernel.js load() applies the patch file and the
//        boot overlays, and more than half of the running app's tables exist only after that.
// WHAT:  rows(root) = the sqlite_master of the STARTED kernel's database: ASKED, never copied. No list of overlays, no statement of the patch file is held here.
//        The kernel starts in a CHILD process (its modules register validators and callouts; the caller's process stays clean).
//        It cannot start (an error, no sql.js) -> the seed file's own rows, and `why` says so. No seed file -> no rows, and `why` says so.
//        CODE_DICT_ERP_SCHEMA=seed asks the seed file on purpose: the falsifier of the witness.
// KEPT:  the answer is kept in the private cache folder with the digest of every file of the tree the start READ (the child reports them; nothing is listed by hand),
//        so a changed overlay, patch or seed asks the kernel again.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), cp = require('child_process');
const SEED = path.join('erp', 'ad_seed.db'), MARK = '§ERP_SCHEMA_ROWS ';
const SQL_OF = "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'view' THEN 1 ELSE 2 END";
const AD_NAMES = 'SELECT tablename FROM ad_table';   // the Application Dictionary's table names (CF_EngineLiteral, scripts/lib/engine_literals.js)
const isTable = r => r[0] === 'table' || r[0] === 'view', nameOf = r => String(r[1]).toLowerCase();

/** The schema rows of a database file: [[type, name, sql]], tables first. */
async function fileRows(file) {
  const SQL = await require(require('../../witness_kit/paths.js').nodeModule('sql.js'))(), d = new SQL.Database(fs.readFileSync(file));
  try { const r = d.exec(SQL_OF); return r[0] ? r[0].values : []; } finally { d.close(); }
}

const cacheFile = root => path.join(process.env.CODE_FACTS_CACHE || path.join(os.homedir(), '.cache', 'bim_code_facts'), 'erp_schema', crypto.createHash('sha1').update(root).digest('hex').slice(0, 12) + '.json');
/** The digest of the files a start read, by their paths under the tree, and of this file. A file that is gone changes it. */
function digestOf(root, files) {
  const h = crypto.createHash('sha1').update(fs.readFileSync(__filename));
  for (const f of files) { h.update('\0' + f + '\0'); try { h.update(fs.readFileSync(path.join(root, f))); } catch (e) { h.update('(gone)'); } }
  return h.digest('hex');
}

/** Start the kernel in a child process and take its rows. -> { rows, files } or { why } */
function askKernel(root) {
  const r = cp.spawnSync(process.execPath, [__filename, '--child', root], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
  const line = (r.stdout || '').split('\n').find(l => l.startsWith(MARK));
  if (!line) return { why: 'the kernel did not start: ' + ((r.stderr || '').split('\n').find(l => /Error/.test(l)) || (r.error && r.error.message) || 'exit ' + r.status).trim().slice(0, 160) };
  return JSON.parse(line.slice(MARK.length));
}

/** AD_Table's names in a database file; [] when it holds no dictionary. */
async function adNames(file) {
  const SQL = await require(require('../../witness_kit/paths.js').nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(file));
  try { const r = db.exec(AD_NAMES); return r[0] ? r[0].values.map(v => v[0]) : []; } catch (e) { return []; } finally { db.close(); }
}

function give(from, why, list, names, adTables, kept) { const seedNames = new Set(names), t = list.filter(isTable);
  return { rows: list, seedNames, from, why, kernel_tables: from === 'kernel' ? t.length : 0, seed_tables: seedNames.size, adTables: adTables || [], kernel_only: t.filter(r => !seedNames.has(nameOf(r))).length, kept: !!kept }; }

/**
 * The ERP's reference schema: the app's own database.
 * @param {string} root  the tree that holds erp/ad_seed.db and erp/ws_kernel.js
 * @returns {Promise<{rows:string[][], seedNames:Set<string>, from:'kernel'|'seed'|'none', why:string, kernel_tables:number, seed_tables:number, kernel_only:number, adTables:string[], kept:boolean}>}  rows = [type, name, sql]; seedNames = the tables and views the seed file itself has
 */
async function rows(root) {
  root = path.resolve(root); const seed = path.join(root, SEED);
  if (!fs.existsSync(seed) || fs.statSync(seed).size < 100e3) return give('none', SEED + ' is missing or a pointer stub', [], [], []);
  const seedOnly = async why => { const s = await fileRows(seed); return give('seed', why, s, s.filter(isTable).map(nameOf), await adNames(seed)); };
  if (process.env.CODE_DICT_ERP_SCHEMA === 'seed') return seedOnly('CODE_DICT_ERP_SCHEMA=seed');
  if (!fs.existsSync(path.join(root, 'erp', 'ws_kernel.js'))) return seedOnly('no erp/ws_kernel.js beside the seed file');
  const kept = cacheFile(root);
  try { const c = JSON.parse(fs.readFileSync(kept, 'utf8')); if (c.adTables && c.digest === digestOf(root, c.files)) return give('kernel', '', c.rows, c.seedNames, c.adTables, true); } catch (e) { /* nothing kept yet, or not readable: ask */ }
  const a = askKernel(root); if (a.why) return seedOnly(a.why);
  const seedNames = (await fileRows(seed)).filter(isTable).map(nameOf);
  try { fs.mkdirSync(path.dirname(kept), { recursive: true }); fs.writeFileSync(kept, JSON.stringify({ digest: digestOf(root, a.files), files: a.files, seedNames, rows: a.rows, adTables: a.adTables })); } catch (e) { /* a read-only home: asked again next time */ }
  return give('kernel', '', a.rows, seedNames, a.adTables);
}
/** The ERP seed among a build's reference files, and its schema: the tree the seed stands in is the tree whose kernel is asked. -> { file, ...rows() } or null when no seed is among them */
async function ofRefs(refs) {
  const file = refs.find(f => path.basename(f) === 'ad_seed.db'); if (!file) return null;
  if (path.basename(path.dirname(file)) === 'erp') return Object.assign(await rows(path.dirname(path.dirname(file))), { file });
  const s = await fileRows(file); return Object.assign(give('seed', 'a seed file outside an erp/ folder', s, s.filter(isTable).map(nameOf), await adNames(file)), { file });
}
/** The words of the §CODE_DICT_REF line. */
const say = s => 'erp_schema=' + s.from + ' kernel_only=' + s.kernel_only + (s.why ? ' why=' + JSON.stringify(s.why) : '');

/** The child: start the kernel with its own printing off, and hand over its schema and the files of the tree the start read. */
async function child(root) {
  const read = new Set(), was = fs.readFileSync, note = f => { if (typeof f !== 'string') return; const rel = path.relative(root, path.resolve(f)); if (rel && !rel.startsWith('..') && !rel.split(path.sep).includes('node_modules')) read.add(rel.split(path.sep).join('/')); };
  fs.readFileSync = function (f) { note(f); return was.apply(fs, arguments); };
  process.env.SQLJS = process.env.SQLJS || require('../../witness_kit/paths.js').nodeModule('sql.js');
  const out = console.log; console.log = console.info = console.warn = () => {};
  const K = await require(path.join(root, 'erp', 'ws_kernel.js')).load();
  console.log = out; fs.readFileSync = was; Object.keys(require.cache).forEach(note);
  const list = K.q(SQL_OF).map(r => [r.type, r.name, r.sql]);
  let adTables = []; try { adTables = K.q(AD_NAMES).map(r => r.tablename); } catch (e) { /* a database with no dictionary */ }
  process.stdout.write('\n' + MARK + JSON.stringify({ rows: list, files: [...read].sort(), adTables }) + '\n', () => process.exit(0));
}

module.exports = { rows, ofRefs, say, isTable, nameOf, SEED };
if (require.main === module && process.argv[2] === '--child') child(path.resolve(process.argv[3])).catch(e => { console.error('Error: ' + (e && e.message || e)); process.exit(1); });
