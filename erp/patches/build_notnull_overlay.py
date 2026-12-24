#!/usr/bin/env python3
# Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE - GENERATES erp/ad_notnull_rows.js, the data of ad_seed_equal_overlay.js (W-G11-NOTNULL; bim-compiler prompts/SQLiteIDEMPIERE.md §G11). EXTRACT ONLY: every value is read from legacy (read-only).
#   Read the §NOTNULL_ROWS lines after a run.
# defaults = legacy's constant column DEFAULTs (information_schema.columns.column_default) that the patch's ad_ddl_default lacks, for every table the twin holds or creates from its dictionary. Left out: DEFAULT NULL, a
#   default that is a moment or a generated value (now(), a uuid), a key column's (PO.saveNew always gives the key), and IsActive = Y (Trx.insert and the hosts stamp it).
# rows = for a seed cell that is NULL in a column legacy declares NOT NULL: the value of the SAME row in legacy. Same row = equal _UU, or equal primary key with every filled ..._ID cell equal.
# completion = what legacy's document classes leave on a completed document, read from their source (completeIt, setProcessed; LEGACY_SRC): classes = the tables with a completeIt, no_approve = it does not call approveIt itself, no_close = it does not set DocAction Close itself,
#   carries = child table -> the header whose setProcessed writes it. A column DEFAULT is the value of a NEW row, not of a completed document (§G11, W-G11-NOTNULL N10).
# Run: python3 erp/patches/build_notnull_overlay.py [database]    (default idempiere = the stock database; docker container `postgres`)
import collections, json, os, re, sqlite3, subprocess, sys
DB = sys.argv[1] if len(sys.argv) > 1 else 'idempiere'
HERE = os.path.dirname(os.path.abspath(__file__)); ERP = os.path.join(HERE, '..'); NUL = '\x02'
def q(sql):
    r = subprocess.run(['docker', 'exec', 'postgres', 'psql', '-X', '-q', '-U', 'adempiere', '-d', DB, '-At', '-F', '\x1f', '-R', '\x1e', '-c', sql], capture_output=True, text=True)
    if r.returncode: sys.exit('§NOTNULL_ROWS ERR ' + r.stderr)
    out = r.stdout[:-1] if r.stdout.endswith('\n') else r.stdout
    return [x.split('\x1f') for x in out.split('\x1e')] if out else []
Q_COLS = "select c.table_name, c.column_name, c.data_type, c.is_nullable, coalesce(c.column_default,'') from information_schema.columns c join information_schema.tables t using (table_schema, table_name) where c.table_schema='adempiere' and t.table_type='BASE TABLE' order by 1, c.ordinal_position"
Q_KEYS = "select k.table_name, k.column_name from information_schema.table_constraints c join information_schema.key_column_usage k using (table_schema, table_name, constraint_name) where c.table_schema='adempiere' and c.constraint_type='PRIMARY KEY' order by 1, k.ordinal_position"
def constant(d):   # the literal of a constant DEFAULT, else None
    m = re.match(r"^'((?:[^']|'')*)'(?:::[\w ]+)?$", d)
    if m: return m.group(1).replace("''", "'")
    m = re.match(r"^\(?(-?\d+(?:\.\d+)?)\)?(?:::[\w ]+)?$", d)
    return m.group(1) if m else None
cols, keys = collections.OrderedDict(), collections.defaultdict(list)
for t, c, ty, nullable, d in q(Q_COLS): cols.setdefault(t, collections.OrderedDict())[c] = (ty, nullable == 'NO', d)
for t, c in q(Q_KEYS): keys[t].append(c)

s = sqlite3.connect(':memory:'); s.isolation_level = None
sqlite3.connect('file:' + os.path.join(ERP, 'ad_seed.db') + '?mode=ro', uri=True).backup(s)
for f in ('ad_seed.db.sql', 'mfg.sql'):   # the page applies both, the kernel the first: a DEFAULT only mfg.sql carries is therefore missing there
    if f == 'mfg.sql': have = {(t.lower(), c.lower()) for t, c in s.execute('select tablename, columnname from ad_ddl_default')}
    for st in re.split(r';\s*\n', open(os.path.join(HERE, f), encoding='utf-8').read()):   # split as the page and the kernel do
        st = re.sub(r'^\s*--[^\n]*\n?', '', st, flags=re.M).strip()
        try: s.execute(st) if st else None
        except sqlite3.Error: pass   # the page's per-statement tolerance
