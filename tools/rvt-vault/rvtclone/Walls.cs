// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-WALL-SIZE, the instrument's SPEC (Witnesses: W-RVT-WALL-PLAN, W-RVT-WALL-SIZE). Read the log after EVERY run.
// ISSUE: a wall's height is stated in some hundred places of its three records; only the file's own schema says which number is which.
// WHAT:  for the asked walls: their records 101 (header), 102 (element), 103 (geometry), each field by class and field name with its byte offset; for every wall joined to one of them: its 102;
//   every level's height (as its bits: a printed number can lose its last digit). One JSON object a line. Nothing of the .rvt is written. tools/rvt-vault/src/geom.rs (wall_map) reads it.
// Credit: RvtIO (MIT, IOExtend / mahach666): its schema reader and WideBlockWalker do the reading; the field names are its own.
// An element saved in several increments has older copies in older partitions: the copy in the HIGHEST partition is read, and `route` says which one the increment table confirms.
using System.Buffers.Binary;
using System.Text.Json;
using OpenMcdf;
using RvtIO.Parsing;
using RvtIO.Writing;

static class WallRecords
{
    const string All = WideBlockWalker.AllItemsKeyPrefix;
    sealed record Copy(int Part, byte[] Body, int Older);

    static object?[] Cap(WideBlockWalker.Capture c) => new object?[] { c.QueueIndex, c.Key.StartsWith(All) ? c.Key[All.Length..] : c.Key,
        c.Kind switch { WideBlockWalker.CaptureKind.Integer => c.IsElementId ? "id" : "i", WideBlockWalker.CaptureKind.Real => "r", WideBlockWalker.CaptureKind.Text => "t", _ => "p" },
        c.ValueOffset, c.Kind == WideBlockWalker.CaptureKind.Real ? (double.IsFinite(c.Real) ? c.Real : null) : c.Kind == WideBlockWalker.CaptureKind.Text ? c.Text : c.Integer, c.QueuePosition };

    static int TagOf(byte[] body) => BinaryPrimitives.ReadUInt16LittleEndian(body);

