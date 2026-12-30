#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — the ERP's command line for the one door, lane B (bim-compiler prompts/NEURO_SYMBOLIC_ORDER_CONTRACT.md §0.4 detail 2, lane B SPEC). Read the §ERP lines after every run; an exit code is not evidence.
// WHAT IT IS: three generic commands over the Kernel ERP's own engine and dictionary. NO table is named here (AD-LAYER LAW): a document kind is an AD_Table that has a DocAction column; its key, number column
//   and related documents come from AD_Column; its DocAction class is whatever ModelLayer.docActionFor(table) holds.
//     find     --kind K --number N        the window's Find by document number (else Name/Value): key, number, DocStatus, DocAction, doctype
//     actions  --kind K --id I [--role R] the legal actions of that record's state (DocumentEngine.getValidActions), then the role's Document Action Access when --role is given (erp/doc_actions.js)
//     describe --kind K                   reflection over the dictionary: properties, child tabs (object_cli's describe, over the ERP's AD rows; any AD table, document or not)
//     ask      --question Q [--lang L] [--role R]   the help question box at the terminal, in the chosen language (VOCAB_MESSAGE_CATALOG.md §13; erp/help_search.js, lang_rule.js)
//     read     --kind K (--id I | --number N)   one record by its key or its number (the one resolver, recordOf), with its single-row child tabs (object_cli's read)
//     complete|void|close|reverse --kind K --id I [--role R]   DocAction CO|VO|CL|RC (DocumentEngine constants) through ModelLayer.run (DocumentEngine.processIt) = the twin of legacy's action; --role refuses what that role is not offered
//   Writes never touch the .db: each op is appended to the op-log (JSONL; --oplog, else $BIM_OBJECT_OPLOG, else ~/.cache/bim_object/<db>.ops.jsonl, the object layer's own log) and replayed on every run.
//   The .db is the shipped erp/ad_seed.db (--db, else $ERP_SEED_DB, to name another: a witness's fixture copy with its patches/ folder beside it); it is opened into memory, never written.
// Exit: 0 ok · 3 refused (an answer: not found, not offered, the engine said no) · 1 error · 2 usage.
// Run: node common/door/erp_cli.js find --kind "Order" --number 50000
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OC = require('./object_cli.js'), DP = require('./door_plugins.js'), LS = require('./ledger_sign.js');
const say = (s) => process.stderr.write('§ERP ' + s + '\n');
const BREAK = process.env.ERP_BREAK || '';   // witness falsifiers: 'actor' (the answer depends on who asks) · 'norole' (the role filter is skipped) · 'wrongcode' (close runs the void action) · 'firstmatch' (an ambiguous number takes the first) · 'neighbour' (a number resolves to the next record)
class Refused extends Error {}
// The door's clock for what a record stores (Created, Updated, a document's dates): the LOCAL day and time, as the page writes them (crud_core.js localDay; ad_callout.js RUNTIME.now) and as legacy's
// server does. toISOString() alone is UTC: before 08:00 in Kuala Lumpur it names yesterday (the defect of bim-ootb prompts/CAPEX_DASHBOARD.md §5.24, which had not reached this file). An op's own `t` stays an instant in UTC.
const stamp = () => OC.stamp(), today = () => OC.today();   // the ONE door clock (object_cli.js, on crud_core fmtKernelTs / localDay): was a second local-day helper here
const refuse = (m) => { throw new Refused(m); };
// §28 a GAP: the system lacks something (not the person's mistake); marked at the source so red1 can offer `report`, never guessed from the text
const refuseGap = (m, kind) => { const e = new Refused(m); e.gap = kind; throw e; };

// the callout classes a window's New and edit fire (the ported runtime's own files): loaded once by every host that enters a record as a person does (the door; the web service for a sources-only identity)
function loadCallouts() {
  const E = path.join(ROOT, 'erp');
  ['support', 'support_stock', 'views', 'currency', 'uom', 'pricing', 'tax', 'sqlfn'].forEach(m => { try { require(path.join(E, 'callouts', m + '.js')); } catch (e) { say('LOAD-SKIP callouts/' + m + ': ' + e.message); } });
  fs.readdirSync(path.join(E, 'callouts')).filter(f => /^(Callout|CostAdj|InOutFreight)/.test(f)).forEach(f => { try { require(path.join(E, 'callouts', f)); } catch (e) { say('LOAD-SKIP callouts/' + f + ': ' + e.message); } });
}
// ── the host glue every ERP host needs once: model classes, callout runtime, SQL functions ──
function loadEngine(O) {
  const E = path.join(ROOT, 'erp');
  const log = console.log; console.log = () => {};   // the engine modules print their own § lines to stdout; stdout here carries only the answer
  try {
    require(path.join(E, 'model_layer.js'));
    ['model_initial_defaults', 'model_trade', 'model_ctor', 'model_cost', 'model_match', 'model_order', 'model_invoice', 'model_master', 'model_rma', 'model_project', 'model_asi', 'model_dd', 'model_movement', 'model_inventory', 'model_pa', 'model_post']
      .forEach(m => { try { require(path.join(E, m + '.js')); } catch (e) { say('LOAD-SKIP ' + m + ': ' + e.message); } });
    const A = require(path.join(E, 'ad_callout.js'));
    // A-5 (code-design lane, bim-ootb #3110): the door is the SHELL here, so it installs the ONE edge (clock, id, perf timer) the core asks; without it §LOGINCTX prints ms=? (the page installs its own, idempiere.html:686)
    let hasEdge = false; try { hasEdge = !!(A.Env && A.Env.edge && A.Env.edge()); } catch (e) { hasEdge = false; }   // Env.edge() throws when none is installed
    if (A.Env && typeof A.Env.setEdge === 'function' && !hasEdge) A.Env.setEdge({ nowMs: Date.now, uuid: () => require('crypto').randomUUID(), perfMs: () => require('perf_hooks').performance.now() });
    loadCallouts();
    let udf = 0; require(path.join(E, 'db_export_safe.js')).register(O.db, 'core-udf', d => A.RUNTIME.registerSqlFunctions((nm, f) => { d.create_function(nm, f); udf++; }));   // §EXPORTSAFE: re-bound after every db.export() (the snapshot below)   // the page does the same (idempiere.html :1175); sql.js takes the arity from f.length
    A.bind((s, p) => O.rows(s, p), { log: () => {} });
    O.udf = udf;
  } finally { console.log = log; }
  return O;
}
// a better-sqlite3-style handle over the sql.js one (idempiere.html _b3w :1089): lower-case columns, .get/.all with positional args
function b3(O) {
  const lc = (o) => { const r = {}; for (const k in o) r[k.toLowerCase()] = o[k]; return r; };
  return { prepare: (sql) => ({
    get: (...a) => { const st = O.db.prepare(sql); try { if (a.length) st.bind(a); return st.step() ? lc(st.getAsObject()) : undefined; } finally { st.free(); } },
    all: (...a) => { const st = O.db.prepare(sql), out = []; try { if (a.length) st.bind(a); while (st.step()) out.push(lc(st.getAsObject())); return out; } finally { st.free(); } }
  }) };
}
// §0.16 the patched image (seed + the page's self-heal patch) is the same for every call until the seed or a patch file changes: it is computed once and kept under a key of their bytes.
// ERP_SNAPSHOT=off restores the per-call patch. The op-log replay and everything after it are unchanged. Witness: common/door/tests/witness_erp_snapshot.js (W-ERP-SNAPSHOT).
const SNAP_VERSION = 'erp-snapshot/1 split=;\\s*\\n strip=--line run=one-by-one failing=skipped';   // the apply loop's contract; change it when the loop below changes
// the door starts on the page's own database: the ONE list of patches and boot overlays (erp/boot_overlays.js, bim-compiler prompts/SQLiteIDEMPIERE.md §G16). The witnesses' switches leave one overlay out:
//   ERP_BREAK=noindex (W-SEED-INDEX X2), ERP_BREAK=nosearchdef (W-RED1-PREFIX).
const BO = require(path.join(ROOT, 'erp', 'boot_overlays.js')), OVERLAY_BREAK = { noindex: 'ad_index_overlay.js', nosearchdef: 'ad_search_overlay.js' };
const overlaySkip = () => { const f = OVERLAY_BREAK[process.env.ERP_BREAK || '']; return f ? { [f]: 1 } : null; };
async function ensureOverlays(O) { const log = console.log; console.log = (m) => say(String(m).replace(/^§/, '')); try { await BO.run(O.db, { skip: overlaySkip() }); } finally { console.log = log; } }
// the overlay files and the row files they read: their bytes are part of the kept image's key
function overlayFiles() {
  const dir = path.join(ROOT, 'erp'), out = new Set(['boot_overlays.js']);
  const add = (f) => { if (out.has(f) || !fs.existsSync(path.join(dir, f))) return; out.add(f); (fs.readFileSync(path.join(dir, f), 'utf8').match(/require\('\.\/[\w]+(?:\.js)?'\)/g) || []).forEach(m => add(m.slice(11, -2).replace(/\.js$/, '') + '.js')); };
  BO.LIST.filter(e => !e.page && !(overlaySkip() || {})[e.file]).forEach(e => add(e.file));
  return [...out].sort().map(f => path.join(dir, f));
}
function patchFiles(seed) { return [path.basename(seed) + '.sql', BO.PATCHES[1]].map(f => path.join(path.dirname(seed), 'patches', f)).filter(f => fs.existsSync(f)); }
function snapshotKey(seed) {
  const h = require('crypto').createHash('sha256'); h.update(SNAP_VERSION); h.update(fs.readFileSync(seed));
  if ((process.env.ERP_BREAK || '') !== 'stalesnap') patchFiles(seed).forEach(f => { h.update('\n' + path.basename(f) + '\n'); h.update(fs.readFileSync(f)); });   // falsifier: a key blind to the patch
  overlayFiles().forEach(f => { h.update('\n' + path.basename(f) + '\n'); h.update(fs.readFileSync(f)); });   // §37 I-c: a changed overlay rebuilds the image once; a left-out one never shares it
  return h.digest('hex').slice(0, 32);
}
function applyPatch(O, seed) {   // same loop as idempiere.html :1160-1169: statements one by one, a failing one never blocks (the bundled wasm cannot take the file in one run)
  let pOk = 0, pFail = 0;
  patchFiles(seed).forEach(pf => { fs.readFileSync(pf, 'utf8').split(/;\s*\n/).forEach(st => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (!st) return; try { O.db.run(st); pOk++; } catch (e) { pFail++; } }); });
  return { pOk, pFail };
}
// The op-log image (bim-compiler prompts/ERP_MIS_WINDOW_FROM_CSV.md §12.10): what a PREFIX of the op-log makes of the patched seed, kept beside the seed's snapshot, so a later line applies only
// the ops after it. It is used only while the op-log still BEGINS with exactly those bytes (sha256) under the same seed key; anything else is a full replay. ERP_OPIMAGE=off switches it off;
// ERP_OPIMAGE_MIN (default 200) is how many ops must have been applied after the last image before a new one is written. An op-log in the temp folder gets an image only with ERP_OPIMAGE=on
// (a witness's throw-away log must not leave 27 MB behind). Witness: common/door/tests/witness_erp_opimage.js (W-ERP-OPIMAGE).
const IMG_BREAK = process.env.ERP_BREAK || '';   // staleimage (no check against the log at all) | stalekept (only §62's kept-lines check off) | noimage
function imageSide(dir, key, opfile) { return path.join(dir, 'opimg-' + key + '-' + require('crypto').createHash('sha256').update(path.resolve(opfile)).digest('hex').slice(0, 16) + '.json'); }
// §62 rule 7 (bim-compiler prompts/CLI_ERP_IVR.md): the same first bytes are not enough since a LATER row can change what counts in them (an UNDO marker, §61; a key trusted or revoked, §62).
//   The image keeps which lines it applied (keptOf: a digest of the replayed ops' line indices inside its prefix); a mismatch is a full replay.
const keptOf = (ops, lines) => require('crypto').createHash('sha256').update((ops.lines || []).filter((l) => l < lines).join(',')).digest('hex');
function findImage(dir, key, opfile, raw, ops) {
  if (IMG_BREAK === 'noimage') return null;
  let j; try { j = JSON.parse(fs.readFileSync(imageSide(dir, key, opfile), 'utf8')); } catch (e) { return null; }
  if (!j || !(j.bytes > 0) || raw.length < j.bytes || !fs.existsSync(j.file)) return null;
  if (IMG_BREAK !== 'staleimage' && require('crypto').createHash('sha256').update(raw.subarray(0, j.bytes)).digest('hex') !== j.sha) return null;   // the log no longer begins with what the image was made from
  if (IMG_BREAK !== 'stalekept' && IMG_BREAK !== 'staleimage' && (j.lines == null || !ops || keptOf(ops, j.lines) !== j.kept)) { say('opimage=stale-kept (a later row changed which of its rows count)'); return null; }
  j.ops = (ops.lines || []).filter((l) => l < j.lines).length;
  return j;
}
function writeImage(O, dir, key, opfile, raw, nOps) {
  const sha = require('crypto').createHash('sha256').update(raw).digest('hex'), side = imageSide(dir, key, opfile), file = side.replace(/\.json$/, '-' + sha.slice(0, 16) + '.db');
  let old = null; try { old = JSON.parse(fs.readFileSync(side, 'utf8')).file; } catch (e) { /* none */ }
  fs.mkdirSync(dir, { recursive: true });
  const tmp = file + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, Buffer.from(O.db.export())); fs.renameSync(tmp, file);
  const lines = raw.toString('utf8').split('\n').filter(Boolean).length, st = side + '.' + process.pid + '.tmp'; fs.writeFileSync(st, JSON.stringify({ oplog: path.resolve(opfile), bytes: raw.length, sha, ops: nOps, lines, kept: keptOf(O.ops, lines), file })); fs.renameSync(st, side);
  if (old && old !== file) { try { fs.unlinkSync(old); } catch (e) { /* gone */ } }
  let swept = 0;   // an image whose op-log file is gone is deleted
  fs.readdirSync(dir).filter(f => /^opimg-.*\.json$/.test(f)).forEach(f => { const p = path.join(dir, f); if (p === side) return; let j; try { j = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return; }
    if (j && j.oplog && !fs.existsSync(j.oplog)) { try { fs.unlinkSync(j.file); } catch (e) { /* gone */ } try { fs.unlinkSync(p); swept++; } catch (e) { /* gone */ } } });
  return { file, swept };
}
async function boot(a) {
  const seed = a.db || process.env.ERP_SEED_DB || path.join(ROOT, 'erp', 'ad_seed.db'), t0 = Date.now(), off = process.env.ERP_SNAPSHOT === 'off';
  // the page's self-heal patch comes BEFORE the op-log replay (an op may write a table only the patch creates, e.g. m_storagereservationlog)
  let O, how = 'off', key = '-', imgKey = '-', img = null, raw = null, staged = false, snapLater = null, early = null;
  const opfile = OC.oplogFile({ oplog: a.oplog }, seed), dir = process.env.ERP_SNAPSHOT_DIR || path.join(require('os').homedir(), '.cache', 'bim_erp');
  const inTmp = path.resolve(opfile).indexOf(path.resolve(require('os').tmpdir()) + path.sep) === 0, imgOn = !off && process.env.ERP_OPIMAGE !== 'off' && (!inTmp || process.env.ERP_OPIMAGE === 'on'), IMG_MIN = Math.max(1, Number(process.env.ERP_OPIMAGE_MIN || 200));
  const keep = (file) => { fs.mkdirSync(dir, { recursive: true }); const tmp = file + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, Buffer.from(O.db.export())); fs.renameSync(tmp, file); };
  if (!off) {
    // the ONE kept image is the patched seed WITH the core plugins started (§29.6 P3a), keyed on the bytes of the seed, the patch AND the bundles: a start of the bundles costs ~3 s (the host's role-access pass), a hit ~0.3 s.
    // The seed, the op-log and every shipped db stay as they were; DOOR_PLUGINS=off keeps the image of the patched seed alone, as before.
    key = snapshotKey(seed); const pl = DP.enabled() ? '-p' + DP.digest() : ''; imgKey = key + pl; const snap = path.join(dir, path.basename(seed).replace(/\.db$/, '') + '-' + key + pl + '.db');
    if (imgOn) { try { raw = fs.readFileSync(opfile); } catch (e) { raw = Buffer.alloc(0); } try { early = LS.replayOps(raw.toString('utf8')); } catch (e) { early = []; } img = findImage(dir, imgKey, opfile, raw, early); }
    if (img) { O = await OC.open({ db: img.file }); O.file = seed; how = 'image'; staged = DP.enabled(); }
    else if (fs.existsSync(snap)) { O = await OC.open({ db: snap }); O.file = seed; how = 'hit'; staged = DP.enabled(); }
    else {
      O = await OC.open({ db: seed }); const r = applyPatch(O, seed); how = 'miss'; await ensureOverlays(O);
      if (DP.enabled()) snapLater = snap; else { try { keep(snap); } catch (e) { how = 'miss-unsaved:' + e.message; } }
      say('patch statements=' + r.pOk + ' failed=' + r.pFail);
    }
  } else { O = await OC.open({ db: seed }); const r = applyPatch(O, seed); say('patch statements=' + r.pOk + ' failed=' + r.pFail); await ensureOverlays(O); }
  say('snapshot=' + how + ' key=' + key + ' ms=' + (Date.now() - t0));
  // §29.6 P3a: the core plugins start HERE, on the opened image, before the op-log replays (an op may write a table a bundle makes). Their dictionary goes to this in-memory db only.
  const tp = Date.now(); await DP.startBuiltins(O, { staged });
  if (snapLater) { try { keep(snapLater); say('snapshot-written plugins=started'); } catch (e) { say('snapshot-unsaved ' + e.message); } }
  say('plugins ms=' + (Date.now() - tp) + ' staged=' + staged + ' boot_so_far_ms=' + (Date.now() - t0));
  O.opfile = opfile; O.ops = raw ? (early || (() => { try { return LS.replayOps(raw.toString('utf8')); } catch (e) { return []; } })()) : OC.readOps(O.opfile);   // the same bytes the image was checked against; replayOps = the admitted rows (§62)
  const skip = img ? img.ops : 0;
  const known = {}; O.rows("SELECT lower(name) AS n FROM sqlite_master WHERE type='table'").forEach(r => { known[r.n] = 1; });
  let colDirty = false;   // an AD_Column row was replayed: the next op on a data table may need that column made first
  O.ops.forEach((o, i) => { if (i < skip) return; const t = String(o.table || '').toLowerCase(); if (t === 'ad_column') colDirty = true; else if (t && (!known[t] || (colDirty && t.slice(0, 3) !== 'ad_'))) { ensureTables(O).forEach(n => { known[n] = 1; }); known[t] = 1; colDirty = false; } OC.applyOp(O.db, O.rows, o); });   // an op on a table a staged window brought: its physical table is made first (§10)
  ensureTables(O);
  if (imgOn && raw && O.ops.length - skip >= IMG_MIN && raw.length && raw[raw.length - 1] === 10) {   // enough was applied after the last image: keep the result (before the engine binds its SQL functions: an export drops them)
    try { const t1 = Date.now(), w = writeImage(O, dir, imgKey, opfile, raw, O.ops.length); say('opimage=written ops=' + O.ops.length + ' bytes=' + raw.length + ' swept=' + w.swept + ' ms=' + (Date.now() - t1)); } catch (e) { say('opimage=unsaved ' + e.message); }
  }
  O.ML = require(path.join(ROOT, 'erp', 'model_layer.js')); O.dbId = 'model:' + path.basename(O.file);
  O.trx = () => new O.ML.Trx((sql, p) => O.rows(sql, p), { db: O.dbId, now: stamp(), uuid: () => require('crypto').randomUUID() });
  loadEngine(O); O.b3 = b3(O);
  say('boot db=' + path.basename(O.file) + ' replayed_ops=' + (O.ops.length - skip) + ' image_ops=' + skip + ' oplog=' + O.opfile + ' sql_functions=' + O.udf);
  return O;
}

