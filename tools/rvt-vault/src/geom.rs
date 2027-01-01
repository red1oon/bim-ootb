// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC: bim-ootb prompts/RVT_LANE.md §RVT-ONE-APPLY (Witnesses: W-RVT-APPLY, W-RVT-HANDBACK-UI). Read the § log after every run.
// ISSUE: the move / delete / retype writers that Revit accepted at file level (visit 3) lived as Python sandbox scripts (bim-compiler
//        scripts/rvt_bridge/w_rvt_move_learn.py --tuples, w_rvt_delete.py, w_rvt_retype.py); a Revit user has no Python, so the Modeller's
//        Save back could never write them.
// WHAT:  the PLANNING of those three writers, ported line for line to Rust over the same pinned reader (rvt-rs 0.31.0 @ 1778255, compiled in):
//        which bytes of which framed record change. The CONTAINER write (deflate, Adler-32, page seals, verify-after-write) stays with
//        RvtIO's public RvtWriter.Rewrite through `rvtmove` (tools/rvt-vault/rvtmove, .NET, beside RvtIO.Cli). One implementation: the Python
//        scripts now call this one (rvt-vault --apply-file) and keep only their judge checks. Golden: the move of column 20391 by (6, 1.5, 0.5) ft
//        on Revit's re-save of the public sample reproduces the POC bundle's file byte for byte (sha256 6691c2b9…).
// Credits: rvt-rs (Apache-2.0, DrunkOnJava) reads the file; RvtIO (MIT, IOExtend / mahach666) writes the container and traces the channels.
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet, HashMap};
use std::path::Path;
use std::sync::Arc;

use rvt::RevitFile;
use rvt::reader::OpenLimits;

pub const MARGIN: f64 = 20.0;   // W-RVT-MOVE-TUPLES: feet around the element's box in which a z-level triple counts as one of its solid's vertices
pub const ZSTACK: f64 = 5.0;    // the same corner at another height inside the element's band (+/- ft)
const TOL: f64 = 1e-9;
pub const TYPE_PARAM: i64 = -1002050;   // ELEM_TYPE_PARAM
pub const HOST_PARAM: i64 = -1002108;   // HOST_ID_PARAM

fn u32le(b: &[u8], p: usize) -> u32 { u32::from_le_bytes(b[p..p + 4].try_into().unwrap()) }
fn u64le(b: &[u8], p: usize) -> u64 { u64::from_le_bytes(b[p..p + 8].try_into().unwrap()) }
fn f64le(b: &[u8], p: usize) -> f64 { f64::from_le_bytes(b[p..p + 8].try_into().unwrap()) }
fn put_f64(b: &mut [u8], p: usize, v: f64) { b[p..p + 8].copy_from_slice(&v.to_le_bytes()); }

/// `axis`: a wall's location line as the reader states it, start x y, end x y (feet).
/// `bbox` and `links` (§RVT-W8-STRETCH): the element's box as the reader states it, and what the reader says it is joined to (its own connectors).
/// `at` (§RVT-W9-2025-2026): where the reader found the element's box: the partition's stem, the byte the box marker is counted from.
pub struct El { pub id: u64, pub class: String, pub type_id: Option<i64>, pub host: Option<i64>, pub axis: Option<[f64; 4]>, pub run: Option<Run>, pub bbox: Option<[f64; 6]>, pub links: Vec<u64>, pub at: Option<(String, usize)> }
/// §RVT-W8-PIPE-DUCT: what the reader states of a straight pipe or duct (feet): its two ends, their heights above the level, its larger outside size,
/// the elements joined to it.
pub struct Run { pub ends: [[f64; 3]; 2], pub above: [f64; 2], pub size: f64, pub joined: Vec<u64>, pub height: f64, pub diameters: Vec<f64>, pub tapped: bool }
/// One opened file: its inflated partitions (sorted the way rvt-dump's files sort: "Partitions_N.decomp"), its elements.
pub struct Doc {
    pub parts: Vec<(String, u32, Arc<rvt::compression::InflatedStream>)>,
    pub els: Vec<El>,
    pub elemtable: Option<Vec<u8>>,
    /// §RVT-W9-2025-2026: the partition each element's stored revision leads to (rvt-rs RE-145): which of several saved copies is the current one.
    pub route: BTreeMap<u64, u32>,
    /// §RVT-W8-STRETCH: owners of records that hold an insulation or lining category; found on first use (covered_by).
    pub coverings: std::sync::OnceLock<BTreeSet<u64>>,
}

fn param_i64(v: &Value) -> Option<i64> { v.as_i64().or_else(|| v.as_u64().map(|x| x as i64)).or_else(|| v.as_f64().filter(|f| f.fract() == 0.0).map(|f| f as i64)) }

// rvt-dump's decompress() for a non-partition stream: page checksums stripped, a gzip member at the usual prefix offsets, else every member in order
fn decompress(name: &str, stored: &[u8]) -> Option<Vec<u8>> {
    use rvt::compression as c;
    let prepared = c::prepare_stream_for_inflate(name, stored);
    let data = prepared.as_ref();
    for off in [0usize, 4, 8, 16] {
        if c::has_gzip_magic(data, off) { if let Ok(out) = c::inflate_at(data, off) { return Some(out); } }
    }
    let chunks = c::inflate_all_chunks(data);
    if chunks.is_empty() { None } else { Some(chunks.concat()) }
}

fn links_of(e: &rvt::walker::DecodedElement) -> Vec<u64> {
    let set: BTreeSet<u64> = e.fields.iter().filter(|(k, _)| k.starts_with("m_connector_") && k.ends_with("_element"))
        .filter_map(|(_, v)| match v { rvt::walker::InstanceField::ElementId { id, .. } => u64::try_from(*id).ok(), _ => None }).collect();
    set.into_iter().collect()
}
fn run_of(e: &rvt::walker::DecodedElement, num: &dyn Fn(&str) -> Option<f64>) -> Option<Run> {
    let (line, above) = match e.class.as_str() { "Pipe" => ("m_pipe_axis", "m_pipe_offset"), "Duct" => ("m_duct", "m_duct_offset"), _ => return None };
    let end = |w: &str| Some([num(&format!("{line}_{w}_x"))?, num(&format!("{line}_{w}_y"))?, num(&format!("{line}_{w}_z"))?]);
    let size = [num("m_curve_width"), num("m_curve_height"), num("m_pipe_record_outer_diameter")].into_iter().flatten().fold(0.0, f64::max);
    let diameters = [num("m_curve_width"), num("m_pipe_record_outer_diameter"), num("m_pipe_record_inner_diameter"), num("m_pipe_inner_diameter"), num("m_pipe_radius").map(|r| 2.0 * r)].into_iter().flatten().collect();
    Some(Run { ends: [end("start")?, end("end")?], above: [num(&format!("{above}_start"))?, num(&format!("{above}_end"))?], size, joined: links_of(e), height: num("m_curve_height").unwrap_or(0.0), diameters,
        // the part's own connector numbers: 0 and 1 are its two ends; a higher one is something joined along it (measured: none of 427 stands at an end)
        tapped: e.fields.iter().any(|(k, _)| k.strip_prefix("m_connector_").and_then(|r| r.strip_suffix("_element")).and_then(|n| n.parse::<u32>().ok()).is_some_and(|n| n > 1)) })
}

