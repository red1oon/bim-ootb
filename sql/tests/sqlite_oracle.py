# ⚠ DO NOT REMOVE - independent reader for W-SQLITE-EDIT / the SQLite corpus measure (bim-compiler prompts/SQL_LOCAL_EDITOR.md §S2). Run as: python3 -I sqlite_oracle.py <cmd> <args>, cwd an empty folder.
# It uses python's own sqlite3 module (the system SQLite, NOT the WASM build under test). Read-only: every file is opened with mode=ro and immutable=0, never written.
import sys, json, sqlite3, hashlib

def tf(b):   # text that is not valid UTF-8 is shown as hex (so a table is never "unreadable" only because of its bytes)
    try: return b.decode('utf-8')
    except Exception: return 'BYTES:' + b.hex()

def conn(p):
    c = sqlite3.connect('file:%s?mode=ro' % p, uri=True); c.text_factory = tf; return c

def check(p):
    c = conn(p); o = {}
    try:
        o['integrity'] = [r[0] for r in c.execute('pragma integrity_check')][:5]
        o['fk'] = sorted([list(map(str, r)) for r in c.execute('pragma foreign_key_check')])
        for k in ('user_version', 'application_id', 'page_size', 'page_count', 'freelist_count', 'encoding', 'journal_mode', 'schema_version', 'auto_vacuum'):
            o[k] = c.execute('pragma ' + k).fetchone()[0]
    except Exception as e:
        o['error'] = str(e)[:200]
    return o

def tables(c):
    return [r[0] for r in c.execute("select name from sqlite_schema where type='table' order by name")]

def rows(c, t):
    try:
        return sorted(repr(r) for r in c.execute('select * from "%s"' % t.replace('"', '""')))
    except Exception as e:
        return None

def rowsdiff(a, b):
    ca, cb = conn(a), conn(b); out = {}
    for t in sorted(set(tables(ca)) | set(tables(cb))):
        ra, rb = rows(ca, t), rows(cb, t)
        if ra is None or rb is None:
            out[t] = {'unreadable': True}; continue
        if ra == rb: continue
        sa, sb = {}, {}
        for r in ra: sa[r] = sa.get(r, 0) + 1
        for r in rb: sb[r] = sb.get(r, 0) + 1
        oa = [r for r in sa if sa[r] > sb.get(r, 0)]; ob = [r for r in sb if sb[r] > sa.get(r, 0)]
        out[t] = {'rowsA': len(ra), 'rowsB': len(rb), 'onlyA': [r[:300] for r in oa[:5]], 'onlyB': [r[:300] for r in ob[:5]], 'nOnlyA': len(oa), 'nOnlyB': len(ob)}
    return out

def rowids(p):   # per rowid table: list of (rowid) in order, for the VACUUM-renumbers-rowids measurement
    c = conn(p); o = {}
    for t in tables(c):
        try: o[t] = [r[0] for r in c.execute('select rowid from "%s" order by rowid' % t.replace('"', '""'))]
        except Exception: pass
    return o

def dbstat(p):
    c = conn(p)
    try: return [list(r) for r in c.execute('select pageno, name, pagetype from dbstat order by pageno')]
    except Exception as e: return {'error': str(e)}

def schema(p):
    c = conn(p); return [list(map(lambda x: x if x is None or isinstance(x, (int, str)) else str(x), r)) for r in c.execute('select type,name,tbl_name,rootpage,sql from sqlite_schema order by rowid')]

def tablelist(p):
    c = conn(p)
    try: return [list(r) for r in c.execute('pragma table_list')]
    except Exception as e: return {'error': str(e)}

def val(v):
    if isinstance(v, dict) and 'real' in v: return ('CAST(? AS REAL)', float(v['real']))
    if isinstance(v, dict) and 'int' in v: return ('CAST(? AS INTEGER)', str(v['int']))
    if isinstance(v, dict) and 'blob' in v: return ('?', bytes.fromhex(v['blob']))
    if v is None: return ('NULL', None)
    if isinstance(v, int): return ('CAST(? AS INTEGER)', str(v))
    return ('?', v)

