// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — common/talk/talk_core.js: the ONE talk logic shared by the NL tab, the ERP How To box and (next) BIM Find ▸ Ask (prompts/NLP_GUIDED_CATEGORIES.md §G18 (9) rule 2).
//   (9)(a) moved the narrowing rule and the band hue here (verbatim from nl/nl_core.js); (9)(b) the keywords, the twice-close and the spoken choices line (the parts nl_core.js and
//   erp/howto_talk.js both had). Witnesses: common/talk/tests/witness_talk_core.js (W-TALK-CORE) + erp/tests/witness_erp_howto_map.js M6 — READ THEIR LOGS. PURE: no DOM, no fetch. UMD: browser global TalkCore + require().
(function (root) {
  'use strict';
  // list 1 (§G16 (2)): the terms that still match what is typed — every EARLIER word equal to or a prefix of a word of the term, the LAST word a prefix of a word of the term. Top n.
  function narrowTerms(text, terms, n) {
    var p = String(text).toLowerCase().replace(/[?.!,;:'"]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return null;
    return (terms || []).filter(function (t) {
      var ws = String(t).toLowerCase().split(/\s+/), lw = p[p.length - 1];
      return p.slice(0, -1).every(function (w) { return ws.some(function (x) { return x === w || x.indexOf(w) === 0; }); }) && ws.some(function (x) { return x.indexOf(lw) === 0; });
    }).slice(0, n == null ? 9 : n);
  }
  // the map's band (§G17 (1b)): how much an item covers, on a log scale of the largest — null = not known (no band) · 0 = red (nothing) · … 275 = violet (all)
  function bandHue(n, max) { return n == null ? null : n > 0 ? Math.round(30 + Math.min(1, Math.log(1 + n) / Math.log(1 + Math.max(1, max))) * 245) : 0; }
  // §G18 (9)(b): the keywords both panels understand (§G18 (7)), in the NL's order. An app adds its own after them (the NL: help me · type it); their EFFECTS stay in the app.
  var KEYS = ['start over', 'what can I say', 'Menu', 'reset', 'shutdown', 'close all'], CLOSE_MS = 20000;
  function keywordOf(q) { q = String(q == null ? '' : q).trim(); return /^(shutdown|shut down|close all)$/i.test(q) ? 'close' : /^menu$/i.test(q) ? 'menu' : /^(start over|reset)$/i.test(q) ? 'reset' : /^what can i say$/i.test(q) ? 'what' : null; }
  // "shutdown" / "close all" said TWICE in a row within CLOSE_MS closes everything; any other ask between disarms. o = { now(), mut } — mut 'closeOnFirst' is the witnesses' red control.
  function closer(o) {
    o = o || {}; var now = o.now || function () { return Date.now(); }, armed = 0;
    return { step: function (isClose) {
      if (!isClose) { if (armed) { armed = 0; return 'disarmed'; } return null; }
      if (o.mut !== 'closeOnFirst' && !(armed && now() - armed <= CLOSE_MS)) { armed = now(); return 'armed'; }
      armed = 0; return 'go';
    }, armed: function () { return !!armed; } };
  }
  // the spoken line for a list of choices: as many as fit in 20 words (at most 3), and the ending says when more are on the screen (no derived count: a spoken number must be one the screen shows)
  var SAY_MAX = 20, SAY_LIST = 3;
  function choicesLine(choices) {
    var c = choices || [], k = Math.min(SAY_LIST, c.length), mk = function (j) { var more = c.length - j; return 'Say ' + c.slice(0, j).join(' or ') + (more > 0 ? ', or another one on the screen' : '') + '.'; };
    while (k > 1 && mk(k).split(/\s+/).length > SAY_MAX) k--; return mk(k);
  }
  // ── §G18 (9)(c): moved VERBATIM from nl/nl_core.js — the element-SET identity of a decoded plan, the sentence said back for a decoder answer, and the count of elements an answer covers.
  //   Both the NL tab and BIM Find ▸ Ask answer from the SAME decoder, so these rules live here ONCE. Witness: W-TALK-CORE K6 (== the old bodies) + W-NL-SAY + W-FIND-TALK F1/F7. ──
  function keyOf(sql, params) { return sql + '\u0000' + JSON.stringify(params || []); }   // §G16(2): the cache key is the SQL AND its parameters
  // G17 (1): a node's identity = the element SET the decoder selects, never its words; the verb is not in the key. The set = the plan's carry
  //   (nouns · storey · discipline · material/name) when it has one, else its WHERE + parameters. No WHERE = 'all:<GROUP BY column>' (a branch's building-wide question). A plan whose SELECT carries parameters, or a UNION (compare), keeps an opaque key.
  function setKey(d) {
    if (!d || d.refuse || d.kind === 'none') return null;
    var c = d.carry;   // the decoder's own description of the set (class words · storey · discipline · material / name filter): the identity when present
    if (c && (c.nouns || c.storey || c.disc || c.mat)) {
      var pk = function (x) { return !x ? null : x.sql != null ? [x.sql, x.params || [], !!x.negate] : x.codes && x.codes.length > 1 ? x.codes : (x.code || x); };   // G18 (8): a discipline UNION keys by all its codes
      return 'set:' + JSON.stringify([pk(c.nouns), pk(c.storey), pk(c.disc), pk(c.mat)]);
    }
    var src = d.countSql ? [d.countSql, d.countParams] : d.guidSql ? [d.guidSql, d.guidParams] : [d.sql, d.params];
    var sql = String(src[0] || ''), ps = src[1] || [];
    if (!sql) return null;
    if (/\bUNION\b/i.test(sql)) return 'q:' + keyOf(sql, ps);
    var m = /\bWHERE\b([\s\S]*?)(?=\bGROUP BY\b|\bORDER BY\b|\bLIMIT\b|$)/i.exec(sql);
    if ((m ? sql.slice(0, m.index) : sql).indexOf('?') >= 0) return 'q:' + keyOf(sql, ps);
    if (!m) { var g = /\bGROUP BY\s+([a-z_]+)/i.exec(sql); return 'all:' + (g ? g[1].toLowerCase() : ''); }
    var w = m[1].replace(/\s+/g, ' ').trim(), n = (w.match(/\?/g) || []).length;
    return 'set:' + w + '\u0000' + JSON.stringify(ps.slice(0, n));
  }
  // G18 (2) / NL_VOICE Part C: the answer said back as a sentence, built from the DECODED PLAN (d.carry) + the result's own number — never by pasting the raw question (so it is also an implicit confirmation). Pure; null when the plan has no carry.
  var UNIT_WORD = { 'm²': 'square metres', 'm2': 'square metres', 'm³': 'cubic metres', 'm3': 'cubic metres', 'm': 'metres' };
  function sentenceOf(d, f) {
    if (!d || !f || !d.carry || !(d.carry.nouns || (d.carry.disc && d.carry.disc.word && !d.carry.storey && !d.carry.mat))) return null;   // G18 (8): a discipline-only plan ("architecture and electrical") is said too
    var c = d.carry, lab = c.nouns ? String(c.nouns.label || '') : 'element', parts = lab.split(/\s*\+\s*/).filter(Boolean); if (!parts.length) return null;
    var head = String(f.summary || '').split(' — ')[0].trim(), none = /^No results/i.test(head), num = (/^([\d][\d,.]*)/.exec(head) || [])[1] || null;
    if (!none && !num) return null;
    var n = none ? 0 : Number(String(num).replace(/,/g, '')), one = n === 1;
    var pl = function (w) { return /s$/.test(w) ? w : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'; };
    var nouns = parts.map(function (w) { return one && parts.length === 1 ? w : pl(w); }).join(' and ');
    if (c.disc && c.disc.word) nouns = c.disc.word + ' ' + nouns;
    var gone = c.disc && c.disc.missing && c.disc.missing.length ? 'The file has no ' + c.disc.missing.join(' or ') + ' elements; ' : '';   // G18 (8) rule 1: the discipline the file lacks is SAID, then the rest is shown
    if (c.mat && c.mat.label) nouns += ' of ' + c.mat.label;
    var st = c.storey, where = '';
    if (st && st.matched && st.matched.length) { var m = st.matched; where = (st.negate ? ' not on ' : ' on ') + (m.length <= 3 ? m.join(' and ') : m.length + ' storeys'); }
    else if (!st) where = none ? ' in this building' : '';
    var lc = function (t) { return gone ? t.charAt(0).toLowerCase() + t.slice(1) : t; };   // "The file has no X elements; showing N …" / "There are …"
    if (d.kind === 'count') return gone + lc(none ? 'There are no ' + nouns + where + '.' : (one ? 'There is ' : 'There are ') + num + ' ' + nouns + where + '.');
    if (d.kind === 'list') return gone + lc(none ? 'There are no ' + nouns + where + '.' : 'Showing ' + num + ' ' + nouns + where + '.');
    if (d.kind === 'qto') { if (none) return 'No take-off rows for ' + pl(parts[0]) + where + '.'; var u = (/^[\d][\d,.]*\s*(\S+)/.exec(head) || [])[1] || ''; return 'The ' + nouns + where + ' total ' + num + (UNIT_WORD[u] ? ' ' + UNIT_WORD[u] : u ? ' ' + u : '') + '.'; }
    return null;
  }
  // D-A (prompts/NLP_GUIDED_CATEGORIES.md "D-A"): the question a decoder plan FOLLOWS UP, in the decoder's OWN words (decoder.js appends ' (follow-up of: <desc>)' to a follow-up plan's desc); null = a first question
  function followOf(d) { var m = d && /\(follow-up of: ([^)]+)\)/.exec(String(d.desc || '')); return m ? m[1].trim() : null; }
  function firstClause(t) { if (!String(t || '').trim()) return null; return String(t || '').split(/\s+—\s+|\.\s/)[0].replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.?$/, '.'); }
      function capWords(t) { var w = String(t).split(/\s+/); return w.length <= SAY_MAX ? t : w.slice(0, SAY_MAX).join(' ').replace(/[,;:]$/, '') + '.'; }
  function sayOf(t) {   // ONE short sentence for a reply turn, from the turn's own fields (no new fact, no new number); null = nothing to say
    if (!t) return null; var s = null; if (t.kind === 'reset') return 'Starting over.';
    if (t.kind === 'here') return t.sentence || null;   // Item 4b (NLP_GUIDED_CATEGORIES.md): a WHAT'S HERE offer turn = the data's own lines + the next question, said WHOLE (a 20-word cap would cut the question off)
    if (t.kind === 'answer') s = t.sentence || firstClause(t.text);
    else if (t.kind === 'refusal') s = "I can't answer that." + (t.alts && t.alts.length ? ' Try ' + t.alts.slice(0, 2).join(', or ') + '.' : '');
    else if (t.kind === 'action' || t.kind === 'branch' || t.kind === 'close') s = firstClause(t.text);
    else if (t.kind === 'info' && t.choices) {   // as many choices as fit in SAY_MAX words (at most SAY_LIST), and the ending always says how many more are on the screen
      return choicesLine(t.choices);   // no derived count: a spoken number must be one the turn shows (W-NL-SAY Y3) — §G18 (9)(b) the line lives in talk_core.js
    }
    else if (t.kind === 'info') s = t.sentence || firstClause(t.text);   // an info turn may carry its own whole sentence (the push's offline line is TWO clauses and is said in full)
    return s ? capWords(s) : null;
  }
  // how many ELEMENTS an answer covers (the band's n): d = the decoder plan, f = D.formatResult(d, …). The body of nl_core contentOf after decode + format.
  function elementsOf(d, f) {
    var v = f.table.vals || [], c = f.table.cols || [], n;
    if (d.kind === 'qto') n = v.length ? +String(v[0][1]).replace(/,/g, '') : 0;
    else if (d.kind === 'list') n = f.guids.length;
    else { var ci = c.indexOf('count'); n = ci >= 0 ? v.reduce(function (s, x) { return s + (+x[ci] || 0); }, 0) : +((/^([\d,]+)/.exec(f.summary) || [0, '0'])[1].replace(/,/g, '')); }
    if (d.kind === 'rank') { var m = /\(([\d,]+)\)\s*$/.exec(f.summary); n = m ? +m[1].replace(/,/g, '') : n; }
    return n;
  }
  // §G18 (9)(c) follow-up 2 rule 2 (prompts/NLP_GUIDED_CATEGORIES.md): "number <digits>" is the open vocabulary for a record by its number. ONLY the word "number" followed by digit words
  //   (zero … nine, "oh" = zero) and/or numerals → '#<digits>' (the How To box's own `#<n>`); anything else → null. 1..MAX_DIGITS digits. The grammar words are what a closed-grammar recogniser must be given.
  var DIGIT_WORDS = { zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9' }, MAX_DIGITS = 15;
  var NUMBER_GRAMMAR = ['number', 'zero', 'oh', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  function numberTerm(text) {
    var w = String(text == null ? '' : text).trim().toLowerCase().split(/\s+/);
    if (w.length < 2 || w[0] !== 'number') return null;
    var d = '';
    for (var i = 1; i < w.length; i++) { var t = w[i]; if (/^\d+$/.test(t)) d += t; else if (Object.prototype.hasOwnProperty.call(DIGIT_WORDS, t)) d += DIGIT_WORDS[t]; else return null; }
    return d.length >= 1 && d.length <= MAX_DIGITS ? '#' + d : null;
  }
  // NL_VOICE Part D D8: the two lines of the twice-close, spoken AND shown on every surface (typed or spoken); ONE definition.
  //   Wording review row 7 (prompts/NLP_GUIDED_CATEGORIES.md, 2026-12-07): the first "shutdown" ASKS "Close everything?" — the armed turn carries confirm: CLOSE_TERM, so the voice's own yes/no gate
  //   (nl/voice.js A.pending) answers it: "yes" asks CLOSE_TERM again (the closer's second step = go), anything else cancels and the core's cancelOf disarms (closeCancel). Typed text keeps the twice-close.
  var CLOSE_ARMED_TEXT = 'Close everything?', CLOSE_GO_TEXT = 'Closing everything.', CLOSE_TERM = 'shutdown';
  function closeArmedTurn(q) { return { kind: 'info', q: q, text: CLOSE_ARMED_TEXT, sentence: CLOSE_ARMED_TEXT, confirm: CLOSE_TERM }; }   // sentence: said as asked (sayOf's first clause would end a question with a full stop)
  function closeCancel(closer, term) { if (String(term == null ? '' : term).trim().toLowerCase() !== CLOSE_TERM) return false; closer.step(false); return true; }   // true = it was the close gate: disarmed
  var api = { CLOSE_ARMED_TEXT: CLOSE_ARMED_TEXT, CLOSE_GO_TEXT: CLOSE_GO_TEXT, CLOSE_TERM: CLOSE_TERM, closeArmedTurn: closeArmedTurn, closeCancel: closeCancel, setKey: setKey, keyOf: keyOf, sentenceOf: sentenceOf, followOf: followOf, sayOf: sayOf, firstClause: firstClause, capWords: capWords, elementsOf: elementsOf, narrowTerms: narrowTerms, bandHue: bandHue, KEYS: KEYS, CLOSE_MS: CLOSE_MS, keywordOf: keywordOf, closer: closer, choicesLine: choicesLine, SAY_MAX: SAY_MAX, numberTerm: numberTerm, NUMBER_GRAMMAR: NUMBER_GRAMMAR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.TalkCore = api;
})(typeof window !== 'undefined' ? window : null);
