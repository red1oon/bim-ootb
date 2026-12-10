# ⚠ DO NOT REMOVE — Scope: the FILM WITNESS of "Scan. Tap. Pass." (prompts/FILM_NL_TALKBOX.md PART 10). It reads the FINISHED film + the take + the build's records and re-derives every claim; READ ITS OUTPUT — the exit code is not evidence.
#   W4 frames == planned (cards + intro + transition + beats + invitation + closing) at 1920x1080 / 30 fps with audio
#   D1 every beat <= 6.0 s of picture (counted from the build's per-frame record, re-counted from the film's own beats.json) · D2 ONE sentence per beat · D3 every "In depth:" names a film that exists in ~/Videos
#   F  every app sentence of a beat IS a sentence the app said on THAT page in the take (re-parsed here from take_lines.json); every narrator sentence == the storyboard's
#   G  the glasses pane at every footage frame == the LAST `§FILM_GLASSES push` of that beat's page at take time t-LAG (re-derived here from the take), and at 12 sampled frames the film's pane PIXELS == specs_render of that cue
#      (MAD < 6); RED control: the pane of another cue must differ (MAD > 3x). INCONCLUSIVE if the take holds no push on a page that has beats
#   H2 the header (pixels of the film) holds A / B for 2.0 s +- 1 frame and morphs 1.0 s +- 1 frame, order A-B repeating
#   S1 each beat whose read is simulated shows its "simulated" line: the app's own #sim-reader-line text logged in the take at the read (NFC / RFID), the film's tag on the QR beats (build record)
#   W9 OFFLINE: the take's own count (blocked 0, nonlocal_responses 0, requests > 0) + the planted-request control (offline_control.js) + the rule on a planted violation
#   P1 / P2 the presenter picture and audio ARE the owner's clips (PART 9's checks) · ASR the film's audio says each cue's sentence (faster-whisper medium.en, local)
# Run: <venv>/python film_witness_scan.py <film.mp4> <workDir> <takeDir> <offline_control.log>
import sys, os, re, json, subprocess, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import film_cfg, specs_render as SR
F, WORK, TAKE, OCTL = [os.path.abspath(x) for x in sys.argv[1:5]]; FPS = 30
def run(c): return subprocess.run(c, shell=True, capture_output=True, text=True)
def frame_n(n):
    p = f'/tmp/_fws_{os.getpid()}.png'; run(f'ffmpeg -v error -y -i {F} -vf "select=eq(n\\,{n})" -vsync 0 -frames:v 1 {p}'); return np.asarray(Image.open(p).convert('RGB'), dtype=np.float32)
bl = open(f'{WORK}/build.log').read(); tl = open(f'{TAKE}/take.log').read(); TL = json.load(open(f'{TAKE}/take_lines.json')); LY = json.load(open(f'{WORK}/layout.json')); FR = json.load(open(f'{WORK}/frames.json')); BE = json.load(open(f'{WORK}/beats.json'))
bad = 0; judged = 0
def say(ok, m):
    global bad, judged; judged += 1; bad += (not ok); print(('PASS ' if ok else 'FAIL ') + m, flush=True)
OP, NI, TR, N, INV, CL = LY['OP_N'], LY['INTRO_N'], LY['TR_N'], LY['N'], LY['INV_N'], LY['CL_N']; F0 = OP + NI + TR
pr = json.loads(run(f'ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of json {F}').stdout)['streams'][0]; au = run(f'ffprobe -v error -select_streams a -show_entries stream=codec_name -of csv=p=0 {F}').stdout.strip()
say(int(pr['nb_read_frames']) == OP + NI + TR + N + INV + CL and (pr['width'], pr['height']) == (1920, 1080) and pr['r_frame_rate'] == '30/1' and bool(au), f'W4 film frames={pr["nb_read_frames"]} == cover {OP} + intro {NI} + transition {TR} + beats {N} + invitation {INV} + closing {CL} · {pr["width"]}x{pr["height"]} {pr["r_frame_rate"]} audio={au}')
# ── D1 / D2 / D3 ──
cnt = {}
for f in FR: cnt[f['beat']] = cnt.get(f['beat'], 0) + 1
def sentences(t): return [s for s in re.split(r'(?<=[.?!])\s+(?=[A-Z0-9])', t.strip()) if s]
say(len(cnt) == len(BE) == 11 and all(c <= 6.0 * FPS for c in cnt.values()), 'D1 beats ' + ' '.join(f'{k}:{v / FPS:.2f}s' for k, v in sorted(cnt.items())) + f' · longest {max(cnt.values()) / FPS:.2f}s (limit 6.0) · between the presenter clips {(NI + TR + N + INV) / FPS:.1f}s')
say(all(len(sentences(b['text'])) == 1 for b in BE), 'D2 one sentence per beat: ' + ' | '.join(f'{b["n"]}:{len(sentences(b["text"]))}' for b in BE))
dps = [(b['n'], b['depth'], b['vid']) for b in BE if b.get('depth')]
say(bool(dps) and all(os.path.exists(os.path.expanduser('~/Videos/' + v)) for n, d, v in dps), 'D3 "In depth:" captions ' + ', '.join(f'beat {n} "{d}" -> ~/Videos/{v} exists={os.path.exists(os.path.expanduser("~/Videos/" + v))}' for n, d, v in dps))
# ── F the words ──
NARR = {1: 'On site, every door carries a tag the model already knows.', 9: 'Every document is offered by its number, and the glasses show only that number.', 10: 'Stopping to work shows only that trade here, and walking on gives the view back.', 11: 'Every label is read as an id the model knows, and nothing leaves the phone.'}
said = {'h': [], 'g': []}
for l in TL:
    m = re.match(r'§FILM_TTS start (".*") dur=', l['text'])
    if m and l.get('page') in said: said[l['page']].append(json.loads(m.group(1)))
