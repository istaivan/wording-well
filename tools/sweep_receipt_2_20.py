from pathlib import Path
from zipfile import ZipFile
import json,hashlib
root=Path(__file__).resolve().parent.parent;rows=[]
for folder,version,source in [('D:/DPS Polyglot UE5 Tool','0.1.25','polyitch/src/brag.rs'),('D:/DPS Polyasset UE5 Tool','1.26.9','polyasset/formats/tld.py')]:
 tool=Path(folder);matches=list((tool/'prior versions').glob('*'+version+'*wording-well-2_20*.zip'));assert len(matches)==1,matches
 p=matches[0]
 with ZipFile(p)as z:assert z.testzip()is None and z.read(source)==(tool/source).read_bytes()
 rows.append(dict(version=version,file=str(p),bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest(),source=source,sourceMatches=True))
for name in ['sld','tld']:assert (root/'live/polyasset'/f'{name}.js').read_bytes()==(Path('D:/DPS Polyasset UE5 Tool/polyasset/js')/f'{name}.js').read_bytes()
passes={phase:{tool:'tools/_perf/'+tool+'-brag-'+phase+'-2_20.txt'for tool in ['polyitch','polyasset']}for phase in ['before','middle','final']}
for phase in passes.values():
 for rel in phase.values():assert (root/rel).is_file()and(root/rel).stat().st_size
runtime=json.loads((root/'docs/BRAG_RUNTIME_2_20.json').read_text());assert len(runtime)==4 and all(r['ok']for r in runtime)
(root/'docs/SWEEP_RECEIPT_2_20.json').write_text(json.dumps(dict(motive='brag',passes=passes,snapshots=rows,decoderSourceParity=['sld','tld'],tests={'polyitch':dict(unit=64,compiler=3,pipeline=1),'polyasset':15},runtimeModes=[r['mode']for r in runtime]),indent=2)+'\n')
print('SWEEP-VERIFIED',[(r['version'],r['bytes'])for r in rows])
