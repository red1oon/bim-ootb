// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MODELLER_MASTER.md §RVT-ROUNDTRIP-TOUR T-G5 (Witness: W-RVT-APPLY) + bim-ootb prompts/RVT_LANE.md
//   §RVT-ONE-APPLY (one apply path for set_param / move / retype / delete). Read the § log after every run.
// ISSUE: the Modeller's change file (rvt_delta.js) said WHAT to change in a .rvt, but nothing on the user's machine wrote it: "Save back to
//        Revit" had no engine (RVT_LANE REDEMPTION GATE G5); then it wrote only set_param, while move / delete / retype lived in Python scripts
//        a Revit user does not have (§RVT-ONE-APPLY).
// WHAT:  POST /v1/apply. Body = 4-byte big-endian length + the change file (JSON) + the .rvt bytes the page holds. The .rvt must be the one
//        the reader read (its SHA-256 == source.sha256, else the whole file is refused: a second apply onto the edited file can never double).
//        Each op is dispatched by kind: `set_param` -> RvtIO edit-parameters (MIT, pinned), run ONLY through the no-network contract (the
//        wrapper given by --rvtio-nonet, its `§RVTIO_NONET … verdict=PASS` required, or the bundled RvtIO with the instrument's own env);
//        `move` / `retype` / `delete` -> src/geom.rs plans the record bytes (rvt-rs, compiled in) and rvtmove writes them through RvtIO's
//        public RvtWriter.Rewrite (same contract). Order: the set_param batch, then each geometry op on the current file (chained), one rewrite
//        per op. A workshared / cloud-flagged file is refused for the geometry kinds before any write (decision 7). Output files are written
//        BESIDE their input in a private temp folder removed before answering. Answer = 4-byte length + the result JSON + the edited bytes
//        (none when nothing was applied). Every op carries its own status + reason + writer.
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use std::collections::HashMap;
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

// one run of a .NET tool beside RvtIO (rvtmove, or RvtIO.Cli coverage for the channel trace) under the same contract as rvtio():
// tool = "rvtio" (RvtIO.Cli) or "rvtmove". Returns (ok exit, verdict, stdout+stderr).
fn tool(nonet: &str, rvtmove: Option<&str>, which: &str, dir: &Path, args: &[&str], tag: &str) -> (bool, String, String) {
    let direct = nonet.strip_prefix("direct:");
    let exe: Option<String> = match which {
        "rvtmove" => rvtmove.map(|s| s.to_string()).or_else(|| direct.and_then(|e| Path::new(e).parent().map(|d| d.join(if cfg!(windows) { "rvtmove.exe" } else { "rvtmove" }).display().to_string()))),
        _ => direct.map(|s| s.to_string()),
    };
    let r = match (direct, which) {
        (Some(_), _) => {
            let Some(exe) = exe else { return (false, "NOT_RUN".into(), "no rvtmove beside RvtIO".into()) };
            Command::new(exe).args(args).env("DOTNET_EnableDiagnostics", "0").env("DOTNET_CLI_TELEMETRY_OPTOUT", "1").env("DOTNET_NOLOGO", "1").current_dir(dir).output()
        }
        (None, "rvtmove") => {
            let Some(exe) = exe else { return (false, "NOT_RUN".into(), "no --rvtmove given".into()) };
            Command::new("bash").arg(nonet).args(args).env("RVTIO_BIN", exe).env("RVTIO_NONET_LOG", dir.join(format!("{tag}.trace"))).current_dir(dir).output()
        }
        (None, _) => Command::new("bash").arg(nonet).args(args).env("RVTIO_NONET_LOG", dir.join(format!("{tag}.trace"))).current_dir(dir).output(),
    };
    let o = match r { Ok(o) => o, Err(e) => return (false, "NOT_RUN".into(), format!("did not start: {e}")) };
    let text = format!("{}\n{}", String::from_utf8_lossy(&o.stdout), String::from_utf8_lossy(&o.stderr));
    let verdict = if direct.is_some() { "SELF".to_string() } else { text.lines().find(|l| l.starts_with("§RVTIO_NONET")).and_then(|l| l.split("verdict=").nth(1)).map(|v| v.split_whitespace().next().unwrap_or("").to_string())
        .or_else(|| text.lines().find(|l| l.starts_with("§RVTIO_PIN")).and_then(|l| l.split("verdict=").nth(1)).map(|v| format!("PIN_{}", v.trim())))
        .unwrap_or_else(|| "NONE".into()) };
    (o.status.success() && good(&verdict), verdict, text)
}

