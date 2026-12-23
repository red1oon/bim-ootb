#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-HELP-HOVER (bim-compiler prompts/VOCAB_MESSAGE_CATALOG.md §7.2: edge drawer tabs + hover help). READ THE LOG: every verdict is a log line; the exit code is not the evidence.
//   INCONCLUSIVE, never PASS, when no field / menu entry / titled element could be hovered.
// THE ISSUE (owner 2026-12-03): the Help panel followed only keyboard focus, and the two side panels had no always-visible control to scroll them off and on. Judged in the REAL page with a REAL pointer
//   (Playwright mouse moves), by numbers: panel markup vs an independent SQL expectation, and bounding-box widths. No picture is evidence.
// Cases: H1a field hover = the focus rendering (X of N sampled fields) · H1b menu entry hover = its dictionary Name/Description/Help · H1c a titled element's title, HTML-escaped · H1d leaving restores the
//   focus rendering · H1e hidden panel = no work · D1a left tab · D1b right tab (also from hidden) · D1c tabs visible in every state. Falsifier: FH_BREAK=nohover (no listener) must FAIL H1a-c.
// Command: node erp/tests/witness_help_hover.js 2>&1 | tee /tmp/doctor_logs/help_hover.log
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { kit, ROOT } = require('../../common/door/tests/_kit');
const k = kit('W-HELP-HOVER'), ERP = path.join(ROOT, 'erp'), BREAK = process.env.FH_BREAK || '';
const PW = [process.env.PW, path.join(ROOT, 'tests', 'node_modules', 'playwright'), path.join(os.homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright')].find((p) => p && fs.existsSync(p));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain' };
function serve() {
  const s = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/idempiere.html';
    fs.readFile(path.join(ERP, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); });
  return new Promise((r) => s.listen(0, () => r(s)));
}
async function landed(page) {
  const ready = () => page.waitForFunction(() => window.__idmpFieldHelp && window.__idmpFieldHelp.menu().windows.length > 0 && document.getElementById('idmp-help-tooltip'), null, { timeout: 30000 });
  await ready().catch(async () => { const u = await page.$('#idmp-login-users .idmp-login-user:not(.disabled)'); if (u) { await u.click(); const b = await page.$('#idmp-login-ok'); if (b) await b.click(); } await ready(); });
}
const PAGE_EXPECT = `(function(){
  window.__fhq = function (sql) { var r = window.__idmpDb.exec(sql); if (!r.length) return []; return r[0].values.map(function (v) { var o = {}; r[0].columns.forEach(function (c, i) { o[c] = v[i]; }); return o; }); };
  window.__esc = function (v) { var s = v == null ? '' : String(v); return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  window.__fhExpect = function (hdr, d, h, esc) { var s = function (x) { x = x == null ? '' : String(x); return esc ? window.__esc(x) : x; }; hdr = s(hdr); d = s(d); h = s(h);
    var m = '<div class="help-content"><p><strong>' + hdr + '</strong></p>'; if (d.trim().length > 0) m += '<p><i>' + d + '</i></p>'; if (h.trim().length > 0) m += '<p>' + h + '</p>';
    var x = document.createElement('div'); x.innerHTML = m + '</div>'; return x.innerHTML; };
})();`;
const tip = (page) => page.evaluate(() => document.getElementById('idmp-help-tooltip').innerHTML);
const W = (ms) => new Promise((r) => setTimeout(r, ms));

