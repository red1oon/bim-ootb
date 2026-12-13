-- HHS_ARC.db rel_aggregates — real IfcRelAggregates parent->child GUID pairs (§NOGEO_COMPOSE,
-- prompts/4D_SCHEDULE_PERFECTION.md Part B — Modeller port). Relationship-only, NO computed values:
-- composeGhostsFromAggregates() does the union-bbox math live from element_transforms at open.
-- Recovered VERBATIM from the source IFC's own IfcRelAggregates (same read as
-- extractIFCtoDB.py extract, the ONE implementation), filtered to this DB's 33 ghost
-- aggregate-parents (elements_meta rows with no element_transforms row).
-- Source: opensourceBIM_HHS_Office_architect.ifc (2096)   Generated: 2026-08-10 (ifcopenshell 0.8.4.post1)
-- Idempotent: CREATE IF NOT EXISTS + INSERT OR IGNORE on the (parent_guid,child_guid) PRIMARY KEY.

CREATE TABLE IF NOT EXISTS rel_aggregates (parent_guid TEXT NOT NULL, child_guid TEXT NOT NULL, PRIMARY KEY (parent_guid, child_guid));
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfzF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfv3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfv1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfv7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfv9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfv_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfvj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfu0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfu6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfu4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfu9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfus');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfu$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfua');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfuf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPful');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPftQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPftO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPftT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPft3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPft4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPftA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPftF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPftD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfts');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPftq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPftv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPft$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPftg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfte');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfs4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfs9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfso');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfss');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfst');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfs_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfs$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfse');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfsj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfro');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfru');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfr$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfry');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfra');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfre');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfri');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfrj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfq$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfql');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfqj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPfpc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_U');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_V');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_S');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_T');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_A');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_B');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_E');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_F');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_C');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_D');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_o');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzE','3XrBtx9eX7mQE6EqWHPe_p');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfzD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfzz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfzZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfzX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfzd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfzb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfzg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfzh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfze');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfzf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfzj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfyJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfd$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfda');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfde');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfdj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfcI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfcJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfcG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfcH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfcM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfcN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfcK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfcL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfcQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzC','3XrBtx9eX7mQE6EqWHPfcR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfzp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfyz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfyZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfyX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfyd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfya');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfyb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfyg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfck');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfcl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfci');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfcj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfbT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzo','3XrBtx9eX7mQE6EqWHPfb2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfzv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfb0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfb6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfb4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfb8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfb_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfby');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfba');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfbj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfa2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfa3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfa0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfa1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfa6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfa4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfa5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfa8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfa9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfao');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfap');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfam');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfan');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfas');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfar');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfax');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfau');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfav');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfa_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfay');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfac');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfab');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfag');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfah');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfae');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfak');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfai');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfaj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZ$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfZj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfY$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfYj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfX2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfX3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfX0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfX1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfX6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfX7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfX4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfX5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfX8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfX9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPfXp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPexj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPew6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPew8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPew9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfzu','3XrBtx9eX7mQE6EqWHPewn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPfz$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf69');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6F');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6D');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6p');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6n');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6t');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6r');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6x');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6v');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6Y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6Z');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6X');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6c');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6d');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6a');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6b');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6g');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6h');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6e');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6f');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6k');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6l');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6i');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf6j');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5I');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5J');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5G');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5H');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5M');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5N');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5K');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5L');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5Q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5R');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5O');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5P');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5U');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5V');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5S');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5T');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf52');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf53');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf50');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf51');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf56');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf57');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf54');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf55');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5A');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5B');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf58');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf59');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5E');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5C');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5D');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf5o');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfz_','3XrBtx9eX7mQE6EqWHPf4y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfyH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfyN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfyL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfyR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfyP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfyV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfyT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfy2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfy3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfy0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfy1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfy6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfyA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfc2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfc3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfc0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfc1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfc6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfc7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfc4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfc5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfc8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfc9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfco');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfct');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyG','3XrBtx9eX7mQE6EqWHPfcv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyE','3XrBtx9eX7mQE6EqWHPfyF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfyo','3XrBtx9eX7mQE6EqWHPfyp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfp3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfp8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfp9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfps');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfp_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfp$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfp2','3XrBtx9eX7mQE6EqWHPfpy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfpa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfo3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfo6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfo4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfos');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfow');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfo_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfoh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfof');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfol');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfn2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfn0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfn7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfn5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfno');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfn$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfnf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfni');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfm2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfm0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfm1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfm6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfm7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfm4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfm5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfm8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfm9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfms');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfm_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfm$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfma');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfme');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfml');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfmj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfln');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfls');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfl$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfly');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfld');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfla');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfle');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfll');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfli');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPflj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfk2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfk3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfk0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfk1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfk6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfk7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfk4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfk5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPfkA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPe_k');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPe_l');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPe_i');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPe_j');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPezI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPezJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPezG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPezH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPezM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPezN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPezK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfpd','3XrBtx9eX7mQE6EqWHPezL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfke');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfkj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfju');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfj$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfjZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfPK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfPL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfPQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPfPR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPe_I');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPe_J');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPe_G');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfkC','3XrBtx9eX7mQE6EqWHPe_H');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfjb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfjh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfjf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfjl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfjj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfi2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfi3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfi0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfi1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfi6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfi7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfi4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfi5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfi8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfi9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfio');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfir');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfix');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfi$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfiW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfid');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfib');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfih');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfif');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfik');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfil');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfii');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfij');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfh3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfh1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfh7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfh5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfh8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfh9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfht');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfh$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfha');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfhj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfg2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfg3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfg0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfg1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfg6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfg5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfg9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfg_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfg$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfge');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfgi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPff3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPff1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPff7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPff4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPff5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPff8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfft');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPff_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfff');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPffj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfe3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfe1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfe7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfe4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfe5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfe8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfe9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfep');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfem');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfen');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfes');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfet');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfer');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfew');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfex');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfev');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfe_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfe$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfey');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfez');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfec');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfed');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfea');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfeh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfee');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfef');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfek');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfel');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfei');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfej');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfd2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfd3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfd0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfd1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfd6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfd7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfds');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPfdu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$B');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$F');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$C');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$D');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$o');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$p');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$m');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$n');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$s');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfja','3XrBtx9eX7mQE6EqWHPe$t');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfX$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfXm','3XrBtx9eX7mQE6EqWHPfXe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfW1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfW7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfW5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfW9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfW_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfW$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfWj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfV$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfVj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfW0','3XrBtx9eX7mQE6EqWHPfUP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfU3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfU1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfU7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfU5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfU8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfU9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUU','3XrBtx9eX7mQE6EqWHPfUs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfU_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUt','3XrBtx9eX7mQE6EqWHPfUk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfUi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfT2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfT3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfT0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfT1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfT6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfT4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfT5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfT8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfT9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfT_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfT$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfTj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfSI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfSJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfSG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfSH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfSM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfSN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfSK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfSL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfUl','3XrBtx9eX7mQE6EqWHPfR$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfS_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfS$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfSj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfR2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfR3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfR0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfR1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfR6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfR7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfR4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfR5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfR8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfR9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfRv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfS9','3XrBtx9eX7mQE6EqWHPfR_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfRz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfRZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfRX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfRd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfRb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfRh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfRf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfRk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfRl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfRi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfRj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQ$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfQj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfRy','3XrBtx9eX7mQE6EqWHPfPI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfP1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfP9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfP_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfP$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfPj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfOI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP0','3XrBtx9eX7mQE6EqWHPfOJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP6','3XrBtx9eX7mQE6EqWHPfP7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP6','3XrBtx9eX7mQE6EqWHPfP5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP6','3XrBtx9eX7mQE6EqWHPfPX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP6','3XrBtx9eX7mQE6EqWHPfPc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP6','3XrBtx9eX7mQE6EqWHPfPd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP6','3XrBtx9eX7mQE6EqWHPfPa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP6','3XrBtx9eX7mQE6EqWHPfPb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP6','3XrBtx9eX7mQE6EqWHPfPg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfP6','3XrBtx9eX7mQE6EqWHPfPh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfON');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfO3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfO1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfO6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfO7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfO4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfO5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfO8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfO9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfO_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfO$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfOj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfNI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfNJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfNG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfOG','3XrBtx9eX7mQE6EqWHPfNH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfD9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfD_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfD$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfD8','3XrBtx9eX7mQE6EqWHPfDZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfDc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfDa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfDg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfDf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfDl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfDi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfDj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfCI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfCJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfCG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfCH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfCM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfCN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfCK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfCL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfCQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfCR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfDX','3XrBtx9eX7mQE6EqWHPfCO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfC3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfC6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfC4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfC5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfC8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfC9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCU','3XrBtx9eX7mQE6EqWHPfCn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCt','3XrBtx9eX7mQE6EqWHPfCk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfCi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfBT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfB2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfB3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfB0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfB1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfCl','3XrBtx9eX7mQE6EqWHPfB6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfB4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfB8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfBv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB7','3XrBtx9eX7mQE6EqWHPfB_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfBj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfAI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfAJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfAG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfAH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfB$','3XrBtx9eX7mQE6EqWHPfAM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfAK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfAQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfAO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfAT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfA2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfA3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfA0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfA1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfA6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfA7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfA4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfA5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfAA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfAB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfA8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfA9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAN','3XrBtx9eX7mQE6EqWHPfAE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfA_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfA$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPfAF','3XrBtx9eX7mQE6EqWHPfAc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5s');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5w');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5u');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5Y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5W');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5c');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5a');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5g');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5f');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5k');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5i');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf5j');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4I');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4J');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4G');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4H');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4M');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4N');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4K');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4L');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4Q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4R');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4O');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4P');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4U');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4V');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4S');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4T');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf42');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf43');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf40');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf41');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf46');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf47');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf44');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf45');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4A');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4B');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf48');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf49');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4E');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4F');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4C');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4D');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4o');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4p');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4m');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4n');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4s');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4t');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4r');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4x');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4u');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4v');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf4z');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1L');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1Q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1S');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1T');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf12');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf13');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf10');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf11');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf16');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf17');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf14');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf15');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1A');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1B');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf18');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf19');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1E');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1F');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1C');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1o');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1p');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1m');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1n');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1s');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1t');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1r');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1w');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1x');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1u');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1v');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1z');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1Y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1Z');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1W');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1X');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1c');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1d');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1a');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1b');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1g');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1h');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1e');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1f');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1k');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1l');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1i');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf1j');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf0I');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf0J');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf0G');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf0H');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf0M');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf0N');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf0K');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf0L');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf0Q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf5n','3XrBtx9eX7mQE6EqWHPf0R');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3o');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3m');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3s');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3w');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3u');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3Y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3W');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3c');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3b');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3g');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3e');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3f');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3k');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3l');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3i');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf3j');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2I');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2J');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2G');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2H');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2M');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2N');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2K');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2L');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2Q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2R');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2O');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2P');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2U');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2V');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2S');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2T');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf22');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf23');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf20');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf21');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf26');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf27');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf24');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf25');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2A');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2B');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf28');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf29');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2E');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2F');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2C');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2D');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2o');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2p');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2m');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2n');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2t');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2q');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2r');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3XrBtx9eX7mQE6EqWHPf3D','3XrBtx9eX7mQE6EqWHPf2w');

