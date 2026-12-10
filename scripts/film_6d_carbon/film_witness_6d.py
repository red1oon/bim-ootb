# ⚠ DO NOT REMOVE — Scope: the film's own witness for "Whole-life carbon (6D)" (prompts/FILM_6D_CARBON.md "Film checks"). READ ITS OUTPUT; the exit code is not evidence.
# Issues it proves or disproves: F1 the film has exactly the planned frames · D1 every beat <= 6.0 s · D2 ONE sentence per beat · P1 the presenter picture IS the
#   owner's clip (and not the other clip) · P2 the presenter audio IS the clip's · T1 nothing left the machine in the take · A1 each beat's words are heard inside
#   that beat (faster-whisper small.en, CPU) · E decode errors 0 · L levels. Prints INCONCLUSIVE when a check judged nothing.
# Run: <venv>/python film_witness_6d.py <film.mp4> <workDir> <takeDir>
import sys, os, re, json, subprocess
import numpy as np, soundfile as sf
from PIL import Image
OUT, WORK, TAKE = sys.argv[1:4]; LY = json.load(open(f'{WORK}/layout.json')); FPS = LY['FPS']
judged = fail = 0
def chk(ok, tag, d=''):
    global judged, fail
    judged += 1; fail += (not ok); print(('  PASS ' if ok else '  FAIL ') + tag + (' — ' + d if d else ''), flush=True)
def run(c): return subprocess.run(c, shell=True, capture_output=True, text=True)
cnt = int(run(f'ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 {OUT}').stdout.split()[0])
plan = LY['OP_N'] + LY['N'] + LY['INV_N'] + LY['CL_N']; chk(cnt == plan, 'F1 frames counted == planned', f'{cnt} vs {plan} = {cnt / FPS:.2f}s')
bs = LY['beats']; chk(len(bs) > 0 and all(b['frames'] <= 6.0 * FPS for b in bs), 'D1 every beat <= 6.0 s', ' '.join(f'{b["n"]}:{b["frames"] / FPS:.2f}' for b in bs))
one = [b['n'] for b in bs if len([x for x in re.split(r'(?<=[.?!;])\s+', b['s'].strip()) if x]) != 1 and ';' not in b['s']]
semi = [b['n'] for b in bs if ';' in b['s']]
chk(not one, 'D2 one sentence per beat', ('two-clause sentences joined by ";" (one sentence): ' + str(semi)) if semi else '')
between = (LY['N'] + LY['INV_N']) / FPS; chk(90 <= between <= 150, 'S between the presenter clips 90-150 s', f'{between:.1f}s')
# P1 presenter picture
def frame(t):
    p = f'{WORK}/_wf.png'; run(f'ffmpeg -v error -y -ss {t:.3f} -i {OUT} -frames:v 1 {p}'); return np.asarray(Image.open(p).convert('RGB'), np.float32)
def clipf(clip, j):
    p = f'{WORK}/_wc.png'; run(f'ffmpeg -v error -y -i "{clip}" -vf "fps={FPS},select=eq(n\\,{j}),scale={LY["PW"]}:{LY["PH"]}" -frames:v 1 {p}'); return np.asarray(Image.open(p).convert('RGB'), np.float32)
x, y, w, h = LY['PX'], LY['PY'], LY['PW'], LY['PH']
for key, base in (('open', 0), ('close', LY['OP_N'] + LY['N'] + LY['INV_N'])):
    other = 'close' if key == 'open' else 'open'; mads = []; oth = []
    for j in (20, LY['pres'][key]['n'] // 2, LY['pres'][key]['n'] - 20):
        fi = base + LY['HOLD'] + j; im = frame((fi + 0.5) / FPS)[y + 20:y + h - 20, x + 20:x + w - 20]
        mads.append(float(np.abs(im - clipf(LY['pres'][key]['clip'], j)[20:-20, 20:-20]).mean())); oth.append(float(np.abs(im - clipf(LY['pres'][other]['clip'], min(j, LY['pres'][other]['n'] - 1))[20:-20, 20:-20]).mean()))
    chk(max(mads) < 8 and min(oth) > max(mads) * 2, f'P1 presenter {key} picture == its clip', f'MAD {max(mads):.2f} (other clip {min(oth):.2f})')
# P2 presenter audio
run(f'ffmpeg -v error -y -i {OUT} -vn -ac 1 -ar 16000 {WORK}/_film16.wav'); fa, _ = sf.read(f'{WORK}/_film16.wav', dtype='float32')
for (s0, s1), key in zip(LY['spans'], ('open', 'close')):
    run(f'ffmpeg -v error -y -i "{LY["pres"][key]["clip"]}" -vn -ac 1 -ar 16000 {WORK}/_c16.wav'); ca, _ = sf.read(f'{WORK}/_c16.wav', dtype='float32')
    best = (-1, 0)   # the AAC encoder delays the track by a few ms (priming): search a lag of +-0.2 s and report it
    for lag in range(-3200, 3201, 16):
        a0 = int(s0 * 16000) + lag; seg = fa[a0:a0 + len(ca)]; n = min(len(seg), len(ca))
        if n < 16000: continue
        r = float(np.corrcoef(seg[:n], ca[:n])[0, 1]); best = max(best, (r, lag))
    chk(best[0] > 0.9, f'P2 presenter {key} audio == its clip', f'correlation {best[0]:.3f} at lag {best[1] / 16:.1f} ms')
tl = open(f'{TAKE}/take.log').read(); m = re.search(r'§FILM_REQUESTS outside=(\d+)', tl); chk(bool(m) and m.group(1) == '0', 'T1 outside requests in the take == 0', m.group(0) if m else 'no count line')
e = run(f'ffmpeg -v error -i {OUT} -f null -'); chk(e.stderr.strip() == '', 'E decode errors 0', e.stderr.strip()[:200])
bl = open(f'{WORK}/build.log').read(); lv = re.search(r'§FILM_LEVELS .*', bl); chk(bool(lv) and lv.group(0).endswith('OK'), 'L levels', lv.group(0) if lv else 'none')
# A1 ASR: two key words of each beat, heard inside that beat
from faster_whisper import WhisperModel
wm = WhisperModel('small.en', device='cpu', compute_type='int8'); segs, _ = wm.transcribe(fa, word_timestamps=True, beam_size=5)   # samples, not a path: this venv's PyAV rejects the path call
words = [(wd.start, wd.end, re.sub(r'[^a-z0-9]', '', wd.word.lower())) for s in segs for wd in s.words]
STOP = set('the and its from must their every never your into does that with what this there until says shown apart cover still'.split())
miss = []
for b in bs:
    t0 = LY['B0'] + b['f0'] / FPS; t1 = t0 + b['frames'] / FPS
    keys = sorted({re.sub(r'[^a-z0-9]', '', w.lower()) for w in b['s'].split() if 'ÖKO' not in w.upper() and not re.search(r'\d', w)} - STOP, key=len, reverse=True)[:2]
    heard = ''.join(wd for s_, e_, wd in words if s_ >= t0 - 0.3 and e_ <= t1 + 0.3)   # joined: the recogniser splits hyphenated words ("whole life", "life cycle")
    got = [k for k in keys if k in heard]; print(f'    §ASR beat {b["n"]} keys={keys} heard={got}')
    if len(got) < len(keys): miss.append(b['n'])
chk(not miss, 'A1 each beat\'s key words heard inside the beat', f'missing in beats {miss}' if miss else f'{len(bs)} beats')
print(f'§FILM_WITNESS judged={judged} fail={fail} verdict=' + ('INCONCLUSIVE' if judged == 0 else 'PASS' if fail == 0 else 'FAIL'))
