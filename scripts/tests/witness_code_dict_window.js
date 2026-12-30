#!/usr/bin/env node
// WITNESS W-CODE-DICT-WINDOW — the Code Dictionary as AD windows (the generated Ninja bundle of scripts/gen_code_dict.js --bundle).
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, "G2 BUILD SPEC" (claims W1-W8) + prompts/JASAD_ROADMAP.md D1 (W9: read-only by AD_Table.IsView, plain names, Certainty lists). Issues: bim-ootb #4153, D1.
// Read the log after every run: exit code is not evidence. Verdict line: §CODE_DICT_WINDOW … verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "a window that opens but shows other rows". A person who opens Code Table on one table must see
// that table's readers and writers and no other table's; Zoom on a row's module must land on a module that is there.
// PROVES: scripts/gen_code_dict.js G2
//
// POPULATION: every master record of every staged window (N from the model, not a list), judged through the REAL plugin registry
// (erp/plugin_registry.js) and the generic AD layer (erp/ad_parser.js + erp/ad_gridtab.js). No window-specific code is exercised
// because none exists: the bundle is a Ninja model.
// Independent side: the generator's own rows (tablesOf), grouped by hand here, against what GridTab.query selects per parent.
// RED CONTROLS: the contract's row sabotage; a bundle whose detail rows carry ANOTHER parent's key must fail W3; the bundle with its
// localhost guard removed must stage on dev.example, and the same "refused" judge must fail on it.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), url = require('url');
const paths = require('../../witness_kit/paths.js');
const { Witness } = require('../../witness_kit/contract');
const gen = require('../gen_code_dict.js');
const ROOT = paths.ootb(), ERP = path.join(ROOT, 'erp');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;

const lines = [], _log = console.log;
const say = l => { lines.push(l); _log(l); };

