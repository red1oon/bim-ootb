# ⚠ DO NOT REMOVE — Scope: assemble the film "Scan. Tap. Pass." (prompts/FILM_NL_TALKBOX.md PART 10) — a FAST DOCUMENTARY (bim-compiler prompts/FILM_NARRATION.md "HOUSE STYLE — THE FAST DOCUMENTARY") from ONE take
#   (take_scan.js: two phone pages, h = HHS Office, g = GardenWorld), the voices made here (Kokoro, local: narrator am_michael, the app's stand-in af_heart), the 7 s intro clip and the owner's own presenter clips.
#   Everything timed is read from <take>/take_lines.json (the pages' own § lines, page-clock seconds since the footage start). READ <work>/build.log AFTER EVERY RUN — the exit code is not evidence.
#   Issues this proves or disproves: (1) each page's footage starts where its magenta marker says (§FILM_SYNC_CHECK per page), (2) every beat has its event in the take (§FILM_BEAT_PLAN; a beat whose event is missing = the build REFUSES),
#   (3) every beat is <= 6.0 s of picture and carries ONE sentence (§FILM_BEAT_CUT), (4) each app sentence is a sentence the app said in the take (§FILM_BEAT_TEXT; narrator lines are the storyboard's, verbatim),
#   (5) the glasses pane at every frame = the LAST push the stand-in adapter logged on THAT page at that take time (§SPECS_DRAW; idle before the first), (6) planned frames == counted (§FILM_FRAMES), (7) the OFFLINE count is the take's own
#   and the build REFUSES if any request left the machine, (8) levels (§FILM_LEVELS).
# Run: <venv>/python build_scan.py <takeDir> <workDir> <out.mp4>
import sys, os, re, json, subprocess, shutil, glob, struct
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import film_cfg, specs_render as SR
from PIL import Image, ImageDraw, ImageFont
TAKE, WORK, OUT = [os.path.abspath(x) for x in sys.argv[1:4]]
FPS = 30; ASR = 48000; INTRO = film_cfg.INTRO_AD; INTRO_N = 210; TR_N = 18; MAXB = 6.0
os.makedirs(WORK, exist_ok=True); LOGF = open(os.path.join(WORK, 'build.log'), 'w'); SLOG = open(os.path.join(WORK, 'specs_render.log'), 'w')
def L(m): print(m, flush=True); LOGF.write(m + '\n'); LOGF.flush()
def sh(cmd, **k):
    r = subprocess.run(cmd, shell=isinstance(cmd, str), capture_output=True, text=True, **k)
    if r.returncode: L('§FILM_BUILD FAIL ' + str(cmd)[:200] + '\n' + r.stderr[-800:]); sys.exit(1)
    return r.stdout + r.stderr
TL = json.load(open(f'{TAKE}/take_lines.json')); VID = json.load(open(f'{TAKE}/video_path.json')); tlog = open(f'{TAKE}/take.log').read()
# ── 0. the OFFLINE count (the take's own line); the build refuses if anything left the machine ──
mo = re.findall(r'§FILM_OFFLINE requests=(\d+) blocked=(\d+) local=(\d+) failed=(\d+) nonlocal_responses=(\d+)', tlog)
if not mo: L('§FILM_OFFLINE INCONCLUSIVE: the take logged no §FILM_OFFLINE count line'); sys.exit(2)
OFF = dict(zip(('requests', 'blocked', 'local', 'failed', 'nonlocal_responses'), map(int, mo[-1])))
L(f'§FILM_OFFLINE requests={OFF["requests"]} blocked={OFF["blocked"]} local={OFF["local"]} failed={OFF["failed"]} nonlocal_responses={OFF["nonlocal_responses"]} (read from the take)')
if OFF['blocked'] or OFF['nonlocal_responses']: L('§FILM_OFFLINE WRONG: a request tried to leave / left the machine; the film is NOT built'); sys.exit(3)
if re.search(r'TAKE REJECTED', tlog): L('§FILM_BUILD the take says TAKE REJECTED: not built'); sys.exit(3)
# ── A. sync per page: the magenta marker found in that page's screencast ──
VT = {}
for pg in ('h', 'g'):
    mk = {}
    for l in TL:
        m = re.match(r'§FILM_MARK (on|off|t0)$', l['text'])
        if m and l.get('page') == pg: mk[m.group(1)] = l['t']
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', VID[pg], '-vf', f'fps={FPS},format=rgb24,crop=1:1:5:5', '-f', 'rawvideo', '-'], capture_output=True).stdout
    px = [struct.unpack('BBB', raw[i:i + 3]) for i in range(0, len(raw), 3)]; mag = [i for i, p in enumerate(px) if p[0] > 200 and p[1] < 80 and p[2] > 200]
    if not mag: L(f'§FILM_SYNC_CHECK page={pg} INCONCLUSIVE no magenta marker found'); sys.exit(2)
    v_on, v_off = mag[0] / FPS, (mag[-1] + 1) / FPS; span_v, span_t = v_off - v_on, mk['off'] - mk['on']
    o_on, o_off = v_on - mk['on'], v_off - mk['off']; off = (o_on + o_off) / 2   # the screencast may show the marker late on one edge (take 1: 8 of 15 frames): sync on the MEAN of both edges, residual stated
    L(f'§FILM_SYNC_CHECK page={pg} video_on={v_on:.3f}s video_off={v_off:.3f}s (video span {span_v:.3f}s vs page span {span_t:.3f}s) offsets on={o_on:.3f} off={o_off:.3f} -> mean {off:.3f}, residual +-{abs(o_on - o_off) / 2:.3f}s ' + ('OK' if abs(o_on - o_off) / 2 <= 0.15 else 'WRONG'))
    VT[pg] = (lambda o: (lambda t: t + o))(off)
