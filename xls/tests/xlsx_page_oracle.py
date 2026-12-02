# ⚠ DO NOT REMOVE - the INDEPENDENT oracle of corpus_xls_page.js (python zipfile + openpyxl; no code shared with xls/). Usage: python -I xlsx_page_oracle.py <original> <edited> <cells.json>
#   cells.json = { "Sheet!A1": expected value } -> JSON { modified, added, deleted, identical, testzip, got: {key: value}, hist: {present, state, lines} }
import sys, json, hashlib, zipfile, struct, warnings
warnings.simplefilter('ignore')
def rawmap(path):
    data = open(path, 'rb').read(); z = zipfile.ZipFile(path); out = {}
    for zi in z.infolist():
        o = zi.header_offset; n, e = struct.unpack('<HH', data[o + 26:o + 30]); end = o + 30 + n + e + zi.compress_size
        out[zi.filename] = hashlib.sha256(data[o:end]).hexdigest()
    return out, z.testzip()
a, _ = rawmap(sys.argv[1]); b, tz = rawmap(sys.argv[2]); want = json.load(open(sys.argv[3], encoding='utf-8'))
def hist_zip(path):
    # the hidden history sheet read WITHOUT openpyxl (python zipfile + ElementTree only): sheet state from workbook.xml, one entry per row, chunks joined
    import re, xml.etree.ElementTree as ET
    z = zipfile.ZipFile(path); wb = ET.fromstring(z.read('xl/workbook.xml')); M = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'; R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
    rid = state = None
    for sh in wb.iter(M + 'sheet'):
        if sh.get('name') == '_door_history': rid = sh.get(R + 'id'); state = sh.get('state') or 'visible'
    if rid is None: return {'present': False, 'lines': []}
    rels = ET.fromstring(z.read('xl/_rels/workbook.xml.rels')); tgt = None
    for r in rels:
        if r.get('Id') == rid: tgt = r.get('Target')
    part = tgt.lstrip('/') if tgt.startswith('/') else 'xl/' + tgt
    root = ET.fromstring(z.read(part)); lines = []
    for row in root.iter(M + 'row'):
        s = ''.join(''.join(t.text or '' for t in c.iter(M + 't')) for c in row.findall(M + 'c'))
        if s: lines.append(s)
    return {'present': True, 'state': state, 'lines': lines}
res = {'modified': sorted(k for k in b if k in a and a[k] != b[k]), 'added': sorted(k for k in b if k not in a), 'deleted': sorted(k for k in a if k not in b), 'identical': sum(1 for k in b if k in a and a[k] == b[k]), 'testzip': tz, 'got': {}, 'hist': {'present': False, 'lines': []}}
try:
    import openpyxl
    wb = openpyxl.load_workbook(sys.argv[2], data_only=True)
    for key in want:
        sh, ad = key.rsplit('!', 1)
        if sh in wb.sheetnames:
            v = wb[sh][ad].value
            if hasattr(v, 'isoformat'):
                from openpyxl.utils.datetime import to_excel
                v = to_excel(v, wb.epoch)   # a new cell inherits its column's date format: the stored number is what is compared
            res['got'][key] = v
    res['opened'] = True
except Exception as e:
    res['opened'] = False; res['error'] = str(e)[:120]
    try:
        import openpyxl; openpyxl.load_workbook(sys.argv[1], data_only=True); res['origOpened'] = True
    except Exception:
        res['origOpened'] = False       # openpyxl cannot read the ORIGINAL either: not this page's doing
res['hist'] = hist_zip(sys.argv[2])
print(json.dumps(res))
