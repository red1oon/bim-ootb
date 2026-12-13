-- Garage_ARC.db rel_aggregates — real IfcRelAggregates parent->child GUID pairs (§NOGEO_COMPOSE,
-- prompts/4D_SCHEDULE_PERFECTION.md Part B — Modeller port). Relationship-only, NO computed values:
-- composeGhostsFromAggregates() does the union-bbox math live from element_transforms at open.
-- Recovered VERBATIM from the source IFC's own IfcRelAggregates (same read as
-- extractIFCtoDB.py extract, the ONE implementation), filtered to this DB's 19 ghost
-- aggregate-parents (elements_meta rows with no element_transforms row — all IfcCurtainWall).
-- Source: HospitalGarage_IFC4.ifc (490; IFC2x3 sibling verified pair-identical)   Generated: 2026-08-11 (ifcopenshell 0.8.4.post1)
-- Idempotent: CREATE IF NOT EXISTS + INSERT OR IGNORE on the (parent_guid,child_guid) PRIMARY KEY.

CREATE TABLE IF NOT EXISTS rel_aggregates (parent_guid TEXT NOT NULL, child_guid TEXT NOT NULL, PRIMARY KEY (parent_guid, child_guid));
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzL1t','0xlz8LznrCqOt$4uSObrYe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzL1t','1$wvjrhQLCMwTVnMWfzL1s');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzL1t','1$wvjrhQLCMwTVnMWfzLAZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzL1t','1$wvjrhQLCMwTVnMWfzLAh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzL1t','1$wvjrhQLCMwTVnMWfzLAk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrKv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrPW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrQ3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrQa');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrQz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrSX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrSd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrSg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrSi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrSl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrSm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrSr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrTM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrU8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrUB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrUD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrUH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrUM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrUS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrUi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrUj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrV0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrV1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrW2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrW3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrXZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrXf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrXk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrXo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrXq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrXt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObraP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObraQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrc2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrc3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrc4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrc5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrc8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrc9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrca');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrce');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrch');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrci');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrck');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrcs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrct');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObre$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObre0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObre1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObre2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObre7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObre8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObre9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrea');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrec');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObree');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObref');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrei');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrem');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObren');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObret');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObreu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrf$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrf8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrf9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrft');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrfu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrh3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrh4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrh5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrh6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrh7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','0xlz8LznrCqOt$4uSObrhl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','1$wvjrhQLCMwTVnMWfzLA4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','1$wvjrhQLCMwTVnMWfzLA9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEP','1$wvjrhQLCMwTVnMWfzLEO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEe','0xlz8LznrCqOt$4uSObrHw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEe','1$wvjrhQLCMwTVnMWfzLBN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEe','1$wvjrhQLCMwTVnMWfzLBQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1$wvjrhQLCMwTVnMWfzLEe','1$wvjrhQLCMwTVnMWfzLEl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','1itcVTZhD87QA6mzuiLzYR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwGC9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwGu4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwGuI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwGzx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJ88');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJ89');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJEq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJFB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJFC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJeQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJev');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJew');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJm5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJm8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJmA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJmB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJmF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJn1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJn7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJnU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJoO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJoV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJq$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJqt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJqx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJr3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJr7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJrB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJrJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJrV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJrh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJri');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJrv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJrz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJsK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJsL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJsd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJsf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJsg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJsq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJsr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJt7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJt9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJtA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJtb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJte');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJtg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJth');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzYQ','3OW$tKlfTEKO1v0QAmwJtl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','1itcVTZhD87QA6mzuiLzYe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGC1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGDA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGfi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGgE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGge');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGhA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGhh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGi5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGiR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGiX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGic');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGig');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGii');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGil');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGiu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGix');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGjT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGjU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGjY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGj_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGja');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGjd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGjn');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGjp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGjv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGr3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGrA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwGzU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ42');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ44');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ45');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4D');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4E');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4F');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4H');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4K');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4R');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4S');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4T');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4U');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4W');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4Z');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4g');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4h');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4i');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4j');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4m');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4s');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4t');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4v');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4w');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ4x');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ50');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ51');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ57');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJ59');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJB$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJB_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJBu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJP1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJP2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJPC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJT0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJT4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJT5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJT6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJT7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTL');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTS');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTT');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTr');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJTt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJU0');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJU1');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJU2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJU3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJU4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJU5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJU6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJU7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJU8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJU9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJUA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJUB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJUC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJUD');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJUE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJUF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJUG');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJUH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLzZN','3OW$tKlfTEKO1v0QAmwJUI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','1itcVTZhD87QA6mzuiLziB');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwGC6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwGue');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwGzM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwGzl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIGU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIGV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIH7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIHE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIHF');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIHc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIHd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIIc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIIj');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIIk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIJQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIJR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIJp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIJq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIJy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIK3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIK5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIK9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwILW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwILX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIMZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIMg');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIMh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIN$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIN2');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIN3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwINm');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwINu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIR$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIRJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIRN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIRZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIRd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIRh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIRl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIRp');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIRt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwIRx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwJie');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwJif');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwJjM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwJjN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwJjl');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwJkZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1itcVTZhD87QA6mzuiLziA','3OW$tKlfTEKO1v0QAmwJki');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHC8');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHC9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHCc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHCd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHCs');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHCv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHHZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHHd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHIf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHJK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHJM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHJN');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHJW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHJY');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHJZ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHJb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHLi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHdw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG15','1yBAEeuZD0MhjdQDl3CHg9');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG2Q','1yBAEeuZD0MhjdQDl3CHeq');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG2Q','1yBAEeuZD0MhjdQDl3CHfh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG2Q','1yBAEeuZD0MhjdQDl3CHg5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG2Q','1yBAEeuZD0MhjdQDl3CHic');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG2Q','1yBAEeuZD0MhjdQDl3CHjP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG2Q','1yBAEeuZD0MhjdQDl3CHq6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG2Q','1yBAEeuZD0MhjdQDl3CHxi');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG2Q','3U0EBpZK51MhXWvYfuEtt_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG7Y','1yBAEeuZD0MhjdQDl3CHTo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG7Y','1yBAEeuZD0MhjdQDl3CHUK');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG7Y','1yBAEeuZD0MhjdQDl3CHWI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG7Y','1yBAEeuZD0MhjdQDl3CHZ4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('1yBAEeuZD0MhjdQDl3CG7Y','1yBAEeuZD0MhjdQDl3CHdv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn1y','2KtnTJckH2uQtkIHIdQn1$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn1y','2KtnTJckH2uQtkIHIdQn1_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn1y','2KtnTJckH2uQtkIHIdQn1m');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn1y','2KtnTJckH2uQtkIHIdQn1n');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn1y','2KtnTJckH2uQtkIHIdQn1p');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn5f','2KtnTJckH2uQtkIHIdQn5e');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn5f','2KtnTJckH2uQtkIHIdQn5g');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn5f','2KtnTJckH2uQtkIHIdQn5h');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn5f','2KtnTJckH2uQtkIHIdQn5j');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn5i','2KtnTJckH2uQtkIHIdQn5W');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn5i','2KtnTJckH2uQtkIHIdQn5Z');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn5i','2KtnTJckH2uQtkIHIdQn5l');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn5k','2KtnTJckH2uQtkIHIdQn5X');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn5k','2KtnTJckH2uQtkIHIdQn5Y');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn5k','2KtnTJckH2uQtkIHIdQn5a');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2KtnTJckH2uQtkIHIdQn5k','2KtnTJckH2uQtkIHIdQn5b');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZ0A');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZ3H');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZC$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZJI');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZK$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZKW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZK_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZKd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZKo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZKu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZKv');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZKw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZKx');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZKy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZKz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZL4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZL5');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZL7');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZLO');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZLP');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZLQ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZLR');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZLU');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZLV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZLW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZLu');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZMX');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZN3');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZNe');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZVJ');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaZVc');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTayg4');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaygC');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaygM');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaygV');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaygW');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2Wfsm7KO5CbA5Y7ZjTaZC_','2Wfsm7KO5CbA5Y7ZjTaygf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2dSf0svjP7rhVlUcWVMVf$','2dSf0svjP7rhVlUcWVMVfy');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2dSf0svjP7rhVlUcWVMVf$','3yftiXRYjCxvPDDKeWxrk6');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2dSf0svjP7rhVlUcWVMVf$','3yftiXRYjCxvPDDKeWxrkA');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('2dSf0svjP7rhVlUcWVMVf$','3yftiXRYjCxvPDDKeWxrkE');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3PP3KPmZ16$glfW6EwN9Fy','3PP3KPmZ16$glfW6EwN9F$');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3PP3KPmZ16$glfW6EwN9Fy','3PP3KPmZ16$glfW6EwN9F_');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3PP3KPmZ16$glfW6EwN9Fy','3PP3KPmZ16$glfW6EwN9Fz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxrSM','0fm7WLZUT8bAGZt82jGo3s');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxrSM','3yftiXRYjCxvPDDKeWxrSH');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxrSM','3yftiXRYjCxvPDDKeWxrTd');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxrSM','3yftiXRYjCxvPDDKeWxrTh');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxrSM','3yftiXRYjCxvPDDKeWxrTk');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxri2','3yftiXRYjCxvPDDKeWxrIt');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxri2','3yftiXRYjCxvPDDKeWxrIw');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxri2','3yftiXRYjCxvPDDKeWxriz');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxrjR','3yftiXRYjCxvPDDKeWxrIb');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxrjR','3yftiXRYjCxvPDDKeWxrIf');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxrjR','3yftiXRYjCxvPDDKeWxrIo');
INSERT OR IGNORE INTO rel_aggregates (parent_guid,child_guid) VALUES ('3yftiXRYjCxvPDDKeWxrjR','3yftiXRYjCxvPDDKeWxrjQ');

