#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — Scope: run order of the film "Whole-life carbon (6D)" (prompts/FILM_6D_CARBON.md). READ every log after every step; an exit code is not evidence.
# Needs: OOTB=<frozen worktree of the feature branch feat/6d-wlc-carbon-pack> served at SERVE (its viewer/ + common/, and ../bld = the building DBs);
#   OEBD_CSV=<the official ÖKOBAUDAT 2024-III CSV>; BAD_CSV=<a copy with one byte changed>; the Kokoro venv; ffmpeg; faster-whisper. CPU only, headless.
# Run: make_film_6d.sh <runDir> <out.mp4>      REBUILD=1 reuses the take. The film is NEVER committed.
set -uo pipefail
D=$(cd "$(dirname "$0")" && pwd); R=$1; OUT=$2; PY=$HOME/.local/share/film_narration/venv/bin/python; mkdir -p "$R/work"
: "${OOTB:?}"; : "${OEBD_CSV:?}"; : "${BAD_CSV:?}"; [ -e "$OOTB/node_modules" ] || ln -s "$HOME/bim-ootb/node_modules" "$OOTB/node_modules"
(cd "$OOTB" && OEBD_CSV=$OEBD_CSV timeout 900 node viewer/tests/witness_6d_wlc.js > "$R/wit_6d_wlc.out" 2>&1); grep -a '§6D_WLC_VERDICT' "$R/wit_6d_wlc.out"
(cd "$OOTB" && timeout 900 node viewer/tests/witness_nlp_meshvolume.js > "$R/wit_meshvol.out" 2>&1); grep -a 'W-NLP-MESHVOL' "$R/wit_meshvol.out" | tail -1
if [ -z "${REBUILD:-}" ]; then node "$D/take_6d.js" "$R/take" > "$R/take.run" 2>&1; grep -E '§FILM_REQUESTS|§FILM_TAKE' "$R/take/take.log"; fi
python3 "$D/last_card.py" "$R" || exit 4
$PY "$D/build_6d.py" "$R/take" "$R/work" "$OUT" || exit 5
$PY "$D/film_witness_6d.py" "$OUT" "$R/work" "$R/take" | tee "$R/film_witness.log"
