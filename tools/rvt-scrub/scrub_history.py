#!/usr/bin/env python3
# Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — SCOPE: prompts/RVT_SCRUBBER.md §SCRUB-3. Writes a COPY of a .rvt whose save history names nobody. Read the log after every run.
# The user name and the comment of every save are in Global/DocumentIncrementTable (class DocumentIncrement, fields m_userName and m_comment; layout:
# RvtIO Parsing/DocumentIncrementTable.cs). Every text there becomes "user". The write is RvtIO's own public RvtWriter.Rewrite, through the lane's writer tools/rvt-vault/rvtmove.
# It does NOT clean the rest of the file: run leak_check.py on the copy. No copy written here has been opened in Revit.
# usage: scrub_history.py <in.rvt> <out.rvt> --rvtmove <program>
import argparse
import json
import os
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import leak_check as lc

STREAM, NEUTRAL = "Global/DocumentIncrementTable", lc.NEUTRAL


def neutral(table):
    """The table with every stored text replaced → (new table, texts replaced)."""
    out, i, n, word = bytearray(), 0, 0, NEUTRAL.encode("utf-16-le")
    while i < len(table):
        if lc.stored_text(table, i) is not None:
            out += len(NEUTRAL).to_bytes(4, "little") + word
            i += 4 + 2 * int.from_bytes(table[i:i + 4], "little")
            n += 1
        else:
            out.append(table[i])
            i += 1
    return bytes(out), n


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("source"), ap.add_argument("copy")
    ap.add_argument("--rvtmove", required=True)
    a = ap.parse_args()
    if os.path.exists(a.copy):
        print("§SCRUB_HISTORY verdict=REFUSED reason=the_output_exists")
        return 1
    table = lc.small_inflated(lc.Container(a.source), STREAM)
    rows = int.from_bytes(table[2:6], "little")                # u16 class, then the count of m_increments
    before = sum(lc.prefixed_texts(table).values())
    new, replaced = neutral(table)
    after = lc.prefixed_texts(new)
    known = replaced == before and before >= 2 * rows and before <= 4 * rows and set(after) <= {NEUTRAL}
    print(f"§SCRUB_HISTORY saves={rows} texts={before} replaced={replaced} bytes_before={len(table)} bytes_after={len(new)} accounted_for={known}")
    if not known:
        print("§SCRUB_HISTORY verdict=REFUSED reason=texts_do_not_match_the_saves")
        return 1
    with tempfile.TemporaryDirectory() as tmp:
        content, spec = os.path.join(tmp, "table"), os.path.join(tmp, "spec.json")
        with open(content, "wb") as fh:
            fh.write(new)
        with open(spec, "w", encoding="utf-8") as fh:
            json.dump({"edits": [], "streams": [{"path": STREAM, "payloadFile": content}]}, fh)
        r = subprocess.run([a.rvtmove, a.source, a.copy, spec], capture_output=True, text=True)
    print(r.stdout.strip() or r.stderr.strip()[-300:])
    print(f"§SCRUB_HISTORY verdict={'WRITTEN' if r.returncode == 0 else 'REFUSED'}")
    return r.returncode


if __name__ == "__main__":
    sys.exit(main())
