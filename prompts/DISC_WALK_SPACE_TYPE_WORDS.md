# ⚠ DO NOT REMOVE
SCOPE: how the disc walker decides what TYPE of space it is in, for ANY building. Read the log after every run; exit code is not evidence.
Owner (2026-11-07): "we are abstracting a rules engine not custom to any particular design." No room, building or sheet name of any project enters this code or its data.

## §1 Issue
`_spaceTypeFor` matches the WHOLE normalised label against `rule_space_type` / `rule_space_alias`. A real space name is usually qualifier + type: "Staff Toilet", "Main Mechanical Room", "Stair A", "Female WC #2". Those get no type, and `placeSchedule` skips an untyped space: no devices, and only a list in the return value says so. Measured on one labelled clinic model: 162 of 798 spaces typed.

## §2 Resolution order (each step only runs if the one before found nothing)
1. Exact type, 2. exact alias: UNCHANGED, so every label that resolves today resolves the same.
3. **NEW, words:** split the label into words on anything not a letter or digit; drop bare numbers. Try runs of words, longest first; within one length, rightmost first (a qualifier comes before its noun). A run matches a type value or an alias, so every mapping stays a row in the rules DB.
4. Geometry fallback: UNCHANGED (discipline gated, config gated).
5. None: reported (§4).

## §3 Guards, derived from the rule rows, no word lists
- **A generic noun loses to a specific word of the same length.** A name is generic if it is the tail of 3 or more rule names (`ROOM`: `PUMP_ROOM`, `TANK_ROOM`, ...). One other name is not enough: `KITCHEN` is the tail of `WET_KITCHEN` and is still a real type. The 3 is `SPACE_WORD.genericTails`. "Main Mechanical Room" -> `MECHANICAL`, not `ROOM`. "Meeting Room" -> `ROOM`.
- **An alias that is only the tail of its own target says less than the target**, so it is not a word: `LOUNGE` -> `DEPARTURE_LOUNGE` must not type "Staff Lounge". It still works as an exact whole label.
- **A code is not a word:** an alias under 3 letters works as an exact label only (`MR` may mean master room or mechanical room inside a longer name), except the setting `SPACE_WORD.shortOk` (`WC`). These settings live in code for now; every mapping is a rule row.

## §4 Report, never silent
`placeSchedule` prints `§DW-SPACE-TYPE disc= spaces= exact= alias= word= geometry= none= ambiguous= typedNoSchedule= left=[...]`. `VACUOUS` when there are no spaces, `INCONCLUSIVE` when none typed. `ambiguous` counts labels holding two different types ("Kitchen / Living"): the rule above picks one, the count says it was a choice.

## §5 Backward compatibility
Only a label that had no type can change, and only from nothing to a type. `_spaceTypeWordOff` restores the old table for a red control.

## §6 Witness `modeller/tests/witness_space_type_words.js`
W1 exact and alias labels unchanged, with the step named. W2 qualifiers type. W3 longest run wins. W4 generic loses. W5 tail alias and short code refused as words. W6 numbers and unknown names stay untyped and are listed. W7 red control. W8 every labelled building held: nothing typed before changes type, moves reported. W9 `placeSchedule` on a real fully labelled residence: placements identical with the step on and off. W10 the §DW-SPACE-TYPE line counts add up, and VACUOUS on an empty building.

## §7 Known limits, not hidden
- `HALL` is an alias of `CORRIDOR` (a residential hallway). As a word it would type "Exhibition Hall" a corridor. No labelled building held has that case. A data decision for later, not a code rule.
- The label is only as good as the DB. `spacesOf` reads `object_type`, else the name. Many extractions keep the room NUMBER in the name and drop the long name, so this step sees nothing until `scripts/stamp_space_longnames.py` (bim-compiler) has run. Having the extractor keep the long name touches what the Find panel groups by, so it is a separate decision.
- `rule_space_type` rows are projected, not measured. Typing a space correctly does not make its schedule right.

## §8 Result 2026-11-07
`witness_space_type_words` PASS 34 of 34. Census: every building held with usable space labels (2): 0 labels changed type, the clinic gains 210 of 798 (from 162 typed), the residence is unchanged at 20 of 21; placements on the residence identical with the step on and off (ACMV 19, ELEC 102, PLB 18). `witness_disc_room_type_weight` 7/0, `witness_dw_livewire` 12/12, `witness_dw_honest_fallback` and `witness_dw_storey_band` pass. `witness_modeller_disc_walk` fails B3, B4 with and without this change (the baseline also fails B6 on that run): not from here.
A trial on a private Revit-exported set with long names stamped on a copy, rules named directly: 36 of 62 numbered rooms typed, was 3. Spaces served for ACMV 4 to 32. Against that model's drawn devices, one building, candidates only: wet rooms agree on exhaust; small habitable rooms agree on count, the device differs; large rooms have no usable schedule row.
**The clinic is a complex-class building: it walks measured bands, not the schedule, so its gain is a census number, not a change in its walk.** Only a building on a rule set with schedules can change, and only spaces with no type today.
**Next details, one at a time, the owner decides:** rows for names still untyped; keeping the long name at extraction; which rule set a non-residential building takes.

