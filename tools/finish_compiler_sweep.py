"""Enable measured optimizations on the two small-language compilation paths."""
from pathlib import Path
root = Path('D:/DPS Polyglot UE5 Tool/polyitch/src')

def change(p, old, new):
    s = p.read_text(encoding='utf-8')
    assert s.count(old) == 1, (p, old[:60])
    p.write_text(s.replace(old, new), encoding='utf-8')

change(root/'backend/rust.rs', 'util::run_wasm_opt(&wasm, ctx.wasm_opt_level, false)?;', 'util::run_wasm_opt(&wasm, ctx.wasm_opt_level, true)?;')
change(root/'util.rs', '''pub fn run_wasm_opt(input: &Path, level: &str, enabled: bool) -> Result<PathBuf> {
    if !enabled''', '''pub fn run_wasm_opt(input: &Path, level: &str, enabled: bool) -> Result<PathBuf> {
    run_wasm_opt_features(input, level, enabled, &[])
}

/// Producer-specific features belong to that backend; leave other targets alone.
pub fn run_wasm_opt_features(input: &Path, level: &str, enabled: bool, extra: &[&str]) -> Result<PathBuf> {
    if !enabled''')
change(root/'util.rs', '        .args(features)\n        .arg("-o")', '        .args(features)\n        .args(extra)\n        .arg("-o")')
change(root/'backend/grain.rs', '''        Ok(artifacts)
    }
}''', '''        // Grain emits tail calls. Optimise the entry and every sibling with the
        // producer's feature, rather than silently shipping a ten-times larger VM.
        if ctx.optimize && ctx.wasm_opt {
            for artifact in &mut artifacts {
                artifact.wasm_path = crate::util::run_wasm_opt_features(
                    &artifact.wasm_path, ctx.wasm_opt_level, true, &["--enable-tail-call"])?;
            }
        }
        Ok(artifacts)
    }
}''')
print('COMPILER-OPT-PATCHED')
