# ⚠ DO NOT REMOVE — Scope: numeric witness of a finished theme short (no screenshots, no listening). READ ITS OUTPUT; INCONCLUSIVE when a population was empty.
# ISSUES: W0 frames 0-209 of the film == the coordinator's cartoon intro clip (MAD per frame; a shifted-by-1-s control must be far larger) · W4 frames == planned == counted, 1920x1080, 30 fps, audio present · W1 the footage on the canvas IS the take
#   (frame MAD at samples in every piece) · W1b the film's TIME is the take's: each tap's click ripple is on screen where the take logged the tap (and not 0.8 s before) · WC each cut of dead time is a frozen stretch of the take (MAD ~0), with a control
#   that a stretch where the page does change reads far higher · W2 each voice cue audible over the bed · W3 each caption on screen while spoken · W5 loudness ·
#   A: WA audio-only frame shows ONLY the mic dot (UI colour pixels before the fold vs after; dot pixels at the logged rect) · B: WP the push happens only after the spoken yes (0 pushes before / at the gate, 1 after, in the take's own order) and WE the ERP lands on the order
#   without a login (take facts) and its footage is on screen at the end.
# Run: <venv>/python film_witness.py <A|B> <film.mp4> <workDir> <takeDir>
import sys, os, re, json, subprocess, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import film_cfg
FILM = sys.argv[1]; F, WORK, TAKE = [os.path.abspath(x) for x in sys.argv[2:5]]; FPS = 30; LUMA = np.array([0.299, 0.587, 0.114], np.float32)
def run(c): return subprocess.run(c, shell=True, capture_output=True, text=True)
def frame_t(t, src=None):
    p = f'/tmp/_fw_{os.getpid()}.png'; run(f'ffmpeg -v error -y -ss {t:.4f} -i {src or F} -frames:v 1 {p}'); return np.asarray(Image.open(p).convert('RGB'), dtype=np.float32)
def src(k): return np.asarray(Image.open(f'{WORK}/p/{k:04d}.png').convert('RGB'), dtype=np.float32)   # footage frame k (1-based) as the take gave it
bl = open(f'{WORK}/build.log').read(); tl = open(f'{TAKE}/take.log').read(); TL = json.load(open(f'{TAKE}/take_lines.json')); PM = json.load(open(f'{WORK}/pieces.json')); VID = json.load(open(f'{TAKE}/video_path.json')); bad = 0; judged = 0
def say(ok, m):
    global bad, judged; judged += 1; bad += (not ok); print(('PASS ' if ok else 'FAIL ') + m)
planned = int(re.search(r'planned=(\d+) counted=(\d+)', bl).group(1)); NI = film_cfg.INTRO_FRAMES; PH0 = NI / FPS; NF = sum(p['frames'] for p in PM)
def film_t(t):   # take time -> film time (None when the take time is in a cut / gap)
    for p in PM:
        if p['take_from'] <= t < p['take_to']: return PH0 + (p['film_frame0'] + (t - p['take_from']) * FPS) / FPS
    return None
pr = json.loads(run(f'ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of json {F}').stdout)['streams'][0]
au = run(f'ffprobe -v error -select_streams a -show_entries stream=codec_name,sample_rate -of csv=p=0 {F}').stdout.strip()
say(int(pr['nb_read_frames']) == planned == NI + NF + 45 and (pr['width'], pr['height']) == (1920, 1080) and pr['r_frame_rate'] == '30/1' and bool(au), f'W4 frames={pr["nb_read_frames"]} planned={planned} = intro {NI} + footage {NF} + closing 45 · {pr["width"]}x{pr["height"]} {pr["r_frame_rate"]} audio={au}')
# W0 the intro
def gray(path, n, ss=0):
    raw = subprocess.run(f'ffmpeg -v error -ss {ss} -i {path} -frames:v {n} -vf scale=480:270,format=gray -f rawvideo -', shell=True, capture_output=True).stdout; return np.frombuffer(raw, np.uint8).reshape(-1, 270, 480).astype(np.float32)
