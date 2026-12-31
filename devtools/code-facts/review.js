// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter R, R3 (`code-facts review`). Witness: devtools/code-facts/tests/witness_review.js (W-REVIEW).
//   Read the log after every run: exit code is not evidence.
// ISSUE: a reviewer, and the author before a push, asks the same questions of every branch (a new table writer, is it declared? a new save, is it the dictionary save? a
//   statement SQLite cannot read, a field that lost its writer, a number that moved): four verbs, a loop over the changed files, and judgement.
// WHAT:  review({ root, base }) -> rows Kind | File | Line | What | Verdict | Do, from TWO dictionaries: the base commit's (built once per commit and kept: broken_tables.js) and the
//   working tree's. It measures nothing itself: each kind asks a part that exists (named beside it in KINDS). A kind whose part cannot answer gives a row "not judged: <why>".
//   KINDS is a table: another question about a branch is one more line of it.
//   The base is the commit the branch left `base` at (git merge-base): what the main branch gained since is not this branch's change.
// It gates nothing, edits nothing, and writes nothing inside the repo.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const TOOL = path.join(__dirname, '..', '..'), at = (...p) => path.join(TOOL, ...p);
const F = require('./fields.js'), BT = require('./broken_tables.js'), RT = require('./ratchet.js'), G = require(at('scripts', 'gen_code_dict.js')), FZ = require(at('scripts', 'dict_save_freeze.js'));
const COLS = ['Kind', 'File', 'Line', 'What', 'Verdict', 'Do'];
const TO_DO = new Set(['BROKEN', 'DECLARE', 'MOVE']), CODE = /\.(?:[mc]?js|ts|html)$/;
const flat = s => String(s).replace(/\s+/g, ' ').trim(), cut = (t, n) => { t = flat(t); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const row = (File, Line, What, Verdict, Do) => ({ File: File || '', Line: Line || 0, What: flat(What), Verdict, Do: Do || '' });
const why = e => cut(String((e && (e.stderr || e.message)) || e).trim().split('\n')[0], 200);
const git = (root, ...a) => cp.execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });

// ── what several kinds ask of the two sides ─────────────────────────────────────────────────────────────────────
const accessOf = side => side.st.flatMap(s => s.acc.map(([table, mode]) => ({ app: s.app, file: s.file, line: s.line, table, mode, certainty: s.cert, handle: s.handle, sql: s.sql, loadedBy: s.loadedBy })));
const named = a => a.certainty !== 'DYNAMIC';
/** The contract of the working tree, app by app: gen_code_dict.js judgeWriters, the function W-TABLE-CONTRACT calls. An app with no questions.json declares nothing yet: it is not judged. */
function contract(c) {
  if (c._contract) return c._contract;
  const out = c._contract = { pairs: [], newTables: new Set(), noFile: [], undeclared: new Map() };
  for (const app of new Set(c.after.st.map(s => s.app))) {
    const q = G.readQuestions(c.root, app); if (!q.exists) { out.noFile.push(app); continue; }
    const j = G.judgeWriters({ access: c.access }, G.declaredWriters(q.doc), app);
    out.pairs.push(...j.pairs.map(p => Object.assign({ app }, p))); j.newTables.forEach(t => out.newTables.add(t)); out.undeclared.set(app, j.pairs.filter(p => !p.declared).length);
  }
  return out;
}
/** The rows of `now` that `was` does not hold, counted: a statement that only moved is not new; a second one of the same text is. Where one text is there several times, those on changed lines first. */
function added(was, now, key, changed) {
  const n = new Map(), by = new Map(), out = []; for (const x of was) n.set(key(x), (n.get(key(x)) || 0) + 1);
  for (const x of now) (by.get(key(x)) || by.set(key(x), []).get(key(x))).push(x);
  for (const [k, xs] of by) out.push(...xs.slice().sort((a, b) => changed(b) - changed(a)).slice(0, Math.max(0, xs.length - (n.get(k) || 0))));
  return out;
}

