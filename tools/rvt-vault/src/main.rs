// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MODELLER_MASTER.md §RVT-VAULT-HELPER (Witness: W-RVT-VAULT). Read the § log after every run.
// ISSUE: a browser tab cannot read a big .rvt (wasm32 stops at 4 GB: a 1.1 GB file failed, §RVT-WASM-MEM); the same reader on the machine
//        reads it (104 s, 7.4 GB). The owner allowed ONE install for this case only ("the panel to open the vault").
// WHAT:  a local instrument the user runs on their own machine. It listens on 127.0.0.1:47800 ONLY and answers exactly two requests:
//          GET  /v1/hello    -> {"name","version","reader","patches"}   (patches = the hash of the reader patches it was built from: LargeRVT §4b-K)
//          POST /v1/convert  -> body = the .rvt bytes the user picked in the page; answer = IFC4 text (the reader's `rvt-ifc` build, scaffold mode)
//          POST /v1/convert-twin -> bim-compiler prompts/RVT_LANE.md §RVT-BIG-TWIN (src/twin.rs): the same IFC + the file's identity, its
//                               SHA-256 and the saved Mark / Comments of its ElementIds, so the page's SQLite twin is whole at any size
//          POST /v1/identity -> LargeRVT §4b: the bytes' SHA-256 + the file identity (no conversion)
//          GET  /v1/progress -> §RVT-PROGRESS (src/progress.rs): the running job's phase, the reader's stage, bytes received, seconds
//          POST /v1/apply    -> §RVT-ROUNDTRIP-TOUR T-G5 (src/apply.rs): change file + the .rvt bytes -> RvtIO writes the set_param ops into a copy
//                               (RvtIO bundled in rvtio/ beside it, or --rvtio <exe>, or the traced --rvtio-nonet <wrapper>) -> result + bytes;
//                               §RVT-ONE-APPLY (bim-ootb prompts/RVT_LANE.md): move / retype / delete planned in src/geom.rs, written by rvtmove
//                               (rvtio/rvtmove beside RvtIO.Cli, or --rvtmove <exe>) through RvtIO's public RvtWriter.Rewrite
//        CLI (witnesses only, the SAME apply()): rvt-vault --apply-file DELTA.json SRC.rvt OUT.rvt RESULT.json [--rvtio-nonet W | --rvtio X] [--rvtmove Y] [--rvtclone Z]
//        It never reads a path from a request and keeps nothing after answering; /v1/apply alone writes, into a private temp folder it
//        removes before answering. A request whose Origin is not the Viewer's own (GitHub Pages, localhost, or one given with --allow-origin)
//        is refused before its body is read.
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::{Arc, Mutex};
use std::time::Instant;

mod apply;
mod geom;
mod twin;
mod progress;

use rvt::RevitFile;
use rvt::ifc::step_writer::{StepOptions, write_step_to};
use rvt::ifc::{ExportOptions, ExportQualityMode, run_export_with_limits};
use rvt::reader::OpenLimits;

const PORT: u16 = 47800;
const MAX_BODY: u64 = 4 << 30;
const READER: &str = "rvt-rs 0.31.0 @ 1778255";

fn allowed(origin: &str, extra: &[String]) -> bool {
    origin == "https://red1oon.github.io"
        || origin == "http://localhost"
        || origin.starts_with("http://localhost:")
        || origin == "http://127.0.0.1"
        || origin.starts_with("http://127.0.0.1:")
        || extra.iter().any(|e| e == origin)
}

fn respond(s: &mut TcpStream, code: &str, origin: Option<&str>, ctype: &str, extra: &str, body: &[u8]) {
    let mut h = format!("HTTP/1.1 {code}\r\nContent-Type: {ctype}\r\nContent-Length: {}\r\nConnection: close\r\nCache-Control: no-store\r\n", body.len());
    if let Some(o) = origin {
        h.push_str(&format!(
            "Access-Control-Allow-Origin: {o}\r\nVary: Origin\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\n\
             Access-Control-Allow-Headers: Content-Type\r\nAccess-Control-Allow-Private-Network: true\r\n\
             Access-Control-Expose-Headers: X-Rvt-Diagnostics\r\n"
        ));
    }
    h.push_str(extra);
    h.push_str("\r\n");
    let _ = s.write_all(h.as_bytes());
    let _ = s.write_all(body);
}