# ── B. the beats (storyboard PART 10, display order; cross-cut by the step of the work). App sentences are READ from the take; narrator sentences are the storyboard's, verbatim ──
SIMQ = 'QR label read · simulated (the id fed to the app)'
BEATS = [
    dict(n=1, step='ARRIVE', page='h', anchor='overview', kind='narr', text='On site, every door carries a tag the model already knows.', pre=0.4, depth='Walk There', vid='Walk_There_EN_2026-12-08.mp4'),
    dict(n=2, step='ARRIVE', page='h', anchor='nfc-read', kind='app', re=r'^You are at ', pick='first'),
    dict(n=3, step='ARRIVE', page='g', anchor='rfid-read', kind='app', re=r'^You are at Warehouse gate', pick='first'),
    dict(n=4, step='WHERE AM I', page='h', anchor='qr-off-route', kind='app', re=r'metres out', pick='match', sim=SIMQ),
    dict(n=5, step='WHERE AM I', page='g', anchor='qr-bin', kind='app', re=r'picked\?$', pick='last', end='yes-picked', post=2.6, sim=SIMQ, depth='Augmented Display', vid='Augmented_Display_EN_2026-12-06.mp4'),
    dict(n=6, step='WHAT IS HERE', page='h', anchor='qr-near-clash', kind='app', re=r'There (is a clash|are \d+ clashes) here', pick='match', sim=SIMQ),
    dict(n=7, step='WHAT IS HERE', page='g', anchor='yes-contents', kind='app', re=r'products here\.', pick='first'),
    dict(n=8, step='DIG DEEPER', page='h', anchor='yes-connected', kind='app', re=r'^Both ', pick='first'),
    # beat 9 is NARRATED: the app's own sentence ("Purchase Order 800001, 50 Mulch 10#, Seed Farm Inc., 22 January 2003.") voices at 7.2 s (measured, Kokoro af_heart) and cannot fit a 6 s beat; the picture shows it and the record card
    dict(n=9, step='DIG DEEPER', page='g', anchor='yes-order', kind='narr', text='Every document is offered by its number, and the glasses show only that number.', pre=0.2, end='record-card', post=1.4),
    dict(n=10, step='STOP TO WORK', page='h', anchor='shown', kind='narr', text='Stopping to work shows only that trade here, and walking on gives the view back.', pre=1.2, end='released', post=0.6, decision=True),
    dict(n=11, step='CLOSE', page='h', anchor='close', kind='narr', text='Every label is read as an id the model knows, and nothing leaves the phone.', pre=0.2),
]
def beat_t(pg, n, what):
    for l in TL:
        if l.get('page') == pg and l['text'] == f'§FILM_BEAT {n} {what}': return l['t']
    return None
def sentences(t): return [s for s in re.split(r'(?<=[.?!])\s+(?=[A-Z0-9])', t.strip()) if s]
for b in BEATS:
    ta = beat_t(b['page'], b['n'], b['anchor'])
    if ta is None: L(f'§FILM_BEAT_PLAN beat {b["n"]} REFUSED: no §FILM_BEAT {b["n"]} {b["anchor"]} on page {b["page"]} in the take'); sys.exit(2)
    b['ta'] = ta
    if b['kind'] == 'app':
        line = None
        t_from = min(l['t'] for l in TL if l.get('page') == b['page'] and l['text'].startswith(f'§FILM_BEAT {b["n"]} '))   # the beat's FIRST marker: the event marker is logged by node after it saw the read (~0.9 s after the app's line started, take 1)
        for l in TL:
            if l.get('page') != b['page'] or l['t'] < t_from - 0.05: continue
            m = re.match(r'§FILM_TTS start (".*") dur=', l['text'])
            if m and re.search(b['re'], json.loads(m.group(1))): line = (l['t'], json.loads(m.group(1))); break
        if not line: L(f'§FILM_BEAT_PLAN beat {b["n"]} REFUSED: no app line matching {b["re"]!r} after its event'); sys.exit(2)
        ss = sentences(line[1]); s = ss[0] if b['pick'] == 'first' else ss[-1] if b['pick'] == 'last' else next(x for x in ss if re.search(b['re'], x))
        b['text'] = s; b['tl'] = line[0]; b['full'] = line[1]
        L(f'§FILM_BEAT_TEXT beat {b["n"]} app said (take t={line[0]:.3f}) {json.dumps(line[1])} -> the beat speaks ONE sentence of it: {json.dumps(s)}')
    else: b['tl'] = ta; L(f'§FILM_BEAT_TEXT beat {b["n"]} narrator (storyboard, verbatim) {json.dumps(b["text"])}')
    if b.get('end'):
        te = beat_t(b['page'], b['n'], b['end'])
        if te is None: L(f'§FILM_BEAT_PLAN beat {b["n"]} REFUSED: no end event {b["end"]}'); sys.exit(2)
        b['te'] = te
