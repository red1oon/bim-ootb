# ⚠ DO NOT REMOVE — Scope: assemble the film "Whole-life carbon (6D)" (prompts/FILM_6D_CARBON.md) — a FAST DOCUMENTARY (bim-compiler FILM_NARRATION.md
#   "HOUSE STYLE — THE FAST DOCUMENTARY"): cover + the owner's opening clip (small frame) → 18 beats (cards + the REAL page from take_6d.js) → the trial
#   invitation → the last card + the owner's closing clip. CPU only. READ <work>/build.log AFTER EVERY RUN — the exit code is not evidence.
#   Issues this proves or disproves: (1) the footage is synced by the magenta marker (§FILM_SYNC_CHECK), (2) every app beat has its event in the take
#   (§FILM_BEAT_PLAN, else REFUSED), (3) every beat is <= 6.0 s and carries ONE sentence (§FILM_BEAT_CUT), (4) planned frames == counted (§FILM_FRAMES),
#   (5) the take sent nothing outside (REFUSED otherwise), (6) levels (§FILM_LEVELS).
# Run: <venv>/python build_6d.py <takeDir> <workDir> <out.mp4>
import sys, os, re, json, subprocess, shutil, glob, struct, hashlib
import numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
TAKE, WORK, OUT = [os.path.abspath(x) for x in sys.argv[1:4]]
FPS = 30; ASR = 48000; MAXB = 6.0; MINB = 5.5
os.makedirs(WORK, exist_ok=True); LOGF = open(os.path.join(WORK, 'build.log'), 'w')
def L(m): print(m, flush=True); LOGF.write(m + '\n'); LOGF.flush()
def sh(cmd):
    r = subprocess.run(cmd, shell=isinstance(cmd, str), capture_output=True, text=True)
    if r.returncode: L('§FILM_BUILD FAIL ' + str(cmd)[:200] + '\n' + r.stderr[-800:]); sys.exit(1)
    return r.stdout + r.stderr
TL = json.load(open(f'{TAKE}/take_lines.json')); VID = open(f'{TAKE}/video_path.txt').read().strip(); tlog = open(f'{TAKE}/take.log').read()
if 'TAKE REJECTED' in tlog: L('§FILM_BUILD the take says TAKE REJECTED: not built'); sys.exit(3)
mo = re.search(r'§FILM_REQUESTS outside=(\d+) local=(\d+)', tlog)
if not mo: L('§FILM_REQUESTS INCONCLUSIVE: no count line in the take'); sys.exit(2)
if mo.group(1) != '0': L(f'§FILM_REQUESTS WRONG outside={mo.group(1)}: not built'); sys.exit(3)
L(f'§FILM_REQUESTS outside=0 local={mo.group(2)} (read from the take)')
# ── A. sync: the magenta marker ──
mk = {re.match(r'§FILM_MARK (on|off)$', l['text']).group(1): l['t'] for l in TL if re.match(r'§FILM_MARK (on|off)$', l['text'])}
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', VID, '-vf', f'fps={FPS},format=rgb24,crop=1:1:10:10', '-f', 'rawvideo', '-'], capture_output=True).stdout
px = [struct.unpack('BBB', raw[i:i + 3]) for i in range(0, len(raw), 3)]; mag = [i for i, p in enumerate(px) if p[0] > 200 and p[1] < 80 and p[2] > 200]
if not mag: L('§FILM_SYNC_CHECK INCONCLUSIVE no magenta marker'); sys.exit(2)
o_on, o_off = mag[0] / FPS - mk['on'], (mag[-1] + 1) / FPS - mk['off']; OFF = (o_on + o_off) / 2; res = abs(o_on - o_off) / 2
L(f'§FILM_SYNC_CHECK offsets on={o_on:.3f} off={o_off:.3f} -> {OFF:.3f}s residual +-{res:.3f}s ' + ('OK' if res <= 0.15 else 'WRONG'))
if res > 0.15: sys.exit(2)
def bt(n):
    for l in TL:
        if l['text'] == f'§FILM_BEAT {n} ready': return l['t']
def rect(n):
    for l in TL:
        m = re.match(rf'§FILM_RECT {n} ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)$', l['text'])
        if m: return [float(x) for x in m.groups()]
def tline(tag):
    for l in TL:
        if l['text'].startswith(tag): return l['text'][len(tag):].strip()
