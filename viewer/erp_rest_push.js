/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// erp_rest_push.js — push a Project Order into a REAL, EXTERNAL legacy iDempiere over its stock
// ADInterface REST webservices (org.idempiere.webservices — no plugin needed on the target server).
// prompts/BIM_OOTB_LEGACY_IDEMPIERE_INTEGRATION.md §3 — the locked write footprint:
//   creates  M_Product / M_Product_Category (find-or-create) → C_Project → C_ProjectPhase →
//            C_ProjectTask → C_ProjectLine.
//   NEVER creates C_BPartner, C_Order/PO, or any GL/Fact_Acct row.
// Wire contract verified against real source (~/idempiere-dev-setup, org.idempiere.webservices):
//   ModelADService.java (JAX-RS paths) + WEB-INF/xsd/idempiere-schema.xsd (ModelCRUDRequest/
//   ADLoginRequest/DataRow/StandardResponse/WindowTabData shapes) — nothing here is guessed.
// Auth is STATELESS per call: ADLoginRequest{user,pass,lang,ClientID,RoleID,OrgID,WarehouseID,stage}
// rides inside every request body; there is no separate login/session step at this layer.
// Every column written must be pre-registered in a WS_WebServiceType field whitelist on the target
// instance (§5 cheatsheet) — ModelADServiceImpl.scanFields throws "input column X not allowed"
// otherwise. This module does not (cannot) fix that — it is a target-instance config step.
// Uses XML request/response bodies, not JSON — the endpoint accepts both, but the JSON form is an
// unverified XMLBeans auto-conversion; XML is unambiguous straight from the XSD.
// Dual export: node (require → tests/poc_erp_rest_push.js) + browser (window.ErpRestPush).

