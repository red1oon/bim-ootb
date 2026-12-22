# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — probe of W-RVT-BLOCKS (viewer/tests/witness_rvt_blocks.js; spec prompts/RVT_LANE.md §RVT-BLOCKS-1). Counts only.
# (plain python3, not -I: ifcopenshell lives in the user site, like the lane's other numpy probes)
# usage: python3 witness_rvt_blocks_probe.py table IFC OUT.json [IDS.json]
#          one row per product that carries a Revit ElementId (Tag, else the trailing :id of its Name): IFC class, the reader's
#          BodySource and SavedMeshRefusal properties, the SORTED local extents (m) of its body and its triangle count.
#          With IDS.json (a list of ElementIds) only those products are meshed (used on Revit's own 330 MB IFC).
#        python3 witness_rvt_blocks_probe.py judge BASE.json NEW.json REVIT.json
#          newly drawn = BodySource saved_graphics_mesh in NEW but not in BASE; judged against Revit by ElementId: "within" = all three
#          sorted local extents differ by <= 0.05 m (the door_dims.py rule of W-RVT-FLIP-DOORS), or, where the two IFCs put the body in
#          frames turned about its own axis, all three extents of its least-area box (minbox) do. Also the no-regression check: every element
#          drawn from its saved mesh in BASE keeps the same triangle count and extents (1 mm) in NEW.
import sys, re, json, collections, os
WORLD = os.environ.get('BLOCKS_WORLD') == '1'   # mesh in world coordinates (the school's .nwc oracle holds world boxes)

def eid(e):
    t = getattr(e, 'Tag', None)
    if t and str(t).isdigit(): return str(t)
    m = re.search(r':(\d{3,9})$', getattr(e, 'Name', None) or ''); return m.group(1) if m else None

def props(e):
    out = {}
    for rel in getattr(e, 'IsDefinedBy', None) or []:
        if not rel.is_a('IfcRelDefinesByProperties'): continue
        ps = rel.RelatingPropertyDefinition
        for p in (getattr(ps, 'HasProperties', None) or []):
            if p.Name in ('BodySource', 'SavedMeshRefusal') and p.is_a('IfcPropertySingleValue') and p.NominalValue is not None:
                out[p.Name] = p.NominalValue.wrappedValue
    return out

def minbox(v):
    # frame-independent size: the extents of the least-area box whose thin axis is the vertices' thinnest principal axis,
    # turned in that plane by 1 degree steps then 0.05 degree around the best (the two IFCs may place one family in frames
    # turned against each other about its own axis: a door's local frame matched, a square panel's did not)
    import numpy as np
    c = v - v.mean(0); w, U = np.linalg.eigh(c.T @ c); n, a = U[:, 0], U[:, 2]; b = np.cross(n, a); pn = float(np.ptp(c @ n))
    def ext(th):
        x = np.cos(th) * a + np.sin(th) * b; y = np.cross(n, x); return sorted([float(np.ptp(c @ x)), float(np.ptp(c @ y)), pn])
    area = lambda t: (lambda e: e[1] * e[2])(ext(t))
    t0 = min(np.radians(np.arange(0, 90, 1.0)), key=area)
    best = ext(min(t0 + np.radians(np.arange(-1, 1.0001, 0.05)), key=area))
    return [round(x, 4) for x in best]

def table(path, out, ids=None):
    import ifcopenshell, ifcopenshell.geom as g, numpy as np, multiprocessing
    f = ifcopenshell.open(path); rows = {}; ents = []
    want = set(json.load(open(ids))) if ids else None
    for e in f.by_type('IfcProduct'):
        if e.is_a('IfcOpeningElement') or e.is_a('IfcSpatialStructureElement') or not e.Representation: continue
        k = eid(e)
        if not k or (want is not None and k not in want): continue
        r = {'cls': e.is_a()}; r.update(props(e)); rows.setdefault(k, r); ents.append(e)
    st = g.settings(); st.set('use-world-coords', WORLD)
    it = g.iterator(st, f, min(8, multiprocessing.cpu_count()), include=ents) if ents else None
    def take(s):
        k = eid(f.by_id(s.id)); v = np.array(s.geometry.verts).reshape(-1, 3)
        if k not in rows or not len(v): return
        d = np.sort(v.max(0) - v.min(0)); r = rows[k]
        if 'dims' in r and np.prod(d + 1e-3) <= np.prod(np.array(r['dims']) + 1e-3): return   # one ElementId, several products: the larger body
        r['dims'] = [round(float(x), 4) for x in d]; r['tris'] = len(s.geometry.faces) // 3
        if WORLD: r['wext'] = [round(float(x), 4) for x in (v.max(0) - v.min(0))]   # world AABB extents, unsorted (the .nwc oracle's frame)
        r['minbox'] = minbox(v)
        F = np.array(s.geometry.faces).reshape(-1, 3)
        r['area'] = round(float(np.linalg.norm(np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]]), axis=1).sum() / 2), 4) if len(F) else 0.0
    if it and it.initialize():
        while True:
            take(it.get())
            if not it.next(): break
    json.dump(rows, open(out, 'w'))
    print('§BLOCKS_TABLE rows=%d meshed=%d saved_mesh=%d refused=%d' % (len(rows), sum(1 for r in rows.values() if 'dims' in r),
          sum(1 for r in rows.values() if r.get('BodySource') == 'saved_graphics_mesh'), sum(1 for r in rows.values() if 'SavedMeshRefusal' in r)))

