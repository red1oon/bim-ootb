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
mkp_on = [l['t'] for l in TL if l['text'] == '§FILM_MARK on' and l.get('page') == 'p']; link_tap = max([t for t, _, _, pg in taps if mkp_on and t < mkp_on[0]], default=None)
for t, x, y, pg in taps:
    if t == link_tap:   # the click that opens the ERP tab: the new tab takes the screen and the opener stops painting at once, so no ripple frame exists for it; judged from the take's own facts instead
        tt = re.search(r'§FILM_FACT tap_target (\{"sel":"#find-erp-open".*\})', tl); pu = re.search(r'§FILM_FACT popup_url "([^"]*)"', tl); lk = re.search(r'§FILM_FACT link (\{.*\})', tl)
        tj = json.loads(tt.group(1)) if tt else {}; rc = tj.get('rect') or [0, 0, 0, 0]; hit = rc[0] <= x <= rc[0] + rc[2] and rc[1] <= y <= rc[1] + rc[3]; href = (json.loads(lk.group(1)) if lk else {}).get('href', '')
        say(bool(tt and pu and hit) and pu.group(1).endswith(href.split('..', 1)[-1]), f'W1b tap at take {t:.2f}s on the push link (no ripple frame exists: the new tab takes the screen): the click point ({x},{y}) is inside the link rect {rc}; the tab it opened is {pu and pu.group(1)!r} == the link href {href!r}'); continue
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
    say(d < 1.5, f'WC cut page={page} take {a_:.2f}-{b_:.2f}s ({b_ - a_:.2f}s): MAD between its first and last frame {d:.3f} (frozen < 1.5: nothing visible was cut)')
if cuts:
    zs = [l['t'] for l in TL if '§GROUP_ZOOM' in l['text']]; cs_ = [l['t'] for l in TL if l['text'].startswith('§FILM_CAM pos=') and zs and l['t'] >= zs[0]]
    if zs and cs_:
        t_b = 1.0; t_a = cs_[min(len(cs_) - 1, 24)] + 0.3
        ctl = float(np.abs((take_frame('v', t_b) @ LUMA) - (take_frame('v', t_a) @ LUMA)).mean())
        say(ctl > 3 * max(fro) and ctl > 3.0, f'WC RED control: the take frame at the start vs after the first fly-in (the canvas zooms) MAD {ctl:.2f} must be > 3.0 and 3x the largest cut ({max(fro):.3f}): the judge can see a real change')
else: print('WC no cut of dead time in this take (nothing to judge)')
# W2 audio cues, W3 captions
raw = subprocess.run(f'ffmpeg -v error -i {F} -vn -ac 1 -ar 48000 -f f32le -', shell=True, capture_output=True).stdout; au_ = np.frombuffer(raw, np.float32); SR = 48000
rms = lambda t0, t1: float(np.sqrt(np.mean(au_[int(t0 * SR):int(t1 * SR)] ** 2)) + 1e-9)
cues = re.findall(r'§FILM_CUES (app|worker) t=([\d.]+)s end=([\d.]+)s clip=([\d.]+)s', bl)
busy = [(float(t) - 0.1, float(e) + 0.15) for _, t, e, _ in cues]; tot_s = len(au_) / SR
quiet = [rms(t, t + 0.25) for t in np.arange(PH0 + 0.3, min(tot_s, PH0 + NF / FPS) - 0.3, 0.25) if not any(a <= t + 0.25 and t <= b for a, b in busy)]
floor = float(np.median(quiet)) if quiet else rms(0.3, 1.5)
print(f'§FILM_WITNESS music-only floor rms={floor:.5f} (median over {len(quiet)} quarter-second windows of the footage with no voice cue: the bed as it plays under the footage)')
for kind, t, e, c in cues:
    t = float(t); r = rms(t + 0.05, t + 0.05 + min(float(c), 0.4)); say(r > 4 * floor, f'W2 {kind} cue at {t:.2f}s audible: rms {r:.4f} vs floor {floor:.5f} (x{r / floor:.1f})')
for kind, t, e, c in cues:
    t = float(t); y0, y1 = (862, 990) if kind == 'app' else (1000, 1070); cur = frame_t(t + min(float(c), 1.0) * 0.6)[y0:y1, 140:1780]; wc = int(((cur > 230).all(axis=2)).sum())
    say(wc > (300 if kind == 'app' else 120), f'W3 {kind} caption at {t:.2f}s: bright (caption) pixels {wc} in its row while spoken')
