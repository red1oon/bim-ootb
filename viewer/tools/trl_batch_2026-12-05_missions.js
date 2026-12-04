// trl_batch_2026-12-05_missions.js — the words of the Missions pill (WO-26, #3528 added it to viewer/panels.js without its dictionary rows; found when the
// help index was rebuilt for bim-ootb prompts/NLP_GUIDED_CATEGORIES.md §G17 and common/help/tests/witness_hq_self.js S0 counted pill 50/49, sub-rows 92/90).
// Read by the help index (viewer/tools/help_records.js: pill_<id>, pillc_<id>_<i>). Applied ONCE by
// `node viewer/tools/trl_add_batch.js viewer/tools/trl_batch_2026-12-05_missions.js`, then build_trl.js.
// PROVENANCE: MACHINE translations by Claude (Anthropic), 2026-12-05 — NOT from a published iDempiere language pack; NOT reviewed by speakers.
// en_US/en_GB/en_AU: none (the English is the text).
'use strict';
const KEYS = ['pill_missions', 'pillc_missions_1', 'pillc_missions_2'];
const EN = ['Missions', 'Get the missions HQ sent', 'Open one to start the tasks'];
const NEW = {}; KEYS.forEach((k, i) => { NEW[k] = { en: EN[i] }; });
const T = {
  ms_MY: ['Misi', 'Dapatkan misi yang dihantar HQ', 'Buka satu untuk mula tugasan'],
  de_DE: ['Einsätze', 'Die von der Zentrale gesendeten Einsätze abrufen', 'Einen öffnen, um die Aufgaben zu beginnen'],
  fr_FR: ['Missions', 'Recevoir les missions envoyées par le siège', 'En ouvrir une pour commencer les tâches'],
  es_ES: ['Misiones', 'Recibir las misiones enviadas por la sede', 'Abrir una para empezar las tareas'],
  zh_CN: ['任务', '获取总部发送的任务', '打开一个以开始任务'],
  th_TH: ['ภารกิจ', 'รับภารกิจที่สำนักงานใหญ่ส่งมา', 'เปิดหนึ่งรายการเพื่อเริ่มงาน'],
  ja_JP: ['ミッション', '本部から送られたミッションを受け取る', '1つ開いてタスクを開始'],
  ko_KR: ['미션', '본사에서 보낸 미션 받기', '하나를 열어 작업 시작'],
  ar_SA: ['المهام', 'استلام المهام المرسلة من المقر', 'افتح واحدة لبدء المهام'],
  pt_BR: ['Missões', 'Receber as missões enviadas pela sede', 'Abra uma para começar as tarefas'],
  id_ID: ['Misi', 'Ambil misi yang dikirim kantor pusat', 'Buka satu untuk memulai tugas'],
  bn_BD: ['মিশন', 'সদর দপ্তরের পাঠানো মিশন আনুন', 'কাজ শুরু করতে একটি খুলুন'],
  bl_BD: ['Mission', 'Sodor doptorer pathano mission anun', 'Kaj shuru korte ekti khulun'],
  af_ZA: ['Missies', 'Kry die missies wat die hoofkantoor gestuur het', 'Maak een oop om die take te begin'],
};
Object.keys(T).forEach((l) => { if (T[l].length !== KEYS.length) throw new Error(l + ' has ' + T[l].length + ' texts, want ' + KEYS.length); });
const TRL = {}; Object.keys(T).forEach((l) => { TRL[l] = {}; KEYS.forEach((k, i) => { TRL[l][k] = T[l][i]; }); });
const LABEL = 'machine (Claude, Anthropic, 2026-12-05), the Missions pill (WO-26) — viewer/tools/trl_batch_2026-12-05_missions.js';
module.exports = { NEW, TRL, LABEL };
