# Code Facts: the terminal command

Code Facts answers questions about this code from the repo's own indexes (where a name is written, what a tag means, how a file reaches users, what a change costs). Read-only, no network. Two forms: a VS Code extension (`devtools/vscode/code-facts/`) and a terminal command (this folder).
*Formerly X0 (a numbering label from DEV_TOOLKIT_NO_AI's X1–X6).*

```
node devtools/code-facts/code-facts.js help                 # the verbs, one row each, with an example
node devtools/code-facts/code-facts.js where camera         # where APP.camera is written
node devtools/code-facts/code-facts.js loaded viewer/scene.js
node devtools/code-facts/code-facts.js tag §BUMP
node devtools/code-facts/code-facts.js session last         # Claude Code token use beside what the session added to what users load
```

The verbs come in four groups (`code-facts help` prints them the same way):

| Job | Verbs |
|---|---|
| Ask the code | `where` `uses` `tag` `loaded` `last` `context` · `q` (a Query, or a saved question `q @writers <table>`) · `ad` (the Application Dictionary, asked live: `ad C_Order.DocStatus`) · `dict` (build the Code Dictionary) |
| Ship safely | `cost` `check` `pure` `bump` · `contract` (the writers contract) |
| Look at data | `story` `doctor` |
| This session | `session` |

**How the names relate.** *Code Facts* is this tool, in two forms: the VS Code add-on and the `code-facts` terminal command. The *Code Dictionary* is one of its
data sets: the SQL of the three apps as tables (`dict` builds it, `q` asks it, `contract` guards it). *Developer Tools (VS Code)* is the small ERP process that
brings Code Facts into a running page on localhost. The *SQL Doctor* (`doctor`, `story`) looks at business DATA, not at code.

The first verbs (`where`, `uses`, `tag`, `loaded`, `cost`, `last`, `context`, `check`, `pure`, `bump`, `session`) give the same answers as the extension's hovers and commands: both run the same code
(W-CODEFACTS-CLI checks each verb against the optional facts server). It is read-only except `bump`, which is `scripts/bump.js` itself and writes only with `--write`.

**A shorter way to type it** (optional; the repo adds no alias and puts nothing on your PATH): from inside this folder, `node code-facts.js where camera`; or add `alias code-facts='node devtools/code-facts/code-facts.js'` to your shell.

Plain node, no npm, no network module, named by no page, loader or `sw.js`. Spec: bim-compiler `prompts/CODE_ARCHITECTURE_DESIGN.md` §F.36, §F.37, §F.40.

## The Code Dictionary and `Query` (PART G of the spec)

The codebase as tables, asked the iDempiere way. Generated, never stored; nothing here reaches a user.

```
node devtools/code-facts/code-facts.js dict    # 10 s: viewer + modeller + erp into this checkout's own ~/.cache/bim_code_facts/<key>/code_facts.db, or $CODE_FACTS_DICT when set (CF_App, CF_Module, CF_Table, CF_Function, CF_TableAccess, CF_ModuleTable); --app viewer for one
node devtools/code-facts/code-facts.js q @     # the saved questions; e.g. q @writers element_transforms · q @tables-of viewer/scene.js · q @shared
                                               # your own: ~/.config/code-facts/queries.json (same shape as queries.json here; your name wins)
node devtools/code-facts/code-facts.js q 'new Query("CF_TableAccess","TableName=? AND Mode=?").setParameters("tasks","W").setOrderBy("Module, Line").list()'
node devtools/code-facts/code-facts.js q 'new Query("elements_meta","ifc_class=?").setParameters("IfcDoor").count()' --db buildings/Duplex_extracted.db
node devtools/code-facts/code-facts.js q 'new Query("AD_Window","Name LIKE ?").setParameters("Sales%").setOnlyActiveRecords(true).getSQL()' --db erp/ad_seed.db
```

**The Application Dictionary, asked live** (`devtools/code-facts/ad_ref.js`; witness `tests/witness_ad_ref.js`). The ERP's dictionary is not copied
into the Code Dictionary: it is asked at the moment of the question, from the same database the page loads (the headless kernel: seed, patch
file, boot overlays), or from a saved tenant with `--ad <file>`. So a table, column, list value or window staged later answers at the next ask.

```
node devtools/code-facts/code-facts.js ad C_Order                      # its columns: name, reference, a list's values or the table pointed at, the code on each; then where a user meets it
node devtools/code-facts/code-facts.js ad C_Order.DocStatus            # the dictionary's row, its list values, the windows that show it, then every layer of code that fires on it (line, Java file)
node devtools/code-facts/code-facts.js q @code-of-window "Sales Order" # from a window to the code: each tab, its table, the statements on it, the code registered on its columns
node devtools/code-facts/code-facts.js q @window-of erp/model_order.js # from a file to the business: the windows and tabs that show the tables it touches
node devtools/code-facts/code-facts.js q @list C_Order DocStatus       # a list's values, from the dictionary; also @column, @columns, @windows-of
node devtools/code-facts/code-facts.js q '({ windows: new Query("AD_Window","Name LIKE ?").setParameters("Sales%").count(), code: new Query("CF_TableAccess","lower(TableName)=?").setParameters("c_order").count() })'
```

On the Code Dictionary, a `Query` on a table that is not a `CF_` table goes to the Application Dictionary; `AD.<name>(…)` are the questions
that need both sides. What a column IS has one reader, `devtools/hover/erp_hover.js` `stackFor`, the same function the ERP page's hover uses.


`query.js` is a read-only port of `org.compiere.model.Query`: the database stands where the Java has `ctx` / `trxName`. `Mode` is `R`, `W` or `DDL`;
`Certainty` says how sure a row is (`EXACT` = SQLite itself confirmed it, `PARTIAL`, `DYNAMIC` = the table name is built at run time, `UNKNOWN`).

**In a running page, on localhost only:**
- ERP: System Admin > General Rules > *Developer Tools (VS Code)*, tick *Load Query into the console*. Then in the browser console:
  `new Query("C_Order", "DocStatus=?").setParameters("CO").count()` asks the page's live database.
- Viewer / Modeller: a bookmark with this URL, then bind the page's database yourself (`Q = Query.on(APP.db)`):
  `javascript:(function(){var s=document.createElement('script');s.src='/devtools/code-facts/query_page.js?'+Date.now();document.head.appendChild(s)})()`

**In VS Code (the Code Facts add-on):** point at a table name inside SQL: the hover says which apps use it, how many places write and read it, and links
the first writers; **Shift+F12** (Find All References) lists every reading and writing place. From the command palette: *Code Facts: Ask a saved question*
(the same list as `q @`, Enter on a row opens the place), *Code Facts: Who touches this table*, *Code Facts: Build the Code Dictionary*. It reads the same
generated file as the terminal, through the same `query.js`; nothing is written. Reinstall the add-on after a pull: `node devtools/vscode/pack.js --install`.

**Install the add-on without packing it yourself:** every GitHub release of this repo carries it as an install file. Download `code-facts-<version>.vsix`
from the latest release (the repo's *Releases* page, *Assets*), then run `code --install-extension code-facts-<version>.vsix` (or in VS Code:
Extensions view ▸ … ▸ *Install from VSIX*), and *Developer: Reload Window*. The release workflows attach it when they cut a release
(`node devtools/vscode/pack.js --attach <tag>`; the version is `devtools/vscode/code-facts/package.json`'s).

**As windows in the ERP (localhost, System Administrator role):**
```
node devtools/code-facts/code-facts.js dict --bundle   # also writes devtools/code-facts/code_dictionary.bundle.mjs (generated, git-ignored)
```
then Plugins pill > Install, paste `http://localhost:<port>/devtools/code-facts/code_dictionary.bundle.mjs`, and reload the page (a role's menu is
built at login). Two windows are then in the menu of every automatic role:
*CF_Table* (each table, its readers and writers; Zoom on a row's module) and *CF_Module* (each file, its functions, the tables it touches;
Zoom on a table). Stop the bundle in the Plugins pill and the windows and their rows are gone. There is no window code: the bundle is a Ninja
model (`erp/ninja_stage.js` stages it) plus rows.

**The middle, too (G8).** Beside the tables, the dictionary holds what the in-memory code hangs on: the shared object's fields (`CF_Field`, `CF_FieldAccess`, from
`scripts/gen_app_surface.js`: the viewer's `APP` / `A.x`), the `§` tags the code prints (`CF_Tag`, `CF_TagSite`), and the modules it uses (`CF_Global`, `CF_GlobalUse`: the
published globals the modeller and the ERP are built on, such as `Bonsai`, `ModelTrade`, `ScheduleGate`). Two views join them: `CF_Touch` (everything a function touches:
What = table / field / tag / module) and `CF_FunctionKind` (one row per function: writes data, reads data, sets shared state, reads shared state, calls other modules, prints only).
Saved questions: `q @touches <file> <function>` · `q @kinds <file>` · `q @field-writers <field>` · `q @who-prints <§TAG>` · `q @uses-of <Module>`.

**The steps inside a function (G9).** `CF_Step` holds every named function's statements in order: `if` / `else if` / `else`, `loop`, `switch` / `case`, `try` / `catch` / `finally`,
`return` / `throw`, `call` (a statement that calls something), `set` (a statement a touch sits on), `callback` (an unnamed function written inside a statement; its body follows one
level deeper) and `defines` (a named inner function: it has its own outline). Each row is the real source text (cut at 110 characters), the names it calls, and the touches of that
step. This is the view for a function that touches nothing outside itself. Ask: `q @outline <file> <function>` (`·` marks the depth) · `q @steps-of-kind <file> <kind>`.
In VS Code: **Code Facts: Outline of the function under the cursor** (Enter on a step jumps to its line).
Limits: a step is a statement, so a condition inside an expression (`a && b()`, `x ? y : z`) is in the text, not its own row; top-level code has no outline; calls are names as written.

**Where a call lands (G10).** `CF_Call` has one row per call whose target the text proves: the caller (`File`, `Line`, `FunctionName`), the name as written (`Callee`) and the function it
reaches (`TargetFile`, `TargetFunction`, `TargetLine`). `How` says by which rule: `same file` (a function visible from the call by scope), `module` (`Name.member()` of a published global),
`shared object` (`A.x()` where `A.x` is set to a function), `this` (`this.m()`, matched by name) or `global function` (a top-level function of another file of the app).
`Certainty`: `EXACT`, `PROBABLE` (`this`, `global function`), `AMBIGUOUS` (2 to 4 candidates, one row each). Ask: `q @callers <function>` · `q @calls-of <file> <function>`.
In VS Code: **Code Facts: Who calls the function under the cursor**.
About one call in four gets a row. The rest are not followed and are counted by reason in the build's `§CODE_DICT_CALLS` line: a method of an object (`list.push`, `Math.abs`),
a parameter or local variable that holds a function, a built-in, a computed or chained callee. No row means "not proven", never "nobody calls it".

**A property-set NAME (JASAD L1).** A name such as `RvtElementRecordGeometry` is data inside `element_psets`, not a table or a column, so the table questions cannot follow it. `CF_DataName` lists the places where such a name stands as a literal in a data role (SQL `pset = '…'`, a JS filter, an `IFCPROPERTYSET` literal) as `WRITE`, `READ`, `KEEP`, `DROP` or `TEST`. Ask: `q @pset-flow <name>`: source, import (`KEEP`, or `DROP` with the line of the filter that does not list it), readers, and `UNREAD` when nothing reads it. A name built at run time and a helper call such as `pset(db, guid, name)` are not followed; JS filter rows are `PARTIAL` (the sense is read from where the comparison stands).

**Ask for the Java name (JASAD R6).** This code cites its iDempiere source at each port (`MInvoice.java:1234`). `CF_Port` lists those citations with the function each is tied to. Ask: `q @ports-of MTax` · `q @ports-of MTax.calculateTax --legacy <iDempiere checkout>` (the method needs the Java source; without it the answer is the whole class, and says so; `$CODE_FACTS_LEGACY` sets it once) · `q @port <file> <function>` · `q @ported-twice` (one Java place cited by functions of more than one file). In VS Code, with the setting `bimDevtools.legacyRoot` filled, a citation in a comment is a link to the Java line; **Code Facts: Find the port of a Java class…** lists the places.

**The touch panel (G12).** In VS Code: **Code Facts: Show what this function touches**. A side panel, table-first: the `@touches` rows of the function the cursor is in, then a
light model of a building (one tile per element class of the Duplex sample, read from the DB by `scripts/gen_light_model.js` into `light_model.gen.json`), then its steps. A tile lights
when a touched table concerns it: orange = writes, blue = reads, with the effect (`moves`, `shapes`, `identifies`, `relates`, `schedules` …). What a table means is the hand-kept
`light_model.json` (presentation, like `questions.json`); a table with no line there, a shared-object field, a § line and a module call are listed under "Not on the picture", never dropped.
It follows the cursor, a click on a row or step opens its line, and nothing is run: it shows what the code WOULD touch. 
**Only the classes the SQL names (slice S3).** When a statement tests the class itself (`ifc_class = 'IfcDoor'`, `ifc_class IN ('IfcWall', 'IfcSlab')`), only those tiles light, marked
"named in the SQL". The rule reads the text only and errs to the wide side: a `NOT`, a `CASE`, a `UNION`, an outer join, a class being `SET`, an `OR` with another test, or a part built
at run time keeps the whole building lit. A named class the sample does not hold (the Duplex has no column) is said in the tile's hint, or under "Not on the picture" when none is held.

**The ERP picture (slice S2).** Below the building: the documents of the trade cycle, in order (requisition → order → shipment / receipt → invoice → matching → payment → inventory →
posting → costing), and groups beside it (master data, accounting setup, request, the dictionary, who may, the op log). An ERP table lights the document its WINDOW belongs to, with
the window's name on the tile. Table → window is the dictionary's own (`scripts/gen_erp_model.js` reads `erp/ad_seed.db` into `erp_model.gen.json`: the Zoom window of `AD_Table`, and
its purchase-side window; else the tabs that hold the table). Window → document is the hand-kept `"erp"` part of `light_model.json`. A table whose window is in no document is another
module's (manufacturing, projects …): listed under "Not on the picture" with its window, not drawn. After the dictionary changes: `node scripts/gen_erp_model.js`.

A table is ONE row whatever app touches it (`CF_Table.Apps`), so a table shared by the viewer and the ERP shows both apps' readers and writers.

**The writers contract** (`viewer/questions.json`, `modeller/questions.json`, `erp/questions.json`): per table an app writes, the files allowed to write it, extracted once and frozen.
`node devtools/code-facts/code-facts.js contract` fails when a file not on a table's line starts writing it, or a new table has no line, and prints
the line to add. `code-facts dict --declare` adds what is missing and never removes.

**The direction** (JASAD §SOC S1): an app uses `common/`, never another app, and `common/` uses no app. The files taken across today are lines `{"question":"takes <file>"}` of the same `<app>/questions.json`
(also `capex/`, `nl/`, `pdf/`, `sql/`); a new one fails `code-facts contract` and CI, and the message names who takes it, `common/` as its better home and the line to add. A line nothing uses any more is printed for you to remove,
and the count (`code-facts ratchet`, `cross_app_files`) may only fall. Ask: `q @cross-app` · `q @cross-app viewer`. Read from the parsed code, the manifests and the pages' script tags, never from a comment; a path built at
run time is listed, not judged; a page opened or a zip offered is a link, not a file taken; the two plugin folders `hr_bim_asset/` and `geomapping/` are judged like an app.

Witnesses: `scripts/tests/witness_table_contract.js`, `scripts/tests/witness_code_dict_window.js`, `scripts/tests/witness_code_dict_window_live.js`, `scripts/tests/witness_code_dict.js`, `devtools/code-facts/tests/witness_cf_query.js`, `erp/tests/witness_dev_tools_plugin.js` (DEV9, DEV10).

## The JASAD rule: how code is written here (people and AI sessions alike)

JASAD ("JS in AD") is this code described in a dictionary: its tables, who writes them, the shared object's fields, each function's
steps and calls. The dictionary can only describe code written in shapes it reads. So new code is written THROUGH it. An AI session
follows these lines as it follows any project rule; a person follows them for the same reason.

**1. Look before you change.**
```
node devtools/code-facts/code-facts.js about <noun> [<noun>]       # what we already have: tables, EVERY function that writes them (whatever its name), § tags, what a file's header or the comment above a function SAYS (rows `says`), witnesses
node devtools/code-facts/code-facts.js context <file>              # what the indexes say about the file
node devtools/code-facts/code-facts.js impact <file> <function>    # what you must re-check if you change it
node devtools/code-facts/code-facts.js q @concepts-of <file>       # the concepts (a room, a storey, a grid) whose chain this file is part of; q @concept room = the whole chain, from the source's category to the witnesses
```
A lane keeps a concept's chain as rows of a tracked `concepts.json` (`{stages, rows: [{concept, stage, kind, name, where, note}]}`); the dictionary reads every such file (`CF_Concept`), and `impact --changed` names the concepts of your change.

**2. Check before you push.** Run `code-facts check --ci`: it runs CI's own fast checks (the steps of the `fast-checks` job, read from `.github/workflows/ci.yml` itself, so
the list cannot drift; the browser job cannot be run locally). A few minutes under `nice`; each step's output is in `logs/ci_local/`; `--list` shows the steps and what it skips, `--only <name>` / `--from <nn>` narrow it.
```
node devtools/code-facts/code-facts.js check --ci                  # CI's fast checks, here: §CI_LOCAL ... verdict=PASS before you push
node devtools/code-facts/code-facts.js impact --changed            # the witnesses your change should run: run them
node devtools/code-facts/code-facts.js run <witness> [<witness>…]   # start a witness the one way (a browser one too): module folders set, its own § line read, the run recorded
node devtools/code-facts/code-facts.js impact --changed --gate     # BEFORE YOU MERGE: every witness that proves a changed function has a recorded PASS on this state of the files, else BLOCKED
node devtools/code-facts/code-facts.js contract                    # every table writer is declared
node devtools/code-facts/code-facts.js advise <file>               # what CI would say about this file (the add-on shows it on save); --fix declares a new writer
```
**A change is judged by what changed** (JASAD §SOC S2): a file whose diff is comments and blank lines only (the parsed code before and after is the same) asks for no witness and is named as left out; it is still judged when a
changed comment holds what a tool reads (`PROVES:`, `@answers`, `KEEP:`, `LEGACY:`, `OURS:`) or a § tag, witness name, Java line or `prompts/` file in it changed. A changed line belongs to the innermost named function that
holds it; the function around it is asked too when no call to the inner one is known, and a witness only the function around it leads to is printed as left out, never dropped unsaid.