# ── B. the beats (storyboard, verbatim) ──
OFFW, CORAL, GREY, TEAL, BLUE = '#F3EEE8', '#FF6B78', '#8a94a6', '#5eead4', '#7dd3fc'
EU_SRC = 'European Commission, EPBD page "Global warming potential of buildings" (read 10 Dec 2026)'
BEATS = [
 dict(n=1, kind='card', s='From 2028, large new EU buildings must disclose their whole-life carbon.', card=dict(k='EU · ENERGY PERFORMANCE OF BUILDINGS DIRECTIVE', lines=[['January 2028', 96, OFFW], ['new buildings over 1,000 m²', 52, OFFW], ['life-cycle carbon, disclosed on the energy certificate', 40, CORAL]], src=EU_SRC)),
 dict(n=2, kind='card', s='From 2030, every new building does.', card=dict(k='EU · ENERGY PERFORMANCE OF BUILDINGS DIRECTIVE', lines=[['January 2030', 96, OFFW], ['all new buildings', 52, CORAL]], src=EU_SRC)),
 dict(n=3, kind='card', s='The number must come from the model, and be checkable.', card=dict(k='WHAT THAT ASKS OF A TOOL', lines=[['from the model', 80, OFFW], ['and checkable', 80, CORAL], ['every number traced to its source', 40, GREY]], src='our argument')),
 dict(n=4, kind='app', s='Our carbon tab sits beside cost and schedule, on the same model.'),
 dict(n=5, kind='app', zw=1400, s='Its factors come from ÖKOBAUDAT, Germany\'s free federal database.'),
 dict(n=6, kind='app', zw=1500, s='Change a single byte, and the pack is refused.', ring=True),
 dict(n=7, kind='app', zw=1250, s='The official file loads unchanged, and stays on your computer.', ring=True),
 dict(n=8, kind='card', s='Each volume comes from the element\'s closed mesh, never its bounding box.', card=dict(k='ONE DUPLEX EXTERIOR WALL', diagram='mesh', src='W-6D-WLC control C1 · element 2O2Fr$t4X7Zf8NOew3FNtn · Duplex_extracted.db')),
 dict(n=9, kind='app', zw=1150, s='Carbon is split into the European standard\'s life-cycle stages.'),
 dict(n=10, kind='app', zw=1150, s='Benefits beyond the building, module D, are shown apart, never netted off.', ring=True, zoomrect=9),
 dict(n=11, kind='app', zw=1150, s='Stages the data does not cover say not computed, never zero.', ring=True, zoomrect=9),
 dict(n=12, kind='app', zw=1250, s='Every material names its exact ÖKOBAUDAT dataset and conversion.'),
 dict(n=13, kind='app', zw=1750, s='Coverage says what was computed, what was not, and why.'),
 dict(n=14, kind='app', zw=1750, s='Any total opens down to the elements behind it.'),
 dict(n=15, kind='app', zw=1000, s='The whole calculation exports to Excel, line by line.', ring=True, note=True),
 dict(n=16, kind='card', s='A witness recomputed every line, on four buildings, and all matched.', card=dict(k='THE WITNESS · W-6D-WLC', lines=None, verdict=True, src='viewer/tests/witness_6d_wlc.js, this build\'s run')),
 dict(n=17, kind='card', s='One limit: a layered wall still counts as its first layer.', card=dict(k='WHAT IS NOT DONE YET', lines=[['a layered wall or slab', 60, OFFW], ['counts as its FIRST layer', 60, CORAL], ['the model file keeps one material per element', 34, GREY]], src='bim-compiler DAGCompiler/python/extractIFCtoDB.py get_material_for_element, lines 533-547')),
 dict(n=18, kind='card', s='So one roof reads as solid aluminium, until layers are extracted.', card=dict(k='WHAT IS NOT DONE YET · AC11 INSTITUTE', lines=[['21 roof slabs read "Aluminium"', 54, OFFW], ['261.9 m³ counted as aluminium', 60, CORAL], ['fixed by extracting every layer: next', 36, GREY]], src='EU_COMPLIANCE_STATEMENTS.md §5.4, measured 10 Dec 2026')),
]
PRON = {'ÖKOBAUDAT': 'Oeko bow dat', '2028': 'twenty twenty-eight', '2030': 'twenty thirty', 'EU': 'E U', '11,333': 'eleven thousand three hundred and thirty-three'}
W6 = open(os.path.join(os.path.dirname(TAKE), 'wit_6d_wlc.out')).read()
VERD = re.search(r'§6D_WLC_VERDICT .*', W6).group(0); WIT = re.search(r'§WITNESS_6D_WLC .*', W6).group(0)
if 'PASS lines_judged=11333' not in VERD: L('§FILM_BEAT_PLAN beat 16 REFUSED: the witness of this run does not say PASS lines_judged=11333: ' + VERD); sys.exit(2)
for b in BEATS:
    if b['kind'] == 'app':
        b['t'] = bt(b['n'])
        if b['t'] is None: L(f'§FILM_BEAT_PLAN beat {b["n"]} REFUSED: no §FILM_BEAT {b["n"]} ready in the take'); sys.exit(2)
        b['rect'] = rect(b['n']); b['zr'] = rect(b.get('zoomrect', b['n']))
        L(f'§FILM_BEAT_PLAN beat {b["n"]} app take t={b["t"]:.3f} rect={b["rect"]} zoom={b["zr"]}')
    else: L(f'§FILM_BEAT_PLAN beat {b["n"]} card')
