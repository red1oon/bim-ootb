// ⚠ DO NOT REMOVE — Scope guard. ad_infowin.js — the generic Info Window (iDempiere org.adempiere.webui.info.InfoWindow) driven by the
//   DICTIONARY (AD_InfoWindow + AD_InfoColumn), plus the per-table "subclass" hooks (InfoProductWindow) as registered plug-ins.
//   Spec: bim-compiler prompts/ERP_DEPTH_FILM.md §7 (every behaviour carries its Java file:line). Witnesses: W-INFOPROD-ONHAND, W-INFOPROD-PARITY.
//   READ THE §INFOWIN LOG after every run; a figure not traced to a §-line is not a result.
// AD-LAYER LAW: nothing here names a window. The engine reads AD_InfoWindow for the requested table; a table's lower tabs are a
//   registered hook (the Java subclass), exactly as DefaultInfoFactory.java:109 maps M_Product → InfoProductWindow.
// ONE stock truth: every figure is read through the tip-shadowed reader (window.__crud.withModelTrx) — records created THIS session live
//   in the signed sidecar, not the bundle (ERP_DEPTH_FILM.md §6). No second stock calculator.
function idSet(v) { return (Number(v) || 0) !== 0; }   // legacy `get<Col>_ID() > 0` for the twin's id law: a row made through the op log has a NEGATIVE synthetic pk (crud_core listTip -opId), so "an id is set" = non-zero (same rule as ModelLayer.idSet; MIGRATE_INSTALL_TENANT §IDLAW-SPEC)
(function (g) {
  'use strict';
  var HOOKS = {};   // upper(TableName) → { tabs:[{id,label,load(ctx,key,detail)->{cols,rows,totals?}}] , baseFilter(ctx)->sql|'' , defaultOrder(ctx)->str }
  function log(s) { try { console.log(s); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sqlStr(s) { return "'" + String(s).replace(/'/g, "''") + "'"; }

  // Env.parseContextForSql (Env.java:1672-1760): every @Var@ / @WinNo|Var@ becomes a '?' with the value bound as a PARAMETER (Integer for *_ID, else string); an unresolvable
  //   token returns "" (the legacy caller logs "Failed to parsed sql" and runs nothing) unless ignoreUnparsable, which keeps the @Var@ text. '@@' = a literal '@'.
  //   Returns {sql, params} or null when unparsable. The SQL text otherwise reaches the DB UNTOUCHED - the stored functions run in the DB (here: the registered UDFs).
  function parseContextForSql(sql, ctx, ignoreUnparsable) {
    var out = '', params = [], inStr = String(sql == null ? '' : sql), i = inStr.indexOf('@');
    while (i !== -1) {
      out += inStr.slice(0, i); inStr = inStr.slice(i + 1);
      var j = inStr.indexOf('@'); if (j < 0) { out += '@'; break; }
      if (j === 0) { out += '@'; inStr = inStr.slice(1); i = inStr.indexOf('@'); continue; }
      var token = inStr.slice(0, j), name = token.replace(/^\d+\|/, '').replace(/:[^@]*$/, ''), v = ctx[name]; if (v == null || String(v) === '') v = ctx[name.toLowerCase()];
      if (v == null || String(v) === '') { if (!ignoreUnparsable) return null; out += '@' + token + '@'; }
      else { out += '?'; params.push(/_ID$/.test(name) && !isNaN(Number(v)) ? Number(v) : String(v)); }
      inStr = inStr.slice(j + 1); i = inStr.indexOf('@');
    }
    return { sql: out + inStr, params: params };
  }

  // ── data access: the tip-shadowed reader (bundle + this session's signed sidecar)
  function conv(sql) { return g.AdCallout && g.AdCallout.convertSql ? g.AdCallout.convertSql(sql) : sql; }   // the legacy Convert layer applies to every statement (Convert_PostgreSQL)
  function tipQ(sql, params) {
    sql = conv(sql);
    if (g.__crud && typeof g.__crud.withModelTrx === 'function') {
      var r = g.__crud.withModelTrx(function (q) { try { return { rows: q(sql, params || []) }; } catch (e) { return { err: e }; } });   // withModelTrx binds the stored-function UDFs (crud_overlay _coBindUdf)
      if (r && r.err) throw r.err;
      if (r && r.rows) return r.rows;
    }
    log('§INFOWIN tip=UNAVAILABLE (bundle-only read — figures from this session would be MISSING)');
    var A = g.AdCallout, db = g.__idmpDb;
    if (g.ErpExportSafe && db && !g.ErpExportSafe.has(db, 'core-udf')) { try { g.ErpExportSafe.registerCoreUdfs(db, A); } catch (e) { log('§INFOWIN udf-register failed ' + e); } }   // §EXPORTSAFE: re-bound after every db.export()
    var d = db.exec(sql, params || []); if (!d.length) return [];
    return d[0].values.map(function (v) { var o = {}; d[0].columns.forEach(function (c, i) { o[c.toLowerCase()] = v[i]; }); return o; });
  }
  function adQ(sql, params) { var d = g.__idmpDb.exec(sql, params || []); if (!d.length) return []; return d[0].values.map(function (v) { var o = {}; d[0].columns.forEach(function (c, i) { o[c.toLowerCase()] = v[i]; }); return o; }); }

  function stripAs(sel) { var u = sel.toUpperCase(), k = u.lastIndexOf(' AS '); return k > 0 && sel.slice(k + 4).indexOf(')') < 0 ? sel.slice(0, k) : sel; }
  var _probe = {};   // selectclause+from → ok bool
  function colOk(expr, from, params) {
    var key = expr + '||' + from; if (key in _probe) return _probe[key];
    var ok = true; try { tipQ('SELECT ' + expr + ' AS x FROM ' + from + ' LIMIT 1', params || []); } catch (e) { ok = false; log('§INFOWIN-COL-SKIP expr=' + expr.slice(0, 80) + ' (' + String(e.message || e).slice(0, 70) + ') → blank, named-deferred'); }
    _probe[key] = ok; return ok;
  }

  function _AD() { return g.AdDisplay || require('./ad_display.js'); }
  function fmtNum(v) { return _AD().number(12, v); }   // WListItemRenderer :318-321: in a list every number but an integer reads as an Amount ("-41.00"), whatever its column's type
  function fmtCell(v, ref) { if (ref === 20 || ref === 17) return v === 'Y' ? '☑' : (v === 'N' ? '☐' : ''); var t = _AD().editor(ref) === 'number' ? (Number(ref) === 11 || Number(ref) === 13 ? _AD().number(11, v) : fmtNum(v)) : _AD().text(ref, v); return t != null ? t : v == null ? '' : String(v); }

  // ── the context: a value by its name ("1113|M_AttributeSet_ID", "+IgnoreIsSOTrxInBPInfo:N", "IsSOTrx:X"): Env.getContext, and after ":" the default of Env.parseContext
  function ctxVal(ctx, token) {
    var m = /^(?:\d+\|)?(\+?[^:]*)(?::([\s\S]*))?$/.exec(token), n = m[1], v = ctx[n]; if (v == null || v === '') v = ctx[n.toLowerCase()];
    return v == null || v === '' ? (m[2] != null ? m[2] : null) : v;
  }
  function parseText(s, ctx) { var bad = false, out = String(s).replace(/@([^@]+)@/g, function (x, t) { var v = ctxVal(ctx, t); if (v == null) { bad = true; return ''; } return String(v); }); return bad ? null : out; }   // Env.parseContext: text for text, unresolvable -> nothing
  function logic(expr, ctx) { if (!expr || !g.AdEvaluator) return true; var c = {}; String(expr).replace(/@([^@]+)@/g, function (x, t) { c[t] = ctxVal(ctx, t); return x; }); try { return g.AdEvaluator.evaluate(expr, null, c) !== false; } catch (e) { return true; } }
  // GridField.getDefaultForPanel: a literal, @Var@ (the first of a list that has a value), or @SQL= (the first column of the first row)
  function defaultOf(dv, ctx, id) {
    if (dv == null || dv === '') return null; dv = String(dv); var v = null;
    if (/^@SQL=/i.test(dv)) { var t = parseText(dv.slice(5), ctx); if (t) try { var r = tipQ(t)[0]; if (r) v = r[Object.keys(r)[0]]; } catch (e) { log('§INFOWIN-DEFAULT-ERR ' + dv.slice(0, 60) + ' ' + String(e.message || e).slice(0, 80)); } }
    else dv.split(/[,;]/).some(function (p) { p = p.trim(); v = p.indexOf('@') >= 0 ? parseText(p, ctx) : p.replace(/^'(.*)'$/, '$1'); return v != null && v !== ''; });
    return v == null || v === '' || (id && Number(v) === 0) ? null : v;
  }

  // ── dictionary → definition. An AD_InfoWindow as MInfoWindow.get :117-134 picks it (valid, active, the role's), else InfoGeneralPanel's from the table's own columns (DefaultInfoFactory :175-183)
  function columnsOf(iw, table, alias, extra) {
    var cols = adQ('SELECT * FROM ad_infocolumn WHERE ad_infowindow_id=? AND isactive=\'Y\' ORDER BY seqno, ad_infocolumn_id', [iw.ad_infowindow_id]), key = cols.filter(function (c) { return c.iskey === 'Y'; })[0];
    // the row key = the info column flagged IsKey (InfoWindow.java:940-941 keyColumnOfView), else the main key `<TableName>_ID` (DefaultInfoFactory.create :259-266; InfoWindow :1234 "use main key")
    //   - C_Invoice_CreateFrom_v_ID / M_InOut_CreateFrom_v_ID, which T_Selection_ID carries and CreateFromInvoice maps to the line of the row's AD_Table_ID (ERP_FRIENDLY_OPS_LENS.md §52)
    return { iw: iw, cols: cols, table: table, alias: alias, keycol: key ? key.columnname : extra + '_ID' };
  }
  function definition(tableName, clientId, infoWindowId, roleId) {
    var iw = infoWindowId ? adQ('SELECT w.*, t.tablename AS tablename FROM ad_infowindow w JOIN ad_table t ON t.ad_table_id=w.ad_table_id WHERE w.ad_infowindow_id=? AND w.isactive=\'Y\'', [infoWindowId])[0]
      : adQ('SELECT w.*, t.tablename AS tablename FROM ad_infowindow w JOIN ad_table t ON t.ad_table_id=w.ad_table_id WHERE UPPER(t.tablename)=UPPER(?) AND w.isactive=\'Y\' AND w.isvalid=\'Y\' AND w.ad_client_id IN (0,?)' +
        (roleId != null ? ' AND EXISTS (SELECT 1 FROM ad_infowindow_access a WHERE a.ad_infowindow_id=w.ad_infowindow_id AND a.isactive=\'Y\' AND a.ad_role_id=' + (Number(roleId) || 0) + ')' : '') + ' ORDER BY w.ad_client_id DESC, w.ad_org_id DESC, w.isdefault DESC, w.ad_infowindow_id DESC', [tableName, clientId || 0])[0];
    if (!iw) return null;
    var m = /^\s*(\w+)\s+(\w+)/.exec(iw.fromclause || ''), tn = infoWindowId ? iw.tablename : tableName;
    return columnsOf(iw, m ? m[1] : tn, m ? m[2] : '', tn);
  }
  // InfoGeneralPanel.initInfoTable :428-640
  function generalDefinition(table, keyCol, lang) {
    var T = adQ('SELECT ad_table_id AS id, tablename AS n, ad_window_id AS w FROM ad_table WHERE UPPER(tablename)=UPPER(?)', [table])[0]; if (!T) return null;
    var inTab = adQ('SELECT 1 AS x FROM ad_tab WHERE ad_table_id=? LIMIT 1', [T.id]).length > 0, tr = g.AdDialog ? g.AdDialog.translate : function (c) { return c; }, virt = function (s) { return s != null && String(s).trim() !== ''; };
    var qs = adQ('SELECT c.columnname AS c, c.columnsql AS s, c.ad_reference_id AS r FROM ad_column c WHERE c.ad_reference_id IN (10,14) AND c.ad_table_id=?' + (inTab ? " AND EXISTS (SELECT 1 FROM ad_field f WHERE f.ad_column_id=c.ad_column_id AND f.isdisplayed='Y' AND f.isencrypted='N' AND f.obscuretype IS NULL)" : '') +
      ' ORDER BY c.isidentifier DESC, c.isselectioncolumn DESC, c.ad_reference_id, c.seqnoselection NULLS LAST, c.seqno NULLS LAST', [T.id]);
    if (!qs.length) { log('§INFOWIN general table=' + table + ' no query columns (NoQueryColumnsFound)'); return null; }
    var win = Number(T.w) || Number((adQ("SELECT m.ad_window_id AS w FROM ad_menu m JOIN ad_tab t ON t.ad_window_id=m.ad_window_id WHERE m.isactive='Y' AND m.action='W' AND t.ad_table_id=? AND t.isactive='Y' AND t.seqno=10 ORDER BY t.seqno, m.ad_menu_id LIMIT 1", [T.id])[0] || {}).w) || 0;
    var ds = inTab ? adQ("SELECT c.columnname AS c, c.ad_reference_id AS r, c.iskey AS k, f.isdisplayed AS d, c.ad_reference_value_id AS v, c.columnsql AS s FROM ad_column c JOIN ad_field f ON f.ad_column_id=c.ad_column_id WHERE c.ad_table_id=? AND c.isactive='Y' AND f.ad_tab_id=(SELECT MIN(mt.ad_tab_id) FROM ad_tab mt WHERE mt.ad_window_id=? AND mt.ad_table_id=? AND mt.isactive='Y' AND mt.issorttab='N') " +
        "AND (c.iskey='Y' OR (f.isencrypted='N' AND f.obscuretype IS NULL)) ORDER BY c.iskey DESC, f.seqno NULLS LAST", [T.id, win, T.id])
      : adQ("SELECT c.columnname AS c, c.ad_reference_id AS r, c.iskey AS k, 'Y' AS d, c.ad_reference_value_id AS v, c.columnsql AS s FROM ad_column c WHERE c.ad_table_id=? AND c.isactive='Y' AND (c.iskey='Y' OR c.isidentifier='Y' OR c.isparent='Y' OR c.isselectioncolumn='Y' OR UPPER(c.columnname) IN ('NAME','VALUE','DESCRIPTION','DOCUMENTNO') OR UPPER(c.columnname) LIKE '%\\_NAME' ESCAPE '\\') ORDER BY c.iskey DESC", [T.id]);
    var sel = function (x) { return !virt(x.s) ? T.n + '.' + x.c : /@/.test(x.s) ? 'NULL' : String(x.s); }, cols = [], keyTitle = null, D = _AD();
    ds.forEach(function (x) {
      var r = Number(x.r), isId = x.k === 'Y' && keyTitle == null; if (isId) { keyTitle = tr(x.c); return; } if (x.d !== 'Y') return;
      if ([200161, 200162, 200163].indexOf(r) >= 0) return;                                                                       // the multiple selections are left out (:603)
      var isLk = [18, 19, 21, 25, 30, 31, 35].indexOf(r) >= 0; if (!isLk && [17, 200152, 200012].indexOf(r) < 0 && !(D.editor(r) === 'check' || D.editor(r) === 'number' || D.editor(r) === 'date' || D.editor(r) === 'datetime' || D.editor(r) === 'time' || [10, 14, 34].indexOf(r) >= 0)) return;
      if (r === 13) return;   // ignore Binary, Button, ID (:566)
      cols.push({ columnname: x.c, name: tr(x.c), selectclause: sel(x), ad_reference_id: r, ad_reference_value_id: x.v, isdisplayed: 'Y', isquerycriteria: 'N', isreadonly: 'Y' });
    });
    if (!cols.length && keyTitle == null) { log('§INFOWIN general table=' + table + ' No Info Columns'); return null; }
    var crit = qs.slice(0, 4).map(function (x) { return { columnname: x.c, name: String(tr(x.c)).replace(/&/g, ''), selectclause: sel(x), ad_reference_id: 10, isdisplayed: 'N', isquerycriteria: 'Y', isidentifier: 'Y', queryoperator: 'Like', queryfunction: 'Upper' }; });
    var title = tr(T.n + '_ID'); if (/_ID$/.test(title)) title = tr(T.n);
    return { general: true, keyTitle: keyTitle || '', iw: { ad_infowindow_id: 0, name: (g.AdDialog ? g.AdDialog.msg('Info', 'Info') : 'Info') + ' ' + title, fromclause: T.n, whereclause: null, orderbyclause: cols.length ? '2' : '1', ad_table_id: T.id }, cols: crit.concat(cols), table: T.n, alias: T.n, keycol: keyCol || T.n + '_ID' };
  }

  // InfoWindow.getSQLFilter (InfoWindow.java:1360-1520) -> criteria WHERE; selectclause '0' columns only publish context. PURE (no DOM): the window and W-INFOWIN-SQL both call it.
  //   Assembly follows InfoWindow.java:1757-1773 - the dictionary SelectClause/FromClause/WhereClause text is concatenated as written and the context variables become bound '?' parameters.
  //   Returns {sql, params}, or null when a context variable is unresolvable (legacy: nothing runs). opt = { any: the "All / Any" box is off (OR), filter: the lookup's validation, already parsed, orgWhere, noLimit }
  function buildInfoSql(def, c, critVals, hook, client, disp, opt) {
    opt = opt || {}; var where = [], cparams = [];
    critVals.forEach(function (x) {
      var cc = x.def, v = x.value;
      if (v == null || String(v).trim() === '' || cc.selectclause === '0') return;
      var colP = parseContextForSql(stripAs(cc.selectclause), c); if (!colP) return;                               // a criterion's SelectClause may read the context too: COALESCE(v.M_Locator_ID,@M_Locator_ID@)
      var ref = Number(cc.ad_reference_id), col = colP.sql, op = cc.queryoperator || '=', fnc = cc.queryfunction, clause = col;
      if (ref >= 200161 && ref <= 200163) {                                                                        // DB.inFilterForCSV; a column that holds several values itself: DB.intersectFilterForCSV
        var L = String(v).split(',').filter(function (s) { return s.trim() !== ''; }).map(function (s) { return /_ID$/i.test(col) ? Number(s) : s.trim(); });
        where.push(col + ' IN (' + L.map(function () { return '?'; }).join(',') + ')'); Array.prototype.push.apply(cparams, colP.params.concat(L)); return;
      }
      if (fnc && fnc.trim()) clause = fnc.indexOf('?') >= 0 ? fnc.replace('?', col) : fnc + '(' + col + ')';
      var up = clause.toUpperCase().indexOf('UPPER(') === 0, val = v;
      if ((/_ID$/i.test(cc.columnname) || _AD().editor(ref) === 'number') && String(v).trim() !== '' && !isNaN(Number(v))) val = Number(v);   // InfoWindow.setParameters: an ID or number editor's value binds as a number, not text
      if (op === 'Like' || op === 'LIKE') { op = 'LIKE'; if (!/%$/.test(val)) val += '%'; }
      else if (op === 'FullLike') { op = 'LIKE'; if (!/^%/.test(val)) val = '%' + val; if (!/%$/.test(val)) val += '%'; }
      where.push(clause + ' ' + op + (up ? ' UPPER(?)' : ' ?')); Array.prototype.push.apply(cparams, colP.params); cparams.push(val);
    });
    var extra = hook.baseFilter ? hook.baseFilter(c, def) : '';
    var fromP = parseContextForSql(def.iw.fromclause, c); if (!fromP) return null;
    var fromSql = fromP.sql.replace(/\s+/g, ' ');
    var baseTxt = [def.alias + '.ad_client_id IN (0,' + (Number(client) || 0) + ')'].concat(opt.orgWhere ? [opt.orgWhere] : [], opt.filter ? ['(' + opt.filter + ')'] : [], def.iw.whereclause ? ['(' + def.iw.whereclause + ')'] : [], extra ? [extra] : []).join(' AND ');
    var baseP = parseContextForSql(baseTxt, c); if (!baseP) return null;
    var cols = [(def.keycol ? def.alias + '.' + def.keycol : 'NULL') + ' AS k'], colParams = [];
    for (var i = 0; i < disp.length; i++) {
      var pc = parseContextForSql(stripAs(disp[i].selectclause), c); if (!pc) return null;
      var ok = colOk(pc.sql, fromSql, pc.params.concat(fromP.params));
      if (ok) { cols.push((disp[i].show && ok ? disp[i].show(pc.sql) : pc.sql) + ' AS c' + i); colParams = colParams.concat(pc.params); } else cols.push('NULL AS c' + i);
    }
    var order = opt.order || def.iw.orderbyclause || (hook.defaultOrder ? hook.defaultOrder(c, def, disp) : ''), ordP = parseContextForSql(order, c); if (!ordP) return null;
    var max = Number(def.iw.maxqueryrecords) || 0;
    var sql = 'SELECT ' + (def.iw.isdistinct === 'Y' ? 'DISTINCT ' : '') + cols.join(', ') + ' FROM ' + fromSql + ' WHERE ' + baseP.sql + (where.length ? ' AND (' + where.join(opt.any ? ' OR ' : ' AND ') + ')' : '') + (ordP.sql ? ' ORDER BY ' + ordP.sql : '') + (opt.noLimit ? '' : ' LIMIT ' + (max || 1000));
    return { sql: sql, params: colParams.concat(fromP.params, baseP.params, cparams, ordP.params) };   // textual order of the '?' in the final statement
  }

  // ── a criterion's editor (WebEditorFactory by the column's reference) -> { el: the node of the cell, get, set }. The value control carries data-col.
  function options(li, client, where) { return tipQ('SELECT L0.' + li.key + ' AS k, ' + li.expr + ' AS n FROM ' + li.table + ' L0 WHERE L0.isactive=\'Y\' AND L0.ad_client_id IN (0,' + (Number(client) || 0) + ')' + (where ? ' AND (' + where + ')' : '') + ' ORDER BY 2'); }
  function lookupOf(c) { var r = Number(c.ad_reference_id); return g.ADData ? g.ADData.lookupInfo(g.__idmpDb, c.columnname, r === 200163 || r === 200162 ? 30 : r === 31 ? 31 : r, r === 31 ? null : c.ad_reference_value_id) : null; }
  function fill(sel, list, keep) { sel.innerHTML = ''; [['', '']].concat(list).forEach(function (p) { var o = document.createElement('option'); o.value = p[0]; o.textContent = p[1]; sel.appendChild(o); }); if (keep != null) sel.value = keep; }
  function critEditor(c, env) {
    var doc = document, r = Number(c.ad_reference_id), D = _AD(), k = D.editor(r), li = [18, 19, 30, 31, 200162, 200163].indexOf(r) >= 0 ? lookupOf(c) : null, e = { def: c }, el, mk = function (t) { var x = doc.createElement(t); x.setAttribute('data-col', c.columnname); return x; };
    if (r === 20) { el = mk('input'); el.type = 'checkbox'; e.el = el; e.check = true; e.get = function () { return el.checked ? 'Y' : 'N'; }; e.set = function (v) { el.checked = v === 'Y' || v === true; }; }
    else if (r === 17 || r === 19 || r === 18 || r === 31) {
      el = mk('select'); e.el = el; e.get = function () { return el.value; }; e.set = function (v) { el.value = v == null ? '' : v; };
      e.reload = function (cx) {   // MLookupInfo.ValidationCode of the info column, read over the window's own values: unresolved -> an empty list
        var w = null, keep = el.value; try { if (r === 17) { fill(el, adQ("SELECT value AS k, name AS n FROM ad_ref_list WHERE ad_reference_id=? AND isactive='Y' ORDER BY 2", [c.ad_reference_value_id]).map(function (x) { return [x.k, x.n]; }), keep); return; }
          if (!li) return; if (c.ad_val_rule_id) { var vr = adQ('SELECT code AS c FROM ad_val_rule WHERE ad_val_rule_id=?', [c.ad_val_rule_id])[0]; if (vr && vr.c) { var t = parseText(vr.c, cx || env.ctx()); if (t == null) { fill(el, [], ''); return; } w = t.replace(new RegExp('\\b' + li.table + '\\.', 'gi'), 'L0.'); } }
          fill(el, options(li, env.client, w).map(function (x) { return [x.k, x.n]; }), keep); } catch (x) { log('§INFOWIN-COL-SKIP picker ' + c.columnname + ' ' + String(x.message || x).slice(0, 120)); } };
      e.reload();
    }
    else if (r === 30 || r === 200161 || r === 200162 || r === 200163) {
      var multi = r !== 30, list = r === 200161 || r === 200162, txt = doc.createElement('input'), b = doc.createElement(list ? 'select' : 'button'), box = doc.createElement('span'), hid = mk('input'); hid.type = 'hidden'; txt.type = 'text'; box.className = 'iwbox' + (multi ? ' multi' : ''); e.el = box; e.input = txt;
      var name = function (id) { if (list) { var q = r === 200161 ? adQ('SELECT name AS n FROM ad_ref_list WHERE ad_reference_id=? AND value=?', [c.ad_reference_value_id, id])[0] : null; return q ? q.n : id; } var t = li && g.ADData.lookupTexts(g.__idmpDb, li, [id]); return t && t[id] != null ? String(t[id]).replace(/^_/, '') : String(id); };
      var show = function () { box.querySelectorAll('.chip').forEach(function (x) { x.remove(); }); var ids = hid.value === '' ? [] : hid.value.split(','); if (!multi) { txt.value = ids.length ? name(ids[0]) : ''; return; } ids.forEach(function (id) { var s = doc.createElement('span'), x = doc.createElement('a'); s.className = 'chip'; s.textContent = name(id); x.textContent = '×'; x.onclick = function () { e.set(hid.value.split(',').filter(function (y) { return y !== id; }).join(',')); env.changed(e); }; s.appendChild(x); box.insertBefore(s, txt); }); txt.value = ''; };
      e.get = function () { return hid.value; }; e.set = function (v) { hid.value = v == null ? '' : v; show(); }; e.add = function (ids) { var a = hid.value === '' || !multi ? [] : hid.value.split(','); ids.forEach(function (i) { if (a.indexOf(String(i)) < 0) a.push(String(i)); }); e.set(multi ? a.join(',') : String(ids[0])); env.changed(e); };
      box.appendChild(hid); box.appendChild(txt);
      if (list) { fill(b, r === 200161 ? adQ("SELECT value AS k, name AS n FROM ad_ref_list WHERE ad_reference_id=? AND isactive='Y' ORDER BY 2", [c.ad_reference_value_id]).map(function (x) { return [x.k, x.n]; }) : li ? options(li, env.client).map(function (x) { return [x.k, x.n]; }) : []); b.className = 'pick'; b.onchange = function () { if (b.value) e.add([b.value]); b.value = ''; }; txt.style.display = 'none'; }
      else {
        b.type = 'button'; b.className = 'pick'; b.title = c.name; b.innerHTML = '<img src="theme/default/images/' + D.buttonImage(30, li && li.table) + '16.png" alt="">';
        var find = function (q) { search({ info: li, column: c.columnname, multi: multi, query: q, clientId: env.client, ctx: env.ctx(), id: 'idmp-infowin-2', onPick: function (ids) { e.add(ids); }, onCancel: show }); };
        b.onclick = function () { find(multi ? '' : txt.value); }; txt.onchange = function () { if (txt.value.trim() === '') { if (!multi) { e.set(''); env.changed(e); } } else find(txt.value); };
      }
      box.appendChild(b);
    }
    else {
      el = doc.createElement('input'); el.type = 'text'; el.setAttribute('data-col', c.columnname); el.autocomplete = 'off'; if (c.placeholder) el.placeholder = c.placeholder; e.el = el; e.input = el;
      if (k === 'number') { el.inputMode = 'decimal'; e.get = function () { return D.parseNumber(el.value, r); }; e.set = function (v) { el.value = v == null || v === '' ? '' : D.number(r, v); }; el.addEventListener('change', function () { e.set(e.get()); }); }
      else if (k === 'date' || k === 'datetime') { e.get = function () { return D.parseDate(el.value); }; e.set = function (v) { el.value = v == null || v === '' ? '' : D.date(v); }; el.addEventListener('change', function () { e.set(e.get()); }); }
      else { e.get = function () { return el.value; }; e.set = function (v) { el.value = v == null ? '' : v; }; }
      if (k === 'number' || k === 'date' || k === 'datetime') { var w = doc.createElement('span'), pb = doc.createElement('button'); w.className = 'iwbox'; pb.type = 'button'; pb.className = 'pick'; pb.title = c.name; pb.innerHTML = '<img src="theme/default/images/' + (k === 'number' ? 'Calculator' : 'Calendar') + '16.png" alt="">';
        pb.onclick = function () { var F = g.AdFieldDialogs; if (!F) return; if (k === 'number') F.calculator(el, e.get(), function (x) { e.set(D.parseNumber(x, r)); env.changed(e); }); else F.calendar(el, e.get(), function (x) { e.set(x); env.changed(e); }); }; w.appendChild(el); w.appendChild(pb); e.el = w; }
    }
    e.control = el || e.el.querySelector('[data-col]'); return e;
  }

  // ── open(opts): { tableName | infoWindowId, clientId, orgId, roleId, ctx, onRun }  = the window mode (a menu, a button field; its processes);
  //   + { lookup: true, multi, query, filter, orgWhere, onPick(keys), onCancel, onClose, keyColumn, id } = the dialog of a search field (InfoPanel.isLookup)
  var IWCSS = '.iwcrit{display:grid;gap:8px 0;padding:4px 0 12px;width:95%;margin:0 auto;box-sizing:border-box;align-items:center}.iwcrit>label{text-align:right;padding-right:5px}.iwcrit>span{padding:0 5px}.iwcrit>label.iwand{padding:0 5px}.iwbad{border-color:#ae312e !important}.iwcrit .iwand{display:flex;align-items:center;gap:4px}.iwcrit textarea{resize:none}.iwbox{display:flex;align-items:center;gap:0;min-width:0;flex-wrap:nowrap}.iwbox.multi{border:1px solid rgb(217,217,217);border-radius:4px;overflow:hidden}.iwbox.multi>input{border:0 !important}.iwbox .pick{flex:0 0 24px;width:24px !important;height:24px;padding:3px;border:1px solid rgb(217,217,217);border-radius:4px;background:#fff;cursor:pointer}.iwbox .pick img{display:block;width:16px;height:16px}.iwbox .chip{flex:0 0 auto;background:#eee;border-radius:3px;margin:2px;padding:1px 4px;white-space:nowrap}.iwbox .chip a{cursor:pointer;margin-left:4px}' +
    '.iwgrid{flex:1 1 55%;overflow:auto;min-height:60px;border-top:1px solid #e0e0e0}.iwgrid table{border-collapse:collapse;min-width:100%;white-space:nowrap}.iwgrid th{position:sticky;top:0;z-index:1;background:rgb(224,242,255);color:#333;text-align:left;font-weight:normal;padding:2px 3px 1px;height:24px}.iwgrid td{padding:3px 8px;border-bottom:1px solid #eee}.iwgrid tr.sel td{background:rgb(122,200,255)}.iwgrid input[data-edit],.iwgrid select[data-edit]{width:auto !important}' +
    '.iwsouth{flex:0 0 25%;border-top:1px solid #c9c9c9;display:flex;flex-direction:column;min-height:110px}.iwsouth>.st{padding:3px 8px;cursor:pointer;background:#f5f5f5}.iwsouth.shut{flex:0 0 auto;min-height:0}.iwsouth.shut>:not(.st){display:none !important}.iwstat{display:flex;gap:18px;padding:2px 5px;min-height:16px}.iwstat .n{margin-left:auto}.iwpage{display:flex;align-items:center;gap:2px;padding:3px 14px}.iwpage button{width:24px;height:24px;border:1px solid #d9d9d9;background:#fff;border-radius:4px;cursor:pointer;color:#333}.iwpage input{width:42px !important;text-align:center}.iwpage .inf{margin-left:auto}';
  function open(opts) {
    opts = opts || {};
    var DL = g.AdDialog || require('./ad_dialog.js'), tableName = opts.tableName || 'M_Product', client = opts.clientId, doc = document, look = !!opts.lookup, msg = DL.msg;
    var def = definition(tableName, client, opts.infoWindowId, look ? opts.roleId : null) || (look ? generalDefinition(tableName, opts.keyColumn) : null);
    if (!def) { log('§INFOWIN table=' + tableName + ' infowindow=' + (opts.infoWindowId || '') + ' NO-DEFINITION (no AD_InfoWindow row) — nothing to open'); return null; }
    if (opts.infoWindowId) tableName = def.table;
    if (opts.keyColumn && look) def.keycol = opts.keyColumn;
    var hook = def.general ? {} : HOOKS[String(tableName).toUpperCase()] || {}, multi = !!opts.multi;
    var procs = !look && opts.infoWindowId ? adQ('SELECT ip.ad_process_id AS id, p.name AS name FROM ad_infoprocess ip JOIN ad_process p ON p.ad_process_id=ip.ad_process_id WHERE ip.ad_infowindow_id=? AND ip.isactive=\'Y\' ORDER BY ip.seqno', [def.iw.ad_infowindow_id]) : [];
    var selMode = !look && !!opts.infoWindowId, picks = selMode || multi;                                          // "when have a process, force multiple selection mode" (InfoWindow :355-359)
    var ctx = Object.assign({}, opts.ctx || {});
    if (hook.initContext) hook.initContext(ctx, opts);
    var crit = def.cols.filter(function (c) { return c.isquerycriteria === 'Y'; }).sort(function (a, b) { return (Number(a.seqnoselection) || 0) - (Number(b.seqnoselection) || 0); });
    var keySel = (def.alias + '.' + def.keycol).toLowerCase();
    var disp = def.cols.filter(function (c) { return selMode ? c.selectclause !== '0' : c.isdisplayed === 'Y' && logic(c.displaylogic, ctx) && !(Number(c.ad_reference_id) === 13 && stripAs(String(c.selectclause)).trim().toLowerCase() === keySel); });   // selection mode reads every column: the process gets the hidden ones (C_OrderLine_ID) too
    var shown = function (d) { return d.isdisplayed === 'Y' && logic(d.displaylogic, ctx); }, editable = function (d) { return selMode && d.isreadonly === 'N' && shown(d); };
    log('§INFOWIN open table=' + tableName + ' infowindow=' + def.iw.ad_infowindow_id + ' "' + def.iw.name + '" mode=' + (look ? 'lookup' : 'window') + (def.general ? ' general' : '') + ' criteria=' + crit.length + ' displayed=' + disp.length + ' ctx=' + JSON.stringify(ctx).slice(0, 600));
    if (!doc.getElementById('idmp-iw-css')) { var st = doc.createElement('style'); st.id = 'idmp-iw-css'; st.textContent = IWCSS; doc.head.appendChild(st); }

    // the frame: 80% x 85% of the desktop, sizable, maximizable (InfoPanel.init :461-520)
    var small = g.innerWidth <= 1024, picked = null, dlg = DL.open({ id: opts.id || 'idmp-infowin', cls: 'info-panel', title: def.iw.name, max: true, width: small ? g.innerWidth : Math.floor(g.innerWidth * 80 / 100), height: small ? g.innerHeight : Math.floor(g.innerHeight * 85 / 100),
      mask: look, onOk: look ? function () { picked = selected(); return picked.length ? true : false; } : null, onClose: function (why) { if (!look) return; if (why === 'ok') opts.onPick(picked); else if (why === 'cancel') { if (opts.onCancel) opts.onCancel(); } else if (opts.onClose) opts.onClose(); } });
    // criteria: three to a row, label at the right of its cell (getNoOfParameterColumns 6); InfoGeneralPanel four
    var cp = doc.createElement('div'), editors = {}, eds = [], per = def.general ? 4 : small ? 2 : 3, w1 = def.general ? 1 : 1; cp.id = dlg.el.id + '-crit'; cp.className = 'iwcrit'; cp.style.gridTemplateColumns = 'repeat(' + per + ',minmax(0,' + w1 + 'fr) minmax(0,2fr))';
    var env = { client: client, ctx: function () { return currentCtx(); }, changed: function (e) { onChange(e); } };
    crit.forEach(function (c) {
      if (Number(c.ad_reference_id) === 35) return;   // ASI editor (InfoPAttributeInstance): shown only once an attribute set with instance attributes is chosen
      var e = critEditor(c, env), lab = doc.createElement('label'), cell = doc.createElement('span'); e.must = !look && c.ismandatory === 'Y'; lab.textContent = e.check ? '' : c.name + (/^(>|>=|<|<=|!=)$/.test(c.queryoperator || '') ? ' ' + c.queryoperator : ''); if (e.must) { var sr = doc.createElement('i'); sr.className = 'req'; sr.textContent = '*'; lab.appendChild(sr); }   // mandatory only as a window, never as a search field's dialog (loadInfoDefinition :937-938)
      cell.style.minWidth = 0;
      if (e.check) { var cl = doc.createElement('label'); cl.style.cssText = 'display:inline-flex;align-items:center;gap:4px'; cl.appendChild(e.el); cl.appendChild(doc.createTextNode(c.name)); cell.appendChild(cl); } else cell.appendChild(e.el);
      e.lab = lab; e.cell = cell; cp.appendChild(lab); cp.appendChild(cell); eds.push(e); if (!editors[c.columnname]) editors[c.columnname] = e;
      if (e.control) e.control.addEventListener('change', function () { onChange(e); });
      (e.input || e.control).addEventListener('keydown', function (ev) { if (ev.key !== 'Enter') return; ev.preventDefault(); if (state.sel && state.asked === J(vals())) { if (look) dlg.ok.click(); } else refresh(); });   // Enter: a changed criterion asks again, else the selected row is taken (InfoWindow.onEvent :2678-2715)
    });
    var andBox = null; if (!def.general && eds.length) { var al = doc.createElement('label'); al.className = 'iwand'; andBox = doc.createElement('input'); andBox.type = 'checkbox'; andBox.checked = true; andBox.setAttribute('data-and', '1'); al.appendChild(andBox); al.appendChild(doc.createTextNode(msg('SearchAND', 'All / Any'))); al.style.gridColumn = per * 2 + ' / span 1'; al.style.textAlign = 'left'; cp.appendChild(al); }
    function J(x) { return JSON.stringify(x); }
    function vals() { return eds.map(function (e) { return e.hidden ? '' : e.get(); }); }
    // the criteria take their defaults one after the other (:2268 on opening, resetParameters :2752 on Reset), each read over the context as it stands: the opener's record on opening, what is on screen on Reset;
    //   a value set is the context of the next one, a box not reached yet hides nothing (the Locator's default reads the receipt's warehouse); a list with a rule is read again over it (the receipts of the invoice's partner)
    function setDefaults(from) { eds.forEach(function (e) { var c = e.def, id = /_ID$/i.test(c.columnname), v = defaultOf(c.defaultvalue, from, id); if (e.reload && c.ad_val_rule_id) e.reload(from); if (v != null || e.check) e.set(v); from[c.columnname] = e.get(); }); eds.forEach(function (e) { if (e.reload && e.def.ad_val_rule_id) e.reload(); }); if (ctx.M_Warehouse_ID && hook.initContext && editors.M_Warehouse_ID) editors.M_Warehouse_ID.set(ctx.M_Warehouse_ID); }
    function display() { eds.forEach(function (e) { var on = logic(e.def.displaylogic, currentCtx()); e.hidden = !on; e.lab.style.visibility = e.cell.style.visibility = on ? '' : 'hidden'; }); }   // evalDisplayLogic :2181-2200: the cell stays, the editor is not shown
    function onChange(e) { eds.forEach(function (o) { if (o !== e && o.reload && o.def.ad_val_rule_id) o.reload(); }); display(); valid(); if (e && e.def.isqueryafterchange === 'Y') auto(); }
    function auto() { if (eds.every(function (o) { return o.hidden || o.def.isqueryafterchange !== 'Y' || o.get() !== ''; })) refresh(); else none(); }   // postQueryAfterChangeEvent :2598-2615: every such criterion on screen has a value -> the query, else an empty list
    // a mandatory criterion without a value marks its box and nothing is asked (onUserQuery -> validateParameters; setMandatoryFieldsConstraint :3772-3785)
    function valid(mark) { var ok = true; eds.forEach(function (e) { var bad = e.must && !e.hidden && e.get() === ''; (e.control.type === 'hidden' ? e.input : e.control).classList.toggle('iwbad', !!(bad && mark && ok)); if (bad) ok = false; }); return ok; }   // the first one alone is marked (the exception stops the walk)
    dlg.body.appendChild(cp);
    var resWrap = doc.createElement('div'); resWrap.className = 'iwgrid'; dlg.body.appendChild(resWrap);
    var south = null, tabsBar = null, tabBody = null;
    if (hook.tabs) { south = doc.createElement('div'); south.className = 'iwsouth'; var sth = doc.createElement('div'); sth.className = 'st'; sth.textContent = DL.translate('Related Information'); sth.onclick = function () { south.classList.toggle('shut'); }; south.appendChild(sth);
      tabsBar = doc.createElement('div'); tabsBar.style.cssText = 'display:flex;gap:2px;padding:3px 8px 0'; south.appendChild(tabsBar); tabBody = doc.createElement('div'); tabBody.style.cssText = 'flex:1;overflow:auto;padding:6px 10px'; south.appendChild(tabBody); dlg.body.appendChild(south); }
    // the footer (ConfirmPanel): ReQuery, History, Reset, New, Select All, Deselect All, Export; the info processes; OK, Cancel. Under it the status line.
    var pager = doc.createElement('div'); pager.className = 'iwpage'; pager.style.display = 'none'; dlg.win.insertBefore(pager, dlg.foot);
    var bRef = dlg.tool({ key: 'Refresh', title: msg('Refresh', 'ReQuery'), ico: 'redo2', on: function () { state.picked = {}; refresh(); } }); bRef.setAttribute('data-act', 'refresh');
    var bHist = hook.history ? dlg.tool({ key: 'History', title: msg('History', 'History records'), ico: 'docHist', off: true, on: function () { hook.history(selected()[0], client); } }) : null;
    dlg.tool({ key: 'Reset', title: msg('Reset', 'Reset'), ico: 'undo2', on: function () { state.picked = {}; var was = currentCtx(); eds.forEach(function (e) { if (!e.hidden) e.set(null); }); setDefaults(was); display(); none(); } }).setAttribute('data-act', 'reset');
    if (look && opts.onNew) dlg.tool({ key: 'New', title: msg('New', 'New'), ico: 'plus', on: function () { dlg.close('new'); opts.onNew(); } });
    var bAll = picks ? dlg.tool({ key: 'SelectAll', title: msg('SelectAll', 'Select All'), ico: 'checkList', off: true, on: function () { allRows().forEach(function (r) { state.picked[r.k] = r; }); draw(); } }) : null, bNone = picks ? dlg.tool({ key: 'DeSelectAll', title: msg('DeSelectAll', 'Deselect All'), ico: 'grid', off: true, on: function () { state.picked = {}; draw(); } }) : null;
    var bExp = def.general ? null : dlg.tool({ key: 'Export', title: msg('Export', 'Export'), ico: 'upload', off: true, on: exportRows });
    var procBtns = procs.map(function (pr) {                                                                  // InfoWindow.initInfoProcess: the AD_InfoProcess buttons, enabled only with a selection (enableButtons)
      var b = dlg.action({ key: 'process', label: pr.name, title: pr.name, off: true, on: function () { runPicked(pr); } }); b.setAttribute('data-infoproc', pr.id); return b; });
    var stat = doc.createElement('div'), s1 = doc.createElement('span'), s2 = doc.createElement('span'), s3 = doc.createElement('span'); stat.className = 'iwstat'; s1.setAttribute('data-iw-selected', '1'); s2.setAttribute('data-iw-status', '1'); s3.className = 'n'; s3.id = dlg.el.id + '-count'; [s1, s2, s3].forEach(function (x) { stat.appendChild(x); }); dlg.win.appendChild(stat);

    var PAGE = Number(def.iw.pagingsize) || pageSize(client), state = { rows: [], sel: null, tab: 0, detail: false, lastSql: '', count: 0, page: 0, picked: {}, edits: {}, asked: null, built: null };
    function currentCtx() {
      var c = Object.assign({}, ctx);
      eds.forEach(function (e) { c[e.def.columnname] = e.get(); });
      return c;
    }
    function buildSql(c, noLimit) {
      return buildInfoSql(def, c, eds.map(function (e) { return { def: e.def, value: e.hidden ? '' : e.get() }; }), hook, client, disp, { any: andBox && !andBox.checked, filter: opts.filter ? String(opts.filter).replace(new RegExp('\\b' + tableName + '\\.', 'gi'), def.alias + '.') : null, orgWhere: opts.orgWhere ? String(opts.orgWhere).replace(/ad_org_id/gi, def.alias + '.AD_Org_ID') : null, noLimit: noLimit });
    }
    function selected() { return picks ? Object.keys(state.picked).map(function (k) { return state.picked[k].k; }) : state.sel ? [state.sel.k] : []; }
    function keep(ri, tr) { var r = state.rows[ri]; Array.prototype.forEach.call(tr.querySelectorAll('[data-edit]'), function (x) { (state.edits[r.k] = state.edits[r.k] || {})[x.getAttribute('data-edit')] = x.value; }); }
    // InfoPanel.enableButtons: the process buttons need >= 1 selected row. InfoPanel.runProcess -> saveResultSelection + createT_Selection_InfoWindow: every selected row, every column (edited values win).
    function pickedRows() {
      return Object.keys(state.picked).map(function (k) { var r = state.picked[k], ed = state.edits[k] || {}, v = {}; disp.forEach(function (d, i) { v[d.columnname] = ed[d.columnname] != null && g.__iwBreak !== 'noedit' ? ed[d.columnname] : r['c' + i]; }); return { key: r.k, values: v }; });   // __iwBreak: W-CREATEFROM-INFOWIN negative control only
    }
    function buttons() { var n = selected().length; procBtns.forEach(function (b) { b.disabled = n === 0; }); if (dlg.ok) dlg.ok.disabled = n === 0; if (bHist) bHist.disabled = n === 0; if (bAll) bAll.disabled = !(state.count > 0 && n !== state.count); if (bNone) bNone.disabled = n === 0; if (bExp) bExp.disabled = !(state.count > 0); s1.textContent = state.asked == null ? '' : msg('IWStatusSelected', 'Selected {0} rows').replace('{0}', n); }
    function runPicked(pr) {
      var p = pickedRows(); if (!p.length) return;
      log('§INFOWIN run process=' + pr.id + ' "' + pr.name + '" infowindow=' + def.iw.ad_infowindow_id + ' picked=' + p.length + ' rows=' + JSON.stringify(p.map(function (x) { return x.values; })));
      if (typeof opts.onRun === 'function') opts.onRun(pr, p, def, function () { dlg.close('run'); });
    }
    function allRows() { try { return state.built ? tipQ(state.built.sql, state.built.params) : []; } catch (e) { return []; } }
    function exportRows() { var q = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }, sh = heads(), t = [sh.map(function (x) { return q(x.d.name); }).join(',')].concat(allRows().map(function (r) { return sh.map(function (x) { return q(cellText(x.d, x.i, r)); }).join(','); })).join('\n'), a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = def.iw.name + '.csv'; a.click(); log('§INFOWIN export rows=' + (t.split('\n').length - 1)); }
    function clear() { state.rows = []; state.sel = null; state.count = 0; state.page = 0; state.asked = null; state.built = null; s2.textContent = s3.textContent = ''; draw(); }
    function none() { clear(); state.asked = J(vals()); says(); buttons(); }   // onQueryCallback(null): no query, an empty list and its status
    function says() { s2.textContent = state.count + ' ' + msg('SearchRows_EnterQuery', 'Rows found - Enter query criteria (optionally with %)'); s3.textContent = String(state.count); }
    function refresh() {
      if (!valid(true)) { log('§INFOWIN refused: a mandatory criterion is empty'); return; }
      var c = currentCtx(), b = buildSql(c, true);
      if (!b) { log('§INFOWIN parse-FAILED unresolved context variable (Env.parseContextForSql returned "") ctx=' + JSON.stringify(c)); state.lastSql = ''; none(); return; }
      state.lastSql = b.sql; state.built = b; state.page = 0; state.asked = J(vals()); state.sel = null;
      try { state.count = Number(tipQ('SELECT COUNT(*) AS n FROM (' + b.sql + ')', b.params)[0].n) || 0; } catch (e) { log('§INFOWIN query-ERROR ' + String(e.message || e).slice(0, 160) + ' sql=' + b.sql.slice(0, 200)); state.count = 0; state.built = null; }
      var max = Number(def.iw.maxqueryrecords) || 0; if (max && state.count > max) { g.AdMessageBox.error(g.AdMessageBox.compose(msg('InfoFindOverMax', ''), state.count + ' > ' + max), look ? g.IdmpHost.boxTitle() : ''); state.count = 0; }   // testCount :2965-2975
      says(); load();
      log('§INFOWIN refresh table=' + tableName + ' rows=' + state.count + ' ctx=' + JSON.stringify({ M_Warehouse_ID: c.M_Warehouse_ID }) + ' sql=' + b.sql.replace(/\s+/g, ' ').slice(0, 1400) + ' params=' + JSON.stringify(b.params));
      if (state.rows.length) log('§INFOWIN row0 ' + JSON.stringify(disp.reduce(function (o, d, i) { o[d.columnname] = state.rows[0]['c' + i]; return o; }, { key: state.rows[0].k })));
    }
    function load() { try { state.rows = state.count ? tipQ(state.built.sql + ' LIMIT ' + PAGE + ' OFFSET ' + state.page * PAGE, state.built.params) : []; } catch (e) { state.rows = []; } draw(); }
    function heads() { return disp.map(function (d, i) { return { d: d, i: i }; }).filter(function (x) { return !selMode || shown(x.d); }); }
    function right(d) { return _AD().editor(d.ad_reference_id) === 'number' && !/_ID$/i.test(d.columnname); }
    function cellText(d, i, r) {   // a lookup column shows the record's identifier (WListbox lookup renderer), the raw id stays in data-v
      var v = r['c' + i], ref = Number(d.ad_reference_id); if (v == null || v === '') return '';
      if (ref === 17 || ref === 200152 || ref === 200012) { var q = adQ('SELECT name AS n FROM ad_ref_list WHERE ad_reference_id=? AND value=?', [d.ad_reference_value_id, v])[0]; return q ? q.n : String(v); }
      if ([18, 19, 21, 25, 30, 31, 35].indexOf(ref) >= 0) { if (Number(v) === 0 && ref === 35) return ''; d.li = d.li === undefined ? (g.ADData ? g.ADData.lookupInfo(g.__idmpDb, d.columnname, ref, d.ad_reference_value_id) : null) : d.li; d.tx = d.tx || {}; if (d.li) { if (d.tx[v] === undefined) d.tx[v] = textOf(d.li, v); return d.tx[v] == null ? '' : String(d.tx[v]).replace(/^_/, ''); } return /_ID$/i.test(d.columnname) ? '' : String(v); }
      return fmtCell(v, ref);
    }
    function textOf(li, v) { var q = tipQ('SELECT ' + li.expr + ' AS n FROM ' + li.table + ' L0 WHERE L0.' + li.key + '=?', [v])[0]; return q ? q.n : null; }
    function cellHtml(d, i, r) {
      var v = r['c' + i], ed = (state.edits[r.k] || {})[d.columnname];
      if (editable(d) && right(d)) return '<input type="number" step="any" data-edit="' + esc(d.columnname) + '" value="' + esc(ed != null ? ed : v == null ? '' : v) + '" style="width:90px !important;text-align:right">';   // ColumnInfo editable: a Quantity column edits in the grid
      if (editable(d) && Number(d.ad_reference_id) === 31) {                                                           // Locator: choose among the warehouse's locators
        if (!state.loc) { try { state.loc = tipQ("SELECT m_locator_id AS k, value AS n FROM m_locator WHERE isactive='Y' ORDER BY value"); } catch (e) { state.loc = []; } }
        return '<select data-edit="' + esc(d.columnname) + '">' + state.loc.map(function (o) { return '<option value="' + esc(o.k) + '"' + (String(o.k) === String(ed != null ? ed : v) ? ' selected' : '') + '>' + esc(o.n) + '</option>'; }).join('') + '</select>';
      }
      if (Number(d.ad_reference_id) === 20) return '<input type="checkbox" disabled' + (v === 'Y' ? ' checked' : '') + '>';
      return esc(cellText(d, i, r));
    }
    function draw() {
      var sh = heads(), rows = state.rows, h = '<table class="idmp-infowin-grid"><thead><tr><th' + (def.general ? ' data-key-title="1">' + esc(def.keyTitle) : ' style="width:12px">') + '</th>' + sh.map(function (x) { return '<th data-head="' + esc(x.d.columnname) + '">' + esc(x.d.name) + '</th>'; }).join('') + '</tr></thead><tbody>';
      rows.forEach(function (r, ri) { var on = picks ? !!state.picked[r.k] : state.sel === r; h += '<tr data-key="' + esc(r.k) + '" data-ri="' + ri + '" style="cursor:pointer"' + (on ? ' class="sel"' : '') + '><td>' + (picks ? '<input type="checkbox" data-pick="' + ri + '"' + (on ? ' checked' : '') + '>' : '') + '</td>' + sh.map(function (x) { return '<td data-col="' + esc(x.d.columnname) + '" data-v="' + esc(r['c' + x.i]) + '"' + (right(x.d) ? ' style="text-align:right"' : '') + '>' + cellHtml(x.d, x.i, r) + '</td>'; }).join('') + '</tr>'; });
      resWrap.innerHTML = h + '</tbody></table>';
      Array.prototype.forEach.call(resWrap.querySelectorAll('tbody tr'), function (tr) { var ri = Number(tr.getAttribute('data-ri')), r = rows[ri];
        tr.addEventListener('click', function (e) { if (/^(INPUT|SELECT)$/.test(e.target.tagName)) return; if (picks) { if (state.picked[r.k]) delete state.picked[r.k]; else state.picked[r.k] = r; } mark(ri); });
        tr.addEventListener('dblclick', function (e) { if (!look || /^(INPUT|SELECT)$/.test(e.target.tagName)) return; if (picks) state.picked = {}; if (picks) state.picked[r.k] = r; mark(ri); dlg.ok.click(); });   // onDoubleClick: this row alone
        Array.prototype.forEach.call(tr.querySelectorAll('[data-edit]'), function (x) { x.addEventListener('input', function () { keep(ri, tr); }); x.addEventListener('change', function () { keep(ri, tr); }); });
        var cb = tr.querySelector('[data-pick]'); if (cb) cb.addEventListener('change', function () { if (cb.checked) state.picked[r.k] = r; else delete state.picked[r.k]; mark(ri); }); });
      var np = Math.ceil(state.count / PAGE); pager.style.display = np > 1 ? '' : 'none';
      if (np > 1) { pager.innerHTML = '<button type="button" data-pg="first">«</button><button type="button" data-pg="prev">‹</button><input value="' + (state.page + 1) + '"> / ' + np + ' <button type="button" data-pg="next">›</button><button type="button" data-pg="last">»</button><span class="inf">[ ' + (state.page * PAGE + 1) + ' - ' + Math.min(state.count, (state.page + 1) * PAGE) + ' / ' + state.count + ' ]</span>';
        Array.prototype.forEach.call(pager.querySelectorAll('button'), function (b) { var to = { first: 0, prev: state.page - 1, next: state.page + 1, last: np - 1 }[b.getAttribute('data-pg')]; b.disabled = to < 0 || to >= np || to === state.page; b.onclick = function () { state.page = to; load(); }; }); pager.querySelector('input').onchange = function () { state.page = Math.max(0, Math.min(np - 1, (Number(this.value) || 1) - 1)); load(); }; }
      buttons(); renderTabs(); loadTab();
    }
    function mark(ri) {
      state.sel = state.rows[ri];
      Array.prototype.forEach.call(resWrap.querySelectorAll('tbody tr'), function (tr) { var i = Number(tr.getAttribute('data-ri')), on = picks ? !!state.picked[state.rows[i].k] : i === ri, cb = tr.querySelector('[data-pick]'); tr.classList.toggle('sel', on); if (cb) cb.checked = on; });
      buttons(); loadTab();
    }
    function renderTabs() {
      if (!south) return; tabsBar.innerHTML = '';
      hook.tabs.forEach(function (t, i) {
        var b = doc.createElement('button'); b.textContent = DL.translate(t.label); b.setAttribute('data-tab', t.id); b.style.cssText = 'padding:3px 10px;border:1px solid #bbb;border-bottom:none;background:' + (i === state.tab ? 'rgb(224,242,255)' : 'transparent');
        b.onclick = function () { state.tab = i; if (!state.sel && state.rows.length) state.sel = state.rows[0]; renderTabs(); loadTab(); }; tabsBar.appendChild(b);
      });
      tabBody.innerHTML = '';
    }
    function loadTab() {
      if (!south) return; var t = hook.tabs[state.tab]; if (!t || !state.sel) { tabBody.innerHTML = ''; return; }
      var c = currentCtx(), res = t.load(c, state.sel.k, state);
      var h = '';
      if (t.detailToggle) h += '<label><input type="checkbox" data-act="detail" ' + (state.detail ? 'checked' : '') + '> ' + esc(DL.msg(t.detailToggle)) + '</label>';
      if (res.text != null) h += '<div data-tab-body="' + t.id + '" style="white-space:pre-wrap">' + esc(res.text) + '</div>';
      else {
        h += '<table data-tab-body="' + t.id + '" style="border-collapse:collapse;width:100%"><thead><tr>' + res.cols.map(function (cn) { return '<th style="text-align:left;padding:2px 8px;border-bottom:1px solid #aaa">' + esc(DL.translate(cn)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          res.rows.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td data-v="' + esc(v) + '" style="padding:2px 8px;border-bottom:1px solid #eee;text-align:' + (typeof v === 'number' ? 'right' : 'left') + '">' + esc(typeof v === 'number' ? fmtNum(v) : v) + '</td>'; }).join('') + '</tr>'; }).join('') +
          (res.totals ? '<tr style="font-weight:700">' + res.totals.map(function (v) { return '<td style="padding:2px 8px;text-align:' + (typeof v === 'number' ? 'right' : 'left') + '">' + esc(typeof v === 'number' ? fmtNum(v) : v) + '</td>'; }).join('') + '</tr>' : '') + '</tbody></table>';
      }
      tabBody.innerHTML = h;
      var dt = tabBody.querySelector('[data-act="detail"]'); if (dt) dt.addEventListener('change', function () { state.detail = dt.checked; loadTab(); });
      log('§INFOWIN tab=' + t.id + ' key=' + state.sel.k + ' rows=' + (res.rows ? res.rows.length : 0) + (res.rows && res.rows.length ? ' row0=' + JSON.stringify(res.rows[0]) : '') + (res.totals ? ' totals=' + JSON.stringify(res.totals) : ''));
    }
    setDefaults(Object.assign({}, ctx)); display(); draw(); if (def.general) says();   // InfoGeneralPanel :112-116 writes its status on opening
    if (opts.query != null && String(opts.query) !== '') queryValue(String(opts.query));
    else if (eds.some(function (e) { return e.def.isqueryafterchange === 'Y'; })) auto();   // the editors' first values fire the same event as a typed one (addSelectionColumn :2325)
    // processQueryValue :750-880 — the text of the field: split at the identifier separator over the identifiers, else identifier by identifier until rows are found; nothing found -> the text stays in the first box
    function queryValue(q) {
      var idn = eds.filter(function (e) { return e.def.isidentifier === 'Y'; }), quiet = function () { var b = buildSql(currentCtx(), true); if (!b) return 0; try { return Number(tipQ('SELECT COUNT(*) AS n FROM (' + b.sql + ')', b.params)[0].n) || 0; } catch (e) { return 0; } }, n = 0, split = false;
      if (def.general) {   // InfoGeneralPanel :118-150, :170-205
        idn.some(function (e) { e.set(q); n = quiet(); if (n > 0) return true; e.set(null); return false; }); if (!n) idn[0].set(q);
        var sep = /^c_elementvalue$/i.test(def.table) ? '-' : '_', vs = q.split(sep), ids = Number(adQ("SELECT COUNT(*) AS n FROM ad_column WHERE ad_table_id=? AND isidentifier='Y' AND isactive='Y'", [def.iw.ad_table_id])[0].n); if (ids > 1 && !/^AD_/.test(def.table) && idn[1] && vs.length === 2) { idn[0].set(vs[0]); idn[1].set(vs[1]); }
        refresh(); return;
      }
      var sp = g.ADData && g.ADData.separator ? g.ADData.separator(g.__idmpDb) : '_', parts = q.split(sp.trim() || '_');
      if (parts.length > 1) { split = true; var cols = (opts.idents || []), hit = []; cols.forEach(function (cn, i) { idn.forEach(function (e) { if (e.def.columnname === cn && parts[i] != null) hit.push([e, parts[i]]); }); }); if (!hit.length) parts.forEach(function (p, i) { if (idn[i]) hit.push([idn[i], p]); }); hit.forEach(function (h) { h[0].set(h[1].trim()); }); n = quiet(); }
      if (n <= 0) idn.some(function (e) { e.set(q); n = quiet(); if (n > 0) return true; e.set(null); return false; });
      if (n > 0) refresh(); else if (!split && eds.length) eds[0].set(q);
    }
    if (eds[0]) try { (eds[0].input || eds[0].control).focus(); } catch (e) {}
    return { refresh: refresh, el: dlg.el, dlg: dlg, state: state, def: def, pickedRows: pickedRows, buildSql: function () { return buildSql(currentCtx()); }, set: function (col, v) { if (editors[col]) { editors[col].set(v); onChange(editors[col]); } } };
  }

  // search(o) — WSearchEditor: the info window of the table a lookup reads (InfoManager.create). o = { info: ADData.lookupInfo, column, query (the box's text), typed: the text was typed (one hit is taken, actionText), filter, ctx, clientId, roleId, orgWhere, multi, idents, onPick(keys), onCancel(), onClose(), onNew }
  function search(o) {
    if (!o.info) return null;
    var w = open({ id: o.id, lookup: true, tableName: o.info.table, keyColumn: o.info.key, clientId: o.clientId, roleId: o.roleId, orgId: o.orgId, orgWhere: o.orgWhere, ctx: o.ctx, multi: o.multi, query: o.query, filter: o.filter, idents: o.idents, onPick: o.onPick, onCancel: o.onCancel, onClose: o.onClose, onNew: o.onNew });
    if (w && o.typed && o.query && o.query !== '%' && w.state.count === 1) { var k = w.state.rows[0].k; w.dlg.close('hit'); log('§INFOWIN-HIT column=' + o.column + ' text="' + o.query + '" key=' + k); o.onPick([k]); return null; }
    return w;
  }

  // ═══ InfoProductWindow hooks (the Java subclass) ═══════════════════════════════════════════════════════════════════════════════════════
  // InfoProductWindow.renderContentPane (java:316-326) / initAtpTab (java:882-935): the tab statements, text as written in the Java, run against the DB objects the legacy runs them on
  //   (M_PRODUCT_STOCK_V, M_Storage - both real views now, shipped by erp/patches/build_views_patch.py - plus M_LocatorType and the productAttribute() function). Pure builders: W-INFOWIN-SQL runs the same text on legacy.
  function stockSql() { return 'SELECT Warehouse AS wh, sum(QtyAvailable) AS av, sum(QtyOnHand) AS oh, sum(QtyReserved) AS rs FROM M_PRODUCT_STOCK_V WHERE M_Product_ID = ? GROUP BY Warehouse'; }
  function atpSql(showDetail, M_Warehouse_ID, M_AttributeSetInstance_ID, M_Product_ID) {
    var sql = showDetail ? 'SELECT s.QtyOnHand AS oh, s.QtyReserved AS rs, s.QtyOrdered AS od, productAttribute(s.M_AttributeSetInstance_ID) AS pa, s.M_AttributeSetInstance_ID AS asi,'
      : 'SELECT SUM(s.QtyOnHand) AS oh, SUM(s.QtyReserved) AS rs, SUM(s.QtyOrdered) AS od, productAttribute(s.M_AttributeSetInstance_ID) AS pa, 0 AS asi,', params = [M_Product_ID];
    sql += ' w.Name AS wn, l.Value AS lv FROM M_Storage s INNER JOIN M_Locator l ON (s.M_Locator_ID=l.M_Locator_ID) LEFT JOIN M_LocatorType lt ON (l.M_LocatorType_ID=lt.M_LocatorType_ID) INNER JOIN M_Warehouse w ON (l.M_Warehouse_ID=w.M_Warehouse_ID) WHERE M_Product_ID=?';
    if (M_Warehouse_ID) { sql += ' AND l.M_Warehouse_ID=?'; params.push(M_Warehouse_ID); }
    if (idSet(M_AttributeSetInstance_ID)) { sql += ' AND s.M_AttributeSetInstance_ID=?'; params.push(M_AttributeSetInstance_ID); }
    sql += " AND (s.QtyOnHand<>0 OR s.QtyReserved<>0 OR s.QtyOrdered<>0) AND COALESCE(lt.IsAvailableForReservation,'Y')='Y'";
    if (!showDetail) sql += ' GROUP BY productAttribute(s.M_AttributeSetInstance_ID), w.Name, l.Value';
    return { sql: sql + ' ORDER BY l.Value', params: params };
  }
  // initAtpTab orders part (java:947-): open order lines with a reservation; PO adds to QtyOrdered, others to QtyReserved
  function atpOrdersSql(M_Warehouse_ID, M_AttributeSetInstance_ID, M_Product_ID) {
    var sql = 'SELECT COALESCE(ol.DatePromised, o.DatePromised) AS dp, ol.QtyReserved AS q, productAttribute(ol.M_AttributeSetInstance_ID) AS pa, ol.M_AttributeSetInstance_ID AS asi, dt.DocBaseType AS bt, bp.Name AS bp, ' +
      "dt.PrintName || ' ' || o.DocumentNo AS dn, w.Name AS wn FROM C_Order o INNER JOIN C_OrderLine ol ON (o.C_Order_ID=ol.C_Order_ID) INNER JOIN C_DocType dt ON (o.C_DocType_ID=dt.C_DocType_ID) " +
      'INNER JOIN M_Warehouse w ON (ol.M_Warehouse_ID=w.M_Warehouse_ID) INNER JOIN C_BPartner bp ON (o.C_BPartner_ID=bp.C_BPartner_ID) WHERE ol.QtyReserved<>0 AND ol.M_Product_ID=?', params = [M_Product_ID];
    if (M_Warehouse_ID) { sql += ' AND ol.M_Warehouse_ID=?'; params.push(M_Warehouse_ID); }
    if (idSet(M_AttributeSetInstance_ID)) { sql += ' AND ol.M_AttributeSetInstance_ID=?'; params.push(M_AttributeSetInstance_ID); }
    return { sql: sql + ' ORDER BY o.DatePromised', params: params };
  }
  // m_sqlProductprice (java:382-399): bomPrice* are the DB functions; Margin = Std - Limit
  function priceSql() {
    return 'SELECT plv.Name AS n, plv.ValidFrom AS vf, bomPriceList(pp.M_Product_ID, pp.M_PriceList_Version_ID) AS PriceList, bomPriceStd(pp.M_Product_ID, pp.M_PriceList_Version_ID) AS PriceStd, ' +
      'bomPriceStd(pp.M_Product_ID, pp.M_PriceList_Version_ID)-bomPriceLimit(pp.M_Product_ID, pp.M_PriceList_Version_ID) AS Margin, bomPriceLimit(pp.M_Product_ID, pp.M_PriceList_Version_ID) AS PriceLimit ' +
      "FROM M_ProductPrice pp INNER JOIN M_PriceList_Version plv ON (pp.M_PriceList_Version_ID = plv.M_PriceList_Version_ID) WHERE pp.M_Product_ID = ? AND plv.IsActive = 'Y' AND pp.IsActive = 'Y' ORDER BY plv.ValidFrom DESC";
  }
  // renderContentPane substitute / related tabs (java:328-362): the same view, RowType 'S' / 'R'; the price list version comes from the window's criteria
  function substRelSql(rowType, M_Product_ID, M_PriceList_Version_ID) {
    return { sql: 'SELECT orgname AS orgname, (Select Value from M_Product p where p.M_Product_ID=M_PRODUCT_SUBSTITUTERELATED_V.Substitute_ID) AS value, Name AS name, QtyAvailable AS qtyavailable, QtyOnHand AS qtyonhand, QtyReserved AS qtyreserved, PriceStd AS pricestd ' +
      "FROM M_PRODUCT_SUBSTITUTERELATED_V WHERE M_Product_ID = ? AND M_PriceList_Version_ID = ? and RowType = '" + rowType + "'", params: [M_Product_ID, M_PriceList_Version_ID] };
  }
  function substRelTab(id, label, rowType) {
    return { id: id, label: label, load: function (c, pid) {
      var b = substRelSql(rowType, pid, Number(c.M_PriceList_Version_ID) || 0), r = tipQ(b.sql, b.params);
      return { cols: ['Warehouse', 'Value', 'Name', 'QtyAvailable', 'QtyOnHand', 'QtyReserved', 'PriceStd'], rows: r.map(function (x) { return [x.orgname, x.value, x.name, num(x.qtyavailable), num(x.qtyonhand), num(x.qtyreserved), num(x.pricestd)]; }) }; } };
  }
  function num(x) { return x == null ? 0 : Number(x); }
  function pageSize(client) { var r = []; try { r = adQ("SELECT value AS v FROM ad_sysconfig WHERE name='ZK_PAGING_SIZE' AND isactive='Y' AND ad_client_id IN (0,?) ORDER BY ad_client_id DESC", [Number(client) || 0]); } catch (e) {} return r.length ? Number(r[0].v) || 25 : 25; }
  HOOKS['M_PRODUCT'] = {
    // InfoProductWindow.initParameters:~470 — M_Warehouse_ID from the context; here the session org's AD_OrgInfo warehouse (no login-warehouse pick in this app)
    initContext: function (ctx, opts) {
      ctx.M_Warehouse_ID = Number(ctx.M_Warehouse_ID || ctx.m_warehouse_id || ctx['#M_Warehouse_ID']) || null; if (ctx.M_Warehouse_ID) return;   // the window's, else the login's
      var org = opts.orgId; if (org == null) return;
      var r = adQ('SELECT m_warehouse_id AS w FROM ad_orginfo WHERE ad_org_id=?', [org]);
      if (r.length && r[0].w) ctx.M_Warehouse_ID = r[0].w;
    },
    // InfoProductWindow.getSQLFilter: warehouse selected ⇒ p.IsSummary='N'
    baseFilter: function (c) { return idSet(c.M_Warehouse_ID) ? "p.IsSummary='N'" : ''; },
    // InfoProductWindow.prepareTable: empty OrderBy && warehouse selected ⇒ "QtyAvailable DESC"
    defaultOrder: function (c, def, disp) {
      if (!(idSet(c.M_Warehouse_ID))) return '';
      var i = disp.findIndex(function (d) { return d.columnname === 'QtyAvailable'; }); return i >= 0 ? 'c' + i + ' DESC' : '';
    },
    tabs: [
      { id: 'stock', label: 'WarehouseStock', load: function (c, pid) {   // renderContentPane: M_PRODUCT_STOCK_V GROUP BY Warehouse, showTotals
          var r = tipQ(stockSql(), [pid]);
          var rows = r.map(function (x) { return [x.wh, num(x.av), num(x.oh), num(x.rs)]; });
          return { cols: ['Warehouse', 'QtyAvailable', 'QtyOnHand', 'QtyReserved'], rows: rows, totals: ['Total', rows.reduce(function (a, x) { return a + x[1]; }, 0), rows.reduce(function (a, x) { return a + x[2]; }, 0), rows.reduce(function (a, x) { return a + x[3]; }, 0)] }; } },
      { id: 'desc', label: 'Description', load: function (c, pid) { var r = tipQ('SELECT documentnote AS n FROM m_product WHERE m_product_id=?', [pid]); return { text: r.length && r[0].n ? r[0].n : '' }; } },
      substRelTab('substitute', 'Substitute_ID', 'S'), substRelTab('related', 'RelatedProduct_ID', 'R'),   // the tabs in legacy's order (:408-470)
      { id: 'atp', label: 'ATP', detailToggle: 'showDetailAtp', load: function (c, pid, st) {   // initAtpTab:~705-880
          var wh = Number(c.M_Warehouse_ID) || 0, rows = [], qty = 0;
          var q1 = atpSql(!!st.detail, wh, 0, pid);
          tipQ(q1.sql, q1.params).forEach(function (x) { qty += num(x.oh); var asi = x.pa == null ? '' : String(x.pa); if (st.detail && asi === '') asi = '{' + (x.asi || 0) + '}'; rows.push(['', num(x.oh), '', num(x.od), num(x.rs), x.lv, asi, '', x.wn]); });   // java:918-935
          var q2 = atpOrdersSql(wh, 0, pid);
          tipQ(q2.sql, q2.params).forEach(function (x) {                                                    // java:975-1000
            var po = x.bt === 'POO', oq = num(x.q); if (po) qty += oq; else qty -= oq;
            var asi = x.pa == null ? '' : String(x.pa); if (st.detail && asi === '') asi = '{' + (x.asi || 0) + '}';
            rows.push([String(x.dp || '').slice(0, 10), qty, x.bp, po ? oq : '', po ? '' : oq, '', asi, x.dn, x.wn]);
          });
          return { cols: ['Date', 'QtyOnHand', 'C_BPartner_ID', 'QtyOrdered', 'QtyReserved', 'M_Locator_ID', 'M_AttributeSetInstance_ID', 'DocumentNo', 'M_Warehouse_ID'], rows: rows }; } },
      { id: 'price', label: 'Price', load: function (c, pid) {   // m_sqlProductprice (java:382-399), run as written
          var r = tipQ(priceSql(), [pid]);
          return { cols: ['PriceListVersion', 'ValidFrom', 'PriceList', 'PriceStd', 'Margin', 'PriceLimit'], rows: r.map(function (x) { return [x.n, String(x.vf || '').slice(0, 10), num(x.pricelist), num(x.pricestd), num(x.margin), num(x.pricelimit)]; }) }; } }
    ]
  };

  g.AdInfoWindow = { open: open, search: search, generalDefinition: generalDefinition, defaultOf: defaultOf, parseText: parseText, query: tipQ, register: function (table, hook) { HOOKS[String(table).toUpperCase()] = hook; }, parseContextForSql: parseContextForSql, buildInfoSql: buildInfoSql, hook: function (t) { return HOOKS[String(t).toUpperCase()] || {}; }, stockSql: stockSql, atpSql: atpSql, atpOrdersSql: atpOrdersSql, priceSql: priceSql, substRelSql: substRelSql, definition: definition };
})(typeof window !== 'undefined' ? window : globalThis);
