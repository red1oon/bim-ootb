// ⚠ DO NOT REMOVE — PROBE P-FIND-TALK-ERP (beat 6 of prompts/FILM_NL_TALKBOX.md PART 5, §G18 (9)(c) follow-up rule 4). READ ITS OUTPUT (and viewer/tests/probe_find_talk_erp.log); the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: after the viewer's Find pushes a Project Order BY VOICE ("send to ERP" → "yes"), can the ERP page (erp/idempiere.html, GardenAdmin) then SHOW that order —
//   through the push's own "open ↗" link, and through ERP Talk ("Project" → the How To card → its Open action)? MEASURED, not assumed: every line below is what the real pages reported.
// ONE browser context (the viewer and the ERP share an origin, hence the OPFS store bim_project_orders.db that the ERP overlays on boot), HHS Office, headless, software GL, service workers blocked.
//   The viewer's voice = the documented test seam window.__findTalkTest (stub engine + recording speaker); ERP Talk is driven through the page's own voice adapter's `final()` as probe_erp_talk.js does.
// RUN: node viewer/tests/probe_find_talk_erp.js
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.sql': 'text/plain', '.png': 'image/png' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_find_talk_erp.log'), out = [];
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0, checks = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); return ok; };
const INIT = () => { window.__said = []; window.__stub = { listening: false, cb: null };
  window.__findTalkTest = { walkWait: 600000, say: t => { window.__said.push(t); return Promise.resolve(); }, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; window.__stub.listening = true; }, stop() { window.__stub.listening = false; }, setPhrases: async () => {}, level: () => 0.5 } }; };
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), ctx = await br.newContext({ viewport: { width: 1600, height: 1000 }, serviceWorkers: 'block' });
  await ctx.addInitScript(INIT);
  const pg = await ctx.newPage(), pl = [], er = []; pg.on('console', m => { const t = m.text(); if (/§PROJ_PUSH|§FIND_TALK (category|push|gate)|§NL_VOICE confirm/.test(t)) pl.push(t); }); pg.on('pageerror', e => er.push('viewer: ' + e.message)); pg.on('dialog', d => d.dismiss());
  await pg.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 });
  for (let i = 0; i < 3000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!window.__findTalk && !!document.getElementById('find-talk-pill'))); i++) await sleep(200); await sleep(1500);
  await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100);
  // NL_VOICE Part D D2: while a walk offers choices only the offered one is heard — changing topic = "stop" first (not before yes / no)
  const evS = async (pg2, t) => { if (!/^(yes|no)$/i.test(t)) await pg2.evaluate(() => window.__erpTalk.voice().final('stop')); return pg2.evaluate(x => window.__erpTalk.voice().final(x), t); };
  const say = async t => { if (!/^(yes|no)$/i.test(t)) await pg.evaluate(() => window.__stub.cb.final('stop')); return pg.evaluate(x => window.__stub.cb.final(x), t); }, saidNow = () => pg.evaluate(() => window.__said.slice()), cnt = () => pl.filter(l => /§PROJ_PUSH project=/.test(l)).length;
  const waitSaid = async re => { for (let i = 0; i < 200; i++) { const s = await saidNow(); if (s.some(x => re.test(x))) return s; await sleep(150); } return saidNow(); };
  const cats = await pg.evaluate(() => APP.findCategories()), c0 = cats.filter(c => c.mode === 'storey')[0] || cats[0];
  await say(c0.label); await waitSaid(/elements|cost|selected/); await sleep(800);
  await pg.evaluate(() => { window.__said.length = 0; }); await say('send to ERP'); await waitSaid(/Say yes to run/); await say('yes');
  for (let i = 0; i < 400 && cnt() < 1; i++) await sleep(150); const s2 = await waitSaid(/Project Order|Select|Nothing costable|not reported|ERP/); await sleep(800);
  const push = pl.find(l => /§PROJ_PUSH project=/.test(l)) || '', link = await pg.evaluate(() => { const a = document.getElementById('find-erp-open'); return a ? { shown: getComputedStyle(a).display !== 'none', text: a.textContent, href: a.getAttribute('href') } : null; });
  const persist = pl.find(l => /§PROJ_PUSH_PERSIST/.test(l)) || '', pid = (/§PROJ_PUSH_LINK project=(\d+)/.exec(pl.join('\n')) || [])[1];
  S('§PROBE category "' + c0.label + '" · push line: ' + push.slice(0, 220) + ' · ' + persist + ' · link ' + JSON.stringify(link) + ' · spoken ' + JSON.stringify(s2.filter(x => !/Say yes/.test(x)).slice(0, 2)));
  ck('E1', cnt() === 1 && !!pid && !!link && link.shown && /window=130&record=\d+/.test(link.href || ''), 'the voice push made ONE Project Order (id ' + pid + '), the viewer\'s "open ↗" link is shown: ' + JSON.stringify(link) + ' · OPFS store written: ' + /opfs=true/.test(persist));
  // beat 6a — the push's own link, opened in the SAME browser context (same origin = same OPFS), as a user's click would
  const href = link && link.href, erpUrl = href ? o + '/viewer/' + href : null;
  const e1 = await ctx.newPage(), el = []; e1.on('console', m => { const t = m.text(); if (/§IDEMPIERE-DEEPLINK|§BIM_ORDERS|§OVERLAY|bim_orders|§LOGIN|§SESSION/.test(t)) el.push(t); }); e1.on('pageerror', e => er.push('erp: ' + e.message)); e1.on('dialog', d => d.dismiss());
  await e1.goto(erpUrl, { waitUntil: 'domcontentloaded', timeout: 120000 }); await sleep(4000);
  const login = await e1.evaluate(() => ({ loginForm: !!document.querySelector('#idmp-login, .idmp-login, input[type=password]'), role: window.APP && window.APP.roleId, treeRows: document.querySelectorAll('#idmp-tree .idmp-row').length, url: location.href.replace(/^https?:\/\/[^/]+/, '') }));
  S('§PROBE 6a the push link as shipped (client=garden, no login param): ' + JSON.stringify(login) + ' · ' + JSON.stringify(el.slice(0, 4)));
  // beat 6b — the same record with the GardenAdmin login the film uses (probe_erp_talk.js / poc_zoom_across.js form)
  const e2 = await ctx.newPage(), el2 = []; e2.on('console', m => { const t = m.text(); if (/§IDEMPIERE-DEEPLINK|§BIM_ORDERS|§OVERLAY/.test(t)) el2.push(t); }); e2.on('pageerror', e => er.push('erp2: ' + e.message)); e2.on('dialog', d => d.dismiss());
  await e2.goto(o + '/erp/idempiere.html?login=GardenAdmin&window=130&record=' + pid, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await e2.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 120000 }).catch(() => {});
  let landed = null; for (let i = 0; i < 80; i++) { landed = el2.find(l => /§IDEMPIERE-DEEPLINK record=/.test(l)); if (landed) break; await sleep(500); }
  const rec = await e2.evaluate(p => { try { const r = window.__idmpDb.exec('SELECT C_Project_ID, Value, Name FROM C_Project WHERE C_Project_ID=?', [Number(p)]); return r.length ? r[0].values[0] : null; } catch (e) { return 'err ' + e.message; } }, pid);
  const shown = await e2.evaluate(() => { const t = document.body.innerText || ''; return { hasValue: /HHS_Office/.test(t), snippet: (document.querySelector('.idmp-form, #idmp-body, .idmp-body') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 160) }; });
  S('§PROBE 6b GardenAdmin deep link: ' + JSON.stringify(landed) + ' · db row ' + JSON.stringify(rec) + ' · on screen ' + JSON.stringify(shown));
  ck('E2', !!landed && /landed idx=/.test(landed) && Array.isArray(rec) && rec[0] === Number(pid), 'ERP window 130 (Project) landed on the pushed order: ' + JSON.stringify(landed) + ' · the record in the ERP db: ' + JSON.stringify(rec));
  // beat 6c — ERP Talk on a clean ERP page (GardenAdmin, NO deep link): say "Project" → the How To card → its open action → the Project window lists the pushed order. Differential: the order's name is NOT on screen before, IS after.
  await e1.close(); await e2.close();
  const e3 = await ctx.newPage(), el3 = []; e3.on('console', m => { const t = m.text(); if (/§HELP_LINK|§ERP_TALK (ask|act)|§IDEMPIERE-WINDOW|§WINDOW_OPEN|openWindow/.test(t)) el3.push(t.slice(0, 160)); }); e3.on('pageerror', e => er.push('erp3: ' + e.message)); e3.on('dialog', d => d.dismiss());
  await e3.goto(o + '/erp/idempiere.html?login=GardenAdmin', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await e3.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 120000 }).catch(() => {});
  await sleep(1500); const TOK = 'BIM: HHS_Office_Federated', before = await e3.evaluate(t => (document.body.innerText || '').includes(t), TOK);   // the pushed order's own Name in the ERP db (a plain building name also exists in the seed, so the token is the order's Name)
  await e3.evaluate(() => window.__idmpHowto.open()); await sleep(400);
  await e3.evaluate(() => document.getElementById('erp-talk-pill').click()); for (let i = 0; i < 80 && !(await e3.evaluate(() => !!(window.__erpTalk && window.__erpTalk.voiceReady))); i++) await sleep(250);
  const k1 = await evS(e3, 'Project'); await sleep(900);
  const card = await e3.evaluate(() => { const c = document.getElementById('idmp-howto-card'); return c ? { text: c.innerText.replace(/\s+/g, ' ').slice(0, 120), acts: [...c.querySelectorAll('a[data-help-win],a[data-help-new],a[data-help-proc],a[data-help-menu]')].map(a => a.textContent.trim()) } : null; });
  const k2 = await evS(e3, 'yes'); await sleep(3500);
  const after = await e3.evaluate(tok => { const t = document.body.innerText || ''; const i = t.indexOf(tok); return { has: i >= 0, around: i >= 0 ? t.slice(Math.max(0, i - 40), i + 80).replace(/\s+/g, ' ') : '', head: t.replace(/\s+/g, ' ').slice(0, 0), projects: window.__idmpDb ? window.__idmpDb.exec('SELECT COUNT(*) FROM C_Project')[0].values[0][0] : null }; }, TOK);
  const diag = await e3.evaluate(() => { const inputs = [...document.querySelectorAll('#idmp-main input, #idmp-main select, #idmp-main textarea')].filter(e => e.value).slice(0, 14).map(e => (e.getAttribute('data-ad-column') || e.id || e.name || e.className) + '=' + String(e.value).slice(0, 30)); const fv = c => { const e = document.querySelector('[data-ad-column="' + c + '"]'); return e ? (e.value != null ? e.value : e.textContent) : null; }; const t = (document.body.innerText || '').replace(/\s+/g, ' '), i = t.indexOf('Project'); const ids = ['idmp-body', 'idmp-main', 'idmp-form', 'idmp-grid', 'idmp-window'].map(x => [x, !!document.getElementById(x)]); const rows = [...document.querySelectorAll('tr, .idmp-row, .idmp-rec, [data-rec]')].length;
    return { inputs, viewMode: window._viewMode || null, dbProjects: (() => { try { return window.__idmpDb.exec('SELECT C_Project_ID, Value, AD_Client_ID FROM C_Project').map ? window.__idmpDb.exec('SELECT C_Project_ID, Value, AD_Client_ID FROM C_Project')[0].values : null; } catch (e) { return 'err ' + e.message; } })(), has990001: t.includes('990001'), hasBIM: t.includes('BIM:'), rows, ids, main: ((document.getElementById('idmp-main') || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 700), body: ((document.getElementById('idmp-body') || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 500) }; });
  const asks = []; for (const q of ['#990001', 'HHS_Office_Federated', 'BIM: HHS_Office_Federated', '990001']) { await e3.evaluate(x => window.__idmpHowto.ask(x), q); await sleep(900);
    asks.push([q, await e3.evaluate(() => { const c = document.getElementById('idmp-howto-card'); return c ? c.innerText.replace(/\s+/g, ' ').slice(0, 70) : null; })]); }
  const shownRec = await e3.evaluate(() => { const v = [...document.querySelectorAll('#idmp-main input')].map(e => e.value).filter(Boolean); return { searchKey: v.includes('Standard') ? 'Standard' : (v.includes('HHS_Office_Federated') ? 'HHS_Office_Federated' : null), dbProjects: window.__idmpDb.exec('SELECT C_Project_ID, Value FROM C_Project ORDER BY C_Project_ID')[0].values }; });
  const opened = el3.some(l => /§ERP_TALK act win 130/.test(l)) && el3.some(l => /§HELP_LINK window=130 onMenu=true/.test(l)), inDb = shownRec.dbProjects.some(r => r[0] === Number(pid));
  S('§BEAT6 push_link_lands_on_order=' + /landed idx=\d+/.test(landed || '') + ' (login=GardenAdmin deep link) · the link as shipped (client=garden) needs the login first: loginForm=' + login.loginForm + ' · ERP Talk "Project" → "yes": window 130 opened=' + opened + ', record shown=' + JSON.stringify(shownRec.searchKey) + ', pushed order in the window\'s table=' + inDb + ' (projects ' + JSON.stringify(shownRec.dbProjects.map(r => r[1])) + ') · talk_only_shows_the_order=' + (shownRec.searchKey === 'HHS_Office_Federated') + ' · asks ' + JSON.stringify(asks));
  ck('E3', opened && inDb && shownRec.searchKey !== null, 'MEASURED (not asserted to be good): ERP Talk "Project" → "yes" opens window 130 at record "' + shownRec.searchKey + '"; the pushed order is in the table but ' + (shownRec.searchKey === 'HHS_Office_Federated' ? 'IS' : 'is NOT') + ' the record shownRec; "#990001" / its name / its number answer: ' + JSON.stringify(asks.map(x => x[1])));
  // beat 6d (§G18 (9)(c) follow-up 2): ERP Talk by NUMBER — a clean ERP page (GardenAdmin, NO deep link), the voice adapter's `final()` as probe_erp_talk.js drives it: "number nine nine zero zero zero one" → the How To is asked #990001,
  //   the key lookup finds C_Project 990001 in window 130, opens it (state read), the page's own sentence is the reply. Turns are recorded by wrapping the facade's ask (the headless page has no speech voice).
  await e3.close(); const e5 = await ctx.newPage(), el5 = []; e5.on('console', m => { const t = m.text(); if (/§HELP_DOC|§ERP_TALK (number|ask)|§NL_VOICE (open|snap)|§ZOOM|§IDEMPIERE-DEEPLINK/.test(t)) el5.push(t.slice(0, 260)); }); e5.on('pageerror', e => er.push('erp5: ' + e.message)); e5.on('dialog', d => d.dismiss());
  await e5.goto(o + '/erp/idempiere.html?login=GardenAdmin', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await e5.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 120000 }).catch(() => {});
  await sleep(1500); await e5.evaluate(() => window.__idmpHowto.open()); await sleep(400);
  await e5.evaluate(() => document.getElementById('erp-talk-pill').click()); for (let i = 0; i < 80 && !(await e5.evaluate(() => !!(window.__erpTalk && window.__erpTalk.voiceReady))); i++) await sleep(250);
  await e5.evaluate(() => { const F = window.__erpTalk.facade, a = F.ask; window.__turns = []; F.ask = async t => { const r = await a(t); window.__turns.push({ t, text: r && r.text, kind: r && r.kind }); return r; }; });
  const kn = await evS(e5, 'number nine nine zero zero zero one'); await sleep(2500);
  const st5 = await e5.evaluate(() => ({ st: window.__idmpHowto.state(), last: window.__idmpHowto.lastDoc, turns: window.__turns.slice(), choices: window.__erpTalk.facade.choicesNow(30), links: [...document.querySelectorAll('#idmp-howto-card a[data-help-doc]')].map(a => a.textContent.trim() + '|' + a.getAttribute('data-help-doc')) }));
  // the pushed id is shared: the push also writes the products / categories it needs with ids from the same range, so ONE number is found in several windows (a list, never a guess); the walk offers them by window name — beat 6 is two spoken lines
  const kn1 = await evS(e5, 'open Project'); await sleep(3500);
  const st6 = await e5.evaluate(() => ({ st: window.__idmpHowto.state(), turns: window.__turns.slice(), row: (() => { try { const r = window.__idmpDb.exec('SELECT C_Project_ID, Value, Name FROM C_Project WHERE C_Project_ID=990001'); return r.length ? r[0].values[0] : null; } catch (e) { return 'err ' + e.message; } })() }));
  const keyLines = el5.filter(l => /§HELP_DOC key number="990001"/.test(l)), openLines = el5.filter(l => /§HELP_DOC open window=130 pk=990001/.test(l));
  S('§PROBE 6d ERP Talk by number: voice ' + JSON.stringify(kn) + ' · turn ' + JSON.stringify(st5.turns[0]) + ' · the list on screen (' + st5.links.length + ' windows) ' + JSON.stringify(st5.links) + ' · the walk offers ' + JSON.stringify(st5.choices.slice(0, 4)) + ' · then voice "open Project" ' + JSON.stringify(kn1) + ' → turn ' + JSON.stringify(st6.turns[1]) + ' · state win=' + st6.st.win + ' key=' + st6.st.key + ' · db row ' + JSON.stringify(st6.row) + ' · ' + keyLines.join(' | ') + ' · ' + openLines.join(' | '));
  ck('E5', keyLines.length === 1 && st5.turns.length === 1 && st5.turns[0].t === '#990001' && st5.turns[0].text === 'Several records numbered ' + pid + ': pick one on the screen.' && st5.links.some(x => /^Project\|130\|/.test(x)) && st5.choices.indexOf('open Project') >= 0
    && openLines.length === 1 && st6.st.win === 130 && Number(st6.st.key) === Number(pid) && st6.turns.length === 2 && st6.turns[1].text === 'Opening Project.' && Array.isArray(st6.row) && st6.row[0] === Number(pid),
    'BEAT 6 BY VOICE: "number nine nine zero zero zero one" → ONE `§HELP_DOC key` line, a list of ' + st5.links.length + ' windows holding id ' + pid + ' (Project among them, offered as "open Project"); "open Project" → ERP window ' + st6.st.win + ' on record ' + st6.st.key + ' (the pushed order ' + pid + '), spoken ' + JSON.stringify(st6.turns[1] && st6.turns[1].text));
  const kn2 = await evS(e5, 'number nine nine nine nine nine nine'); await sleep(1500);
  const t2 = await e5.evaluate(() => window.__turns.slice(-1)[0]); ck('E6', !!t2 && t2.t === '#999999' && t2.text === 'No document or record 999999.', 'an unknown number is refused aloud: ' + JSON.stringify(t2));
  await e5.close();
  ck('E4', er.length === 0, 'page errors: ' + er.length + (er.length ? ' ' + JSON.stringify(er.slice(0, 3)) : ''));
  S('§P-FIND-TALK-ERP checks=' + checks + ' fail=' + fail + ' verdict=' + (checks < 4 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('§P-FIND-TALK-ERP ERROR ' + (e && e.stack || e)); process.exit(2); });
