# rvt-vault — the local instrument that opens the vault

The BIM OOTB Viewer reads Revit files up to 100 MB inside your browser tab, with nothing to install. Bigger Revit files
need more memory than a browser tab is given (a tab stops at 4 GB). `rvt-vault` is a small program you run on your own
computer that reads the file there instead and hands the result back to the Viewer page. It is the only install the
Viewer ever asks for, and only for large Revit files.

**What it does, and nothing else**

- It listens on `127.0.0.1:47800` only: your own computer, never your network.
- It answers three requests: "are you there?", "convert these bytes" (the file you picked in the Viewer), and "save back"
  (the Modeller's **Save back to Revit…**: your Mark / Comments edits are written into a COPY of the .rvt you opened, by
  RvtIO, and the copy comes back to the page, which saves it as `<name>.edited.rvt`).
- It never opens a file by itself and keeps nothing after it answers. Save back alone writes, into a private temporary
  folder it deletes before answering; your original file is never touched. It refuses a .rvt that is not the one the
  edits were made on, and a cloud-flagged model ("save a standalone local copy in Revit first").
- It answers only the Viewer's own pages (GitHub Pages and `localhost`); any other web page is refused.

**Run it**

1. Get `rvt-vault` for your system (prebuilt files will be listed on the releases page; until then, build it: below).
2. Run it. It prints `§VAULT_LISTEN port=47800` and waits. Leave it running.
3. In the Viewer, pick the Revit file again, or press **Install local instrument** in the Vault window: the window
   notices the instrument within two seconds and carries on by itself.

Your browser may ask once whether this site may reach devices on your computer: allow it, or the page cannot talk to
the instrument.

**Build it yourself** (Rust 1.88 or newer): `cargo build --release` in this folder; the program is
`target/release/rvt-vault`.

**Save back needs RvtIO** (MIT, https://github.com/IOExtend/RvtIO, pinned commit `14db78c`, .NET 8) and the no-network
wrapper that runs it: start the instrument with `--rvtio-nonet <path to rvtio_nonet.sh>` (bim-compiler
`scripts/rvt_bridge/rvtio_nonet.sh`: it refuses an unpinned RvtIO and any run that opens a socket). Without it, Save back
answers `no_rvtio` and writes nothing. Linux / macOS today; the Windows form of that wrapper is a later step.

**The reader inside** is rvt-rs 0.29.0 (commit `4980cbe`), Apache-2.0, a clean-room Revit reader by its own authors
(https://github.com/DrunkOnJava/rvt-rs). What it reads well and what it does not was measured against Revit's own IFC
export: bim-compiler `prompts/MODELLER_MASTER.md` §RVT-BRIDGE RESULT. The Viewer shows that as a yellow line after
opening.

Spec: bim-compiler `prompts/MODELLER_MASTER.md` §RVT-VAULT-HELPER · Witness: W-RVT-VAULT. Save back: §RVT-ROUNDTRIP-TOUR T-G5 · Witness: W-RVT-APPLY.