-- Garage_ARC.db rel_fills_host — the authored host<->opening<->filling chain (§PATHB).
-- Self-heal patch. Generated by scripts/gen_rel_fills_host_patch.py (bim-compiler) — regenerate,
-- do not hand-edit. Recovery is extractIFCtoDB.py extract_rel_fills_host(), the ONE implementation.
--
-- Source: HospitalGarage_IFC4.ifc   Generated: 2026-09-18
-- Recovered VERBATIM from the source IFC's own IfcRelVoidsElement/IfcRelFillsElement:
--   220 host edges, 36 with a door/window filling, 184 open voids.
-- provenance='ifc:recovered' on every row. Nothing derived, nothing proximity-guessed.
--
-- WHY: sdg_cascade.js stretchRide() is guarded on window.swXEdges.fills (bonsai_gridmove.js:249)
-- which reads this table (cross_edges.js:251). Without it a hosted door/window does NOT ride its
-- wall on a Grid-Stretch — the cascade silently no-ops. docs/ModellerGuide.md documents the ride.
--
-- MEASURED REACH on this exact target: 36/36 fills have BOTH ends present as scene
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
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0$n7dywwjFmBfEzeKGaQQL','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('02hA0e71X1lhlefNeB2Nea','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('04z78AplbC0ve9JNdTvs1I','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('07U3wzjX57LgjxqMO8S4x0','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('09LJ5z1qf33BqGSYENJ0q8','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0AEkJO15r9wvbszTwRzbuR','2eHl2OPDr8fRAzLsUTuP3p',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0B8BrR_Tn4sxnAd_6FSB0z','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0BXo12ttDDURakw$$73wwp','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0EBEt75fXCVw4E8GTvM$BE','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0Ggyt645DCJvru$pFBvlUZ','2eHl2OPDr8fRAzLsUTuP38',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0IIlJejG50YOoDsDWIe0EQ','2Dllb4ndP5l8WDm214kUMo',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0K82WWqwH7IxB36Dmfttq7','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0L_vKCFpn1RAJWKkWvIYDn','2eHl2OPDr8fRAzLsUTuP3p',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0O$BoyVojEkBJndNnLasz$','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0RM8bkXhH72BNdPqI5_qqt','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0SSLkn94r1ShcHkkvG72FN','0GjpF04mX1K8P$TdM8fU6s',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0SrT5gi3r3iQSGpVX6luYS','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0UBxeP8jHCahEjlJO4cCr0','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0V2Tqw$j959ARjFCJcieKu','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0Veq68xRrEa89Sq1MVgCtw','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0Wm5dff3D0wBvEkTBxkqvt','2Dllb4ndP5l8WDm214kUMo',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0XvzuRpqjEIwMIcuMxdbVH','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0Y4cgpApP4MwpOVaQkp6ee','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0Y7hUbyvD0M96SNXxfJPRb','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0_BHtojzH3debe9dJ5M_Tj','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0awU9Ewh55ovUYugWfnxES','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0bm5mpV4DDEhObqcAtOBr2','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0bqinDtcnB28xrdGM52V1X','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0dXWnxd4T0ZwAQVguHKiAf','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0ffpAFfUf4nP$hk9CHLeSO','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0gRL3kQ0vDZPiEjZP6nd1H','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0gf28qgtHBPRRztUK86i12','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0hx5dlTPb4i8OiMqe5b36Y','2eHl2OPDr8fRAzLsUTuP0G',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0l$y1h$8nCdeMqGE5xY2mv','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0lR_8mUEv6kBeHa0_6h7TS','2eHl2OPDr8fRAzLsUTuP3p',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0laaze7Gz4Fw$vUVdV$ys0','2eHl2OPDr8fRAzLsUTuP3p',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0mcDV1W_jFoxlICLPP6jWF','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0opEvSqZv1jh8uybZrKd8m','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0pKKE0IdH0EQ8gXb7iey$w','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0uIll7wzbAAvz8qVZvjLDx','1itcVTZhD87QA6mzuiLzD3',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0vNg77BjHDWeGqlNX7Yi23','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0wbd3Vok97$Q2PBwYMblU2','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('0zXx9GIaH50AlWVmfef4Bh','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1$ukEhqhP6ERd3218vIcEX','1itcVTZhD87QA6mzuiLzD3',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1$ukEhqhP6ERd3218vIcI8','1itcVTZhD87QA6mzuiLzzE',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1$ukEhqhP6ERd3218vIcM_','1itcVTZhD87QA6mzuiLzzE',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('126ik1xGz4KR32A09Yji0m','126ik1xGz4KR32A15Yjink','126ik1xGz4KR32A15Yji0m','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('126ik1xGz4KR32A09Yji2B','126ik1xGz4KR32A15Yji6u','126ik1xGz4KR32A15Yji2B','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('126ik1xGz4KR32A09Yji3M','126ik1xGz4KR32A15Yji6u','126ik1xGz4KR32A15Yji3M','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('126ik1xGz4KR32A09Yji5Z','126ik1xGz4KR32A15Yji5Y','126ik1xGz4KR32A15Yji5Z','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('126ik1xGz4KR32A09Yji8t','126ik1xGz4KR32A15YjiCv','126ik1xGz4KR32A15Yji8t','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('126ik1xGz4KR32A09YjiB4','126ik1xGz4KR32A15YjiA0','126ik1xGz4KR32A15YjiB4','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('15UB1c3zr3uQyxjJDW_r6V','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('15hThQFb1E1B_EPFHOvoFZ','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('186MeqVinBXvvWH39NHNzX','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('18NUyuV653Zxd7Zbwi7CwW','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('19FwtCJQ9F2gHH0hdtpRLZ','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1Bx9mvD6TEkvEOFSbIU_93','0GjpF04mX1K8P$TdM8fU6s',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1CISR0HuHEOfF_gu7M1KjV','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1CaEuIKyjEI8snmtJS0Aj7','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1Dh$8SvJX2OwdzT5merF_m','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1JB6Znk3j7$fv4jAXiAWVU','2eHl2OPDr8fRAzLsUTuP0G',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1JBFfprgH8zhoue0nY8sIQ','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1LvS9Jc4b3XQK5h3S4fzZd','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1MEcCy1RLCOumD4$0FYf2G','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1MN0YE2GT0S8ZDeWbwdh_0','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1Ms68YhLvByQ1CTEbiqNYf','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1O8Y6Mtkb7DAZykeoJiWN8','2eHl2OPDr8fRAzLsUTuP0G',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1OLfFPicr0NQjQpmzZTJSQ','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1P$lQxdq92ufpH6wTvn_hF','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1Qg5wF7Yv5OAKV73y4D36v','0GjpF04mX1K8P$TdM8fU7l',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1Tes6SNMb8ifqhz3_q6jOW','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1U0Q98InzDXhtOG18bIeEb','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1VznESrQH4of1dykmyyQT6','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1W4RtpR4L3ShRXCvTAjzHc','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1YTP22UJLDrB9xN6qv9lTQ','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1ZtB9WBCr7QuthYnWQEynZ','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1b3hH7aCf5jBE4QuWnHVW8','2eHl2OPDr8fRAzLsUTuP0G',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1blQet0VP7ZBOwBEPtKO1F','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1cKtxuPlTF6hqgsVFShWTp','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1dTYXhn9z3Z8Vr$JxILCKh','0GjpF04mX1K8P$TdM8fU7l',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1fvuZr2AHBYfkqtAGgqqeL','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1iULO3rtb7IA$_BmtdfQKR','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1itcVTZhD87QA6myqiLwP6','1itcVTZhD87QA6mzuiLz5h','1itcVTZhD87QA6mzuiLwP6','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1itcVTZhD87QA6myqiLwQc','1itcVTZhD87QA6mzuiLz04','1itcVTZhD87QA6mzuiLwQc','IfcWallStandardCase','IfcDoor','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1n9rZoJwHByOZMpr8EawSp','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1nHvhe2oP4ywJGYoc8ScHS','0GjpF04mX1K8P$TdM8fU2_',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1rt42mTLj18RBF$EzWbymK','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1uFQO11hTCVfMO21JBL22D','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1vCohA2GD1H95BShFJqkHN','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1vpV8D3xbFVvQJTyiREb53','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1wTupe$719twop0GaXHVDO','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1yeYEvlcPA7fKhwKpE4fUt','2eHl2OPDr8fRAzLsUTuP0G',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1z8gNYU5HCIgGm3TCN0HAU','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('1zQNykaYnAwefYR_1Io$0s','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('20Pnx1Hz50HQj4HvnsGnb7','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2136H0jGj2h9ru0wKz6sIu','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('21xwS95BP50QU78Tz1pgCm','0GjpF04mX1K8P$TdM8fU6s',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('22G1BUnyT6kuHVEGuu_58q','0GjpF04mX1K8P$TdM8fU6s',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('22_79Dq81F7xSbUgNvMEDT','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('23$EA3UeH2nQfrQk6nk20K','1_hq9odorC386PlOruNORV',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('23Mk7ZE1v3DejvBJAFOV0f','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('23dRLxCxrES8OcAxH$7XWI','0GjpF04mX1K8P$TdM8fU6s',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('24byyD2nH6Lwn1SeqkM9Da','0GjpF04mX1K8P$TdM8fU2_',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26Y7b6f$rAtukqPayalegC','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR04','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR04','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR05','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR05','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR07','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR07','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR0O','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR0O','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR0P','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR0P','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR0U','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR0U','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR0V','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR0V','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR30','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR30','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR32','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR32','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR33','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR33','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR3D','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR3D','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR3I','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR3I','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR3S','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR3S','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR3T','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR3T','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR3V','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR3V','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR3e','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR3e','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR3f','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR3f','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR3h','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR3h','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR3k','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR3k','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBR3w','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBR3w','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBRQ8','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBRQ8','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBRUO','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBRUO','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBRUP','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBRUP','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBRUU','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBRUU','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBRUV','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBRUV','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBRVP','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBRVP','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('26iONxQpXE4gO5dzFVBRVg','3yTjO8CpH8GR5SljxLVDxB','26iONxQpXE4gO5dy3VBRVg','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('276c6iH1fB7gIW8MIjc$5f','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('27TYWLWBPFt8KWQMxYFJyj','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('28XTlRmmPCrvCWjdM9$69s','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('28d1E86Tz0L8ByMALy$2gq','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2FGLXrZqzCpAvYBWRVYRre','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2GC7AcTw948xPGw50StYPF','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2GWJB4buX3oRA1rWCfJnb6','2vMX3JPUf4mQIf76jYhBVs',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2I2PgwE$z0qeFKk7N_ZEH8','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2J0ECrg5b6yhISC9Mk500m','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2K_b2zR9L8FhmIjyQXxHwI','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2LIyNk4jLFi9u2oua5sANp','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2OKGHS33H6tP7UtOU$9y$A','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2PYk6pDynB6uPyXiXfXqZU','2eHl2OPDr8fRAzLsUTuP3p',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2PznVdEuH76h3JxLbY3mPY','2Dllb4ndP5l8WDm214kUMo',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2RqxJujZ97IAyMsHYwssmF','0GjpF04mX1K8P$TdM8fU6s',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2TCJYpE49C1PmQWDNIypYS','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2TMcP6Krn9ROTtwKI6uAEl','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2Tn4P0QITDOOKAn5gGY9u8','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2Wz94rXeXCP9AQE6w2Bur2','0aPtsksVbFYutWgumtfTam',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2XKiS6biP6Ret4t_aL6JEr','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2ZLE6kFO91MAA06d0f7BJ8','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2_4pQSgjz8$fXbW$IIClSw','2eHl2OPDr8fRAzLsUTuP3p',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2a6uqjoDrCIfJSssuDDJft','2eHl2OPDr8fRAzLsUTuP0G',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2bE9ocG4b9CAo9LX3tfra$','2eHl2OPDr8fRAzLsUTuP0G',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2bZwHeuI95v9Zt3bwut2i9','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2cZvpBZkb7ix_s8t10W0Do','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2eVEOTVWr5meFQE6hpIl4b','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2idR8u42T5sfIYe$SpUKxH','2Dllb4ndP5l8WDm214kUMo',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2jKW3O2j9C5xdQ6PSKEPGt','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2jUX60tAT59woDCu_rWVaQ','31_3dcr1v6H9i9G_hbMGei',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2mby_IVSzDZPlwn$YdqvbE','2Dllb4ndP5l8WDm214kUMo',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2o5YYdd3n2bQrLPfPYMMOa','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2oxuWLSG95wAhVM81VhOBI','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2phEiov8HBVQb2$sTPRXHk','0GjpF04mX1K8P$TdM8fU7l',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2piv1xexP6fvYBKaqKEVh0','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2qPcNyBNL3ivCZuopK5lRM','35Ldu3JULFp9orBo7ca2oX',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2tJLnaIdzDJwBa5UsjnJb$','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2thrdZCOP80QD7_RJ093rp','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2tlCIRiV57ORwzqVMqqI6S','0GjpF04mX1K8P$TdM8fU2_',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2uQxhBVzvAuQcUDe177T2a','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2usksQzSfFAfxJiEp_vH5t','3yTjO8CpH8GR5SljxLVDxB','2usksQzSfFAfxJiF$_vH5t','IfcWallStandardCase','IfcWindow','ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2vzrDEubXFAu700vDsGMJE','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2ws93WZSfFbgMxz_BAUjsY','2eHl2OPDr8fRAzLsUTuP38',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('2z1SHFHcPF5wDXAiKIhg4r','0GjpF04mX1K8P$TdM8fU6s',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3$FMETqfn31xyrEo3Ty_gk','2eHl2OPDr8fRAzLsUTuP0G',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3$sb_w$Tb1cfTMpnKpdAjl','0GjpF04mX1K8P$TdM8fU2_',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('33u7VnctfAmP2zXUA$o9h4','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('347yqpvTPC$RSDeRudABWi','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('34VCu5gWz6qwQjwOqTKcWP','2eHl2OPDr8fRAzLsUTuP3p',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('35RhKhPCLAE859Jtphhad$','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('36WZ$tP3LAu9jN05cktTrY','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('37qvJ9vcP0qQDX1ArwaGiO','2eHl2OPDr8fRAzLsUTuP3p',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3F4FtvOt59NBT5HyayGYGZ','2eHl2OPDr8fRAzLsUTuP0G',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3INebL7lfFbfXq_oZ4olyH','0GjpF04mX1K8P$TdM8fU7l',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3IQpmpm6XENvtY8aN25$tU','2Dllb4ndP5l8WDm214kUMo',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3IzXw5VVfFxeuLrROPadiJ','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3KFBns6iP9WQMnklWoJZHh','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3LqLv9X$f83833nr5Rq7Fj','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3MVbRD9hT2tRqCHTOy2J81','0GjpF04mX1K8P$TdM8fU6s',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3MdlccmRLF4BlsalCKwPcg','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3OwuQ4eEbBv9nzp5oqBxws','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3PjBEdqkf4FgcXLJtxDENo','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3PzHa2SgT83OANxqC22UmB','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3Q1w8Yq_XD7w2ou4Dt9RsL','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3QfDb7Urr86A_edQEvG7ft','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3Qhr5J9jn0ZfVWcdrJQ6ra','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3RjkpOq9H8qvtc5lE2QKVk','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3TrZ48BR96Cee2NypgLwUD','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3UrgLeyrXCw8mVbSW8CHfP','0GjpF04mX1K8P$TdM8fU6s',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3Vtclcx2v5MgaMQpWQoTiL','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3W3SCtHXH1Fv5C8vicnqIz','0GjpF04mX1K8P$TdM8fU2_',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3WKaEu_Kv8axAyoL10vXYD','2Dllb4ndP5l8WDm214kUMo',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3ZrAA5B4TC7QND1OxyoAA1','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3ZvN9MG3H9v8aA4EEb0e0i','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3ZwN7eC_L4mOmtAfz9Pn6p','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3cFMa052r25g1jxsHgZ6VC','2eHl2OPDr8fRAzLsUTuP3p',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3cy7GUk1vDZ8yQ_j$pbGyn','0GjpF04mX1K8P$TdM8fU2_',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3gOgxLxZTEn9uKxGgdtPz2','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3hcU92Wmb11ejEPox0plv0','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3jRFFiNgz40ACWkZKYbcBt','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3n34m9RI54VvAP2M$3$D_2','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3piSzSoBT6TBNGoBwxvnVP','2Dllb4ndP5l8WDm214kUyq',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3px14drRX16hlBGurGwG$1','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3rk4D53DH6G90M2ZvcwEWs','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3t1BrlDE94Qe4LUaJyzt86','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3taLnIF8b2QRH2Xl1w$HkC','2Dllb4ndP5l8WDm214kU__',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3uLyECnWT4M8Gi1aoG_NwP','2Dllb4ndP5l8WDm214kUMo',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
INSERT OR IGNORE INTO rel_fills_host (opening_guid,host_guid,filling_guid,host_class,filling_class,provenance) VALUES ('3zU1r2XW5BYOkdLNdlR_4f','2Dllb4ndP5l8WDm214kUvk',NULL,'IfcWallStandardCase',NULL,'ifc:recovered');
-- §PALETTE-TYPES BEGIN
-- Garage_ARC.db — the source model's TYPES (bim-ootb prompts/SPEC_DESIGNER_PARITY.md §5a). Generated by modeller/tools/gen_type_patch.js — regenerate, do not hand-edit.
-- Source: HospitalGarage_IFC4.ifc   Generated: 2026-12-12   length unit -> m: 0.3048
-- Read by IfcExtractCore.readTypes (the browser open's own reader): 203 types, 635 occurrences with a type or a layer set held by this resident (0 typed objects of the file it does not hold),
-- 24 layer sets / 42 layers. element_type.type_guid -> element_type_def.type_guid. rel_material_layer_set is NOT added (arc_editable.js §LAYER-GATE).
-- Idempotent: CREATE TABLE IF NOT EXISTS, ALTER TABLE ADD COLUMN (the loader tolerates the duplicate column), INSERT OR IGNORE on every primary key.
CREATE TABLE IF NOT EXISTS element_type (guid TEXT PRIMARY KEY, type_name TEXT, source TEXT, type_guid TEXT, layer_set_name TEXT);
ALTER TABLE element_type ADD COLUMN type_guid TEXT;
ALTER TABLE element_type ADD COLUMN layer_set_name TEXT;
CREATE TABLE IF NOT EXISTS element_type_def (type_guid TEXT PRIMARY KEY, type_class TEXT, occurrence_class TEXT, name TEXT, predefined_type TEXT, layer_set_name TEXT, source TEXT);
CREATE TABLE IF NOT EXISTS material_layers (layer_set_name TEXT NOT NULL, sequence INTEGER NOT NULL, material_name TEXT, thickness_m REAL, is_ventilated INTEGER DEFAULT 0, PRIMARY KEY (layer_set_name, sequence));
INSERT OR IGNORE INTO element_type_def (type_guid,type_class,occurrence_class,name,predefined_type,layer_set_name,source) VALUES
('01MF2PgeLCTOrTv39_q9JD','IfcWallType','IfcWallStandardCase','Basic Wall:Exterior - Below Grade Conc 12"','NOTDEFINED','Basic Wall:Exterior - Below Grade Conc 12"','ifc:IfcRelDefinesByType'),
('02SL2epbfEZOFd9XkJ$O$4','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('02SL2epbfEZOFd9XkJ$O$A','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('02SL2epbfEZOFd9XkJ$O$G','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('02SL2epbfEZOFd9XkJ$O$c','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('02SL2epbfEZOFd9XkJ$OWM','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('02SL2epbfEZOFd9XkJ$OWS','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('02SL2epbfEZOFd9XkJ$OWY','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('02SL2epbfEZOFd9XkJ$OW_','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('02SL2epbfEZOFd9XkJ$OWe','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('02SL2epbfEZOFd9XkJ$OXp','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('02SL2epbfEZOFdBXkJ$OXc','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('04uQc2u1v1buj6RIDpRgIr','IfcColumnType','IfcColumn','13 x 13','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('04uQc2u1v1buj6RIDpRgM8','IfcColumnType','IfcColumn','13 x 13','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('05CVOfisj4HPPYAxkwhL1b','IfcWallType','IfcWallStandardCase','Basic Wall:Exterior - Below Grade Conc 6"','NOTDEFINED','Basic Wall:Exterior - Below Grade Conc 6"','ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$TdM8fU5p','IfcWallType','IfcWallStandardCase','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"','NOTDEFINED','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"','ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUQ7','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUQF','IfcColumnType','IfcColumn','16 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUQj','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUQn','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUQx','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUS7','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUSB','IfcColumnType','IfcColumn','16 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUST','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUSz','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUTD','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUTN','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUTV','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUTX','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUTh','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUTt','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUTv','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUUD','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUUH','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUUR','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUUj','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUUt','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUUv','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUV7','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUV9','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUVJ','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUVb','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUVl','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUVp','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUWT','IfcColumnType','IfcColumn','18 x 30','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUWl','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUX5','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUXF','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUXJ','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUXn','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUY5','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUYF','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUYJ','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUYb','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUYl','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUYp','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUZ$','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUZ1','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUZB','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUZJ','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUZd','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUZf','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUa7','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUa9','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUaT','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUaX','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUah','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUaz','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUb5','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUbF','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUbH','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUbZ','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUbh','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUc5','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUcJ','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUca','IfcColumnType','IfcColumn','18 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUd1','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUdB','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUdT','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUdd','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUdf','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUdz','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUe2','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUeK','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUeO','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUeW','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUe_','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUeq','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUfY','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUfu','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUgO','IfcColumnType','IfcColumn','24 x 32','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUgX','IfcColumnType','IfcColumn','20 x 32','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUh0','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUhK','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUhU','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUhW','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUhq','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0GjpF04mX1K8P$VdM8fUhu','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('0MyI6$vKbDogRAQsMIcn_i','IfcWallType','IfcWallStandardCase','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','NOTDEFINED','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','ifc:IfcRelDefinesByType'),
('0VAEOgyk90AxIrZld_L4_3','IfcBuildingElementProxyType','IfcBuildingElementProxy','URMC Exist Garage A15-D18','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('0VAEOgyk90AxIrZld_LBJp','IfcBuildingElementProxyType','IfcBuildingElementProxy','URMC Exist Garage D2-G18','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('0c2stYNlTEjveY3LvhSGbV','IfcBuildingElementProxyType','IfcBuildingElementProxy','URMC Garage Add 2nd-5th Fl','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('0c2stYNlTEjveY3LvhSHQc','IfcBuildingElementProxyType','IfcBuildingElementProxy','URMC Exist Garage A15-G18 2nd Floor','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('0dsd_OYw56yfHWbXgZDpC9','IfcWallType','IfcWallStandardCase','Basic Wall:(existing) Exterior - Below Grade Conc 14"','NOTDEFINED','Basic Wall:(existing) Exterior - Below Grade Conc 14"','ifc:IfcRelDefinesByType'),
('0dsd_OYw56yfHWbXgZDpES','IfcWallType','IfcWallStandardCase','Basic Wall:(existing)Exterior - Brick on Conc - 1''-6"','NOTDEFINED','Basic Wall:(existing)Exterior - Brick on Conc - 1''-6"','ifc:IfcRelDefinesByType'),
('0dsd_OYw56yfHWbXgZDpQ6','IfcWallType','IfcWallStandardCase','Basic Wall:(existing)Exterior - 10" Conc','NOTDEFINED','Basic Wall:(existing)Exterior - 10" Conc','ifc:IfcRelDefinesByType'),
('0fm7WLZUT8bAGZt82jGo5m','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0xlz8LznrCqOt$4uSObrJF','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0xlz8LznrCqOt$4uSObrYh','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0xlz8LznrCqOt$4uSObreC','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0xlz8LznrCqOt$4uSObrfe','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0xlz8LznrCqOt$4uSObrfh','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0xlz8LznrCqOt$4uSObriQ','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0xlz8LznrCqOt$4uSObrle','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('0xlz8LznrCqOt$4uSObrlg','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('126ik1xGz4KR32A0TYji3p','IfcDoorType','IfcDoor','6''-0" x 7''-0" Metal_5.75" x 4"','DOOR',NULL,'ifc:IfcRelDefinesByType'),
('126ik1xGz4KR32A0TYji8Z','IfcDoorType','IfcDoor','3''-0" x 7''-0" Metal_5.75" x 4"','DOOR',NULL,'ifc:IfcRelDefinesByType'),
('1RoKdzXwvAagEy6XYXqp3d','IfcColumnType','IfcColumn','HSS6x6x5/16','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('1RoKdzXwvAagEy6XYXqpIq','IfcColumnType','IfcColumn','HSS6x6x5/16','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('1ZGx3zCRTFnRapPYSDvT9x','IfcWallType','IfcWallStandardCase','Basic Wall:Interior - (C6) 6" cmu_rated 2','NOTDEFINED','Basic Wall:Interior - (C6) 6" cmu_rated 2','ifc:IfcRelDefinesByType'),
('1ZGx3zCRTFnRapPYSDvTAU','IfcWallType','IfcWallStandardCase','Basic Wall:Interior - (S4) 2 hour rated shaft wall','NOTDEFINED','Basic Wall:Interior - (S4) 2 hour rated shaft wall','ifc:IfcRelDefinesByType'),
('1itcVTZhD87QA6myWiLwQL','IfcDoorType','IfcDoor','8'' x 10''-0"','DOOR',NULL,'ifc:IfcRelDefinesByType'),
('1jYfqWoUHBxflqKIwxaJlX','IfcDoorType','IfcDoor','6''-0" x 7''-0" Metal_5.75" x 4"','DOOR',NULL,'ifc:IfcRelDefinesByType'),
('23emDL63j2f9OJXcxHmSV$','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('23emDL63j2f9OJXcxHmSV6','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('23emDL63j2f9OJXcxHmSV7','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('23emDL63j2f9OJXcxHmSV_','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('23emDL63j2f9OJXdZHmSSu','IfcDoorType','IfcDoor','Default','DOOR',NULL,'ifc:IfcRelDefinesByType'),
('24aVZ6VCb0QvK_AvSvhx7P','IfcWallType','IfcWallStandardCase','Basic Wall:(existing)Exterior - 12" Conc','NOTDEFINED','Basic Wall:(existing)Exterior - 12" Conc','ifc:IfcRelDefinesByType'),
('24aVZ6VCb0QvK_AvSvhxB6','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('24aVZ6VCb0QvK_AvSvhxBB','IfcWallType','IfcWallStandardCase','Basic Wall:(existing)Exterior - 6" Conc','NOTDEFINED','Basic Wall:(existing)Exterior - 6" Conc','ifc:IfcRelDefinesByType'),
('26iONxQpXE4gO5dzNVBR13','IfcWindowType','IfcWindow','6''4" x 6''0"','WINDOW',NULL,'ifc:IfcRelDefinesByType'),
('26iONxQpXE4gO5dzNVBR1s','IfcWindowType','IfcWindow','5''0" x 6''0"','WINDOW',NULL,'ifc:IfcRelDefinesByType'),
('26iONxQpXE4gO5dzNVBRT6','IfcWindowType','IfcWindow','5''0" x 8''0"','WINDOW',NULL,'ifc:IfcRelDefinesByType'),
('29OfwKliP91gPP679OM9LN','IfcBuildingElementProxyType','IfcBuildingElementProxy','URMC Exist Garage A1-G4 1st Floor','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('2I01v$KOH1lgXzSHeyL49p','IfcBuildingElementProxyType','IfcBuildingElementProxy','URMC Garage gr fl ramp1','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('2KtnTJckH2uQtkGHIdQn3T','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('2KtnTJckH2uQtkIHIdQn1c','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2KtnTJckH2uQtkIHIdQn6$','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2KtnTJckH2uQtkIHIdQn7H','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2KtnTJckH2uQtkIHIdQnDq','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2MCmkCl6P91vux$UwA8fVy','IfcWallType','IfcWall,IfcWallStandardCase','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"','NOTDEFINED','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"','ifc:IfcRelDefinesByType'),
('2MX5pw5Yb66BOPDNXD5JhW','IfcWallType','IfcWallStandardCase','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','NOTDEFINED','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','ifc:IfcRelDefinesByType'),
('2Wfsm7KO5CbA5Y7ZjTayhW','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2Wfsm7KO5CbA5Y7ZjTayhY','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2Wfsm7KO5CbA5Y7ZjTayhZ','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2Wfsm7KO5CbA5Y7ZjTayhe','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2Wfsm7KO5CbA5Y7ZjTayhf','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2Wfsm7KO5CbA5Y7ZjTayhi','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2Wfsm7KO5CbA5Y7ZjTayhj','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2Wfsm7KO5CbA5Y7ZjTayhk','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2Wfsm7KO5CbA5Y7ZjTayhl','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('2_olzGh_jEMxTcpcwx1esq','IfcBuildingElementProxyType','IfcBuildingElementProxy','URMC Garage Add 1st Fl','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('2d9m5g6dHDfhPiz88fcivj','IfcWallType','IfcWallStandardCase','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','NOTDEFINED','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','ifc:IfcRelDefinesByType'),
('2dn9ZhgBD3CfP1BMZmqghS','IfcColumnType','IfcColumn','HSS8X8X1/4','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('2fCAOesLT02fVB2BtVsHmA','IfcBuildingElementProxyType','IfcBuildingElementProxy','Convault Oil Tank','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('2usksQzSfFAfxJiEh_vH5N','IfcWindowType','IfcWindow','6''4" x 8''0"','WINDOW',NULL,'ifc:IfcRelDefinesByType'),
('32ZkdKgQz3MRiyXsq132G8','IfcWallType','IfcWallStandardCase','Basic Wall:Exterior - Below Grade Conc 15"','NOTDEFINED','Basic Wall:Exterior - Below Grade Conc 15"','ifc:IfcRelDefinesByType'),
('3BWObGKon43gv03_4OhP$O','IfcBuildingElementProxyType','IfcBuildingElementProxy','URMC Exist Garage D4-G15 1st Floor','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('3BWObGKon43gv03_4OhPFC','IfcBuildingElementProxyType','IfcBuildingElementProxy','URMC Exist Garage A15-G18 1st Floor','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('3BxJn7nYD5iOQ297TQHWHS','IfcBuildingElementProxyType','IfcBuildingElementProxy','URMC Exist Garage A4-D14 1st Floor','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('3OW$tKlfTEKO1v0QAmwJuy','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3RGmvXyfjEIQdS515Ogg$V','IfcWallType','IfcWallStandardCase','Basic Wall:Exterior - Conc 8"','NOTDEFINED','Basic Wall:Exterior - Conc 8"','ifc:IfcRelDefinesByType'),
('3U0EBpZK51MhXWvYfuEtub','IfcWallType','IfcWallStandardCase','Basic Wall:Exterior - Conc 6"','NOTDEFINED','Basic Wall:Exterior - Conc 6"','ifc:IfcRelDefinesByType'),
('3_sQtowzb68ejXGl_zSN8V','IfcBuildingElementProxyType','IfcBuildingElementProxy','URMC Garage Add Gr Fl','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType'),
('3gdCE0ewrC$vOCpQlhz3wV','IfcWallType','IfcWallStandardCase','Basic Wall:Interior - (C12) 12" cmu','NOTDEFINED','Basic Wall:Interior - (C12) 12" cmu','ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr3J','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr41','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr4R','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr4d','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr4p','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr4v','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr50','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr5j','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr62','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr6E','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr6W','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr6k','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr6q','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr78','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr7M','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr7S','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr8g','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr8s','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr8y','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr9N','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJr9j','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJrA$','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJrA9','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJrAh','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJrAn','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJrB5','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJrBP','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJrBp','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJrCd','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJrCj','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJrCp','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3ltWc9XO98DfOXk0yjJrCv','IfcColumnType','IfcColumn','24 x 24','COLUMN',NULL,'ifc:IfcRelDefinesByType'),
('3yTjO8CpH8GR5SljxLVDwC','IfcWallType','IfcWallStandardCase','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"','NOTDEFINED','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"','ifc:IfcRelDefinesByType'),
('3yftiXRYjCxvPDDKeWxrHE','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType');
INSERT OR IGNORE INTO element_type_def (type_guid,type_class,occurrence_class,name,predefined_type,layer_set_name,source) VALUES
('3yftiXRYjCxvPDDKeWxrJv','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3yftiXRYjCxvPDDKeWxrVS','IfcPlateType','IfcPlate','1" Insulated Clear Glass','CURTAIN_PANEL',NULL,'ifc:IfcRelDefinesByType'),
('3zkwdVVdP5_9Yz3tSb76QQ','IfcCurtainWallType','IfcCurtainWall','Curtain Wall:(Existing) Curtainwall - Blank','NOTDEFINED',NULL,'ifc:IfcRelDefinesByType');
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('00cNY$xMn89wHvBBmX_GNZ','URMC Exist Garage A15-G18 1st Floor','type','3BWObGKon43gv03_4OhPFC',NULL),
('02SL2epbfEZOFdBXkJ$O$4','24 x 24','type','02SL2epbfEZOFd9XkJ$O$4',NULL),
('02SL2epbfEZOFdBXkJ$O$A','24 x 24','type','02SL2epbfEZOFd9XkJ$O$A',NULL),
('02SL2epbfEZOFdBXkJ$O$G','24 x 24','type','02SL2epbfEZOFd9XkJ$O$G',NULL),
('02SL2epbfEZOFdBXkJ$O$c','24 x 24','type','02SL2epbfEZOFd9XkJ$O$c',NULL),
('02SL2epbfEZOFdBXkJ$O7o','24 x 24','type','02SL2epbfEZOFdBXkJ$OXc',NULL),
('02SL2epbfEZOFdBXkJ$OWM','24 x 24','type','02SL2epbfEZOFd9XkJ$OWM',NULL),
('02SL2epbfEZOFdBXkJ$OWS','24 x 24','type','02SL2epbfEZOFd9XkJ$OWS',NULL),
('02SL2epbfEZOFdBXkJ$OWY','24 x 24','type','02SL2epbfEZOFd9XkJ$OWY',NULL),
('02SL2epbfEZOFdBXkJ$OW_','24 x 24','type','02SL2epbfEZOFd9XkJ$OW_',NULL),
('02SL2epbfEZOFdBXkJ$OWe','24 x 24','type','02SL2epbfEZOFd9XkJ$OWe',NULL),
('02SL2epbfEZOFdBXkJ$OXp','24 x 24','type','02SL2epbfEZOFd9XkJ$OXp',NULL),
('04uQc2u1v1buj6PIDpRgIr','13 x 13','type','04uQc2u1v1buj6RIDpRgIr',NULL),
('04uQc2u1v1buj6PIDpRgM8','13 x 13','type','04uQc2u1v1buj6RIDpRgM8',NULL),
('04uQc2u1v1buj6PIDpRgMS',NULL,'layer_set',NULL,'Floor:Concrete Slab - 5"'),
('04uQc2u1v1buj6PIDpRhRi','Basic Wall:(existing) Exterior - Below Grade Conc 14"','type','0dsd_OYw56yfHWbXgZDpC9','Basic Wall:(existing) Exterior - Below Grade Conc 14"'),
('07mYertzT4C8FH2ct4_ett','Basic Wall:(existing) Exterior - Below Grade Conc 14"','type','0dsd_OYw56yfHWbXgZDpC9','Basic Wall:(existing) Exterior - Below Grade Conc 14"'),
('07mYertzT4C8FH2ct4_f4Q','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('07mYertzT4C8FH2ct4_f66','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('0GjpF04mX1K8P$TdM8fU2_','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"','type','0GjpF04mX1K8P$TdM8fU5p','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"'),
('0GjpF04mX1K8P$TdM8fU6s','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"','type','0GjpF04mX1K8P$TdM8fU5p','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"'),
('0GjpF04mX1K8P$TdM8fU7l','Basic Wall:Exterior - Below Grade Conc 15"','type','32ZkdKgQz3MRiyXsq132G8','Basic Wall:Exterior - Below Grade Conc 15"'),
('0GjpF04mX1K8P$TdM8fUQ7','24 x 24','type','0GjpF04mX1K8P$VdM8fUQ7',NULL),
('0GjpF04mX1K8P$TdM8fUQF','16 x 24','type','0GjpF04mX1K8P$VdM8fUQF',NULL),
('0GjpF04mX1K8P$TdM8fUQj','24 x 24','type','0GjpF04mX1K8P$VdM8fUQj',NULL),
('0GjpF04mX1K8P$TdM8fUQn','24 x 24','type','0GjpF04mX1K8P$VdM8fUQn',NULL),
('0GjpF04mX1K8P$TdM8fUQx','24 x 24','type','0GjpF04mX1K8P$VdM8fUQx',NULL),
('0GjpF04mX1K8P$TdM8fUS7','24 x 24','type','0GjpF04mX1K8P$VdM8fUS7',NULL),
('0GjpF04mX1K8P$TdM8fUSB','16 x 24','type','0GjpF04mX1K8P$VdM8fUSB',NULL),
('0GjpF04mX1K8P$TdM8fUST','24 x 24','type','0GjpF04mX1K8P$VdM8fUST',NULL),
('0GjpF04mX1K8P$TdM8fUSz','24 x 24','type','0GjpF04mX1K8P$VdM8fUSz',NULL),
('0GjpF04mX1K8P$TdM8fUTD','24 x 24','type','0GjpF04mX1K8P$VdM8fUTD',NULL),
('0GjpF04mX1K8P$TdM8fUTN','24 x 24','type','0GjpF04mX1K8P$VdM8fUTN',NULL),
('0GjpF04mX1K8P$TdM8fUTV','24 x 24','type','0GjpF04mX1K8P$VdM8fUTV',NULL),
('0GjpF04mX1K8P$TdM8fUTX','24 x 24','type','0GjpF04mX1K8P$VdM8fUTX',NULL),
('0GjpF04mX1K8P$TdM8fUTh','24 x 24','type','0GjpF04mX1K8P$VdM8fUTh',NULL),
('0GjpF04mX1K8P$TdM8fUTt','24 x 24','type','0GjpF04mX1K8P$VdM8fUTt',NULL),
('0GjpF04mX1K8P$TdM8fUTv','24 x 24','type','0GjpF04mX1K8P$VdM8fUTv',NULL),
('0GjpF04mX1K8P$TdM8fUUD','24 x 24','type','0GjpF04mX1K8P$VdM8fUUD',NULL),
('0GjpF04mX1K8P$TdM8fUUH','24 x 24','type','0GjpF04mX1K8P$VdM8fUUH',NULL),
('0GjpF04mX1K8P$TdM8fUUR','24 x 24','type','0GjpF04mX1K8P$VdM8fUUR',NULL),
('0GjpF04mX1K8P$TdM8fUUj','24 x 24','type','0GjpF04mX1K8P$VdM8fUUj',NULL),
('0GjpF04mX1K8P$TdM8fUUt','24 x 24','type','0GjpF04mX1K8P$VdM8fUUt',NULL),
('0GjpF04mX1K8P$TdM8fUUv','24 x 24','type','0GjpF04mX1K8P$VdM8fUUv',NULL),
('0GjpF04mX1K8P$TdM8fUV7','24 x 24','type','0GjpF04mX1K8P$VdM8fUV7',NULL),
('0GjpF04mX1K8P$TdM8fUV9','24 x 24','type','0GjpF04mX1K8P$VdM8fUV9',NULL),
('0GjpF04mX1K8P$TdM8fUVJ','24 x 24','type','0GjpF04mX1K8P$VdM8fUVJ',NULL),
('0GjpF04mX1K8P$TdM8fUVb','24 x 24','type','0GjpF04mX1K8P$VdM8fUVb',NULL),
('0GjpF04mX1K8P$TdM8fUVl','24 x 24','type','0GjpF04mX1K8P$VdM8fUVl',NULL),
('0GjpF04mX1K8P$TdM8fUVp','24 x 24','type','0GjpF04mX1K8P$VdM8fUVp',NULL),
('0GjpF04mX1K8P$TdM8fUWT','18 x 30','type','0GjpF04mX1K8P$VdM8fUWT',NULL),
('0GjpF04mX1K8P$TdM8fUWl','24 x 24','type','0GjpF04mX1K8P$VdM8fUWl',NULL),
('0GjpF04mX1K8P$TdM8fUX5','24 x 24','type','0GjpF04mX1K8P$VdM8fUX5',NULL),
('0GjpF04mX1K8P$TdM8fUXF','24 x 24','type','0GjpF04mX1K8P$VdM8fUXF',NULL),
('0GjpF04mX1K8P$TdM8fUXJ','24 x 24','type','0GjpF04mX1K8P$VdM8fUXJ',NULL),
('0GjpF04mX1K8P$TdM8fUXn','24 x 24','type','0GjpF04mX1K8P$VdM8fUXn',NULL),
('0GjpF04mX1K8P$TdM8fUY5','24 x 24','type','0GjpF04mX1K8P$VdM8fUY5',NULL),
('0GjpF04mX1K8P$TdM8fUYF','24 x 24','type','0GjpF04mX1K8P$VdM8fUYF',NULL),
('0GjpF04mX1K8P$TdM8fUYJ','24 x 24','type','0GjpF04mX1K8P$VdM8fUYJ',NULL),
('0GjpF04mX1K8P$TdM8fUYb','24 x 24','type','0GjpF04mX1K8P$VdM8fUYb',NULL),
('0GjpF04mX1K8P$TdM8fUYl','24 x 24','type','0GjpF04mX1K8P$VdM8fUYl',NULL),
('0GjpF04mX1K8P$TdM8fUYp','24 x 24','type','0GjpF04mX1K8P$VdM8fUYp',NULL),
('0GjpF04mX1K8P$TdM8fUZ$','24 x 24','type','0GjpF04mX1K8P$VdM8fUZ$',NULL),
('0GjpF04mX1K8P$TdM8fUZ1','24 x 24','type','0GjpF04mX1K8P$VdM8fUZ1',NULL),
('0GjpF04mX1K8P$TdM8fUZB','24 x 24','type','0GjpF04mX1K8P$VdM8fUZB',NULL),
('0GjpF04mX1K8P$TdM8fUZJ','24 x 24','type','0GjpF04mX1K8P$VdM8fUZJ',NULL),
('0GjpF04mX1K8P$TdM8fUZd','24 x 24','type','0GjpF04mX1K8P$VdM8fUZd',NULL),
('0GjpF04mX1K8P$TdM8fUZf','24 x 24','type','0GjpF04mX1K8P$VdM8fUZf',NULL),
('0GjpF04mX1K8P$TdM8fUa7','24 x 24','type','0GjpF04mX1K8P$VdM8fUa7',NULL),
('0GjpF04mX1K8P$TdM8fUa9','24 x 24','type','0GjpF04mX1K8P$VdM8fUa9',NULL),
('0GjpF04mX1K8P$TdM8fUaT','24 x 24','type','0GjpF04mX1K8P$VdM8fUaT',NULL),
('0GjpF04mX1K8P$TdM8fUaX','24 x 24','type','0GjpF04mX1K8P$VdM8fUaX',NULL),
('0GjpF04mX1K8P$TdM8fUah','24 x 24','type','0GjpF04mX1K8P$VdM8fUah',NULL),
('0GjpF04mX1K8P$TdM8fUaz','24 x 24','type','0GjpF04mX1K8P$VdM8fUaz',NULL),
('0GjpF04mX1K8P$TdM8fUb5','24 x 24','type','0GjpF04mX1K8P$VdM8fUb5',NULL),
('0GjpF04mX1K8P$TdM8fUbF','24 x 24','type','0GjpF04mX1K8P$VdM8fUbF',NULL),
('0GjpF04mX1K8P$TdM8fUbH','24 x 24','type','0GjpF04mX1K8P$VdM8fUbH',NULL),
('0GjpF04mX1K8P$TdM8fUbZ','24 x 24','type','0GjpF04mX1K8P$VdM8fUbZ',NULL),
('0GjpF04mX1K8P$TdM8fUbh','24 x 24','type','0GjpF04mX1K8P$VdM8fUbh',NULL),
('0GjpF04mX1K8P$TdM8fUc5','24 x 24','type','0GjpF04mX1K8P$VdM8fUc5',NULL),
('0GjpF04mX1K8P$TdM8fUcJ','24 x 24','type','0GjpF04mX1K8P$VdM8fUcJ',NULL),
('0GjpF04mX1K8P$TdM8fUca','18 x 24','type','0GjpF04mX1K8P$VdM8fUca',NULL),
('0GjpF04mX1K8P$TdM8fUd1','24 x 24','type','0GjpF04mX1K8P$VdM8fUd1',NULL),
('0GjpF04mX1K8P$TdM8fUdB','24 x 24','type','0GjpF04mX1K8P$VdM8fUdB',NULL),
('0GjpF04mX1K8P$TdM8fUdT','24 x 24','type','0GjpF04mX1K8P$VdM8fUdT',NULL),
('0GjpF04mX1K8P$TdM8fUdd','24 x 24','type','0GjpF04mX1K8P$VdM8fUdd',NULL),
('0GjpF04mX1K8P$TdM8fUdf','24 x 24','type','0GjpF04mX1K8P$VdM8fUdf',NULL),
('0GjpF04mX1K8P$TdM8fUdz','24 x 24','type','0GjpF04mX1K8P$VdM8fUdz',NULL),
('0GjpF04mX1K8P$TdM8fUe2','24 x 24','type','0GjpF04mX1K8P$VdM8fUe2',NULL),
('0GjpF04mX1K8P$TdM8fUeK','24 x 24','type','0GjpF04mX1K8P$VdM8fUeK',NULL),
('0GjpF04mX1K8P$TdM8fUeO','24 x 24','type','0GjpF04mX1K8P$VdM8fUeO',NULL),
('0GjpF04mX1K8P$TdM8fUeW','24 x 24','type','0GjpF04mX1K8P$VdM8fUeW',NULL),
('0GjpF04mX1K8P$TdM8fUe_','24 x 24','type','0GjpF04mX1K8P$VdM8fUe_',NULL),
('0GjpF04mX1K8P$TdM8fUeq','24 x 24','type','0GjpF04mX1K8P$VdM8fUeq',NULL),
('0GjpF04mX1K8P$TdM8fUfY','24 x 24','type','0GjpF04mX1K8P$VdM8fUfY',NULL),
('0GjpF04mX1K8P$TdM8fUfu','24 x 24','type','0GjpF04mX1K8P$VdM8fUfu',NULL),
('0GjpF04mX1K8P$TdM8fUgO','24 x 32','type','0GjpF04mX1K8P$VdM8fUgO',NULL),
('0GjpF04mX1K8P$TdM8fUgX','20 x 32','type','0GjpF04mX1K8P$VdM8fUgX',NULL),
('0GjpF04mX1K8P$TdM8fUh0','24 x 24','type','0GjpF04mX1K8P$VdM8fUh0',NULL),
('0GjpF04mX1K8P$TdM8fUhK','24 x 24','type','0GjpF04mX1K8P$VdM8fUhK',NULL),
('0GjpF04mX1K8P$TdM8fUhU','24 x 24','type','0GjpF04mX1K8P$VdM8fUhU',NULL),
('0GjpF04mX1K8P$TdM8fUhW','24 x 24','type','0GjpF04mX1K8P$VdM8fUhW',NULL),
('0GjpF04mX1K8P$TdM8fUhq','24 x 24','type','0GjpF04mX1K8P$VdM8fUhq',NULL),
('0GjpF04mX1K8P$TdM8fUhu','24 x 24','type','0GjpF04mX1K8P$VdM8fUhu',NULL),
('0MyI6$vKbDogRAQsMIcn64','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcn65','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcn6G','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcn6J','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcn6T','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcn6U','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcn6V','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcn6_','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcn6v','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcn7Y','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcnBC','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcnG0','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0MyI6$vKbDogRAQsMIcnG9','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0MyI6$vKbDogRAQsMIcnGM','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0MyI6$vKbDogRAQsMIcnGV','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0MyI6$vKbDogRAQsMIcnGx','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0MyI6$vKbDogRAQsMIcnHa','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0MyI6$vKbDogRAQsMIcnHj','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0MyI6$vKbDogRAQsMIcnHw','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0MyI6$vKbDogRAQsMIcnuS','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0MyI6$vKbDogRAQsMIcnyQ','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0S4PF4qtvBYh05xWj3r$u3','HSS8X8X1/4','type','2dn9ZhgBD3CfP1BMZmqghS',NULL),
('0S4PF4qtvBYh05xWj3r$uS','HSS8X8X1/4','type','2dn9ZhgBD3CfP1BMZmqghS',NULL),
('0VAEOgyk90AxIrZld_L4_r','URMC Exist Garage A15-D18','type','0VAEOgyk90AxIrZld_L4_3',NULL),
('0VAEOgyk90AxIrZld_LBJb','URMC Exist Garage D2-G18','type','0VAEOgyk90AxIrZld_LBJp',NULL),
('0VAEOgyk90AxIrZld_LBM0',NULL,'layer_set',NULL,'Floor:Concrete Slab - 6"'),
('0aPtsksVbFYutWgumtfTam','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('0aPtsksVbFYutWgumtfTat','Basic Wall:Exterior - Below Grade Conc 12"','type','01MF2PgeLCTOrTv39_q9JD','Basic Wall:Exterior - Below Grade Conc 12"'),
('0c2stYNlTEjveY3LvhSGYX','URMC Garage Add 2nd-5th Fl','type','0c2stYNlTEjveY3LvhSGbV',NULL),
('0c2stYNlTEjveY3LvhSHK2','URMC Exist Garage D4-G15 1st Floor','type','3BWObGKon43gv03_4OhP$O',NULL),
('0c2stYNlTEjveY3LvhSHKA','URMC Exist Garage D4-G15 1st Floor','type','3BWObGKon43gv03_4OhP$O',NULL),
('0c2stYNlTEjveY3LvhSHKI','URMC Exist Garage D4-G15 1st Floor','type','3BWObGKon43gv03_4OhP$O',NULL),
('0c2stYNlTEjveY3LvhSHKw','URMC Exist Garage D4-G15 1st Floor','type','3BWObGKon43gv03_4OhP$O',NULL),
('0c2stYNlTEjveY3LvhSHMB','URMC Exist Garage A15-G18 2nd Floor','type','0c2stYNlTEjveY3LvhSHQc',NULL),
('0c2stYNlTEjveY3LvhSHMJ','URMC Exist Garage A15-G18 2nd Floor','type','0c2stYNlTEjveY3LvhSHQc',NULL),
('0c2stYNlTEjveY3LvhSHMR','URMC Exist Garage A15-G18 2nd Floor','type','0c2stYNlTEjveY3LvhSHQc',NULL),
('0c2stYNlTEjveY3LvhSHN_','URMC Exist Garage A4-D14 1st Floor','type','3BxJn7nYD5iOQ297TQHWHS',NULL),
('0c2stYNlTEjveY3LvhSHQz','URMC Exist Garage A15-G18 2nd Floor','type','0c2stYNlTEjveY3LvhSHQc',NULL),
('0dsd_OYw56yfHWbXgZDpQq','Basic Wall:(existing)Exterior - 10" Conc','type','0dsd_OYw56yfHWbXgZDpQ6','Basic Wall:(existing)Exterior - 10" Conc'),
('0fm7WLZUT8bAGZt82jGnqn','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGns8','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGnvj','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGnvk','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGnvp','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGnvq','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGnvu','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGnvv','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGnw7','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGnwI','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGnwJ','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGnwO','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('0fm7WLZUT8bAGZt82jGo4o','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0fm7WLZUT8bAGZt82jGoCG','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0fm7WLZUT8bAGZt82jGoCo','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0fm7WLZUT8bAGZt82jGoFF','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('0r3swWNLX8wOqJtIxuchx0','URMC Exist Garage A1-G4 1st Floor','type','29OfwKliP91gPP679OM9LN',NULL),
('0xlz8LznrCqOt$4uSObrKv','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrPW','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrQ3','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrQa','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrQz','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrSX','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrSd','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfe',NULL),
('0xlz8LznrCqOt$4uSObrSg','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrSi','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrSl','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrSm','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrSr','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrTM','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObreC',NULL),
('0xlz8LznrCqOt$4uSObrU8','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObrUB','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObrUD','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObrUH','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObrUM','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObrUS','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObrXZ','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObrXf','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObrXk','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObrXo','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObrXq','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObrXt','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObraP','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('0xlz8LznrCqOt$4uSObraQ','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfh',NULL),
('1$wvjrhQLCMwTVnMWfzL1s','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrYh',NULL),
('1$wvjrhQLCMwTVnMWfzL1t','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('1$wvjrhQLCMwTVnMWfzLBj','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1$wvjrhQLCMwTVnMWfzLEO','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrfe',NULL),
('1$wvjrhQLCMwTVnMWfzLEP','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('1$wvjrhQLCMwTVnMWfzLEe','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('1$wvjrhQLCMwTVnMWfzLEl','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrJF',NULL),
('1$wvjrhQLCMwTVnMWfzLNt','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1$wvjrhQLCMwTVnMWfzLyE','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('126ik1xGz4KR32A15Yji0m','6''-0" x 7''-0" Metal_5.75" x 4"','type','1jYfqWoUHBxflqKIwxaJlX',NULL),
('126ik1xGz4KR32A15Yji2B','6''-0" x 7''-0" Metal_5.75" x 4"','type','126ik1xGz4KR32A0TYji3p',NULL),
('126ik1xGz4KR32A15Yji2j','Convault Oil Tank','type','2fCAOesLT02fVB2BtVsHmA',NULL),
('126ik1xGz4KR32A15Yji3M','6''-0" x 7''-0" Metal_5.75" x 4"','type','126ik1xGz4KR32A0TYji3p',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('126ik1xGz4KR32A15Yji4D','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('126ik1xGz4KR32A15Yji5Y','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('126ik1xGz4KR32A15Yji5Z','3''-0" x 7''-0" Metal_5.75" x 4"','type','126ik1xGz4KR32A0TYji8Z',NULL),
('126ik1xGz4KR32A15Yji6u','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('126ik1xGz4KR32A15Yji8t','3''-0" x 7''-0" Metal_5.75" x 4"','type','126ik1xGz4KR32A0TYji8Z',NULL),
('126ik1xGz4KR32A15YjiA0','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('126ik1xGz4KR32A15YjiAW','Convault Oil Tank','type','2fCAOesLT02fVB2BtVsHmA',NULL),
('126ik1xGz4KR32A15YjiB4','3''-0" x 7''-0" Metal_5.75" x 4"','type','126ik1xGz4KR32A0TYji8Z',NULL),
('126ik1xGz4KR32A15YjiCv','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('126ik1xGz4KR32A15YjiDz','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('126ik1xGz4KR32A15Yjin5','Convault Oil Tank','type','2fCAOesLT02fVB2BtVsHmA',NULL),
('126ik1xGz4KR32A15Yjink','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('126ik1xGz4KR32A15Yjioq','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('126ik1xGz4KR32A15YjipH','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('14WI8ioFH7xvjrC4ORy_GY','Basic Wall:(existing)Exterior - 10" Conc','type','0dsd_OYw56yfHWbXgZDpQ6','Basic Wall:(existing)Exterior - 10" Conc'),
('14WI8ioFH7xvjrC4ORy_Jl','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('14WI8ioFH7xvjrC4ORy_OG','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('14sMF14dr14w_VQyZpkjAE','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('16RhqsoMP2xBL2UVxVRbWu','Basic Wall:Exterior - Conc 6"','type','3U0EBpZK51MhXWvYfuEtub','Basic Wall:Exterior - Conc 6"'),
('16RhqsoMP2xBL2UVxVRbYq','Basic Wall:Exterior - Conc 6"','type','3U0EBpZK51MhXWvYfuEtub','Basic Wall:Exterior - Conc 6"'),
('16RhqsoMP2xBL2UVxVRbZ8','Basic Wall:Exterior - Conc 6"','type','3U0EBpZK51MhXWvYfuEtub','Basic Wall:Exterior - Conc 6"'),
('16RhqsoMP2xBL2UVxVRbzT','Basic Wall:Exterior - Conc 6"','type','3U0EBpZK51MhXWvYfuEtub','Basic Wall:Exterior - Conc 6"'),
('1AJgQUOoHAkh4NGEDBOPjm','HSS8X8X1/4','type','2dn9ZhgBD3CfP1BMZmqghS',NULL),
('1AJgQUOoHAkh4NGEDBOPkq','HSS8X8X1/4','type','2dn9ZhgBD3CfP1BMZmqghS',NULL),
('1AxsFoASr1hRhC1ZNGcoqz','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1AxsFoASr1hRhC1ZNGcov2','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1AxsFoASr1hRhC1ZNGcow9','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1AxsFoASr1hRhC1ZNGcowc','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1AxsFoASr1hRhC1ZNGcox3','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1AxsFoASr1hRhC1ZNGcoxi','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1JssXvcJv8suiDn2q3CGsF',NULL,'layer_set',NULL,'Floor:Concrete Slab - 6"'),
('1JssXvcJv8suiDn2q3CGwl',NULL,'layer_set',NULL,'Floor:Concrete Slab - 6"'),
('1KXeovtbP51O93sXQM641w','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1KXeovtbP51O93sXQM64O_','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1KXeovtbP51O93sXQM64QA','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1KXeovtbP51O93sXQM64TZ','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"','type','2MCmkCl6P91vux$UwA8fVy','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"'),
('1Kfz5jpBHCXB9eeruXqHH1','URMC Exist Garage A15-G18 2nd Floor','type','0c2stYNlTEjveY3LvhSHQc',NULL),
('1Kfz5jpBHCXB9eeruXqHHX','URMC Exist Garage A1-G4 1st Floor','type','29OfwKliP91gPP679OM9LN',NULL),
('1Kfz5jpBHCXB9eeruXqHID','URMC Garage Add 2nd-5th Fl','type','0c2stYNlTEjveY3LvhSGbV',NULL),
('1Kfz5jpBHCXB9eeruXqHIb','URMC Garage Add 2nd-5th Fl','type','0c2stYNlTEjveY3LvhSGbV',NULL),
('1Kfz5jpBHCXB9eeruXqHIr','URMC Garage Add 2nd-5th Fl','type','0c2stYNlTEjveY3LvhSGbV',NULL),
('1Kfz5jpBHCXB9eeruXqHIz','URMC Garage Add 2nd-5th Fl','type','0c2stYNlTEjveY3LvhSGbV',NULL),
('1NUukxM79AmRQf$t4lgCIN','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1NUukxM79AmRQf$t4lgCiK','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1NUukxM79AmRQf$t4lgCkM','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1RoKdzXwvAagEy6XYXqpK6',NULL,'layer_set',NULL,'Floor:1.5" Metal Deck'),
('1UZXStJtPB4ufcKDZIRIEV','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1UZXStJtPB4ufcKDZIRIHZ','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1UZXStJtPB4ufcKDZIRIHq','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1UZXStJtPB4ufcKDZIRIIQ','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1UZXStJtPB4ufcKDZIRIMF','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('1ZGx3zCRTFnRapPYSDvT1k','Basic Wall:Interior - (S4) 2 hour rated shaft wall','type','1ZGx3zCRTFnRapPYSDvTAU','Basic Wall:Interior - (S4) 2 hour rated shaft wall'),
('1ZGx3zCRTFnRapPYSDvT4q','Basic Wall:Interior - (S4) 2 hour rated shaft wall','type','1ZGx3zCRTFnRapPYSDvTAU','Basic Wall:Interior - (S4) 2 hour rated shaft wall'),
('1ZGx3zCRTFnRapPYSDvTMk',NULL,'layer_set',NULL,'Compound Ceiling:Rated Shaft'),
('1_hq9odorC386PlOruNO43','Basic Wall:(existing) Exterior - Below Grade Conc 14"','type','0dsd_OYw56yfHWbXgZDpC9','Basic Wall:(existing) Exterior - Below Grade Conc 14"'),
('1_hq9odorC386PlOruNORV','Basic Wall:(existing) Exterior - Below Grade Conc 14"','type','0dsd_OYw56yfHWbXgZDpC9','Basic Wall:(existing) Exterior - Below Grade Conc 14"'),
('1_hq9odorC386PlOruNOVn','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('1gM9SWj7T5Hfjl9Pyw3ugR','URMC Exist Garage A4-D14 1st Floor','type','3BxJn7nYD5iOQ297TQHWHS',NULL),
('1itcVTZhD87QA6mzuiLwP6','8'' x 10''-0"','type','1itcVTZhD87QA6myWiLwQL',NULL),
('1itcVTZhD87QA6mzuiLwQc','8'' x 10''-0"','type','1itcVTZhD87QA6myWiLwQL',NULL),
('1itcVTZhD87QA6mzuiLz04','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('1itcVTZhD87QA6mzuiLz5h','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('1itcVTZhD87QA6mzuiLzD3','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('1itcVTZhD87QA6mzuiLzE9','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('1itcVTZhD87QA6mzuiLzFJ','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('1itcVTZhD87QA6mzuiLzYQ','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('1itcVTZhD87QA6mzuiLzYR','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrle',NULL),
('1itcVTZhD87QA6mzuiLzYe','1" Insulated Clear Glass','type','23emDL63j2f9OJXcxHmSV6',NULL),
('1itcVTZhD87QA6mzuiLzZN','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('1itcVTZhD87QA6mzuiLziA','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('1itcVTZhD87QA6mzuiLziB','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrle',NULL),
('1itcVTZhD87QA6mzuiLztX','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('1itcVTZhD87QA6mzuiLzyx','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('1itcVTZhD87QA6mzuiLzzE','Basic Wall:Interior - (C12) 12" cmu','type','3gdCE0ewrC$vOCpQlhz3wV','Basic Wall:Interior - (C12) 12" cmu'),
('1jjw93lYf4QP0IrrL41VE$','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('1jjw93lYf4QP0IrrL41VEl','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('1jjw93lYf4QP0IrrL41VF9','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('1jjw93lYf4QP0IrrL41VFV','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('1qOiKbwbn82gUcOev9ltT$','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTW','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTX','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTY','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTZ','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltT_','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTa','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTb','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTd','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTe','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTf','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTg','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTk','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTl','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTq','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTr','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTv','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTw','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTx','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1qOiKbwbn82gUcOev9ltTy','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwab4','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwabA','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwabo','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbG6','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbGE','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbGi','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbGj','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbGk','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbGl','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbH0','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbH2','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbH3','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbH5','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbH8','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbH9','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbHA','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbHB','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbHI','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbHK','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbHL','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbHN','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbHQ','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbHR','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbHS','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbHT','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbHg','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbIZ','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbIh','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJ8','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJ9','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJY','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJ_','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJa','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJb','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJc','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJf','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('1w9iTi82nBJxMiICwcwbJm','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJn','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJs','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJu','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJv','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJw','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJy','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbJz','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbNj','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbSC','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbSM','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('1w9iTi82nBJxMiICwcwbSf','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbSq','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbSy','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbT2','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbT3','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbT5','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbT6','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbT7','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbTI','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbTJ','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbTL','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbTM','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbTN','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbTP','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbTQ','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbTR','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbTT','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbUf','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('1w9iTi82nBJxMiICwcwbUw','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('1w9iTi82nBJxMiICwcwbUx','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('1w9iTi82nBJxMiICwcwbUz','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('1yBAEeuZD0MhjdQDl3CG15','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('1yBAEeuZD0MhjdQDl3CG2Q','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('1yBAEeuZD0MhjdQDl3CG7Y','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('24aVZ6VCb0QvK_AvSvhwu8','Basic Wall:(existing)Exterior - 12" Conc','type','24aVZ6VCb0QvK_AvSvhx7P','Basic Wall:(existing)Exterior - 12" Conc'),
('24aVZ6VCb0QvK_AvSvhwwJ','Basic Wall:(existing)Exterior - 12" Conc','type','24aVZ6VCb0QvK_AvSvhx7P','Basic Wall:(existing)Exterior - 12" Conc'),
('24aVZ6VCb0QvK_AvSvhwxb','Basic Wall:(existing)Exterior - 12" Conc','type','24aVZ6VCb0QvK_AvSvhx7P','Basic Wall:(existing)Exterior - 12" Conc'),
('24aVZ6VCb0QvK_AvSvhx1k',NULL,'layer_set',NULL,'Floor:Concrete Slab - 6"'),
('24aVZ6VCb0QvK_AvSvhx6X','Basic Wall:(existing)Exterior - 12" Conc','type','24aVZ6VCb0QvK_AvSvhx7P','Basic Wall:(existing)Exterior - 12" Conc'),
('24aVZ6VCb0QvK_AvSvhxAD','Basic Wall:(existing)Exterior - 6" Conc','type','24aVZ6VCb0QvK_AvSvhxBB','Basic Wall:(existing)Exterior - 6" Conc'),
('24aVZ6VCb0QvK_AvSvhxC_','Basic Wall:(existing)Exterior - 6" Conc','type','24aVZ6VCb0QvK_AvSvhxBB','Basic Wall:(existing)Exterior - 6" Conc'),
('24aVZ6VCb0QvK_AvSvhxDo','Basic Wall:(existing)Exterior - 6" Conc','type','24aVZ6VCb0QvK_AvSvhxBB','Basic Wall:(existing)Exterior - 6" Conc'),
('24aVZ6VCb0QvK_AvSvhxEC','Basic Wall:(existing)Exterior - 6" Conc','type','24aVZ6VCb0QvK_AvSvhxBB','Basic Wall:(existing)Exterior - 6" Conc'),
('25OXDCrTnAJh6TjZeOowvW','HSS6x6x5/16','type','1RoKdzXwvAagEy6XYXqp3d',NULL),
('25OXDCrTnAJh6TjZeOowvX','HSS6x6x5/16','type','1RoKdzXwvAagEy6XYXqp3d',NULL),
('26iONxQpXE4gO5dy3VBR04','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR05','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR07','6''4" x 6''0"','type','26iONxQpXE4gO5dzNVBR13',NULL),
('26iONxQpXE4gO5dy3VBR0O','6''4" x 6''0"','type','26iONxQpXE4gO5dzNVBR13',NULL),
('26iONxQpXE4gO5dy3VBR0P','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR0U','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR0V','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR30','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR32','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR33','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR3D','6''4" x 6''0"','type','26iONxQpXE4gO5dzNVBR13',NULL),
('26iONxQpXE4gO5dy3VBR3I','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR3S','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR3T','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR3V','6''4" x 6''0"','type','26iONxQpXE4gO5dzNVBR13',NULL),
('26iONxQpXE4gO5dy3VBR3e','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR3f','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR3h','6''4" x 6''0"','type','26iONxQpXE4gO5dzNVBR13',NULL),
('26iONxQpXE4gO5dy3VBR3k','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBR3w','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('26iONxQpXE4gO5dy3VBRQ8','5''0" x 8''0"','type','26iONxQpXE4gO5dzNVBRT6',NULL),
('26iONxQpXE4gO5dy3VBRUO','6''4" x 6''0"','type','26iONxQpXE4gO5dzNVBR13',NULL),
('26iONxQpXE4gO5dy3VBRUP','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBRUU','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBRUV','5''0" x 6''0"','type','26iONxQpXE4gO5dzNVBR1s',NULL),
('26iONxQpXE4gO5dy3VBRVP','5''0" x 8''0"','type','26iONxQpXE4gO5dzNVBRT6',NULL),
('26iONxQpXE4gO5dy3VBRVg','5''0" x 8''0"','type','26iONxQpXE4gO5dzNVBRT6',NULL),
('29OfwKliP91gPP679OM9Lb','URMC Exist Garage A1-G4 1st Floor','type','29OfwKliP91gPP679OM9LN',NULL),
('2CNfkue6DE3xj8XmuepbB$',NULL,'layer_set',NULL,'Floor:Concrete Slab - 5"'),
('2Dllb4ndP5l8WDm214kUGZ','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2Dllb4ndP5l8WDm214kUMo','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2Dllb4ndP5l8WDm214kU__','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2Dllb4ndP5l8WDm214kUvk','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2Dllb4ndP5l8WDm214kUyq','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2GUukCUpz648RSxxIYJUxU','Basic Wall:Exterior - Below Grade Conc 6"','type','05CVOfisj4HPPYAxkwhL1b','Basic Wall:Exterior - Below Grade Conc 6"'),
('2I01v$KOH1lgXzSHeyL48L','URMC Garage gr fl ramp1','type','2I01v$KOH1lgXzSHeyL49p',NULL),
('2KtnTJckH2uQtkIHIdQn1$','1" Insulated Clear Glass','type','2KtnTJckH2uQtkIHIdQn1c',NULL),
('2KtnTJckH2uQtkIHIdQn1y','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('2KtnTJckH2uQtkIHIdQn3T','24 x 24','type','2KtnTJckH2uQtkGHIdQn3T',NULL),
('2KtnTJckH2uQtkIHIdQn5X','1" Insulated Clear Glass','type','2KtnTJckH2uQtkIHIdQn7H',NULL),
('2KtnTJckH2uQtkIHIdQn5e','1" Insulated Clear Glass','type','2KtnTJckH2uQtkIHIdQnDq',NULL),
('2KtnTJckH2uQtkIHIdQn5f','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('2KtnTJckH2uQtkIHIdQn5i','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('2KtnTJckH2uQtkIHIdQn5k','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('2KtnTJckH2uQtkIHIdQn5l','1" Insulated Clear Glass','type','2KtnTJckH2uQtkIHIdQn6$',NULL),
('2KtnTJckH2uQtkIHIdQnCN','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2KtnTJckH2uQtkIHIdQnD8','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2MCmkCl6P91vux$UwA8eW2','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2MCmkCl6P91vux$UwA8eWP','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2MCmkCl6P91vux$UwA8fOn','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"','type','2MCmkCl6P91vux$UwA8fVy',NULL),
('2MCmkCl6P91vux$UwA8fQF','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"','type','2MCmkCl6P91vux$UwA8fVy','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"'),
('2MCmkCl6P91vux$UwA8fQt','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"','type','2MCmkCl6P91vux$UwA8fVy','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"'),
('2MCmkCl6P91vux$UwA8fSE','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"','type','2MCmkCl6P91vux$UwA8fVy','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"'),
('2MCmkCl6P91vux$UwA8fSF','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"','type','2MCmkCl6P91vux$UwA8fVy','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"'),
('2NcTruy1HDyxOtxU9dDXmr',NULL,'layer_set',NULL,'Floor:Concrete Slab - 8"'),
('2PNgOdQv1Ecwc5ZeQRn7Px','HSS6x6x5/16','type','1RoKdzXwvAagEy6XYXqpIq',NULL),
('2PNgOdQv1Ecwc5ZeQRn7Py','HSS6x6x5/16','type','1RoKdzXwvAagEy6XYXqpIq',NULL),
('2SOxYbRm1AY9DZAX9JQ4vY','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('2Wfsm7KO5CbA5Y7ZjTaZ0A','1" Insulated Clear Glass','type','2Wfsm7KO5CbA5Y7ZjTayhk',NULL),
('2Wfsm7KO5CbA5Y7ZjTaZ3H','1" Insulated Clear Glass','type','2Wfsm7KO5CbA5Y7ZjTayhf',NULL),
('2Wfsm7KO5CbA5Y7ZjTaZC$','1" Insulated Clear Glass','type','2Wfsm7KO5CbA5Y7ZjTayhe',NULL),
('2Wfsm7KO5CbA5Y7ZjTaZC_','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('2Wfsm7KO5CbA5Y7ZjTaZJI','1" Insulated Clear Glass','type','2Wfsm7KO5CbA5Y7ZjTayhj',NULL),
('2Wfsm7KO5CbA5Y7ZjTaZMX','1" Insulated Clear Glass','type','2Wfsm7KO5CbA5Y7ZjTayhY',NULL),
('2Wfsm7KO5CbA5Y7ZjTaZN3','1" Insulated Clear Glass','type','2Wfsm7KO5CbA5Y7ZjTayhZ',NULL),
('2Wfsm7KO5CbA5Y7ZjTaZNe','1" Insulated Clear Glass','type','2Wfsm7KO5CbA5Y7ZjTayhW',NULL),
('2Wfsm7KO5CbA5Y7ZjTaZVJ','1" Insulated Clear Glass','type','2Wfsm7KO5CbA5Y7ZjTayhl',NULL),
('2Wfsm7KO5CbA5Y7ZjTaZVc','1" Insulated Clear Glass','type','2Wfsm7KO5CbA5Y7ZjTayhi',NULL),
('2X3_hMJp96_B5FptHcd0fw','Basic Wall:Interior - (S4) 2 hour rated shaft wall','type','1ZGx3zCRTFnRapPYSDvTAU','Basic Wall:Interior - (S4) 2 hour rated shaft wall'),
('2_olzGh_jEMxTcpcwx1et6','URMC Garage Add 1st Fl','type','2_olzGh_jEMxTcpcwx1esq',NULL),
('2d9m5g6dHDfhPiz88fci2f','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('2d9m5g6dHDfhPiz88fci5O','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('2d9m5g6dHDfhPiz88fci7q','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('2d9m5g6dHDfhPiz88fciBw','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('2d9m5g6dHDfhPiz88fcivE','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('2d9m5g6dHDfhPiz88fciy5','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('2dSf0svjP7rhVlUcWVMVf$','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('2dSf0svjP7rhVlUcWVMVfy','1" Insulated Clear Glass','type','3yftiXRYjCxvPDDKeWxrHE',NULL),
('2dn9ZhgBD3CfP1BMZmqgWw','Basic Wall:(existing)Exterior - 12" Conc','type','24aVZ6VCb0QvK_AvSvhx7P','Basic Wall:(existing)Exterior - 12" Conc'),
('2dn9ZhgBD3CfP1BMZmqgYR','Basic Wall:(existing)Exterior - 12" Conc','type','24aVZ6VCb0QvK_AvSvhx7P','Basic Wall:(existing)Exterior - 12" Conc'),
('2dn9ZhgBD3CfP1BMZmqgZC','Basic Wall:(existing)Exterior - 12" Conc','type','24aVZ6VCb0QvK_AvSvhx7P','Basic Wall:(existing)Exterior - 12" Conc'),
('2dn9ZhgBD3CfP1BMZmqgZ_','Basic Wall:(existing)Exterior - 12" Conc','type','24aVZ6VCb0QvK_AvSvhx7P','Basic Wall:(existing)Exterior - 12" Conc'),
('2dn9ZhgBD3CfP1BMZmqgaT','HSS8X8X1/4','type','2dn9ZhgBD3CfP1BMZmqghS',NULL),
('2dn9ZhgBD3CfP1BMZmqgah','HSS8X8X1/4','type','2dn9ZhgBD3CfP1BMZmqghS',NULL),
('2dn9ZhgBD3CfP1BMZmqgdv','HSS8X8X1/4','type','2dn9ZhgBD3CfP1BMZmqghS',NULL),
('2dn9ZhgBD3CfP1BMZmqgdw','HSS8X8X1/4','type','2dn9ZhgBD3CfP1BMZmqghS',NULL),
('2eHl2OPDr8fRAzLsUTuP0G','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2eHl2OPDr8fRAzLsUTuP38','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2eHl2OPDr8fRAzLsUTuP3p','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('2usksQzSfFAfxJiF$_vGtS','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('2usksQzSfFAfxJiF$_vGtV','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('2usksQzSfFAfxJiF$_vGtX','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('2usksQzSfFAfxJiF$_vGtc','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('2usksQzSfFAfxJiF$_vGtd','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('2usksQzSfFAfxJiF$_vGte','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('2usksQzSfFAfxJiF$_vGtf','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('2usksQzSfFAfxJiF$_vGtk','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('2usksQzSfFAfxJiF$_vGtq','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('2usksQzSfFAfxJiF$_vGtt','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('2usksQzSfFAfxJiF$_vH5t','6''4" x 8''0"','type','2usksQzSfFAfxJiEh_vH5N',NULL),
('2vMX3JPUf4mQIf76jYhB1e','Basic Wall:Exterior - Below Grade Conc 12"','type','01MF2PgeLCTOrTv39_q9JD','Basic Wall:Exterior - Below Grade Conc 12"'),
('2vMX3JPUf4mQIf76jYhB2o','Basic Wall:Exterior - Below Grade Conc 12"','type','01MF2PgeLCTOrTv39_q9JD','Basic Wall:Exterior - Below Grade Conc 12"'),
('2vMX3JPUf4mQIf76jYhBVs','Basic Wall:Exterior - Below Grade Conc 12"','type','01MF2PgeLCTOrTv39_q9JD','Basic Wall:Exterior - Below Grade Conc 12"'),
('2zPW3sW9D70APZIIgKb4a0','Basic Wall:(existing)Exterior - 12" Conc','type','24aVZ6VCb0QvK_AvSvhx7P','Basic Wall:(existing)Exterior - 12" Conc'),
('2zPW3sW9D70APZIIgKb4cx','Basic Wall:(existing)Exterior - 12" Conc','type','24aVZ6VCb0QvK_AvSvhx7P','Basic Wall:(existing)Exterior - 12" Conc'),
('302LR4o954qwRBxpGktI1c','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"','type','3yTjO8CpH8GR5SljxLVDwC','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"'),
('302LR4o954qwRBxpGktI1d','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"','type','3yTjO8CpH8GR5SljxLVDwC','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"'),
('302LR4o954qwRBxpGktI9x','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"','type','3yTjO8CpH8GR5SljxLVDwC','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"'),
('302LR4o954qwRBxpGktIB7','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"','type','2MCmkCl6P91vux$UwA8fVy','Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"'),
('302LR4o954qwRBxpGktIzC','Basic Wall:(existing)Exterior - 10" Conc','type','0dsd_OYw56yfHWbXgZDpQ6','Basic Wall:(existing)Exterior - 10" Conc'),
('31_3dcr1v6H9i9G_hbMGei','Basic Wall:Exterior - Below Grade Conc 15"','type','32ZkdKgQz3MRiyXsq132G8','Basic Wall:Exterior - Below Grade Conc 15"'),
('33aSR_S1zAqPLP0E$UX4bc',NULL,'layer_set',NULL,'Floor:Concrete Slab - 5"'),
('35Ldu3JULFp9orBo7ca2oX','Basic Wall:Exterior - Below Grade Conc 12"','type','01MF2PgeLCTOrTv39_q9JD','Basic Wall:Exterior - Below Grade Conc 12"'),
('35Ldu3JULFp9orBo7ca2x$','Basic Wall:Exterior - Below Grade Conc 12"','type','01MF2PgeLCTOrTv39_q9JD','Basic Wall:Exterior - Below Grade Conc 12"'),
('3AZn5tWhrE2hQcxJKqi5IF','Basic Wall:Exterior - Below Grade Conc 6"','type','05CVOfisj4HPPYAxkwhL1b','Basic Wall:Exterior - Below Grade Conc 6"'),
('3AZn5tWhrE2hQcxJKqi5L4','Basic Wall:Exterior - Below Grade Conc 6"','type','05CVOfisj4HPPYAxkwhL1b','Basic Wall:Exterior - Below Grade Conc 6"'),
('3AZn5tWhrE2hQcxJKqi5LW','Basic Wall:Exterior - Below Grade Conc 6"','type','05CVOfisj4HPPYAxkwhL1b','Basic Wall:Exterior - Below Grade Conc 6"'),
('3BWObGKon43gv03_4OhP$A','URMC Exist Garage D4-G15 1st Floor','type','3BWObGKon43gv03_4OhP$O',NULL),
('3DouiDW_LBJwpD9_94nk1I','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3DouiDW_LBJwpD9_94nk1L','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3OW$tKlfTEKO1v0QAmwGDA','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwGfi','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwGgE','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwGge','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwGhA','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwGhh','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwGiX','1" Insulated Clear Glass','type','3OW$tKlfTEKO1v0QAmwJuy',NULL),
('3OW$tKlfTEKO1v0QAmwGic','1" Insulated Clear Glass','type','3OW$tKlfTEKO1v0QAmwJuy',NULL),
('3OW$tKlfTEKO1v0QAmwGig','1" Insulated Clear Glass','type','3OW$tKlfTEKO1v0QAmwJuy',NULL),
('3OW$tKlfTEKO1v0QAmwGii','1" Insulated Clear Glass','type','3OW$tKlfTEKO1v0QAmwJuy',NULL),
('3OW$tKlfTEKO1v0QAmwGil','1" Insulated Clear Glass','type','3OW$tKlfTEKO1v0QAmwJuy',NULL),
('3OW$tKlfTEKO1v0QAmwGiu','Default','type','23emDL63j2f9OJXdZHmSSu',NULL),
('3OW$tKlfTEKO1v0QAmwGix','1" Insulated Clear Glass','type','3OW$tKlfTEKO1v0QAmwJuy',NULL),
('3OW$tKlfTEKO1v0QAmwGjY','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwGj_','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwGja','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwGjd','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwGjn','1" Insulated Clear Glass','type','23emDL63j2f9OJXcxHmSV7',NULL),
('3OW$tKlfTEKO1v0QAmwGjp','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwGjv','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObriQ',NULL),
('3OW$tKlfTEKO1v0QAmwIH7','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3OW$tKlfTEKO1v0QAmwIIc','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3OW$tKlfTEKO1v0QAmwIJq','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3OW$tKlfTEKO1v0QAmwIMZ','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3OW$tKlfTEKO1v0QAmwINm','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3OW$tKlfTEKO1v0QAmwJFC','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3OW$tKlfTEKO1v0QAmwJP1','1" Insulated Clear Glass','type','23emDL63j2f9OJXcxHmSV_',NULL),
('3OW$tKlfTEKO1v0QAmwJP2','1" Insulated Clear Glass','type','23emDL63j2f9OJXcxHmSV$',NULL),
('3OW$tKlfTEKO1v0QAmwJPC','1" Insulated Clear Glass','type','23emDL63j2f9OJXcxHmSV_',NULL),
('3OW$tKlfTEKO1v0QAmwJjl','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3OW$tKlfTEKO1v0QAmwJm5','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3OW$tKlfTEKO1v0QAmwJnU','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3OW$tKlfTEKO1v0QAmwJsd','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3OW$tKlfTEKO1v0QAmwJt7','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3OW$tKlfTEKO1v0QAmwJtb','1" Insulated Clear Glass','type','0xlz8LznrCqOt$4uSObrlg',NULL),
('3PP3KPmZ16$glfW6EwN9Fy','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('3PP3KPmZ16$glfW6EwN9Fz','1" Insulated Clear Glass','type','24aVZ6VCb0QvK_AvSvhxB6',NULL),
('3PP3KPmZ16$glfW6EwNEXR','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3PP3KPmZ16$glfW6EwNEXx','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3PP3KPmZ16$glfW6EwNEYP','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3R0jMzq1zCOAZH9QGT2l$I','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3R0jMzq1zCOAZH9QGT2l02','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3R0jMzq1zCOAZH9QGT2l09','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3R0jMzq1zCOAZH9QGT2l0G','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3R0jMzq1zCOAZH9QGT2l1E','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('3R0jMzq1zCOAZH9QGT2l2p','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3R0jMzq1zCOAZH9QGT2l3b','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3R0jMzq1zCOAZH9QGT2l3g','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3R0jMzq1zCOAZH9QGT2l5G','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('3R0jMzq1zCOAZH9QGT2l5Y','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('3R0jMzq1zCOAZH9QGT2l7k','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('3R0jMzq1zCOAZH9QGT2l83','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('3R0jMzq1zCOAZH9QGT2l96','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('3R0jMzq1zCOAZH9QGT2lAp','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('3R0jMzq1zCOAZH9QGT2lBn','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('3R0jMzq1zCOAZH9QGT2lEF','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)','type','0MyI6$vKbDogRAQsMIcn_i','Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)'),
('3R0jMzq1zCOAZH9QGT2lyN','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3RGmvXyfjEIQdS515OggCH','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('3RGmvXyfjEIQdS515OggGp','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('3RGmvXyfjEIQdS515OggIo','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('3RGmvXyfjEIQdS515OggKt','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('3RGmvXyfjEIQdS515OggNK','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('3RGmvXyfjEIQdS515OggVH','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('3RGmvXyfjEIQdS515OggzY','Basic Wall:Exterior - Conc 8"','type','3RGmvXyfjEIQdS515Ogg$V','Basic Wall:Exterior - Conc 8"'),
('3U0EBpZK51MhXWvYfuEtyT','Basic Wall:Exterior - Conc 6"','type','3U0EBpZK51MhXWvYfuEtub','Basic Wall:Exterior - Conc 6"'),
('3U0EBpZK51MhXWvYfuEtzM','Basic Wall:Exterior - Conc 6"','type','3U0EBpZK51MhXWvYfuEtub','Basic Wall:Exterior - Conc 6"'),
('3WhQLSFyLAKuIUIvsiFKHo','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('3WhQLSFyLAKuIUIvsiFKIE','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('3WhQLSFyLAKuIUIvsiFKIQ','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('3WhQLSFyLAKuIUIvsiFKKJ','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"','type','2d9m5g6dHDfhPiz88fcivj','Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"'),
('3_sQtowzb68ejXGl_zSN89','URMC Garage Add Gr Fl','type','3_sQtowzb68ejXGl_zSN8V',NULL),
('3aBc8vPuD59fXLtMAkX8I6','URMC Exist Garage A4-D14 1st Floor','type','3BxJn7nYD5iOQ297TQHWHS',NULL),
('3aBc8vPuD59fXLtMAkX8I7','URMC Exist Garage A1-G4 1st Floor','type','29OfwKliP91gPP679OM9LN',NULL),
('3aBc8vPuD59fXLtMAkX8IC','URMC Exist Garage A4-D14 1st Floor','type','3BxJn7nYD5iOQ297TQHWHS',NULL),
('3aBc8vPuD59fXLtMAkX8ID','URMC Exist Garage A1-G4 1st Floor','type','29OfwKliP91gPP679OM9LN',NULL),
('3aBc8vPuD59fXLtMAkX8Ik','URMC Exist Garage A4-D14 1st Floor','type','3BxJn7nYD5iOQ297TQHWHS',NULL),
('3aBc8vPuD59fXLtMAkX8Il','URMC Exist Garage A1-G4 1st Floor','type','29OfwKliP91gPP679OM9LN',NULL),
('3am03SXRr5RgzU4j7_3rOy','Basic Wall:Interior - (C6) 6" cmu_rated 2','type','1ZGx3zCRTFnRapPYSDvT9x','Basic Wall:Interior - (C6) 6" cmu_rated 2'),
('3am03SXRr5RgzU4j7_3rR1','Basic Wall:Interior - (C6) 6" cmu_rated 2','type','1ZGx3zCRTFnRapPYSDvT9x','Basic Wall:Interior - (C6) 6" cmu_rated 2'),
('3am03SXRr5RgzU4j7_3rTw','Basic Wall:Interior - (C6) 6" cmu_rated 2','type','1ZGx3zCRTFnRapPYSDvT9x','Basic Wall:Interior - (C6) 6" cmu_rated 2'),
('3iTKG19nnByhOC2X85AQQJ',NULL,'layer_set',NULL,'Floor:Concrete Slab - 8"'),
('3ltWc9XO98DfOXi0yjJr3J','24 x 24','type','3ltWc9XO98DfOXk0yjJr3J',NULL),
('3ltWc9XO98DfOXi0yjJr41','24 x 24','type','3ltWc9XO98DfOXk0yjJr41',NULL),
('3ltWc9XO98DfOXi0yjJr4R','24 x 24','type','3ltWc9XO98DfOXk0yjJr4R',NULL),
('3ltWc9XO98DfOXi0yjJr4d','24 x 24','type','3ltWc9XO98DfOXk0yjJr4d',NULL),
('3ltWc9XO98DfOXi0yjJr4p','24 x 24','type','3ltWc9XO98DfOXk0yjJr4p',NULL),
('3ltWc9XO98DfOXi0yjJr4v','24 x 24','type','3ltWc9XO98DfOXk0yjJr4v',NULL),
('3ltWc9XO98DfOXi0yjJr50','24 x 24','type','3ltWc9XO98DfOXk0yjJr50',NULL),
('3ltWc9XO98DfOXi0yjJr5j','24 x 24','type','3ltWc9XO98DfOXk0yjJr5j',NULL),
('3ltWc9XO98DfOXi0yjJr62','24 x 24','type','3ltWc9XO98DfOXk0yjJr62',NULL),
('3ltWc9XO98DfOXi0yjJr6E','24 x 24','type','3ltWc9XO98DfOXk0yjJr6E',NULL),
('3ltWc9XO98DfOXi0yjJr6W','24 x 24','type','3ltWc9XO98DfOXk0yjJr6W',NULL),
('3ltWc9XO98DfOXi0yjJr6k','24 x 24','type','3ltWc9XO98DfOXk0yjJr6k',NULL),
('3ltWc9XO98DfOXi0yjJr6q','24 x 24','type','3ltWc9XO98DfOXk0yjJr6q',NULL),
('3ltWc9XO98DfOXi0yjJr78','24 x 24','type','3ltWc9XO98DfOXk0yjJr78',NULL),
('3ltWc9XO98DfOXi0yjJr7M','24 x 24','type','3ltWc9XO98DfOXk0yjJr7M',NULL),
('3ltWc9XO98DfOXi0yjJr7S','24 x 24','type','3ltWc9XO98DfOXk0yjJr7S',NULL),
('3ltWc9XO98DfOXi0yjJr8g','24 x 24','type','3ltWc9XO98DfOXk0yjJr8g',NULL),
('3ltWc9XO98DfOXi0yjJr8s','24 x 24','type','3ltWc9XO98DfOXk0yjJr8s',NULL),
('3ltWc9XO98DfOXi0yjJr8y','24 x 24','type','3ltWc9XO98DfOXk0yjJr8y',NULL);
INSERT OR IGNORE INTO element_type (guid,type_name,source,type_guid,layer_set_name) VALUES
('3ltWc9XO98DfOXi0yjJr9N','24 x 24','type','3ltWc9XO98DfOXk0yjJr9N',NULL),
('3ltWc9XO98DfOXi0yjJr9j','24 x 24','type','3ltWc9XO98DfOXk0yjJr9j',NULL),
('3ltWc9XO98DfOXi0yjJrA$','24 x 24','type','3ltWc9XO98DfOXk0yjJrA$',NULL),
('3ltWc9XO98DfOXi0yjJrA9','24 x 24','type','3ltWc9XO98DfOXk0yjJrA9',NULL),
('3ltWc9XO98DfOXi0yjJrAh','24 x 24','type','3ltWc9XO98DfOXk0yjJrAh',NULL),
('3ltWc9XO98DfOXi0yjJrAn','24 x 24','type','3ltWc9XO98DfOXk0yjJrAn',NULL),
('3ltWc9XO98DfOXi0yjJrB5','24 x 24','type','3ltWc9XO98DfOXk0yjJrB5',NULL),
('3ltWc9XO98DfOXi0yjJrBP','24 x 24','type','3ltWc9XO98DfOXk0yjJrBP',NULL),
('3ltWc9XO98DfOXi0yjJrBp','24 x 24','type','3ltWc9XO98DfOXk0yjJrBp',NULL),
('3ltWc9XO98DfOXi0yjJrCd','24 x 24','type','3ltWc9XO98DfOXk0yjJrCd',NULL),
('3ltWc9XO98DfOXi0yjJrCj','24 x 24','type','3ltWc9XO98DfOXk0yjJrCj',NULL),
('3ltWc9XO98DfOXi0yjJrCp','24 x 24','type','3ltWc9XO98DfOXk0yjJrCp',NULL),
('3ltWc9XO98DfOXi0yjJrCv','24 x 24','type','3ltWc9XO98DfOXk0yjJrCv',NULL),
('3oH_G802D7RvVAhxAW96fJ','Basic Wall:Interior - (C6) 6" cmu_rated 2','type','1ZGx3zCRTFnRapPYSDvT9x','Basic Wall:Interior - (C6) 6" cmu_rated 2'),
('3oH_G802D7RvVAhxAW96vw','Basic Wall:Interior - (C6) 6" cmu_rated 2','type','1ZGx3zCRTFnRapPYSDvT9x','Basic Wall:Interior - (C6) 6" cmu_rated 2'),
('3p3v3xUizCvBl59XTdgjwy',NULL,'layer_set',NULL,'Floor:Concrete Slab - 5"'),
('3yNkKbPEPChvJ$xe3hzXay','Basic Wall:(existing)Exterior - 6" Conc','type','24aVZ6VCb0QvK_AvSvhxBB','Basic Wall:(existing)Exterior - 6" Conc'),
('3yNkKbPEPChvJ$xe3hzXbR','Basic Wall:(existing)Exterior - 6" Conc','type','24aVZ6VCb0QvK_AvSvhxBB','Basic Wall:(existing)Exterior - 6" Conc'),
('3yNkKbPEPChvJ$xe3hzXbq','Basic Wall:(existing)Exterior - 6" Conc','type','24aVZ6VCb0QvK_AvSvhxBB','Basic Wall:(existing)Exterior - 6" Conc'),
('3yNkKbPEPChvJ$xe3hzXgY','Basic Wall:(existing)Exterior - 6" Conc','type','24aVZ6VCb0QvK_AvSvhxBB','Basic Wall:(existing)Exterior - 6" Conc'),
('3yTjO8CpH8GR5SljxLVDpR','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"','type','3yTjO8CpH8GR5SljxLVDwC','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"'),
('3yTjO8CpH8GR5SljxLVDpZ','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"','type','3yTjO8CpH8GR5SljxLVDwC','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"'),
('3yTjO8CpH8GR5SljxLVDvQ','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"','type','3yTjO8CpH8GR5SljxLVDwC','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"'),
('3yTjO8CpH8GR5SljxLVDxB','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"','type','3yTjO8CpH8GR5SljxLVDwC','Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"'),
('3yTjO8CpH8GR5SljxLVEQd','Basic Wall:(existing) Exterior - Below Grade Conc 14"','type','0dsd_OYw56yfHWbXgZDpC9','Basic Wall:(existing) Exterior - Below Grade Conc 14"'),
('3yTjO8CpH8GR5SljxLVETo','Basic Wall:(existing)Exterior - Brick on Conc - 1''-6"','type','0dsd_OYw56yfHWbXgZDpES','Basic Wall:(existing)Exterior - Brick on Conc - 1''-6"'),
('3yTjO8CpH8GR5SljxLVEVP','Basic Wall:(existing)Exterior - Brick on Conc - 1''-6"','type','0dsd_OYw56yfHWbXgZDpES','Basic Wall:(existing)Exterior - Brick on Conc - 1''-6"'),
('3yftiXRYjCxvPDDKeWxrMO','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3yftiXRYjCxvPDDKeWxrMR','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"','type','2MX5pw5Yb66BOPDNXD5JhW','Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"'),
('3yftiXRYjCxvPDDKeWxrSH','1" Insulated Clear Glass','type','0fm7WLZUT8bAGZt82jGo5m',NULL),
('3yftiXRYjCxvPDDKeWxrSM','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('3yftiXRYjCxvPDDKeWxri2','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL),
('3yftiXRYjCxvPDDKeWxriz','1" Insulated Clear Glass','type','3yftiXRYjCxvPDDKeWxrJv',NULL),
('3yftiXRYjCxvPDDKeWxrjQ','1" Insulated Clear Glass','type','3yftiXRYjCxvPDDKeWxrVS',NULL),
('3yftiXRYjCxvPDDKeWxrjR','Curtain Wall:(Existing) Curtainwall - Blank','type','3zkwdVVdP5_9Yz3tSb76QQ',NULL);
INSERT OR IGNORE INTO material_layers (layer_set_name,sequence,material_name,thickness_m,is_ventilated) VALUES
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"',0,'Masonry - Brick',0.09207499999999989,0),
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"',1,'Misc. Air Layers - Air Space',0.009525,0),
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"',2,'Concrete - Cast-in-Place Concrete_hatch surface',0.25399999999999995,0),
('Basic Wall:Exterior - Below Grade Conc 15"',0,'Concrete - Cast-in-Place Concrete',0.381,0),
('Basic Wall:(Existing) Exterior - Brick Veneer 3 5/8"',0,'Masonry - Brick',0.09207499999999989,0),
('Floor:Concrete Slab - 5"',0,'Concrete - Cast-in-Place Concrete',0.1270000000000001,0),
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)',0,'Masonry - Brick',0.09207499999999989,0),
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)',1,'Misc. Air Layers - Air Space',0.0603250000000001,0),
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-2"(2" air space)',2,'Concrete - Cast-in-Place Concrete_hatch surface',0.2032000000000001,0),
('Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"',0,'Masonry - Brick',0.09207499999999989,0),
('Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"',1,'Insulation / Thermal Barriers - Rigid insulation',0.01905,0),
('Basic Wall:(existing) Exterior - Brick on CMU - 1''-0"',2,'Masonry - Concrete Masonry Units',0.1936750000000001,0),
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"',0,'Masonry - Brick',0.09207499999999989,0),
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"',1,'Misc. Air Layers - Air Space',0.0349249999999999,0),
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-3"',2,'Concrete - Cast-in-Place Concrete_hatch surface',0.25399999999999995,0),
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-6"',0,'Masonry - Brick',0.09207499999999989,0),
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-6"',1,'Misc. Air Layers - Air Space',0.009525,0),
('Basic Wall:(existing)Exterior - Brick on Conc - 1''-6"',2,'Concrete - Cast-in-Place Concrete_hatch surface',0.3556000000000011,0),
('Basic Wall:(existing) Exterior - Below Grade Conc 14"',0,'Concrete - Cast-in-Place Concrete',0.3556000000000011,0),
('Basic Wall:(existing)Exterior - 10" Conc',0,'Concrete - Cast-in-Place Concrete_hatch surface',0.25399999999999995,0),
('Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"',0,'Masonry - Brick',0.09207499999999989,0),
('Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"',1,'Air Barrier - Air Infiltration Barrier',0.0698500000000001,0),
('Basic Wall:(existing) Exterior - Brick on CMU - 1''-2"',2,'Masonry - Concrete Masonry Units',0.1936750000000001,0),
('Basic Wall:(existing)Exterior - 6" Conc',0,'Concrete - Cast-in-Place Concrete_hatch surface',0.1524,0),
('Floor:Concrete Slab - 6"',0,'Concrete - Cast-in-Place Concrete',0.1524,0),
('Basic Wall:(existing)Exterior - 12" Conc',0,'Concrete - Cast-in-Place Concrete_hatch surface',0.3048,0),
('Basic Wall:Exterior - Below Grade Conc 6"',0,'Concrete - Cast-in-Place Concrete',0.1524,0),
('Basic Wall:Interior - (C12) 12" cmu',0,'Masonry - Concrete Masonry Units',0.295275,0),
('Floor:Concrete Slab - 8"',0,'Concrete - Cast-in-Place Concrete',0.2032000000000001,0),
('Basic Wall:Exterior - Conc 8"',0,'Concrete - Cast-in-Place Concrete',0.2032000000000001,0),
('Basic Wall:Exterior - Below Grade Conc 12"',0,'Concrete - Cast-in-Place Concrete',0.3048,0),
('Floor:1.5" Metal Deck',0,'Metal - Deck',0.0381,0),
('Basic Wall:Exterior - Conc 6"',0,'Concrete - Cast-in-Place Concrete',0.1524,0),
('Compound Ceiling:Rated Shaft',0,'Finishes - Interior - Gypsum Wall Board_Ceiling',0.025399999999999992,0),
('Compound Ceiling:Rated Shaft',1,'Metal - Stud Layer',0.0381,0),
('Compound Ceiling:Rated Shaft',2,'Finishes - Interior - Gypsum Wall Board_Ceiling',0.01587499999999999,0),
('Compound Ceiling:Rated Shaft',3,'Finishes - Interior - Gypsum Wall Board_Ceiling',0.01587499999999999,0),
('Basic Wall:Interior - (S4) 2 hour rated shaft wall',0,'Finishes - Interior - Gypsum Wall Board',0.025399999999999992,0),
('Basic Wall:Interior - (S4) 2 hour rated shaft wall',1,'Metal - Stud Layer_rated',0.0381,0),
('Basic Wall:Interior - (S4) 2 hour rated shaft wall',2,'Finishes - Interior - Gypsum Wall Board',0.01587499999999999,0),
('Basic Wall:Interior - (S4) 2 hour rated shaft wall',3,'Finishes - Interior - Gypsum Wall Board',0.01587499999999999,0),
('Basic Wall:Interior - (C6) 6" cmu_rated 2',0,'Masonry - Concrete Masonry Units_rated',0.142875,0);
-- §PALETTE-TYPES END
-- §LEVELS BEGIN
-- Garage_ARC.db — the source model's STOREYS as levels (bim-ootb prompts/SPEC_LEVELS_JOINS.md §1.5). Generated by modeller/tools/gen_level_patch.py — regenerate, do not hand-edit.
-- Source: HospitalGarage_IFC4.ifc   Generated: 2026-12-13   length unit -> m: 0.3048   frame proof: 24 elements, median |dz| 5.68e-14 m
-- storey_elevation = the browser extractor's own table (dxf2bim/ifc_extract_core.js): GlobalId, Name, Elevation x unit, ObjectPlacement z (world, metres). Idempotent.
CREATE TABLE IF NOT EXISTS storey_elevation (guid TEXT PRIMARY KEY, name TEXT, elevation_attr_m REAL, placement_z_m REAL);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8c849','Potential Ground Water Elevation',163.068,163.0692);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8Zt4j','Ground Floor',165.6588,165.66);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8c4pp','Exist Garage - Ground Level',166.0398,166.041);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8YYXR','1st Floor',169.7228,169.724);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8c4st','Existing Garage - 1st Level',169.7736,169.7748);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8c4y1','Existing Garage - 2nd Level',172.8216,172.8228);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8YB36','2nd Floor',173.7868,173.788);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8c415','Existing Garage - 3rd Level',175.8696,175.8708);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8c44v','Existing Garage - 4th Level',178.9176,178.9188);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8c48j','Existing Garage - 5th Level',181.9656,181.9668);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8c4Dj','Existing Garage - Roof Level',185.0136,185.0148);
INSERT OR IGNORE INTO storey_elevation (guid,name,elevation_attr_m,placement_z_m) VALUES ('0_3TRpN6PEYA2pg4E8diZi','Exhaust Structure Roof',188.0616,188.0628);
-- §LEVELS END
