// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — plan_view.js: the 4D/5D page for a PLAN THAT HAS NO MODEL (spec: prompts/mfg/LIBERO_MRP_SPEC.md §PLAN-VIEW; bim-compiler
//   prompts/FILM_CIVILWORKS_ERP_LIBERO.md §14.2 + §14.11). Witness: W-PLAN-VIEW (viewer/tests/witness_plan_view.js). READ THE LOG: the §PLAN_VIEW lines carry the evidence.
// THE ISSUE: boq_charts.html works every cost and chart out from MODEL ELEMENTS; a programme that arrives from the ERP (its material + capacity plan) has dated, costed, linked tasks and
//   no element, so that page said "No data". This module draws such a plan from the SAME schedule tables, read by the SAME readers (ScheduleAuthor.activeSchedule,
//   ScheduleRead4D.readTasks): nothing here schedules or prices - dates, links, quantities and costs are the plan's own (task_cost, §PLAN_COST).
// WHAT IT ADDS, each a display rule stated here and judged by the witness:
//   - a bar starts on a WORKING day: a start that falls on a day the plan's own calendar (calendars.raw) marks off moves to the next working day (never past the finish);
//   - cost over time: a purchase is spent the day it arrives (its finish); any other task's cost is spread evenly over the working days it spans. The curve sums to the plan total.
// HAND-OVER from the ERP (erp/plugins/bim_document.mjs, process "Master Schedule 4D/5D"): one JSON object { schedule, rates, template } under localStorage key 'erp_plan:<id>'
//   (IndexedDB 'erp_plan' / 'plans' when it does not fit); the page is opened at boq_charts.html?plan=<id> and stores it with the viewer's ONE writer (ForeignSchedule.adoptIntoDb).
// PURE part = build(db): node-testable, no DOM. render(root, model, payload) draws; boot(id, SQL) loads + adopts + draws.
(function (global) {
  'use strict';
  var DAY = 86400000, DOW = ['onsunday', 'onmonday', 'ontuesday', 'onwednesday', 'onthursday', 'onfriday', 'onsaturday'];
  function dn(s) { return Math.round(Date.parse(String(s).slice(0, 10) + 'T00:00:00Z') / DAY); }
  function ds(n) { return new Date(n * DAY).toISOString().slice(0, 10); }
  function dow(n) { return new Date(n * DAY).getUTCDay(); }
  function rows(db, sql, p) { try { var r = p ? db.exec(sql, p) : db.exec(sql); return r.length ? r[0].values : []; } catch (e) { return []; } }
  function log(m) { try { console.log(m); } catch (e) {} }

  // the plan's own working week: the first calendars.raw that states the seven on<day> flags; null = none stated (then every day counts, nothing is assumed)
  function workingDays(db) {
    var rs = rows(db, 'SELECT raw FROM calendars');
    for (var i = 0; i < rs.length; i++) {
      var o = null; try { o = JSON.parse(rs[i][0]); } catch (e) { o = null; }
      if (o && DOW.every(function (k) { return o[k] === 'Y' || o[k] === 'N'; })) { var wd = DOW.map(function (k) { return o[k] === 'Y'; }); if (wd.some(Boolean)) return wd; }
    }
    return null;
  }

  function build(db, opts) {
    opts = opts || {};
    var SA = opts.scheduleAuthor || global.ScheduleAuthor, RD = opts.scheduleRead || global.ScheduleRead4D;
    if (!db || !SA || !RD) { log('§PLAN_VIEW none reason=readers_not_loaded'); return null; }
    var sched = null; try { sched = SA.activeSchedule(db); } catch (e) { sched = null; }
    if (!sched) { log('§PLAN_VIEW none reason=no_active_schedule'); return null; }
    var read = RD.readTasks(db, { scheduleAuthor: SA, rules: {}, laborRates: {}, equipmentAllocation: {}, equipmentRates: {}, hierarchy: {}, quiet: true });
    if (!read || !read.length) { log('§PLAN_VIEW none reason=no_dated_tasks schedule=' + sched.id); return null; }
    var name = (rows(db, 'SELECT name FROM schedules WHERE schedule_id=?', [sched.id])[0] || [sched.id])[0] || sched.id;
    var parentOf = {}, sumName = {}, srcOf = {};
    rows(db, 'SELECT task_id, wbs_parent, name, is_summary FROM tasks WHERE schedule_id=?', [sched.id]).forEach(function (r) { if (r[3]) sumName[r[0]] = r[2]; else parentOf[r[0]] = r[1]; });
    rows(db, 'SELECT task_id, source FROM task_cost').forEach(function (r) { srcOf[r[0]] = r[1]; });
    var wd = workingDays(db), isWork = function (n) { return !wd || wd[dow(n)]; };
    var tasks = [], groups = {}, order = [], total = 0, costed = 0, shifted = 0, links = 0, currency = null, dayCost = {};
    read.forEach(function (t) {
      var s = dn(t.startDate), f = dn(t.finishDate), s0 = s;
      while (!isWork(s) && s < f) s++;                                       // a bar starts on a working day
      if (s !== s0) shifted++;
      var gid = parentOf[t.taskId] != null ? parentOf[t.taskId] : '(none)';
      var g = groups[gid]; if (!g) { g = groups[gid] = { id: gid, name: sumName[gid] || 'Other tasks', tasks: 0, start: s, finish: f, cost: 0, qty: 0, uom: null, mixedUom: false }; order.push(gid); }
      var cost = t.planCost == null ? null : Number(t.planCost);
      g.tasks++; if (s < g.start) g.start = s; if (f > g.finish) g.finish = f;
      if (cost != null) { g.cost += cost; total += cost; costed++; if (t.planCurrency) currency = t.planCurrency; }
      if (t.qty != null && t.guids && !t.guids.length) { if (g.uom == null) g.uom = t.uom; else if (g.uom !== t.uom) g.mixedUom = true; g.qty += Number(t.qty) || 0; }
      var preds = (t.predecessors || []).map(function (p) { return p.id; }); links += preds.length;
      tasks.push({ id: t.taskId, name: t.name, group: gid, start: ds(s), finish: ds(f), startDay: s, finishDay: f, storedStart: t.startDate, cost: cost, qty: t.qty, uom: t.uom, source: srcOf[t.taskId] || null, preds: preds });
      if (cost) {                                                            // cost over time
        if (srcOf[t.taskId] === 'purchase') dayCost[f] = (dayCost[f] || 0) + cost;
        else { var days = []; for (var d = s; d <= f; d++) if (isWork(d)) days.push(d); if (!days.length) days = [f]; days.forEach(function (d2) { dayCost[d2] = (dayCost[d2] || 0) + cost / days.length; }); }
      }
    });
    var first = Math.min.apply(null, tasks.map(function (t) { return t.startDay; })), last = Math.max.apply(null, tasks.map(function (t) { return t.finishDay; }));
    // weekly buckets, Monday to Sunday, from the Monday on or before the first day
    var w0 = first - ((dow(first) + 6) % 7), curve = [], cum = 0;
    for (var w = w0; w <= last; w += 7) { var c = 0; for (var d3 = w; d3 < w + 7; d3++) c += dayCost[d3] || 0; cum += c; curve.push({ week: ds(w), cost: Math.round(c * 100) / 100, cum: Math.round(cum * 100) / 100 }); }
    var glist = order.map(function (id) { var g = groups[id]; return { id: g.id, name: g.name, tasks: g.tasks, start: ds(g.start), finish: ds(g.finish), startDay: g.start, finishDay: g.finish,
      cost: Math.round(g.cost * 100) / 100, qty: g.mixedUom ? null : Math.round(g.qty * 1000) / 1000, uom: g.mixedUom ? null : g.uom }; })
      .sort(function (a, b) { return a.startDay - b.startDay || (a.name < b.name ? -1 : 1); });
    var model = { scheduleId: sched.id, name: name, start: ds(first), finish: ds(last), startDay: first, finishDay: last, days: last - first + 1, currency: currency, total: Math.round(total * 100) / 100,
      taskCount: tasks.length, costed: costed, linkCount: links, shiftedStarts: shifted, workingDays: wd, groups: glist, tasks: tasks, curve: curve };
    log('§PLAN_VIEW schedule=' + sched.id + ' tasks=' + tasks.length + ' groups=' + glist.length + ' links=' + links + ' span=' + model.start + '..' + model.finish + ' total=' + model.total.toFixed(2) + ' ' + (currency || '') +
      ' costed=' + costed + '/' + tasks.length + ' curveWeeks=' + curve.length + ' curveSum=' + (curve.length ? curve[curve.length - 1].cum.toFixed(2) : '0.00') + ' startsMovedToWorkingDay=' + shifted +
      ' calendar=' + (wd ? wd.map(function (x) { return x ? 1 : 0; }).join('') + ' (Sun..Sat)' : 'none stated'));
    return model;
  }

  // ── drawing ───────────────────────────────────────────────────────────────────────────────────
  var PALETTE = ['#4fc3f7', '#81c784', '#ffb74d', '#ba68c8', '#e57373', '#4db6ac', '#fff176', '#90a4ae', '#f06292', '#a1887f'];
  var NS = 'http://www.w3.org/2000/svg';
  function h(tag, attrs, text) { var e = document.createElement(tag); for (var k in (attrs || {})) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
  function sv(tag, attrs, text) { var e = document.createElementNS(NS, tag); for (var k in (attrs || {})) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
  function money(v, cur) { return (cur ? cur + ' ' : '') + Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function saveJson(name, obj) { var a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' })), download: name }); document.body.appendChild(a); a.click(); a.remove(); }

  function render(root, model, payload) {
    root.innerHTML = '';
    var colorOf = {}; model.groups.forEach(function (g, i) { colorOf[g.id] = PALETTE[i % PALETTE.length]; });
    // 1. what this is
    var top = h('div', { 'class': 'chart-box full', id: 'plan-summary' });
    top.appendChild(h('h2', { style: 'margin-top:0' }, model.name));
    top.appendChild(h('div', { style: 'font-size:13px;line-height:1.7' },
      model.start + ' to ' + model.finish + ' (' + model.days + ' days) \u00b7 ' + model.taskCount + ' tasks in ' + model.groups.length + ' groups \u00b7 ' + model.linkCount + ' links \u00b7 plan cost ' + money(model.total, model.currency)));
    top.appendChild(h('div', { style: 'font-size:11px;color:#888;margin-top:4px' }, 'A plan from the ERP with no model behind it: dates, links, quantities and costs are the plan\u2019s own. Nothing on this page is worked out from model elements.'));
    if (payload) { var bx = h('div', { style: 'margin-top:8px' });
      [['schedule', '4D schedule JSON'], ['template', '4D template JSON'], ['rates', 'Rates JSON']].forEach(function (k) { if (!payload[k[0]]) return;
        var b = h('button', { 'data-plan-save': k[0], style: 'margin-right:6px;padding:4px 10px;background:#444;color:#fff;border:1px solid #666;border-radius:4px;cursor:pointer;font-size:12px' }, 'Save ' + k[1]);
        b.onclick = function () { saveJson(model.scheduleId.replace(/[^A-Za-z0-9_.-]+/g, '_') + '.' + k[0] + '.json', payload[k[0]]); }; bx.appendChild(b); });
      top.appendChild(bx); }
    root.appendChild(top);

    // 2. the programme: one row a group, one bar a task
    var box = h('div', { 'class': 'chart-box full', id: 'plan-gantt' }); box.appendChild(h('h2', { style: 'margin-top:0' }, 'Programme'));
    var LBL = 250, W = 1320, RH = 30, HEAD = 34, plotW = W - LBL - 10, span = Math.max(1, model.finishDay - model.startDay + 1), X = function (d) { return LBL + (d - model.startDay) / span * plotW; };
    var H = HEAD + model.groups.length * RH + 6, svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', style: 'font-family:inherit;display:block' });
    for (var d = model.startDay; d <= model.finishDay + 1; d++) { var dt = new Date(d * DAY);                       // month lines
      if (dt.getUTCDate() === 1 || d === model.startDay) { svg.appendChild(sv('line', { x1: X(d), x2: X(d), y1: HEAD - 6, y2: H, stroke: 'currentColor', 'stroke-opacity': 0.15 }));
        svg.appendChild(sv('text', { x: X(d) + 3, y: 14, 'font-size': 11, fill: 'currentColor', 'fill-opacity': 0.7 }, dt.toISOString().slice(0, 7))); } }
    var rowOf = {}, barOf = {};
    model.groups.forEach(function (g, i) { rowOf[g.id] = i; var y = HEAD + i * RH;
      if (i % 2) svg.appendChild(sv('rect', { x: 0, y: y, width: W, height: RH, fill: 'currentColor', 'fill-opacity': 0.04 }));
      svg.appendChild(sv('text', { x: 6, y: y + RH / 2 + 4, 'font-size': 12, fill: 'currentColor' }, g.name.length > 38 ? g.name.slice(0, 37) + '\u2026' : g.name)); });
    var linkLayer = sv('g', { id: 'plan-links', style: 'display:none' }); svg.appendChild(linkLayer);
    model.tasks.forEach(function (t) { var y = HEAD + rowOf[t.group] * RH + 6, x1 = X(t.startDay), x2 = X(t.finishDay + 1);
      var r = sv('rect', { 'class': 'plan-bar', 'data-task': t.id, x: x1, y: y, width: Math.max(1.5, x2 - x1 - 0.8), height: RH - 12, rx: 2, fill: colorOf[t.group] });
      r.appendChild(sv('title', null, t.name + '\n' + t.start + ' to ' + t.finish + (t.cost != null ? '\n' + money(t.cost, model.currency) : '')));
      svg.appendChild(r); barOf[t.id] = { x1: x1, x2: x2, y: y + (RH - 12) / 2 }; });
    var nLink = 0; model.tasks.forEach(function (t) { t.preds.forEach(function (p) { var a = barOf[p], b = barOf[t.id]; if (!a || !b) return; nLink++;
      linkLayer.appendChild(sv('line', { 'class': 'plan-link', x1: a.x2, y1: a.y, x2: b.x1, y2: b.y, stroke: 'currentColor', 'stroke-opacity': 0.45, 'stroke-width': 0.7 })); }); });
    var tg = h('label', { style: 'font-size:12px;cursor:pointer;display:inline-block;margin-bottom:6px' }), cb = h('input', { type: 'checkbox', id: 'plan-links-toggle', style: 'margin-right:6px' });
    cb.onchange = function () { linkLayer.style.display = cb.checked ? '' : 'none'; }; tg.appendChild(cb); tg.appendChild(document.createTextNode('Show the ' + nLink + ' links (what feeds what)'));
    box.appendChild(tg); box.appendChild(svg); root.appendChild(box);

    // 3. cost by group
    var cb2 = h('div', { 'class': 'chart-box', id: 'plan-cost' }); cb2.appendChild(h('h2', { style: 'margin-top:0' }, 'Cost by group'));
    var tb = h('table', { style: 'white-space:nowrap' }), hr = h('tr'); ['Group', 'Tasks', 'From', 'To', 'Quantity', 'Cost', '%'].forEach(function (x, i) { hr.appendChild(h('th', i > 3 ? { style: 'text-align:right' } : {}, x)); }); tb.appendChild(hr);
    model.groups.forEach(function (g) { var tr = h('tr', { 'data-group': g.id }); var sw = h('td'); sw.appendChild(h('span', { style: 'display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;background:' + colorOf[g.id] })); sw.appendChild(document.createTextNode(g.name)); tr.appendChild(sw);
      tr.appendChild(h('td', null, String(g.tasks))); tr.appendChild(h('td', null, g.start)); tr.appendChild(h('td', null, g.finish));
      tr.appendChild(h('td', { style: 'text-align:right' }, g.qty == null ? '' : Number(g.qty).toLocaleString() + ' ' + (g.uom || '')));
      tr.appendChild(h('td', { style: 'text-align:right' }, money(g.cost)));
      tr.appendChild(h('td', { style: 'text-align:right' }, model.total ? (g.cost / model.total * 100).toFixed(1) : '')); tb.appendChild(tr); });
    var tot = h('tr', { 'class': 'total-row' }); tot.appendChild(h('td', null, 'Plan total' + (model.currency ? ' (' + model.currency + ')' : ''))); tot.appendChild(h('td', null, String(model.taskCount)));
    tot.appendChild(h('td', null, model.start)); tot.appendChild(h('td', null, model.finish)); tot.appendChild(h('td')); tot.appendChild(h('td', { style: 'text-align:right', id: 'plan-total' }, money(model.total))); tot.appendChild(h('td', { style: 'text-align:right' }, '100.0'));
    tb.appendChild(tot); cb2.appendChild(tb); root.appendChild(cb2);

    // 4. cost over time (cumulative, by week)
    var cv = h('div', { 'class': 'chart-box', id: 'plan-curve' }); cv.appendChild(h('h2', { style: 'margin-top:0' }, 'Cost over time (cumulative, by week)'));
    var CW = 640, CH = 300, PL = 8, PB = 22, PT = 16, n = model.curve.length, top2 = model.curve.length ? model.curve[n - 1].cum : 0;
    var s2 = sv('svg', { viewBox: '0 0 ' + CW + ' ' + CH, width: '100%', style: 'font-family:inherit;display:block' });
    [0, 0.25, 0.5, 0.75, 1].forEach(function (f) { var y = PT + (1 - f) * (CH - PT - PB); s2.appendChild(sv('line', { x1: PL, x2: CW - 4, y1: y, y2: y, stroke: 'currentColor', 'stroke-opacity': 0.12 }));
      s2.appendChild(sv('text', { x: PL + 2, y: y - 3, 'font-size': 10, fill: 'currentColor', 'fill-opacity': 0.7 }, money(top2 * f, model.currency))); });
    var pts = model.curve.map(function (c, i) { return (PL + (n > 1 ? i / (n - 1) : 0) * (CW - PL - 4)).toFixed(1) + ',' + (PT + (1 - (top2 ? c.cum / top2 : 0)) * (CH - PT - PB)).toFixed(1); });
    s2.appendChild(sv('polyline', { id: 'plan-curve-line', points: pts.join(' '), fill: 'none', stroke: '#4fc3f7', 'stroke-width': 2 }));
    if (n) { s2.appendChild(sv('text', { x: PL, y: CH - 6, 'font-size': 10, fill: 'currentColor', 'fill-opacity': 0.7 }, model.curve[0].week));
      s2.appendChild(sv('text', { x: CW - 4, y: CH - 6, 'font-size': 10, 'text-anchor': 'end', fill: 'currentColor', 'fill-opacity': 0.7 }, model.curve[n - 1].week)); }
    cv.appendChild(s2);
    cv.appendChild(h('div', { style: 'font-size:11px;color:#888;margin-top:4px' }, 'A purchase is counted the day it arrives; other work is spread evenly over the working days it spans.'));
    root.appendChild(cv);
    log('§PLAN_VIEW_RENDER bars=' + root.querySelectorAll('.plan-bar').length + ' rows=' + model.groups.length + ' links=' + root.querySelectorAll('.plan-link').length + ' costRows=' + root.querySelectorAll('#plan-cost tr[data-group]').length +
      ' curvePoints=' + pts.length + ' total="' + (root.querySelector('#plan-total') || {}).textContent + '" saveButtons=' + root.querySelectorAll('[data-plan-save]').length);
  }

  // ── the hand-over ─────────────────────────────────────────────────────────────────────────────
  var LS = 'erp_plan:';
  function idbOpen() { return new Promise(function (res) { try { var r = indexedDB.open('erp_plan', 1); r.onupgradeneeded = function () { r.result.createObjectStore('plans'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(null); }; } catch (e) { res(null); } }); }
  function load(id) {
    try { var s = global.localStorage && global.localStorage.getItem(LS + id); if (s) return Promise.resolve({ payload: JSON.parse(s), from: 'localStorage' }); } catch (e) {}
    return idbOpen().then(function (d) { if (!d) return null; return new Promise(function (res) { try { var g = d.transaction('plans', 'readonly').objectStore('plans').get(id);
      g.onsuccess = function () { res(g.result ? { payload: g.result, from: 'indexedDB' } : null); }; g.onerror = function () { res(null); }; } catch (e) { res(null); } }); });
  }
  // store(id, payload): used by the ERP side. localStorage first (synchronous, so the page can be opened inside the same click); IndexedDB when it does not fit.
  function store(id, payload) {
    try { global.localStorage.setItem(LS + id, JSON.stringify(payload)); return Promise.resolve('localStorage'); } catch (e) {}
    return idbOpen().then(function (d) { if (!d) throw new Error('the plan could not be handed over (no browser storage)'); return new Promise(function (res, rej) {
      var tx = d.transaction('plans', 'readwrite'); tx.objectStore('plans').put(payload, id); tx.oncomplete = function () { res('indexedDB'); }; tx.onerror = function () { rej(tx.error); }; }); });
  }
  // the viewer's ONE schedule writer is a lazy module (tm_gantt_edit.js loads it the same way): fetched on the first plan, never at page load
  var LAZY = ['foreign_schedule.js?v=62197556'];
  function needWriter() {
    if (global.ForeignSchedule) return Promise.resolve();
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = LAZY[0]; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('foreign_schedule.js did not load')); }; document.head.appendChild(s); });
  }
  var BRAND = 'ERP-OOTB';
  function brand(logo) {
    var h1 = document.querySelector('h1'), n = 0;
    if (h1) { for (var c = h1.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && /BIM OOTB/.test(c.nodeValue)) { c.nodeValue = c.nodeValue.replace('BIM OOTB', BRAND); n++; }
      if (logo && !document.getElementById('plan-logo')) { var im = document.createElement('img'); im.id = 'plan-logo'; im.alt = ''; im.src = logo; im.style.cssText = 'height:34px;width:auto;vertical-align:middle;margin-right:12px;background:#fff;border-radius:4px;padding:2px 6px';
        im.onerror = function () { im.remove(); log('§PLAN_VIEW_BRAND logo did not load: ' + logo); }; h1.insertBefore(im, h1.firstChild); } }
    if (/BIM OOTB/.test(document.title)) document.title = document.title.replace('BIM OOTB', BRAND); else if (document.title.indexOf(BRAND) < 0) document.title = BRAND + ' \u2014 4D/5D';
    log('§PLAN_VIEW_BRAND title="' + document.title + '" heading="' + (h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : '') + '" logo=' + (logo || 'none') + ' headingTextNodesChanged=' + n);
  }
  function boot(id, SQL, els) {
    els = els || {}; var info = els.info || document.getElementById('info'), root = els.root || document.getElementById('charts');
    // the ERP opens this page FIRST (inside the click, so the browser lets the tab open) and stores the plan a moment later: wait for it, saying so, before giving up
    var WAIT_MS = (els.waitMs != null ? els.waitMs : 60000), t0 = Date.now(), tries = 0;
    function waitLoad() { tries++; return load(id).then(function (hit) { if ((hit && hit.payload && hit.payload.schedule) || Date.now() - t0 >= WAIT_MS) return hit;
      if (info) info.textContent = 'Waiting for the plan from the ERP\u2026'; return new Promise(function (r) { setTimeout(r, 500); }).then(waitLoad); }); }
    return needWriter().then(waitLoad).then(function (hit) {
      log('§PLAN_VIEW_WAIT id=' + id + ' tries=' + tries + ' ms=' + (Date.now() - t0) + ' found=' + !!(hit && hit.payload && hit.payload.schedule));
      if (!hit || !hit.payload || !hit.payload.schedule) { log('§PLAN_VIEW none reason=plan_not_found id=' + id); if (info) info.textContent = 'This plan is not on this device. Open it again from the ERP (Master Schedule 4D/5D).'; return null; }
      var db = new SQL.Database(); global.ForeignSchedule.adoptIntoDb(db, hit.payload.schedule);
      var model = build(db); if (!model) { if (info) info.textContent = 'The plan holds no dated task.'; return null; }
      log('§PLAN_VIEW_BOOT id=' + id + ' from=' + hit.from + ' savedAt=' + (hit.payload.savedAt || '-') + ' has rates=' + !!hit.payload.rates + ' template=' + !!hit.payload.template);
      if (info) info.textContent = model.name + ' \u00b7 ' + model.taskCount + ' tasks \u00b7 ' + money(model.total, model.currency);
      // a plan comes from the ERP: the page says so (owner 2026-12-20: the title reads ERP-OOTB, not BIM OOTB, and the ERP's own logo shows). The logo is the address the ERP's
      //   header logo had when the plan was handed over (payload.logo) - whatever that installation shows; no name or picture is fixed here.
      brand(hit.payload.logo);
      render(root, model, hit.payload); global.__planView = { model: model, db: db, payload: hit.payload };
      return model;
    });
  }

  var API = { build: build, render: render, boot: boot, load: load, store: store, workingDays: workingDays, KEY: LS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else (global || globalThis).PlanView = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
