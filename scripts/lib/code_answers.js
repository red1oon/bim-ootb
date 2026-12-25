// scripts/lib/code_answers.js — JASAD T1 / T2: which function computes which FACT. Spec: bim-compiler prompts/JASAD_ROADMAP.md T1, T2.
// ISSUE: "a storey's floor level" was computed in five places, none naming the others; the dictionary answered "who writes table X", nothing answered "who computes fact Z".
// ONE tag in the doc block that DIRECTLY precedes a named function:   @answers {ROLE} <fact>[ — <note>]     (one line; ROLE: owner | asks | states | derives)
// The function lists nobody: the tool joins the producers. A fact is described by ONE row "answers <fact>" of <app>/questions.json (owner, owners, data).
// Dev-side only (required by scripts/gen_code_dict.js). Comments come from the parser's comment list: a tag inside a string is no tag.
'use strict';
const fs = require('fs'), path = require('path');
const ROLES = ['owner', 'asks', 'states', 'derives'];
const APPS = ['viewer', 'modeller', 'erp', 'common'];
const NAME = /^[a-z0-9]+(?:[ -][a-z0-9]+)*$/;
const FN = /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/;

/** The tags of one parsed file. comments = the parser's list; fnName = the generator's own naming rule.
 *  -> { answers: [{fact, role, note, line, fn, fnLine}], bad: [{line, why}] } — a line that says @answers and is not read is listed with its reason, never dropped. */
function collect(ast, comments, src, fnName) {
  const docs = (comments || []).filter(c => c.type === 'Block' && c.value[0] === '*' && c.value.indexOf('@answers') >= 0);
  if (!docs.length) return { answers: [], bad: [] };
  const at = new Map();   // the offset where a function's statement may start -> the function
  (function walk(node, chain) {
    if (!node || typeof node.type !== 'string') return;
    if (FN.test(node.type)) {
      const name = fnName(node, chain[chain.length - 1]);
      if (name) {
        const put = o => { if (!at.has(o)) at.set(o, { fn: name, fnLine: node.loc.start.line }); };
        put(node.range[0]);
        let child = node;
        for (let i = chain.length - 1; i >= 0; i--) {   // walk out while the parent only NAMES or declares this function
          const p = chain[i];
          const names = (p.type === 'VariableDeclarator' && p.init === child) || (p.type === 'AssignmentExpression' && p.right === child) || (/^(?:Property|MethodDefinition|PropertyDefinition)$/.test(p.type) && p.value === child) ||
            (p.type === 'VariableDeclaration' && p.declarations[0] === child) || (p.type === 'ExpressionStatement' && p.expression === child) || /^Export(?:Named|Default)Declaration$/.test(p.type);
          if (!names) break;
          put(p.range[0]); child = p;
        }
      }
    }
    for (const k of Object.keys(node)) {
      if (k === 'loc' || k === 'range' || k === 'parent' || k === 'comments') continue;
      const v = node[k];
      if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c, chain.concat(node)));
      else if (v && typeof v.type === 'string') walk(v, chain.concat(node));
    }
  })(ast, []);
  const answers = [], bad = [];
  for (const c of docs) {
    const rest = /\S/g; rest.lastIndex = c.range[1]; const m = rest.exec(src), f = m && at.get(m.index);
    c.value.split('\n').forEach((text, i) => {
      const t = /^\s*\*?\s*@answers\b(.*)$/.exec(text); if (!t) return;
      const line = c.loc.start.line + i, say = why => bad.push({ line, why });
      const g = /^\s*\{(\w+)\}\s+(.+?)\s*$/.exec(t[1]); if (!g) return say('not "@answers {role} <fact>"');
      const cut = g[2].indexOf(' — '), fact = (cut < 0 ? g[2] : g[2].slice(0, cut)).trim(), note = cut < 0 ? '' : g[2].slice(cut + 3).trim();
      if (!ROLES.includes(g[1])) return say('unknown role {' + g[1] + '} (one of ' + ROLES.join(', ') + ')');
      if (!NAME.test(fact)) return say('a fact name is plain lower-case words: "' + fact + '"');
      if (!f) return say('its comment precedes no named function: no row');
      answers.push({ fact, role: g[1], note, line, fn: f.fn, fnLine: f.fnLine });
    });
  }
  return { answers, bad };
}

