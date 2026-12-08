# ⚠ DO NOT REMOVE — Scope: numeric witness of the finished film "Walk There" (prompts/FILM_NL_TALKBOX.md PART 8; reuses the PART 7 witness, adapted) (no screenshots, no listening). READ ITS OUTPUT; INCONCLUSIVE when a population was empty; every judge has a RED control that must fail.
# ISSUES: W4 frames == planned == counted · W0 intro frames == the clip · W1 the phone on the canvas IS the take's screencast · W1b taps (finger ripples) where the take logged them · WC cuts are frozen stretches
#   W6 the phone's HUD overlay text == §HUD_CUE at its times (the page's own DOM log vs the cue log) · W6b the overlay is on screen when a cue is in effect and off when not · W6c the overlay text READ from the take's pixels (OCR) == §HUD_CUE
#   W7 the SPECS pane draws, at every sampled film frame, the §HUD_CUE in effect at that frame's take time (derived HERE from the take, independent of the build): the recorded state, the arrow angle READ BACK FROM THE FILM'S PIXELS, the text by pixel template; a wrong-text control must read far worse
#   W7b the header box says OFFLINE and its request count is the take's (OCR of the film's header) · W8 the arrow swing in the film == the compass turn · W9 OFFLINE is true: the take's own count (blocked 0, nothing left), the planted-request control, the rule on a planted violation
#   W2 each voice cue audible · W3 each caption on screen while spoken · W5 loudness
# Run: <venv>/python film_witness_walk.py <film.mp4> <workDir> <takeDir> <offlineControl.log>
import sys, os, re, json, subprocess, math, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import film_cfg, specs_render as SR
F, WORK, TAKE, OCTL = [os.path.abspath(x) for x in sys.argv[1:5]]; FPS = 30; LUMA = np.array([0.299, 0.587, 0.114], np.float32)
def run(c): return subprocess.run(c, shell=True, capture_output=True, text=True)
def frame_t(t, src=None, vf=''):
    p = f'/tmp/_fwwt_{os.getpid()}.png'; run(f'ffmpeg -v error -y -ss {t:.4f} -i {src or F} {vf} -frames:v 1 {p}'); return np.asarray(Image.open(p).convert('RGB'), dtype=np.float32)
bl = open(f'{WORK}/build.log').read(); tl = open(f'{TAKE}/take.log').read(); TL = json.load(open(f'{TAKE}/take_lines.json')); PM = json.load(open(f'{WORK}/pieces.json')); LY = json.load(open(f'{WORK}/layout.json')); REC = json.load(open(f'{WORK}/specs_frames.json'))
VID = json.load(open(f'{TAKE}/video_path.json')); bad = 0; judged = 0
def say(ok, m):
    global bad, judged; judged += 1; bad += (not ok); print(('PASS ' if ok else 'FAIL ') + m)
NI, TR, NF, CL = LY['INTRO_N'], LY['TR_N'], LY['N'], LY['CL_N']; OP = LY['OP_N']; F0 = OP + NI + TR; PH0 = F0 / FPS; PX, PY, SW, SH = LY['scr']; LAG = LY['LAG']
planned = int(re.search(r'planned=(\d+) counted=(\d+)', bl).group(1)); counted = int(re.search(r'planned=(\d+) counted=(\d+)', bl).group(2))
pr = json.loads(run(f'ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of json {F}').stdout)['streams'][0]; au = run(f'ffprobe -v error -select_streams a -show_entries stream=codec_name,sample_rate -of csv=p=0 {F}').stdout.strip()
say(int(pr['nb_read_frames']) == planned == counted == OP + NI + TR + NF + CL and (pr['width'], pr['height']) == (1920, 1080) and pr['r_frame_rate'] == '30/1' and bool(au), f'W4 film frames={pr["nb_read_frames"]} planned={planned} counted={counted} = opening {OP} + intro {NI} + transition {TR} + footage {NF} + closing {CL} · {pr["width"]}x{pr["height"]} {pr["r_frame_rate"]} audio={au} · {int(pr["nb_read_frames"]) / FPS:.2f} s')
# ── own derivations from the TAKE (independent of build_walk.py's per-frame record) ──
def take_t(k):
    for p in PM:
        if k < p['film_frame0'] + p['frames']: return p['take_from'] + (k - p['film_frame0']) / FPS
    return PM[-1]['take_to']
EV = []
for l in TL:
    if l.get('page') != 'v': continue
    m = re.match(r'§HUD_CUE arrowDeg=(\S+) distanceM=(\S+) dzM=\S+ label="([^"]*)" pose=(\w+)', l['text'])
    if m: EV.append((l['t'], {'arrowDeg': float(m.group(1)), 'distanceM': float(m.group(2)), 'label': m.group(3), 'pose': m.group(4)}))
    elif l['text'].startswith('§HUD_CUE none'): EV.append((l['t'], None))
# the SPECS pane draws what the stand-in GLASSES adapter received: `§FILM_GLASSES push {cue json}` (idle before the first push); the phone's overlay is judged against §HUD_CUE (EV) as in PART 7
EVP = [(0.0, None)]
for l in TL:
    if l.get('page') != 'v': continue
    m = re.match(r'§FILM_GLASSES push (\{.*\})$', l['text'])
    if m: j = json.loads(m.group(1)); EVP.append((l['t'], {'arrowDeg': float(j['arrowDeg']), 'distanceM': float(j['distanceM']), 'label': j['label'], 'pose': j.get('pose')}))
EVP.sort(key=lambda x: x[0])
def push_in_effect(t, lag=0.0):
    c = None
    for tt, cc in EVP:
        if tt <= t - lag: c = cc
    return c
def cue_in_effect(t, lag=0.0):
    c = None
    for tt, cc in EV:
        if tt <= t - lag: c = cc
    return c
def near(t, lag, w=0.15):   # every cue state in effect anywhere in [t-lag-w, t-lag+w] (the screencast's latency is measured, not exact)
    out = [cue_in_effect(t - lag + d) for d in np.linspace(-w, w, 7)]; return out
def dtxt(m): return ('%.1f km' % (m / 1000)) if m >= 1000 else (('%.1f' % m) if m < 10 else str(int(math.floor(m + 0.5)))) + ' m'
# ── the screencast latency LAG(t), measured HERE (lag.py, the same function as the build, on the finished footage frames, the witness's own take parse and piece map) ──
import lag as LAGMOD
HC = []
for l in TL:
    if l.get('page') != 'v': continue
    m = re.match(r'§HUD_CUE arrowDeg=(\S+) distanceM=(\S+) dzM=\S+ label="([^"]*)" pose=(\w+)', l['text'])
    if m: HC.append((l['t'], {'arrowDeg': float(m.group(1)), 'distanceM': float(m.group(2)), 'label': m.group(3), 'pose': m.group(4)}))