// "=== Partitions/N channel C owner ID class NAME (T) body S bytes" lines of RvtIO's coverage --trace: (partition, channel, owner, size)
fn traced(text: &str) -> Vec<(u32, u32, u64, usize)> {
    text.lines().filter_map(|l| {
        let r = l.trim_start().strip_prefix("=== Partitions/")?;
        let w: Vec<&str> = r.split_whitespace().collect();
        if w.len() < 11 || w[1] != "channel" || w[3] != "owner" || w[5] != "class" || w[8] != "body" { return None; }
        Some((w[0].parse().ok()?, w[2].parse().ok()?, w[4].parse().ok()?, w[9].parse().ok()?))
    }).collect()
}

// one geometry op on the current file: plan (src/geom.rs) -> channels (RvtIO's trace) -> rvtmove -> the new file. Ok(detail) | Err(reason)
fn geom_op(nonet: &str, rvtmove: Option<&str>, dir: &Path, cur: &str, out: &str, k: usize, o: &Value, verdict: &mut String) -> Result<Value, String> {
    let eid = o["target"]["element_id"].as_u64().ok_or("no_element_id")?;
    let kind = o["kind"].as_str().unwrap_or("");
    let doc = crate::geom::open(&dir.join(cur), kind == "delete").map_err(|e| format!("reader: {e}"))?;
    let plan = match kind {
        "move" => {
            let v = &o["value"];
            let m = |k: &str| v[k].as_f64().unwrap_or(0.0) + 0.0;
            // the Modeller's metres -> Revit's feet (ARCHITECTURE NOTE: the conversion is in the wiring, not in the writer); vector_ft = Revit's own unit, as given
            let f = match v["kind"].as_str() { Some("vector_m") => 0.3048, Some("vector_ft") => 1.0, _ => return Err("value_kind (move needs vector_m or vector_ft)".into()) };
            let d = [m("dx") / f + 0.0, m("dy") / f + 0.0, m("dz") / f + 0.0];
            if let (Some(c), Some(want)) = (crate::geom::centre_ft(&doc, eid), o["expect"]["location_m"].as_array()) {
                let tol = o["expect"]["tolerance_m"].as_f64().unwrap_or(0.1);
                let got = [c[0] * 0.3048, c[1] * 0.3048, c[2] * 0.3048];
                let off = (0..3).map(|a| (got[a] - want.get(a).and_then(|x| x.as_f64()).unwrap_or(f64::NAN)).abs()).fold(0.0f64, |a, b| if b.is_nan() { f64::INFINITY } else { a.max(b) });
                if !(off <= tol) { return Err(format!("expect_mismatch:location (the file has the element {off:.3} m from where the change file expects it; tolerance {tol} m)")); }
            }
            crate::geom::plan_move(&doc, eid, d)?
        }
        "retype" => {
            let newt = o["value"]["type_id"].as_i64().ok_or("value.type_id missing")?;
            crate::geom::plan_retype(&doc, eid, newt, o["expect"]["type_id"].as_i64())?
        }
        "delete" => crate::geom::plan_delete(&doc, eid)?,
        _ => return Err("unknown_kind".into()),
    };
    drop(doc);
    // channels: RvtIO's own trace names the 102 records of the owner (by size, and by partition + size for a retype, as the Python writers did)
    let mut by_size: HashMap<usize, u32> = HashMap::new();
    let mut by_ps: HashMap<(u32, usize), u32> = HashMap::new();
    if !plan.edits.is_empty() {
        let es = eid.to_string();
        let (ok, v, text) = tool(nonet, rvtmove, "rvtio", dir, &["coverage", cur, "--trace", &es, "--trace-max", "20", "--trace-bytes", "0"], &format!("trace{k}"));
        if !good(&v) { *verdict = v.clone(); return Err(format!("nonet_{v}: the channel trace")); }
        if !ok { return Err("rvtio_trace_failed".into()); }
        for (p, c, ow, sz) in traced(&text) { if ow == eid { by_size.insert(sz, c); by_ps.insert((p, sz), c); } }
    }
    let mut files = Vec::new();
    for (j, e) in plan.edits.iter().enumerate() { let f = format!("op{k}_r{j}.bin"); std::fs::write(dir.join(&f), &e.body).map_err(|e| format!("temp write: {e}"))?; files.push(f); }
    let mut sfiles = Vec::new();
    for (j, (_, b)) in plan.streams.iter().enumerate() { let f = format!("op{k}_s{j}.bin"); std::fs::write(dir.join(&f), b).map_err(|e| format!("temp write: {e}"))?; sfiles.push(f); }
    let lookup = |e: &crate::geom::Edit| if kind == "retype" { by_ps.get(&(e.partition, e.size)).copied() } else { by_size.get(&e.size).copied() };
    let guesses: Vec<Option<u32>> = if plan.guesses.is_empty() { vec![None] } else { plan.guesses.iter().map(|g| Some(*g)).collect() };
    let mut last = String::new();
    for g in guesses {
        let edits: Vec<Value> = plan.edits.iter().zip(&files).map(|(e, f)| json!({"partition": e.partition, "channel": e.channel.or_else(|| lookup(e)).or(g).unwrap_or(102), "owner": e.owner, "block": 0, "bodyFile": dir.join(f).display().to_string()})).collect();
        let streams: Vec<Value> = plan.streams.iter().zip(&sfiles).map(|((p, _), f)| json!({"path": p, "payloadFile": dir.join(f).display().to_string()})).collect();
        let spec = format!("op{k}.json");
        std::fs::write(dir.join(&spec), json!({"edits": edits, "streams": streams}).to_string()).map_err(|e| format!("temp write: {e}"))?;
        let _ = std::fs::remove_file(dir.join(out));
        let (ok, v, text) = tool(nonet, rvtmove, "rvtmove", dir, &[cur, out, &spec], &format!("write{k}"));
        if !good(&v) { *verdict = v.clone(); return Err(format!("nonet_{v}: {}", text.lines().find(|l| l.contains("§RVTMOVE") || l.contains("§RVTIO_PIN")).unwrap_or("").trim())); }
        last = text.lines().find(|l| l.contains("§RVTMOVE")).unwrap_or(text.trim()).trim().to_string();
        println!("§VAULT_GEOM_TRY op={k} kind={kind} element_id={eid} channels={:?} guess={g:?} rc_ok={ok} {}", edits.iter().map(|e| e["channel"].as_u64().unwrap_or(0)).collect::<Vec<_>>(), last.chars().take(160).collect::<String>());
        if ok && dir.join(out).exists() {
            let mut d = plan.detail.clone();
            d["channels"] = Value::Array(edits.iter().map(|e| e["channel"].clone()).collect());
            return Ok(d);
        }
        if plan.edits.iter().all(|e| e.channel.is_some() || lookup(e).is_some()) { break; }
    }
    Err(format!("writer_refused: {}", if last.is_empty() { "rvtmove gave no answer".to_string() } else { last }))
}

