// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — rvtrefs (bim-ootb prompts/RVT_LANE.md §RVT-CREATE-REFS). Read the log after EVERY run; exit 0 is not evidence.
// ISSUE: a cloned element (rvtclone) writes only its own records + its ElemTable row. Which OTHER records of a Revit-made file hold an
//   element's id (a host's insert list, a view list, a registry)? This tool reads; it writes no .rvt.
// Output (JSON lines on stdout):
//   {"t":"row",id,orig,created,modified,partition_id,owner}            one per ElemTable row
//   {"t":"rec",part,block,key,ch,owner,len}                            one per framed record (every block)
//   {"t":"ref",holder,part,block,ch,target,n}                          record of `holder` holds the id `target` n times (holder != target)
//   {"t":"gref",stream,target,n}                                       a Global stream holds the id n times
//   {"t":"ctl",holder|stream,target,n}                                 the same scan for CONTROL ids (not in ElemTable): the false-positive rate
// An id occurrence = idWidth little-endian bytes at ANY byte offset equal to the id. Ids below MIN_ID (default 1000) are not scanned (small
//   integers are everywhere). Control ids = ids absent from the table, between the table's rows, as many as targets asked (deterministic).
//   RVTREFS_DUMP_GLOBAL=<dir> also writes each decoded Global stream there (private files: a directory outside every repo)
// usage: rvtrefs FILE.rvt [MIN_ID]
using System.Buffers.Binary;
using System.Text.Json;
using OpenMcdf;
using RvtIO.Parsing;

if (args.Length < 1) { Console.Error.WriteLine("usage: rvtrefs FILE.rvt [MIN_ID]"); return 2; }
long minId = args.Length > 1 ? long.Parse(args[1]) : 1000;
var o = new StreamWriter(Console.OpenStandardOutput()) { AutoFlush = false };
void J(object x) => o.WriteLine(JsonSerializer.Serialize(x));
using var fs = new FileStream(Path.GetFullPath(args[0]), FileMode.Open, FileAccess.Read, FileShare.Read);
using var root = RootStorage.Open(fs, StorageModeFlags.LeaveOpen);
var formats = new FormatsSchema(TfSchemaReader.Read(root) ?? throw new InvalidDataException("no schema"));
int idWidth = ElemTableLayout.IdWidth(formats) ?? throw new InvalidDataException("id width");
var tags = PartitionFraming.TagsOf(formats) ?? throw new InvalidDataException("tags");
var global = root.OpenStorage("Global");
byte[] Stored(Storage st, string n) { using var s = st.OpenStream(n); var b = new byte[s.Length]; s.ReadExactly(b); return b; }
var rows = ElemTableLayout.TryParse(PagedGzipStream.Decompress(Stored(global, "ElemTable"))!, formats) ?? throw new InvalidDataException("ElemTable");
var targets = new HashSet<long>(); var control = new HashSet<long>();
foreach (var r in rows)
{
    if (!args.Contains("--latest")) J(new { t = "row", id = r.Id, orig = r.OriginalId, created = r.CreationDate, modified = r.LastModificationDate, partition_id = r.PartitionId, owner = r.OwningId });
    if (r.Id >= minId) targets.Add(r.Id);
}
// control ids: the first unused id after each row (while a gap exists), same magnitude as the targets
for (int i = 0; i + 1 < rows.Count && control.Count < targets.Count; i++)
    if (rows[i].Id >= minId && rows[i + 1].Id > rows[i].Id + 1) control.Add(rows[i].Id + 1);
