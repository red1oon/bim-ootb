#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-DEVICE-CATEGORIES. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-PIN-CAF4E529 (piece P-D). Read the § log after EVERY run; exit 0 is not evidence.
# Implementing RVT_LANE.md §RVT-PIN-CAF4E529 P-D — Witness: W-RVT-DEVICE-CATEGORIES
# ISSUE IT EXPOSES: two element categories (security devices, mechanical control devices) were never read, and electrical fixtures that only TOUCH
#   another one were dropped as "nested" in it. Patch rvt-rs-0011 reads the two and asks the file's own nesting link (rvt-rs's own work) before a
#   drop. Is every such device Revit exports now read, in Revit's class; do the really nested parts stay out, and are they reported; is nothing
#   lost? A wrong answer shows as a count short of Revit's, a device in another class, an element Revit does not have, or an element gone.
#   DC0 patch 0011 is in the repo's patch set; the patches, in order onto the pin, give the pinned tree; the tab's wasm was built from this set;
#       the reader's unit suite passed (its log, when given)
#   DC1 per model and category: Revit's own export holds the stated number of elements of the category (its property Other.Category); each is read
#       (Tag = ElementId), each in Revit's class, which is the stated one; no element comes that Revit's export lacks
#   DC2 nothing is lost: no product of the unpatched read is gone or in another class; and, with the parity board's rows, no element that was right
#       (on its own bar, in Revit's class) is not right now
#   DC3 a file with truly nested parts: the elements read are Revit's, none extra, none missing, and the stated number of nested parts is in the
#       diagnostics as left out
#   DC4 held-out: every product of the unpatched read is the same (class, name, type name, placement, body, entity numbers left out), and exactly
#       the stated number comes, all of the stated category
#   RED (each must read FAIL through the same judge, else nothing here is evidence):
#       DC1 the unpatched read; DC2 the two reads swapped; DC3 the unpatched read (it leaves the parts out but does not SAY so: it fails on the
#       report alone) and, when given, a read with the nested rule switched off (it fails on the elements); DC4 the unpatched read against itself, and one product altered
# NO-OP, VACUOUS and WRONG are all sayable: another number in Revit's export than stated (the wrong file), or nothing to compare = INCONCLUSIVE.
# What it does not say: whether a device's SHAPE is right (that is the parity board's), nor whether the Viewer draws it (witness_rvt_devices_drawn.js).
# Private inputs by ENV path, never committed; ids and names never reach the log (labels do); counts only.
# usage: DC_READ="label=/patched.ifc|/unpatched.ifc|/revit.ifc|Category|COUNT|IfcClass;…"
#        DC_BOARD=<dir of the board's rows>  DC_ROWS="label=MODEL|UNPATCHED_SUFFIX|PATCHED_SUFFIX;…"
#        DC_NESTED="label=/patched.ifc|/patched.diag.json|/unpatched.ifc|/unpatched.diag.json|/revit.ifc|COUNT|NESTED;…"  [DC_NESTED_RED="label=/rule_off.ifc|/rule_off.diag.json;…"]
#        DC_HELD="label=/patched.ifc|/unpatched.ifc|/revit.ifc|Category|ADDED;…"
#        [DC_UNIT_GREEN=/unit.log]  [DC_TREE=/patched reader source]  [DC_WORK=dir outside the repo]  python3 viewer/tests/witness_rvt_device_categories.py
# This witness starts no reader: every .rvt run is its own capped command, made before it.
import os, sys, re, json, hashlib, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from witness_rvt_level_slot import Log, specs, missing, whole, patch_set       # the § lines, the verdict and the patch-set claim: one implementation

E = os.environ; C = collections.Counter
NESTED = 'element_record_nested_component'


