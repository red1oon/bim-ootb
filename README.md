# BIM OOTB
### Two databases. One browser. Zero install. No permission required.

[![CI](https://github.com/red1oon/bim-ootb/actions/workflows/ci.yml/badge.svg)](https://github.com/red1oon/bim-ootb/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Status: Alpha](https://img.shields.io/badge/Status-Alpha-red.svg)]()

> **⚠ Alpha software.** Expect sharp edges, breaking changes, and missing features. Not for production use.

A building is a manufactured product with coordinates. Drop an IFC file into a browser tab and watch it become what it always should have been — a thing you can query, cost, schedule, and *own*. No installer. No seat license. No server to rent. No salesman to call.

Beside it runs a full ERP kernel, folded from the Compiere → ADempiere → iDempiere lineage, that reproduces a real ERP's books **to the cent on every scenario compared against a live iDempiere** ([what is and is not measured](https://red1oon.github.io/BIMCompiler/FeatureComparison/#how-closely-the-kernel-matches-legacy-idempiere)) — serverless, offline, in the same tab. The building becomes a procurement order. The order becomes accounts. All of it from one signed log you can replay and verify yourself.

## The higher picture — a BIM data-first value model

Building data lives in many tools — the authoring tool, the IFC export, the checker, the 4D planner, the estimator, the ERP — and every hand-off copies facts, drops some, and leaves nobody able to say which copy is right. BIM OOTB's role is the **data layer across those tools**: a building held **once**, **owned once**, and **proven equal to its source**. One SQLite kernel per building, one signed operation log, the same discipline that pairs our ERP kernel to a live iDempiere.

**In one minute:**
1. **One parent per building** — the authoring file the user holds (a `.rvt` for a Revit building, the IFC for an IFC-only one). Our model is its **twin**, judged by parity against the source. A difference is fixed on our side, never excused.
2. **One owner per field** — **R** the authoring file · **O** our overlay (what the source has no field for: 4D dates, 5D build-ups, site notes, ERP links) · **E** the ERP (prices, orders) · **M** a stamped, regenerated mirror. A fact is entered once, in its owner.
3. **Other tools are parents or consumers per field, not rivals** — Solibri and Navisworks take a derived model and return issues (BCF); Synchro is the natural parent of 4D dates when a user plans there; Bentley's files are the parent of Bentley buildings. We reach them through open lanes first: IFC, BCF, IDS, DXF, schedule tables.
4. **One chain, no redundancy** — 2D drawings and 3D geometry derive from the parent; 4D time, 5D cost and 6D/7D asset facts hang on the same element key; the ERP links by that key. Revit stays where elements are *created*; we **maintain and interoperate**, on any device the licensed user already has.

### What the Revit (`.rvt`) mapping adds over using IFC alone

Measured on the public MIT sample `2024_Core_Interior`, with Revit 2026.1 as the reader of our written files (counts only; no private models):

| | IFC only | With the `.rvt` mapping |
|:---|:---|:---|
| **Rooms** | only if the exporter's "rooms" setting is on; some exports duplicate spaces | the 116 rooms are read from the `.rvt` itself; injecting them with the `.rvt` winning over the IFC is the next build |
| **Family parameters** (frame, rail, panel widths, switches) | dropped by the export | read on **65 of 65 doors and 83 of 83 windows** |
| **Identity** | a GlobalId per element | keyed on the Revit UniqueId so every edit and mirror lands on one element (the per-class coverage count is the next witness) |
| **Parity** | "the export looks right" | per-class counts against the source (the fidelity measure is specified) and a catalogue of what the IFC export loses (the generator is the next build) |
| **Direction** | one way (out) | **back in**, to the user's own local copy. Read back by Revit 2026.1: window Marks (6 of 6 kept after Revit's own re-save), column and wall position, delete, type swap. Checked by independent readers only, not yet opened in Revit: Comments on windows, walls and doors, door Mark |
| **Validation** | none after export | independent readers, a six-layer format gate, "nothing else changed", then Revit itself opens the copy |
| **Light work away from a seat** | needs a Revit seat | designed: capture on a phone or another device, relay a small signed change file, the licensed desktop applies it to a local copy, nothing uploaded (the change-file and relay pieces exist; the `.rvt` device path is not wired yet) |

**Stated plainly:** this is an **alpha proof of concept** on one public sample. Creating elements is out of scope (that is Revit's role). Rooms and some door data go through our overlay because the write engine does not support those classes. The `.rvt` held no construction schedule or cost in the files we checked, so 4D and 5D data come from our overlay, not from Revit. Writing a Revit file needs the user's own licence; the legal basis for the interoperability work (US) and its limits are in the [Modeller guide](https://red1oon.github.io/BIMCompiler/ModellerGuide/). Revit and Autodesk are trademarks of Autodesk; this project is independent and not affiliated. As far as we know, we are the first open-source (FOSS) project to write back to a Revit file this way, standing on RvtIO (MIT), rvt-rs (Apache-2.0) and reviter.
**Full design** (fields, owners, validation ladder, the other tools as parents or consumers): [`prompts/RVT_FIELDSET.md`](https://github.com/red1oon/BIMCompiler/blob/master/prompts/RVT_FIELDSET.md).

---

### Why this exists, who is behind it, and how it is built

**Why this exists, plainly.** The big tools are cathedrals — and cathedrals are worth building. They house real work, they employ brilliant engineers, they carry decades of hard-won domain knowledge. This stands on all of that, gratefully. What it adds is a **bazaar beside the cathedral** — open, composable, running in a browser tab — because the best ideas in this industry deserve to reach the widest possible hands. The ambition is to become the first truly unified BIM-ERP platform: not by displacing what came before, but by taking the next step nobody has taken yet.

**Who's doing this.** I'm Redhuan D. Oon — *red1*. I helped found the ADempiere ERP project in 2006, arriving with a Java ERP and PostgreSQL background — now facing an entirely new but exciting learning curve. One person, a machine, various AI led by Claude Code as pair programmer that overworks and overdrank, and a genuine curiosity about how far the discipline can actually stretch — watching a building become a procurement order, watching geometry fold into accounts, watching it all fit inside a single browser tab.

**How it's built — the only three rules.**
- **Extract or compile, never invent.** Every number traces to a real source.
- **Talk is cheap.** Every claim here has a witness you can run; corrupt the rule and the number goes wrong. If it doesn't reproduce, it isn't true.
- **In the open, or not at all.** MIT-licensed, because a tool you can't fork is a tool that owns you. (The ERP parts ported from iDempiere are GPL-2.0, as their origin requires: see [License](#license).)

It won't replace Autodesk or SAP this year. It already does things they were never shaped to do — and it gets closer every week, mostly because it's a genuine blast to build.

**This README is the doorway, not the house.** The works — the proofs, the changes, the arguments — are in the docs and the commit log below. Scour them, break the thing, send a fix.

- ▶️ [Open the live app](https://red1oon.github.io/bim-ootb/) · [Watch the film](https://youtu.be/hnLYNcRihzs)
- 🧭 [What's landed vs the frontier](https://red1oon.github.io/BIMCompiler/StrategicIndustryPositioning/)
- 📜 [How it got here — Federation → Compiler → Browser](https://red1oon.github.io/BIMCompiler/PROJECT_CHRONOLOGY/)
- 🌱 [Push it further (start here)](https://red1oon.github.io/BIMCompiler/CONTRIBUTING/)

*Build it like you mean it. Give it away like it's nothing.*

— Redhuan D. Oon · MIT Licensed · 2025–2026

---

## BIM side

A browser-native IFC viewer — no server, no cloud subscription, no install. Open a URL, drop an IFC file, view a full model with scheduling, cost and clash, all in one tab.

- **3D/2D Viewer** — IFC2x3 + IFC4, parsed entirely in-browser via web-ifc
- **Clash Detection** — rule-based spatial clash with snag tracking
- **4D Time Machine** — construction sequence playback from BOM data
- **5D Cost Estimation** — 17 country rate templates, Excel export
- **BOM Engine** — Bill of Materials extraction and verb expansion, fully in JavaScript
- **Rosetta Stone benchmarks** — every geometry claim verified to 0.000 mm against the original IFC extraction; position, rotation and facing each have a named witness script, run before a commit lands (a working habit: CI runs about 20 of the 1,491 witness scripts, the code-structure and tool checks, not these geometry ones)
- **System Monitor** — live health dashboard under the System login: service-worker version, release row linked to the auto-cut GitHub release, op-log gauge, field vitals that animate on open
- **PWA** — works offline after first visit
- **18 Languages** — auto-detected from browser locale

<details>
<summary><b>Bigger topics shipped recently</b> (click to open the full list)</summary>

- **2D drawings → 3D model, including scanned paper plans** — vector PDF and DXF drawing sets convert in the Modeller (Pill ▸ Open ▸ *Open 2D drawings*); a real scanned 4-page German house plan (200 dpi) becomes a complete model with one command in the reader (walls, openings, stair, the open void and its guard, gable walls, a 22° roof with the measured eave). The reader measures independently and checks itself against what the drawing prints (void depth 2.253 m vs printed 2.25). **Check it yourself: [the 7 public sheets + how to prove the result](samples/german_house_scan/)** (witness 12/12, 94 elements, 0 errors) · [the 2D drawings guide](https://red1oon.github.io/BIMCompiler/DXF2BIMGuide/) · [status, method and roadmap](prompts/PDF2BIM_VECTOR_PROBE.md)
- **Universal history timeline** — one merged op|view stream in a shared `common/history_bar.js`, retiring the legacy grid-undo bar; recording-depth toggle; persists and recalls across page-leave / tab-close / return
- **Typed natural-language query** — type a question in the viewer bar → SQL → answer + 3D highlight; 92/92 across 7 buildings (EN/Malay/Swedish), zero drift
- **Talk to it — typed or spoken, no AI model, no server** — the viewer's **Find › Ask** and the ERP's **How To** panel each carry a **Talk** button: ask out loud (*"There are 133 doors."*), say a storey to select it and hear its cost, say *send to ERP* then *yes* to make a Project Order, open any ERP record by *number* + digits. A closed per-moment vocabulary (yes · no · next · stop …), speech recognised on the device (offline model downloaded once only when the browser has none), every spoken number checked against SQL by its witness — **[the guide](https://red1oon.github.io/BIMCompiler/NLGuide/)**
- **Find / Revit+ Lens** — uniform depth model (ghost / group-solid / shine-through item), room·material·phase·storey lenses, x-ray (Alt+X), tight-FOV group-zoom drill
- **Alt+X envelope ghost** — disc-coloured instanced bbox wireframes (free, no hang) — see the model's skeleton through its skin
- **Precision camera** — Auto-Pivot live re-centre orbit (room-centroid / selected element), keyboard cluster
- **Synthesized SFX** — zero-asset cinematic audio overlay (Time-Machine score, nav cues, surface-aware ray-blast)
- **DAGeVu authoring modeller** (`modeller/modeller.html`) — a browser BIM *authoring* surface beside the viewer: an occt-wasm B-rep kernel as a pure `ops → mesh` function, where the signed op-log **is** the feature tree and geometry is a deterministic fold. Insert library components at LOD from a BOM-hierarchy catalog (real meshes), drop a whole house / floor / room as a recursive BOM-assembly, sketch with a planegcs constraint solver, sweep / fillet / chamfer — all replayable and reversible. Real buildings with rooms, storeys and typed cross-edges load as resident assemblies; the 3D construction grid is the active authoring frontier. Renamed from "Bonsai" to avoid a brand clash
- **Connect Scene** — shared cross-surface context over the one op-log: selection, timeline and identity cross between the DAGeVu modeller, the viewer and the ERP while the surfaces stay separate (one log → two folds that co-vanish on undo)
- **4D/5D Schedule Editing + P6/MSP interop** (Time Machine panel) — a full authoring arc inside the viewer's own Time Machine: the Gantt drawer edits directly (drag to move, edge-pull to resize, drag-to-link, marquee group move, typed dates), CPM float/criticality is auto-recomputed after every edit, and the panel's ⇄ P6/MSP section imports Primavera P6 (.xer/PMXML) or MS Project (MSPDI) programmes onto the model, exports MSPDI/PMXML/XER, and grades an imported schedule against the building's own quantity + labor-rate estimate (Diff vs Model)
- **BIM OOTB Film-Maker** (Alt+C) — a full cinematic film computed from the model's own room graph in under a second (dive → main hall → walk out a real door → exterior orbit), no camera path authored by hand; a drag-to-edit dialog lets you pivot or slide any leg before recording. I found no other BIM tool offering this. [Watch the film](https://youtu.be/sUTscAgnQMc)

</details>

→ **Read the paper:** [BIM OOTB Feature Paper](https://red1oon.github.io/BIMCompiler/FeatureComparison/)

## ERP side — Kernel-ERP (Op-Log Engine)

**Open `erp/erp.html`.** The same browser that renders the building also runs **Kernel-ERP**, an ERP kernel folded from the iDempiere lineage (Compiere → ADempiere → iDempiere). State is a *deterministic fold over a signed operation log* — a fact is computed by replaying the log, not stored as a guarded scalar — so it runs serverless, over SQLite WASM, and works offline. iDempiere's Application Dictionary (~925 tables) is re-expressed as five relations plus verbs, and the *same* op-log that drives the model folds a building into a procurement order.

<details>
<summary><b>The ERP side's long sprint, in order</b> (click to open the full list)</summary>

- **AD renderer** — `erp/erp.html`: every window, tab and field rendered live from the Application Dictionary in SQLite WASM; multi-tenant, `?login=` demo auto-login, shareable context (Share pill captures *and* restores), mobile cards ≤760px
- **Talk in the How To panel** — type a few letters for a list with colour bands (record counts), the answer's menu row lights up, its links become buttons, **Talk** answers in one sentence and offers the next step; `#number` or spoken *number* + digits opens a record of any window (the legacy windows stay legacy — Talk lives only in the help extra)
- **iDempiere client** — `erp/idempiere.html`: the same AD framework rendered as an iDempiere-flavoured client, with a real Odoo Client 12 tenant folded in as a second renderer
- **Lens family** — over the one op-log: durable, drag-to-`SET_STATUS` **Kanban** (Odoo-marvel cards), chat-as-inbox **feed-fold**, **Pivot**, **Data Globe** graph, Accts-Posted ledger lens — one-tap Graph ⇆ Kanban; plus the standalone **uniCenta-style till and kitchen** (`erp/till.html`, `erp/kitchen.html`). [Table of every lens, shipped vs concept](https://red1oon.github.io/BIMCompiler/ERPUserGuide/#other-views-of-the-same-log-the-lens-family)
- **⚖ Rule pill** — *lifecycle-as-data*: "when may this Order Complete" is itself a signed, reversible op that re-folds live; client-scoped to the logged-in tenant, honest-disabled
- **One signed op-log** — the live write path is genuinely signed; gated signed **Complete** governs the CO lifecycle; GL debits == credits self-verify on every hop
- **Glassbowl** — `erp/glassbowl.html`: the engine rendered *from its own data* — the kernel inspecting itself
- **Migrate / Install** — pick-your-ERP dialog + the **Odoo Migrate Agent** (`erp/odoo_agent/`, self-contained `.zip`): a native *delegate-to-install* agent — the browser never touches your Odoo; you run it locally, it folds your order→delivery→invoice chain to `odoo_chain.json`, and Install persists the merged tenant so it survives reload
- **iDempiere fidelity** — `erp/idempiere.html` is made indistinguishable from real iDempiere: classic ADWindow chrome, one toolbar, folder tabs, in-place CRUD, Zoom-Across where-used drill, dirty-exit gate. Non-native extensions live on a `⋯` pill rail. Diffed to the cent against a real `idempiere_test` instance
- **AD_Process as a fold** — iDempiere's stored processes are re-expressed as deterministic op-log derivations (no new verbs, gated to the ported document family, consequences *extracted* not invented): project → Sales Order (164), Sales Order → shipment (118) and → invoice (119), plus report folds (M_InOut, M_Movement, M_Inventory, C_Project, PP_Order, C_Payment)
- **Genesis / System Admin** — an Initial Tenant Setup wizard *births* a tenant as a signed op-log and posts it to the cent in-browser; a born tenant becomes a login-able resident client. A System login reaches a System Monitor and a Plugins & Releases surface

</details>

A proven kernel and architecture, not a finished ERP. The constituent techniques are established (event sourcing, hash-chained ledgers, single-writer-at-the-edge, local-first); the contribution is their composition under ERP semantics and the BIM↔ERP unification. Honest about gaps — SAP S/4HANA folding is not-run, B1 is a mock — see the paper.

→ **Read the paper:** [Migrate & Compare — legacy ERP vs the WASM event-sourced browser](https://red1oon.github.io/BIMCompiler/MigrateComparisonPaper/)

---

## Roadmap

**ERP — two big objectives, both built.** The kernel has been folded forward into two op-log-native apps:

1. **uniCenta POS** — *landed* as a standalone till, kitchen and branch-admin screen, driven by replenishment (the POS lifecycle as folds over the same ledger). Guide: [Till & Kitchen User Guide](https://red1oon.github.io/BIMCompiler/TillUserGuide/).
2. **Warehouse mobile walk** — *landed*: a phone-first pick/put-away "walk the aisles" app over the same tenant ([ERP guide §10](https://red1oon.github.io/BIMCompiler/ERPUserGuide/#10-warehouse-walk)).

**BIM — authoring.** The DAGeVu modeller (above) now brings B-rep authoring to the browser over the op-log; next:

1. **Modeller 3D Grid** — the DAGeVu modeller now drives authoring through a live 3D grid (stretch ≠ scale, wall-opening containment, conformity indicators); the old 2D canvas overlay has given way to this as the active frontier.

**Common — across both engines.** *Connect Scene* now shares selection, timeline and identity across the modeller, the viewer and the ERP over the one op-log; next:

1. **Parallel history timeline** — a single scrubbable op|view timeline running side-by-side across the BIM building *and* the ERP context over the shared op-log.

---

## Architecture

About 1,100 JS and HTML files of app code: 1,034 JS files (316,459 lines) and 63 HTML pages (38,665 lines), measured 2026-11-18 with bim-compiler's `scripts/code_arch/size_stack.sh` (the same tool that counts the witnesses: 2,151 files, 288,521 lines; and the third-party libraries: 131 files, 421,186 lines). Vanilla JS: no framework, no build step, no server dependency.

Application state lives in **two SQLite databases** queried via sql-wasm — one for the BIM model, one for the ERP Application Dictionary. Three.js r184 ESM handles rendering with BatchedMesh and distance-based LOD; IFC files are parsed client-side by web-ifc and stored in IndexedDB. Both engines share one signed operation log.

```
index.html            — Landing page (gallery + IFC import)
index2.html           — Morpheus front door ("choose your door" launcher)
viewer/               — BIM engine
  viewer.html         — 3D viewer (read-only)
  connect_scene.js    — cross-surface op-log bus (selection/timeline/identity)
  scene.js            — Renderer, camera, lighting
  streaming.js        — DB streaming + mesh construction
  measure.js          — Clash detection engine
  import.js           — IFC/mesh import pipeline
  ...100+ modules
  lib/                — Three.js, sql-wasm, web-ifc
  locales/            — 18 language packs
  rates/              — 17 country rate templates
modeller/             — DAGeVu authoring engine
  modeller.html       — DAGeVu B-rep authoring surface
  bonsai_kernel.js    — occt-wasm B-rep kernel (ops → mesh)
erp/                  — Kernel-ERP engine
  erp.html            — ERP OOTB (Application Dictionary app)
  idempiere.html      — Kernel-ERP — iDempiere-faithful client, folded from SQLite WASM
  glassbowl.html      — the engine rendered from its own data
  erp_kernel.js       — op-log fold + verbs
  kernel_ops.js       — operation verbs
  erp_signer.js       — hash-chained signed ledger
  rule_fold.js        — client-scoped validation rules
  ad_process.js       — stored processes re-expressed as op-log folds
  genesis.html        — Initial Tenant Setup (births a tenant as a signed op-log)
  system_tenant.js    — System Administrator surface (Monitor, Plugins & Releases)
  kanban_lens.js      — Kanban lens   chat_lens.js — feed-fold inbox
  ad_graph.js         — Data Globe    ad_ui.js — AD renderer
  odoo_agent/         — native delegate-to-install migration agent
  docs/               — ERP feature specs
```

## 32 Pre-loaded Buildings

The gallery includes 32 IFC buildings from public datasets — from a simple house (487 elements) to a hospital (40,086 elements). Building databases are served from OCI Object Storage; the viewer code is served from GitHub Pages.

## Deploy

`git push` triggers CI (badge above). Merge to `main` deploys to GitHub Pages.

Building databases (.db files) are hosted on OCI Object Storage (`bim-ootb` bucket) and are not in this repo.

See [GH_DEPLOY.md](GH_DEPLOY.md) for details.

## Development

**Changing the code, with or without an AI:** read [JASAD.md](JASAD.md) first. It says why this project describes its own JavaScript as tables, and links to the developer guide, the technical guide and the course.

```bash
# Local dev server
cd bim-ootb
python3 -m http.server 8000
# Open http://localhost:8000

# Run tests
cd tests && npm install && npx playwright test
```

**Where the pieces come from.** This repo is the whole app: `index.html` (landing), `viewer/`, `modeller/`, `erp/` and `common/` are served as they are, with no build or assembly step; only the service workers (`*/sw.js`) are generated at deploy time (`node scripts/gen_manifest.js --sw`). The landing page's `<script>` tags are generated from `viewer/modules.json` by `scripts/gen_manifest.js`. Building databases are not in git (see Deploy above). If you copy the site elsewhere, no file has to be fetched from another repo.

**Visitor counter.** The landing page loads a GoatCounter beacon **only on the project's own site (`red1oon.github.io`)**; on localhost, a self-hosted copy or any other host nothing is loaded and nothing is sent. The self-host installer (About box → self-host) also removes the beacon and the Live Stats link from the copy it unpacks (`scripts/selfhost_strip_beacon.py`; proven by `tests/witness_selfhost_no_beacon.js`). On the project's own site `?ignore-me` keeps your device out of the count.

**Tests and the server port.** The Playwright suite starts its own static server on port 8080 and refuses to run if something already holds that port (it no longer silently reuses it), so stop any dev server on 8080 first.

## Writing standard for reports

Anything written for management or a client holds to the standard of the [discussion paper](https://red1oon.github.io/bim-ootb/reports/software_tco_cfo_paper.html) ([source](reports/software_tco_cfo_paper.html)):

- **Answer first.** The decision and the key figures fit on the first screen; detail follows.
- **Plain words.** Short sentences, no unexplained jargon, readable by someone outside IT.
- **Every figure says what it is:** sourced, estimated or assumed. Different kinds of money are never added together.
- **State the limits** beside the claim: what is not built, not proven or not audited, and the evidence that cuts against us.
- **Check before publishing:** claims against the code and the sources, links opened, the whole page read once through.

## Built with

| Library | Version | Purpose |
|---------|---------|---------|
| Three.js | r184 ESM | 3D rendering — BatchedMesh, DLOD, post-FX (EffectComposer/SSAO/Outline), WebGPU build |
| SQLite WASM (sql.js) | 1.10.3 + FTS5 | the database for **both** engines — BIM model + ERP Application Dictionary, in-browser |
| sql.js-httpvfs | bundled | range-read streaming of remote `.db` files (load only the pages you touch) |
| web-ifc | 0.0.77 | IFC parsing (IFC2x3 + IFC4), client-side |
| occt-wasm (OpenCascade) + planegcs | bundled | DAGeVu authoring — B-rep kernel (`ops → mesh`) + sketch constraint solver |
| Canvas 2D | native | 2D plans, dimension chains, door arcs, grid overlay, clash/snag, print sheets, Time Machine |
| SheetJS / ExcelJS + FileSaver | 0.20.3 | Excel export |
| Chart.js | 4.x | BOQ / cost charts |
| qrcode.js | bundled | QR share codes |
| bigdecimal.js | bundled | exact decimal GL math (no float money in the ERP ledger) |
| SimplexNoise | bundled | procedural ground / sky textures |
| Service Worker + Web App Manifest | — | PWA / offline-first |
| IndexedDB · Web Workers · BroadcastChannel | native | IFC import store · off-main-thread SQLite/import · cross-tab history sync |

## Two repos, two roles

| | **bim-ootb** (this repo — the main gate) | **[BIMCompiler](https://github.com/red1oon/BIMCompiler)** (the origin) |
|:---|:---|:---|
| **Is** | the product: viewer, DAGeVu modeller, Kernel-ERP, the Revit connector's Modeller side | where it was born and where it is **specified, witnessed and documented** |
| **Holds** | app code (vanilla JS, no build step), the signed op-log kernel, the building viewer, tests | the docs site (red1oon.github.io/BIMCompiler), the living specs (`prompts/`), witnesses and oracles (`scripts/`: parity runner against legacy iDempiere, the Revit file readers and writers), the original Java compiler |
| **Start here if you want to** | open it, use it, fork it, send a fix | read the proofs, the design papers and the history, or run a witness |

The Java compiler (extract, compile, six gates) was the early base; the browser framework in this repo replaced it as the main line in 2026. It stays in BIMCompiler as the reference implementation of the BOM algebra and the Rosetta Stone proofs.

## History

This project is the main line that grew out of [BIMCompiler](https://github.com/red1oon/BIMCompiler) — a BOM-based building compilation engine that began in **October 2025** (concept), became a **Java/Python compiler in January 2026** (21 buildings, 9 verification gates, 1000+ commits), and pivoted to browser-first at **S200 in April 2026** when the viewer outgrew the backend. That parent browser sprint (S200–S271, April 20 — May 23) produced 552 commits and 92 JS modules in 33 days.

Then the browser outgrew the parent: **`bim-ootb` was split into its own repo on 23 May 2026** and has run as one continuous sprint since — **1,274 commits across 966 merged PRs through July 2026**, when it held **208 vanilla JS modules** (119 BIM + 89 ERP); by 18 November 2026 it had **3,501 commits**. The BIM viewer hardened (universal history timeline, typed natural-language query, Find/Revit+ lenses, City Mode) and grew an **authoring counterpart — the DAGeVu B-rep modeller** — while the **ERP engine emerged beside it** as **Kernel-ERP**: the iDempiere Application Dictionary folded into the same browser in JavaScript rather than the original Java, made indistinguishable from real iDempiere — with stored processes themselves re-expressed as op-log folds — then extended to fold a live Odoo tenant through the same signed op-log.

The BOM algebra, IFC extraction pipeline, Rosetta Stone verification, and building database that power the viewer were built over the preceding 6 months in the parent project.

## Links

| | URL |
|---|---|
| **Live viewer** | [red1oon.github.io/bim-ootb](https://red1oon.github.io/bim-ootb/) |
| **Morpheus front door** | [red1oon.github.io/bim-ootb/index2.html](https://red1oon.github.io/bim-ootb/index2.html) |
| **DAGeVu authoring modeller** | [red1oon.github.io/bim-ootb/modeller/modeller.html](https://red1oon.github.io/bim-ootb/modeller/modeller.html) |
| **Scanned German house → 3D (proof sheets + how to check)** | [samples/german_house_scan](samples/german_house_scan/) |
| **Film — BIM and ERP, one engine** | [youtu.be/hnLYNcRihzs](https://youtu.be/hnLYNcRihzs) |
| **BIM feature paper** | [red1oon.github.io/BIMCompiler/FeatureComparison](https://red1oon.github.io/BIMCompiler/FeatureComparison/) |
| **ERP migrate & compare paper** | [red1oon.github.io/BIMCompiler/MigrateComparisonPaper](https://red1oon.github.io/BIMCompiler/MigrateComparisonPaper/) |
| **Glassbowl** — ERP engine as data | [red1oon.github.io/BIMCompiler/glassbowl.html](https://red1oon.github.io/BIMCompiler/glassbowl.html) |
| **Op-Log ERP abstract** | [red1oon.github.io/BIMCompiler/OpLogERP](https://red1oon.github.io/BIMCompiler/OpLogERP/) |
| **Documentation** | [red1oon.github.io/BIMCompiler](https://red1oon.github.io/BIMCompiler/) |
| **Origin, specs, witnesses and docs** | [github.com/red1oon/BIMCompiler](https://github.com/red1oon/BIMCompiler) |
| **OCI backup** | [ootb-dev bucket](https://objectstorage.ap-kulai-2.oraclecloud.com/n/ax3cp6tzwuy2/b/bim-ootb-dev/o/index.html) |

## Contributors

- **Redhuan D. Oon** (*red1*) — architecture, compiler, viewer, ERP engine, everything

## License

**MIT** for this project's own code: Copyright (c) 2025–2026 Redhuan D. Oon, see [LICENSE](LICENSE). Two exceptions:

1. **GPL-2.0 parts of the ERP engine.** Files under `erp/` that carry `SPDX-License-Identifier: GPL-2.0-only` are ported from
   iDempiere / Libero / 2Pack (GPLv2) and stay GPL-2.0, as does the iDempiere-derived data shipped with them (`erp/ad_seed.db`,
   `erp/13-idempiere.db`, the Libero 2Pack zips). Text: [LICENSES/GPL-2.0.txt](LICENSES/GPL-2.0.txt).
2. **Third-party components** (libraries such as web-ifc, OpenCascade/occt-wasm, planegcs; fonts; textures; sample models and
   documents) keep their own licences: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [LICENSES/](LICENSES/).
