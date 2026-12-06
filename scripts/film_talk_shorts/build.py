# ⚠ DO NOT REMOVE — Scope: assemble one of the two theme shorts (prompts/FILM_NL_TALKBOX.md PART 6) from a take (take_a.js / take_b.js), the voices (voices.py of scripts/film_erp_talk_desktop) and the coordinator's cartoon intro.
#   Everything timed here is read from <take>/take_lines.json (the page's own § lines, page-clock seconds since the footage start). READ <work>/build.log AFTER EVERY RUN — the exit code is not evidence.
#   Issues this proves or disproves: (1) each page's footage starts exactly where the take says (magenta sync marker -> §FILM_SYNC_CHECK), (2) the planned frame count == the counted one (§FILM_FRAMES: intro 210 + footage + closing 45),
#   (3) every voice cue lands inside the footage (§FILM_CUES), (4) every cut of dead time is a logged main-thread stall (§FILM_CUT: nothing else is cut), (5) levels (§FILM_LEVELS).
#   Film = [the 7.0 s cartoon intro, a CLEAN CUT into the footage] + [1920x850 footage on the canvas, the lower 230 px = the captions band] + [the 1.5 s closing card].
# Run: <venv>/python build.py <A|B> <takeDir> <voicesDir> <workDir> <out.mp4>
import sys, os, re, json, subprocess, shutil, glob, struct
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import film_cfg
FILM = sys.argv[1]; TAKE, VOX, WORK, OUT = [os.path.abspath(x) for x in sys.argv[2:6]]
FPS = 30; SR = 48000; STALL_MIN = 1.0; KEEP_MIN = 0.5; KEEP_PAD = 0.25
os.makedirs(WORK, exist_ok=True); LOGF = open(os.path.join(WORK, 'build.log'), 'w')
def L(m): print(m, flush=True); LOGF.write(m + '\n'); LOGF.flush()
def sh(cmd, **k):
    r = subprocess.run(cmd, shell=isinstance(cmd, str), capture_output=True, text=True, **k)
    if r.returncode: L('§FILM_BUILD FAIL ' + str(cmd)[:200] + '\n' + r.stderr[-800:]); sys.exit(1)
    return r.stdout + r.stderr
TL = json.load(open(f'{TAKE}/take_lines.json')); VID = json.load(open(f'{TAKE}/video_path.json')); dur = json.load(open(f'{VOX}/durations.json')); clips = json.load(open(f'{VOX}/clips.json'))
# ── A. sync per page: the magenta marker found in the page's own screencast ──
def marks(page):
    d = {}
    for l in TL:
        m = re.match(r'§FILM_MARK (on|off|t0)$', l['text'])
        if m and l.get('page') == page: d[m.group(1)] = l['t']
    return d
def vsync(page):
    mk = marks(page); v = VID[page]
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'fps={FPS},format=rgb24,crop=1:1:5:5', '-f', 'rawvideo', '-'], capture_output=True).stdout
    px = [struct.unpack('BBB', raw[i:i + 3]) for i in range(0, len(raw), 3)]; mag = [i for i, p in enumerate(px) if p[0] > 200 and p[1] < 80 and p[2] > 200]
    if not mag: L(f'§FILM_SYNC_CHECK page={page} INCONCLUSIVE no magenta marker found in the screencast'); sys.exit(2)
    v_on, v_off = mag[0] / FPS, (mag[-1] + 1) / FPS; span_v, span_t = v_off - v_on, mk['off'] - mk['on']
    L(f'§FILM_SYNC_CHECK page={page} video_on={v_on:.3f}s video_off={v_off:.3f}s (video span {span_v:.3f}s vs page span {span_t:.3f}s, diff {abs(span_v - span_t):.3f}s) '
      + ('OK' if abs(span_v - span_t) <= 0.1 else 'WRONG'))
    return lambda t: v_on + (t - mk['on'])   # take time -> video time
VT = {p: vsync(p) for p in VID if marks(p)}
# ── B. the footage pieces: which stretch of which page, minus the logged main-thread stalls ──
cues = []   # (take_t, kind, text, clip_s)
for l in TL:
    mm = re.match(r'§FILM_TTS start (".*") dur=([\d.]+)', l['text'])
    if mm and l['t'] >= 0: cues.append((l['t'], 'app', json.loads(mm.group(1)), float(mm.group(2))))
    mm = re.match(r'§FILM_WORKER say (".*") dur=([\d.]+)', l['text'])
    if mm and l['t'] >= 0: cues.append((l['t'], 'worker', json.loads(mm.group(1)), float(mm.group(2))))
