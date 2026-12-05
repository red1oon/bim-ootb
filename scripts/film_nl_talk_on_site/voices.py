# ⚠ DO NOT REMOVE — Scope: the two voices of the film "NL Talk on site". Spec: prompts/FILM_NL_TALKBOX.md PART 3 + bim-compiler prompts/FILM_NARRATION.md ▶ PLAYBOOK (Kokoro, local, no API).
#   WORKER = am_michael (the site worker, says "no" / "yes" / the exact request), APP = af_heart (STAND-IN for the phone's own on-device voice — a headless take cannot record that one; said on the end card).
#   Every text voiced here is read from the take log (§FILM_TTS start "<app line>" and §FILM_WORKER say "<word>") — nothing is authored here. READ THE LOG after every run (§VOX / §NARR_TONE / §VOX_CLIP).
# Run: <venv>/python voices.py <take.log> <outDir>   → <outDir>/app_N.wav, worker_N.wav, durations.json  ({"<app line>": s, "worker:<word>": s})
import sys, re, json, os, numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
from kokoro_onnx import Kokoro
K = os.path.expanduser('~/.local/share/film_narration/kokoro/'); SR = 24000
APP_V, WORKER_V = 'af_heart', 'am_michael'; RISE_ST, RISE_SPAN = 5.0, 0.6   # the playbook's yes/no-question rise (Kokoro ends every question falling)
k = Kokoro(K + 'kokoro-v1.0.onnx', K + 'voices-v1.0.bin')
def trim(a, pad=0.06):
    n = len(a)
    while n > 0 and abs(a[n - 1]) < 0.01: n -= 1
    s = 0
    while s < n and abs(a[s]) < 0.01: s += 1
    return a[max(0, s - int(0.03 * SR)):min(len(a), n + int(pad * SR))]
def f0(a):
    w = int(0.04 * SR); out = []
    for o in range(0, len(a) - w, w // 2):
        x = a[o:o + w] - a[o:o + w].mean()
        if np.sqrt((x * x).mean()) < 0.02: continue
        c = np.correlate(x, x, 'full')[w - 1:]; c /= c[0] + 1e-9
        lo, hi = SR // 400, SR // 70; seg = c[lo:hi]; m = seg.max()
        if m < 0.5: continue
        for j in range(1, len(seg) - 1):
            if seg[j] >= 0.85 * m and seg[j] >= seg[j - 1] and seg[j] >= seg[j + 1]: break
        out.append(SR / (lo + j))
    return np.array(out)
def end_delta(p):
    n = max(2, len(p) // 4); return 12 * np.log2(np.median(p[-n:]) / np.median(p[:-n]))
def qrise(a, st):
    s = parselmouth.Sound(a.astype(np.float64), SR); man = call(s, 'To Manipulation', 0.01, 75, 400); pt = call(man, 'Extract pitch tier'); n = call(pt, 'Get number of points')
    if n < 4: return a, False
    ts = [call(pt, 'Get time from index', i) for i in range(1, n + 1)]; fs = [call(pt, 'Get value at index', i) for i in range(1, n + 1)]
    tend = ts[-1]; t0 = tend - RISE_SPAN; fref = fs[next((i for i, t in enumerate(ts) if t >= t0), 0)]
    call(pt, 'Remove points between', t0, tend + 1)
    for q in range(11):
        u = q / 10; call(pt, 'Add point', t0 + u * (tend - t0), fref * 2 ** (st * u * u * (3 - 2 * u) / 12))
    call([pt, man], 'Replace pitch tier'); b = np.asarray(call(man, 'Get resynthesis (overlap-add)').values[0], np.float32)
    return b[:len(a)], True
lines = [{'text': re.sub(r'^t=\S+ ', '', x.rstrip('\n'))} for x in open(sys.argv[1])]; out = sys.argv[2]; os.makedirs(out, exist_ok=True)
app = []; worker = []
for l in lines:
    m = re.match(r'§FILM_TTS start (".*") dur=', l['text'])
    if m and json.loads(m.group(1)) not in app: app.append(json.loads(m.group(1)))
    m = re.match(r'§FILM_WORKER say (".*") dur=', l['text'])
    if m and json.loads(m.group(1)) not in worker: worker.append(json.loads(m.group(1)))
print(f'§VOX app={APP_V} worker={WORKER_V} app_lines={len(app)} worker_words={len(worker)}', flush=True)
if not app or not worker: print('§VOX INCONCLUSIVE no lines read from the take log'); sys.exit(2)
dur = {}
for i, t in enumerate(app):
    a, _ = k.create(t, voice=APP_V, speed=1.0, lang='en-us'); a = trim(a); rose = 0; kind = 'YN' if t.endswith('?') else '.'
    if kind == 'YN':
        a0 = a; st = RISE_ST
        while True:
            a, ok = qrise(a0, st); p = f0(a)
            if len(p) < 6 or end_delta(p) >= 1.0 or st >= 11: break
            st += 3
        rose = st if ok else 0
    p = f0(a); d_ = end_delta(p) if len(p) >= 6 else float('nan')
    print(f'§NARR_TONE app#{i} {kind} rose={rose}st endDelta={d_:+.1f}st want={"rise" if kind == "YN" else "any"} {"OK" if kind != "YN" or d_ > 0 else "WRONG"} "{t}"', flush=True)
    sf.write(f'{out}/app_{i}.wav', a, SR); dur[t] = len(a) / SR; print(f'§VOX_CLIP app_{i}.wav {len(a) / SR:.3f}s "{t}"', flush=True)
for i, t in enumerate(worker):
    a, _ = k.create(t, voice=WORKER_V, speed=1.0, lang='en-us'); a = trim(a, 0.03)
    sf.write(f'{out}/worker_{i}.wav', a, SR); dur['worker:' + t] = len(a) / SR; print(f'§VOX_CLIP worker_{i}.wav {len(a) / SR:.3f}s "{t}"', flush=True)
json.dump(dur, open(f'{out}/durations.json', 'w'), indent=1); json.dump({'app': app, 'worker': worker}, open(f'{out}/clips.json', 'w'))
print(f'§VOX durations -> {out}/durations.json n={len(dur)}', flush=True)
