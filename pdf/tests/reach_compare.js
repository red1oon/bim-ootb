// R-A regression guard (SHEET_FRONT_DOOR 36): node pdf/tests/reach_compare.js <baseline.json> <new.json> (two reach_probe.js records). Numbers only.
// compare two reach_ra.js records (baseline vs new): the regression guard. Numbers only.
var fs = require('fs'), B = JSON.parse(fs.readFileSync(process.argv[2])), N = JSON.parse(fs.readFileSync(process.argv[3]));
var hs = Object.keys(B), c = { mixedRefused: 0, mixedRefusedWasAddsUp: 0, mixedRefusedHadSheet: 0, files: hs.length, missing: 0, reached: 0, reachedNowAddsUp: 0, reachedNowNumCol: 0, reachedNowSuggest: 0, wasAddsUpNowNot: 0, newDoesNotAddUp: 0, wasSuggestNowNot: 0, sheetChangedNotReached: 0, reachedUnmarkedCellChanged: 0, reachedUnmarkedCellRetyped: 0, reachedAddrShifted: 0, boxNumberLost: 0, boxTextNowNumber: 0, reachedBoxChanged: 0, reachedBoxLost: 0, splitFiles: 0, unitFiles: 0, unitCells: 0, mergedKept: 0, sameSheet: 0, markCells: 0 };
hs.forEach(function (h) {
  var b = B[h], n = N[h]; if (!n) { c.missing++; return; }
  if (b.verdict === 'ADDS_UP' && n.verdict !== 'ADDS_UP') c.wasAddsUpNowNot++;
  if (b.verdict !== 'DOES_NOT_ADD_UP' && n.verdict === 'DOES_NOT_ADD_UP') c.newDoesNotAddUp++;   // a NEW "your total is wrong": counted apart, never hidden
  if (b.suggest && !n.suggest) c.wasSuggestNowNot++;
  if (n.style === 'mixed-refused') { c.mixedRefused++; if (b.table) c.mixedRefusedHadSheet++; if (b.verdict === 'ADDS_UP') c.mixedRefusedWasAddsUp++; return; }   // refused by name (R-A2): counted apart, never hidden
  if (!b.table && !n.table) return; if (b.table !== n.table) { c.sheetChangedNotReached++; return; }
  var reached = n.cur > 0 || n.style === 'comma' || n.units > 0 || n.mergedSplit > 0; c.markCells += n.cur || 0;
  if (!reached) { if (b.sheetHash !== n.sheetHash) c.sheetChangedNotReached++; else c.sameSheet++; return; }
  c.reached++; if (n.verdict === 'ADDS_UP' && b.verdict !== 'ADDS_UP') c.reachedNowAddsUp++; if (n.numCols >= 1 && b.numCols < 1) c.reachedNowNumCol++; if (n.suggest && !b.suggest) c.reachedNowSuggest++;
  var ch = 0, rt = 0; Object.keys(n.cells).forEach(function (a) { var x = n.cells[a].split('|'), y = b.cells[a] ? b.cells[a].split('|') : null; if (x[2] === '1' || x[3] === '1') return; if (!y) { ch++; return; } if (x[0] !== y[0] || x[1] !== y[1]) { ch++; if (x[0] !== y[0]) rt++; } }); Object.keys(b.cells).forEach(function (a) { if (!n.cells[a]) ch++; });
  // by where the cell sits on the page (R-B: a split may shift the column LETTERS right of it): a cell of the baseline whose box is not read the same way now, apart from the marked / unit / split cells
  var bch = 0, blost = 0; Object.keys(b.byBox || {}).forEach(function (k) { var y = n.byBox && n.byBox[k], x = b.byBox[k]; if (!y) { blost++; return; } if (y !== x) { bch++; if (x[0] === 'n' && y[0] === 's') c.boxNumberLost++; if (x[0] === 's' && y[0] === 'n') c.boxTextNowNumber++; } });
  if (n.mergedSplit) c.splitFiles++; if (n.units) { c.unitFiles++; c.unitCells += n.units; } c.mergedKept += n.mergedKept || 0;
  if (bch) c.reachedBoxChanged++; if (blost) c.reachedBoxLost++; if (n.mergedSplit && ch) c.reachedAddrShifted++;
  if (ch) c.reachedUnmarkedCellChanged++; if (rt) c.reachedUnmarkedCellRetyped++;
});
console.log('§RA-GUARD ' + Object.keys(c).map(function (k) { return k + '=' + c[k]; }).join(' '));
