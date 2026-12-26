#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — the concept map of the .rvt route, asked and checked. SPEC: prompts/RVT_LANE.md §RVT-CONCEPT-MAP. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: a concept (a room, a storey, a grid) lives in six places: Revit's category, the reader's rule, the IFC class, the Viewer's tables,
#   a derived layer, the witnesses. Nothing tied them, so a change at one stage was not seen as a change to the concept.
#   --show CONCEPT        the chain, stage by stage; a table's writers are read LIVE from the Code Dictionary, never copied here
#   --touched FILE [...]  the concepts a changed file belongs to (a row names it, or the dictionary says it writes one of a concept's tables)
#   --check               W-CONCEPT-MAP: CM1 symbol in its file · CM2 table in the dictionary with a writer · CM3 witness / tool file exists ·
#                         CM4 IFC class in the reader's category map · CM5 every stage of every concept has a row · RED a made-up symbol, table and file are refused
# INCONCLUSIVE, never PASS, for rows whose source is not on this machine: the reader tree is fetched (tools/rvt-readers/patch_rvt_rs.sh), the dictionary is
#   generated (node devtools/code-facts/code-facts.js dict; its file is given by --dict or CODE_FACTS_DICT).
import argparse, json, os, re, sqlite3, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
DOC = json.load(open(os.path.join(HERE, 'concepts.json'))); ROWS = DOC['rows']; STAGES = DOC['stages']
SYMBOLIC = ('symbol', 'revit_category', 'revit_class', 'ifc_class')   # kinds whose name must be found in the file `where`


def dictionary(path):
    if not path or not os.path.exists(path):
        return None
    db = sqlite3.connect('file:%s?mode=ro' % path, uri=True)
    return db if db.execute("SELECT count(*) FROM sqlite_master WHERE name='CF_TableAccess'").fetchone()[0] else None


def writers(db, table):
    return db.execute("SELECT File, Line, FunctionName FROM CF_TableAccess WHERE TableName=? AND Mode<>'R' ORDER BY File, Line", (table,)).fetchall()


def readers(db, table):
    return db.execute("SELECT count(DISTINCT File || ':' || Line) FROM CF_TableAccess WHERE TableName=? AND Mode='R'", (table,)).fetchone()[0]


def holds(path, name):
    """True / False: the file holds the name as a whole word; None: the file is not on this machine"""
    full = os.path.join(ROOT, path)
    if not os.path.exists(full):
        return None
    return re.search(r'(?<![A-Za-z0-9_])%s(?![A-Za-z0-9_])' % re.escape(name), open(full, errors='replace').read()) is not None


def judge(row, db):
    """-> (claim, verdict, text) for one row"""
    k, n, w = row['kind'], row['name'], row['where']
    if k in SYMBOLIC:
        claim = 'CM4' if k == 'ifc_class' else 'CM1'
        h = holds(w, n)
        return claim, 'INCONCLUSIVE' if h is None else 'PASS' if h else 'FAIL', '%s %s in %s%s' % (k, n, w, '' if h is not None else ' (file not on this machine)')
    if k == 'table':
        if db is None:
            return 'CM2', 'INCONCLUSIVE', 'table %s (no Code Dictionary given)' % n
        ws = writers(db, n)
        return 'CM2', 'PASS' if ws else 'FAIL', 'table %s writers=%d readers=%d' % (n, len(ws), readers(db, n))
    if k in ('witness', 'tool'):
        return 'CM3', 'PASS' if os.path.exists(os.path.join(ROOT, w)) else 'FAIL', '%s %s at %s' % (k, n, w)
    if k == 'none':
        return 'CM5', 'PASS' if row['note'] else 'FAIL', 'stage %s has no row, said why: %s' % (STAGES[str(row['stage'])], row['note'][:60])
    return 'CM5', 'FAIL', 'unknown kind %s' % k


