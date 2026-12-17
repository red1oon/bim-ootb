// ⚠ DO NOT REMOVE — §RVT-ROUNDTRIP-B B8 (bim-compiler prompts/RVT_LANE.md). Witness: W-RVTDELTA-REVIT (needs Revit; not run on Linux). Read the journal after every run.
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT
// IModel over Revit's PUBLIC API only (ordinary add-in use, owner decision 6c). No decision lives here: RvtDelta.Core decides, this class only asks and acts.
using System;
using System.Collections.Generic;
using System.Linq;
using Autodesk.Revit.DB;
using Autodesk.Revit.DB.ExtensibleStorage;
using RvtDelta.Core;

namespace RvtDelta.Revit
{
    public sealed class RevitModel : IModel
    {
        const double FtPerM = 1.0 / 0.3048;
        static readonly Guid SchemaGuid = new("5d1b9a1e-4f7a-4c0e-9b53-2a6f0c7e8d31");
        readonly Document doc; Transaction? tx;
        public RevitModel(Document d) { doc = d; }

        public string? DocumentGuid { get { var v = Document.GetDocumentVersion(doc); return v.VersionGUID.ToString(); } }
        public long? DocumentIncrements { get { return Document.GetDocumentVersion(doc).NumberOfSaves; } }

        public Found? Find(long elementId)
        {
            var e = doc.GetElement(new ElementId(elementId)); if (e == null) return null;
            var f = new Found { Category = e.Category?.Name };
            try { f.ExportId = IfcGuid.FromGuid(ExportUtils.GetExportId(doc, e.Id)); } catch { f.ExportId = ""; }
            var bb = e.get_BoundingBox(null);
            if (bb != null) f.BoxCentreM = new[] { (bb.Min.X + bb.Max.X) / 2 / FtPerM, (bb.Min.Y + bb.Max.Y) / 2 / FtPerM, (bb.Min.Z + bb.Max.Z) / 2 / FtPerM };
            return f;
        }

        public void Move(long elementId, double dxM, double dyM, double dzM)
        {
            var v = new XYZ(dxM * FtPerM, dyM * FtPerM, dzM * FtPerM);
            ElementTransformUtils.MoveElement(doc, new ElementId(elementId), v);   // Revit regenerates; hosted elements follow Revit's own rules
        }
        public void Delete(long elementId)
        {
            var gone = doc.Delete(new ElementId(elementId));
            if (gone == null || gone.Count == 0) throw new InvalidOperationException("Revit deleted nothing");
        }

        // applied-file memory: ExtensibleStorage on ProjectInformation (travels with the model, so a second run on the same model is refused)
        Schema GetSchema()
        {
            var s = Schema.Lookup(SchemaGuid); if (s != null) return s;
            var b = new SchemaBuilder(SchemaGuid); b.SetSchemaName("BimOotbRvtDelta"); b.SetReadAccessLevel(AccessLevel.Public); b.SetWriteAccessLevel(AccessLevel.Public);
            b.AddArrayField("applied", typeof(string)); return b.Finish();
        }
        public bool HasApplied(string sha)
        {
            var e = doc.ProjectInformation.GetEntity(GetSchema()); if (!e.IsValid()) return false;
            return e.Get<IList<string>>("applied").Contains(sha);
        }
        public void MarkApplied(string sha)
        {
            using var t = new Transaction(doc, "BIM OOTB mark applied"); t.Start();
            var s = GetSchema(); var e = doc.ProjectInformation.GetEntity(s);
            var list = e.IsValid() ? e.Get<IList<string>>("applied").ToList() : new List<string>();
            list.Add(sha); var n = new Entity(s); n.Set("applied", (IList<string>)list); doc.ProjectInformation.SetEntity(n); t.Commit();
        }

        public void Begin(string label) { tx = new Transaction(doc, label); tx.Start(); }
        public void Commit() { if (tx != null && tx.Commit() != TransactionStatus.Committed) throw new InvalidOperationException("Revit did not commit"); tx = null; }
        public void Rollback() { if (tx != null && tx.HasStarted()) tx.RollBack(); tx = null; }
    }
}