def judge(base, new, rev):
    import numpy as np
    B, N, R = (json.load(open(p)) for p in (base, new, rev))
    SG = 'saved_graphics_mesh'
    fresh = [k for k, r in N.items() if r.get('BodySource') == SG and (B.get(k) or {}).get('BodySource') != SG]
    lost = [k for k, r in B.items() if r.get('BodySource') == SG and (N.get(k) or {}).get('BodySource') != SG]
    judged = []; byc = collections.Counter(); okc = collections.Counter()
    for k in fresh:
        a, b = N[k].get('dims'), (R.get(k) or {}).get('dims')
        if not a or not b: continue
        d = float(np.abs(np.array(a) - np.array(b)).max())
        if d > 0.05 and N[k].get('minbox') and R[k].get('minbox'):   # the same body in frames turned about its own axis
            d = min(d, float(np.abs(np.array(N[k]['minbox']) - np.array(R[k]['minbox'])).max()))
        judged.append((k, d, N[k]['cls'], N[k].get('tris', 0), R[k].get('tris', 0)))
        byc[N[k]['cls']] += 1; okc[N[k]['cls']] += int(d <= 0.05)
    w = np.array([j[1] for j in judged]) if judged else np.array([float('nan')])
    ok = sum(1 for j in judged if j[1] <= 0.05)
    print('§BLOCKS_NEW newly_drawn=%d judged=%d within_0.05m=%d median_diff_m=%.3f p90=%.3f max=%.3f lost=%d' % (
        len(fresh), len(judged), ok, np.median(w), np.percentile(w, 90) if judged else float('nan'), w.max(), len(lost)))
    print('§BLOCKS_NEW_BY_CLASS ' + ' '.join('%s=%d/%d' % (c, okc[c], n) for c, n in sorted(byc.items())))
    for k, d, c, ta, tb in sorted(judged, key=lambda j: -j[1]):
        if d > 0.05: print('§BLOCKS_NEW_MISS id=%s cls=%s diff_m=%.3f tris=%d revit_tris=%d ours=%s revit=%s refusal_before=%s' % (
            k, c, d, ta, tb, N[k]['dims'], R[k]['dims'], (B.get(k) or {}).get('SavedMeshRefusal', '-')[:90]))
    kept = changed = 0
    for k, r in B.items():
        if r.get('BodySource') != SG: continue
        n = N.get(k) or {}
        if n.get('BodySource') == SG and n.get('tris') == r.get('tris') and r.get('dims') and n.get('dims') and \
           float(np.abs(np.array(n['dims']) - np.array(r['dims'])).max()) <= 0.001: kept += 1
        else: changed += 1
    print('§BLOCKS_KEPT drawn_before=%d kept_same_body=%d changed_or_lost=%d' % (kept + changed, kept, changed))
    # §RVT-PIN-10A3C6AE: a newer reader exports categories the base did not, so "the same count of elements" is no longer the claim: by ElementId,
    # none the base wrote may be missing (lost); what only the new one has is counted (added). RED: one id taken out of NEW must read lost=1.
    lost = sum(1 for k in B if k not in N); ctl = set(N) - set(sorted(set(N) & set(B))[:1])
    print('§BLOCKS_ELEMENTS base=%d new=%d lost=%d added=%d red_one_id_removed_lost=%d' % (len(B), len(N), lost, sum(1 for k in N if k not in B), sum(1 for k in B if k not in ctl) - lost))
    rf = collections.Counter(re.sub(r'\d{2,}', '#', r['SavedMeshRefusal'])[:110] for r in N.values() if 'SavedMeshRefusal' in r)
    print('§BLOCKS_REFUSALS_LEFT n=%d %s' % (sum(rf.values()), json.dumps(rf.most_common(8))))

