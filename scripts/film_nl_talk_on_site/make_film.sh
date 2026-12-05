#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — Scope: run order of the film "NL Talk on site" (prompts/FILM_NL_TALKBOX.md PART 3). READ every log after every step; an exit code is not evidence.
# Needs: a bim-ootb checkout (this worktree) + the building DB in ~/bim-ootb/viewer/buildings (HHS_Office_Federated_extracted.db), the Kokoro venv, ffmpeg. CPU only: software GL, no GPU flags.
# Run: make_film.sh <scratchDir> <out.mp4>      (scratch under /tmp/claude-1000/...; the film is never committed)
set -euo pipefail
D=$(cd "$(dirname "$0")" && pwd); W=$1; OUT=$2; PY=$HOME/.local/share/film_narration/venv/bin/python; mkdir -p "$W"
node "$D/take.js" "$W/take_a" > "$W/take_a.run" 2>&1 || true                      # PASS 1: estimated utterance lengths → reads which lines the app and the worker say
$PY "$D/voices.py" "$W/take_a/take.log" "$W/voices" | tee "$W/voices.log"          # the two Kokoro voices; durations.json = each clip's real length
until node "$D/take.js" "$W/take" "$W/voices/durations.json" > "$W/take.run" 2>&1; do echo "§FILM_TAKE rejected (worker reply outside the app's pause) — taking again"; done   # PASS 2: utterances last as long as the clips
$PY "$D/build.py" "$W/take" "$W/voices" "$W/work" "$OUT" | tee "$W/build.log"
$PY "$D/film_witness.py" "$OUT" "$W/work" "$W/take" | tee "$W/film_witness.log"
python3 "$D/facts_check.py" "$W/take/take.log" "$W/work/caption_texts.json" "$D/opener.html" | tee "$W/facts_check.log"
$PY "$D/asr_check.py" "$OUT" "$W/work/build.log" | tee "$W/asr_check.log"
