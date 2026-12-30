// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter T, T3 (a witnessed building is served under its REAL name). Issue: bim-ootb #4319.
//   Witness: witness_kit/tests/witness_serve_building.js (W-SERVE-BUILDING). Read the log after every run: exit code is not evidence.
// ISSUE: the viewer asks for buildings/patches/<db file name>.sql beside the database it opens (viewer/scene.js A._applyPendingPatch). A witness that serves a building as
//   /buildings/__w.db asks for patches/__w.db.sql, gets 404, and judges a page no user of that building sees.
// WHAT: serveBuilding(dbPath, o) starts a static server of the repo with that database at /buildings/<its own file name>, patches and all.
//   An alias (o.as) must say what happens to the patch: { as, patch: true } serves the building's patch files under the alias too; { as, patch: false, why: '<reason>' } serves
//   none and prints the reason. An alias that says neither throws.
// USE:  const { serveBuilding } = require('<…>/witness_kit/serve.js'); const s = await serveBuilding(db); await page.goto(s.page('viewer/viewer.html')); … s.close();
//   s = { base, url, page(rel, query), patches: [file names served], line, close() }. o.root: another tree (default this repo) · o.log: where the § line goes (default console.log).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.sql': 'text/plain', '.xml': 'text/xml' };

/** The patch files of one database: every buildings/patches/<name>.<something> the loader may ask for (.sql, .qto.sql, .lightfield.bin, .prebake.json); the .manifest.json notes are not served to a page. */
function patchesOf(root, name) {
  let all = []; try { all = fs.readdirSync(path.join(root, 'buildings', 'patches')); } catch (e) { return []; }
  return all.filter(f => f.startsWith(name + '.') && !f.endsWith('.manifest.json')).sort();
}
/** @param {string} dbPath @param {{as?:string, patch?:boolean, why?:string, root?:string, port?:number, log?:Function}} [o] */
async function serveBuilding(dbPath, o) {
  o = o || {}; const root = path.resolve(o.root || path.join(__dirname, '..')), real = path.basename(dbPath), name = o.as ? path.basename(o.as) : real, alias = name !== real, has = patchesOf(root, real);
  if (!fs.existsSync(dbPath) || fs.statSync(dbPath).size < 100) throw new Error('serveBuilding: no database at ' + dbPath + ' (or a pointer stub)');
  if (alias && o.patch !== true && !(o.patch === false && String(o.why || '').trim())) throw new Error('serveBuilding: ' + real + ' served as ' + name + ' would lose its patch: say { patch: true } to serve the patch under that name too, or { patch: false, why: "<reason>" }');
  if (!alias && o.patch === false) throw new Error('serveBuilding: { patch: false } goes with an alias (as): under its own name a building is served as its users get it');
  const map = new Map([['/buildings/' + name, path.resolve(dbPath)]]), served = alias && o.patch === false ? [] : has;
  for (const f of served) map.set('/buildings/patches/' + name + f.slice(real.length), path.join(root, 'buildings', 'patches', f));
  const srv = http.createServer((q, r) => {
    let u; try { u = path.posix.normalize(decodeURIComponent(q.url.split('?')[0])); } catch (e) { r.writeHead(400); return r.end(); }
    const f = map.get(u) || path.join(root, u);
    if ((!map.has(u) && !f.startsWith(root + path.sep)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok, no) => { srv.once('error', no); srv.listen(o.port || 0, '127.0.0.1', ok); });
  const base = 'http://127.0.0.1:' + srv.address().port, url = '/buildings/' + name;
  const line = '§SERVE_BUILDING file=' + real + ' as=' + name + ' alias=' + (alias ? 'Y' : 'N') + ' patch=' + (alias && o.patch === false ? 'NOT-SERVED why=' + JSON.stringify(o.why) + (has.length ? ' (this building has ' + has.length + ': the page is not the one its users get)' : ' (it has none)') : has.length ? 'served:' + has.join(',') : 'none (this building has no patch)');
  (o.log || console.log)(line);
  return { base, url, patches: served, line, page: (rel, query) => base + '/' + rel.replace(/^\//, '') + '?db=' + url + (query ? '&' + query : ''), close: () => new Promise(ok => { srv.close(ok); if (srv.closeAllConnections) srv.closeAllConnections(); }) };
}
module.exports = { serveBuilding, patchesOf };