(function (global) {
  'use strict';

  var _fetch = (typeof fetch !== 'undefined') ? fetch : null;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ── §XML — build one ModelCRUDRequest body, per idempiere-schema.xsd ──────────────────────────
  function buildCrudXml(login, crud) {
    var fields = (crud.fields || []).map(function (f) {
      return '<field column="' + esc(f.column) + '"><val>' + esc(f.val) + '</val></field>';
    }).join('');
    var dataRow = fields ? ('<DataRow>' + fields + '</DataRow>') : '';
    return '<?xml version="1.0" encoding="UTF-8"?>' +
      '<ModelCRUDRequest xmlns="http://idempiere.org/ADInterface/1_0">' +
      '<ModelCRUD>' +
      '<serviceType>' + esc(crud.serviceType) + '</serviceType>' +
      '<TableName>' + esc(crud.tableName) + '</TableName>' +
      '<RecordID>' + (crud.recordId || 0) + '</RecordID>' +
      '<Action>' + esc(crud.action) + '</Action>' +
      dataRow +
      '</ModelCRUD>' +
      '<ADLoginRequest>' +
      '<user>' + esc(login.user) + '</user>' +
      '<pass>' + esc(login.pass) + '</pass>' +
      '<lang>' + esc(login.lang || 'en_US') + '</lang>' +
      '<ClientID>' + (login.clientId || 0) + '</ClientID>' +
      '<RoleID>' + (login.roleId || 0) + '</RoleID>' +
      '<OrgID>' + (login.orgId || 0) + '</OrgID>' +
      '<WarehouseID>' + (login.warehouseId || 0) + '</WarehouseID>' +
      '<stage>' + (login.stage || 0) + '</stage>' +
      '</ADLoginRequest>' +
      '</ModelCRUDRequest>';
  }

  // what esc() and the server's own writer put in place of a character: without it a name with & read back as another name, and was made a second time
  function unesc(s) {
    var N = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
    return String(s).replace(/&(#x[0-9a-fA-F]+|#\d+|lt|gt|quot|apos|amp);/g, function (_, e) { return N[e] || String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)); });
  }

  // ── §XML-PARSE — minimal, tolerant extraction (no external XML lib assumed) ───────────────────
  function tag(xml, name) {
    var m = xml.match(new RegExp('<' + name + '[^>]*>([\\s\\S]*?)</' + name + '>'));
    return m ? m[1] : null;
  }
  function attr(xml, tagName, attrName) {
    var m = xml.match(new RegExp('<' + tagName + '\\b[^>]*\\b' + attrName + '="([^"]*)"'));
    return m ? m[1] : null;
  }
  // A real iDempiere prefixes every reply element with a namespace (`<_0:StandardResponse IsError="true" xmlns:_0=…>`, measured on the local pilot 2026-11-02 — prompts/CAPEX_DASHBOARD.md
  //   §12.1 D3); without this every refusal read as success with RecordID null and every find saw 0 rows. Element prefixes are dropped before parsing (attributes untouched).
  function unprefix(xml) { return String(xml == null ? '' : xml).replace(/<(\/?)[A-Za-z_][\w.-]*:/g, '<$1'); }
  function parseStandardResponse(xml) {
    xml = unprefix(xml);
    var isErrorAttr = attr(xml, 'StandardResponse', 'IsError');
    var recordIdAttr = attr(xml, 'StandardResponse', 'RecordID');
    return {
      isError: isErrorAttr === 'true',
      recordId: recordIdAttr != null ? parseInt(recordIdAttr, 10) : null,
      error: tag(xml, 'Error')
    };
  }
  function parseWindowTabData(xml) {
    xml = unprefix(xml);
    var rows = [];
    var rowRe = /<DataRow>([\s\S]*?)<\/DataRow>/g, rm;
    while ((rm = rowRe.exec(xml))) {
      var row = {};
      var fieldRe = /<field\b([^>]*)>([\s\S]*?)<\/field>/g, fm;
      while ((fm = fieldRe.exec(rm[1]))) {
        var col = (fm[1].match(/column="([^"]*)"/) || [])[1];
        var val = tag(fm[2], 'val');
        if (col != null) row[col] = val == null ? val : unesc(val);
      }
      rows.push(row);
    }
    return { rows: rows, rowCount: parseInt(tag(xml, 'RowCount') || '0', 10), success: tag(xml, 'Success') === 'true', error: tag(xml, 'Error') };
  }

  // ── §CALL — one HTTP round-trip; logs §ERP_REST every call (Log Mandate) ──────────────────────
  var _calls = 0;
  function call(baseUrl, path, login, crud) {
    _calls++;
    if (!_fetch) return Promise.reject(new Error('no fetch available'));
    var url = baseUrl.replace(/\/$/, '') + '/ADInterface/services/rest/model_adservice/' + path;
    var body = buildCrudXml(login, crud);
    console.log('§ERP_REST_CALL path=' + path + ' table=' + crud.tableName + ' action=' + crud.action + (crud.keys ? ' keys=' + crud.keys.map(function (k) { return k.column + '=' + k.val; }).join(',') : ''));
    return _fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/xml', 'Accept': 'application/xml' }, body: body })
      .then(function (res) { return res.text().then(function (text) { return { status: res.status, text: text }; }); })
      .then(function (r) {
        console.log('§ERP_REST_RESP path=' + path + ' status=' + r.status + ' len=' + r.text.length);
        return r;
      });
  }

  // ── §QUERY-KEYS — read by DataRow KEY fields, never by a Filter string ───────────────────────────
  // iDempiere forbids a FREE `Filter` web-service parameter (MWebServicePara.beforeSave :114-121, IDEMPIERE-1784) and a Filter may only be Constant (ModelADServiceImpl.validateParameter
  //   :307-338); the safe lookup is queryData's DataRow path (ModelADServiceImpl.queryData :1470-1500): every DataRow field that the query type whitelists as a WS_WebServiceFieldInput becomes
  //   `col LIKE ?` for CHAR columns, `col=?` otherwise, bound from the DataRow; a column not whitelisted throws "input column X not allowed" (:1494-1498).
  // keys = [{column,val}]. Because CHAR keys are matched with LIKE, `_` and `%` in a key are WILDCARDS: the rows that come back are re-checked here for EXACT equality on every key
  //   column (ids as numbers, everything else as strings) and the extras are dropped + logged (§ERP_REST_LIKE_EXTRA). A literal backslash is LIKE's escape, so it is doubled on the wire.
  function likeSafe(v) { return typeof v === 'string' ? v.replace(/\\/g, '\\\\') : v; }
  function exactRows(rows, keys) {
    return rows.filter(function (r) {
      return keys.every(function (k) {
        var got = r[k.column];
        if (got == null) return false;
        return typeof k.val === 'number' ? Number(got) === k.val : String(got) === String(k.val);
      });
    });
  }
  // the one owner of every legacy read we make: returns the rows (column-name case as the server sends) whose key columns EQUAL keys; throws on any fault (an HTTP 500 = a legacy fault such as
  //   "input column X not allowed" / "invalid parameter Filter" — it must never read as "0 rows", which would create a duplicate).
  function queryRows(baseUrl, login, serviceType, tableName, keys) {
    keys = keys || [];
    var wire = keys.map(function (k) { return { column: k.column, val: likeSafe(k.val) }; });
    return call(baseUrl, 'query_data', login, { serviceType: serviceType, tableName: tableName, action: 'Read', fields: wire, keys: keys })
      .then(function (r) {
        if (r.status !== 200 || r.text.indexOf('WindowTabData') < 0) throw new Error('§ERP_REST_QUERY_ERR ' + tableName + ': HTTP ' + r.status + ' ' + String(r.text).slice(0, 160));
        var parsed = parseWindowTabData(r.text);
        if (parsed.error) throw new Error('§ERP_REST_QUERY_ERR ' + tableName + ': ' + parsed.error);
        var rows = exactRows(parsed.rows, keys);
        if (rows.length !== parsed.rows.length) console.log('§ERP_REST_LIKE_EXTRA table=' + tableName + ' dropped=' + (parsed.rows.length - rows.length) + ' kept=' + rows.length);
        return rows;
      });
  }

  // ── §FIND-OR-CREATE — query_data by natural-key DataRow fields, create_data if no EXACT row ─────
  // serviceType: a WS_WebServiceType.Value, or { query, create } — legacy binds a type to ONE method (AbstractService.authenticate :223-252, "Service type X not configured"), so a real
  //   server needs a read type for query_data and a create type for create_data (prompts/CAPEX_DASHBOARD.md §12.1 D1). A plain string = the same type for both (the stand-in only).
  function findOrCreate(baseUrl, login, serviceType, tableName, keys, fields) {
    var qType = serviceType && typeof serviceType === 'object' ? serviceType.query : serviceType;
    var cType = serviceType && typeof serviceType === 'object' ? serviceType.create : serviceType;
    return queryRows(baseUrl, login, qType, tableName, keys)
      .then(function (rows) {
        var idCol = tableName + '_ID';
        if (rows.length > 0 && rows[0][idCol]) {
          console.log('§ERP_REST_FOUND table=' + tableName + ' id=' + rows[0][idCol] + ' (+0)');
          return { id: parseInt(rows[0][idCol], 10), created: false, row: rows[0] };
        }
        return createRow(baseUrl, login, cType, tableName, fields);
      });
  }
  // create_data. A field flagged `soft` is one the target may not take (its plugin does not list the column, or its login has no such value): legacy then refuses the WHOLE row and keeps nothing,
  //   so the row is sent again without that field, and the answer names it (`without`). Any other refusal stops the push.
  function createRow(baseUrl, login, cType, tableName, fields, without) {
    return call(baseUrl, 'create_data', login, { serviceType: cType, tableName: tableName, action: 'Create', fields: fields }).then(function (r2) {
      var resp = parseStandardResponse(r2.text);
      if (!resp.isError) { console.log('§ERP_REST_CREATED table=' + tableName + ' id=' + resp.recordId); return { id: resp.recordId, created: true, without: without || [] }; }
      var m = /input column (\w+) /.exec(resp.error || ''), soft = m && fields.filter(function (f) { return f.soft && f.column === m[1]; })[0];
      if (!soft) throw new Error('§ERP_REST_CREATE_ERR ' + tableName + ': ' + resp.error);
      console.log('§ERP_REST_SOFT_FIELD table=' + tableName + ' column=' + soft.column + ' refused, sent again without it: ' + String(resp.error).slice(0, 160));
      return createRow(baseUrl, login, cType, tableName, fields.filter(function (f) { return f !== soft; }), (without || []).concat(soft.column));
    });
  }

  // ── §UNION-ON-UPDATE — a plan field flagged `union:true` is not part of the create: once the row exists (found or just created) its legacy value is READ, merged with the plan's value by
  // the CALLER'S rule (cfg.unionValue(prev, planVal) -> string — for Note that is find_erp_push.js _linkBackStore, the ONE owner, so both stores merge by the same rule) and written back through
  // the table's UPDATE service type (svc[table].update). No column or table name lives here: the plan's field carries the column, a log tag and the flag. FAIL SOFT, field by field: a legacy
  // site without the update type (a pack older than 2Pack_13.1.2), a refusal, or a missing rule logs `§<tag> skipped=<message>` and the rest of the push goes on.
  // After the write the value is read back and compared: legacy truncates a String at the column's length (PO.java:1078-1083), which must never pass silently (`§<tag> MISMATCH`).
  function unionField(cfg, tableName, rec, keys, f) {
    var baseUrl = cfg.baseUrl, login = cfg.login, tag = '§' + (f.tag || 'LEGACY_UNION'), ty = cfg.serviceTypes && cfg.serviceTypes[tableName];
    var qType = ty && typeof ty === 'object' ? ty.query : ty, uType = ty && typeof ty === 'object' ? ty.update : null;
    var skip = function (why) { console.log(tag + ' skipped=' + String(why).replace(/\s+/g, ' ').slice(0, 300) + ' table=' + tableName + ' column=' + f.column); return { skipped: true }; };
    if (typeof cfg.unionValue !== 'function') return Promise.resolve(skip('no union rule supplied by the caller'));
    if (!uType) return Promise.resolve(skip('no update service type configured for ' + tableName));
    var prev = '';
    if (!rec.created) {
      if (!rec.row || !(f.column in rec.row)) return Promise.resolve(skip('legacy query type does not return column ' + f.column));
      prev = rec.row[f.column] == null ? '' : String(rec.row[f.column]);
    }
    var next = cfg.unionValue(prev, String(f.val));
    if (next === prev) { console.log(tag + ' unchanged table=' + tableName + ' column=' + f.column + ' id=' + rec.id + ' len=' + next.length); return Promise.resolve({ unchanged: true }); }
    return call(baseUrl, 'update_data', login, { serviceType: uType, tableName: tableName, action: 'Update', recordId: rec.id, fields: [{ column: f.column, val: next }] })
      .then(function (r) {
        var resp = parseStandardResponse(r.text);
        if (r.status !== 200 || resp.isError) throw new Error(resp.error || ('HTTP ' + r.status + ' ' + String(r.text).slice(0, 200)));
        return queryRows(baseUrl, login, qType, tableName, keys);
      })
      .then(function (rows) {
        var got = rows[0] && rows[0][f.column] != null ? String(rows[0][f.column]) : '';
        console.log(tag + (got === next ? ' updated' : ' MISMATCH') + ' table=' + tableName + ' column=' + f.column + ' id=' + rec.id + ' prevLen=' + prev.length + ' wroteLen=' + next.length + ' storedLen=' + got.length);
        return { updated: got === next };
      })
      .catch(function (e) { return skip(e && e.message); });
  }
  function createFields(fields) { return (fields || []).filter(function (f) { return !f.union; }); }   // union fields are applied after the row exists, never sent in a create
  function unionFields(cfg, tableName, rec, keys, fields) {
    var chain = Promise.resolve();
    (fields || []).filter(function (f) { return f.union; }).forEach(function (f) { chain = chain.then(function () { return unionField(cfg, tableName, rec, keys, f); }); });
    return chain;
  }

  // ── §PUSH — the locked write footprint, in order ──────────────────────────────────────────────
  // plan = { building, phases: [ { name, seqno, startDate, endDate, plannedAmt,
  //            tasks: [ { name } ],
  //            lines: [ { productValue, productName, categoryName, qty, price, plannedAmt } ] } ] }
  // Optional (the twin push, CAPEX_DASHBOARD.md §12.1): plan.name; plan.fields / phase.fields / task.fields / line.fields / line.productFields / line.categoryFields = extra
  //   [{column,val}] input columns appended to that row's create (the target's whitelist decides; `soft`: createRow above); line.taskName links the line to that phase's task (C_ProjectTask_ID);
  //   line.plannedAmt omitted ⇒ not sent (legacy computes it: MProjectLine.beforeSave :212).
  //   line.tag = the line is told from others of its product and task by its description (bim-compiler prompts/datacentre_cabling.md §B7.5): a cable of a step.
  // cfg.onProgress(done, total) after every line. A lookup is asked once a push; the lines of a phase are read in ONE query and compared here. Stopped half way, the next push goes on from there.
  // Resolves { projectId, created, without, there } — without = the soft fields this target does not hold for the project; there = what became of the lines that stood there already (`said` below).
  function pushProjectOrder(cfg, plan) {
    var baseUrl = cfg.baseUrl, login = cfg.login;
    var svc = cfg.serviceTypes || {}; // per-table WS_WebServiceType.Value (§5 #2 registration)
    var created = { categories: 0, products: 0, projects: 0, phases: 0, tasks: 0, lines: 0 }, seen = {}, done = 0, t0 = Date.now(), calls0 = _calls;
    var said = { changed: 0, ordered: 0, differ: 0, extra: 0 };   // lines that stood there already: changed | kept because ordered | kept because this target cannot be told | not in this plan
    var total = (plan.phases || []).reduce(function (n, p) { return n + (p.lines || []).length; }, 0);
    function type(table, was) { return svc[table] || was; }
    function once(table, was, count, keys, fields) {
      var k = table + JSON.stringify(keys);
      return seen[k] || (seen[k] = findOrCreate(baseUrl, login, type(table, was), table, keys, fields).then(function (r) { if (r.created) created[count] = (created[count] || 0) + 1; return r; }));
    }
    function inOrder(list, fn) { return (list || []).reduce(function (chain, x) { return chain.then(function () { return fn(x); }); }, Promise.resolve()); }

    var projKeys = [{ column: 'Value', val: plan.building }], softs = (plan.fields || []).filter(function (f) { return f.soft; });
    return findOrCreate(baseUrl, login, type('C_Project', 'BIMOOTB_Project'), 'C_Project',
      projKeys,
      [{ column: 'Value', val: plan.building }, { column: 'Name', val: plan.name || ('BIM: ' + plan.building) }].concat(createFields(plan.fields)))
      .then(function (proj) {
        if (proj.created) created.projects++;
        // a project that stands there already: the soft fields it holds no value for (an earlier plugin made it) are named, never filled in over a person's hand
        else proj.without = softs.filter(function (f) { return proj.row && f.column in proj.row && !(Number(proj.row[f.column]) > 0); }).map(function (f) { return f.column; });
        return unionFields(cfg, 'C_Project', proj, projKeys, plan.fields).then(function () { return proj; });
      })
      .then(function (proj) {
        return inOrder(plan.phases, function (ph) {
          return findOrCreate(baseUrl, login, type('C_ProjectPhase', 'BIMOOTB_ProjectPhase'), 'C_ProjectPhase',
            [{ column: 'C_Project_ID', val: proj.id }, { column: 'Name', val: ph.name }],
            [{ column: 'C_Project_ID', val: proj.id }, { column: 'Name', val: ph.name },
             { column: 'SeqNo', val: ph.seqno }, { column: 'StartDate', val: ph.startDate }, { column: 'EndDate', val: ph.endDate }].concat(ph.fields || []))
            .then(function (phase) {
              if (phase.created) created.phases++;
              var taskIds = {}, have = [];
              return inOrder(ph.tasks, function (t) {
                return findOrCreate(baseUrl, login, type('C_ProjectTask', 'BIMOOTB_ProjectTask'), 'C_ProjectTask',
                  [{ column: 'C_ProjectPhase_ID', val: phase.id }, { column: 'Name', val: t.name }],
                  [{ column: 'C_ProjectPhase_ID', val: phase.id }, { column: 'Name', val: t.name }].concat(t.fields || []))
                  .then(function (task) { if (task.created) created.tasks++; taskIds[t.name] = task.id; });
              }).then(function () {
                if (phase.created || !(ph.lines || []).length) return [];
                var lt = type('C_ProjectLine', 'BIMOOTB_ProjectLine');
                return queryRows(baseUrl, login, lt && typeof lt === 'object' ? lt.query : lt, 'C_ProjectLine', [{ column: 'C_ProjectPhase_ID', val: phase.id }]);
              }).then(function (rows) {
                have = rows.map(function (r) { return { id: Number(r.C_ProjectLine_ID), product: Number(r.M_Product_ID), task: Number(r.C_ProjectTask_ID) || null, text: r.Description, told: 'Description' in r,
                  qty: r.PlannedQty, price: r.PlannedPrice, ordered: Number(r.C_OrderPO_ID) > 0 || Number(r.C_Order_ID) > 0 }; });
                return inOrder(ph.lines, function (ln) { return line(proj, phase, ln, taskIds, have); });
              }).then(function () { said.extra += have.filter(function (h) { return !h.met; }).length; });   // lines there that this plan does not have: never deleted, counted
            });
        }).then(function () {
          console.log('§ERP_REST_PUSH_DONE building="' + plan.building + '" projectId=' + proj.id +
            ' created=' + JSON.stringify(created) + ' there=' + JSON.stringify(said) + ' lines=' + total + ' calls=' + (_calls - calls0) + ' ms=' + (Date.now() - t0) + (proj.without && proj.without.length ? ' without=' + proj.without.join(',') : ''));
          return { projectId: proj.id, created: created, without: proj.without || [], there: said };
        });
      });

    // natural key = (phase, product) — plus the line's TASK when it has one: a fold given the 4D programme writes one line per product × 4D task
    // (prompts/CAPEX_DASHBOARD.md §5.1 R1), so (phase, product) alone would find the first storey's line and silently drop the others — plus its TAG when it has one
    function line(proj, phase, ln, taskIds, have) {
      // line.uom = { x12de355, name, fields } — the product's UOM by its natural key on the TARGET (ids differ per instance; a UOM the target lacks is created). §12.1 D6
      var uomStep = ln.uom && ln.uom.x12de355 ? once('C_UOM', 'BIMOOTB_UOM', 'uoms', [{ column: 'X12DE355', val: ln.uom.x12de355 }],
        [{ column: 'X12DE355', val: ln.uom.x12de355 }, { column: 'Name', val: ln.uom.name }].concat(ln.uom.fields || [])) : Promise.resolve(null);
      return uomStep.then(function (uom) {
        return once('M_Product_Category', 'BIMOOTB_ProductCategory', 'categories', [{ column: 'Name', val: ln.categoryName }], [{ column: 'Name', val: ln.categoryName }].concat(ln.categoryFields || []))
          .then(function (cat) {
            return once('M_Product', 'BIMOOTB_Product', 'products', [{ column: 'Value', val: ln.productValue }],
              [{ column: 'Value', val: ln.productValue }, { column: 'Name', val: ln.productName },
               { column: 'M_Product_Category_ID', val: cat.id }].concat((ln.productFields || []).filter(function (f) { return !(uom && f.column === 'C_UOM_ID'); }))
                .concat(uom ? [{ column: 'C_UOM_ID', val: uom.id }] : []));
          });
      }).then(function (prod) {
        var task = ln.taskName != null && taskIds[ln.taskName] ? taskIds[ln.taskName] : null;
        var there = have.filter(function (h) { return h.product === prod.id && (task == null || h.task === task); });
        if (ln.tag != null) {
          if (there.some(function (h) { return !h.told; })) throw new Error('§ERP_REST_TAG this iDempiere does not return the description of a project line: "' + ln.tag + '" cannot be told from the other lines of ' + ln.productValue);
          there = there.filter(function (h) { return h.text === ln.tag; });
        }
        if (there.length) { there[0].met = true; return same(there[0], ln); }
        var lt = type('C_ProjectLine', 'BIMOOTB_ProjectLine');
        return createRow(baseUrl, login, lt && typeof lt === 'object' ? lt.create : lt, 'C_ProjectLine',
          [{ column: 'C_ProjectPhase_ID', val: phase.id }, { column: 'C_Project_ID', val: proj.id },
           { column: 'M_Product_ID', val: prod.id }, { column: 'PlannedQty', val: ln.qty },
           { column: 'PlannedPrice', val: ln.price }]
            .concat(ln.plannedAmt != null ? [{ column: 'PlannedAmt', val: ln.plannedAmt }] : [])
            .concat(task != null ? [{ column: 'C_ProjectTask_ID', val: task }] : [])
            .concat(ln.fields || [])).then(function () { created.lines++; have.push({ met: true, product: prod.id, task: task, text: ln.tag, told: true }); });
      }).then(function () { done++; if (cfg.onProgress) cfg.onProgress(done, total); });
    }
    // a line that stands there. Its quantity follows the plan. A price is written only where none is set there: one that is there may be a person's, it stays and the difference is counted.
    // A line that is ordered there already is not touched.
    function same(h, ln) {
      var off = function (a, b) { return a != null && b != null && Math.abs(Number(a) - Number(b)) > 1e-6; };
      var qty = off(h.qty, ln.qty), price = off(h.price, ln.price) && Number(ln.price) !== 0, set = price && !(Number(h.price) !== 0);
      if (!qty && !price) return;
      var lt = type('C_ProjectLine', null), uType = lt && typeof lt === 'object' ? lt.update : null, was = h.qty + ' x ' + h.price + ', the plan ' + ln.qty + ' x ' + ln.price, text = (ln.fields || []).filter(function (f) { return f.column === 'Description'; })[0];
      var keep = function (k, why) { said[k]++; console.log('§ERP_REST_LINE_KEPT id=' + h.id + ' ' + was + ' reason=' + why); };
      if (h.ordered) return keep('ordered', 'ordered');
      if (!uType) return keep('differ', 'no update service type');
      if (price && !set) keep('differ', 'the price there stays');
      if (!qty && !set) return;
      return call(baseUrl, 'update_data', login, { serviceType: uType, tableName: 'C_ProjectLine', action: 'Update', recordId: h.id,
        fields: (qty ? [{ column: 'PlannedQty', val: ln.qty }] : []).concat(set ? [{ column: 'PlannedPrice', val: ln.price }] : []).concat(ln.tag == null && text ? [text] : []) }).then(function (r) {
        var resp = parseStandardResponse(r.text);
        if (r.status !== 200 || resp.isError) return keep('differ', String(resp.error || 'HTTP ' + r.status).slice(0, 160));
        said.changed++; console.log('§ERP_REST_LINE_CHANGED id=' + h.id + ' ' + was);
      });
    }
  }

  var API = { pushProjectOrder: pushProjectOrder, queryRows: queryRows, exactRows: exactRows, buildCrudXml: buildCrudXml, parseStandardResponse: parseStandardResponse, parseWindowTabData: parseWindowTabData };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.ErpRestPush = API;
})(typeof self !== 'undefined' ? self : this);