# ── C. the voices (Kokoro, generated here; read from the beat table) ──
from kokoro_onnx import Kokoro
KD = os.path.expanduser('~/.local/share/film_narration/kokoro/'); KSR = 24000; KK = Kokoro(KD + 'kokoro-v1.0.onnx', KD + 'voices-v1.0.bin')
def trim(a, pad=0.06):
    n = len(a)
    while n > 0 and abs(a[n - 1]) < 0.01: n -= 1
    s = 0
    while s < n and abs(a[s]) < 0.01: s += 1
    return a[max(0, s - int(0.03 * KSR)):min(len(a), n + int(pad * KSR))]
VOX = f'{WORK}/vox'; os.makedirs(VOX, exist_ok=True)
import hashlib
def voice(key, text, who):
    p = f'{VOX}/{key}_{hashlib.sha1((who + "|" + text).encode()).hexdigest()[:10]}.wav'   # keyed by the TEXT: a changed sentence never reuses an old clip
    if not os.path.exists(p):
        a, sr = KK.create(text, voice=('af_heart' if who == 'app' else 'am_michael'), speed=1.0, lang='en-us'); sf.write(p, trim(np.asarray(a, np.float32)), sr)
    a, sr = sf.read(p, dtype='float32'); return p, len(a) / sr
INVITE = ['Still on trial.', 'Testers are welcome.']; INVITE_ADDR = 'Please contact red1org@gmail.com'
for b in BEATS: b['wav'], b['vd'] = voice(f'beat{b["n"]}', b['text'], b['kind'])
inv_wav, inv_d = voice('invite', ' '.join(INVITE), 'narr')
for b in BEATS: L(f'§VOX beat {b["n"]} {b["kind"]} {b["vd"]:.2f}s {json.dumps(b["text"])}')
# ── D. the cut: each beat = a window of its page's take time, <= 6.0 s, long enough for its sentence ──
for b in BEATS:
    a0 = b['tl'] - b.get('pre', 0.5)
    want = max(b['vd'] + 0.9, (b['te'] + b.get('post', 0.8) - a0) if 'te' in b else 3.2, 5.5)   # at least 5.5 s of picture: the action around the sentence, not only the sentence
    d = min(MAXB, want); b['w'] = (a0, a0 + d); b['frames'] = int(round(d * FPS))
    L(f'§FILM_BEAT_CUT beat {b["n"]} page={b["page"]} take {a0:.3f}-{a0 + d:.3f}s = {d:.2f}s (<= {MAXB}) frames={b["frames"]} sentence={b["vd"]:.2f}s ' + ('OK' if d <= MAXB + 1e-6 and b['vd'] + 0.3 <= d else 'WRONG (the sentence does not fit)'))
    if b['vd'] + 0.3 > d: L(f'§FILM_BEAT_CUT REFUSED beat {b["n"]}: its sentence ({b["vd"]:.2f}s) does not fit {MAXB}s'); sys.exit(2)
# ── E. the presenter clips (option A: the owner's own, small frame) ──
PR = {}
for key, (clip, words) in film_cfg.PRES.items():
    d_ = f'{WORK}/pres_{key}'; shutil.rmtree(d_, ignore_errors=True); os.makedirs(d_)
    sh(['ffmpeg', '-v', 'error', '-y', '-i', clip, '-vf', f'fps={FPS},scale={film_cfg.PRES_W}:{film_cfg.PRES_H}', f'{d_}/%04d.png'])
    n_ = len(glob.glob(f'{d_}/*.png')); PR[key] = {'clip': clip, 'words': words, 'dir': d_, 'n': n_, 'frames': film_cfg.PRES_HOLD + n_ + film_cfg.PRES_TAIL[key]}
    L(f'§FILM_PRESENTER {key} clip_frames={n_} card frames={PR[key]["frames"]}')