The gate (`§IMPACT_GATE … verdict=PASS`) runs nothing: it reads the records that `code-facts run` writes, and prints the command for what is missing. A run made before a later edit of a changed file is STALE.
Witnesses known to be red on main are rows of `tests/known_red.json`, each with its reason; the gate lists them every time and does not block on them. Paste the `§IMPACT_GATE` line in the pull request.
Witnesses over 120 s are rows of `tests/nightly_heavy.json`: with no run on your tree the gate lists one as `NIGHTLY` and does not block, so a break only it sees is found by the next night run, on main. Run it yourself when your change is about what it proves.
*Why: a change passed every check with 45 witnesses listed and none run, and broke a published guide whose witness was on that list (bim-ootb #4387).*

A new writer of a table needs its line in `<app>/questions.json` (`node scripts/gen_code_dict.js --app <app> --declare` adds it). CI fails without it.

**3. Write in the shapes the dictionary reads.** Copy how the app already does it (`code-facts q @writers <table>` shows the
statements in use). Without a rule for it in the dictionary, added in the same pull request and said in its text:
- no new name for the shared object (`A` / `APP`), no use of it the index cannot tie;
- no new database handle name;
- no SQL assembled at run time where a literal works;
- a plain row save in the Viewer or the Modeller goes through `DictSave` (`common/dict_save.js`: insert, replace, insertIgnore, update, remove, clear, and `prepare` for a loop), not a hand-written
  statement; every `DictSave` call has a row in `common/tests/dict_save_sites.json`, or W-DICT-SAVE fails, in CI too, and prints the command: a save you write new is declared with
  `node scripts/dict_save_freeze.js --new <file>:<line>` (refused when it replaced a hand-written save: that is a move); before you move an old one, freeze it
  (`node scripts/dict_save_freeze.js <file>:<line>`; one that stays hand-written beside a moved one is listed with `--stays "<reason>"`); a moved save changed on purpose is
  `--new … --changed`, a deleted one `--drop <file>` (the ratchet `hand_written_row_saves` may only fall);
- a new field of the shared object is plain-named and has a reader: `code-facts broken` after a change lists every line that reads a field nothing sets any more (as an editor lists compile
  errors), and `code-facts unread` lists the fields set for nobody (`unread --reasons` says why each stays; `--cut --write` removes the ones safe by rule; `fences.json` names the files it never edits; a field set on purpose for nobody in the code, such as a console probe, carries `// KEEP: <why>` on the line of its write and is then listed as kept, never cut; `unread --twice` lists the functions defined in two files of one app); in the editor: **Code Facts: What did my change break?** puts the same rows in the Problems list, and **Code Facts: Fields this file sets that no app code reads** marks them in the open file);
