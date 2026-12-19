// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — rvtclone (bim-ootb prompts/RVT_LANE.md §RVT-CREATE-COPY P1). Read the log after EVERY run; exit 0 is not evidence.
// ISSUE: the film's chapter-2 ending needs a NEW element in a COPY of a .rvt (owner decision 14). RvtIO adds elements itself (its warning
//   elements: Writing/WallOpeningWarnings.cs Stage + PartitionStreamEditor.Apply(additions)), but only internally. This tool does the same
//   steps for a CLONE of an existing instance, using RvtIO's own internal pieces as they are at the pin 14db78c (no fork, no patch, no
//   reflection): RvtIO grants internals to an assembly named "RvtIO.RootProbe" (src/RvtIO/RvtIO.csproj:30), which is this tool's name.
// Steps (each checked, any doubt = refuse, nothing written): (1) the template's three project records (block 0, channels 101/102/103) found by
//   RvtIO's framing walker in exactly ONE partition; (2) new id = the element table's id counter + 1 (must also exceed the last row and every
//   stored owner); (3) the three bodies copied, every aligned-or-not occurrence of the template id (id width) replaced by the new id, counted;
//   (4) the template's element-table row copied byte for byte, its id and original-id fields set to the new id, appended; row count + id
//   counter updated; the table RE-PARSED by RvtIO: rows = old rows + (new, new, template's dates / partition / owner) or refuse; (5) the
//   partition re-built by PartitionStreamEditor.Apply with the addition (RvtIO re-walks it and verifies); (6) the container written by
//   ContainerRewriter with the two stream replacements. Position = the template's (a move is a SEPARATE op, the instrument's move writer).
// Not done (measured later, not assumed): the Latest registry (RvtIO's warning-only step), DocumentIncrementTable / History.
// usage: rvtclone SOURCE.rvt OUTPUT.rvt TEMPLATE_ID [COUNT]   → prints §RVTCLONE lines; exit 0 ok, 5 refused
using System.Buffers.Binary;
using OpenMcdf;
using RvtIO.Parsing;
using RvtIO.Writing;

