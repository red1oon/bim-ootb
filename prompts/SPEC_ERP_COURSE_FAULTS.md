# ⚠ DO NOT REMOVE: scope and how to work
# Scope: the four app faults that stop lessons 6, 7 and 11 of the ERP course (bim-compiler `prompts/ERP_COURSE.md`, section 5, A to D). Nothing else of that list.
# READ THE LOG after every run: the exit code is not the evidence. Legacy iDempiere (source `~/idempiere-dev-setup/idempiere/`) is the oracle; no divergence is accepted.

# The ERP course's four faults

**A. A view of a legacy name has one owner.** `c_invoice_v` and `c_payment_v` come from the generated boot overlay `erp/ad_views_overlay.js` (legacy's own definition, every column), made at the start like
legacy's database holds them. `goal_engine.js`, `callouts/views.js` and `ad_report_views.js` carry no definition of their own. A database that did not go through the boot (a callout witness on the bare seed) gets the owner's text as a TEMP view.
Claim: after every engine that makes TEMP views has run, no TEMP view lacks a column of legacy's view, and Invoice Info finds an invoice by its number.

**B. Locator To offers the places of the warehouse the goods go to.** `WLocatorEditor.getOnly_Warehouse_ID` :461-493: the column `M_LocatorTo_ID` reads `M_WarehouseTo_ID` of the window, every other column `M_Warehouse_ID`.
Claim: on Inventory Move, From a warehouse To another, each of the two buttons lists the locators of its own warehouse and no other.

**D. A new company starts with a tax of 0 percent.** `MSetup.java:1252`: `new MTax(ctx, "Standard", Env.ZERO, …)`. Claim: a born company's only tax has rate 0, and its first sale has Grand Total = Total Lines.

**C. A new Document Type gives its document actions to every role.** `MDocType.afterSave` :352-383: one AD_Document_Action_Access row for each action of reference 135 and each role of the tenant with IsManual = N;
`beforeDelete` :385-393 takes the rows away. The page's role context (`idempiere.html` `_roleCtxFor`) reads over the session's own signed rows, as MRole reads the database, so the new rows count at once. Ported as the model class of `c_doctype` in `model_master.js`, beside `MRole.updateAccessRecords` (a new role's rows, already ported there).
Claim: a new type (New, or Copy Record) holds actions × automatic roles rows, a manual role none, another tenant's role none; deleting the type leaves no row; and the Document Action of a document of that type offers what legacy's role check leaves.

Witnesses: W-COURSE-VIEWS (A) · W-COURSE-TENANT (D, and C in the headless kernel) · W-COURSE-MOVE (B, and C on the page).