(async () => {
  const seedFile = [path.join(ERP, 'ad_seed.db'), paths.home('bim-ootb', 'erp', 'ad_seed.db')].find(p => fs.existsSync(p) && fs.statSync(p).size > 100e3);
  if (!seedFile) { say('§CODE_DICT_WINDOW verdict=INCONCLUSIVE (no erp/ad_seed.db on this machine)'); process.exit(1); }
  const res = await gen.buildAll({ root: ROOT }), T = gen.tablesOf(res);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'codedict-win-')), bundleFile = path.join(tmp, 'code_dictionary.bundle.mjs');
  const wrote = gen.writeBundle(res, bundleFile);
  say(`§CODE_DICT_WINDOW_BUNDLE tables=${wrote.tables} rows=${wrote.rows} bytes=${wrote.bytes}`);

  const SQL = await require(paths.nodeModule('sql.js'))();
  const PR = require(path.join(ERP, 'plugin_registry.js')), NB = require(path.join(ERP, 'ninja_bundle.js'));
  const ADParser = require(path.join(ERP, 'ad_parser.js')), GT = require(path.join(ERP, 'ad_gridtab.js')), SES = require(path.join(ERP, 'idmp_session.js'));
  global.NinjaStage = require(path.join(ERP, 'ninja_stage.js'));
  const seed = new Uint8Array(fs.readFileSync(seedFile));
  const quiet = fn => { const seen = []; console.log = function () { seen.push(Array.prototype.join.call(arguments, ' ')); }; console.info = console.log; return Promise.resolve().then(fn).finally(() => { console.log = _log; }).then(v => ({ v, seen })); };

  /** A fresh ERP database with a real plugin registry on it. */
  function world() {
    const db = NB.makeWritableDbHost(new SQL.Database(seed));
    const host = { engineVersion: '1.0.0', db, ops: { append: () => 1 }, import: u => import(u) };
    return { db, reg: PR.create(host), rows: (sql, p) => db.query(sql, p || []), one: (sql, p) => { const r = db.query(sql, p || []); return r.length ? Object.values(r[0])[0] : null; } };
  }
  async function start(w, file) {
    const mod = await import(url.pathToFileURL(file).href + '?' + Math.random());
    return quiet(async () => { const ins = await w.reg.installBundle(mod); return w.reg.startBundle(ins.id || mod.manifest.id); });
  }
  const mod0 = await import(url.pathToFileURL(bundleFile).href), MODEL = mod0.MODEL;
  const masters = MODEL.tables.filter(t => !t.master), details = MODEL.tables.filter(t => t.master);

  /** Everything the judge reads from one started world. */
  function read(w) {
    const out = { windows: [], tabs: [], parents: [], fk: [] }, keep = console.log; console.log = () => {};   // the AD parser prints a line per tab
    try { return readQuiet(w, out); } finally { console.log = keep; }
  }
  function readQuiet(w, out) {
    ADParser.init(w.db);
    for (const m of masters) {
      const win = w.one("SELECT AD_Window_ID FROM AD_Table WHERE TableName=? AND IsActive='Y'", [m.name]);
      const winOk = win != null && w.one("SELECT IsActive FROM AD_Window WHERE AD_Window_ID=?", [win]) === 'Y';
      const menu = win == null ? 0 : Number(w.one("SELECT COUNT(*) FROM AD_Menu WHERE IsActive='Y' AND AD_Window_ID=?", [win]));
      // what a ROLE sees, not what the menu table holds (bim-ootb #4162): the window is in the role's window set (idmp_session.js accessibleWindows, the set the
      // page's menu and its ?window= link are scoped by), for the client admin role 102 and for System Administrator 0
      const roleSees = [102, 0].map(r => { try { return !!SES.accessibleWindows(w.db, r)[win]; } catch (e) { return false; } });
      out.windows.push({ table: m.name, window: win, active: winOk, menu, roleSees });
      if (!winOk) continue;
      const tabs = ADParser.getTabs(w.db, win), mi = tabs.findIndex(t => t.tableName === m.name);
      const mAll = w.rows('SELECT * FROM ' + m.name + ' ORDER BY ' + m.name + '_ID');
      // the grid a person gets (ad_gridtab.js gridFields = GridView.setupFields): it must hold the model's own columns, Name among them, and none of the key / UU / Created* / Updated* columns
      const gridOf = i => { const g = i >= 0 ? GT.gridFields(tabs[i].fields, {}) : null; return g ? g.map(f => f.columnName) : null; };
      const gridOk = (g, t) => !!g && g.includes('Name') && !g.some(c => c === t + '_ID' || c === t + '_UU' || /^(Created|Updated)/.test(c)) && MODEL.tables.find(x => x.name === t).columns.filter(c => !c.isStandard).every(c => g.includes(c.name));
      const mg = gridOf(mi);
      out.tabs.push({ table: m.name, master: '', inWindow: mi >= 0, level: mi >= 0 ? Number(tabs[mi].tabLevel || 0) : -1, link: '', rows: mAll.length, want: T[m.name].length, grid: mg, ok: mi >= 0 && mAll.length === T[m.name].length && gridOk(mg, m.name) });
      // the whole tab tree under the master (a detail of a detail is a tab one level deeper: GridTab.getParentTabNo, M/GridTab.java:3473-3503)
      const walk = (pName, pIdx, pLevel, pRows) => { for (const d of details.filter(x => x.master === pName)) {
        const di = tabs.findIndex(t => t.tableName === d.name), key = pName + '_ID';
        const tm = di >= 0 ? GT.open(w.db, tabs, di) : null;
        const dg = gridOf(di);
        out.tabs.push({ table: d.name, master: pName, inWindow: di >= 0, level: tm ? tm.tabLevel : -1, link: tm ? (tm.linkColumn || '') : '', rows: -1, want: T[d.name].length, grid: dg,
          ok: !!tm && tm.isDetail && tm.tabLevel === pLevel + 1 && tm.parentIndex === pIdx && String(tm.linkColumn).toLowerCase() === key.toLowerCase() && gridOk(dg, d.name) });
        if (!tm) continue;
        // W3: what the user sees on each parent record, asked the way the generic layer asks
        const wantBy = new Map(); for (const r of T[d.name]) wantBy.set(r[key], (wantBy.get(r[key]) || 0) + 1);
        for (const parent of pRows) {
          const q = GT.query(tm, name => parent[Object.keys(parent).find(k => k.toLowerCase() === String(name).toLowerCase())]);
          const got = q.where ? w.rows('SELECT * FROM ' + d.name + ' WHERE ' + q.where) : [];
          const lk = got.length ? Object.keys(got[0]).find(k => k.toLowerCase() === key.toLowerCase()) : key;
          out.parents.push({ tab: d.name, parent: Number(parent[key]), rows: got.length, want: wantBy.get(Number(parent[key])) || 0, own: got.every(r => Number(r[lk]) === Number(parent[key])), where: q.where || '' });
        }
        if (details.some(x => x.master === d.name)) walk(d.name, di, tm.tabLevel, w.rows('SELECT * FROM ' + d.name + ' ORDER BY ' + d.name + '_ID'));
      } };
      walk(m.name, mi, Number(tabs[mi] ? tabs[mi].tabLevel || 0 : 0), mAll);
    }
    // W4: every lookup column that is not the parent link resolves to a table with a window, and each value exists there
    for (const t of MODEL.tables) for (const c of t.columns) {
      if (c.isStandard || !c.fkTable || c.fkTable === t.master || !MODEL.tables.some(x => x.name === c.fkTable)) continue;
      const ref = w.one("SELECT c.AD_Reference_ID FROM AD_Column c JOIN AD_Table b ON b.AD_Table_ID=c.AD_Table_ID WHERE b.TableName=? AND c.ColumnName=? AND c.IsActive='Y'", [t.name, c.name]);
      const win = w.one("SELECT AD_Window_ID FROM AD_Table WHERE TableName=? AND IsActive='Y'", [c.fkTable]);
      const missing = Number(w.one(`SELECT COUNT(*) FROM ${t.name} x WHERE x.${c.name} IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ${c.fkTable} y WHERE y.${c.fkTable}_ID = x.${c.name})`));
      const filled = Number(w.one(`SELECT COUNT(*) FROM ${t.name} WHERE ${c.name} IS NOT NULL`));
      out.fk.push({ column: t.name + '.' + c.name, ref: Number(ref), targetWindow: win, filled, missing, ok: (Number(ref) === 18 || Number(ref) === 19) && win != null && missing === 0 && filled === T[t.name].length });
    }
    return out;
  }

  // ── the real bundle ──
  const A = world(), st = await start(A, bundleFile);
  say('§CODE_DICT_WINDOW_START state=' + (st.v && st.v.state) + ' log=' + st.seen.filter(l => /§CODE_DICT_BUNDLE/.test(l)).join('|'));
  const R = read(A);
  for (const x of R.windows) say(`  ${x.active && x.menu >= 1 && x.roleSees.every(Boolean) ? 'PASS' : 'FAIL'} W1 window of ${x.table}: AD_Window_ID=${x.window} active=${x.active} menu_leaves=${x.menu} in the window set of role 102 / role 0=${x.roleSees.join(' / ')}`);
  for (const x of R.tabs) say(`  ${x.ok ? 'PASS' : 'FAIL'} W2 tab ${x.table}${x.master ? ' under ' + x.master + ': level=' + x.level + ' link=' + x.link : ': the master tab, rows=' + x.rows + ' want=' + x.want} grid=[${(x.grid || ['NONE']).join(',')}]`);
  const badParents = R.parents.filter(p => p.rows !== p.want || !p.own);
  for (const p of badParents.slice(0, 8)) say(`  parent ${p.tab}#${p.parent} rows=${p.rows} want=${p.want} own=${p.own} where=${p.where}`);
  const totals = details.map(d => ({ tab: d.name, seen: R.parents.filter(p => p.tab === d.name).reduce((n, p) => n + p.rows, 0), all: T[d.name].length }));
  for (const t of totals) say(`  ${t.seen === t.all ? 'PASS' : 'FAIL'} W3 no orphan in ${t.tab}: rows seen under their parents=${t.seen} of ${t.all}`);
  for (const f of R.fk) say(`  ${f.ok ? 'PASS' : 'FAIL'} W4 lookup ${f.column}: reference=${f.ref} target window=${f.targetWindow} filled=${f.filled} missing=${f.missing}`);

  const ParentRow = { type: 'object', required: ['tab', 'parent', 'rows', 'want', 'own'], properties: { tab: { type: 'string', minLength: 3 }, parent: { type: 'integer', minimum: 1 }, rows: { type: 'integer', minimum: 0 }, want: { type: 'integer', minimum: 0 }, own: { type: 'boolean' } } };
  const wit = Witness('CODE_DICT_WINDOW')
    .population(() => R.parents)
    .schema(ParentRow)
    .invariant('W3 every master record shows exactly its own detail rows', rs => rs.every(p => p.rows === p.want && p.own))
    .invariant('W3 the population is not empty tabs only', rs => rs.filter(p => p.rows > 0).length >= 50)
    .redControl(rs => { rs[0].rows = rs[0].rows + 1; return rs; })
    .run(say);

  // W5 the window answers what the terminal answers
  const tname = 'element_transforms', tid = A.one('SELECT CF_Table_ID FROM CF_Table WHERE Name=?', [tname]);
  const winW = R.parents.length ? A.rows("SELECT * FROM CF_TableAccess WHERE CF_Table_ID=? AND Mode<>'R'", [tid]).length : -1, genW = res.access.filter(a => a.table === tname && a.mode !== 'R').length;
  const w5 = tid != null && winW === genW && genW > 0;
  say(`  ${w5 ? 'PASS' : 'FAIL'} W5 writers of ${tname}: in the window's table=${winW}, the generator's rows=${genW}`);

  // W8 one dictionary for the apps: a table touched by several apps is ONE record and its Access tab holds every app's rows
  const shared = T.CF_Table.filter(t => t.Apps.indexOf(',') > 0), pick = shared.find(t => t.Name === 'elements_meta') || shared[0];
  const once = pick ? Number(A.one('SELECT COUNT(*) FROM CF_Table WHERE Name=?', [pick.Name])) : 0;
  const appsSeen = pick ? A.rows('SELECT DISTINCT m.App AS a FROM CF_TableAccess x JOIN CF_Module m ON m.CF_Module_ID=x.CF_Module_ID WHERE x.CF_Table_ID=? ORDER BY 1', [pick.CF_Table_ID]).map(r => r.a).join(', ') : '';
  const w8 = res.apps.length < 2 ? true : (!!pick && once === 1 && appsSeen === pick.Apps);
  say(`  ${w8 ? 'PASS' : 'FAIL'} W8 apps=${res.apps.join('+')} tables touched by more than one app=${shared.length}; ${pick ? pick.Name : '-'}: records=${once}, apps in its Access tab=[${appsSeen}] want=[${pick ? pick.Apps : ''}]`);

  // W9 (JASAD D1) read-only because each CF_ table is a VIEW (AD_Table.IsView, GridTab.java:155), through the generic grid model; plain names;
  //   Certainty a list whose values cover the rows. RED: the same judge on one table flipped to IsView='N' must see New offered.
  const SH = gen.SHEET, keepLog = console.log; console.log = () => {};
  const judgeRO = () => { const out = []; ADParser.init(A.db); for (const m of masters) { const win = A.one("SELECT AD_Window_ID FROM AD_Table WHERE TableName=? AND IsActive='Y'", [m.name]); const tabs = ADParser.getTabs(A.db, win);
    tabs.forEach((tb, i) => { const tm = GT.open(A.db, tabs, i); out.push({ table: tb.tableName, tab: tb.name, win: A.one('SELECT Name FROM AD_Window WHERE AD_Window_ID=?', [win]), view: A.one('SELECT IsView FROM AD_Table WHERE TableName=?', [tb.tableName]),
      ro: !!tm.isReadOnly, ins: AdGT(tm, 'ins'), del: AdGT(tm, 'del') }); }); } return out; };
  const AdGT = (tm, k) => k === 'ins' ? GT.canInsert(tm, {}) : GT.canDelete(tm, null);
  let ro, roRed;
  try { ro = judgeRO(); A.db.run("UPDATE AD_Table SET IsView='N' WHERE TableName='CF_Call'"); roRed = judgeRO(); A.db.run("UPDATE AD_Table SET IsView='Y' WHERE TableName='CF_Call'"); } finally { console.log = keepLog; }
  const roOk = rs => rs.length === MODEL.tables.length && rs.every(r => r.view === 'Y' && r.ro && !r.ins && !r.del);
  const nameWant = new Map(SH.map(r => [r[0], { tab: r[4], win: r[3] || (SH.find(x => x[0] === r[1]) || [])[3] }])), names = ro.filter(r => nameWant.get(r.table) && r.tab === nameWant.get(r.table).tab && r.win === nameWant.get(r.table).win).length;
  const lists = MODEL.tables.flatMap(t => t.columns.filter(c => c.name === 'Certainty').map(c => ({ t: t.name, ref: Number(A.one("SELECT c.AD_Reference_ID FROM AD_Column c JOIN AD_Table b ON b.AD_Table_ID=c.AD_Table_ID WHERE b.TableName=? AND c.ColumnName='Certainty'", [t.name])),
    outside: T[t.name].filter(r => (c.listValues || []).length && !(c.listValues || []).includes(r.Certainty)).length, isList: !!(c.listValues || []).length })));
  const listOk = lists.filter(l => l.isList).every(l => l.ref === 17 && l.outside === 0) && lists.filter(l => l.isList).length === 2;
  const w9 = roOk(ro) && !roOk(roRed) && names === MODEL.tables.length && listOk;
  for (const r of ro) say(`  ${r.view === 'Y' && r.ro && !r.ins && !r.del ? 'PASS' : 'FAIL'} W9 "${r.win}" › "${r.tab}" (${r.table}): IsView=${r.view} read-only=${r.ro} New=${r.ins} Delete=${r.del}`);
  say(`  ${!roOk(roRed) ? 'PASS' : 'FAIL'} W9 red: CF_Call flipped to IsView=N → New=${roRed.filter(r => r.table === 'CF_Call').map(r => r.ins).join()} (the judge must refuse it)`);
  say(`  ${listOk ? 'PASS' : 'FAIL'} W9 Certainty: ${lists.map(l => l.t + (l.isList ? ' list ref=' + l.ref + ' outside=' + l.outside : ' text')).join(' · ')}`);
  say(`§CODE_DICT_WINDOW_RO tabs=${ro.length}/${MODEL.tables.length} readonly=${ro.filter(r => r.view === 'Y' && r.ro && !r.ins && !r.del).length}/${ro.length} names=${names}/${MODEL.tables.length} lists=${lists.filter(l => l.isList).length} red=${!roOk(roRed) ? 'detected' : 'NOT-detected'} verdict=${w9 ? 'PASS' : 'FAIL'}`);

  // W6 Stop leaves nothing active and no row; Start again gives the same
  const countAll = w => MODEL.tables.map(t => { try { return Number(w.one('SELECT COUNT(*) FROM ' + t.name)); } catch (e) { return -1; } });
  const before = countAll(A);
  await quiet(() => A.reg.stopBundle(mod0.manifest.id));
  const afterStop = countAll(A), winLeft = masters.filter(m => { const win = A.one('SELECT AD_Window_ID FROM AD_Table WHERE TableName=?', [m.name]); return win != null && A.one('SELECT IsActive FROM AD_Window WHERE AD_Window_ID=?', [win]) === 'Y'; }).length;
  const stopOk = afterStop.every(n => n === 0) && winLeft === 0;
  await quiet(() => A.reg.startBundle(mod0.manifest.id));
  const R2 = read(A), again = countAll(A);
  const restartOk = JSON.stringify(again) === JSON.stringify(before) && R2.windows.every(x => x.active) && R2.parents.length === R.parents.length && R2.parents.every(p => p.rows === p.want && p.own);
  say(`  ${stopOk ? 'PASS' : 'FAIL'} W6 Stop: rows left=${JSON.stringify(afterStop)} active windows left=${winLeft}`);
  say(`  ${restartOk ? 'PASS' : 'FAIL'} W6 Start again: rows=${JSON.stringify(again)} (first start ${JSON.stringify(before)})`);

  // W7 a non-local host: refused, nothing staged; and the falsifier
  const src = fs.readFileSync(bundleFile, 'utf8');
  const staged = w => masters.filter(m => w.one("SELECT COUNT(*) FROM AD_Table WHERE TableName=? AND IsActive='Y'", [m.name]) > 0).length;
  async function onHost(file) { const w = world(); global.location = { hostname: 'dev.example' }; let err = null; try { const s = await start(w, file); if (!s.v || s.v.state !== 'ACTIVE') err = 'state ' + (s.v && s.v.state); } catch (e) { err = String(e && e.message); } finally { delete global.location; } return { err, staged: staged(w) }; }
  const refusedJudge = r => !!r.err && /only on a page served from localhost/.test(r.err) && r.staged === 0;
  const h1 = await onHost(bundleFile), w7 = refusedJudge(h1);
  say(`  ${w7 ? 'PASS' : 'FAIL'} W7 on dev.example: refused=${!!h1.err} staged tables=${h1.staged} (${String(h1.err).slice(0, 80)})`);
  const guard = "if (h !== null && !LOCAL.test(h)) throw", noGuard = path.join(tmp, 'noguard.bundle.mjs');
  let red = wit.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0; const redN = 4;
  if (src.split(guard).length === 2) { fs.writeFileSync(noGuard, src.replace(guard, 'if (false) throw')); const h2 = await onHost(noGuard), caught = !refusedJudge(h2) && h2.staged === masters.length; say(`  ${caught ? 'PASS' : 'FAIL'} red: guard removed, the bundle stages on dev.example (staged=${h2.staged}) and the refused judge fails`); if (caught) red++; }
  else say('  FAIL red: the guard line to remove was not found');
  // red (bim-ootb #4162): a world staged the OLD way (the grid flags and the access rows taken out again) must fail W1 and W2: the judge reads what a role sees
  const O = world(); await start(O, bundleFile);
  O.db.run("DELETE FROM AD_Window_Access WHERE AD_Window_ID IN (SELECT AD_Window_ID FROM AD_Table WHERE TableName IN ('CF_Table','CF_Module'))"); O.db.run('UPDATE AD_Field SET IsDisplayedGrid=NULL, SeqNoGrid=NULL WHERE AD_Tab_ID IN (SELECT tb.AD_Tab_ID FROM AD_Tab tb JOIN AD_Table b ON b.AD_Table_ID=tb.AD_Table_ID WHERE b.TableName LIKE \'CF\\_%\' ESCAPE \'\\\')');
  const RO = read(O), caughtOld = RO.windows.every(x => !x.roleSees.some(Boolean)) && RO.tabs.every(x => !x.ok);
  say(`  ${caughtOld ? 'PASS' : 'FAIL'} red: staged the old way (no access rows, no grid flags): no role sees a window (${RO.windows.map(x => x.roleSees.join('/')).join(' ')}) and no tab has a grid (${RO.tabs.filter(x => !x.ok).length}/${RO.tabs.length} fail)`); if (caughtOld) red++;
  // red: detail rows carrying another parent's key must fail W3
  const swapped = path.join(tmp, 'swapped.bundle.mjs'), dataLine = src.split('\n').find(l => l.startsWith('export const DATA = '));
  const D = JSON.parse(dataLine.slice('export const DATA = '.length, -1)); const acc = D.CF_TableAccess, a0 = acc[0].CF_Table_ID, other = acc.find(r => r.CF_Table_ID !== a0).CF_Table_ID;
  for (const r of acc) if (r.CF_Table_ID === a0) { r.CF_Table_ID = other; break; }
  fs.writeFileSync(swapped, src.replace(dataLine, 'export const DATA = ' + JSON.stringify(D) + ';'));
  const B = world(); await start(B, swapped); const RB = read(B), caughtSwap = RB.parents.some(p => p.rows !== p.want);
  say(`  ${caughtSwap ? 'PASS' : 'FAIL'} red: one access row moved to another table's key is seen by W3 (parents off=${RB.parents.filter(p => p.rows !== p.want).length})`); if (caughtSwap) red++;

  const w1 = R.windows.filter(x => x.active && x.menu >= 1 && x.roleSees.every(Boolean)).length, w2 = R.tabs.filter(x => x.ok).length, w3 = R.parents.filter(p => p.rows === p.want && p.own).length, w4 = R.fk.filter(f => f.ok).length;
  const pass = w1 === masters.length && masters.length > 0 && w2 === R.tabs.length && R.tabs.length === MODEL.tables.length && wit.fail === 0 && totals.every(t => t.seen === t.all) && w4 === R.fk.length && R.fk.length >= 2 && w5 && w8 && w9 && stopOk && restartOk && w7 && red === redN;
  const verdict = !R.parents.length ? 'INCONCLUSIVE' : pass ? 'PASS' : 'FAIL';
  say(`§CODE_DICT_WINDOW windows=${w1}/${masters.length} tabs=${w2}/${MODEL.tables.length} parents=${w3}/${R.parents.length} rows=${totals.reduce((n, t) => n + t.seen, 0)}/${totals.reduce((n, t) => n + t.all, 0)} fk=${w4}/${R.fk.length} same_as_terminal=${w5 ? 'Y' : 'N'} apps=${res.apps.length} one_table_many_apps=${w8 ? 'Y' : 'N'} stop=${stopOk ? 'Y' : 'N'} restart=${restartOk ? 'Y' : 'N'} refused=${w7 ? 'Y' : 'N'} red=${red}/${redN} verdict=${verdict}`);
  const logArg = process.argv.indexOf('--log'); if (logArg > 0) fs.writeFileSync(process.argv[logArg + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.log = _log; console.error(e); process.exit(1); });
