#!/usr/bin/env node
// WITNESS W-CODE-DICT-WITNESS — which witness proves which file: CF_Witness / CF_WitnessProof of the Code Dictionary (scripts/gen_code_dict.js, JASAD A1).
// Spec: bim-compiler prompts/JASAD_ROADMAP.md A1 (claims W1-W4). Read the log after every run: exit code is not evidence.
// Verdict line: §CODE_DICT_WITNESS_W witnesses= proofs= proves= names= bad_path= same_as_proof_map= planted= red= verdict=PASS|FAIL|INCONCLUSIVE.
//
// ISSUE THIS PROVES OR DISPROVES: "the dictionary says a witness proves a file it does not prove". A person who asks "which witnesses must I run if I change
//   this file" must get only witnesses whose HEADER names the file (PROVES) or whose text names it in a string (NAMES, shown apart); a PROVES: written later
//   in a witness's body (code or data) and a path that does not exist must give no row.
// PROVES: scripts/gen_code_dict.js A1, scripts/gen_proof_map.js, devtools/code-facts/queries.json
// POPULATION: every PROVES row of THIS tree's dictionary (N from the code); for W2 every modeller module the proof map and the dictionary both hold.
// Independent sides: a plain text read of each witness's leading comment lines (no provesOf); the proof map (scripts/gen_proof_map.js, its own run) for the modeller;
//   hand SQL beside Query for the saved questions.
// RED CONTROLS: a planted tree whose rows are known one by one; a naive reader that greps the whole file for PROVES: is caught by the same judge; the contract's row sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const paths = require('../../witness_kit/paths.js'), { Witness } = require('../../witness_kit/contract'), gen = require('../gen_code_dict.js'), PM = require('../gen_proof_map.js');
const ROOT = paths.ootb(), lines = [], say = l => { lines.push(l); console.log(l); };
/** The leading comment lines of a file, read as plain text (the independent side of W1). */
const header = src => { const out = []; for (const l of String(src).split('\n')) { if (/^\s*(#!|\/\/|\/\*|\*|$)/.test(l)) out.push(l); else break; } return out; };
const isProvesLine = l => /^\s*(?:\/\/|\/?\*+)?\s*PROVES:/.test(l);   // a line that STARTS with PROVES: (after the comment mark): 'THIS PROVES OR DISPROVES:' in prose is not one
const namesIn = l => l.replace(/^.*?PROVES:/, '').split(/[\s,]+/).filter(Boolean);

(async () => {
  const res = await gen.buildAll({ root: ROOT }), ws = res.witnessStats || {};
  say(gen.witnessLine(res));
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cfwit-')), 'code_facts.db'); await gen.writeDb(res, out);
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(out)), one = (q, p) => db.exec(q, p || [])[0].values[0][0];
  const all = (q, p) => { const r = db.exec(q, p || [])[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };

  // W1 every PROVES row's File exists and stands on a PROVES: line of that witness's header (a plain text read)
  const src = new Map(), read = f => { if (!src.has(f)) src.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8')); return src.get(f); };
  const rows = all("SELECT WitnessFile, File, Rules, Strength, CF_Witness_ID FROM CF_WitnessProof WHERE Strength = 'PROVES'").map(r => {
    const h = header(read(r.WitnessFile)).filter(isProvesLine);
    return { witness: r.WitnessFile, file: r.File, rules: r.Rules || '', exists: fs.existsSync(path.join(ROOT, r.File)), inHeader: h.some(l => namesIn(l).includes(r.File)), hasWitnessRow: r.CF_Witness_ID != null }; });
  for (const r of rows.filter(x => !x.exists || !x.inHeader).slice(0, 6)) say(`  miss ${r.witness} -> ${r.file} exists=${r.exists} in_header=${r.inHeader}`);
  const Row = { type: 'object', required: ['witness', 'file', 'exists', 'inHeader'], properties: { witness: { type: 'string', pattern: 'witness' }, file: { type: 'string', minLength: 3 } } };
  const w = Witness('CODE_DICT_WITNESS')
    .population(() => rows).schema(Row)
    .invariant('W1 the proven file exists', rs => rs.every(r => r.exists))
    .invariant('W1 the proven file stands on a PROVES: line of the witness\'s header (plain text read)', rs => rs.every(r => r.inHeader))
    .invariant('every proof row has its CF_Witness row', rs => rs.every(r => r.hasWitnessRow))
    .redControl(rs => { rs[0].inHeader = false; return rs; }).run(say);
  // the other way round: every header PROVES: line of a witness file that names an existing file is a row (nothing dropped)
  const pmIdx = PM.provesIndex(ROOT), want = new Set(), have = new Set(rows.map(r => r.witness + '|' + r.file));
  for (const t of pmIdx.tests) for (const l of header(read(t)).filter(isProvesLine)) for (const part of l.replace(/^.*?PROVES:/, '').replace(/\*\/\s*$/, '').split(',')) { const f = part.trim().split(/\s+/)[0]; if (f && fs.existsSync(path.join(ROOT, f))) want.add(t + '|' + f); }
  const dropped = [...want].filter(k => !have.has(k)), w1b = dropped.length === 0 && want.size > 0;
  say(`  ${w1b ? 'PASS' : 'FAIL'} W1 nothing dropped: ${want.size} header (witness, file) pairs read as plain text, ${have.size} PROVES rows, ${dropped.length} missing${dropped.length ? ' e.g. ' + dropped.slice(0, 3).join(' ; ') : ''}`);
  // counts of the log line = the tables
  const nW = one('SELECT COUNT(*) FROM CF_Witness'), nP = one('SELECT COUNT(*) FROM CF_WitnessProof'), nPr = one("SELECT COUNT(*) FROM CF_WitnessProof WHERE Strength='PROVES'"), nNa = one("SELECT COUNT(*) FROM CF_WitnessProof WHERE Strength='NAMES'");
  const counts = nW === ws.witnesses && nP === ws.proofs && nPr === ws.proves && nNa === ws.names && nP === nPr + nNa;
  say(`  ${counts ? 'PASS' : 'FAIL'} counts: CF_Witness ${nW} = ${ws.witnesses} · CF_WitnessProof ${nP} = ${ws.proofs} (PROVES ${nPr}, NAMES ${nNa})`);

  // W2 the modeller: the dictionary's rows = the proof map's own run
  const pm = PM.build(ROOT, 'modeller', { runs: false }), inDict = new Set(all("SELECT Name FROM CF_Module WHERE App='modeller'").map(r => r.Name));
  let compared = 0, differ = 0; const diffs = [];
  for (const r of pm.rows) { if (!inDict.has(r.module)) continue; compared++;
    const lines = new Map(); for (const x of r.proven) lines.set(x.witness, (lines.get(x.witness) || []).concat(x.rules.join(' ')));   // the map holds one entry per PROVES line, the dictionary one row per witness with the words of each
    const a = [...lines].map(([w, l]) => w + '|PROVES|' + l.join('; ')).concat(r.named.map(x => x.witness + '|NAMES|')).sort();
    const b = all('SELECT WitnessFile, Strength, Rules FROM CF_WitnessProof WHERE File=?', [r.module]).map(x => x.WitnessFile + '|' + x.Strength + '|' + (x.Rules || '')).sort();
    if (JSON.stringify(a) !== JSON.stringify(b)) { differ++; diffs.push(r.module + ' map=' + a.length + ' dict=' + b.length); } }
  const w2 = compared > 50 && differ === 0; say(`  ${w2 ? 'PASS' : 'FAIL'} W2 modeller: ${compared} of ${pm.rows.length} proof-map modules compared, ${differ} differ${diffs.length ? ': ' + diffs.slice(0, 4).join(' ; ') : ''} (the proof map: ${'proven=' + pm.summary.proven + ' named_only=' + pm.summary.named_only})`);

  // the saved questions asked the way a person asks = hand SQL
  const Query = require(path.join(ROOT, 'devtools', 'code-facts', 'query.js')).on(db), S = require(path.join(ROOT, 'devtools', 'code-facts', 'saved.js'));
  const ask = (name, args) => { const q = S.list().find(x => x.name === name); return q ? S.run(S.expand(q, args), Query) : null; };
  const pick = all("SELECT File, COUNT(*) n FROM CF_WitnessProof GROUP BY File HAVING SUM(Strength='PROVES') > 0 AND SUM(Strength='NAMES') > 0 ORDER BY n DESC, File LIMIT 1")[0];
  const po = pick ? ask('proofs-of', [pick.File]) : null, handPo = pick ? one('SELECT COUNT(*) FROM CF_WitnessProof WHERE File=?', [pick.File]) : -1;
  const firstNames = po ? po.findIndex(r => r.Strength === 'NAMES') : -1, provesFirst = !!po && firstNames > 0 && po.slice(firstNames).every(r => r.Strength === 'NAMES');
  const wp = rows[0] ? ask('proves', [rows[0].witness]) : null, handWp = rows[0] ? one('SELECT COUNT(*) FROM CF_WitnessProof WHERE WitnessFile=?', [rows[0].witness]) : -1;
  const gd = ask('proofs-of', ['viewer/grid_overlay.js']), handGd = one("SELECT COUNT(*) FROM CF_WitnessProof WHERE File='viewer/grid_overlay.js'");
  const sq = !!po && po.length === handPo && provesFirst && !!wp && wp.length === handWp && handWp > 0 && Array.isArray(gd) && gd.length === handGd;
  say(`  ${sq ? 'PASS' : 'FAIL'} saved questions: @proofs-of ${pick ? pick.File : '-'} gives ${po ? po.length : '-'} rows (hand SQL ${handPo}), PROVES first=${provesFirst} · @proves ${rows[0] ? rows[0].witness : '-'} gives ${wp ? wp.length : '-'} (hand SQL ${handWp}) · @proofs-of viewer/grid_overlay.js answers ${gd ? gd.length : '-'} rows (hand SQL ${handGd})`);
  db.close();

  // W3 / W4 planted tree: rows known one by one
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfwit-plant-')); fs.mkdirSync(path.join(tmp, 'viewer', 'tests'), { recursive: true });
  for (const f of ['a', 'b', 'c']) fs.writeFileSync(path.join(tmp, 'viewer', f + '.js'), 'function ' + f + 'Fn() { return 1; }\n');
  fs.writeFileSync(path.join(tmp, 'viewer', 'tests', 'witness_p.js'), '#!/usr/bin/env node\n// WITNESS planted\n// PROVES: viewer/a.js R1, viewer/b.js\n\'use strict\';\nconst x = 1;\n// PROVES: viewer/c.js\n');
  fs.writeFileSync(path.join(tmp, 'viewer', 'tests', 'witness_bad.js'), '// PROVES: viewer/nope.js\n\'use strict\';\n');
  const pl = await gen.buildAll({ root: tmp, apps: ['viewer'], refs: [] }), plProves = (pl.proofs || []).filter(x => x.strength === 'PROVES').map(x => [path.basename(x.witness), x.file, x.rules]).sort();
  const EXPECT = [['witness_p.js', 'viewer/a.js', 'R1'], ['witness_p.js', 'viewer/b.js', '']];
  const judge = got => JSON.stringify(got) === JSON.stringify(EXPECT);
  const checks = [
    ['`// PROVES: viewer/a.js R1, viewer/b.js` gives two rows, the first with its rule', judge(plProves)],
    ['a PROVES: in the BODY gives no row', !plProves.some(r => r[1] === 'viewer/c.js')],
    ['W4 a path that does not exist is counted bad_path, not a row', pl.witnessStats.bad_path === 1 && !(pl.proofs || []).some(x => x.file === 'viewer/nope.js')],
    ['both planted witnesses have their CF_Witness row, ProvesLines 2 and 1', (pl.witnesses || []).some(x => /witness_p\.js$/.test(x.file) && x.provesLines === 2) && (pl.witnesses || []).some(x => /witness_bad\.js$/.test(x.file) && x.provesLines === 1)],
  ];
  let pOk = 0; for (const [label, ok] of checks) { say((ok ? '  PASS ' : '  FAIL ') + 'planted: ' + label); if (ok) pOk++; }
  if (!checks[0][1]) say('    got ' + JSON.stringify(plProves));
  // red: a naive reader (PROVES: anywhere in the file) is caught by the same judge
  const naive = []; for (const f of ['witness_p.js', 'witness_bad.js']) { const t = fs.readFileSync(path.join(tmp, 'viewer', 'tests', f), 'utf8');
    for (const m of t.matchAll(/PROVES:\s*([^\n]+)/g)) for (const part of m[1].split(',')) { const x = part.trim().split(/\s+/); if (fs.existsSync(path.join(tmp, x[0]))) naive.push([f, x[0], x.slice(1).join(' ')]); } }
  const redNaive = !judge(naive.sort()) ? 1 : 0;
  say(`  ${redNaive ? 'PASS' : 'FAIL'} red: a reader that greps the whole file gives ${naive.length} rows (${naive.map(r => r[1]).join(', ')}) and the judge refuses it`);
  const red = (w.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0) + redNaive;

  const vacuous = !rows.length || !ws.witnesses;
  const verdict = vacuous ? 'INCONCLUSIVE' : (w.fail === 0 && w1b && counts && w2 && sq && pOk === checks.length && red === 2) ? 'PASS' : 'FAIL';
  say(`§CODE_DICT_WITNESS_W witnesses=${ws.witnesses} proofs=${ws.proofs} proves=${ws.proves} names=${ws.names} bad_path=${ws.bad_path} same_as_proof_map=${w2 ? 'Y' : 'N'}(${compared - differ}/${compared}) planted=${pOk}/${checks.length} red=${red}/2 verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
