# ⚠ DO NOT REMOVE — Scope: the FACTS RULE witness of the film "Talk to the ERP". READ ITS OUTPUT: PASS / FAIL / INCONCLUSIVE, never PASS when it judged nothing.
# ISSUE THIS PROVES OR DISPROVES: a name or number spoken / captioned / written on the end card that did NOT come from the take's own log (the storyboard's names are examples, not facts).
#   F1 provenance: every caption / spoken text is, word for word, a `§NL_VOICE say "<line>"` of the take (the ERP's voice) or a `§FILM_WORKER say "<word>"` (worker) — nothing authored.
#   F2 numbers: every number in captions + end card occurs in a fact-bearing line of the take ("CC BY 3.0", a licence name, is exempt and printed). This film's lines carry none: the line says how many it judged.
#   F3 names: the ERP's sentences are pulled apart and each NAME must be in the take — "X is a window/process/report." and "Do you want to open/new/run X?" and "Opening/New/Running X." → X is in the card text the How To box showed
#      (§FILM_FACT card1/card2) AND, for the asks, in the `walk ask` item; the worker's words are a name the ERP answered (`§ERP_TALK ask "<word>"`) or one of the walk / keyword words of nl/voice.js + erp/howto_talk.js
#      (yes no stop, Menu, shutdown); the end card's tenant name is in `§FILM_FACT tenant`.
#   RED controls: a planted unknown name, a planted unknown ask and a planted worker word must each FAIL, else INCONCLUSIVE (a judge that cannot fail is not a witness).
# Run: python3 facts_check.py <take.log> <caption_texts.json> <build.py>     (the end-card text is read from build.py's CARD / NOTES)
import sys, re, json, ast
log = open(sys.argv[1]).read().splitlines(); caps = json.load(open(sys.argv[2])); bsrc = open(sys.argv[3]).read()
CARD = [x[0] for x in ast.literal_eval(re.search(r'^CARD = (\[.*\])$', bsrc, re.M).group(1))]; NOTES = ast.literal_eval(re.search(r'^NOTES = (\[.*?\])\n', bsrc, re.M | re.S).group(1))
EXEMPT = 'CC BY 3.0'; KEYWORDS = {'yes', 'no', 'stop', 'more', 'repeat', 'back', 'menu', 'shutdown', 'close all', 'start over', 'reset', 'what can i say'}
say = {json.loads(m.group(1)) for l in log for m in [re.search(r'§NL_VOICE say (".*")$', l)] if m}
wsay = {json.loads(m.group(1)) for l in log for m in [re.search(r'§FILM_WORKER say (".*") dur=', l)] if m}
asks = {json.loads(m.group(1)).lower() for l in log for m in [re.search(r'§ERP_TALK ask (".*") ->', l)] if m}
walk = [json.loads(m.group(1)) for l in log for m in [re.search(r'§NL_VOICE walk ask \d+/\d+ (".*")$', l)] if m]
cardtxt = ' '.join(json.loads(m.group(1)) for l in log for m in [re.search(r'§FILM_FACT (?:card1|card2|typed_card) (".*")$', l)] if m)
tenant = ' '.join(json.loads(m.group(1)) for l in log for m in [re.search(r'§FILM_FACT tenant (".*")$', l)] if m)
fact_lines = [l for l in log if re.search(r'§NL_VOICE|§FILM_FACT|§ERP_TALK|§HELP_LINK', l)]
def nums(t): return re.findall(r'\d[\d,.]*\d|\d', t.replace(EXEMPT, ''))
def judge(texts, label, quiet=False):
    bad = []; judged = 0
    for t in texts:
        for pat in (r'^(.+?) is a (?:window|process|report|menu entry)\.', r'^(?:Opening|New|Running) (.+)\.$'):
            for part in re.split(r'(?<=\.)\s+', t):
                m = re.match(pat, part)
                if m: judged += 1; ok = m.group(1) in cardtxt; (None if quiet else print(f'§FILM_FACTCHECK {label} name {m.group(1)!r} in {part!r} {"in the card the How To box showed" if ok else "NOT IN THE TAKE"}')); (ok or bad.append((m.group(1), part)))
        m = re.match(r'^Do you want to (?:open|new|run) (.+)\?$', t)
        if m: judged += 1; ok = m.group(1) in cardtxt and any(m.group(1) in w for w in walk); (None if quiet else print(f'§FILM_FACTCHECK {label} ask name {m.group(1)!r} in {t!r} {"in the card and in a walk ask" if ok else "NOT IN THE TAKE"}')); (ok or bad.append((m.group(1), t)))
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
nn = [n for t in caps + CARD + NOTES for n in nums(t)]; print(f'§FILM_FACTCHECK F2 numbers in captions + end card: {len(nn)} (the take\'s lines carry none; every one would have to be in a fact line)' + (f' {nn}' if nn else '')); numbad = [n for n in nn if not any(re.search(r'(?<![\d.])' + re.escape(n) + r'(?![\d])', l) for l in fact_lines)]
print(f'§FILM_FACTCHECK exempt {EXEMPT!r} (a licence name) in {[t for t in NOTES if EXEMPT in t]}')
j3, b3 = judge(caps, 'F3'); jw, bw = judge_workers(sorted(wsay), 'F3')
tn = [t for t in NOTES if 'GardenWorld' in t]; jt = len(tn); bt = [t for t in tn if 'GardenWorld' not in tenant]; print(f'§FILM_FACTCHECK F3 end-card tenant name in {tn!r}: ' + ('in §FILM_FACT tenant ' + repr(tenant) if not bt else 'NOT IN THE TAKE'))
print(f'§FILM_FACTCHECK F3 names judged={j3 + jw + jt} not_in_take={len(b3) + len(bw) + len(bt)}')
r1 = judge(['Gizmo is a window.'], 'RED', True)[1]; r2 = judge(['Do you want to open Gizmo?'], 'RED', True)[1]; r3 = judge_workers(['banana'], 'RED', True)[1]
for nm, r in (('planted name "Gizmo is a window."', r1), ('planted ask "Do you want to open Gizmo?"', r2), ('planted worker word "banana"', r3)): print(f'§FILM_FACTCHECK RED control {nm}: {"FAILS as it must" if r else "NOT DETECTED"}')
red = bool(r1 and r2 and r3); judged = j3 + jw + jt
if not caps or judged == 0: v = 'INCONCLUSIVE (nothing judged)'
elif not red: v = 'INCONCLUSIVE (red control not detected)'
elif prov or b3 or bw or bt or numbad: v = 'FAIL'
else: v = 'PASS'
print(f'§FILM_FACTCHECK verdict={v}'); sys.exit(0 if v == 'PASS' else 1)
