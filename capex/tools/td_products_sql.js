// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — generator of capex/plugin/testdata_2pack/202611141500_CAPEX-TD-CONSTRUCTION-PRODUCTS.sql (bim-ootb prompts/CAPEX_DASHBOARD.md §5.82).
// The SQL is WRITTEN BY THIS FILE from viewer/rates/pwd2024_bd.json, never by hand. Read the §TDP lines after every run.
// ALSO WRITES (same rate data, same run, IU2 bim-ootb prompts/CAPEX_DASHBOARD.md §INTERNAL-UAT IU2) the Kernel 2Pack zip <ts>_CAPEX-TD-CONSTRUCTION-PRODUCTS_kernel.zip that the Kernel ERP applies with its generic Pack In
// (erp/pipo_packin.js): the .sql above is for legacy PostgreSQL only and is unchanged by it. Drift between the two outputs is caught by capex/tests/witness_td_products_kernel.js (W-TD-PRODUCTS-KERNEL).
// Usage: node capex/tools/td_products_sql.js [--out <file>] [--rates <json>] [--zip <file>]
//   --out <file>   the PostgreSQL script; the Kernel zip is written NEXT TO it (same folder) unless --zip says otherwise
//   --zip <file>   the Kernel zip's path (with no --out the SQL goes to stdout and no zip is written unless this is given)
'use strict';
const fs = require('fs'), path = require('path');
const REPO = path.join(__dirname, '..', '..');
const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
const RATES = arg('--rates') || path.join(REPO, 'viewer/rates/pwd2024_bd.json');
const NAME = '202611141500_CAPEX-TD-CONSTRUCTION-PRODUCTS.sql';
const TS = "TO_TIMESTAMP('2026-11-14 15:00:00','YYYY-MM-DD HH24:MI:SS')";
const q = s => "'" + String(s).replace(/'/g, "''") + "'";
const CLS = { IfcFooting: 'footing', IfcColumn: 'column', IfcBeam: 'beam', IfcSlab: 'slab' };
const ACCT = ['p_revenue', 'p_expense', 'p_asset', 'p_cogs', 'p_purchasepricevariance', 'p_invoicepricevariance', 'p_tradediscountrec', 'p_tradediscountgrant', 'p_inventoryclearing', 'p_costadjustment', 'p_floorstock', 'p_wip', 'p_methodchangevariance', 'p_usagevariance', 'p_ratevariance', 'p_mixvariance', 'p_costofproduction', 'p_labor', 'p_burden', 'p_outsideprocessing', 'p_overhead', 'p_scrap', 'p_averagecostvariance', 'p_landedcostclearing'].map(c => c + '_acct');

const SCHEMA_UU = '9db0c692-f2ac-4f97-8f7a-94230ced44db';        // C_AcctSchema 101 GardenWorld US/A/US Dollar (AD_ClientInfo.C_AcctSchema1_ID of client 11)
const PLV_UU = '5389417d-523c-4893-9749-e3900075ba20';           // M_PriceList_Version 103 "Purchase 2003"
const TAXCAT_UU = '90aaa4de-67dd-4d5b-9142-efb6b783053d';        // C_TaxCategory 107 Standard (the client's default)
const UOM_UU = { M3: 'bim-uom-m3', M2: 'bim-uom-m2', KG: 'c0776c7c-f653-4663-89ed-cb2bf92b6998' };   // C_UOM 990002 Cubic Meter, 990001 Square Meter (the Kernel seed's), 50001 kilogram
const CLIENT = { id: 11, value: 'GardenWorld', name: 'GardenWorld', uu: '3268b9a8-10d8-466d-96e5-aa01166408fa' };
const md5uu = k => { const h = require('crypto').createHash('md5').update(k).digest('hex'); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20); };   // = md5(k)::uuid
const xe = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rec = (table, cols) => '    <' + table + ' type="table">\n' + cols.map(([n, v, ref]) => {
  if (ref) return '        <' + n + ' reference="uuid" reference-key="' + ref + '">' + xe(v) + '</' + n + '>';
  return v === '' ? '        <' + n + '/>' : '        <' + n + '>' + xe(v) + '</' + n + '>'; }).join('\n') + '\n    </' + table + '>';
