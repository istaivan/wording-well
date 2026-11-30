"""Brag adoption of existing authored art and sound, with exact twin receipts."""
from pathlib import Path
import sys,json,hashlib
sys.path.insert(0,'D:/DPS Polyasset UE5 Tool')
from polyasset.formats import sld,tld,gld
from polyasset.formats.io import load_image,load_sound
root=Path(__file__).resolve().parent.parent
stills=root/'live/polyasset/stills';sound=root/'live/polyasset/sound'
members=[(name,load_image(root/'live/assets/stair'/f'{name}.png'))for name in ['stair-bindings','stair-flashes']]
bank=sld.encode(members);(stills/'stair-ledger.sld').write_bytes(bank)
decoded=sld.decode_bank(bank)
rows=[]
for name,img in members:
 check=sld.blit(decoded,name);assert check.rgba==img.rgba and check.width==img.width and check.height==img.height
 rows.append(dict(name=name,format='sld',file='stair-ledger.sld',width=img.width,height=img.height,decoded_sha256=hashlib.sha256(img.rgba).hexdigest(),house_bytes=len(bank),twin_bytes=(root/'live/assets/stair'/f'{name}.png').stat().st_size,comparison='pixel-identical shared sprite bank'))
img=load_image(root/'live/assets/stair/throne-flame.png');blob=tld.encode(img,4);(stills/'throne-flame.tld').write_bytes(blob);assert tld.decode(blob).rgba==img.rgba
rows.append(dict(name='throne-flame',format='tld',width=img.width,height=img.height,decoded_sha256=hashlib.sha256(img.rgba).hexdigest(),house_bytes=len(blob),twin_bytes=(root/'live/assets/stair/throne-flame.png').stat().st_size,comparison='pixel-identical; larger brag file'))
clip=load_sound(root/'live/assets/audio/study.wav');blob=gld.encode(clip,441);(sound/'study.gld').write_bytes(blob);assert gld.decode(blob).pcm==clip.pcm
rows.append(dict(name='study',format='gld',rate=clip.rate,channels=clip.channels,decoded_sha256=hashlib.sha256(clip.pcm).hexdigest(),house_bytes=len(blob),twin_bytes=(root/'live/assets/audio/study.wav').stat().st_size,comparison='PCM-identical; larger brag file'))
for decoder in ['sld','tld']:(root/'live/polyasset'/f'{decoder}.js').write_bytes((Path('D:/DPS Polyasset UE5 Tool/polyasset/js')/f'{decoder}.js').read_bytes())
(root/'docs/ASSET_BRAG_2_20.json').write_text(json.dumps(dict(bank_bytes=len(bank),png_total=sum((root/'live/assets/stair'/f'{name}.png').stat().st_size for name,_ in members),rows=rows),indent=2)+'\n',encoding='utf-8')
print('ASSET-BRAG-2_20-OK',len(bank),[(r['name'],r['house_bytes'],r['twin_bytes'])for r in rows])