- after you change a CREATE or an ALTER: `code-facts broken --tables` lists each SQL statement and `DictSave` call that SQLite accepted at the base commit and refuses now, with its message
  and the CREATE that changed (the button above shows these too). It judges what the Code Dictionary reads: app `.js` / `.mjs`, not pages, tests or a table name built at run time; a changed
  table is judged against the code's own CREATE, also when a reference database holds a table of that name; what still cannot be judged is listed as `not judged` with the reason
  (a CREATE put together at run time, another file's CREATE left as it was, a table only the ERP's start creates);
- before you ask for a review: `code-facts review` gives the review of your branch as rows (Kind, File, Line, What, Verdict, Do) against the commit it left `origin/main` at: new tables and writers and
  whether they are declared, new saves, statements SQLite cannot read, fields, globals, § tags, witnesses, gated numbers that moved, and each changed file the dictionary did not read. `MOVE`, `DECLARE` and
  `BROKEN` are yours to do, the rest is information. `--md` prints the same rows for the pull request, `--all` adds the ratchets no gate reads; in the editor: **Code Facts: Review my branch**. It gates nothing;
- then `code-facts impact --changed` lists the witnesses of the functions you changed, those that PROVE a changed file first and the ones that only name it counted in
  one line; `--run` runs the fast ones (`tests/ci_fast_tier.json`) one at a time and reads each verdict from the witness's `§` line; every other one is listed with why it was not run (in the
  editor: **Code Facts: Run the witnesses of my change**). It gates nothing;