phys = {r[0].lower() for r in s.execute("select name from sqlite_master where type='table'")}
known = phys | {r[0].lower() for r in s.execute('select tablename from ad_table')}

defaults, nd, other = {}, 0, collections.Counter()
for t in cols:
    if t not in known: continue
    by = collections.OrderedDict()
    for c, (ty, nn, d) in cols[t].items():
        if not d or (t, c) in have: continue
        v = constant(d)
        if v is None or c == t + '_id': other['key' if c == t + '_id' else 'null' if d.startswith('NULL') else d] += 1; continue
        if c == 'isactive' and v == 'Y': other['isactive=Y (every write path stamps it)'] += 1; continue
        by.setdefault(v, []).append(c); nd += 1
    if by: defaults[t] = '|'.join(v + ':' + ','.join(cs) for v, cs in by.items())
print('§NOTNULL_ROWS defaults columns=%d tables=%d already_listed=%d left_out=%s' % (nd, len(defaults), len(have), dict(other)))

def same(a, b):
    try: return float(a) == float(b)
    except ValueError: return str(a) == b
rows, cells = [], 0
for t in sorted(phys & set(cols)):
    mine = [r[1].lower() for r in s.execute('pragma table_info("%s")' % t)]
    gap = [c for c in cols[t] if cols[t][c][1] and c in mine and s.execute('select 1 from "%s" where "%s" is null limit 1' % (t, c)).fetchone()]
    if not gap: continue
    uu = t + '_uu' if t + '_uu' in mine and t + '_uu' in cols[t] else None
    ids = [c for c in mine if c.endswith('_id') and c in cols[t]]
    want = list(dict.fromkeys([k for k in keys[t] if k in mine] + ids + ([uu] if uu else []) + gap))
    leg = [dict(zip(want, r)) for r in q('select ' + ', '.join(("coalesce(to_char(\"%s\",'YYYY-MM-DD HH24:MI:SS'),'%s')" if cols[t][c][0].startswith('timestamp') else "coalesce(\"%s\"::text,'%s')") % (c, NUL) for c in want) + ' from adempiere.' + t)]
    byuu = {r[uu]: r for r in leg if r[uu] != NUL} if uu else {}
    kc = [k for k in keys[t] if k in mine]; bykey = {tuple(r[k] for k in kc): r for r in leg} if kc and len(kc) == len(keys[t]) else {}
    key = kc[0] if len(kc) == 1 and bykey else uu
    groups, n, refused, differ = collections.OrderedDict(), 0, 0, 0
    if not key: continue
    for r in s.execute('select ' + ','.join('"%s"' % c for c in want) + ' from "%s" where ' % t + ' or '.join('"%s" is null' % c for c in gap) + (' order by "%s"' % key)):
        r = dict(zip(want, r)); L = byuu.get(r[uu]) if uu and r[uu] else None
        if L is None:
            L = bykey.get(tuple(str(r[k]) for k in kc)) if bykey else None
            if L is not None and any(r[c] not in (None, '') and not same(r[c], L[c]) for c in ids): refused += 1; L = None
        if L is None: continue
        if not same(r[key], L[key]): differ += 1; continue
        val = tuple(None if r[c] is not None else (float(L[c]) if '.' in L[c] else int(L[c])) if cols[t][c][0] == 'numeric' else L[c] for c in gap)
        groups.setdefault(val, []).append(r[key]); n += 1; cells += sum(v is not None for v in val)
    if n or refused or differ: print('§NOTNULL_ROWS table=%s null_columns=%d same_row_in_legacy=%d key=%s value_sets=%d another_row_under_the_key=%d key_differs=%d' % (t, len(gap), n, key, len(groups), refused, differ))
    if not n: continue
    def ranges(ks):   # whole-number keys as [first, last] runs
        if not all(isinstance(k, int) for k in ks): return ks
        out = []
        for k in ks:
            if out and out[-1][1] == k - 1: out[-1][1] = k
            else: out.append([k, k])
        return [a if a == b else [a, b] for a, b in out]
    sets, prev = [], None
    for v, ks in groups.items():
        short = ['' if prev and x is not None and x == y else x for x, y in zip(v, prev or v)]; prev = v
        while short and short[-1] == '': short.pop()   # a missing tail = the values of the set before
        sets.append([short] + ranges(ks))
    rows.append({'table': t, 'key': key, 'columns': gap, 'sets': sets})
