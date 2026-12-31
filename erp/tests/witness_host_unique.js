#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-HOST-UNIQUE. SPEC: bim-ootb prompts/SPEC_HOST_UNIQUE.md. READ THE LOG after every run: the §-lines are the verdict, not the exit code.
// THE ISSUE it proves/disproves: a window Save wrote a second record with the same key (a Product's Search Key), which legacy's DATABASE refuses by a unique index.
//   The real idempiere.html (GardenWorld admin), through CrudOverlay's commit funnel (__crud.applyOp), the path of every form / grid Save.
//   ORACLE = PostgreSQL itself: a copy of the same stored row under a new key, in a rolled-back transaction.
// U1 X of N tab tables that have a unique index beside the key · U2 UPDATE · U3 legacy's words on the status line · U4 a new key is accepted, here and there.
// Break (must FAIL): HOSTUQ_BREAK=nogate (the page is served crud_overlay.js without the rule); HOSTUQ_LIMIT=n takes the first n tables; dictionary tables are left out of a break run, the page reloads itself when one is written.
'use strict';
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright'));
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { Witness } = require('../../witness_kit/contract.js');
const ROOT = path.join(__dirname, '..', '..'), BREAK = process.env.HOSTUQ_BREAK || '', PGDB = process.env.UNIQUE_PGDB || 'idempiere';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png' };
const log = m => console.log(m), rows = [];
const add = (id, state, detail) => { rows.push({ id, state, detail: JSON.stringify(detail === undefined ? '' : detail).slice(0, 900) }); log('  §HOST_UNIQUE ' + id + ' ' + state + ' ' + rows[rows.length - 1].detail); };
const GATE = "if (!err && typeof ML.uniqueError === 'function') {";
const DUP = /duplicate key value violates unique constraint "([^"]+)"/;
const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, p);
  fs.stat(f, (e, s) => { if (e || s.isDirectory()) { r.writeHead(404); r.end(); return; }
    if (BREAK === 'nogate' && /\/crud_overlay\.js$/.test(p)) { const src = fs.readFileSync(f, 'utf8'); if (src.indexOf(GATE) < 0) { r.writeHead(500); r.end(); return; } const b = Buffer.from(src.replace(GATE, 'if (false) {')); r.writeHead(200, { 'Content-Type': 'text/javascript', 'Content-Length': b.length }); r.end(b); return; }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Content-Length': s.size }); fs.createReadStream(f).pipe(r); }); });
const psql = (sql, err) => cp.spawnSync('bash', ['-c', 'docker exec -i postgres psql -U postgres -d ' + PGDB + ' -tA -F "|" ' + (err ? '2>&1 >/dev/null' : '2>/dev/null')], { input: sql, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout;
// the same row under a new key: what PostgreSQL says. Rolled back.
const pgCopy = l => l.map(c => '\\warn §T ' + c.t + '\nBEGIN;\nINSERT INTO adempiere.' + c.t + ' SELECT (jsonb_populate_record(null::adempiere.' + c.t + ", to_jsonb(x) || '" + JSON.stringify(c.over).replace(/'/g, "''") + "'::jsonb)).* FROM adempiere." + c.t + ' x WHERE ' + c.pk + '=' + Number(c.id) + ';\nROLLBACK;\n').join('');
const pgSaid = txt => { const out = {}; let cur = null; txt.split('\n').forEach(l => { const m = /^§T (\S+)/.exec(l); if (m) { cur = m[1]; out[cur] = ''; } else if (cur) out[cur] += l + '\n'; }); return out; };

(async () => {
  const PG = /^1/.test(psql('select 1')); if (!PG) add('U1', 'INCONCLUSIVE', 'the postgres container does not answer');
  await new Promise(r => srv.listen(0, r));
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  try {
    const pg = await (await browser.newContext({ viewport: { width: 1440, height: 810 } })).newPage();
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?lang=en_US', { waitUntil: 'networkidle' });
    await pg.waitForFunction(() => !!window.__idmpDb, null, { timeout: 60000 });
    await pg.waitForFunction(() => document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0);
    await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await pg.waitForSelector('#idmp-login-step1:visible');
    await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('GardenAdmin'))"); await pg.waitForSelector('#idmp-login-step2:visible'); await pg.click('#idmp-login-ok');
    await pg.waitForFunction(() => document.querySelector('#idmp-tree') && document.querySelector('#idmp-tree').children.length > 0);
    const seed = sql => pg.evaluate(s => { const r = window.__idmpDb.exec(s); return r.length ? r[0].values.map(v => Object.fromEntries(r[0].columns.map((c, i) => [c.toLowerCase(), v[i]]))) : []; }, sql);
    const std = await pg.evaluate(() => ({ actor: window.APP.actor, clientId: window.APP.clientId, orgId: window.APP.orgId != null ? window.APP.orgId : 0 }));
    const apply = op => pg.evaluate(o => new Promise(res => { const t = setTimeout(() => res({ timeout: true }), 15000); o._onDone = r => { clearTimeout(t); res(r && { ok: r.ok, error: r.error } || {}); }; window.__crud.applyOp(o, null); }), op);
    const create = (t, fields) => apply({ op_type: 'CRUD_CREATE', key: t, table: t, verb: 'create', id: null, fields, cas: null, op_uuid: null, stdDefaults: std });

    // the population: every physical table under a window tab with a unique index that is neither its key nor its _uu
    const tabs = new Set((await seed("SELECT DISTINCT lower(t.TableName) n FROM AD_Tab b JOIN AD_Window w ON w.AD_Window_ID=b.AD_Window_ID AND w.IsActive='Y' JOIN AD_Table t ON t.AD_Table_ID=b.AD_Table_ID WHERE b.IsActive='Y' AND t.IsView='N'")).map(r => r.n));
    const phys = new Set((await seed("SELECT lower(name) n FROM sqlite_master WHERE type='table'")).map(r => r.n));
    const byT = {}; (await seed('SELECT tablename, indexname, columns FROM ad_ddl_unique')).forEach(r => { const c = String(r.columns).split(',').map(x => x.trim().toLowerCase()); if (c.length === 1 && (c[0] === r.tablename + '_id' || c[0] === r.tablename + '_uu')) return; (byT[r.tablename] = byT[r.tablename] || []).push({ n: r.indexname, c }); });
    let pop = Object.keys(byT).filter(t => tabs.has(t) && phys.has(t)).sort(); const N0 = pop.length;
    const cases = [], none = [];
    for (const t of pop) { const pk = t + '_id'; let got = null;
      for (const ix of byT[t]) { if (got || ix.c.includes(pk)) continue;
        const r = await seed('SELECT * FROM ' + t + ' WHERE ' + ix.c.map(c => c + ' IS NOT NULL').concat(pk + ' IS NOT NULL').join(' AND ') + ' LIMIT 1').catch(() => []); if (r[0]) got = r[0]; }
      if (got) cases.push({ t, pk, id: got[pk], row: got }); else none.push(t); }
    const over = c => ({ [c.pk]: 999999991, [c.t + '_uu']: 'a0000000-0000-4000-8000-0000000000ac' });
    const strip = c => { const f = Object.assign({}, c.row); delete f[c.pk]; delete f[c.t + '_uu']; Object.keys(f).forEach(k => { if (f[k] == null) delete f[k]; }); return f; };
    const said = PG ? pgSaid(psql(pgCopy(cases.map(c => ({ t: c.t, pk: c.pk, id: c.id, over: over(c) }))), true)) : {};
    const judge = cases.filter(c => DUP.test(said[c.t] || '')).filter(c => !BREAK || !/^ad_/.test(c.t)).slice(0, Number(process.env.HOSTUQ_LIMIT) || undefined), notJudged = cases.filter(c => !DUP.test(said[c.t] || ''));
    log('§HOST_UNIQUE_DATA postgres=' + (PG ? PGDB : 'ABSENT') + ' tables_with_such_an_index=' + N0 + ' no_row_with_a_full_key=' + none.length + ' copy_refused_by_postgres=' + judge.length + ' not_refused_there(no such row, or another error)=' + notJudged.length + ' ' + notJudged.slice(0, 6).map(c => c.t + ':' + String(said[c.t]).trim().slice(0, 60)).join(' | ') + (BREAK ? ' BREAK=' + BREAK : ''));
    if (PG && !judge.length) add('U1', 'INCONCLUSIVE', 'no table judged');
    else if (PG) { let x = 0, same = 0; const bad = [];
      for (const c of judge) { const r = await create(c.t, strip(c)), h = DUP.exec(String(r.error || '')); if (h) { x++; if (h[1] === DUP.exec(said[c.t])[1]) same++; } else bad.push({ t: c.t, host: r.timeout ? 'no answer' : r.ok ? 'ACCEPTED' : String(r.error).slice(0, 90), pg: DUP.exec(said[c.t])[1] }); }
      add('U1', x === judge.length ? 'PASS' : 'FAIL', { refused: x + ' of ' + judge.length, same_index_named: same, first: bad.slice(0, 8) }); }

    // U3 before anything else writes the status line
    const p = (await seed("SELECT * FROM M_Product WHERE AD_Client_ID=11 AND IsActive='Y' ORDER BY M_Product_ID LIMIT 2"));
    const pc = { t: 'm_product', pk: 'm_product_id', id: p[0].m_product_id, row: p[0] };
    const line = async () => pg.evaluate(() => { const e = document.getElementById('idmp-status-main'); return { text: e && e.textContent, error: e && e.getAttribute('data-error') }; });
    await create('m_product', strip(pc)); const l1 = await line();
    const words = psql("select msgtext from adempiere.ad_message where value='SaveErrorNotUnique'").split('\n')[0].trim();
    add('U3', !words ? 'INCONCLUSIVE' : l1.error === '1' && l1.text.indexOf(words) === 0 && DUP.test(l1.text) ? 'PASS' : 'FAIL', { line: l1.text, legacy: words });

    const upd = (id, col, o, n) => apply({ op_type: 'CRUD_UPDATE', key: 'm_product', table: 'm_product', verb: 'update', id, changes: { [col]: { old: o, new: n } }, op_uuid: null });
    const a = await upd(p[1].m_product_id, 'value', p[1].value, p[0].value), b = await upd(p[1].m_product_id, 'description', p[1].description, 'W-HOST-UNIQUE'), c = await upd(p[1].m_product_id, 'value', p[1].value, 'W-HUQ-OWN');
    add('U2', DUP.test(String(a.error)) && b.ok === true && c.ok === true ? 'PASS' : 'FAIL', { to_a_taken_key: a, other_column: b, to_a_free_key: c });

    const f = strip(pc); f.value = 'W-HUQ-NEW'; f.name = 'W HUQ New'; const n1 = await create('m_product', f), n2 = await create('m_product', f);
    const pgNew = PG ? pgSaid(psql(pgCopy([{ t: 'm_product', pk: 'm_product_id', id: pc.id, over: Object.assign(over(pc), { value: 'W-HUQ-NEW', name: 'W HUQ New', upc: null, sku: null }) }]), true)).m_product : 'absent';
    add('U4', n1.ok === true && DUP.test(String(n2.error)) && !/ERROR/.test(pgNew) ? 'PASS' : 'FAIL', { first: n1, the_same_again_unsaved_seed: n2, postgres_on_the_first: pgNew.trim() || 'accepted' });
    add('no page error', errs.length ? 'FAIL' : 'PASS', errs.slice(0, 3));
  } finally { await browser.close(); srv.close(); }
  const r = Witness('HOST_UNIQUE').population(() => rows).schema({ type: 'object', required: ['id', 'state'], properties: { state: { enum: ['PASS', 'FAIL', 'INCONCLUSIVE'] } } })
    .invariant('no row failed', l => l.every(x => x.state !== 'FAIL')).invariant('every row was judged', l => l.length === 5 && l.every(x => x.state !== 'INCONCLUSIVE'))
    .redControl(l => l.map((x, i) => i ? x : Object.assign(x, { state: 'FAIL' }))).run(log);
  const v = rows.some(x => x.state === 'FAIL') ? 'FAIL' : rows.length !== 5 || rows.some(x => x.state === 'INCONCLUSIVE') ? 'INCONCLUSIVE' : r.fail ? 'FAIL' : 'PASS';
  log('§HOST_UNIQUE_VERDICT ' + v + ' rows=' + rows.length + (BREAK ? ' (HOSTUQ_BREAK=' + BREAK + ': FAIL expected)' : ''));
  process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2);
})().catch(e => { log('§HOST_UNIQUE_VERDICT FAIL harness ' + (e && e.stack || e)); process.exit(1); });
