#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — Scope: run order of the film "Walk There" (prompts/FILM_NL_TALKBOX.md PART 8). READ every log after every step; an exit code is not evidence.
# Needs: OOTB=<a FROZEN worktree of origin/main> exported (the take serves it); the HHS db (from ~/bim-ootb when that checkout holds none), the HHS db (from ~/bim-ootb when this checkout holds none), the Kokoro venv, ffmpeg, tesseract, faster-whisper (medium.en). CPU only: software GL, never headed.
# Shares scripts/film_talk_shorts (common.js, facts_check.py, asr_check.py, film_cfg.py) and scripts/film_erp_talk_desktop (voices.py, tone_check.py). The intro clip is ~/Videos/film_assets/Talk_intro_worker_to_specs_7s.mp4.
# Run: make_film_walk.sh <scratchDir> <out.mp4>      REBUILD=1 reuses the take + voices (a new build only).
set -uo pipefail
D=$(cd "$(dirname "$0")" && pwd); T=$D/../film_talk_shorts; E=$D/../film_erp_talk_desktop; W=$1; OUT=$2; PY=$HOME/.local/share/film_narration/venv/bin/python; mkdir -p "$W"
covered() { $PY - "$1" "$2" <<'PYEOF'
import sys, re, json
log = open(sys.argv[1]).read(); clips = json.load(open(sys.argv[2] + '/clips.json')); miss = []
for m in re.finditer(r'§FILM_TTS start (".*") dur=', log):
    t = json.loads(m.group(1)); (t in clips['app']) or miss.append(('app', t))
for m in re.finditer(r'§FILM_WORKER say (".*") dur=', log):
    t = json.loads(m.group(1)); (t in clips['worker']) or miss.append(('worker', t))
print('§FILM_COVER missing voice clips: ' + json.dumps(sorted(set(miss)))); sys.exit(1 if miss else 0)
PYEOF
}
if [ -z "${REBUILD:-}" ]; then
  [ -s "$W/voices/durations.json" ] || { node "$D/take_walk.js" "$W/take_a" > "$W/take_a.run" 2>&1; $PY "$E/voices.py" "$W/take_a/take.log" "$W/voices" | tee "$W/voices.log"; }   # PASS 1: estimated lengths -> which lines the app and the person say -> the two Kokoro voices (person am_michael, app af_heart)
  $PY "$E/tone_check.py" "$W/voices" | tee "$W/tone_check.log" || echo "§TONE_CHECK not PASS above: read it"
  n=0; until node "$D/take_walk.js" "$W/take" "$W/voices/durations.json" > "$W/take.run" 2>&1 && covered "$W/take/take.log" "$W/voices"; do
    n=$((n+1)); echo "§FILM_TAKE not accepted (rejected take or a line without a clip) - taking again ($n)"; [ $n -ge 6 ] && exit 3
    if ! covered "$W/take/take.log" "$W/voices" >/dev/null 2>&1 && [ -s "$W/take/take.log" ] && ! grep -q "TAKE REJECTED" "$W/take/take.log"; then $PY "$E/voices.py" "$W/take/take.log" "$W/voices" | tee "$W/voices.log"; fi
  done
fi
node "$D/offline_control.js" "$W/offline_control.log"
$PY "$D/build_walk.py" "$W/take" "$W/voices" "$W/work" "$OUT" | tee "$W/build.log" || exit 4
$PY "$D/film_witness_walk.py" "$OUT" "$W/work" "$W/take" "$W/offline_control.log" | tee "$W/film_witness.log"
python3 "$T/facts_check.py" W "$W/take/take.log" "$W/work/caption_texts.json" | tee "$W/facts_check.log"
$PY "$T/asr_check.py" "$OUT" "$W/work/build.log" | tee "$W/asr_check.log"
