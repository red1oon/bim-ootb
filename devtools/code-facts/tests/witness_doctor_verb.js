#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-DOCTOR-VERB (bim-compiler prompts/SQL_DOCTOR.md §D10.10 S3, claims V4 V5 V6 V1b V7 V8). READ THE LOG: every verdict is a §DOCV line; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: "the code-facts doctor verb answers differently from the doctor library, writes the developer's database, reports a refusal as clean, or sends the editor to
//   a line that does not hold the rule". INDEPENDENT SIDE: the library sql/doctor/checks.js run directly on the SAME bytes through node's own sql.js copy (never doctor_run.js).
// INCONCLUSIVE (never PASS) when: the seed is a stub, or the legacy tree is absent (V1b only: said, the rest still judged).
// Command: node devtools/code-facts/tests/witness_doctor_verb.js 2>&1 | tee /tmp/doctor_logs/verb.log        (~2 min: the doctor reads 21,844 rows twice)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..', '..'), CF = path.join(ROOT, 'devtools', 'code-facts', 'code-facts.js'), SERVER = path.join(ROOT, 'devtools', 'mcp', 'code-facts', 'server.js');
const LIBF = path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'lib', 'doctor_run.js'), SEED = path.join(ROOT, 'erp', 'ad_seed.db');
const LEGACY = process.env.LEGACY_ROOT || path.join(os.homedir(), 'idempiere-dev-setup', 'idempiere'), HAVE_LEGACY = fs.existsSync(path.join(LEGACY, 'org.adempiere.base'));
const say = s => process.stdout.write(s + '\n');
function IXF0() { return path.join(ROOT, 'devtools', 'hover', 'erp_index.json'); }
let judged = 0, failed = 0, incon = 0;
const ok = (key, rule, cond, info) => { judged++; if (!cond) failed++; say('  §DOCV-CHECK key=' + key + ' ' + (cond ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (cond ? '' : ' got=' + JSON.stringify(info).slice(0, 400))); };
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const cf = (args, extra) => cp.spawnSync(process.execPath, [CF, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 27, ...(extra || {}) });
async function sqljs() { const init = require(path.join(ROOT, 'erp', 'sqljs', 'sql-wasm.js')); return init({ wasmBinary: fs.readFileSync(path.join(ROOT, 'erp', 'sqljs', 'sql-wasm.wasm')) }); }
function mapOf(lines) { const m = {}; lines.forEach(l => { const x = /^\[([A-Z-]+)\] (CLEAN|FOUND|INCONCLUSIVE|CRASHED) judged=(\d+) found=(\d+)/.exec(l); if (x) m[x[1]] = x[2] + ':' + x[3] + ':' + x[4]; }); return m; }

(async () => {
  if (!fs.existsSync(SEED) || fs.statSync(SEED).size < 1e6) { say('§DOCV verdict=INCONCLUSIVE judged=0 why=no usable seed at ' + SEED); process.exit(2); }
  const SQL = await sqljs(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'docv-'));
  // ── V4: the verb == the library on the same bytes ──
  const bytes = fs.readFileSync(SEED), db = new SQL.Database(new Uint8Array(bytes));
  const q = (s, p) => { const st = db.prepare(s), rows = []; try { st.bind(p || []); while (st.step()) rows.push(st.getAsObject()); } finally { st.free(); } return rows; };
  const C = require(path.join(ROOT, 'sql', 'doctor', 'checks.js')), lib = C.run({ query: q, __dict: null }, { asOf: '2026-12-03', stuckDays: 30 }), want = {};
  lib.ran.forEach(r => { want[r.id] = r.verdict + ':' + r.judged + ':' + r.found; });
  const h0 = sha(SEED), m0 = fs.statSync(SEED).mtimeMs;
  const r1 = cf(['doctor', SEED, '--as-of', '2026-12-03', '--legacy-root', LEGACY, '--limit', '3']), lines = r1.stdout.split('\n');
  const got = mapOf(lines.map(l => l.trim() ? l : l));
  say('§DOCV-RUN exit=' + r1.status + ' lines=' + lines.length + ' checks_lib=' + Object.keys(want).length + ' checks_verb=' + Object.keys(got).length + ' summary=' + (lines.find(l => l.indexOf('§DOCTOR_VERB_SUMMARY') === 0) || 'NONE').slice(0, 160));
  ok('V4-same-answer', 'per check, verdict:judged:found of the verb equal the library run on the same bytes (X of N = ' + Object.keys(want).length + ')', r1.status === 0 && JSON.stringify(got) === JSON.stringify(want) && Object.keys(want).length > 0, { got, want });
  const libFinds = lib.ran.reduce((n, r) => n + r.found, 0), vSum = /findings=(\d+)/.exec(lines.find(l => l.indexOf('§DOCTOR_VERB_SUMMARY') === 0) || '');
  ok('V4-total', 'the summary line\'s finding count equals the library\'s (' + libFinds + ')', !!vSum && Number(vSum[1]) === libFinds, { verb: vSum && vSum[1], lib: libFinds });
  // ── V5: no write ──
  ok('V5-no-write', 'the database file hashes the same and keeps its modification time after the verb ran', sha(SEED) === h0 && fs.statSync(SEED).mtimeMs === m0, { h0, now: sha(SEED) });
  // ── V1b: every vscode link lands on the cited symbol ──
  const rules = lines.map(l => /^  rule: (\S+?):(\d+) (.+?)  (vscode:\/\/file(\/\S+):(\d+))$/.exec(l)).filter(Boolean);
  if (!HAVE_LEGACY) { incon++; say('§DOCV-V1b INCONCLUSIVE why=legacy tree absent (' + LEGACY + '): no line was judged'); }
  else {
    let good = 0; const bad = [];
    rules.forEach(m => { const f = m[5].replace(/:\d+$/, ''), n = Number(m[6]), ls = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n') : []; const hit = ls.length >= n && ls[n - 1].indexOf(m[3]) >= 0 && Number(m[2]) === n; if (hit) good++; else bad.push(m[1] + ':' + m[2]); });
    ok('V1b-link-lands-on-symbol', 'every vscode:// link names an existing file and a line whose text holds the cited symbol (' + good + ' of ' + rules.length + ')', rules.length > 0 && good === rules.length, bad);
  }
  // ── V2: J2, a finding names the ERP code that owns its table (the hover lane's relation is the oracle) ──
  const gx = cp.spawnSync(process.execPath, [path.join(ROOT, 'devtools', 'hover', 'gen_erp_index.js'), '--root', ROOT], { encoding: 'utf8' });
  const IXF = path.join(ROOT, 'devtools', 'hover', 'erp_index.json');
  if (gx.status !== 0 || !fs.existsSync(IXF)) { incon++; say('§DOCV-V2 INCONCLUSIVE why=erp_index.json could not be produced: ' + (gx.stderr || gx.stdout).slice(0, 120)); }
  else {
    const IX = JSON.parse(fs.readFileSync(IXF, 'utf8')), HOV = require(path.join(ROOT, 'devtools', 'hover', 'erp_hover.js')), KINDS = ['model', 'docaction', 'validator'];
    const oracle = (t) => KINDS.reduce((a, k) => a.concat(HOV.sitesOf(IX, k, (e) => e.key === String(t).toLowerCase())), []);   // sitesOf returns 'file:line' strings
    const vr = cf(['doctor', SEED, '--as-of', '2026-12-03', '--legacy-root', LEGACY, '--limit', '3']).stdout.split('\n');   // run again AFTER the index exists
    const byCheck = {}; let cur = null;
    vr.forEach((l) => { const m = /^\[([A-Z-]+)\] (FOUND|CLEAN|INCONCLUSIVE|CRASHED)/.exec(l); if (m) { cur = m[1]; byCheck[cur] = {}; return; }
      const c = /^  code: (\S+?): (.*)$/.exec(l); if (c && cur) { const t = c[1]; (byCheck[cur][t] = byCheck[cur][t] || { sites: [], more: 0, none: false, summary: null });
        const x = /^(model|docaction|validator|column-callout) .* (\S+:\d+)  vscode:\/\/file(\/\S+):(\d+)$/.exec(c[2]);
        if (x) byCheck[cur][t].sites.push({ at: x[2], url: x[3] + ':' + x[4] }); else if (/none registered in the ERP index/.test(c[2])) byCheck[cur][t].none = true; else { const mm = /^\((\d+) registrations, the first 6 shown; (\d+) more\)/.exec(c[2]); if (mm) byCheck[cur][t].summary = { total: Number(mm[1]), more: Number(mm[2]) }; } } });
    let tabsN = 0, tabsOk = 0, urlOk = 0, urlN = 0; const badT = [], badU = []; let noneN = 0, noneOk = 0;
    Object.keys(byCheck).forEach((id) => Object.keys(byCheck[id]).forEach((t) => { const v = byCheck[id][t], want = oracle(t); tabsN++;
      const shown = v.sites.map((x) => x.at), total = v.summary ? v.summary.total : shown.length;
      const ok = v.none ? want.length === 0 : (shown.every((a) => want.indexOf(a) >= 0) && total === want.length && shown.length === Math.min(6, want.length)); if (v.none) noneN++; if (v.none && want.length === 0) noneOk++;
      if (ok) tabsOk++; else if (badT.length < 3) badT.push(id + ':' + t + ' shown=' + shown.length + ' want=' + want.length);
      v.sites.forEach((x) => { urlN++; const f = x.url.replace(/:\d+$/, ''), n = Number(x.url.split(':').pop()); if (fs.existsSync(f) && fs.readFileSync(f, 'utf8').split('\n').length >= n && n > 0) urlOk++; else if (badU.length < 3) badU.push(x.url); }); }));
    say('§DOCV-V2 checks_with_code_lines=' + Object.keys(byCheck).filter((id) => Object.keys(byCheck[id]).length).length + ' (check,table) pairs=' + tabsN + ' none_registered=' + noneN);
    ok('V2a-code-lines-equal-the-hover-relation', 'for every (check, table) pair the verb names (X of N = ' + tabsOk + ' of ' + tabsN + '), the registrations shown are in, and counted against, the hover lane\'s own sitesOf for that table (capped at 6, the rest counted)', tabsN > 0 && tabsOk === tabsN, badT);
    ok('V2b-links-land', 'every vscode:// code link names an existing file with that line (' + urlOk + ' of ' + urlN + ')', urlN > 0 && urlOk === urlN, badU);
    ok('V2c-none-and-missing-index-said', 'a table with no registration prints `none registered` (' + noneOk + ' of ' + noneN + ' agree with the oracle, and at least one occurs); with no index the verb prints its own line and no file', noneN > 0 && noneOk === noneN && await (async () => { const t = fs.mkdtempSync(path.join(os.tmpdir(), 'docv-noix-')); fs.mkdirSync(path.join(t, 'erp')); fs.symlinkSync(path.join(ROOT, 'sql'), path.join(t, 'sql')); fs.symlinkSync(path.join(ROOT, 'erp', 'sqljs'), path.join(t, 'erp', 'sqljs')); const R = await require(LIBF).run(t, { db: SEED, as_of: '2026-12-03', check: 'DOC-STATUS-PROCESSED', legacy_root: LEGACY, limit: 1 }); fs.rmSync(t, { recursive: true, force: true }); return /code: erp index not found/.test(R.text) && !/code: c_invoice: (model|validator)/.test(R.text); })(), {});
  }
  // ── V6: refusals say INCONCLUSIVE / ERROR with the reason and list no finding ──
  const nodb = path.join(tmp, 'missing.db'), txt = path.join(tmp, 'plain.db'), bare = path.join(tmp, 'bare.db');
  fs.writeFileSync(txt, 'this is not a database\n'); const b = new SQL.Database(); b.run('CREATE TABLE t(x)'); fs.writeFileSync(bare, Buffer.from(b.export()));
  const refuse = (key, rule, args, re) => { const r = cf(args), o = r.stdout + r.stderr; ok(key, rule, re.test(o) && !/FOUND judged|CLEAN judged/.test(o), o.slice(0, 200)); };
  refuse('V6-missing', 'a missing file says INCONCLUSIVE and names the file', ['doctor', nodb], /INCONCLUSIVE: no such database file/);
  refuse('V6-not-sqlite', 'a file that is not SQLite says INCONCLUSIVE', ['doctor', txt], /INCONCLUSIVE: not a SQLite database/);
  refuse('V6-no-dictionary', 'a database without the dictionary says INCONCLUSIVE and why', ['doctor', bare], /INCONCLUSIVE: the database has no dictionary/);
  refuse('V6-unknown-check', 'an unknown --check id is an error naming it, no check runs', ['doctor', SEED, '--check', 'NOT-A-CHECK'], /ERROR: unknown check id: NOT-A-CHECK/);
  const r2 = cf(['doctor', SEED, '--check', 'DOC-STUCK']), skipped = /\[DOC-STUCK\] SKIPPED: no as-of date/.test(r2.stdout);
  ok('V6-no-clock', 'without --as-of DOC-STUCK is SKIPPED with its reason (the tool never reads the clock)', skipped && !/\[DOC-STUCK\] (FOUND|CLEAN)/.test(r2.stdout), r2.stdout.slice(0, 200));
  // ── V8: visible to the other front ends, and no network ──
  const help = cf(['help']).stdout, src = fs.readFileSync(LIBF, 'utf8');
  const lst = await new Promise(res => { const ch = cp.spawn(process.execPath, [SERVER], { cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore'] }); let buf = ''; ch.stdout.on('data', d => { buf += d; }); ch.on('close', () => res(buf)); ch.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) + '\n'); ch.stdin.end(); });
  ok('V8-visible', 'the verb is in `code-facts help` and the tool in the server\'s tools/list', /^  doctor /m.test(help) && /"name":"doctor_findings"/.test(lst), { help: /^  doctor /m.test(help), list: /doctor_findings/.test(lst) });
  ok('V8-no-network', 'doctor_run.js requires no network module', !/require\(['"](https?|net|dns|tls|dgram|http2)['"]\)/.test(src), {});
  // ── V7 mutants: a mirror of the lib with ONE rewrite; the same judges must catch it ──
  const MUT = [
    { id: 'M1-link-line-off-by-one', from: "':' + x.line;", to: "':' + (x.line + 1);", judge: 'V1b' },
    { id: 'M2-first-check-dropped', from: 'R.ran.forEach(r => {', to: 'R.ran.slice(1).forEach(r => {', judge: 'V4' },
    { id: 'M3-writes-the-file', from: 'const bytes = fs.readFileSync(dbFile);', to: 'const bytes = fs.readFileSync(dbFile); fs.writeFileSync(dbFile, bytes);', judge: 'V5' },
    { id: 'M4-dictionary-check-removed', from: 'try { q("SELECT 1 FROM ad_table LIMIT 1"); q("SELECT 1 FROM ad_column LIMIT 1"); }', to: 'try { }', judge: 'V6' },
  ];
  // V2d: a mutant of check_links.js (ownerSites matching a key PREFIX): the same V2a judge must see it; an unmutated copy must NOT be seen
  if (fs.existsSync(IXF0())) {
    const mk = (mut) => { const t = fs.mkdtempSync(path.join(os.tmpdir(), 'docv-j2-')); fs.cpSync(path.join(ROOT, 'sql'), path.join(t, 'sql'), { recursive: true }); fs.mkdirSync(path.join(t, 'erp')); fs.symlinkSync(path.join(ROOT, 'erp', 'sqljs'), path.join(t, 'erp', 'sqljs')); fs.mkdirSync(path.join(t, 'devtools', 'hover'), { recursive: true }); fs.copyFileSync(IXF0(), path.join(t, 'devtools', 'hover', 'erp_index.json'));
      const f = path.join(t, 'sql', 'doctor', 'check_links.js'), src = fs.readFileSync(f, 'utf8'); if (mut) { if (src.split("&& e.key === t) out.push").length !== 2) return null; fs.writeFileSync(f, src.replace("&& e.key === t) out.push", "&& e.key.indexOf(t) === 0) out.push")); } return t; };
    const j2 = async (t) => { const R = await require(LIBF).run(t, { db: SEED, as_of: '2026-12-03', check: 'DOC-STATUS-PROCESSED,POSTED-VS-FACT', legacy_root: LEGACY, limit: 1 }); const IX = JSON.parse(fs.readFileSync(IXF0(), 'utf8')), HOV = require(path.join(ROOT, 'devtools', 'hover', 'erp_hover.js'));
      const want = {}; let cc = null; R.text.split('\n').forEach((l) => { const h = /^\[([A-Z-]+)\] (FOUND|CLEAN|INCONCLUSIVE)/.exec(l); if (h) cc = h[1]; const c = /^  code: (\S+?): (model|docaction|validator) /.exec(l); if (c) { const k = cc + '|' + c[1]; want[k] = (want[k] || 0) + 1; } });
      return Object.keys(want).some((k) => want[k] !== Math.min(6, ['model', 'docaction', 'validator'].reduce((a, kd) => a + HOV.sitesOf(IX, kd, (e) => e.key === k.split('|')[1]).length, 0))); };
    const tc = mk(false), tm = mk(true); const ctl = await j2(tc), mut = tm ? await j2(tm) : null; [tc, tm].forEach((t) => t && fs.rmSync(t, { recursive: true, force: true }));
    ok('V7-M5-j2-control', 'the unmutated copy is not caught by V2a (so a catch means something)', ctl === false, { ctl });
    ok('V7-M5-j2-prefix-key', 'ownerSites matching a table-name PREFIX (c_invoice also takes c_invoiceline ...) is killed by V2a', mut === true, { mut });
  }
  let killed = 0, crashed = 0;
  // evalMut(m, control): runs the mirror (rewritten, or identical for the CONTROL) and returns { thrown, caught, out }; the same judge decides both
  function evalMut(m, control) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'docv-mut-')), s = fs.readFileSync(LIBF, 'utf8'), mf = path.join(t, 'doctor_run.js'); fs.writeFileSync(mf, control ? s : s.replace(m.from, m.to));
    const script = `const M=require(${JSON.stringify(mf)});(async()=>{const r=await M.run(${JSON.stringify(ROOT)},{db:process.argv[1],as_of:'2026-12-03',legacy_root:${JSON.stringify(LEGACY)},limit:3});process.stdout.write(r.text)})().catch(e=>{process.stderr.write('THREW '+e.message);process.exit(3)})`;
    const target = m.judge === 'V6' ? bare : path.join(tmp, 'mut_' + m.id + (control ? '_c' : '') + '.db'); if (m.judge !== 'V6') fs.copyFileSync(SEED, target);
    const hb = sha(target), mb = fs.statSync(target).mtimeMs, r = cp.spawnSync(process.execPath, ['-e', script, target], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 27 });
    const thrown = r.status === 3 || /THREW/.test(r.stderr), out = r.stdout; let caught = false;
    if (m.judge === 'V1b') { const rs = out.split('\n').map(l => /^  rule: (\S+?):(\d+) (.+?)  (vscode:\/\/file(\/\S+):(\d+))$/.exec(l)).filter(Boolean); caught = HAVE_LEGACY && rs.length > 0 && rs.some(x => { const f = x[5].replace(/:\d+$/, ''), nn = Number(x[6]); const ls = fs.readFileSync(f, 'utf8').split('\n'); return ls[nn - 1].indexOf(x[3]) < 0 || Number(x[2]) !== nn; }); }
    else if (m.judge === 'V4') { const g = mapOf(out.split('\n')); caught = Object.keys(g).length > 0 && JSON.stringify(g) !== JSON.stringify(want); }   // an empty answer is not a kill: it must answer, differently
    else if (m.judge === 'V5') caught = sha(target) !== hb || fs.statSync(target).mtimeMs !== mb;
    else if (m.judge === 'V6') caught = out.length > 0 && !/INCONCLUSIVE: the database has no dictionary/.test(out) && !/INCONCLUSIVE: no such database/.test(out);
    return { thrown, caught, out };
  }
  for (const m of MUT) {
    const n = fs.readFileSync(LIBF, 'utf8').split(m.from).length - 1;
    if (n !== 1) { ok('V7-' + m.id, 'the rewrite matches exactly once', false, { matches: n }); continue; }
    const c = evalMut(m, true);   // CONTROL: the unmutated mirror must NOT be caught, or the judge/harness cannot tell a mutant from the original
    ok('V7-' + m.id + '-control', 'the unmutated mirror is not caught by ' + m.judge + ' (so a catch below means something)', !c.thrown && !c.caught, { out: c.out.slice(0, 120) });
    const r = evalMut(m, false);
    if (r.thrown) { crashed++; ok('V7-' + m.id, 'killed by ' + m.judge + ' (a throw is CRASHED, not killed)', false, { crashed: true }); }
    else { if (r.caught) killed++; ok('V7-' + m.id, 'killed by ' + m.judge, r.caught, { out: r.out.slice(0, 160) }); }
  }
  say('§DOCV-MUTANTS killed=' + killed + ' of ' + MUT.length + ' crashed=' + crashed);
  fs.rmSync(tmp, { recursive: true, force: true });
  const verdict = !judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : (incon ? 'PASS-WITH-INCONCLUSIVE' : 'PASS');
  say('§DOCV verdict=' + verdict + ' judged=' + judged + ' failed=' + failed + ' inconclusive=' + incon);
  process.exit(failed ? 1 : 0);
})().catch(e => { say('§DOCV-CRASH ' + (e && e.stack || e)); process.exit(1); });
