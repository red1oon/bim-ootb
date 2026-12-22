#!/usr/bin/env python3
# Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — THE LEAK CHECK. SCOPE: prompts/RVT_SCRUBBER.md §SCRUB-1. Read-only: lists the markings a .rvt holds, by stream.
# READ THE LOG AFTER EVERY RUN: the verdict is the §SCRUB_VERDICT line, not the exit code.
# PRIVACY: standard output carries counts and stream names only. Values go to --values <file>; keep that file out of every repo.
#
# Format facts are taken from the open readers, not from memory:
#   pages 65,249 stored = 64,896 payload + 353 check bytes, and the streams that have them   rvt-rs src/compression.rs (Apache-2.0)
#   BasicFileInfo keys, both byte alignments, the narrow True/False                          rvt-rs src/basic_file_info.rs
#   ProjectInformation = a ZIP whose entry name is a temp path of the saving machine          rvt-rs src/project_information.rs
#   TransmissionData = i32 length + UTF-16LE XML                                              RvtIO Parsing/TransmissionDataReader.cs (MIT)
#   partition segments, one gzip member each                                                  RvtIO Parsing/PartitionFraming.cs (MIT)
import argparse
import io
import os
import re
import resource
import struct
import subprocess
import sys
import time
import zipfile
import zlib
import xml.etree.ElementTree as ET

import olefile

STORED, PAYLOAD = 65_249, 64_896
PAGED_GLOBAL = {"ContentDocuments", "DocumentIncrementTable", "ElemTable", "History", "Latest", "PartitionTable"}
MAGIC = b"\x1f\x8b\x08"
REVIT_GZIP = b"\x1f\x8b\x08\x00\x00\x00\x00\x00\x00\x0b"     # PartitionFraming.cs GzipHeader
FREESECT, ENDOFCHAIN = 0xFFFFFFFF, 0xFFFFFFFE
CARRY = 2048                                                  # overlap kept between blocks, so a text cut by a block edge is seen whole
BIG_OUTSIDE = 4096                                            # bytes outside gzip members in one piece: more than framing or check bytes
KNOWN_KEYS = ["Worksharing", "Username", "Central Model Path", "Format", "Build", "Revit Build", "Last Save Path", "Open Workset Default",
              "Project Spark File", "Central Model Identity", "Locale when saved", "All Local Changes Saved To Central",
              "Central model's version number corresponding to the last reload latest",
              "Central model's episode GUID corresponding to the last reload latest", "Unique Document GUID", "Unique Document Increments",
              "Model Identity", "IsSingleUserCloudModel", "Author", "ClientAppName"]
OTHER_WORDING = {"Model is singleUserCloudModel": "IsSingleUserCloudModel"}      # observed on Revit 2025 cloud files
USER_KEYS, PATH_KEYS = {"Username"}, {"Central Model Path", "Last Save Path"}
REVIEW_KEYS = {"Worksharing", "IsSingleUserCloudModel", "Unique Document GUID", "Unique Document Increments"}
CLOUD_ID_KEYS = {"Central Model Identity", "Model Identity"}
NEUTRAL = "user"                                              # what scrub_history.py writes over a name: counted apart, not judged
NO_GUID = "00000000-0000-0000-0000-000000000000"
VENDOR = re.compile(r"(?i)^[a-z]:[\\/]+(program files( \(x86\))?[\\/]|programdata[\\/]+autodesk[\\/])")
HOME = re.compile(r"(?i)[\\/](users|documents and settings|home)[\\/]+([^\\/]+)")
NOT_IN_A_PATH = re.compile(r'[|"<>*?]')                       # characters Windows does not allow in a path: the text after one is not this path
EMAIL = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}")
KINDS = ["drive", "home", "unc", "server", "email", "vendor", "web"]
JUDGED = ["drive", "home", "unc", "server", "email"]
PICTURES = {"png": b"\x89PNG\r\n\x1a\n", "jpeg": b"\xff\xd8\xff\xe0", "exif": b"\xff\xd8\xff\xe1"}


def say(line):
    print(line, flush=True)


# ---------------------------------------------------------------- text search

def printable(c):
    return 0x20 <= c < 0x7F


def run_at(buf, at, wide):
    """The run of printable characters around `at` in `buf` → (text, start, end). wide = UTF-16LE (any letter of a non-Latin script counts)."""
    step = 2 if wide else 1

    def ok(i):
        if i < 0 or i + step > len(buf):
            return False
        if not wide:
            return printable(buf[i])
        c = buf[i] | buf[i + 1] << 8
        return printable(c) if c < 0x80 else chr(c).isalpha()
    a = at                                                    # 1,040: a little over Windows' 1,024-byte half of the overlap
    while at - a < 1040 and ok(a - step):
        a -= step
    b = at
    while b - at < 1040 and ok(b):
        b += step
    raw = buf[a:b]
    return (raw.decode("utf-16-le", "replace") if wide else raw.decode("ascii", "replace")), a, b


