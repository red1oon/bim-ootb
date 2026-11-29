#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE - gen_door_roles.js (bim-compiler prompts/SHEET_FRONT_DOOR.md §34.2, W-PDF-MARKS M1). READ THE LOG; the exit code alone is not evidence.
// pdf/door_roles.js is GENERATED, not hand-kept: the roles the PDF page's "Mark for the ERP" panel offers are the I_Invoice columns the sheet-door engine stages (erp/sheet_door.js STAGED, which the engine
//   itself declares from) looked up in the application dictionary (erp/ad_seed.db: AD_Column of table I_Invoice, its name, length and reference), and the two invoice document types are the dictionary's own:
//   AD_Ref_List of C_DocType.DocBaseType (ARI "AR Invoice", API "AP Invoice") -> the C_DocType row of that name -> its IsSOTrx. Only the plain words the user reads (Partner, Quantity, ...) are written here, in PLAIN;
//   a staged column with no plain word, or one the dictionary does not have, stops the generator (a new engine column must be given its word, never shown as its column name).
// Usage: node scripts/gen_door_roles.js [--check]   (--check writes nothing and exits 1 when pdf/door_roles.js is not what the generator would write: the staleness test W-PDF-MARKS M1 also runs)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'pdf', 'door_roles.js');
const SD = require(path.join(ROOT, 'erp', 'sheet_door.js'));
// the words and grouping of the panel (presentation only: which role exists and which column it stages come from the engine and the dictionary)
const PLAIN = {
  header: { partner: ['Partner', 'main', 'the name or code the ERP knows the partner by'], date: ['Date', 'main', 'the invoice date'], docno: ['Number', 'main', 'the invoice number printed on the page (leave it out and the ERP numbers it)'],
    partnername: ['Partner name', 'newpartner', 'only when the partner is new to the ERP'], countrycode: ['Country', 'newpartner', 'the two-letter country code; needed only when the partner is new to the ERP'], address1: ['Address', 'newpartner', 'only when the partner is new'],
    address2: ['Address, second line', 'newpartner', 'only when the partner is new'], city: ['City', 'newpartner', 'only when the partner is new'], postal: ['Postcode', 'newpartner', 'only when the partner is new'], regionname: ['Region', 'newpartner', 'only when the partner is new'],
    contactname: ['Contact', 'newpartner', 'only when the partner is new'], currency: ['Currency', 'more', 'the three-letter currency code the invoice is in, for example MYR (leave it out and the ERP uses its price list\'s currency)'], email: ['Email', 'newpartner', 'only when the partner is new'], phone: ['Phone', 'newpartner', 'only when the partner is new'] },
  lines: { product: ['Item', 'main', 'the item code printed on each line'], charge: ['Charge', 'more', 'a charge printed instead of an item'], description: ['Description', 'main', 'what each line says'], qty: ['Quantity', 'main', 'how many'], price: ['Price', 'main', 'the price of one'] },
  checks: { subtotal: ['Subtotal', 'header', 'C_Invoice', 'TotalLines', 'the lines must add up to it'], grandtotal: ['Total', 'header', 'C_Invoice', 'GrandTotal', 'the ERP works the total out itself and compares'], amount: ['Amount', 'lines', 'C_InvoiceLine', 'LineNetAmt', 'quantity x price must give it'] }
};
const TYPE_OF = { 15: 'date', 16: 'date', 11: 'number', 12: 'number', 22: 'number', 29: 'number', 37: 'number' };   // AD_Reference_ID -> what the page checks the printed text as (anything else is text)
async function generate() {
  const SQL = await require(path.join(ROOT, 'modeller/lib/sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ROOT, 'modeller/lib/sql-wasm.wasm')) });
  const db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ROOT, 'erp/ad_seed.db'))));
  const rows = (sql, p) => { const st = db.prepare(sql), o = []; try { if (p) st.bind(p); while (st.step()) o.push(st.getAsObject()); } finally { st.free(); } return o; };
  const col = (table, c) => { const r = rows("SELECT c.ColumnName AS c, c.Name AS name, c.FieldLength AS len, c.AD_Reference_ID AS ref FROM AD_Column c JOIN AD_Table t ON t.AD_Table_ID=c.AD_Table_ID WHERE lower(t.TableName)=lower(?) AND lower(c.ColumnName)=lower(?) AND c.IsActive='Y' AND t.IsActive='Y'", [table, c])[0]; if (!r) throw new Error('the dictionary has no active column ' + table + '.' + c); return r; };
  const role = (where, key, column) => { const p = PLAIN[where][key]; if (!p) throw new Error('the engine stages ' + where + ' role "' + key + '" (' + column + ') but the generator has no plain word for it'); const d = col('I_Invoice', column);
    return { role: key, label: p[0], group: p[1], column: d.c, dict: d.name, length: Number(d.len), type: TYPE_OF[d.ref] || 'text', hint: p[2] }; };
  const header = Object.keys(SD.STAGED.header).map(k => role('header', k, SD.STAGED.header[k]));
  const lines = Object.keys(SD.STAGED.lines).map(k => role('lines', k, SD.STAGED.lines[k]));
  const checks = [].concat(SD.STAGED.checked.header.map(k => ['header', k]), SD.STAGED.checked.lines.map(k => ['lines', k])).map(([w, k]) => { const p = PLAIN.checks[k]; if (!p || p[1] !== w) throw new Error('no plain word for the checked ' + w + ' cell "' + k + '"'); const d = col(p[2], p[3]);
    return { role: k, label: p[0], where: w, group: 'main', against: p[2] + '.' + d.c, dict: d.name, type: TYPE_OF[d.ref] || 'text', hint: p[4] }; });
  const names = rows("SELECT r.Value AS v, r.Name AS name FROM AD_Ref_List r JOIN AD_Column c ON c.AD_Reference_Value_ID=r.AD_Reference_ID JOIN AD_Table t ON t.AD_Table_ID=c.AD_Table_ID WHERE lower(t.TableName)='c_doctype' AND lower(c.ColumnName)='docbasetype' AND r.Value IN ('ARI','API')");
  const kinds = [['customer', 'ARI', 'A customer invoice: we send it'], ['supplier', 'API', 'A supplier invoice: we receive it']].map(([key, base, label]) => {
    const n = names.filter(x => x.v === base)[0]; if (!n) throw new Error('the dictionary has no DocBaseType ' + base);
    const dt = rows("SELECT Name AS name, IsSOTrx AS sotrx FROM C_DocType WHERE DocBaseType=? AND Name=? AND IsActive='Y'", [base, n.name]);
    if (dt.length !== 1) throw new Error('the dictionary has ' + dt.length + ' document types named "' + n.name + '" of base ' + base + ' (needs exactly one)');
    return { key, label, docbasetype: base, fixed: { issotrx: dt[0].sotrx, doctypename: dt[0].name } };
  });
  return { table: 'I_Invoice', kinds, header, lines, checks };
}
function render(D) {   // one entry per line, so a change to the dictionary reads as a one-line diff
  const arr = (a) => '[\n' + a.map(x => '    ' + JSON.stringify(x)).join(',\n') + '\n  ]';
  return '// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>\n// SPDX-License-Identifier: MIT\n// GENERATED by scripts/gen_door_roles.js from erp/ad_seed.db and the columns erp/sheet_door.js stages - do not edit (node scripts/gen_door_roles.js --check says when it is stale; W-PDF-MARKS M1 judges it).\n' +
    '// The roles the PDF page\'s "Mark for the ERP" panel offers (SHEET_FRONT_DOOR.md §34.2): one per I_Invoice column the sheet-door engine stages, the cells it only checks, and the two invoice document types.\n' +
    '(function (root, factory) { if (typeof module === \'object\' && module.exports) module.exports = factory(); else root.DoorRoles = factory(); })(typeof self !== \'undefined\' ? self : this, function () {\n  \'use strict\';\n  return {\n' +
    '  table: ' + JSON.stringify(D.table) + ',\n  kinds: ' + arr(D.kinds) + ',\n  header: ' + arr(D.header) + ',\n  lines: ' + arr(D.lines) + ',\n  checks: ' + arr(D.checks) + '\n  };\n});\n';
}
module.exports = { generate, render, OUT };
if (require.main === module) generate().then(D => {
  const text = render(D), cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : null;
  console.log('§DOOR_ROLES header=' + D.header.length + ' lines=' + D.lines.length + ' checks=' + D.checks.length + ' kinds=' + D.kinds.map(k => k.fixed.doctypename + '/' + k.fixed.issotrx).join(',') + ' bytes=' + text.length);
  if (process.argv.includes('--check')) { const same = cur === text; console.log('§DOOR_ROLES check ' + (same ? 'OK: pdf/door_roles.js is what the generator writes' : 'STALE: pdf/door_roles.js is not what the generator writes (run node scripts/gen_door_roles.js)')); process.exit(same ? 0 : 1); }
  fs.writeFileSync(OUT, text); console.log('§DOOR_ROLES wrote ' + OUT);
}).catch(e => { console.log('§DOOR_ROLES FAIL ' + (e && e.message || e)); process.exit(1); });
