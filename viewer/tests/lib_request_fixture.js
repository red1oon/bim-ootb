// ⚠ DO NOT REMOVE — shared fixture helper of the mission witnesses (bim-compiler prompts/MOBILE_PERF.md WO-36 "Requests have ONE home: the ERP's signed ledger"). READ THE LOG of the witness that uses it.
// WHY: the viewer's site-mission code no longer reads or writes Requests in its own Project-Order store; it reads the ERP's signed ledger (viewer/request_ledger.js). A witness fixture that INSERTs an
//   r_request row into that store would put the row where nothing looks. The fixture keeps its INSERT text and its parameters; this helper turns each into ONE signed CRUD_CREATE op written by a REAL ERP
//   page (the way the people who make these Requests do: the ERP's own funnel, the ERP's own login row), opened and closed once per fixture. The viewer page under test then loads nothing of the ledger
//   until its own control is used (so "nothing at boot" claims stay true) and reads the Requests through A.requestLedger() like the product does.
// USE (node side): await lib.install(ctx) before the first page of a context is opened; after the fixture's page.evaluate: await lib.flush(P.page, ctx, base, fx) -> fills fx.reqs[k].id with the minted ids.
// USE (page side): window.__rqIns(sql, params) QUEUES the INSERT (returns null); await window.__rqRows(sql, params) -> rows as arrays (base + signed tip, the ERP's view; re-reads the ledger first).
'use strict';
const INIT = `(function () {
  window.__rqPend = [];
  window.__rqLedger = async function () { if (!window.APP.requestLedger) await window.APP.lazy('missionproc'); return window.APP.requestLedger(); };
  window.__rqRows = async function (sql, params) { var RL = await window.__rqLedger(); await RL.who(); return RL.rows(sql, params || []).map(function (o) { return Object.keys(o).map(function (k) { return o[k]; }); }); };
  window.__rqIns = function (sql, params) {
    var m = /INSERT INTO (\\w+) \\(([^)]*)\\) VALUES \\((.*)\\)\\s*$/.exec(sql); if (!m) throw new Error('__rqIns: not an INSERT: ' + sql.slice(0, 60));
    var cols = m[2].split(',').map(function (c) { return c.trim(); }), vals = m[3].split(','), k = 0, f = {};
    cols.forEach(function (c, i) { var v = vals[i].trim(), x; if (v === '?') x = params[k++]; else if (/^'.*'$/.test(v)) x = v.slice(1, -1); else if (v === 'NULL' || v === 'null') x = null; else x = Number(v);
      if (c === m[1] + '_id') return;   // the ledger mints the id
      f[c] = x; });
    window.__rqPend.push({ table: m[1], fields: f }); return null;
  };
})();`;
async function install(ctx) { await ctx.addInitScript(INIT); }
// write the queued rows through ONE real ERP page; returns {uu: minted id}
async function createViaErp(ctx, base, list) {
  const p = await ctx.newPage();
  await p.goto(base + '/erp/idempiere.html?login=GardenAdmin&window=232', { waitUntil: 'load' });
  await p.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab && window.__crud, null, { timeout: 90000 });
  await p.waitForTimeout(1500);
  const ids = await p.evaluate(async (list) => {
    const out = {};
    for (const it of list) {
      const r = await new Promise(res => window.__crud.applyOpGroup([{ op_type: 'CRUD_CREATE', table: it.table, id: null, fields: it.fields, cas: null, stdDefaults: { actor: window.APP.actor, clientId: window.APP.clientId, orgId: 0 } }], res));
      if (!r || !r.committed) throw new Error('fixture create not committed: ' + (r && r.reason));
      const uu = it.fields[it.table + '_uu'], row = window.__crud.withModelTrx(q => q('SELECT ' + it.table + '_id AS id FROM ' + it.table + ' WHERE ' + it.table + '_uu = ?', [uu])[0]);
      if (!row) throw new Error('fixture row not in the ledger by its UU ' + uu); out[uu] = row.id;
    }
    return out; }, list);
  await p.close(); return ids;
}
// after a fixture evaluate: write what it queued and fill the ids into fx.reqs (each entry has .uu)
async function flush(page, ctx, base, fx) {
  const list = await page.evaluate(() => window.__rqPend.splice(0));
  const ids = await createViaErp(ctx, base, list);
  Object.keys(fx.reqs).forEach(k => { const id = ids[fx.reqs[k].uu]; if (id == null) throw new Error('fixture request ' + k + ' was not written'); fx.reqs[k].id = id; });
  return ids;
}
module.exports = { INIT, install, createViaErp, flush };
