# ⚠ DO NOT REMOVE
SCOPE: the film of the typed-NL talk box + menu map (owner 2026-12-04: "can the film be worked on now?"). Storyboard → (only on the owner's OK) shots → narration → assembly → witness.
**Read the log after every run; exit code is not evidence.** Every spoken or captioned number is a `§FILM_FACT` / `§FILM_SHOT` line of the take, never this file. Neutral naming: HHS Office = the public sample model; no client names.
House style: bim-compiler `prompts/FILM_NARRATION.md` ▶ PLAYBOOK C (explainer): before/after in the first 25 s · show, then prove · one real event at the end · roadmap = one card "not built yet" · F asks what a newcomer would ask, M answers in one or two plain sentences · chapter cards = silent 3.6 s plain dark segments, no persistent tags · bottom 230 px empty for captions.
⛔ DO NOT RECORD until the owner OKs this storyboard.

## PART 1 — "Just start typing" re-shot on the ONE TREE (owner 2026-12-04: *"DO until before the actual audio part, so we got two part films"*)
Built first: bim-ootb NLP_GUIDED_CATEGORIES §G17 (1)(2)(1b)(3), W-ONE-TREE 13/13, so "the same tree" is now a witnessed claim (T1 1087/1087 terms have a node, T2 480/480 map questions pickable, T3 pick = click = snap). Part 2 = voice (G17 (4)), later.
- **Chapter 6 card:** ONE TREE, / TWO WAYS IN — "Type, and the map opens. Answer, and the next steps grow."
- **b6_map (side by side):** type `sla` key by key → the map's slab branches open as list 1 narrows (`unfold`) → pick *how many slabs* → the map walks to it and its offshoots grow. F: "And the map? Is that another menu?" · M: "No, it is the same tree. Type, and its branches open; answer, and what you can do next grows off it." Facts: `map_cands` (marked nodes after `sla`), `map_here` + parent (must not be the fallback), `map_offshoots` (labels; the outlined ones act).
- **b6_run:** unchanged (Do → Night from the map). M adds: "An outline means it acts."
- **b6_health:** TYPE `model health` (a branch name, G17 (3)) instead of clicking → the branch opens, the answer lists what to fix. M line unchanged (numbers from the take).
- Title card kicker "BIM OOTB · THE NL TAB · PART 1"; the roadmap card's first line becomes "Part 2: say it — the same tree, by voice".
- The interim narrowed line ("Can I type there too?") is retired: the claim is now witnessed.
- **✅ DONE 2026-12-04 — `~/Videos/NL_Tab_Part1_Just_Start_Typing_EN_2026-12-04.mp4`** (take9, 194.92 s, 1080p25, −17.2 LUFS, no silence ≥ 4 s, 30/30 lines DETAIL, 0 tone WRONG, 0 page errors; 6 console 404s = the viewer probing optional files, as in v1). Ch. 6 facts: typing `sla` marked **6** map nodes · *how many slabs* → *Element types › Slab* (83), offshoot *show slabs* (outlined, acts) · typed *model health* answered as a branch: No storey 2,120 · No material 4,251 · No geometry 41 · Night on/off from the map. The fallback branch held only ch. 4's *compare walls vs stairs* (two sets, legitimately not one node; `§NL_TAB locate_miss`).
- Take8 failed first and found a real page bug: Enter emptied the box without restoring the user's open branches (fixed, bim-ootb #3709, live).

## v2 CUT — owner notes on v1 (2026-12-04)
v1 = `~/Videos/NL_Tab_Just_Start_Typing_EN_2026-12-04_v1.mp4` (190.84 s). Owner: *"The last card should have been the opening card"* · *"the male voice is too slow"*.
- **Title card opens the film.** The "JUST START TYPING" card (kicker, title, promise line, recording note, contact) moves from the end to segment 0; the film ends on the b9 promise beat. Nothing duplicated. Witness: `§ASM_SEG 00 card open`.
- **M faster.** Measured on v1 (`measure_fit.log`): M 198 wpm, F 245 wpm. M's per-speaker factor 0.97 → 1.10 (+13 %), via a new fitter env knob `FILM_SPK_M` (default stays 0.97, so other films are unchanged). F unchanged. Witness: `§VOX … spk_M=1.10` and M wpm re-measured from the v2 fit log.
- Same take (take5), same rows, same numbers; beats re-cut to the shorter voices by the assembler as before.

## v3 — chapter 6 re-shot: the map is the shape of the NL (owner 2026-12-04)
Owner on v2: *"the Map part is by clicking thru. … 1. This mapping technique is supposed to be the shape of the earlier NL part. 2. The map navigating thru also has a NL typing box. This is good show at this point, baseline for going for the next audio driven phase."* · *"Yes do the CH 6"*.
- **The mechanism shown (already shipped, nl/index.html):** *side by side* puts Talk and Map in one tab; a typed question fires `asked` → `core.locate(mapRoot, q)` opens the branch holding that item and centres it (`.node.here`), and the trail records it. Same tree, two ways in; voice is the third (roadmap card).
- **New beat `b6_map` (first in ch. 6):** press *side by side* → type `sla` → pick the first *how many …* row → the map walks to it. F: "And the map — is that another menu?" · M: "No, it is the same tree you were typing through: type in the box, and the map walks to that branch. Next, the same tree will take your voice."
- **Facts (take log, never this file):** `map_here` (label of `.node.here`), `map_path` (the open ancestors), `map_from_talk` (true if it fell back to *From the conversation* = the typed item was NOT on the tree → the claim "same tree" is then FALSE for that item; the take FAILS on true).
- `b6_run` / `b6_health` unchanged; *side by side* is switched off again between beats before ch. 7. Card 6 subline: "Same tree as the typing. Pick a feature; it runs there."
- **Whole take re-recorded** (take6), because the opening card says "Recorded live in one take": a spliced chapter would make that false. M stays at 1.10.
- **▶ INTERIM ch. 6 (owner 2026-12-04: *"u said CH 6 will show the map been typeable.. will have that meanwhile as good enough version"*):** re-shot now, with the claim narrowed to what is true today: the map is typeable and walks to the typed question (F: "And the map? Can I type there too?" · M: "Yes. Type in the box, and the map walks to that question on its branch. Next, it will take your voice."). No "same tree" claim until G17 (1). The take fails only if the *here* node's own parent is the fallback (`map_here_parent`); an open fallback branch is reported (`map_fallback_branch_open`, G17 T0 evidence).
- **⏸ PARKED 2026-12-04 (take6):** the map walked to the typed item, but a "From the conversation" branch was already open: earlier chapters' questions are not on the map tree. So "the same tree" is not yet true in general. Owner: spec first (bim-ootb NLP_GUIDED_CATEGORIES §G17). Re-shoot ch. 6 after G17 (1); the recorder's check must then test the *here* node's parent, not any open fallback branch. v2 stays the current film.
- **Claim wording:** not "novel" — NLMenu (TI, 1983) is the ancestor (NLP_GUIDED_CATEGORIES prior art). Say "natural language without a language model".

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
