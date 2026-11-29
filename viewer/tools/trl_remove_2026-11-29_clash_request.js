#!/usr/bin/env node
// trl_remove_2026-11-29_clash_request.js — ONE-SHOT removal (bim-compiler prompts/MOBILE_PERF.md WO-50): the words of "share a clash to a person" (WO-40, viewer/clash_request.js, deleted by WO-50) and the
// Reply's "not reached this device" line (its refusal is gone: the Reply now writes to the opener's own thread). Removes those keys' base rows from viewer/i18n/ad_message_base.csv and their rows from every
// AD_Message_Trl_<lang>.xml (own + machine); no other row is touched and no id is renumbered (an id is iDempiere's join key; removed ids are simply not reused). Each XML's header comment gains one line saying so.
// Run once:  node viewer/tools/trl_remove_2026-11-29_clash_request.js   then   node viewer/tools/build_trl.js      Read the §TRL_REMOVE lines; exit code is not evidence. Idempotent (a second run removes 0).
'use strict';
const fs = require('fs'), path = require('path');
const T = require('./trl_common');
const KEYS = ['ui_clashreq_btn', 'ui_clashreq_title', 'ui_clashreq_prompt', 'ui_clashreq_go', 'ui_clashreq_other', 'ui_clashreq_bad', 'ui_clashreq_nologin', 'ui_clashreq_new', 'ui_clashreq_added',
  'ui_clashreq_send_mail', 'ui_clashreq_send_wa', 'ui_clashreq_wait', 'ui_clashreq_failed', 'ui_reply_notfound'];
const base = T.readBase(), ids = new Set(base.filter(r => KEYS.includes(r.value)).map(r => r.id));
const kept = base.filter(r => !ids.has(r.id));
fs.writeFileSync(T.CSV, T.writeCsv(kept));
console.log('§TRL_REMOVE csv removed=' + (base.length - kept.length) + ' of keys=' + KEYS.length + ' ids=' + [...ids].sort().join(','));
const NOTE = ' WO-50 (2026-11-29): rows of ' + KEYS.length + ' keys removed (ui_clashreq_* and ui_reply_notfound: the "To a person" share was deleted) — viewer/tools/trl_remove_2026-11-29_clash_request.js.';
let files = 0, rows = 0;
T.SOURCES.forEach(src => T.LOCALES.forEach(lang => {
  const f = T.xmlFile(lang, src); if (!fs.existsSync(f)) return;
  const text = fs.readFileSync(f, 'utf8'), x = T.parseTrlXml(text), left = x.rows.filter(r => !ids.has(r.id));
  if (left.length === x.rows.length) return;
  const m = text.match(/<!--([\s\S]*?)-->/), comment = (m ? m[1] : '') + (m && m[1].indexOf(NOTE.trim()) >= 0 ? '' : NOTE);
  fs.writeFileSync(f, T.writeTrlXml(x.language, comment, left, x.table)); files++; rows += x.rows.length - left.length;
}));
console.log('§TRL_REMOVE xml files=' + files + ' rows_removed=' + rows);