fn convert(bytes: Vec<u8>) -> Result<(String, String), String> {
    let mut rf = RevitFile::open_bytes_with_limits(bytes, OpenLimits::default()).map_err(|e| e.to_string())?;
    let options = ExportOptions::default().with_mode(ExportQualityMode::Scaffold);
    let run = run_export_with_limits(&mut rf, &options, rvt::walker::WalkerLimits::default()).map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    write_step_to(&run.model, &StepOptions::default(), &mut out).map_err(|e| e.to_string())?;
    let diag = format!(
        "warnings={} partial={}",
        run.diagnostics.warnings.len(),
        run.diagnostics.is_partial()
    );
    String::from_utf8(out).map(|t| (t, diag)).map_err(|e| e.to_string())
}

fn handle(mut s: TcpStream, extra: &[String], busy: &Mutex<()>, nonet: Option<&str>, rvtmove: Option<&str>, rvtclone: Option<&str>) {
    let mut r = BufReader::new(match s.try_clone() { Ok(c) => c, Err(_) => return });
    let mut line = String::new();
    if r.read_line(&mut line).is_err() { return; }
    let mut parts = line.split_whitespace();
    let (method, path) = (parts.next().unwrap_or("").to_string(), parts.next().unwrap_or("").to_string());
    let (mut origin, mut len) = (None::<String>, 0u64);
    loop {
        let mut h = String::new();
        if r.read_line(&mut h).is_err() || h == "\r\n" || h.is_empty() { break; }
        let lower = h.to_ascii_lowercase();
        if let Some(v) = lower.strip_prefix("origin:") { origin = Some(h[h.len() - v.len()..].trim().to_string()); }
        if let Some(v) = lower.strip_prefix("content-length:") { len = v.trim().parse().unwrap_or(0); }
    }
    let ok_origin = origin.as_deref().filter(|o| allowed(o, extra));
    if ok_origin.is_none() {
        println!("§VAULT_REFUSE origin={} method={method} path={path}", origin.as_deref().unwrap_or("-"));
        return respond(&mut s, "403 Forbidden", None, "text/plain", "", b"origin not allowed");
    }
    match (method.as_str(), path.as_str()) {
        ("OPTIONS", _) => respond(&mut s, "204 No Content", ok_origin, "text/plain", "", b""),
        ("GET", "/v1/hello") => {
            let b = format!("{{\"name\":\"rvt-vault\",\"version\":\"{}\",\"reader\":\"{READER}\",\"patches\":\"{}\",\"apply_kinds\":[\"set_param\",\"move\",\"retype\",\"delete\"]}}", env!("CARGO_PKG_VERSION"), env!("RVT_PATCHSET"));   // patches: LargeRVT §4b-K (build.rs)
            respond(&mut s, "200 OK", ok_origin, "application/json", "", b.as_bytes())
        }
        ("POST", "/v1/convert") => {
            if len == 0 || len > MAX_BODY {
                return respond(&mut s, "413 Payload Too Large", ok_origin, "text/plain", "", b"body missing or over 4 GiB");
            }
            let _one = busy.lock().unwrap_or_else(|p| p.into_inner());   // one conversion at a time: memory
            let t0 = Instant::now();
            let mut bytes = vec![0u8; len as usize];
            if r.read_exact(&mut bytes).is_err() { return; }
            match convert(bytes) {
                Ok((ifc, diag)) => {
                    let ents = ifc.lines().filter(|l| l.starts_with('#')).count();
                    println!("§VAULT_CONVERT bytes={len} secs={:.1} ifc_bytes={} entities={ents} {diag}", t0.elapsed().as_secs_f64(), ifc.len());
                    respond(&mut s, "200 OK", ok_origin, "application/x-step", &format!("X-Rvt-Diagnostics: {diag}\r\n"), ifc.as_bytes())
                }
                Err(e) => {
                    println!("§VAULT_FAIL bytes={len} secs={:.1} error={e:?}", t0.elapsed().as_secs_f64());
                    respond(&mut s, "422 Unprocessable Entity", ok_origin, "text/plain", "", e.as_bytes())
                }
            }
        }
        ("POST", "/v1/convert-twin") => {
            if len == 0 || len > MAX_BODY {
                return respond(&mut s, "413 Payload Too Large", ok_origin, "text/plain", "", b"body missing or over 4 GiB");
            }
            let _one = busy.lock().unwrap_or_else(|p| p.into_inner());
            let t0 = Instant::now();
            progress::begin("twin", len);
            let Some(bytes) = progress::read_body(&mut r, len) else { progress::end(); return; };
            let res = twin::convert_twin(bytes);
            progress::phase("sending");
            match res {
                Ok((j, ifc)) => {
                    let m = &j["meta"];
                    println!("§VAULT_TWIN bytes={len} secs={:.1} ifc_bytes={} asked={} mark={} comments={} release_read={} sha256={} workshared={} cloud={} {}",
                        t0.elapsed().as_secs_f64(), ifc.len(), j["asked"], j["counts"]["mark"], j["counts"]["comments"], j["release_read"],
                        j["source_sha256"].as_str().unwrap_or("").get(..12).unwrap_or(""), m["workshared"], m["single_user_cloud_model"], j["diag"].as_str().unwrap_or(""));
                    let js = j.to_string();
                    let mut out = Vec::with_capacity(4 + js.len() + ifc.len());
                    out.extend_from_slice(&(js.len() as u32).to_be_bytes()); out.extend_from_slice(js.as_bytes()); out.extend_from_slice(ifc.as_bytes());
                    respond(&mut s, "200 OK", ok_origin, "application/octet-stream", "", &out); progress::end();
                }
                Err(e) => {
                    progress::end();
                    println!("§VAULT_FAIL route=twin bytes={len} secs={:.1} error={e:?}", t0.elapsed().as_secs_f64());
                    respond(&mut s, "422 Unprocessable Entity", ok_origin, "text/plain", "", e.as_bytes())
                }
            }
        }
        ("POST", "/v1/identity") => {   // LargeRVT §4b (R2): the file's SHA-256 + identity, so the page can find its converted copy without converting
            if len == 0 || len > MAX_BODY { return respond(&mut s, "413 Payload Too Large", ok_origin, "text/plain", "", b"body missing or over 4 GiB"); }
            let _one = busy.lock().unwrap_or_else(|p| p.into_inner());
            let t0 = Instant::now();
            progress::begin("identity", len);
            let Some(bytes) = progress::read_body(&mut r, len) else { progress::end(); return; };
            progress::phase("hashing");
            let sha = apply::hex(&bytes);
            let md = rvt::metadata::read_metadata_from(std::io::Cursor::new(&bytes[..])).ok();
            let j = serde_json::json!({ "source_sha256": sha, "meta": md.map(|m| serde_json::json!({ "revit": m.revit_version, "document_guid": m.document_guid, "document_increments": m.document_increments, "workshared": m.workshared, "single_user_cloud_model": m.single_user_cloud_model })) });
            println!("§VAULT_IDENTITY bytes={len} secs={:.1} sha256={}", t0.elapsed().as_secs_f64(), &sha[..12]);
            progress::end();
            respond(&mut s, "200 OK", ok_origin, "application/json", "", j.to_string().as_bytes())
        }
        ("POST", "/v1/apply") => {
            if len < 4 || len > MAX_BODY {
                return respond(&mut s, "413 Payload Too Large", ok_origin, "text/plain", "", b"body missing or over 4 GiB");
            }
            let _one = busy.lock().unwrap_or_else(|p| p.into_inner());
            progress::begin("apply", len);
            let Some(body) = progress::read_body(&mut r, len) else { progress::end(); return; };
            progress::phase("rvtio-writing");
            let (code, result, bytes) = apply::apply(&body, nonet, rvtmove, rvtclone);
            progress::phase("sending");
            let j = result.to_string();
            let mut out = Vec::with_capacity(4 + j.len() + bytes.len());
            out.extend_from_slice(&(j.len() as u32).to_be_bytes()); out.extend_from_slice(j.as_bytes()); out.extend_from_slice(&bytes);
            respond(&mut s, code, ok_origin, "application/octet-stream", "", &out); progress::end();
        }
        ("GET", "/v1/progress") => {   // §RVT-PROGRESS: what the one running job is doing; never takes the job lock, reads no body
            respond(&mut s, "200 OK", ok_origin, "application/json", "", progress::json().as_bytes())
        }
        _ => respond(&mut s, "404 Not Found", ok_origin, "text/plain", "", b"not found"),
    }
}

