# rvt-rs 0.29.0 (WebAssembly build), vendored

Third-party, Apache-2.0 (see `LICENSE` and `NOTICE` beside this file). Clean-room Revit reader by its authors:
https://github.com/DrunkOnJava/rvt-rs, tag `v0.29.0`, commit `4980cbefe7a3bc7ed8bae4dd03c7e6aef3cf3a99`. **Modified by a one-line patch** (2026-12-21): `GFlipControl` (the one-way flip grip of a door or window family, no surface) is skipped in the saved-graphics traversal exactly as the reader already skips `GBiFlipControl`; without it the reader refused the element's whole saved mesh and the element stayed a bounding-box block. The patch is `tools/rvt-readers/patches/rvt-rs-0001-gflipcontrol.patch` (Apache-2.0, as the file it changes), reported upstream as DrunkOnJava/rvt-rs#2373; drop it when upstream fixes it. `rvt.js` is the build's own, byte for byte as before.

Built from that tag, patched, by `bash tools/rvt-readers/build_wasm.sh` (`cargo build --release --locked -p rvt-wasm --target wasm32-unknown-unknown`, Rust 1.88, then
`wasm-bindgen 0.2.118 --target web --out-name rvt`); the sha256 of `rvt_bg.wasm` is recorded in `tools/rvt-readers/patches/rvt_bg.wasm.sha256` (it embeds the build path, so a rebuild in another checkout path differs in a few bytes; W-RVT-FLIP-DOORS checks the shipped file against the record). Loaded only when a `.rvt` is opened with `viewer.html?rvt=1`
(`viewer/rvt_open.js`, `viewer/rvt_worker.js`).

`rvt_bridge_classes.json` is ours (MIT): the per-class verdict that the W-RVT-BRIDGE measurement gave for this
reader against Revit's own IFC export (bim-compiler `prompts/MODELLER_MASTER.md` §RVT-BRIDGE RESULT, anonymous totals).
