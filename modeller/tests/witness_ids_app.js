#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-IDS-APP (bim-ootb prompts/SPEC_COORDINATION.md §C3). READ THE LOG after every run: modeller/tests/logs/w_ids_app.log (the §W-IDS-APP lines are the result,
// not the exit code). INCONCLUSIVE, never PASS, when nothing was judged (no ifctester, a fixture whose sha256 changed, the page never ready).
// ISSUE IT PROVES OR DISPROVES: a user who receives an IDS file from a client cannot check a model against it in the app (TOP-STUDY row C4: "Missing: load and check a user's
// IDS in the app"); and a checker that says "pass" where buildingSMART's own tester says "fail" would be worse than none.
// ORACLE: ifctester (IfcOpenShell) at dev time, modeller/tests/ids_oracle.py, on the SAME IFC + IDS: per specification its applicable GlobalIds, per requirement its status and
//   the GlobalIds it failed. Tool versions are printed with every result (the same IDS can give different results in different tools).
// PAIRS: (1) standards/ids/dxf2bim-evidence-1.ids on IFC/Duplex_ARC.ifc (the public resident, opened through the Modeller's real Open ▸ Duplex · ARC.ifc route);
//        (2) buildingSMART Documentation/Examples/IDS_wooden-windows.ids on its own IDS_wooden-windows_IFC.ifc (fixtures/ids/, CC BY-ND 4.0, NOTICE.md).
// ARMS:
//   N1/N2  node: common/ids_check.js on web-ifc 0.0.77 (the page's version) — of the N requirements ifctester judged, X have the SAME verdict AND the SAME failed-GlobalId set,
//          K are "not checked" (each listed with its reason, never counted as agreement), D differ (must be 0); applicable sets equal per specification.
//   C1     control: a copy of the wooden-windows IFC with ONE value changed (the first door's Draairichting 'DIN Links' -> 'DIN Midden'): ifctester and the app must BOTH flip
//          "Deur" requirement 1 to fail for exactly 1 element (a checker that never reads the value would stay green).
//   P1     page: real modeller.html, Open ▸ Duplex · ARC.ifc, Export ▸ "Check against IDS…" clicked, the IDS given through the real file chooser: the page's report equals N1's oracle.
//   P2     page: the wooden-windows pair through the same function the row calls (window.Bonsai.checkIds with the bytes): equal to N2's oracle.
//   P3     page: clicking a failing requirement row selects its failing elements in the model (§IDS-SELECT selected > 0 on the Duplex pair).
// Run: flock <browser lock> node modeller/tests/witness_ids_app.js [--no-page]
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..');
fs.mkdirSync(path.join(__dirname, 'logs'), { recursive: true });
const LOGF = path.join(__dirname, 'logs', 'w_ids_app.log'); fs.writeFileSync(LOGF, '');
const out = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); };
const S = (m) => out('§W-IDS-APP ' + m);
let pass = 0, fail = 0, inc = 0;
const chk = (id, ok, info) => { ok ? pass++ : fail++; S((ok ? 'PASS ' : 'FAIL ') + id + (info ? '  ' + info : '')); return ok; };
const incon = (id, why) => { inc++; S('INCONCLUSIVE ' + id + ' — ' + why); };
const PY = require('./pyenv');
const FX = path.join(__dirname, 'fixtures', 'ids');
const SHA = { 'IDS_wooden-windows.ids': '8a0485bfb2cdf504b9bac88345e6ce2f5c55e10334fdd98af236038a5bb99bb0', 'IDS_wooden-windows_IFC.ifc': '69101225aca1a00b0a0a0e14fcdcbf0cbeefc342565167129fda164959d8d14e' };
const PAIRS = [
  { id: 'duplex', ids: path.join(ROOT, 'standards', 'ids', 'dxf2bim-evidence-1.ids'), ifc: path.join(ROOT, 'IFC', 'Duplex_ARC.ifc') },
  { id: 'windows', ids: path.join(FX, 'IDS_wooden-windows.ids'), ifc: path.join(FX, 'IDS_wooden-windows_IFC.ifc') }
];
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'wids-'));
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function oracle(idsF, ifcF) { const r = cp.spawnSync(PY, ['-I', path.join(__dirname, 'ids_oracle.py'), idsF, ifcF], { encoding: 'utf8', maxBuffer: 1 << 26 }); try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { return { error: 'no output: ' + (r.stderr || '').slice(-300) }; } }
function compare(rep, O, tag) {   // -> {N, X, K, D, apEq, lines}
  let N = 0, X = 0, K = 0, D = 0, apEq = 0; const lines = [];
  O.specs.forEach((o, i) => {
    const s = rep.specs[i];
    if (s && JSON.stringify(s.applicable.slice().sort()) === JSON.stringify(o.applicable)) apEq++;
    o.requirements.forEach((q, j) => {
      N++; const r = s && s.requirements[j];
      if (!r) { D++; lines.push(tag + ' spec=' + i + ' req=' + j + ' MISSING'); return; }
      if (r.verdict === 'not checked') { K++; lines.push(tag + ' spec=' + i + ' "' + o.name + '" req=' + j + ' ' + r.text + ' NOT-CHECKED oracle=' + (q.status ? 'pass' : 'fail') + ' why=' + (r.why || 'per element: ' + r.notChecked.length)); return; }
      const same = (r.verdict === 'pass') === q.status && JSON.stringify(r.failed.slice().sort()) === JSON.stringify(q.failed);
      if (same) X++; else { D++; lines.push(tag + ' spec=' + i + ' "' + o.name + '" req=' + j + ' ' + r.text + ' DIFF ours=' + r.verdict + '/' + r.failed.length + ' oracle=' + (q.status ? 'pass' : 'fail') + '/' + q.failed.length); }
    });
  });
  return { N, X, K, D, apEq, specs: O.specs.length, lines };
}
let IC = null; try { IC = require(path.join(ROOT, 'common', 'ids_check.js')); } catch (e) { IC = null; }
const XML = require(path.join(ROOT, 'pdf', 'invoice_xml.js'));
async function nodeCheck(idsF, ifcBytes) {
  const W = require(process.env.WEB_IFC || path.join(os.homedir(), 'bim-compiler', 'node_modules', 'web-ifc'));
  const api = new W.IfcAPI(); await api.Init(); const mid = api.OpenModel(ifcBytes);
  try { return IC.check(IC.parse(fs.readFileSync(idsF, 'utf8'), { xmlTree: XML.xmlTree }), IC.modelOf(api, mid, W)); } finally { api.CloseModel(mid); }
}

