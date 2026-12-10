# ⚠ DO NOT REMOVE — Scope: the fixed texts and files the film "Scan. Tap. Pass." (prompts/FILM_NL_TALKBOX.md PART 10) shares with PART 9 (copied from scripts/film_walk_there_v2/film_cfg.py): the intro clip, the presenter clips + their confirmed words, the small-frame geometry.
import os
INTRO = os.path.expanduser('~/Videos/film_assets/Talk_intro_worker_cartoon_7s.mp4')   # the coordinator's cartoon intro (silent, 1920x1080, 30 fps, 210 frames); source: intro_worker_cartoon.html in this folder
INTRO_FRAMES = 210
INTRO_LINE = 'Help me!'   # the cartoon's own spoken line (Kokoro am_michael, 2.93-3.57 s, in the clip's audio; bubble window 2.9-4.2 s): NOT an app command, NOT a line of any take
INTRO_CAP = (2.90, 4.20)
INTRO_AD = os.path.expanduser('~/Videos/film_assets/Talk_intro_worker_to_specs_7s.mp4')   # the Augmented Display intro (7.0 s, 210 frames, voiced 'Help me!' 2.93 s): the worker -> his goggles -> the dark lens fills the frame; source: ~/Videos/film_assets/Talk_intro_worker_to_specs.html
GUIDE_URL = 'https://red1oon.github.io/BIMCompiler/NLGuide/'
VOICES_NOTE = "Voices: Kokoro, generated on this computer. The app's voice here is a stand-in for the device's own voice."
STANDIN_AD = "Stand-ins: the device voice is Kokoro af_heart; the compass and the walking are simulated; the specs display is a mockup, there is no glasses device yet."
STANDIN_WT = "Stand-ins: the device voice is Kokoro af_heart; the compass and the walking are simulated; the glasses are a stand-in adapter registered through the app's own seam, and the specs display is a mockup: there is no glasses device yet. The opening and closing speaker is the project's author."
CFG = {
  'W': {'theme': 'Walk There', 'demo': 'Demo: HHS Office, the public sample building. Recorded with the network cut.'},
  'D': {'theme': 'Augmented Display', 'demo': 'Demo: HHS Office, the public sample building. Recorded with the network cut.'},
  'A': {'theme': 'Ask your building out loud', 'demo': 'Demo: HHS Office, the public sample building.'},
  'M': {'theme': 'From building to Project Order, by voice', 'demo': 'Demo: HHS Office (the public sample building) and GardenWorld (the ERP demo tenant).'},
  'B': {'theme': 'From building to Project Order, by voice', 'demo': 'Demo: HHS Office (the public sample building) and GardenWorld (the ERP demo tenant).'},
}
# PART 9: the author's own clips, option A of FILM_NARRATION.md §PRESENTER-OVERLAY HANDOFF. Words = the confirmed transcript, verbatim. The clips are never committed.
PRES = {'open': (os.path.expanduser('~/Videos/Presenter_Opening.mp4'), 'Selamat datang! Welcome to the BIM OOTB project. Do enjoy our latest feature.'),
        'close': (os.path.expanduser('~/Videos/Presenter_Closing.mp4'), 'If you have any more suggestions to our BIM OOTB project, we welcome it. Terima kasih. Jumpa lagi.')}
PRES_W, PRES_H = 270, 482; PRES_X, PRES_Y = 1920 - 270 - 80, 440; PRES_HOLD = 15; PRES_TAIL = {'open': 12, 'close': 30}
OPEN_CARD = ['Walk There', 'Move the view by voice: say stop to hold it', 'The clash list rests as one line', 'See the whole path, then walk it']
def closing(film):
    c = CFG[film]; return [c['theme'], 'User guide: ' + GUIDE_URL, c['demo'], STANDIN_AD if film == 'D' else STANDIN_WT if film == 'W' else VOICES_NOTE]
