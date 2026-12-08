# ⚠ DO NOT REMOVE — Scope: assemble the film "Walk There" (prompts/FILM_NL_TALKBOX.md PART 8) from ONE take (take_walk.js), the voices (film_erp_talk_desktop/voices.py) and the 7 s intro clip.
#   Everything timed here is read from <take>/take_lines.json (the page's own § lines, page-clock seconds since the footage start). READ <work>/build.log AFTER EVERY RUN — the exit code is not evidence.
#   Issues this proves or disproves: (1) the footage starts exactly where the take says (magenta sync marker -> §FILM_SYNC_CHECK), (2) planned frames == counted (§FILM_FRAMES: intro 210 + transition + footage + closing),
#   (3) every voice cue lands inside the footage (§FILM_CUES), (4) every cut of dead time is a logged main-thread stall (§FILM_CUT), (5) levels (§FILM_LEVELS), (6) the specs pane draws, at EVERY footage frame, the cue the GLASSES ADAPTER had received (the last `§FILM_GLASSES push` line: the stand-in adapter registered through A.registerHudDevice; idle before the first push) at that frame's
#   take time (§SPECS_DRAW lines on every change; specs_frames.json = the per-frame record the film witness re-derives independently), (7) the OFFLINE header's number is the take's own §FILM_OFFLINE count and the build REFUSES if any request left the machine.
#   Film = [the 7.0 s intro clip, KEPT WITH ITS AUDIO] + [0.6 s transition: the dark lens becomes the specs pane] + [split: LEFT the phone (the real screencast, 390x844), RIGHT the specs MOCKUP, header box OFFLINE, captions band] + [1.5 s closing card].
# Run: <venv>/python build_walk.py <takeDir> <voicesDir> <workDir> <out.mp4>
import sys, os, re, json, subprocess, shutil, glob, struct, math
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import film_cfg, specs_render as SR
from PIL import Image, ImageDraw, ImageFont
FILM = 'W'; TAKE, VOX, WORK, OUT = [os.path.abspath(x) for x in sys.argv[1:5]]
FPS = 30; ASR = 48000; STALL_MIN = 1.0; KEEP = 0.12; THR = 0.25; INTRO = film_cfg.INTRO_AD; INTRO_N = 210; TR_N = 18
os.makedirs(WORK, exist_ok=True); LOGF = open(os.path.join(WORK, 'build.log'), 'w'); SLOG = open(os.path.join(WORK, 'specs_render.log'), 'w')
def L(m): print(m, flush=True); LOGF.write(m + '\n'); LOGF.flush()
def sh(cmd, **k):
    r = subprocess.run(cmd, shell=isinstance(cmd, str), capture_output=True, text=True, **k)
    if r.returncode: L('§FILM_BUILD FAIL ' + str(cmd)[:200] + '\n' + r.stderr[-800:]); sys.exit(1)
    return r.stdout + r.stderr
# ── 0b. the presenter clips: frames at the film rate, scaled to the small frame; the first frame is held 0.5 s (the clip starts on the first word) ──
PR = {}
for key, (clip, words) in film_cfg.PRES.items():
    d_ = f'{WORK}/pres_{key}'; shutil.rmtree(d_, ignore_errors=True); os.makedirs(d_)
    sh(['ffmpeg', '-v', 'error', '-y', '-i', clip, '-vf', f'fps={FPS},scale={film_cfg.PRES_W}:{film_cfg.PRES_H}', f'{d_}/%04d.png'])
    n_ = len(glob.glob(f'{d_}/*.png')); PR[key] = {'clip': clip, 'words': words, 'dir': d_, 'n': n_, 'frames': film_cfg.PRES_HOLD + n_ + film_cfg.PRES_TAIL[key]}
    L(f'§FILM_PRESENTER {key} clip_frames={n_} at {FPS} fps, card frames={PR[key]["frames"]} (hold {film_cfg.PRES_HOLD} + clip + tail {film_cfg.PRES_TAIL[key]}), frame {film_cfg.PRES_W}x{film_cfg.PRES_H} = {100 * film_cfg.PRES_W * film_cfg.PRES_H / (1920 * 1080):.1f} % of the picture')
