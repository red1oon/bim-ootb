#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-EINV-PERLU (bim-compiler prompts/EINVOICE_MY.md §12.9 SPEC, §16 BUILD NOTES). READ THE LOG: every verdict is a §EINV-PERLU-<case> line; the exit code is not the evidence.
//   INCONCLUSIVE when nothing judged.
// THE ISSUE it proves or disproves: "Perlu ke saya?" tells a trader what LHDN's own text says for every combination of the four answers - exempt below RM3,000,000 (not "up to"), the related-company
//   exception, each phase's date, the relaxation to 31 Dec 2027 only up to RM5m, the new-business rules - and says GAP where the text is silent; every rule text cites a section that exists in LHDN's
//   guidelines; the page shows it in Bahasa Malaysia first, talks to no other host, and loads nothing of the ERP engine or the PDF editor. P1..P5 = §16.3's claims.
// THE ORACLE below is written from §16.0's sentences (G = IRBM e-Invoice Guideline v4.8, S = e-Invoice Specific Guideline v4.7), row by row, independently of perlu.mjs.
// LHDN's PDFs on disk, not committed: ~/Projects/einvoice/ (EINV_LHDN_DIR=); absent -> P4's section arm INCONCLUSIVE. Needs `pdftotext` for that arm.
// Command: node einvois/tests/witness_einv_perlu.js        (EINV_MUTANTS=1 adds the mutant sweep)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), url = require('url'), crypto = require('crypto'), http = require('http');
const ROOT = path.join(__dirname, '..', '..'), MIRROR = process.env.EINV_MIRROR || '', MUTANT = process.env.EINV_MUTANT || '', W = MIRROR || ROOT;
const LHDN = process.env.EINV_LHDN_DIR || path.join(os.homedir(), 'Projects/einvoice');
const PDFS = { G: { file: 'IRBM-e-Invoice-Guideline.pdf', sha: 'af55b6a71e0a81af3813e7495761b6dbd156feb636b451cb66288ad08f8153bc' }, S: { file: 'irbm-e-invoice-specific-guideline.pdf', sha: '98b21c6077c691c78da9e84dffa58c036b17fe4ff9411a1c441d14c90fd1278d' } };
const say = (s) => console.log(s), CASES = {}, ALL = { judged: 0, failed: 0 }, J = JSON.stringify;
function check(cs, key, rule, ok, info) { const c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §EINV-PERLU-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 700))); }
function inconclusive(cs, why) { CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; CASES[cs].inc = 1; say('  §EINV-PERLU-CHECK case=' + cs + ' INCONCLUSIVE why="' + why + '"'); }
function verdict(cs) { const c = CASES[cs] || { judged: 0, failed: 0 }, v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS'; say('§EINV-PERLU-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, rule, fn) { try { await fn(); } catch (e) { check(cs, 'threw', rule, false, String(e && (e.stack || e.message)).slice(0, 500)); } }