print('§NOTNULL_ROWS rows_from_legacy cells=%d tables=%d database=%s' % (cells, len(rows), DB))
SRC = os.environ.get('LEGACY_SRC', os.path.expanduser('~/idempiere-dev-setup/idempiere/org.adempiere.base/src'))
def body(src, sig):   # the text of one method, braces matched
    m = re.search(sig, src)
    if not m: return ''
    i = src.index('{', m.end()); depth = 0
    for j in range(i, len(src)):
        depth += (src[j] == '{') - (src[j] == '}')
        if depth == 0: return src[i:j + 1]
    return ''
known_class, approves, closes, carries = [], [], [], {}
for d, _, fs in sorted(os.walk(SRC)):
    for f in sorted(fs):
        if not re.match(r'M\w+\.java$', f): continue
        src = re.sub(r'/\*.*?\*/|//[^\n]*', '', open(os.path.join(d, f), encoding='utf-8').read(), flags=re.S)
        x, done = re.search(r'\bextends\s+X_(\w+)', src), body(src, r'public\s+String\s+completeIt\s*\(\s*\)')
        if not x or not done or x.group(1).lower() not in known: continue
        t = x.group(1).lower(); known_class.append(t)
        if re.search(r'\bapproveIt\s*\(', done): approves.append(t)
        if re.search(r'\bsetDocAction\s*\(\s*(?:DocAction\.)?(?:DOC)?ACTION_Close\s*\)', done): closes.append(t)
        for c in re.findall(r'(?i)"\s*UPDATE\s+(\w+)', body(src, r'public\s+void\s+setProcessed\s*\(')):
            if c.lower() != t: carries[c.lower()] = t
if len(known_class) < 20: sys.exit('§NOTNULL_ROWS ERR the document classes were not found under ' + SRC)
completion = {'classes': ','.join(sorted(known_class)), 'no_approve': ','.join(sorted(set(known_class) - set(approves))), 'no_close': ','.join(sorted(set(known_class) - set(closes))), 'carries': dict(sorted(carries.items()))}
print('§NOTNULL_ROWS completion classes=%d approve=%d (not: %s) close=%d (not: %s) carries=%s' % (len(known_class), len(approves), ','.join(sorted(set(known_class) - set(approves))), len(closes), ','.join(sorted(set(known_class) - set(closes))), completion['carries']))
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
path = os.path.join(ERP, 'ad_notnull_rows.js')
open(path, 'w', encoding='utf-8').write('// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>\n// SPDX-License-Identifier: MIT\n// GENERATED by erp/patches/build_notnull_overlay.py from legacy (stock database `' + DB + '`, ' + os.environ.get('G11_DATE', __import__('datetime').date.today().isoformat())
  + ') - do not edit. Data of ad_seed_equal_overlay.js (W-G11-NOTNULL).\n// defaults: table -> "DEFAULT:columns|DEFAULT:columns", source: information_schema.columns.column_default, those the patch\'s ad_ddl_default lacks.\n// rows: table, key, columns, sets of [values, key, key, ...]: the same row in legacy ([a,b] = the keys a to b); null = the seed holds that cell, \"\" or a missing tail = the value of the set before.\n// completion: what completeIt and setProcessed of a document class leave on a completed document (legacy source).\n'
  + '(function (g) { g.AD_NOTNULL_ROWS = {"defaults":' + js(defaults).replace('","', '",\n"') + ',\n"completion":' + js(completion) + ',\n"rows":' + js(rows) + '};\n  if (typeof module !== \'undefined\' && module.exports) module.exports = g.AD_NOTNULL_ROWS;\n})(typeof window !== \'undefined\' ? window : globalThis);\n')
print('§NOTNULL_ROWS written bytes=%d' % os.path.getsize(path))
