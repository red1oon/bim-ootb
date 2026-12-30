// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — rvtmove (bim-ootb prompts/RVT_LANE.md §RVT-ONE-APPLY; first built for §RVT-PLACEMENT 2026-12-17). Read the log after EVERY run; exit 0 is not evidence.
// The instrument's container writer for move / retype / delete (tools/rvt-vault/src/geom.rs plans the bytes). Moved here from bim-compiler
// scripts/rvt_bridge/rvtmove/ (one copy). Credit: RvtIO (MIT, IOExtend / mahach666) does every byte of the container; this file only calls it.
// Applies record-body replacements through RvtIO's PUBLIC RvtWriter.Rewrite (no fork). SPEC.json: {"edits":[{"partition":46,"channel":102,"owner":20898,"block":0,"bodyFile":"/path/body.bin"}, ...]}
// SPEC.json may also carry "streams":[{"path":"Global/ElemTable","payloadFile":"..."}] = RvtPagedStreamEdit (the delete probe).
// usage: rvtmove SOURCE.rvt OUTPUT.rvt SPEC.json   (output in the SAME folder as the source: RvtIO refuses link-bearing files across folders)
using System.Text.Json;
using RvtIO;
if (args.Length != 3) { Console.Error.WriteLine("usage: rvtmove SOURCE.rvt OUTPUT.rvt SPEC.json"); return 2; }
var root = JsonDocument.Parse(File.ReadAllText(args[2])).RootElement; var spec = root.GetProperty("edits");
var streams = new List<RvtPagedStreamEdit>();
if (root.TryGetProperty("streams", out var st)) foreach (var e in st.EnumerateArray()) streams.Add(new RvtPagedStreamEdit(e.GetProperty("path").GetString()!, File.ReadAllBytes(e.GetProperty("payloadFile").GetString()!)));
var edits = new List<RvtPartitionRecordEdit>();
foreach (var e in spec.EnumerateArray())
    edits.Add(new RvtPartitionRecordEdit(e.GetProperty("partition").GetInt32(), e.GetProperty("channel").GetInt32(), e.GetProperty("owner").GetUInt64(),
        File.ReadAllBytes(e.GetProperty("bodyFile").GetString()!), e.TryGetProperty("block", out var b) ? b.GetInt32() : 0));
try
{
    var r = RvtWriter.Rewrite(args[0], args[1], new RvtWriteRequest { PartitionRecordEdits = edits, PagedStreamEdits = streams });
    Console.WriteLine($"§RVTMOVE ok edits={edits.Count} streams={streams.Count} output={Path.GetFileName(r.OutputPath)}");
    return 0;
}
catch (Exception ex) { Console.WriteLine($"§RVTMOVE refused {ex.GetType().Name}: {ex.Message}"); return 5; }
