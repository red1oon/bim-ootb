-- Clinic_ARC.db rel_aggregates — real IfcRelAggregates parent->child GUID pairs (§NOGEO_COMPOSE,
-- prompts/4D_SCHEDULE_PERFECTION.md Part B — Modeller port). Relationship-only, NO computed values:
-- composeGhostsFromAggregates() does the union-bbox math live from element_transforms at open.
-- Recovered VERBATIM from the source IFC's own IfcRelAggregates (same read as
-- extractIFCtoDB.py extract, the ONE implementation), filtered to this DB's 34 ghost
-- aggregate-parents (elements_meta rows with no element_transforms row).
-- Source: Clinic_Architectural_IFC2x3.ifc (726)   Generated: 2026-08-10 (ifcopenshell 0.8.4.post1)
-- Idempotent: CREATE IF NOT EXISTS + INSERT OR IGNORE on the (parent_guid,child_guid) PRIMARY KEY.

CREATE TABLE IF NOT EXISTS rel_aggregates (parent_guid TEXT NOT NULL, child_guid TEXT NOT NULL, PRIMARY KEY (parent_guid, child_guid));
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0tIhQ6hmz02e5gznEed5XG','0tIhQ6hmz02e5gznEed5XF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgalC','1I_Rp6d3j27fE7zFUMgalD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgalC','1I_Rp6d3j27fE7zFUMgakn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgalC','1I_Rp6d3j27fE7zFUMgakv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgalC','1I_Rp6d3j27fE7zFUMgakw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgalC','1I_Rp6d3j27fE7zFUMgak_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgalC','1I_Rp6d3j27fE7zFUMgak$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgalC','1I_Rp6d3j27fE7zFUMgakW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvWe','0bpfxAz3XBrAx$RjFuHvWf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvWe','0bpfxAz3XBrAx$RjFuHvWK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvWe','0bpfxAz3XBrAx$RjFuHvWJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvWe','0bpfxAz3XBrAx$RjFuHvWG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvWe','0bpfxAz3XBrAx$RjFuHvWH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvWe','0bpfxAz3XBrAx$RjFuHvWU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvWe','0bpfxAz3XBrAx$RjFuHvWV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvWe','0bpfxAz3XBrAx$RjFuHvWS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvWe','0bpfxAz3XBrAx$RjFuHvWT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvz1','0bpfxAz3XBrAx$RjFuHvzE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvz1','0bpfxAz3XBrAx$RjFuHvzD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvz1','0bpfxAz3XBrAx$RjFuHvz8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvz1','0bpfxAz3XBrAx$RjFuHvz9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvz1','0bpfxAz3XBrAx$RjFuHv_s');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvz1','0bpfxAz3XBrAx$RjFuHv_t');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvz1','0bpfxAz3XBrAx$RjFuHv_q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvz1','0bpfxAz3XBrAx$RjFuHv_r');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvz1','0bpfxAz3XBrAx$RjFuHv_o');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvoX','0bpfxAz3XBrAx$RjFuHvok');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvoX','0bpfxAz3XBrAx$RjFuHvoh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvoX','0bpfxAz3XBrAx$RjFuHvoL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvoX','0bpfxAz3XBrAx$RjFuHvoI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvoX','0bpfxAz3XBrAx$RjFuHvoJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvoX','0bpfxAz3XBrAx$RjFuHvoG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvoX','0bpfxAz3XBrAx$RjFuHvoH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvoX','0bpfxAz3XBrAx$RjFuHvoV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvoX','0bpfxAz3XBrAx$RjFuHvoR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3z3M','09Eh99qNP7cx7E8HsVBkZD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3z3M','2WWhBASrbFDewMXv_ETBWF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3z3M','1Yhb_CCZzDzP4tYbACeeSH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3z3M','2TD7jSm_b69BQf2U_Gpx$2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3z3M','0TAf1ZHvn27uyInBBOVUHu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3z3M','2ywtaqqyL47u7OK$YpWpid');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3z3M','1bTkMa9vrExAhHhVNHQu$T');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3z3M','3NhaIUfh12PAdrGa$S3__B');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3z3M','3NhaIUfh12PAdrGa$S3__F');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqIz','33Cz6csc5FFxencoHrRTRc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqIz','1Qj_TeRaL3sQOJS_Vp7NV9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqIz','0ZGcf06TjCI8_1ZVSPB0fu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqIz','0uJGcPysf959zGl5AoUMtm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqIz','3FbglSXF92NOJn1i6U7kUh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqIz','2yOJ1xIoHBTQL7MVYi2AEw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqIz','0IGUyFd5TCKv45Jy1H2oaS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqIz','0mxk1RW8H5mvX1dNnpRqEm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqIz','0mxk1RW8H5mvX1dNnpRqEq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqBK','1KxPBY$LnB1RgPYBOJi93N');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqBK','2FCboZIL5Ayu2zKs7z$f2_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqBK','04RQcjHB5Dgx411vE8P8XP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqBK','1qEtxqvUP3gxwjsDXOyEw2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqBK','0qHuXGqXv4YBVm09K$WuWi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqBK','0LiGmBYsPAV8GNih850fF6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqBK','3xsFN$vDnEHxdGwp9FZABh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqBK','0mxk1RW8H5mvX1dNnpRq2q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0mxk1RW8H5mvX1dNnpRqBK','0mxk1RW8H5mvX1dNnpRq2e');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1L7R');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1L7P');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1L7V');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1L7S');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1L7Z');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1L7Y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1L7W');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1L7d');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1L7c');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1L7a');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1L7h');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1LV4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1L7K','0$T_kKFfj6eQu9LjJc1LVD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHvgA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHvht');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHvho');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHvhp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHvhm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHvhn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHvh_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHvh$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHvhy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHv9P');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHv9D');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHv9A');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHv9B');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvgD','0bpfxAz3XBrAx$RjFuHv98');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv$T');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv$P');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv$4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv$5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv$2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv$3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv$0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv$1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv$E');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv4q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv4u');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv4v');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv4c');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHv$S','0bpfxAz3XBrAx$RjFuHv4d');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaqa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaqf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaqh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaqj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaql');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaq2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaq4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaq5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaq6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaq7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaq8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaqB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgatx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgaty');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgatz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1I_Rp6d3j27fE7zFUMgaqZ','1I_Rp6d3j27fE7zFUMgat_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu0G');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu02');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu03');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu00');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu01');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu0F');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu0D');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu0B');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu15');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu12');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu13');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu11');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu1E');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu1F');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu2q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu2r');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3Egy$LBd99weR14rW4beN6','0bpfxAz3XBrAx$RjFuHu2o');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJH$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJH_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJHs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJ7w');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJ7o');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2g$QZpOGbBUxSNx_ZgxJHh','2g$QZpOGbBUxSNx_ZgxJ4E');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LCV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LBM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LBQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0$T_kKFfj6eQu9LjJc1LC8','0$T_kKFfj6eQu9LjJc1LBU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvOH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvOQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvOO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvO6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvOE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvOF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvOC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvOD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvOA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvOB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvO8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvO9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvPs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvPq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvP_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvP$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvOG','0bpfxAz3XBrAx$RjFuHvPy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHlq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHls');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHlm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHlo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHlp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHli');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHlj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHlk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHll');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHle');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHlf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHlg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHlh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHla');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHlb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHlc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHlx','2j55VthSj3Lu0J6fyrpHld');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','3MOOG5txfDyunpNn2Iq9PZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','3MOOG5txfDyunpNn2Iq9Pc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','3MOOG5txfDyunpNn2Iq9QO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','3MOOG5txfDyunpNn2Iq9QQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','3MOOG5txfDyunpNn2Iq9QA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','3MOOG5txfDyunpNn2Iq9QC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','3MOOG5txfDyunpNn2Iq9Q2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','3MOOG5txfDyunpNn2Iq9Q5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','3MOOG5txfDyunpNn2Iq9Q4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','2j55VthSj3Lu0J6fyrpNyL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','2j55VthSj3Lu0J6fyrpNmm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','2j55VthSj3Lu0J6fyrpNmn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','2j55VthSj3Lu0J6fyrpNmo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','2j55VthSj3Lu0J6fyrpNmp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','2j55VthSj3Lu0J6fyrpNmi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','2j55VthSj3Lu0J6fyrpNmj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','2j55VthSj3Lu0J6fyrpNmk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','2j55VthSj3Lu0J6fyrpNml');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq9PW','2j55VthSj3Lu0J6fyrpNme');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvy$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvya');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvye');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvyq','0bpfxAz3XBrAx$RjFuHvyM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvw4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvwE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvwC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvwA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvwB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvw8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvx_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvx$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0bpfxAz3XBrAx$RjFuHvw7','0bpfxAz3XBrAx$RjFuHvxd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','3MOOG5txfDyunpNn2Iq92_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','3MOOG5txfDyunpNn2Iq92r');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','3MOOG5txfDyunpNn2Iq92t');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','3MOOG5txfDyunpNn2Iq92Y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','3MOOG5txfDyunpNn2Iq92a');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','3MOOG5txfDyunpNn2Iq93R');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','3MOOG5txfDyunpNn2Iq93Q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','3MOOG5txfDyunpNn2Iq96T');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','3MOOG5txfDyunpNn2Iq96S');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','3MOOG5txfDyunpNn2Iq96V');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','1Pnk50Ffn8zgFeYkRgXkhL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','1Pnk50Ffn8zgFeYkRgXkhK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','1Pnk50Ffn8zgFeYkRgXkhN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','2$FBrUmUz2c9e1OcADYm9f');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','2$FBrUmUz2c9e1OcADYm9e');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','2$FBrUmUz2c9e1OcADYm9t');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','2$FBrUmUz2c9e1OcADYm9v');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','2$FBrUmUz2c9e1OcADYm9u');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','2$FBrUmUz2c9e1OcADYmE7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','2$FBrUmUz2c9e1OcADYmE6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','2$FBrUmUz2c9e1OcADYmE5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','2$FBrUmUz2c9e1OcADYmE4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3MOOG5txfDyunpNn2Iq92$','2$FBrUmUz2c9e1OcADYmE3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBu5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBu7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBuQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBuR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBuM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBul');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBue');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBuY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBuZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBuy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBun');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBuo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBvB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2cDwFtdqL6M96IeSv7pBv4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2j55VthSj3Lu0J6fyrpMKk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2j55VthSj3Lu0J6fyrpMKW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2j55VthSj3Lu0J6fyrpMKX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2j55VthSj3Lu0J6fyrpMeF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2j55VthSj3Lu0J6fyrpMe8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2j55VthSj3Lu0J6fyrpMe1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2j55VthSj3Lu0J6fyrpMe2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2j55VthSj3Lu0J6fyrpMf5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMeq','2j55VthSj3Lu0J6fyrpMf6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG4e');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG4g');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG5S');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG5T');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG5U');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG5M');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG5N');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG58');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG59');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG5A');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG5y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG5z');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG5r');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG5s');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpG5X');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpGQQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpGQR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpGQK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpGQL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpGQN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpGQG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpGQD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQH','2j55VthSj3Lu0J6fyrpGQE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9EQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9EN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9EH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9EJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9Ej');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9El');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9Er');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9Et');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9FF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9F8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9F9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9FA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p9FB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8xD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8xE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8xF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8x8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8x9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8xA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8xB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8x4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8x5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8x6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8x7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8x0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8x1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p9EP','2cDwFtdqL6M96IeSv7p8x2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7n');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7p');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7j');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7l');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7f');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7h');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7a');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7b');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7c');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7d');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7W');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7X');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG7Y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG49');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG4A');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG4B');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG44');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG45');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG46');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG47');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG40');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG41');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG42');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG43');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG4y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG4z');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG7m','2j55VthSj3Lu0J6fyrpG4_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBxu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBxr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBxt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBxn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBu1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBu2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBu3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBuS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBuN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBuG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBuH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBuf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBug');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBuh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBua');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBu$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBuu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBuv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBuw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBux');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBup');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBvC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2cDwFtdqL6M96IeSv7pBvD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2j55VthSj3Lu0J6fyrpMKl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2j55VthSj3Lu0J6fyrpMKe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2j55VthSj3Lu0J6fyrpMKf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2j55VthSj3Lu0J6fyrpMKg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2j55VthSj3Lu0J6fyrpMlW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2j55VthSj3Lu0J6fyrpMih');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7pBx$','2j55VthSj3Lu0J6fyrpMia');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG4u');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG4w');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG4q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG4s');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG4a');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG4b');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG4c');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG4d');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5V');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5O');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5P');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5G');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5H');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5I');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5J');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5B');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG54');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG55');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG56');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG57');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5u');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5Y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpG5Z');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpGQS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpGQT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpGQ9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpGQ6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpG4$','2j55VthSj3Lu0J6fyrpGQ7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8ha');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8hY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8hu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8hw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8e0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8e2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8eQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8eR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8eK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8eL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8eM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8ia');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8ib');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8ic');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8id');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8iW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8iX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8iY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8iZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8iy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8iz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8i_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7p8i$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7pBl7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2cDwFtdqL6M96IeSv7pBl0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2j55VthSj3Lu0J6fyrpMmy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2j55VthSj3Lu0J6fyrpMmz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2j55VthSj3Lu0J6fyrpMm_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2j55VthSj3Lu0J6fyrpMm$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2j55VthSj3Lu0J6fyrpMmq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8hh','2j55VthSj3Lu0J6fyrpMmr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuAE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuAC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuAD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuAA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuAB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuA9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuB$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuB1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3NhaIUfh12PAdrGa$S3zAu','0bpfxAz3XBrAx$RjFuHuBB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHkY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHkZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHly');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHl$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpHkX','2j55VthSj3Lu0J6fyrpHlv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBxp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBu9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBui');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBub');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBud');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBuq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBur');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBus');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBut');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBvE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBvF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBv8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2cDwFtdqL6M96IeSv7pBv9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMKh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMKa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMKb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMKc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMe0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMfB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMf4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMll');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMle');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMlX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMlY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMib');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpMiK','2j55VthSj3Lu0J6fyrpMic');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG4m');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG4o');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG4i');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG4k');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG4W');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG4X');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG4Y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG4Z');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5Q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5R');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5K');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5L');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5C');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5D');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5E');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5F');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG50');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG51');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG52');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG53');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5v');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5w');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5x');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpG5q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQ8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQ0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2j55VthSj3Lu0J6fyrpGQ4','2j55VthSj3Lu0J6fyrpGQ1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLXu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLXx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLW5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLW7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLW0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLW1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLWF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLW8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLW9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLWA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLWB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLWK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLWL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLRp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLUX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLUY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLUq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLUr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLUy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLUz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLU_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLTh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('0otfaO0qPDAhynjJ6DnLX$','0otfaO0qPDAhynjJ6DnLTx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8JW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Jy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8J_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Ju');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Jw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Jq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Js');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Jt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Jm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Jn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Jo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Jp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8G4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8G5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8G6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8G7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8G0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8G1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8G2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8G3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8GJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Gi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2cDwFtdqL6M96IeSv7p8Gj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wjo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wjr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wjq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wjt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wjs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wY9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wYR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wYQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wYT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wYS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wYV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wYU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wYH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wYG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wYJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wYI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','0ayGa9swL6Jvmb9DQx3wYL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2$JMvrgrHFRuiT5gJ_sduX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2$JMvrgrHFRuiT5gJ_sduk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2$JMvrgrHFRuiT5gJ_sdul');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2$JMvrgrHFRuiT5gJ_sdui');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2$JMvrgrHFRuiT5gJ_sduj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2$JMvrgrHFRuiT5gJ_sdug');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2$JMvrgrHFRuiT5gJ_sd3D');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2cDwFtdqL6M96IeSv7p8Jd','2$JMvrgrHFRuiT5gJ_sd3A');

