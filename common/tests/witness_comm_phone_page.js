#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
/**
 * witness_comm_phone_page.js — W-PHONE-PAGE. Spec: bim-compiler prompts/TEAMWORK_FRAMEWORK.md §12.13.
 * The user's own laptop + phone test, rehearsed with REAL clicks on common/comm/comm_phone.html: a desktop context
 * ("laptop") and an emulated Pixel 7 context ("phone"), separate storage, real GitHub pipe (red1oon/bim-teams-pipe,
 * token from `gh auth token` TYPED into the token field). Every step is a button press a person would make.
 *   §PHONE-PAIR     — phone joins by the invite link, shows a code; laptop sees the SAME code in its requests and approves.
 *   §PHONE-SYNC     — an order made on the phone appears on the laptop after visits; an edit on the laptop reaches the phone.
 *   §PHONE-CONFLICT — both edit the same order without visiting in between → both screens show the conflict, total kept.
 *   §PHONE-RESUME   — reloading the phone keeps its device code, team and orders (IndexedDB), no re-pairing.
 *   §PHONE-EARLY    — while loading, buttons are disabled and progress shows; once ready Save works (the user hit "doesn't react").
 *   §PHONE-SLIM     — the page never downloads the 27 MB erp/ad_seed.db; it loads the 154 KB access_seed.sql (§SEED-EQ).
 *   §PHONE-ROLE     — the phone is approved as role 103 (GardenWorld User): its order for Store Central (org 12) is REFUSED on
 *                     both devices with canUpdate's reason, the author sees why, and the order is not on the laptop.
 *   §PHONE-STARTOVER— Start over (tapped twice) leaves the space and keeps the device code, for a clean film take.
 *   §PHONE-NOERR    — zero page errors.
 *   --opaque       — §PHONE-OPAQUE: the whole scenario above with the Private relay switch ticked on the laptop; the phone joins by the longer invite (space.J) and is shown the 6-digit code; then the REAL repo is inspected:
 *                     no branch or tree path carries a device kid, every blob is 16,384 bytes, no blob holds a kid, 'device ' or 'dh_jwk' in the clear.
 * Cleans up its GitHub branches. Run: node common/tests/witness_comm_phone_page.js 2>&1 | tee /tmp/witness_comm_phone_page.log
 */
'use strict';
var path = require('path'), http = require('http'), fs = require('fs'), cp = require('child_process');
var ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.db': 'application/octet-stream' };
function reqPw() { try { return require('playwright'); } catch (e) { return require('/home/red1/bim-ootb/tests/node_modules/playwright'); } }
var TOKEN = cp.execSync('gh auth token', { encoding: 'utf8' }).trim();
var PB = null; try { PB = JSON.parse(fs.readFileSync(require('os').homedir() + '/.config/bim-teams/postbox.json', 'utf8')); } catch (e) {}   // optional: the Gmail visit log
var fails = 0, judged = 0, errors = 0, OPAQUE = process.argv.indexOf('--opaque') >= 0, lanes = [];   // --opaque: the same real-click scenario with the Private relay switch on (ERPSecurity §25); lanes = the opaque branch names to clean up
function verdict(ok, label, detail) { judged++; if (!ok) fails++; console.log('   ' + (ok ? '🟢' : '🔴') + ' ' + label + (detail ? ' — ' + detail : '')); }
async function gh(method, p) { var r = await fetch('https://api.github.com/repos/red1oon/bim-teams-pipe' + p, { method: method, headers: { 'Authorization': 'Bearer ' + TOKEN, 'Accept': 'application/vnd.github+json' } }); return r.status; }