const sqlst = st => '    <SQLStatement type="custom">\n        <DBType>ALL</DBType>\n        <statement><![CDATA[' + st + ']]></statement>\n    </SQLStatement>';
// the Construction category + Standard costing, the SAME three records in every pack of this tool (a second pack finds them Same)
const CAT_UU = md5uu('capex-td-products:category');
function categoryRecs() {
  return [rec('M_Product_Category', [['AD_Org_ID', 0], ['IsActive', 'Y'], ['Name', 'Construction'], ['Description', 'Building and construction materials at standard cost (PWD Schedule of Rates)'], ['Value', 'Construction'], ['IsDefault', 'N'], ['PlannedMargin', 0], ['IsSelfService', 'N'], ['M_Product_Category_UU', CAT_UU]]),
    sqlst("UPDATE M_Product_Category_Acct SET CostingMethod='S' WHERE M_Product_Category_ID=(SELECT M_Product_Category_ID FROM M_Product_Category WHERE AD_Client_ID=11 AND Value='Construction')"),
    rec('C_AcctSchema', [['CostingMethod', 'S'], ['C_AcctSchema_UU', SCHEMA_UU]])];
}
// the Kernel 2Pack zip writer (IU2), shared by the PWD and the CIDB reader: Node 18's CompressionStream lacks 'deflate-raw' (the zip writer runs in the browser, where it exists): the SAME writer
// (erp/pipo_packout.js zip) gets it from zlib here, nothing else changes (as capex/tools/td_pack.js)
function writeZip(zipPath, pkName, packXml, docXml, what) {
  try { new CompressionStream('deflate-raw'); } catch (e) { const zlib = require('zlib'), Native = globalThis.CompressionStream; globalThis.CompressionStream = function (fmt) { if (fmt !== 'deflate-raw') return new Native(fmt); const parts = []; return new TransformStream({ transform(c) { parts.push(Buffer.from(c)); }, flush(ctl) { ctl.enqueue(new Uint8Array(zlib.deflateRawSync(Buffer.concat(parts)))); } }); }; }
  return require(path.join(REPO, 'erp/pipo_packout.js')).zip([{ path: pkName + '/dict/PackOut.xml', data: packXml }, { path: pkName + '/doc/' + pkName + 'Doc.xml', data: docXml }]).then(bytes => {
    fs.mkdirSync(path.dirname(zipPath), { recursive: true }); fs.writeFileSync(zipPath, Buffer.from(bytes));
    console.error(`§TDP zip file=${path.relative(REPO, zipPath)} bytes=${bytes.length} ${what} (Kernel 2Pack, applied by Pack In)`);
  }).catch(e => { console.error('§TDP FAIL zip ' + (e && e.stack || e)); process.exit(4); });
}
const docXmlOf = pk => '<?xml version="1.0" encoding="UTF-8"?><idempiereDocument><header>' + pk + ' Package Description</header><H3>Package Name:</H3><packagename>' + pk + '</packagename><file>File: PackOut.xml</file><filedirectory>Directory: \\dict\\</filedirectory></idempiereDocument>';
const d = JSON.parse(fs.readFileSync(RATES, 'utf8')), FX = d.meta.exchange_rate;
if (d.materials && !d.material_rates) return cidb(d);   // CONSTRUCTION CHAIN: the CIDB Malaysia reader (materials keyed BY IFC CLASS, RM), below
if (!(FX > 0)) { console.error('§TDP INCONCLUSIVE no exchange_rate in the pack file'); process.exit(2); }
const rows = []; // {item, rate, unit, desc, classes:[], mix, material, page}
for (const [cls, list] of Object.entries(d.material_rates)) for (const r of list) rows.push({ cls, ...r, item: r.source.item, page: r.source.page, doc: r.source.doc });
for (const [mat, list] of Object.entries(d.material_adds)) for (const r of list) rows.push({ cls: '', ...r, material: r.what, item: r.source.item, page: r.source.page, doc: r.source.doc });
const byItem = new Map();
for (const r of rows) { const p = byItem.get(r.item); if (p) { if (p.rate !== r.rate || p.unit !== r.unit) { console.error('§TDP FAIL item ' + r.item + ' has two rates'); process.exit(3); } if (CLS[r.cls]) p.classes.push(CLS[r.cls]); } else byItem.set(r.item, { ...r, classes: CLS[r.cls] ? [CLS[r.cls]] : [] }); }
const items = [...byItem.values()].sort((a, b) => a.item.localeCompare(b.item));
if (!items.length) { console.error('§TDP INCONCLUSIVE 0 products'); process.exit(2); }
const baseName = p => /^Reinforced concrete/.test(p.material) ? 'RC' + (p.mix ? ' ' + p.mix : ' 1:1.5:3') + ' ' + p.classes.join(' and ') : p.material === 'reinforcement' ? 'Reinforcement bar Grade 400' : p.material;
const uomOf = { M3: ['M3', 'Cubic metre'], M2: ['M2', 'Square metre'], KG: ['Kg', 'kilogram'] };
const cost = p => (Math.round(p.rate / FX * 10000) / 10000).toFixed(4);

