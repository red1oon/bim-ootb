#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — W-AD-EDITOR (bim-compiler prompts/JASAD_ROADMAP.md letter V, V2). READ THE LOG after every run: the §AD_EDITOR_W lines carry the evidence.
// PROVES: devtools/code-facts/ad_editor.js, devtools/code-facts/complete.js, devtools/vscode/code-facts/extension.js
// ISSUE it proves or disproves: "a developer typing or reading a SQL string in the editor sees nothing of the Application Dictionary" (and, once it shows: "what it
//   shows is another column's, another table's, or a copy").
//   E1 40 REAL PLACES of erp/ (from CF_TableAccess), 10 each, asked through the ADD-ON (the vscode stub; each answer from `code-facts ad` in a child process):
//      column hover · list values after `<column> = '` · F12 to the target's columns · a table's windows line. Independent side: hand SQL on the dictionary
//      written here, apart from ad_ref.js / erp_hover.js; the tie is a single-table statement or an alias read by this file's own words.
//   E2 UNTIED: a column two tables of the statement could hold offers nothing and says "which table?".
//   E3 RED: a version that takes the statement's FIRST table holding the column offers the wrong list at erp/processes/ImportGLJournal.js (`ase.elementtype='AC'`).
//   E4 THE ADD-ON = THE VERB: the completion labels of `code-facts complete` and the rows of `code-facts ad` = what the add-on shows.
//   E5 STAGED, NOTHING REBUILT: a table, two columns and a three-value list INSERTed into a scratch copy of the dictionary complete and hover.
//   E6 NO DICTIONARY SAID. With no Application Dictionary (CODE_FACTS_AD=/nonexistent) or no Code Dictionary the verdict is INCONCLUSIVE.
// Run it through the lane's heavy-job door after `code-facts dict`:  node devtools/code-facts/tests/witness_ad_editor.js < /dev/null > <log>
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..'), CF = path.join(ROOT, 'devtools', 'code-facts'), CLI = path.join(CF, 'code-facts.js'), EXT = path.join(ROOT, 'devtools', 'vscode', 'code-facts');
const R = require(path.join(CF, 'ad_ref.js')), Query = require(path.join(CF, 'query.js'));
const say = s => console.log(s), inconclusive = why => { say('§AD_EDITOR_W places=0 verdict=INCONCLUSIVE why=' + JSON.stringify(why)); process.exit(0); };
const low = s => String(s).toLowerCase(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), flat = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

