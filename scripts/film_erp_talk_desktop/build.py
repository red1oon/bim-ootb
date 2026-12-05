# ⚠ DO NOT REMOVE — Scope: assemble the film "Talk to the ERP" v4 (prompts/FILM_NL_TALKBOX.md PART 4 STORYBOARD v4 / RESULT v4) from a take (take.js), the voices (voices.py) and an end card (drawn here).
#   Everything timed here is read from <take>/take.log + take_lines.json (the page's own § lines, node-clock ms). READ <work>/build.log AFTER EVERY RUN — the exit code is not evidence.
#   Issues this proves or disproves: (1) the phone footage starts exactly where the take says (magenta sync marker → §FILM_SYNC_CHECK), (2) the frame count of the film == planned == counted (§FILM_FRAMES),
#   (3) every voice / key cue lands inside the footage (§FILM_CUES), (4) levels (§FILM_LEVELS). Frame = the 1920x850 ERP screencast on a 1920x1080 canvas, the lower 230 px = the captions band.
# Run: <venv>/python build.py <takeDir> <voicesDir> <workDir> <out.mp4>
import sys, os, re, json, subprocess, shutil, glob, random, struct
import numpy as np, soundfile as sf
TAKE, VOX, WORK, OUT = [os.path.abspath(x) for x in sys.argv[1:5]]
HERE = os.path.dirname(os.path.abspath(__file__)); FPS = 30; SR = 48000
KEYS = os.path.expanduser('~/.local/share/film_narration/keys_eklee/')
os.makedirs(WORK, exist_ok=True); LOGF = open(os.path.join(WORK, 'build.log'), 'w')
def L(m): print(m, flush=True); LOGF.write(m + '\n'); LOGF.flush()
def sh(cmd, **k):
    r = subprocess.run(cmd, shell=isinstance(cmd, str), capture_output=True, text=True, **k)
    if r.returncode: L('§FILM_BUILD FAIL ' + str(cmd)[:200] + '\n' + r.stderr[-800:]); sys.exit(1)
    return r.stdout + r.stderr
# ── A. the take: sync marker, footage window ──
log = open(f'{TAKE}/take.log').read(); m = re.search(r'node_on_ms=(\d+) node_off_ms=(\d+) footage_t0_ms=(\d+)', log); on, off, t0 = map(int, m.groups())
m = re.search(r'footage_end_ms=(\d+) footage_s=([\d.]+)', log); tend, fsec = int(m.group(1)), float(m.group(2))
V = open(f'{TAKE}/video_path.txt').read().strip()
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', V, '-vf', f'fps={FPS},format=rgb24,crop=1:1:5:5', '-f', 'rawvideo', '-'], capture_output=True).stdout
px = [struct.unpack('BBB', raw[i:i + 3]) for i in range(0, len(raw), 3)]
mag = [i for i, p in enumerate(px) if p[0] > 200 and p[1] < 80 and p[2] > 200]
if not mag: L('§FILM_SYNC_CHECK INCONCLUSIVE no magenta marker found in the screencast'); sys.exit(2)
v_on, v_off = mag[0] / FPS, (mag[-1] + 1) / FPS; vstart = v_on + (t0 - on) / 1000.0
L(f'§FILM_SYNC_CHECK marker video_on={v_on:.3f}s video_off={v_off:.3f}s (video span {v_off - v_on:.3f}s vs node span {(off - on) / 1000:.3f}s, diff {abs((v_off - v_on) - (off - on) / 1000):.3f}s) -> footage starts at video {vstart:.3f}s '
  + ('OK' if abs((v_off - v_on) - (off - on) / 1000) <= 0.1 else 'WRONG'))
