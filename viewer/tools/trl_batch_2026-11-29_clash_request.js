// trl_batch_2026-11-29_clash_request.js — the words of "share a clash to a person" (bim-compiler prompts/MOBILE_PERF.md WO-40): the button on the clash snag preview and the sheet viewer/clash_request.js opens.
// Read by viewer/clash_request.js (_TRL[key], with its own English as the fallback) and viewer/clash_snag.js (ui_clashreq_btn). Applied ONCE by
// `node viewer/tools/trl_add_batch.js viewer/tools/trl_batch_2026-11-29_clash_request.js`, then build_trl.js.
// PROVENANCE: MACHINE translations by Claude (Anthropic), 2026-11-29 — NOT from a published iDempiere language pack; NOT reviewed by speakers.
// en_US/en_GB/en_AU: none (the English is the text). Placeholders {to} {why} stay as they are.
'use strict';
const KEYS = ['ui_clashreq_btn', 'ui_clashreq_title', 'ui_clashreq_prompt', 'ui_clashreq_go', 'ui_clashreq_other', 'ui_clashreq_bad', 'ui_clashreq_nologin', 'ui_clashreq_new', 'ui_clashreq_added',
  'ui_clashreq_send_mail', 'ui_clashreq_send_wa', 'ui_clashreq_wait', 'ui_clashreq_failed'];
const EN = ['To a person', 'Share this clash to a person', 'Their email or WhatsApp number', 'Share and open the thread', 'Share another way',
  'Type an email address, or a phone number with its country code (+ then the digits).', 'Sign in to the ERP on this device to open the Request thread. The link goes out without one.',
  'Request thread opened for {to}.', 'Added to the Request thread of {to}.', 'Send by email', 'Send by WhatsApp', 'Writing the Request…', 'The Request could not be written: {why}. The link goes out without it.'];