(async () => {
  const D = await R.open({ root: ROOT, ad: process.env.CODE_FACTS_AD }); if (!D.ok) inconclusive(D.why);
  delete process.env.CODE_FACTS_AD;
  const dictFile = require(path.join(EXT, 'lib', 'code_dict.js')).dictFile(ROOT); if (!fs.existsSync(dictFile)) inconclusive('no Code Dictionary at ' + dictFile);
  const SQL = await require(process.env.SQLJS)(), dd = new SQL.Database(fs.readFileSync(dictFile)), Q = Query.on(dd), q = D.q;
  // The instrument first: completion REFUSES a dictionary older than the tree (by design: complete.js staleFor), so a commit made after the build turns every completion row below
  //   into nothing. That is no fault of the code under test: say it and judge nothing (this read FAIL in two sessions, 2026-12-25 and 2026-12-30, on a dictionary one commit old).
  { const st = require(path.join(CF, 'complete.js')).staleFor(Q, ROOT, 'erp/ad_parser.js'); if (st) inconclusive('completion answers nothing on this dictionary: ' + st + ' (node devtools/code-facts/code-facts.js dict, then this witness)'); }

  // ── the independent side: hand SQL ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const col = (t, c) => q('SELECT t.tablename AS t, c.columnname AS c, c.name, c.help, c.ismandatory AS man, c.defaultvalue AS def, c.ad_reference_id AS ref, c.ad_reference_value_id AS rv, r.name AS reference ' +
    'FROM ad_column c JOIN ad_table t ON t.ad_table_id = c.ad_table_id LEFT JOIN ad_reference r ON r.ad_reference_id = c.ad_reference_id WHERE lower(t.tablename) = ? AND lower(c.columnname) = ?', [low(t), low(c)])[0];
  const values = x => q("SELECT value, name FROM ad_ref_list WHERE ad_reference_id = ? AND isactive = 'Y'", [x.rv]).map(v => v.value + ' — ' + flat(v.name)).sort();
  const target = x => { if ((x.ref === 18 || x.ref === 30) && x.rv != null) { const r = q('SELECT t.tablename AS t FROM ad_ref_table r JOIN ad_table t ON t.ad_table_id = r.ad_table_id WHERE r.ad_reference_id = ?', [x.rv])[0]; return r && r.t; }
    if ((x.ref === 19 || x.ref === 30) && /_id$/i.test(x.c)) { const r = q('SELECT tablename AS t FROM ad_table WHERE lower(tablename) = ?', [low(x.c.slice(0, -3))])[0]; return r && r.t; } return null; };
  const colNames = t => q("SELECT c.columnname AS c FROM ad_column c JOIN ad_table t ON t.ad_table_id = c.ad_table_id WHERE lower(t.tablename) = ? AND c.isactive = 'Y'", [low(t)]).map(r => r.c).sort();
  const windows = t => [...new Set(q("SELECT w.name AS w, tb.name AS tb, tb.seqno FROM ad_tab tb JOIN ad_window w ON w.ad_window_id = tb.ad_window_id JOIN ad_table t ON t.ad_table_id = tb.ad_table_id WHERE lower(t.tablename) = ? AND tb.isactive = 'Y' AND w.isactive = 'Y' ORDER BY w.name, tb.seqno", [low(t)]).map(r => r.w + ' > ' + r.tb))];
  const adTables = new Set(q('SELECT tablename AS t FROM ad_table', []).map(r => low(r.t)));

  // ── the 40 places: real statements of erp/ ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const st = dd.prepare("SELECT File, Line, lower(TableName) AS T, SqlText FROM CF_TableAccess WHERE File LIKE 'erp/%' AND File NOT LIKE '%/tests/%' AND Mode IN ('R','W') AND Certainty = 'EXACT' ORDER BY File, Line, T"), acc = [];
  while (st.step()) acc.push(st.getAsObject()); st.free();
  const tablesOfLine = {}; acc.forEach(a => { const k = a.File + ':' + a.Line; (tablesOfLine[k] = tablesOfLine[k] || new Set()).add(a.T); });
  const SRC = {}, src = f => SRC[f] || (SRC[f] = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n'));
  // the statement's source = the line it starts on (the witness takes only places it can see on that line); `col` must stand there once as `col =`
  const found = (a, re) => { const L = src(a.File)[a.Line - 1] || '', m = re.exec(L); return m && /["'`]\s*(SELECT|UPDATE|DELETE|INSERT)\b/.test(L) ? { m, L } : null; };
  const singles = acc.filter(a => tablesOfLine[a.File + ':' + a.Line].size === 1 && adTables.has(a.T) && /^\s*(SELECT|UPDATE|DELETE)\b/i.test(a.SqlText) && (a.SqlText.match(/\bSELECT\b/gi) || []).length <= 1);
  const pick = (kind, want, judgeCol, re, at) => {
    const out = [], seen = new Set(), files = {};
    for (const a of singles) { if (out.length >= want) break; if ((files[a.File] || 0) >= 2) continue;
      for (const c of colNames(a.T)) { if (seen.has(a.T + '.' + low(c))) continue; const x = col(a.T, c); if (!x || !judgeCol(x)) continue; const f = found(a, re(c)); if (!f) continue;
        seen.add(a.T + '.' + low(c)); files[a.File] = (files[a.File] || 0) + 1; out.push({ kind, file: a.File, line: a.Line, ch: at(f.m, c), table: x.t, column: x.c, x }); break; } }
    return out;
  };
  const whole = c => '(?<![\\w.])(' + c + ')';
  const hoverAlias = [];   // qualified columns in statements of SEVERAL tables: the alias is read by this file's own words, FROM|JOIN <table> <alias>
  for (const a of acc) { if (hoverAlias.length >= 2) break; if (tablesOfLine[a.File + ':' + a.Line].size < 2 || !adTables.has(a.T)) continue;
    const al = new RegExp('\\b(?:FROM|JOIN)\\s+' + a.T + '\\s+(?:AS\\s+)?(?!WHERE|JOIN|ON|LEFT|INNER|SET|ORDER|GROUP)([a-z]\\w*)\\b', 'i').exec(a.SqlText); if (!al || hoverAlias.some(h => h.file === a.File)) continue;
    for (const c of colNames(a.T)) { const f = found(a, new RegExp('(?<![\\w.])' + al[1] + '\\.(' + c + ')\\b', 'i')); if (!f) continue;
      hoverAlias.push({ kind: 'hover', file: a.File, line: a.Line, ch: f.m.index + al[1].length + 2, table: col(a.T, c).t, column: col(a.T, c).c, x: col(a.T, c), alias: al[1] }); break; } }
  const hovers = hoverAlias.concat(pick('hover', 10 - hoverAlias.length, x => !!x.name && x.ref !== 17 && !/_id$/i.test(x.c), c => new RegExp(whole(c) + '\\s*=', 'i'), m => m.index + 1));
  const gl = 'erp/processes/ImportGLJournal.js', glLine = src(gl).findIndex(l => /ase\.elementtype='AC'/i.test(l)) + 1, glPlace = glLine ? [{ kind: 'values', file: gl, line: glLine, ch: src(gl)[glLine - 1].search(/ase\.elementtype='AC'/i) + "ase.elementtype='".length,
    table: 'C_AcctSchema_Element', column: 'ElementType', x: col('C_AcctSchema_Element', 'ElementType') }] : [];
  const lists = glPlace.concat(pick('values', 10 - glPlace.length, x => x.ref === 17 && x.rv != null, c => new RegExp(whole(c) + "\\s*(?:=|<>|!=)\\s*\\\\?'", 'i'), m => m.index + m[0].length));
  const f12s = pick('f12', 10, x => !!target(x), c => new RegExp(whole(c) + '\\b', 'i'), m => m.index + 1);
  const tabs = []; { const seen = new Set(), files = {};
    for (const a of singles) { if (tabs.length >= 10) break; if (seen.has(a.T) || (files[a.File] || 0) >= 2) continue; const f = found(a, new RegExp('\\b(?:FROM|UPDATE)\\s+(' + a.T + ')\\b', 'i')); if (!f) continue;
      seen.add(a.T); files[a.File] = (files[a.File] || 0) + 1; tabs.push({ kind: 'table', file: a.File, line: a.Line, ch: f.m.index + f.m[0].length - 2, table: a.T }); } }
  const places = hovers.concat(lists, f12s, tabs), count = k => places.filter(p => p.kind === k).length;
  say(D.line);
  say('  places=' + places.length + ' hover=' + count('hover') + ' (by alias ' + hoverAlias.length + ') values=' + count('values') + ' f12=' + count('f12') + ' table=' + count('table') + ' candidates=' + singles.length);
  if (places.length < 40) say('  too few real places: ' + places.length);

  // ── the add-on, through the stub ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'w_ad_editor_'));
  const { reg, vscodeStub } = require(path.join(EXT, 'tests', 'vscode_stub.js')).install(ROOT); let adSetting = '';
  vscodeStub.workspace.getConfiguration = () => ({ get: k => (k === 'adDatabase' ? adSetting : '') });
  const api = require(path.join(EXT, 'extension.js')).activate({ subscriptions: [], extensionPath: EXT, storageUri: { fsPath: path.join(tmp, 'store') } }); await api.whenDict();
  const docOf = (file, text) => { const L = text.split('\n'); return { uri: { fsPath: path.join(ROOT, file) }, getText: () => text, lineAt: i => ({ text: L[i] || '' }), lineCount: L.length }; };
  const hoverNow = (doc, pos) => reg.hover.map(h => h.p.provideHover(doc, pos)).filter(Boolean).map(h => h.contents.value).filter(v => /Application Dictionary|which table\?|not in the AD|asking the business dictionary|\(Code Dictionary\)/.test(v)).join('\n');   // the providers answer at once
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const AD_SAID = /Application Dictionary|which table\?|not in the AD/;
  // hover until the dictionary's answer is kept: what a second and third hover of a person shows
  const hoverAt = async (doc, pos) => { for (let n = 0; n < 1800; n++) { const h = hoverNow(doc, pos); if (AD_SAID.test(h) && !h.includes('asking the business dictionary')) return h; await wait(100); } return hoverNow(doc, pos); };
  const completeAt = async (doc, pos) => (await Promise.all(reg.completion.map(c => c.p.provideCompletionItems(doc, pos)))).flat().filter(Boolean);
  const defineAt = async (doc, pos) => (await Promise.all(reg.definition.map(d => d.p.provideDefinition(doc, pos)))).filter(l => l && /^code-facts-ad:/.test(l.uri.fsPath))[0] || null;
  const page = async loc => reg.content[0].p.provideTextDocumentContent(loc.uri);

  const judged = { hover: 0, values: 0, f12: 0, table: 0 }, miss = [];
  const t0 = Date.now();
  for (const p of places) {
    const doc = docOf(p.file, src(p.file).join('\n')), pos = { line: p.line - 1, character: p.ch }; let good = false, got = '';
    if (p.kind === 'hover') {
      const h = await hoverAt(doc, pos), x = p.x; got = h.split('\n')[0];
      good = h.startsWith('**' + p.table + '.' + p.column + '** · Application Dictionary') && h.includes('**' + flat(x.name) + '** · ' + x.reference) && (x.man !== 'Y' || / · mandatory/.test(h)) && (!x.def || h.includes('default ' + flat(x.def))) && (!x.help || h.includes(flat(x.help)));
      const items = await completeAt(doc, pos);   // the completion's Detail = AD Name · reference
      const it = items.find(i => low(i.insertText) === low(p.column)); if (!it || !it.detail.startsWith(flat(x.name) + ' · ' + x.reference)) { good = false; got += ' | completion detail=' + (it && it.detail) + ' items=' + items.length; }
    } else if (p.kind === 'values') {
      const items = await completeAt(doc, pos), labels = items.map(i => i.label).sort(), want = values(p.x); got = labels.join(', ');
      good = want.length > 0 && same(labels, want) && items.every(i => i.insertText === i.label.split(' — ')[0] && i.detail.includes(p.table + '.' + p.column));
    } else if (p.kind === 'f12') {
      const loc = await defineAt(doc, pos), to = target(p.x), text = loc ? await page(loc) : ''; got = loc ? loc.uri.fsPath : 'no definition';
      const rows = text.split('\n\n')[1] || '', names = rows.split('\n').map(l => l.split(' ')[0]).filter(Boolean).sort();
      good = !!loc && low(loc.uri.fsPath) === 'code-facts-ad:/' + low(to) && same(names, colNames(to));
    } else {
      const h = await hoverAt(doc, pos), want = windows(p.table); got = (h.split('\n').find(l => /^Windows/.test(l)) || h).slice(0, 120);
      const line = 'Windows (Application Dictionary): ' + (want.length ? want.slice(0, 8).join(' · ') + (want.length > 8 ? ' · and ' + (want.length - 8) + ' more' : '') : 'on no window');
      good = h.split('\n').includes(line);
    }
    if (good) judged[p.kind]++; else miss.push(p.kind + ' ' + p.file + ':' + p.line + ':' + p.ch + ' ' + (p.table || '') + '.' + (p.column || '') + ' got=' + got);
  }
  miss.slice(0, 12).forEach(m => say('  miss ' + m));
  say('  E1 hover=' + judged.hover + '/' + count('hover') + ' values=' + judged.values + '/' + count('values') + ' f12=' + judged.f12 + '/' + count('f12') + ' table=' + judged.table + '/' + count('table') + ' ms=' + (Date.now() - t0));

  // ── E2: untied ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const PL = 'viewer/zz_ad_editor_planted.js';   // never written to disk
  const at = (text, mark) => { const off = text.indexOf(mark), before = text.slice(0, off).split('\n'); return { doc: docOf(PL, text.replace(mark, '')), pos: { line: before.length - 1, character: before[before.length - 1].length } }; };
  const u1 = at('var a = q("SELECT c_element_id FROM c_elementvalue, c_element WHERE c_ele\u00a6ment_id = 1");\n', '\u00a6'), u2 = at('var b = q("SELECT * FROM c_order o, c_invoice i WHERE docstatus = \'\u00a6\'");\n', '\u00a6');
  const h1 = await hoverAt(u1.doc, u1.pos), c1 = await completeAt(u1.doc, u1.pos), h2 = await completeAt(u2.doc, u2.pos), d1 = await defineAt(u1.doc, u1.pos);
  const offeredUntied = c1.length + h2.length + (d1 ? 1 : 0), untiedOk = offeredUntied === 0 && /which table\? c_elementvalue, c_element/.test(h1);
  say('  E2 ' + (untiedOk ? 'PASS' : 'FAIL') + ' untied: offered=' + offeredUntied + ' hover=' + JSON.stringify(h1));

  // ── E3: the red control ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  let red = 0, redNote = 'the place is gone';
  if (glPlace.length) {
    const stmt = src(gl)[glLine - 1], order = [...stmt.matchAll(/\b(?:FROM|JOIN)\s+(\w+)/gi)].map(m => low(m[1]));
    const first = order.find(t => col(t, 'elementtype')), naive = first ? values(col(first, 'elementtype')) : [], mine = (await completeAt(docOf(gl, src(gl).join('\n')), { line: glLine - 1, character: glPlace[0].ch })).map(i => i.label);
    const has = a => a.some(l => l.startsWith('AC — '));
    red = has(mine) && !has(naive) ? 1 : 0;
    redNote = 'statement tables=' + order.join(',') + ' · first table holding the column=' + first + ' offers ' + naive.map(l => l.split(' — ')[0]).join(',') + " (no 'AC') · the first table " + order[0] + (col(order[0], 'elementtype') ? ' holds it' : ' has no such column') + ' · ours offers AC=' + has(mine);
  }
  say('  E3 ' + (red ? 'PASS' : 'FAIL') + ' RED: ' + redNote);

  // ── E4: the add-on = the verb ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const verb = args => { const r = cp.spawnSync(process.execPath, [CLI, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64e6, env: process.env }); try { return JSON.parse(r.stdout); } catch (e) { say('  verb ' + args.join(' ') + ' gave no JSON: ' + String(r.stderr).trim().split('\n').pop()); return null; } };
  let asked = 0, agreed = 0;
  for (const p of [hovers.filter(x => !x.alias)[0], lists[0], lists[1]].filter(Boolean)) {
    asked++; const j = verb(['complete', p.file, String(p.line), String(p.ch + 1), '--json']), items = await completeAt(docOf(p.file, src(p.file).join('\n')), { line: p.line - 1, character: p.ch });
    if (j && items.length && same(items.map(i => i.label), j.rows.map(x => x.Label)) && items.every((i, n) => i.detail.startsWith(j.rows[n].Detail))) agreed++; else say('  E4 differ complete ' + p.file + ':' + p.line + ' addon=' + items.length + ' verb=' + (j && j.rows.length));
  }
  for (const p of [hovers[0], hovers[hovers.length - 1], lists[0]].filter(Boolean)) {
    asked++; const j = verb(['ad', p.table + '.' + p.column, '--json']), on = p.kind === 'values' ? src(p.file)[p.line - 1].slice(0, p.ch).toLowerCase().lastIndexOf(low(p.column)) + 1 : p.ch;   // the hover stands on the column's name, not in its value
    const h = await hoverAt(docOf(p.file, src(p.file).join('\n')), { line: p.line - 1, character: on });
    const all = j && j.every(r => r.Kind === 'dictionary' ? h.includes(r.Note) : r.Step === 'field' ? h.includes(r.Name) || r.Kind === 'shown on' : h.includes('`' + r.Name + '`') && (!r.At || h.includes('[' + r.At + '](')));
    if (all) agreed++; else say('  E4 differ ad ' + p.table + '.' + p.column);
  }
  const addonSame = asked === 6 && agreed === asked;
  say('  E4 ' + (addonSame ? 'PASS' : 'FAIL') + ' the add-on shows what the verb returns: ' + agreed + '/' + asked);

  // ── E5: staged, nothing rebuilt ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const planted = path.join(tmp, 'staged_tenant.db'), T = 99900001, RF = 99900002, W = 99900003;
  { const db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'erp', 'ad_seed.db')));
    db.run("INSERT INTO ad_table (ad_table_id, tablename, name, isactive, entitytype) VALUES (" + T + ", 'ZZ_Staged', 'Staged Thing', 'Y', 'U')");
    db.run("INSERT INTO ad_reference (ad_reference_id, name, validationtype, isactive) VALUES (" + RF + ", 'ZZ_Staged Kind', 'L', 'Y')");
    ['A=Alpha', 'B=Beta', 'C=Gamma'].forEach((v, i) => db.run("INSERT INTO ad_ref_list (ad_ref_list_id, ad_reference_id, value, name, isactive) VALUES (?, ?, ?, ?, 'Y')", [RF + 10 + i, RF, v.split('=')[0], v.split('=')[1]]));
    db.run("INSERT INTO ad_column (ad_column_id, ad_table_id, columnname, name, help, ad_reference_id, ad_reference_value_id, ismandatory, isactive, seqno) VALUES (" + (T + 10) + ", " + T + ", 'ZZ_Kind', 'Kind', 'The kind of staged thing', 17, " + RF + ", 'Y', 'Y', 10)");
    db.run("INSERT INTO ad_column (ad_column_id, ad_table_id, columnname, name, ad_reference_id, ismandatory, isactive, seqno) VALUES (" + (T + 11) + ", " + T + ", 'C_BPartner_ID', 'Business Partner', 19, 'N', 'Y', 20)");
    db.run("INSERT INTO ad_window (ad_window_id, name, isactive) VALUES (" + W + ", 'ZZ Staged Window', 'Y')");
    db.run("INSERT INTO ad_tab (ad_tab_id, ad_window_id, ad_table_id, name, seqno, tablevel, isreadonly, isactive) VALUES (" + (W + 1) + ", " + W + ", " + T + ", 'Staged', 10, 0, 'N', 'Y')");
    fs.writeFileSync(planted, Buffer.from(db.export())); db.close(); }
  const s1 = at('var c = q("SELECT ZZ_\u00a6 FROM ZZ_Staged");\n', '\u00a6'), s2 = at('var d = q("SELECT 1 FROM ZZ_Staged WHERE ZZ_Kind = \'\u00a6\'");\n', '\u00a6'), s3 = at('var e = q("SELECT ZZ_Ki\u00a6nd FROM ZZ_Staged");\n', '\u00a6'), s4 = at('var f = q("SELECT 1 FROM ZZ_Sta\u00a6ged");\n', '\u00a6');
  const before = await completeAt(s2.doc, s2.pos);   // the app's own dictionary: it has no such table
  adSetting = planted;
  const cols = await completeAt(s1.doc, s1.pos), vals = await completeAt(s2.doc, s2.pos), hov = await hoverAt(s3.doc, s3.pos), tab = await hoverAt(s4.doc, s4.pos);
  const seen = [same(cols.map(i => i.label), ['ZZ_Kind']), cols[0] && cols[0].detail.startsWith('Kind · List'), same(vals.map(i => i.label), ['A — Alpha', 'B — Beta', 'C — Gamma']), hov.includes('**ZZ_Staged.ZZ_Kind**') && hov.includes('The kind of staged thing'), tab.includes('ZZ Staged Window > Staged'), before.length === 0];
  say('  E5 ' + (seen.every(Boolean) ? 'PASS' : 'FAIL') + ' staged, nothing rebuilt: ' + seen.filter(Boolean).length + '/' + seen.length + ' columns=' + cols.map(i => i.label) + ' values=' + vals.length + ' before=' + before.length);

  // ── E7: a hover never waits for a kernel start; a child that never answers is said and killed ───────────────────────────────────────────────────
  adSetting = path.join(ROOT, 'erp', 'ad_seed.db');   // another setting = nothing kept yet
  const hasCode = v => /\(Code Dictionary\)/.test(v), hasWin = v => /^Windows \(Application Dictionary\)/m.test(v);
  const f1 = at('var g = q("SELECT * FROM c_dunn\u00a6ing");\n', '\u00a6');
  let t1 = Date.now(); const first = hoverNow(f1.doc, f1.pos), firstMs = Date.now() - t1, S1 = api.adStats(), running = S1.running.size, ran = S1.ran;
  hoverNow(f1.doc, f1.pos); const oneChild = S1.ran === ran && ran === 1;
  const later = await hoverAt(f1.doc, f1.pos);
  const atOnce = hasCode(first) && !hasWin(first) && firstMs < 1000 && running === 1, lineThere = hasCode(later) && hasWin(later);
  const f2 = at('var h = q("SELECT DocSt\u00a6atus FROM C_Dunning");\n', '\u00a6'); t1 = Date.now(); const col1 = hoverNow(f2.doc, f2.pos), colMs = Date.now() - t1;
  const colAtOnce = colMs < 1000 && col1.includes('asking the business dictionary');
  const sleeper = path.join(tmp, 'never_answers.js'); fs.writeFileSync(sleeper, 'setInterval(() => {}, 1000);\n');
  process.env.CODE_FACTS_AD_VERB = sleeper; process.env.CODE_FACTS_AD_TIMEOUT_MS = '1500'; adSetting = sleeper;
  const n1 = hoverNow(f1.doc, f1.pos), pid = [...api.adStats().running][0]; t1 = Date.now();
  const noRows = await completeAt(s2.doc, s2.pos), waited = Date.now() - t1;   // completion may wait: it must come back at the limit
  const n2 = hoverNow(f1.doc, f1.pos); await wait(300);
  let alive = false; try { process.kill(pid, 0); alive = true; } catch (e) { /* gone */ }
  const timedOut = !hasWin(n1) && !!pid && noRows.length === 0 && waited < 20000 && n2.includes('the business dictionary did not answer in 1.5 s') && !alive;
  await wait(2000); const left = api.adStats().running.size;
  delete process.env.CODE_FACTS_AD_VERB; delete process.env.CODE_FACTS_AD_TIMEOUT_MS; adSetting = '';
  // RED: the version that waits for the answer before it shows anything fails the same "under a second" row
  const blocking = require(path.join(CF, 'ad_editor.js')).child(ROOT, null); t1 = Date.now(); const bt = await blocking.table('c_dunning'), blockMs = Date.now() - t1; const red2 = bt.windows && blockMs >= 1000 ? 1 : 0;
  const neverWaits = atOnce && oneChild && lineThere && colAtOnce && timedOut && left === 0;
  say('  E7 ' + (neverWaits ? 'PASS' : 'FAIL') + ' first_table_hover_ms=' + firstMs + ' child_running=' + running + ' code_text=' + hasCode(first) + ' windows_line=' + hasWin(first) + ' one_child=' + oneChild + ' line_after=' + lineThere +
    ' first_column_hover_ms=' + colMs + ' timeout_said=' + n2.includes('did not answer in 1.5 s') + ' completion_back_ms=' + waited + ' planted_pid_alive=' + alive + ' running_left=' + left);
  say('  E7 ' + (red2 ? 'PASS' : 'FAIL') + ' RED: the blocking version shows nothing for ' + blockMs + ' ms');

  // ── E6: no dictionary is said ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  adSetting = path.join(tmp, 'no_such.db');
  const gone = await hoverAt(s3.doc, s3.pos), noItems = await completeAt(s2.doc, s2.pos), said = /no answer \(no dictionary file at /.test(gone) && noItems.length === 0;
  say('  E6 ' + (said ? 'PASS' : 'FAIL') + ' no dictionary file: ' + JSON.stringify(gone.split('\n')[0].replace(tmp, '<tmp>')));
  adSetting = ''; dd.close(); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp */ }

  const all = count('hover') === 10 && count('values') === 10 && count('f12') === 10 && count('table') === 10;
  const ok = all && judged.hover === 10 && judged.values === 10 && judged.f12 === 10 && judged.table === 10 && untiedOk && addonSame && seen.every(Boolean) && said && neverWaits && red === 1 && red2 === 1;
  say('§AD_EDITOR_W places=' + places.length + ' hover_same=' + judged.hover + '/' + count('hover') + ' values_same=' + judged.values + '/' + count('values') + ' f12_same=' + judged.f12 + '/' + count('f12') + ' table_same=' + judged.table + '/' + count('table') +
    ' offered_untied=' + offeredUntied + ' addon_same=' + agreed + '/' + asked + ' staged_seen=' + seen.filter(Boolean).length + '/' + seen.length + ' never_waits=' + (neverWaits ? 'Y' : 'N') + ' first_hover_ms=' + firstMs + ' planted=' + [untiedOk, said, timedOut].filter(Boolean).length + '/3 red=' + (red + red2) + '/2 verdict=' + (!places.length ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL'));
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
