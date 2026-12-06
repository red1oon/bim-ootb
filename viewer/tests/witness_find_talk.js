// ⚠ DO NOT REMOVE — WITNESS W-FIND-TALK (prompts/NLP_GUIDED_CATEGORIES.md §G18 (9)(c) BUILD SPEC). READ viewer/tests/witness_find_talk.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: Find ▸ Ask answered by screen only and could not be talked to. Now a spoken question must run Find's OWN answer ONCE and say the NL tab's sentence with the SAME number
//   the screen shows; the voice walks Find's own list without re-offering what was just answered; each listed row's band must equal its element count's share of the building (an independent SQL),
//   an action is outlined; the keywords act; a typed question is spoken only while Listening and never twice; and the sentence / set-key / element-count code moved into talk_core.js must equal the old nl_core.js bodies.
// RUN: node viewer/tests/witness_find_talk.js   (node: the real viewer/find_talk.js facade + common/talk/talk_core.js + viewer/decoder.js + nl/voice.js over the REAL HHS Office + Duplex DBs via sql.js;
//   the facade's `run` mirrors find_ask.js runDq (decode + formatResult + the OK / VACUOUS verdict) — the real askRun wiring is judged by viewer/tests/probe_find_talk.js on the real page)
//   F1 voice "how many doors" (and 4 more classes) → Find's run called ONCE per question; the sentence spoken == "There are N <noun>." with N from an independent SQL class count, <= 20 words, every number in it in the summary
//   F2 list 2 = decoder questions (each decode-checked) + the keywords, no case-folded duplicates; list 1 (Find's own suggest for 6 typed inputs) ⊆ list 2; an unknown word is refused and never run
//   F3 the walk: after an answer the first offer is "Do you want to …?" from choicesNow, never the answered question or one selecting the same element set; "no" → the next (compact); "yes" → that term ran once and its sentence was spoken
//   F4 bands == SQL: for every "how many <class>" / "show <class>" row (X of N) the band hue == bandHue(n, N) with n from an independent SQL class count and N = SELECT COUNT(*) FROM elements_meta; an action row is outlined, no hue
//   F5 keywords: Menu → showMenu once · reset → clear once · shutdown once → close 0 · shutdown twice → close 1
//   F6 typed: Listening + speaker on → spoken (the same sentence); no session / speaker off → silent; a question the VOICE asked is flagged running (never spoken twice); a tap while idle is not
//   F7 talk_core.js sentenceOf / sayOf / setKey / keyOf / elementsOf == the OLD nl_core.js bodies (frozen below) on the nlp_probe_63 questions over HHS + Duplex (byte-equal)
//   RED CONTROLS (source mutants; each must make its check FAIL, else INCONCLUSIVE): MUT1 a band from the wrong total (the largest class, not the building) → F4 · MUT2 the whole answer read aloud → F1 · MUT3 a closer that fires on the first shutdown → F5 · MUT4 the voice's own run not flagged → F6
//   F8 (§G18 (9)(c) follow-up) a category is sayable: X of N storeys + disciplines (independent SQL) in list 2, said → that category run ONCE, the sentence == the cost bar's own words, never in the walk, wins a tie with a decoder question
//   F9 the › ERP push is a spoken FINAL action: not offered while the bar is hidden; say → the gate line and 0 pushes; "no"/"maybe" 0; "yes" exactly 1 and the page's own words said; the walk and a bare ask can never push; "Push again?" yes/no = the prompt's own buttons
//   F10 (Talk film finding 2, 2026-12-06) a spoken LIST answer ("show doors") selects its set: the page's select called ONCE with exactly the answer's guid set (== SQL); a count / refusal selects nothing
//   F11 (finding 4) a count of 1 is singular: "1 storey" / "1 discipline" (decoder group headline), plural otherwise (independent SQL counts)
//   MUT8 no select → F10 · MUT9 half the set → F10 · MUT10 headline always plural → F11
//   MUT5 a category runs another category → F8 · MUT6 the push without the gate → F9 · MUT7 the walk offers the push unguarded → F9
//   F12 (D-A) the "and on <storey>" phrases are in the recogniser's list ONLY right after a count · F13 "how many doors" -> "and on level two" == SQL, "(follow-up of how many doors)" · F14 a bare "Level 2" still category-selects · F15 every offered follow-up == SQL
//   MUT11 the phrases always in the grammar -> F12 · MUT12 the follow-up without ctx.last -> F13 · MUT13 no follow-up statement -> F13
// VERDICT: §W-FIND-TALK checks=15 fail=<n> red=<k>/13 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const D = require(path.join(ROOT, 'viewer/decoder.js')), V = require(path.join(ROOT, 'nl/voice.js'));
const TCsrc = fs.readFileSync(path.join(ROOT, 'common/talk/talk_core.js'), 'utf8'), FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8');
const TC = require(path.join(ROOT, 'common/talk/talk_core.js'));
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }); return m.exports; };
const FT = loadFT(FTsrc);
const LOG = path.join(__dirname, 'witness_find_talk.log'), out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const words = t => String(t || '').split(/\s+/).filter(Boolean).length, nums = t => (String(t || '').match(/\d[\d,.]*/g) || []).map(x => x.replace(/[.,]$/, ''));
const fmt = n => Number(n).toLocaleString('en-US');
// ── the OLD code (frozen verbatim from origin/main 149d674a nl/nl_core.js, before §G18 (9)(c) moved it into talk_core.js) ──
const OLD = (function () {
  function oldChoicesLine(choices) { var k = Math.min(3, choices.length), mk = function (j) { var more = choices.length - j; return 'Say ' + choices.slice(0, j).join(' or ') + (more > 0 ? ', or another one on the screen' : '') + '.'; }; while (k > 1 && mk(k).split(/\s+/).length > 20) k--; return mk(k); }
    function oldKeyOf(sql, params) { return sql + '\u0000' + JSON.stringify(params || []); }   // §G16(2): the cache key is the SQL AND its parameters
    function oldSetKey(d) {
      if (!d || d.refuse || d.kind === 'none') return null;
      var c = d.carry;   // the decoder's own description of the set (class words · storey · discipline · material / name filter): the identity when present
      if (c && (c.nouns || c.storey || c.disc || c.mat)) {
        var pk = function (x) { return !x ? null : x.sql != null ? [x.sql, x.params || [], !!x.negate] : (x.code || x); };
        return 'set:' + JSON.stringify([pk(c.nouns), pk(c.storey), pk(c.disc), pk(c.mat)]);
      }
      var src = d.countSql ? [d.countSql, d.countParams] : d.guidSql ? [d.guidSql, d.guidParams] : [d.sql, d.params];
      var sql = String(src[0] || ''), ps = src[1] || [];
      if (!sql) return null;
      if (/\bUNION\b/i.test(sql)) return 'q:' + oldKeyOf(sql, ps);
      var m = /\bWHERE\b([\s\S]*?)(?=\bGROUP BY\b|\bORDER BY\b|\bLIMIT\b|$)/i.exec(sql);
      if ((m ? sql.slice(0, m.index) : sql).indexOf('?') >= 0) return 'q:' + oldKeyOf(sql, ps);
      if (!m) { var g = /\bGROUP BY\s+([a-z_]+)/i.exec(sql); return 'all:' + (g ? g[1].toLowerCase() : ''); }
      var w = m[1].replace(/\s+/g, ' ').trim(), n = (w.match(/\?/g) || []).length;
      return 'set:' + w + '\u0000' + JSON.stringify(ps.slice(0, n));
    }
  var UNIT_WORD = { 'm²': 'square metres', 'm2': 'square metres', 'm³': 'cubic metres', 'm3': 'cubic metres', 'm': 'metres' };
  function oldSentenceOf(d, f) {
    if (!d || !f || !d.carry || !d.carry.nouns) return null;
    var c = d.carry, lab = String(c.nouns.label || ''), parts = lab.split(/\s*\+\s*/).filter(Boolean); if (!parts.length) return null;
    var head = String(f.summary || '').split(' — ')[0].trim(), none = /^No results/i.test(head), num = (/^([\d][\d,.]*)/.exec(head) || [])[1] || null;
    if (!none && !num) return null;
    var n = none ? 0 : Number(String(num).replace(/,/g, '')), one = n === 1;
    var pl = function (w) { return /s$/.test(w) ? w : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'; };
    var nouns = parts.map(function (w) { return one && parts.length === 1 ? w : pl(w); }).join(' and ');
    if (c.disc && c.disc.word) nouns = c.disc.word + ' ' + nouns;
    if (c.mat && c.mat.label) nouns += ' of ' + c.mat.label;
    var st = c.storey, where = '';
    if (st && st.matched && st.matched.length) { var m = st.matched; where = (st.negate ? ' not on ' : ' on ') + (m.length <= 3 ? m.join(' and ') : m.length + ' storeys'); }
    else if (!st) where = none ? ' in this building' : '';
    if (d.kind === 'count') return none ? 'There are no ' + nouns + where + '.' : (one ? 'There is ' : 'There are ') + num + ' ' + nouns + where + '.';
    if (d.kind === 'list') return none ? 'There are no ' + nouns + where + '.' : 'Showing ' + num + ' ' + nouns + where + '.';
    if (d.kind === 'qto') { if (none) return 'No take-off rows for ' + pl(parts[0]) + where + '.'; var u = (/^[\d][\d,.]*\s*(\S+)/.exec(head) || [])[1] || ''; return 'The ' + nouns + where + ' total ' + num + (UNIT_WORD[u] ? ' ' + UNIT_WORD[u] : u ? ' ' + u : '') + '.'; }
    return null;
  }
  var SAY_MAX = 20;
  function oldFirstClause(t) { if (!String(t || '').trim()) return null; return String(t || '').split(/\s+—\s+|\.\s/)[0].replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.?$/, '.'); }
      function oldCapWords(t) { var w = String(t).split(/\s+/); return w.length <= SAY_MAX ? t : w.slice(0, SAY_MAX).join(' ').replace(/[,;:]$/, '') + '.'; }
  function oldSayOf(t) {   // ONE short sentence for a reply turn, from the turn's own fields (no new fact, no new number); null = nothing to say
    if (!t) return null; var s = null; if (t.kind === 'reset') return 'Starting over.';
    if (t.kind === 'answer') s = t.sentence || oldFirstClause(t.text);
    else if (t.kind === 'refusal') s = "I can't answer that." + (t.alts && t.alts.length ? ' Try ' + t.alts.slice(0, 2).join(', or ') + '.' : '');
    else if (t.kind === 'action' || t.kind === 'branch' || t.kind === 'close') s = oldFirstClause(t.text);
    else if (t.kind === 'info' && t.choices) {   // as many choices as fit in SAY_MAX words (at most SAY_LIST), and the ending always says how many more are on the screen
      return oldChoicesLine(t.choices);   // no derived count: a spoken number must be one the turn shows (W-NL-SAY Y3) — §G18 (9)(b) the line lives in talk_core.js
    }
    else if (t.kind === 'info') s = oldFirstClause(t.text);
    return s ? oldCapWords(s) : null;
  }
  function oldElementsOf(d, f) {
    var v = f.table.vals || [], c = f.table.cols || [], n;
    if (d.kind === 'qto') n = v.length ? +String(v[0][1]).replace(/,/g, '') : 0;
    else if (d.kind === 'list') n = f.guids.length;
    else { var ci = c.indexOf('count'); n = ci >= 0 ? v.reduce(function (s, x) { return s + (+x[ci] || 0); }, 0) : +((/^([\d,]+)/.exec(f.summary) || [0, '0'])[1].replace(/,/g, '')); }
    if (d.kind === 'rank') { var m = /\(([\d,]+)\)\s*$/.exec(f.summary); n = m ? +m[1].replace(/,/g, '') : n; }
    return n;
  }
  return { keyOf: oldKeyOf, setKey: oldSetKey, sentenceOf: oldSentenceOf, sayOf: oldSayOf, elementsOf: oldElementsOf };
})();