N = int(round(fsec * FPS)); P = f'{WORK}/p'; shutil.rmtree(P, ignore_errors=True); os.makedirs(P)
sh(['ffmpeg', '-v', 'error', '-y', '-ss', f'{vstart:.3f}', '-i', V, '-frames:v', str(N), '-vf', f'fps={FPS},scale=1920:850:flags=lanczos', f'{P}/%04d.png'])
got = len(glob.glob(f'{P}/*.png')); L(f'§FILM_FOOTAGE frames={got} expected={N} seconds={fsec} {"OK" if got == N else "MISMATCH"}')
if got != N: sys.exit(1)
BG = '#0b0f17'
# the cards (house style: silent, plain dark, no still, DejaVu/Noto) — texts are the owner's / the coordinator's, verbatim; facts_check.py reads them from these four lines as CARD TEXT
OPEN = ['CH 0 · ERP walks the talk', 'Open-source ERP you can talk to — speech on the device, no cloud AI.']
CREDITS = ['Learned from:', '· SAP Joule — an ERP assistant you can ask by voice (cloud)', '· Odoo voice add-ons — browser speech to open apps and records', '· iDempiere context help — the place this ERP talks through', '· Honeywell Vocollect — voice-directed work, step by step', '· Amazon Alexa list design; W3C VoiceXML — spoken choices', '· Implicit confirmation in spoken dialogue systems (e.g. US 7,493,257)', "Ours is only the combination: the ERP's own help, its own menu, no AI model, speech on the device."]
COST = ['What it costs:', '· ERP Talk: 221 lines of code, 10 KB, loaded with the page; the voice code loads on the first tap', '· The whole talk layer (understanding, voice, Talk): about 3,700 lines, 122 KB compressed', '· Speech in: on the device when the browser can (no download), else a one-time 41 MB offline model', "· Speech out: the device's own voice (no download)", '· On a phone (simulated, CPU slowed 4×): about 23 MB memory while open; 60 fps while listening']
GUIDE = ['User guide: https://red1oon.github.io/BIMCompiler/NLGuide/']
NOTES = ["The ERP's voice here is a stand-in: a second computer voice (Kokoro af_heart). A real device speaks with its own.", 'Voices: Kokoro, generated on this computer.   Key sounds: eklee / qubodup, CC BY 3.0.   Demo tenant: GardenWorld (sample data).']
OPEN_S, CRED_S, COST_S = 2.5, 9.0, 2.0; nOp, nCr, nCo = int(round(OPEN_S * FPS)), int(round(CRED_S * FPS)), int(round(COST_S * FPS)); nO = nCr + nCo; nI = nOp   # v3 (owner 2026-12-05: "The last card need not linger and can end 2s of it"): the cost card is shown for 2.0 s, all its lines at once, then the film ends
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
def draw_card(name, dur, build, fin=0.35, fout=0.35):   # build(d, t, fade) draws one frame's content; fin / fout = fade in / out seconds
    shutil.rmtree(f'{WORK}/{name}', ignore_errors=True); os.makedirs(f'{WORK}/{name}'); n = int(round(dur * FPS))
    for i in range(n):
        t = i / FPS; im = Image.new('RGB', (1920, 1080), BG); d = ImageDraw.Draw(im); build(d, t, min(1.0, t / fin) * min(1.0, (dur - t) / fout)); im.save(f'{WORK}/{name}/{i + 1:04d}.png')
    return n
def b_open(d, t, fade):
    f1 = font(100); a1 = fade; seg = [('CH 0 · ', '#FF6B78'), ('ERP walks the talk', '#F3EEE8')]; w = sum(d.textlength(x, font=f1) for x, _ in seg); x = (1920 - w) / 2
    for txt, c in seg: d.text((x, 400), txt, font=f1, fill=col(c, a1)); x += d.textlength(txt, font=f1)
    f2 = font(40, False); lines2 = wrap(d, OPEN[1], f2, 1600)
    for k, ln in enumerate(lines2): d.text(((1920 - d.textlength(ln, font=f2)) / 2, 560 + k * 56), ln, font=f2, fill=col('#cfd8e3', fade))
def b_cred(d, t, fade):
    d.text((160, 120), CREDITS[0], font=font(56), fill=col('#ffffff', fade))
    f = font(36, False)
    for k, ln in enumerate(CREDITS[1:7]):
        a = max(0.0, min(1.0, (t - 0.4 - k * 0.5) / 0.35)) * fade
        if a > 0: d.text((180, 240 + k * 70), ln, font=f, fill=col('#e6eefb', a))
    a = max(0.0, min(1.0, (t - 4.0) / 0.4)) * fade; fo = font(38)
    if a > 0:
        for k, ln in enumerate(wrap(d, CREDITS[7], fo, 1600)): d.text((160, 740 + k * 56), ln, font=fo, fill=col('#7cf3c0', a))
