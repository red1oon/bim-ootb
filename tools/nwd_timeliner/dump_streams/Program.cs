// R4 dump tool (private build copy; not part of NwcIO). Dumps decompressed dbCache streams by name suffix.
using NwcIO.Internal.Container;
using NwcIO.Internal.Parsing;
if (args[0]=="--tree") return Tree.Run(args[1], args[2]);
var path = args[0]; var outDir = args[1]; var wanted = args.Skip(2).ToArray();
Directory.CreateDirectory(outDir);
using var fs = File.OpenRead(path);
var c = NwcContainerReader.Read(fs, 1L<<30, 8L<<30);
var s1 = c.Streams.Where(s => s.SectionIndex == 1).ToList();
Console.WriteLine($"§R4_DUMP streams={c.Streams.Count} section1_streams={s1.Count}");
if (!DbCacheParser.TryParse(s1[0].Data, out var dir, out var err)) { Console.Error.WriteLine("§R4_DUMP FAIL " + err); return 2; }
var cat = new List<string>();
foreach (var e in dir!.Entries) cat.Add($"{e.Name}\tflags={e.Flags}\toff={e.Offset}\tlen={e.Length}\textra={e.Extra}");
File.WriteAllLines(Path.Combine(outDir, "_catalog.txt"), cat);
int n = 0;
foreach (var e in dir.Entries) {
  var leaf = e.Name[(e.Name.LastIndexOf('\\')+1)..];
  if (!wanted.Contains(leaf)) continue;
  int i = c.Streams.ToList().FindIndex(s => s.FileOffset == e.Offset);
  if (i < 0) { Console.WriteLine($"§R4_DUMP {leaf} NO_STREAM_AT_OFFSET"); continue; }
  long end = e.Offset + e.Length; int k = i; long total = 0; var ms = new MemoryStream();
  while (k < c.Streams.Count && c.Streams[k].FileOffset < end) { var d = c.Streams[k].Data; ms.Write(d); total += d.Length; k++; }
  var f = Path.Combine(outDir, leaf + (n++ >= 0 ? "" : "") + ".bin");
  if (File.Exists(f)) f = Path.Combine(outDir, leaf + "." + e.Offset + ".bin");
  File.WriteAllBytes(f, ms.ToArray());
  Console.WriteLine($"§R4_DUMP {leaf} streams={k-i} bytes={total} extra={e.Extra} file_off={e.Offset}");
}
return 0;
