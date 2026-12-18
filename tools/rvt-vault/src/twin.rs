// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/RVT_LANE.md §RVT-BIG-TWIN (Witness: W-RVT-BIG-TWIN). Read the § log after every run.
// ISSUE: on the instrument route (every .rvt over 100 MB, so every 1 GB model) the page got the IFC only: the SQLite building DB had the
//        ElementId tags but none of the Revit Mark / Comments values the tab route carries (pset RvtSavedParameters), and the page had no
//        file identity (release, document GUID, workshared / cloud flags). The twin (file / DB / op-log / change file) could not agree.
// WHAT:  POST /v1/convert-twin. ONE open of the bytes: identity, the unchanged scaffold IFC, the IFC's ElementIds (the same rule as the
//        page's rvt_saved_params.js tagsOf), their saved instance Mark / Comments (the same reader call as the tab's `savedParameters`),
//        and the SHA-256 of the bytes. The page injects the values with its EXISTING inject(): no second injector.
//        Answer = 4-byte big-endian JSON length + {elements, release_read, asked, meta, source_sha256, diag} + the IFC text.
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};

use rvt::RevitFile;
use rvt::ifc::step_writer::{StepOptions, write_step_to};
use rvt::ifc::{ExportOptions, ExportQualityMode, run_export_with_limits_and_control};
use rvt::control::WalkerControl;
use rvt::reader::OpenLimits;
use rvt::research::native_document::NATIVE_RELEASES;
use rvt::research::native_element_parameters;

// Revit built-in ids the page keeps (rvt_worker.js KEEP): Mark, Comments
const KEEP: [i64; 2] = [-1001203, -1010106];

// split a STEP argument list at depth 0, quotes respected (rvt_saved_params.js args)
pub(crate) fn args(rest: &str) -> Vec<&str> {
    let (mut out, mut d, mut q, mut start) = (Vec::new(), 0i32, false, 0usize);
    for (i, c) in rest.char_indices() {
        if q { if c == '\'' { q = false; } continue; }
        match c { '\'' => q = true, '(' => d += 1, ')' => d -= 1, ',' if d == 0 => { out.push(&rest[start..i]); start = i + 1; } _ => {} }
    }
    out.push(&rest[start..]);
    out
}

// tagsOf: every `#N= IFCX('<22-char gid>',…);` line whose 7th argument is a quoted whole number (an IfcElement's Tag = Revit ElementId)
pub fn tag_ids(ifc: &str) -> BTreeSet<u64> {
    let mut ids = BTreeSet::new();
    for line in ifc.lines() {
        let l = line.trim_end();
        let Some(rest) = l.strip_prefix('#') else { continue };
        let Some(eq) = rest.find('=') else { continue };
        if !rest[..eq].bytes().all(|b| b.is_ascii_digit()) || eq == 0 { continue; }
        let body = rest[eq + 1..].trim_start();
        let Some(body) = body.strip_prefix("IFC") else { continue };
        let Some(p) = body.find('(') else { continue };
        if p == 0 || !body[..p].bytes().all(|b| b.is_ascii_uppercase()) { continue; }
        let Some(inner) = body[p + 1..].strip_suffix(");") else { continue };
        if inner.len() < 25 || !inner.starts_with('\'') || &inner[23..25] != "'," { continue; }
        if !inner[1..23].bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'$') { continue; }
        let tail = &inner[25..];
        if !tail.contains('\'') { continue; }
        let a = args(tail);
        if a.len() >= 7 {
            let t = a[6];
            if t.len() >= 3 && t.starts_with('\'') && t.ends_with('\'') {
                let n = &t[1..t.len() - 1];
                let digits = n.strip_prefix('-').unwrap_or(n);
                if !digits.is_empty() && digits.bytes().all(|b| b.is_ascii_digit()) {
                    if let Ok(v) = n.parse::<i64>() { if v >= 0 { ids.insert(v as u64); } }
                }
            }
        }
    }
    ids
}

