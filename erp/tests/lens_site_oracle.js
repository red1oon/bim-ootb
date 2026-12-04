// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — the SOURCE-LEVEL oracle of W-LENS-SITE (bim-compiler prompts/SQL_DOCTOR.md §D11.10), shared by witness_sql_lens.js and witness_sql_lens_page.js. It judges a reported caller frame by reading the source file on disk, never by asking the lens:
//   (1) the frame's own LINE:COLUMN sits on a call expression (an identifier followed by '('); whether that identifier equals the previous frame's function name is REPORTED (nameMatch), not required: V8 names a function by where it is defined;
//   (2) a raw sql.js call on that line is a REAL call site when the SQL it passes originates there (a string literal, a concatenation, a module constant, a local) and a FORWARDER when it passes its own function PARAMETER through (db.exec(sql, params) inside q(sql, params)).
// A forwarder is the wrong place for a link; a literal raw call is the right one (found 2026-12-04: the first version of this oracle rejected `sdb.exec("SELECT ...")`).
'use strict';
var fs = require('fs'), path = require('path');
var RAW = /\.(exec|run|prepare|each|iterateStatements)\s*\(/;
function read(root, frame) { var f = path.isAbsolute(frame.file) ? frame.file : path.join(root, frame.file), ls; try { ls = fs.readFileSync(f, 'utf8').split('\n'); } catch (e) { return null; } return { ls: ls, f: f, exact: ls[frame.line - 1] || '', win: ls.slice(Math.max(0, frame.line - 1), frame.line + 6).join('\n') }; }
function isParam(arg, ls, line) { var re1 = new RegExp('function\\s*[\\w$]*\\s*\\([^)]*\\b' + arg + '\\b[^)]*\\)'), re2 = new RegExp('\\(([^)]*\\b' + arg + '\\b[^)]*)\\)\\s*=>'), re3 = new RegExp('(^|[^\\w$])' + arg + '\\s*=>'); for (var i = line - 1; i >= Math.max(0, line - 13); i--) if (re1.test(ls[i]) || re2.test(ls[i]) || re3.test(ls[i])) return true; return false; }
// c = { frame: {file,line,col}, prev: the previous frame's function name or '', tables: [..], all: every frame was a helper }  ->  { ok, why }
function judge(root, c) {
  var w = read(root, c.frame); if (!w) return { ok: false, why: 'file unreadable: ' + c.frame.file };
  var prev = (c.prev || '').split('.').pop().replace(/^new\s+/, '').replace(/[^A-Za-z0-9_$]/g, ''), at = w.exact.slice(Math.max(0, c.frame.col - 1)), idm = /^([A-Za-z_$][\w$]*)\s*\(/.exec(at);
  var nameMatch = !!idm && !!prev && idm[1] === prev, call = !!idm || (prev && new RegExp('(^|[^A-Za-z0-9_$])' + prev + '\\s*\\(').test(w.win)),   // V8 names a function by where it is DEFINED, a caller may use another name: the name match is reported, the requirement is a call expression at line:col
       tok = (c.tables || []).some(function (t) { return w.win.toLowerCase().indexOf(t) >= 0; });
  if (!call && !tok) return { ok: false, why: 'no call expression at line:col (previous frame: ' + (prev || 'anonymous') + ')', text: w.exact.trim().slice(0, 80) };
  if (!c.all) { var m = /\.(?:exec|run|prepare|each|iterateStatements)\s*\(\s*([A-Za-z_$][\w$]*)\s*[,)]/.exec(w.exact); if (m && isParam(m[1], w.ls, c.frame.line)) return { ok: false, why: 'forwards its parameter "' + m[1] + '" to sql.js', text: w.exact.trim().slice(0, 80) }; }
  return { ok: true, nlines: w.ls.length, nameMatch: nameMatch };
}
module.exports = { judge: judge, read: read, RAW: RAW };
