# ⚠ DO NOT REMOVE — Scope: assemble the film "NL Talk on site" (prompts/FILM_NL_TALKBOX.md PART 3) from a take (take.js), the voices (voices.py) and the frame device (opener.html + render_opener.js).
#   Everything timed here is read from <take>/take.log + take_lines.json (the page's own § lines, node-clock ms). READ <work>/build.log AFTER EVERY RUN — the exit code is not evidence.
#   Issues this proves or disproves: (1) the phone footage starts exactly where the take says (magenta sync marker → §FILM_SYNC_CHECK), (2) the frame count of the film == planned == counted (§FILM_FRAMES),
#   (3) every voice / key cue lands inside the footage (§FILM_CUES), (4) levels (§FILM_LEVELS).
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
sh(['ffmpeg', '-v', 'error', '-y', '-ss', f'{vstart:.3f}', '-i', V, '-frames:v', str(N), '-vf', f'fps={FPS},scale=456:933:flags=lanczos', f'{P}/%04d.png'])
got = len(glob.glob(f'{P}/*.png')); L(f'§FILM_FOOTAGE frames={got} expected={N} seconds={fsec} {"OK" if got == N else "MISMATCH"}')
if got != N: sys.exit(1)
# ── B. the frame device ──
json.dump({'phone': f'{P}/0001.png', 'phoneOut': f'{P}/{N:04d}.png'}, open(f'{WORK}/stills.json', 'w'))
shutil.rmtree(f'{WORK}/opener', ignore_errors=True)
L(sh(['node', f'{HERE}/render_opener.js', f'{WORK}/opener', f'{WORK}/stills.json']).strip())
box = json.load(open(f'{WORK}/opener/boxes.json'))['phone']; L(f'§FILM_BOX {box} footage 456x933 {"OK" if (box["w"], box["h"]) == (456, 933) else "MISMATCH"}')
nI, nO = len(glob.glob(f'{WORK}/opener/intro/*.png')), len(glob.glob(f'{WORK}/opener/outro/*.png'))
# ── C. silent video ──
for ph in ('intro', 'outro'): sh(f'ffmpeg -v error -y -framerate {FPS} -i {WORK}/opener/{ph}/%04d.png -c:v libx264 -crf 17 -pix_fmt yuv420p -r {FPS} {WORK}/{ph}.mp4')
last = sorted(os.listdir(f'{WORK}/opener/intro'))[-1]
sh(f'ffmpeg -v error -y -loop 1 -framerate {FPS} -i {WORK}/opener/intro/{last} -framerate {FPS} -i {P}/%04d.png -filter_complex "[0:v][1:v]overlay={box["x"]}:{box["y"]}:format=rgb:shortest=1,format=yuv420p" -frames:v {N} -r {FPS} -c:v libx264 -crf 17 {WORK}/phone.mp4')
open(f'{WORK}/list.txt', 'w').write(''.join(f"file '{WORK}/{x}.mp4'\n" for x in ('intro', 'phone', 'outro')))
sh(f'ffmpeg -v error -y -f concat -safe 0 -i {WORK}/list.txt -c copy {WORK}/silent.mp4')
cnt = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {WORK}/silent.mp4').strip().split()[0])
TOT = cnt / FPS; PH0 = nI / FPS   # film second where the phone footage starts
L(f'§FILM_FRAMES intro={nI} phone={N} outro={nO} planned={nI + N + nO} counted={cnt} seconds={TOT:.2f} {"OK" if cnt == nI + N + nO else "MISMATCH"}')
# ── D. cues from the take (page clock) ──
lines = json.load(open(f'{TAKE}/take_lines.json')); cues = []   # (film_s, kind, text, dur)
for l in lines:
    mm = re.match(r'§FILM_TTS start (".*") dur=([\d.]+)', l['text'])
    if mm: cues.append((PH0 + l['t'], 'app', json.loads(mm.group(1)), float(mm.group(2))))
for ln in open(f'{TAKE}/take.log'):
    mm = re.match(r't=([\d.]+) §FILM_WORKER say (".*") dur=([\d.]+)', ln)
    if mm: cues.append((PH0 + float(mm.group(1)), 'worker', json.loads(mm.group(2)), float(mm.group(3))))
keys = [(PH0 + float(a), json.loads(b)) for a, b in re.findall(r't=([\d.]+) §FILM_KEY i=\d+ char=(".*")', log)]
cues.sort()
# the picture can lag the app's call: software GL draws the 3-D highlight ~1-2 s after the app says "Showing N slabs" (the viewer's own §FPS_MODE mean=<ms per frame> at that moment says so; a phone with a GPU draws it in ms).
# The audio of that line (and everything after it) is moved to the first take frame that SHOWS the slabs lit (a yellow mass in the phone), measured here, never guessed.
def yellow(path):
    f = np.asarray(__import__('PIL.Image', fromlist=['Image']).open(path).convert('RGB'), dtype=np.int16); return int(((f[..., 0] > 170) & (f[..., 1] > 170) & (f[..., 2] < 110)).sum())
