#!/usr/bin/env node
// PROVES: modeller/tools/edit_cli.js the published commands and their output, modeller/bonsai_grid.js the line ids the guide names, modeller/bonsai_gridmove.js the figures the guide prints, modeller/grid_carry.js the figures the guide prints, modeller/arc_editable.js the count of held elements the guide prints, modeller/str_walker_bridge.js the lines and girders the guide prints
/**
 * # ⚠ DO NOT REMOVE — W-PROPOSER-GUIDE (bim-compiler prompts/NEURO_SYMBOLIC_ORDER_CONTRACT.md §14.3). READ THE §-LOG after every run.
 * ISSUE: the public guide's commands may not work for an outsider, or its numbers may have gone stale. §15.1: red edits now come back stopped, exit 3.
 * Every command runs as the guide prints it: one edit_cli.js downloaded from the live site, from an empty folder, against the live Modeller. Every number must match, and must appear on the published page.
 *   node witness_proposer_guide.js            all of it
 *   node witness_proposer_guide.js --no-page  before publishing: the commands only, the page is reported as not checked
 *   node witness_proposer_guide.js --local    BEFORE A MERGE (JASAD Y1's gate asks for it): the same commands and figures against THIS checkout's edit_cli.js and page, nothing downloaded; the published page is not checked.
 *                                             `code-facts run` starts every witness with WITNESS_GATE=1, which is the same.
 * Falsifier: GUIDE_BREAK=1 (one expected number is wrong) must fail. A site that cannot be reached prints INCONCLUSIVE and exits 2, never a pass.
 */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), https = require('https'), { spawn } = require('child_process');
const LIVE_CLI = 'https://red1oon.github.io/bim-ootb/modeller/tools/edit_cli.js', PAGE = 'https://red1oon.github.io/BIMCompiler/ProposerGuide/';
const LOCAL = process.argv.indexOf('--local') >= 0 || process.env.WITNESS_GATE === '1', NO_PAGE = LOCAL || process.argv.indexOf('--no-page') >= 0, BREAK = process.env.GUIDE_BREAK === '1';
const L = (m) => console.log('§W-PROPOSER-GUIDE ' + m);
const get = (u) => new Promise((res, rej) => https.get(u + '?nc=' + Date.now(), (r) => { if (r.statusCode !== 200) { rej(new Error('HTTP ' + r.statusCode + ' ' + u)); r.resume(); return; } let b = ''; r.setEncoding('utf8'); r.on('data', d => { b += d; }); r.on('end', () => res(b)); }).on('error', rej));
const row = (e, id) => e.rows.filter(x => x.id === id)[0];
const nw = (e, id) => e.newRows.filter(x => x.id === id)[0].count;
const noRed = (e) => ['clash', 'abuts-clash', 'door-out', 'door-crush'].every(k => nw(e, k) === 0);

