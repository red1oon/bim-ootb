# ⚠ DO NOT REMOVE - the INDEPENDENT reader + the "common way" of corpus_xlsx_measure.js. Run as: python -I xlsx_corpus_oracle.py <job.json> <result.json>  (python with openpyxl; cwd an empty folder)
# job = [ { id, orig, edited (or null), newcells: ['A5','B5','C5'], cw_out (path for the openpyxl load+save copy), cw_edits: {'A5': 123.456, 'B5': 'text', 'C5': '=A5*2'}, ext, skip_openpyxl } ]
# result = { id: { raw_same, raw_changed, raw_gone, raw_added, testzip, new: {addr: {v, f}}, cw: {ok, err} } }   (raw = sha256 of local header + compressed data per entry, by python's own zip reader)
import sys, json, hashlib, zipfile, struct, warnings, signal
warnings.simplefilter('ignore')
def raw(path):
    data = open(path, 'rb').read(); z = zipfile.ZipFile(path); out = {}
    for zi in z.infolist():
        o = zi.header_offset; n, e = struct.unpack('<HH', data[o + 26:o + 30]); end = o + 30 + n + e + zi.compress_size
        out[zi.filename] = hashlib.sha256(data[o:end]).hexdigest()
    return out, z.testzip()

def cdiff(a, b, part):
    import xml.etree.ElementTree as ET, copy, re
    ra = ET.fromstring(zipfile.ZipFile(a).read(part)); rb = ET.fromstring(zipfile.ZipFile(b).read(part))
    def local(t): return t.rsplit('}', 1)[-1]
    def cmap(root):
        m = {}; prev = 0
        for row in root.iter():
            if local(row.tag) != 'row': continue
            rn = int(row.get('r', prev + 1)); prev = rn; pc = 0
            for c in row:
                if local(c.tag) != 'c': continue
                r = c.get('r')
                if r is None:
                    n = pc + 1; nm = ''
                    while n > 0: n, mm = divmod(n - 1, 26); nm = chr(65 + mm) + nm
                    r = nm + str(rn)
                L = re.match(r'[A-Z]+', r).group(0); pc = 0
                for ch in L: pc = pc * 26 + ord(ch) - 64
                m[r] = ET.tostring(c, encoding='unicode')
        return m
    ma, mb = cmap(ra), cmap(rb); diff = sorted(k for k in set(ma) | set(mb) if ma.get(k) != mb.get(k))
    def strip(root):
        r = copy.deepcopy(root)
        for sd in r.iter():
            if local(sd.tag) == 'sheetData':
                for ch in list(sd): sd.remove(ch)
            if local(sd.tag) == 'dimension': sd.attrib.pop('ref', None)
        return ET.tostring(r, encoding='unicode')
    return {'differ': diff, 'outside': strip(ra) != strip(rb)}
class TO(Exception): pass
def alarm(sig, frm): raise TO()
signal.signal(signal.SIGALRM, alarm)
def newcells(path, addrs, row):
    import openpyxl
    out = {}
    for data_only in (True, False):
        wb = openpyxl.load_workbook(path, read_only=True, data_only=data_only); ws = wb.worksheets[0]
        for r in ws.iter_rows(min_row=row, max_row=row):
            for c in r:
                a = getattr(c, 'coordinate', None)
                if a in addrs:
                    d = out.setdefault(a, {}); val = c.value
                    if data_only and hasattr(val, 'isoformat'):
                        from openpyxl.utils.datetime import to_excel
                        import datetime
                        d['date'] = True   # the new cell inherited a date format from its column/row: read back as the serial it stores
                        val = to_excel(val, wb.epoch) if not isinstance(val, datetime.time) else (val.hour * 3600 + val.minute * 60 + val.second) / 86400
                    d['v' if data_only else 'f'] = val
                    if data_only: d['nf'] = c.number_format if hasattr(c, 'number_format') else None
        wb.close()
    return out
def common(job):
    import openpyxl
    wb = openpyxl.load_workbook(job['orig'], keep_vba=job['ext'] == 'xlsm'); ws = wb.worksheets[0]
    for a, v in job['cw_edits'].items(): ws[a] = v
    wb.save(job['cw_out'])
res = {}
jobs = json.load(open(sys.argv[1]))
for j in jobs:
    r = res[j['id']] = {}
    try:
        signal.alarm(60)
        if j.get('edited'):
            a, ta = raw(j['orig']); b, tb = raw(j['edited'])
            r['raw_same'] = sorted(k for k in a if k in b and a[k] == b[k]); r['raw_changed'] = sorted(k for k in a if k in b and a[k] != b[k]); r['raw_gone'] = sorted(k for k in a if k not in b); r['raw_added'] = sorted(k for k in b if k not in a); r['testzip'] = tb
            if j.get('part') and not j.get('skip_openpyxl'):
                try: r['cdiff'] = cdiff(j['orig'], j['edited'], j['part'])
                except TO: raise
                except Exception as e: r['cdiff_err'] = type(e).__name__ + ': ' + str(e)[:80]
            if not j.get('skip_openpyxl'):
                try: r['new'] = newcells(j['edited'], set(j['newcells']), j['row'])
                except TO: raise
                except Exception as e:
                    r['new_err'] = type(e).__name__ + ': ' + str(e)[:80]
                    try: newcells(j['orig'], set(j['newcells']), j['row']); r['orig_readable'] = True    # the ORIGINAL reads fine: the edit made it unreadable
                    except Exception as e2: r['orig_readable'] = False                                  # openpyxl cannot read the original either
        signal.alarm(0)
    except TO: r['timeout'] = True
    except Exception as e: r['err'] = type(e).__name__ + ': ' + str(e)[:80]
    finally: signal.alarm(0)
    if j.get('cw_out') and not j.get('skip_openpyxl'):
        try:
            signal.alarm(90); common(j); r['cw'] = {'ok': True}
        except TO: r['cw'] = {'ok': False, 'err': 'timeout'}
        except Exception as e: r['cw'] = {'ok': False, 'err': type(e).__name__ + ': ' + str(e)[:80]}
        finally: signal.alarm(0)
json.dump(res, open(sys.argv[2], 'w'), default=str)