def classify(text, at):
    """What the anchor at character `at` of `text` belongs to → (kind, value) or None."""
    if text[at] == "@":
        for m in EMAIL.finditer(text):
            if m.start() <= at < m.end() and len(m.group(0)) >= 10 and m.group(0).index("@") > 1:   # shorter ones turn up in binary by chance
                return "email", m.group(0)
        return None
    if text.startswith("://", at):
        m = re.search(r"[A-Za-z][A-Za-z0-9 .+\-]*$", text[:at])
        if not m or len(text) - at < 6:
            return None
        scheme = m.group(0)
        if re.search(r"(?i)https?$", scheme):
            return "web", scheme + re.split(r'[\s"<>|]', text[at:])[0]
        return ("vendor" if text.startswith("://Autodesk", at) and scheme == "rer" else "server"), scheme + NOT_IN_A_PATH.split(text[at:])[0]
    if text[at] == ":":
        if at == 0 or not text[at - 1].isalpha() or (at > 1 and text[at - 2].isalnum()) or len(text) - at < 5:
            return None
        value = NOT_IN_A_PATH.split(text[at - 1:])[0]
        if VENDOR.match(value):
            return "vendor", value
        return ("home" if HOME.search(value) else "drive"), value
    if text.startswith("\\\\", at):
        m = re.match(r"\\\\[A-Za-z0-9][A-Za-z0-9._$\-]+\\[^\\\s]", text[at:])
        if m and (at == 0 or text[at - 1] not in "\\:"):
            return "unc", NOT_IN_A_PATH.split(text[at:])[0]
    return None


ANCHORS = [":\\", ":/", "\\\\", "://", "@"]


