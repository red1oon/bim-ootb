# ⚠ DO NOT REMOVE — Scope: the SPECS DISPLAY MOCKUP renderer of the film "Scan. Tap. Pass." (prompts/FILM_NL_TALKBOX.md PART 10; copied from PART 7/9). READ build.log / specs_render.log AFTER EVERY RUN.
#   PART 10 adds the two other things the phone pushes to the glasses (and only those): the pick walk's flat strip `{ mode: 'pick', strip: [{label, done}] }` (viewer/wh_walk.js overlay, three cells [before ✓] [NOW] [after])
#   and a document `{ doc: "<PrintName> <DocumentNo>" }` (viewer/whats_here.js, the number only). Every pane is drawn from the LAST push the stand-in adapter logged (`§FILM_GLASSES push {json}`), nothing else.
#   It draws ONLY what the viewer's own HUD cue says (`§HUD_CUE arrowDeg= distanceM= label=` lines of the take): a green arrow rotated by arrowDeg (clockwise from straight ahead = up), the distance text and the label.
#   Nothing here is computed from the model; a cue of None draws the idle pane ("no target"). The pane is a MOCKUP (a tag says so): there is no glasses device yet.
#   The same module is imported by the film witness, which (1) re-renders the expected pane for the cue it derived from the take and compares pixels, and (2) reads the arrow's angle back from the film's own pixels (tip = the green pixel farthest from the pivot).
import os, math
from PIL import Image, ImageDraw, ImageFont
W, H = 1920, 1080
PANE = (560, 96, 1840, 836)            # x0, y0, x1, y1 of the lens-shaped pane on the film canvas
PW, PH = PANE[2] - PANE[0], PANE[3] - PANE[1]
PIVOT = (330, 370)                     # the arrow's pivot inside the pane
ARROW_R = 170                          # tip distance from the pivot (every other arrow pixel is nearer: the tip is the farthest)
GREEN, GREEN2, GREY, LENS = (124, 252, 154), (207, 233, 214), (107, 143, 122), (7, 16, 12)
RIM = (42, 57, 73); LENS0 = (15, 39, 28)
TAG = 'mockup — no glasses device yet'
def font(sz):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()
def dist_text(m):   # == viewer/hud_cue.js distText
    return ('%.1f km' % (m / 1000)) if m >= 1000 else (('%.1f' % m) if m < 10 else str(int(math.floor(m + 0.5)))) + ' m'
def arrow_poly(deg, cx, cy, k=1.0):
    import math
    pts = [(0, -ARROW_R), (80, -40), (22, -40), (22, 60), (-22, 60), (-22, -40), (-80, -40)]; t = math.radians(deg); c, s = math.cos(t), math.sin(t)
    return [(cx + k * (x * c - y * s), cy + k * (x * s + y * c)) for x, y in pts]
_cache = {}
def kind_of(cue):
    if cue is None: return None
    if isinstance(cue.get('strip'), list): return 'strip'
    if cue.get('doc') is not None: return 'doc'
    if cue.get('arrowDeg') is not None: return 'arrow'
    return 'other'
def key_of(cue):
    k = kind_of(cue)
    if k is None: return None
    if k == 'strip': return ('strip',) + tuple((str(x.get('label', '')), bool(x.get('done'))) for x in cue['strip'])
    if k == 'doc': return ('doc', str(cue['doc']))
    if k == 'arrow': return (round(float(cue['arrowDeg']), 1), round(float(cue['distanceM']), 1), cue.get('label', ''))
    return ('other', repr(sorted(cue.items())))