if not cues: say(False, 'W2 INCONCLUSIVE: no cue')
li = float(re.search(r'final I=(-?[\d.]+)LUFS', bl).group(1)); say(abs(li + 16) <= 1.5, f'W5 loudness {li} LUFS (target -16 +-1.5)')
# ── per film ──
if FILM in ('A', 'M'):
    fa = [json.loads(re.search(r'§FILM_FACT audio_only (\{.*\})', l).group(1)) for l in tl.splitlines() if '§FILM_FACT audio_only {' in l]; pre = [json.loads(re.search(r'§FILM_FACT pre_fold (\{.*\})', l).group(1)) for l in tl.splitlines() if '§FILM_FACT pre_fold {' in l]
    qs = [(m.group(1), float(m.group(2))) for m in re.finditer(r'§FILM_CUES worker t=([\d.]+)s .*? "(how many storeys)"$', bl, re.M)] if False else [(m.group(2), float(m.group(1))) for m in re.finditer(r'§FILM_CUES worker t=([\d.]+)s end=[\d.]+s clip=[\d.]+s .*? "(how many (?:storeys|doors))"$', bl, re.M)]; q = [None, str(qs[-1][1])]; tq = float(q[1]) + 0.3; tf = [l['t'] for l in TL if '§FIND_TALK size open→audio' in l['text']]
    if fa and pre and tf:
        dot = fa[0]['dotRect']; s = 1920 / 1280
        def cyan(im): return int(((im[..., 0] < 110) & (im[..., 1] > 170) & (im[..., 2] > 230)).sum())
        def red(im): return int(((im[..., 0] > 200) & (im[..., 1] < 90) & (im[..., 2] < 90)).sum())
        ft_before = film_t(tf[0] - 0.4) or film_t(tf[0] - 0.05); fb = frame_t(ft_before)[0:850, :]; fq = frame_t(tq)[0:850, :]; dr = fq[int(dot[1] * s) - 4:int((dot[1] + dot[3]) * s) + 4, int(dot[0] * s) - 4:int((dot[0] + dot[2]) * s) + 4]
        say(fa[0]['visible'] == {'panel': False, 'pill': False, 'dot': True} and not fa[0]['panel'] and not fa[0]['pill'] and not fa[0]['row'] and not fa[0]['float'] and fa[0]['dot'], f'WA take facts at the fold: visible={fa[0]["visible"]} panel={fa[0]["panel"]} pill={fa[0]["pill"]} row={fa[0]["row"]} float={fa[0]["float"]} dot={fa[0]["dot"]} (only the dot)')
        say(cyan(fb) > 30 and cyan(fq) < 5 and red(dr) > 40, f'WA film: UI-cyan pixels in the footage {cyan(fb)} 0.4 s before the fold -> {cyan(fq)} while the last question is spoken (film {tq:.2f}s); mic-dot red pixels in its rect {red(dr)} (need >30 -> <5, dot >40)')
    else: say(False, 'WA INCONCLUSIVE: no audio_only / pre_fold facts or fold line')
if FILM in ('B', 'M'):
    ln = tl.splitlines(); iy = next((i for i, l in enumerate(ln) if '§NL_VOICE confirm yes' in l), None); ip = [i for i, l in enumerate(ln) if re.search(r'§PROJ_PUSH project=', l)]; ig = next((i for i, l in enumerate(ln) if 'pushes_at_gate' in l), None)
    pb = re.search(r'pushes_before (\d+)', tl); pg_ = re.search(r'pushes_at_gate (\d+)', tl); pa = re.search(r'pushes_after (\d+)', tl)
    say(iy is not None and len(ip) == 1 and ip[0] > iy and pb and pb.group(1) == '0' and pg_ and pg_.group(1) == '0' and pa and pa.group(1) == '1', f'WP the push happens only after the spoken yes: pushes before {pb and pb.group(1)} · at the gate {pg_ and pg_.group(1)} · after {pa and pa.group(1)} (must be 0, 0, 1) · `§NL_VOICE confirm yes` at log line {iy} < `§PROJ_PUSH` at {ip}')
    st = re.search(r'§FILM_FACT erp_state (\{.*\})', tl); dl = re.search(r'§FILM_FACT devicelogin (.*)', tl); ld = re.search(r'§FILM_FACT landed (.*)', tl); pid = re.search(r'§PROJ_PUSH_LINK project=(\d+)', tl)
    S_ = json.loads(st.group(1)) if st else {}; ok = bool(st and dl and ld and pid and S_.get('login') == 'none' and S_.get('role') is not None and (S_.get('state') or {}).get('win') == 130 and str((S_.get('state') or {}).get('key')) == pid.group(1) and isinstance(S_.get('row'), list) and str(S_['row'][0]) == pid.group(1) and re.search(r'user=', dl.group(1)) and re.search(r'landed', ld.group(1)))
    say(ok, f'WE the ERP lands on the order WITHOUT a login: device login line {dl and dl.group(1)[:90]!r} · deep link {ld and ld.group(1)[:90]!r} · login screen display={S_.get("login")} · window {(S_.get("state") or {}).get("win")} record {(S_.get("state") or {}).get("key")} (pushed order {pid and pid.group(1)}) · db row {S_.get("row")}')
    lastp = [p for p in PM if p['page'] == 'p'][-1]; fe = frame_t((NI + lastp['film_frame0'] + lastp['frames'] - 2) / FPS)[0:850, :]; fv = frame_t((NI + PM[0]['film_frame0'] + PM[0]['frames'] - 2) / FPS)[0:850, :]
    say(len(PM) >= 2 and float((fe @ LUMA).std()) > 10 and float(np.abs((fe @ LUMA) - (fv @ LUMA)).mean()) > 15, f'WE film: the last footage is the ERP page (second piece, page {lastp["page"]}): luma std {float((fe @ LUMA).std()):.1f} (>10 = not blank), differs from the viewer\'s last frame by MAD {float(np.abs((fe @ LUMA) - (fv @ LUMA)).mean()):.1f} (>15)')

