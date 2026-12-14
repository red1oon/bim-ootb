// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ids_check_ui.js — Export ▸ Check against IDS… in the Modeller: a client's IDS 1.0 file checked against the opened model, pass / fail / not checked per requirement.
// Implementing bim-ootb prompts/SPEC_COORDINATION.md §C3 — Witness: W-IDS-APP (modeller/tests/witness_ids_app.js). Lazy: loaded by the menu row, never at boot.
// The model checked = the IFC the person opened (window.__lastIfcFile, str_walker_outliner.js openIfcFile), else the current model as it would export (Bonsai.ifc.build(), IFC4).
// The checking is common/ids_check.js (pure, the same code the witness runs in node); the XML reader is pdf/invoice_xml.js; web-ifc is the page's own (Bonsai.ifc._init()).
// READ THE LOG: §IDS-CHECK (one line per run: file, model, counts) and §IDS-REQ (one per requirement: verdict, failing and not-checked element counts).
(function () {
  'use strict';
  var TAG = '§IDS-CHECK', panel = null;
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pickFile(accept) { return new Promise(function (res) { var i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.id = 'ids-file-input'; i.style.display = 'none'; document.body.appendChild(i); i.onchange = function () { res(i.files[0] || null); i.remove(); }; i.click(); }); }
  async function modelBytes() {
    var f = window.__lastIfcFile;
    if (f) return { bytes: new Uint8Array(await f.arrayBuffer()), name: f.name, source: 'opened' };
    if (!window.Bonsai || !window.Bonsai.oplog || !window.Bonsai.oplog.length) return null;
    var r = await window.Bonsai.ifc.build();
    return { bytes: new Uint8Array(r.bytes), name: (window.__dwName || 'model') + '.ifc (as it exports)', source: 'export' };
  }
  // run(opts): opts.idsText / opts.idsName (else a file picker), opts.ifcBytes / opts.ifcName (else the opened model). Returns the report (IdsCheck.check) + the model's name.
  async function run(opts) {
    opts = opts || {};
    var idsText = opts.idsText, idsName = opts.idsName;
    if (idsText == null) { var f = await pickFile('.ids,.xml'); if (!f) return null; idsText = await f.text(); idsName = f.name; }
    var ids;
    try { ids = window.IdsCheck.parse(idsText, { xmlTree: window.InvoiceXml.xmlTree }); }
    catch (e) { console.log(TAG + ' REFUSED file=' + idsName + ' why=' + JSON.stringify(e.message)); say('Not an IDS file: ' + e.message); return null; }
    var m = opts.ifcBytes ? { bytes: opts.ifcBytes, name: opts.ifcName || 'model.ifc', source: 'given' } : await modelBytes();
    if (!m) { say('Open a model (or an .ifc) first, then check it against the IDS'); console.log(TAG + ' REFUSED file=' + idsName + ' why="no model"'); return null; }
    var t0 = performance.now(), api = await window.Bonsai.ifc._init(), W = window.WebIFC, mid = api.OpenModel(m.bytes), rep, schema = '';
    try { schema = api.GetModelSchema(mid); rep = window.IdsCheck.check(ids, window.IdsCheck.modelOf(api, mid, W)); } finally { api.CloseModel(mid); }
    var c = rep.counts;
    console.log(TAG + ' file=' + idsName + ' model=' + m.name + ' source=' + m.source + ' schema=' + schema + ' specs=' + c.specs + ' applicable=' + c.applicable + ' reqs=' + c.reqs + ' pass=' + c.pass + ' fail=' + c.fail + ' notChecked=' + c.notChecked + ' ms=' + Math.round(performance.now() - t0));
    rep.specs.forEach(function (s, si) {
      s.requirements.forEach(function (r) { console.log('§IDS-REQ spec=' + si + ' idx=' + r.idx + ' facet=' + r.facet + ' verdict=' + r.verdict.replace(' ', '_') + ' applicable=' + s.applicable.length + ' failed=' + r.failed.length + ' notChecked=' + r.notChecked.length + ' name=' + JSON.stringify(s.name) + (r.why ? ' why=' + JSON.stringify(r.why) : '')); });
    });
    show(rep, idsName, m.name);
    say('IDS checked: ' + c.pass + ' pass · ' + c.fail + ' fail · ' + c.notChecked + ' not checked (of ' + c.reqs + ' requirements)');
    window.__idsLast = { report: rep, ids: idsName, model: m.name };
    return window.__idsLast;
  }
  function say(t) { var s = document.getElementById('stat'); if (s) s.textContent = t; }
  function show(rep, idsName, modelName) {
    if (!panel) {
      panel = document.createElement('div'); panel.id = 'ids-check-panel';
      panel.style.cssText = 'position:fixed;top:64px;right:16px;z-index:45;width:440px;max-height:72vh;overflow:auto;padding:10px 12px;background:rgba(20,22,30,0.96);border:1px solid #2c303a;' +
        'border-radius:12px;color:#c7cdd8;font:12px system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,0.5)';
      document.body.appendChild(panel);
    }
    var col = { pass: '#4caf50', fail: '#e53935', 'not checked': '#c9a227', incomplete: '#c9a227' };
    var h = '<div style="display:flex;justify-content:space-between;align-items:center"><b>IDS check</b><button id="ids-close" style="background:none;border:0;color:#c7cdd8;cursor:pointer">✕</button></div>' +
      '<div style="color:#8a93a3;margin:4px 0 8px">' + esc(idsName) + ' → ' + esc(modelName) + '</div>';
    rep.specs.forEach(function (s, si) {
      h += '<div class="ids-spec" data-spec="' + si + '" style="margin:8px 0 2px"><span style="color:' + col[s.status] + '">●</span> <b>' + esc(s.name) + '</b> <span style="color:#8a93a3">(' + s.usage + ', ' + s.applicable.length + ' element(s))</span></div>';
      s.requirements.forEach(function (r) {
        h += '<div class="ids-req" data-spec="' + si + '" data-idx="' + r.idx + '" data-verdict="' + r.verdict + '" style="margin-left:14px;cursor:' + (r.failed.length ? 'pointer' : 'default') + '">' +
          '<span style="color:' + col[r.verdict] + '">' + esc(r.verdict) + '</span> · ' + esc(r.text) + (r.failed.length ? ' <span style="color:#e57373">(' + r.failed.length + ' failing — click to select)</span>' : '') +
          (r.verdict === 'not checked' ? ' <span style="color:#8a93a3" title="' + esc(r.why || 'a construct this checker does not evaluate for these elements') + '">(' + (r.notChecked.length || 'all') + ' not checked)</span>' : '') + '</div>';
      });
    });
    panel.innerHTML = h; panel.style.display = 'block';
    panel.querySelector('#ids-close').onclick = function () { panel.style.display = 'none'; };
    Array.prototype.forEach.call(panel.querySelectorAll('.ids-req'), function (el) {
      el.onclick = function () {
        var r = rep.specs[+el.dataset.spec].requirements[+el.dataset.idx], map = window.__arcFidByGuid || {};
        var fids = r.failed.map(function (g) { return map[g]; }).filter(function (x) { return x != null; });
        if (fids.length && window.Bonsai && window.Bonsai.selectMany) window.Bonsai.selectMany(fids);
        console.log('§IDS-SELECT spec=' + el.dataset.spec + ' idx=' + el.dataset.idx + ' failed=' + r.failed.length + ' selected=' + fids.length);
        say(r.failed.length + ' failing element(s), ' + fids.length + ' selected in the model');
      };
    });
  }
  window.IdsCheckUI = { run: run };
  console.log(TAG + '_UI loaded');
})();