OP_N, CL_N = PR['open']['frames'], PR['close']['frames']; INV_N = int(round((inv_d + 2.2) * FPS))
# ── F. the glasses pane: per page, the stand-in adapter's pushes ──
PUSH = {'h': [], 'g': []}
for l in TL:
    m = re.match(r'§FILM_GLASSES push (\{.*\})$', l['text'])
    if m and l.get('page') in PUSH: PUSH[l['page']].append((l['t'], json.loads(m.group(1))))
for pg in PUSH: L(f'§HUD_TIMELINE page={pg} glasses pushes received: {len(PUSH[pg])} kinds={sorted(set(SR.kind_of(c) for t, c in PUSH[pg]))}')
def cue_at(pg, t):
    c = None
    for tt, cc in PUSH[pg]:
        if tt <= t: c = cc
        else: break
    return c
LAG = float(os.environ.get('FILM_LAG', '0.35'))   # the screencast shows the page ~0.2-1.4 s late on this machine (PART 8 lag.py measured 0.3-1.4 s); the pane is drawn at t - LAG so it does not run ahead of the picture
L(f'§FILM_LAG the pane is drawn at take time t-{LAG:.2f}s (a fixed allowance, not measured for this take: stated)')
# ── G. the canvas ──
BG = (11, 15, 23); GOGGLE = (42, 57, 73)
def font(sz, bold=True):
    for pth in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',):
        if os.path.exists(pth): return ImageFont.truetype(pth, sz)
    return ImageFont.load_default()
SCR_W, SCR_H = 340, 736; PH_X, PH_Y = 130, 104; BEZ = 17
HA = ('OFFLINE MODE \u00b7 Protected from network intrusion', f'No server \u00b7 {OFF["blocked"] + OFF["nonlocal_responses"]} outside requests \u00b7 labels read as IDs only')
HB = ('WALK MODE ON \u00b7 QR/NFC/RFID ENABLED', '')
def header_img(lines):
    im = Image.new('RGB', (1920, 80), (150, 28, 22)); d = ImageDraw.Draw(im); f = font(38); f2 = font(22, False); t, s = lines
    tw = d.textlength(t, font=f); sw = d.textlength(s, font=f2) if s else 0; total = tw + (36 + sw if s else 0); x = (1920 - total) / 2
    d.text((x, 18), t, font=f, fill=(255, 255, 255))
    if s: d.text((x + tw + 36, 31), s, font=f2, fill=(255, 226, 220))
    return im
HIMG = {'A': header_img(HA), 'B': header_img(HB)}
for k_, im_ in HIMG.items(): im_.save(f'{WORK}/hdr_{k_}.png')   # the film witness reads the header back against these (H2)
def header_at(i):   # A 2 s, 1 s morph, B 2 s, 1 s morph, ... (H2): returns (image, state)
    t = i / FPS; c = t % 6.0
    if c < 2.0: return HIMG['A'], 'A'
    if c < 3.0: return Image.blend(HIMG['A'], HIMG['B'], c - 2.0), 'AB'
    if c < 5.0: return HIMG['B'], 'B'
    return Image.blend(HIMG['B'], HIMG['A'], c - 5.0), 'BA'
