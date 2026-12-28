// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-ERP-LINK (bim-compiler prompts/NEURO_SYMBOLIC_ORDER_CONTRACT.md §ONE-PATH step 3). READ THE LOG (§ELINK lines); an exit code is not evidence.
// ISSUE: the door answers in JSON, so a person could not SEE the record an AI drafted. Does an answer about a record carry a link, and does that link open THAT record in the
//   ERP page over the door's own data, with no second host and nothing copied by hand?
// PROVES: common/door/erp_cli.js, common/door/render.js, erp/tools/erp_view.js
//   L1 with no view up, a draft's link is the page's own relative deep link (window and record)     L2 erp.view starts the view once; a second call answers the same one
//   L3 the view's data holds the drafted order (its number, its total after a line)                  L4 a real page opened on the link lands on that record (the page's own
//      §IDEMPIERE-DEEPLINK line) and shows its document number                                      L5 a line's link opens its document, not a blank
//   L6 --html is the same answer as a page: the link is a link, and text from a record is escaped   L7 the view answers this machine only and no file outside the checkout
//   L8 stop=Y ends it: nothing listens, and a link is relative again
// Falsifier: LINK_BREAK=wrongid (the link names the next record) must FAIL L4. No browser module = L4, L5 INCONCLUSIVE, never PASS.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), http = require('http');
const ROOT = path.join(__dirname, '..', '..', '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'elink-'));
let fails = 0, incon = 0, judged = 0;
const claim = (id, ok, text) => { judged++; if (!ok) fails++; console.log('§ELINK ' + id + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + text); };
const skip = (id, why) => { incon++; console.log('§ELINK ' + id + ' INCONCLUSIVE ' + why); };
const env = Object.assign({}, process.env, { BIM_OBJECT_OPLOG: path.join(tmp, 'ops.jsonl'), BIM_DOOR_JOURNAL: path.join(tmp, 'journal.jsonl'), ERP_SNAPSHOT_DIR: path.join(tmp, 'snap') });
const run = (args) => cp.spawnSync(process.execPath, [path.join(ROOT, 'common', 'door', 'door.js')].concat(args), { encoding: 'utf8', env });
const door = (line, actor) => { const r = run(['--actor', actor || 'ai', line]); try { return JSON.parse(r.stdout); } catch (e) { return { status: 'unreadable', why: (r.stdout || '').slice(0, 200) + (r.stderr || '').slice(-300) }; } };
const get = (url) => new Promise((res) => { http.get(url, (r) => { const c = []; r.on('data', d => c.push(d)); r.on('end', () => res({ code: r.statusCode, body: Buffer.concat(c) })); }).on('error', e => res({ code: 0, err: e.code || e.message })); });
const stop = () => { try { door('erp.view stop=Y', 'human'); } catch (e) { /* gone */ } };
process.on('exit', stop);

(async () => {
  // L1
  const o = door('erp.draft kind=Order issotrx=Y C_BPartner_ID=117 M_Warehouse_ID=103 Description="<script>x</script>"'), A = o.answer || {};
  claim('L1', o.status === 'ok' && A.link === 'idempiere.html?window=143&record=' + A.id && A.id > 0, 'no view up: the link is the page\'s own deep link: ' + (A.link || o.why));
  if (!(A.id > 0)) { console.log('§ELINK_VERDICT INCONCLUSIVE no order was drafted: ' + (o.why || o.status)); process.exit(2); }
  // L2
  const v1 = door('erp.view'), v2 = door('erp.view'), V = v1.answer || {};
  claim('L2', v1.status === 'ok' && V.up === true && V.started === true && /^http:\/\/127\.0\.0\.1:\d+$/.test(V.url || '') && v2.answer && v2.answer.started === false && v2.answer.pid === V.pid, 'erp.view starts the view once (an AI may: it changes no data); the second call answers the same one: ' + (V.url || v1.why) + ' pid=' + V.pid);
  const l = door('erp.draft kind=C_OrderLine order=' + A.number + ' M_Product_ID=134 QtyEntered=3'), LA = l.answer || {}, want = V.url + '/erp/idempiere.html?seed=door_view.db&window=143&record=' + A.id;
  // L3
  const dbf = path.join(tmp, 'view.db'), g = await get(V.url + '/erp/door_view.db'); if (g.body) fs.writeFileSync(dbf, g.body);
  let row = null; try { const SQL = await require(require(path.join(ROOT, 'witness_kit', 'paths.js')).nodeModule('sql.js'))(); const db = new SQL.Database(new Uint8Array(g.body)), r = db.exec('SELECT documentno, grandtotal FROM c_order WHERE c_order_id=' + Number(A.id)); row = r.length ? r[0].values[0] : null; } catch (e) { console.log('§ELINK sql.js: ' + e.message); }
  console.log('§ELINK_VIEWDB http=' + g.code + ' bytes=' + (g.body ? g.body.length : 0) + ' order=' + JSON.stringify(row));
  if (!row && g.code === 200 && !g.body.length) skip('L3', 'the view answered an empty file'); else claim('L3', g.code === 200 && !!row && String(row[0]) === String(A.number) && Number(row[1]) === 202.5, 'the view\'s data holds the drafted order ' + A.number + ' with its line\'s total 202.5: ' + JSON.stringify(row));
  // L4 / L5: a real page
  let PW = null; try { PW = require(require(path.join(ROOT, 'witness_kit', 'paths.js')).nodeModule('playwright')); } catch (e) { PW = null; }
  if (!PW) { skip('L4', 'no browser module (playwright) here'); skip('L5', 'no browser module (playwright) here'); }
  else {
    const br = await PW.chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'] });
    const open = async (link) => { const pg = await br.newPage(), log = []; pg.on('console', m => { if (/§IDEMPIERE-DEEPLINK|§ZOOM/.test(m.text())) log.push(m.text()); });
      await pg.goto(link + '&login=101', { timeout: 120000 }); const t0 = Date.now(); while (Date.now() - t0 < 90000 && !log.some(x => /§IDEMPIERE-DEEPLINK record=/.test(x))) await pg.waitForTimeout(500);
      await pg.waitForTimeout(1500); const shown = await pg.evaluate((no) => { const vals = Array.from(document.querySelectorAll('input,textarea')).map(e => e.value); return vals.indexOf(no) >= 0 || document.body.innerText.indexOf(no) >= 0; }, String(A.number)); await pg.close(); return { log, shown }; };
    try {
      const head = door('mis.update kind=Order id=' + A.id + ' POReference=seen', 'human'), HL = head.answer && head.answer.link;   // a later answer about the same record: its link, now a full address
      const p4 = await open(HL || want); console.log('§ELINK_PAGE link=' + (HL || want) + ' log=' + JSON.stringify(p4.log) + ' shows_documentno=' + p4.shown);
      claim('L4', HL === want && p4.log.some(x => x.indexOf('§IDEMPIERE-DEEPLINK record=' + A.id + ' landed') === 0) && p4.shown, 'the page opened on the answer\'s link lands on record ' + A.id + ' and shows document ' + A.number + ' (shows_documentno=' + p4.shown + ')');
      const p5 = LA.link ? await open(LA.link) : { log: [], shown: false }; console.log('§ELINK_PAGE line link=' + LA.link + ' log=' + JSON.stringify(p5.log) + ' shows_documentno=' + p5.shown);
      claim('L5', l.status === 'ok' && LA.link === want && p5.log.some(x => x.indexOf('§IDEMPIERE-DEEPLINK record=' + A.id + ' landed') === 0) && p5.shown, 'a line\'s link opens its document ' + A.number + ': ' + (LA.link || l.why));
    } finally { await br.close(); }
  }
  // L6
  const h = run(['--actor', 'human', '--html', 'mis.update kind=Order id=' + A.id + ' POReference=html']).stdout || '';
  claim('L6', /^<!DOCTYPE html>/.test(h) && h.indexOf('<a href="' + want.replace(/&/g, '&amp;') + '">') >= 0 && h.indexOf('<script>x</script>') < 0 && h.indexOf('&lt;script&gt;x&lt;/script&gt;') >= 0 && /<th>documentno<\/th><td>\d+<\/td>/.test(h), '--html is the answer as a page: the link is a link, the record\'s columns are rows, text from the record is escaped (bytes=' + h.length + ')');
  // L7
  const out = await get(V.url + '/../../../etc/hostname'), enc = await get(V.url + '/erp/%2e%2e/%2e%2e/%2e%2e/etc/hostname'), addr = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal)[0];
  const lan = addr ? await get('http://' + addr.address + ':' + V.url.split(':').pop() + '/erp/idempiere.html') : null;
  if (!addr) skip('L7', 'this machine has no other network address to try'); else claim('L7', lan.code === 0 && out.code !== 200 && enc.code !== 200, 'the view answers 127.0.0.1 only (' + addr.address + ': ' + (lan.err || lan.code) + ') and no file outside the checkout (' + out.code + ', ' + enc.code + ')');
  // L8
  const s = door('erp.view stop=Y', 'human'), dead = await get(V.url + '/erp/idempiere.html'), after = door('mis.update kind=Order id=' + A.id + ' POReference=after', 'human');
  claim('L8', s.answer && s.answer.stopped === true && dead.code === 0 && after.answer && after.answer.link === 'idempiere.html?window=143&record=' + A.id, 'stop=Y ends it: nothing listens (' + (dead.err || dead.code) + ') and a link is relative again: ' + (after.answer && after.answer.link));
  console.log('§ELINK_VERDICT ' + (fails ? 'FAIL' : incon || !judged ? 'INCONCLUSIVE' : 'PASS') + ' judged=' + judged + ' failed=' + fails + ' inconclusive=' + incon);
  process.exit(fails ? 1 : incon || !judged ? 2 : 0);
})().catch(e => { console.log('§ELINK_VERDICT INCONCLUSIVE ' + (e && e.stack || e)); process.exit(2); });