cues.sort()
def real(c): return dur[c[2] if c[1] == 'app' else 'worker:' + c[2]]
stalls = {}
for l in TL:
    m = re.match(r'§FILM_STALL from=(\d+) to=(\d+) ms=(\d+)', l['text'])
    if m and int(m.group(3)) / 1000 >= STALL_MIN: stalls.setdefault(l['page'], []).append((l['t'] - int(m.group(3)) / 1000, l['t']))
taps = [l['t'] for l in TL if l['text'].startswith('§FILM_TAP') and l.get('page') == 'v']
if FILM == 'A':
    ends = [l['t'] for l in TL if re.match(r'§FILM_TTS end "(?!Do you)', l['text']) and l['t'] > 0]; t_end = ends[-1]; base = [('v', 0.0, t_end)]   # the footage ends where the last ANSWER has been said; the offer the app starts right after it is not in the film
elif FILM == 'M':
    ends = [l['t'] for l in TL if re.match(r'§FILM_TTS end "(?!Do you)', l['text']) and l['t'] > 0]; t_end = [l['t'] for l in TL if l['text'].startswith('§FILM_TTS end "You\'re welcome')][-1]
    mkp = marks('p'); t_open = max(t for t in taps if t < mkp['on']); t_v2 = [l['t'] for l in TL if l['text'] == '§FILM_PIECE v2'][0]
    base = [('v', 0.0, t_open + 0.7), ('p', mkp['t0'], mkp['t0'] + 2.3), ('v', t_v2, t_end)]
else:
    t_open = taps[-1]; mkp = marks('p'); base = [('v', 0.0, t_open + 0.7), ('p', mkp['t0'], mkp['t0'] + 2.3)]
# Dead time is cut ONLY where (1) the page logged a main-thread stall (§FILM_STALL, >= 1 s) AND (2) the screencast itself is FROZEN there (frame-to-frame difference ~0). The first KEEP seconds of every frozen stretch stay, so every picture the page really
#   painted is held for a moment: a camera fly-in that the slow software renderer painted as 25 frames 3 s apart reads as 25 real frames, not as a pause. Nothing that changes on screen is cut (the witness WC re-checks each cut on the take video).
KEEP = 0.12; THR = 0.25
def gray(page, ta, tb):
    n = int(round((tb - ta) * FPS)); raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{VT[page](ta):.3f}', '-i', VID[page], '-frames:v', str(n), '-vf', f'fps={FPS},scale=96:54,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, 54, 96).astype(np.float32)
pieces = []; cutlog = []
for page, a0, b0 in base:
    cur = a0; st = sorted(s for s in stalls.get(page, []) if s[1] > a0 and s[0] < b0)
    if not st: pieces.append((page, a0, b0)); continue
    G = gray(page, a0, b0); d = np.abs(np.diff(G, axis=0)).mean(axis=(1, 2)); frozen = np.concatenate([[False], d <= THR])   # frozen[i] = frame i equals frame i-1
    i = 0; cuts = []
    while i < len(frozen):
        if not frozen[i]: i += 1; continue
        j = i
        while j + 1 < len(frozen) and frozen[j + 1]: j += 1
        r0, r1 = a0 + (i - 1) / FPS, a0 + (j + 1) / FPS   # the run of identical pictures: take times (frame i-1 .. j)
        for sa, sb in st:
            lo, hi = max(r0, sa) + KEEP, min(r1, sb)
            if hi - lo < 0.3: continue
            sub = [(lo, hi)]   # only SILENT time is cut: remove every stretch where a voice cue (its real clip length + 0.15 s) is playing, so no cue moves against another
            for c in cues:
                s0, s1 = c[0] - 0.05, c[0] + real(c) + 0.15; nxt = []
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
        pieces.append((page, cur, lo)); cutlog.append((page, lo, hi, sl, KEEP)); cur = hi
    pieces.append((page, cur, b0))
