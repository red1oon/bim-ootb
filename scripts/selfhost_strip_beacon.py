#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-SELFHOST-NO-BEACON (tests/witness_selfhost_no_beacon.js). Run by the About-box self-host installer (common/about_diy.js) right after
# it unpacks the GitHub archive of main: a downloaded copy must contain NO GoatCounter code (BIMCompiler#98, owner 2026-12-21: "strip it from the self-host zip too").
# The hosted landing page keeps its host-gated beacon and its Live Stats link; this removes both from the copy. archive/gallery.html (an old, unlinked copy of the
# landing page that carries its own beacon code) is deleted from the copy. Markers (in index.html):
#   <!-- §BEACON:BEGIN --> ... <!-- §BEACON:END -->   a block (removed whole)      a line carrying §BEACON-LINE   (removed whole)
# Exit 1 and say so if any 'goatcounter' / 'gc.zgo.at' is left in a page it touched. Usage: python3 scripts/selfhost_strip_beacon.py [root]
import os, re, sys
root = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
pages = ['index.html']
old = os.path.join(root, 'archive', 'gallery.html')
if os.path.exists(old):
    os.remove(old); print('§SELFHOST_STRIP archive/gallery.html removed from the copy')
block = re.compile(r'<!-- §BEACON:BEGIN -->.*?<!-- §BEACON:END -->[ \t]*\n?', re.S)
bad = 0
for p in pages:
    f = os.path.join(root, p)
    if not os.path.exists(f):
        continue
    s = open(f, encoding='utf-8').read()
    n, nb = block.subn('', s)
    lines = [l for l in n.split('\n') if '§BEACON-LINE' not in l]
    out = '\n'.join(lines)
    left = len(re.findall(r'goatcounter|gc\.zgo\.at', out, re.I))
    open(f, 'w', encoding='utf-8').write(out)
    print('§SELFHOST_STRIP %s blocks=%d lines=%d left=%d' % (p, nb, len(n.split('\n')) - len(lines), left))
    bad += left
if bad:
    print('§SELFHOST_STRIP FAIL: GoatCounter text remains in a page of the copy'); sys.exit(1)
