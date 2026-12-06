#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — Scope: run order of one theme short (prompts/FILM_NL_TALKBOX.md PART 6). READ every log after every step; an exit code is not evidence.
# Needs: this bim-ootb checkout (frozen worktree of origin/main) + erp/ad_seed.db and the HHS db (from ~/bim-ootb when this checkout holds none), the Kokoro venv, ffmpeg, faster-whisper (medium.en). CPU only: software GL, never headed.
# Run: make_film.sh <A|B> <scratchDir> <out.mp4>      (scratch under /tmp/claude-1000/...; the film is never committed)
set -euo pipefail
D=$(cd "$(dirname "$0")" && pwd); E=$D/../film_erp_talk_desktop; F=$1; W=$2; OUT=$3; PY=$HOME/.local/share/film_narration/venv/bin/python; mkdir -p "$W"; TAKE=take_$(echo "$F" | tr 'A-Z' 'a-z').js
[ -s "$W/voices/durations.json" ] || node "$D/$TAKE" "$W/take_a" > "$W/take_a.run" 2>&1 || true                       # PASS 1: estimated utterance lengths → reads which lines the app and the person say
[ -s "$W/voices/durations.json" ] || $PY "$E/voices.py" "$W/take_a/take.log" "$W/voices" | tee "$W/voices.log"          # the two Kokoro voices (person am_michael, app af_heart); durations.json = each clip's real length
$PY "$E/tone_check.py" "$W/voices" | tee "$W/tone_check.log"                       # an independent (Praat) judge of the yes/no-question rise
n=0; until [ -n "${REBUILD:-}" ] || node "$D/$TAKE" "$W/take" "$W/voices/durations.json" > "$W/take.run" 2>&1; do n=$((n+1)); echo "§FILM_TAKE rejected (a reply outside the walk's pause or a page error) — taking again ($n)"; [ $n -ge 6 ] && exit 3; done   # PASS 2
$PY "$D/build.py" "$F" "$W/take" "$W/voices" "$W/work" "$OUT" | tee "$W/build.log"
$PY "$D/film_witness.py" "$F" "$OUT" "$W/work" "$W/take" | tee "$W/film_witness.log"
python3 "$D/facts_check.py" "$F" "$W/take/take.log" "$W/work/caption_texts.json" | tee "$W/facts_check.log"
$PY "$D/asr_check.py" "$OUT" "$W/work/build.log" | tee "$W/asr_check.log"
