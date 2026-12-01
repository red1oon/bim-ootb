#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-EINV-QR (bim-compiler prompts/EINVOICE_MY.md §17 E5 SPEC). READ THE LOG: every verdict is a §EINV-QR-<case> line; the exit code is not the evidence. INCONCLUSIVE when nothing judged.
// THE ISSUE it proves or disproves: a firm's OWN printed sales invoice carries LHDN's QR exactly when LHDN's rule calls for it (G v4.8 §2.4.4: the visual shared with the buyer embeds the QR of the
//   validation link) - only for its own individual e-invoice that is Valid (or rejection-requested), never for a cancelled one (words instead), never on a receipt inside a consolidated e-invoice or a
//   purchase invoice; the QR the host draws decodes (jsQR, vendored) to the validation link rebuilt from the register, which our own reader (pdf/code_formats.js) recognises; and the print
//   contribution is GENERIC (Stop removes it, no contributor = the receipt unchanged, no LHDN word in the generic code). Q1..Q3 = §17.2's claims; the page arm is W-EINV-SHELL-LIVE L10.
// Command: node erp/tests/witness_einv_qr.js        (EINV_MUTANTS=1 adds the mutant sweep)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), url = require('url'), crypto = require('crypto');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP0 = path.join(__dirname, '..'), ROOT = path.join(ERP0, '..'), MIRROR = process.env.EINV_MIRROR || '', MUTANT = process.env.EINV_MUTANT || '', W = MIRROR || ERP0;
const SQLJS = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
const say = (s) => process.stdout.write(s + '\n'), CASES = {}, ALL = { judged: 0, failed: 0 }, J = JSON.stringify;
const _log = console.log; console.log = function () { const s = Array.prototype.join.call(arguments, ' '); if (/§PRINT-CONTRIB-REG/.test(s) && !MUTANT) _log('    ' + s); };
function check(cs, key, rule, ok, info) { const c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §EINV-QR-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 700))); }
function verdict(cs) { const c = CASES[cs] || { judged: 0, failed: 0 }, v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS'; say('§EINV-QR-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, rule, fn) { try { await fn(); } catch (e) { check(cs, 'threw', rule, false, String(e && (e.stack || e.message)).slice(0, 500)); } }
const A0 = require(path.join(ERP0, 'ad_callout.js')); A0.Env.setEdge({ nowMs: () => Date.UTC(2026, 11, 1, 3, 4, 5), uuid: () => crypto.randomUUID(), perfMs: () => 0 });

