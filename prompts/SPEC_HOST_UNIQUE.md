# ⚠ DO NOT REMOVE — SCOPE: a window Save refuses a duplicate key, as legacy's database does. Read the log after every run.

**ISSUE (Beta E3, 2026-12-31):** a window Save accepts a second Product with the same Search Key. Legacy cannot: UNIQUE INDEX `m_product_value` on (ad_client_id, value); the reference database has 1,972 unique indexes, the keys among them (14 on an expression, none with a WHERE).
**Cause:** `ModelLayer.uniqueError` (`erp/model_layer.js`, the one implementation, over `ad_ddl_unique` = the reference database's index list) is asked for every row the MODEL saves, never for the host's own row.
The NOT NULL rule had the same gap and got its call at `_hostNotNull` (`erp/crud_overlay.js`, history: `archive/CAPEX_DASHBOARD_history_2026-11-02_to_11-03.md`, 5.74).
**Rule:** the same place asks both. NOT NULL first, as PostgreSQL does. CREATE: the op's fields. UPDATE: the stored row with the changes, only the indexes whose columns changed (a seed that already holds a duplicate stays editable). No table is named.
**What the person sees, legacy's words:** AD_Message `SaveErrorNotUnique`, then the database's line (`DB.java:850-852`, `DBException.java:277-279`, `GridTable.dataSavePO`): *Could not save record - Require unique data: ERROR: duplicate key value ...*.
Not covered: an index that carries its own message (2 of all `AD_TableIndex` rows; `PO.validateUniqueIndex`), the 14 indexes on an expression, unless the list holds them.
**Proof:** `erp/tests/witness_host_unique.js`, ORACLE = PostgreSQL itself, the same row in a rolled-back transaction: U1 X of N tables with a unique index beside the key · U2 a changed key on UPDATE refused, an unrelated change not ·
U3 the words on the status line · U4 a new key is accepted (a rule that refuses everything would pass U1). Break `HOSTUQ_BREAK=nogate` must FAIL. On the live path: S12b of `poc_erp_first_setup_live.js`.