fx = []
for b in BE:
    if b['kind'] == 'app': ok = any(b['text'] in sentences(s) for s in said[b['page']]); fx.append((b['n'], ok, b['text']))
    else: fx.append((b['n'], NARR.get(b['n']) == b['text'], b['text']))
say(all(ok for n, ok, t in fx), 'F every beat sentence is the app\'s own (a sentence of a line the app said on that page in the take) or the storyboard narrator line: ' + ' | '.join(f'{n}:{"ok" if ok else "NOT FOUND"}' for n, ok, t in fx))
# ── G the glasses pane ──
PUSH = {'h': [], 'g': []}
for l in TL:
    m = re.match(r'§FILM_GLASSES push (\{.*\})$', l['text'])
    if m and l.get('page') in PUSH: PUSH[l['page']].append((l['t'], json.loads(m.group(1))))
for pg in PUSH: PUSH[pg].sort(key=lambda x: x[0])
def cue_at(pg, t):
    c = None
    for tt, cc in PUSH[pg]:
        if tt <= t: c = cc
        else: break
    return c
LAG = LY['LAG']; mism = [f['frame'] for f in FR if json.dumps(cue_at(f['page'], f['take_t'] - LAG), sort_keys=True) != json.dumps(f['cue'], sort_keys=True)]
pages = sorted(set(b['page'] for b in BE)); empty = [pg for pg in pages if not PUSH[pg]]
if empty: say(False, f'G INCONCLUSIVE: no glasses push in the take on page(s) {empty} (the pane would be idle there: nothing judged)')
else:
    say(not mism, f'G the pane\'s cue at every footage frame == the last push of its page at t-{LAG:.2f}s (re-derived from the take): {len(FR) - len(mism)}/{len(FR)} frames agree' + (f', first mismatch frame {mism[0]}' if mism else '') + ' · pushes h=' + str(len(PUSH['h'])) + ' g=' + str(len(PUSH['g'])) + ' kinds ' + str(sorted(set(SR.kind_of(c) for pg in PUSH for t, c in PUSH[pg]))))
    x0, y0, x1, y1 = SR.PANE; M = np.asarray(SR.lens_mask(), dtype=np.float32) > 250; picks = [FR[int(i)] for i in np.linspace(0, len(FR) - 1, 12)]; good = []; ctl = []
    kinds = {}; [kinds.setdefault(SR.key_of(f['cue']), f['cue']) for f in FR]
    for f in picks:
        fr = frame_n(F0 + f['frame'])[y0:y1, x0:x1]; want = np.asarray(SR.render_pane(f['cue']), dtype=np.float32); good.append(float(np.abs(fr - want)[M].mean()))
        other = next((c for k, c in kinds.items() if k != SR.key_of(f['cue'])), None)
        if other is not None or f['cue'] is not None: ctl.append(float(np.abs(fr - np.asarray(SR.render_pane(other), dtype=np.float32))[M].mean()))
    say(max(good) < 6.0 and (not ctl or np.mean(ctl) > 3 * np.mean(good)), f'G pixels: at 12 sampled footage frames the film\'s pane == specs_render(the cue of that frame): MAD max {max(good):.2f} (limit 6.0, captions overlap the pane edge) · RED control (another cue\'s pane) mean MAD {np.mean(ctl) if ctl else float("nan"):.2f}')
