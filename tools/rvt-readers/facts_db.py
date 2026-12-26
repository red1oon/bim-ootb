# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-FACTS-DB, the database side of after_patch.py (never run alone). SPEC: prompts/RVT_LANE.md §RVT-FACTS-DB (DB1-DB5). Read the § log after EVERY run.
# ISSUE IT EXPOSES: (1) every small question about an output parsed its 100 MB of IFC text again; (2) "this patch changed these elements and no other" was proved by scoring everything again.
# One SQLite file per kept output: which element is what, where it stands, why it is a box, how far off it is, and two hashes of it (element_hash.rs). Two files compared = what a patch changed.
# PRIVACY: a database holds ids and names: a path inside a git repository is refused. What --changed prints holds ids: its log stays private.
import collections, hashlib, json, os, re, shutil, sqlite3, subprocess, sys, tempfile, time
C = collections.Counter; HERE = os.path.dirname(os.path.abspath(__file__))
ROW = [('tri_ours', 'to'), ('tri_revit', 'tr'), ('a', 'A'), ('b', 'B'), ('cr', 'Cr'), ('co', 'Co'), ('bar', 'bar'), ('vol_ours', 'h_vol_o'), ('vol_revit', 'h_vol_r'), ('area_ours', 'ao'), ('area_revit', 'ar'),
       ('open_ours', 'h_open_o'), ('open_revit', 'h_open_r'), ('multi_ours', 'h_multi_o'), ('multi_revit', 'h_multi_r')]      # column of `measure` <- field of the board's row
SCHEMA = '''
CREATE TABLE output(model TEXT, name TEXT, rows_name TEXT, ifc_path TEXT, ifc_sha256 TEXT, ifc_bytes INT, rows_sha256 TEXT, diag_sha256 TEXT, reader TEXT, hash_tool TEXT, pointers TEXT, products INT, judged INT, written_at TEXT);
CREATE TABLE element(key TEXT PRIMARY KEY, tag TEXT, guid TEXT, judged INT, our_class TEXT, revit_class TEXT, category TEXT, family_type TEXT, type_repeated INT, revit_type TEXT, storey TEXT, storey_via TEXT, revit_storey TEXT,
  body_source TEXT, body_kind TEXT, is_right INT, shape TEXT, class_same INT, fallback TEXT, refusal TEXT, verdict TEXT, basis TEXT, draw_hash TEXT, full_hash TEXT,
  carrier TEXT, partition TEXT, record_offset INT, field_offset INT, record_class TEXT, native_partition TEXT, native_offset INT, record_length INT, graphics_partition TEXT, graphics_offset INT);
CREATE TABLE refusal(key TEXT, cause TEXT);
CREATE TABLE measure(key TEXT PRIMARY KEY, %s, stated_vol REAL, stated_area REAL);
CREATE TABLE second(key TEXT PRIMARY KEY, verdict TEXT, vol_verdict TEXT, ours_mm REAL, rv_mm REAL, why TEXT);
CREATE INDEX el_tag ON element(tag); CREATE INDEX el_class ON element(our_class); CREATE INDEX ref_cause ON refusal(cause);
CREATE VIEW totals AS SELECT count(*) AS elements, sum(NOT is_right) AS not_right, sum(NOT is_right AND verdict='annotation') AS annotations, sum(NOT is_right AND verdict<>'annotation') AS shape_gap, count(fallback) AS fallback,
  count(CASE fallback WHEN 'standin' THEN 1 END) AS standin, count(CASE fallback WHEN 'only_ours_box' THEN 1 END) AS only_ours_box, count(CASE fallback WHEN 'not_read' THEN 1 END) AS not_read,
  count(CASE fallback WHEN 'record_off_bar' THEN 1 END) AS record_off_bar, count(CASE fallback WHEN 'beam' THEN 1 END) AS beam FROM element WHERE judged=1;
''' % ', '.join(c + ' REAL' for c, _ in ROW)


