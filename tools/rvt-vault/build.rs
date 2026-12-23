// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — bim-ootb prompts/LargeRVT.md §4b-K (Witness: W-RVT-CACHE-KEY, viewer/tests/witness_rvt_cache_key.js).
// The patch set this instrument's reader is built from, for GET /v1/hello ("patches"): the SHA-256 (first 16 hex) of
// ../rvt-readers/patches/rvt-rs-*.patch in name order, the same bytes in the same order tools/rvt-readers/build_wasm.sh records for the
// tab's wasm. The apps key their convert-once store by it, so a file opened with an older reader is read again after a patch changes.
use sha2::{Digest, Sha256};

fn main() {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../rvt-readers/patches");
    let mut names: Vec<String> = std::fs::read_dir(&dir)
        .map(|d| d.filter_map(Result::ok).map(|e| e.file_name().to_string_lossy().into_owned()).filter(|n| n.starts_with("rvt-rs-") && n.ends_with(".patch")).collect())
        .unwrap_or_default();
    names.sort();
    let mut h = Sha256::new();
    for n in &names {
        h.update(std::fs::read(dir.join(n)).expect("a patch file that was listed can be read"));
    }
    let hex: String = h.finalize().iter().take(8).map(|b| format!("{b:02x}")).collect();
    println!("cargo:rerun-if-changed={}", dir.display());
    println!("cargo:rustc-env=RVT_PATCHSET={}", if names.is_empty() { "none".to_string() } else { hex });
}