// apply(body, nonet, rvtmove) -> (http status, result json, edited bytes)
pub fn apply(body: &[u8], nonet: Option<&str>, rvtmove: Option<&str>) -> (&'static str, Value, Vec<u8>) {
    let t0 = Instant::now();
    let bad = |code: &'static str, why: &str| (code, json!({"format": "bimootb.rvtdelta.result", "version": 2, "error": why}), Vec::new());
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
        "value": if o["kind"] == "set_param" { o["value"]["text"].clone() } else if o["kind"] == "retype" { o["value"]["type_id"].clone() } else if o["kind"] == "move" { json!([o["value"]["dx"], o["value"]["dy"], o["value"]["dz"]]) } else { Value::Null },
        "status": "refused", "reason": "", "writer": match o["kind"].as_str() { Some("set_param") => "rvtio", Some("move") => "rvt-vault/tuple", Some("retype") => "rvt-vault/type", Some("delete") => "rvt-vault/elemtable", _ => "-" }})).collect();
    let mut result = json!({"format": "bimootb.rvtdelta.result", "version": 2, "engine": "rvt-vault", "source_sha256": src_sha, "output_sha256": null,
        "nonet": null, "not_applied_here": delta["not_applied_here"]});
    let finish = |code: &'static str, mut result: Value, res: Vec<Value>, bytes: Vec<u8>| {
        let applied = res.iter().filter(|r| r["status"] == "applied").count();
        let by = |k: &str| res.iter().filter(|r| r["kind"] == k && r["status"] == "applied").count();
        println!("§VAULT_APPLY ops={} applied={applied} refused={} set_param={} move={} retype={} delete={} nonet={} out_bytes={} secs={:.1} code={code}", res.len(), res.len() - applied,
            by("set_param"), by("move"), by("retype"), by("delete"), result["nonet"].as_str().unwrap_or("-"), bytes.len(), t0.elapsed().as_secs_f64());
        for r in res.iter().filter(|r| r["status"] != "applied") { println!("§VAULT_APPLY_REFUSED i={} kind={} element_id={} reason={}", r["i"], r["kind"].as_str().unwrap_or("-"), r["element_id"], r["reason"].as_str().unwrap_or("")); }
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
    // the edits RvtIO takes; the geometry kinds go to src/geom.rs; anything else is refused by name
    let mut edits: Vec<(usize, Value)> = Vec::new();
    let mut geo: Vec<usize> = Vec::new();
    for (i, o) in ops.iter().enumerate() {
        let (eid, pid, txt) = (o["target"]["element_id"].as_i64(), o["param"]["id"].as_i64(), o["value"]["text"].as_str());
        match o["kind"].as_str() {
            Some("set_param") if eid.is_some() && pid.is_some() && txt.is_some() => edits.push((i, json!({"elementId": eid, "parameterId": pid, "value": txt}))),
            Some("move") | Some("retype") | Some("delete") => geo.push(i),
            _ => { res[i]["reason"] = json!("unsupported_kind"); }
        }
    }
    geo.sort_by_key(|&i| match ops[i]["kind"].as_str() { Some("move") => 0, Some("retype") => 1, _ => 2 });
    if edits.is_empty() && geo.is_empty() { return finish("200 OK", result, res, Vec::new()); }
    let dir = match private_dir() { Ok(d) => d, Err(e) => { for r in res.iter_mut() { r["reason"] = json!(format!("temp folder: {e}")); } return finish("500 Internal Server Error", result, res, Vec::new()); } };
    let mut out_bytes = Vec::new();
    let mut cur = String::from("src.rvt");
    if let Err(e) = std::fs::write(dir.join("src.rvt"), rvt) { for r in res.iter_mut() { r["reason"] = json!(format!("temp write: {e}")); } }
    else {
        if !edits.is_empty() {
            if let Err(e) = std::fs::write(dir.join("edits.json"), Value::Array(edits.iter().map(|e| e.1.clone()).collect()).to_string()) { for (i, _) in &edits { res[*i]["reason"] = json!(format!("temp write: {e}")); } }
            else {
                let all = rvtio(nonet, &dir, "src.rvt", "out.rvt", "edits.json");
                result["nonet"] = json!(all.verdict);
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
            }
        }
        if !geo.is_empty() {
            // §RVT-ONE-APPLY guards for the geometry kinds, read from the SOURCE: decision 7 (no write into a workshared / cloud-flagged model),
            // then the GlobalId cross-check against the reader's own IFC of the source (the export /v1/convert answers)
            let md = rvt::metadata::read_metadata_from(std::io::Cursor::new(rvt)).ok();
            let shared = md.as_ref().map(|m| m.workshared == Some(true) || m.single_user_cloud_model == Some(true));
            let gate: Option<String> = match shared {
                None => Some("identity_unread: the file's identity could not be read, so a workshared / cloud model cannot be ruled out".into()),
                Some(true) => Some("cloud_or_workshared: this model is workshared or cloud-flagged; save a standalone local copy in Revit first (decision 7)".into()),
                Some(false) => None,
            };
            let gids = if gate.is_none() { crate::convert(rvt.to_vec()).ok().map(|(ifc, _)| crate::geom::tag_gids(&ifc)) } else { None };
            for (k, &i) in geo.iter().enumerate() {
                if let Some(g) = &gate { res[i]["reason"] = json!(g); continue; }
                let o = &ops[i];
                let (eid, gid) = (o["target"]["element_id"].as_u64(), o["target"]["global_id"].as_str().unwrap_or(""));
                let ok_gid = match (&gids, eid) { (Some(m), Some(e)) => m.get(&e).map(|v| v.iter().any(|x| x == gid)), _ => None };
                match ok_gid {
                    None if gids.is_none() => { res[i]["reason"] = json!("global_id_unchecked: the reader could not export the source to check the GlobalId"); continue; }
                    None | Some(false) => { res[i]["reason"] = json!(format!("global_id_mismatch: element {} does not carry GlobalId {gid} in the reader's IFC of this file", eid.map(|e| e.to_string()).unwrap_or("-".into()))); continue; }
                    Some(true) => {}
                }
                let out = format!("g{k}.rvt");
                let mut verdict = String::new();
                match geom_op(nonet, rvtmove, &dir, &cur, &out, k, o, &mut verdict) {
                    Ok(d) => { res[i]["status"] = json!("applied"); res[i]["detail"] = d; cur = out; if result["nonet"].is_null() { result["nonet"] = json!(if nonet.starts_with("direct:") { "SELF" } else { "PASS" }); } }
                    Err(e) => { res[i]["reason"] = json!(e); if !verdict.is_empty() { result["nonet"] = json!(verdict); } }
                }
                println!("§VAULT_GEOM i={i} kind={} element_id={} status={} {}", o["kind"].as_str().unwrap_or("-"), o["target"]["element_id"], res[i]["status"].as_str().unwrap_or(""),
                    if res[i]["status"] == "applied" { res[i]["detail"].to_string() } else { format!("reason={}", res[i]["reason"].as_str().unwrap_or("")) });
            }
        }
        if cur != "src.rvt" { if let Ok(b) = std::fs::read(dir.join(&cur)) { result["output_sha256"] = json!(hex(&b)); out_bytes = b; } }
    }
    let _ = std::fs::remove_dir_all(&dir);
    finish("200 OK", result, res, out_bytes)
}

#[cfg(test)]
mod tests {
    use super::*;
    // §RVT-ONE-APPLY: the channel trace is RvtIO's own line; a parser off by one field sent every record to the guessed channel (found 2026-12-18)
    #[test]
    fn trace_line() {
        let t = "=== Partitions/66 channel 102 owner 20391 class FamilyInstance (1234) body 1861 bytes\nnoise\n=== Partitions/7 channel 103 owner 5 class X (9) body 300 bytes";
        assert_eq!(traced(t), vec![(66, 102, 20391, 1861), (7, 103, 5, 300)]);
    }
}