def render_pane(cue):
    """RGB image PWxPH of the pane for this cue (None = idle). Cached per cue key."""
    k = key_of(cue)
    if k in _cache: return _cache[k]
    SS = 2; im = Image.new('RGB', (PW * SS, PH * SS), LENS); d = ImageDraw.Draw(im)
    # a faint vignette so it reads as a dark lens, not a flat rectangle
    for i in range(0, 60):
        a = i / 60.0; col = tuple(int(LENS[j] + (LENS0[j] - LENS[j]) * 0.55 * (1 - a)) for j in range(3)); d.rounded_rectangle([i * 6 * SS, i * 4 * SS, (PW - i * 6) * SS, (PH - i * 4) * SS], radius=140 * SS, outline=col, width=6 * SS)
    f_tag = font(26 * SS); tw = d.textlength(TAG, font=f_tag); d.text(((PW - 52) * SS - tw, (PH - 62) * SS), TAG, font=f_tag, fill=GREY)
    kd = kind_of(cue)
    if kd == 'strip':   # the flat 3-cell row: [before ✓] [NOW] [after]; NOW = the cell that is not done and comes first after the done ones (the phone sends them in that order)
        cells = cue['strip']; n = len(cells); cw, gap, y0, ch = 300, 40, 250, 220; x0 = (PW - (n * cw + (n - 1) * gap)) / 2; now_i = next((i for i, x in enumerate(cells) if x.get('at') == 'now'), next((i for i, x in enumerate(cells) if not x.get('done')), None))
        for i, x in enumerate(cells):
            xa = x0 + i * (cw + gap); cur = (i == now_i); col = GREEN if cur else (GREY if x.get('done') else GREEN2)
            d.rounded_rectangle([xa * SS, y0 * SS, (xa + cw) * SS, (y0 + ch) * SS], radius=26 * SS, outline=col, width=(10 if cur else 5) * SS)
            lab = str(x.get('label', '')) + (' \u2713' if x.get('done') else ''); f = font((58 if cur else 44) * SS)
            while d.textlength(lab, font=f) > (cw - 30) * SS and f.size > 20 * SS: f = font(int(f.size / SS) * SS - 4 * SS)
            tw = d.textlength(lab, font=f); d.text(((xa + cw / 2) * SS - tw / 2, (y0 + ch / 2) * SS - f.size / 2), lab, font=f, fill=col)
            if cur: tn = 'NOW'; ft = font(36 * SS); d.text(((xa + cw / 2) * SS - d.textlength(tn, font=ft) / 2, (y0 + ch + 24) * SS), tn, font=ft, fill=GREEN)
    elif kd == 'doc':   # the number only
        t = str(cue['doc']); f = font(110 * SS)
        while d.textlength(t, font=f) > (PW - 160) * SS and f.size > 40 * SS: f = font(int(f.size / SS) * SS - 6 * SS)
        tw = d.textlength(t, font=f); d.text(((PW * SS - tw) / 2, (PH * SS - f.size) / 2 - 30 * SS), t, font=f, fill=GREEN)
    elif cue is None:
        f = font(54 * SS); t = 'no target'; tw = d.textlength(t, font=f); d.text(((PW * SS - tw) / 2, (PH * SS - 54 * SS) / 2 - 20 * SS), t, font=f, fill=(60, 88, 72))
    elif kd == 'arrow':
        d.polygon(arrow_poly(cue['arrowDeg'], PIVOT[0] * SS, PIVOT[1] * SS, SS), fill=GREEN)
        d.text((640 * SS, 215 * SS), dist_text(cue['distanceM']), font=font(160 * SS), fill=GREEN)
        d.text((640 * SS, 440 * SS), cue['label'], font=font(86 * SS), fill=GREEN2)
    out = im.resize((PW, PH), Image.LANCZOS); _cache[k] = out; return out
def lens_mask(w=PW, h=PH, r=150):
    m = Image.new('L', (w * 2, h * 2), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w * 2 - 1, h * 2 - 1], radius=r * 2, fill=255); return m.resize((w, h), Image.LANCZOS)
def read_arrow_deg(pane_rgb, ox=0, oy=0):
    """Read the arrow's angle back from PIXELS: the green pixel farthest from the pivot (within the arrow's disk) is the tip. Returns degrees clockwise from up, or None when no arrow."""
    import numpy as np, math
    a = np.asarray(pane_rgb.convert('RGB'), dtype=np.int16); px, py = PIVOT[0] - ox, PIVOT[1] - oy; R = ARROW_R + 16
    y0, y1, x0, x1 = max(0, py - R), min(a.shape[0], py + R + 1), max(0, px - R), min(a.shape[1], px + R + 1); sub = a[y0:y1, x0:x1]
    g = (sub[:, :, 1] > 170) & (sub[:, :, 0] < 190) & (sub[:, :, 2] < 200) & (sub[:, :, 1] - sub[:, :, 0] > 60)
    ys, xs = np.nonzero(g)
    if len(xs) < 200: return None
    dx, dy = xs + x0 - px, ys + y0 - py; r = np.hypot(dx, dy); sel = r >= r.max() - 3; tx, ty = dx[sel].mean(), dy[sel].mean()   # the cluster of pixels at the tip
    return math.degrees(math.atan2(tx, -ty))