let o = [];
const w = s => o.push(s);
w(`-- CAPEX-TD-CONSTRUCTION-PRODUCTS (bim-ootb prompts/CAPEX_DASHBOARD.md §5.82): ${items.length} construction products at STANDARD cost, for the UAT exercise (GardenWorld's own products are not suitable).`);
w(`-- GENERATED by capex/tools/td_products_sql.js from viewer/rates/pwd2024_bd.json (${d.meta.name}; ${FX} BDT per USD). Never edit by hand: regenerate.`);
w(`-- Every insert is WHERE NOT EXISTS, so a second run adds nothing. Ids come from the tenant's own sequences (nextidfunc). Legacy PostgreSQL only; the Kernel-ERP twin does not get these products.`);
w(`-- Restore: DELETE FROM M_Cost WHERE M_Product_ID IN (SELECT M_Product_ID FROM M_Product WHERE Value LIKE 'PWD-%'); DELETE FROM M_ProductPrice WHERE M_Product_ID IN (SELECT M_Product_ID FROM M_Product WHERE Value LIKE 'PWD-%'); DELETE FROM M_Product_Acct WHERE M_Product_ID IN (SELECT M_Product_ID FROM M_Product WHERE Value LIKE 'PWD-%'); DELETE FROM M_Product WHERE Value LIKE 'PWD-%'; DELETE FROM M_Product_Category_Acct WHERE M_Product_Category_ID IN (SELECT M_Product_Category_ID FROM M_Product_Category WHERE Value='Construction'); DELETE FROM M_Product_Category WHERE Value='Construction'; DELETE FROM C_UOM WHERE X12DE355 IN ('M3','M2') AND AD_Client_ID=11; UPDATE C_AcctSchema SET CostingMethod='A' WHERE C_AcctSchema_ID=(SELECT C_AcctSchema1_ID FROM AD_ClientInfo WHERE AD_Client_ID=11);`);
w(`SELECT register_migration_script(${q(NAME)}) FROM dual;`);
w('');
w('-- units: M3 and M2 for the client (GardenWorld has neither); KG is the system unit "kilogram" that GardenWorld already has');
for (const u of ['M3', 'M2']) { const [code, name] = uomOf[u];
  w(`INSERT INTO C_UOM (C_UOM_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy,X12DE355,UOMSymbol,Name,StdPrecision,CostingPrecision,IsDefault,UOMType,C_UOM_UU)
SELECT nextidfunc((SELECT AD_Sequence_ID::int FROM AD_Sequence WHERE Name='C_UOM' AND IsTableID='Y'),'N'),11,0,'Y',${TS},100,${TS},100,${q(code)},${q(code)},${q(name)},2,4,'N','OT',md5(${q('capex-td-products:uom:' + code)})::uuid FROM dual WHERE NOT EXISTS (SELECT 1 FROM C_UOM WHERE AD_Client_ID=11 AND X12DE355=${q(code)});`); }
w('');
w('-- category Construction, costed by Standard on every accounting schema; accounts copied from C_AcctSchema_Default');
w(`INSERT INTO M_Product_Category (M_Product_Category_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy,Value,Name,Description,IsDefault,PlannedMargin,IsSelfService,M_Product_Category_UU)
SELECT nextidfunc((SELECT AD_Sequence_ID::int FROM AD_Sequence WHERE Name='M_Product_Category' AND IsTableID='Y'),'N'),11,0,'Y',${TS},100,${TS},100,'Construction','Construction','Building and construction materials at standard cost (PWD Schedule of Rates)','N',0,'N',md5('capex-td-products:category')::uuid FROM dual WHERE NOT EXISTS (SELECT 1 FROM M_Product_Category WHERE AD_Client_ID=11 AND Value='Construction');`);
w(`INSERT INTO M_Product_Category_Acct (M_Product_Category_ID,C_AcctSchema_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy,${ACCT.join(',')},CostingMethod,M_Product_Category_Acct_UU)
SELECT pc.M_Product_Category_ID,s.C_AcctSchema_ID,11,0,'Y',${TS},100,${TS},100,${ACCT.map(c => 'd.' + c).join(',')},'S',md5('capex-td-products:categoryacct:'||s.C_AcctSchema_ID)::uuid
FROM M_Product_Category pc JOIN C_AcctSchema s ON s.AD_Client_ID=11 JOIN C_AcctSchema_Default d ON d.C_AcctSchema_ID=s.C_AcctSchema_ID
WHERE pc.AD_Client_ID=11 AND pc.Value='Construction' AND NOT EXISTS (SELECT 1 FROM M_Product_Category_Acct x WHERE x.M_Product_Category_ID=pc.M_Product_Category_ID AND x.C_AcctSchema_ID=s.C_AcctSchema_ID);`);
w('-- the client\'s PRIMARY accounting schema costs by Standard: MProjectIssue.updateBalanceAmt costs an issue with the SCHEMA\'s method (as.getCostingMethod()), not the category\'s (measured 2026-11-14, §5.82:');
w('-- with the schema on Average PO a project issue cost the average of the receipts, or 0 for a product never received). RESTART the server after this script: the schema is cached.');
w(`UPDATE C_AcctSchema SET CostingMethod='S' WHERE C_AcctSchema_ID=(SELECT C_AcctSchema1_ID FROM AD_ClientInfo WHERE AD_Client_ID=11) AND CostingMethod<>'S';`);
w('');
for (const p of items) { const val = 'PWD-' + p.item, nm = baseName(p), [code, uname] = uomOf[p.unit] || (() => { throw new Error('unit ' + p.unit); })();
  const tag = `PWD SoR 2022 item ${p.item} p${p.page}: ${p.rate} BDT/${p.unit} = ${cost(p)} USD at ${FX}. `, desc = tag + (p.desc.length > 255 - tag.length ? p.desc.slice(0, 255 - tag.length - 3) + '...' : p.desc);
  w(`-- ${val} ${nm}: ${p.rate} BDT/${p.unit} -> standard cost ${cost(p)} USD`);
  w(`INSERT INTO M_Product (M_Product_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy,Value,Name,Description,C_UOM_ID,M_Product_Category_ID,C_TaxCategory_ID,IsSummary,IsStocked,IsPurchased,IsSold,IsBOM,IsVerified,IsSelfService,ProductType,Discontinued,M_AttributeSetInstance_ID,M_Product_UU)
SELECT nextidfunc((SELECT AD_Sequence_ID::int FROM AD_Sequence WHERE Name='M_Product' AND IsTableID='Y'),'N'),11,0,'Y',${TS},100,${TS},100,${q(val)},${q(nm)},${q(desc)},(SELECT C_UOM_ID FROM C_UOM WHERE AD_Client_ID IN (0,11) AND ${p.unit === 'KG' ? "Name='kilogram'" : 'X12DE355=' + q(code)} ORDER BY AD_Client_ID DESC LIMIT 1),(SELECT M_Product_Category_ID FROM M_Product_Category WHERE AD_Client_ID=11 AND Value='Construction'),(SELECT C_TaxCategory_ID FROM C_TaxCategory WHERE AD_Client_ID=11 AND IsDefault='Y' LIMIT 1),'N','Y','Y','N','N','N','N','I','N',0,md5(${q('capex-td-products:product:' + val)})::uuid FROM dual WHERE NOT EXISTS (SELECT 1 FROM M_Product WHERE AD_Client_ID=11 AND Value=${q(val)});`);
  w(`INSERT INTO M_Product_Acct (M_Product_ID,C_AcctSchema_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy,${ACCT.join(',')},M_Product_Acct_UU)
SELECT pr.M_Product_ID,ca.C_AcctSchema_ID,11,0,'Y',${TS},100,${TS},100,${ACCT.map(c => 'ca.' + c).join(',')},md5('capex-td-products:productacct:'||pr.Value||':'||ca.C_AcctSchema_ID)::uuid
FROM M_Product pr JOIN M_Product_Category_Acct ca ON ca.M_Product_Category_ID=pr.M_Product_Category_ID WHERE pr.AD_Client_ID=11 AND pr.Value=${q(val)} AND NOT EXISTS (SELECT 1 FROM M_Product_Acct x WHERE x.M_Product_ID=pr.M_Product_ID AND x.C_AcctSchema_ID=ca.C_AcctSchema_ID);`);
  w(`INSERT INTO M_ProductPrice (M_ProductPrice_ID,M_PriceList_Version_ID,M_Product_ID,AD_Client_ID,AD_Org_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy,PriceList,PriceStd,PriceLimit,M_ProductPrice_UU)
SELECT nextidfunc((SELECT AD_Sequence_ID::int FROM AD_Sequence WHERE Name='M_ProductPrice' AND IsTableID='Y'),'N'),v.M_PriceList_Version_ID,pr.M_Product_ID,11,0,'Y',${TS},100,${TS},100,${cost(p)},${cost(p)},${cost(p)},md5('capex-td-products:price:'||pr.Value)::uuid
FROM M_Product pr, M_PriceList_Version v WHERE pr.AD_Client_ID=11 AND pr.Value=${q(val)} AND v.M_PriceList_Version_ID=(SELECT v2.M_PriceList_Version_ID FROM M_PriceList_Version v2 JOIN M_PriceList l ON l.M_PriceList_ID=v2.M_PriceList_ID WHERE v2.AD_Client_ID=11 AND l.Name='Purchase' AND l.IsSOPriceList='N' ORDER BY v2.ValidFrom DESC LIMIT 1)
AND NOT EXISTS (SELECT 1 FROM M_ProductPrice x WHERE x.M_PriceList_Version_ID=v.M_PriceList_Version_ID AND x.M_Product_ID=pr.M_Product_ID);`);
  w(`INSERT INTO M_Cost (AD_Client_ID,AD_Org_ID,M_Product_ID,M_CostType_ID,C_AcctSchema_ID,M_CostElement_ID,M_AttributeSetInstance_ID,IsActive,Created,CreatedBy,Updated,UpdatedBy,CurrentCostPrice,CurrentQty,CumulatedAmt,CumulatedQty,FutureCostPrice,Percent,CurrentCostPriceLL,FutureCostPriceLL,IsCostFrozen,M_Cost_UU)
SELECT 11,0,pr.M_Product_ID,s.M_CostType_ID,s.C_AcctSchema_ID,ce.M_CostElement_ID,0,'Y',${TS},100,${TS},100,${cost(p)},0,0,0,0,0,0,0,'N',md5('capex-td-products:cost:'||pr.Value||':'||s.C_AcctSchema_ID)::uuid
FROM M_Product pr JOIN C_AcctSchema s ON s.AD_Client_ID=11 JOIN M_CostElement ce ON ce.AD_Client_ID=11 AND ce.CostElementType='M' AND ce.CostingMethod='S'
WHERE pr.AD_Client_ID=11 AND pr.Value=${q(val)} AND s.C_Currency_ID=(SELECT l.C_Currency_ID FROM M_PriceList_Version v2 JOIN M_PriceList l ON l.M_PriceList_ID=v2.M_PriceList_ID WHERE v2.AD_Client_ID=11 AND l.Name='Purchase' AND l.IsSOPriceList='N' ORDER BY v2.ValidFrom DESC LIMIT 1)
AND NOT EXISTS (SELECT 1 FROM M_Cost x WHERE x.AD_Client_ID=11 AND x.AD_Org_ID=0 AND x.M_Product_ID=pr.M_Product_ID AND x.M_CostType_ID=s.M_CostType_ID AND x.C_AcctSchema_ID=s.C_AcctSchema_ID AND x.M_CostElement_ID=ce.M_CostElement_ID AND x.M_AttributeSetInstance_ID=0);`);
  w('');
  console.error(`§TDP product ${val} ${nm} ${p.unit} rate=${p.rate} cost=${cost(p)}`);
}
const sql = o.join('\n') + '\n';
if (arg('--out')) fs.writeFileSync(arg('--out'), sql); else process.stdout.write(sql);
console.error(`§TDP products=${items.length} fx=${FX} bytes=${sql.length}`);