// THE ORACLE: [started|band|related] -> [outcome, date, relaxedUntil, gaps, dateRule], with the sentence it rests on
const RX = '2027-12-31';
const ORACLE = {
  // G §1.6.1(e) "Taxpayers with an annual turnover or revenue of less than RM3,000,000" - exempt; gap A: v4.8 does not say which year's turnover
  'pre2023|lt3m|N': ['TIDAK_WAJIB', null, null, ['A'], null],
  // G §1.6.10 the exemption does not apply with a related company >= RM3m -> Table 1.1 row 4 "up to RM5 million" 1 January 2026; Table 16.1 row 4(i) until 31 December 2027
  'pre2023|lt3m|Y': ['WAJIB_RELAKSASI', '2026-01-01', RX, [], null],
  'pre2023|3to5m|N': ['WAJIB_RELAKSASI', '2026-01-01', RX, [], null], 'pre2023|3to5m|Y': ['WAJIB_RELAKSASI', '2026-01-01', RX, [], null],
  // Table 1.1 rows 3, 2, 1; Table 16.1 rows 1-3 ended
  'pre2023|5to25m|N': ['WAJIB', '2025-07-01', null, [], null], 'pre2023|5to25m|Y': ['WAJIB', '2025-07-01', null, [], null],
  'pre2023|25to100m|N': ['WAJIB', '2025-01-01', null, [], null], 'pre2023|25to100m|Y': ['WAJIB', '2025-01-01', null, [], null],
  'pre2023|gt100m|N': ['WAJIB', '2024-08-01', null, [], null], 'pre2023|gt100m|Y': ['WAJIB', '2024-08-01', null, [], null],
  // G §1.5 "new businesses ... from the year 2023 to 2025 with an annual turnover or revenue of at least RM3,000,000, the e-Invoice implementation date is 1 July 2026"; below: exempt (§1.6.1(e)), gap B
  'y2023to2025|lt3m|N': ['TIDAK_WAJIB', null, null, ['B'], null],
  'y2023to2025|lt3m|Y': ['BARU', null, null, ['C'], null],   // §1.6.10 removes the exemption; §1.5's date is written for "at least RM3,000,000": gap C
  'y2023to2025|3to5m|N': ['BARU', '2026-07-01', RX, [], null], 'y2023to2025|3to5m|Y': ['BARU', '2026-07-01', RX, [], null],   // Table 16.1 row 4(ii) the 1 July 2026 date
  'y2023to2025|5to25m|N': ['BARU', '2026-07-01', null, [], null], 'y2023to2025|5to25m|Y': ['BARU', '2026-07-01', null, [], null],   // row 4 is "up to RM5 million" only
  'y2023to2025|25to100m|N': ['BARU', '2026-07-01', null, [], null], 'y2023to2025|25to100m|Y': ['BARU', '2026-07-01', null, [], null],
  'y2023to2025|gt100m|N': ['BARU', '2026-07-01', null, [], null], 'y2023to2025|gt100m|Y': ['BARU', '2026-07-01', null, [], null],
  // G §1.5 "from year 2026 onwards ... 1 July 2026 or upon the operation commencement date. However, if the first year's turnover ... is expected to be less than RM3,000,000 ... 1 January in the second year ..."
  'y2026on|lt3m|N': ['TIDAK_WAJIB', null, null, [], 'belowFirstYear'],
  'y2026on|lt3m|Y': ['BARU', null, null, ['C'], 'belowFirstYear'],
  'y2026on|3to5m|N': ['BARU', '2026-07-01', RX, ['D'], 'orCommencement'], 'y2026on|3to5m|Y': ['BARU', '2026-07-01', RX, ['D'], 'orCommencement'],   // gap D: Table 16.1 names no relaxation after 1 Jul 2026
  'y2026on|5to25m|N': ['BARU', '2026-07-01', null, [], 'orCommencement'], 'y2026on|5to25m|Y': ['BARU', '2026-07-01', null, [], 'orCommencement'],
  'y2026on|25to100m|N': ['BARU', '2026-07-01', null, [], 'orCommencement'], 'y2026on|25to100m|Y': ['BARU', '2026-07-01', null, [], 'orCommencement'],
  'y2026on|gt100m|N': ['BARU', '2026-07-01', null, [], 'orCommencement'], 'y2026on|gt100m|Y': ['BARU', '2026-07-01', null, [], 'orCommencement']
};
// G §1.6.1(b) "Individual who is not conducting business": every combination with business N
const ORACLE_NO_BUSINESS = ['TIDAK_WAJIB', null, null, [], null];

