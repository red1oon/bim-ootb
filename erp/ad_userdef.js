// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
//
// ad_userdef.js - a window as its user, role or organisation customised it: AD_UserDef_Win / AD_UserDef_Tab / AD_UserDef_Field over the dictionary's values (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-SHELL open list (f); Witness: W-LF-SHELL U1, U2).
//   which one     MUserDefWin.getBestMatch (MUserDefWin.java:134-226)
//   what it says  GridWindowVO.java:224-233, GridTabVO.java:360-398, GridFieldVO.java:118-204: a value only where the row has one (text and Yes-No: not null; number: > 0)
// PURE over q(sql) -> rows with lower-case names; apply() changes the window model of ad_parser.getWindow in place, before anything is drawn. A new customised value is one line in the tables below.
// Not read here: values our model has no place for yet (DisplayLength, SortNo, VFormat, Placeholder, styles, chart, dashboard, IsAutocomplete, IsHtml, IsHighVolume, the lookup switches, the tab's process).
(function (global) {
  'use strict';
  var WIN = { name: 'name', description: 'description', help: 'help' };
  // T text · B Yes-No · N number > 0
  var TAB = { name: ['name', 'T1'], displaylogic: ['displayLogic', 'T'], isreadonly: ['isReadOnly', 'B'], readonlylogic: ['readOnlyLogic', 'T'], description: ['description', 'T'], help: ['help', 'T'], issinglerow: ['isSingleRow', 'B'], orderbyclause: ['orderByClause', 'T1'] };
  var FIELD = { name: ['name', 'T'], description: ['description', 'T'], help: ['help', 'T'], displaylogic: ['displayLogic', 'T'], defaultvalue: ['defaultValue', 'T'], isdisplayed: ['isDisplayed', 'B'], isreadonly: ['isReadOnly', 'B'], isupdateable: ['isUpdateable', 'B'],
    isalwaysupdateable: ['isAlwaysUpdateable', 'B'], readonlylogic: ['readOnlyLogic', 'T'], mandatorylogic: ['mandatoryLogic', 'T'], ad_reference_id: ['referenceId', 'N'], ad_reference_value_id: ['referenceValueId', 'N'], ismandatory: ['isMandatory', 'B'],
    xposition: ['xPosition', 'N'], columnspan: ['columnSpan', 'N'], numlines: ['numLines', 'N'], istoolbarbutton: ['toolbarButton', 'T'], seqno: ['seqNo', 'N'], isdisplayedgrid: ['isDisplayedGrid', 'B'], seqnogrid: ['seqNoGrid', 'N'], ad_val_rule_id: ['valRuleId', 'N'] };
  function put(o, row, table) { var n = 0; Object.keys(table).forEach(function (c) { var v = row[c], t = table[c]; if (v == null || v === '' && t[1] !== 'T' || t[1] === 'T1' && !String(v).trim() || t[1] === 'N' && !(Number(v) > 0)) return; o[t[0]] = t[1] === 'B' ? v === 'Y' : t[1] === 'N' ? Number(v) : v; n++; }); return n; }
  // the customisation that counts for this session, or null. s = { client, org, role, user, lang }
  function bestMatch(rows, s) {
    var best = null, top = -1; rows.forEach(function (r) {
      if (r.ad_language && r.ad_language !== s.lang) return; var w = 0, named = [[r.ad_user_id, s.user, 4], [r.ad_role_id, s.role, 2], [r.ad_org_id, s.org, 1]];
      for (var i = 0; i < named.length; i++) if (Number(named[i][0])) { if (Number(named[i][0]) !== Number(named[i][1])) return; w += named[i][2]; }
      if (r.ad_language && String(r.ad_language).toLowerCase() === String(s.lang).toLowerCase()) w += 8; if (w > top) { top = w; best = r; } });
    return best;
  }
  function apply(win, q, s) {   // -> { id, tabs, fields } what was changed, or null
    var of; try { of = q("SELECT * FROM ad_userdef_win WHERE isactive='Y' AND ad_window_id=" + Number(win.id) + ' AND ad_client_id=' + Number(s.client) + ' ORDER BY ad_userdef_win_id'); } catch (e) { return null; }
    var w = of && of.length ? bestMatch(of, s) : null; if (!w) return null; var done = { id: w.ad_userdef_win_id, tabs: 0, fields: 0 };
    Object.keys(WIN).forEach(function (c) { if (w[c] != null) win[WIN[c]] = w[c]; });
    q("SELECT * FROM ad_userdef_tab WHERE isactive='Y' AND ad_userdef_win_id=" + Number(w.ad_userdef_win_id)).forEach(function (t) {
      var tab = (win.tabs || []).filter(function (x) { return Number(x.id) === Number(t.ad_tab_id); })[0]; if (!tab) return; done.tabs++; put(tab, t, TAB);
      if (t.whereclause != null && String(t.whereclause).trim()) tab.whereClause = (tab.whereClause ? tab.whereClause + ' AND' : '') + ' (' + t.whereclause + ')';   // GridTabVO.java:389-394
      var by = {}; q("SELECT * FROM ad_userdef_field WHERE isactive='Y' AND ad_userdef_tab_id=" + Number(t.ad_userdef_tab_id)).forEach(function (f) { by[Number(f.ad_field_id)] = f; });
      tab.fields.forEach(function (f) { var u = by[Number(f.id)]; if (!u) return; done.fields++; put(f, u, FIELD); if (u.ad_reference_id > 0 && global.ADParser && global.ADParser.REF_TYPES) f.referenceType = global.ADParser.REF_TYPES[f.referenceId] || 'string';
        if (Number(u.ad_fieldgroup_id) > 0) { var g = q('SELECT name, fieldgrouptype AS t, iscollapsedbydefault AS c FROM ad_fieldgroup WHERE ad_fieldgroup_id=' + Number(u.ad_fieldgroup_id))[0]; if (g) { f.fieldGroup = g.name; f.fieldGroupType = g.t; f.isCollapsedByDefault = g.c === 'Y'; } } });
      tab.fields = tab.fields.map(function (f, i) { return [f, i]; }).sort(function (a, b) { return a[0].seqNo - b[0].seqNo || a[1] - b[1]; }).map(function (x) { return x[0]; });   // GridTabVO.createFields: by SeqNo after the customisation
    });
    console.log('§USERDEF window=' + win.id + ' customisation=' + done.id + ' tabs=' + done.tabs + ' fields=' + done.fields);
    return done;
  }
  var API = { bestMatch: bestMatch, apply: apply, FIELD: FIELD, TAB: TAB };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else global.AdUserDef = API;
})(typeof window !== 'undefined' ? window : globalThis);
