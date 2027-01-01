#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - generator of erp/patches/tenant_13.sql: the masters and documents tenant 13 "iDempiere" was migrated WITHOUT. READ THE LOG: the §TENANT_BUILD lines; the exit code is not evidence.
//   Witness: erp/tests/witness_tenant_company.js (W-TENANT-COMPANY), which reads the source itself. Applied by erp/ad_tenant_company_overlay.js.
// ISSUE: the tenant was made by bim-compiler build/erp/gen_ad_idmp.sh: extract client 11 of the database `idempiere_test`, give it client id 13, move its ids up by 13*100000. Its TABLES list (:28-31)
//   stopped at partners, products, orders, invoices and the accounts, so the company had no warehouse, price, document type, calendar or unit, and no order could be made in it.
// THE SAME ROUTE, more tables: 1) the same extract (erp/idempiere_agent/migrate_agent.js, the mirror of the script gen_ad_idmp.sh runs; it only reads);
//   2) the same id rule (gen_ad_idmp.sh 2b): an id goes up by CL*100000 when, and only when, the row it names belongs to the source client; an id of the System stays.
//      Which row a column names is read, not guessed: the source's own foreign keys, then AD_Column's reference; AD_TreeNode by its tree's type; Fact_Acct.Record_ID / Line_ID by AD_Table_ID.
//   3) the UU is salted with the tenant (plugins/odoo_migrate_form.mjs saltUUValue): legacy's <table>_uu_idx is global, and a UU must name one row. The rows migrated in 2026 keep theirs.
//   The rows already there point at the source client's masters (C_Order.M_Warehouse_ID 103 is GardenWorld's): the UPDATE lines move those references by the same rule, and touch no other cell.
// TABLES = the rule, written out: the tables of the document windows of the trade cycle and the books (orders, receipts and shipments, returns, invoices, payments, allocations, moves, inventory, bank
//   statement, GL journal), what Initial Client Setup makes (MSetup.java), every table their rows point to, and the tabs of those masters' own windows. MORE = what trade reads and no window shows.
// Left out by name: manufacturing orders, assets, requests, web store, web services, replication, logs (not core: CLAUDE.md AD-LAYER LAW 6). The witness counts references that lead nowhere.
// Run (the postgres container up; nothing is written to it):  NODE_PATH=<better-sqlite3> SQLJS=<sql.js> node erp/patches/build_tenant_company.mjs
import { createRequire } from 'module'; import { execFileSync } from 'child_process'; import { createHash } from 'crypto'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { saltUUValue } from '../plugins/odoo_migrate_form.mjs';
const require = createRequire(import.meta.url), HERE = path.dirname(fileURLToPath(import.meta.url)), ERP = path.join(HERE, '..');
const Database = require('better-sqlite3');
const SRC = 11, CL = 13, OFF = CL * 100000, PGDB = process.env.ERP_PG_DB || 'idempiere_test', CONT = process.env.ERP_PG_CONTAINER || 'postgres';
const TABLES = `ad_clientinfo ad_orginfo ad_orgtype ad_tree ad_sequence ad_usermail ad_printformat
 a_asset_group a_asset_group_acct a_asset_group_trl a_depreciation
 c_acctschema c_acctschema_default c_acctschema_element c_acctschema_gl c_allocationhdr c_allocationline c_bank c_bankaccount c_bankaccount_acct c_bankaccount_processor c_bankaccountdoc c_bankstatement c_bankstatementline
 c_bp_bankaccount c_bp_group c_bp_group_acct c_bp_vendor_acct c_bpartner_location c_bpartner_product c_calendar c_campaign c_campaign_trl c_cash c_cashbook c_cashbook_acct c_cashline c_channel
 c_charge c_charge_acct c_charge_trl c_doctype c_doctype_trl c_dunning c_dunninglevel c_dunninglevel_trl c_element c_elementvalue_trl c_greeting c_greeting_trl c_invoicepayschedule c_job c_jobcategory
 c_location c_nonbusinessday c_payment c_paymentterm c_paymentterm_trl c_payschedule c_period c_periodcontrol c_phase c_project c_project_acct c_projectline c_projecttype c_task c_tax_trl
 c_taxcategory c_taxcategory_trl c_uom c_uom_conversion c_uom_trl c_year gl_category gl_category_trl gl_journal gl_journalbatch gl_journalline
 m_attribute m_attributesearch m_attributeset m_attributesetinstance m_attributeuse m_attributevalue m_cost m_costdetail m_costelement m_costqueue m_costtype m_discountschema m_discountschemabreak
 m_freight m_freightcategory m_inout m_inoutconfirm m_inoutline m_inoutlineconfirm m_inventory m_inventoryline m_locator m_lotctl m_matchinv m_matchpo m_movement m_movementline m_package m_packageline
 m_pricelist m_pricelist_trl m_pricelist_version m_pricelist_version_trl m_product_acct m_product_category_trl m_product_po m_product_trl m_productprice m_relatedproduct m_replenish m_requisition
 m_requisitionline m_shipper m_shippercfg m_shippingprocessor m_shippingprocessorcfg m_transaction m_warehouse m_warehouse_acct pp_product_bom pp_product_bom_trl pp_product_bomline pp_product_bomline_trl
 r_contactinterest r_interestarea r_mailtext r_mailtext_trl s_expensetype s_resource s_resourceassignment s_resourcetype s_resourceunavailable`.split(/\s+/);
