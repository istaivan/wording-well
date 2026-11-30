"""Count the canonical authored sources once, excluding retained sweep copies."""
from pathlib import Path
import shutil, subprocess, re
root=Path(__file__).resolve().parent.parent
version=re.search(r"VERSION\s*=\s*'([^']+)'",(root/'live/version.js').read_text()).group(1)
census=root/('brag'+version.replace('.','')+'-source')
census.mkdir(exist_ok=True)
sources=['c','kernels','zig','rust','cpp','go','d','odin','assembly','grain','malbolge','csharp']
for name in sources:
    shutil.copytree(root/name,census/name,dirs_exist_ok=True)
(census/'README.md').write_text('Canonical authored-language census for Wording Well '+version+'.\nCopied from '+', '.join(sources)+'.\nPrior sweeps remain on disk but are not a second authored implementation.\n',encoding='utf-8')
result=subprocess.run(['D:/DPS Polyglot UE5 Tool/polyitch/target/release/polyitch.exe','brag','--path',str(census)],capture_output=True,text=True,encoding='utf-8')
(root/('docs/POLYITCH_BRAG_'+version.replace('.','_')+'.txt')).write_text(result.stdout,encoding='utf-8')
print(result.stdout)
if result.stderr:print(result.stderr)
raise SystemExit(result.returncode)