# ── H2 the header (film pixels) ──
A_ = np.asarray(Image.open(f'{WORK}/hdr_A.png').convert('RGB'), dtype=np.float32); B_ = np.asarray(Image.open(f'{WORK}/hdr_B.png').convert('RGB'), dtype=np.float32)
raw = subprocess.run(f'ffmpeg -v error -ss {F0 / FPS:.4f} -i {F} -frames:v {N} -vf "crop=1920:80:0:0" -f rawvideo -pix_fmt rgb24 -', shell=True, capture_output=True).stdout
H = np.frombuffer(raw, np.uint8).reshape(-1, 80, 1920, 3).astype(np.float32); st = []
MK = np.abs(B_ - A_).max(axis=2) > 60; Am, Bm = A_[MK], B_[MK]; D_ = (Bm - Am).ravel(); DD = float(np.dot(D_, D_))   # only the pixels where the two lines differ: elsewhere video noise swamps the blend
for h in H:   # the blend factor of the frame (0 = A, 1 = B)
    hm = h[MK]; al = float(np.dot((hm - Am).ravel(), D_) / DD); res = float(np.abs(hm - (Am + al * (Bm - Am))).mean()); st.append(('A' if al < 0.05 else 'B' if al > 0.95 else 'M', res))
runs = []
for s_, r_ in st:
    if runs and runs[-1][0] == s_: runs[-1][1] += 1
    else: runs.append([s_, 1])
inner = runs[1:-1]; seq = ''.join(r[0] for r in runs); holds = [r[1] for r in inner if r[0] in 'AB']; morphs = [r[1] for r in inner if r[0] == 'M']; ab = ''.join(r[0] for r in runs if r[0] in 'AB')
# expected exactly (build: A 2.0 s, linear morph 1.0 s, B 2.0 s, linear morph back): a hold = its 60 frames + the morphs' frames within 0.05 of it (1 before, 2 after) = 63; a morph = the 27 frames strictly between
say(len(H) == N and bool(holds) and all(abs(x - 63) <= 1 for x in holds) and all(abs(x - 27) <= 1 for x in morphs) and ab.startswith('A') and 'AA' not in ab and 'BB' not in ab,
    f'H2 header over {len(H)} footage frames (blend factor from the film\'s pixels where the lines differ, {int(MK.sum())} px): holds {sorted(set(holds))} frames (2.0 s = 60 + 3 near-end morph frames), morphs {sorted(set(morphs))} (1.0 s = 30 - those 3), order {ab[:14]}… · mean residual {np.mean([r for _, r in st]):.2f}')
# ── S1 simulated lines ──
s1 = []
for b in BE:
    if b['n'] in (2, 3):
        k = 'NFC tap · simulated' if b['n'] == 2 else 'RFID gate reader · simulated'; got = re.findall(r'§FILM_FACT b%d_simline (".*")' % b['n'], tl); s1.append((b['n'], bool(got) and json.loads(got[-1]) == k, got[-1] if got else None))
    elif b.get('sim'): s1.append((b['n'], any(f['beat'] == b['n'] for f in FR) and 'simulated' in b['sim'], b['sim']))
