// ⚠ DO NOT REMOVE — THE COMB (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-COMB). A MEASURING TOOL, not a pass/fail witness: READ THE LOG (§COMB lines).
// ISSUE IT ANSWERS (owner, 2026-12-24): "must fine comb for such details on appearance": which parts of an open window differ from legacy, counted, before a film shows them.
// It reads the SAME record of the SAME window on both screens as numbers and texts (no pictures): the toolbar (buttons, tooltips, enabled) in each state, the status line,
// every form field (label, kind of editor, the value as shown, read-only), and the grid's column headers; then prints, part by part, `equal X of N` and each difference.
//   node erp/tests/comb_window.js --legacy     records legacy (LEGACY_URL, default http://127.0.0.1:8088/webui/, GardenAdmin) into tests/fixtures/legacy_comb.json   (pilot shared: flock ~/.cache/bim_bridge/pilot.lock)
//   node erp/tests/comb_window.js              reads ours and prints the differences against that recording
// The kinds of editor are rough here (legacy's boxes with a button all read as "search"); field by field over 18 records, with the kinds told apart, is witness_lf_formfields.js.
// COMB_WINDOW (default Business Partner), COMB_KEY = the Search Key of the record to stand on (default TreeFarm). Nothing is saved on either side: New and the typed change are undone.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const WIN = process.env.COMB_WINDOW || 'Business Partner', KEY = process.env.COMB_KEY || 'TreeFarm', REC = process.env.COMB_RECORD || '', TABLE = process.env.COMB_TABLE || '', OUT = process.env.COMB_FIXTURE || path.join(__dirname, 'fixtures', 'legacy_comb.json'), J = JSON.stringify;   // COMB_RECORD + COMB_TABLE: stand on that record by a zoom (a document window shows only current rows)
const log = (t, o) => console.log('§COMB ' + t + (o === undefined ? '' : ' ' + (typeof o === 'string' ? o : J(o))));

