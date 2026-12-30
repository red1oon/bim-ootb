// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md §R6. Witness: scripts/tests/witness_code_dict_ports.js (W-CODE-DICT-PORTS). Read its log after every run.
// ISSUE:  an iDempiere person knows `MInvoice.completeIt`, not our file names, and could not ask where it is here.
// WHAT:   the questions on the table CF_Port (`q @ports-of`, `q @port`, `q @ported-twice`), for the terminal and the VS Code add-on; and the Java side: a legacy checkout, when one is
//         given (`--legacy <dir>` / $CODE_FACTS_LEGACY; the add-on's setting bimDevtools.legacyRoot), turns a cited line into the Java file and the method that holds it.
//         Without a checkout the class is all that is known, and the answer says so. Read-only: the Java text is read, never copied.
// LIMITS: a method's span is its signature line to its closing brace, found by brace matching in the text (comments and strings blanked), not by a Java parser: a citation of the
//         javadoc above a method, of a field or of a class line is in no method. Line numbers are the ones written in the comment: another iDempiere version moves them.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const SETTING = 'bimDevtools.legacyRoot', NO_LEGACY = 'no legacy checkout given (--legacy <dir>, $CODE_FACTS_LEGACY, or the add-on\'s setting ' + SETTING + ')';

/** Java text with comments, strings, text blocks and characters blanked (length and line breaks kept). */
function blank(src) { return src.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+'/g, t => t.replace(/[^\n]/g, ' ')); }
/** The methods and constructors of a Java text: [{ name, from, to }], 1-based lines, from = the signature line (annotations before it are left out). */
function methodsIn(src) {
  const t = blank(src), out = [], stack = []; let head = 0, line = 1, paren = 0; const lineOf = [];
  for (let i = 0; i < t.length; i++) { lineOf[i] = line; if (t[i] === '\n') line++; }
  const inType = () => stack.length && stack[stack.length - 1].kind === 'type';
  const signature = (a, b) => {   // the header text a..b as a method of the type around it, or null
    let h = t.slice(a, b), skip = 0, m;
    while ((m = /^\s*@[\w.]+(?:\s*\((?:[^()]|\([^()]*\))*\))?/.exec(h))) { skip += m[0].length; h = h.slice(m[0].length); }
    m = /^\s*(?:[\w.$<>\[\],?&@]+\s+)*?([A-Za-z_$][\w$]*)\s*\((?:[^()]|\([^()]*\))*\)\s*(?:\[\]\s*)*(?:throws\s+[\w.$,\s]+)?(?:default\b[\s\S]*)?$/.exec(h);
    if (!m) return null;
    const typed = /\S\s+$/.test(h.slice(0, h.indexOf('(')).replace(/[A-Za-z_$][\w$]*\s*$/, ''));   // something stands before the name (a type, a modifier); else a constructor, else an enum constant
    return typed || m[1] === stack[stack.length - 1].name ? { name: m[1], from: lineOf[a + skip + h.search(/\S/)] } : null;
  };
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (c === '(') paren++; else if (c === ')') paren = Math.max(0, paren - 1);
    else if (c === '{') { const h = t.slice(head, i), ty = /(?:^|[\s>])(?:class|interface|enum|record)\s+([\w$]+)/.exec(h); let e = { kind: 'block', paren };
      if (ty) e = { kind: 'type', name: ty[1], paren }; else if (/\bnew\s+[\w.$<>\[\],?\s]+\([\s\S]*\)\s*$/.test(h)) e = { kind: 'type', name: '', paren };
      else if (inType()) { const s = signature(head, i); if (s) { e = { kind: 'method', paren, rec: { name: s.name, from: s.from, to: 0 } }; out.push(e.rec); } }
      stack.push(e); head = i + 1; paren = 0; }
    else if (c === '}') { const e = stack.pop(); if (e) { paren = e.paren; if (e.rec) e.rec.to = lineOf[i]; } head = i + 1; }
    else if (c === ';' && !paren) { if (inType()) { const s = signature(head, i); if (s && !/=/.test(t.slice(head, i))) out.push({ name: s.name, from: s.from, to: lineOf[i] }); } head = i + 1; }
  }
  return out.filter(m => m.to);
}