pub fn open(path: &Path, want_elemtable: bool) -> Result<Doc, String> {
    let bytes = std::fs::read(path).map_err(|e| format!("read: {e}"))?;
    let mut rf = RevitFile::open_bytes_with_limits(bytes, OpenLimits::default()).map_err(|e| e.to_string())?;
    let control = rvt::control::WalkerControl::new();
    let elements: Vec<rvt::walker::DecodedElement> = rvt::walker::iter_elements_with_control(&mut rf, rvt::walker::PRODUCTION_ELEMENT_MIN_SCORE, rvt::walker::WalkerLimits::default(), &control)
        .map_err(|e| e.to_string())?.collect();
    let saved = rvt::elements::parameters::saved_parameters_lossy(&mut rf, &elements).value;
    let mut parts = Vec::new();
    let mut names: Vec<(String, String, u32)> = rf.stream_names().into_iter().filter_map(|n| {
        let k: u32 = n.strip_prefix("Partitions/")?.parse().ok()?;
        Some((format!("Partitions_{k}.decomp"), n, k))
    }).collect();
    names.sort();
    for (stem, name, k) in names {
        let inf = rf.inflated_partition(&name).map_err(|e| e.to_string())?;
        if inf.chunk_count() > 0 { parts.push((stem, k, inf)); }
    }
    // which partition holds the current copy of each element: the reader's own rule, asked as if every partition held one
    let every: BTreeSet<u32> = parts.iter().map(|p| p.1).collect();
    let ask: BTreeMap<u32, BTreeSet<u32>> = elements.iter().filter_map(|e| Some((e.id? as u32, every.clone()))).collect();
    let route = rvt::research::native_document::current_partitions(&mut rf, &ask).into_iter().map(|(id, p)| (u64::from(id), p)).collect();
    let els = elements.iter().filter_map(|e| {
        let id = e.id? as u64;
        let ps: Vec<Value> = rvt::elements::parameters::parameter_entries_from_decoded(e).iter().map(|p| p.to_json_value()).chain(saved.entries_for(e)).collect();
        let type_id = ps.iter().find(|p| p["parameter_id"].as_i64() == Some(TYPE_PARAM)).and_then(|p| param_i64(&p["value"]));
        let host = ps.iter().find(|p| p["parameter_id"].as_i64() == Some(HOST_PARAM)).and_then(|p| param_i64(&p["value"]));
        let num = |n: &str| e.fields.iter().find(|(k, _)| k == n).and_then(|(_, v)| match v { rvt::walker::InstanceField::Float { value, .. } => Some(*value), _ => None });
        let axis = match ["m_wall_axis_start_x", "m_wall_axis_start_y", "m_wall_axis_end_x", "m_wall_axis_end_y"].map(num) { [Some(a), Some(b), Some(c), Some(d)] => Some([a, b, c, d]), _ => None };
        let run = run_of(e, &num);
        // the reader states a part's box as its plan centre, its bottom, and three sizes
        let bbox = match ["m_locationX", "m_locationY", "m_locationZ", "m_bboxWidth", "m_bboxDepth", "m_bboxHeight"].map(num) {
            [Some(x), Some(y), Some(z), Some(w), Some(d), Some(h)] => Some([x - w / 2.0, y - d / 2.0, z, x + w / 2.0, y + d / 2.0, z + h]), _ => None };
        let at = e.provenance.source_stream.as_deref().filter(|_| e.byte_range.end > e.byte_range.start).map(|st| (format!("{}.decomp", st.replace('/', "_")), e.byte_range.start));
        Some(El { id, class: e.class.clone(), type_id, host, axis, run, bbox, links: links_of(e), at })
    }).collect();
    let elemtable = if want_elemtable { rf.read_stream("Global/ElemTable").ok().and_then(|raw| decompress("Global/ElemTable", &raw)) } else { None };
    Ok(Doc { parts, els, elemtable, route, coverings: Default::default() })
}

/// w_rvt_move.frames(): (channel, position, body size) of the framed items of ONE owner in an inflated partition.
/// 102/103-style items [owner u64][extra u32][size u32][body][size u32]; 101-style [owner][size][body][size].
pub fn frames(buf: &[u8], owner: u64) -> Vec<(u32, usize, usize)> {
    let key = owner.to_le_bytes();
    let mut out = Vec::new();
    for p in memchr::memmem::find_iter(buf, &key) {
        if p + 16 <= buf.len() {
            let size = u32le(buf, p + 12) as usize;
            if size > 8 && size < 4_000_000 && p + 16 + size + 4 <= buf.len() && u32le(buf, p + 16 + size) as usize == size { out.push((102, p, size)); }
            let size1 = u32le(buf, p + 8) as usize;
            if size1 > 0x70 && size1 < 4_000_000 && p + 12 + size1 + 4 <= buf.len() && u32le(buf, p + 12 + size1) as usize == size1 { out.push((101, p, size1)); }
        }
    }
    out
}

fn round9(x: f64) -> f64 { format!("{x:.9}").parse().unwrap_or(x) }   // Python round(x, 9): both round the exact binary value

/// Three doubles that can be a stored point: not all empty bytes, and none the kind of vanishing number that zero bytes read out of step give.
/// Without it the empty bytes of a record count as the point (0, 0, 0) of any element near a project's origin.
fn is_point(x: f64, y: f64, z: f64) -> bool {
    const NOTHING: f64 = 1e-30;
    let noise = |v: f64| v != 0.0 && v.abs() < NOTHING;
    !(noise(x) || noise(y) || noise(z) || (x == 0.0 && y == 0.0 && z == 0.0))
}

/// W-RVT-MOVE-TUPLES find_tuples(): (offset, has_z) of every placement copy in a record body. A copy is consecutive doubles (x, y[, z]) where x is
/// one of the element's own box x references and y one of its y references (min / max / centre, so corners count), PLUS solid vertices (z on a box
/// z level, x / y within MARGIN of the box) PLUS the stacked pass (an already detected (x, y) at another height inside the band +/- ZSTACK).
pub fn find_tuples(body: &[u8], bb: &[f64; 6]) -> BTreeSet<(usize, bool)> {
    let r = [[bb[0], bb[1], bb[2]], [bb[3], bb[4], bb[5]], [(bb[0] + bb[3]) / 2.0, (bb[1] + bb[4]) / 2.0, (bb[2] + bb[5]) / 2.0]];
    let mut out: BTreeSet<(usize, bool)> = BTreeSet::new();
    let mut corner: BTreeSet<usize> = BTreeSet::new();   // where the box's own corner or centre stands
    let view = |ph: usize| -> Vec<f64> { let n = (body.len() - ph.min(body.len())) / 8; (0..n).map(|i| f64le(body, ph + 8 * i)).collect() };
    for ph in 0..8 {
        if body.len() < ph { continue; }
        let v = view(ph);
        if v.len() < 3 { continue; }
        let m = v.len() - 2;
        for i in 0..m {
            if !is_point(v[i], v[i + 1], v[i + 2]) { continue; }
            for kx in 0..3 {
                if !((v[i] - r[kx][0]).abs() < TOL) { continue; }
                for ky in 0..3 {
                    if (v[i + 1] - r[ky][1]).abs() < TOL {
                        let hz = (0..3).any(|kz| (v[i + 2] - r[kz][2]).abs() < TOL);
                        out.insert((ph + 8 * i, hz));
                        corner.insert(ph + 8 * i);
                    }
                }
            }
        }
        let (cx, cy) = (r[2][0], r[2][1]);
        let (hx, hy) = ((bb[3] - bb[0]) / 2.0 + MARGIN, (bb[4] - bb[1]) / 2.0 + MARGIN);
        for i in 0..m {
            let near = (v[i] - cx).abs() <= hx && (v[i + 1] - cy).abs() <= hy;
            if near && is_point(v[i], v[i + 1], v[i + 2]) && (0..3).any(|kz| (v[i + 2] - r[kz][2]).abs() < TOL) { out.insert((ph + 8 * i, true)); }
        }
    }
    // a point does not begin one number into, or one number before, a corner that is there: that reads the corner's own y as an x
    out.retain(|(o, _)| corner.contains(o) || !(corner.contains(&(o + 8)) || (*o >= 8 && corner.contains(&(o - 8)))));
    if ZSTACK > 0.0 && !out.is_empty() {
        let anchors: BTreeSet<(u64, u64)> = out.iter().filter(|(o, _)| o + 16 <= body.len())
            .map(|(o, _)| (round9(f64le(body, *o)).to_bits(), round9(f64le(body, o + 8)).to_bits())).collect();
        let anchors: Vec<(f64, f64)> = anchors.into_iter().map(|(a, b)| (f64::from_bits(a), f64::from_bits(b))).collect();
        let mut add = Vec::new();
        for ph in 0..8 {
            if body.len() < ph { continue; }
            let v = view(ph);
            if v.len() < 3 { continue; }
            for i in 0..v.len() - 2 {
                let zin = v[i + 2] >= bb[2] - ZSTACK && v[i + 2] <= bb[5] + ZSTACK;
                if !zin || !is_point(v[i], v[i + 1], v[i + 2]) { continue; }
                if anchors.iter().any(|(ax, ay)| (v[i] - ax).abs() < TOL && (v[i + 1] - ay).abs() < TOL) { add.push((ph + 8 * i, true)); }
            }
        }
        out.extend(add);
    }
    out
}

