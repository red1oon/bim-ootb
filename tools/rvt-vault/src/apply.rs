// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MODELLER_MASTER.md §RVT-ROUNDTRIP-TOUR T-G5 (Witness: W-RVT-APPLY). Read the § log after every run.
// ISSUE: the Modeller's change file (rvt_delta.js) said WHAT to change in a .rvt, but nothing on the user's machine wrote it: "Save back to
//        Revit" had no engine (RVT_LANE REDEMPTION GATE G5).
// WHAT:  POST /v1/apply. Body = 4-byte big-endian length + the change file (JSON) + the .rvt bytes the page holds. The .rvt must be the one
//        the reader read (its SHA-256 == source.sha256, else the whole file is refused: a second apply onto the edited file can never double).
//        Only `set_param` ops are written, by RvtIO (MIT, pinned), run ONLY through the no-network contract (the wrapper given by
//        --rvtio-nonet, its `§RVTIO_NONET … verdict=PASS` required). RvtIO's output is written BESIDE its input in a private temp folder (its
//        same-folder rule, measured) and the folder is removed before answering. Answer = 4-byte length + the result JSON + the edited bytes
//        (none when nothing was applied). RvtIO's own refusal text is passed through per op; a cloud-flagged model says so in plain words.
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::Instant;

pub fn hex(b: &[u8]) -> String { let d = Sha256::digest(b); d.iter().map(|x| format!("{x:02x}")).collect() }

fn private_dir() -> std::io::Result<PathBuf> {
    let n = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
    let d = std::env::temp_dir().join(format!("rvt-vault-apply-{}-{n}", std::process::id()));
    let mut b = std::fs::DirBuilder::new();
    #[cfg(unix)]
    { use std::os::unix::fs::DirBuilderExt; b.mode(0o700); }
    b.create(&d)?;
    Ok(d)
}

struct Run { ok: bool, verdict: String, reason: String }
fn good(v: &str) -> bool { v == "PASS" || v == "SELF" }

// one RvtIO edit-parameters run through the wrapper; reason = RvtIO's first error line (or the wrapper's verdict)
// engine: "direct:<RvtIO.Cli>" (the release: RvtIO bundled beside the instrument, self-contained) or a path to rvtio_nonet.sh (the lane's traced
// wrapper). §RVT-ROUNDTRIP-TOUR T-G1: what the instrument itself enforces on the RvtIO child, every platform: no .NET diagnostics IPC socket
// (DOTNET_EnableDiagnostics=0), no telemetry, its own temp folder as the working directory; the verdict is then SELF (self-enforced, not traced);
// the traced proof that the child opens no socket is the Linux witness (W-RVT-RELEASE, strace), Windows enforcement is row G1b.
fn rvtio(nonet: &str, dir: &Path, src: &str, out: &str, edits: &str) -> Run {
    let direct = nonet.strip_prefix("direct:");
    let r = match direct {
        Some(exe) => Command::new(exe).args(["edit-parameters", src, out, edits]).env("DOTNET_EnableDiagnostics", "0")
            .env("DOTNET_CLI_TELEMETRY_OPTOUT", "1").env("DOTNET_NOLOGO", "1").current_dir(dir).output(),
        None => Command::new("bash").arg(nonet).args(["edit-parameters", src, out, edits])
            .env("RVTIO_NONET_LOG", dir.join("nonet.trace")).current_dir(dir).output(),
    };
    let o = match r { Ok(o) => o, Err(e) => return Run { ok: false, verdict: "NOT_RUN".into(), reason: format!("wrapper did not start: {e}") } };
    let text = format!("{}\n{}", String::from_utf8_lossy(&o.stdout), String::from_utf8_lossy(&o.stderr));
    let verdict = if direct.is_some() { "SELF".to_string() } else { text.lines().find(|l| l.starts_with("§RVTIO_NONET")).and_then(|l| l.split("verdict=").nth(1)).map(|v| v.split_whitespace().next().unwrap_or("").to_string())
        .or_else(|| text.lines().find(|l| l.starts_with("§RVTIO_PIN")).and_then(|l| l.split("verdict=").nth(1)).map(|v| format!("PIN_{}", v.trim())))
        .unwrap_or_else(|| "NONE".into()) };
    let ok = o.status.success() && good(&verdict) && dir.join(out).exists();
    let mut reason = text.lines().find(|l| l.to_ascii_lowercase().contains("error") || l.contains("refused")).unwrap_or("").trim().to_string();
    if reason.to_ascii_lowercase().contains("cloud") { reason = format!("cloud-model — save a standalone local copy in Revit first (RvtIO: {reason})"); }
    if !ok && reason.is_empty() { reason = format!("rvtio exit={:?} verdict={verdict}", o.status.code()); }
    Run { ok, verdict, reason }
}

