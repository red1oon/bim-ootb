# ⚠ DO NOT REMOVE — Scope: the FACTS RULE witness of the film "Talk to the ERP". READ ITS OUTPUT: PASS / FAIL / INCONCLUSIVE, never PASS when it judged nothing.
# ISSUE THIS PROVES OR DISPROVES: a name or number spoken / captioned / written on the end card that did NOT come from the take's own log (the storyboard's names are examples, not facts).
#   F1 provenance: every caption / spoken text is, word for word, a `§NL_VOICE say "<line>"` of the take (the ERP's voice) or a `§FILM_WORKER say "<word>"` (worker) — nothing authored.
#   F2 numbers: every number in captions + end card occurs in a fact-bearing line of the take ("CC BY 3.0", a licence name, is exempt and printed). This film's lines carry none: the line says how many it judged.
#   F3 names: the ERP's sentences are pulled apart and each NAME must be in the take — "X is a window/process/report." and "Do you want to open/new/run X?" and "Opening/New/Running X." → X is in the card text the How To box showed
#      (§FILM_FACT card1/card2) AND, for the asks, in the `walk ask` item; the worker's words are a name the ERP answered (`§ERP_TALK ask "<word>"`) or one of the walk / keyword words of nl/voice.js + erp/howto_talk.js
#      (yes no stop, Menu, shutdown); the end card's tenant name is in `§FILM_FACT tenant`.
#   RED controls: a planted unknown name, a planted unknown ask and a planted worker word must each FAIL, else INCONCLUSIVE (a judge that cannot fail is not a witness).
#   CARD TEXT (v2): the opening card (OPEN), the closing prior-art card (CREDITS) and NOTES are the owner's / the coordinator's words, verbatim — they are exempt from F1-F3 as card text, are printed as exempt, and
#   are compared with the strings the coordinator gave (EXPECTED below) so a card cannot drift; the tenant name in NOTES is still checked against `§FILM_FACT tenant`.
# Run: python3 facts_check.py <take.log> <caption_texts.json> <build.py>     (the card texts are read from build.py's OPEN / CREDITS / NOTES lines)
import sys, re, json, ast
log = open(sys.argv[1]).read().splitlines(); caps = json.load(open(sys.argv[2])); bsrc = open(sys.argv[3]).read()
OPEN = ast.literal_eval(re.search(r'^OPEN = (\[.*\])$', bsrc, re.M).group(1)); CREDITS = ast.literal_eval(re.search(r'^CREDITS = (\[.*\])$', bsrc, re.M).group(1)); COST = ast.literal_eval(re.search(r'^COST = (\[.*\])$', bsrc, re.M).group(1)); GUIDE = ast.literal_eval(re.search(r'^GUIDE = (\[.*\])$', bsrc, re.M).group(1)); NOTES = ast.literal_eval(re.search(r'^NOTES = (\[.*\])$', bsrc, re.M).group(1)); CARD = OPEN + CREDITS + COST + GUIDE + NOTES
EXPECTED_OPEN = ['CH 0 · ERP walks the talk', 'Open-source ERP you can talk to — speech on the device, no cloud AI.']
EXPECTED_CREDITS = ['Learned from:', '· SAP Joule — an ERP assistant you can ask by voice (cloud)', '· Odoo voice add-ons — browser speech to open apps and records', '· iDempiere context help — the place this ERP talks through', '· Honeywell Vocollect — voice-directed work, step by step', '· Amazon Alexa list design; W3C VoiceXML — spoken choices', '· Implicit confirmation in spoken dialogue systems (e.g. US 7,493,257)', "Ours is only the combination: the ERP's own help, its own menu, no AI model, speech on the device."]
EXPECTED_COST = ['What it costs:', '· ERP Talk: 221 lines of code, 10 KB, loaded with the page; the voice code loads on the first tap', '· The whole talk layer (understanding, voice, Talk): about 3,700 lines, 122 KB compressed', '· Speech in: on the device when the browser can (no download), else a one-time 41 MB offline model', "· Speech out: the device's own voice (no download)", '· On a phone (simulated, CPU slowed 4×): about 23 MB memory while open; 60 fps while listening']
EXPECTED_GUIDE = ['User guide: https://red1oon.github.io/BIMCompiler/NLGuide/']
EXEMPT = 'CC BY 3.0'; KEYWORDS = {'yes', 'no', 'stop', 'more', 'repeat', 'back', 'menu', 'shutdown', 'close all', 'start over', 'reset', 'what can i say'}
say = {json.loads(m.group(1)) for l in log for m in [re.search(r'§NL_VOICE say (".*")$', l)] if m}
wsay = {json.loads(m.group(1)) for l in log for m in [re.search(r'§FILM_WORKER say (".*") dur=', l)] if m}
asks = {json.loads(m.group(1)).lower() for l in log for m in [re.search(r'§ERP_TALK ask (".*") ->', l)] if m}
walk = [json.loads(m.group(1)) for l in log for m in [re.search(r'§NL_VOICE walk ask \d+/\d+ (".*")$', l)] if m]
cardtxt = ' '.join(json.loads(m.group(1)) for l in log for m in [re.search(r'§FILM_FACT (?:card1|card2|typed_card|card_pick|card_report) (".*")$', l)] if m)
tenant = ' '.join(json.loads(m.group(1)) for l in log for m in [re.search(r'§FILM_FACT tenant (".*")$', l)] if m)
fact_lines = [l for l in log if re.search(r'§NL_VOICE|§FILM_FACT|§ERP_TALK|§HELP_LINK', l)]
RESET = any('§ERP_TALK reset' in l for l in log)
_ff = [json.loads(m.group(1)) for l in log for m in [re.search(r'§FILM_FACT flat_first (\{.*\})$', l)] if m]; FLAT = _ff[0]['first'] if _ff else []; FLAT_LEAVES = bool(_ff and _ff[0].get('all_leaves'))
def nums(t): return re.findall(r'\d[\d,.]*\d|\d', t.replace(EXEMPT, ''))
WALKITEMS = [json.loads(m.group(1)) for l in log for m in [re.search(r'§NL_VOICE walk ask \d+/\d+ (".*")$', l)] if m]; MENU = any('§ERP_TALK menu' in l for l in log); ARMED = any('§ERP_TALK close armed' in l for l in log)
def judge(texts, label, quiet=False):
    bad = []; judged = 0
    def rep(ok, what, t, why):
        nonlocal judged; judged += 1
        if not quiet: print(f'§FILM_FACTCHECK {label} {what} in {t!r} {why if ok else "NOT IN THE TAKE"}')
        if not ok: bad.append((what, t))
    for t in texts:
        m = re.match(r'^(.+?): a (?:window|process|report|menu entry)\.$', t)
        if m: rep(m.group(1) in cardtxt, f'name {m.group(1)!r}', t, 'in the card the How To box showed'); continue
        m = re.match(r'^(?:Opening|New|Running) (.+)\.$', t)
        if m: rep(m.group(1) in cardtxt, f'name {m.group(1)!r}', t, 'in the card the How To box showed'); continue
        m = re.match(r'^Do you want to (?:open |run |create a new |ask: )(.+)\?$', t)
        if m: rep(m.group(1) in cardtxt and any(m.group(1) in w for w in WALKITEMS), f'ask name {m.group(1)!r}', t, 'in the card and in a walk ask'); continue
        m = re.match(r'^(Open|Run|New) (.+)\?$', t)   # a keyword offer with a different name
        if m: rep(m.group(2) in cardtxt and (m.group(1).lower() + ' ' + m.group(2)) in WALKITEMS, f'keyword offer {m.group(0)!r}', t, 'a walk ask item of the take, name in the card'); continue
        m = re.match(r'^(New|Open|Run)\?$', t)   # the bare verb: only when the walk offered such an item
        if m: rep(any(w.lower().startswith(m.group(1).lower() + ' ') for w in WALKITEMS), f'bare verb {m.group(1)!r}', t, 'a walk ask item of the take starts with it'); continue
        if t == 'More?': rep(any(re.search(r'§NL_VOICE say "More\?"', l) for l in log), "prompt 'More?'", t, 'said by the walk in the take'); continue
        if t == 'Here is the menu.': rep(MENU, "app line 'Here is the menu.'", t, '`§ERP_TALK menu` in the take'); continue
        if t == 'Say it again to close everything.': rep(ARMED, "app line 'Say it again…'", t, '`§ERP_TALK close armed` in the take'); continue
        if t == 'Starting over.': rep(RESET, "app line 'Starting over.'", t, '`§ERP_TALK reset` in the take'); continue
        m = re.match(r'^Say (.+?)(, or another one on the screen)?\.$', t)   # the spoken choices line (§G18 (9)(b)): 'Say A or B or C, or another one on the screen.' = the first k names of the facade's own flat list, all menu leaves
        if m: rep(any(t == 'Say ' + ' or '.join(FLAT[:k]) + (', or another one on the screen' if len(FLAT) > k else '') + '.' for k in (1, 2, 3)) and FLAT_LEAVES, "choices line vs the take's `flat_first` (the first names the ERP can say, all menu leaves)", t, 'equals Say + the first k names of flat_first'); continue
        m = re.match(r'^([^:]+): (.+)\.$', t)   # an action card: "Close: <first description sentence>."
        if m: rep(m.group(1) in cardtxt and m.group(2) in cardtxt, f'action {m.group(1)!r} + description', t, 'the typed card names it and carries the description'); continue
    return judged, bad
