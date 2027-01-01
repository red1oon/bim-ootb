#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// Makes receipt_reversal.json for W-RECEIPT-REVERSAL out of the rows recorded on the real iDempiere (bim-compiler scripts/bridge/cabling_reversal_rows_legacy.js, demo client 11).
// Run: node erp/tests/fixtures/build_receipt_reversal.js <reversal_rows.json>
// Only the form changes, no value: each step keeps the rows that are new or different since the step before (`set`) and the keys of the rows that are gone (`gone`); empty columns are left out of a row and
// every column of the table is listed once (`columns`), so that an empty one can still be told from one that was never recorded. Left out: who and when (Created, Updated), the UUIDs, isactive = Y.
'use strict';
const fs = require('fs'), path = require('path');
const KEY = { m_storageonhand: ['m_product_id', 'm_locator_id', 'm_attributesetinstance_id', 'datematerialpolicy'], m_storagereservation: ['m_product_id', 'm_warehouse_id', 'm_attributesetinstance_id', 'issotrx'],
  m_cost: ['m_product_id', 'ad_org_id', 'c_acctschema_id', 'm_costtype_id', 'm_costelement_id', 'm_attributesetinstance_id'], m_inoutlinema: ['m_inoutline_id', 'm_attributesetinstance_id', 'datematerialpolicy'] };
const OUT = c => /^(created|createdby|updated|updatedby)$|_uu$/.test(c);
const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), out = { meta: Object.assign({ made_by: 'erp/tests/fixtures/build_receipt_reversal.js' }, src.meta), keys: KEY, columns: {}, accounts: src.accounts, products: [], steps: [] };
const slim = r => { const o = {}; Object.keys(r).forEach(c => { if (!OUT(c) && r[c] !== null && !(c === 'isactive' && r[c] === 'Y')) o[c] = r[c]; }); return o; };
out.products = src.products.map(p => ({ m_product_id: p.m_product_id, name: p.name, producttype: p.producttype, isstocked: p.isstocked }));
let was = {}, cur = null;
src.steps.forEach(s => {
  if (s.case !== cur) { cur = s.case; was = {}; }
  const step = { case: s.case, step: s.step, what: s.what, product: s.product, tables: {} };
  Object.keys(s.tables).forEach(t => {
    const key = r => (KEY[t] || [t + '_id']).map(c => r[c]).join('|'), now = {}, old = was[t] || {};
    s.tables[t].forEach(r => { out.columns[t] = out.columns[t] || Object.keys(r).filter(c => !OUT(c)); now[key(r)] = JSON.stringify(slim(r)); });
    const set = Object.keys(now).filter(k => now[k] !== old[k]).map(k => JSON.parse(now[k])), gone = Object.keys(old).filter(k => !(k in now));
    if (set.length || gone.length) step.tables[t] = Object.assign({ set }, gone.length ? { gone } : {});
    was[t] = now;
  });
  out.steps.push(step);
});
const f = path.join(__dirname, 'receipt_reversal.json');
fs.writeFileSync(f, '{\n' + Object.keys(out).filter(k => k !== 'steps').map(k => JSON.stringify(k) + ': ' + JSON.stringify(out[k])).join(',\n') + ',\n"steps": [\n' + out.steps.map(s => JSON.stringify(s)).join(',\n') + '\n]}\n');
console.log('§RCPT-REV-FIXTURE steps=' + out.steps.length + ' tables=' + Object.keys(out.columns).length + ' bytes=' + fs.statSync(f).size);
