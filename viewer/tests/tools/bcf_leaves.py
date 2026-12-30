#!/usr/bin/env python3
# ⚠ DO NOT REMOVE — oracle of W-BCF-ROUNDTRIP (bim-ootb prompts/SPEC_COORDINATION.md §C1): an INDEPENDENT reader of a .bcf/.bcfzip (Python stdlib zipfile + xml.etree, not our JS).
# Prints ONE JSON object: { "<topic folder>": { "<file>": { "<leaf path>": "<value>" } } } — every attribute and every leaf text of every XML file in the topic folder
# (path = /Elem[i]/Child[j]@Attr or /Elem[i]/Leaf[j]#text, i = 1-based position among same-named siblings), and "sha256:<hex>" for every other file.
# Archive-level files (bcf.version, project.bcfp, anything outside a topic folder) are listed under "".  usage: python3 -I bcf_leaves.py <file.bcf>
import sys, json, zipfile, hashlib, xml.etree.ElementTree as ET
def leaves(el, path, out):
    out[path] = None
    for k, v in sorted(el.attrib.items()): out[path + '@' + k] = v
    kids = list(el)
    if not kids: out[path + '#text'] = el.text or ''
    seen = {}
    for k in kids:
        seen[k.tag] = seen.get(k.tag, 0) + 1
        leaves(k, path + '/' + k.tag + '[' + str(seen[k.tag]) + ']', out)
res = {}
with zipfile.ZipFile(sys.argv[1]) as z:
    for n in z.namelist():
        if n.endswith('/'): continue
        folder, _, name = n.rpartition('/')
        b = z.read(n)
        if name.lower().endswith(('.bcf', '.bcfv', '.bcfp', '.version')):
            out = {}
            root = ET.fromstring(b)
            leaves(root, '/' + root.tag + '[1]', out)
            out = {k: v for k, v in out.items() if v is not None}
        else:
            out = {'#bytes': 'sha256:' + hashlib.sha256(b).hexdigest()}
        res.setdefault(folder, {})[name] = out
print(json.dumps(res))