OP_N, CL_N = PR['open']['frames'], PR['close']['frames']
TL = json.load(open(f'{TAKE}/take_lines.json')); VID = json.load(open(f'{TAKE}/video_path.json')); dur = json.load(open(f'{VOX}/durations.json')); clips = json.load(open(f'{VOX}/clips.json'))
tlog = open(f'{TAKE}/take.log').read()
# ── 0. the OFFLINE count: the take's own line; the build refuses if anything left the machine ──
mo = re.findall(r'§FILM_OFFLINE requests=(\d+) blocked=(\d+) local=(\d+) failed=(\d+) nonlocal_responses=(\d+)', tlog)
if not mo: L('§FILM_OFFLINE INCONCLUSIVE: the take logged no §FILM_OFFLINE count line'); sys.exit(2)
OFF = dict(zip(('requests', 'blocked', 'local', 'failed', 'nonlocal_responses'), map(int, mo[-1])))
L(f'§FILM_OFFLINE requests={OFF["requests"]} blocked={OFF["blocked"]} local={OFF["local"]} failed={OFF["failed"]} nonlocal_responses={OFF["nonlocal_responses"]} (read from the take)')
if OFF['blocked'] or OFF['nonlocal_responses']: L('§FILM_OFFLINE WRONG: a request tried to leave / left the machine; the film is NOT built'); sys.exit(3)
# ── A. sync: the magenta marker found in the screencast ──
def marks(page):
    d = {}
    for l in TL:
        m = re.match(r'§FILM_MARK (on|off|t0)$', l['text'])
        if m and l.get('page') == page: d[m.group(1)] = l['t']
    return d
mk = marks('v'); v = VID['v']
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'fps={FPS},format=rgb24,crop=1:1:5:5', '-f', 'rawvideo', '-'], capture_output=True).stdout
px = [struct.unpack('BBB', raw[i:i + 3]) for i in range(0, len(raw), 3)]; mag = [i for i, p in enumerate(px) if p[0] > 200 and p[1] < 80 and p[2] > 200]
if not mag: L('§FILM_SYNC_CHECK INCONCLUSIVE no magenta marker found in the screencast'); sys.exit(2)
v_on, v_off = mag[0] / FPS, (mag[-1] + 1) / FPS; span_v, span_t = v_off - v_on, mk['off'] - mk['on']
L(f'§FILM_SYNC_CHECK page=v video_on={v_on:.3f}s video_off={v_off:.3f}s (video span {span_v:.3f}s vs page span {span_t:.3f}s, diff {abs(span_v - span_t):.3f}s) ' + ('OK' if abs(span_v - span_t) <= 0.1 else 'WRONG'))
VT = lambda t: v_on + (t - mk['on'])   # take time -> screencast time
# ── B. the cues, the stalls, the pieces ──
cues = []
for l in TL:
    mm = re.match(r'§FILM_TTS start (".*") dur=([\d.]+)', l['text'])
    if mm and l['t'] >= 0: cues.append((l['t'], 'app', json.loads(mm.group(1)), float(mm.group(2))))
    mm = re.match(r'§FILM_WORKER say (".*") dur=([\d.]+)', l['text'])
    if mm and l['t'] >= 0: cues.append((l['t'], 'worker', json.loads(mm.group(1)), float(mm.group(2))))
cues.sort()
def real(c): return dur[c[2] if c[1] == 'app' else 'worker:' + c[2]]
stalls = []
for l in TL:
    m = re.match(r'§FILM_STALL from=(\d+) to=(\d+) ms=(\d+)', l['text'])
    if m and int(m.group(3)) / 1000 >= STALL_MIN and l.get('page') == 'v': stalls.append((l['t'] - int(m.group(3)) / 1000, l['t']))
_m_end = re.findall(r't=([\d.]+) §FILM_SHOT end of the footage', tlog)
t_end = float(_m_end[-1]) - 0.2 if _m_end else [l['t'] for l in TL if l['text'].startswith('§FILM_TTS end "You\'re welcome')][-1] + 2.5   # the footage runs to the end of the take: the picture lags the page by up to ~1.4 s, so the last sound must have its picture
a0, b0 = 0.0, t_end
def gray(ta, tb):
    n = int(round((tb - ta) * FPS)); r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{VT(ta):.3f}', '-i', v, '-frames:v', str(n), '-vf', f'fps={FPS},scale=96:54,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, 54, 96).astype(np.float32)
pieces = []; cutlog = []; cur = a0; st = sorted(s for s in stalls if s[1] > a0 and s[0] < b0)
if not st: pieces.append((a0, b0))
else:
    G = gray(a0, b0); d = np.abs(np.diff(G, axis=0)).mean(axis=(1, 2)); frozen = np.concatenate([[False], d <= THR]); i = 0; cuts = []
    while i < len(frozen):
        if not frozen[i]: i += 1; continue
        j = i
        while j + 1 < len(frozen) and frozen[j + 1]: j += 1
        r0, r1 = a0 + (i - 1) / FPS, a0 + (j + 1) / FPS
        for sa, sb in st:
            lo, hi = max(r0, sa) + KEEP, min(r1, sb)
            if hi - lo < 0.3: continue
            sub = [(lo, hi)]   # only SILENT time is cut: every stretch where a voice cue (its clip length + 0.15 s) plays stays
            for c in cues:
                s0, s1 = c[0] - 0.05, c[0] + real(c) + 0.15 + 1.6; nxt = []
                for x, y in sub:
                    if s1 <= x or s0 >= y: nxt.append((x, y))
                    else:
                        if s0 > x: nxt.append((x, s0))
                        if s1 < y: nxt.append((s1, y))
                sub = nxt
            for x, y in sub:
                if y - x >= 0.3: cuts.append((x, y, sb - sa))
        i = j + 1
    for lo, hi, sl in sorted(cuts):
        if lo < cur: continue
        pieces.append((cur, lo)); cutlog.append((lo, hi, sl)); cur = hi
    pieces.append((cur, b0))
