-- CAPEX-SYSTEM-DEFINITIONS (bim-ootb prompts/CAPEX_DASHBOARD.md §SYSTEM-DEFS): the CAPEX dashboard's tile definitions (PA_MeasureCalc) move from GardenWorld (client 11)
-- to System (client 0, org 0), so every tenant's dashboard reads them. AD_Table.AccessLevel of PA_MeasureCalc = 6 (System+Client): legal, as stock iDempiere's own
-- measure calcs. Each calc's SQL stays restricted to the login at run time (MMeasureCalc.addRestrictions -> MRole.addAccessSQL). PA_Measure / PA_Goal stay per client.
SELECT register_migration_script('202612181700_CAPEX-SYSTEM-DEFINITIONS.sql') FROM dual;

-- Dec 18, 2026 — the 49 CAPEX calcs (fixed UUs 5a0c3e1e-0b7d-4c1e-9f3a-cafe…) to System
UPDATE PA_MeasureCalc SET AD_Client_ID=0, AD_Org_ID=0, Updated=TO_TIMESTAMP('2026-12-18 17:00:00','YYYY-MM-DD HH24:MI:SS'), UpdatedBy=100
WHERE AD_Client_ID=11 AND PA_MeasureCalc_UU LIKE '5a0c3e1e-0b7d-4c1e-9f3a-cafe%'
;