def elements(path, category=False, digest=False):
    """tag = {Tag: class}, gid = {GlobalId: (class, name, type name, placement, body)} (class only without digest), cat = {Tag: Revit's category}."""
    import ifcopenshell
    f = ifcopenshell.open(path); memo = {}; out = dict(tag={}, gid={}, cat={}, tag_of={})

    def d(v):                                   # a digest of what an entity points at, entity numbers and the owner history left out
        if isinstance(v, ifcopenshell.entity_instance):
            i = v.id()
            if i and i in memo: return memo[i]
            if v.is_a('IfcOwnerHistory'): return 'owner'
            h = hashlib.md5((v.is_a() + '|' + '|'.join(d(x) for x in v)).encode()).hexdigest()
            if i: memo[i] = h
            return h
        return '(' + ','.join(map(d, v)) + ')' if isinstance(v, (tuple, list)) else repr(v)
    for e in f.by_type('IfcElement'):
        if e.is_a('IfcOpeningElement'): continue
        t = e.Tag or ''; c = e.is_a()
        if digest:
            ty = [r.RelatingType.Name for r in getattr(e, 'IsTypedBy', ()) or ()]
            out['gid'][e.GlobalId] = (c, e.Name, str(ty), d(e.ObjectPlacement) if e.ObjectPlacement else '', d(e.Representation) if e.Representation else '')
        else: out['gid'][e.GlobalId] = (c,)
        out['tag_of'][e.GlobalId] = t
        if t.isdigit(): out['tag'].setdefault(t, c)
        if category and t.isdigit():
            for r in e.IsDefinedBy:
                p = getattr(r, 'RelatingPropertyDefinition', None)
                if p is not None and p.is_a('IfcPropertySet') and p.Name == 'Other':
                    for q in p.HasProperties:
                        if q.Name == 'Category' and q.is_a('IfcPropertySingleValue') and q.NominalValue: out['cat'][t] = q.NominalValue.wrappedValue
    return out


def judge_read(o, base, r, cat, n, cls):
    T = [t for t, c in r['cat'].items() if c == cat]; here = [t for t in T if t in o['tag']]
    same = sum(o['tag'][t] == r['tag'][t] == cls for t in here); inv = sum(t not in base['tag'] and t not in r['tag'] for t in o['tag'])
    text = 'category="%s" Revit=%d stated=%d read=%d of them %s as Revit writes them=%d ; elements that come and Revit lacks=%d' % (cat, len(T), n, len(here), cls, same, inv)
    return text, 'INCONCLUSIVE' if len(T) != n or not n else 'PASS' if len(here) == n and same == n and not inv else 'FAIL'


def judge_lost(old, new):
    gone = sum(g not in new['gid'] for g in old['gid']); other = sum(g in new['gid'] and new['gid'][g][0] != v[0] for g, v in old['gid'].items())
    return 'products before=%d now=%d gone=%d in_another_class=%d' % (len(old['gid']), len(new['gid']), gone, other), 'INCONCLUSIVE' if not old['gid'] else 'FAIL' if gone or other else 'PASS'


def judge_rows(A, B):
    right = lambda q: q.get('shape_h') in ('real_within', 'none/none') and bool(q.get('class_same')); a = {t for t, q in A.items() if right(q)}; b = {t for t, q in B.items() if right(q)}
    return 'board rows before=%d now=%d ; right before=%d now=%d won=%d lost=%d' % (len(A), len(B), len(a), len(b), len(b - a), len(a - b)), 'INCONCLUSIVE' if not a else 'FAIL' if a - b else 'PASS'


def nested(diag): return [x for x in json.load(open(diag)).get('skipped') or [] if x.get('reason') == NESTED]


def judge_nested(o, diag, r, n, k):
    a, b = set(o['tag']), set(r['tag']); x = nested(diag); told = sum(q['count'] for q in x); by = C()
    for q in x: by.update(q.get('classes') or {})
    text = 'elements ours=%d Revit=%d stated=%d both=%d extra=%d missing=%d ; nested parts left out and reported=%d stated=%d %s' % (len(a), len(b), n, len(a & b), len(a - b), len(b - a), told, k, dict(by) or '')
    return text, 'INCONCLUSIVE' if len(b) != n or not n else 'PASS' if a == b and told == k else 'FAIL'


def judge_held(old, new, r, cat, k):
    both = set(old['gid']) & set(new['gid']); names = ('class', 'name', 'type', 'placement', 'body')
    ch = C(w for g in both for w, x, y in zip(names, old['gid'][g], new['gid'][g]) if x != y); nch = sum(old['gid'][g] != new['gid'][g] for g in both)
    came = [new['tag_of'][g] for g in set(new['gid']) - both]; incat = sum(r['cat'].get(t) == cat for t in came); gone = len(old['gid']) - len(both)
    text = 'products before=%d now=%d the_same=%d changed=%d %s gone=%d ; come=%d stated=%d of them "%s" in Revit\'s export=%d' % (len(old['gid']), len(new['gid']), len(both) - nch, nch, dict(ch) or '', gone, len(came), k, cat, incat)
    return text, 'INCONCLUSIVE' if not both or not r['cat'] else 'PASS' if not nch and not gone and len(came) == k == incat else 'FAIL'


