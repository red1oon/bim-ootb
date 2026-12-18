// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — tlsim: W-RVT-TIMELINER's harness (bim-ootb prompts/RVT_LANE.md §RVT-TIMELINER). Read the log after EVERY run.
// Loads a Timeliner exchange XML with NwcIO's OWN serializer, attaches it to the .nwc / .nwd opened by NwcIO, and prints NwcIO's per-node
// state (GetNodeStateAt) at each date. Only NwcIO's public API is called (MIT, IOExtend / mahach666); run it through rvtio_nonet.sh.
// usage: [TLSIM_NODES=nodes.txt] tlsim MODEL.nwc SCHEDULE.xml OUT.tsv DATE1 [DATE2 …]   (TLSIM_NODES: evaluate these nodes, attached or not)   (OUT.tsv: date \t node \t state; counts on stdout)
using System.Globalization;
using NwcIO;
using NwcIO.Model;
using NwcIO.Model.TimeLiner;
if (args.Length < 4) { Console.Error.WriteLine("usage: tlsim MODEL.nwc SCHEDULE.xml OUT.tsv DATE…"); return 2; }
var doc = NwcDocument.Open(args[0]);
var sched = NwcTimeLinerXmlSerializer.Load(args[1]);
doc.TimeLiner = sched;
var ids = new HashSet<int>(); void walk(NwcNode? n) { if (n == null) return; ids.Add(n.Id); foreach (var c in n.Children) walk(c); }
walk(doc.RootNode);
var all = sched.FlattenTasks().ToList(); var attached = all.SelectMany(t => t.AttachedNodeIds).Distinct().ToList();
var ask = Environment.GetEnvironmentVariable("TLSIM_NODES") is string nf && File.Exists(nf) ? File.ReadAllLines(nf).Where(l => l.Length > 0).Select(int.Parse).ToList() : attached;   // the nodes to evaluate (default: the attached ones)
Console.WriteLine($"§TLSIM_LOAD tasks={all.Count} top={sched.Tasks.Count} attached_nodes={attached.Count} nodes_in_model={ids.Count} attached_missing={attached.Count(a => !ids.Contains(a))} warnings={sched.Warnings.Count} start={sched.OverallStart:o} end={sched.OverallEnd:o}");
using var w = new StreamWriter(args[2]);
foreach (var ds in args.Skip(3))
{
    var d = DateTimeOffset.Parse(ds, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal);
    var c = new Dictionary<NwcTimeLinerSimulationState, int>();
    foreach (var n in ask) { var s = doc.TimeLiner.GetNodeStateAt(n, d); c[s] = c.GetValueOrDefault(s) + 1; w.WriteLine($"{ds}\t{n}\t{s}"); }
    Console.WriteLine($"§TLSIM_STATE date={ds} " + string.Join(" ", c.Select(kv => $"{kv.Key}={kv.Value}")));
}
return 0;
