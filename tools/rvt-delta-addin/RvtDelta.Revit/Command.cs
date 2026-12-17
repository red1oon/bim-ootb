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