// ── the kinds ───────────────────────────────────────────────────────────────────────────────────────────────────
function tableRows(c) {
  const made = side => side.st.filter(s => s.ddl && /^\s*CREATE\b.*?\b(?:TABLE|VIEW)\b/i.test(s.sql) && s.cert !== 'DYNAMIC').map(s => ({ table: s.tables[0], file: s.file, line: s.line }));
  const facts = [['created', made(c.before), made(c.after)]].concat([['first written', m => m !== 'R'], ['first read', m => m === 'R']].map(([say, is]) => [say, c.accessBefore.filter(a => named(a) && is(a.mode)), c.access.filter(a => named(a) && is(a.mode))]));
  const by = new Map(), K = contract(c);
  for (const [say, was, now] of facts) { const had = new Set(was.map(x => x.table)); for (const x of now) if (x.table && !had.has(x.table)) { const r = by.get(x.table) || { says: new Set(), first: x }; r.says.add(say); by.set(x.table, r); } }
  return [...by].map(([t, r]) => { const lacks = K.newTables.has(t); return row(r.first.file, r.first.line, t + ': ' + [...r.says].join(', ') + ' by this change' + (lacks ? '; no questions.json has a "writes ' + t + '" line' : ''), lacks ? 'DECLARE' : 'INFO', lacks ? 'node scripts/gen_code_dict.js --declare' : ''); });
}
function writerRows(c) {
  const K = contract(c), was = new Set(c.accessBefore.filter(a => named(a) && a.mode !== 'R').map(a => a.table + '|' + a.file)), old = new Set(c.before.st.map(s => s.file + '|' + s.sql));
  const rows = K.pairs.filter(p => !p.declared || !was.has(p.table + '|' + p.file)).map(p => {
    const sites = c.access.filter(a => a.file === p.file && a.table === p.table && a.mode !== 'R' && named(a)), s = sites.find(a => !old.has(a.file + '|' + a.sql)) || sites[0];
    return row(p.file, s.line, 'writes ' + p.table + (p.declared ? ', declared in ' : ', not on its line in ') + p.app + '/questions.json' + (was.has(p.table + '|' + p.file) ? ' (it wrote it at the base too)' : ''), p.declared ? 'OK' : 'DECLARE', p.declared ? '' : 'code-facts advise ' + p.file + ' --fix, and say in the PR why the new writer is needed'); });
  return rows.concat(K.noFile.filter(app => c.access.some(a => a.file.startsWith(app + '/') && a.mode !== 'R' && named(a) && !was.has(a.table + '|' + a.file))).map(app => row('', 0, 'not judged: ' + app + '/ has no questions.json, so nothing says which file may write a table there', 'LOOK', 'node scripts/gen_code_dict.js --app ' + app + ' --declare')));
}
/** §SOC S1: a file one app takes from another: undeclared, or declared and first taken at a place this branch changed. */
function crossRows(c) {
  const X = require(at('scripts', 'lib', 'cross_app.js'));
  return X.judge(c.root).pairs.map(t => ({ t, p: t.places.find(p => c.isChanged(p)) || t.places[0] })).filter(({ t }) => !t.declared || t.places.every(p => c.isChanged(p))).map(({ t, p }) =>
    row(p.file, p.line, t.app + '/ takes ' + t.file + ' from ' + t.from + '/, ' + (t.declared ? 'declared in ' : 'not on a line of ') + t.app + '/questions.json', t.declared ? 'LOOK' : 'DECLARE', t.declared ? 'common/ is the better home' : 'put it in common/, or add {"question":"' + X.questionOf(t.file) + '"} to ' + t.app + '/questions.json and say in the PR why'));
}
function saveRows(c) {
  const engine = a => /^DictSave\./.test(a.handle), save = a => a.mode === 'W' && (engine(a) || G.isHandRowSave(a)), key = a => [a.file.split('/')[0], engine(a) ? 'engine' : 'hand', a.sql].join('|');
  const fresh = added(c.accessBefore.filter(save), c.access.filter(save), key, c.isChanged); if (!fresh.length) return [];
  const f = path.join(c.root, FZ.FILE), doc = Object.assign({ sites: [], new: [], stays: [] }, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}), pairs = new Map();
  const pairOf = file => { if (!pairs.has(file)) { const mine = r => r.file === file, p = FZ.pairUp(doc.sites.filter(mine), new Map([[file, FZ.engineCalls(fs.readFileSync(path.join(c.root, file), 'utf8'))]]), doc.new.filter(mine)); pairs.set(file, new Map([...p.calls].map(([r, call]) => [call.line + '|' + call.table, r]))); } return pairs.get(file); };
  return fresh.map(a => {
    if (engine(a)) { const r = pairOf(a.file).get(a.line + '|' + a.table), isNew = r && doc.new.includes(r);
      return row(a.file, a.line, 'a save through the dictionary save (' + a.handle + ' ' + a.table + ')' + (r ? ', on the list W-DICT-SAVE proves (' + (isNew ? 'written new' : 'moved from ' + r.file + ':' + r.line + ' at ' + r.commit) + ')' : ', with no row in ' + FZ.FILE + ': W-DICT-SAVE fails it'), r ? 'OK' : 'DECLARE', r ? '' : 'node scripts/dict_save_freeze.js --new ' + a.file + ':' + a.line); }
    const s = doc.stays.find(x => x.file === a.file && flat(x.sql) === flat(a.sql));
    return row(a.file, a.line, 'a hand-written row save: ' + cut(a.sql, 120) + (s ? ' · it stays: ' + s.why : ''), s ? 'STAYS' : 'MOVE', s ? '' : 'write it as DictSave.<verb>(…), or say why it stays: node scripts/dict_save_freeze.js --stays "<reason>" ' + a.file + ':' + a.line); });
}
function sqlRows(c) {
  const j = c.tables, had = new Set(c.before.st.map(s => s.app + '|' + s.sql)), broken = new Set(j.rows.map(r => r.File + ':' + r.Line + '|' + r.Statement)), seen = new Set();
  const says = s => s.cert === 'DYNAMIC' ? 'its table name is built at run time: the dictionary cannot say which table it touches' : s.cert === 'PARTIAL' ? 'SQLite prepared it with its run-time part left out: it may touch more' : s.cert === 'DIFF' ? 'SQLite and the dictionary read its tables differently' : 'SQLite: ' + s.detail;
  return j.rows.map(r => row(r.File, r.Line, BT.message(r) + (r.Where === 'app' ? '' : ' (a test)'), 'BROKEN', 'make the statement and the table agree again'))
    .concat(j.hidden.map(h => row(h.File, h.Line, BT.sayHidden(h).replace(/^\S+ /, ''), 'LOOK', 'read the statements on ' + h.Table + ' by hand: code-facts q @readers ' + h.Table)))
    .concat(c.after.st.filter(s => s.cert !== 'EXACT' && !had.has(s.app + '|' + s.sql)).filter(s => { const k = s.file + ':' + s.line + '|' + s.sql; if (broken.has(k) || seen.has(k)) return false; seen.add(k); return true; })
      .map(s => row(s.file, s.line, cut(s.sql, 160) + ' · ' + says(s), 'LOOK', s.cert === 'DYNAMIC' ? 'write the table name in the SQL, or keep it and know no tool follows it' : 'read it by hand')));
}
function fieldRows(c) {
  const was = c.fieldsBefore, now = c.fieldsAfter, j = F.judge(was, now), rows = j.rows.map(r => row(r.File, r.Line, F.say(r).replace(/^[^ ]+ (?:error|warning \(a test\)): /, '') + (r.Where === 'app' ? '' : ' (a test)'), 'BROKEN', r.Kind === 'lost-writer' ? 'remove the read, or set the field again' : 'set the field, or correct its name'));
  const wasUnread = new Set(F.unreadOf(was).map(u => u.Field)), unread = new Map(F.markKept(c.root, now, F.unreadOf(now)).map(u => [u.Field, u])), none = { w: [], app: [], tests: [] };
  for (const n of Object.keys(now).sort()) {
    const a = F.facts(now[n]), b = was[n] ? F.facts(was[n]) : none, u = unread.get(n); if (!a.w.length) continue;
    if (u && !u.Kept && !wasUnread.has(n)) rows.push(row(u.File, u.Line, 'APP.' + n + ' is set here' + (b.w.length ? '; the last app line that read it is gone' : ' for the first time') + '; no app code reads it' + (u.TestReads ? ' (a test does: ' + u.TestFiles + ')' : ''), 'UNREAD', 'read it, remove it, or say why it stays: // KEEP: <why>'));
    else if (!b.w.length) rows.push(row(a.w[0][0], a.w[0][1], 'APP.' + n + ' is set for the first time' + (u ? '; kept: ' + u.Kept : ''), 'OK'));
    else if (!b.app.length && a.app.length) rows.push(row(a.app[0][0], a.app[0][1], 'APP.' + n + ' is read by app code for the first time', 'OK'));
  }
  return rows;
}
function globalRows(c) {
  const had = new Set(c.before.globals.map(g => g[0])), seen = new Set(), twice = new Set(c.before.twice.map(t => t.App + '|' + t.Field)), wrote = new Set(Object.entries(c.fieldsBefore).flatMap(([n, s]) => (s.w || []).map(w => n + '|' + w[0])));
  return c.after.globals.filter(([n]) => !had.has(n) && !seen.has(n) && seen.add(n)).map(([n, file, line]) => row(file, line, 'publishes a new global: ' + n, 'INFO'))
    .concat(c.after.twice.filter(t => !twice.has(t.App + '|' + t.Field)).map(t => { const p = t.Files.find(f => !wrote.has(t.Field + '|' + f.split(':')[0])) || t.Files[t.Files.length - 1], [file, line] = p.split(':');
      return row(file, +line, 'APP.' + t.Field + ' is a function defined in ' + t.Files.length + ' places of ' + t.App + ' now: ' + t.Files.join(' · ') + '; the last file loaded wins', 'TWICE', 'keep one'); }));
}
function tagRows(c) {
  const first = side => { const m = new Map(); for (const [t, f, l] of side.tags) if (!m.has(t)) m.set(t, [f, l]); return m; }, was = first(c.before), now = first(c.after), gone = [...was].filter(([t]) => !now.has(t));
  const TI = gone.length ? require(at('devtools', 'vscode', 'code-facts', 'lib', 'tag_index.js')).buildPrinterIndex(c.root).tags : null, isWitness = require(at('scripts', 'gen_proof_map.js')).WITNESS_FILE;
  return [...now].filter(([t]) => !was.has(t)).map(([t, [f, l]]) => row(f, l, t + ' is a new tag', 'INFO'))
    .concat(gone.map(([t, [f, l]]) => { const by = [...new Set((TI.get(t) || []).map(x => x.file).filter(x => isWitness.test(x)))];
      return row(f, l, t + ' is printed by no app code now (it was, at this line of the base)' + (by.length ? '; ' + by.length + ' witness(es) name it: ' + by.slice(0, 4).join(', ') + (by.length > 4 ? ' …' : '') : '; no witness names it'), 'LOOK', by.length ? 'run them' : ''); }));
}
/** The strings of a source that start a person's home folder (a comment is not one). [] when it does not parse: the `unseen` kind does not read a test, so the caller says so. */
function homePaths(src) {
  const E = require(require(at('witness_kit', 'paths.js')).nodeModule('espree')), out = []; let ast = null;
  for (const sourceType of ['script', 'module']) { try { ast = E.parse(src, { ecmaVersion: 'latest', sourceType, loc: true, allowReturnOutsideFunction: true }); break; } catch (e) { ast = null; } }
  if (!ast) return null;
  (function walk(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(walk); return; }
    const t = n.type === 'Literal' ? n.value : n.type === 'TemplateElement' ? n.value.raw : null; if (typeof t === 'string' && /^(?:\/home\/|\/Users\/)\w/.test(t)) out.push(n.loc.start.line);
    for (const k of Object.keys(n)) if (k !== 'loc') walk(n[k]); })(ast);
  return out;
}
function witnessRows(c) {
  const isWitness = require(at('scripts', 'gen_proof_map.js')).WITNESS_FILE, mine = c.changed.filter(f => isWitness.test(f)); if (!mine.length) return [];
  const P = c.proof(), by = new Map(P.witnesses.map(w => [w.file, w])), provesOf = require(at('witness_kit', 'proves.js')).provesOf;
  return mine.map(f => {
    const src = fs.readFileSync(path.join(c.root, f), 'utf8'), n = provesOf(src).length, home = homePaths(src), bad = P.badProofs.filter(b => b.witness === f), fast = (by.get(f) || {}).inFast === 'Y', line = Math.max(1, src.split('\n').findIndex(l => /PROVES:/.test(l)) + 1);
    const faults = [n ? '' : 'has no PROVES: line', bad.length ? 'its PROVES: line names no such file: ' + bad.map(b => b.file).join(', ') : '', home == null ? 'does not parse' : home.length ? 'holds a home folder in a string: it runs on one machine' : ''].filter(Boolean);
    return row(f, home && home.length ? home[0] : line, 'a witness ' + (c.atBase.has(f) ? 'changed' : 'added') + ': ' + (faults.length ? faults.join('; ') : n + ' file(s) on its PROVES: line') + '; ' + (fast ? 'in' : 'not in') + ' the fast tier', faults.length ? 'LOOK' : 'OK',
      [n && !bad.length ? '' : 'write // PROVES: <file> <what>', home && home.length ? 'ask witness_kit/paths.js for the folder' : ''].filter(Boolean).join('; ')); });
}
/** What the ratchets' own commands would print for this tree, from the build in hand; every other command is run by ratchet.js as it stands. */
function ratchetOuts(c, doc) {
  const w = c.all ? [G.witnessLine(Object.assign({ app: G.APPS.join('+') }, c.proof()))] : [], outs = new Map();
  const dict = c.after.said.concat(w, c.after.parse.map(p => '§CODE_DICT_PARSE_ERROR ' + p), G.contractLines(c.root, c.access, [...new Set(c.after.st.map(s => s.app))]), G.crossLines(c.root)).join('\n');
  for (const r of doc.ratchets || []) { const how = r.how || '';
    if (/^node scripts\/gen_code_dict\.js --out "\$RATCHET_DIR\/code_facts\.db"$/.test(how)) outs.set(how, { text: dict, status: 0, seconds: 0 }); }
  return outs;
}
async function ratchetRows(c) {
  const file = c.ratchets || RT.FILE, text = fs.readFileSync(file, 'utf8').split('\n'), o = { root: c.root, file, base: c.sha, outs: ratchetOuts(c, RT.load(file)), writeDict: c.after.res ? p => G.writeDb(c.after.res, p) : null };
  const r = c.all ? RT.run(o) : await RT.gate(o), rel = path.relative(TOOL, file).split(path.sep).join('/'), own = rel.startsWith('..') ? '' : rel, home = n => text.findIndex(l => l.includes('"name":"' + n + '"') || l.includes('"name": "' + n + '"')) + 1;
  return r.rows.filter(x => x.Verdict !== 'SAME').map(x => {
    if (!/^(?:WORSE|BETTER)$/.test(x.Verdict)) return row(own, home(x.Name), x.Name + ': not judged: ' + (x.Why || (/^manual:/.test(x.How) ? x.How : x.Verdict)), 'LOOK', '');
    const w = Array.isArray(x.Where) ? x.Where : [], p = w.find(y => y.File) || { File: own, Line: home(x.Name) };
    return row(p.File, p.Line || 1, x.Name + ' ' + x.Baseline + ' -> ' + x.Now + (w.length ? ' · ' + w.slice(0, 5).map(y => (y.File ? y.File + (y.Line ? ':' + y.Line : '') + ' ' : '') + y.What).join(' · ') + (w.length > 5 ? ' · ' + (w.length - 5) + ' more' : '') : ''), x.Verdict,
      x.Verdict === 'BETTER' ? 'code-facts ratchet --write keeps it' : c.all ? '' : 'write it in a shape the dictionary reads, or code-facts ratchet --accept ' + x.Name + ' --why "<reason>"'); });
}
function unseenRows(c) {
  const read = new Set(c.after.modules.map(m => m[1])), isWitness = require(at('scripts', 'gen_proof_map.js')).WITNESS_FILE, parse = new Map(c.after.parse.map(p => [p.slice(0, p.indexOf(': ')), p.slice(p.indexOf(': ') + 2)]));
  const reason = f => /\.html$/.test(f) ? 'a page: the SQL and the functions of its own scripts are in no dictionary row' : !G.APPS.includes(f.split('/')[0]) ? 'not a file of ' + G.APPS.join(' / ') : /(?:^|\/)tests?\//.test(f) ? 'a test file that is not a witness' : 'the dictionary leaves it out (a bundled library, or a lib/ file with no owner in modules.json)';
  return c.changed.filter(f => CODE.test(f) && !isWitness.test(f) && (parse.has(f) || !read.has(f))).map(f => row(f, 1, 'the dictionary did not read it: ' + (parse.has(f) ? 'it does not parse (' + parse.get(f) + ')' : reason(f)), 'LOOK', 'read this file by hand'));
}