const MORE = `m_storageonhand m_storagereservation m_costhistory m_attributeinstance ad_treenode ad_treenodebp ad_treenodepr ad_document_action_access c_conversion_rate c_bp_employee_acct m_discountschemaline
 c_invoiceschedule ad_preference c_salesregion c_salesregion_trl ad_printform ad_printformatitem ad_printformatitem_trl ad_printformat_trl`.split(/\s+/);
// the tables of 2026 (gen_ad_idmp.sh :28-31): their rows are there; only their references are set right. C_AcctSchema_Default was in that list too, but its key, the schema's id, was not moved: its rows met
// GardenWorld's and were dropped at the bake (INSERT OR IGNORE). It is in TABLES
const THERE = `c_order c_orderline c_ordertax c_invoice c_invoiceline c_invoicetax c_bpartner m_product m_product_category c_tax c_bp_customer_acct m_product_category_acct c_tax_acct c_validcombination c_elementvalue
 fact_acct ad_client ad_org ad_role ad_user ad_user_roles ad_role_orgaccess`.split(/\s+/);
const OWN = { ad_preference: 'ad_user_id IS NULL' };   // the company's own defaults (the document type a window starts with); a user's rows are that user's screens
const NODE = { EV: 'c_elementvalue', OO: 'ad_org', PJ: 'c_project', SR: 'c_salesregion', MC: 'c_campaign' };   // AD_Tree.TreeType -> the table its AD_TreeNode rows name (MTree_Base.getNodeTableName); BP and PR have their own node tables
const FACT = { 224: ['gl_journal', 'gl_journalline'], 319: ['m_inout', 'm_inoutline'], 323: ['m_movement', 'm_movementline'], 335: ['c_payment', null], 392: ['c_bankstatement', 'c_bankstatementline'], 472: ['m_matchinv', null], 735: ['c_allocationhdr', 'c_allocationline'] };   // 259 / 318 were moved in 2026

const ALL = TABLES.concat(MORE).filter(Boolean), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tenant13-')), rawFile = path.join(tmp, 'raw.db');
execFileSync(process.execPath, [path.join(ERP, 'idempiere_agent', 'migrate_agent.js')], { env: Object.assign({}, process.env, { ERP_PG_DB: PGDB, ERP_PG_CONTAINER: CONT, ERP_OUT: rawFile, ERP_TABLES: ALL.concat(THERE).join(',') }), stdio: ['ignore', 'pipe', 'inherit'] });
const raw = new Database(rawFile, { readonly: true });
const FK = {};
execFileSync('docker', ['exec', CONT, 'psql', '-U', 'adempiere', '-d', PGDB, '-tA', '-F', '\t', '-c', `SELECT con.conrelid::regclass::text, a.attname, con.confrelid::regclass::text FROM pg_constraint con
 JOIN pg_attribute a ON a.attrelid=con.conrelid AND a.attnum=con.conkey[1] JOIN pg_namespace n ON n.oid=con.connamespace WHERE con.contype='f' AND n.nspname='adempiere' AND array_length(con.conkey,1)=1`], { maxBuffer: 1e8 })
  .toString().trim().split('\n').forEach((l) => { const [t, c, f] = l.split('\t'); (FK[t] = FK[t] || {})[c] = f; });