(async () => {
  const SQL = await initSqlJs();
  const open = (rel, name) => { const db = new SQL.Database(fs.readFileSync(path.join(ROOT, rel))); return { db, name, exec: (s, p) => db.exec(s, p || []) }; };
  const BS = [open('buildings/HHS_Office_Federated_extracted.db', 'HHS Office'), open('modeller/Duplex_extracted.db', 'Duplex')], B = BS[0];
  const ctxOf = b => { const c = D.ctxFrom(b.exec); c.scope = null; c.usage = {}; return c; };
  const cnt = (b, sql, p) => { const r = b.exec(sql, p); return r[0] ? r[0].values[0][0] : 0; };
  const classN = (b, core) => cnt(b, 'SELECT COUNT(*) FROM elements_meta WHERE ifc_class LIKE ?', ['%' + core + '%']);   // the witness's OWN oracle: a plain SQL, "the class name contains the noun" (so Wall = IfcWall + IfcWallStandardCase + IfcCurtainWall), not the decoder
  function rig(b, extra) {
    extra = extra || {}; const FTx = extra.FT || FT, ctx = ctxOf(b), ran = [], said = [], runFlag = [], calls = { menu: 0, clear: 0, close: 0 }; let F;
    const run = async t => { ran.push(t); runFlag.push(F.running());   // mirrors find_ask.js runDq: decode → formatResult → OK / VACUOUS (a cost / derived is INCONCLUSIVE here)
      const d = D.decode(t, ctx); if (!d || d.kind === 'none' || d.kind === 'cost' || d.kind === 'derived') return { verdict: 'INCONCLUSIVE', summary: (d && d.desc) || 'not understood' };
      const f = D.formatResult(d, b.exec, {}); return { verdict: /^No results/.test(f.summary) ? 'VACUOUS' : 'OK', summary: f.summary, plan: d, rows: f.table.vals }; };
    const dq = FTx.dqTermsOf(D, ctx);
    F = FTx.facade({ terms: () => FTx.termsOf(dq, extra.sugg || [], []), run, keyOf: t => TC.setKey(D.decode(t, ctx)), showMenu: () => calls.menu++, clear: () => calls.clear++, close: () => calls.close++, log: () => {}, mut: extra.mut });
    const vc = V.create({ core: F, ask: t => F.ask(t), say: t => { said.push(t); return Promise.resolve(); }, log: () => {}, canSpeak: () => true, walkWhen: () => FTx.walkWhen('open', true), walkWait: 5000 });
    return { F, vc, ran, said, calls, ctx, dq, runFlag, FTx };
  }
  const res = {}; let red = 0;
  // ── F1 voice "how many doors" → one run, the sentence with the independent count ──
  const F1 = async extra => {
    const r = rig(B, extra), rows = []; r.vc.walk([]);
    for (const [word, cls] of [['doors', 'Door'], ['walls', 'Wall'], ['windows', 'Window'], ['columns', 'Column'], ['slabs', 'Slab'], ['plates', 'Plate']]) {
      const term = 'how many ' + word; if (!r.F.flat().includes(term)) { rows.push({ term, missing: true }); continue; }
      const before = r.ran.length, n0 = r.said.length; await r.vc.final(term); await sleep(15); r.vc.walk([]);
      const n = classN(B, cls), noun = word.replace(/s$/, ''), want = n === 0 ? 'There are no ' + word + ' in this building.' : n === 1 ? 'There is 1 ' + noun + '.' : 'There are ' + fmt(n) + ' ' + word + '.';
      const said = r.said[n0], sum = (r.F.last || null);
      rows.push({ term, ran: r.ran.length - before, said, want, n, ok: r.ran.length - before === 1 && said === want && words(said) <= 20 });
    }
    const judged = rows.filter(x => !x.missing); return { rows, judged: judged.length, ok: judged.length >= 3 && judged.every(x => x.ok) };
  };
  { const o = await F1(); res.F1 = o.ok; S((res.F1 ? 'PASS' : 'FAIL') + ' F1 ' + o.rows.filter(x => x.ok).length + ' of ' + o.judged + ' voice questions ran once and said the independent count: ' + o.rows.map(x => x.missing ? x.term + ' (not in list 2)' : JSON.stringify(x.said) + (x.ok ? '' : ' ≠ ' + JSON.stringify(x.want) + ' ran ' + x.ran)).join(' · ')); }
  // ── F2 list 2 ──
  { const r = rig(B), L = r.F.flat(), low = L.map(x => x.toLowerCase()), nonKey = L.filter(x => !TC.KEYS.includes(x));
    const dead = nonKey.filter(t => { const d = D.decode(t, r.ctx); return !d || d.kind === 'none' || d.refuse; });
    const typed = ['do', 'wal', 'sla', 'how', 'show', 'level'], l1 = typed.map(t => D.suggest(t, r.ctx, { max: 6 }).map(x => x.q)), all1 = [].concat(...l1), notBase = all1.filter(q => !r.dq.some(x => x.t === q));
    const r2 = rig(B, { sugg: all1.map(q => ({ text: q, available: true, dq: 'count' })) }), L2 = r2.F.flat().map(x => x.toLowerCase()), miss = all1.filter(q => !L2.includes(q.toLowerCase()));
    const k = await r.vc.final('banana split'); await sleep(10);
    res.F2 = new Set(low).size === low.length && TC.KEYS.every(x => L.includes(x)) && dead.length === 0 && nonKey.length > 20 && miss.length === 0 && r.ran.length === 0 && k.kind === 'refused' && all1.length > 0;
    S((res.F2 ? 'PASS' : 'FAIL') + ' F2 list 2 = ' + nonKey.length + ' decoder questions (0 dead: ' + dead.length + ') + ' + TC.KEYS.length + ' keywords, no duplicates · list 1 (6 typed inputs, ' + all1.length + ' rows, ' + notBase.length + ' of them outside the base list) ⊆ list 2: missing ' + JSON.stringify(miss) + ' · "banana split" → ' + k.kind + ', run ' + r.ran.length); }
  // ── F3 the walk ──
  { const r = rig(B); await r.vc.final('how many doors'); await sleep(30);
    const ch = r.F.choicesNow(12), kAns = TC.setKey(D.decode('how many doors', r.ctx)), sameSet = ch.filter(t => t === 'how many doors' || TC.setKey(D.decode(t, r.ctx)) === kAns);
    const DO = /^(open|new|run|show|select|isolate|hide|go|start|reset|close|print|export|share|turn|set)\b/i, first = 'Do you want to ' + (DO.test(ch[0]) ? ch[0] : 'ask: ' + ch[0]) + '?';
    const s1 = r.said[1], nAsk = r.ran.length; await r.vc.final('no'); await sleep(30); const s2 = r.said[2], doorsN = classN(B, 'Door');
    await r.vc.final('yes'); await sleep(30); r.vc.walk([]);
    const cap = t => t.charAt(0).toUpperCase() + t.slice(1), ranTerm = r.ran[1], sent = r.said[3];
    res.F3 = ch.length >= 3 && sameSet.length === 0 && r.said[0] === 'There are ' + fmt(doorsN) + ' doors.' && s1 === first && s2 === cap(ch[1]) + '?' && ranTerm === ch[1] && r.ran.length === nAsk + 1 && /\d/.test(sent || '');
    S((res.F3 ? 'PASS' : 'FAIL') + ' F3 spoken ' + JSON.stringify(r.said.slice(0, 5)) + ' · choicesNow ' + JSON.stringify(ch.slice(0, 4)) + ' (same-set as the answer: ' + sameSet.length + ') · first offer ' + JSON.stringify(s1) + ' (want ' + JSON.stringify(first) + ') · "no" → ' + JSON.stringify(s2) + ' · "yes" ran ' + JSON.stringify(ranTerm) + ' once and said ' + JSON.stringify(sent)); }
  // ── F4 bands == SQL ──
  const F4 = (FTx, b) => {
    const ctx = ctxOf(b), Nsql = cnt(b, 'SELECT COUNT(*) FROM elements_meta'), N = FTx.totalOf(ctx), terms = FTx.dqTermsOf(D, ctx).map(x => x.t), classes = Object.keys(ctx.classCounts), rows = [], bad = [];
    classes.forEach(c => { const noun = D.noun(c); ['how many ' + noun, 'show ' + noun].forEach(q => { if (!terms.includes(q)) return;
      const d = D.decode(q, ctx); if (!d || d.kind === 'none') return; const n = FTx.countOfTerm(D, TC, b.exec, ctx, q), want = classN(b, c.replace(/^Ifc/, '')), nHere = n;
      const band = FTx.bandOf(TC, n, N), expHue = TC.bandHue(want, Nsql), sw = FTx.swatch('dq', band);
      const okRow = n === want && band.hue === expHue && sw.includes('hsl(' + expHue + ' ') && sw.includes(fmt(want) + ' element');
      rows.push({ q, n, want, hue: band.hue, expHue, ok: okRow }); if (!okRow) bad.push(q + ': n ' + n + ' vs SQL ' + want + ', hue ' + band.hue + ' vs ' + expHue); }); });
    const act = FTx.swatch('act', null), none = FTx.swatch('dq', FTx.bandOf(TC, null, N));
    return { rows, bad, Nsql, N, actOk: /class="ft-band act"/.test(act) && !/background:hsl/.test(act), noneOk: /ft-band none/.test(none), terms: terms.length };
  };
  { const o = F4(FT, B), o2 = F4(FT, BS[1]); const nOk = o.rows.filter(x => x.ok).length, nOk2 = o2.rows.filter(x => x.ok).length;
    res.F4 = o.rows.length >= 20 && o.bad.length === 0 && o2.rows.length >= 4 && o2.bad.length === 0 && o.N === o.Nsql && o2.N === o2.Nsql && o.actOk && o.noneOk;
    S((res.F4 ? 'PASS' : 'FAIL') + ' F4 bands == SQL: HHS ' + nOk + ' of ' + o.rows.length + ' class rows (N=' + o.N + ' == COUNT(*) ' + o.Nsql + '), Duplex ' + nOk2 + ' of ' + o2.rows.length + ' (N=' + o2.N + ' == ' + o2.Nsql + ') · action row outlined without a hue ' + o.actOk + ' · uncounted row dashed ' + o.noneOk + (o.bad.length + o2.bad.length ? ' · BAD ' + JSON.stringify(o.bad.concat(o2.bad).slice(0, 3)) : '')); }
  // ── F5 keywords ──
  const F5 = async mut => { const r = rig(B, { mut }); await r.F.ask('Menu'); await r.F.ask('reset'); const one = await (async () => { const q = rig(B, { mut }); await q.F.ask('shutdown'); return q.calls.close; })(); const r2 = rig(B, { mut }); await r2.F.ask('shutdown'); await r2.F.ask('close all');
    return { menu: r.calls.menu, clear: r.calls.clear, one, two: r2.calls.close, ok: r.calls.menu === 1 && r.calls.clear === 1 && one === 0 && r2.calls.close === 1 }; };
  { const o = await F5(); res.F5 = o.ok; S((res.F5 ? 'PASS' : 'FAIL') + ' F5 Menu → showMenu ' + o.menu + ' · reset → clear ' + o.clear + ' · one shutdown → close ' + o.one + ' · shutdown + close all → close ' + o.two); }
  // ── F6 typed while Listening, never twice ──
  const F6 = async FTx => { const r = rig(B, { FT: FTx }); const ans = { verdict: 'OK', summary: '133 — count door', plan: D.decode('how many doors', r.ctx) };
    const on = r.F.typed('how many doors', { listening: true, speaker: true }, ans), nos = r.F.typed('how many doors', { listening: false, speaker: true }, ans), spk = r.F.typed('how many doors', { listening: true, speaker: false }, ans);
    await r.vc.final('how many doors'); await sleep(10); r.vc.walk([]); const tapFlag = r.F.running();
    return { on, nos, spk, voiceRun: r.runFlag[0], tapFlag, ok: on.spoken === true && on.text === 'There are 133 doors.' && nos.spoken === false && nos.reason === 'no-session' && spk.spoken === false && spk.reason === 'speaker-off' && r.runFlag[0] === true && tapFlag === false }; };
  { const o = await F6(FT); res.F6 = o.ok; S((res.F6 ? 'PASS' : 'FAIL') + ' F6 typed: Listening → ' + JSON.stringify(o.on) + ' · no session → ' + JSON.stringify(o.nos) + ' · speaker off → ' + JSON.stringify(o.spk) + ' · the voice\'s own run is flagged running=' + o.voiceRun + ' (never spoken twice), idle after: ' + o.tapFlag); }
  // ── F7 moved code == the old bodies ──
  { let n = 0, bad = [], sayN = 0; const qs = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/tests/data/nlp_probe_63.json'), 'utf8')).map(x => x.q).concat(['how many doors on level 2', 'total area of slabs', 'what is the most common element', 'how many storeys']);
    for (const b of BS) { const ctx = ctxOf(b); for (const q of qs) { const d = D.decode(q, ctx); if (!d || d.refuse || d.kind === 'none' || d.kind === 'cost' || d.kind === 'derived') continue;
      const f = D.formatResult(d, b.exec, {}); n++;
      const a = [TC.sentenceOf(d, f), TC.setKey(d), TC.elementsOf(d, f)], o = [OLD.sentenceOf(d, f), OLD.setKey(d), OLD.elementsOf(d, f)];
      if (JSON.stringify(a) !== JSON.stringify(o)) bad.push(b.name + ' ' + q + ' ' + JSON.stringify(a) + ' vs ' + JSON.stringify(o));
      [{ kind: 'answer', sentence: a[0], text: f.summary }, { kind: 'answer', text: f.summary }, { kind: 'refusal', alts: ['a', 'b', 'c'] }, { kind: 'refusal' }, { kind: 'action', text: f.summary }, { kind: 'info', text: f.summary }, { kind: 'info', choices: ['how many a', 'show b', 'c', 'd'] }, { kind: 'close', text: 'Closing. now' }, { kind: 'reset' }, null].forEach(t => { sayN++; if (TC.sayOf(t) !== OLD.sayOf(t)) bad.push('sayOf ' + JSON.stringify(t)); }); } }
    res.F7 = n >= 60 && bad.length === 0 && TC.keyOf('s', [1]) === OLD.keyOf('s', [1]);
    S((res.F7 ? 'PASS' : 'FAIL') + ' F7 sentenceOf / setKey / elementsOf byte-equal to the old nl_core.js on ' + n + ' answered questions (HHS + Duplex) · sayOf on ' + sayN + ' turn shapes · keyOf equal' + (bad.length ? ' · DIFFER ' + JSON.stringify(bad.slice(0, 3)) : '')); }

  // ── §G18 (9)(c) follow-up: F8 categories sayable, F9 the push is a spoken FINAL action ──
  //   the categories come from an INDEPENDENT SQL (DISTINCT storey / discipline); the page's own A.findCategories()  == the same SQL is judged on the real page by probe_find_talk.js P11
  const catsOf = (b) => { const col = (c) => (b.exec('SELECT DISTINCT ' + c + ' FROM elements_meta WHERE ' + c + ' IS NOT NULL')[0] || { values: [] }).values.map(r => r[0]);
    return col('storey').map(v => ({ mode: 'storey', value: v, label: String(v) })).concat(col('discipline').map(v => ({ mode: 'disc', value: v, label: String(v) }))); };
  const elemsOf = (b, c) => cnt(b, 'SELECT COUNT(*) FROM elements_meta WHERE ' + (c.mode === 'storey' ? 'storey' : 'discipline') + ' = ?', [c.value]);
  function rig2(b, o) {
    o = o || {}; const ctx = ctxOf(b), said = [], cats = o.cats || [], tapped = [], clicks = { push: 0, again: 0, cancel: 0 }, st = { bar: !!o.bar, dialog: false, pushState: o.pushState || 'pushed' }; let F;
    const run = async t => ({ verdict: 'OK', summary: '1 — ' + t, plan: null });
    const dq = FT.dqTermsOf(D, ctx), erp = () => st.dialog ? [{ t: 'push again', act: true, erp: 'again' }] : st.bar ? [{ t: 'send to ERP', act: true, erp: 'send' }, { t: 'ERP', act: true, erp: 'send' }] : [];
    const barOf = c => ({ text: c.label + ' · 1 ' + c.mode, title: 'Cost as the push would post it · ' + elemsOf(b, c) + ' elements · 4 lines · no 4D schedule · pack X', cost: 'MYR 1,234.50' });
    F = FT.facade({ terms: () => FT.termsOf(dq, [], [], cats.map(c => ({ t: c.label, cat: c })).concat(erp())), run, keyOf: t => TC.setKey(D.decode(t, ctx)), showMenu() {}, clear() {}, close() {}, log: () => {}, mut: o.mut,
      runCategory: async c => { tapped.push(c); st.bar = true; return barOf(c); },
      push: async () => { clicks.push++; if (st.pushState === 'again') { st.dialog = true; return { state: 'again', text: 'Push again?' }; } return st.pushState === 'rejected' ? { state: 'rejected', text: 'Select something to push to ERP.' } : { state: 'pushed', text: 'Project Order: 43 lines, contract MYR 1,234 (saved). Linked as HHS #5.' }; },
      pushAnswer: async yes => { st.dialog = false; if (yes) { clicks.again++; return { state: 'pushed', text: 'Project Order: 43 lines, contract MYR 1,234 (saved). Linked as HHS #5.' }; } clicks.cancel++; return { state: 'cancelled', text: '' }; } });
    const vc = V.create({ core: F, ask: t => F.ask(t), say: t => { said.push(t); return Promise.resolve(); }, log: () => {}, canSpeak: () => true, walkWhen: () => false, walkWait: 5000 });
    return { F, vc, said, tapped, clicks, st, barOf, ctx, dq };
  }
  const F8 = async mut => {
    const out = [];
    for (const b of BS) { const cats = catsOf(b), r = rig2(b, { cats, mut }), flat = r.F.flat(), low = flat.map(x => x.toLowerCase()), row = { b: b.name, N: cats.length, sayable: 0, once: 0, sent: 0, nums: 0, walk: 0, bad: [] };
      row.dup = new Set(low).size !== low.length;
      const walkSet = new Set(r.F.choicesNow(1000)); 
      for (const c of cats) { if (flat.some(x => x.toLowerCase() === c.label.toLowerCase())) row.sayable++; if (walkSet.has(c.label)) row.walk++; }
      for (const c of cats.slice(0, 12)) { const n0 = r.tapped.length, s0 = r.said.length; await r.vc.final(c.label); await sleep(5);
        const t = r.tapped.slice(n0), bar = r.barOf(c), want = c.label + ' · 1 ' + c.mode; const wantSent = c.label + ': ' + elemsOf(b, c) + ' elements, cost MYR 1,234.50.', got = r.said[s0];
        if (t.length === 1 && t[0].value === c.value && t[0].mode === c.mode) row.once++; else row.bad.push(c.label + ' ran ' + JSON.stringify(t.map(x => x.value)));
        if (got === wantSent) row.sent++; else row.bad.push('said ' + JSON.stringify(got) + ' want ' + JSON.stringify(wantSent));
        const shown = bar.text + ' ' + bar.title + ' ' + bar.cost; if (nums(got).every(x => nums(shown).includes(x) || nums(shown).some(y => y.replace(/,/g, '') === x.replace(/,/g, '')))) row.nums++; }
      row.judged = Math.min(12, cats.length); out.push(row); }
    // a category that spells like a decoder question wins: the tap, not the question
    const b = B, rt = rig2(b, { cats: [{ mode: 'storey', value: 'how many doors', label: 'how many doors' }], mut }); await rt.vc.final('how many doors'); const tie = rt.tapped.length === 1;
    const ok = out.every(r => r.N >= 2 && r.sayable === r.N && r.once === r.judged && r.sent === r.judged && r.nums === r.judged && r.walk === 0 && !r.dup && r.bad.length === 0) && tie;
    return { out, tie, ok };
  };
  { const o = await F8(); res.F8 = o.ok; S((res.F8 ? 'PASS' : 'FAIL') + ' F8 categories: ' + o.out.map(r => r.b + ' ' + r.sayable + ' of ' + r.N + ' in list 2 (SQL), ' + r.once + '/' + r.judged + ' said → that category run once, ' + r.sent + '/' + r.judged + ' sentence == the bar\'s own words, ' + r.nums + '/' + r.judged + ' numbers on the bar, ' + r.walk + ' in the walk, dup ' + r.dup).join(' · ') + ' · a category spelt like a decoder question wins: ' + o.tie + (o.out.some(r => r.bad.length) ? ' · BAD ' + JSON.stringify(o.out.map(r => r.bad).flat().slice(0, 3)) : '')); }
  const F9 = async mut => {
    const R = {}, cats = catsOf(B).slice(0, 2);
    { const r = rig2(B, { cats, bar: false, mut }); R.hiddenOffered = r.F.flat().some(x => /erp/i.test(x)); const k = await r.vc.final('send to ERP'); R.hiddenRefused = k.kind === 'refused' && r.clicks.push === 0; }
    { const r = rig2(B, { cats, bar: true, mut }), fl = r.F.flat(); R.offered = fl.includes('send to ERP') && fl.includes('ERP'); R.final = r.F.consequenceOf('send to ERP') === 'final' && r.F.consequenceOf('ERP') === 'final' && r.F.consequenceOf('how many doors') === 'safe';
      const k = await r.vc.final('send to ERP'); await sleep(5); R.gateLine = r.said[r.said.length - 1] === 'Say yes to run send to ERP'; R.afterSay = r.clicks.push; R.pending = k.kind === 'pending';
      await r.vc.final('no'); R.afterNo = r.clicks.push;
      await r.vc.final('send to ERP'); await r.vc.final('maybe'); R.afterMaybe = r.clicks.push;
      const y0 = r.said.length; await r.vc.final('send to ERP'); await r.vc.final('yes'); await sleep(5); R.afterYes = r.clicks.push; R.reported = r.said[r.said.length - 1] === 'Project Order: 43 lines, contract MYR 1,234 (saved). Linked as HHS #5.';
      await r.vc.final('yes'); R.yesAlone = r.clicks.push;   // a bare "yes" with nothing pending runs nothing
      R.walkOffers = r.F.choicesNow(1000).filter(t => /erp/i.test(t)).length;
      const t = await r.F.ask('send to ERP'); R.directRefused = t.kind === 'info' && /needs a yes/.test(t.text) && r.clicks.push === R.afterYes;
      r.vc.walk(['send to ERP']); await r.vc.final('yes'); await sleep(5); r.vc.walk([]); R.walkYes = r.clicks.push; }
    { const r = rig2(B, { cats, bar: true, pushState: 'again', mut }); await r.vc.final('send to ERP'); await r.vc.final('yes'); await sleep(5);
      R.againAsked = r.said[r.said.length - 1] === 'Push again? Say yes or no.' && r.vc.state().pending === 'push again' && r.F.flat().includes('push again') && !r.F.flat().includes('send to ERP');
      await r.vc.final('yes'); await sleep(5); R.againYes = [r.clicks.push, r.clicks.again, r.clicks.cancel]; R.againReported = /^Project Order: /.test(r.said[r.said.length - 1] || '');
      const q = rig2(B, { cats, bar: true, pushState: 'again', mut }); await q.vc.final('send to ERP'); await q.vc.final('yes'); await sleep(5); await q.vc.final('no'); await sleep(5); R.againNo = [q.clicks.push, q.clicks.again, q.clicks.cancel]; R.againNoSaid = q.said[q.said.length - 1]; }
    { const r = rig2(B, { cats, bar: true, pushState: 'rejected', mut }); await r.vc.final('ERP'); await r.vc.final('yes'); await sleep(5); R.rejectedSaid = r.said[r.said.length - 1]; }
    R.ok = !R.hiddenOffered && R.hiddenRefused && R.offered && R.final && R.gateLine && R.pending && R.afterSay === 0 && R.afterNo === 0 && R.afterMaybe === 0 && R.afterYes === 1 && R.reported && R.yesAlone === 1 && R.walkOffers === 0 && R.directRefused && R.walkYes === 1
      && R.againAsked && R.againYes.join() === '1,1,0' && R.againReported && R.againNo.join() === '1,0,1' && R.againNoSaid === 'Not pushed.' && R.rejectedSaid === 'Select something to push to ERP.';
    return R;
  };
  { const R = await F9(); res.F9 = R.ok; S((res.F9 ? 'PASS' : 'FAIL') + ' F9 push: not offered while the bar is hidden (offered ' + R.hiddenOffered + ', said → refused ' + R.hiddenRefused + ') · offered as "send to ERP" + "ERP" when shown ' + R.offered + ', consequence final ' + R.final + ' · say it → gate line "Say yes to run send to ERP" ' + R.gateLine + ', pushes ' + R.afterSay + ' · "no" → ' + R.afterNo + ' · "maybe" → ' + R.afterMaybe + ' · "yes" → ' + R.afterYes + ' and the page\'s own words said ' + R.reported + ' · a bare "yes" → still ' + R.yesAlone + ' · walk offers ' + R.walkOffers + ' push terms · a direct ask with no gate refused ' + R.directRefused + ' · a walk list handed the push, "yes" → still ' + R.walkYes + ' · "Push again?" asked ' + R.againAsked + ', yes → [push,again,cancel] ' + JSON.stringify(R.againYes) + ', no → ' + JSON.stringify(R.againNo) + ' said ' + JSON.stringify(R.againNoSaid) + ' · a rejected push said ' + JSON.stringify(R.rejectedSaid)); }

  // ── F10 (Talk film finding 2) a SPOKEN answer that selects a set selects it: "show doors" calls the page's select ONCE with exactly the answer's guid set; a count / a refusal selects nothing ──
  //    ISSUE: "show doors" said "Showing 133 doors." and framed nothing (the answer card only). The page-side frame (camera numbers on the real page) is P-FIND-TALK P15.
  const F10 = async mut => {
    const sel = []; const r = rig(B, { mut }); let F2;
    const ctx = r.ctx, run = async t => { const d = D.decode(t, ctx); if (!d || d.kind === 'none' || d.kind === 'cost' || d.kind === 'derived') return { verdict: 'INCONCLUSIVE', summary: (d && d.desc) || 'not understood' };   // mirrors find_ask.js runDq incl. ans.guids for a LIST
      const f = D.formatResult(d, B.exec, {}); const a = { verdict: /^No results/.test(f.summary) ? 'VACUOUS' : 'OK', summary: f.summary, plan: d, rows: f.table.vals }; if (d.kind === 'list' && f.guids && f.guids.length) a.guids = f.guids; return a; };
    F2 = r.FTx.facade({ terms: () => r.FTx.termsOf(r.dq, [], []), run, select: (g, l) => sel.push({ n: g.length, label: l, guids: g }), keyOf: () => null, log: () => {}, mut });
    const R = {}; await F2.ask('show doors'); R.showCalls = sel.length; R.showN = sel[0] && sel[0].n; R.showLabel = sel[0] && sel[0].label;
    const sqlDoors = cnt(B, "SELECT COUNT(*) FROM elements_meta WHERE ifc_class IN (" + B.exec('SELECT DISTINCT ifc_class FROM elements_meta')[0].values.map(x => x[0]).filter(c => D.noun(c) === 'doors').map(c => "'" + c + "'").join(',') + ")");
    R.sql = sqlDoors; const dd = D.decode('show doors', ctx), all = new Set(D.formatResult(dd, B.exec, {}).guids); R.sameSet = !!sel[0] && sel[0].guids.length === all.size && sel[0].guids.every(g => all.has(g));
    const n0 = sel.length; await F2.ask('how many doors'); R.afterCount = sel.length - n0; await F2.ask('blorp zzz'); R.afterRefusal = sel.length - n0;
    R.ok = R.showCalls === 1 && R.showN === sqlDoors && sqlDoors > 0 && R.sameSet && R.showLabel === 'show doors' && R.afterCount === 0 && R.afterRefusal === 0; return R; };
  { const R = await F10(); res.F10 = R.ok; S((R.ok ? 'PASS' : 'FAIL') + ' F10 film finding 2: "show doors" -> select called ' + R.showCalls + 'x with ' + R.showN + ' guids (SQL doors ' + R.sql + ', the answer\'s own set ' + R.sameSet + ', label ' + JSON.stringify(R.showLabel) + ') · "how many doors" -> ' + R.afterCount + ' select · a refusal -> ' + R.afterRefusal + ' select'); }
  // ── F11 (Talk film finding 4) a count of 1 is singular, generically: the decoder's group headline ("1 storey." / "1 discipline."), the plural otherwise ──
  const F11 = Dm => { const bad = [], R = {}; const head = (b, q, scope) => { const c = ctxOf(b); c.scope = scope || null; const d = Dm.decode(q, c); return d.refuse ? 'REFUSED ' + d.desc : Dm.formatResult(d, b.exec, {}).summary.split(' — ')[0]; };
    const stor = B.exec('SELECT DISTINCT storey FROM elements_meta WHERE storey IS NOT NULL')[0].values.map(x => x[0]), disc = B.exec('SELECT DISTINCT discipline FROM elements_meta WHERE discipline IS NOT NULL')[0].values.map(x => x[0]);
    R.one = head(B, 'how many storeys', { storeys: [stor[0]], disciplines: [] }); R.many = head(B, 'how many storeys'); R.oneD = head(B, 'what disciplines are there', { storeys: [], disciplines: [disc[0]] }); R.manyD = head(B, 'what disciplines are there');
    R.nS = stor.length, R.nD = disc.length;
    R.ok = R.one === '1 storey' && R.many === R.nS + ' storeys' && R.oneD === '1 discipline' && R.manyD === R.nD + ' disciplines' && R.nS > 1 && R.nD > 1; return R; };
  { const R = F11(D); res.F11 = R.ok; S((R.ok ? 'PASS' : 'FAIL') + ' F11 film finding 4: one storey selected -> ' + JSON.stringify(R.one) + ' (want "1 storey") · all -> ' + JSON.stringify(R.many) + ' (independent SQL: ' + R.nS + ' storeys) · one discipline -> ' + JSON.stringify(R.oneD) + ' · all -> ' + JSON.stringify(R.manyD) + ' (SQL ' + R.nD + ')'); }
  // ── F12-F15 (D-A, prompts/NLP_GUIDED_CATEGORIES.md "D-A"): Find holds the last answered question; "and on <storey>" is in the grammar ONLY right after a COUNT ──
  //    ISSUE: "how many doors" then "and on level 2" was refused in Find (no ctx.last in find_ask.js _dqCtx; no follow-up phrase in Talk's list). The page's own _dqCtx / grammar is judged by P-FIND-TALK P18.
  //    The rig's `run` mirrors the NEW find_ask.js runDq: the decoder is handed `last` = the carry of the last ANSWERED plan (memory only); F13's mutant drops it.
  const FU_STOREY = 'Level 2';
  const fuRig = (mut, noLast, walkOn) => {
    const ctx = ctxOf(B), said = [], tapped = [], ran = []; let last = null, F, vc;
    const run = async t => { ran.push(t); const d = D.decode(t, noLast ? ctx : Object.assign({}, ctx, { last })); if (!d || d.kind === 'none' || d.kind === 'cost' || d.kind === 'derived') return { verdict: 'INCONCLUSIVE', summary: (d && d.desc) || 'not understood' };
      last = d.carry || null; const f = D.formatResult(d, B.exec, {}); const a = { verdict: /^No results/.test(f.summary) ? 'VACUOUS' : 'OK', summary: f.summary, plan: d }; if (d.kind === 'list' && f.guids && f.guids.length) a.guids = f.guids; return a; };
    const cats = catsOf(B), dq = FT.dqTermsOf(D, ctx);
    F = FT.facade({ terms: () => FT.termsOf(dq, [], [], cats.map(c => ({ t: c.label, cat: c }))), run, runCategory: async c => { tapped.push(c); return { text: c.label + ' · 1 ' + c.mode, title: 'x · ' + elemsOf(B, c) + ' elements', cost: '' }; },
      followTerms: plan => FT.followTermsOf(D, Object.assign({}, ctx, { last }), plan), forget: () => { last = null; }, select: () => {}, keyOf: () => null, showMenu() {}, clear() {}, close() {}, log: () => {}, mut });
    vc = V.create({ core: F, ask: t => F.ask(t), say: t => { said.push(t); return Promise.resolve(); }, log: () => {}, canSpeak: () => true, walkWhen: () => walkOn !== false, walkWait: 60000 });
    return { F, vc, ctx, said, tapped, ran };
  };
  const fuHas = r => r.vc.phrases().filter(p => /^and on /.test(p));
  const doorsOn = st => cnt(B, "SELECT COUNT(*) FROM elements_meta WHERE storey = ? AND ifc_class IN (" + B.exec('SELECT DISTINCT ifc_class FROM elements_meta')[0].values.map(x => x[0]).filter(c => D.noun(c) === 'doors').map(c => "'" + c + "'").join(',') + ")", [st]);
  // F12 the phrases exist ONLY in the moment right after a count
  const F12 = async mut => {   // the walk starts right after an answer (the speaker is on): the person says "stop" (voice.js walk.end) before a topic that is not the offer — D2; the follow-up phrases are heard DURING that walk too
    const r = fuRig(mut), R = {}, say = async t => { await r.vc.walk([]); await r.vc.final(t); await sleep(20); }; R.start = fuHas(r).length; R.flatStart = r.F.flat().filter(t => /^and on /.test(t)).length;
    await say('how many doors'); R.afterCount = fuHas(r); R.flatCount = r.F.flat().filter(t => /^and on /.test(t)).length; R.walking = !!(r.vc.state && r.vc.state().walking);
    const storeys = r.ctx.storeys.filter(s => !/unknown/i.test(s)); R.storeys = storeys.length; R.allStoreys = storeys.every(s => R.afterCount.includes('and on ' + s.toLowerCase()));
    await r.vc.walk([]); R.countIdle = fuHas(r).length;   // idle (the walk ended): still the moment right after the count
    await say('show doors'); R.afterList = fuHas(r).length; await r.vc.walk([]); R.afterListIdle = fuHas(r).length;
    await say('how many doors'); const again = fuHas(r).length; await say(FU_STOREY); R.afterCat = fuHas(r).length; R.catRan = r.tapped.length;
    await say('how many walls'); const again2 = fuHas(r).length; await r.F.ask('blorp zzz'); R.afterRefusal = fuHas(r).length;
    await say('how many doors'); const again3 = fuHas(r).length; await r.F.ask('reset'); R.afterReset = fuHas(r).length;
    await say('how many doors'); const again4 = fuHas(r).length; await r.vc.final('and on level two'); await sleep(20); R.afterFollowAgain = fuHas(r).length;   // a follow-up IS a count: the moment goes on (chained), heard during the walk with no "stop"
    R.reopen = [again, again2, again3, again4]; R.ok = R.start === 0 && R.flatStart === 0 && R.afterCount.length === storeys.length && storeys.length > 1 && R.allStoreys && R.flatCount === storeys.length && R.countIdle === storeys.length && R.afterList === 0 && R.afterListIdle === 0 && R.afterCat === 0 && R.catRan === 1 && R.afterRefusal === 0 && R.afterReset === 0 && R.reopen.every(n => n === storeys.length) && R.afterFollowAgain === storeys.length; return R; };
  { const R = await F12(); res.F12 = R.ok; S((R.ok ? 'PASS' : 'FAIL') + ' F12 D-A the "and on <storey>" phrases are in the recogniser\'s list ONLY right after a count: at start ' + R.start + ' (typed list ' + R.flatStart + ') · after "how many doors" ' + R.afterCount.length + ' of ' + R.storeys + ' storeys (' + JSON.stringify(R.afterCount.slice(0, 3)) + '…, every storey of the model ' + R.allStoreys + ') · after "show doors" ' + R.afterList + '/' + R.afterListIdle + ' (walking/idle) · after the count at idle ' + R.countIdle + ' · after the category "' + FU_STOREY + '" ' + R.afterCat + ' · after a refusal ' + R.afterRefusal + ' · after reset ' + R.afterReset + ' · re-opened by every new count ' + JSON.stringify(R.reopen) + ' · a follow-up (itself a count) keeps it ' + R.afterFollowAgain); }
  // F13 "how many doors" -> "and on level two" == SQL, spoken with the follow-up wording
  const F13 = async (mut, noLast) => {
    const r = fuRig(mut, noLast), R = {}; await r.vc.final('how many doors'); await sleep(20); const n0 = r.said.length, ran0 = r.ran.length; const out = await r.vc.final('and on level two'); await sleep(20);
    R.ran = r.ran.slice(ran0); R.said = r.said[n0] || ''; R.kind = out && out.kind; const t = r.F.termOf('and on level 2'); R.listed = !!t;
    const sql = doorsOn(FU_STOREY); R.sql = sql; R.whole = cnt(B, "SELECT COUNT(*) FROM elements_meta WHERE ifc_class LIKE '%Door%'");
    R.n = (/(\d[\d,]*) doors/.exec(R.said) || [])[1]; R.nn = R.n == null ? null : Number(R.n.replace(/,/g, ''));
    R.ok = R.listed && R.kind === 'ran' && R.ran.length === 1 && R.ran[0] === 'and on level 2' && R.nn === sql && sql > 0 && sql !== R.whole && /\bon Level 2\b/.test(R.said) && /\(follow-up of how many doors\)\.$/.test(R.said) && R.said.split(/\s+/).length <= 20; return R; };
  { const R = await F13(); res.F13 = R.ok; S((R.ok ? 'PASS' : 'FAIL') + ' F13 D-A "how many doors" -> "and on level two" -> ran ' + JSON.stringify(R.ran) + ' once · said ' + JSON.stringify(R.said) + ' · ' + R.nn + ' == SQL doors on Level 2 ' + R.sql + ' (whole building ' + R.whole + ', must differ) · the wording "(follow-up of how many doors)"'); }
  // F14 a bare "Level 2" still category-selects, in the idle moment AND right after a count (where "and on level 2" is also sayable)
  const F14 = async () => {   // idle (no walk, speaker off) AND while the walk runs (after "stop")
    const R = {};
    for (const walkOn of [false, true]) { const r = fuRig(null, false, walkOn), k = walkOn ? 'walk' : 'idle'; await r.vc.final('Level 2'); await sleep(20); R[k + 'First'] = r.tapped.length + '/' + r.ran.length;
      await r.vc.final('how many doors'); await sleep(20); await r.vc.walk([]); const t0 = r.tapped.length, ran0 = r.ran.length; await r.vc.final('Level 2'); await sleep(20); R[k + 'After'] = (r.tapped.length - t0) + '/' + (r.ran.length - ran0); R[k + 'Label'] = r.tapped[0] && r.tapped[0].label; }
    R.ok = ['idle', 'walk'].every(k => R[k + 'First'] === '1/0' && R[k + 'After'] === '1/0' && R[k + 'Label'] === FU_STOREY); return R; };
  { const R = await F14(); res.F14 = R.ok; S((R.ok ? 'PASS' : 'FAIL') + ' F14 D-A a bare "Level 2" is still the category select: first (speaker off) ' + R.idleFirst + ' · right after a count ' + R.idleAfter + ' · (speaker on, walking) first ' + R.walkFirst + ' · right after a count ' + R.walkAfter + ' — each is categories/questions run; the follow-up phrase is a different spoken form, "Level 2" stays the tap'); }
  // F15 every offered follow-up decodes (no dead end) and answers == an independent SQL (doors on that storey)
  const F15 = async () => {
    const r = fuRig(null), R = { bad: [], n: 0 }; await r.vc.final('how many doors'); await sleep(20); const terms = r.F.followNow(); let last = null;
    const d0 = D.decode('how many doors', r.ctx);
    for (const t of terms) { const d = D.decode(t, Object.assign({}, r.ctx, { last: d0.carry })), f = d.refuse || d.kind === 'none' ? null : D.formatResult(d, B.exec, {}); const st = r.ctx.storeys.find(s => 'and on ' + s.toLowerCase() === t), want = doorsOn(st), got = f ? Number(String(f.summary.split(' — ')[0]).replace(/,/g, '')) : null; R.n++;
      if (!(f && (got === want || (/^No results/.test(f.summary) && want === 0)))) R.bad.push(t + ': got ' + JSON.stringify(f && f.summary) + ' want ' + want); }
    R.ok = R.n > 1 && R.n === r.ctx.storeys.filter(s => !/unknown/i.test(s)).length && R.bad.length === 0; return R; };
  { const R = await F15(); res.F15 = R.ok; S((R.ok ? 'PASS' : 'FAIL') + ' F15 D-A all ' + R.n + ' offered follow-ups answer == an independent SQL (doors on that storey)' + (R.bad.length ? ' · wrong: ' + JSON.stringify(R.bad.slice(0, 3)) : '')); }
  // ── red controls: source mutants of find_talk.js ──
  const mutate = (from, to) => { const s = FTsrc.replace(from, to); return s === FTsrc ? null : loadFT(s); };
  { const M = mutate("return Object.keys(c).reduce(function (a, k) { return a + c[k]; }, 0); }", "return Math.max.apply(null, Object.keys(c).map(function (k) { return c[k]; })); }");
    if (!M) S('FAIL MUT1 did not apply — INCONCLUSIVE'); else { const o = F4(M, B), det = o.bad.length > 0 || o.N !== o.Nsql; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT1 band total = the largest class (' + o.N + ') not the building (' + o.Nsql + '): F4 ' + (det ? 'FAILS as it must — ' + o.bad.length + ' of ' + o.rows.length + ' rows wrong, e.g. ' + JSON.stringify(o.bad[0]) : 'passed')); } }
  { const M = mutate("sentence: sentence };", "sentence: ans.summary + ' ' + JSON.stringify(ans.rows) };");
    if (!M) S('FAIL MUT2 did not apply — INCONCLUSIVE'); else { const o = await F1.call(null, { FT: M }), det = !o.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT2 the whole answer read aloud: F1 ' + (det ? 'FAILS as it must — e.g. ' + JSON.stringify(String((o.rows.find(x => !x.ok) || {}).said || '').slice(0, 60)) + '… (' + words((o.rows.find(x => !x.ok) || {}).said) + ' words)' : 'passed')); } }
  { const o = await F5('closeOnFirst'), det = !o.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT3 closeOnFirst: one shutdown → close ' + o.one + (det ? ' (F5 FAILS as it must)' : '')); }
  { const M = mutate("running: function () { return running > 0; }", "running: function () { return false; }");
    if (!M) S('FAIL MUT4 did not apply — INCONCLUSIVE'); else { const o = await F6(M), det = !o.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT4 the voice\'s own run not flagged (running=' + o.voiceRun + '): F6 ' + (det ? 'FAILS as it must (it would be spoken twice)' : 'passed')); } }
  { const o = await F8('catWrong'), det = !o.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT5 a category said runs a DIFFERENT category than the one named: F8 ' + (det ? 'FAILS as it must — ' + o.out.map(r => r.once + '/' + r.judged + ' ran the right one').join(', ') : 'passed')); }
  { const R = await F9('noGate'), det = !R.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT6 the push without the gate: F9 ' + (det ? 'FAILS as it must — say it → pushes ' + R.afterSay + ' (want 0), "no" → ' + R.afterNo : 'passed')); }
  { const R = await F9('walkPush'), det = !R.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT7 the walk offers the push and nothing guards it: F9 ' + (det ? 'FAILS as it must — walk offers ' + R.walkOffers + ', a walk "yes" → pushes ' + R.walkYes : 'passed')); }
  { const M = mutate("if (ans && ans.guids && ans.guids.length && o.select && o.mut !== 'noSelect')", "if (false)");
    if (!M) S('FAIL MUT8 did not apply — INCONCLUSIVE'); else { const R = await (async () => { const sel = []; const r = rig(B, {}); const F2 = M.facade({ terms: () => M.termsOf(r.dq, [], []), run: async t => { const d = D.decode(t, r.ctx), f = D.formatResult(d, B.exec, {}); return { verdict: 'OK', summary: f.summary, plan: d, guids: f.guids }; }, select: (g) => sel.push(g.length), keyOf: () => null, log: () => {} }); await F2.ask('show doors'); return sel.length; })(), det = R === 0; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT8 "show doors" selects nothing: F10 ' + (det ? 'FAILS as it must (select calls ' + R + ')' : 'still sees ' + R + ' select call(s)')); } }
  { const o = await F10('wrongSelect'), det = !o.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT9 the page is handed HALF the answer\'s set: F10 ' + (det ? 'FAILS as it must (' + o.showN + ' guids vs SQL ' + o.sql + ')' : 'did not notice')); }
  { const DS = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8'), from = "${n === 1 ? _singularUnit(d.unit) : d.unit}", Dm = (() => { if (DS.split(from).length !== 2) return null; const m = { exports: {} }; vm.runInNewContext(DS.replace(from, '${d.unit}'), { module: m, exports: m.exports, console, Math, String, Date, JSON, Object, Array, Number, RegExp, Set, Map }); return m.exports; })();
    if (!Dm) S('FAIL MUT10 did not apply — INCONCLUSIVE'); else { const R = F11(Dm), det = !R.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT10 the group headline always plural: F11 ' + (det ? 'FAILS as it must (' + JSON.stringify(R.one) + ')' : 'did not notice')); } }
  { const o = await F12('followStays'), det = !o.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT11 the phrases never leave the grammar (always in the list once offered): F12 ' + (det ? 'FAILS as it must — after "show doors" ' + o.afterList + ', after a category ' + o.afterCat + ', after reset ' + o.afterReset : 'did not notice')); }
  { const o = await F13(null, true), det = !o.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT12 the follow-up without ctx.last (Find never hands the decoder its last plan): F13 ' + (det ? 'FAILS as it must — said ' + JSON.stringify(o.said || '(nothing)') + ', ran ' + JSON.stringify(o.ran) : 'did not notice')); }
  { const o = await F13('noFollowLine'), det = !o.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT13 the reply does not state the follow-up: F13 ' + (det ? 'FAILS as it must — said ' + JSON.stringify(o.said) : 'did not notice')); }
  const ks = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'F13', 'F14', 'F15'], fail = ks.filter(k => res[k] !== true).length, v = red < 13 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-FIND-TALK checks=15 fail=' + fail + ' red=' + red + '/13 verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1; setTimeout(() => process.exit(process.exitCode), 50);
})();
