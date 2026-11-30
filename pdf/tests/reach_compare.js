// R-A regression guard (SHEET_FRONT_DOOR 36): node pdf/tests/reach_compare.js <baseline.json> <new.json> (two reach_probe.js records). Numbers only.
// compare two reach_ra.js records (baseline vs new): the regression guard. Numbers only.
var fs = require('fs'), B = JSON.parse(fs.readFileSync(process.argv[2])), N = JSON.parse(fs.readFileSync(process.argv[3]));
var hs = Object.keys(B), c = { mixedRefused: 0, mixedRefusedWasAddsUp: 0, mixedRefusedHadSheet: 0, files: hs.length, missing: 0, reached: 0, reachedNowAddsUp: 0, reachedNowNumCol: 0, reachedNowSuggest: 0, wasAddsUpNowNot: 0, wasSuggestNowNot: 0, sheetChangedNotReached: 0, reachedUnmarkedCellChanged: 0, reachedUnmarkedCellRetyped: 0, prodReached: 0, prodNowSuggest: 0, prodRetypedInProvedColumn: 0, stackReached: 0, stackTotals: 0, stackAmbiguous: 0, stackNowSuggest: 0, numberCellLost: 0, sameSheet: 0, markCells: 0 };
hs.forEach(function (h) {
  var b = B[h], n = N[h]; if (!n) { c.missing++; return; }
  if (b.verdict === 'ADDS_UP' && n.verdict !== 'ADDS_UP') c.wasAddsUpNowNot++;
  if (b.suggest && !n.suggest) c.wasSuggestNowNot++;
  if (n.style === 'mixed-refused') { c.mixedRefused++; if (b.table) c.mixedRefusedHadSheet++; if (b.verdict === 'ADDS_UP') c.mixedRefusedWasAddsUp++; return; }   // refused by name (R-A2): counted apart, never hidden
  if (!b.table && !n.table) return; if (b.table !== n.table) { c.sheetChangedNotReached++; return; }
  var prod = n.prod > 0, stack = n.stack > 0, reached = n.cur > 0 || n.style === 'comma' || prod || stack; c.stackAmbiguous += n.stackAmbiguous || 0; if (stack) { c.stackReached++; c.stackTotals += n.stack; if (n.suggest && !b.suggest) c.stackNowSuggest++; } /* R-C (§45): a table with a TOTAL below its proved subtotal is REACHED too */ c.markCells += n.cur || 0; if (prod) { c.prodReached++; if (n.suggest && !b.suggest) c.prodNowSuggest++; } /* R-D (§36.5): a table whose quantity x price was proved is REACHED too */
  if (!reached) { if (b.sheetHash !== n.sheetHash) c.sheetChangedNotReached++; else c.sameSheet++; return; }
  c.reached++; if (n.verdict === 'ADDS_UP' && b.verdict !== 'ADDS_UP') c.reachedNowAddsUp++; if (n.numCols >= 1 && b.numCols < 1) c.reachedNowNumCol++; if (n.suggest && !b.suggest) c.reachedNowSuggest++;
  var ch = 0, rt = 0; Object.keys(n.cells).forEach(function (a) { var x = n.cells[a].split('|'), y = b.cells[a] ? b.cells[a].split('|') : null; if (x[2] === '1' || x[3] === '1') return; if (!y) { ch++; return; } if (y[0] === 'n' && x[0] !== 'n') c.numberCellLost++; if (prod && (n.prodCols || '').indexOf(a.replace(/\d+$/, '')) >= 0 && y[0] === 's' && x[0] === 'n') { c.prodRetypedInProvedColumn++; return; } /* the proved columns' codes becoming numbers is the lever itself; every other change is counted */ if (x[0] !== y[0] || x[1] !== y[1]) { ch++; if (x[0] !== y[0]) rt++; } }); Object.keys(b.cells).forEach(function (a) { if (!n.cells[a]) ch++; });
  if (ch) c.reachedUnmarkedCellChanged++; if (rt) c.reachedUnmarkedCellRetyped++;
});
console.log('§RA-GUARD ' + Object.keys(c).map(function (k) { return k + '=' + c[k]; }).join(' '));