def applyops(p, opsjson):   # the REFERENCE engine: the same edits through python's sqlite3 on a COPY (written; never the input of a verdict by itself)
    c = sqlite3.connect(p); c.isolation_level = None; c.execute('pragma foreign_keys=ON'); n = 0; errs = []
    for op in json.loads(opsjson):
        q = lambda x: '"' + x.replace('"', '""') + '"'
        try:
            c.execute('begin')
            if op['op'] == 'set':
                e, v = val(op['value']); w = ' AND '.join('%s = ?' % q(k) for k in op['key']); par = ([] if v is None else [v]) + list(op['key'].values())
                c.execute('update %s set %s = %s where %s' % (q(op['table']), q(op['col']), e, w), par)
            elif op['op'] == 'insert':
                ks = list(op['row']); es = [val(op['row'][k]) for k in ks]; par = [v for e, v in es if v is not None or False]
                c.execute('insert into %s(%s) values(%s)' % (q(op['table']), ','.join(q(k) for k in ks), ','.join(e for e, v in es)), [v for e, v in es if e != 'NULL'])
            else:
                w = ' AND '.join('%s = ?' % q(k) for k in op['key']); c.execute('delete from %s where %s' % (q(op['table']), w), list(op['key'].values()))
            c.execute('commit'); n += 1
        except Exception as ex:
            c.execute('rollback'); errs.append(str(ex)[:80])
    c.close(); return {'applied': n, 'errors': errs}

def typed(v):
    if v is None: return {'t': 'null'}
    if isinstance(v, bool): return {'t': 'integer', 'v': int(v)}
    if isinstance(v, int): return {'t': 'integer', 'v': str(v)}
    if isinstance(v, float): return {'t': 'real', 'v': v}
    if isinstance(v, bytes): return {'t': 'blob', 'v': v.hex()}
    return {'t': 'text', 'v': v}

def target(p, bound=60):   # the first user table (by name) with rows, its columns and its MIDDLE row, typed; None when the file has no editable table
    c = conn(p); sc = [list(r) for r in c.execute("select name, sql from sqlite_schema where type='table' and name not like 'sqlite_%' order by name")]
    vts = [n for n, s in sc if s and s.lower().lstrip().startswith('create virtual')]
    shadow = lambda n: any(n.startswith(v + '_') and n[len(v) + 1:] in ('content', 'data', 'idx', 'docsize', 'config', 'segments', 'segdir', 'stat', 'node', 'rowid', 'parent') for v in vts)
    tried = 0
    for n, s in sc:
        if n in vts or shadow(n): continue
        tried += 1
        if tried > bound: break
        q = '"%s"' % n.replace('"', '""')
        try:
            cnt = c.execute('select count(*) from %s' % q).fetchone()[0]
            if not cnt: continue
            xi = [list(r) for r in c.execute('pragma table_xinfo(%s)' % q)]
            tail = s[s.rfind(')') + 1:].lower() if s else ''
            wr = 'without rowid' in tail
            cols = [{'name': r[1], 'type': r[2], 'notnull': r[3], 'pk': r[5], 'hidden': r[6]} for r in xi]
            names = [x['name'] for x in cols if x['hidden'] == 0]
            if wr:
                pk = [x['name'] for x in sorted([x for x in cols if x['pk']], key=lambda x: x['pk'])]
                row = c.execute('select %s from %s order by %s limit 1 offset ?' % (','.join('"%s"' % x.replace('"', '""') for x in names), q, ','.join('"%s"' % x.replace('"', '""') for x in pk)), (cnt // 2,)).fetchone(); rid = None
            else:
                row = c.execute('select rowid, %s from %s order by rowid limit 1 offset ?' % (','.join('"%s"' % x.replace('"', '""') for x in names), q), (cnt // 2,)).fetchone(); rid = row[0]; row = row[1:]
                pk = [x['name'] for x in sorted([x for x in cols if x['pk']], key=lambda x: x['pk'])]
            return {'table': n, 'count': cnt, 'withoutRowid': wr, 'cols': cols, 'names': names, 'pk': pk, 'rowid': rid, 'row': [typed(v) for v in row]}
        except Exception as e:
            continue
    return None

cmd, args = sys.argv[1], sys.argv[2:]
fn = {'check': check, 'rowsdiff': rowsdiff, 'dbstat': dbstat, 'schema': schema, 'tablelist': tablelist, 'rowids': rowids, 'applyops': applyops, 'target': target, 'version': lambda: sqlite3.sqlite_version}[cmd]
sys.stdout.write(json.dumps(fn(*args)))