def judge_workers(words, label, quiet=False):
    bad = []
    for w in words:
        ok = w.lower() in asks or w.lower() in KEYWORDS
        if not quiet: print(f'§FILM_FACTCHECK {label} worker word {w!r}: ' + ('an answered name' if w.lower() in asks else 'a walk / keyword word' if w.lower() in KEYWORDS else 'NOT IN THE TAKE'))
        if not ok: bad.append(w)
    return len(words), bad
print(f'§FILM_FACTCHECK take app_say_lines={len(say)} worker_words={len(wsay)} answered_names={len(asks)} walk_asks={len(walk)} card_chars={len(cardtxt)} captions={len(caps)}')
prov = [t for t in caps if t not in say and t not in wsay]
print(f'§FILM_FACTCHECK F1 provenance: {len(caps) - len(prov)}/{len(caps)} caption texts are a take line' + (f' — NOT FROM THE TAKE: {prov}' if prov else ''))
cardnums = [n for t in CARD for n in nums(t)]; print(f'§FILM_FACTCHECK card text (exempt as card text, verbatim from the owner / coordinator): {len(CARD)} lines; numbers in them {cardnums} (the licence name, the patent number, the version, and the cost figures the owner asked for — card text, sourced in the RESULT block, not facts of the take)')
cardok = OPEN == EXPECTED_OPEN and CREDITS == EXPECTED_CREDITS and COST == EXPECTED_COST and GUIDE == EXPECTED_GUIDE; print(f'§FILM_FACTCHECK card text == the given strings: {cardok}')
nn = [n for t in caps for n in nums(t)]; print(f'§FILM_FACTCHECK F2 numbers in the captions: {len(nn)} (the take\'s lines carry none; every one would have to be in a fact line)' + (f' {nn}' if nn else '')); numbad = [n for n in nn if not any(re.search(r'(?<![\d.])' + re.escape(n) + r'(?![\d])', l) for l in fact_lines)]
j3, b3 = judge(caps, 'F3'); jw, bw = judge_workers(sorted(wsay), 'F3')
tn = [t for t in NOTES if 'GardenWorld' in t]; jt = len(tn); bt = [t for t in tn if 'GardenWorld' not in tenant]; print(f'§FILM_FACTCHECK F3 end-card tenant name in {tn!r}: ' + ('in §FILM_FACT tenant ' + repr(tenant) if not bt else 'NOT IN THE TAKE'))
print(f'§FILM_FACTCHECK F3 names judged={j3 + jw + jt} not_in_take={len(b3) + len(bw) + len(bt)}')
r1 = judge(['Gizmo: a window.'], 'RED', True)[1]; r2 = judge(['Do you want to open Gizmo?'], 'RED', True)[1]; r3 = judge_workers(['banana'], 'RED', True)[1]; r4 = judge(['Open Gizmo?'], 'RED', True)[1]; r5 = judge(['Frobnicate: Do the thing.'], 'RED', True)[1]; r6 = judge(['Say Gizmo or Widget, or another one on the screen.'], 'RED', True)[1]
for nm, r in (('planted name "Gizmo: a window."', r1), ('planted ask "Do you want to open Gizmo?"', r2), ('planted worker word "banana"', r3), ('planted keyword offer "Open Gizmo?"', r4), ('planted action line "Frobnicate: Do the thing."', r5), ('planted choices line "Say Gizmo or Widget, ..."', r6)): print(f'§FILM_FACTCHECK RED control {nm}: {"FAILS as it must" if r else "NOT DETECTED"}')
red = bool(r1 and r2 and r3 and r4 and r5 and r6); judged = j3 + jw + jt
if not caps or judged == 0: v = 'INCONCLUSIVE (nothing judged)'
elif not red: v = 'INCONCLUSIVE (red control not detected)'
elif prov or b3 or bw or bt or numbad or not cardok: v = 'FAIL'
else: v = 'PASS'
print(f'§FILM_FACTCHECK verdict={v}'); sys.exit(0 if v == 'PASS' else 1)