def main():
    L = Log('DEVICE_CATEGORIES', 'DC', E.get('DC_WORK') or os.path.expanduser('~/.cache/rvt_bridge/runs/device_categories_witness'))
    patch_set(L, 'DC0', '0011', E.get('DC_TREE'))
    u = E.get('DC_UNIT_GREEN')
    if u and os.path.exists(u):
        m = re.search(r'test result: (\w+)\. (\d+) passed; (\d+) failed', open(u, errors='replace').read())
        L.claim('DC0', 'unit_suite', '"%s"' % (m[0] if m else 'no result line'), 'PASS' if m and m[1] == 'ok' and int(m[2]) and not int(m[3]) else 'FAIL')
    else: L.absent('DC0_unit_suite', 'no DC_UNIT_GREEN')
    cut = lambda *p: missing(*p) or not all(whole(x) for x in p if x.endswith('.ifc'))
    got = specs(E.get('DC_READ'), 6)
    if not got: L.absent('DC1', 'no DC_READ'); L.absent('DC2', 'no DC_READ')
    for lab, (new, old, rev, cat, n, cls) in got:
        if cut(new, old, rev): L.absent('DC1_' + lab, 'an input is missing or cut short'); L.absent('DC2_' + lab, 'an input is missing or cut short'); continue
        o, p, r = elements(new), elements(old), elements(rev, category=True); n = int(n)
        L.claim('DC1', lab, *judge_read(o, p, r, cat, n, cls))
        L.red('DC1', lab, 'the unpatched read', *judge_read(p, p, r, cat, n, cls))
        L.claim('DC2', lab, *judge_lost(p, o))
        L.red('DC2', lab, 'the two reads swapped', *judge_lost(o, p))
    rows = specs(E.get('DC_ROWS'), 3); board = E.get('DC_BOARD') or ''
    if not rows: L.absent('DC2_rows', 'no DC_ROWS (what was right before is not judged)')
    for lab, (m, a, b) in rows:
        f = [os.path.join(board, '%s_%s_h9.json' % (m, x)) for x in (a, b)]
        if missing(*f): L.absent('DC2_rows_' + lab, 'rows not found'); continue
        A, B = (json.load(open(x)) for x in f)
        L.claim('DC2', 'rows_' + lab, *judge_rows(A, B))
        L.red('DC2', 'rows_' + lab, 'the two reads swapped', *judge_rows(B, A))
    got = specs(E.get('DC_NESTED'), 7); off = dict(specs(E.get('DC_NESTED_RED'), 2))
    if not got: L.absent('DC3', 'no DC_NESTED')
    for lab, (new, dn, old, do, rev, n, k) in got:
        if cut(new, dn, old, do, rev): L.absent('DC3_' + lab, 'an input is missing or cut short'); continue
        r = elements(rev); n, k = int(n), int(k)
        L.claim('DC3', lab, *judge_nested(elements(new), dn, r, n, k))
        L.red('DC3', lab, 'the unpatched read', *judge_nested(elements(old), do, r, n, k))
        if lab in off and not cut(*off[lab]): L.red('DC3', lab, 'a read with the nested rule switched off', *judge_nested(elements(off[lab][0]), off[lab][1], r, n, k))
        else: L.absent('DC3_RED_%s_rule_off' % lab, 'no DC_NESTED_RED (the claim "none extra" has no red here)')
    got = specs(E.get('DC_HELD'), 5)
    if not got: L.absent('DC4', 'no DC_HELD')
    for lab, (new, old, rev, cat, k) in got:
        if cut(new, old, rev): L.absent('DC4_' + lab, 'an input is missing or cut short'); continue
        o, p, r = elements(new, digest=True), elements(old, digest=True), elements(rev, category=True); k = int(k)
        L.claim('DC4', lab, *judge_held(p, o, r, cat, k))
        L.red('DC4', lab, 'the unpatched read against itself', *judge_held(p, p, r, cat, k))
        g = next((g for g in p['gid'] if g in o['gid']), None)
        if g: L.red('DC4', lab, 'one product\'s placement altered', *judge_held(p, dict(o, gid=dict(o['gid'], **{g: o['gid'][g][:3] + ('X',) + o['gid'][g][4:]})), r, cat, k))
    return L.end(['DC1', 'DC2', 'DC3', 'DC4'])


if __name__ == '__main__':
    sys.exit(main())