/// §RVT-W6-WALL-WITH-OPENINGS: a wall's record also holds points of the walls and columns it meets, and the corners of the openings cut in it.
/// Measured on Revit's own move of the public sample (360 walls): which of them are the wall's OWN and move with it.
pub const WALL_CUT_FT: f64 = 5.0;    // Revit's cutter for a door or window stands this far off a face of the wall
pub const WALL_JOIN_FT: f64 = 2.0;   // the wall's own line before its ends were trimmed at a join runs on this far past its box
/// Which way a wall runs, from its own line: 0 along X, 1 along Y, None slanted or with no length.
pub fn wall_runs_along(axis: &[f64; 4]) -> Option<usize> {
    let (dx, dy) = ((axis[2] - axis[0]).abs(), (axis[3] - axis[1]).abs());
    if dy < 1e-6 && dx > 1e-6 { Some(0) } else if dx < 1e-6 && dy > 1e-6 { Some(1) } else { None }
}
/// The wall's own points: those `found` on its line or on its openings' cutters, plus every point inside its box (an opening's corners, at any height).
pub fn wall_points(body: &[u8], bb: &[f64; 6], along: usize, found: &BTreeSet<(usize, bool)>) -> BTreeSet<(usize, bool)> {
    const T: f64 = 1e-6;
    let across = 1 - along;
    let own = |p: [f64; 2]| {
        let (a, n) = (p[along], p[across]);
        let on_line = n >= bb[across] - T && n <= bb[across + 3] + T && a >= bb[along] - WALL_JOIN_FT && a <= bb[along + 3] + WALL_JOIN_FT;
        let cutter = a >= bb[along] - T && a <= bb[along + 3] + T && [bb[across], bb[across + 3]].iter().any(|f| ((n - f).abs() - WALL_CUT_FT).abs() < T);
        on_line || cutter
    };
    let mut out: BTreeSet<(usize, bool)> = found.iter().copied().filter(|(o, _)| own([f64le(body, *o), f64le(body, o + 8)])).collect();
    for o in 0..body.len().saturating_sub(23) {
        let p = [f64le(body, o), f64le(body, o + 8), f64le(body, o + 16)];
        if is_point(p[0], p[1], p[2]) && (0..3).all(|k| p[k] >= bb[k] - T && p[k] <= bb[k + 3] + T) { out.insert((o, true)); }
    }
    out
}

pub struct Edit { pub partition: u32, pub channel: Option<u32>, pub owner: u64, pub size: usize, pub body: Vec<u8> }
pub struct Plan { pub edits: Vec<Edit>, pub streams: Vec<(String, Vec<u8>)>, pub detail: Value, pub guesses: Vec<u32> }

/// An element's box: (part index, frame position, body size, box, the box's offset in the body). It stands in the element's chain record: 76 bytes into the
/// body on the 2024 sample, 956 to 1,484 on a pipe, elsewhere again on Autodesk's own samples. The reader found it; the frame round that place is looked for here.
fn box_of(doc: &Doc, eid: u64) -> Option<(usize, usize, usize, [f64; 6], usize)> {
    let (stem, start) = doc.els.iter().find(|e| e.id == eid)?.at.as_ref()?;
    let at = start + 0x58;
    let (pi, (_, _, b)) = doc.parts.iter().enumerate().find(|(_, (s, _, _))| s == stem)?;
    let b = b.bytes();
    let (_, p, s) = frames(b, eid).into_iter().find(|&(ch, p, s)| ch == 101 && p + 12 <= at && at + 48 <= p + 12 + s)?;
    let mut bb = [0f64; 6];
    for (k, x) in bb.iter_mut().enumerate() { *x = f64le(b, at + 8 * k); }
    ((0..3).all(|k| bb[k].is_finite() && bb[k + 3].is_finite() && bb[k] <= bb[k + 3])).then_some((pi, p, s, bb, at - (p + 12)))
}
fn records_of(doc: &Doc, eid: u64) -> Vec<(usize, usize, usize)> {   // (part index, pos, size) of the owner's 102/103-style records over 200 bytes, sorted (size, name, pos)
    let mut recs = Vec::new();
    for (pi, (_, _, b)) in doc.parts.iter().enumerate() {
        for (ch, p, s) in frames(b.bytes(), eid) { if ch == 102 && s > 200 { recs.push((pi, p, s)); } }
    }
    recs.sort_by(|a, b| (a.2, &doc.parts[a.0].0, a.1).cmp(&(b.2, &doc.parts[b.0].0, b.1)));
    recs
}
/// §RVT-W9-2025-2026: a file saved many times keeps an element's older copies in its older partitions. The current ones, by the reader's own rule (RE-145): the
/// partition the element's stored revision leads to where that holds a copy, else the newest that does. Measured on the 2024 sample against Revit's own
/// re-save of it: 488 elements have several copies; in the 267 whose copies state different boxes Revit kept the newest. Refused when the box the reader read is not in that partition.
fn current_records(doc: &Doc, eid: u64, box_part: usize) -> Result<Vec<(usize, usize, usize)>, String> {
    let tr = records_of(doc, eid);
    let held: BTreeMap<u32, usize> = tr.iter().fold(BTreeMap::new(), |mut m, r| { *m.entry(doc.parts[r.0].1).or_default() += 1; m });
    if held.len() < 2 && held.keys().all(|p| *p == doc.parts[box_part].1) { return Ok(tr); }
    let (Some(routed), Some(newest)) = (doc.route.get(&eid), held.keys().last()) else { return Err("current_copy_unclear (the file keeps several copies of the element and does not say which one is current)".into()) };
    let now = if held.contains_key(routed) { *routed } else { *newest };
    if doc.parts[box_part].1 != now || held.values().any(|n| *n > held[&now]) { return Err("current_copy_unclear (the element's box and its data stand in different saved copies)".into()); }
    Ok(tr.into_iter().filter(|r| doc.parts[r.0].1 == now).collect())
}
/// §RVT-MOVE-ORIGIN: the byte offset of the origin (x) of the FIRST instance transform in `body`, by rvt-rs's own rule (RE-87,
/// `partition_instance_transforms::instance_transform`): nine f64 at any offset within 0x1000 bytes, each |v| <= 1 + 1e-9, rows orthonormal,
/// det 1 (tolerance 1e-9), then three finite f64 = the origin in feet. None when the record holds none (a wall, a floor).
pub const SYSTEM_CLASSES: [&str; 9] = ["Wall", "Floor", "Roof", "Ceiling", "BuildingPad", "Room", "Material", "Level", "Grid"];
pub fn instance_origin_at(body: &[u8]) -> Option<usize> {
    const WINDOW: usize = 0x1000; const TOL: f64 = 1e-9;
    let end = body.len().min(WINDOW);
    (0..end.saturating_sub(96)).find_map(|at| {
        let mut r = [[0.0f64; 3]; 3];
        for i in 0..9 { let v = f64le(body, at + 8 * i); if !(v.is_finite() && v.abs() <= 1.0 + TOL) { return None; } r[i / 3][i % 3] = v; }
        let dot = |a: [f64; 3], b: [f64; 3]| a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        for i in 0..3 { for j in 0..3 { if (dot(r[i], r[j]) - if i == j { 1.0 } else { 0.0 }).abs() > TOL { return None; } } }
        let [a, b, c] = r;
        let det = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
        if (det - 1.0).abs() > TOL { return None; }
        if at + 96 > body.len() || !(0..3).all(|k| f64le(body, at + 72 + 8 * k).is_finite()) { return None; }
        Some(at + 72)
    })
}

