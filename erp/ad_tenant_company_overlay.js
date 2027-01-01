// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - W-TENANT-COMPANY (bim-compiler prompts/MIGRATE_INSTALL_TENANT.md). READ THE LOG: §TENANT_COMPANY.
//   A tenant that came into the seed with partners and products only is not a company: no warehouse, price list, document type, calendar, unit, so New offers a document nobody can complete.
//   Legacy has no such client: Initial Client Setup makes them with it (MSetup.java:184 sequences, :473 calendar, :710-781 document types, :1302 warehouse, :1333 price list), and writes the client's AD_ClientInfo row first (MSetup.java:195, MClient.java:489). So the mark is that row:
//   a tenant of FILES without AD_ClientInfo gets its own rows, once; one that has it is left alone, whatever its user changed since.
//   The rows are patches/tenant_<client>.sql, extracted from the tenant's own source by patches/build_tenant_company.mjs. Not a line of a hashed patch: the Team base does not move (boot_overlays.js).
//   All or nothing: a statement that fails takes the whole file back and is named.
(function (global) {
  'use strict';
  var NODE = typeof module !== 'undefined' && !!module.exports && typeof process !== 'undefined' && !!process.versions && !!process.versions.node;
  function log(m) { try { console.log(m); } catch (e) {} }
  var FILES = { 13: 'tenant_13.sql?v=f49dbe92' };   // client -> its file in patches/ with the code of its bytes, both written by the generator, so a new file is a new version of this one; a tenant without a line here is named in the log
  var BASE = !NODE && typeof document !== 'undefined' && document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : '';   // this file's own folder: the Dashboard (capex/) loads it too
  function text(file) {
    if (NODE) return Promise.resolve(require('fs').readFileSync(require('path').join(__dirname, 'patches', file.split('?')[0]), 'utf8'));
    return fetch(BASE + 'patches/' + file, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); });
  }
  // the tenants without a ClientInfo row
  function bare(db) {
    var r = db.exec('SELECT c.ad_client_id, c.name FROM ad_client c WHERE c.ad_client_id>0 AND NOT EXISTS (SELECT 1 FROM ad_clientinfo i WHERE i.ad_client_id=c.ad_client_id) ORDER BY 1');
    return r.length ? r[0].values.map(function (v) { return { id: Number(v[0]), name: v[1] }; }) : [];
  }
  function apply(db, id, sql) {
    var t0 = Date.now(), SP = NODE ? require('./seed_patch.js') : global.SeedPatch, r;
    db.run('SAVEPOINT tenant_company');
    try { r = SP.apply(db, sql, { noDedup: true }); if (r.fail) throw new Error(r.fail + ' statements failed'); db.run('RELEASE tenant_company'); }
    catch (e) { db.run('ROLLBACK TO tenant_company'); db.run('RELEASE tenant_company'); throw e; }
    log('§TENANT_COMPANY client=' + id + ' rows_written=' + r.chg + ' tables=' + Object.keys(r.tables).length + ' statements=' + r.ok + ' ms=' + (Date.now() - t0) + ' (the masters of a migrated tenant, from its own source; boot overlay, outside the team base hash)');
    return r.chg;
  }
  // ensure(db) - a sql.js Database -> Promise { applied: [client], left: [client], rows }
  async function ensure(db) {
    var out = { applied: [], left: [], rows: 0 }, todo;
    if (!db.exec('PRAGMA table_info(ad_clientinfo)').length) { log('§TENANT_COMPANY skipped (no ad_clientinfo on this host)'); return out; }
    todo = bare(db);
    for (var i = 0; i < todo.length; i++) {
      if (!FILES[todo[i].id]) { out.left.push(todo[i].id); continue; }
      out.rows += apply(db, todo[i].id, await text(FILES[todo[i].id])); out.applied.push(todo[i].id);
    }
    if (out.left.length) log('§TENANT_COMPANY not a full company, no file for it: clients=' + out.left.join(','));
    return out;
  }
  var API = { ensure: ensure, FILES: FILES, bare: bare };
  if (NODE) module.exports = API;
  global.AdTenantCompanyOverlay = API;
})(typeof window !== 'undefined' ? window : globalThis);