def base_canvas():
    im = Image.new('RGB', (1920, 1080), BG); d = ImageDraw.Draw(im)
    d.rounded_rectangle([PH_X - BEZ, PH_Y - BEZ, PH_X + SCR_W + BEZ, PH_Y + SCR_H + BEZ], radius=46, fill=(30, 34, 42), outline=(70, 78, 92), width=3)
    d.ellipse([PH_X + SCR_W // 2 - 5, PH_Y - 12, PH_X + SCR_W // 2 + 5, PH_Y - 2], fill=(12, 14, 18))
    x0, y0, x1, y1 = SR.PANE; d.rounded_rectangle([x0 - 12, y0 - 12, x1 + 12, y1 + 12], radius=162, fill=SR.RIM); return im
BASE = base_canvas(); LMASK = SR.lens_mask(); SMASK = Image.new('L', (SCR_W * 2, SCR_H * 2), 0); ImageDraw.Draw(SMASK).rounded_rectangle([0, 0, SCR_W * 2 - 1, SCR_H * 2 - 1], radius=56, fill=255); SMASK = SMASK.resize((SCR_W, SCR_H), Image.LANCZOS)
PLACE = {'h': 'Site \u00b7 HHS Office', 'g': 'Warehouse \u00b7 GardenWorld'}
def compose(fr_png, cue, b, gi):
    im = BASE.copy(); scr = Image.open(fr_png).convert('RGB').resize((SCR_W, SCR_H), Image.LANCZOS); im.paste(scr, (PH_X, PH_Y), SMASK); im.paste(SR.render_pane(cue), (SR.PANE[0], SR.PANE[1]), LMASK)
    hd, _ = header_at(gi); im.paste(hd, (0, 0)); d = ImageDraw.Draw(im)
    d.text((SR.PANE[0], SR.PANE[3] + 24), b['step'] + '  \u00b7  ' + PLACE[b['page']], font=font(30), fill=(125, 211, 252))
    if b.get('sim'): d.text((PH_X - BEZ, PH_Y + SCR_H + BEZ + 8), b['sim'], font=font(17, False), fill=(190, 200, 214))
    if b.get('decision'): DEC = b['decision_text']; f = font(34); tw = d.textlength(DEC, font=f); d.rounded_rectangle([SR.PANE[0], SR.PANE[3] + 70, SR.PANE[0] + tw + 40, SR.PANE[3] + 124], radius=14, fill=(32, 44, 64)); d.text((SR.PANE[0] + 20, SR.PANE[3] + 77), DEC, font=f, fill=(255, 255, 255))
    if b.get('depth'): d.text((SR.PANE[0] + 640, SR.PANE[3] + 24), 'In depth: ' + b['depth'], font=font(26, False), fill=(159, 184, 214))
    return im
# beat 10's DECISION line: read from the take (the offer the person said yes to + the discipline shown)
b10 = next(b for b in BEATS if b['n'] == 10)
off10 = [json.loads(m.group(1)) for l in TL if l.get('page') == 'h' and l['t'] < b10['ta'] for m in [re.match(r'§FILM_TTS start (".*") dur=', l['text'])] if m and re.match(r'^Do you want to see the .+ here\?$', json.loads(m.group(1)))]
if not off10: L('§FILM_BEAT_PLAN beat 10 REFUSED: no discipline offer in the take'); sys.exit(2)
b10['decision_text'] = 'Stopping to work: yes \u00b7 ' + re.match(r'^Do you want to see the (.+) here\?$', off10[-1]).group(1)
L(f'§FILM_BEAT_TEXT beat 10 decision line (from the take: {json.dumps(off10[-1])}) -> {json.dumps(b10["decision_text"])}')
# ── H. the footage frames: each beat's window from its page's screencast, composed ──
shutil.rmtree(f'{WORK}/c', ignore_errors=True); os.makedirs(f'{WORK}/c'); FR = []; gi = 0; prevk = 'x'
for b in BEATS:
    tmp = f'{WORK}/_b{b["n"]}'; shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    sh(['ffmpeg', '-v', 'error', '-y', '-ss', f'{VT[b["page"]](b["w"][0]):.3f}', '-i', VID[b['page']], '-frames:v', str(b['frames']), '-vf', f'fps={FPS}', f'{tmp}/%04d.png'])
    got = sorted(glob.glob(f'{tmp}/*.png'))
    if len(got) != b['frames']: L(f'§FILM_FOOTAGE beat {b["n"]} frames={len(got)} expected={b["frames"]} MISMATCH'); sys.exit(1)
    b['f0'] = gi
    for k, f in enumerate(got):
        tt = b['w'][0] + k / FPS; cue = cue_at(b['page'], tt - LAG); kk = (b['page'],) + ((SR.key_of(cue),) if cue else (None,))
        compose(f, cue, b, gi).save(f'{WORK}/c/{TR_N + gi + 1:04d}.png', compress_level=1)
        FR.append({'frame': gi, 'beat': b['n'], 'page': b['page'], 'take_t': round(tt, 4), 'cue': cue, 'header': header_at(gi)[1]})
        if kk != prevk: SLOG.write(f'§SPECS_DRAW footage_frame={gi} beat={b["n"]} page={b["page"]} take_t={tt:.3f} cue={json.dumps(cue)}\n'); prevk = kk
        gi += 1
    shutil.rmtree(tmp, ignore_errors=True)
N = gi; json.dump(FR, open(f'{WORK}/frames.json', 'w')); SLOG.flush()
json.dump([{k: v for k, v in b.items() if k not in ('re',)} for b in BEATS], open(f'{WORK}/beats.json', 'w'))
L(f'§FILM_FOOTAGE beats={len(BEATS)} frames={N} = {N / FPS:.2f}s ' + ' '.join(f'[{b["n"]}:{b["page"]} {b["frames"]}f]' for b in BEATS))
# transition: the intro's lens becomes the specs pane, the stage fades in
def ease(p): return p * p * (3 - 2 * p)
first = Image.open(f'{WORK}/c/{TR_N + 1:04d}.png').convert('RGB')
for i in range(TR_N):
    p = ease((i + 1) / TR_N); im = Image.new('RGB', (1920, 1080), tuple(int(GOGGLE[j] + (BG[j] - GOGGLE[j]) * p) for j in range(3))); d = ImageDraw.Draw(im)
    r0 = (-330, 84, 1752, 1410); r1 = (SR.PANE[0] - 12, SR.PANE[1] - 12, SR.PANE[2] + 12, SR.PANE[3] + 12); rr = [r0[j] + (r1[j] - r0[j]) * p for j in range(4)]
    d.rounded_rectangle(rr, radius=330 + (162 - 330) * p, fill=tuple(int(SR.LENS0[j] + (SR.LENS[j] - SR.LENS0[j]) * p) for j in range(3)))
    Image.blend(im, first, p * p).save(f'{WORK}/c/{i + 1:04d}.png', compress_level=1)
# ── I. the cards: cover (+ the presenter opening), invitation, last card (+ the presenter closing) ──
def col(hexc, a): h = hexc.lstrip('#'); r, g, b_ = [int(h[k:k + 2], 16) for k in (0, 2, 4)]; return tuple(int(BG[j] + (c - BG[j]) * a) for j, c in enumerate((r, g, b_)))
def wrap(d, text, f, width):
    out, cur = [], ''
    for w in text.split(' '):
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= width: cur = t
        else: out.append(cur); cur = w
    return out + [cur]
PMASK = Image.new('L', (film_cfg.PRES_W * 2, film_cfg.PRES_H * 2), 0); ImageDraw.Draw(PMASK).rounded_rectangle([0, 0, film_cfg.PRES_W * 2 - 1, film_cfg.PRES_H * 2 - 1], radius=44, fill=255); PMASK = PMASK.resize((film_cfg.PRES_W, film_cfg.PRES_H), Image.LANCZOS)
LAST = json.load(open(f'{WORK}/last_card.json')) if os.path.exists(f'{WORK}/last_card.json') else None
if not LAST: L('§FILM_CARD REFUSED: <work>/last_card.json (prior art · credentials · costs, written from the witness logs by make_film_scan.sh) is missing'); sys.exit(2)
def card(key, i, total):
    fade = min(1.0, (i + 1) / 5) * min(1.0, (total - i) / 5); im = Image.new('RGB', (1920, 1080), BG); d = ImageDraw.Draw(im); X = 120
    if key == 'open':   # the two-colour cover card
        d.text((X, 300), 'BIM OOTB \u00b7 SITE STREAM', font=font(40), fill=col('#FF6B78', fade)); d.text((X, 370), 'Scan. Tap. Pass.', font=font(120), fill=col('#F3EEE8', fade))
        d.text((X, 540), 'QR, NFC and RFID \u2014 the model knows where you are, offline', font=font(44, False), fill=col('#dbe7f5', fade))
    elif key == 'invite':
        d.text((X, 380), INVITE[0], font=font(96), fill=col('#F3EEE8', fade)); d.text((X, 520), INVITE[1], font=font(64), fill=col('#dbe7f5', fade)); d.text((X, 640), INVITE_ADDR, font=font(48, False), fill=col('#7dd3fc', fade)); return im
    else:
        y = 70; d.text((X, y), 'Scan. Tap. Pass.', font=font(54), fill=col('#F3EEE8', fade)); y += 84
        for head, items in LAST['sections']:
            d.text((X, y), head, font=font(24), fill=col('#FF6B78', fade)); y += 34
            for it in items:
                for l2 in wrap(d, it, font(21, False), 1380): d.text((X + 24, y), l2, font=font(21, False), fill=col('#cfdcec', fade)); y += 28
            y += 10
        if y > 1050: L(f'§FILM_CARD last card overflows (y={y})'); sys.exit(2)
    p = PR[key]; j = max(0, min(p['n'] - 1, i - film_cfg.PRES_HOLD)); face = Image.open(f"{p['dir']}/{j + 1:04d}.png").convert('RGB')
    x0, y0 = film_cfg.PRES_X, film_cfg.PRES_Y; d.rounded_rectangle([x0 - 4, y0 - 4, x0 + film_cfg.PRES_W + 3, y0 + film_cfg.PRES_H + 3], radius=26, fill=(70, 78, 92)); im.paste(face, (x0, y0), PMASK)
    return im
for key, nm, n_ in (('open', 'card_open', OP_N), ('invite', 'card_invite', INV_N), ('close', 'card_close', CL_N)):
    shutil.rmtree(f'{WORK}/{nm}', ignore_errors=True); os.makedirs(f'{WORK}/{nm}')
    for i in range(n_): card(key, i, n_).save(f'{WORK}/{nm}/{i + 1:04d}.png', compress_level=1)
# ── J. silent video ──
sh(f'ffmpeg -v error -y -i {INTRO} -an -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/intro.mp4')
for nm, src in (('split', 'c'), ('open', 'card_open'), ('invite', 'card_invite'), ('close', 'card_close')): sh(f'ffmpeg -v error -y -framerate {FPS} -i {WORK}/{src}/%04d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/{nm}.mp4')
open(f'{WORK}/list.txt', 'w').write(''.join(f"file '{WORK}/{x}.mp4'\n" for x in ('open', 'intro', 'split', 'invite', 'close')))
sh(f'ffmpeg -v error -y -f concat -safe 0 -i {WORK}/list.txt -c copy {WORK}/silent.mp4')
cnt = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {WORK}/silent.mp4').strip().split()[0]); TOT = cnt / FPS
PLAN = OP_N + INTRO_N + TR_N + N + INV_N + CL_N
L(f'§FILM_FRAMES opening={OP_N} intro={INTRO_N} transition={TR_N} footage={N} invitation={INV_N} closing={CL_N} planned={PLAN} counted={cnt} seconds={TOT:.2f} {"OK" if cnt == PLAN else "MISMATCH"} · between the presenter clips {(INTRO_N + TR_N + N + INV_N) / FPS:.1f}s')
PH0 = (OP_N + INTRO_N + TR_N) / FPS; INV0 = PH0 + N / FPS; PRES_T = {'open': film_cfg.PRES_HOLD / FPS, 'close': (PLAN - CL_N + film_cfg.PRES_HOLD) / FPS}
# ── K. audio: the presenter clips' own audio, the intro clip's own audio, one sentence per beat, the invitation, a soft bed ──
total = int((TOT + 0.5) * ASR); voice_buf = np.zeros(total, np.float32)
def load(path):
    a, sr = sf.read(path, dtype='float32')
    if a.ndim > 1: a = a.mean(1)
    if sr != ASR: tmp = f'{WORK}/_rs.wav'; sf.write(tmp, a, sr); sh(f'ffmpeg -v error -y -i {tmp} -ar {ASR} -ac 1 {WORK}/_rs48.wav'); a, _ = sf.read(f'{WORK}/_rs48.wav', dtype='float32')
    return a
def put(a, t): s = int(round(t * ASR)); e = min(total, s + len(a)); voice_buf[s:e] += a[:e - s]
CUES = []
for b in BEATS:
    t = PH0 + b['f0'] / FPS + 0.25 + (max(0.0, b['tl'] - b['w'][0] + LAG - 0.25) if b['kind'] == 'app' else 0.0)
    t = min(t, PH0 + (b['f0'] + b['frames']) / FPS - b['vd'] - 0.1); put(load(b['wav']), t); CUES.append((t, b['kind'], b['text'], b['vd'], b['n']))
    L(f'§FILM_CUES beat {b["n"]} {b["kind"]} t={t:.2f}s end={t + b["vd"]:.2f}s inside the beat {PH0 + b["f0"] / FPS:.2f}-{PH0 + (b["f0"] + b["frames"]) / FPS:.2f}s ' + ('OK' if t >= PH0 + b['f0'] / FPS - 1e-6 and t + b['vd'] <= PH0 + (b['f0'] + b['frames']) / FPS + 1e-6 else 'WRONG') + ' ' + json.dumps(b['text']))
put(load(inv_wav), INV0 + 0.4); CUES.append((INV0 + 0.4, 'narr', ' '.join(INVITE), inv_d, 'invite'))
sh(f'ffmpeg -v error -y -i {INTRO} -vn -ac 1 -ar {ASR} {WORK}/intro_audio.wav'); ia, _ = sf.read(f'{WORK}/intro_audio.wav', dtype='float32'); put(ia, OP_N / FPS)
pres_spans = []
for key in ('open', 'close'):
    sh(f'ffmpeg -v error -y -i {PR[key]["clip"]} -vn -ac 1 -ar {ASR} {WORK}/pres_{key}.wav'); pa, _ = sf.read(f'{WORK}/pres_{key}.wav', dtype='float32'); put(pa, PRES_T[key]); pres_spans.append((PRES_T[key], PRES_T[key] + len(pa) / ASR))
    L(f'§FILM_PRESENTER {key} audio at {PRES_T[key]:.2f}s for {len(pa) / ASR:.2f}s (the clip\'s own)')
tt_ = np.arange(total) / ASR; pad = np.zeros(total)
for f, a_ in ((110.0, 1.0), (164.81, .7), (220.0, .6), (261.63, .45), (329.63, .35)):
    for dt in (-0.7, 0.7): pad += a_ * np.sin(2 * np.pi * (f + dt) * tt_ + f) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * tt_ + f))
