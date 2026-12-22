# rvt-rs 0.29.0 (WebAssembly build), vendored

Third-party, Apache-2.0 (see `LICENSE` and `NOTICE` beside this file). Clean-room Revit reader by its authors:
https://github.com/DrunkOnJava/rvt-rs, version 0.29.0 at upstream commit `ac16c88a95ad9830cd5b519190f1a5e1b2cf95a5` (15 commits after the `v0.29.0` tag; it holds the `GFlipControl` skip we reported, upstream #2373 / #2379, which we carried as patch 0001 until 2026-12-22). **Modified by three small patches** (`tools/rvt-readers/patches/`, applied in order): 0002 raises the field values read from one saved-graphics graph from 1,000,000 to 8,000,000; 0003 draws a flagged `GInstance` whose matrix is a pure rotation on 2023+ files and skips `GText` (annotation text): without these two the reader refused those elements' whole saved meshes and they stayed boxes (prompts/RVT_LANE.md §RVT-FLIP-SHIP, §RVT-BLOCKS-1); 0004 cuts a door's hole to the outline its symbol cuts, not to the box of its open leaf (prompts/RVT_DOOR_HOLES.md).

Built from that commit, patched, by `bash tools/rvt-readers/build_wasm.sh` (`cargo build --release --locked -p rvt-wasm --target wasm32-unknown-unknown`, Rust 1.88, then
`wasm-bindgen 0.2.118 --target web --out-name rvt`); the sha256 of `rvt_bg.wasm` is recorded in `tools/rvt-readers/patches/rvt_bg.wasm.sha256` (it embeds the build path, so a rebuild in another checkout path differs in a few bytes; W-RVT-FLIP-DOORS checks the shipped file against the record). Loaded only when a `.rvt` is opened with `viewer.html?rvt=1`
(`viewer/rvt_open.js`, `viewer/rvt_worker.js`).

`rvt_bridge_classes.json` is ours (MIT): the per-class verdict that the W-RVT-BRIDGE measurement gave for this
reader against Revit's own IFC export (bim-compiler `prompts/MODELLER_MASTER.md` §RVT-BRIDGE RESULT, anonymous totals).
