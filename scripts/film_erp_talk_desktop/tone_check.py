# ⚠ DO NOT REMOVE — Scope: an INDEPENDENT pitch judge for the yes/no-question rise of the ERP's voice (the ear is never the instrument). voices.py's own `end_delta` (autocorrelation on 40 ms frames) cannot see a rise
#   that sits on a voiceless tail ("...Requisitions?" read `endDelta=-0.0st WRONG` though the clip rises 163 -> 303 Hz); this reads the SAME wav files with Praat's pitch tracker (parselmouth) and judges the last 0.35 s
#   of voiced frames against the voiced frames before them. READ THE OUTPUT; INCONCLUSIVE when no question clip or too few voiced frames were judged.
# Run: <venv>/python tone_check.py <voicesDir>      (reads clips.json + app_N.wav written by voices.py)
import sys, json, numpy as np, soundfile as sf, parselmouth
V = sys.argv[1]; clips = json.load(open(f'{V}/clips.json'))['app']; judged = bad = 0
for i, t in enumerate(clips):
    if not t.endswith('?'): continue
    a, sr = sf.read(f'{V}/app_{i}.wav'); p = parselmouth.Sound(a.astype(np.float64), sr).to_pitch(time_step=0.02, pitch_floor=75, pitch_ceiling=400); f = p.selected_array['frequency']; x = p.xs(); dur = len(a) / sr
    v = [(xx, ff) for xx, ff in zip(x, f) if ff > 0]; tail = [ff for xx, ff in v if xx >= dur - 0.35]; head = [ff for xx, ff in v if xx < dur - 0.35]
    if len(tail) < 3 or len(head) < 6: print(f'§TONE_CHECK app#{i} INCONCLUSIVE voiced frames tail={len(tail)} head={len(head)} "{t}"'); judged += 1; bad += 1; continue
    d = 12 * np.log2(np.median(tail) / np.median(head)); ok = d > 1.0; judged += 1; bad += (not ok)
    print(f'§TONE_CHECK app#{i} YN praat tail_median={np.median(tail):.0f}Hz head_median={np.median(head):.0f}Hz delta={d:+.1f}st last_voiced={v[-1][1]:.0f}Hz want=rise {"OK" if ok else "WRONG"} "{t}"')
print(f'§TONE_CHECK questions judged={judged} wrong={bad} verdict=' + ('INCONCLUSIVE (no question clip)' if not judged else 'FAIL' if bad else 'PASS')); sys.exit(1 if bad or not judged else 0)
