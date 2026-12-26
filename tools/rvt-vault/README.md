# rvt-vault — the local instrument that opens the vault

The BIM OOTB Viewer reads Revit files up to 100 MB inside your browser tab, with nothing to install. Bigger Revit files
need more memory than a browser tab is given (a tab stops at 4 GB). `rvt-vault` is a small program you run on your own
computer that reads the file there instead and hands the result back to the Viewer page. It is the only install the
Viewer ever asks for, and only for large Revit files.

**What it does, and nothing else**

- It listens on `127.0.0.1:47800` only: your own computer, never your network.
- It answers three requests: "are you there?", "convert these bytes" (the file you picked in the Viewer), and "save back"
  (the Modeller's **Save back to Revit…**: your edits are written into a COPY of the .rvt you opened, and the copy comes back
  to the page, which saves it as `<name>.edited.rvt`). Mark / Comments are written by RvtIO; a move, a change of type (to a
  type the file already has) and a delete are planned by the instrument (with the same reader) and written by `rvtio/rvtmove`
  through RvtIO's public writer. Each edit comes back as written or refused, with the reason. A workshared or cloud-flagged
  model is never written for move / type / delete. One thing can be added: a walked fixture, written as a copy of an existing
  fixture of the same family in your file (`rvtclone`, built from `rvtclone/`; `--rvtclone <path>`, or `RvtIO.RootProbe` beside
  RvtIO.Cli). A family your file does not hold is never invented (Revit creates the family; this adds an instance of it).
- It never opens a file by itself and keeps nothing after it answers. Save back alone writes, into a private temporary
  folder it deletes before answering; your original file is never touched. It refuses a .rvt that is not the one the
  edits were made on, and a cloud-flagged model ("save a standalone local copy in Revit first").
- It answers only the Viewer's own pages (GitHub Pages and `localhost`); any other web page is refused.

**Run it**

1. Get `rvt-vault` for your system from the releases page (https://github.com/red1oon/bim-ootb/releases?q=rvt-vault):
   `…-windows-x64.zip`, `…-macos-arm64.tar.gz` or `…-linux-x64.tar.gz`. Check it against `SHA256SUMS` on the same page
   (`sha256sum -c SHA256SUMS --ignore-missing`, or `certutil -hashfile <file> SHA256` on Windows). Unpack it anywhere: the
   folder holds `rvt-vault`, `rvtio/` (the writer, with its own .NET inside: nothing else to install) and `LICENSES/`.
2. Run it. It prints `§VAULT_LISTEN port=47800` and waits. Leave it running.
3. In the Viewer, pick the Revit file again, or press **Install local instrument** in the Vault window: the window
   notices the instrument within two seconds and carries on by itself.

Your browser may ask once whether this site may reach devices on your computer: allow it, or the page cannot talk to
the instrument.

**Build it yourself** (Rust 1.88 or newer): first `bash ../rvt-readers/patch_rvt_rs.sh` (makes the pinned reader plus our seven small patches, see `../rvt-readers/README-RVT.md` "Patched reader"), then `cargo build --release` in this folder; the program is
`target/release/rvt-vault`.

**Save back uses RvtIO** (MIT, https://github.com/IOExtend/RvtIO, pinned commit `14db78c`). The release carries it
self-contained in `rvtio/` beside the program, and the instrument finds it there. It runs RvtIO with .NET's diagnostics
channel and telemetry switched off, in a private temporary folder; the instrument itself listens on 127.0.0.1 only and
connects nowhere. (Developers building from source: `--rvtio <path to RvtIO.Cli>`, or the lane's traced wrapper
`--rvtio-nonet <rvtio_nonet.sh>`; `--rvtmove <path>` for the move / type / delete writer built from `rvtmove/`.) Without RvtIO, Save back answers `no_rvtio` and writes nothing.

**The reader inside** is rvt-rs 0.31.0 at upstream commit `ba1790f` (73 commits after the v0.31.0 tag; it holds our three fixes that upstream merged: `GFlipControl` #2379, the saved-mesh graph-value limit and unscaled flagged instances + `GText` #2410), plus six small patches of ours: rvt-rs's own saved-mesh recovery turned on (shapes with spline surfaces are drawn instead of boxes; railings held back), a beam's curved saved shape (a round bar is drawn round, not as the square around it), a Level block that reads -3, a curved face whose edge names one face only, a looser limit (0.0076 mm) on how far a saved edge point may lie off the flat face beside it, and saved faceted meshes that carry one normal for each point. Apache-2.0, a clean-room Revit reader by its own authors
(https://github.com/DrunkOnJava/rvt-rs). What it reads well and what it does not was measured against Revit's own IFC
export: bim-compiler `prompts/MODELLER_MASTER.md` §RVT-BRIDGE RESULT. The Viewer shows that as a yellow line after
opening.

Spec: bim-compiler `prompts/MODELLER_MASTER.md` §RVT-VAULT-HELPER · Witness: W-RVT-VAULT. Save back: §RVT-ROUNDTRIP-TOUR T-G5 + bim-ootb `prompts/RVT_LANE.md` §RVT-ONE-APPLY · Witness: W-RVT-APPLY.