a, b = gray(F, NI)[:, :245, :], gray(film_cfg.INTRO, NI)[:, :245, :]; n = min(len(a), len(b)); mad = np.abs(a[:n] - b[:n]).mean(axis=(1, 2)); sh_ = np.abs(a[:n - 30] - b[30:n]).mean(axis=(1, 2))   # rows above y=990 of 1080: the burned-in caption line ("Help me!") sits below
say(n == NI and float(mad.max()) < 3.0 and float(sh_.mean()) > 3 * float(mad.mean()), f'W0 film frames 0-{NI - 1} vs the intro clip: {n} frames, MAD mean {mad.mean():.2f} max {mad.max():.2f} (limit 3.0) · RED control (clip shifted by 1 s) mean MAD {sh_.mean():.2f} must be > 3x the aligned one')
# W1 footage == take frames
res = []
for p in PM:
    for k in sorted({0, p['frames'] // 3, 2 * p['frames'] // 3, p['frames'] - 3}):
        full = (frame_t((NI + p['film_frame0'] + k + 0.5) / FPS) @ LUMA)[0:850, 0:1920]; s = (src(p['film_frame0'] + k + 1) @ LUMA)
        c = [float(np.abs(full - (src(p['film_frame0'] + k + 1 + j) @ LUMA)).mean()) for j in range(-2, 3) if 1 <= p['film_frame0'] + k + 1 + j <= NF]; res.append(min(c))
say(all(r < 3.0 for r in res) and len(res) >= 4, f'W1 footage on the canvas vs the take frames: {len(res)} samples over {len(PM)} piece(s), best MAD luma per sample {[round(r, 2) for r in res]} (limit 3.0)')
# W1b the film's time is the take's: the click ripple of each tap
def rip(img): return int(((img[..., 0] > 215) & (img[..., 1] < 140) & (img[..., 2] > 70) & (img[..., 2] < 175)).sum())
taps = [(l['t'], int(re.search(r'x=(\d+)', l['text']).group(1)), int(re.search(r'y=(\d+)', l['text']).group(1)), l.get('page')) for l in TL if l['text'].startswith('§FILM_TAP')]
for t, x, y, pg in taps:
    ft = film_t(t)
    if ft is None: say(False, f'W1b tap at take {t:.2f}s is not inside any piece of the footage'); continue
    sx = 1920 / 1280; bx = lambda im: im[max(0, int(y * sx) - 90):int(y * sx) + 90, max(0, int(x * sx) - 90):int(x * sx) + 90]
    after = max(rip(bx(frame_t(ft + k / 30.0))) for k in range(-2, 15)); before = max(rip(bx(frame_t(max(0.0, ft - 0.8) + k / 30.0))) for k in range(0, 6))
    say(after > 25 and before < 5, f'W1b tap at take {t:.2f}s (film {ft:.2f}s, page {pg}): ripple-colour pixels max {before} 0.8 s before -> max {after} within -0.07..+0.5 s (need <5 -> >25)')
if not taps: say(False, 'W1b INCONCLUSIVE: no tap in the take')
# WC cuts are frozen stretches
cuts = [(m.group(1), float(m.group(2)), float(m.group(3))) for m in re.finditer(r'§FILM_CUT page=(\w+) take ([\d.]+)-([\d.]+)s', bl)]
vsy = {m.group(1): float(m.group(2)) for m in re.finditer(r'§FILM_SYNC_CHECK page=(\w+) video_on=([\d.]+)s', bl)}
def mk(page, key): return [l['t'] for l in TL if l.get('page') == page and l['text'] == '§FILM_MARK ' + key][0]
def take_frame(page, t): return frame_t(vsy[page] + (t - mk(page, 'on')), VID[page])
fro = []
for page, a_, b_ in cuts:
    d = float(np.abs((take_frame(page, a_ + 0.03) @ LUMA) - (take_frame(page, b_ - 0.06) @ LUMA)).mean()); fro.append(d)
    say(d < 1.0, f'WC cut page={page} take {a_:.2f}-{b_:.2f}s ({b_ - a_:.2f}s): MAD between its first and last frame {d:.3f} (frozen < 1.0: nothing visible was cut)')
if cuts:
    mm_ = [l['t'] for l in TL if l['text'] == '§FIND_TALK menu']; t0_ = mm_[0] if mm_ else None
    if t0_ is not None:
        ctl = max(float(np.abs((take_frame('v', t0_ - 0.2) @ LUMA) - (take_frame('v', t0_ + dt) @ LUMA)).mean()) for dt in (3.0, 6.0, 9.0))
        say(ctl > 1.0 and ctl > 3 * max(fro), f'WC RED control: the take frame before the Menu vs frames after it (Find opens) MAD {ctl:.2f} must be > 1.0 and 3x the largest cut ({max(fro):.3f}) — the judge can see a real change')
else: print('WC no cut of dead time in this take (nothing to judge)')
# W2 audio cues, W3 captions
raw = subprocess.run(f'ffmpeg -v error -i {F} -vn -ac 1 -ar 48000 -f f32le -', shell=True, capture_output=True).stdout; au_ = np.frombuffer(raw, np.float32); SR = 48000
rms = lambda t0, t1: float(np.sqrt(np.mean(au_[int(t0 * SR):int(t1 * SR)] ** 2)) + 1e-9)
floor = rms(0.3, 1.5); cues = re.findall(r'§FILM_CUES (app|worker) t=([\d.]+)s end=([\d.]+)s clip=([\d.]+)s', bl)
print(f'§FILM_WITNESS music-only floor rms={floor:.5f} (intro 0.3-1.5 s)')
for kind, t, e, c in cues:
    t = float(t); r = rms(t + 0.05, t + 0.05 + min(float(c), 0.4)); say(r > 4 * floor, f'W2 {kind} cue at {t:.2f}s audible: rms {r:.4f} vs floor {floor:.5f} (x{r / floor:.1f})')
for kind, t, e, c in cues:
    t = float(t); y0, y1 = (862, 990) if kind == 'app' else (1000, 1070); cur = frame_t(t + min(float(c), 1.0) * 0.6)[y0:y1, 140:1780]; wc = int(((cur > 230).all(axis=2)).sum())
    say(wc > (300 if kind == 'app' else 120), f'W3 {kind} caption at {t:.2f}s: bright (caption) pixels {wc} in its row while spoken')
if not cues: say(False, 'W2 INCONCLUSIVE: no cue')
li = float(re.search(r'final I=(-?[\d.]+)LUFS', bl).group(1)); say(abs(li + 16) <= 1.5, f'W5 loudness {li} LUFS (target -16 +-1.5)')
# ── per film ──
if FILM == 'A':
    fa = [json.loads(re.search(r'§FILM_FACT audio_only (\{.*\})', l).group(1)) for l in tl.splitlines() if '§FILM_FACT audio_only {' in l]; pre = [json.loads(re.search(r'§FILM_FACT pre_fold (\{.*\})', l).group(1)) for l in tl.splitlines() if '§FILM_FACT pre_fold {' in l]
    q = [c for c in cues if c[0] == 'worker'][-1]; tq = float(q[1]) + 0.3; tf = [l['t'] for l in TL if '§FIND_TALK size open→audio' in l['text']]
    if fa and pre and tf:
        dot = fa[0]['dotRect']; s = 1920 / 1280
        def cyan(im): return int(((im[..., 0] < 110) & (im[..., 1] > 170) & (im[..., 2] > 230)).sum())
        def red(im): return int(((im[..., 0] > 200) & (im[..., 1] < 90) & (im[..., 2] < 90)).sum())
        ft_before = film_t(tf[0] - 0.4); fb = frame_t(ft_before)[0:850, :]; fq = frame_t(tq)[0:850, :]; dr = fq[int(dot[1] * s) - 4:int((dot[1] + dot[3]) * s) + 4, int(dot[0] * s) - 4:int((dot[0] + dot[2]) * s) + 4]
        say(fa[0]['visible'] == {'panel': False, 'pill': False, 'dot': True} and not fa[0]['panel'] and not fa[0]['pill'] and not fa[0]['row'] and not fa[0]['float'] and fa[0]['dot'], f'WA take facts at the fold: visible={fa[0]["visible"]} panel={fa[0]["panel"]} pill={fa[0]["pill"]} row={fa[0]["row"]} float={fa[0]["float"]} dot={fa[0]["dot"]} (only the dot)')
        say(cyan(fb) > 30 and cyan(fq) < 5 and red(dr) > 40, f'WA film: UI-cyan pixels in the footage {cyan(fb)} 0.4 s before the fold -> {cyan(fq)} while the last question is spoken (film {tq:.2f}s); mic-dot red pixels in its rect {red(dr)} (need >30 -> <5, dot >40)')
    else: say(False, 'WA INCONCLUSIVE: no audio_only / pre_fold facts or fold line')
else:
    ln = tl.splitlines(); iy = next((i for i, l in enumerate(ln) if '§NL_VOICE confirm yes' in l), None); ip = [i for i, l in enumerate(ln) if re.search(r'§PROJ_PUSH project=', l)]; ig = next((i for i, l in enumerate(ln) if 'pushes_at_gate' in l), None)
    pb = re.search(r'pushes_before (\d+)', tl); pg_ = re.search(r'pushes_at_gate (\d+)', tl); pa = re.search(r'pushes_after (\d+)', tl)
    say(iy is not None and len(ip) == 1 and ip[0] > iy and pb and pb.group(1) == '0' and pg_ and pg_.group(1) == '0' and pa and pa.group(1) == '1', f'WP the push happens only after the spoken yes: pushes before {pb and pb.group(1)} · at the gate {pg_ and pg_.group(1)} · after {pa and pa.group(1)} (must be 0, 0, 1) · `§NL_VOICE confirm yes` at log line {iy} < `§PROJ_PUSH` at {ip}')
    st = re.search(r'§FILM_FACT erp_state (\{.*\})', tl); dl = re.search(r'§FILM_FACT devicelogin (.*)', tl); ld = re.search(r'§FILM_FACT landed (.*)', tl); pid = re.search(r'§PROJ_PUSH_LINK project=(\d+)', tl)
    S_ = json.loads(st.group(1)) if st else {}; ok = bool(st and dl and ld and pid and S_.get('login') == 'none' and S_.get('role') is not None and (S_.get('state') or {}).get('win') == 130 and str((S_.get('state') or {}).get('key')) == pid.group(1) and isinstance(S_.get('row'), list) and str(S_['row'][0]) == pid.group(1) and re.search(r'user=', dl.group(1)) and re.search(r'landed', ld.group(1)))
    say(ok, f'WE the ERP lands on the order WITHOUT a login: device login line {dl and dl.group(1)[:90]!r} · deep link {ld and ld.group(1)[:90]!r} · login screen display={S_.get("login")} · window {(S_.get("state") or {}).get("win")} record {(S_.get("state") or {}).get("key")} (pushed order {pid and pid.group(1)}) · db row {S_.get("row")}')
    lastp = PM[-1]; fe = frame_t((NI + lastp['film_frame0'] + lastp['frames'] - 2) / FPS)[0:850, :]; fv = frame_t((NI + PM[0]['film_frame0'] + PM[0]['frames'] - 2) / FPS)[0:850, :]
    say(len(PM) == 2 and float((fe @ LUMA).std()) > 10 and float(np.abs((fe @ LUMA) - (fv @ LUMA)).mean()) > 15, f'WE film: the last footage is the ERP page (second piece, page {lastp["page"]}): luma std {float((fe @ LUMA).std()):.1f} (>10 = not blank), differs from the viewer\'s last frame by MAD {float(np.abs((fe @ LUMA) - (fv @ LUMA)).mean()):.1f} (>15)')
print(f'§FILM_WITNESS film={FILM} checks={judged} fail={bad} verdict=' + ('INCONCLUSIVE (nothing judged)' if judged == 0 else 'FAIL' if bad else 'PASS')); sys.exit(1 if bad or not judged else 0)
