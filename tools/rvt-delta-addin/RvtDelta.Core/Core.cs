// ⚠ DO NOT REMOVE — §RVT-ROUNDTRIP-B B7 (bim-compiler prompts/MODELLER_MASTER.md). Witness: W-RVTDELTA-CORE. Read the log after every run.
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// RvtDelta.Core — applies a BIM OOTB change file (<model>.rvtdelta.json, written by modeller/rvt_delta.js) to a model, with NO Revit reference:
// the Revit add-in (RvtDelta.Revit, built only where Revit is installed) supplies IModel. Every decision lives here so it is tested on Linux.
// Rules (B2 / B2a / B2b / B7): refuse the whole file when it is malformed, when the model was saved since it was read, when this file was already
// applied, or when the frame cannot be established; per op, find ONLY by ElementId, then require ExportId == global_id and the category, then a
// sanity location check in the fitted frame. Never a lookup by anything else, never a create in place of a failed update.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace RvtDelta.Core
{
    public sealed class Found
    {
        public string ExportId = "";       // the GlobalId Revit's exporter gives the element (ExportUtils.GetExportId)
        public string? Category;           // Revit category name
        public double[]? BoxCentreM;       // bounding-box centre, metres, model coordinates
    }

    public interface IModel
    {
        string? DocumentGuid { get; }
        long? DocumentIncrements { get; }
        Found? Find(long elementId);
        void Move(long elementId, double dxM, double dyM, double dzM);
        void Delete(long elementId);
        bool HasApplied(string deltaSha256);
        void MarkApplied(string deltaSha256);
        void Begin(string label);          // one transaction per op
        void Commit();
        void Rollback();
    }

    public sealed class OpResult
    {
        public int Index; public string Kind = ""; public long ElementId; public string GlobalId = "";
        public string Status = "";          // applied | skipped | failed
        public string? Reason; public double? GapM;
    }

    public sealed class ApplyResult
    {
        public string DeltaSha256 = "";
        public string? Refused;             // whole-file refusal reason, null when ops were tried
        public double[]? FrameShiftM; public double? FrameResidualM; public int FrameRefsUsed;
        public List<OpResult> Ops = new();
        public int Applied => Ops.Count(o => o.Status == "applied");
        public string Line => Refused != null
            ? $"§RVTDELTA_APPLY refused={Refused} sha={DeltaSha256[..12]}"
            : $"§RVTDELTA_APPLY ops={Ops.Count} applied={Applied} skipped={Ops.Count(o => o.Status == "skipped")} failed={Ops.Count(o => o.Status == "failed")} " +
              $"frame_refs={FrameRefsUsed} shift=({string.Join(",", (FrameShiftM ?? new double[3]).Select(v => v.ToString("F4")))}) residual_m={FrameResidualM:F5} sha={DeltaSha256[..12]}";

        public string ToJson()
        {
            var o = new JsonObject
            {
                ["format"] = "bimootb.rvtdelta.result", ["version"] = 1, ["delta_sha256"] = DeltaSha256, ["refused"] = Refused,
                ["frame"] = new JsonObject { ["shift_m"] = FrameShiftM == null ? null : new JsonArray(FrameShiftM.Select(v => (JsonNode)v).ToArray()), ["residual_m"] = FrameResidualM, ["refs_used"] = FrameRefsUsed },
                ["ops"] = new JsonArray(Ops.Select(r => (JsonNode)new JsonObject { ["index"] = r.Index, ["kind"] = r.Kind, ["element_id"] = r.ElementId, ["global_id"] = r.GlobalId, ["status"] = r.Status, ["reason"] = r.Reason, ["gap_m"] = r.GapM }).ToArray())
            };
            return o.ToJsonString(new JsonSerializerOptions { WriteIndented = true });
        }
    }

    public static class Applier
    {
        public const string Format = "bimootb.rvtdelta";
        public const double FrameResidualMaxM = 0.1;   // B7.2
        public const int FrameRefsMin = 3;

        public static string Sha256Hex(byte[] b) => Convert.ToHexString(SHA256.HashData(b)).ToLowerInvariant();

        // Validate the B1 shape (same rules as rvt_delta.js validate()). Returns the problems, empty when fine.
        public static List<string> Validate(JsonNode? d)
        {
            var e = new List<string>();
            if (d == null) { e.Add("json"); return e; }
            if ((string?)d["format"] != Format) e.Add("format");
            if (d["version"]?.GetValue<int>() != 1) e.Add("version");
            if (d["ops"] is not JsonArray ops) { e.Add("ops"); return e; }
            if (d["not_applied_here"] is not JsonArray) e.Add("not_applied_here");
            if (d["frame"]?["refs"] is not JsonArray) e.Add("frame.refs");
            for (int i = 0; i < ops.Count; i++)
            {
                var x = ops[i]!; var k = (string?)x["kind"];
                if (k != "move" && k != "delete") e.Add($"ops[{i}].kind");
                if (x["target"]?["element_id"] is not JsonValue ev || !ev.TryGetValue<long>(out _)) e.Add($"ops[{i}].target.element_id");
                var g = (string?)x["target"]?["global_id"]; if (g == null || g.Length != 22) e.Add($"ops[{i}].target.global_id");
                if (x["expect"] == null) e.Add($"ops[{i}].expect");
                if (k == "move" && new[] { "dx", "dy", "dz" }.Any(c => x["value"]?[c] is not JsonValue)) e.Add($"ops[{i}].value");
            }
            return e;
        }

        static double[]? Vec(JsonNode? n) => n is JsonArray a && a.Count == 3 ? a.Select(v => v!.GetValue<double>()).ToArray() : null;
        static double Median(IEnumerable<double> xs) { var s = xs.OrderBy(v => v).ToArray(); int m = s.Length / 2; return s.Length % 2 == 1 ? s[m] : (s[m - 1] + s[m]) / 2; }
        static double Dist(double[] a, double[] b) => Math.Sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));

        public static ApplyResult Apply(byte[] deltaBytes, IModel m, Action<string>? log = null)
        {
            log ??= _ => { };
            var r = new ApplyResult { DeltaSha256 = Sha256Hex(deltaBytes) };
            JsonNode? d;
            try { d = JsonNode.Parse(deltaBytes); } catch (JsonException) { d = null; }
            var bad = Validate(d);
            if (bad.Count > 0) { r.Refused = "invalid:" + string.Join(",", bad); log(r.Line); return r; }
            // B7.1 whole-file guards
            var src = d!["source"];
            string? dg = (string?)src?["document_guid"]; long? di = src?["document_increments"] is JsonValue iv && iv.TryGetValue<long>(out var ii) ? ii : null;
            if (dg == null) { r.Refused = "no_document_version"; log(r.Line); return r; }
            if (!string.Equals(dg, m.DocumentGuid, StringComparison.OrdinalIgnoreCase) || di != m.DocumentIncrements)
            { r.Refused = $"file_saved_since_read(file={dg}/{di} model={m.DocumentGuid}/{m.DocumentIncrements})"; log(r.Line); return r; }
            if (m.HasApplied(r.DeltaSha256)) { r.Refused = "already_applied"; log(r.Line); return r; }
            // B7.2 frame: median shift from the refs found by ElementId whose ExportId matches
            var shifts = new List<double[]>();
            foreach (var x in (JsonArray)d["frame"]!["refs"]!)
            {
                var f = m.Find(x!["element_id"]!.GetValue<long>()); var loc = Vec(x["location_m"]);
                if (f?.BoxCentreM == null || loc == null || f.ExportId != (string?)x["global_id"]) continue;
                shifts.Add(new[] { f.BoxCentreM[0] - loc[0], f.BoxCentreM[1] - loc[1], f.BoxCentreM[2] - loc[2] });
            }
            r.FrameRefsUsed = shifts.Count;
            if (shifts.Count < FrameRefsMin) { r.Refused = $"frame_not_established(refs={shifts.Count})"; log(r.Line); return r; }
            var sh = new[] { Median(shifts.Select(s => s[0])), Median(shifts.Select(s => s[1])), Median(shifts.Select(s => s[2])) };
            r.FrameShiftM = sh; r.FrameResidualM = Median(shifts.Select(s => Dist(s, sh)));
            if (r.FrameResidualM > FrameResidualMaxM) { r.Refused = $"frame_not_established(residual_m={r.FrameResidualM:F4})"; log(r.Line); return r; }
            // B7.3 per op
            var ops = (JsonArray)d["ops"]!;
            for (int i = 0; i < ops.Count; i++)
            {
                var x = ops[i]!; var t = x["target"]!;
                var o = new OpResult { Index = i, Kind = (string)x["kind"]!, ElementId = t["element_id"]!.GetValue<long>(), GlobalId = (string)t["global_id"]! };
                r.Ops.Add(o);
                var f = m.Find(o.ElementId);
                if (f == null) { o.Status = "skipped"; o.Reason = "missing"; continue; }
                if (f.ExportId != o.GlobalId) { o.Status = "skipped"; o.Reason = "id_mismatch"; continue; }
                var cat = (string?)t["category"];
                if (cat != null && f.Category != null && !string.Equals(cat, f.Category, StringComparison.OrdinalIgnoreCase)) { o.Status = "skipped"; o.Reason = "category_mismatch"; continue; }
                var exp = Vec(x["expect"]?["location_m"]); var tol = x["expect"]?["tolerance_m"]?.GetValue<double>() ?? FrameResidualMaxM;
                if (exp != null && f.BoxCentreM != null)
                {
                    o.GapM = Dist(f.BoxCentreM, new[] { exp[0] + sh[0], exp[1] + sh[1], exp[2] + sh[2] });
                    if (o.GapM > tol) { o.Status = "skipped"; o.Reason = "expect_mismatch"; continue; }
                }
                m.Begin($"BIM OOTB {o.Kind} #{i}");
                try
                {
                    if (o.Kind == "move") { var v = x["value"]!; m.Move(o.ElementId, v["dx"]!.GetValue<double>(), v["dy"]!.GetValue<double>(), v["dz"]!.GetValue<double>()); }
                    else m.Delete(o.ElementId);
                    m.Commit(); o.Status = "applied";
                }
                catch (Exception ex) { m.Rollback(); o.Status = "failed"; o.Reason = ex.Message; }
            }
            if (r.Applied > 0) m.MarkApplied(r.DeltaSha256);
            log(r.Line);
            return r;
        }
    }
}