def sha(path):
    """SHA-256 in small pieces, each dropped from the file cache after use: light enough for a bare shell"""
    x = hashlib.sha256()
    with open(path, 'rb', buffering=0) as f:
        at = 0
        while True:
            b = f.read(1 << 20)
            if not b: return x.hexdigest()
            x.update(b); at += len(b)
            if at % (1 << 24) == 0 and hasattr(os, 'posix_fadvise'): os.posix_fadvise(f.fileno(), 0, at, os.POSIX_FADV_DONTNEED)


def in_repo(path): return bool(subprocess.run(['git', '-C', os.path.dirname(os.path.abspath(path)), 'rev-parse', '--show-toplevel'], capture_output=True).stdout.strip())


def hasher(folder):
    """the study's hash, compiled once beside the databases; its name is its source and its compiler (std's hasher may change with the compiler)"""
    rustc = shutil.which('rustc') or os.path.expanduser('~/.cargo/bin/rustc'); src = os.path.join(HERE, 'element_hash.rs')
    name = '%s-%s' % (sha(src)[:12], subprocess.run([rustc, '--version'], capture_output=True, text=True, check=True).stdout.split()[1]); exe = os.path.join(folder, 'element_hash-' + name)
    if not os.path.exists(exe): subprocess.run([rustc, '-O', '--edition', '2021', '-o', exe, src], check=True)
    return exe, name


def plain(s):
    """an IFC string as text"""
    s = re.sub(r'\\X2\\([0-9A-F]+)\\X0\\', lambda m: bytes.fromhex(m[1]).decode('utf-16-be'), s); return re.sub(r'\\X\\([0-9A-F]{2})', lambda m: chr(int(m[1], 16)), s).replace("''", "'").replace('\\\\', '\\')


def read_text(ifc, wanted):
    """one pass over the IFC text: per product (entity number in `wanted`) its GlobalId, type name, storey, and the few properties the reader writes about its own reading"""
    S = rb"(?:'((?:[^']|'')*)'|\$)"; head = re.compile(rb"^#(\d+)=IFC\w+\('([^']*)',#\d+," + S + b"," + S + b"," + S)
    pv = re.compile(rb"^#(\d+)=IFCPROPERTYSINGLEVALUE\('(ElementId|BodySource|SavedMeshRefusal|Category)',\$,IFC\w+\('?((?:[^']|'')*?)'?\),\$\);"); ps = re.compile(rb"^#(\d+)=IFCPROPERTYSET\('[^']*',#\d+,'(RvtElementRecordGeometry|Other)',\$,\(([#0-9,]*)\)\)")
    ends = re.compile(rb",(#\d+),\(([#0-9,]*)\)\);|,\(([#0-9,]*)\),(#\d+)\);"); num = lambda b: [int(x[1:]) for x in b.split(b',') if x]
    E, val, sets, props, storeys, inside, parent, types, typed = {}, {}, {}, collections.defaultdict(dict), {}, {}, {}, {}, {}
    ty = re.compile(rb"^#(\d+)=(IFC\w+TYPE)\(.*?,(?:\([#0-9,]*\)|\$),\$,'(\d+)',")
    with open(ifc, 'rb') as f:
        for line in f:
            if b'=IFCPROPERTYSINGLEVALUE(' in line[:40]:
                m = pv.match(line)
                if m: val[int(m[1])] = (m[2].decode(), plain(m[3].decode()))
            elif b'=IFCPROPERTYSET(' in line[:32]:
                m = ps.match(line)
                if m: sets[int(m[1])] = dict(val[x] for x in num(m[3]) if x in val)
            elif b'=IFCREL' in line[:20]:
                m = ends.search(line)
                if not m: continue
                one, many = int((m[1] or m[4])[1:]), num(m[2] if m[1] else m[3])
                if b'=IFCRELDEFINESBYPROPERTIES(' in line[:45]:
                    for x in many: props[x].update(sets.get(one, {}))
                elif b'=IFCRELCONTAINEDIN' in line[:45]: inside.update(dict.fromkeys(many, one))
                elif b'=IFCRELDEFINESBYTYPE(' in line[:45]: typed.update(dict.fromkeys(many, one))
                elif b'=IFCRELAGGREGATES(' in line[:45] or b'=IFCRELNESTS(' in line[:45]: parent.update(dict.fromkeys(many, one))
            elif line[:1] == b'#':
                n = int(line[1:line.index(b'=')])
                if b'TYPE(' in line[:60]:
                    m = ty.match(line)
                    if m: types[n] = (m[2], m[3])
                if n in wanted or b'=IFCBUILDINGSTOREY(' in line[:40]:
                    m = head.match(line)
                    if n in wanted: E[n] = dict(guid=m[2].decode(), type=plain((m[5] or b'').decode()) or None)
                    else: storeys[n] = plain((m[3] or b'').decode())
    many_of = C(types.values())
    for n, e in E.items():
        e['repeated'] = int(many_of[types.get(typed.get(n))] > 1); e.update(props.get(n, {})); at, via = n, None
        for _ in range(64):                       # up: the structure that holds it (a room counts as one), else the assembly it is a part of, else the element a port sits on
            up = inside.get(at) or parent.get(at)
            if up is None or up in storeys: break
            via = via or ('its room' if at in inside else 'its assembly'); at = up
        s = storeys.get(up); e.update(storey=s, via=(via or 'itself') if s else None)
    return E