Console.Error.WriteLine($"§RVTREFS file rows={rows.Count} targets={targets.Count} control={control.Count} id_width={idWidth} min_id={minId}");
// --latest: Global/Latest walked by RvtIO's schema walker (ADocument); every scalar keyed Class.Field. Prints, per key, how many captured
// values are element ids of this file; with WANT (a file of ids) also the keys that hold those ids. Counts only.
if (args.Contains("--latest"))
{
    byte[] lat = PagedGzipStream.Decompress(Stored(global, "Latest")) ?? throw new InvalidDataException("Latest");
    var sd = TfSchemaReader.Read(root)!;
    var walker = new WideBlockWalker(sd, (c, f) => WideBlockWalker.AllItemsKeyPrefix + c.Name + "." + f.Name, []);
    ushort docTag = (ushort)(formats.Get("ADocument")?.Id ?? throw new InvalidDataException("ADocument"));
    var walk = walker.Run(lat, 0, lat.Length - sizeof(int), docTag);
    Console.WriteLine($"§RVTREFS_LATEST walk exact={walk.Exact} error={walk.Error} captures={walk.Captures.Count} queue={walk.Queue.Count} bytes={lat.Length}");
    var want = new HashSet<long>(); int wi = Array.IndexOf(args, "--want");
    if (wi >= 0) foreach (var w in File.ReadAllText(args[wi + 1]).Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries)) want.Add(long.Parse(w));
    int ci = Array.IndexOf(args, "--captures");   // every integer capture as a JSON line (private output: ids)
    if (ci >= 0) using (var cw = new StreamWriter(args[ci + 1]))
        foreach (var c in walk.Captures) if (c.Kind == WideBlockWalker.CaptureKind.Integer)
            cw.WriteLine(JsonSerializer.Serialize(new { k = c.Key, off = c.ValueOffset, v = c.Integer, q = c.QueueIndex }));
    int ni = Array.IndexOf(args, "--near");
    if (ni >= 0) foreach (var q in args[ni + 1].Split(','))
    {
        int off = int.Parse(q); var before = walk.Captures.Where(c => c.ValueOffset <= off).OrderByDescending(c => c.ValueOffset).Take(4).Reverse();
        var after = walk.Captures.Where(c => c.ValueOffset > off).OrderBy(c => c.ValueOffset).Take(2);
        int qi = -1; for (int k = 0; k < walk.QueueStart.Count; k++) if (walk.QueueStart[k] <= off) qi = k;
        string cls = qi >= 0 ? walker.Class(walk.Queue[qi])?.Name ?? "?" : "?";
        Console.WriteLine($"§RVTREFS_NEAR off={off} in_object={cls} (queue {qi}, starts {(qi >= 0 ? walk.QueueStart[qi] : -1)}) before=[{string.Join(" | ", before.Select(c => $"{c.Key}@{c.ValueOffset}={c.Integer}"))}] after=[{string.Join(" | ", after.Select(c => $"{c.Key}@{c.ValueOffset}"))}]");
    }
    string Base(string k) { int a = k.IndexOf('@'); return a < 0 ? k : k[..a]; }
    var all = new Dictionary<string, (int n, HashSet<long> ids, int w)>();
    foreach (var c in walk.Captures)
    {
        if (c.Kind != WideBlockWalker.CaptureKind.Integer || !targets.Contains(c.Integer)) continue;
        string k = Base(c.Key); var cur = all.GetValueOrDefault(k, (0, new HashSet<long>(), 0));
        cur.Item2.Add(c.Integer); all[k] = (cur.Item1 + 1, cur.Item2, cur.Item3 + (want.Contains(c.Integer) ? 1 : 0));
    }
    foreach (var (k, v) in all.OrderByDescending(x => x.Value.n).Take(40))
        Console.WriteLine($"§RVTREFS_LATEST key={k} slots={v.n} distinct_ids={v.ids.Count} want_slots={v.w}");
    return 0;
}
Dictionary<long, int> Scan(ReadOnlySpan<byte> b, HashSet<long> set)
{
    var d = new Dictionary<long, int>();
    for (int i = 0; i + idWidth <= b.Length; i++)
    {
        long v = idWidth == 8 ? BinaryPrimitives.ReadInt64LittleEndian(b[i..]) : BinaryPrimitives.ReadInt32LittleEndian(b[i..]);
        if (v >= minId && set.Contains(v)) d[v] = d.GetValueOrDefault(v) + 1;
    }
    return d;
}
long recs = 0, refs = 0, ctl = 0, bytes = 0;
var parts = root.OpenStorage("Partitions");
foreach (var e in parts.EnumerateEntries().OrderBy(e => int.TryParse(e.Name, out int n) ? n : -1))
{
    if (e.Type != EntryType.Stream || !int.TryParse(e.Name, out int pn)) continue;
    if (!PartitionFraming.Walk(Stored(parts, e.Name), tags, idWidth, r =>
        {
            recs++; bytes += r.Body.Length;
            J(new { t = "rec", part = pn, block = r.Block, key = r.Key, ch = r.Channel, owner = r.Owner, len = r.Body.Length });
            foreach (var (id, n) in Scan(r.Body.Span, targets))
                if ((ulong)id != r.Owner) { refs++; J(new { t = "ref", holder = r.Owner, part = pn, block = r.Block, ch = r.Channel, target = id, n }); }
            foreach (var (id, n) in Scan(r.Body.Span, control)) { ctl++; J(new { t = "ctl", holder = r.Owner.ToString(), target = id, n }); }
        }, out string? fail, out _))
    { Console.Error.WriteLine($"§RVTREFS framing_fail part={e.Name} {fail}"); return 5; }
}
foreach (var e in global.EnumerateEntries())
{
    if (e.Type != EntryType.Stream) continue;
    var raw = Stored(global, e.Name); var dec = PagedGzipStream.Decompress(raw);
    if (dec is null) { Console.Error.WriteLine($"§RVTREFS global_not_decoded {e.Name} bytes={raw.Length}"); continue; }
    if (Environment.GetEnvironmentVariable("RVTREFS_DUMP_GLOBAL") is { Length: > 0 } dd) File.WriteAllBytes(Path.Combine(dd, e.Name + ".bin"), dec);
    var hits = Scan(dec, targets); var ch = Scan(dec, control);
    foreach (var (id, n) in hits) J(new { t = "gref", stream = e.Name, target = id, n });
    foreach (var (id, n) in ch) { ctl++; J(new { t = "ctl", holder = "Global/" + e.Name, target = id, n }); }
    Console.Error.WriteLine($"§RVTREFS global {e.Name} bytes={dec.Length} ids_held={hits.Count} control_held={ch.Count}");
}
o.Flush();
Console.Error.WriteLine($"§RVTREFS done records={recs} body_bytes={bytes} ref_edges={refs} control_edges={ctl}");
return 0;
