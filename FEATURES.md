# BIM OOTB: features and architecture

Moved from the [README](README.md).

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