(async function main() {
  const P = await import(url.pathToFileURL(path.join(W, 'einvois/perlu.mjs')).href), RULES = JSON.parse(fs.readFileSync(path.join(W, 'erp/einvoice/my/lhdn_rules.json'), 'utf8'));
  const TODAY = '2026-12-01';
  say('§EINV-PERLU-LOAD mutant=' + (MUTANT || 'none') + ' bands=' + RULES.bands.value.map((b) => b.id).join(','));
  // P1 the 60 combinations
  await guard('P1', 'the 60 combinations', async () => {
    let n = 0; const bad = [];
    for (const business of ['Y', 'N']) for (const started of ['pre2023', 'y2023to2025', 'y2026on']) for (const band of ['lt3m', '3to5m', '5to25m', '25to100m', 'gt100m']) for (const related of ['Y', 'N']) {
      n++; const want = business === 'N' ? ORACLE_NO_BUSINESS : ORACLE[started + '|' + band + '|' + related], r = P.perlu({ business, started, band, related }, RULES, TODAY);
      const got = [r.outcome, r.date || null, r.relaxedUntil || null, r.gaps || [], r.dateRule || null];
      if (J(got) !== J(want)) bad.push(business + '|' + started + '|' + band + '|' + related + ' want ' + J(want) + ' got ' + J(got));
    }
    say('§EINV-PERLU-P1 combinations=' + n + ' differ=' + bad.length);
    check('P1', 'oracle', 'all ' + n + ' answer combinations give the oracle\'s outcome, date, relaxation end, gaps and date rule (written from G v4.8 §1.5-§1.6 and S v4.7 §16)', n === 60 && !bad.length, bad.slice(0, 6));
    const r = P.perlu({ business: 'Y', started: 'pre2023', band: '5to25m', related: 'N' }, RULES, TODAY), r2 = P.perlu({ business: 'Y', started: 'pre2023', band: '3to5m', related: 'N' }, RULES, TODAY);
    check('P1', 'cites', 'every answer cites G §1.6.8 (reviewed from time to time); a >RM5m firm cites Table 16.1 and gets the per-transaction note; a RM3-5m firm cites S §16.2 + §16.3', r.cites.indexOf('G 1.6.8') >= 0 && r.cites.indexOf('S 16 Table 16.1') >= 0 && r.notes.indexOf('perTransaction') >= 0 && r2.cites.indexOf('S 16.2') >= 0 && r2.cites.indexOf('S 16.3') >= 0, { r: r.cites, n: r.notes, r2: r2.cites });
    const past = P.perlu({ business: 'Y', started: 'pre2023', band: '3to5m', related: 'N' }, RULES, '2025-12-31'), now = P.perlu({ business: 'Y', started: 'pre2023', band: '3to5m', related: 'N' }, RULES, '2026-01-01');
    check('P1', 'when', 'the date is said in the future on 2025-12-31 and in the past on 2026-01-01; the relaxation is over only after 2027-12-31', past.past === false && now.past === true && now.relaxationOver === false && P.perlu({ business: 'Y', started: 'pre2023', band: '3to5m', related: 'N' }, RULES, '2028-01-01').relaxationOver === true, { past: past.past, now: now.past });
  });
  // P2 the boundaries
  await guard('P2', 'the RM boundaries', async () => {
    const T = [['2,999,999.99', 'lt3m'], ['3000000', '3to5m'], ['3,000,000.00', '3to5m'], ['5000000', '3to5m'], ['5000000.01', '5to25m'], ['25000000', '5to25m'], ['25000000.01', '25to100m'], ['100000000', '25to100m'], ['100000000.01', 'gt100m'], ['abc', null]];
    const got = T.map(([a]) => P.bandOf(a, RULES)), bad = T.filter((t, i) => got[i] !== t[1]);
    check('P2', 'bands', 'RM2,999,999.99 exempt ("less than RM3,000,000"), RM3,000,000 not; RM5,000,000 still "up to RM5 million"; RM5,000,000.01 the next band; RM100,000,000.01 "more than RM100 million"', !bad.length, { bad, got });
  });
  // P3 the related-company exception
  await guard('P3', 'related company', async () => {
    const a = P.perlu({ business: 'Y', started: 'pre2023', band: 'lt3m', related: 'N' }, RULES, TODAY), b = P.perlu({ business: 'Y', started: 'pre2023', band: 'lt3m', related: 'Y' }, RULES, TODAY);
    check('P3', 'override', 'below RM3m: exempt without, but WAJIB_RELAKSASI from 1 Jan 2026 WITH a related company / shareholder / holding / JV of RM3m+ (G §1.6.10), citing it', a.outcome === 'TIDAK_WAJIB' && b.outcome === 'WAJIB_RELAKSASI' && b.date === '2026-01-01' && b.cites.indexOf('G 1.6.10') >= 0, { a: a.outcome, b });
  });
  // P4 the texts
  await guard('P4', 'the texts', async () => {
    const H = ['ms', 'en'].map((l) => JSON.parse(fs.readFileSync(path.join(W, 'einvois/help_' + l + '.json'), 'utf8'))), ms = H[0].entries, en = H[1].entries;
    check('P4', 'ids', 'BM and EN carry the same ' + Object.keys(ms).length + ' ids, every one with text', J(Object.keys(ms).sort()) === J(Object.keys(en).sort()) && Object.keys(ms).every((k) => ms[k].text && en[k].text), { ms: Object.keys(ms).length, en: Object.keys(en).length });
    const BLACK = ['akunting', 'debet'], hit = Object.keys(ms).filter((k) => BLACK.some((w) => new RegExp('\\b' + w + '\\b', 'i').test(ms[k].text)));
    check('P4', 'bm-words', 'the BM texts use none of ' + J(BLACK) + ' (the ERP pack\'s non-Malaysian words, §12.1 (6))', !hit.length, hit);
    const need = ['out.TIDAK_WAJIB.b', 'out.TIDAK_WAJIB.e', 'out.WAJIB_RELAKSASI', 'out.WAJIB', 'out.BARU', 'out.BARU.orCommencement', 'out.BARU.nodate', 'rule.belowFirstYear', 'relax', 'relax.prosecution', 'note.reviewed', 'note.stillReceive', 'note.voluntary', 'note.ownReceipts', 'note.perTransaction', 'gap.A', 'gap.B', 'gap.C', 'gap.D'];
    check('P4', 'cited', 'every one of the ' + need.length + ' rule texts names its LHDN section (src), in both languages', need.every((k) => ms[k] && ms[k].src && en[k] && en[k].src === ms[k].src), need.filter((k) => !(ms[k] && ms[k].src)));
    const have = {}, haveText = {};
    for (const d of Object.keys(PDFS)) { const f = path.join(LHDN, PDFS[d].file); if (!fs.existsSync(f)) continue; const sha = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); if (sha !== PDFS[d].sha) continue;
      try { haveText[d] = cp.execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }); have[d] = 1; } catch (e) { /* no pdftotext */ } }
    if (Object.keys(have).length < 2) { inconclusive('P4', 'LHDN\'s two guidelines (by sha256) or pdftotext not available in ' + LHDN); return; }
    const srcs = [...new Set(Object.keys(ms).map((k) => ms[k].src).filter(Boolean))], missing = srcs.filter((s) => { const m = /^([GS]) §(\d+(?:\.\d+)*)(?:\(([a-z])\))?$/.exec(s); if (!m) return true;
      const t = haveText[m[1]], sec = new RegExp('(^|\\n)\\s*' + m[2].replace(/\./g, '\\.') + '[\\s.]'); if (!sec.test(t)) return true;
      if (m[3]) { const at = t.search(sec), seg = t.slice(at, at + 6000); return !new RegExp('\\(' + m[3] + '\\)').test(seg); } return false; });
    say('§EINV-PERLU-P4 sources=' + J(srcs) + ' missing=' + J(missing));
    check('P4', 'sections', 'every one of the ' + srcs.length + ' cited sections exists in LHDN\'s own text (G v4.8 / S v4.7 by sha256), with its sub-item', !missing.length, missing);
  });
  // P5 the page
  await guard('P5', 'the real page', async () => {
    if (MUTANT) { inconclusive('P5', 'mutant child: the page arm runs in the main run only'); return; }
    let pw = null; try { pw = require('playwright'); } catch (e) { try { pw = require(path.join(os.homedir(), 'bim-ootb/tests/node_modules/playwright')); } catch (e2) { pw = null; } }
    if (!pw) { inconclusive('P5', 'no playwright'); return; }
    const MIME = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json' };
    const srv = http.createServer((req, res) => { const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = path.join(ROOT, p);
      if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port, br = await pw.chromium.launch({ args: ['--disable-gpu'] });
    try {
      const run = async (locale, q) => { const ctx = await br.newContext({ locale }), pg = await ctx.newPage(), errs = [], reqs = [], lg = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('request', (r) => reqs.push(r.url())); pg.on('console', (m) => lg.push(m.text()));
        await pg.goto(base + '/einvois/index.html' + q, { waitUntil: 'networkidle' });
        const before = await pg.evaluate(() => ({ lang: document.documentElement.lang, title: document.getElementById('t-title').textContent, wait: document.getElementById('result').textContent }));
        for (const [n, v] of [['business', 'Y'], ['started', 'pre2023'], ['band', '3to5m'], ['related', 'N']]) await pg.check('input[name="' + n + '"][value="' + v + '"]');
        const after = await pg.evaluate(() => { const h = document.querySelector('#result .head'); return { outcome: h && h.dataset.outcome, head: h && h.textContent, items: Array.prototype.map.call(document.querySelectorAll('#result li'), (li) => li.dataset.id + '=' + li.textContent) }; });
        await ctx.close(); return { before, after, errs, reqs, lg }; };
      const ms = await run('ms-MY', ''), en = await run('en-US', '?lang=en');
      const other = ms.reqs.concat(en.reqs).filter((u) => new URL(u).origin !== base), erpFiles = [...new Set(ms.reqs.concat(en.reqs).map((u) => new URL(u).pathname).filter((p) => /^\/erp\//.test(p)))], pdfFiles = ms.reqs.concat(en.reqs).filter((u) => /\/pdf\//.test(u));
      say('§EINV-PERLU-P5 ms=' + J(ms.after.head) + ' en=' + J(en.after.head) + ' erpFiles=' + J(erpFiles) + ' other=' + other.length + ' load=' + J(ms.lg.filter((l) => /§EINVOIS-LOAD/.test(l))));
      check('P5', 'bm-first', 'a browser in ms-MY opens the page in Bahasa Malaysia (html lang ms, title "Perlu ke saya?"), the result asks for all answers first', ms.before.lang === 'ms' && ms.before.title === 'Perlu ke saya?' && /Jawab semua soalan/.test(ms.before.wait), ms.before);
      check('P5', 'answer-ms', 'answering Ya / Sebelum 2023 / RM3 juta hingga RM5 juta / Tidak shows WAJIB_RELAKSASI "Anda wajib mengeluarkan e-Invois sejak 1 Januari 2026." with the relaxation to 31 Disember 2027 and its sections', ms.after.outcome === 'WAJIB_RELAKSASI' && ms.after.head === 'Anda wajib mengeluarkan e-Invois sejak 1 Januari 2026.' && ms.after.items.some((x) => /^relax=.*31 Disember 2027.*S §16\.2/.test(x)), ms.after);
      check('P5', 'answer-en', 'the same answers in English: "You must issue e-Invoices since 1 January 2026."', en.after.head === 'You must issue e-Invoices since 1 January 2026.' && en.before.lang === 'en', en.after);
      check('P5', 'nothing-else', 'no request to any other host (' + other.length + '); the only erp/ file fetched is the rules file (' + J(erpFiles) + '); nothing of the PDF editor; 0 page errors', !other.length && J(erpFiles) === J(['/erp/einvoice/my/lhdn_rules.json']) && !pdfFiles.length && !ms.errs.length && !en.errs.length, { other, erpFiles, pdfFiles, errs: ms.errs.concat(en.errs) });
    } finally { await br.close(); srv.close(); }
  });

  const cs = ['P1', 'P2', 'P3', 'P4', 'P5'].map(verdict), red = cs.some((v) => v === 'FAIL'), v = !ALL.judged ? 'INCONCLUSIVE' : red ? 'FAIL' : (cs.some((v2) => v2 === 'INCONCLUSIVE') || Object.keys(CASES).some((c) => CASES[c].inc && !MUTANT)) ? 'INCONCLUSIVE' : 'PASS';
  say('§EINV-PERLU verdict=' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (MUTANT ? ' mutant=' + MUTANT : ''));
  if (process.env.EINV_MUTANTS === '1' && !MUTANT) {
    const MUT = [['MP1-related-ignored', 'P3', 'einvois/perlu.mjs', "const related = a.related === 'Y';", 'const related = false;'],
      ['MP2-less-than-as-up-to', 'P2', 'erp/einvoice/my/lhdn_rules.json', '{ "id": "lt3m", "to": "3000000", "toInclusive": false }', '{ "id": "lt3m", "to": "3000000", "toInclusive": true }'],
      ['MP3-relaxation-dropped', 'P1', 'einvois/perlu.mjs', "if (upTo5m(a.band)) { out.outcome = 'WAJIB_RELAKSASI'; out.relaxedUntil = R.until;", "if (upTo5m(a.band)) { out.outcome = 'WAJIB_RELAKSASI';"],
      ['MP4-new-business-date-dropped', 'P1', 'einvois/perlu.mjs', 'out.date = NB.y2023to2025.date;', 'out.date = null;']];
    let killed = 0;
    for (const [m, cs1, file, from, to] of MUT) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'perlu-'));
      ['einvois/perlu.mjs', 'einvois/help_ms.json', 'einvois/help_en.json', 'erp/einvoice/my/lhdn_rules.json'].forEach((f) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(dir, f)); });
      const src = fs.readFileSync(path.join(dir, file), 'utf8'), n = src.split(from).length - 1;
      if (n !== 1) { say('§EINV-PERLU-MUTANT ' + m + ' NOT-APPLIED occurrences=' + n); fs.rmSync(dir, { recursive: true, force: true }); continue; }
      fs.writeFileSync(path.join(dir, file), src.replace(from, to));
      let o = ''; try { o = cp.execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { EINV_MUTANT: m, EINV_MIRROR: dir, EINV_MUTANTS: '' }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { o = String(e.stdout || ''); }
      const line = (o.match(new RegExp('§EINV-PERLU-' + cs1 + ' verdict=\\S+.*')) || [''])[0], kd = /verdict=FAIL/.test(line); if (kd) killed++;
      say('§EINV-PERLU-MUTANT ' + m + ' target=' + cs1 + ' ' + (kd ? 'KILLED' : 'SURVIVED') + ' child="' + line + '"'); fs.rmSync(dir, { recursive: true, force: true }); }
    say('§EINV-PERLU-MUTANTS killed=' + killed + ' of=' + MUT.length + ' verdict=' + (killed === MUT.length ? 'PASS' : 'FAIL')); if (killed !== MUT.length) process.exitCode = 1; }
  if (v !== 'PASS') process.exitCode = 1;
})().catch((e) => { say('§EINV-PERLU verdict=FAIL crashed=' + (e && e.stack)); process.exitCode = 1; });
