# ⚠ DO NOT REMOVE - the INDEPENDENT reader of witness_xlsx_patch.js (openpyxl + python zipfile; neither shares code with xls/xlsx_patch.js). Run as: python -I xlsx_oracle.py <cmd> <file> [...]
#   cells <file>        -> JSON { sheet: { addr: {v, f, s, nf, t} } } (v = stored value with data_only=True; f = formula text as openpyxl reads it)
#   raw <file>          -> JSON { entry: {raw: sha256 of local header + compressed data, crc, size, csize} }   (the "unzip -v" facts, computed by python's own zip reader)
#   cdiff <a> <b> <part> -> JSON: which <c> elements differ between the two sheet parts (by r), whether anything OUTSIDE sheetData differs, and row/cell ordering errors in <b>
import sys, json, hashlib, zipfile, struct, warnings
warnings.simplefilter('ignore')
def cells(path):
    import openpyxl
    out = {}
    wf = openpyxl.load_workbook(path, data_only=False); wv = openpyxl.load_workbook(path, data_only=True)
    for ws in wf.worksheets:
        d = {}
        wsv = wv[ws.title]
        for row in ws.iter_rows():
            for c in row:
                if c.value is None and not c.has_style: continue
                f = c.value if isinstance(c.value, str) and c.value.startswith('=') else (getattr(c.value, 'text', None) if c.value is not None and type(c.value).__name__ == 'ArrayFormula' else None)
                v = wsv[c.coordinate].value
                d[c.coordinate] = {'v': v.isoformat() if hasattr(v, 'isoformat') else v, 'f': f, 's': c.style_id, 'nf': c.number_format, 't': c.data_type}
        out[ws.title] = d
    out['__epoch__'] = wf.epoch.isoformat()
    return out
def raw(path):
    data = open(path, 'rb').read(); z = zipfile.ZipFile(path); out = {}
    for zi in z.infolist():
        o = zi.header_offset; n, e = struct.unpack('<HH', data[o + 26:o + 30]); end = o + 30 + n + e + zi.compress_size
        out[zi.filename] = {'raw': hashlib.sha256(data[o:end]).hexdigest(), 'crc': zi.CRC, 'size': zi.file_size, 'csize': zi.compress_size}
    bad = z.testzip(); out['__testzip__'] = bad
    return out
def cdiff(a, b, part):
    import xml.etree.ElementTree as ET
    def load(p):
        x = zipfile.ZipFile(p).read(part); return ET.fromstring(x)
    ra, rb = load(a), load(b); ns = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
    def colname(n):
        s = ''
        while n > 0:
            n, m = divmod(n - 1, 26); s = chr(65 + m) + s
        return s
    def colnum0(r):
        import re
        l = re.match(r'[A-Z]+', r).group(0); n = 0
        for ch in l: n = n * 26 + ord(ch) - 64
        return n
    def cmap(root):
        m = {}; prev = 0
        for row in root.iter(ns + 'row'):
            rn = int(row.get('r', prev + 1)); prev = rn; pc = 0
            for c in row.findall(ns + 'c'):
                r = c.get('r') or (colname(pc + 1) + str(rn)); pc = colnum0(r)
                m[r] = ET.tostring(c, encoding='unicode')
        return m
    ma, mb = cmap(ra), cmap(rb); diff = sorted(k for k in set(ma) | set(mb) if ma.get(k) != mb.get(k))
    def strip(root):
        import copy
        r = copy.deepcopy(root)
        for sd in r.iter(ns + 'sheetData'):
            for ch in list(sd): sd.remove(ch)
        dm = r.find(ns + 'dimension')
        if dm is not None: dm.attrib.pop('ref', None)
        return ET.tostring(r, encoding='unicode')
    outside = strip(ra) != strip(rb)
    def colnum(r):
        import re
        l = re.match(r'[A-Z]+', r).group(0); n = 0
        for ch in l: n = n * 26 + ord(ch) - 64
        return n
    errs = []; prev = 0
    for row in rb.iter(ns + 'row'):
        rn = int(row.get('r', prev + 1))
        if rn <= prev: errs.append('row-order %d' % rn)
        prev = rn; pc = 0
        for c in row.findall(ns + 'c'):
            r = c.get('r')
            if r is None: pc += 1; continue
            cn = colnum(r)
            if cn <= pc: errs.append('cell-order ' + r)
            pc = cn
            if int(''.join(ch for ch in r if ch.isdigit())) != rn: errs.append('cell-in-wrong-row ' + r)
    dm = rb.find(ns + 'dimension')
    return {'differ': diff, 'outsideSheetDataDiffers': outside, 'orderErrors': errs, 'dimension': dm.get('ref') if dm is not None else None}
def part(path, name):
    return zipfile.ZipFile(path).read(name).decode('utf8', 'replace')
def get(path, sheet, addrs):
    import openpyxl
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True); ws = wb[sheet]; out = {}
    want = set(addrs)
    for row in ws.iter_rows():
        for c in row:
            if getattr(c, 'coordinate', None) in want: out[c.coordinate] = c.value
    return out
if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'cells': print(json.dumps(cells(sys.argv[2])))
    elif cmd == 'raw': print(json.dumps(raw(sys.argv[2])))
    elif cmd == 'cdiff': print(json.dumps(cdiff(sys.argv[2], sys.argv[3], sys.argv[4])))
    elif cmd == 'part': sys.stdout.write(part(sys.argv[2], sys.argv[3]))
    elif cmd == 'get': print(json.dumps(get(sys.argv[2], sys.argv[3], sys.argv[4:])))
    elif cmd == 'version': import openpyxl; print(openpyxl.__version__)
