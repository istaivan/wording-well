"""Scoped shared-tool corrections found in the Wording Well continuation.
Run once, with access to the two resident tool directories; anchors fail closed.
"""
from pathlib import Path

PI = Path('D:/DPS Polyglot UE5 Tool')
PA = Path('D:/DPS Polyasset UE5 Tool')

def replace(p, old, new):
    s = p.read_text(encoding='utf-8')
    assert s.count(old) == 1, (str(p), old[:70], s.count(old))
    p.write_text(s.replace(old, new), encoding='utf-8')

rust = PI/'polyitch/src/backend/rust.rs'
replace(rust, 'use std::path::Path;', 'use std::path::{Path, PathBuf};')
replace(rust, 'pub struct RustBackend;', '''pub struct RustBackend;

// Freestanding C-ABI kernels need rustc, not a Cargo manifest or wasm-bindgen.
// Keep helpers out; their owning entry follows mod declarations itself.
fn raw_entries(project: &Path) -> Vec<PathBuf> {
    let mut entries: Vec<PathBuf> = std::fs::read_dir(project.join("rust"))
        .into_iter().flatten().flatten().map(|e| e.path())
        .filter(|p| p.is_file() && p.extension().and_then(|s| s.to_str()) == Some("rs"))
        .filter(|p| std::fs::read_to_string(p).map(|s|
            s.contains("#![no_std]") && s.contains("no_mangle") && s.contains("extern \\\"C\\\""))
            .unwrap_or(false)).collect();
    entries.sort();
    entries
}

fn build_raw(ctx: &BuildContext<'_>, entries: Vec<PathBuf>) -> Result<Vec<WasmArtifact>> {
    let rustc = util::which_tool("rustc").context("rustc not found for freestanding Rust kernels")?;
    let out = ctx.out_dir.join("pkg-rust");
    std::fs::create_dir_all(&out)?;
    let mut artifacts = Vec::new();
    for entry in entries {
        let name = entry.file_stem().context("Rust entry has no stem")?.to_string_lossy().to_string();
        let wasm = out.join(format!("{name}.wasm"));
        let mut cmd = Command::new(&rustc);
        cmd.current_dir(ctx.project_root)
            .arg(entry.strip_prefix(ctx.project_root).unwrap_or(&entry))
            .args(["--crate-type=cdylib", "--target=wasm32-unknown-unknown", "-C", "panic=abort"])
            .args(["-C", if ctx.optimize { "opt-level=z" } else { "opt-level=0" }])
            .arg("-o").arg(&wasm);
        util::run_cmd(&mut cmd, "rustc freestanding kernel")?;
        if !wasm.is_file() { bail!("rustc reported success without {}", wasm.display()); }
        if ctx.optimize && ctx.wasm_opt { util::run_wasm_opt(&wasm, ctx.wasm_opt_level, false)?; }
        artifacts.push(WasmArtifact { name, wasm_path: wasm, js_glue: None,
            language: "rust".into(), exports: vec![], prelude_js: None,
            notes: vec!["Fresh rustc no_std C-ABI kernel; no Cargo or bindgen required".into()] });
    }
    Ok(artifacts)
}''')
replace(rust, '''        if !cargo.exists() {
            return false;
        }''', '''        if !cargo.exists() {
            return !raw_entries(project).is_empty();
        }''')
replace(rust, '''        let project = ctx.project_root;

        if util::which_tool("cargo").is_none()''', '''        let project = ctx.project_root;
        if !project.join("Cargo.toml").exists() {
            let entries = raw_entries(project);
            if !entries.is_empty() { return build_raw(ctx, entries); }
        }

        if util::which_tool("cargo").is_none()''')
with rust.open('a', encoding='utf-8') as f:
    f.write('''
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn discovers_exported_no_std_entries_without_cargo() {
        let root = std::env::temp_dir().join(format!("polyitch-raw-rust-{}", std::process::id()));
        std::fs::create_dir_all(root.join("rust")).unwrap();
        std::fs::write(root.join("rust/admission.rs"), "#![no_std]\\n#[no_mangle] pub extern \\\"C\\\" fn admit() -> i32 { 1 }").unwrap();
        std::fs::write(root.join("rust/helper.rs"), "pub fn helper() {} ").unwrap();
        std::fs::write(root.join("rust/plain.rs"), "#[no_mangle] pub extern \\\"C\\\" fn plain() {}").unwrap();
        assert!(RustBackend.detect(&root));
        assert_eq!(raw_entries(&root), vec![root.join("rust/admission.rs")]);
        std::fs::remove_dir_all(&root).unwrap();
    }
}
''')
replace(PI/'polyitch/Cargo.toml', 'version = "0.1.19"', 'version = "0.1.20"')

