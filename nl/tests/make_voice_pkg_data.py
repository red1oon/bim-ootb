# ⚠ DO NOT REMOVE — makes the synthetic test speech + the phoneme table for nl/tests/witness_voice_pkg_vosk.js (prompts/NL_VOICE.md Part D). Local Kokoro TTS + espeak-ng, no network, no paid call.
# usage: ~/.local/share/film_narration/venv/bin/python nl/tests/make_voice_pkg_data.py <items.json> <outdir> [phonemes.json]
# items.json = [{"id": "w_yes", "text": "yes", "voices": ["af_kore", ...]}]; writes <outdir>/<id>__<voice>.wav (16-bit mono, 0.6 s lead-in, 1.2 s tail). WAVs are scratch: NEVER commit them.
# phonemes.json (optional 3rd arg) = {text: espeak en-us IPA} for every distinct text in items.json (small, committed: nl/tests/data/voice_pkg_phonemes.json).
import json, sys, os, wave, numpy as np
import espeakng_loader
from phonemizer.backend import EspeakBackend
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
items = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
if len(sys.argv) > 3:
    b = EspeakBackend('en-us'); texts = sorted({i['text'] for i in items}); ph = b.phonemize(texts, strip=True)
    json.dump(dict(zip(texts, ph)), open(sys.argv[3], 'w'), indent=0, sort_keys=True); print('phonemes', len(texts), flush=True)
from kokoro_onnx import Kokoro
K = '/home/red1/.local/share/film_narration/kokoro/'
k = Kokoro(K + 'kokoro-v1.0.onnx', K + 'voices-v1.0.bin')
n = 0
for it in items:
    for v in it['voices']:
        f = f"{out}/{it['id']}__{v}.wav"
        if os.path.exists(f): continue
        a, sr = k.create(it['text'], voice=v, speed=1.0, lang='en-gb' if v[0] == 'b' else 'en-us')
        a = np.concatenate([np.zeros(int(sr * 0.6)), a, np.zeros(int(sr * 1.2))])
        with wave.open(f, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(a, -1, 1) * 32767).astype('<i2').tobytes())
        n += 1
print('wavs written', n, flush=True)