(async function main() {
  if (!PW) { k.incon('ALL', 'playwright not found'); return k.end(); }
  const { chromium } = require(PW), srv = await serve(), port = srv.address().port, b = await chromium.launch({ headless: true }), page = await b.newPage({ viewport: { width: 1280, height: 800 } });
  if (BREAK) await page.addInitScript((v) => { window.__FH_BREAK = v; }, BREAK);
  const hov = []; page.on('console', (m) => { const t = m.text(); if (/^§FIELD_HELP hover=|^§FRAME click/.test(t)) hov.push(t); });
  try {
    await page.goto('http://localhost:' + port + '/idempiere.html?seed=ad_seed.db&login=GardenAdmin&window=143', { waitUntil: 'networkidle', timeout: 60000 });
    await landed(page); await page.evaluate(PAGE_EXPECT);
    await page.waitForSelector('#idmp-toolbar [data-tb="new"]', { timeout: 15000 }).catch(() => {}); await page.click('#idmp-toolbar [data-tb="new"]').catch(() => {});
    await page.waitForSelector('#idmp-inline-mount .cfrow', { timeout: 10000 }).catch(() => {});
    const idle = await tip(page);
    // ── H1a: real pointer over the label of sampled inline fields; expectation from SQL (independent of FieldHelp) ──
    const rows = await page.evaluate(() => { var st = window.__idmpHowto && window.__idmpHowto.state ? window.__idmpHowto.state() : null, ow = st && st.win != null ? Number(st.win) : null, out = [];
      document.querySelectorAll('#idmp-inline-mount .cfrow[data-row]').forEach(function (row, i) { var lb = row.querySelector('.cfl'); if (!lb || !lb.offsetParent) return;
        var t = String(row.getAttribute('data-ad-table')).toLowerCase().replace(/'/g, "''"), c = String(row.getAttribute('data-row')).toLowerCase().replace(/'/g, "''");
        var r = ow == null ? null : window.__fhq("SELECT f.name nm, f.description d, f.help h FROM ad_field f JOIN ad_column c ON c.ad_column_id=f.ad_column_id JOIN ad_tab tb ON tb.ad_tab_id=f.ad_tab_id JOIN ad_table tt ON tt.ad_table_id=tb.ad_table_id WHERE lower(tt.tablename)='" + t + "' AND lower(c.columnname)='" + c + "' AND f.isactive='Y' AND tb.ad_window_id=" + ow + " ORDER BY tb.tablevel, tb.seqno LIMIT 1")[0];
        if (r) { lb.setAttribute('data-hv', String(i)); out.push({ i: i, want: window.__fhExpect(r.nm, r.d, r.h) }); } }); return out; });
    let okA = 0; const sample = rows.slice(0, 6), badA = [];
    for (const r of sample) { await page.hover('#idmp-inline-mount [data-hv="' + r.i + '"]'); await W(260); const got = await tip(page); if (got === r.want) okA++; else if (badA.length < 2) badA.push(JSON.stringify(got.slice(0, 80)) + ' want ' + JSON.stringify(r.want.slice(0, 80))); }
    k.L('H1a inline fields available=' + rows.length + ' sampled=' + sample.length + ' ok=' + okA);
    if (!sample.length) k.incon('H1a', 'VACUOUS: no inline field to hover'); else k.chk('H1a hovering a field puts its Tool Tip (header/description/help) in the panel, as focus would (' + okA + ' of ' + sample.length + ')', okA === sample.length, badA.join(' | '));
    // ── H1b: a menu entry: open the first folder, hover its first visible leaf with a dictionary description ──
    await page.click('#idmp-menubtn');   // the tree is the Menu button's popup
    await page.evaluate(() => { var f = document.querySelector('#idmp-tree .idmp-row:not(.leaf)'); if (f && !f.parentNode.classList.contains('open')) f.click(); });
    await W(200);
    const leaf = await page.evaluate(() => { var rs = document.querySelectorAll('#idmp-tree .idmp-row'), pick = null;
      for (var i = 0; i < rs.length && !pick; i++) { var r = rs[i]; if (!r.offsetParent) continue; var id = Number(r.dataset.menuId);
        var q = window.__fhq("SELECT m.description d, w.description wd, w.help wh, p.description pd, p.help ph FROM ad_menu m LEFT JOIN ad_window w ON w.ad_window_id=m.ad_window_id LEFT JOIN ad_process p ON p.ad_process_id=m.ad_process_id WHERE m.ad_menu_id=" + id)[0];
        var d = q && (q.d || q.wd || q.pd), h = q && (q.wh || q.ph); if (q && d) { r.setAttribute('data-hv', 'menu'); pick = { want: window.__fhExpect(r.querySelector('.nm').textContent, d, h, true), name: r.querySelector('.nm').textContent, leaf: r.classList.contains('leaf') }; } }
      return pick; });
    if (!leaf) k.incon('H1b', 'VACUOUS: no visible menu entry with a dictionary description');
    else { await page.hover('#idmp-tree [data-hv="menu"]'); await W(260); const got = await tip(page); k.L('H1b menu entry ' + JSON.stringify(leaf.name) + ' leaf=' + leaf.leaf);
      k.chk('H1b hovering a menu entry shows its dictionary Name / Description / Help', got === leaf.want, JSON.stringify(got.slice(0, 120)) + ' want ' + JSON.stringify(leaf.want.slice(0, 120))); }
    // ── H1c: any titled element; a title with markup is shown as text ──
    await page.evaluate(() => { var s = document.createElement('span'); s.id = 'hv-x'; s.title = '<b>bold</b> & more'; s.textContent = 'probe'; s.style.cssText = 'position:fixed;left:40%;top:60%;padding:8px;background:#fff;z-index:99999'; document.body.appendChild(s); });
    await page.keyboard.press('Escape'); await page.hover('#hv-x'); await W(260);
    const c1 = await page.evaluate(() => { var t = document.getElementById('idmp-help-tooltip'); return { hasB: !!t.querySelector('b'), text: t.textContent }; });
    k.chk('H1c a titled element: its title is shown, HTML-escaped (no <b> element, the characters are there)', !c1.hasB && c1.text.indexOf('<b>bold</b> & more') >= 0 && c1.text.indexOf('probe') >= 0, JSON.stringify(c1));
    await page.hover('#idmp-menubtn'); await W(260);
    const c2 = await page.evaluate(() => document.getElementById('idmp-help-tooltip').textContent);
    k.chk('H1c an icon-only button shows its title as the header', /Menu/.test(c2), JSON.stringify(c2));
    // ── H1d: leave -> the focus rendering returns (nothing was focused: the idle line) ──
    await page.evaluate(() => { var x = document.getElementById('hv-x'); if (x) x.remove(); (document.activeElement || document.body).blur && (document.activeElement || document.body).blur(); });
    await page.mouse.move(700, 790); await W(700);
    const back = await tip(page);
    k.chk('H1d after the pointer leaves, the panel is back to the focus rendering (PlaceCursorIntoField)', back === idle, JSON.stringify(back.slice(0, 100)) + ' want ' + JSON.stringify(idle.slice(0, 100)));
    // ── D1: edge tabs, by numbers ──
    const geo = () => page.evaluate(() => { var r = function (id) { var e = document.getElementById(id), b = e.getBoundingClientRect(); return { w: Math.round(b.width), l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), vis: !!e.offsetParent || getComputedStyle(e).position === 'fixed' }; };
      return { main: r('idmp-main'), menu: r('idmp-menu'), help: r('idmp-help'), L: r('idmp-tab-left'), R: r(getComputedStyle(document.getElementById('idmp-help-btn')).display !== 'none' ? 'idmp-help-btn' : 'idmp-tab-right'), vw: innerWidth, vh: innerHeight, collapsed: document.body.classList.contains('idmp-menu-collapsed'), helpShown: getComputedStyle(document.getElementById('idmp-help')).display !== 'none' }; });
    const inView = (g) => [g.L, g.R].every((t) => t.w > 0 && t.b > t.t && t.l >= 0 && t.r <= g.vw && t.t >= 0 && t.b <= g.vh);
    const s0 = await geo(); let tabsOk = inView(s0);
    await page.click('#idmp-tab-left'); await W(450); const s1 = await geo(); tabsOk = tabsOk && inView(s1);
    k.L('D1a main width ' + s0.main.w + ' -> ' + s1.main.w + ' (menu width was ' + s0.menu.w + ') collapsed ' + s0.collapsed + ' -> ' + s1.collapsed);
    k.chk('D1a left tab collapses the menu and the main area gains the menu\'s width and its 8 px splitter less legacy\'s 24 px strip (+-1 px)', !s0.collapsed && s1.collapsed && Math.abs((s1.main.w - s0.main.w) - (s0.menu.w + 8 - 24)) <= 1, JSON.stringify({ s0: s0.main.w, s1: s1.main.w, menu: s0.menu.w }));
    await page.click('#idmp-tab-left .arrow'); await W(450); const s2 = await geo(); tabsOk = tabsOk && inView(s2);
    k.chk('D1a left tab again restores the menu and the original main width (+-1 px)', !s2.collapsed && Math.abs(s2.main.w - s0.main.w) <= 1, JSON.stringify({ s0: s0.main.w, s2: s2.main.w }));
    // H1e: with the panel hidden a hover does no work
    await page.click('#idmp-tab-right'); await W(100); const s3 = await geo(); tabsOk = tabsOk && inView(s3);
    const nBefore = hov.filter((l) => /^§FIELD_HELP hover=/.test(l)).length, html0 = await tip(page);
    await page.hover('#idmp-menubtn'); await W(300);
    k.chk('H1e with the Help panel hidden, a hover logs no hover= line and changes nothing', hov.filter((l) => /^§FIELD_HELP hover=/.test(l)).length === nBefore && (await tip(page)) === html0 && !s3.helpShown, 'hover lines ' + nBefore + ' -> ' + hov.filter((l) => /^§FIELD_HELP hover=/.test(l)).length);
    k.L('D1b help width ' + s0.help.w + '; main ' + s0.main.w + ' -> ' + s3.main.w);
    k.chk('D1b right tab hides the Help panel and the main area gains its width and its 8 px splitter (+-1 px)', s0.helpShown && !s3.helpShown && Math.abs((s3.main.w - s0.main.w) - (s0.help.w + 8)) <= 1, JSON.stringify({ s0: s0.main.w, s3: s3.main.w, help: s0.help.w }));
    await page.click('#idmp-help-btn'); await W(100); const s4 = await geo(); tabsOk = tabsOk && inView(s4);
    k.chk('D1b the Context Help button shows the Help panel again and restores the main width (+-1 px)', s4.helpShown && Math.abs(s4.main.w - s0.main.w) <= 1, JSON.stringify({ s0: s0.main.w, s4: s4.main.w }));
    k.chk('D1c both tabs are visible (non-zero box, inside the viewport) in every one of the 5 states', tabsOk, JSON.stringify({ s0: [s0.L, s0.R], s3: [s3.L, s3.R] }));
    k.L('drawer log ' + JSON.stringify(hov.filter((l) => /^§FRAME click/.test(l))));
  } catch (e) { k.chk('no-crash', false, String(e && e.stack || e).slice(0, 400)); }
  finally { await b.close(); srv.close(); }
  k.end();
})();