(async function main() {
  const bad = Object.keys(SHA).filter((n) => !fs.existsSync(path.join(FX, n)) || sha(path.join(FX, n)) !== SHA[n]);
  if (bad.length) { incon('ALL', 'buildingSMART fixture missing or changed: ' + bad.join(',')); return finish(); }
  const ORA = {};
  for (const p of PAIRS) { ORA[p.id] = oracle(p.ids, p.ifc); if (ORA[p.id].error) { incon('ALL', 'ifctester: ' + ORA[p.id].error); return finish(); } S('ORACLE ' + p.id + ' tools=' + JSON.stringify(ORA[p.id].tools) + ' schema=' + ORA[p.id].schema + ' specs=' + ORA[p.id].specs.length + ' reqs=' + ORA[p.id].specs.reduce((a, s) => a + s.requirements.length, 0)); }
  // ── node arms ──
  if (!IC) chk('N0 common/ids_check.js exists', false, 'not on disk (no in-app IDS checker)');
  else {
    for (const [k, p] of PAIRS.entries()) {
      const rep = await nodeCheck(p.ids, new Uint8Array(fs.readFileSync(p.ifc))), c = compare(rep, ORA[p.id], 'N' + (k + 1));
      c.lines.forEach(S);
      chk('N' + (k + 1) + ' ' + p.id + ': of ' + c.N + ' requirements ifctester judged, ' + c.X + ' same verdict + same failing GlobalIds, ' + c.K + ' not checked (listed), ' + c.D + ' different; applicable sets equal ' + c.apEq + ' of ' + c.specs,
        c.N > 0 && c.D === 0 && c.X + c.K === c.N && c.X >= c.N - 2 && c.apEq === c.specs);
    }
    // C1 control
    const src = fs.readFileSync(PAIRS[1].ifc, 'latin1'), mutF = path.join(TMP, 'windows_mut.ifc');
    const mut = src.replace("#7938= IFCPROPERTYSINGLEVALUE('Draairichting',$,IFCTEXT('DIN Links'),$);", "#7938= IFCPROPERTYSINGLEVALUE('Draairichting',$,IFCTEXT('DIN Midden'),$);");
    if (mut === src) incon('C1', 'the control edit did not apply');
    else {
      fs.writeFileSync(mutF, mut, 'latin1');
      const om = oracle(PAIRS[1].ids, mutF), rm = await nodeCheck(PAIRS[1].ids, new Uint8Array(fs.readFileSync(mutF)));
      const si = om.specs.findIndex((s) => s.name === 'Deur'), qo = si >= 0 ? om.specs[si].requirements[1] : null, qa = si >= 0 ? rm.specs[si].requirements[1] : null;
      const b0 = ORA.windows.specs[si] ? ORA.windows.specs[si].requirements[1] : null;
      S('C1 Deur req 1 before: oracle=' + (b0 && b0.status) + ' after: oracle=' + (qo && qo.status) + '/' + (qo && qo.failed.length) + ' app=' + (qa && qa.verdict) + '/' + (qa && qa.failed.length));
      chk('C1 control: one door value changed -> both tools flip "Deur" requirement 1 to fail for the same 1 element', !!b0 && b0.status && !!qo && !qo.status && qo.failed.length === 1 && !!qa && qa.verdict === 'fail' && JSON.stringify(qa.failed) === JSON.stringify(qo.failed));
    }
  }
  if (process.argv.includes('--no-page')) incon('PAGE', '--no-page');
  else await page(ORA);
  finish();
})().catch((e) => { S('FAIL harness ' + (e && e.stack || e)); fail++; finish(); });

