# ⚠ DO NOT REMOVE — Scope: the FACTS RULE witness of the two theme shorts. READ ITS OUTPUT: PASS / FAIL / INCONCLUSIVE, never PASS when it judged nothing.
# ISSUE THIS PROVES OR DISPROVES: a name, number or sentence that is spoken / captioned / written on the closing card but did NOT come from the take's own log (the storyboard's numbers are examples, not facts).
#   F1 provenance: every caption text is, word for word, a `§NL_VOICE say "<line>"` (the app) or a `§FILM_WORKER say "<words>"` (the person) of the take.
#   F2 numbers: every number in a caption occurs in a fact-bearing line of the take (§FIND_TALK ask/category/push/bar, §PROJ_PUSH).
#   F3 meaning: each app line is what the app's own § line says — "Here is the menu." needs `§FIND_TALK menu`; an offer's question is a `walk ask` item; "Say yes to run X" needs `confirm pending "X"`; an answer / category / push sentence is the quoted sentence of its own
#      §FIND_TALK line; every word the person says was understood by the app (`§NL_VOICE snap heard=.. -> "<term>"`, never null) or is a keyword (Menu, yes).
#   F4 forbidden words: none of the owner's banned words ("reset", "start over", "what can I say" — a voice package is changing them) and none of "first", "only", "AI inside" in a caption or card.
#   F5 closing card text == the strings film_cfg.py gives, and the guide link answers HTTP 200.
#   RED controls: a planted wrong number, a planted unknown offer, a planted unknown worker word and a planted banned word must each FAIL, else INCONCLUSIVE (a judge that cannot fail is not a witness).
# Run: python3 facts_check.py <A|B> <take.log> <caption_texts.json>
import sys, re, json, os, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import film_cfg
FILM = sys.argv[1]; log = open(sys.argv[2]).read().splitlines(); caps = json.load(open(sys.argv[3]))
js = lambda pat: [json.loads(m.group(1)) for l in log for m in [re.search(pat, l)] if m]
say = set(js(r'§NL_VOICE say (".*")$')); wsay = set(js(r'§FILM_WORKER say (".*") dur='))
walk = set(js(r'§NL_VOICE walk ask \d+/\d+ (".*")$')); pend = set(js(r'§NL_VOICE confirm pending (".*?")(?: |$)'))
snaps = {json.loads(m.group(1)).lower(): m.group(2) for l in log for m in [re.search(r'§NL_VOICE snap heard=(".*?") -> (null|".*")$', l)] if m}
quoted = set()
for l in log:
    if re.search(r'§FIND_TALK (ask|category|push) ', l):
        for m in re.finditer(r'"((?:[^"\\]|\\.)*)"', l.split(' -> ', 1)[-1]): quoted.add(json.loads('"' + m.group(1) + '"'))
fact_lines = [l for l in log if re.search(r'§FIND_TALK (ask|category|push|bar)|§PROJ_PUSH' + (r'|§FIND_TALK (clash open|list frame)' if FILM == 'W' else ''), l)]   # film W: the clash framings' own lines carry the numbers ("Clash 2 of 20")
framed = {(int(m.group(1)), int(m.group(2))) for l in log for m in [re.search(r'§FIND_TALK list frame \w+ id=\d+ pos=(\d+) of (\d+)', l)] if m}
opened = {json.loads(m.group(1)) for l in log for m in [re.search(r'§FIND_TALK clash open rows=\d+ framed=\d+ (".*")$', l)] if m}
MENU = any('§FIND_TALK menu' in l for l in log); KEYWORDS = {'menu', 'yes', 'no', 'next', 'more', 'repeat', 'back', 'stop', 'help', 'clear', 'thanks', 'louder', 'softer', 'off', 'close'}   # nl/voice.js VOCAB (the voice package, NL_VOICE Part D)
ROOT = os.environ.get('OOTB') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
FIXED = set()   # every string literal of the three source files that hold the app's fixed lines: a fixed line is a line of the code itself (and must still be a `§NL_VOICE say` of the take: F1)
for fn in ('nl/voice.js', 'viewer/find_talk.js', 'common/talk/talk_core.js'):
    try:
        for m in re.finditer(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"", open(os.path.join(ROOT, fn)).read()): FIXED.add((m.group(1) or m.group(2) or '').replace("\\'", "'"))
    except OSError: pass
