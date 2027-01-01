// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE: goal_views_fixture.js, the harness of W-GOAL-ENGINE and the dashboard witness; not a witness itself. Spec: prompts/SPEC_ERP_COURSE_FAULTS.md A.
// The goals read RV_C_Invoice and C_Invoice_v, which are the DATABASE's own views (the patch, ad_views_overlay.js). A scratch database that holds only the pilot's rows gets them here the same way: the tables and
// columns the two views read are completed from the seed (empty), the stored functions are bound, and the views are made from the app's own texts.
'use strict';
const path = require('path'), ERP = path.join(__dirname, '..');
module.exports = function goalViews(db, seed) {
  const A = require(path.join(ERP, 'ad_callout.js')); ['support', 'support_stock', 'views', 'currency', 'uom', 'pricing', 'tax', 'sqlfn'].forEach((m) => require(path.join(ERP, 'callouts', m + '.js')));
  A.RUNTIME.registerSqlFunctions((n, f) => db.create_function(n, f));
  A.bind((s, p) => { const st = db.prepare(s), o = []; try { if (p && p.length) st.bind(p); while (st.step()) { const r = st.getAsObject(), k = {}; Object.keys(r).forEach((x) => { k[x.toLowerCase()] = r[x]; }); o.push(k); } } finally { st.free(); } return o; }, { log: () => {} });
  const text = { rv_c_invoice: seed.exec("SELECT sql FROM sqlite_master WHERE type='view' AND lower(name)='rv_c_invoice'")[0].values[0][0], c_invoice_v: require(path.join(ERP, 'ad_views_overlay.js')).STATEMENTS.c_invoice_v };
  const cols = (d, t) => { const r = d.exec('PRAGMA table_info(' + t + ')'); return r.length ? r[0].values.map((v) => String(v[1]).toLowerCase()) : []; };
  const tables = new Set(['c_paymentterm', 'c_nonbusinessday']); Object.values(text).forEach((s) => { s.replace(/\b(?:FROM|JOIN)\s+\(*\s*([a-z_0-9]+)/gi, (x, t) => { tables.add(t.toLowerCase()); return x; }); });
  tables.forEach((t) => { const want = cols(seed, t), have = cols(db, t); if (!want.length) return;
    if (!have.length) db.run('CREATE TABLE ' + t + ' (' + want.join(',') + ')'); else want.filter((c) => have.indexOf(c) < 0).forEach((c) => db.run('ALTER TABLE ' + t + ' ADD COLUMN ' + c)); });
  Object.keys(text).forEach((n) => { db.run(text[n]); db.exec('SELECT * FROM ' + n + ' LIMIT 1'); });
};