fn length(run: &Run) -> f64 { (0..3).map(|k| (run.ends[1][k] - run.ends[0][k]).powi(2)).sum::<f64>().sqrt() }
/// The places of a straight pipe's or duct's own position in one record: {offset: axis}, and whether each own end was seen. Measured on twin parts
/// of the public samples (prompts/RVT_LANE_LOG.md §RVT-W8-PIPE-DUCT): the points inside its own box (1 % of its size more: a round duct's box is of
/// its facets), its own ends, the origin of a saved line (t0, t1, origin: t1 - t0 = its length, origin + t0 along it = an end), and its two heights above the level.
pub fn run_points(body: &[u8], bb: &[f64; 6], run: &Run) -> (BTreeMap<usize, BTreeSet<usize>>, [bool; 2]) {
    const SAME: f64 = 1e-6;
    let mut out: BTreeMap<usize, BTreeSet<usize>> = BTreeMap::new();
    let mut seen = [false; 2];
    let (slack, len) = (SAME + 0.01 * run.size, length(run));
    let is = |p: [f64; 3], q: [f64; 3]| (0..3).all(|k| (p[k] - q[k]).abs() < SAME);
    for o in 0..body.len().saturating_sub(15) {
        let (a, b) = (f64le(body, o), f64le(body, o + 8));
        let pair = |p: f64, q: f64| (a - p).abs() < TOL && (b - q).abs() < TOL && (a.abs() > 1e-3 || b.abs() > 1e-3);
        if pair(run.above[0], run.above[1]) || pair(run.above[1], run.above[0]) { for k in 0..2 { out.entry(o + 8 * k).or_default().insert(2); } }
        if o + 24 > body.len() { continue; }
        let p = [a, b, f64le(body, o + 16)];
        let mut own = is_point(p[0], p[1], p[2]) && (0..3).all(|k| p[k] >= bb[k] - slack && p[k] <= bb[k + 3] + slack);
        for e in 0..2 { if is(p, run.ends[e]) { seen[e] = true; own = true; } }
        if !own && o >= 16 && len > 0.0 {
            let (t0, t1) = (f64le(body, o - 16), f64le(body, o - 8));
            if (t1 - t0 - len).abs() < SAME && t0.abs() < 1e5 {
                let to = |from: usize, sign: f64| -> [f64; 3] { std::array::from_fn(|k| p[k] + sign * t0 * (run.ends[1][k] - run.ends[0][k]) / len - run.ends[from][k]) };
                own = is(to(0, 1.0), [0.0; 3]) || is(to(1, -1.0), [0.0; 3]);
            }
        }
        if own { for k in 0..3 { out.entry(o + 8 * k).or_default().insert(k); } }
    }
    (out, seen)
}
/// Move ONE straight pipe or duct by d (feet). What it is joined to stays where it is; the answer names it.
fn plan_run(doc: &Doc, eid: u64, run: &Run, d: [f64; 3]) -> Result<Plan, String> {
    let Some((hp, hpos, hsize, bb, at)) = box_of(doc, eid) else { return Err("records_not_found".into()) };
    let tr = records_of(doc, eid);
    if tr.is_empty() { return Err("records_not_found".into()); }
    let reach = length(run).max(1.0);
    if (0..3).all(|k| bb[k] <= reach && bb[k + 3] >= -reach) { return Err("near_origin (so near the project's zero that a direction or a length in the record could pass for a point)".into()); }
    let part = doc.parts[hp].1;
    if tr.iter().any(|r| doc.parts[r.0].1 != part) { return Err("records_in_different_partitions".into()); }
    let mut chain = doc.parts[hp].2.bytes()[hpos + 12..hpos + 12 + hsize].to_vec();
    for k in 0..6 { put_f64(&mut chain, at + 8 * k, bb[k] + d[k % 3]); }
    let mut edits = vec![Edit { partition: part, channel: Some(101), owner: eid, size: hsize, body: chain }];
    let (mut ends, mut cnt, mut per) = ([false; 2], [0usize; 3], Vec::new());
    for &(pi, p, s) in &tr {
        let mut body = doc.parts[pi].2.bytes()[p + 16..p + 16 + s].to_vec();
        let (pts, seen) = run_points(&body, &bb, run);
        for e in 0..2 { ends[e] |= seen[e]; }
        let bad = pts.values().filter(|ax| ax.iter().map(|a| d[*a].to_bits()).collect::<BTreeSet<_>>().len() > 1).count();
        if bad > 0 { return Err(format!("ambiguous_offset: {bad} offsets claimed by two axes with different shifts")); }
        for (&o, ax) in &pts { let a = *ax.iter().next().unwrap(); cnt[a] += 1; let v = f64le(&body, o); put_f64(&mut body, o, v + d[a]); }
        per.push(pts.len());
        edits.push(Edit { partition: part, channel: None, owner: eid, size: s, body });
    }
    if ends != [true; 2] { return Err("own_ends_not_found (the records do not hold the ends the reader states)".into()); }
    let detail = json!({ "records": tr.len(), "offsets_per_record": per, "copies_xyz": cnt, "joined_to": run.joined, "d_ft": d });
    Ok(Plan { edits, streams: vec![], detail, guesses: vec![103, 102] })
}

/// §RVT-W8-STRETCH: pipe insulation, duct insulation, duct lining (Revit's own category numbers; the first is measured: 768 of 768 pipe insulations hold it).
pub const COVERING_CATEGORIES: [i64; 3] = [-2008122, -2008123, -2008124];
/// (element id, the id of the element it belongs to) of each row of Global/ElemTable ([u16][u32 count][count x 40-byte rows, u64 id at row + 20, u64 owner at row + 28]).
fn table_rows(doc: &Doc) -> Option<Vec<(u64, u64)>> {
    let d = doc.elemtable.as_ref()?;
    if d.len() < 6 { return None; }
    let n = u32le(d, 2) as usize;
    if 6 + n * 40 > d.len() { return None; }
    Some((0..n).map(|k| (u64le(d, 6 + k * 40 + 20), u64le(d, 6 + k * 40 + 28))).collect())
}
/// Every element whose CHAIN record holds one of those numbers: measured, each of 768 coverings holds it once, there (a record of a few hundred bytes).
/// An owner must be a row of the element table: eight bytes in front of a length that happens to fit are not an element.
fn covering_owners(doc: &Doc, ids: &BTreeSet<u64>) -> BTreeSet<u64> {
    const LONGEST: usize = 0x1000;
    let mut out = BTreeSet::new();
    for (_, _, b) in &doc.parts {
        let b = b.bytes();
        for cat in COVERING_CATEGORIES {
            for q in memchr::memmem::find_iter(b, &cat.to_le_bytes()) {
                for p in q.saturating_sub(LONGEST)..q.saturating_sub(11) {
                    if p + 16 > b.len() { break; }
                    let s = u32le(b, p + 8) as usize;
                    if !(s > 0x70 && s < LONGEST && p + 12 <= q && q + 8 <= p + 12 + s && p + 16 + s <= b.len() && u32le(b, p + 12 + s) as usize == s) { continue; }
                    let owner = u64le(b, p);
                    if ids.contains(&owner) { out.insert(owner); }
                }
            }
        }
    }
    out
}
/// §RVT-W8-INSULATION: the insulation or lining of a part = an element of one of those categories whose row in the element table belongs to the part
/// (measured: the 412 straight pipes Revit's own export marks as insulated, and no other).
/// Err when the file's element table was not read: then it cannot be told, and nothing may be assumed.
pub fn covered_by(doc: &Doc, eid: u64) -> Result<Option<u64>, String> {
    let Some(rows) = table_rows(doc) else { return Err("insulation_unchecked (the file's element table was not read)".into()) };
    let all = doc.coverings.get_or_init(|| covering_owners(doc, &rows.iter().map(|r| r.0).collect()));
    Ok(rows.iter().find(|(id, owner)| *owner == eid && all.contains(id)).map(|r| r.0))
}

