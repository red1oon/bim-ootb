// ⚠ DO NOT REMOVE - lo_oracle.js: LibreOffice Calc as an independent reader/recalculator for the /xls witnesses. One owner of "where is Calc": env XLP_LO_RUN (a wrapper: <outdir> <files...>), else lo_setup.sh (builds a private overlay
//   from the distro's own packages when this machine has no Calc; reproducible, nothing installed). Returns null when no working Calc can be had: the witness then prints INCONCLUSIVE, never PASS.
'use strict';
var cp = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
var RUN = process.env.XLP_LO_RUN || null, tried = false;
function runner() {
  if (RUN || tried) return RUN; tried = true;
  var o = cp.spawnSync('sh', [path.join(__dirname, 'lo_setup.sh')], { encoding: 'utf8', timeout: 600000 });
  if (o.status === 0) { var last = String(o.stdout).trim().split('\n').pop(); if (last && fs.existsSync(last)) RUN = last; }
  if (!RUN) process.stdout.write('§XLS-LO-SETUP unavailable: ' + String(o.stderr).trim().split('\n').slice(-2).join(' | ') + '\n');
  return RUN;
}
// csv text of each file's FIRST sheet (default) - or, with opt.allSheets, { sheetName: csv } of every sheet with RAW values (not "as shown")
function convert(files, opt) {
  var run = runner(); if (!run) return null; opt = opt || {}; var outd = fs.mkdtempSync(path.join(os.tmpdir(), 'xlo_')), env = Object.assign({}, process.env);
  if (opt.allSheets) env.XLP_LO_FILTER = 'csv:Text - txt - csv (StarCalc):44,34,76,1,,0,false,false,false,false,false,-1'; else if (opt.raw) env.XLP_LO_FILTER = 'csv:Text - txt - csv (StarCalc):44,34,76,1,,0,false,false,false,false,false,1';
  cp.spawnSync(run, [outd].concat(files), { encoding: 'utf8', timeout: opt.timeout || 280000, env: env });
  return files.map(function (f) {
    var base = path.basename(f).replace(/\.[^.]+$/, '');
    if (!opt.allSheets) { var c = path.join(outd, base + '.csv'); return fs.existsSync(c) ? fs.readFileSync(c, 'utf8') : null; }
    var out = {}; fs.readdirSync(outd).forEach(function (n) { if (n.indexOf(base + '-') === 0 && /\.csv$/.test(n)) out[n.slice(base.length + 1, -4)] = fs.readFileSync(path.join(outd, n), 'utf8'); }); return Object.keys(out).length ? out : null;
  });
}
function csvGrid(t) { var rows = [], row = [], cur = '', q = false; for (var i = 0; i < t.length; i++) { var ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (ch !== '\r') cur += ch; } if (cur || row.length) { row.push(cur); rows.push(row); } return rows; }
module.exports = { runner: runner, convert: convert, csvGrid: csvGrid };
