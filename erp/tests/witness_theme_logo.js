#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-THEME-LOGO. READ THE LOG after every run: every verdict is a §TL line; the exit code is not the evidence. INCONCLUSIVE when nothing was judged.
// SPEC (owner 2026-12-18: "The logo placement should be a img folder as in legacy for new client setup ease"):
//   THE ISSUE: the Kernel-ERP header and sign-in logos were hard-coded (<img src="logo_glass.png">): an installation could not show its own logo without editing code.
//   LEGACY (the oracle, ~/idempiere-dev-setup/idempiere): ThemeManager.getSmallLogo() (ThemeManager.java:66-71) = AD_SysConfig ZK_LOGO_SMALL, else WEBUI_LOGOURL,
//   else THEME_PATH_PREFIX + theme + ITheme.HEADER_LOGO_IMAGE ("/images/header-logo.png", ITheme.java:44); getLargeLogo() (:56-60) = ZK_LOGO_LARGE, else the theme's
//   "/images/login-logo.png" (ITheme.java:43). Both read MSysConfig.getValue(Name, def) = getValue(Name, def, 0, 0) (MSysConfig.java:331-334): SYSTEM level only — one
//   branding per installation. Consumers: HeaderPanel.java:88 (small) and LoginPanel.java:293 (large).
//   RULE (the twin): erp/theme/default/images/{header-logo.png, login-logo.png} hold the defaults (today's glass mark); at boot window.IdmpTheme resolves the same
//   keys at AD_Client_ID=0/AD_Org_ID=0 and sets the header (#idmp-logo img) and the sign-in mark (.idmp-login-mark img). A logo keeps its proportions (a wordmark
//   is not cropped). When an installation sets its own small logo the "Kernel-ERP" header text is hidden (the legacy header shows the logo only).
//   NOT ported: ZK_THEME theme switching (the twin has one theme) — the theme part of the path is always "default".
//   §-log: §THEME_LOGO small=<url> (sysconfig:ZK_LOGO_SMALL|sysconfig:WEBUI_LOGOURL|theme) large=<url> (...).
// CASES (in a real page; each case boots the page on the seed with AD_SysConfig rows planted BEFORE boot through ?seed of a copy):
//   DEFAULT  no key -> both logos from theme/default/images, both images load, the header text shows.
//   SMALL    ZK_LOGO_SMALL=favicon.png, ZK_LOGO_LARGE=aplus.png (system level) -> header = favicon.png, sign-in = aplus.png, header text hidden.
//   FALLBACK WEBUI_LOGOURL only -> header = it (getSmallLogo's second key).
//   SCOPE    ZK_LOGO_SMALL at AD_Client_ID=11 only -> IGNORED (legacy reads system level), header = the theme default. This is the falsifier of a per-client read.
//   LEGACYDEF WEBUI_LOGOURL=/images/AD10030.png (the value legacy data carries: the stock iDempiere logo, which the twin does not ship) -> the image does not load,
//            the header falls back to the theme default and logs §THEME_LOGO_FALLBACK. NOTABLE: a literal port would break the header on every legacy-derived db.
//   NOTABLE too: the public seed has no AD_SysConfig table yet -> DEFAULT runs on it as shipped (no key = the theme default, no error).
// Command: node erp/tests/witness_theme_logo.js     (BREAK=hardcoded: the page's own resolver is bypassed, the logos stay as the static HTML -> SMALL/FALLBACK FAIL)
'use strict';
const { chromium } = require(process.env.PW || require('path').join(__dirname, '..', '..', 'tests', 'node_modules', 'playwright'));
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), SEED = path.join(ROOT, 'erp', 'ad_seed.db');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.sql': 'text/plain', '.ttf': 'font/ttf' };
const SEEDS = {};   // /erp/<name>.db -> a seed copy with the case's AD_SysConfig rows
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]), m = p.match(/^\/erp\/(tl_[a-z]+)\.db$/), fp = m && SEEDS[m[1]] ? SEEDS[m[1]] : path.join(ROOT, p);
  fs.stat(fp, (e, st) => { if (e || st.isDirectory()) { res.writeHead(404); res.end('404'); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Content-Length': st.size }); fs.createReadStream(fp).pipe(res); });
});
const LOG = []; let judged = 0, failed = 0;
const say = s => { LOG.push(s); console.log(s); };
const check = (k, rule, ok, info) => { judged++; if (!ok) failed++; say('  §TL-CHECK ' + k + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (info != null ? ' got=' + JSON.stringify(info) : '')); };
function seedWith(name, rows) {   // rows: [name, value, client]
  const f = path.join(os.tmpdir(), 'w_theme_logo_' + process.pid + '_' + name + '.db'); fs.copyFileSync(SEED, f);
  const sql = rows.map((r, i) => "INSERT INTO AD_SysConfig (AD_SysConfig_ID, AD_Client_ID, AD_Org_ID, IsActive, Created, CreatedBy, Updated, UpdatedBy, Name, Value, Description, EntityType, ConfigurationLevel, AD_SysConfig_UU) " +
    "VALUES (" + (990100 + i) + "," + r[2] + ",0,'Y','2026-12-18 00:00:00',100,'2026-12-18 00:00:00',100,'" + r[0] + "','" + r[1] + "','W-THEME-LOGO','U','S','w-theme-logo-" + name + '-' + i + "');").join('\n');
  const make = 'CREATE TABLE IF NOT EXISTS ad_sysconfig (ad_sysconfig_id NUMERIC, ad_client_id NUMERIC, ad_org_id NUMERIC, created TEXT, updated TEXT, createdby NUMERIC, updatedby NUMERIC, isactive TEXT, name TEXT, value TEXT, description TEXT, entitytype TEXT, configurationlevel TEXT, ad_sysconfig_uu TEXT, PRIMARY KEY (ad_sysconfig_id));';   // the legacy columns (the CAPEX UAT base carries this table; the public seed does not yet)
  if (sql) cp.execFileSync('sqlite3', [f, make + '\n' + sql]);
  SEEDS[name] = f; return name;
}
async function look(base, name) {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 810 } })).newPage(); const PL = [];
  page.on('console', m => PL.push(m.text())); page.on('pageerror', e => PL.push('PAGEERR ' + e));
  if (process.env.BREAK === 'hardcoded') await page.addInitScript(() => { Object.defineProperty(window, 'IdmpTheme', { configurable: false, get: function () { return { apply: function () {}, smallLogo: function () {}, largeLogo: function () {} }; }, set: function () {} }); });
  try {
    await page.goto(base + '/erp/idempiere.html' + (SEEDS[name] === SEED ? '' : '?seed=' + name + '.db'), { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 60000 });
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => { const h = document.querySelector('#idmp-logo img'), l = document.querySelector('.idmp-login-mark img'), t = document.getElementById('idmp-logo').nextElementSibling;
      return { header: h && h.getAttribute('src'), headerLoaded: !!(h && h.complete && h.naturalWidth > 0), login: l && l.getAttribute('src'), loginLoaded: !!(l && l.complete && l.naturalWidth > 0),
        titleShown: !!t && t.id !== 'idmp-gsearch' }; });
    r.log = (PL.find(l => /§THEME_LOGO /.test(l)) || '').trim(); r.fb = (PL.find(l => /§THEME_LOGO_FALLBACK/.test(l)) || '').trim(); r.errs = PL.filter(l => /^PAGEERR/.test(l)).length;
    return r;
  } finally { await browser.close(); }
}
const base_ = s => String(s || '').split('?')[0];
(async () => {
  await new Promise(r => server.listen(0, r)); const base = 'http://127.0.0.1:' + server.address().port;
  say('§TL W-THEME-LOGO — header and sign-in logos from the theme images folder, overridable by AD_SysConfig (legacy ThemeManager)' + (process.env.BREAK ? ' BREAK=' + process.env.BREAK : ''));
  SEEDS.tl_default = SEED; const D = await look(base, 'tl_default'); say('  §TL-FACT DEFAULT ' + JSON.stringify(D));
  check('DEFAULT-HEADER', 'no key: the header logo is theme/default/images/header-logo.png and it loads', base_(D.header) === 'theme/default/images/header-logo.png' && D.headerLoaded, D.header);
  check('DEFAULT-LOGIN', 'no key: the sign-in logo is theme/default/images/login-logo.png and it loads', base_(D.login) === 'theme/default/images/login-logo.png' && D.loginLoaded, D.login);
  check('DEFAULT-TITLE', 'no key: the logo stands alone, no product name beside it (header.zul; §LF-SHELL H1)', !D.titleShown);
  const S = await look(base, seedWith('tl_small', [['ZK_LOGO_SMALL', 'favicon.png', 0], ['ZK_LOGO_LARGE', 'aplus.png', 0]])); say('  §TL-FACT SMALL ' + JSON.stringify(S));
  check('SMALL-HEADER', 'ZK_LOGO_SMALL (system) is the header logo', base_(S.header) === 'favicon.png' && S.headerLoaded, S.header);
  check('LARGE-LOGIN', 'ZK_LOGO_LARGE (system) is the sign-in logo', base_(S.login) === 'aplus.png' && S.loginLoaded, S.login);
  check('SMALL-TITLE', 'an installation logo stands alone too', !S.titleShown);
  const F = await look(base, seedWith('tl_fallback', [['WEBUI_LOGOURL', 'redpill.png', 0]])); say('  §TL-FACT FALLBACK ' + JSON.stringify(F));
  check('FALLBACK-HEADER', 'without ZK_LOGO_SMALL, WEBUI_LOGOURL is the header logo (getSmallLogo second key)', base_(F.header) === 'redpill.png' && F.headerLoaded, F.header);
  const C = await look(base, seedWith('tl_scope', [['ZK_LOGO_SMALL', 'favicon.png', 11]])); say('  §TL-FACT SCOPE ' + JSON.stringify(C));
  check('SCOPE-SYSTEM', 'a client-level ZK_LOGO_SMALL is ignored (legacy reads system level): header = the theme default', base_(C.header) === 'theme/default/images/header-logo.png', C.header);
  const G = await look(base, seedWith('tl_legacydef', [['WEBUI_LOGOURL', '/images/AD10030.png', 0]])); say('  §TL-FACT LEGACYDEF ' + JSON.stringify(G));
  check('LEGACYDEF-FALLBACK', 'a key whose image the twin does not ship falls back to the theme default and says so', base_(G.header) === 'theme/default/images/header-logo.png' && G.headerLoaded && /§THEME_LOGO_FALLBACK/.test(G.fb || ''), { header: G.header, fb: G.fb });
  check('NO-PAGEERR', '0 page errors in all five boots', [D, S, F, C, G].every(x => x.errs === 0), [D, S, F, C, G].map(x => x.errs));
  Object.keys(SEEDS).forEach(k => { if (SEEDS[k] !== SEED) try { fs.unlinkSync(SEEDS[k]); } catch (e) {} });
  server.close(); finish();
})().catch(e => { say('  [error] ' + (e.stack || e)); failed++; finish(); });
function finish() { say('§TL verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed); fs.writeFileSync(path.join(__dirname, 'witness_theme_logo.log'), LOG.join('\n') + '\n'); process.exit(!judged ? 2 : failed ? 1 : 0); }
