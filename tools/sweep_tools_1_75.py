"""A smaller pass: prune excluded census trees and remove QOI tuple allocations."""
from pathlib import Path
import shutil
pi=Path('D:/DPS Polyglot UE5 Tool');pa=Path('D:/DPS Polyasset UE5 Tool')
def change(p,a,b):
 s=p.read_text(encoding='utf-8');assert s.count(a)==1,(p,a[:60]);p.write_text(s.replace(a,b),encoding='utf-8')
p=pi/'polyitch/src/brag.rs'
change(p,'    for entry in WalkDir::new(root).into_iter().filter_map(|e| e.ok()) {','    for entry in WalkDir::new(root).into_iter()\n        .filter_entry(|e| !skip_dir(e.path().strip_prefix(root).unwrap_or(e.path())))\n        .filter_map(|e| e.ok()) {')
change(pi/'polyitch/Cargo.toml','version = "0.1.21"','version = "0.1.22"')
p=pa/'polyasset/js/qoi.js'
change(p,'    const index = new Array(64);\n    for (let k = 0; k < 64; k++) index[k] = [0, 0, 0, 0];','    const index = new Uint8Array(64 * 4);')
change(p,'        const e = index[b0 & 0x3f];\n        pr = e[0]; pg = e[1]; pb = e[2]; pa = e[3];','        const at = (b0 & 0x3f) * 4;\n        pr = index[at]; pg = index[at+1]; pb = index[at+2]; pa = index[at+3];')
change(p,'      index[hash(pr, pg, pb, pa)] = [pr, pg, pb, pa];','      const at = hash(pr,pg,pb,pa) * 4;\n      index[at]=pr;index[at+1]=pg;index[at+2]=pb;index[at+3]=pa;')
change(pa/'polyasset/__init__.py','__version__ = "1.26.5"','__version__ = "1.26.6"')
shutil.copyfile(p,'live/polyasset/qoi.js')
print('SWEEP-TOOLS-1_75-PATCHED')