async function page(ORA) {
  const { runE2E } = require('./e2e_harness');
  const res = await runE2E('W-IDS-APP', async (t) => {
    // P1: the opened model, the real menu row, the real file chooser
    await t.pg.click('#b-open'); await t.sleep(300);
    await t.pg.click('#m-open-panel .mo-row[data-ifc="Duplex-IFC"]');   // Open ▸ Duplex · ARC.ifc: the real IFC open route (fetch -> str_walker_outliner.js openIfcFile)
    const opened = await t.pg.waitForFunction(() => !!window.__lastIfcFile && window.Bonsai && window.Bonsai.group && window.Bonsai.group().children.length > 0, { timeout: 240000, polling: 500 }).then(() => true, () => false);
    if (!opened) { incon('P1', 'Duplex · ARC.ifc did not open'); return; }
    const hasRow = await t.pg.evaluate(() => typeof window.Bonsai.checkIds === 'function');
    if (!hasRow) { chk('P1 the Modeller has an IDS check (Export ▸ Check against IDS…)', false, 'window.Bonsai.checkIds absent'); return; }
    await t.clickSel('#b-export'); await t.sleep(300);
    const [chooser] = await Promise.all([t.pg.waitForFileChooser({ timeout: 60000 }), t.clickSel('#m-export-panel .me-row[data-key="ids"]')]);
    await chooser.accept([PAIRS[0].ids]);
    const got = await t.pg.waitForFunction(() => window.__idsLast && window.__idsLast.report, { timeout: 240000, polling: 500 }).then(() => true, () => false);
    if (!got) { chk('P1 the row produced a report', false, 'no window.__idsLast'); return; }
    const r1 = await t.pg.evaluate(() => window.__idsLast);
    const c1 = compare(r1.report, ORA.duplex, 'P1'); c1.lines.forEach(S);
    const line = t.slog.filter((l) => /^§IDS-CHECK file=/.test(l)).pop();
    S('P1 page line ' + (line || 'none'));
    chk('P1 Export ▸ Check against IDS… on the opened Duplex · ARC.ifc: ' + c1.X + ' of ' + c1.N + ' same as ifctester, ' + c1.K + ' not checked, ' + c1.D + ' different (model=' + r1.model + ')',
      c1.N > 0 && c1.D === 0 && c1.X + c1.K === c1.N && /source=opened/.test(line || '') && c1.apEq === c1.specs);
    // P3: click a failing requirement row
    const sel = await t.pg.evaluate(() => { const el = Array.from(document.querySelectorAll('#ids-check-panel .ids-req[data-verdict="fail"]')).find((e) => /material/.test(e.textContent)); if (!el) return null; el.click(); return (window.Bonsai._selSet && window.Bonsai._selSet.size) || 0; });
    const sl = t.slog.filter((l) => /^§IDS-SELECT /.test(l)).pop();
    chk('P3 click the failing "material" requirement -> its failing elements selected in the model: ' + (sl || 'no line'), sel > 0 && /selected=[1-9]/.test(sl || ''), 'selSet=' + sel);
    // P2: the wooden-windows pair through the row's function with the bytes
    const r2 = await t.pg.evaluate(async (idsText, b64) => { const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const r = await window.Bonsai.checkIds({ idsText, idsName: 'IDS_wooden-windows.ids', ifcBytes: u8, ifcName: 'IDS_wooden-windows_IFC.ifc' }); return r; },
    fs.readFileSync(PAIRS[1].ids, 'utf8'), fs.readFileSync(PAIRS[1].ifc).toString('base64'));
    if (!r2) { chk('P2 wooden-windows on the page', false, 'no report'); return; }
    const c2 = compare(r2.report, ORA.windows, 'P2'); c2.lines.forEach(S);
    chk('P2 wooden-windows on the page: ' + c2.X + ' of ' + c2.N + ' same as ifctester, ' + c2.K + ' not checked, ' + c2.D + ' different', c2.N > 0 && c2.D === 0 && c2.X + c2.K === c2.N && c2.apEq === c2.specs);
  }, { width: 1400, height: 900, dpr: 1, noExit: true });
  chk('P0 the page ran with no pageerror / no fatal (the harness NO-ERROR assertion)', res && res.fail === 0, JSON.stringify(res));
}

function finish() {
  const verdict = fail ? 'FAIL' : (pass === 0 || inc ? 'INCONCLUSIVE' : 'PASS');
  S('VERDICT ' + verdict + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc);
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exitCode = fail ? 1 : (verdict === 'PASS' ? 0 : 2);
}
