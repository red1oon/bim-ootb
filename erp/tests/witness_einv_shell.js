#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-EINV-SHELL (bim-compiler prompts/EINVOICE_MY.md §6 E1 SPEC). READ THE LOG: every verdict is a §EINV-SHELL line; the exit code is not the evidence.
// THE ISSUE it proves or disproves: "the e-Invoice Malaysia plugin is a real, removable, LAZY plugin": its record (LHDN_EInvoice / LHDN_EInvoiceSource) and its window are
//   dictionary data staged by the generic registry, nothing runs and no table is made before the window is first opened, only the System Administrator may install / start /
//   stop / remove it, a sale can be in at most one e-invoice (a database rule), Stop removes every dictionary row and returns the dictionary to what it was while the filed
//   record stays, and no host file names it. S1..S9 = the claims of the spec, in its words. INCONCLUSIVE when a case judged nothing.
// Mutants (EINV_MUTANTS=1): each rewrites a COPY of the bundle, proves the rewrite applied exactly once, and the named check must go FAIL in a child run that prints its verdict.
// Command: node erp/tests/witness_einv_shell.js        (EINV_MUTANTS=1 adds the mutant sweep)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto'), url = require('url');
if (!global.window) global.window = {};
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..');
const PLUG = process.env.EINV_PLUGINS || path.join(ERP, 'plugins');   // a mutant child points this at its mirror
const MUTANT = process.env.EINV_MUTANT || '';
const SQLJS_DIR = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
const initSqlJs = require(SQLJS_DIR);
const _log = console.log, SEEN = [];
console.log = function () { const s = Array.prototype.join.call(arguments, ' '); SEEN.push(s); if (/§(EINV|PLUGIN)/.test(s)) _log('    ' + s); };   // shipped § lines are evidence: kept and shown
const say = (s) => _log(s);
const CASES = {}, ALL = { judged: 0, failed: 0 };
function check(cs, key, rule, ok, info) {
  const c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  say('  §EINV-SHELL-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info)));
}
function verdict(cs) { const c = CASES[cs] || { judged: 0, failed: 0 }; const v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS'; say('§EINV-SHELL-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, key, rule, fn) { try { await fn(); } catch (e) { check(cs, key, rule, false, 'threw: ' + (e && (e.message || e.stack))); } }
const ID = 'org.kernel.einvoice-my', BAND = [9547001, 9547999], W_ID = 9547001, LAZY_TABLES = ['lhdn_einvoice', 'lhdn_einvoicesource'];
const DICT = [['ad_reference', 'ad_reference_id'], ['ad_ref_list', 'ad_ref_list_id'], ['ad_table', 'ad_table_id'], ['ad_column', 'ad_column_id'], ['ad_window', 'ad_window_id'], ['ad_tab', 'ad_tab_id'],
  ['ad_field', 'ad_field_id'], ['ad_menu', 'ad_menu_id'], ['ad_treenodemm', 'node_id']];
const SNAP_TABLES = DICT.map((d) => d[0]).concat(['ad_window_access', 'ad_process_access', 'ad_form_access']);

(async function main() {
  const SQL = await initSqlJs({ locateFile: (f) => path.join(SQLJS_DIR, 'dist', f) });
  const db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  let pOk = 0, pFail = 0;   // the self-heal patch, statement by statement (as the page's loader)
  fs.readFileSync(path.join(ERP, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (!st) return; try { db.run(st); pOk++; } catch (e) { pFail++; } });
  const q = (sql, p) => { const st = db.prepare(sql), out = []; try { if (p && p.length) st.bind(p); while (st.step()) { const o = st.getAsObject(), r = {}; for (const k in o) r[k.toLowerCase()] = o[k]; out.push(r); } } finally { st.free(); } return out; };
  say('§EINV-SHELL-LOAD plugins=' + PLUG + ' mutant=' + (MUTANT || 'none') + ' seedPatch ok=' + pOk + ' failed=' + pFail);
  const bandCount = () => DICT.reduce((n, d) => n + Number(q('SELECT COUNT(*) AS n FROM ' + d[0] + ' WHERE ' + d[1] + ' BETWEEN ? AND ?', BAND)[0].n), 0);
  const tableExists = (t) => q("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", [t]).length > 0;
  const snapshot = () => crypto.createHash('sha256').update(SNAP_TABLES.map((t) => { try { return t + ':' + JSON.stringify(q('SELECT * FROM ' + t + ' ORDER BY 1,2,3')); } catch (e) { return t + ':absent'; } }).join('\n')).digest('hex');
  const activated = () => SEEN.filter((s) => /§EINV-SHELL activate/.test(s)).length;

  const PR = require(path.join(ERP, 'plugin_registry.js'));
  let ACTOR = { role: 0, user: 100 };
  const store = (function () { const m = {}; return { get: (i) => m[i] || null, put: (r) => { m[r.id] = r; return r; }, del: (i) => { delete m[i]; }, list: () => Object.keys(m).map((k) => m[k]) }; })();
  const host = { engineVersion: '1.0.0', store, db: { query: q, run: (s, p) => db.run(s, p || []) }, ops: { append: () => 1 }, actor: () => ACTOR,
    import: (u) => import(url.pathToFileURL(path.resolve(PLUG, u)).href) };
  const reg = PR.create(host), FILE = 'einvoice_my.mjs';
  const snap0 = snapshot(), seed0 = bandCount();

  // ═══ S1 BAND ═══
  await guard('S1', 'band', 'the bundle declares Id band 9547001-9547999; every staged numeric id is inside it; none is a seed row', async () => {
    const src = fs.readFileSync(path.join(PLUG, FILE), 'utf8'), m = /Id band (\d+)\s*-\s*(\d+)/.exec(src), mod = await import(url.pathToFileURL(path.join(PLUG, FILE)).href);
    check('S1', 'declared', 'Id band 9547001-9547999 in the source', !!m && +m[1] === BAND[0] && +m[2] === BAND[1], m && m[0]);
    const ids = []; mod.manifest.dictionary.forEach((d) => d.rows.forEach((r) => { const v = r[d.idCol]; if (typeof v === 'number') ids.push(d.table + ':' + v); }));
    const out = ids.filter((x) => { const v = +x.split(':')[1]; return v < BAND[0] || v > BAND[1]; });
    check('S1', 'inside', 'every staged numeric id (' + ids.length + ') lies in the band', ids.length > 0 && !out.length, out);
    check('S1', 'no-seed', 'no seed row in the band before Start (all ' + DICT.length + ' dictionary tables)', seed0 === 0, seed0);
  });

  // ═══ S2 ROLE ═══
  await guard('S2', 'role', 'role 102 is refused install / start / stop / remove and changes nothing; role 0 runs', async () => {
    ACTOR = { role: 102, user: 101 };
    let refused = 0; for (const f of [() => reg.installBundle(FILE)]) { try { await f(); } catch (e) { if (/only the System Administrator/.test(e.message)) refused++; } }
    check('S2', 'install-refused', 'install as role 102 refused, store still empty, band rows 0', refused === 1 && !store.get(ID) && bandCount() === 0, { refused, inStore: !!store.get(ID), band: bandCount() });
    ACTOR = { role: 0, user: 100 }; await reg.installBundle(FILE);
    ACTOR = { role: 102, user: 101 }; refused = 0;
    for (const f of [() => reg.startBundle(ID), () => reg.stopBundle(ID), () => reg.uninstallBundle(ID)]) { try { await f(); } catch (e) { if (/only the System Administrator/.test(e.message)) refused++; } }
    check('S2', 'others-refused', 'start / stop / remove as role 102: 3 of 3 refused; state still INSTALLED, band rows 0', refused === 3 && store.get(ID) && store.get(ID).state === 'INSTALLED' && bandCount() === 0, { refused, state: store.get(ID) && store.get(ID).state, band: bandCount() });
    check('S2', 'logged', 'each refusal printed §PLUGIN-ROLE refused role=102 (4)', SEEN.filter((s) => /§PLUGIN-ROLE refused role=102/.test(s)).length === 4, SEEN.filter((s) => /§PLUGIN-ROLE/.test(s)));
    ACTOR = { role: 0, user: 100 };
  });

  // ═══ S3 LAZY ═══
  let startCount = 0;
  await guard('S3', 'lazy', 'after Start: STARTING, dictionary staged, activate not run, no lhdn_ table', async () => {
    const r = await reg.startBundle(ID); startCount = bandCount();
    check('S3', 'starting', 'Start answers STARTING (lazy)', r && r.state === 'STARTING', r);
    const win = q('SELECT name FROM ad_window WHERE ad_window_id=?', [W_ID]), tabs = q('SELECT ad_tab_id, tablevel FROM ad_tab WHERE ad_window_id=? ORDER BY seqno', [W_ID]),
      leaf = q('SELECT n.parent_id AS p FROM ad_menu m JOIN ad_treenodemm n ON n.node_id=m.ad_menu_id AND n.ad_tree_id=10 WHERE m.ad_window_id=?', [W_ID]);
    check('S3', 'window', 'window "e-Invoice (Malaysia)" with 2 tabs (levels 0, 1) and a menu leaf under Quote-to-Invoice (166)',
      win.length === 1 && tabs.length === 2 && tabs[0].tablevel === 0 && tabs[1].tablevel === 1 && leaf.length === 1 && leaf[0].p === 166, { win, tabs, leaf });
    check('S3', 'no-code', 'activate() has NOT run (no §EINV-SHELL activate line)', activated() === 0, activated());
    const made = LAZY_TABLES.filter(tableExists);
    check('S3', 'no-table', 'no lhdn_ table in sqlite_master before the window is opened', made.length === 0, made);
    say('§EINV-SHELL-STAGED rows=' + startCount);
  });

  // ═══ S4 DEMAND ═══
  await guard('S4', 'demand', 'need({window}) activates; tables made; X of N both ways', async () => {
    await reg.need({ window: W_ID });
    const st = store.get(ID).state;
    check('S4', 'active', 'need({window: 9547001}) -> ACTIVE, activate ran once', st === 'ACTIVE' && activated() === 1, { st, activated: activated() });
    check('S4', 'tables', 'both lhdn_ tables exist', LAZY_TABLES.every(tableExists), LAZY_TABLES.filter((t) => !tableExists(t)));
    let colsJudged = 0;
    LAZY_TABLES.forEach((t) => {
      const ad = q('SELECT lower(c.columnname) AS c FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE lower(t.tablename)=?', [t]).map((r) => r.c).sort(),
        phys = tableExists(t) ? q('PRAGMA table_info(' + t + ')').map((r) => String(r.name).toLowerCase()).sort() : [];
      colsJudged += ad.length;
      const noPhys = ad.filter((c) => phys.indexOf(c) < 0), noAd = phys.filter((c) => ad.indexOf(c) < 0);
      check('S4', 'cols-' + t, t + ': every AD_Column (' + ad.length + ') is a physical column AND every physical column (' + phys.length + ') has an AD_Column', ad.length > 0 && !noPhys.length && !noAd.length, { noPhys, noAd });
    });
    const badF = q('SELECT f.ad_field_id AS f FROM ad_field f JOIN ad_tab tb ON tb.ad_tab_id=f.ad_tab_id LEFT JOIN ad_column c ON c.ad_column_id=f.ad_column_id WHERE tb.ad_window_id=? AND (c.ad_column_id IS NULL OR c.ad_table_id<>tb.ad_table_id)', [W_ID]),
      nF = q('SELECT COUNT(*) AS n FROM ad_field f JOIN ad_tab tb ON tb.ad_tab_id=f.ad_tab_id WHERE tb.ad_window_id=?', [W_ID])[0].n;
    check('S4', 'fields', 'every AD_Field (' + nF + ') of the window names an AD_Column of its tab\'s table', nF > 0 && !badF.length, badF);
    const par = q("SELECT c.columnname AS c FROM ad_column c JOIN ad_tab tb ON tb.ad_table_id=c.ad_table_id WHERE tb.ad_window_id=? AND tb.tablevel=1 AND c.isparent='Y'", [W_ID]).map((r) => r.c);
    check('S4', 'parent', 'the Sources tab\'s parent link is LHDN_EInvoice_ID (IsParent Y), and only it', par.length === 1 && par[0] === 'LHDN_EInvoice_ID', par);
    say('§EINV-SHELL-XOFN columns=' + colsJudged + ' fields=' + nF);
  });

  // ═══ S5 UNIQUE ═══
  await guard('S5', 'unique', 'a sale is in at most one e-invoice: the database refuses a second (AD_Table_ID, Record_ID)', async () => {
    db.run("INSERT INTO lhdn_einvoice (lhdn_einvoice_id, ad_client_id, ad_org_id, documentno, dockind, isconsolidated, status) VALUES (1, 11, 11, 'EINV-W-1', '01', 'Y', 'PR'), (2, 11, 11, 'EINV-W-2', '01', 'Y', 'PR')");
    db.run('INSERT INTO lhdn_einvoicesource (lhdn_einvoicesource_id, lhdn_einvoice_id, ad_table_id, record_id, receiptno) VALUES (1, 1, 318, 101, \'R-101\')');
    let refused = null; try { db.run('INSERT INTO lhdn_einvoicesource (lhdn_einvoicesource_id, lhdn_einvoice_id, ad_table_id, record_id, receiptno) VALUES (2, 2, 318, 101, \'R-101\')'); refused = false; } catch (e) { refused = /UNIQUE/i.test(e.message) ? true : e.message; }
    check('S5', 'second-refused', 'the same sale (318, 101) into a second e-invoice is refused by a UNIQUE constraint', refused === true, refused);
    let other = null; try { db.run('INSERT INTO lhdn_einvoicesource (lhdn_einvoicesource_id, lhdn_einvoice_id, ad_table_id, record_id, receiptno) VALUES (3, 2, 318, 102, \'R-102\')'); other = true; } catch (e) { other = e.message; }
    check('S5', 'other-accepted', 'a different sale (318, 102) is accepted', other === true, other);
  });

  // ═══ S6 STOP / REMOVE ═══
  await guard('S6', 'stop', 'Stop removes the dictionary, keeps the record; Remove; reinstall finds the rows', async () => {
    const rows0 = tableExists('lhdn_einvoicesource') ? q('SELECT COUNT(*) AS n FROM lhdn_einvoicesource')[0].n : -1;
    await reg.stopBundle(ID);
    check('S6', 'band-zero', 'after Stop: band dictionary rows = 0', bandCount() === 0, bandCount());
    const rows1 = tableExists('lhdn_einvoicesource') ? q('SELECT COUNT(*) AS n FROM lhdn_einvoicesource')[0].n : -1;
    check('S6', 'record-kept', 'after Stop: both tables and the ' + rows0 + ' source rows are still there', LAZY_TABLES.every(tableExists) && rows0 > 0 && rows1 === rows0, { rows0, rows1 });
    check('S9', 'dictionary-back', 'after Stop the dictionary (' + SNAP_TABLES.length + ' tables, incl. access) is byte-equal to before Start', snapshot() === snap0, null);
    await reg.uninstallBundle(ID);
    check('S6', 'removed', 'Remove: no longer in the store', !store.get(ID), store.list().map((r) => r.id));
    await reg.installBundle(FILE); await reg.startBundle(ID); await reg.need({ window: W_ID });
    const rows2 = q('SELECT COUNT(*) AS n FROM lhdn_einvoicesource')[0].n;
    check('S6', 'again', 'install + Start + open again: ACTIVE, band rows = ' + startCount + ' (no duplicate), the ' + rows0 + ' rows found', store.get(ID).state === 'ACTIVE' && bandCount() === startCount && rows2 === rows0, { state: store.get(ID).state, band: bandCount(), rows2 });
    const kept = SEEN.filter((s) => /§EINV-SHELL activate .* kept=2/.test(s)).length;
    check('S6', 'kept-logged', 'the second activation says created=0 kept=2', kept === 1, SEEN.filter((s) => /§EINV-SHELL activate/.test(s)));
    await reg.stopBundle(ID);
    check('S9', 'dictionary-back-2', 'after the second Stop the dictionary is again byte-equal to before Start', snapshot() === snap0, null);
  });

  // ═══ S7 PURE HOST ═══
  await guard('S7', 'pure', 'no host source names the plugin except the two lists', async () => {
    const out = cp.execSync("git ls-files 'erp/*.js' 'erp/*.html' 'erp/sw.js' 'erp/plugins/builtins.json' 'pdf/*.js' 'common/*.js'", { cwd: ROOT }).toString().split('\n').filter(Boolean)
      .filter((f) => !/(^|\/)tests?\//.test(f));
    const RX = /lhdn_|einvoice_my|org\.kernel\.einvoice|LHDN_EInvoice/i, LISTS = ['erp/sw.js', 'erp/plugins/builtins.json'];
    const hits = out.filter((f) => RX.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
    const bad = hits.filter((f) => LISTS.indexOf(f) < 0);
    check('S7', 'no-host-code', 'host files scanned ' + out.length + ': none names the plugin outside the lists', out.length > 50 && !bad.length, bad);
    const sw = fs.readFileSync(path.join(ERP, 'sw.js'), 'utf8'), bi = JSON.parse(fs.readFileSync(path.join(ERP, 'plugins/builtins.json'), 'utf8'));
    check('S7', 'lists', 'builtins.json installOnly lists it (not builtin) and sw.js precaches it', bi.installOnly.indexOf('plugins/einvoice_my.mjs') >= 0 && bi.builtin.indexOf('plugins/einvoice_my.mjs') < 0 && /'plugins\/einvoice_my\.mjs'/.test(sw), { installOnly: bi.installOnly });
  });

  // ═══ S8 COST + RULES AS DATA (E2 changed the claim: the bundle now carries the handler/process glue; what must hold is §2.3 "LHDN's rules are DATA, not code") ═══
  await guard('S8', 'cost', 'bytes per layer; no LHDN number in code', async () => {
    const L1 = fs.statSync(path.join(PLUG, FILE)).size, EI = path.join(ERP, 'einvoice'), files = fs.existsSync(EI) ? [].concat(fs.readdirSync(EI).filter((f) => /\.mjs$/.test(f)).map((f) => 'einvoice/' + f), fs.existsSync(path.join(EI, 'my')) ? fs.readdirSync(path.join(EI, 'my')).map((f) => 'einvoice/my/' + f) : []) : [];
    say('§EINV-COST layer=L1 files=1 bytes=' + L1);
    files.forEach((f) => say('§EINV-COST layer=' + (/\/my\//.test(f) ? 'L3' : 'L2') + ' file=' + f + ' bytes=' + fs.statSync(path.join(ERP, f)).size));
    const code = [path.join(PLUG, FILE)].concat(files.filter((f) => /\.mjs$/.test(f)).map((f) => path.join(ERP, f))), LIT = /EI00000000010|\b10000\b|\b3000000\b|\b5000000\b|2027-12-31/;
    const hits = code.filter((f) => LIT.test(fs.readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, ''))).map((f) => path.basename(f));
    check('S8', 'rules-data', 'no LHDN number (General Public TIN, RM limits, the relaxation date) in the code of ' + code.length + ' files: they live in einvoice/my/lhdn_rules.json', code.length >= 1 && !hits.length, hits);
  });

  ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9'].forEach(verdict);
  const v = !ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : 'PASS';
  say('§EINV-SHELL verdict=' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (MUTANT ? ' mutant=' + MUTANT : ''));

  // ═══ MUTANTS ═══
  if (process.env.EINV_MUTANTS === '1' && !MUTANT) {
    const SRC = fs.readFileSync(path.join(PLUG, FILE), 'utf8');
    const MUT = [
      ['M1', 'S3', "  activation: 'lazy',\n", ''],
      ['M2', 'S5', "'CREATE UNIQUE INDEX IF NOT EXISTS", "'CREATE INDEX IF NOT EXISTS"],
      ['M3', 'S4', "rows: columns }", "rows: columns.filter((c) => c.columnname !== 'ErrorMsg') }"],
      ['M4', 'S6', 'export async function deactivate() {', "export async function deactivate(ctx) { ctx.db.run('DROP TABLE IF EXISTS lhdn_einvoicesource');"]
    ];
    let killed = 0;
    for (const [m, cs, from, to] of MUT) {
      const n = SRC.split(from).length - 1;
      if (n !== 1) { say('§EINV-SHELL-MUTANT ' + m + ' NOT-APPLIED occurrences=' + n); continue; }
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'einv-mut-')); fs.writeFileSync(path.join(dir, FILE), SRC.replace(from, to));
      let out = ''; try { out = cp.execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { EINV_MUTANT: m, EINV_PLUGINS: dir, EINV_MUTANTS: '' }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { out = String(e.stdout || ''); }
      const line = (out.match(new RegExp('§EINV-SHELL-' + cs + ' verdict=\\S+.*')) || [''])[0], k = /verdict=FAIL/.test(line);
      if (k) killed++;
      say('§EINV-SHELL-MUTANT ' + m + ' target=' + cs + ' ' + (k ? 'KILLED' : 'SURVIVED') + ' child="' + line + '"');
      fs.rmSync(dir, { recursive: true, force: true });
    }
    say('§EINV-SHELL-MUTANTS killed=' + killed + ' of=' + MUT.length + ' verdict=' + (killed === MUT.length ? 'PASS' : 'FAIL'));
    if (killed !== MUT.length) process.exitCode = 1;
  }
  if (v !== 'PASS') process.exitCode = 1;
})().catch((e) => { say('§EINV-SHELL verdict=FAIL crashed=' + (e && e.stack)); process.exitCode = 1; });
