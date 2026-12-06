# ⚠ DO NOT REMOVE — Scope: the fixed texts and files of the two theme shorts (prompts/FILM_NL_TALKBOX.md PART 6): the coordinator's / owner's words, verbatim. build.py draws them, facts_check.py compares them with EXPECTED so a card cannot drift.
import os
INTRO = os.path.expanduser('~/Videos/film_assets/Talk_intro_worker_cartoon_7s.mp4')   # the coordinator's cartoon intro (silent, 1920x1080, 30 fps, 210 frames); source: intro_worker_cartoon.html in this folder
INTRO_FRAMES = 210
INTRO_LINE = 'Help me!'   # the cartoon's own spoken line (Kokoro am_michael, 2.93-3.57 s, in the clip's audio; bubble window 2.9-4.2 s): NOT an app command, NOT a line of any take
INTRO_CAP = (2.90, 4.20)
GUIDE_URL = 'https://red1oon.github.io/BIMCompiler/NLGuide/'
VOICES_NOTE = "Voices: Kokoro, generated on this computer. The app's voice here is a stand-in for the device's own voice."
CFG = {
  'A': {'theme': 'Ask your building out loud', 'demo': 'Demo: HHS Office, the public sample building.'},
  'M': {'theme': 'From building to Project Order, by voice', 'demo': 'Demo: HHS Office (the public sample building) and GardenWorld (the ERP demo tenant).'},
  'B': {'theme': 'From building to Project Order, by voice', 'demo': 'Demo: HHS Office (the public sample building) and GardenWorld (the ERP demo tenant).'},
}
def closing(film):
    c = CFG[film]; return [c['theme'], 'User guide: ' + GUIDE_URL, c['demo'], VOICES_NOTE]