// the twin as it boots: its columns, and its dictionary for the references without a foreign key
const K = require(path.join(ERP, 'ws_kernel.js')), say = console.log; console.log = () => {}; K.shell({ skipOverlays: { 'ad_tenant_company_overlay.js': 1 } }); const db = (await K.load()).db; console.log = say;
const twin = (sql) => { const r = db.exec(sql); return r.length ? r[0].values : []; };
const AD = {}; twin(`SELECT lower(t.tablename), lower(c.columnname), c.ad_reference_id, (SELECT lower(x.tablename) FROM ad_ref_table rt JOIN ad_table x ON x.ad_table_id=rt.ad_table_id WHERE rt.ad_reference_id=c.ad_reference_value_id)
 FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id`).forEach(([t, c, r, v]) => {
  r = Number(r); const own = /_id$/.test(c) ? c.slice(0, -3) : null, to = (r === 18 || r === 30) && v ? v : r === 25 ? 'c_validcombination' : r === 35 ? 'm_attributesetinstance' : r === 31 ? 'm_locator' : r === 21 ? 'c_location' : (r === 19 || r === 30) ? own : null;
  if (to) (AD[t] = AD[t] || {})[c] = to; });
const target = (t, c) => (c === 'ad_client_id' ? null : (FK[t] || {})[c] || (AD[t] || {})[c] || null);
const ids = {}, owned = (t) => { if (!ids[t]) { let v = []; try { v = raw.prepare(`SELECT "${t}_id" v FROM "${t}" WHERE ad_client_id=${SRC}`).all(); } catch (e) { /* not extracted: no row of it is carried */ } ids[t] = new Set(v.map((r) => String(r.v))); } return ids[t]; };
const up = (t, v) => (v != null && t && owned(t).has(String(v)) ? Number(v) + OFF : v);
const lit = (v) => v == null ? 'NULL' : typeof v === 'number' ? String(v) : Buffer.isBuffer(v) ? "x'" + v.toString('hex') + "'" : "'" + String(v).replace(/'/g, "''").replace(/\r/g, "'||char(13)||'").replace(/\n/g, "'||char(10)||'") + "'";

const out = [], log = [], gone = []; let total = 0;
ALL.forEach((t) => {
  const cols = twin(`PRAGMA table_info("${t}")`).map((r) => ({ name: String(r[1]).toLowerCase(), dflt: r[4] })), rows = raw.prepare(`SELECT * FROM "${t}" WHERE ad_client_id=${SRC}${OWN[t] ? ' AND ' + OWN[t] : ''}`).all();
  if (!cols.length || !rows.length) { gone.push(t + (cols.length ? '(no source row)' : '(no table here)')); return; }
  const have = new Set(cols.map((c) => c.name)), lost = Object.keys(rows[0]).filter((c) => !have.has(c) && rows.some((r) => r[c] != null)); if (lost.length) gone.push(t + '.' + lost.join('+') + '(no column here)');
  const keep = cols.filter((c) => c.name in rows[0] && (c.dflt != null || rows.some((r) => r[c.name] != null))).map((c) => c.name);
  const treeOf = t === 'ad_treenode' ? Object.fromEntries(raw.prepare('SELECT ad_tree_id, treetype FROM ad_tree').all().map((r) => [r.ad_tree_id, NODE[r.treetype]])) : null;
  const nodeT = { ad_treenodebp: 'c_bpartner', ad_treenodepr: 'm_product' }[t], lines = rows.map((r) => keep.map((c) => {
    if (c === 'ad_client_id') return CL;
    if (c === t + '_uu') return r[c] == null ? null : saltUUValue(CL, r[c]);
    if (c === t + '_id') return up(t, r[c]);
    if (/^ad_treenode/.test(t) && (c === 'node_id' || c === 'parent_id')) return up(nodeT || treeOf[r.ad_tree_id], r[c]);
    if (t === 'ad_preference' && c === 'value') { const a = String(r.attribute).toLowerCase(), of = Object.keys(FK).filter((x) => FK[x][a])[0]; return up(of && FK[of][a], r[c]); }   // the id of the row the attribute names
    return up(target(t, c), r[c]); }));
  const key = have.has(t + '_id') ? `${t}_id` : null, taken = key ? twin(`SELECT ${key} FROM "${t}" WHERE ${key} IN (${lines.map((l) => l[keep.indexOf(key)]).join(',')})`) : [];
  if (taken.length) throw new Error(`§TENANT_BUILD STOP ${t}: ${taken.length} ids are taken here already (${taken.slice(0, 5)})`);
  for (let i = 0; i < lines.length; i += 200) out.push(`INSERT OR IGNORE INTO ${t} (${keep.map((c) => (/^(limit|order|group|default|index|values|to|from)$/.test(c) ? '"' + c + '"' : c)).join(',')}) VALUES\n` + lines.slice(i, i + 200).map((l) => '(' + l.map(lit).join(',') + ')').join(',\n') + ';');
  total += rows.length; log.push(`${t}=${rows.length}`);
});
// the references of the rows that are there
const moved = []; let seen = 0;
THERE.forEach((t) => Object.keys(raw.prepare(`SELECT * FROM "${t}" LIMIT 1`).get() || {}).forEach((c) => {
  const to = target(t, c); if (!to || !twin(`PRAGMA table_info("${t}")`).some((r) => String(r[1]).toLowerCase() === c)) return;
  const n = raw.prepare(`SELECT "${c}" v FROM "${t}" WHERE ad_client_id=${SRC}`).all().filter((r) => r.v != null && owned(to).has(String(r.v))).length; if (!n) return;
  out.push(`UPDATE ${t} SET ${c}=${c}+${OFF} WHERE ad_client_id=${CL} AND ${c} IN (SELECT x.${to}_id-${OFF} FROM ${to} x WHERE x.ad_client_id=${CL});`); seen += n; moved.push(t + '.' + c); }));
Object.entries(FACT).forEach(([id, [h, l]]) => {
  out.push(`UPDATE fact_acct SET record_id=record_id+${OFF} WHERE ad_client_id=${CL} AND ad_table_id=${id} AND record_id IN (SELECT x.${h}_id-${OFF} FROM ${h} x WHERE x.ad_client_id=${CL});`);
  if (l) out.push(`UPDATE fact_acct SET line_id=line_id+${OFF} WHERE ad_client_id=${CL} AND ad_table_id=${id} AND line_id IN (SELECT x.${l}_id-${OFF} FROM ${l} x WHERE x.ad_client_id=${CL});`); });
const file = path.join(HERE, `tenant_${CL}.sql`);
fs.writeFileSync(file, `-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>\n-- SPDX-License-Identifier: MIT\n-- GENERATED by erp/patches/build_tenant_company.mjs from client ${SRC} of the database ${PGDB}: do not edit. Applied once by erp/ad_tenant_company_overlay.js; not part of the Team base.\n` + out.join('\n') + '\n');
fs.rmSync(tmp, { recursive: true });
const code = createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 8), ov = path.join(ERP, 'ad_tenant_company_overlay.js');   // the overlay names the file with its code: the browser's cache and the door's kept image follow it
fs.writeFileSync(ov, fs.readFileSync(ov, 'utf8').replace(new RegExp(`tenant_${CL}\\.sql\\?v=[0-9a-f]{8}`), `tenant_${CL}.sql?v=${code}`));
say(`§TENANT_BUILD client=${CL} source=pg:${PGDB}/client ${SRC} tables=${log.length} rows=${total} bytes=${fs.statSync(file).size}`);
say('§TENANT_BUILD rows ' + log.join(' ')); say(`§TENANT_BUILD references set right: columns=${moved.length} source cells=${seen} ${moved.join(' ')}`); say('§TENANT_BUILD not carried: ' + (gone.join(' ') || 'none'));
process.exit(0);