# ── M: the camera ──
if FILM == 'M':
    import math
    def cj(label, phase):
        m = re.search(r'§FILM_CAMERA label=' + re.escape(label) + r' phase=' + phase + r'(?: still=\w+)? (\{.*\})', tl); return json.loads(m.group(1)) if m else None
    d3 = lambda a, b: math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))
    cats = [m.group(1) for m in re.finditer(r'§FIND_TALK category "([^"]+)" mode=\w+ value=".*?" -> "([^"]*)"', tl)]
    for lab in ('Level 1', 'Level 2'):
        b_, a_ = cj(lab, 'before'), cj(lab, 'after'); sent = re.search(r'§FIND_TALK category "' + lab + r'" .*? -> "([^"]*)"', tl); n_say = int(re.search(r'(\d+) elements', sent.group(1)).group(1)) if sent and re.search(r'(\d+) elements', sent.group(1)) else -1
        fr = re.search(r'§FILM_FRAME label=' + lab + r' set=(\d+) with_box=(\d+) centres_inside=(\d+)/(\d+) corners_inside=(\d+)/8 ndc_x=\S+ ndc_y=\S+ span=([\d.]+)', tl)
        say(bool(b_ and a_) and d3(b_['pos'], a_['pos']) > (5 if lab == 'Level 1' else 1) and d3(b_['tgt'], a_['tgt']) > 0.5, f'WZ1 "{lab}": camera moved after the spoken category: position {[round(v, 1) for v in b_["pos"]] if b_ else None} -> {[round(v, 1) for v in a_["pos"]] if a_ else None} (distance {d3(b_["pos"], a_["pos"]) if b_ and a_ else 0:.1f} > {5 if lab == "Level 1" else 1}: the first category flies in from the overview, the second only reframes), target moved {d3(b_["tgt"], a_["tgt"]) if b_ and a_ else 0:.1f} > 0.5 (the viewer\'s own group-zoom: this script never touches the camera)')
        say(bool(fr) and int(fr.group(1)) == n_say and int(fr.group(5)) >= 6 and int(fr.group(3)) >= 0.95 * int(fr.group(2)) and float(fr.group(6)) > 0.5, f'WZ2 "{lab}": the frame holds the selected set: selected set {fr and fr.group(1)} == the {n_say} elements the app said · centres inside {fr and fr.group(3)}/{fr and fr.group(4)} (>= 95 %) · box corners inside {fr and fr.group(5)}/8 (>= 6: the viewer fill-fit lets the near-bottom corners fall below the frame, measured) · span of the frame {fr and fr.group(6)} (> 0.5: it fills the view, it is not a speck)')
        tsay = [l['t'] for l in TL if l['text'] == '§FILM_WORKER say "' + lab + '" dur=' or l['text'].startswith('§FILM_WORKER say "' + lab + '" ')]; ts_ = tsay[0] if tsay else None
        ms_ = [l['t'] for l in TL if '§FIND_MULTISEL' in l['text'] and ts_ is not None and l['t'] > ts_]; t_sel = ms_[0] if ms_ else None
        series = [l['t'] for l in TL if l['text'].startswith('§FILM_CAM pos=') and t_sel is not None and l['t'] >= t_sel]
        zoomed = [t for t in series if t_sel is not None and t - t_sel < 300]
        moving = []; last = None
        for l in TL:
            if l['text'].startswith('§FILM_CAM pos=') and t_sel is not None and l['t'] >= t_sel:
                p = [float(x) for x in re.search(r'pos=([-\d.,]+)', l['text']).group(1).split(',')]
                if last is not None and d3(p, last) > 0.02: moving.append(l['t'])
                last = p
        t_zoom_end = None; k = 0
        for l in TL:
            if l['text'].startswith('§FILM_CAM pos=') and t_sel is not None and l['t'] >= t_sel: k += 1; t_zoom_end = l['t'] if k <= 40 and (not b_ or True) else t_zoom_end
        gz = [l['t'] for l in TL if '§GROUP_ZOOM' in l['text'] and t_sel is not None and l['t'] >= t_sel]; nxt = [l['t'] for l in TL if l['text'].startswith('§FILM_WORKER say ') and gz and l['t'] > gz[0]]; t_lim = nxt[0] if nxt else 1e9
        samp = []
        for l in TL:
            if l['text'].startswith('§FILM_CAM pos=') and gz and gz[0] - 0.05 <= l['t'] <= t_lim:
                samp.append((l['t'], [float(x) for x in re.search(r'pos=([-\d.,]+)', l['text']).group(1).split(',')]))
        steps = [d3(samp[i][1], samp[i + 1][1]) for i in range(len(samp) - 1)]
        say(bool(gz) and len(samp) >= 8 and all(s > 0 for s in steps), f'WZ3 "{lab}": the viewer\'s own §GROUP_ZOOM at take {gz[0] if gz else None} is followed by a fly-in of {len(samp)} distinct camera samples (>= 8 = a flight, not a jump), total path {sum(steps):.1f} units, each sample a new position')
        if gz and samp:
            t_end = samp[-1][0]; ft0, ft1 = film_t(ts_ + 0.15), film_t(t_end + 0.05)
            if ft0 is None or ft1 is None: say(False, f'WZ4 "{lab}": the before / after moments are not in the footage (film times {ft0}, {ft1})')
            else:
                m_ = float(np.abs((frame_t(ft0)[0:850, :] @ LUMA) - (frame_t(ft1)[0:850, :] @ LUMA)).mean()); ctl = float(np.abs((frame_t(ft0)[0:850, :] @ LUMA) - (frame_t(ft0 + 0.05)[0:850, :] @ LUMA)).mean())
                nfr = len({round(float(np.abs((frame_t(f)[0:850, :] @ LUMA)).mean()), 3) for f in np.linspace(ft0, ft1, 40)})
                say(m_ > 2.0 and m_ > 5 * ctl + 0.5 and nfr >= 8, f'WZ4 "{lab}": THE FILM shows the zoom: canvas MAD between the frame at the spoken word (film {ft0:.2f}s) and after the fly-in (film {ft1:.2f}s) = {m_:.2f} (> 2.0, and 5x a still pair {ctl:.2f}); {nfr} distinct picture levels between them (>= 8: a visible flight)')
    db_, da_ = cj('doors', 'before'), cj('doors', 'after')
    say(bool(db_ and da_) and d3(db_['pos'], da_['pos']) < 0.05 and d3(db_['tgt'], da_['tgt']) < 0.05, f'WZ5 FINDING asserted as a number: "how many doors" (and every list question: show / count) does NOT move the camera: position moved {d3(db_["pos"], da_["pos"]) if db_ and da_ else None:.3f} (< 0.05); no film beat claims a zoom for it')
    sb_, sa_ = cj('show-doors', 'before'), cj('show-doors', 'after')
    say(bool(sb_ and sa_) and d3(sb_['pos'], sa_['pos']) < 0.05, f'WZ5b FINDING asserted as a number: "show doors" moves the camera {d3(sb_["pos"], sa_["pos"]) if sb_ and sa_ else None:.3f} (< 0.05) and selects nothing (§FILTER_GUIDS ALL); no film beat claims a zoom for it')
    say(len(re.findall(r'§GROUP_ZOOM', tl)) == 2, f'WZ6 exactly 2 group-zooms in the take, one per spoken category: {len(re.findall(r"§GROUP_ZOOM", tl))}')
print(f'§FILM_WITNESS film={FILM} checks={judged} fail={bad} verdict=' + ('INCONCLUSIVE (nothing judged)' if judged == 0 else 'FAIL' if bad else 'PASS')); sys.exit(1 if bad or not judged else 0)
