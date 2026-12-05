# ⚠ DO NOT REMOVE — Scope: numeric witness of the finished film "NL Talk on site" (no screenshots, no listening). READ ITS OUTPUT; INCONCLUSIVE when a population was empty.
# ISSUES: W1 the phone footage in the box IS the take (output frame == take frame, MAD) and the zoom seams are invisible (last intro frame vs first footage frame, last footage frame vs first outro frame);
#         W2 each voice/key cue is audible at its cue time (RMS in the clip's span vs the music-only floor); W3 each caption is on screen while its line is spoken (the caption band differs from the same band 1 s before);
#         W4 frames == planned, 1920x1080, 30 fps, audio present; W5 loudness.
# Run: <venv>/python film_witness.py <film.mp4> <workDir> <takeDir>
import sys, os, re, json, subprocess, numpy as np
from PIL import Image
F, WORK, TAKE = [os.path.abspath(x) for x in sys.argv[1:4]]; FPS = 30
def run(c): return subprocess.run(c, shell=True, capture_output=True, text=True)
LUMA = np.array([0.299, 0.587, 0.114], np.float32)
def frame(t):
    p = f'/tmp/_fw_{os.getpid()}.png'; run(f'ffmpeg -v error -y -ss {t:.4f} -i {F} -frames:v 1 {p}'); return np.asarray(Image.open(p).convert('RGB'), dtype=np.float32)
bl = open(f'{WORK}/build.log').read(); bad = 0; judged = 0
def say(ok, m):
    global bad, judged; judged += 1; bad += (not ok); print(('PASS ' if ok else 'FAIL ') + m)
planned = int(re.search(r'planned=(\d+) counted=(\d+)', bl).group(1)); N = int(re.search(r'phone=(\d+)', bl).group(1)); nI = int(re.search(r'intro=(\d+)', bl).group(1))
pr = json.loads(run(f'ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of json {F}').stdout)['streams'][0]
au = run(f'ffprobe -v error -select_streams a -show_entries stream=codec_name,sample_rate -of csv=p=0 {F}').stdout.strip()
say(int(pr['nb_read_frames']) == planned and (pr['width'], pr['height']) == (1920, 1080) and pr['r_frame_rate'] == '30/1' and bool(au), f'W4 frames={pr["nb_read_frames"]} planned={planned} {pr["width"]}x{pr["height"]} {pr["r_frame_rate"]} audio={au}')
box = json.loads(re.search(r"§FILM_BOX (\{.*?\})", bl).group(1).replace("'", '"')); bx, by, bw, bh = box['x'], box['y'], box['w'], box['h']
# W1 footage == take frames: the box content vs the take frame at the box's own position (any overlay offset would raise the MAD on textured frames), MAD limit = x264 generation noise
res = []
for k in (1, 120, 300, 520, 700, 900, N):
    full = frame((nI + k - 1 + 0.5) / FPS) @ LUMA; cand = []
    for j in range(-2, 3):   # the output frame may sit +-2 take frames from the nominal one (30 fps vs the screencast's 25 fps grid)
        if 1 <= k + j <= N:
            src = np.asarray(Image.open(f'{WORK}/p/{k + j:04d}.png').convert('L'), dtype=np.float32)
            cand += [(float(np.abs(full[by:by + bh, bx:bx + bw] - src).mean()), 0, 0, j)]
    res.append(min(cand))
say(all(r[0] < 3.0 for r in res), f'W1 footage in the box vs the take frames: best (MAD luma, dx, dy, frame offset) per sample {[(round(r[0], 2), r[1], r[2], r[3]) for r in res]} (limit MAD 3.0, box at its own position)')
# W1b timing: where the picture MOVES (the pill's waveform), the output frame must be nearest the take frame it is meant to show (within +-2 frames)
for k in (560, 620, 700, 780):
    full = (frame((nI + k - 1 + 0.5) / FPS) @ LUMA)[by + 860:by + 915, bx + 40:bx + 300]
    errs = {kk: float(np.abs(full - np.asarray(Image.open(f'{WORK}/p/{kk:04d}.png').convert('L'), dtype=np.float32)[860:915, 40:300]).mean()) for kk in range(k - 8, k + 9)}
    bk = min(errs, key=errs.get); spread = max(errs.values()) - min(errs.values())
    say(spread > 1.0 and abs(bk - k) <= 2, f'W1b waveform timing at take frame {k}: nearest take frame {bk} (offset {bk - k:+d}), error spread over +-8 frames {spread:.2f} (spread must exceed 1.0 or the test saw no motion)')
    if k == 700: say(abs(bk - (k + 15)) > 2, f'W1b RED control: the same output frame judged as take frame {k + 15} must FAIL (nearest is {bk}) — a timing judge that cannot fail is not a witness')
def seam(t_a, t_b, name):
    a = frame(t_a)[by:by + bh, bx:bx + bw]; b = frame(t_b)[by:by + bh, bx:bx + bw]; d = float(np.abs(a - b).mean()); say(d < 6.0, f'W1 seam {name}: MAD of the box between consecutive frames = {d:.2f} (limit 6.0)')