for cs, ce, sl in cutlog: L(f'§FILM_CUT take {cs:.3f}-{ce:.3f}s ({ce - cs:.2f}s cut) = a frozen stretch of the screencast inside a logged stall of {sl:.2f}s; the first {KEEP:.2f}s of each such stretch are kept and no voice cue is ever inside a cut')
N = sum(int(round((b - a) * FPS)) for a, b in pieces); P = f'{WORK}/f'; shutil.rmtree(P, ignore_errors=True); os.makedirs(P); idx = 0; pmap = []
for a, b in pieces:
    n = int(round((b - a) * FPS)); tmp = f'{WORK}/_pc'; shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    sh(['ffmpeg', '-v', 'error', '-y', '-ss', f'{VT(a):.3f}', '-i', v, '-frames:v', str(n), '-vf', f'fps={FPS}', f'{tmp}/%04d.png'])
    got = sorted(glob.glob(f'{tmp}/*.png'))
    if len(got) != n: L(f'§FILM_FOOTAGE piece {a:.3f}-{b:.3f}s frames={len(got)} expected={n} MISMATCH'); sys.exit(1)
    for k, f in enumerate(got): os.rename(f, f'{P}/{idx + k + 1:04d}.png')
    pmap.append({'take_from': a, 'take_to': b, 'film_frame0': idx, 'frames': n}); idx += n
json.dump(pmap, open(f'{WORK}/pieces.json', 'w'))
L(f'§FILM_FOOTAGE pieces={len(pieces)} frames={idx} expected={N} {"OK" if idx == N else "MISMATCH"} ' + ' '.join(f'[{p["take_from"]:.2f}-{p["take_to"]:.2f}s @{p["film_frame0"]}]' for p in pmap))
def take_t(k):   # footage frame k (0-based) -> take time
    for p in pmap:
        if k < p['film_frame0'] + p['frames']: return p['take_from'] + (k - p['film_frame0']) / FPS
    return pmap[-1]['take_to']
def ftime(t):    # take time -> film seconds since the footage start (a time inside a cut collapses onto the end of the piece before it)
    for p in pmap:
        if t < p['take_from']: return p['film_frame0'] / FPS
        if t < p['take_to']: return (p['film_frame0'] + (t - p['take_from']) * FPS) / FPS
    return N / FPS
fsec = N / FPS; PH0 = (OP_N + INTRO_N + TR_N) / FPS
# ── C. the timelines: HCUE = the phone's own §HUD_CUE lines (what the phone overlay shows; only used to MEASURE the screencast latency below); CUE = the pushes the stand-in GLASSES adapter received (`§FILM_GLASSES push {cue json}`),
#      the ONLY source of what the specs pane draws: idle until the first push (none before the wearer's ready-"yes"), then the last push received ──
HCUE = [(0.0, None)]; CUE = [(0.0, None)]
for l in TL:
    if l.get('page') != 'v': continue
    m = re.match(r'§HUD_CUE arrowDeg=(\S+) distanceM=(\S+) dzM=\S+ label="([^"]*)" pose=(\w+) target=(\S+)', l['text'])
    if m: HCUE.append((l['t'], {'arrowDeg': float(m.group(1)), 'distanceM': float(m.group(2)), 'label': m.group(3), 'pose': m.group(4)}))
    elif l['text'].startswith('§HUD_CUE none'): HCUE.append((l['t'], None))
    m = re.match(r'§FILM_GLASSES push (\{.*\})$', l['text'])
    if m: j = json.loads(m.group(1)); CUE.append((l['t'], {'arrowDeg': float(j['arrowDeg']), 'distanceM': float(j['distanceM']), 'label': j['label'], 'pose': j.get('pose')}))
