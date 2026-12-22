# rvt-rs 0.29.0 (WebAssembly build), vendored

Third-party, Apache-2.0 (see `LICENSE` and `NOTICE` beside this file). Clean-room Revit reader by its authors:
https://github.com/DrunkOnJava/rvt-rs, version 0.29.0 at upstream commit `10a3c6ae0f30bf851806a6f31d58c70178d778b1` (62 commits after the `v0.29.0` tag; it holds three fixes we reported and carried as patches 0001-0003 until 2026-12-22: the `GFlipControl` skip, upstream #2373 / #2379, and, in #2410, a flagged `GInstance` whose matrix is a pure rotation drawn on 2023+ files with `GText` skipped, and a higher limit on the field values read from one saved-graphics graph. That limit is 8,000,000 on a 64-bit build and stays 1,000,000 in this 32-bit WebAssembly build: upstream's choice for a tab's 4 GiB; prompts/RVT_LANE.md §RVT-PIN-C696CD4; the pin moved on to this commit in §RVT-PIN-10A3C6AE). **Modified by one small patch** (`tools/rvt-readers/patches/`): 0004 cuts a door's hole to the outline its symbol cuts, not to the box of its open leaf (prompts/RVT_DOOR_HOLES.md).

Built from that commit, patched, by `bash tools/rvt-readers/build_wasm.sh` (`cargo build --release --locked -p rvt-wasm --target wasm32-unknown-unknown`, Rust 1.88, then
`wasm-bindgen 0.2.118 --target web --out-name rvt`); the sha256 of `rvt_bg.wasm` is recorded in `tools/rvt-readers/patches/rvt_bg.wasm.sha256` (it embeds the build path, so a rebuild in another checkout path differs in a few bytes; W-RVT-FLIP-DOORS checks the shipped file against the record). Loaded only when a `.rvt` is opened with `viewer.html?rvt=1`
(`viewer/rvt_open.js`, `viewer/rvt_worker.js`).

`rvt_bridge_classes.json` is ours (MIT): the per-class verdict that the W-RVT-BRIDGE measurement gave for this
reader against Revit's own IFC export (bim-compiler `prompts/MODELLER_MASTER.md` §RVT-BRIDGE RESULT, anonymous totals).
