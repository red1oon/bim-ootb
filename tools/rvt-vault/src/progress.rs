// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC: bim-ootb prompts/LargeRVT.md §4c RVT-PROGRESS (Witness: W-RVT-BIG-TWIN P1). Read the § log after every run.
// ISSUE: a 1 GB .rvt takes ~2 minutes in one request; the page could only say "reading…" with no sign of life (owner 2026-12-18: "Do show
//        status message of ops progress for user to note when doing such").
// WHAT:  the ONE running job's state (the instrument runs one job at a time): its kind, phase, the reader's own stage (rvt-rs ProgressEvent:
//        stage, done, total; its partition scan reports only start and end, so no percentage is invented), bytes received of the upload,
//        seconds since it began. GET /v1/progress answers it as JSON. Nothing here touches the file.
use std::io::Read;
use std::sync::Mutex;
use std::time::Instant;

struct P { kind: &'static str, phase: &'static str, stage: String, done: u64, total: Option<u64>, recv: u64, len: u64, t0: Option<Instant> }
static S: Mutex<P> = Mutex::new(P { kind: "idle", phase: "idle", stage: String::new(), done: 0, total: None, recv: 0, len: 0, t0: None });

fn with<F: FnOnce(&mut P)>(f: F) { if let Ok(mut p) = S.lock() { f(&mut p) } }
pub fn begin(kind: &'static str, len: u64) { with(|p| { *p = P { kind, phase: "receiving", stage: String::new(), done: 0, total: None, recv: 0, len, t0: Some(Instant::now()) }; }); }
pub fn phase(ph: &'static str) {
    with(|p| { p.phase = ph; });
    let (k, secs) = { let p = S.lock().map(|p| (p.kind, p.t0.map(|t| t.elapsed().as_secs_f64()).unwrap_or(0.0))).unwrap_or(("?", 0.0)); p };
    println!("§VAULT_PROGRESS kind={k} phase={ph} secs={secs:.1}");
}
pub fn stage(st: &str, done: u64, total: Option<u64>) { with(|p| { if p.stage != st { println!("§VAULT_PROGRESS kind={} stage={st} secs={:.1}", p.kind, p.t0.map(|t| t.elapsed().as_secs_f64()).unwrap_or(0.0)); } p.stage = st.to_string(); p.done = done; p.total = total; }); }
pub fn end() { with(|p| { *p = P { kind: "idle", phase: "idle", stage: String::new(), done: 0, total: None, recv: 0, len: 0, t0: None }; }); }
// read exactly `len` bytes in 8 MiB chunks, reporting bytes received
pub fn read_body<R: Read>(r: &mut R, len: u64) -> Option<Vec<u8>> {
    let mut buf = vec![0u8; len as usize]; let mut off = 0usize;
    while off < buf.len() {
        let end = (off + (8 << 20)).min(buf.len());
        match r.read(&mut buf[off..end]) { Ok(0) | Err(_) => return None, Ok(n) => { off += n; with(|p| { p.recv = off as u64; }); } }
    }
    Some(buf)
}
pub fn json() -> String {
    let p = match S.lock() { Ok(p) => p, Err(e) => e.into_inner() };
    format!("{{\"kind\":\"{}\",\"phase\":\"{}\",\"stage\":\"{}\",\"done\":{},\"total\":{},\"received\":{},\"length\":{},\"secs\":{:.1}}}",
        p.kind, p.phase, p.stage, p.done, p.total.map(|t| t.to_string()).unwrap_or("null".into()), p.recv, p.len, p.t0.map(|t| t.elapsed().as_secs_f64()).unwrap_or(0.0))
}