-- HHS_ARC.db rel_fills_host — the authored host<->opening<->filling chain (§PATHB).
-- Self-heal patch. Generated by scripts/gen_rel_fills_host_patch.py (bim-compiler) — regenerate,
-- do not hand-edit. Recovery is extractIFCtoDB.py extract_rel_fills_host(), the ONE implementation.
--
-- Source: opensourceBIM_HHS_Office_architect.ifc   Generated: 2026-09-18
-- Recovered VERBATIM from the source IFC's own IfcRelVoidsElement/IfcRelFillsElement:
--   218 host edges, 99 with a door/window filling, 119 open voids.
-- provenance='ifc:recovered' on every row. Nothing derived, nothing proximity-guessed.
--
-- WHY: sdg_cascade.js stretchRide() is guarded on window.swXEdges.fills (bonsai_gridmove.js:249)
-- which reads this table (cross_edges.js:251). Without it a hosted door/window does NOT ride its
-- wall on a Grid-Stretch — the cascade silently no-ops. docs/ModellerGuide.md documents the ride.
--
-- MEASURED REACH on this exact target: 99/99 fills have BOTH ends present as scene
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
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('01pzsvv4fD5wI2uNJwyjQT','01G6KEcrf2oPIQ0eDovxdb',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('11qIeAuxnCm9aBwrcqVwbb','3kNz3rRaDB7uw6$m_orzYP',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1Ql6B5vmjDtPYsKwMxbiBQ','3XrBtx9eX7mQE6EqWHPekB','3XrBtx9eX7mQE6EqWHPfxa','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1Z2Sqz4oH8aPMV91q9x$i0','3XrBtx9eX7mQE6EqWHPfNw','3XrBtx9eX7mQE6EqWHPfx2','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2lgPVwMUn61gfrvkXng1fd','3XrBtx9eX7mQE6EqWHPfNs','3XrBtx9eX7mQE6EqWHPfxK','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2m6JIlYTX7vuXjusVGfF$2','1LhVpBUFz9KgX$bhFpNLcD',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3DhtDhISzALRfRD5gVGZPQ','0D7skZ5358JPBRaF$jJ2dh',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeiO','3S4O$4QUn6_8bZYq5wP3cb',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeiR','3S4O$4QUn6_8bZYq5wP3cb',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPej5','3XrBtx9eX7mQE6EqWHPej2',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPej8','3XrBtx9eX7mQE6EqWHPej2',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPejA','3XrBtx9eX7mQE6EqWHPej2',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPejp','3XrBtx9eX7mQE6EqWHPej2',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPelO','3XrBtx9eX7mQE6EqWHPenJ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPelP','3XrBtx9eX7mQE6EqWHPenJ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPem8','3NEbH2N4b908zSA$fvDk4P',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPem9','3tbqdArYv6O9S6m9xRYV9A',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPemB','3B8SK$k4z6bBzpqTGBpcnK',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPemE','3tbqdArYv6O9S6m9xRYV9A',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPemF','3B8SK$k4z6bBzpqTGBpcnK',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPen$','0SuiZ6MnXB4894kVyUc_VJ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPen0','0uKSqghQH9Bfgo1h1Okhuk',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPen1','0uKSqghQH9Bfgo1h1Okhuk',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPen2','3XrBtx9eX7mQE6EqWHPenJ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPen3','3XrBtx9eX7mQE6EqWHPenJ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPen4','0xOXXZM610xeedJSCnIepA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPen6','0xOXXZM610xeedJSCnIepA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPen7','0xOXXZM610xeedJSCnIepA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPenW','1UkETM2M53Rg2foxTZfS83',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPenX','3WLO1QgeD5SfJdk2G31fJo',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPenY','11Q$7kSRv81Pk1n3eWWb2b',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPenZ','1UkETM2M53Rg2foxTZfS83',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPen_','2pmetYApD1be$UHxFt6_YO',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPenc','3WLO1QgeD5SfJdk2G31fJo',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPenv','0SuiZ6MnXB4894kVyUc_VJ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeny','2pmetYApD1be$UHxFt6_YO',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPenz','11Q$7kSRv81Pk1n3eWWb2b',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeo$','3XrBtx9eX7mQE6EqWHPeor',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeo_','3XrBtx9eX7mQE6EqWHPeor',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeoy','3XrBtx9eX7mQE6EqWHPeor',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeoz','3XrBtx9eX7mQE6EqWHPeor',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPes$','2HTBbexrP0YBSYJYMKfpxJ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesO','3LTY2rw5vA7BCcYgvGah5W',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesP','31XsfNdEvAKgV9i7b0gN_0',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesR','3LTY2rw5vA7BCcYgvGah5W',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesS','1s5SSupujEWAlgGLfpL2EW',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesT','1s5SSupujEWAlgGLfpL2EW',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesU','31XsfNdEvAKgV9i7b0gN_0',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesV','1s5SSupujEWAlgGLfpL2EW',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPes_','2HTBbexrP0YBSYJYMKfpxJ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesq','3jKuHdLXDAS9MetXKc1fhE',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesr','2dm9gRfxv6Pge2oc4rpyAP',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPess','3jKuHdLXDAS9MetXKc1fhE',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPest','2dm9gRfxv6Pge2oc4rpyAP',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesu','24kh24XRL3Bucz8IRhdV7A',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesv','24kh24XRL3Bucz8IRhdV7A',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesw','2dm9gRfxv6Pge2oc4rpyAP',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPesx','2dm9gRfxv6Pge2oc4rpyAP',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetC','3XrBtx9eX7mQE6EqWHPet5',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetD','3XrBtx9eX7mQE6EqWHPet5',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetE','3XrBtx9eX7mQE6EqWHPet5',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetF','3XrBtx9eX7mQE6EqWHPet5',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetG','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetH','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetI','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetJ','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetL','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetM','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetN','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetQ','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeta','3XrBtx9eX7mQE6EqWHPetZ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetb','3XrBtx9eX7mQE6EqWHPetZ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPetg','3XrBtx9eX7mQE6EqWHPetZ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeth','3XrBtx9eX7mQE6EqWHPetZ',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeue','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeuf','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeug','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeuh','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeui','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeuj','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeuk','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPeul','3XrBtx9eX7mQE6EqWHPeuA',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPevW','3XrBtx9eX7mQE6EqWHPevx',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPevX','3XrBtx9eX7mQE6EqWHPevx',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPevY','3XrBtx9eX7mQE6EqWHPevx',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPevZ','3XrBtx9eX7mQE6EqWHPevx',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPewb','0nJAcmY6LCuuGAl0rzO6Oy',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPewg','1Wj31UEuzBJAvo0s6ikrCW',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfL8','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfL9','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLA','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLB','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLC','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLD','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLE','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLF','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLY','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfL_','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLc','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLg','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLk','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLm','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLo','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLp','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfLw','3XrBtx9eX7mQE6EqWHPfMe',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfM$','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfMW','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfMX','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfMY','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfMZ','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfMa','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfMb','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfMc','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfMd','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfMy','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3XrBtx9eX7mQE6EqWHPfMz','3XrBtx9eX7mQE6EqWHPfML',NULL,'IfcSlab',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfiEL','3XrBtx9eX7mQE6EqWHPfPP','1Atj4lkpv3qwTaPKeAZS1W','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfu5C','3XrBtx9eX7mQE6EqWHPfNa','3XrBtx9eX7mQE6EqWHPecF','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfu5D','3XrBtx9eX7mQE6EqWHPfNa','3XrBtx9eX7mQE6EqWHPecE','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfu5E','3XrBtx9eX7mQE6EqWHPfNa','3XrBtx9eX7mQE6EqWHPecD','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfu5F','3XrBtx9eX7mQE6EqWHPfNa','3XrBtx9eX7mQE6EqWHPecC','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfu5n','3XrBtx9eX7mQE6EqWHPfNa','3XrBtx9eX7mQE6EqWHPeco','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfuD0','3XrBtx9eX7mQE6EqWHPek2','3XrBtx9eX7mQE6EqWHPek3','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfuD2','3XrBtx9eX7mQE6EqWHPekT','3XrBtx9eX7mQE6EqWHPek1','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfuD3','3XrBtx9eX7mQE6EqWHPek2','3XrBtx9eX7mQE6EqWHPek0','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfuD5','3XrBtx9eX7mQE6EqWHPekT','3XrBtx9eX7mQE6EqWHPek6','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfuD6','3XrBtx9eX7mQE6EqWHPfxZ','3XrBtx9eX7mQE6EqWHPek5','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfuOF','3XrBtx9eX7mQE6EqWHPfxW','3XrBtx9eX7mQE6EqWHPexC','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfuQm','3XrBtx9eX7mQE6EqWHPfw7','3XrBtx9eX7mQE6EqWHPevp','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfuQp','3XrBtx9eX7mQE6EqWHPfw7','3XrBtx9eX7mQE6EqWHPevm','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfuek','3XrBtx9eX7mQE6EqWHPeBd','3XrBtx9eX7mQE6EqWHPeBj','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv2i','3XrBtx9eX7mQE6EqWHPfXf','3XrBtx9eX7mQE6EqWHPfXl','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv2j','3XrBtx9eX7mQE6EqWHPfXf','3XrBtx9eX7mQE6EqWHPfXk','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv2k','3XrBtx9eX7mQE6EqWHPfXf','3XrBtx9eX7mQE6EqWHPfXj','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv2l','3XrBtx9eX7mQE6EqWHPfXf','3XrBtx9eX7mQE6EqWHPfXi','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv3G','3XrBtx9eX7mQE6EqWHPfXf','3XrBtx9eX7mQE6EqWHPfWJ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv3H','3XrBtx9eX7mQE6EqWHPfXf','3XrBtx9eX7mQE6EqWHPfWI','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv3I','3XrBtx9eX7mQE6EqWHPfXf','3XrBtx9eX7mQE6EqWHPfWH','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv3J','3XrBtx9eX7mQE6EqWHPfXf','3XrBtx9eX7mQE6EqWHPfWG','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv3L','3XrBtx9eX7mQE6EqWHPfyh',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5W','3XrBtx9eX7mQE6EqWHPfcy','3XrBtx9eX7mQE6EqWHPfcZ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5X','3XrBtx9eX7mQE6EqWHPfcy','3XrBtx9eX7mQE6EqWHPfcY','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5Y','3XrBtx9eX7mQE6EqWHPfz9','3XrBtx9eX7mQE6EqWHPfcX','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5Z','3XrBtx9eX7mQE6EqWHPfcy','3XrBtx9eX7mQE6EqWHPfcW','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5_','3XrBtx9eX7mQE6EqWHPfcy','3XrBtx9eX7mQE6EqWHPfcz','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5a','3XrBtx9eX7mQE6EqWHPfz9','3XrBtx9eX7mQE6EqWHPfcd','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5b','3XrBtx9eX7mQE6EqWHPfz9','3XrBtx9eX7mQE6EqWHPfcc','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5c','3XrBtx9eX7mQE6EqWHPfz9','3XrBtx9eX7mQE6EqWHPfcb','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5d','3XrBtx9eX7mQE6EqWHPfz9','3XrBtx9eX7mQE6EqWHPfca','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5e','3XrBtx9eX7mQE6EqWHPfz9','3XrBtx9eX7mQE6EqWHPfch','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5f','3XrBtx9eX7mQE6EqWHPfz9','3XrBtx9eX7mQE6EqWHPfcg','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5g','3XrBtx9eX7mQE6EqWHPfz9','3XrBtx9eX7mQE6EqWHPfcf','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5h','3XrBtx9eX7mQE6EqWHPfz9','3XrBtx9eX7mQE6EqWHPfce','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5y','3XrBtx9eX7mQE6EqWHPfzK',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfv5z','3XrBtx9eX7mQE6EqWHPfz6','3XrBtx9eX7mQE6EqWHPfc_','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvG1','3JWZuKpdH63BYYh1OVjHy0',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvGa','0KePKlzG5AfxK5q09z73_I',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvO8','3XrBtx9eX7mQE6EqWHPfx7','3XrBtx9eX7mQE6EqWHPfxB','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOA','3XrBtx9eX7mQE6EqWHPfx5','3XrBtx9eX7mQE6EqWHPfx9','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOB','3XrBtx9eX7mQE6EqWHPfx7','3XrBtx9eX7mQE6EqWHPfx8','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOC','3XrBtx9eX7mQE6EqWHPfx7','3XrBtx9eX7mQE6EqWHPfxF','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOD','3XrBtx9eX7mQE6EqWHPfx5','3XrBtx9eX7mQE6EqWHPfxE','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOF','3XrBtx9eX7mQE6EqWHPfx1','3XrBtx9eX7mQE6EqWHPfxC','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOI','3XrBtx9eX7mQE6EqWHPfxI','3XrBtx9eX7mQE6EqWHPfxH','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOJ','3XrBtx9eX7mQE6EqWHPfyh','3XrBtx9eX7mQE6EqWHPfxG','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOK','3XrBtx9eX7mQE6EqWHPfyh','3XrBtx9eX7mQE6EqWHPfxN','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOO','3XrBtx9eX7mQE6EqWHPfxQ','3XrBtx9eX7mQE6EqWHPfxR','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOS','3XrBtx9eX7mQE6EqWHPfxO','3XrBtx9eX7mQE6EqWHPfxV','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOT','3XrBtx9eX7mQE6EqWHPfxQ','3XrBtx9eX7mQE6EqWHPfxU','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOU','3XrBtx9eX7mQE6EqWHPfxQ','3XrBtx9eX7mQE6EqWHPfxT','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOk','3XrBtx9eX7mQE6EqWHPfxg','3XrBtx9eX7mQE6EqWHPfxj','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvOl','3XrBtx9eX7mQE6EqWHPfxg','3XrBtx9eX7mQE6EqWHPfxi','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvP6','3XrBtx9eX7mQE6EqWHPfw7','3XrBtx9eX7mQE6EqWHPfw5','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvP9','3XrBtx9eX7mQE6EqWHPfw7','3XrBtx9eX7mQE6EqWHPfwA','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvPG','3XrBtx9eX7mQE6EqWHPfxg','3XrBtx9eX7mQE6EqWHPfwJ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvPJ','3XrBtx9eX7mQE6EqWHPfxg','3XrBtx9eX7mQE6EqWHPfwG','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvU1','3XrBtx9eX7mQE6EqWHPfzV','3XrBtx9eX7mQE6EqWHPfz2','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvU3','3XrBtx9eX7mQE6EqWHPfzK','3XrBtx9eX7mQE6EqWHPfz0','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvUD','3JWZuKpdH63BYYh1OVjHy0',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvUO','3XrBtx9eX7mQE6EqWHPfzK','3XrBtx9eX7mQE6EqWHPfzR','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvUQ','3XrBtx9eX7mQE6EqWHPfzK','3XrBtx9eX7mQE6EqWHPfzP','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvUR','3XrBtx9eX7mQE6EqWHPfzL','3XrBtx9eX7mQE6EqWHPfzO','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvUT','3XrBtx9eX7mQE6EqWHPfzL','3XrBtx9eX7mQE6EqWHPfzU','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvUU','3XrBtx9eX7mQE6EqWHPfzK','3XrBtx9eX7mQE6EqWHPfzT','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVi','3XrBtx9eX7mQE6EqWHPfye','3XrBtx9eX7mQE6EqWHPfyl','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVj','3XrBtx9eX7mQE6EqWHPfyh','3XrBtx9eX7mQE6EqWHPfyk','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVk','3XrBtx9eX7mQE6EqWHPfye','3XrBtx9eX7mQE6EqWHPfyj','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVl','3XrBtx9eX7mQE6EqWHPfyh','3XrBtx9eX7mQE6EqWHPfyi','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVq','3XrBtx9eX7mQE6EqWHPfzm','3XrBtx9eX7mQE6EqWHPfyt','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVr','3XrBtx9eX7mQE6EqWHPfzs','3XrBtx9eX7mQE6EqWHPfys','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVs','3XrBtx9eX7mQE6EqWHPfzm','3XrBtx9eX7mQE6EqWHPfyr','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVt','3XrBtx9eX7mQE6EqWHPfzm','3XrBtx9eX7mQE6EqWHPfyq','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVu','3XrBtx9eX7mQE6EqWHPfzr','3XrBtx9eX7mQE6EqWHPfyx','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVv','3XrBtx9eX7mQE6EqWHPfzm','3XrBtx9eX7mQE6EqWHPfyw','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVw','3XrBtx9eX7mQE6EqWHPfzm','3XrBtx9eX7mQE6EqWHPfyv','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVx','3XrBtx9eX7mQE6EqWHPfzs','3XrBtx9eX7mQE6EqWHPfyu','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVy','3XrBtx9eX7mQE6EqWHPfzr','3XrBtx9eX7mQE6EqWHPfy$','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvVz','3XrBtx9eX7mQE6EqWHPfzx','3XrBtx9eX7mQE6EqWHPfy_','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvq$','3XrBtx9eX7mQE6EqWHPfN_','3XrBtx9eX7mQE6EqWHPfNy','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvq6','3XrBtx9eX7mQE6EqWHPfN4','3XrBtx9eX7mQE6EqWHPfN5','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvq8','3XrBtx9eX7mQE6EqWHPfN4','3XrBtx9eX7mQE6EqWHPfNB','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvq9','3XrBtx9eX7mQE6EqWHPfN4','3XrBtx9eX7mQE6EqWHPfNA','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvqA','3XrBtx9eX7mQE6EqWHPfN4','3XrBtx9eX7mQE6EqWHPfN9','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvqB','3XrBtx9eX7mQE6EqWHPfN4','3XrBtx9eX7mQE6EqWHPfN8','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvqW','3XrBtx9eX7mQE6EqWHPfN_','3XrBtx9eX7mQE6EqWHPfNZ','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvqX','3XrBtx9eX7mQE6EqWHPfN_','3XrBtx9eX7mQE6EqWHPfNY','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvqY','3XrBtx9eX7mQE6EqWHPfN_','3XrBtx9eX7mQE6EqWHPfNX','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvqZ','3XrBtx9eX7mQE6EqWHPfN_','3XrBtx9eX7mQE6EqWHPfNW','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvq_','3XrBtx9eX7mQE6EqWHPfN_','3XrBtx9eX7mQE6EqWHPfNz','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvqa','3XrBtx9eX7mQE6EqWHPfN_','3XrBtx9eX7mQE6EqWHPfNd','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvqb','3XrBtx9eX7mQE6EqWHPfN_','3XrBtx9eX7mQE6EqWHPfNc','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvqp','3XrBtx9eX7mQE6EqWHPfxQ',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvqy','3XrBtx9eX7mQE6EqWHPfN_','3XrBtx9eX7mQE6EqWHPfN$','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvw1','3XrBtx9eX7mQE6EqWHPfPP','3XrBtx9eX7mQE6EqWHPfP2','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvwT','3XrBtx9eX7mQE6EqWHPfPP','3XrBtx9eX7mQE6EqWHPfPU','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvwU','3XrBtx9eX7mQE6EqWHPfPP','3XrBtx9eX7mQE6EqWHPfPT','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFawfvwV','3XrBtx9eX7mQE6EqWHPfPP','3XrBtx9eX7mQE6EqWHPfPS','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3sNneo5Gv8wgOKGFd5KAZk','3XrBtx9eX7mQE6EqWHPfNq','3XrBtx9eX7mQE6EqWHPfz1','IfcWallStandardCase','IfcDoor','ifc:recovered');
-- §PALETTE-TYPES BEGIN
-- HHS_ARC.db — the source model's TYPES (bim-ootb prompts/SPEC_DESIGNER_PARITY.md §5a). Generated by modeller/tools/gen_type_patch.js — regenerate, do not hand-edit.
-- Source: opensourceBIM_HHS_Office_architect.ifc   Generated: 2026-12-12   length unit -> m: 0.001
-- Read by IfcExtractCore.readTypes (the browser open's own reader): 480 types, 2384 occurrences with a type or a layer set held by this resident (0 typed objects of the file it does not hold),
-- 11 layer sets / 20 layers. element_type.type_guid -> element_type_def.type_guid. rel_material_layer_set is NOT added (arc_editable.js §LAYER-GATE).
-- Idempotent: CREATE TABLE IF NOT EXISTS, ALTER TABLE ADD COLUMN (the loader tolerates the duplicate column), INSERT OR IGNORE on every primary key.
CREATE TABLE IF NOT EXISTS element_type (guid TEXT PRIMARY KEY, type_name TEXT, source TEXT, type_guid TEXT, layer_set_name TEXT);
ALTER TABLE element_type ADD COLUMN type_guid TEXT;
ALTER TABLE element_type ADD COLUMN layer_set_name TEXT;
CREATE TABLE IF NOT EXISTS element_type_def (type_guid TEXT PRIMARY KEY, type_class TEXT, occurrence_class TEXT, name TEXT, predefined_type TEXT, layer_set_name TEXT, source TEXT);
CREATE TABLE IF NOT EXISTS material_layers (layer_set_name TEXT NOT NULL, sequence INTEGER NOT NULL, material_name TEXT, thickness_m REAL, is_ventilated INTEGER DEFAULT 0, PRIMARY KEY (layer_set_name, sequence));
INSERT OR IGNORE INTO element_type_def (type_guid,type_class,occurrence_class,name,predefined_type,layer_set_name,source) VALUES
('02ZKDODzf2b9XeMdgt2sW_','IfcDoorStyle','IfcDoor','88.5 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('036Wq6BZnBsfLBBglo683Q','IfcDoorStyle','IfcDoor','Türelement 2-flg - Drehflügel - Glas',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0I5D54$pb1Oe3VZDaOGRDM','IfcDoorStyle','IfcDoor','76 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0JMBoqfKn41fRZpsm_WbL6','IfcDoorStyle','IfcDoor','Türelement 2-flg - Drehflügel - Glas',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0OgYXAvZL4EA8W9s5h0tQ3','IfcDoorStyle','IfcDoor','Türelement 2-flg - Drehflügel - Glas',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0U4wqEFnf9DuFlYp3j0lX9','IfcDoorStyle','IfcDoor','88.5 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0bzfwb5Wn8dxvIrwQmtup6','IfcDoorStyle','IfcDoor','76 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0gu67JaPX4XAPCoc0iqgTX','IfcDoorStyle','IfcDoor','88.5 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0tuc7ghqr3lvPMRBDxNzsa','IfcDoorStyle','IfcDoor','76 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('0w3ZvGSKXFJhKpXN_PArsj','IfcDoorStyle','IfcDoor','Türelement 1-flg - Drehflügel - Glas',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1$UAPR7cnBcfINKulawOwD','IfcDoorStyle','IfcDoor','Türelement 2-flg - Drehflügel - Glas',NULL,NULL,'ifc:IfcRelDefinesByType'),
('13EcqgUBHBhOce$tt_6Gyd','IfcDoorStyle','IfcDoor','88.5 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTm$','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTm0','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTm1','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTm2','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTm3','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTm4','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTm5','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTm6','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTm7','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmW','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmX','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmY','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmZ','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTm_','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTma','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmc','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmd','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTme','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmf','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmg','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmh','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmi','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmj','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmk','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTml','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmm','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmn','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmo','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmp','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmq','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmr','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTms','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmt','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmu','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmv','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmw','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmx','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmy','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTmz','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnB','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnG','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnH','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnI','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnJ','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnK','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnL','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnM','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnN','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnO','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnP','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnQ','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnR','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnS','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnT','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnU','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1Atj4lkpv3qwTaPKeAZTnV','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1MGrecYp18luGuI$zpjr30','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1MGrecYp18luGuI$zpjr31','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('1MGrecYp18luGuI$zpjr32','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1MGrecYp18luGuI$zpjr33','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1MGrecYp18luGuI$zpjr3S','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1MGrecYp18luGuI$zpjr3T','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1MGrecYp18luGuI$zpjr3V','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('1P7LYvPMHAsguFCklha2mn','IfcDoorStyle','IfcDoor','88.5 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1ULE0wE$L3ju5QGidP7o4c','IfcDoorStyle','IfcDoor','Türelement 1-flg - Drehflügel - Glas',NULL,NULL,'ifc:IfcRelDefinesByType'),
('1XsOYeRjr0hRzTXjyHPE6i','IfcDoorStyle','IfcDoor','76 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2$trPgK9PF9OSpVlTyqzUi','IfcDoorStyle','IfcDoor','88.5 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('29cfywAaLAbwWayi1HjV5G','IfcDoorStyle','IfcDoor','76 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2QQdPARCn1CuVhbcKoZCaT','IfcDoorStyle','IfcDoor','88.5 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2ghWwTEr94zBRURv0ycw_1','IfcDoorStyle','IfcDoor','Türelement 2-flg - Drehflügel - Glas',NULL,NULL,'ifc:IfcRelDefinesByType'),
('2r8jvvJ3DDIvXDOmfpLUlT','IfcDoorStyle','IfcDoor','76 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('38aRk76VL3K8QAaB0iLtJC','IfcDoorStyle','IfcDoor','76 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3BLpMIWqv1awpIfWQzfSES','IfcDoorStyle','IfcDoor','Türelement 1-flg - Drehflügel - Glas',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3WRnSzPlLC6uClWmlvdhUj','IfcDoorStyle','IfcDoor','88.5 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi02','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi03','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi04','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi05','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi06','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi07','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi08','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi09','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0A','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0B','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0C','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0D','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0G','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0I','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0K','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0L','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0M','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0N','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0O','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0Q','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0R','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0S','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0T','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0U','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0V','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi0o','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1$','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi10','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi11','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi12','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi13','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi14','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi15','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi16','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi17','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1A','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1B','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1D','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1E','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1F','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1G','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1H','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1J','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1K','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1L','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1M','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1N','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1O','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1P','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1Q','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1S','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1U','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1V','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1X','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1Y','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1_','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1a','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1b','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1c','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1d','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1e','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1g','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1h','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1i','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1j','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1k','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1l','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1m','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1o','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1p','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1q','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1r','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1t','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1u','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1w','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1x','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1y','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi1z','IfcMemberType','IfcMember','6 x 10 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2$','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi20','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi21','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi22','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi23','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi24','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi25','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi26','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi27','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi28','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi29','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2A','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2B','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2C','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2D','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2E','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2F','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2H','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2I','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2J','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2K','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2L','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2M','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2O','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2P','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2Q','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2R','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2S','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2T','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2U','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2V','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2W','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2X','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2Y','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2Z','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2_','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType');
INSERT OR IGNORE INTO element_type_def (type_guid,type_class,occurrence_class,name,predefined_type,layer_set_name,source) VALUES
('3XrBtx9eX7mQE6EqWHPi2a','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2b','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2c','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2d','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2g','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2i','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2l','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2m','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2n','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2o','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2p','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2q','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2s','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2t','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2u','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2v','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2w','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2x','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2y','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi2z','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3$','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi30','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi31','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi33','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi34','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi35','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi36','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi37','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi38','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi39','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3A','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3C','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3D','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3E','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3F','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3G','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3H','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3I','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3J','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3K','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3L','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3M','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3N','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3O','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3P','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3Q','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3R','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3S','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3T','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3U','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3V','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3X','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3Y','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3Z','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3a','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3c','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3d','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3e','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3f','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3g','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3h','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3i','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3j','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3l','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3m','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3n','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3o','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3q','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3r','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3s','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3t','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3u','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3v','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3x','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3y','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi3z','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4$','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi41','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi42','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi43','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi44','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi45','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi46','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi47','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi48','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4A','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4B','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4C','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4D','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4E','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4F','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4G','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4H','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4I','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4J','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4K','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4M','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4N','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4O','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4P','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4Q','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4R','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4S','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4T','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4U','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4V','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4W','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4Y','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4Z','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4_','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4a','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4b','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4c','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4d','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4e','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4f','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4g','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4h','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4i','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4k','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4l','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4m','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4n','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4o','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4p','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4q','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4r','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4s','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4t','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4u','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4v','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4x','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4y','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi4z','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5$','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi52','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi53','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi54','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi55','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi58','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi59','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5A','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5B','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5C','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5E','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5F','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5G','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5H','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5I','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5J','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5K','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5L','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5M','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5N','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5O','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5P','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5Q','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5R','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5S','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5U','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5V','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5W','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5X','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5Y','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5_','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5a','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5c','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5d','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5g','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5h','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5i','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5j','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5k','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5l','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5m','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5o','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5p','IfcMemberType','IfcMember','6 x 12','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5q','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5r','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5s','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5t','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5u','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5v','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5x','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5y','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi5z','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi60','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi61','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi62','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi63','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi64','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi65','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi66','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi68','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi69','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6A','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6B','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6E','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6F','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6G','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType');
INSERT OR IGNORE INTO element_type_def (type_guid,type_class,occurrence_class,name,predefined_type,layer_set_name,source) VALUES
('3XrBtx9eX7mQE6EqWHPi6J','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6K','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6L','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6M','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6N','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6O','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6P','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6Q','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6R','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6S','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6T','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6U','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6V','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6W','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6X','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6Y','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6Z','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6_','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6a','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6b','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6c','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6d','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6f','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6g','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6h','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6j','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6k','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6l','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6n','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6o','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6r','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6u','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6v','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6x','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi6y','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7$','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi73','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7C','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7D','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7E','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7G','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7H','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7I','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7O','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7P','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7R','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7T','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7U','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7W','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7X','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7Y','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7Z','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7_','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7b','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7c','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7f','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7g','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7h','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7i','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7j','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7k','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7m','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7n','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7q','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7r','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7s','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7t','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7v','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7x','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7y','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi7z','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi8i','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi8j','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi8k','IfcPlateType','IfcPlate','Metallpanel','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPi8l','IfcPlateType','IfcPlate','Verglasung','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPk2K','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPk2L','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPk2M','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3XrBtx9eX7mQE6EqWHPk2N','IfcMemberType','IfcMember','6 x 15 mit Deckprofil','MULLION',NULL,'ifc:IfcRelDefinesByType'),
('3elLLsBcr8JOtoeivA$y2N','IfcDoorStyle','IfcDoor','88.5 x 2.26',NULL,NULL,'ifc:IfcRelDefinesByType');
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('01G6KEcrf2oPIQ0eDovxdb',NULL,'layer_set',NULL,'Basic Wall:STB 30.0'),
('0D7skZ5358JPBRaF$jJ2dh',NULL,'layer_set',NULL,'Basic Wall:STB 30.0'),
('0KePKlzG5AfxK5q09z73_I',NULL,'layer_set',NULL,'Basic Wall:STB 30.0'),
('0LmR_Oafz6LvpHnBLJOGi$','Türelement 2-flg - Drehflügel - Glas','type','0OgYXAvZL4EA8W9s5h0tQ3',NULL),
('0TgQK$gCn8wu43pHf2VHup','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('0Z1xu3E5b8zPJTx3GNZg8Y','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('0lKZdaAjTCjBh_cVCMRZrh','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('1$UpvIQGr26fVMILiVqtc2','Türelement 1-flg - Drehflügel - Glas','type','1ULE0wE$L3ju5QGidP7o4c',NULL),
('15WGakP9z7dQD_EgaM$wRZ',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('1Atj4lkpv3qwTaPKeAZS1W','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('1Jil894uX328zr$s_sQLvj','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('1LhVpBUFz9KgX$bhFpNLcD',NULL,'layer_set',NULL,'Basic Wall:STB 30.0'),
('1UDlgEuSLAZ9OyOKOB0RyW','Türelement 2-flg - Drehflügel - Glas','type','036Wq6BZnBsfLBBglo683Q',NULL),
('1VI5HV9EbDl9LToxMlyCcq','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('1ewKZc1VfEbR5acgrNkAU_','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('1jed26F8H3FxTh6lLUYuEv','Türelement 2-flg - Drehflügel - Glas','type','036Wq6BZnBsfLBBglo683Q',NULL),
('1pRtBSu0z4P8EpNQWS3r92','Türelement 1-flg - Drehflügel - Glas','type','3BLpMIWqv1awpIfWQzfSES',NULL),
('2$g3en0DTA0gRv25KAgQsm','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('2y28eH4S1E5fnglVo814qi','Türelement 2-flg - Drehflügel - Glas','type','1$UAPR7cnBcfINKulawOwD',NULL),
('2y9$$_hFLFsxMKVMWirDjC','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('30YWKXSvjEyQ6w7ZaT9cBV','Türelement 2-flg - Drehflügel - Glas','type','2ghWwTEr94zBRURv0ycw_1',NULL),
('31fSe3l6j2ExKGjZ$j7S8K','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('3JWZuKpdH63BYYh1OVjHy0',NULL,'layer_set',NULL,'Basic Wall:STB 30.0'),
('3XrBtx9eX7mQE6EqWHPe$2',NULL,'layer_set',NULL,'Floor:Sonnenschutz'),
('3XrBtx9eX7mQE6EqWHPe$5','Verglasung','type','3XrBtx9eX7mQE6EqWHPi06',NULL),
('3XrBtx9eX7mQE6EqWHPe$9','Verglasung','type','3XrBtx9eX7mQE6EqWHPi07',NULL),
('3XrBtx9eX7mQE6EqWHPe$B','Verglasung','type','3XrBtx9eX7mQE6EqWHPi07',NULL),
('3XrBtx9eX7mQE6EqWHPe$C','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi04',NULL),
('3XrBtx9eX7mQE6EqWHPe$D','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi04',NULL),
('3XrBtx9eX7mQE6EqWHPe$F','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi04',NULL),
('3XrBtx9eX7mQE6EqWHPe$m','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi04',NULL),
('3XrBtx9eX7mQE6EqWHPe$n','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi05',NULL),
('3XrBtx9eX7mQE6EqWHPe$o','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi04',NULL),
('3XrBtx9eX7mQE6EqWHPe$p','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi04',NULL),
('3XrBtx9eX7mQE6EqWHPe$s','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi05',NULL),
('3XrBtx9eX7mQE6EqWHPe$t','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0A',NULL),
('3XrBtx9eX7mQE6EqWHPeAI',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPeAJ',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPeB0',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeBB',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeBL',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeBc',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPeBd',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPeBi',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPeBj','88.5 x 2.26','type','2QQdPARCn1CuVhbcKoZCaT',NULL),
('3XrBtx9eX7mQE6EqWHPeC4',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeCF',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeCI',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeCP',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeC_',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeCd',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeCk',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeDD',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeDN',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeDU',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeDd',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeDu',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeE3',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeEE',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeEK',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeEX',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeEe',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeEr',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeF8',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeFP',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeFY',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeFf',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeFt',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeG5',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeGJ',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeGU',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeGZ',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeGk',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeGq',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeHB',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeHH',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeHS',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeHe',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeHs',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeHz',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeI$',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeIP',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeIg',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeIm',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPeTn',NULL,'layer_set',NULL,'Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600'),
('3XrBtx9eX7mQE6EqWHPe_0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_A','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_B','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_C','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_D','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_E','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_F','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_G','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPe_H','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPe_I','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPe_J','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPe_S','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_T','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_U','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_V','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_i','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPe_j','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPe_k','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPe_l','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPe_o','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPe_p','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPecC','88.5 x 2.26','type','02ZKDODzf2b9XeMdgt2sW_',NULL),
('3XrBtx9eX7mQE6EqWHPecD','88.5 x 2.26','type','02ZKDODzf2b9XeMdgt2sW_',NULL),
('3XrBtx9eX7mQE6EqWHPecE','88.5 x 2.26','type','0gu67JaPX4XAPCoc0iqgTX',NULL),
('3XrBtx9eX7mQE6EqWHPecF','88.5 x 2.26','type','02ZKDODzf2b9XeMdgt2sW_',NULL),
('3XrBtx9eX7mQE6EqWHPeco','88.5 x 2.26','type','0gu67JaPX4XAPCoc0iqgTX',NULL),
('3XrBtx9eX7mQE6EqWHPeef',NULL,'layer_set',NULL,'Floor:FB 10.0 - Fliesen 15 x 15'),
('3XrBtx9eX7mQE6EqWHPej2',NULL,'layer_set',NULL,'Floor:FB 15.0 - Holzdielen'),
('3XrBtx9eX7mQE6EqWHPek0','76 x 2.26','type','38aRk76VL3K8QAaB0iLtJC',NULL),
('3XrBtx9eX7mQE6EqWHPek1','76 x 2.26','type','0I5D54$pb1Oe3VZDaOGRDM',NULL),
('3XrBtx9eX7mQE6EqWHPek2',NULL,'layer_set',NULL,'Basic Wall:WC Trennwand 5.0'),
('3XrBtx9eX7mQE6EqWHPek3','76 x 2.26','type','38aRk76VL3K8QAaB0iLtJC',NULL),
('3XrBtx9eX7mQE6EqWHPek5','88.5 x 2.26','type','3elLLsBcr8JOtoeivA$y2N',NULL),
('3XrBtx9eX7mQE6EqWHPek6','76 x 2.26','type','0I5D54$pb1Oe3VZDaOGRDM',NULL),
('3XrBtx9eX7mQE6EqWHPekA',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPekB',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPekT',NULL,'layer_set',NULL,'Basic Wall:WC Trennwand 5.0'),
('3XrBtx9eX7mQE6EqWHPel8',NULL,'layer_set',NULL,'Floor:FB 10.0 - Fliesen 15 x 15'),
('3XrBtx9eX7mQE6EqWHPenJ',NULL,'layer_set',NULL,'Floor:FB 15.0 - Teppich'),
('3XrBtx9eX7mQE6EqWHPeor',NULL,'layer_set',NULL,'Floor:FB 15.0 - Holzdielen'),
('3XrBtx9eX7mQE6EqWHPet5',NULL,'layer_set',NULL,'Floor:FB 15.0 - Holzdielen'),
('3XrBtx9eX7mQE6EqWHPetZ',NULL,'layer_set',NULL,'Floor:FB 15.0 - Holzdielen'),
('3XrBtx9eX7mQE6EqWHPeuA',NULL,'layer_set',NULL,'Floor:FB 15.0 - Fliesen 50 x 50'),
('3XrBtx9eX7mQE6EqWHPev9',NULL,'layer_set',NULL,'Floor:FB 10.0 - Fliesen 15 x 15'),
('3XrBtx9eX7mQE6EqWHPevm','76 x 2.26','type','29cfywAaLAbwWayi1HjV5G',NULL),
('3XrBtx9eX7mQE6EqWHPevo',NULL,'layer_set',NULL,'Basic Wall:WC Trennwand 5.0'),
('3XrBtx9eX7mQE6EqWHPevp','76 x 2.26','type','29cfywAaLAbwWayi1HjV5G',NULL),
('3XrBtx9eX7mQE6EqWHPevx',NULL,'layer_set',NULL,'Floor:FB 15.0 - Holzdielen'),
('3XrBtx9eX7mQE6EqWHPew6','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5z',NULL),
('3XrBtx9eX7mQE6EqWHPew8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0D',NULL),
('3XrBtx9eX7mQE6EqWHPew9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0D',NULL),
('3XrBtx9eX7mQE6EqWHPewB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0D',NULL),
('3XrBtx9eX7mQE6EqWHPewC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0D',NULL),
('3XrBtx9eX7mQE6EqWHPewD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5l',NULL),
('3XrBtx9eX7mQE6EqWHPewE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5l',NULL),
('3XrBtx9eX7mQE6EqWHPewF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0D',NULL),
('3XrBtx9eX7mQE6EqWHPewI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPewN','Türelement 1-flg - Drehflügel - Glas','type','1ULE0wE$L3ju5QGidP7o4c',NULL),
('3XrBtx9eX7mQE6EqWHPewO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0C',NULL),
('3XrBtx9eX7mQE6EqWHPewP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0C',NULL),
('3XrBtx9eX7mQE6EqWHPewS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0C',NULL),
('3XrBtx9eX7mQE6EqWHPewT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0C',NULL),
('3XrBtx9eX7mQE6EqWHPewU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0C',NULL),
('3XrBtx9eX7mQE6EqWHPewV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5l',NULL),
('3XrBtx9eX7mQE6EqWHPewm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0o',NULL),
('3XrBtx9eX7mQE6EqWHPewn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0o',NULL),
('3XrBtx9eX7mQE6EqWHPewo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5l',NULL),
('3XrBtx9eX7mQE6EqWHPewp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5l',NULL),
('3XrBtx9eX7mQE6EqWHPewq',NULL,'layer_set',NULL,'Floor:FB 15.0 - Teppich'),
('3XrBtx9eX7mQE6EqWHPexC','88.5 x 2.26','type','3elLLsBcr8JOtoeivA$y2N',NULL),
('3XrBtx9eX7mQE6EqWHPexW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexa','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexe','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi09',NULL),
('3XrBtx9eX7mQE6EqWHPexj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi08',NULL),
('3XrBtx9eX7mQE6EqWHPexl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi09',NULL),
('3XrBtx9eX7mQE6EqWHPexy','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0B',NULL),
('3XrBtx9eX7mQE6EqWHPey$',NULL,'layer_set',NULL,'Floor:Sonnenschutz'),
('3XrBtx9eX7mQE6EqWHPezG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPezH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPezI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPezJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPezK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPezL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPezM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPezN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPezk',NULL,'layer_set',NULL,'Floor:Sonnenschutz'),
('3XrBtx9eX7mQE6EqWHPf0F',NULL,'layer_set',NULL,'Floor:FB 15.0 - Holzdielen'),
('3XrBtx9eX7mQE6EqWHPf0G','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi02',NULL),
('3XrBtx9eX7mQE6EqWHPf0H','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi03',NULL),
('3XrBtx9eX7mQE6EqWHPf0I','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi02',NULL),
('3XrBtx9eX7mQE6EqWHPf0J','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi02',NULL),
('3XrBtx9eX7mQE6EqWHPf0K','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi02',NULL),
('3XrBtx9eX7mQE6EqWHPf0L','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi02',NULL),
('3XrBtx9eX7mQE6EqWHPf0M','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0T',NULL),
('3XrBtx9eX7mQE6EqWHPf0N','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi02',NULL),
('3XrBtx9eX7mQE6EqWHPf0Q','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi02',NULL),
('3XrBtx9eX7mQE6EqWHPf0R','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi03',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3XrBtx9eX7mQE6EqWHPf1$','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0O',NULL),
('3XrBtx9eX7mQE6EqWHPf10','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0G',NULL),
('3XrBtx9eX7mQE6EqWHPf11','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0G',NULL),
('3XrBtx9eX7mQE6EqWHPf12','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0G',NULL),
('3XrBtx9eX7mQE6EqWHPf13','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0G',NULL),
('3XrBtx9eX7mQE6EqWHPf14','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0M',NULL),
('3XrBtx9eX7mQE6EqWHPf15','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0N',NULL),
('3XrBtx9eX7mQE6EqWHPf16','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0G',NULL),
('3XrBtx9eX7mQE6EqWHPf17','Verglasung','type','1Atj4lkpv3qwTaPKeAZTm2',NULL),
('3XrBtx9eX7mQE6EqWHPf18','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0M',NULL),
('3XrBtx9eX7mQE6EqWHPf19','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0M',NULL),
('3XrBtx9eX7mQE6EqWHPf1A','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0M',NULL),
('3XrBtx9eX7mQE6EqWHPf1B','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0M',NULL),
('3XrBtx9eX7mQE6EqWHPf1C','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0K',NULL),
('3XrBtx9eX7mQE6EqWHPf1E','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0M',NULL),
('3XrBtx9eX7mQE6EqWHPf1F','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0M',NULL),
('3XrBtx9eX7mQE6EqWHPf1L','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi0I',NULL),
('3XrBtx9eX7mQE6EqWHPf1Q','Türelement 2-flg - Drehflügel - Glas','type','1$UAPR7cnBcfINKulawOwD',NULL),
('3XrBtx9eX7mQE6EqWHPf1S','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0G',NULL),
('3XrBtx9eX7mQE6EqWHPf1T','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0G',NULL),
('3XrBtx9eX7mQE6EqWHPf1W','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0V',NULL),
('3XrBtx9eX7mQE6EqWHPf1X','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0V',NULL),
('3XrBtx9eX7mQE6EqWHPf1Y','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0V',NULL),
('3XrBtx9eX7mQE6EqWHPf1Z','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0V',NULL),
('3XrBtx9eX7mQE6EqWHPf1_','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0O',NULL),
('3XrBtx9eX7mQE6EqWHPf1a','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0U',NULL),
('3XrBtx9eX7mQE6EqWHPf1b','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0U',NULL),
('3XrBtx9eX7mQE6EqWHPf1c','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0V',NULL),
('3XrBtx9eX7mQE6EqWHPf1d','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0V',NULL),
('3XrBtx9eX7mQE6EqWHPf1e','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0U',NULL),
('3XrBtx9eX7mQE6EqWHPf1f','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0U',NULL),
('3XrBtx9eX7mQE6EqWHPf1g','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0U',NULL),
('3XrBtx9eX7mQE6EqWHPf1h','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0U',NULL),
('3XrBtx9eX7mQE6EqWHPf1i','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0T',NULL),
('3XrBtx9eX7mQE6EqWHPf1j','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi02',NULL),
('3XrBtx9eX7mQE6EqWHPf1k','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0V',NULL),
('3XrBtx9eX7mQE6EqWHPf1l','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0S',NULL),
('3XrBtx9eX7mQE6EqWHPf1m','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0R',NULL),
('3XrBtx9eX7mQE6EqWHPf1n','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0R',NULL),
('3XrBtx9eX7mQE6EqWHPf1o','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi0L',NULL),
('3XrBtx9eX7mQE6EqWHPf1p','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0Q',NULL),
('3XrBtx9eX7mQE6EqWHPf1q','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0R',NULL),
('3XrBtx9eX7mQE6EqWHPf1r','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0O',NULL),
('3XrBtx9eX7mQE6EqWHPf1s','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0R',NULL),
('3XrBtx9eX7mQE6EqWHPf1t','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0R',NULL),
('3XrBtx9eX7mQE6EqWHPf1u','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0O',NULL),
('3XrBtx9eX7mQE6EqWHPf1v','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0O',NULL),
('3XrBtx9eX7mQE6EqWHPf1w','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0O',NULL),
('3XrBtx9eX7mQE6EqWHPf1x','Verglasung','type','3XrBtx9eX7mQE6EqWHPi0O',NULL),
('3XrBtx9eX7mQE6EqWHPf1y','Verglasung','type','1Atj4lkpv3qwTaPKeAZTm3',NULL),
('3XrBtx9eX7mQE6EqWHPf1z','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi0U',NULL),
('3XrBtx9eX7mQE6EqWHPf20','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf21','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf22','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf23','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf24','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf25','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf26','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf27','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf28','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf29','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf2A','6 x 10 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTm7',NULL),
('3XrBtx9eX7mQE6EqWHPf2B','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf2C','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf2D','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf2E','6 x 10 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTm0',NULL),
('3XrBtx9eX7mQE6EqWHPf2F','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1l',NULL),
('3XrBtx9eX7mQE6EqWHPf2G','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf2H','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf2I','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf2J','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf2K','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf2L','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf2M','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf2N','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf2O','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf2P','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf2Q','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf2R','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf2S','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1Y',NULL),
('3XrBtx9eX7mQE6EqWHPf2T','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf2U','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf2V','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf2m','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf2n','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf2o','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf2p','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf2q','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1d',NULL),
('3XrBtx9eX7mQE6EqWHPf2r','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf2t','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1i',NULL),
('3XrBtx9eX7mQE6EqWHPf2w','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1j',NULL),
('3XrBtx9eX7mQE6EqWHPf3W','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1e',NULL),
('3XrBtx9eX7mQE6EqWHPf3Y','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1e',NULL),
('3XrBtx9eX7mQE6EqWHPf3_','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1e',NULL),
('3XrBtx9eX7mQE6EqWHPf3b','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1e',NULL),
('3XrBtx9eX7mQE6EqWHPf3c','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1e',NULL),
('3XrBtx9eX7mQE6EqWHPf3e','Verglasung','type','1Atj4lkpv3qwTaPKeAZTm1',NULL),
('3XrBtx9eX7mQE6EqWHPf3f','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf3g','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1e',NULL),
('3XrBtx9eX7mQE6EqWHPf3i','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf3j','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf3k','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf3l','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1k',NULL),
('3XrBtx9eX7mQE6EqWHPf3m','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi1h',NULL),
('3XrBtx9eX7mQE6EqWHPf3o','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi1g',NULL),
('3XrBtx9eX7mQE6EqWHPf3q','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1e',NULL),
('3XrBtx9eX7mQE6EqWHPf3s','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1e',NULL),
('3XrBtx9eX7mQE6EqWHPf3u','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1e',NULL),
('3XrBtx9eX7mQE6EqWHPf3w','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1e',NULL),
('3XrBtx9eX7mQE6EqWHPf3y','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1e',NULL),
('3XrBtx9eX7mQE6EqWHPf40','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1Y',NULL),
('3XrBtx9eX7mQE6EqWHPf41','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf42','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf43','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf44','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf45','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf46','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf47','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf48','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf49','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf4A','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf4B','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf4C','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf4D','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf4E','6 x 10 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTm7',NULL),
('3XrBtx9eX7mQE6EqWHPf4F','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf4G','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1$',NULL),
('3XrBtx9eX7mQE6EqWHPf4H','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1$',NULL),
('3XrBtx9eX7mQE6EqWHPf4I','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1$',NULL),
('3XrBtx9eX7mQE6EqWHPf4J','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1$',NULL),
('3XrBtx9eX7mQE6EqWHPf4K','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf4L','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf4M','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1$',NULL),
('3XrBtx9eX7mQE6EqWHPf4N','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf4O','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1_',NULL),
('3XrBtx9eX7mQE6EqWHPf4P','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1_',NULL),
('3XrBtx9eX7mQE6EqWHPf4Q','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1$',NULL),
('3XrBtx9eX7mQE6EqWHPf4R','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1_',NULL),
('3XrBtx9eX7mQE6EqWHPf4S','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf4T','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf4U','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf4V','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1z',NULL),
('3XrBtx9eX7mQE6EqWHPf4m','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1_',NULL),
('3XrBtx9eX7mQE6EqWHPf4n','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1_',NULL),
('3XrBtx9eX7mQE6EqWHPf4o','6 x 10 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTm0',NULL),
('3XrBtx9eX7mQE6EqWHPf4p','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1X',NULL),
('3XrBtx9eX7mQE6EqWHPf4q','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf4r','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf4s','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1_',NULL),
('3XrBtx9eX7mQE6EqWHPf4t','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1y',NULL),
('3XrBtx9eX7mQE6EqWHPf4u','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1d',NULL),
('3XrBtx9eX7mQE6EqWHPf4v','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1$',NULL),
('3XrBtx9eX7mQE6EqWHPf4x','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1c',NULL),
('3XrBtx9eX7mQE6EqWHPf4y','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1a',NULL),
('3XrBtx9eX7mQE6EqWHPf4z','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1b',NULL),
('3XrBtx9eX7mQE6EqWHPf50','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf51','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf52','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf53','6 x 10 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTm4',NULL),
('3XrBtx9eX7mQE6EqWHPf54','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1t',NULL),
('3XrBtx9eX7mQE6EqWHPf55','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf56','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf57','6 x 10 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTm5',NULL),
('3XrBtx9eX7mQE6EqWHPf58','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf59','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf5A','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf5B','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf5C','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1q',NULL),
('3XrBtx9eX7mQE6EqWHPf5D','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1r',NULL),
('3XrBtx9eX7mQE6EqWHPf5E','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf5G','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf5H','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf5I','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf5J','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf5K','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf5L','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1m',NULL),
('3XrBtx9eX7mQE6EqWHPf5M','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf5N','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf5O','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf5P','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf5Q','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf5R','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1p',NULL),
('3XrBtx9eX7mQE6EqWHPf5S','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf5T','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf5U','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf5V','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf5W','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1u',NULL),
('3XrBtx9eX7mQE6EqWHPf5Y','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1u',NULL),
('3XrBtx9eX7mQE6EqWHPf5_','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1x',NULL),
('3XrBtx9eX7mQE6EqWHPf5a','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1u',NULL),
('3XrBtx9eX7mQE6EqWHPf5c','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1u',NULL),
('3XrBtx9eX7mQE6EqWHPf5f','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1x',NULL),
('3XrBtx9eX7mQE6EqWHPf5g','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1u',NULL),
('3XrBtx9eX7mQE6EqWHPf5i','Verglasung','type','1Atj4lkpv3qwTaPKeAZTm6',NULL),
('3XrBtx9eX7mQE6EqWHPf5j','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1_',NULL),
('3XrBtx9eX7mQE6EqWHPf5k','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1x',NULL),
('3XrBtx9eX7mQE6EqWHPf5o','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf5q','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1x',NULL),
('3XrBtx9eX7mQE6EqWHPf5s','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi1w',NULL),
('3XrBtx9eX7mQE6EqWHPf5u','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1x',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3XrBtx9eX7mQE6EqWHPf5w','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1x',NULL),
('3XrBtx9eX7mQE6EqWHPf5y','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1x',NULL),
('3XrBtx9eX7mQE6EqWHPf6$','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1F',NULL),
('3XrBtx9eX7mQE6EqWHPf69','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi1E',NULL),
('3XrBtx9eX7mQE6EqWHPf6D','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1F',NULL),
('3XrBtx9eX7mQE6EqWHPf6F','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1F',NULL),
('3XrBtx9eX7mQE6EqWHPf6X','Verglasung','type','1Atj4lkpv3qwTaPKeAZTmx',NULL),
('3XrBtx9eX7mQE6EqWHPf6Y','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1F',NULL),
('3XrBtx9eX7mQE6EqWHPf6Z','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1F',NULL),
('3XrBtx9eX7mQE6EqWHPf6a','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf6b','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf6c','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf6d','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf6e','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf6f','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf6g','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf6h','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf6i','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf6j','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf6k','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1o',NULL),
('3XrBtx9eX7mQE6EqWHPf6l','6 x 10 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi1D',NULL),
('3XrBtx9eX7mQE6EqWHPf6n','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1F',NULL),
('3XrBtx9eX7mQE6EqWHPf6p','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1F',NULL),
('3XrBtx9eX7mQE6EqWHPf6r','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1F',NULL),
('3XrBtx9eX7mQE6EqWHPf6t','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1F',NULL),
('3XrBtx9eX7mQE6EqWHPf6v','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1F',NULL),
('3XrBtx9eX7mQE6EqWHPf6x','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1F',NULL),
('3XrBtx9eX7mQE6EqWHPfA$','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1N',NULL),
('3XrBtx9eX7mQE6EqWHPfA0','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfA1','6 x 12','type','3XrBtx9eX7mQE6EqWHPi13',NULL),
('3XrBtx9eX7mQE6EqWHPfA2','6 x 12','type','3XrBtx9eX7mQE6EqWHPi12',NULL),
('3XrBtx9eX7mQE6EqWHPfA3','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1G',NULL),
('3XrBtx9eX7mQE6EqWHPfA4','6 x 12','type','3XrBtx9eX7mQE6EqWHPi10',NULL),
('3XrBtx9eX7mQE6EqWHPfA5','6 x 12','type','3XrBtx9eX7mQE6EqWHPi11',NULL),
('3XrBtx9eX7mQE6EqWHPfA6','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1M',NULL),
('3XrBtx9eX7mQE6EqWHPfA7','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1N',NULL),
('3XrBtx9eX7mQE6EqWHPfA8','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1O',NULL),
('3XrBtx9eX7mQE6EqWHPfA9','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1P',NULL),
('3XrBtx9eX7mQE6EqWHPfAA','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1Q',NULL),
('3XrBtx9eX7mQE6EqWHPfAB','6 x 12','type','3XrBtx9eX7mQE6EqWHPi17',NULL),
('3XrBtx9eX7mQE6EqWHPfAC','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('3XrBtx9eX7mQE6EqWHPfAE','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1U',NULL),
('3XrBtx9eX7mQE6EqWHPfAG','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1O',NULL),
('3XrBtx9eX7mQE6EqWHPfAH','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1P',NULL),
('3XrBtx9eX7mQE6EqWHPfAI','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1Q',NULL),
('3XrBtx9eX7mQE6EqWHPfAJ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1A',NULL),
('3XrBtx9eX7mQE6EqWHPfAK','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('3XrBtx9eX7mQE6EqWHPfAM','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1U',NULL),
('3XrBtx9eX7mQE6EqWHPfAO','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1S',NULL),
('3XrBtx9eX7mQE6EqWHPfAQ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1V',NULL),
('3XrBtx9eX7mQE6EqWHPfAT','6 x 12','type','3XrBtx9eX7mQE6EqWHPi16',NULL),
('3XrBtx9eX7mQE6EqWHPfAW','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1O',NULL),
('3XrBtx9eX7mQE6EqWHPfAX','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1P',NULL),
('3XrBtx9eX7mQE6EqWHPfAY','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1Q',NULL),
('3XrBtx9eX7mQE6EqWHPfAZ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1A',NULL),
('3XrBtx9eX7mQE6EqWHPfA_','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1M',NULL),
('3XrBtx9eX7mQE6EqWHPfAc','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1U',NULL),
('3XrBtx9eX7mQE6EqWHPfAm','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1S',NULL),
('3XrBtx9eX7mQE6EqWHPfAo','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1V',NULL),
('3XrBtx9eX7mQE6EqWHPfAr','6 x 12','type','3XrBtx9eX7mQE6EqWHPi15',NULL),
('3XrBtx9eX7mQE6EqWHPfAt','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1B',NULL),
('3XrBtx9eX7mQE6EqWHPfAu','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfAv','6 x 12','type','3XrBtx9eX7mQE6EqWHPi13',NULL),
('3XrBtx9eX7mQE6EqWHPfAw','6 x 12','type','3XrBtx9eX7mQE6EqWHPi12',NULL),
('3XrBtx9eX7mQE6EqWHPfAx','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1G',NULL),
('3XrBtx9eX7mQE6EqWHPfAy','6 x 12','type','3XrBtx9eX7mQE6EqWHPi10',NULL),
('3XrBtx9eX7mQE6EqWHPfAz','6 x 12','type','3XrBtx9eX7mQE6EqWHPi11',NULL),
('3XrBtx9eX7mQE6EqWHPfB0','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1O',NULL),
('3XrBtx9eX7mQE6EqWHPfB1','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1P',NULL),
('3XrBtx9eX7mQE6EqWHPfB2','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1Q',NULL),
('3XrBtx9eX7mQE6EqWHPfB3','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1A',NULL),
('3XrBtx9eX7mQE6EqWHPfB4','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('3XrBtx9eX7mQE6EqWHPfB6','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1U',NULL),
('3XrBtx9eX7mQE6EqWHPfB8','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1S',NULL),
('3XrBtx9eX7mQE6EqWHPfBA','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1V',NULL),
('3XrBtx9eX7mQE6EqWHPfBD','6 x 12','type','3XrBtx9eX7mQE6EqWHPi16',NULL),
('3XrBtx9eX7mQE6EqWHPfBG','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2i',NULL),
('3XrBtx9eX7mQE6EqWHPfBI','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2l',NULL),
('3XrBtx9eX7mQE6EqWHPfBL','6 x 12','type','3XrBtx9eX7mQE6EqWHPi15',NULL),
('3XrBtx9eX7mQE6EqWHPfBN','Verglasung','type','3XrBtx9eX7mQE6EqWHPi14',NULL),
('3XrBtx9eX7mQE6EqWHPfBO','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfBP','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfBQ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1J',NULL),
('3XrBtx9eX7mQE6EqWHPfBR','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1G',NULL),
('3XrBtx9eX7mQE6EqWHPfBS','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1K',NULL),
('3XrBtx9eX7mQE6EqWHPfBT','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1L',NULL),
('3XrBtx9eX7mQE6EqWHPfBU','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1M',NULL),
('3XrBtx9eX7mQE6EqWHPfBV','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1N',NULL),
('3XrBtx9eX7mQE6EqWHPfBW','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1S',NULL),
('3XrBtx9eX7mQE6EqWHPfBY','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1V',NULL),
('3XrBtx9eX7mQE6EqWHPfB_','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1U',NULL),
('3XrBtx9eX7mQE6EqWHPfBb','6 x 12','type','3XrBtx9eX7mQE6EqWHPi15',NULL),
('3XrBtx9eX7mQE6EqWHPfBd','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1B',NULL),
('3XrBtx9eX7mQE6EqWHPfBe','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfBf','6 x 12','type','3XrBtx9eX7mQE6EqWHPi13',NULL),
('3XrBtx9eX7mQE6EqWHPfBg','6 x 12','type','3XrBtx9eX7mQE6EqWHPi12',NULL),
('3XrBtx9eX7mQE6EqWHPfBh','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1G',NULL),
('3XrBtx9eX7mQE6EqWHPfBi','6 x 12','type','3XrBtx9eX7mQE6EqWHPi10',NULL),
('3XrBtx9eX7mQE6EqWHPfBj','6 x 12','type','3XrBtx9eX7mQE6EqWHPi11',NULL),
('3XrBtx9eX7mQE6EqWHPfBk','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1M',NULL),
('3XrBtx9eX7mQE6EqWHPfBl','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1N',NULL),
('3XrBtx9eX7mQE6EqWHPfBm','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfBn','6 x 12','type','3XrBtx9eX7mQE6EqWHPi13',NULL),
('3XrBtx9eX7mQE6EqWHPfBo','6 x 12','type','3XrBtx9eX7mQE6EqWHPi12',NULL),
('3XrBtx9eX7mQE6EqWHPfBp','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1G',NULL),
('3XrBtx9eX7mQE6EqWHPfBq','6 x 12','type','3XrBtx9eX7mQE6EqWHPi10',NULL),
('3XrBtx9eX7mQE6EqWHPfBr','6 x 12','type','3XrBtx9eX7mQE6EqWHPi11',NULL),
('3XrBtx9eX7mQE6EqWHPfBs','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1M',NULL),
('3XrBtx9eX7mQE6EqWHPfBt','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1N',NULL),
('3XrBtx9eX7mQE6EqWHPfBu','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1O',NULL),
('3XrBtx9eX7mQE6EqWHPfBv','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1P',NULL),
('3XrBtx9eX7mQE6EqWHPfBw','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1Q',NULL),
('3XrBtx9eX7mQE6EqWHPfBx','6 x 12','type','3XrBtx9eX7mQE6EqWHPi17',NULL),
('3XrBtx9eX7mQE6EqWHPfBy','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('3XrBtx9eX7mQE6EqWHPfC3','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1S',NULL),
('3XrBtx9eX7mQE6EqWHPfC4','6 x 12','type','1Atj4lkpv3qwTaPKeAZTmu',NULL),
('3XrBtx9eX7mQE6EqWHPfC5','6 x 12','type','3XrBtx9eX7mQE6EqWHPi12',NULL),
('3XrBtx9eX7mQE6EqWHPfC6','Verglasung','type','1Atj4lkpv3qwTaPKeAZTmw',NULL),
('3XrBtx9eX7mQE6EqWHPfC8','6 x 12','type','3XrBtx9eX7mQE6EqWHPi13',NULL),
('3XrBtx9eX7mQE6EqWHPfC9','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1M',NULL),
('3XrBtx9eX7mQE6EqWHPfCA','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1G',NULL),
('3XrBtx9eX7mQE6EqWHPfCB','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfCC','6 x 12','type','3XrBtx9eX7mQE6EqWHPi11',NULL),
('3XrBtx9eX7mQE6EqWHPfCD','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1Q',NULL),
('3XrBtx9eX7mQE6EqWHPfCE','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1N',NULL),
('3XrBtx9eX7mQE6EqWHPfCF','6 x 12','type','3XrBtx9eX7mQE6EqWHPi10',NULL),
('3XrBtx9eX7mQE6EqWHPfCG','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1M',NULL),
('3XrBtx9eX7mQE6EqWHPfCH','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1N',NULL),
('3XrBtx9eX7mQE6EqWHPfCI','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfCJ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi13',NULL),
('3XrBtx9eX7mQE6EqWHPfCK','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1Q',NULL),
('3XrBtx9eX7mQE6EqWHPfCL','6 x 12','type','1Atj4lkpv3qwTaPKeAZTmv',NULL),
('3XrBtx9eX7mQE6EqWHPfCM','6 x 12','type','3XrBtx9eX7mQE6EqWHPi10',NULL),
('3XrBtx9eX7mQE6EqWHPfCN','6 x 12','type','3XrBtx9eX7mQE6EqWHPi11',NULL),
('3XrBtx9eX7mQE6EqWHPfCO','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1U',NULL),
('3XrBtx9eX7mQE6EqWHPfCQ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1O',NULL),
('3XrBtx9eX7mQE6EqWHPfCR','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1P',NULL),
('3XrBtx9eX7mQE6EqWHPfCT','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1V',NULL),
('3XrBtx9eX7mQE6EqWHPfCV','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('3XrBtx9eX7mQE6EqWHPfCW','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfCX','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfCY','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1J',NULL),
('3XrBtx9eX7mQE6EqWHPfCZ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1G',NULL),
('3XrBtx9eX7mQE6EqWHPfCa','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1K',NULL),
('3XrBtx9eX7mQE6EqWHPfCb','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1L',NULL),
('3XrBtx9eX7mQE6EqWHPfCc','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1M',NULL),
('3XrBtx9eX7mQE6EqWHPfCd','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1N',NULL),
('3XrBtx9eX7mQE6EqWHPfCe','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1O',NULL),
('3XrBtx9eX7mQE6EqWHPfCf','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1P',NULL),
('3XrBtx9eX7mQE6EqWHPfCg','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1Q',NULL),
('3XrBtx9eX7mQE6EqWHPfCh','6 x 12','type','3XrBtx9eX7mQE6EqWHPi17',NULL),
('3XrBtx9eX7mQE6EqWHPfCi','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('3XrBtx9eX7mQE6EqWHPfCk','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1U',NULL),
('3XrBtx9eX7mQE6EqWHPfCm','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1P',NULL),
('3XrBtx9eX7mQE6EqWHPfCn','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1U',NULL),
('3XrBtx9eX7mQE6EqWHPfCo','6 x 12','type','1Atj4lkpv3qwTaPKeAZTmv',NULL),
('3XrBtx9eX7mQE6EqWHPfCp','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1O',NULL),
('3XrBtx9eX7mQE6EqWHPfCq','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('3XrBtx9eX7mQE6EqWHPfCu','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2i',NULL),
('3XrBtx9eX7mQE6EqWHPfCw','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2l',NULL),
('3XrBtx9eX7mQE6EqWHPfCz','6 x 12','type','3XrBtx9eX7mQE6EqWHPi16',NULL),
('3XrBtx9eX7mQE6EqWHPfD$','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1Q',NULL),
('3XrBtx9eX7mQE6EqWHPfD9','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('3XrBtx9eX7mQE6EqWHPfDD','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2i',NULL),
('3XrBtx9eX7mQE6EqWHPfDF','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2l',NULL),
('3XrBtx9eX7mQE6EqWHPfDY','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1P',NULL),
('3XrBtx9eX7mQE6EqWHPfDZ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1U',NULL),
('3XrBtx9eX7mQE6EqWHPfD_','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1L',NULL),
('3XrBtx9eX7mQE6EqWHPfDa','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1V',NULL),
('3XrBtx9eX7mQE6EqWHPfDc','Türelement 1-flg - Drehflügel - Glas','type','0w3ZvGSKXFJhKpXN_PArsj',NULL),
('3XrBtx9eX7mQE6EqWHPfDf','Verglasung','type','1Atj4lkpv3qwTaPKeAZTmw',NULL),
('3XrBtx9eX7mQE6EqWHPfDg','Verglasung','type','3XrBtx9eX7mQE6EqWHPi1S',NULL),
('3XrBtx9eX7mQE6EqWHPfDi','6 x 12','type','3XrBtx9eX7mQE6EqWHPi12',NULL),
('3XrBtx9eX7mQE6EqWHPfDj','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1G',NULL),
('3XrBtx9eX7mQE6EqWHPfDl','6 x 12','type','1Atj4lkpv3qwTaPKeAZTmu',NULL),
('3XrBtx9eX7mQE6EqWHPfDm','Verglasung','type','1Atj4lkpv3qwTaPKeAZTm$',NULL),
('3XrBtx9eX7mQE6EqWHPfDq','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1G',NULL),
('3XrBtx9eX7mQE6EqWHPfDr','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfDs','6 x 12','type','1Atj4lkpv3qwTaPKeAZTmu',NULL),
('3XrBtx9eX7mQE6EqWHPfDt','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1J',NULL),
('3XrBtx9eX7mQE6EqWHPfDu','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1N',NULL),
('3XrBtx9eX7mQE6EqWHPfDv','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1K',NULL),
('3XrBtx9eX7mQE6EqWHPfDw','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1H',NULL),
('3XrBtx9eX7mQE6EqWHPfDx','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1M',NULL),
('3XrBtx9eX7mQE6EqWHPfDy','6 x 12','type','1Atj4lkpv3qwTaPKeAZTmv',NULL),
('3XrBtx9eX7mQE6EqWHPfDz','6 x 12','type','3XrBtx9eX7mQE6EqWHPi1O',NULL),
('3XrBtx9eX7mQE6EqWHPfML',NULL,'layer_set',NULL,'Floor:FB 15.0 - Fliesen 50 x 50'),
('3XrBtx9eX7mQE6EqWHPfMe',NULL,'layer_set',NULL,'Floor:FB 15.0 - Fliesen 50 x 50'),
('3XrBtx9eX7mQE6EqWHPfN$','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfN4',NULL,'layer_set',NULL,'Basic Wall:Lamelle 11.5'),
('3XrBtx9eX7mQE6EqWHPfN5','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfN8','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfN9','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfNA','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfNB','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfNG','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2c',NULL),
('3XrBtx9eX7mQE6EqWHPfNH','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2z',NULL),
('3XrBtx9eX7mQE6EqWHPfNI','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2g',NULL),
('3XrBtx9eX7mQE6EqWHPfNJ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2d',NULL),
('3XrBtx9eX7mQE6EqWHPfNW','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3XrBtx9eX7mQE6EqWHPfNX','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfNY','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfNZ','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfN_',NULL,'layer_set',NULL,'Basic Wall:Lamelle 11.5'),
('3XrBtx9eX7mQE6EqWHPfNa',NULL,'layer_set',NULL,'Basic Wall:Lamelle 11.5'),
('3XrBtx9eX7mQE6EqWHPfNc','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfNd','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfNn',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfNq',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfNr',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfNs',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfNt',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfNw',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfNy','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfNz','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfO$','6 x 12','type','3XrBtx9eX7mQE6EqWHPi20',NULL),
('3XrBtx9eX7mQE6EqWHPfO1','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2w',NULL),
('3XrBtx9eX7mQE6EqWHPfO3','Türelement 2-flg - Drehflügel - Glas','type','2ghWwTEr94zBRURv0ycw_1',NULL),
('3XrBtx9eX7mQE6EqWHPfO4','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2x',NULL),
('3XrBtx9eX7mQE6EqWHPfO5','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2u',NULL),
('3XrBtx9eX7mQE6EqWHPfO6','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2x',NULL),
('3XrBtx9eX7mQE6EqWHPfO7','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2x',NULL),
('3XrBtx9eX7mQE6EqWHPfO8','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2w',NULL),
('3XrBtx9eX7mQE6EqWHPfO9','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2_',NULL),
('3XrBtx9eX7mQE6EqWHPfOA','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2v',NULL),
('3XrBtx9eX7mQE6EqWHPfOB','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2x',NULL),
('3XrBtx9eX7mQE6EqWHPfOC','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2y',NULL),
('3XrBtx9eX7mQE6EqWHPfOD','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2z',NULL),
('3XrBtx9eX7mQE6EqWHPfOE','6 x 12','type','3XrBtx9eX7mQE6EqWHPi20',NULL),
('3XrBtx9eX7mQE6EqWHPfOF','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2$',NULL),
('3XrBtx9eX7mQE6EqWHPfOH','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2s',NULL),
('3XrBtx9eX7mQE6EqWHPfOI','6 x 12','type','3XrBtx9eX7mQE6EqWHPi20',NULL),
('3XrBtx9eX7mQE6EqWHPfOJ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2V',NULL),
('3XrBtx9eX7mQE6EqWHPfOL','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2q',NULL),
('3XrBtx9eX7mQE6EqWHPfON','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2t',NULL),
('3XrBtx9eX7mQE6EqWHPfOP','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2q',NULL),
('3XrBtx9eX7mQE6EqWHPfOR','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2q',NULL),
('3XrBtx9eX7mQE6EqWHPfOT','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2s',NULL),
('3XrBtx9eX7mQE6EqWHPfOV','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2q',NULL),
('3XrBtx9eX7mQE6EqWHPfOW','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2V',NULL),
('3XrBtx9eX7mQE6EqWHPfOX','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2V',NULL),
('3XrBtx9eX7mQE6EqWHPfOY','6 x 12','type','3XrBtx9eX7mQE6EqWHPi20',NULL),
('3XrBtx9eX7mQE6EqWHPfOZ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi20',NULL),
('3XrBtx9eX7mQE6EqWHPfO_','6 x 12','type','3XrBtx9eX7mQE6EqWHPi20',NULL),
('3XrBtx9eX7mQE6EqWHPfOa','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2V',NULL),
('3XrBtx9eX7mQE6EqWHPfOb','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2V',NULL),
('3XrBtx9eX7mQE6EqWHPfOc','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2V',NULL),
('3XrBtx9eX7mQE6EqWHPfOd','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2V',NULL),
('3XrBtx9eX7mQE6EqWHPfOe','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2d',NULL),
('3XrBtx9eX7mQE6EqWHPfOf','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2V',NULL),
('3XrBtx9eX7mQE6EqWHPfOg','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2d',NULL),
('3XrBtx9eX7mQE6EqWHPfOh','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2a',NULL),
('3XrBtx9eX7mQE6EqWHPfOi','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2d',NULL),
('3XrBtx9eX7mQE6EqWHPfOj','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2W',NULL),
('3XrBtx9eX7mQE6EqWHPfOk','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2b',NULL),
('3XrBtx9eX7mQE6EqWHPfOl','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2S',NULL),
('3XrBtx9eX7mQE6EqWHPfOm','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2Y',NULL),
('3XrBtx9eX7mQE6EqWHPfOn','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2Z',NULL),
('3XrBtx9eX7mQE6EqWHPfOo','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2z',NULL),
('3XrBtx9eX7mQE6EqWHPfOp','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2z',NULL),
('3XrBtx9eX7mQE6EqWHPfOq','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2_',NULL),
('3XrBtx9eX7mQE6EqWHPfOr','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2_',NULL),
('3XrBtx9eX7mQE6EqWHPfOs','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2$',NULL),
('3XrBtx9eX7mQE6EqWHPfOt','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2_',NULL),
('3XrBtx9eX7mQE6EqWHPfOu','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2X',NULL),
('3XrBtx9eX7mQE6EqWHPfOv','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2c',NULL),
('3XrBtx9eX7mQE6EqWHPfOw','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2U',NULL),
('3XrBtx9eX7mQE6EqWHPfOx','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2W',NULL),
('3XrBtx9eX7mQE6EqWHPfOy','6 x 12','type','3XrBtx9eX7mQE6EqWHPi20',NULL),
('3XrBtx9eX7mQE6EqWHPfOz','6 x 12','type','3XrBtx9eX7mQE6EqWHPi20',NULL),
('3XrBtx9eX7mQE6EqWHPfP$','6 x 12','type','3XrBtx9eX7mQE6EqWHPi21',NULL),
('3XrBtx9eX7mQE6EqWHPfP1','Türelement 1-flg - Drehflügel - Glas','type','3BLpMIWqv1awpIfWQzfSES',NULL),
('3XrBtx9eX7mQE6EqWHPfP2','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfP3',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfP5','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2M',NULL),
('3XrBtx9eX7mQE6EqWHPfP7','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2H',NULL),
('3XrBtx9eX7mQE6EqWHPfP9','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2K',NULL),
('3XrBtx9eX7mQE6EqWHPfPB','Türelement 2-flg - Drehflügel - Glas','type','0JMBoqfKn41fRZpsm_WbL6',NULL),
('3XrBtx9eX7mQE6EqWHPfPD','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2Q',NULL),
('3XrBtx9eX7mQE6EqWHPfPF','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2L',NULL),
('3XrBtx9eX7mQE6EqWHPfPI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3i',NULL),
('3XrBtx9eX7mQE6EqWHPfPK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3j',NULL),
('3XrBtx9eX7mQE6EqWHPfPL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6b',NULL),
('3XrBtx9eX7mQE6EqWHPfPP',NULL,'layer_set',NULL,'Basic Wall:Lamelle 11.5'),
('3XrBtx9eX7mQE6EqWHPfPQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi2I',NULL),
('3XrBtx9eX7mQE6EqWHPfPR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi2J',NULL),
('3XrBtx9eX7mQE6EqWHPfPS','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfPT','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfPU','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfPW','6 x 12','type','3XrBtx9eX7mQE6EqWHPi25',NULL),
('3XrBtx9eX7mQE6EqWHPfPX','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2A',NULL),
('3XrBtx9eX7mQE6EqWHPfPY','6 x 12','type','3XrBtx9eX7mQE6EqWHPi27',NULL),
('3XrBtx9eX7mQE6EqWHPfPZ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi24',NULL),
('3XrBtx9eX7mQE6EqWHPfP_','6 x 12','type','3XrBtx9eX7mQE6EqWHPi20',NULL),
('3XrBtx9eX7mQE6EqWHPfPa','6 x 12','type','3XrBtx9eX7mQE6EqWHPi29',NULL),
('3XrBtx9eX7mQE6EqWHPfPb','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2E',NULL),
('3XrBtx9eX7mQE6EqWHPfPc','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2B',NULL),
('3XrBtx9eX7mQE6EqWHPfPd','6 x 12','type','3XrBtx9eX7mQE6EqWHPi28',NULL),
('3XrBtx9eX7mQE6EqWHPfPf','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2D',NULL),
('3XrBtx9eX7mQE6EqWHPfPg','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2F',NULL),
('3XrBtx9eX7mQE6EqWHPfPh','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2C',NULL),
('3XrBtx9eX7mQE6EqWHPfPi','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2m',NULL),
('3XrBtx9eX7mQE6EqWHPfPj','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2n',NULL),
('3XrBtx9eX7mQE6EqWHPfPk','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2o',NULL),
('3XrBtx9eX7mQE6EqWHPfPl','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2p',NULL),
('3XrBtx9eX7mQE6EqWHPfPn','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2P',NULL),
('3XrBtx9eX7mQE6EqWHPfPo','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2R',NULL),
('3XrBtx9eX7mQE6EqWHPfPp','Verglasung','type','3XrBtx9eX7mQE6EqWHPi2O',NULL),
('3XrBtx9eX7mQE6EqWHPfPq','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2V',NULL),
('3XrBtx9eX7mQE6EqWHPfPr','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2V',NULL),
('3XrBtx9eX7mQE6EqWHPfPs','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2U',NULL),
('3XrBtx9eX7mQE6EqWHPfPt','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2V',NULL),
('3XrBtx9eX7mQE6EqWHPfPu','6 x 12','type','3XrBtx9eX7mQE6EqWHPi22',NULL),
('3XrBtx9eX7mQE6EqWHPfPv','6 x 12','type','3XrBtx9eX7mQE6EqWHPi23',NULL),
('3XrBtx9eX7mQE6EqWHPfPw','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2S',NULL),
('3XrBtx9eX7mQE6EqWHPfPx','6 x 12','type','3XrBtx9eX7mQE6EqWHPi2T',NULL),
('3XrBtx9eX7mQE6EqWHPfPy','6 x 12','type','3XrBtx9eX7mQE6EqWHPi20',NULL),
('3XrBtx9eX7mQE6EqWHPfPz','6 x 12','type','3XrBtx9eX7mQE6EqWHPi26',NULL),
('3XrBtx9eX7mQE6EqWHPfQ$','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmy',NULL),
('3XrBtx9eX7mQE6EqWHPfQ0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfQ1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfQ2','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3Z',NULL),
('3XrBtx9eX7mQE6EqWHPfQ3','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmy',NULL),
('3XrBtx9eX7mQE6EqWHPfQ4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfQ5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfQ6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfQ7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfQ8','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3c',NULL),
('3XrBtx9eX7mQE6EqWHPfQ9','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3s',NULL),
('3XrBtx9eX7mQE6EqWHPfQB','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3n',NULL),
('3XrBtx9eX7mQE6EqWHPfQC','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3a',NULL),
('3XrBtx9eX7mQE6EqWHPfQD','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmz',NULL),
('3XrBtx9eX7mQE6EqWHPfQE','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3d',NULL),
('3XrBtx9eX7mQE6EqWHPfQF','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3s',NULL),
('3XrBtx9eX7mQE6EqWHPfQG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3x',NULL),
('3XrBtx9eX7mQE6EqWHPfQH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3x',NULL),
('3XrBtx9eX7mQE6EqWHPfQI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3x',NULL),
('3XrBtx9eX7mQE6EqWHPfQJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3x',NULL),
('3XrBtx9eX7mQE6EqWHPfQK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3v',NULL),
('3XrBtx9eX7mQE6EqWHPfQL','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTmp',NULL),
('3XrBtx9eX7mQE6EqWHPfQM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4_',NULL),
('3XrBtx9eX7mQE6EqWHPfQN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4v',NULL),
('3XrBtx9eX7mQE6EqWHPfQP','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3$',NULL),
('3XrBtx9eX7mQE6EqWHPfQQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4u',NULL),
('3XrBtx9eX7mQE6EqWHPfQR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4v',NULL),
('3XrBtx9eX7mQE6EqWHPfQS','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3Y',NULL),
('3XrBtx9eX7mQE6EqWHPfQT','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3z',NULL),
('3XrBtx9eX7mQE6EqWHPfQU','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3y',NULL),
('3XrBtx9eX7mQE6EqWHPfQV','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3z',NULL),
('3XrBtx9eX7mQE6EqWHPfQW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfQX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfQY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfQZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfQ_','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3Z',NULL),
('3XrBtx9eX7mQE6EqWHPfQa','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfQb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3h',NULL),
('3XrBtx9eX7mQE6EqWHPfQc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfQd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3O',NULL),
('3XrBtx9eX7mQE6EqWHPfQe','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfQf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3e',NULL),
('3XrBtx9eX7mQE6EqWHPfQg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfQh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3O',NULL),
('3XrBtx9eX7mQE6EqWHPfQi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3l',NULL),
('3XrBtx9eX7mQE6EqWHPfQj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3l',NULL),
('3XrBtx9eX7mQE6EqWHPfQk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3f',NULL),
('3XrBtx9eX7mQE6EqWHPfQl','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTm_',NULL),
('3XrBtx9eX7mQE6EqWHPfQm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3x',NULL),
('3XrBtx9eX7mQE6EqWHPfQn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3x',NULL),
('3XrBtx9eX7mQE6EqWHPfQo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3g',NULL),
('3XrBtx9eX7mQE6EqWHPfQp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3g',NULL),
('3XrBtx9eX7mQE6EqWHPfQr','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3$',NULL),
('3XrBtx9eX7mQE6EqWHPfQs','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3x',NULL),
('3XrBtx9eX7mQE6EqWHPfQt','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3x',NULL),
('3XrBtx9eX7mQE6EqWHPfQu','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3Y',NULL),
('3XrBtx9eX7mQE6EqWHPfQv','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3z',NULL),
('3XrBtx9eX7mQE6EqWHPfQw','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3y',NULL),
('3XrBtx9eX7mQE6EqWHPfQx','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3z',NULL),
('3XrBtx9eX7mQE6EqWHPfQy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfQz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3X',NULL),
('3XrBtx9eX7mQE6EqWHPfR$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3m',NULL),
('3XrBtx9eX7mQE6EqWHPfR0','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3U',NULL),
('3XrBtx9eX7mQE6EqWHPfR1','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3S',NULL),
('3XrBtx9eX7mQE6EqWHPfR2','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3P',NULL),
('3XrBtx9eX7mQE6EqWHPfR3','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3V',NULL),
('3XrBtx9eX7mQE6EqWHPfR4','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmm',NULL),
('3XrBtx9eX7mQE6EqWHPfR5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi39',NULL),
('3XrBtx9eX7mQE6EqWHPfR6','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3U',NULL),
('3XrBtx9eX7mQE6EqWHPfR7','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3T',NULL),
('3XrBtx9eX7mQE6EqWHPfR8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi39',NULL),
('3XrBtx9eX7mQE6EqWHPfR9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi39',NULL),
('3XrBtx9eX7mQE6EqWHPfRA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi39',NULL),
('3XrBtx9eX7mQE6EqWHPfRB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi39',NULL),
('3XrBtx9eX7mQE6EqWHPfRC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3F',NULL),
('3XrBtx9eX7mQE6EqWHPfRD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3E',NULL),
('3XrBtx9eX7mQE6EqWHPfRE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi39',NULL),
('3XrBtx9eX7mQE6EqWHPfRF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3E',NULL),
('3XrBtx9eX7mQE6EqWHPfRG','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3P',NULL),
('3XrBtx9eX7mQE6EqWHPfRH','Verglasung','type','3XrBtx9eX7mQE6EqWHPi37',NULL),
('3XrBtx9eX7mQE6EqWHPfRI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfRK','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi34',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3XrBtx9eX7mQE6EqWHPfRL','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3A',NULL),
('3XrBtx9eX7mQE6EqWHPfRM','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi34',NULL),
('3XrBtx9eX7mQE6EqWHPfRN','Verglasung','type','3XrBtx9eX7mQE6EqWHPi35',NULL),
('3XrBtx9eX7mQE6EqWHPfRO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfRP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfRQ','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmm',NULL),
('3XrBtx9eX7mQE6EqWHPfRR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfRS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfRU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfRV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfRX','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3t',NULL),
('3XrBtx9eX7mQE6EqWHPfRZ','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3s',NULL),
('3XrBtx9eX7mQE6EqWHPfR_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4O',NULL),
('3XrBtx9eX7mQE6EqWHPfRb','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3s',NULL),
('3XrBtx9eX7mQE6EqWHPfRd','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3q',NULL),
('3XrBtx9eX7mQE6EqWHPfRf','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmo',NULL),
('3XrBtx9eX7mQE6EqWHPfRh','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3r',NULL),
('3XrBtx9eX7mQE6EqWHPfRi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3u',NULL),
('3XrBtx9eX7mQE6EqWHPfRj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3x',NULL),
('3XrBtx9eX7mQE6EqWHPfRk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3x',NULL),
('3XrBtx9eX7mQE6EqWHPfRl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3u',NULL),
('3XrBtx9eX7mQE6EqWHPfRm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3D',NULL),
('3XrBtx9eX7mQE6EqWHPfRn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3F',NULL),
('3XrBtx9eX7mQE6EqWHPfRo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3E',NULL),
('3XrBtx9eX7mQE6EqWHPfRp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3C',NULL),
('3XrBtx9eX7mQE6EqWHPfRq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3D',NULL),
('3XrBtx9eX7mQE6EqWHPfRr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4P',NULL),
('3XrBtx9eX7mQE6EqWHPfRs','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3F',NULL),
('3XrBtx9eX7mQE6EqWHPfRt','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3D',NULL),
('3XrBtx9eX7mQE6EqWHPfRu','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTmn',NULL),
('3XrBtx9eX7mQE6EqWHPfRv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4R',NULL),
('3XrBtx9eX7mQE6EqWHPfRw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4O',NULL),
('3XrBtx9eX7mQE6EqWHPfRx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3o',NULL),
('3XrBtx9eX7mQE6EqWHPfRz','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3n',NULL),
('3XrBtx9eX7mQE6EqWHPfS$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi36',NULL),
('3XrBtx9eX7mQE6EqWHPfSC','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3U',NULL),
('3XrBtx9eX7mQE6EqWHPfSE','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3P',NULL),
('3XrBtx9eX7mQE6EqWHPfSG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3O',NULL),
('3XrBtx9eX7mQE6EqWHPfSH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3O',NULL),
('3XrBtx9eX7mQE6EqWHPfSI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfSJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfSK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfSL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfSM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3O',NULL),
('3XrBtx9eX7mQE6EqWHPfSN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfSW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi33',NULL),
('3XrBtx9eX7mQE6EqWHPfSY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi33',NULL),
('3XrBtx9eX7mQE6EqWHPfSZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi33',NULL),
('3XrBtx9eX7mQE6EqWHPfS_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi30',NULL),
('3XrBtx9eX7mQE6EqWHPfSa','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi34',NULL),
('3XrBtx9eX7mQE6EqWHPfSb','Verglasung','type','3XrBtx9eX7mQE6EqWHPi35',NULL),
('3XrBtx9eX7mQE6EqWHPfSc','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3P',NULL),
('3XrBtx9eX7mQE6EqWHPfSd','Verglasung','type','3XrBtx9eX7mQE6EqWHPi37',NULL),
('3XrBtx9eX7mQE6EqWHPfSe','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmm',NULL),
('3XrBtx9eX7mQE6EqWHPfSf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfSg','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi34',NULL),
('3XrBtx9eX7mQE6EqWHPfSh','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3A',NULL),
('3XrBtx9eX7mQE6EqWHPfSi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfSj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfSk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfSl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi38',NULL),
('3XrBtx9eX7mQE6EqWHPfSm','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3S',NULL),
('3XrBtx9eX7mQE6EqWHPfSo','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3V',NULL),
('3XrBtx9eX7mQE6EqWHPfSq','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3T',NULL),
('3XrBtx9eX7mQE6EqWHPfSs','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3U',NULL),
('3XrBtx9eX7mQE6EqWHPfSu','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi30',NULL),
('3XrBtx9eX7mQE6EqWHPfSv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi31',NULL),
('3XrBtx9eX7mQE6EqWHPfSw','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmt',NULL),
('3XrBtx9eX7mQE6EqWHPfSx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi33',NULL),
('3XrBtx9eX7mQE6EqWHPfSy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi33',NULL),
('3XrBtx9eX7mQE6EqWHPfSz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi33',NULL),
('3XrBtx9eX7mQE6EqWHPfT$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfT0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3I',NULL),
('3XrBtx9eX7mQE6EqWHPfT1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3I',NULL),
('3XrBtx9eX7mQE6EqWHPfT2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3I',NULL),
('3XrBtx9eX7mQE6EqWHPfT3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3I',NULL),
('3XrBtx9eX7mQE6EqWHPfT4','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4e',NULL),
('3XrBtx9eX7mQE6EqWHPfT5','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3J',NULL),
('3XrBtx9eX7mQE6EqWHPfT6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3I',NULL),
('3XrBtx9eX7mQE6EqWHPfT8','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4f',NULL),
('3XrBtx9eX7mQE6EqWHPfT9','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3H',NULL),
('3XrBtx9eX7mQE6EqWHPfTA','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4f',NULL),
('3XrBtx9eX7mQE6EqWHPfTB','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3G',NULL),
('3XrBtx9eX7mQE6EqWHPfTC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfTD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfTE','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTms',NULL),
('3XrBtx9eX7mQE6EqWHPfTF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfTG','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4k',NULL),
('3XrBtx9eX7mQE6EqWHPfTI','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4f',NULL),
('3XrBtx9eX7mQE6EqWHPfTK','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4f',NULL),
('3XrBtx9eX7mQE6EqWHPfTM','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4l',NULL),
('3XrBtx9eX7mQE6EqWHPfTO','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTms',NULL),
('3XrBtx9eX7mQE6EqWHPfTP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3I',NULL),
('3XrBtx9eX7mQE6EqWHPfTQ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4i',NULL),
('3XrBtx9eX7mQE6EqWHPfTS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4b',NULL),
('3XrBtx9eX7mQE6EqWHPfTT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4g',NULL),
('3XrBtx9eX7mQE6EqWHPfTU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4b',NULL),
('3XrBtx9eX7mQE6EqWHPfTV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4a',NULL),
('3XrBtx9eX7mQE6EqWHPfTW','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4e',NULL),
('3XrBtx9eX7mQE6EqWHPfTX','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3N',NULL),
('3XrBtx9eX7mQE6EqWHPfTY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfT_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfTa','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3K',NULL),
('3XrBtx9eX7mQE6EqWHPfTb','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3Q',NULL),
('3XrBtx9eX7mQE6EqWHPfTc','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi3K',NULL),
('3XrBtx9eX7mQE6EqWHPfTd','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3L',NULL),
('3XrBtx9eX7mQE6EqWHPfTe','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3R',NULL),
('3XrBtx9eX7mQE6EqWHPfTf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3R',NULL),
('3XrBtx9eX7mQE6EqWHPfTg','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTms',NULL),
('3XrBtx9eX7mQE6EqWHPfTh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3R',NULL),
('3XrBtx9eX7mQE6EqWHPfTi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3R',NULL),
('3XrBtx9eX7mQE6EqWHPfTj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfTk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3R',NULL),
('3XrBtx9eX7mQE6EqWHPfTl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3R',NULL),
('3XrBtx9eX7mQE6EqWHPfTm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfTo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfTp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfTq','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4f',NULL),
('3XrBtx9eX7mQE6EqWHPfTr','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3G',NULL),
('3XrBtx9eX7mQE6EqWHPfTs','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4e',NULL),
('3XrBtx9eX7mQE6EqWHPfTt','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3J',NULL),
('3XrBtx9eX7mQE6EqWHPfTu','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTms',NULL),
('3XrBtx9eX7mQE6EqWHPfTv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfTw','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4f',NULL),
('3XrBtx9eX7mQE6EqWHPfTx','Verglasung','type','3XrBtx9eX7mQE6EqWHPi3H',NULL),
('3XrBtx9eX7mQE6EqWHPfTy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfTz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi3M',NULL),
('3XrBtx9eX7mQE6EqWHPfU1','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4q',NULL),
('3XrBtx9eX7mQE6EqWHPfU3','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4t',NULL),
('3XrBtx9eX7mQE6EqWHPfU5','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4r',NULL),
('3XrBtx9eX7mQE6EqWHPfU7','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4s',NULL),
('3XrBtx9eX7mQE6EqWHPfU8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4x',NULL),
('3XrBtx9eX7mQE6EqWHPfU9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4x',NULL),
('3XrBtx9eX7mQE6EqWHPfUB','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmq',NULL),
('3XrBtx9eX7mQE6EqWHPfUC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4x',NULL),
('3XrBtx9eX7mQE6EqWHPfUD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4x',NULL),
('3XrBtx9eX7mQE6EqWHPfUE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4x',NULL),
('3XrBtx9eX7mQE6EqWHPfUF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4x',NULL),
('3XrBtx9eX7mQE6EqWHPfUG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4p',NULL),
('3XrBtx9eX7mQE6EqWHPfUH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4p',NULL),
('3XrBtx9eX7mQE6EqWHPfUI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4p',NULL),
('3XrBtx9eX7mQE6EqWHPfUJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4p',NULL),
('3XrBtx9eX7mQE6EqWHPfUK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4m',NULL),
('3XrBtx9eX7mQE6EqWHPfUL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4m',NULL),
('3XrBtx9eX7mQE6EqWHPfUM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4p',NULL),
('3XrBtx9eX7mQE6EqWHPfUN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4p',NULL),
('3XrBtx9eX7mQE6EqWHPfUO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4m',NULL),
('3XrBtx9eX7mQE6EqWHPfUP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4m',NULL),
('3XrBtx9eX7mQE6EqWHPfUQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4m',NULL),
('3XrBtx9eX7mQE6EqWHPfUR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4m',NULL),
('3XrBtx9eX7mQE6EqWHPfUT','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4s',NULL),
('3XrBtx9eX7mQE6EqWHPfUV','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4n',NULL),
('3XrBtx9eX7mQE6EqWHPfUW','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmr',NULL),
('3XrBtx9eX7mQE6EqWHPfUX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4c',NULL),
('3XrBtx9eX7mQE6EqWHPfUY','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4W',NULL),
('3XrBtx9eX7mQE6EqWHPfU_','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4Z',NULL),
('3XrBtx9eX7mQE6EqWHPfUa','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4b',NULL),
('3XrBtx9eX7mQE6EqWHPfUb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4g',NULL),
('3XrBtx9eX7mQE6EqWHPfUc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4d',NULL),
('3XrBtx9eX7mQE6EqWHPfUd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4a',NULL),
('3XrBtx9eX7mQE6EqWHPfUe','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4c',NULL),
('3XrBtx9eX7mQE6EqWHPfUf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4c',NULL),
('3XrBtx9eX7mQE6EqWHPfUg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4h',NULL),
('3XrBtx9eX7mQE6EqWHPfUh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4c',NULL),
('3XrBtx9eX7mQE6EqWHPfUi','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4e',NULL),
('3XrBtx9eX7mQE6EqWHPfUk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4c',NULL),
('3XrBtx9eX7mQE6EqWHPfUm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4_',NULL),
('3XrBtx9eX7mQE6EqWHPfUn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4v',NULL),
('3XrBtx9eX7mQE6EqWHPfUo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4u',NULL),
('3XrBtx9eX7mQE6EqWHPfUp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4v',NULL),
('3XrBtx9eX7mQE6EqWHPfUq','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4y',NULL),
('3XrBtx9eX7mQE6EqWHPfUs','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4$',NULL),
('3XrBtx9eX7mQE6EqWHPfUu','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4Y',NULL),
('3XrBtx9eX7mQE6EqWHPfUw','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4z',NULL),
('3XrBtx9eX7mQE6EqWHPfUy','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4z',NULL),
('3XrBtx9eX7mQE6EqWHPfV$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfV0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfV1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4F',NULL),
('3XrBtx9eX7mQE6EqWHPfV2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfV3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfV4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4C',NULL),
('3XrBtx9eX7mQE6EqWHPfV5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfV6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfV7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfV8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfV9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4F',NULL),
('3XrBtx9eX7mQE6EqWHPfVA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4C',NULL),
('3XrBtx9eX7mQE6EqWHPfVD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4D',NULL),
('3XrBtx9eX7mQE6EqWHPfVG','Verglasung','type','3XrBtx9eX7mQE6EqWHPi41',NULL),
('3XrBtx9eX7mQE6EqWHPfVH','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfVJ','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4V',NULL),
('3XrBtx9eX7mQE6EqWHPfVK','Verglasung','type','3XrBtx9eX7mQE6EqWHPi47',NULL),
('3XrBtx9eX7mQE6EqWHPfVL','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmg',NULL),
('3XrBtx9eX7mQE6EqWHPfVM','Verglasung','type','3XrBtx9eX7mQE6EqWHPi46',NULL),
('3XrBtx9eX7mQE6EqWHPfVN','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfVO','Verglasung','type','3XrBtx9eX7mQE6EqWHPi41',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3XrBtx9eX7mQE6EqWHPfVP','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfVR','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4V',NULL),
('3XrBtx9eX7mQE6EqWHPfVS','Verglasung','type','3XrBtx9eX7mQE6EqWHPi47',NULL),
('3XrBtx9eX7mQE6EqWHPfVT','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmg',NULL),
('3XrBtx9eX7mQE6EqWHPfVU','Verglasung','type','3XrBtx9eX7mQE6EqWHPi46',NULL),
('3XrBtx9eX7mQE6EqWHPfVV','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfVW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4C',NULL),
('3XrBtx9eX7mQE6EqWHPfVY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfV_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4C',NULL),
('3XrBtx9eX7mQE6EqWHPfVa','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4F',NULL),
('3XrBtx9eX7mQE6EqWHPfVe','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4o',NULL),
('3XrBtx9eX7mQE6EqWHPfVf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4o',NULL),
('3XrBtx9eX7mQE6EqWHPfVg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4o',NULL),
('3XrBtx9eX7mQE6EqWHPfVj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4o',NULL),
('3XrBtx9eX7mQE6EqWHPfVk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4o',NULL),
('3XrBtx9eX7mQE6EqWHPfVl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4o',NULL),
('3XrBtx9eX7mQE6EqWHPfVm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4F',NULL),
('3XrBtx9eX7mQE6EqWHPfVp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4F',NULL),
('3XrBtx9eX7mQE6EqWHPfVs','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVt','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4C',NULL),
('3XrBtx9eX7mQE6EqWHPfVu','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfVy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4F',NULL),
('3XrBtx9eX7mQE6EqWHPfVz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4E',NULL),
('3XrBtx9eX7mQE6EqWHPfW$','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4A',NULL),
('3XrBtx9eX7mQE6EqWHPfW1','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4V',NULL),
('3XrBtx9eX7mQE6EqWHPfW5','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4T',NULL),
('3XrBtx9eX7mQE6EqWHPfW7','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfW9','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfWB','Verglasung','type','3XrBtx9eX7mQE6EqWHPi42',NULL),
('3XrBtx9eX7mQE6EqWHPfWD','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmg',NULL),
('3XrBtx9eX7mQE6EqWHPfWF','Verglasung','type','3XrBtx9eX7mQE6EqWHPi43',NULL),
('3XrBtx9eX7mQE6EqWHPfWG','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfWH','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfWI','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfWJ','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfWW','Verglasung','type','3XrBtx9eX7mQE6EqWHPi41',NULL),
('3XrBtx9eX7mQE6EqWHPfWX','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfWZ','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4V',NULL),
('3XrBtx9eX7mQE6EqWHPfW_','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4B',NULL),
('3XrBtx9eX7mQE6EqWHPfWa','Verglasung','type','3XrBtx9eX7mQE6EqWHPi47',NULL),
('3XrBtx9eX7mQE6EqWHPfWb','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmg',NULL),
('3XrBtx9eX7mQE6EqWHPfWc','Verglasung','type','3XrBtx9eX7mQE6EqWHPi46',NULL),
('3XrBtx9eX7mQE6EqWHPfWd','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfWe','Verglasung','type','3XrBtx9eX7mQE6EqWHPi41',NULL),
('3XrBtx9eX7mQE6EqWHPfWf','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfWh','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4V',NULL),
('3XrBtx9eX7mQE6EqWHPfWi','Verglasung','type','3XrBtx9eX7mQE6EqWHPi47',NULL),
('3XrBtx9eX7mQE6EqWHPfWj','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmg',NULL),
('3XrBtx9eX7mQE6EqWHPfWk','Verglasung','type','3XrBtx9eX7mQE6EqWHPi46',NULL),
('3XrBtx9eX7mQE6EqWHPfWl','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfWm','Verglasung','type','3XrBtx9eX7mQE6EqWHPi41',NULL),
('3XrBtx9eX7mQE6EqWHPfWn','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfWp','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4V',NULL),
('3XrBtx9eX7mQE6EqWHPfWq','Verglasung','type','3XrBtx9eX7mQE6EqWHPi47',NULL),
('3XrBtx9eX7mQE6EqWHPfWr','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmg',NULL),
('3XrBtx9eX7mQE6EqWHPfWs','Verglasung','type','3XrBtx9eX7mQE6EqWHPi46',NULL),
('3XrBtx9eX7mQE6EqWHPfWt','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4S',NULL),
('3XrBtx9eX7mQE6EqWHPfWu','Verglasung','type','3XrBtx9eX7mQE6EqWHPi45',NULL),
('3XrBtx9eX7mQE6EqWHPfWv','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4A',NULL),
('3XrBtx9eX7mQE6EqWHPfWx','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi44',NULL),
('3XrBtx9eX7mQE6EqWHPfWy','Verglasung','type','3XrBtx9eX7mQE6EqWHPi48',NULL),
('3XrBtx9eX7mQE6EqWHPfWz','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmh',NULL),
('3XrBtx9eX7mQE6EqWHPfX$','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4K',NULL),
('3XrBtx9eX7mQE6EqWHPfX0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfX1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfX2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfX3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfX4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfX5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfX6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfX7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfX8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4J',NULL),
('3XrBtx9eX7mQE6EqWHPfX9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfXA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfXB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfXC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfXD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfXE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4J',NULL),
('3XrBtx9eX7mQE6EqWHPfXF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfXG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfXH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfXI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfXJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfXK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfXL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfXM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfXN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfXO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfXP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfXQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfXR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfXS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfXT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfXU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfXV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfXW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4Q',NULL),
('3XrBtx9eX7mQE6EqWHPfXX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4Q',NULL),
('3XrBtx9eX7mQE6EqWHPfXY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4Q',NULL),
('3XrBtx9eX7mQE6EqWHPfXZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4Q',NULL),
('3XrBtx9eX7mQE6EqWHPfXa','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4R',NULL),
('3XrBtx9eX7mQE6EqWHPfXb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4O',NULL),
('3XrBtx9eX7mQE6EqWHPfXc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4Q',NULL),
('3XrBtx9eX7mQE6EqWHPfXd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4Q',NULL),
('3XrBtx9eX7mQE6EqWHPfXe','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4U',NULL),
('3XrBtx9eX7mQE6EqWHPfXf',NULL,'layer_set',NULL,'Basic Wall:Lamelle 11.5'),
('3XrBtx9eX7mQE6EqWHPfXg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4P',NULL),
('3XrBtx9eX7mQE6EqWHPfXh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4O',NULL),
('3XrBtx9eX7mQE6EqWHPfXi','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfXj','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfXk','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfXl','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfXn','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4G',NULL),
('3XrBtx9eX7mQE6EqWHPfXo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5j',NULL),
('3XrBtx9eX7mQE6EqWHPfXp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi4I',NULL),
('3XrBtx9eX7mQE6EqWHPfXr','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4M',NULL),
('3XrBtx9eX7mQE6EqWHPfXt','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4H',NULL),
('3XrBtx9eX7mQE6EqWHPfXv','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi4H',NULL),
('3XrBtx9eX7mQE6EqWHPfXx','Verglasung','type','3XrBtx9eX7mQE6EqWHPi4N',NULL),
('3XrBtx9eX7mQE6EqWHPfXz','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmf',NULL),
('3XrBtx9eX7mQE6EqWHPfY$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfY0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfY1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfY2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfY3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfY4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfY5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5h',NULL),
('3XrBtx9eX7mQE6EqWHPfY6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfY7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5k',NULL),
('3XrBtx9eX7mQE6EqWHPfY8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2K',NULL),
('3XrBtx9eX7mQE6EqWHPfY9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5l',NULL),
('3XrBtx9eX7mQE6EqWHPfYM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5k',NULL),
('3XrBtx9eX7mQE6EqWHPfYO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2K',NULL),
('3XrBtx9eX7mQE6EqWHPfYP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfY_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYa','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfYb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfYc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfYe','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfYf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfYg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfYh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfYi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfYj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfYk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfYl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5i',NULL),
('3XrBtx9eX7mQE6EqWHPfYm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5h',NULL),
('3XrBtx9eX7mQE6EqWHPfYs','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYt','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5k',NULL),
('3XrBtx9eX7mQE6EqWHPfYu','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2K',NULL),
('3XrBtx9eX7mQE6EqWHPfYv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfYz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZ$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZ0','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfZ1','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3XrBtx9eX7mQE6EqWHPfZ2','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfZ3','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfZ4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5h',NULL),
('3XrBtx9eX7mQE6EqWHPfZ5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZ6','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfZ7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZ8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2K',NULL),
('3XrBtx9eX7mQE6EqWHPfZ9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZG','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfZH','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfZI','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfZJ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfZK','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfZL','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfZM','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfZO','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfZP','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfZQ','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfZR','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfZS','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfZT','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfZU','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfZW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2L',NULL),
('3XrBtx9eX7mQE6EqWHPfZX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZ_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZa','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5h',NULL),
('3XrBtx9eX7mQE6EqWHPfZc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5h',NULL),
('3XrBtx9eX7mQE6EqWHPfZd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5k',NULL),
('3XrBtx9eX7mQE6EqWHPfZe','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2K',NULL),
('3XrBtx9eX7mQE6EqWHPfZf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2L',NULL),
('3XrBtx9eX7mQE6EqWHPfZo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZs','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZt','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZu','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2K',NULL),
('3XrBtx9eX7mQE6EqWHPfZv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfZz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5g',NULL),
('3XrBtx9eX7mQE6EqWHPfa0','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfa1','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfa2','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfa3','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfa4','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfa5','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfa6','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfa8','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfa9','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfaA','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfaB','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfaC','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfaD','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfaE','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfaG','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5c',NULL),
('3XrBtx9eX7mQE6EqWHPfaH','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5a',NULL),
('3XrBtx9eX7mQE6EqWHPfaI','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5c',NULL),
('3XrBtx9eX7mQE6EqWHPfaJ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5d',NULL),
('3XrBtx9eX7mQE6EqWHPfaK','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfaL','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfaM','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTme',NULL),
('3XrBtx9eX7mQE6EqWHPfaO','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfaP','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfaQ','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfaR','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfaS','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfaT','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfaU','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfaW','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfaX','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfaY','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfaZ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfa_','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfaa','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfab','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfac','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfae','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfaf','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfag','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfah','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfai','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfaj','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfak','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfam','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfan','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfao','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfap','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfaq','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfar','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfas','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfau','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfav','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfaw','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfax','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfay','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfaz','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfb0','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfb2','6 x 12','type','1Atj4lkpv3qwTaPKeAZTmj',NULL),
('3XrBtx9eX7mQE6EqWHPfb4','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5q',NULL),
('3XrBtx9eX7mQE6EqWHPfb6','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5t',NULL),
('3XrBtx9eX7mQE6EqWHPfb8','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5r',NULL),
('3XrBtx9eX7mQE6EqWHPfbA','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfbC','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfbD','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfbE','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfbG','6 x 12','type','3XrBtx9eX7mQE6EqWHPi5B',NULL),
('3XrBtx9eX7mQE6EqWHPfbH','6 x 12','type','3XrBtx9eX7mQE6EqWHPi58',NULL),
('3XrBtx9eX7mQE6EqWHPfbI','6 x 12','type','3XrBtx9eX7mQE6EqWHPi5B',NULL),
('3XrBtx9eX7mQE6EqWHPfbJ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi5B',NULL),
('3XrBtx9eX7mQE6EqWHPfbK','6 x 12','type','3XrBtx9eX7mQE6EqWHPi5E',NULL),
('3XrBtx9eX7mQE6EqWHPfbL','6 x 12','type','3XrBtx9eX7mQE6EqWHPi5F',NULL),
('3XrBtx9eX7mQE6EqWHPfbM','6 x 12','type','3XrBtx9eX7mQE6EqWHPi59',NULL),
('3XrBtx9eX7mQE6EqWHPfbN','6 x 12','type','3XrBtx9eX7mQE6EqWHPi59',NULL),
('3XrBtx9eX7mQE6EqWHPfbO','6 x 12','type','3XrBtx9eX7mQE6EqWHPi5o',NULL),
('3XrBtx9eX7mQE6EqWHPfbP','6 x 12','type','3XrBtx9eX7mQE6EqWHPi5p',NULL),
('3XrBtx9eX7mQE6EqWHPfbQ','6 x 12','type','3XrBtx9eX7mQE6EqWHPi5C',NULL),
('3XrBtx9eX7mQE6EqWHPfbR','6 x 12','type','1Atj4lkpv3qwTaPKeAZTmi',NULL),
('3XrBtx9eX7mQE6EqWHPfbS','6 x 12','type','1Atj4lkpv3qwTaPKeAZTmj',NULL),
('3XrBtx9eX7mQE6EqWHPfbT','6 x 12','type','1Atj4lkpv3qwTaPKeAZTmj',NULL),
('3XrBtx9eX7mQE6EqWHPfbU','6 x 12','type','3XrBtx9eX7mQE6EqWHPi5p',NULL),
('3XrBtx9eX7mQE6EqWHPfbV','6 x 12','type','3XrBtx9eX7mQE6EqWHPi5m',NULL),
('3XrBtx9eX7mQE6EqWHPfbW','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfbX','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfbY','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfbZ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfb_','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTml',NULL),
('3XrBtx9eX7mQE6EqWHPfba','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfbb','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfbc','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfbe','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfbf','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfbg','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfbh','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfbi','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5W',NULL),
('3XrBtx9eX7mQE6EqWHPfbj','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5X',NULL),
('3XrBtx9eX7mQE6EqWHPfbk','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfbm','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfbn','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5v',NULL),
('3XrBtx9eX7mQE6EqWHPfbo','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5s',NULL),
('3XrBtx9eX7mQE6EqWHPfbp','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5u',NULL),
('3XrBtx9eX7mQE6EqWHPfbq','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5_',NULL),
('3XrBtx9eX7mQE6EqWHPfbr','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5$',NULL),
('3XrBtx9eX7mQE6EqWHPfbs','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmk',NULL),
('3XrBtx9eX7mQE6EqWHPfbu','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5y',NULL),
('3XrBtx9eX7mQE6EqWHPfbv','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5Y',NULL),
('3XrBtx9eX7mQE6EqWHPfbw','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi5y',NULL),
('3XrBtx9eX7mQE6EqWHPfbx','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5z',NULL),
('3XrBtx9eX7mQE6EqWHPfby','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfbz','Verglasung','type','3XrBtx9eX7mQE6EqWHPi5x',NULL),
('3XrBtx9eX7mQE6EqWHPfc0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5R',NULL),
('3XrBtx9eX7mQE6EqWHPfc1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5R',NULL),
('3XrBtx9eX7mQE6EqWHPfc2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5V',NULL),
('3XrBtx9eX7mQE6EqWHPfc3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5O',NULL),
('3XrBtx9eX7mQE6EqWHPfc4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6k',NULL),
('3XrBtx9eX7mQE6EqWHPfc5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6l',NULL),
('3XrBtx9eX7mQE6EqWHPfc6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5P',NULL),
('3XrBtx9eX7mQE6EqWHPfc7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5R',NULL),
('3XrBtx9eX7mQE6EqWHPfc8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6j',NULL),
('3XrBtx9eX7mQE6EqWHPfc9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6j',NULL),
('3XrBtx9eX7mQE6EqWHPfcA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5U',NULL),
('3XrBtx9eX7mQE6EqWHPfcB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5H',NULL),
('3XrBtx9eX7mQE6EqWHPfcC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5H',NULL),
('3XrBtx9eX7mQE6EqWHPfcD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5M',NULL),
('3XrBtx9eX7mQE6EqWHPfcE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5H',NULL),
('3XrBtx9eX7mQE6EqWHPfcF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6j',NULL),
('3XrBtx9eX7mQE6EqWHPfcG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5R',NULL),
('3XrBtx9eX7mQE6EqWHPfcH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5U',NULL),
('3XrBtx9eX7mQE6EqWHPfcI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5O',NULL),
('3XrBtx9eX7mQE6EqWHPfcJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5P',NULL),
('3XrBtx9eX7mQE6EqWHPfcK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5S',NULL),
('3XrBtx9eX7mQE6EqWHPfcL','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTmY',NULL),
('3XrBtx9eX7mQE6EqWHPfcM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5H',NULL),
('3XrBtx9eX7mQE6EqWHPfcN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5V',NULL),
('3XrBtx9eX7mQE6EqWHPfcO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5J',NULL),
('3XrBtx9eX7mQE6EqWHPfcP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi52',NULL),
('3XrBtx9eX7mQE6EqWHPfcQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5V',NULL),
('3XrBtx9eX7mQE6EqWHPfcR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi52',NULL),
('3XrBtx9eX7mQE6EqWHPfcS','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTmY',NULL),
('3XrBtx9eX7mQE6EqWHPfcT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5S',NULL),
('3XrBtx9eX7mQE6EqWHPfcU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi52',NULL),
('3XrBtx9eX7mQE6EqWHPfcV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5V',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3XrBtx9eX7mQE6EqWHPfcW','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfcX','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfcY','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfcZ','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfc_','88.5 x 2.26','type','3elLLsBcr8JOtoeivA$y2N',NULL),
('3XrBtx9eX7mQE6EqWHPfca','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfcb','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfcc','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfcd','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfce','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfcf','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfcg','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfch','88.5 x 2.26','type','1P7LYvPMHAsguFCklha2mn',NULL),
('3XrBtx9eX7mQE6EqWHPfci','6 x 12','type','3XrBtx9eX7mQE6EqWHPi55',NULL),
('3XrBtx9eX7mQE6EqWHPfcj','6 x 12','type','3XrBtx9eX7mQE6EqWHPi5A',NULL),
('3XrBtx9eX7mQE6EqWHPfck','6 x 12','type','1Atj4lkpv3qwTaPKeAZTmZ',NULL),
('3XrBtx9eX7mQE6EqWHPfcl','6 x 12','type','3XrBtx9eX7mQE6EqWHPi54',NULL),
('3XrBtx9eX7mQE6EqWHPfcm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5H',NULL),
('3XrBtx9eX7mQE6EqWHPfcn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5N',NULL),
('3XrBtx9eX7mQE6EqWHPfco','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5H',NULL),
('3XrBtx9eX7mQE6EqWHPfcp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5N',NULL),
('3XrBtx9eX7mQE6EqWHPfcq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5K',NULL),
('3XrBtx9eX7mQE6EqWHPfcr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5K',NULL),
('3XrBtx9eX7mQE6EqWHPfcs','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5M',NULL),
('3XrBtx9eX7mQE6EqWHPfct','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5N',NULL),
('3XrBtx9eX7mQE6EqWHPfcu','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi53',NULL),
('3XrBtx9eX7mQE6EqWHPfcv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5L',NULL),
('3XrBtx9eX7mQE6EqWHPfcw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5J',NULL),
('3XrBtx9eX7mQE6EqWHPfcx','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTmX',NULL),
('3XrBtx9eX7mQE6EqWHPfcy',NULL,'layer_set',NULL,'Basic Wall:Lamelle 11.5'),
('3XrBtx9eX7mQE6EqWHPfcz','88.5 x 2.26','type','3WRnSzPlLC6uClWmlvdhUj',NULL),
('3XrBtx9eX7mQE6EqWHPfd$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6k',NULL),
('3XrBtx9eX7mQE6EqWHPfd0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfd1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfd2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfd3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfd6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfd7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfdP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfdQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfdS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfdU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfdV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6j',NULL),
('3XrBtx9eX7mQE6EqWHPfdX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5J',NULL),
('3XrBtx9eX7mQE6EqWHPfdY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6j',NULL),
('3XrBtx9eX7mQE6EqWHPfdZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5I',NULL),
('3XrBtx9eX7mQE6EqWHPfda','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5H',NULL),
('3XrBtx9eX7mQE6EqWHPfdb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5H',NULL),
('3XrBtx9eX7mQE6EqWHPfdc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5G',NULL),
('3XrBtx9eX7mQE6EqWHPfdd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5H',NULL),
('3XrBtx9eX7mQE6EqWHPfde','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5N',NULL),
('3XrBtx9eX7mQE6EqWHPfdf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5K',NULL),
('3XrBtx9eX7mQE6EqWHPfdg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5M',NULL),
('3XrBtx9eX7mQE6EqWHPfdh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5N',NULL),
('3XrBtx9eX7mQE6EqWHPfdi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5K',NULL),
('3XrBtx9eX7mQE6EqWHPfdj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5R',NULL),
('3XrBtx9eX7mQE6EqWHPfdk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5L',NULL),
('3XrBtx9eX7mQE6EqWHPfdl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi5Q',NULL),
('3XrBtx9eX7mQE6EqWHPfdn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6b',NULL),
('3XrBtx9eX7mQE6EqWHPfdq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6h',NULL),
('3XrBtx9eX7mQE6EqWHPfdr','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTmW',NULL),
('3XrBtx9eX7mQE6EqWHPfds','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6g',NULL),
('3XrBtx9eX7mQE6EqWHPfdt','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6g',NULL),
('3XrBtx9eX7mQE6EqWHPfdu','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfdw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6f',NULL),
('3XrBtx9eX7mQE6EqWHPfdx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6b',NULL),
('3XrBtx9eX7mQE6EqWHPfdy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6l',NULL),
('3XrBtx9eX7mQE6EqWHPfdz','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTmX',NULL),
('3XrBtx9eX7mQE6EqWHPfe$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfe1','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfe3','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfe4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfe5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfe7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfe8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfe9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfeO','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfeQ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfeT','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfeU','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfeW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfeX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfeY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfeZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfe_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfea','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfeb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfec','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfed','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfee','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfef','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfeg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfeh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfei','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfej','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfek','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfel','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfem','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfen','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfeo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfep','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfeq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfer','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfes','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfet','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfeu','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfev','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfew','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfex','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfey','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfez','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPff1','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPff3','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPff4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPff5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPff7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPff8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffD','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPffF','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPffH','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPffJ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPffL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffN','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPffO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffT','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPffU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffX','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPffY','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPff_','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPffb','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPffd','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPffe','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfff','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffp','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPffq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffs','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfft','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPffy','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfg$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfg0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfg1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfg2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfg3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfg5','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfg6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfg9','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfgB','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfgC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgP','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfgR','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfgT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgV','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfgX','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6c',NULL),
('3XrBtx9eX7mQE6EqWHPfgY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfg_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgb','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3XrBtx9eX7mQE6EqWHPfgd','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfge','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6a',NULL),
('3XrBtx9eX7mQE6EqWHPfgl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6a',NULL),
('3XrBtx9eX7mQE6EqWHPfgm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgr','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfgt','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6c',NULL),
('3XrBtx9eX7mQE6EqWHPfgv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfgx','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfgy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6d',NULL),
('3XrBtx9eX7mQE6EqWHPfgz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6d',NULL),
('3XrBtx9eX7mQE6EqWHPfh$','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfh1','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfh3','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfh5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfh7','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfh8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfh9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhD','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfhE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhH','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfhI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhL','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfhN','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfhO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhZ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfha','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhf','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfhg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhj','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfhl','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfhn','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfhp','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfhq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfht','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhu','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfhz','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfi$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfi0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfi1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6y',NULL),
('3XrBtx9eX7mQE6EqWHPfi2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6y',NULL),
('3XrBtx9eX7mQE6EqWHPfi3','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTmd',NULL),
('3XrBtx9eX7mQE6EqWHPfi4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfi5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6y',NULL),
('3XrBtx9eX7mQE6EqWHPfi6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfi7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6y',NULL),
('3XrBtx9eX7mQE6EqWHPfi8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi61',NULL),
('3XrBtx9eX7mQE6EqWHPfi9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6Y',NULL),
('3XrBtx9eX7mQE6EqWHPfiA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfiB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPfiC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6W',NULL),
('3XrBtx9eX7mQE6EqWHPfiD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6X',NULL),
('3XrBtx9eX7mQE6EqWHPfiE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6Y',NULL),
('3XrBtx9eX7mQE6EqWHPfiF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6Z',NULL),
('3XrBtx9eX7mQE6EqWHPfiH','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTmc',NULL),
('3XrBtx9eX7mQE6EqWHPfiJ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6_',NULL),
('3XrBtx9eX7mQE6EqWHPfiK','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfiO','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfiQ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfiS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6y',NULL),
('3XrBtx9eX7mQE6EqWHPfiT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfiU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfiV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6y',NULL),
('3XrBtx9eX7mQE6EqWHPfiW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfiY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfiZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfib','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfid','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfif','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfih','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfii','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfij','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfik','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfil','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfio','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6Z',NULL),
('3XrBtx9eX7mQE6EqWHPfir','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfiv','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfix','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfiy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfiz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfj$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi61',NULL),
('3XrBtx9eX7mQE6EqWHPfj0','6 x 15 mit Deckprofil','type','1MGrecYp18luGuI$zpjr31',NULL),
('3XrBtx9eX7mQE6EqWHPfj1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfj2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfj3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6r',NULL),
('3XrBtx9eX7mQE6EqWHPfj4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6r',NULL),
('3XrBtx9eX7mQE6EqWHPfj5','6 x 15 mit Deckprofil','type','1MGrecYp18luGuI$zpjr31',NULL),
('3XrBtx9eX7mQE6EqWHPfj6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfj7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfj8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfj9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6r',NULL),
('3XrBtx9eX7mQE6EqWHPfjA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjE','6 x 15 mit Deckprofil','type','1MGrecYp18luGuI$zpjr31',NULL),
('3XrBtx9eX7mQE6EqWHPfjF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjH','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfjJ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfjK','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfjO','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfjQ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfjS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6r',NULL),
('3XrBtx9eX7mQE6EqWHPfjT','6 x 15 mit Deckprofil','type','1MGrecYp18luGuI$zpjr31',NULL),
('3XrBtx9eX7mQE6EqWHPfjU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPfjZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi61',NULL),
('3XrBtx9eX7mQE6EqWHPfj_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPfjb','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi6x',NULL),
('3XrBtx9eX7mQE6EqWHPfjf','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6u',NULL),
('3XrBtx9eX7mQE6EqWHPfjh','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6u',NULL),
('3XrBtx9eX7mQE6EqWHPfjj','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi6v',NULL),
('3XrBtx9eX7mQE6EqWHPfjl','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi6v',NULL),
('3XrBtx9eX7mQE6EqWHPfjm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6r',NULL),
('3XrBtx9eX7mQE6EqWHPfjp','6 x 15 mit Deckprofil','type','1MGrecYp18luGuI$zpjr31',NULL),
('3XrBtx9eX7mQE6EqWHPfjq','6 x 15 mit Deckprofil','type','1MGrecYp18luGuI$zpjr31',NULL),
('3XrBtx9eX7mQE6EqWHPfjr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjs','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjt','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6r',NULL),
('3XrBtx9eX7mQE6EqWHPfju','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPfjv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi61',NULL),
('3XrBtx9eX7mQE6EqWHPfjw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfjy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPfjz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi61',NULL),
('3XrBtx9eX7mQE6EqWHPfk0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi64',NULL),
('3XrBtx9eX7mQE6EqWHPfk1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6E',NULL),
('3XrBtx9eX7mQE6EqWHPfk2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfk3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi64',NULL),
('3XrBtx9eX7mQE6EqWHPfk4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6E',NULL),
('3XrBtx9eX7mQE6EqWHPfk5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi64',NULL),
('3XrBtx9eX7mQE6EqWHPfk6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6F',NULL),
('3XrBtx9eX7mQE6EqWHPfk7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6E',NULL),
('3XrBtx9eX7mQE6EqWHPfkA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi64',NULL),
('3XrBtx9eX7mQE6EqWHPfkD','Metallpanel','type','1MGrecYp18luGuI$zpjr30',NULL),
('3XrBtx9eX7mQE6EqWHPfkG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfkH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfkI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfkJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfkK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfkL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfkM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfkN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPfkO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfkP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfkQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi64',NULL),
('3XrBtx9eX7mQE6EqWHPfkR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfkS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfkT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfkU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfkV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfkX','Verglasung','type','1MGrecYp18luGuI$zpjr3V',NULL),
('3XrBtx9eX7mQE6EqWHPfkZ','Verglasung','type','1MGrecYp18luGuI$zpjr3S',NULL),
('3XrBtx9eX7mQE6EqWHPfkd','Verglasung','type','1MGrecYp18luGuI$zpjr3V',NULL),
('3XrBtx9eX7mQE6EqWHPfke','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfkg','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfkj','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfkk','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfkn','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6o',NULL),
('3XrBtx9eX7mQE6EqWHPfkp','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6o',NULL),
('3XrBtx9eX7mQE6EqWHPfkr','Metallpanel','type','1MGrecYp18luGuI$zpjr32',NULL),
('3XrBtx9eX7mQE6EqWHPfkt','Metallpanel','type','1MGrecYp18luGuI$zpjr33',NULL),
('3XrBtx9eX7mQE6EqWHPfkv','Metallpanel','type','1MGrecYp18luGuI$zpjr3T',NULL),
('3XrBtx9eX7mQE6EqWHPfkx','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6n',NULL),
('3XrBtx9eX7mQE6EqWHPfl$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfl0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfl1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6S',NULL),
('3XrBtx9eX7mQE6EqWHPfl2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfl3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfl4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi62',NULL),
('3XrBtx9eX7mQE6EqWHPfl5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi63',NULL),
('3XrBtx9eX7mQE6EqWHPfl6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6S',NULL),
('3XrBtx9eX7mQE6EqWHPfl7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6T',NULL),
('3XrBtx9eX7mQE6EqWHPfl8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPfl9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi61',NULL),
('3XrBtx9eX7mQE6EqWHPflA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPflB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi61',NULL),
('3XrBtx9eX7mQE6EqWHPflC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3XrBtx9eX7mQE6EqWHPflD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi61',NULL),
('3XrBtx9eX7mQE6EqWHPflE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPflF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi61',NULL),
('3XrBtx9eX7mQE6EqWHPflG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6P',NULL),
('3XrBtx9eX7mQE6EqWHPflT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPflW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPflX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPflY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPflZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6A',NULL),
('3XrBtx9eX7mQE6EqWHPfl_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfla','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPflb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPflc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfld','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfle','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPflf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6B',NULL),
('3XrBtx9eX7mQE6EqWHPflg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6B',NULL),
('3XrBtx9eX7mQE6EqWHPflh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPfli','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi69',NULL),
('3XrBtx9eX7mQE6EqWHPflj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPflk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6B',NULL),
('3XrBtx9eX7mQE6EqWHPfll','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi68',NULL),
('3XrBtx9eX7mQE6EqWHPflm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPfln','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPflo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPflp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPflq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPflr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPfls','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPflt','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi60',NULL),
('3XrBtx9eX7mQE6EqWHPflv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi64',NULL),
('3XrBtx9eX7mQE6EqWHPflw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi66',NULL),
('3XrBtx9eX7mQE6EqWHPflx','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTma',NULL),
('3XrBtx9eX7mQE6EqWHPfly','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPflz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi65',NULL),
('3XrBtx9eX7mQE6EqWHPfm$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfm0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfm1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfm2','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfm4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfm5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfm6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfm7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfm8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6U',NULL),
('3XrBtx9eX7mQE6EqWHPfm9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6P',NULL),
('3XrBtx9eX7mQE6EqWHPfmC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmG','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfmN','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6Q',NULL),
('3XrBtx9eX7mQE6EqWHPfmR','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfmS','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6R',NULL),
('3XrBtx9eX7mQE6EqWHPfmU','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfmW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfm_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfma','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfme','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6V',NULL),
('3XrBtx9eX7mQE6EqWHPfmf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfml','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfms','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmt','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmu','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfmy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6V',NULL),
('3XrBtx9eX7mQE6EqWHPfmz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi6O',NULL),
('3XrBtx9eX7mQE6EqWHPfn$','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfn0','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfn2','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfn5','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfn7','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfnB','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfnC','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfnE','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfnG','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfnI','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfnL','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfnM','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfnP','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfnR','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfnS','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfnY','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6K',NULL),
('3XrBtx9eX7mQE6EqWHPfnb','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6Q',NULL),
('3XrBtx9eX7mQE6EqWHPfnc','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6L',NULL),
('3XrBtx9eX7mQE6EqWHPfnf','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfni','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6Q',NULL),
('3XrBtx9eX7mQE6EqWHPfno','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfnv','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfnx','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfo3','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnR',NULL),
('3XrBtx9eX7mQE6EqWHPfo4','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfo6','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfoA','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfoC','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfoE','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfoL','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7j',NULL),
('3XrBtx9eX7mQE6EqWHPfoP','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnQ',NULL),
('3XrBtx9eX7mQE6EqWHPfoR','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7j',NULL),
('3XrBtx9eX7mQE6EqWHPfoT','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6G',NULL),
('3XrBtx9eX7mQE6EqWHPfoV','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi6J',NULL),
('3XrBtx9eX7mQE6EqWHPfoY','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfo_','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfof','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfoh','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfol','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfoo','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfoq','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfos','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6M',NULL),
('3XrBtx9eX7mQE6EqWHPfow','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfoy','Verglasung','type','3XrBtx9eX7mQE6EqWHPi6N',NULL),
('3XrBtx9eX7mQE6EqWHPfp$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfp3','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi7c',NULL),
('3XrBtx9eX7mQE6EqWHPfp8','Verglasung','type','1Atj4lkpv3qwTaPKeAZTnT',NULL),
('3XrBtx9eX7mQE6EqWHPfp9','Verglasung','type','1Atj4lkpv3qwTaPKeAZTnT',NULL),
('3XrBtx9eX7mQE6EqWHPfpB','Verglasung','type','1Atj4lkpv3qwTaPKeAZTnS',NULL),
('3XrBtx9eX7mQE6EqWHPfpD','Verglasung','type','1Atj4lkpv3qwTaPKeAZTnT',NULL),
('3XrBtx9eX7mQE6EqWHPfpE','Verglasung','type','1Atj4lkpv3qwTaPKeAZTnU',NULL),
('3XrBtx9eX7mQE6EqWHPfpG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfpH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfpJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfpL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfpN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7X',NULL),
('3XrBtx9eX7mQE6EqWHPfpU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7k',NULL),
('3XrBtx9eX7mQE6EqWHPfpY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfpZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfp_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfpa','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi7i',NULL),
('3XrBtx9eX7mQE6EqWHPfpc','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTnP',NULL),
('3XrBtx9eX7mQE6EqWHPfpm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7h',NULL),
('3XrBtx9eX7mQE6EqWHPfpn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7h',NULL),
('3XrBtx9eX7mQE6EqWHPfpo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7b',NULL),
('3XrBtx9eX7mQE6EqWHPfpp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7g',NULL),
('3XrBtx9eX7mQE6EqWHPfpq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7f',NULL),
('3XrBtx9eX7mQE6EqWHPfpr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfps','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7h',NULL),
('3XrBtx9eX7mQE6EqWHPfpt','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTnV',NULL),
('3XrBtx9eX7mQE6EqWHPfpu','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTnO',NULL),
('3XrBtx9eX7mQE6EqWHPfpv','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTnO',NULL),
('3XrBtx9eX7mQE6EqWHPfpw','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTnO',NULL),
('3XrBtx9eX7mQE6EqWHPfpx','6 x 15 mit Deckprofil','type','1Atj4lkpv3qwTaPKeAZTnO',NULL),
('3XrBtx9eX7mQE6EqWHPfpy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2M',NULL),
('3XrBtx9eX7mQE6EqWHPfpz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfq$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfq0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfq1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfq2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfq3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfq4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfq5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfq6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfq7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfq8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfq9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3XrBtx9eX7mQE6EqWHPfqA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2M',NULL),
('3XrBtx9eX7mQE6EqWHPfqG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2N',NULL),
('3XrBtx9eX7mQE6EqWHPfqM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfqX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfqY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfqZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfq_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfqa','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfqb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfqc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfqd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfqe','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfqf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfqg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfqh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfqi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfqj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfqk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfql','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfqm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7y',NULL),
('3XrBtx9eX7mQE6EqWHPfqn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7z',NULL),
('3XrBtx9eX7mQE6EqWHPfqo','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfqq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7z',NULL),
('3XrBtx9eX7mQE6EqWHPfqr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7z',NULL),
('3XrBtx9eX7mQE6EqWHPfqs','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7z',NULL),
('3XrBtx9eX7mQE6EqWHPfqt','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7z',NULL),
('3XrBtx9eX7mQE6EqWHPfqu','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Y',NULL),
('3XrBtx9eX7mQE6EqWHPfqv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfqw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7z',NULL),
('3XrBtx9eX7mQE6EqWHPfqx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7z',NULL),
('3XrBtx9eX7mQE6EqWHPfqy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7W',NULL),
('3XrBtx9eX7mQE6EqWHPfqz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7Z',NULL),
('3XrBtx9eX7mQE6EqWHPfr$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfr0','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2N',NULL),
('3XrBtx9eX7mQE6EqWHPfr1','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfr2','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfr3','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7v',NULL),
('3XrBtx9eX7mQE6EqWHPfr4','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfr5','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfr6','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfr7','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfr8','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfr9','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrA','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrB','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrC','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrE','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrF','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrG','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrH','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrI','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrJ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrK','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrL','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrM','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrN','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrO','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrP','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrQ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrR','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrS','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrT','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrU','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrV','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfr_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfra','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfre','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2N',NULL),
('3XrBtx9eX7mQE6EqWHPfrh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7$',NULL),
('3XrBtx9eX7mQE6EqWHPfri','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfro','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrs','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrt','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfru','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7_',NULL),
('3XrBtx9eX7mQE6EqWHPfrv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7v',NULL),
('3XrBtx9eX7mQE6EqWHPfrx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2N',NULL),
('3XrBtx9eX7mQE6EqWHPfry','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfrz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfs$','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfs4','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfs9','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7q',NULL),
('3XrBtx9eX7mQE6EqWHPfsD','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsF','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfsJ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7t',NULL),
('3XrBtx9eX7mQE6EqWHPfsQ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfsT','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfsW','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsX','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsY','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsZ','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfs_','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsa','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsb','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsc','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsd','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfse','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsf','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2N',NULL),
('3XrBtx9eX7mQE6EqWHPfsg','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsh','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsi','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsj','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsk','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsl','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsm','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsn','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfso','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsp','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsq','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsr','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfss','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfst','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsu','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2N',NULL),
('3XrBtx9eX7mQE6EqWHPfsv','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsw','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPk2M',NULL),
('3XrBtx9eX7mQE6EqWHPfsx','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7x',NULL),
('3XrBtx9eX7mQE6EqWHPfsy','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPfsz','6 x 15 mit Deckprofil','type','3XrBtx9eX7mQE6EqWHPi7r',NULL),
('3XrBtx9eX7mQE6EqWHPft$','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPft3','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPft4','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPftA','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPftD','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPftF','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPftO','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPftQ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPftT','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfte','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPftg','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPftq','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfts','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPftv','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfu$','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfu0','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPfu4','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfu6','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfu9','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuB','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPfuF','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuJ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuK','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuM','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPfuP','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPfuQ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuT','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuV','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuW','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPfua','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuc','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuf','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuh','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPful','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuq','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfus','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPfuv','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPfuw','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfuz','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfv1','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfv3','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7m',NULL),
('3XrBtx9eX7mQE6EqWHPfv7','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfv9','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfvB','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3XrBtx9eX7mQE6EqWHPfvF','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfvK','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7E',NULL),
('3XrBtx9eX7mQE6EqWHPfvM','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7E',NULL),
('3XrBtx9eX7mQE6EqWHPfvO','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi7C',NULL),
('3XrBtx9eX7mQE6EqWHPfvQ','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnI',NULL),
('3XrBtx9eX7mQE6EqWHPfvS','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnJ',NULL),
('3XrBtx9eX7mQE6EqWHPfvU','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7D',NULL),
('3XrBtx9eX7mQE6EqWHPfvX','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfvZ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPfv_','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfvd','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfvj','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfvl','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPfvn','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfvp','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPfvt','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfvu','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7s',NULL),
('3XrBtx9eX7mQE6EqWHPfvy','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7n',NULL),
('3XrBtx9eX7mQE6EqWHPfw4',NULL,'layer_set',NULL,'Basic Wall:WC Trennwand 5.0'),
('3XrBtx9eX7mQE6EqWHPfw5','76 x 2.26','type','29cfywAaLAbwWayi1HjV5G',NULL),
('3XrBtx9eX7mQE6EqWHPfw6',NULL,'layer_set',NULL,'Basic Wall:WC Trennwand 5.0'),
('3XrBtx9eX7mQE6EqWHPfw7',NULL,'layer_set',NULL,'Basic Wall:WC Trennwand 5.0'),
('3XrBtx9eX7mQE6EqWHPfw8',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfw9',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfwA','76 x 2.26','type','29cfywAaLAbwWayi1HjV5G',NULL),
('3XrBtx9eX7mQE6EqWHPfwE',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfwG','88.5 x 2.26','type','3elLLsBcr8JOtoeivA$y2N',NULL),
('3XrBtx9eX7mQE6EqWHPfwH',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfwJ','88.5 x 2.26','type','3elLLsBcr8JOtoeivA$y2N',NULL),
('3XrBtx9eX7mQE6EqWHPfwK',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfwL',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfwM',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfwN',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfwO',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfwP',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfwQ',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfwR',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfx$',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfx0',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfx1',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfx2','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfx3',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfx4',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfx5',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfx6',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfx7',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfx8','76 x 2.26','type','0bzfwb5Wn8dxvIrwQmtup6',NULL),
('3XrBtx9eX7mQE6EqWHPfx9','76 x 2.26','type','0tuc7ghqr3lvPMRBDxNzsa',NULL),
('3XrBtx9eX7mQE6EqWHPfxA',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxB','76 x 2.26','type','1XsOYeRjr0hRzTXjyHPE6i',NULL),
('3XrBtx9eX7mQE6EqWHPfxC','88.5 x 2.26','type','0U4wqEFnf9DuFlYp3j0lX9',NULL),
('3XrBtx9eX7mQE6EqWHPfxD',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxE','76 x 2.26','type','2r8jvvJ3DDIvXDOmfpLUlT',NULL),
('3XrBtx9eX7mQE6EqWHPfxF','88.5 x 2.26','type','0U4wqEFnf9DuFlYp3j0lX9',NULL),
('3XrBtx9eX7mQE6EqWHPfxG','88.5 x 2.26','type','0U4wqEFnf9DuFlYp3j0lX9',NULL),
('3XrBtx9eX7mQE6EqWHPfxH','88.5 x 2.26','type','0U4wqEFnf9DuFlYp3j0lX9',NULL),
('3XrBtx9eX7mQE6EqWHPfxI',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfxJ',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfxK','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfxM',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfxN','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfxO',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfxP',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfxQ',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfxR','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfxS',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfxT','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfxU','88.5 x 2.26','type','0U4wqEFnf9DuFlYp3j0lX9',NULL),
('3XrBtx9eX7mQE6EqWHPfxV','88.5 x 2.26','type','0U4wqEFnf9DuFlYp3j0lX9',NULL),
('3XrBtx9eX7mQE6EqWHPfxW',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxY',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxZ',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfx_',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxa','88.5 x 2.26','type','13EcqgUBHBhOce$tt_6Gyd',NULL),
('3XrBtx9eX7mQE6EqWHPfxb',NULL,'layer_set',NULL,'Basic Wall:WC Trennwand 5.0'),
('3XrBtx9eX7mQE6EqWHPfxe',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxf',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxg',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxh',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxi','88.5 x 2.26','type','3elLLsBcr8JOtoeivA$y2N',NULL),
('3XrBtx9eX7mQE6EqWHPfxj','88.5 x 2.26','type','3elLLsBcr8JOtoeivA$y2N',NULL),
('3XrBtx9eX7mQE6EqWHPfxk',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxm',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfxn',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxo',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxp',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxq',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxr',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxs',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxt',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxu',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxv',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxw',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxx',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxy',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfxz',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfy$','88.5 x 2.26','type','3elLLsBcr8JOtoeivA$y2N',NULL),
('3XrBtx9eX7mQE6EqWHPfy0','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnL',NULL),
('3XrBtx9eX7mQE6EqWHPfy1','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnL',NULL),
('3XrBtx9eX7mQE6EqWHPfy2','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnK',NULL),
('3XrBtx9eX7mQE6EqWHPfy3','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnL',NULL),
('3XrBtx9eX7mQE6EqWHPfy6','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnL',NULL),
('3XrBtx9eX7mQE6EqWHPfyA','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7R',NULL),
('3XrBtx9eX7mQE6EqWHPfyF','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7P',NULL),
('3XrBtx9eX7mQE6EqWHPfyH','Verglasung','type','3XrBtx9eX7mQE6EqWHPi8l',NULL),
('3XrBtx9eX7mQE6EqWHPfyJ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7O',NULL),
('3XrBtx9eX7mQE6EqWHPfyL','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7G',NULL),
('3XrBtx9eX7mQE6EqWHPfyN','Türelement 2-flg - Drehflügel - Glas','type','036Wq6BZnBsfLBBglo683Q',NULL),
('3XrBtx9eX7mQE6EqWHPfyP','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7G',NULL),
('3XrBtx9eX7mQE6EqWHPfyR','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7G',NULL),
('3XrBtx9eX7mQE6EqWHPfyT','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnB',NULL),
('3XrBtx9eX7mQE6EqWHPfyV','Verglasung','type','3XrBtx9eX7mQE6EqWHPi8l',NULL),
('3XrBtx9eX7mQE6EqWHPfyX','Verglasung','type','3XrBtx9eX7mQE6EqWHPi73',NULL),
('3XrBtx9eX7mQE6EqWHPfyZ','Türelement 2-flg - Drehflügel - Glas','type','0OgYXAvZL4EA8W9s5h0tQ3',NULL),
('3XrBtx9eX7mQE6EqWHPfy_','88.5 x 2.26','type','3elLLsBcr8JOtoeivA$y2N',NULL),
('3XrBtx9eX7mQE6EqWHPfya','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnG',NULL),
('3XrBtx9eX7mQE6EqWHPfyb','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnG',NULL),
('3XrBtx9eX7mQE6EqWHPfyd','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnN',NULL),
('3XrBtx9eX7mQE6EqWHPfye',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfyf',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfyg','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnH',NULL),
('3XrBtx9eX7mQE6EqWHPfyh',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfyi','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfyj','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfyk','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfyl','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfyp','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7U',NULL),
('3XrBtx9eX7mQE6EqWHPfyq','88.5 x 2.26','type','0U4wqEFnf9DuFlYp3j0lX9',NULL),
('3XrBtx9eX7mQE6EqWHPfyr','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfys','88.5 x 2.26','type','13EcqgUBHBhOce$tt_6Gyd',NULL),
('3XrBtx9eX7mQE6EqWHPfyt','88.5 x 2.26','type','0U4wqEFnf9DuFlYp3j0lX9',NULL),
('3XrBtx9eX7mQE6EqWHPfyu','88.5 x 2.26','type','13EcqgUBHBhOce$tt_6Gyd',NULL),
('3XrBtx9eX7mQE6EqWHPfyv','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfyw','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfyx','88.5 x 2.26','type','3elLLsBcr8JOtoeivA$y2N',NULL),
('3XrBtx9eX7mQE6EqWHPfyz','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7T',NULL),
('3XrBtx9eX7mQE6EqWHPfz$','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi7I',NULL),
('3XrBtx9eX7mQE6EqWHPfz0','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfz1','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfz2','88.5 x 2.26','type','0U4wqEFnf9DuFlYp3j0lX9',NULL),
('3XrBtx9eX7mQE6EqWHPfz3',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfz4',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfz5',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfz6',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfz7',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfz8',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfz9',NULL,'layer_set',NULL,'Basic Wall:Lamelle 11.5'),
('3XrBtx9eX7mQE6EqWHPfzD','Verglasung','type','3XrBtx9eX7mQE6EqWHPi8l',NULL),
('3XrBtx9eX7mQE6EqWHPfzF','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8k',NULL),
('3XrBtx9eX7mQE6EqWHPfzK',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfzL',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfzO','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfzP','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfzQ',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfzR','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfzS',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfzT','88.5 x 2.26','type','0U4wqEFnf9DuFlYp3j0lX9',NULL),
('3XrBtx9eX7mQE6EqWHPfzU','88.5 x 2.26','type','2$trPgK9PF9OSpVlTyqzUi',NULL),
('3XrBtx9eX7mQE6EqWHPfzV',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfzX','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7G',NULL),
('3XrBtx9eX7mQE6EqWHPfzZ','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7G',NULL),
('3XrBtx9eX7mQE6EqWHPfzb','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnB',NULL),
('3XrBtx9eX7mQE6EqWHPfzd','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7H',NULL),
('3XrBtx9eX7mQE6EqWHPfze','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnM',NULL),
('3XrBtx9eX7mQE6EqWHPfzf','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnL',NULL),
('3XrBtx9eX7mQE6EqWHPfzg','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnK',NULL),
('3XrBtx9eX7mQE6EqWHPfzh','Metallpanel','type','1Atj4lkpv3qwTaPKeAZTnL',NULL),
('3XrBtx9eX7mQE6EqWHPfzj','Verglasung','type','3XrBtx9eX7mQE6EqWHPi7R',NULL),
('3XrBtx9eX7mQE6EqWHPfzm',NULL,'layer_set',NULL,'Basic Wall:MW 17.5'),
('3XrBtx9eX7mQE6EqWHPfzn',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfzp','Verglasung','type','3XrBtx9eX7mQE6EqWHPi8i',NULL),
('3XrBtx9eX7mQE6EqWHPfzq',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfzr',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfzs',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfzt',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfzv','Metallpanel','type','3XrBtx9eX7mQE6EqWHPi8j',NULL),
('3XrBtx9eX7mQE6EqWHPfzw',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfzx',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPfzz','Türelement 2-flg - Drehflügel - Glas','type','036Wq6BZnBsfLBBglo683Q',NULL),
('3XrBtx9eX7mQE6EqWHPk0L',NULL,'layer_set',NULL,'Basic Wall:MW 11.5'),
('3XrBtx9eX7mQE6EqWHPk1R',NULL,'layer_set',NULL,'Basic Wall:STB 30.0'),
('3kNz3rRaDB7uw6$m_orzYP',NULL,'layer_set',NULL,'Basic Wall:STB 30.0'),
('3o_GCmRPz11O5gf8DTu4ei','Türelement 2-flg - Drehflügel - Glas','type','0JMBoqfKn41fRZpsm_WbL6',NULL),
('3xseT143n9ChQVOrWfTAqr',NULL,'layer_set',NULL,'Basic Wall:MW 11.5');
INSERT OR IGNORE INTO material_layers (layer_set_name,sequence,material_name,thickness_m,is_ventilated) VALUES
('Basic Wall:STB 30.0',0,'Stahlbeton - Ortbeton',0.2999999999999999,0),
('Basic Wall:MW 11.5',0,'Mauerwerk - Ziegel',0.115,0),
('Basic Wall:MW 17.5',0,'Mauerwerk - Ziegel',0.17500000000000002,0),
('Basic Wall:Lamelle 11.5',0,'Mauerwerk - Lamellen',0.115,0),
('Basic Wall:WC Trennwand 5.0',0,'WC Trennwand',0.05,0),
('Floor:FB 15.0 - Fliesen 50 x 50',0,'Bodenbelag Fliesen 50 x 50',0.01,0),
('Floor:FB 15.0 - Fliesen 50 x 50',1,'Decke - Estrich',0.06,0),
('Floor:FB 15.0 - Fliesen 50 x 50',2,'Wärmedämmung - hart',0.08,0),
('Floor:FB 15.0 - Holzdielen',0,'Bodenbelag Holzdielen',0.03,0),
('Floor:FB 15.0 - Holzdielen',1,'Decke - Estrich',0.04,0),
('Floor:FB 15.0 - Holzdielen',2,'Default Floor',0.08,0),
('Floor:Sonnenschutz',0,'Gitterrost',0.1,0),
('Floor:FB 15.0 - Teppich',0,'Bodenbelag Teppich',0.01,0),
('Floor:FB 15.0 - Teppich',1,'Decke - Estrich',0.06,0),
('Floor:FB 15.0 - Teppich',2,'Wärmedämmung - hart',0.08,0),
('Floor:FB 10.0 - Fliesen 15 x 15',0,'Decke - Fliesen 15 x 15',0.01,0),
('Floor:FB 10.0 - Fliesen 15 x 15',1,'Decke - Estrich',0.06,0),
('Floor:FB 10.0 - Fliesen 15 x 15',2,'Wärmedämmung - hart',0.08,0),
('Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600',0,'Decke - Gipskarton',0.02,0),
('Compound Ceiling:Abgehängte Decke 5.0cm - 600 x 600',1,'Decke - Deckenraster',0.02999999999999999,0);
-- §PALETTE-TYPES END
-- §LEVELS BEGIN
-- HHS_ARC.db — the source model's STOREYS as levels (bim-ootb prompts/SPEC_LEVELS_JOINS.md §1.5). Generated by modeller/tools/gen_level_patch.py — regenerate, do not hand-edit.
-- Source: opensourceBIM_HHS_Office_architect.ifc   Generated: 2026-12-13   length unit -> m: 0.001   frame proof: 24 elements, median |dz| 1.33e-15 m
-- storey_elevation = the browser extractor's own table (dxf2bim/ifc_extract_core.js): GlobalId, Name, Elevation x unit, ObjectPlacement z (world, metres). Idempotent.
CREATE TABLE IF NOT EXISTS storey_elevation (guid TEXT PRIMARY KEY, name TEXT, elevation_attr_m REAL, placement_z_m REAL);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('3sNneo5Gv8wgOKGFawgf8K','Level 1',0.094171737,0.094171737);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('3sNneo5Gv8wgOKGFawgf8N','Level 2',3.8,3.8);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('3sNneo5Gv8wgOKGFawgf8M','Level 3',7.3,7.3);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('3sNneo5Gv8wgOKGFawgf8P','Roof Level',10.9,10.9);
-- §LEVELS END