def b_cost(d, t, fade):   # v3: every line at once (a 2 s card has no time for a stagger)
    d.text((160, 100), COST[0], font=font(56), fill=col('#ffffff', fade))
    f = font(32, False); y = 210
    for k, ln in enumerate(COST[1:]):
        lines_ = wrap(d, ln, f, 1560)
        for j, l2 in enumerate(lines_): d.text((180 + (28 if j else 0), y + j * 44), l2, font=f, fill=col('#e6eefb', fade))
        y += 44 * len(lines_) + 22
    d.text((160, 720), GUIDE[0], font=font(38), fill=col('#7dd3fc', fade))
    for k, ln in enumerate(NOTES):
        fn = font(27, False)
        for j, l2 in enumerate(wrap(d, ln, fn, 1600)): d.text((160, 850 + k * 74 + j * 34), l2, font=fn, fill=col('#9fb8d6', fade))
draw_card('card_open', OPEN_S, b_open); draw_card('card_cred', CRED_S, b_cred); draw_card('card_cost', COST_S, b_cost, 0.15, 0.2)
# ── C. silent video: the opening card, the footage on the canvas (captions band below), the credits card ──
sh(f'ffmpeg -v error -y -framerate {FPS} -i {WORK}/card_open/%04d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/open.mp4')
sh(f'ffmpeg -v error -y -framerate {FPS} -i {P}/%04d.png -vf "pad=1920:1080:0:0:color={BG},format=yuv420p" -c:v libx264 -crf 17 -r {FPS} {WORK}/phone.mp4')
sh(f'ffmpeg -v error -y -framerate {FPS} -i {WORK}/card_cred/%04d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/outro.mp4')
sh(f'ffmpeg -v error -y -framerate {FPS} -i {WORK}/card_cost/%04d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/outro2.mp4')
open(f'{WORK}/list.txt', 'w').write(''.join(f"file '{WORK}/{x}.mp4'\n" for x in ('open', 'phone', 'outro', 'outro2')))
sh(f'ffmpeg -v error -y -f concat -safe 0 -i {WORK}/list.txt -c copy {WORK}/silent.mp4')
cnt = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {WORK}/silent.mp4').strip().split()[0])
TOT = cnt / FPS; PH0 = nOp / FPS; nO_total = nO
L(f'§FILM_FRAMES opening={nOp} footage={N} credits={nCr} cost={nCo} planned={nOp + N + nO} counted={cnt} seconds={TOT:.2f} {"OK" if cnt == nOp + N + nO else "MISMATCH"}')
# ── D. cues from the take (page clock) ──
lines = json.load(open(f'{TAKE}/take_lines.json')); cues = []   # (film_s, kind, text, dur)
for l in lines:
    mm = re.match(r'§FILM_TTS start (".*") dur=([\d.]+)', l['text'])
    if mm and l['t'] >= 0: cues.append((PH0 + l['t'], 'app', json.loads(mm.group(1)), float(mm.group(2))))
for ln in open(f'{TAKE}/take.log'):
    mm = re.match(r't=([\d.]+) §FILM_WORKER say (".*") dur=([\d.]+)', ln)
    if mm: cues.append((PH0 + float(mm.group(1)), 'worker', json.loads(mm.group(2)), float(mm.group(3))))
typed_keys = [(PH0 + float(a), json.loads(b)) for a, b in re.findall(r't=([\d.]+) §FILM_KEY i=\d+ char=(".*")', log)]
nav_keys = [(PH0 + float(a), b) for a, b in re.findall(r't=([\d.]+) §FILM_NAV key=(\w+) i=\d+', log)]   # v4: the arrow keys and Enter of the list are real key presses too (they get the sound; the witness judges each against the list / card)
keys = sorted(typed_keys + nav_keys)
cues.sort(); clips = json.load(open(f'{VOX}/clips.json')); dur = json.load(open(f'{VOX}/durations.json'))
for c in [c for c in cues if c[0] + dur[c[2] if c[1] == 'app' else 'worker:' + c[2]] > PH0 + fsec]:   # a line the app starts just before the footage ends would be cut mid-word: it is left out of the audio and the captions (nothing added)
    L(f'§FILM_RETIME dropped {c[1]} cue "{c[2]}" at {c[0]:.2f}s (it would run past the end of the footage)'); cues.remove(c)
