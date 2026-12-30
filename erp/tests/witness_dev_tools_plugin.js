#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-DEV-TOOLS-PLUGIN (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §F.42, claims DEV5 DEV6 DEV7). READ THE LOG: every verdict is a §DEVP line, the exit code is not the evidence.
//   INCONCLUSIVE, never PASS, when no browser is available for DEV6 / DEV7.
// THE ISSUE: a developer aid that loads code into a page and opens an editor must (DEV5) be reachable only by the roles Sequence Check is, (DEV6) really do its two jobs on localhost, and (DEV7)
//   never act on any other host name. Judged by numbers in a real headless Chromium: the page's own DOM and the captured vscode:// link, never a picture.
// DEV7 has a FALSIFIER: the same chunk with its host check removed is served on a second server and the same judge must FAIL on it.
// Command: node erp/tests/witness_dev_tools_plugin.js 2>&1 | tee /tmp/doctor_logs/devtools.log
'use strict';
const fs = require('fs'), path = require('path'), url = require('url'), os = require('os'), http = require('http'), cp = require('child_process');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), _log = console.log, SEEN = [];
console.log = function () { SEEN.push(Array.prototype.join.call(arguments, ' ')); };
const say = (s) => _log(s);
let judged = 0, failed = 0, incon = 0;
const check = (key, rule, ok, info) => { judged++; if (!ok) failed++; say('  §DEVP-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info).slice(0, 400))); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };
function serve(mutate) {
  const s = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); return; } if (mutate && p === '/erp/plugins/dev_tools_process.mjs') b = Buffer.from(mutate(String(b)));
      res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); });
  return new Promise((r) => s.listen(0, '127.0.0.1', () => r(s)));
}

const serve2 = (mutate) => { const s = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]), f = path.join(ROOT, p);
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); return; } if (p === '/devtools/code-facts/query_page.js') { const t = mutate(String(b)); if (t === String(b)) { res.writeHead(500); res.end(); return; } b = Buffer.from(t); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); return new Promise((r) => s.listen(0, '127.0.0.1', () => r(s))); };