/// The numbers a length could be taken for in the part's own records (its sizes, the coordinates of its round section, 1, 2, pi).
fn reads_as_another(run: &Run, len: f64) -> bool {
    use std::f64::consts::PI;
    let mut c = vec![1.0, 2.0, run.height, run.height / 2.0, PI / 2.0, PI];
    for &d in &run.diameters { c.push(d); for k in 0..7 { c.push((d / 2.0 * (f64::from(k) * PI / 12.0).cos()).abs()); } }
    c.iter().any(|x| (len - x).abs() < 1e-6)
}
/// §RVT-W8-STRETCH: which of a part's two ends is the higher on `axis` (0 x, 1 y, 2 z) when the part lies along it, and its length. The low end stays.
fn along(run: &Run, axis: usize) -> Result<(usize, f64), String> {
    let d: [f64; 3] = std::array::from_fn(|k| run.ends[1][k] - run.ends[0][k]);
    if (0..3).any(|k| k != axis && d[k].abs() > 1e-6) || d[axis].abs() < 1e-6 { return Err("not_along_the_scaled_axis (the part does not lie along the axis it was stretched on: that would distort it, not lengthen it)".into()); }
    Ok((usize::from(d[axis] > 0.0), d[axis].abs()))
}
/// A saved line `t0, t1, origin` of this part at offset `o`: t1 - t0 = its length and origin + g*t*(unit start to end) = an end. Some((t0, t1, g)).
fn saved_line(body: &[u8], o: usize, run: &Run, len: f64) -> Option<(f64, f64, f64)> {
    if o + 40 > body.len() { return None; }
    let (t0, t1) = (f64le(body, o), f64le(body, o + 8));
    if !((t1 - t0 - len).abs() < 1e-6 && t0.abs() < 1e5) { return None; }
    let org = [f64le(body, o + 16), f64le(body, o + 24), f64le(body, o + 32)];
    let a: [f64; 3] = std::array::from_fn(|k| (run.ends[1][k] - run.ends[0][k]) / len);
    [(1.0, 0), (-1.0, 1)].into_iter().find(|&(g, e)| (0..3).all(|k| (org[k] + g * t0 * a[k] - run.ends[e][k]).abs() < 1e-6)).map(|(g, _)| (t0, t1, g))
}
/// What one record of a straight part becomes when its end `mov` goes `dl` along `axis`: {offset: new number}. `lines` = the saved lines seen.
pub fn stretch_points(body: &[u8], bb: &[f64; 6], class: &str, run: &Run, axis: usize, mov: usize, dl: f64, lines: &mut usize) -> Result<BTreeMap<usize, f64>, String> {
    let fix = run.ends[1 - mov];
    let end = run.ends[mov];
    let len = (end[axis] - fix[axis]).abs();
    let mut ch: BTreeMap<usize, f64> = BTreeMap::new();
    let mut skip: BTreeSet<usize> = BTreeSet::new();
    // the box, wherever it stands whole: its high side on the axis
    for o in 0..body.len().saturating_sub(47) {
        if (0..6).all(|k| (f64le(body, o + 8 * k) - bb[k]).abs() < 1e-7) {
            for k in 0..6 { skip.insert(o + 8 * k); }
            ch.insert(o + 8 * (3 + axis), bb[3 + axis] + dl);
        }
    }
    let mut here: Option<f64> = None;   // the length as this record's own saved line states it
    let a: [f64; 3] = std::array::from_fn(|k| (run.ends[1][k] - run.ends[0][k]) / len);
    for o in 0..body.len() {
        let Some((t0, t1, g)) = saved_line(body, o, run, len) else { continue };
        let org: [f64; 3] = std::array::from_fn(|k| f64le(body, o + 16 + 8 * k));
        let at = |t: f64| (0..3).all(|k| (org[k] + g * t * a[k] - end[k]).abs() < 1e-6);
        if at(t1) { ch.insert(o + 8, t1 + dl); } else if at(t0) { ch.insert(o, t0 - dl); } else { return Err("saved_line_does_not_end_at_the_moved_end".into()); }
        for k in 0..5 { skip.insert(o + 8 * k); }
        here.get_or_insert(t1 - t0);
        *lines += 1;
    }
    // every point on the moved end's plane, near the part (a face's own origin can stand off it)
    let (slack, near) = (1e-6 + (0.01 * run.size).max(0.01), (2.0 * run.size).max(1.0));
    let within = |p: [f64; 3], m: f64| (0..3).all(|k| p[k] >= bb[k] - m && p[k] <= bb[k + 3] + m);
    let sign = if end[axis] > fix[axis] { 1.0 } else { -1.0 };
    for o in 0..body.len().saturating_sub(23) {
        if skip.contains(&o) { continue; }
        let p = [f64le(body, o), f64le(body, o + 8), f64le(body, o + 16)];
        if !is_point(p[0], p[1], p[2]) || !within(p, near) { continue; }
        let s = (p[axis] - fix[axis]) * sign;
        if (s - len).abs() < 1e-6 { ch.insert(o + 8 * axis, p[axis] + sign * dl); }
        else if s.abs() > 1e-6 && within(p, slack) { return Err("a_point_between_the_ends (the record holds a point of the part that is at neither end)".into()); }
    }
    match here {
        // the saved solid: the length in the part's own frame, either sign
        None => for o in 0..body.len().saturating_sub(7) {
            let v = f64le(body, o);
            if (v.abs() - len).abs() < 1e-6 { ch.entry(o).or_insert(if v > 0.0 { v + dl } else { v - dl }); }
        },
        // the data record: the two heights above the level (their first place), and the flow figures
        Some(ls) => {
            if axis == 2 {
                let elev = (run.ends[0][2] + run.ends[1][2]) / 2.0 - (run.above[0] + run.above[1]) / 2.0;
                let (hm, hf) = (end[2] - elev, fix[2] - elev);
                let is = |o: usize, a: f64, b: f64| (f64le(body, o) - a).abs() < 1e-6 && (f64le(body, o + 8) - b).abs() < 1e-6;
                let first = (0..body.len().saturating_sub(15)).find_map(|o| if is(o, hm, hf) { Some(o) } else if is(o, hf, hm) { Some(o + 8) } else { None });
                let Some(o) = first else { return Err("heights_not_found".into()) };
                ch.insert(o, f64le(body, o) + sign * dl);
            }
            // pressure drop = friction x length; loss coefficient x velocity pressure = the drop
            let (gap, oq, ok) = if class == "Pipe" { (16, 32, 40) } else { (8, 8, 16) };
            for o in gap..body.len().saturating_sub(ok + 7) {
                let (f, d) = (f64le(body, o - gap), f64le(body, o));
                if !(f.abs() > 1e-6 && f.abs() < 1e9 && d.abs() > 1e-6 && d.abs() < 1e12 && (d - f * ls).abs() < 1e-8 * d.abs()) { continue; }
                let (q, k) = (f64le(body, o + oq), f64le(body, o + ok));
                if !(k.abs() > 1e-9 && k.abs() < 1e12 && (k * q - d).abs() < 1e-8 * d.abs()) { continue; }
                ch.insert(o, d * (ls + dl) / ls);
                ch.insert(o + ok, k * (ls + dl) / ls);
            }
        }
    }
    if ch.keys().zip(ch.keys().skip(1)).any(|(a, b)| b - a < 8) { return Err("ambiguous_offset: two numbers to change overlap".into()); }
    Ok(ch)
}
/// §RVT-W8-STRETCH (prompts/RVT_LANE_LOG.md): make ONE straight pipe or duct longer or shorter by `factor` along `axis`; its low end stays.
/// `source` = the file as the user opened it: what the part is joined to, and whether it is covered, are read there (a move of the same save comes first).
/// What it is joined to stays where it is; the answer names it, and says which of it was at the moved end.
pub fn plan_stretch(doc: &Doc, source: &Doc, eid: u64, axis: usize, factor: f64, length_ft: Option<(f64, f64)>) -> Result<Plan, String> {
    let el = |d: &'_ Doc| d.els.iter().position(|e| e.id == eid);
    let Some(e) = el(doc).map(|i| &doc.els[i]) else { return Err("element_not_read".into()) };
    if e.class.starts_with("Flex") { return Err("flexible_not_measured (a flexible pipe or duct is a curve through many points; only straight ones are measured)".into()); }
    if e.class != "Pipe" && e.class != "Duct" { return Err("only_straight_pipes_and_ducts".into()); }
    let Some(run) = &e.run else { return Err("ends_not_read".into()) };
    let (mov, len) = along(run, axis)?;
    let new = len * factor;
    if !(factor.is_finite() && new >= 0.1) { return Err("too_short (the new length must be at least 0.1 ft)".into()); }
    let dl = new - len;
    if dl.abs() < 1e-6 { return Err("unchanged: the part already has that length".into()); }
    if let Some((want, tol)) = length_ft { if (len - want).abs() > tol { return Err(format!("expect_mismatch:length (the file has the part {len:.4} ft long, the change file expects {want:.4} ft)")); } }
    if reads_as_another(run, len) || reads_as_another(run, new) { return Err("length_reads_as_another_number (the length equals one of the part's own sizes, or 1 or 2 feet: it could not be told apart in the record)".into()); }
    // what it is joined to, from both sides, in the file as opened. The test for a tap is the connector number, not the place: a joint this edit left open
    // does not turn an end connection into a tap when the copy is stretched again.
    let Some(se) = el(source).map(|i| &source.els[i]) else { return Err("element_not_read".into()) };
    let Some(srun) = &se.run else { return Err("ends_not_read".into()) };
    let own: BTreeSet<u64> = se.links.iter().copied().filter(|&j| j != eid).collect();
    let joins: BTreeSet<u64> = own.iter().copied().chain(source.els.iter().filter(|o| o.links.contains(&eid)).map(|o| o.id)).filter(|&j| j != eid).collect();
    if srun.tapped || joins.len() > 2 { return Err(format!("taps_along_it ({} parts are joined to it, not only at its ends: what stands along it is not measured)", joins.len())); }
    if joins.iter().any(|j| !own.contains(j)) { return Err("joined_along_it (something is joined to it that it does not list at an end)".into()); }
    // at which end each joined element stands: the nearer one
    let (smov, _) = along(srun, axis)?;
    let gap = |b: &[f64; 6], p: &[f64; 3]| (0..3).map(|k| (b[k] - p[k]).max(p[k] - b[k + 3]).max(0.0).powi(2)).sum::<f64>();
    let mut left_open = Vec::new();
    for &j in &joins {
        let o = source.els.iter().find(|o| o.id == j);
        let near = |p: &[f64; 3]| o.and_then(|o| match &o.run { Some(r) => Some(r.ends.iter().map(|q| (0..3).map(|k| (q[k] - p[k]).powi(2)).sum::<f64>()).fold(f64::MAX, f64::min)), None => o.bbox.map(|b| gap(&b, p)) });
        // an element whose place is not read is named: a joint too many is said, never one too few
        if match (near(&srun.ends[smov]), near(&srun.ends[1 - smov])) { (Some(m), Some(f)) => m <= f, _ => true } { left_open.push(j); }
    }
    if let Some(c) = covered_by(source, eid)? { return Err(format!("insulated_or_lined (element {c} covers it and would keep the old length)")); }
    let Some((hp, hpos, hsize, bb, at)) = box_of(doc, eid) else { return Err("records_not_found".into()) };
    let tr = records_of(doc, eid);
    if tr.is_empty() { return Err("records_not_found".into()); }
    let reach = len.max(new).max(1.0);
    if (0..3).all(|k| bb[k] <= reach && bb[k + 3] >= -reach) { return Err("near_origin (so near the project's zero that a direction or a length in the record could pass for a point)".into()); }
    let part = doc.parts[hp].1;
    if tr.iter().any(|r| doc.parts[r.0].1 != part) { return Err("records_in_different_partitions".into()); }
    let mut chain = doc.parts[hp].2.bytes()[hpos + 12..hpos + 12 + hsize].to_vec();
    put_f64(&mut chain, at + 8 * (3 + axis), bb[3 + axis] + dl);
    let mut edits = vec![Edit { partition: part, channel: Some(101), owner: eid, size: hsize, body: chain }];
    let (mut lines, mut per) = (0usize, Vec::new());
    for &(pi, p, s) in &tr {
        let mut body = doc.parts[pi].2.bytes()[p + 16..p + 16 + s].to_vec();
        let ch = stretch_points(&body, &bb, &e.class, run, axis, mov, dl, &mut lines)?;
        for (&o, &v) in &ch { put_f64(&mut body, o, v); }
        per.push(ch.len());
        edits.push(Edit { partition: part, channel: None, owner: eid, size: s, body });
    }
    if lines == 0 { return Err("saved_line_not_found".into()); }
    let detail = json!({ "records": tr.len(), "numbers_per_record": per, "joined_to": joins, "left_open_at_the_moved_end": left_open, "length_ft": [len, new], "axis": (["x", "y", "z"][axis]) });
    Ok(Plan { edits, streams: vec![], detail, guesses: vec![103, 102] })
}