HCUE.sort(key=lambda x: x[0]); CUE.sort(key=lambda x: x[0])
# the screencast shows the page 0.2-0.4 s late (software GL paints in bursts): MEASURED here from the take as the delay between the first §HUD_CUE of the take and the first footage frame whose overlay region holds the overlay's green pixels;
#   the specs pane is drawn with the same latency so it moves WITH the phone, not ahead of it (the witness re-measures it and checks the phone overlay's text against the cue timeline around that lag)
import lag as LAGMOD
TAPS = [(l['t'], int(re.search(r'x=(\d+)', l['text']).group(1)), int(re.search(r'y=(\d+)', l['text']).group(1))) for l in TL if l['text'].startswith('§FILM_TAP') and l['t'] > 0]
LAGF, _pts = LAGMOD.measure(lambda k: f'{P}/{k + 1:04d}.png', N, take_t, HCUE, TAPS, L)
if LAGF is None: L(f'§FILM_LAG INCONCLUSIVE: only {len(_pts)} events could be located on the footage (need >= 8)'); sys.exit(2)
_ly = [p_[1] for p_ in _pts]; LAG = float(np.median(_ly))
L(f'§FILM_LAG screencast latency LAG(t): the median of the measured points within +-10 s of t ({len(_pts)} points kept), min {min(_ly):.3f} median {LAG:.3f} max {max(_ly):.3f} s; the specs pane is drawn at take time t-LAG(t), every voice cue and caption is placed at the footage time of t+LAG(t) (picture, pane and sound agree with the PICTURE)')
def cue_at(t):
    c = None
    for tt, cc in CUE:
        if tt <= t: c = cc
        else: break
    return c
L(f'§HUD_TIMELINE phone cues in the take: {len([1 for t, c in HCUE if c])} + {len([1 for t, c in HCUE if c is None]) - 1} clears; glasses pushes received: {len([1 for t, c in CUE if c])} (the specs pane is drawn from these; the first push at take {next((t for t, c in CUE if c), float("nan")):.3f}s)')
if len([1 for t, c in CUE if c]) == 0: L('§SPECS_DRAW INCONCLUSIVE: the glasses adapter received no push'); sys.exit(2)
# ── D. the canvas: stage, OFFLINE header, phone frame, specs pane ──
BG = (11, 15, 23); LENS_START = (15, 39, 28); GOGGLE = (42, 57, 73)
def font(sz, bold=True):
    for pth in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf'):
        if os.path.exists(pth): return ImageFont.truetype(pth, sz)
    return ImageFont.load_default()
SCR_W, SCR_H = 340, 736; PH_X, PH_Y = 130, 94; BEZ = 17   # the phone's screen on the canvas (390x844 scaled by 0.872); bezel around it
HEAD_TXT = 'OFFLINE'; HEAD_SUB = f'network cut \u00b7 every outside request blocked \u00b7 {OFF["nonlocal_responses"] + OFF["blocked"]} requests left this computer'
def header(y_off=0):
    im = Image.new('RGB', (1920, 70), (150, 28, 22)); d = ImageDraw.Draw(im); f = font(40); f2 = font(22, False); tw = d.textlength(HEAD_TXT, font=f); sw = d.textlength(HEAD_SUB, font=f2); total = 44 + tw + 36 + sw; x = (1920 - total) / 2
    d.ellipse([x, 17, x + 34, 51], outline=(255, 255, 255), width=4); d.line([x + 6, 45, x + 28, 23], fill=(255, 255, 255), width=4)   # a crossed circle: no network
    d.text((x + 44, 10), HEAD_TXT, font=f, fill=(255, 255, 255)); d.text((x + 44 + tw + 36, 23), HEAD_SUB, font=f2, fill=(255, 226, 220)); return im