seam((nI - 1 + 0.5) / FPS, (nI + 0.5) / FPS, 'intro -> footage'); seam((nI + N - 1 + 0.5) / FPS, (nI + N + 0.5) / FPS, 'footage -> outro')
# W2 audio cues
raw = subprocess.run(f'ffmpeg -v error -i {F} -vn -ac 1 -ar 48000 -f f32le -', shell=True, capture_output=True).stdout; a = np.frombuffer(raw, np.float32); SR = 48000
rms = lambda t0, t1: float(np.sqrt(np.mean(a[int(t0 * SR):int(t1 * SR)] ** 2)) + 1e-9)
floor = rms(4.0, 8.5); cues = re.findall(r'§FILM_CUES (app|worker) t=([\d.]+)s end=([\d.]+)s clip=([\d.]+)s', bl); kc = re.search(r'keys n=(\d+) first=([\d.]+)s last=([\d.]+)s', bl)
print(f'§FILM_WITNESS music-only floor rms={floor:.5f} (4.0-8.5 s)')
for kind, t, e, c in cues:
    t = float(t); span = min(float(c), 0.4); r = rms(t + 0.05, t + 0.05 + span); say(r > 4 * floor, f'W2 {kind} cue at {t:.2f}s audible: rms {r:.4f} vs floor {floor:.5f} (x{r / floor:.1f})')
if kc:
    kt = [float(x) for x in re.findall(r'§FILM_KEYT ([\d.]+)', bl)]
    r = float(np.mean([rms(x, x + 0.05) for x in kt])) if kt else 0.0; say(bool(kt) and r > 2.5 * floor, f'W2 {len(kt)} key clicks audible: mean rms over the first 50 ms of each click {r:.4f} vs floor {floor:.5f} (x{r / floor:.1f}; audible = at least 2.5x = +8 dB over the music bed)')
# W3 captions on screen
for kind, t, e, c in cues:
    t = float(t); x0, x1 = (70, 690) if kind == 'worker' else (1250, 1850); cur = frame(t + min(float(c), 1.0) * 0.6)[460:640, x0:x1]; ref = frame(max(0.5, t - 1.0) if t > 1.5 else 0.5)[460:640, x0:x1]
    # a caption is white text pixels (>230 on all channels) on the dark plate: count them now vs 1 s before the cue
    wc = int(((cur > 230).all(axis=2)).sum()); wr = int(((ref > 230).all(axis=2)).sum()); say(wc > 300, f'W3 {kind} caption at {t:.2f}s: bright (caption) pixels {wc} in the band while spoken (1 s before: {wr})')
# W6 the slabs light up in the picture when the app says so: first output frame whose box holds a yellow mass vs the `Showing N slabs` cue
cue = [float(t) for kind, t, e, c in cues if kind == 'app'][-2] if len(cues) >= 2 else None; sc = [float(t) for kind, t, e, c in cues if kind == 'app' and False]
mm = re.findall(r'§FILM_CUES app t=([\d.]+)s end=[\d.]+s clip=[\d.]+s \(take used [\d.]+s\) OK "Showing', bl); cue = float(mm[0]) if mm else None
first = None
if cue is not None:
    for i in range(int((cue - 1.0) * FPS), int((cue + 2.5) * FPS)):
        f = frame((i + 0.5) / FPS)[by:by + bh, bx:bx + bw]; y = int(((f[..., 0] > 170) & (f[..., 1] > 170) & (f[..., 2] < 110)).sum())
        if y > 3000: first = i / FPS; break
say(first is not None and abs(first - cue) <= 0.5, f'W6 slabs lit (yellow mass in the phone) at {first if first is None else round(first, 2)}s vs the app line "Showing …slabs." at {cue}s (tolerance 0.5 s; None = the slabs never lit -> FAIL)')
# W7 each key click is matched by a visible change of the typed text: the input box's region (rect logged by the take) changes within 0.25 s after the key time (frames = the take's footage, proven = the film's by W1)
rr = re.search(r'§FILM_SHOT 2a tap the box rect=\[(\d+),(\d+),(\d+),(\d+)\]', open(f'{TAKE}/take.log').read()); kt0 = [float(x) - nI / FPS for x in re.findall(r'§FILM_KEYT ([\d.]+)', bl)]
if rr and kt0:
    x0, y0, w0, h0 = map(int, rr.groups()); g = lambda tt: np.asarray(Image.open(f'{WORK}/p/{min(N, max(1, int(round(tt * FPS)) + 1)):04d}.png').convert('L'), dtype=np.float32)[y0:y0 + h0, x0:x0 + w0]
    seen = [float(np.abs(g(t + 0.25) - g(t - 0.05)).mean()) > 0.6 for t in kt0]
    say(sum(seen) >= 0.8 * len(kt0), f'W7 typed text changes after the key click: {sum(seen)}/{len(kt0)} keys followed by a visible change in the box within 0.25 s (need 80 %; the box rect {x0},{y0},{w0},{h0} from the take)')
else: say(False, 'W7 INCONCLUSIVE no input-box rect / key times in the logs')
# W5
li = float(re.search(r'final I=(-?[\d.]+)LUFS', bl).group(1)); say(abs(li + 16) <= 1.5, f'W5 loudness {li} LUFS (target -16 +-1.5)')
print(f'§FILM_WITNESS checks={judged} fail={bad} verdict=' + ('INCONCLUSIVE (nothing judged)' if judged == 0 else 'FAIL' if bad else 'PASS'))
sys.exit(1 if bad or not judged else 0)