BANNED = [r'\breset\b', r'\bstart over\b', r'what can i say', r'\bfirst\b', r'\bonly\b', r'\bAI inside\b']
if FILM == 'W': BANNED = [b for b in BANNED if b != r'\breset\b']   # film W: "reset" / "restart" are the owner's own words of the walk-there moment (NLP_GUIDED_CATEGORIES.md Step 1d); every other banned word stays
def nums(t): return re.findall(r'\d[\d,.]*\d|\d', t)
def judge(texts, label, quiet=False):
    bad = []; judged = 0
    def rep(ok, what, t, why):
        nonlocal judged; judged += 1
        if not quiet: print(f'§FILM_FACTCHECK {label} {what} in {t!r} {why if ok else "NOT IN THE TAKE"}')
        if not ok: bad.append((what, t))
    for t in texts:
        if FILM == 'W' and t.startswith('Do you want to') and t != 'Do you want to walk there?' and t in FIXED: rep(any(w.startswith('menu ') for w in walk), 'menu offer', t, 'a string literal of find_talk.js (the opening round) and a `walk ask "menu <id>"` item of the take'); continue
        if FILM == 'W':   # film W (Walk There): the clash framing, the walk-there offer and the route line are the app's own lines of THIS take
            if t == 'Do you want to walk there?': rep(t in FIXED and any(w.startswith('walk there ') for w in walk), 'offer', t, 'the app\'s own OFFER_LINE (a string literal of find_talk.js) and a `walk ask "walk there <row>"` item of the take'); continue
            m = re.match(r'^(?:.+?\. )?Clash (\d+) of (\d+): .+\.$', t)
            if m: rep(t in opened or (int(m.group(1)), int(m.group(2))) in framed, 'clash framing', t, 'a `§FIND_TALK clash open "<text>"` / `list frame ... pos=K of N` line of the take'); continue
            if t == 'Map to walk there is displayed. Are you ready?': rep(all(p in FIXED for p in ('Map to walk there is displayed.', 'Are you ready?')) and any('§FIND_TALK walk-there shown' in l for l in log), 'route line', t, 'two string literals of find_talk.js + `§FIND_TALK walk-there shown` in the take'); continue
        m = re.match(r'^Say (.+?)(, or another one on the screen)?\.$', t)   # the spoken choices line (help): 'Say A or B, or another one on the screen.' = the first names of the app's own list = items the walk offered in this take
        if m and not t.startswith('Say yes'):
            parts = m.group(1).split(' or '); rep(all(any(p.lower() == w.lower() for w in walk) for p in parts), f'choices line {parts!r}', t, 'each name is a `walk ask` item of the take'); continue
        if t in FIXED and t != 'Here is the menu.' and not t.startswith('Say yes to run') and not t.startswith('Do you want'): rep(True, 'fixed line', t, 'a string literal of nl/voice.js / find_talk.js / talk_core.js'); continue
        if t == 'Here is the menu.': rep(MENU, 'app line', t, '`§FIND_TALK menu` in the take'); continue
        m = re.match(r'^Say yes to run (.+)$', t)
        if m: rep(m.group(1) in pend, f'gate {m.group(1)!r}', t, 'a `confirm pending` of the take'); continue
        m = re.match(r'^Do you want to (?:ask: |)(.+)\?$', t) or re.match(r'^(.+)\?$', t)
        if m: rep(any(m.group(1).lower() == w.lower() for w in walk), f'offer {m.group(1)!r}', t, 'a `walk ask` item of the take'); continue
        rep(t in quoted, 'sentence', t, 'the quoted sentence of a §FIND_TALK ask / category / push line')
    return judged, bad
def judge_workers(words, label, quiet=False):
    bad = []
    for w in words:
        ok = w.lower() in KEYWORDS or (w.lower() in snaps and snaps[w.lower()] != 'null')
        if not quiet: print(f'§FILM_FACTCHECK {label} person says {w!r}: ' + ('a keyword' if w.lower() in KEYWORDS else 'understood by the app (snap)' if ok else 'NOT UNDERSTOOD / NOT IN THE TAKE'))
        if not ok: bad.append(w)
    return len(words), bad
