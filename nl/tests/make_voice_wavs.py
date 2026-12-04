# ⚠ DO NOT REMOVE — makes the spoken test audio for nl/tests/witness_voice_vosk.js and probe_voice_audio.js (prompts/NL_VOICE.md). Local Kokoro TTS, no network, no paid call.
# usage: ~/.local/share/film_narration/venv/bin/python nl/tests/make_voice_wavs.py <phrases.json> <outdir>
# phrases.json = [{"term": "...", "prefix": "p"}] ; writes <outdir>/<prefix>NN.wav (16-bit mono, 0.6 s lead-in, 1.2 s tail). The WAVs are scratch: NEVER commit them.
import json, sys, wave, numpy as np
from kokoro_onnx import Kokoro
K = '/home/red1/.local/share/film_narration/kokoro/'
k = Kokoro(K + 'kokoro-v1.0.onnx', K + 'voices-v1.0.bin')
rows = json.load(open(sys.argv[1])); out = sys.argv[2]; cnt = {}
import os; os.makedirs(out, exist_ok=True)
for r in rows:
    pre = r.get('prefix', 'p'); i = cnt.get(pre, 0); cnt[pre] = i + 1
    a, sr = k.create(r['term'], voice='af_kore' if i % 2 == 0 else 'am_onyx', speed=1.0, lang='en-us')
    a = np.concatenate([np.zeros(int(sr * 0.6)), a, np.zeros(int(sr * 1.2))])
    with wave.open(f'{out}/{pre}{i:02d}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(a, -1, 1) * 32767).astype('<i2').tobytes())
    print(f'{out}/{pre}{i:02d}.wav', r['term'], flush=True)