async function legacy(b) {
  const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), wait = ms => pg.waitForTimeout(ms), R = { capturedAt: new Date().toISOString(), window: WIN, key: KEY, states: {} };
  const idle = async () => { for (let i = 0; i < 80; i++) { await wait(250); if (await pg.evaluate(() => !window.zAu || !zAu.processing()).catch(() => false)) break; } await wait(500); };
  await pg.goto(process.env.LEGACY_URL || 'http://127.0.0.1:8088/webui/', { waitUntil: 'load', timeout: 60000 }); await pg.waitForSelector('input.z-textbox[type=password]', { timeout: 60000 });
  await pg.fill('input.z-textbox[type=text]', 'GardenAdmin'); await pg.fill('input.z-textbox[type=password]', 'GardenAdmin'); await pg.click('button.login-btn.btn-ok');
  for (let i = 0; i < 120 && !(await pg.$('.desktop-header')); i++) { await wait(1000); const ok = pg.locator('button.login-btn.btn-ok:not([disabled])').filter({ visible: true }).first(); if (i > 3 && await ok.count()) await ok.click({ timeout: 2000 }).catch(() => {}); }
  await pg.waitForSelector('.desktop-left-column .dashboard-widget', { timeout: 90000 }); await wait(2500); await idle();
  if (REC) { await pg.goto((process.env.LEGACY_URL || 'http://127.0.0.1:8088/webui/') + 'index.zul?Action=Zoom&TableName=' + TABLE + '&Record_ID=' + REC, { waitUntil: 'load', timeout: 60000 }); await pg.waitForSelector('.adwindow-toolbar', { timeout: 90000 }); await wait(3000); await idle(); }
  if (!REC) { await pg.click('input.z-bandbox-input'); await pg.fill('input.z-bandbox-input', ''); await pg.type('input.z-bandbox-input', WIN, { delay: 40 }); await wait(1800); await idle(); }
  if (!REC) await pg.locator('.z-bandbox-popup .z-listitem .z-listcell').filter({ hasText: new RegExp('^\\s*' + WIN + '\\s*$') }).first().click(); await wait(3000); await idle();
  const fw = pg.locator('.find-window .btn-ok').filter({ visible: true }).first(); if (await fw.count()) { await fw.click(); await idle(); }
  const read = () => pg.evaluate(() => { const vis = e => e && e.offsetParent !== null, o = {};
    const tb = Array.from(document.querySelectorAll('.adwindow-toolbar')).filter(vis)[0];
    const box = e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }, qb = tb && Array.from(tb.querySelectorAll('.toolbar-searchbox')).filter(vis)[0];
    o.queryBox = !!qb; o.toolbarBox = tb ? box(tb) : null; o.query = qb ? { box: box(qb), placeholder: (qb.querySelector('input') || {}).placeholder || '', tip: qb.title || (qb.querySelector('input') || {}).title || '', value: (qb.querySelector('input') || {}).value || '' } : null;
    const bc = Array.from(document.querySelectorAll('.adwindow-breadcrumb')).filter(vis)[0], sr = Array.from(document.querySelectorAll('.adwindow-status')).filter(vis)[0]; o.pathBox = bc ? box(bc) : null; o.statusBox = sr ? box(sr) : null; o.link = bc ? ((bc.querySelector('.breadcrumb-record-info') || {}).textContent || '') : '';
    o.toolbar = tb ? Array.from(tb.querySelectorAll('.toolbar-button')).filter(vis).map(e => ({ box: box(e), tip: e.title, dis: e.hasAttribute('disabled'), on: /pressed|z-toolbarbutton-checked/.test(e.className) })) : [];
    const st = Array.from(document.querySelectorAll('.adwindow-status')).filter(vis)[0]; o.status = st ? Array.from(st.children).map(c => (c.innerText || '').replace(/\s+/g, ' ').trim()) : null;
    const f = Array.from(document.querySelectorAll('.adwindow-form')).filter(vis)[0]; o.fields = []; o.groups = [];
    if (f) Array.from(f.querySelectorAll('tr')).forEach(tr => { const cls = String(tr.className); if (/z-group\b/.test(cls)) { if (vis(tr)) o.groups.push(tr.innerText.trim()); return; } if (!/z-row\b/.test(cls) || !vis(tr)) return; let label = null;
      Array.from(tr.children).forEach(td => { const lab = td.querySelector('.form-label'); if (lab) { label = lab.innerText.trim(); return; } let e = td.firstElementChild, id = null; while (e && !id) { const w = window.zk && zk.Widget.$(e, { exact: true }); if (w && w.id && !/-popup$/.test(w.id)) id = w.id; e = e.firstElementChild; }
        if (!id || !vis(td.firstElementChild)) { return; } const cb = td.querySelector('input[type=checkbox]'), inp = td.querySelector('input:not([type=checkbox]), textarea'), btn = td.querySelector('button.z-button, .z-button');
        const kind = cb ? 'check' : td.querySelector('.z-combobox') ? 'list' : td.querySelector('.z-datebox, .z-timebox') ? 'date' : td.querySelector('.editor-box, .z-bandbox') ? 'search' : td.querySelector('.z-decimalbox, .z-intbox, .z-doublebox, .number-box') ? 'number' : td.querySelector('textarea') ? 'text+' : inp ? 'text' : btn ? 'button' : 'other';
        o.fields.push({ col: id, label: cb ? (td.innerText || '').trim() : kind === 'button' ? (td.innerText || '').trim() : label, kind, value: cb ? (cb.checked ? 'Y' : 'N') : inp ? inp.value : kind === 'button' ? '' : (td.innerText || '').trim(), ro: cb ? cb.disabled : inp ? (inp.readOnly || inp.disabled) : false }); label = null; }); });
    return o; });
  const tb = t => pg.locator('.adwindow-toolbar .toolbar-button[title^="' + t + '"]').filter({ visible: true }).first(), next = pg.locator('.adwindow-breadcrumb-toolbar .z-toolbarbutton').filter({ visible: true }).nth(3);
  const keyOf = async () => (((await read()).fields.filter(f => f.col === 'Value')[0]) || {}).value;
  if (!REC) for (let i = 0; i < 60 && (await keyOf()) !== KEY; i++) { if (await next.getAttribute('disabled') != null) break; await next.click(); await idle(); }
  if (!REC && (await keyOf()) !== KEY) throw new Error('record ' + KEY + ' not reached on legacy');
  R.states.record = await read(); log('legacy record', { toolbar: R.states.record.toolbar.length, fields: R.states.record.fields.length, status: R.states.record.status });
  const inp = pg.locator('.adwindow-form input.z-textbox:not([readonly]):not([disabled])').filter({ visible: true }).first(); if (await inp.count()) { await inp.click(); await inp.type('x', { delay: 50 }); await pg.keyboard.press('Tab'); } await wait(1200); await idle();
  R.states.changed = await read(); await tb('Undo Changes').click(); await idle(); R.states.ignored = await read();
  { const qb = pg.locator('.adwindow-toolbar .toolbar-searchbox .z-combobox-button').filter({ visible: true }).first(); if (await qb.count()) { await qb.click(); await wait(900); R.queryItems = await pg.evaluate(() => Array.from(document.querySelectorAll('.z-combobox-popup .z-comboitem')).filter(e => e.offsetParent).map(e => e.innerText.trim())); await pg.keyboard.press('Escape'); await wait(400); await idle(); } }
  await tb('New ').click(); await wait(1200); await idle(); R.states.new = await read(); await tb('Undo Changes').click(); await idle(); R.states.newIgnored = await read();
  await tb('ReQuery').click(); await wait(1200); await idle(); R.states.requery = await read();
  await tb('Grid Toggle').click(); await wait(1500); await idle();
  R.states.grid = await read(); R.grid = await pg.evaluate(() => { const g = Array.from(document.querySelectorAll('.adwindow-gridview, .adtab-grid')).filter(e => e.offsetParent)[0]; return g ? Array.from(g.querySelectorAll('.z-column')).filter(e => e.offsetParent && e.getBoundingClientRect().width > 3).map(c => c.innerText.trim()) : null; });
  await tb('Grid Toggle').click(); await idle();
  fs.writeFileSync(OUT, J(R, null, 1)); log('legacy wrote ' + OUT + ' grid columns=' + (R.grid || []).length);
}