# ── C. voices (Kokoro am_michael, local) ──
from kokoro_onnx import Kokoro
KD = os.path.expanduser('~/.local/share/film_narration/kokoro/'); KK = Kokoro(KD + 'kokoro-v1.0.onnx', KD + 'voices-v1.0.bin'); KSR = 24000
def trim(a):
    n = len(a)
    while n > 0 and abs(a[n - 1]) < 0.01: n -= 1
    s = 0
    while s < n and abs(a[s]) < 0.01: s += 1
    return a[max(0, s - int(0.03 * KSR)):min(len(a), n + int(0.06 * KSR))]
VOX = f'{WORK}/vox'; os.makedirs(VOX, exist_ok=True)
def voice(key, text):
    spoken = text
    for w, r in PRON.items(): spoken = spoken.replace(w, r)
    p = f'{VOX}/{key}_{hashlib.sha1(spoken.encode()).hexdigest()[:10]}.wav'
    if not os.path.exists(p): a, sr = KK.create(spoken, voice='am_michael', speed=1.0, lang='en-us'); sf.write(p, trim(np.asarray(a, np.float32)), sr)
    a, sr = sf.read(p, dtype='float32'); return p, len(a) / sr
INVITE = ['Still on trial.', 'Testers are welcome.']; INVITE_ADDR = 'Please contact red1org@gmail.com'
for b in BEATS: b['wav'], b['vd'] = voice(f'beat{b["n"]:02d}', b['s']); L(f'§VOX beat {b["n"]} {b["vd"]:.2f}s {json.dumps(b["s"])}')
inv_wav, inv_d = voice('invite', ' '.join(INVITE))
for b in BEATS:
    d = min(MAXB, max(MINB, b['vd'] + 0.9)); b['frames'] = int(round(d * FPS))
    ok = b['vd'] + 0.3 <= d
    L(f'§FILM_BEAT_CUT beat {b["n"]} {b["kind"]} {d:.2f}s (<= {MAXB}) sentence={b["vd"]:.2f}s ' + ('OK' if ok else 'WRONG'))
    if not ok: L(f'§FILM_BEAT_CUT REFUSED beat {b["n"]}: the sentence does not fit'); sys.exit(2)
# ── D. drawing helpers ──
BG = (11, 15, 23)
def font(sz, bold=True, mono=False):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/' + ('DejaVuSansMono.ttf' if mono else 'DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'), sz)
def col(hexc, a=1.0): h = hexc.lstrip('#'); c = [int(h[k:k + 2], 16) for k in (0, 2, 4)]; return tuple(int(BG[j] + (c[j] - BG[j]) * a) for j in range(3))
def spaced(d, xy, text, f, fill, sp=4):
    x, y = xy
    for ch in text: d.text((x, y), ch, font=f, fill=fill); x += d.textlength(ch, font=f) + sp
