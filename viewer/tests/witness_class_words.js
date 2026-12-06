// ⚠ DO NOT REMOVE — WITNESS W-CLASS-WORDS (prompts/NLP_GUIDED_CATEGORIES.md "Augmented Display findings — fix spec", finding 4). READ viewer/tests/witness_class_words.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: the app spoke a raw IFC class name ("IfcFlowFitting." for "what is the most common element"; the voice read it "if flow fitting"). Every Talk sentence — spoken (through voice.js's own `say`)
//   and shown (the answer's summary) — must name a class in the decoder's OWN wording ("flow fitting"), for EVERY class, never with the "Ifc" prefix.
// RUN: node viewer/tests/witness_class_words.js   (node: viewer/decoder.js + viewer/find_talk.js facade + nl/voice.js over the REAL HHS Office + Duplex DBs via sql.js; the facade's `run` mirrors find_ask.js runDq as in W-FIND-TALK)
//   C1 for EVERY class of the building (SQL DISTINCT ifc_class): "what is the most common <class noun>" is answered as a RANK; the head of the shown summary and the SPOKEN sentence == the rule's wording of the class the independent SQL
//      names as the top of that question's scope (strip "Ifc", split camel case, lower case — stated here, NOT read from the decoder), the spoken line is exactly "<wording>.", neither contains "Ifc"
//   C2 the rank over every discipline word the decoder ranks ("what is the most common <discipline> element"): same judgement against the SQL top class of that discipline (the storey form is a LIST in the decoder, not a rank)
//   C3 every other decoder question on the building (the box's own list + every "how many <class>" / "show <class>"): no summary and no spoken line carries "Ifc"
//   C4 the decoder's one wording: D.noun(c) == plural(D.humanClass(c)) for every class, D.humanClass(c) == the rule's wording
//   C5 the table keeps the raw class (data, not a sentence): the first cell of the rank table IS the SQL top class
//   RED CONTROL (source mutant of decoder.js: the rank headline prints the raw cell again) must make C1 / C2 FAIL, else INCONCLUSIVE; an empty population (no class judged) prints INCONCLUSIVE, never PASS
// VERDICT: §W-CLASS-WORDS checks=<n> judged=<classes>+<scopes> fail=<n> red=<k>/1 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const D0 = require(path.join(ROOT, 'viewer/decoder.js')), V = require(path.join(ROOT, 'nl/voice.js')), TC = require(path.join(ROOT, 'common/talk/talk_core.js')), FT = require(path.join(ROOT, 'viewer/find_talk.js'));
const LOG = path.join(__dirname, 'witness_class_words.log'), out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// the witness's OWN statement of the rule (not read from the decoder): "IfcFlowFitting" -> "flow fitting"
const wording = c => String(c).replace(/^Ifc/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
const plural = w => /s$/.test(w) ? w : w + 's';
const loadDecoder = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console, Math, String, Date, JSON, Object, Array, Number, RegExp, Set, Map, Promise }); return m.exports; };
const SRC = fs.readFileSync(path.join(ROOT, 'viewer/decoder.js'), 'utf8');
const MUT_FROM = "(d.dim === 'ifc_class' ? _humClass(v[0]) : v[0])";
(async () => {
  const SQL = await initSqlJs();
  const open = (rel, name) => { const db = new SQL.Database(fs.readFileSync(rel)); return { db, name, exec: (s, p) => db.exec(s, p || []) }; };
  const hhs = path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db'), hhsF = fs.existsSync(hhs) && fs.statSync(hhs).size > 4096 ? hhs : path.join(process.env.HOME, 'bim-ootb/buildings/HHS_Office_Federated_extracted.db');
  const BS = [open(hhsF, 'HHS Office'), open(path.join(ROOT, 'modeller/Duplex_extracted.db'), 'Duplex')];
  const cnt = (b, sql, p) => { const r = b.exec(sql, p); return r[0] ? r[0].values : []; };
  async function judge(D, mutLabel) {
    const R = { checks: 0, fail: 0, classes: 0, scopes: 0, others: 0, rows: [] };
    const ck = (id, ok, m) => { R.checks++; if (!ok) R.fail++; if (!mutLabel) S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); R.rows.push([id, ok]); return ok; };
    for (const b of BS) {
      const ctx = D.ctxFrom(b.exec); ctx.scope = null; ctx.usage = {};
      // the voice rig of W-FIND-TALK: the REAL facade + voice.js, Find's run mirrored (decode -> formatResult -> verdict), every spoken line recorded
      const said = []; let F;
      const run = async t => { const d = D.decode(t, ctx); if (!d || d.kind === 'none' || d.kind === 'cost' || d.kind === 'derived') return { verdict: 'INCONCLUSIVE', summary: (d && d.desc) || 'not understood' };
        const f = D.formatResult(d, b.exec, {}); return { verdict: /^No results/.test(f.summary) ? 'VACUOUS' : 'OK', summary: f.summary, plan: d, rows: f.table.vals, f }; };
      const dq = FT.dqTermsOf(D, ctx);
      F = FT.facade({ terms: () => FT.termsOf(dq, [], []), run, keyOf: () => null, showMenu() {}, clear() {}, close() {}, log: () => {} });
      const vc = V.create({ core: F, ask: t => F.ask(t), say: t => { said.push(t); return Promise.resolve(); }, log: () => {}, canSpeak: () => true, walkWhen: () => false });
      // ask a free-form question through the app's own Ask chain (decode -> formatResult) and speak its turn the way voice.js does (talk_core.sayOf)
      const ask = async q => { const ans = await run(q); const turn = ans.verdict === 'INCONCLUSIVE' ? { kind: 'refusal', q, text: ans.summary, alts: [] } : { kind: 'answer', q, verdict: ans.verdict, summary: ans.summary, text: ans.summary, sentence: TC.sentenceOf(ans.plan, { summary: ans.summary }) }; return { ans, say: TC.sayOf(turn) }; };
      const classes = cnt(b, 'SELECT ifc_class, COUNT(*) FROM elements_meta GROUP BY ifc_class ORDER BY 2 DESC').map(r => r[0]);
      // C4 the decoder's one wording
      const c4 = classes.filter(c => D.humanClass && D.humanClass(c) === wording(c) && D.noun(c) === plural(wording(c)));
      ck('C4 ' + b.name, classes.length > 0 && c4.length === classes.length, b.name + ': D.humanClass == the rule and D.noun == plural(rule) for ' + c4.length + ' of ' + classes.length + ' classes' + (c4.length < classes.length ? ' · first miss ' + JSON.stringify(classes.filter(c => !c4.includes(c))[0]) : ''));
      // C1 every class
      const bad1 = []; let j1 = 0, c5ok = true;
      for (const c of classes) {
        const w = wording(c), q = 'what is the most common ' + w; const { ans, say } = await ask(q); if (!ans.plan || ans.plan.kind !== 'rank') { bad1.push(c + ': not a rank (' + (ans.plan && ans.plan.kind) + ')'); continue; }
        // the independent oracle: "the class name contains the noun" (as W-FIND-TALK), top by count
        const top = cnt(b, "SELECT ifc_class, COUNT(*) FROM elements_meta WHERE lower(ifc_class) LIKE ? GROUP BY 1 ORDER BY 2 DESC LIMIT 1", ['%' + w.replace(/ /g, '') + '%'])[0];
        if (!top) { bad1.push(c + ': no SQL top'); continue; }
        j1++; const head = String(ans.summary).split(' — ')[0], rawCell = ans.rows && ans.rows[0] && ans.rows[0][0];
        const ok = head === wording(top[0]) && say === wording(top[0]) + '.' && !/Ifc/.test(ans.summary + '|' + say);
        if (!ok) bad1.push(c + ': shown ' + JSON.stringify(head) + ' spoken ' + JSON.stringify(say) + ' want ' + JSON.stringify(wording(top[0])));
        if (rawCell !== top[0]) c5ok = false;
      }
      R.classes += j1;
      ck('C1 ' + b.name, j1 > 0 && bad1.length === 0, b.name + ': "what is the most common <class>" for ' + j1 + ' of ' + classes.length + ' classes: shown head AND spoken line == the rule\'s wording of the SQL top class, spoken "<wording>.", no "Ifc"' + (bad1.length ? ' · ' + bad1.length + ' bad e.g. ' + JSON.stringify(bad1.slice(0, 3)) : ''));
      ck('C5 ' + b.name, j1 > 0 && c5ok, b.name + ': the rank table keeps the raw class cell (== the SQL top class) for all ' + j1 + ' answers');
      // C2 every discipline scope the decoder ranks (a discipline word -> its code: DISC_MAP; the storey form "most common element on <storey>" is a LIST in the decoder, not a rank: measured, not judged)
      const codes = cnt(b, 'SELECT DISTINCT discipline FROM elements_meta WHERE discipline IS NOT NULL').map(r => r[0]), bad2 = []; let j2 = 0, words2 = 0;
      for (const code of codes) for (const w of Object.keys(D.DISC_MAP).filter(k => D.DISC_MAP[k] === code)) {
        words2++; const { ans, say } = await ask('what is the most common ' + w + ' element'); if (!ans.plan || ans.plan.kind !== 'rank' || ans.verdict !== 'OK') continue;
        const top = cnt(b, 'SELECT ifc_class, COUNT(*) FROM elements_meta WHERE discipline = ? GROUP BY 1 ORDER BY 2 DESC LIMIT 1', [code])[0]; if (!top) continue;
        j2++; const head = String(ans.summary).split(' \u2014 ')[0], tied = cnt(b, 'SELECT COUNT(*) FROM (SELECT COUNT(*) n FROM elements_meta WHERE discipline = ? GROUP BY ifc_class) WHERE n = ?', [code, top[1]])[0][0] > 1;
        const ok = !/Ifc/.test(ans.summary + '|' + say) && (tied ? say === head + '.' : head === wording(top[0]) && say === wording(top[0]) + '.');
        if (!ok) bad2.push(w + '(' + code + '): shown ' + JSON.stringify(head) + ' spoken ' + JSON.stringify(say) + ' want ' + JSON.stringify(wording(top[0])));
      }
      R.scopes += j2;
      ck('C2 ' + b.name, j2 > 0 && bad2.length === 0, b.name + ': "what is the most common <discipline> element" for ' + j2 + ' discipline words answered as a rank (of ' + words2 + ' words, ' + codes.length + ' disciplines in the file): shown + spoken == the rule\'s wording of the SQL top class, no "Ifc"' + (bad2.length ? ' · bad ' + JSON.stringify(bad2.slice(0, 3)) : ''));
      // C6 the REAL voice chain (voice.js final -> the facade's ask -> Find's run -> speak): the line voice.js actually says for the question the film asked
      const n0 = said.length; await vc.final('what is the most common element'); await sleep(20);
      const topAll = cnt(b, 'SELECT ifc_class, COUNT(*) FROM elements_meta GROUP BY 1 ORDER BY 2 DESC LIMIT 1')[0], spoken = said[n0];
      ck('C6 ' + b.name, !!topAll && spoken === wording(topAll[0]) + '.', b.name + ': voice.js said ' + JSON.stringify(spoken) + ' for "what is the most common element" (SQL top class ' + JSON.stringify(topAll && topAll[0]) + ' -> ' + JSON.stringify(topAll && wording(topAll[0]) + '.') + ')');
      // C3 every other decoder question
      const bad3 = []; let j3 = 0;
      for (const x of dq) { const { ans, say } = await ask(x.t); if (ans.verdict === 'INCONCLUSIVE') continue; j3++; if (/Ifc/.test(ans.summary + '|' + (say || ''))) bad3.push(JSON.stringify(x.t) + ' -> ' + ans.summary + ' | ' + say); }
      R.others += j3;
      ck('C3 ' + b.name, j3 > 0 && bad3.length === 0, b.name + ': every decoder question (' + j3 + ' judged): no "Ifc" in any summary or spoken line' + (bad3.length ? ' · bad ' + JSON.stringify(bad3.slice(0, 3)) : ''));
    }
    return R;
  }
  const base = await judge(D0, null);
  // RED: the rank headline prints the raw cell again (the pre-fix decoder)
  const mutSrc = SRC.replace(MUT_FROM, 'v[0]'), applied = mutSrc !== SRC;
  const redR = applied ? await judge(loadDecoder(mutSrc), 'raw') : null, failedRed = redR ? redR.rows.filter(x => !x[1]).map(x => x[0]) : [];
  const redOk = applied && failedRed.some(id => /^C1|^C2|^C3|^C6/.test(id));
  S((redOk ? 'PASS' : 'FAIL') + ' RED rawNames (decoder.js rank headline prints the raw cell): ' + (applied ? 'checks failing: ' + failedRed.join(', ') : 'MUTANT DID NOT APPLY'));
  const judged = base.classes + base.scopes, fail = base.fail + (redOk ? 0 : 1);
  S('§W-CLASS-WORDS checks=' + base.checks + ' judged=' + base.classes + '+' + base.scopes + ' (class answers + scope answers; other questions ' + base.others + ') fail=' + base.fail + ' red=' + (redOk ? 1 : 0) + '/1 verdict=' + (judged === 0 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('§W-CLASS-WORDS ERROR ' + (e && e.stack || e)); process.exit(2); });
