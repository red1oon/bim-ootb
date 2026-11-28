// trl_batch_2026-11-29_go_there.js — the words of "Go there" (bim-compiler prompts/MOBILE_PERF.md WO-41): the button on the clash view and the sentence viewer/go_there.js builds.
// Read by viewer/go_there.js (_TRL[key], with its own English as the fallback) and viewer/measure.js (ui_gothere). Applied ONCE by
// `node viewer/tools/trl_add_batch.js viewer/tools/trl_batch_2026-11-29_go_there.js`, then build_trl.js.
// PROVENANCE: MACHINE translations by Claude (Anthropic), 2026-11-29 — NOT from a published iDempiere language pack; NOT reviewed by speakers.
// en_US/en_GB/en_AU: none (the English is the text). Placeholders {m} {door} {n} {total} {name} stay as they are; {m} is a plain number written with a decimal point.
'use strict';
const KEYS = ['ui_gothere', 'ui_gothere_door', 'ui_gothere_door_n', 'ui_gothere_nodoor', 'ui_gothere_ahead', 'ui_gothere_behind', 'ui_gothere_left', 'ui_gothere_right', 'ui_gothere_atdoor',
  'ui_gothere_room', 'ui_gothere_room_none', 'ui_gothere_near', 'ui_gothere_at', 'ui_gothere_none', 'ui_gothere_nostorey', 'ui_gothere_route', 'ui_gothere_wait'];
const EN = ['Go there', 'enter by door {door}', 'enter by door {n} of {total}', 'no door known for this room', '{m} m ahead', '{m} m behind the door', '{m} m to the left', '{m} m to the right',
  'right at the door', 'room {name}', 'a room with no name', 'near {name}, {m} m away', 'at {name}', 'no room or named element nearby', 'this model names no level here', 'Show the way', 'Finding the place…'];