if (args.Length < 3) { Console.Error.WriteLine("usage: rvtclone SOURCE.rvt OUTPUT.rvt TEMPLATE_ID [COUNT]"); return 2; }
string src = Path.GetFullPath(args[0]), dst = Path.GetFullPath(args[1]);
ulong tpl = ulong.Parse(args[2]); int count = args.Length > 3 ? int.Parse(args[3]) : 1;
void Say(string s) => Console.WriteLine(s);
int Refuse(string why) { Say($"§RVTCLONE refused {why}"); return 5; }
try
{
    RvtIO.RvtContainerCheck.Verify(src);
    var replacements = new Dictionary<string, byte[]>(StringComparer.Ordinal);
    using (var fs = new FileStream(src, FileMode.Open, FileAccess.Read, FileShare.Read))
    using (var root = RootStorage.Open(fs, StorageModeFlags.LeaveOpen))
    {
        var schemaDoc = TfSchemaReader.Read(root) ?? throw new InvalidDataException("no schema (Formats/Latest)");
        var formats = new FormatsSchema(schemaDoc);
        int idWidth = ElemTableLayout.IdWidth(formats) ?? throw new InvalidDataException("element id width unknown");
        var tags = PartitionFraming.TagsOf(formats) ?? throw new InvalidDataException("partition framing tags unknown");
        // (1) the template's project records, every partition walked by RvtIO's own framing
        var parts = root.OpenStorage("Partitions");
        var hits = new List<(string Name, int Partition, PartitionFraming.Record Rec, byte[] Body)>();
        ulong highestOwner = 0;
        foreach (var e in parts.EnumerateEntries())
        {
            if (e.Type != EntryType.Stream || !int.TryParse(e.Name, out int pn)) continue;
            using var s = parts.OpenStream(e.Name);
            var stored = new byte[s.Length]; s.ReadExactly(stored);
            ulong term = idWidth == 8 ? ulong.MaxValue : uint.MaxValue;
            if (!PartitionFraming.Walk(stored, tags, idWidth, r =>
                {
                    if (r.Block == 0 && r.Owner != term && r.Owner > highestOwner) highestOwner = r.Owner;
                    if (r.Block == 0 && r.Owner == tpl) hits.Add((e.Name, pn, r, r.Body.ToArray()));
                }, out string? fail, out _))
                return Refuse($"framing:{e.Name}:{fail}");
        }
        var byCh = hits.GroupBy(h => h.Rec.Channel).ToDictionary(g => g.Key, g => g.ToList());
        Say($"§RVTCLONE template id={tpl} records={hits.Count} partitions={string.Join(",", hits.Select(h => h.Partition).Distinct())} channels={string.Join(",", hits.Select(h => h.Rec.Channel))} id_width={idWidth}");
        if (hits.Count != 3 || hits.Select(h => h.Partition).Distinct().Count() != 1 || !new[] { 101, 102, 103 }.All(c => byCh.TryGetValue(c, out var l) && l.Count == 1))
            return Refuse("template_records: need exactly one 101/102/103 record each, in one partition (the clone copies them)");
        int partition = hits[0].Partition; string partName = hits[0].Name;
        // (2) the element table
        var global = root.OpenStorage("Global");
        byte[] tableStored; using (var s = global.OpenStream("ElemTable")) { tableStored = new byte[s.Length]; s.ReadExactly(tableStored); }
        byte[] table = PagedGzipStream.Decompress(tableStored) ?? throw new InvalidDataException("ElemTable not decodable");
        var rows = ElemTableLayout.TryParse(table, formats) ?? throw new InvalidDataException("ElemTable not parsed");
        int rowLen = ElemTableLayout.RowLength(formats) ?? throw new InvalidDataException("row length unknown");
        int rowsEnd = checked(ElemTableLayout.HeaderLength + rows.Count * rowLen);
        int ctrOff = idWidth == 4 ? 11 : 12;   // the IdentifierSource tail, as WallOpeningWarnings.ReadIdentifierCounter reads it
        var tail = table.AsSpan(rowsEnd);
        if (tail.Length != ctrOff + idWidth + 4 || BinaryPrimitives.ReadUInt32LittleEndian(tail) != 0 || BinaryPrimitives.ReadUInt32LittleEndian(tail[4..]) != uint.MaxValue)
            return Refuse($"id_counter_layout tail={tail.Length}");
        long lastId = idWidth == 4 ? BinaryPrimitives.ReadInt32LittleEndian(tail[ctrOff..]) : BinaryPrimitives.ReadInt64LittleEndian(tail[ctrOff..]);
        int ti = rows.FindIndex(r => r.Id == (long)tpl);
        if (ti < 0) return Refuse("template_not_in_ElemTable");
        var trow = rows[ti];
        Say($"§RVTCLONE elemtable rows={rows.Count} row_len={rowLen} last_row={rows[^1].Id} id_counter={lastId} highest_owner={highestOwner} template_row=(orig {trow.OriginalId}, created {trow.CreationDate}, partition_id {trow.PartitionId}, owner {trow.OwningId}, modified {trow.LastModificationDate})");
        if (lastId < rows[^1].Id || (ulong)lastId < highestOwner) return Refuse("id_counter_behind (the counter is not the highest id)");
        byte[] tplRow = table.AsSpan(ElemTableLayout.HeaderLength + ti * rowLen, rowLen).ToArray();
        byte[] Le(long v) { var b = new byte[idWidth]; if (idWidth == 4) BinaryPrimitives.WriteInt32LittleEndian(b, (int)v); else BinaryPrimitives.WriteInt64LittleEndian(b, v); return b; }
        List<int> Find(byte[] hay, byte[] needle) { var o = new List<int>(); for (int i = 0; i + needle.Length <= hay.Length; i++) if (hay.AsSpan(i, needle.Length).SequenceEqual(needle)) o.Add(i); return o; }
        var idOffs = Find(tplRow, Le(trow.Id)).Concat(trow.OriginalId != trow.Id ? Find(tplRow, Le(trow.OriginalId)) : []).Distinct().ToList();
        var newRows = new List<byte[]>(); var additions = new List<PartitionOwnerAddition>(); var newIds = new List<long>();
        for (int k = 0; k < count; k++)
        {
            long nid = lastId + 1 + k; newIds.Add(nid);
            var row = (byte[])tplRow.Clone(); foreach (int o in idOffs) Le(nid).CopyTo(row, o); newRows.Add(row);
            // (3) the bodies: the template id -> the new id
            var bodies = new byte[3][]; var swaps = new int[3];
            for (int c = 0; c < 3; c++)
            {
                var b = (byte[])byCh[101 + c][0].Body.Clone();
                var offs = Find(b, Le((long)tpl)); foreach (int o in offs) Le(nid).CopyTo(b, o); swaps[c] = offs.Count; bodies[c] = b;
            }
            Say($"§RVTCLONE clone k={k} new_id={nid} row_id_fields={idOffs.Count} body_bytes=[{string.Join(",", bodies.Select(b => b.Length))}] id_swaps_101_102_103=[{string.Join(",", swaps)}]");
            additions.Add(new PartitionOwnerAddition(partition, (ulong)nid, bodies));
        }
        // (4) the new table: rows appended, count + counter updated, re-parsed by RvtIO
        var nt = new List<byte>(table.AsSpan(0, rowsEnd).ToArray()); foreach (var r in newRows) nt.AddRange(r); nt.AddRange(tail.ToArray());
        byte[] newTable = nt.ToArray();
        BinaryPrimitives.WriteInt32LittleEndian(newTable.AsSpan(2), rows.Count + count);
        Le(newIds[^1]).CopyTo(newTable, rowsEnd + count * rowLen + ctrOff);
        var check = ElemTableLayout.TryParse(newTable, formats);
        bool tableOk = check is not null && check.Count == rows.Count + count && check.Take(rows.Count).SequenceEqual(rows)
            && check.Skip(rows.Count).Select((r, k) => r == trow with { Id = newIds[k], OriginalId = newIds[k] }).All(x => x);
        Say($"§RVTCLONE elemtable_reparse ok={tableOk} rows={check?.Count}");
        if (!tableOk) return Refuse("elemtable_reparse (the appended row did not parse as the template's with the new id)");
        replacements["Global/ElemTable"] = PagedStreamCodec.Reencode(tableStored, newTable);
        // (5) the partition, rebuilt and verified by RvtIO
        byte[] partStored; using (var s = parts.OpenStream(partName)) { partStored = new byte[s.Length]; s.ReadExactly(partStored); }
        replacements["Partitions/" + partName] = PartitionStreamEditor.Apply(partStored, tags, idWidth, [], additions, null);
        Say($"§RVTCLONE partition {partName} bytes {partStored.Length}->{replacements["Partitions/" + partName].Length}");
    }
    // (6) the container
    var res = ContainerRewriter.Rewrite(src, dst, replacements);
    Say($"§RVTCLONE ok output={Path.GetFileName(dst)} replaced={replacements.Count}");
    return 0;
}
catch (Exception ex) { return Refuse($"{ex.GetType().Name}: {ex.Message}"); }
