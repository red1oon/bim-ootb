<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — SPEC_REVIT_LENS: a Revit-shaped view of the Modeller, as the parity instrument of the authoring lane

```
SCOPE: a "Revit lens" in the Modeller (bim-ootb modeller/*): Revit's parts, tabs, panels and command NAMES in Revit's order, drawn in our own
style; what the Modeller does not have is shown grey. The lens is drawn FROM one table, and that table is the parity count "X of N".
LANE: the Modeller's (index: bim-compiler prompts/MODELLER_MASTER.md). NOT the rvt lane: file read / write parity is theirs and does not move this.
Read the log after every run (Log Mandate). First slice (the Architecture tab) specified in §4a, 2026-12-30: its state is §6. Part of "resume Modeller" (owner 2026-12-30: one keyword): read §0 then §6.
```

## §0 The owner's words (2026-12-30), and what was settled that day
- *"Should we have a 'Revit' UI lens that mimics exactly Revit UI? In that way we can grey out what we do not have and it acts as a parity process similar to how we doing for ERP."* (seeing a BIM engineer's picture of his Revit screen beside our Modeller)
- *"Yes on the Revit parity UI lane, spec it up and we can use https://help.autodesk.com/view/RVT/2024/ENU/?guid=GUID-7793667D-5657-4382-9BEC-F7CB6AC8F53E . Just use standard icons similar to how others ie FreeCAD, Bonsai uses in industry"*
- On which lane: *"Yes it is better separation of concern, that UI lens is not affected by the RVT I/O file parity."* So: the lens and its table are the MODELLER's; the rvt lane feeds one column (§3).
- **Advice given and not objected to (the session's, not his words):** not a pixel-exact copy. The ERP twin copies iDempiere exactly because iDempiere is open source; Revit is Autodesk's product, its icons and artwork are theirs, and an exact copy of its look invites a claim and would weaken the footing of the `.rvt` interoperability work. The same benefit comes from the same STRUCTURE and WORDS (a command's name and its place are how a tool is found, not artwork), in our own drawing style. This is a risk noted by a non-lawyer: have it checked before the lens is shown publicly as "Revit-like".

## §1 The principle
**A person who knows Revit finds each thing where their hands expect it, sees at once what is not there yet, and the project counts its distance to Revit by the same screen.**
1. **The lens is a switch, not a replacement.** The Modeller's own interface stays the default. The lens is chosen (a setting, and `?lens=revit`), as a language is chosen.
2. **One table, and the screen is drawn from it.** Nothing in the lens is laid out by hand: tabs, panels and commands are rows. A command with no row cannot appear; a row with no tool behind it is grey. So the lens cannot say more than the table, and the table cannot be flattered by the screen.
3. **Grey is honest, and says why.** A grey command is shown, not hidden, with one line on hover: not built / partly (what works) / not planned (why). No "coming soon".
4. **The count is the parity number:** "X of N Revit commands", N from Autodesk's own list (§2), never a hand-picked list. The ERP lane's rule, applied here: a claim is "X of N", not "walls work".
5. **Lit means proven.** A row is lit only when it names the witness that proves the command does what Revit's command of that name does, to the degree the row states.

## §2 Where N comes from (extract, never invent)
| level | source (Revit 2024 help, public) | state |
|---|---|---|
| The parts of the screen | "Parts of the User Interface" (the owner's link; content URL `https://help.autodesk.com/cloudhelp/2024/ENU/Revit-GetStarted/files/GUID-7793667D-5657-4382-9BEC-F7CB6AC8F53E.htm`). It names 12 parts, in this order: Revit Home · File tab · Quick Access toolbar · InfoCenter · Options Bar · Type Selector · Properties palette · Project Browser · Status bar · View Control Bar · Drawing area · Ribbon; and of the ribbon: tabs, a contextual tab ("tools relevant to the selected object or current action"), tools, panels | READ 2026-12-30 |
| The ribbon's behaviour | "Ribbon" (`…/Revit-GetStarted/files/GUID-1CA04013-04CE-4F55-9B0C-68FD7E7FF80B.htm`): expanded panels (an arrow by the panel title, a pin to keep it open), a dialog launcher on some panels, contextual tabs that close when the tool is left or the selection cleared. The page lists NO tab names (they are in a picture) | READ 2026-12-30 |
| The commands | "Keyboard Shortcuts" (`…/Revit-Customize/files/GUID-39D549F2-75EE-4C06-8B6A-3DADE1FBEF59.htm`) links two files of the DEFAULT shortcuts: a PDF (`https://www.autodesk.com/revit-keyboard-shortcut-list-pdf-2024-enu`) and a spreadsheet (`https://www.autodesk.com/revit-keyboard-shortcut-list-xls-2024-enu`). Its page "Export Keyboard Shortcuts" says Revit's own export "contains a list of all Revit tools or commands" and opens in a spreadsheet program | NOT READ: the first step of the lane (§6.1). Whether the spreadsheet gives each command's tab and panel is not known until it is read |
| Tab and panel of each command, if the spreadsheet lacks them | the export a Revit user makes (Keyboard Shortcuts dialog ▸ Export), or the help's per-tool pages | only if needed; a file from a user's machine is checked for private names before it enters the repo |

**§2a What was read, 2026-12-30 (this replaces the "NOT READ" row above).**
- The two default-shortcut files answer 403 to a program (www.autodesk.com refuses automated requests). Not worked around. They stay a cross-check for a person who downloads them in a browser; `shortcut` is empty until then.
- **The help itself states each command's place, in one fixed form:** "Architecture tab ▸ Build panel ▸ Wall drop-down ▸ (Wall: Architectural)", the parts joined by one marked arrow. 3,962 pages of the 2024 user help were read (the contents file `https://help.autodesk.com/view/RVT/2024/ENU/data/toctree.json`; the books on What's New, API, Dynamo, installation, troubleshooting and release notes left out). So tab, panel, drop-down and name are Autodesk's own words.
- **The order, and the whole face of the Architecture tab, are in the picture of "Parts of the User Interface"** (the owner's own link; image `Revit-GetStarted/images/GUID-453F6BD3-DC8C-4142-9996-F7BCEB6CEB46.png`): 14 tabs left to right, and the panels and buttons of Architecture. It holds what the text never names with a path (Vertical, Viewer).
- **Only names and places are kept** in the repo, with the id of the page that states each; no page text and no picture (their licence is not ours to pass on). The pages stay in a cache outside the repo.
- **What N is:** the commands the help or that picture places on one of the main tabs. A command Revit has and the help never places is missing from N, so N is a floor, not a certified whole. Contextual tabs ("Modify | …") and the family editor's are counted apart, not in N, until a slice takes them.

The table is one release's (2024). A later release is a new column, not a new table.

## §3 The table (`modeller/revit_lens.json`, built by a script from the source files of §2 plus one hand-kept column)
One row a command: `{ id (Autodesk's command id if the source gives one, else a slug of its path), tab, panel, name, shortcut, order, state, does, witness, since, rvt }`.
- `state`: `have` · `partly` · `none` · `not-planned` · `unjudged` (its tab has not been compared with the Modeller yet: never shown as "not there", and said beside the count). Hand-kept, the ONLY hand-kept column with `does` (one line: what ours does, or what is missing), `witness` and `since` (the pull request).
- `rvt`: filled by the rvt lane's table, not by this lane: can the command's RESULT be written back into a `.rvt` (`modeller/rvt_write_capability.json`, W_RVT_CAPABILITY). The lens shows it as a small mark on a lit command. A command is lit by `state` alone: file parity does not grey a tool, and a tool does not light a file claim.
- The 12 parts of §2 are rows of the same table (`tab: "(part)"`), so "X of 12 parts" is counted the same way.
- **Our tool for a Revit command** is the column `ours`: `{ button, tool, kind, level, leave, needs }` (our button's id; the drawing tool and slab kind it must end up in; `level` = its New level fields; `leave` = back to selecting; `needs` = what must be selected first, in words). One of ours may serve several Revit rows, and a Revit row may be served by none.
- A drop-down ("Wall ▾") is a container, not a command: it is not counted, its entries are.
- **Files:** `modeller/tools/revit_lens/help_2024.json` (extracted, never edited by hand) · `face_2024.json` (order and faces, read off the picture; aliases where text and picture name one command two ways) · `state.json` (the hand-kept columns) → `modeller/revit_lens.json`.

## §4 The screen
- **Ribbon:** tabs in the table's order; panels with their titles; commands as a button with our icon and Revit's name; a contextual tab appears for the selected element or running tool, from rows whose `tab` is contextual. An expanded panel and a dialog launcher are drawn only where rows need them.
- **The other parts** (Properties palette, Project Browser, Type Selector, Options Bar, Status bar, View Control Bar, Quick Access toolbar): each is first MAPPED to what the Modeller already shows in that role, then moved or renamed by the lens; a part with nothing behind it is a grey frame with its name. Candidates seen in the code on 2026-12-30, to be verified, not claims: the Properties panel (`modeller/props_panel.js`), the Outliner at the left, the status line (`#stat`), the type and level fields of the drawing tools, the history bar, the Open menu.
- **Properties palette words:** the parameter names a Revit user reads (Location Line, Base Constraint, Top Constraint, Unconnected Height …) are DATA of the opened file where the model came from a `.rvt`, and rows of the table for elements drawn here.
- **Icons:** a standard, permissively licensed set, as the owner said ("standard icons similar to how others … uses in industry"). Take a set whose licence lets the work stay MIT (for example Lucide (ISC), Tabler (MIT), Material Symbols (Apache-2.0)); do not copy FreeCAD's or Bonsai's own icon FILES (copyleft: ideas only, per the project's rule on copyleft work), and never Autodesk's. The choice of set is the lane's to make and to state in one line.
- **No Autodesk artwork, logo or product name in the interface.** The switch may be labelled by what it is ("Revit-style layout").
- **Weight:** the lens loads nothing at page start; its table and code load when it is switched on. Bytes added are logged in a `§` line.

## §4c The ribbon is a WHOLE face (owner 2026-12-30, evening; point 1 and the switch are specified in §4d, points 2 and 3 are not)
> *"i thought that when Ribbon is ON, our pill tray be OFF. It is like a UI lens toggle, that governs also the Outliner."* · *"And we put a red pill icon (actual red/blue pill which we have earlier days) at some convenient corner to toggle back"*
**One grouping, two faces: DECIDED** (owner, same evening: *"We can also layer our pill tray someone following theirs. But if there is a middle ground as there are other popular usage such as FreeCAD etc"*; to the six groups, the order and "before the films": *"Yes, then resume in new session"*).
Each tool gets its group ONCE, in one table both faces read. Pill OFF: six round buttons, each fanning out its tools (the open group stays open while one works; shortcuts unchanged). Pill ON: the same tools under Revit's names and tabs.
| group | our tools |
|---|---|
| File | Home, Open, Save, Export |
| Build | Wall, Slab, Roof, Column, Beam, Stair, Palette, Insert |
| Change | Move, Delete, Copy into wall, Cut, Fillet, Grid move |
| View | Fit, 3D, Section, Schedule, X-ray, 2D drawings |
| Fill (ours) | Walk, Route, Upgrade, Rules |
| Share | Team, Connect, World History |

To place while building (not in the table shown to him): Sketch, Extrude, Constraint, drag a fixture, Grid on / off, Clear, Language, Sound, Guide, Help. The witness counts from `#bar`: a button with no group fails it.
**Order (his):** (1) the grouping for both faces, the pill as the switch · (2) the Outliner as Project Browser, real names in place of codes · (3) the pilot film. **Before the films, because they show our own tray:** regrouped afterwards, they would be shot again.

**Point 2 is specified in §4e.** **This replaces §4a's "what stands at the top today starts below the ribbon": ON = a Revit user's screen, OFF = ours. Counted the same day: the tray has 36 buttons, the ribbon reaches 6 of them,** so the tray cannot simply be hidden.
1. **Tray off.** A quick-access row (Home, Open, Save, Undo, Redo, 3D view, Section); every other button of ours that no ribbon row reaches yet stands on ONE tab of our own, filled from `#bar` itself, so a tool added later cannot go missing. The ribbon already presses our buttons, so they are only hidden.
2. **Left side.** The Outliner becomes the Project Browser (Views, Levels, Schedules, Sheets, Families: only what exists), Properties stands with it. A part is listed by its name, not by its GlobalId prefix (`3bXiCStxP6…`): that helps our own face too.
3. **Tools move to their Revit tabs, one tab at a time;** our own tab shrinks. MOST of our tools have a Revit command, layered differently: Move, Copy, Delete → Modify · Beam, rebar → Structure · Section, 3D View, Schedule → View · Team → Collaborate (Worksets, Synchronize with Central, Editing Requests) ·
   history → Collaborate (Show History, Restore Backup) · clash check → Collaborate (Interference Check) · Insert → Insert (Load Family). Read from `help_2024.json`. Not found among the 415, so ours until judged: walking a whole discipline from the architecture, the live link to the Viewer and the ERP, the history that spans pages.
   (Revit's contextual tabs are not in the 415: its duct and pipe layout tool is there, so compare Walk with it before calling it ours alone.)
4. **Not in this slice:** several views side by side, editing inside Properties: new features, not layout.
**The switch is the red and blue pill** (`viewer/redpill.png`, the old one; redrawn as SVG, the picture is 40 px wide), one place for both ways: the bottom right corner, where `#m-dots` is now. It takes the place of the square "Ribbon" button. The ERP and the Viewer use the same pill for "Zoom Across" and two pages for the way
home: here it says "Switch layout" on hover. **Witness (to be written, red first):** ON: no button of the tray is visible and EVERY one of them can still be reached (counted from `#bar`, not from a list); the pill is visible and one click brings our face back exactly; OFF: as today.

## §4d The six groups and the pill, as built (specified before the code, 2026-12-30)
**The group stands on the button, once:** `data-group="file|build|change|view|fill|share"` on each button of `#bar` in `modeller.html`. Both faces read that; there is no second list. A button that shows only while a tool runs also carries `data-ctx`.
| placed while building (not in the table shown to the owner) | group |
|---|---|
| Sketch, Extrude, Constraint, the shape and slab-kind buttons of the drawing tools, LOD | Build |
| drag a fixture, Clear, Apply (fillet) | Change |
| Grid on / off | View |
| Sweep run | Fill |
| Language, Sound, Guide (the settings and the book, as a File menu holds them) | File |
| Help | stands alone (`data-group="help"`), always in sight |

**Pill OFF, `modeller/tool_rail.js`** (takes the rail out of `modeller.html`): six round heads down the right edge, File at the top, Help and the pill under them. A click on a head opens its tools directly below it, in the same column; one group is open at a time, a second click closes it, the choice is kept on the machine; the first time File is open (Open is what an empty page needs).
A running tool's own button (`data-ctx`) opens its group when it appears, so it is never out of sight. A folded tool is hidden by a class, never by `style.display`: that still means "not available now" to the rest of the page. Shortcuts and Help press a folded tool as before.
**The switch, `#m-pill`:** the red and blue pill, drawn as SVG, bottom right, in the place of `#m-dots`, which goes with the square "Ribbon" button. The rail no longer closes as a whole: folded it is seven buttons.
**Pill ON:** `#bar` is hidden whole. (a) The quick row before the tabs: Home, Open, Save, Undo, Redo, view, Section. (b) One tab of our own, `DAGeVu`, after Autodesk's: every button of `#bar` that neither the quick row nor a lit row of an openable tab presses, in panels by group; filled from `#bar` at each drawing. (c) The panel "Running tool", first on whatever tab is open, while a `data-ctx` button is shown.
These buttons mirror ours (name, icon, on, off) and press ours. They are no rows of the table and are not in "X of N".
**Witness W-TOOL-GROUPS** (`modeller/tests/witness_tool_groups.js`), ISSUE: "the tools are 36 unnamed circles, and with the ribbon on they are there twice". Counted from `#bar`:
G1 every button has a group that exists · G2 the closed face: only the heads, Help and the pill are in sight; each head, clicked, shows exactly its own tools, each answering at its own middle, and folds the others · G3 a tool started from elsewhere shows its own buttons · G4 pill ON: no button of the tray in sight, and EVERY one of them that is available can be pressed on the ribbon (its real click handler is reached, X of N) ·
G5 a running tool's buttons are on the ribbon · G6 one click on the pill brings our face back exactly · G7 the pill is clear of everything in both faces. VACUOUS (INCONCLUSIVE) when `#bar` is empty. Red control `GROUPS_BREAK=1`: a button with no group is added.
**Tests that click a tool** go through `modeller/tests/tool_click.js`: as a person does, it opens the tool's group first, by a real click on its head.

## §4e The Outliner as Project Browser (specified before the code, 2026-12-31)
**Both faces: a part is listed by its name.** The file's `element_name` is Revit's `Family:Type:Id` (or `Family:Type:Type:Id`, `Family:Type:Id Run 1`, `Family:Type:Id:1`); measured over nine buildings, one rule reads them:
the part name is what is left when the number is taken off and a word said twice is said once. ONE owner: `bom_tree.js partName(name)` → `{family, type, id, label}`.
| the last piece | read as |
|---|---|
| digits after a piece of 5 or more digits | both are the number (`151086:1`) |
| 5 or more digits, or digits as the third piece or later | the number |
| 5 or more digits, then words (`1471597 Run 1`) | the number; the words stay in the name |
| anything else | no number: the name is shown as it is |
The row shows the name, then the number in the grey column (no number: the start of the GlobalId, so that two alike can be told apart); the hover gives name, number and the whole GlobalId. A name with no letter and no digit (LTU's `-`), or none at all: "(no name)", never an invented one.
**Find** also matches the number and the whole GlobalId, though the code is no longer on the row. Everything a file says is escaped before it is written into the page. The anomaly rows of the STR walker name the part too.
**Both faces: the arrow folds and opens its own row** (until now it was a picture: only "Collapse all" folded, and only a selection opened). The label still selects.

**Pill ON: the panel is the Project Browser** (`modeller/project_browser.js`, loaded with the ribbon, never before). Its branches stand above and around the levels, in this order; a branch with nothing in it is not shown, nothing is listed that does not open:
| branch | rows | a click, or Revit's double-click |
|---|---|---|
| Views | Floor Plans: one for each level that has a height, lowest first (the file's storeys through `LevelGeom.modelStoreys`, the levels written here through `LevelGeom.levels`); a file that states no height gets one "Plan", at the floor most parts stand on (the section tool's own rule) · 3D Views: 3D, Top · Sections: Section X, Section Y | looks at it: the page's own section cut (1 m above that level) and its own Iso / Top. No row in the log. The open one is marked |
| Levels | the tree that is there today (building, level, room, discipline, class, part), under this name | as today |
| Schedules | Doors, windows and walls | opens the one schedule we have; a second click leaves it open |
| Sheets | the drawings read into this project, one row for each, when there are any | opens the 2D Drawings panel |
| Families | class, family, type, with the number of parts | a type selects all its parts (Revit: "Select All Instances"); parts that cannot be selected are counted in the status line |
After them, what is ours: STR Walker, Walked Fixtures, Building Parts, routes, the features drawn. Pill OFF: the Outliner as before, in the same order.
Read on Autodesk's page (`GUID-C8D3E5A6-02A5-43A9-AFFC-D49DD27398B1`, 2024): the browser shows "views, schedules, sheets, groups, and other parts of the current project"; a double-click opens a view. It gives no order of branches and does not name levels: the order above is ours, "Levels" is the owner's list (§4c, 2).
**Not in this slice:** rename, duplicate, delete, a right-click menu, a view kept with its own settings (the Modeller 2D lane), groups, links, one schedule per category.
**Witness W-PROJECT-BROWSER** (`modeller/tests/witness_project_browser.js`), ISSUE: "the tree lists codes, and a Revit user finds no views, sheets or families in it". On the real page, by real clicks, counted from the opened file, never from a list kept here:
B1 every part of the tree whose file states a name shows `partName` of it and no code (X of N) · B2 Find reaches a part by its name, its number and its GlobalId · B3 the arrow folds and opens · B4 pill ON: the branches, in order; as many floor plans as storeys with a height ·
B5 each view, clicked, gives exactly its cut and its direction (numbers from the page's plane and camera) and no log row; a double-click ends in the same place · B6 the families' counts add up to all named parts; a type, clicked, selects its parts · B7 the schedule opens and stays · B8 pill OFF: the tree's HTML is the same as before ·
B9 with the ribbon never on, `project_browser.js` is not fetched. VACUOUS (INCONCLUSIVE) when the file states no name. Red control `BROWSER_BREAK=1`: one name is replaced by its code, one view opens nothing.
`modeller/tests/witness_part_name.js` (Node): the rule above against every name of every building on the disk, and the escape.

## §4a The first slice's screen (Architecture), specified 2026-12-30
- **Switch:** the red and blue pill (§4d), also `?lens=revit`; remembered on the machine. `modeller/revit_lens.js` and the table load at the first switch-on, not before.
- **The ribbon** lies across the top: the row of tabs, then the panels of the open tab, buttons in the picture's order and sizes, the panel's title under it. Icons: Lucide (ISC), the set the Modeller's buttons already use.
- **Three looks:** lit (have) · lit with an amber mark (partly) · grey (none). Hover says the name and the one line `does`. A click on grey puts that line in the status bar and does nothing else. A drop-down opens its entries under it.
- **A lit button presses OUR button** and sets its kind; no second way into a tool. If our button is off (nothing selected), the ribbon's is off too and says what is needed.
- **The other tabs** are shown in order, grey, not openable: "not compared yet: N commands". They open when judged.
- **The count** at the right of the tabs: "Architecture: H done, P partly, of N".
- **What stands at the top of the screen today** (Outliner, side panels; the tool tray is hidden, §4d) starts below the ribbon while the lens is on, and returns when it is off.

## §4b Revit's 12 parts of the screen, and what the Modeller shows in each role today (read in the code 2026-12-30; a map, not yet rows of the table)
| part (Autodesk's order) | in the Modeller | where | state |
|---|---|---|---|
| Revit Home | the start page with the buildings, the Home button | `#b-home` in `modeller.html` | partly: another page |
| File tab | Open, Save, Export, each a round button | `#b-open`, `#b-save`, `#b-export` | partly: three buttons, no menu |
| Quick Access toolbar | with the ribbon on: the quick row before its tabs; not the user's to change | `revit_lens.js` `QUICK` | partly |
| InfoCenter | the Help panel with its search | `common/help/help_panel.js` | partly |
| Options Bar | the typed fields of the running tool (thickness, height, level, top), at the bottom left | `#dim-row`, `designer_wall.js` `_mkUi` | have: another place on the screen |
| Type Selector | the type list among those fields, and "change type" on a selected element | `#dim-wall-type`, `#dim-retype` | partly |
| Properties palette | the Properties panel of a selected element; read only, dimensions are typed in the fields | `modeller/props_panel.js` | partly |
| Project Browser | with the ribbon on: Views, Levels, Schedules, Sheets, Families (§4e). No rename, duplicate or right-click menu; no groups or links | `modeller/project_browser.js` | partly |
| Status bar | the status line | `#stat` | have |
| View Control Bar | Section, X-ray and Iso / Top, as round buttons; no scale, detail level or display style | `#b-section`, `#b-xray`, `#b-view` | partly |
| Drawing area | the canvas | `#c` | have |
| Ribbon | this lens | `modeller/revit_lens.js` | partly: one tab of 14 |

Next slice of the screen: move the first two that only need another place (Options Bar under the ribbon, Properties at the left), then make these 12 rows of the table.

## §4f A part is selected: the Modify tab, its sizes in boxes, Move by two clicks (owner 2026-12-31, through the rvt session)
> *"Yes to Modeller but will they conform and achievev parity learning curve to Revit? Where is it that ours are extra and better?"* He had watched a film of the ribbon and could not follow how a change is made: *"first press DAGeVU (Modeller) then press +(cancel) icon, before changing text box value"*.
**What Revit does, from Autodesk's help (2025, read 2026-12-31; pages by id).** A part selected: its tools stand on "Modify | <Element>" (71F54593), which closes when the selection is cleared (1CA04013). Move: select, Move, click a start point, click the end point, or type the distance and Enter (399D3557); a drag (4CB0246D); arrow keys (C962B067).
A size: select, click the value, type, Enter (575DC14F), or the Properties palette (A764EA7A). Rotate: select, Rotate, type the angle and Enter, or two rays (9C25D11A). Delete: select, Delete (9E6DF30D). Scale: lines, walls, images, links; *"You cannot resize or scale a family in the project environment"* (59F3A185). Not found there: the Delete key, the shortcuts, a wall's length in Properties.
**Measured on the opened Duplex, 2026-12-31:** 209 of 213 parts already take `w=` / `h=` in metres on selection, all 57 walls, 14 doors and 24 windows among them (`DesignerParam.rows`). The field that takes them (`#dim-param`) is an empty box that wants a code, so nobody finds it. The size box he saw (`#dim-scale`, `z1.5`) is the scale cubes' own and stays with Move.
1. **The Modify tab** is judged like Architecture: its face from the picture `GUID-5407BAF8-…` (the grey part: Select, Properties, Clipboard, Geometry, Modify, View, Measure, Create), its rows in `state.json`. The picture's green panels (Mode, Modify Wall) are contextual: counted apart, not drawn. A command the help's text puts on Modify and the picture does not show (family editor, sketch, steel) is listed under `elsewhere`, stays `unjudged`, and is counted so.
   A command of ours that has a key and no button (Copy, Rotate, Mirror, Split, Trim to corner, Scale) is pressed by that key (`ours.key`), a typed one by its field (`ours.focus`): still no second way into a tool. `ours.sel` = off until something is selected.
2. **It opens by itself.** With the ribbon on and no tool running, a selection opens it, named "Modify | Walls" (the class, or "Multi-Select"); when the selection is cleared the tab that was open comes back. A tab the person opens while the part stays selected is left open.
3. **The sizes stand in boxes, with their values in them, as soon as one part is selected** (both faces, no Move first): Length and Height of a wall, Width and Height of a door, Height and Thickness of a drawn wall. Type `4.2` or `4.2 m`, Enter: one signed row, one Ctrl+Z, through `DesignerParam.commitTyped`, which refuses as before. Esc puts the old value back. `#dim-param` keeps the codes (`j=left`, `o=0.5`).
4. **Move by two clicks:** with Move on, a click on the model that is not on a handle is the start point, the next click the end point; or, after the start, a direction by the hand and a typed distance. The handles and the arrow keys stay.
6. **The Modify tab's buttons stand as in the picture** (2026-12-31): without words where it shows none (`mute`), two in a column where it shows two (`size: mid`), the name on hover. With words beside them Delete stood off a page 1440 wide. A click on nothing clears the selection. Properties says the boxes' own words (Length, not "Width (overall)"). The ERP button leaves the list of parts.
5. The Move button of the ribbon keeps its name while it runs and lights up (ours turned into a cross named Cancel).
**Where ours is more, each to be shown by the witness and not claimed before:** a door, a window or a piece of furniture of an opened file takes a new size on the spot (Revit: its type, or the family) · a wall made longer keeps its door in its hole · every change is one signed row.
**Witness W-MODIFY-TAB** (`modeller/tests/witness_modify_tab.js`; red on main): M1 select → the tab opens with its name; clear → the tab before · M2 every lit row runs, every grey one says why, off with nothing selected · M3 the boxes equal `DesignerParam.rows` for one part of every class, with nothing pressed · M4 a wall's length typed: the mesh is that long, its door stands in its hole at its own size, Ctrl+Z puts both back ·
M5 Move by two clicks = the distance between them, and a typed distance · M6 the steps of the four everyday edits (move, a size, delete, undo) counted on ours by real clicks and keys, beside the count of the help's own steps: ours never more. INCONCLUSIVE with no part of a class.

## §4g The ribbon holds Revit's commands only; ours stand in a box of their own (owner 2026-12-31, through the rvt session)
> *"Has all gaps with Revit been noted? Make Ribbon exact on arrangement with Revit. Our extras can go to a distinct corner ie left in its own container box to ensure zero learning curve parity direction."*
**Have all gaps been noted? No.** 50 of the 415 commands are judged (Architecture); the Modify tab is being judged (§4f). The other 12 tabs are listed and not compared; the contextual commands (392) and 72 on other tabs are only counted. The list is made whole before more is built: every tab judged, one line on each lack.
1. **Arrangement as in Revit:** tabs, panels, order, big and small buttons, drop-downs, and the tab that opens on a selection. What we lack stays in its place, grey. (Arrangement, not artwork: §0's rule on icons and names stands.)
2. **Nothing on the ribbon without a row of the table.** This replaces §4d "Pill ON" (b), the `DAGeVu` tab, and (c), the "Running tool" panel that pushed Revit's panels aside. The quick row stays: it is Revit's own Quick Access toolbar.
3. **Our box:** the tools that no row presses, by group, in one box titled with our name, at the FOOT of the left column under the Project Browser: folded to its title and the group names, one group open at a time. Properties and the Project Browser keep Revit's place and order above it. The buttons of a running tool stand first in it, and the box opens by itself while they do.
4. A tool that gets a row leaves the box by itself (it is filled from `#bar` less what the rows press, as the tab was).
**Witness:** W-TOOL-GROUPS G4 holds (every available tool of `#bar` reachable with the ribbon on) and gains G10: every button on the ribbon's panels has a row, nothing of ours stands there, and the box covers neither the browser's rows nor the canvas's controls; red on the tree before.

## §5 Witness (written before the code)
**W-REVIT-LENS**, ISSUE: "a Revit user cannot find our tools, and nobody can say how far the Modeller is from Revit". Judged on the page, over the whole table, never one happy tab:
- L1 the screen equals the table: every row is on the screen under its tab and panel, in order; nothing on the screen has no row (counts both ways).
- L2 every lit command RUNS: clicking it arms the tool `ours` names (X of the lit rows), and each lit row's `witness` file exists and names that tool.
- L3 every grey command says why on hover, and clicking it changes nothing in the model (op-log length unchanged).
- L4 the count printed on the screen ("X of N") equals the table's own count.
- L5 the lens off: no lens file is fetched, nothing of the interface has moved, and switching on then off puts every control back where it was. The one thing added is the switch.
- L6 the lens on: no control of the Modeller lies under the ribbon (the point at the middle of each visible one belongs to it). L6b: Help and Schedule, opened, stand clear of the ribbon and of our buttons (both were wrong in the first build: Help covered the first commands, Schedule took the top row of buttons for the right-hand rail).
- VACUOUS, not PASS, when the table is empty or N is 0.

## §6 Order of work, and its state (2026-12-30)
1. ✅ **The list of commands** (§2a): 415 on the 14 main tabs, 50 of them on Architecture.
2. ✅ **The table builder** `modeller/tools/build_revit_lens.js` (`--fetch`, `--extract`, build, `--check`).
3. ✅ **The 12 parts mapped** (§4b).
4. ✅ **First slice: the ribbon with the Architecture tab.** 50 commands: 3 done, 15 partly, 32 not there. W-REVIT-LENS 14 / 0 (`LENS_BREAK=1`: 3 fail).
   How strict: `have` only where our tool does the command's main act with no named lack (Wall: Architectural, Structural Column, Floor: Architectural). Everything with a lack is `partly` and names it.
5. ✅ **The whole face** (§4d, 2026-12-30): six groups, the pill as the switch, the tray gone while the ribbon is on. W-TOOL-GROUPS 14 / 0 (`GROUPS_BREAK=1`: red), W-REVIT-LENS 14 / 0. Of the 37 tools in sight with no tool running: 5 in the quick row, 9 on Architecture, 23 on our own tab (`DAGeVu`): that 23 is what point 3 of §4c brings down.
5b. ✅ **The Project Browser** (§4e, 2026-12-31): parts by name in both faces, the arrow folds, five branches with the ribbon on. W-PART-NAME, W-PROJECT-BROWSER.
   Found on the way and mended: "Top" pressed while the camera still flew to a selection was pulled back to the old direction (`Bonsai.lookFrom` ends the flight).
6. ✅ **Every tab judged** (§9, 2026-12-31): 420 of 427 commands have a verdict (11 done, 78 partly, 331 not there); 7 are left unjudged and say why. Judging only: no tool was built, and `modeller/revit_lens.json` is byte for byte what it was. W-REVIT-LENS 14 / 0, W-TOOL-GROUPS 17 / 0.
   **A judged tab with no face is counted and not drawn:** the builder leaves its rows out of the page's table (a lit one there would also take its tool out of our box, §4g). **Known untrue on the screen until the face is added:** such a tab's name still says "not compared yet: N commands".
7. ▶ **Next:** the order of work proposed in §9, or the Options Bar and Properties in Revit's places (§4b). A tab opens by adding its face to `face_2024.json` (its rows now exist; each drawn row then needs an icon); Insert's face is in a picture (`GUID-632AB75F-370C-4CD7-94B7-61EB4DDDAFB3.png`, page "Ribbon").
   **Not done in this slice:** the ribbon's words and the button's title are English only; `shortcut` is empty (§2a); on a screen narrower than the ribbon its panels scroll sideways.
8. Each new Modeller tool, in any lane, gets its group (`data-group` on its button, `data-ctx` if it shows only while a tool runs) and sets its row in `state.json` in the same pull request, then `node modeller/tools/build_revit_lens.js` (the rule that keeps the count true).

## §7 Not in this lane
- Reading or writing `.rvt` (the rvt lane; `prompts/RVT_LANE.md`). The lens does not wait for it and is not judged by it.
- How a model LOOKS beside Revit's (roofs, windows, colours of an opened file): the rvt lane's, `prompts/RVT_LANE_LOG.md`. Display styles of the canvas (for example black outlines as Revit draws them) are a row of the View Control Bar part here.
- Revit's dialogs, family editor and add-in API as such: rows, grey, until a lane takes one.

## §8 Open, to ask the owner ONE at a time (not asked yet)
1. The name shown: built as "Switch layout" on the pill, no product name anywhere on the page. Whether it may be named after Revit on the public site waits for the legal check of §0.
2. After Architecture, which tab next (the session's advice: Modify, where Move, Copy, Rotate, Align, Trim and Split are).
3. Whether a grey command may link to the guide of our nearest tool.

## §9 Every tab judged, 2026-12-31 (judging only; nothing built)
**Measured with `build_revit_lens.js`.** Before: `commands=427 judged=101 have=5 partly=27 none=69 not_planned=0 unjudged=326`. After: `commands=427 judged=420 have=11 partly=78 none=331 not_planned=0 unjudged=7 drawn=101`.
The rows, one line each, are in `modeller/tools/revit_lens/state.json`. How strict: §6 point 4. A tool of the Viewer or the ERP is not a Modeller `have`; the line says where it is.
| tab | commands | have | partly | not there | unjudged |
|---|---|---|---|---|---|
| Architecture | 50 | 3 | 15 | 32 | 0 |
| Structure | 39 | 4 | 11 | 23 | 1 |
| Steel | 1 | 0 | 0 | 1 | 0 |
| Precast | 0 | 0 | 0 | 0 | 0 |
| Systems | 33 | 0 | 12 | 21 | 0 |
| Insert | 25 | 0 | 4 | 21 | 0 |
| Annotate | 39 | 0 | 0 | 39 | 0 |
| Analyze | 31 | 0 | 0 | 31 | 0 |
| Massing & Site | 20 | 0 | 0 | 20 | 0 |
| Collaborate | 26 | 0 | 10 | 16 | 0 |
| View | 58 | 2 | 12 | 43 | 1 |
| Manage | 46 | 0 | 1 | 45 | 0 |
| Add-Ins | 3 | 0 | 1 | 2 | 0 |
| Modify | 56 | 2 | 12 | 37 | 5 |
| **all** | **427** | **11** | **78** | **331** | **7** |

**Unjudged, 7:** `structure/reinforcement/click-the-arrow` and `view/windows/user-interface` are not commands (a dialog arrow; a drop-down) · the 5 Modify rows of the family editor, a sketch and a host (`elsewhere` in `face_2024.json`, §4f).
**No row says `not-planned`:** no recorded decision rules out a command, so massing, energy, electrical study, generative design and Autodesk's add-ins read "not there" until the owner says otherwise.
**N is a little high.** The help names some commands twice, and these tabs have no face to merge them (Architecture's did): `column` = `structural-column` · `reference-plane` = `ref-plane` (Structure, Systems) · `pick-a-plane` = `set` (both) · `foundation-slab` in `slab` · `structural-wall` = `wall-structural` · `pipe-or-pipe-placeholder` = `pipe` · `insert/import/pdf` = `import-pdf` ·
the two `default-3d-view` · `schedules-quantities` = `schedule-quantities` · `presentation/render` = `graphics/render` · `sheet-composition/view` = `place-view` · the two `energy-settings` · `manage-projects/manage-links` · `coordinates-dropdown/acquire-coordinates` · `reload-latest-in-the` = `reload-latest` · `create-study-or` = `create-study`. Each pair has one verdict. Merging them is the face's job (`alias`).
**Seen while judging, by a throwaway run on the opened Duplex (not a witness):** Insert's search sets down sprinklers, sanitary ware, a diffuser, a panel board, fittings and valves with their real shapes, and the IFC export carries them · **Route's bar is NOT in the IFC export** (same counts before and after it) ·
Walk places fixtures there and no duct or pipe run · the eye beside a group hides its parts and brings them back · the arrow folds the left panel.

**The witnesses the new rows name, run 2026-12-31** (a row names a witness; these are what it said). PASS: W-INSERT-NO-BOX 5/0, W-SECTION-CUT 7/0, W-E2E-SHEET 7/0, W-E2E-DXF-EXPORT 14/0, W-TEAM-MODELLER (33 judged), W-PEOPLE-MODELLER (22 judged), W-HELP-DOCK-M, W-E2E-INSTHIDE 17/0, W-PALETTE 21/0 (1 inconclusive),
W-SCHEDULE-EDIT 9/0, W-PROJECT-BROWSER 14/0, W-BEAM-PAGE 3/0, W-E2E-MOVE 7/0, the bill's M checks. **Judged nothing or only in part on this machine:** W-DXF-CONVERT and W-PD3 (their drawings are not on this disk), W-VIEWERDB (the same), W-LODUP-REBAR (a made-up fixture; no comparison with the reference run).
**Red:** W-MODELLER-GIT-HISTORY 5/3 (G3, G5, G6), on app files equal to main's; as its log reads, the building's rows now arrive after the test's own edits, so what it expects as "active" is out of date. The history rows name W-E2E-MOVE instead. Not mended (not this job).

### The ten lacks that matter most to a person changing an ordinary building (a PROPOSAL for the order of work, not a decision; ranked by "can a person change a building with it")
| # | lack | rows | why it matters |
|---|---|---|---|
| 1 | No distance between two things can be measured, and no dimension placed | Modify ▸ Measure, Aligned Dimension · Annotate ▸ Dimension | a change starts with "how far is it" |
| 2 | No Align | Modify ▸ Align | putting one thing flush with another is done by eye |
| 3 | Trim / Extend joins two walls to a corner and nothing else | Modify ▸ Trim/Extend Single, Multiple | a wall cannot be taken to meet another by pointing at it |
| 4 | A door cannot be turned to open the other way | Architecture ▸ Door | the commonest correction after placing one |
| 5 | A wall opening is cut in the middle, not to a drawn size; no shaft | Architecture, Structure ▸ Opening | an archway or a hole through floors cannot be made where wanted |
| 6 | A stair is one straight flight, with no landing, turn or railing | Architecture ▸ Stair, Railing | most houses have a turn, and a stair needs a rail |
| 7 | Drawn floors, roofs and stairs are not copied; no array (built: §11) | Modify ▸ Copy, Paste, Array | repeating a floor or a bay means drawing it again |
| 8 | No elevation view, and no section where you draw it | View ▸ Elevation, Section | heights of windows and doors are hard to check |
| 9 | A duct or pipe cannot be drawn | Systems ▸ Duct, Pipe, Conduit, Cable Tray | moving a bathroom or kitchen leaves its pipes behind |
| 10 | A face cannot be given another finish | Modify ▸ Paint, Split Face | a change of finish means changing the whole element's type |
Outside this ranking (one person), and worth knowing: a team shares only newly placed parts, plain solids and moves; drawn walls, floors, roofs and deletes do not reach the others (Collaborate).

## §10 Easy gaps, first batch (owner 2026-12-31: *"Go for easy gaps"*)
One part per item: the issue, what a person does and sees, the proof. Every edit is a signed row of the one log and one Ctrl+Z takes it back. The witnesses share one frame, `modeller/tests/gap_rig.js`
(the page by `e2e_harness.js`, the judging by `witness_kit/contract.js`): measured rows against what was said beforehand, a red control in each, INCONCLUSIVE when nothing was judged.

### §10.0 The 2D set stands out of frame after its play (nightly red, W-ARRANGE A13)
Cause, read off the page on unchanged main: the play's last frame is fitted to the space beside the panels after a fixed wait of 280 ms, but on a loaded machine the panels have not begun to unfold by then (right edge 682 when framed, 902 half a
second later). So 43 % of the drawing's points were in sight, not 86 %. The app was wrong, not the test. Now the wait is for the slide itself (`panelsStill`: the panels' own running animations). And a play begun while an older one was still
finishing got the older one's last frame and hand-over; the older one now stops there.

### §10.1 The list and the properties, each hidden on its own
**Issue:** the arrow folds the whole left side, our own tool box with it; the properties had no switch at all.
**A person** presses Browser (group View): the list at the left goes or comes back, our box at its foot stays. Presses Properties: the panel of the selected element goes and stays away at the next selection, or comes back for what is selected now.
Both are lit while shown, both choices are kept on this machine. The small button at the top left also brings the list back. A panel closed by its × comes back by one press. With the ribbon on, Modify ▸ Properties is the same switch.
The two rows on the View tab (User Interface) hold the same buttons; that tab has no face yet (§6 point 6), so it is counted and not drawn, and Browser stands in our own box until then.
**Witness W-PANEL-SWITCH** (`modeller/tests/witness_panel_switch.js`): by real clicks, what lies at the panel's own place on the screen, with and without the ribbon, and after a reload; the log's length does not change. Red control `PANEL_SWITCH_BREAK=1`.

### §10.2 Load-bearing: a wall, a floor, a column carries the mark
**Issue:** the ribbon's structural wall and structural floor drew an unmarked wall and floor; no element could say that it carries load, and the export dropped what an opened file says about it.
**A person** ticks "Load-bearing" beside the sizes: while the Wall, Slab or Column tool runs it is what the next one is drawn with; with walls, floors or columns selected it is theirs, all at once. The Properties panel says which and by whom: marked here, or stated by the file.
Nothing said stays "not stated": an unmarked drawn wall is not written as "no". The ribbon's structural wall, floor and column start their tool with the tick on, the architectural ones with it off.
**The row:** a drawn element's own row carries `loadBearing: true`; a later change is one `GEOM_PARAM {parent, path: 'loadBearing', value}`, the existing kind, which moves no shape. The file's own value (`element_pset_common`) is read and never written over: a person's tick stands beside it and wins.
**In the IFC:** `LoadBearing` (IfcBoolean) in Pset_WallCommon, Pset_SlabCommon or Pset_ColumnCommon, the standard's names; the person's value, else the file's own; nothing when neither says.
One owner: `modeller/structural_mark.js` (what the value is, the tick, what the export writes).
**Witness W-STRUCTURAL-MARK** (`modeller/tests/witness_structural_mark.js`): drawn and ticked by real clicks; the exported file read again by our own extractor; undo; a reload; the opened Duplex `.ifc`, whose walls state it. Red control `STRUCTURAL_MARK_BREAK=1`.

### §10.3 An opening of a typed size, where you want it
**Issue:** the Opening button cut two fifths of the wall out of its middle, whatever was wanted.
**A person** selects a wall and presses Opening: four boxes stand beside the sizes, Width, Height, From the end, Above its foot, holding what the button used to cut; where a door, a window or an opening stands there, the free place nearest to it. The hole is drawn as an outline on the wall as the numbers change (red when it does
not fit), and an orange line starts at the end it is measured from: the one with the lower x, or the lower y for a wall that runs along y. Enter cuts it: one row, one Ctrl+Z. Escape leaves. 0 above the foot makes a passage.
**Refused, in a sentence, with nothing written:** past an end of the wall, higher than the wall, over another opening, a door or a window; an opened building's wall that stands at an angle.
**The row** is the existing `GEOM_CUT {parent, void}`. Whether it fits is judged where a door's hole is (`bonsai_itemdrag.js planInsertWithOpening`), curved walls with it; a drawn wall at an angle takes the turned box the kernel already cuts for those.
What is no wall is cut in its middle as before.
**Witness W-WALL-OPENING** (`modeller/tests/witness_wall_opening.js`): drawn walls straight, at an angle and curved, and a wall of the opened Duplex: the hole is measured with rays through the wall and as the IfcOpeningElement of the exported file; the refusals; undo.
Red control `WALL_OPENING_BREAK=1`: the typed place is thrown away.

### §10.4 A door turned over: its hinges, or the side it opens to
**Issue:** a door set down the wrong way round could not be corrected (the fourth lack of §9's list); it had to be deleted and another found.
**A person** selects a door, placed here or of an opened building: two buttons stand beside its sizes, Swap hinges and Swap side. A press turns it over in its hole; a second press, or one Ctrl+Z, turns it back.
A door whose shape looks the same turned over (a plain leaf, to 2 mm) and of which no file says how it opens is not turned: the status line says so. If the file does say it, the door is turned and the line says that only the plan and the IFC show it.
**The row:** one `GEOM_PARAM {parent, path: 'flipHand' | 'flipSide', value}`: the upright plane its shape is mirrored in, in the door's own frame. The plane goes through the middle of the hole for the hinges and the middle of the wall for the side, both
measured on the wall's own mesh (`host_hole.js`), so the door stays in its hole; with no such hole, through the door's own middle. `null` turns it back. One owner: `modeller/door_flip.js`.
**In the IFC:** the mirrored shape, and what the opened file states about the swing: its operation (IfcDoor.OperationType) with the door's own axes, turned the same way. Until now every door left as NOTDEFINED; now each door of an opened file that states its
swing keeps it, turned over or not. The 2D plan is drawn from that file, so its arcs follow. A door of which no source states an operation still leaves as NOTDEFINED, and its plan shows the default: nothing is read into its shape (the library's doors: §12).
**Copies** take the turn with them: §12.3. **Not done:** the space bar, Revit's key for this, is not taken.
**Witness W-DOOR-FLIP** (`modeller/tests/witness_door_flip.js`): by real presses, every corner of the door against its own mirror image; its hole; undo; a reload; the exported file read by our extractor and by the plan writer (`std2d.js`), hinge and swing. Red control `DOOR_FLIP_BREAK=1`.

### §10.5 Measure between two points
**Issue:** a change starts with "how far is it", and nothing answered (the first lack of §9's list).
**A person** presses Measure (group View, or Modify ▸ Measure ▸ Measure Between Two References on the ribbon) and clicks two points. A line stands between them with its length on it, its X, Y and Z parts are drawn one after the other in red, green and blue, and the numbers stand
beside the sizes, in metres to the millimetre. They stay until the next measure or Escape; a second Escape puts the tool away. A drag still turns the view, so the second point may be on another side. Nothing is written.
**What a click takes:** a corner of the shape under it, else its edge, else the point itself; on a floor or the bare ground also what the drawing tools take there (a wall's corner or face, the grid), by their own code (`designer_wall.js _ground`, `wall_geom.js snapPlan`). The pink marker shows it before the click.
**The Viewer's tool** (`viewer/measure.js`) was read first: it measures from one raw point of the picture to another, with no snap and no parts, in the Viewer's own axes, and writes into its history. What the two could share is one distance between two points, so nothing was moved to `common/`.
**Witness W-MEASURE** (`modeller/tests/witness_measure.js`): real clicks a few pixels beside known corners; the numbers against the model's own; the log's length; Escape; the ribbon. Red control `MEASURE_BREAK=1`: nothing is snapped.

### §10.6 State at the close of 2026-12-31 (the numbers of §9 are from before this batch)
`build_revit_lens.js`: `commands=427 judged=420 have=17 partly=73 none=330 unjudged=7` (before: have=11 partly=78 none=331).
| item | state | proof (last run) |
|---|---|---|
| §10.0 the 2D set in frame | done | W-ARRANGE PASS (A13: 83 % of the points in sight, was 43 %) |
| §10.1 list and properties, each its switch | done | W-PANEL-SWITCH 13 rows PASS; red with its break |
| §10.2 load-bearing | done | W-STRUCTURAL-MARK 15 rows PASS; red with its break |
| §10.3 typed opening | done; an opened building's wall at an angle is refused | W-WALL-OPENING 13 rows PASS; red with its break |
| §10.4 a door turned over | done, with the lacks named there. 20 of the 21 library doors look the same with their hinges swapped and state no swing, so Swap hinges refuses them | W-DOOR-FLIP 16 rows PASS; red with its break |
| §10.5 measure | done | W-MEASURE 13 rows PASS; red with its break |

**Run after the change:** W-REVIT-LENS PASS. **NOT run, the session was closed first:** the other existing witnesses of the changed functions (`code-facts impact --changed`: 25 that prove, 34 that name). First these:
`witness_modify_tab` (its M2 was changed for the Properties switch) · `e2e_cut`, `e2e_cut_move`, `e2e_cut_layers`, `e2e_sel_tint_refold`, `param_edit` (they press the Opening button through the new `t.cutOpening()`) · `tool_groups` · the door and export ones (`palette`, `palette_library`, `family_flex_page`,
`grid_export_page`, `route_ifc_export`, `ifc_valid`, `insert_opening`), because a door of an opened file that states its swing now leaves with a placement of its own.
**Run 2026-12-31 night, branch `modeller/easy-gaps-2` (this batch, main merged in, codes fresh):** the 14 older tests above: green, after three things: the Opening tool offers a FREE place, not the middle where a door may stand (`wall_opening.js offer`, W-WALL-OPENING O8b) · W-PARAM-EDIT P5 rewritten: its hole goes through the host, so a thicker wall is allowed and stays open (rays), a fixed box is still refused ·
a drawing tool started on an empty page read a log that was not there yet (`designer_wall.js _live`; W-COLUMN-PAGE, one run in two). Diff reviewed: no fault found. **To land it:** `~/.cache/jasad_beta/easy2_all/verdicts.log` (every test its gate names, on the final commit): all PASS → `impact --changed --gate`, CI, merge, the live files. Not PASS: read it first.
**After that, in order:** ~~those runs~~ · the `?v=` codes (`node scripts/gen_manifest.js --write modeller`; three new lazy files stand with `?v=00000000`, a fourth is in `bonsai_kernel.js`) · the swing of the library's doors, read from their source files by `harvest_library.js`, so that Swap hinges works on them and the plan knows them ·
the View tab's face, where the Project Browser and Properties switches have their rows · Copy into wall and the Palette with a door that was turned over.

### §10.7 What a second reader found before this batch went live, and the cabling walker with it (2027-01-01)
Read by someone who had not written it. Each line: what went wrong, the rule now, the row that is red without it.
| # | what went wrong | the rule now | proof |
|---|---|---|---|
| 1 | The cabling panel left open while another building was opened: "Yes, keep" wrote the first building's cables into the second one's log, "Save for the Viewer" into its file | The panel belongs to the building it read. Another building opened, or Clear, closes it and takes its lines off the screen | W-CABLE-WALKER W11 |
| 2 | A wall drawn as load-bearing, unticked, then split: the second piece said Yes again, in the IFC too. And a mark put on one piece later showed on the other | A piece is written with what its wall says at that moment; after that each piece has its own mark | W-STRUCTURAL-MARK S16, S17 |
| 3 | Measure pressed while Insert, Paste, Route or Sketch was on: one click set down a part and took a point. The same the other way round | One tool has the hand at a time: Measure puts away what is on, and any other tool puts Measure away | W-MEASURE M14, M15 over the 13 tools with a button, M16 over paste, mirror and split |
| 4 | "Gap a joint may close" set to 0 walked with 1 m, while the panel and the saved file said 0 | 0 means 0: ends at one point or pushed into each other still join, no gap is closed | W-JOINT-WALK J5, three cases more |
| 5 | Many walls selected on a large building: the log was read again for each of them (500 walls, 35,000 rows: half a second at every click) | The log is read once for a look, whatever is selected; a part that takes no mark ends the look | W-STRUCTURAL-MARK S18 (reads counted, not seconds) |
| 6 | Measure went through the opened file's own trays and pipes and took the wall behind them, without a word | They are met like any other part, their corners and edges too | W-CABLE-WALKER W12 |
| 7 | The Opening tool read the whole log and every shape again at each key typed | Once, until the log changes | W-WALL-OPENING O14 |
| 8 | If the mark's file could not be loaded once, every export and drawing tool failed until the page was loaded again | The next press tries again | read in the code, no row: `modeller.html markLib` |
A door turned over and then copied stands a little off (the same reader's seventh finding): §12's work, where a copy takes the turn with it.
**Left open, older than this batch:** two other tools can still both be on (Insert, then Route); only Measure asks.

### §10.8 A panel never stands over the tool tray (2027-01-01)
**What went wrong:** the Cabling panel stood at a fixed place in the top right corner, over the tray's right edge: with it open, the tools of a group there (Clear, and Open when File is open) could not be clicked. The Schedule panel had the same fault once and got a measure of its own (`schedule_panel.js _place`); a third panel would have needed a third copy.
**The rule now:** the tray owns the place beside it. `ToolRail.keepFree(el)` is asked once by a panel: the tray puts it below its top row and to the left of its right edge, and again whenever the tray is laid out (a group opened or closed, the window resized, the ribbon switched). The place comes from the tray's own numbers, not from a reading of the screen. A panel that is gone is forgotten.
**Who asks:** the Cabling panel and the Schedule panel, each once, when it is made. The Schedule panel's own measure and its resize listener are gone; the place in its style is the fallback where the tray is not there. Prior art: that measure, `schedule_panel.js _place` (W-DESIGNER-CHAIN PART=4); none looked for outside.
**Proof:** W-SCHEDULE-CATEGORY C12 is the same row for the Schedule panel (red: `SCHEDULE_BREAK=overtray`). W-CABLE-WALKER W13: with the panel open and each group opened in turn, the middle of every tool and head in sight is that button itself, not the panel. Red without the rule: the panel at its old fixed place (`CW_BREAK=overtray`). W12's red of the ninth close was the test's own: on a 25 mm pipe its click, 4 pixels inside the corner, lay at the far corner; the click now stays within a quarter of the part's width.

## §11 Copies of drawn floors, roofs and stairs; a row of copies
Lack 7 of §9's list. One copy path: `modeller/clipboard.js build()`. Nothing about the source changes, a copy is made of ordinary rows of the log, and one Ctrl+Z takes the whole press back.

### §11.1 Copy and paste take a drawn floor, roof and stair
**Issue:** Ctrl+C held a drawn floor, roof or stair, and Ctrl+V answered "nothing to copy".
**A person** selects them (alone, or with walls, columns and placed parts), Ctrl+C, Ctrl+V, a click. The copy stands at the same height, moved by one and the same shift.
**The rows:** the creating row (`GEOM_SLAB`, `GEOM_ROOF`, `GEOM_STAIR`) with its outline or its foot shifted, then its later edits in their order: sizes, type, moves, turns, cuts. A typed base height is shifted with a copy that goes up. A mirrored floor, roof or stair is copied as it stands: the mirror's line is shifted as the element is. A mirrored wall, column or beam, and a door in a mirrored wall, is still refused by name.
A copy that goes up keeps its level; a top that is up to a level keeps its rise (the height difference goes into `top.offset`), so the copy has the source's shape.
**A stair and its hole.** The hole is the flight's plan, read from the stair (SPEC_STAIRS.md §3a), and its row belongs to the floor. So:
| copied | what happens to the hole |
|---|---|
| the stair, not the floor | the floors and ceilings that lie over the COPY, judged as the Stair tool judges them (`designer_wall.js _stairFit`), get an opening tied to the copy, in the same press. One that cannot be cut is named in the status line, and the stair stands |
| the stair and the floor | the copied floor's opening is tied to the copied stair |
| the floor, not the stair | the copied floor has the hole where it was in the source, as a plain opening: no stair stands in it |
**Witness W-COPY-DRAWN** (`modeller/tests/witness_copy_drawn.js`): a floor with a hole, a roof and a stair, each edited after it was drawn, on the empty page and beside the opened Duplex, by real keys and clicks: every corner of the copy's mesh against the source's own corner shifted; the hole by rays; the source's mesh and rows unchanged; undo; a reload; the exported IFC.
Red control `COPY_DRAWN_BREAK=1`: the copy's outline is not shifted.

### §11.2 Mirror takes the same three
**Issue:** Shift+M took drawn floors and roofs and refused a stair.
**A person** mirrors a stair as a wall is mirrored. Its hole follows by the rule of SPEC_STAIRS.md §3a (the plan is read through the mirror). As with a move, a floor it then lies under for the first time gets no hole by itself.
**Witness:** W-COPY-DRAWN, the rows named M: every corner of the floor, the roof and the stair against its own mirror image; the hole; undo.

### §11.3 A row of copies
**Issue:** no way to repeat a bay but to paste it again and again.
**A person** selects, presses Row (group Change, or Modify ▸ Array on the ribbon). Boxes stand beside the sizes: How many (the selected one counts), Along X, Along Y, Up. A tick "to the last one" says the distance is the whole way, not the step. Or point at the place of the second one (of the last one, with the tick): a click fills X and Y, snapped to the grid.
Boxes of light show where the copies will stand. Enter makes them; Escape leaves.
**The rows:** the same `build()`, once per copy, all in ONE gesture. So the copies are plain elements from then on: each can be changed alone, and there is no array object that remembers its number. A minus sign goes the other way.
**One tool has the hand at a time (§10.7, 3):** Row puts away what is on, and Measure and Row put each other away (W-MEASURE M14, M15, Row among the tools).
**Refused, in a sentence, nothing written:** fewer than 2; no distance; more than 2000 elements; what `build()` refuses. Not built: copies round a centre, and a row whose number can be changed afterwards.
**Witness W-ROW-OF-COPIES** (`modeller/tests/witness_row_of_copies.js`): the number and place of the copies by their corners, by the step, to the last, up, and by a click; one gesture; one Ctrl+Z; the refusals; a stair in a row under one floor cuts one hole each; the IFC. Red control `ROW_OF_COPIES_BREAK=1`: every copy is put at the first step.

### §11.4 State (2027-01-01, branch `modeller/copy-drawn`)
`build_revit_lens.js`: Array `none` → `partly` (`have=17 partly=74 none=329 unjudged=7`).
| item | state | proof |
|---|---|---|
| §11.1 copy and paste of a drawn floor, roof, stair | done | W-COPY-DRAWN PASS: 34 rows on the empty page, 8 beside the opened Duplex; red with its break (11 rows, before the join) |
| §11.2 mirror of a stair | done (floors and roofs were there) | the same witness, rows M1 to M6 |
| §11.3 a row of copies | done | W-ROW-OF-COPIES PASS: 17 rows on the empty page, 2 beside the Duplex; red with its break |

**Joined with the Modeller batch** (`modeller/land-easy-gaps` at c222eaafb, since then main's #4493). Everything below was run on the joined code. Row is now one of the tools that have the hand one at a time (§11.3): W-MEASURE M14 and M15 press it with the other 13.
**Green on the joined code:** W-COPY-DRAWN (46/0, 42 rows), W-ROW-OF-COPIES (23/0, 19 rows), `measure` (20/0), `edit_tools` (14/0), `revit_lens` (14/0), `tool_groups` (17/0), `beam_page`, `column_page`, `grid_export_page`, `route_ifc_export`, `clipboard`, `beam`, `column`, `stair`, `stair_hole`, `stair_report`, `stair_page`, `cable_walker` (14/0), `structural_mark` (22/0); `code-facts check --ci` (26 of 26 steps run).
**`impact --changed --gate`:** the batch went to main as #4493, the same content to the byte as the branch joined here; main is merged, so the gate asks only for the witnesses of what this branch changed. Its records are kept by witness name for all folders of the machine: the same test run in another folder makes a PASS here STALE. Ask the gate last, on the code that goes up.
**Red, one row: `clipboard_keys` K1, 7 rows judged, 6 green.** It stopped at "no empty ground point in view", and the reason was not the view: the drawings' metadata panel stood over every point it tried. The test closes the drawings' panels now, and K1 is judged again. What is left is the test's own rounding: it compares corners rounded to 1 mm, and the click gives a shift of 1.6585 m, half-way between two millimetres (8 of 24 corners "off"). Measured without rounding, the pasted wall's 72 corners lie at most 0.00000009 m from the source's corners shifted; the same test on `modeller/land-easy-gaps` is red in the same row with the same numbers. Next: K1 compares by distance, not by rounded text.
**Run on the branch before the join only:** `wall_copy`, `mirror`, `offset_copy`, `split`, `bay_ride`; the two red controls.
**Next:** ~~K1's comparison; the merge with `modeller/door-swing`~~: done, §12.5.

**Not done:** a mirrored wall, column or beam still refuses a copy · copies up keep the level of the source, so they follow that level's height and stand in that storey in the file · a stair moved, mirrored or turned under another floor opens nothing there (only a copy does) · no copies round a centre.

## §12 The library's doors know how they open
**Issue:** 20 of the 21 doors of the shipped library look the same with their hinges swapped, and their rows do not say how they open. So Swap hinges refuses them, the exported IFC says NOTDEFINED, and the plan has no arc of theirs to draw.
And a door turned over is copied into another wall, or taken into the Palette, as it stood before it was turned.
**What was found first (2026-12-31 / 2027-01-01):** the source files do say it. Every door of `Duplex_ARC.ifc` (14) and `SampleHouse_ARC.ifc` (3) names its operation, and 426 of the 440 of the Hospital's file; the other 14 say NOTDEFINED. The served databases do not carry it.

### §12.1 The harvest reads the swing from the source file
`harvest_library.js` opens each model's source IFC and reads its doors with the extractor's own reader (`ifc_extract_core.js readDoorOps`, the code the browser's Open runs, moved into one function). The rows go into the opened database in memory as the table Open makes (`door_operation`),
and the page's own "Add this model's types" takes them from there, so a model a person opens gives the same.
**The row:** `record.params.swing = {operation_type, x_axis, y_axis, overall_width}`: the file's words, with the door's two axes turned into the door's own frame (the frame of its mesh), so they hold wherever it is set. The entry says `swing: <the operation>`, or `null` where the file states none (NOTDEFINED and USERDEFINED are none).
A swing whose opening direction does not point across the wall the door stands in is not taken, and is counted: the two files would then not stand in one frame.
A source file that is not on the machine: the swings of the shipped file are kept, and the log says so for that model. `HARVEST_IFC=<folder>` names another folder for the Hospital's file.
**Witness W-DOOR-SWING** (`modeller/tests/witness_door_swing.js`, node), rows S1 to S3: X of N doors with a stated swing; each against the operation read from the IFC's own text by another reader (the lines of the file, no extractor); each opening direction across its wall. Red control `DOOR_SWING_BREAK=harvest`.

### §12.2 A door placed from the library carries it
The placed row is the record's own (`params.swing` travels in it). `door_flip.js` is the one owner of reading it: `standing(P, row, flip, drot)` = the swing of a door as it stands now, from its row's own word, else from the opened file's. Swap hinges and Swap side ask it, and the IFC writer does.
**In the IFC:** the door's operation with a placement of its own, as §10.4. IFC reads a typed door's operation from its type, so the doors of one type that open in different ways leave as one IfcDoorType for each operation, all with the type's name; the first keeps the GlobalId. The plan is drawn from that file, so its arc follows.
**Rows S4 to S6:** every library door that states a swing is set into a drawn wall, half of them in walls that run the other way: the exported file, read by our extractor, states the operation, the direction across the wall; the plan draws its arc; Swap hinges gives the other name and puts the hinge at the mirror image, Swap side the other direction. A door that states none is still refused.
Red control `DOOR_SWING_BREAK=place`.

### §12.3 A copy takes the turn with it
**Copy into wall** and **the Palette** keep, in the source record, what the file states (`params.swing`) and the turns (`flip`: the rows of §10.4, in the door's own frame). The planner writes one `GEOM_PARAM` per turn for the new door, in the same gesture, so one Ctrl+Z takes it all out and Swap hinges on the copy turns it back.
**Paste** already carried the turns (they are rows on the door); it now carries what the file states too, which was lost because a copy has a GlobalId of its own.
A palette entry is its type's first door: it has that door's turn.
**Rows S7 to S9** (`modeller/tests/witness_door_flip.js`, PART=copies, by real keys and clicks beside the opened Duplex): a door of the opened file turned over, then its wall pasted (S7), then the Palette's entry of it set into a drawn wall (S8), then Copy into wall from that one, into the same wall and into one that runs across (S9).
Each: every corner in the frame of its own hole against the source's in its hole, and against the door as it was before it was turned, which must differ; the operation, direction and width in the exported file; one undo. Red control `DOOR_SWING_BREAK=copy`.
Copy into wall takes only a door whose hole is a row of the log (one set from the library or the Palette); a door of an opened IFC has its hole in the wall's own shape and is refused, as before.

### §12.4 A double door, and the one door that states nothing
**A double door:** swapping the hinges of a door with a leaf at each side gives the same door (IFC's DOUBLE_DOOR_SINGLE_SWING has no left and no right), so the press is refused with that reason and nothing is written. Swap side turns it: its opening direction goes the other way, its name stays.
Where its shape does show a side (a handle on one leaf), the shape is mirrored and the name stays; an operation that names a side (DOUBLE_DOOR_SINGLE_SWING_OPPOSITE_LEFT) takes the other one.
**The 21st door of the library** is the Hospital's "M_Double-Flush-Dbl Acting: 1830 x 2134mm" (type 2HSOtLxCL6QBaERVMjgD7D). Its source file writes `.NOTDEFINED.` on the type and on each of its six doors. Its family name says that its leaves swing both ways, for which IFC has a word (DOUBLE_DOOR_DOUBLE_SWING), but the file does not use it, and a name is not a statement of the operation.
So it stays unstated: the library keeps `swing: null`, Swap hinges says "nothing says which way it opens", the exported IFC says NOTDEFINED. (W-DOOR-SWING S2, S6b.)

### §12.5 State (2027-01-01, branch `modeller/door-swing`, `modeller/copy-drawn` merged in)
| item | state | proof |
|---|---|---|
| §12.1 the harvest reads the swing | done: 20 of 21 library doors state one | W-DOOR-SWING S1 to S3; red with `DOOR_SWING_BREAK=harvest` |
| §12.2 a placed door carries it, into the IFC and the plan | done | W-DOOR-SWING S4 to S6c (10 rows PASS); red with `=place` |
| §12.3 a copy takes the turn and the swing | done: Ctrl+V, the Palette, Copy into wall | W-DOOR-FLIP S7 to S9 (37/0, 33 rows PASS); red with `DOOR_SWING_BREAK=copy` |
| §12.4 a double door, the 21st door | done as written there | W-DOOR-SWING S2, S6b, S6c |

**clipboard.js joined:** a drawn element, a stair's hole and a row of copies as §11, and a copied door's swing as §12.3, both in `build()`; `modeller.html pasteRow` reads the opened file's swings once, before the copies are planned. On the joined code: W-COPY-DRAWN 46/0, W-ROW-OF-COPIES 23/0, W-CLIPBOARD-KEYS 7 of 7 (K1 green), W-CLIPBOARD 6 of 6.
**What the tests needed:** W-DOOR-SWING stood its doors on no level (the plan is drawn by storey) and lacked the page's file writer; W-DOOR-FLIP G5 read a door without its placement; W-PALETTE-FURNITURE and W-PALETTE-SCALE gave the opened database by `get()` only.
**`impact --changed --gate --base modeller/copy-drawn`** asks for 34 witnesses. Each was run on this branch: 31 PASS. The harvest's save was written through DictSave after them (the library comes out the same bytes, `harvest_library.js --check` PASS); only W-DOOR-SWING, W-PALETTE-LIBRARY and W-DICT-SAVE, which read that file, were run again after it, so the gate calls the others stale. Ask it last, on the code that goes up.
Not green, three: W-PROPOSER-GUIDE ran into the runner's limit of 30 minutes on a full machine and judged nothing (it proves the grid tools' printed figures, no file of this branch) · `viewer/tests/witness_beta_v1_terminal.js` INCONCLUSIVE, as its last run before this branch's · `witness_grid_clear_lines.js` is the night run's.
**`check --ci`:** 25 of 26 steps PASS; the one red, the ratchet on hand-written saves, is mended and PASS on its own since, as are the table contract and W-DICT-SAVE.
**Not proven:** the turned door whose shape shows its hinge side, copied: no door of the Duplex has such a shape, so S7 to S9 turn its side (22 mm of the shape move). Add a bay (`copyCtx`) and a row of copies take the swing by the same `build()`, with no row of their own.
**Next:** Copy into wall from a door of an opened IFC (its hole is in the wall's shape, `host_hole.js` can read it).

## §14 A schedule for one category (§4e named it "not in this slice"; specified before the code, 2027-01-01)
**Issue:** Schedules held one list for the whole building, of doors, windows and drawn walls. Who wants the doors with their sizes, or the rooms, could not get them.

### §14.1 One line for each category
**A person** sees under Schedules, after "Doors, windows and walls", one line for each category the open building holds, with its count: Walls (57), Doors (14), Rooms (21). A click opens the schedule panel with that category only.
**Where the lines come from:** the classes of the open building's elements (`elements_meta`), its spaces (`spatial_structure`), and what was drawn or placed here (the live rows of the log). No list of categories is kept.
A class is read as its words: `IfcWall` and `IfcWallStandardCase` are Walls, `IfcStairFlight` is Stair Flights; `IfcSpace` is Rooms, as in the rest of the app. Floors are under Slabs, the file's word. A hole (`IfcOpeningElement`) is no category.
**Columns:** number, name or type, level, host, and the sizes. A column no row has a value for is left out; a cell with no value is empty.
| column | read from |
|---|---|
| number, type, level | the element's name in the file (`BOMTree.partName`), the type given here or the file's `element_type`, `elements_meta.storey` or the level it was drawn on |
| Length / Width, Height, Thickness | the Properties panel's own rows (`DesignerParam.rows`), under the size boxes' own words; what the panel does not offer for change is read from the part's own shape and stands as text. A part that stands at an angle to its own axes gives no length and no thickness: empty |
| host | what fills an opening of what: `Bonsai.relations.hostOf`. A host the model has no row for (the roof a skylight stands in, when the file gives that roof no shape of its own) is read from the file's own relation (`swXEdges.fills`) |
| area of a room | drawn here: the area of its outline, as the IFC export states it. Of a file: **"Area of its box"**, length × width of the box, for the opened building holds no outline. In Duplex it is the room's area for 13 of 21; for the 8 that are not rectangles it is too large. So the column says what it is |
One owner: `modeller/schedule_category.js` (which elements, which columns, which values). The panel draws them.

### §14.2 A row, and an edit
A click on a row selects the element, as the whole list does. An element that the model shows without its own row in the log (a beam of an opened building) and a room are looked at, not selected. A size is changed in its cell by the same call as before: one signed row, one Ctrl+Z.
Lines, counts and rows are read again after every change of the log, so a deletion takes one off and an undo puts it back. A long category shows its first 500 rows and a button for the next.

### §14.3 Leaving as a file
The panel has no way out to a file today, neither CSV nor another. None is added here.

**Witness W-SCHEDULE-CATEGORY** (`modeller/tests/witness_schedule_category.js`), ISSUE: "no schedule of one category". On the real page, by real clicks: every line against a count by SQL over the opened file (X of N categories); every row's sizes against the corners of its own mesh on the screen; level and host against the file;
a click selects; an edit in a cell is one row and one Ctrl+Z (a door whose hole is part of its wall's own shape is refused there as in the size box, SPEC_PARAMETRIC_FAMILY §3, and nothing is written); a deletion and its undo move the count. `KEY=<resident>` picks the building: Duplex and SampleHouse. Red control `SCHEDULE_BREAK=1`: one element is left out of every category and sizes are read 1 cm off.
Red control `SCHEDULE_BREAK=overtray`, for the panel's place (C12, §10.8): the panel stays at the default place of its style.

### §14.4 State (2027-01-01)
**Proven,** W-SCHEDULE-CATEGORY on the real page: Duplex 14 of 14 categories, 239 rows, 604 sizes, 38 of 38 hosts; SampleHouse 11 of 11, 64 rows, 159 sizes, 7 of 7 hosts. Both red controls fail: `1` on C1, C2, C6, C7 and C10, `overtray` on C12 alone.
Its first run found one fault: the two skylights of Duplex had no host, for their roof has no row in the log. The host is now read from the file's own relation.
The panel's place is the tray's (§10.8): 81 tools looked at, none under the panel. W-DESIGNER-CHAIN PART=4 SCHEDULE is green, its button closes the panel.
**Not proven:** C7 (the undo of a typed size) on SampleHouse, where the door's hole is part of its wall; the button for the next 500 rows, for no category of the two buildings has that many; a building larger than these two; the size of a part given though it stands at an angle is right on the 4 and 7 cases there, no more.
**Seen, not this section's:** W-DESIGNER-CHAIN PART=4 A4 SECTION is red in the same way without this work. W-SCHEDULE-EDIT E6 (the type cell) was red once in three runs (load 13) and green in the two after it on the same page code; without this work it was green in one run. The cause was not looked for.
**Next:** nothing more in this section until the owner asks. A way out to a file is §14.3.
