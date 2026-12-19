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
// §RVT-CREATE-REFS (measured on 39 Revit-saved files: 67,116 instances of 326 instance-tracked categories, 0 top-level instances missing from
//   their category's set; the only misses are instances OWNED by another element): R1 the template must be top-level (ElemTable owner -1) and
//   ALONE (no other record names its id) or the clone is refused (--allow-named: study runs only, logged); R2 every id SET of Global/Latest
//   (walked by RvtIO's schema walker, ADocument) that holds the template id gets the new ids appended, by the splice RvtIO itself uses on this
//   stream for its warning registry, then the stream is re-walked and compared capture by capture. --no-latest skips R2 (the witness's RED).
// usage: rvtclone SOURCE.rvt OUTPUT.rvt TEMPLATE_ID [COUNT] [--allow-named] [--no-latest]   → prints §RVTCLONE lines; exit 0 ok, 5 refused
using System.Buffers.Binary;
using OpenMcdf;
using RvtIO.Parsing;
using RvtIO.Writing;

bool allowNamed = args.Contains("--allow-named"), noLatest = args.Contains("--no-latest");
args = args.Where(a => !a.StartsWith("--")).ToArray();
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
        var namedBy = new HashSet<ulong>();
        byte[] tplNeedle = new byte[idWidth];
        if (idWidth == 4) BinaryPrimitives.WriteInt32LittleEndian(tplNeedle, (int)tpl); else BinaryPrimitives.WriteInt64LittleEndian(tplNeedle, (long)tpl);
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
                    if (r.Owner != tpl && r.Body.Span.IndexOf(tplNeedle) >= 0) namedBy.Add(r.Owner);   // R1: another record names the template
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
        // R1 (§RVT-CREATE-REFS): top-level and ALONE
        Say($"§RVTCLONE r1 template_owner={trow.OwningId} named_by_other_records={namedBy.Count} named_allowed={(allowNamed ? 1 : 0)}");
        if (trow.OwningId != -1) return Refuse("template_owned (an element owned by another is not in its category's set in Revit's own files)");
        if (namedBy.Count > 0 && !allowNamed) return Refuse($"template_named_by_others n={namedBy.Count} (a host / group / view record lists it: the clone would need those lists too)");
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
        // R2 (§RVT-CREATE-REFS): the id sets of Global/Latest that hold the template
        if (!noLatest)
        {
            byte[] latestStored; using (var s = global.OpenStream("Latest")) { latestStored = new byte[s.Length]; s.ReadExactly(latestStored); }
            byte[] latest = PagedGzipStream.Decompress(latestStored) ?? throw new InvalidDataException("Latest not decodable");
            var walker = new WideBlockWalker(schemaDoc, (c, f) => WideBlockWalker.AllItemsKeyPrefix + c.Name + "." + f.Name, []);
            int docTag = formats.Get("ADocument")?.Id ?? throw new InvalidDataException("no ADocument class");
            List<(string Key, long V)> Ints(WideBlockWalker.Walk w) => w.Captures.Where(c => c.Kind == WideBlockWalker.CaptureKind.Integer).Select(c => (c.Key, c.Integer)).ToList();
            var walk = walker.Run(latest, 0, latest.Length - sizeof(int), docTag);
            if (!walk.Exact) return Refuse($"latest_walk_not_exact {walk.Error}");
            var caps = walk.Captures.Where(c => c.Kind == WideBlockWalker.CaptureKind.Integer).ToList();
            // id sets: a count capture "K#" then its n items "K@i", contiguous at the id width
            var touched = new List<(int CapIndex, int Offset, int N, string Key)>(); var inSet = new HashSet<int>();
            for (int i = 0; i < caps.Count; i++)
            {
                if (!caps[i].Key.EndsWith('#')) continue;
                string k = caps[i].Key[..^1]; int n = checked((int)caps[i].Integer); if (n <= 0 || i + n >= caps.Count) continue;
                bool isSet = Enumerable.Range(0, n).All(j => i + 1 + j < caps.Count && caps[i + 1 + j].Key.StartsWith(k + "@", StringComparison.Ordinal)
                    && caps[i + 1 + j].ValueOffset == caps[i].ValueOffset + sizeof(int) + j * idWidth);
                if (!isSet) continue;
                bool has = false; for (int j = 0; j < n; j++) if (caps[i + 1 + j].Integer == (long)tpl) { has = true; inSet.Add(i + 1 + j); }
                if (!has) continue;
                var ids = Enumerable.Range(0, n).Select(j => caps[i + 1 + j].Integer).ToArray();
                if (!ids.Zip(ids.Skip(1), (a, b) => a < b).All(x => x) || ids[^1] >= newIds[0]) return Refuse($"latest_set_not_sorted_below_new key={k}");
                touched.Add((i, caps[i].ValueOffset, n, k));
            }
            for (int i = 0; i < caps.Count; i++)
                if (caps[i].Integer == (long)tpl && !inSet.Contains(i) && !caps[i].Key.EndsWith('#')) return Refuse($"template_in_latest_scalar:{caps[i].Key}");
            int rawHits = Find(latest, Le((long)tpl)).Count;
            Say($"§RVTCLONE r2 latest_bytes={latest.Length} walk_exact=True id_sets_holding_template={touched.Count} keys=[{string.Join(",", touched.Select(t => t.Key.Replace(WideBlockWalker.AllItemsKeyPrefix, "") + ":" + t.N))}] raw_id_hits={rawHits}");
            if (rawHits != touched.Count) return Refuse($"template_in_latest_uncaptured raw={rawHits} sets={touched.Count} (the id sits somewhere the schema walk did not name)");
            if (touched.Count > 0)
            {
                byte[] nl = latest;
                foreach (var t in touched.OrderByDescending(t => t.Offset))
                {
                    int end = t.Offset + sizeof(int) + t.N * idWidth;   // append after the last item, then the count
                    nl = ParameterWriter.ReplaceValue(nl, end, 0, newIds.SelectMany(Le).ToArray());
                    BinaryPrimitives.WriteInt32LittleEndian(nl.AsSpan(t.Offset), t.N + count);
                }
                var walk2 = walker.Run(nl, 0, nl.Length - sizeof(int), docTag);
                if (!walk2.Exact) return Refuse($"latest_rewalk_not_exact {walk2.Error}");
                // expected capture sequence: the old one with each touched set's count + N and the new ids after its last item
                var exp = new List<(string, long)>(); var old = Ints(walk); var tAt = touched.ToDictionary(t => t.CapIndex);
                for (int i = 0; i < old.Count; i++)
                {
                    if (tAt.TryGetValue(i, out var t))
                    {
                        exp.Add((old[i].Key, t.N + count));
                        for (int j = 1; j <= t.N; j++) exp.Add(old[i + j]);
                        for (int k = 0; k < count; k++) exp.Add((t.Key + "@" + (t.N + k), newIds[k]));
                        i += t.N;
                    }
                    else exp.Add(old[i]);
                }
                bool same = exp.SequenceEqual(Ints(walk2));
                Say($"§RVTCLONE r2 latest_rewalk exact=True captures {old.Count}->{Ints(walk2).Count} as_expected={same} bytes {latest.Length}->{nl.Length}");
                if (!same) return Refuse("latest_rewalk_differs (a capture other than the touched sets changed)");
                replacements["Global/Latest"] = PagedStreamCodec.Reencode(latestStored, nl);
            }
        }
        else Say("§RVTCLONE r2 SKIPPED (--no-latest: the witness's RED case, not a product path)");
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
