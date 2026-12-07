// ⚠ DO NOT REMOVE — Scope: the OFFLINE wiring of the film "Walk There" (prompts/FILM_NL_TALKBOX.md PART 8; same wiring as PART 7), shared by take_walk.js (the take) and offline_control.js (the red control that plants an outside request).
//   After the app has loaded: context.setOffline(true) + ONE route over every request: a LOCAL one (this machine's own static server) is answered by node from the local server (a device would answer from its PWA cache: the service worker is blocked in this
//   harness), anything else is ABORTED and counted. Every request attempted from then on is counted. The film witness FAILS if any request left the machine (blocked > 0 means the app TRIED; nonlocal_responses > 0 means one got through).
'use strict';
const isLocal = u => /^(http:\/\/127\.0\.0\.1[:/]|data:|blob:|about:)/.test(u);
async function wireOffline(ctx, S) {
  const OFF = { requests: 0, local: 0, blocked: 0, finished_nonlocal: 0, failed: 0, nonlocal_failed: 0, urls: [] };
  ctx.on('request', r => { OFF.requests++; if (isLocal(r.url())) OFF.local++; else OFF.urls.push(r.url().slice(0, 120)); });
  ctx.on('requestfailed', r => { if (!isLocal(r.url())) OFF.nonlocal_failed++; });
  ctx.on('response', r => { if (!isLocal(r.url())) OFF.finished_nonlocal++; });
  await ctx.route('**/*', async r => {
    const u = r.request().url();
    if (isLocal(u)) { try { await r.fulfill({ response: await r.fetch() }); } catch (e) { OFF.failed++; S('§FILM_OFFLINE local request failed: ' + u.replace(/^https?:\/\/[^/]+/, '') + ' ' + e.message.slice(0, 80)); try { await r.abort(); } catch (e2) { /* gone */ } } }
    else { OFF.blocked++; S('§FILM_OFFLINE BLOCKED (would have left the machine): ' + u.slice(0, 120)); await r.abort('internetdisconnected'); }
  });
  await ctx.setOffline(true);
  return OFF;
}
const line = OFF => '§FILM_OFFLINE requests=' + OFF.requests + ' blocked=' + OFF.blocked + ' local=' + OFF.local + ' failed=' + OFF.failed + ' nonlocal_responses=' + OFF.finished_nonlocal + ' ' + JSON.stringify(OFF.urls.slice(0, 8));
module.exports = { wireOffline, isLocal, line };
