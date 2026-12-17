// ⚠ DO NOT REMOVE — §RVT-ROUNDTRIP-B B8. Witness: W-RVTDELTA-REVIT. Read the result file after every run. Copyright (c) 2025-2026 Redhuan D. Oon · MIT
// Ribbon-less External Command: Add-Ins > External Tools > "BIM OOTB Apply Change File". Applies ONE <model>.rvtdelta.json to the OPEN model, writes
// <file>.result.json beside it. Refuses cloud and workshared models (owner 2026-12-16: we do not touch a user's cloud). The user saves the model themselves.
using System;
using System.IO;
using Autodesk.Revit.Attributes;
using Autodesk.Revit.DB;
using Autodesk.Revit.UI;
using RvtDelta.Core;

namespace RvtDelta.Revit
{
    [Transaction(TransactionMode.Manual)]
    public sealed class ApplyChangeFile : IExternalCommand
    {
        public Result Execute(ExternalCommandData data, ref string message, ElementSet elements)
        {
            var doc = data.Application.ActiveUIDocument?.Document;
            if (doc == null) { message = "Open a model first."; return Result.Failed; }
            if (doc.IsModelInCloud || doc.IsWorkshared) { TaskDialog.Show("BIM OOTB", "This model is a cloud or workshared model. Use a standalone local copy (Save As)."); return Result.Cancelled; }
            var dlg = new Microsoft.Win32.OpenFileDialog { Filter = "BIM OOTB change file (*.rvtdelta.json)|*.rvtdelta.json|JSON|*.json", Title = "Choose the change file" };
            if (dlg.ShowDialog() != true) return Result.Cancelled;
            var bytes = File.ReadAllBytes(dlg.FileName);
            var res = Applier.Apply(bytes, new RevitModel(doc), s => System.Diagnostics.Trace.WriteLine(s));
            var outPath = dlg.FileName + ".result.json"; File.WriteAllText(outPath, res.ToJson());
            TaskDialog.Show("BIM OOTB", res.Refused != null ? "Refused: " + res.Refused : $"Applied {res.Applied} of {res.Ops.Count}. Result: {outPath}\nSave the model yourself when you are happy.");
            return res.Refused != null ? Result.Cancelled : Result.Succeeded;
        }
    }
}

namespace RvtDelta.Revit
{
    // SelfTest: builds a change file FROM THE OPEN MODEL'S OWN STATE and applies it through the whole Core path, so one run exercises id mapping,
    // frame fit, Revit's move / delete and the result file with no hand-made file. Ids are those of the public sample (00_original_untouched).
    [Transaction(TransactionMode.Manual)]
    public sealed class SelfTest : IExternalCommand
    {
        public Result Execute(ExternalCommandData data, ref string message, ElementSet elements)
        {
            var doc = data.Application.ActiveUIDocument?.Document; if (doc == null) return Result.Failed;
            if (doc.IsModelInCloud || doc.IsWorkshared) { TaskDialog.Show("BIM OOTB", "Cloud / workshared model: refused."); return Result.Cancelled; }
            var m = new RevitModel(doc);
            long[] refIds = { 20386, 20392, 20393, 20395 }; long moveId = 20381, delId = 20394;
            var refs = new System.Text.Json.Nodes.JsonArray();
            foreach (var id in refIds) { var f = m.Find(id); if (f?.BoxCentreM != null) refs.Add(new System.Text.Json.Nodes.JsonObject { ["element_id"] = id, ["global_id"] = f.ExportId, ["location_m"] = new System.Text.Json.Nodes.JsonArray(f.BoxCentreM[0], f.BoxCentreM[1], f.BoxCentreM[2]) }); }
            System.Text.Json.Nodes.JsonObject Op(string kind, long id, object? val)
            {
                var f = m.Find(id) ?? throw new InvalidOperationException("element " + id + " not in this model");
                var o = new System.Text.Json.Nodes.JsonObject { ["kind"] = kind, ["target"] = new System.Text.Json.Nodes.JsonObject { ["element_id"] = id, ["global_id"] = f.ExportId, ["category"] = f.Category },
                    ["expect"] = new System.Text.Json.Nodes.JsonObject { ["location_m"] = new System.Text.Json.Nodes.JsonArray(f.BoxCentreM![0], f.BoxCentreM[1], f.BoxCentreM[2]), ["tolerance_m"] = 0.05 } };
                if (kind == "move") o["value"] = new System.Text.Json.Nodes.JsonObject { ["dx"] = 0.6096, ["dy"] = 0.0, ["dz"] = 0.0 };   // 2 ft = 0.6096 m along +X
                return o;
            }
            var delta = new System.Text.Json.Nodes.JsonObject { ["format"] = "bimootb.rvtdelta", ["version"] = 1,
                ["source"] = new System.Text.Json.Nodes.JsonObject { ["document_guid"] = m.DocumentGuid, ["document_increments"] = m.DocumentIncrements },
                ["frame"] = new System.Text.Json.Nodes.JsonObject { ["refs"] = refs }, ["ops"] = new System.Text.Json.Nodes.JsonArray(Op("move", moveId, null), Op("delete", delId, null)),
                ["not_applied_here"] = new System.Text.Json.Nodes.JsonArray() };
            var bytes = System.Text.Encoding.UTF8.GetBytes(delta.ToJsonString());
            Directory.CreateDirectory(ProbeDump.OutDir); var p = Path.Combine(ProbeDump.OutDir, "selftest.rvtdelta.json"); File.WriteAllBytes(p, bytes);
            var res = Applier.Apply(bytes, m, s => System.Diagnostics.Trace.WriteLine(s)); File.WriteAllText(p + ".result.json", res.ToJson());
            ProbeDump.Write(doc, "after_selftest");
            TaskDialog.Show("BIM OOTB", res.Refused != null ? "Refused: " + res.Refused : $"Self-test: applied {res.Applied} of {res.Ops.Count}. Now File > Save As the name your brief says.");
            return Result.Succeeded;
        }
    }
}