/** One line per kind of row, in the order they are shown: { name, from: the part that answers, run(c) -> rows }. */
const KINDS = [
  { name: 'table', from: 'the two dictionaries; gen_code_dict.js judgeWriters', run: tableRows },
  { name: 'writer', from: 'gen_code_dict.js judgeWriters (W-TABLE-CONTRACT)', run: writerRows },
  { name: 'cross-app', from: 'scripts/lib/cross_app.js judge (W-CROSS-APP)', run: crossRows },
  { name: 'save', from: 'gen_code_dict.js isHandRowSave; dict_save_freeze.js (W-DICT-SAVE)', run: saveRows },
  { name: 'sql', from: 'broken_tables.js judge', run: sqlRows },
  { name: 'field', from: 'fields.js judge, unreadOf', run: fieldRows },
  { name: 'global', from: 'the two dictionaries; comb.js definedTwice', run: globalRows },
  { name: 'tag', from: 'the two dictionaries; tag_index.js', run: tagRows },
  { name: 'witness', from: 'gen_code_dict.js proofRows (CF_Witness); proves.js', run: witnessRows },
  { name: 'ratchet', from: 'ratchet.js gate (run, with --all)', run: ratchetRows },
  { name: 'unseen', from: 'the dictionary\'s file list and parse errors', run: unseenRows }
];

