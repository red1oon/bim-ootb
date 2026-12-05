# ⚠ DO NOT REMOVE — Scope: numeric witness of the finished film "Talk to the ERP" (no screenshots, no listening). READ ITS OUTPUT; INCONCLUSIVE when a population was empty.
# ISSUES: W1 the footage on the canvas IS the take (frame MAD) and its waveform / typing / window-opening moments sit where the take's log says; W2 each voice / key cue is audible at its cue time (RMS vs the music-only floor);
#         W3 each caption is on screen while its line is spoken; W4 frames == planned, 1920x1080, 30 fps, audio present; W5 loudness; W6 the window opens in the picture when the ERP says it opens;
#         W8 "reset" is said ONCE, the ERP's reset line is in the take, the film never closes itself; v4 adds W7b list keys, W9 list rows, W10 glow row, W11 chip click, W12 reset clears the panel, W13 typed document silent.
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
ev = [(l['t'], l['text']) for l in tj if re.search(r'§ERP_TALK act (win|new|proc) |§HELP_DOC open window=', l['text'])]
for t, txt in ev:
    ref = (frame(max(0.0, t + PH0 - 0.4)) @ LUMA)[100:800, 540:1540]; first = None
    for i in range(int((t + PH0 - 0.3) * FPS), int((t + PH0 + 2.5) * FPS)):
        if float(np.abs((frame((i + 0.5) / FPS) @ LUMA)[100:800, 540:1540] - ref).mean()) > 4.0: first = i / FPS - PH0; break
    say(first is not None and -0.1 <= first - t <= 1.0, f'W6 the middle of the screen changes at {first if first is None else round(first, 2)}s vs "{txt.strip()}" at {t:.2f}s (limit +1.0 s; None = nothing opened -> FAIL)')
if not ev: say(False, 'W6 INCONCLUSIVE: no §ERP_TALK act / §HELP_DOC open line in the take')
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
rr = re.search(r'§FILM_SHOT 2a tap the How To box rect=\[(\d+),(\d+),(\d+),(\d+)\]', tl)
if rr and kt:
    x0, y0, w0, h0 = [int(v) for v in rr.groups()]; g = lambda tt: src(min(N, max(1, int(round(tt * FPS)) + 1)))[y0:y0 + h0, x0:x0 + w0]
    seen = [float(np.abs(g(t - PH0 + 0.25) - g(t - PH0 - 0.05)).mean()) > 0.3 for t in kt]; say(sum(seen) >= 0.8 * len(kt), f'W7 typed text changes after the key click: {sum(seen)}/{len(kt)} keys followed by a visible change in the box within 0.25 s (need 80 %; box {x0},{y0},{w0},{h0})')
else: say(False, 'W7 INCONCLUSIVE no input-box rect / key times in the logs')
# W8 "reset" said once and the ERP's own reset line is in the take; the film never closes itself (no shutdown word, no `close go`)
n_rs = len(re.findall(r'§FILM_WORKER say "reset"', tl)); went = '§ERP_TALK close go' in tl; n_sd = len(re.findall(r'§FILM_WORKER say "shutdown"', tl)); rs = '§ERP_TALK reset' in tl
say(n_rs == 1 and rs and not went and n_sd == 0, f'W8 "reset" said {n_rs}x · `§ERP_TALK reset` {rs} · "shutdown" said {n_sd}x · `§ERP_TALK close go` {went} (must be 1, True, 0, False)')

# ── v4 beats ──
panel = re.search(r'§FILM_SHOT 2b list rect=\[(\d+),(\d+),(\d+),(\d+)\]', tl); px0, py0, pw, ph = [int(v) for v in panel.groups()] if panel else (0, 0, 0, 0)
def fsrc(t_take):   # the take frame nearest to take time t (footage = frame k at (k-1)/30 s)
    return src(min(N, max(1, int(round(t_take * FPS)) + 1)))
