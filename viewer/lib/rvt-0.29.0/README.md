# rvt-rs 0.31.0 (WebAssembly build), vendored

The folder keeps the name `rvt-0.29.0` it was first served under; the pin has moved past that version inside it (no path changes with a pin move).

Third-party, Apache-2.0 (see `LICENSE` and `NOTICE` beside this file). Clean-room Revit reader by its authors:
https://github.com/DrunkOnJava/rvt-rs, version 0.31.0 at upstream commit `caf4e52926942926fe64767f7776b69ade3035e9` (44 commits after the `v0.31.0` tag; it holds three fixes we reported and carried as patches 0001-0003 until 2026-12-22: the `GFlipControl` skip, upstream #2373 / #2379, and, in #2410, a flagged `GInstance` whose matrix is a pure rotation drawn on 2023+ files with `GText` skipped, and a higher limit on the field values read from one saved-graphics graph. That limit is 8,000,000 on a 64-bit build and stays 1,000,000 in this 32-bit WebAssembly build: upstream's choice for a tab's 4 GiB; prompts/RVT_LANE.md §RVT-PIN-C696CD4; the pin moved on to this commit in §RVT-PIN-CAF4E529). **Modified by six small patches** (`tools/rvt-readers/patches/`, each with its reason in its header; `tools/rvt-readers/README-RVT.md` "Patched reader"): 0005 turns on rvt-rs's own saved-mesh recovery, 0006 draws a beam's curved saved shape, 0007 is rvt-rs's own draft pull request #2101 and 0008 its closed-mesh rule, 0009 reads a Level the reader skipped, 0011 reads two device categories.

Built from that commit, patched, by `bash tools/rvt-readers/build_wasm.sh` (`cargo build --release --locked -p rvt-wasm --target wasm32-unknown-unknown`, Rust 1.88, then
`wasm-bindgen 0.2.118 --target web --out-name rvt`); the sha256 of `rvt_bg.wasm` is recorded in `tools/rvt-readers/patches/rvt_bg.wasm.sha256` (it embeds the build path, so a rebuild in another checkout path differs in a few bytes; W-RVT-FLIP-DOORS checks the shipped file against the record). Loaded only when a `.rvt` is opened with `viewer.html?rvt=1`
(`viewer/rvt_open.js`, `viewer/rvt_worker.js`).

`rvt_bridge_classes.json` is ours (MIT): the per-class verdict that the W-RVT-BRIDGE measurement gave for this
reader against Revit's own IFC export (bim-compiler `prompts/MODELLER_MASTER.md` §RVT-BRIDGE RESULT, anonymous totals).