print(f'§FILM_FACTCHECK film={FILM} take app_say_lines={len(say)} person_words={len(wsay)} walk_items={len(walk)} gates={len(pend)} quoted_sentences={len(quoted)} captions={len(caps)}')
INTRO = film_cfg.INTRO_LINE; print(f'§FILM_FACTCHECK exempt as the cartoon intro line (the clip\'s own audio, heard by the ASR check, never an app command): {INTRO!r}'); caps = [t for t in caps if t != INTRO]
PW = [w for _, w in film_cfg.PRES.values()]; print(f'§FILM_FACTCHECK exempt as the presenter\'s own words (the confirmed transcript, FILM_NARRATION.md): {len([t for t in caps if t in PW])} of {len(PW)} present'); pres_missing = [w for w in PW if w not in caps]; caps = [t for t in caps if t not in PW]
prov = [t for t in caps if t not in say and t not in wsay]; print(f'§FILM_FACTCHECK F1 provenance: {len(caps) - len(prov)}/{len(caps)} caption texts are a take line' + (f' — NOT FROM THE TAKE: {prov}' if prov else ''))
nn = [n for t in caps for n in nums(t)]; numbad = [n for n in nn if not any(re.search(r'(?<![\d,.])' + re.escape(n) + r'(?![\d])', l) for l in fact_lines)]
print(f'§FILM_FACTCHECK F2 numbers in the captions: {nn}' + (f' — NOT IN A FACT LINE: {numbad}' if numbad else ' — each is in a fact line of the take'))
j3, b3 = judge([t for t in caps if t in say], 'F3'); jw, bw = judge_workers(sorted(wsay), 'F3'); print(f'§FILM_FACTCHECK F3 judged={j3 + jw} not_in_take={len(b3) + len(bw)}')
CLOSE = film_cfg.closing(FILM); allt = caps + CLOSE + film_cfg.OPEN_CARD; ban = [(p, t) for p in BANNED for t in allt if re.search(p, t, re.I)]
print(f'§FILM_FACTCHECK F4 banned words in {len(allt)} texts: ' + (f'FOUND {ban}' if ban else 'none'))
exp = {'W': ['Walk There', 'User guide: https://red1oon.github.io/BIMCompiler/NLGuide/', 'Demo: HHS Office, the public sample building. Recorded with the network cut.', "Stand-ins: the device voice is Kokoro af_heart; the compass and the walking are simulated; the glasses are a stand-in adapter registered through the app's own seam, and the specs display is a mockup: there is no glasses device yet. The opening and closing speaker is the project's author."],
       'D': ['Augmented Display', 'User guide: https://red1oon.github.io/BIMCompiler/NLGuide/', 'Demo: HHS Office, the public sample building. Recorded with the network cut.', 'Stand-ins: the device voice is Kokoro af_heart; the compass and the walking are simulated; the specs display is a mockup, there is no glasses device yet.'],
       'A': ['Ask your building out loud', 'User guide: https://red1oon.github.io/BIMCompiler/NLGuide/', 'Demo: HHS Office, the public sample building.', "Voices: Kokoro, generated on this computer. The app's voice here is a stand-in for the device's own voice."],
       'M': ['From building to Project Order, by voice', 'User guide: https://red1oon.github.io/BIMCompiler/NLGuide/', 'Demo: HHS Office (the public sample building) and GardenWorld (the ERP demo tenant).', "Voices: Kokoro, generated on this computer. The app's voice here is a stand-in for the device's own voice."],
       'B': ['From building to Project Order, by voice', 'User guide: https://red1oon.github.io/BIMCompiler/NLGuide/', 'Demo: HHS Office (the public sample building) and GardenWorld (the ERP demo tenant).', "Voices: Kokoro, generated on this computer. The app's voice here is a stand-in for the device's own voice."]}[FILM]
http = 'unreachable'
try: http = urllib.request.urlopen(urllib.request.Request(film_cfg.GUIDE_URL, method='HEAD'), timeout=20).status
except Exception as e: http = 'error ' + str(e)[:60]
print(f'§FILM_FACTCHECK F5 closing card == the given strings: {CLOSE == exp} · guide link {film_cfg.GUIDE_URL} -> HTTP {http}')
r1 = judge(['There are 134 doors.'], 'RED', True)[1]; r2 = judge(['Do you want to ask: how many gizmos?'], 'RED', True)[1]; r3 = judge_workers(['banana'], 'RED', True)[1]
r4 = [t for t in ['Say reset to start over.'] if any(re.search(p, t, re.I) for p in BANNED)]; r5 = [n for n in ['9999999'] if not any(re.search(r'(?<![\d,.])' + n + r'(?![\d])', l) for l in fact_lines)]
for nm, r in (('planted answer "There are 134 doors."', r1), ('planted offer "how many gizmos"', r2), ('planted person word "banana"', r3), ('planted banned words', r4), ('planted number 9999999', r5)): print(f'§FILM_FACTCHECK RED control {nm}: {"FAILS as it must" if r else "NOT DETECTED"}')
red = bool(r1 and r2 and r3 and r4 and r5); judged = j3 + jw
if not caps or judged == 0: v = 'INCONCLUSIVE (nothing judged)'
elif not red: v = 'INCONCLUSIVE (red control not detected)'
elif prov or b3 or bw or numbad or ban or pres_missing or CLOSE != exp or http != 200: v = 'FAIL'
else: v = 'PASS'
print(f'§FILM_FACTCHECK verdict={v}'); sys.exit(0 if v == 'PASS' else 1)