- a witness that opens a building in a page serves it with `serveBuilding` of `witness_kit/serve.js`, under its real name: under another name the page never gets `buildings/patches/<file>.sql`
  (`node scripts/count_serve_alias.js` lists the tests that still do);
- the words after a file on a `PROVES:` line hold no comma (a comma starts the next file);
- no classes or ES modules in app code (the apps are script-tag files; the plugins are the exception that exists).

**4. Start new things from a row:**
`code-facts new` (a writer, a shared field, a witness, a saved question; a dry run unless `--write`) · `code-facts pattern <table> --mode R|W` (the app's own statement
shapes, most used first; `--insert 1` prints one to paste, and the add-on's *Code Facts: Insert a read / write of a table…* puts it at the cursor) · `code-facts ratchet --gate`, on main and in CI (the dictionary must not read less after your change; a worse number is accepted only with
`--accept <name> --why "<reason>"`).

**5. Ask before you write, and paste the answer.** A pull request that changes app code (the apps and `common/`) carries what these say about it: paste the rows of
`code-facts review --md` (the review of your branch as rows: it holds what `broken`, `contract` and `advise` say of each changed file) and the `§IMPACT_GATE` line.
*Why: a run of merged changes passed every gate, and what it missed was in no gate's sight: nobody had been shown that.*

