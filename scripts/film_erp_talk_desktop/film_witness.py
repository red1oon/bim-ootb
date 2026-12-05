# ⚠ DO NOT REMOVE — Scope: numeric witness of the finished film "Talk to the ERP" (no screenshots, no listening). READ ITS OUTPUT; INCONCLUSIVE when a population was empty.
# ISSUES: W1 the footage on the canvas IS the take (frame MAD) and its waveform / typing / window-opening moments sit where the take's log says; W2 each voice / key cue is audible at its cue time (RMS vs the music-only floor);
#         W3 each caption is on screen while its line is spoken; W4 frames == planned, 1920x1080, 30 fps, audio present; W5 loudness; W6 the window opens in the picture when the ERP says it opens;
#         W8 "shutdown" is said ONCE and the take never reached `§ERP_TALK close go` (the film does not close itself).
# Run: <venv>/python film_witness.py <film.mp4> <workDir> <takeDir>
import sys, os, re, json, subprocess, numpy as np
from PIL import Image
F, WORK, TAKE = [os.path.abspath(x) for x in sys.argv[1:4]]; FPS = 30; LUMA = np.array([0.299, 0.587, 0.114], np.float32)
def run(c): return subprocess.run(c, shell=True, capture_output=True, text=True)
def frame(t):
    p = f'/tmp/_fw_{os.getpid()}.png'; run(f'ffmpeg -v error -y -ss {t:.4f} -i {F} -frames:v 1 {p}'); return np.asarray(Image.open(p).convert('RGB'), dtype=np.float32)
def src(k): return np.asarray(Image.open(f'{WORK}/p/{k:04d}.png').convert('L'), dtype=np.float32)
bl = open(f'{WORK}/build.log').read(); tl = open(f'{TAKE}/take.log').read(); tj = json.load(open(f'{TAKE}/take_lines.json')); bad = 0; judged = 0
def say(ok, m):
    global bad, judged; judged += 1; bad += (not ok); print(('PASS ' if ok else 'FAIL ') + m)
