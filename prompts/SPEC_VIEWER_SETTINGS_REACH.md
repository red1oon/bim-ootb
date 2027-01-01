<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — SPEC_VIEWER_SETTINGS_REACH: the Viewer's panels can be reached and left

```
SCOPE: four faults a first-time person met in the Viewer (film rehearsal of 2027-01-01, reproduced here on origin/main 50d80932f with the Duplex):
Settings' height, the rail over Find's last buttons, Escape, and the requests a local file cannot answer. Viewer only.
WITNESS: viewer/tests/witness_settings_reach.js (W-SETTINGS-REACH). Read the log after every run (viewer/tests/logs/witness_settings_reach.log): an exit code is not evidence.
```

## §1 Settings and the JSON editor scroll (witness rows R1, R2)
**What a person meets.** Window 1600 × 900, Settings opened: the panel ends at 914 px. With "Edit Project JSON" open, "5D Rate Pack", "Cache Info" and "Reset Pill Icons" lie below the window and no wheel brings them up:
only the section body scrolls. The rate editor is 4,251 px high: all but its first rows are out of reach.
**The rule now.** `A.createPanel({ scroll: true })` puts the content in a box never higher than the window (`.bim-panel-scroll`, `viewer.html`), and that box scrolls; the × stays in its corner. Settings and the JSON editor ask for it.
On a phone the panel is a bottom sheet that scrolls already, so there the box has no height of its own.
**Row.** Every entry of both panels, counted from the page after opening each section, comes into sight and is what a click at its middle meets. Red control: `noscroll`.

## §2 The rail does not cover a panel (witness row R3)
**What a person meets.** Menu open, a row of Find picked: "› ERP" stands at x 1526 to 1577, the rail's Share button at 1544 to 1584, and a click at the middle of "› ERP" meets Share.
**Cause.** `#find-panel` declares `right: 70px`, clear of the rail (16 + 40 px). `A._placePanel` then writes its own first column, 12 px.
**The rule now.** The first column of `A._placePanel` is 70 px from the right edge: the same 70 that `#find-panel` and `#info-panel` declare. A caller that names its own `right` keeps it. Not on a phone (`A._fitPanelToViewport` places there).
**Row.** Menu open: every button of Find in sight, "› ERP" among them, is met by a click at its middle. Red control: `oldcolumn`.

## §3 Escape closes the panel used last, and only that one (witness rows R4, R5)
**What a person meets.** Find, Settings and the rate editor open, menu open. Escape closes Find AND the menu; a second Escape closes nothing (`§KBD_ESC no-op`), Settings and the editor stay.
**Who closes on Escape already.** One handler owns it for panels: `viewer/scene.js`, the window's keydown. It looked for `.glass-panel`, `#find-panel`, `#issues-panel` and `#cmd-palette`, never for `.bim-panel`, which is what `A.createPanel` makes.
Beside it `navigate_controls.js` closed Find on any Escape, whatever stood above it. Dialogs, the export menu, the Ask bar and the still overlay have their own and keep them.
**The rule now.** In that one handler: of the registered panels in sight, Escape closes the one opened or pressed last (`_panelUsed`, written when a panel opens and when it takes the focus), by the close it was registered with. Escape typed in a field
closes the panel that holds the field, and a value typed there is kept, as it is when the × is pressed (the browser sends the field's `change` when the panel goes). No such panel: the menu rail, then the rest, as before. `navigate_controls.js` keeps its Find rule for phones only, where the window's handler does not run.
`A.createPanel` registers one close (hide, then the caller's `onClose`) for the ×, the arrow keys' owner and the focus list; two of the three called `onClose` alone, which for Settings hid nothing.
**Rows.** With all four open, each Escape closes exactly one: editor, Settings, Find, menu. Settings opened again over an open editor goes first. In a field of the editor, Escape closes the editor. Red controls: `deaf`, `findtoo`.

## §4 A local file asks for no file beside it (witness row R6)
**What a person meets.** Nothing; the console shows an error for each request the browser refuses at `import://`, the address of a file kept in the browser. Six for a file named `…_extracted.db`, five for any other name:
| request | asked by |
|---|---|
| `patches/v0.sql`, `.lightfield.bin`, `.qto.sql` | `A._applyPendingPatch` (scene.js) |
| `patches/v0.prebake.json` | `A._loadPrebake` (scene.js) |
| `patches/<building>_meta.db.lightfield.bin` | `A._lightFieldByBuilding` (scene.js) |
| `…_positions.bin` (only for a name ending `_extracted.db`) | the two loaders of streaming.js |
Find's room reader (`nf_tree_lens.js`) asks for the same `.sql` once more when it makes rooms.
**The rule now.** Those files are published beside a building on a server; a local file has none, so none is asked for. The log says so (`§PATCH_NONE … local file`).
**Row.** A building file opened through the page's own Open: 0 console errors that name `import://`, the building drawn whole. Other errors are printed by name, not judged. Red control: `asks`.