const NEW = {}; KEYS.forEach((k, i) => { NEW[k] = { en: EN[i] }; });
const T = {
  ms_MY: ['Kepada seseorang', 'Kongsi pelanggaran ini kepada seseorang', 'E-mel atau nombor WhatsApp mereka', 'Kongsi dan buka urutan', 'Kongsi dengan cara lain',
    'Taip alamat e-mel, atau nombor telefon berserta kod negara (+ kemudian digit).', 'Log masuk ke ERP pada peranti ini untuk membuka urutan Permintaan. Pautan dihantar tanpanya.',
    'Urutan Permintaan dibuka untuk {to}.', 'Ditambah pada urutan Permintaan {to}.', 'Hantar melalui e-mel', 'Hantar melalui WhatsApp', 'Menulis Permintaan…', 'Permintaan tidak dapat ditulis: {why}. Pautan dihantar tanpanya.'],
  de_DE: ['An eine Person', 'Diese Kollision an eine Person senden', 'E-Mail oder WhatsApp-Nummer der Person', 'Senden und Vorgang öffnen', 'Anders teilen',
    'Geben Sie eine E-Mail-Adresse oder eine Telefonnummer mit Landesvorwahl ein (+ und dann die Ziffern).', 'Melden Sie sich auf diesem Gerät im ERP an, um den Anfrage-Vorgang zu öffnen. Der Link geht ohne Vorgang hinaus.',
    'Anfrage-Vorgang für {to} geöffnet.', 'Zum Anfrage-Vorgang von {to} hinzugefügt.', 'Per E-Mail senden', 'Per WhatsApp senden', 'Anfrage wird geschrieben…', 'Die Anfrage konnte nicht geschrieben werden: {why}. Der Link geht ohne sie hinaus.'],
  fr_FR: ['À une personne', 'Partager ce conflit avec une personne', 'Son e-mail ou son numéro WhatsApp', 'Partager et ouvrir le fil', 'Partager autrement',
    'Saisissez une adresse e-mail, ou un numéro de téléphone avec son indicatif de pays (+ puis les chiffres).', 'Connectez-vous à l\'ERP sur cet appareil pour ouvrir le fil de Demande. Le lien part sans fil.',
    'Fil de Demande ouvert pour {to}.', 'Ajouté au fil de Demande de {to}.', 'Envoyer par e-mail', 'Envoyer par WhatsApp', 'Écriture de la Demande…', 'La Demande n\'a pas pu être écrite : {why}. Le lien part sans elle.'],
  es_ES: ['A una persona', 'Compartir este conflicto con una persona', 'Su correo o número de WhatsApp', 'Compartir y abrir el hilo', 'Compartir de otra forma',
    'Escriba un correo electrónico, o un número de teléfono con su prefijo de país (+ y luego los dígitos).', 'Inicie sesión en el ERP en este dispositivo para abrir el hilo de Solicitud. El enlace sale sin hilo.',
    'Hilo de Solicitud abierto para {to}.', 'Añadido al hilo de Solicitud de {to}.', 'Enviar por correo', 'Enviar por WhatsApp', 'Escribiendo la Solicitud…', 'No se pudo escribir la Solicitud: {why}. El enlace sale sin ella.'],
  zh_CN: ['发给某人', '把此冲突分享给某人', '对方的电子邮件或 WhatsApp 号码', '分享并打开对话串', '用其他方式分享',
    '请输入电子邮件地址，或带国家区号的电话号码（+ 加数字）。', '请先在此设备上登录 ERP 以打开请求对话串。链接将不带对话串发出。',
    '已为 {to} 打开请求对话串。', '已添加到 {to} 的请求对话串。', '通过电子邮件发送', '通过 WhatsApp 发送', '正在写入请求…', '无法写入请求：{why}。链接将不带请求发出。'],
  th_TH: ['ถึงบุคคล', 'แชร์การชนกันนี้ถึงบุคคล', 'อีเมลหรือหมายเลข WhatsApp ของเขา', 'แชร์และเปิดเธรด', 'แชร์ด้วยวิธีอื่น',
    'พิมพ์ที่อยู่อีเมล หรือหมายเลขโทรศัพท์พร้อมรหัสประเทศ (+ แล้วตามด้วยตัวเลข)', 'ลงชื่อเข้าใช้ ERP บนอุปกรณ์นี้เพื่อเปิดเธรดคำขอ ลิงก์จะถูกส่งโดยไม่มีเธรด',
    'เปิดเธรดคำขอสำหรับ {to} แล้ว', 'เพิ่มในเธรดคำขอของ {to} แล้ว', 'ส่งทางอีเมล', 'ส่งทาง WhatsApp', 'กำลังเขียนคำขอ…', 'เขียนคำขอไม่ได้: {why} ลิงก์จะถูกส่งโดยไม่มีคำขอ'],
  ja_JP: ['個人へ', 'この干渉を個人に共有', '相手のメールまたは WhatsApp 番号', '共有してスレッドを開く', '別の方法で共有',
    'メールアドレス、または国番号付きの電話番号（+ に続けて数字）を入力してください。', 'この端末で ERP にサインインすると、リクエストのスレッドを開けます。リンクはスレッドなしで送られます。',
    '{to} のリクエストスレッドを開きました。', '{to} のリクエストスレッドに追加しました。', 'メールで送る', 'WhatsApp で送る', 'リクエストを書き込み中…', 'リクエストを書き込めませんでした：{why}。リンクはリクエストなしで送られます。'],
  ko_KR: ['특정인에게', '이 간섭을 특정인에게 공유', '상대의 이메일 또는 WhatsApp 번호', '공유하고 스레드 열기', '다른 방법으로 공유',
    '이메일 주소 또는 국가 번호가 있는 전화번호(+ 다음에 숫자)를 입력하세요.', '이 기기에서 ERP에 로그인해야 요청 스레드를 열 수 있습니다. 링크는 스레드 없이 전송됩니다.',
    '{to}의 요청 스레드를 열었습니다.', '{to}의 요청 스레드에 추가했습니다.', '이메일로 보내기', 'WhatsApp으로 보내기', '요청을 쓰는 중…', '요청을 쓸 수 없습니다: {why}. 링크는 요청 없이 전송됩니다.'],
  ar_SA: ['إلى شخص', 'شارك هذا التعارض مع شخص', 'بريده الإلكتروني أو رقم واتساب', 'شارك وافتح السلسلة', 'شارك بطريقة أخرى',
    'اكتب عنوان بريد إلكتروني، أو رقم هاتف مع رمز الدولة (+ ثم الأرقام).', 'سجّل الدخول إلى ERP على هذا الجهاز لفتح سلسلة الطلب. سيُرسل الرابط بدونها.',
    'فُتحت سلسلة طلب لـ {to}.', 'أُضيف إلى سلسلة طلب {to}.', 'أرسل بالبريد الإلكتروني', 'أرسل عبر واتساب', 'جارٍ كتابة الطلب…', 'تعذّرت كتابة الطلب: {why}. سيُرسل الرابط بدونه.'],
  pt_BR: ['Para uma pessoa', 'Compartilhar este conflito com uma pessoa', 'E-mail ou número de WhatsApp da pessoa', 'Compartilhar e abrir o tópico', 'Compartilhar de outro jeito',
    'Digite um e-mail, ou um telefone com o código do país (+ e depois os dígitos).', 'Entre no ERP neste dispositivo para abrir o tópico de Solicitação. O link sai sem tópico.',
    'Tópico de Solicitação aberto para {to}.', 'Adicionado ao tópico de Solicitação de {to}.', 'Enviar por e-mail', 'Enviar por WhatsApp', 'Gravando a Solicitação…', 'Não foi possível gravar a Solicitação: {why}. O link sai sem ela.'],
  id_ID: ['Ke seseorang', 'Bagikan bentrokan ini ke seseorang', 'Email atau nomor WhatsApp mereka', 'Bagikan dan buka utas', 'Bagikan dengan cara lain',
    'Ketik alamat email, atau nomor telepon dengan kode negara (+ lalu angkanya).', 'Masuk ke ERP di perangkat ini untuk membuka utas Permintaan. Tautan dikirim tanpa utas.',
    'Utas Permintaan dibuka untuk {to}.', 'Ditambahkan ke utas Permintaan {to}.', 'Kirim lewat email', 'Kirim lewat WhatsApp', 'Menulis Permintaan…', 'Permintaan tidak dapat ditulis: {why}. Tautan dikirim tanpa permintaan.'],
  bn_BD: ['একজনকে', 'এই সংঘর্ষ একজনের সঙ্গে শেয়ার করুন', 'তার ইমেইল বা হোয়াটসঅ্যাপ নম্বর', 'শেয়ার করে থ্রেড খুলুন', 'অন্যভাবে শেয়ার করুন',
    'একটি ইমেইল ঠিকানা, অথবা দেশের কোডসহ ফোন নম্বর লিখুন (+ এবং তারপর অঙ্ক)।', 'অনুরোধের থ্রেড খুলতে এই ডিভাইসে ERP-তে সাইন ইন করুন। লিংক থ্রেড ছাড়াই যাবে।',
    '{to}-এর জন্য অনুরোধের থ্রেড খোলা হয়েছে।', '{to}-এর অনুরোধের থ্রেডে যোগ করা হয়েছে।', 'ইমেইলে পাঠান', 'হোয়াটসঅ্যাপে পাঠান', 'অনুরোধ লেখা হচ্ছে…', 'অনুরোধ লেখা যায়নি: {why}। লিংক অনুরোধ ছাড়াই যাবে।'],
  bl_BD: ['Ekjonke', 'Ei songgorsho ekjoner songe share korun', 'Tar email ba WhatsApp nombor', 'Share kore thread khulun', 'Onnobhabe share korun',
    'Ekti email thikana, othoba desher code shoho phone nombor likhun (+ tarpor ongko).', 'Onurodher thread khulte ei device-e ERP-te sign in korun. Link thread chhara jabe.',
    '{to}-er jonno onurodher thread khola hoyeche.', '{to}-er onurodher thread-e jog kora hoyeche.', 'Email-e pathan', 'WhatsApp-e pathan', 'Onurodh lekha hochhe…', 'Onurodh lekha jayni: {why}. Link onurodh chhara jabe.'],
  af_ZA: ['Aan \'n persoon', 'Deel hierdie botsing met \'n persoon', 'Hul e-pos of WhatsApp-nommer', 'Deel en maak die draad oop', 'Deel op \'n ander manier',
    'Tik \'n e-posadres, of \'n foonnommer met sy landkode (+ dan die syfers).', 'Meld by die ERP op hierdie toestel aan om die Versoek-draad oop te maak. Die skakel gaan sonder een uit.',
    'Versoek-draad oopgemaak vir {to}.', 'Bygevoeg tot die Versoek-draad van {to}.', 'Stuur per e-pos', 'Stuur per WhatsApp', 'Skryf die Versoek…', 'Die Versoek kon nie geskryf word nie: {why}. Die skakel gaan sonder dit uit.'],
};
Object.keys(T).forEach((l) => { if (T[l].length !== KEYS.length) throw new Error(l + ' has ' + T[l].length + ' texts, want ' + KEYS.length); });
const TRL = {}; Object.keys(T).forEach((l) => { TRL[l] = {}; KEYS.forEach((k, i) => { TRL[l][k] = T[l][i]; }); });
const LABEL = 'machine (Claude, Anthropic, 2026-11-29), share a clash to a person — viewer/tools/trl_batch_2026-11-29_clash_request.js';
module.exports = { NEW, TRL, LABEL };
