#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-LINK-BASE (bim-compiler prompts/datacentre_cabling.md §B9 K6, K7 and §B10 P3, P4). READ THE LOG (viewer/tests/logs/witness_link_base.log); an exit code is not evidence.
// PROVES: viewer/link_base.js the version a link names and the asking for it, viewer/scene.js keepModel and the record kept beside a model, viewer/main.js a link with an identity is checked before anything opens
// ISSUE it proves or disproves: "the contractor's phone holds last week's model, he taps the line of today's sheet, and the phone lights a cable where it no longer runs; or it fetches a hundred megabytes nobody agreed to".
//   K6 a device that holds the model the link names (same identity) lights the line's cable, asks nothing and fetches nothing; also after the Viewer has saved into that model, and after the address began to serve a newer one
//   K7 a device that holds another version, or none: nothing is lit, not one byte of a model is fetched, and it says so and ASKS. By address: yes fetches it, keeps it in the place of the old one, and the cable is lit; no is no.
//      Without an address: it asks for the file; a file of another version is refused and nothing of it is kept; the right one, whatever its name, is kept and the cable is lit
//   K7 an address that serves yet another version is refused, and the model this device held stays
// Method: two versions of the made-up file of common/tests/cabling_fixture.js, walked and saved by the shipped modules; a server of this file's own on this machine; a phone's screen, one browser profile a device, real taps, a real file choice.
//   What is kept is read back from the browser's own store and its SHA-256 worked out here. Requests for the model are counted by the server's own log, as the browser sent them.
// Red controls, run every time, each MUST make its own check fail: oldlights (the identity is not compared: an old model lights the cable) · noask (it fetches without a yes)
// INCONCLUSIVE, never PASS: the page never ready, no followed cable, a red control that could not be put in. Env: LOAD_MS
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const P = require('../../witness_kit/paths.js'), { serveBuilding } = require('../../witness_kit/serve.js'), { noDrawing } = require('../../witness_kit/no_drawing.js');
const LOGF = path.join(__dirname, 'logs', 'witness_link_base.log'); fs.mkdirSync(path.dirname(LOGF), { recursive: true }); fs.writeFileSync(LOGF, '');
const say = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); }, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), LOAD_MS = +(process.env.LOAD_MS || 90000), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'link-base-'));
let pass = 0, fail = 0, unsure = 0;
const end = (v) => { fs.rmSync(TMP, { recursive: true, force: true }); say('§W_LINK_BASE pass=' + pass + ' fail=' + fail + ' unsure=' + unsure + ' verdict=' + v); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2); };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' }, sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const BREAKS = { oldlights: ['if (id === want) {', 'if (id) {', 'K7 another version'], noask: ["      if (!own) return card(", '      if (!own) return yes(); if (!own) return card(', 'K7 another version'] };

(async () => {
  let SQL, chromium; try { SQL = await require(P.nodeModule('sql.js'))(); chromium = require(P.nodeModule('playwright')).chromium; } catch (e) { say(e.message); end('INCONCLUSIVE'); }
  const M = require('../../common/cabling_model.js'); globalThis.CablingModel = M; const E = require('../../modeller/cable_elements.js'), fx = require('../../common/tests/cabling_fixture.js').build(SQL);
  const made = (more) => { const db = new SQL.Database(Uint8Array.from(fx.bytes)); if (more) db.run("UPDATE elements_meta SET storey = 'Level 1 rev " + more + "'"); const m = M.read(db), s = M.defaults(), w = M.walk(m, s, []), r = m.runs.map((x) => M.follow(m, w, x, s)); M.write(db, m, r, s, w); E.write(db, m, r, s); const b = Buffer.from(db.export()); db.close(); return { b, id: sha(b), ok: r.some((x, i) => m.runs[i].id === 'U1' && !x.why) }; };
  const old = made(1), now = made(2), newer = made(3); if (!now.ok || new Set([old.id, now.id, newer.id]).size !== 3) { unsure++; say('  INCONCLUSIVE no followed cable, or the versions are one file'); end('INCONCLUSIVE'); }
  const file = path.join(TMP, 'Trays.db'), put = (v) => fs.writeFileSync(file, v.b); put(now);
  const env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS; const browser = await chromium.launch({ headless: true, env, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), srv = await serveBuilding(file, { log: () => {} });
  const FIND = 'find=' + encodeURIComponent(JSON.stringify(['CABLE:Pulling\u001fCable U1\u001f'])), web = (v) => srv.base + '/viewer/viewer.html?' + FIND + '&dbhash=' + v.id + '&dbname=Trays.db&db=' + srv.url, local = (v) => srv.base + '/viewer/viewer.html?' + FIND + '&dbhash=' + v.id + '&dbname=Trays.db';
  let quiet = false, failed = []; const ok = (label, v, d) => { if (!v) failed.push(label); if (quiet) return v; if (v) pass++; else fail++; say('  ' + (v ? 'PASS ' : 'FAIL ') + label + (d ? ' — ' + d : '')); return v; };

  /** One device: a browser profile of its own, which keeps what it has kept from one address to the next. */
  async function device(brk) {
    const ctx = await browser.newContext(PHONE), d = { ctx, cons: [], got: 0, put: false }; if (brk) await ctx.route((u) => u.pathname.endsWith('/viewer/link_base.js'), (r) => { d.put = true; r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(P.ootb('viewer', 'link_base.js'), 'utf8').replace(BREAKS[brk][0], () => BREAKS[brk][1]) }); });
    const p = d.page = await ctx.newPage(); await noDrawing(p); p.on('console', (m) => d.cons.push(m.text())); p.on('pageerror', (e) => { d.cons.push('[pageerror] ' + e.message); if (!brk) { fail++; say('  FAIL [pageerror] ' + e.message); } }); p.on('request', (r) => { if (r.method() === 'GET' && new URL(r.url()).pathname === srv.url) d.got++; });
    /** Opens an address (or waits after a tap) until the cable is shown, or the app asks, or the model stands. */
    d.settle = async (from, what) => { for (const t = Date.now() + LOAD_MS; Date.now() < t;) { if (d.cons.slice(from).some((x) => what.test(x))) { await sleep(900); return true; } await sleep(200); } throw new Error('the page did not come to ' + what + ' in ' + LOAD_MS + ' ms'); };
    d.open = async (url, what) => { const from = d.cons.length; d.got = 0; await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await d.settle(from, what); await sleep(600); };
    d.see = () => p.evaluate(() => { const c = document.getElementById('link-base'), w = document.getElementById('cable-way'), A = window.APP; let line = 0; if (A.scene) A.scene.traverse((m) => { if (m.userData && m.userData._routeOwner === 'cable' && m.type === 'Line') line++; }); return { ask: c ? Array.from(c.children).map((x) => x.textContent).filter(Boolean) : [], buttons: c ? Array.from(c.querySelectorAll('button')).map((b) => b.id) : [], lit: (A.focusedGuids || []).join(), card: !!w && w.style.display !== 'none', line, model: !!A.db }; });
    d.kept = async () => { const r = await p.evaluate(async () => { const db = await APP.openCacheDB(), st = db.transaction(APP.CACHE_STORE, 'readonly').objectStore(APP.CACHE_STORE), all = (q) => new Promise((ok) => { q.onsuccess = () => ok(q.result); }), ks = await all(st.getAllKeys()), out = []; for (const k of ks) { const b = await all(db.transaction(APP.CACHE_STORE, 'readonly').objectStore(APP.CACHE_STORE).get(k)); if (/Trays/.test(k)) out.push([k, Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b))).map((x) => x.toString(16).padStart(2, '0')).join('')]); } return out; }); return r; };
    d.tap = async (id) => { const b = await p.evaluate((i) => { const r = document.getElementById(i).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id); await p.touchscreen.tap(b[0], b[1]); }; return d;
  }
  const LIT = /§CABLE_WAY open=cable_U1 shown=1/, ASK = /§LINK_BASE ask=/, lights = (s) => s.lit === 'cable_U1' && s.card && s.line === 1 && !s.ask.length, dark = (s) => !s.lit && !s.card && !s.line && !s.model;
  const standing = async (d) => { await d.page.waitForFunction(() => !!(window.APP && APP.db && APP.streaming === false && Object.keys(APP.guidMap || {}).length), null, { timeout: LOAD_MS }); await sleep(800); };

  /** A device with another version, by address. The part the red controls are run on. */
  async function older(brk) {
    const d = await device(brk); put(old); await d.page.goto(srv.page('viewer/viewer.html'), { waitUntil: 'domcontentloaded' }); await standing(d); const before = await d.kept(); put(now);
    await d.open(web(now), /§LINK_BASE ask=|§CABLE_WAY open=|§LINK_BASE answer=/); await sleep(1500); const a = await d.see();
    ok('K7 another version held: nothing lit, nothing fetched, and it asks', dark(a) && d.got === 0 && a.buttons.join() === 'link-base-yes,link-base-no' && a.ask[0] === 'This device holds another version of Trays.' && a.ask[1] === 'A newer model is needed. Fetch it now?', JSON.stringify(a.ask.slice(0, 2)) + ' fetched=' + d.got);
    if (brk) { if (!d.put) throw new Error('the broken file was never asked for'); await d.ctx.close(); return; }
    ok('K7 it holds the old one, by its bytes', before.length === 1 && before[0][1] === old.id, 'kept=' + before.length);
    const from = d.cons.length; await d.tap('link-base-yes'); await d.settle(from, LIT); const b = await d.see(), k = await d.kept(); ok('K7 yes: fetched once, kept in the place of the old one, and the cable is lit', lights(b) && d.got === 1 && k.length === 1 && k[0][1] === now.id, 'fetched=' + d.got + ' kept=' + k.length);
    await d.open(web(now), LIT); ok('K6 the same link again: lit, nothing asked, nothing fetched', lights(await d.see()) && d.got === 0, 'fetched=' + d.got);
    await d.page.evaluate(async () => { const key = window.DbResolve.cacheKey(APP.DB_URL, APP.PROD_BASE), db = await APP.openCacheDB(); APP.db.run('CREATE TABLE saved_here (a)'); const b = APP.db.export(); await new Promise((r) => { const tx = db.transaction(APP.CACHE_STORE, 'readwrite'); tx.objectStore(APP.CACHE_STORE).put(b.buffer, key); tx.oncomplete = r; }); await APP.markEdited(key); });
    await d.open(web(now), LIT); ok('K6 the Viewer has saved into it since: still that model, lit', lights(await d.see()) && d.got === 0 && (await d.kept())[0][1] !== now.id);
    put(newer); await d.open(web(now), LIT); ok('K6 the address serves a newer one by now: the one the link names stays and is lit', lights(await d.see()) && d.got === 0, 'fetched=' + d.got);
    const was = (await d.kept())[0][1]; await d.open(web(old), ASK); const f2 = d.cons.length; await d.tap('link-base-yes'); await d.settle(f2, /§LINK_BASE refused=web/); const c = await d.see(); ok('K7 the address serves yet another version: refused in words, nothing lit, the model held stays', dark(c) && /another version than the one this link names/.test(c.ask[0]) && (await d.kept())[0][1] === was, JSON.stringify(c.ask[0])); put(now); await d.ctx.close();
  }
  async function none() {
    const d = await device(); await d.open(web(now), ASK); const a = await d.see(); ok('K7 no model held: nothing lit, nothing fetched, and it asks', dark(a) && d.got === 0 && a.ask[0] === 'This device does not hold Trays yet.' && a.ask[1] === 'The model is needed. Fetch it now?' && a.buttons.length === 2, JSON.stringify(a.ask.slice(0, 2)));
    const from = d.cons.length; await d.tap('link-base-no'); await d.settle(from, /§LINK_BASE answer=no/); const b = await d.see(); ok('K7 no is no: nothing lit, nothing fetched, nothing kept, and it says what that means', dark(b) && d.got === 0 && !b.buttons.length && !(await d.kept()).length && /Nothing was changed/.test(b.ask[0]), JSON.stringify(b.ask[0])); await d.ctx.close();
  }
  async function byFile() {
    const d = await device(), choose = async (name, v) => { const f = path.join(TMP, name); fs.writeFileSync(f, v.b); const [c] = await Promise.all([d.page.waitForEvent('filechooser', { timeout: 15000 }), d.tap('link-base-open')]); await c.setFiles(f); };
    await d.page.addInitScript(() => { delete window.showOpenFilePicker; });      // a phone has no such picker; the headless browser does, and nobody can answer it
    await d.open(local(now), ASK); const a = await d.see(); ok('K7 no address in the link: it asks for the file, and offers to open one', dark(a) && a.ask[0] === 'This device does not hold Trays yet.' && /^Ask the person who sent this link for the model's file, and save it on this device\./.test(a.ask[1]) && a.buttons.join() === 'link-base-open,link-base-no', JSON.stringify(a.ask.slice(0, 2)));
    let from = d.cons.length; await choose('Trays.db.old.db', old); await d.settle(from, /§LINK_BASE refused=file/); const b = await d.see(); ok('K7 a file of another version: refused in words, nothing lit, nothing of it kept', dark(b) && b.ask[0] === 'That file is not the version this link names. It was not opened.' && b.buttons.length === 2 && !(await d.kept()).length, JSON.stringify(b.ask[0]));
    from = d.cons.length; await choose('Trays (1).db', now); await d.settle(from, LIT); const c = await d.see(), k = await d.kept(); ok('K7 the right file, renamed by whatever carried it: kept under the model\'s own name, and the cable is lit', lights(c) && k.length === 1 && k[0][0] === 'import://Trays.db/v0' && k[0][1] === now.id, k.map((x) => x[0]).join());
    await d.open(local(now), LIT); ok('K6 the same link again, without an address: lit, nothing asked', lights(await d.see()) && d.got === 0); await d.ctx.close();
  }
  async function plain() { const d = await device(), asked = []; d.page.on('request', (r) => { if (/link_base|file_store/.test(r.url())) asked.push(r.url()); }); await d.page.goto(srv.page('viewer/viewer.html', FIND), { waitUntil: 'domcontentloaded' }); await standing(d); ok('K6 a link without an identity opens as before, with nothing more loaded', !asked.length && (await d.see()).model, 'files=' + asked.length); await d.ctx.close(); }

  for (const [n, f] of [['older', older], ['none', none], ['by file', byFile], ['plain', plain]]) try { await f(); } catch (e) { unsure++; say('  INCONCLUSIVE ' + n + ' — ' + String(e.message).split('\n')[0]); }
  for (const b of Object.keys(BREAKS)) { if (fs.readFileSync(P.ootb('viewer', 'link_base.js'), 'utf8').split(BREAKS[b][0]).length !== 2) { unsure++; say('  INCONCLUSIVE RED ' + b + ' — the broken text is not in link_base.js once'); continue; } quiet = true; failed = []; let bad = null; try { await older(b); } catch (e) { bad = String(e.message).split('\n')[0]; } quiet = false; put(now);
    if (bad) { unsure++; say('  INCONCLUSIVE RED ' + b + ' — ' + bad); } else ok('RED ' + b + ' is caught by "' + BREAKS[b][2] + '"', failed.some((l) => l.startsWith(BREAKS[b][2])), 'failed: ' + (failed.join('; ') || 'nothing')); }
  await srv.close(); await browser.close(); end(fail ? 'FAIL' : unsure || !pass ? 'INCONCLUSIVE' : 'PASS');
})().catch((e) => { say('  ERROR ' + String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); end('INCONCLUSIVE'); });
