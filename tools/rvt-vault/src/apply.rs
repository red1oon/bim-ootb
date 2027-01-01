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
//        public RvtWriter.Rewrite (same contract). Order: the set_param batch, then the moves, ONE rewrite for all of them (§RVT-ONE-WRITE:
//        one opened file, one trace; an element already moving closes the group), then each retype / delete on the current file, one rewrite each.
//        A workshared / cloud-flagged file is refused for the geometry kinds before any write (decision 7). Output files are written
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
// tool = "rvtio" (RvtIO.Cli), "rvtmove" or "rvtclone" (for rvtclone the second argument is ITS path: --rvtclone, or RvtIO.RootProbe beside RvtIO.Cli). Returns (ok exit, verdict, stdout+stderr).
fn tool(nonet: &str, rvtmove: Option<&str>, which: &str, dir: &Path, args: &[&str], tag: &str) -> (bool, String, String) {
    let direct = nonet.strip_prefix("direct:");
    let exe: Option<String> = match which {
        "rvtmove" => rvtmove.map(|s| s.to_string()).or_else(|| direct.and_then(|e| Path::new(e).parent().map(|d| d.join(if cfg!(windows) { "rvtmove.exe" } else { "rvtmove" }).display().to_string()))),
        _ => direct.map(|s| s.to_string()),
    };
    let exe = if which == "rvtclone" { rvtmove.map(|s| s.to_string()).or_else(|| direct.and_then(|e| Path::new(e).parent().map(|d| d.join(if cfg!(windows) { "RvtIO.RootProbe.exe" } else { "RvtIO.RootProbe" }).display().to_string()))) } else { exe };
    let r = match (direct, which) {
        (None, "rvtclone") => {
            let Some(exe) = exe else { return (false, "NOT_RUN".into(), "no --rvtclone given".into()) };
            Command::new("bash").arg(nonet).args(args).env("RVTIO_BIN", exe).env("RVTIO_NONET_LOG", dir.join(format!("{tag}.trace"))).current_dir(dir).output()
        }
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
    o["target"]["element_id"].as_u64().ok_or("no_element_id")?;
    let kind = o["kind"].as_str().unwrap_or("");
    let doc = open_doc(&dir.join(cur), kind == "delete" || kind == "move")?;
    let plan = plan_op(&doc, o)?;
    drop(doc);
    write_plans(nonet, rvtmove, dir, cur, out, &k.to_string(), kind, &[plan], verdict).map(|mut d| d.remove(0))
}

// §RVT-W8-STRETCH (bim-ootb prompts/RVT_LANE_LOG.md; Witness: W-RVT-PIPE-STRETCH): the geometry is planned on the current file, what the part is joined
// to and covered by is read on the source. value {kind:'axis_factor', axis, factor} = the Modeller's own scale (the low end stays).
#[allow(clippy::too_many_arguments)]
fn stretch_op(nonet: &str, rvtmove: Option<&str>, dir: &Path, cur: &str, out: &str, k: usize, o: &Value, source: &mut Option<crate::geom::Doc>, verdict: &mut String) -> Result<Value, String> {
    let eid = o["target"]["element_id"].as_u64().ok_or("no_element_id")?;
    let v = &o["value"];
    if v["kind"].as_str() != Some("axis_factor") { return Err("value_kind (stretch needs axis_factor)".into()); }
    let axis = match v["axis"].as_str() { Some("x") => 0, Some("y") => 1, Some("z") => 2, _ => return Err("value.axis (x, y or z)".into()) };
    let factor = v["factor"].as_f64().ok_or("value.factor missing")?;
    let want = o["expect"]["length_m"].as_f64().map(|m| (m / 0.3048, o["expect"]["tolerance_m"].as_f64().unwrap_or(0.005) / 0.3048));
    if source.is_none() { *source = Some(open_doc(&dir.join("src.rvt"), true)?); }
    let doc = open_doc(&dir.join(cur), false)?;
    let plan = crate::geom::plan_stretch(&doc, source.as_ref().ok_or("reader: no source file")?, eid, axis, factor, want)?;
    drop(doc);
    write_plans(nonet, rvtmove, dir, cur, out, &k.to_string(), "stretch", &[plan], verdict).map(|mut d| d.remove(0))
}

fn open_doc(path: &Path, want_elemtable: bool) -> Result<crate::geom::Doc, String> {
    let t = Instant::now();
    let doc = crate::geom::open(path, want_elemtable).map_err(|e| format!("reader: {e}"))?;
    println!("§VAULT_GEOM_OPEN secs={:.1}", t.elapsed().as_secs_f64());
    Ok(doc)
}

// the plan of one geometry op against an opened file: which bytes of which records change. It writes nothing.
fn plan_op(doc: &crate::geom::Doc, o: &Value) -> Result<crate::geom::Plan, String> {
    let eid = o["target"]["element_id"].as_u64().ok_or("no_element_id")?;
    Ok(match o["kind"].as_str().unwrap_or("") {
        "move" => {
            let v = &o["value"];
            let m = |k: &str| v[k].as_f64().unwrap_or(0.0) + 0.0;
            // the Modeller's metres -> Revit's feet (ARCHITECTURE NOTE: the conversion is in the wiring, not in the writer); vector_ft = Revit's own unit, as given
            let f = match v["kind"].as_str() { Some("vector_m") => 0.3048, Some("vector_ft") => 1.0, _ => return Err("value_kind (move needs vector_m or vector_ft)".into()) };
            let d = [m("dx") / f + 0.0, m("dy") / f + 0.0, m("dz") / f + 0.0];
            if let (Some(c), Some(want)) = (crate::geom::centre_ft(doc, eid), o["expect"]["location_m"].as_array()) {
                let tol = o["expect"]["tolerance_m"].as_f64().unwrap_or(0.1);
                let got = [c[0] * 0.3048, c[1] * 0.3048, c[2] * 0.3048];
                let off = (0..3).map(|a| (got[a] - want.get(a).and_then(|x| x.as_f64()).unwrap_or(f64::NAN)).abs()).fold(0.0f64, |a, b| if b.is_nan() { f64::INFINITY } else { a.max(b) });
                if !(off <= tol) { return Err(format!("expect_mismatch:location (the file has the element {off:.3} m from where the change file expects it; tolerance {tol} m)")); }
            }
            crate::geom::plan_move_group(doc, eid, d)?   // §RVT-W6-WALL-WITH-OPENINGS: a wall takes its doors / windows with it
        }
        "retype" => {
            let newt = o["value"]["type_id"].as_i64().ok_or("value.type_id missing")?;
            crate::geom::plan_retype(doc, eid, newt, o["expect"]["type_id"].as_i64())?
        }
        "delete" => crate::geom::plan_delete(doc, eid)?,
        _ => return Err("unknown_kind".into()),
    })
}

// write the plans of one or MORE ops into ONE new file: one channel trace of all their owners, one rvtmove with all their records. The plans must not share a
// record (rvtmove refuses one edited twice). Ok(one detail a plan, in order) | Err(reason): then nothing of any of them is written.
fn write_plans(nonet: &str, rvtmove: Option<&str>, dir: &Path, cur: &str, out: &str, tag: &str, kind: &str, plans: &[crate::geom::Plan], verdict: &mut String) -> Result<Vec<Value>, String> {
    let edits_in: Vec<&crate::geom::Edit> = plans.iter().flat_map(|p| &p.edits).collect();
    let streams_in: Vec<&(String, Vec<u8>)> = plans.iter().flat_map(|p| &p.streams).collect();
    let guesses_in: &[u32] = plans.first().map(|p| p.guesses.as_slice()).unwrap_or(&[]);
    // channels: RvtIO's own trace names the 102 records of each owner (by size, and by partition + size for a retype, as the Python writers did)
    let mut by_size: HashMap<(u64, usize), u32> = HashMap::new();
    let mut by_ps: HashMap<(u32, usize), u32> = HashMap::new();
    if !edits_in.is_empty() {
        let owners: std::collections::BTreeSet<u64> = edits_in.iter().map(|e| e.owner).collect();
        let es = owners.iter().map(|o| o.to_string()).collect::<Vec<_>>().join(",");
        let max = (1000 * owners.len()).to_string();   // RvtIO counts this over ALL owners asked: a part with many records must not cut another's off
        let (ok, v, text) = tool(nonet, rvtmove, "rvtio", dir, &["coverage", cur, "--trace", &es, "--trace-max", &max, "--trace-bytes", "0"], &format!("trace{tag}"));
        if !good(&v) { *verdict = v.clone(); return Err(format!("nonet_{v}: the channel trace")); }
        if !ok { return Err("rvtio_trace_failed".into()); }
        for (p, c, ow, sz) in traced(&text) { if owners.contains(&ow) { by_size.insert((ow, sz), c); by_ps.insert((p, sz), c); } }   // by_ps serves a retype, which is one owner
    }
    let mut files = Vec::new();
    for (j, e) in edits_in.iter().enumerate() { let f = format!("op{tag}_r{j}.bin"); std::fs::write(dir.join(&f), &e.body).map_err(|e| format!("temp write: {e}"))?; files.push(f); }
    let mut sfiles = Vec::new();
    for (j, (_, b)) in streams_in.iter().copied().enumerate() { let f = format!("op{tag}_s{j}.bin"); std::fs::write(dir.join(&f), b).map_err(|e| format!("temp write: {e}"))?; sfiles.push(f); }
    let lookup = |e: &crate::geom::Edit| if kind == "retype" { by_ps.get(&(e.partition, e.size)).copied() } else { by_size.get(&(e.owner, e.size)).copied() };
    let guesses: Vec<Option<u32>> = if guesses_in.is_empty() { vec![None] } else { guesses_in.iter().map(|g| Some(*g)).collect() };
    let mut last = String::new();
    for g in guesses {
        let edits: Vec<Value> = edits_in.iter().zip(&files).map(|(e, f)| json!({"partition": e.partition, "channel": e.channel.or_else(|| lookup(e)).or(g).unwrap_or(102), "owner": e.owner, "block": 0, "bodyFile": dir.join(f).display().to_string()})).collect();
        let streams: Vec<Value> = streams_in.iter().copied().zip(&sfiles).map(|((p, _), f)| json!({"path": p, "payloadFile": dir.join(f).display().to_string()})).collect();
        let spec = format!("op{tag}.json");
        std::fs::write(dir.join(&spec), json!({"edits": edits, "streams": streams}).to_string()).map_err(|e| format!("temp write: {e}"))?;
        let _ = std::fs::remove_file(dir.join(out));
        let (ok, v, text) = tool(nonet, rvtmove, "rvtmove", dir, &[cur, out, &spec], &format!("write{tag}"));
        if !good(&v) { *verdict = v.clone(); return Err(format!("nonet_{v}: {}", text.lines().find(|l| l.contains("§RVTMOVE") || l.contains("§RVTIO_PIN")).unwrap_or("").trim())); }
        last = text.lines().find(|l| l.contains("§RVTMOVE")).unwrap_or(text.trim()).trim().to_string();
        println!("§VAULT_GEOM_TRY op={tag} kind={kind} parts={} channels={:?} guess={g:?} rc_ok={ok} {}", plans.len(), edits.iter().map(|e| e["channel"].as_u64().unwrap_or(0)).collect::<Vec<_>>(), last.chars().take(160).collect::<String>());
        if ok && dir.join(out).exists() {
            let mut all = edits.iter().map(|e| e["channel"].clone());
            return Ok(plans.iter().map(|p| { let mut d = p.detail.clone(); d["channels"] = Value::Array(all.by_ref().take(p.edits.len()).collect()); d }).collect());
        }
        if edits_in.iter().all(|e| e.channel.is_some() || lookup(e).is_some()) { break; }
    }
    Err(format!("writer_refused: {}", if last.is_empty() { "rvtmove gave no answer".to_string() } else { last }))
}

// §RVT-ONE-WRITE (bim-ootb prompts/RVT_LANE_LOG.md; Witness: W-RVT-ONE-WRITE): the moves planned against one opened file, written together.
// If the one write does not succeed, its parts are done one by one, so each gets the answer it would have had alone.
#[allow(clippy::too_many_arguments)]
fn write_group(nonet: &str, rvtmove: Option<&str>, dir: &Path, cur: &mut String, ops: &[Value], group: Vec<(usize, usize, crate::geom::Plan)>, res: &mut [Value], result: &mut Value) {
    let Some(&(k0, _, _)) = group.first() else { return };
    let (who, plans): (Vec<(usize, usize)>, Vec<crate::geom::Plan>) = group.into_iter().map(|(k, i, p)| ((k, i), p)).unzip();
    let (tag, t, mut verdict) = (format!("m{k0}"), Instant::now(), String::new());
    let out = format!("g{tag}.rvt");
    let all = write_plans(nonet, rvtmove, dir, cur, &out, &tag, "move", &plans, &mut verdict);
    println!("§VAULT_ONE_WRITE parts={} records={} ok={} secs={:.1}{}", plans.len(), plans.iter().map(|p| p.edits.len()).sum::<usize>(), all.is_ok(), t.elapsed().as_secs_f64(),
        all.as_ref().err().map(|e| format!(" reason={e}")).unwrap_or_default());
    match all {
        Ok(details) => {
            for (&(_, i), d) in who.iter().zip(details) { done(nonet, i, ops, Ok(d), "", res, result); }
            *cur = out;
        }
        Err(e) if who.len() == 1 => done(nonet, who[0].1, ops, Err(e), &verdict, res, result),
        Err(_) => for &(k, i) in &who {
            let (out, mut verdict) = (format!("g{k}.rvt"), String::new());
            let r = geom_op(nonet, rvtmove, dir, cur, &out, k, &ops[i], &mut verdict);
            if r.is_ok() { *cur = out; }
            done(nonet, i, ops, r, &verdict, res, result);
        },
    }
}

// one geometry op's answer into its result line and the log
fn done(nonet: &str, i: usize, ops: &[Value], r: Result<Value, String>, verdict: &str, res: &mut [Value], result: &mut Value) {
    match r {
        Ok(d) => { res[i]["status"] = json!("applied"); res[i]["detail"] = d; if result["nonet"].is_null() { result["nonet"] = json!(if nonet.starts_with("direct:") { "SELF" } else { "PASS" }); } }
        Err(e) => { res[i]["reason"] = json!(e); if !verdict.is_empty() { result["nonet"] = json!(verdict); } }
    }
    println!("§VAULT_GEOM i={i} kind={} element_id={} status={} {}", ops[i]["kind"].as_str().unwrap_or("-"), ops[i]["target"]["element_id"], res[i]["status"].as_str().unwrap_or(""),
        if res[i]["status"] == "applied" { res[i]["detail"].to_string() } else { format!("reason={}", res[i]["reason"].as_str().unwrap_or("")) });
}

// R17 (bim-ootb prompts/RVT_LANE_LOG.md §RVT-VAULT-0.5): the instrument itself refuses an edit kind on a Revit release it was never proven on, read
// from the file's own bytes. The record layouts differ by release, so such a write could be wrong with no warning. The page asks the same table; this
// is for a change file that did not come through it. None = proven; Some(reason) = refused.
const CAPABILITY: &str = include_str!("../../../modeller/rvt_write_capability.json");
pub static PROVE_RELEASE: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
// §RVT-W9-2025-2026: a geometry edit is open only where a proven row NAMES the element's class: each class keeps its records its own way, so a proof on a
// wall says nothing of a column, a door or a chair. A parameter and an inserted copy ask the release alone, but for a pipe or a duct (§RVT-W8-PIPE-DUCT).
const RUN_CLASSES: [&str; 2] = ["IfcPipeSegment", "IfcDuctSegment"];
pub fn asks_the_class(kind: &str) -> bool { ["move", "stretch", "retype", "delete"].contains(&kind) }
pub fn release_refusal(kind: &str, class: &str, release: Option<u32>) -> Option<String> {
    let op = match kind { "set_param" => "GEOM_PARAM", "move" => "GEOM_MOVE", "stretch" => "GEOM_SCALE", "retype" => "GEOM_RETYPE", "delete" => "GEOM_DELETE", "insert" => "GEOM_INSERT", _ => return None };
    let Some(release) = release else { return Some("release_unread: the file's Revit release could not be read, so this write cannot be known to fit it".into()) };
    let t: Value = match serde_json::from_str(CAPABILITY) { Ok(t) => t, Err(e) => return Some(format!("capability_table: {e}")) };
    let ladder: Vec<&str> = t["status_ladder"].as_array().map(|a| a.iter().filter_map(|x| x.as_str()).collect()).unwrap_or_default();
    let rank = |s: &str| ladder.iter().position(|x| *x == s);
    let Some(need) = rank(t["min_status_to_apply"].as_str().unwrap_or("")) else { return Some("capability_table: no min_status_to_apply".into()) };
    let mine = |c: &Value| { let of: Vec<&str> = c["element_class"].as_str().unwrap_or("").split('|').collect(); if asks_the_class(kind) || RUN_CLASSES.contains(&class) { of.iter().any(|x| x.eq_ignore_ascii_case(class)) } else { !of.iter().any(|x| RUN_CLASSES.contains(x)) } };
    let proven: std::collections::BTreeSet<&str> = t["cells"].as_array().into_iter().flatten().filter(|c| c["op_kind"] == op && c["status"].as_str().and_then(rank).is_some_and(|r| r >= need) && mine(c))
        .filter_map(|c| c["revit_release"].as_str()).flat_map(|r| r.split('|')).collect();
    if proven.contains(release.to_string().as_str()) { return None; }
    let what = if asks_the_class(kind) || RUN_CLASSES.contains(&class) { format!("{kind} of an {class}") } else { kind.to_string() };
    if proven.is_empty() { return Some(format!("release_not_proven: {what} was proven on no Revit release")); }
    Some(format!("release_not_proven: {what} was proven on Revit {} files, this file is Revit {release}", proven.into_iter().collect::<Vec<_>>().join(" / ")))
}
#[cfg(test)]
mod release_gate {
    use super::release_refusal;
    #[test]
    fn a_kind_is_written_only_on_a_release_it_was_proven_on() {
        for (kind, class, release) in [("set_param", "IfcColumn", 2024), ("set_param", "IfcColumn", 2025), ("move", "IfcColumn", 2024), ("move", "IfcWall", 2024), ("retype", "IfcDoor", 2024), ("delete", "IfcColumn", 2024), ("insert", "IfcColumn", 2025)] { assert_eq!(release_refusal(kind, class, Some(release)), None, "{kind} {class} {release}"); }
        // §RVT-W9-2025-2026: a class no row names is not written on the proof of another, in either spelling of the class
        for (kind, class) in [("move", "IfcDoor"), ("move", "IfcFurniture"), ("retype", "IfcWall"), ("retype", "IfcColumn"), ("delete", "IfcWall"), ("delete", "IfcDoor"), ("delete", "")] { assert!(release_refusal(kind, class, Some(2024)).unwrap().starts_with("release_not_proven"), "{kind} {class}"); }
        assert_eq!(release_refusal("move", "IFCWALLSTANDARDCASE", Some(2024)), None);
        for (kind, release) in [("move", 2023), ("move", 2026), ("delete", 2019), ("retype", 2027), ("set_param", 2021)] { assert!(release_refusal(kind, "IfcColumn", Some(release)).unwrap().starts_with("release_not_proven"), "{kind} {release}"); }
        assert!(release_refusal("move", "IfcColumn", None).unwrap().starts_with("release_unread"));
        // §RVT-W8-PIPE-DUCT: a pipe on the releases it was measured on, not on a wall's; a wall not on a pipe's; no other kind of edit of a pipe
        for c in ["IfcPipeSegment", "IfcDuctSegment"] {
            for r in [2025, 2026] { assert_eq!(release_refusal("move", c, Some(r)), None, "{c} {r}"); assert!(release_refusal("move", "IfcWall", Some(r)).is_some(), "a wall on a pipe's proof, {r}"); }
            // §RVT-W8-STRETCH: a length on the releases it was measured on, for these two classes only
            for r in [2025, 2026] { assert_eq!(release_refusal("stretch", c, Some(r)), None, "stretch {c} {r}"); assert!(release_refusal("stretch", "IfcWall", Some(r)).is_some(), "a wall's stretch, {r}"); }
            assert!(release_refusal("stretch", c, Some(2024)).unwrap().starts_with("release_not_proven"), "stretch {c} 2024");
            for (kind, r) in [("move", 2024), ("delete", 2025), ("retype", 2024)] { assert!(release_refusal(kind, c, Some(r)).unwrap().starts_with("release_not_proven"), "{kind} {c} {r}"); }
        }
    }
}

// apply(body, nonet, rvtmove) -> (http status, result json, edited bytes)
pub fn apply(body: &[u8], nonet: Option<&str>, rvtmove: Option<&str>, rvtclone: Option<&str>) -> (&'static str, Value, Vec<u8>) {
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
        "value": if o["kind"] == "set_param" { o["value"]["text"].clone() } else if o["kind"] == "retype" { o["value"]["type_id"].clone() } else if o["kind"] == "move" { json!([o["value"]["dx"], o["value"]["dy"], o["value"]["dz"]]) } else if o["kind"] == "insert" { json!([o["value"]["dx"], o["value"]["dy"], o["value"]["dz"]]) } else if o["kind"] == "stretch" { json!([o["value"]["axis"], o["value"]["factor"]]) } else { Value::Null },
        "status": "refused", "reason": "", "writer": match o["kind"].as_str() { Some("set_param") => "rvtio", Some("move") => "rvt-vault/tuple", Some("stretch") => "rvt-vault/stretch", Some("retype") => "rvt-vault/type", Some("delete") => "rvt-vault/elemtable", Some("insert") => "rvt-vault/clone", _ => "-" }})).collect();
    let mut result = json!({"format": "bimootb.rvtdelta.result", "version": 2, "engine": "rvt-vault", "source_sha256": src_sha, "output_sha256": null,
        "nonet": null, "not_applied_here": delta["not_applied_here"]});
    let finish = |code: &'static str, mut result: Value, res: Vec<Value>, bytes: Vec<u8>| {
        let applied = res.iter().filter(|r| r["status"] == "applied").count();
        let by = |k: &str| res.iter().filter(|r| r["kind"] == k && r["status"] == "applied").count();
        println!("§VAULT_APPLY ops={} applied={applied} refused={} set_param={} move={} stretch={} retype={} delete={} nonet={} out_bytes={} secs={:.1} code={code}", res.len(), res.len() - applied,
            by("set_param"), by("move"), by("stretch"), by("retype"), by("delete"), result["nonet"].as_str().unwrap_or("-"), bytes.len(), t0.elapsed().as_secs_f64());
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
    let mut ins: Vec<usize> = Vec::new();   // §RVT-CREATE-INSERT
    let release = rvt::metadata::read_metadata_from(std::io::Cursor::new(rvt)).ok().map(|m| m.revit_version);
    println!("§VAULT_RELEASE revit={}", release.map(|r| r.to_string()).unwrap_or("-".into()));
    for (i, o) in ops.iter().enumerate() {
        let (kind, class) = (o["kind"].as_str().unwrap_or(""), o["target"]["class"].as_str().unwrap_or(""));
        // no class stated: the file's own is asked below (gid_ok), where every geometry edit passes
        if let Some(why) = release_refusal(kind, class, release).filter(|_| !(class.is_empty() && asks_the_class(kind) && release.is_some())) {
            if !PROVE_RELEASE.load(std::sync::atomic::Ordering::Relaxed) { res[i]["reason"] = json!(why); continue; }
            println!("§VAULT_PROVE_RELEASE i={i} {why}");
        }
        let (eid, pid, txt) = (o["target"]["element_id"].as_i64(), o["param"]["id"].as_i64(), o["value"]["text"].as_str());
        match o["kind"].as_str() {
            Some("set_param") if eid.is_some() && pid.is_some() && txt.is_some() => edits.push((i, json!({"elementId": eid, "parameterId": pid, "value": txt}))),
            Some("move") | Some("stretch") | Some("retype") | Some("delete") => geo.push(i),
            Some("insert") => ins.push(i),
            _ => { res[i]["reason"] = json!("unsupported_kind"); }
        }
    }
    geo.sort_by_key(|&i| match ops[i]["kind"].as_str() { Some("move") => 0, Some("stretch") => 1, Some("retype") => 2, _ => 3 });
    if edits.is_empty() && geo.is_empty() && ins.is_empty() { return finish("200 OK", result, res, Vec::new()); }
    let dir = match private_dir() { Ok(d) => d, Err(e) => { for r in res.iter_mut() { r["reason"] = json!(format!("temp folder: {e}")); } return finish("500 Internal Server Error", result, res, Vec::new()); } };
    let mut out_bytes = Vec::new();
    let mut cur = String::from("src.rvt");
    if let Err(e) = std::fs::write(dir.join("src.rvt"), rvt) { for r in res.iter_mut() { r["reason"] = json!(format!("temp write: {e}")); } }
    else {
        if !edits.is_empty() {
            if let Err(e) = std::fs::write(dir.join("edits.json"), Value::Array(edits.iter().map(|e| e.1.clone()).collect()).to_string()) { for (i, _) in &edits { res[*i]["reason"] = json!(format!("temp write: {e}")); } }
            else {
                let all = rvtio(nonet, &dir, &cur, "out.rvt", "edits.json");
                result["nonet"] = json!(all.verdict);
                if all.ok { for (i, _) in &edits { res[*i]["status"] = json!("applied"); } cur = "out.rvt".into(); }
                else if !good(&all.verdict) || all.reason.contains("cloud-model") {
                    // the contract failed, or the whole file is refused: no per-op retry
                    for (i, _) in &edits { res[*i]["reason"] = json!(if !good(&all.verdict) { format!("nonet_{}: {}", all.verdict, all.reason) } else { all.reason.clone() }); }
                } else {
                    // RvtIO writes a batch all or nothing (owner 2026-12-19: "IF it already one all or nothing, then use that. POC needs not production ready"):
                    // a refused batch = every parameter op refused with RvtIO's own reason; no op-by-op retry (one full RvtIO pass per op)
                    for (i, _) in &edits { res[*i]["reason"] = json!(format!("batch_refused (RvtIO writes all or nothing): {}", all.reason)); }
                }
            }
        }
        // §RVT-ONE-APPLY guards for the geometry kinds and for insert, read from the SOURCE: decision 7 (no write into a workshared / cloud-flagged
        // model), then the GlobalId cross-check against the reader's own IFC of the source (the export /v1/convert answers)
        let (gate, gids) = if geo.is_empty() && ins.is_empty() { (None, None) } else {
            let md = rvt::metadata::read_metadata_from(std::io::Cursor::new(rvt)).ok();
            let shared = md.as_ref().map(|m| m.workshared == Some(true) || m.single_user_cloud_model == Some(true));
            let gate: Option<String> = match shared {
                None => Some("identity_unread: the file's identity could not be read, so a workshared / cloud model cannot be ruled out".into()),
                Some(true) => Some("cloud_or_workshared: this model is workshared or cloud-flagged; save a standalone local copy in Revit first (decision 7)".into()),
                Some(false) => None,
            };
            let gids = if gate.is_none() { crate::convert(rvt.to_vec()).ok().map(|(ifc, _)| crate::geom::tag_gids(&ifc)) } else { None };
            (gate, gids)
        };
        let gid_ok = |o: &Value| -> Result<(), String> {
            if let Some(g) = &gate { return Err(g.clone()); }
            let (eid, gid) = (o["target"]["element_id"].as_u64(), o["target"]["global_id"].as_str().unwrap_or(""));
            match (&gids, eid) {
                (None, _) => Err("global_id_unchecked: the reader could not export the source to check the GlobalId".into()),
                (Some(m), Some(e)) if m.get(&e).is_some_and(|v| v.iter().any(|x| x.0 == gid)) => {
                    // §RVT-W9-2025-2026: the class the FILE gives the element, whatever the change file claims
                    let kind = o["kind"].as_str().unwrap_or("");
                    let class = m[&e].iter().find(|x| x.0 == gid).map(|x| x.1.as_str()).unwrap_or("");
                    match release_refusal(kind, class, release).filter(|_| asks_the_class(kind) && !PROVE_RELEASE.load(std::sync::atomic::Ordering::Relaxed)) { Some(why) => Err(why), None => Ok(()) }
                }
                _ => Err(format!("global_id_mismatch: element {} does not carry GlobalId {gid} in the reader's IFC of this file", eid.map(|e| e.to_string()).unwrap_or("-".into()))),
            }
        };
        // §RVT-CREATE-INSERT (bim-ootb prompts/RVT_LANE.md): inserts FIRST (they name the source's own ids). One reader pass; per template ONE rvtclone
        // call that writes all its clones already at their places (the move plan is made on the template: a clone is its byte copy). Plan only
        // (dz = 0): the clone keeps its template's mounting height, level and rotation; a target on another storey is refused.
        if !ins.is_empty() {
            let ti = Instant::now();
            // candidates per op: the page's proposals in its order ({element_id, global_id, class, dx, dy, dz} = the vector from THAT candidate's
            // centre to the asked point, metres); without `candidates` the op's own target + value is the only one. ONE rvtclone --check pass over
            // the source says which candidates may be a template (R1 + R2 preconditions); an op takes its first usable candidate.
            let cands = |o: &Value| -> Vec<Value> { match o["candidates"].as_array() { Some(a) if !a.is_empty() => a.clone(),
                _ => vec![json!({"element_id": o["target"]["element_id"], "global_id": o["target"]["global_id"], "dx": o["value"]["dx"], "dy": o["value"]["dy"], "dz": o["value"]["dz"]})] } };
            let mut all: Vec<u64> = Vec::new();
            for &i in &ins { for c in cands(&ops[i]) { if let Some(e) = c["element_id"].as_u64() { if !all.contains(&e) { all.push(e); } } } }
            let mut usable: HashMap<u64, String> = HashMap::new();   // id -> "" (usable) | the reason
            let mut check_fail: Option<String> = gate.clone().or_else(|| if gids.is_none() { Some("global_id_unchecked: the reader could not export the source to check the GlobalId".into()) } else { None });
            if check_fail.is_none() && !all.is_empty() {
                let list = all.iter().map(|e| e.to_string()).collect::<Vec<_>>().join(",");
                let (ok, v, text) = tool(nonet, rvtclone, "rvtclone", &dir, &["--check", &list, &dir.join(&cur).display().to_string()], "check");
                if v == "NOT_RUN" { check_fail = Some("no_rvtclone: the element-adding writer (rvtclone) is not beside the instrument and no --rvtclone was given".into()); }
                else if !good(&v) { result["nonet"] = json!(v.clone()); check_fail = Some(format!("nonet_{v}: the template check")); }
                else if !ok { check_fail = Some(text.lines().find(|l| l.contains("§RVTCLONE check refused")).unwrap_or("rvtclone --check gave no answer").trim().to_string()); }
                else { for l in text.lines().filter(|l| l.starts_with("§RVTCLONE check id=")) {
                    let f = |k: &str| l.split(k).nth(1).map(|x| x.trim()).unwrap_or("");
                    if let Ok(id) = f("id=").split_whitespace().next().unwrap_or("").parse::<u64>() { usable.insert(id, if f("usable=").starts_with('1') { String::new() } else { f("reason=").to_string() }); }
                } }
                println!("§VAULT_INSERT_CHECK candidates={} usable={} {}", all.len(), usable.values().filter(|r| r.is_empty()).count(), check_fail.clone().unwrap_or_default());
            }
            let mut groups: Vec<(u64, Vec<usize>)> = Vec::new();
            let mut vec_of: HashMap<usize, [f64; 3]> = HashMap::new();   // op -> its vector (metres) from the chosen template
            for &i in &ins {
                if let Some(e) = &check_fail { res[i]["reason"] = json!(e); continue; }
                let cs = cands(&ops[i]);
                let mut why = String::from("no_template_id"); let mut tried = 0usize; let mut pick = None;
                for c in &cs {
                    let Some(e) = c["element_id"].as_u64() else { continue }; tried += 1;
                    let gid = c["global_id"].as_str().unwrap_or("");
                    let g_ok = gids.as_ref().and_then(|m| m.get(&e)).map(|v| v.iter().any(|x| x.0 == gid)) == Some(true);
                    if !g_ok { why = format!("global_id_mismatch: element {e} does not carry GlobalId {gid} in the reader's IFC of this file"); continue; }
                    match usable.get(&e) { Some(r) if r.is_empty() => {}, Some(r) => { why = r.clone(); continue; }, None => { why = "template_unchecked".into(); continue; } }
                    let (Some(dx), Some(dy), Some(dz)) = (c["dx"].as_f64(), c["dy"].as_f64(), c["dz"].as_f64()) else { why = "value (dx, dy, dz)".into(); continue };
                    if dz.abs() > 1.5 { why = format!("insert_other_storey: the asked point is {dz:.2} m above / below the template (the clone keeps its template's level)"); continue; }
                    pick = Some((e, [dx, dy, dz])); break;
                }
                match pick {
                    Some((t, d)) => { vec_of.insert(i, d); res[i]["candidates_tried"] = json!(tried); match groups.iter_mut().find(|g| g.0 == t) { Some(g) => g.1.push(i), None => groups.push((t, vec![i])) } }
                    None => { res[i]["reason"] = json!(if cs.len() > 1 { format!("{why} (the last of {} candidates)", cs.len()) } else { why }); }
                }
            }
            let mut written = 0usize;
            if !groups.is_empty() {
                match crate::geom::open(&dir.join(&cur), false) {
                    Err(e) => { for (_, v) in &groups { for &i in v { res[i]["reason"] = json!(format!("reader: {e}")); } } }
                    Ok(doc) => {
                        for (gk, (tpl, idx)) in groups.iter().enumerate() {
                            let mut clones: Vec<Value> = Vec::new();
                            let mut kept: Vec<(usize, [f64; 3])> = Vec::new();
                            for &i in idx {
                                let Some(v) = vec_of.get(&i) else { continue };
                                let d = [v[0] / 0.3048, v[1] / 0.3048, 0.0];   // plan only: the clone keeps its template's height
                                match crate::geom::plan_move(&doc, *tpl, d) {
                                    Err(e) => { res[i]["reason"] = json!(format!("plan: {e}")); }
                                    Ok(plan) => {
                                        let mut files = Vec::new(); let mut bad = None;
                                        for (j, e) in plan.edits.iter().enumerate() {
                                            let f = dir.join(format!("ins{gk}_{}_{j}.bin", clones.len()));
                                            if let Err(e) = std::fs::write(&f, &e.body) { bad = Some(format!("temp write: {e}")); break; }
                                            files.push(json!(f.display().to_string()));
                                        }
                                        if let Some(b) = bad { res[i]["reason"] = json!(b); continue; }
                                        clones.push(json!({"bodies": files})); kept.push((i, d));
                                    }
                                }
                            }
                            if clones.is_empty() { continue; }
                            let spec = dir.join(format!("ins{gk}.json"));
                            if let Err(e) = std::fs::write(&spec, json!({"clones": clones}).to_string()) { for (i, _) in &kept { res[*i]["reason"] = json!(format!("temp write: {e}")); } continue; }
                            let out = format!("i{gk}.rvt");
                            let (src_p, out_p, spec_p) = (dir.join(&cur).display().to_string(), dir.join(&out).display().to_string(), spec.display().to_string());
                            let (ok, v, text) = tool(nonet, rvtclone, "rvtclone", &dir, &[&src_p, &out_p, &tpl.to_string(), "--spec", &spec_p], &format!("clone{gk}"));
                            let line = |tag: &str| text.lines().find(|l| l.contains(tag)).unwrap_or("").trim().to_string();
                            if result["nonet"].is_null() || !good(&v) { result["nonet"] = json!(v); }
                            let first = text.lines().find(|l| l.contains("§RVTCLONE clone k=0 ")).and_then(|l| l.split("new_id=").nth(1)).and_then(|x| x.split_whitespace().next()).and_then(|x| x.parse::<u64>().ok());
                            println!("§VAULT_INSERT_TRY template={tpl} clones={} rc_ok={ok} nonet={v} {} | {}", kept.len(), line("§RVTCLONE r1"), line("§RVTCLONE r2 latest_rewalk"));
                            if ok && dir.join(&out).exists() && first.is_some() {
                                for (k, (i, d)) in kept.iter().enumerate() {
                                    res[*i]["status"] = json!("applied");
                                    res[*i]["detail"] = json!({"new_element_id": first.unwrap() + k as u64, "template": tpl, "d_ft": d, "plan_only": true});
                                }
                                written += kept.len(); cur = out;
                            } else {
                                let why = line("§RVTCLONE refused"); let why = if !good(&v) { format!("nonet_{v}") } else if why.is_empty() { "rvtclone gave no answer".to_string() } else { why.replace("§RVTCLONE refused ", "") };
                                for (i, _) in &kept { res[*i]["reason"] = json!(why.clone()); }
                            }
                        }
                    }
                }
            }
            println!("§VAULT_INSERT ops={} templates={} applied={written} refused={} secs={:.1}", ins.len(), groups.len(), ins.len() - written, ti.elapsed().as_secs_f64());
        }
        if !geo.is_empty() {
            // the moves stand first (the sort above). One opened file takes every move that shares no record with the group; an element already in it
            // (asked twice, or held by a wall that is moving) closes the group first, so that move reads what was written, as one by one does.
            let mut doc: Option<crate::geom::Doc> = None;
            let (mut group, mut held) = (Vec::new(), std::collections::BTreeSet::<u64>::new());
            let moves = geo.iter().take_while(|&&i| ops[i]["kind"] == "move").count();
            for (k, &i) in geo.iter().take(moves).enumerate() {
                let o = &ops[i];
                if let Err(e) = gid_ok(o) { done(nonet, i, &ops, Err(e), "", &mut res, &mut result); continue; }
                let eid = o["target"]["element_id"].as_u64();
                if let (Some(d), Some(eid)) = (&doc, eid) {
                    if std::iter::once(eid).chain(crate::geom::hosted_by(d, eid)).any(|e| held.contains(&e)) {
                        doc = None; held.clear();
                        write_group(nonet, rvtmove, &dir, &mut cur, &ops, std::mem::take(&mut group), &mut res, &mut result);
                    }
                }
                if doc.is_none() {
                    match open_doc(&dir.join(&cur), true) { Ok(d) => doc = Some(d), Err(e) => { done(nonet, i, &ops, Err(e), "", &mut res, &mut result); continue; } }
                }
                match doc.as_ref().ok_or_else(|| "reader: no file".to_string()).and_then(|d| plan_op(d, o)) {
                    Ok(p) => { held.extend(p.edits.iter().map(|e| e.owner)); group.push((k, i, p)); }
                    Err(e) => done(nonet, i, &ops, Err(e), "", &mut res, &mut result),
                }
            }
            drop(doc);
            write_group(nonet, rvtmove, &dir, &mut cur, &ops, group, &mut res, &mut result);
            let mut source: Option<crate::geom::Doc> = None;   // §RVT-W8-STRETCH: the file as opened, read once if a stretch is asked
            for (k, &i) in geo.iter().enumerate().skip(moves) {
                let o = &ops[i];
                if let Err(e) = gid_ok(o) { done(nonet, i, &ops, Err(e), "", &mut res, &mut result); continue; }
                let out = format!("g{k}.rvt");
                let mut verdict = String::new();
                let r = if o["kind"] == "stretch" { stretch_op(nonet, rvtmove, &dir, &cur, &out, k, o, &mut source, &mut verdict) } else { geom_op(nonet, rvtmove, &dir, &cur, &out, k, o, &mut verdict) };
                if r.is_ok() { cur = out; }
                done(nonet, i, &ops, r, &verdict, &mut res, &mut result);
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