def fits(d, text, f, width=1680): return d.textlength(text, font=f) <= width
def card_img(b, fade):
    c = b['card']; im = Image.new('RGB', (1920, 1080), BG); d = ImageDraw.Draw(im); X = 120
    spaced(d, (X, 170), c['k'], font(34), col(CORAL, fade))
    if c.get('diagram') == 'mesh':
        d.text((X, 250), 'volume of the same wall', font=font(44, False), fill=col(OFFW, fade))
        bx = [(X, 380, 'its closed mesh', 5.676, TEAL), (X, 600, 'its bounding box', 11.376, GREY)]
        for x0, y0, lab, v, cc in bx:
            w = int(1500 * v / 11.376); d.rounded_rectangle([x0, y0, x0 + w, y0 + 120], radius=14, fill=col(cc, 0.35 * fade), outline=col(cc, fade), width=4)
            d.text((x0 + 30, y0 + 30), f'{v:.3f} m³', font=font(52), fill=col(OFFW, fade)); d.text((x0, y0 + 136), lab, font=font(36, False), fill=col(cc, fade))
        d.text((X, 830), 'the 6D tab uses the mesh; the box is never used', font=font(34, False), fill=col(CORAL, fade))
    elif c.get('verdict'):
        y = 300
        for t_, f_, cc in ((VERD, font(30, mono=True), OFFW), (WIT, font(30, mono=True), OFFW)):
            words = t_.split(' '); line = ''
            for w in words:
                if fits(d, line + ' ' + w, f_): line = (line + ' ' + w).strip()
                else: d.text((X, y), line, font=f_, fill=col(cc, fade)); y += 46; line = w
            d.text((X, y), line, font=f_, fill=col(cc, fade)); y += 80
        d.text((X, y + 20), 'every line: mesh volume × factor, recomputed by a separate parser', font=font(36, False), fill=col(TEAL, fade))
        d.text((X, y + 80), 'a changed byte, a bounding box, a wrong factor: each caught', font=font(36, False), fill=col(CORAL, fade))
    else:
        y = 300
        for t_, sz, cc in c['lines']:
            f_ = font(sz, bold=sz >= 50)
            while not fits(d, t_, f_) and sz > 24: sz -= 2; f_ = font(sz, bold=sz >= 50)
            d.text((X, y), t_, font=f_, fill=col(cc, fade)); y += int(sz * 1.45)
    d.text((X, 900), 'Source: ' + c['src'], font=font(24, False), fill=col(GREY, fade))
    return im
def ease(p): return p * p * (3 - 2 * p)
def zoom_box(r, zw):
    # the page's tables are full width, so the crop is sized by the element's HEIGHT and a per-beat width that keeps the columns the sentence names,
    # left-aligned on the element (labels sit at the left); 16:9, inside the frame
    x, y, w, h = r; m = 50
    cw = min(1920, max(zw, (h + 2 * m) * 16 / 9)); ch = cw * 9 / 16
    bx = min(max(x - m, 0), 1920 - cw); by = min(max(y + h / 2 - ch / 2, 0), 1080 - ch)
    return (bx, by, bx + cw, by + ch)
def app_frame(png, b, k):
    im = Image.open(png).convert('RGB'); zr = b.get('zr')
    if zr:
        tgt = zoom_box(zr, b.get('zw', 1200)); p = ease(min(1.0, k / (0.8 * FPS)))
        box = tuple((0, 0, 1920, 1080)[i] + (tgt[i] - (0, 0, 1920, 1080)[i]) * p for i in range(4))
        sc = 1920 / (box[2] - box[0]); im = im.crop(tuple(int(round(v)) for v in box)).resize((1920, 1080), Image.LANCZOS)
        if b.get('ring') and b.get('rect') and k > 0.8 * FPS:
            x, y, w, h = b['rect']; d = ImageDraw.Draw(im); X0 = (x - box[0]) * sc - 10; Y0 = (y - box[1]) * sc - 8
            d.rounded_rectangle([X0, Y0, X0 + w * sc + 20, Y0 + h * sc + 16], radius=12, outline=(255, 107, 120), width=5)
    if b.get('note'):
        d = ImageDraw.Draw(im); t = 'saved: ' + tline('§FILM_EXPORT').replace('file=', '').replace(' bytes=', ' · ') + ' bytes'; f = font(34)
        tw = d.textlength(t, font=f); d.rounded_rectangle([960 - tw / 2 - 24, 930, 960 + tw / 2 + 24, 994], radius=14, fill=(32, 44, 64)); d.text((960 - tw / 2, 942), t, font=f, fill=(255, 255, 255))
    return im
# ── E. presenter clips (option A, small frame; never committed) ──
PRES = {'open': (os.path.expanduser('~/Videos/Presenter_Opening.mp4'), 'Selamat datang! Welcome to the BIM OOTB project. Do enjoy our latest feature.'),
        'close': (os.path.expanduser('~/Videos/Presenter_Closing.mp4'), 'If you have any more suggestions to our BIM OOTB project, we welcome it. Terima kasih. Jumpa lagi.')}