-- Clinic_ARC.db rel_fills_host — the authored host<->opening<->filling chain (§PATHB).
-- Self-heal patch. Generated by scripts/gen_rel_fills_host_patch.py (bim-compiler) — regenerate,
-- do not hand-edit. Recovery is extractIFCtoDB.py extract_rel_fills_host(), the ONE implementation.
--
-- Source: Clinic_Architectural_IFC2x3.ifc   Generated: 2026-09-18
-- Recovered VERBATIM from the source IFC's own IfcRelVoidsElement/IfcRelFillsElement:
--   403 host edges, 302 with a door/window filling, 101 open voids.
-- provenance='ifc:recovered' on every row. Nothing derived, nothing proximity-guessed.
--
-- WHY: sdg_cascade.js stretchRide() is guarded on window.swXEdges.fills (bonsai_gridmove.js:249)
-- which reads this table (cross_edges.js:251). Without it a hosted door/window does NOT ride its
-- wall on a Grid-Stretch — the cascade silently no-ops. docs/ModellerGuide.md documents the ride.
--
-- MEASURED REACH on this exact target: 302/302 fills have BOTH ends present as scene
-- features (a host with no element_instances row never becomes a feature, so that edge is skipped).
--
-- Idempotent: CREATE IF NOT EXISTS + INSERT OR IGNORE on the opening_guid PRIMARY KEY, so the
-- loader re-applying it on every open is a no-op.
CREATE TABLE IF NOT EXISTS rel_fills_host (
    opening_guid TEXT PRIMARY KEY,
    host_guid TEXT,
    filling_guid TEXT,
    host_class TEXT,
    filling_class TEXT,
    provenance TEXT DEFAULT 'ifc:recovered'
);
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('014rOqSBPFy8RicBxQX$7O','0$T_kKFfj6eQu9LjJc1L4V','2g$QZpOGbBUxSNx_ZgxJl5','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('01RBSiEHP2KQZHHdRDOlyK','1WxvZRhNH0OPt6rkEt3QzF',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('04pP8o1c1BQwyK9ItBlLdH','2npc3NmjfD5ww0inxb$IRQ',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('07SzzNQZX8b9OQpTpTqLW4','2d8HbdSu9Fr9Na0iagzMj3','35QeWibpT4DfyH3NIf2nLm','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('08Vxbf8GXBL8nAh$WnZQOe','2d8HbdSu9Fr9Na0iagzMM0','35QeWibpT4DfyH3NIf2nbp','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0Dv0VOykf4fwCp71fsNZQM','35QeWibpT4DfyH3NIf2o$C','35QeWibpT4DfyH3NIf2oEe','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0L3Tb1dKj9dgqotpsWLUDI','0$T_kKFfj6eQu9LjJc1L4V','2g$QZpOGbBUxSNx_ZgxJnH','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0MrphK3U5ClBp_DlY_Kgyj','2DTT9YtR97ouE$uc7qP6Or',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0O_UaV6THELwFyjtN1c17r','0otfaO0qPDAhynjJ6DnL_y','2g$QZpOGbBUxSNx_ZgxJu4','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0Uqog4KGz1ah0O_lJ2cQ6L','1WxvZRhNH0OPt6rkEt3QwP',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0XY98wWarFoQWkjAiJqFs0','2DTT9YtR97ouE$uc7qP6xS',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0ajPQxVNf92wR_8F1CpKET','2DTT9YtR97ouE$uc7qP6Nh',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0hzKHT$MfE3vVll0Q3leGe','2j55VthSj3Lu0J6fyrpN4I','1byTDaqS91rBnWJlv$n$nD','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0jr9h0gZz0Kfq3s2gs8Uvi','0$T_kKFfj6eQu9LjJc1L4V','2g$QZpOGbBUxSNx_ZgxJk0','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0lJzg9jLz8DwiH8BAHZfPb','2DTT9YtR97ouE$uc7qP6tE',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0tTO3wIajFFBfNysG1P$ZZ','3Egy$LBd99weR14rW4brfr',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0uJWrZ8K59qvcl9KrBIZSh','2d8HbdSu9Fr9Na0iagzMM0','35QeWibpT4DfyH3NIf2nYS','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0uLn6BSvvEB8kgChiujNXQ','35QeWibpT4DfyH3NIf2o$C',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0uLn6BSvvEB8kgChiujNXY','35QeWibpT4DfyH3NIf2o$C',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0uLn6BSvvEB8kgChiujNY4','35QeWibpT4DfyH3NIf2o$C',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0uLn6BSvvEB8kgChiujNYg','35QeWibpT4DfyH3NIf2o$C',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0uLn6BSvvEB8kgChiujNYo','35QeWibpT4DfyH3NIf2o$C',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0uLn6BSvvEB8kgChiujNZ_','35QeWibpT4DfyH3NIf2o$C',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0vnKf275vEFgMbYCQByQzQ','0tIhQ6hmz02e5gznEed4N9','1byTDaqS91rBnWJlv$nmku','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0w6WwcpKr0xORkIpVTKAJU','2DTT9YtR97ouE$uc7qP6K2',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0xUUuDXJL4whLYuWVTsvM7','1WxvZRhNH0OPt6rkEt3QzT',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0ztdC3L1HAzhbhMHypqcMT','3LbNSBzHHBSuzhUUvuwBdQ',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1$z1zibJz6iRtNiUuH_vnh','0tIhQ6hmz02e5gznEed43R','1byTDaqS91rBnWJlv$nmg3','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('10EuwqnxrE6hRTNR$Jn0Rc','2DTT9YtR97ouE$uc7qP6uz',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('10FbkGEmrFtxD3l1YVsy2P','1WxvZRhNH0OPt6rkEt3QzL',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('11zR0LIqj2SxayM0pmYsQd','1qc5HjZvrCsga38tqxQ3nV','1byTDaqS91rBnWJlv$nmwJ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('13Fg6kP2fA6xpUYe6dZgHo','2d8HbdSu9Fr9Na0iagzN1Q',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('13VImP32b1PR_QUsvkNnYF','1WxvZRhNH0OPt6rkEt3QxC',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('15Acu$o851$RUvtQBNQBGj','2DTT9YtR97ouE$uc7qP6VE',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1Af8Uy$8f5mw$lpfkuBYaF','197mqEVor8ZRDjVbXCppnN','35QeWibpT4DfyH3NIf2o7O','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1CgQrSDh1DIxwBpLslkztf','0otfaO0qPDAhynjJ6DnL_y','2g$QZpOGbBUxSNx_ZgxJw0','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1FdxFB68HD98Gzs$M5YLWg','1WxvZRhNH0OPt6rkEt3Qzv',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1FxFP6_gTA0uY3nCbWlZTL','2j55VthSj3Lu0J6fyrpKqw','1byTDaqS91rBnWJlv$n$WN','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1IqBWoh4f57xgd3wYvO$Os','2j55VthSj3Lu0J6fyrpN4I','1byTDaqS91rBnWJlv$n$pH','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1MF6RfT_v6zwJJtUklmEkK','0ClPCUC7jCQRnj1dhupHgw','35QeWibpT4DfyH3NIf2nOv','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1NKBgiBMn7KAXY7mceeI7q','2d8HbdSu9Fr9Na0iagzNLT','35QeWibpT4DfyH3NIf2oWQ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1O8DyUIUf4Kg6LwS_ghPGH','2j55VthSj3Lu0J6fyrpN4I','1byTDaqS91rBnWJlv$n$m2','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1S5ReNQMTF$x$ufe0iTNQ7','2DTT9YtR97ouE$uc7qP6$m',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1g$gFDgV12tA5GdQzSA00v','35QeWibpT4DfyH3NIf2o$C','35QeWibpT4DfyH3NIf2oAY','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1gCevyDufAweL93DxlKSnO','0tIhQ6hmz02e5gznEed5Yz','1byTDaqS91rBnWJlv$nmaW','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1jKbw16rzEF9GalWL4r9$P','3bkZ8t9ef5YvmFg77LM8uM',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1nafnzyZ9EVPSyjUcnzysB','2npc3NmjfD5ww0inxb$IIx',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1nbf4QPof6vAkipsDONzdB','2DTT9YtR97ouE$uc7qP6Nj',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1oVcbjAeb5tQ$JP1JtA$wF','0ztdC3L1HAzhbhMHypqcSl','1byTDaqS91rBnWJlv$n$H4','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1oWn6wTPLA$u5upXXhlDBh','0bpfxAz3XBrAx$RjFuHwdC',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1qBkX5VMvBJee7QbJAwRYL','0otfaO0qPDAhynjJ6DnL_y','2g$QZpOGbBUxSNx_ZgxJvL','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1rXwi3Y_b1wuiagWzEdqeE','1qc5HjZvrCsga38tqxQ3nV','1byTDaqS91rBnWJlv$nmW0','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1yCQNhYPj2iQaysZV5z5qk','3bkZ8t9ef5YvmFg77LM98x',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('201RRtFUr0IhEbXlTCz0S0','0tIhQ6hmz02e5gznEed4N9','1byTDaqS91rBnWJlv$nmfx','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('21a$vNE211CfrnNzE0dYWT','3Egy$LBd99weR14rW4betD',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('21a$vNE211CfrnNzE0dYh8','3Egy$LBd99weR14rW4bejm',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('21a$vNE211CfrnNzE0dYig','3Egy$LBd99weR14rW4berU',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('21a$vNE211CfrnNzE0dZ7N','3LbNSBzHHBSuzhUUvuwAes',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('258zbovE19DguYKxj81PNK','0$T_kKFfj6eQu9LjJc1Knz','2g$QZpOGbBUxSNx_ZgxJps','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2AY5lbQgj6mxLW2GaKYyV5','2DTT9YtR97ouE$uc7qP6HN',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2BN6o9hZ525wp1kV$mhNBQ','0tIhQ6hmz02e5gznEed5gM',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2EgjlCJjn78fcMEHsj3ADn','2DTT9YtR97ouE$uc7qP6HA',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2NPCtUWc14WRSyp4y5Ei1_','2DTT9YtR97ouE$uc7qP6T5',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2Qbr6j$9n2GO7MZK9YuJPW','35QeWibpT4DfyH3NIf2o$C','35QeWibpT4DfyH3NIf2o03','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2T493oppjCchbP0oDhtYgU','1WxvZRhNH0OPt6rkEt3Qum',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2UXiQjoiL9QhfTOCl5gQ2d','2DTT9YtR97ouE$uc7qP6wd',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2_JJTFEzz5tPiZnWHXTwO1','2d8HbdSu9Fr9Na0iagzMj3','35QeWibpT4DfyH3NIf2nKz','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2d1CYZExj929iYxP_STbpl','2DTT9YtR97ouE$uc7qP6K5',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2gcsgRiKv6Zg4S376CxOVv','3by$bSHbH6$x3yk82f0IBn',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2j55VthSj3Lu0J6fyrpG5c','2j55VthSj3Lu0J6fyrpG7s',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2j55VthSj3Lu0J6fyrpGIb','3Egy$LBd99weR14rW4bfms',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2j55VthSj3Lu0J6fyrpGRE','2j55VthSj3Lu0J6fyrpG5t',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2j55VthSj3Lu0J6fyrpG_E','3HTaABdDX3C9_tlUJXtk_j',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2j55VthSj3Lu0J6fyrpGyR','2j55VthSj3Lu0J6fyrpG$a',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2j55VthSj3Lu0J6fyrpHLs','2j55VthSj3Lu0J6fyrpHL7',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2j55VthSj3Lu0J6fyrpMoa','2$JMvrgrHFRuiT5gJ_sd8v',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2j55VthSj3Lu0J6fyrpN2p','3Egy$LBd99weR14rW4bq6o',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2j55VthSj3Lu0J6fyrpNqh','2rYzycbvf66xRydQGFbjyx',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2la2e500f0xwCHLGK3$JGA','2DTT9YtR97ouE$uc7qP6uW',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2mjjZPvhXDLP2Z$ka3P0VI','3by$bSHbH6$x3yk82f0IxU',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2qFvAXTkPFj9PSYh6YPUeq','1WxvZRhNH0OPt6rkEt3Qz5',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2ykRWlDzzD4e4Lqwmz4eIP','2j55VthSj3Lu0J6fyrpGFZ',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('34sBmNHSX1SQm99ZCkFPVY','2DTT9YtR97ouE$uc7qP6xs',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('39hLeTAav0sxCwcGyLbzD9','1WxvZRhNH0OPt6rkEt3Qwf',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3GkFbWU6H18B0vGH1UWOuR','0tIhQ6hmz02e5gznEed43R','1byTDaqS91rBnWJlv$nmGk','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3HTaABdDX3C9_tlUJXtXJN','3Egy$LBd99weR14rW4bfJ2',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3HTaABdDX3C9_tlUJXtkin','3Egy$LBd99weR14rW4bfG0',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3HTaABdDX3C9_tlUJXtkkP','3Egy$LBd99weR14rW4bfH3',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3HTaABdDX3C9_tlUJXtkzf','3LbNSBzHHBSuzhUUvuwAYU',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3JjB9NrXDDLh20o$oMZCSy','1qc5HjZvrCsga38tqxQ3nV','1uDBQ9y7vCyxXlpVEuen9f','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3S8B8HNvL3MAUa2iY2ur0n','35QeWibpT4DfyH3NIf2o87','35QeWibpT4DfyH3NIf2oNE','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3T3CIVVGD6Eukng1IyUQaE','0tIhQ6hmz02e5gznEed43R','1byTDaqS91rBnWJlv$nmhs','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3WFenoTPbBKfOydXZ_rZDh','0otfaO0qPDAhynjJ6DnL_y','2g$QZpOGbBUxSNx_ZgxJxR','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3Y_Axi2S5ENBQ3PCqCZ1B6','0otfaO0qPDAhynjJ6DnL_y','2g$QZpOGbBUxSNx_ZgxJs2','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3aYqGvhtjC0ghPCXi1DKRR','35QeWibpT4DfyH3NIf2o$C','35QeWibpT4DfyH3NIf2o1m','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWry5aRG','1qc5HjZvrCsga38tqxQ3nV','1byTDaqS91rBnWJlv$nmmF','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wWW1','3NhaIUfh12PAdrGa$S3xYT','35QeWibpT4DfyH3NIf2mTr','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wWXy','3NhaIUfh12PAdrGa$S3xgh','35QeWibpT4DfyH3NIf2mS8','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wWYF','3Egy$LBd99weR14rW4bg4I','35QeWibpT4DfyH3NIf2mVx','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wWa_','3NhaIUfh12PAdrGa$S3xEc','35QeWibpT4DfyH3NIf2mPA','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wWbI','3NhaIUfh12PAdrGa$S3xYT','35QeWibpT4DfyH3NIf2mOc','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wWbx','3NhaIUfh12PAdrGa$S3xYT','35QeWibpT4DfyH3NIf2mOF','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wWcn','3NhaIUfh12PAdrGa$S3xYT','35QeWibpT4DfyH3NIf2mR5','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wWdY','3NhaIUfh12PAdrGa$S3xYT','35QeWibpT4DfyH3NIf2mQM','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wWic','3Egy$LBd99weR14rW4bg4m','35QeWibpT4DfyH3NIf2mHI','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wWjv','3Egy$LBd99weR14rW4bgmK','35QeWibpT4DfyH3NIf2mGD','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wWkW','3Egy$LBd99weR14rW4bgmK','35QeWibpT4DfyH3NIf2mJK','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wX$n','3Egy$LBd99weR14rW4bge1','35QeWibpT4DfyH3NIf2n25','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wX0$','3Egy$LBd99weR14rW4bgbX','35QeWibpT4DfyH3NIf2nzB','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wX2i','3Egy$LBd99weR14rW4bfOX','35QeWibpT4DfyH3NIf2n$O','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wX4u','3Egy$LBd99weR14rW4bfOX','35QeWibpT4DfyH3NIf2nvC','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wX5X','3Egy$LBd99weR14rW4bghB','35QeWibpT4DfyH3NIf2nuL','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wX6O','3Egy$LBd99weR14rW4bggK','35QeWibpT4DfyH3NIf2nxi','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wX8R','3Egy$LBd99weR14rW4bghB','35QeWibpT4DfyH3NIf2nrl','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wX9Q','3Egy$LBd99weR14rW4bgZj','35QeWibpT4DfyH3NIf2nqk','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXBZ','3Egy$LBd99weR14rW4bghB','35QeWibpT4DfyH3NIf2nsN','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXEP','35QeWibpT4DfyH3NIf2nyh','35QeWibpT4DfyH3NIf2npj','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXFq','3Egy$LBd99weR14rW4bgZj','35QeWibpT4DfyH3NIf2no0','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXGF','3Egy$LBd99weR14rW4bg7s','35QeWibpT4DfyH3NIf2njx','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXIs','3Egy$LBd99weR14rW4bg7s','35QeWibpT4DfyH3NIf2nl2','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXJB','3Egy$LBd99weR14rW4bg7s','35QeWibpT4DfyH3NIf2nk$','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXKB','3Egy$LBd99weR14rW4bgw1','35QeWibpT4DfyH3NIf2nf$','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXL9','3Egy$LBd99weR14rW4bgmK','35QeWibpT4DfyH3NIf2nez','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXNY','3Egy$LBd99weR14rW4bgmK','35QeWibpT4DfyH3NIf2ngM','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXQ2','3NhaIUfh12PAdrGa$S3x3H','35QeWibpT4DfyH3NIf2nds','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXR$','3NhaIUfh12PAdrGa$S3xYT','35QeWibpT4DfyH3NIf2ncB','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXS8','3Egy$LBd99weR14rW4bg63','35QeWibpT4DfyH3NIf2nXy','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXTT','3Egy$LBd99weR14rW4bg63','35QeWibpT4DfyH3NIf2nWf','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXWM','3Egy$LBd99weR14rW4btmg','35QeWibpT4DfyH3NIf2nTY','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXX7','3NhaIUfh12PAdrGa$S3yjE','35QeWibpT4DfyH3NIf2nSp','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXYK','3NhaIUfh12PAdrGa$S3ymK','35QeWibpT4DfyH3NIf2nVW','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wX_c','3Egy$LBd99weR14rW4bgjv','35QeWibpT4DfyH3NIf2n3I','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXc0','3Egy$LBd99weR14rW4btmg','35QeWibpT4DfyH3NIf2nRq','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXgC','3NhaIUfh12PAdrGa$S3ycL','35QeWibpT4DfyH3NIf2nNu','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXhb','3NhaIUfh12PAdrGa$S3yh0','35QeWibpT4DfyH3NIf2nMH','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXi$','3NhaIUfh12PAdrGa$S3yIx','35QeWibpT4DfyH3NIf2nHB','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXjq','3NhaIUfh12PAdrGa$S3x2Y','35QeWibpT4DfyH3NIf2nG0','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXm9','3Egy$LBd99weR14rW4bfai','35QeWibpT4DfyH3NIf2nDz','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXnc','3Egy$LBd99weR14rW4bfai','35QeWibpT4DfyH3NIf2nCI','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXqs','3Egy$LBd99weR14rW4bfey','35QeWibpT4DfyH3NIf2n92','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXsp','3Egy$LBd99weR14rW4bfXX','35QeWibpT4DfyH3NIf2nB7','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXtm','3Egy$LBd99weR14rW4bfai','35QeWibpT4DfyH3NIf2nA4','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXuu','3Egy$LBd99weR14rW4bfOX','35QeWibpT4DfyH3NIf2n5C','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXvd','3Egy$LBd99weR14rW4bge1','35QeWibpT4DfyH3NIf2n4J','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXwu','3Egy$LBd99weR14rW4bge1','35QeWibpT4DfyH3NIf2n7C','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXx9','3Egy$LBd99weR14rW4bfOX','35QeWibpT4DfyH3NIf2n6z','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXyc','3NhaIUfh12PAdrGa$S3w3B','35QeWibpT4DfyH3NIf2n1I','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wXzz','3NhaIUfh12PAdrGa$S3w05','35QeWibpT4DfyH3NIf2n09','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wY4c','3NhaIUfh12PAdrGa$S3zuw','35QeWibpT4DfyH3NIf2ovI','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wY5x','3Egy$LBd99weR14rW4btp5','35QeWibpT4DfyH3NIf2ouF','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYGL','3Egy$LBd99weR14rW4bt2T','35QeWibpT4DfyH3NIf2ojX','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYGy','3Egy$LBd99weR14rW4btPv','35QeWibpT4DfyH3NIf2oj8','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYHR','3Egy$LBd99weR14rW4bt6T','35QeWibpT4DfyH3NIf2oil','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYI9','3Egy$LBd99weR14rW4beb8','35QeWibpT4DfyH3NIf2olz','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYIX','3Egy$LBd99weR14rW4btFU','35QeWibpT4DfyH3NIf2olL','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYMk','3Egy$LBd99weR14rW4btxe','35QeWibpT4DfyH3NIf2ohQ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYN3','3Egy$LBd99weR14rW4belq','35QeWibpT4DfyH3NIf2ogt','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYOQ','3Egy$LBd99weR14rW4beCt','35QeWibpT4DfyH3NIf2obk','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYQZ','3NhaIUfh12PAdrGa$S3zt9','35QeWibpT4DfyH3NIf2odN','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYS1','3Egy$LBd99weR14rW4begU','35QeWibpT4DfyH3NIf2oXr','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYSe','3Egy$LBd99weR14rW4bejm','35QeWibpT4DfyH3NIf2oXS','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wY_L','3NhaIUfh12PAdrGa$S3zuw','35QeWibpT4DfyH3NIf2o3X','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wY_k','3NhaIUfh12PAdrGa$S3zuw','35QeWibpT4DfyH3NIf2o3Q','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYb3','3Egy$LBd99weR14rW4br7V','1byTDaqS91rBnWJlv$n_q6','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYd0','3Egy$LBd99weR14rW4brES','1byTDaqS91rBnWJlv$n_s5','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYgJ','3Egy$LBd99weR14rW4bsUQ','35QeWibpT4DfyH3NIf2oNd','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYjo','3Egy$LBd99weR14rW4bmu5','1byTDaqS91rBnWJlv$n_yt','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYlr','1byTDaqS91rBnWJlv$n_yW','1byTDaqS91rBnWJlv$n__m','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYm3','3Egy$LBd99weR14rW4bsGX','35QeWibpT4DfyH3NIf2oDt','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYnq','3NhaIUfh12PAdrGa$S3yAc','35QeWibpT4DfyH3NIf2oC0','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYo1','3NhaIUfh12PAdrGa$S3y91','35QeWibpT4DfyH3NIf2oFr','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYs7','3Egy$LBd99weR14rW4bs0u','35QeWibpT4DfyH3NIf2oBp','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYuH','35QeWibpT4DfyH3NIf2o5n','35QeWibpT4DfyH3NIf2o5b','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wYwL','3NhaIUfh12PAdrGa$S3zuw','35QeWibpT4DfyH3NIf2o7X','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZ1a','3Egy$LBd99weR14rW4brn5','1byTDaqS91rBnWJlv$n$GX','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZ4p','3Egy$LBd99weR14rW4bs_8','1byTDaqS91rBnWJlv$n$Ls','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZ5e','3Egy$LBd99weR14rW4br0g','1byTDaqS91rBnWJlv$n$Kj','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZ7C','3Egy$LBd99weR14rW4bsiq','1byTDaqS91rBnWJlv$n$M9','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZ7f','3Egy$LBd99weR14rW4br0g','1byTDaqS91rBnWJlv$n$Mi','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZ80','3Egy$LBd99weR14rW4bmY_','1byTDaqS91rBnWJlv$n$P5','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZ9B','0bk1ZfURb7DB4FOIglu8Y$','1byTDaqS91rBnWJlv$n$OE','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZAy','3Egy$LBd99weR14rW4bn9P','1byTDaqS91rBnWJlv$n$Rv','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZBh','3Egy$LBd99weR14rW4bn9P','1byTDaqS91rBnWJlv$n$Qk','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZCP','3Egy$LBd99weR14rW4bmWa','1byTDaqS91rBnWJlv$n$TS','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZEu','3Egy$LBd99weR14rW4bmWa','1byTDaqS91rBnWJlv$n$Vz','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZFr','1byTDaqS91rBnWJlv$n$IO','1byTDaqS91rBnWJlv$n$Um','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZHJ','0bk1ZfURb7DB4FOIglu73X','1byTDaqS91rBnWJlv$n$0M','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZHw','1byTDaqS91rBnWJlv$n$0l','1byTDaqS91rBnWJlv$n$0$','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZKy','3Egy$LBd99weR14rW4bmWa','1byTDaqS91rBnWJlv$n$5v','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZMl','3Egy$LBd99weR14rW4bmWa','1byTDaqS91rBnWJlv$n$7g','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZOV','3Egy$LBd99weR14rW4brrb','1byTDaqS91rBnWJlv$n$9Q','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZSW','3LbNSBzHHBSuzhUUvuwBTv','1byTDaqS91rBnWJlv$n$Db','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZTV','3Egy$LBd99weR14rW4bru4','1byTDaqS91rBnWJlv$n$CQ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZV_','3Egy$LBd99weR14rW4bru4','1byTDaqS91rBnWJlv$n$Ex','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZ_k','3Egy$LBd99weR14rW4bshb','1byTDaqS91rBnWJlv$n$lh','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZaS','3Egy$LBd99weR14rW4bpNc','1byTDaqS91rBnWJlv$n$rP','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZb9','3Egy$LBd99weR14rW4bpNc','1byTDaqS91rBnWJlv$n$qC','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZcC','3Egy$LBd99weR14rW4bpNc','1byTDaqS91rBnWJlv$n$t9','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZdb','3Egy$LBd99weR14rW4bpQ7','1byTDaqS91rBnWJlv$n$sW','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZfk','3Egy$LBd99weR14rW4bqyj','1byTDaqS91rBnWJlv$n$uh','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZhL','3Egy$LBd99weR14rW4bq30','1byTDaqS91rBnWJlv$n$wG','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZl0','3Egy$LBd99weR14rW4bqt2','1byTDaqS91rBnWJlv$n$_5','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZnz','3Egy$LBd99weR14rW4bqpl','1byTDaqS91rBnWJlv$n$Wu','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZon','3Egy$LBd99weR14rW4bmEA','1byTDaqS91rBnWJlv$n$Zq','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZsp','3Egy$LBd99weR14rW4bq30','1byTDaqS91rBnWJlv$n$ds','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZtW','3Egy$LBd99weR14rW4bqpl','1byTDaqS91rBnWJlv$n$cb','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZu2','3Egy$LBd99weR14rW4brWy','1byTDaqS91rBnWJlv$n$f7','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZuZ','1byTDaqS91rBnWJlv$n$kI','1byTDaqS91rBnWJlv$n$fc','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZv5','3Egy$LBd99weR14rW4brzp','1byTDaqS91rBnWJlv$n$e0','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZx_','3Egy$LBd99weR14rW4bs_8','1byTDaqS91rBnWJlv$n$gx','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZyA','3Egy$LBd99weR14rW4bmWa','1byTDaqS91rBnWJlv$n$jF','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wZzz','3Egy$LBd99weR14rW4bmWa','1byTDaqS91rBnWJlv$n$iu','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wa1B','3LbNSBzHHBSuzhUUvuwAes','0otfaO0qPDAhynjJ6DmgMW','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wa3S','3LbNSBzHHBSuzhUUvuwAes','0otfaO0qPDAhynjJ6DmgKt','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wa5U','3LbNSBzHHBSuzhUUvuwAJL','0otfaO0qPDAhynjJ6DmgIr','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wa6Z','3LbNSBzHHBSuzhUUvuwAJL','0otfaO0qPDAhynjJ6DmgH8','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wa7O','3LbNSBzHHBSuzhUUvuwAes','0otfaO0qPDAhynjJ6DmgGp','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wa91','3LbNSBzHHBSuzhUUvuwAYU','0otfaO0qPDAhynjJ6DmgUg','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waAE','3LbNSBzHHBSuzhUUvuwAYU','0otfaO0qPDAhynjJ6DmgTb','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waBt','3LbNSBzHHBSuzhUUvuwAYU','0otfaO0qPDAhynjJ6DmgSS','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waD1','3LbNSBzHHBSuzhUUvuwAes','0otfaO0qPDAhynjJ6DmgQg','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waFE','3LbNSBzHHBSuzhUUvuwAYU','0otfaO0qPDAhynjJ6DmgOb','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waGS','3LbNSBzHHBSuzhUUvuwAbw','0otfaO0qPDAhynjJ6Dmg7t','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waH3','3LbNSBzHHBSuzhUUvuwAbw','0otfaO0qPDAhynjJ6Dmg6e','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waIu','3LbNSBzHHBSuzhUUvuwAbw','0otfaO0qPDAhynjJ6Dmg5J','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waJ$','3LbNSBzHHBSuzhUUvuwAbw','0otfaO0qPDAhynjJ6Dmg4K','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waKW','3LbNSBzHHBSuzhUUvuwAYU','0otfaO0qPDAhynjJ6Dmg3B','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waLB','3LbNSBzHHBSuzhUUvuwAbw','0otfaO0qPDAhynjJ6Dmg2W','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waMy','3LbNSBzHHBSuzhUUvuwAbw','0otfaO0qPDAhynjJ6Dmg1N','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waNL','3LbNSBzHHBSuzhUUvuwAbw','0otfaO0qPDAhynjJ6Dmg0_','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waO8','3LbNSBzHHBSuzhUUvuwARp','0otfaO0qPDAhynjJ6DmgFZ','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waP5','3LbNSBzHHBSuzhUUvuwARp','0otfaO0qPDAhynjJ6DmgEk','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waQ4','3LbNSBzHHBSuzhUUvuwARp','0otfaO0qPDAhynjJ6DmgDl','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waRL','3LbNSBzHHBSuzhUUvuwARp','0otfaO0qPDAhynjJ6DmgC_','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waSg','3LbNSBzHHBSuzhUUvuwAbw','0otfaO0qPDAhynjJ6DmgB1','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waUl','3LbNSBzHHBSuzhUUvuwAbw','0otfaO0qPDAhynjJ6Dmg94','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waVT','3LbNSBzHHBSuzhUUvuwAbw','0otfaO0qPDAhynjJ6Dmg8s','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waVi','3LbNSBzHHBSuzhUUvuwAbw','0otfaO0qPDAhynjJ6Dmg87','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wa_O','3LbNSBzHHBSuzhUUvuwAJL','0otfaO0qPDAhynjJ6Dmgfp','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wamx','3LbNSBzHHBSuzhUUvuwAJL','0otfaO0qPDAhynjJ6DmgdG','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wapu','3LbNSBzHHBSuzhUUvuwAJL','0otfaO0qPDAhynjJ6DmgaJ','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3watw','3LbNSBzHHBSuzhUUvuwAJL','0otfaO0qPDAhynjJ6DmgWH','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wavz','3LbNSBzHHBSuzhUUvuwAJL','0otfaO0qPDAhynjJ6DmgkM','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3waw0','3LbNSBzHHBSuzhUUvuwAJL','0otfaO0qPDAhynjJ6Dmgjh','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wayv','3LbNSBzHHBSuzhUUvuwAJL','0otfaO0qPDAhynjJ6DmghI','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wbbB','3LbNSBzHHBSuzhUUvuwBiP','2g$QZpOGbBUxSNx_ZgxJ$f','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wbcs','3LbNSBzHHBSuzhUUvuwBiP','2g$QZpOGbBUxSNx_ZgxJyK','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wbdX','3LbNSBzHHBSuzhUUvuwBiP','2g$QZpOGbBUxSNx_ZgxJz3','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wbeF','3LbNSBzHHBSuzhUUvuwBG4','2g$QZpOGbBUxSNx_ZgxJoj','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wbiH','3LbNSBzHHBSuzhUUvuwBYQ','2g$QZpOGbBUxSNx_ZgxJsp','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wbjO','3LbNSBzHHBSuzhUUvuwBWM','2g$QZpOGbBUxSNx_ZgxJtw','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wbk1','3LbNSBzHHBSuzhUUvuwBWM','2g$QZpOGbBUxSNx_ZgxJqZ','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wblq','3LbNSBzHHBSuzhUUvuwBWM','2g$QZpOGbBUxSNx_ZgxJrM','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wc1l','3LbNSBzHHBSuzhUUvuwBG4','0mxk1RW8H5mvX1dNnpRqwu','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wc7f','3LbNSBzHHBSuzhUUvuwBG4','0mxk1RW8H5mvX1dNnpRqy_','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcAJ','3LbNSBzHHBSuzhUUvuwBdQ','0mxk1RW8H5mvX1dNnpRqn4','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcCs','3LbNSBzHHBSuzhUUvuwB8Q','0mxk1RW8H5mvX1dNnpRqtX','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcDb','3LbNSBzHHBSuzhUUvuwBCx','0mxk1RW8H5mvX1dNnpRqso','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcIx','3LbNSBzHHBSuzhUUvuwBA0','2g$QZpOGbBUxSNx_ZgxG8P','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcMx','3LbNSBzHHBSuzhUUvuwB0x','2g$QZpOGbBUxSNx_ZgxGCP','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcOd','3LbNSBzHHBSuzhUUvuwBEp','2g$QZpOGbBUxSNx_ZgxG25','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcRO','3LbNSBzHHBSuzhUUvuwBiP','2g$QZpOGbBUxSNx_ZgxG1w','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcTM','3LbNSBzHHBSuzhUUvuwBEp','2g$QZpOGbBUxSNx_ZgxG7q','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcZN','3NhaIUfh12PAdrGa$S3ytQ','35QeWibpT4DfyH3NIf2sUZ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcjZ','3Egy$LBd99weR14rW4betD','35QeWibpT4DfyH3NIf2sGN','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcky','3Egy$LBd99weR14rW4beCt','35QeWibpT4DfyH3NIf2sJ8','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wcl5','3NhaIUfh12PAdrGa$S3xcZ','35QeWibpT4DfyH3NIf2sIn','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wi0m','3Egy$LBd99weR14rW4bmzE','1byTDaqS91rBnWJlv$nmHr','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wi2M','3Egy$LBd99weR14rW4bmzE','1byTDaqS91rBnWJlv$nmJJ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wi3P','3Egy$LBd99weR14rW4bmzE','1byTDaqS91rBnWJlv$nmIS','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wi49','0bk1ZfURb7DB4FOIglu8Y$','1byTDaqS91rBnWJlv$nmLC','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wi5G','0bk1ZfURb7DB4FOIglu8Y$','1byTDaqS91rBnWJlv$nmKL','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wi7$','3Egy$LBd99weR14rW4bmzE','1byTDaqS91rBnWJlv$nmMw','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiBc','3Egy$LBd99weR14rW4bq30','1byTDaqS91rBnWJlv$nmQZ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiC8','3Egy$LBd99weR14rW4bmzE','1byTDaqS91rBnWJlv$nmTD','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiDv','3Egy$LBd99weR14rW4bmq4','1byTDaqS91rBnWJlv$nmSy','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiG5','3Egy$LBd99weR14rW4bppS','1byTDaqS91rBnWJlv$nm10','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiKj','3Egy$LBd99weR14rW4bq30','1byTDaqS91rBnWJlv$nm5e','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiMB','1byTDaqS91rBnWJlv$nm7d','1byTDaqS91rBnWJlv$nm7E','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiNm','3Egy$LBd99weR14rW4bppS','1byTDaqS91rBnWJlv$nm6r','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiOA','3Egy$LBd99weR14rW4bpVj','1byTDaqS91rBnWJlv$nm9F','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiOl','3Egy$LBd99weR14rW4bpVj','1byTDaqS91rBnWJlv$nm9g','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiR5','3Egy$LBd99weR14rW4bpR0','1byTDaqS91rBnWJlv$nmA0','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiRe','3Egy$LBd99weR14rW4bqfO','1byTDaqS91rBnWJlv$nmAj','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiSE','1byTDaqS91rBnWJlv$nm2B','1byTDaqS91rBnWJlv$nmDB','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiTQ','3Egy$LBd99weR14rW4bpqV','1byTDaqS91rBnWJlv$nmCV','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiTb','3Egy$LBd99weR14rW4bptd','1byTDaqS91rBnWJlv$nmCW','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiW9','3LbNSBzHHBSuzhUUvuwFzQ','1byTDaqS91rBnWJlv$nmnC','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiY$','3LbNSBzHHBSuzhUUvuwFBY','1byTDaqS91rBnWJlv$nmpw','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiZE','3LbNSBzHHBSuzhUUvuwFOf','1byTDaqS91rBnWJlv$nmoB','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wi_u','0bk1ZfURb7DB4FOIglu8bl','1byTDaqS91rBnWJlv$nmlz','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wias','3LbNSBzHHBSuzhUUvuwFzQ','1byTDaqS91rBnWJlv$nmrp','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wid2','3LbNSBzHHBSuzhUUvuwFzQ','1byTDaqS91rBnWJlv$nms7','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3widl','3LbNSBzHHBSuzhUUvuwFzQ','1byTDaqS91rBnWJlv$nmsg','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wifu','3LbNSBzHHBSuzhUUvuwDxk','1byTDaqS91rBnWJlv$nmuz','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wigp','3LbNSBzHHBSuzhUUvuwDxk','1byTDaqS91rBnWJlv$nmxs','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiiB','3LbNSBzHHBSuzhUUvuwFOf','1byTDaqS91rBnWJlv$nmzE','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wijq','3LbNSBzHHBSuzhUUvuwFOf','1byTDaqS91rBnWJlv$nmyn','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wikj','3LbNSBzHHBSuzhUUvuwFDy','1byTDaqS91rBnWJlv$nm$e','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wimh','3LbNSBzHHBSuzhUUvuwDrR','1byTDaqS91rBnWJlv$nmXk','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wink','3LbNSBzHHBSuzhUUvuwDo1','1byTDaqS91rBnWJlv$nmWh','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wioU','3LbNSBzHHBSuzhUUvuwEXt','1byTDaqS91rBnWJlv$nmZR','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wisM','3LbNSBzHHBSuzhUUvuwDh_','1byTDaqS91rBnWJlv$nmdJ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wivG','3Egy$LBd99weR14rW4bmGX','1byTDaqS91rBnWJlv$nmeL','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wivl','3Egy$LBd99weR14rW4bm23','1byTDaqS91rBnWJlv$nmeg','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wiyD','3LbNSBzHHBSuzhUUvuwEcT','1byTDaqS91rBnWJlv$nmj8','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wj$_','3LbNSBzHHBSuzhUUvuwCwj','1byTDaqS91rBnWJlv$nnkx','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wj0$','3Egy$LBd99weR14rW4bnPB','1byTDaqS91rBnWJlv$nnHw','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wj2S','3Egy$LBd99weR14rW4bnPB','1byTDaqS91rBnWJlv$nnJP','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wj3t','3Egy$LBd99weR14rW4bofD','1byTDaqS91rBnWJlv$nnIo','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wj5g','3LbNSBzHHBSuzhUUvuwFhT','1byTDaqS91rBnWJlv$nnKl','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wj6z','3LbNSBzHHBSuzhUUvuwFhT','1byTDaqS91rBnWJlv$nnNu','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wj7E','3LbNSBzHHBSuzhUUvuwCk3','1byTDaqS91rBnWJlv$nnMB','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wj7g','3LbNSBzHHBSuzhUUvuwFhT','1byTDaqS91rBnWJlv$nnMl','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wj8z','3Egy$LBd99weR14rW4boFN','1byTDaqS91rBnWJlv$nnPu','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wj9Y','3Egy$LBd99weR14rW4boFN','1byTDaqS91rBnWJlv$nnOd','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjAz','3Egy$LBd99weR14rW4bow4','1byTDaqS91rBnWJlv$nnRu','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjBW','3Egy$LBd99weR14rW4bow4','1byTDaqS91rBnWJlv$nnQb','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjCo','3Egy$LBd99weR14rW4bodv','1byTDaqS91rBnWJlv$nnTt','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjDF','3Egy$LBd99weR14rW4bodv','1byTDaqS91rBnWJlv$nnSA','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjFw','3Egy$LBd99weR14rW4bow4','1byTDaqS91rBnWJlv$nnU$','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjGU','3Egy$LBd99weR14rW4bnPB','1byTDaqS91rBnWJlv$nn1R','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjHt','3Egy$LBd99weR14rW4boIX','1byTDaqS91rBnWJlv$nn0o','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjIY','3LbNSBzHHBSuzhUUvuwCO7','1byTDaqS91rBnWJlv$nn3d','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjK1','3Egy$LBd99weR14rW4bo02','1byTDaqS91rBnWJlv$nn54','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjLu','3Egy$LBd99weR14rW4bpeQ','1byTDaqS91rBnWJlv$nn4z','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjM7','3Egy$LBd99weR14rW4boGz','1byTDaqS91rBnWJlv$nn72','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjNw','3Egy$LBd99weR14rW4boIX','1byTDaqS91rBnWJlv$nn6$','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjOq','3LbNSBzHHBSuzhUUvuwC91','1byTDaqS91rBnWJlv$nn9n','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjP7','3LbNSBzHHBSuzhUUvuwEej','1byTDaqS91rBnWJlv$nn82','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjT6','1byTDaqS91rBnWJlv$nnCv','1byTDaqS91rBnWJlv$nnC3','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjVx','3LbNSBzHHBSuzhUUvuwC91','1byTDaqS91rBnWJlv$nnE_','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wje7','3LbNSBzHHBSuzhUUvuwALs','1byTDaqS91rBnWJlv$nnv2','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjfD','3LbNSBzHHBSuzhUUvuwALs','1byTDaqS91rBnWJlv$nnu8','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjgA','3LbNSBzHHBSuzhUUvuwA3e','1byTDaqS91rBnWJlv$nnxF','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjlm','3LbNSBzHHBSuzhUUvuwALs','1byTDaqS91rBnWJlv$nn_r','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjn4','3LbNSBzHHBSuzhUUvuwDK4','1byTDaqS91rBnWJlv$nnW1','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjsd','3LbNSBzHHBSuzhUUvuwA4P','1byTDaqS91rBnWJlv$nndY','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjtW','3LbNSBzHHBSuzhUUvuwB1J','1byTDaqS91rBnWJlv$nncb','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjuP','3LbNSBzHHBSuzhUUvuwCoN','1byTDaqS91rBnWJlv$nnfS','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjwE','3LbNSBzHHBSuzhUUvuwCp6','1byTDaqS91rBnWJlv$nnhB','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjx3','3LbNSBzHHBSuzhUUvuwCzq','1byTDaqS91rBnWJlv$nng6','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wjyx','3LbNSBzHHBSuzhUUvuwCwj','1byTDaqS91rBnWJlv$nnj_','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3wkGk','3NhaIUfh12PAdrGa$S3yIx',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x$6N','3qpE7fVkr8dRZ2wfCc6tU4','3qpE7fVkr8dRZ2wfCc6tWA','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x$BH','3qpE7fVkr8dRZ2wfCc6tU4','3qpE7fVkr8dRZ2wfCc6tjC','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x$Gq','3qpE7fVkr8dRZ2wfCc6tnB','3qpE7fVkr8dRZ2wfCc6tsf','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x$LC','3qpE7fVkr8dRZ2wfCc6tpI','3qpE7fVkr8dRZ2wfCc6tpH','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x$ST','3qpE7fVkr8dRZ2wfCc6tqA','3qpE7fVkr8dRZ2wfCc6tw0','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x$Ug','3qpE7fVkr8dRZ2wfCc6tqA','3qpE7fVkr8dRZ2wfCc6tut','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x$pC','3LbNSBzHHBSuzhUUvuwARp','2H9Xpd9Nf1Uu7_jFnBZWSx','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x02d','2$JMvrgrHFRuiT5gJ_sd8v',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x067','2$JMvrgrHFRuiT5gJ_sd8v',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x2G$','3LbNSBzHHBSuzhUUvuwDUC','1qc5HjZvrCsga38tqxQ3VC','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x2dE','3LbNSBzHHBSuzhUUvuwFhT','3pms57Ad5AVAb74jf4yKZb','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x6f3','2j55VthSj3Lu0J6fyrpGR8',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x6gC','2j55VthSj3Lu0J6fyrpG5t',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x6qY','2j55VthSj3Lu0J6fyrpG5t',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x6qt','2j55VthSj3Lu0J6fyrpG5t',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x70I','2j55VthSj3Lu0J6fyrpG09',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3x718','2j55VthSj3Lu0J6fyrpHlW',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xCaW','3Egy$LBd99weR14rW4bmWa',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xDAz','0tIhQ6hmz02e5gznEed4Ci','0tIhQ6hmz02e5gznEed4FD','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xEwv','3Egy$LBd99weR14rW4bmEA','0tIhQ6hmz02e5gznEed7$9','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xHbS','2$JMvrgrHFRuiT5gJ_sd8v',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xJGw','2j55VthSj3Lu0J6fyrpMqO',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xRXF','3LbNSBzHHBSuzhUUvuwARp','0otfaO0qPDAhynjJ6DnLsa','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xRYV','3LbNSBzHHBSuzhUUvuwAOJ','0otfaO0qPDAhynjJ6DnLrq','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xRZS','3LbNSBzHHBSuzhUUvuwAOJ','0otfaO0qPDAhynjJ6DnLqt','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xUG9','0bpfxAz3XBrAx$RjFuHwuL',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xUwu','3LbNSBzHHBSuzhUUvuwEd0',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xeeK','3Egy$LBd99weR14rW4bnA9','1eHJakbVPEdf9cGdMXVBAY','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xr7S','3NhaIUfh12PAdrGa$S3xok',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xr9q','3Egy$LBd99weR14rW4bgxC',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xrFu','3NhaIUfh12PAdrGa$S3xpR',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xrK6','3NhaIUfh12PAdrGa$S3xBP',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xr_C','3NhaIUfh12PAdrGa$S3za5',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xrur','3NhaIUfh12PAdrGa$S3zU9',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xrxH','3Egy$LBd99weR14rW4beVZ',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xryv','197mqEVor8ZRDjVbXCppnN',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xs0Q','3Egy$LBd99weR14rW4bnDZ',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xs5S','3Egy$LBd99weR14rW4bqch',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xs7h','3Egy$LBd99weR14rW4bpR0',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xs8i','1byTDaqS91rBnWJlv$n$IO',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xsAY','0bk1ZfURb7DB4FOIglu8re',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xsFW','3Egy$LBd99weR14rW4bnCE',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xsWc','3LbNSBzHHBSuzhUUvuwCHk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xsbF','1qc5HjZvrCsga38tqxQ3nV',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xsco','3LbNSBzHHBSuzhUUvuwFOf',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xsfL','3LbNSBzHHBSuzhUUvuwBEp',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xsja','3Egy$LBd99weR14rW4bofD',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xssd','3Egy$LBd99weR14rW4boIX',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xswp','3Egy$LBd99weR14rW4bpxF',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xtDO','3LbNSBzHHBSuzhUUvuwA3e',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xuNM','0ClPCUC7jCQRnj1dhupHkw','0ClPCUC7jCQRnj1dhupHk0','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xv2T','0ztdC3L1HAzhbhMHypqcD5','0ztdC3L1HAzhbhMHypqcDa','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3eM8WbY_59RR5TDWs3xvjG','3LbNSBzHHBSuzhUUvuwFMn','0ztdC3L1HAzhbhMHypqcYf','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3hl9dv1hX1pRQMr_S$$Zwr','3bkZ8t9ef5YvmFg77LM9TC',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3lmrkmjnnA7OcfIKaqMUt1','0tIhQ6hmz02e5gznEed55U',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3nbfB9sknB8PmBGCNyK2UM','2d8HbdSu9Fr9Na0iagzMb4','35QeWibpT4DfyH3NIf2nIt','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3pxIQQKDHF3BV$rFwbkvzW','2DTT9YtR97ouE$uc7qP6CI',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3tytUKJM9DcfNR6yu44Isu','2DTT9YtR97ouE$uc7qP6xQ',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3uuedwc5z3Z8YFh$kxCEoJ','2DTT9YtR97ouE$uc7qP6N3',NULL,'IfcFurnishingElement',NULL,'ifc:recovered');
-- §PALETTE-TYPES BEGIN
-- Clinic_ARC.db — the source model's TYPES (bim-ootb prompts/SPEC_DESIGNER_PARITY.md §5a). Generated by modeller/tools/gen_type_patch.js — regenerate, do not hand-edit.
-- Source: Clinic_Architectural_IFC2x3.ifc   Generated: 2026-12-12   length unit -> m: 1
-- Read by IfcExtractCore.readTypes (the browser open's own reader): 481 types, 2556 occurrences with a type or a layer set held by this resident (0 typed objects of the file it does not hold),
-- 9 layer sets / 23 layers. element_type.type_guid -> element_type_def.type_guid. rel_material_layer_set is NOT added (arc_editable.js §LAYER-GATE).
-- Idempotent: CREATE TABLE IF NOT EXISTS, ALTER TABLE ADD COLUMN (the loader tolerates the duplicate column), INSERT OR IGNORE on every primary key.
CREATE TABLE IF NOT EXISTS element_type (guid TEXT PRIMARY KEY, type_name TEXT, source TEXT, type_guid TEXT, layer_set_name TEXT);
ALTER TABLE element_type ADD COLUMN type_guid TEXT;
ALTER TABLE element_type ADD COLUMN layer_set_name TEXT;
CREATE TABLE IF NOT EXISTS element_type_def (type_guid TEXT PRIMARY KEY, type_class TEXT, occurrence_class TEXT, name TEXT, predefined_type TEXT, layer_set_name TEXT, source TEXT);
CREATE TABLE IF NOT EXISTS material_layers (layer_set_name TEXT NOT NULL, sequence INTEGER NOT NULL, material_name TEXT, thickness_m REAL, is_ventilated INTEGER DEFAULT 0, PRIMARY KEY (layer_set_name, sequence));
INSERT OR IGNORE INTO element_type_def (type_guid,type_class,occurrence_class,name,predefined_type,layer_set_name,source) VALUES
('0$T_kKFfj6eQu9LjJc1LBO','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LBP','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LBV','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LBX','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LBY','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LV8','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LVB','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LVC','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LVE','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LVG','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LVH','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LVI','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0$T_kKFfj6eQu9LjJc1LVJ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('00oIB50mr4w9_Ibp_iDTnS','IfcDoorStyle','IfcDoor','1830 x 2134mm Exterior',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0AKVVfLXL0kRiDX$FHdNm3','IfcDoorStyle','IfcDoor','1730 x 2134mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0I1TlZ_mzE9OUG81Lrs1KP','IfcDoorStyle','IfcDoor','0865 x 1500mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0I4Vg_YW10tByRYNeiuqWQ','IfcElectricApplianceType','IfcFlowTerminal','2000 lbs','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('0K2utcVG1DmvM4xg4A0ZqT','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0RAG8TuWbA9vD2ylPyw$DF','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0WVawUZqDAexxcyFb43QR_','IfcDoorStyle','IfcDoor','0915 x 2134mm Rated',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0WzDe8I016ghXH$pk$a$Xq','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0XzzF06f1DFxwXeJdUwm5j','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0a$4i4OMXCg8_Q9lLoRGv8','IfcDoorStyle','IfcDoor','0915 x 2134mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHuTH','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHuTS','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHuTV','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHv4X','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHv4Y','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHv4Z','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHv4e','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHv4h','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHv4k','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHv4l','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvA_','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvAo','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvAp','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvAq','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvAt','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvAw','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvAy','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvAz','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvWO','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvWP','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvWQ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvWR','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvo6','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvoP','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvyG','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvyI','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvyJ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvyK','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvyL','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvyN','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvyU','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHvyV','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHwz$','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHwz_','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHwzm','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHwzn','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHwzp','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0bpfxAz3XBrAx$RjFuHwzy','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0f0zsOWFfFmvunNfZgYoSu','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0nidKzqU93UvYAvQkDBjEC','IfcDoorStyle','IfcDoor','1830 x 2134mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0ojbh0NfD6EB92SXIw49KL','IfcDoorStyle','IfcDoor','1.220 x 2134mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnL0x','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnL6i','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnL72','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnL77','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnL7D','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnLQ1','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnLQ3','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnLQ6','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnLQ8','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnLQD','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnLR_','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnLUj','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnLUl','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0otfaO0qPDAhynjJ6DnLUt','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0prILJqfXFPxXX46DQGV6n','IfcDoorStyle','IfcDoor','0915 x 2134mm Exterior',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0r5hdZqg160vKYVB8J45_E','IfcWindowStyle','IfcWindow','1735 x 1000mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed4VK','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed4VL','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed4VM','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed4VN','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed4mH','IfcFurnitureType','IfcFurnishingElement','610mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5SW','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5T1','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5T4','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5T5','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5T6','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5T9','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5TA','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5TB','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5TD','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5Tf','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5WB','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed5m$','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed76w','IfcSanitaryTerminalType','IfcFlowTerminal','305 x 215 x 813mm','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('0tIhQ6hmz02e5gznEed7Ad','IfcSanitaryTerminalType','IfcFlowTerminal','305 x 215 x 813mm','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('0teSNAI3z8MBfmJCNM2$C1','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0wVQHnm0X3VAMJpmE2$CXh','IfcDoorStyle','IfcDoor','M_Curtain Wall Dbl Glass',NULL,NULL,'ifc:IfcRelDefinesByType'),
('15GvxaFFP5KQVS8XmchyRK','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('197mqEVor8ZRDjVbXCpoHh','IfcSanitaryTerminalType','IfcFlowTerminal','Mirror 600mm x 900mm','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('197mqEVor8ZRDjVbXCpoI8','IfcSanitaryTerminalType','IfcFlowTerminal','Mirror 600mm x 900mm','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('197mqEVor8ZRDjVbXCpoNP','IfcSanitaryTerminalType','IfcFlowTerminal','Mirror 600mm x 900mm','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('197mqEVor8ZRDjVbXCppeu','IfcSanitaryTerminalType','IfcFlowTerminal','Mirror 600mm x 900mm','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('197mqEVor8ZRDjVbXCpqwt','IfcSanitaryTerminalType','IfcFlowTerminal','17" Depth x 18 1/2" Width','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('197mqEVor8ZRDjVbXCpqxc','IfcSanitaryTerminalType','IfcFlowTerminal','17" Depth x 18 1/2" Width','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('1DK25N9_HAXeOalNKVejj2','IfcSanitaryTerminalType','IfcFlowTerminal','Semi-Recessed','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgaX_','IfcPlateType','IfcPlate','Chain Link Fence Panel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgaXz','IfcMemberType','IfcMember','19mm Radius','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgag9','IfcMemberType','IfcMember','19mm Radius','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgagF','IfcMemberType','IfcMember','19mm Radius','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgai$','IfcMemberType','IfcMember','19mm Radius','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgaiW','IfcMemberType','IfcMember','19mm Radius','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgai_','IfcPlateType','IfcPlate','Chain Link Fence Panel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgaiw','IfcMemberType','IfcMember','19mm Radius','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgaix','IfcPlateType','IfcPlate','Chain Link Fence Panel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgaiz','IfcPlateType','IfcPlate','Chain Link Fence Panel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgaje','IfcMemberType','IfcMember','19mm Radius','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgajr','IfcMemberType','IfcMember','19mm Radius','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgakc','IfcMemberType','IfcMember','19mm Radius','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgakd','IfcMemberType','IfcMember','19mm Radius','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1I_Rp6d3j27fE7zFUMgake','IfcMemberType','IfcMember','19mm Radius','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1JoDLZoyf4C9zKCATbgzHb','IfcDoorStyle','IfcDoor','M_Curtain Wall Dbl Chain Link',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1Pnk50Ffn8zgFeYkRgXkhJ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1QpVmxikTDyhytLu6h8$fG','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1QpVmxikTDyhytLu6h8$fH','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1QpVmxikTDyhytLu6h8$fI','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1QpVmxikTDyhytLu6h8$fU','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1QpVmxikTDyhytLu6h8$fV','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1QpVmxikTDyhytLu6h8$i2','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1QpVmxikTDyhytLu6h8$k3','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1QpVmxikTDyhytLu6h8$k4','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1QpVmxikTDyhytLu6h8$n1','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1RoGjeBNX3Ch$v68kFgvbC','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1SQLbC3mvDSRTwJTq$y10s','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1SQLbC3mvDSRTwJTq$y12R','IfcFurnitureType','IfcFurnishingElement','1360mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1SQLbC3mvDSRTwJTq$y13L','IfcFurnitureType','IfcFurnishingElement','900mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1SQLbC3mvDSRTwJTq$y14F','IfcFurnitureType','IfcFurnishingElement','1200mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1SQLbC3mvDSRTwJTq$y14T','IfcFurnitureType','IfcFurnishingElement','1100mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1SQLbC3mvDSRTwJTq$y14f','IfcFurnitureType','IfcFurnishingElement','1270mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1SQLbC3mvDSRTwJTq$y17Z','IfcFurnitureType','IfcFurnishingElement','1030mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1WxvZRhNH0OPt6rkEt3Qb9','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1WxvZRhNH0OPt6rkEt3QdO','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1WxvZRhNH0OPt6rkEt3QpT','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1WxvZRhNH0OPt6rkEt3QqC','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1WxvZRhNH0OPt6rkEt3QwO','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1dcJtaM6r2gx7hk_oNOTcf','IfcDoorStyle','IfcDoor','1.220 x 2134mm Exterior',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1m_wUGDmD2IfP0bN7gTITv','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1wLdwMWef9Hww2kdw7k8Qz','IfcDoorStyle','IfcDoor','0915 x 2134mm Rated',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1yNqZx3SnC$9Xy_XttBBM3','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1zIOBm1v98Vws$Ery53PRT','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2$FBrUmUz2c9e1OcADYm9q','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$FBrUmUz2c9e1OcADYmE0','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$FBrUmUz2c9e1OcADYmE1','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$FBrUmUz2c9e1OcADYmE8','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$FBrUmUz2c9e1OcADYmE9','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$FBrUmUz2c9e1OcADYmEA','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$FBrUmUz2c9e1OcADYmEB','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$FBrUmUz2c9e1OcADYmEF','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$FBrUmUz2c9e1OcADYmEN','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd$G','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd$J','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd08','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0E','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0W','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0X','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0Y','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0Z','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0a','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0b','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0c','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0d','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0t','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0u','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd0v','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd30','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd31','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd33','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd38','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd39','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3B','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3E','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3F','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3G','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3H','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3P','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3U','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3V','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3n','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3o','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3q','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2$JMvrgrHFRuiT5gJ_sd3t','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('22aMihdMXDuAdLwdUbgArg','IfcDoorStyle','IfcDoor','0915 x 2134mm Rated',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP64v','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP673','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP67f','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP6BE','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP6Cx','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType');
INSERT OR IGNORE INTO element_type_def (type_guid,type_class,occurrence_class,name,predefined_type,layer_set_name,source) VALUES
('2DTT9YtR97ouE$uc7qP6MW','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP6TF','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP6Wo','IfcFurnitureType','IfcFurnishingElement','600mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP6Zg','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP6_F','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP6f7','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP6gK','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP6uX','IfcFurnitureType','IfcFurnishingElement','1200mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2DTT9YtR97ouE$uc7qP6uY','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2FGndQyQH9xPemAXjm2f$Z','IfcDoorStyle','IfcDoor','M_Curtain Wall Sgl Glass',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2L2QwMVWbFL9Q96OMaMs_L','IfcDoorStyle','IfcDoor','0915 x 2134mm Exterior',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8Ge','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8Gf','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8Gg','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8Gh','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8x3','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xG','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xH','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xI','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xJ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xK','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xL','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xM','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xN','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xO','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xP','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xQ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xR','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xS','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xT','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xU','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xV','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xa','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xb','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xe','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xf','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xg','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xh','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xi','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xj','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xk','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2cDwFtdqL6M96IeSv7p8xl','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNEZ','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNXa','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNXb','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNXe','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNXf','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNXg','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNXh','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNY$','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNY_','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNYu','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNYv','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNYw','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2d8HbdSu9Fr9Na0iagzNYx','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2g$QZpOGbBUxSNx_ZgxJ4$','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2g$QZpOGbBUxSNx_ZgxJ4F','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2g$QZpOGbBUxSNx_ZgxJ4N','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2g$QZpOGbBUxSNx_ZgxJ4W','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2g$QZpOGbBUxSNx_ZgxJ4a','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2g$QZpOGbBUxSNx_ZgxJ4b','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2g$QZpOGbBUxSNx_ZgxJ4k','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2g$QZpOGbBUxSNx_ZgxJ4l','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2g$QZpOGbBUxSNx_ZgxJ4r','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2g$QZpOGbBUxSNx_ZgxJ4w','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2g$QZpOGbBUxSNx_ZgxJ7p','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGAi','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGAj','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGAm','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGAn','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGAo','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGAp','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGK4','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGK5','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGK6','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGK7','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGK8','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGK9','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKA','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKB','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKC','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKD','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKE','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKF','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKI','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKJ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKW','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKX','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKY','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKZ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKa','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKb','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKc','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGKd','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGLS','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGN8','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGNA','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGNB','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGO$','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGO0','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGO1','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGO2','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGO3','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGO5','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGO6','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGO7','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGO8','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGO9','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOA','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOB','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOC','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOD','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOE','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOF','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOG','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOH','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOI','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOJ','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOK','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOL','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOM','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGON','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOO','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOP','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOQ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOR','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOS','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOT','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOU','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOV','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGO_','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOe','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOi','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOj','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOl','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOn','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOo','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOp','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOq','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOs','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOt','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOu','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOv','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOw','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOy','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGOz','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGR$','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGR0','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGR1','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGR2','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGR3','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGR4','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGR5','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGR6','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGR7','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGR9','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRA','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRB','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRW','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRX','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRY','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRZ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGR_','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRa','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRb','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRc','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRd','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRe','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRf','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRg','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRh','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRi','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRj','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRk','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRl','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRm','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRn','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRo','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRp','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRq','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRr','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRs','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRt','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRu','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRv','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRw','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRx','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRy','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpGRz','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpHiK','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpHiL','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpHiM','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpHiN','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpHiO','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpHiQ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpHiR','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpHiT','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpHiV','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpML0','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpML3','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType');
INSERT OR IGNORE INTO element_type_def (type_guid,type_class,occurrence_class,name,predefined_type,layer_set_name,source) VALUES
('2j55VthSj3Lu0J6fyrpMLy','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMW0','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMW1','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMW2','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMW4','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMW5','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMW6','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMW7','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMW9','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMWA','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMWB','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMXG','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMXH','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMXK','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMXL','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMXM','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMXN','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMXO','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMXP','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMXQ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMXR','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMZm','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMZn','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMZo','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMZp','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMZq','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMZr','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMZs','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMZt','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMZw','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpMZx','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNmW','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNmX','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNmY','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNmZ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNma','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNmb','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNmc','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNmd','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNmf','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNmg','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNmh','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNnO','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNnP','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNnQ','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNnR','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNnS','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNnT','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNnU','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2j55VthSj3Lu0J6fyrpNnV','IfcPlateType','IfcPlate','Glazed','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2lYlP8zPf5M9G039Y0MCPV','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2n2QC9B_jDjQWj6YglUpz7','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2npc3NmjfD5ww0inxb$IG0','IfcFurnitureType','IfcFurnishingElement','1170mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2o6VAd5qX5_QJyXZCDXEr2','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('31yFFLsLX6DRe2b2vEcKMJ','IfcFurnitureType','IfcFurnishingElement','600mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('31yFFLsLX6DRe2b2vEcKPl','IfcFurnitureType','IfcFurnishingElement','900mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('31yFFLsLX6DRe2b2vEcKPn','IfcFurnitureType','IfcFurnishingElement','760mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('32P7ymuk1AoAxSJinuUtzt','IfcDoorStyle','IfcDoor','0915 x 2134mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3Ftw9Fm$X4cRgPiOBJfyYG','IfcSanitaryTerminalType','IfcFlowTerminal','8370-001420','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('3Ftw9Fm$X4cRgPiOBJfyYI','IfcSanitaryTerminalType','IfcFlowTerminal','8370-001300','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('3Ftw9Fm$X4cRgPiOBJfybS','IfcSanitaryTerminalType','IfcFlowTerminal','8370-001300','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('3Ftw9Fm$X4cRgPiOBJfydk','IfcSanitaryTerminalType','IfcFlowTerminal','8370-001420','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('3MOOG5txfDyunpNn2Iq93I','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3MOOG5txfDyunpNn2Iq93J','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3MOOG5txfDyunpNn2Iq96I','IfcMemberType','IfcMember','50 x 150mm','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3QZM8asyXBR9VRzB6nM4Ev','IfcDoorStyle','IfcDoor','0865 x 1500mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3TCyv$z$z1yQmMOng487rf','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3XawQkNATA8fkoffP$HL_X','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3bkZ8t9ef5YvmFg77LMK6c','IfcFurnitureType','IfcFurnishingElement','1000mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3bkZ8t9ef5YvmFg77LMM$I','IfcFurnitureType','IfcFurnishingElement','915mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3bkZ8t9ef5YvmFg77LMMCW','IfcFurnitureType','IfcFurnishingElement','610mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3by$bSHbH6$x3yk82f0IVj','IfcFurnitureType','IfcFurnishingElement','762mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3by$bSHbH6$x3yk82f0IYO','IfcFurnitureType','IfcFurnishingElement','.7112mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3by$bSHbH6$x3yk82f0JK4','IfcFurnitureType','IfcFurnishingElement','1170mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3mMjFUoIr8DhZIjCYJlkEH','IfcDoorStyle','IfcDoor','1000 x 2134mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3n49qtu0HEhw_XNrkPYY7X','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3nx99xFbX6jQIDUujlb64x','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3sR_Qadl53jQTDmh2uYlfD','IfcDoorStyle','IfcDoor','M_Curtain Wall Sgl Glass',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3u7vgd6jz9GPxqYsAm2u42','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3u7vgd6jz9GPxqYsAm2xMY','IfcFurnitureType','IfcFurnishingElement','600mm',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3wVy4BBEr0eQZ$t936GaLe','IfcFurnitureType','IfcFurnishingElement','600mm Depth',NULL,NULL,'ifc:IfcRelDefinesByType');
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('0$T_kKFfj6eQu9LjJc1Knz',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0$T_kKFfj6eQu9LjJc1L4V',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0$T_kKFfj6eQu9LjJc1L7L',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0$T_kKFfj6eQu9LjJc1L7M',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0$T_kKFfj6eQu9LjJc1L7P','Glazed','type','0$T_kKFfj6eQu9LjJc1LVG',NULL),
('0$T_kKFfj6eQu9LjJc1L7R','Glazed','type','0$T_kKFfj6eQu9LjJc1LVE',NULL),
('0$T_kKFfj6eQu9LjJc1L7S','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LVB',NULL),
('0$T_kKFfj6eQu9LjJc1L7V','Glazed','type','0$T_kKFfj6eQu9LjJc1LVE',NULL),
('0$T_kKFfj6eQu9LjJc1L7W','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LVI',NULL),
('0$T_kKFfj6eQu9LjJc1L7Y','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LVJ',NULL),
('0$T_kKFfj6eQu9LjJc1L7Z','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LVC',NULL),
('0$T_kKFfj6eQu9LjJc1L7a','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LBX',NULL),
('0$T_kKFfj6eQu9LjJc1L7c','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LV8',NULL),
('0$T_kKFfj6eQu9LjJc1L7d','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LVH',NULL),
('0$T_kKFfj6eQu9LjJc1L7h','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4r',NULL),
('0$T_kKFfj6eQu9LjJc1LBM','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4a',NULL),
('0$T_kKFfj6eQu9LjJc1LBQ','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4a',NULL),
('0$T_kKFfj6eQu9LjJc1LBU','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4a',NULL),
('0$T_kKFfj6eQu9LjJc1LC9',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0$T_kKFfj6eQu9LjJc1LCA',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0$T_kKFfj6eQu9LjJc1LCD','Glazed','type','0$T_kKFfj6eQu9LjJc1LBV',NULL),
('0$T_kKFfj6eQu9LjJc1LCF','Glazed','type','2g$QZpOGbBUxSNx_ZgxJ7p',NULL),
('0$T_kKFfj6eQu9LjJc1LCG','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4l',NULL),
('0$T_kKFfj6eQu9LjJc1LCH','Glazed','type','2g$QZpOGbBUxSNx_ZgxJ7p',NULL),
('0$T_kKFfj6eQu9LjJc1LCJ','Glazed','type','0$T_kKFfj6eQu9LjJc1LBV',NULL),
('0$T_kKFfj6eQu9LjJc1LCK','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4$',NULL),
('0$T_kKFfj6eQu9LjJc1LCL','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LBP',NULL),
('0$T_kKFfj6eQu9LjJc1LCM','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LBP',NULL),
('0$T_kKFfj6eQu9LjJc1LCN','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4w',NULL),
('0$T_kKFfj6eQu9LjJc1LCO','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LBX',NULL),
('0$T_kKFfj6eQu9LjJc1LCP','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LBY',NULL),
('0$T_kKFfj6eQu9LjJc1LCQ','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LBO',NULL),
('0$T_kKFfj6eQu9LjJc1LCR','50 x 150mm','type','0$T_kKFfj6eQu9LjJc1LBO',NULL),
('0$T_kKFfj6eQu9LjJc1LCV','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4r',NULL),
('0$T_kKFfj6eQu9LjJc1LV4','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4a',NULL),
('0$T_kKFfj6eQu9LjJc1LVD','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4a',NULL),
('03rpEGmyXBBPmFR6GIBLiq','305 x 215 x 813mm','type','0tIhQ6hmz02e5gznEed76w',NULL),
('0ClPCUC7jCQRnj1dhupHgw',NULL,'layer_set',NULL,'Basic Wall:Interior - Toilet Partition (25mm)'),
('0ClPCUC7jCQRnj1dhupHk0','0865 x 1500mm','type','3QZM8asyXBR9VRzB6nM4Ev',NULL),
('0ClPCUC7jCQRnj1dhupHkw',NULL,'layer_set',NULL,'Basic Wall:Interior - Toilet Partition (25mm)'),
('0GqcYYjeX4e8lXEYRY1v0l',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0GqcYYjeX4e8lXEYRY1v2O',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0GqcYYjeX4e8lXEYRY1v3B',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0GqcYYjeX4e8lXEYRY1v3l',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0GqcYYjeX4e8lXEYRY1v44',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0GqcYYjeX4e8lXEYRY1v50',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0GqcYYjeX4e8lXEYRY1v6V',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0GqcYYjeX4e8lXEYRY1vQn',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0GqcYYjeX4e8lXEYRY1vT3',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0GqcYYjeX4e8lXEYRY1v_V',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0GqcYYjeX4e8lXEYRY1vmV',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0UkNSLJf55phwJDF$vXK2N',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0UkNSLJf55phwJDF$vXKC6',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0UkNSLJf55phwJDF$vXKDq',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0UkNSLJf55phwJDF$vXKEj',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0ayGa9swL6Jvmb9DQx3wY9','Glazed','type','2$JMvrgrHFRuiT5gJ_sd3n',NULL),
('0ayGa9swL6Jvmb9DQx3wYG','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gh',NULL),
('0ayGa9swL6Jvmb9DQx3wYH','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gh',NULL),
('0ayGa9swL6Jvmb9DQx3wYI','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gh',NULL),
('0ayGa9swL6Jvmb9DQx3wYJ','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gh',NULL),
('0ayGa9swL6Jvmb9DQx3wYL','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd39',NULL),
('0ayGa9swL6Jvmb9DQx3wYQ','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd3H',NULL),
('0ayGa9swL6Jvmb9DQx3wYR','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd3G',NULL),
('0ayGa9swL6Jvmb9DQx3wYS','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd3V',NULL),
('0ayGa9swL6Jvmb9DQx3wYT','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd3U',NULL),
('0ayGa9swL6Jvmb9DQx3wYU','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd38',NULL),
('0ayGa9swL6Jvmb9DQx3wYV','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd3B',NULL),
('0ayGa9swL6Jvmb9DQx3whM',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0ayGa9swL6Jvmb9DQx3wji',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0ayGa9swL6Jvmb9DQx3wjk',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0ayGa9swL6Jvmb9DQx3wjl',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0ayGa9swL6Jvmb9DQx3wjo','Glazed','type','2$JMvrgrHFRuiT5gJ_sd33',NULL),
('0ayGa9swL6Jvmb9DQx3wjq','Glazed','type','2$JMvrgrHFRuiT5gJ_sd31',NULL),
('0ayGa9swL6Jvmb9DQx3wjr','Glazed','type','2$JMvrgrHFRuiT5gJ_sd30',NULL),
('0ayGa9swL6Jvmb9DQx3wjs','Glazed','type','2$JMvrgrHFRuiT5gJ_sd3F',NULL),
('0ayGa9swL6Jvmb9DQx3wjt','Glazed','type','2$JMvrgrHFRuiT5gJ_sd3E',NULL),
('0ayGa9swL6Jvmb9DQx3xKv',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0ayGa9swL6Jvmb9DQx3xLv',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0ayGa9swL6Jvmb9DQx3xNk',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0bk1ZfURb7DB4FOIglu73X',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu74N',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu77i',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu8$o',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0bk1ZfURb7DB4FOIglu8Y$',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu8bl',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu8eO',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu8fH',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu8jA',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu8la',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu8mD',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu8mW',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0bk1ZfURb7DB4FOIglu8mt',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0bk1ZfURb7DB4FOIglu8n9',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0bk1ZfURb7DB4FOIglu8o2',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0bk1ZfURb7DB4FOIglu8oU',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu8oX',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0bk1ZfURb7DB4FOIglu8re',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('0bk1ZfURb7DB4FOIglu8sV',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu8zK',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0bk1ZfURb7DB4FOIglu8zZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bk1ZfURb7DB4FOIglu8zr',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0bpfxAz3XBrAx$RjFuHu00','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTV',NULL),
('0bpfxAz3XBrAx$RjFuHu01','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTS',NULL),
('0bpfxAz3XBrAx$RjFuHu02','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNXa',NULL),
('0bpfxAz3XBrAx$RjFuHu03','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNXb',NULL),
('0bpfxAz3XBrAx$RjFuHu0B','Glazed','type','2d8HbdSu9Fr9Na0iagzNXe',NULL),
('0bpfxAz3XBrAx$RjFuHu0D','Glazed','type','2d8HbdSu9Fr9Na0iagzNXf',NULL),
('0bpfxAz3XBrAx$RjFuHu0F','Glazed','type','2d8HbdSu9Fr9Na0iagzNXf',NULL),
('0bpfxAz3XBrAx$RjFuHu0G','Glazed','type','2d8HbdSu9Fr9Na0iagzNXe',NULL),
('0bpfxAz3XBrAx$RjFuHu11','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNXh',NULL),
('0bpfxAz3XBrAx$RjFuHu12','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNXg',NULL),
('0bpfxAz3XBrAx$RjFuHu13','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNXg',NULL),
('0bpfxAz3XBrAx$RjFuHu15','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNXa',NULL),
('0bpfxAz3XBrAx$RjFuHu1E','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNXh',NULL),
('0bpfxAz3XBrAx$RjFuHu1F','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNXb',NULL),
('0bpfxAz3XBrAx$RjFuHu2o','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHu2q','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHu2r','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHu7a',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bpfxAz3XBrAx$RjFuHuA9','Glazed','type','2j55VthSj3Lu0J6fyrpGAj',NULL),
('0bpfxAz3XBrAx$RjFuHuAA','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTV',NULL),
('0bpfxAz3XBrAx$RjFuHuAB','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTS',NULL),
('0bpfxAz3XBrAx$RjFuHuAC','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAm',NULL),
('0bpfxAz3XBrAx$RjFuHuAD','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAn',NULL),
('0bpfxAz3XBrAx$RjFuHuAE','Glazed','type','2j55VthSj3Lu0J6fyrpGAi',NULL),
('0bpfxAz3XBrAx$RjFuHuB$','Glazed','type','2j55VthSj3Lu0J6fyrpGAj',NULL),
('0bpfxAz3XBrAx$RjFuHuB1','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHuBA','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHuBB','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHuBC','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHuBD','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHuBE','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHuBF','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHuBG','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAp',NULL),
('0bpfxAz3XBrAx$RjFuHuBH','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAp',NULL),
('0bpfxAz3XBrAx$RjFuHuBI','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAo',NULL),
('0bpfxAz3XBrAx$RjFuHuBJ','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAo',NULL),
('0bpfxAz3XBrAx$RjFuHuBK','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAo',NULL),
('0bpfxAz3XBrAx$RjFuHuBL','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAo',NULL),
('0bpfxAz3XBrAx$RjFuHuBM','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAo',NULL),
('0bpfxAz3XBrAx$RjFuHuBN','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAo',NULL),
('0bpfxAz3XBrAx$RjFuHuBQ','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAn',NULL),
('0bpfxAz3XBrAx$RjFuHuBS','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAp',NULL),
('0bpfxAz3XBrAx$RjFuHuBT','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAp',NULL),
('0bpfxAz3XBrAx$RjFuHuBU','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAp',NULL),
('0bpfxAz3XBrAx$RjFuHuBV','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAp',NULL),
('0bpfxAz3XBrAx$RjFuHuBf','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGAm',NULL),
('0bpfxAz3XBrAx$RjFuHuBn','Glazed','type','2j55VthSj3Lu0J6fyrpGAj',NULL),
('0bpfxAz3XBrAx$RjFuHuBp','Glazed','type','2j55VthSj3Lu0J6fyrpGAj',NULL),
('0bpfxAz3XBrAx$RjFuHuBr','Glazed','type','2j55VthSj3Lu0J6fyrpGAj',NULL),
('0bpfxAz3XBrAx$RjFuHuBt','Glazed','type','2j55VthSj3Lu0J6fyrpGAj',NULL),
('0bpfxAz3XBrAx$RjFuHuBz','Glazed','type','2j55VthSj3Lu0J6fyrpGAi',NULL),
('0bpfxAz3XBrAx$RjFuHuKE',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bpfxAz3XBrAx$RjFuHuSJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bpfxAz3XBrAx$RjFuHuTq',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0bpfxAz3XBrAx$RjFuHuV1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bpfxAz3XBrAx$RjFuHv$0','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fU',NULL),
('0bpfxAz3XBrAx$RjFuHv$1','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ8',NULL),
('0bpfxAz3XBrAx$RjFuHv$2','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ6',NULL),
('0bpfxAz3XBrAx$RjFuHv$3','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fV',NULL),
('0bpfxAz3XBrAx$RjFuHv$4','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHv4h',NULL),
('0bpfxAz3XBrAx$RjFuHv$5','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHv4Y',NULL),
('0bpfxAz3XBrAx$RjFuHv$E','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHv4Z',NULL),
('0bpfxAz3XBrAx$RjFuHv$P','Glazed','type','1QpVmxikTDyhytLu6h8$k3',NULL),
('0bpfxAz3XBrAx$RjFuHv$T','Glazed','type','0bpfxAz3XBrAx$RjFuHv4l',NULL),
('0bpfxAz3XBrAx$RjFuHv4c','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHv4k',NULL),
('0bpfxAz3XBrAx$RjFuHv4d','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvAw',NULL),
('0bpfxAz3XBrAx$RjFuHv4q','M_Curtain Wall Sgl Glass','type','3sR_Qadl53jQTDmh2uYlfD',NULL),
('0bpfxAz3XBrAx$RjFuHv4u','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHv4e',NULL),
('0bpfxAz3XBrAx$RjFuHv4v','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHv4X',NULL),
('0bpfxAz3XBrAx$RjFuHv70',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bpfxAz3XBrAx$RjFuHv98','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvAw',NULL),
('0bpfxAz3XBrAx$RjFuHv9A','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvAo',NULL),
('0bpfxAz3XBrAx$RjFuHv9B','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvAp',NULL),
('0bpfxAz3XBrAx$RjFuHv9D','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvAz',NULL),
('0bpfxAz3XBrAx$RjFuHv9P','Glazed','type','0bpfxAz3XBrAx$RjFuHvA_',NULL),
('0bpfxAz3XBrAx$RjFuHvO6','Glazed','type','0bpfxAz3XBrAx$RjFuHwz$',NULL),
('0bpfxAz3XBrAx$RjFuHvO8','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHwz_',NULL),
('0bpfxAz3XBrAx$RjFuHvO9','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHwzn',NULL),
('0bpfxAz3XBrAx$RjFuHvOA','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHwzn',NULL),
('0bpfxAz3XBrAx$RjFuHvOB','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHwz_',NULL),
('0bpfxAz3XBrAx$RjFuHvOC','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHwzm',NULL),
('0bpfxAz3XBrAx$RjFuHvOD','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHwzm',NULL),
('0bpfxAz3XBrAx$RjFuHvOE','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHwzp',NULL),
('0bpfxAz3XBrAx$RjFuHvOF','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHwzp',NULL),
('0bpfxAz3XBrAx$RjFuHvOH','Glazed','type','0bpfxAz3XBrAx$RjFuHwz$',NULL),
('0bpfxAz3XBrAx$RjFuHvOO','Glazed','type','0bpfxAz3XBrAx$RjFuHwzy',NULL),
('0bpfxAz3XBrAx$RjFuHvOQ','Glazed','type','0bpfxAz3XBrAx$RjFuHwzy',NULL),
('0bpfxAz3XBrAx$RjFuHvP$','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHvP_','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHvPq','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTS',NULL),
('0bpfxAz3XBrAx$RjFuHvPs','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTV',NULL),
('0bpfxAz3XBrAx$RjFuHvPy','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHuTH',NULL),
('0bpfxAz3XBrAx$RjFuHvR7',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0bpfxAz3XBrAx$RjFuHvWG','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvWR',NULL),
('0bpfxAz3XBrAx$RjFuHvWH','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ6',NULL),
('0bpfxAz3XBrAx$RjFuHvWJ','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvWQ',NULL),
('0bpfxAz3XBrAx$RjFuHvWK','Glazed','type','1QpVmxikTDyhytLu6h8$k4',NULL),
('0bpfxAz3XBrAx$RjFuHvWS','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ8',NULL),
('0bpfxAz3XBrAx$RjFuHvWT','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvWO',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('0bpfxAz3XBrAx$RjFuHvWU','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fV',NULL),
('0bpfxAz3XBrAx$RjFuHvWV','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fU',NULL),
('0bpfxAz3XBrAx$RjFuHvWf','Glazed','type','0bpfxAz3XBrAx$RjFuHvWP',NULL),
('0bpfxAz3XBrAx$RjFuHv_o','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvWO',NULL),
('0bpfxAz3XBrAx$RjFuHv_q','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fU',NULL),
('0bpfxAz3XBrAx$RjFuHv_r','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ8',NULL),
('0bpfxAz3XBrAx$RjFuHv_s','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ6',NULL),
('0bpfxAz3XBrAx$RjFuHv_t','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fV',NULL),
('0bpfxAz3XBrAx$RjFuHvgA','M_Curtain Wall Sgl Glass','type','2FGndQyQH9xPemAXjm2f$Z',NULL),
('0bpfxAz3XBrAx$RjFuHvh$','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ8',NULL),
('0bpfxAz3XBrAx$RjFuHvh_','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fU',NULL),
('0bpfxAz3XBrAx$RjFuHvhm','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ6',NULL),
('0bpfxAz3XBrAx$RjFuHvhn','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fV',NULL),
('0bpfxAz3XBrAx$RjFuHvho','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvAy',NULL),
('0bpfxAz3XBrAx$RjFuHvhp','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvAt',NULL),
('0bpfxAz3XBrAx$RjFuHvht','Glazed','type','1QpVmxikTDyhytLu6h8$i2',NULL),
('0bpfxAz3XBrAx$RjFuHvhy','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvAq',NULL),
('0bpfxAz3XBrAx$RjFuHvoG','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvo6',NULL),
('0bpfxAz3XBrAx$RjFuHvoH','50 x 150mm','type','0tIhQ6hmz02e5gznEed4VL',NULL),
('0bpfxAz3XBrAx$RjFuHvoI','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvoP',NULL),
('0bpfxAz3XBrAx$RjFuHvoJ','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvo6',NULL),
('0bpfxAz3XBrAx$RjFuHvoL','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvoP',NULL),
('0bpfxAz3XBrAx$RjFuHvoR','50 x 150mm','type','0tIhQ6hmz02e5gznEed4VN',NULL),
('0bpfxAz3XBrAx$RjFuHvoV','50 x 150mm','type','0tIhQ6hmz02e5gznEed4VK',NULL),
('0bpfxAz3XBrAx$RjFuHvoh','Glazed','type','0tIhQ6hmz02e5gznEed4VM',NULL),
('0bpfxAz3XBrAx$RjFuHvok','Glazed','type','0tIhQ6hmz02e5gznEed4VM',NULL),
('0bpfxAz3XBrAx$RjFuHvw4','Glazed','type','0bpfxAz3XBrAx$RjFuHvyU',NULL),
('0bpfxAz3XBrAx$RjFuHvw8','Glazed','type','1QpVmxikTDyhytLu6h8$fH',NULL),
('0bpfxAz3XBrAx$RjFuHvwA','Glazed','type','1QpVmxikTDyhytLu6h8$fH',NULL),
('0bpfxAz3XBrAx$RjFuHvwB','Glazed','type','1QpVmxikTDyhytLu6h8$fG',NULL),
('0bpfxAz3XBrAx$RjFuHvwC','Glazed','type','0bpfxAz3XBrAx$RjFuHvyU',NULL),
('0bpfxAz3XBrAx$RjFuHvwE','Glazed','type','0bpfxAz3XBrAx$RjFuHvyV',NULL),
('0bpfxAz3XBrAx$RjFuHvx$','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fU',NULL),
('0bpfxAz3XBrAx$RjFuHvx_','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fV',NULL),
('0bpfxAz3XBrAx$RjFuHvxc','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fI',NULL),
('0bpfxAz3XBrAx$RjFuHvxd','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fI',NULL),
('0bpfxAz3XBrAx$RjFuHvxm','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyL',NULL),
('0bpfxAz3XBrAx$RjFuHvxn','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ6',NULL),
('0bpfxAz3XBrAx$RjFuHvxo','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyL',NULL),
('0bpfxAz3XBrAx$RjFuHvxp','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyI',NULL),
('0bpfxAz3XBrAx$RjFuHvxq','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyN',NULL),
('0bpfxAz3XBrAx$RjFuHvxr','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyK',NULL),
('0bpfxAz3XBrAx$RjFuHvxt','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyN',NULL),
('0bpfxAz3XBrAx$RjFuHvxu','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLUl',NULL),
('0bpfxAz3XBrAx$RjFuHvxv','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLUl',NULL),
('0bpfxAz3XBrAx$RjFuHvxw','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyG',NULL),
('0bpfxAz3XBrAx$RjFuHvxx','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyJ',NULL),
('0bpfxAz3XBrAx$RjFuHvxy','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ8',NULL),
('0bpfxAz3XBrAx$RjFuHvxz','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyJ',NULL),
('0bpfxAz3XBrAx$RjFuHvy$','Glazed','type','0bpfxAz3XBrAx$RjFuHvyU',NULL),
('0bpfxAz3XBrAx$RjFuHvyM','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fI',NULL),
('0bpfxAz3XBrAx$RjFuHvyW','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ6',NULL),
('0bpfxAz3XBrAx$RjFuHvyX','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fV',NULL),
('0bpfxAz3XBrAx$RjFuHvyY','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyI',NULL),
('0bpfxAz3XBrAx$RjFuHvyZ','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyL',NULL),
('0bpfxAz3XBrAx$RjFuHvya','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyK',NULL),
('0bpfxAz3XBrAx$RjFuHvyb','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyL',NULL),
('0bpfxAz3XBrAx$RjFuHvyc','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyN',NULL),
('0bpfxAz3XBrAx$RjFuHvyd','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyN',NULL),
('0bpfxAz3XBrAx$RjFuHvye','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLUl',NULL),
('0bpfxAz3XBrAx$RjFuHvyf','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fI',NULL),
('0bpfxAz3XBrAx$RjFuHvyg','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyJ',NULL),
('0bpfxAz3XBrAx$RjFuHvyh','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLUl',NULL),
('0bpfxAz3XBrAx$RjFuHvyi','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyJ',NULL),
('0bpfxAz3XBrAx$RjFuHvyj','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvyG',NULL),
('0bpfxAz3XBrAx$RjFuHvyk','50 x 150mm','type','1QpVmxikTDyhytLu6h8$fU',NULL),
('0bpfxAz3XBrAx$RjFuHvyl','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ8',NULL),
('0bpfxAz3XBrAx$RjFuHvyn','Glazed','type','0bpfxAz3XBrAx$RjFuHvyV',NULL),
('0bpfxAz3XBrAx$RjFuHvyr','Glazed','type','0bpfxAz3XBrAx$RjFuHvyU',NULL),
('0bpfxAz3XBrAx$RjFuHvyw','Glazed','type','1QpVmxikTDyhytLu6h8$fG',NULL),
('0bpfxAz3XBrAx$RjFuHvyx','Glazed','type','1QpVmxikTDyhytLu6h8$fH',NULL),
('0bpfxAz3XBrAx$RjFuHvyz','Glazed','type','1QpVmxikTDyhytLu6h8$fH',NULL),
('0bpfxAz3XBrAx$RjFuHvz8','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvWQ',NULL),
('0bpfxAz3XBrAx$RjFuHvz9','50 x 150mm','type','0bpfxAz3XBrAx$RjFuHvWR',NULL),
('0bpfxAz3XBrAx$RjFuHvzD','Glazed','type','1QpVmxikTDyhytLu6h8$k4',NULL),
('0bpfxAz3XBrAx$RjFuHvzE','Glazed','type','0bpfxAz3XBrAx$RjFuHvWP',NULL),
('0bpfxAz3XBrAx$RjFuHwYQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bpfxAz3XBrAx$RjFuHwdC',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bpfxAz3XBrAx$RjFuHwgV',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0bpfxAz3XBrAx$RjFuHwuL',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0hfBjSvBD7Axm4HbiOC2GN',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2NI',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2O7',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2O9',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2OL',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2OT',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2OX',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Of',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2On',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Ov',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2P6',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2PE',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Pb',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Ps',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Q6',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2QE',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2QU',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Qa',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Qs',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2R2',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2RA',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2RH',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2RQ',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Rc',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Rk',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Ro',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2T0',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2TG',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2TO',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Ti',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Tq',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC2Tu',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5a1',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5aN',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5aW',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5b9',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5bb',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5bj',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5bp',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5c0',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5c8',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5cM',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5cO',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5c_',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5d4',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5dE',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5dG',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5di',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5dm',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5dw',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0hfBjSvBD7Axm4HbiOC5kV',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('0jJ6Sr2iLA6h0PV14IiNe2',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('0jJ6Sr2iLA6h0PV14IiNe9',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('0jJ6Sr2iLA6h0PV14IiNfD',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('0jJ6Sr2iLA6h0PV14IiNfq',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('0jJ6Sr2iLA6h0PV14IiNg7',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('0jJ6Sr2iLA6h0PV14IiNgE',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('0jJ6Sr2iLA6h0PV14IiNh0',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('0jJ6Sr2iLA6h0PV14IiNhT',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('0lHL5LPIr3RuynIxjjrPON',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0lHL5LPIr3RuynIxjjrPZ6',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0lHL5LPIr3RuynIxjjrPcN',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0lQ3YOpqDF_gyylNotosbj','17" Depth x 18 1/2" Width','type','197mqEVor8ZRDjVbXCpqwt',NULL),
('0mxk1RW8H5mvX1dNnpRq$s',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0mxk1RW8H5mvX1dNnpRq0v',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0mxk1RW8H5mvX1dNnpRq1S',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0mxk1RW8H5mvX1dNnpRqn4','1830 x 2134mm Exterior','type','00oIB50mr4w9_Ibp_iDTnS',NULL),
('0mxk1RW8H5mvX1dNnpRqso','0915 x 2134mm Exterior','type','2L2QwMVWbFL9Q96OMaMs_L',NULL),
('0mxk1RW8H5mvX1dNnpRqtX','0915 x 2134mm Exterior','type','2L2QwMVWbFL9Q96OMaMs_L',NULL),
('0mxk1RW8H5mvX1dNnpRqwu','1830 x 2134mm Exterior','type','00oIB50mr4w9_Ibp_iDTnS',NULL),
('0mxk1RW8H5mvX1dNnpRqy_','1830 x 2134mm Exterior','type','00oIB50mr4w9_Ibp_iDTnS',NULL),
('0niaWDKEXA48tluuFcC0m6',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0niaWDKEXA48tluuFcC0nG',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0niaWDKEXA48tluuFcC0op',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0niaWDKEXA48tluuFcC0tN',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0otfaO0qPDAhynjJ6Dmg0_','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmg1N','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmg2W','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmg3B','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmg4K','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmg5J','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmg6e','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmg7t','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmg87','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmg8s','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmg94','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgB1','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgC_','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgDl','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgEk','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgFZ','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgGp','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgH8','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgIr','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgKt','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgMW','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgOb','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgQg','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgSS','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgTb','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgUg','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgWH','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgaJ','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgdG','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmgfp','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmghI','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6Dmgjh','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DmgkM','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DnLRG','Glazed','type','0otfaO0qPDAhynjJ6DnL7D',NULL),
('0otfaO0qPDAhynjJ6DnLRI','Glazed','type','2j55VthSj3Lu0J6fyrpGKB',NULL),
('0otfaO0qPDAhynjJ6DnLRJ','Glazed','type','2j55VthSj3Lu0J6fyrpGK4',NULL),
('0otfaO0qPDAhynjJ6DnLRM','Glazed','type','0otfaO0qPDAhynjJ6DnL7D',NULL),
('0otfaO0qPDAhynjJ6DnLRN','Glazed','type','0otfaO0qPDAhynjJ6DnLQ3',NULL),
('0otfaO0qPDAhynjJ6DnLRS','Glazed','type','2j55VthSj3Lu0J6fyrpGK5',NULL),
('0otfaO0qPDAhynjJ6DnLRT','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKI',NULL),
('0otfaO0qPDAhynjJ6DnLRU','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKJ',NULL),
('0otfaO0qPDAhynjJ6DnLRV','50 x 150mm','type','0otfaO0qPDAhynjJ6DnL6i',NULL),
('0otfaO0qPDAhynjJ6DnLRe','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQD',NULL),
('0otfaO0qPDAhynjJ6DnLRf','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGK6',NULL),
('0otfaO0qPDAhynjJ6DnLRg','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGK7',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('0otfaO0qPDAhynjJ6DnLRh','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ8',NULL),
('0otfaO0qPDAhynjJ6DnLRo','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLUj',NULL),
('0otfaO0qPDAhynjJ6DnLRp','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLUj',NULL),
('0otfaO0qPDAhynjJ6DnLRq','50 x 150mm','type','0otfaO0qPDAhynjJ6DnL77',NULL),
('0otfaO0qPDAhynjJ6DnLRr','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLR_',NULL),
('0otfaO0qPDAhynjJ6DnLRs','50 x 150mm','type','0otfaO0qPDAhynjJ6DnL77',NULL),
('0otfaO0qPDAhynjJ6DnLTh','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKD',NULL),
('0otfaO0qPDAhynjJ6DnLTx','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKE',NULL),
('0otfaO0qPDAhynjJ6DnLUX','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKC',NULL),
('0otfaO0qPDAhynjJ6DnLUY','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLUl',NULL),
('0otfaO0qPDAhynjJ6DnLU_','50 x 150mm','type','0otfaO0qPDAhynjJ6DnL77',NULL),
('0otfaO0qPDAhynjJ6DnLUq','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKC',NULL),
('0otfaO0qPDAhynjJ6DnLUr','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLUl',NULL),
('0otfaO0qPDAhynjJ6DnLUy','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLR_',NULL),
('0otfaO0qPDAhynjJ6DnLUz','50 x 150mm','type','0otfaO0qPDAhynjJ6DnL77',NULL),
('0otfaO0qPDAhynjJ6DnLW0','Glazed','type','2j55VthSj3Lu0J6fyrpGK8',NULL),
('0otfaO0qPDAhynjJ6DnLW1','Glazed','type','2j55VthSj3Lu0J6fyrpGKF',NULL),
('0otfaO0qPDAhynjJ6DnLW5','Glazed','type','0otfaO0qPDAhynjJ6DnL72',NULL),
('0otfaO0qPDAhynjJ6DnLW7','Glazed','type','2j55VthSj3Lu0J6fyrpGKF',NULL),
('0otfaO0qPDAhynjJ6DnLW8','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLUt',NULL),
('0otfaO0qPDAhynjJ6DnLW9','50 x 150mm','type','0otfaO0qPDAhynjJ6DnL0x',NULL),
('0otfaO0qPDAhynjJ6DnLWA','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ6',NULL),
('0otfaO0qPDAhynjJ6DnLWB','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGK9',NULL),
('0otfaO0qPDAhynjJ6DnLWF','50 x 150mm','type','0otfaO0qPDAhynjJ6DnL0x',NULL),
('0otfaO0qPDAhynjJ6DnLWK','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKA',NULL),
('0otfaO0qPDAhynjJ6DnLWL','50 x 150mm','type','0otfaO0qPDAhynjJ6DnLQ1',NULL),
('0otfaO0qPDAhynjJ6DnLXu','Glazed','type','0otfaO0qPDAhynjJ6DnL72',NULL),
('0otfaO0qPDAhynjJ6DnLXx','M_Curtain Wall Dbl Glass','type','0wVQHnm0X3VAMJpmE2$CXh',NULL),
('0otfaO0qPDAhynjJ6DnL_y',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('0otfaO0qPDAhynjJ6DnLqt','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DnLrq','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0otfaO0qPDAhynjJ6DnLsa','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('0tIhQ6hmz02e5gznEed4$8',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed41D',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed41W',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed43R',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0tIhQ6hmz02e5gznEed46Q',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed46v',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed49X',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed49w',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4AA',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4Ci',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0tIhQ6hmz02e5gznEed4FD','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('0tIhQ6hmz02e5gznEed4H$',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4I2',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4II',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4Ij',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4KF',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4N9',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0tIhQ6hmz02e5gznEed4OP',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4PC',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4Pq',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4RU',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4SM',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4T$',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4TR',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4_U',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4_p',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4aE',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4ap',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4bO',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4bw',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4ch',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4ci',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4cj',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4cs',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4ct',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4cu',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4dS',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4eG',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4ed',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4hx',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4ib',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4ic',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4id',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4kV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4km',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4nP',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4ns',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4oO',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4oq',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4pp',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4qL',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4qr',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4rk',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4t2',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4tZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4yF',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed4yj',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5$M',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5$v',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed52V',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed53H',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed53x',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed546',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed55U',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed55_',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed55c',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed570',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed58M',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed599',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed59k',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5AO',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5An',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5Bu',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5FL',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5Hk',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0tIhQ6hmz02e5gznEed5J2',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0tIhQ6hmz02e5gznEed5Jr','600mm Depth','type','0tIhQ6hmz02e5gznEed5Tf',NULL),
('0tIhQ6hmz02e5gznEed5SX','600mm Depth','type','0tIhQ6hmz02e5gznEed5SW',NULL),
('0tIhQ6hmz02e5gznEed5XF','Glazed','type','0tIhQ6hmz02e5gznEed5WB',NULL),
('0tIhQ6hmz02e5gznEed5Yz',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0tIhQ6hmz02e5gznEed5_V',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5_u',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5cu',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5e9',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5ed',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5fV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5fv',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5gM','600mm Depth','type','0tIhQ6hmz02e5gznEed5m$',NULL),
('0tIhQ6hmz02e5gznEed5ho',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5r3',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5rm',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5sG',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5so',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5vS',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5yE',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed5zq',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed6S5',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed6Ta',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed6VB',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed6Vm',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7$9','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('0tIhQ6hmz02e5gznEed7ES','305 x 215 x 813mm','type','0tIhQ6hmz02e5gznEed76w',NULL),
('0tIhQ6hmz02e5gznEed7Fr',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7H7','305 x 215 x 813mm','type','0tIhQ6hmz02e5gznEed7Ad',NULL),
('0tIhQ6hmz02e5gznEed7Lo','305 x 215 x 813mm','type','0tIhQ6hmz02e5gznEed7Ad',NULL),
('0tIhQ6hmz02e5gznEed7Qr',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7S$',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7S0',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7S_',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7Vr',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7Vs',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7Vt',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7YL',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7Yy',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7aZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7gJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7h9',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7hk',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7iE',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7ji',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7oi',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEed7vL',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0tIhQ6hmz02e5gznEedAWh',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAY0',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAZ1',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAZg',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAb0',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAbS',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAd$',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAdA',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAdB',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAdC',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAd_',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAdz',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAeM',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAeu',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAgK',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAg_',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAhk',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAi8',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAim',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0tIhQ6hmz02e5gznEedAj1',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('0ztdC3L1HAzhbhMHypqcD5',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0ztdC3L1HAzhbhMHypqcDa','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('0ztdC3L1HAzhbhMHypqcSl',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('0ztdC3L1HAzhbhMHypqcYf','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('12Rd7E8LD4JQlYoOheDyxk',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('197mqEVor8ZRDjVbXCpoIZ','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoHh',NULL),
('197mqEVor8ZRDjVbXCpoLX','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoI8',NULL),
('197mqEVor8ZRDjVbXCppLJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('197mqEVor8ZRDjVbXCppXH','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoHh',NULL),
('197mqEVor8ZRDjVbXCppY8','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoHh',NULL),
('197mqEVor8ZRDjVbXCppYk','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoHh',NULL),
('197mqEVor8ZRDjVbXCpp_u',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('197mqEVor8ZRDjVbXCppaI','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCppeu',NULL),
('197mqEVor8ZRDjVbXCppgp','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCppeu',NULL),
('197mqEVor8ZRDjVbXCppiE','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoI8',NULL),
('197mqEVor8ZRDjVbXCppkJ','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoHh',NULL),
('197mqEVor8ZRDjVbXCppld','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoHh',NULL),
('197mqEVor8ZRDjVbXCppmt',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('197mqEVor8ZRDjVbXCppnN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('197mqEVor8ZRDjVbXCppoP','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCppeu',NULL),
('197mqEVor8ZRDjVbXCpppU',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('197mqEVor8ZRDjVbXCppqT','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoHh',NULL),
('197mqEVor8ZRDjVbXCppsz','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoHh',NULL),
('197mqEVor8ZRDjVbXCppt7','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoHh',NULL),
('197mqEVor8ZRDjVbXCppvS',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('197mqEVor8ZRDjVbXCppxF','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoI8',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('197mqEVor8ZRDjVbXCppxx','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoI8',NULL),
('197mqEVor8ZRDjVbXCppzd','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoI8',NULL),
('197mqEVor8ZRDjVbXCpqze','17" Depth x 18 1/2" Width','type','197mqEVor8ZRDjVbXCpqxc',NULL),
('1CU3Pa7ALAQOW5yxokoHTD','305 x 215 x 813mm','type','0tIhQ6hmz02e5gznEed7Ad',NULL),
('1DK25N9_HAXeOalNKVei0y','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVei5L','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVei6e','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVei9F','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVeiD_','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVeiMz','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVeiQf','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVeiW0','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVeib6','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVeidn','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVeies','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVeigu','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVeilw','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVein1','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoI8',NULL),
('1DK25N9_HAXeOalNKVelOl','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVelRB','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVelSZ','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVelUM','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVeld6','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVelfk','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVellY','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1DK25N9_HAXeOalNKVelqS','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1HzV3jp3HB_wtuOde4xHXF','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoI8',NULL),
('1I_Rp6d3j27fE7zFUMgak$','19mm Radius','type','1I_Rp6d3j27fE7zFUMgake',NULL),
('1I_Rp6d3j27fE7zFUMgakW','19mm Radius','type','1I_Rp6d3j27fE7zFUMgakc',NULL),
('1I_Rp6d3j27fE7zFUMgak_','19mm Radius','type','1I_Rp6d3j27fE7zFUMgakd',NULL),
('1I_Rp6d3j27fE7zFUMgakn','Chain Link Fence Panel','type','1I_Rp6d3j27fE7zFUMgaX_',NULL),
('1I_Rp6d3j27fE7zFUMgakv','19mm Radius','type','1I_Rp6d3j27fE7zFUMgaXz',NULL),
('1I_Rp6d3j27fE7zFUMgakw','19mm Radius','type','1I_Rp6d3j27fE7zFUMgaXz',NULL),
('1I_Rp6d3j27fE7zFUMgalD','Chain Link Fence Panel','type','1I_Rp6d3j27fE7zFUMgaX_',NULL),
('1I_Rp6d3j27fE7zFUMgaq2','19mm Radius','type','1I_Rp6d3j27fE7zFUMgaje',NULL),
('1I_Rp6d3j27fE7zFUMgaq4','19mm Radius','type','1I_Rp6d3j27fE7zFUMgag9',NULL),
('1I_Rp6d3j27fE7zFUMgaq5','19mm Radius','type','1I_Rp6d3j27fE7zFUMgagF',NULL),
('1I_Rp6d3j27fE7zFUMgaq6','19mm Radius','type','1I_Rp6d3j27fE7zFUMgajr',NULL),
('1I_Rp6d3j27fE7zFUMgaq7','19mm Radius','type','1I_Rp6d3j27fE7zFUMgagF',NULL),
('1I_Rp6d3j27fE7zFUMgaq8','19mm Radius','type','1I_Rp6d3j27fE7zFUMgai$',NULL),
('1I_Rp6d3j27fE7zFUMgaqB','19mm Radius','type','1I_Rp6d3j27fE7zFUMgaiW',NULL),
('1I_Rp6d3j27fE7zFUMgaqa','Chain Link Fence Panel','type','1I_Rp6d3j27fE7zFUMgaix',NULL),
('1I_Rp6d3j27fE7zFUMgaqf','M_Curtain Wall Dbl Chain Link','type','1JoDLZoyf4C9zKCATbgzHb',NULL),
('1I_Rp6d3j27fE7zFUMgaqh','Chain Link Fence Panel','type','1I_Rp6d3j27fE7zFUMgaiz',NULL),
('1I_Rp6d3j27fE7zFUMgaqj','M_Curtain Wall Dbl Chain Link','type','1JoDLZoyf4C9zKCATbgzHb',NULL),
('1I_Rp6d3j27fE7zFUMgaql','Chain Link Fence Panel','type','1I_Rp6d3j27fE7zFUMgai_',NULL),
('1I_Rp6d3j27fE7zFUMgat_','19mm Radius','type','1I_Rp6d3j27fE7zFUMgaiw',NULL),
('1I_Rp6d3j27fE7zFUMgatx','19mm Radius','type','1I_Rp6d3j27fE7zFUMgaiw',NULL),
('1I_Rp6d3j27fE7zFUMgaty','19mm Radius','type','1I_Rp6d3j27fE7zFUMgaiw',NULL),
('1I_Rp6d3j27fE7zFUMgatz','19mm Radius','type','1I_Rp6d3j27fE7zFUMgaiw',NULL),
('1PhTeLfT1CTfFmYGr3$Ju$','2000 lbs','type','0I4Vg_YW10tByRYNeiuqWQ',NULL),
('1Pnk50Ffn8zgFeYkRgXkhK','50 x 150mm','type','1Pnk50Ffn8zgFeYkRgXkhJ',NULL),
('1Pnk50Ffn8zgFeYkRgXkhL','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKc',NULL),
('1Pnk50Ffn8zgFeYkRgXkhN','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKd',NULL),
('1QpVmxikTDyhytLu6h8$jH','600mm Depth','type','1QpVmxikTDyhytLu6h8$n1',NULL),
('1QpVmxikTDyhytLu6h8$tk',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('1RpBDt6Yr8Wx86BEv6XsVo','Semi-Recessed','type','1DK25N9_HAXeOalNKVejj2',NULL),
('1Uo1Fm1kv7BgyKAjcufnI2','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCppeu',NULL),
('1VhuFNNWX7efxltD2ZAo93',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('1WxvZRhNH0OPt6rkEt3L9V','305 x 215 x 813mm','type','0tIhQ6hmz02e5gznEed7Ad',NULL),
('1WxvZRhNH0OPt6rkEt3Qn_',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('1WxvZRhNH0OPt6rkEt3QrD','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('1WxvZRhNH0OPt6rkEt3Qum','600mm Depth','type','3nx99xFbX6jQIDUujlb64x',NULL),
('1WxvZRhNH0OPt6rkEt3QwP','600mm Depth','type','1WxvZRhNH0OPt6rkEt3QwO',NULL),
('1WxvZRhNH0OPt6rkEt3Qwf','600mm Depth','type','0f0zsOWFfFmvunNfZgYoSu',NULL),
('1WxvZRhNH0OPt6rkEt3QxC','600mm Depth','type','2n2QC9B_jDjQWj6YglUpz7',NULL),
('1WxvZRhNH0OPt6rkEt3Qz5','600mm Depth','type','3TCyv$z$z1yQmMOng487rf',NULL),
('1WxvZRhNH0OPt6rkEt3QzF','600mm Depth','type','2o6VAd5qX5_QJyXZCDXEr2',NULL),
('1WxvZRhNH0OPt6rkEt3QzL','600mm Depth','type','3wVy4BBEr0eQZ$t936GaLe',NULL),
('1WxvZRhNH0OPt6rkEt3QzT','600mm Depth','type','1yNqZx3SnC$9Xy_XttBBM3',NULL),
('1WxvZRhNH0OPt6rkEt3Qzv','600mm Depth','type','0RAG8TuWbA9vD2ylPyw$DF',NULL),
('1_9zwrWXL1NOa5Q8Ec6fem','17" Depth x 18 1/2" Width','type','197mqEVor8ZRDjVbXCpqxc',NULL),
('1byTDaqS91rBnWJlv$n$0$','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$0M','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$0l',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('1byTDaqS91rBnWJlv$n$5v','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$7g','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$9Q','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$CQ','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$Db','0915 x 2134mm Exterior','type','2L2QwMVWbFL9Q96OMaMs_L',NULL),
('1byTDaqS91rBnWJlv$n$Ex','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$GX','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$H4','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$IO',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('1byTDaqS91rBnWJlv$n$Kj','0915 x 2134mm Exterior','type','0prILJqfXFPxXX46DQGV6n',NULL),
('1byTDaqS91rBnWJlv$n$Ls','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$M9','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$Mi','0915 x 2134mm Exterior','type','2L2QwMVWbFL9Q96OMaMs_L',NULL),
('1byTDaqS91rBnWJlv$n$OE','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$P5','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$Qk','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$Rv','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$TS','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$Tt',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('1byTDaqS91rBnWJlv$n$Um','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$Vz','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$WN','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$Wu','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$Zq','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$_5','1000 x 2134mm','type','3mMjFUoIr8DhZIjCYJlkEH',NULL),
('1byTDaqS91rBnWJlv$n$cb','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$ds','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$e0','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$f7','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$fc','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$gx','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$iu','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$jF','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$kI',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('1byTDaqS91rBnWJlv$n$lh','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$m2','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$nD','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$pH','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$qC','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$rP','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n$sW','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$t9','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$n$uh','0915 x 2134mm Rated','type','1wLdwMWef9Hww2kdw7k8Qz',NULL),
('1byTDaqS91rBnWJlv$n$wG','1.220 x 2134mm','type','0ojbh0NfD6EB92SXIw49KL',NULL),
('1byTDaqS91rBnWJlv$n__m','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$n_q6','1.220 x 2134mm Exterior','type','1dcJtaM6r2gx7hk_oNOTcf',NULL),
('1byTDaqS91rBnWJlv$n_s5','0915 x 2134mm Exterior','type','0prILJqfXFPxXX46DQGV6n',NULL),
('1byTDaqS91rBnWJlv$n_yW',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('1byTDaqS91rBnWJlv$n_yt','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nm$e','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nm10','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nm2B',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('1byTDaqS91rBnWJlv$nm5e','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nm6r','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nm7E','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nm7d',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('1byTDaqS91rBnWJlv$nm9F','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nm9g','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmA0','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmAj','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmCV','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmCW','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmDB','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmGk','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmHr','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmIS','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmJJ','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmKL','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmLC','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmMw','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmQZ','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmSy','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmTD','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmW0','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmWh','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmXk','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmZR','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmaW','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmdJ','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmeL','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmeg','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmfx','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmg3','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmhs','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmj8','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmku','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmlz','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmmF','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmnC','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmoB','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmpw','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmrp','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nms7','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmsg','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmuz','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmwJ','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nmxs','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmyn','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nmzE','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nn0o','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nn1R','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nn3d','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nn4z','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nn54','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nn6$','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nn72','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nn82','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nn9n','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nnC3','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnCv',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('1byTDaqS91rBnWJlv$nnE_','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnHw','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnIo','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nnJP','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nnKl','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnMB','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nnMl','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nnNu','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnOd','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nnPu','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nnQb','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnRu','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnSA','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nnTt','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnU$','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('1byTDaqS91rBnWJlv$nnW1','0915 x 2134mm Rated','type','1wLdwMWef9Hww2kdw7k8Qz',NULL),
('1byTDaqS91rBnWJlv$nn_r','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nncb','0915 x 2134mm Exterior','type','2L2QwMVWbFL9Q96OMaMs_L',NULL),
('1byTDaqS91rBnWJlv$nndY','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nnfS','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nng6','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnhB','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1byTDaqS91rBnWJlv$nnj_','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnkx','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnu8','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnv2','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1byTDaqS91rBnWJlv$nnxF','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('1eHJakbVPEdf9cGdMXVBAY','0915 x 2134mm Rated','type','22aMihdMXDuAdLwdUbgArg',NULL),
('1oCmeD_UH0NAQ13DTKAKXn','M_Curtain Wall Sgl Glass','type','2FGndQyQH9xPemAXjm2f$Z',NULL),
('1qc5HjZvrCsga38tqxQ300',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ30a',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ31A',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ31p',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ33h',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ37H',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ39q',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Aw',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Bw',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3CZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3D8',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Do',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3EV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Et',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3FB',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Fk',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Gr',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3IA',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Jf',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3NB',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3NV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Ni',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3OJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Ow',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3SQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Sv',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Tp',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3U2',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3Uc',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3VC','1730 x 2134mm','type','0AKVVfLXL0kRiDX$FHdNm3',NULL),
('1qc5HjZvrCsga38tqxQ3mh',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3nV',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('1qc5HjZvrCsga38tqxQ3pF',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3pz',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3s2',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3sc',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3t3',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1qc5HjZvrCsga38tqxQ3yc',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen$k',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen04',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen0w',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen1x',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen2R',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen2j',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen52',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen5j',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen68',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen6c',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen8t',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen9f','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('1uDBQ9y7vCyxXlpVEuenA3',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenAk',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenCQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenD2',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenEg',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenFI',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenGc',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenHM',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenIv',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenJC',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenKk',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenPT',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenPz',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenQQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenRM',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenSy','305 x 215 x 813mm','type','0tIhQ6hmz02e5gznEed76w',NULL),
('1uDBQ9y7vCyxXlpVEuenVP',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuen_h',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenoS',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuentK',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuentX',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenuM',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenuo',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenv_',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenxC',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('1uDBQ9y7vCyxXlpVEuenyp',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2$FBrUmUz2c9e1OcADYm9P',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2$FBrUmUz2c9e1OcADYm9e','Glazed','type','2$FBrUmUz2c9e1OcADYmE9',NULL),
('2$FBrUmUz2c9e1OcADYm9f','Glazed','type','2$FBrUmUz2c9e1OcADYmEA',NULL),
('2$FBrUmUz2c9e1OcADYm9t','Glazed','type','2$FBrUmUz2c9e1OcADYmE8',NULL),
('2$FBrUmUz2c9e1OcADYm9u','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGLS',NULL),
('2$FBrUmUz2c9e1OcADYm9v','50 x 150mm','type','2$FBrUmUz2c9e1OcADYmEN',NULL),
('2$FBrUmUz2c9e1OcADYmDo',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2$FBrUmUz2c9e1OcADYmE3','50 x 150mm','type','3MOOG5txfDyunpNn2Iq93J',NULL),
('2$FBrUmUz2c9e1OcADYmE4','50 x 150mm','type','3MOOG5txfDyunpNn2Iq93I',NULL),
('2$FBrUmUz2c9e1OcADYmE5','50 x 150mm','type','3MOOG5txfDyunpNn2Iq93J',NULL),
('2$FBrUmUz2c9e1OcADYmE6','50 x 150mm','type','2$FBrUmUz2c9e1OcADYmEF',NULL),
('2$FBrUmUz2c9e1OcADYmE7','50 x 150mm','type','2$FBrUmUz2c9e1OcADYmE0',NULL),
('2$FBrUmUz2c9e1OcADYmIu',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2$FBrUmUz2c9e1OcADYmJg',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2$FBrUmUz2c9e1OcADYmJo',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2$FBrUmUz2c9e1OcADYmOc',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2$FBrUmUz2c9e1OcADYmrb',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2$FBrUmUz2c9e1OcADYmxP',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2$FBrUmUz2c9e1OcADYnGH',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2$FBrUmUz2c9e1OcADYnGh',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2$FBrUmUz2c9e1OcADYnHZ',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2$FBrUmUz2c9e1OcADYnvN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2$FBrUmUz2c9e1OcADYnyN',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2$JMvrgrHFRuiT5gJ_sd3A','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd3o',NULL),
('2$JMvrgrHFRuiT5gJ_sd3D','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0c',NULL),
('2$JMvrgrHFRuiT5gJ_sd8v',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2$JMvrgrHFRuiT5gJ_sduX','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0v',NULL),
('2$JMvrgrHFRuiT5gJ_sdug','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd3q',NULL),
('2$JMvrgrHFRuiT5gJ_sdui','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd$J',NULL),
('2$JMvrgrHFRuiT5gJ_sduj','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd$G',NULL),
('2$JMvrgrHFRuiT5gJ_sduk','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd3t',NULL),
('2$JMvrgrHFRuiT5gJ_sdul','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd3P',NULL),
('25QVeOxmX9DQEpjA0wx7Nd','305 x 215 x 813mm','type','0tIhQ6hmz02e5gznEed76w',NULL),
('2DTT9YtR97ouE$uc7qP6$$','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('2DTT9YtR97ouE$uc7qP6$m','600mm Depth','type','15GvxaFFP5KQVS8XmchyRK',NULL),
('2DTT9YtR97ouE$uc7qP63t','600mm Depth','type','2DTT9YtR97ouE$uc7qP6Cx',NULL),
('2DTT9YtR97ouE$uc7qP6CI','600mm Depth','type','2DTT9YtR97ouE$uc7qP6BE',NULL),
('2DTT9YtR97ouE$uc7qP6H9','1200mm','type','2DTT9YtR97ouE$uc7qP6uX',NULL),
('2DTT9YtR97ouE$uc7qP6HA','600mm Depth','type','0XzzF06f1DFxwXeJdUwm5j',NULL),
('2DTT9YtR97ouE$uc7qP6HM','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('2DTT9YtR97ouE$uc7qP6HN','600mm Depth','type','1zIOBm1v98Vws$Ery53PRT',NULL),
('2DTT9YtR97ouE$uc7qP6K1','1200mm','type','2DTT9YtR97ouE$uc7qP6uX',NULL),
('2DTT9YtR97ouE$uc7qP6K2','600mm Depth','type','0teSNAI3z8MBfmJCNM2$C1',NULL),
('2DTT9YtR97ouE$uc7qP6K4','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('2DTT9YtR97ouE$uc7qP6K5','600mm Depth','type','3n49qtu0HEhw_XNrkPYY7X',NULL),
('2DTT9YtR97ouE$uc7qP6N3','600mm Depth','type','2DTT9YtR97ouE$uc7qP6MW',NULL),
('2DTT9YtR97ouE$uc7qP6Ng','1200mm','type','2DTT9YtR97ouE$uc7qP6uX',NULL),
('2DTT9YtR97ouE$uc7qP6Nh','600mm Depth','type','2lYlP8zPf5M9G039Y0MCPV',NULL),
('2DTT9YtR97ouE$uc7qP6Ni','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('2DTT9YtR97ouE$uc7qP6Nj','600mm Depth','type','3XawQkNATA8fkoffP$HL_X',NULL),
('2DTT9YtR97ouE$uc7qP6Or','600mm Depth','type','2DTT9YtR97ouE$uc7qP64v',NULL),
('2DTT9YtR97ouE$uc7qP6T5','600mm Depth','type','2DTT9YtR97ouE$uc7qP67f',NULL),
('2DTT9YtR97ouE$uc7qP6VE','600mm Depth','type','2DTT9YtR97ouE$uc7qP673',NULL),
('2DTT9YtR97ouE$uc7qP6Wv','600mm','type','2DTT9YtR97ouE$uc7qP6Wo',NULL),
('2DTT9YtR97ouE$uc7qP6XW','900mm','type','1SQLbC3mvDSRTwJTq$y13L',NULL),
('2DTT9YtR97ouE$uc7qP6rr','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('2DTT9YtR97ouE$uc7qP6tE','600mm Depth','type','2DTT9YtR97ouE$uc7qP6_F',NULL),
('2DTT9YtR97ouE$uc7qP6uW','600mm Depth','type','2DTT9YtR97ouE$uc7qP6uY',NULL),
('2DTT9YtR97ouE$uc7qP6ul','1200mm','type','2DTT9YtR97ouE$uc7qP6uX',NULL),
('2DTT9YtR97ouE$uc7qP6uy','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('2DTT9YtR97ouE$uc7qP6uz','600mm Depth','type','1RoGjeBNX3Ch$v68kFgvbC',NULL),
('2DTT9YtR97ouE$uc7qP6wc','900mm','type','1SQLbC3mvDSRTwJTq$y13L',NULL),
('2DTT9YtR97ouE$uc7qP6wd','600mm Depth','type','2DTT9YtR97ouE$uc7qP6Zg',NULL),
('2DTT9YtR97ouE$uc7qP6xP','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('2DTT9YtR97ouE$uc7qP6xQ','600mm Depth','type','1m_wUGDmD2IfP0bN7gTITv',NULL),
('2DTT9YtR97ouE$uc7qP6xR','1200mm','type','2DTT9YtR97ouE$uc7qP6uX',NULL),
('2DTT9YtR97ouE$uc7qP6xS','600mm Depth','type','0K2utcVG1DmvM4xg4A0ZqT',NULL),
('2DTT9YtR97ouE$uc7qP6xr','1200mm','type','2DTT9YtR97ouE$uc7qP6uX',NULL),
('2DTT9YtR97ouE$uc7qP6xs','600mm Depth','type','0WzDe8I016ghXH$pk$a$Xq',NULL),
('2H9Xpd9Nf1Uu7_jFnBZWSx','1830 x 2134mm Exterior','type','00oIB50mr4w9_Ibp_iDTnS',NULL),
('2NHD_$8fb3ZexljM$wSStT','M_Curtain Wall Dbl Chain Link','type','1JoDLZoyf4C9zKCATbgzHb',NULL),
('2SWDWvyzTBj94icMzGSSWq','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoNP',NULL),
('2Xm8mTFlXE_vTXaS55sSG0',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSGG',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSGR',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSGi',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSIT',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSIX',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSIf',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSIn',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSIw',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSJM',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSJU',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSJi',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSJq',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSJy',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSKd',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSKh',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSKp',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSLf',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSLz',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSOT',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSOx',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSPQ',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSPe',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSPy',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSQq',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSRu',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSYP',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2Xm8mTFlXE_vTXaS55sSaL',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2Xm8mTFlXE_vTXaS55sSc4',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sScC',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sScI',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSca',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sScj',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sScm',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sScx',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSdD',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sSmh',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2Xm8mTFlXE_vTXaS55sSnt',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)');
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('2Xm8mTFlXE_vTXaS55sSoO',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2Xm8mTFlXE_vTXaS55sT6X',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sT6f',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sT6n',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sT6x',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sT7B',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sT7T',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sT7e',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Xm8mTFlXE_vTXaS55sT7y',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2Ynk$BaAz6sA1QNF3FzSDF',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2_TmT90dD0x8tJSTjyTb0F',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb0N',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb0V',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb0d',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb0r',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb16',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb1G',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb1X',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb1p',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb24',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb2C',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb2j',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb2p',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb2x',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb33',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb3U',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb3z',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb43',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb4B',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb4J',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb4R',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb53',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb5B',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb5V',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb5d',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb5l',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb5t',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb5x',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb63',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb6B',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb6J',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb6R',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb6p',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb6x',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb7F',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb7N',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb7T',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb7_',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb7b',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb7h',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb9J',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb9c',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb9k',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb9q',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTb9v',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbAF',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbAJ',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbAt',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbAx',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbC6',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbCE',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbCK',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbCO',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbCn',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbCv',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbD1',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbDS',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbDb',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbDj',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbDn',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbE7',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbEH',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbEf',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbF3',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbFN',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbFV',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbFZ',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbFh',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbFx',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbM8',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2_TmT90dD0x8tJSTjyTbNo',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2_TmT90dD0x8tJSTjyTbO4',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbOA',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbOI',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbOp',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbOx',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbP3',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbPl',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbPt',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbQ1',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbQ9',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbQH',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbQP',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbQj',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbQr',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbQz',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbRL',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbRT',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbRb',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbRj',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbRr',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbRx',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbS3',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbSN',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbSh',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbT2',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbTL',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbTQ',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbTZ',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbTe',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbTm',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbU8',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbUG',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbUY',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbUe',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbUm',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbV6',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTbVb',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTc$U',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTc$e',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTc3Q',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTc3k',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTc3x',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcDV',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcKD',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcKy',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcL0',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcLe',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcOG',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcOb',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2_TmT90dD0x8tJSTjyTcOj',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2_TmT90dD0x8tJSTjyTcOr',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcPM',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcTt',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcTv',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcXg',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2_TmT90dD0x8tJSTjyTc_T',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2_TmT90dD0x8tJSTjyTc_u',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcco',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2_TmT90dD0x8tJSTjyTcfu',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2_TmT90dD0x8tJSTjyTcgj',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2_TmT90dD0x8tJSTjyTckN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2_TmT90dD0x8tJSTjyTclP',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2_TmT90dD0x8tJSTjyTcsQ',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2_TmT90dD0x8tJSTjyTcuF',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2_TmT90dD0x8tJSTjyTcwx',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2cDwFtdqL6M96IeSv7p8G0','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gf',NULL),
('2cDwFtdqL6M96IeSv7p8G1','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Ge',NULL),
('2cDwFtdqL6M96IeSv7p8G2','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd08',NULL),
('2cDwFtdqL6M96IeSv7p8G3','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0W',NULL),
('2cDwFtdqL6M96IeSv7p8G4','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Ge',NULL),
('2cDwFtdqL6M96IeSv7p8G5','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gf',NULL),
('2cDwFtdqL6M96IeSv7p8G6','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gf',NULL),
('2cDwFtdqL6M96IeSv7p8G7','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gf',NULL),
('2cDwFtdqL6M96IeSv7p8GG','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7p8GH','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0u',NULL),
('2cDwFtdqL6M96IeSv7p8GI','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0u',NULL),
('2cDwFtdqL6M96IeSv7p8GJ','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0u',NULL),
('2cDwFtdqL6M96IeSv7p8GK','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7p8GL','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7p8GM','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7p8GN','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7p8GO','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gh',NULL),
('2cDwFtdqL6M96IeSv7p8GP','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gh',NULL),
('2cDwFtdqL6M96IeSv7p8GQ','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gh',NULL),
('2cDwFtdqL6M96IeSv7p8GR','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gg',NULL),
('2cDwFtdqL6M96IeSv7p8GS','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0X',NULL),
('2cDwFtdqL6M96IeSv7p8GT','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0t',NULL),
('2cDwFtdqL6M96IeSv7p8GU','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gg',NULL),
('2cDwFtdqL6M96IeSv7p8GV','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8Gh',NULL),
('2cDwFtdqL6M96IeSv7p8Gi','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0u',NULL),
('2cDwFtdqL6M96IeSv7p8Gj','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0u',NULL),
('2cDwFtdqL6M96IeSv7p8JW','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0d',NULL),
('2cDwFtdqL6M96IeSv7p8J_','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0a',NULL),
('2cDwFtdqL6M96IeSv7p8Jm','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0Y',NULL),
('2cDwFtdqL6M96IeSv7p8Jn','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0Y',NULL),
('2cDwFtdqL6M96IeSv7p8Jo','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0Y',NULL),
('2cDwFtdqL6M96IeSv7p8Jp','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0Z',NULL),
('2cDwFtdqL6M96IeSv7p8Jq','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0d',NULL),
('2cDwFtdqL6M96IeSv7p8Js','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0b',NULL),
('2cDwFtdqL6M96IeSv7p8Jt','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0Y',NULL),
('2cDwFtdqL6M96IeSv7p8Ju','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0a',NULL),
('2cDwFtdqL6M96IeSv7p8Jw','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0a',NULL),
('2cDwFtdqL6M96IeSv7p8Jy','Glazed','type','2$JMvrgrHFRuiT5gJ_sd0a',NULL),
('2cDwFtdqL6M96IeSv7p8e0','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOo',NULL),
('2cDwFtdqL6M96IeSv7p8e2','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOp',NULL),
('2cDwFtdqL6M96IeSv7p8eK','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOA',NULL),
('2cDwFtdqL6M96IeSv7p8eL','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOB',NULL),
('2cDwFtdqL6M96IeSv7p8eM','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGN8',NULL),
('2cDwFtdqL6M96IeSv7p8eQ','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGO8',NULL),
('2cDwFtdqL6M96IeSv7p8eR','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGO9',NULL),
('2cDwFtdqL6M96IeSv7p8hY','Glazed','type','2j55VthSj3Lu0J6fyrpGOt',NULL),
('2cDwFtdqL6M96IeSv7p8ha','Glazed','type','2j55VthSj3Lu0J6fyrpGOs',NULL),
('2cDwFtdqL6M96IeSv7p8hu','Glazed','type','2j55VthSj3Lu0J6fyrpGNB',NULL),
('2cDwFtdqL6M96IeSv7p8hw','Glazed','type','2j55VthSj3Lu0J6fyrpGOn',NULL),
('2cDwFtdqL6M96IeSv7p8i$','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOu',NULL),
('2cDwFtdqL6M96IeSv7p8iW','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGO1',NULL),
('2cDwFtdqL6M96IeSv7p8iX','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGO2',NULL),
('2cDwFtdqL6M96IeSv7p8iY','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGO3',NULL),
('2cDwFtdqL6M96IeSv7p8iZ','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOy',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('2cDwFtdqL6M96IeSv7p8i_','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGO$',NULL),
('2cDwFtdqL6M96IeSv7p8ia','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGO5',NULL),
('2cDwFtdqL6M96IeSv7p8ib','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGO6',NULL),
('2cDwFtdqL6M96IeSv7p8ic','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGO7',NULL),
('2cDwFtdqL6M96IeSv7p8id','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGO0',NULL),
('2cDwFtdqL6M96IeSv7p8iy','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOz',NULL),
('2cDwFtdqL6M96IeSv7p8iz','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGO_',NULL),
('2cDwFtdqL6M96IeSv7p8x0','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xJ',NULL),
('2cDwFtdqL6M96IeSv7p8x1','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xi',NULL),
('2cDwFtdqL6M96IeSv7p8x2','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xj',NULL),
('2cDwFtdqL6M96IeSv7p8x4','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xN',NULL),
('2cDwFtdqL6M96IeSv7p8x5','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xG',NULL),
('2cDwFtdqL6M96IeSv7p8x6','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xH',NULL),
('2cDwFtdqL6M96IeSv7p8x7','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xI',NULL),
('2cDwFtdqL6M96IeSv7p8x8','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xR',NULL),
('2cDwFtdqL6M96IeSv7p8x9','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xK',NULL),
('2cDwFtdqL6M96IeSv7p8xA','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xL',NULL),
('2cDwFtdqL6M96IeSv7p8xB','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xM',NULL),
('2cDwFtdqL6M96IeSv7p8xD','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xO',NULL),
('2cDwFtdqL6M96IeSv7p8xE','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xP',NULL),
('2cDwFtdqL6M96IeSv7p8xF','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xQ',NULL),
('2cDwFtdqL6M96IeSv7p9EH','Glazed','type','2cDwFtdqL6M96IeSv7p8xe',NULL),
('2cDwFtdqL6M96IeSv7p9EJ','Glazed','type','2cDwFtdqL6M96IeSv7p8xf',NULL),
('2cDwFtdqL6M96IeSv7p9EN','Glazed','type','2cDwFtdqL6M96IeSv7p8xl',NULL),
('2cDwFtdqL6M96IeSv7p9EQ','Glazed','type','2cDwFtdqL6M96IeSv7p8xk',NULL),
('2cDwFtdqL6M96IeSv7p9Ej','Glazed','type','2cDwFtdqL6M96IeSv7p8xg',NULL),
('2cDwFtdqL6M96IeSv7p9El','Glazed','type','2cDwFtdqL6M96IeSv7p8xh',NULL),
('2cDwFtdqL6M96IeSv7p9Er','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xa',NULL),
('2cDwFtdqL6M96IeSv7p9Et','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xb',NULL),
('2cDwFtdqL6M96IeSv7p9F8','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xS',NULL),
('2cDwFtdqL6M96IeSv7p9F9','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xT',NULL),
('2cDwFtdqL6M96IeSv7p9FA','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xU',NULL),
('2cDwFtdqL6M96IeSv7p9FB','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8xV',NULL),
('2cDwFtdqL6M96IeSv7p9FF','50 x 150mm','type','2cDwFtdqL6M96IeSv7p8x3',NULL),
('2cDwFtdqL6M96IeSv7p9GS',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2cDwFtdqL6M96IeSv7pBl0','Glazed','type','2j55VthSj3Lu0J6fyrpGOj',NULL),
('2cDwFtdqL6M96IeSv7pBl7','Glazed','type','2j55VthSj3Lu0J6fyrpGOi',NULL),
('2cDwFtdqL6M96IeSv7pBu$','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0t',NULL),
('2cDwFtdqL6M96IeSv7pBu1','Glazed','type','2j55VthSj3Lu0J6fyrpMZo',NULL),
('2cDwFtdqL6M96IeSv7pBu2','Glazed','type','2j55VthSj3Lu0J6fyrpMZp',NULL),
('2cDwFtdqL6M96IeSv7pBu3','Glazed','type','2j55VthSj3Lu0J6fyrpMZp',NULL),
('2cDwFtdqL6M96IeSv7pBu5','Glazed','type','2j55VthSj3Lu0J6fyrpMW7',NULL),
('2cDwFtdqL6M96IeSv7pBu7','Glazed','type','2j55VthSj3Lu0J6fyrpMW0',NULL),
('2cDwFtdqL6M96IeSv7pBu9','Glazed','type','2j55VthSj3Lu0J6fyrpMXN',NULL),
('2cDwFtdqL6M96IeSv7pBuD','Glazed','type','2j55VthSj3Lu0J6fyrpMXM',NULL),
('2cDwFtdqL6M96IeSv7pBuF','Glazed','type','2j55VthSj3Lu0J6fyrpMXM',NULL),
('2cDwFtdqL6M96IeSv7pBuG','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZx',NULL),
('2cDwFtdqL6M96IeSv7pBuH','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZx',NULL),
('2cDwFtdqL6M96IeSv7pBuI','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXO',NULL),
('2cDwFtdqL6M96IeSv7pBuJ','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXP',NULL),
('2cDwFtdqL6M96IeSv7pBuM','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMW9',NULL),
('2cDwFtdqL6M96IeSv7pBuN','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZw',NULL),
('2cDwFtdqL6M96IeSv7pBuO','Glazed','type','2j55VthSj3Lu0J6fyrpMXH',NULL),
('2cDwFtdqL6M96IeSv7pBuQ','Glazed','type','2j55VthSj3Lu0J6fyrpMW1',NULL),
('2cDwFtdqL6M96IeSv7pBuR','Glazed','type','2j55VthSj3Lu0J6fyrpMW2',NULL),
('2cDwFtdqL6M96IeSv7pBuS','Glazed','type','2j55VthSj3Lu0J6fyrpMZo',NULL),
('2cDwFtdqL6M96IeSv7pBuT','Glazed','type','2j55VthSj3Lu0J6fyrpMXG',NULL),
('2cDwFtdqL6M96IeSv7pBuU','Glazed','type','2j55VthSj3Lu0J6fyrpMXG',NULL),
('2cDwFtdqL6M96IeSv7pBuV','Glazed','type','2j55VthSj3Lu0J6fyrpMXG',NULL),
('2cDwFtdqL6M96IeSv7pBuW','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXR',NULL),
('2cDwFtdqL6M96IeSv7pBuY','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMWB',NULL),
('2cDwFtdqL6M96IeSv7pBuZ','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMW4',NULL),
('2cDwFtdqL6M96IeSv7pBua','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZq',NULL),
('2cDwFtdqL6M96IeSv7pBub','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXQ',NULL),
('2cDwFtdqL6M96IeSv7pBuc','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXQ',NULL),
('2cDwFtdqL6M96IeSv7pBud','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXQ',NULL),
('2cDwFtdqL6M96IeSv7pBue','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMWA',NULL),
('2cDwFtdqL6M96IeSv7pBuf','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZq',NULL),
('2cDwFtdqL6M96IeSv7pBug','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZr',NULL),
('2cDwFtdqL6M96IeSv7pBuh','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZr',NULL),
('2cDwFtdqL6M96IeSv7pBui','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXP',NULL),
('2cDwFtdqL6M96IeSv7pBuj','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXP',NULL),
('2cDwFtdqL6M96IeSv7pBul','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMW9',NULL),
('2cDwFtdqL6M96IeSv7pBun','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMW5',NULL),
('2cDwFtdqL6M96IeSv7pBuo','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMW6',NULL),
('2cDwFtdqL6M96IeSv7pBup','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7pBuq','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXK',NULL),
('2cDwFtdqL6M96IeSv7pBur','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXK',NULL),
('2cDwFtdqL6M96IeSv7pBus','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXK',NULL),
('2cDwFtdqL6M96IeSv7pBut','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXL',NULL),
('2cDwFtdqL6M96IeSv7pBuu','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZs',NULL),
('2cDwFtdqL6M96IeSv7pBuv','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZt',NULL),
('2cDwFtdqL6M96IeSv7pBuw','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZt',NULL),
('2cDwFtdqL6M96IeSv7pBux','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZs',NULL),
('2cDwFtdqL6M96IeSv7pBuy','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd08',NULL),
('2cDwFtdqL6M96IeSv7pBv4','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7pBv8','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7pBv9','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7pBvB','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7pBvC','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7pBvD','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7pBvE','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7pBvF','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0E',NULL),
('2cDwFtdqL6M96IeSv7pBxn','Glazed','type','2j55VthSj3Lu0J6fyrpMZm',NULL),
('2cDwFtdqL6M96IeSv7pBxp','Glazed','type','2j55VthSj3Lu0J6fyrpMXM',NULL),
('2cDwFtdqL6M96IeSv7pBxr','Glazed','type','2j55VthSj3Lu0J6fyrpMZn',NULL),
('2cDwFtdqL6M96IeSv7pBxt','Glazed','type','2j55VthSj3Lu0J6fyrpMZn',NULL),
('2cDwFtdqL6M96IeSv7pBxu','Glazed','type','2j55VthSj3Lu0J6fyrpMZm',NULL),
('2d8HbdSu9Fr9Na0iagzL9I',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzLCc',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzLCq',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzLE6',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzLEY',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzLFW',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzM0z',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzM3L',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzM3O',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzM3Q',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzM3R',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzM6G',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzM6H',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzM6J',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzM6M',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMAQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMBX',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMBv',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMFt',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMIP',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMJK',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMJq',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMKd',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMM0',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMOV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMPG',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMPy',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMQQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMRO',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMUE','305 x 215 x 813mm','type','0tIhQ6hmz02e5gznEed76w',NULL),
('2d8HbdSu9Fr9Na0iagzMVx',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMWO',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMWk',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMXd',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMZ1',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMZX',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMZt',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMb4',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMgL',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMgr',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMhD',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMhq',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMik',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMj3',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMn1',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMnT',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMnt',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMp8',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMtx',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMv4',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMvg',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMvy',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMwD',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMxf',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMzc',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzMzv',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzN0q',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzN1Q',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzN2h',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzN3Y',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzN3q',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNAO','600mm Depth','type','2d8HbdSu9Fr9Na0iagzNEZ',NULL),
('2d8HbdSu9Fr9Na0iagzNHH',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNIO',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNLT',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNMs',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNTo',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNaJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNap',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNbi',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNcO',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNcu',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNeV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNf4',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNf5',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNf6',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNf7',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNfW',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNfX',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNfY',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNfZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNhh','305 x 215 x 813mm','type','0tIhQ6hmz02e5gznEed76w',NULL),
('2d8HbdSu9Fr9Na0iagzNl3',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNlQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNm3',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNmi',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNr1',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNrZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNt_',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNwL',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNx$',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNxT',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzNyk',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeG6',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeHi',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeI6',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeJi',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeMO',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeNi',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeWA',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeWM',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeXq',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)');
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('2d8HbdSu9Fr9Na0iagzeYA',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeYV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeYj',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagze_2',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagze_k',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzebc',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzebo',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeck',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzedK',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzedd',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzees',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzegD',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzehs',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeiO',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeig',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzejJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzekj',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzel4',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzemr',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeo5',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzepj',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzerG',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzerk',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzes9',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzese',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzetc',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeuS',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeum',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzev4',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzevc',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzex8',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzex9',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzexA',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzexB',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeyJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeyg',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzeyx',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2d8HbdSu9Fr9Na0iagzez5',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2g$QZpOGbBUxSNx_ZgxG1w','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxG25','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxG7q','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxG8P','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxGCP','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJ$f','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJ4E','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4a',NULL),
('2g$QZpOGbBUxSNx_ZgxJ7o','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4a',NULL),
('2g$QZpOGbBUxSNx_ZgxJ7w','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4a',NULL),
('2g$QZpOGbBUxSNx_ZgxJH$','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4l',NULL),
('2g$QZpOGbBUxSNx_ZgxJHX','Glazed','type','2g$QZpOGbBUxSNx_ZgxJ4F',NULL),
('2g$QZpOGbBUxSNx_ZgxJHZ','Glazed','type','2g$QZpOGbBUxSNx_ZgxJ4F',NULL),
('2g$QZpOGbBUxSNx_ZgxJH_','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4w',NULL),
('2g$QZpOGbBUxSNx_ZgxJHg','Glazed','type','2g$QZpOGbBUxSNx_ZgxJ7p',NULL),
('2g$QZpOGbBUxSNx_ZgxJHq','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4b',NULL),
('2g$QZpOGbBUxSNx_ZgxJHr','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4W',NULL),
('2g$QZpOGbBUxSNx_ZgxJHs','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4r',NULL),
('2g$QZpOGbBUxSNx_ZgxJHt','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4k',NULL),
('2g$QZpOGbBUxSNx_ZgxJHu','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4N',NULL),
('2g$QZpOGbBUxSNx_ZgxJHv','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4N',NULL),
('2g$QZpOGbBUxSNx_ZgxJHw','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4W',NULL),
('2g$QZpOGbBUxSNx_ZgxJHx','50 x 150mm','type','2g$QZpOGbBUxSNx_ZgxJ4$',NULL),
('2g$QZpOGbBUxSNx_ZgxJHz','Glazed','type','2g$QZpOGbBUxSNx_ZgxJ7p',NULL),
('2g$QZpOGbBUxSNx_ZgxJK2',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2g$QZpOGbBUxSNx_ZgxJOk',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2g$QZpOGbBUxSNx_ZgxJQB',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2g$QZpOGbBUxSNx_ZgxJf0',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2g$QZpOGbBUxSNx_ZgxJgQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2g$QZpOGbBUxSNx_ZgxJhH',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2g$QZpOGbBUxSNx_ZgxJk0','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJl5','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJnH','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJoj','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJps','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJqZ','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJrM','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJs2','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJsp','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJtw','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJu4','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJvL','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJw0','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJxR','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJyK','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2g$QZpOGbBUxSNx_ZgxJz3','1735 x 1000mm','type','0r5hdZqg160vKYVB8J45_E',NULL),
('2j55VthSj3Lu0J6fyrpG$a',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpG09',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2j55VthSj3Lu0J6fyrpG40','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRz',NULL),
('2j55VthSj3Lu0J6fyrpG41','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGR_',NULL),
('2j55VthSj3Lu0J6fyrpG42','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGR$',NULL),
('2j55VthSj3Lu0J6fyrpG43','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRu',NULL),
('2j55VthSj3Lu0J6fyrpG44','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGR1',NULL),
('2j55VthSj3Lu0J6fyrpG45','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGR2',NULL),
('2j55VthSj3Lu0J6fyrpG46','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGR3',NULL),
('2j55VthSj3Lu0J6fyrpG47','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRy',NULL),
('2j55VthSj3Lu0J6fyrpG49','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGR6',NULL),
('2j55VthSj3Lu0J6fyrpG4A','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGR7',NULL),
('2j55VthSj3Lu0J6fyrpG4B','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGR0',NULL),
('2j55VthSj3Lu0J6fyrpG4W','Glazed','type','2j55VthSj3Lu0J6fyrpGOG',NULL),
('2j55VthSj3Lu0J6fyrpG4X','Glazed','type','2j55VthSj3Lu0J6fyrpGOG',NULL),
('2j55VthSj3Lu0J6fyrpG4Y','Glazed','type','2j55VthSj3Lu0J6fyrpGOG',NULL),
('2j55VthSj3Lu0J6fyrpG4Z','Glazed','type','2j55VthSj3Lu0J6fyrpGOH',NULL),
('2j55VthSj3Lu0J6fyrpG4_','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRx',NULL),
('2j55VthSj3Lu0J6fyrpG4a','Glazed','type','2j55VthSj3Lu0J6fyrpGOM',NULL),
('2j55VthSj3Lu0J6fyrpG4b','Glazed','type','2j55VthSj3Lu0J6fyrpGON',NULL),
('2j55VthSj3Lu0J6fyrpG4c','Glazed','type','2j55VthSj3Lu0J6fyrpGON',NULL),
('2j55VthSj3Lu0J6fyrpG4d','Glazed','type','2j55VthSj3Lu0J6fyrpGOM',NULL),
('2j55VthSj3Lu0J6fyrpG4e','Glazed','type','2j55VthSj3Lu0J6fyrpGOK',NULL),
('2j55VthSj3Lu0J6fyrpG4g','Glazed','type','2j55VthSj3Lu0J6fyrpGOL',NULL),
('2j55VthSj3Lu0J6fyrpG4i','Glazed','type','2j55VthSj3Lu0J6fyrpGOS',NULL),
('2j55VthSj3Lu0J6fyrpG4k','Glazed','type','2j55VthSj3Lu0J6fyrpGOT',NULL),
('2j55VthSj3Lu0J6fyrpG4m','Glazed','type','2j55VthSj3Lu0J6fyrpGOS',NULL),
('2j55VthSj3Lu0J6fyrpG4o','Glazed','type','2j55VthSj3Lu0J6fyrpGOS',NULL),
('2j55VthSj3Lu0J6fyrpG4q','Glazed','type','2j55VthSj3Lu0J6fyrpGRb',NULL),
('2j55VthSj3Lu0J6fyrpG4s','Glazed','type','2j55VthSj3Lu0J6fyrpGRa',NULL),
('2j55VthSj3Lu0J6fyrpG4u','Glazed','type','2j55VthSj3Lu0J6fyrpGRa',NULL),
('2j55VthSj3Lu0J6fyrpG4w','Glazed','type','2j55VthSj3Lu0J6fyrpGRb',NULL),
('2j55VthSj3Lu0J6fyrpG4y','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRv',NULL),
('2j55VthSj3Lu0J6fyrpG4z','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRw',NULL),
('2j55VthSj3Lu0J6fyrpG5$','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRg',NULL),
('2j55VthSj3Lu0J6fyrpG50','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRY',NULL),
('2j55VthSj3Lu0J6fyrpG51','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRY',NULL),
('2j55VthSj3Lu0J6fyrpG52','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRY',NULL),
('2j55VthSj3Lu0J6fyrpG53','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRZ',NULL),
('2j55VthSj3Lu0J6fyrpG54','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRe',NULL),
('2j55VthSj3Lu0J6fyrpG55','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRf',NULL),
('2j55VthSj3Lu0J6fyrpG56','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRf',NULL),
('2j55VthSj3Lu0J6fyrpG57','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRe',NULL),
('2j55VthSj3Lu0J6fyrpG58','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOO',NULL),
('2j55VthSj3Lu0J6fyrpG59','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOP',NULL),
('2j55VthSj3Lu0J6fyrpG5A','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOC',NULL),
('2j55VthSj3Lu0J6fyrpG5B','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOD',NULL),
('2j55VthSj3Lu0J6fyrpG5C','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRW',NULL),
('2j55VthSj3Lu0J6fyrpG5D','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRW',NULL),
('2j55VthSj3Lu0J6fyrpG5E','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRW',NULL),
('2j55VthSj3Lu0J6fyrpG5F','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRX',NULL),
('2j55VthSj3Lu0J6fyrpG5G','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRk',NULL),
('2j55VthSj3Lu0J6fyrpG5H','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRl',NULL),
('2j55VthSj3Lu0J6fyrpG5I','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRl',NULL),
('2j55VthSj3Lu0J6fyrpG5J','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRk',NULL),
('2j55VthSj3Lu0J6fyrpG5K','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRd',NULL),
('2j55VthSj3Lu0J6fyrpG5L','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRd',NULL),
('2j55VthSj3Lu0J6fyrpG5M','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOU',NULL),
('2j55VthSj3Lu0J6fyrpG5N','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOV',NULL),
('2j55VthSj3Lu0J6fyrpG5O','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRj',NULL),
('2j55VthSj3Lu0J6fyrpG5P','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRj',NULL),
('2j55VthSj3Lu0J6fyrpG5Q','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRc',NULL),
('2j55VthSj3Lu0J6fyrpG5R','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRd',NULL),
('2j55VthSj3Lu0J6fyrpG5S','Glazed','type','2j55VthSj3Lu0J6fyrpGOI',NULL),
('2j55VthSj3Lu0J6fyrpG5T','Glazed','type','2j55VthSj3Lu0J6fyrpGOJ',NULL),
('2j55VthSj3Lu0J6fyrpG5U','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOU',NULL),
('2j55VthSj3Lu0J6fyrpG5V','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRi',NULL),
('2j55VthSj3Lu0J6fyrpG5X','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOE',NULL),
('2j55VthSj3Lu0J6fyrpG5Y','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOF',NULL),
('2j55VthSj3Lu0J6fyrpG5Z','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRh',NULL),
('2j55VthSj3Lu0J6fyrpG5_','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRg',NULL),
('2j55VthSj3Lu0J6fyrpG5q','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRg',NULL),
('2j55VthSj3Lu0J6fyrpG5r','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRg',NULL),
('2j55VthSj3Lu0J6fyrpG5s','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRg',NULL),
('2j55VthSj3Lu0J6fyrpG5t',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpG5u','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRg',NULL),
('2j55VthSj3Lu0J6fyrpG5v','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRg',NULL),
('2j55VthSj3Lu0J6fyrpG5w','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRg',NULL),
('2j55VthSj3Lu0J6fyrpG5x','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRg',NULL),
('2j55VthSj3Lu0J6fyrpG5y','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOQ',NULL),
('2j55VthSj3Lu0J6fyrpG5z','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOR',NULL),
('2j55VthSj3Lu0J6fyrpG7W','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRB',NULL),
('2j55VthSj3Lu0J6fyrpG7X','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGR4',NULL),
('2j55VthSj3Lu0J6fyrpG7Y','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGR5',NULL),
('2j55VthSj3Lu0J6fyrpG7a','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRo',NULL),
('2j55VthSj3Lu0J6fyrpG7b','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRp',NULL),
('2j55VthSj3Lu0J6fyrpG7c','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGR9',NULL),
('2j55VthSj3Lu0J6fyrpG7d','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRA',NULL),
('2j55VthSj3Lu0J6fyrpG7f','Glazed','type','2j55VthSj3Lu0J6fyrpGRm',NULL),
('2j55VthSj3Lu0J6fyrpG7h','Glazed','type','2j55VthSj3Lu0J6fyrpGRn',NULL),
('2j55VthSj3Lu0J6fyrpG7j','Glazed','type','2j55VthSj3Lu0J6fyrpGRs',NULL),
('2j55VthSj3Lu0J6fyrpG7l','Glazed','type','2j55VthSj3Lu0J6fyrpGRt',NULL),
('2j55VthSj3Lu0J6fyrpG7n','Glazed','type','2j55VthSj3Lu0J6fyrpGRq',NULL),
('2j55VthSj3Lu0J6fyrpG7p','Glazed','type','2j55VthSj3Lu0J6fyrpGRr',NULL),
('2j55VthSj3Lu0J6fyrpG7s',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpG7t',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpGFZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2j55VthSj3Lu0J6fyrpGLI',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpGQ0','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOF',NULL),
('2j55VthSj3Lu0J6fyrpGQ1','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOD',NULL),
('2j55VthSj3Lu0J6fyrpGQ2',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpGQ3',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpGQ6','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOC',NULL),
('2j55VthSj3Lu0J6fyrpGQ7','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOE',NULL),
('2j55VthSj3Lu0J6fyrpGQ8','Glazed','type','2j55VthSj3Lu0J6fyrpGOH',NULL),
('2j55VthSj3Lu0J6fyrpGQ9','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRi',NULL),
('2j55VthSj3Lu0J6fyrpGQA','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRX',NULL),
('2j55VthSj3Lu0J6fyrpGQB','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRZ',NULL),
('2j55VthSj3Lu0J6fyrpGQC','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOE',NULL),
('2j55VthSj3Lu0J6fyrpGQD','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOF',NULL),
('2j55VthSj3Lu0J6fyrpGQE','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOD',NULL),
('2j55VthSj3Lu0J6fyrpGQF','Glazed','type','2j55VthSj3Lu0J6fyrpGOT',NULL),
('2j55VthSj3Lu0J6fyrpGQG','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOR',NULL),
('2j55VthSj3Lu0J6fyrpGQJ','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOC',NULL),
('2j55VthSj3Lu0J6fyrpGQK','Glazed','type','2j55VthSj3Lu0J6fyrpGOL',NULL),
('2j55VthSj3Lu0J6fyrpGQL','Glazed','type','2j55VthSj3Lu0J6fyrpGOJ',NULL),
('2j55VthSj3Lu0J6fyrpGQM','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRc',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('2j55VthSj3Lu0J6fyrpGQN','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOP',NULL),
('2j55VthSj3Lu0J6fyrpGQO','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRh',NULL),
('2j55VthSj3Lu0J6fyrpGQP','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRh',NULL),
('2j55VthSj3Lu0J6fyrpGQQ','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRh',NULL),
('2j55VthSj3Lu0J6fyrpGQR','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRh',NULL),
('2j55VthSj3Lu0J6fyrpGQS','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRh',NULL),
('2j55VthSj3Lu0J6fyrpGQT','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRh',NULL),
('2j55VthSj3Lu0J6fyrpGQU','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRh',NULL),
('2j55VthSj3Lu0J6fyrpGQV','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGRh',NULL),
('2j55VthSj3Lu0J6fyrpGQy',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpGR8',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpGXk',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpGuc',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpH1B',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpH1c',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpH3v',NULL,'layer_set',NULL,'Compound Ceiling:ACT 600 x 600mm Grid'),
('2j55VthSj3Lu0J6fyrpHCf',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2j55VthSj3Lu0J6fyrpHL7',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpHP0',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpHP3',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2j55VthSj3Lu0J6fyrpHPO',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpHPR',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2j55VthSj3Lu0J6fyrpHPa',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpHPd',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2j55VthSj3Lu0J6fyrpHVD',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2j55VthSj3Lu0J6fyrpHVf',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2j55VthSj3Lu0J6fyrpHVu',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2j55VthSj3Lu0J6fyrpHVz',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpHWZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpHX3',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpHaa',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpHcf',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpHdv',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpHeM',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2j55VthSj3Lu0J6fyrpHf8',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2j55VthSj3Lu0J6fyrpHkY','Glazed','type','2d8HbdSu9Fr9Na0iagzNY_',NULL),
('2j55VthSj3Lu0J6fyrpHkZ','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYw',NULL),
('2j55VthSj3Lu0J6fyrpHl$','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiT',NULL),
('2j55VthSj3Lu0J6fyrpHl0','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYv',NULL),
('2j55VthSj3Lu0J6fyrpHl1','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYv',NULL),
('2j55VthSj3Lu0J6fyrpHl2','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYx',NULL),
('2j55VthSj3Lu0J6fyrpHl3','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiT',NULL),
('2j55VthSj3Lu0J6fyrpHl4','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYv',NULL),
('2j55VthSj3Lu0J6fyrpHl5','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYv',NULL),
('2j55VthSj3Lu0J6fyrpHl6','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYv',NULL),
('2j55VthSj3Lu0J6fyrpHl7','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYv',NULL),
('2j55VthSj3Lu0J6fyrpHl8','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYu',NULL),
('2j55VthSj3Lu0J6fyrpHl9','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYu',NULL),
('2j55VthSj3Lu0J6fyrpHlA','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYu',NULL),
('2j55VthSj3Lu0J6fyrpHlB','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYu',NULL),
('2j55VthSj3Lu0J6fyrpHlC','Glazed','type','2d8HbdSu9Fr9Na0iagzNY_',NULL),
('2j55VthSj3Lu0J6fyrpHlD','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYw',NULL),
('2j55VthSj3Lu0J6fyrpHlE','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYu',NULL),
('2j55VthSj3Lu0J6fyrpHlF','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYu',NULL),
('2j55VthSj3Lu0J6fyrpHlG','Glazed','type','2d8HbdSu9Fr9Na0iagzNY$',NULL),
('2j55VthSj3Lu0J6fyrpHlI','Glazed','type','2d8HbdSu9Fr9Na0iagzNY$',NULL),
('2j55VthSj3Lu0J6fyrpHlK','Glazed','type','2d8HbdSu9Fr9Na0iagzNY$',NULL),
('2j55VthSj3Lu0J6fyrpHlM','Glazed','type','2d8HbdSu9Fr9Na0iagzNY$',NULL),
('2j55VthSj3Lu0J6fyrpHlO','Glazed','type','2d8HbdSu9Fr9Na0iagzNY$',NULL),
('2j55VthSj3Lu0J6fyrpHlQ','Glazed','type','2d8HbdSu9Fr9Na0iagzNY$',NULL),
('2j55VthSj3Lu0J6fyrpHlS','50 x 150mm','type','2d8HbdSu9Fr9Na0iagzNYx',NULL),
('2j55VthSj3Lu0J6fyrpHlT','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiV',NULL),
('2j55VthSj3Lu0J6fyrpHlU','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiO',NULL),
('2j55VthSj3Lu0J6fyrpHlW',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2j55VthSj3Lu0J6fyrpHl_','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiT',NULL),
('2j55VthSj3Lu0J6fyrpHla','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiO',NULL),
('2j55VthSj3Lu0J6fyrpHlb','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiT',NULL),
('2j55VthSj3Lu0J6fyrpHlc','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiT',NULL),
('2j55VthSj3Lu0J6fyrpHld','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiT',NULL),
('2j55VthSj3Lu0J6fyrpHle','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiL',NULL),
('2j55VthSj3Lu0J6fyrpHlf','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiL',NULL),
('2j55VthSj3Lu0J6fyrpHlg','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiK',NULL),
('2j55VthSj3Lu0J6fyrpHlh','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiV',NULL),
('2j55VthSj3Lu0J6fyrpHli','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiQ',NULL),
('2j55VthSj3Lu0J6fyrpHlj','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiR',NULL),
('2j55VthSj3Lu0J6fyrpHlk','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiR',NULL),
('2j55VthSj3Lu0J6fyrpHll','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiK',NULL),
('2j55VthSj3Lu0J6fyrpHlm','Glazed','type','2j55VthSj3Lu0J6fyrpHiN',NULL),
('2j55VthSj3Lu0J6fyrpHlo','Glazed','type','2j55VthSj3Lu0J6fyrpHiM',NULL),
('2j55VthSj3Lu0J6fyrpHlp','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiQ',NULL),
('2j55VthSj3Lu0J6fyrpHlq','Glazed','type','2j55VthSj3Lu0J6fyrpHiM',NULL),
('2j55VthSj3Lu0J6fyrpHls','Glazed','type','2j55VthSj3Lu0J6fyrpHiN',NULL),
('2j55VthSj3Lu0J6fyrpHlu','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiT',NULL),
('2j55VthSj3Lu0J6fyrpHlv','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiT',NULL),
('2j55VthSj3Lu0J6fyrpHlw',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2j55VthSj3Lu0J6fyrpHly','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiT',NULL),
('2j55VthSj3Lu0J6fyrpHlz','50 x 150mm','type','2j55VthSj3Lu0J6fyrpHiT',NULL),
('2j55VthSj3Lu0J6fyrpKqw',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2j55VthSj3Lu0J6fyrpKr9',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2j55VthSj3Lu0J6fyrpKrI',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('2j55VthSj3Lu0J6fyrpMKW','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML0',NULL),
('2j55VthSj3Lu0J6fyrpMKX','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML0',NULL),
('2j55VthSj3Lu0J6fyrpMKa','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML0',NULL),
('2j55VthSj3Lu0J6fyrpMKb','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML0',NULL),
('2j55VthSj3Lu0J6fyrpMKc','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML0',NULL),
('2j55VthSj3Lu0J6fyrpMKe','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML0',NULL),
('2j55VthSj3Lu0J6fyrpMKf','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML0',NULL),
('2j55VthSj3Lu0J6fyrpMKg','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML0',NULL),
('2j55VthSj3Lu0J6fyrpMKh','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML0',NULL),
('2j55VthSj3Lu0J6fyrpMKk','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML3',NULL),
('2j55VthSj3Lu0J6fyrpMKl','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMLy',NULL),
('2j55VthSj3Lu0J6fyrpM_H',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpMcm',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpMcn',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpMco',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpMe0','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXO',NULL),
('2j55VthSj3Lu0J6fyrpMe1','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMW4',NULL),
('2j55VthSj3Lu0J6fyrpMe2','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMW6',NULL),
('2j55VthSj3Lu0J6fyrpMe8','Glazed','type','2j55VthSj3Lu0J6fyrpMW2',NULL),
('2j55VthSj3Lu0J6fyrpMeF','Glazed','type','2j55VthSj3Lu0J6fyrpMW0',NULL),
('2j55VthSj3Lu0J6fyrpMf4','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML3',NULL),
('2j55VthSj3Lu0J6fyrpMf5','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMLy',NULL),
('2j55VthSj3Lu0J6fyrpMf6','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0t',NULL),
('2j55VthSj3Lu0J6fyrpMfB','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd08',NULL),
('2j55VthSj3Lu0J6fyrpMia','50 x 150mm','type','2j55VthSj3Lu0J6fyrpML3',NULL),
('2j55VthSj3Lu0J6fyrpMib','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMLy',NULL),
('2j55VthSj3Lu0J6fyrpMic','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd0t',NULL),
('2j55VthSj3Lu0J6fyrpMih','50 x 150mm','type','2$JMvrgrHFRuiT5gJ_sd08',NULL),
('2j55VthSj3Lu0J6fyrpMlW','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMZw',NULL),
('2j55VthSj3Lu0J6fyrpMlX','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXR',NULL),
('2j55VthSj3Lu0J6fyrpMlY','50 x 150mm','type','2j55VthSj3Lu0J6fyrpMXL',NULL),
('2j55VthSj3Lu0J6fyrpMle','Glazed','type','2j55VthSj3Lu0J6fyrpMXH',NULL),
('2j55VthSj3Lu0J6fyrpMll','Glazed','type','2j55VthSj3Lu0J6fyrpMXN',NULL),
('2j55VthSj3Lu0J6fyrpMm$','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOe',NULL),
('2j55VthSj3Lu0J6fyrpMm_','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOl',NULL),
('2j55VthSj3Lu0J6fyrpMmq','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOq',NULL),
('2j55VthSj3Lu0J6fyrpMmr','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGNA',NULL),
('2j55VthSj3Lu0J6fyrpMmy','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOv',NULL),
('2j55VthSj3Lu0J6fyrpMmz','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGOw',NULL),
('2j55VthSj3Lu0J6fyrpMqO',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2j55VthSj3Lu0J6fyrpN4I',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('2j55VthSj3Lu0J6fyrpNIB',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpNMZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpNPq',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpNVn',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpNWZ',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2j55VthSj3Lu0J6fyrpNYB',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2j55VthSj3Lu0J6fyrpNZF',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2j55VthSj3Lu0J6fyrpNiV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpNju',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('2j55VthSj3Lu0J6fyrpNkx',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('2j55VthSj3Lu0J6fyrpNme','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNnT',NULL),
('2j55VthSj3Lu0J6fyrpNmi','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNmX',NULL),
('2j55VthSj3Lu0J6fyrpNmj','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNmY',NULL),
('2j55VthSj3Lu0J6fyrpNmk','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNmZ',NULL),
('2j55VthSj3Lu0J6fyrpNml','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNnS',NULL),
('2j55VthSj3Lu0J6fyrpNmm','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNmb',NULL),
('2j55VthSj3Lu0J6fyrpNmn','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNmc',NULL),
('2j55VthSj3Lu0J6fyrpNmo','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNmd',NULL),
('2j55VthSj3Lu0J6fyrpNmp','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNmW',NULL),
('2j55VthSj3Lu0J6fyrpNyL','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNma',NULL),
('2npc3NmjfD5ww0inxb$I4v','600mm Depth','type','0tIhQ6hmz02e5gznEed5T1',NULL),
('2npc3NmjfD5ww0inxb$IGm','600mm Depth','type','0tIhQ6hmz02e5gznEed5T4',NULL),
('2npc3NmjfD5ww0inxb$IHf','1170mm','type','2npc3NmjfD5ww0inxb$IG0',NULL),
('2npc3NmjfD5ww0inxb$IIx','600mm Depth','type','1WxvZRhNH0OPt6rkEt3QdO',NULL),
('2npc3NmjfD5ww0inxb$IRQ','600mm Depth','type','1WxvZRhNH0OPt6rkEt3Qb9',NULL),
('2npc3NmjfD5ww0inxb$IW5','1100mm','type','1SQLbC3mvDSRTwJTq$y14T',NULL),
('2npc3NmjfD5ww0inxb$Ied','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('2npc3NmjfD5ww0inxb$IfW','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('2npc3NmjfD5ww0inxb$IhY','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('2npc3NmjfD5ww0inxb$Iie','1100mm','type','1SQLbC3mvDSRTwJTq$y14T',NULL),
('2npc3NmjfD5ww0inxb$IlD','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('2pPEn8O4PC1ONxy12aUhrG','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfyYI',NULL),
('2rYzycbvf66xRydQGFbjyk',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('2rYzycbvf66xRydQGFbjyx',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('348KPNAQj6j9Mw1vBTeOz8','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('35QeWibpT4DfyH3NIf2mGD','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2mHI','0915 x 2134mm Rated','type','0WVawUZqDAexxcyFb43QR_',NULL),
('35QeWibpT4DfyH3NIf2mJK','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2mOF','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2mOc','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2mPA','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2mQM','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2mR5','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2mS8','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2mTr','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2mVx','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2n$O','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2n09','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2n1I','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2n25','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2n3I','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2n4J','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2n5C','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2n6z','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2n7C','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2n92','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nA4','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nB7','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nCI','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nDz','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nG0','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nHB','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nIt','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nKz','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nLm','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nMH','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nNu','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nOv','0865 x 1500mm','type','3QZM8asyXBR9VRzB6nM4Ev',NULL),
('35QeWibpT4DfyH3NIf2nRq','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('35QeWibpT4DfyH3NIf2nSp','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nTY','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nVW','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nWf','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nXy','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nYS','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nbp','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2ncB','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nds','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nez','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nf$','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2ngM','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2njx','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nk$','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nl2','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2no0','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2npj','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nqk','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nrl','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nsN','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2nuL','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nvC','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nxi','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2nyh',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('35QeWibpT4DfyH3NIf2nzB','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2o$C',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('35QeWibpT4DfyH3NIf2o03','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2o1m','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2o3Q','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2o3X','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2o5b','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2o5n',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('35QeWibpT4DfyH3NIf2o7O','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2o7X','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2o87',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('35QeWibpT4DfyH3NIf2oAY','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2oBp','0915 x 2134mm Rated','type','1wLdwMWef9Hww2kdw7k8Qz',NULL),
('35QeWibpT4DfyH3NIf2oC0','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2oDt','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2oEe','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2oFr','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2oNE','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2oNd','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2oWQ','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2oXS','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2oXr','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2obk','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2odN','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2ogt','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2ohQ','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2oil','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2oj8','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2ojX','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2olL','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2olz','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2ouF','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2ovI','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2sGN','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2sIn','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('35QeWibpT4DfyH3NIf2sJ8','0915 x 2134mm','type','0a$4i4OMXCg8_Q9lLoRGv8',NULL),
('35QeWibpT4DfyH3NIf2sUZ','1830 x 2134mm','type','0nidKzqU93UvYAvQkDBjEC',NULL),
('3Egy$LBd99weR14rW4be1y',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4be20',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4beCt',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4beUB',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4beVZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4beYh',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4beZB',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4beZu',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4beb8',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4begU',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4begp',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4behd',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bejm',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bek1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4belq',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bemN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4benO',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4beoS',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4berU',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4besj',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4betD',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4beyi',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bezE',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bf7_',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bfG0',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfH3',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfJ2',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfOX',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfSm',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfXX',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfai',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfey',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfgK',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfgx',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfhJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfkt',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bflr',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfms',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bfpN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bftQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bftm',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bfu5',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bfv$',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bg4I',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bg4m',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bg63',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bg7s',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bg80',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bg9L',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bg9z',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bgAa',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bgCx',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bgDx',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bgEV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bgF$',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgL1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgLl',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgQB',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgRo',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgUU',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgZj',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgaI',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgbX',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bge1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bggK',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bghB',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgjv',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bglf',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bgmK',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgpF',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgrG',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bgtU',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgtm',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bguN',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bgvK',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgw1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bgxC',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bgzG',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bm23',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bm4S',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bm4Y',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bm76',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bmD_',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bmEA',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmGX',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmNa',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmO0',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmPx',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmUv',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmVi',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmWa',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmY_',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmby',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bmdQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmgP',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bmhi',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bmnW',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bmq4',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmu5',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmvZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bmzE',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bn0F',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bn2g',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bn4R',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bn6b',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bn9P',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnA9',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnBv',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnCE',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bnDZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bnHa',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bnId',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnKP',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bnLH',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bnPB',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnW1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnYG',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bnaP',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bncr',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bng5',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnhK',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnjb',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnkT',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnmH',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnoc',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnqi',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bnqq',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bnr3',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bnti',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bnvV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bnvZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bnwn',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bny6',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bnzq',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bo02',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4boCk',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4boE9',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4boFN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4boGz',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)');
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3Egy$LBd99weR14rW4boI1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4boIX',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4boM2',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4boOJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4boQY',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4boRO',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4boRx',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4boWr',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4boXd',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bo_Z',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bocT',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bod7',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bodv',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bofD',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4boo7',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4boqm',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4borL',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4borw',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4botA',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bow4',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bp2W',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bp4J',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bp4_',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bp6q',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bp7c',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bp9D',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpCq',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpD_',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpF7',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpG3',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpGn',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bpHZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bpIE',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bpJN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpLA',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpNc',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpOG',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpQ7',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpR0',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpVj',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpXN',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bpZt',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bp_M',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('3Egy$LBd99weR14rW4bpcU',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bpeQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpfF',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpig',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpkz',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bpo0',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bppS',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpqV',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpst',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bptd',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bpwZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bpxF',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bpxr',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bq$2',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bq30',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bq6o',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bq7p',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bq8w',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bqDY',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqEC',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqMM',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqN_',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqRu',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqT5',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqUb',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqVN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqVs',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqX1',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bq_P',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqa4',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqch',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqee',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqfO',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqgM',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bqi4',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bqjZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bqkD',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bqkN',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bqlE',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bqli',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bqlt',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bqms',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqow',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqpl',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqqu',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqt2',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqui',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bqvO',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqwo',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bqyj',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4br0g',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3Egy$LBd99weR14rW4br7V',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3Egy$LBd99weR14rW4br8v',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brB1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brCk',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brDa',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brDp',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brES',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3Egy$LBd99weR14rW4brHV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4brHd',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4brJj',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4brLm',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brMa',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4brPD',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brRZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brSx',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brTP',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brUK',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brV3',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4brVp',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4brWy',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bram',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brbh',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4brfr',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4brgb',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4brn5',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brno',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bro_',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4broi',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brq5',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brqG',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brrF',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brrb',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brsL',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4brt4',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bru4',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brxf',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4brzp',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bs0u',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bs9V',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bsAa',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bsB3',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bsCG',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bsF6',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3Egy$LBd99weR14rW4bsGX',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bsHk',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bsKP',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bsLu',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bsMN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bsUQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bsZ6',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bs_8',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bsar',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bsbO',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bsfV',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bsfy',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bsg7',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4bsgX',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bshb',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bsiq',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bskc',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bsu_',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bszE',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bszJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3Egy$LBd99weR14rW4bt$Z',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bt02',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bt0o',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bt2T',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bt4f',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bt6T',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bt7_',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bt8K',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bt8q',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bt9I',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btAE',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btB1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btCm',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btFU',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btPv',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btYz',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bt_K',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btcE',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btfN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bthN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btip',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btkJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btla',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btmg',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4bto8',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btp5',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btp_',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3Egy$LBd99weR14rW4btxe',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Egy$LBd99weR14rW4btzv',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3Ftw9Fm$X4cRgPiOBJf$$K','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJf$0C','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJf$0U','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJf$4M','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJf$WI','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJf$_l','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJf$a$','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJf$bS','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJf$gb','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJf$j$','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJf$pd','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJf$zW','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfy1T','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfy78','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3Ftw9Fm$X4cRgPiOBJfy7x','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfyAI','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfyAv','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfyCK','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfyCd','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfyHI','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfyIU','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfyLi','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfyM9','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfyPk','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfyQ1','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfyQi','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfySm','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfyWo','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfyXf','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfyZO','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfyYG',NULL),
('3Ftw9Fm$X4cRgPiOBJfyZP','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfyYI',NULL),
('3Ftw9Fm$X4cRgPiOBJfyeQ','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfyjK','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfyjl','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfykA','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfykl','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfypP','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfywd','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3Ftw9Fm$X4cRgPiOBJfyy2','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3Ftw9Fm$X4cRgPiOBJfyzp','8370-001300','type','3Ftw9Fm$X4cRgPiOBJfybS',NULL),
('3HTaABdDX3C9_tlUJXtk_j',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwA3e',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwA4P',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwA89',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwABT',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwAEs',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwAF2',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3LbNSBzHHBSuzhUUvuwAJL',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwALs',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwAOJ',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwARp',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwASm',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwATn',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwAVf',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwAYU',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwAbw',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwAes',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwB08',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwB0x',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwB1J',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwB4_',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwB6c',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwB87',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwB8Q',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBA0',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBBW',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBCD',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBCx',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBD2',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBEV',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBEp',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBG4',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBLq',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBTL',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBTv',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBVB',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBVu',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBWM',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBYQ',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBdQ',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwBiP',NULL,'layer_set',NULL,'Basic Wall:Exterior - Insul Panel on Mtl. Stud'),
('3LbNSBzHHBSuzhUUvuwC5I',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwC91',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCCT',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCD9',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCHk',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCJ1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCLj',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCO7',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCWA',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCXe',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCiE',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCii',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCjY',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCk3',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCoN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCp6',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCtX',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCuu',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCwj',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCyP',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwCzq',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwD4n',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwD9l',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDBy',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDG3',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDJl',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDK4',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDNA',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDT4',NULL,'layer_set',NULL,'Basic Wall:Interior - Rated 1-HR (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDUC',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDX4',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDal',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDh_',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDo1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDqB',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDrR',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwDxk',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEXt',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwE_B',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEaV',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEcT',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEd0',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEdu',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEej',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEi_',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEka',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEqR',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEr5',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEsr',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEug',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEvJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEwL',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEyX',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwEz8',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwF0B',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3LbNSBzHHBSuzhUUvuwF1K',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3LbNSBzHHBSuzhUUvuwF3G',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwF59',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwF8b',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFBY',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFDy',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFEe',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFFJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFIB',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFJB',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFMn',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFOf',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFPO',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFU_',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFXR',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3LbNSBzHHBSuzhUUvuwF_3',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFe1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFhT',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFjP',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFks',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFla',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFmj',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFp2',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFpd',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFvR',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFxs',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LbNSBzHHBSuzhUUvuwFzQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3LjuaIy0TB9BYwqsSadrQS','M_Curtain Wall Sgl Glass','type','3sR_Qadl53jQTDmh2uYlfD',NULL),
('3MOOG5txfDyunpNn2Iq92Y','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKZ',NULL),
('3MOOG5txfDyunpNn2Iq92_','Glazed','type','2j55VthSj3Lu0J6fyrpGKW',NULL),
('3MOOG5txfDyunpNn2Iq92a','50 x 150mm','type','2$FBrUmUz2c9e1OcADYmEB',NULL),
('3MOOG5txfDyunpNn2Iq92r','Glazed','type','2j55VthSj3Lu0J6fyrpGKX',NULL),
('3MOOG5txfDyunpNn2Iq92t','Glazed','type','2j55VthSj3Lu0J6fyrpGKY',NULL),
('3MOOG5txfDyunpNn2Iq93Q','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKb',NULL),
('3MOOG5txfDyunpNn2Iq93R','50 x 150mm','type','2j55VthSj3Lu0J6fyrpGKa',NULL),
('3MOOG5txfDyunpNn2Iq96S','50 x 150mm','type','2$FBrUmUz2c9e1OcADYm9q',NULL),
('3MOOG5txfDyunpNn2Iq96T','50 x 150mm','type','2$FBrUmUz2c9e1OcADYmE1',NULL),
('3MOOG5txfDyunpNn2Iq96V','50 x 150mm','type','3MOOG5txfDyunpNn2Iq96I',NULL),
('3MOOG5txfDyunpNn2Iq9N7',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3MOOG5txfDyunpNn2Iq9PZ','Glazed','type','2j55VthSj3Lu0J6fyrpNnU',NULL),
('3MOOG5txfDyunpNn2Iq9Pc','Glazed','type','2j55VthSj3Lu0J6fyrpNnV',NULL),
('3MOOG5txfDyunpNn2Iq9Q2','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNmf',NULL),
('3MOOG5txfDyunpNn2Iq9Q4','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNmh',NULL),
('3MOOG5txfDyunpNn2Iq9Q5','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNmg',NULL),
('3MOOG5txfDyunpNn2Iq9QA','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNnQ',NULL),
('3MOOG5txfDyunpNn2Iq9QC','50 x 150mm','type','2j55VthSj3Lu0J6fyrpNnR',NULL),
('3MOOG5txfDyunpNn2Iq9QO','Glazed','type','2j55VthSj3Lu0J6fyrpNnO',NULL),
('3MOOG5txfDyunpNn2Iq9QQ','Glazed','type','2j55VthSj3Lu0J6fyrpNnP',NULL),
('3MRX_PUGr4wgL_4GZvANLF','Mirror 600mm x 900mm','type','197mqEVor8ZRDjVbXCpoHh',NULL),
('3NhaIUfh12PAdrGa$S3w05',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3w3B',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3x$I',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3x2Y',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3x3H',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xBP',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xEc',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xF8',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3NhaIUfh12PAdrGa$S3xFl',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3NhaIUfh12PAdrGa$S3xHV',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xIC',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xKL',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xT1',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xUm',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xWu',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xYT',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xZS',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xZm',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xcZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xec',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xgh',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xkv',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xln',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xok',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3NhaIUfh12PAdrGa$S3xpR',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (152 mm Stud)'),
('3NhaIUfh12PAdrGa$S3xqK',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xqt',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xte',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xu3',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)');
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3NhaIUfh12PAdrGa$S3xyW',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3xzd',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3y$J',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3y1U',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3y2v',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3y3B',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3y91',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yAc',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yCB',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yD$',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yDL',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yDY',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yIx',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yWN',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yXR',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yZI',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3y_H',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3ycL',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3ye4',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yh0',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yjE',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3ymK',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3ypg',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3ytQ',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3yyL',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3z$N',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3z6Y',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3zCJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3NhaIUfh12PAdrGa$S3zDw',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3NhaIUfh12PAdrGa$S3zOf',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('3NhaIUfh12PAdrGa$S3zQk',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3NhaIUfh12PAdrGa$S3zS8',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3NhaIUfh12PAdrGa$S3zU9',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3NhaIUfh12PAdrGa$S3zWi',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3zXe',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3zYs',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3zZI',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3z_T',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3za5',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3zeI',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3zgZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('3NhaIUfh12PAdrGa$S3zh$',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('3NhaIUfh12PAdrGa$S3ziK',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3zk_',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('3NhaIUfh12PAdrGa$S3zmB',NULL,'layer_set',NULL,'Basic Wall:Interior - Plumbing (152mm Stud)'),
('3NhaIUfh12PAdrGa$S3zm_',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3zoK',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3zpa',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3zt9',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3NhaIUfh12PAdrGa$S3zuw',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3bkZ8t9ef5YvmFg77LM8me','610mm','type','3bkZ8t9ef5YvmFg77LMMCW',NULL),
('3bkZ8t9ef5YvmFg77LM8ql','600mm Depth','type','0tIhQ6hmz02e5gznEed5T6',NULL),
('3bkZ8t9ef5YvmFg77LM8uM','600mm Depth','type','2DTT9YtR97ouE$uc7qP6TF',NULL),
('3bkZ8t9ef5YvmFg77LM8zj','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('3bkZ8t9ef5YvmFg77LM9$D','900mm','type','31yFFLsLX6DRe2b2vEcKPl',NULL),
('3bkZ8t9ef5YvmFg77LM92_','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('3bkZ8t9ef5YvmFg77LM96h','915mm','type','3bkZ8t9ef5YvmFg77LMM$I',NULL),
('3bkZ8t9ef5YvmFg77LM98x','600mm Depth','type','2DTT9YtR97ouE$uc7qP6f7',NULL),
('3bkZ8t9ef5YvmFg77LM9Et','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('3bkZ8t9ef5YvmFg77LM9K6','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('3bkZ8t9ef5YvmFg77LM9Pz','1270mm','type','1SQLbC3mvDSRTwJTq$y14f',NULL),
('3bkZ8t9ef5YvmFg77LM9TC','600mm Depth','type','2DTT9YtR97ouE$uc7qP6gK',NULL),
('3bkZ8t9ef5YvmFg77LM9ZF','600mm Depth','type','0tIhQ6hmz02e5gznEed5T9',NULL),
('3bkZ8t9ef5YvmFg77LM9e4','900mm','type','31yFFLsLX6DRe2b2vEcKPl',NULL),
('3bkZ8t9ef5YvmFg77LM9gG','600mm Depth','type','0tIhQ6hmz02e5gznEed5TA',NULL),
('3bkZ8t9ef5YvmFg77LM9lc','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('3bkZ8t9ef5YvmFg77LM9o1','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('3bkZ8t9ef5YvmFg77LM9rs','915mm','type','3bkZ8t9ef5YvmFg77LMM$I',NULL),
('3bkZ8t9ef5YvmFg77LM9ss','915mm','type','3bkZ8t9ef5YvmFg77LMM$I',NULL),
('3bkZ8t9ef5YvmFg77LMM1Y','600mm Depth','type','1SQLbC3mvDSRTwJTq$y10s',NULL),
('3bkZ8t9ef5YvmFg77LMM5J','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('3bkZ8t9ef5YvmFg77LMMBF','610mm','type','0tIhQ6hmz02e5gznEed4mH',NULL),
('3bkZ8t9ef5YvmFg77LMMDi','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('3bkZ8t9ef5YvmFg77LMMHd','600mm Depth','type','0tIhQ6hmz02e5gznEed5TD',NULL),
('3bkZ8t9ef5YvmFg77LMM_v','915mm','type','3bkZ8t9ef5YvmFg77LMM$I',NULL),
('3bkZ8t9ef5YvmFg77LMMif','1030mm','type','1SQLbC3mvDSRTwJTq$y17Z',NULL),
('3bkZ8t9ef5YvmFg77LMMnc','900mm','type','1SQLbC3mvDSRTwJTq$y13L',NULL),
('3by$bSHbH6$x3yk82f0I$k','.7112mm','type','3by$bSHbH6$x3yk82f0IYO',NULL),
('3by$bSHbH6$x3yk82f0I2l','900mm','type','31yFFLsLX6DRe2b2vEcKPl',NULL),
('3by$bSHbH6$x3yk82f0I6m','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('3by$bSHbH6$x3yk82f0IBn','600mm Depth','type','1WxvZRhNH0OPt6rkEt3QpT',NULL),
('3by$bSHbH6$x3yk82f0ICr','1030mm','type','1SQLbC3mvDSRTwJTq$y17Z',NULL),
('3by$bSHbH6$x3yk82f0IUq','762mm','type','3by$bSHbH6$x3yk82f0IVj',NULL),
('3by$bSHbH6$x3yk82f0IYn','.7112mm','type','3by$bSHbH6$x3yk82f0IYO',NULL),
('3by$bSHbH6$x3yk82f0If0','760mm','type','31yFFLsLX6DRe2b2vEcKPn',NULL),
('3by$bSHbH6$x3yk82f0IiY','900mm','type','31yFFLsLX6DRe2b2vEcKPl',NULL),
('3by$bSHbH6$x3yk82f0Iml','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('3by$bSHbH6$x3yk82f0Iuq','.7112mm','type','3by$bSHbH6$x3yk82f0IYO',NULL),
('3by$bSHbH6$x3yk82f0IxU','600mm Depth','type','1WxvZRhNH0OPt6rkEt3QqC',NULL),
('3by$bSHbH6$x3yk82f0JGT','760mm','type','31yFFLsLX6DRe2b2vEcKPn',NULL),
('3by$bSHbH6$x3yk82f0JLo','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('3by$bSHbH6$x3yk82f0JRR','1170mm','type','3by$bSHbH6$x3yk82f0JK4',NULL),
('3eIXtbz01CQuZOCQ8qhuxf','M_Curtain Wall Dbl Chain Link','type','1JoDLZoyf4C9zKCATbgzHb',NULL),
('3hFASGLp16R9rTEID60JMl','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfyYG',NULL),
('3lmrkmjnnA7OcfIKaqMV1h',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('3lmrkmjnnA7OcfIKaqMV2d',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3lmrkmjnnA7OcfIKaqMV6L',NULL,'layer_set',NULL,'Compound Ceiling:Gypsum Board'),
('3lmrkmjnnA7OcfIKaqMV6S',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3o5ntlA212uQCF0q6eQsZI','M_Curtain Wall Dbl Glass','type','0wVQHnm0X3VAMJpmE2$CXh',NULL),
('3oW9gJq9r2lAqJ5$UC5OEe','8370-001420','type','3Ftw9Fm$X4cRgPiOBJfydk',NULL),
('3pms57Ad5AVAb74jf4yKW4',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKWf',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKX8',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKXm',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKYG',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKZb','0915 x 2134mm','type','32P7ymuk1AoAxSJinuUtzt',NULL),
('3pms57Ad5AVAb74jf4yKbh',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKcH',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKcm',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKdj',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKeD',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKeZ',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKgf',NULL,'layer_set',NULL,'Basic Wall:Interior - Partition (92mm Stud)'),
('3pms57Ad5AVAb74jf4yKh$',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKi$',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKjK',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKjX',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKl4',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKlH',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKli',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKnX',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKo0',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKob',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKp9',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKqY',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKrd',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKrp',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3pms57Ad5AVAb74jf4yKsy',NULL,'layer_set',NULL,'Basic Wall:Interior - Furring (38 mm Stud)'),
('3qpE7fVkr8dRZ2wfCc6tS_',NULL,'layer_set',NULL,'Basic Wall:Interior - Toilet Partition (25mm)'),
('3qpE7fVkr8dRZ2wfCc6tU4',NULL,'layer_set',NULL,'Basic Wall:Interior - Toilet Partition (25mm)'),
('3qpE7fVkr8dRZ2wfCc6tWA','0865 x 1500mm','type','3QZM8asyXBR9VRzB6nM4Ev',NULL),
('3qpE7fVkr8dRZ2wfCc6tjC','0865 x 1500mm','type','3QZM8asyXBR9VRzB6nM4Ev',NULL),
('3qpE7fVkr8dRZ2wfCc6tnB',NULL,'layer_set',NULL,'Basic Wall:Interior - Toilet Partition (25mm)'),
('3qpE7fVkr8dRZ2wfCc6tnc',NULL,'layer_set',NULL,'Basic Wall:Interior - Toilet Partition (25mm)'),
('3qpE7fVkr8dRZ2wfCc6tpH','0865 x 1500mm','type','0I1TlZ_mzE9OUG81Lrs1KP',NULL),
('3qpE7fVkr8dRZ2wfCc6tpI',NULL,'layer_set',NULL,'Basic Wall:Interior - Toilet Partition (25mm)'),
('3qpE7fVkr8dRZ2wfCc6tpJ',NULL,'layer_set',NULL,'Basic Wall:Interior - Toilet Partition (25mm)'),
('3qpE7fVkr8dRZ2wfCc6tqA',NULL,'layer_set',NULL,'Basic Wall:Interior - Toilet Partition (25mm)'),
('3qpE7fVkr8dRZ2wfCc6trC',NULL,'layer_set',NULL,'Basic Wall:Interior - Toilet Partition (25mm)'),
('3qpE7fVkr8dRZ2wfCc6tsf','0865 x 1500mm','type','0I1TlZ_mzE9OUG81Lrs1KP',NULL),
('3qpE7fVkr8dRZ2wfCc6tut','0865 x 1500mm','type','3QZM8asyXBR9VRzB6nM4Ev',NULL),
('3qpE7fVkr8dRZ2wfCc6tw0','0865 x 1500mm','type','3QZM8asyXBR9VRzB6nM4Ev',NULL),
('3u7vgd6jz9GPxqYsAm2u8R','600mm Depth','type','3u7vgd6jz9GPxqYsAm2u42',NULL),
('3u7vgd6jz9GPxqYsAm2uF1','1360mm','type','1SQLbC3mvDSRTwJTq$y12R',NULL),
('3u7vgd6jz9GPxqYsAm2uWh','1270mm','type','1SQLbC3mvDSRTwJTq$y14f',NULL),
('3u7vgd6jz9GPxqYsAm2udl','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('3u7vgd6jz9GPxqYsAm2ufE','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('3u7vgd6jz9GPxqYsAm2ukB','600mm Depth','type','0tIhQ6hmz02e5gznEed5T5',NULL),
('3u7vgd6jz9GPxqYsAm2um8','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('3u7vgd6jz9GPxqYsAm2uoj','600mm','type','31yFFLsLX6DRe2b2vEcKMJ',NULL),
('3u7vgd6jz9GPxqYsAm2url','600mm Depth','type','0tIhQ6hmz02e5gznEed5TB',NULL),
('3u7vgd6jz9GPxqYsAm2uvH','1200mm','type','1SQLbC3mvDSRTwJTq$y14F',NULL),
('3u7vgd6jz9GPxqYsAm2xJA','600mm','type','3u7vgd6jz9GPxqYsAm2xMY',NULL),
('3u7vgd6jz9GPxqYsAm2xLd','600mm','type','3u7vgd6jz9GPxqYsAm2xMY',NULL),
('3u7vgd6jz9GPxqYsAm2xN1','600mm','type','3u7vgd6jz9GPxqYsAm2xMY',NULL),
('3u7vgd6jz9GPxqYsAm2xQg','1000mm','type','3bkZ8t9ef5YvmFg77LMK6c',NULL);
INSERT OR IGNORE INTO material_layers (layer_set_name,sequence,material_name,thickness_m,is_ventilated) VALUES
('Basic Wall:Interior - Toilet Partition (25mm)',0,'Laminate - Ivory, Matte',0.025,0),
('Basic Wall:Interior - Furring (38 mm Stud)',0,'Metal - Stud Layer',0.038,0),
('Basic Wall:Interior - Furring (38 mm Stud)',1,'Plasterboard',0.016,0),
('Basic Wall:Interior - Partition (92mm Stud)',0,'Plasterboard',0.016,0),
('Basic Wall:Interior - Partition (92mm Stud)',1,'Metal - Stud Layer',0.092,0),
('Basic Wall:Interior - Partition (92mm Stud)',2,'Plasterboard',0.016,0),
('Basic Wall:Exterior - Insul Panel on Mtl. Stud',0,'Insulation - Insulated Panel',0.042,0),
('Basic Wall:Exterior - Insul Panel on Mtl. Stud',1,'Metal - Firring',0.038,0),
('Basic Wall:Exterior - Insul Panel on Mtl. Stud',2,'Wood - Sheathing - plywood',0.019,0),
('Basic Wall:Exterior - Insul Panel on Mtl. Stud',3,'Metal - Stud Layer',0.152,0),
('Basic Wall:Exterior - Insul Panel on Mtl. Stud',4,'Plasterboard',0.016,0),
('Basic Wall:Interior - Furring (152 mm Stud)',0,'Metal - Stud Layer',0.152,0),
('Basic Wall:Interior - Furring (152 mm Stud)',1,'Plasterboard',0.016,0),
('Compound Ceiling:ACT 600 x 600mm Grid',0,'Default',0.03599999999999999,0),
('Compound Ceiling:ACT 600 x 600mm Grid',1,'Ceiling Tile 600 x 600',0.016,0),
('Compound Ceiling:Gypsum Board',0,'Metal - Stud Layer',0.045,0),
('Compound Ceiling:Gypsum Board',1,'Plasterboard',0.012,0),
('Basic Wall:Interior - Rated 1-HR (92mm Stud)',0,'Type-X Plasterboard',0.016,0),
('Basic Wall:Interior - Rated 1-HR (92mm Stud)',1,'Metal - Stud Layer',0.092,0),
('Basic Wall:Interior - Rated 1-HR (92mm Stud)',2,'Type-X Plasterboard',0.016,0),
('Basic Wall:Interior - Plumbing (152mm Stud)',0,'Plasterboard',0.016,0),
('Basic Wall:Interior - Plumbing (152mm Stud)',1,'Metal - Stud Layer',0.152,0),
('Basic Wall:Interior - Plumbing (152mm Stud)',2,'Plasterboard',0.016,0);
-- §PALETTE-TYPES END
-- §LEVELS BEGIN
-- Clinic_ARC.db — the source model's STOREYS as levels (bim-ootb prompts/SPEC_LEVELS_JOINS.md §1.5). Generated by modeller/tools/gen_level_patch.py — regenerate, do not hand-edit.
-- Source: Clinic_Architectural_IFC2x3.ifc   Generated: 2026-12-13   length unit -> m: 1.0   frame proof: 24 elements, median |dz| 2.22e-15 m
-- storey_elevation = the browser extractor's own table (dxf2bim/ifc_extract_core.js): GlobalId, Name, Elevation x unit, ObjectPlacement z (world, metres). Idempotent.
CREATE TABLE IF NOT EXISTS storey_elevation (guid TEXT PRIMARY KEY, name TEXT, elevation_attr_m REAL, placement_z_m REAL);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('3eM8WbY_59RR5TDWs3wwJR','TOF Footing',-1.0,-1.0);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('3eM8WbY_59RR5TDWs3wwJP','First Floor',-0.0,0.0);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('3eM8WbY_59RR5TDWs3wwJN','Second Floor',4.57,4.57);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('3eM8WbY_59RR5TDWs3wwJL','Roof - Main',9.25,9.25);
-- §LEVELS END