const opened = new Map();
/** A legacy checkout: { ok, dir, why, place(row) }. Its Java files are listed once per process and folder. */
function legacy(dir) {
  if (!dir) return { ok: false, why: NO_LEGACY };
  const root = path.resolve(String(dir).replace(/^~(?=$|[\\/])/, os.homedir()));
  if (opened.has(root)) return opened.get(root);
  const by = new Map(), texts = new Map();
  (function walk(d) { let l; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const x of l) { if (x.isDirectory()) { if (!/^(?:\.git|node_modules|target)$/.test(x.name)) walk(path.join(d, x.name)); } else if (x.name.endsWith('.java')) { const c = x.name.slice(0, -5); (by.get(c) || by.set(c, []).get(c)).push(path.join(d, x.name)); } } })(root);
  const text = f => { if (!texts.has(f)) { const src = fs.readFileSync(f, 'utf8'); texts.set(f, { lines: src.replace(/\n$/, '').split('\n').length, src, methods: null }); } return texts.get(f); };
  /** The Java file of a class: the only one of that name, else the only one the written path fits. */
  const fileOf = (cls, written) => { let l = by.get(cls) || [];
    if (l.length > 1 && written) { const segs = written.split('/').filter(s => s && !/^\.+$/.test(s)), fit = l.filter(f => { let at = 0; const p = f.slice(root.length); return segs.every(s => { const k = p.indexOf('/' + s + '/', at); if (k < 0) return false; at = k + s.length; return true; }); }); if (fit.length) l = fit; }
    return l.length === 1 ? { file: l[0] } : { file: null, why: l.length ? l.length + ' files named ' + cls + '.java in the checkout, and the path written does not tell which' : 'no ' + cls + '.java in the checkout' }; };
  /** Where a citation lands: { ok, file, methods: [names] } or { ok:false, why }. */
  const place = (cls, written, from, to) => { const f = fileOf(cls, written); if (!f.file) return { ok: false, why: f.why };
    const t = text(f.file); if (from > t.lines || to > t.lines) return { ok: false, file: f.file, why: cls + '.java has ' + t.lines + ' lines: line ' + Math.max(from, to) + ' is past its end' };
    if (!t.methods) t.methods = methodsIn(t.src);
    const hit = t.methods.filter(m => m.from <= to && from <= m.to), holds = m => m.from <= from && to <= m.to;
    return { ok: true, file: f.file, methods: [...new Set(hit.filter(m => !hit.some(n => n !== m && holds(n) && m.from <= n.from && n.to <= m.to)).map(m => m.name))] }; };   // a method around the one that holds it is left out
  const res = by.size ? { ok: true, dir: root, files: by.size, place, fileOf, methodsOf: cls => { const f = fileOf(cls, ''); if (!f.file) return null; const t = text(f.file); return t.methods || (t.methods = methodsIn(t.src)); } } : { ok: false, why: 'no Java file under ' + dir };
  if (res.ok) opened.set(root, res);
  return res;
}