**6. A file the tools cannot read is said, not worked around.** If `advise` answers "not a file of …", or a statement is `UNKNOWN` or `DYNAMIC`, the pull request says so in one line and names the
roadmap item that would close it. It does not restate a `CREATE`, and does not keep a second save, to satisfy a tool.
*Why: a shared table got a restated `CREATE` and a second save of its rows because `common/` was in no app of the dictionary.*

**7. One owner, one save.** A table's save is written once. A helper that "can also write" the table is a second implementation until something calls it: do not ship it.
*Why: `ModelViews.writeRows` is called only by its witness, beside the save the app really runs.*

**8. Rules become rows, and the pull request counts what it deleted.** When a change replaces cases in code with data (a preset, a per-class branch), its text gives lines + / − and names the special cases gone.
*Why: the Modeller's 2D views did exactly this (its three viewer files lost 283 lines and gained 139). It is the standard, said so the next session copies it.*

**9. Cite the oracle at the line.** A function that ports a legacy behaviour names it in its comment as `<Class>.java:<line>`, the form the dictionary is planned to read.
*Why: the ERP changes all did; reading it (roadmap R6, not built) turns the habit into navigation.*

**10. A tool that surprises you is a finding.** A wrong completion, a hover that names the wrong file, a count that moved for no reason: stop and write it in the lane's file, with the command that showed it, before working around it.
*Why: the dictionary tied a module global's local name by a file-wide name match (mended by JASAD R2, bim-ootb #4318), and it stood for weeks because every session took its answers as given; one odd completion row was the whole lead.*

The reasons and the build specs: BIMCompiler `prompts/JASAD_ROADMAP.md` (C2, E1, letters I and O), the JASAD Developer Guide (how to use) and the JASAD Technical Guide (how it works).
