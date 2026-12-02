// ⚠ DO NOT REMOVE — W-SEC-7 coverage map (ERPSecurity §14/§17). READ THE LOG. Lists every file under pdf/ and erp/ with a text-to-structure sink (JSON.parse / DOMParser / xmlTree)
// and tags where its input can COME FROM by deterministic signals in the same file: DROP (a user-chosen or dropped file), NET (fetch / WebSocket / postMessage / XHR), OWN (neither signal: reads the app's own stored data).
// HEURISTIC, stated as such: a signal in the same file is not proof the sink reads that input; OWN means "no signal found", not "safe". Output: §SINKMAP lines + a table the next slice works from.
'use strict';
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
var SINK = /JSON\.parse\(|DOMParser|xmlTree\(/, DROP = /FileReader|\.files\b|dataTransfer|ondrop|'drop'|"drop"|showOpenFilePicker|type=["']?file|readAsText|readAsArrayBuffer|\.arrayBuffer\(\)|\.text\(\)/, NET = /\bfetch\(|WebSocket|postMessage|XMLHttpRequest|EventSource|addEventListener\(['"]message/;
var rows = [];
rows = []; ['pdf', 'erp'].forEach(function (d) { (function walk(dd) { fs.readdirSync(dd, { withFileTypes: true }).forEach(function (e) {
  var p = path.join(dd, e.name); if (e.isDirectory()) { if (!/^(tests|node_modules|corpus|lib|vendor|\.git)$/.test(e.name)) walk(p); return; }
  if (!/\.(js|mjs)$/.test(e.name)) return; var s = fs.readFileSync(p, 'utf8'); if (!SINK.test(s)) return;
  rows.push({ f: path.relative(ROOT, p), cls: DROP.test(s) ? 'DROP' : NET.test(s) ? 'NET' : 'OWN', both: DROP.test(s) && NET.test(s) });
}); })(path.join(ROOT, d)); });
rows.sort(function (a, b) { return a.cls < b.cls ? -1 : a.cls > b.cls ? 1 : a.f < b.f ? -1 : 1; });
var cnt = { DROP: 0, NET: 0, OWN: 0 }; rows.forEach(function (r) { cnt[r.cls]++; console.log('§SINKMAP ' + r.cls + (r.both ? '+NET' : '') + ' ' + r.f); });
console.log('§SINKMAP-VERDICT ' + (rows.length ? 'MAPPED' : 'INCONCLUSIVE') + ' sinks=' + rows.length + ' DROP=' + cnt.DROP + ' NET=' + cnt.NET + ' OWN=' + cnt.OWN + ' (heuristic: same-file signals; OWN = no signal found, not safe)');