const NEW = {}; KEYS.forEach((k, i) => { NEW[k] = { en: EN[i] }; });
const T = {
  ms_MY: ['Pergi ke sana', 'masuk melalui pintu {door}', 'masuk melalui pintu {n} daripada {total}', 'tiada pintu diketahui untuk bilik ini', '{m} m ke hadapan', '{m} m di belakang pintu', '{m} m ke kiri', '{m} m ke kanan',
    'tepat di pintu', 'bilik {name}', 'bilik tanpa nama', 'berhampiran {name}, {m} m', 'di {name}', 'tiada bilik atau unsur bernama berdekatan', 'model ini tidak menamakan aras di sini', 'Tunjuk jalan', 'Mencari tempat…'],
  de_DE: ['Dorthin', 'Eingang über Tür {door}', 'Eingang über Tür {n} von {total}', 'keine Tür für diesen Raum bekannt', '{m} m geradeaus', '{m} m hinter der Tür', '{m} m nach links', '{m} m nach rechts',
    'direkt an der Tür', 'Raum {name}', 'ein Raum ohne Namen', 'nahe {name}, {m} m entfernt', 'bei {name}', 'kein Raum oder benanntes Element in der Nähe', 'dieses Modell benennt hier kein Geschoss', 'Weg zeigen', 'Ort wird gesucht…'],
  fr_FR: ['Y aller', 'entrer par la porte {door}', 'entrer par la porte {n} sur {total}', 'aucune porte connue pour cette pièce', '{m} m devant', '{m} m derrière la porte', '{m} m à gauche', '{m} m à droite',
    'juste à la porte', 'pièce {name}', 'une pièce sans nom', 'près de {name}, à {m} m', 'à {name}', 'aucune pièce ni élément nommé à proximité', 'ce modèle ne nomme aucun niveau ici', 'Montrer le chemin', 'Recherche de l\'endroit…'],
  es_ES: ['Ir allí', 'entrar por la puerta {door}', 'entrar por la puerta {n} de {total}', 'no se conoce ninguna puerta de esta sala', '{m} m al frente', '{m} m detrás de la puerta', '{m} m a la izquierda', '{m} m a la derecha',
    'justo en la puerta', 'sala {name}', 'una sala sin nombre', 'cerca de {name}, a {m} m', 'en {name}', 'ninguna sala ni elemento con nombre cerca', 'este modelo no nombra ningún nivel aquí', 'Mostrar el camino', 'Buscando el lugar…'],
  zh_CN: ['去那里', '从门 {door} 进入', '从第 {n} 扇门（共 {total} 扇）进入', '该房间没有已知的门', '向前 {m} 米', '门后 {m} 米', '向左 {m} 米', '向右 {m} 米',
    '就在门边', '房间 {name}', '一个没有名称的房间', '在 {name} 附近，相距 {m} 米', '在 {name}', '附近没有房间或有名称的构件', '此模型在这里没有标明楼层', '显示路线', '正在查找位置…'],
  th_TH: ['ไปที่นั่น', 'เข้าทางประตู {door}', 'เข้าทางประตูที่ {n} จากทั้งหมด {total}', 'ไม่ทราบประตูของห้องนี้', 'ข้างหน้า {m} ม.', 'หลังประตู {m} ม.', 'ทางซ้าย {m} ม.', 'ทางขวา {m} ม.',
    'ตรงประตูพอดี', 'ห้อง {name}', 'ห้องที่ไม่มีชื่อ', 'ใกล้ {name} ห่าง {m} ม.', 'ที่ {name}', 'ไม่มีห้องหรือองค์ประกอบที่มีชื่อใกล้เคียง', 'แบบจำลองนี้ไม่ระบุชั้นตรงนี้', 'แสดงเส้นทาง', 'กำลังหาตำแหน่ง…'],
  ja_JP: ['現場へ', '{door} のドアから入る', '{total} 枚中 {n} 番目のドアから入る', 'この部屋のドアは不明', '前方 {m} m', 'ドアの後ろ {m} m', '左へ {m} m', '右へ {m} m',
    'ドアのすぐそば', '部屋 {name}', '名前のない部屋', '{name} の近く、{m} m', '{name} に', '近くに部屋も名前のある部材もありません', 'このモデルはここの階を命名していません', '道順を表示', '場所を探しています…'],
  ko_KR: ['거기로 가기', '{door} 문으로 들어가기', '문 {total}개 중 {n}번째로 들어가기', '이 방의 문을 알 수 없음', '앞으로 {m} m', '문 뒤 {m} m', '왼쪽으로 {m} m', '오른쪽으로 {m} m',
    '문 바로 앞', '방 {name}', '이름 없는 방', '{name} 근처, {m} m', '{name}에', '근처에 방이나 이름 있는 부재가 없음', '이 모델은 여기의 층 이름을 정하지 않음', '길 보기', '위치를 찾는 중…'],
  ar_SA: ['اذهب إلى هناك', 'ادخل من الباب {door}', 'ادخل من الباب {n} من {total}', 'لا يوجد باب معروف لهذه الغرفة', '{m} م للأمام', '{m} م خلف الباب', '{m} م إلى اليسار', '{m} م إلى اليمين',
    'عند الباب مباشرة', 'الغرفة {name}', 'غرفة بلا اسم', 'بالقرب من {name}، على بُعد {m} م', 'عند {name}', 'لا توجد غرفة أو عنصر مسمى قريب', 'هذا النموذج لا يسمي أي مستوى هنا', 'أظهر الطريق', 'جارٍ البحث عن المكان…'],
  pt_BR: ['Ir até lá', 'entre pela porta {door}', 'entre pela porta {n} de {total}', 'nenhuma porta conhecida para esta sala', '{m} m à frente', '{m} m atrás da porta', '{m} m à esquerda', '{m} m à direita',
    'bem na porta', 'sala {name}', 'uma sala sem nome', 'perto de {name}, a {m} m', 'em {name}', 'nenhuma sala ou elemento com nome por perto', 'este modelo não nomeia nenhum nível aqui', 'Mostrar o caminho', 'Procurando o lugar…'],
  id_ID: ['Ke sana', 'masuk lewat pintu {door}', 'masuk lewat pintu {n} dari {total}', 'tidak ada pintu yang diketahui untuk ruangan ini', '{m} m ke depan', '{m} m di belakang pintu', '{m} m ke kiri', '{m} m ke kanan',
    'tepat di pintu', 'ruang {name}', 'ruangan tanpa nama', 'dekat {name}, {m} m', 'di {name}', 'tidak ada ruangan atau elemen bernama di dekatnya', 'model ini tidak menamai lantai di sini', 'Tunjukkan jalan', 'Mencari tempat…'],
  bn_BD: ['সেখানে যান', '{door} দরজা দিয়ে ঢুকুন', '{total}টির মধ্যে {n} নম্বর দরজা দিয়ে ঢুকুন', 'এই ঘরের কোনো দরজা জানা নেই', 'সামনে {m} মি', 'দরজার পিছনে {m} মি', 'বামে {m} মি', 'ডানে {m} মি',
    'দরজার ঠিক সামনে', 'ঘর {name}', 'নামহীন একটি ঘর', '{name}-এর কাছে, {m} মি', '{name}-এ', 'কাছে কোনো ঘর বা নামওয়ালা উপাদান নেই', 'এই মডেল এখানকার কোনো তলার নাম দেয় নি', 'পথ দেখান', 'জায়গা খোঁজা হচ্ছে…'],
  bl_BD: ['Shekhane jan', '{door} dorja diye dhukun', '{total}-ti dorjar moddhe {n} nombor dorja diye dhukun', 'ei gharer kono dorja jana nei', 'samne {m} m', 'dorjar pichone {m} m', 'bame {m} m', 'dane {m} m',
    'dorjar thik samne', 'ghor {name}', 'namhin ekti ghor', '{name}-er kachhe, {m} m', '{name}-e', 'kachhe kono ghor ba namoala upadan nei', 'ei model ekhankar kono talar nam dey ni', 'Poth dekhan', 'Jayga khoja hochhe…'],
  af_ZA: ['Gaan soontoe', 'gaan in deur die deur {door}', 'gaan in deur deur {n} van {total}', 'geen deur bekend vir hierdie vertrek nie', '{m} m vorentoe', '{m} m agter die deur', '{m} m links', '{m} m regs',
    'reg by die deur', 'vertrek {name}', '\'n vertrek sonder naam', 'naby {name}, {m} m weg', 'by {name}', 'geen vertrek of benoemde element naby nie', 'hierdie model noem hier geen vlak nie', 'Wys die pad', 'Soek die plek…'],
};
Object.keys(T).forEach((l) => { if (T[l].length !== KEYS.length) throw new Error(l + ' has ' + T[l].length + ' texts, want ' + KEYS.length); });
const TRL = {}; Object.keys(T).forEach((l) => { TRL[l] = {}; KEYS.forEach((k, i) => { TRL[l][k] = T[l][i]; }); });
const LABEL = 'machine (Claude, Anthropic, 2026-11-29), the Go there button and its sentence — viewer/tools/trl_batch_2026-11-29_go_there.js';
module.exports = { NEW, TRL, LABEL };
