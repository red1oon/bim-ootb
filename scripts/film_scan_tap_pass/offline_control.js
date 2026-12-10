// ⚠ DO NOT REMOVE — Scope: the RED CONTROL of the OFFLINE witness (prompts/FILM_NL_TALKBOX.md PART 7). A throw-away page on a local server, the SAME wiring as the take (offline_wire.js), then ONE planted request to an outside host (https://example.com/): it must be
//   ABORTED (blocked=1, nonlocal_responses=0: nothing leaves) AND counted, so the film witness's rule (blocked > 0 or nonlocal_responses > 0 = FAIL) would catch an app that tried. A local request in the same run is answered (local=1).
//   READ THE LOG: INCONCLUSIVE if the planted request was not seen. Run: node offline_control.js <log>
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright'); const { wireOffline, line } = require('./offline_wire.js');
(async () => {
  const out = []; const S = m => { out.push(m); console.log(m); };
  const srv = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': q.url.startsWith('/ping') ? 'text/plain' : 'text/html' }); r.end(q.url.startsWith('/ping') ? 'pong' : '<html><body>control</body></html>'); }).listen(0, '127.0.0.1'); await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch(); const ctx = await br.newContext(); const pg = await ctx.newPage(); await pg.goto(o + '/');
  const OFF = await wireOffline(ctx, S);
  const r1 = await pg.evaluate(async () => { try { const r = await fetch('https://example.com/planted'); return 'RESPONSE ' + r.status; } catch (e) { return 'refused: ' + e.message; } });
  const r2 = await pg.evaluate(async () => { try { const r = await fetch('/ping'); return 'RESPONSE ' + r.status + ' ' + (await r.text()); } catch (e) { return 'refused: ' + e.message; } });
  S('§FILM_OFFLINE_CONTROL planted outside request -> ' + r1 + ' · local request -> ' + r2); S(line(OFF).replace('§FILM_OFFLINE ', '§FILM_OFFLINE_CONTROL '));
  const caught = OFF.blocked === 1 && OFF.finished_nonlocal === 0 && /^refused/.test(r1) && OFF.local >= 1 && /RESPONSE 200 pong/.test(r2);
  S('§FILM_OFFLINE_CONTROL verdict=' + (OFF.requests === 0 ? 'INCONCLUSIVE (no request seen)' : caught ? 'PASS (the planted request was counted and blocked, nothing left, the local one was answered; the film rule blocked>0 -> FAIL would catch an app that tried)' : 'FAIL'));
  if (process.argv[2]) fs.writeFileSync(process.argv[2], out.join('\n') + '\n'); await br.close(); srv.close(); process.exit(caught ? 0 : 1);
})();
