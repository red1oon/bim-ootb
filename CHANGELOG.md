# Changelog

All notable, user-facing changes are batched here by [release-please](https://github.com/googleapis/release-please)
from our conventional-commit prefixes (`feat` → minor, `fix`/`docs` → patch, `feat!`/`BREAKING CHANGE` → major).
The per-deploy build id (`erp/sw.js` `CACHE_VERSION` = `vNNN`) is separate — a cache-bust id, not a release.

## [1.99.6](https://github.com/red1oon/bim-ootb/compare/v1.99.5...v1.99.6) (2027-01-02)


### 📝 Documentation

* README: Beta progress (18 of 23) and a signed customer using 2D/DXF-to-BIM with the CAPEX UAT guide ([#4521](https://github.com/red1oon/bim-ootb/issues/4521)) ([41a602b](https://github.com/red1oon/bim-ootb/commit/41a602b9563fcfeed99de4b181ec211c3004fc39))

## [1.99.5](https://github.com/red1oon/bim-ootb/compare/v1.99.4...v1.99.5) (2026-12-27)


### 🐛 Fixes

* **viewer:** the 4D box view is made again after a save, so the Time Machine opens after Find has priced a model (W-ELEMENT-BOX-AFTER-SAVE) ([#4368](https://github.com/red1oon/bim-ootb/issues/4368)) ([6e9dcbe](https://github.com/red1oon/bim-ootb/commit/6e9dcbebaa7b440c186a5cc1977c5eaebc3ba21a))

## [1.99.4](https://github.com/red1oon/bim-ootb/compare/v1.99.3...v1.99.4) (2026-12-21)


### 📝 Documentation

* **code-facts:** the JASAD rule, how code is written here (people and AI sessions) ([#4213](https://github.com/red1oon/bim-ootb/issues/4213)) ([b4cfc19](https://github.com/red1oon/bim-ootb/commit/b4cfc195b531d66ccb9cf1da77cc3acb0b4b0aec))

## [1.99.3](https://github.com/red1oon/bim-ootb/compare/v1.99.2...v1.99.3) (2026-12-18)


### 🐛 Fixes

* **find→erp:** civil disciplines price by CIVIL_RATES, not the building proxy rate (W-CIVIL-FIND-ERP 9 FAIL → PASS) ([#4068](https://github.com/red1oon/bim-ootb/issues/4068)) ([a1b440f](https://github.com/red1oon/bim-ootb/commit/a1b440fa1bcf7da7b8f089181eda852bf20b55e3))

## [1.99.2](https://github.com/red1oon/bim-ootb/compare/v1.99.1...v1.99.2) (2026-12-14)


### 🐛 Fixes

* a room is not a clash partner - the Save gate no longer judges a door in a room's own wall against the room (SPEC_DESIGNER_PARITY §9e.a, W-ROOM-SAVE main 2/3 -&gt; 5/0) ([#3998](https://github.com/red1oon/bim-ootb/issues/3998)) ([6ace1e5](https://github.com/red1oon/bim-ootb/commit/6ace1e54af88d8cd53657334d344c23bd7c30b06))
* an insert shows its real mesh or is refused - the LOD-200 box is retired (SPEC_PALETTE_LIBRARY §9) ([#4004](https://github.com/red1oon/bim-ootb/issues/4004)) ([bea946c](https://github.com/red1oon/bim-ootb/commit/bea946c459011b63d79baee27d6f65b2591c1fc1))
* one owner of the bottom-left stack - the cost ledger and the delta pin sit above the typed dimension row (SPEC_DESIGNER_PARITY §9e.b, W-LEDGER-CLEAR main 3/5 -&gt; 8/0) ([#3999](https://github.com/red1oon/bim-ootb/issues/3999)) ([20d312b](https://github.com/red1oon/bim-ootb/commit/20d312ba8e5dd8eb7b8b5373008b2f95eb373eef))
* S on a drawn wall gives the drawn-element refusal and its reason - one refusal, two gestures (SPEC_DESIGNER_PARITY §9e.c, W-SCALE-DRAWN-KEY main 2/1 -&gt; 3/0) ([#4000](https://github.com/red1oon/bim-ootb/issues/4000)) ([34c0419](https://github.com/red1oon/bim-ootb/commit/34c0419638cec46eb4c9a071756b532ae6c6db1a))
* the schedule panel clears the toolbar's top row and right rail (W-SCHEDULE-EDIT E7 main 7/2 -&gt; 9/0) ([#3993](https://github.com/red1oon/bim-ootb/issues/3993)) ([5b0995b](https://github.com/red1oon/bim-ootb/commit/5b0995b5e8cfd9972beb0439134b119ae6f41704))
* the schedule panel sits below the toolbar and has its own close (SPEC_DESIGNER_PARITY §9d FIX, W-SCHEDULE-EDIT E7) ([#3991](https://github.com/red1oon/bim-ootb/issues/3991)) ([d3de9ac](https://github.com/red1oon/bim-ootb/commit/d3de9ac50e53123915cb12753a20fa151c511037))

## [1.99.1](https://github.com/red1oon/bim-ootb/compare/v1.99.0...v1.99.1) (2026-12-12)


### ⚡ Performance

* §BATCH_APPEND — Hospital draws 5,174 -&gt; 3,570, same look (W-BATCH-APPEND PASS) ([#3939](https://github.com/red1oon/bim-ootb/issues/3939)) ([f829bd0](https://github.com/red1oon/bim-ootb/commit/f829bd0718f56db855ed160705354ab4f7c1938a))
* §BATCH_APPEND memory fix — 16-bit index only, exact growth (W-BATCH-APPEND PASS incl. memory) ([#3958](https://github.com/red1oon/bim-ootb/issues/3958)) ([094b02a](https://github.com/red1oon/bim-ootb/commit/094b02a6692491bf20f0b2e541e6dd146de0ac9b))

## [1.99.0](https://github.com/red1oon/bim-ootb/compare/v1.98.6...v1.99.0) (2026-12-11)


### ✨ Features

* **dxf2bim:** room evidence for the room walker - A-AREA-IDEN labels/areas + A-AREA-LINE separators -&gt; room_evidence (BIMCompiler ROOM_INJECTION_HYBRID §R1, DXF2BIM §L67) ([#3932](https://github.com/red1oon/bim-ootb/issues/3932)) ([8ba2d4c](https://github.com/red1oon/bim-ootb/commit/8ba2d4caf19d9fbf0b998474d7cca601f50ebfc4))
* **walker:** a drawn sanitary fixture states its IFC PredefinedType and the walk counts it as placed (DXF2BIM §L66, W-L66 4/0) ([#3915](https://github.com/red1oon/bim-ootb/issues/3915)) ([868cb69](https://github.com/red1oon/bim-ootb/commit/868cb696e84a78eb1effce5791957eb14bd6606d))


### 🐛 Fixes

* re-stream after a geometry-DB drop drew nothing; re-stream double-registered every element (W-RESTREAM-CLEAN + W-GEO-DROP PASS) ([#3923](https://github.com/red1oon/bim-ootb/issues/3923)) ([22ed416](https://github.com/red1oon/bim-ootb/commit/22ed41674ab1a0cda2ec0b93cdc925542e2d3636))


### ⚡ Performance

* §DUP_SHELL_FAST — pre-box freeze LTU 17.7 s → 2.8 s, same answers (W-DUP-SHELL-FAST PASS) ([#3930](https://github.com/red1oon/bim-ootb/issues/3930)) ([ec981f8](https://github.com/red1oon/bim-ootb/commit/ec981f884282d7be97d58c763b91209c58b0237b))
* §FLUSH_OWN_FRAME — a progressive flush gets a frame of its own (W-STREAM-BUDGET PASS) ([#3938](https://github.com/red1oon/bim-ootb/issues/3938)) ([3a2e284](https://github.com/red1oon/bim-ootb/commit/3a2e284f895c6345f64bf4fe8fe05f38833a29de))
* §GEO_DB — close the geometry DB after load when it is cached locally (WI-4, W-GEO-DROP PASS, Clinic −115.5 MB) ([#3917](https://github.com/red1oon/bim-ootb/issues/3917)) ([a638779](https://github.com/red1oon/bim-ootb/commit/a63877958eecd51f32f64457758442eaecf84b21))
* §GEO_DB_DROP skips the merged (phone / no-multi_draw) path ([#3921](https://github.com/red1oon/bim-ootb/issues/3921)) ([8a5c61e](https://github.com/red1oon/bim-ootb/commit/8a5c61e69915f191e766ce1131c2b2943e38e612))
* §MC_RELEASE — drop meshCache copies a BatchedMesh already holds, Hospital −422 MB (WI-1 P2, W-MC-FREE PASS) ([#3912](https://github.com/red1oon/bim-ootb/issues/3912)) ([102f4dd](https://github.com/red1oon/bim-ootb/commit/102f4dda343084521a542a9a0160a00374a0d32b))
* §MC_SLOT — one owner for slot/hash geometry, readers moved off meshCache (WI-1 P1, W-MC-SLOT PASS) ([#3909](https://github.com/red1oon/bim-ootb/issues/3909)) ([adeed0d](https://github.com/red1oon/bim-ootb/commit/adeed0d850b82efd43b5299ea3fdb8604bd3662b))
* §MEM_LEDGER — heap split by owner, every vertex count on a named basis (WI-0, W-LEDGER PASS) ([#3907](https://github.com/red1oon/bim-ootb/issues/3907)) ([c61a846](https://github.com/red1oon/bim-ootb/commit/c61a846650a3ba545538705679228722dc1eda7c))
* §SIL_FAST + §MEP_SMOOTH_FAST — streaming regression since Aug 30, Hospital 14.0 → 6.4 s, same output ([#3931](https://github.com/red1oon/bim-ootb/issues/3931)) ([7e285da](https://github.com/red1oon/bim-ootb/commit/7e285dab5d311136ca6bb28407969731583ed9a9))
* §STREAM_BUDGET — a streaming frame does 50 ms of work, not 2,000 elements (W-STREAM-BUDGET PASS) ([#3937](https://github.com/red1oon/bim-ootb/issues/3937)) ([2accea4](https://github.com/red1oon/bim-ootb/commit/2accea447faa9c3f922e43d4c176c211a533ee42))
* §STREAM_END_ONCE — stream-end work ran on every progressive flush (W-STREAM-END-ONCE PASS) ([#3934](https://github.com/red1oon/bim-ootb/issues/3934)) ([9237f03](https://github.com/red1oon/bim-ootb/commit/9237f030db7f79a0f014db82d4cdff135f331fd8))

## [1.98.6](https://github.com/red1oon/bim-ootb/compare/v1.98.5...v1.98.6) (2026-12-08)


### 📝 Documentation

* writing standard for reports in the README ([#3817](https://github.com/red1oon/bim-ootb/issues/3817)) ([b3c414f](https://github.com/red1oon/bim-ootb/commit/b3c414fb09ab4d1b16a67848687bc4573991a935))

## [1.98.5](https://github.com/red1oon/bim-ootb/compare/v1.98.4...v1.98.5) (2026-12-07)


### 📝 Documentation

* licence notices (MIT + GPL-2.0 erp parts + third-party), README 2D scanned-house PoC section; public sanitised DE-1 sheets with how-to-prove guide (witness 12/12) ([#3784](https://github.com/red1oon/bim-ootb/issues/3784)) ([b7591f4](https://github.com/red1oon/bim-ootb/commit/b7591f4015b57243510d4e7f7ef93febb3ae0649))

## [1.98.4](https://github.com/red1oon/bim-ootb/compare/v1.98.3...v1.98.4) (2026-12-06)


### 🐛 Fixes

* **readiness:** M6 counts type-level classification codes; sample gap card no longer claims the measurement is scored ([#3757](https://github.com/red1oon/bim-ootb/issues/3757)) ([cc03be0](https://github.com/red1oon/bim-ootb/commit/cc03be0c5080fb308978918fd1ef5e7b25c73912))

## [1.98.3](https://github.com/red1oon/bim-ootb/compare/v1.98.2...v1.98.3) (2026-12-05)


### 📝 Documentation

* team guide links to Post Quantum Security? Checked! (the relay's keys are locked twice); erp CACHE_VERSION v1201 ([#3702](https://github.com/red1oon/bim-ootb/issues/3702)) ([071ab94](https://github.com/red1oon/bim-ootb/commit/071ab9442edbd19f79d0694d165f26ab31f93c82))

## [1.98.2](https://github.com/red1oon/bim-ootb/compare/v1.98.1...v1.98.2) (2026-11-28)


### 🐛 Fixes

* the Site Task rows leave the Team base again (boot overlay erp/ad_site_task_overlay.js), BASE restored to 0a5065be^ ([#3522](https://github.com/red1oon/bim-ootb/issues/3522)) ([e2a78d1](https://github.com/red1oon/bim-ootb/commit/e2a78d18ed48be749cba1e7b8db4ec0246d13f9d))

## [1.98.1](https://github.com/red1oon/bim-ootb/compare/v1.98.0...v1.98.1) (2026-11-27)


### 📝 Documentation

* **team guide:** no public trial - how to set up your own team repository and key (W-TEAM-GUIDE-OWN PASS, red control FAIL on the old guide) ([#3463](https://github.com/red1oon/bim-ootb/issues/3463)) ([827c533](https://github.com/red1oon/bim-ootb/commit/827c5337ba9f56d9da3dd3302b92fdbc8418f7d7))
* **team guide:** positive DIY framing for your own team place (owner: 'should sound more positive: DIY') - W-TEAM-GUIDE-OWN PASS, red control FAIL ([#3465](https://github.com/red1oon/bim-ootb/issues/3465)) ([9c1eb58](https://github.com/red1oon/bim-ootb/commit/9c1eb58df7c3e8ff9f6fef7ce603c3dc6ea63034))

## [1.98.0](https://github.com/red1oon/bim-ootb/compare/v1.97.0...v1.98.0) (2026-11-23)


### ✨ Features

* **manifest:** B4-HASH — ?v= is a content code, one press kept ([#3402](https://github.com/red1oon/bim-ootb/issues/3402)) ([fc2f821](https://github.com/red1oon/bim-ootb/commit/fc2f821615cca3ec81758d35189d2e0f21035951))
* **viewer:** ERP link names its Project Order; a second › ERP asks "Push again?" ([#3408](https://github.com/red1oon/bim-ootb/issues/3408)) ([f080d54](https://github.com/red1oon/bim-ootb/commit/f080d545ea93fc7913a03162cb80365b49934ae7))


### 🐛 Fixes

* **cinema:** the film's opening build-up cursor never runs backwards ([#3395](https://github.com/red1oon/bim-ootb/issues/3395)) ([1057732](https://github.com/red1oon/bim-ootb/commit/10577327e46d864f6f52774df6884d3effaa02c3))
* **cost:** ONE cost for a model - Ask total cost, Find bar and push all price rate x quantity in the rate's unit ([#3399](https://github.com/red1oon/bim-ootb/issues/3399)) ([89fe91c](https://github.com/red1oon/bim-ootb/commit/89fe91c62dbf9ee03523043924114e342dd34e27))
* **cost:** re-land ONE cost ([#3399](https://github.com/red1oon/bim-ootb/issues/3399)) with the Run Checker, W-UAT-CHAIN and the 20261122 reference pack — HELD for the owner's film word ([#3403](https://github.com/red1oon/bim-ootb/issues/3403)) ([5c2bd67](https://github.com/red1oon/bim-ootb/commit/5c2bd675fa5fa135d1fa4f6028b6a10a477720d5))


### ♻️ Refactors

* **4d:** delete what no longer decides the build order ([#3404](https://github.com/red1oon/bim-ootb/issues/3404)) ([b6b2e7c](https://github.com/red1oon/bim-ootb/commit/b6b2e7c142387bf357c2c2c289d0aa3bf4899b81))

## [1.97.0](https://github.com/red1oon/bim-ootb/compare/v1.96.0...v1.97.0) (2026-11-22)


### ✨ Features

* **4d:** order the build-up by method x location (§Q.59) ([#3389](https://github.com/red1oon/bim-ootb/issues/3389)) ([eb389e0](https://github.com/red1oon/bim-ootb/commit/eb389e017f5b1d8fa7cb58ad338161e177da947e))
* **manifest:** B3-OUT — outside referrers written from the app lists, gallery frozen, bump.js regex path deleted ([#3385](https://github.com/red1oon/bim-ootb/issues/3385)) ([0fa163b](https://github.com/red1oon/bim-ootb/commit/0fa163b82c5306b9f7b1d3cc7bfd0289c306d0f2))


### 🐛 Fixes

* **4d:** the Time Machine canvas is a function of the cursor (§Q.54 C2+C3, §TM_HOLD_OWNER, §TM_TRANSITIONS) ([#3381](https://github.com/red1oon/bim-ootb/issues/3381)) ([7021e6c](https://github.com/red1oon/bim-ootb/commit/7021e6cb45b773b97c4f0973dc9b2c7b6b9a6981))
* **viewer:** after a legacy push, "open ↗" opens that iDempiere's Project, not the browser ERP ([#3383](https://github.com/red1oon/bim-ootb/issues/3383)) ([1581f9c](https://github.com/red1oon/bim-ootb/commit/1581f9ca129d41db8a69a87404dcd9537c1988b4))
* **viewer:** opening a file keeps the iDempiere sign-in context (erp, erpUser…erpWarehouse) ([#3386](https://github.com/red1oon/bim-ootb/issues/3386)) ([76c2c64](https://github.com/red1oon/bim-ootb/commit/76c2c648159e8f4c98bfaab3da32d92423c357f2))

## [1.96.0](https://github.com/red1oon/bim-ootb/compare/v1.95.0...v1.96.0) (2026-11-20)


### ✨ Features

* **4d:** pipe and duct insulation goes on with the pipe it wraps (§Q.49, §INSULATION_WITH_PIPE) ([#3375](https://github.com/red1oon/bim-ootb/issues/3375)) ([0c27edc](https://github.com/red1oon/bim-ootb/commit/0c27edc97682842eb5c04fce03f8824d0896edc8))
* **erp:** ERP's pages, loaders and sw.js are written from erp/modules.json (B2 part 2, the switch) ([#3373](https://github.com/red1oon/bim-ootb/issues/3373)) ([e4c7356](https://github.com/red1oon/bim-ootb/commit/e4c7356aa2c7bcec5b5c9ff3212f2c5b3972fbd9))
* **manifest:** B2 part 1 - the module-list generator learns per-site numbers, several marker pairs and pinned literals (no ERP file changes) ([#3367](https://github.com/red1oon/bim-ootb/issues/3367)) ([1cedcf2](https://github.com/red1oon/bim-ootb/commit/1cedcf2fb39892fe14821f8148ce4a67bc335271)), closes [#3365](https://github.com/red1oon/bim-ootb/issues/3365)
* **viewer:** the viewer's pages, loaders and sw.js are written from viewer/modules.json (B3, the switch) ([#3378](https://github.com/red1oon/bim-ootb/issues/3378)) ([14bb498](https://github.com/red1oon/bim-ootb/commit/14bb498ff1d024a8ed11f9852ab52c73b0349d15)), closes [#3377](https://github.com/red1oon/bim-ootb/issues/3377)


### 🐛 Fixes

* **4d:** a slab filed as a finish is a floor finish in the bond table - tiles no longer carry pipes (§Q.48) ([#3372](https://github.com/red1oon/bim-ootb/issues/3372)) ([fd7aa8a](https://github.com/red1oon/bim-ootb/commit/fd7aa8a6b334b3ab703d686ebe44a1ebfe245d92))

## [1.95.0](https://github.com/red1oon/bim-ootb/compare/v1.94.0...v1.95.0) (2026-11-20)


### ✨ Features

* **4d:** bond hosts are carriers in the solve by default - the order inside every bar follows the bonds (§E1_BOND_CARRIERS on) ([#3360](https://github.com/red1oon/bim-ootb/issues/3360)) ([6bebced](https://github.com/red1oon/bim-ootb/commit/6bebced96eb78963b896f95a659790eb2f830dd1))
* **4d:** bond hosts can be added as carriers in the solve, behind a flag (default off) - stage S3c redesigned ([#3359](https://github.com/red1oon/bim-ootb/issues/3359)) ([ca5a7ae](https://github.com/red1oon/bim-ootb/commit/ca5a7ae3b0e738a4436d016c05c522dccc57a293))
* **4d:** shim-anchor bond table, report only (stage S1) - who carries each element and by which need; gate 17 witness_shim_bonds ([#3353](https://github.com/red1oon/bim-ootb/issues/3353)) ([688aa8c](https://github.com/red1oon/bim-ootb/commit/688aa8cd3f29de306bbe86634fa2f3b86198a39f))
* **4d:** the bond table is computed once and persisted with each run (stage S2) - judges read run.json bonds, none recomputes ([#3354](https://github.com/red1oon/bim-ootb/issues/3354)) ([f1fdc28](https://github.com/red1oon/bim-ootb/commit/f1fdc287ba8748db3ffd4508371280598cece379))


### 🐛 Fixes

* **4d:** a covering is what its file declares (IfcCovering.PredefinedType) - pipe lagging is not a ceiling (§Q.44) ([#3362](https://github.com/red1oon/bim-ootb/issues/3362)) ([c4e5f82](https://github.com/red1oon/bim-ootb/commit/c4e5f82ea108ee5b5e48f034af00c96f69db2cd9))
* **4d:** a fitting is also held by the ceiling it hangs from (stage S4) ([#3358](https://github.com/red1oon/bim-ootb/issues/3358)) ([bf0c1bb](https://github.com/red1oon/bim-ootb/commit/bf0c1bb266c0ece62c89258ead9c32f859e357c2))
* **4d:** a hung bond is the first offerer above and a join is a touch - no carrier through another floor (§Q.43) ([#3361](https://github.com/red1oon/bim-ootb/issues/3361)) ([378e349](https://github.com/red1oon/bim-ootb/commit/378e3499c7d9554ae873c51d8518f330a92f35b5))
* **4d:** a slab that structure stands on is structure - Clinic's first-floor deck (§Q.46, §CARRYING_SLAB) ([#3364](https://github.com/red1oon/bim-ootb/issues/3364)) ([7975569](https://github.com/red1oon/bim-ootb/commit/797556932cdd89f14c33ad3eabb377eea4b19289))
* **4d:** in datum mode the ladder, not the storey name, owns the floor (§RUNG_RUN_LABEL) + bridged first-on-level tasks keep their link (§TPL_BRIDGE_EDGE) (§Q.35.1) ([#3347](https://github.com/red1oon/bim-ootb/issues/3347)) ([0ff3808](https://github.com/red1oon/bim-ootb/commit/0ff380863bcb2b13373f29e812a8454e55570b3a))
* **4d:** LTU + HHS get the storey elevations their IFC files declare (§IFC_STOREYS patches) - floors come from the file, not from guessed names (§Q.36) ([#3352](https://github.com/red1oon/bim-ootb/issues/3352)) ([2a7e03b](https://github.com/red1oon/bim-ootb/commit/2a7e03b1cf0264ec70ce2465c7032bce56aa4344))
* **4d:** LTU patch is the storey block only, and the gates judge the served LTU pair (re-locked from that run) ([#3355](https://github.com/red1oon/bim-ootb/issues/3355)) ([d6df80b](https://github.com/red1oon/bim-ootb/commit/d6df80bc29d16809deb221d088728344f0ac1508))
* **4d:** standard practice on every building - a suspended ceiling is close-up work, before the fittings that hang from it (§CEILING_CLOSEUP) ([#3357](https://github.com/red1oon/bim-ootb/issues/3357)) ([0756560](https://github.com/red1oon/bim-ootb/commit/0756560c45c3e609f8c6ee59ce074fc9db9363e5))
* **4d:** Terminal's coverings carry their declared type too - 82 of 82 CEILING (§Q.45) ([#3363](https://github.com/red1oon/bim-ootb/issues/3363)) ([1f788a9](https://github.com/red1oon/bim-ootb/commit/1f788a9d8cae264c3da1188e41f27f2334b95191))
* **4d:** the 4D gates judge the DB the viewer plays — whole patch by default (CACHE_PATCHES=all, ruling R2, §Q.35.3) ([#3348](https://github.com/red1oon/bim-ootb/issues/3348)) ([f8397bd](https://github.com/red1oon/bim-ootb/commit/f8397bd33fd8d428c18bc7c4d24a707c27d79042))
* **capex/uat:** the checker no longer fails a tester who skips the optional Accept all (§5.90, W-UAT-COMPARE-OPTIONAL 5/0) ([#3345](https://github.com/red1oon/bim-ootb/issues/3345)) ([7cb8356](https://github.com/red1oon/bim-ootb/commit/7cb83563e9d058031300bb7c72d7052e7ae77c52))

## [1.94.0](https://github.com/red1oon/bim-ootb/compare/v1.93.0...v1.94.0) (2026-11-19)


### ✨ Features

* **4d:** DCMA 14-point - task rows carry their driving trade and CPM float at generation; witness_dcma_14pt is gate 14 (ratchet) ([#3307](https://github.com/red1oon/bim-ootb/issues/3307)) ([8d9f9a7](https://github.com/red1oon/bim-ootb/commit/8d9f9a7124a63ee8999fe69861c709c513ff6748))
* **devtools:** W-VSC-OPERATIONAL - every operational entry point runs from VS Code (§F.41) ([#3332](https://github.com/red1oon/bim-ootb/issues/3332)) ([f2a34bf](https://github.com/red1oon/bim-ootb/commit/f2a34bf8381bf55f4ece30b65897f3d5c35e8bcf)), closes [#3330](https://github.com/red1oon/bim-ootb/issues/3330)
* **setup:** node scripts/setup.js — ZIP/tarball to a working dev setup, VS Code side included ([#3298](https://github.com/red1oon/bim-ootb/issues/3298)) ([a2227c3](https://github.com/red1oon/bim-ootb/commit/a2227c39cd86397ef5933f498ae1e28030376b4a))
* **viewer:** IFC export writes generated parts, materials, psets, part relations, kept GlobalIds and a frame file (step d) ([#3331](https://github.com/red1oon/bim-ootb/issues/3331)) ([3d73e04](https://github.com/red1oon/bim-ootb/commit/3d73e04d48c44c16a5dc8cb9e24efb420794dd58))
* **viewer:** IFC of what Find has isolated - scope chips in the Export menu (step c) ([#3323](https://github.com/red1oon/bim-ootb/issues/3323)) ([fd85aa4](https://github.com/red1oon/bim-ootb/commit/fd85aa4c3d467d63ead128a9b6790e090b907f3c))
* **viewer:** ONE Export pill - Building (.db) / IFC / BCF (IFC export by selection, step a) ([#3300](https://github.com/red1oon/bim-ootb/issues/3300)) ([a938786](https://github.com/red1oon/bim-ootb/commit/a938786fff072307df21b7a7cc3845423bb4ff79))
* **viewer:** Schedule (MSP / PMXML / XER) and 5D cost rows in the Export menu (IFC export by selection, step b2) ([#3319](https://github.com/red1oon/bim-ootb/issues/3319)) ([d04188e](https://github.com/red1oon/bim-ootb/commit/d04188e1a980ee9f3d4e837c76849e84e4955969))
* **viewer:** the Viewer's IFC goes through the Modeller's shared writer - any element, IFC4/IFC2X3, split meta+geo (IFC export step b) ([#3309](https://github.com/red1oon/bim-ootb/issues/3309)) ([90e1cba](https://github.com/red1oon/bim-ootb/commit/90e1cbaf1252ea171ff6d74bddc0c838ed2f1d67))


### 🐛 Fixes

* **4d:** a dropped-in model with no lock is reported, not failed; cache_4d_run exits 1 on a failed build ([#3286](https://github.com/red1oon/bim-ootb/issues/3286)) ([6f89f59](https://github.com/red1oon/bim-ootb/commit/6f89f5969780959840bf969669ccb76fa1f60a3d))
* **4d:** DCMA check 1 - open trade-chain ends tie to one 'Project Complete' finish milestone ([#3315](https://github.com/red1oon/bim-ootb/issues/3315)) ([d41888f](https://github.com/red1oon/bim-ootb/commit/d41888ffd4c72ea58a5b3dc30406c1730ec633ca))
* **4d:** ductwork modelled as generic IfcFlow* goes to the duct crew (ACMV -&gt; HVAC_TECH), not plumbers (§Q.29) ([#3333](https://github.com/red1oon/bim-ootb/issues/3333)) ([b0c856e](https://github.com/red1oon/bim-ootb/commit/b0c856ef428e35ed00d11eb4bae5a0a8dff6253b))
* **4d:** floors wait for every carrier under them; curtain-wall parts are façade, not frame (§E1_ALL_CARRIERS + §ASSEMBLY_RULE) ([#3342](https://github.com/red1oon/bim-ootb/issues/3342)) ([1bd72ae](https://github.com/red1oon/bim-ootb/commit/1bd72aeef059e166738167209fcbc0f9cbf215df))
* **4d:** pipe work by its own crew - sprinkler fitter / pipefitter / plumber by element discipline (§PIPE_TRADES) ([#3322](https://github.com/red1oon/bim-ootb/issues/3322)) ([4e587fc](https://github.com/red1oon/bim-ootb/commit/4e587fcd25fda06eba05c87c05004e9ffd6cbbc8))
* **4d:** stairs go up with the frame - IfcStair/IfcStairFlight + stair parts Architecture Envelope 6 -&gt; Superstructure 4; railings stay after ([#3305](https://github.com/red1oon/bim-ootb/issues/3305)) ([deb6239](https://github.com/red1oon/bim-ootb/commit/deb6239ceaa2de5e465550aeab06a8e830b50d9b))
* **altc:** Alt+C refuses to bake a stale tab; the log counts the frames the compass was shown (§ALTC_FRESH_BUILD) ([#3329](https://github.com/red1oon/bim-ootb/issues/3329)) ([020c970](https://github.com/red1oon/bim-ootb/commit/020c97004c7147106d71e7892d85a85ed80cc4fb))
* **capex:** read job names each missing web-service type and fails when the dashboard cannot work (§5.89) ([#3339](https://github.com/red1oon/bim-ootb/issues/3339)) ([1aa26e2](https://github.com/red1oon/bim-ootb/commit/1aa26e2a9aa472a7c4d6b2b76dd7b82cd2b1f78d))
* **manifest:** modules.json stops storing per-module witnesses; the extractor answers (B-3 REVISED) ([#3327](https://github.com/red1oon/bim-ootb/issues/3327)) ([248cefd](https://github.com/red1oon/bim-ootb/commit/248cefdcdc5b4a43e6821ebb1d536ea4e596c7b8)), closes [#3326](https://github.com/red1oon/bim-ootb/issues/3326)
* **tm:** the picture plays the schedule the Gantt shows - a stale stored schedule is regenerated BEFORE the play order is built (§Q.31) ([#3337](https://github.com/red1oon/bim-ootb/issues/3337)) ([e14bfa7](https://github.com/red1oon/bim-ootb/commit/e14bfa717fffac20ae3e4e2c11d65978a5938d2a))

## [1.93.0](https://github.com/red1oon/bim-ootb/compare/v1.92.0...v1.93.0) (2026-11-18)


### ✨ Features

* **4d:** one Undo takes back every Gantt edit (sw v1750) ([#3262](https://github.com/red1oon/bim-ootb/issues/3262)) ([8e0a566](https://github.com/red1oon/bim-ootb/commit/8e0a566f423becc149efbfa09caa6691d6d9b7a8))
* **4d:** reorder - swap two bars' places in one gesture (sw v1751) ([#3267](https://github.com/red1oon/bim-ootb/issues/3267)) ([3f145dc](https://github.com/red1oon/bim-ootb/commit/3f145dc6628ab1ac59c7e911cf6f8171b826f876))
* **5d:** concrete beams take the concrete gang at 9.4 beams per gang-day (sw v1743) ([#3236](https://github.com/red1oon/bim-ootb/issues/3236)) ([d92aaa0](https://github.com/red1oon/bim-ootb/commit/d92aaa0234d13e38a7e7c0c1894780514f45eff7))
* **devtools:** B1 dependency-candidate tool + W-DEPS-CAND ([#3245](https://github.com/red1oon/bim-ootb/issues/3245)) ([4321870](https://github.com/red1oon/bim-ootb/commit/432187014e0eb5ccd4128bb2caac9954a00d7268))
* **devtools:** x0 session — token use + URL load change per Claude Code session (F-26) ([#3266](https://github.com/red1oon/bim-ootb/issues/3266)) ([ca609a2](https://github.com/red1oon/bim-ootb/commit/ca609a2b43529e5cd98abf45135323980aeecdd8))
* **devtools:** x0 terminal command (F-25) + W-X0-CLI ([#3259](https://github.com/red1oon/bim-ootb/issues/3259)) ([8fceecd](https://github.com/red1oon/bim-ootb/commit/8fceecd2bf042895846d714a41f87098031261dc))
* **help-i18n:** How To guide headings join the dictionary - W-VIEWER-I18N PASS 91/0, 0 leaks in 18 locales (VOCAB §14.8.1) ([#3193](https://github.com/red1oon/bim-ootb/issues/3193)) ([3fb4ce8](https://github.com/red1oon/bim-ootb/commit/3fb4ce8b803127f3ddb30d8764e6919da48ca2b8))
* **help:** the shared help query core + the ERP index (VOCAB_MESSAGE_CATALOG §19.2 step 2), not wired ([#3192](https://github.com/red1oon/bim-ootb/issues/3192)) ([695d16f](https://github.com/red1oon/bim-ootb/commit/695d16fe972d237f894f0f40b53bdcab590be28a))
* **help:** Viewer + Modeller help panels search through the shared query core (VOCAB §19.4 step 4) ([#3203](https://github.com/red1oon/bim-ootb/issues/3203)) ([f1c111d](https://github.com/red1oon/bim-ootb/commit/f1c111de60837326b6660826e0e0565ae0ffe2e5))
* **help:** wire the ERP How To box and erp.ask to the shared help query core (VOCAB_MESSAGE_CATALOG §19.3 step 3); one record builder; W-HQ-LEGACY-SUPERSET, W-HQ-BOX, W-HQ-COST query half ([#3197](https://github.com/red1oon/bim-ootb/issues/3197)) ([2a7f080](https://github.com/red1oon/bim-ootb/commit/2a7f0801fde7b0bd3b6793d3e4167cbe44c2c4d3))
* **modeller:** B1 — module lists written from modeller/modules.json (deps declared, one v per module) ([#3250](https://github.com/red1oon/bim-ootb/issues/3250)) ([b9b2e52](https://github.com/red1oon/bim-ootb/commit/b9b2e522539541d0686b0ca959ee72c47f04a917))
* **viewer-i18n:** 20 missing dictionary keys + Road standards translated - W-VIEWER-I18N de_DE leaks 23 -&gt; 0 (VOCAB §14.8) ([#3190](https://github.com/red1oon/bim-ootb/issues/3190)) ([dab60f3](https://github.com/red1oon/bim-ootb/commit/dab60f3de0facda2132bb1a42ba410e194b2fa60))
* **witness_kit:** paths.js — one resolver for the home folders witnesses hard-code (E0) + W-PATHS ([#3256](https://github.com/red1oon/bim-ootb/issues/3256)) ([f15f5db](https://github.com/red1oon/bim-ootb/commit/f15f5dbd0dd206279123f4975877c1c4f7488e68)), closes [#3255](https://github.com/red1oon/bim-ootb/issues/3255)
* **witness_kit:** PROVES: line, last-run cache, proof map — modeller batch (Part E, E1) ([#3272](https://github.com/red1oon/bim-ootb/issues/3272)) ([6cd994b](https://github.com/red1oon/bim-ootb/commit/6cd994b5411127753ae2f2d6a8d549d3b7d096ac)), closes [#3271](https://github.com/red1oon/bim-ootb/issues/3271)


### 🐛 Fixes

* **4d:** a building with no modelled foundations stands on soil; day-0 claims follow the owner's rulings (sw v1741) ([#3228](https://github.com/red1oon/bim-ootb/issues/3228)) ([a59d056](https://github.com/red1oon/bim-ootb/commit/a59d05667eb76a7d7be7a1b173f4af4f369bb3e8))
* **4d:** a floor finish is not structure — the promoted-slab pool clause excludes Finishes-phase slabs (§FINISH_SLAB_NOT_STRUCTURE); sw v1729 ([#3202](https://github.com/red1oon/bim-ootb/issues/3202)) ([380b495](https://github.com/red1oon/bim-ootb/commit/380b49574c4f666c2878283db90c0cbe2fef826b))
* **4d:** a group shift obeys the links that cross the selection (sw v1753) ([#3270](https://github.com/red1oon/bim-ootb/issues/3270)) ([e89a24c](https://github.com/red1oon/bim-ootb/commit/e89a24cca2f3a368f91740656ea9cfc2d3508a88))
* **4d:** a load goes one layer after its support — layer self-check 0 inverted on 7 buildings ([#3226](https://github.com/red1oon/bim-ootb/issues/3226)) ([7f4090d](https://github.com/red1oon/bim-ootb/commit/7f4090daeb986653fbd7221b4b204f5b695c2595))
* **4d:** D4 — supported means the support is FINISHED: one bound for the graph edge, the cell packing and the judge (§D4_SUPPORT_FINISHED); sw v1724 ([#3188](https://github.com/red1oon/bim-ootb/issues/3188)) ([d12ab0f](https://github.com/red1oon/bim-ootb/commit/d12ab0fb84d8f88b458b2ea160c96418129a0657))
* **4d:** D7 — a later-built ceiling or floor finish is a contact, not a support, for services (§CONTACT_ONLY); sw v1722 ([#3185](https://github.com/red1oon/bim-ootb/issues/3185)) ([c0ea15f](https://github.com/red1oon/bim-ootb/commit/c0ea15fc1328952451cb8a47f8e4cfaa524e8084))
* **4d:** D8 — the cost donut prices work content, not played duration ([#3187](https://github.com/red1oon/bim-ootb/issues/3187)) ([c22ba2c](https://github.com/red1oon/bim-ootb/commit/c22ba2c2372a383e0cce838d61ce050ceb797211))
* **4d:** footings rest on soil, stair flights under slabs are structure, ties follow the solve (fleet out-of-order: 4) ([#3210](https://github.com/red1oon/bim-ootb/issues/3210)) ([fd45315](https://github.com/red1oon/bim-ootb/commit/fd45315b51e4ff54fe070a62362f44984d23d5f3))
* **4d:** needle = canvas - one day grid for slider, counter and ruler; slider follows an edit (sw v1746) ([#3247](https://github.com/red1oon/bim-ootb/issues/3247)) ([96d837e](https://github.com/red1oon/bim-ootb/commit/96d837e5e87bdc72ee5978dba37703b882c813cb))
* **4d:** one lift — mutually supporting elements go in together (Hospital 39 -&gt; 8, LTU 2794 -&gt; 286) ([#3208](https://github.com/red1oon/bim-ootb/issues/3208)) ([0da9b64](https://github.com/red1oon/bim-ootb/commit/0da9b645337f3a9eae2222c6bcf5185a9ccffa24))
* **4d:** seven dead witnesses judge again; a structural wall is still an opening host (sw v1727) ([#3196](https://github.com/red1oon/bim-ootb/issues/3196)) ([587d7b0](https://github.com/red1oon/bim-ootb/commit/587d7b0c5f51d676a9d45e2de892807e26d6ee71))
* **4d:** the filing rule covers any elected support and follows the chain (§D6_HANG_FILING, transitive); sw v1730 ([#3206](https://github.com/red1oon/bim-ootb/issues/3206)) ([8cc62e4](https://github.com/red1oon/bim-ootb/commit/8cc62e4c370b76942e27b3971903246d0cc5bfc8))
* **4d:** the Gantt lock gate reads the op's real start (start_ts) - it had judged nothing (sw v1745) ([#3242](https://github.com/red1oon/bim-ootb/issues/3242)) ([c85a37d](https://github.com/red1oon/bim-ootb/commit/c85a37dc4855e6e476c2bca1120c5702aa5d8960))
* **4d:** the graph engine runs on every building (§GRAPH_EVERYWHERE, owner ruling 2026-11-17 — reverses §S50's cell-engine gate) ([#3199](https://github.com/red1oon/bim-ootb/issues/3199)) ([3762e2b](https://github.com/red1oon/bim-ootb/commit/3762e2bafd70cb519a4005d398615315fefa5c77))
* **devtools:** W-X0-MCP counts a 127.0.0.1 listener apart, not as a network door ([#3254](https://github.com/red1oon/bim-ootb/issues/3254)) ([4c26081](https://github.com/red1oon/bim-ootb/commit/4c26081e31a0c303382bfb62be6911b44607617e)), closes [#3253](https://github.com/red1oon/bim-ootb/issues/3253)
* **door/erp:** the page's fold keeps the key a door record carries (W-ONE-FOLD) ([#3269](https://github.com/red1oon/bim-ootb/issues/3269)) ([e3915c4](https://github.com/red1oon/bim-ootb/commit/e3915c49490ae0c904ca7e7be956c17b37efbcc4))
* **tools:** bump.js reads a loader's lazy list even when the loader is itself a target ([#3201](https://github.com/red1oon/bim-ootb/issues/3201)) ([#3204](https://github.com/red1oon/bim-ootb/issues/3204)) ([c5bdc60](https://github.com/red1oon/bim-ootb/commit/c5bdc60112d9999299435a76335423dd92054a22))
* **viewer:** Save as IFC gives every element a unique, valid, stable GlobalId ([#3219](https://github.com/red1oon/bim-ootb/issues/3219)) ([54b02fa](https://github.com/red1oon/bim-ootb/commit/54b02fa3a43a92dc23b5dae73f5db4860baf9e04))


### 📝 Documentation

* **README:** app-code count from size_stack.sh (one counting tool for every figure) ([#3237](https://github.com/red1oon/bim-ootb/issues/3237)) ([085c20a](https://github.com/red1oon/bim-ootb/commit/085c20a7f167749c55333c376197999ab0f7ec74))
* **README:** correct app-code count, modeller tree paths, dated module count, witness wording ([#3229](https://github.com/red1oon/bim-ootb/issues/3229)) ([6d7ee87](https://github.com/red1oon/bim-ootb/commit/6d7ee87e6e1f5ba3d8184d59fca8c475a4348187))
* **README:** exact CI witness wording (about 20 of 1,491 run in CI; geometry witnesses do not) ([#3234](https://github.com/red1oon/bim-ootb/issues/3234)) ([0d7aece](https://github.com/red1oon/bim-ootb/commit/0d7aecedd177b504f47a28c0c4e21917d35da778))


### ♻️ Refactors

* **4d:** delete the cell solver (dead since graph-everywhere); schedules identical on 7 buildings (sw v1736) ([#3218](https://github.com/red1oon/bim-ootb/issues/3218)) ([0a11cfe](https://github.com/red1oon/bim-ootb/commit/0a11cfe96929673de7c417152c7d539656512cb2))
* **4d:** one commit pipeline for every Gantt edit - eight copies become _tmCommitEdit / _tmEditRefresh (sw v1748) ([#3251](https://github.com/red1oon/bim-ootb/issues/3251)) ([bdf0b96](https://github.com/red1oon/bim-ootb/commit/bdf0b96d4d3a33c446be8febcf0292b337099d89))
* **4d:** remove the per-cell display stamp that only the cell solver could fill (+25/-533, sw v1737) ([#3225](https://github.com/red1oon/bim-ootb/issues/3225)) ([6bbb041](https://github.com/red1oon/bim-ootb/commit/6bbb0415ed5279bdf3e9422231dadc55760db4d4))

## [1.92.0](https://github.com/red1oon/bim-ootb/compare/v1.91.0...v1.92.0) (2026-11-17)


### ✨ Features

* **devtools:** X0 "Memory of the three pages" — browser heap of viewer/ERP/Modeller vs main (§F.31, W-HEAP-IMPACT) ([#3131](https://github.com/red1oon/bim-ootb/issues/3131)) ([e37d101](https://github.com/red1oon/bim-ootb/commit/e37d10129e239c76e9d9dcee1aa82ca1a1da3c65)), closes [#3130](https://github.com/red1oon/bim-ootb/issues/3130)
* **howto:** the 8 tools without a guide link now have one - gaps empty, 43 of 44 linked (W-HOWTO PASS incl. H1/H2/H4b, W-HELP-DOCK D4 43 == 43) ([#3175](https://github.com/red1oon/bim-ootb/issues/3175)) ([16e44c1](https://github.com/red1oon/bim-ootb/commit/16e44c1cad9445352b607db42f398d21a0ec0323))
* **modeller-help:** the guide section titles join the dictionary - 8 titles x 14 locales, W-MODELLER-GUIDE-TITLES 154/154 (de_DE leaks 16 -&gt; 10) ([#3173](https://github.com/red1oon/bim-ootb/issues/3173)) ([fa00554](https://github.com/red1oon/bim-ootb/commit/fa00554ef0e61962559594e298ce87d4d8f35a91))
* **modeller:** help in THE shared panel - ? and Guide open common/help/help_panel.js on the outliner's strip (W-HELP-DOCK-M 20/20) ([#3171](https://github.com/red1oon/bim-ootb/issues/3171)) ([d68e0f7](https://github.com/red1oon/bim-ootb/commit/d68e0f714a250312ec3e2528b8ed540d097c1a47))
* **modeller:** the ten older uncatalogued Modeller strings join the dictionary - W-MODELLER-I18N PASS 15/0 (de_DE, ja_JP, ar_SA leaks 0) ([#3174](https://github.com/red1oon/bim-ootb/issues/3174)) ([f9e2c6c](https://github.com/red1oon/bim-ootb/commit/f9e2c6cfa3f8944c6d768a6d3f010d689393cc50))
* **viewer:** class text for type classes + our sentence in 10 more languages (W-CLASS-HELP C6-C8) ([#3152](https://github.com/red1oon/bim-ootb/issues/3152)) ([18e2eba](https://github.com/red1oon/bim-ootb/commit/18e2eba36a0a4b69ff726b0fb65a46e5dfe66e88))
* **viewer:** class text in the info panel - our sentence + buildingSMART IFC definition verbatim (W-CLASS-HELP) ([#3150](https://github.com/red1oon/bim-ootb/issues/3150)) ([a4a1de6](https://github.com/red1oon/bim-ootb/commit/a4a1de6740a186bea376a0a819d34d100e8d5095))
* **viewer:** help becomes a left panel - stays open, amber glass, draggable (W-HELP-DOCK) ([#3160](https://github.com/red1oon/bim-ootb/issues/3160)) ([9f7e88c](https://github.com/red1oon/bim-ootb/commit/9f7e88c6dc7efe06de9c1ce01160c317b4b88310))
* **viewer:** How To in the ? palette - guide section + CLI line per tool (W-HOWTO) ([#3156](https://github.com/red1oon/bim-ootb/issues/3156)) ([44b102f](https://github.com/red1oon/bim-ootb/commit/44b102f9470f8be677d32961616ed513b3d60bdd))


### 🐛 Fixes

* **4d:** D1 — a wall that is the only structure under a beam or slab is structure (§BEARING_WALL) ([#3184](https://github.com/red1oon/bim-ootb/issues/3184)) ([43e88eb](https://github.com/red1oon/bim-ootb/commit/43e88eb6b9459dee09d96ea2685f6ead3b03f1ca))
* **4d:** D3 — main beams before the beams they carry; inside a (level, trade) the elected support is placed first and bounds the start; a ring is one lift (§D3_MAIN_BEFORE_SECONDARY, §D3_CELL_SUPPORT_ORDER) ([#3182](https://github.com/red1oon/bim-ootb/issues/3182)) ([1375ebe](https://github.com/red1oon/bim-ootb/commit/1375ebe98987b883c9b79509819f3b5f0322e60c))
* **4d:** D6 — one filing: a hung element takes its carrier's level in the task grid (§D6_HANG_FILING) ([#3183](https://github.com/red1oon/bim-ootb/issues/3183)) ([0add6f6](https://github.com/red1oon/bim-ootb/commit/0add6f60f5d93c1b0482858d9410742ce045bd3d))
* **4d:** gate-4 witnesses judge real elements again — slice _scheduledWhere/_civilRule, pick the DB the viewer loads; §XRAY_BUILD_EMPTY says why a build is empty ([#3177](https://github.com/red1oon/bim-ootb/issues/3177)) ([5c77adf](https://github.com/red1oon/bim-ootb/commit/5c77adf616ba3222a2b0955861d7843c01ffec49))
* bundle Pack In stamps rows in UTC; legacy stamps local time (pipo_packin fallback, A2-PIPO, W-PIPO-LOCAL) ([#3143](https://github.com/red1oon/bim-ootb/issues/3143)) ([3359e18](https://github.com/red1oon/bim-ootb/commit/3359e18c4d042bc15f3d2a4aa3978abd80fa6963)), closes [#3142](https://github.com/red1oon/bim-ootb/issues/3142)
* **howto:** a tie goes to the section whose heading shares a word with the tool, not to the first in the page (W-HOWTO H5; H1 passes again) ([#3172](https://github.com/red1oon/bim-ootb/issues/3172)) ([a62d401](https://github.com/red1oon/bim-ootb/commit/a62d401bfd344617442282e30afde333f84caa3d))
* **keys:** Sanity y, Egress e, Role View d, Earthworks u, Roadworks k are real keys; the audit that missed them; the action inventory is current (W-PILL-KEYS, W-VIEWER-ACTIONS PASS) ([#3176](https://github.com/red1oon/bim-ootb/issues/3176)) ([92b7019](https://github.com/red1oon/bim-ootb/commit/92b7019afc05a9fb53cd43d96ffdbb1f129bde36))


### ♻️ Refactors

* 4D baseline stamp, cache recency stamp and tab id through CoreEdge (A2-VALUE-1, W-CORE-TIMING) ([#3135](https://github.com/red1oon/bim-ootb/issues/3135)) ([14ade15](https://github.com/red1oon/bim-ootb/commit/14ade155e7e97681a030665e1d3cf82d7673ba17)), closes [#3134](https://github.com/red1oon/bim-ootb/issues/3134)
* ERP env producers (crud_overlay._modelEnv, plugin_overlay env) through the one edge clock (A2-EDGE-2, W-EDGE-PRODUCERS) ([#3140](https://github.com/red1oon/bim-ootb/issues/3140)) ([7100588](https://github.com/red1oon/bim-ootb/commit/71005880170ec84666492e686fea913d021dfc8a)), closes [#3139](https://github.com/red1oon/bim-ootb/issues/3139)
* **help:** the help panel and the drag helper move to common/ (one implementation, ready for the Modeller) ([#3165](https://github.com/red1oon/bim-ootb/issues/3165)) ([d2c7b26](https://github.com/red1oon/bim-ootb/commit/d2c7b26f34887b39bb7d18759b22bc172e5876ce))
* room router + 4D inject time their § lines through CoreEdge (A2-TIMING-3, W-CORE-TIMING) ([#3124](https://github.com/red1oon/bim-ootb/issues/3124)) ([9b7d2f8](https://github.com/red1oon/bim-ootb/commit/9b7d2f86876c328d7b4c74c62129bc257405bba8)), closes [#3123](https://github.com/red1oon/bim-ootb/issues/3123)

## [1.91.0](https://github.com/red1oon/bim-ootb/compare/v1.90.0...v1.91.0) (2026-11-16)


### ✨ Features

* **devtools:** provenance hover - six layers behind a BIM body (F.23) ([#3064](https://github.com/red1oon/bim-ootb/issues/3064)) ([ab1e6e9](https://github.com/red1oon/bim-ootb/commit/ab1e6e9e5d9e1061f543932460e071ab0b4f5e79)), closes [#3063](https://github.com/red1oon/bim-ootb/issues/3063)
* **devtools:** the installed X0 Navigator knows when it is stale (W-X0-STAMP) ([#3092](https://github.com/red1oon/bim-ootb/issues/3092)) ([186d80a](https://github.com/red1oon/bim-ootb/commit/186d80ae1c0803e997dca8f2de10ac84f5620dee)), closes [#3091](https://github.com/red1oon/bim-ootb/issues/3091)
* **devtools:** X0 'Deploy main now' - publish main to Pages with this machine's gh login (W-X0-DEPLOY) ([#3106](https://github.com/red1oon/bim-ootb/issues/3106)) ([c41cdd7](https://github.com/red1oon/bim-ootb/commit/c41cdd788e5a26d0dd9ca12f6bc81ad43e239729)), closes [#3105](https://github.com/red1oon/bim-ootb/issues/3105)
* **devtools:** X0 'New witness for this file' - facts pre-filled, FAILs until filled (W-X0-NEWWIT) ([#3100](https://github.com/red1oon/bim-ootb/issues/3100)) ([9d4f81d](https://github.com/red1oon/bim-ootb/commit/9d4f81d6217654fa4821f46b1a1fea45e3925cba))
* **devtools:** X0 hover, F12 and warnings for message keys and door verbs (F-19, W-X0-CATALOG) ([#3103](https://github.com/red1oon/bim-ootb/issues/3103)) ([f541cde](https://github.com/red1oon/bim-ootb/commit/f541cde7cb60acabdce24ee86c9a9c3551b09892)), closes [#3101](https://github.com/red1oon/bim-ootb/issues/3101)


### 🐛 Fixes

* a form that needs one window says so as data (form.for) - W-RED1-WORDS R1, W-HELP-STUDENT S4, W-RED1-HELP H3 ([#3119](https://github.com/red1oon/bim-ootb/issues/3119)) ([752b51d](https://github.com/red1oon/bim-ootb/commit/752b51dcf27c62843169ee0718afd10760c6796e))
* **devtools:** keep the layered BIM hover tooltip inside the window; W-DXF-HOVER at its real viewport ([#3069](https://github.com/red1oon/bim-ootb/issues/3069)) ([5e01bc3](https://github.com/red1oon/bim-ootb/commit/5e01bc3d91437e61a2c250802f791963d38611aa)), closes [#3068](https://github.com/red1oon/bim-ootb/issues/3068)
* **devtools:** the § tag grammar reads hyphen-joined and §4D_-style tags whole ([#3099](https://github.com/red1oon/bim-ootb/issues/3099)) ([2c6e65d](https://github.com/red1oon/bim-ootb/commit/2c6e65d4e2825c78548ed2934006c950ff326f33)), closes [#3098](https://github.com/red1oon/bim-ootb/issues/3098)
* **scripts:** the bump parity gate judges the tree it bumps, not ~/bim-ootb (scope-blind before) ([#3112](https://github.com/red1oon/bim-ootb/issues/3112)) ([8cd2645](https://github.com/red1oon/bim-ootb/commit/8cd2645e9f1f9977ba6cb4554656584e1b4e0393)), closes [#3111](https://github.com/red1oon/bim-ootb/issues/3111)


### ♻️ Refactors

* **erp:** sessionContext and model_pa storeDue time their § line through Env.elapsed (A-4, W-CORE-TIMING) ([#3110](https://github.com/red1oon/bim-ootb/issues/3110)) ([e77fec1](https://github.com/red1oon/bim-ootb/commit/e77fec1695821c3393bd587421283d6c0b15cd5c)), closes [#3109](https://github.com/red1oon/bim-ootb/issues/3109)
* **viewer:** the 4D pair times its § lines through one shared edge, CoreEdge (A-6, W-CORE-TIMING) ([#3122](https://github.com/red1oon/bim-ootb/issues/3122)) ([80397d6](https://github.com/red1oon/bim-ootb/commit/80397d69a06c57037c3e68856cff05559f18deb8)), closes [#3121](https://github.com/red1oon/bim-ootb/issues/3121)

## [1.90.0](https://github.com/red1oon/bim-ootb/compare/v1.89.0...v1.90.0) (2026-11-15)


### ✨ Features

* **capex:** UAT self-marking, a reference pack + check.html (CAPEX §5.87) ([#3044](https://github.com/red1oon/bim-ootb/issues/3044)) ([0c71e61](https://github.com/red1oon/bim-ootb/commit/0c71e61836129491aa0fa405b7ff75907f48abab))
* **devtools:** hover a Modeller body to see the line that built it (F.21 slice 2) ([#3047](https://github.com/red1oon/bim-ootb/issues/3047)) ([460c6ee](https://github.com/red1oon/bim-ootb/commit/460c6eea3685e22b3bd511375d211c88124fc769)), closes [#3046](https://github.com/red1oon/bim-ootb/issues/3046)
* **devtools:** hover an ERP field to see every layer of code behind it (F.22) ([#3055](https://github.com/red1oon/bim-ootb/issues/3055)) ([ead91b6](https://github.com/red1oon/bim-ootb/commit/ead91b69af2efa12d419e21d61a10e7e0546da19)), closes [#3054](https://github.com/red1oon/bim-ootb/issues/3054)
* **door:** --script FILE --dry runs the whole file on a throw-away copy (W-DOOR-SCRIPT 5/0) ([#3028](https://github.com/red1oon/bim-ootb/issues/3028)) ([301773e](https://github.com/red1oon/bim-ootb/commit/301773e2ee22b9581949db88432acb8e552faa74))
* **door:** /M terminal menu + mis.menu (W-MIS-MENU 6/0) ([#3053](https://github.com/red1oon/bim-ootb/issues/3053)) ([5aac42b](https://github.com/red1oon/bim-ootb/commit/5aac42ba8f0913b514bccc702f205c21a7bc2ab3))
* **door:** master=Table/record on mis.list, mis.sum, mis.group - the rows of one parent (W-MIS-MASTER 4/0; bim-compiler ERP_MIS_WINDOW_FROM_CSV §12.12) ([#3004](https://github.com/red1oon/bim-ootb/issues/3004)) ([117793c](https://github.com/red1oon/bim-ootb/commit/117793c951a49cd25780efd515f07f92b6830ebb))
* **door:** mis.diff - a CSV against the table, read only (W-MIS-DIFF 5/0; bim-compiler ERP_MIS_WINDOW_FROM_CSV §12.13) ([#3011](https://github.com/red1oon/bim-ootb/issues/3011)) ([b3fadf9](https://github.com/red1oon/bim-ootb/commit/b3fadf95f44961e32a77f11d2e6a767c78936a1d))
* **dxf2bim:** --trace names the line that built each body (F.21 slice 1) ([#3043](https://github.com/red1oon/bim-ootb/issues/3043)) ([f7cb642](https://github.com/red1oon/bim-ootb/commit/f7cb642581921520f5ab5a77294f290e5aaa5da0)), closes [#3042](https://github.com/red1oon/bim-ootb/issues/3042)
* **erp:** Env.setEdge - rule_fold takes its op id from the one page edge (A-5) ([#3030](https://github.com/red1oon/bim-ootb/issues/3030)) ([58376fe](https://github.com/red1oon/bim-ootb/commit/58376fe3c4e393a921b6ef1371761df2dc232f74)), closes [#3029](https://github.com/red1oon/bim-ootb/issues/3029)
* **erp:** Env.stamp + Env.modelEnv, the login context's one clock (A1, additive) + W-ENV-VIEWS ([#3007](https://github.com/red1oon/bim-ootb/issues/3007)) ([d53b1fa](https://github.com/red1oon/bim-ootb/commit/d53b1fab943807dcd2829dc83a3bcaf32563e825))
* **erp:** Pack In reads DateProcessed from the page edge (A-5) ([#3033](https://github.com/red1oon/bim-ootb/issues/3033)) ([51438e7](https://github.com/red1oon/bim-ootb/commit/51438e7e5aaa7af85e57fa13101fb7800830cde6)), closes [#3032](https://github.com/red1oon/bim-ootb/issues/3032)
* **modeller:** model.open/convert/addbay/undo/close session lines (W-MODEL-SESSION 10/0) ([#3017](https://github.com/red1oon/bim-ootb/issues/3017)) ([27ac46c](https://github.com/red1oon/bim-ootb/commit/27ac46cc01e36cfe6dbd6f4564676b1ceff62313))
* **modeller:** model.save + save on close for the CLI Modeller session (W-MODEL-SAVE 7/0) ([#3051](https://github.com/red1oon/bim-ootb/issues/3051)) ([b26fd30](https://github.com/red1oon/bim-ootb/commit/b26fd30ebbf73c9631dee21ea478006bf7e22726))
* **ninja:** ninja.exec file=&lt;Table&gt;.csv - a CSV whose header is the model, as legacy Ninja (W-NINJA-CSV 6/0) ([#3036](https://github.com/red1oon/bim-ootb/issues/3036)) ([41175f5](https://github.com/red1oon/bim-ootb/commit/41175f58b4196760f7bcf2f9851c2e224de39558))
* **scripts:** ERP legacy-parity gate in bump.js (F-16) ([#3050](https://github.com/red1oon/bim-ootb/issues/3050)) ([f536709](https://github.com/red1oon/bim-ootb/commit/f53670923ba9726811bd5d91516191f06928a3aa))


### 🐛 Fixes

* **4d:** D2 — a structural element never elects what it carries (§STRUCT_NO_SUPPORT) ([#3022](https://github.com/red1oon/bim-ootb/issues/3022)) ([15523bc](https://github.com/red1oon/bim-ootb/commit/15523bc0e52ab516eeab3aa3dfce4619f25f88b2))
* **4d:** D5 — the floor slab a structural element stands on runs before sequence 2 of its level; its same-level holder first (§D5_FLOOR_SLAB) ([#3023](https://github.com/red1oon/bim-ootb/issues/3023)) ([a60d381](https://github.com/red1oon/bim-ootb/commit/a60d381f4ef5c57762151ae8b7c145d62f42f6de))
* **devtools:** ERP hover - every number in the tooltip opens its line; E4 presses them all ([#3059](https://github.com/red1oon/bim-ootb/issues/3059)) ([b71c15f](https://github.com/red1oon/bim-ootb/commit/b71c15fe6ec0647e60c6013b54391c0103c1b2ef)), closes [#3058](https://github.com/red1oon/bim-ootb/issues/3058)
* **devtools:** ERP hover asks the engine whether a callout exists (no false UNPORTED); Alt+1-9 ([#3057](https://github.com/red1oon/bim-ootb/issues/3057)) ([e82064f](https://github.com/red1oon/bim-ootb/commit/e82064f4a5044a7e2aaaddd3d42e79797e8140af)), closes [#3056](https://github.com/red1oon/bim-ootb/issues/3056)
* **door:** mis.new/mis.update refuse a foreign key that names no record, as legacy's web service (W-VALRULE-PARITY 5/0) ([#3041](https://github.com/red1oon/bim-ootb/issues/3041)) ([dbe4f52](https://github.com/red1oon/bim-ootb/commit/dbe4f52679a3079f1b32c8e286500ff3fc57ac52))
* **erp:** ws_kernel session date is the LOCAL day like legacy (A2 first file) ([#3010](https://github.com/red1oon/bim-ootb/issues/3010)) ([614bb12](https://github.com/red1oon/bim-ootb/commit/614bb12103a71115a057ab221c05bbe6c748b1ad))
* **modeller:** Exclude box on a shifted plan sheet + W-UAT-B0 raw Shed sheets -&gt; marked set (CAPEX §5.84) ([#3031](https://github.com/red1oon/bim-ootb/issues/3031)) ([9bd61fb](https://github.com/red1oon/bim-ootb/commit/9bd61fb3f806f0636f593a098d3baaae936bae1a))
* **modeller:** Keep / Accept all clear the reading modules' own assumptions (W-DXF-KEEP 4/0, v22, sw v274); prompts §D103 + §5.83 close ([#3019](https://github.com/red1oon/bim-ootb/issues/3019)) ([4f7a7db](https://github.com/red1oon/bim-ootb/commit/4f7a7db75aa3f135f0cf162bb746fa0120ce9019))


### 📝 Documentation

* **README:** architecture size line replaced by measured counts ([#3035](https://github.com/red1oon/bim-ootb/issues/3035)) ([4fc558b](https://github.com/red1oon/bim-ootb/commit/4fc558bb1f071911c3c19665a122ab244ef43dcd))
* **README:** roadmap objectives are landed (till, warehouse walk); lens family links ([#3037](https://github.com/red1oon/bim-ootb/issues/3037)) ([620ee01](https://github.com/red1oon/bim-ootb/commit/620ee01edad6e7068b8c88ddd8408b4fd54efd39))
* **README:** scope the 'to the cent' ERP parity claim to the scenarios compared ([#3027](https://github.com/red1oon/bim-ootb/issues/3027)) ([06e7eb0](https://github.com/red1oon/bim-ootb/commit/06e7eb0ab7b23f86e87447118e8ae1009bd8e744))


### ♻️ Refactors

* **4d:** one owner for the support relation — support_sweep delegates to cpm_schedule (§I.1a, step 0) ([#3018](https://github.com/red1oon/bim-ootb/issues/3018)) ([039d2e2](https://github.com/red1oon/bim-ootb/commit/039d2e2eabed5e7f48ea65f0d120e94124284853))
* **erp:** crud_core.localDay takes the caller's instant; report handlers refuse a missing ctx.today (A2) ([#3026](https://github.com/red1oon/bim-ootb/issues/3026)) ([33263ed](https://github.com/red1oon/bim-ootb/commit/33263ed2d323a2888972a6c39fb5a76cdc4e05ed))
* **erp:** Import* + ClientAcctProcessor read now from the env, never a wall clock (A2) ([#3013](https://github.com/red1oon/bim-ootb/issues/3013)) ([393bb69](https://github.com/red1oon/bim-ootb/commit/393bb69116eb81a246d369e7abbd70977b96e25c))
* **erp:** InvoiceGenerate + InOutGenerate date fallback = the env's local day, not the UTC wall clock (A2) ([#3016](https://github.com/red1oon/bim-ootb/issues/3016)) ([190e92d](https://github.com/red1oon/bim-ootb/commit/190e92d1b274b9cce151382b7d2ce3d5999eb900))
* **erp:** model_asi + doc_poster never read a wall clock; the ASI dialog day is local (A2) ([#3021](https://github.com/red1oon/bim-ootb/issues/3021)) ([d784c6c](https://github.com/red1oon/bim-ootb/commit/d784c6c0e5539e37df4f8962d33efbeee81b4760))

## [1.89.0](https://github.com/red1oon/bim-ootb/compare/v1.88.0...v1.89.0) (2026-11-14)


### ✨ Features

* **dev:** §LOG_STAMP - every saved witness log says which code made it ([#2927](https://github.com/red1oon/bim-ootb/issues/2927)) ([#2928](https://github.com/red1oon/bim-ootb/issues/2928)) ([2c1e7c9](https://github.com/red1oon/bim-ootb/commit/2c1e7c94c4812567290df24128d323e49f18b56c))
* **devtools:** Context for this file - X0 command and facts-server tool ([#2965](https://github.com/red1oon/bim-ootb/issues/2965)) ([#2966](https://github.com/red1oon/bim-ootb/issues/2966)) ([6e938ef](https://github.com/red1oon/bim-ootb/commit/6e938ef08e25866b63474cbfdb3e4ce25cea760c))
* **devtools:** Find All References for a field of the shared object - editor provider and facts-server tool ([#2983](https://github.com/red1oon/bim-ootb/issues/2983)) ([#2985](https://github.com/red1oon/bim-ootb/issues/2985)) ([acdeef2](https://github.com/red1oon/bim-ootb/commit/acdeef2b9b6743a73e2daafe6eebdc2f97f0247d))
* **devtools:** one-click cache bump - warning and quick fix for an edited cached file ([#2986](https://github.com/red1oon/bim-ootb/issues/2986)) ([#2988](https://github.com/red1oon/bim-ootb/issues/2988)) ([3499a68](https://github.com/red1oon/bim-ootb/commit/3499a6888e1ee929456c3a02e55aa56d0cf95cd1))
* **devtools:** tag hover says the last provable value or names why there is none ([#2969](https://github.com/red1oon/bim-ootb/issues/2969)) ([#2970](https://github.com/red1oon/bim-ootb/issues/2970)) ([7b03005](https://github.com/red1oon/bim-ootb/commit/7b030057fb648750e073191f97b509eeb97bdaee))
* **devtools:** values beside the code read extra log folders; the bake writes the standard stamp ([#2976](https://github.com/red1oon/bim-ootb/issues/2976)) ([#2977](https://github.com/red1oon/bim-ootb/issues/2977)) ([9468d73](https://github.com/red1oon/bim-ootb/commit/9468d73a4d4031596a22f6e7b68ae6b37e408c4c))
* **devtools:** X0 Navigator - cost if deployed, first version ([#2943](https://github.com/red1oon/bim-ootb/issues/2943)) ([#2944](https://github.com/red1oon/bim-ootb/issues/2944)) ([6209571](https://github.com/red1oon/bim-ootb/commit/6209571807c57e85095489abe2c6c030c2680a22))
* **devtools:** X0 Navigator - Run and ship, first version; real-VS-Code check covers the three new features ([#2947](https://github.com/red1oon/bim-ootb/issues/2947)) ([#2948](https://github.com/red1oon/bim-ootb/issues/2948)) ([9e8d345](https://github.com/red1oon/bim-ootb/commit/9e8d34545f36c61d3a67e78c44a9141affb4cc63))
* **devtools:** X0 Navigator - values beside the code, first version ([#2945](https://github.com/red1oon/bim-ootb/issues/2945)) ([#2946](https://github.com/red1oon/bim-ootb/issues/2946)) ([5c89d63](https://github.com/red1oon/bim-ootb/commit/5c89d63ec0132d61c04d174236f40c5b5508c21e))
* **devtools:** X0 Navigator keeps its own fresh APP index ([#2924](https://github.com/red1oon/bim-ootb/issues/2924)) ([#2925](https://github.com/red1oon/bim-ootb/issues/2925)) ([fed5fe5](https://github.com/red1oon/bim-ootb/commit/fed5fe51b67015dea15834901c8098384fbe68da))
* **devtools:** X0 Navigator slice 1 — APP.x go-to-definition + hover, §TAG hover ([#2922](https://github.com/red1oon/bim-ootb/issues/2922)) ([d7ca9eb](https://github.com/red1oon/bim-ootb/commit/d7ca9eb399cb6f5398d080501eef6bbc19cd5305))
* **devtools:** x0-facts - a local MCP facts server for AI assistants (no npm, read-only, off by default) ([#2955](https://github.com/red1oon/bim-ootb/issues/2955)) ([a3d7013](https://github.com/red1oon/bim-ootb/commit/a3d701378efeb9b10622c1cb1a226c7eea69c37d))
* **door:** a practice Ninja workbook for the guide's lines (W-NINJA-EXEC E9) ([#2979](https://github.com/red1oon/bim-ootb/issues/2979)) ([e143941](https://github.com/red1oon/bim-ootb/commit/e143941dee377acf6e98b9e036fb8119a160b365))
* **door:** ninja.exec - a whole Ninja workbook staged in one line ([#2978](https://github.com/red1oon/bim-ootb/issues/2978)) ([84adb21](https://github.com/red1oon/bim-ootb/commit/84adb218cf97f9f1883fae30dd0882f4d369859e))
* **door:** ninja.rollback and ninja.export - undo one staged bundle, write a bundle back as a workbook (bim-compiler ERP_MIS_WINDOW_FROM_CSV §12.11) ([#3003](https://github.com/red1oon/bim-ootb/issues/3003)) ([5e92d80](https://github.com/red1oon/bim-ootb/commit/5e92d8060cd6f8cf6b53bf24076630fef0ee838f))
* **door:** ninja.workflow - the document columns on one staged table ([#2987](https://github.com/red1oon/bim-ootb/issues/2987)) ([f994f26](https://github.com/red1oon/bim-ootb/commit/f994f26f4150b04464aa71a23d54d275230deaf8))
* **door:** the practice workbook shows a tab on the Business Partner window (PR_Referral, Master=C_BPartner) ([#2994](https://github.com/red1oon/bim-ootb/issues/2994)) ([dfc361f](https://github.com/red1oon/bim-ootb/commit/dfc361f8f008668cd8f3c280e8343ab979900c71))
* **editor:** slog and spec snippets, witnessed ([#2962](https://github.com/red1oon/bim-ootb/issues/2962)) ([#2963](https://github.com/red1oon/bim-ootb/issues/2963)) ([55c0e02](https://github.com/red1oon/bim-ootb/commit/55c0e02a28c39513074dc774b982d769f68c9c08))
* **ninja:** a tab on any window - a Master outside the sheet is looked up in the dictionary, as legacy Ninja does (sw v1076) ([#2992](https://github.com/red1oon/bim-ootb/issues/2992)) ([89d7078](https://github.com/red1oon/bim-ootb/commit/89d7078be4b4920f63e401854ce341feae27366c))
* **ninja:** reuse a table the dictionary already holds, as legacy Ninja does; window= on the write verbs (sw v1075) ([#2984](https://github.com/red1oon/bim-ootb/issues/2984)) ([804ed33](https://github.com/red1oon/bim-ootb/commit/804ed3319a5c9da294c70ae8aa2133493a7f5a88))


### 🐛 Fixes

* **app-surface:** a nested checkout is a copy, not source - never indexed (R10) ([#2930](https://github.com/red1oon/bim-ootb/issues/2930)) ([#2931](https://github.com/red1oon/bim-ootb/issues/2931)) ([a43eecc](https://github.com/red1oon/bim-ootb/commit/a43eecc72ef407fb5f8ba5e1ca84518b176127af))
* **capex:** record links on the legacy source open the server the rows were read from (snapshot meta.base), not a fixed localhost:8088 ([#2989](https://github.com/red1oon/bim-ootb/issues/2989)) ([19a919d](https://github.com/red1oon/bim-ootb/commit/19a919d51b9c355364263d1f17e18f37af6a8458))
* **deploy:** erp/version.json stays valid JSON when the commit subject has two numbers; Fetch back fails on an unreadable stamp ([#2951](https://github.com/red1oon/bim-ootb/issues/2951)) ([143edee](https://github.com/red1oon/bim-ootb/commit/143edeef3e51f56cf3b171f5bd463258086ff906))
* **devtools:** APP index sees a file that binds 'var A = APP' ([#2961](https://github.com/red1oon/bim-ootb/issues/2961)) ([#2964](https://github.com/red1oon/bim-ootb/issues/2964)) ([da14e07](https://github.com/red1oon/bim-ootb/commit/da14e072731143741a688598aae766925da7f72f))
* **devtools:** APP index sees split-file parts and init(A); a phantom with an untied write says PHANTOM? ([#2974](https://github.com/red1oon/bim-ootb/issues/2974)) ([#2975](https://github.com/red1oon/bim-ootb/issues/2975)) ([3b7cd75](https://github.com/red1oon/bim-ootb/commit/3b7cd756db3240a865a0f232caa9d9d96a94ad77))
* **devtools:** context witness fixture no longer indexed as a real field ([#2967](https://github.com/red1oon/bim-ootb/issues/2967)) ([#2968](https://github.com/red1oon/bim-ootb/issues/2968)) ([48b432f](https://github.com/red1oon/bim-ootb/commit/48b432f5c635e36d23fe1614113cf6915b53c01f))
* **devtools:** tag hover shows the last value (or the reason) right under the tag name ([#2980](https://github.com/red1oon/bim-ootb/issues/2980)) ([#2981](https://github.com/red1oon/bim-ootb/issues/2981)) ([8b16183](https://github.com/red1oon/bim-ootb/commit/8b161835162ed4c813c6aa01ba242c4fe9fc9cbb))
* **devtools:** X0 Navigator installs as a .vsix (no-npm packer); the symlink install did not load ([#2938](https://github.com/red1oon/bim-ootb/issues/2938)) ([#2939](https://github.com/red1oon/bim-ootb/issues/2939)) ([447b3b3](https://github.com/red1oon/bim-ootb/commit/447b3b3d19593753954fe939f9029ccff0383f91))
* **door:** a window made at the terminal showed an EMPTY grid in the browser - its fields carried no grid flag ([#2998](https://github.com/red1oon/bim-ootb/issues/2998)) ([1016875](https://github.com/red1oon/bim-ootb/commit/1016875d601aa191bfce392231194e924f8973cb))
* **modeller:** ERP ▸ Project Order on a model made in the Modeller says why it cannot price and names the Viewer route (was an empty panel and a page error) ([#2990](https://github.com/red1oon/bim-ootb/issues/2990)) ([52737f3](https://github.com/red1oon/bim-ootb/commit/52737f34e8c1b951814e84f6044ecb729133d6f8))
* **ninja:** rollback is one model, a bundle has its own menu node (sw v1074) ([#2973](https://github.com/red1oon/bim-ootb/issues/2973)) ([c821676](https://github.com/red1oon/bim-ootb/commit/c8216766a009ff7e65bb4c4e9bdd846e7926a72c))


### ⚡ Performance

* **door:** keep an image of the replayed op-log, apply only the ops after it ([#2993](https://github.com/red1oon/bim-ootb/issues/2993)) ([05b967e](https://github.com/red1oon/bim-ootb/commit/05b967e9d9441337d01432281f4b5131bc0c2bce))


### 📝 Documentation

* **deploy:** correct the stale note in deploy-pages.yml - two publishers, the last one wins ([#2958](https://github.com/red1oon/bim-ootb/issues/2958)) ([4ed4e86](https://github.com/red1oon/bim-ootb/commit/4ed4e86ffcf17e5abc910d740473512262748d7a))
* **devtools:** X0 README - how to run the real-VS-Code witness ([#2932](https://github.com/red1oon/bim-ootb/issues/2932)) ([#2935](https://github.com/red1oon/bim-ootb/issues/2935)) ([47bcac4](https://github.com/red1oon/bim-ootb/commit/47bcac4be1804de7f4a63463e81eac35cb097495))

## [1.88.0](https://github.com/red1oon/bim-ootb/compare/v1.87.0...v1.88.0) (2026-11-10)


### ✨ Features

* **erp-migrate:** "Migrate from Business Central (alpha)" — BC's own Excel export, read with Microsoft's published table definitions (W-BC-MIGRATE 17/0, W-BC-MIGRATE-LIVE 11/0) ([#2765](https://github.com/red1oon/bim-ootb/issues/2765)) ([0a3f1b0](https://github.com/red1oon/bim-ootb/commit/0a3f1b0c9a17c9cd1cbb7c809ca40a000f54a498))
* **modeller-rules:** a rules edit applies wherever its file is read (room-schedule source, FP borrow) + header names those readers (W-RULES-CLASS C1/C5-C7 9/0) ([#2779](https://github.com/red1oon/bim-ootb/issues/2779)) ([d6054ce](https://github.com/red1oon/bim-ootb/commit/d6054ce06322c8679920740f60f24a99f108a09b))
* **modeller-rules:** rules editor names the building TYPE it edits + checkedOn + fleet check (W-RULES-CLASS, W-RULES-FLEET 4/0) ([#2776](https://github.com/red1oon/bim-ootb/issues/2776)) ([a751e45](https://github.com/red1oon/bim-ootb/commit/a751e458ce849d2ce81f3a0c910c5e2aa538ea23))


### 🐛 Fixes

* **erp-bimdoc:** BIM Document actions into the AD — Open = AD_Process under the gear, progress = virtual ColumnSQL columns in the Task/Phase grids, register grid from the plugin's AD_Field; lens deleted (W-BIMDOC 32/0, W-PLUGIN-AD-ACTIONS PASS) ([#2769](https://github.com/red1oon/bim-ootb/issues/2769)) ([25572d8](https://github.com/red1oon/bim-ootb/commit/25572d84dfd98bd823d299196766f9583db53a0b))
* **mcp:** published connector works from a flat download again ([#2766](https://github.com/red1oon/bim-ootb/issues/2766) regression): door.js/verbs.json/edit_cli.js resolved beside bim_mcp.js first, then the repo layout; missing files print their curl line; W-MCP-DOWNLOAD ([#2767](https://github.com/red1oon/bim-ootb/issues/2767)) ([f57e963](https://github.com/red1oon/bim-ootb/commit/f57e963155d544fcebfdb6896b1ad08b227a1b7a))
* **modeller:** the Rules editor loads the building's rules first when they are not loaded yet (W-E2E-RULES-EDIT 7/0) ([#2764](https://github.com/red1oon/bim-ootb/issues/2764)) ([2ae402f](https://github.com/red1oon/bim-ootb/commit/2ae402f7eb9c1c4ba551c83ee7c28a0eca1f5542))
* **modeller:** the walk build-up is held while the walk commits, then plays (W-E2E-REVEAL-CLOCK 5/0) ([#2762](https://github.com/red1oon/bim-ootb/issues/2762)) ([c070ab6](https://github.com/red1oon/bim-ootb/commit/c070ab699f81a17cce315fa7297492aa5a3b3097))
* **modeller:** the walk build-up runs on rendered time, so a commit that blocks the page cannot finish it unseen (W-E2E-REVEAL-CLOCK 4/0) ([#2760](https://github.com/red1oon/bim-ootb/issues/2760)) ([33467f5](https://github.com/red1oon/bim-ootb/commit/33467f5ce561b69bd5b33b46c857a50f6e7e54e3))

## [1.87.0](https://github.com/red1oon/bim-ootb/compare/v1.86.0...v1.87.0) (2026-11-09)


### ✨ Features

* **common:** shared browser file store + ?open=store: in the Viewer and Modeller — BIM Document "Open in …" (W-FILESTORE 16/0) ([#2747](https://github.com/red1oon/bim-ootb/issues/2747)) ([6c694c4](https://github.com/red1oon/bim-ootb/commit/6c694c43b0569b6e072d0bc5a4d88022c6cc6c74))
* **erp-migrate:** export headers = iDempiere columns only; Odoo provenance to provenance.json ([#2715](https://github.com/red1oon/bim-ootb/issues/2715)) ([033bcd8](https://github.com/red1oon/bim-ootb/commit/033bcd8537aaeef8fd2af0fbd7c67d0a741b009e))
* **erp-migrate:** Odoo migration hardened for REAL data, not the demo company (W-ODOO-MESSY 14/0, W-ROLE-ACCESS-UPDATE 9/0) ([#2755](https://github.com/red1oon/bim-ootb/issues/2755)) ([e786372](https://github.com/red1oon/bim-ootb/commit/e78637284f1119e412ac09a91847be733bc443d9))
* **erp-migrate:** point the Odoo agent at YOUR Odoo — flags, password asked in the terminal, real order picked (W-ODOO-OWNDB) ([#2723](https://github.com/red1oon/bim-ootb/issues/2723)) ([c0e193d](https://github.com/red1oon/bim-ootb/commit/c0e193de54323db57f6637d5219e9f541890f4fe))
* **erp:** "Migrate from Odoo" form — plugin on the ONE generic form engine (+ 4 generic renderer capabilities) ([#2743](https://github.com/red1oon/bim-ootb/issues/2743)) ([144e07e](https://github.com/red1oon/bim-ootb/commit/144e07ebda75f0ad133610880b67d3c6d9fbf033))
* **erp/odoo_agent:** export v3 — one Ninja-shape migration workbook ([#2732](https://github.com/red1oon/bim-ootb/issues/2732)) ([f73e8c3](https://github.com/red1oon/bim-ootb/commit/f73e8c3bfd65765037a13e99656aa677f9b762f0))
* **erp/plugins:** Ninja data migration — MigrateExcelData as a plugin + the twin defaults it exposed ([#2734](https://github.com/red1oon/bim-ootb/issues/2734)) ([8541065](https://github.com/red1oon/bim-ootb/commit/8541065faaf8494361eed7767b7afb6548a3b745))
* **erp:** attachment phase 2 (large entries into the shared browser file store) + BIM Document "Open in Modeller / Viewer" + film hours/chain evidence (W-BIMDOC 19/0, W-ATTACH 10/0) ([#2751](https://github.com/red1oon/bim-ootb/issues/2751)) ([267fd98](https://github.com/red1oon/bim-ootb/commit/267fd980966860e93abdf040635cf06fa62ac52a))
* **erp:** BIM Document core plugin (table, window, Project Task sub-tab, DocAction family, supersede, computed progress) + W-BIMDOC (12 arms PASS) ([#2746](https://github.com/red1oon/bim-ootb/issues/2746)) ([bd1ea1c](https://github.com/red1oon/bim-ootb/commit/bd1ea1c1dd03e249ba90ad763ce6223f338947e9))
* **erp:** generated ERP verb inventory N from the dictionary + witness (W-ERP-VERBS, N=1153 X=0) ([#2739](https://github.com/red1oon/bim-ootb/issues/2739)) ([c63868e](https://github.com/red1oon/bim-ootb/commit/c63868e6140884d487754d946ee7f99344300f1d))
* **erp:** ProjectSetType + ProjectPhaseGenOrder (verbatim ports), MOrder(MProject), record delete cascades its attachment and sweeps the file store, film beats 1/9 evidence (W-BIMDOC 27/0) ([#2757](https://github.com/red1oon/bim-ootb/issues/2757)) ([f2ddeac](https://github.com/red1oon/bim-ootb/commit/f2ddeac1bb529038d7878df5814bf943ce2f594a))
* **modeller:** a Walked Fixtures type row selects + frames its whole set; the category shows itself after a walk (W-E2E-TYPESET-ZOOM 9/0) ([#2753](https://github.com/red1oon/bim-ootb/issues/2753)) ([8815e7a](https://github.com/red1oon/bim-ootb/commit/8815e7a9d268ca0bfe0d3c55c5451ae4a9efd59d))
* **modeller:** a walked Outliner leaf is framed at a visible size, from below when it hangs under a ceiling (W-E2E-SINGLE-FRAME 7/0) ([#2756](https://github.com/red1oon/bim-ootb/issues/2756)) ([cbab6eb](https://github.com/red1oon/bim-ootb/commit/cbab6eb0bdb761a0bb220a68a15b2dc490cefa26))
* **modeller:** drawn FP equipment in the drawn-mains reader (W-DRAWN-MAINS 67/0) ([#2724](https://github.com/red1oon/bim-ootb/issues/2724)) ([864feaf](https://github.com/red1oon/bim-ootb/commit/864feaf51be2fe02e026098fcc7278d349463567))
* **modeller:** the walker writes each device's mount face; the close-up stands in front of it (W-E2E-SINGLE-FRAME 9/0) ([#2758](https://github.com/red1oon/bim-ootb/issues/2758)) ([ca352be](https://github.com/red1oon/bim-ootb/commit/ca352bebf68a353881c36e467e3fc5118c80c09f))
* **viewer:** generated Viewer action inventory, the N for "X of N" Viewer verbs (W-VIEWER-ACTIONS 8/0) ([#2735](https://github.com/red1oon/bim-ootb/issues/2735)) ([d49d885](https://github.com/red1oon/bim-ootb/commit/d49d885d6462f09f42b1a77c6368899f9c90c56a))
* **viewer:** verb 6 film_path_visibility — what each cinema_path band sees of the drawn services (W-FILM-PATH-VIS 7/0) ([#2736](https://github.com/red1oon/bim-ootb/issues/2736)) ([c43d5b7](https://github.com/red1oon/bim-ootb/commit/c43d5b72d5d08312e6c48f069357daecc37af0fb))
* **viewer:** verb 6 minimum samples per band + interior (bands-only) count (W-FILM-PATH-VIS 9/0) ([#2737](https://github.com/red1oon/bim-ootb/issues/2737)) ([7f08bdc](https://github.com/red1oon/bim-ootb/commit/7f08bdc585a999fd9973b40fa95224487d1ad795))
* **viewer:** Viewer driver + first two read-only Viewer verbs viewer_counts, viewer_clashes via bim_mcp (W-VIEWER-VERBS 7/0, X=1 of 64 actions) ([#2740](https://github.com/red1oon/bim-ootb/issues/2740)) ([27b905c](https://github.com/red1oon/bim-ootb/commit/27b905c2a183a09569ed2ff67f6ed8beb77c4074))
* **walker:** drawn runs on the roof surface where nothing is above (owner: "On the roof surface"; W-DRAWN-WALK 85/0) ([#2730](https://github.com/red1oon/bim-ootb/issues/2730)) ([da7f038](https://github.com/red1oon/bim-ootb/commit/da7f038b4cba854f46a9c8420a013a82a245f574))
* **walker:** drawn services enter the walk: mains_to_db, --federate, drawn ACMV runs at void-middle height, drawn terminals replace borrowed (W-DRAWN-WALK 28/0) ([#2725](https://github.com/red1oon/bim-ootb/issues/2725)) ([627e440](https://github.com/red1oon/bim-ootb/commit/627e440a345aa81fdcfd6e8705712736f0726e3d))
* **walker:** drawn walk floor first for items with no ceiling: floor under the item, then STR structure above that floor; floor below the set; plan only when no floor (W-DRAWN-WALK 79/0) ([#2728](https://github.com/red1oon/bim-ootb/issues/2728)) ([7019405](https://github.com/red1oon/bim-ootb/commit/701940567bfe953aa609fa9f3c7487a431152d1e))
* **walker:** FP equipment enters the walk: drawn_equipment placed at the NFPA-10 mount height on the floor under each item, band sprinkler heads dropped on covered storeys, anchor-only (no mesh keyed on kind) (W-DRAWN-WALK 43/0) ([#2726](https://github.com/red1oon/bim-ootb/issues/2726)) ([98122fc](https://github.com/red1oon/bim-ootb/commit/98122fc02ada3879373fdf99df583a816ca8aae7))
* **walker:** owner rulings on the drawn walk: exposed under structure, no sprinklers until answered, 1.2 m wall mount; outline floor test, storey match by elevation, federated storeys, drawn-only view (W-DRAWN-WALK 72/0) ([#2727](https://github.com/red1oon/bim-ootb/issues/2727)) ([9ea689c](https://github.com/red1oon/bim-ootb/commit/9ea689c6fbe8ac15846ca82a94f9254e556c3c8c))


### 🐛 Fixes

* **app-surface:** R9 uses the shared single-pass tokenizer (/* inside // no longer hides code); phantom 319-&gt;271 on same tree ([#2738](https://github.com/red1oon/bim-ootb/issues/2738)) ([df13bf6](https://github.com/red1oon/bim-ootb/commit/df13bf695ce38d7545240760f9a1c557db9711ca))
* **erp-tests:** 11 stale witness instruments — sql.js JS/wasm version mix + a deleted file ([#2714](https://github.com/red1oon/bim-ootb/issues/2714)) ([8a282d3](https://github.com/red1oon/bim-ootb/commit/8a282d3298096e1d308ab2f64c32799c3725d21b))
* **erp-tests:** W-CORE-UNTOUCHED CU4 counts code references, not a module named in a comment ([#2721](https://github.com/red1oon/bim-ootb/issues/2721)) ([148ee3d](https://github.com/red1oon/bim-ootb/commit/148ee3d0f2446cb50943fe3e80ad88c16bd3891f))
* **erp-tests:** W-FN-PARITY reports clock cases of a stale oracle instead of failing them ([#2722](https://github.com/red1oon/bim-ootb/issues/2722)) ([2739293](https://github.com/red1oon/bim-ootb/commit/27392931727a9124f76b46049c3f5c2a7bcd0409))
* **erp-tests:** W-GRIDTAB-LIVE Asset Group expectation follows MAssetGroup.afterSave, not insert_Accounting ([#2719](https://github.com/red1oon/bim-ootb/issues/2719)) ([545f8a5](https://github.com/red1oon/bim-ootb/commit/545f8a5eae4f03a22c7803b5c6285d81df00f670))
* **erp-tests:** W-MASTER-SAVE-RULES + W-ERP-ENGINE-SUBSET instruments caught up with three host refactors ([#2720](https://github.com/red1oon/bim-ootb/issues/2720)) ([ff9f109](https://github.com/red1oon/bim-ootb/commit/ff9f109a2ff5ab67b02c541153ae15c2cb9d310d))
* **erp/plugins:** Migrate from Odoo on its own id band (9542001-9542999) + W-PLUGIN-ID-BANDS guard ([#2748](https://github.com/red1oon/bim-ootb/issues/2748)) ([553ee22](https://github.com/red1oon/bim-ootb/commit/553ee2257326b8b4588cf8fe00b31b79824d4de6))
* **erp:** a born tenant's rows are what MSetup's PO saves write + generated setInitialDefaults of every model class ([#2745](https://github.com/red1oon/bim-ootb/issues/2745)) ([398a46c](https://github.com/red1oon/bim-ootb/commit/398a46c12c15c9da7f072620ef5400d2b44dbdbc))
* **erp:** Find window 'Records = N' counts through the tip reader, as the grid does ([#2749](https://github.com/red1oon/bim-ootb/issues/2749)) ([7e566e1](https://github.com/red1oon/bim-ootb/commit/7e566e105f60ceb05202f2d346af4bbb940588af))
* **modeller:** point items take their position from the transformed block geometry, not the INSERT point (W-DRAWN-MAINS 71/0) ([#2729](https://github.com/red1oon/bim-ootb/issues/2729)) ([37130e8](https://github.com/red1oon/bim-ootb/commit/37130e8e75430534d798b52b01fb586045431299))
* **viewer:** drawn-services film — build-up honours the drawn-only isolate, ending-orbit cease keeps the drawn.services layer, per-frame §DRAWN-OVERLAY-FRAME (W-DRAWN-FILM-FRAME 6/0, W-CEASE 39/0) ([#2742](https://github.com/red1oon/bim-ootb/issues/2742)) ([1f693f1](https://github.com/red1oon/bim-ootb/commit/1f693f14aa041f22ac321e60abdb5b40287aa487))
* **walker:** a band re-anchor target level must contain a floor slab; declared reference levels are not floors (§12a, owner "Contains a slab"; W-BAND-REANCHOR 12/0) ([#2759](https://github.com/red1oon/bim-ootb/issues/2759)) ([af1a5ae](https://github.com/red1oon/bim-ootb/commit/af1a5ae9e43554ece00560153a677ec21222a0e1))
* **walker:** borrowed band rows re-anchored to this building's floors by storey order, placed only on a host (owner: "Re-anchor + host"; W-BAND-REANCHOR 9/0) ([#2752](https://github.com/red1oon/bim-ootb/issues/2752)) ([16b3c20](https://github.com/red1oon/bim-ootb/commit/16b3c205ebd70668152312a59b4f0d4315d19243))
* **walker:** on-roof surface is the highest roof-classified layer on the deck (§11a, W-DRAWN-WALK 87/0) ([#2731](https://github.com/red1oon/bim-ootb/issues/2731)) ([8b5aaf6](https://github.com/red1oon/bim-ootb/commit/8b5aaf683228b06ee83372901bf853bae41f3c7a))

## [1.86.0](https://github.com/red1oon/bim-ootb/compare/v1.85.0...v1.86.0) (2026-11-08)


### ✨ Features

* **erp-migrate:** odoo_agent export.js — user-run Odoo master-data export to iDempiere import files (W-ODOO-EXPORT) ([#2709](https://github.com/red1oon/bim-ootb/issues/2709)) ([66ea55d](https://github.com/red1oon/bim-ootb/commit/66ea55d98ae04638a497c619c447fcfcc6d65185))
* **erp:** Attachment on every AD window tab, one generic module (ad_attachment.js), W-ATTACH witness ([#2707](https://github.com/red1oon/bim-ootb/issues/2707)) ([59d9a32](https://github.com/red1oon/bim-ootb/commit/59d9a32389b8d3e11f070dc90d2e5227cfe8a964))
* **ifc:** keep the IFC's stated grid on both open routes (ifc_grid_axis, W-IFC-GRID 29/0) ([#2702](https://github.com/red1oon/bim-ootb/issues/2702)) ([8d1ede9](https://github.com/red1oon/bim-ootb/commit/8d1ede96ce76a76dd161839c60e8fb9764ba5fd9))
* **ifc:** ONE FRAME, both IFC routes land a file in one local frame with a recorded offset; site facts read (W-ONE-FRAME 28/0) ([#2710](https://github.com/red1oon/bim-ootb/issues/2710)) ([fbe06d6](https://github.com/red1oon/bim-ootb/commit/fbe06d6426066b363bfb7c998dee54fd6e91df47))
* **modeller:** a block shift hinges every crossing element at one plane; edit_cli needs one file and can drive the live site (§14) ([#2688](https://github.com/red1oon/bim-ootb/issues/2688)) ([16b0b65](https://github.com/red1oon/bim-ootb/commit/16b0b65aa31fbd6c1bd01aca4fbb4fc716dc4773))
* **modeller:** block shift as one edit, limit and bay in the report, 3-axis move fix (§13) ([#2685](https://github.com/red1oon/bim-ootb/issues/2685)) ([36d0885](https://github.com/red1oon/bim-ootb/commit/36d0885300a427b67a77d65a7bab0cac6a895607))
* **modeller:** drawn-mains reader, plan-level duct centrelines (W-DRAWN-MAINS 41/0) ([#2700](https://github.com/red1oon/bim-ootb/issues/2700)) ([507efca](https://github.com/red1oon/bim-ootb/commit/507efca86761ef53c0c47b2e78bcdde6f38d55d6))
* **modeller:** edit_cli stops an edit that adds red; the edit report loads on the first grid move (§15) ([#2699](https://github.com/red1oon/bim-ootb/issues/2699)) ([3ef4cd2](https://github.com/red1oon/bim-ootb/commit/3ef4cd26302087dc7fa96004d64214039a586914))
* **modeller:** no model calls without --model-calls, a free hand-off mode, bay_add.js loads on first use again (§14.6) ([#2697](https://github.com/red1oon/bim-ootb/issues/2697)) ([4a07085](https://github.com/red1oon/bim-ootb/commit/4a0708565818df58aaa30ddee584e2106375aeb1))
* **trunk:** a corridor trunk says it is a proposal, never a main (W-E2E-SEEDTRUNK N10) ([#2692](https://github.com/red1oon/bim-ootb/issues/2692)) ([29c22c9](https://github.com/red1oon/bim-ootb/commit/29c22c9f50ef7b6527084669f344f0f8ddcc9314))
* **viewer:** totals and quantities leave provisional walked devices out (§11 P7, W-PROV-TOTALS) ([#2698](https://github.com/red1oon/bim-ootb/issues/2698)) ([50fbbc2](https://github.com/red1oon/bim-ootb/commit/50fbbc284717469e545f0387b999a5e7fb917831))
* **walk:** a band duct or pipe piece with no main is not placed (W-WALK-MAINS N7-N9) ([#2687](https://github.com/red1oon/bim-ootb/issues/2687)) ([6c3cb3a](https://github.com/red1oon/bim-ootb/commit/6c3cb3ac0af1f5e6e42fb7311261dd7346b0096e))
* **walk:** borrowed-density devices are provisional, out of the placed count, labelled everywhere (§11) ([#2695](https://github.com/red1oon/bim-ootb/issues/2695)) ([c5ddd57](https://github.com/red1oon/bim-ootb/commit/c5ddd57917be42da425d828495eb9702d1fd52bf))
* **walk:** no main without a drawing on ACMV, FP and PLB; the walker says why (W-WALK-MAINS) ([#2682](https://github.com/red1oon/bim-ootb/issues/2682)) ([c47562a](https://github.com/red1oon/bim-ootb/commit/c47562ad89feb7a21e5247ee615989d559bff686))


### 🐛 Fixes

* **modeller:** drawn-mains reader takes the US NCS layers, missing blocks, guarded mirror correction (W-DRAWN-MAINS 47/0) ([#2701](https://github.com/red1oon/bim-ootb/issues/2701)) ([a27b88c](https://github.com/red1oon/bim-ootb/commit/a27b88c005322fd28ecc735f30e9937906121b15))
* **modeller:** mains grid choice prefers more tags then the sheet's storey; fittings_unjoined in the log (W-DRAWN-MAINS 53/0) ([#2704](https://github.com/red1oon/bim-ootb/issues/2704)) ([3ccbe69](https://github.com/red1oon/bim-ootb/commit/3ccbe69ce8a460b3d391834d821afeb78e78e488))
* **trunk:** plan the corridor trunk on walls and doors where the mesh is (W-TRUNK-REAL-BOX) ([#2691](https://github.com/red1oon/bim-ootb/issues/2691)) ([d549558](https://github.com/red1oon/bim-ootb/commit/d549558ad3ac36ae3871e5679a1dcaac04058291))
* **walk:** do not say no sheet held of a file that holds the service (W-WALK-MAINS N6) ([#2686](https://github.com/red1oon/bim-ootb/issues/2686)) ([7e4efcb](https://github.com/red1oon/bim-ootb/commit/7e4efcba9d9682adca10e0102152aab3011fd923))


### 📝 Documentation

* **walker:** do not say "no sheet held" of a file holding the service ([#2684](https://github.com/red1oon/bim-ootb/issues/2684)) ([f534c35](https://github.com/red1oon/bim-ootb/commit/f534c35ba4e59e912ca076b8e7f06be6ce3a295f))
* **walker:** owner's go for the drawn-mains reader, after band spec §11 ([#2694](https://github.com/red1oon/bim-ootb/issues/2694)) ([748b259](https://github.com/red1oon/bim-ootb/commit/748b259dfc46ef58da693995c3de2c52392c7458))
* **walker:** owner's rulings on band density, run height, corridor trunks ([#2690](https://github.com/red1oon/bim-ootb/issues/2690)) ([a0b3d66](https://github.com/red1oon/bim-ootb/commit/a0b3d665be2ccf717ced5fd3bba4dacf69d58705))
* **walker:** provisional covers every band row, not-judged included ([#2693](https://github.com/red1oon/bim-ootb/issues/2693)) ([5ebd30d](https://github.com/red1oon/bim-ootb/commit/5ebd30d2963b510b8246dea0f5e85058ecf78da8))
* **walker:** Viewer totals skip provisional devices, Find panel untouched ([#2696](https://github.com/red1oon/bim-ootb/issues/2696)) ([5d802fe](https://github.com/red1oon/bim-ootb/commit/5d802fea67c2e9d44fd8ed4d2bb83aeb35cde2b2))

## [1.85.0](https://github.com/red1oon/bim-ootb/compare/v1.84.2...v1.85.0) (2026-11-07)


### ✨ Features

* **materials:** a colourless proxy takes its material from what it is, not the teal flag (§PROXY_SUBSTANCE) ([#2667](https://github.com/red1oon/bim-ootb/issues/2667)) ([a127fd1](https://github.com/red1oon/bim-ootb/commit/a127fd193da0384808a8b13f16265b3ef2112953))
* **modeller:** complex buildings read room schedules from a named rule set ([#2672](https://github.com/red1oon/bim-ootb/issues/2672)) ([fd68e39](https://github.com/red1oon/bim-ootb/commit/fd68e3902e080b5e852ccb97686d4fae077d3da7))
* **modeller:** edit_cli, a call that takes a grid edit and returns the proof ([#2678](https://github.com/red1oon/bim-ootb/issues/2678)) ([0a53cc9](https://github.com/red1oon/bim-ootb/commit/0a53cc98ca4750c41b2bd209ff60ecc2f3c95b53))
* **modeller:** the edit report, red ink before and after a grid move (§EDIT-REPORT) ([#2674](https://github.com/red1oon/bim-ootb/issues/2674)) ([577d475](https://github.com/red1oon/bim-ootb/commit/577d475ebed9c3edda768b41107c3165a47c7caa))
* **modeller:** the walker types a space from the words of its name ([#2670](https://github.com/red1oon/bim-ootb/issues/2670)) ([54143b8](https://github.com/red1oon/bim-ootb/commit/54143b8107150698e56bdf54c7665f9bf1bff5af))
* one record of a file's stated rooms, both JS routes (§IMPORT_SPACES) ([#2676](https://github.com/red1oon/bim-ootb/issues/2676)) ([b6ac9f4](https://github.com/red1oon/bim-ootb/commit/b6ac9f4d880223f4c197c07ce6d2bdfd56d5bc58))
* **walk:** declared storey ladder, duplicate shells, open a Viewer-saved DB, page-order walk harness ([#2677](https://github.com/red1oon/bim-ootb/issues/2677)) ([0295309](https://github.com/red1oon/bim-ootb/commit/0295309a91ec968fef2b71f1edb009d32d5d8628))
* **walk:** host search by footprint and height, every band device accounted for (W-BAND-NO-HOST) ([#2681](https://github.com/red1oon/bim-ootb/issues/2681)) ([6b4d61f](https://github.com/red1oon/bim-ootb/commit/6b4d61f3a00e17b867aeaf1c569a566dd0b8d294))


### 🐛 Fixes

* **modeller:** flag a wall driven into a wall it abuts (§ABUTS-DEEPEN) ([#2673](https://github.com/red1oon/bim-ootb/issues/2673)) ([8dcd3ec](https://github.com/red1oon/bim-ootb/commit/8dcd3ecf4c4527c38ad8abd60e3f4fdb096486ff))


### 📝 Documentation

* **viewer:** neutral wording in two code comments and a witness header ([#2669](https://github.com/red1oon/bim-ootb/issues/2669)) ([cddb618](https://github.com/red1oon/bim-ootb/commit/cddb6188bbe5a417668aa3d85155a3ce7c308f51))
* **walker:** spec, a band device with no host is not placed (W-BAND-NO-HOST) ([#2675](https://github.com/red1oon/bim-ootb/issues/2675)) ([5f6fd4a](https://github.com/red1oon/bim-ootb/commit/5f6fd4af9c9fef7e1cf531e8311b3ab3e5d46977))
* **walker:** spec, a reader for drawn service centrelines ([#2680](https://github.com/red1oon/bim-ootb/issues/2680)) ([66ed647](https://github.com/red1oon/bim-ootb/commit/66ed6473e9931671bfdcb1ce5e464b97f6b4bae6))

## [1.84.2](https://github.com/red1oon/bim-ootb/compare/v1.84.1...v1.84.2) (2026-11-06)


### 🐛 Fixes

* **load-path:** arm-time pick no longer freezes on heavy BatchedMesh roofs (§LP_PICK_HEAVY_MESH) ([#2662](https://github.com/red1oon/bim-ootb/issues/2662)) ([969a489](https://github.com/red1oon/bim-ootb/commit/969a48922025f7a7ded834e6608626c4dd608633))

## [1.84.1](https://github.com/red1oon/bim-ootb/compare/v1.84.0...v1.84.1) (2026-11-05)


### 🐛 Fixes

* **erp:** a detail tab whose dictionary read failed shows no rows, never every parent's (§MD-UPSTREAM) ([#2641](https://github.com/red1oon/bim-ootb/issues/2641)) ([4775f15](https://github.com/red1oon/bim-ootb/commit/4775f156bfe5ad421be4f034faa2985e5672f074))

## [1.84.0](https://github.com/red1oon/bim-ootb/compare/v1.83.0...v1.84.0) (2026-10-31)


### ✨ Features

* **erp:** Test Harness button (Terms) — recorded terms-v1 witness run, open terms first, never green; W-TEAM-TERMS 12/0, mutants 4/4; sw v937 ([#2450](https://github.com/red1oon/bim-ootb/issues/2450)) ([4cefa8c](https://github.com/red1oon/bim-ootb/commit/4cefa8cfc8ed19264db4b7470a7d469db42764a0))


### ⚡ Performance

* **erp:** head-office hot spots HS1-HS3 (login ctx once, roster once per pass, index overlay) ([#2449](https://github.com/red1oon/bim-ootb/issues/2449)) ([d342e70](https://github.com/red1oon/bim-ootb/commit/d342e708a6baba17256f049ca4efedfab76669ed))

## [1.83.0](https://github.com/red1oon/bim-ootb/compare/v1.82.0...v1.83.0) (2026-10-22)


### ✨ Features

* **erp:** AS-6 Doc_InOut batch-lot reversal (findReversalCostDetailAmt, Doc_InOut.java:330-380) + MInOut manual MA quantity (W-ASI-BATCHREV) ([#2283](https://github.com/red1oon/bim-ootb/issues/2283)) ([078d544](https://github.com/red1oon/bim-ootb/commit/078d5441454e97206c504f09ef97a9c2c01c189c))
* **erp:** AS-7 MMovement.prepareIt mandatory ASI (IDEMPIERE-1770, MMovement.java:317-352) through the one asiMandatoryFor rule (W-ASI-MOVEMANDATORY) ([#2282](https://github.com/red1oon/bim-ootb/issues/2282)) ([cfc1591](https://github.com/red1oon/bim-ootb/commit/cfc15918ab07eca937514ea2089a95924f00e4da))
* **erp:** AS-8 ONE MStorageOnHand.getWarehouse / getWarehouseNegative, reading through the Trx (W-ASI-STORAGE, ERP_PRODUCT_ATTRIBUTE_ASI.md AS-8) ([#2278](https://github.com/red1oon/bim-ootb/issues/2278)) ([aa88d4b](https://github.com/red1oon/bim-ootb/commit/aa88d4b2c4e0d316500dcf36fe83f90594f69d1e))
* **erp:** Attribute Set Instance creation - one PAttribute editor + model (W-ASI-CREATE, ERP_PRODUCT_ATTRIBUTE_ASI.md AS-1) ([#2268](https://github.com/red1oon/bim-ootb/issues/2268)) ([34e98d7](https://github.com/red1oon/bim-ootb/commit/34e98d71a05778e33b6ecf7a2d97671e20d30097))
* **erp:** MInventory model + Doc_Inventory posting; confirm Difference/Scrapped Qty creates the inventory documents (W-INVENTORY, ERP_FRIENDLY_OPS_LENS.md §67) ([#2274](https://github.com/red1oon/bim-ootb/issues/2274)) ([6cac837](https://github.com/red1oon/bim-ootb/commit/6cac8376ee74d70e882a43a5826f56d6bbbb3d79))
* **erp:** one mandatory-ASI rule for order and shipment (W-ASI-MANDATORY, ERP_PRODUCT_ATTRIBUTE_ASI.md AS-2) ([#2269](https://github.com/red1oon/bim-ootb/issues/2269)) ([09acbbf](https://github.com/red1oon/bim-ootb/commit/09acbbfaa3fef67171cdb43a404441de1c6b270f))
* **erp:** port ReplenishReportProduction (AD_Process 53267) + one QtyToOrder calc shared with the POS lens (W-REPLENISH, ERP_FRIENDLY_OPS_LENS.md §64) ([#2266](https://github.com/red1oon/bim-ootb/issues/2266)) ([e24ef2f](https://github.com/red1oon/bim-ootb/commit/e24ef2f1ac50fb46e8b30ad411783415ca9df95a))
* **erp:** receipts fill negative stock first + auto-generate lot (W-ASI-RECEIPT, ERP_PRODUCT_ATTRIBUTE_ASI.md AS-4) ([#2272](https://github.com/red1oon/bim-ootb/issues/2272)) ([2b54d01](https://github.com/red1oon/bim-ootb/commit/2b54d018e61b0614c30f968c5244908c83267bb2))
* **erp:** shipment picks instances by getWarehouse - guarantee dates, priority, tie-break (W-ASI-POLICY, ERP_PRODUCT_ATTRIBUTE_ASI.md AS-3) ([#2270](https://github.com/red1oon/bim-ootb/issues/2270)) ([86bf8a4](https://github.com/red1oon/bim-ootb/commit/86bf8a4493ef00df2ca7ed39618f59bd8e25f858))

## [1.82.0](https://github.com/red1oon/bim-ootb/compare/v1.81.0...v1.82.0) (2026-10-17)


### ✨ Features

* **4d:** §CLASS_UNMATCHED_INHERITED — schema-exhaustive tier-2 classification fallback ([#1191](https://github.com/red1oon/bim-ootb/issues/1191)) ([76dce90](https://github.com/red1oon/bim-ootb/commit/76dce90c21bf01094b02655a581976fd70f1b4e6))
* **maxq:** §MAXQ_OFFLINE_RUNNER — headless GPU movie baker (frees the user's browser) ([#1015](https://github.com/red1oon/bim-ootb/issues/1015)) ([04de29a](https://github.com/red1oon/bim-ootb/commit/04de29aa7977b8aa6633cd7c4c0a21b1f3238275))
* **viewer:** BCF 2.1 export module — one topic per saved Issue (resync of [#676](https://github.com/red1oon/bim-ootb/issues/676), BCF half) ([#2079](https://github.com/red1oon/bim-ootb/issues/2079)) ([647f914](https://github.com/red1oon/bim-ootb/commit/647f914c0b15c0ef380e425a61a94b2413ca68e1))
* **viewer:** OFFLINE_BUTTON_SURFACE — Settings panel row + SW ready fix (v641) ([#255](https://github.com/red1oon/bim-ootb/issues/255)) ([5a81396](https://github.com/red1oon/bim-ootb/commit/5a8139659cb043e0381ba240d6965b3f9834bacc))
* **viewer:** register Alt+G GI Preview in the pill registry (findability) ([#966](https://github.com/red1oon/bim-ootb/issues/966)) ([e7c3e69](https://github.com/red1oon/bim-ootb/commit/e7c3e694da3ef6d5ccf72b046c15829d549bddec))


### 🐛 Fixes

* **4d:** §ARCH_AREA_WEIGHT — architecture installs by real size, not one flat rate per element ([#1317](https://github.com/red1oon/bim-ootb/issues/1317)) ([41b8b55](https://github.com/red1oon/bim-ootb/commit/41b8b55cf6c3956591a1bd9fa27b22de8fef2be2))


### 📝 Documentation

* **internal:** consolidate CodeScrapBook — §11-§17, stranded since PR [#1719](https://github.com/red1oon/bim-ootb/issues/1719)'s premature merge ([#1741](https://github.com/red1oon/bim-ootb/issues/1741)) ([c74b8be](https://github.com/red1oon/bim-ootb/commit/c74b8be84b33d6e2d1488941ed73a85d2ffb9a2a))


### ♻️ Refactors

* **time_machine:** split 10,558-line file into 8 parts (move-only) — stacked on [#1910](https://github.com/red1oon/bim-ootb/issues/1910) ([#1914](https://github.com/red1oon/bim-ootb/issues/1914)) ([569817d](https://github.com/red1oon/bim-ootb/commit/569817ded297595855d8f893e266890eea4444c3))

## [1.81.0](https://github.com/red1oon/bim-ootb/compare/v1.80.0...v1.81.0) (2026-10-15)


### ✨ Features

* **oplogpic:** carry file (.oplogpic Save file / Open file with verified open) + Show QR for small links + gradient-map bar layout fix ([#2025](https://github.com/red1oon/bim-ootb/issues/2025)) ([4f19cb5](https://github.com/red1oon/bim-ootb/commit/4f19cb52dc6e115519409dc2c99bc098adbbd773))

## [1.80.0](https://github.com/red1oon/bim-ootb/compare/v1.79.0...v1.80.0) (2026-10-13)


### ✨ Features

* **oplogpic:** design kit: gradient tool + gradient map, live blur / sharpen layers, shapes, drop shadow / outline, editable text, image export (JPEG / WebP / sizes) ([#2002](https://github.com/red1oon/bim-ootb/issues/2002)) ([eb0857b](https://github.com/red1oon/bim-ootb/commit/eb0857bbbd9ead6c5bc7a25218be3b67f94da575))

## [1.79.0](https://github.com/red1oon/bim-ootb/compare/v1.78.0...v1.79.0) (2026-10-13)


### ✨ Features

* **erp:** Customer/Vendor RMA through the generic model path (§RMA-WINDOW-PORT) ([#1985](https://github.com/red1oon/bim-ootb/issues/1985)) ([ca3c117](https://github.com/red1oon/bim-ootb/commit/ca3c117671d5d8846018fe0d99350034265dbfda))
* **erp:** POS Order cycle depth — 6 twin gaps fixed + Info Product port (W-DEPTH-CYCLE 23/23, W-INFOPROD 12/12 + parity 187 cells) ([#1988](https://github.com/red1oon/bim-ootb/issues/1988)) ([814e43e](https://github.com/red1oon/bim-ootb/commit/814e43ed3f83ddbf26195b67861874d2941f1b81))
* **oplogpic:** Fill anchors 1/4 and 3/4 along (crop just enough to keep the whole subject) ([#1984](https://github.com/red1oon/bim-ootb/issues/1984)) ([048e2de](https://github.com/red1oon/bim-ootb/commit/048e2de25846441c306b4bd600df03fdde6433b5))
* **oplogpic:** Guide link before the red pill + generated guide.html ([#1986](https://github.com/red1oon/bim-ootb/issues/1986)) ([f296912](https://github.com/red1oon/bim-ootb/commit/f296912a87bce6daa1a66603c7fc7b7902d01e8a))

## [1.78.0](https://github.com/red1oon/bim-ootb/compare/v1.77.0...v1.78.0) (2026-10-12)


### ✨ Features

* **oplogpic:** checkpoints (fast reopen), undo after reopen, go back to here ([#1976](https://github.com/red1oon/bim-ootb/issues/1976)) ([18d5c5b](https://github.com/red1oon/bim-ootb/commit/18d5c5b5e0db6559c0fdc23ebd486cc37e84f156))
* **oplogpic:** masks, adjustment layers + masks, hue/saturation, feather, magic wand, text, photo Fill, move/scale, red pill ([#1982](https://github.com/red1oon/bim-ootb/issues/1982)) ([542f357](https://github.com/red1oon/bim-ootb/commit/542f3578653ed34c91f89ea2e6bc42cbaa3d27e2))

## [1.77.0](https://github.com/red1oon/bim-ootb/compare/v1.76.0...v1.77.0) (2026-10-11)


### ✨ Features

* **oplogpic:** add OplogPic, a serverless op-log painting app (static folder, installable PWA) ([#1973](https://github.com/red1oon/bim-ootb/issues/1973)) ([2958495](https://github.com/red1oon/bim-ootb/commit/29584957bcf27d05a235b695174dbf026d9ad859))
* **oplogpic:** layers (delete/hide/reorder/rename), selection, photo import, history panel, share-as-link ([#1975](https://github.com/red1oon/bim-ootb/issues/1975)) ([62561b3](https://github.com/red1oon/bim-ootb/commit/62561b3b4bbb52582a04579731fe6aba27b367b1))

## [1.76.0](https://github.com/red1oon/bim-ootb/compare/v1.75.0...v1.76.0) (2026-10-08)


### ✨ Features

* **civil:** Inspect EW + RW panels, inferred Cut & Fill overlay (orange cut / blue fill) ([#1952](https://github.com/red1oon/bim-ootb/issues/1952)) ([62ea691](https://github.com/red1oon/bim-ootb/commit/62ea69116f49329201425715ce58d925654c2279))


### 🐛 Fixes

* **civil:** re-land Cut & Fill scan fixes + EW/RW icons (squash of [#1952](https://github.com/red1oon/bim-ootb/issues/1952) dropped them) ([#1953](https://github.com/red1oon/bim-ootb/issues/1953)) ([19a030c](https://github.com/red1oon/bim-ootb/commit/19a030cf8f943719c21d344a1d8afaecfbb8905c))

## [1.75.0](https://github.com/red1oon/bim-ootb/compare/v1.74.0...v1.75.0) (2026-10-08)


### ✨ Features

* **civil:** §ROUNDABOUT_ZONE - roundabout + approach speed zones (NCHRP 672 entry speed, ATJ 8/86 Table 4.1 SSD) + near-white-to-red speed ramp ([#1942](https://github.com/red1oon/bim-ootb/issues/1942)) ([7602203](https://github.com/red1oon/bim-ootb/commit/7602203914a70d0aa06843301bb116c82a2a6bcd))
* **civil:** §SIGN_CHECK — Road standards (sign codes vs ATJ 2A/85) ([#1937](https://github.com/red1oon/bim-ootb/issues/1937)) ([43ce6d1](https://github.com/red1oon/bim-ootb/commit/43ce6d10724f540024ef017010c2612354221e9a))
* **civil:** §SIGN_VS_SPEED advance placement (ATJ 2B cl.2.2.8) + §LABEL_CLEAN short tags + HUD card/panel layout ([#1946](https://github.com/red1oon/bim-ootb/issues/1946)) ([009f376](https://github.com/red1oon/bim-ootb/commit/009f376f94e08e547ba166afdd9370a6bf65b1cb))
* **civil:** §SIGNAL_JUNCTION_ZONE - one controlled-node engine (roundabout + signal junction), flat two-sided discs on sign faces, borrowed-board discs + MISSING SPEED SIGN rows (sw v1618, speed_zones.js?v=5) ([#1943](https://github.com/red1oon/bim-ootb/issues/1943)) ([2a5e697](https://github.com/red1oon/bim-ootb/commit/2a5e6976766adcbd45c67d8a7c8a309474b577c2))
* **civil:** §SPEED_ZONES — speed limits derived from ATJ 8/86, coloured zones, sign list, derived/class/manual lever ([#1939](https://github.com/red1oon/bim-ootb/issues/1939)) ([13312a8](https://github.com/red1oon/bim-ootb/commit/13312a86ae11721a0a685b609c9fc927820e2215))
* **civil:** chainage read from the model's own markers — station ribbon, ticks, tags, hover chip, bottom strip (§CHAINAGE_GRID) ([#1948](https://github.com/red1oon/bim-ootb/issues/1948)) ([334d11b](https://github.com/red1oon/bim-ootb/commit/334d11b64f6d7f1e7200997490286c851c11bd35))
* **civil:** every chainage readout shows the model's chainage (§CHAINAGE_EVERYWHERE) ([#1949](https://github.com/red1oon/bim-ootb/issues/1949)) ([990efe7](https://github.com/red1oon/bim-ootb/commit/990efe7358fcc11f91ae9aa2128f345074cbe586))
* **civil:** speed number painted on each speed-limit sign while Speed zones is on ([#1940](https://github.com/red1oon/bim-ootb/issues/1940)) ([58f991d](https://github.com/red1oon/bim-ootb/commit/58f991dba73b4e0ea24075398279e1729121426e))
* **civil:** The Road Report — R on a road model, dashboard + .txt + PDF (§ROAD_REPORT) ([#1950](https://github.com/red1oon/bim-ootb/issues/1950)) ([8d1f42d](https://github.com/red1oon/bim-ootb/commit/8d1f42d3980bb47e411c31096c6eea633406179f))


### 🐛 Fixes

* **civil:** Road Report polish — grade shown to 2 decimals at its limit, sign chainages de-duplicated, mapping moved to std_values ([#1951](https://github.com/red1oon/bim-ootb/issues/1951)) ([b275026](https://github.com/red1oon/bim-ootb/commit/b27502602ccb6afc557108a861ff887cb0628287))
* **civil:** Road standards toggles from the Inspect menu and j; closing clears the speed-zone colours and discs ([#1947](https://github.com/red1oon/bim-ootb/issues/1947)) ([0ef1b8e](https://github.com/red1oon/bim-ootb/commit/0ef1b8ebd7d5e9c9e8f0070a5a5d61ec6c930aae))
* **civil:** speed disc sits on the board itself; Speed list shows only the disc-bearing signs ([#1945](https://github.com/red1oon/bim-ootb/issues/1945)) ([5941ada](https://github.com/red1oon/bim-ootb/commit/5941ada41235f0e6cbf6946acce1fd4e446159bb))
* **civil:** speed discs painted on the board's real face; long section sampled after loading (80 km/h zone was lost) ([#1944](https://github.com/red1oon/bim-ootb/issues/1944)) ([8f07c40](https://github.com/red1oon/bim-ootb/commit/8f07c408b7bee5d10dd2df3f45026a392a26452a))
* **civil:** speed-zone road shows the legend's colour (was grey-brown far, brick near) ([#1941](https://github.com/red1oon/bim-ootb/issues/1941)) ([da6a384](https://github.com/red1oon/bim-ootb/commit/da6a384df3be3e66722b5f6cb16d8737488df0ea))
* **erp-push:** an open viewer tab can no longer write old Project Orders back after a reset / another push ([#1938](https://github.com/red1oon/bim-ootb/issues/1938)) ([4eb59b2](https://github.com/red1oon/bim-ootb/commit/4eb59b22319a5c15139fa4bb3cfc240b1b8ebd3d))
* **zoom-across:** narrowed line zoom shows the Cost variance box again ([#1935](https://github.com/red1oon/bim-ootb/issues/1935)) ([d603845](https://github.com/red1oon/bim-ootb/commit/d603845e2fd282210250e5bd46690d4db47642e6))

## [1.74.0](https://github.com/red1oon/bim-ootb/compare/v1.73.0...v1.74.0) (2026-10-07)


### ✨ Features

* **civil:** Cross section output - real mid-plane cut PNG + Section sheet (§CROSS_OUTPUT, sw v1602) ([#1926](https://github.com/red1oon/bim-ootb/issues/1926)) ([fece022](https://github.com/red1oon/bim-ootb/commit/fece022487b37afd363f3719703cc3c8f3e67345))
* **civil:** live draggable cross-section popup while scrubbing (sw v1604) ([#1928](https://github.com/red1oon/bim-ootb/issues/1928)) ([d6e4061](https://github.com/red1oon/bim-ootb/commit/d6e4061dc9a4f909d190933b63a166c0fb130034))
* **civil:** profile lens (Long) + Profile PDF/PNG; sections witness 41/41 (sw v1601) ([#1922](https://github.com/red1oon/bim-ootb/issues/1922)) ([510fb9e](https://github.com/red1oon/bim-ootb/commit/510fb9e0997785904c9e608f034d9e0b427ff2fc))
* **civil:** Signage priced RM 800/Nos (Selangor 2023 tender, cited) (sw v1600) ([#1921](https://github.com/red1oon/bim-ootb/issues/1921)) ([c5952b7](https://github.com/red1oon/bim-ootb/commit/c5952b7a6b33f9ae78bd24882d609462de154f60))


### 🐛 Fixes

* **bim→erp:** proxy folds one line per discipline; civil priced by CIVIL_RATES owner ([#1915](https://github.com/red1oon/bim-ootb/issues/1915)) ([609021e](https://github.com/red1oon/bim-ootb/commit/609021e0fd9197e6c9b156acafa8e22012f6f77b))
* **civil:** live cross popup — short header + wrapping short-name legend, no overlapping text (viewer sw v1606) ([#1929](https://github.com/red1oon/bim-ootb/issues/1929)) ([d1ba203](https://github.com/red1oon/bim-ootb/commit/d1ba203dab10275e31c879f177a9e03afbe5e24f))
* **civil:** no fake-city skyline ring around a road (§SKY_GHOST_SKYLINE) + frame detector + witness ([#1918](https://github.com/red1oon/bim-ootb/issues/1918)) ([9f19b6e](https://github.com/red1oon/bim-ootb/commit/9f19b6e36c32cbd73b29e128f03e23508ebee7bf))
* **civil:** road film paces by distinct completion instants — no frozen day counter (§CW_PACE_DISTINCT) (sw v1599) ([#1920](https://github.com/red1oon/bim-ootb/issues/1920)) ([de1dec7](https://github.com/red1oon/bim-ootb/commit/de1dec75c338706190ace3e5a16e76986a06ac02))
* **civil:** staged slots revisited at their reveal time — civil-only (§CW_SOLIDIFY_EVENT) (sw v1598) ([#1919](https://github.com/red1oon/bim-ootb/issues/1919)) ([bdd95f3](https://github.com/red1oon/bim-ootb/commit/bdd95f3bc9ad91fcdf38f52718e707cc4b82c1f8))
* **erp:** detail tab fails closed when its GridTab model can't be built; log §GT-OPEN-FAIL (erp sw v821) ([#1924](https://github.com/red1oon/bim-ootb/issues/1924)) ([eeb8e6b](https://github.com/red1oon/bim-ootb/commit/eeb8e6be02275c0752bbe50125fe39077907679f))
* **erp:** seed reset also removes the BIM push store (erp sw v822) ([#1925](https://github.com/red1oon/bim-ootb/issues/1925)) ([eb41f8a](https://github.com/red1oon/bim-ootb/commit/eb41f8a65187921d0def722699705158cbf2e595))
* **find:** the cost · › ERP · open ↗ row can no longer be pushed out of the Find panel (saved tall tree re-fits) ([#1932](https://github.com/red1oon/bim-ootb/issues/1932)) ([45962b2](https://github.com/red1oon/bim-ootb/commit/45962b2dc3ca3f2fe5df7ebedff0a1c3f585caa3))
* **whatif+erp:** no fall-through to another project (Hospital) when the building has none (viewer v1607, erp v824) ([#1930](https://github.com/red1oon/bim-ootb/issues/1930)) ([fa829aa](https://github.com/red1oon/bim-ootb/commit/fa829aac37d7875765f2142eb8627897f017e5a0))
* **zoom-across:** red pill on a project line returns to the SAME pushed item, not every element of its class ([#1933](https://github.com/red1oon/bim-ootb/issues/1933)) ([8a30a23](https://github.com/red1oon/bim-ootb/commit/8a30a234e8c15f231dddcf1b3ab34333c55f30d4))
* **zoom-across:** red pill opens the order's SOURCE model db + highlights the pushed GUIDs (link-back stored at push; node witness) ([#1916](https://github.com/red1oon/bim-ootb/issues/1916)) ([21979ca](https://github.com/red1oon/bim-ootb/commit/21979cae6a94335cd977f7b4cb0eb5b05907b833))
* **zoom-across:** red pill zooms to the ticked project lines (erp v823, viewer v1603) ([#1927](https://github.com/red1oon/bim-ootb/issues/1927)) ([9f23c4b](https://github.com/red1oon/bim-ootb/commit/9f23c4bb139458d448e425c29239cdbd94b830d5))
* **zoom-across:** reuse the open viewer tab; zoom landing skips the saved view's Time Machine (viewer v1608, erp v825) ([#1931](https://github.com/red1oon/bim-ootb/issues/1931)) ([b0fd8c6](https://github.com/red1oon/bim-ootb/commit/b0fd8c61c39193f8f9034df77bbacba422b82b48))


### ♻️ Refactors

* **navigate_find:** split into 7 parts via committed generator (move-only) + split tooling ([#1907](https://github.com/red1oon/bim-ootb/issues/1907)) ([7464ec8](https://github.com/red1oon/bim-ootb/commit/7464ec8c66b11a27fa5dd71a53d588201a6a314e))

## [1.73.0](https://github.com/red1oon/bim-ootb/compare/v1.72.0...v1.73.0) (2026-10-06)


### ✨ Features

* **4d:** road + bridge in one civil programme; partner phases; one schedule-population owner (sw v1581) ([#1890](https://github.com/red1oon/bim-ootb/issues/1890)) ([0696593](https://github.com/red1oon/bim-ootb/commit/06965933c3cf9d3b2a0ecd6fa34e08f871e5f748))
* **4d:** road build-up by chainage — lamps never before their pavement (sw v1571) ([#1880](https://github.com/red1oon/bim-ootb/issues/1880)) ([80f00d0](https://github.com/red1oon/bim-ootb/commit/80f00d017714b3ded9783e660068c0b75a4a773e))
* **altc:** earthworks volume line on the planned card — V from the closed EARTHWORK solid, NO number when the surface is open (sw v1590) ([#1899](https://github.com/red1oon/bim-ootb/issues/1899)) ([ceaefd5](https://github.com/red1oon/bim-ootb/commit/ceaefd5a64d355ea7d43eba81d3e5e17a6770e8f))
* **altc:** earthworks volume option (a) — open surface shows ≈ V ±B (bbox-centre origin, B over 14 fixed shifts); B&gt;=V or wrong-way edge = not measurable (sw v1592) ([#1900](https://github.com/red1oon/bim-ootb/issues/1900)) ([1862c3a](https://github.com/red1oon/bim-ootb/commit/1862c3af7d270bc9ac346aeb1461c5d18603baeb))
* **altc:** ground-works card, red-banner Outstanding card, earthworks row replaces the stale 'no earthwork surface' (sw v1586) ([#1892](https://github.com/red1oon/bim-ootb/issues/1892)) ([b599428](https://github.com/red1oon/bim-ootb/commit/b599428d8d6d460cd1c8871b1477143c8ce12316))
* **civil:** §EW_VOLUME_SURFACE — earthworks volume on ground card, model check report, 4D/5D page; one owner earthworks_volume.js (sw v1593) ([#1902](https://github.com/red1oon/bim-ootb/issues/1902)) ([eb6b5a8](https://github.com/red1oon/bim-ootb/commit/eb6b5a8b31ab0ba1486539f32d139c5fad76759d))
* **civil:** §LONG_SECTION road profile panel + §CROSS_SECTION slab square to route (civil-gated; sw v1593) ([#1901](https://github.com/red1oon/bim-ootb/issues/1901)) ([ca26e8b](https://github.com/red1oon/bim-ootb/commit/ca26e8bf81f6d57bc0260f5172814d4141aa670a))
* **civil:** §SECTION_CIVIL_MODES — Long/Cross inside the Cut section tool, chainage scrubber, floating button deleted (sw v1595) ([#1904](https://github.com/red1oon/bim-ootb/issues/1904)) ([fb183dd](https://github.com/red1oon/bim-ootb/commit/fb183ddf3faee0e20d5f1a6cbc42a7c89cd7a869))
* **import:** the BIM partner's added files import as civil disciplines — GEOTECH, GABION, CHAINAGE, ROW (sw v1577) ([#1886](https://github.com/red1oon/bim-ootb/issues/1886)) ([dfb4748](https://github.com/red1oon/bim-ootb/commit/dfb47486fc4a6b1aa391de068b5d1450d7513cb0))
* **viewer:** civil earthworks see-through, right-of-way as outline, ground at the true earthworks bottom (sw v1579) ([#1887](https://github.com/red1oon/bim-ootb/issues/1887)) ([6e39a98](https://github.com/red1oon/bim-ootb/commit/6e39a98c43a44bd4f2d029b836d0535957e8b0d3))
* **viewer:** road checks in the road film as worked formulas, each tagged VALID or SPECULATIVE (sw v1573) ([#1882](https://github.com/red1oon/bim-ootb/issues/1882)) ([44fa0c7](https://github.com/red1oon/bim-ootb/commit/44fa0c76896a7b8e0eee8bba86841987bcf48673))
* **viewer:** road film data cards on quiet stretches of the drive (sw v1570) ([#1879](https://github.com/red1oon/bim-ootb/issues/1879)) ([cfd2b4e](https://github.com/red1oon/bim-ootb/commit/cfd2b4e5b1d93bcf4dc93de5715bffeebf880a8a))
* **viewer:** road film v2 — one drive, build-up by half-way, parade in the drive, junction close-up (sw v1569) ([#1878](https://github.com/red1oon/bim-ootb/issues/1878)) ([e8ef457](https://github.com/red1oon/bim-ootb/commit/e8ef4574886e3154b3ba4f77ed0132b511e7cb35))
* **viewer:** road film v3 — build by pieces completed, no load-path freeze, 8 s approach, grass ground; road compliance mock-up replaces the MEP tab (sw v1574) ([#1883](https://github.com/red1oon/bim-ootb/issues/1883)) ([7a1f9c5](https://github.com/red1oon/bim-ootb/commit/7a1f9c515f2f97a85e12eb856ee14435ea5369f7))


### 🐛 Fixes

* **4d:** film day counter read 20,791 days — reused raw schedule kept 1970 timestamps for pieces outside any task (sw v1576) ([#1885](https://github.com/red1oon/bim-ootb/issues/1885)) ([cdc1951](https://github.com/red1oon/bim-ootb/commit/cdc195158f866b5d5ebf0b3f7fc3ca539af207b6))
* **cpe:** Alt+C checkboxes mark the path edited and are all saved (cinema_path +8 cols) ([#1898](https://github.com/red1oon/bim-ootb/issues/1898)) ([ff901cf](https://github.com/red1oon/bim-ootb/commit/ff901cf4aba1f3e62121f9ebb0e20956136b7dc3))
* **viewer:** a merge into an already-drawn building draws the new rows and refreshes Find (sw v1578) ([#1888](https://github.com/red1oon/bim-ootb/issues/1888)) ([ef2d66d](https://github.com/red1oon/bim-ootb/commit/ef2d66dabda3030f90c27216ce52c36812aa18fc))
* **viewer:** bbox view boxes every element of a civil building in a merged scene (sw v1580) ([#1889](https://github.com/red1oon/bim-ootb/issues/1889)) ([44d4a22](https://github.com/red1oon/bim-ootb/commit/44d4a22f4b2e8379b8cdf60744faa3ccd8b1baf1))
* **viewer:** box view is the same whatever the drop order — group by civil discipline, not building name (sw v1589) ([#1895](https://github.com/red1oon/bim-ootb/issues/1895)) ([bdd70f1](https://github.com/red1oon/bim-ootb/commit/bdd70f1321f836f4d6d6ee279116bdd8126ed24d))
* **viewer:** drawn-box owner reads the real placement of a DLOD-culled instance, not its zeroed matrix (sw v1587) ([#1893](https://github.com/red1oon/bim-ootb/issues/1893)) ([e768a63](https://github.com/red1oon/bim-ootb/commit/e768a632e859cad2cc5127edbfb06e402f3a7a2e))
* **viewer:** Open→Merge carries element properties (element_psets) — only for elements new to the scene (sw v1585) ([#1891](https://github.com/red1oon/bim-ootb/issues/1891)) ([5f18779](https://github.com/red1oon/bim-ootb/commit/5f18779c44c6c061bb8c58dde38f91b0cbb204d0))
* **viewer:** road film mirror ghost (no interior room probe on roads) + status box Chainage row instead of the model name (sw v1575) ([#1884](https://github.com/red1oon/bim-ootb/issues/1884)) ([3669849](https://github.com/red1oon/bim-ootb/commit/3669849dfd7f28494a99c1eae0ae83c1c84af9a0))
* **viewer:** road films stop showing building labels — no building rule cards, Site Envelope, road trade clash names (sw v1572) ([#1881](https://github.com/red1oon/bim-ootb/issues/1881)) ([88106e7](https://github.com/red1oon/bim-ootb/commit/88106e797c7fc9682e8071528e857d1f95f9be2f))
* **viewer:** road lamp glow hidden in daylight, soft round dot instead of square (sw v1567) ([#1875](https://github.com/red1oon/bim-ootb/issues/1875)) ([1135bb9](https://github.com/red1oon/bim-ootb/commit/1135bb9ce55b2b783cb782a76847686e96870de9))
* **viewer:** road reveal hides the pavement too — reveal shell = ARC+STR+ROAD on civil models (sw v1568) ([#1877](https://github.com/red1oon/bim-ootb/issues/1877)) ([5f7bdc2](https://github.com/red1oon/bim-ootb/commit/5f7bdc237857eb2a58886ec43a740be40dea504f))

## [1.72.0](https://github.com/red1oon/bim-ootb/compare/v1.71.0...v1.72.0) (2026-10-05)


### ✨ Features

* **4d/5d:** civil resource types (one crew per discipline, parallel finishing) + 5D civil line items priced from the JKR SoR pack (sw v1476) ([#1853](https://github.com/red1oon/bim-ootb/issues/1853)) ([dab5275](https://github.com/red1oon/bim-ootb/commit/dab52752b6b535ab18b2eaf800a06903d430c94f))
* **4d:** Time Machine discipline breakdown for civil models — §CIVIL_PHASE + civil template (sw v1474) ([#1851](https://github.com/red1oon/bim-ootb/issues/1851)) ([15f2909](https://github.com/red1oon/bim-ootb/commit/15f2909add9c988a7c082cb4772e5b9dfb2cc081))
* **civil:** clash pairs for civil models — family-scoped ignore set, 0-tolerance honoured (sw v1480) ([#1859](https://github.com/red1oon/bim-ootb/issues/1859)) ([c7c0f11](https://github.com/red1oon/bim-ootb/commit/c7c0f1172142192a981207fa972f6134a8ca1f55))
* **civil:** night lamps at real lamp heads, Fly works on label-less imports, civil labels as config (sw v1482) ([#1862](https://github.com/red1oon/bim-ootb/issues/1862)) ([e5ace78](https://github.com/red1oon/bim-ootb/commit/e5ace781396958cbdd467b59ce4f6fceee7deb07))
* **civil:** property labels for civil imports + Fly Tour flies the road, traffic signals as scrubber stops (sw v1479) ([#1858](https://github.com/red1oon/bim-ootb/issues/1858)) ([3076755](https://github.com/red1oon/bim-ootb/commit/3076755fa2f031b0b47f0c609a7dd61f018adbba))
* **clash:** hide box-only rows when a pair has ≥1000 box hits (sw v1481) ([#1861](https://github.com/red1oon/bim-ootb/issues/1861)) ([2d26a3e](https://github.com/red1oon/bim-ootb/commit/2d26a3e5be4654e3ddd431fd049bfd2249b24ed7))
* **measure:** double-click sizes the ELEMENT — highlight, area, and L×W×H along its own axes (sw v1485) ([#1865](https://github.com/red1oon/bim-ootb/issues/1865)) ([4e3fa0a](https://github.com/red1oon/bim-ootb/commit/4e3fa0a3c2127b361a05425de9eaaff8f28b33f3))
* **viewer:** Alt+C highway mode — civil film drives the road at dusk with lamps on (sw v1492) ([#1872](https://github.com/red1oon/bim-ootb/issues/1872)) ([6693f3c](https://github.com/red1oon/bim-ootb/commit/6693f3cf0b56ea67ed5fb6bb220cff0a85f71ebe))
* **viewer:** road lamps read at night — every head glows, lit heads throw to the carriageway (sw v1489) ([#1869](https://github.com/red1oon/bim-ootb/issues/1869)) ([fb01c6a](https://github.com/red1oon/bim-ootb/commit/fb01c6adf88ad0b9da532020c345ee6326b8e46a))


### 🐛 Fixes

* **4d:** civil crews reach every reader — Gantt read model, 5D ops grouping, load-path film, edit delta; regenerate stale civil programmes (sw v1477) ([#1854](https://github.com/red1oon/bim-ootb/issues/1854)) ([bfab470](https://github.com/red1oon/bim-ootb/commit/bfab47061793d52f788f507094ac0223f847a745))
* **altc:** few deletable sticks on main — cherry-pick §CPE_SEED_FEW + §CPE_STICK_CLEAR from fix/fast-bake (sw v1493) ([#1873](https://github.com/red1oon/bim-ootb/issues/1873)) ([9c72741](https://github.com/red1oon/bim-ootb/commit/9c7274182018aa0506050b70709176bb24eafba9))
* **alts:** §STILL_OVERLAY_NOGI Save PNG / Close overlay when the bounce can't run (phones, no WebGPU) (sw v1478) ([#1856](https://github.com/red1oon/bim-ootb/issues/1856)) ([889b705](https://github.com/red1oon/bim-ootb/commit/889b705ff2ba1c05f08104f6e5f97fe652b7145e))
* **civil:** lamp heads are centroid-relative (DB center = vertex centroid, not box middle); witness judges against the renderer ([#1863](https://github.com/red1oon/bim-ootb/issues/1863)) ([f8c8e62](https://github.com/red1oon/bim-ootb/commit/f8c8e6219331d4062064c5b776c17c378cb3e6bf))
* **import:** cache-bust import.js (v4-&gt;5) + hub import_own.js (v1-&gt;2) so browsers pick up the [#1844](https://github.com/red1oon/bim-ootb/issues/1844) importer (sw v1470) ([#1847](https://github.com/red1oon/bim-ootb/issues/1847)) ([9492d7e](https://github.com/red1oon/bim-ootb/commit/9492d7eeacb26529030225e208c92f0142d134ef))
* **import:** civil/large models — real-size units, civil disciplines, robust framing (sw v1469) ([#1844](https://github.com/red1oon/bim-ootb/issues/1844)) ([011dd74](https://github.com/red1oon/bim-ootb/commit/011dd746f79014e6bd02639a9274230be1f59129))
* **import:** progress shows on the viewer status line when importing from the viewer (sw v1484) ([#1864](https://github.com/red1oon/bim-ootb/issues/1864)) ([3d8d37d](https://github.com/red1oon/bim-ootb/commit/3d8d37d57f11020a26ce8e274bcdbad2c20beae5))
* **viewer:** §SHADOW_FOLLOW — shadow box follows the camera on large sites so thin casters (lamp poles) shadow (sw v1472) ([#1850](https://github.com/red1oon/bim-ootb/issues/1850)) ([76068dd](https://github.com/red1oon/bim-ootb/commit/76068dd9f23a7ae8ae411e36cdb6c0ec4325a241))
* **viewer:** §SHADOW_FOLLOW_THROTTLE — refit immediately on shadow-on, then every 250 ms while moving; skip tiny moves (sw v1475) ([#1852](https://github.com/red1oon/bim-ootb/issues/1852)) ([b21d2ab](https://github.com/red1oon/bim-ootb/commit/b21d2abde47ba238933b7dd29f1085ac6d55dc5e))
* **viewer:** a merged scene is one model — reopen streams every building, Find lists all disciplines (sw v1486) ([#1866](https://github.com/red1oon/bim-ootb/issues/1866)) ([feee4a0](https://github.com/red1oon/bim-ootb/commit/feee4a05ce38a3414af8bc277bdb28bff7be3eb5))
* **viewer:** civil Fly flies the road forward, junction to junction — no zig-zag, no shuttling (sw v1491) ([#1871](https://github.com/red1oon/bim-ootb/issues/1871)) ([c86bb11](https://github.com/red1oon/bim-ootb/commit/c86bb114816cfd210c8712cba30507d6c651ce37))
* **viewer:** fog sized after the envelope + large-site fog keeps the model visible from its framing distance; Fly Tour says when there are no rooms (sw v1478) ([#1857](https://github.com/red1oon/bim-ootb/issues/1857)) ([f710a81](https://github.com/red1oon/bim-ootb/commit/f710a81a77ede967106facf76dea8ba345b54e03))
* **viewer:** Night/Shadow ground plane no longer buries a road merged with a bridge (sw v1488) ([#1868](https://github.com/red1oon/bim-ootb/issues/1868)) ([0388d06](https://github.com/red1oon/bim-ootb/commit/0388d0633918f16e3b04114a3a166456ceb9e40d))
* **viewer:** stray-robust ground for slab-less models (roads) + civil discipline colours (sw v1471) ([#1849](https://github.com/red1oon/bim-ootb/issues/1849)) ([f18c7a8](https://github.com/red1oon/bim-ootb/commit/f18c7a8a2b6962884246664815f74cc66df607ea))


### ⚡ Performance

* **viewer:** civil models stop storing/reading derivable normals — JELAPANG save 661 → 396 MB (sw v1490) ([#1870](https://github.com/red1oon/bim-ootb/issues/1870)) ([2a01315](https://github.com/red1oon/bim-ootb/commit/2a0131597fe28f4936d3f60d457b3d38212c27e8))
* **viewer:** roof-layer pass 16 s → 33 ms on km-long sites, identical result; merge verdict DRAINING mid-load (sw v1487) ([#1867](https://github.com/red1oon/bim-ootb/issues/1867)) ([f7de3b2](https://github.com/red1oon/bim-ootb/commit/f7de3b267b1b34650a53009eaf77e9325d8594ae))

## [1.71.0](https://github.com/red1oon/bim-ootb/compare/v1.70.1...v1.71.0) (2026-10-02)


### ✨ Features

* **history:** §THREADS step 1 — category/element threads on the Modeller dotline (read-only) ([#1807](https://github.com/red1oon/bim-ootb/issues/1807)) ([a363d71](https://github.com/red1oon/bim-ootb/commit/a363d711922b557eb2efb12bcb07495edda10e2e))
* **history:** §THREADS step 1b — read-only category scrubber: 'Viewing: &lt;Cat&gt;', ‹ › step the thread, jump-to-view ([#1812](https://github.com/red1oon/bim-ootb/issues/1812)) ([7f2f05a](https://github.com/red1oon/bim-ootb/commit/7f2f05a70774c9184a713d227bc9bca159f280dd))
* **modeller:** §GRID-SPAN-GATE — span colours on grid drag, Add one more (one gesture), column-derived grid on Move Grid ([#1803](https://github.com/red1oon/bim-ootb/issues/1803)) ([bda94cd](https://github.com/red1oon/bim-ootb/commit/bda94cd1a37de73b5b67276dc0ef940ee904d6bc))


### 🐛 Fixes

* **ask:** live split buildings get their cost table — separate &lt;db&gt;.qto.sql patch + loader ([#1816](https://github.com/red1oon/bim-ootb/issues/1816)) ([1513755](https://github.com/red1oon/bim-ootb/commit/1513755dbf2d2ad0200ae68f7027e92107902654))
* **modeller:** §THREADS history bar gets an opaque backing (the §S8 Δ pin text showed through it) ([#1815](https://github.com/red1oon/bim-ootb/issues/1815)) ([9aea666](https://github.com/red1oon/bim-ootb/commit/9aea666ee461f9adadd00d2e4f1d15ed6813802c))

## [1.70.1](https://github.com/red1oon/bim-ootb/compare/v1.70.0...v1.70.1) (2026-09-30)


### 🐛 Fixes

* **modeller:** one gesture = one undo — move/rotate/scale with hosted riders commit as ONE gesture (sw v67) ([#1794](https://github.com/red1oon/bim-ootb/issues/1794)) ([b0ffae5](https://github.com/red1oon/bim-ootb/commit/b0ffae52a3b17900bedb77e4be4724adf5bfba36))

## [1.70.0](https://github.com/red1oon/bim-ootb/compare/v1.69.0...v1.70.0) (2026-09-26)


### ✨ Features

* **§GLOW_LAYERS_OFF:** delete the two decorative glow layers from Alt+S completely; §FIXTURE_EMISSIVE count; §ITEM_C check; sw v1410 ([92b36bd](https://github.com/red1oon/bim-ootb/commit/92b36bdbd45ae889b7bd50b94d8dfac861e9f294))
* **§SKY_VIEW_FIELD + §LUX_CHECK:** one camera-free CIE-overcast sky-view field F per covered cell (41 dirs to 6.7 deg, glass T once per pane), trilinear irradiance-volume read in G (RG16UI) scaling hemi/ambient/IBL of zone fragments; ADF add removed (logged cross-check only); portals retired (&portals=1); §LUX_CHECK vs prEN 12464-1:2019 rows; §STILL_STAGE_MS (88c90251 effects.js); sw v1394 ([901d75a](https://github.com/red1oon/bim-ootb/commit/901d75a5e064280a6d6a2fa9f11aae1cebe36d7b))


### 🐛 Fixes

* **§LAMP_ZONE_PICK:** DECIDE by zone boxes vs the frustum (S5) — decideMs 0.9-2 ms per press on Hospital (first press 40 ms = the one-time BUILD box pass); sw v1402 ([996d204](https://github.com/red1oon/bim-ootb/commit/996d20492803486feb5b594d32c954861da838a3))
* **§LAMP_ZONE_PICK:** pick Alt+S lamps by the zones they light — A._lampZonePick(camPos, camZone, visZones, fixtures, cap) replaces the frustum test + zone-blind top-up when the camera is in a light zone; sw v1400 ([34ab1e3](https://github.com/red1oon/bim-ootb/commit/34ab1e3801319b568f2e73bb4f06aaab0a57453a))
* **§LAMP_ZONE_PICK:** ray-free DECIDE (ALTC_SHOWSTOPPERS S5) — BUILD: A._lampZoneTable (fixture -&gt; zone via atLamp, cached per building+zone grid+fixture count); DECIDE: _lampZonePick(camPos, camZone, visZones) with camZone = LightZones.at(camera) and visZones = 64x36 depth readback -&gt; world -&gt; LightZones.at (A._lampZoneView), no raycast, decideMs logged; sw v1401 ([973de0e](https://github.com/red1oon/bim-ootb/commit/973de0e5a40855576117e701950fe4cc2addcf5c))
* **§SKY_VIEW_FIELD V12/V13:** interreflected component per zone (flux balance, R 0.5) so ceilings/soffits under an opaque roof are not sourceless; fieldOn carries no film gate; sw v1396 ([ad1314f](https://github.com/red1oon/bim-ootb/commit/ad1314fbe474b163c3fb25042767f6b698db0258))
* **§SKY_VIEW_FIELD:** glass cell = majority surface (V3'), outside fragments filtered (V5'); witness: warm-up double read, class pairs, acrossSolid (V11), exterior no-regression pose; sw v1395 ([5bae708](https://github.com/red1oon/bim-ootb/commit/5bae708a97f7ddfb253703081db923e4be619aec))
* **§SKY_VIEW_FIELD:** IRC OFF by default (watchdog ruling: the GI bounce pass already carries interreflection; V12 double-counts and is a flat fill); &irc=1 / APP._stillIrc keeps it for A/B, logged; wash witness §GI_AWARE (composite/app readback: blackFinal, GI share, IRC share); sw v1397 ([59e0b22](https://github.com/red1oon/bim-ootb/commit/59e0b22d307716277ad739137e4176b1b03028bf))
* **§SOURCED_DAYLIGHT D7:** A_z = surfaceM2 + apertureM2 (BRE's A includes the openings); over10 split all-sky-lit vs receiving with glazing ratio; sw v1391 ([62b7ea9](https://github.com/red1oon/bim-ootb/commit/62b7ea92ff539919d1b097272707c6c103860974))
* **§STILL_SHADOW_CASCADE_MAPS_EXIST:** render every cascade map once when the lights are added — with no map, staged draws before the fit wrote nothing and every indoor §METER was VACUOUS (0a9950a3); gate witness FAILs on §METER VACUOUS; sw v1382 ([c56769b](https://github.com/red1oon/bim-ootb/commit/c56769bfa60cf25e7552317db1b803dd785859cc))

## [1.69.0](https://github.com/red1oon/bim-ootb/compare/v1.68.1...v1.69.0) (2026-09-24)


### ✨ Features

* **gi:** bounce light on Alt+S and in the film bake, checked frame-by-frame against a no-bounce control ([#1756](https://github.com/red1oon/bim-ootb/issues/1756)) ([c79120c](https://github.com/red1oon/bim-ootb/commit/c79120cb7f691e6e9e3ec3875417dc3689aef509))
* **viewer:** Alt+S bounce light live — three r186 core, desktop + WebGPU only (§GI_LIVE) ([#1757](https://github.com/red1oon/bim-ootb/issues/1757)) ([02216f9](https://github.com/red1oon/bim-ootb/commit/02216f9368c79ae5527bdeef2d4755f1f5abf9be))


### 🐛 Fixes

* **film:** no frame reuse while a Sanity set is live inside a load-path hold (§FRAME_REUSE_SANITY, sw v1303) ([#1767](https://github.com/red1oon/bim-ootb/issues/1767)) ([247cb9a](https://github.com/red1oon/bim-ootb/commit/247cb9ae6e22fedd33e4a142040639bb4fd713fb))
* **viewer:** Alt+S bounce orientation at low-contrast views never falls back to colour (§GI_ORIENT_RATIO) ([#1758](https://github.com/red1oon/bim-ootb/issues/1758)) ([25f6f97](https://github.com/red1oon/bim-ootb/commit/25f6f97dc6af1c2a1da333c3bc01e7b65e6958a9))
* **viewer:** Alt+S Close button ends the still — viewer no longer stuck (§STILL_EXIT_NAV, sw v1295) ([#1765](https://github.com/red1oon/bim-ootb/issues/1765)) ([2fe6360](https://github.com/red1oon/bim-ootb/commit/2fe6360acb486462fbf71dbae4f0f1c8bbf6c599))
* **viewer:** Alt+S owns the ghost view — no ghost-box shell during a still (§STILL_GHOST_OWNERSHIP) ([#1764](https://github.com/red1oon/bim-ootb/issues/1764)) ([f410933](https://github.com/red1oon/bim-ootb/commit/f41093319b4808d4e3ec63a2fa8f48e0e8721d86))
* **viewer:** Alt+S row-order probe for views the geometry test can't decide (§GI_ROW_PROBE) ([#1759](https://github.com/red1oon/bim-ootb/issues/1759)) ([bd9089b](https://github.com/red1oon/bim-ootb/commit/bd9089b8981e05e7a459e2a5bc41e8fefedac68e))
* **viewer:** films use the pre-[#1601](https://github.com/red1oon/bim-ootb/issues/1601) fill light — interiors no longer gloomy (§FILM_FILL_RESTORE) ([#1760](https://github.com/red1oon/bim-ootb/issues/1760)) ([b8f844f](https://github.com/red1oon/bim-ootb/commit/b8f844fb017f2c6b38252515eb7c957b690c3140))

## [1.68.1](https://github.com/red1oon/bim-ootb/compare/v1.68.0...v1.68.1) (2026-09-18)


### 🐛 Fixes

* **modeller:** §XEDGE-GEOWIRE — the §REAL-AABB cross-edge fix never ran in production; wire it ([#1744](https://github.com/red1oon/bim-ootb/issues/1744)) ([cebd3a6](https://github.com/red1oon/bim-ootb/commit/cebd3a6d0337a57ce56d1bc57598239290997836))


### 📝 Documentation

* **modeller:** cross_edges.js — pointer to §ABUTS-ATTRIBUTE-PRIOR (proposed, not built) ([#1742](https://github.com/red1oon/bim-ootb/issues/1742)) ([4b2457c](https://github.com/red1oon/bim-ootb/commit/4b2457cc65a189301bc7af33861d85bfa9f4250b))

## [1.68.0](https://github.com/red1oon/bim-ootb/compare/v1.67.0...v1.68.0) (2026-09-15)


### ✨ Features

* **erp:** bridge ad_modelvalidator AD table into the Fold-Engine plugin system ([#1739](https://github.com/red1oon/bim-ootb/issues/1739)) ([8bd2c6c](https://github.com/red1oon/bim-ootb/commit/8bd2c6cc3f19b672662c9acf1dcb88dd13a279da))


### 🐛 Fixes

* **ci:** §SW_AUDIT_QUOTE — strip comments before pairing quotes in the precache audit ([#1737](https://github.com/red1oon/bim-ootb/issues/1737)) ([3e8c6be](https://github.com/red1oon/bim-ootb/commit/3e8c6be2b23db92a0a375ac3a0866d63c9c3294c))
* **modeller:** W-ARC-3AXIS closes row 28 + §MULTIRUN fixes the silently-single-run harness (row 24) ([#1738](https://github.com/red1oon/bim-ootb/issues/1738)) ([afa718e](https://github.com/red1oon/bim-ootb/commit/afa718e1c25da4374235d3e89d01011e574c94d0))

## [1.67.0](https://github.com/red1oon/bim-ootb/compare/v1.66.0...v1.67.0) (2026-09-13)


### ✨ Features

* **4d:** §S7 legs 2-4 — the construction window on the element (panel + hover + pill) ([#1733](https://github.com/red1oon/bim-ootb/issues/1733)) ([5a494d2](https://github.com/red1oon/bim-ootb/commit/5a494d2f3eea525ec30a1d06e9a99ca126d5f7ca))
* **4d:** §S7 windowForGuid — read an element's persisted construction window ([#1732](https://github.com/red1oon/bim-ootb/issues/1732)) ([833f8f2](https://github.com/red1oon/bim-ootb/commit/833f8f25eecf968cee09534a6d72dc09120eec53))


### 🐛 Fixes

* **4d:** re-derive a persisted schedule that no longer agrees with its own DB (§KERNEL_OPS_SCHED_AGREE) ([#1727](https://github.com/red1oon/bim-ootb/issues/1727)) ([e129bc2](https://github.com/red1oon/bim-ootb/commit/e129bc28caade90e97dcd4bf919c11f402863544))
* **bake:** refuse a buildup film with no timeline, and report schedule coherence (§88.10e/§88.12) ([#1725](https://github.com/red1oon/bim-ootb/issues/1725)) ([c685aab](https://github.com/red1oon/bim-ootb/commit/c685aab7922fab76419eaf2fdb24967552b4b8ec))
* **bake:** take the schedule audit back out of the bake, ship it as a witness ([#1726](https://github.com/red1oon/bim-ootb/issues/1726)) ([d993bc9](https://github.com/red1oon/bim-ootb/commit/d993bc94252a0c4f46e15e7c744f2fa0f3f99b6b))
* **report:** §SUFFICIENCY_READS_THE_LIST — support_classes_present kept its own copy of the support classes (T12.6) ([#1728](https://github.com/red1oon/bim-ootb/issues/1728)) ([b7822d8](https://github.com/red1oon/bim-ootb/commit/b7822d8579af235b669894bf97ac1e3d38fadfc2))
* **scripts:** §SQLJS_MISSING — the Node entry points required a sibling checkout under one developer's $HOME ([#1730](https://github.com/red1oon/bim-ootb/issues/1730)) ([fc7e4ac](https://github.com/red1oon/bim-ootb/commit/fc7e4ac61ec8ac4540459cd3e9ae210883f4a344))
* **sw:** bump CACHE_VERSION v1170 -&gt; v1174 for T12.6 ([#1729](https://github.com/red1oon/bim-ootb/issues/1729)) ([90cd24e](https://github.com/red1oon/bim-ootb/commit/90cd24e4d0e50c64fd45ab064888c2d00ee54b6c))

## [1.66.0](https://github.com/red1oon/bim-ootb/compare/v1.65.0...v1.66.0) (2026-09-12)


### ✨ Features

* **rules:** §RULE_REPORT — findings without the film, + a data-sufficiency and per-finding witness pass ([#1718](https://github.com/red1oon/bim-ootb/issues/1718)) ([719ebb9](https://github.com/red1oon/bim-ootb/commit/719ebb92455abe8cf78bca3534cd042c8585a0f3))


### 🐛 Fixes

* **support_sweep:** orphan exemption is classification + ground reachability, never grounded[i] (§GROUND_CONNECTED) ([#1717](https://github.com/red1oon/bim-ootb/issues/1717)) ([a9f88df](https://github.com/red1oon/bim-ootb/commit/a9f88df7365d284f87027bc4dbf33b72aabb8f12))


### 📝 Documentation

* **internal:** CodeScrapBook — measured 101 tour of the codebase ([#1719](https://github.com/red1oon/bim-ootb/issues/1719)) ([1cfce7f](https://github.com/red1oon/bim-ootb/commit/1cfce7fe49d74118c6dc772bde4b0b36f7b529c6))
* **spec:** T11 §BENCH_CONTINUE — the next session's brief for the sanity benchmark ([#1721](https://github.com/red1oon/bim-ootb/issues/1721)) ([1f795c7](https://github.com/red1oon/bim-ootb/commit/1f795c7047bf46ce25abfae0689fab57f5b1079f))

## [1.65.0](https://github.com/red1oon/bim-ootb/compare/v1.64.0...v1.65.0) (2026-09-10)


### ✨ Features

* **modeller:** §DAGEVU relationship-edge engine — openings anchor by default under grid stretch, ride is opt-in ([#1706](https://github.com/red1oon/bim-ootb/issues/1706)) ([76f8365](https://github.com/red1oon/bim-ootb/commit/76f8365c76b3d280bbb2fbd1d529e9dbda99f580))
* **modeller:** §DAGEVU-SLIDE — along-host opening slide as the engine's second consumer; HostFillEdge.constrain() ([#1710](https://github.com/red1oon/bim-ootb/issues/1710)) ([20e4fd2](https://github.com/red1oon/bim-ootb/commit/20e4fd2843d317c6b567e2e7221059aa954ebc4b))
* **readiness:** admin CPanel for Faizal — submission status + fitness checklist ([#1703](https://github.com/red1oon/bim-ootb/issues/1703)) ([7c3d392](https://github.com/red1oon/bim-ootb/commit/7c3d39292e442be69f37b07818ed03f3f11d9531))
* **readiness:** open the pilot to real respondents — ethics clearance not required, real scoring and submission ship ([#1702](https://github.com/red1oon/bim-ootb/issues/1702)) ([cada5ff](https://github.com/red1oon/bim-ootb/commit/cada5ff53774f7fe603fa92307e4a598527fd581))


### 🐛 Fixes

* **modeller:** route soft-delete through the git-faithful history tree ([#1704](https://github.com/red1oon/bim-ootb/issues/1704)) ([a961f34](https://github.com/red1oon/bim-ootb/commit/a961f345fdc3e0765ed1456353826b6831a1fe8a))
* **readiness:** admin CPanel — stop squeezing submission-status text into a narrow column ([#1705](https://github.com/red1oon/bim-ootb/issues/1705)) ([8b8fbc8](https://github.com/red1oon/bim-ootb/commit/8b8fbc8f1572143faf50b71471285a6cac77fb5c))


### 📝 Documentation

* **prompts:** spec Structural Sanity rule-based screening panel ([#1709](https://github.com/red1oon/bim-ootb/issues/1709)) ([468d047](https://github.com/red1oon/bim-ootb/commit/468d04730f16abd8f4a7cfabe0535c78b6c1e7ec))

## [1.64.0](https://github.com/red1oon/bim-ootb/compare/v1.63.0...v1.64.0) (2026-09-08)


### ✨ Features

* **cinema:** Measure in the film — Alt-C Measure checkbox, datum, slab + linear beats, opening gate (§24–§36) ([#1697](https://github.com/red1oon/bim-ootb/issues/1697)) ([5b3d9ef](https://github.com/red1oon/bim-ootb/commit/5b3d9ef1c7d65f459f4a6cfe0ffb2c147314b4b7))
* **cinema:** Measure to the end — §29 indoor beats, §37 walkable storey cards + datum second life, datum Z-anchor fix ([#1699](https://github.com/red1oon/bim-ootb/issues/1699)) ([f1ac7ce](https://github.com/red1oon/bim-ootb/commit/f1ac7ce1f921265ae6c1a4b7848596c472843ac7))

## [1.63.0](https://github.com/red1oon/bim-ootb/compare/v1.62.0...v1.63.0) (2026-09-07)


### ✨ Features

* **cinema:** §CLASH_HUD_ORDER + §CLASH_HUD_PAIR_CARDS + pullback disc-pair highlight sync + Measure card ([#1693](https://github.com/red1oon/bim-ootb/issues/1693)) ([7ff4384](https://github.com/red1oon/bim-ootb/commit/7ff4384e291624173cc54d0d57914978747f857e))
* **cinema:** the film's ending — disc-arrival clash sets, storey reveal under X-ray, Measure totals on the orbit ([#1696](https://github.com/red1oon/bim-ootb/issues/1696)) ([ed09eab](https://github.com/red1oon/bim-ootb/commit/ed09eab60c5e81569f5e6f652d8b8dc7ab9b776a))
* **clash:** §PENDING.2/.3/.4 — list depth display, cross-caller narrowphase cache, clash_rules gear ([#1694](https://github.com/red1oon/bim-ootb/issues/1694)) ([64a0ed5](https://github.com/red1oon/bim-ootb/commit/64a0ed5d042456809a30934f8a21e154437a3afc))


### 🐛 Fixes

* **cinema:** §S274 — Silent-bake size dropdown crashed on every selection in production; add copy-bake-command link ([#1692](https://github.com/red1oon/bim-ootb/issues/1692)) ([024862c](https://github.com/red1oon/bim-ootb/commit/024862c9ec3ac6276a260d25adf0b229305877c6))

## [1.62.0](https://github.com/red1oon/bim-ootb/compare/v1.61.0...v1.62.0) (2026-09-06)


### ✨ Features

* **cinema:** §CLASH_MARKER_OVERLAP_BOX + §CLASH_FILM_FLAT_FILTER — the marker is the oriented box of the real overlap solid; flat touches leave the film's set ([#1689](https://github.com/red1oon/bim-ootb/issues/1689)) ([22c8ad3](https://github.com/red1oon/bim-ootb/commit/22c8ad3a27d14a21a9703b1c0c7993a3b5f5f1b5))
* **cinema:** §P2.4 + §CLASH_HUD_CARD — clash label 3rd row [tol mm / clash mm]; reveal roster gains the mesh-true clash card ([#1686](https://github.com/red1oon/bim-ootb/issues/1686)) ([0e72af1](https://github.com/red1oon/bim-ootb/commit/0e72af1c353d7a17f9e550beffb02b11a9405bda))
* **clash:** §MESH_NARROWPHASE — triangle-exact clash verdict; 33.7% of the bbox list is false on Terminal ([#1676](https://github.com/red1oon/bim-ootb/issues/1676)) ([e6d48aa](https://github.com/red1oon/bim-ootb/commit/e6d48aa5b78f3a63fefb6237a60d5177178959d0))
* **clash:** §MESH_OVERLAP_DEPTH — the exact box of the overlap solid on every mesh-true pair; the label's clash mm is now mesh-true, not the OBB proxy ([#1688](https://github.com/red1oon/bim-ootb/issues/1688)) ([273e1c5](https://github.com/red1oon/bim-ootb/commit/273e1c59159c52bc35ca4f52df12a995825c0cb6))


### 🐛 Fixes

* **cinema:** §SUN_ARC_TOPOUT_SNAP — dramatic dusk angle only after topout, pre-topout untouched ([#1685](https://github.com/red1oon/bim-ootb/issues/1685)) ([ae7b49e](https://github.com/red1oon/bim-ootb/commit/ae7b49ea32d862a38c9973309096f439444f0622))
* persist §HR_COST alongside the gantt IDB cache, restore it on cache-hit ([#1682](https://github.com/red1oon/bim-ootb/issues/1682)) ([04e3dee](https://github.com/red1oon/bim-ootb/commit/04e3dee2e3b8f7d43f074e4433211317eae19e13))


### ⚡ Performance

* **still:** §R17_SHADOWMAP_RELEASE — the Alt+S 4096 shadow map is handed back on exit ([#1683](https://github.com/red1oon/bim-ootb/issues/1683)) ([fa71f16](https://github.com/red1oon/bim-ootb/commit/fa71f162bb8439268f4acff32ce2e16de31b0117))


### ⏪ Reverts

* **cinema:** §SUN_ARC_TOPOUT_SNAP — the sun's elevation is the single linear 55°→6° formula of the film fraction again (hand-revert of [#1685](https://github.com/red1oon/bim-ootb/issues/1685) against current main) ([#1691](https://github.com/red1oon/bim-ootb/issues/1691)) ([6363a71](https://github.com/red1oon/bim-ootb/commit/6363a71477d30fd4505c93df6f38a69e0abdf5fe))

## [1.61.0](https://github.com/red1oon/bim-ootb/compare/v1.60.0...v1.61.0) (2026-09-05)


### ✨ Features

* **erp:** §ADFORM-TRXMATERIAL — form [#2](https://github.com/red1oon/bim-ootb/issues/2) of 49, the read face of the stock ledger ([#1672](https://github.com/red1oon/bim-ootb/issues/1672)) ([65383ac](https://github.com/red1oon/bim-ootb/commit/65383ac1c6352c9dcf1a0a1b9d7bbff2a78b8c49))
* **erp:** §CALLOUT-CAMPAIGN — E-1's ranked callout gap worked, and the install call nobody made ([#1669](https://github.com/red1oon/bim-ootb/issues/1669)) ([9317ecf](https://github.com/red1oon/bim-ootb/commit/9317ecfabd3e817d9b0b2b5de10fcc76c5e416c1))


### 🐛 Fixes

* **cinema:** §BAKE_FILL_PIN — pin the bake's interior fill to the Alt+S baseline; §NIGHT_STILL_LIGHTS_ORDER — still budget on the first entry ([#1681](https://github.com/red1oon/bim-ootb/issues/1681)) ([82f14bb](https://github.com/red1oon/bim-ootb/commit/82f14bbec75e44390d43399c2208d6598f4299a0))
* **cinema:** §CPE_REVEAL_LENS_QUAD_OFF — the lens quads honour the one-discipline slot too ([#1674](https://github.com/red1oon/bim-ootb/issues/1674)) ([8a1e5a9](https://github.com/red1oon/bim-ootb/commit/8a1e5a9eb38dd06d53383df8bc55c29204db3190))
* **erp:** §AZ.3 — nest idempiere_agent.zip, and the instruction it made runnable ([#1677](https://github.com/red1oon/bim-ootb/issues/1677)) ([608ceb1](https://github.com/red1oon/bim-ootb/commit/608ceb1d18bd4a2cee9812d084b89f90a2944cf2))
* **erp:** §PAGES-SERVES-THE-BRANCH — re-track the agent zips; the deploy artifact is published by nothing ([#1680](https://github.com/red1oon/bim-ootb/issues/1680)) ([7560d0a](https://github.com/red1oon/bim-ootb/commit/7560d0a29250b285cdac1d6706b4b651f2229845))
* **erp:** §STALE-WITNESSES — poc_odoo_descriptor walks the login card that exists now ([#1673](https://github.com/red1oon/bim-ootb/issues/1673)) ([adab340](https://github.com/red1oon/bim-ootb/commit/adab3406cabe77d2c80a4feacbeb4b372e6732a3))
* **viewer:** §DLOD_TM_OWNERSHIP — dlod.js stands down while the Time Machine owns instance matrices (missing glass/furniture in the Hospital CLI silent bake) ([#1660](https://github.com/red1oon/bim-ootb/issues/1660)) ([fcd4720](https://github.com/red1oon/bim-ootb/commit/fcd4720c87e278a2ae43864e6e2a2f49c1e2dd8d))


### 📝 Documentation

* **buildings:** HHS_Office_Federated IFC/DB analysis — the missing ground-floor front wall, cause found ([#1670](https://github.com/red1oon/bim-ootb/issues/1670)) ([2b7596a](https://github.com/red1oon/bim-ootb/commit/2b7596acbe4beb07e6a891b228be91a2f4814153))

## [1.60.0](https://github.com/red1oon/bim-ootb/compare/v1.59.0...v1.60.0) (2026-09-04)


### ✨ Features

* **cli:** §CLI_BAKE_FLAG_OVERRIDE — no argument means the saved path decides, and an override can now say OFF ([#1647](https://github.com/red1oon/bim-ootb/issues/1647)) ([73702f2](https://github.com/red1oon/bim-ootb/commit/73702f226f14be0f147c8a245155a90c4621500f))
* **cli:** §CLI_BAKE_PROGRESS + §CLI_BAKE_LAND_ON_ABORT — frame/ETA while it runs, and Ctrl-C lands the film ([#1651](https://github.com/red1oon/bim-ootb/issues/1651)) ([5933e13](https://github.com/red1oon/bim-ootb/commit/5933e1301f2ee90e8b0105ebe7a228cd21d53700))
* **erp:** §AD-FORM-LIVE — the Form spine, and AD_Form 108 (VMatch) end to end ([#1664](https://github.com/red1oon/bim-ootb/issues/1664)) ([881e24c](https://github.com/red1oon/bim-ootb/commit/881e24cd9ce5e077be477908c25818046458eb14))
* **erp:** §INOUT-CALLOUTS — the two named atoms, and the IsSOTrx coupling they exposed ([#1663](https://github.com/red1oon/bim-ootb/issues/1663)) ([6148d2a](https://github.com/red1oon/bim-ootb/commit/6148d2ab80c5d20911def62872d282cff2277c1d))
* **erp:** §KIND2-READBACK — a generated document is finally readable by the app that generated it ([#1661](https://github.com/red1oon/bim-ootb/issues/1661)) ([05fd302](https://github.com/red1oon/bim-ootb/commit/05fd3024bcd362b0da92c1078227ff0ffd7385b8))
* **erp+viewer:** §CL — the clipboard op-log relay, revived (E-6 triage of PR [#300](https://github.com/red1oon/bim-ootb/issues/300)) ([#1665](https://github.com/red1oon/bim-ootb/issues/1665)) ([2ac311a](https://github.com/red1oon/bim-ootb/commit/2ac311ac1772834d702fd10a4b87bb690f3398e3))
* **erp:** E-4 — a completed M_InOut now moves stock (M_Transaction emit + on-hand fold) ([#1644](https://github.com/red1oon/bim-ootb/issues/1644)) ([21ab662](https://github.com/red1oon/bim-ootb/commit/21ab6628cc95fee82d4d5f0e40aaabb95e817c53))
* **erp:** P2P Fix 5 — CreateFromInvoice, the line-maker that makes M_MatchInv fire (0 -&gt; 10) ([#1643](https://github.com/red1oon/bim-ootb/issues/1643)) ([077a1ec](https://github.com/red1oon/bim-ootb/commit/077a1ec844b1a5dd8cfcd4bbafa19ae39b17e960))
* **erp:** the CreateFrom entry point — the three-way match closes through the real UI ([#1654](https://github.com/red1oon/bim-ootb/issues/1654)) ([692c2ff](https://github.com/red1oon/bim-ootb/commit/692c2ff4aeb3d4be7f9813032a37ce1137a73264))


### 🐛 Fixes

* **4d:** §CACHE_DB_KIND — the 4D cache judges the DB the viewer loads (meta when the split pair exists), keyed and logged by kind ([#1655](https://github.com/red1oon/bim-ootb/issues/1655)) ([65e3200](https://github.com/red1oon/bim-ootb/commit/65e3200e8cc3b919853cce2e56ba2faf9dfec2e5))
* **4d:** §CACHE_DB_KIND — the 4D cache judges the DB the viewer loads (meta when the split pair exists), keyed and logged by kind ([#1657](https://github.com/red1oon/bim-ootb/issues/1657)) ([1b21388](https://github.com/red1oon/bim-ootb/commit/1b21388d8d12fc2d05ee2cedec06ccc8a559219d))
* **4d:** §STOREY_DATUM_FRAME — the declared storey ladder must be in the geometry's vertical frame ([#1641](https://github.com/red1oon/bim-ootb/issues/1641)) ([f289da6](https://github.com/red1oon/bim-ootb/commit/f289da6b4ee460786069a4922c091299697f701e))
* **4d:** §TM_PLAYED_LAYER_MIDAIR — the played-layer line judges its OWN layer, and names both numbers ([#1652](https://github.com/red1oon/bim-ootb/issues/1652)) ([765c480](https://github.com/red1oon/bim-ootb/commit/765c480467daa4ee9062fa0712ba9106b1392402))
* **4d:** §TM_PLAYED_LAYER_MIDAIR — the played-layer line judges its OWN layer, and names both numbers ([#1656](https://github.com/red1oon/bim-ootb/issues/1656)) ([5049af4](https://github.com/red1oon/bim-ootb/commit/5049af419530d094a01842b16ace7c142a1c8cd8))
* **bake:** §BAKE_INTERIOR_TOPUP — a bake pose whose frustum holds no fixture centre is no longer unlit ([#1642](https://github.com/red1oon/bim-ootb/issues/1642)) ([cd8dbff](https://github.com/red1oon/bim-ootb/commit/cd8dbff10f47f3974ec4cef88090988e5ff1e549))
* **cli:** §HEADFUL_GPU_SELECT — headful takes the same GPU selector as real, so the A/B measures one variable ([#1653](https://github.com/red1oon/bim-ootb/issues/1653)) ([6c52873](https://github.com/red1oon/bim-ootb/commit/6c528738449c58801f82bf784deb0bcff099d125))
* **cpe:** §CPE_FLAGS_PORTABLE — the saved path travels with its film flags, not just its geometry ([#1645](https://github.com/red1oon/bim-ootb/issues/1645)) ([15ca2d4](https://github.com/red1oon/bim-ootb/commit/15ca2d46386e6ba4765974ff2abf8d4713a76435))
* **cpe:** §CPE_FLYBACK_FACE_TRAVEL — the Reveal fly-back faces where it is going, not where it arrived ([#1648](https://github.com/red1oon/bim-ootb/issues/1648)) ([56a8b41](https://github.com/red1oon/bim-ootb/commit/56a8b416fcb7fe7caf2e454e89cb5dceefa240c2))
* **cpe:** §CPE_ROSTER_NOT_A_HIGHLIGHT — the Reveal slides are highlights only, not the last build-up card ([#1646](https://github.com/red1oon/bim-ootb/issues/1646)) ([c21c0ee](https://github.com/red1oon/bim-ootb/commit/c21c0ee5057b4fc20c5a01e2b8b4314da0ea6065))
* **cpe:** §CPE_TAIL_LIGHTS_ALL_ONLY — the lamps come on for the all-together slot, not for each discipline ([#1649](https://github.com/red1oon/bim-ootb/issues/1649)) ([9128b4e](https://github.com/red1oon/bim-ootb/commit/9128b4e9bb9e3b7b79a1a19ed2e33b0cd6f5532c))
* **erp:** commitGroup hashed every op TWICE — the batch write path was doing 2x the SHA-256 work ([#1638](https://github.com/red1oon/bim-ootb/issues/1638)) ([8564295](https://github.com/red1oon/bim-ootb/commit/8564295e70852e82f4f4935baa2a9006f47babb5))
* **erp:** rebase() dropped user_tag, killing every non-default actor's signature on sync ([#1640](https://github.com/red1oon/bim-ootb/issues/1640)) ([e5034c2](https://github.com/red1oon/bim-ootb/commit/e5034c23d04d282d56ad229e3fc37e4560d55521))
* **erp:** the FK picker could not offer a row you just created ([#1650](https://github.com/red1oon/bim-ootb/issues/1650)) ([4fe49fa](https://github.com/red1oon/bim-ootb/commit/4fe49facc1cafcfbc9c7c5c35784e3fb194cba6b))
* **photoreal:** §SFR_UNIFORM_NOT_DEFINE — same policy, expressed as a uniform instead of a swapped map ([#1659](https://github.com/red1oon/bim-ootb/issues/1659)) ([5cddf01](https://github.com/red1oon/bim-ootb/commit/5cddf01a5b8f835474c1e589d4c7d7a63d832996))

## [1.59.0](https://github.com/red1oon/bim-ootb/compare/v1.58.1...v1.59.0) (2026-09-03)


### ✨ Features

* **erp:** iDempiere parity — AD field set for the five document tables (§P1) + AD_Ref_List/Yes-No editors (§P2) ([#1613](https://github.com/red1oon/bim-ootb/issues/1613)) ([1dffb39](https://github.com/red1oon/bim-ootb/commit/1dffb397fea9d839aee8ba712735188aee037722))
* **erp:** iDempiere parity — AD_Val_Rule reaches the live FK pickers (§P3) ([#1626](https://github.com/red1oon/bim-ootb/issues/1626)) ([bc470d7](https://github.com/red1oon/bim-ootb/commit/bc470d71ad5528e05c5d5cb5d1b79a4f7c7cceb5))
* **erp:** iDempiere parity — whole-row mandatory check, AD_Ref_Table targets, GL_Category, DocNo both branches (§P7-§P10) ([#1636](https://github.com/red1oon/bim-ootb/issues/1636)) ([7168054](https://github.com/red1oon/bim-ootb/commit/7168054e6beb53458f98f7c39a1d0316397c2d23))
* **photoreal:** §MEP_COLOR_SURVIVES_PHOTOREAL — MEP reads by trade in Alt+S/Alt+C instead of uniform grey metal ([#1621](https://github.com/red1oon/bim-ootb/issues/1621)) ([8d8320e](https://github.com/red1oon/bim-ootb/commit/8d8320eecd62a3200d58fdc37c9226192a7fa60e))
* **viewer:** §DUCT_SILHOUETTE — a large duct's OUTLINE, not just its shading ([#1631](https://github.com/red1oon/bim-ootb/issues/1631)) ([da0521c](https://github.com/red1oon/bim-ootb/commit/da0521c482a9f99155bae53adaf9fbb3dfbcf265))


### 🐛 Fixes

* **4d:** §FUTURE-5A — relocate 7 of 11 hardcoded 5D policy constants into JSON ([#1616](https://github.com/red1oon/bim-ootb/issues/1616)) ([4e9487c](https://github.com/red1oon/bim-ootb/commit/4e9487c58992cfed12deb400cd68651b80fdd88c))
* **4d:** §GANTT_EDIT_CLAMP toast on the link-creation re-apply path ([#1618](https://github.com/red1oon/bim-ootb/issues/1618)) ([92528e6](https://github.com/red1oon/bim-ootb/commit/92528e68b53c9490cd86a3a09a927bec4b2afe0b))
* **4d:** §RETYPED_CONSTANTS — consolidate the two safe copies, REGISTER the rest (§I.5b, §I.5i) ([#1630](https://github.com/red1oon/bim-ootb/issues/1630)) ([8b14b4e](https://github.com/red1oon/bim-ootb/commit/8b14b4ea36dfa1c83c946b9b4d8732f679121d8d))
* **4d:** §STAIR_SLAB_WIDEN — a stair tread exported as IfcSlab stops landing on day 0 ([#1625](https://github.com/red1oon/bim-ootb/issues/1625)) ([138af11](https://github.com/red1oon/bim-ootb/commit/138af115ea468ddbdaffc4a6e3888564203e2225))
* **4d:** §STOREY_DATUM + §TPL_LADDER_BRIDGE — DAY-0 integrity to zero on all four buildings ([#1551](https://github.com/red1oon/bim-ootb/issues/1551)) ([5973650](https://github.com/red1oon/bim-ootb/commit/59736505aecba06c4dc56cef481e670292c69847))
* **4d:** §STOREY_SUFFIX_PARITY — collapsePhase becomes a superset of the import-time rule (§I.5f) ([#1629](https://github.com/red1oon/bim-ootb/issues/1629)) ([b43c6e5](https://github.com/red1oon/bim-ootb/commit/b43c6e5c6dd900a8c6815c0330e06e765dbd527a))
* **4d:** §TPL_MODEL — the THIRD task-grid producer names itself (§I.5g) ([#1628](https://github.com/red1oon/bim-ootb/issues/1628)) ([58873b6](https://github.com/red1oon/bim-ootb/commit/58873b6a3e32f67d601358e3b89488dd6456ce24))
* **4d:** §W_D0_ATTRIBUTION — all 8 played-layer DAY-0 FAILs attributed, 3 of them this witness's own defects ([#1615](https://github.com/red1oon/bim-ootb/issues/1615)) ([f6c158e](https://github.com/red1oon/bim-ootb/commit/f6c158edfc0c668b626338f5c934e1018a83bd8d))
* **4d:** delete viewer/rates/4D_policy.json — the config nobody loads ([#1617](https://github.com/red1oon/bim-ootb/issues/1617)) ([8fdec24](https://github.com/red1oon/bim-ootb/commit/8fdec24f216a557e238f3421b9f394a23944b56b))
* **cinema:** §CPE_AIM_DEPTH_RETIRED — path-follow is the only automatic gaze rule ([#1619](https://github.com/red1oon/bim-ootb/issues/1619)) ([dfe5a58](https://github.com/red1oon/bim-ootb/commit/dfe5a58e9fdb89394653b410790488eb1300a575))
* **cinema:** §CPE_REVEAL_ARCH_HOLD — hold ARC/STR until the camera is back on the first stick ([#1633](https://github.com/red1oon/bim-ootb/issues/1633)) ([1173314](https://github.com/red1oon/bim-ootb/commit/11733141cbbdddf5ed4db818f3f75295ee1f570b))
* **erp:** two forward-ports the twin audit surfaced — ninja_model [@callout](https://github.com/callout) grammar + crud_core audit-column casing ([#1632](https://github.com/red1oon/bim-ootb/issues/1632)) ([8b50598](https://github.com/red1oon/bim-ootb/commit/8b50598d2040c1ae0dc938f0ce49b1fc55f468b4))
* **photoreal:** §SUN_FILL_RATIO — the staged HDRI was lighting every matte wall, erasing the sun/shade read ([#1622](https://github.com/red1oon/bim-ootb/issues/1622)) ([85fd073](https://github.com/red1oon/bim-ootb/commit/85fd07326d581863687b45e1b0b1e0ce1a68f615))
* **viewer:** §R15 — disarm the two controller rules by default; their own witness says FAIL ([#1637](https://github.com/red1oon/bim-ootb/issues/1637)) ([10c0b2c](https://github.com/red1oon/bim-ootb/commit/10c0b2ca8d3bdb2577dafc14b12318888f12a5bc))
* **viewer:** §R15 — the DLOD mesh-budget controller integrates on stale, saturated feedback ([#1635](https://github.com/red1oon/bim-ootb/issues/1635)) ([4362b0f](https://github.com/red1oon/bim-ootb/commit/4362b0f9e70fe6ec883b86cf6f3729a288518486))
* **witness:** §SFR_GROUP_RESTORE — the sun/fill witness was zeroing the fixture pool it measures ([#1634](https://github.com/red1oon/bim-ootb/issues/1634)) ([a1c8d03](https://github.com/red1oon/bim-ootb/commit/a1c8d0300476b42b8f136e44ad0ecff1f52ffd57))
* **witness:** §W_D0A A4 — INCONCLUSIVE over an empty population, not FAIL ([#1624](https://github.com/red1oon/bim-ootb/issues/1624)) ([6850324](https://github.com/red1oon/bim-ootb/commit/68503243ee22eb3dcc254965bc3fb509ba1740d2))
* **witness:** §W_PROGRESS — a killed cinema/aim run now names the last stage it finished ([#1623](https://github.com/red1oon/bim-ootb/issues/1623)) ([31fe1ca](https://github.com/red1oon/bim-ootb/commit/31fe1ca9fb02069061d12e4d9000abd58b2e39ea))

## [1.58.1](https://github.com/red1oon/bim-ootb/compare/v1.58.0...v1.58.1) (2026-09-02)


### 🐛 Fixes

* **erp-fsm:** recover 3 DocumentEngine tail blocks the oracle's parse window hid (§P4-DEFECT) ([#1611](https://github.com/red1oon/bim-ootb/issues/1611)) ([9e4037c](https://github.com/red1oon/bim-ootb/commit/9e4037c87e39f1dd670407086dfff4f98ec91ce8))

## [1.58.0](https://github.com/red1oon/bim-ootb/compare/v1.57.1...v1.58.0) (2026-09-02)


### ✨ Features

* **cinema:** §CLI_SILENT_BAKE — dev-only CLI silent bake taking a stored path + §NIGHT_BAKE_POOL bake perf fix ([#1602](https://github.com/red1oon/bim-ootb/issues/1602)) ([d37eb10](https://github.com/red1oon/bim-ootb/commit/d37eb109a3b571b24bb2568b3d1fdbee723361ee))
* **erp:** disposable-host persistence in-app — signed backup/restore (sw v605) (§INTEG-WIRE-B) ([#203](https://github.com/red1oon/bim-ootb/issues/203)) ([071bdc7](https://github.com/red1oon/bim-ootb/commit/071bdc7f2e86b4fb761a34baed612e1ca28c845f))
* **erp:** OK feedback dialog after both System Monitor resets ([#429](https://github.com/red1oon/bim-ootb/issues/429)) ([2cbe9ac](https://github.com/red1oon/bim-ootb/commit/2cbe9acb4ead4632551bd4c888068fa1fcb5d9a4))
* **palette:** §MEP_DISC_PALETTE — the discipline band paints the viewer's OWN legend, and InstancedMeshes stop being 'Unknown' ([#1604](https://github.com/red1oon/bim-ootb/issues/1604)) ([318b4dd](https://github.com/red1oon/bim-ootb/commit/318b4dd3c9295cbf2f65b65ba6ff43c9a3e2891c))
* **room_graph:** sub-human door height filter + sealed-room marking, exclude from Find Panel ([#1157](https://github.com/red1oon/bim-ootb/issues/1157)) ([34219f8](https://github.com/red1oon/bim-ootb/commit/34219f8cdc7ae169d36e03c097cf18e0b0b2fde5))
* **viewer:** §WALL_SIDE_AND_LIGHT_FLOOR — class-keyed material.side + derived light floor ([#1601](https://github.com/red1oon/bim-ootb/issues/1601)) ([d16646d](https://github.com/red1oon/bim-ootb/commit/d16646db8375952b1dc340c3c59dde3145e97de8))


### 🐛 Fixes

* **4d:** §CACHE_PLAYED_LAYER — the cache carries BOTH schedule layers and every judge names the one it judges ([#1607](https://github.com/red1oon/bim-ootb/issues/1607)) ([614ab66](https://github.com/red1oon/bim-ootb/commit/614ab66e016286cce4cd422714359c3fdf68c1d3))
* **4d:** §GANTT_CACHE_ERR_STACK — log the stack, the message alone cannot locate it ([#1318](https://github.com/red1oon/bim-ootb/issues/1318)) ([a490d7b](https://github.com/red1oon/bim-ootb/commit/a490d7b2b61fa57e60512d82a9bb0da733196771))
* **4d:** §TM_REVEAL_TILED — the movie plays each element's own duration share of its bar, not a per-task affine ([#1605](https://github.com/red1oon/bim-ootb/issues/1605)) ([c8a6df6](https://github.com/red1oon/bim-ootb/commit/c8a6df61d1f1ab8c3ae53a12ffab5c947c6f8925))
* **cpe:** §CPE_PIE_FLYOUT_DROP — the fly-out drops the pie; the revolving highlights take its column ([#1599](https://github.com/red1oon/bim-ootb/issues/1599)) ([4fb753c](https://github.com/red1oon/bim-ootb/commit/4fb753c61787ec24d19275573f470f9f90a91503))
* **security:** harden before() in witness_room_graph_utility_penalty.js against shell injection ([#1606](https://github.com/red1oon/bim-ootb/issues/1606)) ([e9daafa](https://github.com/red1oon/bim-ootb/commit/e9daafa0d7c94c33954a0ded122c1c8b55f64e48))
* **witness:** §VAC — the nine per-frame tags of §R13.9 can now report their own failure ([#1608](https://github.com/red1oon/bim-ootb/issues/1608)) ([bf600d4](https://github.com/red1oon/bim-ootb/commit/bf600d4a107e80ea3ed7d2bd6b8fe32eaa404959))


### 📝 Documentation

* **cpe:** §PIE_HOLD_PREDICATE — the pie-hold "never fires on Hospital" claim was measuring tasks, not staffed ops ([#1603](https://github.com/red1oon/bim-ootb/issues/1603)) ([e15da67](https://github.com/red1oon/bim-ootb/commit/e15da67c553ec5a08a6a0c8e16881a7d92ef5fd6))

## [1.57.1](https://github.com/red1oon/bim-ootb/compare/v1.57.0...v1.57.1) (2026-09-01)


### 🐛 Fixes

* **cpe:** §CPE_AIM_DEPTH_FREEZE — the correction window blends from a FIXED gaze, frozen at the window's own edges ([#1598](https://github.com/red1oon/bim-ootb/issues/1598)) ([0984e37](https://github.com/red1oon/bim-ootb/commit/0984e37081c07afea0cd9f9afb9aee322d0137af))
* **cpe:** §CPE_CARD_FIT — stat-card text truncated once the pie took its column ([#1592](https://github.com/red1oon/bim-ootb/issues/1592)) ([8ebfe82](https://github.com/red1oon/bim-ootb/commit/8ebfe8237a0d642c3a79370f33b0383483b572db))
* **cpe:** §CPE_CORR_BRANCH — the 110 deg correction snap was a 2*pi branch flip, not the envelope ([#1597](https://github.com/red1oon/bim-ootb/issues/1597)) ([3c58a48](https://github.com/red1oon/bim-ootb/commit/3c58a480234945735dde9a182d47497e3d7b5e4d))
* **palette:** §SUNGLASS_GROUPING_RULES — storey bands ramp by geometric ordinal; brown material-injection tip on the scrub ([#1594](https://github.com/red1oon/bim-ootb/issues/1594)) ([df0c462](https://github.com/red1oon/bim-ootb/commit/df0c4626ae264babdd95db2097554eac57ff9ade))
* **viewer:** §CPE_MATERIAL_KEY — triplanar keys material_name FIRST, ifc_class as fallback ([#1595](https://github.com/red1oon/bim-ootb/issues/1595)) ([cd999e6](https://github.com/red1oon/bim-ootb/commit/cd999e61c33a4e973c4c048efddf743d448c594f))


### ⚡ Performance

* **still:** §R11 §PHOTO_PREWARM — take the one-time work off the first Alt+S ([#1590](https://github.com/red1oon/bim-ootb/issues/1590)) ([4876c22](https://github.com/red1oon/bim-ootb/commit/4876c2274fdf25b41088b58785055792a93e419b))

## [1.57.0](https://github.com/red1oon/bim-ootb/compare/v1.56.0...v1.57.0) (2026-08-30)


### ✨ Features

* **cpe:** §CPE_STATS_TAIL — two rounds, and only the Reveal round revolves ([#1587](https://github.com/red1oon/bim-ootb/issues/1587)) ([230459c](https://github.com/red1oon/bim-ootb/commit/230459c15bd4a3c82bcccfc92ebe7b4a559ae825))
* **cpe:** resource panel + path overview box + curve smoothing + brush-stroke gaze ([#1580](https://github.com/red1oon/bim-ootb/issues/1580)) ([9b44e04](https://github.com/red1oon/bim-ootb/commit/9b44e047f54bc5ae7d69da0d81d3153e02c92d6a))


### 🐛 Fixes

* **cpe:** §CPE_HUD_ORDER — path box above the pie, untruncate trade names ([#1584](https://github.com/red1oon/bim-ootb/issues/1584)) ([25c8adc](https://github.com/red1oon/bim-ootb/commit/25c8adc03ab2ae6aef5c05795fea3fbcf479067a))
* **cpe:** §CPE_PIE_HOLD — the pie holds the last real crew instead of vanishing ([#1586](https://github.com/red1oon/bim-ootb/issues/1586)) ([9057414](https://github.com/red1oon/bim-ootb/commit/9057414227f6b783f75e2eae406bfb1abf0db7d7))
* **render:** transparent IFC materials were given their class's opaque METAL preset ([#1585](https://github.com/red1oon/bim-ootb/issues/1585)) ([81f5e4d](https://github.com/red1oon/bim-ootb/commit/81f5e4da5fcbdb73cbbf49a025d2aa7cf67ef979))


### ⚡ Performance

* **bake:** §GLOW_BUILDUP_EARLY_OUT + §CPE_BIG_STATS revolving value cards ([#1583](https://github.com/red1oon/bim-ootb/issues/1583)) ([a977fbc](https://github.com/red1oon/bim-ootb/commit/a977fbcb124eda94326b96d206cf1285d7f3e9f2))
* **bake:** §R10 §MAXQ_FRAME_BUDGET — a baked frame costs 20 renders, not 40 ([#1588](https://github.com/red1oon/bim-ootb/issues/1588)) ([742ea66](https://github.com/red1oon/bim-ootb/commit/742ea66bd8733b251ee86a19bbefdeca602a2d01))
* **mep:** reach Hospital's batched/instanced elements, halve the cost ([#1582](https://github.com/red1oon/bim-ootb/issues/1582)) ([8df684b](https://github.com/red1oon/bim-ootb/commit/8df684b97dd9a340b11ad6490ed5ff52e4ad4648))

## [1.56.0](https://github.com/red1oon/bim-ootb/compare/v1.55.0...v1.56.0) (2026-08-29)


### ✨ Features

* **photo:** §TRIPLANAR_NORMAL — the missing third PBR map + warm cam fill ([#1579](https://github.com/red1oon/bim-ootb/issues/1579)) ([5099f74](https://github.com/red1oon/bim-ootb/commit/5099f74c539ed9593038124c4d66ea2728cf3c0f))


### 🐛 Fixes

* **merge:** merged IFC lost its geometry on save — geo fold died on a table-name mismatch ([#1578](https://github.com/red1oon/bim-ootb/issues/1578)) ([f8ddeb3](https://github.com/red1oon/bim-ootb/commit/f8ddeb395ec4bf10d6ef1f4490fd9d9979c634ad))
* **open:** meta.db+geo.db pair silently dropped one half — both the Open picker and the ([#1576](https://github.com/red1oon/bim-ootb/issues/1576)) ([141c1c5](https://github.com/red1oon/bim-ootb/commit/141c1c526cbc81eadbea8d870236135667e44d4a))

## [1.55.0](https://github.com/red1oon/bim-ootb/compare/v1.54.0...v1.55.0) (2026-08-27)


### ✨ Features

* **cpe:** §CPE_CONE_ORIENT_ADJUST — drag the POV cone to fix a bad gaze, no stick added ([#1572](https://github.com/red1oon/bim-ootb/issues/1572)) ([e02de30](https://github.com/red1oon/bim-ootb/commit/e02de3027c53bc9dce1d3718ba76101c3d8df4fd))


### 🐛 Fixes

* **4d:** §PHASE_WATERMARK_FLOOR — gate on the phase's own predecessor, not prevOnLevel ([#1571](https://github.com/red1oon/bim-ootb/issues/1571)) ([37cf48f](https://github.com/red1oon/bim-ootb/commit/37cf48f613d85473ed16ecd5c279e9ece26ae52d))
* **cpe:** §CPE_CONE_ORIENT_ADJUST — extend correction hold/decay, found+respected the rate-limiter's real ceiling ([#1573](https://github.com/red1oon/bim-ootb/issues/1573)) ([264314b](https://github.com/red1oon/bim-ootb/commit/264314b5911d1855d4cfd079f0dbb730b0e91a69))

## [1.54.0](https://github.com/red1oon/bim-ootb/compare/v1.53.0...v1.54.0) (2026-08-27)


### ✨ Features

* **4d:** §TEMPLATE_INSTANTIATE — emit the task grid FROM 4D_template.json (§S69) ([#1535](https://github.com/red1oon/bim-ootb/issues/1535)) ([beb409f](https://github.com/red1oon/bim-ootb/commit/beb409fe459a6f544af5648600d0d2e8c338fa1c))
* **4d:** §TPL_LEVEL_AXIS — task grid can use LevelDeriver, flag-gated OFF ([#1556](https://github.com/red1oon/bim-ootb/issues/1556)) ([25aa1a9](https://github.com/red1oon/bim-ootb/commit/25aa1a9b16bf7bb14a545d4dab3c51fe71e009d0))
* **4d:** §TPL_MOVIE_BINDS_BARS — bind the movie to the bars, or §S69 is a regression (§S70) ([#1536](https://github.com/red1oon/bim-ootb/issues/1536)) ([148ee76](https://github.com/red1oon/bim-ootb/commit/148ee762076d92ada579bd4675c106c8e5aa5b79))
* **4d:** Bar model — needs semantics, upward edge, geometry levels, trade ladder, granularity dial ([#1542](https://github.com/red1oon/bim-ootb/issues/1542)) ([44f42dd](https://github.com/red1oon/bim-ootb/commit/44f42ddb35e7350b5fd963604927f701d9f98686))
* **4d:** needs() edge providers for the Bar model (§3, 4D_BAR_MODEL.md) ([#1538](https://github.com/red1oon/bim-ootb/issues/1538)) ([1e6b60c](https://github.com/red1oon/bim-ootb/commit/1e6b60ccfcbdf4e60876132b7feb623ed735c863))
* **4d:** persist task grid in cache_4d_run.js + reveal-spread histogram probe ([#1558](https://github.com/red1oon/bim-ootb/issues/1558)) ([33b849f](https://github.com/red1oon/bim-ootb/commit/33b849fa8c48a60add4729c8ee3f97d89a33540f))
* **4d:** split Architecture into Envelope/Closeup, and wire production to the 4D template ([#1548](https://github.com/red1oon/bim-ootb/issues/1548)) ([6b12783](https://github.com/red1oon/bim-ootb/commit/6b127835e830687deec8456ed64213afb883894f))
* **4d:** template v1.2.0 — packed+sequential per user ruling, full band-monotonic ladder, per-gate red controls ([#1534](https://github.com/red1oon/bim-ootb/issues/1534)) ([32e5ade](https://github.com/red1oon/bim-ootb/commit/32e5adec20d346c91e44721fec70b86e2d745b87))
* **4d:** the Bar model core — one type, one stored timeline, one pass ([#1537](https://github.com/red1oon/bim-ootb/issues/1537)) ([1bba958](https://github.com/red1oon/bim-ootb/commit/1bba95808ed3a64b0119883679eed2c45e93109f))
* **4d:** the core programme template JSON — the artifact asked for months ago that never existed ([#1531](https://github.com/red1oon/bim-ootb/issues/1531)) ([7e1a5ec](https://github.com/red1oon/bim-ootb/commit/7e1a5ec4c32481fadf93e0f1b0096c546c0a5274))
* **readiness:** §LLM_BRIDGE bridge-v2 — locale-currency check on the composed prompt ([#1546](https://github.com/red1oon/bim-ootb/issues/1546)) ([7195c31](https://github.com/red1oon/bim-ootb/commit/7195c31565842cc5aa0c28d45c6943ee136b9bb7))
* **readiness:** remove draft/unadjudicated translation labeling (user directive) ([#1525](https://github.com/red1oon/bim-ootb/issues/1525)) ([4dfbffe](https://github.com/red1oon/bim-ootb/commit/4dfbffea3c3ccde9f85d31c6a21beffd351f5216))
* **readiness:** sessionStorage language persistence + French/German/Italian/Spanish ([#1522](https://github.com/red1oon/bim-ootb/issues/1522)) ([d569d60](https://github.com/red1oon/bim-ootb/commit/d569d608ea982624e10db7dd8bc270136d34873d))


### 🐛 Fixes

* **4d:** §CACHE_EVICT_ONLY_ON_QUOTA_STRICT — require the positive QuotaExceededError match before evicting ([#1564](https://github.com/red1oon/bim-ootb/issues/1564)) ([5711c9e](https://github.com/red1oon/bim-ootb/commit/5711c9eb28fd3b1dc5e79c3ee2c38fc62113a273))
* **4d:** §I.5c — stop narrowing §TPL_LAYER_ORDER's bearing relation to the wall-pool upper bound ([#1567](https://github.com/red1oon/bim-ootb/issues/1567)) ([cda73c1](https://github.com/red1oon/bim-ootb/commit/cda73c17ebf3d49f6d158348d2ffcec99d67435f))
* **4d:** §S18 — the elevation patches were never uploaded to OCI, and Duplex's would have been discarded ([#1557](https://github.com/red1oon/bim-ootb/issues/1557)) ([e63fa5d](https://github.com/red1oon/bim-ootb/commit/e63fa5d01f3adceaff6e61423bbd266a7b7a399f))
* **4d:** §STAIR_FLIGHT_GRID_VISIBILITY — give auditFloating the scheduler's support pool ([#1562](https://github.com/red1oon/bim-ootb/issues/1562)) ([afb61d7](https://github.com/red1oon/bim-ootb/commit/afb61d71efe7f565fc512c177079b32bff6af8b1))
* **4d:** §STOREY_DATUM_FLOOR + §STOREY_ROW_EMIT — the injected storey datum is the FLOOR, and every walked storey gets a row ([#1552](https://github.com/red1oon/bim-ootb/issues/1552)) ([8b432a8](https://github.com/red1oon/bim-ootb/commit/8b432a82704c51579de97d4803263abe5106dee6))
* **4d:** §TPL_MODEL — both branches on one stream, and stop the witness muting the failure one ([#1561](https://github.com/red1oon/bim-ootb/issues/1561)) ([bc9ae84](https://github.com/red1oon/bim-ootb/commit/bc9ae844d346c6b892f9129a1f1e865e20746d99))
* **4d:** §TPL_MODEL — name which model ran, precache the template, and make the edit witness judge the canonical one ([#1553](https://github.com/red1oon/bim-ootb/issues/1553)) ([f38175d](https://github.com/red1oon/bim-ootb/commit/f38175d7067aabecfc58d00630476036f5052c50))
* **4d:** §ZONE_WINDOW_COVERS_WORK — a zone's window must fit its own members' work (5/135 → 0/135) ([#1529](https://github.com/red1oon/bim-ootb/issues/1529)) ([9eac609](https://github.com/red1oon/bim-ootb/commit/9eac609d46761e1f801915ce6f83076f55a7fd8a))
* **4d:** 4D_template v1.1.0 + the crew cap must bind the FINAL times (§S67) ([#1533](https://github.com/red1oon/bim-ootb/issues/1533)) ([1e14b1d](https://github.com/red1oon/bim-ootb/commit/1e14b1dc3f096f29a50b07d4a2b0b3c44b5fb285))
* **4d:** a Gantt bar IS its task — stop deriving the bar's span from its member elements (§S65 STAGE 3) ([#1528](https://github.com/red1oon/bim-ootb/issues/1528)) ([0267b20](https://github.com/red1oon/bim-ootb/commit/0267b209f32b66c4ddff6f1138248619c2114ede))
* **4d:** bind every element's kernel_ops write to its real task window — make the "two clocks" bug class structurally impossible ([#1520](https://github.com/red1oon/bim-ootb/issues/1520)) ([ae0e102](https://github.com/red1oon/bim-ootb/commit/ae0e102a8e08e33d850af2c47b76c5a86ef1732f))
* **4d:** needs() is ANY-OF and ALL-OF, not one flat list ([#1540](https://github.com/red1oon/bim-ootb/issues/1540)) ([fcaef11](https://github.com/red1oon/bim-ootb/commit/fcaef1104378bb613511509a1b85ce46d7a4c744))
* **4d:** replace element-window hard clamp with a per-task proportional rescale — v1 broke distribution, found live within the hour ([#1523](https://github.com/red1oon/bim-ootb/issues/1523)) ([77a6b2b](https://github.com/red1oon/bim-ootb/commit/77a6b2ba53cc0e04a8225974e18b8e4114f26929))
* **4d:** Terminal §META_TRANSFORM_REPAIR v2 — regenerate against real ground truth ([#1566](https://github.com/red1oon/bim-ootb/issues/1566)) ([a2e582b](https://github.com/red1oon/bim-ootb/commit/a2e582bfa2ce7d4d524c6de691b30b1bdfd3a66c))
* **4d:** the preset template itself — six §TPL_ZERO_MINUTE defects + the roof/MEP order (§S65 STAGE 2) ([#1527](https://github.com/red1oon/bim-ootb/issues/1527)) ([c30a21c](https://github.com/red1oon/bim-ootb/commit/c30a21c836aecc90a56366ba96ba3426caabd010))
* **4d:** the TM persist data-loss — our own LRU evictor deleted the user's edit ([#1555](https://github.com/red1oon/bim-ootb/issues/1555)) ([1d968aa](https://github.com/red1oon/bim-ootb/commit/1d968aab1a7b08bb92530c244fcb8f8633429d3a))
* **4d:** TPL_LAYER_ORDER — support order inside a task, with a self-check that fails on a no-op ([#1549](https://github.com/red1oon/bim-ootb/issues/1549)) ([1ca464c](https://github.com/red1oon/bim-ootb/commit/1ca464cee0333dba24f7ade04da33b694af8dba6))
* **4d:** X-ray-off restore falls back to real per-material opacity (Clinic glass-loss root cause) ([#1565](https://github.com/red1oon/bim-ootb/issues/1565)) ([0d4ad58](https://github.com/red1oon/bim-ootb/commit/0d4ad58081779d9eb6b400043ea0ae6de42af4de))
* **cpe:** §CPE_BUILDUP_ONSET_BLEND — buildup no longer bursts in the first film seconds ([#1570](https://github.com/red1oon/bim-ootb/issues/1570)) ([83638cf](https://github.com/red1oon/bim-ootb/commit/83638cf989828d6e87697d886112ab8fb9159f4a))
* **deploy:** bump sw.js CACHE_VERSION for [#1520](https://github.com/red1oon/bim-ootb/issues/1520) — the element-window-clamp fix never reached existing users ([#1521](https://github.com/red1oon/bim-ootb/issues/1521)) ([4c0865f](https://github.com/red1oon/bim-ootb/commit/4c0865f149281905f3a20409b4135c3b5ad6ef29))
* **deploy:** bump sw.js CACHE_VERSION for [#1523](https://github.com/red1oon/bim-ootb/issues/1523) — same gap repeated, caught immediately this time ([#1524](https://github.com/red1oon/bim-ootb/issues/1524)) ([ef210cf](https://github.com/red1oon/bim-ootb/commit/ef210cf3d12ab27901e8bd4d80d3de4c6d55b7f1))
* **readiness:** .btn.sec near-invisible in both light AND dark mode ([#1544](https://github.com/red1oon/bim-ootb/issues/1544)) ([415c1b1](https://github.com/red1oon/bim-ootb/commit/415c1b15cbc530a3fef92f07e5aad20d24a10ed6))
* **readiness:** 3 readability edits from user review, propagate to 6 language packs ([#1541](https://github.com/red1oon/bim-ootb/issues/1541)) ([303fd5e](https://github.com/red1oon/bim-ootb/commit/303fd5eca9a91f79c6f0ca7855c9c935ee23d745))
* **readiness:** task B whitespace in composePrompt() locale line ([#1547](https://github.com/red1oon/bim-ootb/issues/1547)) ([98a8605](https://github.com/red1oon/bim-ootb/commit/98a8605a4a93d06bcb10a52cc533720fb981b9d9))
* **readiness:** wire why.html figure captions and assess.html context selects to i18n ([#1518](https://github.com/red1oon/bim-ootb/issues/1518)) ([e2654e9](https://github.com/red1oon/bim-ootb/commit/e2654e950813f1c79f48d5a47f5b80505dc94c9d))


### ⚡ Performance

* **cinema:** §R10 — MaxQ bake skips the lens-quad rebuild when nothing changed ([#1559](https://github.com/red1oon/bim-ootb/issues/1559)) ([676a71b](https://github.com/red1oon/bim-ootb/commit/676a71bd7e02a6cdc42c2ee0a73a81679fc23a1b))

## [1.53.0](https://github.com/red1oon/bim-ootb/compare/v1.52.0...v1.53.0) (2026-08-25)


### ✨ Features

* **readiness:** §HANDOVER — the visitor leaves holding their own model, as SQLite ([#1506](https://github.com/red1oon/bim-ootb/issues/1506)) ([9736932](https://github.com/red1oon/bim-ootb/commit/9736932fe5b26798700c59ba9aa85fbd895ae344))
* **readiness:** §LANGUAGE_I18N_FULLTOOLKIT — extend ar/ms translation to the whole toolkit ([#1515](https://github.com/red1oon/bim-ootb/issues/1515)) ([74406e3](https://github.com/red1oon/bim-ootb/commit/74406e340a807bd989003a362c16089f3c9bc561))
* **readiness:** §TRACKB — step 9 reads a real IFC and measures it, in the browser ([#1502](https://github.com/red1oon/bim-ootb/issues/1502)) ([31302d6](https://github.com/red1oon/bim-ootb/commit/31302d6759aa25976b854c685af1410e4e4c5edf))
* **tm:** §TM_P6_FOLD — retire the Schedule Editor tab, fold P6/MSP interop + Diff into the TM panel ([#1509](https://github.com/red1oon/bim-ootb/issues/1509)) ([a515081](https://github.com/red1oon/bim-ootb/commit/a5150816e8a03b017829ef0911aed591824a1057))
* **tm:** Office snapshot — TM state leaves the browser as PNG + deep-link (Copy Image / Copy Link) ([#1503](https://github.com/red1oon/bim-ootb/issues/1503)) ([01baea8](https://github.com/red1oon/bim-ootb/commit/01baea8f9aac13fb124cd3449d0f64309154a848))
* **tm:** silent refusals get tips; a thrown edit recovers + offers closing other panels ([#1500](https://github.com/red1oon/bim-ootb/issues/1500)) ([b66a1f7](https://github.com/red1oon/bim-ootb/commit/b66a1f7605ab24fb0b8b2611cdd2ca6cdcff5099))
* **witness:** add witness_kit — reusable schema+invariant+redControl builder for authoring new witnesses ([#1511](https://github.com/red1oon/bim-ootb/issues/1511)) ([5c73a5d](https://github.com/red1oon/bim-ootb/commit/5c73a5dd120c8c17d4040e120cd9ce5a3b0a7e4b))


### 🐛 Fixes

* **readiness:** a real build stamp, and the page tells you when your tab is stale ([#1507](https://github.com/red1oon/bim-ootb/issues/1507)) ([b8886fa](https://github.com/red1oon/bim-ootb/commit/b8886fa99a3bdb2c3de7958deb341eb1b5aeb72c))
* **tm:** Alt+C bake loads the schedule silently, never opens the TM panel ([#1510](https://github.com/red1oon/bim-ootb/issues/1510)) ([4ceae54](https://github.com/red1oon/bim-ootb/commit/4ceae549df9c51a8e8e7152e5575e2e229758f70))
* **tm:** Alt+C bake never generates a building's first-ever 4D schedule ([#1514](https://github.com/red1oon/bim-ootb/issues/1514)) ([a324133](https://github.com/red1oon/bim-ootb/commit/a3241330cc63159f0c369a1e56a74a93c9b30e01))


### 📝 Documentation

* **readiness:** §REGISTER_SYNC — publish the related work that was read but never shipped ([#1508](https://github.com/red1oon/bim-ootb/issues/1508)) ([4201628](https://github.com/red1oon/bim-ootb/commit/4201628a6e97f2ec01c418a4f08896d438229779))
* **readiness:** §STORY — "can anyone else actually open your model?", and stop claiming a file is read ([#1501](https://github.com/red1oon/bim-ootb/issues/1501)) ([77ddd16](https://github.com/red1oon/bim-ootb/commit/77ddd16c82832aeb21b457c2b6777de6a42e7eff))
* **witness-kit:** add JSDoc to Witness() builder and its chained methods ([#1512](https://github.com/red1oon/bim-ootb/issues/1512)) ([1bc3aa7](https://github.com/red1oon/bim-ootb/commit/1bc3aa7fc5d24fb1fa135372cc0236c85365f6f5))

## [1.52.0](https://github.com/red1oon/bim-ootb/compare/v1.51.0...v1.52.0) (2026-08-24)


### ✨ Features

* **4d:** §GANTT_CPM_LEGEND — a key for the float rail, in the drawer's own lock bar ([#1491](https://github.com/red1oon/bim-ootb/issues/1491)) ([705a48c](https://github.com/red1oon/bim-ootb/commit/705a48c6dac5b70b4663e7a84cd838c16be78935))
* **erp:** wire record-level access gate into commitCrud (T-0 item 4) ([#1499](https://github.com/red1oon/bim-ootb/issues/1499)) ([b386436](https://github.com/red1oon/bim-ootb/commit/b386436dd9ade4389c7798e657c7584ad37fbaa5))
* **gantt:** §GANTT_RESCHEDULE_ASAP — explicit ⏪ Pull Back (reschedule as early as possible) ([#1498](https://github.com/red1oon/bim-ootb/issues/1498)) ([5aca269](https://github.com/red1oon/bim-ootb/commit/5aca26978326cf1d339e9505e739990af83a83aa))
* **readiness:** §LANGUAGE_I18N — Malay and Arabic instrument packs, shipped as labelled drafts ([#1497](https://github.com/red1oon/bim-ootb/issues/1497)) ([d064960](https://github.com/red1oon/bim-ootb/commit/d064960420291a2e06385c2c7c078a0c8a9489d9))
* **readiness:** §LLM_BRIDGE — the guided conversation, run in the practitioner's own AI ([#1485](https://github.com/red1oon/bim-ootb/issues/1485)) ([bc17bb6](https://github.com/red1oon/bim-ootb/commit/bc17bb613c5030e5dd983dadf128fa75c4be75bb))


### 🐛 Fixes

* **4d:** §S22_EPOCH_FIX for E7 — the typed properties panel was writing 1970 dates ([#1482](https://github.com/red1oon/bim-ootb/issues/1482)) ([daf382e](https://github.com/red1oon/bim-ootb/commit/daf382e8200773caaf7d166938728088ac3afa53))
* **4d:** §S78 — split-mode Gantt edits now persist under the key the reload reads ([#1494](https://github.com/red1oon/bim-ootb/issues/1494)) ([408d9d1](https://github.com/red1oon/bim-ootb/commit/408d9d175aef5d2e8fe5f506768c7ad3bd5bab91))
* **4d:** the CPM float rail was painted over — draw it after the frames ([#1486](https://github.com/red1oon/bim-ootb/issues/1486)) ([ff8b5ee](https://github.com/red1oon/bim-ootb/commit/ff8b5ee7ba480007e2bfeba598545901f04137fd))
* **erp-seed:** bake AD_Form (49) + ad_val_rule (332) into ad_seed.db additively ([#1496](https://github.com/red1oon/bim-ootb/issues/1496)) ([0b28347](https://github.com/red1oon/bim-ootb/commit/0b283472a2c69755d31b4122c923cd1c0b5223c6))
* **erp:** ERP_PROJECT_REVIEW.md §2.1 — ship ad_access.js live, idmp_session.js delegates ([#1495](https://github.com/red1oon/bim-ootb/issues/1495)) ([e7fc1a9](https://github.com/red1oon/bim-ootb/commit/e7fc1a9adaeec547d9add0a488fb70afd04f4238))
* **viewer:** §S76 — cacheKey K3 no-leading-slash gap closed; Hospital persistence probe finds a real split-mode P0 ([#1492](https://github.com/red1oon/bim-ootb/issues/1492)) ([166059a](https://github.com/red1oon/bim-ootb/commit/166059a9066e57ad6218caef581c4fe1ea15f5fe))


### 📝 Documentation

* **readiness:** §CONFORMANCE — consent, recommendation categories, scholarly identity, Limitations ([#1481](https://github.com/red1oon/bim-ootb/issues/1481)) ([d83f29d](https://github.com/red1oon/bim-ootb/commit/d83f29dad6565957d26c531df99db8dd3a62a059))
* **readiness:** §DIFFERS — "How this differs from other assessments", and the prior art that constrains it ([#1490](https://github.com/red1oon/bim-ootb/issues/1490)) ([f883f3e](https://github.com/red1oon/bim-ootb/commit/f883f3ecf4d7a906b77314db0dd896ea31a84a21))


### ♻️ Refactors

* **erp:** §S60 — physically split crud_overlay.js's pure CORE into crud_core.js ([#1487](https://github.com/red1oon/bim-ootb/issues/1487)) ([a03b7d7](https://github.com/red1oon/bim-ootb/commit/a03b7d77e8ccf15218e0976cab3195948a810cd2))
* **viewer:** §S59 — extract navigate_find.js's ERP-push block into find_erp_push.js ([#1489](https://github.com/red1oon/bim-ootb/issues/1489)) ([63aab47](https://github.com/red1oon/bim-ootb/commit/63aab4761a5fff1de83e8b1cc109732b835a1b5a))

## [1.51.0](https://github.com/red1oon/bim-ootb/compare/v1.50.0...v1.51.0) (2026-08-23)


### ✨ Features

* **4d:** §GANTT_CPM_ANNOTATE — drag → CPM annotate (float + critical path), never a re-solve ([#1475](https://github.com/red1oon/bim-ootb/issues/1475)) ([980982e](https://github.com/red1oon/bim-ootb/commit/980982ef56bd2ef27817af87fa389e096a2b8942))
* **readiness:** synopsis becomes the front door, assessment moves to assess.html ([#1462](https://github.com/red1oon/bim-ootb/issues/1462)) ([bf5ac0e](https://github.com/red1oon/bim-ootb/commit/bf5ac0e40c96324be33196b4756cf78034ea2029))


### 🐛 Fixes

* **4d:** §GANTT_EDIT_PERSIST — Gantt edits survive a reload, and persistDb writes the slot the loader reads ([#1479](https://github.com/red1oon/bim-ootb/issues/1479)) ([4ee5a7d](https://github.com/red1oon/bim-ootb/commit/4ee5a7de4a8db26713080d712f5688d523032182))
* **4d:** §GANTT_RETIME_RESYNC — two edit paths re-timed the model and never resynced the canvas ([#1474](https://github.com/red1oon/bim-ootb/issues/1474)) ([dcb8042](https://github.com/red1oon/bim-ootb/commit/dcb8042dd810e8ffc747615536439c3481a882fd))
* **4d:** §S64 — auditFloating disagreed with the gate it claims to mirror; fleet floating 462 → 362 ([#1472](https://github.com/red1oon/bim-ootb/issues/1472)) ([d29acf0](https://github.com/red1oon/bim-ootb/commit/d29acf03b1136d55896b419fa027d7ae4a46a5e7))
* **4d:** §TM_BAKE_LOCK — one shared refusal, and all 8 edit paths call it (was 2) ([#1477](https://github.com/red1oon/bim-ootb/issues/1477)) ([282769c](https://github.com/red1oon/bim-ootb/commit/282769c60abdb3e3850aff7b0034d9478107d9c1))


### 📝 Documentation

* **readiness:** §ANCHORS — verify the 20 criteria anchors; correct 4 labels and the Dubai footnote ([#1476](https://github.com/red1oon/bim-ootb/issues/1476)) ([89ad90f](https://github.com/red1oon/bim-ootb/commit/89ad90f13cba5ed37787902b09034e7193ea56c1))
* **readiness:** §SOURCES — publish the source register as a page, and link every criterion to its clause ([#1478](https://github.com/red1oon/bim-ootb/issues/1478)) ([11fc185](https://github.com/red1oon/bim-ootb/commit/11fc185d27df95973fbbeb2e22b6ebc5675846f0))
* **readiness:** cite the UAE claim — Dubai mandates BIM, the UAE does not ([#1473](https://github.com/red1oon/bim-ootb/issues/1473)) ([3b5a3e9](https://github.com/red1oon/bim-ootb/commit/3b5a3e9b25e65f6d3b0fb845c01e186e704ccfc4))
* **readiness:** decode literal quote escapes in faq.html, and call the output a report ([#1469](https://github.com/red1oon/bim-ootb/issues/1469)) ([535a0e6](https://github.com/red1oon/bim-ootb/commit/535a0e6304be97f01d4a1f1b56ddfacf8c01f2ef))
* **readiness:** drop the repeated project title from the front page ([#1465](https://github.com/red1oon/bim-ootb/issues/1465)) ([9caea51](https://github.com/red1oon/bim-ootb/commit/9caea510995b0ecec02629c922cc1b196f8c9380))
* **readiness:** footnote every definition and mandate claim to a verified source ([#1471](https://github.com/red1oon/bim-ootb/issues/1471)) ([f073c7c](https://github.com/red1oon/bim-ootb/commit/f073c7c18ae15428641c3a20dc863dcc54930682))
* **readiness:** restore the front-page title, shortened (relands [#1466](https://github.com/red1oon/bim-ootb/issues/1466) over [#1465](https://github.com/red1oon/bim-ootb/issues/1465)) ([#1467](https://github.com/red1oon/bim-ootb/issues/1467)) ([6ec0dcc](https://github.com/red1oon/bim-ootb/commit/6ec0dcc6debb93bc18fdf0a1b1fcd029dc272eec))
* **readiness:** tone pass — professional academic register across four pages ([#1468](https://github.com/red1oon/bim-ootb/issues/1468)) ([9731ce9](https://github.com/red1oon/bim-ootb/commit/9731ce9bde8a98da2ef07508a419ae0f8e0ade9c))

## [1.50.0](https://github.com/red1oon/bim-ootb/compare/v1.49.2...v1.50.0) (2026-08-22)


### ✨ Features

* **4d:** §S50 cell-grain schedule — (location, trade) ordering with per-building gate, graph engine retired where data supports it ([#1442](https://github.com/red1oon/bim-ootb/issues/1442)) ([eb832c1](https://github.com/red1oon/bim-ootb/commit/eb832c14fedc4983fc445853c649da5108743a81))
* **4d:** §S51 — the Gantt reads the cell schedule (item d, drawer half) + the accepted-residue composition profile ([#1444](https://github.com/red1oon/bim-ootb/issues/1444)) ([81cdf27](https://github.com/red1oon/bim-ootb/commit/81cdf271558c538d27107cdc85e0f2c03556e9b9))
* **4d:** §S55 witness — authored task identity vs the §S51 cell grain, measured ([#1448](https://github.com/red1oon/bim-ootb/issues/1448)) ([cab9ad5](https://github.com/red1oon/bim-ootb/commit/cab9ad5f4da560a297b98d3f807d9f393553f9bb))
* **4d:** §S58 observability — the log lines that would have caught things ([#1449](https://github.com/red1oon/bim-ootb/issues/1449)) ([7b99405](https://github.com/red1oon/bim-ootb/commit/7b99405d80cc7ec94f03e71526ddeca49bcbedc8))
* **4d:** the Gantt refuses edits while the film is recording (§TM_BAKE_LOCK, §S56) ([#1460](https://github.com/red1oon/bim-ootb/issues/1460)) ([06084f9](https://github.com/red1oon/bim-ootb/commit/06084f982417283021d1a938f07449c70da20d0b))
* **readiness:** "Read more" explainer page, and wire the ? button to it ([#1451](https://github.com/red1oon/bim-ootb/issues/1451)) ([af6b168](https://github.com/red1oon/bim-ootb/commit/af6b16878b65425212acdb891301f05ab1a01b4e))
* **readiness:** OpenBIM Readiness Assessment Toolkit — UI mockup for review ([#1450](https://github.com/red1oon/bim-ootb/issues/1450)) ([a98b62c](https://github.com/red1oon/bim-ootb/commit/a98b62cf4938e555e0b5d824ce6de7a6d1f4053c))
* **readiness:** publish the research proposal in full, declarations, and plain answers ([#1461](https://github.com/red1oon/bim-ootb/issues/1461)) ([2c03a31](https://github.com/red1oon/bim-ootb/commit/2c03a317824bf5e22dcbef8d80a5bd6c1c1f38ef))


### 🐛 Fixes

* **4d:** the ERP-twin loaders never guess a building (§S54, item F2) ([#1447](https://github.com/red1oon/bim-ootb/issues/1447)) ([6dab2d1](https://github.com/red1oon/bim-ootb/commit/6dab2d1ab9282ce411258da00168e0d515e91263))
* re-land the two follow-up commits that [#1452](https://github.com/red1oon/bim-ootb/issues/1452)/[#1453](https://github.com/red1oon/bim-ootb/issues/1453) squash-merges orphaned ([#1454](https://github.com/red1oon/bim-ootb/issues/1454)) ([2d60bdc](https://github.com/red1oon/bim-ootb/commit/2d60bdc5f49bde8b155a156b52705035b03ba39a))


### 📝 Documentation

* **4d:** code-side pointers for the midair judge divergence (ref §S58.5), with the measurement ([#1457](https://github.com/red1oon/bim-ootb/issues/1457)) ([db591fb](https://github.com/red1oon/bim-ootb/commit/db591fbde168864d33e977e8ac73334b31c9ad99))
* **readiness:** adopt the funded proposal's language across both pages ([#1456](https://github.com/red1oon/bim-ootb/issues/1456)) ([f08d16b](https://github.com/red1oon/bim-ootb/commit/f08d16ba372f7abc63a9a3e3d8d3e04872dfe725))


### ♻️ Refactors

* **4d:** extract the Gantt bar model out of time_machine.js (§S53, item F3) ([#1446](https://github.com/red1oon/bim-ootb/issues/1446)) ([a0885e2](https://github.com/red1oon/bim-ootb/commit/a0885e2010e1b3f65a8db9c074da40cc2e647a7e))
* **4d:** extract the support-order physics into viewer/support_sweep.js (§S58) ([#1455](https://github.com/red1oon/bim-ootb/issues/1455)) ([876face](https://github.com/red1oon/bim-ootb/commit/876face1a0a8d1a49445081119fbd7c3c5e42e63))
* **4d:** extract the zone-index builder into viewer/zone_index.js (§S62), retiring a dead witness ([#1459](https://github.com/red1oon/bim-ootb/issues/1459)) ([90573ce](https://github.com/red1oon/bim-ootb/commit/90573ce5ce72f28faada975d903f526bbee75159))

## [1.49.2](https://github.com/red1oon/bim-ootb/compare/v1.49.1...v1.49.2) (2026-08-20)


### 🐛 Fixes

* **4d:** §S26.2 — a support must be structure, not any lower touching box (float −27% to −81%, 7/7) ([#1439](https://github.com/red1oon/bim-ootb/issues/1439)) ([#1440](https://github.com/red1oon/bim-ootb/issues/1440)) ([9db62a6](https://github.com/red1oon/bim-ootb/commit/9db62a6fb592b24761ee92b69402ae4651f72780))
* **4d:** W-MZ DB resolution is a RULE, not a dict — and re-lock W-MZ-8/W-MZ-4 with the cause named ([#1438](https://github.com/red1oon/bim-ootb/issues/1438)) ([b81f646](https://github.com/red1oon/bim-ootb/commit/b81f6466707ddac0c96b44632d9cb7ef15ee844a))

## [1.49.1](https://github.com/red1oon/bim-ootb/compare/v1.49.0...v1.49.1) (2026-08-18)


### 🐛 Fixes

* **4d:** designatedSupport() never hangs a grounded element on carrier-above + directional floating judge ([#1435](https://github.com/red1oon/bim-ootb/issues/1435)) ([6a395ca](https://github.com/red1oon/bim-ootb/commit/6a395ca58ed5f98759e868ddfaea8ba6a7beb50d))

## [1.49.0](https://github.com/red1oon/bim-ootb/compare/v1.48.0...v1.49.0) (2026-08-17)


### ✨ Features

* **4d:** ScheduleEngine — single-source schedule class (4D_GANTT_TM_REFACTOR.md stage 1) ([#1431](https://github.com/red1oon/bim-ootb/issues/1431)) ([07d6744](https://github.com/red1oon/bim-ootb/commit/07d6744f6d9094d97545151f097b7d5333c99791))


### 🐛 Fixes

* **4d:** §S15/S16 — activation memory probe + retire the STOREY_PHASE_TABLE landmine ([#1422](https://github.com/red1oon/bim-ootb/issues/1422)) ([9a56be9](https://github.com/red1oon/bim-ootb/commit/9a56be9863601bf328000874bebefcc18e9f6895))
* **4d:** §S18 Part B — viewer-side storey-band merge from EXTRACTED Elevation ([#1424](https://github.com/red1oon/bim-ootb/issues/1424)) ([2535355](https://github.com/red1oon/bim-ootb/commit/25353559438d6931b9a14ba77c3020c1da3d310d))
* **4d:** §S19 Part B — resolve E5, comment-only (already retired by S6) ([#1425](https://github.com/red1oon/bim-ootb/issues/1425)) ([7674940](https://github.com/red1oon/bim-ootb/commit/76749401ee367ce7a9303019282469e85796a6de))
* **4d:** §S20 Part A — redesign dead-pipeline witnesses against the live CPM path ([#1426](https://github.com/red1oon/bim-ootb/issues/1426)) ([3a1a90e](https://github.com/red1oon/bim-ootb/commit/3a1a90e7ec5363f90e7617d85aba652180f26471))
* **4d:** §S20 Part B — delete the dead legacy display-repair pipeline ([#1430](https://github.com/red1oon/bim-ootb/issues/1430)) ([8f8d3de](https://github.com/red1oon/bim-ootb/commit/8f8d3de087fca951892c257de7971649d21b8470))
* **4d:** §S21 — real IfcBuildingStorey.Elevation + IfcBuilding parentage patch (Hospital) ([#1428](https://github.com/red1oon/bim-ootb/issues/1428)) ([c722124](https://github.com/red1oon/bim-ootb/commit/c7221244b62a6e7f4c62e38cf03c2df8a281ea1c))
* **4d:** §S21 — real IfcBuildingStorey.Elevation + IfcBuilding parentage patch (Terminal) ([#1427](https://github.com/red1oon/bim-ootb/issues/1427)) ([c497c22](https://github.com/red1oon/bim-ootb/commit/c497c22ef0745ed3fe1abd490143c9539dce2cc2))
* **4d:** §S22 — Gantt drag-later clock mismatch left elements invisible after scrub (bim-compiler #S22) ([#1429](https://github.com/red1oon/bim-ootb/issues/1429)) ([21b574b](https://github.com/red1oon/bim-ootb/commit/21b574b80c157aaf0f8de834991e39c85cc79e50))
* **4d:** buildGanttTasks() bar-span rule — Tukey fence, no n=20 cliff (4D_GANTT_TM_REFACTOR.md stage 2) ([#1432](https://github.com/red1oon/bim-ootb/issues/1432)) ([dd3a746](https://github.com/red1oon/bim-ootb/commit/dd3a746ddb4bd1de079ca78afe35ed46dcbb1410))
* **4d:** computeDays()'s Gantt axis-end — Tukey fence, the axis's own near-duplicate cliff (4D_GANTT_TM_REFACTOR.md) ([#1433](https://github.com/red1oon/bim-ootb/issues/1433)) ([035561e](https://github.com/red1oon/bim-ootb/commit/035561efc6f451aea653a467b544214cd6d9204a))
* **4d:** E3 gate no longer exempts stragglers from their own phase's completion (4D_GANTT_TM_REFACTOR.md) ([#1434](https://github.com/red1oon/bim-ootb/issues/1434)) ([5ea6fcf](https://github.com/red1oon/bim-ootb/commit/5ea6fcf616f9e1d030d9d015d00496df65b9a730))

## [1.48.0](https://github.com/red1oon/bim-ootb/compare/v1.47.0...v1.48.0) (2026-08-17)


### ✨ Features

* **4d:** §CPM_DISPLAY — CPM authors the display timeline; needle==appearance, floating 0 ([#1398](https://github.com/red1oon/bim-ootb/issues/1398)) ([50190e0](https://github.com/red1oon/bim-ootb/commit/50190e0011164484d5fc2e9bfeacbe070abb297b))
* **4d:** §CPM_SPEC stages 1-3 — side-by-side CPM module, fleet floating 0/7 buildings ([#1396](https://github.com/red1oon/bim-ootb/issues/1396)) ([a5de597](https://github.com/red1oon/bim-ootb/commit/a5de597b74594a641ad9902753a4981775bb7350))
* **4d:** §GROUNDWORK_SLAB (S9) — grade slabs+beams are Substructure; frame beams &lt;2d 16→0 engine-side ([#1410](https://github.com/red1oon/bim-ootb/issues/1410)) ([d631834](https://github.com/red1oon/bim-ootb/commit/d6318347fcec8e82690498e623d4c1ad555ae476))
* **4d:** §S12 — fleet-wide split-pair audit + one generic repair generator (fleet now corrupt=0) ([#1417](https://github.com/red1oon/bim-ootb/issues/1417)) ([3ccf13d](https://github.com/red1oon/bim-ootb/commit/3ccf13d2ed52279508ecaa9a825db6df0eed293b))
* **4d:** §S13 — storey-ladder audit, the measured cause of the Clinic bake report ([#1419](https://github.com/red1oon/bim-ootb/issues/1419)) ([4b7f5a9](https://github.com/red1oon/bim-ootb/commit/4b7f5a9a81c7d0fc5e300d88bab8df1581bda4ff))
* **4d:** §S6_CREW_PASS — crew-aware CPM forward pass (serial SGS), §CREW_FEASIBILITY+§CREW_SPREAD_FLOOR fleet gates ([#1406](https://github.com/red1oon/bim-ootb/issues/1406)) ([382105f](https://github.com/red1oon/bim-ootb/commit/382105f54d1ac842572e4319585346f03df3cd62))
* **cache:** §R6a cache revalidation — cachedFetch no longer trusts a hit forever ([#1418](https://github.com/red1oon/bim-ootb/issues/1418)) ([d9a9201](https://github.com/red1oon/bim-ootb/commit/d9a920170b54e45211a195411848d9e432f69519))
* **photo:** §MIRROR_ROOM_PROBE — Alt+S glossy/metal materials reflect the real scene, not just sky ([#1407](https://github.com/red1oon/bim-ootb/issues/1407)) ([6b0c559](https://github.com/red1oon/bim-ootb/commit/6b0c55995879be1ed7d7087a70680bc51558ed58))
* **photo:** §MIRROR_TRUE_REFLECT + §TRIPLANAR_MEP_GAPS — mirrors reflect the real room, MEP inline devices get real texture ([#1409](https://github.com/red1oon/bim-ootb/issues/1409)) ([6a0f89a](https://github.com/red1oon/bim-ootb/commit/6a0f89a0e58bccab58b5c17d6ef08bb6c9568c52))


### 🐛 Fixes

* **4d:** §S1_BAND_RANK — E4 storey hammocks + straggler group-key use 3m z-bands, not storey names ([#1401](https://github.com/red1oon/bim-ootb/issues/1401)) ([7b4c621](https://github.com/red1oon/bim-ootb/commit/7b4c62142d6a427511cb7369e85958dbdf677569))
* **4d:** §S10_META_TRANSFORM_REPAIR — Terminal_meta.db per-element rebase corruption patched (2,074 rows), live world = probe world ([#1412](https://github.com/red1oon/bim-ootb/issues/1412)) ([cafff10](https://github.com/red1oon/bim-ootb/commit/cafff1094e7d060afe16da733b231c3d8ec543b7))
* **4d:** §S11 — LTU_AHouse_meta.db transform corruption repaired (33,524 rows), live world = probe world ([#1416](https://github.com/red1oon/bim-ootb/issues/1416)) ([cc7493c](https://github.com/red1oon/bim-ootb/commit/cc7493c0da5e2909256d6ecc078f8c291f0d4073))
* **4d:** §S2_TUKEY_ENVELOPE — task bars = classification-free robust envelope, not straggler min/max ([#1402](https://github.com/red1oon/bim-ootb/issues/1402)) ([26595a2](https://github.com/red1oon/bim-ootb/commit/26595a2d00c23a1c7c653dd01c81b0d56b5ad739))
* **4d:** §S7_OUTLIER_DELTA — Gantt drag no longer collapses/inverts outside-window outlier ops ([#1408](https://github.com/red1oon/bim-ootb/issues/1408)) ([63ba9fa](https://github.com/red1oon/bim-ootb/commit/63ba9fab7790a8fcb9d087d6c50d37419c03a023))
* **4d:** §ZONE_WINDOW_DAGWINS_CLIP — task bars = non-straggler envelopes; live Hospital schedule readable ([#1399](https://github.com/red1oon/bim-ootb/issues/1399)) ([40d5a4e](https://github.com/red1oon/bim-ootb/commit/40d5a4ebce47ef89ea7872e39394c0df32ac4589))
* **photo:** mirror metalness — roughness fix alone wasn't enough ([#1415](https://github.com/red1oon/bim-ootb/issues/1415)) ([663648f](https://github.com/red1oon/bim-ootb/commit/663648f428e2a3f5f7ed410070140612176c78da))


### ⚡ Performance

* **4d:** §S4_RAW_SCHEDULE_REUSE — skip injectGantt's redundant computeSchedule call; measured floor ([#1404](https://github.com/red1oon/bim-ootb/issues/1404)) ([8209650](https://github.com/red1oon/bim-ootb/commit/8209650fe8898a36a6d72bc232da4630024e41a4))

## [1.47.0](https://github.com/red1oon/bim-ootb/compare/v1.46.0...v1.47.0) (2026-08-16)


### ✨ Features

* **ground:** §GROUND_DETAIL — normal+roughness maps, fine detail multiply, anti-tiling blotch ([#1388](https://github.com/red1oon/bim-ootb/issues/1388)) ([4ef1755](https://github.com/red1oon/bim-ootb/commit/4ef1755e4ea030ccc39692715fcf5a323e676cca))


### 🐛 Fixes

* **4d:** §CJP_DAY_ROUNDING_TOL — chase-to-zero thread 2, fleet floating 265 -&gt; 133 (-49.8%) ([#1395](https://github.com/red1oon/bim-ootb/issues/1395)) ([0ee2ca0](https://github.com/red1oon/bim-ootb/commit/0ee2ca02440b3df7fd0ebd079b7bc2b66c5c2d7d))
* **4d:** §CROSSTASK_JUDGE_PARITY — window-bounded judge-rule repair after _ogSupportSweep, captured floating 3090 -&gt; 656 across 7 buildings ([#1387](https://github.com/red1oon/bim-ootb/issues/1387)) ([7f02b31](https://github.com/red1oon/bim-ootb/commit/7f02b31d1c533ff9152b55d898cb7ba876c9067b))
* **4d:** §GANTT_GAP_CLAMP_SPREAD — spread elements evenly within their Gantt bar without breaking window fidelity ([#1377](https://github.com/red1oon/bim-ootb/issues/1377)) ([4b052b8](https://github.com/red1oon/bim-ootb/commit/4b052b80b8f3a074512a0e848240e83b05ea0166))
* **4d:** §GANTT_TASK_WINDOW_FIDELITY — place captured elements within their OWN task's window, not a global rescale ([#1368](https://github.com/red1oon/bim-ootb/issues/1368)) ([ff12293](https://github.com/red1oon/bim-ootb/commit/ff12293fb1bd03f4763c233d5235904ae750cb36))
* **4d:** §OG_HANG_BAND — widen _ogSupportSweep's hang-repair radius 0.5m-&gt;9.5m ([#1375](https://github.com/red1oon/bim-ootb/issues/1375)) ([07fe42e](https://github.com/red1oon/bim-ootb/commit/07fe42ef09ce5ea7caf75367af202cc528db3945))
* **4d:** §OG_HANG_UNBOUND — _ogSupportSweep's hang search now unbounded, matches hangGate/judge ([#1382](https://github.com/red1oon/bim-ootb/issues/1382)) ([b8e669c](https://github.com/red1oon/bim-ootb/commit/b8e669cb6afee577f2ca227d6eba57a13a037970))
* **4d:** §OG_HANG_WINDOW_BOUND — hang-repair push must not exit its own task window ([#1376](https://github.com/red1oon/bim-ootb/issues/1376)) ([77f8234](https://github.com/red1oon/bim-ootb/commit/77f82344e4959146c46252ea576c4e7a0342669f))
* **4d:** §ZONE_DISPLAY_AUTHORING — one schedule for movie and Gantt; real floating 2741 -&gt; 265 ([#1390](https://github.com/red1oon/bim-ootb/issues/1390)) ([164bd86](https://github.com/red1oon/bim-ootb/commit/164bd86cc2b4c1ffcfbbfc6736dc5a8d3b493065))
* **4d:** remove §Z_STACK_XRAY_STAGING ghost — nothing appears until its support is actually finished ([#1372](https://github.com/red1oon/bim-ootb/issues/1372)) ([d6972fe](https://github.com/red1oon/bim-ootb/commit/d6972fe71f2450e87ac3e1833b008d7d7b008028))
* **4d:** revert PR [#1364](https://github.com/red1oon/bim-ootb/issues/1364)'s _midairRepair bolt-on — desynced the captured schedule from its own Gantt-authored dates ([#1365](https://github.com/red1oon/bim-ootb/issues/1365)) ([235267a](https://github.com/red1oon/bim-ootb/commit/235267a10e242f4cd328f432815f894d8798b859))
* **cinema:** §LTU_SUBSURFACE_BBOX — percentile z-fence on the building bbox; junk rows no longer sink the orbit underground ([#1386](https://github.com/red1oon/bim-ootb/issues/1386)) ([412e8df](https://github.com/red1oon/bim-ootb/commit/412e8df518d473e74446a25a72fe4b4431a85d2d))
* **cpe:** Discipline Reveal — smooth pull-out-&gt;round-2 seam, sort discs, fade tail transitions ([#1394](https://github.com/red1oon/bim-ootb/issues/1394)) ([ac8f41c](https://github.com/red1oon/bim-ootb/commit/ac8f41cd96e06f9227c1437cfa5a556b32a7342d))
* **data:** §HOSPITAL_COLOUR_BACKFILL — self-heal patch colours stale cached Hospital meta (23 classes, empty-guarded) ([#1385](https://github.com/red1oon/bim-ootb/issues/1385)) ([923f6e8](https://github.com/red1oon/bim-ootb/commit/923f6e8cb497ef53c224bc270ca409ef36823cf2))
* **photo:** §ALTS_MEM_HOG — real Alt+S exit now disposes the photo-prop tree, not just hides it ([#1391](https://github.com/red1oon/bim-ootb/issues/1391)) ([81d2ecd](https://github.com/red1oon/bim-ootb/commit/81d2ecdfb71beb07ad9546333b7b489d061e43f2))
* **photo:** §GROUND_EARTH_DEFAULT — Alt+S/Alt+C bake ground back to 'earth', Shadow cycle leads with it ([#1393](https://github.com/red1oon/bim-ootb/issues/1393)) ([6cce8ae](https://github.com/red1oon/bim-ootb/commit/6cce8ae54b3ab92c71540cc5672bb3cc16cf66ed))
* **photo:** §SKY_SUNPOS_INIT — black sky on Alt+S: sunPosition uniform never initialized while sky hidden ([#1384](https://github.com/red1oon/bim-ootb/issues/1384)) ([0050d1c](https://github.com/red1oon/bim-ootb/commit/0050d1c97029c745e648c6ae5b822dd7fa13b99f))
* **photo:** §STAGED_PL_CUT — halve night point-light intensity during Alt+S/Alt+C staging only ([#1389](https://github.com/red1oon/bim-ootb/issues/1389)) ([de0eb45](https://github.com/red1oon/bim-ootb/commit/de0eb4596d84267f6b798bcc762d50fcce6f5a64))
* **photo:** §TRINORM_LINEAR — triplanar normFactor was sRGB-derived, applied in linear; metal crushed to literal black ([#1383](https://github.com/red1oon/bim-ootb/issues/1383)) ([32a39a6](https://github.com/red1oon/bim-ootb/commit/32a39a6a1b19ced38b3987f39556aaef1a02bbbd))
* **photo:** cut residual reflection on metal further, 0.18-&gt;0.05 ([#1371](https://github.com/red1oon/bim-ootb/issues/1371)) ([719462c](https://github.com/red1oon/bim-ootb/commit/719462c3ce576c465cdcde9156ea02b6b5ae53b2))
* **photo:** extend blue-tint fix to pipes, ducts, and MEP joints ([#1369](https://github.com/red1oon/bim-ootb/issues/1369)) ([878153b](https://github.com/red1oon/bim-ootb/commit/878153bf1090f8fe553ed7e0989c5125fae73964))
* **photo:** recover the 13 MEP classes a squash-merge race dropped, zero out beam/railing ([#1373](https://github.com/red1oon/bim-ootb/issues/1373)) ([832dc1d](https://github.com/red1oon/bim-ootb/commit/832dc1d7ae4cc15b9ce39cc02d6eb300bbda9108))
* **photo:** restore fixture illumination + sync sky to real sun after mood separation ([#1380](https://github.com/red1oon/bim-ootb/issues/1380)) ([80c2b35](https://github.com/red1oon/bim-ootb/commit/80c2b3515e5d1774cb25e8904b502dfde456c61f))
* **photo:** revert sky-sync regression — sky was rendering black ([#1381](https://github.com/red1oon/bim-ootb/issues/1381)) ([1516eef](https://github.com/red1oon/bim-ootb/commit/1516eeff11f09f3d50d8431d09d54adae2fd4a07))
* **photo:** stop double-boosting the sky's blue reflection on steel/rail materials ([#1367](https://github.com/red1oon/bim-ootb/issues/1367)) ([335acda](https://github.com/red1oon/bim-ootb/commit/335acdaaa414e96955bf7d48d64e6f1b20317e56))
* **photo:** TAA jitter mismatch + decouple Alt+S sun from forced dusk mood ([#1379](https://github.com/red1oon/bim-ootb/issues/1379)) ([4f8a5c5](https://github.com/red1oon/bim-ootb/commit/4f8a5c57aaa3e0b551dfa382be2a916cda676155))


### ♻️ Refactors

* **4d:** §SCHEDULE_CLASSIFY_DEDUP — collapse time_machine.js's two matchRule copies ([#1374](https://github.com/red1oon/bim-ootb/issues/1374)) ([bb85dcb](https://github.com/red1oon/bim-ootb/commit/bb85dcb5cdf26370427766941f8266843595d5af))

## [1.46.0](https://github.com/red1oon/bim-ootb/compare/v1.45.0...v1.46.0) (2026-08-15)


### ✨ Features

* **cpe:** §CPE_DISCIPLINE_REVEAL Mechanism C — retrace reveal round, geometry/timeline stage ([#1350](https://github.com/red1oon/bim-ootb/issues/1350)) ([9eeb24f](https://github.com/red1oon/bim-ootb/commit/9eeb24ff85036597c501af963adc67bd2cf4b591))
* **cpe:** §CPE_DISCIPLINE_REVEAL Mechanism C — visual layer (ARC/STR full hide, per-discipline tail) ([#1352](https://github.com/red1oon/bim-ootb/issues/1352)) ([18959f2](https://github.com/red1oon/bim-ootb/commit/18959f234092f54ed3daf6864c18ded23a1a18d5))
* **cpe:** Discipline Reveal — pull-out + repeated-lap restructure ([#1362](https://github.com/red1oon/bim-ootb/issues/1362)) ([2b86a47](https://github.com/red1oon/bim-ootb/commit/2b86a47af47a72230d1bde2792ae57d4edf23fdc))


### 🐛 Fixes

* **4d:** §CAP_SHADOW_FIX — injectGantt's _cap var shadowing crashed the captured-schedule overlay every run, silently ([#1364](https://github.com/red1oon/bim-ootb/issues/1364)) ([a19e7d5](https://github.com/red1oon/bim-ootb/commit/a19e7d588c08e87da70c815540ea621055d102b9))
* **4d:** §GANTT_SCHEDULE_STALE — authored Gantt never re-derived, unlike canvas ([#1359](https://github.com/red1oon/bim-ootb/issues/1359)) ([e44412c](https://github.com/red1oon/bim-ootb/commit/e44412c3418ad55ea96e314df15151199e18491f))
* **4d:** §GANTT_SHIFT_HOURS_DESYNC — Gantt bars authored at 8h/day, canvas plays at 24h/day ([#1355](https://github.com/red1oon/bim-ootb/issues/1355)) ([e75c154](https://github.com/red1oon/bim-ootb/commit/e75c1548b7ed9d6b957c02c096606faed5341a69))
* **cpe:** §CPE_DISCIPLINE_REVEAL — buildup must top out at the stop stick, not the orbit ([#1353](https://github.com/red1oon/bim-ootb/issues/1353)) ([13de1cf](https://github.com/red1oon/bim-ootb/commit/13de1cf017e145a47f3e504cfda80e3368a4824c))
* **cpe:** §CPE_DISCIPLINE_REVEAL — Reveal checkbox must replan before Preview, not just after a bake ([#1354](https://github.com/red1oon/bim-ootb/issues/1354)) ([1ae29ce](https://github.com/red1oon/bim-ootb/commit/1ae29cefd8e5b616a76473b9604a38271c71356b))
* **mep:** §MEP_DISC_TINT — MEP flow fallback + railing colour, was flat blue-grey ([#1356](https://github.com/red1oon/bim-ootb/issues/1356)) ([511836b](https://github.com/red1oon/bim-ootb/commit/511836b1fa3e365442cf52fca49ef40216066011))
* **night:** reduce NIGHT_LIGHT_INTENSITY 2.5-&gt;2.0 (-20%) ([#1358](https://github.com/red1oon/bim-ootb/issues/1358)) ([b2d96dc](https://github.com/red1oon/bim-ootb/commit/b2d96dcc8720927578636f3cdae6cef3b8a91b1f))
* **photo:** per-pixel grazing-incidence kernel scale for sun-shadow restore ([#1363](https://github.com/red1oon/bim-ootb/issues/1363)) ([3de6b49](https://github.com/red1oon/bim-ootb/commit/3de6b4945074433a1165123f2e046f198390459a))
* **scene:** dispose orphaned PMREM env-map render targets, BVH on clearStreamed ([#1360](https://github.com/red1oon/bim-ootb/issues/1360)) ([562df87](https://github.com/red1oon/bim-ootb/commit/562df87348ea396223b81bba663c1d7a2b32df01))
* **viewer:** §HOSPITAL_BLUE_TINT — steel/railing envMapIntensity, was letting real sky dominate real colour ([#1361](https://github.com/red1oon/bim-ootb/issues/1361)) ([161f46c](https://github.com/red1oon/bim-ootb/commit/161f46c26d32586ba637a74c73ebb3a188a4b5e3))

## [1.45.0](https://github.com/red1oon/bim-ootb/compare/v1.44.0...v1.45.0) (2026-08-14)


### ✨ Features

* **cpe:** §CPE_AIM_DEPTH_BUILDUP candidate 2 — buildup-aware depth aim ([#1342](https://github.com/red1oon/bim-ootb/issues/1342)) ([9716a04](https://github.com/red1oon/bim-ootb/commit/9716a04f7b0d061af192105bebb71d86b30b451e))
* **cpe:** §CPE_DISCIPLINE_REVEAL panel wiring — Reveal checkbox beside room titles ([#1349](https://github.com/red1oon/bim-ootb/issues/1349)) ([cfe5329](https://github.com/red1oon/bim-ootb/commit/cfe5329876b076dd03206b89d3ddb1f39a52923f))
* **cpe:** §CPE_POV_MARKER — red camera gizmo on the main canvas during POV preview ([#1341](https://github.com/red1oon/bim-ootb/issues/1341)) ([3702d1e](https://github.com/red1oon/bim-ootb/commit/3702d1ec4e260b66c51f7291664ad19fe67b7dea))


### 🐛 Fixes

* **4d:** §GROUNDED_OVERRIDE_FIX — grounded classification was silently exempting real floaters ([#1338](https://github.com/red1oon/bim-ootb/issues/1338)) ([1515169](https://github.com/red1oon/bim-ootb/commit/15151698d350a805daca07e2251fbb08f6608acc))
* **4d:** §STAIR_FLIGHT_GRID_VISIBILITY — stair flights are now real geoGate/DAG support sources ([#1345](https://github.com/red1oon/bim-ootb/issues/1345)) ([a2c30ee](https://github.com/red1oon/bim-ootb/commit/a2c30ee3b1f2e18d4be0999366236ce459a11bf9))
* **cpe:** §CPE_AIM_DEPTH_BUILDUP candidate 1 — zSpan facade filter on _aimSubject ([#1340](https://github.com/red1oon/bim-ootb/issues/1340)) ([fd2faaa](https://github.com/red1oon/bim-ootb/commit/fd2faaa9c9a568034ec6ec1623a63b8e4489578e))
* **cpe:** §CPE_AIM_SIMPLIFY — retire §CPE_AIM_DENSITY, §CPE_AIM_DEPTH trigger is now forward-clearance ([#1344](https://github.com/red1oon/bim-ootb/issues/1344)) ([6ab068c](https://github.com/red1oon/bim-ootb/commit/6ab068c062c0780995aecdf562c391cb40a37007))
* **viewer:** §SUN_SHADOW_RESTORE — restore sun-shadow edge contrast N8AO's denoise was smearing ([#1346](https://github.com/red1oon/bim-ootb/issues/1346)) ([e97a772](https://github.com/red1oon/bim-ootb/commit/e97a7728a4d176a8a703baf075997c75da4f52aa))
* **viewer:** N8AO denoise 12/8-&gt;7/5 — outdoor sun-shadow corner was drowned by the indoor noise fix ([#1343](https://github.com/red1oon/bim-ootb/issues/1343)) ([b71771d](https://github.com/red1oon/bim-ootb/commit/b71771dc551dfe211d7a2ca6c76999a702e96fb6))


### ⚡ Performance

* **4d:** _tierAuditRegate — full-array-rescan fixpoint -&gt; worklist/dirty-queue ([#1348](https://github.com/red1oon/bim-ootb/issues/1348)) ([6cd8c52](https://github.com/red1oon/bim-ootb/commit/6cd8c52f03402f1396cc5a9f9c2dd42f515577c4))

## [1.44.0](https://github.com/red1oon/bim-ootb/compare/v1.43.0...v1.44.0) (2026-08-12)


### ✨ Features

* **5d:** §CREW_DEMAND + §HR_COST — per-trade labour cost, and the crew premise disproved ([#1315](https://github.com/red1oon/bim-ootb/issues/1315)) ([99babe7](https://github.com/red1oon/bim-ootb/commit/99babe7b588355193f41fd9e45ebfc923a9503e9))


### 🐛 Fixes

* **4d:** §ARCH_START_TEMPO/M1 — the 8-hour crew day (movie clock stops running crews 24/7) ([#1323](https://github.com/red1oon/bim-ootb/issues/1323)) ([27ae527](https://github.com/red1oon/bim-ootb/commit/27ae5279d41c2c4b8dac3e293cf1d41ad37e5aa9))
* **4d:** §CURTAIN_WALL_OPENING — HHS Level-3 doors floated because openingGate's POOL, not its predicate, was wrong ([#1325](https://github.com/red1oon/bim-ootb/issues/1325)) ([83b1f69](https://github.com/red1oon/bim-ootb/commit/83b1f69535157359527108728258db3a800c68d5))
* **4d:** §DAY_GAP_TAIL — witness_midair_zero has been dead since [#1313](https://github.com/red1oon/bim-ootb/issues/1313), and judging the wrong copy ([#1321](https://github.com/red1oon/bim-ootb/issues/1321)) ([1660c99](https://github.com/red1oon/bim-ootb/commit/1660c99f5658fa654265cb2c6fbcbab4ed159661))
* **4d:** §DOOR_WINDOW_HOST_WALL_DISPLAY — openingGate's display-layer twin (the movie undid the gate) ([#1326](https://github.com/red1oon/bim-ootb/issues/1326)) ([0b97891](https://github.com/red1oon/bim-ootb/commit/0b97891430d26fe31928264912e9d7347efa1da2))
* **4d:** §GANTT_CACHE_VERSION — bump for [#1319](https://github.com/red1oon/bim-ootb/issues/1319)'s hostGate, missed on first landing ([#1322](https://github.com/red1oon/bim-ootb/issues/1322)) ([6e1ca24](https://github.com/red1oon/bim-ootb/commit/6e1ca2442e887115a958e2091a9a79a01e5125e1))
* **4d:** §GANTT_PHASE_CLOBBER — stop overwriting parameters.phase with the task NAME ([#1312](https://github.com/red1oon/bim-ootb/issues/1312)) ([42539c9](https://github.com/red1oon/bim-ootb/commit/42539c92eab9f226f6f0a10afea798e60edf6388))
* **4d:** §HOSTED_BEFORE_HOST — a hosted element inherits its host's floor ([#1319](https://github.com/red1oon/bim-ootb/issues/1319)) ([c972778](https://github.com/red1oon/bim-ootb/commit/c97277854ec23bfd8194957a9e25cbbcc98d7cd9))
* **4d:** §RULES_TABLE_SOURCE — re-sync sequence_rules.json to rates.js, the table the viewer actually runs ([#1329](https://github.com/red1oon/bim-ootb/issues/1329)) ([e0d6d4b](https://github.com/red1oon/bim-ootb/commit/e0d6d4b08bc946841069a1bded69cb5aff914b49))
* **4d:** kill MEP dead-air (TIER2 per-element clamp) + restore 24h/day default (SHIFT_HOURS) ([#1333](https://github.com/red1oon/bim-ootb/issues/1333)) ([2463ff1](https://github.com/red1oon/bim-ootb/commit/2463ff158e49f3400eedc6ef17fbb593629e90e6))
* **4d:** witness_kernel_ops_sched_version has been dead since [#1313](https://github.com/red1oon/bim-ootb/issues/1313) — and it guards the version bump ([#1324](https://github.com/red1oon/bim-ootb/issues/1324)) ([50885c1](https://github.com/red1oon/bim-ootb/commit/50885c1c4303acf80d4adc8472477ce4c4fb33e5))
* **cinema:** §MOVIE_SHADOW_TM — bake shadow strength matched to Time Machine exactly ([#1316](https://github.com/red1oon/bim-ootb/issues/1316)) ([314185d](https://github.com/red1oon/bim-ootb/commit/314185d792d9d6a53443411d3f7d51f2f745652e))
* **cpe:** §CPE_BUILDUP_ARM_GATE — the rehearsal armed onto an empty timeline ([#1310](https://github.com/red1oon/bim-ootb/issues/1310)) ([e799b97](https://github.com/red1oon/bim-ootb/commit/e799b97963b90c913af8a1faacdd259b2b8be8ea))
* **viewer:** §17.17 occl-struct render-target bug + self-exclude/bias + LTU single-building fallback ([#1328](https://github.com/red1oon/bim-ootb/issues/1328)) ([f99b38f](https://github.com/red1oon/bim-ootb/commit/f99b38f8c6914f4258b38f5a407ad9c3fdc337b2))
* **viewer:** §17.17.4 arm occlStructEnabled default-true, restore dropped init line (W-OCC3-ARM) ([#1330](https://github.com/red1oon/bim-ootb/issues/1330)) ([9d56919](https://github.com/red1oon/bim-ootb/commit/9d569195d09a5c088f775bc58efe1aa553658219))
* **viewer:** §SWUPDATE_FIRST_CLAIM — no "Update ready" toast on the first controller ([#1311](https://github.com/red1oon/bim-ootb/issues/1311)) ([291bd29](https://github.com/red1oon/bim-ootb/commit/291bd29462968182cf8af8444a71201510102cba))
* **viewer:** N8AO screen-space radius — fixes "far bright, up close dark" ([#1334](https://github.com/red1oon/bim-ootb/issues/1334)) ([682a54f](https://github.com/red1oon/bim-ootb/commit/682a54f00534d3df0cb0355bdc0488a27c45bdf4))
* **viewer:** retune N8AO radius/intensity — Alt+G, Alt+S and Alt+C bakes read too dark/noisy ([#1331](https://github.com/red1oon/bim-ootb/issues/1331)) ([ffb23a4](https://github.com/red1oon/bim-ootb/commit/ffb23a486a44a185804ad4d0f9c217bf87d3c609))
* **viewer:** SW precache install can serve stale HTTP-cached responses ([#1332](https://github.com/red1oon/bim-ootb/issues/1332)) ([e65a339](https://github.com/red1oon/bim-ootb/commit/e65a3396e2ca636e013ce0533017edc15be23c8d))


### ⚡ Performance

* **4d:** §TIER_SERIAL_BY_ZONE — backbone barrier scoped per derived zone, programme -27..-47% ([#1314](https://github.com/red1oon/bim-ootb/issues/1314)) ([1a20932](https://github.com/red1oon/bim-ootb/commit/1a20932f7ef43fb33fe7b46a4d05a620642a09a3))
* **4d:** §XRAY_CACHE_MEMO + §TM_WARM — R4, both halves ruled by the user ([#1308](https://github.com/red1oon/bim-ootb/issues/1308)) ([14db2cd](https://github.com/red1oon/bim-ootb/commit/14db2cd918cb86f14cd4d302388029b5cf46d8b7))


### ♻️ Refactors

* **4d:** §ZONE_INDEX — one memoized spatial-zone index, two inline copies removed ([#1313](https://github.com/red1oon/bim-ootb/issues/1313)) ([475373b](https://github.com/red1oon/bim-ootb/commit/475373b81e83ee1d71d27ccac41d80177c9ba21f))

## [1.43.0](https://github.com/red1oon/bim-ootb/compare/v1.42.0...v1.43.0) (2026-08-11)


### ✨ Features

* **4d:** §TIER_SERIAL phase-window collapse — two-tier display timeline (serial backbone + concurrent pool) ([#1282](https://github.com/red1oon/bim-ootb/issues/1282)) ([9197a09](https://github.com/red1oon/bim-ootb/commit/9197a099505bf08767ba5567ec7823a3d6187069))
* **cinema:** camera-following fill light + noon-to-dusk sun arc ([#1284](https://github.com/red1oon/bim-ootb/issues/1284)) ([883dad2](https://github.com/red1oon/bim-ootb/commit/883dad28a6e0da117434b74cda71687c0649847a))
* **viewer:** SW update toast -- no more 'clear site data' to get unstuck ([#1297](https://github.com/red1oon/bim-ootb/issues/1297)) ([1493a64](https://github.com/red1oon/bim-ootb/commit/1493a646840e6df2afd0cd1f37cd4564046632df))


### 🐛 Fixes

* **4d:** §DOOR_WINDOW_HOST_WALL — door/window can no longer start before the wall it's cut into finishes ([#1294](https://github.com/red1oon/bim-ootb/issues/1294)) ([aa15537](https://github.com/red1oon/bim-ootb/commit/aa15537370b972015825adecace7aef505025efc))
* **4d:** §GANTT_LOCK_DELTA + midair-aware lock gate — the planner round-trip, and the trade [#1301](https://github.com/red1oon/bim-ootb/issues/1301) made ([#1303](https://github.com/red1oon/bim-ootb/issues/1303)) ([add18e5](https://github.com/red1oon/bim-ootb/commit/add18e59ef6287128b7e511e14358736609e2fe7))
* **4d:** §HANG_NEAREST + pile reclass — Terminal/Hospital §SUPPORT_UNCHECKED root causes, 831→250 ([#1278](https://github.com/red1oon/bim-ootb/issues/1278)) ([366ed42](https://github.com/red1oon/bim-ootb/commit/366ed420fff3e3f0a9afa1e49a3f55fdfcf40e81))
* **4d:** §KERNEL_OPS_SCHED_VERSION — stale materialized kernel_ops never reached a fixed schedule algorithm ([#1291](https://github.com/red1oon/bim-ootb/issues/1291)) ([fd3e021](https://github.com/red1oon/bim-ootb/commit/fd3e021ba2f7a306bfa4c6cefd29f35737f120d1))
* **4d:** §MIDAIR_REPAIR — nothing appears before the first thing it touches (5,561 → 0) ([#1301](https://github.com/red1oon/bim-ootb/issues/1301)) ([bcec670](https://github.com/red1oon/bim-ootb/commit/bcec6706554aefef74282cf85889cda2551e092f))
* **4d:** chase-to-zero — 3 witnesses un-rotted, LTU+JKR coverage locked, §PROMOTED_CARRIER_POOL guard/judge fix ([#1283](https://github.com/red1oon/bim-ootb/issues/1283)) ([83c7ef0](https://github.com/red1oon/bim-ootb/commit/83c7ef0c481fc639a35a99c6a35714f7c1e56073))
* **4d:** closure pass — §OG_BEARING_BOUND (Part 2 Option C), slab-on-grade reclass, IfcPile Gap A, geo_support_leak witness un-rotted ([#1281](https://github.com/red1oon/bim-ootb/issues/1281)) ([7e02d7e](https://github.com/red1oon/bim-ootb/commit/7e02d7eb70bd526a94109aede8df6f278a826de2))
* **4d:** Tier 2 starts after Tier 1 truly completes, not concurrent with it ([#1286](https://github.com/red1oon/bim-ootb/issues/1286)) ([929d097](https://github.com/red1oon/bim-ootb/commit/929d0975b42df75e35345760e61df6f4723dd9f3))
* **cinema:** §SUN_ARC never reached output — call-order bug from [#1284](https://github.com/red1oon/bim-ootb/issues/1284) ([#1288](https://github.com/red1oon/bim-ootb/issues/1288)) ([5806d81](https://github.com/red1oon/bim-ootb/commit/5806d8156c72a34478bab66e2af9835c251c56b5))
* **modeller:** §NOGEO_COMPOSE — Garage_ARC's 19 ghosts, the 8th and last building (source IFC found) ([#1280](https://github.com/red1oon/bim-ootb/issues/1280)) ([8e846d5](https://github.com/red1oon/bim-ootb/commit/8e846d56a50a398cc910a073bbc87c057f179565))
* **photo:** §MAIN_BUILDING_SHADOW root cause — shadow.bias is normalised, not metres ([#1302](https://github.com/red1oon/bim-ootb/issues/1302)) ([6b4eddf](https://github.com/red1oon/bim-ootb/commit/6b4eddfe1330f92f294896f5cb0d9099173cf134))
* **photo:** §PHOTO_SUN_SHADOW_REACH -- shadow frustum too small for low-elevation sun ([#1293](https://github.com/red1oon/bim-ootb/issues/1293)) ([800ad89](https://github.com/red1oon/bim-ootb/commit/800ad89532ccbe0b790644575f3c0596a355894e))
* **photo:** double shadow map resolution -- small rooftop fixtures were washing out ([#1299](https://github.com/red1oon/bim-ootb/issues/1299)) ([f9ecab3](https://github.com/red1oon/bim-ootb/commit/f9ecab35ce79bb137cfc0146d61365c241faf68c))
* **photo:** shadow camera was aimed at view-camera target, not the building ([#1295](https://github.com/red1oon/bim-ootb/issues/1295)) ([293c49b](https://github.com/red1oon/bim-ootb/commit/293c49b85d1d8ccb33aa5de1292409b690acb88b))
* **viewer:** §CPE_WALK_ROLL_SNAP — POV walk camera rolled/toppled on diagonal mouse-look ([#1292](https://github.com/red1oon/bim-ootb/issues/1292)) ([f869c42](https://github.com/red1oon/bim-ootb/commit/f869c4268b7527309c6c7b3e2794dc53a941e8d8))
* **viewer:** bump SW CACHE_VERSION for [#1288](https://github.com/red1oon/bim-ootb/issues/1288) -- missed on the original merge ([#1289](https://github.com/red1oon/bim-ootb/issues/1289)) ([3a36a0d](https://github.com/red1oon/bim-ootb/commit/3a36a0d8d2e845fe38502d097593f4104be3fc4d))
* **viewer:** bump SW CACHE_VERSION for §CAM_LIGHT/§SUN_ARC (PR [#1284](https://github.com/red1oon/bim-ootb/issues/1284)) ([#1285](https://github.com/red1oon/bim-ootb/issues/1285)) ([1c3b989](https://github.com/red1oon/bim-ootb/commit/1c3b989b5612e6b7d9fdb09fb25ddb210a05204b))
* **viewer:** bump SW CACHE_VERSION for PR [#1286](https://github.com/red1oon/bim-ootb/issues/1286) -- missed on the original merge ([#1287](https://github.com/red1oon/bim-ootb/issues/1287)) ([aaef1b4](https://github.com/red1oon/bim-ootb/commit/aaef1b40dfbf36977bf156fd0a1f8c6b36565833))


### ⚡ Performance

* **4d:** §GANTT_REFOLD_HANG — chunk-yield kernel_ops writer, synced against main ([#1304](https://github.com/red1oon/bim-ootb/issues/1304)) ([3a7e4ca](https://github.com/red1oon/bim-ootb/commit/3a7e4ca96294ad26d54d501af7e8d09a462bfdd4))
* **4d:** §PERF_INCR_DEFER — no TM event-index rebuilds while a building streams ([#1306](https://github.com/red1oon/bim-ootb/issues/1306)) ([7e4bdba](https://github.com/red1oon/bim-ootb/commit/7e4bdba7ae048caa23cc9da65bce760fd18fa9d2))
* **cinema:** §CPE_REPLAN_LAZY — cache the invariant plan prefix, one compute per editor session ([#1305](https://github.com/red1oon/bim-ootb/issues/1305)) ([03e1b71](https://github.com/red1oon/bim-ootb/commit/03e1b7141d1014a173d9971491de3f363a265a16))
* **cinema:** §MAXQ_STAGE_KEEP — photo staging survives the bake's frame loop; frontier check indexed ([#1307](https://github.com/red1oon/bim-ootb/issues/1307)) ([4adb4bd](https://github.com/red1oon/bim-ootb/commit/4adb4bdd72193e402a5cc41f55e6c72116275854))

## [1.42.0](https://github.com/red1oon/bim-ootb/compare/v1.41.1...v1.42.0) (2026-08-11)


### ✨ Features

* **4d:** §SUPPORT_UNCHECKED — close the big-element zero-support-check seam (warn-only) ([#1277](https://github.com/red1oon/bim-ootb/issues/1277)) ([db3453d](https://github.com/red1oon/bim-ootb/commit/db3453d860f0b2a2f6a82b012abf1a7d3b30bfa4))
* **modeller:** port §NOGEO_COMPOSE ghost-compose + §PATCH_CHUNK chunked patching to Modeller open path ([#1273](https://github.com/red1oon/bim-ootb/issues/1273)) ([b1ff61a](https://github.com/red1oon/bim-ootb/commit/b1ff61a8956c3d349770c5f20dd51c224ab1615e))


### 🐛 Fixes

* **4d:** §NOGEO_COMPOSE — Clinic's 43 ghosts (4th affected building, never on the list) ([#1267](https://github.com/red1oon/bim-ootb/issues/1267)) ([78353a2](https://github.com/red1oon/bim-ootb/commit/78353a281673fb25bb9f72bf05f15e0c454d01b3))
* **4d:** §NOGEO_COMPOSE — geometry-less aggregate-parent elements + patch chunking ([#1263](https://github.com/red1oon/bim-ootb/issues/1263)) ([a081480](https://github.com/red1oon/bim-ootb/commit/a081480a6fa8bf3647d2d03f8ec663162ed3cd2d))
* **4d:** §NOGEO_COMPOSE — HHS_Office_Federated's 41 geometry-less aggregate-parent elements ([#1265](https://github.com/red1oon/bim-ootb/issues/1265)) ([a863e8a](https://github.com/red1oon/bim-ootb/commit/a863e8a95456203d1668fe2ada60731652498eda))
* **4d:** §NOGEO_COMPOSE — HHS_Office_Federated's 41 ghosts + a committed witness ([#1266](https://github.com/red1oon/bim-ootb/issues/1266)) ([bbb9e00](https://github.com/red1oon/bim-ootb/commit/bbb9e00f9ee600a6ac388d96fb202165933ccccd))
* **4d:** §TM_GEO_ORDER_CYCLES — Terminal support-DAG cycles 37,927→0, floating 45→8 ([#1276](https://github.com/red1oon/bim-ootb/issues/1276)) ([268a85f](https://github.com/red1oon/bim-ootb/commit/268a85f5ad1094a565e08531835d86e61863501c))
* **4d:** sync buildings/patches/HHS_Office_Federated_extracted.db.sql to the served copy ([#1269](https://github.com/red1oon/bim-ootb/issues/1269)) ([560a057](https://github.com/red1oon/bim-ootb/commit/560a0577303db90e07676f09b8f9348b13f3235f))
* **viewer:** chunk the needle-path patch apply — un-chunked 9,466-statement run bricked the wasm heap ([#1271](https://github.com/red1oon/bim-ootb/issues/1271)) ([ae68f7a](https://github.com/red1oon/bim-ootb/commit/ae68f7a763ebdb2080b5c46dcf69a4dda74dbed5))


### 📝 Documentation

* **prompts:** SHORTCUT_AUDIT_AND_GATE_NOISE_STUDY — add Phase 0 witness-harness precursor ([#1275](https://github.com/red1oon/bim-ootb/issues/1275)) ([724451f](https://github.com/red1oon/bim-ootb/commit/724451fdd262b696b4c1f89302978026fa6ae9d6))


### ♻️ Refactors

* **4d:** consolidate roof/load-path promotion classifier into _promoteRoofLoadPath + §TM_GEO_ORDER_CYCLES_REPRO witness ([#1272](https://github.com/red1oon/bim-ootb/issues/1272)) ([6239929](https://github.com/red1oon/bim-ootb/commit/623992999011cca8c9cb55ffdddb717dbb48196a))

## [1.41.1](https://github.com/red1oon/bim-ootb/compare/v1.41.0...v1.41.1) (2026-08-08)


### 🐛 Fixes

* **4d:** §GANTT_STALE_CACHE — warm TM open still double-loaded the timeline ([#1257](https://github.com/red1oon/bim-ootb/issues/1257)) ([86eb1d5](https://github.com/red1oon/bim-ootb/commit/86eb1d5c8eed25ea24b6d5d5dbaa6ce4844aeaab))
* **cinema:** §GLOW_LENS_BUILDUP_GATE — lens quad now follows the 4D buildup schedule ([#1260](https://github.com/red1oon/bim-ootb/issues/1260)) ([36a215f](https://github.com/red1oon/bim-ootb/commit/36a215f6d801b02077739ee54a88857d4e7c529d))
* **cpe:** §CPE_VF_DPR_DOUBLE — scissor/viewport rect is CSS px; three.js applies the pixel ratio itself ([#1234](https://github.com/red1oon/bim-ootb/issues/1234)) ([142bcb1](https://github.com/red1oon/bim-ootb/commit/142bcb16aea15ae2446949c33a330de9c12adfb7))
* **cpe:** §CPE_WALK_CTRL_DRAG_EXIT — OrbitControls disabled during walk, contextmenu suppressed ([#1261](https://github.com/red1oon/bim-ootb/issues/1261)) ([bdd707c](https://github.com/red1oon/bim-ootb/commit/bdd707cf3349539a17ad61f27c94150413a0ef7a))
* **cpe:** §CPE_WALK_SNAP_GUARD — duplicate-stick guard with user's auto-Esc: same-spot re-click exits to review ([#1258](https://github.com/red1oon/bim-ootb/issues/1258)) ([2b8bc49](https://github.com/red1oon/bim-ootb/commit/2b8bc492cf8d5e63062b26bf43656c931637716a))
* **dlod-nav:** §26 _boxIndex null-deref race on rapid o/o toggle ([#1259](https://github.com/red1oon/bim-ootb/issues/1259)) ([618943e](https://github.com/red1oon/bim-ootb/commit/618943e1e82a5233f77b3c0b1413ee6a8fef53cb))
* **modeller:** §LAYER-SOLID-SEED — real per-layer OCCT solids seed the cut gate ([#1262](https://github.com/red1oon/bim-ootb/issues/1262)) ([0e719d2](https://github.com/red1oon/bim-ootb/commit/0e719d2d5c7d7559d8ea3c62532ca29fec0ca022))
* **night:** §NIGHT_STILL_BOOST_GATE_FIX — nav mode was running with ~200 lights, not 30 ([#1255](https://github.com/red1oon/bim-ootb/issues/1255)) ([00d1925](https://github.com/red1oon/bim-ootb/commit/00d192563f9cba81829dff76930d082ce3db303c))

## [1.41.0](https://github.com/red1oon/bim-ootb/compare/v1.40.0...v1.41.0) (2026-08-08)


### ✨ Features

* **4d:** §GANTT_LOCK_INTEGRITY — lock-back verifies physical integrity, refuses on breach, names offenders ([#1244](https://github.com/red1oon/bim-ootb/issues/1244)) ([1165d03](https://github.com/red1oon/bim-ootb/commit/1165d03ae6f15b0356a9d44915f6e742a3901a03))
* **4d:** §GEOMETRIC_SUPPORT_ORDER — placement order derived from geometry DAG, seq demoted to tiebreak ([#1242](https://github.com/red1oon/bim-ootb/issues/1242)) ([0fe8eb2](https://github.com/red1oon/bim-ootb/commit/0fe8eb2b0ae34e2dff210f462a634804330e9e14))
* **cpe-walk:** §CPE_WALK_GAMEPAD_NAV — standard-mapping gamepad as third walk-mode input ([#1251](https://github.com/red1oon/bim-ootb/issues/1251)) ([b475d8c](https://github.com/red1oon/bim-ootb/commit/b475d8c5e6baeedaa931f044298c9a8cebb97ba7))
* **cpe:** §CPE_WALK_EDIT_V1 — POV walk-mode input device for the CPE stick editor ([#1243](https://github.com/red1oon/bim-ootb/issues/1243)) ([9540939](https://github.com/red1oon/bim-ootb/commit/9540939825007961457c2b17426f460d09be226f))
* **cpe:** §CPE_WALK_SCRUB_SPAWN — scrub inside the walk stretch pre-positions the shoes spawn (optional accelerator) ([#1249](https://github.com/red1oon/bim-ootb/issues/1249)) ([dbb4ed6](https://github.com/red1oon/bim-ootb/commit/dbb4ed66d81d9903312362d97b75acb1edb03bbf))
* **cpe:** §CPE_WALK_SHOES_BTN — walk toggle moved onto B's frame header as shoes icon; eye-off force-stops walk; hallway witness promoted ([#1246](https://github.com/red1oon/bim-ootb/issues/1246)) ([bba8995](https://github.com/red1oon/bim-ootb/commit/bba89956d6448d2b43cce92e941bba34c3560e89))
* **cpe:** §CPE_WALK_WEBXR_VR stopgap — WebXR feature-detect + session lifecycle, controller/pose stubbed ([#1253](https://github.com/red1oon/bim-ootb/issues/1253)) ([b7dcfac](https://github.com/red1oon/bim-ootb/commit/b7dcfacbabed00bda7d89ff1166bdaf6744b26c7))
* **modeller:** wire Room Move + Item Drag into the UI (ROOM_MOVE_AND_ITEM_DRAG_SPEC.md §2.5/§3) ([#1247](https://github.com/red1oon/bim-ootb/issues/1247)) ([87d9757](https://github.com/red1oon/bim-ootb/commit/87d97572f8b20bc7ce925c0cf4e7725d6cd4dbfa))


### 🐛 Fixes

* **4d:** §4D_LAYER_TRUTH — schedule-layer truth survives the task-window layer (walls-before-foundations regression) ([#1239](https://github.com/red1oon/bim-ootb/issues/1239)) ([d98faa9](https://github.com/red1oon/bim-ootb/commit/d98faa95e1133c066f50871e8d389e2c7aac96bf))
* **4d:** §GANTT_RETIME_RESYNC — gantt edits blacked out the canvas (stale §PERF_INCR index + unsorted _ops + stale xray cache) ([#1240](https://github.com/red1oon/bim-ootb/issues/1240)) ([fa506ef](https://github.com/red1oon/bim-ootb/commit/fa506ef340edbf1f550a4bdfee5f52e0419f3ddc))
* **4d:** §GANTT_SINGLE_LOAD — cold TM open ran injectGantt twice (4D_SCHEDULE_PERFECTION.md §GANTT_DOUBLE_LOAD) ([#1237](https://github.com/red1oon/bim-ootb/issues/1237)) ([279f560](https://github.com/red1oon/bim-ootb/commit/279f5602ab572a5651e1289d4bf908663f88f39f))
* **cpe:** §CPE_WALK_SPAWN + §CPE_WALK_GLIDE + §CPE_WALK_ENTER_LOCK — walk is self-sufficient, trackpad-first ([#1248](https://github.com/red1oon/bim-ootb/issues/1248)) ([833c4ee](https://github.com/red1oon/bim-ootb/commit/833c4eed1582073cfc57e63d96e98254e3d03a20))
* **night:** §NIGHT_MOBILE_MIN_PL cap + §NIGHT_MEM_WITNESS logging ([#1252](https://github.com/red1oon/bim-ootb/issues/1252)) ([17a490e](https://github.com/red1oon/bim-ootb/commit/17a490e9403ba08c0ea1729f98d06395067eab6a))
* **night:** brightness round 3, nav budget 24-&gt;30, fix nightLights=0 witness bug ([#1254](https://github.com/red1oon/bim-ootb/issues/1254)) ([d255f89](https://github.com/red1oon/bim-ootb/commit/d255f89b414d60bd10381c10aaa5a53c84d6ca41))
* **night:** quad rotation + drop-height + light-churn hiccup, brightness tune ([#1250](https://github.com/red1oon/bim-ootb/issues/1250)) ([733753e](https://github.com/red1oon/bim-ootb/commit/733753ecb2089b91e399487cdb4febaef60d39e5))

## [1.40.0](https://github.com/red1oon/bim-ootb/compare/v1.39.1...v1.40.0) (2026-08-07)


### ✨ Features

* **4d:** §DEQ_V1 — default engine zero physics violations (fans-over-roof fixed, all-class audit) ([#1236](https://github.com/red1oon/bim-ootb/issues/1236)) ([e67d4f5](https://github.com/red1oon/bim-ootb/commit/e67d4f57684b5350f815a07e3d967ec4d6906e02))
* **modeller:** whole-room move (GEOM_ROOM_MOVE) + gated free item drag ([#1224](https://github.com/red1oon/bim-ootb/issues/1224)) ([1b157f4](https://github.com/red1oon/bim-ootb/commit/1b157f4f9ca992ac0823950d61bc5bdcfe6693e9))


### 🐛 Fixes

* **cpe:** checkbox edit-detection, disable pin-click regression, plain POV frame, quiet version banners ([#1228](https://github.com/red1oon/bim-ootb/issues/1228)) ([db8a693](https://github.com/red1oon/bim-ootb/commit/db8a6936dfa2186836c145ac38902c9006beb2e3))
* **cpe:** POV frame grips its picture (§CPE_VF_GRIP) + even buildup day tempo (§CPE_BUILDUP_EVEN_TEMPO) ([#1231](https://github.com/red1oon/bim-ootb/issues/1231)) ([4bc5bee](https://github.com/red1oon/bim-ootb/commit/4bc5bee512d08a8e4edd034ab164e18dff5c80ec))
* **cpe:** POV rect is EXACT at any devicePixelRatio, and the timeline bar is fused to it (§CPE_VF_STACK) ([#1232](https://github.com/red1oon/bim-ootb/issues/1232)) ([b803c00](https://github.com/red1oon/bim-ootb/commit/b803c00140ace92eada8de086fdc7036efdaee6f))
* **cpe:** scrub with BuildUp ON now drives the construction cursor (§CPE_SCRUB_BUILDUP_SYNC) ([#1226](https://github.com/red1oon/bim-ootb/issues/1226)) ([27f90a2](https://github.com/red1oon/bim-ootb/commit/27f90a25bc5e2633666dcfe7bc1648cfe290236d))
* **cpe:** the grab zone is the DRAWN handle, not a fixed 18px (§CPE_GRAB_WYSIWYG) ([#1233](https://github.com/red1oon/bim-ootb/issues/1233)) ([c46a602](https://github.com/red1oon/bim-ootb/commit/c46a602f94effd3a10a43a10470993cb7494aa6f))
* **tour:** add scrub-bar close button + Tab/space panel controls ([#1229](https://github.com/red1oon/bim-ootb/issues/1229)) ([751eab0](https://github.com/red1oon/bim-ootb/commit/751eab02dd41775ae1cd4608a2a218a03f2ab41a))


### 📝 Documentation

* **internal:** add PDF Terrain sample reference pair (source image + extraction output) ([#1227](https://github.com/red1oon/bim-ootb/issues/1227)) ([fdec1cc](https://github.com/red1oon/bim-ootb/commit/fdec1cc0ab9828f905ba67284a0b4afdbc60bcd0))
* **prompts:** formalize the IfcOpenShell/Bonsai credit for the RiverIoT/Federation pattern ([#1225](https://github.com/red1oon/bim-ootb/issues/1225)) ([4e3b320](https://github.com/red1oon/bim-ootb/commit/4e3b3201105fe6cc63b95e2920adb4af5c6fc541))
* **prompts:** spec a thorough shortcut-audit + WH-gate noise study (Fable dispatch) ([#1230](https://github.com/red1oon/bim-ootb/issues/1230)) ([d04cb5c](https://github.com/red1oon/bim-ootb/commit/d04cb5c11e207cc99ad73f14995af06d83351f02))

## [1.39.1](https://github.com/red1oon/bim-ootb/compare/v1.39.0...v1.39.1) (2026-08-06)


### 🐛 Fixes

* **cpe:** craft B's frame FROM the actual scissor rect, not an independent CSS box ([#1218](https://github.com/red1oon/bim-ootb/issues/1218)) ([51c7624](https://github.com/red1oon/bim-ootb/commit/51c7624c9cfa9e7d4d5facd4e78f347cad3254cf))
* **cpe:** explicit box-sizing:border-box on B's panel (Fable review follow-up) ([#1220](https://github.com/red1oon/bim-ootb/issues/1220)) ([985d177](https://github.com/red1oon/bim-ootb/commit/985d17754ec634ee6be4554402e688c84bc808b3))

## [1.39.0](https://github.com/red1oon/bim-ootb/compare/v1.38.0...v1.39.0) (2026-08-05)


### ✨ Features

* **4d:** §GANTT_GROUP_MOVE — MS-Word-style marquee-select drags a whole bar cluster together ([#1204](https://github.com/red1oon/bim-ootb/issues/1204)) ([16cc192](https://github.com/red1oon/bim-ootb/commit/16cc19239a7ba25c8686140df469f48ab31eb940))
* **4d:** §TM_PANEL_RESIZE_H — Gantt drawer bottom edge is now draggable too ([#1208](https://github.com/red1oon/bim-ootb/issues/1208)) ([42bae02](https://github.com/red1oon/bim-ootb/commit/42bae02dc0171636b02a71be2ba7354652c37ab0))


### 🐛 Fixes

* **4d:** §TM_PANEL_RESIZE_H targets the inner Gantt box, not the outer panel shell ([#1216](https://github.com/red1oon/bim-ootb/issues/1216)) ([db77a72](https://github.com/red1oon/bim-ootb/commit/db77a72fe6e3be1c882175de64e118bd8447b341))
* **4d+cinema:** §DLOD_VF_CAMGUARD_SIG — camera-moved edge-detector follows the resolved DLOD camera ([#1206](https://github.com/red1oon/bim-ootb/issues/1206)) ([b2e7915](https://github.com/red1oon/bim-ootb/commit/b2e7915f23d3ab819d8ec36fc6d4cd00e398cde2))
* **cpe:** 3 issues — scrub panel eye-gating, playhead tick, POV frame diagnostic ([#1214](https://github.com/red1oon/bim-ootb/issues/1214)) ([c6098aa](https://github.com/red1oon/bim-ootb/commit/c6098aa210e48f75f3310f19f5778df2be864bde))
* **cpe:** B's panel default position/z-index, scrub panel viewport overflow, both silent-before ([#1207](https://github.com/red1oon/bim-ootb/issues/1207)) ([d4ad43d](https://github.com/red1oon/bim-ootb/commit/d4ad43d640d89d6646e5de2dfee31210faad497e))
* **cpe:** eye toggle now drives the timeline panel too, one control not two ([#1211](https://github.com/red1oon/bim-ootb/issues/1211)) ([7b0ee10](https://github.com/red1oon/bim-ootb/commit/7b0ee102f3c1c6c80c41c16f4273c6cdb3062119))
* **cpe:** OPEN 2 AND-gate + OPEN 3 real root cause (drag never woke render loop) ([#1213](https://github.com/red1oon/bim-ootb/issues/1213)) ([e8a0c77](https://github.com/red1oon/bim-ootb/commit/e8a0c77897be963bfb02ddd332318d26cfc4e302))
* **cpe:** OPEN 3 inset stretch, OPEN 4 DLOD/vfCam union, OPEN 5 scrub input trace ([#1212](https://github.com/red1oon/bim-ootb/issues/1212)) ([a497a67](https://github.com/red1oon/bim-ootb/commit/a497a674ff6d9d5f2b2489c7c1898b8ecae8b3e5))
* **cpe:** POV alignment diagnostic — code-correlated instrumentation, not screenshot guessing ([#1203](https://github.com/red1oon/bim-ootb/issues/1203)) ([14a93ef](https://github.com/red1oon/bim-ootb/commit/14a93ef752174690311f73d0e7039579cb097a63))
* **cpe:** retire drag/resize on B and the scrub panel — fixed bottom-left, eye-only ([#1217](https://github.com/red1oon/bim-ootb/issues/1217)) ([3216b38](https://github.com/red1oon/bim-ootb/commit/3216b38b67d29fd35b48ac1cc1554dc587ea31f3))
* **cpe:** separate B's viewfinder from main-canvas perf/DLOD state — 3 real bugs ([#1209](https://github.com/red1oon/bim-ootb/issues/1209)) ([e62f1eb](https://github.com/red1oon/bim-ootb/commit/e62f1eb637f985077fd3b5f988f02b07b7402994))
* **cpe:** single-owner toggling — Eye owns B+scrub panel, BuildUp owns Time Machine ([#1215](https://github.com/red1oon/bim-ootb/issues/1215)) ([ebaebd3](https://github.com/red1oon/bim-ootb/commit/ebaebd39d0f699b52f11381f39cc8d385ed47d54))
* **room-graph:** log the silent no-alternative revisit fallback ([#1210](https://github.com/red1oon/bim-ootb/issues/1210)) ([8574e51](https://github.com/red1oon/bim-ootb/commit/8574e513136ac720730b141b0b779a09ee5545c8))

## [1.38.0](https://github.com/red1oon/bim-ootb/compare/v1.37.0...v1.38.0) (2026-08-05)


### ✨ Features

* **4d:** §GANTT_AUTHOR_ENTRY native — Generate button calls the engine directly, no side panel ([#1194](https://github.com/red1oon/bim-ootb/issues/1194)) ([7052b0f](https://github.com/red1oon/bim-ootb/commit/7052b0fc2ba9a6cc4d26798e1e99465c71f21218))
* **4d:** §TM_PANEL_RESIZE — drawer width is now draggable, auto-expands on Editing ([#1201](https://github.com/red1oon/bim-ootb/issues/1201)) ([bdfc9a5](https://github.com/red1oon/bim-ootb/commit/bdfc9a5914fd7170ac757ede075202ef05076a02))
* **4d:** §TM_RULER_SHIFT — dragging the day ruler moves the whole project's start/finish, native generate now defaults to today ([#1202](https://github.com/red1oon/bim-ootb/issues/1202)) ([4c8fa35](https://github.com/red1oon/bim-ootb/commit/4c8fa356241a0215ffa84a61d699f39f12e01cb7))
* **4d:** ↺ Undo edit — replaces the dead Copy Touched button ([#1188](https://github.com/red1oon/bim-ootb/issues/1188)) ([cb1817b](https://github.com/red1oon/bim-ootb/commit/cb1817b4838b8ba8eba372dd12ed750ae1de2efb))
* **4d:** ⚑ Set Baseline — schedule variance, replaces the dead Copy New button ([#1190](https://github.com/red1oon/bim-ootb/issues/1190)) ([00d29d7](https://github.com/red1oon/bim-ootb/commit/00d29d7e955c3a3f46de328705dee08cbcfe45e4))
* **4d:** the Time Machine Gantt drawer is now the editable 4D surface ([#1171](https://github.com/red1oon/bim-ootb/issues/1171)) ([490b7a7](https://github.com/red1oon/bim-ootb/commit/490b7a7fbc66fe72a47651ba9c371da32bf407e7))
* **cpe:** §CPE_AIM_PIN — click-to-pin explicit look-target (Part C) ([#1172](https://github.com/red1oon/bim-ootb/issues/1172)) ([1835e12](https://github.com/red1oon/bim-ootb/commit/1835e12a1f9c799c12489818ce1e429b131041fb))


### 🐛 Fixes

* **4d:** §CLASS_UNMATCHED_FALLBACK — 3 real classes were silently defaulting ([#1186](https://github.com/red1oon/bim-ootb/issues/1186)) ([9521b90](https://github.com/red1oon/bim-ootb/commit/9521b900814c210e878ef8a341f32f68cfef161c))
* **4d:** §CLASS_UNMATCHED_FALLBACK follow-up — widen witness to all 7 fixtures, close 2 more ([#1187](https://github.com/red1oon/bim-ootb/issues/1187)) ([72fbd2f](https://github.com/red1oon/bim-ootb/commit/72fbd2f282d2fb6923445adaed67f6fad8439d34))
* **4d:** §GANTT_AXIS_OUTLIER + §GANTT_EDIT_LOCK — land remaining Gantt-editing branch work ([#1198](https://github.com/red1oon/bim-ootb/issues/1198)) ([e09d56c](https://github.com/red1oon/bim-ootb/commit/e09d56c7ddf05a60513a219470aa0a1ee304ec4b))
* **4d:** §GANTT_OPS_BOOKKEEPING_LEAK — BUILDING_OPEN was polluting the real project timeline ([#1181](https://github.com/red1oon/bim-ootb/issues/1181)) ([dee5076](https://github.com/red1oon/bim-ootb/commit/dee5076b5d5bd387879df9a69d16262778e1c77c))
* **4d:** §GEO_SUPPORT_LEAK — geoGate() missed real support fully contained in an element's own bbox ([#1183](https://github.com/red1oon/bim-ootb/issues/1183)) ([2bcabab](https://github.com/red1oon/bim-ootb/commit/2bcabab30a7dd27f79dcb8460e8561dd1f892787))
* **4d:** §TM_CLOSE_RESTORE — closing Time Machine left xray-staged elements permanently ghosted ([#1182](https://github.com/red1oon/bim-ootb/issues/1182)) ([e1315e8](https://github.com/red1oon/bim-ootb/commit/e1315e8f745e71d6b18099da1966a37cf53da22b))
* **4d+cinema:** materializeDefault exclusion + §DLOD_VF_CAMGUARD — orphaned by [#1198](https://github.com/red1oon/bim-ootb/issues/1198)'s squash-merge race ([#1199](https://github.com/red1oon/bim-ootb/issues/1199)) ([b9a175b](https://github.com/red1oon/bim-ootb/commit/b9a175b1ace54425a1646b66bcf3818ce71104bc))
* **4d:** Gantt drawer browser-proof fixes + bar-rect debug hook ([#1173](https://github.com/red1oon/bim-ootb/issues/1173)) ([02b27bc](https://github.com/red1oon/bim-ootb/commit/02b27bcbc92b738dbca6b9a59e24fd9aa3aaf81d))
* **cpe:** §CPE_SCRUB no longer moves the main canvas camera — regression fix ([#1177](https://github.com/red1oon/bim-ootb/issues/1177)) ([dc61d6b](https://github.com/red1oon/bim-ootb/commit/dc61d6bd83133479279757f9715a04cebd2afb2c))
* **cpe:** §CPE_VIEWFINDER eye icon uses real open/shut eyelid sprites, not Lucide's slashed-eye ([#1179](https://github.com/red1oon/bim-ootb/issues/1179)) ([1c27f36](https://github.com/red1oon/bim-ootb/commit/1c27f367c430a63279790ad6ad96533a3f480a70))
* **cpe:** §CPE_VIEWFINDER eye toggle shows open/closed state, not a static emoji ([#1174](https://github.com/red1oon/bim-ootb/issues/1174)) ([fb65f11](https://github.com/red1oon/bim-ootb/commit/fb65f1122624c7937876f17a2659a231c3735e57))
* **cpe:** hide redundant Preview button + real POV alignment diagnostics + fix witness pause-flake ([#1192](https://github.com/red1oon/bim-ootb/issues/1192)) ([e477b57](https://github.com/red1oon/bim-ootb/commit/e477b57cec00dc06e5c3918bacb84eb71ced2013))
* **cpe:** scrub bar goes standalone + drives B live again + play/pause + selection bearing ([#1184](https://github.com/red1oon/bim-ootb/issues/1184)) ([1830a34](https://github.com/red1oon/bim-ootb/commit/1830a34f65b34bd76c68d0a918c3a5cbc7a16a25))
* **cpe:** scrub-play button drives POV only, main canvas stays parked ([#1197](https://github.com/red1oon/bim-ootb/issues/1197)) ([690344a](https://github.com/red1oon/bim-ootb/commit/690344ab63ecb71f12bcbff4cc5fa5fcfb5c2e95))
* **cpe:** scrub/POV panels default clear of #cpe-panel, scrub-panel z-index above all ([#1195](https://github.com/red1oon/bim-ootb/issues/1195)) ([e993c5d](https://github.com/red1oon/bim-ootb/commit/e993c5d519813ad540b74f8894f2eaa41ecb85f6))
* **deploy:** bump sw.js CACHE_VERSION v946-&gt;v947 — 4D fixes were shipping stale-cached ([#1189](https://github.com/red1oon/bim-ootb/issues/1189)) ([5bea1f1](https://github.com/red1oon/bim-ootb/commit/5bea1f1e4388c15af0a3e524ca74f5a40147176b))
* **room-graph:** bridge isolated door-pair islands to circulation spine ([#1200](https://github.com/red1oon/bim-ootb/issues/1200)) ([5a68932](https://github.com/red1oon/bim-ootb/commit/5a6893211e2e2dcb8342ec97fb90b2269674e508))
* **room-graph:** detour legalization also vetoes waypoints already placed earlier in this path ([#1178](https://github.com/red1oon/bim-ootb/issues/1178)) ([13ed584](https://github.com/red1oon/bim-ootb/commit/13ed58495ced4c351dec725bcc6b6b84dbfa2efd))


### ⚡ Performance

* **4d:** §OG_GRID_Z_BAND — root-cause the Generate-4D "hang", not just guessed ([#1193](https://github.com/red1oon/bim-ootb/issues/1193)) ([52a5ef1](https://github.com/red1oon/bim-ootb/commit/52a5ef13531103228d4f3030f8dc70cb73cc62f9))

## [1.37.0](https://github.com/red1oon/bim-ootb/compare/v1.36.0...v1.37.0) (2026-08-03)


### ✨ Features

* **4d:** §4D_SCHEDULE_DIFF — grade an imported P6/MSP schedule against our real-quantity estimate ([#1161](https://github.com/red1oon/bim-ootb/issues/1161)) ([466cc69](https://github.com/red1oon/bim-ootb/commit/466cc69b490939ad97a865d2c4f69ed20e16cdaa))
* **4d:** CPM Gap 1 (element-level, rolled up) — zone-granularity detail schedule ([#1160](https://github.com/red1oon/bim-ootb/issues/1160)) ([cea58e7](https://github.com/red1oon/bim-ootb/commit/cea58e7b20f70c94ecc5a607472e0b0c6eb6bb99))
* **4d:** CPM Gap 1 (phase-level) — task_sequences edges + Gantt dependency arrows ([#1159](https://github.com/red1oon/bim-ootb/issues/1159)) ([e5d5b73](https://github.com/red1oon/bim-ootb/commit/e5d5b7380901c05ca45d02cb1bd8cd2bd99f304d))
* **scene:** combined save/restore — camera, panel, xray, find-selection ride with staffage/cinema_path ([#1152](https://github.com/red1oon/bim-ootb/issues/1152)) ([738b19a](https://github.com/red1oon/bim-ootb/commit/738b19afc28c265f84d1ddffa506b416cbf06970))


### 🐛 Fixes

* **4d:** §PHASE_OVERLAP_BAND + §LABOR_QUANTITY_WEIGHT — real cause fixed, film hack removed ([#1154](https://github.com/red1oon/bim-ootb/issues/1154)) ([d35366a](https://github.com/red1oon/bim-ootb/commit/d35366ac2ccbdd6121ee8e8f0db97111753291ae))
* **4d:** §TM_DURATION_SYNC — wire time_machine.js playback clock to the same area-weighted install-secs formula as schedule_author.js ([#1158](https://github.com/red1oon/bim-ootb/issues/1158)) ([e039443](https://github.com/red1oon/bim-ootb/commit/e0394434fec8464839ab6e584dc3d68cd0b0d307))
* **4d:** applyDates() was a third un-fixed contiguous-cursor site, reverting §PHASE_OVERLAP_BAND ([#1155](https://github.com/red1oon/bim-ootb/issues/1155)) ([47e61dc](https://github.com/red1oon/bim-ootb/commit/47e61dc93a73fd196123a40515f6681929ef7bea))
* **4d:** computeCpm fixedDates opt — close the zone-graph/movie duration divergence ([#1162](https://github.com/red1oon/bim-ootb/issues/1162)) ([5d489c7](https://github.com/red1oon/bim-ootb/commit/5d489c7e9abc45acd1cd250be7cca31bf21f4351))
* **4d:** phase calendar width is workload-proportional, not flat phaseDays ([#1150](https://github.com/red1oon/bim-ootb/issues/1150)) ([93acd0d](https://github.com/red1oon/bim-ootb/commit/93acd0d1a837146201c6fce5c0c9d8f830bf74a0))
* **cinema:** §CPE_EVEN_PHASE_PACING + §CPE_PHASE_STAGGER + §CPE_SETTLE_HOLD ([#1153](https://github.com/red1oon/bim-ootb/issues/1153)) ([a27d978](https://github.com/red1oon/bim-ootb/commit/a27d97895c0527e38f1884b26a7c6111c14bd668))
* **cpe:** §CPE_SETTLE_HOLD had a residual 0.05s hardcoded floor, remove it entirely ([#1156](https://github.com/red1oon/bim-ootb/issues/1156)) ([8592b33](https://github.com/red1oon/bim-ootb/commit/8592b33bd9f62912ee66c1a43f4533a00e4dde31))

## [1.36.0](https://github.com/red1oon/bim-ootb/compare/v1.35.0...v1.36.0) (2026-08-02)


### ✨ Features

* **4d:** §Z_STACK_XRAY_STAGING — x-ray unsupported elements until carriers land, sw v921 ([#1139](https://github.com/red1oon/bim-ootb/issues/1139)) ([bd59228](https://github.com/red1oon/bim-ootb/commit/bd59228f59e9d55f26af991a40fe64c8f4047ec6))
* **cpe:** §CPE_DAY_COUNTER_POS — Day # counter corner is a movie-maker panel option ([#1130](https://github.com/red1oon/bim-ootb/issues/1130)) ([97569fb](https://github.com/red1oon/bim-ootb/commit/97569fb847003fe488e938f7b0290797fe0c9505))
* **cpe:** §CPE_GAZE_ACQUIRE — the gaze acquires its subject fast and settles onto it ([#1131](https://github.com/red1oon/bim-ootb/issues/1131)) ([1fa1906](https://github.com/red1oon/bim-ootb/commit/1fa1906a6ec05d6ef03f8a65ede6127b2b800d3b))
* **cpe:** §CPE_MAXQ_STATUS_DAY_LABEL — MaxQ bake HUD shows live Day # and room label, sw v926 ([#1145](https://github.com/red1oon/bim-ootb/issues/1145)) ([d128648](https://github.com/red1oon/bim-ootb/commit/d128648af4397aacf6722cf25d34a547af79eed8))
* **cpe:** §CPE_PANEL_STATE — saved paths carry the panel context they were recorded under, sw v922 ([#1140](https://github.com/red1oon/bim-ootb/issues/1140)) ([23ad01f](https://github.com/red1oon/bim-ootb/commit/23ad01f7b566bc9a7da83fa27c90d1871ad9c500))
* **cpe:** §CPE_ROOM_TITLE_COLLECTIVE — one composed caption everywhere + live [phase], sw v920 ([#1138](https://github.com/red1oon/bim-ootb/issues/1138)) ([3bfbbb4](https://github.com/red1oon/bim-ootb/commit/3bfbbb4b025140cf36c4c0c61487fba045ddc4db))
* **cpe:** §CPE_ROOM_TITLE_GROUP — constant, composed, tempered labelling ([#1136](https://github.com/red1oon/bim-ootb/issues/1136)) ([628aaef](https://github.com/red1oon/bim-ootb/commit/628aaefcceb9ea7ff9c393ecec2a546f2622e6ad))
* **cpe:** §CPE_STICK_APPROACH — MaxQ bake HUD shows "approaching Stick k/N" ([#1143](https://github.com/red1oon/bim-ootb/issues/1143)) ([1768db4](https://github.com/red1oon/bim-ootb/commit/1768db4dda712cd03475a0e309c719d1fdcf5c5b))


### 🐛 Fixes

* **4d:** §STAGGER_SUPPORT_ORDER — captured stagger orders by bearing surface, not centroid ([#1133](https://github.com/red1oon/bim-ootb/issues/1133)) ([72c362e](https://github.com/red1oon/bim-ootb/commit/72c362e972263111ce4471dfbb1329ea0fbcab70))
* **cinema:** §CPE_GHOST_GROUND_TRIGGER — revert to first-above-ground-element, not 5% share ([#1148](https://github.com/red1oon/bim-ootb/issues/1148)) ([06a6c79](https://github.com/red1oon/bim-ootb/commit/06a6c79df3e6f6aa1b0e94d918edf1a4c0431aeb))
* **cinema:** §GHOST_GROUND_LIVE_TRIGGER — opacity stuck at floor past trigger point ([#1148](https://github.com/red1oon/bim-ootb/issues/1148) regression) ([#1149](https://github.com/red1oon/bim-ootb/issues/1149)) ([4f6e9a9](https://github.com/red1oon/bim-ootb/commit/4f6e9a9f4fb3bcfbb15abf139949dc35563c94bd))
* **cpe:** §CPE_BUILDUP investigation (no defect found) + §CPE_PACE_SWING_SOFTEN 1.6-&gt;1.45, sw v927 ([#1147](https://github.com/red1oon/bim-ootb/issues/1147)) ([4d617b9](https://github.com/red1oon/bim-ootb/commit/4d617b9559ab108bafbf1d52f456cd635547bc04))
* **cpe:** §CPE_BUILDUP_DEFAULT_ON — build-as-it-plays checkbox defaults ON, sw v925 ([#1144](https://github.com/red1oon/bim-ootb/issues/1144)) ([cf84202](https://github.com/red1oon/bim-ootb/commit/cf8420290ef78678deb49afd8f2e4ee8e19fff4e))
* **cpe:** §CPE_GAZE_ACQUIRE_SOFTEN — peak 3x→2x (135→90 deg/s), sw v919 ([#1137](https://github.com/red1oon/bim-ootb/issues/1137)) ([37d280c](https://github.com/red1oon/bim-ootb/commit/37d280cc70330360ef4ee08428aac4d6d55a1c06))
* **cpe:** §CPE_ROOM_TITLE_LEVEL_CONSOLIDATE — group sight list by storey, not window unanimity ([#1142](https://github.com/red1oon/bim-ootb/issues/1142)) ([8f31606](https://github.com/red1oon/bim-ootb/commit/8f31606207289e427fafb58c691c9167e83ee32f))
* **cpe:** hold default 0 + §CPE_BUILDUP_TOPOUT + §CPE_ROOM_TITLE_MULTI — three user reports off the 2026-08-02 Hospital bake ([#1135](https://github.com/red1oon/bim-ootb/issues/1135)) ([d264a16](https://github.com/red1oon/bim-ootb/commit/d264a161a2cfe54c065879131ff4d56c0fd7a1f5))
* **photoreal:** §PHOTO_SKYLINE_SHADOW_FRUSTUM — skyline silhouette buildings now cast shadows ([#1141](https://github.com/red1oon/bim-ootb/issues/1141)) ([ac437dc](https://github.com/red1oon/bim-ootb/commit/ac437dce6998cf8aa7fccb8aa352f7a4cc45b81b))
* **witness:** G-SH-4 reads its gaze bound from the shipped curve, not a literal 45 ([#1132](https://github.com/red1oon/bim-ootb/issues/1132)) ([0e77c9f](https://github.com/red1oon/bim-ootb/commit/0e77c9f5cb99f7a4fbc5ee01186776e57a7122ce))

## [1.35.0](https://github.com/red1oon/bim-ootb/compare/v1.34.0...v1.35.0) (2026-08-01)


### ✨ Features

* **cinema:** §CPE_STICK_HOLD + §CPE_AIM_LATCH + §CPE_GAZE_CONSTANT_RATE — a hold buys the turn its time ([#1126](https://github.com/red1oon/bim-ootb/issues/1126)) ([6ab0092](https://github.com/red1oon/bim-ootb/commit/6ab0092b47926e8f93f9a6dedc654d58ca27dbd4))
* **cinema+4d:** 2026-08-02 batch — §4D_BAND_MONOTONIC, §CPE_DAY_COUNTER, §CPE_GHOST_PULL, room-title dwell/lead (sw v913, gantt cache 7) ([#1129](https://github.com/red1oon/bim-ootb/issues/1129)) ([fc58210](https://github.com/red1oon/bim-ootb/commit/fc58210e6701c40481ab2d667078f06653a54259))


### 🐛 Fixes

* **4d:** §4D_WALLS_BEFORE_ROOF — [#1120](https://github.com/red1oon/bim-ootb/issues/1120) promoted the boxes' roofs and left the roof they stand on ([#1128](https://github.com/red1oon/bim-ootb/issues/1128)) ([fcc06a1](https://github.com/red1oon/bim-ootb/commit/fcc06a1317da70b1d3c854247624c282ad4bbb36))
* **4d:** §GANTT_CACHE_VERSION 4 → 5 — §4D_ROOF_LOAD_PATH could not reach a browser that had already cached ([#1123](https://github.com/red1oon/bim-ootb/issues/1123)) ([28d8214](https://github.com/red1oon/bim-ootb/commit/28d82144b1c3f21ffb8be13a3791d1b5ba2b338a))
* **cinema:** §CPE_SPIN_WHIP — the spin flew 534°, was billed for 180°, and paid no noise ratio ([#1125](https://github.com/red1oon/bim-ootb/issues/1125)) ([e48dcdc](https://github.com/red1oon/bim-ootb/commit/e48dcdc73baa0dc110e28060872974b64df61b79))
* **cinema:** §CPE_STICK_HOLD default moves to the LAST band (the exit), not the middle ([#1127](https://github.com/red1oon/bim-ootb/issues/1127)) ([9945364](https://github.com/red1oon/bim-ootb/commit/994536488ae6c08937d70e6f14847fa1b7f57122))

## [1.34.0](https://github.com/red1oon/bim-ootb/compare/v1.33.0...v1.34.0) (2026-07-31)


### ✨ Features

* **cinema:** §CPE_BUILDUP_WORK_PACED — the film advances by ELEMENTS PLACED, not calendar days ([#1116](https://github.com/red1oon/bim-ootb/issues/1116)) ([aa84dd9](https://github.com/red1oon/bim-ootb/commit/aa84dd9bbecb1e6dd4a1e157133308befebf0b7d))
* **cinema:** §CPE_GHOST_GROUND — the foundation is built and BURIED; ghost the ground until it rises ([#1110](https://github.com/red1oon/bim-ootb/issues/1110)) ([ed10bb9](https://github.com/red1oon/bim-ootb/commit/ed10bb92eb2a694a0518463dcc55047dc845a53f))
* **cinema:** §CPE_GHOST_GROUND_RATIO — the ground solidifies as the building rises, on any building ([#1112](https://github.com/red1oon/bim-ootb/issues/1112)) ([6397e45](https://github.com/red1oon/bim-ootb/commit/6397e457e153063940889df3292aefc1133b6091))
* **cinema:** §CPE_ROOM_TITLE_GAZE — caption the room the camera is LOOKING INTO (1 -&gt; 15 on Hospital) ([#1119](https://github.com/red1oon/bim-ootb/issues/1119)) ([5677099](https://github.com/red1oon/bim-ootb/commit/5677099b88cac45d8c35f073436679d0b0a34089))
* **cinema:** §CPE_ROOM_TITLE_HOLD — a caption stays up 3s, unless the next room takes over ([#1117](https://github.com/red1oon/bim-ootb/issues/1117)) ([bfd5971](https://github.com/red1oon/bim-ootb/commit/bfd5971dc0c5e341b8e59749f6d459127fd63fb2))
* **cinema:** §CPE_ROOM_TITLE_LEAD — name the room you are HEADING INTO, 2s early ([#1118](https://github.com/red1oon/bim-ootb/issues/1118)) ([466f6e8](https://github.com/red1oon/bim-ootb/commit/466f6e8b9d8989327b22bae2f663fc205943cd20))


### 🐛 Fixes

* **4d:** §4D_ROOF_LOAD_PATH — slab role from load path, not storey name ([#1120](https://github.com/red1oon/bim-ootb/issues/1120)) ([18c68a8](https://github.com/red1oon/bim-ootb/commit/18c68a8c2014d4efa143c71c63ca13820d0fef5b))
* **cinema:** §CPE_GHOST_GROUND — degrade instead of disable, and arm on the first tick ([#1115](https://github.com/red1oon/bim-ootb/issues/1115)) ([ad2a72a](https://github.com/red1oon/bim-ootb/commit/ad2a72a0c7f1d5b29c413ebaf037c33dec059009))
* **cinema:** §CPE_GHOST_GROUND — every arm refusal now names itself in the log ([#1114](https://github.com/red1oon/bim-ootb/issues/1114)) ([60488ff](https://github.com/red1oon/bim-ootb/commit/60488ff0618285ce95c171aaab08796dd31e9568))
* **cinema:** §CPE_GHOST_GROUND armed on a state no real bake is ever in — and the witness said so ([#1113](https://github.com/red1oon/bim-ootb/issues/1113)) ([90845d9](https://github.com/red1oon/bim-ootb/commit/90845d9b5cbd02ab990515dfe882ef46ee1056a7))
* **cinema:** §CPE_PATH_NOT_PORTABLE — a saved path could not leave the machine, and nothing said so ([#1122](https://github.com/red1oon/bim-ootb/issues/1122)) ([57c52c4](https://github.com/red1oon/bim-ootb/commit/57c52c42a002e11c4d3f49a3853e1a072af3836b))
* **cinema:** §CPE_WALK_BUDGET_NOISE_BLIND — the walk's SECONDS now obey the noise law ([#1121](https://github.com/red1oon/bim-ootb/issues/1121)) ([2a37cd7](https://github.com/red1oon/bim-ootb/commit/2a37cd7b7799dd5f57df608e901cb7e994777aa0))

## [1.33.0](https://github.com/red1oon/bim-ootb/compare/v1.32.0...v1.33.0) (2026-07-30)


### ✨ Features

* **cinema:** §CPE_AIM_DEPTH — face the furthest facade when boxed in, not the closest fleeting one ([#1101](https://github.com/red1oon/bim-ootb/issues/1101)) ([2bc17d1](https://github.com/red1oon/bim-ootb/commit/2bc17d137d09526e84f625e7fbc39440f8499699))
* **modeller:** §ANCHOR — void-consumed hosts as invisible ride anchors (user-approved, guardrailed) ([#1095](https://github.com/red1oon/bim-ootb/issues/1095)) ([03891df](https://github.com/red1oon/bim-ootb/commit/03891df275184bed9312ce18ec333fb7713593b5))
* **modeller:** §LOD400-LAYERS — layered walls reach the live residents + envelope refusal ([#1096](https://github.com/red1oon/bim-ootb/issues/1096)) ([8bf6035](https://github.com/red1oon/bim-ootb/commit/8bf6035e04c0f877ccd2f84227688611b393dd0a))


### 🐛 Fixes

* **4D:** §4D_FACADE_ORDER — populate the in-file SEQUENCE_NAME_OVERRIDES default (viewer.html never fetches the JSON) ([#1100](https://github.com/red1oon/bim-ootb/issues/1100)) ([1864c4c](https://github.com/red1oon/bim-ootb/commit/1864c4cb5b7ea7552f849dbfb172e72122be0121))
* **4D:** glazed curtain-wall panels no longer erect before their host wall ([#1098](https://github.com/red1oon/bim-ootb/issues/1098)) ([c51cfcf](https://github.com/red1oon/bim-ootb/commit/c51cfcf57b54f08befd37ecc763acc664c6a9b9e))
* **cinema:** §CPE_AIM_DEPTH — incoming-seam taper + buildup guard, radii clamp partial ([#1103](https://github.com/red1oon/bim-ootb/issues/1103)) ([05f39f1](https://github.com/red1oon/bim-ootb/commit/05f39f15ee9dde16e034a5e97deb38b6188e6849))
* **cinema:** §CPE_HOSE_LENGTH_BLIND — the editor costed a curve that is never flown ([#1107](https://github.com/red1oon/bim-ootb/issues/1107)) ([4d3aa7d](https://github.com/red1oon/bim-ootb/commit/4d3aa7d3d08d4a46467fb03309dfae7ebcf6f146))
* **cinema:** §CPE_REOPEN_NODE — the added node survives OK, and an unselected stick is dark blue ([#1104](https://github.com/red1oon/bim-ootb/issues/1104)) ([6ed67f8](https://github.com/red1oon/bim-ootb/commit/6ed67f83392caf4b9ea2b32f6f174e7b35eede55))
* **cinema:** §CPE_ROOM_TITLE_HEIGHT_BLIND — a title named the room you were flying OVER ([#1108](https://github.com/red1oon/bim-ootb/issues/1108)) ([ef7caf3](https://github.com/red1oon/bim-ootb/commit/ef7caf3a34266376045292bb1b5b933f3723b627))
* **cinema:** §CPE_STICK_RED_BAR — a stick is a RED bar with BLUE dots, not an all-blue smudge ([#1105](https://github.com/red1oon/bim-ootb/issues/1105)) ([d8209ac](https://github.com/red1oon/bim-ootb/commit/d8209acdd0d05662d99d572a141299d9ba62c2d8))
* **modeller:** row 33 — withdraw the partial layer ship; §LAYER-GATE refuses the 2 clip-trimmed party walls loudly (W-E2E-LAYERS-RESIDENTS 8/8 vs LIVE, RED-first) ([#1099](https://github.com/red1oon/bim-ootb/issues/1099)) ([3f29f15](https://github.com/red1oon/bim-ootb/commit/3f29f159d40f6142c417007c225a021e62db50a4))
* **modeller:** row 33 exception ruling — the two clipped party walls come back as 5 real slabs (W-E2E-LAYERS-RESIDENTS 8/8 vs LIVE, RED-first) ([#1102](https://github.com/red1oon/bim-ootb/issues/1102)) ([7cfedab](https://github.com/red1oon/bim-ootb/commit/7cfedabf778b9c3fa55b968407dbaae8ea56abd8))
* **seams:** §F2 IDB cache version drift — 4D/5D re-download + ERP persist loss ([#1106](https://github.com/red1oon/bim-ootb/issues/1106)) ([d2766f5](https://github.com/red1oon/bim-ootb/commit/d2766f51db5d418fc09b43cffedd21c4a94977c5))

## [1.32.0](https://github.com/red1oon/bim-ootb/compare/v1.31.0...v1.32.0) (2026-07-30)


### ✨ Features

* **viewer:** §CPE_ROOM_TITLE — the Film-Maker names the room as the camera enters it ([#1089](https://github.com/red1oon/bim-ootb/issues/1089)) ([aefcb1c](https://github.com/red1oon/bim-ootb/commit/aefcb1c7c87bc12efa2017ac1826fabbea2d5626))
* **viewer:** §HOVER_NAME — hover the model, see friendly name + room ([#1085](https://github.com/red1oon/bim-ootb/issues/1085)) ([609139b](https://github.com/red1oon/bim-ootb/commit/609139b77f4b5017318e2e72d33b875d5a9c6899))
* **viewer:** §SCENE_MERGE — File Open offers "merge into the current scene" instead of navigating away ([#1093](https://github.com/red1oon/bim-ootb/issues/1093)) ([3f41d18](https://github.com/red1oon/bim-ootb/commit/3f41d1848b5cf1ec366a26f32c797c697a464325))


### 🐛 Fixes

* **import:** bbox from vertices without Math.max.apply + bbox-ghost fallback for envelope-less models ([#1086](https://github.com/red1oon/bim-ootb/issues/1086)) ([6299772](https://github.com/red1oon/bim-ootb/commit/6299772345c1a7302c83d99043481989e6f1d894))
* **modeller:** §GEO-SERVED — the live Modeller never received its mesh file, so it drew bounding boxes ([#1090](https://github.com/red1oon/bim-ootb/issues/1090)) ([84d9878](https://github.com/red1oon/bim-ootb/commit/84d9878b0fdc297fa889319165d699486a4646be))
* **modeller:** bump service-worker cache v37→v38 so the §GEO-SERVED fix actually reaches a returning browser ([#1091](https://github.com/red1oon/bim-ootb/issues/1091)) ([be88cce](https://github.com/red1oon/bim-ootb/commit/be88cced1716536b89f2ae109fe70d6fb01e8921))
* **modeller:** Walk-ALL tooltip + proxy-mode toast + §SEL-TINT-REFOLD ([#1094](https://github.com/red1oon/bim-ootb/issues/1094)) ([31206ac](https://github.com/red1oon/bim-ootb/commit/31206ace771691936c96c5990a86125a2cd86ba5))
* **viewer:** §CACHE_KEY — stop re-downloading a building that's already in IndexedDB ([#1088](https://github.com/red1oon/bim-ootb/issues/1088)) ([b236e9e](https://github.com/red1oon/bim-ootb/commit/b236e9e0bee0a408ab2cdb1058ca0ca3ad743278))

## [1.31.0](https://github.com/red1oon/bim-ootb/compare/v1.30.0...v1.31.0) (2026-07-28)


### ✨ Features

* **cinema:** §CPE_BUILDUP_REAL_SCHEDULE — reveal by the REAL schedule when one exists ([#1078](https://github.com/red1oon/bim-ootb/issues/1078)) ([3d440e5](https://github.com/red1oon/bim-ootb/commit/3d440e55c066cbc42e4d6bd6a8032e573bcc4b68))
* **ifc:** KUL/ stress-test README + reusable large-IFC preflight script ([#1076](https://github.com/red1oon/bim-ootb/issues/1076)) ([79a0d79](https://github.com/red1oon/bim-ootb/commit/79a0d790c1d97f3aba49518b9972621a22c4f6e3))
* **ifc:** preflight script also reports unique-shape vs placed-instance counts ([#1077](https://github.com/red1oon/bim-ootb/issues/1077)) ([11cebad](https://github.com/red1oon/bim-ootb/commit/11cebad147f6dec0ea901811f1361254e922ba05))
* **photoreal:** §BILLBOARD_NAME_ELEMENT — the name plate is a real element, revealed last ([#1079](https://github.com/red1oon/bim-ootb/issues/1079)) ([c620bfc](https://github.com/red1oon/bim-ootb/commit/c620bfc251addf49fb9cb75a8fb70d801ba6e396))


### 🐛 Fixes

* **buildings:** restore HHS_Office_Federated_extracted.db — PR [#1071](https://github.com/red1oon/bim-ootb/issues/1071) replaced it with a symlink ([#1073](https://github.com/red1oon/bim-ootb/issues/1073)) ([5de3562](https://github.com/red1oon/bim-ootb/commit/5de3562f2248414a955c882e50437b0ad5edfc21))
* **cinema:** §CPE_CLICK_SLOP — a 4px click on the pipe spawns a stick again ([#1083](https://github.com/red1oon/bim-ootb/issues/1083)) ([58ef91f](https://github.com/red1oon/bim-ootb/commit/58ef91f74b3b805e9b8bd5abe38a82b440b3956f))
* **cinema:** §CPE_REOPEN_DOUBLE — re-open ADOPTS the authored bands instead of re-seeding them ([#1081](https://github.com/red1oon/bim-ootb/issues/1081)) ([994c0d6](https://github.com/red1oon/bim-ootb/commit/994c0d6f7baf8bf436b05708200de40e57f5b181))


### ⚡ Performance

* **viewer:** MergedMesh low-draw path restored (GUID-exact) + HBA opt-in — mobile LTU ([#1071](https://github.com/red1oon/bim-ootb/issues/1071)) ([f091f26](https://github.com/red1oon/bim-ootb/commit/f091f26a5ced174c188ffd2347befbe41ebf68f7))

## [1.30.0](https://github.com/red1oon/bim-ootb/compare/v1.29.0...v1.30.0) (2026-07-27)


### ✨ Features

* **night:** §NIGHT_LIGHT_MIX + §NIGHT_MIX_RATIO — mixed colour temperature ([#1055](https://github.com/red1oon/bim-ootb/issues/1055)) ([a6c6caa](https://github.com/red1oon/bim-ootb/commit/a6c6caa45b02581e334733a5fef4f679cda8e59a))
* **night:** §PHOTO_GLOW_SPRITE — luminaires light up in night mode, without touching a scene material ([#1057](https://github.com/red1oon/bim-ootb/issues/1057)) ([2941984](https://github.com/red1oon/bim-ootb/commit/294198430d579b37dd1a20d4b840cb6707e47dc2))
* **photoreal:** §BILLBOARD_ART — billboard artwork quad, PNG-from-DB-folder with a notice fallback ([#1066](https://github.com/red1oon/bim-ootb/issues/1066)) ([9345273](https://github.com/red1oon/bim-ootb/commit/9345273a5f471cd49fb17b40e015f8305e8ac792))
* **photoreal:** §BILLBOARD_SOURCE + §BILLBOARD_FIT + §BILLBOARD_ALWAYS ([#1069](https://github.com/red1oon/bim-ootb/issues/1069)) ([38753c0](https://github.com/red1oon/bim-ootb/commit/38753c0a98794c899b69220761699ccf00cfce16))
* **photoreal:** §FACADE_WARM_COOL — the facade wash stops contradicting the scene's own two illuminants ([#1064](https://github.com/red1oon/bim-ootb/issues/1064)) ([41d3523](https://github.com/red1oon/bim-ootb/commit/41d35234805b445c2e3b19bb068cdccfd07bf265))
* **viewer:** add Blank Viewer card to the Buildings/IFC hub ([#1068](https://github.com/red1oon/bim-ootb/issues/1068)) ([fbcd47c](https://github.com/red1oon/bim-ootb/commit/fbcd47ca4b8afba48890cc5d22c4dfe09e42a1aa))


### 🐛 Fixes

* **cinema:** §CINEMA_LOOKAHEAD_ARC — remove the look-ahead threshold that WAS the jerk ([#1044](https://github.com/red1oon/bim-ootb/issues/1044)) ([0eda490](https://github.com/red1oon/bim-ootb/commit/0eda490a06dd02b5e167848debf30102026c3db3))
* **cinema:** §CPE_NOISE_LAW + drag scale/land-first + basis pin ([#1050](https://github.com/red1oon/bim-ootb/issues/1050)) ([2243034](https://github.com/red1oon/bim-ootb/commit/2243034d8d129cded55ca1a495d2d4f22e326e4e))
* **cinema:** §CPE_PREVIEW_AFTER + P4 rotation gate + §CPE_DRAG_TRACK ([#1052](https://github.com/red1oon/bim-ootb/issues/1052)) ([998750e](https://github.com/red1oon/bim-ootb/commit/998750e9422097ac848aee1c054e9b4bcca7e0f0))
* **cinema:** turn budget + longer bars + the instrument bug that hid both ([#1047](https://github.com/red1oon/bim-ootb/issues/1047)) ([fa6d251](https://github.com/red1oon/bim-ootb/commit/fa6d251dc92158d15405d001430f6b4ac2630ac3))
* **maxq:** §MAXQ_ETA_TICK — progress readout driven by measured time, not frame count ([#1046](https://github.com/red1oon/bim-ootb/issues/1046)) ([de11b91](https://github.com/red1oon/bim-ootb/commit/de11b9145e7290fb5354c766c71c6dfaa0d0d247))
* **maxq:** hidden-tab pause + §PHOTO_EMBER/§PHOTO_BLOOM + night-mode luminaire fixes ([#1054](https://github.com/red1oon/bim-ootb/issues/1054)) ([1d1f3ff](https://github.com/red1oon/bim-ootb/commit/1d1f3ff26614ef11bfd8b622f816a3ba25c53d75))
* **modeller:** IFC-opened buildings render ZERO ARC geometry — seed the editable substrate ([#1062](https://github.com/red1oon/bim-ootb/issues/1062)) ([be5da13](https://github.com/red1oon/bim-ootb/commit/be5da13f1fe45f9a560696245809a4d31c98467b))
* **modeller:** ship rel_fills_host for Duplex + SampleHouse — hosted doors actually ride now ([#1065](https://github.com/red1oon/bim-ootb/issues/1065)) ([c49c057](https://github.com/red1oon/bim-ootb/commit/c49c0577d68c5fdbdb34fd1a5829120f166db9b2))
* **modeller:** ship SampleCastle rel_fills_host — stretchRide no longer no-ops for lack of the table ([#1051](https://github.com/red1oon/bim-ootb/issues/1051)) ([8de0644](https://github.com/red1oon/bim-ootb/commit/8de06447aba8bcda391c02d2165bb3714788f892))
* **night:** §GLOW_EMIT_DOWN — recessed troffers and downlights were lit inside the ceiling ([#1058](https://github.com/red1oon/bim-ootb/issues/1058)) ([51c0a01](https://github.com/red1oon/bim-ootb/commit/51c0a0103bb6d3abb43c30da82c448bb4e41d192))
* **night+bloom:** §BLOOM_BLACK_BOXES, §NIGHT_DIFFUSER, §LUM_VARIANT, §NIGHT_ROLE_EXCLUDE ([#1059](https://github.com/red1oon/bim-ootb/issues/1059)) ([5d6b2f3](https://github.com/red1oon/bim-ootb/commit/5d6b2f33ba6af2dac5a478347beb49f3490cd246))
* **photoreal:** §GROUND_ALBEDO + §GROUND_COLOR_ORDER_FIX — the evening ground was at 1/3 brightness ([#1063](https://github.com/red1oon/bim-ootb/issues/1063)) ([10059e2](https://github.com/red1oon/bim-ootb/commit/10059e2e36fc67e66e85ff4bc09b8c74b7d7ebee))
* **sw:** bump CACHE_VERSION v865-&gt;v866 + tools/effects/streaming ?v= — the fix was on main, the browser never got it ([#1061](https://github.com/red1oon/bim-ootb/issues/1061)) ([4b38804](https://github.com/red1oon/bim-ootb/commit/4b38804470c3cb33b056ee36739f0031411a5c23))


### 📝 Documentation

* **cinema:** §CPE_DRAG_TRACK — record WHY the amplification is wanted ([#1053](https://github.com/red1oon/bim-ootb/issues/1053)) ([432a049](https://github.com/red1oon/bim-ootb/commit/432a049c8d59edd8301a832a8da3a36683e14e3a))
* **readme:** announce BIM OOTB Film-Maker (Alt+C), link the demo film ([#1049](https://github.com/red1oon/bim-ootb/issues/1049)) ([970414f](https://github.com/red1oon/bim-ootb/commit/970414f1c16a526cf107a310c54001e0e9aeead0))


### ⏪ Reverts

* **night:** strip every scene-material write and the material-cache split ([#1060](https://github.com/red1oon/bim-ootb/issues/1060)) ([33e7718](https://github.com/red1oon/bim-ootb/commit/33e77182afca06cc4cfba714387451e35b6d4889))
* **photoreal:** §PHOTO_EMBER_DISARMED — turn the still-lighting batch OFF pending a dedicated session ([#1056](https://github.com/red1oon/bim-ootb/issues/1056)) ([819863e](https://github.com/red1oon/bim-ootb/commit/819863e9b86846b161df6cbc0772cb1bebe10f7f))
* **precision-cam:** remove §RESET_AMBIENT_AUTO entirely — pivot went haywire in real use ([#1048](https://github.com/red1oon/bim-ootb/issues/1048)) ([bac40e6](https://github.com/red1oon/bim-ootb/commit/bac40e6ca6544f42ed58e111dc121debb4e68765))

## [1.29.0](https://github.com/red1oon/bim-ootb/compare/v1.28.0...v1.29.0) (2026-07-27)


### ✨ Features

* **cinema:** §CINEMA_PATH_EDITOR — waypoint editor in the Alt+C gap ([#1023](https://github.com/red1oon/bim-ootb/issues/1023)) ([08bbd3e](https://github.com/red1oon/bim-ootb/commit/08bbd3e6c2692a2d9f4eeff1c9e30dc9766e7e9a))
* **cinema:** §CPE_BANDS — rigid bands, tangent-matched connectors, full-film tube ([#1026](https://github.com/red1oon/bim-ootb/issues/1026)) ([ecbeacc](https://github.com/red1oon/bim-ootb/commit/ecbeacc9660c6772217166030290e8454f65a429))
* **cinema:** §CPE_EVEN_TURN + §CPE_SEAM_CONTINUOUS + §CPE_UNDO ([#1042](https://github.com/red1oon/bim-ootb/issues/1042)) ([5687e14](https://github.com/red1oon/bim-ootb/commit/5687e1436e717f4a41c8bf5ee718591c182b26e8))
* **cinema:** §CPE_PANEL_DRAG — the path editor panel moves by its header ([#1030](https://github.com/red1oon/bim-ootb/issues/1030)) ([1456d9a](https://github.com/red1oon/bim-ootb/commit/1456d9a83bd8fee8427b562883a66661ab06054d))
* **cinema:** §CPE_SCREEN_PLANE drag + §CPE_PACING derived duration ([#1027](https://github.com/red1oon/bim-ootb/issues/1027)) ([8c310eb](https://github.com/red1oon/bim-ootb/commit/8c310eb8efe0d380abad69c721a98b7460d827fc))
* **cinema:** §CPE_WALK 2.3m/s base pace + §CPE_DRAG_REACH gesture cap ([#1037](https://github.com/red1oon/bim-ootb/issues/1037)) ([758c45c](https://github.com/red1oon/bim-ootb/commit/758c45c62b196648f888204f6868a47f0a6a6c08))
* **precision-cam:** §PIVOT_AMBIENT_AUTO — continuous nav by default, without touching Q/Fine/Reset ([#1039](https://github.com/red1oon/bim-ootb/issues/1039)) ([10d6670](https://github.com/red1oon/bim-ootb/commit/10d66700a7f7a6153dcac598b85e585363ac27f4))
* **precision-cam:** §PIVOT_DEFAULT_ON — Auto-Pivot active by default, Fine wins over auto-recenter ([#1033](https://github.com/red1oon/bim-ootb/issues/1033)) ([da61ccb](https://github.com/red1oon/bim-ootb/commit/da61ccb28d7956fbfaf9cc0350040fde39042876))


### 🐛 Fixes

* **bugreport:** §BUGREPORT_MAILTO_LEN — cascade-truncate email log lines to fit mailto: length limit ([#1028](https://github.com/red1oon/bim-ootb/issues/1028)) ([fad6992](https://github.com/red1oon/bim-ootb/commit/fad6992a837162a4c2e060bd22370c2a012a5f73))
* **cinema:** §CINEMA_DAMPING_BLEED — OrbitControls damping overwrites the authored cinema pose ([#1020](https://github.com/red1oon/bim-ootb/issues/1020)) ([8ad8877](https://github.com/red1oon/bim-ootb/commit/8ad8877f0558e5962c3d7465d132dac8f78eed00))
* **cinema:** §CINEMA_PATH_EDITOR — no-hit fan is UNKNOWN not 60m, plus orange held-state feedback ([#1025](https://github.com/red1oon/bim-ootb/issues/1025)) ([15c54a0](https://github.com/red1oon/bim-ootb/commit/15c54a077e920b54fcc4653b894d7cd2ec7a82d5))
* **cinema:** §CPE_DRAG_TELEPORT — mid-band drag moves by the gesture, not to the cursor ray ([#1035](https://github.com/red1oon/bim-ootb/issues/1035)) ([eecb9c5](https://github.com/red1oon/bim-ootb/commit/eecb9c5fc86fc247f2db1d0da3af585b588b29ad))
* **cinema:** §CPE_OK_CRASH — OK after a path edit no longer kills the bake ([#1029](https://github.com/red1oon/bim-ootb/issues/1029)) ([db04360](https://github.com/red1oon/bim-ootb/commit/db043609ad44176781e6142f79adaab5a9ca3b95))
* **cinema:** §CPE_PREVIEW_DIVERGENCE — the film you edit is the film that bakes ([#1031](https://github.com/red1oon/bim-ootb/issues/1031)) ([2fc4db9](https://github.com/red1oon/bim-ootb/commit/2fc4db9074ca1791d26705d2c433f77de59e833c))
* **cinema:** remove §CPE_DRAG_REACH cap — G-DRAG-3 measured it BREAKING out-and-back ([#1038](https://github.com/red1oon/bim-ootb/issues/1038)) ([f23127c](https://github.com/red1oon/bim-ootb/commit/f23127c96ea9bd3ae91b21dd24441f685b21b5ca))
* **precision-cam:** §RESET_AMBIENT_AUTO calls resetOrbit() (A), not recenterPivot() (Q) ([#1040](https://github.com/red1oon/bim-ootb/issues/1040)) ([325896c](https://github.com/red1oon/bim-ootb/commit/325896ccdf725b03bb8473b309a1df12af3e0007))
* **precision-cam:** re-check Q/Fine at fire-time, not just at count-time ([#1041](https://github.com/red1oon/bim-ootb/issues/1041)) ([e89418e](https://github.com/red1oon/bim-ootb/commit/e89418ed09eeb129531822845aa9a8085a49f50b))
* **staffage:** §STAFFAGE_OUTSIDE_VARIETY + §STAFFAGE_FLOOR_PHANTOM — one sprite for everyone, and figures 3.5m in the air ([#1022](https://github.com/red1oon/bim-ootb/issues/1022)) ([37ccd52](https://github.com/red1oon/bim-ootb/commit/37ccd52de3de0cecc101346bf1ba0f6484f9d9db))
* **viewer:** Find-panel close-leak recovery + Hall/Corridor shell reveal ([#1019](https://github.com/red1oon/bim-ootb/issues/1019)) ([c564934](https://github.com/red1oon/bim-ootb/commit/c564934e06b790b8fb520c57b71f0564c61ad0be))


### ⏪ Reverts

* **precision-cam:** §PIVOT_DEFAULT_ON — back to opt-in, real usage showed drift + breaks Reset ([#1034](https://github.com/red1oon/bim-ootb/issues/1034)) ([08c0809](https://github.com/red1oon/bim-ootb/commit/08c0809fdccf2178e0a2deb9c25413f8f9a9cb8a))

## [1.28.0](https://github.com/red1oon/bim-ootb/compare/v1.27.0...v1.28.0) (2026-07-26)


### ✨ Features

* **tour:** §TOUR-POLYLINE — Fly Tour flies the A* on-floor polyline, not node centroids ([#1012](https://github.com/red1oon/bim-ootb/issues/1012)) ([ee0b844](https://github.com/red1oon/bim-ootb/commit/ee0b8443b2e8f38abbbcace65693b61bc3aeeb00))
* **viewer:** single room-select cuboid now shows its own real door(s) ([#1016](https://github.com/red1oon/bim-ootb/issues/1016)) ([dbff9f4](https://github.com/red1oon/bim-ootb/commit/dbff9f49bf5494e2684dabcb48d10d049735530a))


### 🐛 Fixes

* **cinema:** §CINEMA_TURN_SLERP — the look-back was a ONE-FRAME 180° snap, not a turn ([#1018](https://github.com/red1oon/bim-ootb/issues/1018)) ([1ccc024](https://github.com/red1oon/bim-ootb/commit/1ccc0244a579d2761dbe3dd5349f21d9d56eebe5))
* **graph:** §G1-EXIT-IS-A-LIFT-DOOR step 1 — an `exit` node was a lift door; stop creating it ([#1014](https://github.com/red1oon/bim-ootb/issues/1014)) ([78036f6](https://github.com/red1oon/bim-ootb/commit/78036f66fc1fc58339b9a16002478e9f1de29a42))
* **graph:** bound the detour search (§DETOUR-MID-MARGIN) + explain the door-revisit wiggle instead of trading it for a longer line ([#1010](https://github.com/red1oon/bim-ootb/issues/1010)) ([34c0286](https://github.com/red1oon/bim-ootb/commit/34c028621f79ca2d5b7ecdfa0bcf31ac940c82d7))
* **graph:** Room→Path draws on real floor — raster union, door/stair thresholds, floor-plane raster (§17) ([#1006](https://github.com/red1oon/bim-ootb/issues/1006)) ([8356978](https://github.com/red1oon/bim-ootb/commit/8356978205879a4fdb02d218b167f8b6334af957))
* **sw:** serve buildings/patches/*.sql network-first — an updated DB patch could never reach a client ([#1009](https://github.com/red1oon/bim-ootb/issues/1009)) ([ffb71b1](https://github.com/red1oon/bim-ootb/commit/ffb71b176d7d2d22f8575c83bb98f5a9c6486557))
* **tour:** §SCRUB_BAR_LIFECYCLE — scrub bar returns after a canvas interrupt (11/11) ([#1002](https://github.com/red1oon/bim-ootb/issues/1002)) ([a2d01c7](https://github.com/red1oon/bim-ootb/commit/a2d01c7082b4e14b2a534ce36a8a5e0fc51671f8))
* **viewer:** §ROOM_PATH — split the misnamed rooms=[] into stops=[] and via=[] ([#1007](https://github.com/red1oon/bim-ootb/issues/1007)) ([491413f](https://github.com/red1oon/bim-ootb/commit/491413ffb4e3e277c23b7e7f4a61dfb7f4bf57d2))
* **viewer:** guarantee a fresh shadow reassert before Alt+S/Alt+C frame handoff (§PHOTO_SHADOW_FINALCAPTURE) ([#1004](https://github.com/red1oon/bim-ootb/issues/1004)) ([de7120f](https://github.com/red1oon/bim-ootb/commit/de7120f1d414996693b70c28e385d5694f89cc97))
* **viewer:** salvage MaxQ bakes that lose their IDB connection or WebGL context mid-run ([#1011](https://github.com/red1oon/bim-ootb/issues/1011)) ([8f7be57](https://github.com/red1oon/bim-ootb/commit/8f7be576473d24f773c2442105aa93f3462495bf))
* **viewer:** stop scene.js's throttled sky env-map regen from clobbering a staged HDRI (§ENVMAP_STOMP_GUARD) ([#1005](https://github.com/red1oon/bim-ootb/issues/1005)) ([9b01172](https://github.com/red1oon/bim-ootb/commit/9b01172f365c17be9fa6e3e6850230f0fd9e0546))

## [1.27.0](https://github.com/red1oon/bim-ootb/compare/v1.26.0...v1.27.0) (2026-07-25)


### ✨ Features

* **deploy:** §PATCH-PROVENANCE-GATE — mechanical pre-upload check for OCI patches ([#998](https://github.com/red1oon/bim-ootb/issues/998)) ([9f18562](https://github.com/red1oon/bim-ootb/commit/9f18562f9d6ad91c348fc96c8d15c18f365ab569))
* **graph:** §ROOM-SPINE-BRIDGE — connect stranded rooms to circulation; pathability 56%→86% ([#995](https://github.com/red1oon/bim-ootb/issues/995)) ([4a65a44](https://github.com/red1oon/bim-ootb/commit/4a65a44a4ff19f44abe3e4969f5edbd4203e4c5e))
* **tour:** §SCRUB_PANEL_DRAG — draggable Fly Tour scrub panel (10/10 witnesses) ([#1000](https://github.com/red1oon/bim-ootb/issues/1000)) ([52682b5](https://github.com/red1oon/bim-ootb/commit/52682b51704d4c6fce358dc122462e81122d76f2))
* **tour:** §TOUR_TIMELINE_SCRUB — continuous Fly Tour scrub bar, pose = f(T) ([#999](https://github.com/red1oon/bim-ootb/issues/999)) ([12ef411](https://github.com/red1oon/bim-ootb/commit/12ef411951792670b1536a1c9e7a110caf1ecc37))
* **viewer:** Cinema/MaxQ Alt+C timing — 6/6 dive-out, roll-to-stop, HDRI race fix ([#978](https://github.com/red1oon/bim-ootb/issues/978)) ([cbb8cae](https://github.com/red1oon/bim-ootb/commit/cbb8cae99bafc756afcd593978c79ce07e21d145))
* **viewer:** Fly Tour highlight-first routing — main hall → stairs → the rest ([#989](https://github.com/red1oon/bim-ootb/issues/989)) ([fab68d4](https://github.com/red1oon/bim-ootb/commit/fab68d4e026e22f430ac5c3ea69bb8cc83cbd3f5))


### 🐛 Fixes

* **graph:** §BRIDGE-ROUTED-LEGAL — gate room-spine bridges on a walkable ROUTE, not a straight chord ([#997](https://github.com/red1oon/bim-ootb/issues/997)) ([abc48cd](https://github.com/red1oon/bim-ootb/commit/abc48cd5922afe9dfc8ac56e7a79e5f65cc2adb2))
* **graph:** §BRIDGE-WALL-LEGAL — gate room-spine bridges on a measured chord ([#996](https://github.com/red1oon/bim-ootb/issues/996)) ([290c6be](https://github.com/red1oon/bim-ootb/commit/290c6be49e3376ebfa657fd2a01d6eeb4c51dd9a))
* **viewer:** bump TOUR_CACHE_VER v12→v13 — §HL-FIRST was masked by a stale cached route ([#991](https://github.com/red1oon/bim-ootb/issues/991)) ([5b8c071](https://github.com/red1oon/bim-ootb/commit/5b8c071846bcceff2841d3fd8494c0ed165e28b1))
* **viewer:** Cinema orbit — symmetric smooth ease, MaxQ HDRI wait, exit-gaze corner fix ([#979](https://github.com/red1oon/bim-ootb/issues/979)) ([8d12254](https://github.com/red1oon/bim-ootb/commit/8d1225422f256de4c5c4806d4dd5b55ace176e30))
* **viewer:** Fly Tour — SUSPECT_OPEN rooms are eligible highlight destinations ([#994](https://github.com/red1oon/bim-ootb/issues/994)) ([b951cae](https://github.com/red1oon/bim-ootb/commit/b951caeabdfc2cf64f5e631be055015cfa1a0b85))
* **viewer:** Fly Tour flyPath — bound look-ahead to absolute distance, not fraction of total path ([#986](https://github.com/red1oon/bim-ootb/issues/986)) ([119b5f0](https://github.com/red1oon/bim-ootb/commit/119b5f0d56d0f69517fd05e4f4601f57fa5af55f))
* **viewer:** Fly Tour interior pacing — 0.3x baseline + real-turn-angle slowdown, 2x entrance zoom ([#980](https://github.com/red1oon/bim-ootb/issues/980)) ([45d22b5](https://github.com/red1oon/bim-ootb/commit/45d22b522fb57b4493198e831944359092738b4e))
* **viewer:** Fly Tour interior pacing — measure line-of-sight ahead, not omnidirectional min ([#985](https://github.com/red1oon/bim-ootb/issues/985)) ([6938759](https://github.com/red1oon/bim-ootb/commit/6938759b4c44dc55b3da612141e71d2d208b3091))
* **viewer:** Fly Tour pacing — narrow clamp again + collapse to single PACE_SWING knob ([#988](https://github.com/red1oon/bim-ootb/issues/988)) ([c722195](https://github.com/red1oon/bim-ootb/commit/c7221953bf15f300ca6b10f7c18d885c8736878b))
* **viewer:** Fly Tour pacing — narrow inverse-distance clamp range, less extreme ([#987](https://github.com/red1oon/bim-ootb/issues/987)) ([077391d](https://github.com/red1oon/bim-ootb/commit/077391d30d3df28461d13df726c426d6bc12c12a))
* **viewer:** Fly Tour pacing v2 — real height/distance-based inverse law (orphaned from [#980](https://github.com/red1oon/bim-ootb/issues/980)) ([#984](https://github.com/red1oon/bim-ootb/issues/984)) ([3918140](https://github.com/red1oon/bim-ootb/commit/39181404cadf27c59d06743d4b6f5dc86adde619))


### ⚡ Performance

* **viewer:** object-count fix + walkTick damping fix (LTU 200-270ms→86.7ms) ([#981](https://github.com/red1oon/bim-ootb/issues/981)) ([1c2a625](https://github.com/red1oon/bim-ootb/commit/1c2a625b4f9688b369314d7f8811a088beea18cf))
* **viewer:** skip redundant shadow-reassert traversals in Alt+S/Alt+C ([#983](https://github.com/red1oon/bim-ootb/issues/983)) ([0760a2b](https://github.com/red1oon/bim-ootb/commit/0760a2b1d57a0d6e5c2a831062317e43ebaf6402))


### 📝 Documentation

* **readme:** refresh stale commit/PR/module/building counts ([#992](https://github.com/red1oon/bim-ootb/issues/992)) ([754ce8d](https://github.com/red1oon/bim-ootb/commit/754ce8d11738b24364ee44693dda9baae1df8f4f))

## [1.26.0](https://github.com/red1oon/bim-ootb/compare/v1.25.0...v1.26.0) (2026-07-22)


### ✨ Features

* **viewer:** R room-cycle + Home fill-frame keyboard shortcuts ([#969](https://github.com/red1oon/bim-ootb/issues/969)) ([ed1caa5](https://github.com/red1oon/bim-ootb/commit/ed1caa5e256822e952d499e7cd048167800baee3))
* **viewer:** room-graph portal PVS, step 2 (FLY_TOUR_DLOD_SCALE.md §16) ([#971](https://github.com/red1oon/bim-ootb/issues/971)) ([cb503f4](https://github.com/red1oon/bim-ootb/commit/cb503f4bee5ba3b234799b7a2531ffed871421f6))

## [1.25.0](https://github.com/red1oon/bim-ootb/compare/v1.24.0...v1.25.0) (2026-07-22)


### ✨ Features

* **erp:** Confirm & Post — Generate-Shipments/Invoices/PO results now actually commit ([#960](https://github.com/red1oon/bim-ootb/issues/960)) ([81518d2](https://github.com/red1oon/bim-ootb/commit/81518d2bf725dd5c27a9d48833fd23e3c05bba51))
* **room-path:** raster-constrained A* polyline — the drawn route hugs real floor (§13 Stage B) ([#967](https://github.com/red1oon/bim-ootb/issues/967)) ([302f694](https://github.com/red1oon/bim-ootb/commit/302f694ea4ae51bfaba6c576571daa161cf77ec1))
* **rooms:** §ROOM_WALKER_VERSION_STAMP stage 3 — HHS-only version-check pilot ([#939](https://github.com/red1oon/bim-ootb/issues/939)) ([811a7e3](https://github.com/red1oon/bim-ootb/commit/811a7e3f3180460f796e73e17158e080fe485964))
* **rooms:** §ROOM_WALKER_VERSION_STAMP stage 4 — widen version-check fleet-wide ([#947](https://github.com/red1oon/bim-ootb/issues/947)) ([34e6495](https://github.com/red1oon/bim-ootb/commit/34e6495237b7f8231082e5c0edf5887d0c3b1a61))
* **viewer:** 'o' DLOD-nav warms rooms via the existing ensureRooms path (idle-deferred) ([#942](https://github.com/red1oon/bim-ootb/issues/942)) ([b48a576](https://github.com/red1oon/bim-ootb/commit/b48a57676ab740826be5ac2db13a3e8b0a4062b4))
* **viewer:** GPU capability degradation warning (FLY_TOUR_DLOD_SCALE.md §14) ([#965](https://github.com/red1oon/bim-ootb/issues/965)) ([9e33777](https://github.com/red1oon/bim-ootb/commit/9e337773913cc024503fa77c6d8bfedfefe4d529))
* **viewer:** log active CACHE_VERSION at page onset (§BUILD_VERSION) ([#951](https://github.com/red1oon/bim-ootb/issues/951)) ([9bf2688](https://github.com/red1oon/bim-ootb/commit/9bf26881d6dcf2b05b8294951d6fd8fd45767857))
* **viewer:** room-mismatch demote, step 1 (FLY_TOUR_DLOD_SCALE.md §13) ([#962](https://github.com/red1oon/bim-ootb/issues/962)) ([e84a079](https://github.com/red1oon/bim-ootb/commit/e84a079e6e36f1c52cd485c7a8f1f090fb65c922))
* **viewer:** status-bar confirmation on Nav LOD toggle (user ask) — ON/OFF message, 5s auto-clear ([#941](https://github.com/red1oon/bim-ootb/issues/941)) ([7ba7537](https://github.com/red1oon/bim-ootb/commit/7ba75378e9c35a62eb385ac9c6b584e51240ce65))


### 🐛 Fixes

* **cinema:** spin-at-wall — glazing hits no longer trigger avoidance nudging (prompts/PHOTOREAL_STILL_RENDER.md §Issue 2a) ([#958](https://github.com/red1oon/bim-ootb/issues/958)) ([57a0f4d](https://github.com/red1oon/bim-ootb/commit/57a0f4dcef6d552f80822ed346cb35df96c57ad4))
* **disc-walker:** STOREY-ZBAND — measured-interval Z guard for hostBind SIDE selection ([#963](https://github.com/red1oon/bim-ootb/issues/963)) ([e5dd2bf](https://github.com/red1oon/bim-ootb/commit/e5dd2bf38575ae8217436384275cc9a71f8f7451))
* **erp:** C_Order.DeliveryRule/InvoiceRule now derive real AD_Column defaults, not left undefined ([#955](https://github.com/red1oon/bim-ootb/issues/955)) ([e27d1bf](https://github.com/red1oon/bim-ootb/commit/e27d1bfbdc0861c52014dc46aa7d54de869ae4e6))
* **erp:** child-tab New forms seed their locked parent-link FK with the real parent pk ([#956](https://github.com/red1oon/bim-ootb/issues/956)) ([0269cec](https://github.com/red1oon/bim-ootb/commit/0269cec26b077f23c76ed8ad204cf02bc342c98a))
* **erp:** cleanVals lets hook-derived CREATE fields ride the op — M_Warehouse_ID no longer dropped ([#944](https://github.com/red1oon/bim-ootb/issues/944)) ([b70f1ba](https://github.com/red1oon/bim-ootb/commit/b70f1baee406ea3614808085f846b0da7c4480e7))
* **erp:** fold the op-log overlay into the Generate-Shipments/Invoices order picker ([#938](https://github.com/red1oon/bim-ootb/issues/938)) ([2033997](https://github.com/red1oon/bim-ootb/commit/20339977ad6602d28e3d40cec08dce2d5ff988e2))
* **erp:** Generate-Shipments/Invoices handlers fold the op-log overlay, not just the raw base table ([#948](https://github.com/red1oon/bim-ootb/issues/948)) ([573a29f](https://github.com/red1oon/bim-ootb/commit/573a29f42687297b5703861149ec30c958e4c403))
* **erp:** listTip's stdDefaults fold writes lowercase columns, not mixed-case — fixes AD_Org_ID=NaN ([#968](https://github.com/red1oon/bim-ootb/issues/968)) ([e73c23c](https://github.com/red1oon/bim-ootb/commit/e73c23cd9e94494b7d5e24a25778ebfc4581b46a))
* **erp:** Sales vs Purchase Order windows now derive a real, distinct DocType/IsSOTrx ([#953](https://github.com/red1oon/bim-ootb/issues/953)) ([e9a35c7](https://github.com/red1oon/bim-ootb/commit/e9a35c7d2ea7ac61300eea4734c1f25db14c261e))
* **raster:** split-DB-aware walkable-raster build — Terminal slabs 0/174 → 174/174 ([#964](https://github.com/red1oon/bim-ootb/issues/964)) ([f60344a](https://github.com/red1oon/bim-ootb/commit/f60344a64142caad38f47c4b61b9fe8b4ce943c1))
* **room-graph:** tag door-carrying service rooms for routing (close §10 gap) ([#961](https://github.com/red1oon/bim-ootb/issues/961)) ([03a6cb7](https://github.com/red1oon/bim-ootb/commit/03a6cb702693806c87240b000f29a377247a55bb))
* **room-graph:** utility-room routing penalty in shared Dijkstra weighting ([#959](https://github.com/red1oon/bim-ootb/issues/959)) ([6209f54](https://github.com/red1oon/bim-ootb/commit/6209f54971dfa21f4e79c0834242a0da0b29eca3))
* **rooms:** Find Panel Room lens calls A.ensureRooms() itself — no longer depends on Fly/Cinema/DLOD warming it first ([#954](https://github.com/red1oon/bim-ootb/issues/954)) ([df5def1](https://github.com/red1oon/bim-ootb/commit/df5def1a26408be531ad60db68cde46078e43f42))
* **rooms:** port containment storey-alias fix to room_walker.js (JS twin) ([#950](https://github.com/red1oon/bim-ootb/issues/950)) ([1db5117](https://github.com/red1oon/bim-ootb/commit/1db511785e49ffa2f760e7c727ffcd495ee51f9b))
* **staffage:** Alt+P camera-room avoidance — dd floor + lateral-fan scaling (prompts/PHOTOREAL_STILL_RENDER.md §Issue 1) ([#957](https://github.com/red1oon/bim-ootb/issues/957)) ([33f20c9](https://github.com/red1oon/bim-ootb/commit/33f20c9592d4a50667506db1ee70bb09b25d3e7a))
* **tour:** IDB route cache + single planning pass — Fly instant on repeat/refresh (TOUR_ROUTE_CACHE.md §5); quiet §PILL_SYNC/§DLOD_NAV log spam ([#940](https://github.com/red1oon/bim-ootb/issues/940)) ([b10f2dd](https://github.com/red1oon/bim-ootb/commit/b10f2dd7303e8dbf7f13b786ceb732f72aa602b8))
* **viewer:** §CINEMA_SPACE_MEP_SKIP — dive candidates dominated by MEP/plant elements are excluded ([#949](https://github.com/red1oon/bim-ootb/issues/949)) ([9d070e2](https://github.com/red1oon/bim-ootb/commit/9d070e2bac4c067ee4e067b89466bf0434c181fc))
* **viewer:** §MAXQ_STREAM_FIRST — MaxQ waits for geometry streaming before baking ([#945](https://github.com/red1oon/bim-ootb/issues/945)) ([8e57fb8](https://github.com/red1oon/bim-ootb/commit/8e57fb8a549cb8ff7f2a6390cfa1d445b566c470))
* **viewer:** bust Fly tour route cache on stage-3 version recompile ([#946](https://github.com/red1oon/bim-ootb/issues/946)) ([7e20d3f](https://github.com/red1oon/bim-ootb/commit/7e20d3f3d9547f76dcf8f43288768338bf93a87a))
* **viewer:** Nav LOD findable + 'o' shortcut — v1 registered the entry in no drawer list (user: can't find icon; 'b' taken by Background) ([#936](https://github.com/red1oon/bim-ootb/issues/936)) ([2a80960](https://github.com/red1oon/bim-ootb/commit/2a80960fb6ee7d7047ab3baedd295d71b42148fc))
* **viewer:** NEEDLE_VERSION_STALE/FRAME_STALE log at console.log, not warn ([#952](https://github.com/red1oon/bim-ootb/issues/952)) ([1088805](https://github.com/red1oon/bim-ootb/commit/1088805448f89a1ff36fe6b6402390d76de07c36))


### ⚡ Performance

* **viewer:** chunked DLOD-nav evaluation — kills the 42ms in-flight eval hitch (user: 'still lagging in flight') ([#943](https://github.com/red1oon/bim-ootb/issues/943)) ([af6f492](https://github.com/red1oon/bim-ootb/commit/af6f492a17e58e73f8d1e033d426bc45d7a943b9))

## [1.24.0](https://github.com/red1oon/bim-ootb/compare/v1.23.0...v1.24.0) (2026-07-21)


### ✨ Features

* **cinema:** §CINEMA_FLAT_ENDING — monotonic glide to a held, flat orbit ending ([#923](https://github.com/red1oon/bim-ootb/issues/923)) ([a5b65fd](https://github.com/red1oon/bim-ootb/commit/a5b65fd06d6bff04ff6a79e3c561858bbab36ef6))
* **cinema:** §CINEMA_ORBIT_V2 — the whole route redesigned per live-trial feedback ([#925](https://github.com/red1oon/bim-ootb/issues/925)) ([3df154f](https://github.com/red1oon/bim-ootb/commit/3df154f87b53595093df5f5e81a701c4b17ae329))
* **erp:** multi-device roster verification for cross-device DocAction attribution (W-MULTI-DEVICE-VERIFY) ([#932](https://github.com/red1oon/bim-ootb/issues/932)) ([352f441](https://github.com/red1oon/bim-ootb/commit/352f441f348b669392b702de700acf4ccd824ecd))
* **rooms:** §ROOM_WALKER_VERSION_STAMP stages 1+2 — sync room_walker.js port + cache-bust ([#934](https://github.com/red1oon/bim-ootb/issues/934)) ([793a054](https://github.com/red1oon/bim-ootb/commit/793a054c1b606600fc084c079af04b40af3d619d))
* **schedule:** add PMXML/XER writers — the missing P6 write-back (prompts/XER_PMXML_WRITER_LANE.md) ([#911](https://github.com/red1oon/bim-ootb/issues/911)) ([2264092](https://github.com/red1oon/bim-ootb/commit/2264092fd168dbaa625eb93a648d083069b28ad0))
* **time-machine:** DLOD Phase 3 — box-proxy inactive-built elements by construction-time activity ([#918](https://github.com/red1oon/bim-ootb/issues/918)) ([4e9be99](https://github.com/red1oon/bim-ootb/commit/4e9be99dbcb6a237c1657aab6294c5e958efc002))
* **time-machine:** DLOD Phase 3 redesign — view-based, not time-based (user ask) ([#920](https://github.com/red1oon/bim-ootb/issues/920)) ([62b126e](https://github.com/red1oon/bim-ootb/commit/62b126e81c15e86a0f9275d0073424c712f83692))
* **tour:** §TOUR_CACHE — cache the computed Fly Tour route per building (16.5s → 0.4s repeat activation on LTU) ([#917](https://github.com/red1oon/bim-ootb/issues/917)) ([4ccf5ef](https://github.com/red1oon/bim-ootb/commit/4ccf5ef335b7f05511c47fec076f04abaa62ff81))
* **viewer:** nav-scope DLOD box-proxy — Fly Tour/free-orbit LOD for large buildings (FLY_TOUR_DLOD_SCALE.md §9) ([#935](https://github.com/red1oon/bim-ootb/issues/935)) ([29b7735](https://github.com/red1oon/bim-ootb/commit/29b7735d628ab443c593c7f7c237e4e955334867))


### 🐛 Fixes

* **cinema:** §CINEMA_SPACE_ENCLOSED_SKIP — skip disqualified dive candidates before bbox-centre ([#933](https://github.com/red1oon/bim-ootb/issues/933)) ([4a24cde](https://github.com/red1oon/bim-ootb/commit/4a24cde3d567094d7dbfb089f43bc44022d8b70c))
* **erp:** install the device signer + preserve gid/sig/branch_id through a relay rebase (W-REBASE-ATTRIB) ([#930](https://github.com/red1oon/bim-ootb/issues/930)) ([cb58306](https://github.com/red1oon/bim-ootb/commit/cb58306e30b881d8b4debf311519f506cfe599f4))
* **erp:** Sales Order child tab was binding to a stale parent order ([#928](https://github.com/red1oon/bim-ootb/issues/928)) ([5044d0d](https://github.com/red1oon/bim-ootb/commit/5044d0d11958de757043a775f901b15e6592cbe3))
* **history:** back-arrow no longer mints a spurious forward dot mid-scrub ([#924](https://github.com/red1oon/bim-ootb/issues/924)) ([bbf8c9e](https://github.com/red1oon/bim-ootb/commit/bbf8c9edac255550dc1a8c33ace1a1c2ad4d940e))
* **tests:** witness_disc_density D3 oracle — true-midpoint grid + per-host footprint for bound fixtures ([#929](https://github.com/red1oon/bim-ootb/issues/929)) ([ed1aafd](https://github.com/red1oon/bim-ootb/commit/ed1aafd8fc2254cb18b46aa671c0aed3643cdc41))
* **time-machine:** DLOD Phase 3 boxes → wireframe, not solid (user ask) ([#919](https://github.com/red1oon/bim-ootb/issues/919)) ([490c768](https://github.com/red1oon/bim-ootb/commit/490c76810d8f9249bc6c9e87f9f38ab127de9aeb))
* **time-machine:** startPlayback wrap warps render via renderAtTime — last cursor-pre-mutation sites ([#912](https://github.com/red1oon/bim-ootb/issues/912) audit) ([#916](https://github.com/red1oon/bim-ootb/issues/916)) ([43b9eb5](https://github.com/red1oon/bim-ootb/commit/43b9eb583cb779b2473c52f98cd68797634207ce))
* **time-machine:** stop pre-mutating _cursor before renderAtTime — fixes playback freeze under Phase 2 delta skip ([#912](https://github.com/red1oon/bim-ootb/issues/912)) ([58a9f2a](https://github.com/red1oon/bim-ootb/commit/58a9f2a93687945231c21d5a8e5feea8f38e1a79))
* **tm:** §DLOD_TM_CAMGUARD — box→real restore was skipped on camera-only ticks ([#927](https://github.com/red1oon/bim-ootb/issues/927)) ([ee57a3e](https://github.com/red1oon/bim-ootb/commit/ee57a3e40e06a6b4efdd378bca2ed81eba5ae8a6))
* **tour:** §IDLE-PARK wake missing in _startFlyTour — cinematic tour built but never ticked (LTU freeze) ([#914](https://github.com/red1oon/bim-ootb/issues/914)) ([a71a699](https://github.com/red1oon/bim-ootb/commit/a71a699167e87c59b5aa96ee48d26a2d40f5e5b4))
* **tour:** §TOUR_CACHE self-heals on quota-exceeded — evict stale keys and retry (prompts/TOUR_ROUTE_CACHE.md §4) ([#926](https://github.com/red1oon/bim-ootb/issues/926)) ([2353e1d](https://github.com/red1oon/bim-ootb/commit/2353e1dfe1211837be99ef9051f97ef80b10d9ec))
* **viewer:** §BBOX_GHOST_STUCK_RESET + §BBOX_GHOST_RAYCAST_FILTER — the merged-ghost shell never reverted, and raycasts never learned to ignore it ([#921](https://github.com/red1oon/bim-ootb/issues/921)) ([ddd25bd](https://github.com/red1oon/bim-ootb/commit/ddd25bd44406d8ff8c42b0dd06082a00e448b75d))
* **viewer:** §CINEMA_GHOST_RESET — Alt+C leaves ghost bbox/x-ray shell stuck visible ([#931](https://github.com/red1oon/bim-ootb/issues/931)) ([c6fe5b6](https://github.com/red1oon/bim-ootb/commit/c6fe5b6864a6c64d3576fc0d0982435de987e792))


### ⚡ Performance

* **time-machine:** §PERF_INCR Phase 2 — delta skip now engages under Shadow/Alt-G ([#909](https://github.com/red1oon/bim-ootb/issues/909)) ([98416d9](https://github.com/red1oon/bim-ootb/commit/98416d952268fc3f851959aeae9749eb29082279))

## [1.23.0](https://github.com/red1oon/bim-ootb/compare/v1.22.0...v1.23.0) (2026-07-19)


### ✨ Features

* **cinema:** §CINEMA_RECIPROCAL — the start pose authors the whole film, ending included ([#897](https://github.com/red1oon/bim-ootb/issues/897)) ([1b27126](https://github.com/red1oon/bim-ootb/commit/1b27126016f5247f876557822c1e91b654457b53))
* **cinema:** §CINEMA_SIMPLE — one routine, pivot fixed, exit chosen by facing ([#902](https://github.com/red1oon/bim-ootb/issues/902)) ([d647891](https://github.com/red1oon/bim-ootb/commit/d6478912c44ce6ee27815b8bfb2f424d33f41e6e))
* **viewer:** §MAXQ_MP4 — MaxQ exports mp4/H.264, so the movie plays on iPhone/WhatsApp ([#895](https://github.com/red1oon/bim-ootb/issues/895)) ([f913b67](https://github.com/red1oon/bim-ootb/commit/f913b67b7a0af340ca06a2539e224d65f2359c88))


### 🐛 Fixes

* **cinema:** §CINEMA_POV_CONTINUITY — the film must BEGIN at the authored pose ([#900](https://github.com/red1oon/bim-ootb/issues/900)) ([d5748d6](https://github.com/red1oon/bim-ootb/commit/d5748d6a240eed5299453b61b8c1a59d35ce9d65))
* **cinema:** §CINEMA_THEME — theme arrives AFTER the ease-back; rotation never unwinds ([#901](https://github.com/red1oon/bim-ootb/issues/901)) ([5c11be1](https://github.com/red1oon/bim-ootb/commit/5c11be1d6748681bb20e8bb7d741b8dc536a5e69))
* **sw:** bump CACHE_VERSION v813 -&gt; v814 — two merged PRs both claimed v813 ([#899](https://github.com/red1oon/bim-ootb/issues/899)) ([dc17fd0](https://github.com/red1oon/bim-ootb/commit/dc17fd0a0ba508f74835bbc8b7057b097de99d02))
* **time-machine:** §PERF_INCR event index thrashed every tick on LTU — was a net regression ([#906](https://github.com/red1oon/bim-ootb/issues/906)) ([eab9248](https://github.com/red1oon/bim-ootb/commit/eab92488c4da7488dbb3c4c5c54a02d9e9e944d2))
* **viewer:** §MAXQ_IDB — MaxQ bake no longer deadlocks silently on IndexedDB open ([#894](https://github.com/red1oon/bim-ootb/issues/894)) ([eebf9e7](https://github.com/red1oon/bim-ootb/commit/eebf9e73a13312bd38c6f4a138320faf8844947e))
* **viewer:** §STAFFAGE — cars can NEVER be indoors (user ruling); retire the car-park ceiling allowance ([#904](https://github.com/red1oon/bim-ootb/issues/904)) ([2b67445](https://github.com/red1oon/bim-ootb/commit/2b6744531a6b8b259f6c199767afdd717a5a9d20))
* **viewer:** §STAFFAGE_CLEARANCE — no trees/cars in the Terminal hall, no figure inside a mesh ([#903](https://github.com/red1oon/bim-ootb/issues/903)) ([6d00ecb](https://github.com/red1oon/bim-ootb/commit/6d00ecb52b3981d8e451bd737a89fa662f4db914))
* **viewer:** §STAFFAGE_SEAT_CLASS — seated staffage no longer placed inside tables ([#898](https://github.com/red1oon/bim-ootb/issues/898)) ([9d17619](https://github.com/red1oon/bim-ootb/commit/9d1761976d4a0534155bc3b1b39d6990313579ae))


### ⚡ Performance

* **viewer:** TM incremental render + silence per-tick playback logging (re-applies orphaned [#891](https://github.com/red1oon/bim-ootb/issues/891) tail) ([#905](https://github.com/red1oon/bim-ootb/issues/905)) ([fa7b4ef](https://github.com/red1oon/bim-ootb/commit/fa7b4ef34e004f9979df8fe30e44d4b3fb5b2ded))

## [1.22.0](https://github.com/red1oon/bim-ootb/compare/v1.21.0...v1.22.0) (2026-07-19)


### ✨ Features

* **cinema:** SSAA supersampling for Cinema Orbit + measured 15-&gt;24fps + composer module-graph precache ([#880](https://github.com/red1oon/bim-ootb/issues/880)) ([0acfcf8](https://github.com/red1oon/bim-ootb/commit/0acfcf89e44ec6c4358ad61ce107c81fcdfe271a))
* **staffage:** wide-radius fallback for people/cars on large buildings ([#881](https://github.com/red1oon/bim-ootb/issues/881)) ([b5bb932](https://github.com/red1oon/bim-ootb/commit/b5bb93217939384819320335b33e5c464a39fa3a))
* **time-machine:** §GROUP_SPARK frontier sparks — replaces the reverted [#866](https://github.com/red1oon/bim-ootb/issues/866) halo ([#891](https://github.com/red1oon/bim-ootb/issues/891)) ([b6edf76](https://github.com/red1oon/bim-ootb/commit/b6edf76c546341e22938ca91515efd8e000ea7e3))
* **time-machine:** frontier halo glow, shines through occluders, hot-to-cool by progress ([#866](https://github.com/red1oon/bim-ootb/issues/866)) ([28e4b9c](https://github.com/red1oon/bim-ootb/commit/28e4b9cc3b0824a78d997fcc06db2109c81df030))
* **ui:** "processing..." pulse on the Alt+S/Alt+P Palette icons ([#876](https://github.com/red1oon/bim-ootb/issues/876)) ([cdcfdcd](https://github.com/red1oon/bim-ootb/commit/cdcfdcd0b3110857a43ae19e80023e315390656e))
* **ui:** Alt+S/Alt+P icon row in Palette panel; move Fly to Navigate ([#874](https://github.com/red1oon/bim-ootb/issues/874)) ([c1de0e4](https://github.com/red1oon/bim-ootb/commit/c1de0e436afaa44957598505f99ef1077f565a59))
* **viewer:** §CINEMA_INDOOR — indoor start gets a dramatic exit prelude on the shared orbit path ([#889](https://github.com/red1oon/bim-ootb/issues/889)) ([05b7be1](https://github.com/red1oon/bim-ootb/commit/05b7be18b010627572731f1bcefb06e304d9e06f))
* **viewer:** §MAXQ_LOADED version fingerprint + per-frame ETA in §MAXQ_FRAME/status ([#888](https://github.com/red1oon/bim-ootb/issues/888)) ([84a2979](https://github.com/red1oon/bim-ootb/commit/84a297919621dd9480d9d85893ed08f11a51c0b7))
* **viewer:** §MAXQ_PREVIEW — 10s real-time path rehearsal before the bake ([#890](https://github.com/red1oon/bim-ootb/issues/890)) ([6a4bb70](https://github.com/red1oon/bim-ootb/commit/6a4bb70b50f7c46807a3e236b6468be9f7517c05))
* **viewer:** §MAXQ_WAKELOCK — screen wake lock holds the bake alive on unattended machines ([#893](https://github.com/red1oon/bim-ootb/issues/893)) ([7335bb5](https://github.com/red1oon/bim-ootb/commit/7335bb5b77a081f759585ee723d6cb24b65d7ef1))
* **viewer:** Alt+M Max-Quality Orbiter export — full Alt+S fold per frame, IDB frames, replay-record stitch ([#884](https://github.com/red1oon/bim-ootb/issues/884)) ([280f066](https://github.com/red1oon/bim-ootb/commit/280f066d095e06daf56c697a70430120bdd7d6ca))
* **viewer:** MaxQ cancel saves the partial movie (§MAXQ_PARTIAL) ([#887](https://github.com/red1oon/bim-ootb/issues/887)) ([62d7a0f](https://github.com/red1oon/bim-ootb/commit/62d7a0f23b598cbec7409673250c6330341f7ddb))
* **viewer:** MaxQ movie replaces live-capture orbit at the cinema icon / Alt+C ([#885](https://github.com/red1oon/bim-ootb/issues/885)) ([8e1aac4](https://github.com/red1oon/bim-ootb/commit/8e1aac4b2ec58c2f42f1e9a996cc033350c0a1df))
* **viewer:** staffage formula (4 trees/1 car/3 pax per press) + randomized clash-only capping ([#875](https://github.com/red1oon/bim-ootb/issues/875)) ([ae5b298](https://github.com/red1oon/bim-ootb/commit/ae5b29822873844e29f95e0c9a32ca2b7ba83737))
* **viewer:** staffage redesign — frame-focused, additive, save-persisted ([#868](https://github.com/red1oon/bim-ootb/issues/868)) ([d53a477](https://github.com/red1oon/bim-ootb/commit/d53a477064bdaa623ba8f88a6be1d3d1ec2837ea))


### 🐛 Fixes

* **cache:** fall back to unversioned IDB open when bim_ootb_cache is already past v2 ([#878](https://github.com/red1oon/bim-ootb/issues/878)) ([b5ff937](https://github.com/red1oon/bim-ootb/commit/b5ff9375295f6b7109511fa1fb77680c82eb3921))
* **schedule:** cap concurrent crews per trade project-wide, cascading floor-by-floor ([#864](https://github.com/red1oon/bim-ootb/issues/864)) ([8af5bcc](https://github.com/red1oon/bim-ootb/commit/8af5bcc4cf2700b4f3c0a153648c004e563766e8))
* **staffage:** Alt+P never yields zero of a kind + per-car paint colors ([#883](https://github.com/red1oon/bim-ootb/issues/883)) ([32962f9](https://github.com/red1oon/bim-ootb/commit/32962f986c8353fba03d7f44e76c283e834b227c))
* **time-machine:** bump _GANTT_CACHE_VERSION 3→4 (§STOREY-Z fix missed the cache-bust step) ([#871](https://github.com/red1oon/bim-ootb/issues/871)) ([9cf6abc](https://github.com/red1oon/bim-ootb/commit/9cf6abc1cb732f908ae79c97a3b3a22ad41f48be))
* **time-machine:** reassign no-storey elements to nearest real storey by Z (mini-Gantt "all at once") ([#869](https://github.com/red1oon/bim-ootb/issues/869)) ([926bd20](https://github.com/red1oon/bim-ootb/commit/926bd204c4d0b7bbf17a738e992301fa84c72517))
* **time-machine:** stagger per-element reveal within a captured phase's date window ([#882](https://github.com/red1oon/bim-ootb/issues/882)) ([6c786a8](https://github.com/red1oon/bim-ootb/commit/6c786a8ca0f4c380542e6b0c5d89bd34b5d8269d))
* **time-machine:** trim mini-Gantt bar span to p2-p98 (excludes mistagged-element outliers) ([#873](https://github.com/red1oon/bim-ootb/issues/873)) ([aa57fc3](https://github.com/red1oon/bim-ootb/commit/aa57fc367e659db0b24c291a7886a1eacb9f41bc))
* **viewer:** facade pax minimal — 1 standing figure per press, not 3, no walking at entrance ([#870](https://github.com/red1oon/bim-ootb/issues/870)) ([f1cb4c9](https://github.com/red1oon/bim-ootb/commit/f1cb4c9c06c0a1fab27c4544bede240cda191b31))
* **viewer:** ghost bbox grating on load — 3 placeholder row producers missed the [#839](https://github.com/red1oon/bim-ootb/issues/839) column shift ([#877](https://github.com/red1oon/bim-ootb/issues/877)) ([6774257](https://github.com/red1oon/bim-ootb/commit/6774257beb9b031cfda996f6406ffe255c6fc9cd))
* **viewer:** pax placement generalizes to complex footprints (Terminal was landing 0 pax) ([#879](https://github.com/red1oon/bim-ootb/issues/879)) ([ee20bbe](https://github.com/red1oon/bim-ootb/commit/ee20bbe1c31bc04be57e5b7053e57215317fe8f7))
* **viewer:** staffage ground-snap over atrium voids + no indoor trees + rolling MaxQ ETA ([#892](https://github.com/red1oon/bim-ootb/issues/892)) ([80967f8](https://github.com/red1oon/bim-ootb/commit/80967f872e47a9256b1859dbe2cbe09b7f04c22f))
* **viewer:** staffage occlusion, camera-facing facade pose, car clearance + colour ([#872](https://github.com/red1oon/bim-ootb/issues/872)) ([f295ac1](https://github.com/red1oon/bim-ootb/commit/f295ac1977c7b7e73bb621d6c22a8e54694845d6))


### ♻️ Refactors

* **viewer:** extract §CINEMA_PATH shared orbit plan; MaxQ flies the identical cinematic path ([#886](https://github.com/red1oon/bim-ootb/issues/886)) ([bae786e](https://github.com/red1oon/bim-ootb/commit/bae786e08c28bc507dcfa5d6f137b83a49d3f9e6))

## [1.21.0](https://github.com/red1oon/bim-ootb/compare/v1.20.0...v1.21.0) (2026-07-18)


### ✨ Features

* **room-lens:** differentiate room-shell colours — restroom/kitchen/bedroom + synthetic-honesty ([#847](https://github.com/red1oon/bim-ootb/issues/847)) ([3cfedd7](https://github.com/red1oon/bim-ootb/commit/3cfedd77075ad0d1a0e67726d5d20510a398e944))
* **time-machine:** high-quality Movie Export — Alt+S-quality per storyboard beat ([#849](https://github.com/red1oon/bim-ootb/issues/849)) ([a25418e](https://github.com/red1oon/bim-ootb/commit/a25418e0fd7fa5b59751d38e3a3a79a0e3ee50a9))


### 🐛 Fixes

* **guide-shots:** Task-2 diagnosis + fix — camera/styling bug, not a rendering defect ([#838](https://github.com/red1oon/bim-ootb/issues/838)) ([01bc0b6](https://github.com/red1oon/bim-ootb/commit/01bc0b6681ecd44e68a5988d8ef7c38c3d7f7dd0))
* **modeller:** DiscWalker fixtures never borrow cat[0]'s mesh for an unmatched class ([#844](https://github.com/red1oon/bim-ootb/issues/844)) ([71950ed](https://github.com/red1oon/bim-ootb/commit/71950edd8191444c6284a243a4ee82a4078590cd))
* **modeller:** DiscWalker fixtures no longer z-fight against their own instanced twin ([#851](https://github.com/red1oon/bim-ootb/issues/851)) ([58334dd](https://github.com/red1oon/bim-ootb/commit/58334dd68a5b04b9fa1aa207c42b70fb39edbc51))
* **modeller:** X-ray reveal — correct glass/glow classification + depth-adaptive opacity ([#846](https://github.com/red1oon/bim-ootb/issues/846)) ([0885b74](https://github.com/red1oon/bim-ootb/commit/0885b74253b80637e2d6aaa9948ae62954bd1f75))
* **offline:** precache Alt+P staffage textures ([#860](https://github.com/red1oon/bim-ootb/issues/860)) ([b756228](https://github.com/red1oon/bim-ootb/commit/b7562289006794983fbf7d4085d827065b78b6f0))
* **offline:** precache EffectComposer/SSAO/Outline/TAA/RenderPass/OutputPass ([#861](https://github.com/red1oon/bim-ootb/issues/861)) ([e2da25f](https://github.com/red1oon/bim-ootb/commit/e2da25f23b4265dccda00ea7d50a8d3dae5e2445))
* **rates:** locale productivity deep-merge + gantt cache version bump ([#853](https://github.com/red1oon/bim-ootb/issues/853)) ([782e244](https://github.com/red1oon/bim-ootb/commit/782e2447831f3f13c5a4009bb77761d9c6503fa4))
* real car mesh never rendered (missing boundingSphere + render-loop race) ([#857](https://github.com/red1oon/bim-ootb/issues/857)) ([eb614be](https://github.com/red1oon/bim-ootb/commit/eb614bec666300eb78f5655cc27e6d3b61f65cb2))
* **sw:** bump CACHE_VERSION v792 -&gt; v793 (missed across [#852](https://github.com/red1oon/bim-ootb/issues/852)/[#853](https://github.com/red1oon/bim-ootb/issues/853)/[#859](https://github.com/red1oon/bim-ootb/issues/859)) ([#862](https://github.com/red1oon/bim-ootb/issues/862)) ([8e14c6f](https://github.com/red1oon/bim-ootb/commit/8e14c6f20d260343cecf6cb7e9717a2cabd468c4))
* **time-machine:** §TM_GI_HOLD_CAMGUARD — pose guard on the N8AO 300ms hold-converge loop ([#848](https://github.com/red1oon/bim-ootb/issues/848)) ([a13bb0d](https://github.com/red1oon/bim-ootb/commit/a13bb0dbb4cf30ce8adde7b4e70398107293cdfc))
* **time-machine:** drop #tm-share button, don't restore it ([#852](https://github.com/red1oon/bim-ootb/issues/852)) ([a5f0415](https://github.com/red1oon/bim-ootb/commit/a5f0415099f2787c4fd24eb84d373b834a8149ee))
* **time-machine:** streaming re-sweeps TM visibility on new geometry arrival ([#859](https://github.com/red1oon/bim-ootb/issues/859)) ([8354c30](https://github.com/red1oon/bim-ootb/commit/8354c308081f99d8680382e601b17c184d0ac0bd))
* **viewer:** car mesh axis remap + ground offset; status bar shows car count (W-STAFFAGE-ZERO cont.) ([#858](https://github.com/red1oon/bim-ootb/issues/858)) ([3416b0b](https://github.com/red1oon/bim-ootb/commit/3416b0b90b29ee40c5bac18d5d6a81e7a263fc48))


### 📝 Documentation

* **disc-walker:** close out the double-render finding — fixed as PR [#851](https://github.com/red1oon/bim-ootb/issues/851) ([#855](https://github.com/red1oon/bim-ootb/issues/855)) ([7dadc88](https://github.com/red1oon/bim-ootb/commit/7dadc88a77764eebc1a77412cdd0928277d215c1))


### ⏪ Reverts

* retire Movie Export, Alt+G auto-engage, yellow frontier box ([#850](https://github.com/red1oon/bim-ootb/issues/850)) ([a3fc220](https://github.com/red1oon/bim-ootb/commit/a3fc220d01b8182919f048de9754e029f6e35a13))

## [1.20.0](https://github.com/red1oon/bim-ootb/compare/v1.19.0...v1.20.0) (2026-07-17)


### ✨ Features

* **time-machine:** re-accumulate Alt+G N8AO after ~300ms hold (polish held frame) ([#837](https://github.com/red1oon/bim-ootb/issues/837)) ([ac96aad](https://github.com/red1oon/bim-ootb/commit/ac96aad114b23e4b24b5714c11d9621f99ecbf55))
* **viewer:** §THIN-GRAPH-RECURE — one ✈ press self-cures stale compiled rooms ([#834](https://github.com/red1oon/bim-ootb/issues/834)) ([d7f5939](https://github.com/red1oon/bim-ootb/commit/d7f59392a1df578d70e1d0f25ae246f575d7c0ab))
* **viewer:** Alt+C for Cinema Orbit, add to Help palette, panel clicks soft-cancel not full-cancel ([#831](https://github.com/red1oon/bim-ootb/issues/831)) ([5c5f79a](https://github.com/red1oon/bim-ootb/commit/5c5f79a6b891d282efef4dbdc89b59dcd61e40a8))
* **viewer:** dramatic whole-ground reflectivity preset on tune HUD open ([#824](https://github.com/red1oon/bim-ootb/issues/824)) ([d8d64a8](https://github.com/red1oon/bim-ootb/commit/d8d64a81b0cbdb9af6311f39613e572c180d7f2c))
* **viewer:** Fly tour round 6 — corridor-spine itinerary, type dedupe, per-storey budget, real stair-flight climbs ([#815](https://github.com/red1oon/bim-ootb/issues/815)) ([531c1f1](https://github.com/red1oon/bim-ootb/commit/531c1f10669a23c83fb49508337c33db208b2b83))
* **viewer:** ground reflectivity sliders on the SSGI tune HUD ([#821](https://github.com/red1oon/bim-ootb/issues/821)) ([7eaef4d](https://github.com/red1oon/bim-ootb/commit/7eaef4de06c703966f4d615d7256255566c6843d))
* **viewer:** live SSGI tuning HUD for Alt+J, replaces blind guess/deploy cycles ([#818](https://github.com/red1oon/bim-ootb/issues/818)) ([a2c8dcc](https://github.com/red1oon/bim-ootb/commit/a2c8dcc91e0648a2b9285a4870a7befce4fa6b90))
* **viewer:** metal-strength dial drives full-surface puddle wetness, HUD close button ([#826](https://github.com/red1oon/bim-ootb/issues/826)) ([41b30c9](https://github.com/red1oon/bim-ootb/commit/41b30c9232e9110099b53b41772fd4bc817faac7))
* **viewer:** split tune HUD into Light/Noise groups, add denoiseKernel + ground metalness ([#822](https://github.com/red1oon/bim-ootb/issues/822)) ([b9b38a7](https://github.com/red1oon/bim-ootb/commit/b9b38a7f9b3442671c9ba5465e02b30df4eeaef4))


### 🐛 Fixes

* **viewer:** §MAJORITY-LEGAL tour gate — reject routes whose chords are mostly wall-illegal ([#835](https://github.com/red1oon/bim-ootb/issues/835)) ([2d57051](https://github.com/red1oon/bim-ootb/commit/2d57051a9bc7e2adf4496920f51d33e6a2a2fefd))
* **viewer:** §PATCH-FRAME-GUARD — never trust room patches from another building/frame ([#833](https://github.com/red1oon/bim-ootb/issues/833)) ([f409f8a](https://github.com/red1oon/bim-ootb/commit/f409f8a8fefa6016bd9e95405b1deee56264835a))
* **viewer:** contain ground reflectivity to S+J only, mid-value default, rename dial to 'reflect' ([#827](https://github.com/red1oon/bim-ootb/issues/827)) ([1e10405](https://github.com/red1oon/bim-ootb/commit/1e104058fc08a0739da3c097ea7d5bc3ac35ea61))
* **viewer:** default Alt+S back to AO-only fold, SSGI stays opt-in via Alt+J ([#817](https://github.com/red1oon/bim-ootb/issues/817)) ([ed9b693](https://github.com/red1oon/bim-ootb/commit/ed9b693bd630577fd4af34f1c7313d5d034b698f))
* **viewer:** Find-panel select hang on large buildings — shader in material.userData made every clone JSON-serialize GLSL+textures ([#811](https://github.com/red1oon/bim-ootb/issues/811)) ([e94944e](https://github.com/red1oon/bim-ootb/commit/e94944e747cfa35238a51bf2bba3bfd6704537da))
* **viewer:** ground metallic is a permanent base, not tied to Alt+J on/off ([#825](https://github.com/red1oon/bim-ootb/issues/825)) ([ce629cb](https://github.com/red1oon/bim-ootb/commit/ce629cb42604e4cd8b929394a26dee1b9079779f))
* **viewer:** ground-wetness default was gated behind the staging refire-skip guard ([#830](https://github.com/red1oon/bim-ootb/issues/830)) ([a9f05d2](https://github.com/red1oon/bim-ootb/commit/a9f05d2c22801424a7b025b81039b4ff86c0c843))
* **viewer:** single-item pick always gets x-ray-dim, cheap filter only for multi-select ([#819](https://github.com/red1oon/bim-ootb/issues/819)) ([ca65ddd](https://github.com/red1oon/bim-ootb/commit/ca65dddf386c4470255b31bc6d6b0151551d7c32))
* **viewer:** SSGI still-fold ghosting — camera-pose guard + SVGF hard-reset ([#816](https://github.com/red1oon/bim-ootb/issues/816)) ([7c2ba07](https://github.com/red1oon/bim-ootb/commit/7c2ba07c3a5d2339b3162a5c6a8d4bf887174271))
* **viewer:** stop full-DB IDB export on observational kernel ops (ELEMENT_PICK/BUILDING_OPEN) ([#808](https://github.com/red1oon/bim-ootb/issues/808)) ([4c0f4a0](https://github.com/red1oon/bim-ootb/commit/4c0f4a06fd3adb65ce71a7484152faad774a86c6))
* **viewer:** tune HUD wasn't showing — stale guard from the disabled auto still-fold ([#820](https://github.com/red1oon/bim-ootb/issues/820)) ([f09ec7a](https://github.com/red1oon/bim-ootb/commit/f09ec7af6d3af0cd344af06dd73b62f9528c7826))
* **viewer:** wetness now boosts metalness too, tune panel no longer leaks into Alt+S teardown ([#828](https://github.com/red1oon/bim-ootb/issues/828)) ([c04ece3](https://github.com/red1oon/bim-ootb/commit/c04ece30a6a5669248016401aa691d1ea538da07))
* **viewer:** x-ray-dim gate keys on zoom (opts.frame), not selection count ([#823](https://github.com/red1oon/bim-ootb/issues/823)) ([3ef24c5](https://github.com/red1oon/bim-ootb/commit/3ef24c569e6482060dfcc9fa2ae26b988570ddeb))


### 📝 Documentation

* **viewer:** fix stale comment describing a reverted permanent-metallic-ground design ([#829](https://github.com/red1oon/bim-ootb/issues/829)) ([afe91a1](https://github.com/red1oon/bim-ootb/commit/afe91a1438baccf8de73bf555b77e18aaf3e56ad))

## [1.19.0](https://github.com/red1oon/bim-ootb/compare/v1.18.0...v1.19.0) (2026-07-16)


### ✨ Features

* **viewer:** Alt+S still-refine — progressive TAA supersample on idle ([#801](https://github.com/red1oon/bim-ootb/issues/801)) ([0539621](https://github.com/red1oon/bim-ootb/commit/0539621fdac14dfb496b4f93be2f77bf63b5f840))
* **viewer:** night mode — facade glazing glows whitish, lit-from-inside look ([#798](https://github.com/red1oon/bim-ootb/issues/798)) ([8d37a27](https://github.com/red1oon/bim-ootb/commit/8d37a27ba4bdea37071e6f40c572ef90239aea66))


### 🐛 Fixes

* **rooms:** Hospital corridor join-ratio (4.5%→17.8%) + baseline witness + 2 room-lens fixes ([#800](https://github.com/red1oon/bim-ootb/issues/800)) ([7c548fa](https://github.com/red1oon/bim-ootb/commit/7c548facde9711094efabddb81fcb34cf220f4bd))
* **rooms:** JKR walkable raster + fix build script's missing corridor-rect union ([#803](https://github.com/red1oon/bim-ootb/issues/803)) ([e64fe3f](https://github.com/red1oon/bim-ootb/commit/e64fe3f0b5edaece6be846b73e5d04bc094d1536))
* **rooms:** Terminal's stale room-coordinate patch + raster slack-parity fix ([#804](https://github.com/red1oon/bim-ootb/issues/804)) ([7fd0bd0](https://github.com/red1oon/bim-ootb/commit/7fd0bd0ae9b6ddaa0b65bbb95b67ed848662ab62))
* **viewer:** sync HHS walkable raster to the file the live Viewer fetches + rebuild it correctly ([#802](https://github.com/red1oon/bim-ootb/issues/802)) ([0898f4c](https://github.com/red1oon/bim-ootb/commit/0898f4c76d730e38c69ce0c3c2f63ebd5d8c5762))

## [1.18.0](https://github.com/red1oon/bim-ootb/compare/v1.17.1...v1.18.0) (2026-07-15)


### ✨ Features

* **viewer:** Room Lens taxonomy + category coloring + reveal toggle + orange path ([#795](https://github.com/red1oon/bim-ootb/issues/795)) ([f82333d](https://github.com/red1oon/bim-ootb/commit/f82333da33663591b473026d17fa5d49639f8009))


### 🐛 Fixes

* **4d:** Editor Generate+MSProject export, dedupe TM matrix-clone (partial SE-7 fix) ([#789](https://github.com/red1oon/bim-ootb/issues/789)) ([0e3f181](https://github.com/red1oon/bim-ootb/commit/0e3f181ece3dbb0afad3076aa06a1f36c03bc0ef))
* **4d:** index kernel_ops.output_guid — the real Generate/Apply hang (O(n^2) full table scan) ([#791](https://github.com/red1oon/bim-ootb/issues/791)) ([3ca3724](https://github.com/red1oon/bim-ootb/commit/3ca37244497d6c6a6ab06f8beed84221529278d5))
* **rooms:** close two real connectivity-graph island gaps found by fullConnectivity() ([#794](https://github.com/red1oon/bim-ootb/issues/794)) ([95e788a](https://github.com/red1oon/bim-ootb/commit/95e788a7bef8594be1fa55abc0ebbbdcf80c717d))
* **rooms:** corridor plausibility framework — width bounds, common-sense filter, shape guard, full connectivity ([#792](https://github.com/red1oon/bim-ootb/issues/792)) ([8621e01](https://github.com/red1oon/bim-ootb/commit/8621e01a14e89717873d0a7081c7806a6f7839dc))
* **rooms:** hallway_backbone.js was never actually loaded in the browser ([#788](https://github.com/red1oon/bim-ootb/issues/788)) ([3f7386d](https://github.com/red1oon/bim-ootb/commit/3f7386d9419f9c5769476ea494d0b07975bbb493))
* **sfx:** guard non-finite camera position before feeding Web Audio setTargetAtTime ([#793](https://github.com/red1oon/bim-ootb/issues/793)) ([82fb998](https://github.com/red1oon/bim-ootb/commit/82fb998cf33edd621a6f7f71eb71186163b00e8b))
* **viewer:** Room Lens path/perf/color fixes — E6 x-crossing, desktop bbox default, Room-axis cache ([#796](https://github.com/red1oon/bim-ootb/issues/796)) ([d5ea49f](https://github.com/red1oon/bim-ootb/commit/d5ea49f7c57fcf12494403cde0795752063b8fb2))
* **viewer:** selected-room fill now shines through occluding geometry, like its border ([#797](https://github.com/red1oon/bim-ootb/issues/797)) ([3675ec3](https://github.com/red1oon/bim-ootb/commit/3675ec38f4c6983df89cb9b4947d4e40679b134b))

## [1.17.1](https://github.com/red1oon/bim-ootb/compare/v1.17.0...v1.17.1) (2026-07-13)


### 🐛 Fixes

* **pos:** cart panel + ⋯ dock survive the POS overlay's own ✕ close ([#771](https://github.com/red1oon/bim-ootb/issues/771)) ([95cd968](https://github.com/red1oon/bim-ootb/commit/95cd968a7ebcfa22f60d41b105ef60f5e37affac))
* **rooms:** path routing — stairwp storey bug + real walkable raster ([#777](https://github.com/red1oon/bim-ootb/issues/777)) ([77d52d1](https://github.com/red1oon/bim-ootb/commit/77d52d174cdc92aa038bdf9ae0834a867192ea90))
* **sw:** stop treating room_walker.js as an immutable lib/ vendor file ([#780](https://github.com/red1oon/bim-ootb/issues/780)) ([8895234](https://github.com/red1oon/bim-ootb/commit/8895234a905bd850085db4ac3cccd235c6673438))
* **viewer:** Find-panel room selection is now room_guid-aware (§MULTI-RECT) ([#778](https://github.com/red1oon/bim-ootb/issues/778)) ([810a0ab](https://github.com/red1oon/bim-ootb/commit/810a0ab1e2f57c9bf0987def00f6236c25fabfed))
* **viewer:** needle-inject trusted a successful patch as proof rooms were compiled ([#781](https://github.com/red1oon/bim-ootb/issues/781)) ([09008f7](https://github.com/red1oon/bim-ootb/commit/09008f7166c9e8d555ed0f744652aa39425ea1bb))
* **viewer:** retire stale HHS room patch so needle runs the fixed walker ([#775](https://github.com/red1oon/bim-ootb/issues/775)) ([5595840](https://github.com/red1oon/bim-ootb/commit/55958401f881b300597d38fc9677b4b9772e07fe))
* **viewer:** sync §SUSPECT-LARGE fix + regenerate HHS raster ([#779](https://github.com/red1oon/bim-ootb/issues/779)) ([3a55493](https://github.com/red1oon/bim-ootb/commit/3a554935d032e0f50b044afb7748985073e7be4b))
* **viewer:** sync room_walker.js needle copy with §WALL-SNAP fix ([#776](https://github.com/red1oon/bim-ootb/issues/776)) ([085e470](https://github.com/red1oon/bim-ootb/commit/085e4707188a78457687c49299d54314156e766e))
* **viewer:** sync room_walker.js needle-button copy with bim-compiler fixes ([#773](https://github.com/red1oon/bim-ootb/issues/773)) ([a06a67a](https://github.com/red1oon/bim-ootb/commit/a06a67ab0acf3da0aaf4e8c827b12fcc9993ebdd))
* **viewer:** Zoom Across never revealed the #find-selected ERP drawer ([#772](https://github.com/red1oon/bim-ootb/issues/772)) ([2ba6a4e](https://github.com/red1oon/bim-ootb/commit/2ba6a4e97368d2a60822bd38b00165b6c85853f4))

## [1.17.0](https://github.com/red1oon/bim-ootb/compare/v1.16.0...v1.17.0) (2026-07-12)


### ✨ Features

* **room_graph:** occupant pathfinder — circulation + stair + exit edges (human-walk routing) ([#759](https://github.com/red1oon/bim-ootb/issues/759)) ([b3462f6](https://github.com/red1oon/bim-ootb/commit/b3462f687c572d33b054a80c2ac1425adc88c750))


### 🐛 Fixes

* **disc_walker:** PATH_LEGAL_SEGMENTS §G3-REVISED — mesh-derived storey raster, no chord thru the void ([#767](https://github.com/red1oon/bim-ootb/issues/767)) ([073336f](https://github.com/red1oon/bim-ootb/commit/073336ff0f7b48d7fb0af9268c2ad65b8baa5864))
* **import:** Drop-IFC federation + site-identity auto-correct for georeferenced multi-file drops ([#762](https://github.com/red1oon/bim-ootb/issues/762)) ([2b955ed](https://github.com/red1oon/bim-ootb/commit/2b955ed33a566af6434912902b57656535fdfcae))
* **room_graph:** stair E3 — assembly-class fallback + consecutive-storey chaining + gap-relative tower ends (SampleCastle cross-storey paths) ([#763](https://github.com/red1oon/bim-ootb/issues/763)) ([80018dd](https://github.com/red1oon/bim-ootb/commit/80018dd7f941fe31cc756cc30799361983997cc5))
* **rooms:** STAIRWELL-STACK — stop compiling stair shafts as rooms (Terminal, user screenshot ≈ Aras 01 R1) ([#761](https://github.com/red1oon/bim-ootb/issues/761)) ([4f4b10f](https://github.com/red1oon/bim-ootb/commit/4f4b10f01c208ad9f5960fafb2b9168829a797c9))
* **rooms:** Terminal room self-heal (Viewer 0→59 rooms) + Modeller patch loader + needle room injector ([#758](https://github.com/red1oon/bim-ootb/issues/758)) ([d58ef64](https://github.com/red1oon/bim-ootb/commit/d58ef64f2cbfb33261c2658e55bbf534f818f7a2))
* **sw:** bump CACHE_VERSION v745→v746 — split-DB pair fix ([#764](https://github.com/red1oon/bim-ootb/issues/764)) never reached live browsers ([#765](https://github.com/red1oon/bim-ootb/issues/765)) ([46f3a70](https://github.com/red1oon/bim-ootb/commit/46f3a70a60abb182850ce101efb8f9cf2b328726))
* **viewer:** cache-bust room_graph.js v=1→v=2 — occupant graph ([#759](https://github.com/red1oon/bim-ootb/issues/759)) + stair chaining ([#763](https://github.com/red1oon/bim-ootb/issues/763)) never reached returning browsers ([#766](https://github.com/red1oon/bim-ootb/issues/766)) ([80b20fd](https://github.com/red1oon/bim-ootb/commit/80b20fd6136fa4622e812ea4c05b9ad272b2dd83))
* **viewer:** keyboard shortcuts dead on touch-capable desktops + dead Record binding ([#757](https://github.com/red1oon/bim-ootb/issues/757)) ([f7f27e7](https://github.com/red1oon/bim-ootb/commit/f7f27e748129ef2e8b161349854da262c58cc625))
* **viewer:** Room Lens selected-room cuboid — dispose the previous highlight before drawing a new one ([#768](https://github.com/red1oon/bim-ootb/issues/768)) ([6b69dc8](https://github.com/red1oon/bim-ootb/commit/6b69dc8f16ab413a0b5d2581461f12d2c05ea44f))
* **viewer:** split-DB detection requires BOTH meta.db AND geo.db, not meta.db alone ([#764](https://github.com/red1oon/bim-ootb/issues/764)) ([359a86f](https://github.com/red1oon/bim-ootb/commit/359a86f382b3492093396b8cf0f8f3915a1bbe80))

## [1.16.0](https://github.com/red1oon/bim-ootb/compare/v1.15.0...v1.16.0) (2026-07-11)


### ✨ Features

* **disc_walker:** room-type-aware _spaceTypeFor() fallback, gated to measured signal (PLB/FP) ([#738](https://github.com/red1oon/bim-ootb/issues/738)) ([f0f0994](https://github.com/red1oon/bim-ootb/commit/f0f0994d11d7cb9ba99a34a098d70c15aaeefb10))
* **gate:** §UBBL-DEMO — 5th sdg_gate case, static UBBL-style room-size demo indicator (By-Law 42 subset) ([#729](https://github.com/red1oon/bim-ootb/issues/729)) ([a4f1f59](https://github.com/red1oon/bim-ootb/commit/a4f1f59a010d5bfd3c6c0576aaa2ea28fc645e6b))
* **modeller:** §8E-3 routed MEP network render witness + __dwPixelProbe chain-tube fix ([#731](https://github.com/red1oon/bim-ootb/issues/731)) ([9abb845](https://github.com/red1oon/bim-ootb/commit/9abb8452152867ffef86304176694f50349fbaed))
* **modeller:** Building Parts Outliner category (Stairway/Lift Shaft/Plant Room) ([#737](https://github.com/red1oon/bim-ootb/issues/737)) ([8c6c70f](https://github.com/red1oon/bim-ootb/commit/8c6c70fc36b66ff809cdb8ed7d21a87938532a3b))
* **modeller:** Outliner single-click on a category/branch row selects+zooms (Find-panel parity) ([#739](https://github.com/red1oon/bim-ootb/issues/739)) ([4e50be2](https://github.com/red1oon/bim-ootb/commit/4e50be22f64555aa44fa0deef614465b82638e30))
* **viewer:** §7 room-to-room adjacency graph + Dijkstra pathfinding in Find panel ([#746](https://github.com/red1oon/bim-ootb/issues/746)) ([3f6dbbc](https://github.com/red1oon/bim-ootb/commit/3f6dbbce8b5ccf2477829ed33eb1e69a6773dd59))
* **viewer:** Eye icon = Role/Profession view filter (Plumber/Electrician/ACMV/Structural/Cleaner) ([#749](https://github.com/red1oon/bim-ootb/issues/749)) ([cbe6d2b](https://github.com/red1oon/bim-ootb/commit/cbe6d2bacca7a4ee3b40c5f641479d16d41804a4))
* **viewer:** Parts axis (Stairway/Lift Shaft/Plant Room) in Find panel ([#736](https://github.com/red1oon/bim-ootb/issues/736)) ([2058e70](https://github.com/red1oon/bim-ootb/commit/2058e70cb60e9c68a5e4f295cb786e8ff85fda52))


### 🐛 Fixes

* **disc_walker:** dedupe window.__dwPixelProbe, KEEP-BOTH _dwProbeMatch/__dwOcclusionProbe rename ([#743](https://github.com/red1oon/bim-ootb/issues/743)) ([8899174](https://github.com/red1oon/bim-ootb/commit/8899174a2e96814b1dc200b4866d57c867424adb))
* **modeller:** §AXIS-SCOPE — extend yaw/tilt skip to axis 'y' (the Modeller's real 2nd plan axis) ([#722](https://github.com/red1oon/bim-ootb/issues/722)) ([3252d50](https://github.com/red1oon/bim-ootb/commit/3252d5060891ddb4dde5c69d9b912779ff892159))
* **modeller:** glass/window transparency + Outliner collapse discoverability ([#735](https://github.com/red1oon/bim-ootb/issues/735)) ([924d434](https://github.com/red1oon/bim-ootb/commit/924d434d1de39a61cb370a61cb2db0ba52b02622))
* **modeller:** port §TE-ARC-DATUM walk-time z-datum reconciliation + W-DW-DATUM witness ([#726](https://github.com/red1oon/bim-ootb/issues/726)) ([3d09ad6](https://github.com/red1oon/bim-ootb/commit/3d09ad6ef9f6ed0a092e9adab4fe6092b0113e3d))
* **modeller:** witness_dw_rot_units.js — use portable require('playwright') ([#723](https://github.com/red1oon/bim-ootb/issues/723)) ([81f2dbd](https://github.com/red1oon/bim-ootb/commit/81f2dbd68dd7c5861a0807c136c19210eae92acb))
* **tests:** repoint Terminal density/clash witness oracle to Terminal_meta.db ([#741](https://github.com/red1oon/bim-ootb/issues/741)) ([a4c61eb](https://github.com/red1oon/bim-ootb/commit/a4c61ebb83919643ec9a8968d3772da42fdfc444))
* **tests:** retarget W-UX-DISC B5/B6 MEP-refusal oracle SampleCastle -&gt; Clinic + crash-guard the missing-node click ([#742](https://github.com/red1oon/bim-ootb/issues/742)) ([accffaa](https://github.com/red1oon/bim-ootb/commit/accffaa4fac1fc1f1e7a05e092222042b7adc031))
* **viewer,modeller:** Find panel Parts axis — PLANT_ROOM word-boundary + class-gate ([#740](https://github.com/red1oon/bim-ootb/issues/740)) ([9b62c4f](https://github.com/red1oon/bim-ootb/commit/9b62c4f977c6bc35efd12a208b657bd4ca39f2a1))
* **viewer:** add missing viewer/buildings/patches/ copy of the HHS self-heal SQL ([#744](https://github.com/red1oon/bim-ootb/issues/744)) ([79a0f7d](https://github.com/red1oon/bim-ootb/commit/79a0f7d0f2c7b4c40bc5a363baafb8927f4c919f))
* **viewer:** brighter room highlight + visible neon-green path ([#755](https://github.com/red1oon/bim-ootb/issues/755)) ([38d1d8e](https://github.com/red1oon/bim-ootb/commit/38d1d8ee1b95e51a1af4111a36a191508e6667e9))
* **viewer:** bump cache-bust to v=47 + strengthen room highlight further ([#756](https://github.com/red1oon/bim-ootb/issues/756)) ([178aba3](https://github.com/red1oon/bim-ootb/commit/178aba373dd3a34dbb977205e797f1c5bac4f9e4))
* **viewer:** bump navigate_find.js cache-bust to v=46 ([#752](https://github.com/red1oon/bim-ootb/issues/752)) ([353dd7c](https://github.com/red1oon/bim-ootb/commit/353dd7cbd402dc3656beb8ac81c9d05e12e55940))
* **viewer:** Find panel Disc axis + Doc Canvas popup show friendly discipline words, not raw codes ([#748](https://github.com/red1oon/bim-ootb/issues/748)) ([b83c791](https://github.com/red1oon/bim-ootb/commit/b83c791fc6f3203d3480a21ef6fbbabec9e82c57))
* **viewer:** Find panel isolate-tap now reframes the camera, not just visibility-filters ([#745](https://github.com/red1oon/bim-ootb/issues/745)) ([31b2375](https://github.com/red1oon/bim-ootb/commit/31b2375928f632fb65f04a9f907c70c4d4309d9f))
* **viewer:** Find panel visible at onset + rendered above browser top border ([#728](https://github.com/red1oon/bim-ootb/issues/728)) ([d89e559](https://github.com/red1oon/bim-ootb/commit/d89e55983554ce964892459515b94883e22eb268))
* **viewer:** pill master drawers (Navigate/Inspect/Camera-View) render off-screen on mobile ([#727](https://github.com/red1oon/bim-ootb/issues/727)) ([7c8bffa](https://github.com/red1oon/bim-ootb/commit/7c8bffa2a80050879307dbb283403fe39290c561))
* **viewer:** Room Lens habitability filter + Type-view COMPILED fallthrough + HHS self-heal migration ([#732](https://github.com/red1oon/bim-ootb/issues/732)) ([f60bfb7](https://github.com/red1oon/bim-ootb/commit/f60bfb778c6912813459779e72fba8e60ae07571))
* **viewer:** Room Lens renders room_guid-grouped multi-rect volume boxes (ROOM_INJECTION_HYBRID.md §9) ([#733](https://github.com/red1oon/bim-ootb/issues/733)) ([032224b](https://github.com/red1oon/bim-ootb/commit/032224be826d48a85be0f7c52f6fdafa8465a1ef))
* **viewer:** room-tap highlight defaults to purple cuboid, not fragmented real-element seams ([#747](https://github.com/red1oon/bim-ootb/issues/747)) ([dc58d3d](https://github.com/red1oon/bim-ootb/commit/dc58d3dde963db036991ff3450d9d97db7de6b50))


### ♻️ Refactors

* **erp,viewer:** resolve audit stale candidates — 2 removals, 8 deliberate keeps ([#753](https://github.com/red1oon/bim-ootb/issues/753)) ([40e107b](https://github.com/red1oon/bim-ootb/commit/40e107ba7e89c8f3390c11c7c6f4a4cb85392355))
* **trilogy:** remove 29 confirmed-orphan files + unused 22MB OCCT kernel copy (TRILOGY_STALE_CODE_AUDIT follow-up) ([#751](https://github.com/red1oon/bim-ootb/issues/751)) ([c49e66e](https://github.com/red1oon/bim-ootb/commit/c49e66e6a88d7a61047f44ff2a6ebf461d0ae973))
* **viewer:** retire 2d.html DXF plan viewer + exclusive satellites (user directive 2026-07-12) ([#750](https://github.com/red1oon/bim-ootb/issues/750)) ([375bf32](https://github.com/red1oon/bim-ootb/commit/375bf32e63c51aea3858221212ce509104fc53a9))

## [1.15.0](https://github.com/red1oon/bim-ootb/compare/v1.14.0...v1.15.0) (2026-07-10)


### ✨ Features

* **gridmove:** §SCALE-YAW-GUARD — harden GEOM_GRID_MOVE SCALE fold against rotated elements (GRID_ROTATED_SCALE_HARDENING.md §1) ([#721](https://github.com/red1oon/bim-ootb/issues/721)) ([c32692e](https://github.com/red1oon/bim-ootb/commit/c32692e1d83fddbeb83aa2253e15d4915b2c877b))
* **modeller:** embed 8 ARC-only buildings + shared mesh.db resident registry ([6068fab](https://github.com/red1oon/bim-ootb/commit/6068fab40e467934d92da2fef88f4682e444cdf9))


### 🐛 Fixes

* **disc_walker:** correct _eulerMat3 rotation-convention for real 3-axis tilts ([144943b](https://github.com/red1oon/bim-ootb/commit/144943b918268fdb37694c4ed3f7592606c77564))
* **disc_walker:** port true-midpoint + geoDb split-file support from bim-compiler ([8d161fa](https://github.com/red1oon/bim-ootb/commit/8d161fa41a66b38d3de0b69f2e27c987a3411ed3))
* **modeller:** guard grid-drag classification against oblique-yawed elements ([#720](https://github.com/red1oon/bim-ootb/issues/720)) ([67742b2](https://github.com/red1oon/bim-ootb/commit/67742b259b2897c8242a109b6807489beedb6d6f))

## [1.14.0](https://github.com/red1oon/bim-ootb/compare/v1.13.0...v1.14.0) (2026-07-08)


### ✨ Features

* **modeller:** onboard Ifc4_Revit as a new ARC-only resident ([#715](https://github.com/red1oon/bim-ootb/issues/715)) ([2c52f3f](https://github.com/red1oon/bim-ootb/commit/2c52f3fdeb6133cf206c126b8e9125db177417c3))
* **modeller:** Outliner collapse-all — dbl-click the root label folds the tree to the trunk ([#709](https://github.com/red1oon/bim-ootb/issues/709)) ([1cc282f](https://github.com/red1oon/bim-ootb/commit/1cc282ff05dfde43129dae4481da6e0d24b09c47))
* **modeller:** Outliner group select — dbl-click a category/group header selects the whole group (W-E2E-OL-GROUPSELECT) ([#713](https://github.com/red1oon/bim-ootb/issues/713)) ([c6bfd7d](https://github.com/red1oon/bim-ootb/commit/c6bfd7dc5ea25d469fa65a259e462b7800a30e6f))
* **modeller:** zoom-to-selection — port Viewer Find panel's frame-fly, Z-up adapted (W-E2E-ZOOMSEL) ([#711](https://github.com/red1oon/bim-ootb/issues/711)) ([fab731b](https://github.com/red1oon/bim-ootb/commit/fab731b3a4f5abccdddcd2b935d7a9e72f2ee588))


### 🐛 Fixes

* **modeller:** apply proven Terminal_geo.db mesh dedup — 96.1MB saved ([#714](https://github.com/red1oon/bim-ootb/issues/714)) ([9657a9c](https://github.com/red1oon/bim-ootb/commit/9657a9cfa5cdd1ebc4aaf7451124b0ad23be14ee))
* **modeller:** eager IndexedDB store creation — kills a ~28-30s open stall ([#716](https://github.com/red1oon/bim-ootb/issues/716)) ([faf0219](https://github.com/red1oon/bim-ootb/commit/faf021994ad2653707102b0187b283b9c504f3e6))
* **modeller:** grid-drag smart element scope + numeric sandbox proof ([#718](https://github.com/red1oon/bim-ootb/issues/718)) ([f028387](https://github.com/red1oon/bim-ootb/commit/f028387b3b63d19714a151399329d68f8439fc17))
* **modeller:** strip all 4 residents to ARC-only + repair mep_rw.db copy ([#712](https://github.com/red1oon/bim-ootb/issues/712)) ([b93ca13](https://github.com/red1oon/bim-ootb/commit/b93ca1320d8c096b163107a0ea7b7e4577fe0a82))
* **modeller:** thread hostBind's real yaw into _renderDiscWalk (Bug B, §ROTATION-BOUND) ([#717](https://github.com/red1oon/bim-ootb/issues/717)) ([aaa4517](https://github.com/red1oon/bim-ootb/commit/aaa4517c021152c1877fea94d4efb7fe4aa1f7fb))

## [1.13.0](https://github.com/red1oon/bim-ootb/compare/v1.12.0...v1.13.0) (2026-07-08)


### ✨ Features

* **modeller:** arc sketch primitive — FreeCAD "Arc by center" 3-click placement, sector-closure extrude ([#701](https://github.com/red1oon/bim-ootb/issues/701)) ([768db43](https://github.com/red1oon/bim-ootb/commit/768db43fac6b0a39c7b89cc02a199e8a6ae0496e))
* **modeller:** circle sketch primitive — center+radius placement, #dim-radius, makeCircleEdge extrude ([#699](https://github.com/red1oon/bim-ootb/issues/699)) ([2e862cb](https://github.com/red1oon/bim-ootb/commit/2e862cb1a217717d9f08b259be3ae97223140e56))
* **modeller:** p2p_coincident sketch vertex weld ([#696](https://github.com/red1oon/bim-ootb/issues/696)) ([5807c5b](https://github.com/red1oon/bim-ootb/commit/5807c5bfb58b2d6ba141a2b67cf00a910f94dfb6))
* **modeller:** sketch height proof + l2l_angle_ll corner-angle constraint ([#695](https://github.com/red1oon/bim-ootb/issues/695)) ([461f1ab](https://github.com/red1oon/bim-ootb/commit/461f1ab18b40e0cbbdd2296f4d80930cda0821ff))
* **modeller:** tangent-to-gridline circle snap — first real planegcs circle constraint (tangent_lc) ([#702](https://github.com/red1oon/bim-ootb/issues/702)) ([aff1f0c](https://github.com/red1oon/bim-ootb/commit/aff1f0c0ba22c2e177db9832ab2c505bfac221fd))
* **modeller:** wire p2p_distance sketch dimension + fix invisible dim-* toolbar fields ([#694](https://github.com/red1oon/bim-ootb/issues/694)) ([e8aa3d6](https://github.com/red1oon/bim-ootb/commit/e8aa3d611c0b56e63e1ed553403432c8e544318d))


### 🐛 Fixes

* **modeller:** de-duplicate Ctrl+Z/Ctrl+Y — one keypress fired two undos ([#707](https://github.com/red1oon/bim-ootb/issues/707)) ([1c58348](https://github.com/red1oon/bim-ootb/commit/1c58348903c79669cf70b3c0a0ad2167191a76f4))
* **modeller:** MEP fixture placement refuses, never invents, an unmatched box ([#708](https://github.com/red1oon/bim-ootb/issues/708)) ([4af60c4](https://github.com/red1oon/bim-ootb/commit/4af60c402a52563d6edbfd7358399264ccbd9b9a))
* **modeller:** oplog load paths (restore/reload/setModelKey) no longer autosave just-loaded bytes back to storage ([#705](https://github.com/red1oon/bim-ootb/issues/705)) ([1c14e1f](https://github.com/red1oon/bim-ootb/commit/1c14e1f3f86f34d9d2ad08d618208794fe12c033))
* **modeller:** oplog.clear() purges IDB fallback; stop re-attempting doomed localStorage.setItem ([#703](https://github.com/red1oon/bim-ootb/issues/703)) ([cfe491f](https://github.com/red1oon/bim-ootb/commit/cfe491f227be07aaf403ef062f27976e62271135))
* **viewer:** port real-placement gate from modeller PR [#693](https://github.com/red1oon/bim-ootb/issues/693) — kill hardcoded 0.15 fixture box ([#697](https://github.com/red1oon/bim-ootb/issues/697)) ([23e292e](https://github.com/red1oon/bim-ootb/commit/23e292ed1b1f1801681195bea572801890e8e2aa))


### 📝 Documentation

* **modeller:** update in-app User Guide — Move & Manipulate, sketch dimension typing, Circle mode ([#700](https://github.com/red1oon/bim-ootb/issues/700)) ([327c879](https://github.com/red1oon/bim-ootb/commit/327c879e88dedb180a72d918d3bb15d52c9f6ebe))

## [1.12.0](https://github.com/red1oon/bim-ootb/compare/v1.11.0...v1.12.0) (2026-07-07)


### ✨ Features

* **bonsai:** GEOM_ARRAY — array/pattern op family (W-BONSAI-ARRAY) ([#685](https://github.com/red1oon/bim-ootb/issues/685)) ([b788d13](https://github.com/red1oon/bim-ootb/commit/b788d13c9e4353e7226a5282f95fb7a01bf7bd5f))
* **bonsai:** GEOM_LOFT — loft op family (W-BONSAI-LOFT) ([#688](https://github.com/red1oon/bim-ootb/issues/688)) ([d1d771e](https://github.com/red1oon/bim-ootb/commit/d1d771eb9a873098c416cbf87cd254fcd759425e))
* **bonsai:** Tier 1 kernel shoulders — REVOLVE/SHELL/OFFSET/FILLET_VARIABLE/CHAMFER_DIST_ANGLE/DRAFT (W-BONSAI-TIER1) ([#691](https://github.com/red1oon/bim-ootb/issues/691)) ([bccea6d](https://github.com/red1oon/bim-ootb/commit/bccea6dcd2b732fc065e2b19d9b6701af8bd2294))
* **modeller:** M1 — bridge ARC-derived anchors into routewalker.js's pattern engine ([#683](https://github.com/red1oon/bim-ootb/issues/683)) ([a5a514c](https://github.com/red1oon/bim-ootb/commit/a5a514c941928fddb2d6c5b0ac09e3e581b551d2))
* **modeller:** M4 — construction reveal over M1's PLB pattern-bridge network ([#686](https://github.com/red1oon/bim-ootb/issues/686)) ([fb0cfaa](https://github.com/red1oon/bim-ootb/commit/fb0cfaadd1857ee3774a02a68203c8e0409f684d))
* **modeller:** M5 — elbow/tee fitting placement at MEP bends ([#689](https://github.com/red1oon/bim-ootb/issues/689)) ([9d0938e](https://github.com/red1oon/bim-ootb/commit/9d0938ea53d9d863982b219e4c30cd103db08a9f))
* **modeller:** wire real MEP mini-BOM rotation lookup ahead of bisector fallback ([#690](https://github.com/red1oon/bim-ootb/issues/690)) ([7a8e71d](https://github.com/red1oon/bim-ootb/commit/7a8e71db684cee811cb043aaf8e2e47de8810ebd))


### 🐛 Fixes

* **modeller:** M2 follow-up — close the real STR-column clash gap in the PLB pattern bridge ([#684](https://github.com/red1oon/bim-ootb/issues/684)) ([3b3a4c9](https://github.com/red1oon/bim-ootb/commit/3b3a4c9a5bbf5ed224099aa724536d28ff349433))

## [1.11.0](https://github.com/red1oon/bim-ootb/compare/v1.10.0...v1.11.0) (2026-07-06)


### ✨ Features

* **hba:** camera-POV-assume-flight — the 6 declared facing vectors, wired ([#674](https://github.com/red1oon/bim-ootb/issues/674)) ([77f41b9](https://github.com/red1oon/bim-ootb/commit/77f41b9b606c9aa727b98f1693126d903663e31b))
* **hba:** sensor click toggles device-view/nearest-camera POV; closer camera-tile zoom; realistic IoT bars ([#671](https://github.com/red1oon/bim-ootb/issues/671)) ([a872078](https://github.com/red1oon/bim-ootb/commit/a8720789bb3c091d9ed0a381402fa90ff7860c51))
* **modeller:** wire the World-History "W" pill (RESUME_WORLD_HISTORY_DEDUP_RESTORE.md 4-step handoff) ([#678](https://github.com/red1oon/bim-ootb/issues/678)) ([488fcf0](https://github.com/red1oon/bim-ootb/commit/488fcf0111c17222c00c8a5c706b3afb50e2f591))
* **viewer:** pill rail reorg — 4 real drawers, Shadow+Ground merge, dead-icon cleanup ([#667](https://github.com/red1oon/bim-ootb/issues/667)) ([409a445](https://github.com/red1oon/bim-ootb/commit/409a445a500ad4addb76cb7b46e2256fabe32f3f))


### 🐛 Fixes

* **hba:** outline shine-through + panel cascade + IoT phase offset (§2026-07-06c A/B/C) ([#677](https://github.com/red1oon/bim-ootb/issues/677)) ([89f5aa6](https://github.com/red1oon/bim-ootb/commit/89f5aa6f29c5d6f889d6342d6e85e279856e24d7))
* **hba:** recover orphaned IoT device-mesh commits (§2026-07-06c/d/e item D-followup + E) ([#679](https://github.com/red1oon/bim-ootb/issues/679)) ([234d41c](https://github.com/red1oon/bim-ootb/commit/234d41cc1141000832b7ce1b4d77001e3e59dd15))
* **hba:** sensor 2nd-click = exact webcam POV; bar jitter now genuinely fluctuates ([#681](https://github.com/red1oon/bim-ootb/issues/681)) ([0d84bca](https://github.com/red1oon/bim-ootb/commit/0d84bca0d36fcf553dd492dbfc1434e201ef4946))
* **hba:** Unit Class outline box now uses A.ifc2three (was rendering outside the building) ([#668](https://github.com/red1oon/bim-ootb/issues/668)) ([14154c8](https://github.com/red1oon/bim-ootb/commit/14154c84c340362429dcd9c48e36f377b0465c33))
* **offline-gateway:** stop 3 always-network requests once data is already cached ([#666](https://github.com/red1oon/bim-ootb/issues/666)) ([c5ffc08](https://github.com/red1oon/bim-ootb/commit/c5ffc08933566e497b6401b8786a8ce574f3a944))
* **viewer:** &gt;50k selection uses cheap filter instead of heavy X-Ray; kill pill-rail auto-reorder ([#672](https://github.com/red1oon/bim-ootb/issues/672)) ([7408ada](https://github.com/red1oon/bim-ootb/commit/7408ada65b4f4bd0e413ce375a37a588128b9807))
* **viewer:** generalize pill-highlight desync fix + panel abstraction (Human-Asset pill) ([#682](https://github.com/red1oon/bim-ootb/issues/682)) ([01d8932](https://github.com/red1oon/bim-ootb/commit/01d89322679a776a6c8f30d149a40673ad9faeb2))
* **viewer:** pill-drawer followup (master de-highlight, keyboard activate, Shadow+Ground) + Help icon-only footer ([#673](https://github.com/red1oon/bim-ootb/issues/673)) ([953d1e4](https://github.com/red1oon/bim-ootb/commit/953d1e427283ab94bb5c7ffaba0810c6f059bbba))
* **viewer:** undo no longer forks new History-bar dots for read-only crumbs ([#670](https://github.com/red1oon/bim-ootb/issues/670)) ([d6bfb80](https://github.com/red1oon/bim-ootb/commit/d6bfb8078f13d665ff0d9e2506b312dcb2fdbff8))

## [1.10.0](https://github.com/red1oon/bim-ootb/compare/v1.9.0...v1.10.0) (2026-07-05)


### ✨ Features

* **hba:** class-tint perimeter outline (real IfcSpace footprint) + mobile card-stack spec ([#659](https://github.com/red1oon/bim-ootb/issues/659)) ([e8dff13](https://github.com/red1oon/bim-ootb/commit/e8dff130af97bab672ed6ac87c71f5254b4174c5))
* **hba:** Construction AD_Window + Person forward link + Leave-as-Resource ([#645](https://github.com/red1oon/bim-ootb/issues/645)) ([e854a0e](https://github.com/red1oon/bim-ootb/commit/e854a0e14e3057ec173e1c6a189cf596286e364b))
* **hba:** IoT audio sirens (§P10c) + wider device zoom + movement/PIR sensor ([#653](https://github.com/red1oon/bim-ootb/issues/653)) ([af782ec](https://github.com/red1oon/bim-ootb/commit/af782ecd26fdee3d5586d4b502dac92a44485c92))
* **hba:** IoT per-device positions + Product/Order persistence + orange highlight + USD/RM ([#652](https://github.com/red1oon/bim-ootb/issues/652)) ([d6e82e3](https://github.com/red1oon/bim-ootb/commit/d6e82e37c6206fd2318b4113e435312207fbee29))
* **hba:** IoT per-sensor icons + camerasNearDevice connector + docs guide ([#655](https://github.com/red1oon/bim-ootb/issues/655)) ([2bdc241](https://github.com/red1oon/bim-ootb/commit/2bdc241060334b8b17c1bf9291175612c313c5a6))
* **hba:** mobile card-stack host for the 6 Human-Asset panes (item0) ([#662](https://github.com/red1oon/bim-ootb/issues/662)) ([37b293f](https://github.com/red1oon/bim-ootb/commit/37b293f77f9dc21a1b23d3eb543e57f94e2d501f))
* **iot:** IFC/LOD/ — real free LOD device objects (CCTV/sensor/solar/electrical) POC ([#651](https://github.com/red1oon/bim-ootb/issues/651)) ([bd76e9d](https://github.com/red1oon/bim-ootb/commit/bd76e9d31d9c423c77abdc479782df6521c52511))
* **landing:** version-merge popup — catalog-similarity detection for repeat IFC drops ([#657](https://github.com/red1oon/bim-ootb/issues/657)) ([17f0791](https://github.com/red1oon/bim-ootb/commit/17f079164219bacd75958ad11047dc86dafc68ff))
* **modeller:** §PREDRAG — grid-drag green/orange opt-out preview + live stretch-ride tint fix ([#656](https://github.com/red1oon/bim-ootb/issues/656)) ([8093e9a](https://github.com/red1oon/bim-ootb/commit/8093e9a6a3e27466841ea9a1f8776a195ef578db))
* **modeller:** abuts-realign ORANGE — first W-SDG-BACKPROP slice ([#647](https://github.com/red1oon/bim-ootb/issues/647)) ([665d1a6](https://github.com/red1oon/bim-ootb/commit/665d1a6bbeefe031d4b070f139de1d4f96a1c053))
* **modeller:** door-crush RED — hosted openings can be crushed by a wall shrink, not just slide out ([#646](https://github.com/red1oon/bim-ootb/issues/646)) ([a2567f6](https://github.com/red1oon/bim-ootb/commit/a2567f6ed917e062de579b89c0cb4878b598de0e))
* **modeller:** Save = validated snapshot promotion (clash-check + auto-heal + gated physical-DB write) ([#658](https://github.com/red1oon/bim-ootb/issues/658)) ([9e5e400](https://github.com/red1oon/bim-ootb/commit/9e5e40005eba9fc51afa8be6977f30b5f4d53135))


### 🐛 Fixes

* **modeller:** #b-clear leaks STR-walker module state into later grid-drags ([#644](https://github.com/red1oon/bim-ootb/issues/644)) ([587622c](https://github.com/red1oon/bim-ootb/commit/587622c909599fb0b086f7301c8599ca0c16d9cd))
* **modeller:** #b-clear round 2 — reset swXEdges, DiscWalker globals, BOM-tree State ([#649](https://github.com/red1oon/bim-ootb/issues/649)) ([1672238](https://github.com/red1oon/bim-ootb/commit/1672238ab25359e2c0d535bf81a1458468881df0))
* **modeller:** cross_edges.js abuts uses real per-element AABB, not coarse bbox ([#650](https://github.com/red1oon/bim-ootb/issues/650)) ([eaae683](https://github.com/red1oon/bim-ootb/commit/eaae6837352ff0b40cc46d3e24faa056aa1ebe03))


### 📝 Documentation

* **modeller:** add Conformity Gate section to in-app User Guide ([#648](https://github.com/red1oon/bim-ootb/issues/648)) ([6a49c6c](https://github.com/red1oon/bim-ootb/commit/6a49c6c751e3d3ced3ec2866e57fe3ee5b2db0db))

## [1.9.0](https://github.com/red1oon/bim-ootb/compare/v1.8.0...v1.9.0) (2026-07-03)


### ✨ Features

* **erp:** kernel T1 — PIN/login as audit metadata on the op (W-T1-ATTRIB), device key stays the only signer ([#634](https://github.com/red1oon/bim-ootb/issues/634)) ([1e202ce](https://github.com/red1oon/bim-ootb/commit/1e202ceca964447914528b13a056d9e9f813a6b0))
* **erp:** kernel T7 — wire incremental seal/verify/tip-folds + signed shard boundary w/ lazy first paint (W-T7-INC) ([#636](https://github.com/red1oon/bim-ootb/issues/636)) ([c2e51ef](https://github.com/red1oon/bim-ootb/commit/c2e51ef9f76e902077d1d3be578047a8161d1351))
* **hba:** §BOM-ERP-CENTERED — BIM BOM LIVES in native iDempiere pp_product_bom (ERP is the source of truth) ([#626](https://github.com/red1oon/bim-ootb/issues/626)) ([f447cbe](https://github.com/red1oon/bim-ootb/commit/f447cbecb3fb4a6976708deae7f874fd73dd2bee))
* **hba:** §PILLAR 3 E-Invoice stub + §P10a/b UX-IoT arc — mock_rates seam, einvoice mechanism, sync-merged with S2/[#626](https://github.com/red1oon/bim-ootb/issues/626) ([#628](https://github.com/red1oon/bim-ootb/issues/628)) ([e42a96b](https://github.com/red1oon/bim-ootb/commit/e42a96ba14c049502157b531e3e059fb55fa582a))
* **hba:** §STAGE3 — retire invented C_Attendance onto native S_Resource/S_ResourceAssignment + governed Presence drawer + BIM BOM pane + live smoke ([#632](https://github.com/red1oon/bim-ootb/issues/632)) ([5ce3404](https://github.com/red1oon/bim-ootb/commit/5ce340400c7eba4c9fd9b4d354bde8d4e13e95a6))
* **modeller:** §I5 per-instance hide inside a single InstancedMesh (Item 5, W-E2E-INSTHIDE 14/14) ([#637](https://github.com/red1oon/bim-ootb/issues/637)) ([f714daf](https://github.com/red1oon/bim-ootb/commit/f714daf92ac18c9065beb85fe0d75f6058d12aab))
* **modeller:** §POLISH3 — Outliner eye/filter-dim/windowing/auto-expand + selection outline + real shadows ([#625](https://github.com/red1oon/bim-ootb/issues/625)) ([5715364](https://github.com/red1oon/bim-ootb/commit/571536476e9021cea458fae4cdaa1a89fa33b4af))
* **modeller:** §V7 floating dimension readout during drags (POLISH3 follow-up) ([#627](https://github.com/red1oon/bim-ootb/issues/627)) ([49a6127](https://github.com/red1oon/bim-ootb/commit/49a6127d61608e573c2c5a7c52b90698d935bf35))
* **modeller:** §V8 T/S arm rotate-ring / scale-cube gizmo sub-modes (item 10, R stays Insert) ([#631](https://github.com/red1oon/bim-ootb/issues/631)) ([8d73fb0](https://github.com/red1oon/bim-ootb/commit/8d73fb04b7b5c734e01ed723ed4b4738b57d1a2d))
* **modeller:** ONE Export menu — Native .db (full-fidelity signed op-log) + IFC + BCF ([#633](https://github.com/red1oon/bim-ootb/issues/633)) ([f217552](https://github.com/red1oon/bim-ootb/commit/f217552eec106e828256a7cbc8a4b801e74a2f6d))


### 🐛 Fixes

* **erp:** kernel timebomb batch-1 — T3 period-close archive gate + T6 multi-tab persist guard (sw v759) ([#623](https://github.com/red1oon/bim-ootb/issues/623)) ([16baba5](https://github.com/red1oon/bim-ootb/commit/16baba54a2ccc57905daedda736a480e803ea917))
* **erp:** kernel timebomb T2+T1 — content-addressed signing + roster/key-epoch verify on import (sw v760) ([#630](https://github.com/red1oon/bim-ootb/issues/630)) ([a9c68f2](https://github.com/red1oon/bim-ootb/commit/a9c68f2cba962d0c9f56b86c3803883898f02949))


### 📝 Documentation

* **hba:** mark queued sync+PR handoff ✅ DONE — PR [#628](https://github.com/red1oon/bim-ootb/issues/628) merged (39/39 witnesses, union merge with S2/[#626](https://github.com/red1oon/bim-ootb/issues/626)) ([#629](https://github.com/red1oon/bim-ootb/issues/629)) ([1b4d99e](https://github.com/red1oon/bim-ootb/commit/1b4d99e21274aaeb996e15aeefc0158d90a8c58f))


### ♻️ Refactors

* **pills:** ONE canonical common/pill_builder.js — retire the silent erp/viewer fork + §ICON MAP de-collisions ([#635](https://github.com/red1oon/bim-ootb/issues/635)) ([f83312c](https://github.com/red1oon/bim-ootb/commit/f83312c6ecea59b6b8bb0300907d99372044c21e))

## [1.8.0](https://github.com/red1oon/bim-ootb/compare/v1.7.0...v1.8.0) (2026-07-03)


### ✨ Features

* **erp-pos:** staged Generate Replenishment — propose/stage/review/route/commit (erp sw v758) ([#619](https://github.com/red1oon/bim-ootb/issues/619)) ([d4ddab6](https://github.com/red1oon/bim-ootb/commit/d4ddab6dd0f7ac2f783eea5d47abff6671047f81))
* **erp:** Kitchen Display lens + POS HMI restyle onto app palette (erp sw v757) ([#617](https://github.com/red1oon/bim-ootb/issues/617)) ([ba12eba](https://github.com/red1oon/bim-ootb/commit/ba12ebaea13406c063b21bbdd1085e0b7d76d2df))
* **hba:** §HBA-ERP-GOV Stage 1 — real iDempiere seed rows + Ninja-staged C_Attendance lens (W-HBA-ERP-SEED 7/7) ([#621](https://github.com/red1oon/bim-ootb/issues/621)) ([8507608](https://github.com/red1oon/bim-ootb/commit/8507608b179343d98b9d5584aff2a3584177179a))
* **hba:** §HBA-ERP-GOV Stage 2 — compile-layer reads real seeded AD rows (governance seam, literal fallback) ([#622](https://github.com/red1oon/bim-ootb/issues/622)) ([cbe3649](https://github.com/red1oon/bim-ootb/commit/cbe364900d5c4c292ee32f3fc62764ef23a0a26d))
* **hba:** §P11 — deep-link Dashboard/Payslip/Leave/Tenancy/IoT panes into iDempiere ([#614](https://github.com/red1oon/bim-ootb/issues/614)) ([5a83955](https://github.com/red1oon/bim-ootb/commit/5a839555d00dd2f8ac7da5a16fe8e486fdc6345f))
* **hba:** HR_BIM_Asset — Human-Asset FM/Operate module ([#609](https://github.com/red1oon/bim-ootb/issues/609)) ([e31bebd](https://github.com/red1oon/bim-ootb/commit/e31bebde5aa04fe56811c42bcdcf6a80c79b5837))
* **modeller:** §POLISH batch — Outliner⇄canvas sync, geomap surfacing, typed R/S input, gesture undo, grid-alignment numeric witness ([#616](https://github.com/red1oon/bim-ootb/issues/616)) ([1e5713f](https://github.com/red1oon/bim-ootb/commit/1e5713f2f5d921eae8d8785ece21a4833e5427a0))
* **modeller:** §POLISH2 — local-axes scale preview, instanceId pick identity, real BCF 2.1 export ([#620](https://github.com/red1oon/bim-ootb/issues/620)) ([545527e](https://github.com/red1oon/bim-ootb/commit/545527eb3af8ab02c72f25cd2bf73cf47022ba00))


### 🐛 Fixes

* **erp:** escape filenames in innerHTML sinks — audit §5 self-XSS (erp sw v758) ([#618](https://github.com/red1oon/bim-ootb/issues/618)) ([b81731f](https://github.com/red1oon/bim-ootb/commit/b81731fa05aeb3153ca2e28da8dafc96e9c6c812))
* **hba:** pill tooltip, IoT table redundancy, fly-to-zone instanced-mesh bug, bar colors + click-to-locate ([#611](https://github.com/red1oon/bim-ootb/issues/611)) ([a2a1b5b](https://github.com/red1oon/bim-ootb/commit/a2a1b5b839b52884e7737b5872ebd8bc0d008006))
* **modeller-tests:** §F2-FRAMING — guide frames are real element close-ups, not silent wide-shot fallbacks ([#608](https://github.com/red1oon/bim-ootb/issues/608)) ([3132b9a](https://github.com/red1oon/bim-ootb/commit/3132b9ade3b59c5fcfbd48a88d9aa4f6ba04201a))
* **modeller:** §ARC-ANCHOR — ARC-seed placement follows the proven anchor semantics (W-MV-PARITY 12/12) ([#613](https://github.com/red1oon/bim-ootb/issues/613)) ([8449306](https://github.com/red1oon/bim-ootb/commit/84493061a2a4c953b76dc89f3a84e11d44466ec3))
* **modeller:** §WALKALL-TERMINAL-SCALE — Walk-ALL smooth at real Terminal scale (flash time-budget + chain group-commit) ([#606](https://github.com/red1oon/bim-ootb/issues/606)) ([810ff94](https://github.com/red1oon/bim-ootb/commit/810ff9442ba49ada0f9e4bfe8ba64aed9cc1b68e))


### 📝 Documentation

* **hba:** close §P10d (shipped+live PR [#609](https://github.com/red1oon/bim-ootb/issues/609)/[#611](https://github.com/red1oon/bim-ootb/issues/611)) — queue §P11 (dashboard/IoT → iDempiere deep-link) ([#612](https://github.com/red1oon/bim-ootb/issues/612)) ([cbde7e7](https://github.com/red1oon/bim-ootb/commit/cbde7e7c00c4ac29ab133a02e6e27ad5723f2cec))
* **prompts:** mirror §P11 closeout from bim-compiler ([#615](https://github.com/red1oon/bim-ootb/issues/615)) ([51bfdee](https://github.com/red1oon/bim-ootb/commit/51bfdeeb269971186f3fb3f4cb21479222c452e6))

## [1.7.0](https://github.com/red1oon/bim-ootb/compare/v1.6.0...v1.7.0) (2026-07-02)


### ✨ Features

* **geomapping:** graph-context alias layer — alias() + documented rename table (§ALIAS-SPEC, lane-concluding) ([#603](https://github.com/red1oon/bim-ootb/issues/603)) ([d9fff7a](https://github.com/red1oon/bim-ootb/commit/d9fff7a7a1bfecda7e4238385e2f065c4b35b6b1))
* **geomapping:** IFC→BOM deterministic classifier (Tier-1 relations + Tier-2 measured bands) ([#600](https://github.com/red1oon/bim-ootb/issues/600)) ([05a3009](https://github.com/red1oon/bim-ootb/commit/05a30092b0587ef7b881b639cbda0f514fd50232))
* **geomapping:** wire classifier into modeller — audit-first (§WIRE-SPEC items 1a/1b/1c) ([#601](https://github.com/red1oon/bim-ootb/issues/601)) ([1e879b5](https://github.com/red1oon/bim-ootb/commit/1e879b505e45713d1c8297476bd9666533197fd3))
* **modeller:** §STRETCH-RIDE — openings ride grid-stretch via rel_fills_host (no divorce, no door-scale) ([#604](https://github.com/red1oon/bim-ootb/issues/604)) ([cb7bc17](https://github.com/red1oon/bim-ootb/commit/cb7bc17ebe7b68333ce81812e93cb467088a87b3))
* **modeller:** real per-element geometry render (incl. Terminal split-file) + SampleCastle-ARC resident ([#598](https://github.com/red1oon/bim-ootb/issues/598)) ([02e5a2a](https://github.com/red1oon/bim-ootb/commit/02e5a2a5eaaf783cf725cdbd5a12bb355c25e880))
* **modeller:** Walk ALL Disciplines — loop, x-ray reveal, orange-flash-then-settle ([#599](https://github.com/red1oon/bim-ootb/issues/599)) ([5292ee1](https://github.com/red1oon/bim-ootb/commit/5292ee1dfb8cc2cf876a082e4c3f99e57b72924e))


### 🐛 Fixes

* **modeller:** ARC-seed full 3-axis rotation + SampleCastle one-source-of-truth ([#595](https://github.com/red1oon/bim-ootb/issues/595)) ([e4ce58f](https://github.com/red1oon/bim-ootb/commit/e4ce58f8cd60878d8728ca3ade8093455a071228))
* **modeller:** Outliner Components-category O(rows×total-ops) paint stall ([#596](https://github.com/red1oon/bim-ootb/issues/596)) ([147d098](https://github.com/red1oon/bim-ootb/commit/147d0981e464b2f24aef046e48d2e7c86a232b96))
* **modeller:** Terminal open stall + illegal LOD200 geometry + ARC rotation unit bug ([#594](https://github.com/red1oon/bim-ootb/issues/594)) ([351992e](https://github.com/red1oon/bim-ootb/commit/351992e6c2e9aabbef8c2074d785939a70dce660))


### 📝 Documentation

* **modeller:** §F2 DONE — all 21 guide frames at 2× standard, witnesses folded via [#590](https://github.com/red1oon/bim-ootb/issues/590) ([#591](https://github.com/red1oon/bim-ootb/issues/591)) ([ce52497](https://github.com/red1oon/bim-ootb/commit/ce52497304022532d71aeaf07afeaac2716e3086))
* **modeller:** §F2 outward steps DONE — PR [#10](https://github.com/red1oon/bim-ootb/issues/10) merged + deployed, suite-2 folded via [#588](https://github.com/red1oon/bim-ootb/issues/588) ([#589](https://github.com/red1oon/bim-ootb/issues/589)) ([77e29c4](https://github.com/red1oon/bim-ootb/commit/77e29c4523dcc729326e808ea3e3d837871b9996))

## [1.6.0](https://github.com/red1oon/bim-ootb/compare/v1.5.0...v1.6.0) (2026-06-30)


### ✨ Features

* **modeller:** seed-trunk render GATE + construction animation (sw v24) ([#582](https://github.com/red1oon/bim-ootb/issues/582)) ([836dbfc](https://github.com/red1oon/bim-ootb/commit/836dbfc5352f7c4d4d213f4c7dda2d89dcfeb8a5))
* **modeller:** seed→3D corridor trunk — Outliner popup + render (sw v23) ([#580](https://github.com/red1oon/bim-ootb/issues/580)) ([4c767cc](https://github.com/red1oon/bim-ootb/commit/4c767cc301e20d371423a83403dcaf0b5b8d2159))


### 🐛 Fixes

* **modeller:** Walk tool — borrow hang + 112s commit freeze; user-emulating E2E gates (sw v25) ([#584](https://github.com/red1oon/bim-ootb/issues/584)) ([18cddf2](https://github.com/red1oon/bim-ootb/commit/18cddf2fca50e8a01429f9c814978956ee90ef1f))

## [1.5.0](https://github.com/red1oon/bim-ootb/compare/v1.4.0...v1.5.0) (2026-06-30)


### ✨ Features

* **modeller:** §3c port ASSEMBLE render — connector hookup edges + catalog parts at routed nodes ([#578](https://github.com/red1oon/bim-ootb/issues/578)) ([87098ae](https://github.com/red1oon/bim-ootb/commit/87098aede545c2cc0afaa1ada7f093380f782ad0))
* **modeller:** §4 __dwPixelProbe render gate — prove disc-walk render paints + §3c connector edges wired live ([#579](https://github.com/red1oon/bim-ootb/issues/579)) ([236b645](https://github.com/red1oon/bim-ootb/commit/236b64569cef3af7eefe331bfe00978b5cf14bf8))
* **modeller:** port disc_walker (borrow+shim-select+default-on host-bind) + wire dwBorrow FP/sprinkler + LOD-seam render + rules-cache bust ([#576](https://github.com/red1oon/bim-ootb/issues/576)) ([a319a7d](https://github.com/red1oon/bim-ootb/commit/a319a7dc18af9abf809bf87780e70f9c75a384b4))

## [1.4.0](https://github.com/red1oon/bim-ootb/compare/v1.3.0...v1.4.0) (2026-06-28)


### ✨ Features

* **modeller:** §ARC-1 — load REAL ARC building as gizmo-editable, guid-carrying meshes ([#571](https://github.com/red1oon/bim-ootb/issues/571)) ([37af04a](https://github.com/red1oon/bim-ootb/commit/37af04a14311acfd9d1e0d407cae9c07c2b0faa3))
* **modeller:** §GATE-1 — RED/ORANGE conformity gate on edits (the planner's gate) ([#574](https://github.com/red1oon/bim-ootb/issues/574)) ([03eff00](https://github.com/red1oon/bim-ootb/commit/03eff005b7d88bdf917c70538e11ccab2d6e9e54))
* **modeller:** §SDG-CASCADE — hosted-by ride (drag wall → door rides) ([#573](https://github.com/red1oon/bim-ootb/issues/573)) ([0baced9](https://github.com/red1oon/bim-ootb/commit/0baced91d0d4e07599600243cb13c8c7016057e3))
* **modeller:** §STRETCH-1 — make the seeded ARC building grid-STRETCHABLE + gated ([#575](https://github.com/red1oon/bim-ootb/issues/575)) ([0952cae](https://github.com/red1oon/bim-ootb/commit/0952cae7e34b1ba7ddcbf3c706f712af78f16477))

## [1.3.0](https://github.com/red1oon/bim-ootb/compare/v1.2.0...v1.3.0) (2026-06-28)


### ✨ Features

* **modeller:** area-scaled disc-walker placement — fix density explosion (sw v5) ([#558](https://github.com/red1oon/bim-ootb/issues/558)) ([75500a4](https://github.com/red1oon/bim-ootb/commit/75500a41d811fec67aacf285ca0e28328a9e90fa))
* **modeller:** deploy clash-gate fix + RED irreducible-clash markers (walk-any-disc) ([#556](https://github.com/red1oon/bim-ootb/issues/556)) ([a2faac9](https://github.com/red1oon/bim-ootb/commit/a2faac90ceeb8ef1f2676e27abcbad48cfa75a39))
* **modeller:** deploy duplex_rules.db (residential disc standard) + building-class select ([#557](https://github.com/red1oon/bim-ootb/issues/557)) ([4083ff0](https://github.com/red1oon/bim-ootb/commit/4083ff041f18f735c3e8e9697cb173fa057cdffb))
* **modeller:** LANDED routed network as LOD tubes, not flat lines (sw v7) ([#560](https://github.com/red1oon/bim-ootb/issues/560)) ([dc2cbbd](https://github.com/red1oon/bim-ootb/commit/dc2cbbdd05dc8d1cca3e59ee3fe8f82df88784f9))
* **modeller:** Router half LIVE — nn-chains rendered + folded to op-log (W-ROUTER-NNCHAIN 8/8) ([#555](https://github.com/red1oon/bim-ootb/issues/555)) ([e0df841](https://github.com/red1oon/bim-ootb/commit/e0df841194cbb158202fce906d980bb291b53e3c))
* **modeller:** tack-chain op-log emit for disc-walk (W-DW-OPLOG 6/6) ([#553](https://github.com/red1oon/bim-ootb/issues/553)) ([696480e](https://github.com/red1oon/bim-ootb/commit/696480e1efbff7eec52289442d03b442d4847cee))
* **modeller:** terminal_rules.db src_area + routing src_guids — uniform area-density (sw v6) ([#559](https://github.com/red1oon/bim-ootb/issues/559)) ([b4aaaf4](https://github.com/red1oon/bim-ootb/commit/b4aaaf43b23e426a3dd924277d6f9f2daaeae58e))
* **modeller:** W-BONSAI-ASM-PREVIEW ([#6](https://github.com/red1oon/bim-ootb/issues/6)) — rich assembly-drop preview (sw v15) ([#570](https://github.com/red1oon/bim-ootb/issues/570)) ([707732f](https://github.com/red1oon/bim-ootb/commit/707732fd9e391ea6aed1de079f86f9bb3aa63d63))
* **modeller:** W-BONSAI-CURSOR ([#5](https://github.com/red1oon/bim-ootb/issues/5)) — canvas cursor reflects the active mode/tool (sw v10) ([#564](https://github.com/red1oon/bim-ootb/issues/564)) ([5bbc50c](https://github.com/red1oon/bim-ootb/commit/5bbc50c476893c5fe37895b67b0011de2581c428))
* **modeller:** W-BONSAI-OUTLINER-INCR ([#7](https://github.com/red1oon/bim-ootb/issues/7)) — incremental Outliner rebuild (sw v13) ([#568](https://github.com/red1oon/bim-ootb/issues/568)) ([5214b2d](https://github.com/red1oon/bim-ootb/commit/5214b2dacfb495969c21c2ba9e9667a1821ad644))
* **modeller:** W-BONSAI-POINTS-RECOVERY ([#4](https://github.com/red1oon/bim-ootb/issues/4)) — in-progress sketch/route points survive Escape (sw v12) ([#567](https://github.com/red1oon/bim-ootb/issues/567)) ([2b2496b](https://github.com/red1oon/bim-ootb/commit/2b2496b4c7fd45afc3231ae145bb2e9eb5651fe0))
* **modeller:** W-BONSAI-SCALE — gizmo cube scale-handles, edge-anchored, on inserts (sw v9) ([#563](https://github.com/red1oon/bim-ootb/issues/563)) ([4858511](https://github.com/red1oon/bim-ootb/commit/48585114a68dac68a900d3f44116fefc79d1010a))
* **modeller:** W-BONSAI-TOAST ([#8](https://github.com/red1oon/bim-ootb/issues/8)) — persistent error toast, status bar can't clobber it (sw v11) ([#566](https://github.com/red1oon/bim-ootb/issues/566)) ([c1ce3f4](https://github.com/red1oon/bim-ootb/commit/c1ce3f43688fdbd680f0613935b1457809df66ff))
* **modeller:** W-BONSAI-ZTOP ([#9](https://github.com/red1oon/bim-ootb/issues/9)) — Z-drag works in pure top view (sw v14) ([#569](https://github.com/red1oon/bim-ootb/issues/569)) ([269a694](https://github.com/red1oon/bim-ootb/commit/269a6943f3c8bdd8a0f1c52c27567bca513dc971))
* **modeller:** W-DW-PRIM measured-bbox fixture boxes + §DW_IDB offline rules cache (sw v8) ([#562](https://github.com/red1oon/bim-ootb/issues/562)) ([707533a](https://github.com/red1oon/bim-ootb/commit/707533a262daec2db166dd80c7f6d284cfe9ece5))
* **viewer:** upgrade Three.js r184 → r185 ([#552](https://github.com/red1oon/bim-ootb/issues/552)) ([84b3136](https://github.com/red1oon/bim-ootb/commit/84b31367ce7e30d9a9f878e76a0c4fa38976541c))


### 🐛 Fixes

* **history:** World History dedup + per-page bar restore (sw v755) ([#554](https://github.com/red1oon/bim-ootb/issues/554)) ([3472b93](https://github.com/red1oon/bim-ootb/commit/3472b939497057e643044a9033e06bd12adf64ff))
* **offline:** route ad_seed.db loads through APP.cachedFetch (sw v738) ([#561](https://github.com/red1oon/bim-ootb/issues/561)) ([55a59ea](https://github.com/red1oon/bim-ootb/commit/55a59eac61dc174ad46f5a3f72f6803fefc181dc))
* **pwa:** home icon falls back to cached index.html when offline ([#565](https://github.com/red1oon/bim-ootb/issues/565)) ([ee64e2e](https://github.com/red1oon/bim-ootb/commit/ee64e2e1e43df166267f002cb6fca11ae52bee37))


### ♻️ Refactors

* **modeller:** extract Modeller into its own top-level folder (trilogy viewer/·erp/·modeller/) ([#550](https://github.com/red1oon/bim-ootb/issues/550)) ([964ad3c](https://github.com/red1oon/bim-ootb/commit/964ad3cc7abd4bf62e53c1d761abdfa9c91dab06))

## [1.2.0](https://github.com/red1oon/bim-ootb/compare/v1.1.0...v1.2.0) (2026-06-27)


### ✨ Features

* **modeller-ux:** ⇄ adjacency lens — render abuts cross-edges on the backbone (W-UX-6) ([#547](https://github.com/red1oon/bim-ootb/issues/547)) ([351ac22](https://github.com/red1oon/bim-ootb/commit/351ac229c1dd625c366a36a942021e0579985ed9))
* **modeller-ux:** full SDG cross-edges JS-derived → multi-edge adjacency lens (W-UX-6 Phase 2) ([#548](https://github.com/red1oon/bim-ootb/issues/548)) ([76837d4](https://github.com/red1oon/bim-ootb/commit/76837d433a9fcbd0ac954a75fa36dde60d4d0392))
* **modeller:** all residents real rooms/storeys + cross-edges (recovers [#542](https://github.com/red1oon/bim-ootb/issues/542) orphan + adds SampleCastle) ([#543](https://github.com/red1oon/bim-ootb/issues/543)) ([1e8658b](https://github.com/red1oon/bim-ootb/commit/1e8658b6bee6bdbe3d4993f5732d4abb09b7bee0))
* **modeller:** BOM Tree editor in the Outliner — Open any extracted.db, signed re-parent ([#530](https://github.com/red1oon/bim-ootb/issues/530)) ([0bf40aa](https://github.com/red1oon/bim-ootb/commit/0bf40aa3fb80808c1f1ac1dce8a96b6b0620b914))
* **modeller:** bom-graph tab under DISC/ARC — ARC drops as a containment tree (sw v734) ([#539](https://github.com/red1oon/bim-ootb/issues/539)) ([81ebd6b](https://github.com/red1oon/bim-ootb/commit/81ebd6b6b9a751c4a5375a7fbe1d3cfb1014af89))
* **modeller:** calibrated-confidence highlight in the STR Walker Outliner (?strwalk) ([#533](https://github.com/red1oon/bim-ootb/issues/533)) ([d76e9f3](https://github.com/red1oon/bim-ootb/commit/d76e9f37c677939e98f66d4b868602ce3bf72d09))
* **modeller:** disc-walk from Terminal-mined rules wired to the Outliner (Phase 6) ([#549](https://github.com/red1oon/bim-ootb/issues/549)) ([a786659](https://github.com/red1oon/bim-ootb/commit/a786659d43dcd936318052b9e78be34fdc8613cf))
* **modeller:** guided Open — 4 permanent residents fetched from cloud + cached local (sw v731) ([#536](https://github.com/red1oon/bim-ootb/issues/536)) ([fb99891](https://github.com/red1oon/bim-ootb/commit/fb99891913d2ce6db9ca4f812e7ae7fce4237682))
* **modeller:** live-port ARC-only STR walker auto-pick to bim-ootb (sw v730) ([#534](https://github.com/red1oon/bim-ootb/issues/534)) ([29d1419](https://github.com/red1oon/bim-ootb/commit/29d141982947fbae82d26dc05cf74a84fd9be575))
* **modeller:** per-building editable instance — mo_&lt;key&gt; op-log fork, reference stays pristine (sw v732) ([#537](https://github.com/red1oon/bim-ootb/issues/537)) ([57b0e83](https://github.com/red1oon/bim-ootb/commit/57b0e8345a9f41f8e4ed5eadf89679e2e44d3e4e))
* **modeller:** replay an instance's STR edits on reopen — prior edits re-appear (sw v733) ([#538](https://github.com/red1oon/bim-ootb/issues/538)) ([fa46dc0](https://github.com/red1oon/bim-ootb/commit/fa46dc09692ee90d5440de9b40c4618e195f96e2))
* **modeller:** residents fetch from isolated GH playground — zero OCI + Terminal via LFS ([#542](https://github.com/red1oon/bim-ootb/issues/542)) ([a6dba4f](https://github.com/red1oon/bim-ootb/commit/a6dba4febc672ac614c955b14fe56c4818443b2a))
* **modeller:** STR Walker live wiring (?strwalk) + fix [#530](https://github.com/red1oon/bim-ootb/issues/530) qs TDZ that broke the modeller ([#531](https://github.com/red1oon/bim-ootb/issues/531)) ([41b385b](https://github.com/red1oon/bim-ootb/commit/41b385befa0491a55a86cb349182b786a6d011a8))


### 📝 Documentation

* **readme:** ADempiere origin + Alpha badge + feature refresh ([#545](https://github.com/red1oon/bim-ootb/issues/545)) ([0606a7e](https://github.com/red1oon/bim-ootb/commit/0606a7e859d2bc4e20c225f915df86d7382a1bd9))
* **readme:** update roadmap 2D→3D grid, add contributor section, extend who paragraph ([#544](https://github.com/red1oon/bim-ootb/issues/544)) ([8864397](https://github.com/red1oon/bim-ootb/commit/8864397491e9a36551db125094b6b7f763f3c778))
* **readme:** warm up tone — collaborative spirit, learning joy, BIM-ERP ambition ([#535](https://github.com/red1oon/bim-ootb/issues/535)) ([fdff53b](https://github.com/red1oon/bim-ootb/commit/fdff53bcfd810498e433e221cd2089f4fa4e278a))

## [1.1.0](https://github.com/red1oon/bim-ootb/compare/v1.0.0...v1.1.0) (2026-06-25)


### ✨ Features

* **release:** batched semantic-version releases via release-please; decouple build id from release (sw v754) ([#525](https://github.com/red1oon/bim-ootb/issues/525)) ([406c946](https://github.com/red1oon/bim-ootb/commit/406c94601e2a204e02f0a1a2a7499578c7ccbd6e))

## 1.0.0 (2026-06-25)

Baseline release — the iDempiere-faithful serverless browser ERP + BIM viewer as shipped to date:
folding kernel, signed op-log, spatial BIM→ERP (Find → Project Order), 4D/5D authoring + Schedule Editor,
What-if, foreign-schedule import (Primavera P6 / MS Project), and the System Monitor with paradigm vitals.
Subsequent entries are cut automatically from merged PRs.