def base_canvas(pane_fill=SR.LENS):
    im = Image.new('RGB', (1920, 1080), BG); d = ImageDraw.Draw(im)
    d.rounded_rectangle([PH_X - BEZ, PH_Y - BEZ, PH_X + SCR_W + BEZ, PH_Y + SCR_H + BEZ], radius=46, fill=(30, 34, 42), outline=(70, 78, 92), width=3)   # the phone
    d.ellipse([PH_X + SCR_W // 2 - 5, PH_Y - 12, PH_X + SCR_W // 2 + 5, PH_Y - 2], fill=(12, 14, 18))
    x0, y0, x1, y1 = SR.PANE; d.rounded_rectangle([x0 - 12, y0 - 12, x1 + 12, y1 + 12], radius=162, fill=SR.RIM)   # the lens rim = the goggles' frame colour of the intro
    return im
BASE = base_canvas(); BASE.paste(header(), (0, 0)); LMASK = SR.lens_mask(); SMASK = Image.new('L', (SCR_W * 2, SCR_H * 2), 0); ImageDraw.Draw(SMASK).rounded_rectangle([0, 0, SCR_W * 2 - 1, SCR_H * 2 - 1], radius=56, fill=255); SMASK = SMASK.resize((SCR_W, SCR_H), Image.LANCZOS)
def compose(fr_png, cue):
    im = BASE.copy(); scr = Image.open(fr_png).convert('RGB').resize((SCR_W, SCR_H), Image.LANCZOS); im.paste(scr, (PH_X, PH_Y), SMASK); im.paste(SR.render_pane(cue), (SR.PANE[0], SR.PANE[1]), LMASK); return im
shutil.rmtree(f'{WORK}/c', ignore_errors=True); os.makedirs(f'{WORK}/c'); frames = []; prev = 'x'
for k in range(N):
    tt = take_t(k); cue = cue_at(tt - LAGF(tt)); key = SR.key_of(cue)
    compose(f'{P}/{k + 1:04d}.png', cue).save(f'{WORK}/c/{TR_N + k + 1:04d}.png', compress_level=1)
    frames.append({'frame': k, 'take_t': round(tt, 4), 'cue_t': round(tt - LAGF(tt), 4), 'cue': None if cue is None else {'arrowDeg': key[0], 'distanceM': key[1], 'label': key[2]}})
    if key != prev: SLOG.write(f'§SPECS_DRAW footage_frame={k} take_t={tt:.3f} ' + ('cue=None (idle pane)' if cue is None else f'arrowDeg={key[0]} distanceM={key[1]} label="{key[2]}"') + '\n'); prev = key
json.dump(frames, open(f'{WORK}/specs_frames.json', 'w')); SLOG.flush()
L(f'§SPECS_DRAW frames={N} drawn from {len(set(json.dumps(f["cue"]) for f in frames))} distinct cue states (see specs_render.log; the film witness re-derives each frame\'s cue from the take)')
# transition: the lens of the intro's last frame becomes the specs pane (a rounded rect interpolated), the stage fades in, the header slides down, the phone appears
def ease(p): return p * p * (3 - 2 * p)
first = Image.open(f'{P}/0001.png').convert('RGB').resize((SCR_W, SCR_H), Image.LANCZOS)
for i in range(TR_N):
    p = ease((i + 1) / TR_N); im = Image.new('RGB', (1920, 1080), tuple(int(GOGGLE[j] + (BG[j] - GOGGLE[j]) * p) for j in range(3))); d = ImageDraw.Draw(im)
    r0 = (-330, 84, 1752, 1410); r1 = (SR.PANE[0] - 12, SR.PANE[1] - 12, SR.PANE[2] + 12, SR.PANE[3] + 12); rr = [r0[j] + (r1[j] - r0[j]) * p for j in range(4)]; rad = 330 + (162 - 330) * p
    d.rounded_rectangle(rr, radius=rad, fill=tuple(int(SR.LENS0[j] + (SR.LENS[j] - SR.LENS0[j]) * p) for j in range(3)), outline=tuple(int(GOGGLE[j] + (SR.RIM[j] - GOGGLE[j]) * p) for j in range(3)), width=12 if p > 0.5 else 0)
    ov = BASE.copy(); ov.paste(first, (PH_X, PH_Y), SMASK); box = (PH_X - BEZ - 4, PH_Y - BEZ - 4, PH_X + SCR_W + BEZ + 4, PH_Y + SCR_H + BEZ + 4)
    im.paste(Image.blend(im.crop(box), ov.crop(box), p), box[:2]); hd = header(); im.paste(hd, (0, int(-70 * (1 - p))))
    im.save(f'{WORK}/c/{i + 1:04d}.png', compress_level=1)
# ── E. the two cards, each with the presenter in the small frame ──
BG2 = BG
def col(hexc, a): h = hexc.lstrip('#'); r, g, b = [int(h[k:k + 2], 16) for k in (0, 2, 4)]; return tuple(int(BG[j] + (c - BG[j]) * a) for j, c in enumerate((r, g, b)))
def wrap(d, text, f, width):
    out, cur = [], ''
    for w in text.split(' '):
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= width: cur = t
        else: out.append(cur); cur = w
    return out + [cur]
PMASK = Image.new('L', (film_cfg.PRES_W * 2, film_cfg.PRES_H * 2), 0); ImageDraw.Draw(PMASK).rounded_rectangle([0, 0, film_cfg.PRES_W * 2 - 1, film_cfg.PRES_H * 2 - 1], radius=44, fill=255); PMASK = PMASK.resize((film_cfg.PRES_W, film_cfg.PRES_H), Image.LANCZOS)
def card(key, i, total):
    t = i / FPS; fade = min(1.0, (i + 1) / 5) * min(1.0, (total - i) / 5); im = Image.new('RGB', (1920, 1080), BG); d = ImageDraw.Draw(im); X = 120
    if key == 'open':
        oc = film_cfg.OPEN_CARD; d.text((X, 300), oc[0], font=font(110), fill=col('#F3EEE8', fade)); y = 500
        for ln in oc[1:]: d.ellipse([X, y + 18, X + 16, y + 34], fill=col('#7dd3fc', fade)); d.text((X + 44, y), ln, font=font(44, False), fill=col('#dbe7f5', fade)); y += 84
    else:
        CLOSE = film_cfg.closing(FILM); d.text((X, 250), CLOSE[0], font=font(76), fill=col('#F3EEE8', fade)); y = 380
        for l2 in wrap(d, CLOSE[1], font(36), 1300): d.text((X, y), l2, font=font(36), fill=col('#7dd3fc', fade)); y += 48
        y += 60
        for ln in CLOSE[2:]:
            for l2 in wrap(d, ln, font(28, False), 1300): d.text((X, y), l2, font=font(28, False), fill=col('#9fb8d6', fade)); y += 40
            y += 22
    p = PR[key]; j = max(0, min(p['n'] - 1, i - film_cfg.PRES_HOLD)); face = Image.open(f"{p['dir']}/{j + 1:04d}.png").convert('RGB')
    x0, y0 = film_cfg.PRES_X, film_cfg.PRES_Y; d.rounded_rectangle([x0 - 4, y0 - 4, x0 + film_cfg.PRES_W + 3, y0 + film_cfg.PRES_H + 3], radius=26, fill=(70, 78, 92)); im.paste(face, (x0, y0), PMASK)
    return im
for key, nm in (('open', 'card_open'), ('close', 'card_close')):
    shutil.rmtree(f'{WORK}/{nm}', ignore_errors=True); os.makedirs(f'{WORK}/{nm}')
    for i in range(PR[key]['frames']): card(key, i, PR[key]['frames']).save(f'{WORK}/{nm}/{i + 1:04d}.png', compress_level=1)
# ── F. silent video: the intro clip (audio stripped here, kept in the mix), transition + footage, closing ──
sh(f'ffmpeg -v error -y -i {INTRO} -an -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/intro.mp4')
sh(f'ffmpeg -v error -y -framerate {FPS} -i {WORK}/c/%04d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/split.mp4')
sh(f'ffmpeg -v error -y -framerate {FPS} -i {WORK}/card_open/%04d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/open.mp4')
sh(f'ffmpeg -v error -y -framerate {FPS} -i {WORK}/card_close/%04d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/close.mp4')
open(f'{WORK}/list.txt', 'w').write(''.join(f"file '{WORK}/{x}.mp4'\n" for x in ('open', 'intro', 'split', 'close')))
sh(f'ffmpeg -v error -y -f concat -safe 0 -i {WORK}/list.txt -c copy {WORK}/silent.mp4')
cnt = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {WORK}/silent.mp4').strip().split()[0]); TOT = cnt / FPS
L(f'§FILM_FRAMES opening={OP_N} intro={INTRO_N} transition={TR_N} footage={N} closing={CL_N} planned={OP_N + INTRO_N + TR_N + N + CL_N} counted={cnt} seconds={TOT:.2f} {"OK" if cnt == OP_N + INTRO_N + TR_N + N + CL_N else "MISMATCH"}')
PRES_T = {'open': film_cfg.PRES_HOLD / FPS, 'close': (OP_N + INTRO_N + TR_N + N + film_cfg.PRES_HOLD) / FPS}
json.dump({'LAG': LAG, 'FPS': FPS, 'OP_N': OP_N, 'PRES_T': PRES_T, 'pres_n': {k: PR[k]['n'] for k in PR}, 'INTRO_N': INTRO_N, 'TR_N': TR_N, 'N': N, 'CL_N': CL_N, 'PH0': PH0, 'offline': OFF, 'header_sub': HEAD_SUB, 'scr': [PH_X, PH_Y, SCR_W, SCR_H], 'pane': list(SR.PANE)}, open(f'{WORK}/layout.json', 'w'))
# ── G. cues -> film time ──
fc = []; prev_end = 0.0
for c in cues:
    ft = PH0 + ftime(min(c[0] + LAGF(c[0]), pmap[-1]['take_to']))   # the sound is placed where the PICTURE shows the event (the page clock + the screencast latency)
    if ft < prev_end - 0.001: L(f'§FILM_RETIME shifted {c[1]} cue "{c[2]}" from {ft:.2f}s to {prev_end:.2f}s (its start fell inside a cut; it waits for the cue before it)'); ft = prev_end
    fc.append((ft, c[1], c[2], real(c))); prev_end = ft + real(c)
for c in [c for c in fc if c[0] >= PH0 + fsec - 0.02]: fc.remove(c); L(f'§FILM_RETIME not in the film: {c[1]} cue "{c[2]}" starts at {c[0]:.2f}s, at / after the end of the footage ({PH0 + fsec:.2f}s)')
for c in [c for c in fc if c[0] + c[3] > PH0 + fsec + 0.05]: L(f'§FILM_RETIME dropped {c[1]} cue "{c[2]}" at {c[0]:.2f}s (it would run past the end of the footage)'); fc.remove(c)
for t, kind, txt, d in fc: L(f'§FILM_CUES {kind} t={t:.2f}s end={t + d:.2f}s clip={d:.3f}s (take used {[c for c in cues if c[1] == kind and c[2] == txt][0][3]:.3f}s) OK {json.dumps(txt)}')
for a, b in zip(fc, fc[1:]):
    if b[0] < a[0] + a[3] - 0.01: L(f'§FILM_CUES OVERLAP {a[2]!r} / {b[2]!r}')
# ── H. audio: the intro clip's own audio (it voices "Help me!"), the cues, a soft bed ──
sh(f'ffmpeg -v error -y -i {INTRO} -vn -ac 1 -ar {ASR} {WORK}/intro_audio.wav'); ia, _ = sf.read(f'{WORK}/intro_audio.wav', dtype='float32'); on_ = np.where(np.abs(ia) > 0.02)[0]
if not len(on_): L('§FILM_CUES INTRO INCONCLUSIVE: the intro clip has no audio above 0.02'); sys.exit(2)
i_on, i_off = OP_N / FPS + on_[0] / ASR, OP_N / FPS + on_[-1] / ASR + 0.02; L(f'§FILM_CUES worker t={i_on:.2f}s end={i_off:.2f}s clip={i_off - i_on:.3f}s (take used {i_off - i_on:.3f}s) OK {json.dumps(film_cfg.INTRO_LINE)}'); L('§FILM_INTRO the line above is the intro clip\'s own line, found in the clip\'s own audio (not a line of the take)')
def load(path):
    a, sr = sf.read(path, dtype='float32')
    if a.ndim > 1: a = a.mean(1)
    if sr != ASR:
        tmp = f'{WORK}/_rs.wav'; sf.write(tmp, a, sr); sh(f'ffmpeg -v error -y -i {tmp} -ar {ASR} -ac 1 {WORK}/_rs48.wav'); a, _ = sf.read(f'{WORK}/_rs48.wav', dtype='float32')
    return a
total = int((TOT + 0.5) * ASR); voice = np.zeros(total, np.float32)
def put(buf, a, t):
    s = int(round(t * ASR)); e = min(total, s + len(a)); buf[s:e] += a[:e - s]
ca = {t: i for i, t in enumerate(clips['app'])}; cw = {t: i for i, t in enumerate(clips['worker'])}
for t, kind, txt, d in fc: put(voice, load(f'{VOX}/{"app_%d" % ca[txt] if kind == "app" else "worker_%d" % cw[txt]}.wav'), t)
tt_ = np.arange(total) / ASR; pad = np.zeros(total)
for f, a_ in ((110.0, 1.0), (164.81, .7), (220.0, .6), (261.63, .45), (329.63, .35)):
    for dt in (-0.7, 0.7): pad += a_ * np.sin(2 * np.pi * (f + dt) * tt_ + f) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * tt_ + f))