// ── the Kernel 2Pack zip (IU2) ─────────────────────────────────────────────────────────────────────────────────────────────
// Records by the format erp/pipo_packin.js reads (what erp/pipo_packout.js writes): <Table type="table"> with one child per column, reference="uuid"|"id" + reference-key for a foreign key.
// Stock GardenWorld rows are referenced by their UUID (the same rows on legacy and on the Kernel); the rows this file creates carry the SAME md5-derived UUID the PostgreSQL script gives them.
// Pack In saves every record through the model layer (legacy's PO.saveEx): MProductCategory.afterSave inserts the category's M_Product_Category_Acct row for EVERY client schema from C_AcctSchema_Default (erp/model_master.js
// :180), MProduct.afterSave the M_Product_Acct rows and the Standard Material M_Cost row of every schema with cost 0 (:197-199, mcostCreate :101). Those two tables have no single key column and the auto-created rows carry a
// random UUID, so a pack RECORD for them (found only by <Table>_UU / <Table>_ID, pipo_packin.js :178-181) would be a second, account-less row (measured 2026-11-23: "null value in column p_revenue_acct"). They are
// therefore carried as <SQLStatement> elements (SQLStatementElementHandler, the 2Pack's own element, run by Pack In in its savepoint), which say what the PostgreSQL script says in the same words.
// a numeric column is written the way Pack Out writes it (no trailing zeros: 115.525, not 115.5250), because Pack In decides Same / Update by comparing the column's text with the pack's
const num = p => String(Number(cost(p)));
const recs = [];
const catUU = CAT_UU;
recs.push(...categoryRecs());
for (const p of items) {
  const val = 'PWD-' + p.item, nm = baseName(p), tag = `PWD SoR 2022 item ${p.item} p${p.page}: ${p.rate} BDT/${p.unit} = ${cost(p)} USD at ${FX}. `, desc = tag + (p.desc.length > 255 - tag.length ? p.desc.slice(0, 255 - tag.length - 3) + '...' : p.desc);
  const pu = md5uu('capex-td-products:product:' + val);
  recs.push(rec('M_Product', [['AD_Org_ID', 0], ['IsActive', 'Y'], ['Name', nm], ['Description', desc], ['IsSummary', 'N'], ['C_UOM_ID', UOM_UU[p.unit], 'C_UOM'], ['IsStocked', 'Y'], ['IsPurchased', 'Y'], ['IsSold', 'N'], ['Value', val],
    ['M_Product_Category_ID', catUU, 'M_Product_Category'], ['C_TaxCategory_ID', TAXCAT_UU, 'C_TaxCategory'], ['Discontinued', 'N'], ['IsBOM', 'N'], ['IsVerified', 'N'], ['ProductType', 'I'], ['M_Product_UU', pu]]));
  recs.push(rec('M_ProductPrice', [['AD_Org_ID', 0], ['IsActive', 'Y'], ['M_PriceList_Version_ID', PLV_UU, 'M_PriceList_Version'], ['M_Product_ID', pu, 'M_Product'], ['PriceList', num(p)], ['PriceStd', num(p)], ['PriceLimit', num(p)], ['M_ProductPrice_UU', md5uu('capex-td-products:price:' + val)]]));
  recs.push(sqlst(`UPDATE M_Cost SET CurrentCostPrice=${cost(p)} WHERE AD_Client_ID=11 AND AD_Org_ID=0 AND M_AttributeSetInstance_ID=0 AND M_Product_ID=(SELECT M_Product_ID FROM M_Product WHERE AD_Client_ID=11 AND Value='${val}') AND M_CostElement_ID=(SELECT M_CostElement_ID FROM M_CostElement WHERE AD_Client_ID=11 AND CostElementType='M' AND CostingMethod='S') AND C_AcctSchema_ID IN (SELECT s.C_AcctSchema_ID FROM C_AcctSchema s WHERE s.AD_Client_ID=11 AND s.C_Currency_ID=(SELECT l.C_Currency_ID FROM M_PriceList_Version v JOIN M_PriceList l ON l.M_PriceList_ID=v.M_PriceList_ID WHERE v.M_PriceList_Version_UU='${PLV_UU}'))`));
}
const PKNAME = 'CAPEXTDConstructionProducts', STAMP = '2026-11-14 15:00:00';
const packXml = '<?xml version="1.0" encoding="UTF-8"?><idempiere Name="' + PKNAME + '" Version="1.0.0" idempiereVersion="13" DataBaseVersion="2026-11-14" Description="' + xe(`CAPEX test data: ${items.length} construction products at STANDARD cost (PWD Schedule of Rates 2022, ${FX} BDT per USD), their Construction category, and the primary accounting schema costed by Standard. Kernel twin of ${NAME}`).replace(/"/g, '&quot;') +
  '" Author="bim-ootb" AuthorEmail="" CreatedDate="' + STAMP + '.0" UpdatedDate="' + STAMP + '.0" PackOutVersion="100" UpdateDictionary="false" Client="' + CLIENT.id + '-' + CLIENT.value + '-' + CLIENT.name + '" AD_Client_UU="' + CLIENT.uu + '">\n' + recs.join('\n') + '\n</idempiere>\n';
const docXml = docXmlOf(PKNAME);
const zipPath = arg('--zip') || (arg('--out') ? path.join(path.dirname(arg('--out')), NAME.replace(/\.sql$/, '_kernel.zip')) : null);
if (zipPath) writeZip(zipPath, PKNAME, packXml, docXml, `products=${items.length} records=${recs.length}`);

// ── CONSTRUCTION CHAIN (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "CONSTRUCTION CHAIN", owner 2026-12-09 "Use RM Malaysian ringgit and Rates JSON") — the CIDB Malaysia reader ──────────────────────────────
// node capex/tools/td_products_sql.js --rates viewer/rates/cidb2024_my.json --takeoff buildings/HHS_Office_Federated_extracted.db --storey "Level 1" [--zip <file>] [--seed erp/ad_seed.db]
// ONE product per `materials` class the chosen storey's takeoff (qto_cache, rate_template = this file) uses: Value CIDB-<IfcClass>, Name = the class's desc, UOM = its unit - the file's own key, no translation table.
// Prices on a MYR price list in RM straight from the file; the Standard cost in the books' currency (GardenWorld = USD, schema 101) = RM x the SEED's own MYR->USD rate (C_Conversion_Rate 301->100, read here, logged
// beside 1 / meta.exchange_rate). Kernel 2Pack zip only (the legacy PostgreSQL script is not written for this pack: an open TWIN item, said in the RESULT).
function cidb(d) {
  const tk = arg('--takeoff'), storey = arg('--storey'), seed = arg('--seed') || path.join(REPO, 'erp/ad_seed.db'), tpl = path.basename(RATES).replace(/\.json$/, '');
  if (!tk || !storey) { console.error('§TDP CIDB needs --takeoff <building.db> --storey <name>'); process.exit(1); }
  const UOM = { EA: '43e9ced9-60f4-4e15-adaa-2844637f4e1e', M: 'bim-uom-m', M2: 'bim-uom-m2', M3: 'bim-uom-m3', KG: 'c0776c7c-f653-4663-89ed-cb2bf92b6998' };   // C_UOM 100 Each, 990000 Meter, 990001 Square Meter, 990002 Cubic Meter (the Kernel seed's), 50001 kilogram
  const MYR_UU = 'df16a3ed-677f-4a9c-9cb5-7a2ba1653918', PURCHASE_DS_UU = '627bb99f-c9cf-4cc3-8f23-b943599f5756';   // C_Currency 301 MYR; M_DiscountSchema 101 "Purchase 2001" (the seed's purchase versions use it)
  const initSqlJs = require(process.env.SQLJS || '/home/red1/bim-ootb/node_modules/sql.js');
  return initSqlJs().then(SQL => {
    const open = f => new SQL.Database(fs.readFileSync(f)), all = (db, q, p) => { const st = db.prepare(q); if (p) st.bind(p); const r = []; while (st.step()) r.push(st.getAsObject()); st.free(); return r; };
    const bdb = open(tk), sdb = open(seed);
    const fxRow = all(sdb, "SELECT multiplyrate AS r FROM c_conversion_rate WHERE ad_client_id=11 AND c_currency_id=(SELECT c_currency_id FROM c_currency WHERE iso_code='MYR') AND c_currency_id_to=(SELECT c_currency_id FROM c_currency WHERE iso_code='USD') ORDER BY validfrom DESC")[0];
    if (!fxRow) { console.error('§TDP FAIL the seed has no MYR->USD rate'); process.exit(3); }
    const FXS = Number(fxRow.r), FXF = 1 / Number(d.meta.exchange_rate);
    const take = all(bdb, 'SELECT ifc_class, qty, uom FROM qto_cache WHERE storey=? AND rate_template=? ORDER BY ifc_class', [storey, tpl]);
    if (!take.length) { console.error('§TDP INCONCLUSIVE no takeoff rows for storey ' + storey + ' priced with ' + tpl); process.exit(2); }
    const items = [], skipped = [];
    take.forEach(t => { const m = d.materials[t.ifc_class]; if (!m) { skipped.push(t.ifc_class); return; } if (!UOM[m.unit]) { console.error('§TDP FAIL unit ' + m.unit + ' of ' + t.ifc_class + ' has no C_UOM'); process.exit(3); }
      items.push({ cls: t.ifc_class, value: 'CIDB-' + t.ifc_class, name: m.desc, unit: m.unit, rm: m.rate, usd: Math.round(m.rate * FXS * 10000) / 10000 }); });
    const PL_UU = md5uu('capex-td-cidb:pricelist'), PLV_MYR_UU = md5uu('capex-td-cidb:pricelistversion'), PK = 'CAPEXTDCidbProducts', ST2 = '2026-12-09 18:00:00';
    const out = categoryRecs();
    out.push(rec('M_PriceList', [['AD_Org_ID', 0], ['IsActive', 'Y'], ['Name', 'CIDB 2024 Purchase (RM)'], ['Description', d.meta.source + ' - ' + d.meta.name + ', ' + d.meta.currency], ['IsTaxIncluded', 'N'], ['IsSOPriceList', 'N'], ['IsDefault', 'N'],
      ['C_Currency_ID', MYR_UU, 'C_Currency'], ['EnforcePriceLimit', 'N'], ['PricePrecision', 2], ['IsMandatory', 'N'], ['M_PriceList_UU', PL_UU]]));
    out.push(rec('M_PriceList_Version', [['AD_Org_ID', 0], ['IsActive', 'Y'], ['Name', 'CIDB 2024'], ['M_PriceList_ID', PL_UU, 'M_PriceList'], ['M_DiscountSchema_ID', PURCHASE_DS_UU, 'M_DiscountSchema'], ['ValidFrom', '2024-01-01 00:00:00'], ['M_PriceList_Version_UU', PLV_MYR_UU]]));
    items.forEach(p => {
      const pu = md5uu('capex-td-cidb:product:' + p.value), desc = 'CIDB Malaysia 2024 (N3C) ' + p.cls + ': RM ' + p.rm + '/' + p.unit + ' = ' + p.usd.toFixed(4) + ' USD at the seed\'s MYR->USD ' + FXS;
      out.push(rec('M_Product', [['AD_Org_ID', 0], ['IsActive', 'Y'], ['Name', p.name], ['Description', desc], ['IsSummary', 'N'], ['C_UOM_ID', UOM[p.unit], 'C_UOM'], ['IsStocked', 'Y'], ['IsPurchased', 'Y'], ['IsSold', 'N'], ['Value', p.value],
        ['M_Product_Category_ID', CAT_UU, 'M_Product_Category'], ['C_TaxCategory_ID', TAXCAT_UU, 'C_TaxCategory'], ['Discontinued', 'N'], ['IsBOM', 'N'], ['IsVerified', 'N'], ['ProductType', 'I'], ['M_Product_UU', pu]]));
      out.push(rec('M_ProductPrice', [['AD_Org_ID', 0], ['IsActive', 'Y'], ['M_PriceList_Version_ID', PLV_MYR_UU, 'M_PriceList_Version'], ['M_Product_ID', pu, 'M_Product'], ['PriceList', String(Number(p.rm))], ['PriceStd', String(Number(p.rm))], ['PriceLimit', String(Number(p.rm))], ['M_ProductPrice_UU', md5uu('capex-td-cidb:price:' + p.value)]]));
      out.push(sqlst(`UPDATE M_Cost SET CurrentCostPrice=${p.usd.toFixed(4)} WHERE AD_Client_ID=11 AND AD_Org_ID=0 AND M_AttributeSetInstance_ID=0 AND M_Product_ID=(SELECT M_Product_ID FROM M_Product WHERE AD_Client_ID=11 AND Value='${p.value}') AND M_CostElement_ID=(SELECT M_CostElement_ID FROM M_CostElement WHERE AD_Client_ID=11 AND CostElementType='M' AND CostingMethod='S') AND C_AcctSchema_ID=(SELECT C_AcctSchema1_ID FROM AD_ClientInfo WHERE AD_Client_ID=11)`));
      console.error(`§TDP product ${p.value} ${JSON.stringify(p.name)} ${p.unit} RM ${p.rm} -> standard cost ${p.usd.toFixed(4)} USD`);
    });
    console.error(`§TDP cidb storey=${JSON.stringify(storey)} takeoff=${path.relative(REPO, path.resolve(tk))} classes=${take.length} products=${items.length} skipped=[${skipped.join(',')}] fx_seed=${FXS} fx_file=1/${d.meta.exchange_rate}=${FXF} equal=${Math.abs(FXS - FXF) < 1e-9}`);
    const packXml = '<?xml version="1.0" encoding="UTF-8"?><idempiere Name="' + PK + '" Version="1.0.0" idempiereVersion="13" DataBaseVersion="2026-12-09" Description="' + xe(`CONSTRUCTION CHAIN: ${items.length} CIDB Malaysia 2024 products of ${storey}'s takeoff at STANDARD cost (RM x ${FXS} USD), their RM price list`).replace(/"/g, '&quot;') +
      '" Author="bim-ootb" AuthorEmail="" CreatedDate="' + ST2 + '.0" UpdatedDate="' + ST2 + '.0" PackOutVersion="100" UpdateDictionary="false" Client="' + CLIENT.id + '-' + CLIENT.value + '-' + CLIENT.name + '" AD_Client_UU="' + CLIENT.uu + '">\n' + out.join('\n') + '\n</idempiere>\n';
    const zp = arg('--zip') || path.join(REPO, 'capex/plugin/testdata_2pack/202612091800_CAPEX-TD-CIDB-PRODUCTS_kernel.zip');
    return writeZip(zp, PK, packXml, docXmlOf(PK), `products=${items.length} records=${out.length}`);
  });
}