const said = (rows, say) => { if (say) Object.defineProperty(rows, 'say', { value: say, enumerable: false }); return rows; };   // a sentence beside the rows: the terminal prints it to stderr, the add-on shows it
/** The questions, bound to one Code Dictionary (`Query`) and to a legacy checkout (`dir`, may be empty). */
function api(Query, dir) {
  let L = null; const java = () => L || (L = legacy(dir));
  const rowsOf = (where, args) => new Query('CF_Port', where).setParameters(...args).setSelectColumns('File', 'Line', 'FunctionName', 'JavaClass', 'JavaLine', 'JavaEndLine', 'JavaPath').setOrderBy('File, Line, JavaClass, JavaLine').list();
  const methodText = (r, j) => { if (!j.ok) return 'not known'; const p = j.place(r.JavaClass, r.JavaPath, r.JavaLine, r.JavaEndLine); return !p.ok ? 'not known: ' + p.why : !p.methods.length ? '(no method)' : p.methods.slice(0, 3).join(', ') + (p.methods.length > 3 ? ' +' + (p.methods.length - 3) : ''); };
  const show = (r, j) => ({ File: r.File, Line: r.Line, FunctionName: r.FunctionName, JavaClass: r.JavaClass, JavaLine: r.JavaLine, JavaEndLine: r.JavaEndLine, JavaMethod: methodText(r, j) });
  return {
    /** Every place that cites a Java class, or one method of it. */
    portsOf(name) {
      const m = /^([A-Za-z_$][\w$]*)(?:\.java)?(?:\.([A-Za-z_$][\w$]*)(?:\(.*\))?)?$/.exec(String(name).trim()); if (!m) throw new Error('@ports-of needs <JavaClass> or <JavaClass>.<method>, e.g. MInvoice.completeIt');
      const [, cls, method] = m, j = java(), rows = rowsOf('JavaClass=?', [cls]);
      if (!rows.length) { const near = new Query('CF_Port', 'lower(JavaClass)=?').setParameters(cls.toLowerCase()).first(); return said([], cls + '.java is cited with a line nowhere in this code' + (near ? '; did you mean ' + near.JavaClass + '?' : '')); }
      const all = rows.map(r => show(r, j));
      if (!method) return said(all, j.ok ? '' : 'the Java method of each line is not known: ' + j.why);
      const classOnly = why => said(all, 'these are the citations of the whole class ' + cls + ', not of ' + method + ' alone: ' + why);
      if (!j.ok) return classOnly(j.why);
      const ms = j.methodsOf(cls); if (!ms) return classOnly(j.fileOf(cls, '').why);
      const mine = ms.filter(x => x.name === method); if (!mine.length) return said([], cls + '.java has no method ' + method + ' in this checkout (an inherited one is in its parent class)');
      const hit = rows.filter(r => { const p = j.place(cls, r.JavaPath, r.JavaLine, r.JavaEndLine); return p.ok && p.methods.includes(method); }).map(r => show(r, j));
      return said(hit, hit.length ? '' : 'no citation falls in ' + cls + '.' + method + ' (line ' + mine.map(x => x.from + '-' + x.to).join(', ') + '); the class is cited ' + rows.length + ' time(s): @ports-of ' + cls + ' (a comment that goes on with further lines, `X.java:12/40`, is read for its first one only)');
    },
    /** What one function here says it is a port of. */
    port(file, fn) { const j = java(), rows = rowsOf('File=? AND FunctionName=?', [file, fn]).map(r => show(r, j)); return said(rows, !rows.length ? fn + ' of ' + file + ' cites no Java line' : j.ok ? '' : 'the Java method of each line is not known: ' + j.why); },
    /** The places of the Java source that functions in more than one file cite: one row per place (citations of one class whose lines overlap, tied to a function). */
    portedTwice() {
      const j = java(), by = new Map(), out = [];
      for (const r of rowsOf('FunctionName<>?', [''])) (by.get(r.JavaClass) || by.set(r.JavaClass, []).get(r.JavaClass)).push(r);
      for (const cls of [...by.keys()].sort()) { let g = null; const groups = [];
        for (const r of by.get(cls).sort((a, b) => a.JavaLine - b.JavaLine || a.JavaEndLine - b.JavaEndLine)) { if (g && r.JavaLine <= g.to) { g.rows.push(r); g.to = Math.max(g.to, r.JavaEndLine); } else groups.push(g = { from: r.JavaLine, to: r.JavaEndLine, rows: [r] }); }
        for (const x of groups) { const files = new Set(x.rows.map(r => r.File)); if (files.size < 2) continue;
          const at = new Map(); x.rows.sort((a, b) => a.File < b.File ? -1 : a.File > b.File ? 1 : a.Line - b.Line).forEach(r => { const k = r.File + ' ' + r.FunctionName; if (!at.has(k)) at.set(k, r); });
          const [first, ...rest] = [...at.values()];
          out.push({ JavaClass: cls, JavaLine: x.from, JavaEndLine: x.to, JavaMethod: methodText({ JavaClass: cls, JavaPath: first.JavaPath, JavaLine: x.from, JavaEndLine: x.to }, j), Files: files.size, Functions: at.size, File: first.File, Line: first.Line, FunctionName: first.FunctionName, Also: rest.map(r => r.File + ':' + r.Line + ' ' + r.FunctionName).join(', ') }); } }
      return said(out, j.ok ? '' : 'the Java method of each line is not known: ' + j.why);
    }
  };
}
module.exports = { api, legacy, methodsIn, SETTING, NO_LEGACY };