pad = (pad / np.abs(pad).max()).astype(np.float32); pad *= np.clip(tt_ / 1.0, 0, 1) * np.clip((TOT - tt_) / 1.0, 0, 1)
for s0_, s1_ in pres_spans: pad *= 1 - 0.8 * np.clip((tt_ - (s0_ - 0.3)) / 0.3, 0, 1) * np.clip(((s1_ + 0.3) - tt_) / 0.3, 0, 1)
def lufs(x):
    sf.write(f'{WORK}/_l.wav', x, ASR); o = sh(f'ffmpeg -nostats -i {WORK}/_l.wav -af ebur128=peak=true -f null -'); mm = re.findall(r'I:\s+(-?[\d.]+) LUFS', o); return float(mm[-1]) if mm else None
li = lufs(voice_buf); dlg = voice_buf * 10 ** ((-16 - li) / 20); mix = dlg + pad * 10 ** ((-16 - 17 - lufs(pad)) / 20); mix *= 0.9 / max(1e-6, np.abs(mix).max()); sf.write(f'{WORK}/audio_raw.wav', mix, ASR)
I0 = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', sh(f'ffmpeg -nostats -i {WORK}/audio_raw.wav -af ebur128=peak=true -f null -'))[-1])
sh(f'ffmpeg -v error -y -i {WORK}/audio_raw.wav -af "volume={-16 - I0:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=disabled" -ar {ASR} {WORK}/audio.wav')
a2, _ = sf.read(f'{WORK}/audio.wav', dtype='float32'); li2 = lufs(a2.mean(1) if a2.ndim > 1 else a2); pk2 = float(np.abs(a2).max())
L(f'§FILM_LEVELS raw_I={I0:.2f}LUFS -> final I={li2:.1f}LUFS peak={pk2:.3f} {"OK" if abs(li2 + 16) < 1.5 and pk2 <= 0.9 else "OFF-TARGET"}')
# ── L. captions: the one sentence of each beat (the app's in one colour, the narrator's in another), the presenter's confirmed words, the intro's own line ──
def ts(x): return f'{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}'
head = '''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: App,DejaVu Sans,40,&H00FFFFFF,&H00B8A89A,&H00201208,&H80000000,-1,0,0,0,100,100,0,0,1,3,0,2,600,80,96,1
Style: Narr,DejaVu Sans,38,&H00F5E6D7,&H00B8A89A,&H00201208,&H80000000,0,-1,0,0,100,100,0,0,1,3,0,2,600,80,96,1
Style: Pres,DejaVu Sans,40,&H00FFFFFF,&H00B8A89A,&H00201208,&H80000000,-1,0,0,0,100,100,0,0,1,3,0,2,140,140,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
ev = []; texts = []
for t, kind, txt, d, n in CUES:
    words = txt.split(); tot = sum(max(1, len(w)) for w in words); ks = ''.join(f'{{\\k{max(1, int(round(d * 100 * max(1, len(w)) / tot)))}}}{w} ' for w in words).strip()
    lab = '{\\fs26\\c&HFCD37D&}THE APP{\\r}\\N' if kind == 'app' else ''
    ev.append(f'Dialogue: 0,{ts(t)},{ts(t + d + 0.4)},{"App" if kind == "app" else "Narr"},,0,0,0,,{lab}{ks}'); texts.append(txt)
ic0, ic1 = OP_N / FPS + film_cfg.INTRO_CAP[0], OP_N / FPS + film_cfg.INTRO_CAP[1]; ev.append(f'Dialogue: 0,{ts(ic0)},{ts(ic1)},Pres,,0,0,0,,{film_cfg.INTRO_LINE}'); texts.append(film_cfg.INTRO_LINE)
for key, (s0_, s1_) in zip(('open', 'close'), pres_spans):
    ws_ = PR[key]['words']; cut = ws_.index('. ', len(ws_) // 3) + 1 if '. ' in ws_[len(ws_) // 3:] else len(ws_); parts = [x for x in (ws_[:cut].strip(), ws_[cut:].strip()) if x]; tot_ = sum(len(x) for x in parts); at = s0_
    for x in parts: dur_ = (s1_ - s0_) * len(x) / tot_; ev.append(f'Dialogue: 0,{ts(at)},{ts(at + dur_)},Pres,,0,0,0,,{x}'); at += dur_
    texts.append(PR[key]['words'])
open(f'{WORK}/captions.ass', 'w').write(head + '\n'.join(ev) + '\n'); json.dump(texts, open(f'{WORK}/caption_texts.json', 'w')); L(f'§FILM_CAPTIONS events={len(ev)}')
json.dump({'FPS': FPS, 'OP_N': OP_N, 'INTRO_N': INTRO_N, 'TR_N': TR_N, 'N': N, 'INV_N': INV_N, 'CL_N': CL_N, 'PH0': PH0, 'PRES_T': PRES_T, 'pres_n': {k: PR[k]['n'] for k in PR}, 'offline': OFF, 'scr': [PH_X, PH_Y, SCR_W, SCR_H], 'pane': list(SR.PANE), 'LAG': LAG, 'cues': CUES}, open(f'{WORK}/layout.json', 'w'))
if os.path.exists(OUT): L(f'§FILM_BUILD refuses to overwrite {OUT}'); sys.exit(1)
sh(f'ffmpeg -v error -y -i {WORK}/silent.mp4 -i {WORK}/audio.wav -vf "ass={WORK}/captions.ass" -map 0:v -map 1:a -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -fps_mode passthrough -c:a aac -b:a 192k -shortest {OUT}')
fr = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {OUT}').strip().split()[0])
L(f'§FILM_OUT {OUT} frames={fr} planned={cnt} {"OK" if fr == cnt else "MISMATCH"}')
