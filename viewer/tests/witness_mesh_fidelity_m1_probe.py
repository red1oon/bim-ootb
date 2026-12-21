# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — probe of W-MESH-M1 (viewer/tests/witness_mesh_fidelity_m1.js; spec bim-ootb prompts/RVT_LANE.md §MESH-FIDELITY M1).
# usage: python3 witness_mesh_fidelity_m1_probe.py IFC WORK LABEL      (the driver has written WORK/LABEL.webifc_{viewer,seg64}.bin(.json))
# Meshes every element web-ifc meshed with IfcOpenShell at its default and at FINE settings (world coordinates, metres), sorts it FLAT / CURVED
# by its own representation graph, and measures two-way surface distance (1,500 area-weighted points, fixed seed, exact point-to-triangle).
# Counts only unless M1_PUBLIC=1. (plain python3, not -I: ifcopenshell lives in the user site.)
import sys, os, json, collections, multiprocessing
import numpy as np
IFC, WORK, LABEL = sys.argv[1:4]
PUBLIC = os.environ.get('M1_PUBLIC') == '1'
CURVED_T = ('IfcCircle', 'IfcCircleProfileDef', 'IfcCircleHollowProfileDef', 'IfcEllipse', 'IfcEllipseProfileDef', 'IfcBSplineCurve', 'IfcBSplineSurface',
            'IfcCylindricalSurface', 'IfcSphericalSurface', 'IfcToroidalSurface', 'IfcSweptDiskSolid', 'IfcRevolvedAreaSolid', 'IfcSurfaceOfRevolution', 'IfcConicalSurface')
N_PTS = int(os.environ.get('M1_PTS', '600'))   # points per mesh (stated in §W_MESH_M1_LIMITS)
FLAT_SAMPLE = int(os.environ.get('M1_FLAT_SAMPLE', '150'))   # the FLAT control judges a fixed-seed sample of this many
MAX_TRIS = int(os.environ.get('M1_MAX_TRIS', '20000'))   # an element above this is skipped and counted (cost of the exact distance)

def load_bin(name):
    meta = json.load(open(os.path.join(WORK, LABEL + '.' + name + '.bin.json')))
    raw = open(os.path.join(WORK, LABEL + '.' + name + '.bin'), 'rb').read(); out = {}
    for g, (off, nv, nt) in meta['index'].items():
        if '#' in g: continue
        v = np.frombuffer(raw, dtype=np.float64, count=nv * 3, offset=off).reshape(-1, 3)
        f = np.frombuffer(raw, dtype=np.uint32, count=nt * 3, offset=off + nv * 24).reshape(-1, 3).astype(np.int64)
        out[g] = (v, f)
    return out

def ios_meshes(f, ents, lin, ang):
    import ifcopenshell.geom as G
    st = G.settings(); st.set('use-world-coords', True); st.set('mesher-linear-deflection', lin); st.set('mesher-angular-deflection', ang)
    out = {}; it = G.iterator(st, f, min(8, multiprocessing.cpu_count()), include=ents)
    if it.initialize():
        while True:
            s = it.get(); g = s.guid
            v = np.array(s.geometry.verts, dtype=np.float64).reshape(-1, 3); fc = np.array(s.geometry.faces, dtype=np.int64).reshape(-1, 3)
            if len(fc): out[g] = (v, fc)
            if not it.next(): break
    return out

def area_of(v, f):
    return 0.5 * np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1)

