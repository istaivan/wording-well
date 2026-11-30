"""Scoped tool corrections with exact anchors and regression fixtures."""
from pathlib import Path
pi=Path('D:/DPS Polyglot UE5 Tool');pa=Path('D:/DPS Polyasset UE5 Tool')
def change(p,a,b):
 s=p.read_text(encoding='utf-8');assert s.count(a)==1,(p,a[:60]);p.write_text(s.replace(a,b),encoding='utf-8')
p=pi/'polyitch/src/brag.rs'
change(p,'        if !p.is_file() || skip_dir(p) {','        let relative = p.strip_prefix(root).unwrap_or(p);\n        if !p.is_file() || skip_dir(relative) {')
change(p,'        if scope_of(p, &text) == Scope::Tooling {','        if scope_of(relative, &text) == Scope::Tooling {')
with p.open('a',encoding='utf-8') as f:f.write('''
#[cfg(test)]
mod root_scope_regression {
 use super::*;
 #[test] fn ancestor_tools_is_not_project_tooling() {
  let base=std::env::temp_dir().join(format!("polyitch-brag-scope-{}",std::process::id()));
  let root=base.join("tools/game");std::fs::create_dir_all(root.join("rust")).unwrap();
  std::fs::create_dir_all(root.join("tools")).unwrap();
  std::fs::write(root.join("rust/job.rs"),"pub fn job() {}\\n").unwrap();
  std::fs::write(root.join("tools/generator.rs"),"pub fn generate() {}\\n").unwrap();
  let stats=survey(&root);assert_eq!(stats["Rust"].files,1);assert_eq!(stats["Rust"].tooling_files,1);
  std::fs::remove_dir_all(base).unwrap();
 }
}
''')
change(pi/'polyitch/Cargo.toml','version = "0.1.20"','version = "0.1.21"')
p=pa/'polyasset/js/qoi.js'
change(p,'    const w = u32(b, 4), h = u32(b, 8);','''    if(b.length<23)throw new Error("short QOI file");
    const w = u32(b, 4), h = u32(b, 8);
    if(!w||!h||![3,4].includes(b[12])||b[13]>1)throw new Error("invalid QOI header");
    if(b[b.length-1]!==1||b.slice(-8,-1).some(v=>v!==0))throw new Error("invalid QOI end marker");''')
change(p,'      const b0 = b[i++];','''      const b0 = b[i++];
      const needed=b0===OP_RGB?3:b0===OP_RGBA?4:(b0&0xc0)===OP_LUMA?1:0;
      if(i+needed>end)throw new Error("truncated QOI opcode");''')
change(p,'        let run = (b0 & 0x3f) + 1;','        let run = (b0 & 0x3f) + 1;\n        if(run>n-px)throw new Error("QOI run exceeds image");')
change(p,'    return { width: w, height: h, rgba: rgba, channels: channels };','    if(px!==n||i!==end)throw new Error("incomplete QOI pixels or trailing opcodes");\n    return { width: w, height: h, rgba: rgba, channels: channels };')
change(pa/'polyasset/__init__.py','__version__ = "1.26.4"','__version__ = "1.26.5"')
shutil=None
import shutil
shutil.copyfile(p,Path('live/polyasset/qoi.js'))
print('SWEEP-TOOLS-1_68-PATCHED')