## §9 Non-ASCII words (2026-12-07)
Step 3 splits on anything not a letter (`\p{L}`) or digit, after NFC, so "Küche" stays one word. German rows and their sources: `PDF2BIM_VECTOR_PROBE.md` §67.

## §10 Malay school room words (2026-12-19). Spec before the rows.
**Owner (2026-12-19):** *"Can those room words be in the word list? They seem standard."* (after the dry ELEC walk of a .rvt school typed 21 of 57 distinct room labels; bim-compiler `prompts/MODELLER_MASTER.md` §RVT-SCHOOL-ELEC-WALK).
**Rule kept:** a word maps only to a type that ALREADY exists in `rule_space_type` with a schedule; no new type, no new schedule row, no code. Rows go in a hand-kept block `§MS-ROOM-WORDS` of `modeller/patches/duplex_rules.db.sql` (the generator keeps BEGIN/END blocks; the loader applies the patch on every load), provenance `room-words:ms` for a word that means the type, `room-words:ms:nearest-type` where the school room has no type of its own and the nearest one with the same fittings is used (workshop → classroom, prayer room / assembly court → assembly hall, shop / meeting / print room → office). A nearest-type row is a choice, not a measurement: its devices are as projected as every schedule row (§7). Words that name no room (a duct shaft) or an unknown acronym stay untyped and listed.
**Witness:** the dry walk's own typing (`DW._spaceTypeFor`) on the same school DB, before and after; the walker's `§DW-SPACE-TYPE` line; W-SPACE-TYPE-WORDS re-run (W1 / W8: nothing typed before changes type). RED: the block removed → the count falls back to 21.
**Result 2026-12-19 (31 rows; counts only, the school file is private):** the walker's own typing of the school's 57 distinct labels **21 → 55** (left: one unknown acronym, one duct shaft). Dry walk (`walk_node.walkLive`, the patch applied by the shipped loader), rooms served by a schedule / items placed by schedule / provisional: **ELEC 21 → 56 / 195 → 768 / 1,308 → 1,105**; **ACMV 21 → 53 / 21 → 55 / 510 → 433**; **FP 18 → 41 / 37 → 233 / 1,556 → 1,446**. RED: the tree without the block = the "before" numbers. W-SPACE-TYPE-WORDS PASS 34/0 (W1 / W8: nothing typed before changes type). Modeller cache v467 (the patch is precached). Still provisional: the storey-band top-up outside scheduled rooms (Terminal cadence) and every light (14 ceilings in the source, none hosts them).

## §11 Plurals + English non-residential words (2026-12-19). Spec before the rows and the code.
**Owner (2026-12-19):** *"test Jebel on walker first … measure and see if the code is generalised"*; *"Proceed if the fixes are easy."* Measured on Jebel's architecture .rvt (97 Revit rooms, English): 31 of 74 distinct labels typed, 38 of 86 spaces known (44 %), so the room-only rule (DISC_WALK_SCHEDULE_SOURCE §7) did not fire. Two causes: (1) **no plural rule** — "MALE TOILETS", "SERVICES", "FEMALE ABLUTIONS" untyped while the singular is a row; (2) **missing words** for a mosque and its services.
**Rule (§2 step 3 amended):** a run that is not a row is tried ONCE without one trailing S, only when the run is longer than 3 letters, does not end in "SS", and the singular is itself a type or an alias. A row decides, never the rule. RED: `_setSpaceTypePluralOff(true)`.
**Rows:** block `§EN-ROOM-WORDS` in `modeller/patches/duplex_rules.db.sql`, same rule as §10 (existing scheduled types only; `:nearest-type` where the room has no type of its own: prayer room → assembly hall, ablution → toilet block, courtyard → verandah, security → office, waste / back-of-house → storage, donation area → lobby, a studio dwelling → open plan). Left untyped on purpose: shafts and towers (elevator, minaret), a residence that is the envelope of other rooms (typing it would fill the same floor twice), labels naming furniture or an area of unknown use.
**Witness:** W-SPACE-TYPE-WORDS (W1 / W8 unchanged) + the walker's own typing and dry walk on Jebel and on the school, before and after.
**Result 2026-12-19 (19 rows + the plural rule; counts only):** Jebel's labels typed **31 → 67 of 74** (plural rule alone: 61 → 67; RED plural off = 61); spaces known **38 → 78 of 86**, so the room-only rule now fires: dry walk ELEC **676** placed / 0 provisional (was 182 / 2,736), ACMV 56 / 0, FP 287 / 0, PLB 39 / 0. The school unchanged at 55 of 57. Left untyped on purpose (7): minaret, elevator, two residence envelopes, a fridge label, "Area", a children's area. W-SPACE-TYPE-WORDS 34/0, W-ROOM-ONLY 39/0, W-SCHED-SOURCE 36/0.
