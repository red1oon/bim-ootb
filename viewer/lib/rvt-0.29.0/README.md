# rvt-rs 0.31.0 (WebAssembly build), vendored (the folder keeps its first name, rvt-0.29.0, so no link breaks)

Third-party, Apache-2.0 (see `LICENSE` and `NOTICE` beside this file). Clean-room Revit reader by its authors:
https://github.com/DrunkOnJava/rvt-rs, version 0.31.0 at upstream commit `1778255ea91bceffb3405e862195b1f26b11435e` (95 commits after the `v0.31.0` tag). The limit on the field values read from one saved-graphics graph is 8,000,000 in every build; upstream sets 1,000,000 for a 32-bit one, and our patch 0023 lifts it (measured: no more memory). **Modified by ten small patches** (0005, 0006, 0009, 0012, 0014, 0017, 0019, 0021, 0022, 0023: `tools/rvt-readers/README-RVT.md`, "Patched reader").

Built from that commit, patched, by `bash tools/rvt-readers/build_wasm.sh` (`cargo build --release --locked -p rvt-wasm --target wasm32-unknown-unknown`, Rust 1.88, then
`wasm-bindgen 0.2.118 --target web --out-name rvt`); the sha256 of `rvt_bg.wasm` is recorded in `tools/rvt-readers/patches/rvt_bg.wasm.sha256` (it embeds the build path, so a rebuild in another checkout path differs in a few bytes; W-RVT-FLIP-DOORS checks the shipped file against the record). Loaded only when a `.rvt` is opened with `viewer.html?rvt=1`
(`viewer/rvt_open.js`, `viewer/rvt_worker.js`).

`rvt_bridge_classes.json` is ours (MIT): the per-class verdict that the W-RVT-BRIDGE measurement gave for this
reader against Revit's own IFC export (bim-compiler `prompts/MODELLER_MASTER.md` §RVT-BRIDGE RESULT, anonymous totals).