/**
 * @param {{root:string, base?:string, all?:boolean, ratchets?:string, refs?:string[], kinds?:object[]}} o  all: every ratchet, not only the gated ones (minutes more) · ratchets: another baseline file ·
 *   refs: the reference databases · kinds: another table of kinds (a witness's)
 * @returns {Promise<{rows:object[], stats:object, base:string}>}
 */
async function review(o) {
  const t0 = Date.now(), root = path.resolve(o.root), asked = o.base || 'origin/main', sha = git(root, 'merge-base', 'HEAD', asked).trim(), kinds = o.kinds || KINDS;
  const s = await BT.sides({ root, base: sha, refs: o.refs }), lines = require('./impact.js').changedLines(root, sha);
  const tree = require(at('scripts', 'lib', 'tracked_files.js')).workingFiles(root), atBase = new Set(git(root, 'ls-tree', '-r', '--name-only', '-z', sha).split('\0')), differs = new Set(git(root, 'diff', '--name-only', '--no-renames', '-z', sha, '--').split('\0'));
  const c = { root, sha, all: !!o.all, ratchets: o.ratchets, before: s.base, after: s.after, accessBefore: accessOf(s.base), access: accessOf(s.after), fieldsBefore: F.baseSites(root, sha).fields, fieldsAfter: s.sites, atBase, changed: tree.filter(f => differs.has(f) || !atBase.has(f)).sort() };
  c.isChanged = x => +(!atBase.has(x.file) || (lines.get(x.file) || []).some(([a, b]) => a <= x.line && x.line <= b));
  c.tables = BT.judge(s.base, s.after, s.SQL, s.plan); let proof = null;
  c.proof = () => proof || (proof = G.proofRows(root, G.APPS.map(app => ({ app, modules: s.after.modules.filter(m => m[0] === app).map(m => ({ file: m[1] })) }))));
  const rows = []; let failed = 0;
  for (const k of kinds) {
    let got; try { got = await k.run(c); } catch (e) { failed++; got = [row('', 0, 'not judged: ' + why(e), 'LOOK', '')]; }
    got.sort((a, b) => TO_DO.has(b.Verdict) - TO_DO.has(a.Verdict) || (a.File < b.File ? -1 : a.File > b.File ? 1 : a.Line - b.Line)); rows.push(...got.map(r => Object.assign({ Kind: k.name }, r)));
  }
  const by = {}; rows.forEach(r => { by[r.Verdict] = (by[r.Verdict] || 0) + 1; });
  const stats = { changed: c.changed.length, other_files: c.changed.filter(f => !CODE.test(f)).length, kinds: kinds.length, kinds_not_judged: failed, rows: rows.length, by_kind: Object.fromEntries(kinds.map(k => [k.name, rows.filter(r => r.Kind === k.name).length])), by_verdict: by,
    to_do: rows.filter(r => TO_DO.has(r.Verdict)).length, base_dict: s.base.cached ? 'kept' : 'built', tree_dict: s.same ? 'same_as_base' : 'built', seconds: Math.round((Date.now() - t0) / 1000) };
  stats.verdict = stats.to_do ? 'TO-DO' : rows.some(r => r.Verdict === 'LOOK' || r.Verdict === 'WORSE') ? 'LOOK' : 'CLEAN';
  return { rows, stats, base: sha };
}