# The prior correction counted decoder filenames even inside comments or prose.
# This remains a static reference audit, not a browser execution claim.
paths = PA/'polyasset/paths.py'
with paths.open('a', encoding='utf-8') as f:
    f.write('''

def has_decoder_import(text: str, filename: str) -> bool:
    """Find a literal module import or script source, preserving quoted strings.

    A filename in a comment or a help string is not a loader. Dynamic computed
    imports still need a runtime probe; this only certifies static references.
    """
    import re
    token = re.compile(r"('(?:\\\\.|[^'\\\\])*'|\\\"(?:\\\\.|[^\\\"\\\\])*\\\"|`(?:\\\\.|[^`\\\\])*`|/\\*.*?\\*/|//[^\\n]*)", re.S)
    text = token.sub(lambda m: '' if m[0].startswith(('//', '/*')) else m[0], text)
    path = r"[^'\\\"]*polyasset/" + re.escape(filename)
    patterns = [
        r"\\bimport\\s*\\(\\s*['\\\"]" + path + r"['\\\"]\\s*\\)",
        r"\\b(?:import|export)\\s+(?:[^;\\n]*?\\s+from\\s+)?['\\\"]" + path + r"['\\\"]",
        r"<script\\b[^>]*\\bsrc\\s*=\\s*['\\\"]" + path + r"['\\\"]",
    ]
    strings = [(m.start(), m.end()) for m in token.finditer(text) if m[0].startswith(("'", '\\\"', '`'))]
    return any(not any(a <= m.start() < b for a, b in strings)
               for p in patterns for m in re.finditer(p, text))
''')
replace(PA/'polyasset/assetcheck.py', 'from .paths import game_loader_text, web_root', 'from .paths import game_loader_text, has_decoder_import, web_root')
replace(PA/'polyasset/assetcheck.py', 'if f"polyasset/{p.name}" in loaders:', 'if has_decoder_import(loaders, p.name):')
replace(PA/'polyasset/assetcheck.py', '"No page can reach it. Rider v4.20 found this with ilbm.js; "', '"No static loader reference found. Rider v4.20 found this with ilbm.js; "')
suggest = PA/'polyasset/suggest.py'
s = suggest.read_text(encoding='utf-8')
assert 'game_loader_text' in s
replace(suggest, 'from .paths import electron_desktop, game_loader_text, ue5_root, web_root', 'from .paths import has_decoder_import, electron_desktop, game_loader_text, ue5_root, web_root')
replace(suggest, 'any(f"polyasset/{p.name}" in loaders for p in (wr / "polyasset").glob("*.js"))', 'any(has_decoder_import(loaders, p.name) for p in (wr / "polyasset").glob("*.js"))')
replace(PA/'polyasset/__init__.py', '__version__ = "1.26.3"', '__version__ = "1.26.4"')
(PA/'polyasset/tests/test_decoder_imports.py').write_text('''import unittest
from polyasset.paths import has_decoder_import

class DecoderImports(unittest.TestCase):
    def test_actual_imports(self):
        for src in ["import('./polyasset/qoi.js')", "import '../polyasset/qoi.js';", "import {x} from './polyasset/qoi.js';", '<script src="./polyasset/qoi.js"></script>', "export * from './polyasset/qoi.js';"]:
            self.assertTrue(has_decoder_import(src, 'qoi.js'), src)

    def test_comments_and_wrong_decoder(self):
        for src in ["// import('./polyasset/qoi.js')", "/* import './polyasset/qoi.js'; */", "const help='polyasset/qoi.js';", 'const help="import(\\\'./polyasset/qoi.js\\\')";', "import('./polyasset/doi.js')"]:
            self.assertFalse(has_decoder_import(src, 'qoi.js'), src)

    def test_multiline_and_url(self):
        self.assertTrue(has_decoder_import("import(\\n './polyasset/qoi.js'\\n)", 'qoi.js'))
        self.assertTrue(has_decoder_import("import('https://example.test/polyasset/qoi.js')", 'qoi.js'))

if __name__ == '__main__': unittest.main()
''', encoding='utf-8')
print('SWEEP-TOOLS-PATCHED')
