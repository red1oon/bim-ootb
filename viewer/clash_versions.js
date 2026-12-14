// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// clash_versions.js — the clash matrix re-run on a NEW VERSION of a model, each clash classified NEW / RESOLVED / STILL OPEN against the previous run, keyed by the GlobalId pair.
// Implementing bim-ootb prompts/SPEC_COORDINATION.md §C2 — Witness: W-CLASH-DIFF (viewer/tests/witness_clash_diff.js). Loaded on demand (APP.lazy('clashver')): by the open of a model
// that has a stored run of another version (main.js), or by "Re-run clashes" in the clash panel; never at boot otherwise.
// Owners reused, none re-implemented: rules = measure.js A._loadClashRules (clash_rules.json) · broad phase = measure.js A._queryClashesPairAll (the R-tree, one walk per rule) ·
// narrow phase = clash_narrow.js A.clashNarrow.qualifyRows (triangle-exact) · row click = measure.js A._flyToClashPair (the clash list's own pair view, §C2.1) · BCF = common/bcf_write.js (window.BcfWrite).
// A run = every rule of clash_rules.json over the whole model. An OPEN clash = a broad-phase pair whose narrow verdict is CLASH. UNKNOWN (geometry not resident) is kept and counted apart,
// never called NEW or RESOLVED on its own. Model = project_metadata.building_name (else the opened name); version = SHA-256 of the clash-relevant rows (element_transforms + geometry hash).
// Runs persist in IndexedDB bim_ootb_clash_runs/runs, one per (model, version).
// READ THE LOG: §CLASH-RUN (one per run: model, version, pairs, open, unknown, ms) · §CLASH-DIFF (the classification) · §CLASH-DIFF-PAIR (one per NEW / RESOLVED pair, first 50).
function setupClashVersions(A) {
  var DBN = 'bim_ootb_clash_runs', ST = 'runs';
  function idb() { return new Promise(function (res, rej) { var r = indexedDB.open(DBN, 1); r.onupgradeneeded = function () { var s = r.result.createObjectStore(ST, { keyPath: 'key' }); s.createIndex('model', 'model'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  async function runsOf(model) { var db = await idb(); try { return await new Promise(function (res, rej) { var q = db.transaction(ST).objectStore(ST).index('model').getAll(model); q.onsuccess = function () { res(q.result || []); }; q.onerror = function () { rej(q.error); }; }); } finally { db.close(); } }
  async function save(run) { var db = await idb(); try { await new Promise(function (res, rej) { var tx = db.transaction(ST, 'readwrite'); tx.objectStore(ST).put(run); tx.oncomplete = res; tx.onerror = function () { rej(tx.error); }; }); } finally { db.close(); } }
  async function sha256(text) { var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return Array.from(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }
  A.clashModelId = function () {
    var r = []; try { r = A.dbQuery("SELECT value FROM project_metadata WHERE key = 'building_name'"); } catch (e) { r = []; }
    return (r[0] && r[0][0]) || A.activeBuilding || 'model';
  };
  A.clashVersionId = async function () {   // the rows a clash depends on: where each element is, how big, which shape
    var hasInst = true; try { A.dbQuery('SELECT geometry_hash FROM element_instances LIMIT 0'); } catch (e) { hasInst = false; }
    var rows = A.dbQuery('SELECT t.guid, t.center_x, t.center_y, t.center_z, t.rotation_x, t.rotation_y, t.rotation_z, t.bbox_x, t.bbox_y, t.bbox_z' + (hasInst ? ', (SELECT MIN(i.geometry_hash) FROM element_instances i WHERE i.guid = t.guid)' : '') +
      ' FROM element_transforms t ORDER BY t.guid');
    return sha256(rows.map(function (r) { return r.join('|'); }).join('\n'));
  };
  function key(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  // one run over the open model: every rule, broad + narrow
  A.clashRunAll = async function () {
    var t0 = performance.now(), rules = A._clashRules || await new Promise(function (r) { A._loadClashRules(r); });
    var have = {}; A.dbQuery('SELECT discipline, COUNT(*) FROM elements_meta WHERE discipline IS NOT NULL GROUP BY discipline').forEach(function (r) { have[r[0]] = r[1]; });
    var pairs = {}, nOpen = 0, nUnknown = 0, nBox = 0;
    for (var i = 0; i < rules.clash_rules.length; i++) {
      var r = rules.clash_rules[i], a = r.source.discipline, b = r.target.discipline;
      if (!have[a] || !have[b]) continue;
      var rows = (await A._queryClashesPairAll(rules, a, b)) || [];
      nBox += rows.length;
      if (rows.length && A.clashNarrow && A.clashNarrow.qualifyRows) await A.clashNarrow.qualifyRows(rows, { label: 'clashver ' + a + '|' + b });
      rows.forEach(function (w) {
        var v = w[9] && w[9].verdict ? w[9].verdict : 'UNKNOWN', k = key(w[0], w[1]);
        if (v === 'CLEAR') return;
        if (pairs[k] && pairs[k].verdict === 'CLASH') return;
        pairs[k] = { a: w[0] < w[1] ? w[0] : w[1], b: w[0] < w[1] ? w[1] : w[0], discA: w[4], discB: w[5], overlap: w[8], verdict: v };
      });
    }
    Object.keys(pairs).forEach(function (k) { if (pairs[k].verdict === 'CLASH') nOpen++; else nUnknown++; });
    var model = A.clashModelId(), version = await A.clashVersionId(), rulesHash = await sha256(JSON.stringify(rules.clash_rules));
    var run = { key: model + '@' + version, model: model, version: version, at: new Date().toISOString(), rulesHash: rulesHash, pairs: pairs, box: nBox };
    console.log('§CLASH-RUN model=' + model + ' version=' + version.slice(0, 12) + ' box=' + nBox + ' open=' + nOpen + ' unknown=' + nUnknown + ' ms=' + Math.round(performance.now() - t0));
    return run;
  };
  // classify: prev (stored) vs cur, by the GlobalId pair only
  A.clashClassify = function (prev, cur) {
    var isOpen = function (run, k) { return run.pairs[k] && run.pairs[k].verdict === 'CLASH'; }, out = { new: [], resolved: [], still: [], unknown: [] };
    Object.keys(cur.pairs).forEach(function (k) { var p = cur.pairs[k]; if (p.verdict !== 'CLASH') { out.unknown.push(k); return; } (isOpen(prev, k) ? out.still : out.new).push(k); });
    Object.keys(prev.pairs).forEach(function (k) { if (isOpen(prev, k) && !isOpen(cur, k) && !(cur.pairs[k] && cur.pairs[k].verdict === 'UNKNOWN')) out.resolved.push(k); });
    Object.keys(out).forEach(function (n) { out[n].sort(); });
    return out;
  };
  // re-run on this version and classify against the latest stored run of the same model with ANOTHER version; the current run is then stored
  A.clashVersionRerun = async function (opts) {
    opts = opts || {};
    var cur = await A.clashRunAll(), all = await runsOf(cur.model);
    var prev = all.filter(function (r) { return r.version !== cur.version; }).sort(function (x, y) { return x.at < y.at ? 1 : -1; })[0] || null;
    await save(cur);
    if (!prev) { console.log('§CLASH-DIFF model=' + cur.model + ' from=none to=' + cur.version.slice(0, 12) + ' (first run of this model: stored, nothing to compare)'); A._clashDiff = null; return { model: cur.model, first: true, cur: cur, diff: null }; }
    var d = A.clashClassify(prev, cur);
    var res = { model: cur.model, from: prev.version, to: cur.version, fromAt: prev.at, rulesChanged: prev.rulesHash !== cur.rulesHash, diff: d, prev: prev, cur: cur };
    console.log('§CLASH-DIFF model=' + cur.model + ' from=' + prev.version.slice(0, 12) + ' to=' + cur.version.slice(0, 12) + ' new=' + d.new.length + ' resolved=' + d.resolved.length + ' still=' + d.still.length +
      ' unknown=' + d.unknown.length + ' rulesChanged=' + (res.rulesChanged ? 1 : 0));
    var n = 0; ['new', 'resolved'].forEach(function (kind) { d[kind].forEach(function (k) { if (n++ < 50) { var s = k.split('|'); console.log('§CLASH-DIFF-PAIR kind=' + kind.toUpperCase() + ' a=' + s[0] + ' b=' + s[1]); } }); });
    A._clashDiff = res;
    if (opts.show !== false && typeof document !== 'undefined') show(res);
    return res;
  };
  // on open: only when this model has a stored run of ANOTHER version (a person who never ran clashes on it pays nothing)
  A.clashVersionOnOpen = async function () {
    var model = A.clashModelId(), all = await runsOf(model);
    if (!all.length) return null;
    var v = await A.clashVersionId();
    if (all.every(function (r) { return r.version === v; })) { console.log('§CLASH-DIFF model=' + model + ' same version as the stored run: no re-run'); return null; }
    return A.clashVersionRerun();
  };
  // the classification as BCF topics: one per NEW / RESOLVED / STILL OPEN pair (common/bcf_write.js), model frame
  A.clashDiffBcf = function (res) {
    res = res || A._clashDiff; if (!res) return null;
    var W = window.BcfWrite; if (!W) throw new Error('the BCF writer (common/bcf_write.js) is not loaded');
    var uuid = function () { return crypto.randomUUID(); }, now = new Date().toISOString(), entries = [];
    [['new', 'Open', 'NEW'], ['resolved', 'Resolved', 'RESOLVED'], ['still', 'Open', 'STILL OPEN']].forEach(function (k) {
      res.diff[k[0]].forEach(function (pk) {
        var p = (k[0] === 'resolved' ? res.prev : res.cur).pairs[pk], g = uuid(), c = A.dbQuery('SELECT AVG(center_x), AVG(center_y), AVG(center_z) FROM element_transforms WHERE guid IN (?, ?)', [p.a, p.b])[0] || [0, 0, 0];
        var d = 7.5 / Math.sqrt(3);   // the isometric fallback of viewer/bcf_export.js (bcf_generator.py): (1,-1,1) * 1.5 * 5 from the pair's centre, model frame
        entries = entries.concat(W.topicEntries({ guid: g, folder: g, type: 'Clash', status: k[1], title: k[2] + ': ' + p.discA + ' vs ' + p.discB, date: now, author: A._bcfAuthor ? A._bcfAuthor() : 'BIM OOTB Viewer',
          labels: [k[2], p.discA + '|' + p.discB], description: k[2] + ' between version ' + res.from.slice(0, 12) + ' (' + res.fromAt + ') and version ' + res.to.slice(0, 12) + '; overlap ' + p.overlap,
          header: { filename: res.model + '.ifc', date: now, ifcProject: null }, comments: [],
          viewpoints: [{ guid: uuid(), file: 'viewpoint.bcfv', snapshotName: null, index: null, camera: { kind: 'perspective', pos: [c[0] + d, c[1] - d, c[2] + d], dir: [-1 / Math.sqrt(3), 1 / Math.sqrt(3), -1 / Math.sqrt(3)], up: [0, 0, 1], fov: 60 },
            selection: [p.a, p.b], visibility: { defaultVisible: true, exceptions: [] } }] }));
      });
    });
    var bytes = W.build(entries);
    console.log('§CLASH-DIFF-BCF topics=' + (res.diff.new.length + res.diff.resolved.length + res.diff.still.length) + ' bytes=' + bytes.length);
    return bytes;
  };
  var panel = null;
  function show(res) {
    if (!panel) { panel = document.createElement('div'); panel.id = 'clash-diff-panel';
      panel.style.cssText = 'position:fixed;top:70px;left:16px;z-index:60;width:360px;max-height:60vh;overflow:auto;padding:10px 12px;background:rgba(20,30,45,0.95);border:1px solid #2c3e50;border-radius:10px;color:#dde;font:12px system-ui,sans-serif';
      document.body.appendChild(panel); }
    var d = res.diff, row = function (kind, k) { var s = k.split('|'); return '<div class="cd-pair" data-kind="' + kind + '" data-a="' + s[0] + '" data-b="' + s[1] + '" style="cursor:pointer;margin-left:10px">' + s[0] + ' ↔ ' + s[1] + '</div>'; };
    panel.innerHTML = '<div style="display:flex;justify-content:space-between"><b>Clashes since the last version</b><span><button id="cd-bcf">BCF</button> <button id="cd-close">✕</button></span></div>' +
      '<div style="color:#9ab;margin:4px 0">' + res.model + ' · ' + res.from.slice(0, 8) + ' → ' + res.to.slice(0, 8) + (res.rulesChanged ? ' · rules changed' : '') + '</div>' +
      '<div id="cd-counts"><span style="color:#e57373">NEW ' + d.new.length + '</span> · <span style="color:#81c784">RESOLVED ' + d.resolved.length + '</span> · STILL OPEN ' + d.still.length + (d.unknown.length ? ' · unjudged ' + d.unknown.length : '') + '</div>' +
      '<div style="margin-top:6px;color:#e57373">NEW</div>' + d.new.map(function (k) { return row('new', k); }).join('') +
      '<div style="margin-top:6px;color:#81c784">RESOLVED</div>' + d.resolved.map(function (k) { return row('resolved', k); }).join('') +
      '<details style="margin-top:6px"><summary style="cursor:pointer">STILL OPEN ' + d.still.length + '</summary>' + d.still.map(function (k) { return row('still', k); }).join('') + '</details>';
    panel.style.display = 'block';
    panel.querySelector('#cd-close').onclick = function () { panel.style.display = 'none'; };
    panel.querySelector('#cd-bcf').onclick = function () { var b = A.clashDiffBcf(res); if (!b) return; var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: 'application/octet-stream' })); a.download = res.model + '_clash_changes.bcfzip'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); };
    // a row = the clash list's own pair view (tint both, frame both; an element gone from this version is said in the status line) — SPEC_COORDINATION §C2.1
    Array.prototype.forEach.call(panel.querySelectorAll('.cd-pair'), function (el) { el.onclick = function () {
      var kind = el.dataset.kind, pk = key(el.dataset.a, el.dataset.b), p = (kind === 'resolved' ? res.prev : res.cur).pairs[pk] || {};
      Array.prototype.forEach.call(panel.querySelectorAll('.cd-pair'), function (o) { o.style.background = o === el ? 'rgba(79,195,247,0.25)' : ''; });
      A._flyToClashPair([el.dataset.a, el.dataset.b, null, null, p.discA, p.discB, null, null, p.overlap], { from: 'diff-' + kind });
    }; });
  }
  console.log('§CLASH_VERSIONS_MODULE loaded');
}
if (typeof window !== 'undefined') window.setupClashVersions = setupClashVersions;