const line = r => { const s = r.stats; return '§REVIEW base=' + r.base.slice(0, 9) + ' changed_files=' + s.changed + ' (not_code=' + s.other_files + ') rows=' + s.rows + ' (' + Object.entries(s.by_kind).map(e => e.join('=')).join(' ') + ') verdicts=(' + (Object.entries(s.by_verdict).map(e => e.join('=')).join(' ') || '-') + ') to_do=' + s.to_do +
  ' kinds_not_judged=' + s.kinds_not_judged + '/' + s.kinds + ' base_dict=' + s.base_dict + ' tree_dict=' + s.tree_dict + ' seconds=' + s.seconds + ' verdict=' + s.verdict; };
const cell = v => String(v).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/</g, '&lt;');
/** The same rows as a Markdown table, for a pull request's text. */
const md = r => (r.rows.length ? '| ' + COLS.join(' | ') + ' |\n|' + COLS.map(() => '---').join('|') + '|\n' + r.rows.map(x => '| ' + COLS.map(k => cell(x[k])).join(' | ') + ' |').join('\n') + '\n\n' : '') + '`' + line(r) + '`\n';
/** A row as the add-on's Problems list shows it. */
const problem = x => ({ Severity: TO_DO.has(x.Verdict) ? 'Warning' : 'Information', Message: x.Kind + ' ' + x.Verdict + ': ' + x.What + (x.Do ? ' · ' + x.Do : '') });

module.exports = { review, KINDS, COLS, line, md, problem, contract, homePaths };
