// carbon_pack.js — the carbon factor PACK loader (bim-compiler prompts/EU_COMPLIANCE_STATEMENTS.md §5.2 — Witness: W-CARBON-PACK, W-6D-WLC).
// The pack is the official ÖKOBAUDAT CSV export, UNMODIFIED (its terms allow passing on unmodified data with the source named;
// an extract or a conversion would be modified data). Like iDempiere's Translation.importTrl (a separate file the admin loads,
// imported into a table, counted), the core ships no carbon values: this file reads the user's pack and keeps, in memory on the
// user's device, only the datasets carbon_map.json names. Pure: no DOM / THREE / sql.js.
//
// load(bytes, map) -> Promise<{ ok, reason?, release, sha256, rows, factors: {uuid -> F}, missing: [uuid], unusable: [{uuid, why}] }>
//   refuses (ok:false) when: byte count != map.pack.bytes, SHA-256 != map.pack.sha256 (one changed byte = refused), a line does
//   not split into exactly map.pack.columns fields (truncated / not this file), a required column is absent, rows != map.pack.rows.
//   F = { uuid, version, name_de, name_en, type, conformity, declared: {qty, unit}, rho, thickness, modules: {Modul -> GWP per declared unit},
//         perM3: {Modul -> kgCO2e per m3}, conv: text } — a module with an empty cell is ABSENT, never 0.
//   perM3 is derived only from the pack's own columns: unit m3 -> 1/qty; kg -> Rohdichte/qty; qm -> 1/(qty*Schichtdicke).
//   A dataset whose unit/columns allow none of these is listed in `unusable`, not guessed.
(function (root) {
  var REQ = ['UUID', 'Version', 'Name (de)', 'Name (en)', 'Typ', 'Konformitaet', 'Bezugsgroesse', 'Bezugseinheit',
    'Rohdichte (kg/m3)', 'Schichtdicke (m)', 'Modul'];

  function _subtle() {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) return globalThis.crypto.subtle;
    if (typeof require === 'function') return require('crypto').webcrypto.subtle;
    return null;
  }
  function sha256Hex(bytes) {
    return _subtle().digest('SHA-256', bytes).then(function (d) {
      return Array.prototype.map.call(new Uint8Array(d), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  function _num(s) { if (s == null || s === '') return null; var n = Number(s); return isFinite(n) ? n : null; }
  function _refuse(reason, extra) {
    console.log('§CARBON_PACK refused reason=' + reason + (extra ? ' ' + extra : ''));
    return Object.assign({ ok: false, reason: reason }, extra ? { detail: extra } : {});
  }

  function load(bytes, map) {
    var P = map && map.pack;
    if (!P) return Promise.resolve(_refuse('no-map'));
    if (!bytes || !bytes.byteLength) return Promise.resolve(_refuse('empty'));
    if (bytes.byteLength !== P.bytes) return Promise.resolve(_refuse('size', 'bytes=' + bytes.byteLength + ' want=' + P.bytes + ' release=' + P.release));
    return sha256Hex(bytes).then(function (hex) {
      if (hex !== P.sha256) return _refuse('hash', 'sha256=' + hex + ' want=' + P.sha256 + ' release=' + P.release);
      var text = new TextDecoder(P.encoding || 'windows-1252').decode(bytes);
      var lines = text.split('\n');
      if (lines.length && lines[lines.length - 1] === '') lines.pop();
      var H = lines[0].split(';');
      if (H.length !== P.columns) return _refuse('shape', 'header-columns=' + H.length + ' want=' + P.columns);
      var ix = {}; H.forEach(function (h, i) { ix[h] = i; });
      var need = REQ.concat([map.gwp_column]);
      for (var q = 0; q < need.length; q++) if (ix[need[q]] === undefined) return _refuse('column', 'missing=' + need[q]);
      if (lines.length - 1 !== P.rows) return _refuse('rows', 'rows=' + (lines.length - 1) + ' want=' + P.rows);
      var want = {}; (map.materials || []).forEach(function (m) { want[m.dataset_uuid] = true; });
      var got = {};
      for (var li = 1; li < lines.length; li++) {
        var f = lines[li].split(';');
        if (f.length !== P.columns) return _refuse('shape', 'line=' + (li + 1) + ' fields=' + f.length);
        var u = f[ix.UUID];
        if (!want[u]) continue;
        var g = got[u] || (got[u] = { uuid: u, versions: {}, first: f, modules: {} });
        g.versions[f[ix.Version]] = true;
        var v = _num(f[ix[map.gwp_column]]);
        if (v !== null) g.modules[f[ix.Modul]] = v;
      }
      var factors = {}, missing = [], unusable = [];
      Object.keys(want).forEach(function (u) {
        var g = got[u];
        if (!g) { missing.push(u); return; }
        var vs = Object.keys(g.versions);
        if (vs.length !== 1) { unusable.push({ uuid: u, why: 'versions=' + vs.join(',') }); return; }
        var f = g.first, qty = _num(f[ix.Bezugsgroesse]), unit = f[ix.Bezugseinheit], rho = _num(f[ix['Rohdichte (kg/m3)']]), d = _num(f[ix['Schichtdicke (m)']]);
        var k = null, conv = null;
        if (qty && unit === 'm3') { k = 1 / qty; conv = 'declared per ' + qty + ' m3'; }
        else if (qty && unit === 'kg' && rho) { k = rho / qty; conv = 'declared per ' + qty + ' kg × density ' + rho + ' kg/m3'; }
        else if (qty && unit === 'qm' && d) { k = 1 / (qty * d); conv = 'declared per ' + qty + ' m2 ÷ thickness ' + d + ' m'; }
        if (k === null) { unusable.push({ uuid: u, why: 'unit=' + unit + ' qty=' + qty + ' rho=' + rho + ' d=' + d }); return; }
        var perM3 = {}; Object.keys(g.modules).forEach(function (m) { perM3[m] = g.modules[m] * k; });
        factors[u] = { uuid: u, version: vs[0], name_de: f[ix['Name (de)']], name_en: f[ix['Name (en)']], type: f[ix.Typ], conformity: f[ix.Konformitaet],
          declared: { qty: qty, unit: unit }, rho: rho, thickness: d, modules: g.modules, perM3: perM3, conv: conv };
      });
      var nMap = Object.keys(want).length, nOk = Object.keys(factors).length;
      var mods = {}; Object.keys(factors).forEach(function (u) { Object.keys(factors[u].modules).forEach(function (m) { mods[m] = (mods[m] || 0) + 1; }); });
      console.log('§CARBON_PACK release=' + P.release + ' sha256=' + hex.slice(0, 16) + ' bytes=' + bytes.byteLength + ' rows=' + (lines.length - 1) +
        ' mapped=' + nOk + '/' + nMap + ' missing=' + missing.length + ' unusable=' + unusable.length +
        ' modules=' + Object.keys(mods).sort().map(function (m) { return m + ':' + mods[m]; }).join(','));
      return { ok: true, release: P.release, sha256: hex, rows: lines.length - 1, factors: factors, missing: missing, unusable: unusable, attribution: P.attribution };
    });
  }
  var api = { load: load, sha256Hex: sha256Hex };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BimCarbonPack = api;
})(typeof window !== 'undefined' ? window : null);
