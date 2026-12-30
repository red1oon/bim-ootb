// R4 private tool: flat node table of the scene tree (id, parent, class, isElement, revit element id, guid, name). Output private.
using System.Text;
using NwcIO;
using NwcIO.Model;
static class Tree {
  public static int Run(string path, string outFile) {
    var opt = new NwcReaderOptions { ReadMeshes=false, ReadTransforms=false, ReadMaterials=false, ReadSavedViewpoints=false, ReadSelectionSets=false, ReadTimeLiner=false, KeepStreamCatalog=false, MaxDecompressedStreamBytes=1L<<30, MaxTotalDecompressedBytes=8L<<30, MaxExpandedPropertyReferences=int.MaxValue };
    var sw = System.Diagnostics.Stopwatch.StartNew();
    var doc = NwcDocument.Open(path, opt);
    Console.WriteLine($"§R4_TREE open_ms={sw.ElapsedMilliseconds} root={(doc.RootNode!=null)}");
    var root = doc.RootNode!;
    long n=0, el=0, withId=0; var st = new Stack<NwcNode>(); st.Push(root);
    using var w = new StreamWriter(outFile, false, new UTF8Encoding(false), 1<<20);
    var order = new List<NwcNode>();
    while (st.Count>0) {
      var x = st.Pop(); n++;
      string eid="";
      foreach (var p in x.Properties) { if (p.Name=="Element ID" || p.InternalName=="LcRevitId") { eid = p.IntValue?.ToString() ?? p.Value ?? ""; break; } }
      if (x.IsElement) el++; if (eid!="") withId++;
      w.Write(x.Id); w.Write('\t'); w.Write(x.Parent?.Id ?? -1); w.Write('\t'); w.Write(x.Class); w.Write('\t'); w.Write(x.IsElement?1:0); w.Write('\t'); w.Write(eid); w.Write('\t'); w.Write(x.ElementGuid?.ToString() ?? ""); w.Write('\t');
      w.WriteLine((x.Name ?? "").Replace('\t',' ').Replace('\n',' '));
      for (int i=x.Children.Count-1;i>=0;i--) st.Push(x.Children[i]);
    }
    Console.WriteLine($"§R4_TREE nodes={n} elements={el} nodes_with_element_id={withId} ms={sw.ElapsedMilliseconds}");
    return 0;
  }
}
