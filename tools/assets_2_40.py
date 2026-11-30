"""2.40 art and sound: the badge sheet (15 cells) and flash atlas (7 rows) rebaked from the
page's painters, re-encoded as QOI and as the shared SLD bank, each pixel-identical to its
PNG twin; five new DOA voices (cage, stone, blades, thorn, keen) come from gen_trap_voices.py.
Motive: need for the sheets (the old ones lack the new rows), brag/better per measured ratio."""
from pathlib import Path
import sys,json,hashlib
sys.path.insert(0,'D:/DPS Polyasset UE5 Tool')
from polyasset.formats import sld,qoi,doi,tld
from polyasset.formats.io import load_image
root=Path(__file__).resolve().parent.parent
stills=root/'live/polyasset/stills';stair=root/'live/assets/stair'
rows=[]
for name in ['stair-bindings','stair-flashes']:
    img=load_image(stair/f'{name}.png');png=(stair/f'{name}.png').stat().st_size
    q=qoi.encode(img);(stills/f'{name}.qoi').write_bytes(q);assert qoi.decode(q).rgba==img.rgba
    cand={'qoi':len(q),'doi':len(doi.encode(img)),'tld':len(tld.encode(img,4))}
    rows.append(dict(name=name,width=img.width,height=img.height,png=png,**cand,decoded_sha256=hashlib.sha256(img.rgba).hexdigest()))
members=[(n,load_image(stair/f'{n}.png'))for n in ['stair-bindings','stair-flashes']]
bank=sld.encode(members);(stills/'stair-ledger.sld').write_bytes(bank);decoded=sld.decode_bank(bank)
for n,img in members:
    b=sld.blit(decoded,n);assert b.rgba==img.rgba and (b.width,b.height)==(img.width,img.height),n
brag=[dict(name=n,format='sld',file='stair-ledger.sld',width=img.width,height=img.height,decoded_sha256=hashlib.sha256(img.rgba).hexdigest(),house_bytes=len(bank),twin_bytes=(stair/f'{n}.png').stat().st_size,comparison='pixel-identical shared sprite bank') for n,img in members]
# The flame TLD and study GLD did not change in 2.40; their verified rows carry over.
brag+=[r for r in json.loads((root/'docs/ASSET_BRAG_2_20.json').read_text())['rows'] if r['format'] in ('tld','gld')]
(root/'docs/ASSET_BRAG_2_40.json').write_text(json.dumps(dict(bank_bytes=len(bank),png_total=sum(r['png'] for r in rows),candidates=rows,rows=brag),indent=2)+'\n',encoding='utf-8')
print('ASSETS-2_40-OK sld',len(bank),[(r['name'],r['png'],r['qoi'],r['doi'],r['tld']) for r in rows])
