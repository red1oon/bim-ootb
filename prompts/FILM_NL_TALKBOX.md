# ⚠ DO NOT REMOVE
SCOPE: the film of the typed-NL talk box + menu map (owner 2026-12-04: "can the film be worked on now?"). Storyboard → (only on the owner's OK) shots → narration → assembly → witness.
**Read the log after every run; exit code is not evidence.** Every spoken or captioned number is a `§FILM_FACT` / `§FILM_SHOT` line of the take, never this file. Neutral naming: HHS Office = the public sample model; no client names.
House style: bim-compiler `prompts/FILM_NARRATION.md` ▶ PLAYBOOK C (explainer): before/after in the first 25 s · show, then prove · one real event at the end · roadmap = one card "not built yet" · F asks what a newcomer would ask, M answers in one or two plain sentences · chapter cards = silent 3.6 s plain dark segments, no persistent tags · bottom 230 px empty for captions.
⛔ DO NOT RECORD until the owner OKs this storyboard.

## PART 4 STORYBOARD — "Talk to the ERP" (desktop, the How To box) — 2026-12-05, ⛔ for the owner's OK before any recording
**Owner, 2026-12-05:** *"go ahead with the ERP Talk panel, and the film on it should be desktop based."* · the Talk lives in the CtxHelp How To box (§G18 (4b)), so the film shows the ERP exactly as it is, with its right-hand help panel doing the talking.
**Frame:** ONE desktop screen, 1920×1080, the REAL `erp/idempiere.html` (the GardenWorld demo tenant, GardenAdmin), recorded headless (software GL). House style (`prompts/FILM_NARRATION.md`): the CLI split screen is for typed commands; here the input is spoken, so the lower band carries the **captions** of what is said (worker in one colour, the ERP's voice in another), and real key sounds only when a question is typed into the How To box. Every name and number on screen or spoken comes from the take's `§ERP_TALK` / `§NL_VOICE` / `§HELP_LINK` lines.

| s | on screen | sound | facts from the take |
|---|---|---|---|
| 0–5 | the ERP desktop, menu on the left, the `?` help door → the How To panel opens on the right; zoom to the panel: the **Talk** pill above the question box | music bed | — |
| 5–14 | tap **Talk** → *Listening*, the waveform moves · worker: "Sales Order" → the How To card fills (Window · New · Process · Guide) → ERP voice: *"Sales Order is a window."* → *"Do you wish to open Sales Order?"* | worker + ERP voice, captions | the card's names |
| 14–20 | worker: "yes" → the Sales Order window opens in the middle (its first record), the card stays | ERP voice: *"Opening Sales Order."* | window id/name from `§HELP_LINK` |
| 20–30 | worker: "Business Partner" → card → *"Do you wish to open Business Partner?"* · worker: "no" → *"Do you wish to new Business Partner?"* · "yes" → a new Business Partner record | worker + ERP voice | from the take |
| 30–36 | worker types in the How To box `How do I close a Sales Order?` (real key sounds) → the card names the action → ERP voice: *"Close (in Sales Order): …"* (the action's own description) | keys, then ERP voice | the action name + description |
| 36–42 | worker: "Menu" → the menu tree is shown · "shutdown" → *"Say shutdown again to close everything."* · (cut before the second, the film does not close itself) · end card: **"Talk to your ERP through its own help. No AI inside. Speech stays on the device."** | music out | — |

**Honest edges kept out of the claims:** voice needs an on-device recogniser or the one-time English model download (the end card says "on the device", never "no download"); barge-in while the ERP speaks is not built; the How To answers only what its dictionary + help rows hold (a card with "No match in the help." is shown as it is, if it happens).
**Open choices for the owner:** (1) captions band instead of the CLI split screen (recommended, the input is spoken) · (2) voices: worker = Kokoro am_michael, ERP voice = Kokoro af_heart standing in for the device voice (said on the end card) · (3) ≈ 42 s, EN first.

## PART 3 STORYBOARD — "Talk on site" (the NL on a phone) — 2026-12-05, ⛔ for the owner's OK before any recording
**Owner, 2026-12-05:** *"Give a snapshot how the mobile panel looks like. If you think it's modern then make a film simulate so starting from the Citaglobal film opening frame of the mobile stick man zoomed."* — the panel was judged not modern at first (§G18 (5) review), rebuilt (§G18 (5)(6), NL_VOICE Part C), now ready to film.
**Frame device (reused, not redrawn):** bim-compiler branch `film/citaglobal-trailer`, `scripts/film_citaglobal_trailer/{opener.html,render_opener.js}` — the dusk overview, the building-site stick figure raising a phone, the zoom until the phone fills the frame height; the phone screen box `§OPENER_BOX phone x=732 y=73 w=456 h=933` → every phone shot is recorded PORTRAIT at 456×933 (the trailer's rule; the seam = the first / last frame of the phone footage drawn in the box during the zoom). Client name never on screen (the trailer's frame carries none).
**Shots = the REAL viewer + Talk panel, headless, phone profile** (as W-NL-SHEET / W-NL-PERF), HHS Office (the public sample). Every number spoken or shown is a `§FILM_FACT` line of the take, never this table.

| s | on screen (inside the phone box unless said) | sound | facts from the take |
|---|---|---|---|
| 0–3 | the CitaGlobal overview → the building-site figure raises the phone → zoom to full height | music bed | — |
| 3–9 | the viewer with the model → Menu → **Talk** → the panel slides up, the building moves up into view; "linked to the viewer: HHS Office · N elements" | — | N (the viewer's element count) |
| 9–16 | tap the box, type `how many doors on level 2` → *"There are 39 doors on Level 2."* | real key sounds (eklee/qubodup), then the app voice says the sentence | the count, the storey name |
| 16–28 | swipe the handle down → the **Talk pill**; tap → **Listening**, the waveform moves; app voice: *"Do you wish to …?"* (the first choice of the turn) — worker: "no" → next choice — worker: "yes" → the answer sentence | worker voice + app voice; caption under the phone with each spoken word | the choices and the answer, from the take |
| 28–36 | worker says an exact request (e.g. `show slabs`) → the slabs light up in 3D, *"Showing 83 slabs."* | worker + app voice | the count |
| 36–42 | zoom back out to the overview (the trailer's outro move) → card: **"Talk to your model. No AI inside. Speech stays on the phone."** | music out | — |

**Honest edges kept out of the film's claims:** the NL panel is NOT offline yet (§G18 (3) — the trailer's offline claim is about the viewer); barge-in while the app speaks is not built (the worker answers in the pause); real-phone voices untested. If a line needs one of these, it goes on a "not yet" card, never as a claim.
**Open choices for the owner (one each):** (1) **house style** — `prompts/FILM_NARRATION.md` says every future film is the CLI split screen (typed terminal above, app below); this film is a phone in the trailer's frame, and its input is mostly SPOKEN. Recommended: keep the phone frame; real key sounds only for the typed question; spoken words as captions under the phone. (2) **voices** — the worker = a Kokoro voice; the app's own voice is the phone's on-device voice, which a headless take cannot record → recommended: a second, clearly different Kokoro voice stands in for it (said on the end card). (3) length ≈ 42 s, EN first (MS on request).

## STORYBOARD v2 (2026-12-04, after the owner's G16 decision — supersedes v1 below; for the owner's OK)
**Frame:** two screens side by side — LEFT the viewer exactly as it is today (the main tab; nothing new in it), RIGHT the NL tab (Talk + Map) that drives it over the tab-to-tab link (NLP_GUIDED_CATEGORIES.md §G16). The building is whatever the viewer has open (HHS Office, the public sample, opened in the viewer on screen — never a file built into the NL tab).

| # | chapter card | on screen (LEFT viewer · RIGHT NL tab) | dialogue (F asks · M answers) | facts from the § log |
|---|---|---|---|---|
| 0 | — | **Before:** the viewer alone, the pill drawer open (≈49 icons) · **After:** the NL tab opens beside it and says which building it found ("linked to the viewer: HHS Office") | F: "Forty-nine buttons. Where do I start?" M: "In the other tab. It reads the building you have open and tells you what is on the menu." | building, element count (hello-back), feature count |
| 1 | JUST START TYPING | RIGHT: type `do` → the list narrows, green answers beside; pick → LEFT: the doors light up | F: "I don't know what anything is called." M: "Type a few letters. It guesses, shows the answer, and the model shows it." | doors, doors on Level 2 |
| 2 | THE COLOUR TELLS YOU | RIGHT: `win` → *4D Window* (an action) + red *how many windows* | F: "Why is that one red?" M: "There are none in this file. Red is nothing, violet is the whole building." | windows = 0 |
| 3 | A CONVERSATION | RIGHT: `how many doors on level 2` → `and on level 3?` → `what about level 1`; LEFT follows each | F: "Do I repeat myself?" M: "No. Say what changes; it keeps the rest — and says so." | 39 · 34 · 43 |
| 4 | WHEN IT DOES NOT KNOW | RIGHT: `which walls are next to the stairs` → refused, amber chips → tap *compare walls vs stairs* | F: "And when it doesn't understand?" M: "It says so, and offers questions it can answer, from your own words." | compare counts |
| 5 | IT WORKS THINGS OUT | RIGHT: `what is the volume of the slabs` → "derived from geometry" · columns → refused with the count | F: "The file has no volumes." M: "It measures the shapes — and refuses when a shape is not closed, instead of guessing." | 2,517 m³ · columns 249 of 257 open |
| 6 | IT DOES, NOT ONLY ANSWERS | RIGHT Map: *Do → Reset Camera* → LEFT the camera resets; *Model health → No storey* (2,120, 31 %) | F: "Can it run the app?" M: "Pick a feature here and it runs there. And it shows what to fix in the model." | no storey 2,120 · no material 4,492 · no geometry 41 |
| 7 | BY ITS ID | RIGHT: `#07Ny9J` → 19, LEFT highlighted | F: "I have an element's id." M: "A hash and the first few characters." | 19 |
| 8 | NOT BUILT YET | one card: voice with a short list of what can be said next · acting on an answer ("isolate the slabs on level 2") · the ERP on the same link | — | — |
| 9 | — | promise line + back card | M: "The app stays as it is. One tab beside it understands you — every answer from your own file." | — |

Out of the film (as v1): costs and areas (handed off to the cost lane), top floor, Terminal. Shots: the REAL tabs; the NL tab and the viewer recorded side by side (one 1920×1080 frame, two 960-wide panes, or a second-screen composite). Open choices for the owner: title · languages · voices · a Fly Tour shot (GPU).

## STORYBOARD v1 (draft 2026-12-04, for the owner's OK)
Working title: **"Just start typing"** — subtitle: *your building answers, no model, no server*. Target ≈ 3 min, EN first (MS / ZH on request, PLAYBOOK C recipes).
Model: HHS Office (6,880 elements in the file; the viewer shows 6,698 after load — say which one each shot shows). Shots: the REAL pages, headless where possible (software GL, device-scale 1.5; close-ups at 3).

| # | chapter card | on screen | dialogue (F asks · M answers) | facts to take from the § log |
|---|---|---|---|---|
| 0 | — | **Before:** the viewer with the static pill drawer open (≈49 features, icons only) and an empty search bar · **After:** the same viewer, the talk box open: *Recent* · *Ask about this building* · *Do* · *Not on the menu today*, each row with its colour band | F: "Forty-nine buttons. Where do I even start?" M: "You don't. Open the box and it tells you what is on the menu — for this building." | feature count (help index), element count |
| 1 | JUST START TYPING | type `do` → the list narrows to doors; green answers beside each; ↓ Enter | F: "I don't know what anything is called." M: "Type a few letters. It guesses, and shows the answer before you pick." | `doors` count, `doors on Level 2` |
| 2 | THE COLOUR TELLS YOU | the band legend; type `win` → *4D Window* (an action) + **red** *how many windows* | F: "Why is that one red?" M: "There are no windows in this file. You know before you ask — red is nothing, violet is the whole building." | windows = 0 |
| 3 | A CONVERSATION | `how many doors on level 2` → `and on level 3?` → `what about level 1` | F: "Do I have to repeat myself?" M: "No. Say what changes; it keeps the rest — and says so." | 39 · 34 · 43 (+ "follow-up of …") |
| 4 | WHEN IT DOES NOT KNOW | `which walls are next to the stairs` → refused, three amber chips → tap *compare walls vs stairs* | F: "And when it doesn't understand?" M: "It says so — and offers questions it can answer, made from your own words." | compare walls / stairs counts |
| 5 | IT WORKS THINGS OUT | `what is the volume of the slabs` → "derived from geometry, not from the take-off" · `volume of the columns` → refused with the count of open meshes | F: "The file has no volumes." M: "It measures the shapes themselves — and refuses when a shape is not closed, instead of guessing." | 2,517 m³ · 83 closed · columns 249 of 257 open |
| 6 | THE MAP | two tabs: the menu map beside the viewer; pick *Reset Camera* in the map → the viewer moves; type in the viewer → the map lights the branch; open **Model health** | F: "Can I see everything at once?" M: "On a second screen. Every branch carries the same colour — and it shows what to fix." | no storey 2,120 (31 %), no material 4,492, no geometry 41 |
| 7 | BY ITS ID | `#07Ny9J` → 19 highlighted | F: "I have an element's id." M: "Type a hash and the first few characters." | 19 |
| 8 | NOT BUILT YET | one card: voice with a short list of what can be said next · map picks that select in 3D · areas from the shapes in cost | — | — |
| 9 | — | promise line + back card | M: "Every answer from your own file. No model, no server." | — |

**Deliberately OUT of this film:** areas and costs — the slab area in the cost basis and the file's own take-off are bounding-box numbers (2.43× high on HHS, NLP_GUIDED_CATEGORIES "Found in passing"); a fix is in progress; per the owner's rule a bug fixed while preparing is not a story beat, so area/cost wait for a later film. Top floor (refused on every shipped model) is out. Terminal is out (federated storey names).
**Shots needing a GPU take (owner's go; never beside a live tab):** none in v1 — chapter 6 uses Reset Camera / Night, not Fly Tour. If the owner wants the 3D fly in chapter 6, that one shot needs the GPU.
**Open choices for the owner:** (a) title; (b) EN only, or EN + MS + ZH; (c) voices — the Do-Once pair (Kokoro af_kore / am_onyx, speed 0.92) or Edge voices; (d) include the 3D Fly Tour (GPU take) in ch. 6.
