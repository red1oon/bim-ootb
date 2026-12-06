# ⚠ DO NOT REMOVE — Scope: numeric witness of the finished film "Augmented Display" (no screenshots, no listening). READ ITS OUTPUT; INCONCLUSIVE when a population was empty; every judge has a RED control that must fail.
# ISSUES: W4 frames == planned == counted · W0 intro frames == the clip · W1 the phone on the canvas IS the take's screencast · W1b taps (finger ripples) where the take logged them · WC cuts are frozen stretches
#   W6 the phone's HUD overlay text == §HUD_CUE at its times (the page's own DOM log vs the cue log) · W6b the overlay is on screen when a cue is in effect and off when not · W6c the overlay text READ from the take's pixels (OCR) == §HUD_CUE
#   W7 the SPECS pane draws, at every sampled film frame, the §HUD_CUE in effect at that frame's take time (derived HERE from the take, independent of the build): the recorded state, the arrow angle READ BACK FROM THE FILM'S PIXELS, the text by pixel template; a wrong-text control must read far worse
#   W7b the header box says OFFLINE and its request count is the take's (OCR of the film's header) · W8 the arrow swing in the film == the compass turn · W9 OFFLINE is true: the take's own count (blocked 0, nothing left), the planted-request control, the rule on a planted violation
#   W2 each voice cue audible · W3 each caption on screen while spoken · W5 loudness
# Run: <venv>/python film_witness_ad.py <film.mp4> <workDir> <takeDir> <offlineControl.log>
import sys, os, re, json, subprocess, math, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..', 'film_talk_shorts')); import film_cfg, specs_render as SR
F, WORK, TAKE, OCTL = [os.path.abspath(x) for x in sys.argv[1:5]]; FPS = 30; LUMA = np.array([0.299, 0.587, 0.114], np.float32)
def run(c): return subprocess.run(c, shell=True, capture_output=True, text=True)
def frame_t(t, src=None, vf=''):
    p = f'/tmp/_fwad_{os.getpid()}.png'; run(f'ffmpeg -v error -y -ss {t:.4f} -i {src or F} {vf} -frames:v 1 {p}'); return np.asarray(Image.open(p).convert('RGB'), dtype=np.float32)
bl = open(f'{WORK}/build.log').read(); tl = open(f'{TAKE}/take.log').read(); TL = json.load(open(f'{TAKE}/take_lines.json')); PM = json.load(open(f'{WORK}/pieces.json')); LY = json.load(open(f'{WORK}/layout.json')); REC = json.load(open(f'{WORK}/specs_frames.json'))
VID = json.load(open(f'{TAKE}/video_path.json')); bad = 0; judged = 0
def say(ok, m):
    global bad, judged; judged += 1; bad += (not ok); print(('PASS ' if ok else 'FAIL ') + m)
NI, TR, NF, CL = LY['INTRO_N'], LY['TR_N'], LY['N'], LY['CL_N']; F0 = NI + TR; PH0 = F0 / FPS; PX, PY, SW, SH = LY['scr']; LAG = LY['LAG']
planned = int(re.search(r'planned=(\d+) counted=(\d+)', bl).group(1)); counted = int(re.search(r'planned=(\d+) counted=(\d+)', bl).group(2))
pr = json.loads(run(f'ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of json {F}').stdout)['streams'][0]; au = run(f'ffprobe -v error -select_streams a -show_entries stream=codec_name,sample_rate -of csv=p=0 {F}').stdout.strip()
say(int(pr['nb_read_frames']) == planned == counted == NI + TR + NF + CL and (pr['width'], pr['height']) == (1920, 1080) and pr['r_frame_rate'] == '30/1' and bool(au), f'W4 film frames={pr["nb_read_frames"]} planned={planned} counted={counted} = intro {NI} + transition {TR} + footage {NF} + closing {CL} · {pr["width"]}x{pr["height"]} {pr["r_frame_rate"]} audio={au} · {int(pr["nb_read_frames"]) / FPS:.2f} s')
# ── own derivations from the TAKE (independent of build_ad.py's per-frame record) ──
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
def cue_in_effect(t, lag=0.0):
    c = None
    for tt, cc in EV:
        if tt <= t - lag: c = cc
    return c
def near(t, lag, w=0.15):   # every cue state in effect anywhere in [t-lag-w, t-lag+w] (the screencast's latency is measured, not exact)
    out = [cue_in_effect(t - lag + d) for d in np.linspace(-w, w, 7)]; return out
def dtxt(m): return ('%.1f km' % (m / 1000)) if m >= 1000 else (('%.1f' % m) if m < 10 else str(int(math.floor(m + 0.5)))) + ' m'
# ── W0 the intro ──
def gray(path, n, ss=0):
    raw = subprocess.run(f'ffmpeg -v error -ss {ss} -i {path} -frames:v {n} -vf scale=480:270,format=gray -f rawvideo -', shell=True, capture_output=True).stdout; return np.frombuffer(raw, np.uint8).reshape(-1, 270, 480).astype(np.float32)