fn main() {
    let mut extra = Vec::new();
    let mut nonet: Option<String> = None;
    let mut port = PORT;
    let mut rvtmove: Option<String> = None;
    let mut rvtclone: Option<String> = None;   // §RVT-CREATE-INSERT: the element-adding writer (tools/rvt-vault/rvtclone)
    let mut apply_file: Option<Vec<String>> = None;
    let mut prove = false;
    let mut args = std::env::args().skip(1);
    while let Some(a) = args.next() {
        if a == "--allow-origin" { if let Some(o) = args.next() { extra.push(o); } }
        else if a == "--rvtio-nonet" { nonet = args.next(); }
        else if a == "--rvtio" { nonet = args.next().map(|p| format!("direct:{p}")); }
        else if a == "--port" { if let Some(p) = args.next().and_then(|p| p.parse().ok()) { port = p; } }   // witnesses only: the page always calls 47800
        else if a == "--rvtmove" { rvtmove = args.next(); }
        else if a == "--rvtclone" { rvtclone = args.next(); }
        else if a == "--prove-release" { prove = true; }   // with --apply-file only: a witness proving a kind on a Revit release that has no proof yet
        else if a == "--apply-file" { apply_file = Some((0..4).filter_map(|_| args.next()).collect()); }
        else if a == "--version" { println!("rvt-vault {} ({READER})", env!("CARGO_PKG_VERSION")); return; }
    }
    // §RVT-ROUNDTRIP-TOUR T-G1: the release carries RvtIO self-contained in rvtio/ beside this program; found there, it is used directly
    if nonet.is_none() {
        let exe = if cfg!(windows) { "RvtIO.Cli.exe" } else { "RvtIO.Cli" };
        if let Some(p) = std::env::current_exe().ok().and_then(|e| e.parent().map(|d| d.join("rvtio").join(exe))).filter(|p| p.is_file()) {
            nonet = Some(format!("direct:{}", p.display()));
        }
    }
    if let Some(f) = apply_file {   // §RVT-ONE-APPLY: the witnesses' door to the SAME apply() (no HTTP, no port)
        if f.len() != 4 { println!("usage: rvt-vault --apply-file DELTA.json SRC.rvt OUT.rvt RESULT.json"); std::process::exit(2); }
        let (d, r) = (std::fs::read(&f[0]), std::fs::read(&f[1]));
        let (Ok(d), Ok(r)) = (d, r) else { println!("§VAULT_APPLY_FILE error=unreadable_input"); std::process::exit(2) };
        let mut body = (d.len() as u32).to_be_bytes().to_vec(); body.extend_from_slice(&d); body.extend_from_slice(&r);
        apply::PROVE_RELEASE.store(prove, std::sync::atomic::Ordering::Relaxed);   // set here alone: the page's door never reaches it
        let (code, result, bytes) = apply::apply(&body, nonet.as_deref(), rvtmove.as_deref(), rvtclone.as_deref());
        if !bytes.is_empty() { if std::fs::write(&f[2], &bytes).is_err() { println!("§VAULT_APPLY_FILE error=output_write"); std::process::exit(2); } }
        let _ = std::fs::write(&f[3], serde_json::to_string_pretty(&result).unwrap_or_default());
        println!("§VAULT_APPLY_FILE code={code} out_bytes={} output_sha256={}", bytes.len(), result["output_sha256"].as_str().unwrap_or("-"));
        std::process::exit(if code.starts_with("200") { 0 } else { 1 });
    }
    let l = match TcpListener::bind(("127.0.0.1", port)) {
        Ok(l) => l,
        Err(e) => { println!("§VAULT_PORT_BUSY port={port} error={e}"); std::process::exit(2); }
    };
    let mode = match nonet.as_deref() { Some(n) if n.starts_with("direct:") => "rvtio-bundled", Some(_) => "rvtio-nonet", None => "off" };
    println!("§VAULT_LISTEN port={port} reader={READER} extra_origins={} apply={mode}", extra.len());
    let nonet = Arc::new(nonet);
    let rvtmove = Arc::new(rvtmove);
    let rvtclone = Arc::new(rvtclone);
    let extra = Arc::new(extra);
    let busy = Arc::new(Mutex::new(()));
    for s in l.incoming().flatten() {
        let (e, b, n, m, c) = (extra.clone(), busy.clone(), nonet.clone(), rvtmove.clone(), rvtclone.clone());
        std::thread::spawn(move || handle(s, &e, &b, n.as_deref(), m.as_deref(), c.as_deref()));
    }
}