/// The element's header-box centre in feet (the move's sanity check against expect.location_m).
pub fn centre_ft(doc: &Doc, eid: u64) -> Option<[f64; 3]> {
    box_of(doc, eid).map(|x| x.3).map(|b| [(b[0] + b[3]) / 2.0, (b[1] + b[4]) / 2.0, (b[2] + b[5]) / 2.0])
}

/// §RVT-W6-WALL-WITH-OPENINGS (prompts/RVT_LANE_LOG.md): every element `eid` hosts, and what those host in turn, sorted. The reader's own host link.
pub fn hosted_by(doc: &Doc, eid: u64) -> Vec<u64> {
    let mut seen = BTreeSet::from([eid]);
    let mut todo = vec![eid];
    while let Some(h) = todo.pop() {
        for e in doc.els.iter().filter(|e| e.host == Some(h as i64)) { if seen.insert(e.id) { todo.push(e.id); } }
    }
    seen.remove(&eid);
    seen.into_iter().collect()
}
/// Move an element WITH everything it hosts by d (feet), as one set of edits: all of them or none (a wall and its doors / windows, as Revit's own move does).
pub fn plan_move_group(doc: &Doc, eid: u64, d: [f64; 3]) -> Result<Plan, String> {
    // §RVT-W8-INSULATION: a pipe or duct moves alone, so what covers it would be left at the old place
    if doc.els.iter().any(|e| e.id == eid && (e.class == "Pipe" || e.class == "Duct")) {
        if let Some(c) = covered_by(doc, eid)? { return Err(format!("insulated_or_lined (element {c} covers it and would stay at the old place)")); }
    }
    let with = hosted_by(doc, eid);
    let mut plan = plan_one(doc, eid, d)?;
    for &h in &with {
        let p = plan_one(doc, h, d).map_err(|e| format!("hosted_element_not_movable: element {h}: {e} (the wall stays where it is: all or none)"))?;
        plan.edits.extend(p.edits);
    }
    if !with.is_empty() { plan.detail["moved_with"] = json!(with); }
    Ok(plan)
}
/// Move ONE element that hosts nothing (the insert's template: a clone of a host would need its hosted elements cloned too).
pub fn plan_move(doc: &Doc, eid: u64, d: [f64; 3]) -> Result<Plan, String> {
    let hosted = hosted_by(doc, eid).len();
    if hosted > 0 { return Err(format!("hosts_others:{hosted}")); }
    if records_of(doc, eid).iter().map(|r| r.0).collect::<BTreeSet<_>>().len() > 1 { return Err("records_in_different_partitions".into()); }   // the clone writer copies the template's records itself: not measured
    plan_one(doc, eid, d)
}
/// w_rvt_move_learn.py --tuples: ONE element by d (feet): every placement copy of every record of the owner + the header box cache.
fn plan_one(doc: &Doc, eid: u64, d: [f64; 3]) -> Result<Plan, String> {
    match doc.els.iter().find(|e| e.id == eid).map(|e| (e.class.as_str(), &e.run)) {
        Some(("Pipe" | "Duct", Some(run))) => return plan_run(doc, eid, run, d),
        Some(("Pipe" | "Duct", None)) => return Err("ends_not_read".into()),
        Some((c, _)) if c.starts_with("Flex") => return Err("flexible_not_measured (a flexible pipe or duct is a curve through many points; only straight ones are measured)".into()),   // it reaches the page as the same IFC class
        _ => {}
    }
    let Some((hp, hpos, hsize, bb, at)) = box_of(doc, eid) else { return Err("records_not_found".into()) };
    let tr = current_records(doc, eid, hp)?;
    if tr.is_empty() { return Err("records_not_found".into()); }
    let mut per_rec: Vec<Vec<(usize, usize)>> = Vec::new();
    let mut cnt = [0usize; 3];
    let mut origin_added = 0usize;
    // family instances only: a system element (a wall, a floor ...) can hold nine numbers that form a rotation without being placed by them (RE-87: 5 walls on Snowdon Towers)
    let inst = doc.els.iter().find(|e| e.id == eid).map(|e| !SYSTEM_CLASSES.contains(&e.class.as_str())).unwrap_or(false);
    let wall = doc.els.iter().find(|e| e.id == eid && e.class == "Wall");
    let along = wall.and_then(|e| e.axis.as_ref()).and_then(wall_runs_along);
    let hosts = doc.els.iter().any(|e| e.host == Some(eid as i64));
    if wall.is_some() && hosts && along.is_none() { return Err("slanted_wall_with_openings (which points are its openings' is measured on walls parallel to X or Y only)".into()); }
    let mut left_with_neighbours = 0usize;
    for &(pi, p, s) in &tr {
        let b = doc.parts[pi].2.bytes();
        let body = &b[p + 16..p + 16 + s];
        let mut items: BTreeMap<usize, BTreeSet<usize>> = BTreeMap::new();
        let mut found = find_tuples(body, &bb);
        if let Some(along) = along {
            let own = wall_points(body, &bb, along, &found);
            left_with_neighbours += found.iter().filter(|(o, _)| !own.iter().any(|(q, _)| q == o)).count();
            found = own;
        }
        for (off, hz) in found {
            items.entry(off).or_default().insert(0);
            items.entry(off + 8).or_default().insert(1);
            if hz { items.entry(off + 16).or_default().insert(2); }
        }
        // §RVT-MOVE-ORIGIN (bim-ootb prompts/RVT_LANE.md, Witness: W-RVT-MOVE-ORIGIN): a family instance's placement = 9 f64 rotation + 3 f64 origin
        // (rvt-rs research/partition_instance_transforms.rs, RE-87: the first such run within 0x1000 bytes); its origin is no box corner, so add it here
        if inst { if let Some(o) = instance_origin_at(body) {
            for a in 0..3 { if !items.contains_key(&(o + 8 * a)) { items.entry(o + 8 * a).or_default().insert(a); origin_added += 1; } }
        } }
        let bad = items.values().filter(|ax| ax.len() > 1 && ax.iter().map(|a| d[*a].to_bits()).collect::<BTreeSet<_>>().len() > 1).count();
        if bad > 0 { return Err(format!("ambiguous_offset: {bad} offsets claimed by two axes with different shifts")); }
        let l: Vec<(usize, usize)> = items.iter().map(|(o, ax)| (*o, *ax.iter().next().unwrap())).collect();
        for (_, a) in &l { cnt[*a] += 1; }
        per_rec.push(l);
    }
    let miss: Vec<&str> = (0..3).filter(|&a| d[a] != 0.0 && cnt[a] == 0).map(|a| ["x", "y", "z"][a]).collect();
    if !miss.is_empty() { return Err(format!("no_{}_coordinate_copies (position on that axis is not an absolute copy in the body: host-relative or parametric)", miss.join("_"))); }
    let part = doc.parts[tr[0].0].1;
    // the chain record's box (channel 101)
    let hb = doc.parts[hp].2.bytes();
    let mut body101 = hb[hpos + 12..hpos + 12 + hsize].to_vec();
    for k in 0..6 { put_f64(&mut body101, at + 8 * k, bb[k] + d[k % 3]); }
    let mut edits = vec![Edit { partition: part, channel: Some(101), owner: eid, size: hsize, body: body101 }];
    for (k, &(pi, p, s)) in tr.iter().enumerate() {
        let b = doc.parts[pi].2.bytes();
        let mut bd = b[p + 16..p + 16 + s].to_vec();
        for &(off, ax) in &per_rec[k] { let v = f64le(&bd, off); put_f64(&mut bd, off, v + d[ax]); }
        edits.push(Edit { partition: part, channel: None, owner: eid, size: s, body: bd });
    }
    let detail = json!({ "records": tr.len(), "offsets_per_record": per_rec.iter().map(|l| l.len()).collect::<Vec<_>>(), "copies_xyz": cnt, "origin_copies": origin_added, "points_left_with_neighbours": left_with_neighbours, "d_ft": d });
    Ok(Plan { edits, streams: vec![], detail, guesses: vec![103, 102] })
}