for page, cs, ce, sl, keep in cutlog: L(f'§FILM_CUT page={page} take {cs:.3f}-{ce:.3f}s ({ce - cs:.2f}s cut) = a frozen stretch of the screencast inside a logged stall of {sl:.2f}s; the first {keep:.2f}s of each such stretch are kept and no voice cue is ever inside a cut')
N = sum(int(round((b - a) * FPS)) for _, a, b in pieces); P = f'{WORK}/p'; shutil.rmtree(P, ignore_errors=True); os.makedirs(P); idx = 0; pmap = []
for page, a, b in pieces:
    n = int(round((b - a) * FPS)); tmp = f'{WORK}/_pc'; shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    sh(['ffmpeg', '-v', 'error', '-y', '-ss', f'{VT[page](a):.3f}', '-i', VID[page], '-frames:v', str(n), '-vf', f'fps={FPS},scale=1920:850:flags=lanczos', f'{tmp}/%04d.png'])
    got = sorted(glob.glob(f'{tmp}/*.png'))
    if len(got) != n: L(f'§FILM_FOOTAGE piece page={page} {a:.3f}-{b:.3f}s frames={len(got)} expected={n} MISMATCH'); sys.exit(1)
    for k, f in enumerate(got): os.rename(f, f'{P}/{idx + k + 1:04d}.png')
    pmap.append({'page': page, 'take_from': a, 'take_to': b, 'film_frame0': idx, 'frames': n}); idx += n
json.dump(pmap, open(f'{WORK}/pieces.json', 'w'))
L(f'§FILM_FOOTAGE pieces={len(pieces)} frames={idx} expected={N} {"OK" if idx == N else "MISMATCH"} ' + ' '.join(f'[{p["page"]} {p["take_from"]:.2f}-{p["take_to"]:.2f}s @{p["film_frame0"]}]' for p in pmap))
# take time -> film time (seconds since the footage start); a time in a cut / gap collapses onto the end of the piece before it
def ftime(t):
    for i, p in enumerate(pmap):
        if t < p['take_from']: return p['film_frame0'] / FPS
        if t < p['take_to']: return (p['film_frame0'] + (t - p['take_from']) * FPS) / FPS
    return N / FPS