(async function main() {
  const SQL = await require(SQLJS)({ locateFile: (f) => path.join(SQLJS, 'dist', f) }), db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP0, 'ad_seed.db'))));
  fs.readFileSync(path.join(ERP0, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* as the page */ } });
  const K = require(path.join(ERP0, 'ws_kernel.js')), k = K.build(db), ML = k.ML, AP = require(path.join(ERP0, 'ad_process.js')), MV = require(path.join(ERP0, 'ad_modelval.js')), PR = require(path.join(ERP0, 'plugin_registry.js'));
  require(path.join(ERP0, 'plugin_overlay.js')); const PP = global.window.PluginPrint, RPT = require(path.join(ERP0, 'report_overlay.js'));   // an engine file: a mutant of it is written in place and restored
  const q = (s, p) => k.q(s, p || []), S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:einv-qr' };
  const host = { engineVersion: '1.0.0', db: { query: q, run: (s, p) => db.run(s, p || []) }, ops: { append: () => 1 }, process: AP, docAction: ML, modelval: MV, print: PP,
    import: (u) => import(/^file:/.test(u) ? u : url.pathToFileURL(path.resolve(W, 'plugins', u)).href) };
  const reg = PR.create(host), ID = 'org.kernel.einvoice-my'; await reg.installBundle('einvoice_my.mjs'); await reg.startBundle(ID); await reg.need({ table: 'c_invoice' });
  const RULES = JSON.parse(fs.readFileSync(path.join(W, 'einvoice/my/lhdn_rules.json'), 'utf8'));
  const who = PP.contributors('c_invoice').filter((x) => x.id === 'lhdn-qr')[0];
  say('§EINV-QR-LOAD mutant=' + (MUTANT || 'none') + ' contributor=' + !!who);
  // the register rows, through the model layer: one per case, each linked to an invoice id by its source row
  const U = (i) => 'QRCASEUUID' + String(i).padStart(14, '0'), L = (i) => 'QRCASELONGID' + String(i).padStart(20, '0');
  const CASE = [['va', { status: 'VA', issotrx: 'Y', isconsolidated: 'N', datevalidated: '2026-11-20 10:00:00', validationurl: 'https://evil.example/not-the-link' }], ['rj', { status: 'RJ', issotrx: 'Y', isconsolidated: 'N' }],
    ['ca', { status: 'CA', issotrx: 'Y', isconsolidated: 'N' }], ['cons', { status: 'VA', issotrx: 'Y', isconsolidated: 'Y' }], ['received', { status: 'VA', issotrx: 'N', isconsolidated: 'N' }],
    ['fi', { status: 'FI', issotrx: 'Y', isconsolidated: 'N' }], ['iv', { status: 'IV', issotrx: 'Y', isconsolidated: 'N' }], ['old', { status: 'VA', issotrx: null, isconsolidated: 'N' }]];
  const INV = {}, trx = new ML.Trx(k.q, Object.assign(k.env(S), { noPost: true }));
  CASE.forEach(([key, f], i) => { const e = ML.newRecord(trx, 'lhdn_einvoice', Object.assign({ ad_client_id: 11, ad_org_id: 11, documentno: 'QR-' + key, dockind: '01', uuid: U(i), longid: L(i), c_currency_id: 301 }, f)).saveEx();
    INV[key] = 990000 + i; ML.newRecord(trx, 'lhdn_einvoicesource', { ad_client_id: 11, ad_org_id: 11, lhdn_einvoice_id: e.id(), ad_table_id: 318, record_id: INV[key], receiptno: 'R' + i }).saveEx(); });
  k.commit(S, trx.groupOps(), { ws: 'einv-qr' });
  const blockOf = (key) => (who ? who.block({ table: 'c_invoice', id: key === 'none' ? 999999 : INV[key] }, q) : 'NO-CONTRIBUTOR');
  const link = (i) => RULES.portalBaseUrl.value + U(i) + '/share/' + L(i);

  // Q1 BLOCK
  await guard('Q1', 'which invoices carry the block', async () => {
    const b = {}; CASE.forEach(([key]) => { b[key] = blockOf(key); }); b.none = blockOf('none');
    say('§EINV-QR-Q1 ' + Object.keys(b).map((kk) => kk + '=' + (b[kk] ? (b[kk].qr ? 'QR' : 'words') : 'none')).join(' '));
    check('Q1', 'valid', 'our own individual e-invoice, Valid: a block with the UUID, the validation time, "Status Valid" and the QR = the validation link', !!b.va && b.va.qr === link(0) && b.va.lines.indexOf('UUID ' + U(0)) >= 0 && b.va.lines.some((l) => /^Validated 2026-11-20 10:00:00/.test(l)) && b.va.lines.indexOf('Status Valid') >= 0, b.va);
    check('Q1', 'rejection', 'rejection requested (still valid until cancelled, G §2.3.6): the same block with a QR, the status said', !!b.rj && b.rj.qr === link(1) && b.rj.lines.some((l) => /rejection/.test(l)), b.rj);
    check('Q1', 'cancelled', 'CANCELLED: a block with the words "cancelled with LHDN" and NO QR (a QR must never make it look valid)', !!b.ca && b.ca.qr == null && b.ca.lines.some((l) => /cancelled with LHDN/.test(l)), b.ca);
    check('Q1', 'none', 'no block for a receipt in a CONSOLIDATED e-invoice, a RECEIVED (purchase) one, a Filed / Invalid one, or an invoice in no e-invoice', b.cons === null && b.received === null && b.fi === null && b.iv === null && b.none === null, { cons: b.cons, received: b.received, fi: b.fi, iv: b.iv, none: b.none });
    check('Q1', 'old-row', 'a row filed before E4b (no IsSOTrx) counts as issued: it gets its block', !!b.old && b.old.qr === link(7), b.old);
  });
  // Q2 ROUND TRIP: the QR the host draws (qrcode.min.js level M, as report_overlay.js qrImg) decoded by jsQR = the link; our reader recognises it
  await guard('Q2', 'the QR reads back', async () => {
    const b = blockOf('va'); if (!b || !b.qr) { check('Q2', 'block', 'the Valid case has a QR', false, b); return; }
    const QR = require(path.join(ERP0, 'qrcode.min.js')), c = QR(0, 'M'); c.addData(String(b.qr)); c.make();
    const n = c.getModuleCount(), scale = 4, margin = 8, size = n * scale + margin * 2, px = new Uint8ClampedArray(size * size * 4).fill(255);
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (c.isDark(r, col)) for (let y = 0; y < scale; y++) for (let x = 0; x < scale; x++) { const o = ((margin + r * scale + y) * size + margin + col * scale + x) * 4; px[o] = px[o + 1] = px[o + 2] = 0; }
    const jsQR = require(path.join(ROOT, 'pdf/lib/jsqr/jsQR.js')), got = jsQR(px, size, size), CF = require(path.join(ROOT, 'pdf/code_formats.js')), dec = got ? CF.decode(new TextEncoder().encode(got.data)) : null;
    say('§EINV-QR-Q2 modules=' + n + ' decoded=' + J(got && got.data) + ' format=' + (dec && dec.id) + ' facts=' + J(dec && dec.facts));
    check('Q2', 'decode', 'jsQR (vendored) decodes the drawn QR to exactly the validation link ' + link(0) + ' (rebuilt, NOT the stored free text "https://evil.example/...")', !!got && got.data === link(0), got && got.data);
    check('Q2', 'reader', 'our own reader (pdf/code_formats.js) recognises it as a MyInvois link with that UUID and long id on the production portal', !!dec && dec.id === 'myinvois' && dec.facts && dec.facts.uuid === U(0) && dec.facts.longId === L(0) && dec.facts.portal === 'production', dec);
    const html = RPT.contribHtml([Object.assign({ by: 'lhdn-qr' }, b)], (t) => 'data:image/gif;base64,AAAA#' + t.length);
    check('Q2', 'html', 'the receipt\'s block HTML carries the image with data-qr = the link, the title and the caption', /<img alt="QR" data-qr="https:\/\/myinvois\.hasil\.gov\.my\/QRCASEUUID/.test(html) && /LHDN e-Invoice/.test(html) && /Scan to verify on the MyInvois Portal/.test(html), html.slice(0, 300));
  });
  // Q3 GENERIC
  await guard('Q3', 'the print contribution is generic', async () => {
    check('Q3', 'empty', 'no contributor -> the receipt gains nothing (contribHtml([]) is the empty string)', RPT.contribHtml([], () => 'x') === '', RPT.contribHtml([], () => 'x'));
    const ro = fs.readFileSync(path.join(ERP0, 'report_overlay.js'), 'utf8'), po = fs.readFileSync(path.join(ERP0, 'plugin_overlay.js'), 'utf8');
    const blk = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); return i >= 0 && j > i ? src.slice(i, j) : ''; };
    const gen = blk(ro, '// contribHtml(blocks, qrImg)', 'var CORE = {') + blk(ro, '// the contributors of this table', 'function wirePrintButton') + blk(po, '// the PRINT CONTRIBUTIONS', 'global.PluginEngine');
    const named = (gen.replace(/the e-invoice lane file/g, '').match(/lhdn|myinvois|einvoice|LHDN_/gi) || []);
    check('Q3', 'no-lhdn', 'the generic print code (' + gen.length + ' chars) names no LHDN word', gen.length > 800 && !named.length, named);
    check('Q3', 'asked', 'the receipt\'s render asks the contributors after its totals (render calls contribHtml(contribBlocks(rec), qrImg))', /h \+= contribHtml\(contribBlocks\(rec\), qrImg\);/.test(blk(ro, '  function render(db, rec)', 'function wirePrintButton')), null);
    await reg.stopBundle(ID); const left = PP.contributors('c_invoice').length;
    check('Q3', 'stop', 'Stop removes the plugin\'s contributor (' + left + ' left)', left === 0, left);
  });

  const cs = ['Q1', 'Q2', 'Q3'].map(verdict), v = !ALL.judged ? 'INCONCLUSIVE' : cs.some((x) => x === 'FAIL') ? 'FAIL' : cs.some((x) => x === 'INCONCLUSIVE') ? 'INCONCLUSIVE' : 'PASS';
  say('§EINV-QR verdict=' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (MUTANT ? ' mutant=' + MUTANT : ''));
  if (process.env.EINV_MUTANTS === '1' && !MUTANT) {
    const MUT = [['MQ1-cancelled-given-qr', 'Q1', 'einvoice/my/lhdn_print.mjs', "'This e-invoice was cancelled with LHDN.'], qr: null, caption: null };", "'This e-invoice was cancelled with LHDN.'], qr: rules.portalBaseUrl.value + einv.uuid + '/share/' + einv.longid, caption: null };"],
      ['MQ2-consolidated-given-block', 'Q1', 'einvoice/my/lhdn_print.mjs', " || String(einv.isconsolidated) === 'Y'", ''],
      ['MQ3-stored-url-used', 'Q2', 'einvoice/my/lhdn_print.mjs', "qr: rules.portalBaseUrl.value + einv.uuid + '/share/' + einv.longid, caption: 'Scan", "qr: einv.validationurl, caption: 'Scan"],
      ['MQ4-receipt-not-asking', 'Q3', 'report_overlay.js', 'h += contribHtml(contribBlocks(rec), qrImg);', '']];
    let killed = 0;
    for (const [m, cs1, file, from, to] of MUT) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'einvqr-'));
      fs.mkdirSync(path.join(dir, 'plugins'), { recursive: true }); fs.copyFileSync(path.join(ERP0, 'plugins/einvoice_my.mjs'), path.join(dir, 'plugins/einvoice_my.mjs')); fs.copyFileSync(path.join(ERP0, 'bigdecimal.js'), path.join(dir, 'bigdecimal.js'));
      fs.cpSync(path.join(ERP0, 'einvoice'), path.join(dir, 'einvoice'), { recursive: true });
      const engine = file === 'report_overlay.js', target = engine ? path.join(ERP0, 'report_overlay.js') : path.join(dir, file), orig = fs.readFileSync(target, 'utf8'), n = orig.split(from).length - 1;
      if (n !== 1) { say('§EINV-QR-MUTANT ' + m + ' NOT-APPLIED occurrences=' + n); fs.rmSync(dir, { recursive: true, force: true }); continue; }
      fs.writeFileSync(target, orig.replace(from, to));
      let o = ''; try { o = cp.execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { EINV_MUTANT: m, EINV_MIRROR: dir, EINV_MUTANTS: '' }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { o = String(e.stdout || ''); }
      finally { if (engine) fs.writeFileSync(target, orig); }   // the engine file is restored byte for byte
      const line = (o.match(new RegExp('§EINV-QR-' + cs1 + ' verdict=\\S+.*')) || [''])[0], kd = /verdict=FAIL/.test(line); if (kd) killed++;
      say('§EINV-QR-MUTANT ' + m + ' target=' + cs1 + ' ' + (kd ? 'KILLED' : 'SURVIVED') + ' child="' + line + '"'); fs.rmSync(dir, { recursive: true, force: true }); }
    say('§EINV-QR-MUTANTS killed=' + killed + ' of=' + MUT.length + ' verdict=' + (killed === MUT.length ? 'PASS' : 'FAIL')); if (killed !== MUT.length) process.exitCode = 1; }
  if (v !== 'PASS') process.exitCode = 1;
})().catch((e) => { say('§EINV-QR verdict=FAIL crashed=' + (e && e.stack)); process.exitCode = 1; });