PW_, PH_ = 270, 482; PX, PY = 1920 - 270 - 80, 440; HOLD = 15; TAIL = {'open': 12, 'close': 30}
PR = {}
for key, (clip, words) in PRES.items():
    d_ = f'{WORK}/pres_{key}'; shutil.rmtree(d_, ignore_errors=True); os.makedirs(d_)
    sh(['ffmpeg', '-v', 'error', '-y', '-i', clip, '-vf', f'fps={FPS},scale={PW_}:{PH_}', f'{d_}/%04d.png'])
    n_ = len(glob.glob(f'{d_}/*.png')); PR[key] = dict(clip=clip, words=words, dir=d_, n=n_, frames=HOLD + n_ + TAIL[key]); L(f'§FILM_PRESENTER {key} clip_frames={n_} card_frames={PR[key]["frames"]}')
PMASK = Image.new('L', (PW_ * 2, PH_ * 2), 0); ImageDraw.Draw(PMASK).rounded_rectangle([0, 0, PW_ * 2 - 1, PH_ * 2 - 1], radius=44, fill=255); PMASK = PMASK.resize((PW_, PH_), Image.LANCZOS)
LAST = json.load(open(f'{WORK}/last_card.json')) if os.path.exists(f'{WORK}/last_card.json') else None
if not LAST: L('§FILM_CARD REFUSED: last_card.json missing (run last_card.py)'); sys.exit(2)
def wrap(d, text, f, width):
    out, cur = [], ''
    for w in text.split(' '):
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= width: cur = t
        else: out.append(cur); cur = w
    return out + [cur]
def big_card(key, i, total):
    fade = min(1.0, (i + 1) / 5) * min(1.0, (total - i) / 5); im = Image.new('RGB', (1920, 1080), BG); d = ImageDraw.Draw(im); X = 120
    if key == 'open':
        spaced(d, (X, 300), 'BIM OOTB · 6D CARBON', font(40), col(CORAL, fade)); d.text((X, 370), 'Whole-life carbon', font=font(112), fill=col(OFFW, fade))
        d.text((X, 530), 'EN 15978 stages · ÖKOBAUDAT factors', font=font(46, False), fill=col('#dbe7f5', fade)); d.text((X, 600), 'every number traceable', font=font(46, False), fill=col('#dbe7f5', fade))
    elif key == 'invite':
        d.text((X, 380), INVITE[0], font=font(96), fill=col(OFFW, fade)); d.text((X, 520), INVITE[1], font=font(64), fill=col('#dbe7f5', fade)); d.text((X, 640), INVITE_ADDR, font=font(48, False), fill=col(BLUE, fade)); return im
    else:
        y = 60; d.text((X, y), 'Whole-life carbon (6D)', font=font(50), fill=col(OFFW, fade)); y += 78
        for head, items in LAST['sections']:
            d.text((X, y), head, font=font(24), fill=col(CORAL, fade)); y += 34
            for it in items:
                for l2 in wrap(d, it, font(21, False), 1330): d.text((X + 24, y), l2, font=font(21, False), fill=col('#cfdcec', fade)); y += 28
            y += 10
        if y > 1060: L(f'§FILM_CARD last card overflows y={y}'); sys.exit(2)
    p = PR[key]; j = max(0, min(p['n'] - 1, i - HOLD)); face = Image.open(f"{p['dir']}/{j + 1:04d}.png").convert('RGB')
    d.rounded_rectangle([PX - 4, PY - 4, PX + PW_ + 3, PY + PH_ + 3], radius=26, fill=(70, 78, 92)); im.paste(face, (PX, PY), PMASK)
    return im
