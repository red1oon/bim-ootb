# ⚠ DO NOT REMOVE — Scope (theme shorts; same as film_erp_talk_desktop/asr_check.py, number / spelling normaliser extended): does the film's AUDIO say what its captions say? (a listen is not evidence; a local faster-whisper transcript of each voiced clip's window is). READ THE OUTPUT; INCONCLUSIVE if no window was judged.
# Run: <venv>/python asr_check.py <film.mp4> <build.log>
import sys, re, subprocess, numpy as np, json
from faster_whisper import WhisperModel
F, BL = sys.argv[1:3]; bl = open(BL).read(); SR = 16000
a = np.frombuffer(subprocess.run(f'ffmpeg -v error -i {F} -vn -ac 1 -ar {SR} -f f32le -', shell=True, capture_output=True).stdout, np.float32)
m = WhisperModel('medium.en', device='cpu', compute_type='int8')
def norm(t):
    t = t.lower().replace('&', ' and ').replace('-', ' ').replace('_', ' ').replace('#', ' '); t = re.sub(r'(?<=\d)[,.](?=\d{3}\b)', '', t)   # 1,505 / 3,011,829.51 -> digits run together; a decimal point is kept below
    t = re.sub(r'(?<=\d)\.(?=\d)', ' point ', t); t = re.sub(r'[^a-z0-9 ]', ' ', t); t = re.sub(r'\bshut down\b', 'shutdown', t); t = t.replace('storeys', 'stories').replace('favourites', 'favorites')   # spelling variants of the recogniser, not different words
    t = re.sub(r'\b(one|two|three|four|five)\b', lambda x: {'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5'}[x.group(1)], t); t = re.sub(r'\b(hash|number)\s+(?=\d)', '', t); return ' '.join(t.split())
ok = bad = 0
for kind, t, e, c, txt in re.findall(r'§FILM_CUES (app|worker) t=([\d.]+)s end=([\d.]+)s clip=([\d.]+)s .*? (".*")$', bl, re.M):
    t, c, txt = float(t), float(c), json.loads(txt); seg = a[int(max(0, t - 0.15) * SR):int((t + c + 0.15) * SR)]
    got = ' '.join(s.text for s in m.transcribe(seg, language='en', beam_size=5, without_timestamps=True)[0]); g, w = norm(got), norm(txt)
    # the recogniser may drop / add a filler on one-word clips: accept equality, or the wanted words contained in the heard text (the heard text may carry one extra word of the neighbour clip at the edge)
    hit = g == w or w in g or w.replace(' ', '') in g.replace(' ', '');   # a recogniser may glue two words ("run send" -> "RunSend"): compared without spaces too
    ok += hit; bad += (not hit)
    print(f'§FILM_ASR {kind} t={t:.2f}s want={txt!r} heard={got.strip()!r} {"OK" if hit else "MISMATCH"}')
print(f'§FILM_ASR windows={ok + bad} mismatch={bad} verdict=' + ('INCONCLUSIVE (no window judged)' if ok + bad == 0 else 'FAIL' if bad else 'PASS'))