const CLAIMS = [
  { name: 'G1 the Hospital: its lines, where they came from, no readable material', args: '--building Hospital --lines', exit: 0,
    check: (j) => { const m = j.model, p = (id) => m.lines.filter(l => l.id === id)[0].pos; return m.lines.length === 124 && m.grid_source === 'column-derived' && m.system === 'column-framed' && m.material === null && m.girders === 84 && Math.abs(p('gx38') - p('gx37') - 5.707) < 0.001; }, text: ['124', '5.707', 'column-derived'] },
  { name: 'G2 refused: the shift of gx38', args: '--building Hospital --shift gx38 --move 0.793', exit: 3,
    check: (j) => j.edits[0].refused === true && /filling #5531 straddles the line in #2212/.test(j.edits[0].reason), text: ['filling #5531 straddles the line in #2212'] },
  { name: 'G3 stopped: the single move of gx38, red, undone, its report inside', args: '--building Hospital --grid gx38 --move 0.793', exit: 3,
    check: (j) => { const s = j.edits[0], e = s.report; return s.stopped_by_gate === true && /^stopped: New or deeper overlap \(shapes checked\): 7 /.test(s.reason) && e.change.recomposed === 58 && row(e, 'overlap').before === 139 && row(e, 'overlap').after === 135 && nw(e, 'clash') === 7 && nw(e, 'abuts-clash') === 0 && nw(e, 'clearance') === 23 && nw(e, 'abuts-realign') === 0 && row(e, 'span_red').state === 'NOT_JUDGED' && j.gate[0].not_judged.indexOf('span_red') >= 0; }, text: ['139', '135', 'stopped: New or deeper overlap (shapes checked): 7'] },
  { name: 'G4 no red: gx0 outward, and the JSON the guide quotes', args: '--building Hospital --grid gx0 --move -0.5', exit: 0,
    check: (j) => { const e = j.edits[0]; return e.change.recomposed === 7 && row(e, 'overlap').before === (BREAK ? 217 : 216) && row(e, 'overlap').after === 214 && noRed(e) && nw(e, 'clearance') === 2 && nw(e, 'abuts-realign') === 1 && e.notChecked.length === 11; }, text: ['7 moved elements against 14400', 'the material could not be read from the building, and is not guessed', 'wrong units or absurd sizes, unless they hit something'] },
  { name: 'G5 left behind: the shift of gx39 the other way', args: '--building Hospital --shift gx39 --move -0.1', exit: 0,
    check: (j) => { const e = j.edits[0], c = e.change; return noRed(e) && c.moved === 8232 && c.stretched === 124 && c.riders === 296 && c.left.count === 12 && c.left.by_class.IfcStair === 6 && c.left.by_class.IfcFurniture === 6; }, text: ['8232', '124', '296'] },
  { name: 'G6 stopped: the shift of gx39, red and left behind', args: '--building Hospital --shift gx39 --move 1', exit: 3,
    check: (j) => { const s = j.edits[0], e = s.report; return s.stopped_by_gate === true && /New or deeper (box )?overlap( \(shapes checked\))?: (18|8)( |$)/.test(s.reason) && ((nw(e, 'clash') === 18 && !e.shapes) || (nw(e, 'clash') === 8 && e.newRows.filter(x => x.id === 'clash')[0].box_count === 18)) && e.change.left.count === 12;   /* §20.2.10: once the shape check is live the stop reads 8 shape clashes of the 18 box pairs; before it, 18 */ }, text: ['18', '12 left behind'] },
  { name: 'G7 stopped: the limit and the bay, the Garage', args: '--building HospitalGarage --lattice-boxes --shift gx6 --move 1.817', exit: 3,
    check: (j) => { const s = j.edits[0], r = row(s.report, 'span_red'), b = r.over_limit_changed[0]; if (!(s.stopped_by_gate === true && /bay gx5-gx6 newly over the limit: 12\.993 m/.test(s.reason))) return false; return r.limit === 12 && r.material === 'RC' && r.before === 91 && r.after === 92 && b.bay === 'gx5-gx6' && b.before === 11.176 && b.after === 12.993 && b.newly_over === true; }, text: ['gx5-gx6', '11.176', '12.993', 'bay gx5-gx6 newly over the limit: 12.993 m'] },
  { name: 'G8 the stop can be turned off, and then the edit stands and is reported', args: '--building Hospital --report-only --grid gx38 --move 0.793', exit: 0,
    check: (j) => { const e = j.edits[0]; return !e.refused && nw(e, 'clash') === 7 && j.gate === 'off (--report-only)'; }, text: ['--report-only'] }
];

(async () => {
  let cli; const HERE = path.join(__dirname, '..', 'tools', 'edit_cli.js');
  if (LOCAL) cli = fs.readFileSync(HERE, 'utf8'); else try { cli = await get(LIVE_CLI); } catch (e) { L('verdict=INCONCLUSIVE reason=' + e.message); process.exit(2); }
  const dir = LOCAL ? path.dirname(HERE) : fs.mkdtempSync(path.join(os.tmpdir(), 'proposer_guide_')); if (!LOCAL) fs.writeFileSync(path.join(dir, 'edit_cli.js'), cli);   // in its own folder the tool drives this checkout's page; in an empty one, the live site
  L('edit_cli.js from ' + (LOCAL ? 'THIS checkout (--local: its own page, not the live site)' : 'the live site') + ', ' + cli.length + ' bytes, run from ' + dir);
  let pass = 0, fail = 0; const chk = (n, c, d) => { if (c) pass++; else fail++; console.log((c ? '  ✅ ' : '  ❌ ') + n + (d ? '  ' + d : '')); };
  const run = (args) => new Promise((res) => { let o = ''; const p = spawn('node', ['edit_cli.js'].concat(args.split(' ')), { cwd: dir, env: process.env, stdio: ['ignore', 'pipe', 'ignore'] }); p.stdout.on('data', d => { o += d; }); p.on('close', c => { let j = null; try { j = JSON.parse(o); } catch (e) {} res({ code: c, json: j }); }); });
  // GUIDE_PAR=3: three commands at a time (each its own page and folder of results; every check and the one verdict are the same). One after the other they pass half an hour on a busy machine.
  if (process.env.GUIDE_ONLY) { const want = process.env.GUIDE_ONLY.split(','); CLAIMS.splice(0, CLAIMS.length, ...CLAIMS.filter(c => want.indexOf(c.name.split(' ')[0]) >= 0)); }   // GUIDE_ONLY=G5,G6: these alone; never a PASS of the whole (PARTIAL)
  const PAR = Math.max(1, +process.env.GUIDE_PAR || 1), got = new Array(CLAIMS.length); { let i = 0; await Promise.all(Array.from({ length: PAR }, async () => { while (i < CLAIMS.length) { const k = i++; got[k] = await run(CLAIMS[k].args); } })); }
  for (const c of CLAIMS) {
    const r = got[CLAIMS.indexOf(c)];
    let ok = false; try { ok = r.code === c.exit && !!r.json && c.check(r.json); } catch (e) { L('check threw ' + e.message); }
    chk(c.name, ok, 'exit=' + r.code + ' ms=' + (r.json && r.json.ms));
    if (!ok) L((r.json && r.json.error ? 'error="' + String(r.json.error).slice(0, 300) + '" ' : '') + 'got ' + JSON.stringify(r.json && (r.json.edits || r.json.model)).slice(0, 900));
  }
  if (!LOCAL) fs.rmSync(dir, { recursive: true, force: true });   // only the empty folder made for the download: with --local, dir is this checkout's modeller/tools (bim-ootb #4393 removed it, found the same day)
  if (NO_PAGE) L('the published page was NOT checked (--no-page)');
  else {
    let html = null; try { html = await get(PAGE); } catch (e) { L('verdict=INCONCLUSIVE page: ' + e.message); process.exit(2); }
    const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ');
    for (const c of CLAIMS) {
      const miss = c.text.concat('node edit_cli.js ' + c.args).filter(t => text.indexOf(t) < 0);
      chk('P ' + c.name.split(' ')[0] + ' the page prints its command and its numbers', miss.length === 0, miss.length ? 'missing: ' + miss.join(' | ') : '');
    }
  }
  console.log('§WITNESS_PROPOSER_GUIDE pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : process.env.GUIDE_ONLY ? 'PARTIAL' : 'PASS'));
  process.exit(fail ? 1 : 0);
})().catch(e => { L('verdict=INCONCLUSIVE reason=' + (e && e.stack || e)); process.exit(2); });
