# ⚠ DO NOT REMOVE — Scope: the screencast-latency measurement of the film "Walk There" (prompts/FILM_NL_TALKBOX.md PART 8), ONE function shared by build_walk.py and film_witness_walk.py (the witness re-runs it on the finished footage frames with its own take parse).
#   Issue it proves or disproves: on this software-GL machine a page frame takes 0.7-1.4 s while the route is drawn, so the screencast shows the page's state up to ~1.4 s late; PART 7's single number (measured on the overlay's first appearance) is not representative (it read 0.72 s where the "go" steps read 1.3 s).
#   Method: LAG(t) = the median of the measured points within +-10 s of t (else of the 3 nearest), each point = (take time of an event the page logged, seconds until the footage frame that shows its effect): (a) phone-overlay changes where the distance text changed and the arrow stayed (a "go" step): the first frame whose
#   overlay-region green mask differs from the mask just before the event; (b) the first appearance of the overlay; (c) finger taps (§FILM_TAP): the first frame whose tap-box pink-pixel count rises >= 20 over the count just before. Every point is printed. Points below 0.15 s are discarded (a backdrop already changing, not a ripple). None (INCONCLUSIVE) with fewer than 8 points.
#   The build draws the specs pane from the glasses' pushes at take time (t - LAG(t)) and places every voice cue / caption at ftime(t + LAG(t)), so picture, pane and sound agree with the PICTURE, not with the page clock.
import numpy as np, math
from PIL import Image
def dtxt(m): return ('%.1f km' % (m / 1000)) if m >= 1000 else (('%.1f' % m) if m < 10 else str(int(math.floor(m + 0.5)))) + ' m'
def gmask(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int)[8:56, 100:290]
    return (a[..., 1] > 220) & (a[..., 0] > 90) & (a[..., 0] < 170) & (a[..., 2] > 120) & (a[..., 2] < 190)
def pink(path, x, y):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int)[max(0, y - 60):y + 60, max(0, x - 60):x + 60]
    return int(((a[..., 0] > 110) & (a[..., 0] - a[..., 1] > 25) & (a[..., 2] > a[..., 1] + 5)).sum())
def measure(frame_path, N, take_t, hcue, taps, log=print, max_overlay=14):
    pts = []; ev = []; prev = None
    for t, c in hcue:
        if c and prev and dtxt(c['distanceM']) != dtxt(prev['distanceM']) and abs(c['arrowDeg'] - prev['arrowDeg']) < 6: ev.append(t)
        prev = c
    first = next((t for t, c in hcue if c), None)
    def window(te, a=0.6, b=2.4): return [k for k in range(N) if te - a <= take_t(k) <= te + b]
    for te in ev[:max_overlay]:
        ks = window(te); ref = next((k for k in reversed(ks) if take_t(k) <= te - 0.3), None)
        if len(ks) < 10 or ref is None: continue
        m0 = gmask(frame_path(ref)); hit = next((k for k in ks if k > ref and int((gmask(frame_path(k)) != m0).sum()) > 15), None)
        if hit is None: log(f'§FILM_LAG overlay event at take {te:.3f}s: no change on the footage within 2.4 s (skipped)'); continue
        pts.append((te, take_t(hit) - te)); log(f'§FILM_LAG overlay "go" step at take {te:.3f}s: shown on the footage at take {take_t(hit):.3f}s = {pts[-1][1]:.3f} s')
    if first is not None:
        ks = window(first, 0.5, 3.0); hit = next((k for k in ks if int(gmask(frame_path(k)).sum()) > 40), None)
        if hit is not None: pts.append((first, take_t(hit) - first)); log(f'§FILM_LAG overlay first appearance at take {first:.3f}s: shown at take {take_t(hit):.3f}s = {pts[-1][1]:.3f} s')
    for te, x, y in taps:
        ks = window(te, 0.6, 2.4); ref = next((k for k in reversed(ks) if take_t(k) <= te - 0.3), None)
        if len(ks) < 10 or ref is None: continue
        p0 = pink(frame_path(ref), x, y); hit = next((k for k in ks if k > ref and pink(frame_path(k), x, y) >= p0 + 20), None)
        if hit is None: log(f'§FILM_LAG tap at take {te:.3f}s: no ripple on the footage within 2.4 s (skipped)'); continue
        pts.append((te, take_t(hit) - te)); log(f'§FILM_LAG finger tap at take {te:.3f}s: ripple shown at take {take_t(hit):.3f}s = {pts[-1][1]:.3f} s')
    pts = sorted(p_ for p_ in pts if p_[1] >= 0.15)   # a tap box whose pink pixels were already changing (a list opening) reads ~0 or negative: that is the backdrop, not the ripple; the real latency is never below one frame
    if len(pts) < 8: return None, pts
    xs = [p_[0] for p_ in pts]; ys = [p_[1] for p_ in pts]
    def f(t, half=10.0):   # the MEDIAN of the points within +-10 s (outliers of a single event do not move the picture-sound sync), else of the 3 nearest
        near = [y for x, y in pts if abs(x - t) <= half]
        if len(near) < 3: near = [y for x, y in sorted(pts, key=lambda p_: abs(p_[0] - t))[:3]]
        return float(np.median(near))
    return f, pts