// ── mis.add_window (bim-compiler prompts/ERP_MIS_WINDOW_FROM_CSV.md §10) ──
const ADDWIN_BREAK = process.env.ADDWIN_BREAK || '';   // W-MIS-ADD falsifiers: nofield | notable | bare
// The physical table of a STAGED AD_Table (EntityType U, id in the Ninja range) that has none, from its AD_Column rows, by NinjaStage.dataTableSql (the one rule). Returns the lower-case names it made.
// The seed's own user-made kinds that ship with no table (MP_*) are left as they are: the page says "not in this seed" for them and this step must not change that.
function ensureTables(O) {
  if (ADDWIN_BREAK === 'notable') return [];
  const NS = require(path.join(ROOT, 'erp', 'ninja_stage.js')), made = [];
  O.rows("SELECT t.ad_table_id AS id, t.tablename AS tn FROM ad_table t WHERE t.isactive='Y' AND t.entitytype='U' AND t.ad_table_id>=" + NS.NINJA_BASE + " AND COALESCE(t.isview,'N')<>'Y' AND NOT EXISTS (SELECT 1 FROM sqlite_master m WHERE m.type IN ('table','view') AND lower(m.name)=lower(t.tablename))").forEach(t => {
    const cols = O.rows("SELECT columnname AS name, ad_reference_id AS refId FROM ad_column WHERE ad_table_id=? AND isactive='Y' AND (columnsql IS NULL OR columnsql='') ORDER BY ad_column_id", [t.id]).map(c => ({ name: c.name, refId: Number(c.refid) }));
    if (!cols.length) return;
    O.db.run(NS.dataTableSql(t.tn, cols)); made.push(t.tn.toLowerCase()); say('table-made ' + t.tn + ' columns=' + cols.length + ' (from its AD_Column rows)');
  });
  // a column the dictionary gained on a table that is already there (a reused table's added columns, §12.7; a staged table's workflow columns, §12.3): added by the one rule (NinjaStage.columnSql)
  O.rows("SELECT t.tablename AS tn, c.columnname AS name, c.ad_reference_id AS refid FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE c.isactive='Y' AND t.isactive='Y' AND c.ad_column_id>=" + NS.NINJA_BASE + " AND (c.columnsql IS NULL OR c.columnsql='') ORDER BY c.ad_column_id").forEach(c => {
    const phys = (O.rows("SELECT name FROM sqlite_master WHERE type='table' AND lower(name)=lower(?)", [c.tn])[0] || {}).name;
    if (!phys || O.rows("SELECT 1 AS x FROM pragma_table_info('" + String(phys).replace(/'/g, '') + "') WHERE lower(name)=lower(?)", [c.name]).length) return;
    O.db.run(NS.columnSql(phys, { name: c.name, refId: Number(c.refid) })); say('column-added ' + c.tn + '.' + c.name + ' (from its AD_Column row)');
  });
  return made;
}
const GRID_BREAK = process.env.ADDWIN_BREAK || '';   // W-MIS-ADD falsifier nogrid: the fields carry no grid flag (the browser's grid then shows no column)
const AD_STAGED = ['ad_window', 'ad_table', 'ad_tab', 'ad_column', 'ad_field', 'ad_menu'];
const AUDIT = /^(created|createdby|updated|updatedby)$/;
// a dictionary row the door makes itself (a list reference, a workflow column and its field): whole, as the stager's own (NinjaStage.rowOf); Created / CreatedBy are the op's stamp (resolveOne)
function dictRow(O, t, f) { const r = require(path.join(ROOT, 'erp', 'ninja_stage.js')).rowOf(O.db, t, f); Object.keys(r).forEach(k => { if (AUDIT.test(k)) delete r[k]; }); return r; }
async function addWindow(O, a) {
  const t0 = Date.now(), NS = require(path.join(ROOT, 'erp', 'ninja_stage.js')), NC = require(path.join(ROOT, 'erp', 'ninja_csv.js')), XL = require(path.join(ROOT, 'erp', 'xlsx.mini.min.js')), PG = require(path.join(ROOT, 'erp', 'pipo_packgen.js'));
  if (typeof globalThis.crypto === 'undefined') globalThis.crypto = require('crypto').webcrypto;   // pipo_packgen.uuidV5 uses the web crypto the page has; Node before 19 does not name it globally
  if (!a.file) refuse('--file is required (a .csv of the table\'s properties)');
  if (!/\.csv$/i.test(String(a.file))) refuse('the file must be a .csv: ' + a.file);
  const base = process.cwd(), abs = path.resolve(base, String(a.file)), rel = path.relative(base, abs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) refuse('the file must be in the folder the line is run from (' + base + '); "' + a.file + '" leaves it. Nothing was written');
  let text; try { text = fs.readFileSync(abs, 'utf8'); } catch (e) { refuse('cannot read ' + a.file + ': ' + (e.code || e.message)); }
  const sha = require('crypto').createHash('sha256').update(text).digest('hex'), table = String(a.table || path.basename(abs).replace(/\.csv$/i, ''));
  if (a.master) refuse('master= is not built yet: a detail tab is staged together with its master (ERP_MIS_WINDOW_FROM_CSV §10, step M2b). Nothing was written');
  const ent = (tn) => { const r = O.rows('SELECT entitytype AS e FROM ad_table WHERE lower(tablename)=lower(?)', [tn])[0]; return r ? (r.e == null ? '' : r.e) : null; };
  const R = NC.fromText(text, XL, { table, workflow: a.workflow, name: a.name, existing: ent });
  if (!R.ok) refuse(R.refusals.length + ' fault' + (R.refusals.length > 1 ? 's' : '') + ' in ' + a.file + ': ' + R.refusals.map(x => (x.row ? 'line ' + x.row + ' ' : '') + x.column + (x.cell ? ' "' + x.cell + '"' : '') + ': ' + x.why).join(' | ') + '. Nothing was written');
  if (ent(table) != null) refuse(table + ' is already a window here; changing a staged window is not built yet. Nothing was written');
  const T = R.model.tables[0], user = T.columns.filter(c => !c.isStandard);
  const lists = user.filter(c => c.listValues && c.listValues.length).map(c => {
    const l = listItems(c, '');
    const clash = O.rows("SELECT ad_reference_id AS id FROM ad_reference WHERE name=? AND validationtype='L'", [c.name])[0];
    if (clash) refuse('a list reference named ' + c.name + ' already exists (AD_Reference ' + clash.id + '); Ninja would reuse one whose name starts with the column name, which is not reproduced here: rename the column. Nothing was written');
    return l;
  });
  const dry = String(a.dry || '').toUpperCase() === 'Y';
  if (dry) { say('add_window DRY table=' + table + ' columns=' + user.map(c => c.name).join(',') + ' sha256=' + sha.slice(0, 12)); return { dry: true, table, file: a.file, sha256: sha, columns: user.map(c => ({ name: c.name, reference: c.refId, mandatory: !!c.mandatory })), standard: T.columns.filter(c => c.isStandard).map(c => c.name), lists: lists.map(l => ({ column: l.col, values: l.items.map(i => i.value) })), ops: [] }; }
  const S = await stageAtDoor(O, R.model, { scope: () => table, bundleScope: table, meta: { [table]: { columns: T.columns, lists } } }), win = S.made.ad_window[0];
  say('add_window table=' + table + ' slot=' + S.counts.slot + ' window=' + (win && win.ad_window_id) + ' ops=' + S.res.length + ' ' + JSON.stringify(sum(S.res)) + ' table_made=' + S.tables.join(',') + ' sha256=' + sha.slice(0, 12) + ' ms=' + (Date.now() - t0));
  const W = String(a.workflow || '').toUpperCase() === 'Y' && ADDWIN_BREAK !== 'bare' ? await workflowOn(O, table, false) : null;   // the document columns get their list and default by the one function (§12.3)
  return Object.assign({ table, kind: (S.made.ad_table[0] || {}).name, file: a.file, sha256: sha, window: win ? { id: win.ad_window_id, name: win.name } : null, columns: user.map(c => c.name), lists: lists.map(l => ({ column: l.col, values: l.items.map(i => i.value) })), opSummary: sum(S.res), ops: S.res.length + (W ? W.ops || 0 : 0) }, W ? { workflow: { corrected: W.corrected, notMade: W.notMade } } : {});
}
// A model of N tables staged at the door (§10 for one table, §12.2 for a workbook): the ONE stager in a savepoint, its rows read back, what it leaves empty added from the legacy owner
// of each value (§10's table), the savepoint undone, the rows written as ONE group of ops. opt.meta[TableName] = { columns (the parser's, with the sheet's extras), lists:[{col,items}] };
// opt.scope(TableName) and opt.bundleScope name the rows for their deterministic UUs; opt.nodeDescription is written on the bundle's menu node.
async function stageAtDoor(O, model, opt) {
  const NS = require(path.join(ROOT, 'erp', 'ninja_stage.js')), PG = require(path.join(ROOT, 'erp', 'pipo_packgen.js'));
  if (typeof globalThis.crypto === 'undefined') globalThis.crypto = require('crypto').webcrypto;
  const ids = (t) => { const m = {}; O.rows('SELECT ' + t + '_id AS id, isactive AS a FROM ' + t + ' WHERE ' + t + '_id>=' + NS.NINJA_BASE).forEach(r => { m[r.id] = r.a; }); return m; };
  const nodes = () => { const m = {}; O.rows('SELECT ad_tree_id AS t, node_id AS n FROM ad_treenodemm WHERE node_id>=' + NS.NINJA_BASE).forEach(r => { m[r.t + '/' + r.n] = 1; }); return m; };
  const before = {}, made = {}, ups = []; AD_STAGED.forEach(t => { before[t] = ids(t); }); const nb = nodes(), wb = {}; O.rows('SELECT DISTINCT ad_window_id AS w FROM ad_window_access WHERE ad_window_id>=' + NS.NINJA_BASE).forEach(r => { wb[r.w] = 1; });
  const log = console.log; console.log = () => {};
  O.db.run('SAVEPOINT addwin'); let counts;
  try {
    counts = NS.stageModels(O.db, model, 0);
    AD_STAGED.forEach(t => { const now = ids(t); made[t] = Object.keys(now).filter(id => !(id in before[t])).map(id => O.rows('SELECT * FROM ' + t + ' WHERE ' + t + '_id=?', [Number(id)])[0]); Object.keys(now).forEach(id => { if (id in before[t] && before[t][id] !== now[id]) ups.push({ t, id: Number(id), old: before[t][id], neu: now[id] }); }); });
    made.ad_treenodemm = O.rows('SELECT * FROM ad_treenodemm WHERE node_id>=' + NS.NINJA_BASE).filter(r => !nb[r.ad_tree_id + '/' + r.node_id]);
    made.ad_window_access = O.rows('SELECT * FROM ad_window_access WHERE ad_window_id>=' + NS.NINJA_BASE + ' ORDER BY ad_window_id, ad_role_id').filter(r => !wb[r.ad_window_id]);
  } finally { O.db.run('ROLLBACK TO addwin'); O.db.run('RELEASE addwin'); console.log = log; }
  // whose row is it: a column and a tab by their table, a field by its tab, a window by the table of its level-0 tab, a menu leaf by its window
  const tblName = {}, tabTbl = {}, winTbl = {}; made.ad_table.forEach(r => { tblName[r.ad_table_id] = r.tablename; });
  const nameOfTable = (id) => tblName[id] || (O.rows('SELECT tablename AS n FROM ad_table WHERE ad_table_id=?', [id])[0] || {}).n;
  made.ad_tab.forEach(r => { tabTbl[r.ad_tab_id] = nameOfTable(r.ad_table_id); if (Number(r.tablevel) === 0) winTbl[r.ad_window_id] = tabTbl[r.ad_tab_id]; });
  const tabTable = (id) => tabTbl[id] || nameOfTable((O.rows('SELECT ad_table_id AS t FROM ad_tab WHERE ad_tab_id=?', [id])[0] || {}).t);
  // the stager's rows are whole (rowOf, W-NINJA-ROWS); the door adds the deterministic UU, the list reference (made here, before its column) and leaves Created / CreatedBy to the op's own stamp
  const has = {}, hasCol = (t, c) => (has[t] || (has[t] = O.rows('PRAGMA table_info(' + t + ')').map(x => x.name.toLowerCase()))).indexOf(c) >= 0;
  const uu = (scope, t, key) => PG.uuidV5('ninja/' + scope + '/' + t + '/' + key), bare = ADDWIN_BREAK === 'bare', sc = (tn) => opt.scope(tn);
  const colName = {}, colTbl = {}; made.ad_column.forEach(c => { colName[c.ad_column_id] = c.columnname; colTbl[c.ad_column_id] = nameOfTable(c.ad_table_id); });
  const dress = async (t, row, scope, key) => {
    const f = {}; Object.keys(row).forEach(k => { if (row[k] != null) f[k] = row[k]; });
    Object.keys(f).forEach(k => { if (AUDIT.test(k) || (bare && !/(_id|name|description|seqno|tablevel|issummary|action|isactive|iskey|isparent|callout|windowtype|isreadonly)$/.test(k))) delete f[k]; });
    if (bare) return f;
    if (hasCol(t, t + '_uu')) f[t + '_uu'] = await uu(scope, t, key);
    return f;
  };
  const ops = [], refAt = {};
  if (!bare) for (const tn of Object.keys(opt.meta)) for (const l of (opt.meta[tn].lists || [])) {   // the reference first: the column points at it (NewEmptyTable.java L196-226)
    refAt[tn + '/' + l.col] = ops.length;
    ops.push({ op_type: 'CRUD_CREATE', table: 'ad_reference', idCol: 'ad_reference_id', fields: dictRow(O, 'ad_reference', { name: l.col, validationtype: 'L', ad_reference_uu: await uu(sc(tn), 'ad_reference', l.col) }) });
    for (const it of l.items) ops.push({ op_type: 'CRUD_CREATE', table: 'ad_ref_list', idCol: 'ad_ref_list_id', fields: dictRow(O, 'ad_ref_list', { ad_reference_id: { __opRef: refAt[tn + '/' + l.col] }, value: it.value, name: it.name, ad_ref_list_uu: await uu(sc(tn), 'ad_ref_list', l.col + '/' + it.value) }) });
  }
  for (const t of AD_STAGED) {
    if (t === 'ad_field' && ADDWIN_BREAK === 'nofield') continue;
    for (const row of made[t]) {
      const node = t === 'ad_menu' && row.issummary === 'Y';
      const table = node ? null : t === 'ad_table' ? row.tablename : t === 'ad_column' ? colTbl[row.ad_column_id] : t === 'ad_tab' ? tabTbl[row.ad_tab_id] : t === 'ad_field' ? tabTable(row.ad_tab_id) : winTbl[row.ad_window_id] || nameOfTable((O.rows('SELECT ad_table_id AS t FROM ad_table WHERE ad_window_id=? ORDER BY ad_table_id', [row.ad_window_id])[0] || {}).t);
      const key = t === 'ad_column' ? row.columnname : t === 'ad_field' ? (colName[row.ad_column_id] || (O.rows('SELECT columnname AS n FROM ad_column WHERE ad_column_id=?', [row.ad_column_id])[0] || {}).n) : node ? 'summary/' + row.name : table;
      const f = await dress(t, row, node ? opt.bundleScope : sc(table), key);
      if (node && !bare && opt.nodeDescription) f.description = opt.nodeDescription;
      if (t === 'ad_field' && GRID_BREAK === 'nogrid') { delete f.isdisplayedgrid; delete f.seqnogrid; }
      if (!bare && t === 'ad_column' && refAt[table + '/' + row.columnname] != null) f.ad_reference_value_id = { __opRef: refAt[table + '/' + row.columnname] };
      ops.push({ op_type: 'CRUD_CREATE', table: t, idCol: t + '_id', fields: f });
    }
  }
  for (const row of made.ad_treenodemm) ops.push({ op_type: 'CRUD_CREATE', table: 'ad_treenodemm', fields: await dress('ad_treenodemm', row, opt.bundleScope, 'node/' + row.node_id) });
  ups.forEach(u => ops.push({ op_type: 'CRUD_UPDATE', table: u.t, idCol: u.t + '_id', id: u.id, changes: { isactive: { old: u.old, new: u.neu } } }));
  if (!bare) for (const r of made.ad_window_access) ops.push({ op_type: 'CRUD_CREATE', table: 'ad_window_access', fields: await dress('ad_window_access', r, sc(winTbl[r.ad_window_id]), 'role/' + r.ad_role_id) });
  const logFile = process.env.BIM_OBJECT_OPLOG, size0 = EXEC_BREAK === 'onegroup' && logFile && fs.existsSync(logFile) ? fs.statSync(logFile).size : 0;
  const res = persistGroup(O, ops), tables = ensureTables(O);
  if (EXEC_BREAK === 'onegroup' && logFile) fs.truncateSync(logFile, size0);   // falsifier: the model's group is applied to this process only, not kept
  return { res, counts, made, tables };
}
// ── the dictionary, read as rows ──
function kindRef(O, kind) {   // any AD table: its key and its number column (DocumentNo, else Name, else Value: the window's Find)
  const t = O.rows("SELECT ad_table_id, name, tablename FROM ad_table WHERE isactive='Y' AND (lower(name)=lower(?) OR lower(tablename)=lower(?)) ORDER BY ad_table_id", [kind, kind])[0];
  if (!t) refuse('unknown kind "' + kind + '"' );
  const cols = O.rows("SELECT columnname, iskey FROM ad_column WHERE ad_table_id=? AND isactive='Y'", [t.ad_table_id]);
  const has = (c) => cols.some(x => x.columnname.toLowerCase() === c);
  const key = cols.filter(x => x.iskey === 'Y')[0];
  if (!key) refuse('kind ' + t.name + ' has no key column in the dictionary');
  const numCol = ['documentno', 'name', 'value'].filter(has)[0] || null;
  return { id: t.ad_table_id, name: t.name, table: t.tablename.toLowerCase(), key: key.columnname.toLowerCase(), numCol, has };
}
function docKind(O, kind) {   // a document = an AD table with a DocAction column
  const K = kindRef(O, kind);
  if (!K.has('docaction')) refuse('kind ' + K.name + ' is not a document (its table has no DocAction column)');
  return K;
}
// THE resolver (NEURO §R.V.1): "the record a line means". Every verb that takes --id or --number comes through here; find lists the same rows.
function byNumber(O, K, number, and) {
  if (!K.numCol) refuse('kind ' + K.name + ' has no DocumentNo, Name or Value column to find by; name the record with --id');
  const by = (c) => O.rows('SELECT * FROM ' + K.table + ' WHERE ' + c + '=?' + (and || '') + ' ORDER BY ' + K.key, [String(number)]);
  let rs = by(K.numCol);
  // the window's Find takes any identifier: what the first column (DocumentNo, else Name, else Value) does not hold, a later one may (Project "Hospital" is its Value, "BIM: Hospital" its Name) — CLI_ERP_IVR §29.1 `cd <kind> <number|name>`
  if (!rs.length && process.env.RECORD_BREAK !== 'oneidentifier') ['documentno', 'name', 'value'].filter(c => c !== K.numCol && K.has(c)).some(c => { rs = by(c); return rs.length > 0; });
  return rs;
}
function recordOf(O, K, a, R) {   // R (a role, roleOf): the record is looked for among the role's rows only, so one outside them answers as one that does not exist
  if (a.id == null && a.number == null) refuse('a record is named by --id or --number');
  const rw = R ? R.where(false) : '', and = rw ? ' AND ' + rw : '';
  let r;
  if (a.id != null) {
    r = O.rows('SELECT * FROM ' + K.table + ' WHERE ' + K.key + '=?' + and, [/^-?\d+$/.test(String(a.id)) ? Number(a.id) : a.id])[0];
    if (r && a.number != null && K.numCol && String(r[K.numCol]) !== String(a.number)) refuse(K.key + ' ' + a.id + ' is ' + K.name + ' ' + r[K.numCol] + ', not number ' + a.number + ': the line names two different records');
  } else {
    const rs = byNumber(O, K, a.number, and);
    if (rs.length > 1 && BREAK !== 'firstmatch') refuse(rs.length + ' ' + K.name + ' records carry number ' + a.number + ' (ids ' + rs.map(x => x[K.key]).join(', ') + '); name one with id=<id>');
    r = rs[0];
    if (r && BREAK === 'neighbour') r = O.rows('SELECT * FROM ' + K.table + ' WHERE ' + K.key + '<? ORDER BY ' + K.key + ' DESC LIMIT 1', [r[K.key]])[0] || O.rows('SELECT * FROM ' + K.table + ' WHERE ' + K.key + '>? ORDER BY ' + K.key + ' LIMIT 1', [r[K.key]])[0] || r;   // falsifier: the number resolves to a neighbouring record (the one before; the newest record has none after it, which made the first form of this falsifier blind to N1/N2)
  }
  if (!r) refuse('no ' + K.name + ' with ' + (a.id != null ? K.key + ' ' + a.id : 'number ' + a.number));
  return r;
}
const brief = (K, r) => ({ kind: K.name, id: r[K.key], number: K.numCol ? r[K.numCol] : null, docStatus: r.docstatus, docAction: r.docaction == null ? null : r.docaction, doctypeId: r.c_doctype_id == null ? null : r.c_doctype_id, doctypeTargetId: r.c_doctypetarget_id == null ? null : r.c_doctypetarget_id, org: r.ad_org_id });

// ── find ──
function find(O, a) {
  if (!a.kind) refuse('--kind is required');
  const K = docKind(O, a.kind);
  if (a.number == null) refuse('--number is required');
  const rs = byNumber(O, K, a.number);
  say('find kind=' + K.name + ' by=' + K.numCol + ' number=' + a.number + ' matches=' + rs.length);
  if (!rs.length) refuse('no ' + K.name + ' with ' + K.numCol + ' ' + a.number);
  return { kind: K.name, by: K.numCol, matches: rs.map(r => brief(K, r)) };
}
// ── search (bim-compiler prompts/CLI_ERP_IVR.md §41 H2): legacy's Document Search, `/text` in the Global Search box (GlobalSearch.java:216-218) = AbstractDocumentSearch.openDocumentsByDocumentNo
//    (:68-123) + getID (:130-278), line for line over the dictionary's AD_SearchDefinition (ad_search_overlay.js). A window "opens" = its hits are answered. Nothing is changed. ──
function search(O, a) {
  const text0 = a.text == null ? '' : String(a.text);
  if (!O.rows("SELECT 1 AS x FROM sqlite_master WHERE type='table' AND name='ad_searchdefinition'").length) refuse('this dictionary has no AD_SearchDefinition table, so there is nothing to search with');
  const words = text0.trim().replace(/  /g, ' ').split(' ').filter(w => w !== ''), codes = [], rest = [];   // :77 split on spaces; :86-96 leading transaction codes, then the search text
  let codeSearch = true;
  const isCode = (w) => O.rows("SELECT 1 AS x FROM ad_searchdefinition WHERE upper(transactioncode)=? AND isactive='Y'", [w.toUpperCase()]).length > 0;   // MSearchDefinition.isValidTransactionCode :133-150
  words.forEach(w => { if (codeSearch && isCode(w)) codes.push(w); else { codeSearch = false; rest.push(w); } });
  const str = rest.join(' ');
  if (!str.trim()) refuse('nothing to search: give the text after # (a document number, or a code and the text, e.g. O 80000)');   // the window would open on a new record (:227-230); the shell has no empty window to open
  const login = loginOf(O, a.role), client = (process.env.ERP_BREAK || '') === 'noclient' ? null : login.client;   // @#AD_Client_ID@ = the login's client (§31 loginOf); noclient: W-RED1-PREFIX P2 falsifier
  const rc = a.role != null ? OC.roleCtx(O, { role: a.role }) : null, mayOpen = (w) => !rc || rc.gateWindow(Number(w)).allowed;   // role.getWindowAccess :206, :229; no role = the door's standing login, no window gate (as its other reads)
  const defs = codes.length ? [].concat.apply([], codes.map(c => O.rows("SELECT * FROM ad_searchdefinition WHERE isactive='Y' AND upper(transactioncode)=? ORDER BY ad_searchdefinition_id", [c.toUpperCase()])))
    : O.rows("SELECT * FROM ad_searchdefinition WHERE isactive='Y' AND isdefault='Y' ORDER BY ad_searchdefinition_id");   // getForCode :94-111 (one per code, :106-111; no code = IsDefault)
  const like = (s) => s.endsWith('%') ? s : s + '%', intOf = (s) => Number(String(s).replace(/\D/g, ''));
  const hits = [], searched = [], blocked = [];
  defs.forEach(d => {
    const T = O.rows('SELECT tablename, name FROM ad_table WHERE ad_table_id=?', [d.ad_table_id])[0]; if (!T) return;
    const tn = T.tablename, isInt = d.datatype === 'I', val = isInt ? intOf(str) : like(str); searched.push(d.name);
    let sqlSO, sqlPO = null, nParams = 1;
    if (d.searchtype === 'T') {   // :147-181 a table and a column
      const col = (O.rows('SELECT columnname FROM ad_column WHERE ad_column_id=?', [d.ad_column_id])[0] || {}).columnname; if (!col) return;
      sqlSO = 'SELECT ' + tn + '_ID AS id FROM ' + tn + ' ' + (isInt ? 'WHERE ' + col + '=?' : 'WHERE UPPER(' + col + ') LIKE UPPER(?)') + (client != null ? ' AND AD_Client_ID=' + Number(client) : '');
      // the sales/purchase split :158-167: IsSOTrx, the payment table's IsReceipt; read here from the table's own columns (DocumentSearchController.doSearch :681-686 asks columnExistsInDictionary("IsSOTrx")
      //   first), so no table is named (AD-LAYER LAW). A table with neither is not split (the newer controller's arm; the older one would fail on the missing column).
      const TK = kindRef(O, tn), trx = TK.has('issotrx') ? 'IsSOTrx' : TK.has('isreceipt') ? 'IsReceipt' : null;
      if (Number(d.po_window_id || 0) !== 0 && trx) { sqlPO = sqlSO + ' AND ' + trx + "='N'"; sqlSO += ' AND ' + trx + "='Y'"; }
    } else if (d.searchtype === 'Q') {   // :182-198 the definition's own query, every ? bound to the text; @#AD_Client_ID@ is the login's (Env.parseContext)
      sqlSO = String(d.query || '').replace(/@#AD_Client_ID@/gi, client != null ? String(Number(client)) : 'AD_Client_ID'); nParams = (sqlSO.match(/\?/g) || []).length;
      if (/@[^@]+@/.test(sqlSO)) refuse('the search definition "' + d.name + '" names a context value the door has no login for: ' + /@[^@]+@/.exec(sqlSO)[0]);
    } else return;
    const run = (sql) => { const seen = {}; return O.rows(sql, Array(nParams).fill(val)).map(r => Number(r.id != null ? r.id : r[Object.keys(r)[0]])).filter(id => !seen[id] && (seen[id] = 1)); };   // IN (...) of openWindow :282-301: one record once
    const K = kindRef(O, tn), recs = (ids) => ids.map(id => { const r = O.rows('SELECT ' + K.key + ' AS id' + (K.numCol ? ', ' + K.numCol + ' AS n' : '') + ' FROM ' + K.table + ' WHERE ' + K.key + '=?', [id])[0] || { id }; return { id: Number(r.id), number: r.n != null ? String(r.n) : null }; });
    const win = (w) => ({ id: Number(w), name: (O.rows('SELECT name FROM ad_window WHERE ad_window_id=?', [Number(w)])[0] || {}).name || null });
    const add = (w, ids) => { if (!ids.length) return; if (!mayOpen(w)) { blocked.push(win(w).name || String(w)); say('search window=' + w + ' role=' + a.role + ' not allowed (AD_Window_Access): ' + ids.length + ' hit(s) not shown'); return; } hits.push({ definition: d.name, code: d.transactioncode || null, window: win(w), kind: K.name, table: tn, records: recs(ids) }); };
    add(d.ad_window_id, run(sqlSO)); if (sqlPO) add(d.po_window_id, run(sqlPO));
  });
  const count = hits.reduce((n, h) => n + h.records.length, 0);
  say('search text=' + JSON.stringify(text0) + ' codes=[' + codes + '] search=' + JSON.stringify(str) + ' client=' + client + ' role=' + (a.role == null ? '-' : a.role) + ' definitions=[' + searched + '] hits=' + hits.map(h => h.window.id + ':' + h.records.length).join(',') + ' count=' + count);
  if (!count && blocked.length) refuse('no document found for "' + str + '" that role ' + a.role + ' may open: its windows ' + blocked.join(', ') + ' are not granted to it (AD_Window_Access)');
  if (!count) refuse('no document found for "' + str + '" (' + (searched.length ? searched.join(', ') : 'no search definition') + (codes.length ? '' : '; a code picks another: ' + O.rows("SELECT transactioncode AS c, name FROM ad_searchdefinition WHERE isactive='Y' AND transactioncode IS NOT NULL ORDER BY transactioncode").map(r => r.c + ' ' + r.name).join(', ')) + ')');
  return { text: text0, codes, search: str, client, hits, count };
}
// ── actions ──
function actionsOf(O, K, r, a) {
  const DA = require(path.join(ROOT, 'erp', 'doc_actions.js'));
  const roleId = (BREAK === 'norole' || a.role == null) ? null : Number(a.role);
  if (a.role != null && !O.rows('SELECT 1 AS x FROM ad_role WHERE ad_role_id=?', [Number(a.role)]).length) refuse('unknown role ' + a.role);
  const res = DA.legal(O.b3, K.id, r, { roleId, clientId: r.ad_client_id });
  return res;
}
function actions(O, a) {
  if (!a.kind) refuse('--kind is required');
  const K = docKind(O, a.kind), r = recordOf(O, K, a), res = actionsOf(O, K, r, a);
  if (!res.walked) refuse(res.why);
  say('actions kind=' + K.name + ' id=' + r[K.key] + ' status=' + res.status + ' legal=[' + res.legal + '] offered=[' + res.offered + ']' + (res.role != null ? ' role=' + res.role + ' doctype=' + res.accessDoctypeId : ''));
  const out = { document: brief(K, r), docStatus: res.status, actions: res.offered, legal: res.legal, period: res.period };
  if (res.role != null) out.role = { id: res.role, doctypeId: res.accessDoctypeId, removed: res.legal.filter(x => res.offered.indexOf(x) < 0) };
  if (BREAK === 'actor' && process.env.ERP_ACTOR === 'ai') out.actions = out.actions.slice().reverse();   // the falsifier: an adapter that answers differently per actor
  return out;
}
// ── persisting an engine group: ids allocated, __opRef resolved, so a logged op is self-contained (replayed by object_cli's applyOp) ──
function resolveOne(O, op, ids, i, cols) {
  const colsOf = (t) => cols[t] || (cols[t] = O.rows('PRAGMA table_info(' + t + ')').map(c => c.name.toLowerCase()));
  const o = JSON.parse(JSON.stringify(op, (k, v) => v instanceof Uint8Array ? undefined : v)), t = o.table, idc = o.idCol || t + '_id', phys = colsOf(t).indexOf(idc) >= 0;
  const ref = (v) => (v && typeof v === 'object' && v.__opRef !== undefined) ? ids[v.__opRef] : v;
  // a VIRTUAL column (AD_Column.ColumnSQL, e.g. the BIM Document plugin's computed Phase/Task columns) is never written: legacy POInfo.isVirtualColumn leaves it out of
  //   saveNew/saveUpdate. Found by the Fast Script ERP film rc2 once the door started the core plugins (CLI_ERP_IVR §29.6 P3a): mis.new on Project Phase failed "no column bim_deliverables".
  if (process.env.VIRTUAL_BREAK !== 'keep') {
    const vk = '__virt_' + t, virt = cols[vk] || (cols[vk] = O.rows("SELECT lower(c.columnname) AS c FROM ad_column c JOIN ad_table x ON x.ad_table_id=c.ad_table_id WHERE lower(x.tablename)=lower(?) AND c.columnsql IS NOT NULL AND c.columnsql<>''", [t]).map(r => r.c).filter(c => colsOf(t).indexOf(c) < 0));
    if (virt.length) { if (o.fields) virt.forEach(c => { delete o.fields[c]; }); if (o.changes) virt.forEach(c => { delete o.changes[c]; }); }
  }
  if (o.op_type === 'CRUD_CREATE') {
    Object.keys(o.fields).forEach(k => { o.fields[k] = ref(o.fields[k]); });
    if (phys) { if (o.fields[idc] == null) { const m = O.rows('SELECT max(' + idc + ') AS m FROM ' + t)[0]; o.fields[idc] = Math.max(1, Number(m && m.m || 0) + 1); } ids[i] = o.fields[idc]; o.idCol = idc; o.keyKept = true; }   // keyKept: the page's fold keeps this key, not -opId (bim-compiler prompts/CLI_ERP_IVR.md §49)
    else { o.idCol = colsOf(t).filter(c => /_uu$/.test(c) && o.fields[c] != null)[0] || Object.keys(o.fields)[0]; ids[i] = o.fields[o.idCol]; o.keyless = true; }
    // the host's stamp on a new row (bim-compiler prompts/CLI_ERP_IVR.md §20): PO.setStandardDefaults (PO.java L1973-2001) and the UU (L3545-3556). The model layer leaves them to the host commit
    // (model_layer.js L389); the page's host does it at its fold (crud_core.js L452-470); this is the door's. Written INTO the op, so a replay reads these values and never makes new ones.
    if (process.env.STAMP_BREAK !== 'off') {
      const tc = colsOf(t), f = o.fields, empty = (c) => tc.indexOf(c) >= 0 && (f[c] == null || f[c] === ''), now = O.stampNow || (O.stampNow = stamp()), who = O.actor == null ? 101 : O.actor;
      if (empty('created')) f.created = now; if (empty('updated')) f.updated = now;
      if (empty('createdby')) f.createdby = who; if (empty('updatedby')) f.updatedby = who;
      if (empty(t + '_uu')) f[t + '_uu'] = require('crypto').randomUUID();
    }   // a table with no single _ID key (composite or UU key): created whole, never addressed by an update here
  } else if (o.op_type === 'CRUD_UPDATE' || o.op_type === 'CRUD_DELETE') {
    o.id = ref(o.id);
    if (o.changes) Object.keys(o.changes).forEach(k => { if (o.changes[k]) o.changes[k].new = ref(o.changes[k].new); });   // a changed column may point at a row created earlier in the same group
    if (!phys) throw new Error('an ' + o.op_type + ' on ' + t + ' cannot be addressed: the table has no ' + idc + ' column (composite or UU key); not guessed');
  }
  return o;
}
function persistGroup(O, ops) {   // each op is resolved against the rows the earlier ones already wrote (ids are allocated as the host would, one after another)
  const res = [], ids = [], cols = {};
  O.db.run('SAVEPOINT erp_group');   // all-or-none, like the engine's own group: a failing op leaves neither the memory db nor the op-log changed
  let at = null;
  try { ops.forEach((op, i) => { at = op; const o = resolveOne(O, op, ids, i, cols); OC.applyOp(O.db, O.rows, o); res.push(o); }); O.db.run('RELEASE erp_group'); }
  catch (e) { if (at) e = new Error(String(e && e.message || e) + ' [op ' + at.op_type + ' on ' + at.table + ']'); O.db.run('ROLLBACK TO erp_group'); O.db.run('RELEASE erp_group'); throw e; }
  fs.mkdirSync(path.dirname(O.opfile), { recursive: true });
  res.forEach(o => { o.t = o.t || new Date().toISOString(); if (O.defer) O.defer.push(o); else { LS.append(O.opfile, [o]); O.ops.push(o); } });   // O.defer: a line that is one transaction (§12.15) keeps its groups until it commits
  return res;
}
// ── complete | void | close | reverse | prepare: ONE function; the subcommand only picks the DocumentEngine action code (DocumentEngine.java ACTION_Complete CO, ACTION_Void VO, ACTION_Close CL, ACTION_Reverse_Correct RC) ──
const ACT = { complete: 'CO', void: 'VO', close: 'CL', reverse: 'RC', prepare: 'PR', reactivate: 'RE' };   // prepare: DocumentEngine ACTION_Prepare (bim-compiler prompts/CLI_ERP_IVR.md §33); reactivate: ACTION_ReActivate (§44)
const sum = (ops) => { const m = {}; ops.forEach(o => { const k = o.op_type.replace('CRUD_', '').toLowerCase() + ':' + o.table; m[k] = (m[k] || 0) + 1; }); return m; };
function relatedDocs(O, K, id) {   // other document tables whose rows point at this one by its key column (from the dictionary)
  return O.rows("SELECT t.tablename AS tn, t.name AS nm FROM ad_table t WHERE t.isactive='Y' AND t.isview<>'Y' AND lower(t.tablename)<>? " +
    "AND EXISTS (SELECT 1 FROM ad_column c WHERE c.ad_table_id=t.ad_table_id AND lower(c.columnname)='docaction') " +
    "AND EXISTS (SELECT 1 FROM ad_column c WHERE c.ad_table_id=t.ad_table_id AND lower(c.columnname)=?) ORDER BY t.ad_table_id", [K.table, K.key]).map(t => {
    let rs = []; try { rs = O.rows('SELECT * FROM ' + t.tn + ' WHERE ' + K.key + '=?', [id]); } catch (e) { rs = []; }
    return rs.length ? { kind: t.nm, table: t.tn.toLowerCase(), rows: rs.map(r => { const k2 = O.rows("SELECT columnname FROM ad_column c JOIN ad_table x ON x.ad_table_id=c.ad_table_id WHERE lower(x.tablename)=? AND c.iskey='Y'", [t.tn.toLowerCase()])[0]; return { id: k2 ? r[k2.columnname.toLowerCase()] : null, docStatus: r.docstatus }; }) } : null;
  }).filter(Boolean);
}
function factsOf(O, K, id) {
  if (!O.rows("SELECT 1 AS x FROM sqlite_master WHERE type='table' AND lower(name)='fact_acct'").length) return null;
  return O.rows('SELECT c_acctschema_id AS s, account_id AS acct, amtacctdr AS dr, amtacctcr AS cr FROM fact_acct WHERE ad_table_id=? AND record_id=? ORDER BY fact_acct_id', [K.id, id]);
}
function act(O, a, code) {
  if (BREAK === 'wrongcode' && (code === 'CL' || code === 'RC')) code = 'VO';
  if (!a.kind) refuse('--kind is required');
  const aname = (O.rows('SELECT name FROM ad_ref_list WHERE ad_reference_id=135 AND value=?', [code])[0] || { name: code }).name;
  const K = docKind(O, a.kind), r = recordOf(O, K, a), id = r[K.key], before = r.docstatus;
  if (!O.ML.docActionFor(K.table, (s, p) => O.rows(s, p))) refuseGap(aname + ' was not done: ' + K.name + ' has the document columns but no document class yet, so nothing says what ' + aname + ' does on it (DocStatus stays ' + before + ')', 'no-doc-class');
  if (a.role != null && BREAK !== 'norole') {   // the UI never offers what the role's Document Action Access withholds (WDocActionPanel.java:185-205); the twin refuses it at the same place
    const res = actionsOf(O, K, r, a);
    if (!res.walked) refuse(res.why);
    if (res.offered.indexOf(code) < 0) refuse(aname + ' is not offered to role ' + a.role + ' for this ' + K.name + ' (status ' + res.status + '; offered: ' + (res.offered.join(', ') || 'nothing') + ')');
  }
  const ML = O.ML, env = { db: O.dbId, client: r.ad_client_id, org: r.ad_org_id, date: today() + ' 00:00:00', now: stamp(), uuid: () => require('crypto').randomUUID() };
  const log = console.log; console.log = () => {};
  let run; try { run = ML.run((s, p) => O.rows(s, p), env, { table: K.table, timing: 'DOCACTION', id, action: code }); } finally { console.log = log; }
  const lines = (run.log || []).filter(l => /§MODEL/.test(l)).map(l => String(l).slice(0, 160));
  say('act=' + code + ' kind=' + K.name + ' id=' + id + ' ' + before + ' -> ' + (run.status || '?') + ' ok=' + run.ok + (run.msg ? ' msg=' + JSON.stringify(String(run.msg).slice(0, 120)) : '') + ' ops=' + (run.ops || []).length);
  if (!run.ok) refuse(aname + ' was not done: ' + (run.msg || ('status ' + run.status)) + ' (DocStatus stays ' + before + ')');
  const ops = persistGroup(O, run.ops), after = O.rows('SELECT * FROM ' + K.table + ' WHERE ' + K.key + '=?', [id])[0], rel = relatedDocs(O, K, id), facts = factsOf(O, K, id);
  say('act-done ' + code + ' id=' + id + ' docStatus=' + after.docstatus + ' related=' + rel.map(x => x.kind + ':' + x.rows.length).join(',') + ' facts=' + (facts == null ? 'no-fact-table' : facts.length));
  const offeredNow = actionsOf(O, K, after, {}).offered, stName = (O.rows('SELECT name FROM ad_ref_list WHERE ad_reference_id=131 AND value=?', [after.docstatus])[0] || { name: after.docstatus }).name;
  const relLine = rel.map(x => { const c = {}; x.rows.forEach(rw => { c[rw.docStatus] = (c[rw.docStatus] || 0) + 1; }); return x.kind + ' ' + x.rows.length + ' (' + Object.keys(c).map(k2 => k2 + ' ' + c[k2]).join(', ') + ')'; }).join(' · ');
  const summary = BREAK === 'nosummary' ? undefined : aname + ': done · ' + K.name + ' ' + (K.numCol && after[K.numCol] != null ? after[K.numCol] : id) + ' ' + before + ' → ' + after.docstatus + ' (' + stName + ')' + (after.grandtotal != null ? ' · grand total ' + after.grandtotal : '') +   // §46 A1: what a person reads first (nosummary: W-RED1-ACT falsifier, must FAIL A1)
    (relLine ? '\n  related: ' + relLine : '') + '\n' + ops.length + ' change(s) kept · it may do: ' + (offeredNow.join(', ') || 'nothing');
  return { summary, document: brief(K, after), before: { docStatus: before }, after: { docStatus: after.docstatus, docAction: after.docaction, processed: after.processed, grandTotal: after.grandtotal == null ? null : after.grandtotal }, ops: ops.map(o => ({ op_type: o.op_type, table: o.table, id: o.op_type === 'CRUD_CREATE' ? (o.fields && o.fields[o.idCol]) : o.id })), opSummary: sum(ops), related: rel, facts: facts == null ? 'no-fact-table' : facts, engine: lines, actions: offeredNow };
}

const complete = (O, a) => act(O, a, ACT.complete);
// the generic object layer over ERP tables = object_cli's own describe/read run over the ERP's booted handle (no per-table code; the same AD rows)
function describe(O, a) { if (!a.kind) refuse('--kind is required'); return OC.describe(O, { kind: a.kind, uu: a.id, role: a.role }); }
// ask --question Q [--lang L] [--role R] [--user U]: the help question box at the terminal (bim-compiler prompts/VOCAB_MESSAGE_CATALOG.md §13, witness W-ERP-ASK). The SAME index the page's How To box
//   builds (erp/help_search.js indexFrom) over this dictionary and the help pack of the chosen language (lang_rule.js: --lang, the stated user's preference, LANG, client 0). Reads only.
//   --role: only the windows that role may open (AD_Window_Access), and its client for the language; without it every active window.
//   The processes and reports are the P/R leaves of that role's menu (roleMenu, the tree erp.menu walks; the page's menu().processes): CLI_ERP_IVR §60.
function ask(O, a) {
  if (!a.question || !String(a.question).trim()) refuse('--question is required');
  const E = path.join(ROOT, 'erp'), LR = require('./lang_rule.js'), HS = require(path.join(E, 'help_search.js'));
  const roleId = a.role != null ? Number(a.role) : null;
  if (roleId != null && !O.rows('SELECT 1 AS x FROM ad_role WHERE ad_role_id=?', [roleId]).length) refuse('unknown role ' + a.role);
  const client = roleId != null ? (O.rows('SELECT ad_client_id AS c FROM ad_role WHERE ad_role_id=?', [roleId])[0] || {}).c : null;
  const L = LR.chosen((sql) => O.rows(sql), { lang: BREAK === 'nolang' ? null : a.lang, user: a.user != null ? a.user : process.env.BIM_DOOR_USER, client, env: BREAK === 'nolang' ? {} : process.env });
  const packOf = (lang) => { const f = path.join(E, 'i18n', 'help', lang, 'help.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
  const en = packOf('en_US'); if (!en) refuse('the help pack erp/i18n/help/en_US/help.json is missing');
  const pk = L.lang === 'en_US' ? null : packOf(L.lang);
  const log = console.log; console.log = () => {}; let fsm; try { fsm = require(path.join(E, 'ad_docfsm.js')); } finally { console.log = log; }
  const ids = (roleId != null ? O.rows("SELECT DISTINCT a.ad_window_id AS w FROM ad_window_access a JOIN ad_window w ON w.ad_window_id=a.ad_window_id WHERE a.ad_role_id=? AND a.isactive='Y' AND w.isactive='Y'", [roleId])
    : O.rows("SELECT ad_window_id AS w FROM ad_window WHERE isactive='Y'")).map((r) => Number(r.w));
  // the processes and reports of the role's menu: the P/R leaves of the same tree erp.menu walks, as the page's menu().processes (idempiere.html:1677, :3144; CLI_ERP_IVR §60)
  const pset = new Set(); (function leaves(ns) { (ns || []).forEach((n) => { if (n.children && n.children.length) leaves(n.children); else if ((n.action === 'P' || n.action === 'R') && n.processId != null) pset.add(Number(n.processId)); }); })(roleMenu(O, roleId).tree);
  const pids = [...pset];
  const idx = HS.indexFrom({ q: (sql) => O.rows(sql), en, pack: pk, fsm, windowIds: ids, processIds: pids, client: client || 0 }), c = idx.ask(String(a.question));
  const text = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  say('ASK lang=' + L.lang + ' by=' + L.by + ' pack=' + (pk ? L.lang : 'en_US') + ' howto=' + (idx.localHowto ? L.lang : 'en_US') + ' windows=' + ids.length + ' window=' + (c.window ? c.window.id : 'none') + ' processes=' + pids.length + ' process=' + (c.process ? c.process.id : 'none') + ' action=' + (c.action ? c.action.code : 'none') + ' matched=' + JSON.stringify(c.matched));
  // the card as lines for a person (red1 prints an answer's summary): the labels the page uses (erp/i18n/chrome.json help.*), resolved as ErpI18n.t resolves them in the page:
  //   the dictionary's element name for that language (ref el:<id>, erp/i18n/<lang>.json AD_Element_Trl) when there is one, else the labelled machine entry, else English
  const cat = (() => { try { return JSON.parse(fs.readFileSync(path.join(E, 'i18n', 'chrome.json'), 'utf8')).keys || {}; } catch (e) { return {}; } })();
  const ui = L.lang === 'en_US' ? null : (() => { try { return JSON.parse(fs.readFileSync(path.join(E, 'i18n', L.lang + '.json'), 'utf8')); } catch (e) { return null; } })();
  const T = (key, en, args) => { const k = cat[key]; let v = null;
    if (k && L.lang !== 'en_US') { const m = /^el:(\d+)$/.exec(k.ref || ''); const el = m && ui && ui.AD_Element_Trl && ui.AD_Element_Trl[m[1]]; v = (el && el[0]) || (k.machine && k.machine[L.lang]) || null; }
    v = v || (k && k.en) || en; return args ? v.replace(/\{(\d)\}/g, (x, i) => (args[i] != null ? args[i] : '')) : v; };
  const lines = [];
  if (c.window) lines.push(T('help.window', 'Window') + ': ' + c.window.name);
  if (c.process) lines.push((c.process.report ? T('help.report', 'Report') : T('help.process', 'Process')) + ': ' + c.process.name);   // the page's row, in the page's place (idempiere.html:3235)
  if (c.action) { lines.push(T('help.action', 'Action') + ': ' + c.action.name + ' — ' + (c.action.description || '')); lines.push('  ' + T('help.allowed', 'Allowed when the document is') + ': ' + c.action.allowedFrom.join(', '));
    if (c.action.alternatives.length) lines.push('  ' + T('help.also', 'Also') + ': ' + c.action.alternatives.map((x) => x.name).join(', ')); }
  if (c.cli) lines.push('CLI: ' + (c.cli.line || T('help.cliNote', '{0} is offered for {1}, not for {2}', [c.cli.verb, c.cli.offeredFor || '-', c.cli.kind || '-'])));
  if (c.guide) lines.push(T('help.guide', 'Guide') + ': ' + c.guide.title + ' ' + c.guide.url);
  if (c.howto) { lines.push(''); if (c.howto.english) lines.push(T('help.english', '(English)')); lines.push(text(c.howto.html)); if (c.howto.translated) lines.push('(' + T('help.translated', 'Translated by the build session, not reviewed by a native speaker') + ')'); }   // §19.16 C4: per row, the language lacks this one
  if (!c.window && !c.action && !c.howto && !c.process) lines.push(T('help.none', 'No match in the dictionary or the how-to rows.'));
  return { question: c.question, lang: L.lang, langBy: L.by, howtoLang: idx.localHowto ? L.lang : 'en_US', window: c.window, process: c.process || null, processes: pids.length, action: c.action, cli: c.cli, guide: c.guide,
    howto: c.howto ? { name: c.howto.name, window: c.howto.ad_window_id, text: text(c.howto.html), translated: c.howto.translated || null } : null, matched: c.matched, summary: lines.join('\n') };
}
function read(O, a) {   // by --id: unchanged. By --number: the resolver names the record, then the same read by its key
  if (!a.kind) refuse('--kind is required');
  if (a.number == null) { if (a.id == null) refuse('a record is named by --id or --number'); return OC.read(O, { kind: a.kind, uu: a.id, role: a.role }); }
  const K = kindRef(O, a.kind), r = recordOf(O, K, a, roleOf(O, K, a));
  say('read-by-number kind=' + K.name + ' by=' + K.numCol + ' number=' + a.number + ' -> ' + K.key + '=' + r[K.key]);
  return OC.read(O, { kind: a.kind, uu: String(r[K.key]), role: a.role });
}
// ── the role on a write (bim-compiler prompts/CLI_ERP_IVR.md §17 rules 1, 6, 7). The rules are erp/ad_access.js (the MRole port), reached through object_cli's roleFor; null = no --role = nothing judged.
function roleOf(O, K, a) {
  if (a.role == null) return null;
  const t = OC.kindOf(O.rows, K.table), cols = OC.columnsOf(O.rows, t), R = OC.roleFor(O, t, cols, a);
  R.K = K; R.colOf = (n) => cols.filter(c => c.columnname.toLowerCase() === String(n).toLowerCase())[0];
  return R;
}
const who = (R) => 'role ' + R.info.id + ' (' + R.info.name + ')';
function roleMayWrite(R, K, what) {   // GridWindowVO.create L277-278: a read-only window grant makes every tab read-only
  if (R && !R.window.readWrite) refuse(K.name + ' is not ' + what + ': ' + who(R) + ' opens the window ' + R.window.name + ' read-only (AD_Window_Access.IsReadWrite=N); nothing was written');
}
function roleMayUpdate(R, K, client, org, id, what) {   // MRole.canUpdate L2335-2392 (user level, client, organisation, table); with a record id also isRecordAccess(rw), as GridField.isEditable L522 asks for an edit (GridTable.dataSave L1622 and dataDelete L2199 pass Record_ID 0)
  if (!R) return;
  const cu = R.rc.canUpdate(Number(client), Number(org), K.id, R.level);
  if (!cu.allowed) refuse(K.name + ' is not ' + what + ': ' + who(R) + ' may not update a record of client ' + client + ', organisation ' + org + ' (MRole.canUpdate: ' + cu.reason + '); nothing was written');
  if (id != null && !R.rc.isRecordAccess(K.id, Number(id), false)) refuse(K.name + ' is not ' + what + ': ' + who(R) + ' holds this record read-only (AD_Record_Access); nothing was written');
}
function roleMayWriteColumn(R, K, name) {   // GridField.isEditable L525: isColumnAccess(table, column, ro=false)
  if (!R) return; const c = R.colOf(name); if (!c) return;
  if (!R.canRead(c)) refuse(who(R) + ' may not read ' + c.columnname + ' of ' + K.name + ' (AD_Column_Access); nothing was written');
  if (!R.canWrite(c)) refuse(c.columnname + ' cannot be edited here: ' + who(R) + ' holds it read-only (AD_Column_Access); nothing was written');
}

// ── new (NEURO §R.V item 2): a record created the way the window creates it. GridTab.dataNew defaults + the callout fan (ad_callout.js, the same engine the window runs), the user's columns set one
//    by one as edits (so the callouts fire as they do on screen), mandatory columns checked, then the model layer's own save (Document No from the sequence). No per-table code. ──
const DEC_ID = /^-?\d+$/, NEW_BREAK = process.env.NEW_BREAK || '';   // W-ERP-NEW falsifiers: nocallouts | nomandatory
function tabFor(O, K, R, a) {   // the table's own tab: the lowest tab level in its window (the window the user would open); under a role, the first such tab in a window the role is granted; window= names another window that shows the kind (§12.7)
  const want = a && a.window != null && String(a.window) !== '' ? String(a.window) : null;
  if (want) {
    const wn = {}; O.rows("SELECT ad_window_id AS id, name FROM ad_window WHERE isactive='Y'").forEach(w => { wn[w.id] = w.name; });
    const all = OC.tabsOf(O.rows, K.id).filter(t => wn[t.win] != null).map(t => Object.assign({ wname: wn[t.win] }, t));   // the one picker's order (CLI_ERP_IVR §18), narrowed to the window named
    const hit = all.filter(t => String(t.win) === want || String(t.wname).toLowerCase() === want.toLowerCase())[0];
    if (!hit) refuse('kind ' + K.name + ' is not shown in a window "' + want + '"; it is shown in: ' + all.map(t => t.wname + ' (' + t.win + ')').filter((x, i, s) => s.indexOf(x) === i).join(', ') + '. Nothing was written');
    if (R && R.K === K && String(R.window.id) !== String(hit.win)) refuse('under role ' + R.info.id + ' the kind ' + K.name + ' opens in the window ' + R.window.name + ', not ' + hit.wname + '; give the role alone or the window alone. Nothing was written');
    return { id: hit.id, win: hit.win };
  }
  if (R && R.K === K) return { id: R.tab, win: R.window.id };
  const t = OC.tabsOf(O.rows, K.id)[0];   // the one picker (CLI_ERP_IVR §18)
  if (!t) refuse('kind ' + K.name + ' has no tab in the dictionary, so there is no window to create it in');
  return t;
}
function alsoIn(O, K, tab) {   // the other windows that show this kind: the hint a refusal carries, so a column of another window's tab is not a dead end
  const ow = O.rows("SELECT DISTINCT w.name AS n, w.ad_window_id AS id FROM ad_tab tb JOIN ad_window w ON w.ad_window_id=tb.ad_window_id WHERE tb.ad_table_id=? AND tb.isactive='Y' AND w.isactive='Y' AND tb.ad_tab_id<>?", [K.id, tab.id]);
  return ow.length ? '; the kind is also shown in the window ' + ow.map(x => x.n + ' (' + x.id + ')').join(', ') + ': add window=<name or id> to work there' : '';
}
function identOf(O, table) {   // the columns a person types to name a record of this table: DocumentNo, else Value, else Name (the lookup's identifier columns)
  const cols = O.rows("SELECT lower(c.columnname) AS c FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)=? AND c.isactive='Y'", [table.toLowerCase()]).map(r => r.c);
  return ['documentno', 'value', 'name'].filter(x => cols.indexOf(x) >= 0);
}
function lookupByName(O, field, text, client) {   // a column that holds a record's id may be given as that record's number or name: resolved as the lookup does; none or several is refused naming them
  const vo = field.vo, table = vo.refTable, key = vo.refKey; if (!table || !key) refuse(vo.ColumnName + ' takes a number, "' + text + '" is not one');
  const idc = identOf(O, table); if (!idc.length) refuse(vo.ColumnName + ' takes the key of a ' + table + ' record; "' + text + '" is not a number');
  const scoped = O.rows("SELECT 1 AS x FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)=? AND lower(c.columnname)='ad_client_id' AND c.isactive='Y'", [table.toLowerCase()]).length > 0;   // a lookup shows the session client's records and the system's (AD_Client_ID 0)
  const rs = O.rows('SELECT ' + key + ' AS k, ' + idc.map(c => c).join(', ') + ' FROM ' + table + ' WHERE (' + idc.map(c => 'lower(' + c + ')=lower(?)').join(' OR ') + ')' + (scoped ? ' AND ad_client_id IN (0, ' + Number(client) + ')' : ''), idc.map(() => String(text)));
  if (!rs.length) refuse('no ' + table + ' record is named "' + text + '" (looked in ' + idc.join(', ') + ')');
  if (rs.length > 1) refuse(rs.length + ' ' + table + ' records are named "' + text + '" (' + key + ' ' + rs.map(r => r.k).join(', ') + '); give the key');
  return rs[0].k;
}
// A List field holds only what its lookup holds (bim-compiler prompts/CLI_ERP_IVR.md §19): the window's dropdown is that lookup (MLookup.containsKeyNoDirect L300-311, ported ONCE as ad_callout RUNTIME.lookupContains);
// the door has no dropdown, so it asks the same function before a value is set. The refusal is PO.set_Value's own text (PO.java L1096).
function listValueCheck(O, A, st, f, v) {
  if (MIS_BREAK === 'nolistcheck' || v === '' || v == null || f.getDisplayType() !== 17 || f.vo.AD_Reference_Value_ID == null) return;
  if (A.RUNTIME.lookupContains(st, f, v)) return;
  const valid = O.rows("SELECT value FROM ad_ref_list WHERE ad_reference_id=? AND isactive='Y' ORDER BY value", [f.vo.AD_Reference_Value_ID]).map(r => r.value);
  refuse(f.vo.ColumnName + ' Invalid value - ' + v + ' - Reference_ID=' + f.vo.AD_Reference_Value_ID + valid.map(x => ' - ' + x).join('') + '; nothing was written');
}
function parseGiven(a) {   // the column=value pairs of a line (--where, repeated): shared by new and update. a.given: the same pairs as an object (the web service)
  const given = {}; if (a.given) { Object.keys(a.given).forEach(k => { given[k.toLowerCase()] = a.given[k] == null ? '' : String(a.given[k]); }); return given; } (Array.isArray(a.where) ? a.where : (a.where ? [a.where] : [])).forEach(w => { const m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(w); if (!m) refuse('a column is column=value, got "' + w + '"'); if (m[1].toLowerCase() in given) refuse('column ' + m[1] + ' given twice'); given[m[1].toLowerCase()] = m[2]; });
  return given;
}
// ── the session a new record is made in (bim-compiler prompts/CLI_ERP_IVR.md §31): legacy's login sets #AD_Client_ID = the role's client, #AD_Org_ID and #M_Warehouse_ID = the ones picked.
//    No role: the door's standing login (client 11, organisation 11, warehouse 103 = the parallel run's). A role: its AD_Role.AD_Client_ID; the organisations Login.getOrgs (Login.java:208-280) offers,
//    by Name, the standing 11 kept when offered (RolePanel.java:688-707: the saved preference, when listed), else the first (:710-712); the warehouse the same way over Login.getWarehouses(org), none = 0.
const CLIENT_BREAK = process.env.CLIENT_BREAK || '';   // W-MIS-CLIENT falsifier: fixed (every record in client 11, the defect)
function loginOf(O, roleId) {
  const STAND = { client: 11, org: 11, wh: 103, orgs: '-' };
  if (roleId == null || CLIENT_BREAK === 'fixed') return STAND;
  const r = O.rows('SELECT ad_client_id AS c, isaccessallorgs AS a, isuseuserorgaccess AS u, ad_tree_org_id AS tree FROM ad_role WHERE ad_role_id=?', [Number(roleId)])[0];
  if (!r) refuse('unknown role ' + roleId);
  const access = r.a === 'Y' ? '' : r.u === 'Y' ? null : " AND o.ad_org_id IN (SELECT ad_org_id FROM ad_role_orgaccess WHERE ad_role_id=" + Number(roleId) + " AND isactive='Y')";
  if (access === null) refuse('role ' + roleId + ' takes its organisations from the user (IsUseUserOrgAccess=Y), which the door has no login user for; nothing was written');
  const orgs = O.rows("SELECT o.ad_org_id AS id, o.issummary AS s FROM ad_org o WHERE o.isactive='Y' AND o.ad_client_id IN (0, ?)" + access + ' ORDER BY o.name', [r.c]);
  if (orgs.some(o => o.s === 'Y') && r.tree) refuse('role ' + roleId + ' has an organisation tree (AD_Tree_Org_ID ' + r.tree + '): the summary organisations\' children (Login.getOrgsAddSummary) are not ported; nothing was written');
  const list = orgs.filter(o => o.s !== 'Y').map(o => Number(o.id));   // a summary organisation adds only its tree children, and with no tree nothing (getOrgsAddSummary)
  if (!list.length) refuse('role ' + roleId + ' is offered no organisation at login (Login.getOrgs: "No org for Role"); nothing was written');
  const org = list.indexOf(STAND.org) >= 0 ? STAND.org : list[0];
  const whs = O.rows("SELECT m_warehouse_id AS id FROM m_warehouse WHERE ad_org_id=? AND isactive='Y' AND isintransit='N' ORDER BY name", [org]).map(w => Number(w.id));
  return { client: Number(r.c), org, wh: whs.indexOf(STAND.wh) >= 0 ? STAND.wh : (whs[0] || 0), orgs: list.join(',') };
}
// ── the record as a person sees it (§ONE-PATH step 3): an answer about one record carries `link`, the page's own deep link (idempiere.html ?window=&record=).
// While the view is up (erp.view: erp/tools/erp_view.js serves the page over this same record of changes) the link is a full address a browser opens; else it is the relative one.
const VIEW_DB = 'door_view.db';
function viewState() {
  const seed = process.env.ERP_SEED_DB || path.join(ROOT, 'erp', 'ad_seed.db'), oplog = path.resolve(OC.oplogFile({}, seed));
  const file = path.join(process.env.ERP_SNAPSHOT_DIR || path.join(require('os').homedir(), '.cache', 'bim_erp'), 'view-' + require('crypto').createHash('sha256').update(oplog).digest('hex').slice(0, 16) + '.json');
  let live = null; try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); process.kill(j.pid, 0); if (j.oplog === oplog) live = j; } catch (e) { live = null; }
  return { file, oplog, live };
}
const LINK_BREAK = process.env.LINK_BREAK || '';   // W-ERP-LINK falsifier: wrongid (the link names the next record)
// the record the page lands on: the record itself on its window's first tab; for a line, its document (the tab's parent link column, AD_Column.IsParent)
function headOf(O, tab, row, K) {
  const lvl = (O.rows('SELECT tablevel AS l FROM ad_tab WHERE ad_tab_id=?', [tab.id])[0] || {}).l;
  if (!Number(lvl)) return row[K.key];
  const pc = O.rows("SELECT lower(columnname) AS c FROM ad_column WHERE ad_table_id=? AND isparent='Y' AND isactive='Y'", [K.id]).filter(x => Number(row[x.c]) > 0)[0];
  return pc ? row[pc.c] : row[K.key];
}
function linkOf(win, id) {
  if (win == null || id == null) return null;
  if (LINK_BREAK === 'wrongid') id = Number(id) + 1;
  const rel = 'idempiere.html?window=' + win + '&record=' + id, v = viewState().live;
  return v ? v.url + '/erp/' + rel.replace('?', '?seed=' + VIEW_DB + '&') : rel;
}
// erp.view: start the view (once; a second call answers the one that runs), or stop it. Changes no data.
async function view(O, a) {
  const st = viewState();
  if (String(a.stop || '').toUpperCase() === 'Y') { if (st.live) { try { process.kill(st.live.pid); } catch (e) { /* gone */ } try { fs.unlinkSync(st.file); } catch (e) { /* gone */ } } say('view stop was_up=' + !!st.live); return { up: false, stopped: !!st.live, ops: [] }; }
  if (st.live) { say('view already up url=' + st.live.url); return { up: true, started: false, url: st.live.url, page: st.live.url + '/erp/idempiere.html?seed=' + VIEW_DB, pid: st.live.pid, ops: [] }; }
  const cp = require('child_process'), p = cp.spawn(process.execPath, [path.join(ROOT, 'erp', 'tools', 'erp_view.js'), String(a.port || 0)], { detached: true, stdio: 'ignore', env: process.env }); p.unref();
  for (let i = 0; i < 100; i++) { await new Promise(r => setTimeout(r, 100)); const now = viewState().live; if (now && now.pid === p.pid) { say('view started url=' + now.url + ' pid=' + now.pid); return { up: true, started: true, url: now.url, page: now.url + '/erp/idempiere.html?seed=' + VIEW_DB, pid: now.pid, ops: [] }; } }
  refuse('the view did not start within 10 s (node erp/tools/erp_view.js says why)');
}
// prepareNew: the window's New for a kind, up to the row to save (the tab, the parents, the defaults, the callouts, each given value as an edit, what a person cannot type refused).
// ONE function for every entrance (bim-compiler NEURO_SYMBOLIC_ORDER_CONTRACT.md §ONE-PATH step 2): createRecord saves its row to the op-log, the web service saves it in its own
// transaction for a sources-only identity. a.login {client, org, wh, role, user}: the caller's own session instead of the door's standing one.
function prepareNew(O, a) {
  if (!a.kind) refuse('--kind is required');
  const t0 = Date.now(), K = kindRef(O, a.kind), R = roleOf(O, K, a), tab = tabFor(O, K, R, a), A = require(path.join(ROOT, 'erp', 'ad_callout.js'));
  const given = parseGiven(a);
  roleMayWrite(R, K, 'created'); Object.keys(given).forEach(k => roleMayWriteColumn(R, K, k));
  const log = console.log; console.log = () => {};   // the engine prints its own § lines to stdout; stdout here carries only the answer
  try {
    A.bind((sql, p) => O.rows(sql, p));
    const S = a.login || loginOf(O, a.role), day = (a.date || today()), client = S.client, org = Number(given.ad_org_id || S.org), holder = {};
    const ctx = A.sessionContext({ client, org, role: Number(S.role || a.role || 102), user: Number(S.user || a.user || 101), wh: S.wh, date: day, session: holder });
    say('new login role=' + (a.role == null ? '-' : a.role) + ' client=' + client + ' org=' + org + ' wh=' + S.wh + ' orgs=' + S.orgs);
    const W = 1; let parent = null;
    const field0 = A.openTab(tab.id, { ctx, windowNo: W, tabNo: 0 });   // the target tab, to know its columns before choosing parents
    const link = field0.fields.filter(f => f.vo.IsParent).map(f => f.vo.ColumnName);
    // the parent record (a line names its document): given as the column (C_Order_ID=...) or as the kind's short name (order=...), by key or by number/name
    let parentRow = null, parentTab = null;
    for (const lc of link) {
      const bare = lc.replace(/_ID$/i, '').toLowerCase(), alias = bare.replace(/^[a-z]{1,2}_/, ''), key = Object.keys(given).filter(k => k === lc.toLowerCase() || k === bare || k === alias)[0];   // a parent link column may be said in full (c_xxx_id), without _id, or without its module prefix
      const pk = key ? kindRef(O, lc.replace(/_ID$/i, '')) : null; if (!key) continue;
      const asId = key === lc.toLowerCase();   // c_xxx_id=<key> names the key; xxx=<number> names the document number
      const pr = asId ? O.rows('SELECT * FROM ' + pk.table + ' WHERE ' + pk.key + '=?', [Number(given[key])])[0] : (byNumber(O, pk, given[key]).length === 1 ? byNumber(O, pk, given[key])[0] : null);
      if (!pr) { const n = asId ? 0 : byNumber(O, pk, given[key]).length; refuse(n > 1 ? n + ' ' + pk.name + ' records carry number ' + given[key] + '; give the key' : 'no ' + pk.name + ' ' + given[key]); }
      given[lc.toLowerCase()] = String(pr[pk.key]); if (key !== lc.toLowerCase()) delete given[key];
      const ptab = tabFor(O, pk); parentRow = pr; parentTab = A.openTab(ptab.id, { ctx, windowNo: W, tabNo: 0 });
      if (parentTab) { parentTab.load(pr, false); parentTab.updateWindowContext = false; parent = parentTab; }
    }
    const st = A.openTab(tab.id, { ctx, windowNo: W, tabNo: parent ? 1 : 0, parentTab: parent });
    const bycol = {}; st.fields.forEach(f => { bycol[f.vo.ColumnName.toLowerCase()] = f; });
    const unknown = Object.keys(given).filter(k => !bycol[k]);
    if (unknown.length) refuse(OC.noProperty(K.name, unknown[0], st.fields.map(f => f.vo.ColumnName)) + alsoIn(O, K, tab));
    // a window that opens as Sales or Purchase takes IsSOTrx from the menu; "Order" alone does not say which
    const dry = String(a.dry || '').toUpperCase() === 'Y', needs = [];   // dry=Y (CLI_ERP_IVR §15): everything but the save; what the engine cannot fill is REPORTED instead of refused
    // a document type given by its key says the side itself (C_DocType.IsSOTrx, the column CalloutOrder.docType reads, CalloutOrder.java:78-80)
    if (bycol.issotrx && !('issotrx' in given)) { const dtv = given.c_doctypetarget_id || given.c_doctype_id, dt = dtv && DEC_ID.test(String(dtv).trim()) ? O.rows('SELECT issotrx AS s FROM c_doctype WHERE c_doctype_id=?', [Number(dtv)])[0] : null; if (dt && (dt.s === 'Y' || dt.s === 'N')) given.issotrx = dt.s; }
    const iso = bycol.issotrx; if (iso && /@IsSOTrx@/i.test(iso.vo.DefaultValue || '') && !('issotrx' in given)) { if (!dry) refuse('kind ' + K.name + ' is a Sales or a Purchase document: say issotrx=Y or issotrx=N'); needs.push({ name: 'IsSOTrx', why: 'Sales (Y) or Purchase (N): the menu entry decides in the window' }); given.issotrx = 'Y'; }
    if ('issotrx' in given) A.Env.setContext(ctx, W, 'IsSOTrx', given.issotrx);
    // GridField.isEditable (L455) for a NEW record: what a person cannot type on the screen cannot be given here (status, totals, a ledger row); a Button (ref 28) is pressed, never typed.
    const shut = Object.keys(given).filter(k => k !== 'issotrx' && notTypable(O, tab.id, bycol[k]));
    if (shut.length) refuse('the system makes ' + shut.map(k => bycol[k].vo.ColumnName).join(', ') + ' of ' + K.name + ', it is not entered (read-only on its window, GridField.isEditable L455)');
    if (String(a.draft || '').toUpperCase() === 'Y') mustBeDraft(O, K, parentRow);
    st.load({}, true); if (NEW_BREAK !== 'nocallouts') st.dataNewCallouts();
    const set = [];
    Object.keys(given).forEach(k => {   // each given column is an edit, in the order given: its callouts fire as on screen
      const f = bycol[k]; let v = given[k];
      if (f.vo.refTable && !DEC_ID.test(String(v).trim())) v = lookupByName(O, f, v, client);
      listValueCheck(O, A, st, f, v);
      if (NEW_BREAK === 'nocallouts') f.setValue(A.typed(f.getDisplayType(), v), true); else st.setValue(f.vo.ColumnName, v);   // the break: an edit that fires no callout
      set.push(f.vo.ColumnName);
    });
    const snap = st.snapshot(), empty = st.fields.filter(f => f.isMandatory() && !f.isKey() && (snap[f.vo.ColumnName] == null || snap[f.vo.ColumnName] === '') && !/^(Created|Updated|CreatedBy|UpdatedBy)$/.test(f.vo.ColumnName)).map(f => f.vo.ColumnName);
    // legacy's web service checks the foreign keys before the save, so before the mandatory columns (ModelADServiceImpl L824, PO.validForeignKeysEx): a new record checks every one it holds
    const fkRow = {}; Object.keys(snap).forEach(c => { fkRow[c.toLowerCase()] = snap[c]; });
    const fkBad = FK_BREAK === 'nofk' ? null : O.ML.validForeignKeys(O.rows, K.table, fkRow, null, client); if (fkBad) refuse('Cannot save record in ' + ((O.rows('SELECT tablename AS t FROM ad_table WHERE ad_table_id=?', [K.id])[0] || {}).t || K.table) + ': ' + fkBad + '; nothing was written');
    if (empty.length && NEW_BREAK !== 'nomandatory' && !dry) refuse('mandatory and still empty after the defaults and callouts: ' + empty.join(', ') + ' (give them as column=value)');
    const row = {}; st.fields.forEach(f => { const c = f.vo.ColumnName, v = snap[c]; if (f.isKey() || v == null || v === '') return; row[c.toLowerCase()] = (A.DisplayType.isNumeric(f.getDisplayType()) && !A.DisplayType.isID(f.getDisplayType()) && DEC_ID.test(String(v).replace('.', '')) ) ? Number(v) : v; });
    return { K, R, tab, set, row, empty, needs, dry, client, org, day, t0 };
  } finally { console.log = log; }
}
function createRecord(O, a) {
  const P = prepareNew(O, a), { K, R, tab, set, row, empty, needs, dry, client, org, day, t0 } = P;
  const log = console.log; console.log = () => {};
  try {
    if (dry) { console.log = log; say('new DRY kind=' + K.name + ' given=' + set.join(',') + ' mandatory_empty=' + empty.join(',') + ' needs=' + needs.map(n => n.name).join(',') + ' defaulted=' + (Object.keys(row).length - set.length) + ' ms=' + (Date.now() - t0));
      return { dry: true, kind: K.name, table: K.table, mandatory: empty.filter(c => !needs.some(n => n.name.toLowerCase() === c.toLowerCase())), needs, given: set.filter(c => !(c.toLowerCase() === 'issotrx' && needs.length)), defaulted: Object.keys(row).length - set.length, filled: Object.keys(row).filter(c => set.map(x => x.toLowerCase()).indexOf(c) < 0), ops: [] }; }
    roleMayUpdate(R, K, row.ad_client_id == null ? client : row.ad_client_id, row.ad_org_id == null ? org : row.ad_org_id, null, 'created');   // GridTable.dataSave: canUpdate on the row's own client and organisation
    const tx = O.trx(); Object.assign(tx.env, { client, org, date: day + ' 00:00:00' });
    const r = O.ML.save(tx, K.table, null, row); if (!r.ok) refuse('the model layer refused the save: ' + r.error);
    const res = persistGroup(O, tx.groupOps()), main = res.filter(o => o.table === K.table)[0] || res[res.length - 1], id = main.fields ? main.fields[K.key] : main.id;
    const saved = O.rows('SELECT * FROM ' + K.table + ' WHERE ' + K.key + '=?', [id])[0] || {};
    console.log = log; say('new kind=' + K.name + ' tab=' + tab.id + ' given=' + set.join(',') + ' fields=' + Object.keys(row).length + ' id=' + id + ' number=' + (K.numCol ? saved[K.numCol] : '') + ' ms=' + (Date.now() - t0));
    return { ...(K.numCol ? { number: saved[K.numCol] } : {}), kind: K.name, table: K.table, id, link: linkOf(tab.win, headOf(O, tab, saved, K)), docStatus: saved.docstatus == null ? null : saved.docstatus, given: set, defaulted: Object.keys(row).length - set.length, filled: Object.keys(row).filter(c => set.map(x => x.toLowerCase()).indexOf(c) < 0), record: saved, ops: res.map(o => ({ op_type: o.op_type, table: o.table })), ...(R ? { role: R.info } : {}) };
  } finally { console.log = log; }
}
// ── mis.update / mis.delete (bim-compiler prompts/CLI_ERP_IVR.md §12): the WINDOW's edit and delete, never a raw UPDATE/DELETE ──
const MIS_BREAK = process.env.MIS_BREAK || '';   // W-MIS-CRUD falsifiers: nocallouts | noeditcheck | noprocessed
// the two helpers of createRecord (§ONE-PATH): what a window never lets a person type, and what an AI's `erp.draft` may make
function notTypable(O, tabId, f) {
  if (f.vo.IsParent) return false;
  const q = O.rows('SELECT t.isreadonly AS tro, fl.isreadonly AS fro, cl.ad_reference_id AS ref FROM ad_tab t LEFT JOIN ad_column cl ON cl.ad_column_id=? LEFT JOIN ad_field fl ON fl.ad_tab_id=t.ad_tab_id AND fl.ad_column_id=cl.ad_column_id WHERE t.ad_tab_id=?', [f.vo.AD_Column_ID, tabId])[0] || {};
  return q.tro === 'Y' || q.fro === 'Y' || Number(q.ref) === 28;
}
// a draft = a document (a table with DocAction) that does not exist yet, or a line of a document still drafted or in progress. Nothing else: master data stays a held call.
function mustBeDraft(O, K, parent) {
  const has = (t) => O.rows("SELECT 1 AS x FROM ad_column c JOIN ad_table tb ON tb.ad_table_id=c.ad_table_id WHERE lower(tb.tablename)=lower(?) AND lower(c.columnname)='docaction'", [t]).length > 0;
  if (parent) { if (parent.docstatus == null || /^(DR|IP|IN)$/.test(parent.docstatus)) return; refuse('the document is ' + parent.docstatus + ', not a draft; nothing was written'); }
  if (!has(K.table)) refuse(K.name + ' is not a document or a line of one: use mis.new, which a person runs. Nothing was written');
}
// GridField.isEditable (iDempiere GridField.java:443-585), in its order, for a SAVED record: tab or field read-only; always-updateable; not IsUpdateable; the tab's link column; ReadOnlyLogic;
// a Processed/Processing record; an inactive record (IsActive itself stays editable). Returns the reason a person would be refused, or null.
function notEditable(O, tabId, f, rec) {
  const c = f.vo, col = c.ColumnName, EV = require(path.join(ROOT, 'erp', 'ad_evaluator.js'));
  const q = O.rows('SELECT t.isreadonly AS tro, fl.isreadonly AS fro, cl.isupdateable AS cu, fl.isupdateable AS fu FROM ad_tab t LEFT JOIN ad_column cl ON cl.ad_column_id=? LEFT JOIN ad_field fl ON fl.ad_tab_id=t.ad_tab_id AND fl.ad_column_id=cl.ad_column_id WHERE t.ad_tab_id=?', [c.AD_Column_ID, tabId])[0] || {};
  if (q.tro === 'Y') return 'the tab is read-only (GridField.isEditable L455)';
  if (q.fro === 'Y') return 'the field is read-only (GridField.isEditable L455)';
  if (c.IsAlwaysUpdateable) return null;
  if (q.cu === 'N' || q.fu === 'N') return 'the column is not updateable on a saved record (IsUpdateable=N, GridField.isEditable L494)';
  if (c.IsParent) return 'it is the tab\'s link column (GridField.isEditable L501)';
  if (c.ReadOnlyLogic) { let ro = false; try { ro = EV.evaluate(c.ReadOnlyLogic, rec, rec) === true; } catch (e) { ro = false; } if (ro) return 'its ReadOnlyLogic is true for this record (' + c.ReadOnlyLogic + ', GridField.isEditable L545)'; }
  if (rec.processed === 'Y' || rec.processing === 'Y') return 'the record is Processed (GridField.isEditable L572)';
  if (col !== 'IsActive' && rec.isactive === 'N') return 'the record is not Active (GridField.isEditable L580)';
  return null;
}
// prepareEdit: the window's edit of a saved record, up to the columns that changed (GridField.isEditable per given column, the callouts, the mandatory and foreign-key checks). ONE function, as prepareNew.
function prepareEdit(O, a) {
  if (!a.kind) refuse('--kind is required');
  const t0 = Date.now(), K = kindRef(O, a.kind), R = roleOf(O, K, a), r = recordOf(O, K, a, R), tab = tabFor(O, K, R, a), A = require(path.join(ROOT, 'erp', 'ad_callout.js')), given = parseGiven(a);
  if (!Object.keys(given).length) refuse('nothing to change: give column=value');
  roleMayWrite(R, K, 'changed'); roleMayUpdate(R, K, r.ad_client_id == null ? 0 : r.ad_client_id, r.ad_org_id == null ? 0 : r.ad_org_id, r[K.key], 'changed'); Object.keys(given).forEach(k => roleMayWriteColumn(R, K, k));
  const log = console.log; console.log = () => {};
  try {
    A.bind((sql, p) => O.rows(sql, p));
    const L = a.login || {}, day = today(), client = r.ad_client_id == null ? 11 : r.ad_client_id, org = r.ad_org_id == null ? 11 : r.ad_org_id, holder = {};
    const ctx = A.sessionContext({ client, org, role: Number(L.role || a.role || 102), user: Number(L.user || a.user || 101), wh: L.wh || 103, date: day, session: holder });
    const W = 1, probe = A.openTab(tab.id, { ctx, windowNo: W, tabNo: 0 });
    let parent = null;   // a line's callouts read its document: the parent record, by the tab's own link column
    probe.fields.filter(f => f.vo.IsParent).forEach(f => {
      const lc = f.vo.ColumnName; if (r[lc.toLowerCase()] == null) return;
      const pk = kindRef(O, lc.replace(/_ID$/i, '')), pr = O.rows('SELECT * FROM ' + pk.table + ' WHERE ' + pk.key + '=?', [r[lc.toLowerCase()]])[0]; if (!pr) return;
      const pt = A.openTab(tabFor(O, pk).id, { ctx, windowNo: W, tabNo: 0 }); if (pt) { pt.load(pr, false); pt.updateWindowContext = false; parent = pt; }
    });
    const st = A.openTab(tab.id, { ctx, windowNo: W, tabNo: parent ? 1 : 0, parentTab: parent }), bycol = {}; st.fields.forEach(f => { bycol[f.vo.ColumnName.toLowerCase()] = f; });
    const unknown = Object.keys(given).filter(k => !bycol[k]);
    if (unknown.length) refuse(OC.noProperty(K.name, unknown[0], st.fields.map(f => f.vo.ColumnName)) + alsoIn(O, K, tab));
    st.load(r, false); const before = st.snapshot(), set = [];
    Object.keys(given).forEach(k => {
      const f = bycol[k]; let v = given[k] === '<null>' ? '' : given[k];   // <null> clears a column (a door line cannot carry an empty value)
      const why = MIS_BREAK === 'noeditcheck' ? null : notEditable(O, tab.id, f, r); if (why) refuse(f.vo.ColumnName + ' cannot be edited here: ' + why + '; nothing was written');
      if (v !== '' && f.vo.refTable && !DEC_ID.test(String(v).trim())) v = lookupByName(O, f, v, client);
      listValueCheck(O, A, st, f, v);
      if (MIS_BREAK === 'nocallouts') f.setValue(A.typed(f.getDisplayType(), v), false); else st.setValue(f.vo.ColumnName, v);   // an edit: its callouts fire as on screen (the break: none)
      set.push(f.vo.ColumnName);
    });
    const after = st.snapshot(), changes = {}, num = (f, v) => (A.DisplayType.isNumeric(f.getDisplayType()) && !A.DisplayType.isID(f.getDisplayType()) && DEC_ID.test(String(v).replace('.', ''))) ? Number(v) : v;
    st.fields.forEach(f => { const c = f.vo.ColumnName; if (f.isKey() || String(after[c]) === String(before[c])) return; changes[c.toLowerCase()] = after[c] === '' ? null : num(f, after[c]); });
    const empty = st.fields.filter(f => f.isMandatory() && !f.isKey() && (after[f.vo.ColumnName] == null || after[f.vo.ColumnName] === '') && Object.prototype.hasOwnProperty.call(changes, f.vo.ColumnName.toLowerCase())).map(f => f.vo.ColumnName);
    const fkBad = FK_BREAK === 'nofk' ? null : O.ML.validForeignKeys(O.rows, K.table, changes, Object.keys(changes), client); if (fkBad) refuse('Cannot save record in ' + ((O.rows('SELECT tablename AS t FROM ad_table WHERE ad_table_id=?', [K.id])[0] || {}).t || K.table) + ': ' + fkBad + '; nothing was written');   // an update checks the columns it changes (is_ValueChanged)
    if (empty.length) refuse('mandatory and left empty: ' + empty.join(', ') + '; nothing was written');
    return { K, r, tab, set, changes, client, org, day, t0 };
  } finally { console.log = log; }
}
function updateRecord(O, a) {
  const P = prepareEdit(O, a), { K, r, tab, set, changes, client, org, day, t0 } = P;
  const log = console.log; console.log = () => {};
  try {
    const tx = O.trx(); Object.assign(tx.env, { client, org, date: day + ' 00:00:00', now: stamp(), user: Number(a.user || 101) });
    const live = tx.get(K.table, r[K.key]), sv = O.ML.save(tx, K.table, live, changes); if (!sv.ok) refuse('the model layer refused the save: ' + sv.error + '; nothing was written');
    const res = persistGroup(O, tx.groupOps()), saved = O.rows('SELECT * FROM ' + K.table + ' WHERE ' + K.key + '=?', [r[K.key]])[0] || {};
    console.log = log; const changed = Object.keys(changes), derived = changed.filter(c => set.map(x => x.toLowerCase()).indexOf(c) < 0);
    say('update kind=' + K.name + ' id=' + r[K.key] + ' given=' + set.join(',') + ' changed=' + changed.join(',') + ' derived=' + derived.join(',') + (res.length ? '' : ' NO-OP') + ' ms=' + (Date.now() - t0));
    return { ...(K.numCol ? { number: saved[K.numCol] } : {}), kind: K.name, table: K.table, id: r[K.key], link: linkOf(tab.win, headOf(O, tab, saved, K)), noop: res.length === 0, given: set, changed, derived, record: saved, ops: res.map(o => ({ op_type: o.op_type, table: o.table })) };
  } finally { console.log = log; }
}
// what the window answers to Delete before it tries: the tab read-only, the table not deleteable. Returns the reason, or null. ONE function (the door and the web service).
function notDeletable(O, K, tab) {
  const tq = O.rows('SELECT t.isreadonly AS tro, x.isdeleteable AS del FROM ad_tab t JOIN ad_table x ON x.ad_table_id=t.ad_table_id WHERE t.ad_tab_id=?', [tab.id])[0] || {};
  if (tq.tro === 'Y') return K.name + ' is not deleted: the tab is read-only (GridTable.dataDelete L2170: AccessCannotDelete)';
  if (tq.del === 'N') return K.name + ' is not deleted: the table is not deleteable (GridTable.dataDelete L2177: AccessNotDeleteable)';
  return null;
}
function deleteRecord(O, a) {
  if (!a.kind) refuse('--kind is required');
  const t0 = Date.now(), K = kindRef(O, a.kind), R = roleOf(O, K, a), r = recordOf(O, K, a, R), tab = tabFor(O, K, R, a), id = r[K.key];
  roleMayWrite(R, K, 'deleted'); roleMayUpdate(R, K, r.ad_client_id == null ? 0 : r.ad_client_id, r.ad_org_id == null ? 0 : r.ad_org_id, null, 'deleted');   // GridTable.dataDelete L2199: canUpdate(client, org, table, 0): the role cannot update that client/org -> AccessCannotDelete (Record_ID 0: no record-access question, as legacy)
  const nd = notDeletable(O, K, tab); if (nd) refuse(nd);
  const env = { db: O.dbId, client: r.ad_client_id, org: r.ad_org_id, date: today() + ' 00:00:00', now: stamp(), uuid: () => require('crypto').randomUUID() };
  const log = console.log; console.log = () => {};
  let run; try { run = O.ML.run((s, p) => O.rows(s, p), env, { table: K.table, timing: 'DELETE', id, force: MIS_BREAK === 'noprocessed' }); } finally { console.log = log; }
  say('delete kind=' + K.name + ' id=' + id + ' ok=' + run.ok + (run.error || run.msg ? ' why=' + JSON.stringify(String(run.error || run.msg).slice(0, 120)) : '') + ' ops=' + (run.ops || []).length);
  if (!run.ok) refuse(K.name + ' ' + (K.numCol ? r[K.numCol] : id) + ' is not deleted: ' + (run.error || run.msg) + '; nothing was written');
  const res = persistGroup(O, run.ops);
  return { deleted: { kind: K.name, table: K.table, id, number: K.numCol ? r[K.numCol] : null }, gone: O.rows('SELECT 1 AS x FROM ' + K.table + ' WHERE ' + K.key + '=?', [id]).length === 0, ops: res.map(o => ({ op_type: o.op_type, table: o.table, id: o.id })), opSummary: sum(res), ms: Date.now() - t0 };
}
// ── mis.load (bim-compiler prompts/CLI_ERP_IVR.md §13): a CSV of one kind through the Migrate Excel Data process (ERP's own loader, class org.idempiere.ninja.process.MigrateExcelData, run as it is) ──
// The CSV is read by the same SheetJS the host ships (raw: true, so 007 stays 007); one CSV = one sheet named after the kind's table. The loader is ALL OR NOTHING (its F7), so
// the preview names every bad row and writes <file>.rejected.csv / <file>.ok.csv, and a commit with any bad row is refused. Updates are not offered (the loader's update mode is a raw UPDATE
// with no model events: use mis.update, which runs the window's save).
// The Migrate Excel Data process on one grid (row 1 = the column names) for one kind. Nothing is persisted here: the caller writes tx.groupOps() or drops them.
async function runLoader(O, K, grid) {
  const url = require('url'), chunk = await import(url.pathToFileURL(path.join(ROOT, 'erp', 'plugins', 'ninja_migrate_process.mjs')).href), AP = require(path.join(ROOT, 'erp', 'ad_process.js'));
  if (!AP.JAVA || !AP.JAVA[chunk.CLASSNAME]) chunk.activate({ process: AP });
  const book = [{ name: K.table, rows: grid }], file = 'mis_load_' + process.pid + '.xlsx';
  chunk.putFile(file, chunk.bookToWorkbook(book));
  const log = console.log; console.log = () => {};
  const tx = O.trx(); Object.assign(tx.env, { client: 11, org: 11, user: 101, date: today() + ' 00:00:00', now: stamp() });
  let r; try { r = AP.runJava((s2, p2) => O.rows(s2, p2), tx.env, { trx: tx, AD_Process_ID: 9540001, className: chunk.CLASSNAME, title: 'Migrate Excel Data', params: { File_Directory: file, Processed: 'N' } }); }
  catch (e) { r = { ok: false, summary: 'threw: ' + e.message, log: tx.log }; } finally { console.log = log; chunk.dropFile(file); }
  const errs = (tx.log || []).filter(l => /^§NINJA-ERR/.test(l)).map(l => String(l).replace(/^§NINJA-ERR\s*/, '')), bad = {};
  errs.forEach(e => { const m = /row (\d+)\b/.exec(e), n = m ? Number(m[1]) - 1 : 0; (bad[n] = bad[n] || []).push(e.replace(/^.*?row \d+:?\s*/, '')); });   // the loader counts sheet rows (the header is row 1): n = the data row
  return { r, tx, bad };
}
const LOAD_BREAK = process.env.LOAD_BREAK || '';   // W-MIS-LOAD falsifiers: dryrunwrites | skiprejects
async function loadRecords(O, a) {
  if (!a.kind) refuse('--kind is required');
  if (!a.file) refuse('--file is required (a .csv)');
  if (!/\.csv$/i.test(String(a.file))) refuse('the file must be a .csv: ' + a.file);
  if (a.role != null) refuse('mis.load does not judge a role yet: the loader is a process, and its access is the process grant (AD_Process_Access), which is not wired here; run it without role. Nothing was loaded');
  const K = kindRef(O, a.kind), dry = String(a.dry == null ? 'Y' : a.dry).toUpperCase() !== 'N', t0 = Date.now();
  let text; try { text = fs.readFileSync(a.file, 'utf8'); } catch (e) { refuse('cannot read ' + a.file + ': ' + (e.code || e.message)); }
  const XL = require(path.join(ROOT, 'erp', 'xlsx.mini.min.js')), wb0 = XL.read(text, { type: 'string', raw: true });
  const grid = XL.utils.sheet_to_json(wb0.Sheets[wb0.SheetNames[0]], { header: 1, raw: true, defval: '' }).map(r => r.map(c => String(c)));
  if (grid.length < 2) refuse('the file has no rows: ' + a.file + ' (a header line and at least one data line)');
  const { r, tx, bad } = await runLoader(O, K, grid);
  const rows = grid.length - 1, badRows = Object.keys(bad).map(Number).filter(n => n > 0), unplaced = bad[0] || [], ok = rows - badRows.length;
  const base = String(a.file).replace(/\.csv$/i, ''), csv = (rs) => XL.utils.sheet_to_csv(XL.utils.aoa_to_sheet(rs), { FS: ',', RS: '\n' }) + '\n';   // a row number is the data row (1 = the first line after the header)
  const outFiles = {};
  if (dry && badRows.length && LOAD_BREAK !== 'skiprejects') {
    fs.writeFileSync(base + '.rejected.csv', csv([grid[0].concat(['rejected_because'])].concat(badRows.sort((x, y) => x - y).map(n => grid[n].concat([bad[n].join(' | ')]))))); outFiles.rejected = base + '.rejected.csv';
    fs.writeFileSync(base + '.ok.csv', csv([grid[0]].concat(grid.slice(1).filter((_, i) => badRows.indexOf(i + 1) < 0)))); outFiles.ok = base + '.ok.csv';
  }
  if (!(r && r.ok) && !badRows.length && !unplaced.length) refuse('the loader stopped: ' + String(r && r.summary || 'no answer') + '; nothing was loaded');   // e.g. a header that is not a column of the table
  say('load kind=' + K.name + ' rows=' + rows + ' rejected=' + badRows.length + ' unplaced=' + unplaced.length + ' dry=' + dry + ' loader_ok=' + !!(r && r.ok) + ' ms=' + (Date.now() - t0));
  const out = { kind: K.name, table: K.table, file: a.file, rows, ok, rejected: badRows.sort((x, y) => x - y).map(n => ({ row: n, why: bad[n] })), unplaced, dry, loaded: false, files: outFiles, summary: r && r.summary };
  if (dry) { if (LOAD_BREAK === 'dryrunwrites' && r && r.ok) { persistGroup(O, tx.groupOps()); out.loaded = true; } return out; }
  if (!r || !r.ok) refuse('nothing was loaded: ' + (badRows.length ? badRows.length + ' of ' + rows + ' rows are rejected (the loader is all or nothing); run with dry=Y for the list and ' + path.basename(base) + '.ok.csv' : String(r && r.summary)));
  const res = persistGroup(O, tx.groupOps()); out.loaded = true; out.ops = res.length; out.opSummary = sum(res); out.keys = res.filter(o => o.table === K.table && o.op_type === 'CRUD_CREATE').map(o => (o.fields || {})[K.key] != null ? o.fields[K.key] : o.id);
  return out;
}
// ── ninja.exec (bim-compiler prompts/ERP_MIS_WINDOW_FROM_CSV.md §12.2): a whole Ninja workbook at the door. One reader (the SheetJS the host ships), one sheet picker (ninja_create.js), one parser
// (ninja_model.js), one stager (stageAtDoor above), one loader for its data sheets (runLoader). The model is ONE group of ops; each data sheet is its own group, after it, in the workbook's order.
const EXEC_BREAK = process.env.NINJAEXEC_BREAK || '';   // W-NINJA-EXEC falsifiers: nodetail | onegroup | nodata
const META_SHEET = (n) => n === 'Config' || n === 'List' || n === 'DataTypeMaker' || n === 'Model' || n === '2_RO_ModelMaker' || n === 'Process' || n === 'Menu' || n === 'ModelMakerSource' || /^[1345]_/.test(n);   // NinjaProcessor.java L124-145
const DATA_SHEET = (n) => !META_SHEET(n) && n.indexOf('_') >= 0 && n.charAt(0) !== '_';   // L146-150
function sheetGrid(XL, ws) {   // the rows down to the last cell that holds a value (a formatted empty range reports a million rows: measurement 4)
  let mr = -1, mc = -1;
  Object.keys(ws || {}).forEach(k => { if (k.charAt(0) === '!') return; const c = ws[k]; if (!c || c.v == null || String(c.v) === '') return; const d = XL.utils.decode_cell(k); if (d.r > mr) mr = d.r; if (d.c > mc) mc = d.c; });
  if (mr < 0) return [];
  return XL.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '', range: { s: { r: 0, c: 0 }, e: { r: mr, c: mc } } });
}
const listItems = (c, where) => {   // VALUE=Name as stated; a bare name follows Ninja (Value = the name's first two characters, NewEmptyTable.java L222)
  const items = c.listValues.map((v, i) => { const nm = c.listNames ? c.listNames[i] : ''; return nm ? { value: v, name: nm } : { value: v.substring(0, v.length < 2 ? 1 : 2), name: v }; }), seen = {};
  items.forEach(it => { if (seen[it.value]) refuse('list ' + where + c.name + ': "' + seen[it.value] + '" and "' + it.name + '" both get the value "' + it.value + '" (a name alone takes its first two characters, as Ninja does); write them as VALUE=Name. Nothing was written'); seen[it.value] = it.name; });
  return { col: c.name, items };
};
// ── ninja.exec file=<Table>.csv (bim-compiler prompts/ERP_MIS_WINDOW_FROM_CSV.md §12.15): a CSV whose header is the model, as legacy Ninja's HandleCSVImport reads one.
// The header becomes a ColumnSet by its seven name rules, the rows a data sheet named after the table; the rest is the workbook path above (one stager, one loader).
const CSV_BREAK = process.env.NINJACSV_BREAK || '';
const FK_BREAK = process.env.FK_BREAK || '';   // W-VALRULE-PARITY falsifier: nofk (the door saves a foreign key that names no record)   // W-NINJA-CSV falsifiers: norules | nofirsttwo
function csvToken(cell) {   // HandleCSVImport.processCSV L132-147, first match wins; the quirks are legacy's own (Income is Yes/No by rule 4)
  const e = String(cell), U = e.toUpperCase();
  if (CSV_BREAK === 'norules') return e.replace(/\s+/g, '');
  if (U.indexOf('DATE') >= 0) return 'D#' + e;
  if (U.indexOf('QTY') >= 0) return 'Q#' + e;
  if (U.indexOf('AMOUNT') >= 0) return 'A#' + e;
  if (e.indexOf('Is') === 0 || e.indexOf('In') === 0) return 'Y#' + e;
  if (/_ID$/.test(e)) return e;
  if (e.indexOf('/') >= 0 && e.indexOf('=') >= 0) return 'L#' + e;
  return e.replace(/\s+/g, '');
}
const csvColumn = (cell) => String(cell).split('>')[0].split('=')[0].replace(/\s+/g, '');   // the column a header cell loads (L164-176: the part before > and =)
function csvModel(O, XL, buf, a) {
  const table = String(a.table || path.basename(String(a.file)).replace(/\.csv$/i, '')).replace(/\s+/g, '');
  const grid0 = XL.utils.sheet_to_json((function (w) { return w.Sheets[w.SheetNames[0]]; })(XL.read(buf.toString('utf8'), { type: 'string', raw: true })), { header: 1, raw: true, defval: '' }).map(r => r.map(c => String(c)));
  const blank = (r) => !r || r.every(c => String(c).trim() === '');   // L118-119: empty lines and lines of commas before the header are skipped
  let h = 0; while (h < grid0.length && blank(grid0[h])) h++;
  if (h >= grid0.length) refuse('the file is empty: ' + a.file + '. Nothing was written');
  const header = grid0[h].map(c => String(c).trim()); while (header.length && header[header.length - 1] === '') header.pop();
  if (header.length < 2) refuse('the header of ' + a.file + ' has fewer than two columns (legacy Ninja: "NO comma separated values"). Nothing was written');
  const cols = header.map(csvColumn), tokens = header.map(csvToken), lines = grid0.slice(h + 1).filter(r => !blank(r)).map(r => header.map((_, j) => r[j] == null ? '' : String(r[j])));
  const T = O.rows("SELECT ad_table_id AS id, tablename AS tn FROM ad_table WHERE isactive='Y' AND lower(tablename)=lower(?) ORDER BY ad_table_id DESC", [table])[0];
  // existedUpdate L396-412: a line whose FIRST TWO columns equal a record (or an earlier line of the file) is not inserted ("EXISTED NOT UPDATED")
  const norm = (x) => { let t = String(x == null ? '' : x).trim(); const dm = /^(\d{4}-\d{2}-\d{2})[ T]00:00:00(\.0+)?$/.exec(t); if (dm) t = dm[1]; return /^[+-]?\d+(\.\d+)?$/.test(t) ? t.replace(/^\+/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') : t; };
  const seen = {}, keyOf = (v0, v1) => norm(v0) + '\u0001' + norm(v1);
  if (T) {
    const dcols = O.rows("SELECT columnname FROM ad_column WHERE ad_table_id=? AND isactive='Y'", [T.id]).map(c => c.columnname), real = (n) => dcols.filter(c => c.toLowerCase() === n.toLowerCase())[0];
    const missing = cols.filter(c => !real(c)); if (missing.length) refuse('the header names ' + missing.join(', ') + ', which ' + (missing.length > 1 ? 'are not columns' : 'is not a column') + ' of ' + T.tn + ' (the table is there already; its columns are left as they are). Nothing was written');
    const shown = (c, v) => { if (v == null) return ''; if (!/_id$/i.test(c) || !/^\d+$/.test(String(v))) return String(v); const tn = c.slice(0, -3); try { const r = O.rows('SELECT name AS x FROM ' + tn + ' WHERE ' + c + '=?', [v])[0]; return r && r.x != null ? String(r.x) : String(v); } catch (e) { return String(v); } };
    O.rows('SELECT * FROM ' + T.tn).forEach(r => { const g = (c) => r[c.toLowerCase()]; seen[keyOf(shown(cols[0], g(cols[0])), shown(cols[1], g(cols[1])))] = 'a record of ' + T.tn; });
  }
  const kept = [], skipped = [];
  lines.forEach((r, i) => { const k = keyOf(r[0], r[1]); if (seen[k] && CSV_BREAK !== 'nofirsttwo') { skipped.push({ line: i + 1, first: r[0], second: r[1], why: 'its first two columns equal ' + seen[k] + ' (legacy: EXISTED NOT UPDATED)' }); return; } seen[k] = 'line ' + (i + 1) + ' of the file'; kept.push(r); });
  const report = { table: T ? T.tn : table, header: header.map((c, j) => ({ header: c, column: cols[j], token: tokens[j] })), lines: lines.length, toLoad: kept.length, skipped, tableExisted: !!T };
  say('ninja_csv table=' + report.table + ' exists=' + !!T + ' tokens=' + JSON.stringify(tokens) + ' lines=' + lines.length + ' load=' + kept.length + ' skipped=' + skipped.length + (CSV_BREAK ? ' BREAK=' + CSV_BREAK : ''));
  if (T) return { exists: true, table: T.tn, cols, kept, report };
  const wb = { SheetNames: ['2_RO_ModelMaker', table], Sheets: { '2_RO_ModelMaker': XL.utils.aoa_to_sheet([['Name', 'ColumnSet'], [table, tokens.join(',')]]), [table]: XL.utils.aoa_to_sheet([cols].concat(kept)) } };
  return { exists: false, table, wb, report };
}
async function csvIntoTable(O, C, a, t0) {   // the table is there (handleModel resumes, MRO_ModelMaker L285-330): its model is left as it is; only the new lines load
  const dry = String(a.dry || '').toUpperCase() === 'Y', out = { file: a.file, table: C.table, csv: C.report, ops: 0, loaded: 0 };
  if (!C.kept.length) { out.summary = 'every line of ' + a.file + ' is there already (' + C.report.skipped.length + ' skipped); nothing was written'; out.ms = Date.now() - t0; return out; }
  if (dry) { out.dry = true; out.summary = C.table + ' is there already: ' + C.kept.length + ' line' + (C.kept.length > 1 ? 's' : '') + ' would load, ' + C.report.skipped.length + ' skipped; nothing was written'; out.ms = Date.now() - t0; return out; }
  const K = kindRef(O, C.table), L = await runLoader(O, K, [C.cols].concat(C.kept)), badRows = Object.keys(L.bad).map(Number).filter(n => n > 0).sort((x, y) => x - y);
  if (!L.r || !L.r.ok) refuse('nothing was loaded: ' + (badRows.length ? badRows.length + ' of ' + C.kept.length + ' lines are rejected (the loader is all or nothing): ' + badRows.slice(0, 5).map(n => 'line ' + n + ' ' + L.bad[n].join(' | ')).join('; ') : String(L.r && L.r.summary || 'the loader gave no answer')));
  const res = persistGroup(O, L.tx.groupOps()); out.loaded = res.filter(o => o.table === K.table && o.op_type === 'CRUD_CREATE').length; out.ops = res.length; out.opSummary = sum(res);
  out.summary = out.loaded + ' line' + (out.loaded === 1 ? '' : 's') + ' loaded into ' + C.table + ', ' + C.report.skipped.length + ' skipped (already there)'; out.ms = Date.now() - t0;
  say('ninja_csv loaded table=' + C.table + ' lines=' + out.loaded + ' ops=' + out.ops); return out;
}
async function ninjaExec(O, a) {
  const t0 = Date.now(), NM = require(path.join(ROOT, 'erp', 'ninja_model.js')), NCr = require(path.join(ROOT, 'erp', 'ninja_create.js')), NS = require(path.join(ROOT, 'erp', 'ninja_stage.js')), XL = require(path.join(ROOT, 'erp', 'xlsx.mini.min.js'));
  if (!a.file) refuse('--file is required (a Ninja workbook, .xlsx or .xls, or a .csv whose header is the model)');
  if (!/\.(xlsx?|csv)$/i.test(String(a.file))) refuse('the file must be a workbook (.xlsx or .xls) or a .csv: ' + a.file);
  const base = process.cwd(), abs = path.resolve(base, String(a.file)), rel = path.relative(base, abs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) refuse('the file must be in the folder the line is run from (' + base + '); "' + a.file + '" leaves it. Nothing was written');
  let buf; try { buf = fs.readFileSync(abs); } catch (e) { refuse('cannot read ' + a.file + ': ' + (e.code || e.message)); }
  const sha = require('crypto').createHash('sha256').update(buf).digest('hex');
  let wb, csvT = null;
  if (/\.csv$/i.test(String(a.file))) { csvT = csvModel(O, XL, buf, a); if (csvT.exists) return csvIntoTable(O, csvT, a, t0); wb = csvT.wb; }
  else if (a.table != null) refuse('table= names the table of a .csv; a workbook names its tables in its model sheet. Nothing was written');
  else { try { wb = XL.read(buf, { type: 'buffer' }); } catch (e) { refuse('cannot open ' + a.file + ' as a workbook: ' + e.message); } }
  const pick = NCr.pickModelSheet(wb);
  if (!pick || !pick.name) refuse('no model sheet in ' + a.file + ' (it needs 2_RO_ModelMaker or ModelMakerSource). Nothing was written');
  const hdr = wb.Sheets['1_RO_ModelHeader'] ? sheetGrid(XL, wb.Sheets['1_RO_ModelHeader']) : [];
  const P = NM.parseSheet(sheetGrid(XL, wb.Sheets[pick.name]), { format: pick.format, bundleName: hdr[1] && hdr[1][0] ? String(hdr[1][0]).trim() : '' }), model = P.model || P, warnings = P.warnings || model.warnings || [];
  if (!model.bundleName) model.bundleName = path.basename(abs).replace(/\.(xlsx?|csv)$/i, '');
  if (!model.tables || !model.tables.length) refuse('the model sheet ' + pick.name + ' names no table. Nothing was written');
  if (warnings.length) refuse(warnings.length + ' fault' + (warnings.length > 1 ? 's' : '') + ' in the model sheet ' + pick.name + ': ' + warnings.map(w => typeof w === 'string' ? w : JSON.stringify(w)).join(' | ') + '. Nothing was written');
  const two = {}; model.tables.forEach(t => { two[t.name] = (two[t.name] || 0) + 1; }); const dup = Object.keys(two).filter(n => two[n] > 1);
  if (dup.length) refuse('the model names a table twice: ' + dup.join(', ') + '. Nothing was written');
  // run twice: the bundle's node carries the workbook's sha256; the dictionary says what is there
  const stagedRow = (tn) => O.rows('SELECT ad_table_id AS id, entitytype AS e, isactive AS a FROM ad_table WHERE lower(tablename)=lower(?)', [tn])[0];
  // a table the dictionary already holds outside the Ninja range: legacy Ninja reuses it and adds the sheet's columns; with no master and not user-maintained it leaves the row alone (MRO_ModelMaker.handleModel L108-150)
  const names0 = {}; model.tables.forEach(t => { names0[t.name] = 1; });
  const here = model.tables.map(t => ({ name: t.name, master: t.master, row: stagedRow(t.name), ext: EXEC_BREAK === 'noreuse' ? null : NS.existingTable(O.db, t.name) }));
  const reused = here.filter(x => x.ext && (x.master || x.ext.entity === 'U')), leftAlone = here.filter(x => x.ext && !(x.master || x.ext.entity === 'U')), fresh = here.filter(x => !x.ext), core = EXEC_BREAK === 'noreuse' ? here.filter(x => x.row && !(Number(x.row.id) >= NS.NINJA_BASE)) : [], staged = fresh.filter(x => x.row && Number(x.row.id) >= NS.NINJA_BASE);
  // a Master that is not in the workbook is looked up in the dictionary, as legacy does (createMasterDetail L827-831, L877-879); it must be a table with a window and a tab in it (§12.9)
  const attached = []; model.tables.forEach(tb => { if (!tb.master || tb.master === tb.name || names0[tb.master]) return; const m = NS.outsideMaster(O.db, tb.master);
    if (!m) refuse('the Master of ' + tb.name + ' is ' + tb.master + ', which is neither a table of this workbook nor a table here (Ninja: "Master table does not exist (yet)"); put it in the sheet or name a table that exists. Nothing was written');
    if (!m.tab) refuse('the Master of ' + tb.name + ' is ' + tb.master + ', a table with no window here, so there is no window to put the tab in (Ninja: "Table\'s Window ID not found"). Nothing was written');
    attached.push({ table: tb.name, master: tb.master, window: (O.rows('SELECT name FROM ad_window WHERE ad_window_id=?', [m.win])[0] || {}).name, windowId: m.win }); });
  if (!fresh.length && !reused.length) refuse('every table of the workbook is already in the dictionary and has no master (' + leftAlone.map(x => x.name).join(', ') + '): Ninja leaves such a table as it is, so there is nothing to make. Nothing was written');
  const node = O.rows("SELECT ad_menu_id AS id, description AS d, isactive AS a FROM ad_menu WHERE issummary='Y' AND ad_menu_id>=" + NS.NINJA_BASE + ' AND name=?', [model.bundleName])[0];
  const mark = 'workbook sha256 ' + sha, dry = String(a.dry || '').toUpperCase() === 'Y', withData = String(a.data || '').toUpperCase() !== 'N';
  if (core.length) refuse(core.length + ' table name' + (core.length > 1 ? 's' : '') + ' of the workbook already exist' + (core.length > 1 ? '' : 's') + ' in the dictionary and ' + (core.length > 1 ? 'are' : 'is') + ' not staged here: ' + core.map(x => x.name).join(', ') + '. Nothing was written');
  const again = staged.length === fresh.length && (fresh.length || reused.every(x => O.rows('SELECT 1 AS x FROM ad_tab WHERE ad_table_id=? AND ad_tab_id>=' + NS.NINJA_BASE + " AND isactive='Y'", [x.ext.id]).length)) && node && String(node.d || '').indexOf(mark) >= 0 && staged.every(x => x.row.a === 'Y');
  // a bundle this workbook made and ninja.rollback switched off (§12.11 R5): its rows are switched on again (one group), then the data sheets load as for a new bundle
  const revive = !again && !!node && node.a === 'N' && String(node.d || '').indexOf(mark) >= 0 && staged.length === fresh.length && staged.every(x => x.row.a === 'N') && EXEC_BREAK !== 'norevive';
  if (staged.length && !again && !revive) refuse(staged.length + ' table' + (staged.length > 1 ? 's' : '') + ' of the workbook ' + (staged.length > 1 ? 'are' : 'is') + ' already staged here (' + staged.map(x => x.name).join(', ') + ') and this is not the workbook that staged ' + (staged.length > 1 ? 'them' : 'it') + ' (bundle ' + model.bundleName + ', another sha256, or other tables); changing a staged window is not built yet. Nothing was written');
  // lists: one reference per L# column; a name used twice in the workbook, or already a list reference here, is refused (as mis.add_window refuses it)
  const meta = {}, listAt = {};
  if (!again && !revive) model.tables.forEach(t => {
    const lists = t.columns.filter(c => !c.isStandard && c.listValues && c.listValues.length).map(c => {
      if (listAt[c.name]) refuse('the list ' + c.name + ' is declared on two tables (' + listAt[c.name] + ' and ' + t.name + '); a list reference has one name. Nothing was written'); listAt[c.name] = t.name;
      const clash = O.rows("SELECT ad_reference_id AS id FROM ad_reference WHERE name=? AND validationtype='L'", [c.name])[0];
      if (clash) refuse('a list reference named ' + c.name + ' already exists (AD_Reference ' + clash.id + '); Ninja would reuse one whose name starts with the column name, which is not reproduced here: rename the column of ' + t.name + '. Nothing was written');
      return listItems(c, t.name + '.');
    });
    meta[t.name] = { columns: t.columns, lists };
  });
  // the data sheets, in the workbook's order
  const names = {}; model.tables.forEach(t => { names[t.name] = 1; });
  const sheets = wb.SheetNames.filter(n => DATA_SHEET(n) || (csvT && n === csvT.table)).map(n => {
    const known = names[n] || !!O.rows("SELECT 1 AS x FROM ad_table WHERE tablename=? AND isactive='Y'", [n])[0], grid = known ? sheetGrid(XL, wb.Sheets[n]).map(r => r.map(c => String(c))) : [];
    return { sheet: n, known, grid, rows: Math.max(0, grid.length - 1) };
  });
  const skipped = sheets.filter(s => !s.known).map(s => ({ sheet: s.sheet, why: 'no table of that exact name' + (s.sheet !== s.sheet.trim() ? ' (the sheet\'s name ends in a line break or a space; it is not trimmed to fit)' : '') }));
  const bareList = []; model.tables.forEach(t => t.columns.forEach(c => { if (!c.isStandard && !(c.listValues && c.listValues.length) && listAt[c.name] && listAt[c.name] !== t.name) bareList.push(t.name + '.' + c.name); }));
  const notChecked = ['the display names and the menu\'s place are as the stager leaves them (not yet compared with legacy)'].concat(bareList.length ? [bareList.length + ' column' + (bareList.length > 1 ? 's' : '') + ' named like a list declared on another table ' + (bareList.length > 1 ? 'are' : 'is') + ' plain text, not that list: ' + bareList.join(', ')] : []);
  const shape = model.tables.map(t => ({ table: t.name, master: t.master || null, columns: t.columns.filter(c => !c.isStandard).length, lists: ((meta[t.name] || {}).lists || []).map(l => l.col) }));
  if (reused.length) notChecked.push('a reused table keeps its own rules: a record of ' + reused.map(x => x.name).join(', ') + ' must still fill that table\'s own mandatory columns');
  const out = { bundle: model.bundleName, file: a.file, sha256: sha, sheet: pick.name, tables: shape, attached: EXEC_BREAK === 'noattach' ? [] : attached, reused: reused.map(x => ({ table: x.ext.name, entityType: x.ext.entity, why: 'the dictionary already holds it: the workbook\'s columns are added to it and it gets a tab here' })), leftAlone: leftAlone.map(x => ({ table: x.ext.name, why: 'the dictionary already holds it and the workbook gives it no master: Ninja leaves it as it is' })), dataSheets: sheets.filter(s => s.known).map(s => ({ sheet: s.sheet, rows: s.rows })), skipped, notChecked };
  if (csvT) out.csv = csvT.report;
  if (dry) { say('ninja_exec DRY bundle=' + model.bundleName + ' tables=' + shape.length + ' data_sheets=' + out.dataSheets.length + ' skipped=' + skipped.length + ' sha256=' + sha.slice(0, 12)); return Object.assign(out, { dry: true, alreadyStaged: !!again, ops: [] }); }
  if (again) { say('ninja_exec ALREADY bundle=' + model.bundleName + ' tables=' + shape.length + ' sha256=' + sha.slice(0, 12) + ' ops=0'); return Object.assign(out, { alreadyStaged: true, dataSheets: [], opSummary: {}, ops: 0, summary: 'this workbook is already staged (' + shape.length + ' tables); nothing was written' }); }
  if (EXEC_BREAK === 'nodetail') model.tables.forEach(t => { t.master = ''; });
  // a .csv is ONE transaction, as legacy's (processCSV: handleModel and the INSERTs share trxName; a failing line rolls the model back too): the groups are held until the rows load
  if (csvT) { O.db.run('SAVEPOINT ninja_csv'); O.defer = []; }
  const S = revive ? await reviveBundle(O, model.bundleName, model.tables.map(t => t.name)) : await stageAtDoor(O, model, { scope: (tn) => tn, bundleScope: 'bundle:' + model.bundleName, meta, nodeDescription: 'Ninja bundle: ' + model.bundleName + ' (' + mark + '; tables ' + model.tables.map(t => t.name).join(',') + ')' });
  out.windows = S.made.ad_window.map(w => ({ id: w.ad_window_id, name: w.name })); out.detailTabs = S.counts.details || 0; out.opSummary = sum(S.res); out.ops = S.res.length; out.tablesMade = S.tables.length;
  const loads = [];
  if (withData && EXEC_BREAK !== 'nodata') for (const s of sheets.filter(x => x.known)) {
    if (s.rows < 1) { loads.push({ sheet: s.sheet, rows: 0, loaded: 0, why: 'the sheet has no rows' }); continue; }
    let K, L; try { K = kindRef(O, s.sheet); L = await runLoader(O, K, s.grid); } catch (e) { loads.push({ sheet: s.sheet, rows: s.rows, loaded: 0, why: e.message }); continue; }
    const badRows = Object.keys(L.bad).map(Number).filter(n => n > 0).sort((x, y) => x - y);
    if (!L.r || !L.r.ok) { loads.push({ sheet: s.sheet, rows: s.rows, loaded: 0, why: badRows.length ? badRows.length + ' of ' + s.rows + ' rows are rejected (the loader is all or nothing)' : String(L.r && L.r.summary || 'the loader gave no answer'), rejected: badRows.slice(0, 20).map(n => ({ row: n, why: L.bad[n] })), unplaced: L.bad[0] || [] }); continue; }
    const res = persistGroup(O, L.tx.groupOps()); loads.push({ sheet: s.sheet, rows: s.rows, loaded: res.filter(o => o.table === K.table && o.op_type === 'CRUD_CREATE').length, ops: res.length });
  }
  out.dataSheets = withData ? loads : []; if (!withData) out.notChecked.push('data=N: the data sheets were left out');
  if (csvT) {
    const bad = loads.filter(l => !(l.loaded > 0) && l.rows > 0)[0];
    if (bad && CSV_BREAK !== 'keepmodel') { O.db.run('ROLLBACK TO ninja_csv'); O.db.run('RELEASE ninja_csv'); O.defer = null; refuse('nothing was written: the table was not made because its lines do not load (' + bad.why + (bad.rejected && bad.rejected.length ? ': ' + bad.rejected.slice(0, 5).map(r => 'line ' + r.row + ' ' + r.why.join(' | ')).join('; ') : '') + '). Legacy Ninja makes the table and its lines in one transaction'); }
    O.db.run('RELEASE ninja_csv'); const held = O.defer; O.defer = null; LS.append(O.opfile, held); held.forEach(o => O.ops.push(o));
  }
  const mem = process.memoryUsage();
  say('ninja_exec bundle=' + model.bundleName + ' tables=' + shape.length + ' windows=' + out.windows.length + ' detail_tabs=' + out.detailTabs + ' ops=' + out.ops + ' ' + JSON.stringify(out.opSummary) + ' tables_made=' + out.tablesMade + ' data=' + loads.map(l => l.sheet.trim() + ':' + l.loaded + '/' + l.rows).join(',') + ' skipped=' + skipped.length + ' sha256=' + sha.slice(0, 12) + ' ms=' + (Date.now() - t0) + ' rss_mb=' + Math.round(mem.rss / 1048576) + ' heap_mb=' + Math.round(mem.heapUsed / 1048576));
  out.ms = Date.now() - t0;
  return out;
}
// ── ninja.workflow (bim-compiler prompts/ERP_MIS_WINDOW_FROM_CSV.md §12.3): the document columns on ONE staged table. It reads the dictionary to see what is there and adds only what is missing.
// The five columns and their values are legacy Ninja's (NinjaProcessor.addWorkflowStructureColumns L365-401); the two list references are found by NAME, as that routine finds them.
// A feature column or field made after staging takes an id in its own range (the stager's ranges are index-derived and must stay free for the next model).
const WF_BREAK = process.env.NINJAWF_BREAK || '';   // W-NINJA-WORKFLOW falsifiers: nodefault | again
const WF_COLS = [{ name: 'DocStatus', ref: 17, list: '_Document Status', def: 'DR', len: 2 }, { name: 'DocAction', ref: 28, list: '_Document Action', def: 'CO', len: 2 }, { name: 'Processed', ref: 20, def: 'N', len: 1 }, { name: 'DocumentNo', ref: 10, len: 30 }, { name: 'IsApproved', ref: 20, def: 'N', len: 1 }];
async function workflowOn(O, tn, dry) {   // the one function: ninja.workflow, and mis.add_window workflow=Y after its staging
  const NS = require(path.join(ROOT, 'erp', 'ninja_stage.js')), PG = require(path.join(ROOT, 'erp', 'pipo_packgen.js'));
  if (typeof globalThis.crypto === 'undefined') globalThis.crypto = require('crypto').webcrypto;
  const T = O.rows("SELECT ad_table_id AS id, tablename AS tn FROM ad_table WHERE lower(tablename)=lower(?) AND isactive='Y' ORDER BY ad_table_id DESC", [tn])[0];
  if (!T) refuse('no table named ' + tn + ' here. Nothing was written');
  if (!(Number(T.id) >= NS.NINJA_BASE)) refuse(T.tn + ' is not a table a Ninja line made here (it belongs to the dictionary that came with the system); ninja.workflow works on a staged table only. Nothing was written');
  const tabs = O.rows("SELECT ad_tab_id AS id FROM ad_tab WHERE ad_table_id=? AND isactive='Y' ORDER BY ad_tab_id", [T.id]);
  if (!tabs.length) refuse(T.tn + ' has no window, so there is nowhere to show the document columns. Nothing was written');
  const refId = {}; WF_COLS.filter(c => c.list).forEach(c => { const r = O.rows('SELECT ad_reference_id AS id FROM ad_reference WHERE name=?', [c.list])[0]; if (!r) refuse('the list reference "' + c.list + '" is not in this dictionary, so ' + c.name + ' cannot be made as legacy makes it. Nothing was written'); refId[c.name] = r.id; });
  const has = {}, hasCol = (t, c) => (has[t] || (has[t] = O.rows('PRAGMA table_info(' + t + ')').map(x => x.name.toLowerCase()))).indexOf(c) >= 0;
  const next = (t, base) => { const m = O.rows('SELECT max(' + t + '_id) AS m FROM ' + t + ' WHERE ' + t + '_id>=' + base + ' AND ' + t + '_id<' + (base + 100000))[0]; return Math.max(base, Number(m && m.m || 0) + 1); };
  let colId = next('ad_column', NS.NINJA_BASE + 600000), fldId = next('ad_field', NS.NINJA_BASE + 700000);
  const uu = (t, key) => PG.uuidV5('ninja/' + T.tn + '/' + t + '/' + key), ops = [], added = [], corrected = [], fieldsAdded = [], colOf = {};
  for (const c of WF_COLS) {
    const cur = O.rows("SELECT * FROM ad_column WHERE ad_table_id=? AND lower(columnname)=lower(?) AND isactive='Y'", [T.id, c.name])[0];
    const want = { ad_reference_id: c.ref, ad_reference_value_id: c.list ? refId[c.name] : null, defaultvalue: WF_BREAK === 'nodefault' ? null : (c.def == null ? null : c.def), fieldlength: c.len };
    if (!cur) {
      const f = { ad_column_id: colId, ad_table_id: T.id, columnname: c.name, name: c.name, ad_reference_id: c.ref, fieldlength: c.len };
      if (want.ad_reference_value_id != null) f.ad_reference_value_id = want.ad_reference_value_id; if (want.defaultvalue != null) f.defaultvalue = want.defaultvalue;
      if (hasCol('ad_column', 'ad_column_uu')) f.ad_column_uu = await uu('ad_column', c.name);
      ops.push({ op_type: 'CRUD_CREATE', table: 'ad_column', idCol: 'ad_column_id', fields: dictRow(O, 'ad_column', f) }); colOf[c.name] = colId++; added.push(c.name);
    } else {
      colOf[c.name] = cur.ad_column_id; const ch = {};
      Object.keys(want).forEach(k => { if (k === 'fieldlength') return; const o = cur[k] == null || cur[k] === '' ? null : cur[k]; if (String(o) !== String(want[k]) && want[k] != null) ch[k] = { old: o, new: want[k] }; });   // a column staged without its list or default (mis.add_window workflow=Y before this step) is corrected, never widened
      if (Object.keys(ch).length) { ops.push({ op_type: 'CRUD_UPDATE', table: 'ad_column', idCol: 'ad_column_id', id: cur.ad_column_id, changes: ch }); corrected.push(c.name + ' (' + Object.keys(ch).join(', ') + ')'); }
    }
  }
  for (const tab of tabs) {   // a field on every tab that shows the table
    let seq = Number((O.rows('SELECT max(seqno) AS m FROM ad_field WHERE ad_tab_id=?', [tab.id])[0] || {}).m || 0);
    for (const c of WF_COLS) {
      if (O.rows("SELECT 1 AS x FROM ad_field f JOIN ad_column cc ON cc.ad_column_id=f.ad_column_id WHERE f.ad_tab_id=? AND lower(cc.columnname)=lower(?) AND f.isactive='Y'", [tab.id, c.name]).length) continue;
      seq += 10; const f = { ad_field_id: fldId++, ad_tab_id: tab.id, ad_column_id: colOf[c.name], name: c.name, seqno: seq, seqnogrid: seq, columnspan: 2, iscentrallymaintained: 'N', isreadonly: /^(DocStatus|Processed|IsApproved)$/.test(c.name) ? 'Y' : 'N' };   // TabCreateFields :150-233
      if (hasCol('ad_field', 'ad_field_uu')) f.ad_field_uu = await uu('ad_field', tab.id + '/' + c.name);
      ops.push({ op_type: 'CRUD_CREATE', table: 'ad_field', idCol: 'ad_field_id', fields: dictRow(O, 'ad_field', f) }); fieldsAdded.push(tab.id + ':' + c.name);
    }
  }
  const notMade = ['the AD_Workflow, its nodes and the AD_Process the older Ninja makes (this dictionary has no table to hold the first two yet; the engine\'s direct path is the same Start → Prepare → Complete)'];   // the document class is the generic one (model_layer genericDocAction, bim-compiler prompts/CLI_ERP_IVR.md §34)
  const out = { table: T.tn, added, corrected, fields: fieldsAdded.length, notMade };
  if (WF_BREAK === 'again' && !ops.length) { ops.push({ op_type: 'CRUD_UPDATE', table: 'ad_table', idCol: 'ad_table_id', id: T.id, changes: { description: { old: null, new: 'Ninja: ' + T.tn } } }); }
  if (dry) return Object.assign(out, { dry: true, rowsToFill: 0, ops: [] });
  if (!ops.length) { say('ninja_workflow ALREADY table=' + T.tn + ' ops=0'); return Object.assign(out, { alreadyDone: true, rowsFilled: 0, opSummary: {}, ops: 0, summary: T.tn + ' has the document columns already; nothing was written' }); }
  const res = persistGroup(O, ops); ensureTables(O);
  // the records that are already there take the defaults a new one would get (DocStatus DR, DocAction CO, Processed N, IsApproved N), where empty
  const key = (O.rows("SELECT columnname AS c FROM ad_column WHERE ad_table_id=? AND iskey='Y' AND isactive='Y'", [T.id])[0] || {}).c, fill = [];
  if (key && WF_BREAK !== 'nodefault') O.rows('SELECT * FROM ' + T.tn).forEach(r => { const ch = {}; WF_COLS.filter(c => c.def != null).forEach(c => { const v = r[c.name.toLowerCase()]; if (v == null || v === '') ch[c.name.toLowerCase()] = { old: null, new: c.def }; }); if (Object.keys(ch).length) fill.push({ op_type: 'CRUD_UPDATE', table: T.tn.toLowerCase(), idCol: key.toLowerCase(), id: r[key.toLowerCase()], changes: ch }); });
  const res2 = fill.length ? persistGroup(O, fill) : [];
  say('ninja_workflow table=' + T.tn + ' added=' + added.join(',') + ' corrected=' + corrected.join(';') + ' fields=' + fieldsAdded.length + ' rows_filled=' + res2.length + ' ops=' + (res.length + res2.length));
  return Object.assign(out, { rowsFilled: res2.length, opSummary: sum(res.concat(res2)), ops: res.length + res2.length });
}
async function ninjaWorkflow(O, a) {
  if (!a.table) refuse('--table is required (a table a Ninja line made here)');
  return workflowOn(O, String(a.table), String(a.dry || '').toUpperCase() === 'Y');
}
// ── ninja.rollback (bim-compiler prompts/ERP_MIS_WINDOW_FROM_CSV.md §12.11): undo ONE staged bundle. The stager's rollbackModel says what goes off (it switches rows off, never deletes); it is run inside a savepoint, the rows it
// switched are read back as CRUD_UPDATE ops, the savepoint is undone, and the ops are written as ONE group (so the log replays it and the door's undo brings it back). Legacy DeleteModel's rule: a table that holds rows blocks it.
const ROLL_BREAK = process.env.NINJAROLL_BREAK || '';   // W-NINJA-ROLLBACK falsifiers: keepmenu | nodatacheck | blanket
async function reviveBundle(O, name, tnames) {   // the inverse of ninjaRollback, from the table names the bundle's node carries: the Ninja-range rows of those tables, their tabs, fields, windows and menu entries, and the node, switched on (ONE group)
  const NS = require(path.join(ROOT, 'erp', 'ninja_stage.js')), B = NS.NINJA_BASE, ids = (t) => { const m = {}; O.rows('SELECT ' + t + '_id AS id, isactive AS a FROM ' + t + ' WHERE ' + t + '_id>=' + B).forEach(r => { m[r.id] = r.a; }); return m; };
  const before = {}; AD_STAGED.forEach(t => { before[t] = ids(t); }); const ops = [];
  const tids = tnames.map(n => (O.rows('SELECT ad_table_id AS id FROM ad_table WHERE lower(tablename)=lower(?) ORDER BY ad_table_id DESC', [n])[0] || {}).id).filter(x => x != null), inT = '(' + (tids.join(',') || '0') + ')';
  O.db.run('SAVEPOINT revive'); try {
    O.db.run("UPDATE ad_table SET isactive='Y' WHERE ad_table_id IN " + inT + ' AND ad_table_id>=' + B);
    O.db.run("UPDATE ad_column SET isactive='Y' WHERE ad_table_id IN " + inT + ' AND ad_column_id>=' + B);
    O.db.run("UPDATE ad_field SET isactive='Y' WHERE ad_field_id>=" + B + ' AND ad_tab_id IN (SELECT ad_tab_id FROM ad_tab WHERE ad_table_id IN ' + inT + ' AND ad_tab_id>=' + B + ')');
    O.db.run("UPDATE ad_window SET isactive='Y' WHERE ad_window_id>=" + B + ' AND ad_window_id IN (SELECT ad_window_id FROM ad_tab WHERE ad_table_id IN ' + inT + ' AND ad_tab_id>=' + B + ')');
    O.db.run("UPDATE ad_tab SET isactive='Y' WHERE ad_table_id IN " + inT + ' AND ad_tab_id>=' + B);
    O.db.run("UPDATE ad_menu SET isactive='Y' WHERE ad_menu_id>=" + B + ' AND ad_window_id IN (SELECT ad_window_id FROM ad_tab WHERE ad_table_id IN ' + inT + ' AND ad_tab_id>=' + B + ')');
    O.db.run("UPDATE ad_menu SET isactive='Y' WHERE issummary='Y' AND ad_menu_id>=" + B + " AND name='" + String(name).replace(/'/g, "''") + "'");
    AD_STAGED.forEach(t => { const now = ids(t); Object.keys(now).forEach(id => { if (before[t][id] === 'N' && now[id] === 'Y') ops.push({ op_type: 'CRUD_UPDATE', table: t, idCol: t + '_id', id: Number(id), changes: { isactive: { old: 'N', new: 'Y' } } }); }); });
  } finally { O.db.run('ROLLBACK TO revive'); O.db.run('RELEASE revive'); }
  const res = persistGroup(O, ops); ensureTables(O); say('ninja_exec REVIVE bundle=' + name + ' ops=' + res.length);
  return { made: { ad_window: res.filter(o => o.table === 'ad_window').map(o => ({ ad_window_id: o.id, name: (O.rows('SELECT name FROM ad_window WHERE ad_window_id=?', [o.id])[0] || {}).name })) }, counts: { details: 0 }, res, tables: tids };
}
async function ninjaRollback(O, a) {
  const NS = require(path.join(ROOT, 'erp', 'ninja_stage.js')), name = String(a.bundle || '').trim(), dry = String(a.dry || '').toUpperCase() === 'Y';
  if (!name) refuse('--bundle is required: the name of a bundle a Ninja workbook made (legacy Ninja: "Choose something!"; a rollback of every bundle is not offered). Nothing was written');
  const node = O.rows("SELECT ad_menu_id AS id, description AS d FROM ad_menu WHERE issummary='Y' AND ad_menu_id>=" + NS.NINJA_BASE + ' AND name=?', [name])[0];
  if (!node) refuse('no staged bundle is named ' + name + ' here. Nothing was written');
  const named = (/; tables ([^)]*)\)/.exec(String(node.d || '')) || [])[1], names = named ? named.split(',') : null;   // the node carries the tables the workbook made (a table attached to another window is only found this way)
  const tabs = names ? O.rows('SELECT DISTINCT t.ad_table_id AS id, tb.tablename AS tn FROM ad_tab t JOIN ad_table tb ON tb.ad_table_id=t.ad_table_id WHERE t.ad_tab_id>=' + NS.NINJA_BASE + ' AND lower(tb.tablename) IN (' + names.map(() => 'lower(?)').join(',') + ')', names) : O.rows('SELECT DISTINCT t.ad_table_id AS id, tb.tablename AS tn FROM ad_menu s JOIN ad_treenodemm n ON n.parent_id=s.ad_menu_id JOIN ad_menu l ON l.ad_menu_id=n.node_id JOIN ad_tab t ON t.ad_window_id=l.ad_window_id JOIN ad_table tb ON tb.ad_table_id=t.ad_table_id' +
    " WHERE s.issummary='Y' AND s.ad_menu_id>=" + NS.NINJA_BASE + ' AND s.name=? AND t.ad_tab_id>=' + NS.NINJA_BASE, [name]);
  const own = tabs.filter(t => Number(t.id) >= NS.NINJA_BASE), held = [];   // legacy DeleteModel: "ERROR <table> HAS DATA! DELETE THEM FIRST"
  if (ROLL_BREAK !== 'nodatacheck') own.forEach(t => { let n = 0; try { n = Number((O.rows('SELECT COUNT(*) AS n FROM ' + t.tn)[0] || {}).n || 0); } catch (e) { n = 0; } if (n > 0) held.push({ table: t.tn, rows: n }); });
  if (held.length) refuse(held.map(h => h.table + ' has ' + h.rows + ' record' + (h.rows > 1 ? 's' : '')).join(', ') + ': delete them first (legacy Ninja: "HAS DATA! DELETE THEM FIRST"). Nothing was written');
  const ids = (t) => { const m = {}; O.rows('SELECT ' + t + '_id AS id, isactive AS a FROM ' + t + ' WHERE ' + t + '_id>=' + NS.NINJA_BASE).forEach(r => { m[r.id] = r.a; }); return m; };
  const before = {}; AD_STAGED.forEach(t => { before[t] = ids(t); }); const ops = [], log = console.log; console.log = () => {};
  O.db.run('SAVEPOINT rollb'); try {
    NS.rollbackModel(O.db, names ? { bundleName: name, tables: names.map(n => ({ name: n })) } : name);
    if (ROLL_BREAK === 'blanket') O.db.run("UPDATE ad_table SET isactive='N' WHERE ad_table_id>=" + NS.NINJA_BASE);
    AD_STAGED.forEach(t => { const now = ids(t); Object.keys(now).forEach(id => { if (before[t][id] === 'Y' && now[id] === 'N') ops.push({ op_type: 'CRUD_UPDATE', table: t, idCol: t + '_id', id: Number(id), changes: { isactive: { old: 'Y', new: 'N' } } }); }); });
  } finally { O.db.run('ROLLBACK TO rollb'); O.db.run('RELEASE rollb'); console.log = log; }
  const kept = ROLL_BREAK === 'keepmenu' ? ops.filter(o => o.table !== 'ad_menu') : ops, out = { bundle: name, tables: own.map(t => t.tn), attachedTo: tabs.filter(t => Number(t.id) < NS.NINJA_BASE).map(t => t.tn), opSummary: sum(kept), ops: kept.length,
    notMade: ['legacy Ninja deletes the rows of the dictionary; here they are switched off (the log keeps its history and the undo of this group brings the bundle back)'] };
  if (dry) { say('ninja_rollback DRY bundle=' + name + ' would_switch_off=' + kept.length + ' ' + JSON.stringify(out.opSummary)); return Object.assign(out, { dry: true, ops: 0, wouldSwitchOff: kept.length }); }
  if (!kept.length) { say('ninja_rollback ALREADY bundle=' + name + ' ops=0'); return Object.assign(out, { alreadyDone: true, ops: 0, opSummary: {}, summary: name + ' is rolled back already; nothing was written' }); }
  const res = persistGroup(O, kept); say('ninja_rollback bundle=' + name + ' ops=' + res.length + ' ' + JSON.stringify(sum(res)));
  return Object.assign(out, { opSummary: sum(res), ops: res.length, summary: name + ' is rolled back: ' + res.length + ' dictionary rows switched off' });
}
// ── ninja.export (§12.11): the model of a staged bundle, window or table written back as the workbook ninja.exec reads. The model only (as legacy NinjaExporter): the rows are not written. One reader of the dictionary (the stager's extractModel),
// one writer (ninja_export.modelToWorkbook); the list values are read from the table's list reference and written as L#Name=VALUE=Name/…
const EXP_BREAK = process.env.NINJAEXPORT_BREAK || '';   // W-NINJA-EXPORT falsifiers: nomaster | nolists
async function ninjaExport(O, a) {
  const NS = require(path.join(ROOT, 'erp', 'ninja_stage.js')), NX = require(path.join(ROOT, 'erp', 'ninja_export.js')), XL = require(path.join(ROOT, 'erp', 'xlsx.mini.min.js'));
  const sel = ['bundle', 'window', 'table'].filter(k => a[k]);
  if (!sel.length) refuse('name one thing to export: bundle=, window= or table= (legacy Ninja: "Don\'t ever reverse everything. Choose something!"). Nothing was written');
  if (sel.length > 1) refuse('name only one of bundle=, window=, table=. Nothing was written');
  if (!a.file) refuse('--file is required (the workbook to write, .xlsx)');
  if (!/\.xlsx$/i.test(String(a.file))) refuse('the file must end in .xlsx: ' + a.file);
  const base = process.cwd(), abs = path.resolve(base, String(a.file)), rel = path.relative(base, abs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) refuse('the file must be in the folder the line is run from (' + base + '); "' + a.file + '" leaves it. Nothing was written');
  if (fs.existsSync(abs)) refuse(a.file + ' exists already and is never overwritten. Nothing was written');
  let wins = [], bundle = '', listed = null;
  if (a.bundle) {
    const node = O.rows("SELECT ad_menu_id AS id, name, description AS d FROM ad_menu WHERE issummary='Y' AND isactive='Y' AND ad_menu_id>=" + NS.NINJA_BASE + ' AND name=?', [String(a.bundle)])[0];
    if (!node) refuse('no active staged bundle is named ' + a.bundle + ' here. Nothing was written'); bundle = node.name;
    wins = O.rows('SELECT DISTINCT l.ad_window_id AS w FROM ad_treenodemm n JOIN ad_menu l ON l.ad_menu_id=n.node_id WHERE n.parent_id=? AND l.isactive=\'Y\' AND l.ad_window_id IS NOT NULL ORDER BY l.ad_menu_id', [node.id]).map(r => Number(r.w));
    const nm = (/; tables ([^)]*)\)/.exec(String(node.d || '')) || [])[1]; if (nm) { listed = nm.split(',').map(x => x.toLowerCase()); O.rows('SELECT DISTINCT t.ad_window_id AS w FROM ad_tab t JOIN ad_table tb ON tb.ad_table_id=t.ad_table_id WHERE t.isactive=\'Y\' AND t.ad_tab_id>=' + NS.NINJA_BASE + ' AND lower(tb.tablename) IN (' + listed.map(() => '?').join(',') + ')', listed).forEach(r => { if (wins.indexOf(Number(r.w)) < 0) wins.push(Number(r.w)); }); }   // a table attached to another window is found by the names the node carries
  } else if (a.window) {
    const w = O.rows("SELECT ad_window_id AS w, name FROM ad_window WHERE isactive='Y' AND ad_window_id>=" + NS.NINJA_BASE + ' AND (ad_window_id=? OR lower(name)=lower(?))', [Number(a.window) || -1, String(a.window)])[0];
    if (!w) refuse('no window of a Ninja bundle is named or numbered ' + a.window + ' (a window that came with the system is the system\'s own model). Nothing was written'); wins = [Number(w.w)];
  } else {
    const T = O.rows("SELECT ad_table_id AS id, tablename AS tn FROM ad_table WHERE lower(tablename)=lower(?) AND isactive='Y' ORDER BY ad_table_id DESC", [String(a.table)])[0];
    if (!T) refuse('no table named ' + a.table + ' here. Nothing was written');
    if (!(Number(T.id) >= NS.NINJA_BASE)) refuse(T.tn + ' came with the system: its model is the system\'s own, not a Ninja one. Nothing was written');
    wins = O.rows("SELECT DISTINCT ad_window_id AS w FROM ad_tab WHERE ad_table_id=? AND isactive='Y' AND ad_tab_id>=" + NS.NINJA_BASE, [T.id]).map(r => Number(r.w));
  }
  if (!wins.length) refuse('nothing to export: no window found. Nothing was written');
  const model = { bundleName: bundle, tables: [] }, seen = {};
  wins.forEach(w => { const m = NS.extractModel(O.db, w); if (!m) return; if (!model.bundleName) model.bundleName = m.bundleName; m.tables.forEach(t => { if (!seen[t.name.toLowerCase()]) { seen[t.name.toLowerCase()] = 1; model.tables.push(t); } }); });
  if (listed) model.tables = model.tables.filter(t => listed.indexOf(t.name.toLowerCase()) >= 0).sort((x, y) => listed.indexOf(x.name.toLowerCase()) - listed.indexOf(y.name.toLowerCase()));
  if (a.table) { const keep = String(a.table).toLowerCase(); model.tables = model.tables.filter(t => t.name.toLowerCase() === keep); }
  if (!model.tables.length) refuse('the dictionary holds no model for that. Nothing was written');
  let nLists = 0;
  model.tables.forEach(t => {   // the list values of the table's list columns (extractModel does not carry them)
    t.columns.forEach(c => { if (Number(c.refId) !== 17 || EXP_BREAK === 'nolists') return;
      const rv = O.rows('SELECT c.ad_reference_value_id AS r FROM ad_column c JOIN ad_table tb ON tb.ad_table_id=c.ad_table_id WHERE lower(tb.tablename)=lower(?) AND c.columnname=? AND c.isactive=\'Y\'', [t.name, c.name])[0];
      if (rv && rv.r != null) { const items = O.rows("SELECT value AS v, name AS n FROM ad_ref_list WHERE ad_reference_id=? AND isactive='Y' ORDER BY ad_ref_list_id", [rv.r]); if (items.length) { items.forEach(i => { if (/[=\/,]/.test(i.v + i.n)) refuse('the list of ' + t.name + '.' + c.name + ' has a value or name with = / or , (' + i.v + '=' + i.n + '): the sheet\'s grammar cannot carry it. Nothing was written'); }); c.listItems = items.map(i => (i.v === String(i.n).substring(0, String(i.n).length < 2 ? 1 : 2) ? i.n : i.v + '=' + i.n)); nLists++; } } });
    if (EXP_BREAK === 'nomaster') t.master = null;
  });
  const wb = NX.modelToWorkbook(model, XL); fs.writeFileSync(abs, Buffer.from(XL.write(wb, { bookType: 'xlsx', type: 'array' })));
  say('ninja_export ' + (a.bundle ? 'bundle=' + a.bundle : a.window ? 'window=' + a.window : 'table=' + a.table) + ' tables=' + model.tables.length + ' lists=' + nLists + ' file=' + a.file);
  return { file: a.file, bundle: model.bundleName, tables: model.tables.map(t => ({ table: t.name, master: t.master || null, columns: t.columns.length })), lists: nLists, ops: 0,
    notMade: ['the rows are not written (legacy NinjaExporter writes the model only)', 'validation rules, display logic and callouts are not carried (the stager never wrote them into the model)'], summary: 'wrote the model of ' + model.tables.length + ' table' + (model.tables.length > 1 ? 's' : '') + ' to ' + a.file };
}
// ── mis.diff (bim-compiler prompts/ERP_MIS_WINDOW_FROM_CSV.md §12.13): a CSV against the table it would be loaded into: which lines are new, which differ (old and new value), which are the same, which records of the table the sheet does not mention.
// READ ONLY. The key is the kind's number column as mis.update reads it (DocumentNo, else Name, else Value) or key=<column>; a lookup header (X_ID, or X_ID>Alt) is compared by the NAME (or the Alt column) of the record the stored id points at, the way the loader reads the cell.
const DIFF_BREAK = process.env.MISDIFF_BREAK || '';   // W-MIS-DIFF falsifiers: nokey | nonumeric | writes
// ── mis.menu (bim-compiler prompts/CLI_ERP_IVR.md §21): the menu as the page builds it — erp/ad_parser.js getMenuTree + erp/idmp_session.js scopeMenu with the role's grant sets
// (idempiere.html buildMenu L1613-1622). Nothing re-derived here: this only adds, for a window leaf, the kind its first tab shows (what the list screen opens on), and the find filter.
const MENU_BREAK = process.env.MENU_BREAK || '';   // W-MIS-MENU falsifiers: noscope | wrongtab
// the role's menu tree, as the page renders it (ad_parser.getMenuTree + idmp_session.scopeMenu); no role = the whole tree. menuOf walks it; ask takes its P/R leaves (CLI_ERP_IVR §60)
function roleMenu(O, roleArg) {
  const quiet = (f) => { const log = console.log; console.log = (...x) => say(x.join(' ')); try { return f(); } finally { console.log = log; } };   // the modules' § lines go to stderr; stdout is the answer
  const ADP = quiet(() => require(path.join(ROOT, 'erp', 'ad_parser.js'))), SES = quiet(() => require(path.join(ROOT, 'erp', 'idmp_session.js'))), AC = require(path.join(ROOT, 'erp', 'ad_access.js'));
  // idmp_session finds the MRole port as window.AdAccess (its page hook, L42); the page loads ad_access.js first. Here the same module is lent for these calls only, and taken back.
  const withAccess = (f) => quiet(() => { const had = Object.prototype.hasOwnProperty.call(globalThis, 'window'), w0 = globalThis.window; globalThis.window = Object.assign({}, had ? w0 : {}, { AdAccess: AC }); try { return f(); } finally { if (had) globalThis.window = w0; else delete globalThis.window; } });
  let role = null;
  if (roleArg != null) { role = O.rows('SELECT ad_role_id AS id, name FROM ad_role WHERE ad_role_id=?', [Number(roleArg)])[0]; if (!role) refuse('unknown role ' + roleArg + ': no AD_Role with that id'); }
  const roots = quiet(() => ADP.getMenuTree(O.db));
  const tree = role && MENU_BREAK !== 'noscope' ? withAccess(() => SES.scopeMenu(roots, SES.accessibleWindows(O.db, role.id), SES.accessibleProcesses(O.db, role.id), SES.accessibleForms(O.db, role.id))).tree : roots;
  return { role, tree };
}
function menuOf(O, a) {
  const { role, tree } = roleMenu(O, a.role);
  const tabOf = {}, kindOf = (w) => { if (w == null) return null; if (w in tabOf) return tabOf[w];
    const ts = OC.windowTabs(O.rows, Number(w)), r = MENU_BREAK === 'wrongtab' ? ts[ts.length - 1] : ts[0]; return (tabOf[w] = r ? r.tablename : null); };   // the window's first tab in THE window order (object_cli windowTabs); wrongtab = its last
  let leaves = 0, folders = 0, windows = 0;
  const slim = (n) => { const kids = (n.children || []).map(slim).filter(Boolean), folder = n.isSummary || kids.length > 0;
    if (folder) { if (!kids.length) return null; folders++; return { id: n.id, name: n.name, isSummary: true, children: kids }; }
    leaves++; if (n.action === 'W') windows++; return { id: n.id, name: n.name, action: n.action, windowId: n.windowId == null ? null : Number(n.windowId), processId: n.processId == null ? null : Number(n.processId), formId: n.formId == null ? null : Number(n.formId), kind: n.action === 'W' ? kindOf(n.windowId) : null }; };
  const out = { role: role ? { id: role.id, name: role.name } : null, tree: tree.map(slim).filter(Boolean) };
  out.leaves = leaves; out.folders = folders; out.windows = windows;
  if (a.find != null && String(a.find).trim()) {
    const t = String(a.find).trim().toLowerCase(), items = [];
    const walk = (n, p) => { if (n.children) n.children.forEach(c => walk(c, p.concat(n.name))); else if (String(n.name).toLowerCase().indexOf(t) >= 0) items.push(Object.assign({ path: p.join(' > ') }, n)); };
    out.tree.forEach(n => walk(n, [])); out.find = String(a.find); out.items = items;
    out.summary = items.length + ' menu entr' + (items.length === 1 ? 'y' : 'ies') + ' match "' + a.find + '"' + (role ? ' for role ' + role.name : '');
  } else out.summary = 'the menu: ' + folders + ' folders, ' + leaves + ' entries (' + windows + ' windows)' + (role ? ' that role ' + role.name + ' may open' : ', no role filter');
  say('menu role=' + (role ? role.id : 'none') + ' folders=' + folders + ' leaves=' + leaves + ' windows=' + windows + (out.items ? ' find=' + JSON.stringify(out.find) + ' items=' + out.items.length : '') + (MENU_BREAK ? ' BREAK=' + MENU_BREAK : ''));
  return out;
}
function misDiff(O, a) {
  if (!a.kind) refuse('--kind is required'); if (!a.file) refuse('--file is required (a .csv)');
  if (!/\.csv$/i.test(String(a.file))) refuse('the file must be a .csv: ' + a.file);
  const K = kindRef(O, a.kind); let text; try { text = fs.readFileSync(a.file, 'utf8'); } catch (e) { refuse('cannot read ' + a.file + ': ' + (e.code || e.message)); }
  const XL = require(path.join(ROOT, 'erp', 'xlsx.mini.min.js')), wb0 = XL.read(text, { type: 'string', raw: true });
  const grid = XL.utils.sheet_to_json(wb0.Sheets[wb0.SheetNames[0]], { header: 1, raw: true, defval: '' }).map(r => r.map(c => String(c)));
  if (grid.length < 2) refuse('the file has no rows: ' + a.file + ' (a header line and at least one data line)');
  const dcols = O.rows("SELECT columnname, ad_reference_id AS r FROM ad_column WHERE ad_table_id=? AND isactive='Y'", [K.id]), colOf = (n) => dcols.filter(c => c.columnname.toLowerCase() === n.toLowerCase())[0];
  const heads = grid[0].map(h => { const m = /^([A-Za-z_]\w*)(?:>([A-Za-z_]\w*))?$/.exec(h.trim()); if (!m) refuse('the header "' + h + '" is not a column name (Column or Column>Alt)'); const c = colOf(m[1]); if (!c) refuse('the header ' + m[1] + ' is not a column of ' + K.name + ' (nothing was compared)'); return { col: c.columnname.toLowerCase(), name: c.columnname, ref: Number(c.r), alt: m[2] || null }; });
  const keyName = a.key ? String(a.key) : K.numCol; if (!keyName) refuse(K.name + ' has no DocumentNo, Name or Value column to match by; give key=<column of the file>');
  const ki = heads.findIndex(h => h.col === keyName.toLowerCase()); if (ki < 0) refuse('the key column ' + keyName + ' is not in the file\'s header; the lines cannot be matched. Nothing was compared');
  const lk = {}, shown = (h, v) => {   // a stored lookup id read as the name the sheet would hold
    if (v == null || v === '') return ''; if (!(h.name.slice(-3).toLowerCase() === '_id' && h.ref !== 13 && /^[0-9]+$/.test(String(v)))) return String(v);
    const tn = h.name.slice(0, -3), kk = h.name.toLowerCase() + '|' + h.alt + '|' + v; if (kk in lk) return lk[kk];
    const alt = h.alt || 'Name'; let r = null; try { r = O.rows('SELECT ' + alt + ' AS x FROM ' + tn + ' WHERE ' + h.name + '=?', [v])[0]; } catch (e) { r = null; } return (lk[kk] = r && r.x != null ? String(r.x) : String(v)); };
  const numeric = (h) => [11, 12, 22, 29, 37].indexOf(h.ref) >= 0, dec = (x) => { const t = String(x).trim(); return /^[+-]?\d+(\.\d+)?$/.test(t) ? t.replace(/^\+/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '').replace(/^(-?)0+(?=\d)/, '$1') : t; };
  const same = (h, sheet, stored) => { const s = String(sheet).trim(), t = shown(h, stored).trim(); if (s === t) return true; if (DIFF_BREAK !== 'nonumeric' && numeric(h) && dec(s) === dec(t)) return true; if (/^\d{4}-\d{2}-\d{2}$/.test(s) && t.slice(0, 10) === s && /^(00:00:00(\.0+)?)?$/.test(t.slice(11).trim())) return true; return false; };
  const rowsAll = O.rows('SELECT * FROM ' + K.table), byKey = {}; rowsAll.forEach(r => { const k = r[keyName.toLowerCase()]; if (k != null) (byKey[String(k)] = byKey[String(k)] || []).push(r); });
  const seen = {}, out = { kind: K.name, table: K.table, file: a.file, key: heads[ki].name, rows: grid.length - 1, new: [], changed: [], same: 0, duplicates: [], ambiguous: [], missing: [], unkeyed: [] };
  grid.slice(1).forEach((line, i) => { const n = i + 1, kv = (line[ki] || '').trim();
    if (!kv) { out.unkeyed.push(n); return; }
    if (seen[kv] && DIFF_BREAK !== 'nokey') { out.duplicates.push({ row: n, key: kv, firstRow: seen[kv] }); return; } seen[kv] = n;
    const hit = byKey[kv] || []; if (!hit.length) { out.new.push({ row: n, key: kv }); return; } if (hit.length > 1) { out.ambiguous.push({ row: n, key: kv, records: hit.length }); return; }
    const ch = []; heads.forEach((h, j) => { if (j === ki) return; if (!same(h, line[j] == null ? '' : line[j], hit[0][h.col])) ch.push({ column: h.name, table: shown(h, hit[0][h.col]), sheet: line[j] }); });
    if (ch.length) out.changed.push({ row: n, key: kv, changes: ch }); else out.same++; });
  const inSheet = {}; Object.keys(seen).forEach(k => { inSheet[k] = 1; });
  rowsAll.forEach(r => { const k = r[keyName.toLowerCase()]; if (k != null && !inSheet[String(k)] && r.isactive !== 'N') out.missing.push(String(k)); });
  if (DIFF_BREAK === 'writes') persistGroup(O, [{ op_type: 'CRUD_UPDATE', table: 'ad_table', idCol: 'ad_table_id', id: K.id, changes: { description: { old: null, new: 'diff' } } }]);
  out.counts = { new: out.new.length, changed: out.changed.length, same: out.same, missing: out.missing.length, duplicates: out.duplicates.length, ambiguous: out.ambiguous.length, unkeyed: out.unkeyed.length };
  out.notCompared = ['a column of the table that the file does not name is not compared', 'a lookup cell is compared by the name (or the Alt column) of the record the stored id points at; whether the loader would FIND that name is not asked (mis.load dry=Y does)'];
  const c = out.counts; out.ops = 0; out.summary = c.new + ' new, ' + c.changed + ' changed, ' + c.same + ' the same, ' + c.missing + ' in the table and not in the file' + (c.duplicates || c.ambiguous || c.unkeyed ? ' (' + [c.duplicates && c.duplicates + ' repeated in the file', c.ambiguous && c.ambiguous + ' matching several records', c.unkeyed && c.unkeyed + ' without a key'].filter(Boolean).join(', ') + ')' : '') + '; nothing was written';
  say('diff kind=' + K.name + ' key=' + out.key + ' ' + JSON.stringify(c)); return out;
}
// ── erp.process (bim-compiler prompts/CLI_ERP_IVR.md §25, owner D13): ONE verb for every dictionary process; a process ported to JS (erp/processes/*.js) runs with no door code ──
// The spine is erp/ad_process.js dispatch (read AD_Process + AD_Process_Para, resolve the classname, check the parameters, run the port inside ONE ModelLayer.Trx);
// the host part is the web service's (erp/ws_adinterface.js:484): the trx's ops are committed as ONE group (persistGroup), nothing if it fails or dry=Y.
const RUN_BREAK = process.env.RUN_BREAK || '';   // W-RED1-RUN falsifier: skipcommit (the process runs, its ops are not kept: must FAIL R1)
function processOf(O, name) {
  const all = O.rows("SELECT ad_process_id AS id, value, name, classname FROM ad_process WHERE isactive='Y'"), lo = String(name).toLowerCase();
  const hit = all.filter(p => String(p.value).toLowerCase() === lo || String(p.name).toLowerCase() === lo || String(p.id) === String(name));
  if (!hit.length) { const nb = require('./assist_core.js').nearest(name, all.map(p => p.name), 3).map(x => x.name); refuse('no process "' + name + '"' + (nb.length ? '; nearest: ' + nb.join(', ') : '')); }
  if (hit.length > 1) refuse(hit.length + ' processes are called "' + name + '": ' + hit.map(p => p.value + ' (id ' + p.id + ')').join(', ') + '; name one by its search key or id');
  return hit[0];
}
function runProcess(O, a) {
  if (!a.name) refuse('--name is required');
  const AP = require(path.join(ROOT, 'erp', 'ad_process.js'));
  fs.readdirSync(path.join(ROOT, 'erp', 'processes')).filter(f => /\.js$/.test(f)).forEach(f => { try { require(path.join(ROOT, 'erp', 'processes', f)); } catch (e) { say('LOAD-SKIP processes/' + f + ': ' + e.message); } });   // as ws_kernel.js:29
  const P = processOf(O, a.name);
  const paras = O.rows("SELECT columnname, name, ismandatory, defaultvalue, seqno FROM ad_process_para WHERE ad_process_id=? AND isactive='Y' ORDER BY seqno", [P.id]);
  // the table the process runs on: the window button that names it (AD_Column.AD_Process_ID), or the kind given
  const btn = O.rows('SELECT DISTINCT t.tablename AS tn, t.ad_table_id AS tid, t.name AS nm FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE c.ad_process_id=?', [P.id]);
  let K = null, r = null;
  if (a.record != null) {
    const kind = a.kind || (btn.length === 1 ? btn[0].tn : null);
    if (!kind) refuse('say which kind the record is (kind=): ' + P.name + ' is on ' + (btn.length ? btn.map(b => b.nm).join(', ') : 'no window button'));
    K = kindRef(O, kind); r = /^\d+$/.test(String(a.record)) ? O.rows('SELECT * FROM ' + K.table + ' WHERE ' + K.key + '=?', [Number(a.record)])[0] : recordOf(O, K, { number: a.record });
    if (!r) refuse('no ' + K.name + ' ' + a.record);
  }
  const given = {}; (a.where || []).forEach(w => { const m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(w); if (!m) refuse('a parameter is Name=value, got "' + w + '"');
    const pp = paras.filter(x => x.columnname.toLowerCase() === m[1].toLowerCase())[0];
    if (!pp) { const nb = require('./assist_core.js').nearest(m[1], paras.map(x => x.columnname), 3).map(x => x.name); refuse(P.name + ' has no parameter "' + m[1] + '"' + (nb.length ? '; nearest: ' + nb.join(', ') : '; its parameters: ' + (paras.map(x => x.columnname).join(', ') || 'none'))); }
    given[pp.columnname] = /^-?\d+(\.\d+)?$/.test(m[2]) ? Number(m[2]) : m[2]; });
  const miss = paras.filter(x => x.ismandatory === 'Y' && given[x.columnname] == null && (x.defaultvalue == null || x.defaultvalue === ''));
  if (miss.length) refuse('missing parameter: ' + miss.map(x => x.columnname + ' (' + x.name + ')').join(', '));
  const dbS = { prepare: (sql) => ({ get: (...p) => O.rows(sql, p)[0], all: (...p) => O.rows(sql, p) }) };
  const env = { db: O.dbId, client: r ? r.ad_client_id : 11, org: r ? r.ad_org_id : 0, date: today() + ' 00:00:00', now: stamp(), uuid: () => require('crypto').randomUUID() };
  let jr = null; const ctx = { runInTrx: (fn) => { jr = fn((s, p) => O.rows(s, p), env); return jr; } };
  const log = console.log, kept = []; console.log = (...x) => { const l = x.join(' '); if (l.charAt(0) === '§' && kept.length < 400) kept.push(l); };   // stdout carries only the answer; the process's own § lines are the evidence and go to stderr below, none dropped
  let res; try { res = AP.dispatch(dbS, { AD_Process_ID: P.id, Record_ID: r ? r[K.key] : 0, Table_ID: K ? K.id : 0, params: given }, ctx); } finally { console.log = log; kept.forEach(l => process.stderr.write(l + '\n')); }
  say('process name=' + JSON.stringify(P.name) + ' id=' + P.id + ' class=' + P.classname + ' record=' + (r ? K.table + '/' + r[K.key] : '-') + ' dispatched=' + res.dispatched + ' ok=' + res.ok + ' reason=' + res.reason + ' ops=' + (jr && jr.ops ? jr.ops.length : 0) + (a.dry === 'Y' ? ' dry=Y' : ''));
  if (!res.dispatched) { if (res.reason === 'absent-handler') refuseGap(P.name + ' was not run: it has no JS port yet (class ' + (P.classname || 'none') + ')', 'no-port'); refuse(P.name + ' was not run: ' + res.message); }
  if (!res.ok) refuse(P.name + ' failed: ' + (res.message || res.reason) + ' (nothing was kept)');
  const ops = a.dry === 'Y' || RUN_BREAK === 'skipcommit' ? [] : persistGroup(O, (res.result && res.result.commitOps) || []);
  // what a person reads first (legacy's process dialog: the message, then the log, AD_PInstance_Log): the documents made (their numbers, from the ops) and the log lines
  const made = ops.filter(o => o.op_type === 'CRUD_CREATE' && o.fields && o.fields.documentno != null).map(o => ({ table: o.table, number: String(o.fields.documentno) }));
  const plog = ((res.result && res.result.logs) || []).map(l => [l.msg, l.number].filter(x => x != null && x !== '' && x !== 'null').join(' ')).filter(Boolean);
  if (RUN_BREAK === 'nolog') plog.length = 0;   // W-RED1-RUN falsifier: the process log dropped (must FAIL R7)
  const plogShown = []; { const n = {}; plog.forEach(l => { if (!n[l]) { n[l] = 0; plogShown.push(l); } n[l]++; }); for (let i = 0; i < plogShown.length; i++) if (n[plogShown[i]] > 1) plogShown[i] += '  (×' + n[plogShown[i]] + ')'; }   // repeats folded for the reader; `log` keeps every line
  const byT = {}; made.forEach(m => { (byT[m.table] = byT[m.table] || []).push(m.number); });
  const summary = (res.message && res.message !== 'OK' ? res.message : P.name + (a.dry === 'Y' ? ': dry run, nothing kept' : ': done')) + (made.length ? ' · made ' + Object.keys(byT).map(t => t + ' ' + byT[t].join(', ')).join('; ') : ' · no document made') +
    (plogShown.length ? '\n' + plogShown.map(l => '  ' + l).join('\n') : '') + (ops.length ? '\n' + ops.length + ' change(s) kept: ' + Object.keys(sum(ops)).map(k2 => k2 + ' ' + sum(ops)[k2]).join(', ') : '');
  return { summary, documents: made, log: plog, process: { id: P.id, value: P.value, name: P.name, classname: P.classname }, record: r ? brief(K, O.rows('SELECT * FROM ' + K.table + ' WHERE ' + K.key + '=?', [r[K.key]])[0] || r) : null,
    params: given, message: res.message, object: (res.result && res.result.object) || undefined, dry: a.dry === 'Y', ops: ops.map(o => ({ op_type: o.op_type, table: o.table })), opSummary: sum(ops), planned: ((res.result && res.result.commitOps) || []).length };
}
// ── mis.lookup (bim-compiler prompts/CLI_ERP_IVR.md §27; §1d TA2): the legal values of a column or a process parameter, from the dictionary as MLookupFactory/MLookup read it ──
const LOOKUP_BREAK = process.env.LOOKUP_BREAK || '';   // W-MIS-LOOKUP falsifiers: norule (the val rule not applied: must FAIL L1) · unfiltered (an unresolved token shows all rows: must FAIL L2)
function lookup(O, a) {
  if (!a.column) refuse('--column is required');
  if (!a.kind && !a.process) refuse('say where the column is: kind=<kind> or process=<process>');
  const VR = require(path.join(ROOT, 'erp', 'ad_valrule.js')), lo = String(a.column).toLowerCase(), near = (n, names) => require('./assist_core.js').nearest(n, names, 3).map(x => x.name);
  let def, K = null, rec = null;
  if (a.process) {
    const P = processOf(O, a.process), ps = O.rows("SELECT columnname AS c, ad_reference_id AS ref, ad_reference_value_id AS refv, ad_val_rule_id AS vr FROM ad_process_para WHERE ad_process_id=? AND isactive='Y' ORDER BY seqno", [P.id]);
    def = ps.filter(x => x.c.toLowerCase() === lo)[0]; if (!def) refuse(P.name + ' has no parameter "' + a.column + '"; nearest: ' + near(a.column, ps.map(x => x.c)).join(', '));
  } else {
    K = kindRef(O, a.kind); const cs = O.rows("SELECT columnname AS c, ad_reference_id AS ref, ad_reference_value_id AS refv, ad_val_rule_id AS vr FROM ad_column WHERE ad_table_id=? AND isactive='Y'", [K.id]);
    def = cs.filter(x => x.c.toLowerCase() === lo)[0]; if (!def) refuse(OC.noProperty(K.name, a.column, cs.map(x => x.c)));
    if (a.id != null) { rec = O.rows('SELECT * FROM ' + K.table + ' WHERE ' + K.key + '=?', [Number(a.id)])[0]; if (!rec) refuse('no ' + K.name + ' ' + a.id); }
  }
  // the context: the record's columns, the typed Name=value, the record's client/org as the login context
  const ctx = {}; if (rec) Object.keys(rec).forEach(k => { ctx[k] = rec[k]; });
  (a.where || []).forEach(w => { const m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(w); if (m) ctx[m[1]] = m[2]; });
  const ci = {}; Object.keys(ctx).forEach(k => { ci[k.toLowerCase()] = ctx[k]; });
  const ctxOf = (code) => { const c = {}; String(code || '').replace(/@([#$]?)([A-Za-z0-9_]+)@/g, (w, g, n) => { const v = ci[n.toLowerCase()]; if (v != null && v !== '') c[g + n] = v; return w; }); return c; };
  const ref = Number(def.ref), out = { column: def.c, reference: ref, valRule: null, refWhere: null, unresolved: [] };
  let table, key, disp = [], where = ["isactive='Y'"], order = null;
  if (ref === 17) {   // List: AD_Ref_List of the reference value, in its order
    const byValue = (O.rows('SELECT isorderbyvalue AS v FROM ad_reference WHERE ad_reference_id=?', [def.refv])[0] || {}).v === 'Y';   // MLookupFactory.getLookup_List: ORDER BY Value when IsOrderByValue, else Name
    const L = O.rows("SELECT value, name FROM ad_ref_list WHERE ad_reference_id=? AND isactive='Y' ORDER BY " + (byValue ? 'value' : 'name'), [def.refv]);
    return Object.assign(out, { table: 'ad_ref_list', rows: L.map(r => ({ value: r.value, name: r.name })), shown: L.length, total: L.length });
  }
  if ((ref === 18 || ref === 30) && def.refv) {
    const rt = O.rows('SELECT t.tablename AS tn, k.columnname AS kc, d.columnname AS dc, rt.whereclause AS w, rt.orderbyclause AS ob FROM ad_ref_table rt JOIN ad_table t ON t.ad_table_id=rt.ad_table_id JOIN ad_column k ON k.ad_column_id=rt.ad_key LEFT JOIN ad_column d ON d.ad_column_id=rt.ad_display WHERE rt.ad_reference_id=?', [def.refv])[0];
    if (!rt) refuse(def.c + ': its reference ' + def.refv + ' has no AD_Ref_Table row');
    table = rt.tn; key = rt.kc; if (rt.dc) disp = [rt.dc]; order = rt.ob || null;
    if (rt.w) { const sub = VR.substitute(rt.w, ctxOf(rt.w)); out.refWhere = { code: rt.w, sql: sub.sql }; if (sub.unresolved.length) out.unresolved = out.unresolved.concat(sub.unresolved); else where.push('(' + sub.sql + ')'); }
  } else if (ref === 19 || ref === 30 || /_id$/i.test(def.c)) { table = def.c.replace(/_ID$/i, ''); key = def.c; }   // TableDir: the column name without _ID (MLookupFactory.getLookup_TableDir)
  else refuse(def.c + ' is not a lookup (reference ' + ref + '): type its value');
  const T = O.rows("SELECT ad_table_id AS id, tablename AS tn FROM ad_table WHERE lower(tablename)=lower(?)", [table])[0]; if (!T) refuse(def.c + ': no table ' + table);
  if (!disp.length) disp = O.rows("SELECT columnname AS c FROM ad_column WHERE ad_table_id=? AND isidentifier='Y' AND isactive='Y' ORDER BY seqno", [T.id]).map(x => x.c);   // the identifier columns (MLookupFactory: the display = the identifiers)
  if (!disp.length && O.rows("SELECT 1 AS x FROM ad_column WHERE ad_table_id=? AND lower(columnname)='name'", [T.id]).length) disp = ['Name'];
  if (def.vr && LOOKUP_BREAK !== 'norule') {
    const v = O.rows('SELECT ad_val_rule_id AS id, code, type FROM ad_val_rule WHERE ad_val_rule_id=?', [def.vr])[0];
    if (v && v.code) { const sub = VR.substitute(v.code, ctxOf(v.code)); out.valRule = { id: v.id, code: v.code, sql: sub.sql }; if (sub.unresolved.length) out.unresolved = out.unresolved.concat(sub.unresolved); else where.push('(' + sub.sql + ')'); }
  }
  if (out.unresolved.length && LOOKUP_BREAK !== 'unfiltered') {   // Env.java:1641-1645 + MLookup.java:1128-1140: an unresolved token clears the lookup (no rows), never an unfiltered list
    say('lookup column=' + def.c + ' table=' + T.tn + ' unresolved=' + out.unresolved.join(','));
    return Object.assign(out, { table: T.tn, rows: [], shown: 0, total: 0, why: 'the rule needs ' + out.unresolved.map(t => '@' + t + '@').join(', ') + ' (give ' + out.unresolved.map(t => t.replace(/^[#$]/, '') + '=').join(' ') + ')' });
  }
  if (a.role != null && LOOKUP_BREAK !== 'norole') {   // §1d TA5: a role sees only the rows its access gives (the same reader as mis.list, object_cli roleRows): never wider than the window's own list
    const t2 = OC.kindOf(O.rows, T.tn), RR = OC.roleRows(O, t2, OC.columnsOf(O.rows, t2), { role: a.role });
    RR.and.forEach(w => where.push('(' + w + ')')); out.role = { id: Number(a.role), where: RR.and[0] || null };
  }
  const limit = Math.min(Number(a.limit) || 50, 1000), cols = [key].concat(disp.filter(d => d.toLowerCase() !== String(key).toLowerCase()));
  const total = Number(O.rows('SELECT count(*) AS n FROM ' + T.tn + ' WHERE ' + where.join(' AND '))[0].n);
  const rows = O.rows('SELECT ' + cols.join(', ') + ' FROM ' + T.tn + ' WHERE ' + where.join(' AND ') + ' ORDER BY ' + (order || (disp[0] || key)) + ' LIMIT ' + limit);
  say('lookup column=' + def.c + ' table=' + T.tn + ' rule=' + (out.valRule ? out.valRule.sql : '-') + ' refWhere=' + (out.refWhere ? out.refWhere.sql : '-') + ' total=' + total + (LOOKUP_BREAK ? ' LOOKUP_BREAK=' + LOOKUP_BREAK : ''));
  return Object.assign(out, { table: T.tn, rows: rows.map(r => { const ks = Object.keys(r); return { value: r[ks[0]], name: ks.slice(1).map(k2 => r[k2]).filter(v => v != null && v !== '').join(' · ') || String(r[ks[0]]) }; }), shown: rows.length, total });
}
// ── erp.order_state (bim-compiler prompts/CLI_ERP_IVR.md §29.3, P3c): what the ERP holds for a building's selection and what the ENGINE says is legal next ──
// ProjOrderState.readState + decide, read-only; the offer is the engine's own `generate` action, never a rule of ours. The line offered runs the plugin's "Fold from BIM" process (its name read from
// the dictionary row of the class the plugin exports); the door adds nothing to it.
async function orderState(O, a) {
  if (!a.building) refuse('--building is required');
  const H = globalThis.BimOrderHost; if (!H) refuseGap('the ERP order state needs the BIM Document plugin, which this door did not start (DOOR_PLUGINS=off?)', 'no-plugin');
  const sel = (a.where || []).map(w => { const m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(w); return m && /\s/.test(m[2]) ? m[1] + '="' + m[2] + '"' : w; }).join(' '), inp = H.inputs({ building: a.building, selection: sel }), PS = H.ProjOrderState;
  const st = PS.readState(O.db, inp.key, inp.classes, inp.env), dec0 = PS.decide(st, false);
  // §29.4 P6: once the selection is in the order, the engine is asked whether the MODEL now differs from it (the host's voInputs: the same fold on a scratch copy, per class); decide(state, edited) then names the legal actions
  const vo = st.generated && st.inPO.length && H.voInputs ? H.voInputs({ building: a.building, selection: sel }, inp) : null, dec = vo ? PS.decide(st, vo.voRows.length > 0) : dec0;
  const cls = (await import(require('url').pathToFileURL(path.join(ROOT, 'erp', 'plugins', 'bim_document.mjs')).href)), pr = O.rows('SELECT name FROM ad_process WHERE classname=? AND isactive=?', [cls.FOLD_CLASS, 'Y'])[0], prVo = O.rows('SELECT name FROM ad_process WHERE classname=? AND isactive=?', [cls.VO_CLASS, 'Y'])[0];
  const q = (v) => (/[\s=;]/.test(v) || v === '' ? '"' + v + '"' : v), lineOf = (p) => 'erp.process name=' + q(p.name) + ' Building=' + q(a.building) + (sel ? ' Selection=' + q(sel) : '');
  const offer = pr && dec.actions.indexOf('generate') >= 0 ? { key: 'generate', line: lineOf(pr) } : (prVo && dec.actions.indexOf('issueVO') >= 0 ? { key: 'issue_vo', line: lineOf(prVo) } : null);
  say('order_state building=' + a.building + ' key=' + inp.key + ' generated=' + st.generated + ' decision=' + dec.kind + ' actions=[' + dec.actions + '] delta=' + (vo ? vo.voRows.length : '-') + ' offer=' + (offer ? offer.key : '-') + (process.env.OFFER_BREAK ? ' OFFER_BREAK=' + process.env.OFFER_BREAK : ''));
  const state = { generated: st.generated, projectId: st.projectId || null, plannedAmt: st.plannedAmt || null };
  if (process.env.OFFER_BREAK === 'always' && pr) return { building: a.building, key: inp.key, state, decision: dec, offer: { key: 'generate', line: lineOf(pr) } };   // W-RED1-POST falsifier: offered whatever the engine said (must FAIL P2)
  return { building: a.building, key: inp.key, state, decision: { kind: dec.kind, actions: dec.actions }, delta: vo ? { classes: vo.voRows.length, orderTotal: vo.orderTotal, modelTotal: vo.modelTotal } : null, offer };
}
// ── erp.project_status (bim-compiler prompts/CLI_ERP_IVR.md §29.4, P5): the PM's earned-value picture of a Project, read-only ──
// viewer/proj_control.js is the ONE owner (contractSum, evm, evmByPhase, evmMetrics): nothing is computed here. A READ VERB (like erp.order_state), not a process: it changes nothing,
// so it needs no process log, no op group and no confirmation, and any caller (a person, an AI, the Project window's own panel) can ask it at any time.
const STATUS_BREAK = process.env.STATUS_BREAK || '';   // W-RED1-STATUS falsifiers: evdrift (EV one unit high: must FAIL S1) · skipphase (the first phase left out of the table: must FAIL S2)
function projectStatus(O, a) {
  const K = kindRef(O, 'Project'), r = recordOf(O, K, { id: a.id, number: a.number }), pid = r[K.key];
  const PC = require(path.join(ROOT, 'viewer', 'proj_control.js')), asOf = a.asof || today();
  const contract = PC.contractSum(O.db, pid), project = PC.evm(O.db, pid, asOf), phases = PC.evmByPhase(O.db, pid, asOf);
  if (STATUS_BREAK === 'evdrift') project.ev = String(Number(project.ev) + 1);
  const shown = STATUS_BREAK === 'skipphase' ? phases.slice(1) : phases;
  const note = project.acIsZero ? 'AC=0: nothing is invoiced yet, so CPI is not defined (a claim books it)' : null;
  say('project_status project=' + pid + ' asOf=' + asOf + ' phases=' + phases.length + ' bac=' + project.bac + ' pv=' + project.pv + ' ev=' + project.ev + ' ac=' + project.ac + ' spi=' + project.spi + ' cpi=' + project.cpi + (STATUS_BREAK ? ' STATUS_BREAK=' + STATUS_BREAK : ''));
  return { project: { id: pid, value: r.value, name: r.name, currency: r.c_currency_id }, asOf, contract, evm: project, phases: shown, note,
    summary: (r.name || r.value) + ' as of ' + asOf + ': BAC ' + project.bac + ', PV ' + project.pv + ', EV ' + project.ev + ', AC ' + project.ac + ', SPI ' + (project.spi == null ? 'n/a' : project.spi) + ', CPI ' + (project.cpi == null ? 'n/a' : project.cpi) };
}
async function main(argv) {
  const cmd = argv[0], a = {};
  for (let i = 1; i < argv.length; i++) { const m = /^--(\w+)$/.exec(argv[i]); if (!m || i + 1 >= argv.length) { say('FAIL usage: ' + argv[i]); return 2; } if (m[1] === 'where') (a.where = a.where || []).push(argv[++i]); else a[m[1]] = argv[++i]; }
  if (['find', 'search', 'actions', 'describe', 'ask', 'read', 'list', 'sum', 'group', 'new', 'update', 'delete', 'load', 'add_window', 'ninja_exec', 'ninja_workflow', 'ninja_rollback', 'ninja_export', 'diff', 'menu', 'process', 'lookup', 'order_state', 'project_status', 'view'].concat(Object.keys(ACT)).indexOf(cmd) < 0) { say('FAIL usage: erp_cli.js find|actions|complete|void|close|reverse|describe|read|list|sum|group --kind K (--number N | --id I) [--role R]'); return 2; }
  try {
    const O = await boot(a); O.actor = a.user != null ? Number(a.user) : (process.env.BIM_DOOR_USER ? Number(process.env.BIM_DOOR_USER) : 101);   // the session user: stated, else red1's login (§30 L4, BIM_DOOR_USER), else 101 (the default the callout context takes)
    const out = await (ACT[cmd] ? act(O, a, ACT[cmd]) : ({ find, search, actions, describe, ask, read, list: OC.list, sum: OC.sum, group: OC.group, new: createRecord, update: updateRecord, delete: deleteRecord, load: loadRecords, add_window: addWindow, ninja_exec: ninjaExec, ninja_workflow: ninjaWorkflow, ninja_rollback: ninjaRollback, ninja_export: ninjaExport, diff: misDiff, menu: menuOf, process: runProcess, lookup, order_state: orderState, project_status: projectStatus, view })[cmd](O, a));
    process.stdout.write(JSON.stringify(out) + '\n'); return 0;
  } catch (e) {
    if (e instanceof Refused || e instanceof OC.Refused) { say('REFUSED ' + e.message); process.stdout.write(JSON.stringify(Object.assign({ refused: true, reason: e.message }, e.gap ? { gap: true, gapKind: e.gap } : {})) + '\n'); return 3; }
    say('FAIL ' + (e && e.message !== undefined ? e.message : String(e))); if (process.env.ERP_DEBUG) console.error(e.stack); return 1;
  }
}
if (require.main === module) main(process.argv.slice(2)).then(c => process.exit(c));
module.exports = { viewState, linkOf, VIEW_DB, view, prepareNew, prepareEdit, notDeletable, loadCallouts, Refused, ask, misDiff, ninjaRollback, ninjaExport, ninjaWorkflow, workflowOn, ninjaExec, stageAtDoor, runLoader, sheetGrid, addWindow, ensureTables, tabFor, main, boot, loadRecords, find, search, actions, complete, act, ACT, describe, read, persistGroup, resolveOne, docKind, kindRef, byNumber, recordOf, loadEngine, b3 };