/// w_rvt_retype.py: the type id of an instance sits in the body of its records; every 8-byte occurrence of the old id is replaced.
pub fn plan_retype(doc: &Doc, eid: u64, newt: i64, expect: Option<i64>) -> Result<Plan, String> {
    let Some(t) = doc.els.iter().find(|e| e.id == eid) else { return Err("element_or_type_not_read".into()) };
    let Some(oldt) = t.type_id else { return Err("element_or_type_not_read".into()) };
    if let Some(x) = expect { if x != oldt { return Err(format!("expect_mismatch:type (the file holds type {oldt}, the change file expected {x})")); } }
    if newt == oldt { return Err("unchanged: the element already has that type".into()); }
    let same: BTreeSet<i64> = doc.els.iter().filter(|e| e.class == t.class).filter_map(|e| e.type_id).collect();
    if !same.contains(&newt) { return Err("new_type_is_not_a_type_of_that_class (a type id no element of that class uses would dangle; no creation)".into()); }
    let key = (oldt as u64).to_le_bytes();
    let (mut edits, mut tot) = (Vec::new(), 0usize);
    let mut frs = Vec::new();
    for (pi, (_, _, b)) in doc.parts.iter().enumerate() { for (ch, p, s) in frames(b.bytes(), eid) { if ch == 102 && s > 200 { frs.push((pi, p, s)); } } }
    for (pi, p, s) in frs {
        let b = doc.parts[pi].2.bytes();
        let mut bd = b[p + 16..p + 16 + s].to_vec();
        let hits: Vec<usize> = (0..bd.len().saturating_sub(8)).filter(|&q| bd[q..q + 8] == key).collect();
        if hits.is_empty() { continue; }
        tot += hits.len();
        for q in hits { bd[q..q + 8].copy_from_slice(&(newt as u64).to_le_bytes()); }
        edits.push(Edit { partition: doc.parts[pi].1, channel: None, owner: eid, size: s, body: bd });
    }
    if edits.is_empty() { return Err("old_type_id_not_found_in_the_body".into()); }
    let detail = json!({ "class": t.class, "old_type": oldt, "new_type": newt, "records_holding_the_old_type_id": edits.len(), "occurrences": tot });
    Ok(Plan { edits, streams: vec![], detail, guesses: vec![102, 103] })
}

/// w_rvt_delete.py: drop the element's row from Global/ElemTable ([u16 class][u32 count][count x 40-byte rows, u64 id at row + 20][tail]).
pub fn plan_delete(doc: &Doc, eid: u64) -> Result<Plan, String> {
    let Some(d) = doc.elemtable.as_ref() else { return Err("elemtable_unread".into()) };
    if d.len() < 6 { return Err("elemtable_layout".into()); }
    let cnt = u32le(d, 2) as usize;
    const RL: usize = 40;
    if 6 + cnt * RL > d.len() { return Err("elemtable_layout".into()); }
    let ids: Vec<u64> = (0..cnt).map(|k| u64le(d, 6 + k * RL + 20)).collect();
    if ids.windows(2).any(|w| w[0] >= w[1]) { return Err("elemtable_layout (rows not strictly increasing)".into()); }
    let Some(k) = ids.iter().position(|&i| i == eid) else { return Err("not_in_elemtable".into()) };
    let deps = doc.els.iter().filter(|e| e.id != eid && e.host == Some(eid as i64)).count();
    if deps > 0 { return Err(format!("hosted_by_target:{deps} (they would dangle; delete them first or choose a leaf element)")); }
    let mut nd = Vec::with_capacity(d.len() - RL);
    nd.extend_from_slice(&d[..6 + k * RL]);
    nd.extend_from_slice(&d[6 + (k + 1) * RL..]);
    nd[2..6].copy_from_slice(&((cnt - 1) as u32).to_le_bytes());
    let detail = json!({ "elemtable_rows": cnt, "row": k, "tail_bytes": d.len() - 6 - cnt * RL });
    Ok(Plan { edits: vec![], streams: vec![("Global/ElemTable".into(), nd)], detail, guesses: vec![] })
}

/// Tag (Revit ElementId) -> (GlobalId, IFC class in capitals) of the rooted entities that carry it in the reader's IFC (the same rule as twin::tag_ids).
pub fn tag_gids(ifc: &str) -> HashMap<u64, Vec<(String, String)>> {
    let mut m: HashMap<u64, Vec<(String, String)>> = HashMap::new();
    for line in ifc.lines() {
        let l = line.trim_end();
        let Some(rest) = l.strip_prefix('#') else { continue };
        let Some(eq) = rest.find('=') else { continue };
        let body = rest[eq + 1..].trim_start();
        let Some(body) = body.strip_prefix("IFC") else { continue };
        let Some(p) = body.find('(') else { continue };
        let Some(inner) = body[p + 1..].strip_suffix(");") else { continue };
        if inner.len() < 25 || !inner.starts_with('\'') || &inner[23..25] != "'," { continue; }
        let gid = &inner[1..23];
        let a = crate::twin::args(&inner[25..]);
        if a.len() >= 7 {
            let t = a[6];
            if t.len() >= 3 && t.starts_with('\'') && t.ends_with('\'') {
                if let Ok(v) = t[1..t.len() - 1].parse::<u64>() { m.entry(v).or_default().push((gid.to_string(), format!("IFC{}", &body[..p]))); }
            }
        }
    }
    m
}

