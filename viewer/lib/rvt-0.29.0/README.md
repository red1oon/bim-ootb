# rvt-rs 0.29.0 (WebAssembly build), vendored

Third-party, Apache-2.0 (see `LICENSE` and `NOTICE` beside this file). Clean-room Revit reader by its authors:
https://github.com/DrunkOnJava/rvt-rs, tag `v0.29.0`, commit `4980cbefe7a3bc7ed8bae4dd03c7e6aef3cf3a99`. Not modified.

Built from that tag with `cargo build --release --locked -p rvt-wasm --target wasm32-unknown-unknown` (Rust 1.88) and
`wasm-bindgen 0.2.118 --target web --out-name rvt`. Loaded only when a `.rvt` is opened with `viewer.html?rvt=1`
(`viewer/rvt_open.js`, `viewer/rvt_worker.js`).

`rvt_bridge_classes.json` is ours (MIT): the per-class verdict that the W-RVT-BRIDGE measurement gave for this
reader against Revit's own IFC export (bim-compiler `prompts/MODELLER_MASTER.md` §RVT-BRIDGE RESULT, anonymous totals).
