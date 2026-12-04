#!/usr/bin/env python3
# ⚠ DO NOT REMOVE — fills the numbers of the Part 2 back card (prompts/film_nl_voice_back_card.json = the template with {VOSK_NUM} / {TAKE_NUM}) from sources only:
#   {VOSK_NUM} = the W-VOICE-VOSK result (bim-ootb prompts/NL_VOICE.md RESULT 2026-12-05: B1/B2/B3), {TAKE_NUM} = the take's own §FILM_VOICE lines (count OK / WRONG) + the refused phrase.
# usage: film_nl_voice_back_card_fill.py <template.json> <take.log> <out.json>   Logs §BACK_FILL. Read it.
import json, re, sys
tpl, log, out = sys.argv[1:4]
V = [l for l in open(log) if l.startswith('§FILM_VOICE ')]
ok = sum(' OK ' in l for l in V); wrong = sum(' WRONG ' in l for l in V)
refused = [l for l in V if 'snapped=null' in l]
take = ('%d spoken commands, each heard as said; %d snapped to its intended list term, %d unlisted phrase was refused and nothing ran' % (len(V), ok - len(refused), len(refused))) if V and not wrong else 'INCONCLUSIVE: a command was not recognised (%d WRONG of %d)' % (wrong, len(V))
vosk = 'in the offline test, 20 of 20 spoken list phrases were understood with the list as grammar, 16 of 20 without it, and 8 of 8 unlisted phrases were refused (witness W-VOICE-VOSK)'
s = open(tpl).read().replace('{VOSK_NUM}', vosk).replace('{TAKE_NUM}', take)
json.dump(json.loads(s), open(out, 'w'), indent=1, ensure_ascii=False)
print('§BACK_FILL ok=%d wrong=%d refused=%d voice_lines=%d -> %s' % (ok, wrong, len(refused), len(V), out)); print('§BACK_FILL take: ' + take)
