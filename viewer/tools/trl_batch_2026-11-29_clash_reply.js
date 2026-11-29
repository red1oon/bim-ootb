// trl_batch_2026-11-29_clash_reply.js — the words of "Reply" on the clash view (bim-compiler prompts/MOBILE_PERF.md WO-44): the button (viewer/measure.js A._replyButton) and the sheet (viewer/clash_reply.js).
// Read by viewer/clash_reply.js and viewer/measure.js (_TRL[key], with the English in clash_reply.js DEFAULT_MSG as the fallback). Applied ONCE by
// `node viewer/tools/trl_add_batch.js viewer/tools/trl_batch_2026-11-29_clash_reply.js`, then build_trl.js.
// PROVENANCE: MACHINE translations by Claude (Anthropic), 2026-11-29 — NOT from a published iDempiere language pack; NOT reviewed by speakers.
// en_US/en_GB/en_AU: none (the English is the text). The placeholder {why} stays as it is (it is filled with the reason the ledger gave, in the ledger's own words).
'use strict';
const KEYS = ['ui_reply', 'ui_reply_note', 'ui_reply_photo', 'ui_reply_usephoto', 'ui_reply_voice', 'ui_reply_stop', 'ui_reply_send', 'ui_reply_nothing', 'ui_reply_notfound',
  'ui_reply_saved', 'ui_reply_files_sent', 'ui_reply_files_queued', 'ui_reply_err'];
const EN = ['Reply', 'Your answer…', 'Photo', 'Use photo', 'Voice', 'Stop', 'Send', 'Write a note, or add a photo or a voice note, first.',
  'This Request has not reached this device yet. Open the ERP and sync, then reply.', 'Saved to the Request on this device.', 'The photo and voice files were sent to the team.',
  'The photo and voice files go to the team when this phone can reach it.', 'Not saved: {why}'];