(async function () {
  console.log('═══ W-PHONE-PAGE — laptop + phone, real clicks, real GitHub (TEAMWORK_FRAMEWORK §12.13) ═══\n');
  var server = http.createServer(function (req, res) { var f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0].split('#')[0]));
    if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise(function (r) { server.listen(0, '127.0.0.1', r); });
  var url = 'http://127.0.0.1:' + server.address().port + '/common/comm/comm_phone.html?gap=5000';
  var pw = reqPw(), browser = await pw.chromium.launch({ args: ['--disable-gpu'] }), kids = [];
  try {
    var lap = await (await browser.newContext()).newPage(), ph = await (await browser.newContext(pw.devices['Pixel 7'])).newPage();
    var seedReqs = { big: 0, slim: 0 };
    [lap, ph].forEach(function (p) { p.on('request', function (r) { if (/ad_seed\.db/.test(r.url())) seedReqs.big++; if (/access_seed\.sql/.test(r.url())) seedReqs.slim++; }); });
    [['laptop', lap], ['phone', ph]].forEach(function (x) { x[1].on('console', function (m) { if (/§PHONE|§COMM_SYNC|🔴/.test(m.text())) console.log('     [' + x[0] + '] ' + m.text()); });
      x[1].on('pageerror', function (e) { errors++; console.log('     [' + x[0] + '] 🔴 pageerror ' + e.message); }); });
    async function ready(p) { await p.waitForSelector('body[data-ready="1"]', { timeout: 90000 }); }
    async function press(p, sel) { await p.click(sel); await ready(p); }
    async function token(p) { await ready(p); await p.fill('#token', TOKEN); if (PB) { await p.fill('#pb-url', PB.url); await p.fill('#pb-secret', PB.secret); } await press(p, '#b-token'); }
    var notes = [], phOpq = []; [lap, ph].forEach(function (p) { p.on('console', function (m) { var t = m.text(); if (/§PHONE_NOTE/.test(t)) notes.push(t); }); });
    ph.on('console', function (m) { var t = m.text(), q = /§PHONE_OPQ opened=(\d+)/.exec(t); if (q) phOpq.push(Number(q[1])); });

    async function laneOf(p) { return p.evaluate(function () { return new Promise(function (res) { var r = indexedDB.open('comm_phone', 1);
      r.onsuccess = function () { var q = r.result.transaction('kv').objectStore('kv').get('cfg'); q.onsuccess = function () { res(q.result && q.result.lane); }; }; }); }); }
    async function kidOf(p) { return p.evaluate(function () { return new Promise(function (res) { var r = indexedDB.open('comm_phone', 1);
      r.onsuccess = function () { var q = r.result.transaction('kv').objectStore('kv').get('device'); q.onsuccess = function () { res(q.result && q.result.kid); }; }; }); }); }
    console.log('\n§PHONE-EARLY');
    var early = await (await browser.newContext()).newPage(); early.on('pageerror', function (e) { errors++; console.log('     [early] 🔴 pageerror ' + e.message); });
    // the slim seed loads in milliseconds, so the loading state is held open for 2 s here to judge it (only in this context)
    await early.route('**/access_seed.sql', async function (route) { await new Promise(function (r) { setTimeout(r, 2000); }); await route.continue(); });
    await early.goto(url, { waitUntil: 'domcontentloaded' });
    var dis = await early.$eval('#b-token', function (b) { return b.disabled; }), prog = await early.isVisible('#boot');
    await ready(early);
    var en = await early.$eval('#b-token', function (b) { return !b.disabled; }), progGone = !(await early.isVisible('#boot'));
    await early.fill('#token', 'github_pat_EARLY'); await press(early, '#b-token');
    var saved = await early.isVisible('#s-space');
    verdict(dis && prog && en && progGone && saved, 'while loading: Save disabled + progress shown; when ready: enabled, progress gone, Save works',
      'disabled=' + dis + ' progress=' + prog + ' enabled-after=' + en + ' progress-gone=' + progGone + ' saved=' + saved);
    await early.context().close();

    await lap.goto(url); await token(lap); kids.push(await kidOf(lap)); if (OPAQUE) await lap.check('#opaque'); await press(lap, '#b-found'); if (OPAQUE) lanes.push(await laneOf(lap));
    var invite = await lap.inputValue('#invite-link'), kidL = await lap.evaluate(function () { return document.getElementById('status').textContent; });
    console.log('   §PHONE laptop founded; invite link = …' + invite.slice(-20));
    await ph.goto(invite.replace(/^https?:\/\/[^/]+/, 'http://127.0.0.1:' + server.address().port).replace('#', '?gap=5000#')); await token(ph); kids.push(await kidOf(ph));
    var preset = await ph.inputValue('#invite'); await press(ph, '#b-join'); if (OPAQUE) lanes.push(await laneOf(ph));
    var code = (await ph.textContent('#mycode')).trim();
    console.log('   §PHONE phone joined (invite prefilled from link: ' + (preset.length === (OPAQUE ? 87 : 64)) + ', ' + preset.length + ' characters), code ' + code);

    console.log('\n§PHONE-PAIR');
    await press(lap, '#b-requests');
    var codes = await lap.$$eval('#requests .request .code', function (els) { return els.map(function (e) { return e.textContent.trim(); }); });
    verdict(codes.length === 1 && codes[0] === code, 'the laptop lists exactly the phone\'s code ' + code + ' (requests from other spaces ignored)', codes.join(','));
    await lap.selectOption('#requests .request:has-text("' + code + '") .req-role', '103');          // approve the phone as GardenWorld User
    await lap.click('#requests .request:has-text("' + code + '") .b-approve'); await ready(lap);
    await press(ph, '#b-visit');
    var st = await ph.textContent('#pair-state');
    verdict(/enrolled/.test(st) && await ph.isVisible('#s-work'), 'after one visit the phone says it is in the team and shows Work', st.trim());

    console.log('\n§PHONE-SYNC');
    await press(ph, '#b-new'); await press(ph, '#b-visit'); await press(lap, '#b-visit');
    var lapOrders = await lap.$$eval('#orders .row b', function (e) { return e.map(function (x) { return x.textContent; }); });
    verdict(lapOrders.length === 1 && /^O-/.test(lapOrders[0]), 'the phone\'s order appears on the laptop', lapOrders.join(','));
    await lap.fill('#orders .row input', '150'); await press(lap, '#orders .row .b-save'); await press(lap, '#b-visit'); await press(ph, '#b-visit');
    var phTot = (await ph.textContent('#orders .row .tot')).trim();
    verdict(phTot === '150', 'the laptop\'s edit (150) reaches the phone', 'phone shows ' + phTot);

    var opsBefore = await lap.evaluate(function () { return document.getElementById('delivery').textContent; });
    await press(lap, '#orders .row .b-save');                                    // Save without changing the number
    var opsAfter = await lap.evaluate(function () { return document.getElementById('delivery').textContent; });
    var cur = await lap.$eval('#orders .row', function (r) { return getComputedStyle(r.querySelector('button')).cursor; });
    verdict(/my ops (\d+)/.exec(opsBefore)[1] === /my ops (\d+)/.exec(opsAfter)[1], 'a Save that changes nothing writes no op', opsBefore.match(/my ops \d+/) + ' → ' + opsAfter.match(/my ops \d+/));
    verdict(cur === 'pointer', 'buttons show the hand pointer', 'cursor=' + cur);

    console.log('\n§PHONE-CONFLICT');
    await lap.fill('#orders .row input', '200'); await press(lap, '#orders .row .b-save');
    await ph.fill('#orders .row input', '300'); await press(ph, '#orders .row .b-save');
    await press(lap, '#b-visit'); await press(ph, '#b-visit'); await press(lap, '#b-visit');
    var cL = await lap.$$eval('.conflict', function (e) { return e.map(function (x) { return x.textContent; }); }), cP = await ph.$$eval('.conflict', function (e) { return e.map(function (x) { return x.textContent; }); });
    var tL = (await lap.textContent('#orders .row .tot')).trim(), tP = (await ph.textContent('#orders .row .tot')).trim();
    console.log('   §PHONE conflict laptop=' + JSON.stringify(cL) + ' total=' + tL + '  phone=' + JSON.stringify(cP) + ' total=' + tP);
    verdict(cL.length === 1 && cP.length === 1 && /200/.test(cL[0]) && /300/.test(cL[0]), 'both screens show one conflict naming 200 and 300');
    verdict(tL === '150' && tP === '150', 'both keep the last agreed total (150)', tL + '/' + tP);

    console.log('\n§PHONE-ROLE');
    await ph.selectOption('#new-org', '12'); await press(ph, '#b-new'); await press(ph, '#b-visit'); await press(lap, '#b-visit'); await press(ph, '#b-visit');
    var refusedPh = await ph.$$eval('.refused', function (e) { return e.map(function (x) { return x.textContent; }); });
    var lapNames = await lap.$$eval('#orders .row b', function (e) { return e.map(function (x) { return x.textContent; }); });
    console.log('   §PHONE refused on phone: ' + JSON.stringify(refusedPh) + '   laptop orders: ' + lapNames.join(','));
    verdict(refusedPh.length === 1 && /Store Central/.test(refusedPh[0]) && /access:missing=W/.test(refusedPh[0]), 'the phone (role 103) is told its Store Central order was refused, and why');
    verdict(lapNames.length === 1, 'the refused order is not on the laptop (only the allowed one is)', lapNames.join(','));
    var phOrg = await ph.$eval('#orders .row .mut', function (e) { return e.textContent; });
    verdict(/HQ/.test(phOrg), 'the allowed order shows its organisation (HQ)', phOrg);

    console.log('\n§PHONE-RESUME');
    var codeBefore = code; await ph.reload(); await ready(ph);
    var codeAfter = (await ph.textContent('#mycode')).trim(), ordersAfter = await ph.$$eval('#orders .row', function (e) { return e.length; });
    verdict(codeAfter === codeBefore && ordersAfter === 1 && await ph.isVisible('#s-work'), 'after a reload the phone keeps its code, team and order', codeAfter + ' orders=' + ordersAfter);
    if (OPAQUE) {            // F1 (ERPSecurity §30): the reload above must open only NEW objects; a reload that has lost the name map is the control
      var openedBefore = phOpq[phOpq.length - 1] || 0; await press(ph, '#b-visit'); var openedKept = phOpq[phOpq.length - 1];
      await ph.evaluate(function () { return new Promise(function (res) { var r = indexedDB.open('comm_phone', 1); r.onsuccess = function () { var tx = r.result.transaction('kv', 'readwrite'), st = tx.objectStore('kv'), q = st.openKeyCursor(); q.onsuccess = function () { var c = q.result; if (c) { if (String(c.key).indexOf('names:') === 0) st.delete(c.key); c.continue(); } }; tx.oncomplete = function () { res(); }; }; }); });
      await ph.reload(); await ready(ph); await press(ph, '#b-visit'); var openedLost = phOpq[phOpq.length - 1];
      console.log('   §PHONE name map: objects opened before the reload ' + openedBefore + ', after a reload that kept the map ' + openedKept + ', after a reload that lost it ' + openedLost);
      verdict(openedBefore >= 4 && openedKept <= 3 && openedLost >= Math.round(openedBefore * 0.8), 'a reload that keeps the saved name map opens only new objects (' + openedKept + ' against ' + openedBefore + '); the same reload with the map cleared opens them all again (' + openedLost + ')', 'before ' + openedBefore + ', kept ' + openedKept + ', lost ' + openedLost);
    }
    var dl = (await lap.textContent('#delivery')).trim(); console.log('   §PHONE laptop delivery: ' + dl);
    console.log('\n§PHONE-VISITLOG');
    if (!PB) console.log('   ⚪ INCONCLUSIVE — no ~/.config/bim-teams/postbox.json, visit log not judged');
    else {
      var okN = notes.filter(function (t) { return /§PHONE_NOTE ok /.test(t); }), bad = notes.filter(function (t) { return /failed/.test(t); });
      var lg = await (await fetch(PB.url + '?secret=' + encodeURIComponent(PB.secret) + '&max=40', { redirect: 'follow' })).json();
      var subs = (lg.entries || []).map(function (e) { return e.subject; }), mine = okN.map(function (t) { return t.replace(/^.*§PHONE_NOTE ok /, '').replace(/ \(confirmed.*$/, ''); });
      console.log('   §PHONE visit notes ok=' + okN.length + ' failed=' + bad.length + (bad[0] ? ' first failure: ' + bad[0].slice(0, 120) : ''));
      verdict(okN.length >= 8 && !bad.length, 'every visit from BOTH browsers left a note in the Gmail log', 'ok=' + okN.length + ' failed=' + bad.length);
      verdict(mine.every(function (m) { return subs.indexOf(m) >= 0; }), 'each note the page reported is really in the log (read back by subject + note id)');
    }

    console.log('\n§PHONE-SLIM');
    console.log('   §PHONE seed requests: ad_seed.db=' + seedReqs.big + ' access_seed.sql=' + seedReqs.slim);
    verdict(seedReqs.big === 0 && seedReqs.slim >= 2, 'no device downloaded the 27 MB seed; both loaded the slim one', JSON.stringify(seedReqs));

    if (OPAQUE) {
      console.log('\n§PHONE-OPAQUE');
      var spaceId = /#join=([0-9a-f]{64})/.exec(invite)[1], Jtxt = invite.split('.').pop(), br = [], paths = [], sizes = new Set(), clear = 0, blobs = 0;
      for (var ln of lanes) { var rf = await (await fetch('https://api.github.com/repos/red1oon/bim-teams-pipe/git/ref/heads/dev/' + ln, { headers: { 'Authorization': 'Bearer ' + TOKEN, 'Accept': 'application/vnd.github+json' } })).json();
        if (!rf.object) { continue; } br.push('dev/' + ln);
        var cm = await (await fetch('https://api.github.com/repos/red1oon/bim-teams-pipe/git/commits/' + rf.object.sha, { headers: { 'Authorization': 'Bearer ' + TOKEN } })).json();
        var tr = await (await fetch('https://api.github.com/repos/red1oon/bim-teams-pipe/git/trees/' + cm.tree.sha + '?recursive=1', { headers: { 'Authorization': 'Bearer ' + TOKEN } })).json();
        for (var en of (tr.tree || []).filter(function (x) { return x.type === 'blob' && x.path.indexOf('s/' + spaceId + '/') === 0; })) { paths.push(en.path); sizes.add(en.size); blobs++;
          var bl = await (await fetch('https://api.github.com/repos/red1oon/bim-teams-pipe/git/blobs/' + en.sha, { headers: { 'Authorization': 'Bearer ' + TOKEN } })).json(), raw = Buffer.from(bl.content, 'base64').toString('latin1');
          if (kids.some(function (k) { return raw.indexOf(k) >= 0; }) || raw.indexOf('device ') >= 0 || raw.indexOf('dh_jwk') >= 0 || raw.indexOf(Jtxt) >= 0) clear++; } }
      var pathLeak = paths.filter(function (x) { return !new RegExp('^s/' + spaceId + '/x/[0-9a-f]{64}$').test(x) || kids.some(function (k) { return x.indexOf(k) >= 0; }) || x.indexOf(Jtxt) >= 0; }).length, brLeak = br.filter(function (x) { return kids.some(function (k) { return x.indexOf(k) >= 0; }); }).length;
      console.log('   §PHONE opaque carrier: lane branches found=' + br.length + ' blobs=' + blobs + ' distinct sizes=' + Array.from(sizes).join(',') + ' path leaks=' + pathLeak + ' branch leaks=' + brLeak + ' blobs with plaintext=' + clear);
      verdict(br.length === 2 && blobs >= 4, 'the real repo holds both devices\' opaque lanes with objects in them (not an empty check)', 'lanes ' + br.length + ', blobs ' + blobs);
      verdict(pathLeak === 0 && brLeak === 0, 'no tree path and no branch name carries a device kid, the invite secret, or anything but s/<space>/x/<64 hex>', 'path leaks ' + pathLeak + ', branch leaks ' + brLeak);
      verdict(sizes.size === 1 && sizes.has(16384), 'every object on the carrier is exactly 16,384 bytes', Array.from(sizes).join(','));
      verdict(clear === 0, 'no object holds a device kid, the words "device " or "dh_jwk", or the invite secret in the clear (the join request is sealed)', 'blobs with plaintext ' + clear);
    }
    console.log('\n§PHONE-STARTOVER');
    var codeL = (await lap.textContent('#status')).match(/device (\S+)/)[1];
    await lap.click('#b-reset'); var armedTxt = await lap.textContent('#b-reset'); await press(lap, '#b-reset');
    var spaceShown = await lap.isVisible('#s-space'), pairHidden = !(await lap.isVisible('#s-pair')), codeL2 = (await lap.textContent('#status')).match(/device (\S+)/)[1];
    verdict(/Tap again/.test(armedTxt) && spaceShown && pairHidden && codeL2 === codeL, 'Start over needs two taps, returns to step 2, keeps the device code', armedTxt + ' · ' + codeL + '→' + codeL2);

    console.log('\n§PHONE-NOERR'); verdict(errors === 0, 'zero page errors on both devices', 'errors=' + errors);
  } finally {
    await browser.close(); server.close();
    for (var k of (OPAQUE ? lanes.filter(Boolean) : kids)) console.log('   §PHONE cleanup dev/' + k + ' → ' + await gh('DELETE', '/git/refs/heads/dev/' + k));
  }
  console.log('\n──────────────────────────────────────────────');
  console.log('§W-PHONE-PAGE ' + (fails || !judged ? (judged ? 'FAIL' : 'INCONCLUSIVE') : 'PASS') + ' judged=' + judged + ' fails=' + fails);
  process.exit(fails || !judged ? 1 : 0);
})().catch(function (e) { console.log('🔴 CRASH ' + (e && e.stack || e)); process.exit(2); });