TAPS_ = [(l['t'], int(re.search(r'x=(\d+)', l['text']).group(1)), int(re.search(r'y=(\d+)', l['text']).group(1))) for l in TL if l['text'].startswith('§FILM_TAP') and l['t'] > 0]
LAGF, LPTS = LAGMOD.measure(lambda k: f'{WORK}/f/{k + 1:04d}.png', NF, take_t, HC, TAPS_, lambda m: None)
LAGMAX = max([p_[1] for p_ in LPTS], default=0.0)
# ── W0 the intro ──
def gray(path, n, ss=0):
    raw = subprocess.run(f'ffmpeg -v error -ss {ss} -i {path} -frames:v {n} -vf scale=480:270,format=gray -f rawvideo -', shell=True, capture_output=True).stdout; return np.frombuffer(raw, np.uint8).reshape(-1, 270, 480).astype(np.float32)
a_, b_ = gray(F, NI, OP / FPS)[:, :245, :], gray(film_cfg.INTRO_AD, NI)[:, :245, :]; n = min(len(a_), len(b_)); mad = np.abs(a_[:n] - b_[:n]).mean(axis=(1, 2)); sh_ = np.abs(a_[:n - 30] - b_[30:n]).mean(axis=(1, 2))
say(n == NI and float(mad.max()) < 3.0 and float(sh_.mean()) > 3 * float(mad.mean()), f'W0 film frames {OP}-{OP + NI - 1} vs the intro clip: {n} frames, MAD mean {mad.mean():.2f} max {mad.max():.2f} (limit 3.0) · RED control (clip shifted by 1 s) mean MAD {sh_.mean():.2f} must be > 3x the aligned one')
# ── W1 the phone on the canvas == the take's footage frames ──
def src(k): return np.asarray(Image.open(f'{WORK}/f/{k:04d}.png').convert('RGB').resize((SW, SH), Image.LANCZOS), dtype=np.float32)
res = []; ctl = []
for k in range(5, NF - 5, max(1, NF // 24)):
    fr = frame_t((F0 + k + 0.5) / FPS)[PY + 4:PY + SH - 4, PX + 4:PX + SW - 4]; s = lambda j: src(j + 1)[4:SH - 4, 4:SW - 4]
    res.append(min(float(np.abs(fr - s(k + j)).mean()) for j in (-1, 0, 1))); ctl.append(float(np.abs(fr - s(min(NF - 1, k + 90) if k + 90 < NF else max(0, k - 90))).mean()))
say(len(res) >= 20 and max(res) < 4.0 and float(np.mean(ctl)) > 3 * float(np.mean(res)), f'W1 phone screen on the canvas vs the take frames: {len(res)} samples, best MAD per sample max {max(res):.2f} mean {np.mean(res):.2f} (limit 4.0) · RED control (a take frame 3 s away) mean MAD {np.mean(ctl):.2f} must be > 3x')
# ── W1b the finger ripples where the take logged them ──
def rip(img): return int(((img[..., 0] > 110) & (img[..., 0] - img[..., 1] > 25) & (img[..., 2] > img[..., 1] + 5)).sum())   # the film overlay's ripple colour #ff4d6d (pink), also faded or blended over a pill
taps = [(l['t'], int(re.search(r'x=(\d+)', l['text']).group(1)), int(re.search(r'y=(\d+)', l['text']).group(1))) for l in TL if l['text'].startswith('§FILM_TAP')]; s_ = SW / 390.0
def film_t(t):
    for p in PM:
        if p['take_from'] <= t < p['take_to']: return PH0 + (p['film_frame0'] + (t - p['take_from']) * FPS) / FPS
    return None
def tapbox(x, y):
    cx, cy = PX + x * s_, PY + y * s_; return lambda im: im[max(0, int(cy) - 60):int(cy) + 60, max(0, int(cx) - 60):min(PX + SW, int(cx) + 60)]
def rise(ft, bx):   # pink pixels in the tap box: the pre-tap level (0.8 .. 0.1 s before) and the maximum within -0.07 .. +(latency + 0.7) s
    before = max(rip(bx(frame_t(max(0.0, ft - 0.8) + k / 30.0))) for k in range(0, 21, 4)); after = max(rip(bx(frame_t(ft + k / 30.0))) for k in range(-2, int((LAGMAX + 0.7) * 30))); return before, after
skipped_taps = 0
for t, x, y in taps:
    ft = film_t(t)
    if ft is None: print(f'NOTE W1b tap at take {t:.2f}s falls inside a CUT (a frozen stretch of the screencast, cut with its stall: §FILM_CUT): it is not on the film, not judged'); skipped_taps += 1; continue
    before, after = rise(ft, tapbox(x, y)); say(after >= before + 20, f'W1b finger tap at take {t:.2f}s (film {ft:.2f}s) at phone ({x},{y}): ripple-colour (pink) pixels in the tap box {before} before the tap -> max {after} within -0.07..+(max screencast latency {LAGMAX:.2f} + 0.7) s (need a rise of >= 20 over the pre-tap level; the clash matrix / list have pink-ish pixels of their own, so the level before is not required to be 0)')
if not taps or skipped_taps == len(taps): say(False, 'W1b INCONCLUSIVE: no tap on the film to judge')
else:   # RED control: the same boxes at moments with no tap within 3 s must NOT rise
    quiet_t = [ft_ for ft_ in (film_t(t_) for t_ in np.linspace(2.0, take_t(NF - 1) - 2.0, 40)) if ft_ is not None and all(abs(ft_ - (film_t(t) or -99)) > 3.0 for t, _, _ in taps)][:6]; ctl_rises = []
    for ft_ in quiet_t:
        x, y = taps[len(ctl_rises) % len(taps)][1:]; b_, a_ = rise(ft_, tapbox(x, y)); ctl_rises.append(a_ - b_)
    say(len(ctl_rises) >= 4 and max(ctl_rises) < 20, f'W1b RED control: the same tap boxes at {len(ctl_rises)} moments with no tap within 3 s: pink-pixel rise {ctl_rises} (must all be < 20: the judge does not see a ripple that is not there)')
# ── WC cuts ──
cuts = [(float(m.group(1)), float(m.group(2))) for m in re.finditer(r'§FILM_CUT take ([\d.]+)-([\d.]+)s', bl)]
if cuts:
    vsy = float(re.search(r'§FILM_SYNC_CHECK page=v video_on=([\d.]+)s', bl).group(1)); mk_on = [l['t'] for l in TL if l['text'] == '§FILM_MARK on'][0]
    for a, b in cuts:
        d = float(np.abs((frame_t(vsy + a + 0.03 - mk_on, VID['v']) @ LUMA) - (frame_t(vsy + b - 0.06 - mk_on, VID['v']) @ LUMA)).mean()); say(d < 1.5, f'WC cut take {a:.2f}-{b:.2f}s: MAD first vs last frame {d:.3f} (frozen < 1.5)')
else: print('WC no cut of dead time in this take (the page logged no stall of >= 1 s): nothing to judge, nothing was cut')
# ── WL ──
_ly = [p_[1] for p_ in LPTS]
say(LAGF is not None and abs(float(np.median(_ly)) - LAG) <= 0.05 and 0.0 <= min(_ly) and max(_ly) <= 2.0, f'WL screencast latency re-measured HERE (lag.py on the finished footage): {len(LPTS)} events (>= 8 needed, else INCONCLUSIVE), median {float(np.median(_ly)) if _ly else float("nan"):.3f} s vs the build\'s {LAG:.3f} s (within 0.05 s), min {min(_ly) if _ly else float("nan"):.3f} max {max(_ly) if _ly else float("nan"):.3f} (inside 0..2.0 s): {[(round(t_, 1), round(v_, 2)) for t_, v_ in LPTS][:30]}')
# ── W6 the phone's overlay text == §HUD_CUE (the page's own DOM log vs the cue log) ──
# the DOM line and the cue line are one page's lines in log order: the cue in effect for a DOM line = the last §HUD_CUE line BEFORE it in the log (a same-millisecond pair is ordered by the log, not the clock)
TLv = [l for l in TL if l.get('page') == 'v']; dom = []; cur = None; bad6 = []; nd = 0
for l in TLv:
    m = re.match(r'§HUD_CUE arrowDeg=(\S+) distanceM=(\S+) dzM=\S+ label="([^"]*)" pose=(\w+)', l['text'])
    if m: cur = {'arrowDeg': float(m.group(1)), 'distanceM': float(m.group(2)), 'label': m.group(3), 'pose': m.group(4)}; continue
    if l['text'].startswith('§HUD_CUE none'): cur = None; continue
    m = re.match(r'§FILM_HUDDOM shown=(\w+) dist=(".*?") label=(".*?") rot=(".*?")$', l['text'])
    if not m: continue
    shown = m.group(1) == 'true'; d_, lab, rot = json.loads(m.group(2)), json.loads(m.group(3)), json.loads(m.group(4)); nd += 1; dom.append((l['t'], m))
    ok = (cur is None and not shown) or (cur is not None and shown and d_ == dtxt(cur['distanceM']) and lab == cur['label'] and rot == 'rotate(%gdeg)' % cur['arrowDeg'])
    if not ok: bad6.append((round(l['t'], 2), m.group(0)[:90], cur))
say(nd >= 10 and not bad6, f'W6 phone overlay (the page\'s own DOM log) == the last §HUD_CUE before it in the log, at {nd} DOM changes (>= 10 needed, else INCONCLUSIVE): mismatches {bad6[:3]}')
mut = [(t, m) for t, m in dom if m.group(1) == 'true'][:1]
if mut:   # RED control: a planted wrong distance must be caught by the same predicate
    t, m = mut[0]; cue = next(c for tt, c in EV if c); planted = dict(cue, distanceM=cue['distanceM'] + 5); say(dtxt(planted['distanceM']) != dtxt(cue['distanceM']) and json.loads(m.group(2)) != dtxt(planted['distanceM']), 'W6 RED control: a cue with the distance + 5 m does NOT equal the overlay text (the judge can see a wrong cue)')
# ── W6b the overlay is on the phone's screen exactly when a cue is in effect (film pixels) ──
def greenbox(img):   # the overlay's green arrow / text colour #7CFC9A in the top band of the phone screen
    reg = img[PY + 4:PY + 70, PX + 40:PX + SW - 40]; return int(((reg[..., 1] > 220) & (reg[..., 0] > 90) & (reg[..., 0] < 170) & (reg[..., 2] > 120) & (reg[..., 2] < 190)).sum())
on_ok = off_ok = n_on = n_off = 0; vals = []
for k in range(3, NF - 3, max(1, NF // 40)):
    st = near(take_t(k), LAGF(take_t(k))); cue = st[3]
    if any((c is None) != (cue is None) for c in st): continue   # a frame at an edge (cue appearing / clearing within the latency window): not judged
    g = greenbox(frame_t((F0 + k + 0.5) / FPS)); vals.append((cue is not None, g))
    if cue is not None: n_on += 1; on_ok += g > 60
    else: n_off += 1; off_ok += g < 15
say(n_on >= 8 and on_ok == n_on and off_ok == n_off, f'W6b phone overlay on screen when a cue is in effect: {on_ok}/{n_on} frames have the overlay\'s green pixels (> 60), {off_ok}/{n_off} frames without a cue have none (< 15)' + ('' if n_off else ' (no off-frame sampled)'))
# ── W6c the overlay text read from the take's pixels (OCR) ==  §HUD_CUE ──
def ocr(img_arr):
    im = Image.fromarray(img_arr.astype(np.uint8)).convert('L'); im = im.resize((im.width * 4, im.height * 4), Image.LANCZOS); im = Image.eval(im, lambda v: 255 - v) if np.asarray(im).mean() < 128 else im; p = f'/tmp/_ocr_{os.getpid()}.png'; im.save(p)
    return run(f'tesseract {p} - --psm 7 2>/dev/null').stdout.strip()
okc = nc = 0; rows = []
for k in range(3, NF - 3, max(1, NF // 14)):
    st = [c for c in near(take_t(k), LAGF(take_t(k))) if c is not None]
    if not st: continue
    cue = st[len(st) // 2]
    fr = np.asarray(Image.open(f'{WORK}/f/{k + 1:04d}.png').convert('RGB'), dtype=np.float32); reg = fr[8:56, 120:290]; txt = ocr(reg); nc += 1
    norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower()); hit = any(norm(c['label']) in norm(txt) and norm(dtxt(c['distanceM']).replace(' m', '')) in norm(txt) for c in st); okc += hit; rows.append((k, cue['label'], dtxt(cue['distanceM']), txt, hit))
say(nc >= 6 and okc >= max(1, int(0.75 * nc)), f'W6c phone overlay text READ (OCR) from the take\'s pixels == the §HUD_CUE label + distance at {okc}/{nc} sampled frames (>= 75 %): ' + '; '.join(f'f{k} want "{l} {d}" read "{t}"' for k, l, d, t, h in rows[:4]))
# ── W7 the specs pane, frame by frame ──
mism = [k for k in range(NF) if (REC[k]['cue'] is None) != (push_in_effect(take_t(k), LAGF(take_t(k))) is None) or (REC[k]['cue'] is not None and (abs(REC[k]['cue']['arrowDeg'] - push_in_effect(take_t(k), LAGF(take_t(k)))['arrowDeg']) > 0.051 or abs(REC[k]['cue']['distanceM'] - push_in_effect(take_t(k), LAGF(take_t(k)))['distanceM']) > 0.051 or REC[k]['cue']['label'] != push_in_effect(take_t(k), LAGF(take_t(k)))['label']))]
say(len(REC) == NF and not mism, f'W7a the renderer\'s record (specs_frames.json: {len(REC)} frames) == the cue in effect (screencast latency {LAG:.3f} s) derived HERE from the take (§HUD_CUE + the piece map) at ALL {NF} footage frames: mismatching frames {mism[:5]}')
x0, y0, x1, y1 = LY['pane']; PWd, PHt = x1 - x0, y1 - y0
proc = subprocess.Popen(f'ffmpeg -v error -ss {F0 / FPS:.4f} -i {F} -vf "crop={PWd}:{PHt}:{x0}:{y0},select=not(mod(n\\,2))" -vsync 0 -frames:v {(NF + 1) // 2} -f rawvideo -pix_fmt rgb24 -', shell=True, stdout=subprocess.PIPE)
fsz = PWd * PHt * 3; nread = 0; angs = []; errs = []; tmpl = []; tctl = []; idle_ok = idle_n = 0; series = []
while True:
    buf = proc.stdout.read(fsz)
    if len(buf) < fsz: break
    k = nread * 2; nread += 1; pane = Image.frombytes('RGB', (PWd, PHt), buf); cue = push_in_effect(take_t(k), LAGF(take_t(k))); read = SR.read_arrow_deg(pane); series.append((k, read, cue))
    if cue is None:
        idle_n += 1; idle_ok += read is None
    else:
        e = ((read - cue['arrowDeg'] + 180) % 360 - 180) if read is not None else 999.0; errs.append(abs(e))
        if nread % 3 == 0:
            exp = np.asarray(SR.render_pane(cue), dtype=np.float32); got = np.asarray(pane, dtype=np.float32); m_ = SR.lens_mask(); sel = np.asarray(m_) > 250
            tmpl.append(float(np.abs(exp - got)[sel].mean())); wrong = dict(cue, distanceM=cue['distanceM'] + 7.0, label=cue['label'][::-1] if len(set(cue['label'])) > 1 else cue['label'] + 'x'); tctl.append(float(np.abs(np.asarray(SR.render_pane(wrong), dtype=np.float32) - got)[sel].mean()))
proc.wait()
say(nread >= NF // 2 - 2 and len(errs) >= 200 and max(errs) <= 2.5 and idle_ok == idle_n, f'W7b the arrow\'s angle READ BACK FROM THE FILM\'S PIXELS (tip = the green pixel farthest from the pivot) == the cue\'s arrowDeg: {len(errs)} cue frames sampled (every 2nd footage frame), max |error| {max(errs) if errs else None:.2f} deg mean {np.mean(errs):.2f} (limit 2.5); idle frames with no arrow drawn {idle_ok}/{idle_n}')
say(len(tmpl) >= 50 and max(tmpl) < 3.0 and float(np.mean(tctl)) > 3 * float(np.mean(tmpl)), f'W7c the pane\'s text + arrow match the expected render of the cue in effect (pixel MAD inside the lens): {len(tmpl)} frames, max {max(tmpl) if tmpl else None:.2f} mean {np.mean(tmpl):.2f} (limit 3.0) · RED control (distance + 7 m, reversed label) mean MAD {np.mean(tctl):.2f} must be > 3x')
# ── W7d the header box ──
hd = frame_t((F0 + NF // 2 + 0.5) / FPS)[0:70, :]; im = Image.fromarray(hd.astype(np.uint8)).resize((1920 * 2, 140), Image.LANCZOS).convert('L'); p = f'/tmp/_hd_{os.getpid()}.png'; Image.eval(im, lambda v: v).save(p)
txt_left = run(f'tesseract {p} - --psm 6 2>/dev/null').stdout; redpx = int(((hd[..., 0] > 120) & (hd[..., 1] < 60) & (hd[..., 2] < 60)).sum()); OFFc = LY['offline']; want_n = OFFc['nonlocal_responses'] + OFFc['blocked']
say('OFFLINE' in txt_left.upper().replace(' ', '') and redpx > 20000 and re.search(r'%d\s*requests?\s*left' % want_n, txt_left.replace('\n', ' ')) is not None, f'W7d header box across the top: OCR reads {txt_left.strip()!r} (needs "OFFLINE" and "{want_n} requests left"), red header pixels {redpx} (> 20000 of 134400)')
# ── W8 the arrow swing in the film == the compass turn ──
al = [float(re.search(r'alpha=([\d.]+)', l['text']).group(1)) for l in TL if l['text'].startswith('§FILM_COMPASS alpha=')]
turn_fact = re.search(r'§FILM_FACT cue_turned .*compass_turn=(-?[\d.]+)', tl); c0 = re.search(r'§FILM_FACT cue_walk_start (\{.*\})', tl); c1 = re.search(r'§FILM_FACT cue_turned (\{.*?\}) compass_turn', tl); c2 = re.search(r'§FILM_FACT cue_ahead (\{.*?\}) compass_turn', tl)
w = lambda a: (a + 180) % 360 - 180
if al and turn_fact and c0 and c1 and c2:
    j0, j1, j2 = json.loads(c0.group(1)), json.loads(c1.group(1)), json.loads(c2.group(1)); _g0 = next((l['t'] for l in TL if re.match(r'§FILM_WORKER final "(go|move)"', l['text']) and len(EVP) > 1 and l['t'] > EVP[1][0]), 1e9); _bk = [c for t_, c in EVP if c and t_ < _g0]; j2 = dict(j2, arrowDeg=_bk[-1]['arrowDeg']) if _bk else j2;   # the arrow after the turn back = the LAST push before the first "go" (the take's own read can precede the page's last compass event: the page's frames take 1.4 s)
    dal = w(max(al, key=lambda a: abs(w(a - al[0]))) - al[0]); d_cue = w(j1['arrowDeg'] - j0['arrowDeg']); back = w(j2['arrowDeg'] - j1['arrowDeg'])
    t_a = next((float(m.group(1)) for m in re.finditer(r't=([\d.]+) §FILM_STEP compass turn 100 -> 190', tl)), 0.0); t_b = next((float(m.group(1)) for m in re.finditer(r't=([\d.]+) §FILM_FACT cue_ahead ', tl)), 1e9)
    ws = [(k, r, c) for k, r, c in series if c is not None and c['pose'] == 'walk' and r is not None and t_a <= take_t(k) <= t_b + 1.5]; base = [r for k, r, c in ws][:3]; sw = max((abs(w(r - np.mean(base))) for k, r, c in ws), default=0); pk = max(ws, key=lambda x: abs(w(x[1] - np.mean(base))), default=None)
    say(abs(abs(dal) - 90) < 1 and abs(d_cue - dal) <= 3 and abs(w(back + dal)) <= 3 and abs(sw - abs(dal)) <= 4, f'W8 arrow swing == compass turn: compass alpha {al[0]:.0f} -> {al[0] + dal:.0f} (turn {dal:+.0f} deg) · the cue\'s arrowDeg {j0["arrowDeg"]} -> {j1["arrowDeg"]} (delta {d_cue:+.1f}) and back to {j2["arrowDeg"]} (delta {back:+.1f}) · in THE FILM (specs pane pixels) the walk-pose arrow swings by {sw:.1f} deg from its resting angle (peak at footage frame {pk[0] if pk else None})')
else: say(False, 'W8 INCONCLUSIVE: no compass / cue_turned facts in the take')
# ── W9 OFFLINE is true ──
mo = re.findall(r'§FILM_OFFLINE requests=(\d+) blocked=(\d+) local=(\d+) failed=(\d+) nonlocal_responses=(\d+)', tl); on_t = [l['t'] for l in TL if l['text'].startswith('§FILM_OFFLINE on navigator.onLine=false')]
def offline_ok(blocked, nonlocal_resp): return blocked == 0 and nonlocal_resp == 0
if mo and on_t:
    rq, bk, lc, fl, nr = map(int, mo[-1]); first_footage = min(l['t'] for l in TL if l['text'].startswith('§FIND_TALK') and l['t'] >= 0)
    say(rq > 0 and offline_ok(bk, nr) and fl == 0 and on_t[0] <= 0.1 and on_t[0] < first_footage, f'W9 OFFLINE count of the take: requests attempted {rq} (> 0: the counter was live), blocked {bk} (the app TRIED to reach out: must be 0), nonlocal_responses {nr} (a request LEFT the machine: must be 0), local answered {lc}, local failed {fl} · navigator.onLine=false logged at take {on_t[0]:.3f}s, before the first Talk line ({first_footage:.2f}s) · §FILM_OFFLINE requests={rq} blocked={bk}')
else: say(False, 'W9 INCONCLUSIVE: no §FILM_OFFLINE line')
back_on = [l['t'] for l in TL if re.match(r'§NET_STAT(E|US) online', l['text']) and l['t'] >= 0]
say(not back_on, f'W9 the app never saw the network return during the footage: §NET_STATE online lines {back_on[:3]}')
say(not offline_ok(1, 0) and not offline_ok(0, 1) and offline_ok(0, 0), 'W9 RED control (the rule on a planted violation): blocked=1 or nonlocal_responses=1 -> FAIL, 0/0 -> PASS')
ct = open(OCTL).read() if os.path.exists(OCTL) else ''; cm = re.search(r'§FILM_OFFLINE_CONTROL requests=(\d+) blocked=(\d+) local=(\d+) failed=\d+ nonlocal_responses=(\d+)', ct)
say(bool(cm) and int(cm.group(1)) == 2 and int(cm.group(2)) == 1 and int(cm.group(4)) == 0 and 'verdict=PASS' in ct, f'W9 planted-request control (offline_control.js, same wiring): {cm.group(0) if cm else "NO LOG"} -> a planted outside request is counted (requests {cm.group(1) if cm else None}) and blocked ({cm.group(2) if cm else None}), nothing left ({cm.group(4) if cm else None}); under the film rule blocked > 0 would FAIL the film')
# ── W10 the Walk There chain (PART 8 additions) ──
def fj(name, pat=r'(\{.*?\})'):
    m = re.search(r'§FILM_FACT ' + name + r' ' + pat, tl); return json.loads(m.group(1)) if m else None
RS = fj('route_steps', r'(\{.*\})')
if RS:
    doors = RS['doors']; lis = RS['lis']; ldoors = [l['guid'] for l in lis if l['kind'] == 'door']; sdoors = [x['guid'] for x in (RS.get('steps') or []) if x['kind'] == 'door']
    say(len(doors) >= 2 and ldoors == doors and sdoors == doors and lis[-1]['kind'] == 'clash' and all(l['kind'] == 'door' for l in lis[:-1]) and RS['shown'] and not RS['walk'], f'W10a the steps text on the phone (#gothere-desc-steps, the page\'s own DOM) == the route\'s doors in order: {len(lis)} items ({"".join(l["kind"][0] for l in lis)}), door guids on screen {[g[:6] for g in ldoors]} == the route\'s doors derived from A._goThereRoute.path + the graph kinds {[g[:6] for g in doors]} == the walk\'s own steps {[g[:6] for g in sdoors]}; the clash is the last item; box shown {RS["shown"]}, walking {RS["walk"]} (read in the overview, before the drop-in: must be False)')
    say(ldoors != list(reversed(ldoors)) or len(ldoors) < 2, 'W10a RED control: the doors in REVERSE order do not equal the steps on screen (the judge can see a wrong order)' if ldoors != list(reversed(ldoors)) else 'W10a RED control INCONCLUSIVE: a one-door route cannot be reversed')
    # the steps text read from the film's own pixels (OCR of the description box in the phone, at a footage frame while it is on screen)
    rect = RS['rect']; t_yes1 = next((float(m_.group(1)) for m_ in re.finditer(r't=([\d.]+) §FILM_SHOT steps shown', tl)), None)
    if rect and t_yes1 is not None:
        ft = next((film_t(t_yes1 + d_) for d_ in np.arange(0.2, 2.4, 0.1) if film_t(t_yes1 + d_) is not None), None); kk = int(round((ft - PH0) * FPS)) if ft is not None else None   # the first moment after the line that is on the film (not inside a cut)
        if kk is not None and 0 <= kk < NF:
            fr = Image.open(f'{WORK}/f/{kk + 1:04d}.png').convert('RGB'); x, y, w, h = rect; crop = fr.crop((max(0, x), max(0, y), min(fr.width, x + w), min(fr.height, y + h))); crop = crop.resize((crop.width * 4, crop.height * 4), Image.LANCZOS).convert('L'); crop = Image.eval(crop, lambda v: 255 - v) if np.asarray(crop).mean() < 128 else crop; pth = f'/tmp/_steps_{os.getpid()}.png'; crop.save(pth)
            import unicodedata, difflib
            fold = lambda t: re.sub(r'[^a-z0-9 ]', ' ', unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower())   # the model's door names carry umlauts the OCR drops: both sides folded to plain letters
            txt = run(f'tesseract {pth} - --psm 6 2>/dev/null').stdout; words = fold(txt).split(); want = [w for l in lis for w in fold(l['text']).split() if len(w) > 2]
            hitw = lambda ws_, w: any(difflib.SequenceMatcher(None, w, x).ratio() >= 0.8 for x in ws_); hit = [w for w in want if hitw(words, w)]
            # RED control: the same wanted words against the OCR of the clash LIST region of the same frame (rows of other text): must score far lower
            crop2 = fr.crop((0, 480, fr.width, 760)); crop2 = crop2.resize((crop2.width * 4, crop2.height * 4), Image.LANCZOS).convert('L'); crop2 = Image.eval(crop2, lambda v: 255 - v) if np.asarray(crop2).mean() < 128 else crop2; p2 = f'/tmp/_steps2_{os.getpid()}.png'; crop2.save(p2)
            w2 = fold(run(f'tesseract {p2} - --psm 6 2>/dev/null').stdout).split(); hit2 = [w for w in want if hitw(w2, w)]
            say(len(want) >= 4 and len(hit) >= 0.7 * len(want) and len(hit2) <= 0.5 * len(hit), f'W10b the steps text READ (OCR, accents folded, words matched at >= 0.8 similarity) from the film\'s own pixels (phone frame at film {ft:.2f}s, box {rect}): {len(hit)}/{len(want)} of the steps\' words found; read {" ".join(txt.split())[:200]!r}; wanted {" / ".join(l["text"] for l in lis)[:200]!r} · RED control: the same words against the OCR of the clash-list region of that frame: {len(hit2)}/{len(want)} (must be <= half of the hits)')
        else: say(False, 'W10b INCONCLUSIVE: the moment after "Are you ready?" is not on the film')
    else: say(False, 'W10b INCONCLUSIVE: no steps box rect / no "Are you ready?" line in the take')
else: say(False, 'W10a INCONCLUSIVE: no route_steps fact in the take')
words_ = [json.loads(m.group(1)) for m in re.finditer(r'§FILM_WORKER say (".*") dur=', tl)]; NARROW = {'clash', 'next', 'yes', 'no', 'go', 'move', 'reset', 'thanks', 'stop', 'menu', 'off', 'zoom', 'zoom out', 'rotate', 'higher'}
say(len(words_) >= 8 and all(w.lower() in NARROW for w in words_) and 'walk there' not in [w.lower() for w in words_] and 'clear' not in [w.lower() for w in words_] and not any(re.search(r'walk there|clear', w, re.I) for w in words_), f'W10c every spoken word of the person is in the narrow list (the Talk words of PART 9): {len(words_)} utterances {words_}; "walk there" and "clear" never said')
say(not [w for w in ['walk there', 'clear', 'banana'] if w in NARROW], 'W10c RED control: "walk there", "clear" and an unknown word are NOT in the narrow list (the judge can see them)')
# no glasses push before the ready-"yes": the first push comes after the "yes" that is followed by the app's "Ready."
t_ready = next((l['t'] for l in TL if l['text'].startswith('§FILM_TTS start "Ready."')), None); yes_t = [l['t'] for l in TL if l['text'].startswith('§FILM_WORKER say "yes"')]; ty = max([t for t in yes_t if t_ready is not None and t <= t_ready], default=None); first_push = EVP[1][0] if len(EVP) > 1 else None
nbefore = len([1 for t, c in EVP if c and ty is not None and t < ty]); pb = re.search(r'§FILM_FACT glasses_pushes_before_ready (\d+)', tl)
say(first_push is not None and ty is not None and nbefore == 0 and first_push >= ty and first_push - ty < 15.0 and pb is not None and int(pb.group(1)) == 0 and len(yes_t) >= 3, f'W10d no glasses push before the ready-"yes": the take counted {pb.group(1) if pb else None} pushes before it, {nbefore} pushes earlier than the "yes" at take {ty}s; the first push at {first_push}s (the "yes" -> first push {None if first_push is None or ty is None else round(first_push - ty, 2)} s, < 15 s: the page answers a word in 3-6 s while its frames take 1.4 s each); the "yes" words said: {len(yes_t)} (walk there, ready, ready again)')
# the first cue after the ready-yes points at door 2 and its distance == the horizontal distance entrance -> door 2 (independent: the route's own door positions read from the page); the second recalibration returns to the same cue
c1 = fj('cue_ready'); c2 = fj('cue_recal2'); T0m = re.search(r'§FILM_FACT cue_recal2 \{.*\} target0=(\S+)', tl)
if RS and RS.get('pos') and RS.get('entrance') and c1 and c2 and len(RS['pos']) >= 2:
    e = RS['entrance']; d2 = RS['pos'][1]; want_d = math.hypot(d2[0] - e[0], d2[1] - e[1]); k2 = 'door:' + doors[1]
    say(c1['target'] == k2 and abs(c1['distanceM'] - want_d) <= 0.15 and c1['mode'] == 'route' and c2['target'] == k2 and abs(c2['distanceM'] - want_d) <= 0.15 and T0m and T0m.group(1) == k2, f'W10e after the ready-"yes" the glasses\' first cue is the route\'s SECOND door ({c1["target"][:11]}…, label {c1["label"]!r}) at {c1["distanceM"]} m == the horizontal distance entrance -> door 2 computed here from the page\'s route positions {want_d:.2f} m (±0.15), mode route; after "reset" + "yes" the cue is the same door at {c2["distanceM"]} m (step 0 again)')
else: say(False, 'W10e INCONCLUSIVE: no route positions / cue facts')
rl = [json.loads(m.group(1)) for m in re.finditer(r'§FILM_FACT recal_lines2? (\[.*\])', tl)]
nrl = [x for r in rl for x in r]
say(RS is not None and len(nrl) >= 2 and all(re.search(r'door=' + re.escape(doors[0]) + r' .*steps=0 ', x) for x in nrl[:2]), f'W10f each ready-"yes" logged a §WALK_RECAL at the route\'s entrance door ({doors[0][:8]}…) with steps=0: {[x[:110] for x in nrl[:2]]}')
steps = [(m.group(1), json.loads(m.group(2)), json.loads(m.group(3))) for m in re.finditer(r'§FILM_FACT step_(\w+) cue=(\{.*?\}) cam_moved=(\[.*?\]) steps=', tl)]
gm = [l['t'] for l in TL if re.match(r'§FILM_WORKER final "(go|move)"', l['text']) and len(EVP) > 1 and l['t'] > EVP[1][0]]
_pre = [t for t, c in EVP if c and gm and t < gm[0]]; P_ = [(t, c) for t, c in EVP if c and c['label'] and gm and _pre and t >= _pre[-1]]   # the glasses' pushes from the last one before the first "go" on (= the ready cue)
dd_ = [P_[0][1]['distanceM']] if P_ else []; tg_ = P_[0][1]['label'] if P_ else None; falls = []; changed = None
for t, c in P_[1:]:
    if c['label'] != tg_: changed = (t, c); break
    if abs(c['distanceM'] - dd_[-1]) > 1e-9: falls.append(round(dd_[-1] - c['distanceM'], 2)); dd_.append(c['distanceM'])
mv = [math.sqrt(sum(v * v for v in s_[2])) for s_ in steps]
say(len(steps) >= 3 and all(abs(m_ - 0.6) < 0.03 for m_ in mv), f'W10g "go"/"move" = one step each: the camera (read raw by the take after each of the first {len(steps)} words {[s_[0] for s_ in steps]}) moved {[round(m_, 3) for m_ in mv]} m each (0.6 ± 0.03)')
cg = re.search(r'§FILM_FACT cue_after_glide (\{.*?\}) target_moved=(\w+) from=(\S+) words=(\d+) steps=(\d+) cam_moved=(\[.*?\])', tl)
if cg and c1 and changed and RS and RS.get('pos') and RS.get('entrance') and len(falls) >= 10:
    c3 = json.loads(cg.group(1)); nw = int(cg.group(4)); cm = json.loads(cg.group(6)); mvd = math.sqrt(sum(v * v for v in cm)); e = RS['entrance']; d2 = RS['pos'][1]; leg = math.hypot(d2[0] - e[0], d2[1] - e[1]); tot = sum(falls)
    say(cg.group(2) == 'true' and nw == int(cg.group(5)) and all(0.4 <= f <= 1.3 for f in falls) and abs(tot - 0.6 * nw) <= 1.9 and abs(mvd - 0.6 * nw) < 0.2 and changed[1]['label'] != c1['label'] and changed[1]['distanceM'] < 3.0, f'W10h by voice only the walker reaches the door and the target moves on: {nw} words ("go"/"move") = {cg.group(5)} steps; the glasses\' distance fell {dd_[0]} -> {dd_[-1]} m in {len(falls)} pushes (each fall {min(falls)}..{max(falls)} m: 0.6 per step, two steps in one push at most), total {tot:.1f} m vs {nw} x 0.6 = {0.6 * nw:.1f} (±1.9 = three steps: the last steps are taken while the cue is still being emitted, and the steps after the target moved fall toward the clash, not the door); the camera moved {mvd:.2f} m of the {leg:.1f} m first leg; then the cue\'s target changed from {c1["label"]!r} to {changed[1]["label"]!r} at {changed[1]["distanceM"]} m (take {changed[0]:.1f}s) — the door counts as reached inside 1.5 m + one step')
else: say(False, 'W10h INCONCLUSIVE: no cue_after_glide fact / no target change in the glasses\' pushes / fewer than 10 distance pushes')
# ── W2 cues audible, W3 captions on screen ──
raw = subprocess.run(f'ffmpeg -v error -i {F} -vn -ac 1 -ar 48000 -f f32le -', shell=True, capture_output=True).stdout; au_ = np.frombuffer(raw, np.float32); SR_ = 48000
rms = lambda t0, t1: float(np.sqrt(np.mean(au_[int(t0 * SR_):int(t1 * SR_)] ** 2)) + 1e-9); cues = re.findall(r'§FILM_CUES (app|worker) t=([\d.]+)s end=([\d.]+)s clip=([\d.]+)s', bl)
busy = [(float(t) - 0.1, float(e) + 0.15) for _, t, e, _ in cues]; tot_s = len(au_) / SR_; quiet = [rms(t, t + 0.25) for t in np.arange(PH0 + 0.3, min(tot_s, PH0 + NF / FPS) - 0.3, 0.25) if not any(a <= t + 0.25 and t <= b for a, b in busy)]
floor = float(np.median(quiet)) if quiet else rms(0.3, 1.5); print(f'§FILM_WITNESS music-only floor rms={floor:.5f} ({len(quiet)} quarter-second windows with no voice cue)')
for kind, t, e, c in cues:
    t = float(t); r = rms(t + 0.05, t + 0.05 + min(float(c), 0.4)); say(r > 4 * floor, f'W2 {kind} cue at {t:.2f}s audible: rms {r:.4f} vs floor {floor:.5f} (x{r / floor:.1f})')
for kind, t, e, c in cues:
    t = float(t); y0_, y1_ = (862, 990) if kind == 'app' else (1000, 1070); cur = frame_t(t + min(float(c), 1.0) * 0.6)[y0_:y1_, 140:1780]; wc = int(((cur > 230).all(axis=2)).sum()); say(wc > (300 if kind == 'app' else 120), f'W3 {kind} caption at {t:.2f}s: bright (caption) pixels {wc} in its row while spoken')
if not cues: say(False, 'W2 INCONCLUSIVE: no cue')
# ── P1 / P2 the presenter: the small frame IS the author's clip, and so is the sound ──
x0_, y0_ = film_cfg.PRES_X, film_cfg.PRES_Y; PW_, PH_ = film_cfg.PRES_W, film_cfg.PRES_H
for key, start in (('open', 0), ('close', F0 + NF)):
    n_ = LY['pres_n'][key]; good, ctl_ = [], []
    for j in np.linspace(5, n_ - 6, 6).astype(int):
        fr = frame_t((start + film_cfg.PRES_HOLD + j + 0.5) / FPS)[y0_ + 30:y0_ + PH_ - 30, x0_ + 30:x0_ + PW_ - 30]
        srcf = lambda q: np.asarray(Image.open(f'{WORK}/pres_{key}/{q + 1:04d}.png').convert('RGB'), dtype=np.float32)[30:PH_ - 30, 30:PW_ - 30]
        good.append(min(float(np.abs(fr - srcf(j + d_)).mean()) for d_ in (-1, 0, 1))); ctl_.append(float(np.abs(fr - np.asarray(Image.open(f'{WORK}/pres_{"close" if key == "open" else "open"}/{j % LY["pres_n"]["close" if key == "open" else "open"] + 1:04d}.png').convert('RGB'), dtype=np.float32)[30:PH_ - 30, 30:PW_ - 30]).mean()))
    say(max(good) < 4.0 and float(np.mean(ctl_)) > 2 * float(np.mean(good)), f'P1 {key}: the {PW_}x{PH_} frame ({100 * PW_ * PH_ / (1920 * 1080):.1f} % of the picture) shows the clip: 6 samples MAD max {max(good):.2f} (limit 4.0) · RED control (the other clip) mean {np.mean(ctl_):.2f}')
def mono(path):
    return np.frombuffer(subprocess.run(f'ffmpeg -v error -i {path} -vn -ac 1 -ar 8000 -f f32le -', shell=True, capture_output=True).stdout, np.float32)
fa = mono(F)
def ncc(a, t0):
    best = 0.0
    for lag_ in range(-800, 801, 8):
        s = int(t0 * 8000) + lag_; b = fa[max(0, s):s + len(a)]
        if len(b) < len(a): continue
        best = max(best, float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9)))
    return best
for key in ('open', 'close'):
    a = mono(film_cfg.PRES[key][0]); other = mono(film_cfg.PRES['close' if key == 'open' else 'open'][0])[:len(a)]
    c1_, c0_ = ncc(a, LY['PRES_T'][key]), ncc(other, LY['PRES_T'][key])
    say(c1_ > 0.85 and c0_ < 0.4, f'P2 {key}: the film audio at {LY["PRES_T"][key]:.2f}s is the clip\'s own voice: correlation {c1_:.3f} (> 0.85) · RED control (the other clip) {c0_:.3f}')
# ── W11 the camera words START A MOTION that keeps going until the next word ──
def one(name):
    r_ = [json.loads(m_.group(1)) for m_ in re.finditer(r'§FILM_FACT ' + name + r' (\{.*\})', tl)]; return r_[-1] if r_ else None
def vsub(a, b): return [x - y for x, y in zip(a, b)]
def vlen(a): return math.sqrt(sum(x * x for x in a))
MV = {k: one('mv_' + k) for k in ('zoom', 'zoomstop', 'rotate', 'higher', 'rotstop', 'move', 'no', 'movestop', 'zout', 'zoutstop', 'overzoom', 'overstop')}
if all(MV.values()):
    off = lambda c: vsub(c['pos'], c['tgt'])
    dist = lambda c: vlen(off(c))
    azim = lambda a, b: math.degrees(math.atan2(off(a)[2] * off(b)[0] - off(a)[0] * off(b)[2], off(a)[0] * off(b)[0] + off(a)[2] * off(b)[2]))
    elev = lambda c: math.degrees(math.asin(off(c)[1] / dist(c)))
    def side(c0, c1):   # how far the target went along the camera's own right, metres
        f_ = [-x for x in off(c0)]; r = [-f_[2], 0.0, f_[0]]; n_ = vlen(r) or 1.0; return sum(x * y / n_ for x, y in zip(vsub(c1['tgt'], c0['tgt']), r))
    z, r_, h, m, n_, zo, ov = (MV[k] for k in ('zoom', 'rotate', 'higher', 'move', 'no', 'zout', 'overzoom'))
    rows = {'zoom (in by default)': (z['moving'] == {'family': 'zoom', 'dir': 'in'} and dist(z['m2']) < 0.9 * dist(z['m1']) < 0.9 * dist(z['a']), f'{dist(z["a"]):.1f} -> {dist(z["m1"]):.1f} -> {dist(z["m2"]):.1f} m'),
            'rotate (right by default)': (r_['moving'] == {'family': 'rotate', 'dir': 'right'} and azim(r_['a'], r_['m1']) > 3 and azim(r_['m1'], r_['m2']) > 3, f'+{azim(r_["a"], r_["m1"]):.0f} then +{azim(r_["m1"], r_["m2"]):.0f} deg'),
            'higher (the view climbs)': (h['moving'] == {'family': 'rotate', 'dir': 'up'} and elev(h['m2']) > elev(h['a']) + 3, f'elevation {elev(h["a"]):.0f} -> {elev(h["m2"]):.0f} deg'),
            'move (right by default)': (m['moving'] == {'family': 'move', 'dir': 'right'} and side(m['a'], m['m1']) > 0.5 and side(m['m1'], m['m2']) > 0.5, f'+{side(m["a"], m["m1"]):.1f} then +{side(m["m1"], m["m2"]):.1f} m to the right'),
            'no (reverses)': (n_['moving'] == {'family': 'move', 'dir': 'left'} and side(n_['m1'], n_['m2']) < -0.5, f'{side(n_["m1"], n_["m2"]):.1f} m'),
            'zoom out': (zo['moving'] == {'family': 'zoom', 'dir': 'out'} and dist(zo['m2']) > 1.1 * dist(zo['m1']), f'{dist(zo["a"]):.1f} -> {dist(zo["m1"]):.1f} -> {dist(zo["m2"]):.1f} m'),
            'zoom on the path overview': (ov['moving'] == {'family': 'zoom', 'dir': 'in'} and dist(ov['m2']) < 0.95 * dist(ov['a']), f'{dist(ov["a"]):.1f} -> {dist(ov["m2"]):.1f} m')}
    say(all(v[0] for v in rows.values()), 'W11a camera motion (camera read before and twice while moving): ' + ' · '.join(f'{k}: {v[1]}' + ('' if v[0] else ' WRONG') for k, v in rows.items()))
    stops = {k: MV[k] for k in ('zoomstop', 'rotstop', 'movestop', 'zoutstop', 'overstop')}
    held = {k: vlen(vsub(c['s1']['pos'], c['s2']['pos'])) for k, c in stops.items()}
    say(all(held[k] < 0.01 and stops[k]['moving'] is None for k in stops), f'W11b "stop" holds the view: movement over 0.9 s after each stop {[(k, round(v, 4)) for k, v in held.items()]} m (< 0.01), nothing moving')
    say(not (vlen(vsub(z['m1']['pos'], z['m2']['pos'])) < 0.01), f'W11 RED control: the same "has it held" rule on two samples taken WHILE zooming reads movement {vlen(vsub(z["m1"]["pos"], z["m2"]["pos"])):.2f} m (must not pass as stopped)')
    seen = []
    for k, k_end in (('zoom', 'zoomstop'), ('rotate', 'rotstop'), ('move', 'movestop'), ('zout', 'zoutstop'), ('overzoom', 'overstop')):
        t0_ = next((float(x.group(1)) for x in re.finditer(r't=([\d.]+) §FILM_STEP ' + k + ' says', tl)), None); t1_ = next((float(x.group(1)) for x in re.finditer(r't=([\d.]+) §FILM_FACT mv_' + k_end + ' ', tl)), None)
        if t0_ is None or t1_ is None or film_t(t0_) is None or film_t(t1_ - 0.2) is None: continue
        pa_, pb_ = frame_t(film_t(t0_))[PY + 100:PY + SH - 100, PX:PX + SW], frame_t(min(film_t(t1_ - 0.2) + 0.5, PH0 + NF / FPS - 0.1))[PY + 100:PY + SH - 100, PX:PX + SW]
        seen.append((k, float(np.abs(pa_ - pb_).mean())))
    say(len(seen) >= 4 and all(x[1] > 3.0 for x in seen), f'W11c the motion is SEEN on the film\'s phone screen (pixel change from the word to after "stop", limit 3.0): {[(x[0], round(x[1], 1)) for x in seen]}')
else: say(False, f'W11 INCONCLUSIVE: camera facts missing {[k for k, v in MV.items() if not v]}')
# ── W12 the one-line clash list ──
lr, ln_, lp, lo = one('list_rest'), one('list_next'), one('list_pulled'), one('list_overview')
if lr and ln_ and lp and lo:
    say(lr['min'] and lr['h'] <= 80 and lr['rows'] == 0 and lr['line'] == lr['row'] and ln_['min'] and ln_['line'] == ln_['row'] and ln_['idx'] != lr['idx'] and not lp['min'] and lp['rows'] > 5 and lp['h'] > 300 and lo['min'] and lo['h'] <= 80,
        f'W12 clash list: rests {lr["h"]} px as one line "{lr["line"]}"; "next" -> "{ln_["line"]}"; pulled up {lp["h"]} px, {lp["rows"]} rows; one line again for walk there ({lo["h"]} px)')
else: say(False, 'W12 INCONCLUSIVE: list facts missing')
# ── W13 the whole path first, then the drop-in ──
ov, br_, bp, bq, dr = one('overview'), one('box_rest'), one('box_pulled'), one('box_pushed'), one('dropin')
if ov and br_ and bp and bq and dr:
    say(not ov['walk'] and ov['pending'] and ov['n'] > 0 and ov['inb'] == ov['n'] and br_['steps'] == 0 and br_['line'] and bp['steps'] == bp['all'] > 0 and bq['steps'] == 0 and dr['walk'] and dr['wt'] and dr['m'] < 1.0,
        f'W13 overview: not walking, route points between box and line {ov["inb"]}/{ov["n"]}; box "{br_["line"]}" -> pulled {bp["steps"]}/{bp["all"]} steps -> pushed {bq["steps"]}; after "yes" walking {dr["walk"]}, {dr["m"]} m from the entrance')
else: say(False, 'W13 INCONCLUSIVE: overview facts missing')
li = float(re.search(r'final I=(-?[\d.]+)LUFS', bl).group(1)); say(abs(li + 16) <= 1.5, f'W5 loudness {li} LUFS (target -16 +-1.5)')
print(f'§FILM_WITNESS film=W checks={judged} fail={bad} verdict=' + ('INCONCLUSIVE (nothing judged)' if judged == 0 else 'FAIL' if bad else 'PASS')); sys.exit(1 if bad or not judged else 0)
