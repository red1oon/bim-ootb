#!/usr/bin/env python3
# ⚠ DO NOT REMOVE — makes the USER's spoken lines for the NL-tab Part 2 film (prompts/FILM_NL_TALKBOX.md PART 2) with local Kokoro (no network, no paid call). READ THE OUTPUT.
# usage: ~/.local/share/film_narration/venv/bin/python prompts/film_nl_voice_wavs.py <lines.json> <outdir> [voice]
# writes <outdir>/<id>.wav (16-bit mono 24 kHz, 0.5 s lead-in, 1.3 s tail: Vosk ends an utterance on silence) + prints §USER_WAV id dur_s speech_s. The WAVs are scratch: NEVER commit them.
import json, sys, os, wave, numpy as np
from kokoro_onnx import Kokoro
K = '/home/red1/.local/share/film_narration/kokoro/'
cfg = json.load(open(sys.argv[1])); out = sys.argv[2]; voice = sys.argv[3] if len(sys.argv) > 3 else cfg['voice']
os.makedirs(out, exist_ok=True)
k = Kokoro(K + 'kokoro-v1.0.onnx', K + 'voices-v1.0.bin')
man = {}
for r in cfg['lines']:
    a, sr = k.create(r['text'], voice=voice, speed=1.0, lang='en-gb')
    lead, tail = np.zeros(int(sr * 0.5)), np.zeros(int(sr * 1.3))
    x = np.concatenate([lead, a, tail])
    with wave.open(f"{out}/{r['id']}.wav", 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    thr = 0.02; nz = np.nonzero(np.abs(a) > thr)[0]; s0 = len(lead) / sr + (nz[0] / sr if len(nz) else 0); s1 = len(lead) / sr + (nz[-1] / sr if len(nz) else 0)
    man[r['id']] = {'dur_s': round(len(x) / sr, 3), 'speech_start_s': round(s0, 3), 'speech_end_s': round(s1, 3), 'text': r['text']}
    print(f"§USER_WAV {r['id']} voice={voice} dur_s={len(x)/sr:.2f} speech_s={len(a)/sr:.2f} text={r['text']!r}", flush=True)
json.dump(man, open(f'{out}/manifest.json', 'w'), indent=1)   # speech_end_s = the last sample above 0.02 (the recorder + the assembler keep narrators clear of it)
print('§USER_WAV manifest ' + out + '/manifest.json')
