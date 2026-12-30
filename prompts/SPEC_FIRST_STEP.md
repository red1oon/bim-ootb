# ⚠ DO NOT REMOVE — SPEC_FIRST_STEP: one address to give anyone, the house on the screen, three choices, "keep it on this computer"

```
SCOPE: what a person meets who opens the Modeller for the first time. Owner's words and the measurements: BIMCompiler prompts/MODELLER_COURSE.md §1a, §1b.
Witness: W-FIRST-STEP (modeller/tests/witness_first_step.js). Read the log after every run (Log Mandate).
```
Owner, 2026-12-30: *"extra friendly during the very first step which most newbies are stuck ie what link to use it, then jump to a technical page to install download run offline."*

**Measured on the live site, 2026-12-30:** `…/modeller/` answers 404; the page itself is an empty dark grid. The page is ready in 1.6 s, the Duplex stands 3.7 s after the click, 3.5 MB in all; after one visit it opens again with the network cut.

## §1 The address
`modeller/index.html` leads to `modeller.html?start=duplex`, keeping what else the address carries. The front page's Modeller door uses it too. Offline the folder address is answered by the stored `index.html`.
**A person's own work is never covered.** The page first restores what was drawn here; then:
| last choice on this device | own drawing on the plain page | what opens |
|---|---|---|
| none | no | the Duplex, with the card |
| none | yes (someone who came before this was built) | their drawing, no card |
| "Change this house" | any | the Duplex with their changes, no card |
| "Start from an empty page" | any | the plain page as they left it, no card |

Opening one's own file is not remembered as a choice (the page cannot open a file by itself): the card is there again next time.

## §2 The card (`modeller/first_step.js`, loaded only when it is needed)
Title "A real house, ready to change". Three buttons, each with one line under it: **Change this house** · **Open my own file** (IFC, Revit `.rvt`, saved drawing `.db`) · **Start from an empty page**. It is on the screen while the house is still loading. It stands beside the house, not over it (at the foot of a phone's screen). **The house is framed at its first paint**, for every Open: before, the camera
stood inside the roof until the last opening was cut (12 s later on a busy machine), and a part count could not tell. It goes at the first choice; "Open my own file" goes only
once a file is picked (a cancelled picker leaves it). Nothing is deleted by any choice: the house's changes and the plain page's drawing are two logs. Help (`?`) has a row that brings it back.

## §3 Keep it on this computer
After the person's first own change, one quiet line, once on a device, never where offline was already chosen: **Keep it on this computer**. It and a Help row lead to one small card, simplest first: (a) **Keep it for use without the network**: `window.Offline.choose()` of `common/sw_backfill.js`, the Viewer's and the ERP's own
mechanism, checked file by file · (b) **Install it as an app**, when the browser offers it; else the browser's own menu is named · (c) **Download everything and run it yourself**: the published offline guide.
The worker is given the slot `OFFLINE_SET` and the hooks the Viewer's has; `OFFLINE_DATA` = the two databases of each sample building opened in this tab, their patches as extra. `manifest.webmanifest` starts at the house.
"First own change" = a row of the person's own (`gesture-grp-`, `geom-grp-`) added to the log being worked on; a seed, a restore and a change of building are not.

## §4 Witness W-FIRST-STEP — a new browser, this script's own server
F1 the short address, no click: the house stands (its meshes counted), the card has three buttons, seconds and MB logged (RED on main: 404); the whole house is in view and not behind the card (its box projected on the screen); the card fits a phone · F2 "Change this house": the card goes; a wall is drawn; the quiet line appears; the short address again: the house with the change, no card ·
F3 a new browser, "Start from an empty page": 0 parts; a wall is drawn; the short address again: that wall, no card, no house · F4 a new browser, "Open my own file": cancelled, the card stays; an IFC picked, it stands and the card is gone · F5 someone with an own drawing and no choice: their drawing, no card ·
F6 "Keep it for use without the network": the check says every file; the server down and the browser restarted, the short address opens the house with the change · F7 Help brings the card back.