ks = [i for i, c in enumerate(cues) if c[1] == 'app' and c[2].startswith('Showing')]
if ks:
    i0 = ks[0]; first_y = next((k for k in range(1, N + 1) if yellow(f'{P}/{k:04d}.png') > 3000), None)
    if first_y is None: L('§FILM_RETIME INCONCLUSIVE the slabs never show as lit in the footage'); sys.exit(1)
    shift = (PH0 + (first_y - 1) / FPS) - cues[i0][0]
    if shift > 0.05:
        L(f'§FILM_RETIME slabs lit in the picture at take frame {first_y} ({(first_y - 1) / FPS:.2f}s) vs the app line at {cues[i0][0] - PH0:.2f}s -> audio of "Showing" and later cues moved +{shift:.2f}s (render latency of software GL)')
        cues = cues[:i0] + [(t + shift, k_, x, d) for (t, k_, x, d) in cues[i0:]]
    drop = [c for c in cues[i0 + 1:] if c[0] + (json.load(open(f'{VOX}/durations.json'))[c[2] if c[1] == 'app' else 'worker:' + c[2]]) > PH0 + fsec - 0.3]
    for c in drop: L(f'§FILM_RETIME dropped {c[1]} cue "{c[2]}" at {c[0]:.2f}s (it would run into the end of the phone footage / the zoom-out)'); cues.remove(c)
clips = json.load(open(f'{VOX}/clips.json')); dur = json.load(open(f'{VOX}/durations.json'))
for t, kind, txt, d in cues:
    real = dur[txt if kind == 'app' else 'worker:' + txt]
    L(f'§FILM_CUES {kind} t={t:.2f}s end={t + real:.2f}s clip={real:.3f}s (take used {d:.3f}s) {"OK" if abs(real - d) < 0.01 and t + real <= PH0 + fsec else "WRONG"} {json.dumps(txt)}')
[L(f'§FILM_KEYT {k[0]:.3f}') for k in keys]; L(f'§FILM_CUES keys n={len(keys)} first={keys[0][0]:.2f}s last={keys[-1][0]:.2f}s' if keys else '§FILM_CUES keys n=0 INCONCLUSIVE')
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
for j, (t, ch) in enumerate(keys): put(kb, kc[7 if ch == ' ' else 1 + (j * 5) % 6] * (0.8 + 0.2 * rnd.random()), t - 0.01)
# music bed: a soft synthesized pad (A minor), under everything, out at the end
tt = np.arange(total) / SR; pad = np.zeros(total)
for f, a_ in ((110.0, 1.0), (164.81, .7), (220.0, .6), (261.63, .45), (329.63, .35)):
    for dt in (-0.7, 0.7): pad += a_ * np.sin(2 * np.pi * (f + dt) * tt + f) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * tt + f))
pad = (pad / np.abs(pad).max()).astype(np.float32); pad *= np.clip(tt / 1.5, 0, 1) * np.clip((TOT - tt) / 2.0, 0, 1)
duck = 1 - 0.7 * np.clip((tt - PH0) / 0.6, 0, 1) * np.clip((PH0 + fsec - tt) / 0.6, 0, 1); pad *= duck   # the bed ducks to 30 % while the phone footage + voices play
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
Style: Worker,DejaVu Sans,58,&H00FFFFFF,&H00B8A89A,&H00201208,&H80000000,-1,0,0,0,100,100,0,0,1,4,1,4,70,1250,0,1
Style: Phone,DejaVu Sans,58,&H00FFFFFF,&H00B8A89A,&H00201208,&H80000000,-1,0,0,0,100,100,0,0,1,4,1,4,1250,70,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
ev = []; texts = []
nxt = {}
for i, (t, kind, txt, d) in enumerate(cues): nxt[i] = min([c[0] for c in cues[i + 1:] if c[1] == kind] + [1e9])
for i, (t, kind, txt, d) in enumerate(cues):
    real = dur[txt if kind == 'app' else 'worker:' + txt]; words = txt.split(); wt = [max(1, len(w)) for w in words]; tot = sum(wt)
    ks = ''.join(f'{{\\k{max(1, int(round(real * 100 * w / tot)))}}}{wd} ' for w, wd in zip(wt, words)).strip()
    lab = ('{\\fs34\\c&H7A6BFF&}SITE WORKER' if kind == 'worker' else '{\\fs34\\c&HFCD37D&}THE PHONE') + '{\\r}\\N'
    ev.append(f'Dialogue: 0,{ts(t)},{ts(min(t + real + 0.45, nxt[i]))},{"Worker" if kind == "worker" else "Phone"},,0,0,0,,{lab}{ks}'); texts.append(txt)
open(f'{WORK}/captions.ass', 'w').write(head + '\n'.join(ev) + '\n'); json.dump(texts, open(f'{WORK}/caption_texts.json', 'w'))
L(f'§FILM_CAPTIONS events={len(ev)}')
# ── G. mux ──
if os.path.exists(OUT): L(f'§FILM_BUILD refuses to overwrite {OUT}'); sys.exit(1)
sh(f'ffmpeg -v error -y -i {WORK}/silent.mp4 -i {WORK}/audio.wav -vf "ass={WORK}/captions.ass" -map 0:v -map 1:a -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -r {FPS} -c:a aac -b:a 192k -shortest {OUT}')
fr = int(sh(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {OUT}').strip().split()[0])
dd = sh(f'ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of default=nw=1 {OUT}').split()
L(f'§FILM_OUT {OUT} frames={fr} planned={cnt} {"OK" if fr == cnt else "MISMATCH"} {" ".join(dd)}')