say(len(s1) >= 4 and all(ok for n, ok, t in s1), 'S1 simulated reads say so: ' + ' | '.join(f'{n}:{t}' for n, ok, t in s1))
# ── W9 OFFLINE ──
mo = re.findall(r'§FILM_OFFLINE requests=(\d+) blocked=(\d+) local=(\d+) failed=(\d+) nonlocal_responses=(\d+)', tl)
def offline_ok(blocked, nonlocal_resp): return blocked == 0 and nonlocal_resp == 0
if mo: rq, bk, lc, fl, nr = map(int, mo[-1]); say(rq > 0 and offline_ok(bk, nr) and fl == 0, f'W9 OFFLINE count of the whole take (both phones): requests {rq} (> 0), blocked {bk} (must be 0), nonlocal_responses {nr} (must be 0), local {lc}, failed {fl}')
else: say(False, 'W9 INCONCLUSIVE: no §FILM_OFFLINE line')
say(not offline_ok(1, 0) and not offline_ok(0, 1) and offline_ok(0, 0), 'W9 RED control (the rule on a planted violation): blocked=1 or nonlocal_responses=1 -> FAIL, 0/0 -> PASS')
ct = open(OCTL).read() if os.path.exists(OCTL) else ''; cm = re.search(r'§FILM_OFFLINE_CONTROL requests=(\d+) blocked=(\d+) local=(\d+) failed=\d+ nonlocal_responses=(\d+)', ct)
say(bool(cm) and int(cm.group(2)) == 1 and int(cm.group(4)) == 0 and 'verdict=PASS' in ct, f'W9 planted-request control: {cm.group(0) if cm else "NO LOG"}')
# ── P1 / P2 the presenter ──
x0_, y0_ = film_cfg.PRES_X, film_cfg.PRES_Y; PW_, PH_ = film_cfg.PRES_W, film_cfg.PRES_H
for key, start in (('open', 0), ('close', OP + NI + TR + N + INV)):
    n_ = LY['pres_n'][key]; good, ctl_ = [], []; okey = 'close' if key == 'open' else 'open'
    for j in np.linspace(5, n_ - 6, 6).astype(int):
        fr = frame_n(start + film_cfg.PRES_HOLD + int(j))[y0_ + 30:y0_ + PH_ - 30, x0_ + 30:x0_ + PW_ - 30]
        srcf = lambda q, kk=key: np.asarray(Image.open(f'{WORK}/pres_{kk}/{max(0, q) + 1:04d}.png').convert('RGB'), dtype=np.float32)[30:PH_ - 30, 30:PW_ - 30]
        good.append(min(float(np.abs(fr - srcf(int(j) + d_)).mean()) for d_ in (-1, 0, 1))); ctl_.append(float(np.abs(fr - srcf(int(j) % LY['pres_n'][okey], okey)).mean()))
    say(max(good) < 4.0 and float(np.mean(ctl_)) > 2 * float(np.mean(good)), f'P1 {key}: the small frame shows the clip: 6 samples MAD max {max(good):.2f} (limit 4.0) · RED control (the other clip) mean {np.mean(ctl_):.2f}')
def mono(path): return np.frombuffer(subprocess.run(f'ffmpeg -v error -i {path} -vn -ac 1 -ar 8000 -f f32le -', shell=True, capture_output=True).stdout, np.float32)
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
    c1_, c0_ = ncc(a, LY['PRES_T'][key]), ncc(other, LY['PRES_T'][key]); say(c1_ > 0.85 and c0_ < 0.4, f'P2 {key}: the film audio at {LY["PRES_T"][key]:.2f}s is the clip\'s own voice: correlation {c1_:.3f} (> 0.85) · RED control {c0_:.3f}')
# ── ASR ──
from faster_whisper import WhisperModel
SR16 = 16000; a16 = np.frombuffer(subprocess.run(f'ffmpeg -v error -i {F} -vn -ac 1 -ar {SR16} -f f32le -', shell=True, capture_output=True).stdout, np.float32); wm = WhisperModel('medium.en', device='cpu', compute_type='int8')
def norm(t):
    t = t.lower().replace('&', ' and ').replace('-', ' ').replace('_', ' ').replace('#', ' '); t = re.sub(r'(?<=\d)[,.](?=\d{3}\b)', '', t); t = re.sub(r'[^a-z0-9 ]', ' ', t)
    NW = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']; t = re.sub(r'\b(' + '|'.join(NW) + r')\b', lambda x: str(NW.index(x.group(1)) + 1), t); t = t.replace('metres', 'meters').replace('storeys', 'stories'); return ' '.join(t.split())
ok_n = mis = 0
for t, kind, txt, d, n in LY['cues']:
    seg = a16[int(max(0, t - 0.15) * SR16):int((t + d + 0.15) * SR16)]; got = ' '.join(s.text for s in wm.transcribe(seg, language='en', beam_size=5, without_timestamps=True)[0]); g, w = norm(got), norm(txt)
    gw, ww = set(g.split()), w.split(); share = sum(1 for x in ww if x in gw) / max(1, len(ww)); hit = share >= 0.8; ok_n += hit; mis += (not hit)
    print(f'§FILM_ASR beat {n} {kind} t={t:.2f}s want={txt!r} heard={got.strip()!r} words_heard={share:.2f} {"OK" if hit else "MISMATCH"}', flush=True)
say(ok_n + mis > 0 and mis == 0, f'ASR {ok_n + mis} voiced sentences, {mis} mismatched (each needs >= 80 % of its words heard)')
print(f'§FILM_WITNESS judged={judged} fail={bad} verdict=' + ('INCONCLUSIVE' if judged == 0 else 'FAIL' if bad else 'PASS'))