# ── F. render ──
shutil.rmtree(f'{WORK}/c', ignore_errors=True); os.makedirs(f'{WORK}/c'); gi = 0; FR = []
for b in BEATS:
    b['f0'] = gi
    if b['kind'] == 'card':
        for k in range(b['frames']): card_img(b, min(1.0, (k + 1) / 6)).save(f'{WORK}/c/{gi + 1:04d}.png', compress_level=1); FR.append({'frame': gi, 'beat': b['n']}); gi += 1
    else:
        t0 = b['t'] - 0.3 + OFF; tmp = f'{WORK}/_b{b["n"]}'; shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
        sh(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t0:.3f}', '-i', VID, '-frames:v', str(b['frames']), '-vf', f'fps={FPS}', f'{tmp}/%04d.png'])
        got = sorted(glob.glob(f'{tmp}/*.png'))
        if len(got) != b['frames']: L(f'§FILM_FOOTAGE beat {b["n"]} frames={len(got)} expected={b["frames"]} MISMATCH'); sys.exit(1)
        for k, f in enumerate(got): app_frame(f, b, k).save(f'{WORK}/c/{gi + 1:04d}.png', compress_level=1); FR.append({'frame': gi, 'beat': b['n'], 'video_t': round(t0 + k / FPS, 3)}); gi += 1
        shutil.rmtree(tmp, ignore_errors=True)
N = gi; json.dump(FR, open(f'{WORK}/frames.json', 'w'))
L(f'§FILM_FOOTAGE beats={len(BEATS)} frames={N} = {N / FPS:.2f}s')
OP_N, CL_N = PR['open']['frames'], PR['close']['frames']; INV_N = int(round((inv_d + 2.2) * FPS))
for key, nm, n_ in (('open', 'card_open', OP_N), ('invite', 'card_invite', INV_N), ('close', 'card_close', CL_N)):
    shutil.rmtree(f'{WORK}/{nm}', ignore_errors=True); os.makedirs(f'{WORK}/{nm}')
    for i in range(n_): big_card(key, i, n_).save(f'{WORK}/{nm}/{i + 1:04d}.png', compress_level=1)
for nm, src in (('body', 'c'), ('open', 'card_open'), ('invite', 'card_invite'), ('close', 'card_close')):
    sh(f'ffmpeg -v error -y -framerate {FPS} -i {WORK}/{src}/%04d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/{nm}.mp4')
open(f'{WORK}/list.txt', 'w').write(''.join(f"file '{WORK}/{x}.mp4'\n" for x in ('open', 'body', 'invite', 'close')))
sh(f'ffmpeg -v error -y -f concat -safe 0 -i {WORK}/list.txt -c copy {WORK}/silent.mp4')
cnt = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {WORK}/silent.mp4').strip().split()[0]); TOT = cnt / FPS
PLAN = OP_N + N + INV_N + CL_N
L(f'§FILM_FRAMES opening={OP_N} body={N} invitation={INV_N} closing={CL_N} planned={PLAN} counted={cnt} seconds={TOT:.2f} {"OK" if cnt == PLAN else "MISMATCH"} · between the presenter clips {(N + INV_N) / FPS:.1f}s')
B0 = OP_N / FPS; INV0 = B0 + N / FPS; PRES_T = {'open': HOLD / FPS, 'close': (PLAN - CL_N + HOLD) / FPS}
# ── G. audio ──
total = int((TOT + 0.5) * ASR); vb = np.zeros(total, np.float32)
def load(path):
    sh(f'ffmpeg -v error -y -i "{path}" -vn -ar {ASR} -ac 1 {WORK}/_rs48.wav'); a, _ = sf.read(f'{WORK}/_rs48.wav', dtype='float32'); return a
def put(a, t): s = int(round(t * ASR)); e = min(total, s + len(a)); vb[s:e] += a[:e - s]
CUES = []
for b in BEATS:
    t = B0 + b['f0'] / FPS + (0.35 if b['kind'] == 'app' else 0.45); put(load(b['wav']), t); CUES.append((t, b['s'], b['vd'], b['n']))
    L(f'§FILM_CUES beat {b["n"]} t={t:.2f}s end={t + b["vd"]:.2f}s beat_end={B0 + (b["f0"] + b["frames"]) / FPS:.2f}s ' + ('OK' if t + b['vd'] <= B0 + (b['f0'] + b['frames']) / FPS else 'WRONG'))
put(load(inv_wav), INV0 + 0.4); CUES.append((INV0 + 0.4, ' '.join(INVITE), inv_d, 'invite'))
spans = []
for key in ('open', 'close'):
    pa = load(PR[key]['clip']); put(pa, PRES_T[key]); spans.append((PRES_T[key], PRES_T[key] + len(pa) / ASR)); L(f'§FILM_PRESENTER {key} audio at {PRES_T[key]:.2f}s for {len(pa) / ASR:.2f}s (the clip\'s own)')
