// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — the System's print fonts (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-TOOLBARFEAT; witness erp/tests/witness_lf_toolbarfeat.js row R2 - READ THE LOG: §PRINTFONT_OVERLAY).
//   Every print format legacy makes carries the default font's id (MPrintFormat.createFromTable :728-797: no default font, colour or paper = no format at all); the twin's AD_PrintFont was empty. The 66 rows of
//   legacy's dictionary (client 0, read from the pilot 2026-12-25) as an idempotent boot OVERLAY, NOT in the hashed patches (the Team base hash does not move; as ad_seed_equal_overlay.js). After ad_tables_overlay.js, which makes the table.
(function (global) {
  'use strict';
  // [ad_printfont_id, created, name, isdefault, code, ad_printfont_uu]
  var ROWS = [
    [100,'2002-07-11 22:12:17','Standard','N','.','b038cd3b-3a6f-4f1e-956d-e586b095e709'], [101,'2002-07-24 16:20:55','Dialog bold 13','N','dialog-BOLD-13','fb7b9e3c-610e-4c8a-8786-1bbdd59063a4'],
    [102,'2002-07-24 16:20:55','Dialog 11','N','dialog-PLAIN-11','85c337f7-181b-40b5-97dc-3c418a7e7e61'], [103,'2002-07-24 16:20:55','Dialog bold 11','N','dialog-BOLD-11','95ef0c0c-22d3-41e2-ae79-b26b932a7a00'],
    [104,'2002-07-24 16:20:55','Dialog italic 11','N','dialog-ITALIC-11','dde9f5be-5460-49f9-8bee-063ee23d0408'], [105,'2002-07-24 16:20:55','Dialog 8','N','dialog-PLAIN-8','2d39f719-552e-4f6c-9245-125a7b2e48ca'],
    [106,'2002-07-24 16:20:55','Dialog bold 8','N','dialog-BOLD-8','36087e5e-6662-4aef-b8ea-38c31546345a'], [107,'2002-07-24 16:20:56','Dialog italic 8','N','dialog-ITALIC-8','5832152e-568b-4449-8399-d7f90490bb97'],
    [108,'2002-07-24 16:20:56','DialogInput bold 13','N','dialoginput-BOLD-13','003ffaff-1675-4d8b-942a-38f0a47d4f58'], [109,'2002-07-24 16:20:56','DialogInput 11','N','dialoginput-PLAIN-11','1766b207-e30d-4836-9f28-00e881d0f7ae'],
    [110,'2002-07-24 16:20:56','DialogInput bold 11','N','dialoginput-BOLD-11','b63a5341-7ddc-43ae-a3f5-6931048b92b8'], [111,'2002-07-24 16:20:56','DialogInput italic 11','N','dialoginput-ITALIC-11','8bc59336-aa3e-4155-bb0d-9d16d1b48db3'],
    [112,'2002-07-24 16:20:56','DialogInput 8','N','dialoginput-PLAIN-8','f17890db-eec2-42cd-90ac-45400fdefa86'], [113,'2002-07-24 16:20:56','DialogInput bold 8','N','dialoginput-BOLD-8','fbab1008-bb8f-44d4-9ed1-545f329fdd56'],
    [114,'2002-07-24 16:20:56','DialogInput italic 8','N','dialoginput-ITALIC-8','9b485b13-fe9f-46eb-97f7-94d48153651d'], [115,'2002-07-24 16:20:56','Monospaced bold 13','N','monospaced-BOLD-13','0525fb45-d953-440d-98ca-eea25d081c41'],
    [116,'2002-07-24 16:20:56','Monospaced 11','N','monospaced-PLAIN-11','c2473693-d663-4ca3-bd45-e50b4eb24cc7'], [117,'2002-07-24 16:20:56','Monospaced bold 11','N','monospaced-BOLD-11','4310bf44-afa6-4f5f-b21f-9eb234f68cab'],
    [118,'2002-07-24 16:20:56','Monospaced italic 11','N','monospaced-ITALIC-11','d1b1659b-4918-403b-bd6e-fac3b2dc9023'], [119,'2002-07-24 16:20:56','Monospaced 8','N','monospaced-PLAIN-8','7b75f824-884e-480c-8021-cb97af5a3e3f'],
    [120,'2002-07-24 16:20:56','Monospaced bold 8','N','monospaced-BOLD-8','d2a5f9a6-d5e6-4e13-9bb9-afd4a0fe728f'], [121,'2002-07-24 16:20:56','Monospaced italic 8','N','monospaced-ITALIC-8','e0b60962-cda3-498b-a920-02bca382c1ff'],
    [122,'2002-07-24 16:20:56','Serif bold 13','N','serif-BOLD-13','9f7dc0e1-77ab-4ffc-8e39-9ce26d49e521'], [123,'2002-07-24 16:20:56','Serif 11','N','serif-PLAIN-11','04a0a98c-d295-428d-bb28-974c57951e6e'],
    [124,'2002-07-24 16:20:57','Serif bold 11','N','serif-BOLD-11','488ff68c-74ec-4d82-af9c-902f14479704'], [125,'2002-07-24 16:20:57','Serif italic 11','N','serif-ITALIC-11','43354e36-9ac9-4761-911f-cd1d46b236c2'],
    [126,'2002-07-24 16:20:57','Serif 8','N','serif-PLAIN-8','a4186c05-742e-4b6a-8091-935d21055300'], [127,'2002-07-24 16:20:57','Serif bold 8','N','serif-BOLD-8','e8b43b40-b185-40aa-878d-7798c302354b'],
    [128,'2002-07-24 16:20:57','Serif italic 8','N','serif-ITALIC-8','87b9119f-ebf7-4e10-b03b-08b57f253ea9'], [129,'2002-07-24 16:20:57','SansSerif bold 13','N','sansserif-BOLD-13','dace6772-f0de-4dff-b6c2-75af40458d27'],
    [130,'2002-07-24 16:20:57','SansSerif 11','Y','sansserif-PLAIN-11','3f42dc9d-f756-4f09-b125-eceba018f333'], [131,'2002-07-24 16:20:57','SansSerif bold 11','N','sansserif-BOLD-11','293b1be8-e766-4a37-856a-dd33856f2b1d'],
    [132,'2002-07-24 16:20:57','SansSerif italic 11','N','sansserif-ITALIC-11','3ed054f9-d5c4-4987-a133-c463af810277'], [133,'2002-07-24 16:20:57','SansSerif 8','N','sansserif-PLAIN-8','85b21f5f-8be8-46af-89ba-359cb024747a'],
    [134,'2002-07-24 16:20:57','SansSerif bold 8','N','sansserif-BOLD-8','732c4a4d-24c5-41a2-a723-91e848d12dba'], [135,'2002-07-24 16:20:57','SansSerif italic 8','N','sansserif-ITALIC-8','4315eb61-9bcd-4034-bcf4-e7b07810cdee'],
    [136,'2002-08-04 20:52:34','Dialog 10','N','dialog-PLAIN-10','c0d637c1-5809-4a72-8401-9aac2ec182dd'], [137,'2002-08-04 20:52:34','Dialog bold 10','N','dialog-BOLD-10','519f8e28-8fde-439e-8789-d25cf08a473e'],
    [138,'2002-08-04 20:52:34','Dialog italic 10','N','dialog-ITALIC-10','9daf8515-9ac2-4543-b65f-0beb0d815139'], [139,'2002-08-04 20:52:34','Dialog 9','N','dialog-PLAIN-9','e725c591-9bcb-4838-83f0-81f5b5185503'],
    [140,'2002-08-04 20:52:34','Dialog bold 9','N','dialog-BOLD-9','58a377f4-9b48-43e5-b7c8-7614fe4329b1'], [141,'2002-08-04 20:52:34','Dialog italic 9','N','dialog-ITALIC-9','b1732a07-b3b2-4d83-96bd-23dd825ef2d1'],
    [142,'2002-08-04 20:52:34','DialogInput 10','N','dialoginput-PLAIN-10','50044158-2755-44ad-9e49-a3d3b9e8f0b2'], [143,'2002-08-04 20:52:34','DialogInput bold 10','N','dialoginput-BOLD-10','8184e5ff-2b83-4c48-8d61-fcc982d24239'],
    [144,'2002-08-04 20:52:35','DialogInput italic 10','N','dialoginput-ITALIC-10','c9cefb63-9e65-4957-9d66-7248606ea20a'], [145,'2002-08-04 20:52:35','DialogInput 9','N','dialoginput-PLAIN-9','0dc02d15-6156-4815-a6bb-68e760e55050'],
    [146,'2002-08-04 20:52:35','DialogInput bold 9','N','dialoginput-BOLD-9','af98d10b-a31b-416c-8137-a556b3d35947'], [147,'2002-08-04 20:52:35','DialogInput italic 9','N','dialoginput-ITALIC-9','bf45dd18-6ea9-44b1-b65b-6f3df0a99be3'],
    [148,'2002-08-04 20:52:35','Monospaced 10','N','monospaced-PLAIN-10','04e9bb99-65cb-4411-b406-62eb48d4999f'], [149,'2002-08-04 20:52:35','Monospaced bold 10','N','monospaced-BOLD-10','99bc5a3e-07e4-497a-87aa-d0137ba88701'],
    [150,'2002-08-04 20:52:35','Monospaced italic 10','N','monospaced-ITALIC-10','711fcf51-c142-41c6-8c92-85c967549bfa'], [151,'2002-08-04 20:52:35','Monospaced 9','N','monospaced-PLAIN-9','6b335666-9ed5-459b-8bd0-063543ec3f86'],
    [152,'2002-08-04 20:52:35','Monospaced bold 9','N','monospaced-BOLD-9','43e1208c-e4ea-49d4-996d-d2c2bb136f93'], [153,'2002-08-04 20:52:35','Monospaced italic 9','N','monospaced-ITALIC-9','9b1616ea-7857-470b-a4c6-f962412e4d2f'],
    [154,'2002-08-04 20:52:35','Serif 10','N','serif-PLAIN-10','d2768fbb-2342-470a-a5ce-1cfaf7b556a0'], [155,'2002-08-04 20:52:35','Serif bold 10','N','serif-BOLD-10','36f1bf3e-34ed-4fe4-a60b-4f545ed7ffbb'],
    [156,'2002-08-04 20:52:35','Serif italic 10','N','serif-ITALIC-10','70986449-0781-43a6-9e25-73e160d493e8'], [157,'2002-08-04 20:52:35','Serif 9','N','serif-PLAIN-9','acdfdc57-3ae0-4871-b61e-a9730424b809'],
    [158,'2002-08-04 20:52:35','Serif bold 9','N','serif-BOLD-9','2e960df7-2af6-4aae-9f84-5473f336bc6c'], [159,'2002-08-04 20:52:36','Serif italic 9','N','serif-ITALIC-9','d3eeae00-8ce5-4edf-8109-0e79e9977ed0'],
    [160,'2002-08-04 20:52:36','SansSerif 10','N','sansserif-PLAIN-10','2b7bdce2-3e01-4494-b7c9-7a69bbdabcb1'], [161,'2002-08-04 20:52:36','SansSerif bold 10','N','sansserif-BOLD-10','f731a245-c8f1-4f0f-a6c0-71b2b88d650f'],
    [162,'2002-08-04 20:52:36','SansSerif italic 10','N','sansserif-ITALIC-10','13e4dff4-78df-41ed-a3cd-efd66851da70'], [163,'2002-08-04 20:52:36','SansSerif 9','N','sansserif-PLAIN-9','29f7810e-7b82-4ce2-8d5c-9f63f9d19efd'],
    [164,'2002-08-04 20:52:36','SansSerif bold 9','N','sansserif-BOLD-9','3ea48c9b-74fc-40da-a5b2-d292a0c99258'], [165,'2002-08-04 20:52:36','SansSerif italic 9','N','sansserif-ITALIC-9','3fc6ab8f-c7cb-45db-920a-da2b548c94b3']
  ];
  // ensure(db, opts) - a sql.js Database. opts.breakIt (witness only) adds nothing. Returns { added, of, ms }.
  function ensure(db, opts) {
    var t0 = Date.now(), added = 0, have = {}, r;
    if (db.exec('PRAGMA table_info(ad_printfont)').length && !(opts && opts.breakIt)) {
      r = db.exec('SELECT ad_printfont_id FROM ad_printfont'); if (r.length) r[0].values.forEach(function (v) { have[v[0]] = 1; });
      ROWS.forEach(function (f) { if (have[f[0]]) return; added++;
        db.run("INSERT INTO ad_printfont (ad_printfont_id, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, name, isdefault, code, ad_printfont_uu) VALUES (?, 0, 0, 'Y', ?, 0, '2000-01-02 00:00:00', 0, ?, ?, ?, ?)", f); });
    }
    var out = { added: added, of: ROWS.length, ms: Date.now() - t0 };
    if (typeof console !== 'undefined') console.log('§PRINTFONT_OVERLAY ensure added=' + added + ' of=' + ROWS.length + ' ms=' + out.ms + ' (boot overlay, outside the team base hash)');
    return out;
  }
  var API = { ensure: ensure, ROWS: ROWS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.AdPrintFontOverlay = API;
})(typeof window !== 'undefined' ? window : globalThis);
