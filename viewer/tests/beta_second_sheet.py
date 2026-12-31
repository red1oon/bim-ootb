#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-BETA-SECOND-SHEET (bim-compiler docs/BetaCheckSheet.md, independent check 3: "exported spreadsheets hold the same values"). Read the log after every run.
# ISSUE it proves or disproves: the saved workbook was only ever read back by our own library. Here LibreOffice opens it, without a window, and writes every sheet out; each cell is compared with what the page showed.
# Input: the workbook and the answers of ONE run of witness_find_ask_answers.js (SAVE_XLSX, SAVE_ANSWERS). Numbers: relative 1e-9; text: word for word. Red control: one number changed must be caught.
# usage: python3 -P beta_second_sheet.py <answers.xlsx> <answers.json> <the wrapper xls/tests/lo_setup.sh prints>
import csv, glob, json, os, subprocess, sys, tempfile
X, J, RUN = sys.argv[1:4]; A = json.load(open(J)); T = tempfile.mkdtemp(prefix='beta_lo_')
subprocess.run([RUN, T, X], env=dict(os.environ, XLP_LO_FILTER='csv:Text - txt - csv (StarCalc):44,34,76,1,,0,false,false,false,false,false,-1'), timeout=240)
stem = os.path.splitext(os.path.basename(X))[0]; sheets = {os.path.basename(p)[len(stem) + 1:-4]: list(csv.reader(open(p, encoding='utf-8', newline=''))) for p in glob.glob(T + '/*.csv')}
print(f'§BETA_SHEET sheets_read={len(sheets)} names={sorted(sheets)}')
def same(page, cell):
    if page is None or page == '': return cell == ''
    if isinstance(page, bool): return cell.upper() == str(page).upper()
    if isinstance(page, (int, float)):
        try: c = float(cell)
        except ValueError: return False
        return abs(c - page) <= 1e-9 * max(1, abs(page))
    return cell.replace('\r\n', '\n') == str(page).replace('\r\n', '\n')
def compare(ans):
    n = 0; nums = 0; bad = []; main = sheets.get('Answers', [])
    for i, a in enumerate(ans):
        row = next((r for r in main if r and r[0] == str(i + 1)), None)
        if row is None: bad.append((i + 1, 'no row on the Answers sheet')); continue
        for col, want in ((1, a['question']), (2, a['verdict']), (3, a['summary'])):
            n += 1
            if not same(want, row[col]): bad.append((i + 1, col, want, row[col]))
        n += 1
        if a['value'] is not None and json.loads(row[4] or 'null') != a['value']: bad.append((i + 1, 'value', a['value'], row[4]))
        if not a['rows']: continue
        d = sheets.get(row[8])
        if d is None: bad.append((i + 1, 'no detail sheet', row[8])); continue
        if len(d) - 2 != len(a['rows']): bad.append((i + 1, 'rows', len(a['rows']), len(d) - 2))
        for r, got in zip(a['rows'], d[2:]):
            got = got + [''] * (len(r) - len(got))
            for want, cell in zip(r, got):
                n += 1; nums += isinstance(want, (int, float)) and not isinstance(want, bool)
                if not same(want, cell): bad.append((i + 1, 'cell', want, cell))
    return n, nums, bad
n, nums, bad = compare(A)
for b in bad[:12]: print('  §BETA_SHEET_DIFF', json.dumps(b, ensure_ascii=False)[:260])
B = json.loads(json.dumps(A)); hit = next(((a, r, k) for a in B for r in (a['rows'] or []) for k, x in enumerate(r) if isinstance(x, (int, float)) and not isinstance(x, bool)), None)
if hit: hit[1][hit[2]] += 1
red = hit is not None and len(compare(B)[2]) == len(bad) + 1
v = 'INCONCLUSIVE' if not sheets or not nums or not red else 'PASS' if not bad else 'FAIL'
print(f'§BETA_SHEET verdict={v} judge=LibreOffice answers={len(A)} cells={n} numbers={nums} different={len(bad)} red={"caught" if red else "MISSED"}'); sys.exit(0 if v == 'PASS' else 1 if v == 'FAIL' else 2)