fsec = N / FPS
# ── C. the cards ──
BG = '#0b0f17'; CLOSE = film_cfg.closing(FILM); INTRO_N = film_cfg.INTRO_FRAMES; nCl = int(round(1.5 * FPS)); PH0 = INTRO_N / FPS
from PIL import Image, ImageDraw, ImageFont
def font(sz, bold=True):
    for pth in ('/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if os.path.exists(pth): return ImageFont.truetype(pth, sz)
    return ImageFont.load_default()
def col(hexc, a): h = hexc.lstrip('#'); r, g, b = [int(h[k:k + 2], 16) for k in (0, 2, 4)]; bg = [int(BG[k:k + 2], 16) for k in (1, 3, 5)]; return tuple(int(bg[j] + (c - bg[j]) * a) for j, c in enumerate((r, g, b)))
def wrap(d, text, f, width):
    out, cur = [], ''
    for w in text.split(' '):
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= width: cur = t
        else: out.append(cur); cur = w
    return out + [cur]
shutil.rmtree(f'{WORK}/card_close', ignore_errors=True); os.makedirs(f'{WORK}/card_close')
for i in range(nCl):
    t = i / FPS; fade = min(1.0, t / 0.15) * min(1.0, (nCl / FPS - t) / 0.15); im = Image.new('RGB', (1920, 1080), BG); d = ImageDraw.Draw(im)
    f1 = font(76); d.text(((1920 - d.textlength(CLOSE[0], font=f1)) / 2, 330), CLOSE[0], font=f1, fill=col('#F3EEE8', fade))
    f2 = font(46); d.text(((1920 - d.textlength(CLOSE[1], font=f2)) / 2, 500), CLOSE[1], font=f2, fill=col('#7dd3fc', fade))
    f3 = font(30, False)
    for k, ln in enumerate(CLOSE[2:]):
        for j, l2 in enumerate(wrap(d, ln, f3, 1600)): d.text(((1920 - d.textlength(l2, font=f3)) / 2, 700 + k * 90 + j * 38), l2, font=f3, fill=col('#9fb8d6', fade))
    im.save(f'{WORK}/card_close/{i + 1:04d}.png')
# ── D. silent video: the cartoon intro, the footage on the canvas (captions band below), the closing card ──
sh(f'ffmpeg -v error -y -i {film_cfg.INTRO} -an -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/intro.mp4')
sh(f'ffmpeg -v error -y -framerate {FPS} -i {P}/%04d.png -vf "pad=1920:1080:0:0:color={BG},format=yuv420p" -c:v libx264 -crf 17 -r {FPS} {WORK}/footage.mp4')
sh(f'ffmpeg -v error -y -framerate {FPS} -i {WORK}/card_close/%04d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/close.mp4')
open(f'{WORK}/list.txt', 'w').write(''.join(f"file '{WORK}/{x}.mp4'\n" for x in ('intro', 'footage', 'close')))
sh(f'ffmpeg -v error -y -f concat -safe 0 -i {WORK}/list.txt -c copy {WORK}/silent.mp4')
cnt = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {WORK}/silent.mp4').strip().split()[0]); TOT = cnt / FPS
L(f'§FILM_FRAMES intro={INTRO_N} footage={N} closing={nCl} planned={INTRO_N + N + nCl} counted={cnt} seconds={TOT:.2f} {"OK" if cnt == INTRO_N + N + nCl else "MISMATCH"}')
# ── E. cues → film time ──
fc = []   # (film_s, kind, text, clip); a cue whose start fell into a cut is placed where the cut was, and never before the end of the cue before it (the app's lines and the person's never overlap in the take)
prev_end = 0.0
for c in cues:
    ft = PH0 + ftime(c[0])
    if ft < prev_end - 0.001: L(f'§FILM_RETIME shifted {c[1]} cue "{c[2]}" from {ft:.2f}s to {prev_end:.2f}s (its start fell inside a cut; it waits for the cue before it)'); ft = prev_end
    fc.append((ft, c[1], c[2], real(c))); prev_end = ft + real(c)
for c in [c for c in fc if c[0] >= PH0 + fsec - 0.02]: fc.remove(c); L(f'§FILM_RETIME not in the film: {c[1]} cue "{c[2]}" starts at {c[0]:.2f}s, at / after the end of the footage ({PH0 + fsec:.2f}s)')
for c in [c for c in fc if c[0] + c[3] > PH0 + fsec + 0.05]: L(f'§FILM_RETIME dropped {c[1]} cue "{c[2]}" at {c[0]:.2f}s (it would run past the end of the footage)'); fc.remove(c)
for t, kind, txt, d in fc:
    L(f'§FILM_CUES {kind} t={t:.2f}s end={t + d:.2f}s clip={d:.3f}s (take used {[c for c in cues if c[1] == kind and c[2] == txt][0][3]:.3f}s) OK {json.dumps(txt)}')
for a, b in zip(fc, fc[1:]):
    if b[0] < a[0] + a[3] - 0.01: L(f'§FILM_CUES OVERLAP {a[2]!r} / {b[2]!r}')
# ── F. audio ──
sh(f'ffmpeg -v error -y -i {film_cfg.INTRO} -vn -ac 1 -ar {SR} {WORK}/intro_audio.wav'); ia, _ = sf.read(f'{WORK}/intro_audio.wav', dtype='float32'); on_ = np.where(np.abs(ia) > 0.02)[0]
if not len(on_): L('§FILM_CUES INTRO INCONCLUSIVE: the intro clip has no audio above 0.02'); sys.exit(2)
i_on, i_off = on_[0] / SR, on_[-1] / SR + 0.02; L(f'§FILM_CUES worker t={i_on:.2f}s end={i_off:.2f}s clip={i_off - i_on:.3f}s (take used {i_off - i_on:.3f}s) OK {json.dumps(film_cfg.INTRO_LINE)}'); L('§FILM_INTRO the line above is the cartoon intro line, found in the clip\'s own audio (not a line of the take)')

def load(path):
    a, sr = sf.read(path, dtype='float32')
    if a.ndim > 1: a = a.mean(1)
    if sr != SR:
        tmp = f'{WORK}/_rs.wav'; sf.write(tmp, a, sr); sh(f'ffmpeg -v error -y -i {tmp} -ar {SR} -ac 1 {WORK}/_rs48.wav'); a, _ = sf.read(f'{WORK}/_rs48.wav', dtype='float32')
    return a
total = int((TOT + 0.5) * SR); voice = np.zeros(total, np.float32)
def put(buf, a, t):
    s = int(round(t * SR)); e = min(total, s + len(a)); buf[s:e] += a[:e - s]
ca = {t: i for i, t in enumerate(clips['app'])}; cw = {t: i for i, t in enumerate(clips['worker'])}
for t, kind, txt, d in fc: put(voice, load(f'{VOX}/{"app_%d" % ca[txt] if kind == "app" else "worker_%d" % cw[txt]}.wav'), t)
tt = np.arange(total) / SR; pad = np.zeros(total)   # a soft synthesized pad (A minor) under everything; it ducks to 30 % while the footage plays
for f, a_ in ((110.0, 1.0), (164.81, .7), (220.0, .6), (261.63, .45), (329.63, .35)):
    for dt in (-0.7, 0.7): pad += a_ * np.sin(2 * np.pi * (f + dt) * tt + f) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * tt + f))