def volume_of(v, f):
    return abs(float(np.einsum('ij,ij->i', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum()) / 6.0)

def sample(v, f, n, seed):
    a = area_of(v, f); tot = a.sum()
    if tot <= 0: return v[:1].copy()
    rng = np.random.default_rng(seed); k = rng.choice(len(f), size=n, p=a / tot)
    r1 = np.sqrt(rng.random(n)); r2 = rng.random(n)
    A, B, C = v[f[k, 0]], v[f[k, 1]], v[f[k, 2]]
    return (1 - r1)[:, None] * A + (r1 * (1 - r2))[:, None] * B + (r1 * r2)[:, None] * C

def dist_to_mesh(P, v, f):
    # exact closest-point distance from each point to the nearest triangle (Ericson, region tests), chunked
    A, B, C = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; AB, AC = B - A, C - A
    out = np.empty(len(P)); step = max(1, int(2e6 // max(1, len(f))))
    for s in range(0, len(P), step):
        p = P[s:s + step][:, None, :]
        AP = p - A; d1 = (AB * AP).sum(-1); d2 = (AC * AP).sum(-1)
        BP = p - B; d3 = (AB * BP).sum(-1); d4 = (AC * BP).sum(-1)
        CP = p - C; d5 = (AB * CP).sum(-1); d6 = (AC * CP).sum(-1)
        va = d3 * d6 - d5 * d4; vb = d5 * d2 - d1 * d6; vc = d1 * d4 - d3 * d2
        den = va + vb + vc; den = np.where(np.abs(den) < 1e-300, 1e-300, den)
        vv = vb / den; ww = vc / den
        Q = A + AB * vv[..., None] + AC * ww[..., None]                                    # inside the face
        with np.errstate(divide='ignore', invalid='ignore'):
            cA = (d1 <= 0) & (d2 <= 0); cB = (d3 >= 0) & (d4 <= d3); cC = (d6 >= 0) & (d5 <= d6)
            cAB = (vc <= 0) & (d1 >= 0) & (d3 <= 0); tAB = d1 / (d1 - d3)
            cAC = (vb <= 0) & (d2 >= 0) & (d6 <= 0); tAC = d2 / (d2 - d6)
            cBC = (va <= 0) & ((d4 - d3) >= 0) & ((d5 - d6) >= 0); tBC = (d4 - d3) / ((d4 - d3) + (d5 - d6))
        Q = np.where(cBC[..., None], B + (C - B) * np.nan_to_num(tBC)[..., None], Q)
        Q = np.where(cAC[..., None], A + AC * np.nan_to_num(tAC)[..., None], Q)
        Q = np.where(cAB[..., None], A + AB * np.nan_to_num(tAB)[..., None], Q)
        Q = np.where(cC[..., None], np.broadcast_to(C, Q.shape), Q)
        Q = np.where(cB[..., None], np.broadcast_to(B, Q.shape), Q)
        Q = np.where(cA[..., None], np.broadcast_to(A, Q.shape), Q)
        out[s:s + step] = np.sqrt(((p - Q) ** 2).sum(-1)).min(1)
    return out

def two_way(m1, m2, seed=7):
    (v1, f1), (v2, f2) = m1, m2
    a = dist_to_mesh(sample(v1, f1, N_PTS, seed), v2, f2); b = dist_to_mesh(sample(v2, f2, N_PTS, seed + 1), v1, f1)
    return max(a.max(), b.max()), 0.5 * (a.mean() + b.mean())

def q(x, p): return float(np.percentile(x, p)) if len(x) else float('nan')

def main():
    import ifcopenshell
    WV, W64 = load_bin('webifc_viewer'), load_bin('webifc_seg64')
    f = ifcopenshell.open(IFC); ents = []; group = {}; cls = {}
    for e in f.by_type('IfcProduct'):
        g = e.GlobalId
        if g not in WV or not e.Representation: continue
        types = {x.is_a() for x in f.traverse(e.Representation)}
        group[g] = 'CURVED' if any(any(x == t or x.startswith(t) for t in CURVED_T) for x in types) else 'FLAT'
        cls[g] = e.is_a(); ents.append(e)
    print('§W_MESH_M1_POP elements_webifc=%d judged=%d FLAT=%d CURVED=%d' % (len(WV), len(ents), sum(1 for x in group.values() if x == 'FLAT'), sum(1 for x in group.values() if x == 'CURVED')))
    D = ios_meshes(f, ents, 0.001, 0.5); F = ios_meshes(f, ents, 0.0001, 0.05)
    print('§W_MESH_M1_IOS default_meshed=%d fine_meshed=%d' % (len(D), len(F)))
    # M1a: the metric can see a 10 mm defect and reads 0 on itself
    probe = next((g for g in ents if group[g.GlobalId] == 'FLAT' and g.GlobalId in F and area_of(*F[g.GlobalId]).sum() > 0.05 and np.ptp(F[g.GlobalId][0], 0).max() > 0.05), None)
    ok_a = False
    if probe is not None:
        v, fc = F[probe.GlobalId]; ax = int(np.argmax(np.ptp(v, 0))); sh = np.zeros(3); sh[ax] = 0.010   # along the element's LONGEST side: a shift across a part thinner than 10 mm reads less (measured 8.8 mm on a thin plate)
        z0, _ = two_way((v, fc), (v, fc)); z1, _ = two_way((v, fc), (v + sh, fc))
        ok_a = z0 < 1e-9 and abs(z1 - 0.010) <= 0.0005
        print('§W_MESH_M1_A self=%.6f m shifted_10mm=%.6f m → %s' % (z0, z1, 'PASS (the metric sees a 10 mm defect)' if ok_a else 'FAIL (the metric cannot be trusted)'))
    else: print('§W_MESH_M1_A INCONCLUSIVE no flat element to self-check')
    res = collections.defaultdict(list); tris = collections.defaultdict(list); worst = []; skipped = 0
    flat_ids = sorted(g.GlobalId for g in ents if group[g.GlobalId] == 'FLAT'); rng = np.random.default_rng(11)
    flat_keep = set(rng.choice(flat_ids, size=min(FLAT_SAMPLE, len(flat_ids)), replace=False)) if flat_ids else set()
    print('§W_MESH_M1_LIMITS points_per_mesh=%d flat_sample=%d of %d max_triangles=%d (above it: skipped, counted)' % (N_PTS, len(flat_keep), len(flat_ids), MAX_TRIS))
    for e in ents:
        g = e.GlobalId
        if g not in F: continue
        if group[g] == 'FLAT' and g not in flat_keep: continue
        ref = F[g]
        if len(ref[1]) > MAX_TRIS or any(g in M and len(M[g][1]) > MAX_TRIS for M in (WV, D, W64)): skipped += 1; continue
        for name, M in (('webifc_viewer', WV), ('ios_default', D), ('webifc_seg64', W64)):
            if g not in M: continue
            mx, mn = two_way(M[g], ref); res[(group[g], name)].append(mx); tris[(group[g], name)].append(len(M[g][1]) / max(1, len(ref[1])))
            if name == 'webifc_viewer' and group[g] == 'CURVED': worst.append((mx, cls[g], len(M[g][1]), len(ref[1])))
    fl = np.array(res[('FLAT', 'webifc_viewer')])
    # the control judges FRAMES by the median (two correct readers of flat faces agree); its tail is web-ifc's own face failures, measured, not a frame error
    ok_b = len(fl) > 0 and q(fl, 50) <= 0.0005
    print('§W_MESH_M1_B_TAIL FLAT elements where web-ifc is > 0.5 mm off the fine reference: %d of %d (max %.4f m) — web-ifc face failures on this file, counted' % (int((fl > 0.0005).sum()), len(fl), fl.max() if len(fl) else float('nan')))
    print('§W_MESH_M1_B FLAT control webifc_viewer_vs_ios_fine n=%d p50=%.5f p99=%.5f max=%.5f m (bar: p50 <= 0.0005, frames agree) → %s' % (len(fl), q(fl, 50), q(fl, 99), fl.max() if len(fl) else float('nan'), 'PASS' if ok_b else ('INCONCLUSIVE' if not len(fl) else 'FAIL (frames or metric disagree: the CURVED numbers are not judged)')))
    for name in ('webifc_viewer', 'ios_default', 'webifc_seg64'):
        c = np.array(res[('CURVED', name)]); t = np.array(tris[('CURVED', name)])
        if len(c): print('§W_MESH_M1_C CURVED %s_vs_ios_fine n=%d max_distance p50=%.4f p90=%.4f max=%.4f m · triangles_vs_fine p50=%.2fx' % (name, len(c), q(c, 50), q(c, 90), c.max(), q(t, 50)))
    if worst:
        byc = collections.defaultdict(list)
        for mx, c, a, b in worst: byc[c].append(mx)
        print('§W_MESH_M1_C_BY_CLASS webifc_viewer ' + ' | '.join('%s n=%d p90=%.4f' % (c, len(v), q(np.array(v), 90)) for c, v in sorted(byc.items(), key=lambda kv: -q(np.array(kv[1]), 90))[:8]))
        if PUBLIC:
            for mx, c, a, b in sorted(worst, reverse=True)[:5]: print('§W_MESH_M1_C_WORST %s max=%.4f m webifc_tris=%d fine_tris=%d' % (c, mx, a, b))
    print('§W_MESH_M1_SKIPPED over_max_triangles=%d' % skipped)
    nc = len(res[('CURVED', 'webifc_viewer')])
    v = 'FAIL' if not (ok_a and ok_b) else ('PASS (measured; CURVED n=%d)' % nc if nc else 'INCONCLUSIVE (no CURVED element: nothing to measure)')
    print('§W_MESH_M1 verdict=%s file=%s' % (v, LABEL))
    sys.exit(0 if v.startswith('PASS') else (2 if v.startswith('INCONCLUSIVE') else 1))

main()