def check(db):
    tally = {}; fails = 0
    for r in ROWS:
        claim, v, text = judge(r, db)
        tally.setdefault(claim, {}).setdefault(v, 0); tally[claim][v] += 1; fails += v == 'FAIL'
        if v != 'PASS':
            print('§W_CONCEPT_MAP_%s %s: %s → %s' % (claim, r['concept'], text, v))
    for c in sorted({r['concept'] for r in ROWS}):                       # CM5: every stage has a row
        missing = [STAGES[s] for s in sorted(STAGES) if not any(r['concept'] == c and str(r['stage']) == s for r in ROWS)]
        v = 'FAIL' if missing else 'PASS'; tally.setdefault('CM5', {}).setdefault(v, 0); tally['CM5'][v] += 1; fails += v == 'FAIL'
        print('§W_CONCEPT_MAP_CM5 %s stages=%d of %d%s → %s' % (c, len(STAGES) - len(missing), len(STAGES), ' missing ' + ', '.join(missing) if missing else '', v))
    reds = [({'concept': 'red', 'stage': 2, 'kind': 'symbol', 'name': 'no_such_symbol_zz', 'where': 'tools/rvt-readers/patch_rvt_rs.sh', 'note': ''}, 'FAIL'),
            ({'concept': 'red', 'stage': 6, 'kind': 'witness', 'name': 'W-NONE', 'where': 'viewer/tests/no_such_witness_zz.js', 'note': ''}, 'FAIL')]
    if db is not None:
        reds.append(({'concept': 'red', 'stage': 4, 'kind': 'table', 'name': 'no_such_table_zz', 'where': '', 'note': ''}, 'FAIL'))
    red = sum(judge(r, db)[1] == want for r, want in reds); fails += red != len(reds)
    print('§W_CONCEPT_MAP_RED made-up rows refused %d of %d → %s' % (red, len(reds), 'PASS' if red == len(reds) else 'FAIL'))
    for c in sorted(tally):
        print('§W_CONCEPT_MAP_%s %s' % (c, ' '.join('%s=%d' % kv for kv in sorted(tally[c].items()))))
    open_ = sum(t.get('INCONCLUSIVE', 0) for t in tally.values()); judged = sum(t.get('PASS', 0) + t.get('FAIL', 0) for t in tally.values())
    v = 'FAIL' if fails else 'INCONCLUSIVE' if open_ or not judged else 'PASS'
    print('§W_CONCEPT_MAP verdict=%s concepts=%d rows=%d judged=%d inconclusive=%d fail=%d dictionary=%s' % (
        v, len({r['concept'] for r in ROWS}), len(ROWS), judged, open_, fails, 'given' if db is not None else 'NOT GIVEN'))
    return {'PASS': 0, 'FAIL': 1}.get(v, 2)


def show(concept, db):
    rows = [r for r in ROWS if r['concept'] == concept]
    if not rows:
        print('no concept "%s"; there are: %s' % (concept, ', '.join(sorted({r['concept'] for r in ROWS})))); return 2
    for s in sorted(STAGES):
        for r in (x for x in rows if str(x['stage']) == s):
            v = judge(r, db)[1]; mark = {'PASS': ' ', 'FAIL': '✗', 'INCONCLUSIVE': '?'}[v]
            print('%s %s %-8s %-15s %-32s %s%s' % (mark, s, STAGES[s], r['kind'], r['name'] or '-', r['where'].replace('tools/rvt-readers/src/rvt-rs-patched/', 'rvt-rs:'), ('  — ' + r['note']) if r['note'] else ''))
            if r['kind'] == 'table' and db is not None:
                for f, line, fn in writers(db, r['name']):
                    print('             written at %s:%s %s' % (f, line, fn))
    print('§CONCEPT_MAP concept=%s rows=%d dictionary=%s (✗ = the row no longer holds, ? = its source is not on this machine)' % (concept, len(rows), 'given' if db is not None else 'NOT GIVEN: tables shown without writers'))
    return 0


def touched(files, db):
    out = {}
    for f in files:
        f = os.path.relpath(os.path.abspath(f), ROOT) if os.path.isabs(f) else f
        for r in ROWS:
            w = r['where']
            if w and (w == f or (w.startswith('tools/rvt-readers/src/rvt-rs-patched/') and f.endswith(w.split('rvt-rs-patched/')[1]))):
                out.setdefault(r['concept'], set()).add('%s names it (%s %s)' % (f, r['kind'], r['name']))
            if r['kind'] == 'table' and db is not None and any(x[0] == f for x in writers(db, r['name'])):
                out.setdefault(r['concept'], set()).add('%s writes table %s' % (f, r['name']))
    for c in sorted(out):
        for why in sorted(out[c]):
            print('§CONCEPT_TOUCHED %s: %s' % (c, why))
    print('§CONCEPT_TOUCHED files=%d concepts=%d %s' % (len(files), len(out), ', '.join(sorted(out)) or '(none of the mapped concepts)'))
    return 0


def main():
    p = argparse.ArgumentParser(description='the concept map of the .rvt route')
    p.add_argument('--show'); p.add_argument('--touched', nargs='+'); p.add_argument('--check', action='store_true')
    p.add_argument('--dict', default=os.environ.get('CODE_FACTS_DICT', ''), help='the Code Dictionary file (code-facts dict)')
    a = p.parse_args(); db = dictionary(a.dict)
    if a.show: return show(a.show, db)
    if a.touched: return touched(a.touched, db)
    if a.check: return check(db)
    p.print_help(); return 2


if __name__ == '__main__':
    sys.exit(main())