/** The fact rows of the four <app>/questions.json ("answers <fact>"). -> { facts: Map(name -> row), twice: [fact described by two rows] } */
function factRows(root) {
  const facts = new Map(), twice = [];
  for (const app of APPS) {
    let doc; try { doc = JSON.parse(fs.readFileSync(path.join(root, app, 'questions.json'), 'utf8')); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
    for (const q of doc.questions || []) {
      const m = /^answers (.+)$/.exec(String(q.question || '')); if (!m) continue;
      if (facts.has(m[1])) { twice.push(m[1]); continue; }
      const o = /^(\S+) (\S+)$/.exec(String(q.owner || '')), owner = o ? { file: o[1], fn: o[2] } : null;
      facts.set(m[1], { name: m[1], app, means: q.means || '', owner, files: [...new Set((owner ? [owner.file] : []).concat(q.owners || []))], data: q.data || [], spec: q.spec || '' });
    }
  }
  return { facts, twice };
}

const fnKey = (file, fn) => file + ' ' + fn;
/** The owners one fact has: the functions tagged {owner} and the one its row names. */
function ownersOf(name, row, answers) {
  return [...new Set(answers.filter(a => a.fact === name && a.role === 'owner').map(a => fnKey(a.file, a.fn)).concat(row && row.owner ? [fnKey(row.owner.file, row.owner.fn)] : []))];
}

/** The writers contract's second question kind (gen_code_dict.js judgeWriters calls it): every tagged producer's file is on its fact's line, and one fact has one owner.
 *  -> { pairs: [{fact, file, fn, line, declared, owner}], seconds: ['fact: a | b'], twice, undecided: [fact], gone: ['fact: owner not found'] }; null when the caller holds no tree */
function judge(res, app) {
  if (!res.root) return null;   // a one-file reading (advise) judges its writers only
  app = app || (res.apps && res.apps.length === 1 ? res.apps[0] : undefined);
  const { facts, twice } = factRows(res.root), all = res.answers || [], mine = all.filter(a => !app || a.file.split('/')[0] === app);
  const pairs = mine.map(a => { const row = facts.get(a.fact), o = ownersOf(a.fact, row, all)[0] || ''; return { fact: a.fact, file: a.file, fn: a.fn, line: a.line, declared: !!row && row.files.includes(a.file), owner: o }; });
  const names = [...new Set([...facts.keys()].concat(all.map(a => a.fact)))].sort(), seconds = [], undecided = [], gone = [];
  const fns = new Set((res.functions || []).map(f => fnKey(f.file, f.name))), read = new Set((res.modules || []).map(m => m.file));
  for (const n of names) {
    const row = facts.get(n), o = ownersOf(n, row, all);
    if (app && !(row && row.app === app) && !mine.some(a => a.fact === n)) continue;
    if (o.length > 1) seconds.push(n + ': ' + o.join(' | '));
    if (!o.length) undecided.push(n);
    if (row && row.owner && read.has(row.owner.file) && !fns.has(fnKey(row.owner.file, row.owner.fn))) gone.push(n + ': ' + fnKey(row.owner.file, row.owner.fn));
  }
  return { pairs, seconds, twice, undecided, gone };
}
/** The message of one producer that is not on its fact's line. */
const undeclaredText = p => p.file + ':' + p.line + ' ' + p.fn + ' answers "' + p.fact + '"' + (p.owner ? ', already answered by ' + p.owner + ': call it, or add "' + p.file + '" to the owners of {"question":"answers ' + p.fact + '"}' : ': add {"question":"answers ' + p.fact + '","owners":["' + p.file + '"]} to questions.json');

/** What the contract prints about one judgement: a line that starts FAIL is one CI refuses (its step greps "  FAIL "), the others are findings. */
function findings(j, bad) {
  return j.pairs.filter(p => !p.declared).map(p => 'FAIL UNDECLARED producer: ' + undeclaredText(p))
    .concat(j.seconds.map(s => 'FAIL SECOND OWNER: ' + s + ' (one {owner} per fact)'), j.twice.map(t => 'FAIL SECOND OWNER: two rows "answers ' + t + '"'),
      j.gone.map(g => 'stale fact owner (no such function): ' + g), (bad || []).map(b => '@answers not read: ' + b.file + ':' + b.line + ' ' + b.why), j.undecided.map(n => 'owner undecided: ' + n));
}

/** CF_Answer (every producer: the tags, plus the ones a fact row names that carry no tag: Source = row), CF_Fact, CF_FactData. modId(file) = CF_Module_ID. */
function tables(res, modId) {
  const { facts } = factRows(res.root), tags = res.answers || [];
  const fnLine = new Map(); for (const f of res.functions || []) if (!fnLine.has(fnKey(f.file, f.name))) fnLine.set(fnKey(f.file, f.name), f.line);
  const read = new Set((res.modules || []).map(m => m.file));
  const rows = tags.map(a => ({ fact: a.fact, role: a.role, note: a.note, file: a.file, line: a.line, fn: a.fn, fnLine: a.fnLine, source: 'tag' }));
  for (const r of facts.values()) {
    for (const file of r.files) {
      if (tags.some(a => a.fact === r.name && a.file === file)) continue;
      if (APPS.includes(file.split('/')[0]) && !read.has(file) && fs.existsSync(path.join(res.root, file))) continue;   // an app this build did not read: not judged
      const own = r.owner && r.owner.file === file ? r.owner.fn : '', at = own ? fnLine.get(fnKey(file, own)) || 0 : 0;
      rows.push({ fact: r.name, role: own ? 'owner' : 'listed', note: 'named by the fact row; no tag in the code' + (own && !at ? '; function not found' : ''), file, line: at, fn: own, fnLine: at, source: 'row' });
    }
  }
  const RANK = { owner: 0, asks: 1, states: 2, derives: 3, listed: 4 };
  rows.sort((a, b) => a.fact < b.fact ? -1 : a.fact > b.fact ? 1 : RANK[a.role] - RANK[b.role] || (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
  const CF_Answer = rows.map((a, i) => ({ CF_Answer_ID: i + 1, CF_Module_ID: modId ? modId.get(a.file) || null : null, Name: a.fact, Fact: a.fact, Role: a.role, Note: a.note, File: a.file, Line: a.line, FunctionName: a.fn, FunctionLine: a.fnLine, Source: a.source }));
  const names = [...new Set([...facts.keys()].concat(tags.map(a => a.fact)))].sort();
  const CF_Fact = names.map((n, i) => { const r = facts.get(n), o = ownersOf(n, r, tags), mine = rows.filter(a => a.fact === n);
    return { CF_Fact_ID: i + 1, Name: n, App: r ? r.app : '', Means: r ? r.means : '', Owner: o.join(' | '), Status: !r ? 'no line' : o.length > 1 ? 'second owner' : o.length ? 'owner' : 'owner undecided', ProducerCount: mine.length, DerivesCount: mine.filter(a => a.role === 'derives').length, Spec: r ? r.spec : '' }; });
  const CF_FactData = [];
  for (const f of CF_Fact) for (const d of (facts.get(f.Name) || { data: [] }).data) {
    const col = String(d.column || d.table || '');
    CF_FactData.push({ CF_FactData_ID: CF_FactData.length + 1, CF_Fact_ID: f.CF_Fact_ID, Name: f.Name, Fact: f.Name, TableName: col.split('.')[0].toLowerCase(), ColumnName: col, WhereText: d.where || '', Means: d.means || '',
      Was: (d.was || []).map(w => 'until ' + w.until + ': ' + w.means).join('; '), Owner: f.Owner, ProducerCount: f.ProducerCount });
  }
  return { CF_Answer, CF_Fact, CF_FactData };
}
const EMPTY_COLS = { CF_Answer: ['CF_Answer_ID', 'CF_Module_ID', 'Name', 'Fact', 'Role', 'Note', 'File', 'Line', 'FunctionName', 'FunctionLine', 'Source'], CF_Fact: ['CF_Fact_ID', 'Name', 'App', 'Means', 'Owner', 'Status', 'ProducerCount', 'DerivesCount', 'Spec'],
  CF_FactData: ['CF_FactData_ID', 'CF_Fact_ID', 'Name', 'Fact', 'TableName', 'ColumnName', 'WhereText', 'Means', 'Was', 'Owner', 'ProducerCount'] };

/** The build's own line (the ratchet facts_derived_independently reads derives=). */
function line(res, app) {
  const T = tables(res), tags = res.answers || [];
  return `§CODE_DICT_ANSWERS app=${app} facts=${T.CF_Fact.length} tagged=${tags.length} producers=${T.CF_Answer.length} owners=${T.CF_Fact.filter(f => f.Status === 'owner').length} undecided=${T.CF_Fact.filter(f => f.Status === 'owner undecided').length} derives=${tags.filter(a => a.role === 'derives').length} bad=${(res.badAnswers || []).length}`;
}
module.exports = { ROLES, APPS, collect, factRows, judge, undeclaredText, findings, tables, EMPTY_COLS, line };