pad = (pad / np.abs(pad).max()).astype(np.float32); pad *= np.clip(tt_ / 1.0, 0, 1) * np.clip((TOT - tt_) / 1.0, 0, 1)
pad *= 1 - 0.7 * np.clip((tt_ - PH0) / 0.4, 0, 1) * np.clip((PH0 + fsec - tt_) / 0.4, 0, 1); pad *= 1 - 0.7 * np.clip((tt_ - (i_on - 0.15)) / 0.15, 0, 1) * np.clip(((i_off + 0.15) - tt_) / 0.15, 0, 1)
def lufs(x):
    sf.write(f'{WORK}/_l.wav', x, ASR); o = sh(f'ffmpeg -nostats -i {WORK}/_l.wav -af ebur128=peak=true -f null -'); mm = re.findall(r'I:\s+(-?[\d.]+) LUFS', o); return float(mm[-1]) if mm else None
put(voice, ia, OP_N / FPS)
pres_spans = []
for key in ('open', 'close'):
    sh(f'ffmpeg -v error -y -i {PR[key]["clip"]} -vn -ac 1 -ar {ASR} {WORK}/pres_{key}.wav'); pa, _ = sf.read(f'{WORK}/pres_{key}.wav', dtype='float32'); put(voice, pa, PRES_T[key]); pres_spans.append((PRES_T[key], PRES_T[key] + len(pa) / ASR))
    L(f'§FILM_PRESENTER {key} audio at {PRES_T[key]:.2f}s for {len(pa) / ASR:.2f}s (the clip\'s own)')