def write(path, model, name, ifc, X=None, wrong=None, rows_name=None, rows=None, fig=None, facts=None, diag=None, second=None, reader=None, right=None, causes=None, keep=None):
    """one output -> one SQLite file. X = the board's rows (None: an output nobody scored yet), wrong = {tag: (verdict, basis, fallback)}"""
    if in_repo(path): raise SystemExit('§FACTS_DB refused: the database would lie inside a git repository; it holds ids')
    t0 = time.time(); X = X or {}; wrong = wrong or {}; fig = fig or {}; facts = facts or {}; exe, tool = hasher(os.path.dirname(os.path.abspath(path)))
    H = [l.split('\t') for l in subprocess.run([exe, ifc], capture_output=True, text=True, check=True).stdout.splitlines()]; H.sort(key=lambda h: int(h[0]))
    E = read_text(ifc, {int(h[0]) for h in H}); D = json.load(open(diag)) if diag and os.path.exists(diag) else {}; P = (D.get('decoded', {}).get('element_provenance') or {}).get('elements') or {}
    mine = collections.defaultdict(list); out = []; ref = []; mea = []; sec = []
    for num, key, kind, draw, full in H:
        e = E[int(num)]; tag = key.split('~')[0]
        if not tag.isdigit() or tag == e['guid']: tag = e.get('ElementId')
        mine[tag or e['guid']].append((kind, draw, full, tag, e))
    def pointer(t):
        p = P.get(t) or {}; n = p.get('native') or {}; g = next((v for v in p.get('value_sources') or () if v.get('reader') == 'saved_graphics'), {})
        return [p.get('carrier'), p.get('stream'), p.get('record_offset'), p.get('offset'), p.get('class_name'), n.get('stream'), n.get('offset'), None, g.get('stream'), g.get('offset')]
    for base in list(mine) + [t for t in X if t not in mine]:
        L = mine.get(base) or [(None, None, None, base, {})]; q0 = X.get(base); at = next((i for i, l in enumerate(L) if q0 and l[0] and l[0] == (q0['ocls'] or '').upper()), 0)
        for i, (kind, draw, full, tag, e) in enumerate(L):
            key = base if i == 0 else '%s~%d' % (base, i + 1); q = q0 if i == at else None; f = facts.get(tag) or {}; w = wrong.get(base) if q else None
            why = q.get('refusal') if q else e.get('SavedMeshRefusal')
            out.append([key, tag, e.get('guid'), int(q is not None), q['ocls'] if q and q['ocls'] else kind, q['rcls'] if q else None, f.get('category') or e.get('Category'), (q or {}).get('otype') or e.get('type'), e.get('repeated'), (q or {}).get('rtype'),
                        e.get('storey'), e.get('via'), f.get('level'), e.get('BodySource') or (q or {}).get('src'), (q or {}).get('osrep'), None if q is None else int(right(q)), (q or {}).get('shape_h'),
                        None if q is None or q.get('class_same') is None else int(q['class_same']), w and w[2], why, w and w[0], w and w[1], draw, full] + pointer(tag))
            if why and causes: ref += [(key, c) for c in causes({'refusal': why})]
            if q and 'A' in q: mea.append([key] + [q.get(k) for _, k in ROW] + [(fig.get(base) or {}).get(k) for k in ('q_vol', 'q_area')])
            if second and base in second and i == at: s = second[base]; s = s if isinstance(s, dict) else dict(verdict=s); sec.append([key] + [s.get(k) for k in ('verdict', 'vol_verdict', 'ours_mm', 'rv_mm', 'why')])
    tmp = path + '.part'
    if os.path.exists(tmp): os.unlink(tmp)
    db = sqlite3.connect(tmp); db.executescript('PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF;' + SCHEMA)
    for t, R in (('element', out), ('refusal', ref), ('measure', mea), ('second', sec)):
        if R: db.executemany('INSERT INTO %s VALUES(%s)' % (t, ','.join('?' * len(R[0]))), R)
    ptr = 'from the diagnostics (partition, offset; no length is stated)' if P else 'NULL: these diagnostics hold no --element-provenance table'
    db.execute('INSERT INTO output VALUES(%s)' % ','.join('?' * 14), (model, name, rows_name, os.path.abspath(ifc), sha(ifc), os.path.getsize(ifc), sha(rows) if rows else None, sha(diag) if D else None, reader, tool, ptr, len(H), sum(o[3] for o in out), time.strftime('%Y-%m-%d %H:%M:%S')))
    db.commit(); db.close(); os.replace(tmp, path); n = len(out)
    own = (D.get('exported') or {}).get('storey_bound_elements')
    return dict(products=len(H), rows=n, judged=sum(o[3] for o in out), on_storey=sum(o[4] is not None and o[10] is not None and o[4] not in ('IFCDISTRIBUTIONPORT', 'IFCSPACE', 'IfcSpace') for o in out), reader_says=own, no_storey=sum(o[4] is not None and o[10] is None for o in out), pointers=sum(o[25] is not None for o in out), secs=time.time() - t0, mb=os.path.getsize(path) / 1e6)


