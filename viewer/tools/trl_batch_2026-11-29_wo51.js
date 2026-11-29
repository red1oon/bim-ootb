// trl_batch_2026-11-29_wo51.js — the words of WO-51 (bim-compiler prompts/MOBILE_PERF.md "the whole way in"): the close of the Go there description box and the Reply's wait for a GPS position.
// Read by viewer/go_there.js (ui_gothere_desc_close) and viewer/clash_reply.js (ui_reply_gps_wait), each through _TRL[key] with its own English as the fallback. Applied ONCE by
// `node viewer/tools/trl_add_batch.js viewer/tools/trl_batch_2026-11-29_wo51.js`, then build_trl.js.
// PROVENANCE: MACHINE translations by Claude (Anthropic), 2026-11-29 — NOT from a published iDempiere language pack; NOT reviewed by speakers.
// en_US/en_GB/en_AU: none (the English is the text).
'use strict';
const KEYS = ['ui_gothere_desc_close', 'ui_reply_gps_wait'];
const EN = ['Hide the way', 'Getting your location…'];
const NEW = {}; KEYS.forEach((k, i) => { NEW[k] = { en: EN[i] }; });
const T = {
  ms_MY: ['Sembunyikan jalan', 'Mendapatkan lokasi anda…'],
  de_DE: ['Weg ausblenden', 'Standort wird ermittelt…'],
  fr_FR: ['Masquer le chemin', 'Recherche de votre position…'],
  es_ES: ['Ocultar el camino', 'Obteniendo tu ubicación…'],
  zh_CN: ['隐藏路线', '正在获取您的位置…'],
  th_TH: ['ซ่อนเส้นทาง', 'กำลังหาตำแหน่งของคุณ…'],
  ja_JP: ['道順を隠す', '現在地を取得しています…'],
  ko_KR: ['길 숨기기', '위치를 가져오는 중…'],
  ar_SA: ['إخفاء الطريق', 'جارٍ تحديد موقعك…'],
  pt_BR: ['Ocultar o caminho', 'Obtendo sua localização…'],
  id_ID: ['Sembunyikan jalan', 'Mendapatkan lokasi Anda…'],
  bn_BD: ['পথ লুকান', 'আপনার অবস্থান নেওয়া হচ্ছে…'],
  bl_BD: ['Poth lukan', 'Apnar obosthan neoa hochhe…'],
  af_ZA: ['Versteek die pad', 'Kry jou ligging…'],
};
Object.keys(T).forEach((l) => { if (T[l].length !== KEYS.length) throw new Error(l + ' has ' + T[l].length + ' texts, want ' + KEYS.length); });
const TRL = {}; Object.keys(T).forEach((l) => { TRL[l] = {}; KEYS.forEach((k, i) => { TRL[l][k] = T[l][i]; }); });
const LABEL = 'machine (Claude, Anthropic, 2026-11-29), WO-51: hide the Go there way, the Reply waiting for GPS — viewer/tools/trl_batch_2026-11-29_wo51.js';
module.exports = { NEW, TRL, LABEL };
