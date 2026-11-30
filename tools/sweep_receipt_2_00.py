"""Verify preserved source snapshots and ledger the three requested brag checkpoints."""
from pathlib import Path
from zipfile import ZipFile
import hashlib,json
root=Path(__file__).resolve().parent.parent
rows=[]
for folder,version,source in [('D:/DPS Polyglot UE5 Tool','0.1.24','polyitch/src/brag.rs'),('D:/DPS Polyasset UE5 Tool','1.26.8','polyasset/formats/gld.py')]:
    tool=Path(folder);matches=list((tool/'prior versions').glob('*'+version+'*wording-well-2_00*.zip'));assert len(matches)==1
    p=matches[0]
    with ZipFile(p) as z:
        assert z.testzip() is None,p
        assert z.read(source)==(tool/source).read_bytes(),source
    h=hashlib.sha256()
    with p.open('rb') as f:
        for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
    rows.append(dict(version=version,file=str(p),bytes=p.stat().st_size,sha256=h.hexdigest(),source=source,sourceMatches=True))
passes={phase:{'polyitch':'tools/_perf/polyitch-brag-'+phase+'-2_00.txt','polyasset':'tools/_perf/polyasset-brag-'+phase+'-2_00.txt'}for phase in ['before','middle','final']}
for phase in passes.values():
    for name in phase.values():assert (root/name).is_file() and (root/name).stat().st_size
(root/'docs/SWEEP_RECEIPT_2_00.json').write_text(json.dumps(dict(motive='brag',passes=passes,snapshots=rows,tests={'polyitch':dict(unit=63,compiler=3,pipeline=1),'polyasset':13}),indent=2)+'\n',encoding='utf-8')
print('SWEEP-VERIFIED',[(r['version'],r['bytes'])for r in rows])
