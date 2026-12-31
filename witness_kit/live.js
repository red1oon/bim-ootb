// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/BETA_LANE.md §LIVE-CHECKS (a Beta check-sheet row is judged on the released site, and says which
//   version it judged). Witnesses: viewer/tests/witness_beta_v1_terminal.js and witness_beta_v7_own_ifc.js run it. Read the log after every run.
// ISSUE: a pass on a test copy says nothing about what a user gets; and a live pass with no version on it cannot be repeated or dated.
// WHAT:  liveBase()    — the site to judge, from env LIVE_URL ('1' = the public site); null = not asked, the witness keeps its own default.
//        liveVersion() — §LIVE_VERSION: the app's service-worker CACHE_VERSION and erp/version.json's release/commit, read from that site now.
//        tileUrl()     — the address the front door's building tile opens, read from that site's own index.html (never retyped here).
// PROVES: witness_kit/live.js
'use strict';
const SITE = 'https://red1oon.github.io/bim-ootb/';

/** @returns {string|null} the base address ending in '/', or null when LIVE_URL is not set. */
function liveBase(env) {
  const v = String((env || process.env).LIVE_URL || '').trim();
  return v ? (v === '1' ? SITE : v).replace(/\/?$/, '/') : null;
}
async function text(url) {
  const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('http ' + r.status + ' ' + url);
  return r.text();
}
/** @param {string} base @param {'viewer'|'modeller'|'erp'} app @returns {Promise<{ok:boolean, cache:string, sha:string, release:string, line:string}>} */
async function liveVersion(base, app) {
  let cache = 'unread', sha = 'unread', release = 'unread', date = 'unread';
  try { cache = ((await text(base + app + '/sw.js')).match(/CACHE_VERSION\s*=\s*["']([^"']+)["']/) || [])[1] || 'unread'; } catch (e) { /* stays unread */ }
  try { const j = JSON.parse(await text(base + 'erp/version.json')); sha = j.sha || sha; release = j.version || release; date = j.date || date; } catch (e) { /* stays unread */ }
  const line = '§LIVE_VERSION url=' + base + ' app=' + app + ' cache=' + cache + ' release=' + release + ' commit=' + sha + ' date=' + date;
  return { ok: cache !== 'unread', cache, sha, release, line };
}
/** The viewer address of the front door's tile `name` (index.html openBuilding: bld.gh || _prodBase, + 'buildings/' + bld.db). */
async function tileUrl(base, name) {
  const html = await text(base + 'index.html');
  const prod = (html.match(/_prodBase\s*=\s*["']([^"']+)["']/) || [])[1];
  const row = (html.match(new RegExp("['\"]" + name + "['\"]\\s*:\\s*\\{([^}]*)\\}")) || [])[1];
  const db = row && (row.match(/db\s*:\s*["']([^"']+)["']/) || [])[1];
  if (!prod || !db) throw new Error('tileUrl: no tile "' + name + '" in ' + base + 'index.html');
  const gh = (row.match(/gh\s*:\s*["']([^"']+)["']/) || [])[1];
  return base + 'viewer/viewer.html?db=' + (gh || prod) + 'buildings/' + db + '&ghost=1';
}
/** For a witness that counts its own steps. Call it BEFORE the run: it reads the version when `url` is a released site. The returned say(tag, counts) prints the
 *  one verdict line. No step judged, an inconclusive step, an unreadable version, or a site that was redeployed during the run is INCONCLUSIVE, never PASS. */
function watchSite(app, url) {
  const m = String(url || '').match(/^(https?:\/\/(?!localhost|127\.)[^?#]*\/)(?:viewer|modeller|erp)\//);
  const first = m ? liveVersion(m[1], app) : null;
  return async function say(tag, n) {
    let site = ' site=local', ok = true;
    if (m) { const a = await first, b = await liveVersion(m[1], app); console.log(a.line);
      const same = a.cache === b.cache; ok = a.ok && same;
      site = ' site=live cache=' + a.cache + ' commit=' + a.sha + (same ? '' : ' redeployedDuringRun=' + b.cache); }
    const verdict = n.fail ? 'FAIL' : (n.inconclusive || !n.pass || !ok) ? 'INCONCLUSIVE' : 'PASS';
    console.log('§' + tag + ' verdict=' + verdict + ' pass=' + n.pass + ' fail=' + n.fail + ' inconclusive=' + (n.inconclusive || 0) + site);
    return verdict;
  };
}
module.exports = { SITE, liveBase, liveVersion, tileUrl, watchSite };