def prng(t): return fsrc(t)[py0:py0 + ph, px0:px0 + pw]
# W9 the narrowing list is on screen when the page says it has rows: every `§ERP_TALK list q=.. n=K` (K>0) that opens a burst or CHANGES the row count is followed by a visible change of the panel; a quiet pair of frames is the control (a judge that always differs is no judge)
lst = [(l['t'], int(re.search(r' n=(\d+)', l['text']).group(1))) for l in tj if re.match(r'§ERP_TALK list q="[^#]', l['text']) and 'pick' not in l['text']]
prev_t, prev_n, judged_l = -9, None, 0
for t, n in lst:
    if n > 0 and (t - prev_t > 1.0 or n != prev_n):
        d = float(np.abs(prng(t + 0.35) - prng(t - 0.25)).mean()); judged_l += 1
        say(d > 0.3, f'W9 `§ERP_TALK list` n={n} at {t:.2f}s: the panel region changes by MAD {d:.2f} between 0.25 s before and 0.35 s after (list rows on screen; need > 0.3)')
    prev_t, prev_n = t, n
quiet = float(np.abs(prng(0.4) - prng(0.7)).mean()); say(quiet < 0.3, f'W9 control: two frames of the quiet start differ by MAD {quiet:.2f} (< 0.3, else the judge always fires)')
if not judged_l: say(False, 'W9 INCONCLUSIVE: no `§ERP_TALK list` line with rows in the take')
# W10 the glowing menu row: every §FILM_GLOWROW (the row's rect, logged when the class landed) shows the glow ring colour (#1a73e8) after the line and not before it
def blue(img): return int(((img[..., 2] > 200) & (img[..., 0] < 80) & (img[..., 1] > 90) & (img[..., 1] < 170)).sum())
def frgb(t_take): return np.asarray(Image.open(f'{WORK}/p/{min(N, max(1, int(round(t_take * FPS)) + 1)):04d}.png').convert('RGB'), dtype=np.int32)
gl = [(l['t'], json.loads(re.search(r'rect=(\[.*\])', l['text']).group(1)), re.search(r'menu=(\d+)', l['text']).group(1)) for l in tj if '§FILM_GLOWROW' in l['text']]
for t, (gx, gy, gw, gh), mid in gl:
    after = blue(frgb(t + 0.4)[gy:gy + gh, gx:gx + gw]); before = blue(frgb(t - 0.4)[gy:gy + gh, gx:gx + gw]); say(after > 30 and before < 5, f'W10 glow row menu={mid} rect={[gx, gy, gw, gh]} at {t:.2f}s: ring-colour pixels {before} before -> {after} after (need <5 -> >30)')
if not gl: say(False, 'W10 INCONCLUSIVE: no §FILM_GLOWROW line in the take')
# W11 the chip tap: the ripple (the overlay's #ff4d6d ring) is on the chip when the page logs `§ERP_TALK chip`, and that line is followed by act + (§HELP_NEW opened | §HELP_LINK) within 1 s
def rip(img): return int(((img[..., 0] > 215) & (img[..., 1] < 140) & (img[..., 2] > 70) & (img[..., 2] < 175)).sum())
cr = re.search(r'§FILM_FACT chip_rect (\[.*\])', tl); chips_ = [(l['t'], l['text']) for l in tj if '§ERP_TALK chip ' in l['text']]
if cr and chips_:
    cx, cy, cw, ch_ = json.loads(cr.group(1)); t, txt = chips_[0]; box = lambda tt: frgb(tt)[cy - 40:cy + ch_ + 40, cx - 40:cx + cw + 40]
    a_ = max(rip(box(t + k / 30.0)) for k in range(-6, 25)); b_ = max(rip(box(t - 0.8 + k / 30.0)) for k in range(0, 18))   # the page can be busy opening the window: the ripple is painted with the window, so the sample is the max over 0.2 s before .. 0.8 s after the chip line vs the 0.6 s before that
    say(a_ > 25 and b_ < 5, f'W11 click ripple on the chip {txt.split(" ", 2)[-1]} (chip line at {t:.2f}s): ripple-colour pixels max {b_} in the 0.6 s before -> max {a_} within -0.2..+0.8 s (need <5 -> >25)')
    follow = [l['text'] for l in tj if t <= l['t'] <= t + 1.0 and re.search(r'§ERP_TALK act |§HELP_NEW opened|§HELP_LINK', l['text'])]
    say(any('§ERP_TALK act' in x for x in follow) and any(('§HELP_NEW opened' in x or '§HELP_LINK' in x) for x in follow), f'W11 the chip line is followed within 1 s by {[x[:40] for x in follow]} (need an act line and a §HELP_NEW opened / §HELP_LINK)')