for s0_, s1_ in pres_spans: pad *= 1 - 0.8 * np.clip((tt_ - (s0_ - 0.3)) / 0.3, 0, 1) * np.clip(((s1_ + 0.3) - tt_) / 0.3, 0, 1)
li = lufs(voice); g = 10 ** ((-16 - li) / 20); dlg = voice * g; pg = 10 ** ((-16 - 17 - lufs(pad)) / 20); mix = dlg + pad * pg
mix *= 0.9 / max(1e-6, np.abs(mix).max()); sf.write(f'{WORK}/audio_raw.wav', mix, ASR)
ln = sh(f'ffmpeg -nostats -i {WORK}/audio_raw.wav -af ebur128=peak=true -f null -'); I0 = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', ln)[-1])
sh(f'ffmpeg -v error -y -i {WORK}/audio_raw.wav -af "volume={-16 - I0:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=disabled" -ar {ASR} {WORK}/audio.wav')
a2, _ = sf.read(f'{WORK}/audio.wav', dtype='float32'); li2 = lufs(a2.mean(1) if a2.ndim > 1 else a2); pk2 = float(np.abs(a2).max())
L(f'§FILM_LEVELS raw_I={I0:.2f}LUFS -> final I={li2:.1f}LUFS peak={pk2:.3f} {"OK" if abs(li2 + 16) < 1.5 and pk2 <= 0.9 else "OFF-TARGET"}')
# ── I. captions in the band under the stage: the person's words one colour, the app's another, karaoke per word ──
def ts(x): return f'{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}'
head = '''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: App,DejaVu Sans,40,&H00FFFFFF,&H00B8A89A,&H00201208,&H80000000,-1,0,0,0,100,100,0,0,1,3,0,8,140,140,872,1
Style: You,DejaVu Sans,40,&H00FFFFFF,&H00B8A89A,&H00201208,&H80000000,-1,0,0,0,100,100,0,0,1,3,0,2,140,140,22,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
ev = []; texts = []
for i, (t, kind, txt, d) in enumerate(fc):
    nxt = min([c[0] for c in fc[i + 1:] if c[1] == kind] + [1e9]); words = txt.split(); wt = [max(1, len(w)) for w in words]; tot = sum(wt)
    ks = ''.join(f'{{\\k{max(1, int(round(d * 100 * w / tot)))}}}{wd} ' for w, wd in zip(wt, words)).strip()
    body = ('{\\fs30\\c&H7A6BFF&}YOU   {\\r}' + ks) if kind == 'worker' else ('{\\fs30\\c&HFCD37D&}THE APP{\\r}\\N' + ks)
    ev.append(f'Dialogue: 0,{ts(t)},{ts(min(t + d + 0.45, nxt))},{"You" if kind == "worker" else "App"},,0,0,0,,{body}'); texts.append(txt)
ks0 = ''.join(f'{{\\k{max(1, int(round((i_off - i_on) * 100 * len(w) / sum(len(x) for x in film_cfg.INTRO_LINE.split()))))}}}{w} ' for w in film_cfg.INTRO_LINE.split()).strip()
ic0, ic1 = OP_N / FPS + film_cfg.INTRO_CAP[0], OP_N / FPS + film_cfg.INTRO_CAP[1]
ev.insert(0, f'Dialogue: 0,{ts(ic0)},{ts(ic1)},You,,0,0,0,,{{\\fs30\\c&H7A6BFF&}}YOU   {{\\r}}' + '{\\k' + str(int(round((i_on - ic0) * 100))) + '}' + ks0); texts.insert(0, film_cfg.INTRO_LINE)
for key, (s0_, s1_) in zip(('open', 'close'), pres_spans):   # the presenter's confirmed words, in two lines of at most the clip's own span
    ws_ = PR[key]['words']; cut = ws_.index('. ', len(ws_) // 3) + 1 if '. ' in ws_[len(ws_) // 3:] else len(ws_); parts = [x for x in (ws_[:cut].strip(), ws_[cut:].strip()) if x]; tot_ = sum(len(x) for x in parts); at = s0_
    for x in parts:
        dur_ = (s1_ - s0_) * len(x) / tot_; ev.append(f'Dialogue: 0,{ts(at)},{ts(at + dur_)},You,,0,0,0,,{x}'); at += dur_
    texts.append(PR[key]['words'])
open(f'{WORK}/captions.ass', 'w').write(head + '\n'.join(ev) + '\n'); json.dump(texts, open(f'{WORK}/caption_texts.json', 'w')); L(f'§FILM_CAPTIONS events={len(ev)}')
# ── J. mux ──
if os.path.exists(OUT): L(f'§FILM_BUILD refuses to overwrite {OUT}'); sys.exit(1)
sh(f'ffmpeg -v error -y -i {WORK}/silent.mp4 -i {WORK}/audio.wav -vf "ass={WORK}/captions.ass" -map 0:v -map 1:a -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -fps_mode passthrough -c:a aac -b:a 192k -shortest {OUT}')
fr = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {OUT}').strip().split()[0])
dd = sh(f'ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of default=nw=1 {OUT}').split()
L(f'§FILM_OUT {OUT} frames={fr} planned={cnt} {"OK" if fr == cnt else "MISMATCH"} {" ".join(dd)}')