for t, kind, txt, d in cues:
    real = dur[txt if kind == 'app' else 'worker:' + txt]
    L(f'§FILM_CUES {kind} t={t:.2f}s end={t + real:.2f}s clip={real:.3f}s (take used {d:.3f}s) {"OK" if abs(real - d) < 0.01 and t + real <= PH0 + fsec else "WRONG"} {json.dumps(txt)}')
[L(f'§FILM_KEYT {k[0]:.3f}') for k in typed_keys]; [L(f'§FILM_NAVT {k[0]:.3f} {k[1]}') for k in nav_keys]; L(f'§FILM_CUES keys n={len(keys)} typed={len(typed_keys)} nav={len(nav_keys)} first={keys[0][0]:.2f}s last={keys[-1][0]:.2f}s' if keys else '§FILM_CUES keys n=0 INCONCLUSIVE')
for a, b in zip(cues, cues[1:]):
    if b[0] < a[0] + dur[a[2] if a[1] == 'app' else 'worker:' + a[2]] - 0.01: L(f'§FILM_CUES OVERLAP {a[2]!r} / {b[2]!r}')
# ── E. audio ──
def load(path, gain=1.0):
    a, sr = sf.read(path, dtype='float32')
    if a.ndim > 1: a = a.mean(1)
    if sr != SR:
        tmp = f'{WORK}/_rs.wav'; sf.write(tmp, a, sr); sh(f'ffmpeg -v error -y -i {tmp} -ar {SR} -ac 1 {WORK}/_rs48.wav'); a, _ = sf.read(f'{WORK}/_rs48.wav', dtype='float32')
    return a * gain
total = int((TOT + 0.5) * SR); voice = np.zeros(total, np.float32); kb = np.zeros(total, np.float32)
def put(buf, a, t):
    s = int(round(t * SR)); e = min(total, s + len(a)); buf[s:e] += a[:e - s]
ca = {t: i for i, t in enumerate(clips['app'])}; cw = {t: i for i, t in enumerate(clips['worker'])}
for t, kind, txt, d in cues: put(voice, load(f'{VOX}/{"app_%d" % ca[txt] if kind == "app" else "worker_%d" % cw[txt]}.wav'), t)
rnd = random.Random(2026); kc = {}
for i in range(1, 8):
    a, sr = sf.read(f'{KEYS}eklee-KeyPressMac0{i}.flac', dtype='float32'); a = a.mean(1) if a.ndim > 1 else a
    onset = int(np.argmax(np.abs(a) > 0.02)); a = a[max(0, onset - 100):max(0, onset - 100) + int(0.16 * sr)].copy(); a *= np.linspace(1, 0, len(a)) ** 0.7; kc[i] = a   # sr is 48000 (checked)
for j, (t, ch) in enumerate(keys): put(kb, kc[7 if ch in (' ', 'Enter') else 1 + (j * 5) % 6] * (0.8 + 0.2 * rnd.random()), t - 0.01)
# music bed: a soft synthesized pad (A minor), under everything, out at the end
tt = np.arange(total) / SR; pad = np.zeros(total)
for f, a_ in ((110.0, 1.0), (164.81, .7), (220.0, .6), (261.63, .45), (329.63, .35)):
    for dt in (-0.7, 0.7): pad += a_ * np.sin(2 * np.pi * (f + dt) * tt + f) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * tt + f))
pad = (pad / np.abs(pad).max()).astype(np.float32); pad *= np.clip(tt / 1.5, 0, 1) * np.clip((TOT - tt) / 2.0, 0, 1)
duck = 1 - 0.7 * np.clip((tt - PH0) / 0.6, 0, 1) * np.clip((PH0 + fsec - tt) / 0.6, 0, 1); pad *= duck   # the bed ducks to 30 % while the footage + voices play
def lufs(x):
    sf.write(f'{WORK}/_l.wav', x, SR); o = sh(f'ffmpeg -nostats -i {WORK}/_l.wav -af ebur128=peak=true -f null -'); mm = re.findall(r'I:\s+(-?[\d.]+) LUFS', o); return float(mm[-1]) if mm else None
