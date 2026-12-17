// ⚠ DO NOT REMOVE — §RVT-ROUNDTRIP-B B8 Probe. Witness: W-RVTDELTA-REVIT. Copyright (c) 2025-2026 Redhuan D. Oon · MIT
// What Revit ITSELF holds for an opened file, read through its public API, written as JSON next to nothing else: C:\RvtTest\final\probe\<file>.probe.json
// Runs automatically when ANY document opens (no clicks), and on demand (DumpNow). Read-only: never changes the model.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Nodes;
using Autodesk.Revit.Attributes;
using Autodesk.Revit.DB;
using Autodesk.Revit.UI;

namespace RvtDelta.Revit
{
    public static class ProbeDump
    {
        public const string OutDir = @"C:\RvtTest\final\probe";
        static JsonNode Xyz(XYZ? p) => p == null ? JsonValue.Create<string?>(null)! : new JsonArray(p.X, p.Y, p.Z);   // feet, Revit internal units
        public static string Write(Document doc, string tag)
        {
            Directory.CreateDirectory(OutDir);
            var v = Document.GetDocumentVersion(doc);
            var cats = new List<BuiltInCategory> { BuiltInCategory.OST_Columns, BuiltInCategory.OST_StructuralColumns, BuiltInCategory.OST_Walls, BuiltInCategory.OST_Doors, BuiltInCategory.OST_Windows };
            var els = new FilteredElementCollector(doc).WherePasses(new ElementMulticategoryFilter(cats)).WhereElementIsNotElementType().ToElements();
            var arr = new JsonArray();
            foreach (var e in els)
            {
                var o = new JsonObject { ["id"] = e.Id.Value, ["unique_id"] = e.UniqueId, ["category"] = e.Category?.Name, ["class"] = e.GetType().Name,
                    ["type"] = doc.GetElement(e.GetTypeId())?.Name, ["level_id"] = e.LevelId?.Value, ["mark"] = e.get_Parameter(BuiltInParameter.ALL_MODEL_MARK)?.AsString() };
                if (e.Location is LocationPoint lp) { o["loc_kind"] = "point"; o["loc_ft"] = Xyz(lp.Point); o["rotation_rad"] = lp.Rotation; }
                else if (e.Location is LocationCurve lc) { o["loc_kind"] = "curve"; o["loc_ft"] = new JsonArray(Xyz(lc.Curve.GetEndPoint(0)), Xyz(lc.Curve.GetEndPoint(1))); }
                var bb = e.get_BoundingBox(null); if (bb != null) { o["bbox_min_ft"] = Xyz(bb.Min); o["bbox_max_ft"] = Xyz(bb.Max); }
                foreach (var (name, bip) in new[] { ("base_offset", BuiltInParameter.FAMILY_BASE_LEVEL_OFFSET_PARAM), ("wall_base_offset", BuiltInParameter.WALL_BASE_OFFSET), ("top_offset", BuiltInParameter.FAMILY_TOP_LEVEL_OFFSET_PARAM), ("elevation", BuiltInParameter.INSTANCE_ELEVATION_PARAM) })
                { var p = e.get_Parameter(bip); if (p != null && p.StorageType == StorageType.Double) o[name] = p.AsDouble(); }
                if (e is FamilyInstance fi) { o["host_id"] = fi.Host?.Id.Value; o["facing_ft"] = Xyz(fi.FacingOrientation); o["hand_ft"] = Xyz(fi.HandOrientation); o["mirrored"] = fi.Mirrored; }
                arr.Add(o);
            }
            var root = new JsonObject { ["format"] = "bimootb.revit.probe", ["tag"] = tag, ["file"] = doc.PathName, ["title"] = doc.Title, ["revit"] = doc.Application.VersionNumber + " " + doc.Application.VersionBuild,
                ["document_guid"] = v.VersionGUID.ToString(), ["number_of_saves"] = v.NumberOfSaves, ["units"] = "feet", ["count"] = arr.Count, ["elements"] = arr };
            var name2 = (string.IsNullOrEmpty(doc.PathName) ? doc.Title : Path.GetFileName(doc.PathName)) + "." + tag + ".probe.json";
            var path = Path.Combine(OutDir, name2); File.WriteAllText(path, root.ToJsonString(new JsonSerializerOptions { WriteIndented = false })); return path;
        }
    }

    public sealed class ProbeApp : IExternalApplication
    {
        public Result OnStartup(UIControlledApplication app)
        {
            app.ControlledApplication.DocumentOpened += (s, e) => { try { ProbeDump.Write(e.Document, "opened"); } catch (Exception ex) { File.AppendAllText(Path.Combine(Path.GetTempPath(), "rvtdelta_probe_error.txt"), ex + "\n"); } };
            return Result.Succeeded;
        }
        public Result OnShutdown(UIControlledApplication app) => Result.Succeeded;
    }

    [Transaction(TransactionMode.Manual)]
    public sealed class DumpNow : IExternalCommand
    {
        public Result Execute(ExternalCommandData data, ref string message, ElementSet elements)
        {
            var doc = data.Application.ActiveUIDocument?.Document; if (doc == null) return Result.Failed;
            TaskDialog.Show("BIM OOTB", "Wrote " + ProbeDump.Write(doc, "now")); return Result.Succeeded;
        }
    }
}