(async function main() {
  // the index the process reads (git-ignored, this tree's absolute path): written the way scripts/dev.js writes it
  const g = cp.spawnSync(process.execPath, [path.join(ROOT, 'devtools', 'hover', 'gen_erp_index.js'), '--root', ROOT], { encoding: 'utf8' });
  say('§DEVP-INDEX ' + (g.stdout || g.stderr).trim().slice(0, 140));
  // ═══ DEV5: node, through the real plugin host ═══
  const K = require(path.join(ERP, 'ws_kernel.js')), k = await K.load(), db = k.db, ML = k.ML, AP = require(path.join(ERP, 'ad_process.js')), PR = require(path.join(ERP, 'plugin_registry.js'));
  const q = (sql, p) => k.q(sql, p || []), one = (sql, p) => q(sql, p)[0] || null;
  const host = { engineVersion: '1.0.0', db: { query: q, run: (sql, p) => db.run(sql, p || []) }, ops: { append: () => 1 }, process: AP, docAction: ML, import: (u) => import(url.pathToFileURL(path.resolve(path.join(ERP, 'plugins'), u)).href) };
  const reg = PR.create(host); let started = null, err = null;
  try { const mod = await import(url.pathToFileURL(path.join(ERP, 'plugins', 'dev_tools.mjs')).href); await reg.installBundle(mod); started = await reg.startBundle('org.kernel.devtools'); } catch (e) { err = e && (e.stack || e.message); }
  check('DEV5-starts', 'the bundle loads and starts ACTIVE through the generic extension points', !!started && started.state === 'ACTIVE', { started, err });
  const P = one('SELECT classname AS c FROM ad_process WHERE ad_process_id=9560001');
  check('DEV5-class', 'AD_Process 9560001 names org.kernel.devtools.DeveloperTools and the class is registered', !!P && P.c === 'org.kernel.devtools.DeveloperTools' && !!AP.JAVA[P.c], { P });
  const paras = q("SELECT columnname AS c FROM ad_process_para WHERE ad_process_id=9560001 AND isactive='Y' ORDER BY seqno").map((r) => r.c);
  const src = fs.readFileSync(path.join(ERP, 'plugins', 'dev_tools_process.mjs'), 'utf8'), used = (src.match(/name === '([A-Za-z_]+)'/g) || []).map((s) => /'([^']+)'/.exec(s)[1]);
  check('DEV5-paras', 'the AD_Process_Para are exactly what prepare() reads (' + paras.length + ' of ' + used.length + ')', paras.length === 3 && JSON.stringify(paras) === JSON.stringify(used), { paras, used });
  const acc = q('SELECT ad_role_id AS r FROM ad_process_access WHERE ad_process_id=9560001').map((r) => r.r);
  const lv = q('SELECT ad_role_id AS r, userlevel AS u FROM ad_role WHERE ad_role_id IN (' + (acc.join(',') || '-1') + ')'), nonSys = lv.filter((x) => String(x.u).charAt(0) !== 'S');
  const seqLevel = one('SELECT accesslevel AS a FROM ad_process WHERE ad_process_id=258').a, docLevel = one('SELECT accesslevel AS a FROM ad_process WHERE ad_process_id=9560001').a;
  const mn = one('SELECT t.parent_id AS p FROM ad_menu m JOIN ad_treenodemm t ON t.node_id=m.ad_menu_id AND t.ad_tree_id=10 WHERE m.ad_menu_id=9560001'), sc = one("SELECT t.parent_id AS p FROM ad_menu m JOIN ad_treenodemm t ON t.node_id=m.ad_menu_id AND t.ad_tree_id=10 WHERE m.name='Sequence Check'");
  check('DEV5-access', 'AccessLevel equals Sequence Check (' + seqLevel + '), role 0 has it, no role without the System user level has it; the menu leaf is in the same folder', docLevel === seqLevel && acc.indexOf(0) >= 0 && nonSys.length === 0 && !!mn && !!sc && mn.p === sc.p, { acc, nonSys, mn, sc });
  const rd = (f) => { try { return fs.readFileSync(path.join(ERP, f), 'utf8'); } catch (e) { return ''; } };
  check('DEV5-wiring', 'installed STOPPED (builtins.json installOnly) and both files in the precache list (sw.js)', (JSON.parse(rd('plugins/builtins.json') || '{}').installOnly || []).indexOf('plugins/dev_tools.mjs') >= 0 && /'plugins\/dev_tools\.mjs'/.test(rd('sw.js')) && /'plugins\/dev_tools_process\.mjs'/.test(rd('sw.js')), {});
  // the process refuses outside a page (node has no location): nothing to load, no link
  const trx = new ML.Trx(k.q, k.env({ clientId: 11, orgId: 11, userId: 100, roleId: 102, actor: 'witness:dev-tools' })), r0 = AP.runInTrx(trx, 9560001, { params: {} });
  check('DEV5-no-page', 'run outside any page it fails naming the localhost rule and commits no op', !r0.ok && /only on a page served from localhost/.test(String(r0.summary)) && trx.groupOps().length === 0, { ok: r0.ok, summary: r0.summary });

  // ═══ DEV6 / DEV7: a real page ═══
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { incon++; say('§DEVP-BROWSER INCONCLUSIVE judged=0 why=' + e.message); }
  if (PW) {
    const real = await serve(null), mutant = await serve((t) => t.replace('const LOCAL = /^(localhost|127\\.0\\.0\\.1|\\[::1\\]|::1)$/;', 'const LOCAL = /^.*$/;'));
    if (mutant && !fs.readFileSync(path.join(ERP, 'plugins', 'dev_tools_process.mjs'), 'utf8').includes('const LOCAL = /^(localhost|127\\.0\\.0\\.1|\\[::1\\]|::1)$/;')) { check('DEV7-mutant-applies', 'the falsifier rewrite matches the source', false, {}); }
    const br = await PW.chromium.launch({ headless: true, args: ['--host-resolver-rules=MAP dev.example 127.0.0.1'] });
    // DEV9's question, answered first in node by hand SQL on the same file: one inactive and one active AD_Window, only the active one may come back
    const pn = one("SELECT ad_window_id AS i FROM ad_window WHERE isactive='N' ORDER BY ad_window_id LIMIT 1"), py = one("SELECT ad_window_id AS i FROM ad_window WHERE isactive='Y' ORDER BY ad_window_id LIMIT 1");
    const PROBE = pn && py ? { n: pn.i, y: py.i } : null;
    async function drive(port, hostName, params, dbShape) {
      const pg = await br.newPage(), logs = []; pg.on('console', (m) => logs.push(m.text()));
      await pg.goto('http://' + hostName + ':' + port + '/erp/plugins/builtins.json');
      const out = await pg.evaluate(async ([par, dbShape, probe]) => {
        const links = []; document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a'); if (a && /^vscode:/.test(a.href)) { links.push(a.href); e.preventDefault(); } }, true);
        // DEV9: a REAL database in the page (the seed file, opened by the page's own sql.js build), handed over as the host's db extension point
        let hostDb = null;
        if (dbShape) {
          await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/erp/lib/sql-wasm-fts5.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
          const SQL = await window.initSqlJs({ locateFile: () => '/erp/lib/sql-wasm-fts5.wasm' }), raw = new SQL.Database(new Uint8Array(await (await fetch('/erp/ad_seed.db')).arrayBuffer()));
          hostDb = dbShape === 'sqljs' ? raw : { query: (sql, p) => { const st = raw.prepare(sql), o = []; try { st.bind(p || []); for (;;) { if (!st.step()) break; o.push(st.getAsObject()); } } finally { st.free(); } return o; } };
        }
        const M = await import('/erp/plugins/dev_tools_process.mjs'); let Cls = null;
        await M.activate({ db: hostDb, process: { defineProcess: (n, f) => { function Svr() { this.logs = []; } Svr.prototype.addLog = function (m) { this.logs.push(m); }; Svr.prototype.getParameter = function () { return this.params; }; Cls = f(Svr); } } });
        const o = new Cls(); o.params = Object.keys(par).map((n) => ({ getParameterName: () => n, getParameter: () => par[n] })); o.prepare();
        let summary = null, error = null; try { summary = o.doIt(); } catch (e) { error = e.message; }
        for (let i = 0; i < 60 && !window.__ERP_HOVER && !error && par.LoadHover === 'Y'; i++) await new Promise((r) => setTimeout(r, 100));
        for (let i = 0; i < 60 && !window.Query && !error && dbShape && par.LoadQuery !== 'N'; i++) await new Promise((r) => setTimeout(r, 100));
        let qrows = null, qsql = null, qerr = null, qwrite = null;
        if (window.Query && probe) { try { const q = new window.Query('AD_Window', 'AD_Window_ID=? OR AD_Window_ID=?').setParameters(probe.n, probe.y).setOnlyActiveRecords(true).setOrderBy('AD_Window_ID'); qsql = q.getSQL(); qrows = q.list(); } catch (e) { qerr = e.message; }
          try { new window.Query('AD_Window', '1=1; DELETE FROM AD_Window').list(); qwrite = 'ran'; } catch (e) { qwrite = 'refused'; } }
        return { summary, error, links, qrows, qsql, qerr, qwrite, hasQuery: !!window.Query, hasClass: !!window.CodeFactsQuery, qscript: !!document.querySelector('script[src*="code-facts/query.js"]'), hover: !!window.__ERP_HOVER, script: !!document.querySelector('script[src*="erp_hover.js"]'), logs: o.logs };
      }, [params, dbShape || null, PROBE]);
      await pg.close(); return { out, logs };
    }
    const ix = JSON.parse(fs.readFileSync(path.join(ROOT, 'devtools', 'hover', 'erp_index.json'), 'utf8')), want = 'vscode://file' + ix.root;
    const a = await drive(real.address().port, '127.0.0.1', { LoadHover: 'Y', OpenVSCode: 'Y' });
    say('§DEVP-DEV6 summary=' + a.out.summary + ' links=' + JSON.stringify(a.out.links) + ' hover=' + a.out.hover + ' erp_hover_log=' + a.logs.filter((l) => /§ERP_HOVER installed/.test(l)).join('|').slice(0, 90));
    check('DEV6-hover-loaded', 'on 127.0.0.1 the overlay is loaded into the page (script element, window.__ERP_HOVER, and its §ERP_HOVER installed line)', a.out.script && a.out.hover && a.logs.some((l) => /§ERP_HOVER installed index_entries=\d+/.test(l)) && !/index_entries=0/.test(a.logs.join(' ')), a.out);
    check('DEV6-link', 'exactly one vscode:// link was built and it is vscode://file<the tree root of erp_index.json> = ' + want, a.out.links.length === 1 && a.out.links[0] === want, a.out.links);
    const b = await drive(real.address().port, '127.0.0.1', { LoadHover: 'N', OpenVSCode: 'N', LoadQuery: 'N' }, 'sqljs');
    check('DEV6-params', 'all three parameters off: nothing loaded (no overlay, no Query), no link', !b.out.hover && !b.out.script && !b.out.hasQuery && !b.out.qscript && b.out.links.length === 0 && /nothing selected/.test(String(b.out.summary)), b.out);
    // ═══ DEV9: Query in the page asks the page's LIVE database, for both handle shapes the host gives ═══
    if (!PROBE) { incon++; say('§DEVP-DEV9 INCONCLUSIVE why=no inactive + active AD_Window pair in the seed'); }
    else {
      const fsSeed = new (await require(require('../../witness_kit/paths.js').nodeModule('sql.js'))()).Database(fs.readFileSync(path.join(ERP, 'ad_seed.db')));
      const hr = fsSeed.exec("SELECT * FROM AD_Window WHERE AD_Window_ID IN (?, ?) AND IsActive='Y' ORDER BY AD_Window_ID", [PROBE.n, PROBE.y])[0];
      const want = hr ? hr.values.map((v) => Object.fromEntries(hr.columns.map((cn, i) => [cn, v[i]]))) : [];
      for (const shape of ['sqljs', 'query']) {
        const qd = await drive(real.address().port, '127.0.0.1', { LoadHover: 'N', OpenVSCode: 'N', LoadQuery: 'Y' }, shape);
        say('§DEVP-DEV9 handle=' + shape + ' has_query=' + qd.out.hasQuery + ' rows=' + (qd.out.qrows ? qd.out.qrows.length : 'null') + ' want=' + want.length + ' write=' + qd.out.qwrite + ' err=' + qd.out.qerr + ' log=' + qd.logs.filter((l) => /§DEVTOOLS-QUERY/.test(l)).join('|'));
        check('DEV9-' + shape, 'on 127.0.0.1 the process loads query.js and window.Query answers from the page database: the rows = node hand SQL on the same file (' + want.length + ' row, the inactive window left out), the statement carries the brackets and IsActive=?, a smuggled write is refused',
          qd.out.hasQuery && qd.out.qscript && want.length === 1 && JSON.stringify(qd.out.qrows) === JSON.stringify(want) && /WHERE \(AD_Window_ID=\? OR AD_Window_ID=\?\) AND IsActive=\? ORDER BY/.test(String(qd.out.qsql)) && qd.out.qwrite === 'refused' && qd.logs.some((l) => l === '§DEVTOOLS-QUERY bound handle=' + shape), qd.out.qerr || { rows: qd.out.qrows && qd.out.qrows.length, sql: qd.out.qsql, has: qd.out.hasQuery, w: qd.out.qwrite });
      }
      fsSeed.close();
    }
    const c = await drive(real.address().port, 'dev.example', { LoadHover: 'Y', OpenVSCode: 'Y', LoadQuery: 'Y' }, 'sqljs');
    check('DEV7-refuses', 'on a non-local host name (dev.example) the process refuses, loads no overlay and builds no link', /only on a page served from localhost/.test(String(c.out.error)) && !c.out.hover && !c.out.script && !c.out.hasQuery && !c.out.hasClass && !c.out.qscript && c.out.links.length === 0, c.out);
    const d = await drive(mutant.address().port, 'dev.example', { LoadHover: 'Y', OpenVSCode: 'Y', LoadQuery: 'Y' }, 'sqljs');
    const mutantCaught = !(/only on a page served from localhost/.test(String(d.out.error)) && !d.out.script && d.out.links.length === 0) && d.out.hasQuery;
    check('DEV7-falsifier', 'with the host check removed the SAME judge sees the overlay load / the link built on dev.example (a witness that cannot fail is not one)', mutantCaught, d.out);
    // ═══ DEV10: the viewer / modeller loader (devtools/code-facts/query_page.js) ═══
    async function loader(port, hostName) {
      const pg = await br.newPage(), logs = []; pg.on('console', (m) => logs.push(m.text()));
      await pg.goto('http://' + hostName + ':' + port + '/erp/plugins/builtins.json');
      const o = await pg.evaluate(async () => { const s = document.createElement('script'); s.src = '/devtools/code-facts/query_page.js?' + Date.now(); document.head.appendChild(s);
        for (let i = 0; i < 30 && !window.Query; i++) await new Promise((r) => setTimeout(r, 100));
        return { hasQuery: typeof window.Query === 'function' && typeof window.Query.on === 'function', qscript: !!document.querySelector('script[src*="code-facts/query.js"]') }; });
      await pg.close(); return { o, logs };
    }
    const l1 = await loader(real.address().port, '127.0.0.1'), l2 = await loader(real.address().port, 'dev.example');
    const lm = await serve2((t) => t.replace("if (!/^(localhost|127\\.0\\.0\\.1|\\[::1\\]|::1)$/.test(h))", 'if (false)')), l3 = await loader(lm.address().port, 'dev.example');
    say('§DEVP-DEV10 local=' + JSON.stringify(l1.o) + ' other_host=' + JSON.stringify(l2.o) + ' falsifier=' + JSON.stringify(l3.o) + ' log=' + l2.logs.filter((l) => /§CF_QUERY_PAGE/.test(l)).join('|').slice(0, 80));
    check('DEV10-loader', 'query_page.js on 127.0.0.1 defines Query (the class, with .on) and says so; on dev.example it loads nothing and says refused; with its host check removed the same judge sees Query on dev.example',
      l1.o.hasQuery && l1.o.qscript && l1.logs.some((l) => /§CF_QUERY_PAGE loaded/.test(l)) && !l2.o.hasQuery && !l2.o.qscript && l2.logs.some((l) => /§CF_QUERY_PAGE refused/.test(l)) && l3.o.hasQuery, { l1: l1.o, l2: l2.o, l3: l3.o });
    await br.close(); real.close(); mutant.close(); lm.close();
  }
  say('§DEVP verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : incon ? 'PASS-WITH-INCONCLUSIVE' : 'PASS') + ' judged=' + judged + ' failed=' + failed + ' inconclusive=' + incon);
  process.exit(failed ? 1 : 0);
})().catch((e) => { _log('§DEVP-CRASH ' + (e && (e.stack || e.message))); process.exit(1); });