a_, b_ = gray(F, NI)[:, :245, :], gray(film_cfg.INTRO_AD, NI)[:, :245, :]; n = min(len(a_), len(b_)); mad = np.abs(a_[:n] - b_[:n]).mean(axis=(1, 2)); sh_ = np.abs(a_[:n - 30] - b_[30:n]).mean(axis=(1, 2))
say(n == NI and float(mad.max()) < 3.0 and float(sh_.mean()) > 3 * float(mad.mean()), f'W0 film frames 0-{NI - 1} vs the intro clip: {n} frames, MAD mean {mad.mean():.2f} max {mad.max():.2f} (limit 3.0) · RED control (clip shifted by 1 s) mean MAD {sh_.mean():.2f} must be > 3x the aligned one')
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
    before = max(rip(bx(frame_t(max(0.0, ft - 0.8) + k / 30.0))) for k in range(0, 21, 4)); after = max(rip(bx(frame_t(ft + k / 30.0))) for k in range(-2, int((LAG + 0.7) * 30))); return before, after
skipped_taps = 0
for t, x, y in taps:
    ft = film_t(t)
    if ft is None: print(f'NOTE W1b tap at take {t:.2f}s falls inside a CUT (a frozen stretch of the screencast, cut with its stall: §FILM_CUT): it is not on the film, not judged'); skipped_taps += 1; continue
    before, after = rise(ft, tapbox(x, y)); say(after >= before + 20 and before < 60, f'W1b finger tap at take {t:.2f}s (film {ft:.2f}s) at phone ({x},{y}): ripple-colour (pink) pixels in the tap box {before} before the tap -> max {after} within -0.07..+(screencast latency {LAG:.2f} + 0.7) s (need a rise of >= 20 over a pre-tap level < 60)')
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
# ── WL the screencast latency is re-measured HERE from the take's own frames ──
_first = next(t for t, c in EV if c); kf = next((k for k in range(max(0, int((_first - 1) * 30)), NF) if take_t(k) >= _first - 0.5 and int(((lambda a: ((a[..., 1] > 220) & (a[..., 0] > 90) & (a[..., 0] < 170) & (a[..., 2] > 120) & (a[..., 2] < 190)))(np.asarray(Image.open(f'{WORK}/f/{k + 1:04d}.png').convert('RGB')).astype(int)[8:56, 100:290])).sum()) > 40), None)
say(kf is not None and abs((take_t(kf) - _first) - LAG) <= 0.05 and 0.0 <= LAG <= 0.6, f'WL screencast latency of the phone overlay: build used {LAG:.3f} s, re-measured here {((take_t(kf) - _first) if kf is not None else float("nan")):.3f} s (first §HUD_CUE at {_first:.3f}s, overlay first on a footage frame at {take_t(kf) if kf is not None else None}) — within 0.05 s, inside 0..0.6 s')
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
    st = near(take_t(k), LAG); cue = st[3]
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
    st = [c for c in near(take_t(k), LAG) if c is not None]
    if not st: continue
    cue = st[len(st) // 2]
    fr = np.asarray(Image.open(f'{WORK}/f/{k + 1:04d}.png').convert('RGB'), dtype=np.float32); reg = fr[8:56, 120:290]; txt = ocr(reg); nc += 1
    norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower()); hit = any(norm(c['label']) in norm(txt) and norm(dtxt(c['distanceM']).replace(' m', '')) in norm(txt) for c in st); okc += hit; rows.append((k, cue['label'], dtxt(cue['distanceM']), txt, hit))
