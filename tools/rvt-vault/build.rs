// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — bim-ootb prompts/LargeRVT.md §4b-K (Witness: W-RVT-CACHE-KEY, viewer/tests/witness_rvt_cache_key.js).
// The patch set this instrument's reader is built from, for GET /v1/hello ("patches"): the SHA-256 (first 16 hex) of
// ../rvt-readers/patches/rvt-rs-*.patch in name order, the same bytes in the same order tools/rvt-readers/build_wasm.sh records for the
// tab's wasm. The apps key their convert-once store by it, so a file opened with an older reader is read again after a patch changes.
use sha2::{Digest, Sha256};

fn main() {
    // asked when the build runs, not fixed when this file was compiled: a kept target directory once held the path of a checkout that was gone
    let dir = std::path::PathBuf::from(std::env::var("CARGO_MANIFEST_DIR").expect("cargo sets CARGO_MANIFEST_DIR")).join("../rvt-readers/patches");
    let mut names: Vec<String> = std::fs::read_dir(&dir)
        .map(|d| d.filter_map(Result::ok).map(|e| e.file_name().to_string_lossy().into_owned()).filter(|n| n.starts_with("rvt-rs-") && n.ends_with(".patch")).collect())
        .unwrap_or_default();
    names.sort();
    assert!(!names.is_empty(), "no rvt-rs-*.patch in {}: an instrument that cannot name its reader's patches must not be built", dir.display());
    let mut h = Sha256::new();
    for n in &names {
        h.update(std::fs::read(dir.join(n)).expect("a patch file that was listed can be read"));
    }
    let hex: String = h.finalize().iter().take(8).map(|b| format!("{b:02x}")).collect();
    println!("cargo:rerun-if-changed={}", dir.display());
    println!("cargo:rustc-env=RVT_PATCHSET={}", hex);
}