// apply(body, nonet) -> (http status, result json, edited bytes)
pub fn apply(body: &[u8], nonet: Option<&str>) -> (&'static str, Value, Vec<u8>) {
    let t0 = Instant::now();
    let bad = |code: &'static str, why: &str| (code, json!({"format": "bimootb.rvtdelta.result", "version": 1, "error": why}), Vec::new());
    if body.len() < 4 { return bad("400 Bad Request", "body shorter than its length prefix"); }
    let n = u32::from_be_bytes([body[0], body[1], body[2], body[3]]) as usize;
    if body.len() < 4 + n { return bad("400 Bad Request", "length prefix longer than the body"); }
    let delta: Value = match serde_json::from_slice(&body[4..4 + n]) { Ok(v) => v, Err(e) => return bad("400 Bad Request", &format!("change file is not JSON: {e}")) };
    if delta["format"] != "bimootb.rvtdelta" { return bad("400 Bad Request", "not a bimootb.rvtdelta change file"); }
    let rvt = &body[4 + n..];
    let src_sha = hex(rvt);
    let want = delta["source"]["sha256"].as_str().unwrap_or("");
    let ops = delta["ops"].as_array().cloned().unwrap_or_default();
    let mut res: Vec<Value> = ops.iter().enumerate().map(|(i, o)| json!({"i": i, "kind": o["kind"], "element_id": o["target"]["element_id"], "param": o["param"]["name"],
        "value": o["value"]["text"], "status": "refused", "reason": ""})).collect();
    let mut result = json!({"format": "bimootb.rvtdelta.result", "version": 1, "engine": "rvtio", "source_sha256": src_sha, "output_sha256": null,
        "nonet": null, "not_applied_here": delta["not_applied_here"]});
    let finish = |code: &'static str, mut result: Value, res: Vec<Value>, bytes: Vec<u8>| {
        let applied = res.iter().filter(|r| r["status"] == "applied").count();
        println!("§VAULT_APPLY ops={} applied={applied} refused={} nonet={} out_bytes={} secs={:.1} code={code}", res.len(), res.len() - applied,
            result["nonet"].as_str().unwrap_or("-"), bytes.len(), t0.elapsed().as_secs_f64());
        result["ops"] = Value::Array(res);
        (code, result, bytes)
    };
    if want != src_sha {
        for r in res.iter_mut() { r["reason"] = json!("source_mismatch: this .rvt is not the file the change file was made from (sha256 differs)"); }
        return finish("409 Conflict", result, res, Vec::new());
    }
    let Some(nonet) = nonet else {
        for r in res.iter_mut() { r["reason"] = json!("no_rvtio: RvtIO is not beside the instrument (rvtio/RvtIO.Cli) and no --rvtio / --rvtio-nonet was given"); }
        return finish("503 Service Unavailable", result, res, Vec::new());
    };
    // the edits RvtIO takes; anything else stays as RvtIO cannot write it
    let mut edits: Vec<(usize, Value)> = Vec::new();
    for (i, o) in ops.iter().enumerate() {
        let (eid, pid, txt) = (o["target"]["element_id"].as_i64(), o["param"]["id"].as_i64(), o["value"]["text"].as_str());
        if o["kind"] == "set_param" && eid.is_some() && pid.is_some() && txt.is_some() {
            edits.push((i, json!({"elementId": eid, "parameterId": pid, "value": txt})));
        } else { res[i]["reason"] = json!("rvtio_unsupported"); }
    }
    if edits.is_empty() { return finish("200 OK", result, res, Vec::new()); }
    let dir = match private_dir() { Ok(d) => d, Err(e) => { for r in res.iter_mut() { r["reason"] = json!(format!("temp folder: {e}")); } return finish("500 Internal Server Error", result, res, Vec::new()); } };
    let mut out_bytes = Vec::new();
    let w = std::fs::write(dir.join("src.rvt"), rvt).and_then(|_| std::fs::write(dir.join("edits.json"), Value::Array(edits.iter().map(|e| e.1.clone()).collect()).to_string()));
    if let Err(e) = w { for (i, _) in &edits { res[*i]["reason"] = json!(format!("temp write: {e}")); } }
    else {
        let all = rvtio(nonet, &dir, "src.rvt", "out.rvt", "edits.json");
        result["nonet"] = json!(all.verdict);
        let mut cur = String::from("src.rvt");
        if all.ok { for (i, _) in &edits { res[*i]["status"] = json!("applied"); } cur = "out.rvt".into(); }
        else if !good(&all.verdict) || all.reason.contains("cloud-model") {
            // the contract failed, or the whole file is refused: no per-op retry
            for (i, _) in &edits { res[*i]["reason"] = json!(if !good(&all.verdict) { format!("nonet_{}: {}", all.verdict, all.reason) } else { all.reason.clone() }); }
        } else {
            // RvtIO refused the batch: each op alone, chained, so every op carries RvtIO's own reason
            for (k, (i, e)) in edits.iter().enumerate() {
                let (ej, oj) = (format!("e{k}.json"), format!("o{k}.rvt"));
                if std::fs::write(dir.join(&ej), Value::Array(vec![e.clone()]).to_string()).is_err() { res[*i]["reason"] = json!("temp write"); continue; }
                let one = rvtio(nonet, &dir, &cur, &oj, &ej);
                if !good(&one.verdict) { result["nonet"] = json!(one.verdict.clone()); }
                if one.ok { res[*i]["status"] = json!("applied"); cur = oj; } else { res[*i]["reason"] = json!(one.reason); }
            }
        }
        if cur != "src.rvt" { if let Ok(b) = std::fs::read(dir.join(&cur)) { result["output_sha256"] = json!(hex(&b)); out_bytes = b; } }
    }
    let _ = std::fs::remove_dir_all(&dir);
    finish("200 OK", result, res, out_bytes)
}
