using System.Text.Json;
// TECHNIQUE: LINQ projection produces a validated, deterministic topic-hint catalog.
// This runs at build time. The browser consumes JSON and keeps a JS fallback.
if (args.Length != 2) throw new ArgumentException("input topics, output hints");
using var doc = JsonDocument.Parse(File.ReadAllText(args[0]));
var ids = new HashSet<string>();
var hints = new SortedDictionary<string, string[]>();
foreach (var row in doc.RootElement.EnumerateArray()) {
 var id = row.GetProperty("id").GetString()!;
 if (!ids.Add(id)) throw new InvalidDataException("Duplicate topic " + id);
 var words = row.GetProperty("words").EnumerateArray().Select(w=>w.GetString()!).ToArray();
 if (words.Length < 8 || words.Any(w=>w.Length<3 || w.Length>15 || w.Any(c=>c<'A'||c>'Z')))
   throw new InvalidDataException("Invalid topic words " + id);
 // Examples favor extendable human spellings, not the shortest headwords.
 hints[id] = words.Where(w=>w.Length>=4).OrderBy(w=>Math.Abs(w.Length-5)).ThenBy(w=>w,StringComparer.Ordinal).Take(5).ToArray();
}
if (hints.Count != 36) throw new InvalidDataException("Expected 36 topics");
File.WriteAllText(args[1], JsonSerializer.Serialize(hints));
Console.WriteLine($"CATALOG-OK {hints.Count}");