def nwcbox(scene, out):
    # per Revit ElementId, the world AABB (m) of the .nwc element's meshes (Autodesk's own tessellation), read from NwcIO's scene
    # dump (Elements / PropertySets / Geometries / Instances); the element is the nearest ancestor with an IfcGuid. Counts only.
    S = json.load(open(scene))
    E = {e['Id']: e for e in S['Elements']}; PS = {p['Id']: p for p in S['PropertySets']}; G = {x['Id']: x for x in S['Geometries']}
    own = {}
    def owner(i):
        if i in own: return own[i]
        e = E.get(i); o = None; seen = [i]
        while e:
            if e.get('IfcGuid'): o = e['Id']; break
            if e.get('ParentId') is None: break
            seen.append(e['ParentId']); e = E.get(e['ParentId'])
        for x in seen: own[x] = o
        return o
    box, tri = {}, {}
    for ins in S['Instances']:
        o = owner(ins['ElementId']); gm = G.get(ins['GeometryId']); T = ins['Transform']
        if o is None or not gm or not gm.get('Vertices') or not gm.get('Indices') or gm.get('Topology'): continue
        v = gm['Vertices']; b = box.setdefault(o, [1e18] * 3 + [-1e18] * 3)
        for k in range(0, len(v), 3):
            x, y, z = v[k], v[k + 1], v[k + 2]
            w = (T[0]*x + T[3]*y + T[6]*z + T[9], T[1]*x + T[4]*y + T[7]*z + T[10], T[2]*x + T[5]*y + T[8]*z + T[11])
            for a in range(3): b[a] = min(b[a], w[a]); b[a + 3] = max(b[a + 3], w[a])
        tri[o] = tri.get(o, 0) + len(gm['Indices']) // 3
    res = {}
    for o, b in box.items():
        eid_ = None
        for pid in E[o].get('PropertySetIds', []):
            p = PS.get(pid)
            if p and p['Name'] == 'Element':
                for q in p['Properties']:
                    if q['Name'] == 'Id': eid_ = q['Value'].get('Text') if isinstance(q['Value'], dict) else q['Value']
        if eid_: res[str(eid_)] = {'box': b, 'tris': tri[o]}
    json.dump(res, open(out, 'w')); print('§BLOCKS_NWC_BOXES elements_with_mesh_and_id=%d' % len(res))

def judge_nwc(base, new, nwc):
    # the school: newly drawn elements vs the Autodesk-written .nwc's world box by ElementId; "within" = all three world extents <= 0.05 m.
    # The .nwc came from an EARLIER save of the file: only ElementIds in both are judged, and the count is said.
    import numpy as np
    B, N, O = (json.load(open(p)) for p in (base, new, nwc)); SG = 'saved_graphics_mesh'
    ext = lambda b: np.array([b[3] - b[0], b[4] - b[1], b[5] - b[2]])
    fresh = [k for k, r in N.items() if r.get('BodySource') == SG and (B.get(k) or {}).get('BodySource') != SG]
    judged = [(k, float(np.abs(np.array(N[k]['wext']) - ext(O[k]['box'])).max())) for k in fresh if 'wext' in N[k] and k in O]
    w = np.array([d for _, d in judged]) if judged else np.array([float('nan')]); ok = sum(1 for _, d in judged if d <= 0.05)
    cal = [float(np.abs(np.array(r['wext']) - ext(O[k]['box'])).max()) <= 0.05 for k, r in B.items() if r.get('BodySource') == SG and 'wext' in r and k in O and r['cls'] in ('IfcFurniture', 'IfcSanitaryTerminal', 'IfcBuildingElementProxy')]
    print('§BLOCKS_NWC_CALIBRATION drawn_before_families judged=%d within_0.05m=%d (the oracle and the frame agree where the reader already drew)' % (len(cal), sum(cal)))
    print('§BLOCKS_NWC_NEW newly_drawn=%d judged=%d within_0.05m=%d median_diff_m=%.3f max=%.3f not_in_nwc=%d' % (len(fresh), len(judged), ok, np.median(w), w.max(), len(fresh) - len(judged)))
    for k, d in sorted(judged, key=lambda j: -j[1])[:12]:
        if d > 0.05: print('§BLOCKS_NWC_MISS id=%s cls=%s diff_m=%.3f ours=%s nwc=%s tris=%s nwc_tris=%s' % (k, N[k]['cls'], d, N[k]['wext'], [round(x, 4) for x in ext(O[k]['box'])], N[k].get('tris'), O[k].get('tris')))

if __name__ == '__main__':
    if sys.argv[1] == 'nwcbox': nwcbox(sys.argv[2], sys.argv[3])
    elif sys.argv[1] == 'judge_nwc': judge_nwc(*sys.argv[2:5])
    elif sys.argv[1] == 'table': table(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else None)
    elif sys.argv[1] == 'judge': judge(*sys.argv[2:5])