#[cfg(test)]
mod tests {
    use super::*;
    // frames(): a 102-style item and a 101-style item of one owner are found, a stray id is not
    #[test]
    fn frames_rule() {
        let mut b = vec![0u8; 8];
        let body102 = vec![7u8; 20];
        b.extend_from_slice(&42u64.to_le_bytes()); b.extend_from_slice(&0u32.to_le_bytes()); b.extend_from_slice(&(20u32).to_le_bytes()); b.extend_from_slice(&body102); b.extend_from_slice(&(20u32).to_le_bytes());
        b.extend_from_slice(&42u64.to_le_bytes()); b.extend_from_slice(&[1, 2, 3]);
        let f = frames(&b, 42);
        assert_eq!(f, vec![(102, 8, 20)]);
    }
    // wall_points(): along X, 10 ft long, 1 ft thick: its window's corner and its cutter move with it; a neighbour's corner 3 ft off the face does not
    #[test]
    fn wall_points_rule() {
        let bb = [100.0, 50.0, 20.0, 110.0, 51.0, 30.0];
        let pts = [[100.0, 50.0, 20.0], [110.0, 51.0, 20.0], [104.0, 51.0, 23.5], [104.0, 45.0, 20.0], [98.5, 50.5, 20.0], [104.0, 54.0, 20.0], [120.0, 50.5, 20.0], [110.0, 50.0, 20.0], [100.0, 51.0, 20.0]];
        let mut body = vec![0u8; 5];   // out of step with 8 on purpose
        for v in pts.iter().flatten() { body.extend_from_slice(&f64::to_le_bytes(*v)); }
        let found = find_tuples(&body, &bb);
        let own: Vec<usize> = wall_points(&body, &bb, 0, &found).iter().map(|(o, _)| (o - 5) / 24).collect();
        assert_eq!(own, vec![0, 1, 2, 3, 4, 7, 8]);
        assert!(!find_tuples(&body, &bb).iter().any(|(o, _)| (o - 5) / 24 == 2), "the window corner is what the older rule leaves behind");
    }
    // wall_runs_along(): along X, along Y (stated with rounding), slanted, no length
    #[test]
    fn wall_direction_rule() {
        assert_eq!(wall_runs_along(&[48.0, 81.00000000000007, 75.0, 81.0]), Some(0));
        assert_eq!(wall_runs_along(&[48.0, 81.0, 48.0, 60.0]), Some(1));
        assert_eq!(wall_runs_along(&[48.0, 81.0, 75.0, 81.5]), None);
        assert_eq!(wall_runs_along(&[48.0, 81.0, 48.0, 81.0]), None);
    }
    // hosted_by(): a wall's door and what the door hosts, once each; another wall's window is not in it; a loop of hosts ends
    #[test]
    fn hosted_rule() {
        let el = |id: u64, host: Option<i64>| El { id, class: "Door".into(), type_id: None, host, axis: None, run: None, bbox: None, links: vec![], at: None };
        let doc = Doc { parts: vec![], els: vec![el(1, None), el(2, Some(1)), el(3, Some(2)), el(4, Some(9)), el(9, None), el(20, Some(21)), el(21, Some(20))], elemtable: None, route: Default::default(), coverings: Default::default() };
        assert_eq!(hosted_by(&doc, 1), vec![2, 3]);
        assert_eq!(hosted_by(&doc, 4), Vec::<u64>::new());
        assert_eq!(hosted_by(&doc, 20), vec![21]);
    }
    // find_tuples(): a wall whose base is at height 0 near the project's origin: the empty (zero) bytes of its record are not points of it
    #[test]
    fn zeros_near_the_origin_are_not_points() {
        let bb = [-4.0, -0.5, 0.0, 6.0, 0.5, 10.0];
        let mut body = vec![0u8; 64];
        for v in [6.0f64, 0.5, 0.0] { body.extend_from_slice(&v.to_le_bytes()); }   // its own corner, the only point
        body.extend_from_slice(&[0u8; 64]);
        let t = find_tuples(&body, &bb);
        assert!(t.contains(&(64, true)));
        assert_eq!(t.iter().filter(|(o, _)| *o != 64).count(), 0, "zero bytes taken for points: {t:?}");
    }
    // run_points(): a pipe slanted in plan: both ends (no box corner), the zero of its line off the pipe, its heights above the level; not a fitting's point past its
    // end, not a direction, not the "radius, not-a-number, 0" that the family-instance rule took for an origin
    #[test]
    fn run_points_rule() {
        let (a, b) = ([100.0, 50.0, 20.0], [103.0, 54.0, 20.0]);   // 5 ft long, direction (0.6, 0.8, 0)
        let run = Run { ends: [a, b], above: [8.0, 8.5], size: 0.2, joined: vec![], height: 0.2, diameters: vec![0.2], tapped: false };
        let bb = [99.92, 49.94, 19.9, 103.08, 54.06, 20.1];
        let mut body = vec![0u8; 3];   // out of step with 8 on purpose
        let v = [100.0, 50.0, 20.0, /*3*/ 103.0, 54.0, 20.0, /*6*/ 2.0, 7.0, 98.8, 48.4, 20.0, /*11*/ 0.6, 0.8, 0.0, /*14*/ 106.0, 58.0, 20.0, /*17*/ 0.1, f64::NAN, 0.0, /*20*/ 8.0, 8.5, /*22*/ 1.0, /*23*/ 8.0, 9.0];
        for x in v { body.extend_from_slice(&x.to_le_bytes()); }
        let (pts, seen) = run_points(&body, &bb, &run);
        let got: Vec<(usize, usize)> = pts.iter().map(|(o, ax)| { assert_eq!(ax.len(), 1); ((o - 3) / 8, *ax.iter().next().unwrap()) }).collect();
        assert_eq!(got, vec![(0, 0), (1, 1), (2, 2), (3, 0), (4, 1), (5, 2), (8, 0), (9, 1), (10, 2), (20, 2), (21, 2)]);
        assert_eq!(seen, [true, true]);
        let old: BTreeSet<usize> = find_tuples(&body, &[99.92, 49.94, 19.9, 103.08, 54.06, 20.1]).iter().map(|(o, _)| (o - 3) / 8).collect();
        assert!(old.contains(&14), "a fitting's point past the pipe's end is what the older rule would have moved too");
    }
    // stretch_points(): a vertical pipe whose low end is AT its level (a height of 0, which any empty number beside the other height would pass for): the heights are
    // taken at their first place in the data record only; the line's parameter at the moved end; a point on the moved end; the far ring of the solid, either way
    #[test]
    fn stretch_rule() {
        let (a, b) = ([100.0, 50.0, 20.0], [100.0, 50.0, 25.0]);
        let run = Run { ends: [a, b], above: [0.0, 5.0], size: 0.3, joined: vec![], height: 0.3, diameters: vec![0.3], tapped: false };
        let bb = [99.85, 49.85, 20.0, 100.15, 50.15, 25.0];
        let put = |v: &[f64]| v.iter().flat_map(|x| x.to_le_bytes()).collect::<Vec<u8>>();
        // heights 0 5 | then a later 5 0 that is no height | line t0 t1 origin | the two ends
        let data = put(&[0.0, 5.0, 7.0, 0.0, 5.0, 3.0, 8.0, 100.0, 50.0, 17.0, 100.0, 50.0, 20.0, 100.0, 50.0, 25.0]);
        let mut lines = 0;
        let ch = stretch_points(&data, &bb, "Pipe", &run, 2, 1, -2.0, &mut lines).unwrap();
        let got: Vec<(usize, f64)> = ch.iter().map(|(o, v)| (o / 8, *v)).collect();
        assert_eq!(lines, 1);
        assert_eq!(got, vec![(1, 3.0), (6, 6.0), (15, 23.0)], "the moved end's height (5 to 3, at its first place), t1 (8 to 6), the moved end's z");
        let solid = put(&[-5.0, 9.0, 5.0]);
        let mut n = 0;
        let ch = stretch_points(&solid, &bb, "Pipe", &run, 2, 1, -2.0, &mut n).unwrap();
        assert_eq!(ch.into_iter().map(|(o, v)| (o / 8, v)).collect::<Vec<_>>(), vec![(0, -3.0), (2, 3.0)], "shortened: the length gets SHORTER with either sign");
        assert!(along(&run, 0).is_err() && along(&run, 2) == Ok((1, 5.0)));
    }
    // find_tuples(): (x, y, z) at the box centre is a copy with z; a lone x is not
    #[test]
    fn tuples_rule() {
        let bb = [0.0, 0.0, 0.0, 2.0, 4.0, 6.0];
        let mut body = Vec::new();
        for v in [9.0f64, 1.0, 2.0, 3.0, 1.0, 9.0, 9.0] { body.extend_from_slice(&v.to_le_bytes()); }
        let t = find_tuples(&body, &bb);
        assert!(t.contains(&(8, true)));
        assert!(!t.iter().any(|(o, _)| *o == 32));
    }
}