say(nc >= 6 and okc >= max(1, int(0.75 * nc)), f'W6c phone overlay text READ (OCR) from the take\'s pixels == the §HUD_CUE label + distance at {okc}/{nc} sampled frames (>= 75 %): ' + '; '.join(f'f{k} want "{l} {d}" read "{t}"' for k, l, d, t, h in rows[:4]))
# ── W7 the specs pane, frame by frame ──
mism = [k for k in range(NF) if (REC[k]['cue'] is None) != (cue_in_effect(take_t(k), LAG) is None) or (REC[k]['cue'] is not None and (abs(REC[k]['cue']['arrowDeg'] - cue_in_effect(take_t(k), LAG)['arrowDeg']) > 0.051 or abs(REC[k]['cue']['distanceM'] - cue_in_effect(take_t(k), LAG)['distanceM']) > 0.051 or REC[k]['cue']['label'] != cue_in_effect(take_t(k), LAG)['label']))]
say(len(REC) == NF and not mism, f'W7a the renderer\'s record (specs_frames.json: {len(REC)} frames) == the cue in effect (screencast latency {LAG:.3f} s) derived HERE from the take (§HUD_CUE + the piece map) at ALL {NF} footage frames: mismatching frames {mism[:5]}')
x0, y0, x1, y1 = LY['pane']; PWd, PHt = x1 - x0, y1 - y0
proc = subprocess.Popen(f'ffmpeg -v error -ss {F0 / FPS:.4f} -i {F} -vf "crop={PWd}:{PHt}:{x0}:{y0},select=not(mod(n\\,2))" -vsync 0 -frames:v {(NF + 1) // 2} -f rawvideo -pix_fmt rgb24 -', shell=True, stdout=subprocess.PIPE)
fsz = PWd * PHt * 3; nread = 0; angs = []; errs = []; tmpl = []; tctl = []; idle_ok = idle_n = 0; series = []
while True:
    buf = proc.stdout.read(fsz)
    if len(buf) < fsz: break
    k = nread * 2; nread += 1; pane = Image.frombytes('RGB', (PWd, PHt), buf); cue = cue_in_effect(take_t(k), LAG); read = SR.read_arrow_deg(pane); series.append((k, read, cue))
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
    j0, j1, j2 = json.loads(c0.group(1)), json.loads(c1.group(1)), json.loads(c2.group(1)); dal = w(max(al, key=lambda a: abs(w(a - al[0]))) - al[0]); d_cue = w(j1['arrowDeg'] - j0['arrowDeg']); back = w(j2['arrowDeg'] - j1['arrowDeg'])
    ws = [(k, r, c) for k, r, c in series if c is not None and c['pose'] == 'walk' and r is not None]; base = [r for k, r, c in ws][:3]; sw = max((abs(w(r - np.mean(base))) for k, r, c in ws), default=0); pk = max(ws, key=lambda x: abs(w(x[1] - np.mean(base))), default=None)
    say(abs(abs(dal) - 90) < 1 and abs(d_cue - dal) <= 3 and abs(w(back + dal)) <= 3 and abs(sw - abs(dal)) <= 4, f'W8 arrow swing == compass turn: compass alpha {al[0]:.0f} -> {al[0] + dal:.0f} (turn {dal:+.0f} deg) · the cue\'s arrowDeg {j0["arrowDeg"]} -> {j1["arrowDeg"]} (delta {d_cue:+.1f}) and back to {j2["arrowDeg"]} (delta {back:+.1f}) · in THE FILM (specs pane pixels) the walk-pose arrow swings by {sw:.1f} deg from its resting angle (peak at footage frame {pk[0] if pk else None})')
else: say(False, 'W8 INCONCLUSIVE: no compass / cue_turned facts in the take')
# ── W9 OFFLINE is true ──
mo = re.findall(r'§FILM_OFFLINE requests=(\d+) blocked=(\d+) local=(\d+) failed=(\d+) nonlocal_responses=(\d+)', tl); on_t = [l['t'] for l in TL if l['text'].startswith('§FILM_OFFLINE on navigator.onLine=false')]
def offline_ok(blocked, nonlocal_resp): return blocked == 0 and nonlocal_resp == 0
if mo and on_t:
    rq, bk, lc, fl, nr = map(int, mo[-1]); first_footage = min(l['t'] for l in TL if l['text'].startswith('§FIND_TALK') and l['t'] >= 0)
    say(rq > 0 and offline_ok(bk, nr) and fl == 0 and on_t[0] <= 0.1 and on_t[0] < first_footage, f'W9 OFFLINE count of the take: requests attempted {rq} (> 0: the counter was live), blocked {bk} (the app TRIED to reach out: must be 0), nonlocal_responses {nr} (a request LEFT the machine: must be 0), local answered {lc}, local failed {fl} · navigator.onLine=false logged at take {on_t[0]:.3f}s, before the first Talk line ({first_footage:.2f}s) · §FILM_OFFLINE requests={rq} blocked={bk}')
else: say(False, 'W9 INCONCLUSIVE: no §FILM_OFFLINE line')
say(not offline_ok(1, 0) and not offline_ok(0, 1) and offline_ok(0, 0), 'W9 RED control (the rule on a planted violation): blocked=1 or nonlocal_responses=1 -> FAIL, 0/0 -> PASS')
ct = open(OCTL).read() if os.path.exists(OCTL) else ''; cm = re.search(r'§FILM_OFFLINE_CONTROL requests=(\d+) blocked=(\d+) local=(\d+) failed=\d+ nonlocal_responses=(\d+)', ct)
say(bool(cm) and int(cm.group(1)) == 2 and int(cm.group(2)) == 1 and int(cm.group(4)) == 0 and 'verdict=PASS' in ct, f'W9 planted-request control (offline_control.js, same wiring): {cm.group(0) if cm else "NO LOG"} -> a planted outside request is counted (requests {cm.group(1) if cm else None}) and blocked ({cm.group(2) if cm else None}), nothing left ({cm.group(4) if cm else None}); under the film rule blocked > 0 would FAIL the film')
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
li = float(re.search(r'final I=(-?[\d.]+)LUFS', bl).group(1)); say(abs(li + 16) <= 1.5, f'W5 loudness {li} LUFS (target -16 +-1.5)')
print(f'§FILM_WITNESS film=D checks={judged} fail={bad} verdict=' + ('INCONCLUSIVE (nothing judged)' if judged == 0 else 'FAIL' if bad else 'PASS')); sys.exit(1 if bad or not judged else 0)
