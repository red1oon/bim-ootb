#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — Scope: run order of the film "Talk to the ERP" v4 (prompts/FILM_NL_TALKBOX.md PART 4 STORYBOARD v4 / RESULT v4). READ every log after every step; an exit code is not evidence.
# Needs: this bim-ootb checkout + erp/ad_seed.db (from ~/bim-ootb/erp/ when this checkout holds a pointer stub), the Kokoro venv, ffmpeg. CPU only: software GL, no GPU flags.
# Run: make_film.sh <scratchDir> <out.mp4>      (scratch under /tmp/claude-1000/...; the film is never committed)
set -euo pipefail
D=$(cd "$(dirname "$0")" && pwd); W=$1; OUT=$2; PY=$HOME/.local/share/film_narration/venv/bin/python; mkdir -p "$W"
node "$D/take.js" "$W/take_a" > "$W/take_a.run" 2>&1 || true                      # PASS 1: estimated utterance lengths → reads which lines the ERP and the worker say
$PY "$D/voices.py" "$W/take_a/take.log" "$W/voices" | tee "$W/voices.log"          # the two Kokoro voices; durations.json = each clip's real length
$PY "$D/tone_check.py" "$W/voices" | tee "$W/tone_check.log"                       # v4: an independent (Praat) judge of the yes/no-question rise; voices.py's own metric can miss a rise on a voiceless tail
until node "$D/take.js" "$W/take" "$W/voices/durations.json" > "$W/take.run" 2>&1; do echo "§FILM_TAKE rejected (a worker reply outside the walk's pause) — taking again"; done   # PASS 2
$PY "$D/build.py" "$W/take" "$W/voices" "$W/work" "$OUT" | tee "$W/build.log"
$PY "$D/film_witness.py" "$OUT" "$W/work" "$W/take" | tee "$W/film_witness.log"
python3 "$D/facts_check.py" "$W/take/take.log" "$W/work/caption_texts.json" "$D/build.py" | tee "$W/facts_check.log"
$PY "$D/asr_check.py" "$OUT" "$W/work/build.log" | tee "$W/asr_check.log"