pub fn convert_twin(bytes: Vec<u8>) -> Result<(Value, String), String> {
    crate::progress::phase("hashing");
    let sha = crate::apply::hex(&bytes);
    crate::progress::phase("reading");
    let md = rvt::metadata::read_metadata_from(std::io::Cursor::new(&bytes[..])).map_err(|e| e.to_string())?;
    let mut rf = RevitFile::open_bytes_with_limits(bytes, OpenLimits::default()).map_err(|e| e.to_string())?;
    let options = ExportOptions::default().with_mode(ExportQualityMode::Scaffold);
    let control = WalkerControl::new().with_progress(|e| crate::progress::stage(e.stage.as_str(), e.done, e.total));
    let run = run_export_with_limits_and_control(&mut rf, &options, rvt::walker::WalkerLimits::default(), &control).map_err(|e| e.to_string())?;
    crate::progress::phase("writing-ifc");
    let mut out = Vec::new();
    write_step_to(&run.model, &StepOptions::default(), &mut out).map_err(|e| e.to_string())?;
    let diag = format!("warnings={} partial={}", run.diagnostics.warnings.len(), run.diagnostics.is_partial());
    drop(run);
    let ifc = String::from_utf8(out).map_err(|e| e.to_string())?;
    crate::progress::phase("revit-parameters");
    let ids = tag_ids(&ifc);
    let release = rf.layout_release().map_err(|e| e.to_string())?;
    let release_read = NATIVE_RELEASES.contains(&release);
    let mut els: BTreeMap<String, Vec<Value>> = BTreeMap::new();
    let (mut mark, mut comments) = (0usize, 0usize);
    if release_read {
        let read = native_element_parameters::read(&mut rf, &ids).map_err(|e| format!("{e:#}"))?;
        for (id, ps) in read.elements.iter() {
            let keep: Vec<Value> = ps.iter()
                .filter(|p| KEEP.contains(&p.parameter_id) && matches!(p.level, native_element_parameters::ParameterLevel::Instance))
                .map(|p| json!({ "parameter_id": p.parameter_id, "level": "instance", "value": serde_json::to_value(&p.value).unwrap_or(Value::Null) }))
                .collect();
            for p in &keep {
                let v = &p["value"];
                if v.is_null() || v.as_str() == Some("") { continue; }
                if p["parameter_id"] == KEEP[0] { mark += 1 } else { comments += 1 }
            }
            if !keep.is_empty() { els.insert(id.to_string(), keep); }
        }
    }
    let j = json!({
        "elements": els, "release_read": release_read, "asked": ids.len(), "source_sha256": sha, "diag": diag,
        "meta": { "revit": md.revit_version, "document_guid": md.document_guid, "document_increments": md.document_increments,
                  "worksharing": md.worksharing, "workshared": md.workshared, "single_user_cloud_model": md.single_user_cloud_model },
        "counts": { "mark": mark, "comments": comments }
    });
    Ok((j, ifc))
}

#[cfg(test)]
mod tests {
    use super::*;
    // W-RVT-BIG-TWIN B4 (unit half): the Rust port of tagsOf reads the same Tags the page's regex reads, and nothing else
    #[test]
    fn tags_rule() {
        let ifc = "#10= IFCWALL('0abcdefghijklmnopqrstu',#2,'W',$,'x',#5,#6,'20898',.STANDARD.);\n\
                   #11= IFCDOOR('1abcdefghijklmnopqrstu',#2,'D, a',$,$,#5,#6,'-3',$);\n\
                   #12= IFCSPACE('2abcdefghijklmnopqrstu',#2,'R',$,$,#5,#6,'L1',.ELEMENT.);\n\
                   #13= IFCWINDOW('3abcdefghijklmnopqrstu',#2,'Wi',$,$,#5,#6,'93',1.,2.);\n\
                   #14= IFCCARTESIANPOINT((0.,0.,0.));\n";
        let v: Vec<u64> = tag_ids(ifc).into_iter().collect();
        assert_eq!(v, vec![93, 20898]);   // '-3' is a whole number but not an id the reader takes; 'L1' is not a number
    }
}
