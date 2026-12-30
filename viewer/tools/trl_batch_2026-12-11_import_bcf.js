// trl_batch_2026-12-11_import_bcf.js — the Issue Log's "Import BCF" button (bim-ootb prompts/BCF_IMPORT.md).
// Read by viewer/viewer.html (data-trl="ui_import_bcf"). Applied ONCE by `node viewer/tools/trl_add_batch.js viewer/tools/trl_batch_2026-12-11_import_bcf.js`, then build_trl.js.
// PROVENANCE: MACHINE translations by Claude (Anthropic), 2026-12-11 — NOT from a published iDempiere language pack; NOT reviewed by speakers.
// en_US/en_GB/en_AU: none (the English is the text). BCF is a format name and stays as it is (as ui_export_bcf).
'use strict';
const KEYS = ['ui_import_bcf'];
const EN = ['Import BCF'];
const NEW = {}; KEYS.forEach((k, i) => { NEW[k] = { en: EN[i] }; });
const T = {
  ms_MY: ['Import BCF'],
  de_DE: ['BCF importieren'],
  fr_FR: ['Importer BCF'],
  es_ES: ['Importar BCF'],
  zh_CN: ['导入 BCF'],
  th_TH: ['นำเข้า BCF'],
  ja_JP: ['BCF をインポート'],
  ko_KR: ['BCF 가져오기'],
  ar_SA: ['استيراد BCF'],
  pt_BR: ['Importar BCF'],
  id_ID: ['Impor BCF'],
  bn_BD: ['BCF আমদানি'],
  bl_BD: ['BCF amdani'],
  af_ZA: ['Voer BCF in'],
};
Object.keys(T).forEach((l) => { if (T[l].length !== KEYS.length) throw new Error(l + ' has ' + T[l].length + ' texts, want ' + KEYS.length); });
const TRL = {}; Object.keys(T).forEach((l) => { TRL[l] = {}; KEYS.forEach((k, i) => { TRL[l][k] = T[l][i]; }); });
const LABEL = 'machine (Claude, Anthropic, 2026-12-11), the Issue Log Import BCF button — viewer/tools/trl_batch_2026-12-11_import_bcf.js';
module.exports = { NEW, TRL, LABEL };
