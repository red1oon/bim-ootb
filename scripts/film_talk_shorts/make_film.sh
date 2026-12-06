#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — Scope: run order of the film (prompts/FILM_NL_TALKBOX.md PART 6). READ every log after every step; an exit code is not evidence.
# Needs: this bim-ootb checkout (a frozen worktree of origin/main) + erp/ad_seed.db and the HHS db (from ~/bim-ootb when this checkout holds none), the Kokoro venv, ffmpeg, faster-whisper (medium.en). CPU only: software GL, never headed.
# Run: make_film.sh <M|A|B> <scratchDir> <out.mp4>      M = the one film (take_main.js); A / B = the two superseded shorts. Scratch under /tmp/claude-1000/...; the film is never committed. REBUILD=1 reuses the take + voices.
set -uo pipefail
D=$(cd "$(dirname "$0")" && pwd); E=$D/../film_erp_talk_desktop; F=$1; W=$2; OUT=$3; PY=$HOME/.local/share/film_narration/venv/bin/python; mkdir -p "$W"; TAKE=take_$(echo "$F" | tr A-Z a-z).js; [ "$F" = M ] && TAKE=take_main.js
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
  [ -s "$W/voices/durations.json" ] || { node "$D/$TAKE" "$W/take_a" > "$W/take_a.run" 2>&1; $PY "$E/voices.py" "$W/take_a/take.log" "$W/voices" | tee "$W/voices.log"; }   # PASS 1: estimated lengths → which lines the app and the person say → the two Kokoro voices (person am_michael, app af_heart)
  $PY "$E/tone_check.py" "$W/voices" | tee "$W/tone_check.log" || echo "§TONE_CHECK not PASS above: read it"
  n=0; until node "$D/$TAKE" "$W/take" "$W/voices/durations.json" > "$W/take.run" 2>&1 && covered "$W/take/take.log" "$W/voices"; do     # PASS 2 with the real lengths; repeated until the take is accepted AND every line it spoke has a voiced clip
    n=$((n+1)); echo "§FILM_TAKE not accepted (rejected take or a line without a clip) — taking again ($n)"; [ $n -ge 6 ] && exit 3
    if ! covered "$W/take/take.log" "$W/voices" >/dev/null 2>&1 && [ -s "$W/take/take.log" ] && ! grep -q "TAKE REJECTED" "$W/take/take.log"; then $PY "$E/voices.py" "$W/take/take.log" "$W/voices" | tee "$W/voices.log"; fi
  done
fi
$PY "$D/build.py" "$F" "$W/take" "$W/voices" "$W/work" "$OUT" | tee "$W/build.log" || exit 4
$PY "$D/film_witness.py" "$F" "$OUT" "$W/work" "$W/take" | tee "$W/film_witness.log"
python3 "$D/facts_check.py" "$F" "$W/take/take.log" "$W/work/caption_texts.json" | tee "$W/facts_check.log"
$PY "$D/asr_check.py" "$OUT" "$W/work/build.log" | tee "$W/asr_check.log"
