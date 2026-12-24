// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ad_breadcrumb.js — the window's path row, its record link and Record Info, as legacy has them (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-BREADCRUMB;
//   Witness W-LF-WINDOW, erp/tests/witness_lf_window.js). Pure rules: state in, texts out; the page (idempiere.html) draws them for whatever window is open.
//   Ports, org.adempiere.ui.zk/WEB-INF/src/org/adempiere/webui: adwindow/BreadCrumb.java (the row :123-155, setStatusDB :463-485, the click :323-335),
//   adwindow/CompositeADTabbox.updateBreadCrumb :789-868 (the path and the links to the tabs beside it), window/WRecordInfo.java (title :413, text :297-345),
//   window/RecordTimeLinePanel.java (the cards :97-213, :228-441); org.adempiere.base: DataStatusEvent.getMessage :249-267, GridTab.updateDataStatusEventProperties :2445-2478,
//   Language.getDateTimeFormat :565-570 (DateFormat MEDIUM date, LONG time).
(function (root) {
  'use strict';
  // text — DataStatusEvent.getMessage, then AbstractADWindowContent.dataStatusChanged :1967-1968 (a query is active), then BreadCrumb.setStatusDB :471-472.
  //   s = { inserting, changed, autoSave (default true), row (0-based; -1 with no rows), total, queryActive }
  function text(s) {
    var t = (s.inserting ? '+' : '') + (s.changed ? (s.autoSave === false ? '?' : '*') : ' ') + (s.total === 0 ? s.row : s.row + 1) + '/' + s.total;
    if (s.queryActive) t = '[ ' + t + ' ]';
    return t.indexOf('-1/0') >= 0 ? t.replace('-1/0', '0/0') : t;
  }
  // nav — setStatusDB :477-480: First and Previous while a row comes before, Next and Last while one follows.
  function nav(s) { var b = s.row > 0, a = s.total > s.row + 1; return { First: b, Previous: b, Next: a, Last: a }; }
  // The four buttons around the link: [name, AD_Message of the tooltip, accelerator] (BreadCrumb :127-154).
  var BUTTONS = [['First', 'First', 'Alt+Home'], ['Previous', 'Previous', 'Alt+Left'], ['Next', 'Next', 'Alt+Right'], ['Last', 'Last', 'Alt+End']];
  function tooltip(b, msg) { return msg(b[1], b[1]) + '    ' + b[2]; }
  // paths — updateBreadCrumb :793-813: each parent (the nearest earlier tab one level up, repeated) as a link, then the open tab.
  function paths(tabs, idx) {
    var out = [], lvl = tabs[idx].tabLevel || 0, i;
    for (i = idx - 1; i >= 0; i--) if ((tabs[i].tabLevel || 0) === lvl - 1) { out.unshift({ label: tabs[i].name, index: i, link: true }); lvl = tabs[i].tabLevel || 0; }
    out.push({ label: tabs[idx].name, index: idx, link: false });
    return out;
  }
  // links — updateBreadCrumb :817-868: the other tabs of the open tab's level (under the same parent), those whose display logic holds. shown(i) -> boolean.
  function links(tabs, idx, shown) {
    var out = [], lvl = tabs[idx].tabLevel || 0, parent = 0, i, ok = function (j) { return !shown || shown(j) !== false; };
    if (lvl > 1) for (i = idx - 1; i > 0; i--) if ((tabs[i].tabLevel || 0) === lvl - 1) { parent = i; break; }
    if (lvl === 0) { for (i = 0; i < tabs.length; i++) if (i !== idx && (tabs[i].tabLevel || 0) === 0 && ok(i)) out.push({ label: tabs[i].name, index: i }); }
    else for (i = parent + 1; i < tabs.length; i++) { if (i === idx) continue; var l = tabs[i].tabLevel || 0; if (l === lvl) { if (ok(i)) out.push({ label: tabs[i].name, index: i }); } else if (l < lvl) break; }
    return out;
  }
  // canOpen — BreadCrumb.onEvent :324-327 with MRole.isShowPreference :2590 (preference type not None). showLog — WRecordInfo :416 (Client only).
  function canOpen(o) { return o.createdBy != null && String(o.preferenceType || '').toUpperCase() !== 'N'; }
  function showLog(preferenceType) { return String(preferenceType || '').toUpperCase() === 'C'; }
  function title(who, txt, tableName) { return who + txt + ' - ' + tableName; }
  // info — WRecordInfo.dynInit :297-345 over GridTab.updateDataStatusEventProperties. o = { createdBy, createdByName, created, updatedBy, updatedByName, updated,
  //   tableName, keyColumn, recordId, parents: [[column, value]], uuColumn, uu, labelCreatedBy, labelUpdatedBy }; created / updated already as shown texts.
  function info(o) {
    var s = ' ' + o.labelCreatedBy + ': ' + o.createdByName + ' - ' + o.created + '\n';
    if (String(o.createdRaw) !== String(o.updatedRaw) || String(o.createdBy) !== String(o.updatedBy)) s += ' ' + o.labelUpdatedBy + ': ' + (String(o.createdBy) !== String(o.updatedBy) ? o.updatedByName : o.createdByName) + ' - ' + o.updated + '\n';
    var inf = o.tableName;
    if (o.keyColumn) inf += '\n ' + o.keyColumn + '=' + o.recordId;
    else (o.parents || []).forEach(function (p, i) { inf += (i === 0 ? '\n ' : ' - ') + p[0] + '=' + p[1]; });
    s += '\n ' + inf;
    if (o.uu != null && o.uu !== '') { var u = o.uuColumn + '=' + o.uu; if (s.indexOf(u) < 0) s += '\n ' + u; }
    return s;
  }
  // timeline — RecordTimeLinePanel.render :122-213. entries = the record's change-log rows OLDEST first ({ opId, column, old, new, actor, ts }); one card per opId (legacy: per trxName).
  //   h = { header(column) -> the tab's shown field header or null, show(column, v) -> text, user(id) -> name, time(ts) -> text, msg(value, en),
  //         actionName(docAction) -> name, reversedName, windowName, tabName, tabLevel, createdBy, created }.   Returns [{ user, html, time }], newest first.
  var TO_ACTION = { CO: 'CO', AP: 'AP', VO: 'VO', RE: 'RA', NA: 'RJ', CL: 'CL', IN: 'IN' };   // buildDocActionMessage :392-411 (to-status -> action)
  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function timeline(entries, h) {
    var cards = [], rows = (entries || []).slice().reverse(), cols = null, chg = null, cur = null, dsOld = null, dsNew = null, when = null, who = null;
    var card = function (ts, html, userId) { cards.push({ user: h.user(userId), html: html, time: h.time(ts) }); };
    var flush = function () {
      if (dsOld != null && dsNew != null) {
        var a = TO_ACTION[dsNew] || null;
        if (dsNew === 'IP') a = dsOld === 'CO' ? 'RE' : (dsOld === 'DR' || dsOld === 'IN') ? 'PR' : null;
        if (a) card(when, '<i>' + esc(a === 'RA' || a === 'RC' ? h.reversedName : h.actionName(a)) + '</i> ' + esc(h.windowName), who);
      } else if (cols && cols.length) {
        var sb = ' ' + esc(h.msg('Updated', 'Updated')) + ' ';
        cols.forEach(function (c, i) {
          if (i > 0) sb += (i + 1 === cols.length) ? ' ' + esc(String(h.msg('AND', 'and')).toLowerCase()) + ' ' : ', ';
          sb += '<i>' + esc(c.header) + ' (' + esc(c.old != null ? h.show(c.column, c.old) : '') + ' &gt; ' + esc(c['new'] != null ? h.show(c.column, c['new']) : '') + ')</i>';
        });
        card(when, sb, who);
      }
    };
    var take = function (e, first) {
      var c = String(e.column);
      if (c === 'DocAction') return false;
      if (c === 'DocStatus') { if (first) { if (dsOld == null) dsOld = e.old; dsNew = e['new']; } else { if (dsNew == null) dsNew = e['new']; dsOld = e.old; } }
      else { var hd = h.header(c); if (hd != null) cols.push({ column: c, header: hd, old: e.old, 'new': e['new'] }); }
      return true;
    };
    rows.forEach(function (e) {
      if (cols == null) cols = [];
      if (cur == null || cur === e.opId) { if (cur == null) cur = e.opId; if (!take(e, false)) return; }
      else { flush(); cur = e.opId; dsOld = null; dsNew = null; cols = []; if (!take(e, true)) return; }
      who = e.actor; when = e.ts;
    });
    flush();
    if (h.createdBy != null) card(h.created, ' ' + esc(h.msg('Created', 'Created')) + ' ' + esc(h.tabLevel ? h.tabName : h.windowName), h.createdBy);
    return cards;
  }
  function cardHtml(c) { return '<div class="help-content">\n<strong>' + esc(c.user) + '</strong> ' + c.html + '<div>&nbsp;</div><div>' + esc(c.time) + '</div></div>'; }
  // dateTime — Language.getDateTimeFormat for en_US: "MMM d, y, h:mm:ss a z" (Java 17). v = the stored wall-clock text "yyyy-MM-dd HH:mm:ss" (the device is the server) or epoch ms.
  //   The zone's short name is Java's own (TimeZone.getDisplayName(daylight, SHORT, Locale.US)), EXTRACTED from the pilot's JDK 17 for every zone the browser knows: "name" or "standard/daylight".
  var TZ = {"GMT":["Africa/Abidjan","Africa/Bamako","Africa/Banjul","Africa/Bissau","Africa/Conakry","Africa/Dakar","Africa/Freetown","Africa/Lome","Africa/Monrovia","Africa/Nouakchott","Africa/Ouagadougou","Africa/Sao_Tome","America/Danmarkshavn","Atlantic/Reykjavik","Atlantic/St_Helena"],"GMT/GHST":["Africa/Accra"],"EAT/EAST":["Africa/Addis_Ababa","Africa/Asmera","Africa/Dar_es_Salaam","Africa/Djibouti","Africa/Kampala","Africa/Mogadishu","Africa/Nairobi","Indian/Antananarivo","Indian/Comoro","Indian/Mayotte"],"CET/CEST":["Africa/Algiers","Africa/Ceuta","Africa/Tunis","Arctic/Longyearbyen","Europe/Amsterdam","Europe/Andorra","Europe/Belgrade","Europe/Berlin","Europe/Bratislava","Europe/Brussels","Europe/Budapest","Europe/Busingen","Europe/Copenhagen","Europe/Gibraltar","Europe/Ljubljana","Europe/Luxembourg","Europe/Madrid","Europe/Malta","Europe/Monaco","Europe/Oslo","Europe/Paris","Europe/Podgorica","Europe/Prague","Europe/Rome","Europe/San_Marino","Europe/Sarajevo","Europe/Skopje","Europe/Stockholm","Europe/Tirane","Europe/Vaduz","Europe/Vatican","Europe/Vienna","Europe/Warsaw","Europe/Zagreb","Europe/Zurich"],"WAT/WAST":["Africa/Bangui","Africa/Brazzaville","Africa/Douala","Africa/Kinshasa","Africa/Lagos","Africa/Libreville","Africa/Luanda","Africa/Malabo","Africa/Ndjamena","Africa/Niamey","Africa/Porto-Novo"],"CAT/CAST":["Africa/Blantyre","Africa/Bujumbura","Africa/Gaborone","Africa/Harare","Africa/Juba","Africa/Khartoum","Africa/Kigali","Africa/Lubumbashi","Africa/Lusaka","Africa/Maputo"],"EET/EEST":["Africa/Cairo","Africa/Tripoli","Asia/Amman","Asia/Beirut","Asia/Damascus","Asia/Famagusta","Asia/Gaza","Asia/Hebron","Asia/Nicosia","Europe/Athens","Europe/Bucharest","Europe/Chisinau","Europe/Helsinki","Europe/Kaliningrad","Europe/Kiev","Europe/Mariehamn","Europe/Riga","Europe/Sofia","Europe/Tallinn","Europe/Vilnius"],"WET/WEST":["Africa/Casablanca","Africa/El_Aaiun","Atlantic/Canary","Atlantic/Faeroe","Atlantic/Madeira","Europe/Lisbon"],"SAST":["Africa/Johannesburg","Africa/Maseru","Africa/Mbabane"],"CAT/WAT":["Africa/Windhoek"],"HAST/HADT":["America/Adak"],"AKST/AKDT":["America/Anchorage","America/Juneau","America/Metlakatla","America/Nome","America/Sitka","America/Yakutat"],"AST/ADT":["America/Anguilla","America/Antigua","America/Aruba","America/Barbados","America/Blanc-Sablon","America/Curacao","America/Dominica","America/Glace_Bay","America/Goose_Bay","America/Grenada","America/Guadeloupe","America/Halifax","America/Kralendijk","America/Lower_Princes","America/Marigot","America/Martinique","America/Moncton","America/Montserrat","America/Port_of_Spain","America/Puerto_Rico","America/Santo_Domingo","America/St_Barthelemy","America/St_Kitts","America/St_Lucia","America/St_Thomas","America/St_Vincent","America/Thule","America/Tortola","Asia/Aden","Asia/Baghdad","Asia/Bahrain","Asia/Kuwait","Asia/Qatar","Asia/Riyadh","Atlantic/Bermuda"],"BRT/BRST":["America/Araguaina","America/Bahia","America/Belem","America/Fortaleza","America/Maceio","America/Recife","America/Santarem","America/Sao_Paulo"],"ART/ARST":["America/Argentina/La_Rioja","America/Argentina/Rio_Gallegos","America/Argentina/Salta","America/Argentina/San_Juan","America/Argentina/San_Luis","America/Argentina/Tucuman","America/Argentina/Ushuaia","America/Buenos_Aires","America/Catamarca","America/Cordoba","America/Jujuy","America/Mendoza"],"PYT/PYST":["America/Asuncion"],"CST/CDT":["America/Bahia_Banderas","America/Belize","America/Chicago","America/Chihuahua","America/Costa_Rica","America/El_Salvador","America/Guatemala","America/Havana","America/Indiana/Knox","America/Indiana/Tell_City","America/Managua","America/Matamoros","America/Menominee","America/Merida","America/Mexico_City","America/Monterrey","America/North_Dakota/Beulah","America/North_Dakota/Center","America/North_Dakota/New_Salem","America/Ojinaga","America/Rankin_Inlet","America/Regina","America/Resolute","America/Swift_Current","America/Tegucigalpa","America/Winnipeg","Asia/Macau","Asia/Shanghai","Asia/Taipei"],"AMT/AMST":["America/Boa_Vista","America/Campo_Grande","America/Cuiaba","America/Manaus","America/Porto_Velho","Asia/Yerevan"],"COT/COST":["America/Bogota"],"MST/MDT":["America/Boise","America/Cambridge_Bay","America/Ciudad_Juarez","America/Creston","America/Dawson","America/Dawson_Creek","America/Denver","America/Edmonton","America/Fort_Nelson","America/Hermosillo","America/Inuvik","America/Mazatlan","America/Phoenix","America/Whitehorse"],"EST/EDT":["America/Cancun","America/Cayman","America/Coral_Harbour","America/Detroit","America/Grand_Turk","America/Indiana/Marengo","America/Indiana/Petersburg","America/Indiana/Vevay","America/Indiana/Vincennes","America/Indiana/Winamac","America/Indianapolis","America/Iqaluit","America/Jamaica","America/Kentucky/Monticello","America/Louisville","America/Nassau","America/New_York","America/Panama","America/Port-au-Prince","America/Toronto"],"VET/VEST":["America/Caracas"],"GFT/GFST":["America/Cayenne"],"ACT/ACST":["America/Eirunepe","America/Rio_Branco"],"WGT/WGST":["America/Godthab"],"ECT/ECST":["America/Guayaquil"],"GYT/GYST":["America/Guyana"],"BOT/BOST":["America/La_Paz"],"PET/PEST":["America/Lima"],"PST/PDT":["America/Los_Angeles","America/Tijuana","America/Vancouver","Asia/Manila","Pacific/Pitcairn"],"PMST/PMDT":["America/Miquelon"],"UYT/UYST":["America/Montevideo"],"FNT/FNST":["America/Noronha"],"SRT/SRST":["America/Paramaribo"],"GMT-03:00":["America/Punta_Arenas"],"CLT/CLST":["America/Santiago","Antarctica/Palmer"],"EGT/EGST":["America/Scoresbysund"],"NST/NDT":["America/St_Johns"],"AWST/AWDT":["Antarctica/Casey","Australia/Perth"],"DAVT/DAVST":["Antarctica/Davis"],"DDUT/DDUST":["Antarctica/DumontDUrville"],"AEST/AEDT":["Antarctica/Macquarie","Australia/Brisbane","Australia/Hobart","Australia/Lindeman","Australia/Melbourne","Australia/Sydney"],"MAWT/MAWST":["Antarctica/Mawson"],"NZST/NZDT":["Antarctica/McMurdo","Pacific/Auckland"],"ROTT/ROTST":["Antarctica/Rothera"],"SYOT/SYOST":["Antarctica/Syowa"],"GMT/CEST":["Antarctica/Troll"],"VOST/VOSST":["Antarctica/Vostok"],"ALMT/ALMST":["Asia/Almaty"],"ANAT/ANAST":["Asia/Anadyr"],"AQTT/AQTST":["Asia/Aqtau","Asia/Aqtobe"],"TMT/TMST":["Asia/Ashgabat"],"GMT+05:00":["Asia/Atyrau"],"AZT/AZST":["Asia/Baku"],"ICT/ICST":["Asia/Bangkok","Asia/Phnom_Penh","Asia/Saigon","Asia/Vientiane"],"GMT+07:00":["Asia/Barnaul","Asia/Tomsk"],"KGT/KGST":["Asia/Bishkek"],"BNT/BNST":["Asia/Brunei"],"IST/IDT":["Asia/Calcutta","Asia/Colombo","Asia/Jerusalem"],"YAKT/YAKST":["Asia/Chita","Asia/Khandyga","Asia/Yakutsk"],"CHOT/CHOST":["Asia/Choibalsan"],"BDT/BDST":["Asia/Dhaka"],"TLT/TLST":["Asia/Dili"],"GST/GDT":["Asia/Dubai","Asia/Muscat","Atlantic/South_Georgia"],"TJT/TJST":["Asia/Dushanbe"],"HKT/HKST":["Asia/Hong_Kong"],"HOVT/HOVST":["Asia/Hovd"],"IRKT/IRKST":["Asia/Irkutsk"],"WIB/WIST":["Asia/Jakarta","Asia/Pontianak"],"WIT/EIST":["Asia/Jayapura"],"AFT/AFST":["Asia/Kabul"],"PETT/PETST":["Asia/Kamchatka"],"PKT/PKST":["Asia/Karachi"],"NPT/NPST":["Asia/Katmandu"],"KRAT/KRAST":["Asia/Krasnoyarsk","Asia/Novokuznetsk"],"MYT/MYST":["Asia/Kuala_Lumpur","Asia/Kuching"],"MAGT/MAGST":["Asia/Magadan"],"WITA/CIST":["Asia/Makassar"],"NOVT/NOVST":["Asia/Novosibirsk"],"OMST/OMSST":["Asia/Omsk"],"ORAT/ORAST":["Asia/Oral"],"KST/KDT":["Asia/Pyongyang","Asia/Seoul"],"QOST/QOSST":["Asia/Qostanay"],"QYZT/QYZST":["Asia/Qyzylorda"],"MMT/MMST":["Asia/Rangoon"],"SAKT/SAKST":["Asia/Sakhalin"],"UZT/UZST":["Asia/Samarkand","Asia/Tashkent"],"SGT/SGST":["Asia/Singapore"],"SRET/SREDT":["Asia/Srednekolymsk"],"GET/GEST":["Asia/Tbilisi"],"IRST/IRDT":["Asia/Tehran"],"BTT/BTST":["Asia/Thimphu"],"JST/JDT":["Asia/Tokyo"],"ULAT/ULAST":["Asia/Ulaanbaatar"],"XJT/XJDT":["Asia/Urumqi"],"VLAT/VLAST":["Asia/Ust-Nera","Asia/Vladivostok"],"YEKT/YEKST":["Asia/Yekaterinburg"],"AZOT/AZOST":["Atlantic/Azores"],"CVT/CVST":["Atlantic/Cape_Verde"],"FKT/FKST":["Atlantic/Stanley"],"ACST/ACDT":["Australia/Adelaide","Australia/Broken_Hill","Australia/Darwin"],"ACWST/ACWDT":["Australia/Eucla"],"LHST/LHDT":["Australia/Lord_Howe"],"GMT+04:00":["Europe/Astrakhan","Europe/Saratov","Europe/Ulyanovsk"],"GMT/IST":["Europe/Dublin"],"GMT/BST":["Europe/Guernsey","Europe/Isle_of_Man","Europe/Jersey","Europe/London"],"TRT/TRST":["Europe/Istanbul"],"MSK/MSD":["Europe/Kirov","Europe/Minsk","Europe/Moscow","Europe/Simferopol","Europe/Volgograd"],"SAMT/SAMST":["Europe/Samara"],"IOT/IOST":["Indian/Chagos"],"CXT/CXST":["Indian/Christmas"],"CCT/CCST":["Indian/Cocos"],"TFT/TFST":["Indian/Kerguelen"],"SCT/SCST":["Indian/Mahe"],"MVT/MVST":["Indian/Maldives"],"MUT/MUST":["Indian/Mauritius"],"RET/REST":["Indian/Reunion"],"WSST/WSDT":["Pacific/Apia"],"BST":["Pacific/Bougainville"],"CHAST/CHADT":["Pacific/Chatham"],"EAST/EASST":["Pacific/Easter"],"VUT/VUST":["Pacific/Efate"],"PHOT/PHOST":["Pacific/Enderbury"],"TKT/TKST":["Pacific/Fakaofo"],"FJT/FJST":["Pacific/Fiji"],"TVT/TVST":["Pacific/Funafuti"],"GALT/GALST":["Pacific/Galapagos"],"GAMT/GAMST":["Pacific/Gambier"],"SBT/SBST":["Pacific/Guadalcanal"],"ChST/ChDT":["Pacific/Guam","Pacific/Saipan"],"HST/HDT":["Pacific/Honolulu"],"LINT/LINST":["Pacific/Kiritimati"],"KOST/KOSST":["Pacific/Kosrae"],"MHT/MHST":["Pacific/Kwajalein","Pacific/Majuro"],"MART/MARST":["Pacific/Marquesas"],"SST/SDT":["Pacific/Midway","Pacific/Pago_Pago"],"NRT/NRST":["Pacific/Nauru"],"NUT/NUST":["Pacific/Niue"],"NFT/NFST":["Pacific/Norfolk"],"NCT/NCST":["Pacific/Noumea"],"PWT/PWST":["Pacific/Palau"],"PONT/PONST":["Pacific/Ponape"],"PGT/PGST":["Pacific/Port_Moresby"],"CKT/CKHST":["Pacific/Rarotonga"],"TAHT/TAHST":["Pacific/Tahiti"],"GILT/GILST":["Pacific/Tarawa"],"TOT/TOST":["Pacific/Tongatapu"],"CHUT/CHUST":["Pacific/Truk"],"WAKT/WAKST":["Pacific/Wake"],"WFT/WFST":["Pacific/Wallis"],"UTC":["UTC"]};
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], _zone = null;
  function zoneNames(id) { if (_zone && _zone[0] === id) return _zone[1]; var k, n = null; for (k in TZ) if (TZ[k].indexOf(id) >= 0) { n = k.split('/'); break; } _zone = [id, n]; return n; }
  function dateTime(v, zoneId) {
    if (v == null || v === '') return '';
    var d, m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d):(\d\d)/.exec(String(v));
    if (m) d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]); else if (isFinite(Number(v))) d = new Date(Number(v) < 1e12 ? Number(v) * 1000 : Number(v)); else return String(v);
    if (isNaN(d.getTime())) return String(v);
    var id = zoneId || (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC'), n = zoneNames(id), y = d.getFullYear();
    var std = Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset()), dst = d.getTimezoneOffset() < std;
    var z = n ? (dst && n[1] ? n[1] : n[0]) : id, hh = d.getHours(), p2 = function (x) { return (x < 10 ? '0' : '') + x; };
    return MON[d.getMonth()] + ' ' + d.getDate() + ', ' + y + ', ' + (hh % 12 || 12) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + ' ' + (hh < 12 ? 'AM' : 'PM') + ' ' + z;
  }
  // logValue — how a change-log value is shown: WRecordInfo.addLine :487-597 (and RecordTimeLinePanel :268-347, whose plain Date uses the date-only format).
  //   ref = the AD_Reference_ID of the column; h = { yes, no (AD_Message Y / N), lookup(v) -> name or null, dateOnly: true on the Time Line }. A value legacy cannot parse stays as stored.
  var REF = { Integer: 11, Amount: 12, Date: 15, DateTime: 16, List: 17, Table: 18, TableDir: 19, YesNo: 20, Number: 22, Quantity: 29, Search: 30, Payment: 36, CostPrice: 37 };
  function decimal(v, minFrac, maxFrac) {   // DecimalFormat of DisplayType.getNumberFormat :674-730 for en_US: groups of three, at least minFrac and at most maxFrac decimals
    var m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(v).trim()); if (!m) return null;
    var fr = (m[3] || '').replace(/0+$/, ''); if (fr.length > maxFrac) return Number(v).toLocaleString('en-US', { minimumFractionDigits: minFrac, maximumFractionDigits: maxFrac });
    while (fr.length < minFrac) fr += '0';
    var ip = m[2].replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (m[1] && /[1-9]/.test(m[2] + fr) ? '-' : '') + ip + (fr ? '.' + fr : '');
  }
  function logValue(ref, v, h) {
    if (v == null) return ''; var s = String(v), r = Number(ref), x;
    if (r === REF.YesNo) return (s === 'true' || s === 'Y') ? h.yes : h.no;
    if (r === REF.Amount) return (x = decimal(s, 2, 12)) != null ? x : s;
    if (r === REF.Integer) return /^-?\d+$/.test(s) ? decimal(s, 0, 0) : s;
    if (r === REF.Number || r === REF.CostPrice || r === REF.Quantity) return (x = decimal(s, 1, 12)) != null ? x : s;
    if (r === REF.Date || r === REF.DateTime) { if (!/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d/.test(s)) return s; x = dateTime(s); return r === REF.Date && h.dateOnly ? x.split(', ').slice(0, 2).join(', ') : x; }
    if (r === REF.List || r === REF.Payment || r === REF.Table || r === REF.TableDir || r === REF.Search) { x = h.lookup ? h.lookup(s) : null; return x != null && x !== '' ? String(x) : s; }
    return s;
  }
  var api = { logValue: logValue, text: text, nav: nav, BUTTONS: BUTTONS, tooltip: tooltip, paths: paths, links: links, canOpen: canOpen, showLog: showLog, title: title, info: info, timeline: timeline, cardHtml: cardHtml, dateTime: dateTime, zoneNames: zoneNames };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AdBreadCrumb = api;
})(typeof window !== 'undefined' ? window : globalThis);
