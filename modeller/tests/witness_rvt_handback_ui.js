#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-HANDBACK-UI. SCOPE: bim-compiler prompts/MODELLER_MASTER.md §RVT-ROUNDTRIP-TOUR T-G6 (RVT_LANE REDEMPTION GATE G6).
// Read the log after EVERY run; exit 0 is not evidence. Data level only (rows, bytes, hashes): never a screenshot.
// ISSUE IT EXPOSES: "Save back to Revit" must tell the user, per edit, what was written and what was not (and why), and hand back the very
// file the instrument wrote; an edit silently dropped (a move RvtIO cannot write) or a file swapped in the page would make the hand-back lie.
// Chain (headless Chromium, software GL): local instrument (VAULT_BIN --port <free> --rvtio-nonet RVTIO_NONET) · Modeller (no flag) opens the
// PUBLIC fixture → Mark of window 20898 = W-01 (the Properties panel's Set button) → a wall moved 0.5 m (the real move path, __commitMove) →
// §RVT-ONE-APPLY (bim-ootb prompts/RVT_LANE.md): wall 20847 (hosts nothing) moved (-0.18288, 0.39624, 0) m (= -0.6, 1.3, 0 ft) → door 20810's Type row set to
// type 17331 → door 20813 deleted (the real Delete path, __deleteSelected: the Modeller's Delete is soft, the seed row is undone) →
// (columns of this file are NOT Modeller features — measured, §W_RVT_HANDBACK features_by_class — so column move / delete are proven at /v1/apply level, W-RVT-APPLY G1 / G3)
// the Export menu row "Save back to Revit…" (#b-export, .me-row[data-key=rvt]) → the result panel + the two downloads (saved by the browser to OUTDIR).
//   H1 ROWS   — four kinds sent through ONE apply: applied = mark of 20898, move of wall 20847, type of 20810; YELLOW = the move of wall 20897 (the WRITER's reason
//               hosts_others: its window would stay behind) and the delete of door 20813 (the TABLE's reason capability:untested: delete is proven on columns only);
//               the panel's DOM rows agree.
//   H3 REOPEN — the downloaded .edited.rvt passes the format gate (W-RVT-FORMAT-GATE: pages, header, chain, RvtIO save-as --check, readers) and rvt-rs finds
//               every APPLIED edit in its bytes and NO yellow one (value / type / axis copies / presence vs the original). Needs BIMC_DIR; INCONCLUSIVE without it.
// §RVT-HANDBACK-ANY (prompts/RVT_LANE.md): RVT_FILE=<any standalone .rvt> — targets PICKED from the file's own data (§W_RVT_HANDBACK pick), H1's expected rows
//   from the control table + the writer's hosts_others rule (generic), the public sample keeps its pinned ids + the pinned H1 too. HB_HEAP_MB (tab heap), HB_OPEN_MS.
//   H2 BYTES  — the downloaded <stem>.edited.rvt's SHA-256 (read from disk) = the instrument's output_sha256; the result file is downloaded too.
//   RED       — instrument stopped → §RVT_HANDBACK refused reason=no_instrument and NO new download (proves H1/H2 can fail).
// usage: OUTDIR=<dir> VAULT_BIN=<rvt-vault> RVTIO_NONET=<rvtio_nonet.sh> node modeller/tests/witness_rvt_handback_ui.js > log 2>&1
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
const ROOT = path.join(__dirname, '..', '..'), PUB = path.join(process.env.HOME, '.cache/rvt_bridge/public/magnetar/2024_Core_Interior.rvt'), RVT = process.env.RVT_FILE || PUB;
const PUBLIC = path.resolve(RVT) === path.resolve(PUB), STEM = path.basename(RVT).replace(/\.rvt$/i, '');   // §RVT-HANDBACK-ANY: any standalone .rvt; the public sample keeps its pinned ids
const NEWV = 'W-01', crypto = require('crypto'), cp = require('child_process'), net = require('net');
const OUT = process.env.OUTDIR || path.join(process.env.HOME, '.cache/rvt_bridge/runs/rt/g6'), VAULT = process.env.VAULT_BIN || path.join(process.env.HOME, '.cache/rvt_bridge/vault-target/release/rvt-vault')   /* the 0.4.0 one-apply build; vault-target-rt holds the old 0.1.0 */, NONET = process.env.RVTIO_NONET || path.join(process.env.HOME, 'bim-compiler/scripts/rvt_bridge/rvtio_nonet.sh');
const RVTMOVE = process.env.RVTMOVE_BIN || path.join(process.env.HOME, '.cache/rvt_bridge/rvtmove-bin4/rvtmove');   // §RVT-ONE-APPLY: the move / retype / delete container writer
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  const f = p === '/__fixture.rvt' ? RVT : path.join(ROOT, p);
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); });
});
let fail = 0, inconclusive = 0;
const say = s => console.log(s);
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const RVT_BIN = process.env.RVT_BIN || path.join(process.env.HOME, '.cache/rvt_bridge/src/rvt-rs/target/release');
const dump = f => { const o = cp.spawnSync(path.join(RVT_BIN, 'rvt-elements'), [f], { encoding: 'utf8', maxBuffer: 1 << 30 }); let E = []; try { E = JSON.parse(o.stdout); E = E.elements || E; } catch (e) { } const m = {}; E.forEach(e => { m[e.id] = e; }); return m; };
const pv = (e, id) => { const p = e && (e.parameters || []).find(x => x.parameter_id === id); return p ? p.value : undefined; }, fv = (e, k) => { const f = e && (e.fields || []).find(x => x.name === k); return f ? f.value : null; };
let BEFORE = {}, REC = null;
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
(async () => {
  if (!fs.existsSync(RVT) || !fs.existsSync(VAULT) || !fs.existsSync(NONET)) { say(`§W_RVT_HANDBACK_VERDICT INCONCLUSIVE reason=missing rvt=${fs.existsSync(RVT)} vault=${fs.existsSync(VAULT)} nonet=${fs.existsSync(NONET)}`); process.exitCode = 2; return; }
  fs.mkdirSync(OUT, { recursive: true });
  BEFORE = dump(RVT); say(`§W_RVT_HANDBACK reader_before elements=${Object.keys(BEFORE).length}`);
  {   // §RVT-HANDBACK-ANY: records per element (RvtIO refuses a parameter write on an element owning more than one project record)
    const RC = path.join(process.env.BIMC_DIR || path.join(process.env.HOME, 'bim-compiler'), 'scripts/rvt_bridge/rvt_record_count.py'), rcOut = path.join(OUT, 'reccount');
    if (fs.existsSync(RC)) { const o = cp.spawnSync('python3', [RC, RVT, rcOut], { encoding: 'utf8', maxBuffer: 1 << 26 }); (o.stdout || '').split('\n').filter(l => /^§RVT_RECORD_COUNT/.test(l)).forEach(l => say('  ' + l));
      try { REC = JSON.parse(fs.readFileSync(path.join(rcOut, 'record_count.json'), 'utf8')).count; } catch (e) { REC = null; } }
    say(`§W_RVT_HANDBACK record_count ${REC ? 'loaded' : 'ABSENT (set_param refusals accepted, not predicted)'}`);
  }
  fs.mkdirSync(OUT, { recursive: true }); fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).forEach(f => fs.unlinkSync(path.join(OUT, f)));
  const vport = await freePort(), vlog = fs.openSync(path.join(OUT, 'vault.log'), 'w');
  const vault = cp.spawn(VAULT, ['--port', String(vport), '--rvtio-nonet', NONET].concat(fs.existsSync(RVTMOVE) ? ['--rvtmove', RVTMOVE] : []), { stdio: ['ignore', vlog, vlog] });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const br = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--js-flags=--max-old-space-size=' + (process.env.HB_HEAP_MB || 8192), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await br.newPage(); const logs = [];
  await pg.evaluateOnNewDocument(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);   // §RVT-AFFIRM: this witness tests the open / hand-back, not the box (W-RVT-AFFIRM does)
  pg.on('console', m => { const t = m.text(); if (/§RVT|§RVTDELTA|§EXPORT-MENU|PAGEERROR/.test(t)) logs.push(t); });
  pg.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
  const cdp = await pg.target().createCDPSession(); await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
  const url = `http://127.0.0.1:${port}/modeller/modeller.html`;
  const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  try {
    await pg.goto(url, { waitUntil: 'load', timeout: 120000 }); await pg.evaluate(() => { try { localStorage.clear(); } catch (e) { } }); await pg.goto(url, { waitUntil: 'load', timeout: 120000 });
    await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 60000 });
    await pg.evaluate(async n => { const b = await (await fetch('/__fixture.rvt')).blob(); window.__openRvt(new File([b], n)); }, path.basename(RVT));
    await pg.waitForFunction(() => window.__rvtSource && window.__arcFidByGuid && Object.keys(window.__arcFidByGuid).length > 0, { timeout: +(process.env.HB_OPEN_MS || 600000) });
    await new Promise(r => setTimeout(r, 1500));
    // §RVT-HANDBACK-ANY (prompts/RVT_LANE.md): the targets come from the opened file's own data; the public sample keeps its pinned ids + assertions
    const page = await pg.evaluate(async () => { const db = await window.OpenBuildingDb.get(), q = s => { try { return (db.exec(s)[0] || { values: [] }).values; } catch (e) { return []; } };
      const feat = window.__arcFidByGuid || {};
      return { rows: q("SELECT s.guid, s.tag, m.ifc_class FROM element_source_id s JOIN elements_meta m ON m.guid=s.guid ORDER BY CAST(s.tag AS INTEGER)").map(r => ({ guid: r[0], tag: +r[1], cls: r[2], feature: !!feat[r[0]] })).filter(r => Number.isInteger(r.tag)),
        revit: (window.__rvtSource.meta || {}).revit || null }; });
    const feats = {}; page.rows.filter(r => r.feature).forEach(r => { feats[r.cls] = (feats[r.cls] || 0) + 1; });
    say('§W_RVT_HANDBACK features_by_class ' + JSON.stringify(feats) + ' revit=' + JSON.stringify(page.revit) + ' public=' + PUBLIC);
    const byTag = {}; page.rows.forEach(r => { const o = byTag[r.tag]; if (!o || (r.feature && !o.feature) || (o.cls === 'IfcOpeningElement' && r.cls !== 'IfcOpeningElement')) byTag[r.tag] = r; });   // one tag, several rows (an opening shares its filler's id): the feature wins
    const hostsOf = id => Object.values(BEFORE).filter(e => e.typed && e.typed.host_id === id).length;   // the reader's own host link (the instrument's hosts_others test reads the same)
    const used = new Set(), FT = 0.3048, noPick = [];
    const pick = (kind, why, f) => { const r = page.rows.find(x => !used.has(x.tag) && BEFORE[x.tag] && f(x)); if (r) used.add(r.tag); say(`§W_RVT_HANDBACK pick kind=${kind} id=${r ? r.tag : 'NONE'} why=${why}`); if (!r) noPick.push(kind + ' (' + why + ')'); return r; };   // no candidate = a fact about the file (logged), not an unjudged claim: H1-H3 judge what was made
    // owner 2026-12-19 ("why not write all the changes one time to brute check?"): by default every set_param target is single-record, so RvtIO takes the whole
    // batch in ONE pass; RvtIO refuses a batch holding one multi-record element and the instrument then retries op by op (one full RvtIO pass each).
    // HB_REFUSAL=1 adds the multi-record targets back (the refusal path; proven 2026-12-19, school run 3: 4 / 4 refused by name)
    const REFUSAL = process.env.HB_REFUSAL === '1';
    const recOf = t => REC ? (REC[String(t)] || 0) : null, recOk = (x, i) => !REC || ((i < 2 || !REFUSAL) ? recOf(x.tag) === 1 : recOf(x.tag) >= 2), recWhy = i => REC ? ((i < 2 || !REFUSAL) ? ' records=1' : ' records>=2') : '';
    let plan;
    if (PUBLIC) plan = [{ kind: 'set_param', label: 'Mark', value: NEWV, r: byTag[20898] }, { kind: 'move', d: [0.5, 0, 0], r: byTag[20897] }, { kind: 'move', d: [-0.18288, 0.39624, 0], r: byTag[20847] },
      { kind: 'retype', want: '17331', r: byTag[20810] }, { kind: 'delete', r: byTag[20813] }];
    else {
      const wall = x => /^IfcWall/.test(x.cls) && x.feature;
      plan = [{ kind: 'set_param', label: 'Mark', value: NEWV, r: pick('mark', 'first IfcWindow with an ElementId', x => x.cls === 'IfcWindow') },
        // the 2025 cells are Comments on walls / windows; RvtIO refuses an element owning more than one project record, so offer several (k of n is the measurement)
        // with the record count (BIMC rvt_record_count.py): 2 single-record + 2 multi-record of each class, so the prediction is tested both ways
        ...[0, 1, 2, 3].map(i => ({ kind: 'set_param', label: 'Comments', value: 'HB-0' + (i + 1), r: pick('comments_wall', 'IfcWall feature #' + (i + 1) + recWhy(i), x => wall(x) && recOk(x, i)) })),
        ...[0, 1, 2, 3].map(i => ({ kind: 'set_param', label: 'Comments', value: 'HB-1' + (i + 1), r: pick('comments_window', 'IfcWindow #' + (i + 1) + recWhy(i), x => x.cls === 'IfcWindow' && recOk(x, i)) })),
        { kind: 'move', d: [-0.6 * FT, 1.3 * FT, 0], r: pick('move_free', 'first IfcWall feature hosting nothing (reader host_id)', x => wall(x) && hostsOf(x.tag) === 0) },
        { kind: 'move', d: [-0.6 * FT, 1.3 * FT, 0], r: pick('move_host', 'first IfcWall feature hosting something', x => wall(x) && hostsOf(x.tag) > 0) },
        { kind: 'retype', want: null, r: null }, { kind: 'delete', r: null }];
    }
    plan.forEach(e => { if (e.r) used.add(e.r.tag); });
    const sel = async g => { await pg.evaluate(x => window.Bonsai.selectByGuid(x), g); await new Promise(r => setTimeout(r, 800)); const l = await pg.evaluate(() => window.__lastGuidSelect || null); say('§W_RVT_HANDBACK select ' + JSON.stringify(l)); return l; };
    const typeOpts = async () => { try { await pg.waitForSelector('#pp-rvt [data-rvt-param="Type"] select', { timeout: 15000 }); } catch (e) { return null; } return pg.evaluate(() => { const s = document.querySelector('#pp-rvt [data-rvt-param="Type"] select'); return { cur: s.value, opts: Array.from(s.options).map(o => o.value) }; }); };
    if (!PUBLIC) {   // P4 retype: the first door whose Type row offers another type; P5 delete: another door feature
      const rt = plan.find(e => e.kind === 'retype');
      for (const d of page.rows.filter(x => x.cls === 'IfcDoor' && !used.has(x.tag) && BEFORE[x.tag]).slice(0, 8)) {
        await sel(d.guid); const t = await typeOpts(); const alt = t && t.opts.find(o => o && o !== t.cur);
        if (alt) { rt.r = d; rt.want = alt; used.add(d.tag); break; }
      }
      say(`§W_RVT_HANDBACK pick kind=retype id=${rt.r ? rt.r.tag : 'NONE'} want=${rt.want} why=first IfcDoor whose Type row offers another type`);
      if (!rt.r) noPick.push('retype (no IfcDoor with a second type in its Type row)');
      plan.find(e => e.kind === 'delete').r = pick('delete', 'another IfcDoor feature', x => x.cls === 'IfcDoor' && x.feature);
    }
    const edits = plan.filter(e => e.r);
    for (const e of edits) {
      await sel(e.r.guid);
      if (e.kind === 'set_param') {
        let ok = true; try { await pg.waitForSelector(`#pp-rvt [data-rvt-input="${e.label}"]`, { timeout: 20000 }); } catch (x) { ok = false; }
        if (ok) { await pg.evaluate((l, v) => { document.querySelector(`#pp-rvt [data-rvt-input="${l}"]`).value = v; document.querySelector(`#pp-rvt [data-rvt-set="${l}"]`).click(); }, e.label, e.value); } else e.skipped = 'no Properties row ' + e.label;
      } else if (e.kind === 'move') await pg.evaluate(d => window.__commitMove(d[0], d[1], d[2]), e.d);
      else if (e.kind === 'retype') { const t = await typeOpts(); if (t && t.opts.includes(e.want)) await pg.evaluate(w => { document.querySelector('#pp-rvt [data-rvt-param="Type"] select').value = w; document.querySelector('#pp-rvt [data-rvt-settype]').click(); }, e.want); else e.skipped = 'no Type row'; }
      else if (e.kind === 'delete') await pg.evaluate(() => window.__deleteSelected());
      await new Promise(r => setTimeout(r, 2500));
      say(`§W_RVT_HANDBACK edit kind=${e.kind}${e.label ? ':' + e.label : ''} id=${e.r.tag} class=${e.r.cls}${e.skipped ? ' SKIPPED=' + e.skipped : ''}`);
    }
    const live = await pg.evaluate(() => window.Bonsai.oplog._rowsGet().all.filter(r => ['GEOM_PARAM', 'GEOM_MOVE', 'GEOM_DELETE'].includes(r.op.op_type) || (r.undone && r.op.op_type === 'GEOM_INSERT')).map(r => r.op.op_type + (r.undone ? ':undone' : '')));
    say('§W_RVT_HANDBACK edits ' + JSON.stringify(live));
    const saveBack = async () => {
      await pg.evaluate(p => { window.__rvtVaultPort = p; window.__rvtHandback = null; const o = document.getElementById('rvt-handback'); if (o) o.remove(); }, vport);
      await pg.evaluate(() => { const p = document.getElementById('m-export-panel'); if (!p || p.style.display === 'none') document.getElementById('b-export').click(); });
      await pg.waitForSelector('#m-export-panel .me-row[data-key="rvt"]', { timeout: 10000 });
      await pg.evaluate(() => document.querySelector('#m-export-panel .me-row[data-key="rvt"]').click());
      // §RVT-HANDBACK-ANY: the panel is drawn LAST on every path (written, nothing applicable, refused), so it is the completion signal
      await pg.waitForFunction(() => window.__rvtHandback && (window.__rvtHandback.reason || document.getElementById('rvt-handback')), { timeout: 600000 });
      await new Promise(r => setTimeout(r, 3000));
      return pg.evaluate(() => ({ hb: window.__rvtHandback, dom: Array.from(document.querySelectorAll('#rvt-handback .rvt-hb-row')).map(d => ({ status: d.getAttribute('data-status'), text: d.textContent })) }));
    };
    const r1 = await saveBack(), hb = r1.hb || {};
    say('§W_RVT_HANDBACK rows ' + JSON.stringify(hb.rows) + ' dom=' + r1.dom.length);
    const ap = (hb.rows || []).filter(r => r.status === 'applied'), ye = (hb.rows || []).filter(r => r.status !== 'applied');
    if (PUBLIC) {
      const has = re => ap.some(r => re.test(r.what)), yel = (re, why) => ye.some(r => re.test(r.what) && why.test(r.reason));
      check('H1 ROWS (pinned)', 'four kinds through ONE apply: Mark, wall move, door type written; the hosting wall\'s move YELLOW with the writer\'s reason, the door delete YELLOW with the table\'s; the panel shows the same rows',
        ap.length === 3 && has(/element 20898 = "W-01"/) && has(/^move of element 20847 by \(-0\.183, 0\.396, 0\.000\) m/) && has(/^type of element 20810 → .*2 Hour/) &&
        ye.length === 2 && yel(/^move of element 20897/, /^hosts_others:/) && yel(/^delete/, /^capability:untested$/) && r1.dom.length === 5 && r1.dom.filter(d => d.status === 'applied').length === 3,
        `applied=${JSON.stringify(ap.map(r => r.what))} yellow=${JSON.stringify(ye)} dom=${JSON.stringify(r1.dom.map(d => d.status))}`);
    }
    // H1 generic: what the control table + the writer's own rule say for each edit, one row per edit, nothing dropped
    const made = edits.filter(e => !e.skipped);
    const decs = await pg.evaluate(qs => { const rel = (/20\d\d/.exec(String((window.__rvtSource.meta || {}).revit || '')) || [null])[0];
      return qs.map(q => window.RvtCapability && window.__rvtCapTable ? window.RvtCapability.decide(window.__rvtCapTable, Object.assign(q, { revit_release: rel })) : null); },
      made.map(e => ({ op_kind: { set_param: 'GEOM_PARAM', move: 'GEOM_MOVE', retype: 'GEOM_RETYPE', delete: 'GEOM_DELETE' }[e.kind], element_class: e.r.cls, param: e.kind === 'set_param' ? { Mark: 'ALL_MODEL_MARK', Comments: 'ALL_MODEL_INSTANCE_COMMENTS' }[e.label] : null, engine: e.kind === 'set_param' ? 'rvtio' : 'rvt-vault' })));
    let rowsOk = (hb.rows || []).length === made.length && r1.dom.length === made.length;
    made.forEach((e, i) => {
      const d = decs[i], h = hostsOf(e.r.tag);
      e.expect = !d ? { status: '?' } : !d.apply ? { status: 'not applied', reason: d.reason } : (e.kind === 'move' && h > 0) ? { status: 'refused', reason: 'hosts_others:' + h } : { status: 'applied' };
      e.row = (hb.rows || []).find(r => (r.kind === e.kind && new RegExp('element ' + e.r.tag + '\\b').test(r.what)) || r.what === e.kind + ' on ' + e.r.guid.slice(0, 8));
      // RvtIO's own element-level refusal (ParameterWriter: an element owning more than one project record) is a legitimate YELLOW the table cannot hold; no other reason is
      // with the record count the call is PREDICTED (1 record → written, more → refused) and judged; without it either is accepted
      // RvtIO writes the parameter batch all or nothing (the instrument no longer retries op by op): one multi-record target refuses EVERY parameter op
      const batchMulti = REC && made.some((x, j) => x.kind === 'set_param' && decs[j] && decs[j].apply && recOf(x.r.tag) >= 2);
      if (e.kind === 'set_param' && e.expect.status === 'applied' && batchMulti) e.expect = { status: 'refused', reason: 'batch_refused (RvtIO writes all or nothing): error [unverified-parameter-storage]' };
      const engineRefusal = !REC && e.kind === 'set_param' && e.expect.status === 'applied' && !!e.row && e.row.status === 'refused' && /^(batch_refused \(RvtIO writes all or nothing\): )?error \[unverified-parameter-storage\]/.test(String(e.row.reason));
      const ok = !!e.row && ((e.row.status === e.expect.status && (!e.expect.reason || String(e.row.reason).indexOf(e.expect.reason) === 0)) || engineRefusal);
      if (!ok) rowsOk = false;
      say(`§W_RVT_HANDBACK expect kind=${e.kind}${e.label ? ':' + e.label : ''} id=${e.r.tag} class=${e.r.cls} records=${recOf(e.r.tag)} table=${d ? d.status + '/' + d.reason : 'none'} hosts=${h} expect=${e.expect.status}${e.expect.reason ? '(' + e.expect.reason + ')' : ''} got=${e.row ? e.row.status + (e.row.reason ? '(' + String(e.row.reason).slice(0, 40) + ')' : '') : 'MISSING'} ${ok ? 'ok' : 'MISMATCH'}`);
    });
    say('§W_RVT_HANDBACK not_offered n=' + noPick.length + ' ' + JSON.stringify(noPick));
    const sp = made.filter((e, i) => e.kind === 'set_param' && decs[i] && decs[i].apply);   // table-allowed, whatever the record count predicts
    const sp1 = sp.filter(e => recOf(e.r.tag) === 1), spM = sp.filter(e => recOf(e.r.tag) >= 2);
    if (REC) say(`§W_RVT_HANDBACK record_prediction single_record_written=${sp1.filter(e => e.row && e.row.status === 'applied').length}/${sp1.length} multi_record_refused=${spM.filter(e => e.row && e.row.status === 'refused').length}/${spM.length}`);
    say(`§W_RVT_HANDBACK set_param_table_allowed n=${sp.length} applied=${sp.filter(e => e.row && e.row.status === 'applied').length} rvtio_refused_multi_record=${sp.filter(e => e.row && e.row.status === 'refused').length}`);
    check('H1 ROWS', 'one row per edit (none silently dropped), each status + reason = the control table\'s call, the writer\'s hosts_others rule or RvtIO\'s named element refusal; the panel shows the same rows',
      made.length ? rowsOk : null, `edits=${made.length} rows=${(hb.rows || []).length} dom=${r1.dom.length} applied=${ap.length} yellow=${ye.length}`);
    const ed = path.join(OUT, STEM + '.edited.rvt'), rj = path.join(OUT, STEM + '.rvtdelta.result.json');
    const onDisk = fs.existsSync(ed) ? sha(ed) : null;
    if (!ap.length) check('H2 BYTES', 'the downloaded file is the very file the instrument wrote', null, 'no edit applied, no file written: nothing to judge');
    else check('H2 BYTES', 'the downloaded file is the very file the instrument wrote (sha256 on disk = output_sha256), result file downloaded',
      !!onDisk && onDisk === hb.output_sha256 && hb.download_sha256 === onDisk && fs.existsSync(rj), `on_disk=${onDisk && onDisk.slice(0, 12)} output_sha256=${(hb.output_sha256 || '').slice(0, 12)} result_json=${fs.existsSync(rj)}`);
    // H3 REOPEN, generic (§RVT-HANDBACK-ANY): the gate passes and the reader finds every APPLIED edit in the bytes and NO yellow one
    const BIMC = process.env.BIMC_DIR || path.join(process.env.HOME, 'bim-compiler'), GATE = path.join(BIMC, 'scripts/rvt_bridge/w_rvt_format_gate.py');
    if (onDisk && fs.existsSync(GATE)) {
      const g = cp.spawnSync('python3', ['-I', GATE, ed, path.join(OUT, 'gate')], { encoding: 'utf8', maxBuffer: 1 << 26 });
      const gv = ((g.stdout || '').match(/§RVT_GATE_VERDICT (\w+)/g) || []).pop() || '';
      const AFTER = dump(ed), n0 = Object.keys(BEFORE).length, n1 = Object.keys(AFTER).length;
      const judge = (AFTER, tagLog) => { let allOk = true; made.forEach(e => {
        const applied = e.row && e.row.status === 'applied', b = BEFORE[e.r.tag], a = AFTER[e.r.tag];
        let inBytes, d = '';
        if (e.kind === 'delete') { inBytes = !a; d = 'present=' + !!a; }
        else if (!a) { inBytes = null; d = 'element missing after'; }
        else if (e.kind === 'set_param') { const pid = { Mark: -1001203, Comments: -1010106 }[e.label]; const v = pv(a, pid); inBytes = v === e.value; d = `value=${JSON.stringify(v)} was=${JSON.stringify(pv(b, pid))}`; }
        else if (e.kind === 'retype') { const v = pv(a, -1002050); inBytes = String(v) === String(e.want); d = `type=${v} was=${pv(b, -1002050)}`; }
        else if (e.kind === 'move') { const ks = fv(b, 'm_wall_axis_start_x') != null ? [['m_wall_axis_start_x', 0], ['m_wall_axis_start_y', 1], ['m_wall_axis_end_x', 0], ['m_wall_axis_end_y', 1]] : [['m_locationX', 0], ['m_locationY', 1], ['m_locationZ', 2]];
          const dd = ks.map(([k, j]) => [fv(a, k) - fv(b, k), e.d[j] / FT]); inBytes = dd.every(([x, w]) => Math.abs(x - w) < 1e-3); const still = dd.every(([x]) => Math.abs(x) < 1e-6);
          if (!inBytes && !still) inBytes = 'partial'; d = 'moved_ft=' + JSON.stringify(dd.map(([x]) => +x.toFixed(4))) + ' want_ft=' + JSON.stringify(dd.map(([, w]) => +w.toFixed(4))) + ' trim_start ' + fv(b, 'm_wall_trim_start') + '->' + fv(a, 'm_wall_trim_start'); }
        const ok = inBytes === applied;
        if (!ok) allOk = false;
        if (tagLog) say(`§W_RVT_HANDBACK ${tagLog} kind=${e.kind}${e.label ? ':' + e.label : ''} id=${e.r.tag} row=${e.row ? e.row.status : 'MISSING'} in_bytes=${inBytes} ${d} ${ok ? 'ok' : 'WRONG'}`);
      }); return allOk; };
      let allOk = / PASS$/.test(gv) && n1 > 0 && judge(AFTER, 'reopen');
      // RED (§RVT-HANDBACK-ANY): the SAME judge over the untouched original must call every applied edit WRONG, else H3 could not fail
      const nApplied = made.filter(e => e.row && e.row.status === 'applied').length, redOk = nApplied > 0 && !judge(BEFORE, null);
      check('RED H3-ORIGINAL', 'the reopen judge run on the ORIGINAL file (no edit in it) reports the applied edits missing', nApplied ? redOk : null, `applied=${nApplied} judge_on_original=${redOk ? 'WRONG (as it must)' : 'ok (blind!)'}`);
      const wantN = n0 - made.filter(e => e.kind === 'delete' && e.row && e.row.status === 'applied').length;
      check('H3 REOPEN', 'the written file passes the format gate (incl. RvtIO save-as --check) and the reader finds every applied edit in its bytes and no yellow one',
        allOk && n1 === wantN, `${gv} elements ${n0}->${n1} (want ${wantN})`);
    } else check('H3 REOPEN', 'the written file carries the applied edits', null, onDisk ? 'no bim-compiler gate (BIMC_DIR)' : 'no file written');
    // RED (§RVT-PARITY step 2): the control table cannot load → nothing is written, the instrument (still running here) is never asked, the reason says so
    await pg.evaluate(() => { window.__origFetch = window.fetch; window.__rvtCapTable = null; window.fetch = (u, ...a) => /rvt_write_capability\.json/.test(String(u)) ? Promise.reject(new Error('blocked by the witness')) : window.__origFetch(u, ...a); });
    const beforeT = fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).length;
    const rT = await saveBack(), afterT = fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).length;
    await pg.evaluate(() => { window.fetch = window.__origFetch; });
    check('RED NO-TABLE', 'with the control table unreadable nothing is written and the reason says so (no table, no write)', rT.hb && rT.hb.reason === 'no_capability_table' && afterT === beforeT, `reason=${rT.hb && rT.hb.reason} files ${beforeT}->${afterT}`);
    // RED: instrument stopped
    // wait for the instrument's port to CLOSE, not a fixed 800 ms (that flaked 1 of 3 runs, 2026-12-18; RVT_LANE next 8)
    vault.kill();
    const refused = () => new Promise(r => { const c = net.connect(vport, '127.0.0.1'); c.on('connect', () => { c.destroy(); r(false); }); c.on('error', () => r(true)); });
    let closedAfter = -1;
    for (let t = 0; t < 100; t++) { if (await refused()) { closedAfter = t * 100; break; } await new Promise(r => setTimeout(r, 100)); }
    say(`§W_RVT_HANDBACK_PORT_CLOSED ms=${closedAfter}`);
    const before = fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).length;
    const r2 = await saveBack(), after = fs.readdirSync(OUT).filter(f => /\.(rvt|json)$/.test(f)).length;
    check('RED NO-INSTRUMENT', 'with the instrument stopped nothing is written and the reason says so', r2.hb && r2.hb.reason === 'no_instrument' && after === before, `reason=${r2.hb && r2.hb.reason} files ${before}->${after}`);
  } catch (e) { say('§W_RVT_HANDBACK_ERROR ' + (e && e.message)); fail++; }
  try { vault.kill(); } catch (e) { }
  logs.filter(l => /§RVT_(HANDBACK|PARAM_SET|OPEN_CONVERT|TYPE)|§RVTDELTA|PAGEERROR/.test(l)).slice(0, 24).forEach(l => say('  log: ' + l.slice(0, 300)));
  fs.readFileSync(path.join(OUT, 'vault.log'), 'utf8').split('\n').filter(l => /^§VAULT/.test(l)).forEach(l => say('  vault: ' + l));
  say(`§W_RVT_HANDBACK_VERDICT ${fail ? 'FAIL' : (inconclusive ? 'INCONCLUSIVE' : 'PASS')} fail=${fail} inconclusive=${inconclusive}`);
  process.exitCode = fail ? 1 : 0;
  await br.close(); server.close();
})();