def totals(paths):
    T = C()
    for p in paths:
        db = sqlite3.connect('file:%s?mode=ro' % p, uri=True); c = db.execute('SELECT * FROM totals'); T.update(dict(zip([d[0] for d in c.description], [x or 0 for x in c.fetchone()]))); db.close()
    return dict(T)


def changed(old, new, say, names=40):
    """what differs between two outputs, by the hashes alone. -> dict of sets, or None when refused"""
    db = sqlite3.connect('file:%s?mode=ro' % old, uri=True); db.execute('ATTACH ? AS n', ('file:%s?mode=ro' % new,)); gone = 0
    get = lambda q: db.execute(q).fetchall(); cols = 'model, name, ifc_path, ifc_sha256, hash_tool'; a, b = get('SELECT %s FROM main.output' % cols)[0], get('SELECT %s FROM n.output' % cols)[0]
    for x in (a, b):
        if not os.path.exists(x[2]): gone += 1; say('§CHANGED %s its IFC is no longer there: the database can not be checked against it' % x[1])
        elif sha(x[2]) != x[3]: say('§CHANGED %s -> REFUSED: its IFC is not the one the database was made from (SHA-256 differs)' % x[1]); db.close(); return None
    if a[4] != b[4]: say('§CHANGED -> REFUSED: the two databases were hashed by different tools (%s, %s): make one again' % (a[4], b[4])); db.close(); return None
    if a[0] != b[0]: say('§CHANGED -> REFUSED: two different models'); db.close(); return None
    J = "SELECT o.key, coalesce(e.our_class, '?'), coalesce(e.type_repeated, 0) FROM main.element o JOIN n.element e ON e.key=o.key WHERE o.full_hash IS NOT NULL AND e.full_hash IS NOT NULL AND "
    one = "SELECT x.key, coalesce(x.our_class, '?'), 0 FROM %s.element x WHERE x.full_hash IS NOT NULL AND NOT EXISTS(SELECT 1 FROM %s.element y WHERE y.key=x.key AND y.full_hash IS NOT NULL)"
    R = collections.OrderedDict([('drawing changed', get(J + 'o.draw_hash<>e.draw_hash')), ('other values only', get(J + 'o.draw_hash=e.draw_hash AND o.full_hash<>e.full_hash')), ('appeared', get(one % ('n', 'main'))), ('gone', get(one % ('main', 'n')))])
    both = get('SELECT count(*) FROM main.element o JOIN n.element e ON e.key=o.key WHERE o.full_hash IS NOT NULL AND e.full_hash IS NOT NULL')[0][0]; db.close()
    for k, L in R.items():
        if L: say('§CHANGED %s | %s n=%d | %s | %s%s' % (b[0], k, len(L), ' '.join('%s=%d' % (c[3:].title() if c.startswith('IFC') else c, n) for c, n in C(x[1] for x in L).most_common(8)), ' '.join(x[0] for x in L[:names]), ' … %d more' % (len(L) - names) if len(L) > names else ''))
    n = sum(map(len, R.values())); v = 'INCONCLUSIVE no element in both' if not both else 'NO-OP nothing differs' if not n else 'CHANGED'
    say('§CHANGED_SUM %s %s -> %s | in both=%d %s | %s%s' % (b[0], a[1], b[1], both, ' '.join('%s=%d' % (k.replace(' ', '_'), len(L)) for k, L in R.items()), v, ' (an IFC is gone: unchecked)' if gone else ''))
    k = sum(x[2] for x in R['other values only'])
    if k: say(NOTE % (k, len(R['other values only'])))
    return {k: {x[0] for x in L} for k, L in R.items()}