planned = int(re.search(r'planned=(\d+) counted=(\d+)', bl).group(1)); N = int(re.search(r'footage=(\d+)', bl).group(1)); nI = int(re.search(r'opening=(\d+)', bl).group(1)); PH0 = nI / FPS   # the opening card comes first: take time t is film time t + PH0
pr = json.loads(run(f'ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of json {F}').stdout)['streams'][0]
au = run(f'ffprobe -v error -select_streams a -show_entries stream=codec_name,sample_rate -of csv=p=0 {F}').stdout.strip()
say(int(pr['nb_read_frames']) == planned and (pr['width'], pr['height']) == (1920, 1080) and pr['r_frame_rate'] == '30/1' and bool(au), f'W4 frames={pr["nb_read_frames"]} planned={planned} {pr["width"]}x{pr["height"]} {pr["r_frame_rate"]} audio={au}')
# W1 footage == take frames (the footage sits at 0,0 of the canvas); the output frame may sit +-2 take frames from the nominal one
res = []
for k in sorted({1, 150, N // 4, N // 2, 3 * N // 4, N - 4}):
    full = (frame((nI + k - 1 + 0.5) / FPS) @ LUMA)[0:850, 0:1920]; c = [float(np.abs(full - src(k + j)).mean()) for j in range(-2, 3) if 1 <= k + j <= N]; res.append(min(c))
say(all(r < 3.0 for r in res) and len(res) == 6, f'W1 footage on the canvas vs the take frames: best MAD luma per sample {[round(r, 2) for r in res]} (limit 3.0)')
# W1b waveform timing: the region where the picture MOVES while Listening (found from the take's own frames: pixels with a large std over 40 frames), nearest-frame test + a red control
st0 = int((float(re.search(r't=([\d.]+) §FILM_FACT pill', tl).group(1)) - 0.4) * FPS); stack = np.stack([src(k) for k in range(st0, st0 + 20)]); sd = stack.std(axis=0); sd[:, :1500] = 0; sd[650:, :] = 0   # the first 0.7 s after the Talk tap: only the waveform moves
ys, xs = np.where(sd > 3); wb = (int(ys.min()) - 2, int(ys.max()) + 3, int(xs.min()) - 2, int(xs.max()) + 3) if len(ys) else None
print(f'§FILM_WITNESS moving region while Listening (y0,y1,x0,x1) = {wb} from {len(ys)} pixels with std>3 over 20 take frames')
if wb:
    for k in (st0 + 60, st0 + 200, st0 + 330):
        out = (frame((nI + k - 1 + 0.5) / FPS) @ LUMA)[wb[0]:wb[1], wb[2]:wb[3]]
        errs = {kk: float(np.abs(out - src(kk)[wb[0]:wb[1], wb[2]:wb[3]]).mean()) for kk in range(k - 8, k + 9) if 1 <= kk <= N}; bk = min(errs, key=errs.get); spread = max(errs.values()) - min(errs.values())
        say(spread > 1.0 and abs(bk - k) <= 2, f'W1b waveform timing at take frame {k}: nearest take frame {bk} (offset {bk - k:+d}), error spread {spread:.2f} (must exceed 1.0 or the test saw no motion)')
        if k == st0 + 200: say(abs(bk - (k + 15)) > 2, f'W1b RED control: judged as take frame {k + 15} must FAIL (nearest is {bk}) — a timing judge that cannot fail is not a witness')
else: say(False, 'W1b INCONCLUSIVE: no moving region found while Listening')
# W6 the window opens in the picture when the ERP's own act line says so
ev = [(l['t'], l['text']) for l in tj if re.search(r'§ERP_TALK act (win|new) ', l['text'])]
for t, txt in ev:
    ref = (frame(max(0.0, t + PH0 - 0.4)) @ LUMA)[100:800, 540:1540]; first = None
    for i in range(int((t + PH0 - 0.3) * FPS), int((t + PH0 + 2.5) * FPS)):
        if float(np.abs((frame((i + 0.5) / FPS) @ LUMA)[100:800, 540:1540] - ref).mean()) > 4.0: first = i / FPS - PH0; break
    say(first is not None and -0.1 <= first - t <= 1.0, f'W6 the middle of the screen changes at {first if first is None else round(first, 2)}s vs "{txt.strip()}" at {t:.2f}s (limit +1.0 s; None = nothing opened -> FAIL)')
if not ev: say(False, 'W6 INCONCLUSIVE: no §ERP_TALK act line in the take')
# W2 audio cues
raw = subprocess.run(f'ffmpeg -v error -i {F} -vn -ac 1 -ar 48000 -f f32le -', shell=True, capture_output=True).stdout; a = np.frombuffer(raw, np.float32); SR = 48000
rms = lambda t0, t1: float(np.sqrt(np.mean(a[int(t0 * SR):int(t1 * SR)] ** 2)) + 1e-9)
floor = rms(PH0 + 0.5, PH0 + 3.0); cues = re.findall(r'§FILM_CUES (app|worker) t=([\d.]+)s end=([\d.]+)s clip=([\d.]+)s', bl); kt = [float(x) for x in re.findall(r'§FILM_KEYT ([\d.]+)', bl)]
print(f'§FILM_WITNESS music-only floor rms={floor:.5f} (footage 0.5-3.0 s)')
for kind, t, e, c in cues:
    t = float(t); r = rms(t + 0.05, t + 0.05 + min(float(c), 0.4)); say(r > 4 * floor, f'W2 {kind} cue at {t:.2f}s audible: rms {r:.4f} vs floor {floor:.5f} (x{r / floor:.1f})')
r = float(np.mean([rms(x, x + 0.05) for x in kt])) if kt else 0.0; say(bool(kt) and r > 2.5 * floor, f'W2 {len(kt)} key clicks audible: mean rms over the first 50 ms of each click {r:.4f} vs floor {floor:.5f} (x{r / floor:.1f}; audible = at least 2.5x = +8 dB over the music bed)')
# W3 captions on screen (ERP row y 862-990, worker row y 1000-1070; white text pixels)
for kind, t, e, c in cues:
    t = float(t); y0, y1 = (862, 990) if kind == 'app' else (1000, 1070); cur = frame(t + min(float(c), 1.0) * 0.6)[y0:y1, 140:1780]; wc = int(((cur > 230).all(axis=2)).sum())
    say(wc > (300 if kind == 'app' else 120), f'W3 {kind} caption at {t:.2f}s: bright (caption) pixels {wc} in its row while spoken')
# W7 each key click is matched by a visible change of the typed text in the How To box (rect logged by the take, in footage pixels)
rr = re.search(r'§FILM_SHOT 4a tap the How To box rect=\[(\d+),(\d+),(\d+),(\d+)\]', tl)
if rr and kt:
    x0, y0, w0, h0 = [int(v) for v in rr.groups()]; g = lambda tt: src(min(N, max(1, int(round(tt * FPS)) + 1)))[y0:y0 + h0, x0:x0 + w0]
    seen = [float(np.abs(g(t - PH0 + 0.25) - g(t - PH0 - 0.05)).mean()) > 0.3 for t in kt]; say(sum(seen) >= 0.8 * len(kt), f'W7 typed text changes after the key click: {sum(seen)}/{len(kt)} keys followed by a visible change in the box within 0.25 s (need 80 %; box {x0},{y0},{w0},{h0})')
else: say(False, 'W7 INCONCLUSIVE no input-box rect / key times in the logs')
# W8 shutdown once, the film does not close itself
n_sd = len(re.findall(r'§FILM_WORKER say "shutdown"', tl)); went = '§ERP_TALK close go' in tl; armed = '§ERP_TALK close armed' in tl
say(n_sd == 1 and armed and not went, f'W8 "shutdown" said {n_sd}x · `§ERP_TALK close armed` {armed} · `§ERP_TALK close go` {went} (must be 1, True, False)')
li = float(re.search(r'final I=(-?[\d.]+)LUFS', bl).group(1)); say(abs(li + 16) <= 1.5, f'W5 loudness {li} LUFS (target -16 +-1.5)')
print(f'§FILM_WITNESS checks={judged} fail={bad} verdict=' + ('INCONCLUSIVE (nothing judged)' if judged == 0 else 'FAIL' if bad else 'PASS')); sys.exit(1 if bad or not judged else 0)