async function ours(b) {
  const LEG = JSON.parse(fs.readFileSync(OUT, 'utf8')), ROOT = path.join(__dirname, '..', '..');
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.sql': 'text/plain' };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.stat(f, (e, s) => { if (e || s.isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': s.size }); fs.createReadStream(f).pipe(r); }); });
  await new Promise(r => srv.listen(0, r));
  try {
    const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), wait = ms => pg.waitForTimeout(ms);
    await pg.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?lang=en_US', { waitUntil: 'load' });
    await pg.waitForFunction(() => document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 90000 });
    await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('GardenAdmin'))"); await pg.selectOption('#idmp-login-role', '102').catch(() => {}); await pg.click('#idmp-login-ok'); await pg.waitForSelector('#idmp-west .fav-row', { state: 'attached' }); await wait(2500);
    if (REC) { const wid = await pg.evaluate(n => (window.__tipRead.rows("SELECT ad_window_id AS w FROM ad_window WHERE name='" + n + "' AND isactive='Y'")[0] || {}).w, WIN); await pg.evaluate(a => window.IdmpHost.zoom(Number(a[0]), null, Number(a[1])), [wid, REC]); await wait(3000); }
    if (!REC) await pg.click('#idmp-search'); if (!REC) await pg.fill('#idmp-search', WIN); if (!REC) await pg.locator('#idmp-gpop .gs-row .nm').filter({ hasText: new RegExp('^' + WIN + '$') }).first().click(); await wait(2500);
    { const k = pg.locator('#idmp-find-ov .fw-ok').first(); if (await k.count()) { await k.click(); await wait(1500); } }
    if (!(await pg.locator('#idmp-inline-mount [data-col]').count())) { await pg.click('#idmp-toolbar [data-tb="toggle"]'); await wait(900); }
    const read = () => pg.evaluate(() => { const vis = e => e && e.offsetParent !== null, o = {}, tb = document.getElementById('idmp-toolbar');
      const box = e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }, qb = tb.querySelector('.toolbar-searchbox');
      o.queryBox = !!(qb && vis(qb)); o.toolbarBox = box(tb); o.query = o.queryBox ? { box: box(qb), placeholder: (qb.querySelector('input') || qb).placeholder || '', tip: qb.title || '', value: (qb.querySelector('input') || qb).value || '', items: Array.from(qb.querySelectorAll('option')).map(x => x.textContent) } : null;
      const bc = document.getElementById('idmp-breadcrumb'), sr = document.getElementById('idmp-status'); o.pathBox = bc && vis(bc) ? box(bc) : null; o.statusBox = sr && vis(sr) ? box(sr) : null; o.link = (document.getElementById('idmp-recinfo-link') || {}).textContent || '';
      o.toolbar = Array.from(tb.querySelectorAll('button.toolbar-button')).filter(vis).map(e => ({ box: box(e), tip: e.title, dis: !!e.disabled, on: e.classList.contains('active') }));
      o.extra = Array.from(tb.children).filter(e => vis(e) && !e.classList.contains('toolbar-button') && !e.classList.contains('sep')).map(e => (e.id || e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 20));
      const st = document.getElementById('idmp-status'); o.status = st ? Array.from(st.children).map(c => (c.innerText || '').replace(/\s+/g, ' ').trim()) : null;
      const f = document.getElementById('idmp-inline-mount') || document.getElementById('idmp-form'); o.fields = []; o.groups = f ? Array.from(f.querySelectorAll('[data-adf-group]')).filter(vis).map(g => (g.innerText || '').trim()) : [];
      if (f) Array.from(f.querySelectorAll(".cfrow, .idmp-btn-fld")).filter(vis).forEach(row => { const bt = row.classList.contains("idmp-btn-fld") ? row.querySelector("button") : null;
        if (bt) { o.fields.push({ col: row.getAttribute("data-ad-column"), label: (bt.innerText || "").trim(), kind: "button", value: "", ro: false }); return; }   // as legacy's reading takes a button: its text; on / off is judged by witness_lf_formbuttons.js B1
        const e = row.querySelector("[data-box-txt]") || row.querySelector("select[data-col], input[data-col], textarea[data-col], button[data-col], [data-col]"); if (!e) return; const lab = row.querySelector(".cfl");
        const tag = e.tagName.toLowerCase(), type = (e.type || "").toLowerCase(), kind = type === "checkbox" ? "check" : row.querySelector(".cfimg") ? "other" : row.querySelector(".cfnum, .cfbox, .cfurl") ? "search" : row.querySelector(".cfdate, .cfdatetime") ? "date" : tag === "select" ? "list" : type === "date" || type === "datetime-local" || type === "time" ? "date" : type === "number" || e.classList.contains("num") ? "number" : tag === "textarea" ? "text+" : tag === "button" ? "button" : row.querySelector(".lk, .cf-lookup, [data-lookup], datalist") ? "search" : "text";
        o.fields.push({ col: row.getAttribute("data-ad-column"), label: lab ? (lab.innerText || "").replace(/\s+\*$/, "*").trim() : null, kind, value: row.querySelector(".cfimg") ? "" : type === "checkbox" ? (e.checked ? "Y" : "N") : tag === "select" ? ((e.selectedOptions[0] || {}).textContent || "").trim() : tag === "button" ? "" : e.value, ro: !!(e.readOnly || e.disabled), cls: e.className, html: o.fields.length === 5 || o.fields.length === 16 ? row.outerHTML.replace(/\s+/g, " ").slice(0, 420) : undefined }); });
      return o; });
    const keyOf = async () => (((await read()).fields.filter(f => String(f.col).toLowerCase() === 'value')[0]) || {}).value;
    if (!REC) for (let i = 0; i < 60 && (await keyOf()) !== KEY; i++) { const ok = await pg.evaluate(() => { const x = document.querySelector('#idmp-breadcrumb [data-bc="next"]'); if (x && !x.disabled) { x.click(); return true; } return false; }); if (!ok) break; await wait(500); }
    if (!REC && (await keyOf()) !== KEY) throw new Error('record ' + KEY + ' not reached on ours');
    const S = {}; S.record = await read();
    const inp = pg.locator('#idmp-inline-mount input[type="text"]:not([readonly]):not([disabled])').filter({ visible: true }).first(); if (await inp.count()) { await inp.click(); await inp.type('x', { delay: 40 }); await pg.keyboard.press('Tab'); } await wait(700); S.changed = await read(); await pg.click('#idmp-toolbar [data-tb="ignore"]'); await wait(900); S.ignored = await read();
    await pg.click('#idmp-toolbar [data-tb="new"]'); await wait(1200); S.new = await read(); await pg.click('#idmp-toolbar [data-tb="ignore"]'); await wait(1200); S.newIgnored = await read(); await pg.click('#idmp-toolbar [data-tb="refresh"]'); await wait(1200); S.requery = await read();
    if (await pg.locator('#idmp-inline-mount [data-col]').count()) { await pg.click('#idmp-toolbar [data-tb="toggle"]'); await wait(1000); }
    S.grid = await read(); const grid = await pg.evaluate(() => { const g = document.querySelector('#idmp-content table.idmp-grid, #idmp-content [data-ad-table]'); return g ? Array.from(g.querySelectorAll('thead th')).filter(e => e.offsetParent).map(c => c.innerText.trim()) : null; });
        // the differences, part by part
    const name = t => String(t || '').split('    ')[0].trim();
    if (process.env.COMB_OUT) fs.writeFileSync(process.env.COMB_OUT, J(S));   // our reading, for a witness
    ['record', 'changed', 'ignored', 'new', 'newIgnored', 'requery', 'grid'].forEach(k => { const o = S[k], l = LEG.states[k]; if (!o || !l) { log('toolbar ' + k, 'not read'); return; }
      const on = o.toolbar.map(b => name(b.tip)), ln = l.toolbar.map(b => name(b.tip)), order = J(on) === J(ln), bad = [];
      l.toolbar.forEach(b => { const x = o.toolbar.filter(y => name(y.tip) === name(b.tip))[0]; if (!x) bad.push(name(b.tip) + ':missing'); else { if (x.tip !== b.tip) bad.push(name(b.tip) + ':tooltip ' + J(x.tip) + ' legacy ' + J(b.tip)); if (x.dis !== b.dis) bad.push(name(b.tip) + ':' + (x.dis ? 'off' : 'on') + ' legacy ' + (b.dis ? 'off' : 'on')); if (x.on !== b.on) bad.push(name(b.tip) + ':pressed ' + x.on + ' legacy ' + b.on); } });
      on.filter(n => ln.indexOf(n) < 0).forEach(n => bad.push(n + ':not in legacy'));
      log('toolbar state=' + k + ' buttons ours=' + on.length + ' legacy=' + ln.length + ' same order=' + order + ' query box ours=' + o.queryBox + ' legacy=' + l.queryBox + ' extra parts ours=' + J(o.extra) + ' equal ' + (l.toolbar.length - new Set(bad.filter(x => !/not in legacy/.test(x)).map(x => x.split(':')[0])).size) + ' of ' + l.toolbar.length + (bad.length ? ' differ=' + bad.join(' | ') : ''));
      log('status state=' + k + ' ours=' + J(o.status) + ' legacy=' + J(l.status) + ' link ours=' + J(o.link) + ' legacy=' + J(l.link) + ' rows (toolbar, path, status) ours=' + J([o.toolbarBox, o.pathBox, o.statusBox]) + ' legacy=' + J([l.toolbarBox, l.pathBox, l.statusBox])); });
    { const o = S.record, l = LEG.states.record; log('sizes query box ours=' + J(o.query) + ' legacy=' + J(l.query) + ' items legacy=' + J(LEG.queryItems) + ' buttons ours=' + J(o.toolbar.map(b => b.box.join(','))) + ' legacy=' + J(l.toolbar.map(b => b.box.join(',')))); }
    { const o = S.record.fields, l = LEG.states.record.fields, lo = {}, bad = [], miss = []; o.forEach(f => { lo[String(f.col).toLowerCase()] = f; }); let eq = 0;
      l.forEach(f => { const x = lo[String(f.col).toLowerCase()]; if (!x) { miss.push(f.col); return; } const d = []; if ((x.label || '') !== (f.label || '')) d.push('label ' + J(x.label) + ' legacy ' + J(f.label)); if (x.kind !== f.kind) d.push('editor ' + x.kind + ' legacy ' + f.kind); if (String(x.value) !== String(f.value)) d.push('value ' + J(x.value) + ' legacy ' + J(f.value)); if (x.kind !== "other" && x.ro !== f.ro) d.push('read-only ' + x.ro + ' legacy ' + f.ro); if (d.length) bad.push(f.col + ': ' + d.join(', ')); else eq++; });
      const extra = o.filter(f => !l.some(y => String(y.col).toLowerCase() === String(f.col).toLowerCase())).map(f => f.col);
      log('form fields legacy=' + l.length + ' ours=' + o.length + ' equal ' + eq + ' of ' + l.length + ' (label, editor, shown value, read-only) missing in ours=' + J(miss) + ' only in ours=' + J(extra) + ' same order=' + (J(l.filter(f => lo[String(f.col).toLowerCase()]).map(f => f.col.toLowerCase())) === J(o.filter(f => l.some(y => y.col.toLowerCase() === String(f.col).toLowerCase())).map(f => String(f.col).toLowerCase()))));
      bad.forEach(x => log('field', x)); log('form groups ours=' + J(S.record.groups) + ' legacy=' + J(LEG.states.record.groups)); }
    { const l = LEG.grid || [], o = grid || [], n = Math.max(l.length, o.length); let eq = 0; for (let i = 0; i < n; i++) if (l[i] === o[i]) eq++; log('grid columns legacy=' + l.length + ' ours=' + o.length + ' equal in place ' + eq + ' of ' + l.length + ' ours=' + J(o.slice(0, 14)) + ' legacy=' + J(l.slice(0, 14))); }
  } finally { srv.close(); }
}
(async () => { const b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] }); try { if (process.argv.includes('--legacy')) await legacy(b); else await ours(b); } catch (e) { log('ERR', String(e.stack || e).slice(0, 700)); process.exitCode = 1; } finally { await b.close(); } })();