NOTE = ('§CHANGED_NOTE %d of the %d with other values only are of a type written more than once under one Tag. The reader gives such a type a GlobalId that carries its PLACE in the list of types: '
        'any type added or taken away before it changes that GlobalId, and with it the FULL hash. For these the drawing hash alone says "unchanged"; for all others the full hash does.')


def selftest(a, kept, now, say=print):
    """W-RVT-FACTS-DB. a.db = the folder of the set's databases; a.db_pair = two cuts whose board rows differ; a.db_same = two reads by one binary; every one missing = INCONCLUSIVE"""
    ok = []; tmp = tempfile.mkdtemp(prefix='facts_db_'); quiet = lambda s: heard.append(s); heard = []
    def check(n, g, s): ok.append(g); say('§DB_RED %s | %s -> %s' % (n, s, 'INCONCLUSIVE' if g is None else 'PASS' if g else 'FAIL'))
    ro = lambda p, q: sqlite3.connect('file:%s?mode=ro' % p, uri=True).execute(q).fetchall()
    try:
        P = [a.db.format(M=m) for m in now['models']] if a.db else []; T = totals(P) if P and all(map(os.path.exists, P)) else None
        if not T: check('DB1 totals by SQL', None, 'no database of the set')
        else:
            bad = {k: (T[k], v, now['res'][k]) for k, v in kept.items() if not T[k] == v == now['res'][k]}; check('DB1 totals by SQL', len(kept) == 10 and not bad, '%d figures equal to the kept ones and to the tables: %s%s' % (len(kept) - len(bad), {k: T[k] for k in kept}, ' DIFFER (sql, kept, tables) %s' % bad if bad else ''))
            c = os.path.join(tmp, 'x.db'); shutil.copy(P[0], c); d = sqlite3.connect(c); d.execute("UPDATE element SET is_right=1 WHERE key=(SELECT key FROM element WHERE is_right=0 LIMIT 1)"); d.commit(); d.close()
            check('one wrong element called right in a copy', totals([c] + P[1:])['not_right'] == T['not_right'] - 1, 'not right %d -> %d' % (T['not_right'], totals([c] + P[1:])['not_right']))
        if not a.db_pair: check('DB2 two cuts', None, 'no pair given (--db-pair)')
        else:
            o, n = a.db_pair; r = changed(o, n, say); q = 'SELECT e.key, e.shape, e.class_same, e.body_source, m.a, m.b, m.cr, m.co, m.tri_ours FROM element e LEFT JOIN measure m ON m.key=e.key WHERE e.judged=1'
            x, y = ({k[0]: k[1:] for k in ro(p, q)} for p in (o, n)); board = {k for k in set(x) | set(y) if x.get(k) != y.get(k)}
            check('DB2 two cuts', bool(board) and r is not None and r['drawing changed'] == board and not r['appeared'] and not r['gone'] and not r['other values only'] & board, 'drawing changed=%d, the elements whose board row differs=%d, the same ones=%s, other values only, appeared or gone=%d' % (len(r['drawing changed']), len(board), r['drawing changed'] == board, sum(len(v) for k, v in r.items() if k != 'drawing changed')))
            f = [ro(p, 'SELECT ifc_path FROM output')[0][0] for p in (o, n)]; dig = lambda l: hashlib.blake2b(l, digest_size=8).digest(); seen = set(map(dig, open(f[0], 'rb'))); L = [dig(l) not in seen for l in open(f[1], 'rb')]
            check('the raw text compare can not say it', sum(L) != len(board), '%d of %d lines differ' % (sum(L), len(L)))
            c = os.path.join(tmp, 'y.db'); shutil.copy(n, c); k = next(k for k, in ro(n, 'SELECT key FROM element WHERE judged=1 AND full_hash IS NOT NULL ORDER BY key') if k not in board); d = sqlite3.connect(c); d.execute("UPDATE element SET draw_hash='0' WHERE key=?", (k,)); d.commit(); d.close(); r = changed(o, c, quiet)
            check('one element altered in a copy', r['drawing changed'] == board | {k}, 'named: %d, one more than the %d' % (len(r['drawing changed']), len(board)))
            r = changed(n, n, quiet); check('a database against itself', not any(r.values()) and 'NO-OP' in heard[-1], heard[-1].split('| ')[-1])
            d = sqlite3.connect(c); d.execute("UPDATE output SET hash_tool='another'"); d.commit(); d.close(); check('hashed by another tool', changed(o, c, quiet) is None and 'REFUSED' in heard[-1], 'refused')
            d = sqlite3.connect(c); i = os.path.join(tmp, 'z.ifc'); b = bytearray(open(f[1], 'rb').read(1 << 20)); open(i, 'wb').write(b); d.execute('UPDATE output SET hash_tool=(SELECT ?), ifc_path=?, ifc_sha256=?', (ro(n, 'SELECT hash_tool FROM output')[0][0], i, sha(i))); d.commit(); d.close()
            whole = changed(o, c, quiet) is not None; b[-9] ^= 1; open(i, 'wb').write(b); check('its IFC touched, one byte', whole and changed(o, c, quiet) is None and 'SHA-256' in heard[-1], 'accepted before, refused after')
        if not a.db_same: check('DB3 two reads by one binary', None, 'no such pair given (--db-same): it needs one model read twice by one binary')
        else: r = changed(*a.db_same, say); n = ro(a.db_same[1], 'SELECT count(*) FROM element WHERE full_hash IS NOT NULL')[0][0]; check('DB3 two reads by one binary', r is not None and n > 0 and not any(r.values()), '%s of %d elements differ' % (sum(map(len, r.values())) if r else '?', n))
    finally: shutil.rmtree(tmp)
    v = 'FAIL' if False in ok else 'INCONCLUSIVE' if None in ok else 'PASS'; say('§W_RVT_FACTS_DB verdict=%s checks=%d failed=%d inconclusive=%d' % (v, len(ok), ok.count(False), ok.count(None))); return {'PASS': 0, 'FAIL': 1, 'INCONCLUSIVE': 2}[v]
