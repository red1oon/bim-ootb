# BIM OOTB
### Two databases. One browser. Zero install. No permission required.

[![CI](https://github.com/red1oon/bim-ootb/actions/workflows/ci.yml/badge.svg)](https://github.com/red1oon/bim-ootb/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Status: Alpha](https://img.shields.io/badge/Status-Alpha-red.svg)]()
### One building, one database, one signed log: from drawings to accounts, in a browser tab.

> **Alpha software.** Not for production use. MIT, except the GPL-2.0 parts ported from iDempiere.

BIM OOTB is a suite of browser apps that share one kernel. A building is opened (IFC, Revit, 2D drawings),
held once as a SQLite database, planned, costed, and turned into ERP documents and books.
No server, no installer.

**What it is for: BIM assurance.** Many tools help you make a model; few help you trust one. This suite is an open,
independent check on the building's data and on every change to it, whoever made the change: a person, a script or an AI.
The app decides by fixed rules, shows its working, and says what it did not check. [How, in seven questions](#bim-assurance-seven-questions-and-where-each-is-answered).

**[Open the app](https://red1oon.github.io/bim-ootb/)** · [Film: a Revit file in the browser, to 4D and ERP (2 min)](https://youtu.be/F9U6qZWBWVE) · [Docs](https://red1oon.github.io/BIMCompiler/)

```
 drawings / IFC / .rvt  →  model (SQLite)  →  4D time · 5D cost  →  ERP orders  →  accounts
                              └──────────── one signed operation log ────────────┘
```

**Digital sovereignty and cross-border resilience:** your data stays on your own machine, in open SQLite files, with no cloud account. Host the MIT-licensed code yourself, and no vendor, border or cut line elsewhere can switch you off.

**The Trilogy (Viewer, Modeller, ERP) is the main line.** It is being checked for Beta on the [Beta check sheet](https://red1oon.github.io/BIMCompiler/BetaCheckSheet/); none is Beta yet. Everything else is Alpha.

## BIM assurance: seven questions, and where each is answered

| The question | How it is answered here | Read it, or run it |
|:--|:--|:--|
| Is our copy the same as the source file? | The model is a twin of the authoring file, judged by counts per class against it. A difference is fixed on our side, never excused | [What the `.rvt` mapping adds](#what-the-revit-rvt-mapping-adds-over-using-ifc-alone) · [BIM feature paper](https://red1oon.github.io/BIMCompiler/FeatureComparison/) |
| Did this change break something? | The Modeller makes the change on a copy, counts the problems before and after, and stops a change that adds new ones. The report lists what was checked and what was not | [AI Proposer Guide](https://red1oon.github.io/BIMCompiler/ProposerGuide/) |
| Can an AI be let near the model and the books? | Your AI asks through one connector; the app does the work and judges it. An AI may read, try on a copy and draft. Anything that writes or posts is held until a person confirms | [MCP User Guide](https://red1oon.github.io/BIMCompiler/MCPUserGuide/) · [AI advisory](https://red1oon.github.io/BIMCompiler/ERP_AI_ADVISORY/) |
| Do the disciplines collide? | Clash detection in the Viewer, on the real geometry, with the count a person sees | [Clash Detection](https://red1oon.github.io/BIMCompiler/CLASH_DETECTION/) |
| Do time and cost trace to the model? | 4D dates and 5D costs hang on the same element key as the geometry, and the ERP links by that key | [4D](https://red1oon.github.io/BIMCompiler/TimeMachine/) · [4D/5D](https://red1oon.github.io/BIMCompiler/4D5DAnalysis/) |
| Who changed what, and when? | Every change is one entry in one signed, hash-chained log. A changed line breaks the chain | [Distributed ERP](https://red1oon.github.io/BIMCompiler/DistributedERP/) |
| Can I check the checker? | Each claim has a test you can run, with a deliberately broken case that must fail. A test that judged nothing says so | [`witness_kit/`](witness_kit/) · [How to verify the terms](https://red1oon.github.io/BIMCompiler/TermsHowToVerify/) · [Beta check sheet](https://red1oon.github.io/BIMCompiler/BetaCheckSheet/) |

**What assurance here does not mean.** It is not a certificate. Nothing checks load capacity, and the standards packs are advisory.
A report with no red never means safe, compliant or good: the engineer or professional of record has the last word.
This is alpha software and some of its own tests are red today; the ones known and accepted are listed in [`tests/known_red.json`](tests/known_red.json).

## Start by what you want to do

| I want to... | Open | Guide | Code |
|:--|:--|:--|:--|
| View a building, find things, check clashes ([watch film](https://youtu.be/F9U6qZWBWVE)) | [Viewer](https://red1oon.github.io/bim-ootb/) | [Viewer guide](https://red1oon.github.io/BIMCompiler/BIMUserGuide/) · ask it ([watch film](https://youtu.be/ijcETbx-8Sc)) | [`viewer/`](viewer/) |
| Draw or change a building ([watch film](https://youtu.be/3ZQDB-TriD4)) | [Modeller](https://red1oon.github.io/bim-ootb/modeller/modeller.html) | [Modeller guide](https://red1oon.github.io/BIMCompiler/ModellerGuide/) · first steps ([watch film](https://youtu.be/dQnQ6wZISa0)) | [`modeller/`](modeller/) |
| Turn 2D drawings or scans into 3D ([watch film](https://youtu.be/rUUIiJK1zIk)) | Modeller ▸ Open 2D drawings | [2D guide](https://red1oon.github.io/BIMCompiler/DXF2BIMGuide/) · [sample](samples/german_house_scan/) | [`modeller/`](modeller/) |
| Schedule and cost the building ([watch film](https://youtu.be/PGslV8dOSrc)) | Viewer ▸ Time Machine | [4D](https://red1oon.github.io/BIMCompiler/TimeMachine/) · [4D/5D](https://red1oon.github.io/BIMCompiler/4D5DAnalysis/) | [`viewer/`](viewer/) |
| Let your own AI work on the building and the books, with the app as the judge | | [MCP User Guide](https://red1oon.github.io/BIMCompiler/MCPUserGuide/) · [AI Proposer Guide](https://red1oon.github.io/BIMCompiler/ProposerGuide/) | [`common/door/`](common/door/) · [`modeller/tools/`](modeller/tools/) |
| Run a business (orders, stock, invoices, books) ([watch film](https://youtu.be/A3RM2Uk0QMU)) | [ERP](https://red1oon.github.io/bim-ootb/erp/erp.html) · [iDempiere-style client](https://red1oon.github.io/bim-ootb/erp/idempiere.html) | [ERP guide](https://red1oon.github.io/BIMCompiler/ERPUserGuide/) · new company ([watch film](https://youtu.be/k_zsoNGxqnw)) | [`erp/`](erp/) |
| Run a shop till and kitchen | [Till](https://red1oon.github.io/bim-ootb/erp/till.html) | [Till guide](https://red1oon.github.io/BIMCompiler/TillUserGuide/) ([watch film](https://youtu.be/JjRiZ4BBcCM)) | [`erp/`](erp/) |
| Move from Odoo, Business Central or SAP B1 ([watch film](https://youtu.be/jju8jPw0q28)) | | [Migration guide](https://red1oon.github.io/BIMCompiler/MigrationGuide/) | [`erp/odoo_agent/`](erp/odoo_agent/) |
| Run civil works ([watch film](https://youtu.be/ljf5w9jGvNY)) | | [Civil Works guide](https://red1oon.github.io/BIMCompiler/CivilWorksGuide/) | [`erp/`](erp/) |

## Also in the suite

| Project | What it is | Code |
|:--|:--|:--|
| [Talk / Ask](https://red1oon.github.io/bim-ootb/nl/) ([watch film](https://youtu.be/j6opaFR-0d4)) | Typed or spoken questions, no AI model ([guide](https://red1oon.github.io/BIMCompiler/NLGuide/)) | [`nl/`](nl/) |
| [PDF editor](https://red1oon.github.io/bim-ootb/pdf/) ([watch film](https://youtu.be/s5vebdFe3qw)) | Edit a PDF in place, nothing uploaded | [`pdf/`](pdf/) |
| [Light spreadsheet](https://red1oon.github.io/bim-ootb/xls/) ([watch film](https://youtu.be/mYgU-SNeZn4)) | Edit an .xlsx where it stands | [`xls/`](xls/) |
| [OplogPic, light photo editor](https://red1oon.github.io/bim-ootb/oplogpic/) ([watch film](https://youtu.be/55Ae_aNpzTw)) | Paint with layers in the browser, every stroke undoable; PNG and PSD export | [`oplogpic/`](oplogpic/) |
| [CAPEX dashboard](https://red1oon.github.io/bim-ootb/capex/) ([watch film](https://youtu.be/wkA_szYgABw)) | Project capital spending, executive view | [`capex/`](capex/) |
| [e-Invois check](https://red1oon.github.io/bim-ootb/einvois/) ([watch film](https://youtu.be/oiYojCa6eQg)) | Malaysian e-invoicing: does it apply to me? | [`einvois/`](einvois/) |
| [OpenBIM readiness](https://red1oon.github.io/bim-ootb/readiness/) | Assessment toolkit (research instrument) | [`readiness/`](readiness/) |
| HR and tenancy (demonstrator) ([watch film](https://youtu.be/xIJ9WaDtlzc)) | The building's operate phase ([guide](https://red1oon.github.io/BIMCompiler/HRBIMAssetGuide/)) | [`hr_bim_asset/`](hr_bim_asset/) |
| Teams overlay ([watch film](https://youtu.be/1SQgi18XkaQ)) | Offline collaboration over the signed log ([guide](https://red1oon.github.io/BIMCompiler/TeamsOverlayGuide/)) | [`teams/`](teams/) |
| Standards packs | Clause-by-clause building rules, advisory only | [`standards/`](standards/) |
| Revit and Navisworks tools | Readers, local vault, history scrub | [`tools/`](tools/) |

## For developers

| Part | Where |
|:--|:--|
| Shared kernel pieces used by all apps | [`common/`](common/) |
| How this code is described and changed, with or without AI ([watch film](https://youtu.be/8E6TDQD5vs0)) | [JASAD.md](JASAD.md) · [Developer guide](https://red1oon.github.io/BIMCompiler/DeveloperGuide/) |
| Code Facts: ask the code questions (terminal and VS Code) | [`devtools/`](devtools/) |
| Witness framework | [`witness_kit/`](witness_kit/) |
| Specs, parity runner, original Java compiler, docs site | [BIMCompiler](https://github.com/red1oon/BIMCompiler) |

```bash
git clone https://github.com/red1oon/bim-ootb.git && cd bim-ootb
python3 -m http.server 8000      # then open http://localhost:8000
```

Tests: `cd tests && npm install && npx playwright test`

**Where the pieces come from.** This repo is the whole app: `index.html` (landing), `viewer/`, `modeller/`, `erp/` and `common/` are served as they are, with no build or assembly step; only the service workers (`*/sw.js`) are generated at deploy time (`node scripts/gen_manifest.js --sw`). The landing page's `<script>` tags are generated from `viewer/modules.json` by `scripts/gen_manifest.js`. Building databases are not in git (see Deploy above). If you copy the site elsewhere, no file has to be fetched from another repo.

**Visitor counter.** The landing page loads a GoatCounter beacon **only on the project's own site (`red1oon.github.io`)**; on localhost, a self-hosted copy or any other host nothing is loaded and nothing is sent. The self-host installer (About box → self-host) also removes the beacon and the Live Stats link from the copy it unpacks (`scripts/selfhost_strip_beacon.py`; proven by `tests/witness_selfhost_no_beacon.js`). On the project's own site `?ignore-me` keeps your device out of the count.

**Tests and the server port.** The Playwright suite starts its own static server on port 8080 and refuses to run if something already holds that port (it no longer silently reuses it), so stop any dev server on 8080 first.

---

## What is in each engine

The full feature lists, architecture tree and library table are in [FEATURES.md](FEATURES.md).

- [BIM feature paper](https://red1oon.github.io/BIMCompiler/FeatureComparison/)
- [Migrate & Compare: legacy ERP vs the event-sourced browser](https://red1oon.github.io/BIMCompiler/MigrateComparisonPaper/)

A proven kernel and architecture, not a finished ERP. The constituent techniques are established (event sourcing, hash-chained ledgers, single-writer-at-the-edge, local-first); the contribution is their composition under ERP semantics and the BIM↔ERP unification. Honest about gaps — SAP S/4HANA folding is not-run, B1 is a mock — see the paper.

---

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

## Why this exists, who is behind it, and how it is built

**Why this exists, plainly.** The big tools are cathedrals — and cathedrals are worth building. They house real work, they employ brilliant engineers, they carry decades of hard-won domain knowledge. This stands on all of that, gratefully. What it adds is a **bazaar beside the cathedral** — open, composable, running in a browser tab — because the best ideas in this industry deserve to reach the widest possible hands. The ambition is to become the first truly unified BIM-ERP platform: not by displacing what came before, but by taking the next step nobody has taken yet.

**Who's doing this.** I'm Redhuan D. Oon — *red1*. I helped found the ADempiere ERP project in 2006, arriving with a Java ERP and PostgreSQL background — now facing an entirely new but exciting learning curve. One person, a machine, various AI led by Claude Code as pair programmer that overworks and overdrank, and a genuine curiosity about how far the discipline can actually stretch — watching a building become a procurement order, watching geometry fold into accounts, watching it all fit inside a single browser tab.

**How it's built — the only three rules.**
- **Extract or compile, never invent.** Every number traces to a real source.
- **Talk is cheap.** Every claim here has a witness you can run; corrupt the rule and the number goes wrong. If it doesn't reproduce, it isn't true.
- **In the open, or not at all.** MIT-licensed, because a tool you can't fork is a tool that owns you. (The ERP parts ported from iDempiere are GPL-2.0, as their origin requires: see [License](#license).)

It won't replace Autodesk or SAP this year. It already does things they were never shaped to do — and it gets closer every week, mostly because it's a genuine blast to build.

**This README is the doorway, not the house.** The works — the proofs, the changes, the arguments — are in the docs and the commit log below. Scour them, break the thing, send a fix.

- ▶️ [Open the live app](https://red1oon.github.io/bim-ootb/) · [Film: a Revit file in the browser, to 4D and ERP (2 min)](https://youtu.be/F9U6qZWBWVE)
- 🧭 [What's landed vs the frontier](https://red1oon.github.io/BIMCompiler/StrategicIndustryPositioning/)
- 📜 [How it got here — Federation → Compiler → Browser](https://red1oon.github.io/BIMCompiler/PROJECT_CHRONOLOGY/)
- 🌱 [Push it further (start here)](https://red1oon.github.io/BIMCompiler/CONTRIBUTING/)

*Build it like you mean it. Give it away like it's nothing.*

— Redhuan D. Oon · MIT Licensed · 2025–2026

---

## Roadmap

**ERP — two big objectives, both built.** The kernel has been folded forward into two op-log-native apps:

1. **uniCenta POS** — *landed* as a standalone till, kitchen and branch-admin screen, driven by replenishment (the POS lifecycle as folds over the same ledger). Guide: [Till & Kitchen User Guide](https://red1oon.github.io/BIMCompiler/TillUserGuide/).
2. **Warehouse mobile walk** — *landed*: a phone-first pick/put-away "walk the aisles" app over the same tenant ([ERP guide §10](https://red1oon.github.io/BIMCompiler/ERPUserGuide/#10-warehouse-walk)).

**BIM — authoring.** The DAGeVu modeller (above) now brings B-rep authoring to the browser over the op-log; next:

1. **Modeller 3D Grid** — the DAGeVu modeller now drives authoring through a live 3D grid (stretch ≠ scale, wall-opening containment, conformity indicators); the old 2D canvas overlay has given way to this as the active frontier.

**Common — across both engines.** *Connect Scene* now shares selection, timeline and identity across the modeller, the viewer and the ERP over the one op-log; next:

1. **Parallel history timeline** — a single scrubbable op|view timeline running side-by-side across the BIM building *and* the ERP context over the shared op-log.

## 32 Pre-loaded Buildings

The gallery includes 32 IFC buildings from public datasets — from a simple house (487 elements) to a hospital (40,086 elements). Building databases are served from OCI Object Storage; the viewer code is served from GitHub Pages.

## Deploy

`git push` triggers CI (badge above). Merge to `main` deploys to GitHub Pages.

Building databases (.db files) are hosted on OCI Object Storage (`bim-ootb` bucket) and are not in this repo.

See [GH_DEPLOY.md](GH_DEPLOY.md) for details.

## Writing standard for reports

Anything written for management or a client holds to the standard of the [discussion paper](https://red1oon.github.io/bim-ootb/reports/software_tco_cfo_paper.html) ([source](reports/software_tco_cfo_paper.html)):

- **Answer first.** The decision and the key figures fit on the first screen; detail follows.
- **Plain words.** Short sentences, no unexplained jargon, readable by someone outside IT.
- **Every figure says what it is:** sourced, estimated or assumed. Different kinds of money are never added together.
- **State the limits** beside the claim: what is not built, not proven or not audited, and the evidence that cuts against us.
- **Check before publishing:** claims against the code and the sources, links opened, the whole page read once through.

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
| **Film: a Revit file in the browser, to 4D and ERP (2 min)** | [youtu.be/F9U6qZWBWVE](https://youtu.be/F9U6qZWBWVE) |
| **BIM feature paper** | [red1oon.github.io/BIMCompiler/FeatureComparison](https://red1oon.github.io/BIMCompiler/FeatureComparison/) |
| **ERP migrate & compare paper** | [red1oon.github.io/BIMCompiler/MigrateComparisonPaper](https://red1oon.github.io/BIMCompiler/MigrateComparisonPaper/) |
| **Op-Log ERP abstract** | [erp/OpLogERP.md](erp/OpLogERP.md) |
| **Documentation** | [red1oon.github.io/BIMCompiler](https://red1oon.github.io/BIMCompiler/) |
| **Origin, specs, witnesses and docs** | [github.com/red1oon/BIMCompiler](https://github.com/red1oon/BIMCompiler) |

## Contributors

- **Redhuan D. Oon** (*red1*) — architecture, compiler, viewer, ERP engine, everything

## License

**MIT** for this project's own code: Copyright (c) 2025–2026 Redhuan D. Oon, see [LICENSE](LICENSE). Two exceptions:

1. **GPL-2.0 parts of the ERP engine.** Files under `erp/` that carry `SPDX-License-Identifier: GPL-2.0-only` are ported from
   iDempiere / Libero / 2Pack (GPLv2) and stay GPL-2.0, as does the iDempiere-derived data shipped with them (`erp/ad_seed.db`,
   `erp/13-idempiere.db`, the Libero 2Pack zips). Text: [LICENSES/GPL-2.0.txt](LICENSES/GPL-2.0.txt).
2. **Third-party components** (libraries such as web-ifc, OpenCascade/occt-wasm, planegcs; fonts; textures; sample models and
   documents) keep their own licences: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [LICENSES/](LICENSES/).
