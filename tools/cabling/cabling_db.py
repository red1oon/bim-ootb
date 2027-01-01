# Makes ONE building file for the cabling walker of the Modeller: the trays, the panels at the cables' ends, the trays' ends and stated joints, the cable list.
# usage: python3 cabling_db.py --trays <extracted.db> --ifc <the same model.ifc> --panels <extracted.db> --runs <runs.json> --out <new.db> [--neutral]
#   runs.json: [{"id", "f": from, "t": to, "length": metres of ONE cable or null, "A": guid or null, "B": guid or null}]   A / B = the panel's element in --panels
#     and, where the list states them (§B6.1b): "cables": how many cables the run is, "od_mm", "spec", "steps": [{"step", "seq", "qty", "unit", "done", "start", "finish"}]
#   --neutral: no name of the project leaves: elements become Tray / Tray fitting / Panel n, runs are numbered.
#   --building: the name every element carries (elements_meta.building, which the Viewer's Find reads and the Project Order is named by); default: Data Centre
# Spec: bim-compiler prompts/datacentre_cabling.md §B5.1. The sources are opened read only; --out must not exist. READ the § lines after every run.
# Coordinates: every *_db has its own origin (table site_normalization, world = file + offset). All that is written here is in the frame of --trays.
import argparse, collections, json, os, shutil, sqlite3, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ends_from_ifc
ap = argparse.ArgumentParser()
for a in ('trays', 'ifc', 'panels', 'runs', 'out'): ap.add_argument('--' + a, required=True)
ap.add_argument('--neutral', action='store_true'); ap.add_argument('--building', default='Data Centre'); a = ap.parse_args()
if os.path.exists(a.out): sys.exit('§CABLING_DB verdict=REFUSED %s exists already' % a.out)
offset = lambda db: [db.execute("SELECT value FROM site_normalization WHERE key='offset_%s'" % k).fetchone()[0] for k in 'xyz']
shutil.copyfile(a.trays, a.out); db = sqlite3.connect(a.out); pan = sqlite3.connect('file:%s?mode=ro' % a.panels, uri=True)
T, P = [list(map(float, offset(d))) for d in (db, pan)]; shift = [P[k] - T[k] for k in range(3)]      # panels' file -> trays' file
model, guids, share = ends_from_ifc.read(a.ifc, rounded=False)
if share < .99: sys.exit('§CABLING_DB verdict=REFUSED the ends of this model do not state which way they point (%.0f %%)' % (100 * share))
have = {g for g, in db.execute('SELECT guid FROM elements_meta')}; lost = sum(g not in have for g in guids)
for c in ('dir_x', 'dir_y', 'dir_z'):
    if c not in [r[1] for r in db.execute('PRAGMA table_info(port_elements)')]: db.execute('ALTER TABLE port_elements ADD COLUMN %s REAL' % c)
db.execute('CREATE TABLE port_boxes (element_guid TEXT PRIMARY KEY, cx REAL, cy REAL, cz REAL, ux REAL, uy REAL, uz REAL, vx REAL, vy REAL, vz REAL, wx REAL, wy REAL, wz REAL, hu REAL, hv REAL, hw REAL)')
db.execute('CREATE TABLE cable_runs (run_id TEXT PRIMARY KEY, label_from TEXT, label_to TEXT, from_guid TEXT, to_guid TEXT, length_m REAL, cables INTEGER, od_mm REAL, spec TEXT)')
db.execute('CREATE TABLE cable_steps (run_id TEXT, step TEXT, seq INTEGER, qty REAL, unit TEXT, done_qty REAL, start TEXT, finish TEXT, PRIMARY KEY (run_id, step))')
here = lambda p: [p[k] - T[k] for k in range(3)]
db.executemany('INSERT INTO port_elements (port_guid, element_guid, local_x, local_y, local_z, dir_x, dir_y, dir_z) VALUES (?,?,?,?,?,?,?,?)', [('p%d' % e['id'], guids[e['part']], *here(e['p']), *e['o']) for e in model['ends']])
db.executemany('INSERT INTO port_connections VALUES (?,?)', [('p%d' % x, 'p%d' % y) for x, y in model['joints']])
db.executemany('INSERT INTO port_boxes VALUES (%s)' % ','.join('?' * 16), [(guids[s['part']], *here(s['c']), *s['ax'][0], *s['ax'][1], *s['ax'][2], *s['h']) for s in model['sides']])
runs = json.load(open(a.runs)); want = list(dict.fromkeys(g for r in runs for g in (r['A'], r['B']) if g)); nid = db.execute('SELECT MAX(id) FROM elements_meta').fetchone()[0]; label = {}
cols = lambda d, t: [r[1] for r in d.execute('PRAGMA table_info(%s)' % t)]
def bring(table, key, value, change):
    both = [c for c in cols(pan, table) if c in cols(db, table)]; r = pan.execute('SELECT %s FROM %s WHERE %s=?' % (','.join(both), table, key), (value,)).fetchone()
    if r is None: return None
    o = dict(zip(both, r)); change(o); db.execute('INSERT OR IGNORE INTO %s (%s) VALUES (%s)' % (table, ','.join(o), ','.join('?' * len(o))), list(o.values())); return o