const NEW = {}; KEYS.forEach((k, i) => { NEW[k] = { en: EN[i] }; });
const T = {
  ms_MY: ['Balas', 'Jawapan anda…', 'Foto', 'Guna foto', 'Suara', 'Henti', 'Hantar', 'Tulis nota, atau tambah foto atau nota suara, dahulu.',
    'Permintaan ini belum sampai ke peranti ini. Buka ERP dan segerakkan, kemudian balas.', 'Disimpan pada Permintaan di peranti ini.', 'Fail foto dan suara telah dihantar kepada pasukan.',
    'Fail foto dan suara akan dihantar kepada pasukan apabila telefon ini dapat menghubunginya.', 'Tidak disimpan: {why}'],
  de_DE: ['Antworten', 'Ihre Antwort…', 'Foto', 'Foto verwenden', 'Sprache', 'Stopp', 'Senden', 'Schreiben Sie zuerst eine Notiz oder fügen Sie ein Foto oder eine Sprachnotiz hinzu.',
    'Diese Anfrage ist noch nicht auf diesem Gerät angekommen. Öffnen Sie das ERP, synchronisieren Sie und antworten Sie dann.', 'Auf diesem Gerät in der Anfrage gespeichert.', 'Die Foto- und Sprachdateien wurden an das Team gesendet.',
    'Die Foto- und Sprachdateien gehen an das Team, sobald dieses Telefon es erreichen kann.', 'Nicht gespeichert: {why}'],
  fr_FR: ['Répondre', 'Votre réponse…', 'Photo', 'Utiliser la photo', 'Voix', 'Arrêter', 'Envoyer', 'Écrivez d\'abord une note, ou ajoutez une photo ou une note vocale.',
    'Cette demande n\'est pas encore arrivée sur cet appareil. Ouvrez l\'ERP et synchronisez, puis répondez.', 'Enregistré dans la demande sur cet appareil.', 'Les fichiers photo et voix ont été envoyés à l\'équipe.',
    'Les fichiers photo et voix partiront vers l\'équipe dès que ce téléphone pourra la joindre.', 'Non enregistré : {why}'],
  es_ES: ['Responder', 'Su respuesta…', 'Foto', 'Usar foto', 'Voz', 'Detener', 'Enviar', 'Escriba primero una nota, o añada una foto o una nota de voz.',
    'Esta solicitud aún no ha llegado a este dispositivo. Abra el ERP, sincronice y luego responda.', 'Guardado en la solicitud en este dispositivo.', 'Los archivos de foto y voz se enviaron al equipo.',
    'Los archivos de foto y voz irán al equipo cuando este teléfono pueda alcanzarlo.', 'No guardado: {why}'],
  zh_CN: ['回复', '您的回答…', '照片', '使用照片', '语音', '停止', '发送', '请先写一条备注，或添加照片或语音。',
    '此请求尚未到达本设备。请打开 ERP 并同步，然后再回复。', '已保存到本设备上的请求中。', '照片和语音文件已发送给团队。',
    '本手机可以连接团队时，照片和语音文件会发送给团队。', '未保存：{why}'],
  th_TH: ['ตอบกลับ', 'คำตอบของคุณ…', 'รูปถ่าย', 'ใช้รูปนี้', 'เสียง', 'หยุด', 'ส่ง', 'โปรดเขียนบันทึก หรือเพิ่มรูปถ่ายหรือเสียงก่อน',
    'คำขอนี้ยังมาไม่ถึงอุปกรณ์เครื่องนี้ เปิด ERP แล้วซิงก์ จากนั้นจึงตอบกลับ', 'บันทึกลงในคำขอบนอุปกรณ์เครื่องนี้แล้ว', 'ส่งไฟล์รูปถ่ายและเสียงให้ทีมแล้ว',
    'ไฟล์รูปถ่ายและเสียงจะส่งให้ทีมเมื่อโทรศัพท์เครื่องนี้ติดต่อทีมได้', 'ไม่ได้บันทึก: {why}'],
  ja_JP: ['返信', 'あなたの回答…', '写真', '写真を使う', '音声', '停止', '送信', '先にメモを書くか、写真または音声メモを追加してください。',
    'このリクエストはまだこの端末に届いていません。ERP を開いて同期してから返信してください。', 'この端末のリクエストに保存しました。', '写真と音声のファイルをチームに送信しました。',
    '写真と音声のファイルは、この端末がチームに接続できるときにチームへ送られます。', '保存されませんでした: {why}'],
  ko_KR: ['답장', '답변을 입력하세요…', '사진', '사진 사용', '음성', '중지', '보내기', '먼저 메모를 쓰거나 사진 또는 음성 메모를 추가하세요.',
    '이 요청이 아직 이 기기에 도착하지 않았습니다. ERP를 열어 동기화한 다음 답장하세요.', '이 기기의 요청에 저장했습니다.', '사진과 음성 파일을 팀에 보냈습니다.',
    '사진과 음성 파일은 이 휴대폰이 팀에 연결될 수 있을 때 팀으로 전송됩니다.', '저장되지 않음: {why}'],
  ar_SA: ['رد', 'إجابتك…', 'صورة', 'استخدم الصورة', 'صوت', 'إيقاف', 'إرسال', 'اكتب ملاحظة أولاً، أو أضف صورة أو ملاحظة صوتية.',
    'لم يصل هذا الطلب إلى هذا الجهاز بعد. افتح نظام ERP وزامِن، ثم رُدّ.', 'تم الحفظ في الطلب على هذا الجهاز.', 'تم إرسال ملفات الصورة والصوت إلى الفريق.',
    'ستُرسل ملفات الصورة والصوت إلى الفريق عندما يتمكن هذا الهاتف من الوصول إليه.', 'لم يتم الحفظ: {why}'],
  pt_BR: ['Responder', 'Sua resposta…', 'Foto', 'Usar foto', 'Voz', 'Parar', 'Enviar', 'Escreva uma nota, ou adicione uma foto ou uma nota de voz, primeiro.',
    'Esta solicitação ainda não chegou a este dispositivo. Abra o ERP e sincronize, depois responda.', 'Salvo na solicitação neste dispositivo.', 'Os arquivos de foto e voz foram enviados à equipe.',
    'Os arquivos de foto e voz vão para a equipe quando este telefone conseguir alcançá-la.', 'Não salvo: {why}'],
  id_ID: ['Balas', 'Jawaban Anda…', 'Foto', 'Pakai foto', 'Suara', 'Berhenti', 'Kirim', 'Tulis catatan, atau tambahkan foto atau catatan suara, terlebih dahulu.',
    'Permintaan ini belum sampai ke perangkat ini. Buka ERP dan sinkronkan, lalu balas.', 'Disimpan pada Permintaan di perangkat ini.', 'File foto dan suara telah dikirim ke tim.',
    'File foto dan suara akan dikirim ke tim saat ponsel ini dapat menjangkaunya.', 'Tidak disimpan: {why}'],
  bn_BD: ['উত্তর দিন', 'আপনার উত্তর…', 'ছবি', 'ছবি ব্যবহার করুন', 'ভয়েস', 'থামান', 'পাঠান', 'আগে একটি নোট লিখুন, অথবা একটি ছবি বা ভয়েস নোট যোগ করুন।',
    'এই অনুরোধটি এখনও এই ডিভাইসে পৌঁছায়নি। ERP খুলে সিঙ্ক করুন, তারপর উত্তর দিন।', 'এই ডিভাইসে অনুরোধে সংরক্ষণ করা হয়েছে।', 'ছবি ও ভয়েস ফাইল দলকে পাঠানো হয়েছে।',
    'এই ফোন দলের সাথে যোগাযোগ করতে পারলে ছবি ও ভয়েস ফাইল দলের কাছে যাবে।', 'সংরক্ষণ হয়নি: {why}'],
  bl_BD: ['Uttor din', 'Apnar uttor…', 'Chhobi', 'Chhobi bebohar korun', 'Voice', 'Thamun', 'Pathan', 'Age ekta note likhun, othoba ekta chhobi ba voice note jog korun.',
    'Ei onurodhti ekhono ei device-e pouchhayni. ERP khule sync korun, tarpor uttor din.', 'Ei device-e onurodhe save kora hoyeche.', 'Chhobi o voice file doler kachhe pathano hoyeche.',
    'Ei phone doler shathe jogajog korte parle chhobi o voice file doler kachhe jabe.', 'Save hoyni: {why}'],
  af_ZA: ['Antwoord', 'Jou antwoord…', 'Foto', 'Gebruik foto', 'Stem', 'Stop', 'Stuur', 'Skryf eers \'n nota, of voeg \'n foto of \'n stemnota by.',
    'Hierdie versoek het nog nie by hierdie toestel uitgekom nie. Maak die ERP oop en sinkroniseer, antwoord dan.', 'Gestoor in die versoek op hierdie toestel.', 'Die foto- en stemlêers is na die span gestuur.',
    'Die foto- en stemlêers gaan na die span wanneer hierdie foon dit kan bereik.', 'Nie gestoor nie: {why}'],
};
Object.keys(T).forEach((l) => { if (T[l].length !== KEYS.length) throw new Error(l + ' has ' + T[l].length + ' texts, want ' + KEYS.length); });
const TRL = {}; Object.keys(T).forEach((l) => { TRL[l] = {}; KEYS.forEach((k, i) => { TRL[l][k] = T[l][i]; }); });
const LABEL = 'machine (Claude, Anthropic, 2026-11-29), the Reply button and its sheet — viewer/tools/trl_batch_2026-11-29_clash_reply.js';
module.exports = { NEW, TRL, LABEL };