    public static int Dump(string path, string outPath, string which)
    {
        using var fs = new FileStream(Path.GetFullPath(path), FileMode.Open, FileAccess.Read, FileShare.Read);
        using var root = RootStorage.Open(fs, StorageModeFlags.LeaveOpen);
        try
        {
            var schema = TfSchemaReader.Read(root) ?? throw new InvalidDataException("no schema (Formats/Latest)");
            var formats = new FormatsSchema(schema);
            int idWidth = ElemTableLayout.IdWidth(formats) ?? throw new InvalidDataException("element id width unknown");
            var tags = PartitionFraming.TagsOf(formats) ?? throw new InvalidDataException("partition framing tags unknown");
            var rows = ElemTableLayout.TryParse(PagedGzipStream.Read(root, "Global", "ElemTable") ?? throw new InvalidDataException("no element table"), formats) ?? throw new InvalidDataException("element table not read");
            var lastMod = new Dictionary<long, int?>(); foreach (var r in rows) lastMod[r.Id] = r.LastModificationDate;
            var increments = PagedGzipStream.Read(root, "Global", "DocumentIncrementTable") is { } inc ? DocumentIncrementTable.TryParse(inc, formats, out _) : null;
            int? RouteOf(long id) => increments is { } t && lastMod.GetValueOrDefault(id) is int ep ? DocumentIncrementTable.Route(t, ep) : null;
            var walker = new WideBlockWalker(schema, (c, f) => All + c.Name + "." + f.Name, []);
            // every wall's 102, every level, every basic wall type's id; the 101 and 103 of the walls are taken in a second pass, when it is known whose they must be
            var el = new Dictionary<long, Copy>(); var levels = new Dictionary<long, Copy>(); var cls = new Dictionary<long, (int Part, string Name)>();
            ParameterWriter.ScanPartitions(root, tags, idWidth, (part, r) =>
            {
                if (r.Block != 0 || r.Channel != 102 || r.Body.Length < 2) return;
                long o = (long)r.Owner; int tag = BinaryPrimitives.ReadUInt16LittleEndian(r.Body.Span);
                bool had = cls.TryGetValue(o, out var seen);
                int older = el.TryGetValue(o, out var w) ? w.Older + 1 : 0;
                if (had && seen.Part >= part) { if (w != null) el[o] = w with { Older = older }; return; }
                string name = walker.Class(tag)?.Name ?? "?"; cls[o] = (part, name);
                if (walker.IsA(tag, "VWall")) el[o] = new Copy(part, r.Body.ToArray(), older); else el.Remove(o);
                if (name == "Level") levels[o] = new Copy(part, r.Body.ToArray(), 0); else levels.Remove(o);
            }, new ParameterWriter.Pending());

            var asked = which == "all" ? el.Keys.ToHashSet() : which.Split(',', StringSplitOptions.RemoveEmptyEntries).Select(long.Parse).ToHashSet();
            var walks = new Dictionary<long, WideBlockWalker.Walk>(); var basic = new HashSet<long>(); var names = new Dictionary<long, HashSet<long>>();
            foreach (var (id, c) in el)
            {
                var w = walks[id] = walker.Run(c.Body, 0, c.Body.Length, TagOf(c.Body));
                long type = w.Captures.Where(x => x.QueueIndex == -1 && x.Key == All + "VWall.m_WallAttributesId").Select(x => x.Integer).FirstOrDefault(-1);
                var q = w.Queue.Select(x => walker.Class(x)?.Name ?? "?").ToArray(); int drv = Array.IndexOf(q, "VWallDriver");
                var crv = drv < 0 ? null : w.Captures.Where(x => x.QueueIndex == drv && x.Key == All + "CurveDriver.m_pCrv").Select(x => x.QueuePosition >= 0 && x.QueuePosition < q.Length ? q[x.QueuePosition] : "?").FirstOrDefault();
                if (cls.TryGetValue(type, out var t) && t.Name == "BasicWallType" && crv == "GLine") basic.Add(id);
                names[id] = w.Captures.Where(x => x.Kind == WideBlockWalker.CaptureKind.Integer && x.Integer != id && el.ContainsKey(x.Integer)).Select(x => x.Integer).ToHashSet();
            }
            var send = new SortedSet<long>(asked.Where(el.ContainsKey));
            foreach (var (id, to) in names) { if (asked.Contains(id)) send.UnionWith(to); else if (to.Overlaps(asked)) send.Add(id); }
            var rest = new Dictionary<(long, int), Copy>();
            ParameterWriter.ScanPartitions(root, tags, idWidth, (part, r) =>
            {
                long o = (long)r.Owner;
                if (r.Block != 0 || (r.Channel != 101 && r.Channel != 103) || r.Body.Length < 2 || !asked.Contains(o) || !basic.Contains(o)) return;
                int older = rest.TryGetValue((o, r.Channel), out var was) ? was.Older + 1 : 0;
                rest[(o, r.Channel)] = was == null || part > was.Part ? new Copy(part, r.Body.ToArray(), older) : was with { Older = older };
            }, new ParameterWriter.Pending());

            using var outp = new StreamWriter(File.Create(outPath));
            foreach (var (id, c) in levels)
            {
                var z = walker.Run(c.Body, 0, c.Body.Length, TagOf(c.Body)).Captures.Where(x => x.Key == All + "Plane.m_origin@2" && x.Kind == WideBlockWalker.CaptureKind.Real).Select(x => (double?)x.Real).FirstOrDefault();
                outp.WriteLine(JsonSerializer.Serialize(new { k = "level", id, z, zbits = z is { } v ? BitConverter.DoubleToInt64Bits(v) : (long?)null }));
            }
            int inexact = 0, joined = 0;
            foreach (long id in send)
            {
                object Row(Copy c, int ch)
                {
                    var w = walker.Run(c.Body, 0, c.Body.Length, TagOf(c.Body), traceArchiveReferences: ch == 103);
                    if (!w.Exact) inexact++;
                    return new { part = c.Part, n = c.Body.Length, exact = w.Exact, q = w.Queue.Select(x => walker.Class(x)?.Name ?? "?").ToArray(), caps = w.Captures.Select(Cap).ToArray(), b64 = Convert.ToBase64String(c.Body) };
                }
                Copy e = el[id], h = rest.GetValueOrDefault((id, 101))!, g = rest.GetValueOrDefault((id, 103))!;
                bool b = basic.Contains(id); if (!asked.Contains(id)) joined++;
                outp.WriteLine(JsonSerializer.Serialize(new { k = "wall", id, intable = lastMod.ContainsKey(id), copies = Math.Max(e.Older, Math.Max(h?.Older ?? 0, g?.Older ?? 0)) + 1, cur = e.Part, route = RouteOf(id),
                    r101 = b && h != null ? Row(h, 101) : null, r102 = b ? Row(e, 102) : null, r103 = b && g != null ? Row(g, 103) : null }));
            }
            Console.WriteLine($"§RVTCLONE walls asked={(which == "all" ? el.Count : asked.Count)} sent={send.Count} joined_only={joined} levels={levels.Count} basic={basic.Count} of {el.Count} records_not_to_their_last_byte={inexact}");
            return 0;
        }
        catch (Exception ex) { Console.WriteLine($"§RVTCLONE refused walls {ex.GetType().Name}: {ex.Message}"); return 5; }
    }
}