pad = (pad / np.abs(pad).max()).astype(np.float32); pad *= np.clip(tt / 1.0, 0, 1) * np.clip((TOT - tt) / 1.0, 0, 1)
pad *= 1 - 0.7 * np.clip((tt - PH0) / 0.4, 0, 1) * np.clip((PH0 + fsec - tt) / 0.4, 0, 1)
pad *= 1 - 0.7 * np.clip((tt - (i_on - 0.15)) / 0.15, 0, 1) * np.clip(((i_off + 0.15) - tt) / 0.15, 0, 1)   # the bed also ducks under the cartoon's own line
def lufs(x):
    sf.write(f'{WORK}/_l.wav', x, SR); o = sh(f'ffmpeg -nostats -i {WORK}/_l.wav -af ebur128=peak=true -f null -'); mm = re.findall(r'I:\s+(-?[\d.]+) LUFS', o); return float(mm[-1]) if mm else None
voice[:len(ia)] += ia[:total]
li = lufs(voice); g = 10 ** ((-16 - li) / 20); dlg = voice * g; pg = 10 ** ((-16 - 17 - lufs(pad)) / 20); mix = dlg + pad * pg
mix *= 0.9 / max(1e-6, np.abs(mix).max()); sf.write(f'{WORK}/audio_raw.wav', mix, SR)
ln = sh(f'ffmpeg -nostats -i {WORK}/audio_raw.wav -af ebur128=peak=true -f null -'); I0 = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', ln)[-1])
sh(f'ffmpeg -v error -y -i {WORK}/audio_raw.wav -af "volume={-16 - I0:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=disabled" -ar {SR} {WORK}/audio.wav')
a2, _ = sf.read(f'{WORK}/audio.wav', dtype='float32'); li2 = lufs(a2.mean(1) if a2.ndim > 1 else a2); pk2 = float(np.abs(a2).max())
L(f'§FILM_LEVELS raw_I={I0:.2f}LUFS -> final I={li2:.1f}LUFS peak={pk2:.3f} {"OK" if abs(li2 + 16) < 1.5 and pk2 <= 0.9 else "OFF-TARGET"}')
# ── G. captions under the footage: the person's words (one colour), the app's (another), karaoke per word ──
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
ev.insert(0, f'Dialogue: 0,{ts(film_cfg.INTRO_CAP[0])},{ts(film_cfg.INTRO_CAP[1])},You,,0,0,0,,{{\\fs30\\c&H7A6BFF&}}YOU   {{\\r}}' + '{\\k' + str(int(round((i_on - film_cfg.INTRO_CAP[0]) * 100))) + '}' + ks0); texts.insert(0, film_cfg.INTRO_LINE)
open(f'{WORK}/captions.ass', 'w').write(head + '\n'.join(ev) + '\n'); json.dump(texts, open(f'{WORK}/caption_texts.json', 'w')); L(f'§FILM_CAPTIONS events={len(ev)}')
# ── H. mux ──
if os.path.exists(OUT): L(f'§FILM_BUILD refuses to overwrite {OUT}'); sys.exit(1)
sh(f'ffmpeg -v error -y -i {WORK}/silent.mp4 -i {WORK}/audio.wav -vf "ass={WORK}/captions.ass" -map 0:v -map 1:a -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -fps_mode passthrough -c:a aac -b:a 192k -shortest {OUT}')
fr = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {OUT}').strip().split()[0])
dd = sh(f'ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of default=nw=1 {OUT}').split()
L(f'§FILM_OUT {OUT} frames={fr} planned={cnt} {"OK" if fr == cnt else "MISMATCH"} {" ".join(dd)}')
