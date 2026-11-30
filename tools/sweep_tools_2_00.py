"""Keep brag scope markers in real headers; align GLD producer with its decoder."""
from pathlib import Path
pi=Path('D:/DPS Polyglot UE5 Tool');pa=Path('D:/DPS Polyasset UE5 Tool')
def change(p,a,b):
    s=p.read_text(encoding='utf-8');assert s.count(a)==1,(p,a[:60]);p.write_text(s.replace(a,b),encoding='utf-8')
p=pi/'polyitch/src/brag.rs'
change(p,'pub fn scope_of(path: &Path, text: &str) -> Scope {\n    let head: Vec<String> = text.lines().take(80).map(|l| l.to_uppercase()).collect();\n    if head.iter().any(|l| l.contains(REMIX_MARKER)) {','''fn header_has_marker(text: &str, marker: &str) -> bool {
    let mut doc = false;
    for raw in text.lines().take(80) {
        let trimmed = raw.trim_start();
        let opener = trimmed.starts_with("\\\"\\\"\\\"") || trimmed.as_bytes().starts_with(&[39,39,39]);
        let was_doc = doc;
        if (doc || opener) && count_docstring_delims(raw) % 2 == 1 { doc = !doc; }
        if (is_comment(raw) || opener || was_doc || doc) && raw.to_uppercase().contains(marker) { return true; }
    }
    false
}
pub fn scope_of(path: &Path, text: &str) -> Scope {
    if header_has_marker(text, REMIX_MARKER) {''')
change(p,'''    for line in text.lines().take(80) {
        if line.to_uppercase().contains(TOOLING_MARKER) {
            return Scope::Tooling;
        }
    }
    Scope::Remix''','''    if header_has_marker(text, TOOLING_MARKER) { return Scope::Tooling; }
    Scope::Remix''')
with p.open('a',encoding='utf-8') as f:f.write('''
#[cfg(test)] mod scope_string_regression {
 use super::*;
 #[test] fn quoted_scope_markers_are_not_header_metadata() {
  assert_eq!(scope_of(Path::new("tools/generator.rs"),"const S: &str = \\\"POLYITCH-BRAG: REMIX\\\";"),Scope::Tooling);
  assert_eq!(scope_of(Path::new("src/job.rs"),"const S: &str = \\\"POLYITCH-BRAG: TOOLING\\\";"),Scope::Remix);
  assert_eq!(scope_of(Path::new("tools/job.rs"),"// POLYITCH-BRAG: remix\\nfn job() {}"),Scope::Remix);
  assert_eq!(scope_of(Path::new("src/job.py"),"\\\"\\\"\\\"POLYITCH-BRAG: tooling\\\"\\\"\\\"\\nx=1"),Scope::Tooling);
 }
}
''')
change(pi/'polyitch/Cargo.toml','version = "0.1.23"','version = "0.1.24"')
p=pa/'polyasset/formats/gld.py'
change(p,'    samples = samples_i16(sound)\n','''    if not isinstance(grain_samples, int) or not 1 <= grain_samples <= 65535 or not 1 <= sound.rate <= 4294967295 or not 1 <= sound.channels <= 65535:
        raise ValueError("invalid GLD producer dimensions")
    frames = len(sound.pcm) // (sound.channels * 2)
    if ((frames + grain_samples - 1) // grain_samples) * grain_samples * sound.channels > 16777216:
        raise ValueError("GLD decoded sample limit exceeded")
    samples = samples_i16(sound)
''')
with (pa/'polyasset/tests/test_gld_browser.py').open('a',encoding='utf-8') as f:f.write('''
 def test_encoder_refuses_dimensions_its_decoder_rejects(self):
  from polyasset.formats.audio import from_i16
  sound=from_i16([123,-456],22050,1)
  for size in [0,-1,65536,1.5]:
   with self.assertRaises(ValueError):gld.encode(sound,size)
  self.assertEqual(gld.decode(gld.encode(sound,2)).pcm,sound.pcm)
''')
change(pa/'polyasset/__init__.py','__version__ = "1.26.7"','__version__ = "1.26.8"')
print('SWEEP-TOOLS-2_00-PATCHED')