class Search:
    """Searches the text of one stream, block after block. Counts by kind and by word; keeps values only in memory for --values."""

    def __init__(self, words):
        self.words = words
        self.stream = None

    def begin(self, stream):
        self.stream, self.tail = stream, b""
        self.kinds = dict.fromkeys(KINDS, 0)
        self.hits, self.weak = {}, {}
        self.values = {}
        self.pictures = dict.fromkeys(PICTURES, 0)
        self.nested = 0

    def cut(self):
        self.tail = b""

    def feed(self, block, inflated=False):
        """One block that follows the one before it. An occurrence is counted once: when its last byte is in the new part."""
        if not block:
            return
        buf = self.tail + block
        new = len(self.tail)
        low = buf.lower()
        for w in self.words:
            for enc, needle in w["needles"]:
                at = low.find(needle)
                while at >= 0:
                    if at + len(needle) > new:
                        strong = True
                        if enc == "utf8" and len(needle) < 6:
                            text, _, _ = run_at(buf, at, False)
                            strong = len(text) >= 8
                        d = self.hits if strong else self.weak
                        d[(w["id"], enc)] = d.get((w["id"], enc), 0) + 1
                    at = low.find(needle, at + len(needle))
        for wide in (False, True):
            for anchor in ANCHORS:
                pat = anchor.encode("utf-16-le" if wide else "ascii")
                step = 2 if wide else 1
                at = buf.find(pat)
                while at >= 0:
                    # an anchor is judged once: in the block after which at least 1 KB of its text is there, or at the stream's end
                    if self.owns(at, new, len(buf)):
                        text, a, _ = run_at(buf, at, wide)
                        found = classify(text, (at - a) // step)
                        if found:
                            self.kinds[found[0]] += 1
                            self.values.setdefault(found, 0)
                            self.values[found] += 1
                    at = buf.find(pat, at + step)
        if inflated:
            for name, sig in PICTURES.items():
                at = buf.find(sig)
                while at >= 0:
                    self.pictures[name] += at + len(sig) > new
                    at = buf.find(sig, at + 1)
            for sig in (REVIT_GZIP, b"PK\x03\x04"):
                at = buf.find(sig)
                while at >= 0:
                    self.nested += at + len(sig) > new
                    at = buf.find(sig, at + 1)
        self.tail = buf[-CARRY:]

    def owns(self, at, new, size):
        half = CARRY // 2
        lo = 0 if new == 0 else new - half
        return at >= lo and (at < size - half or size < CARRY)

    def flush(self):
        """The last KB of a run has no block after it: judge its anchors now."""
        tail, self.tail = self.tail, b""
        if len(tail) < CARRY:
            return
        keep = CARRY // 2
        for wide in (False, True):
            step = 2 if wide else 1
            for anchor in ANCHORS:
                pat = anchor.encode("utf-16-le" if wide else "ascii")
                at = tail.find(pat, len(tail) - keep)
                while at >= 0:
                    text, a, _ = run_at(tail, at, wide)
                    found = classify(text, (at - a) // step)
                    if found:
                        self.kinds[found[0]] += 1
                        self.values[found] = self.values.get(found, 0) + 1
                    at = tail.find(pat, at + step)


def make_words(texts):
    out, seen = [], set()
    for origin, text in texts:
        text = text.strip()
        if len(text) < 2 or text.lower() in seen:
            continue
        seen.add(text.lower())
        needles = {("utf16", v.encode("utf-16-le").lower()) for v in (text, text.lower(), text.upper())}
        if len(text.encode("utf-8")) >= 4:
            needles |= {("utf8", v.encode("utf-8").lower()) for v in (text, text.lower(), text.upper())}
        out.append({"id": f"w{len(out) + 1}", "origin": origin, "text": text, "needles": sorted(needles)})
    return out


# ---------------------------------------------------------------- container

class Container:
    def __init__(self, path):
        self.ole = olefile.OleFileIO(path)
        self.fp = self.ole.fp
        self.size = os.path.getsize(path)
        self.sector = self.ole.sector_size

    def streams(self):
        for parts in self.ole.listdir(streams=True, storages=False):
            yield "/".join(parts), self.ole.get_size(parts)

    def blocks(self, name):
        """The stored bytes of a stream, in file order, about 1 MB at a time: its FAT chain is followed, the stream is never held whole.
        The slack after its last byte is kept aside."""
        entry = self.ole.direntries[self.ole._find(name)]
        self.slack = b""
        if entry.size < self.ole.minisectorcutoff:
            yield self.ole.openstream(name).read()
            return
        left, sect, fat, per = entry.size, entry.isectStart, self.ole.fat, max(1, (1 << 20) // self.sector)
        while left > 0:
            run = 0
            first = sect
            while run < per and run * self.sector < left:
                run += 1
                nxt = fat[sect]
                if nxt != sect + 1:
                    sect = nxt
                    break
                sect = nxt
            want = min(left, run * self.sector)
            self.fp.seek((first + 1) * self.sector)
            data = self.fp.read(run * self.sector)
            if len(data) < want:
                raise EOFError(f"cut: {left - len(data)} bytes missing")
            left -= want
            if left == 0:
                self.slack = data[want:]
            elif sect in (FREESECT, ENDOFCHAIN):
                raise EOFError(f"chain ends {left} bytes early")
            yield data[:want]

    def free_sectors(self):
        """Every sector the FAT marks free, consecutive ones together."""
        n = min(len(self.ole.fat), max(0, self.size // self.sector - 1))
        i = 0
        while i < n:
            if self.ole.fat[i] != FREESECT:
                i += 1
                continue
            j = i
            while j < n and self.ole.fat[j] == FREESECT and j - i < 256:
                j += 1
            self.fp.seek((i + 1) * self.sector)
            yield self.fp.read((j - i) * self.sector)
            i = j


def old_index(piece, box):
    """A free sector that only holds an earlier copy of the container's own index: a table of sector numbers, or directory entries."""
    if piece.startswith("Root Entry".encode("utf-16-le")):
        return True
    n = len(piece) // 4
    top = box.size // box.sector + 1
    return sum(v < top or v >= 0xFFFFFFFC for v in struct.unpack(f"<{n}I", piece[:n * 4])) >= n * 0.99


def is_paged(name):
    if name == "Contents":        # not in rvt-rs's list; measured: over one page it has the same check bytes (its gzip CRC is right only without them)
        return True
    top, _, rest = name.partition("/")
    return (top == "Partitions" and rest and "/" not in rest) or name == "Formats/Latest" or (top == "Global" and rest in PAGED_GLOBAL)


def payload(blocks):
    """Stored bytes → payload: each complete page loses its 353 check bytes, the last short page is kept whole (rvt-rs strip_revit_page_checksums)."""
    buf = bytearray()
    for b in blocks:
        buf += b
        full = len(buf) // STORED
        if full:
            view = memoryview(buf)
            parts = [bytes(view[i * STORED:i * STORED + PAYLOAD]) for i in range(full)]
            view.release()
            del buf[:full * STORED]
            yield b"".join(parts)
    if buf:
        yield bytes(buf)


def gzip_header(buf, at):
    """Length of the gzip header at `at` (RFC 1952), None = more bytes needed, 0 = not a header."""
    if len(buf) < at + 10:
        return None
    flags, p = buf[at + 3], at + 10
    if flags & 0xE0:
        return 0
    if flags & 4:
        if len(buf) < p + 2:
            return None
        p += 2 + int.from_bytes(buf[p:p + 2], "little")
    for bit in (8, 16):
        if flags & bit:
            end = buf.find(0, p)
            if end < 0:
                return None if len(buf) - p < 4096 else 0
            p = end + 1
    if flags & 2:
        p += 2
    return p - at if len(buf) >= p else None


class Members:
    """Reads a payload as a row of gzip members with bytes between them; every inflated byte and every byte outside goes to the search."""

    def __init__(self, search):
        self.s = search
        self.members = self.crc_ok = self.no_trailer = self.crc_bad = self.cut = 0
        self.inflated = self.outside = self.compressed = 0
        self.big_outside = 0          # bytes of long pieces outside members
        self.piece = 0

    def raw(self, data):
        if not data:
            return
        self.outside += len(data)
        self.piece += len(data)
        self.outside_search.feed(data)

    def end_piece(self):
        if self.piece > BIG_OUTSIDE:
            self.big_outside += self.piece
        self.piece = 0
        self.outside_search.flush()
        self.outside_search.cut()

    def run(self, chunks, outside_search):
        self.outside_search = outside_search
        it = iter(chunks)
        buf, ended = b"", False

        def more():
            nonlocal buf, ended
            nxt = next(it, None)
            if nxt is None:
                ended = True
                return False
            buf += nxt
            return True
        while True:
            at = buf.find(MAGIC)
            if at < 0:
                keep = 0 if ended else 2
                cut = len(buf) - keep
                if cut > 0:
                    self.raw(buf[:cut])
                    buf = buf[cut:]
                if ended:
                    break
                more()
                continue
            head = gzip_header(buf, at)
            if head is None and not ended:
                more()
                continue
            if not head:
                self.raw(buf[:at + 3])
                buf = buf[at + 3:]
                continue
            exact = buf[at:at + 10] == REVIT_GZIP
            z, crc, size, first, bad = zlib.decompressobj(-15), 0, 0, True, False
            data = buf[at + head:]
            before, header = buf[:at], buf[at:at + head]
            taken = 0
            held = []                 # the first 64 KB of output are held back until the member has proved to be one
            while True:
                try:
                    out = z.decompress(data, 1 << 20)
                except zlib.error:
                    bad = True
                    break
                if out:
                    crc, size = zlib.crc32(out, crc), size + len(out)
                    if first:
                        held.append(out)
                        if size > 65536:
                            self.open_member(before)
                            first = False
                            for h in held:
                                self.s.feed(h, True)
                            held = []
                    else:
                        self.s.feed(out, True)
                if z.eof:
                    break
                taken += len(data) - len(z.unconsumed_tail)
                data = z.unconsumed_tail
                if not data and not out:
                    data = next(it, None)
                    if data is None:
                        ended, bad = True, True
                        break
            if bad and not exact and first:
                # three bytes that look like a gzip start: not a member, so they are bytes outside. What was read past them is put back.
                if ended or taken + len(header) + 3 > len(buf):
                    self.cut += 1
                self.raw(buf[:at + 3])
                buf = buf[at + 3:]
                if ended:
                    self.raw(buf)
                    break
                continue
            if first:
                self.open_member(before)
                for h in held:
                    self.s.feed(h, True)
            self.members += 1
            self.inflated += size
            if bad:
                self.cut += 1         # a real Revit header whose content does not inflate to its end
                if ended:
                    break
                buf = data if isinstance(data, bytes) else b""
                nxt = buf.find(REVIT_GZIP)
                buf = buf[nxt:] if nxt >= 0 else b""
                continue
            buf = z.unused_data
            while len(buf) < 8 and not ended:
                more()
            if len(buf) >= 8 and int.from_bytes(buf[4:8], "little") == size & 0xFFFFFFFF:
                if int.from_bytes(buf[:4], "little") == crc:
                    self.crc_ok += 1
                else:
                    self.crc_bad += 1
                buf = buf[8:]
            else:
                self.no_trailer += 1
        self.end_piece()
        self.s.flush()

    def open_member(self, before):
        self.raw(before)
        self.end_piece()


# ---------------------------------------------------------------- fields

def basic_file_info(data):
    """Key → value. A value ends at the line's end or where the next known key starts: in shared files the line end after some values is one-byte
    text (CR LF read as one wide character) or missing (observed on Revit 2025 cloud files)."""
    fields = {}
    keys = sorted(KNOWN_KEYS + list(OTHER_WORDING), key=len, reverse=True)
    for parity in (0, 1):
        text = data[parity:].decode("utf-16-le", "replace").replace("\u0a0d", "\n")
        starts, taken = [], []
        for key in keys:
            for m in re.finditer(re.escape(key) + r":[ \t\r\n]", text):
                if not any(x <= m.start() < y for x, y in taken):
                    taken.append((m.start(), m.end()))
                    starts.append((m.start(), m.end() - 1, OTHER_WORDING.get(key, key)))
        starts.sort()
        for i, (_, end, key) in enumerate(starts):
            stop = starts[i + 1][0] if i + 1 < len(starts) else len(text)
            fields.setdefault(key, re.split(r"[\r\n]", text[end:stop].lstrip(" \t"))[0].strip())
        m = re.search(r"unique document version identifier is ([0-9a-fA-F\-]{36}) for ([0-9]+) saves", text)
        if m:
            fields.setdefault("Unique Document GUID", m.group(1)), fields.setdefault("Unique Document Increments", m.group(2))
    key = "IsSingleUserCloudModel: ".encode("utf-16-le")
    at = data.find(key)
    if at >= 0:
        rest = data[at + len(key):]
        for t in ("True", "False"):
            if rest.startswith(t.encode() + b"\0") or rest.startswith(t.encode("utf-16-le")):
                fields["IsSingleUserCloudModel"] = t
    return fields


def small_inflated(box, name, limit=64 << 20):
    """The first gzip member of a small Global stream, inflated."""
    raw = b"".join(payload(box.blocks(name)))
    at = raw.find(MAGIC)
    if at < 0:
        raise ValueError("no gzip member")
    z = zlib.decompressobj(31)
    out = z.decompress(raw[at:], limit)
    if not z.eof:
        raise ValueError("does not inflate to its end")
    return out


def stored_text(data, i):
    """The UTF-16LE text stored at `i` as a 32-bit character count and its characters, or None."""
    n = int.from_bytes(data[i:i + 4], "little")
    if not 2 <= n <= 1000 or i + 4 + 2 * n > len(data):
        return None
    text = data[i + 4:i + 4 + 2 * n].decode("utf-16-le", "replace")
    good = text.isprintable() and any(c.isalpha() for c in text) and "\ufffd" not in text and all(ord(c) < 0x2E80 for c in text)
    return text if good else None


def prefixed_texts(data):
    """Every text stored that way → {text: times}."""
    out, i = {}, 0
    while i + 8 <= len(data):
        text = stored_text(data, i)
        if text is None:
            i += 1
        else:
            out[text] = out.get(text, 0) + 1
            i += 4 + int.from_bytes(data[i:i + 4], "little") * 2
    return out


def transmission(data):
    n = int.from_bytes(data[:4], "little", signed=True)
    if n <= 0 or 4 + 2 * n > len(data):
        raise ValueError("length does not match")
    root = ET.fromstring(data[4:4 + 2 * n].decode("utf-16-le").lstrip("\ufeff").replace('encoding="UTF-16"', "").replace("encoding='UTF-16'", ""))
    refs = []
    for ref in root:
        if ref.tag == "ExternalFileReference":
            refs.append({c.tag: (c.text or "") for c in ref})
    return root.get("userData") or "", root.get("isTransmitted") == "true", refs


def atom_fields(xml):
    """Leaf texts of the ProjectInformation / PartAtom XML → [(name, value)], without the product's own entries."""
    out = []
    root = ET.fromstring(xml)
    for parent in root.iter():
        inside = parent.tag.rsplit("}", 1)[-1]
        for el in parent:
            text = (el.text or "").strip()
            tag = el.tag.rsplit("}", 1)[-1]
            if len(el) == 0 and text:
                technical = tag in ATOM_TECHNICAL or (tag == "title" and inside in ("feature", "group"))    # a parameter group's own heading
                out.append((technical, el.get("displayName") or tag, text))
    return out


# the XML's own technical leaves; everything else in it was typed by a person or names the file
ATOM_TECHNICAL = {"updated", "product", "product-version", "scheme", "version", "taxonomy", "design-file-version", "provider", "term", "label"}


# ---------------------------------------------------------------- main

def check(args):
    t0 = time.time()
    box = Container(args.file)
    names = sorted(box.streams())
    values = []                       # (kind, where, value)
    judged, review = {}, {}
    blind = []
    texts = []

    def mark(kind, n=1, where=None):
        if n:
            where = where if where is not None else judged
            where[kind] = where.get(kind, 0) + n

    say(f"§SCRUB_OPEN file={args.label} bytes={box.size} sector={box.sector} streams={len(names)}")
    have = {n for n, _ in names}
    small = {}
    for n in ("BasicFileInfo", "TransmissionData", "ProjectInformation", "PartAtom", "RevitPreview4.0"):
        if n in have:
            try:
                small[n] = b"".join(box.blocks(n))
            except (OSError, EOFError, IndexError) as e:
                blind.append((n, type(e).__name__))

    # fields
    if "BasicFileInfo" in small:
        f = basic_file_info(small["BasicFileInfo"])
        user = sum(bool(f.get(k)) for k in USER_KEYS)
        path = sum(bool(f.get(k)) for k in PATH_KEYS)
        cloud = sum(f.get(k, NO_GUID) not in ("", NO_GUID) for k in CLOUD_ID_KEYS)
        mark("user_field", user), mark("path_field", path), mark("cloud_id_field", cloud)
        for k in REVIEW_KEYS:
            mark(k.replace(" ", "_"), int(bool(f.get(k))), review)
        author = f.get("Author", "")
        mark("author_field", int(author not in ("", "Autodesk Revit", "Autodesk")))
        for k, v in f.items():
            values.append(("BasicFileInfo", k, v))
        for k in USER_KEYS | PATH_KEYS:
            if f.get(k):
                texts.append(("field", f[k]))
                for m in HOME.finditer(f[k]):
                    texts.append(("field", m.group(2)))
        if not f:
            blind.append(("BasicFileInfo", "no known field"))
        def shown(key, form):         # a value reaches the log only when it has the exact form expected of it
            return f[key].replace(" ", "_") if re.fullmatch(form, f.get(key, "")) else "?"
        say(f"§SCRUB_FIELD stream=BasicFileInfo fields={len(f)} user={user} path={path} cloud_id={cloud} release={shown('Format', '20[0-9][0-9]')} "
            f"worksharing={shown('Worksharing', 'Not enabled|Enabled|Central|Local')} single_user_cloud={shown('IsSingleUserCloudModel', 'True|False')} "
            f"saves={shown('Unique Document Increments', '[0-9]{1,7}')} document_id={int(f.get('Unique Document GUID', NO_GUID) != NO_GUID)}")
    else:
        blind.append(("BasicFileInfo", "absent"))
        say("§SCRUB_FIELD stream=BasicFileInfo absent")
    if "TransmissionData" in small:
        try:
            userdata, sent, refs = transmission(small["TransmissionData"])
            paths = [r.get(k) for r in refs for k in ("LastSavedPath", "LastSavedAbsolutePath", "LastSavedCentralServerLocation", "DesiredPath") if r.get(k)]
            kinds = {}
            for r in refs:
                k = r.get("ExternalFileReferenceType", "?")
                kinds[k] = kinds.get(k, 0) + 1
            mark("link_path", len(paths)), mark("user_field", int(bool(userdata)))
            for r in refs:
                values.append(("TransmissionData", r.get("ExternalFileReferenceType", "?"), " | ".join(f"{k}={v}" for k, v in r.items())))
            if userdata:
                values.append(("TransmissionData", "userData", userdata))
                texts.append(("field", userdata))
            for p in set(paths):
                texts.append(("link", re.split(r"[\\/]", p)[-1]))
            say(f"§SCRUB_FIELD stream=TransmissionData refs={len(refs)} paths={len(paths)} user_data={int(bool(userdata))} transmitted={sent} "
                f"kinds={','.join(f'{k}:{v}' for k, v in sorted(kinds.items())) or '-'}")
        except (ValueError, ET.ParseError, UnicodeDecodeError) as e:
            blind.append(("TransmissionData", f"not parsed ({type(e).__name__})"))
            say(f"§SCRUB_FIELD stream=TransmissionData not_parsed={type(e).__name__}")
    inner = {}
    for n in ("ProjectInformation", "PartAtom"):
        if n not in small:
            continue
        docs = []
        if small[n][:4] == b"PK\x03\x04":
            try:
                with zipfile.ZipFile(io.BytesIO(small[n])) as z:
                    for info in z.infolist():
                        docs.append(z.read(info))
                        values.append((n, "zip entry name", info.filename))
                        for m in HOME.finditer(info.filename):
                            texts.append(("field", m.group(2)))
                            mark("user_field")
            except (zipfile.BadZipFile, zlib.error, RuntimeError, NotImplementedError) as e:
                blind.append((n, f"zip not read ({type(e).__name__})"))
        else:
            docs.append(small[n])
        inner[n] = docs
        filled = technical = 0
        for d in docs:
            try:
                for is_technical, name, text in atom_fields(d):
                    if is_technical:
                        technical += 1
                        continue
                    filled += 1
                    values.append((n, name, text))
                    texts.append(("project", text))
            except ET.ParseError:
                blind.append((n, "xml not parsed"))
        mark("project_field", filled)
        say(f"§SCRUB_FIELD stream={n} entries={len(docs)} filled={filled} technical={technical}")
    if "RevitPreview4.0" in small:
        kind = next((k for k, sig in (("png", PICTURES["png"][:4]), ("jpeg", b"\xff\xd8\xff")) if sig in small["RevitPreview4.0"]), "none")
        mark("preview_picture", int(kind != "none"))
        say(f"§SCRUB_FIELD stream=RevitPreview4.0 picture={kind} bytes={len(small['RevitPreview4.0'])}")

    # the save history: one row per save, with the user's name and a comment (class DocumentIncrement, fields m_userName and m_comment, in the
    # file's own schema; layout: RvtIO Parsing/DocumentIncrementTable.cs), and the workset names
    for n, what in (("Global/DocumentIncrementTable", "users_and_comments"), ("Global/PartitionTable", "workset_names")):
        if n not in have:
            continue
        try:
            found = prefixed_texts(small_inflated(box, n))
        except (OSError, EOFError, IndexError, ValueError, zlib.error):
            say(f"§SCRUB_FIELD stream={n} not_parsed")        # the pass over every stream below names it as not read
            continue
        neutral = found.pop(NEUTRAL, 0) if what == "users_and_comments" else 0
        for text, c in found.items():
            values.append((n, f"{what} x{c}", text))
            if what == "users_and_comments":
                texts.append(("field", text))
        if what == "users_and_comments":
            mark("history_user_or_comment", sum(found.values()))
        else:
            mark("workset_name", len(found), review)
        say(f"§SCRUB_FIELD stream={n} {what}={sum(found.values())} distinct={len(found)}" + (f" neutral={neutral}" if neutral else ""))

    # site, through rvt-rs
    if args.rvt_info:
        r = subprocess.run([args.rvt_info, "--site", args.file], capture_output=True, text=True)
        lines = [ln for ln in r.stdout.splitlines() if re.search(r"(?i)latitude|longitude|shared|site", ln)]
        for ln in lines:
            values.append(("site", "rvt-info", ln.strip()))
        mark("site", int(bool(lines)), review)
        if r.returncode or not lines:
            blind.append(("(site)", f"rvt-info exit {r.returncode}, {len(lines)} site lines"))
        say(f"§SCRUB_FIELD stream=(site) lines={len(lines)} exit={r.returncode}")
    else:
        blind.append(("(site)", "no --rvt-info given"))
        say("§SCRUB_FIELD stream=(site) not_read=no_reader_given")

    # words
    if args.words:
        with open(args.words, encoding="utf-8") as fh:
            texts = [("list", ln) for ln in fh.read().splitlines() if ln.strip() and not ln.startswith("#")] + texts
    if args.no_harvest:
        texts = [t for t in texts if t[0] == "list"]
    generic = {"none", "true", "false", "project", "project1", "revit", "autodesk", "default", "public"}
    dropped = [t for t in texts if t[0] != "list" and (t[1].strip().lower() in generic or len(t[1].strip()) < 4
                                                              or (t[1].strip().isdigit() and len(t[1].strip()) < 6))]
    words = make_words([t for t in texts if t not in dropped])
    short = sum(len(w["text"].encode()) < 4 for w in words)
    origin = {o: sum(w["origin"] == o for w in words) for o in ("list", "field", "project", "link")}
    say("§SCRUB_WORDS searched=" + str(len(words)) + " " + " ".join(f"{k}={v}" for k, v in origin.items())
        + f" too_short_for_utf8={short} harvested_not_searched={len(dropped)}")

    # every stream
    total = dict.fromkeys(KINDS, 0)
    word_hits, word_weak = {}, {}
    pictures = nested = inflated_total = read = 0
    where_values = {}

    def account(s, name):
        for k, v in s.kinds.items():
            total[k] += v
        for d, out in ((s.hits, word_hits), (s.weak, word_weak)):
            for (wid, enc), n in d.items():
                out[(wid, enc, name)] = out.get((wid, enc, name), 0) + n
        for (kind, value), n in s.values.items():
            where_values[(name, kind, value)] = where_values.get((name, kind, value), 0) + n

    for name, size in names:
        s, o = Search(words), Search(words)
        s.begin(name), o.begin(name)
        m = Members(s)
        why = None
        slack = b""
        try:
            src = box.blocks(name)
            m.run(payload(src) if is_paged(name) else src, o)
            slack = box.slack
        except (OSError, EOFError, IndexError) as e:
            why = f"not read to its end ({type(e).__name__})"
        for doc in inner.get(name, []):
            s.cut()
            s.feed(doc)
            s.flush()
            m.inflated += len(doc)
        if slack.strip(b"\0"):
            o.cut()
            o.feed(slack)
        if why is None and is_paged(name) and m.members == 0:
            why = "no gzip member found"
        if why is None and m.cut:
            why = f"{m.cut} gzip members do not inflate"
        if why is None and m.crc_bad:
            why = f"{m.crc_bad} gzip members with a wrong CRC"
        if why is None and m.no_trailer:
            why = f"{m.no_trailer} gzip members without a CRC to check them by"
        if why is None and is_paged(name) and m.big_outside:
            why = f"{m.big_outside} bytes outside gzip members"
        if why:
            blind.append((name, why))
        else:
            read += 1
        account(s, name), account(o, name)
        both = {k: s.kinds[k] + o.kinds[k] for k in KINDS}
        hits = sum(s.hits.values()) + sum(o.hits.values())
        pics = sum(s.pictures.values())
        pictures += pics
        nested += s.nested
        inflated_total += m.inflated
        say(f"§SCRUB_STREAM name={name} stored={size} members={m.members} crc_ok={m.crc_ok} no_trailer={m.no_trailer} inflated={m.inflated} "
            f"outside={m.outside} " + " ".join(f"{k}={v}" for k, v in both.items()) + f" words={hits} pictures={pics} nested={s.nested} "
            f"read={'NO:' + why.replace(' ', '_') if why else 'yes'}")

    # what the container itself left behind
    s = Search(words)
    s.begin("(free sectors)")
    free = used = index = 0
    for block in box.free_sectors():
        free += len(block)
        if block.strip(b"\0"):
            for i in range(0, len(block), box.sector):
                piece = block[i:i + box.sector]
                used += len(piece) if piece.strip(b"\0") else 0
                index += len(piece) if piece.strip(b"\0") and old_index(piece, box) else 0
            s.feed(block)
        else:
            s.flush()
            s.cut()
    s.flush()
    account(s, "(free sectors)")
    if used > index:
        blind.append(("(free sectors)", f"{used - index} bytes of unknown content, searched only as they lie"))
    say(f"§SCRUB_STREAM name=(free_sectors) stored={free} not_zero={used} old_index={index} " + " ".join(f"{k}={v}" for k, v in s.kinds.items())
        + f" words={sum(s.hits.values())}")

    for w in words:
        for enc in ("utf8", "utf16"):
            at = {n: c for (wid, e, n), c in word_hits.items() if wid == w["id"] and e == enc}
            weak = sum(c for (wid, e, n), c in word_weak.items() if wid == w["id"] and e == enc)
            if at or weak:
                say(f"§SCRUB_WORD {w['id']} origin={w['origin']} letters={len(w['text'])} enc={enc} hits={sum(at.values())} weak={weak} "
                    f"streams={','.join(f'{n}:{c}' for n, c in sorted(at.items())) or '-'}")
    listed = sum(c for (wid, _, _), c in word_hits.items() if next(w for w in words if w["id"] == wid)["origin"] == "list")
    harvested = sum(word_hits.values()) - listed

    if args.values:
        with open(args.values, "w", encoding="utf-8") as fh:
            fh.write("PRIVATE — values read from one .rvt by tools/rvt-scrub/leak_check.py. Never in a repo, a pull request or a log.\n")
            for a, b, c in values:
                fh.write(f"field\t{a}\t{b}\t{c}\n")
            for w in words:
                fh.write(f"word\t{w['id']}\t{w['origin']}\t{w['text']}\n")
            for (n, k, v), c in sorted(where_values.items()):
                fh.write(f"text\t{n}\t{k}\t{c}\t{v}\n")

    people = set()
    for k in KINDS:
        distinct = {v for (_, kind, v) in where_values if kind == k}
        if k == "home":
            people = {m.group(2).lower() for v in distinct for m in HOME.finditer(v)}
        if total[k]:
            say(f"§SCRUB_KIND kind={k} hits={total[k]} distinct={len(distinct)}" + (f" user_names={len(people)}" if k == "home" else "")
                + f" streams={len({n for (n, kind, _) in where_values if kind == k})} judged={'yes' if k in JUDGED else 'no'}")
    mark("word_listed", listed), mark("word_harvested", harvested)
    for k in JUDGED:
        mark("text_" + k, total[k])
    mark("web", total["web"], review), mark("vendor_path", total["vendor"], review)
    say(f"§SCRUB_BLIND streams_not_fully_read={len(blind)} pictures_in_model={pictures} nested_archives={nested} "
        f"what={'; '.join(f'{n}: {w}' for n, w in blind) or '-'}")
    peak = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
    child = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss / 1024
    say(f"§SCRUB_COST seconds={time.time() - t0:.1f} peak_mb={peak:.0f} site_reader_peak_mb={child:.0f} inflated_bytes={inflated_total}")
    verdict = "FAIL" if judged else "INCONCLUSIVE" if blind or not read else "PASS"
    say(f"§SCRUB_VERDICT {verdict} file={args.label} kinds={len(judged)} "
        f"found={','.join(f'{k}:{v}' for k, v in sorted(judged.items())) or '-'} streams_read={read}/{len(names)} blind={len(blind)} "
        f"review={','.join(f'{k}:{v}' for k, v in sorted(review.items())) or '-'}")
    return {"PASS": 0, "FAIL": 1, "INCONCLUSIVE": 2}[verdict]


def main():
    ap = argparse.ArgumentParser(description="Lists the markings a Revit .rvt holds (read-only). Counts only; values go to --values.")
    ap.add_argument("file")
    ap.add_argument("--words", help="a text file, one word or phrase per line, searched in every stream")
    ap.add_argument("--values", help="write the values found to this PRIVATE file")
    ap.add_argument("--rvt-info", help="rvt-rs's rvt-info program, to read the site coordinates")
    ap.add_argument("--no-harvest", action="store_true", help="do not search the values of the fields again in the other streams")
    ap.add_argument("--label", default="input", help="how the log names the file (default: input)")
    args = ap.parse_args()
    try:
        return check(args)
    except (OSError, olefile.OleFileError) as e:
        say(f"§SCRUB_VERDICT INCONCLUSIVE file={args.label} reason=not_opened error={type(e).__name__}")
        return 2


if __name__ == "__main__":
    sys.exit(main())