else: say(False, 'W11 INCONCLUSIVE: no chip rect / chip line in the take')
# W7b the list keys: each ↓ changes the panel (the selected row), Enter on a picked row fills the card (the panel changes), Enter on the typed document number opens it (the middle changes: W6)
nv = re.findall(r'§FILM_NAVT ([\d.]+) (\w+)', bl); seen = []
for tstr, k in nv:
    t = float(tstr) - PH0; d = float(np.abs(prng(t + 0.3) - prng(t - 0.05)).mean()); seen.append((k, d > 0.3))
say(bool(nv) and all(x[1] for x in seen), f'W7b {len(nv)} list keys ({", ".join(k for k, _ in seen)}) each followed by a visible change in the panel within 0.3 s: {sum(x[1] for x in seen)}/{len(nv)}')
# W12 "Starting over.": after the reset the panel is cleared (card gone, box empty): the region differs from just before the worker's word and the take's own fact says empty
ts_rs = [l['t'] for l in tj if '§ERP_TALK reset' in l['text']]; fa = re.search(r'§FILM_FACT after_reset (\{.*\})', tl)
if ts_rs and fa:
    t = ts_rs[0]; d = float(np.abs(prng(t + 0.9) - prng(t - 0.3)).mean()); fj = json.loads(fa.group(1)); say(d > 0.5 and fj['card'] == '' and fj['box'] == '', f'W12 reset at {t:.2f}s: the panel region changes by MAD {d:.2f}; after_reset fact {fj} (need > 0.5, card and box empty)')
else: say(False, 'W12 INCONCLUSIVE: no reset line / fact')
# W13 a typed document number with no session stays silent: `typed spoken=no reason=no-session`, and the ERP's voice says nothing between that Enter and the next tap on Talk; the typed `#` list never offers rows (n=0)
ds = [l for l in tj if '§ERP_TALK typed spoken=no reason=no-session' in l['text']]; hd = [l for l in tj if '§HELP_DOC open window=' in l['text']]
if ds and hd:
    t0_, t1_ = hd[0]['t'] - 0.1, [l['t'] for l in tj if '§ERP_TALK pill tap -> start' in l['text'] and l['t'] > hd[0]['t']][0]
    spoke = [l for l in tj if t0_ <= l['t'] <= t1_ and '§FILM_TTS start' in l['text']]; say(not spoke and len(hd) == 1, f'W13 document opened {len(hd)}x (must be 1) and the ERP said {len(spoke)} lines between the Enter and the next Talk tap (must be 0)')
else: say(False, 'W13 INCONCLUSIVE: no silent typed document in the take')
li = float(re.search(r'final I=(-?[\d.]+)LUFS', bl).group(1)); say(abs(li + 16) <= 1.5, f'W5 loudness {li} LUFS (target -16 +-1.5)')
print(f'§FILM_WITNESS checks={judged} fail={bad} verdict=' + ('INCONCLUSIVE (nothing judged)' if judged == 0 else 'FAIL' if bad else 'PASS')); sys.exit(1 if bad or not judged else 0)