tt = np.arange(total) / ASR; pad = np.zeros(total)
for f, a_ in ((110.0, 1.0), (164.81, .7), (220.0, .6), (261.63, .45), (329.63, .35)):
    for dt in (-0.7, 0.7): pad += a_ * np.sin(2 * np.pi * (f + dt) * tt + f) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * tt + f))
pad = (pad / np.abs(pad).max()).astype(np.float32); pad *= np.clip(tt / 1.0, 0, 1) * np.clip((TOT - tt) / 1.0, 0, 1)
for s0, s1 in spans: pad *= 1 - 0.8 * np.clip((tt - (s0 - 0.3)) / 0.3, 0, 1) * np.clip(((s1 + 0.3) - tt) / 0.3, 0, 1)
def lufs(x):
    sf.write(f'{WORK}/_l.wav', x, ASR); o = sh(f'ffmpeg -nostats -i {WORK}/_l.wav -af ebur128=peak=true -f null -'); return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1])
dlg = vb * 10 ** ((-16 - lufs(vb)) / 20); mix = dlg + pad * 10 ** ((-16 - 17 - lufs(pad)) / 20); mix *= 0.9 / max(1e-6, np.abs(mix).max()); sf.write(f'{WORK}/audio_raw.wav', mix, ASR)
I0 = lufs(mix); sh(f'ffmpeg -v error -y -i {WORK}/audio_raw.wav -af "volume={-16 - I0:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=disabled" -ar {ASR} {WORK}/audio.wav')
a2, _ = sf.read(f'{WORK}/audio.wav', dtype='float32'); li2 = lufs(a2.mean(1) if a2.ndim > 1 else a2); pk = float(np.abs(a2).max())
L(f'§FILM_LEVELS final I={li2:.1f}LUFS peak={pk:.3f} {"OK" if abs(li2 + 16) < 1.5 and pk <= 0.9 else "OFF-TARGET"}')
# ── H. captions ──
def ts(x): return f'{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}'
head = '''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Narr,DejaVu Sans,40,&H00F5E6D7,&H00B8A89A,&H00201208,&HA0000000,0,0,0,0,100,100,0,0,3,10,0,2,160,160,40,1
Style: Pres,DejaVu Sans,40,&H00FFFFFF,&H00B8A89A,&H00201208,&HA0000000,-1,0,0,0,100,100,0,0,3,10,0,2,140,140,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
ev = [f'Dialogue: 0,{ts(t)},{ts(t + d + 0.4)},Narr,,0,0,0,,{txt}' for t, txt, d, n in CUES]
for key, (s0, s1) in zip(('open', 'close'), spans):
    ws = PR[key]['words']; i_ = ws.find('. ', len(ws) // 3); parts = [ws[:i_ + 1].strip(), ws[i_ + 1:].strip()] if i_ > 0 else [ws]; tot_ = sum(len(x) for x in parts); at = s0
    for x in parts: du = (s1 - s0) * len(x) / tot_; ev.append(f'Dialogue: 0,{ts(at)},{ts(at + du)},Pres,,0,0,0,,{x}'); at += du
open(f'{WORK}/captions.ass', 'w').write(head + '\n'.join(ev) + '\n'); L(f'§FILM_CAPTIONS events={len(ev)}')
json.dump({'FPS': FPS, 'OP_N': OP_N, 'N': N, 'INV_N': INV_N, 'CL_N': CL_N, 'B0': B0, 'PRES_T': PRES_T, 'pres': {k: {'clip': PR[k]['clip'], 'n': PR[k]['n']} for k in PR}, 'PX': PX, 'PY': PY, 'PW': PW_, 'PH': PH_, 'HOLD': HOLD,
           'beats': [{k: b[k] for k in ('n', 'kind', 's', 'vd', 'f0', 'frames')} for b in BEATS], 'cues': CUES, 'spans': spans}, open(f'{WORK}/layout.json', 'w'), ensure_ascii=False)
if os.path.exists(OUT): L(f'§FILM_BUILD refuses to overwrite {OUT}'); sys.exit(1)
sh(f'ffmpeg -v error -y -i {WORK}/silent.mp4 -i {WORK}/audio.wav -vf "ass={WORK}/captions.ass" -map 0:v -map 1:a -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -shortest {OUT}')
fr = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {OUT}').strip().split()[0])
L(f'§FILM_OUT {OUT} frames={fr} planned={cnt} {"OK" if fr == cnt else "MISMATCH"}')