for n, g in enumerate(want, 1):
    old = pan.execute('SELECT id FROM elements_meta WHERE guid=?', (g,)).fetchone()[0]; label[g] = 'Panel %d' % n
    bring('elements_meta', 'guid', g, lambda o: o.update(id=nid + n, **(dict(element_name=label[g], element_type='Panel') if a.neutral else {})))
    bring('element_transforms', 'guid', g, lambda o: o.update({'center_' + k: o['center_' + k] + shift[i] for i, k in enumerate('xyz')}))
    h = bring('element_instances', 'guid', g, lambda o: None)['geometry_hash']; bring('base_geometries', 'geometry_hash', h, lambda o: None)
    b = pan.execute('SELECT minX,maxX,minY,maxY,minZ,maxZ FROM elements_rtree WHERE id=?', (old,)).fetchone(); db.execute('INSERT INTO elements_rtree VALUES (?,?,?,?,?,?,?)', (nid + n, *[b[i] + shift[i // 2] for i in range(6)]))
if a.neutral:
    db.execute("UPDATE elements_meta SET element_name = CASE ifc_class WHEN 'IfcFlowFitting' THEN 'Tray fitting' ELSE 'Tray' END, element_type = NULL WHERE ifc_class LIKE 'IfcFlow%'")
    for t in ('spatial_structure', 'project_metadata', 'surface_styles', 'material_layers', 'datum_plane'):
        if cols(db, t): db.execute('DELETE FROM ' + t)
    db.execute("UPDATE site_normalization SET value='0'")
    db.execute('UPDATE elements_meta SET material_name = NULL')
    level = {}
    for st, z, g in db.execute('SELECT m.storey, t.center_z, m.guid FROM elements_meta m JOIN element_transforms t ON t.guid=m.guid'): level.setdefault(st, []).append(z)
    for n, st in enumerate(sorted(level, key=lambda k: sorted(level[k])[len(level[k]) // 2]), 1): db.execute('UPDATE elements_meta SET storey=? WHERE storey IS ?', ('Level %02d' % n, st))
for n, r in enumerate(runs, 1):
    rid = str(n) if a.neutral else str(r['id'])
    db.execute('INSERT INTO cable_runs VALUES (?,?,?,?,?,?,?,?,?)', (rid, *((label.get(r['A']), label.get(r['B'])) if a.neutral else (r['f'], r['t'])), r['A'], r['B'], r['length'], r.get('cables'), r.get('od_mm'), r.get('spec')))
    db.executemany('INSERT INTO cable_steps VALUES (?,?,?,?,?,?,?,?)', [(rid, x['step'], x['seq'], x['qty'], x['unit'], x['done'], x['start'], x['finish']) for x in r.get('steps', [])])
db.execute('CREATE TABLE cable_panels (element_guid TEXT PRIMARY KEY, minX REAL, minY REAL, minZ REAL, maxX REAL, maxY REAL, maxZ REAL)')
db.execute('INSERT INTO cable_panels SELECT m.guid, r.minX, r.minY, r.minZ, r.maxX, r.maxY, r.maxZ FROM elements_meta m JOIN elements_rtree r ON r.id=m.id WHERE m.guid IN (SELECT from_guid FROM cable_runs UNION SELECT to_guid FROM cable_runs)')      # a plain table: the browser's sqlite is not asked for an rtree
# the middle of each part's box against its placement origin (center_*): thousands of trays share one origin. The apps read this table (bim-ootb viewer/schedule_gate.js §ELEMENT_BOX)
db.execute('CREATE TABLE IF NOT EXISTS element_box_offset (guid TEXT PRIMARY KEY, ox REAL NOT NULL, oy REAL NOT NULL, oz REAL NOT NULL)')
db.execute('INSERT OR REPLACE INTO element_box_offset SELECT m.guid, (r.minX+r.maxX)/2-t.center_x, (r.minY+r.maxY)/2-t.center_y, (r.minZ+r.maxZ)/2-t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid=m.guid JOIN elements_rtree r ON r.id=m.id')
if 'building' not in cols(db, 'elements_meta'): db.execute('ALTER TABLE elements_meta ADD COLUMN building TEXT')
db.execute('UPDATE elements_meta SET building=?', (a.building,))
db.execute('ALTER TABLE base_geometries RENAME TO component_geometries')      # the name the apps' own extractor gives the same table: what is written into the file later (modeller/cable_elements.js) has one place
db.commit(); db.execute('VACUUM')
n = {t: db.execute('SELECT COUNT(*) FROM ' + t).fetchone()[0] for t in ('elements_meta', 'port_elements', 'port_connections', 'port_boxes', 'cable_runs', 'cable_steps', 'cable_panels')}
both = db.execute('SELECT COUNT(*) FROM cable_runs c WHERE EXISTS (SELECT 1 FROM elements_meta WHERE guid=c.from_guid) AND EXISTS (SELECT 1 FROM elements_meta WHERE guid=c.to_guid)').fetchone()[0]
print('§CABLING_DB out=%s panels=%d runs_with_both_ends=%d tray_parts_not_in_the_file=%d shift=%s rows=%s neutral=%s bytes=%d verdict=%s' % (os.path.basename(a.out), len(want), both, lost, [round(x, 3) for x in shift], n, a.neutral, os.path.getsize(a.out), 'PASS' if both and not lost else 'FAIL'))