li = lufs(voice); g = 10 ** ((-16 - li) / 20); kb *= 0.6 * np.abs(voice).max() / max(1e-6, np.abs(kb).max()); dlg = (voice + kb) * g   # gain from the voice alone; the key clicks peak at 60 % of the voice peak
pg = 10 ** ((-16 - 17 - lufs(pad)) / 20); mix = dlg + pad * pg   # the pad sits 17 LU under the dialogue
mix *= 0.9 / max(1e-6, np.abs(mix).max()); sf.write(f'{WORK}/audio_raw.wav', mix, SR)
# loudness: measure the integrated level, apply the gain that lands on -16 LUFS, then a true limiter at -1.5 dBFS (the peaks are the key clicks / the voices' plosives)
ln = sh(f'ffmpeg -nostats -i {WORK}/audio_raw.wav -af ebur128=peak=true -f null -'); I0 = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', ln)[-1])
sh(f'ffmpeg -v error -y -i {WORK}/audio_raw.wav -af "volume={-16 - I0:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=disabled" -ar {SR} {WORK}/audio.wav')
js = {'input_i': f'{I0:.2f}', 'input_tp': 'n/a'}
a2, _ = sf.read(f'{WORK}/audio.wav', dtype='float32'); li2 = lufs(a2.mean(1) if a2.ndim > 1 else a2); pk2 = float(np.abs(a2).max())
L(f'§FILM_LEVELS raw_I={js["input_i"]}LUFS raw_TP={js["input_tp"]}dBTP -> final I={li2:.1f}LUFS peak={pk2:.3f} {"OK" if abs(li2 + 16) < 1.5 and pk2 <= 0.9 else "OFF-TARGET"}')
# ── F. captions beside the phone: worker left, the phone's voice right (the phone fills the frame height — nothing fits under it) ──
def ts(x): return f'{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}'
head = f'''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Erp,DejaVu Sans,40,&H00FFFFFF,&H00B8A89A,&H00201208,&H80000000,-1,0,0,0,100,100,0,0,1,3,0,8,140,140,872,1
Style: Worker,DejaVu Sans,40,&H00FFFFFF,&H00B8A89A,&H00201208,&H80000000,-1,0,0,0,100,100,0,0,1,3,0,2,140,140,22,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
ev = []; texts = []
nxt = {}
for i, (t, kind, txt, d) in enumerate(cues): nxt[i] = min([c[0] for c in cues[i + 1:] if c[1] == kind] + [1e9])
for i, (t, kind, txt, d) in enumerate(cues):
    real = dur[txt if kind == 'app' else 'worker:' + txt]; words = txt.split(); wt = [max(1, len(w)) for w in words]; tot = sum(wt)
    ks = ''.join(f'{{\\k{max(1, int(round(real * 100 * w / tot)))}}}{wd} ' for w, wd in zip(wt, words)).strip()
    if kind == 'worker': lab = '{\\fs30\\c&H7A6BFF&}WORKER   {\\r}'; body = lab + ks
    else: lab = '{\\fs30\\c&HFCD37D&}THE ERP{\\r}\\N'; body = lab + ks
    ev.append(f'Dialogue: 0,{ts(t)},{ts(min(t + real + 0.45, nxt[i]))},{"Worker" if kind == "worker" else "Erp"},,0,0,0,,{body}'); texts.append(txt)
open(f'{WORK}/captions.ass', 'w').write(head + '\n'.join(ev) + '\n'); json.dump(texts, open(f'{WORK}/caption_texts.json', 'w'))
L(f'§FILM_CAPTIONS events={len(ev)}')
# ── G. mux ──
if os.path.exists(OUT): L(f'§FILM_BUILD refuses to overwrite {OUT}'); sys.exit(1)
sh(f'ffmpeg -v error -y -i {WORK}/silent.mp4 -i {WORK}/audio.wav -vf "ass={WORK}/captions.ass" -map 0:v -map 1:a -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -r {FPS} -c:a aac -b:a 192k -shortest {OUT}')
fr = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {OUT}').strip().split()[0])
dd = sh(f'ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of default=nw=1 {OUT}').split()
L(f'§FILM_OUT {OUT} frames={fr} planned={cnt} {"OK" if fr == cnt else "MISMATCH"} {" ".join(dd)}')
